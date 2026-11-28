# Chiang Mai fresh-food price sources — evidence for “Twist A”

> **Update 2026-11-28:** the team dropped Big C, Makro and Lotus's for mock local markets. Section 5 keeps chain links only as historical pack-size evidence. Current shop prices are mock; see [ADR-0001](../docs/adr/0001-mock-local-markets.md).

**Question:** can the team prove real Chiang Mai data with a collection date?
**Access date for every URL below:** 2026-11-28.
**Bottom line:** one official Chiang Mai retail series exists, but it is published as a dated **image**, and the latest item found is **28 Aug 2026**. It cannot prove *today’s* prices. Use it as a dated baseline and collect live prices in a market on 28–29 Nov 2026.

---

## 1. Does the Chiang Mai Provincial Commercial Office or DIT publish a dated weekly retail price list?

### 1.1 Chiang Mai Provincial Commercial Office — yes, but image-only

- **What:** “ข่าวตลาดรายสัปดาห์” (weekly market news), published by สำนักงานพาณิชย์จังหวัดเชียงใหม่.
- **URL:** https://chiangmai.moc.go.th/th/content/category/index/id/3570 (accessed 2026-11-28).
- **Latest article found:** “ข่าวตลาดรายสัปดาห์ ณ วันที่ 28 สิงหาคม 2569” — https://chiangmai.moc.go.th/content/article/detail/id/3570/iid/184092 (accessed 2026-11-28).
- **Update cadence:** weekly, dated Fridays. The JSON feed shows 28 Aug, 21 Aug, 14 Aug, 7 Aug 2026, then 24 Jul, 17 Jul, 10 Jul, 3 Jul, 26 Jun, 19 Jun 2026. Feed: https://chiangmai.moc.go.th/content/category/json/3570 (accessed 2026-11-28).
- **Format:** the article body is a single raster PNG, 1414 × 2000 px. Image for 28 Aug 2026: https://chiangmai.moc.go.th/file/get/36.2026090262484693d3435e28562586ba315296e3110024.png (accessed 2026-11-28). No CSV, XLSX, JSON or API for the prices. The feed gives titles and dates only.
- **Items and units in that report:**
  - Pork, 5 cuts (สันนอก, สันใน, สามชั้นตัดแถว, สะโพก, ซี่โครง) — **บาท/กก.**
  - Chicken, 5 cuts (ทั้งตัวไม่รวมเครื่องใน, ปีกเต็ม, ปีกบน, ปีกกลาง, น่องติดสะโพก) — **บาท/กก.**
  - Eggs, grades 0–3 and duck eggs 60–65 g — **บาท/ฟอง**.
  - Vegetables, about 25 lines (กะหล่ำปลี, แตงกวา, ผักกาดขาวปลี, คะน้า, เห็ดฟาง, เห็ดนางฟ้า, เห็ดหอม, ผักบุ้งจีน, ผักชี, มะเขือ, มะเขือเทศ, ถั่วฝักยาว, มะละกอดิบ, พริกขี้หนู, ขึ้นฉ่าย, ต้นหอม, หัวผักกาดขาว, กะหล่ำดอก, ใบกะเพรา, กวางตุ้ง, ชะอม, บรอกโคลี, หอมแดง, หอมใหญ่, กระเทียม) — **บาท/กก.**
  - Lime — **บาท/ผล** (2.50–3.50).
  - Each line has “สัปดาห์ก่อน” and “สัปดาห์นี้” columns, as a min–max range.
- **Sample values from the 28 Aug 2026 image** (week-this column), to show the data is real and to give a cross-check:

| Item | Price | Unit |
|---|---|---|
| เนื้อสุกรสันนอก | 130–140 | บาท/กก. |
| เนื้อสุกรสันใน | 130–182 | บาท/กก. |
| ไก่สดทั้งตัว ไม่รวมเครื่องใน | 75 | บาท/กก. |
| ไข่ไก่ เบอร์ 3 | 4.27–4.50 | บาท/ฟอง |
| ผักบุ้งจีนสด | 25–35 | บาท/กก. |
| มะนาว | 3.00–3.50 | บาท/ผล |
| กระเทียมแห้งแกะกลีบ | 80–100 | บาท/กก. |

