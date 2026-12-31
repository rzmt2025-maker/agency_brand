"""
TAARAA OS — Centralized Backend OOH Pricing & Route Distance Engine
-------------------------------------------------------------------
Decimal-safe pricing engine that handles:
  - Automatic asset banner area calculation & exact Sq. Ft. <-> Sq. Meter conversion
  - Single unit-rate stakeholder pricing (Asset Owner, Printer, Fabricator, Installer, Logistics)
  - Separate Proof Runner distance-based workflow (default ₹50/KM, suggested ₹47-₹57/KM)
  - Independent road-route distance computation for Logistics and Proof Runner
    (OSRM driving route with Haversine road-factor fallback when coordinates exist;
     never assumes/fabricates missing coordinates)
  - Per-asset and multi-asset route calculations, duplicate-charge prevention,
    and immutable historical campaign pricing snapshots.
"""

from __future__ import annotations

import math
import re
import threading
import time
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any

import requests

# Exact conversion constant: 1 Sq. Meter = 10.7639104167 Sq. Ft.
SQ_M_TO_SQ_FT = Decimal("10.7639104167")
TWO_DP = Decimal("0.01")
FOUR_DP = Decimal("0.0001")
PLATFORM_FEE_RATE = Decimal("0.015")
GST_RATE = Decimal("0.18")

PROOF_RUNNER_MIN_RATE = Decimal("47")
PROOF_RUNNER_DEFAULT_RATE = Decimal("50")
PROOF_RUNNER_MAX_RATE = Decimal("57")

PRICING_UNIT_LABELS: dict[str, str] = {
    "per_sq_ft": "₹ / Sq. Ft.",
    "per_sq_m": "₹ / Sq. Meter",
    "per_km": "₹ / KM",
}

AREA_UNITS = ("per_sq_ft", "per_sq_m")
DISTANCE_UNITS = ("per_km",)
ALL_PRICING_UNITS = ("per_sq_ft", "per_sq_m", "per_km")

# Known Chennai / Tamil Nadu / Indian metro coordinates for resolving addresses
# when explicit lat/lng were not manually entered yet.
# Note: If an address does NOT match any known landmark/pincode and has no lat/lng
# or Google Maps URL coords, we strictly return None (never assume a distance).
KNOWN_LOCATIONS: list[tuple[str, float, float]] = [
    ("mount road", 13.0604, 80.2496),
    ("anna salai", 13.0604, 80.2496),
    ("panagal park", 13.0418, 80.2341),
    ("usman road", 13.0410, 80.2335),
    ("t. nagar", 13.0418, 80.2341),
    ("t nagar", 13.0418, 80.2341),
    ("tidel park", 12.9896, 80.2485),
    ("omr", 12.9516, 80.2408),
    ("perungudi", 12.9654, 80.2461),
    ("anna nagar", 13.0850, 80.2101),
    ("kathipara", 13.0067, 80.2063),
    ("guindy", 13.0067, 80.2206),
    ("velachery", 12.9815, 80.2180),
    ("phoenix mall", 12.9915, 80.2167),
    ("lb road", 12.9988, 80.2565),
    ("adyar", 13.0012, 80.2565),
    ("porur", 13.0382, 80.1565),
    ("koyambedu", 13.0694, 80.1948),
    ("nungambakkam", 13.0569, 80.2425),
    ("mylapore", 13.0368, 80.2676),
    ("egmore", 13.0732, 80.2609),
    ("tambaram", 12.9249, 80.1000),
    ("sholinganallur", 12.9010, 80.2279),
    ("ambattur", 13.1143, 80.1548),
    ("chromepet", 12.9516, 80.1462),
    ("teynampet", 13.0405, 80.2503),
    ("coimbatore", 11.0168, 76.9558),
    ("madurai", 9.9252, 78.1198),
    ("bengaluru", 12.9716, 77.5946),
    ("bangalore", 12.9716, 77.5946),
    ("hyderabad", 17.3850, 78.4867),
    ("mumbai", 19.0760, 72.8777),
]

KNOWN_PINCODES: dict[str, tuple[float, float]] = {
    "600002": (13.0604, 80.2496),  # Mount Road / Anna Salai
    "600017": (13.0418, 80.2341),  # T. Nagar
    "600020": (13.0012, 80.2565),  # Adyar
    "600032": (13.0067, 80.2206),  # Guindy
    "600040": (13.0850, 80.2101),  # Anna Nagar
    "600042": (12.9815, 80.2180),  # Velachery
    "600096": (12.9654, 80.2461),  # Perungudi / OMR
    "600107": (13.0694, 80.1948),  # Koyambedu
    "600113": (12.9896, 80.2485),  # Tidel Park / Taramani
    "600116": (13.0382, 80.1565),  # Porur
    "600006": (13.0569, 80.2425),  # Nungambakkam
    "600018": (13.0405, 80.2503),  # Teynampet
}

_ROUTE_CACHE: dict[tuple[float, float, float, float], tuple[float, Decimal, str]] = {}
_ROUTE_CACHE_LOCK = threading.Lock()
_ROUTE_CACHE_TTL = 3600.0


def to_decimal(val: Any, default: Decimal | None = Decimal("0")) -> Decimal | None:
    """Parse numeric or formatted currency/number strings safely into Decimal."""
    if val is None or val == "":
        return default
    if isinstance(val, Decimal):
        return val
    if isinstance(val, (int, float)):
        if isinstance(val, float) and (math.isnan(val) or math.isinf(val)):
            return default
        return Decimal(str(val))
    s = str(val).strip()
    if not s:
        return default
    # Strip trailing "/day", "/sq ft", "/km", etc.
    head = s.split("/")[0]
    cleaned = re.sub(r"[^0-9.\-]", "", head)
    if not cleaned or cleaned in ("-", ".", "-."):
        return default
    try:
        return Decimal(cleaned)
    except InvalidOperation:
        return default


def round_money(val: Decimal) -> Decimal:
    return val.quantize(TWO_DP, rounding=ROUND_HALF_UP)


def round_metric(val: Decimal) -> Decimal:
    return val.quantize(FOUR_DP, rounding=ROUND_HALF_UP)


