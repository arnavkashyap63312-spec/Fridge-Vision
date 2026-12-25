import json
import math
import os
from datetime import date
from typing import Dict, List, Optional, Sequence, Tuple

from google import genai
from google.genai import types
from tenacity import retry, retry_if_exception, stop_after_attempt, wait_exponential

from app.core.config import settings
from app.core.gemini import is_retryable_gemini_error, log_gemini_retry
from app.core.logger import get_logger
from app.schemas.consume import (
    ConsumeAIEntry,
    ConsumeAIResult,
    ConsumePreviewEntry,
    ConsumeStatus,
)
from app.schemas.fridge import FridgeItemResponse

logger = get_logger(__name__)


CONSUME_PROMPT = """
You are the Consume assistant for Fridge Vision, a smart kitchen inventory app.
The user will describe what they ate or drank. Match it ONLY against the inventory
provided in the user message, using the exact inventory item ids given.
Today's date is {today}.

Return one JSON object matching the provided schema with these rules:

1. Split the user's message into distinct foods and drinks.
   - Return one entry per distinct inventory item.
   - If the same inventory item is mentioned more than once, combine those mentions into one entry with a summed amount.
   - `spoken_text` must be the short phrase from the user's message, e.g. "2 eggs" or "half the milk".
   - NEVER invent an item id or a food that is not in the inventory.

2. Matching:
   - Use only ids from the inventory list for `matched_item_id` and `alternative_item_ids`.
   - If nothing in the inventory matches a mentioned food/drink, return an entry with
     `matched_item_id: null`, `alternative_item_ids: []`, `unsure: false`, and null amount fields.
   - If several inventory items could reasonably match the same mention, pick the item with the
     earliest `expiration_date` as `matched_item_id` (items with no expiration date rank last),
     put the other plausible items in `alternative_item_ids` ordered by earliest expiration first,
     and do NOT set `unsure` solely because multiple items matched.
   - Only include genuinely plausible alternatives, never unrelated items.

3. Amounts & units:
   - Express `amount_consumed` and `amount_remaining` in the matched item's inventory unit.
   - Convert units only when the conversion is exact and unambiguous in this context.
     Example: "2 cups of milk" with a 1-gallon milk jug = 0.125 gallons consumed and 0.875 left.
   - "half the milk" (or "half the cheese") means half of the matched item's current quantity.
   - "all the bread" / "the rest of the bread" means the full current quantity.
   - Countable amounts such as "2 eggs" work when the item's unit is countable (items, eggs,
     slices, cans, bottles, loaves, cartons, etc.). If the item is measured by weight/volume and
     the user gives a count without an exact conversion (e.g. "2 slices of cheese" when cheese
     is 200 g), mark unsure and ask.
   - If units are incompatible or uncertain (e.g. grams of milk measured in gallons, a bowl of
     rice with no weight, a splash of juice), mark unsure and ask instead of guessing.

4. Vague amounts:
   - Words like "some", "a little", "a bit", "a few", "a handful", "a splash", "some of",
     "part of", or an unspecified portion are vague.
   - For vague amounts set `unsure: true`, `amount_consumed: null`, `amount_remaining: null`, and
     write a short clarification asking how much, including the available quantity and unit.
     Use grammatically correct quantity wording ("1 item", "2 items", "0.5 cartons").
   - Never guess a number for a vague amount.

5. Stock bounds:
   - `amount_consumed` must be greater than 0 and no more than the item's current quantity.
   - `amount_remaining` must equal current quantity minus `amount_consumed` and be >= 0.
   - If the user says they ate more than what is available, set `unsure: true`, both amount fields
     null, and ask a short clarification saying how much is available.

6. When `unsure` is true, set `amount_consumed: null`, `amount_remaining: null`, and
   `clarification` to one short direct question naming the item and available amount.
   When `unsure` is false, set `clarification: null`.

7. Keep `summary` to one short sentence.
"""


def _fmt_number(value: float) -> str:
    rounded = round(float(value), 4)
    if rounded == int(rounded):
        return str(int(rounded))
    return f"{rounded:g}"


_UNIT_SINGULARS = {
    "items": "item",
    "cartons": "carton",
    "bottles": "bottle",
    "cans": "can",
    "jars": "jar",
    "bags": "bag",
    "boxes": "box",
    "bunches": "bunch",
    "cloves": "clove",
    "loaves": "loaf",
    "slices": "slice",
    "packs": "pack",
    "packages": "package",
    "tubs": "tub",
    "cups": "cup",
    "gallons": "gallon",
    "quarts": "quart",
    "pints": "pint",
    "heads": "head",
    "stalks": "stalk",
    "pieces": "piece",
    "pcs": "pc",
}


def _fmt_quantity_unit(quantity: float, unit: str) -> str:
    cleaned = (unit or "").strip()
    if not cleaned:
        return _fmt_number(quantity)
    if abs(float(quantity) - 1) <= 1e-6:
        cleaned = _UNIT_SINGULARS.get(cleaned.lower(), cleaned)
    return f"{_fmt_number(quantity)} {cleaned}"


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
        "quantity_before": round(float(item.quantity), 4),
    }


def _clarification_for(
    raw: ConsumeAIEntry,
    item: FridgeItemResponse,
    before: float,
    amount: Optional[float],
    *,
    exceeds: bool,
    inconsistent: bool,
) -> str:
    existing = _clean_optional_text(raw.clarification)
    if existing:
        return existing
    name = item.item_name
    available = _fmt_quantity_unit(before, item.unit)
    if before <= 0:
        return f"You have no {name} left in your fridge. How much did you eat?"
    if exceeds:
        return f"You only have {available} of {name}. How much did you eat?"
    if amount is not None and (inconsistent or raw.unsure):
        return f"Just to check the {name}: how much did you eat? You have {available}."
    return f"How much {name} did you eat? You have {available}."


