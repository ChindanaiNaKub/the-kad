import { offers } from "./data";
import { MODE_INFO, solve } from "./solver";
import type { Mode, Offer, SolveResult } from "./types";

interface State {
  budget: number;
  days: number;
  people: number;
  exclusions: string[];
  extraExclusion: string;
  mode: Mode;
  deliveryKm: number | null;
  grams: Record<string, number>;
  result: SolveResult | null;
  phase: "form" | "confirm" | "sent";
  orderId: string | null;
}

const state: State = {
  budget: 700,
  days: 7,
  people: 2,
  exclusions: ["ถั่ว"],
  extraExclusion: "",
  mode: "budget_first",
  deliveryKm: null,
  grams: {},
  result: null,
  phase: "form",
  orderId: null,
};

const ALL_EXCLUSIONS = ["ถั่ว", "ไข่", "นม", "ปลา", "ถั่วเหลือง", "กลูเตน"];
const CATEGORY_TH: Record<string, string> = {
  carb: "แป้ง",
  protein: "โปรตีน",
  fat: "ไขมัน",
  veg: "ผัก",
};
const MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const app = document.querySelector<HTMLElement>("#app")!;

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const baht = (n: number) =>
  `฿${n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const num = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 0 });

const thaiDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_TH[m - 1]} ${y + 543}`;
};

const orderableOffers = offers.filter((offer) => offer.orderable);
const offerById = (shop: string, itemId: string) =>
  orderableOffers.find((offer) => offer.shop === shop && offer.itemId === itemId);

function solveNow() {
  const exclusions = [...state.exclusions];
  const extra = state.extraExclusion.trim();
  if (extra) exclusions.push(extra);
  const selfPick =
    state.mode === "self_pick"
      ? Object.entries(state.grams)
          .map(([itemId, grams]) => ({ itemId, grams }))
          .filter((line) => line.grams > 0)
      : undefined;

  state.result = solve(
    {
      budgetThb: state.budget,
      days: state.days,
      people: state.people,
      exclusions,
      mode: state.mode,
      fulfillment: state.deliveryKm === null ? { type: "pickup" } : { type: "delivery", km: state.deliveryKm },
      selfPick,
    },
    offers,
  );
}

/* ---------- form ---------- */

function formPanel(): string {
  const exclusionChips = ALL_EXCLUSIONS.map(
    (name) =>
      `<button type="button" class="chip" data-exclusion="${name}" aria-pressed="${state.exclusions.includes(name)}">ไม่กิน${name}</button>`,
  ).join("");

  const modes = (Object.keys(MODE_INFO) as Mode[])
    .map((mode) => {
      const hint = {
        target_first: "ถูกสุดที่ถึงเป้าโภชนาการ",
        budget_first: "ใกล้เป้าที่สุดในงบ",
        protein_per_baht: "โปรตีนสูงสุดต่อบาท",
        diverse: "ชนิดมากที่สุด ไม่กระจุก",
        self_pick: "เลือกเอง แล้วเทียบร้าน",
      }[mode];
      return `<button type="button" class="chip" data-mode="${mode}" aria-pressed="${state.mode === mode}"><span>${MODE_INFO[mode].labelTh}</span><small>${hint}</small></button>`;
    })
    .join("");

  return `
    <section class="panel" aria-labelledby="input-heading">
      <h2 id="input-heading">ตั้งตะกร้า</h2>
      <div class="grid-3" style="margin-bottom:14px">
        <div class="field">
          <label for="budget">งบรวม (บาท)</label>
          <input id="budget" name="budget" type="number" min="50" step="10" value="${state.budget}" />
        </div>
        <div class="field">
          <label for="days">จำนวนวัน</label>
          <input id="days" name="days" type="number" min="1" max="14" value="${state.days}" />
        </div>
        <div class="field">
          <label for="people">จำนวนคน</label>
          <input id="people" name="people" type="number" min="1" max="8" value="${state.people}" />
        </div>
      </div>
      <p class="hint" style="margin-bottom:14px">งบนี้คือยอดที่จ่ายจริง รวมค่าบริการ 5% และค่าส่ง</p>

      <div class="field" style="margin-bottom:14px">
        <span class="hint">อาหารที่ไม่รับ</span>
        <div class="chips">${exclusionChips}</div>
      </div>
      <div class="field" style="margin-bottom:14px">
        <label for="extra">อื่น ๆ (เช่น หมู, กุ้ง)</label>
        <input id="extra" name="extra" type="text" value="${esc(state.extraExclusion)}" placeholder="พิมพ์แล้วกด Enter" />
      </div>

      <div class="field" style="margin-bottom:14px">
        <label for="delivery">รับของ</label>
        <select id="delivery" name="delivery">
          <option value="" ${state.deliveryKm === null ? "selected" : ""}>รับเองที่ร้าน · ฿0</option>
          <option value="3" ${state.deliveryKm === 3 ? "selected" : ""}>ส่ง ≤ 3 กม. · ฿30</option>
          <option value="5" ${state.deliveryKm === 5 ? "selected" : ""}>ส่ง 3–7 กม. · ฿50</option>
          <option value="9" ${state.deliveryKm === 9 ? "selected" : ""}>ส่ง > 7 กม. · ฿70</option>
        </select>
      </div>

      <div class="field">
        <span class="hint" style="margin-bottom:4px">โหมด</span>
        <div class="mode-row">${modes}</div>
      </div>

      ${state.mode === "self_pick" ? selfPickPanel() : ""}
    </section>`;
}

