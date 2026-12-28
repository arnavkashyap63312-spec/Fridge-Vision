import json
import math
from datetime import date
from typing import Dict, List, Optional, Sequence, Tuple

from google.genai import types

from app.core.gemini import create_gemini_client, generate_gemini_content
from app.core.i18n import get_language, get_language_name, normalize_language, t
from app.core.logger import get_logger
from app.schemas.consume import (
    MAX_CONSUME_TEXT_LENGTH,
    MAX_CONSUME_UPDATES,
    ConsumeAIEntry,
    ConsumeAIResult,
    ConsumeDishAIResult,
    ConsumeDishIngredientAI,
    ConsumePreviewEntry,
    ConsumeStatus,
)
from app.schemas.fridge import FridgeItemResponse
from app.services import units

logger = get_logger(__name__)


CONSUME_PROMPT = """
You are the Consume parser for Fridge Vision, a smart kitchen inventory app.
The user will describe what they ate or drank.
Your ONLY job is to:
  1. Match each mentioned food/drink to an exact inventory item id (or null if not found).
  2. Read the numeric amount and unit the user actually spoke (e.g. "2 eggs" -> consumed_quantity=2, consumed_unit="eggs"; "2 cups of milk" -> consumed_quantity=2, consumed_unit="cups").
  3. Set `is_fraction` for relative phrases ("half" -> 0.5, "all"/"the rest"/"whole" -> 1.0, "a quarter" -> 0.25).

DO NOT do any unit conversion. DO NOT subtract from inventory. The app does all math in code.
Today's date is {today}.

Return one JSON object matching the provided schema with these rules:

0. The user may write in any language. Reply text fields (`clarification`, `summary`) in the requested reply language. Match inventory items by meaning, using both `item_name` and `name_en`.
1. Split the user's message into distinct foods and drinks.
   - Return one entry per distinct mention.
   - `spoken_text` must be the short phrase from the user's message, e.g. "2 eggs" or "2 cups of milk".
   - NEVER invent an item id or a food that is not in the inventory.

2. Matching:
   - Use only ids from the inventory list for `matched_item_id` and `alternative_item_ids`.
   - If nothing in the inventory matches a mentioned food/drink, return an entry with
     `matched_item_id: null`, `alternative_item_ids: []`, `unsure: false`, and null amount fields.
   - If several inventory items could reasonably match the same mention, pick the item with the
     earliest `expiration_date` as `matched_item_id` (items with no expiration date rank last),
     put the other plausible items in `alternative_item_ids` ordered by earliest expiration first,
     and do NOT set `unsure` solely because multiple items matched.

3. Amounts & units (READ ONLY — DO NOT CONVERT):
   - Always copy the amount and unit AS SPOKEN:
     - "2 eggs" -> consumed_quantity: 2, consumed_unit: "eggs", is_fraction: null
     - "2 cups of milk" -> consumed_quantity: 2, consumed_unit: "cups", is_fraction: null
     - "1 tbsp butter" -> consumed_quantity: 1, consumed_unit: "tbsp", is_fraction: null
     - "2 slices of bread" -> consumed_quantity: 2, consumed_unit: "slices", is_fraction: null
     - "50 g cheese" -> consumed_quantity: 50, consumed_unit: "g", is_fraction: null
     - "half a dozen eggs" -> consumed_quantity: 0.5, consumed_unit: "dozen", is_fraction: null
   - Do NOT set `unsure: true` just because the spoken unit differs from the inventory unit!
     For example, "2 cups of milk" against a "1 gallon" milk jug is NOT unsure — return
     consumed_quantity: 2, consumed_unit: "cups", unsure: false.
   - For relative phrases like "half the milk" or "all the bread":
     consumed_quantity: null, consumed_unit: null, is_fraction: 0.5 (or 1.0), unsure: false.

4. Vague amounts:
   - Words like "some", "a little", "a bit", "a few", "a handful", "a splash", "some of",
     "part of", or an unspecified portion are vague.
   - For vague amounts set `unsure: true`, `consumed_quantity: null`, `consumed_unit: null`,
     `is_fraction: null`, and write a short clarification asking how much.
   - Never guess a number for a vague amount.

5. When `unsure` is true, set `clarification` to one short direct question.
   When `unsure` is false, set `clarification: null`.

6. Keep `summary` to one short sentence.
"""


