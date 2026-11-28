> **Archived 2026-11-28.** This report scores the Big C/Makro version. The team switched to mock local markets with mock prices. All shop names, baskets, savings figures, and demo numbers below are void. Keep the safety, schedule, and judging findings. Current demo numbers live in [T14](../tickets/T14-local-market-vendors.md) and [T09](../tickets/T09-solver-five-modes.md).

# Validation report — เดอะกาด (The Kad)

**Event:** Hack on the Rock 2026 · Chiang Mai
**Track:** Smart Business · **Twist:** A (real Chiang Mai data)
**Deadline:** 29 Nov 2026, 13:15
**Team:** 3 developers, no real shop, demo prototype pending
**Reviewed:** `README.md`, `GLOSSARY.md`, `wayfinder/map.md` + 13 tickets, `data/*.csv`, `src/solver.ts` + tests, and the official *Judging and Example Pitches* PDF.

**Scope note.** The validator is built for organiser challenge briefs. This report adapts it to a participant entry. Clarity, feasibility, fairness, and value are scored as **submission readiness**. Diversity is scored as **distinctiveness**, not "how many teams could build it". The event publishes no numeric weights. This is not an official score.

---

## Verdict

**72/100 — PASS (with recommendations).** No automatic failure condition applies. The P0 fixes can raise this to ~81–85 before the deadline.

| Category | Score | Band | Main reason |
|---|---:|---|---|
| Challenge Clarity | **14/20** | Mostly clear, significant mode ambiguity | Strong one-sentence solution. But two modes are identical, two modes give underfed baskets, and the shop-vs-household story needs one lead. |
| Feasibility | **15/20** | Slightly ambitious but achievable | Data + solver are done and tested. UI, shop inbox, pitch, 3 user tests, and 2 rehearsals remain in ~18 hours. Mockup fallback lowers the risk. |
| Judging Fairness | **14/20** | Minor-to-significant subjectivity | Official criteria are qualitative. The savings baseline is flawed. Underfed modes can be judged as unsafe recommendations. Dates and sources are honest. |
| Sponsor & Participant Value | **16/20** | Strong with limitations | Claude Code (U.S. AI tool) built a real solver and tests. Real dated data. Strong privacy posture. In-app AI action is absent; shop value is unvalidated. |
| Solution Diversity | **13/20** | Good but crowded | Two-sided order → prep sheet is distinctive. Grocery basket optimizers are a crowded space; five presets run on one engine. |
| **Total** | **72/100** | **PASS** | |

**Critical failure check:** none. One safety defect (the `ถั่ว` exclusion) must be fixed. It is not an automatic fail because the app disclaims allergen guarantees and the user can select items. But a judge who selects "no nuts" and sees mung beans will stop trusting the result.

---

## What is strong

1. **Working core.** `npm test` passes 12/12. The solver is deterministic, 48–84 ms, and covers fees, pack rounding, exclusions, over-budget, empty result, and all five modes.
2. **Real data pipeline.** 80 offers: 55 orderable (Big C 26, Makro 29) + 25 market references. 42 nutrition items. 40 PCO rows. 60 retail rows. Every orderable offer has energy and protein. No duplicate shop + item.
3. **Dated evidence.** PCO report is real and dated 28 Aug 2026. Retail prices are dated 28 Nov 2026. Every row carries a source URL and date. I checked the PCO CSV against the official image: pork, chicken, eggs, morning glory, lime, and garlic values match.
4. **Safety posture.** No runtime AI. No PII. Data stays in `localStorage`. Sending an order requires confirmation. Allergy and medical disclaimers exist.
5. **Official compliance.** Track and twist are named. The 8-slide + Safety Slide plan matches the template. The rules allow a mockup or wireframe at the same score.

---

## Findings, ordered by risk

### P0-1 — "ไม่กินถั่ว" does not exclude mung beans

**Evidence.**
- `src/solver.ts` maps `ถั่ว` to `peanut` only.
- `data/nutrition.csv` marks `ถั่วเขียว` (mung bean) with allergen `none`.
- The demo basket includes `ถั่วเขียว` and soy oil.
- The demo story says "ไม่กินถั่ว".

**Why it matters.** A judge who reads Thai sees a "no nuts" job served mung beans. This looks like a broken exclusion feature, not a disclaimer issue.

**Fix (choose one).**
- **A. Precise label (recommended for ฿700):** change the demo to "ไม่กินถั่วลิสง" (peanut) and label the UI chip "ถั่วลิสง (peanut)". Keep ฿554.40.
- **B. Broad group:** map `ถั่ว` to peanut + mung bean + soy. Re-run the demo. At ฿700, target-first returns `target_gap` at ฿696.15, 1,601 kcal. A pass needs ฿750: Makro ฿739.20, 1,803 kcal, 54 g protein, 5 items.

