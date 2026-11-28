'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { CATEGORY_LABELS, DEFAULT_INPUT, EXCLUSIONS, MODES } from '../lib/domain/model';
import type { Basket, DraftIngredientOption, Exclusion, Fulfillment, Mode, Offer, Plan, PlanInput } from '../lib/domain/model';
import { lineTotals } from '../lib/domain/pricing';
import { lineReason, solve } from '../lib/domain/solver';
import { changeOrder, newOrderId, useOrders } from '../lib/storage/use-orders';
import { householdOffers, sellerHasIngredients, sellerOfferGroup } from '../lib/domain/business';
import type { SellerOption } from '../lib/domain/business';
import { date, fulfillmentLabel, money, number } from './format';
import { TotalsBreakdown } from './totals';
import { CustomerIngredientFilter, UnpricedIngredientOptions } from './customer-ingredient-filter';

const numericInputs = [
  ['budget', 'งบรวม (บาท)', 0.01, 100_000, 0.01],
  ['days', 'จำนวนวัน', 1, 30, 1],
  ['people', 'จำนวนคน', 1, 20, 1],
] as const;

function PriceSource({ offer }: { offer: Offer }) {
  if (offer.sellerListed) return <span>ราคาจากผู้ขาย · {date(offer.date)}</span>;
  if (offer.mock) return <span>ราคาจำลอง · {date(offer.date)}{offer.vendor && ` · ${offer.vendor}`}</span>;
  return <a className="inline-flex min-h-6 max-w-full items-center text-forest underline underline-offset-2"
    href={offer.source} target="_blank" rel="noreferrer">{date(offer.date)} · แหล่งราคา</a>;
}

function NutritionMeter({ label, unit, value, min, max }: { label: string; unit: string; value: number; min: number; max: number }) {
  const meterMax = Math.max(max * 1.15, value);
  const difference = value < min ? `ต่ำกว่าเป้า ${number(min - value)} ${unit}` : value > max ? `สูงกว่าเป้า ${number(value - max)} ${unit}` : 'อยู่ในช่วงเป้า';
  return (
    <div className="min-w-0 rounded-2xl bg-canvas p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-sm font-semibold">{label}</p>
        <p className="font-bold tabular-nums">{number(value)} <span className="text-sm font-normal">{unit}</span></p>
      </div>
      <meter className="my-2" min={0} max={meterMax} low={min} high={max} optimum={(min + max) / 2} value={value}
        aria-label={label} aria-valuetext={`${number(value)} ${unit}, ${difference}`}>{value}</meter>
      <p className="text-sm text-muted">เป้า {number(min)}–{number(max)} {unit} · {difference}</p>
    </div>
  );
}

