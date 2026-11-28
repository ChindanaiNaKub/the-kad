# Nutrition data sources

Access date: **2026-11-28**

## Primary source: INMU Thai Food Composition Database v3

- Database home: https://inmu.mahidol.ac.th/thaifcd/
- Search by food name: https://inmu.mahidol.ac.th/thaifcd/foodsearch/food_name
- Per-food detail (PDF export used as `source_url`): `https://inmu.mahidol.ac.th/thaifcd/foodsearch/food_name_result_std_pdf/?dbcode=STD&food_id=<ID>`
- Version statement: https://inmu.mahidol.ac.th/thaifcd/content/term-and-condition ("Version 3, August 2025")

Citation string (from the database home page):

> Kunchit Judprasong, Prapasri Puwastien, Nipa Rojroongwasinkul, Anadi Nitithamyong, Piyanut Sridonpai, Amnat Somjai. Institute of Nutrition, Mahidol University (2025). Thai Food Composition Database, Online version 3, August 2025, Thailand. https://inmu.mahidol.ac.th/thaifcd/home

## Method notes

- INMU values are per 100 g edible portion. Energy is the `Energy, by calculation` row. For garlic (N2), oyster mushroom (D174) and napa cabbage (D72) that row is blank, so `Total energy - by calculation` was used.
- Fish sauce (N71) and light soy sauce (N136) are published per 100 mL. Values were divided by the INMU density (1.190 and 1.205 g/mL) to give per 100 g.
- Fish sauce `Protein, total` is not analysed. The reported `True protein` (2.41 g/100 mL) was used and converted; the note column says so.
- Cooking oil is the INMU `Oil, soybean` entry (K41), used as the generic Thai vegetable oil. The allergen is therefore marked `soy`.

## Fallback source: USDA FoodData Central

- API endpoint used: `https://api.nal.usda.gov/fdc/v1/food/<fdcId>?api_key=DEMO_KEY`
- All five are SR Legacy records, values per 100 g.

| Item | FDC ID | Description | URL |
|---|---|---|---|
| มะนาว (lime, juice) | 168156 | Lime juice, raw | https://api.nal.usda.gov/fdc/v1/food/168156?api_key=DEMO_KEY |
| น้ำตาลทราย (sugar) | 169655 | Sugars, granulated | https://api.nal.usda.gov/fdc/v1/food/169655?api_key=DEMO_KEY |
| เกลือ (salt) | 173468 | Salt, table | https://api.nal.usda.gov/fdc/v1/food/173468?api_key=DEMO_KEY |
| ไก่สดทั้งตัว (whole chicken) | 171447 | Chicken, broilers or fryers, meat and skin, raw | https://api.nal.usda.gov/fdc/v1/food/171447?api_key=DEMO_KEY |
| น่องไก่ติดสะโพก (chicken leg quarter) | 172378 | Chicken, broilers or fryers, leg, meat and skin, raw | https://api.nal.usda.gov/fdc/v1/food/172378?api_key=DEMO_KEY |

USDA values used: lime juice 25 kcal, 0.42 g protein; sugar 387 kcal, 0 g protein; salt 0 kcal, 0 g protein; whole chicken 215 kcal, 18.60 g protein; chicken leg quarter 214 kcal, 16.37 g protein.

The two chicken values were read from the USDA FDC SR Legacy CSV (`food_nutrient.csv`, fdc_id 171447 and 172378) because the API was rate-limited at access time: https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip

## Items that needed a fallback or an estimate

**USDA fallback (5):** lime juice, sugar, salt, whole chicken, chicken leg quarter. INMU has no raw whole chicken or raw leg-quarter entry (only boiled whole chicken, and separate drumstick/thigh cuts).

INMU v3 leaves its `Edible portion %` field blank for most entries, so no INMU yield value exists to cite. The yields below are prep estimates; each is also marked `yield estimated` in the CSV.

**Edible-yield estimates (all rows except the 100% items):**

| Item | Yield % | Basis |
|---|---|---|
| ไข่ไก่ (egg) | 88 | shell removed |
| ปลาทู (short mackerel) | 60 | head, viscera and bones removed |
| ผักบุ้งจีน (morning glory) | 80 | roots and tough stems removed |
| กะหล่ำปลี (cabbage) | 80 | outer leaves and core removed |
| แตงกวา (cucumber) | 95 | stem ends trimmed |
| มะเขือเทศ (tomato) | 95 | stem and core removed |
| แครอท (carrot) | 90 | peeled |
| หอมหัวใหญ่ (onion) | 90 | peeled |
| กระเทียม (garlic) | 90 | peeled |
| พริกขี้หนู (bird chili) | 90 | stems removed |
| มะนาว (lime juice) | 40 | juice from whole fruit |
| ผักชี (coriander) | 85 | roots and tough stems removed |
| ต้นหอม (spring onion) | 85 | roots and tips removed |
| บร็อคโคลี่ (broccoli) | 70 | stalk trimmed |
| เห็ดนางฟ้า (oyster mushroom) | 95 | base trimmed |
| ฟักทอง (pumpkin) | 80 | peel and seeds removed |
| ไก่สดทั้งตัว (whole chicken) | 70 | bone removed, skin retained |
| ปีกไก่ (chicken wing) | 60 | bone removed |
| น่องไก่ติดสะโพก (chicken leg quarter) | 70 | bone removed |
| ซี่โครงหมู (pork ribs) | 60 | bone removed |

All of these notes contain the words `yield estimated` in `data/nutrition.csv`.

The remaining rows use 100%: dry rice, dry mung bean, trimmed meat cuts, tofu, shelled peanut, oil, sauces, sugar, salt, the vegetables added in the follow-up, and duck egg. The duck-egg and vegetable 100% values follow the project convention for this batch. INMU separately reports edible portion 86% for duck egg (H14) and 89% for Thai eggplant (D120); swap these in if shell/stem waste must be modelled.

Thai eggplant uses INMU D120 (มะเขือเปราะ), the nearest match to มะเขือเจ้าพระยา in INMU v3.

## INMU food codes used

A12, A1, H19, F173, F88, F85, F69, C46, C15, G93, D94, D10, D34, D118, D27, D348, N2, D335, D87, D30, D50, D174, D108, K41, C37, N71, N136, F22, H14, F127, F72, D72, D84, D177, D44, D120, N41.