def fmt_money_float(val: Decimal) -> float:
    return float(round_money(val))


def fmt_inr(val: Decimal) -> str:
    q = round_money(val)
    if q == q.to_integral_value():
        return f"₹{int(q):,}"
    return f"₹{q:,.2f}"


def normalize_pricing_unit(raw: Any, stakeholder_type: str = "") -> str:
    """Normalize any unit string into canonical 'per_sq_ft', 'per_sq_m', or 'per_km'."""
    s = str(raw or "").strip().lower()
    stype = normalize_stakeholder_type(stakeholder_type)
    if s in ("per_sq_ft", "sq_ft", "sqft", "sq. ft.", "sq.ft.", "sq ft", "₹ / sq. ft.", "rs / sq. ft.", "ft", "feet"):
        return "per_sq_ft"
    if s in ("per_sq_m", "sq_m", "sqm", "sq. m.", "sq.m.", "sq m", "sq meter", "sq. meter", "₹ / sq. meter", "m", "meter", "meters"):
        return "per_sq_m"
    if s in ("per_km", "km", "₹ / km", "rs / km", "kilometer", "kilometre"):
        return "per_km"
    if "km" in s:
        return "per_km"
    if "sq. m" in s or "sq m" in s or "meter" in s or "metre" in s or "sqm" in s:
        return "per_sq_m"
    if "sq" in s or "ft" in s or "feet" in s:
        return "per_sq_ft"
    if stype in ("logistics", "proof_runner"):
        return "per_km"
    return "per_sq_ft"


def normalize_stakeholder_type(raw: Any) -> str:
    """Map category/role names to canonical stakeholder types."""
    s = str(raw or "").strip().lower().replace("_", " ").replace("-", " ")
    mapping = {
        "asset": "asset_owner",
        "assets": "asset_owner",
        "asset owner": "asset_owner",
        "ooh asset owner": "asset_owner",
        "printer": "printer",
        "printers": "printer",
        "fabricator": "fabricator",
        "fabricators": "fabricator",
        "installer": "installer",
        "installers": "installer",
        "erector": "installer",
        "erector / installer": "installer",
        "logistics": "logistics",
        "logistic": "logistics",
        "logistics provider": "logistics",
        "logistics partner": "logistics",
        "proof runner": "proof_runner",
        "proof runners": "proof_runner",
        "proofrunner": "proof_runner",
    }
    return mapping.get(s, s.replace(" ", "_"))


def allowed_units_for_stakeholder(stakeholder_type: str) -> tuple[str, ...]:
    stype = normalize_stakeholder_type(stakeholder_type)
    if stype in ("logistics", "proof_runner"):
        return DISTANCE_UNITS
    return AREA_UNITS


def format_rate_display(rate: Decimal, unit: str) -> str:
    label = PRICING_UNIT_LABELS.get(unit, "₹ / Sq. Ft.")
    r = round_money(rate)
    num_str = str(int(r)) if r == r.to_integral_value() else f"{r:.2f}"
    return f"₹{num_str} / {label.replace('₹ / ', '')}"


def normalize_measurement_unit(raw: Any) -> str:
    s = str(raw or "").strip().lower()
    if s in ("m", "meter", "meters", "metre", "metres", "sq. m.", "sqm"):
        return "m"
    return "ft"


def parse_dimensions_from_area_str(area_str: Any) -> tuple[Decimal | None, Decimal | None, str]:
    """Parse legacy strings like '40 × 20 ft', '12 x 6 m', '20x10 feet'."""
    s = str(area_str or "").strip()
    if not s:
        return None, None, "ft"
    m = re.search(r"(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*([a-zA-Z.]*)", s)
    if not m:
        return None, None, "ft"
    w = to_decimal(m.group(1), None)
    h = to_decimal(m.group(2), None)
    unit_tok = (m.group(3) or "").strip().lower()
    unit = "m" if unit_tok.startswith("m") else "ft"
    return w, h, unit


def calculate_asset_area(
    width: Any,
    height: Any,
    measurement_unit: Any = "ft",
) -> dict[str, Any]:
    """
    Calculate total banner area automatically in both Sq. Ft. and Sq. Meters.
    Raises ValueError on negative or missing dimensions.
    """
    w = to_decimal(width, None)
    h = to_decimal(height, None)
    if w is None or h is None:
        raise ValueError("Banner width and height are required.")
    if w <= 0 or h <= 0:
        raise ValueError("Banner width and height must be positive numbers.")
    unit = normalize_measurement_unit(measurement_unit)
    if unit == "m":
        area_sq_m = w * h
        area_sq_ft = area_sq_m * SQ_M_TO_SQ_FT
    else:
        area_sq_ft = w * h
        area_sq_m = area_sq_ft / SQ_M_TO_SQ_FT

    unit_lbl = "m" if unit == "m" else "ft"
    w_str = str(int(w)) if w == w.to_integral_value() else f"{w:.2f}"
    h_str = str(int(h)) if h == h.to_integral_value() else f"{h:.2f}"
    return {
        "width": float(w),
        "height": float(h),
        "measurementUnit": unit,
        "measurementUnitLabel": "Meters" if unit == "m" else "Feet",
        "totalAreaSqFt": float(round_metric(area_sq_ft)),
        "totalAreaSqM": float(round_metric(area_sq_m)),
        "totalAreaSqFtDecimal": area_sq_ft,
        "totalAreaSqMDecimal": area_sq_m,
        "areaDisplay": f"{w_str} × {h_str} {unit_lbl}",
    }


def extract_coordinates_from_link(link: Any) -> tuple[float, float] | None:
    """Extract lat, lng from Google Maps links like @13.0604,80.2496 or q=13.0604,80.2496."""
    s = str(link or "").strip()
    if not s:
        return None
    for pat in (
        r"@(-?\d+\.\d+),\s*(-?\d+\.\d+)",
        r"[?&](?:q|ll|destination|origin)=(-?\d+\.\d+),\s*(-?\d+\.\d+)",
        r"(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})",
    ):
        m = re.search(pat, s)
        if m:
            lat = float(m.group(1))
            lng = float(m.group(2))
            if -90 <= lat <= 90 and -180 <= lng <= 180:
                return (lat, lng)
    return None


