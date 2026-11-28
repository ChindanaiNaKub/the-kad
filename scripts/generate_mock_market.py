#!/usr/bin/env python3
"""Generate the mock one-market stall matrix used by the demo.

One market, ten stalls, fifteen staple ingredients. Prices are synthetic and every
row is marked mock. Each row uses the real market photo as an illustration.
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "local-market-offers.csv"
MARKET = "ตลาดเมืองใหม่ (จำลอง)"
PHOTO = "/market-basket.webp"
PRICE_DATE = "2026-11-28"
PRICE_TIME = "06:30"

# item_id: (base price, request unit, grams per request unit, sold label, sold_as, pack_g, pack_count)
ITEMS = {
    "pork_belly": (95.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "pork_loin": (85.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "pork_tenderloin": (90.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "pork_ribs": (95.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "chicken_breast": (70.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "chicken_wing": (55.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "chicken_leg_quarter": (50.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "egg": (48.0, "ฟอง", 50, "แผง 10 ฟอง", "pack", 500, 10),
    "morning_glory": (12.5, "กำ", 250, "กำ", "pack", 250, 1),
    "cabbage": (22.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "tomato": (25.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "garlic": (55.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "bird_chili": (120.0, "กก.", 1000, "กก.", "loose", 1000, 1),
    "jasmine_rice": (175.0, "กก.", 1000, "ถุง 5 กก.", "pack", 5000, 1),
    "cooking_oil": (55.0, "ขวด", 1000, "ขวด 1 ล.", "pack", 1000, 1),
}

# A few stalls sell morning glory by weight instead of by bunch.
BY_KG = {"morning_glory": (40.0, "กก.", 1000, "กก.", "loose", 1000, 1)}

STALLS = [
    ("แผงลุงสมชาย", ["pork_belly", "pork_loin", "pork_ribs", "chicken_breast", "chicken_wing", "egg", "garlic", "bird_chili", "cooking_oil"]),
    ("แผงป้าน้อย", ["pork_belly", "pork_tenderloin", "pork_ribs", "chicken_breast", "chicken_wing", "chicken_leg_quarter", "egg", "cabbage", "tomato", "garlic"]),
    ("แผงเจ๊หมวย", ["pork_tenderloin", "chicken_breast", "chicken_wing", "chicken_leg_quarter", "egg", "morning_glory", "cabbage", "tomato", "garlic", "bird_chili"]),
    ("แผงอาเส็ง", ["pork_belly", "pork_loin", "pork_ribs", "chicken_leg_quarter", "egg", "morning_glory", "garlic", "bird_chili", "jasmine_rice", "cooking_oil"]),
    ("แผงน้องกิ๊ฟ", ["pork_belly", "pork_loin", "pork_tenderloin", "pork_ribs", "chicken_breast", "chicken_wing", "morning_glory", "cabbage", "tomato", "jasmine_rice"]),
    ("แผงป้าแดง", ["morning_glory", "cabbage", "tomato", "garlic", "bird_chili", "chicken_leg_quarter"]),
    ("แผงลุงบุญ", ["pork_belly", "pork_tenderloin", "pork_ribs", "chicken_breast", "chicken_leg_quarter", "morning_glory", "cabbage", "garlic"]),
    ("แผงเจ๊หลี", ["pork_loin", "chicken_breast", "chicken_wing", "egg", "tomato", "bird_chili", "jasmine_rice", "cooking_oil"]),
    ("แผงอาแปะ", ["pork_belly", "pork_loin", "pork_tenderloin", "pork_ribs", "chicken_leg_quarter", "egg", "garlic", "bird_chili", "jasmine_rice", "cooking_oil"]),
    ("แผงน้องฝน", ["pork_tenderloin", "chicken_breast", "chicken_wing", "chicken_leg_quarter", "morning_glory", "cabbage", "tomato", "jasmine_rice", "cooking_oil"]),
]
BY_KG_STALLS = {"แผงลุงสมชาย", "แผงอาเส็ง", "แผงอาแปะ"}

FIELDS = [
    "shop", "vendor", "item_id", "item_th", "unit", "sold_unit", "unit_grams", "sold_as",
    "pack_g", "pack_count", "pack_price_thb", "photo_url", "mock", "price_basis",
    "source_url", "price_date", "price_time", "note",
]


def item_name(item_id: str) -> str:
    names = {
        "pork_belly": "สามชั้นหมู", "pork_loin": "สันนอกหมู", "pork_tenderloin": "สันในหมู",
        "pork_ribs": "ซี่โครงหมู", "chicken_breast": "อกไก่", "chicken_wing": "ปีกไก่",
        "chicken_leg_quarter": "น่องไก่ติดสะโพก", "egg": "ไข่ไก่",
        "morning_glory": "ผักบุ้งจีน", "cabbage": "กะหล่ำปลี", "tomato": "มะเขือเทศ",
        "garlic": "กระเทียม", "bird_chili": "พริกขี้หนู",
        "jasmine_rice": "ข้าวสารหอมมะลิ", "cooking_oil": "น้ำมันพืช",
    }
    return names[item_id]


def price(base: float, stall_index: int, item_index: int) -> float:
    factor = 0.90 + ((stall_index * 7 + item_index * 3) % 21) / 100
    return round(base * factor * 2) / 2


def rows() -> list[dict[str, str]]:
    out = []
    for stall_index, (stall, item_ids) in enumerate(STALLS, start=1):
        for item_index, item_id in enumerate(item_ids):
            if item_id == "morning_glory" and stall in BY_KG_STALLS:
                base, unit, unit_g, sold_unit, sold_as, pack_g, count = BY_KG[item_id]
            else:
                base, unit, unit_g, sold_unit, sold_as, pack_g, count = ITEMS[item_id]
            value = price(base, stall_index, item_index)
            out.append({
                "shop": stall,
                "vendor": MARKET,
                "item_id": item_id,
                "item_th": item_name(item_id),
                "unit": unit,
                "sold_unit": sold_unit,
                "unit_grams": str(unit_g),
                "sold_as": sold_as,
                "pack_g": str(pack_g),
                "pack_count": str(count),
                "pack_price_thb": f"{value:.2f}",
                "photo_url": PHOTO,
                "mock": "true",
                "price_basis": "mock_generated",
                "source_url": "",
                "price_date": PRICE_DATE,
                "price_time": PRICE_TIME,
                "note": "mock price for demo with a real market illustration; not a vendor quote",
            })
    out.sort(key=lambda row: (row["shop"], row["item_id"]))
    return out


def main() -> None:
    data = rows()
    with OUT.open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(data)
    print(f"wrote {OUT.relative_to(ROOT)}: {len(data)} rows, {len(STALLS)} stalls, {len(ITEMS)} items")
    print(f"using real market photo {PHOTO} for every stall row")


if __name__ == "__main__":
    main()
