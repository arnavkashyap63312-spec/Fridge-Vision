"""Deterministic unit conversion engine for Fridge Vision.

All unit math happens here in pure Python — never in an AI prompt.
Supports:
- Volume (US customary & metric): tsp, tbsp, fl oz, cup, pint, quart, gallon, ml, L
- Weight: g, kg, oz, lb
- Counts: egg, slice, stick, can, dozen
- Package sizes stored per item (e.g. 1 carton = 12 eggs, 1 bottle = 1 gallon)

Weight <-> volume conversions are refused unless the food has a reliable,
well-established density entry in `_RELIABLE_DENSITIES_G_PER_ML`.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from enum import Enum
from typing import Dict, Optional, Tuple


class ConversionStatus(str, Enum):
    OK = "ok"
    NEEDS_PACKAGE_SIZE = "needs_package_size"
    NEEDS_CONVERSION = "needs_conversion"
    INVALID_AMOUNT = "invalid_amount"
    EXCEEDS_STOCK = "exceeds_stock"


@dataclass(frozen=True)
class UnitDef:
    canonical: str
    plural: str
    dimension: str  # "volume", "weight", "count", "container"
    to_base: float  # ml for volume, g for weight, 1 for count/container (12 for dozen)


# Exact US customary liquid factors (anchored on 1 US gallon = 3785.411784 ml)
_ML_PER_US_GALLON = 3785.411784
_ML_PER_US_QUART = _ML_PER_US_GALLON / 4.0
_ML_PER_US_PINT = _ML_PER_US_GALLON / 8.0
_ML_PER_US_CUP = _ML_PER_US_GALLON / 16.0
_ML_PER_US_FL_OZ = _ML_PER_US_GALLON / 128.0
_ML_PER_US_TBSP = _ML_PER_US_GALLON / 256.0
_ML_PER_US_TSP = _ML_PER_US_GALLON / 768.0

# Exact international avoirdupois weight factors
_G_PER_LB = 453.59237
_G_PER_OZ = _G_PER_LB / 16.0

_UNIT_DEFS: Dict[str, UnitDef] = {
    # Volume
    "tsp": UnitDef("tsp", "tsp", "volume", _ML_PER_US_TSP),
    "tbsp": UnitDef("tbsp", "tbsp", "volume", _ML_PER_US_TBSP),
    "fl oz": UnitDef("fl oz", "fl oz", "volume", _ML_PER_US_FL_OZ),
    "cup": UnitDef("cup", "cups", "volume", _ML_PER_US_CUP),
    "pint": UnitDef("pint", "pints", "volume", _ML_PER_US_PINT),
    "quart": UnitDef("quart", "quarts", "volume", _ML_PER_US_QUART),
    "gallon": UnitDef("gallon", "gallons", "volume", _ML_PER_US_GALLON),
    "ml": UnitDef("ml", "ml", "volume", 1.0),
    "L": UnitDef("L", "L", "volume", 1000.0),
    # Weight
    "g": UnitDef("g", "g", "weight", 1.0),
    "kg": UnitDef("kg", "kg", "weight", 1000.0),
    "oz": UnitDef("oz", "oz", "weight", _G_PER_OZ),
    "lb": UnitDef("lb", "lbs", "weight", _G_PER_LB),
    # Counts
    "egg": UnitDef("egg", "eggs", "count", 1.0),
    "slice": UnitDef("slice", "slices", "count", 1.0),
    "stick": UnitDef("stick", "sticks", "count", 1.0),
    "can": UnitDef("can", "cans", "count", 1.0),
    "dozen": UnitDef("dozen", "dozen", "dozen", 12.0),
    # Generic containers (require stored package_size to convert to inner units)
    "carton": UnitDef("carton", "cartons", "container", 1.0),
    "bottle": UnitDef("bottle", "bottles", "container", 1.0),
    "box": UnitDef("box", "boxes", "container", 1.0),
    "pack": UnitDef("pack", "packs", "container", 1.0),
    "package": UnitDef("package", "packages", "container", 1.0),
    "bag": UnitDef("bag", "bags", "container", 1.0),
    "jar": UnitDef("jar", "jars", "container", 1.0),
    "tub": UnitDef("tub", "tubs", "container", 1.0),
    "loaf": UnitDef("loaf", "loaves", "container", 1.0),
    "bunch": UnitDef("bunch", "bunches", "container", 1.0),
    "head": UnitDef("head", "heads", "container", 1.0),
    "container": UnitDef("container", "containers", "container", 1.0),
    "block": UnitDef("block", "blocks", "container", 1.0),
    "bar": UnitDef("bar", "bars", "container", 1.0),
    "item": UnitDef("item", "items", "count", 1.0),
    "piece": UnitDef("piece", "pieces", "count", 1.0),
}

_ALIASES: Dict[str, str] = {
    # Volume
    "tsp": "tsp",
    "tsp.": "tsp",
    "tsps": "tsp",
    "teaspoon": "tsp",
    "teaspoons": "tsp",
    "tbsp": "tbsp",
    "tbsp.": "tbsp",
    "tbsps": "tbsp",
    "tbs": "tbsp",
    "tablespoon": "tbsp",
    "tablespoons": "tbsp",
    "fl oz": "fl oz",
    "fl. oz": "fl oz",
    "fl. oz.": "fl oz",
    "floz": "fl oz",
    "fluid oz": "fl oz",
    "fluid ounce": "fl oz",
    "fluid ounces": "fl oz",
    "cup": "cup",
    "cups": "cup",
    "c": "cup",
    "pt": "pint",
    "pt.": "pint",
    "pts": "pint",
    "pint": "pint",
    "pints": "pint",
    "qt": "quart",
    "qt.": "quart",
    "qts": "quart",
    "quart": "quart",
    "quarts": "quart",
    "gal": "gallon",
    "gal.": "gallon",
    "gals": "gallon",
    "gallon": "gallon",
    "gallons": "gallon",
    "us gallon": "gallon",
    "us gallons": "gallon",
    "ml": "ml",
    "ml.": "ml",
    "milliliter": "ml",
    "milliliters": "ml",
    "millilitre": "ml",
    "millilitres": "ml",
    "l": "L",
    "l.": "L",
    "liter": "L",
    "liters": "L",
    "litre": "L",
    "litres": "L",
    # Weight
    "g": "g",
    "g.": "g",
    "gm": "g",
    "gms": "g",
    "gram": "g",
    "grams": "g",
    "kg": "kg",
    "kg.": "kg",
    "kgs": "kg",
    "kilogram": "kg",
    "kilograms": "kg",
    "oz": "oz",
    "oz.": "oz",
    "ounce": "oz",
    "ounces": "oz",
    "lb": "lb",
    "lb.": "lb",
    "lbs": "lb",
    "lbs.": "lb",
    "pound": "lb",
    "pounds": "lb",
    # Counts
    "egg": "egg",
    "eggs": "egg",
    "slice": "slice",
    "slices": "slice",
    "stick": "stick",
    "sticks": "stick",
    "can": "can",
    "cans": "can",
    "dozen": "dozen",
    "dozens": "dozen",
    "doz": "dozen",
    "doz.": "dozen",
    # Containers
    "carton": "carton",
    "cartons": "carton",
    "bottle": "bottle",
    "bottles": "bottle",
    "box": "box",
    "boxes": "box",
    "pack": "pack",
    "packs": "pack",
    "pkg": "package",
    "package": "package",
    "packages": "package",
    "bag": "bag",
    "bags": "bag",
    "jar": "jar",
    "jars": "jar",
    "tub": "tub",
    "tubs": "tub",
    "loaf": "loaf",
    "loaves": "loaf",
    "bunch": "bunch",
    "bunches": "bunch",
    "head": "head",
    "heads": "head",
    "container": "container",
    "containers": "container",
    "block": "block",
    "blocks": "block",
    "bar": "bar",
    "bars": "bar",
    "item": "item",
    "items": "item",
    "piece": "piece",
    "pieces": "piece",
    "pc": "piece",
    "pcs": "piece",
}

# Only foods with a well-established, reliable weight <-> volume density.
# Checked via careful token matching to avoid false positives (e.g. peanut butter != butter).
_WATER_EXCLUDE = ("sparkling", "coconut", "tonic", "rose")
_BUTTER_EXCLUDE = ("peanut", "almond", "cashew", "apple", "body", "cocoa", "shea", "sunflower", "nut")
_MILK_EXCLUDE = ("condensed", "evaporated", "powder", "powdered", "dried", "coconut", "malted")


def get_reliable_density_g_per_ml(item_name: Optional[str]) -> Optional[float]:
    """Return g/ml ONLY for foods with a reliable, standard density."""
    if not item_name:
        return None
    name = " ".join(item_name.lower().split())
    tokens = set(re.findall(r"[a-z]+", name))

    if "butter" in tokens and not (tokens & set(_BUTTER_EXCLUDE)):
        # USDA standard: 1 US cup butter = 226.796 g (= 8 oz = 2 US sticks)
        return (_G_PER_LB / 2.0) / _ML_PER_US_CUP

    if "water" in tokens and not (tokens & set(_WATER_EXCLUDE)):
        return 1.0

    if "milk" in tokens and not (tokens & set(_MILK_EXCLUDE)):
        # USDA standard: 1 US cup milk ≈ 244 g (1.0313 g/ml)
        return 244.0 / _ML_PER_US_CUP

    return None


def _is_butter_item(item_name: Optional[str]) -> bool:
    if not item_name:
        return False
    tokens = set(re.findall(r"[a-z]+", item_name.lower()))
    return "butter" in tokens and not (tokens & set(_BUTTER_EXCLUDE))


def _is_egg_item(item_name: Optional[str]) -> bool:
    if not item_name:
        return False
    tokens = set(re.findall(r"[a-z]+", item_name.lower()))
    return "egg" in tokens or "eggs" in tokens


def normalize_unit(unit: Optional[str]) -> Optional[str]:
    """Normalize a raw unit string to its canonical key, or None if blank."""
    if unit is None:
        return None
    cleaned = " ".join(str(unit).strip().lower().split())
    if not cleaned:
        return None
    if cleaned in _ALIASES:
        return _ALIASES[cleaned]
    return cleaned


def get_unit_def(unit: Optional[str]) -> Optional[UnitDef]:
    canon = normalize_unit(unit)
    if canon is None:
        return None
    return _UNIT_DEFS.get(canon)


def is_container_unit(unit: Optional[str]) -> bool:
    udef = get_unit_def(unit)
    return udef is not None and udef.dimension == "container"


def clean_number(value: float, digits: int = 6) -> float:
    """Round floating point noise and snap values extremely close to integers."""
    rounded = round(float(value), digits)
    if abs(rounded - round(rounded)) <= 1e-4:
        return float(round(rounded))
    # Snap common halves/quarters/thirds only when within floating noise (1e-4)
    return rounded + 0.0


def fmt_number(value: float, max_decimals: int = 2) -> str:
    """Human-friendly number formatting (e.g. 10, 14, 1.5, 0.25)."""
    cleaned = clean_number(value, digits=4)
    if cleaned == int(cleaned):
        return str(int(cleaned))
    formatted = f"{cleaned:.{max_decimals}f}".rstrip("0").rstrip(".")
    return formatted if formatted != "-0" else "0"


def fmt_quantity_unit(quantity: float, unit: Optional[str]) -> str:
    cleaned_qty = clean_number(quantity, digits=4)
    raw_unit = (unit or "").strip()
    if not raw_unit:
        return fmt_number(cleaned_qty)
    udef = get_unit_def(raw_unit)
    if udef is not None:
        label = udef.canonical if abs(cleaned_qty - 1.0) <= 1e-4 else udef.plural
        return f"{fmt_number(cleaned_qty)} {label}"
    return f"{fmt_number(cleaned_qty)} {raw_unit}"


def _convert_direct_same_or_compatible(
    amount: float,
    from_unit: str,
    to_unit: str,
    item_name: Optional[str] = None,
) -> Optional[float]:
    """Convert amount from from_unit directly into to_unit if possible without package size."""
    f_canon = normalize_unit(from_unit)
    t_canon = normalize_unit(to_unit)
    if not f_canon or not t_canon:
        return None
    if f_canon == t_canon:
        return amount

    f_def = _UNIT_DEFS.get(f_canon)
    t_def = _UNIT_DEFS.get(t_canon)
    if not f_def or not t_def:
        return None

    # Same metric/US family: volume -> volume, weight -> weight
    if f_def.dimension == t_def.dimension and f_def.dimension in ("volume", "weight"):
        return amount * (f_def.to_base / t_def.to_base)

    # Dozen <-> countable unit (e.g. dozen <-> egg, item, piece, etc.)
    if f_def.dimension == "dozen" and t_def.dimension == "count":
        return amount * 12.0
    if f_def.dimension == "count" and t_def.dimension == "dozen":
        return amount / 12.0

    # Eggs special equivalence: generic "item"/"piece" <-> "egg" only for egg items
    if _is_egg_item(item_name):
        if {f_canon, t_canon} <= {"egg", "item", "piece"}:
            return amount

    # Standard US butter stick equivalence:
    # 1 US stick of butter = 1/2 cup = 8 tbsp = 24 tsp = 4 oz = 1/4 lb = 113.398 g
    if _is_butter_item(item_name):
        if f_canon == "stick" and t_def.dimension == "weight":
            grams = amount * (_G_PER_LB / 4.0)
            return grams / t_def.to_base
        if t_canon == "stick" and f_def.dimension == "weight":
            grams = amount * f_def.to_base
            return grams / (_G_PER_LB / 4.0)
        if f_canon == "stick" and t_def.dimension == "volume":
            ml = amount * (_ML_PER_US_CUP / 2.0)
            return ml / t_def.to_base
        if t_canon == "stick" and f_def.dimension == "volume":
            ml = amount * f_def.to_base
            return ml / (_ML_PER_US_CUP / 2.0)

    # Weight <-> volume ONLY with a reliable food density
    if {f_def.dimension, t_def.dimension} == {"weight", "volume"}:
        density = get_reliable_density_g_per_ml(item_name)
        if density is None:
            return None
        if f_def.dimension == "weight":
            grams = amount * f_def.to_base
            ml = grams / density
            return ml / t_def.to_base
        else:
            ml = amount * f_def.to_base
            grams = ml * density
            return grams / t_def.to_base

    return None


@dataclass
class ConversionResult:
    status: ConversionStatus
    amount_in_item_unit: Optional[float] = None
    quantity_before_item: Optional[float] = None
    quantity_after_item: Optional[float] = None
    display_unit: Optional[str] = None
    display_before: Optional[str] = None
    display_amount: Optional[str] = None
    display_after: Optional[str] = None
    suggested_package_unit: Optional[str] = None
    message: Optional[str] = None
    used_density: bool = False


def convert_for_item(
    *,
    requested_qty: float,
    requested_unit: Optional[str],
    item_qty: float,
    item_unit: str,
    item_name: str,
    package_size_qty: Optional[float] = None,
    package_size_unit: Optional[str] = None,
    check_stock: bool = True,
) -> ConversionResult:
    """Convert a requested amount (from Consume or a Recipe) into the item's stored unit.

    All arithmetic is performed deterministically in Python.
    Returns user-friendly `display_before`, `display_amount`, `display_after`
    in the most intuitive unit (e.g., '12 eggs', '2 eggs', '10 eggs'; or
    '16 cups', '2 cups', '14 cups').
    """
    if not math.isfinite(requested_qty) or requested_qty <= 0:
        return ConversionResult(
            status=ConversionStatus.INVALID_AMOUNT,
            message="Please enter an amount greater than 0.",
        )

    item_qty_f = float(item_qty)
    req_unit = (requested_unit or "").strip() or item_unit
    req_canon = normalize_unit(req_unit) or req_unit
    item_canon = normalize_unit(item_unit) or item_unit

    has_pkg = (
        package_size_qty is not None
        and math.isfinite(float(package_size_qty))
        and float(package_size_qty) > 0
        and bool((package_size_unit or "").strip())
    )
    pkg_qty = float(package_size_qty) if has_pkg else None
    pkg_unit = (package_size_unit or "").strip() if has_pkg else None

    # 1. If the user asks in the exact same unit as stored (e.g. 1 carton from 2 cartons)
    if req_canon == item_canon:
        amount_in_item = requested_qty
        # If stored as a container with a known package size, display in inner unit?
        # Keep in requested unit (the container) so "1 carton -> 0 cartons" is intuitive.
        disp_unit = req_unit
        before_in_disp = item_qty_f
        amt_in_disp = requested_qty
        return _finalize_result(
            amount_in_item=amount_in_item,
            item_qty=item_qty_f,
            item_unit=item_unit,
            item_name=item_name,
            display_unit=disp_unit,
            before_in_display=before_in_disp,
            amount_in_display=amt_in_disp,
            check_stock=check_stock,
        )

    # 2. Try direct conversion without package size (e.g. cups <-> gallons, oz <-> lb, dozen <-> eggs)
    direct_item_amt = _convert_direct_same_or_compatible(
        requested_qty, req_unit, item_unit, item_name
    )
    if direct_item_amt is not None:
        # Display in the requested unit when it's smaller/more intuitive (e.g. cups from gallon)
        before_in_req = _convert_direct_same_or_compatible(
            item_qty_f, item_unit, req_unit, item_name
        )
        req_def = _UNIT_DEFS.get(req_canon)
        item_def = _UNIT_DEFS.get(item_canon)
        used_density = (
            req_def is not None
            and item_def is not None
            and {req_def.dimension, item_def.dimension} == {"weight", "volume"}
        )
        if before_in_req is not None:
            return _finalize_result(
                amount_in_item=direct_item_amt,
                item_qty=item_qty_f,
                item_unit=item_unit,
                item_name=item_name,
                display_unit=req_unit,
                before_in_display=before_in_req,
                amount_in_display=requested_qty,
                check_stock=check_stock,
                used_density=used_density,
            )

    # 3. Try converting via the item's stored package size (e.g. 1 carton = 12 eggs, 1 bottle = 1 gallon)
    if has_pkg and pkg_qty is not None and pkg_unit is not None:
        # Express requested amount in package_size_unit
        req_in_pkg_unit = _convert_direct_same_or_compatible(
            requested_qty, req_unit, pkg_unit, item_name
        )
        if req_in_pkg_unit is not None:
            amount_in_item = req_in_pkg_unit / pkg_qty
            # Display in the requested unit if it converts cleanly, otherwise package_size_unit
            before_total_pkg = item_qty_f * pkg_qty
            before_in_req = _convert_direct_same_or_compatible(
                before_total_pkg, pkg_unit, req_unit, item_name
            )
            req_def = _UNIT_DEFS.get(req_canon)
            pkg_def = _UNIT_DEFS.get(normalize_unit(pkg_unit) or pkg_unit)
            used_density = (
                req_def is not None
                and pkg_def is not None
                and {req_def.dimension, pkg_def.dimension} == {"weight", "volume"}
            )
            if before_in_req is not None:
                return _finalize_result(
                    amount_in_item=amount_in_item,
                    item_qty=item_qty_f,
                    item_unit=item_unit,
                    item_name=item_name,
                    display_unit=req_unit,
                    before_in_display=before_in_req,
                    amount_in_display=requested_qty,
                    check_stock=check_stock,
                    used_density=used_density,
                )
            return _finalize_result(
                amount_in_item=amount_in_item,
                item_qty=item_qty_f,
                item_unit=item_unit,
                item_name=item_name,
                display_unit=pkg_unit,
                before_in_display=before_total_pkg,
                amount_in_display=req_in_pkg_unit,
                check_stock=check_stock,
                used_density=used_density,
            )

        # We have a package size (e.g. 1 pack = 8 oz), and the user asked in an incompatible
        # unit (e.g. 2 slices or 1 cup of cheese). Explain clearly without guessing.
        item_singular = fmt_quantity_unit(1, item_unit)
        pkg_desc = fmt_quantity_unit(pkg_qty, pkg_unit)
        return ConversionResult(
            status=ConversionStatus.NEEDS_CONVERSION,
            display_unit=req_unit,
            message=(
                f"I know {item_singular} of {item_name} is {pkg_desc}, "
                f"but I can't convert {fmt_quantity_unit(requested_qty, req_unit)} to {pkg_unit} reliably. "
                f"How much {pkg_unit} did you use?"
            ),
        )

    # 4. No package size stored yet: if the item uses a container unit (carton, bottle, loaf,
    #    box, pack, bag, etc.), ask once so we can save it!
    req_def = _UNIT_DEFS.get(req_canon)
    item_def = _UNIT_DEFS.get(item_canon)

    if is_container_unit(item_unit) or (
        item_canon in ("item", "piece") and req_canon in ("egg", "slice", "stick", "can", "cup", "tbsp", "tsp", "fl oz", "pint", "quart", "gallon", "ml", "L", "g", "kg", "oz", "lb")
    ):
        suggested_pkg_unit = _default_package_unit_label(req_unit)
        item_singular = fmt_quantity_unit(1, item_unit)
        return ConversionResult(
            status=ConversionStatus.NEEDS_PACKAGE_SIZE,
            suggested_package_unit=suggested_pkg_unit,
            display_unit=req_unit,
            message=(
                f"How many {suggested_pkg_unit} are in {item_singular} of {item_name}? "
                "I'll save that for next time."
            ),
        )

    # 5. Weight <-> volume without a reliable density
    if (
        req_def is not None
        and item_def is not None
        and {req_def.dimension, item_def.dimension} == {"weight", "volume"}
    ):
        return ConversionResult(
            status=ConversionStatus.NEEDS_CONVERSION,
            display_unit=item_unit,
            message=(
                f"I can't reliably convert {fmt_quantity_unit(requested_qty, req_unit)} "
                f"to {item_unit} for {item_name} (density varies by food). "
                f"How many {item_unit} did you use?"
            ),
        )

    # 6. Any other incompatible unit pair (e.g. slices of cheese when stored in grams/oz)
    return ConversionResult(
        status=ConversionStatus.NEEDS_CONVERSION,
        display_unit=item_unit,
        message=(
            f"I can't convert {fmt_quantity_unit(requested_qty, req_unit)} "
            f"to {item_unit} for {item_name}. "
            f"How many {item_unit} did you use?"
        ),
    )


def _default_package_unit_label(unit: str) -> str:
    udef = get_unit_def(unit)
    if udef is None:
        return unit.strip()
    if udef.canonical == "dozen":
        return "eggs"
    return udef.plural


def _finalize_result(
    *,
    amount_in_item: float,
    item_qty: float,
    item_unit: str,
    item_name: str,
    display_unit: str,
    before_in_display: float,
    amount_in_display: float,
    check_stock: bool,
    used_density: bool = False,
) -> ConversionResult:
    eps = 1e-5
    # Snap tiny floating-point error when consuming "all" (e.g. 16 cups from 1 gal)
    if abs(amount_in_item - item_qty) <= 1e-4:
        amount_in_item = item_qty
        amount_in_display = before_in_display

    before_clean = clean_number(before_in_display, digits=4)
    amount_clean = clean_number(amount_in_display, digits=4)
    after_display = clean_number(max(0.0, before_clean - amount_clean), digits=4)
    if after_display <= eps:
        after_display = 0.0

    disp_before = fmt_quantity_unit(before_clean, display_unit)
    disp_amount = fmt_quantity_unit(amount_clean, display_unit)
    disp_after = fmt_quantity_unit(after_display, display_unit)

    if check_stock and (item_qty <= 0 or amount_in_item > item_qty + 1e-4):
        return ConversionResult(
            status=ConversionStatus.EXCEEDS_STOCK,
            amount_in_item_unit=clean_number(amount_in_item, digits=6),
            quantity_before_item=clean_number(item_qty, digits=6),
            quantity_after_item=None,
            display_unit=display_unit,
            display_before=disp_before,
            display_amount=disp_amount,
            display_after=None,
            message=(
                f"You only have {disp_before} of {item_name} left "
                f"(needed {disp_amount})."
            ),
            used_density=used_density,
        )

    after_item = clean_number(max(0.0, item_qty - amount_in_item), digits=6)
    if after_item <= eps:
        after_item = 0.0

    return ConversionResult(
        status=ConversionStatus.OK,
        amount_in_item_unit=clean_number(amount_in_item, digits=6),
        quantity_before_item=clean_number(item_qty, digits=6),
        quantity_after_item=after_item,
        display_unit=display_unit,
        display_before=disp_before,
        display_amount=disp_amount,
        display_after=disp_after,
        used_density=used_density,
    )


def format_inventory_display(
    quantity: float,
    unit: str,
    package_size_quantity: Optional[float] = None,
    package_size_unit: Optional[str] = None,
) -> Tuple[str, Optional[str]]:
    """Return (primary_label, secondary_label) for inventory cards/lists.

    Examples:
    - (1, "carton", 12, "eggs") -> ("1 carton", "12 eggs")
    - (0.833333, "carton", 12, "eggs") -> ("10 eggs left", "0.83 carton")
    - (0.875, "gallon", None, None) -> ("14 cups left", "0.88 gallon")
    - (1, "gallon", None, None) -> ("1 gallon", None)
    """
    qty = float(quantity)
    has_pkg = (
        package_size_quantity is not None
        and math.isfinite(float(package_size_quantity))
        and float(package_size_quantity) > 0
        and bool((package_size_unit or "").strip())
    )
    if has_pkg and package_size_quantity is not None and package_size_unit is not None:
        inner_qty = clean_number(qty * float(package_size_quantity), digits=4)
        inner_label = fmt_quantity_unit(inner_qty, package_size_unit)
        container_label = fmt_quantity_unit(qty, unit)
        if abs(qty - round(qty)) > 1e-4:
            return (f"{inner_label} left", container_label)
        return (container_label, inner_label)

    base_label = fmt_quantity_unit(qty, unit)
    return (base_label, None)


def supported_units_list() -> list[str]:
    """Return the canonical display list of supported units for pickers."""
    return [
        "tsp",
        "tbsp",
        "fl oz",
        "cups",
        "pints",
        "quarts",
        "gallons",
        "ml",
        "L",
        "g",
        "kg",
        "oz",
        "lb",
        "eggs",
        "slices",
        "sticks",
        "cans",
        "dozens",
    ]