def resolve_record_coordinates(record: dict[str, Any] | None) -> tuple[float | None, float | None, str]:
    """
    Resolve (lat, lng, source) for an asset or stakeholder record.
    Priority:
      1. Explicit latitude / longitude fields
      2. Coordinates embedded in Google Maps link
      3. Known location landmark or pincode match
      4. None (strictly do NOT invent coordinates!)
    """
    if not isinstance(record, dict):
        return None, None, "missing"

    raw_lat = record.get("latitude") if record.get("latitude") not in (None, "") else record.get("lat")
    raw_lng = record.get("longitude") if record.get("longitude") not in (None, "") else record.get("lng")
    if raw_lat not in (None, "") and raw_lng not in (None, ""):
        try:
            lat_f = float(raw_lat)
            lng_f = float(raw_lng)
            if -90 <= lat_f <= 90 and -180 <= lng_f <= 180:
                return lat_f, lng_f, "explicit"
        except (TypeError, ValueError):
            pass

    link_coords = extract_coordinates_from_link(record.get("link") or record.get("mapLink") or "")
    if link_coords:
        return link_coords[0], link_coords[1], "map_link"

    loc_coords = extract_coordinates_from_link(record.get("location") or record.get("address") or "")
    if loc_coords:
        return loc_coords[0], loc_coords[1], "address_coords"

    hay = " ".join(
        str(record.get(k) or "")
        for k in ("location", "address", "name", "coverageArea")
    ).lower()
    for token, lat_f, lng_f in KNOWN_LOCATIONS:
        if token in hay:
            return lat_f, lng_f, "landmark"

    pin = re.sub(r"\D", "", str(record.get("pincode") or ""))
    if pin in KNOWN_PINCODES:
        lat_f, lng_f = KNOWN_PINCODES[pin]
        return lat_f, lng_f, "pincode"

    return None, None, "missing"


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> Decimal:
    """Great-circle distance in KM between two coordinates."""
    r = 6371.0088
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return Decimal(str(round(r * c, 4)))


def calculate_road_distance_km(
    lat1: float,
    lng1: float,
    lat2: float,
    lng2: float,
    use_external_routing: bool = True,
) -> tuple[Decimal, str]:
    """
    Calculate actual road travel distance in KM between two coordinates.
    Uses OSRM driving route API with in-memory cache; falls back to
    road-adjusted Haversine (×1.25 urban road factor) if OSRM is unreachable.
    """
    if abs(lat1 - lat2) < 1e-6 and abs(lng1 - lng2) < 1e-6:
        return Decimal("0.00"), "same_location"

    key = (round(lat1, 5), round(lng1, 5), round(lat2, 5), round(lng2, 5))
    now = time.time()
    with _ROUTE_CACHE_LOCK:
        cached = _ROUTE_CACHE.get(key)
        if cached and (now - cached[0]) < _ROUTE_CACHE_TTL:
            return cached[1], cached[2]

    if use_external_routing:
        try:
            url = (
                f"https://router.project-osrm.org/route/v1/driving/"
                f"{lng1:.6f},{lat1:.6f};{lng2:.6f},{lat2:.6f}?overview=false"
            )
            resp = requests.get(url, timeout=3.5, headers={"Accept": "application/json"})
            if resp.ok:
                data = resp.json()
                routes = data.get("routes") if isinstance(data, dict) else None
                if isinstance(routes, list) and routes and routes[0].get("distance") is not None:
                    meters = Decimal(str(routes[0]["distance"]))
                    km = round_money(meters / Decimal("1000"))
                    with _ROUTE_CACHE_LOCK:
                        _ROUTE_CACHE[key] = (now, km, "osrm_driving_route")
                    return km, "osrm_driving_route"
        except Exception:
            pass

    # Road-adjusted Haversine fallback when routing API is unreachable/offline
    straight = haversine_km(lat1, lng1, lat2, lng2)
    road_km = round_money(straight * Decimal("1.25"))
    with _ROUTE_CACHE_LOCK:
        _ROUTE_CACHE[key] = (now, road_km, "road_estimated_from_coords")
    return road_km, "road_estimated_from_coords"


def normalize_asset_record(asset: dict[str, Any]) -> dict[str, Any]:
    """
    Standardize an OOH asset record with:
      - width, height, measurementUnit
      - auto-calculated totalAreaSqFt, totalAreaSqM, area
      - pricingRate, pricingUnit (per_sq_ft / per_sq_m), formatted rate
      - latitude, longitude (when available)
    """
    out = dict(asset or {})
    w = to_decimal(out.get("width") if out.get("width") not in (None, "") else out.get("bannerWidth"), None)
    h = to_decimal(out.get("height") if out.get("height") not in (None, "") else out.get("bannerHeight"), None)
    unit = normalize_measurement_unit(out.get("measurementUnit") or out.get("measurement_unit") or "ft")

    if w is None or h is None:
        pw, ph, punit = parse_dimensions_from_area_str(out.get("area"))
        if pw is not None and ph is not None:
            w, h, unit = pw, ph, punit

    if w is not None and h is not None and w > 0 and h > 0:
        area_info = calculate_asset_area(w, h, unit)
        out["width"] = area_info["width"]
        out["height"] = area_info["height"]
        out["measurementUnit"] = area_info["measurementUnit"]
        out["totalAreaSqFt"] = area_info["totalAreaSqFt"]
        out["totalAreaSqM"] = area_info["totalAreaSqM"]
        out["area"] = area_info["areaDisplay"]

    # Pricing rate & unit (area-based for OOH Asset Owner)
    p_unit = normalize_pricing_unit(
        out.get("pricingUnit") or out.get("pricing_unit") or out.get("rateUnit") or out.get("rate"),
        "asset_owner",
    )
    if p_unit not in AREA_UNITS:
        p_unit = "per_sq_ft"

    raw_rate = (
        out.get("pricingRate")
        if out.get("pricingRate") not in (None, "")
        else out.get("pricing_rate")
        if out.get("pricing_rate") not in (None, "")
        else None
    )
    p_rate = to_decimal(raw_rate, None)
    if p_rate is None:
        # Legacy migration: if only daily flat 'amount' or 'rate' existed (e.g., ₹3,500/day on 800 sq ft),
        # convert cleanly to an equivalent per-sq-ft rate when no explicit pricingRate was set.
        legacy_amt = to_decimal(out.get("amount") or out.get("rate"), Decimal("0")) or Decimal("0")
        area_ft = to_decimal(out.get("totalAreaSqFt"), Decimal("0")) or Decimal("0")
        if legacy_amt > 0 and area_ft > 0 and ("/day" in str(out.get("rate") or "").lower() or legacy_amt >= Decimal("200")):
            p_rate = round_money(legacy_amt / area_ft)
        else:
            p_rate = round_money(max(Decimal("0"), legacy_amt))

    if p_rate < 0:
        raise ValueError("Asset pricing rate cannot be negative.")

    out["pricingRate"] = float(round_money(p_rate))
    out["pricingUnit"] = p_unit
    out["pricingUnitLabel"] = PRICING_UNIT_LABELS[p_unit]
    out["rate"] = format_rate_display(p_rate, p_unit)

    lat, lng, coord_src = resolve_record_coordinates(out)
    if lat is not None and lng is not None:
        out["latitude"] = lat
        out["longitude"] = lng
        out["coordinateSource"] = coord_src

    return out