- **Downloadable?** Yes, as an image.
- **Parseable?** No. Needs OCR or manual transcription. No structured file was found.
- **Coverage gap to flag:** the feed’s newest item is 28 Aug 2026. No September–November 2026 item appears in the feed. The series may have paused, or newer posts may not be exposed in the feed. Verify by phone (053 112 736–7) or at the office before relying on it as “current”.

### 1.2 DIT — yes, but the daily retail list is Bangkok-only

- **What:** “ราคาขายปลีกสินค้าในตลาด กทม.” daily retail price report.
- **URL:** https://agri.dit.go.th/index.php/department_doc/1/ราคาขายปลีกสินค้าในตลาด%20กทม./57 (accessed 2026-11-28).
- **Latest at access:** 27 Nov 2026. PDF: https://agri.dit.go.th/file/micro/d2a-ราคาขายปลีกสินค้าในตลาด-กทม.-27-พ.ย.69.pdf (accessed 2026-11-28).
- **Cadence:** every business day.
- **Items:** pork (3 cuts), whole chicken, chicken eggs No. 3, duck eggs (fresh/salted), fish (ปลาทู, ปลาช่อน, ปลาดุก), shellfish, white shrimp, 9 fresh vegetables, 4 fruits.
- **Units:** **บาท/กก.** for meat, fish and vegetables; **บาท/ฟอง** for eggs; **บาท/หวี** for banana; **บาท/ผล** for lime. Confirmed in the 27 Nov 2026 PDF.
- **Format:** PDF only on this page. Text is selectable (pdftotext works), so it is parseable, but not a data API.
- **Coverage:** Bangkok markets, not Chiang Mai. Use as a national/urban reference, not as Chiang Mai evidence.

### 1.3 DIT price-list system — retail and wholesale, but Bangkok

- **URL:** https://pricelist.dit.go.th/main_price.php?seltime=week (accessed 2026-11-28).
- **What:** daily, weekly, monthly, quarterly and yearly retail/wholesale agricultural prices.
- **Format:** HTML tables with PDF and Excel export links (`exportexcel.php`, `exportexcel_avg.php`).
- **Coverage:** page heading says “ในพื้นที่กรุงเทพมหานคร” (Bangkok area). Not Chiang Mai.
- **Use:** useful for a Bangkok baseline or for the export format, not for Twist A’s Chiang Mai claim.

### 1.4 price.moc.go.th — not a fresh-food price list

- **URL:** https://www.price.moc.go.th/price/cpi/index_new.asp (accessed 2026-11-28).
- **What:** Bureau of Trade and Economic Indices, Consumer Price Index (CPI), national and regional.
- **Why it fails the test:** it publishes index numbers, not item-level retail prices for fresh food. Do not cite it as a price source for a basket.

### 1.5 The national weekly PDF archive is stale

- **URL:** https://agri.dit.go.th/doc_file_view/31/ (accessed 2026-11-28).
- **What:** “สถานการณ์ราคาสินค้าเกษตร และสินค้าอุปโภคบริโภค รายสัปดาห์”.
- **Archive:** 161 documents; the last page shows “สัปดาห์ที่ 5 เมษายน 2563” (April 2020). Not current. Do not use it as a 2026 source.

**Verdict for Q1:** the only dated Chiang Mai retail series is the PCO weekly image. It is usable as a **baseline with a stated date**, not as live data. DIT’s current machine-readable series is Bangkok-only.

---

## 2. Open-data sources for Chiang Mai market/fresh-food prices

### 2.1 data.go.th “บริการข่าวตลาดจังหวัด” — a link index, not price data