function selfPickPanel(): string {
  const seen = new Set<string>();
  const rows = orderableOffers
    .filter((offer) => {
      if (seen.has(offer.itemId)) return false;
      seen.add(offer.itemId);
      return true;
    })
    .sort((a, b) => a.category.localeCompare(b.category) || a.pricePer100gEdible - b.pricePer100gEdible)
    .map(
      (offer) => `
      <label class="selfpick-row">
        <span>${esc(offer.itemTh)} <small class="hint">${esc(offer.shop)}</small></span>
        <input type="number" min="0" step="50" name="gram" data-item="${offer.itemId}" value="${state.grams[offer.itemId] ?? 0}" aria-label="${esc(offer.itemTh)} หน่วยกรัม" />
      </label>`,
    )
    .join("");
  return `<div class="selfpick" style="margin-top:14px"><p class="hint">ระบุกรัมที่กินได้ต่อรายการ (0 = ไม่เอา)</p>${rows}</div>`;
}

/* ---------- results ---------- */

function nutritionBar(label: string, value: number, range: { min: number; max: number }, unit: string): string {
  const scaleMax = range.max * 1.35;
  const left = (range.min / scaleMax) * 100;
  const width = ((range.max - range.min) / scaleMax) * 100;
  const pos = Math.min(Math.max((value / scaleMax) * 100, 1), 99);
  const inRange = value >= range.min && value <= range.max;
  const gap = inRange ? "" : value < range.min ? `ขาด ${num(range.min - value)}` : `เกิน ${num(value - range.max)}`;
  return `
    <div class="nutrition-row">
      <header>
        <span>${label}</span>
        <span><strong>${num(value)}</strong> ${unit} ${inRange ? '<span class="badge">ในช่วง</span>' : `<span class="badge warn">${gap}</span>`}</span>
      </header>
      <div class="track" role="img" aria-label="${label} ${num(value)} ${unit} ช่วงเป้าหมาย ${num(range.min)}–${num(range.max)}">
        <span class="band" style="left:${left}%;width:${width}%"></span>
        <span class="dot ${inRange ? "" : "out"}" style="left:${pos}%"></span>
      </div>
      <div class="track-labels">
        <span style="left:${left}%">${num(range.min)}</span>
        <span style="left:${left + width}%">${num(range.max)}</span>
        <span class="unit">${unit}/คน/วัน</span>
      </div>
    </div>`;
}

function itemCard(item: SolveResult["items"][number], shop: string): string {
  const offer = offerById(shop, item.itemId);
  return `
    <li class="item">
      <div class="item-top"><span>${esc(item.itemTh)}</span><span>${baht(item.cost)}</span></div>
      <div class="item-meta">
        <span>${CATEGORY_TH[item.category] ?? item.category}</span>
        <span>${item.packs} × ${num(item.packG)} ก.</span>
        <span>กินได้ ${num(item.consumedEdibleG)} ก.</span>
        <span>฿${item.pricePer100gEdible.toFixed(2)}/100 ก.</span>
        ${item.surplusG > 0.5 ? `<span class="surplus">เกินแพ็ก ${num(item.surplusG)} ก. (+${baht(item.surplusCost)})</span>` : ""}
      </div>
      ${item.marketRef ? `<div class="item-source">ตลาดกลาง ${thaiDate(item.marketRef.date)} · ฿${item.marketRef.pricePer100gEdible.toFixed(2)}/100 ก.</div>` : ""}
      ${offer ? `<div class="item-source">${esc(offer.shop)} · ${thaiDate(offer.priceDate)}</div>` : ""}
    </li>`;
}