def normalize_partner_record(partner: dict[str, Any]) -> dict[str, Any]:
    """
    Standardize a stakeholder/partner master record to store only:
      - stakeholder_type
      - pricingRate (numeric)
      - pricingUnit (per_sq_ft | per_sq_m | per_km)
      - formatted rate string
      - coordinates (when available)
    """
    out = dict(partner or {})
    stype = normalize_stakeholder_type(out.get("stakeholderType") or out.get("stakeholder_type") or out.get("category") or out.get("role"))
    allowed = allowed_units_for_stakeholder(stype)

    raw_unit = out.get("pricingUnit") or out.get("pricing_unit") or out.get("rateUnit") or out.get("rate")
    p_unit = normalize_pricing_unit(raw_unit, stype)
    if p_unit not in allowed:
        p_unit = allowed[0]

    raw_rate = (
        out.get("pricingRate")
        if out.get("pricingRate") not in (None, "")
        else out.get("pricing_rate")
        if out.get("pricing_rate") not in (None, "")
        else out.get("ratePerKm")
        if stype == "proof_runner" and out.get("ratePerKm") not in (None, "")
        else out.get("rate")
    )
    p_rate = to_decimal(raw_rate, None)
    if p_rate is None:
        p_rate = PROOF_RUNNER_DEFAULT_RATE if stype == "proof_runner" else Decimal("0")
    if p_rate < 0:
        raise ValueError(f"{stype.replace('_', ' ').title()} pricing rate cannot be negative.")

    out["stakeholderType"] = stype
    out["pricingRate"] = float(round_money(p_rate))
    out["pricingUnit"] = p_unit
    out["pricingUnitLabel"] = PRICING_UNIT_LABELS[p_unit]
    out["rate"] = format_rate_display(p_rate, p_unit)

    if stype == "proof_runner":
        raw_stk_id = str(out.get("stakeholderId") or "").strip().replace(" ", "").upper()
        stk_enabled = bool(out.get("stakeholderIdEnabled")) if "stakeholderIdEnabled" in out else bool(raw_stk_id)
        out["stakeholderIdEnabled"] = stk_enabled
        out["stakeholderId"] = raw_stk_id if stk_enabled else ""

    lat, lng, coord_src = resolve_record_coordinates(out)
    if lat is not None and lng is not None:
        out["latitude"] = lat
        out["longitude"] = lng
        out["coordinateSource"] = coord_src

    return out


def _compute_ordered_multi_stop_route(
    origin: tuple[float, float],
    origin_label: str,
    stops: list[dict[str, Any]],
    use_external_routing: bool = True,
) -> dict[str, Any]:
    """
    Compute a multi-stop route starting at `origin` and visiting each stop once
    using nearest-neighbor ordering so multi-asset routes measure actual travel path
    rather than multiplying the first asset's distance.
    """
    remaining = list(stops)
    ordered: list[dict[str, Any]] = []
    cur_lat, cur_lng = origin
    cur_label = origin_label
    total_km = Decimal("0.00")
    legs: list[dict[str, Any]] = []
    sources: set[str] = set()

    while remaining:
        # Pick nearest next stop by straight-line heuristic, then compute actual road leg
        best_idx = 0
        best_dist = None
        for idx, st in enumerate(remaining):
            d = haversine_km(cur_lat, cur_lng, st["lat"], st["lng"])
            if best_dist is None or d < best_dist:
                best_dist = d
                best_idx = idx
        nxt = remaining.pop(best_idx)
        leg_km, src = calculate_road_distance_km(
            cur_lat, cur_lng, nxt["lat"], nxt["lng"], use_external_routing=use_external_routing
        )
        sources.add(src)
        total_km += leg_km
        legs.append({
            "from": cur_label,
            "to": nxt["label"],
            "assetId": nxt["assetId"],
            "distanceKm": float(round_money(leg_km)),
            "routingSource": src,
        })
        ordered.append(nxt)
        cur_lat, cur_lng = nxt["lat"], nxt["lng"]
        cur_label = nxt["label"]

    return {
        "originLabel": origin_label,
        "originCoords": {"latitude": origin[0], "longitude": origin[1]},
        "legs": legs,
        "totalDistanceKm": float(round_money(total_km)),
        "totalDistanceKmDecimal": round_money(total_km),
        "routingSource": "osrm_driving_route" if sources == {"osrm_driving_route"} else (
            next(iter(sources)) if len(sources) == 1 else "mixed_routing"
        ),
    }