- **Dataset:** https://data.go.th/dataset/pcoc (accessed 2026-11-28).
- **Agency:** สำนักงานปลัดกระทรวงพาณิชย์.
- **Resource:** one CSV: https://moc.gdcatalog.go.th/dataset/8ec4588a-f07b-45be-8dbe-53bc1e48d8f5/resource/d7a8f638-7ad3-45f5-a062-158ccb593ecc/download/untitled.csv (accessed 2026-11-28).
- **Actual contents:** four columns `ลำดับ, จังหวัด, เรื่อง, URL`; 77 province rows plus 7 blank separator rows; the Chiang Mai row points to the PCO category page. No prices, no dates, no units.
- **Licence:** Open Data Common.
- **Verdict:** not usable as a price dataset. It is a directory of provincial pages.

### 2.2 Chiang Mai Provincial Data Catalog — agricultural producer prices, not fresh retail

- **URL:** https://chiangmai.gdcatalog.go.th/dataset/?organization=moc (accessed 2026-11-28).
- **Contents:** 21 datasets from สำนักงานพาณิชย์จังหวัดเชียงใหม่, all CSV, Open Data Common. Includes ราคาข้าว, ราคากระเทียม, ราคาหอม, ราคาลำไย, ราคามะม่วง, ราคาลิ้นจี่, ราคาข้าวโพดเลี้ยงสัตว์, ดัชนีราคาผู้บริโภคระดับจังหวัด.
- **Freshness:** the price datasets were updated 19–20 Jul 2025. The only 2026 item is a restaurant list (Aug 2026). No fresh-food retail basket dataset.
- **Verdict:** useful for local agricultural context (garlic, onion, longan), not for a fresh-food basket. Flag as stale.

### 2.3 NABC / OAE Agricultural Data Service API — best structured price source, but wholesale/farm-gate

- **Docs:** https://agriapi.nabc.go.th/home/api-docs and https://agriapi.nabc.go.th/home/price (accessed 2026-11-28).
- **What:** daily prices at important markets, weekly/monthly national averages, farm-gate prices. JSON.
- **Coverage:** includes rice, pork, chicken, eggs, vegetables and fruit; daily records carry `market_name` and `province`. Current data at access: 26 Nov 2026 for daily prices; week 4 of Nov 2026 for weekly averages.
- **Auth:** production endpoints need `X-API-Token`. Registration is described at https://agriapi.nabc.go.th/home/api-docs. Docs claim `/api/web/*` preview without a token, but a test call to `/api/web/daily-prices/product` returned “Cannot GET” on 2026-11-28. Treat preview as unverified.
- **Verdict:** usable for a **wholesale/farm-gate baseline** after getting a token. Not a retail price source.

### 2.4 MOC Open Data “GIS product price” API — candidate, unverified

- **Docs:** https://data.moc.go.th/OpenData/GISProductPrice (accessed 2026-11-28).
- **What:** daily domestic prices by `product_id` and date range, returns `price_min`, `price_max`, `unit` and survey date.
- **Issues:** the docs do not show a province field; a test call to `https://dataapi.moc.go.th/gis-product-price` without a key returned an empty response. Key requirement and Chiang Mai coverage are unverified.
- **Verdict:** do not build on it tomorrow without a test and a key.

### 2.5 DIT data catalog — market lists, not prices

- **Dataset:** “ข้อมูลตลาดกลางสินค้าเกษตรในความส่งเสริมของกรมการค้าภายใน”, CSV, Open Data Common, updated 25 Mar 2026: https://datacatalog.dit.go.th/dataset/dataset_02_01 (accessed 2026-11-28).
- **Verdict:** useful to identify wholesale markets, not for price series.

**Verdict for Q2:** no open dataset gives current Chiang Mai **retail** fresh-food prices. NABC is the best structured source for wholesale/farm-gate; the provincial catalog is agricultural and stale.

---

## 3. Real Chiang Mai fresh markets for a 30-minute run