function shopTable(result: SolveResult): string {
  if (result.shopComparison.length < 2) return "";
  const cheapest = Math.min(...result.shopComparison.map((row) => row.customerTotal));
  const rows = result.shopComparison
    .map(
      (row) => `
      <tr class="${row.customerTotal === cheapest ? "best" : ""}">
        <td>${esc(row.shop)}${row.customerTotal === cheapest ? " · ถูกสุด" : ""}</td>
        <td class="num">${baht(row.goodsBase)}</td>
        <td class="num">${baht(row.serviceFee)}</td>
        <td class="num">${baht(row.deliveryFee)}</td>
        <td class="num">${baht(row.customerTotal)}</td>
      </tr>`,
    )
    .join("");
  return `
    <h3 style="margin:0 0 8px;font-size:15px">เทียบร้าน (รวมค่าบริการและค่าส่ง)</h3>
    <div style="overflow-x:auto">
      <table>
        <thead><tr><th>ร้าน</th><th class="num">สินค้า</th><th class="num">บริการ 5%</th><th class="num">ส่ง</th><th class="num">รวม</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function resultPanel(result: SolveResult): string {
  if (result.status === "no_result") {
    return `
      <section class="panel results">
        <h2>ผลลัพธ์</h2>
        <p>${esc(result.reasons[0] ?? "ไม่พบตะกร้าที่ใช้ได้")}</p>
        <p class="hint" style="margin-top:8px">ลองเพิ่มงบ หรือลดอาหารที่ไม่รับ</p>
      </section>`;
  }

  const statusBadge =
    result.status === "ok"
      ? `<span class="badge">อยู่ในงบ</span>`
      : result.status === "over_budget"
        ? `<span class="badge bad">เกินงบ ${baht(Math.abs(result.budgetGap))}</span>`
        : `<span class="badge warn">ยังไม่ถึงเป้าโภชนาการ</span>`;

  const allergy = result.warnings.find((w) => w.includes("ภูมิแพ้"));
  const otherWarnings = result.warnings.filter((w) => !w.includes("ภูมิแพ้") && !w.includes("งบไม่พอ"));

  return `
    <section class="panel results" aria-labelledby="result-heading">
      <div class="summary-head">
        <div>
          <h2 id="result-heading" style="font-size:13px;color:var(--ink-soft);font-weight:500">${esc(result.shop ?? "")} · ${MODE_INFO[result.mode].labelTh}</h2>
          <p class="total">${baht(result.customerTotal)} <small>จากงบ ${baht(result.budget)}</small></p>
        </div>
        ${statusBadge}
      </div>

      <div class="breakdown">
        <div><span>ค่าสินค้า</span><span>${baht(result.goodsBase)}</span></div>
        <div><span>ค่าบริการ 5%</span><span>${baht(result.serviceFee)}</span></div>
        <div><span>ค่าส่ง ${state.deliveryKm === null ? "(รับเอง)" : "(ประมาณการ Grab Express)"}</span><span>${baht(result.deliveryFee)}</span></div>
        <div class="sum"><span>ลูกค้าจ่าย</span><span>${baht(result.customerTotal)}</span></div>
        <div><span>ร้านได้รับ</span><span>${baht(result.shopPayout)}</span></div>
      </div>

      <div class="nutrition">
        ${nutritionBar("พลังงาน", result.nutrition.energyPerPersonDay, result.nutrition.energyRange, "kcal")}
        ${nutritionBar("โปรตีน", result.nutrition.proteinPerPersonDay, result.nutrition.proteinRange, "ก.")}
      </div>

      <ul class="items">${result.items.map((item) => itemCard(item, result.shop ?? "")).join("")}</ul>

      ${shopTable(result)}

      <div class="notices">
        ${allergy ? `<p class="notice">${esc(allergy)}</p>` : ""}
        ${otherWarnings.map((w) => `<p class="notice calm">${esc(w)}</p>`).join("")}
      </div>

      <button type="button" class="button" data-action="review">ตรวจตะกร้าก่อนส่ง</button>
    </section>`;
}

/* ---------- confirm ---------- */

function confirmPanel(result: SolveResult): string {
  const lines = result.items
    .map((item) => `<div class="row"><span>${esc(item.itemTh)}</span><span>${item.packs} × ${num(item.packG)} ก.</span></div>`)
    .join("");
  return `
    <section class="panel results confirm">
      <div>
        <h2 style="font-size:13px;color:var(--ink-soft);font-weight:500">ยืนยันก่อนส่ง</h2>
        <p class="total">${baht(result.customerTotal)}</p>
        <p class="hint">${esc(result.shop ?? "")} · ${state.deliveryKm === null ? "รับเองที่ร้าน" : `ส่ง ${state.deliveryKm} กม. (ประมาณการ)`}</p>
      </div>
      <div class="confirm-summary">
        ${lines}
        <div class="row" style="border-top:1px dashed var(--line);padding-top:8px"><span>ค่าบริการ 5%</span><span>${baht(result.serviceFee)}</span></div>
        <div class="row"><span>ค่าส่ง</span><span>${baht(result.deliveryFee)}</span></div>
        <div class="row" style="font-weight:700"><span>รวม</span><span>${baht(result.customerTotal)}</span></div>
      </div>
      <p class="notice">ส่งให้ร้านเฉพาะรายการและจำนวน ไม่มีชื่อ เบอร์โทร หรือข้อมูลจ่ายเงิน ระบบส่งออเดอร์เมื่อคุณกดยืนยันเท่านั้น</p>
      <div class="confirm-actions">
        <button type="button" class="button" data-action="send">ยืนยันส่งออเดอร์</button>
        <button type="button" class="button ghost" data-action="back">กลับไปแก้ตะกร้า</button>
      </div>
    </section>`;
}

function sentPanel(result: SolveResult): string {
  return `
    <section class="panel results success">
      <p class="mark">✓</p>
      <h2>ส่งออเดอร์ถึงร้านแล้ว</h2>
      <p class="hint">${esc(result.shop ?? "")} · เลขออเดอร์ ${esc(state.orderId ?? "")}</p>
      <p>${baht(result.customerTotal)} · ${result.items.length} รายการ</p>
      <p class="hint">รอร้านรับออเดอร์ — ใบเตรียมของจะแสดงฝั่งร้าน</p>
      <button type="button" class="button ghost" data-action="reset" style="margin-top:8px">เริ่มตะกร้าใหม่</button>
    </section>`;
}

/* ---------- render ---------- */

let lastPhase: State["phase"] = state.phase;

function render() {
  if (!state.result) solveNow();
  const result = state.result!;
  if (state.phase !== lastPhase) {
    lastPhase = state.phase;
    window.scrollTo(0, 0);
  }
  if (state.phase === "confirm" && result.status !== "no_result") {
    app.innerHTML = `${formPanel()}${confirmPanel(result)}`;
    return;
  }
  if (state.phase === "sent" && result.status !== "no_result") {
    app.innerHTML = `${formPanel()}${sentPanel(result)}`;
    return;
  }
  app.innerHTML = `${formPanel()}${resultPanel(result)}`;
}

/* ---------- events ---------- */

app.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>("[data-action],[data-mode],[data-exclusion]");
  if (!target) return;

  if (target.dataset.mode) {
    const mode = target.dataset.mode as Mode;
    if (mode === "self_pick" && Object.values(state.grams).every((g) => g === 0)) {
      for (const item of state.result?.items ?? []) {
        state.grams[item.itemId] = Math.round(item.consumedEdibleG / 10) * 10;
      }
    }
    state.mode = mode;
    state.phase = "form";
    solveNow();
    render();
    return;
  }

  if (target.dataset.exclusion) {
    const name = target.dataset.exclusion;
    state.exclusions = state.exclusions.includes(name)
      ? state.exclusions.filter((entry) => entry !== name)
      : [...state.exclusions, name];
    state.phase = "form";
    solveNow();
    render();
    return;
  }

  const action = target.dataset.action;
  if (action === "review") {
    state.phase = "confirm";
  } else if (action === "back") {
    state.phase = "form";
  } else if (action === "send") {
    state.orderId = `KD-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    const order = {
      id: state.orderId,
      sentAt: new Date().toISOString(),
      budget: state.budget,
      days: state.days,
      people: state.people,
      mode: state.mode,
      deliveryKm: state.deliveryKm,
      result: state.result,
    };
    localStorage.setItem("the-kad:order", JSON.stringify(order));
    state.phase = "sent";
  } else if (action === "reset") {
    state.phase = "form";
    state.orderId = null;
  }
  render();
});

app.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if (target.name === "budget") state.budget = Math.max(50, Number(target.value) || 50);
  else if (target.name === "days") state.days = Math.min(14, Math.max(1, Number(target.value) || 1));
  else if (target.name === "people") state.people = Math.min(8, Math.max(1, Number(target.value) || 1));
  else if (target.name === "delivery") state.deliveryKm = target.value === "" ? null : Number(target.value);
  else if (target.name === "gram") {
    state.grams[target.dataset.item!] = Math.max(0, Number(target.value) || 0);
  } else if (target.name === "extra") {
    state.extraExclusion = target.value;
  } else return;

  state.phase = "form";
  solveNow();
  render();
});

app.addEventListener("keydown", (event) => {
  const target = event.target as HTMLInputElement;
  if (event.key === "Enter" && target.name === "extra") {
    state.extraExclusion = target.value;
    solveNow();
    render();
  }
});

render();
