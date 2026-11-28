#!/usr/bin/env python3
"""Merge PCO market reference, retail offers, and nutrition into one offers.csv."""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

RETAIL_MAP = {
    "ข้าวสารหอมมะลิ": "jasmine_rice", "ข้าวกล้อง": "brown_rice",
    "ไข่ไก่เบอร์ 3": "egg", "อกไก่": "chicken_breast",
    "สันในหมู": "pork_tenderloin", "สันนอกหมู": "pork_loin",
    "สามชั้นหมู": "pork_belly", "เต้าหู้แข็ง": "firm_tofu",
    "ถั่วเขียว": "mung_bean", "ปลาทู": "mackerel",
    "ผักบุ้งจีน": "morning_glory", "กะหล่ำปลี": "cabbage",
    "แตงกวา": "cucumber", "มะเขือเทศ": "tomato", "แครอท": "carrot",
    "หอมหัวใหญ่": "onion", "กระเทียม": "garlic",
    "พริกขี้หนู": "bird_chili", "มะนาว": "lime", "ผักชี": "coriander",
    "ต้นหอม": "spring_onion", "บร็อคโคลี่": "broccoli",
    "เห็ดนางฟ้า": "oyster_mushroom", "ฟักทอง": "pumpkin",
    "น้ำมันพืช": "cooking_oil", "ถั่วลิสง": "peanut",
    "น้ำปลา": "fish_sauce", "ซีอิ๊วขาว": "soy_sauce",
    "น้ำตาลทราย": "sugar", "เกลือ": "salt",
}

NUTRITION_MAP = {
    "ไข่ไก่": "egg", "ไก่สดทั้งตัว": "whole_chicken",
    "ปีกไก่": "chicken_wing", "น่องไก่ติดสะโพก": "chicken_leg_quarter",
    "ไข่เป็ด": "duck_egg", "เนื้อสะโพกหมู": "pork_leg",
    "ซี่โครงหมู": "pork_ribs", "ผักกาดขาว": "napa_cabbage",
    "ผักคะน้า": "chinese_broccoli", "เห็ดฟาง": "straw_mushroom",
    "ถั่วฝักยาว": "long_bean", "มะเขือเจ้าพระยา": "thai_eggplant",
    "หัวหอมแดง": "shallot",
}

PCO_MAP = {
    "เนื้อสุกรสันนอก": "pork_loin", "เนื้อสุกรสันใน": "pork_tenderloin",
    "สามชั้นตัดแถว": "pork_belly", "เนื้อส่วนสะโพก": "pork_leg",
    "กระดูกซี่โครงหมู": "pork_ribs",
    "ไก่สดทั้งตัว ไม่รวมเครื่องใน": "whole_chicken",
    "ไก่สดตัดแต่งปีกเต็ม": "chicken_wing",
    "ไก่สด น่องติดสะโพก": "chicken_leg_quarter",
    "ไข่ไก่เบอร์ 3": "egg",
    "ไข่เป็ดน้ำหนัก 60-65 กรัม": "duck_egg",
    "ผักกาดขาวปลีพื้นเมือง": "napa_cabbage",
    "ผักคะน้าต้นใหญ่": "chinese_broccoli",
    "เห็ดฟางสด": "straw_mushroom", "เห็ดนางฟ้าสด": "oyster_mushroom",
    "ผักบุ้งจีนสด": "morning_glory", "ผักชี": "coriander",
    "มะเขือเจ้าพระยา": "thai_eggplant", "มะเขือเทศสีดา": "tomato",
    "ถั่วฝักยาว": "long_bean", "มะนาว": "lime",
    "พริกขี้หนู": "bird_chili", "ต้นหอม": "spring_onion",
    "บร็อคโคลี่": "broccoli", "หัวหอมแดง": "shallot",
    "กระเทียมแห้งแกะกลีบ": "garlic",
}

PIECE_G = {"egg": 50, "duck_egg": 62.5, "lime": 45}
FIELDS = [
    "shop", "orderable", "item_id", "item_th", "item_en", "category",
    "sold_as", "pack_g", "pack_count", "pack_price_thb",
    "price_min_thb", "price_max_thb",
    "price_per_100g_as_sold", "price_per_100g_edible",
    "energy_kcal_per_100g", "protein_g_per_100g", "edible_yield_pct",
    "allergens", "piece_g", "source_url", "price_date", "note",
]