DISH_PROMPT = """
You are the Dish estimator for Fridge Vision, a smart kitchen inventory app.
The user described a DISH they ate (e.g. "2 slices of pepperoni pizza", "a bowl of ramen").
Your ONLY job is to list the typical home-cooking ingredients of that dish with the amount
for ONE portion/serving. The app does all unit conversion and inventory matching in code.
Today's date is {today}.

Return one JSON object matching the provided schema with these rules:
1. `dish_name` is the plain dish name without amounts (e.g. "pepperoni pizza").
2. `servings` is the number of portions the user mentioned (2 for "2 slices"); null when unstated.
3. List 3-8 core ingredients only. Each quantity is for ONE portion (e.g. 120 g dough, 50 g cheese).
   Use everyday units (g, ml, cups, tbsp, slices, items, oz). Never subtract from inventory.
   For every ingredient always set `name` in the requested reply language AND `name_en` to the
   canonical English ingredient name (e.g. name: "harina", name_en: "flour") so fridge matching,
   unit conversion and allergy checks work in every language.
   Also write `dish_name` and `summary` in the requested reply language.
4. Skip salt, pepper, water and optional garnishes unless they matter; mark extras `optional: true`.
5. Keep `summary` to one short sentence, in the requested reply language.
"""


def _clean_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = " ".join(str(value).split())
    if not cleaned or cleaned.lower() == "string":
        return None
    return cleaned


def _finite_number(value: object, allow_zero: bool = False) -> Optional[float]:
    if value is None or isinstance(value, bool):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number):
        return None
    if allow_zero:
        return number if number >= 0 else None
    return number if number > 0 else None


def _expiry_sort_key(item: FridgeItemResponse) -> Tuple[int, str, str, str]:
    expiry = (item.expiration_date or "").strip()
    return (1 if expiry == "" else 0, expiry, item.item_name.lower(), item.id)


def _item_snapshot(item: FridgeItemResponse) -> dict:
    return {
        "item_id": item.id,
        "item_name": item.item_name,
        "category": item.category,
        "icon_key": item.icon_key,
        "unit": item.unit,
        "package_size_quantity": item.package_size_quantity,
        "package_size_unit": item.package_size_unit,
        "quantity_before": units.clean_number(float(item.quantity), digits=6),
    }