**Owner/time:** 30 minutes. Add a test for the chosen semantics.

---

### P0-2 — Two modes are identical, and two modes are underfed

**Evidence.**
- `target_first` and `budget_first` use the same score function (`src/solver.ts:223`). Both return Big C ฿554.40, 5 items, 1,852 kcal, 66 g protein.
- `diverse` returns Makro ฿506.10, 14 items, **815 kcal**, 42 g protein.
- `protein_per_baht` returns Makro ฿451.50, 5 items, **1,272 kcal**, 79 g protein.
- Both underfed results have `status: "ok"` and no out-of-range warning.
- A 7-day basket at 815 kcal/day is not a safe recommendation.

**Why it matters.** The headline is "5 modes". A judge who clicks target-first and budget-first sees no difference. A judge who clicks diverse sees a basket that cannot feed two people for a week.

**Fix.**
1. Add an energy floor (≥1,800 kcal/person/day) to every mode except `self_pick`. Return `target_gap` if it cannot be met. Do not return `ok`.
2. Make `budget_first` use the remaining budget for a balanced, varied basket. For example: score by closeness to the middle of the range plus variety, with a vegetable minimum. This fixes three problems at once: identical modes, no vegetables, and ฿145.60 left unspent.
3. If time is short: keep the algorithms, but add a red "ไม่ผ่านช่วงพลังงาน" badge to any result outside the range, and do not demo those modes without explanation.

**Owner/time:** 2–4 hours for the score change and tests. The badge is 30 minutes.

**Note.** Adding the energy floor will likely reduce the diverse basket from 14 items to 8–10. Update the pitch claim. Do not promise "14 items" until you re-run.

---

### P0-3 — The savings claim has no valid baseline

**Evidence.**
- One basket = one shop. The "system basket" is a single-shop basket.
- Comparing it with "the cheapest single shop" is zero by definition.
- `target_first`: Big C ฿554.40 vs Makro ฿646.80 — **different baskets**, not the same food.
- Same-list comparison (`self_pick`, 5 items): Big C ฿490.35 vs Makro ฿474.60 = **฿15.75 saving (3.2%)**, including both 5% fees and pickup.
- T06's "10% gross, ~5% net after fee" is not supported by the data. The fee is included in both totals; it is not a deduction from the price difference.

**Why it matters.** The impact slide is one of the four official focus areas. A judge can ask "saved compared with what?" and the current answer does not hold.

**Fix.**
- Use the same-list number: **฿15.75 cheaper at Makro for the exact 5-item list (3.2%), pickup included.**
- Or drop the savings headline. Lead with the shop's prep time and order clarity.
- Label any other figure "pilot target", not a measured result.
- Do not compare different baskets and call the difference savings.

**Owner/time:** 30 minutes. One sentence and one table.

---

### P0-4 — The 60-second demo tries to show too much

**Evidence.**
- The official demo is 1:00. The plan is shop inbox + prep sheet + five modes + shop comparison + order status.
- Five mode explanations alone take more than a minute.

**Fix.**
- Demo **two** modes: target-first (cheapest pass) and one contrast (diverse or self-pick).
- Put the five-mode matrix on one slide.
- Record a 60-second backup video.
- End on the shop accepting the order.

**Owner/time:** 1 hour for the script + video.

---

### P0-5 — Safety Slide and AI evidence are not captured yet

**Evidence.**
- T05 says keep the Claude Code build log and screenshots. No build log or screenshot exists in the repo.
- The Safety Slide needs a real screenshot or mockup of the system asking before it acts.
- The app has no AI runtime. The AI story is "Claude Code built it". That needs proof.

**Fix.**
- Capture three screenshots: a Claude Code prompt, the 12-test run, and the generated solver file.
- Build the confirm-before-send dialog. Use it as Safety Slide box 1.
- Write the four Safety Slide answers (draft below).

**Owner/time:** 1 hour.

---

### P1-1 — The shop comparison is not like-for-like in auto modes

`shopComparison` shows each shop's best basket under the same rules, but the items differ. Target-first: Big C ฿554.40 vs Makro ฿646.80. That is not the same food. Only `self_pick` compares the same list across shops.

**Fix:** label the table "ตะกร้าที่ดีที่สุดของแต่ละร้าน (คนละรายการ)" or restrict the comparison table to self-pick. Add nutrition per shop if you keep it.

### P1-2 — No quantified problem evidence

The shop pain is plausible but unquantified. The pitch needs one real quote or one local number. Use a quote from the 3 user tests. Do not invent a statistic.

### P1-3 — Revenue math does not match the demo

The demo fee is ฿26.40 per ฿528 basket. 100 households × 4 orders/month × ฿26.40 = **฿10,560/month**, not ฿13,200. Either use the demo number or label the ฿33/week assumption.