| Market | Type | Hours (sources disagree; verify) | Address | Best use |
|---|---|---|---|---|
| **ตลาดเมืองใหม่ (Muang Mai)** | **Wholesale** fruit/vegetable, also meat; retail in front | Open 24 h; wholesale peak about 02:00–07:00; retail after 07:30 | 98/9 ถ.ช้างม่อย ซอย 3, ต.ช้างม่อย | Wholesale price check; a 30-min run only for one targeted zone |
| **ตลาดต้นพยอม (Ton Payom)** | **Retail** fresh market | 06:00–18:00 / 19:00 daily; busiest 06:00–09:00 | ถ.สุเทพ, ต.สุเทพ (behind Chiang Mai University) | Best single 30-min retail basket: pork, chicken, eggs, veg, tofu |
| **ตลาดสมเพชร / มิ่งเมือง (Somphet)** | **Retail**, small neighbourhood market | 06:00–18:00 (some sources 04:00–13:00) | ซอยมูลเมือง 6, ต.ศรีภูมิ (Old City NE) | Herbs, chillies, vegetables; too small for a full basket |
| **ตลาดช้างเผือก (Chang Phueak)** | **Retail** morning fresh market + night street food | Morning about 03:00–10:00; night food about 17:00–24:00 | 248/70 ถ.มณีนพรัตน์, ต.ศรีภูมิ | Early-morning run before 10:00; good cooked-food photo evidence |
| **ตลาดวโรรส (Warorot)** | **Retail**, dry goods and souvenirs | About 06:00–18:00 | ถ.วิชยานนท์, ต.ช้างม่อย | Dry goods, fish sauce, oil, rice; not a fresh-meat market |

**Sources:**
- Municipal market list (types, addresses, phone): https://www.cmcity.go.th/Download/69/ข้อมูลตลาดในเขตเทศบาลนครเชียงใหม่%202566.pdf.html (accessed 2026-11-28).
- Muang Mai as the largest wholesale vegetable/fruit market: https://mgronline.com/local/detail/9590000098622 (accessed 2026-11-28); 24 h and dawn peak: https://www.terralanna.com/blog/talat-muang-mai-chiang-mai and https://northernth.com/chiang-mai-markets/ (accessed 2026-11-28).
- Ton Payom hours: https://www.lovethailand.org/travel/th/1-เชียงใหม่/239-กาดต้นพยอม.html and https://www.chiangmaihomeguide.com/ton-payom-market-chiang-mai/ (accessed 2026-11-28).
- Somphet hours: https://www.wongnai.com/attractions/348950OS-ตลาดมิ่งเมือง and https://www.byklo.rent/th/blog/chiang-mai-local-markets/ (accessed 2026-11-28).
- Chang Phueak morning/night split: https://www.rimping.com/th/blog/8657/explore-chang-phueak-market-chiang-mai-th (accessed 2026-11-28).
- Warorot hours: https://www.byklo.rent/th/blog/chiang-mai-local-markets/ (accessed 2026-11-28).

**Recommended 30-minute plan:**
1. **Ton Payom** for the full retail basket (one compact covered market; pork, chicken, eggs, vegetables, tofu).
2. **Muang Mai** the same morning, before 07:00, for wholesale prices on vegetables and fruit. Do not try to cover the whole market in 30 minutes.
3. **Chang Phueak** as the early-morning backup if the team starts before 06:00; it is a genuine local morning market, not a tourist market.

**Flag:** opening hours conflict across sources. Treat the table as a planning estimate and confirm on site. Muang Mai is described as 24 h by some sources, 04:00–18:00 by others; the wholesale window is the reliable part.

---

## 4. Credible Thai nutrition composition source (per 100 g energy/protein)

### 4.1 Best: INMU Online Thai Food Composition Database, version 3 (Aug 2025)