def _build_entry_with_conversion(
    *,
    entry_id: str,
    spoken: str,
    chosen: FridgeItemResponse,
    raw: ConsumeAIEntry,
    alternatives: List[str],
    suggested_item_id: Optional[str],
    suggestion_reason: Optional[str],
) -> ConsumePreviewEntry:
    before = units.clean_number(float(chosen.quantity), digits=6)
    base = {
        "id": entry_id,
        "spoken_text": spoken,
        **_item_snapshot(chosen),
        "alternative_item_ids": alternatives,
        "suggested_item_id": suggested_item_id,
        "suggestion_reason": suggestion_reason,
    }

    # Explicit vague/unsure from parser (e.g. "some cheese", "a splash of milk")
    if raw.unsure:
        available = units.fmt_quantity_unit(before, chosen.unit)
        question = (
            _clean_optional_text(raw.clarification)
            or t(
                "How much {item} did you eat? You have {available}.",
                item=chosen.item_name,
                available=available,
            )
        )
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.NEEDS_CLARIFICATION,
            unsure=True,
            clarification=question,
        )

    # Relative phrase (e.g. "half the milk", "all the bread") — calculated in code
    fraction = _finite_number(raw.is_fraction)
    if fraction is not None and 0 < fraction <= 1.0 + 1e-6:
        fraction = min(fraction, 1.0)
        consumed_item = units.clean_number(before * fraction, digits=6)
        if before <= 0 or consumed_item <= 0:
            return ConsumePreviewEntry(
                **base,
                status=ConsumeStatus.NEEDS_CLARIFICATION,
                unsure=True,
                clarification=t("You have no {item} left in your fridge.", item=chosen.item_name),
            )
        after_item = units.clean_number(max(0.0, before - consumed_item), digits=6)
        if after_item <= 1e-5:
            after_item = 0.0
        has_pkg = bool(chosen.package_size_quantity and chosen.package_size_unit)
        if has_pkg and chosen.package_size_quantity and chosen.package_size_unit:
            disp_unit = chosen.package_size_unit
            disp_before = units.fmt_quantity_unit(before * chosen.package_size_quantity, disp_unit)
            disp_amount = units.fmt_quantity_unit(consumed_item * chosen.package_size_quantity, disp_unit)
            disp_after = units.fmt_quantity_unit(after_item * chosen.package_size_quantity, disp_unit)
            req_qty = units.clean_number(consumed_item * chosen.package_size_quantity, digits=4)
            req_unit = disp_unit
        else:
            disp_unit = chosen.unit
            disp_before = units.fmt_quantity_unit(before, disp_unit)
            disp_amount = units.fmt_quantity_unit(consumed_item, disp_unit)
            disp_after = units.fmt_quantity_unit(after_item, disp_unit)
            req_qty = units.clean_number(consumed_item, digits=4)
            req_unit = chosen.unit
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.READY,
            requested_quantity=req_qty,
            requested_unit=req_unit,
            amount_consumed=consumed_item,
            quantity_after=after_item,
            display_unit=disp_unit,
            display_before=disp_before,
            display_amount=disp_amount,
            display_after=disp_after,
            unsure=False,
            clarification=None,
        )

    req_qty = _finite_number(raw.consumed_quantity)
    req_unit = _clean_optional_text(raw.consumed_unit) or chosen.unit

    if req_qty is None:
        available = units.fmt_quantity_unit(before, chosen.unit)
        question = (
            _clean_optional_text(raw.clarification)
            or t(
                "How much {item} did you eat? You have {available}.",
                item=chosen.item_name,
                available=available,
            )
        )
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.NEEDS_CLARIFICATION,
            unsure=True,
            clarification=question,
        )

    result = units.convert_for_item(
        requested_qty=req_qty,
        requested_unit=req_unit,
        item_qty=before,
        item_unit=chosen.unit,
        item_name=chosen.name_en or chosen.item_name,
        package_size_qty=chosen.package_size_quantity,
        package_size_unit=chosen.package_size_unit,
        check_stock=True,
    )

    if result.status == units.ConversionStatus.OK:
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.READY,
            requested_quantity=units.clean_number(req_qty, digits=4),
            requested_unit=req_unit,
            amount_consumed=result.amount_in_item_unit,
            quantity_after=result.quantity_after_item,
            display_unit=result.display_unit,
            display_before=result.display_before,
            display_amount=result.display_amount,
            display_after=result.display_after,
            unsure=False,
            clarification=None,
        )

    if result.status == units.ConversionStatus.NEEDS_PACKAGE_SIZE:
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.NEEDS_PACKAGE_SIZE,
            requested_quantity=units.clean_number(req_qty, digits=4),
            requested_unit=req_unit,
            display_unit=result.display_unit,
            needs_package_size=True,
            suggested_package_unit=result.suggested_package_unit,
            unsure=True,
            clarification=result.message,
        )

    if result.status == units.ConversionStatus.NEEDS_CONVERSION:
        return ConsumePreviewEntry(
            **base,
            status=ConsumeStatus.NEEDS_CLARIFICATION,
            requested_quantity=units.clean_number(req_qty, digits=4),
            requested_unit=req_unit,
            display_unit=result.display_unit,
            needs_conversion=True,
            unsure=True,
            clarification=result.message,
        )

    # EXCEEDS_STOCK or INVALID_AMOUNT
    return ConsumePreviewEntry(
        **base,
        status=ConsumeStatus.NEEDS_CLARIFICATION,
        requested_quantity=units.clean_number(req_qty, digits=4),
        requested_unit=req_unit,
        display_unit=result.display_unit,
        display_before=result.display_before,
        display_amount=result.display_amount,
        unsure=True,
        clarification=result.message,
    )


def _prepare_entry(
    raw: ConsumeAIEntry,
    index: int,
    by_id: Dict[str, FridgeItemResponse],
) -> ConsumePreviewEntry:
    spoken = _clean_optional_text(raw.spoken_text) or t("Item {number}", number=index + 1)

    candidate_ids: List[str] = []
    for candidate in [raw.matched_item_id, *raw.alternative_item_ids]:
        if candidate is None:
            continue
        cleaned = str(candidate).strip()
        if cleaned in by_id and cleaned not in candidate_ids:
            candidate_ids.append(cleaned)

    if not candidate_ids:
        return ConsumePreviewEntry(
            id=f"entry-{index}",
            spoken_text=spoken,
            status=ConsumeStatus.NOT_FOUND,
            unsure=False,
        )

    ordered_candidates = sorted(
        (by_id[candidate_id] for candidate_id in candidate_ids),
        key=_expiry_sort_key,
    )
    chosen = ordered_candidates[0]
    alternatives = [candidate.id for candidate in ordered_candidates[1:]]
    was_multiple = len(ordered_candidates) > 1
    suggested_item_id = chosen.id if was_multiple else None
    expiry = (chosen.expiration_date or "").strip()
    if was_multiple:
        suggestion_reason = (
            t("Expires soonest ({date})", date=expiry)
            if expiry
            else t("Suggested match (no expiry dates listed)")
        )
    else:
        suggestion_reason = None

    return _build_entry_with_conversion(
        entry_id=f"entry-{index}",
        spoken=spoken,
        chosen=chosen,
        raw=raw,
        alternatives=alternatives,
        suggested_item_id=suggested_item_id,
        suggestion_reason=suggestion_reason,
    )