### P1-4 — The schedule has no buffer

T10, T11, and T12 are open. T13 needs 3 user tests, 2 rehearsals, a backup video, and a 12:45 freeze. A 10:00 user test conflicts with the 10:00 rehearsal.

**Fix:** recruit 3 testers tonight. Test 08:00–09:30. Rehearse at 10:00 and 12:00. Freeze at 12:15, not 12:45. Submit by 13:00.

### P1-5 — The Chiang Mai data is three months old

The PCO series is image-only. The latest item in the feed is 28 Aug 2026. The retail prices are national online prices, not a Chiang Mai postcode quote. Twist A is still met, but the slide must say **"dated benchmark"**, not "current Chiang Mai price".

**Optional high-value fix:** send one person to Ton Payom market 06:00–07:00 for 10 price photos with GPS and time. The research file already has the plan. If you cannot, state the date and the limitation clearly.

### P1-6 — INMU licence is non-commercial

The nutrition data is free for non-commercial use. The pitch's 5% fee is commercial. For the hackathon this is fine. Add one line in Next Steps: "licence review before commercial launch."

### P1-7 — Docs drift

T08 says ฿690 / 6 items / 3 L oil. T09 and the solver say ฿554.40 / 5 items / 1 L oil. T02 says budget-first "may not pass"; it passes. The map lists both. Pick the solver output as the single source of truth and update the stale lines.

### P1-8 — Language consistency

Docs mix Thai and English. The pitch must be one language. Keep the domain terms from `GLOSSARY.md` (ตะกร้า, ใบเตรียมของ, ร้าน, ครัวเรือน, ราคารวม).

---

## Demo numbers — single source of truth

| Mode | Shop | Goods | Fee 5% | Delivery | Total | Items | kcal/person/day | Protein g/person/day | In range? |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| target-first | Big C | ฿528.00 | ฿26.40 | ฿0 | **฿554.40** | 5 | 1,852 | 66 | Yes |
| budget-first | Big C | ฿528.00 | ฿26.40 | ฿0 | **฿554.40** | 5 | 1,852 | 66 | Yes |
| diverse | Makro | ฿482.00 | ฿24.10 | ฿0 | **฿506.10** | 14 | 815 | 42 | **No** |
| protein/baht | Makro | ฿430.00 | ฿21.50 | ฿0 | **฿451.50** | 5 | 1,272 | 79 | **No** |
| self-pick | Makro | ฿452.00 | ฿22.60 | ฿0 | **฿474.60** | 5 | 1,195 | 45 | No (user-chosen) |

**Same-list shop comparison (self-pick, 5 items):** Big C ฿490.35 vs Makro ฿474.60. Saving ฿15.75 (3.2%).

**Do not say:** "Makro is ฿92.40 more than Big C" for target-first. That is a different basket.

---

## 7:00 pitch plan

| Time | Page | Content |
|---|---|---|
| 0:00–0:15 | Team & track | เดอะกาด · Smart Business · Twist A · no AI inside |
| 0:15–0:45 | Problem | Shop retypes chat orders into a pick list. Household sets ฿700/week but cannot plan the basket. One real quote. |
| 0:45–1:15 | Solution | "ใส่budget/วัน/คน/อาหารที่ไม่กิน → ตะกร้าที่ผ่านช่วงพลังงาน/โปรตีน + ใบเตรียมของถึงร้าน" |
| 1:15–2:00 | AI used | Claude Code (Anthropic) built the solver + 12 tests. Show the build screenshot. Reads → decides → acts. |
| 2:00–2:30 | Prototype | One screen: result + prep sheet |
| 2:30–3:00 | Safety | 4 boxes; confirm-before-send screenshot |
| 3:00–3:30 | Twist A | PCO 28 Aug 2026, 40 items; Big C/Makro 28 Nov 2026. Label benchmark vs orderable. |
| 3:30–4:00 | Next steps | Pilot 10 shops, 1 month. Measure prep time and repeat orders. Licence review. |
| 4:00–5:00 | Demo | One job. Shop inbox → prep sheet → household target-first → order accepted. |
| 5:00–7:00 | Q&A | 6 prepared answers |

---

## 60-second demo script

1. **0–10s:** Shop inbox. Order K-001. "A household sent this from the app."
2. **10–25s:** Prep sheet. 5 items, packs, grams, surplus, pickup. Shop payout ฿528. Customer pays ฿554.40. Tap accept.
3. **25–35s:** Household screen. ฿700 / 7 days / 2 people / no peanut. Five chips visible.
4. **35–45s:** Target-first. Big C ฿554.40. 1,852 kcal, 66 g protein. Range bars green. ฿145.60 left.
5. **45–55s:** Switch to self-pick. Same 5-item list. Makro ฿474.60 vs Big C ฿490.35. "The app picks the cheaper shop."
6. **55–60s:** Order status "shop accepted". Stop.

