---
id: T08
title: "Price and nutrition dataset"
type: research
status: closed
assignee: agent
blocked-by: []
---

## Question

ราคาร้านค้าปลีกปัจจุบันและคุณค่าโภชนาการต่อ 100 ก. ที่กินได้ คืออะไร มีแหล่งไหนและวันที่เท่าไร?

## Deliverable

- `data/retail-offers.csv`: 2 ร้าน (Big C Online + Makro หรือ Lotus's) × 25-30 วัตถุดิบ. คอลัมน์: `shop,item_th,item_en,category,pack_g,pack_count,pack_price_thb,price_per_100g_as_sold,source_url,price_date,collected_at,note`.
- `data/nutrition.csv`: 25-30 วัตถุดิบ. คอลัมน์: `item_th,item_en,category,energy_kcal_per_100g,protein_g_per_100g,edible_yield_pct,allergens,source,source_url,note`.
- `data/SOURCES.md`: แหล่ง, วันที่เข้าถึง, ข้อจำกัด.
- ห้ามแต่งราคา. ถ้าหาไม่ได้ให้เป็น `null` และใส่ note. **Superseded by T14:** mock prices are allowed if every row carries `mock=true` and `price_basis=mock_generated`.
- ราคาต่อ 100 ก. ที่กินได้ = `price_per_100g_as_sold / (edible_yield_pct/100)`; คำนวณตอน merge.

## Resolution

- `data/nutrition.csv`: 42 items. 37 INMU v3 + 5 USDA FDC. Every energy/protein/yield cell is filled; estimated yields are labelled.
- `data/legacy/retail-offers.csv`: 60 rows (30 Big C Online, 30 Makro), accessed 2026-11-28. Moved out of the app path. 4 nulls: Big C chili/coriander/oyster mushroom; Makro oyster mushroom.
- `data/pco-2026-08-28.csv`: 40 market reference rows, transcribed from the official image.
- At the time: `data/offers.csv` merged 80 offers: 26 Big C + 29 Makro orderable, 25 market benchmark (`orderable=false`). 42 distinct items. `price_per_100g_edible` computed with edible yield. **Current file (T14):** 73 rows = 48 mock local-market offers + 25 PCO benchmark rows.
- `scripts/merge_data.py` rebuilds the merge; stdlib only.
- At the time: caveats: national online prices, not a Chiang Mai postcode quote; some Big C lines are a 1 kg price basis, not fixed packs; lime weight assumed 45 g; Big C mackerel is cooked and excluded; market rows are a benchmark, not an orderable shop.
- At the time: the ฿700 / 7 days / 2 people job was reachable at ~฿690 with 6 items and large pack surplus (5 kg rice, 3 L oil, 30 eggs). That was the budget-first story on chain data. Superseded by T14.
- **Superseded 2026-11-28.** The team dropped Big C/Makro for local Chiang Mai markets (see T04 Revision). The nutrition data stays valid. The orderable shop rows do not. Re-base in T14.

## Assets

- `data/offers.csv`
- `data/nutrition.csv`
- `data/retail-offers.csv`
- `data/retail-sources.md`
- `data/nutrition-sources.md`
- `scripts/merge_data.py`