def _merge_item_entries(entries: List[ConsumePreviewEntry]) -> List[ConsumePreviewEntry]:
    """Merge duplicate mentions of the same inventory item so stock is never double-counted."""
    merged: List[ConsumePreviewEntry] = []
    grouped: Dict[str, List[ConsumePreviewEntry]] = {}

    for entry in entries:
        if entry.item_id is None:
            merged.append(entry)
            continue
        if entry.item_id not in grouped:
            grouped[entry.item_id] = [entry]
            merged.append(entry)
        else:
            grouped[entry.item_id].append(entry)

    result: List[ConsumePreviewEntry] = []
    emitted = set()
    for entry in merged:
        if entry.item_id is None:
            result.append(entry)
            continue
        if entry.item_id in emitted:
            continue
        emitted.add(entry.item_id)
        group = grouped[entry.item_id]
        if len(group) == 1:
            result.append(group[0])
            continue

        first = group[0]
        spoken_parts: List[str] = []
        for member in group:
            part = member.spoken_text.strip()
            if part and part not in spoken_parts:
                spoken_parts.append(part)
        alternatives: List[str] = []
        for member in group:
            for alt in member.alternative_item_ids:
                if alt != first.item_id and alt not in alternatives:
                    alternatives.append(alt)
        suggested_item_id = next(
            (member.suggested_item_id for member in group if member.suggested_item_id),
            None,
        )
        suggestion_reason = next(
            (member.suggestion_reason for member in group if member.suggestion_reason),
            None,
        )
        base = first.model_dump()
        base.update(
            {
                "spoken_text": " + ".join(spoken_parts) or first.spoken_text,
                "alternative_item_ids": alternatives,
                "suggested_item_id": suggested_item_id,
                "suggestion_reason": suggestion_reason,
            }
        )

        if all(member.status == ConsumeStatus.READY for member in group):
            before = units.clean_number(float(first.quantity_before or 0), digits=6)
            total = units.clean_number(sum(float(member.amount_consumed or 0) for member in group), digits=6)
            if total > before + 1e-4:
                base.update(
                    {
                        "status": ConsumeStatus.NEEDS_CLARIFICATION,
                        "amount_consumed": None,
                        "quantity_after": None,
                        "display_after": None,
                        "unsure": True,
                        "clarification": t(
                            "That adds up to more {item} than you have ({available}). How much did you eat?",
                            item=first.item_name,
                            available=units.fmt_quantity_unit(before, first.unit),
                        ),
                    }
                )
            else:
                after = units.clean_number(max(0.0, before - total), digits=6)
                if after <= 1e-5:
                    after = 0.0
                base.update(
                    {
                        "status": ConsumeStatus.READY,
                        "amount_consumed": total,
                        "quantity_after": after,
                        "unsure": False,
                        "clarification": None,
                    }
                )
                # Update display strings if all share the same display_unit
                display_units = {m.display_unit for m in group if m.display_unit}
                if len(display_units) == 1:
                    d_unit = next(iter(display_units))
                    total_req = sum(float(m.requested_quantity or 0) for m in group)
                    conv = units.convert_for_item(
                        requested_qty=total_req,
                        requested_unit=d_unit,
                        item_qty=before,
                        item_unit=first.unit or "",
                        item_name=first.item_name or "",
                        package_size_qty=first.package_size_quantity,
                        package_size_unit=first.package_size_unit,
                        check_stock=True,
                    )
                    if conv.status == units.ConversionStatus.OK:
                        base.update(
                            {
                                "display_unit": conv.display_unit,
                                "display_before": conv.display_before,
                                "display_amount": conv.display_amount,
                                "display_after": conv.display_after,
                                "requested_quantity": units.clean_number(total_req, digits=4),
                                "requested_unit": d_unit,
                            }
                        )
        else:
            needs_pkg = next((m for m in group if m.needs_package_size), None)
            if needs_pkg is not None:
                base.update(needs_pkg.model_dump())
                base["spoken_text"] = " + ".join(spoken_parts) or first.spoken_text
            else:
                questions: List[str] = []
                for member in group:
                    question = _clean_optional_text(member.clarification)
                    if question and question not in questions:
                        questions.append(question)
                base.update(
                    {
                        "status": ConsumeStatus.NEEDS_CLARIFICATION,
                        "amount_consumed": None,
                        "quantity_after": None,
                        "unsure": True,
                        "clarification": (
                            " ".join(questions[:2])
                            if questions
                            else t(
                                "How much {item} did you eat? You have {available}.",
                                item=first.item_name,
                                available=units.fmt_quantity_unit(
                                    float(first.quantity_before or 0), first.unit
                                ),
                            )
                        ),
                    }
                )
        result.append(ConsumePreviewEntry(**base))

    return result