def num(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def main():
    nutrition = list(csv.DictReader((DATA / "nutrition.csv").open()))
    n_by_id = {}
    for row in nutrition:
        name = row["item_th"]
        item_id = RETAIL_MAP.get(name) or NUTRITION_MAP.get(name)
        if item_id:
            n_by_id[item_id] = row

    out = []

    for row in csv.DictReader((DATA / "retail-offers.csv").open()):
        item_id = RETAIL_MAP.get(row["item_th"])
        n = n_by_id.get(item_id)
        price = num(row["pack_price_thb"])
        pack_g = num(row["pack_g"])
        if not item_id or not n or price is None or not pack_g:
            continue
        if item_id == "mackerel" and "steamed" in row["note"].lower():
            continue  # cooked, not comparable with raw fish
        note = row["note"]
        sold_as = "loose" if ("sold by weight" in note.lower()
                              or "1 kg basis" in note.lower()) else "pack"
        as_sold = price / pack_g * 100
        yield_pct = num(n["edible_yield_pct"]) or 100
        out.append({
            "shop": row["shop"], "orderable": "true", "item_id": item_id,
            "item_th": n["item_th"], "item_en": n["item_en"],
            "category": n["category"], "sold_as": sold_as,
            "pack_g": f"{pack_g:.0f}", "pack_count": row["pack_count"] or "1",
            "pack_price_thb": f"{price:.2f}",
            "price_min_thb": f"{price:.2f}",
            "price_max_thb": f"{price:.2f}",
            "price_per_100g_as_sold": f"{as_sold:.2f}",
            "price_per_100g_edible": f"{as_sold / (yield_pct / 100):.2f}",
            "energy_kcal_per_100g": n["energy_kcal_per_100g"],
            "protein_g_per_100g": n["protein_g_per_100g"],
            "edible_yield_pct": f"{yield_pct:.0f}",
            "allergens": n["allergens"],
            "piece_g": str(PIECE_G.get(item_id, "")),
            "source_url": row["source_url"], "price_date": row["price_date"],
            "note": note,
        })

    for row in csv.DictReader((DATA / "pco-2026-08-28.csv").open()):
        item_id = PCO_MAP.get(row["item_th"])
        n = n_by_id.get(item_id)
        if not item_id or not n:
            continue
        mid = num(row["price_mid_thb"])
        if mid is None:
            continue
        unit = row["unit"]
        pack_g = {"kg": 1000.0, "egg": 50.0, "fruit": 45.0}[unit]
        as_sold = mid / pack_g * 100
        yield_pct = num(n["edible_yield_pct"]) or 100
        out.append({
            "shop": "ตลาด (ราคาอ้างอิง)", "orderable": "false",
            "item_id": item_id, "item_th": n["item_th"],
            "item_en": n["item_en"], "category": n["category"],
            "sold_as": "loose", "pack_g": f"{pack_g:.0f}", "pack_count": "1",
            "pack_price_thb": f"{mid:.2f}",
            "price_min_thb": f"{num(row['price_min_thb']):.2f}",
            "price_max_thb": f"{num(row['price_max_thb']):.2f}",
            "price_per_100g_as_sold": f"{as_sold:.2f}",
            "price_per_100g_edible": f"{as_sold / (yield_pct / 100):.2f}",
            "energy_kcal_per_100g": n["energy_kcal_per_100g"],
            "protein_g_per_100g": n["protein_g_per_100g"],
            "edible_yield_pct": f"{yield_pct:.0f}",
            "allergens": n["allergens"],
            "piece_g": str(PIECE_G.get(item_id, "")),
            "source_url": row["source_url"], "price_date": row["price_date"],
            "note": "market reference, not an orderable shop; " + row["note"],
        })

    out.sort(key=lambda r: (r["orderable"] != "true", r["shop"], r["category"], r["item_id"]))
    with (DATA / "offers.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(out)

    shops = {}
    for r in out:
        shops[(r["shop"], r["orderable"])] = shops.get((r["shop"], r["orderable"]), 0) + 1
    print(f"offers: {len(out)}")
    for key, count in sorted(shops.items()):
        print(f"  {key[0]} orderable={key[1]}: {count}")
    print(f"distinct items: {len({r['item_id'] for r in out})}")
    print(f"nutrition rows used: {len({r['item_id'] for r in out})}/{len(n_by_id)}")


if __name__ == "__main__":
    main()