def _prepare_entry(
    raw: ConsumeAIEntry,
    index: int,
    by_id: Dict[str, FridgeItemResponse],
) -> ConsumePreviewEntry:
    spoken = _clean_optional_text(raw.spoken_text) or f"Item {index + 1}"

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
            f"Expires soonest ({expiry})" if expiry else "Suggested match (no expiry dates listed)"
        )
    else:
        suggestion_reason = None

    before = round(float(chosen.quantity), 4)
    amount = _finite_number(raw.amount_consumed)
    remaining = _finite_number(raw.amount_remaining, allow_zero=True)
    tolerance = max(0.001, before * 0.005)

    exceeds = before <= 0 or (amount is not None and amount > before + 0.0001)
    inconsistent = (
        remaining is not None
        and amount is not None
        and abs(remaining - max(0.0, before - amount)) > tolerance
    )
    needs_clarification = (
        raw.unsure or amount is None or amount <= 0 or exceeds or inconsistent or remaining is None
    )

    if needs_clarification:
        clarification = _clarification_for(
            raw,
            chosen,
            before,
            amount,
            exceeds=exceeds,
            inconsistent=inconsistent,
        )
        return ConsumePreviewEntry(
            id=f"entry-{index}",
            spoken_text=spoken,
            status=ConsumeStatus.NEEDS_CLARIFICATION,
            **_item_snapshot(chosen),
            amount_consumed=None,
            quantity_after=None,
            unsure=True,
            clarification=clarification,
            alternative_item_ids=alternatives,
            suggested_item_id=suggested_item_id,
            suggestion_reason=suggestion_reason,
        )

    consumed = min(round(amount, 4), before)
    if consumed <= 0:
        return ConsumePreviewEntry(
            id=f"entry-{index}",
            spoken_text=spoken,
            status=ConsumeStatus.NEEDS_CLARIFICATION,
            **_item_snapshot(chosen),
            unsure=True,
            clarification=_clarification_for(
                raw, chosen, before, None, exceeds=False, inconsistent=False
            ),
            alternative_item_ids=alternatives,
            suggested_item_id=suggested_item_id,
            suggestion_reason=suggestion_reason,
        )

    after = round(max(0.0, before - consumed), 4)
    if after <= 1e-9:
        after = 0.0

    return ConsumePreviewEntry(
        id=f"entry-{index}",
        spoken_text=spoken,
        status=ConsumeStatus.READY,
        **_item_snapshot(chosen),
        amount_consumed=consumed,
        quantity_after=after,
        unsure=False,
        clarification=None,
        alternative_item_ids=alternatives,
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
            merged.append(entry)  # placeholder; replaced during the grouping pass below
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
            before = round(float(first.quantity_before or 0), 4)
            total = round(sum(float(member.amount_consumed or 0) for member in group), 4)
            if total > before + 0.0001:
                base.update(
                    {
                        "status": ConsumeStatus.NEEDS_CLARIFICATION,
                        "amount_consumed": None,
                        "quantity_after": None,
                        "unsure": True,
                        "clarification": (
                            f"That adds up to more {first.item_name} than you have "
                            f"({_fmt_quantity_unit(before, first.unit)}). How much did you eat?"
                        ),
                    }
                )
            else:
                after = round(max(0.0, before - total), 4)
                if after <= 1e-9:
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
                        else f"How much {first.item_name} did you eat? "
                        f"You have {_fmt_quantity_unit(float(first.quantity_before or 0), first.unit)}."
                    ),
                }
            )
        result.append(ConsumePreviewEntry(**base))

    return result


def build_consume_preview(
    raw: ConsumeAIResult,
    inventory: Sequence[FridgeItemResponse],
) -> List[ConsumePreviewEntry]:
    """Validate Gemini's structured response against the actual active inventory."""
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
        lines.append(
            f"- id: {item.id} | name: {item.item_name} | category: {item.category} | "
            f"quantity: {_fmt_number(item.quantity)} {item.unit} | expires: {expiry}{estimated}"
        )
    return "\n".join(lines)


class AIConsumeService:
    def __init__(self):
        gemini_api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is missing in .env")
        self.client = genai.Client(api_key=gemini_api_key)

    @retry(
        retry=retry_if_exception(is_retryable_gemini_error),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        stop=stop_after_attempt(4),
        before_sleep=log_gemini_retry,
    )
    def _call_gemini_with_retry(self, contents: str, system_instruction: str):
        return self.client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=ConsumeAIResult,
            ),
        )

    def analyze(self, text: str, inventory: Sequence[FridgeItemResponse]) -> ConsumeAIResult:
        schema_str = json.dumps(ConsumeAIResult.model_json_schema(), indent=2)
        system_instruction = (
            CONSUME_PROMPT.format(today=date.today().isoformat())
            + f"\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"
        )
        contents = (
            f"User message:\n{text.strip()}\n\n"
            f"Current inventory (use these exact ids only):\n{_format_inventory(inventory)}"
        )

        response = self._call_gemini_with_retry(contents, system_instruction)
        logger.info("AI response received for consume matching")
        raw_text = response.text or ""
        logger.debug("Raw consume LLM output:\n%s", raw_text)
        if not raw_text.strip():
            raise ValueError("Gemini returned an empty consume response.")
        return ConsumeAIResult.model_validate_json(raw_text)