Do not click all five modes. Do not show a red/underfed mode in the live demo.

---

## Q&A — hard questions and answers

1. **"Why is the Chiang Mai data from August?"**
   The PCO weekly report is image-only. The latest item in the feed is 28 Aug 2026. We use it as a dated benchmark, not live prices. Orderable prices are 28 Nov 2026. The schema is ready for a current issue.

2. **"Your diverse mode gives 815 kcal. Is that safe?"**
   No. That mode currently maximizes variety, not nutrition. We are adding an energy floor to every mode. If it cannot meet the floor, it returns a gap, not a basket. (Fix this before the demo.)

3. **"There is no AI in the app. How is this a U.S. AI Hackathon entry?"**
   AI inside is optional. Claude Code (Anthropic) built the solver and the tests. The app runs a deterministic engine. The AI takes action in the build. Here is the build evidence.

4. **"Is this Smart Business or B2C?"**
   The shop is the operational user. The household is the demand source and pays the 5% fee. The shop pays nothing and receives a prep-ready order. It is a marketplace.

5. **"How do you know the shop saves time?"**
   The demo is role-played with a teammate. The measured number is a pilot target, not a claim. The pilot will time the order-to-prep-sheet step against manual retyping.

6. **"The household saves only ฿15.75. Why pay 5%?"**
   The ฿15.75 is after both 5% fees, for the same list. The bigger value is the nutrition target and the prep-ready order. The shop side carries the business case.

---

## Safety Slide draft

**Title:** ระบบถามก่อนส่ง และไม่เก็บข้อมูลส่วนตัว

1. **ระบบถามก่อนทำ.** Screenshot: "ส่งตะกร้านี้ถึงร้าน Big C? [ส่ง] [ไม่ส่ง]".
2. **เก็บข้อมูลอะไร.** งบ, จำนวนวัน, จำนวนคน, อาหารที่ไม่รับ, ตะกร้า. No name, phone, payment. Stored in the browser only.
3. **ข้อมูลไปถึง AI ตัวไหน.** None at runtime. Claude Code (Anthropic) built the app; it receives no user data.
4. **ทำอะไรได้เองโดยไม่ถาม.** คำนวณตะกร้า, เทียบร้าน, สร้างใบเตรียมของ. Sending an order asks first. No payment.

---

## Freeze checklist

- [ ] Safety Slide in the pitch PDF, 4 boxes, one page.
- [ ] Twist A named in the pitch and the Submission doc.
- [ ] 7:00 rehearsal passes twice.
- [ ] 60-second backup video on the local machine.
- [ ] PDF opens with correct fonts.
- [ ] All three team members attend (attendance bonus).
- [ ] Submit by 13:00, not 13:15.
- [ ] No claim of allergen safety. No medical advice.
- [ ] Every price has a source and date.
- [ ] One language for the pitch.

---

## Three substantially different projects for the same track and twist

These are not pivot recommendations. They show the solution space and help judge whether The Kad is distinctive.

1. **Market Price Watch** — a searchable Chiang Mai fresh-food price index and alert tool.
   User: shoppers, vendors, local reporters. Twist A: PCO image series → structured data, plus vendor contributions. Demo: price trend + alert. Why it wins: data-first, scalable, no basket solver. Reuses your CSV pipeline.

2. **Canteen Basket** — a weekly purchase plan for small school or office canteens.
   User: canteen manager. Twist A: same price data; nutrition standards for 200 meals; bulk packs. Demo: one week's menu + purchase order. Why it wins: institutional buyer, clear ROI, different unit economics. Reuses your solver and prep sheet.

3. **Market Rescue** — end-of-day surplus packs from fresh shops, reserved by nearby households.
   User: shop + household. Twist A: local shop inventory and pickup windows. Demo: shop posts surplus, household reserves, pickup code. Why it wins: waste reduction, clear shop value, different transaction. Reuses your shop inbox.

---

## What I did not verify

- The UI does not exist yet. The score is based on docs, data, and the solver.
- No real shop or customer test. The shop value is a hypothesis.
- No current Chiang Mai market price after 28 Aug 2026.
- No Chiang Mai postcode quote from Big C or Makro.
- No INMU commercial licence.
- No live delivery quote. The ฿30/50/70 fees are estimates.
- The official event may weigh the four focus areas differently; no weights are published.

**Bottom line:** The core is real and testable. Fix the exclusion, the mode semantics, and the savings claim. Cut the demo to two modes. Capture the AI and Safety evidence. Then the entry is a credible 80+ submission, not a demo with hidden contradictions.
