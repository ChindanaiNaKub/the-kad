"""Validate the merged price snapshot and prepare typed application data."""

import csv
import json
import re
from datetime import date
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
CATEGORIES = {"carb", "protein", "veg", "fat", "seasoning"}


def number(row, field, *, minimum=0, maximum=None, integer=False):
    value = Decimal(row[field])
    if not value.is_finite() or value < minimum or (maximum is not None and value > maximum):
        raise ValueError(f"invalid {field}")
    if integer and value != value.to_integral_value():
        raise ValueError(f"non-integer {field}")
    return int(value) if integer else float(value)


def satang(row, field):
    value = Decimal(row[field]) * 100
    if not value.is_finite() or value < 0 or value != value.to_integral_value():
        raise ValueError(f"invalid {field}")
    return int(value)


def parse_offer(row):
    if row["category"] not in CATEGORIES or row["sold_as"] not in {"pack", "loose"}:
        raise ValueError("unknown category or sale unit")
    if row["orderable"] not in {"true", "false"} or not all(row[k] for k in ("shop", "item_id", "item_th")):
        raise ValueError("invalid offer identity")
    source_url = row["source_url"]
    source = urlsplit(source_url)
    photo_url = row["photo_url"]
    photo = urlsplit(photo_url)
    mock = row.get("mock") == "true" and row["price_basis"] == "mock_generated"
    has_source = source.scheme == "https" and source.hostname
    documented_mock = mock and not source_url and row["note"].strip()
    has_photo = (photo.scheme == "https" and photo.hostname) or photo_url.startswith("/")
    if not (has_source or documented_mock):
        raise ValueError("invalid source URL")
    if row["orderable"] == "true" and not has_photo:
        raise ValueError("missing photo")
    if row["orderable"] == "true" and not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", row["price_time"]):
        raise ValueError("invalid price time")
    date.fromisoformat(row["price_date"])
    minimum, maximum = satang(row, "price_min_thb"), satang(row, "price_max_thb")
    price = satang(row, "pack_price_thb")
    if not minimum <= price <= maximum:
        raise ValueError("invalid price range")
    return {
        "shop": row["shop"], "vendor": row.get("vendor", ""), "orderable": row["orderable"] == "true",
        "id": row["item_id"], "name": row["item_th"], "nameEn": row["item_en"], "category": row["category"],
        "mock": mock, "priceBasis": row["price_basis"],
        "soldAs": row["sold_as"], "unit": row["unit"], "soldUnit": row["sold_unit"], "photo": photo_url,
        "unitGrams": number(row, "unit_grams", minimum=1, integer=True),
        "packGrams": number(row, "pack_g", minimum=1, integer=True),
        "packCount": number(row, "pack_count", minimum=1, integer=True), "packPrice": price,
        "pieceGrams": number(row, "piece_g", minimum=1) if row["piece_g"] else None,
        "minPrice": minimum, "maxPrice": maximum,
        "asSoldUnitPrice": satang(row, "price_per_100g_as_sold"),
        "unitPrice": satang(row, "price_per_100g_edible"),
        "energy": number(row, "energy_kcal_per_100g"), "protein": number(row, "protein_g_per_100g"),
        "yieldRatio": number(row, "edible_yield_pct", minimum=1, maximum=100) / 100,
        "allergens": [] if row["allergens"] == "none" else row["allergens"].split(";"),
        "source": row["source_url"], "date": row["price_date"], "time": row["price_time"],
        "note": row["note"],
    }


def main():
    offers = []
    identities = set()
    with (ROOT / "data/offers.csv").open(encoding="utf-8", newline="") as file:
        for index, row in enumerate(csv.DictReader(file), start=2):
            try:
                offer = parse_offer(row)
                identity = (offer["shop"], offer["vendor"], offer["id"])
                if identity in identities:
                    raise ValueError("duplicate shop, vendor, and ingredient")
            except (ValueError, ArithmeticError, KeyError) as error:
                raise SystemExit(f"offers.csv:{index}: {error}") from error
            identities.add(identity)
            offers.append(offer)
    if not offers:
        raise SystemExit("offers.csv has no offers")
    destination = ROOT / "src/lib/data/offers.generated.json"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(offers, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Prepared {len(offers)} offers.")


if __name__ == "__main__":
    main()