function IngredientLines({ basket, mode, market }: { basket: Basket; mode: Mode; market: Map<string, Offer> }) {
  const displayed = lineTotals(basket.lines, basket.totals);
  return (
    <ul className="divide-y divide-line">
      {basket.lines.map((line, index) => {
        const benchmark = market.get(line.offer.id);
        return (
          <li key={line.offer.id}>
            <details className="group">
              <summary className="disclosure flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold text-ink">{line.offer.name}</span>
                  <span className="mt-0.5 block font-medium text-muted">{number(line.purchasedGrams)} ก. · {line.packs === null ? 'ขายตามน้ำหนัก' : `${number(line.packs)} แพ็ก`}</span>
                </span>
                <span className="shrink-0 text-base font-bold text-pine tabular-nums">{money(displayed[index])}</span>
              </summary>
              <div className="mb-3 rounded-xl bg-canvas px-3 py-2 text-sm text-muted">
                <p>ส่วนที่กินได้ตามแผน {number(line.edibleGrams)} ก. · {lineReason(line, mode)}</p>
                {line.surplusGrams > 0 && <p className="mt-1">ส่วนเกิน {number(line.surplusGrams)} ก. · ต้นทุนส่วนเกินประมาณ {money(Math.round(line.surplusCost * 1.05))}</p>}
                <p className="mt-1">{money(Math.round(line.offer.unitPrice * 1.05))} / 100 ก. ส่วนที่กินได้ · <PriceSource offer={line.offer} /></p>
                {benchmark && <p>ตลาดอ้างอิง {money(benchmark.unitPrice)} / 100 ก. · <PriceSource offer={benchmark} /></p>}
              </div>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function Results({ result, input, selectedShop, onSelect, onReview, market, shopLabel }: {
  result: Plan; input: PlanInput; selectedShop?: string; onSelect: (shop: string) => void; onReview: (basket: Basket) => void;
  market: Map<string, Offer>;
  shopLabel: (shop: string) => string;
}) {
  const basket = result.comparisons.find((row) => row.shop === selectedShop)?.basket ?? result.basket;
  const onBudget = basket && basket.totals.total <= input.budget;
  const canSubmit = basket && onBudget && !basket.violations.length && (input.mode !== 'target' || basket.inTarget);
  const status = basket && !basket.violations.length
    ? !onBudget ? 'งบไม่พอสำหรับร้านนี้' : basket.inTarget ? 'อยู่ในงบและผ่านเป้าโภชนาการ' : 'อยู่ในงบ แต่โภชนาการอยู่นอกช่วงเป้า'
    : result.message;
  const statusTone = basket?.inTarget && canSubmit ? 'bg-leaf text-pine'
    : result.status === 'over-budget' || (basket && !onBudget) ? 'bg-tomato-soft text-tomato' : 'bg-canvas text-ink';
  const referenceTotal = result.comparisons.find((row) => row.basket)?.basket?.totals.total;

  return (
    <section className="panel" aria-labelledby="results-title">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 id="results-title" className="text-2xl font-bold text-pine">ตะกร้าของคุณ</h2>
          <p className="mt-1 text-sm text-muted">{MODES.find((mode) => mode.id === input.mode)?.label} · {number(input.days)} วัน · {number(input.people)} คน</p>
        </div>
        {basket && <span className="min-w-0 rounded-full bg-leaf px-3 py-1.5 text-sm font-semibold text-pine wrap-anywhere">{shopLabel(basket.shop)}</span>}
      </div>
      <div role="status" className={`mt-4 rounded-xl px-3 py-2.5 text-sm ${statusTone}`}>
        <p className="font-semibold">{status}</p>
        {result.extraForTarget !== undefined && <p className="mt-1">เพิ่มงบประมาณ {money(result.extraForTarget)} เพื่อเข้าช่วงเป้าตามตะกร้าที่ระบบพบ</p>}
        {basket?.violations.map((violation) => <p className="mt-1" key={violation}>{violation}</p>)}
      </div>
      {basket && (
        <div className="mt-4 rounded-2xl border border-line bg-canvas p-3 sm:p-4">
          <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <p className="text-sm text-muted">ยอดรวม · {fulfillmentLabel(input.fulfillment)}</p>
              <p className="text-2xl font-bold text-pine tabular-nums">{money(basket.totals.total)}</p>
            </div>
            <button type="button" disabled={!canSubmit} className="checkout-button" onClick={() => onReview(basket)}>ตรวจและส่งออเดอร์</button>
          </div>
          <details className="mt-2 border-t border-line">
            <summary className="disclosure flex items-center justify-between gap-3">ดูรายละเอียดราคา</summary>
            <div className="pb-1"><TotalsBreakdown totals={basket.totals} /></div>
          </details>
        </div>
      )}
      {result.comparisons.length > 0 && (
        <div className="mt-5">
          <h3 className="text-lg font-bold text-pine">เทียบร้าน</h3>
          <p className="mt-1 mb-3 text-sm text-muted">เทียบตะกร้าเดียวกันจากราคาออนไลน์ ยังไม่ได้ยืนยันสต็อกสาขาเชียงใหม่</p>
          <ul className="grid gap-2 sm:grid-cols-2" aria-label="ราคาเปรียบเทียบแต่ละร้าน">
            {result.comparisons.map((row) => (
              <li key={row.shop} className={`min-w-0 rounded-xl border px-3 py-2.5 ${basket?.shop === row.shop ? 'border-forest bg-leaf' : 'border-line'}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <h4 className="font-bold wrap-anywhere">{shopLabel(row.shop)}</h4>
                  {row.basket && <p className="font-bold text-pine tabular-nums">{money(row.basket.totals.total)}</p>}
                </div>
                {row.basket && referenceTotal !== undefined ? (
                  <>
                    <p className="mt-0.5 text-sm text-muted">{basket?.shop === row.shop ? 'กำลังดู · ' : ''}{row.basket.totals.total === referenceTotal ? 'ยอดต่ำสุด' : `สูงกว่า ${money(row.basket.totals.total - referenceTotal)}`}</p>
                    {basket?.shop !== row.shop && <button type="button" className="button-secondary mt-2 w-full text-sm" onClick={() => onSelect(row.shop)}>ดูตะกร้าร้านนี้</button>}
                  </>
                ) : <p className="mt-0.5 text-sm text-muted">ของไม่ครบ · {row.missing.join(', ')}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {basket && (
        <>
          <div className="mt-5">
            <h3 className="mb-2 text-lg font-bold text-pine">โภชนาการ</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <NutritionMeter label="พลังงาน" unit="kcal" value={basket.energy} min={result.targets.energyMin} max={result.targets.energyMax} />
              <NutritionMeter label="โปรตีน" unit="ก." value={basket.protein} min={result.targets.proteinMin} max={result.targets.proteinMax} />
            </div>
          </div>
          <div className="mt-5">
            <h3 className="text-lg font-bold text-pine">วัตถุดิบ · {number(basket.lines.length)} ชนิด</h3>
            <p className="mt-1 mb-1 text-sm text-muted">ราคารวมค่าบริการ 5% แล้ว เปิดแต่ละรายการเพื่อดูส่วนเกินและแหล่งราคา</p>
            <IngredientLines basket={basket} mode={input.mode} market={market} />
          </div>
        </>
      )}
    </section>
  );
}

export function Household({ sellers, accountId, offers, drafts }: {
  sellers: SellerOption[]; accountId: string; offers: Offer[]; drafts: DraftIngredientOption[];
}) {
  const market = new Map(offers.filter((row) => !row.orderable).map((row) => [row.id, row]));
  const shopLabel = (shop: string) => sellers.find((seller) => seller.offerGroup === shop)?.name ?? shop;
  const ingredients = [...new Map(householdOffers(offers, sellers).filter((row) => row.orderable).map((row) => [row.id, row])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'th'));
  const [fields, setFields] = useState({ budget: '700', days: '7', people: '2' });
  const [mode, setMode] = useState<Mode>('budget');
  const [exclusions, setExclusions] = useState<Exclusion[]>(DEFAULT_INPUT.exclusions);
  const [omitted, setOmitted] = useState<string[]>([]);
  const [manual, setManual] = useState<Record<string, string>>({});
  const [categoryFilter, setCategoryFilter] = useState('all');
  const visibleIngredients = ingredients.filter((item) => categoryFilter === 'all' || item.category === categoryFilter || Object.hasOwn(manual, item.id));
  const visibleDrafts = drafts.filter((item) => categoryFilter === 'all' || (item.category ?? 'uncategorized') === categoryFilter);
  const [fulfillment, setFulfillment] = useState<Fulfillment>(DEFAULT_INPUT.fulfillment);
  const [calculation, setCalculation] = useState(() => ({ input: DEFAULT_INPUT, result: solve(householdOffers(offers, sellers), DEFAULT_INPUT) }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selectedShop, setSelectedShop] = useState<string>();
  const [pending, setPending] = useState<{ basket: Basket; id: string }>();
  const [sent, setSent] = useState<string>();
  const [sellerId, setSellerId] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const { orders, refresh } = useOrders(accountId);
  const latest = orders.find((order) => sent && order.id.endsWith(':' + sent + ':0')) ?? orders[0];
  const matchingSellers = pending ? sellers.filter((seller) => sellerOfferGroup(seller) === pending.basket.shop
    && sellerHasIngredients(seller, pending.basket.lines.map((line) => line.offer.id))) : [];

  useEffect(() => {
    if (pending && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [pending]);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: PlanInput = {
      budget: Math.round(Number(fields.budget) * 100), days: Number(fields.days), people: Number(fields.people),
      mode, fulfillment, exclusions, omittedIds: omitted,
      manual: Object.fromEntries(Object.entries(manual).map(([id, grams]) => [id, Number(grams)])),
    };
    setBusy(true);
    window.setTimeout(() => {
      setCalculation({ input, result: solve(householdOffers(offers, sellers), input) });
      setSelectedShop(undefined);
      setDirty(false);
      setBusy(false);
      window.requestAnimationFrame(() => results.current?.focus());
    }, 0);
  }

  function review(basket: Basket) {
    setError('');
    setSellerId(sellers.find((seller) => sellerOfferGroup(seller) === basket.shop
      && sellerHasIngredients(seller, basket.lines.map((line) => line.offer.id)))?.id ?? '');
    setPending({ basket, id: newOrderId() });
  }

  async function confirm() {
    if (!pending || !sellerId || sending) return;
    setSending(true);
    setError('');
    try {
      await changeOrder(accountId, 'POST', { id: pending.id, sellerId, input: calculation.input, quote: pending.basket.totals.total });
      setSent(pending.id);
      dialog.current?.close();
      await refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'ส่งออเดอร์ไม่ได้ กรุณาลองอีกครั้ง');
    } finally { setSending(false); }
  }

  return (
    <>
      <div className="market-hero market-hero--basket mb-4 px-4 py-6 text-white sm:mb-5 sm:px-8 sm:py-10">
        <h1 className="max-w-[20ch] text-3xl leading-tight font-bold sm:text-4xl">จัดตะกร้าของสด<br />ตามงบของคุณ</h1>
        <p className="mt-2 max-w-[34ch] text-base text-leaf">เทียบราคาวัตถุดิบ แล้วเลือกรับเองหรือจัดส่ง</p>
      </div>
      {latest && (
        <p role="status" className="mb-5 rounded-2xl border border-line bg-leaf px-4 py-3 text-pine">
          <strong>{latest.status === 'accepted' ? 'ร้านรับออเดอร์แล้ว' : 'ส่งออเดอร์แล้ว · รอร้านรับ'}</strong> · {latest.shop} · {money(latest.totals.total)}
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,0.82fr)_minmax(0,1.3fr)] lg:gap-5">
        <section className="panel" aria-labelledby="form-title">
          <h2 id="form-title" className="text-2xl font-bold text-pine">ตั้งค่าตะกร้า</h2>
          <form onSubmit={calculate} onChange={() => setDirty(true)}>
            <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
              <legend className="sr-only">ตั้งค่าตะกร้า</legend>
              <div className="grid grid-cols-2 gap-2 min-[24rem]:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {numericInputs.map(([key, label, min, max, step]) => (
                  <label key={key} className={`block min-w-0 text-sm font-semibold ${key === 'budget' ? 'col-span-2 min-[24rem]:col-span-1 lg:col-span-2 xl:col-span-1' : ''}`}>
                    {label}<input className="field mt-1" type="number" inputMode={key === 'budget' ? 'decimal' : 'numeric'} min={min} max={max} step={step} required
                      value={fields[key]} onChange={(event) => setFields({ ...fields, [key]: event.target.value })} />
                  </label>
                ))}
              </div>
              <fieldset className="min-w-0">
                <legend className="font-bold">โหมดจัดตะกร้า</legend>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {MODES.map((item) => (
                    <label key={item.id} className="block min-w-0">
                      <input type="radio" name="mode" value={item.id} checked={item.id === mode} onChange={() => setMode(item.id)} className="peer sr-only" />
                      <span className="inline-flex min-h-11 items-center rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-pine hover:bg-canvas peer-checked:border-forest peer-checked:bg-leaf peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">{item.label}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-sm text-muted">{MODES.find((item) => item.id === mode)?.description}</p>
              </fieldset>
              <fieldset className="min-w-0 rounded-xl bg-canvas px-3 pb-3">
                <legend className="px-1 font-bold">อาหารที่แพ้หรือไม่รับตามศาสนา</legend>
                {([
                  ['อาหารที่แพ้หรือทานไม่ได้', EXCLUSIONS.filter((item) => item.id !== 'pork' && item.id !== 'beef')],
                  ['ข้อจำกัดตามศาสนา', EXCLUSIONS.filter((item) => item.id === 'pork' || item.id === 'beef')],
                ] as const).map(([label, options]) => (
                  <fieldset key={label} className="mt-3 min-w-0">
                    <legend className="text-sm font-semibold">{label}</legend>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {options.map((item) => (
                        <label key={item.id} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-2.5 text-sm has-checked:border-forest has-checked:bg-leaf">
                          <input type="checkbox" checked={exclusions.includes(item.id)} className="size-4 shrink-0 accent-forest" onChange={() => setExclusions((old) => old.includes(item.id) ? old.filter((id) => id !== item.id) : [...old, item.id])} />
                          {item.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <details className="mt-2 rounded-xl border border-line px-3">
                  <summary className="disclosure flex items-center justify-between gap-2">ตัดวัตถุดิบเพิ่มเติม{omitted.length ? ` (${omitted.length})` : ''}</summary>
                  <div className="mb-2 grid max-h-60 grid-cols-1 gap-x-2 overflow-y-auto sm:grid-cols-2">
                    {ingredients.map((item) => (
                      <label key={item.id} className="flex min-h-10 items-center gap-2 text-sm">
                        <input type="checkbox" className="size-4 shrink-0 accent-forest" checked={omitted.includes(item.id)} onChange={() => setOmitted((old) => old.includes(item.id) ? old.filter((id) => id !== item.id) : [...old, item.id])} />{item.name}
                      </label>
                    ))}
                  </div>
                </details>
                <p className="mt-2 text-sm text-muted">ระบบกรองจากข้อมูลในแค็ตตาล็อก กรุณาตรวจส่วนผสม การปนเปื้อนข้าม และการรับรองทางศาสนากับผู้ขาย</p>
              </fieldset>
              {mode === 'manual' && (
                <fieldset className="min-w-0 space-y-2">
                  <legend className="font-bold">เลือกวัตถุดิบและกรัมส่วนที่กินได้</legend>
                  <CustomerIngredientFilter value={categoryFilter} onChange={setCategoryFilter}
                    includeUncategorized={drafts.some((item) => item.category === null)} />
                  <div className="mt-2 grid max-h-72 gap-2 overflow-y-auto pr-1">
                    {visibleIngredients.map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-2">
                        <label className="flex min-h-10 min-w-0 items-center gap-2 text-sm"><input className="size-4 shrink-0 accent-forest" type="checkbox" checked={item.id in manual}
                          onChange={(event) => {
                            if (event.target.checked) setManual({ ...manual, [item.id]: '100' });
                            else setManual(Object.fromEntries(Object.entries(manual).filter(([id]) => id !== item.id)));
                          }} />{item.name} <span className="text-muted">· {CATEGORY_LABELS[item.category]}</span></label>
                        {item.id in manual && <input className="field w-24" type="number" inputMode="numeric" min={1} max={300_000} required value={manual[item.id]} aria-label={`กรัม ${item.name}`}
                          onChange={(event) => setManual({ ...manual, [item.id]: event.target.value })} />}
                      </div>
                    ))}
                    <UnpricedIngredientOptions drafts={visibleDrafts} />
                    {visibleIngredients.length === 0 && visibleDrafts.length === 0 && <p className="text-sm text-muted">ไม่มีวัตถุดิบประเภทนี้</p>}
                  </div>
                </fieldset>
              )}
              <label className="block text-sm font-semibold">
                วิธีรับของ
                <select className="field mt-1" value={fulfillment.kind === 'pickup' ? 'pickup' : fulfillment.distance} onChange={(event) => {
                  const value = event.target.value;
                  if (value === 'pickup') setFulfillment({ kind: 'pickup' });
                  else if (value === 'near' || value === 'middle' || value === 'far') setFulfillment({ kind: 'delivery', distance: value });
                }}>
                  <option value="pickup">รับเอง · ฿0</option>
                  <option value="near">ส่งไม่เกิน 3 กม. · ประมาณ ฿30</option>
                  <option value="middle">ส่งมากกว่า 3 ถึง 7 กม. · ประมาณ ฿50</option>
                  <option value="far">ส่งมากกว่า 7 กม. · ประมาณ ฿70</option>
                </select>
              </label>
              {fulfillment.kind === 'delivery' && <p className="text-sm text-muted">ประมาณการจาก Grab Express สำหรับเดโม</p>}
              <button type="submit" className="button-primary w-full">{busy ? 'กำลังคำนวณ…' : 'คำนวณตะกร้า'}</button>
            </fieldset>
          </form>
        </section>
        <div ref={results} tabIndex={-1} className="min-w-0 rounded-3xl">
          {dirty || busy ? (
            <section className="panel" aria-live="polite"><h2 className="text-2xl font-bold text-pine">ตะกร้าของคุณ</h2><p className="mt-2 text-muted">{busy ? 'กำลังเทียบราคาและจัดตะกร้า…' : 'กดคำนวณตะกร้าเพื่อดูผลตามตัวเลือกใหม่'}</p></section>
          ) : <Results result={calculation.result} input={calculation.input} selectedShop={selectedShop} onSelect={setSelectedShop} onReview={review} market={market} shopLabel={shopLabel} />}
        </div>
      </div>
      <dialog ref={dialog} className="plain-dialog" aria-labelledby="confirm-title" onClose={() => setPending(undefined)}>
        <h2 id="confirm-title" className="text-2xl font-bold">ยืนยันส่งออเดอร์</h2>
        {pending && (
          <>
            <p className="mt-2 mb-4 text-muted wrap-anywhere">{shopLabel(pending.basket.shop)} · {fulfillmentLabel(calculation.input.fulfillment)} · {pending.basket.lines.length} วัตถุดิบ</p>
            <TotalsBreakdown totals={pending.basket.totals} />
            <label className="mt-4 block text-sm font-semibold">ผู้ขายวัตถุดิบ
              <select className="field mt-1" value={sellerId} onChange={(event) => setSellerId(event.target.value)} disabled={sending || !matchingSellers.length}>
                {!matchingSellers.length && <option value="">ยังไม่มีผู้ขายที่ใช้แค็ตตาล็อกนี้</option>}
                {matchingSellers.map((seller) => <option key={seller.id} value={seller.id}>{seller.name}</option>)}
              </select>
            </label>
            <p className="mt-4 text-sm text-muted">ออเดอร์จะส่งให้บัญชีผู้ขายที่เลือก ระบบกรองจากข้อมูลในแค็ตตาล็อก กรุณาตรวจส่วนผสม การปนเปื้อนข้าม และการรับรองทางศาสนากับผู้ขาย</p>
            {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" className="button-secondary" onClick={() => dialog.current?.close()}>กลับไปดูตะกร้า</button>
              <button type="button" className="checkout-button sm:w-auto" disabled={!sellerId || sending} onClick={confirm}>{sending ? 'กำลังส่ง…' : 'ยืนยันส่งออเดอร์'}</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