def calculate_proof_runner_quote(
    *,
    rate_per_km: Any,
    origin_record: dict[str, Any],
    assets: list[dict[str, Any]],
    use_external_routing: bool = True,
) -> dict[str, Any]:
    """
    Calculate Proof Runner distance and total charges independently:
      Proof Runner Cost = Proof Runner Rate per KM × Total Route Distance
    """
    errors: list[str] = []
    warnings: list[str] = []
    rate = to_decimal(rate_per_km, None)
    if rate is None:
        rate = PROOF_RUNNER_DEFAULT_RATE
    if rate < 0:
        errors.append("Proof Runner rate per KM cannot be negative.")
    elif rate < PROOF_RUNNER_MIN_RATE or rate > PROOF_RUNNER_MAX_RATE:
        warnings.append(
            f"Suggested Proof Runner rate is ₹{int(PROOF_RUNNER_MIN_RATE)}–₹{int(PROOF_RUNNER_MAX_RATE)}/KM "
            f"(default ₹{int(PROOF_RUNNER_DEFAULT_RATE)}/KM)."
        )

    o_lat, o_lng, o_src = resolve_record_coordinates(origin_record)
    if o_lat is None or o_lng is None:
        errors.append(
            f"Missing geographical location/coordinates for Proof Runner "
            f"'{origin_record.get('name') or 'Starting Location'}'. Please enter Latitude & Longitude or a valid address."
        )

    # Deduplicate assets by ID
    seen_ids: set[str] = set()
    stops: list[dict[str, Any]] = []
    for raw_a in assets or []:
        if not isinstance(raw_a, dict):
            continue
        aid = str(raw_a.get("id") or "").strip()
        if aid and aid in seen_ids:
            continue
        if aid:
            seen_ids.add(aid)
        a_lat, a_lng, _ = resolve_record_coordinates(raw_a)
        if a_lat is None or a_lng is None:
            errors.append(
                f"Missing geographical coordinates for asset '{raw_a.get('name') or aid}'. "
                f"Add Latitude & Longitude on the asset record."
            )
            continue
        stops.append({
            "assetId": aid,
            "label": raw_a.get("name") or raw_a.get("location") or aid,
            "lat": a_lat,
            "lng": a_lng,
        })

    if not stops and not errors:
        errors.append("Select at least one OOH asset to calculate Proof Runner route distance.")

    if errors:
        return {
            "success": False,
            "errors": errors,
            "warnings": warnings,
            "ratePerKm": float(round_money(max(Decimal("0"), rate or Decimal("0")))),
            "totalDistanceKm": 0.0,
            "calculatedTotalCharges": 0.0,
            "legs": [],
        }

    route = _compute_ordered_multi_stop_route(
        origin=(o_lat, o_lng),
        origin_label=str(origin_record.get("location") or origin_record.get("address") or origin_record.get("name") or "Proof Runner Base"),
        stops=stops,
        use_external_routing=use_external_routing,
    )
    total_charges = round_money(rate * route["totalDistanceKmDecimal"])
    return {
        "success": True,
        "errors": [],
        "warnings": warnings,
        "ratePerKm": float(round_money(rate)),
        "pricingUnit": "per_km",
        "pricingUnitLabel": PRICING_UNIT_LABELS["per_km"],
        "totalDistanceKm": route["totalDistanceKm"],
        "calculatedTotalCharges": float(total_charges),
        "formula": f"₹{round_money(rate)}/KM × {route['totalDistanceKm']} KM = {fmt_inr(total_charges)}",
        "origin": route["originLabel"],
        "originCoords": route["originCoords"],
        "legs": route["legs"],
        "routingSource": route["routingSource"],
    }


def _compute_campaign_days(start_date: Any, end_date: Any, explicit_days: Any = None) -> int:
    if start_date and end_date:
        try:
            d1 = datetime.strptime(str(start_date).strip()[:10], "%Y-%m-%d").date()
            d2 = datetime.strptime(str(end_date).strip()[:10], "%Y-%m-%d").date()
            delta = (d2 - d1).days + 1
            if delta < 1:
                raise ValueError("End date must be on or after start date.")
            return delta
        except ValueError as err:
            if "End date" in str(err):
                raise
    if explicit_days not in (None, ""):
        d_int = int(to_decimal(explicit_days, Decimal("1")) or Decimal("1"))
        if d_int < 1:
            raise ValueError("Campaign duration must be at least 1 day.")
        return d_int
    return 1


def _area_for_unit(area_sq_ft: Decimal, area_sq_m: Decimal, pricing_unit: str) -> tuple[Decimal, str]:
    if pricing_unit == "per_sq_m":
        return area_sq_m, "Sq. M."
    return area_sq_ft, "Sq. Ft."