- **URL:** https://inmu.mahidol.ac.th/thaifcd/ (accessed 2026-11-28).
- **Publisher:** Institute of Nutrition, Mahidol University (INMU), the INFOODS Regional Data Centre.
- **What it contains:** energy (kcal), protein (g), fat, carbohydrate, fibre, minerals and vitamins per **100 g edible portion**, fresh weight. About 1,700 foods in 16 food groups.
- **Underlying table:** Thai Food Composition Tables 2015, 2nd edition (312 pp.).
- **Licence / attribution:** free for **non-commercial** use with proper acknowledgement to INMU as source and copyright holder. Commercial use, including “educational products or services”, may incur fees and needs written permission. Copyright statement: https://inmu.mahidol.ac.th/thaifcd/ (accessed 2026-11-28).
- **Required citation:** Kunchit Judprasong, Prapasri Puwastien, Nipa Rojroongwasinkul, Anadi Nitithamyong, Piyanut Sridonpai, Amnat Somjai. Institute of Nutrition, Mahidol University (2025). *Thai Food Composition Database, Online version 3, August 2025, Thailand.* https://inmu.mahidol.ac.th/thaifcd/home
- **Why it fits:** Thai raw ingredients and Thai dishes, not US substitutes. Use it for egg, pork, chicken, rice, morning glory, tofu, mung bean, peanut and fish sauce.

### 4.2 Government alternative: Department of Health / Bureau of Nutrition

- **URL:** https://nutrition2.anamai.moph.go.th/th/thai-food-composition-table (accessed 2026-11-28).
- **Document:** “ตารางแสดงคุณค่าทางโภชนาการอาหารไทย 2561” (Nutritive Values of Thai Foods 2018), PDF, about 82 MB.
- **Use:** official MOPH table; free download. Good for a second opinion or for foods missing from INMU.

### 4.3 Fallback: USDA FoodData Central

- **URL:** https://fdc.nal.usda.gov/ (accessed 2026-11-28).
- **API guide:** https://fdc.nal.usda.gov/api-guide/ (accessed 2026-11-28).
- **Licence:** public domain, CC0 1.0. No permission needed; attribution requested. Suggested citation: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019. fdc.nal.usda.gov.
- **Use:** only for generic raw ingredients when the Thai table has no entry (e.g., a specific cut or oil). Values are for US foods, so label the substitution.

**Recommendation:** INMU v3 is the primary source; MOPH 2018 is the cross-check; USDA is the labelled fallback. Do not mix sources silently in one basket.

---

## 5. Typical Thai retail pack sizes and units (for rounding a basket to whole packs)

Prices in wet markets are usually quoted **per kg** and can be bought loose. Supermarkets sell fixed packs. Round **up to the pack** only when shopping in a supermarket; at a wet market, buy the exact grams.

| Ingredient | Typical retail unit | Common pack / unit | Source (accessed 2026-11-28) | Rounding note |
|---|---|---|---|---|
| **Egg** | tray (แผง) or single egg | 10-egg tray; 30-egg tray; 90-egg box; grades 0–3 | https://www.bigc.co.th/product/we-are-fresh-fresh-egg-mixed-size-pack-10.34499 ; https://www.bigc.co.th/product/we-are-fresh-fresh-egg-no-3-30-pcs.11013961 | Wet market sells per egg; supermarket pack of 10 is the smallest normal unit |
| **Chicken breast** | loose, per kg | No standard fixed pack; sold by kg at the fresh counter | https://www.bigc.co.th/search?q=เนื้ออกไก่ | Buy exact grams; do not round if sold loose |
| **Pork loin (สันนอก)** | loose per kg, or 500 g tray | 500 g tray common; 110 g sliced packs for shabu | https://www.bigc.co.th/product/betagro-hygienic-pork-loin-500-g.13582144 | Wet market: exact grams; supermarket: 500 g minimum |
| **Rice** | bag | 5 kg dominant | https://www.bigc.co.th/product/chat-jasmin-rice-5-kg.169 | 5 kg is the normal household pack; a basket of 300 g needs one 5 kg bag |
| **Morning glory (ผักบุ้ง)** | bundle (กำ) at wet market; 150 g pack at supermarket | Wet-market bundle roughly 250–500 g; supermarket 150 g | https://www.bigc.co.th/product/we-are-fresh-organic-chinese-water-spinach-150-g-2000006464026.92354 | **Bundle weight is not standardised — weigh it.** Flagged as unverified |
| **Tofu** | block / tub | 300 g kinu; 250 g firm; 280 g soft; 200 g | https://www.bigc.co.th/product/jtt-kinu-tofu-300-g.25526 | 300 g is the common block; use the whole block |
| **Mung bean** | bag | 500 g | https://www.bigc.co.th/product/raitip-green-bean-500g.1612 | 500 g bag is the normal unit |
| **Peanut** | bag | 500 g | https://www.bigc.co.th/product/rai-tip-peanuts-500g.4316 | 500 g bag |
| **Fish sauce** | bottle | 700 ml dominant; 300 ml and 200 ml also sold | https://www.bigc.co.th/product/tipparos-genuine-fish-sauce-700-cc.233 | 700 ml is the standard household bottle; a 30 ml recipe dose needs one bottle |
| **Cooking oil** | bottle / bag | 1 L dominant; 1.9 L and 13.75 L; 250/500 ml also sold | https://www.bigc.co.th/product/angoon-brand-100-refined-soybean-oil-1-l.711 | 1 L is the normal retail unit |

