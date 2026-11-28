#!/usr/bin/env python3
"""Generate the mock local-market price sheet used by the demo.

Prices are synthetic. They are seeded from a typical Thai wet-market price
band, then varied per market and per vendor. No row is a vendor quote.
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "local-market-offers.csv"

TON_PAYOM = "กาดต้นพยอม (จำลอง)"
WAROROT = "กาดวโรรอส (จำลอง)"
MUANG_MAI = "ตลาดเมืองใหม่ (จำลอง)"
PRICE_DATE = "2026-11-28"

# item_id: (item_th, sold_as, unit_g, pack_count, base price THB per unit)
ITEMS = {
    # fresh — priced per kg, bought in 500 g steps
    "pork_loin": ("สันนอกหมู", "loose", 500, 1, 75.0),
    "pork_tenderloin": ("สันในหมู", "loose", 500, 1, 82.5),
    "pork_belly": ("สามชั้นหมู", "loose", 500, 1, 92.5),
    "pork_leg": ("เนื้อสะโพกหมู", "loose", 500, 1, 67.5),
    "pork_ribs": ("ซี่โครงหมู", "loose", 500, 1, 85.0),
    "whole_chicken": ("ไก่สดทั้งตัว", "loose", 500, 1, 42.5),
    "chicken_wing": ("ปีกไก่", "loose", 500, 1, 50.0),
    "chicken_leg_quarter": ("น่องไก่ติดสะโพก", "loose", 500, 1, 45.0),
    "chicken_breast": ("อกไก่", "loose", 500, 1, 60.0),
    "mackerel": ("ปลาทู", "loose", 500, 1, 55.0),
    "morning_glory": ("ผักบุ้งจีน", "loose", 500, 1, 15.0),
    "cabbage": ("กะหล่ำปลี", "loose", 500, 1, 12.5),
    "cucumber": ("แตงกวา", "loose", 500, 1, 15.0),
    "tomato": ("มะเขือเทศ", "loose", 500, 1, 20.0),
    "carrot": ("แครอท", "loose", 500, 1, 17.5),
    "onion": ("หอมหัวใหญ่", "loose", 500, 1, 17.5),
    "garlic": ("กระเทียม", "loose", 500, 1, 40.0),
    "bird_chili": ("พริกขี้หนู", "loose", 250, 1, 25.0),
    "coriander": ("ผักชี", "loose", 250, 1, 12.5),
    "spring_onion": ("ต้นหอม", "loose", 250, 1, 12.5),
    "broccoli": ("บร็อคโคลี่", "loose", 500, 1, 35.0),
    "oyster_mushroom": ("เห็ดนางฟ้า", "loose", 250, 1, 17.5),
    "pumpkin": ("ฟักทอง", "loose", 500, 1, 12.5),
    "napa_cabbage": ("ผักกาดขาว", "loose", 500, 1, 15.0),
    "chinese_broccoli": ("ผักคะน้า", "loose", 500, 1, 17.5),
    "straw_mushroom": ("เห็ดฟาง", "loose", 250, 1, 22.5),
    "long_bean": ("ถั่วฝักยาว", "loose", 250, 1, 11.25),
    "thai_eggplant": ("มะเขือเจ้าพระยา", "loose", 500, 1, 17.5),
    "shallot": ("หัวหอมแดง", "loose", 500, 1, 30.0),
    "lime": ("มะนาว", "loose", 45, 1, 4.0),
    "egg": ("ไข่ไก่", "pack", 500, 10, 50.0),
    "duck_egg": ("ไข่เป็ด", "pack", 625, 10, 70.0),
    "firm_tofu": ("เต้าหู้แข็ง", "pack", 300, 1, 18.0),
    # dry — sold in packs
    "jasmine_rice": ("ข้าวสารหอมมะลิ", "pack", 5000, 1, 175.0),
    "brown_rice": ("ข้าวกล้อง", "pack", 5000, 1, 210.0),
    "cooking_oil": ("น้ำมันพืช", "pack", 1000, 1, 52.0),
    "fish_sauce": ("น้ำปลา", "pack", 700, 1, 30.0),
    "soy_sauce": ("ซีอิ๊วขาว", "pack", 700, 1, 28.0),
    "sugar": ("น้ำตาลทราย", "pack", 1000, 1, 22.0),
    "salt": ("เกลือ", "pack", 1000, 1, 12.0),
    "mung_bean": ("ถั่วเขียว", "pack", 500, 1, 40.0),
    "peanut": ("ถั่วลิสง", "pack", 500, 1, 50.0),
}

FRESH = [
    "pork_loin", "pork_tenderloin", "pork_belly", "pork_leg", "pork_ribs",
    "whole_chicken", "chicken_wing", "chicken_leg_quarter", "chicken_breast",
    "mackerel", "morning_glory", "cabbage", "cucumber", "tomato", "carrot",
    "onion", "garlic", "bird_chili", "coriander", "spring_onion", "broccoli",
    "oyster_mushroom", "pumpkin", "napa_cabbage", "chinese_broccoli",
    "straw_mushroom", "long_bean", "thai_eggplant", "shallot", "lime",
    "egg", "duck_egg", "firm_tofu", "jasmine_rice",
]

DRY = [
    "jasmine_rice", "brown_rice", "cooking_oil", "fish_sauce", "soy_sauce",
    "sugar", "salt", "mung_bean", "peanut",
    # a dry-goods market also carries a few everyday fresh items
    "egg", "garlic", "shallot", "lime", "coriander",
]

# Muang Mai: five meat stalls and five vegetable stalls, each with its own price.
MEAT_VENDORS = [
    ("แผงเนื้อลุงสมชาย", 0.96, ["pork_loin", "pork_belly", "pork_ribs"]),
    ("แผงเนื้อป้าน้อย", 1.05, ["pork_tenderloin", "pork_leg", "chicken_breast"]),
    ("แผงเนื้อเจ๊หมวย", 0.98, ["chicken_wing", "chicken_leg_quarter", "whole_chicken"]),
    ("แผงเนื้ออาเส็ง", 1.03, ["pork_loin", "chicken_breast", "chicken_wing"]),
    ("แผงเนื้อน้องกิ๊ฟ", 1.00, ["pork_belly", "pork_ribs", "whole_chicken"]),
]

VEG_VENDORS = [
    ("แผงผักป้าแดง", 0.97, ["morning_glory", "cabbage", "napa_cabbage", "chinese_broccoli"]),
    ("แผงผักลุงบุญ", 1.04, ["cucumber", "tomato", "carrot", "onion"]),
    ("แผงผักเจ๊หลี", 0.99, ["garlic", "shallot", "bird_chili", "lime"]),
    ("แผงผักอาแปะ", 1.02, ["broccoli", "oyster_mushroom", "straw_mushroom"]),
    ("แผงผักน้องฝน", 1.00, ["pumpkin", "long_bean", "thai_eggplant", "coriander", "spring_onion"]),
]

FIELDS = [
    "shop", "vendor", "item_id", "item_th", "sold_as", "pack_g",
    "pack_count", "pack_price_thb", "mock", "price_basis", "source_url",
    "price_date", "note",
]


def price(base: float, shop: str, item_id: str, factor: float = 1.0) -> float:
    if shop == TON_PAYOM and item_id == "jasmine_rice":
        return 185.0
    if shop == WAROROT and item_id == "jasmine_rice":
        return 175.0
    if shop == TON_PAYOM:
        factor = 1.0
    elif shop == WAROROT:
        factor = 1.03
    return round(base * factor * 2) / 2


def row(shop: str, vendor: str, item_id: str, factor: float = 1.0) -> dict[str, str]:
    item_th, sold_as, unit_g, count, base = ITEMS[item_id]
    return {
        "shop": shop,
        "vendor": vendor,
        "item_id": item_id,
        "item_th": item_th,
        "sold_as": sold_as,
        "pack_g": str(unit_g),
        "pack_count": str(count),
        "pack_price_thb": f"{price(base, shop, item_id, factor):.2f}",
        "mock": "true",
        "price_basis": "mock_generated",
        "source_url": "",
        "price_date": PRICE_DATE,
        "note": (
            "mock price for demo; generated 2026-11-28; "
            "not a vendor quote"
        ),
    }


def rows() -> list[dict[str, str]]:
    out = []
    for shop, ids in ((TON_PAYOM, FRESH), (WAROROT, DRY)):
        for item_id in ids:
            out.append(row(shop, "", item_id))
    for vendor, factor, ids in MEAT_VENDORS + VEG_VENDORS:
        for item_id in ids:
            out.append(row(MUANG_MAI, vendor, item_id, factor))
    out.sort(key=lambda r: (r["shop"], r["vendor"], r["item_id"]))
    return out


def main() -> None:
    with OUT.open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows())
    count = len(rows())
    vendors = len({r["vendor"] for r in rows() if r["vendor"]})
    print(f"wrote {OUT.relative_to(ROOT)}: {count} rows, {vendors} vendors")


if __name__ == "__main__":
    main()