def calculate_campaign_pricing(
    *,
    assets: list[dict[str, Any]],
    participants: list[dict[str, Any]],
    start_date: Any = None,
    end_date: Any = None,
    campaign_days: Any = None,
    logistics_recurring: bool = False,
    proof_runner_recurring: bool = False,
    use_external_routing: bool = True,
) -> dict[str, Any]:
    """
    Central Backend OOH Campaign Cost Engine.

    Formulas (decimal-safe, unit-converted before multiplication):
      - Asset Cost      = Asset Rate × Area(in asset unit) × Campaign Days
      - Printer Cost    = Printer Rate × Area(in printer unit) × Campaign Days
      - Fabricator Cost = Fabricator Rate × Area(in fabricator unit) × Campaign Days
      - Installer Cost  = Installer Rate × Area(in installer unit) × Campaign Days
      - Logistics Cost  = Logistics Rate × Logistics Route Distance (× Days ONLY if recurring)
      - Proof Runner    = Proof Runner Rate × Proof Runner Route Distance (× Days ONLY if recurring)
      - Grand Total     = Asset + Printer + Fabricator + Installer + Logistics + Proof Runner
    """
    errors: list[str] = []
    warnings: list[str] = []

    try:
        days = _compute_campaign_days(start_date, end_date, campaign_days)
    except ValueError as err:
        errors.append(str(err))
        days = 1

    # Deduplicate assets (prevent duplicate charges)
    dedup_assets: list[dict[str, Any]] = []
    seen_asset_ids: set[str] = set()
    for raw_a in assets or []:
        if not isinstance(raw_a, dict):
            continue
        aid = str(raw_a.get("id") or "").strip()
        if aid and aid in seen_asset_ids:
            warnings.append(f"Duplicate asset '{aid}' ignored to prevent double-charging.")
            continue
        if aid:
            seen_asset_ids.add(aid)
        try:
            dedup_assets.append(normalize_asset_record(raw_a))
        except ValueError as err:
            errors.append(f"Asset '{raw_a.get('name') or aid}': {err}")

    if not dedup_assets:
        errors.append("Select at least one OOH asset to calculate campaign costs.")

    # Deduplicate participants by ID and group by stakeholder_type (prevent duplicate role charges)
    partners_by_role: dict[str, dict[str, Any]] = {}
    seen_partner_ids: set[str] = set()
    for raw_p in participants or []:
        if not isinstance(raw_p, dict):
            continue
        pid = str(raw_p.get("id") or "").strip()
        if pid and pid in seen_partner_ids:
            continue
        if pid:
            seen_partner_ids.add(pid)
        try:
            norm_p = normalize_partner_record(raw_p)
        except ValueError as err:
            errors.append(f"Stakeholder '{raw_p.get('name') or pid}': {err}")
            continue
        stype = norm_p["stakeholderType"]
        if stype not in ("printer", "fabricator", "installer", "logistics", "proof_runner"):
            continue
        if stype in partners_by_role:
            warnings.append(
                f"Multiple {stype.replace('_', ' ')} stakeholders selected; using "
                f"'{partners_by_role[stype].get('name')}' to prevent duplicate charges."
            )
            continue
        partners_by_role[stype] = norm_p

    # Validate unit compatibility per stakeholder rule (Rules 5 & 6)
    for role_key in ("printer", "fabricator", "installer"):
        p = partners_by_role.get(role_key)
        if p and p["pricingUnit"] not in AREA_UNITS:
            errors.append(f"{role_key.title()} cannot use distance-based pricing ({p['pricingUnit']}).")
    if "logistics" in partners_by_role and partners_by_role["logistics"]["pricingUnit"] != "per_km":
        errors.append("Logistics pricing must use ₹ / KM (distance-based, never banner area).")
    if "proof_runner" in partners_by_role and partners_by_role["proof_runner"]["pricingUnit"] != "per_km":
        errors.append("Proof Runner pricing must use ₹ / KM (distance-based, never banner area).")

    # Per-asset calculations
    days_dec = Decimal(str(days))
    total_asset_cost = Decimal("0.00")
    total_printer_cost = Decimal("0.00")
    total_fabricator_cost = Decimal("0.00")
    total_installer_cost = Decimal("0.00")
    total_area_sq_ft_all = Decimal("0")
    total_area_sq_m_all = Decimal("0")

    assets_breakdown: list[dict[str, Any]] = []
    asset_stops_for_routing: list[dict[str, Any]] = []

    printer_p = partners_by_role.get("printer")
    fabricator_p = partners_by_role.get("fabricator")
    installer_p = partners_by_role.get("installer")
    logistics_p = partners_by_role.get("logistics")
    proof_runner_p = partners_by_role.get("proof_runner")

    for a in dedup_assets:
        aid = str(a.get("id") or "")
        aname = str(a.get("name") or aid)
        w = to_decimal(a.get("width"), None)
        h = to_decimal(a.get("height"), None)
        if w is None or h is None or w <= 0 or h <= 0:
            errors.append(f"Asset '{aname}' is missing valid banner width and height measurements.")
            continue

        area_info = calculate_asset_area(w, h, a.get("measurementUnit") or "ft")
        area_ft_dec: Decimal = area_info["totalAreaSqFtDecimal"]
        area_m_dec: Decimal = area_info["totalAreaSqMDecimal"]
        total_area_sq_ft_all += area_ft_dec
        total_area_sq_m_all += area_m_dec

        # A. Asset Owner Cost
        a_rate = to_decimal(a.get("pricingRate"), Decimal("0")) or Decimal("0")
        a_unit = a.get("pricingUnit") or "per_sq_ft"
        a_eff_area, a_unit_short = _area_for_unit(area_ft_dec, area_m_dec, a_unit)
        a_daily = round_money(a_rate * a_eff_area)
        a_total = round_money(a_daily * days_dec)
        total_asset_cost += a_total

        # B. Printer Cost
        prn_daily = Decimal("0.00")
        prn_total = Decimal("0.00")
        prn_eff_area = Decimal("0")
        prn_unit_short = "Sq. Ft."
        if printer_p:
            p_rate = to_decimal(printer_p["pricingRate"], Decimal("0")) or Decimal("0")
            prn_eff_area, prn_unit_short = _area_for_unit(area_ft_dec, area_m_dec, printer_p["pricingUnit"])
            prn_daily = round_money(p_rate * prn_eff_area)
            prn_total = round_money(prn_daily * days_dec)
            total_printer_cost += prn_total

        # C. Fabricator Cost
        fab_daily = Decimal("0.00")
        fab_total = Decimal("0.00")
        fab_eff_area = Decimal("0")
        fab_unit_short = "Sq. Ft."
        if fabricator_p:
            f_rate = to_decimal(fabricator_p["pricingRate"], Decimal("0")) or Decimal("0")
            fab_eff_area, fab_unit_short = _area_for_unit(area_ft_dec, area_m_dec, fabricator_p["pricingUnit"])
            fab_daily = round_money(f_rate * fab_eff_area)
            fab_total = round_money(fab_daily * days_dec)
            total_fabricator_cost += fab_total

        # D. Installer Cost
        ins_daily = Decimal("0.00")
        ins_total = Decimal("0.00")
        ins_eff_area = Decimal("0")
        ins_unit_short = "Sq. Ft."
        if installer_p:
            i_rate = to_decimal(installer_p["pricingRate"], Decimal("0")) or Decimal("0")
            ins_eff_area, ins_unit_short = _area_for_unit(area_ft_dec, area_m_dec, installer_p["pricingUnit"])
            ins_daily = round_money(i_rate * ins_eff_area)
            ins_total = round_money(ins_daily * days_dec)
            total_installer_cost += ins_total

        lat, lng, coord_src = resolve_record_coordinates(a)
        if lat is not None and lng is not None:
            asset_stops_for_routing.append({
                "assetId": aid,
                "label": f"{aname} ({a.get('location') or ''})".strip(),
                "lat": lat,
                "lng": lng,
            })
        elif logistics_p or proof_runner_p:
            errors.append(
                f"Asset '{aname}' is missing geographical coordinates (Latitude & Longitude). "
                f"Add coordinates on the asset to calculate travel distance."
            )

        assets_breakdown.append({
            "assetId": aid,
            "code": a.get("code") or "",
            "name": aname,
            "location": a.get("location") or "",
            "latitude": lat,
            "longitude": lng,
            "coordinateSource": coord_src,
            "width": area_info["width"],
            "height": area_info["height"],
            "measurementUnit": area_info["measurementUnit"],
            "areaDisplay": area_info["areaDisplay"],
            "totalAreaSqFt": area_info["totalAreaSqFt"],
            "totalAreaSqM": area_info["totalAreaSqM"],
            "assetOwnerRate": float(round_money(a_rate)),
            "assetOwnerUnit": a_unit,
            "assetOwnerUnitLabel": PRICING_UNIT_LABELS[a_unit],
            "applicableArea": float(round_metric(a_eff_area)),
            "applicableAreaUnit": a_unit_short,
            "assetCostPerDay": float(a_daily),
            "assetTotalCost": float(a_total),
            "printerCostPerDay": float(prn_daily),
            "printerTotalCost": float(prn_total),
            "fabricatorCostPerDay": float(fab_daily),
            "fabricatorTotalCost": float(fab_total),
            "installerCostPerDay": float(ins_daily),
            "installerTotalCost": float(ins_total),
            "logisticsDistanceKm": 0.0,
            "logisticsTotalCost": 0.0,
        })

    # E. Logistics Cost (geographical road distance, independent of banner area)
    total_logistics_cost = Decimal("0.00")
    logistics_route: dict[str, Any] | None = None
    if logistics_p:
        l_lat, l_lng, _ = resolve_record_coordinates(logistics_p)
        if l_lat is None or l_lng is None:
            errors.append(
                f"Logistics provider '{logistics_p.get('name')}' is missing starting location coordinates "
                f"(Latitude & Longitude). Please update the partner's location."
            )
        elif asset_stops_for_routing and len(asset_stops_for_routing) == len(assets_breakdown):
            l_rate = to_decimal(logistics_p["pricingRate"], Decimal("0")) or Decimal("0")
            # Calculate per-asset road delivery distance from Logistics origin -> each asset
            # (or chained route when multiple assets are selected — here each asset gets its explicit leg)
            logistics_route = _compute_ordered_multi_stop_route(
                origin=(l_lat, l_lng),
                origin_label=str(logistics_p.get("location") or logistics_p.get("name") or "Logistics Origin"),
                stops=asset_stops_for_routing,
                use_external_routing=use_external_routing,
            )
            leg_by_asset = {leg["assetId"]: leg for leg in logistics_route["legs"]}
            mult = days_dec if logistics_recurring else Decimal("1")
            for ab in assets_breakdown:
                leg = leg_by_asset.get(ab["assetId"])
                if leg:
                    leg_km_dec = Decimal(str(leg["distanceKm"]))
                    leg_cost = round_money(l_rate * leg_km_dec * mult)
                    ab["logisticsDistanceKm"] = leg["distanceKm"]
                    ab["logisticsTotalCost"] = float(leg_cost)
            total_logistics_cost = round_money(
                l_rate * logistics_route["totalDistanceKmDecimal"] * mult
            )

    # F. Proof Runner Cost (independent route distance from Proof Runner base -> all selected assets)
    total_proof_runner_cost = Decimal("0.00")
    proof_runner_route: dict[str, Any] | None = None
    if proof_runner_p:
        pr_lat, pr_lng, _ = resolve_record_coordinates(proof_runner_p)
        if pr_lat is None or pr_lng is None:
            errors.append(
                f"Proof Runner '{proof_runner_p.get('name')}' is missing starting location coordinates "
                f"(Latitude & Longitude). Please update the Proof Runner's location."
            )
        elif asset_stops_for_routing and len(asset_stops_for_routing) == len(assets_breakdown):
            pr_rate = to_decimal(proof_runner_p["pricingRate"], PROOF_RUNNER_DEFAULT_RATE) or PROOF_RUNNER_DEFAULT_RATE
            if pr_rate < PROOF_RUNNER_MIN_RATE or pr_rate > PROOF_RUNNER_MAX_RATE:
                warnings.append(
                    f"Proof Runner rate ₹{round_money(pr_rate)}/KM is outside suggested ₹{int(PROOF_RUNNER_MIN_RATE)}–₹{int(PROOF_RUNNER_MAX_RATE)}/KM range."
                )
            proof_runner_route = _compute_ordered_multi_stop_route(
                origin=(pr_lat, pr_lng),
                origin_label=str(proof_runner_p.get("location") or proof_runner_p.get("name") or "Proof Runner Base"),
                stops=asset_stops_for_routing,
                use_external_routing=use_external_routing,
            )
            pr_mult = days_dec if proof_runner_recurring else Decimal("1")
            total_proof_runner_cost = round_money(
                pr_rate * proof_runner_route["totalDistanceKmDecimal"] * pr_mult
            )

    grand_total = round_money(
        total_asset_cost
        + total_printer_cost
        + total_fabricator_cost
        + total_installer_cost
        + total_logistics_cost
        + total_proof_runner_cost
    )
    platform_fee = round_money(grand_total * PLATFORM_FEE_RATE)
    subtotal_before_gst = round_money(grand_total + platform_fee)
    gst_amount = round_money(subtotal_before_gst * GST_RATE)
    brand_total_payable = round_money(subtotal_before_gst + gst_amount)

    def _area_stakeholder_summary(role_label: str, p: dict[str, Any] | None, total_cost: Decimal) -> dict[str, Any] | None:
        if not p:
            return None
        rate_dec = to_decimal(p["pricingRate"], Decimal("0")) or Decimal("0")
        eff_area, unit_short = _area_for_unit(total_area_sq_ft_all, total_area_sq_m_all, p["pricingUnit"])
        daily_cost = round_money(rate_dec * eff_area)
        return {
            "id": p.get("id") or "",
            "name": p.get("name") or role_label,
            "role": role_label,
            "pricingRate": float(round_money(rate_dec)),
            "pricingUnit": p["pricingUnit"],
            "pricingUnitLabel": p["pricingUnitLabel"],
            "applicableArea": float(round_metric(eff_area)),
            "applicableAreaUnit": unit_short,
            "campaignDays": days,
            "costPerDay": float(daily_cost),
            "totalCost": float(round_money(total_cost)),
            "formula": f"₹{round_money(rate_dec)}/{unit_short} × {round_metric(eff_area):.2f} {unit_short} × {days} day{'s' if days != 1 else ''}",
        }

    stakeholder_breakdown = {
        "assetOwner": {
            "role": "OOH Asset Owner",
            "assetCount": len(assets_breakdown),
            "totalAreaSqFt": float(round_metric(total_area_sq_ft_all)),
            "totalAreaSqM": float(round_metric(total_area_sq_m_all)),
            "campaignDays": days,
            "costPerDay": float(round_money(sum((Decimal(str(a["assetCostPerDay"])) for a in assets_breakdown), Decimal("0")))),
            "totalCost": float(round_money(total_asset_cost)),
        },
        "printer": _area_stakeholder_summary("Printer", printer_p, total_printer_cost),
        "fabricator": _area_stakeholder_summary("Fabricator", fabricator_p, total_fabricator_cost),
        "installer": _area_stakeholder_summary("Installer", installer_p, total_installer_cost),
        "logistics": (
            {
                "id": logistics_p.get("id") or "",
                "name": logistics_p.get("name") or "Logistics",
                "role": "Logistics Provider",
                "pricingRate": float(round_money(to_decimal(logistics_p["pricingRate"], Decimal("0")) or Decimal("0"))),
                "pricingUnit": "per_km",
                "pricingUnitLabel": PRICING_UNIT_LABELS["per_km"],
                "distanceKm": logistics_route["totalDistanceKm"] if logistics_route else 0.0,
                "recurring": bool(logistics_recurring),
                "campaignDays": days if logistics_recurring else 1,
                "totalCost": float(round_money(total_logistics_cost)),
                "routingSource": logistics_route["routingSource"] if logistics_route else "unavailable",
                "legs": logistics_route["legs"] if logistics_route else [],
                "formula": (
                    f"₹{round_money(to_decimal(logistics_p['pricingRate'], Decimal('0')) or Decimal('0'))}/KM × "
                    f"{logistics_route['totalDistanceKm']} KM"
                    + (f" × {days} days" if logistics_recurring else "")
                ) if logistics_route else "Pending valid coordinates",
            }
            if logistics_p
            else None
        ),
        "proofRunner": (
            {
                "id": proof_runner_p.get("id") or "",
                "name": proof_runner_p.get("name") or "Proof Runner",
                "role": "Proof Runner",
                "pricingRate": float(round_money(to_decimal(proof_runner_p["pricingRate"], PROOF_RUNNER_DEFAULT_RATE) or PROOF_RUNNER_DEFAULT_RATE)),
                "pricingUnit": "per_km",
                "pricingUnitLabel": PRICING_UNIT_LABELS["per_km"],
                "distanceKm": proof_runner_route["totalDistanceKm"] if proof_runner_route else 0.0,
                "recurring": bool(proof_runner_recurring),
                "campaignDays": days if proof_runner_recurring else 1,
                "totalCost": float(round_money(total_proof_runner_cost)),
                "routingSource": proof_runner_route["routingSource"] if proof_runner_route else "unavailable",
                "legs": proof_runner_route["legs"] if proof_runner_route else [],
                "formula": (
                    f"₹{round_money(to_decimal(proof_runner_p['pricingRate'], PROOF_RUNNER_DEFAULT_RATE) or PROOF_RUNNER_DEFAULT_RATE)}/KM × "
                    f"{proof_runner_route['totalDistanceKm']} KM"
                    + (f" × {days} days" if proof_runner_recurring else "")
                ) if proof_runner_route else "Pending valid coordinates",
            }
            if proof_runner_p
            else None
        ),
    }

    totals = {
        "assetCost": float(round_money(total_asset_cost)),
        "printerCost": float(round_money(total_printer_cost)),
        "fabricatorCost": float(round_money(total_fabricator_cost)),
        "installerCost": float(round_money(total_installer_cost)),
        "logisticsCost": float(round_money(total_logistics_cost)),
        "proofRunnerCost": float(round_money(total_proof_runner_cost)),
        "grandTotal": float(grand_total),
        "platformFee": float(platform_fee),
        "subtotalBeforeGst": float(subtotal_before_gst),
        "gstAmount": float(gst_amount),
        "brandTotalPayable": float(brand_total_payable),
    }

    snapshot = {
        "version": 1,
        "calculatedAt": datetime.now(timezone.utc).isoformat(),
        "campaignDays": days,
        "startDate": str(start_date or ""),
        "endDate": str(end_date or ""),
        "logisticsRecurring": bool(logistics_recurring),
        "proofRunnerRecurring": bool(proof_runner_recurring),
        "totalAreaSqFt": float(round_metric(total_area_sq_ft_all)),
        "totalAreaSqM": float(round_metric(total_area_sq_m_all)),
        "assetsBreakdown": assets_breakdown,
        "stakeholderBreakdown": stakeholder_breakdown,
        "logisticsRoute": (
            {k: v for k, v in logistics_route.items() if k != "totalDistanceKmDecimal"}
            if logistics_route
            else None
        ),
        "proofRunnerRoute": (
            {k: v for k, v in proof_runner_route.items() if k != "totalDistanceKmDecimal"}
            if proof_runner_route
            else None
        ),
        "totals": totals,
    }

    return {
        "success": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "campaignDays": days,
        "assetsBreakdown": assets_breakdown,
        "stakeholderBreakdown": stakeholder_breakdown,
        "logisticsRoute": snapshot["logisticsRoute"],
        "proofRunnerRoute": snapshot["proofRunnerRoute"],
        "totals": totals,
        "snapshot": snapshot,
    }