**How to round without distorting nutrition:**
1. Convert the recipe quantity to grams (or ml for liquids).
2. If the shop sells loose, buy that exact amount; record the actual weight and price.
3. If the shop sells only packs, buy `ceil(need / pack_size)` packs.
4. For cost-per-gram, divide pack price by pack net weight — not by the recipe weight.
5. For nutrition, use the **edible portion** (e.g., chicken breast without skin, pork trimmed, morning glory stems removed). INMU values are per 100 g edible portion.

**Flag:** pack sizes vary by brand, branch and season. The Big C listings above are evidence of what a real Thai supermarket sells on 2026-11-28, not a guarantee for every shop. Check the shelf label and photograph it.

---

## 6. What could not be verified

1. **Chiang Mai PCO series after 28 Aug 2026.** The site’s JSON feed has no September–November 2026 item. This may be a publication pause or a feed limitation. Call the office (053 112 736–7) or inspect the category page in a browser before claiming the series is current.
2. **A machine-readable Chiang Mai retail price dataset.** None found on data.go.th, the Chiang Mai GD Catalog, the MOC Open Data portal or the DIT catalog.
3. **NABC preview mode.** The docs promise token-free `/api/web/*` calls; the tested path returned “Cannot GET”. A production token is required and was not obtained.
4. **MOC GIS price API coverage and key.** No province field in the docs; a keyless call returned empty. Not verified for Chiang Mai.
5. **Market opening hours.** Sources conflict, especially for Somphet (04:00–13:00 vs 06:00–18:00) and Muang Mai (24 h vs 04:00–18:00). The wholesale window 02:00–07:00 is consistent across sources.
6. **Morning-glory bundle weight.** No official standard found. Weigh one bundle on site and record it.
7. **Which markets the PCO report surveys.** The report does not name the markets or the number of vendors. Treat its ranges as a market-wide reference, not a single-shop price.

---

## 7. Minimal evidence capture for 28–29 Nov 2026 (to make Twist A defensible)

For each item, capture:
- **Photo** of the price tag or handwritten board, with the item and unit visible.
- **Market name**, stall number if available, and **GPS** from the phone.
- **Timestamp** (date and time) and collector initials.
- **Item**: Thai name, cut/grade, and whether the price is per kg, per egg, per bunch or per pack.
- **Pack**: net weight or count, and pack price.
- **Receipt or vendor confirmation** where possible.

Then store one row per observation: `date, time, market, stall, item_th, item_en, unit, price_thb, pack_g, price_per_kg, collector, photo_path`.

Cross-check the live price against the PCO 28 Aug 2026 range and against the DIT Bangkok daily PDF. State clearly that the live observation is the primary evidence and the official series is the baseline.