def build_consume_preview(
    raw: ConsumeAIResult,
    inventory: Sequence[FridgeItemResponse],
) -> List[ConsumePreviewEntry]:
    """Run deterministic unit conversions on Gemini's parsed food/amount mentions."""
    by_id = {item.id: item for item in inventory}
    prepared = [
        _prepare_entry(entry, index, by_id)
        for index, entry in enumerate(raw.entries[:30])
    ]
    merged = _merge_item_entries(prepared)
    for index, entry in enumerate(merged):
        entry.id = f"consume-{index}"
    return merged


def _format_inventory(inventory: Sequence[FridgeItemResponse]) -> str:
    lines: List[str] = []
    for item in sorted(inventory, key=lambda candidate: candidate.item_name.lower()):
        expiry = item.expiration_date or "none"
        estimated = " (estimated)" if item.expiration_date and item.expiration_is_estimated else ""
        pkg = (
            f" | package_size: 1 {item.unit} = {units.fmt_quantity_unit(item.package_size_quantity, item.package_size_unit)}"
            if item.package_size_quantity and item.package_size_unit
            else ""
        )
        canonical = getattr(item, "name_en", None)
        canonical_part = f" | name_en: {canonical}" if canonical else ""
        lines.append(
            f"- id: {item.id} | name: {item.item_name}{canonical_part} | category: {item.category} | "
            f"quantity: {units.fmt_number(item.quantity, 4)} {item.unit}{pkg} | expires: {expiry}{estimated}"
        )
    return "\n".join(lines)


class AIConsumeService:
    def __init__(self):
        self.client = None

    def _get_client(self):
        if self.client is None:
            self.client = create_gemini_client()
        return self.client

    def analyze(self, text: str, inventory: Sequence[FridgeItemResponse], language: Optional[str] = None) -> ConsumeAIResult:
        language_name = get_language_name(normalize_language(language) or get_language())
        schema_str = json.dumps(ConsumeAIResult.model_json_schema(), separators=(",", ":"))
        system_instruction = (
            CONSUME_PROMPT.format(today=date.today().isoformat())
            + f"\n\nReply in {language_name}. The user may type in {language_name}; understand it and match inventory items by their names or canonical English names.\n"
            + f"\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"
        )
        contents = (
            f"User message:\n{text.strip()}\n\n"
            f"Current inventory (use these exact ids only):\n{_format_inventory(inventory)}"
        )

        response = generate_gemini_content(
            self._get_client(),
            operation="consume preview",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=ConsumeAIResult,
            ),
        )
        logger.info("AI response received for consume matching")
        raw_text = response.text or ""
        logger.debug("Raw consume LLM output:\n%s", raw_text)
        if not raw_text.strip():
            raise ValueError("Gemini returned an empty consume response.")
        return ConsumeAIResult.model_validate_json(raw_text)

    def estimate_dish(self, text: str, language: Optional[str] = None) -> ConsumeDishAIResult:
        """Estimate typical ingredients for a dish mention (no inventory math here)."""
        language_name = get_language_name(normalize_language(language) or get_language())
        schema_str = json.dumps(ConsumeDishAIResult.model_json_schema(), separators=(",", ":"))
        system_instruction = (
            DISH_PROMPT.format(today=date.today().isoformat())
            + f"\n\nReply in {language_name}. The user may type in {language_name}; write dish_name, summary, ingredient names and clarifications in {language_name}, and canonical English names in name_en.\n"
            + f"\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"
        )
        contents = f"Dish the user ate:\n{text.strip()}"

        response = generate_gemini_content(
            self._get_client(),
            operation="consume dish estimate",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=ConsumeDishAIResult,
            ),
        )
        logger.info("AI response received for consume dish estimate")
        raw_text = response.text or ""
        logger.debug("Raw dish estimate LLM output:\n%s", raw_text)
        if not raw_text.strip():
            raise ValueError("Gemini returned an empty dish estimate response.")
        result = ConsumeDishAIResult.model_validate_json(raw_text)
        if not result.ingredients:
            raise ValueError("Gemini returned no ingredients for that dish.")
        return result
