'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { MARKET_MODES, marketItems, solveMarket } from '../lib/domain/market';
import type { MarketInput, MarketItem, MarketMode, MarketPlan } from '../lib/domain/market';
import type { Offer } from '../lib/domain/model';
import type { Order } from '../lib/domain/order';
import { changeOrder, newOrderId, useOrders } from '../lib/storage/use-orders';
import { date, money, number } from './format';
import { TotalsBreakdown } from './totals';

type Pick = { unit: string; quantity: string };
const SAMPLE: Record<string, Pick> = {
  pork_belly: { unit: 'กก.', quantity: '2' },
  chicken_breast: { unit: 'กก.', quantity: '2' },
  egg: { unit: 'ฟอง', quantity: '25' },
  morning_glory: { unit: 'กำ', quantity: '5' },
  cabbage: { unit: 'กก.', quantity: '1.5' },
  pork_loin: { unit: 'กก.', quantity: '1.5' },
  chicken_wing: { unit: 'กก.', quantity: '1.5' },
  garlic: { unit: 'กก.', quantity: '0.5' },
  jasmine_rice: { unit: 'กก.', quantity: '3' },
  cooking_oil: { unit: 'ขวด', quantity: '1' },
};

const CROPS = ['object-[62%_42%]', 'object-[78%_52%]', 'object-[88%_38%]', 'object-[70%_65%]', 'object-[55%_60%]'] as const;

function progress(order: Order) {
  const done = order.lines.filter((line) => line.status !== 'pending').length;
  const out = order.lines.filter((line) => line.status === 'out').length;
  if (order.status === 'accepted') return out > 0 ? `แผงรับแล้ว · ของหมด ${out} รายการ` : 'แผงรับแล้ว';
  if (!done) return 'รอแผงรับ';
  return `กำลังหยิบ ${done}/${order.lines.length}`;
}

function PlanSheet({ sheet, index }: { sheet: MarketPlan['sheets'][number]; index: number }) {
  return (
    <article className="rounded-2xl border border-line bg-white p-3 sm:p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Image src={sheet.lines[0]?.offer.photo || '/market-basket.webp'} alt="ภาพตลาดประกอบ"
          width={64} height={48} unoptimized
          className={`size-14 shrink-0 rounded-xl border border-line object-cover sm:size-16 ${CROPS[index % CROPS.length]}`} />
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-pine wrap-anywhere">{sheet.stall}</h3>
          <p className="mt-0.5 text-sm text-muted wrap-anywhere">{sheet.market} · ภาพตลาดประกอบ</p>
        </div>
        <p className="font-bold text-pine tabular-nums">{money(sheet.goods)}</p>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {sheet.lines.map((line) => (
          <li key={line.offer.id} className="min-w-0 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="font-bold wrap-anywhere">{line.offer.name}</p>
              <p className="text-sm font-semibold tabular-nums">{money(line.cost)}</p>
            </div>
            <p className="mt-0.5 text-sm">
              {number(line.quantity)} {line.unit}
              {line.packages === null
                ? ` · ชั่ง ${number(line.purchasedGrams / 1000)} กก.`
                : ` · ${number(line.packages)} × ${line.offer.soldUnit}`}
            </p>
            <p className="text-sm text-muted wrap-anywhere">
              {money(line.offer.packPrice)} / {line.offer.soldUnit}
              {' · '}<span className="whitespace-nowrap">{date(line.offer.date)} {line.offer.time}</span>
            </p>
            {line.surplusGrams > 0 && <p className="mt-1 text-sm text-tomato">ปัดซื้อ ได้ของเกิน {number(line.surplusGrams / line.offer.unitGrams)} {line.unit}</p>}
          </li>
        ))}
      </ul>
    </article>
  );
}

function ModePicker({ mode, onChange }: { mode: MarketMode; onChange: (mode: MarketMode) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="font-bold">เลือกท่า</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {MARKET_MODES.map((item) => (
          <label key={item.id} className="block min-w-0">
            <input type="radio" name="mode" value={item.id} checked={item.id === mode} onChange={() => onChange(item.id)} className="peer sr-only" />
            <span className="flex min-h-14 flex-col justify-center rounded-xl border border-line px-3 py-2 text-sm font-semibold text-pine hover:bg-canvas peer-checked:border-forest peer-checked:bg-leaf peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
              {item.label}
              <span className="mt-0.5 text-xs font-normal text-muted">{item.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MarketBasket({ accountId, offers, markets }: { accountId: string; offers: Offer[]; markets: string[] }) {
  const [market, setMarket] = useState(markets[0] ?? '');
  const [budget, setBudget] = useState('1200');
  const [mode, setMode] = useState<MarketMode>('cheapest');
  const [picked, setPicked] = useState<Record<string, Pick>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<number>();
  const [error, setError] = useState('');
  const { orders, refresh } = useOrders(accountId);
  const items = useMemo(() => marketItems(offers, market), [offers, market]);
  const input: MarketInput = useMemo(() => ({
    market,
    budget: Math.round((Number(budget) || 0) * 100),
    mode,
    lines: Object.entries(picked).flatMap(([itemId, entry]) => {
      const quantity = Number(entry.quantity);
      return entry.unit && Number.isFinite(quantity) && quantity > 0 ? [{ itemId, unit: entry.unit, quantity }] : [];
    }),
  }), [market, budget, mode, picked]);
  const plan = useMemo(() => solveMarket(offers, input), [offers, input]);
  const otherMode: MarketMode = mode === 'cheapest' ? 'fewest' : 'cheapest';
  const other = useMemo(() => solveMarket(offers, { ...input, mode: otherMode }), [offers, input, otherMode]);
  const rounding = plan.sheets.flatMap((sheet) => sheet.lines.filter((line) => line.surplusGrams > 0));
  const incomplete = Object.values(picked).some((entry) => !(Number(entry.quantity) > 0));
  const budgetValid = Number(budget) > 0;
  const ready = budgetValid && !incomplete && (plan.status === 'ready' || plan.status === 'over-budget');
  const canSend = ready && (!rounding.length || confirmed) && !sending;

  function reset() {
    setConfirmed(false);
    setError('');
    setSent(undefined);
  }

  function update(item: MarketItem, value: Pick | null) {
    reset();
    setPicked((previous) => {
      const next = { ...previous };
      if (value) next[item.id] = value; else delete next[item.id];
      return next;
    });
  }

  async function send() {
    if (!canSend || !ready) return;
    setSending(true);
    setError('');
    try {
      await changeOrder(accountId, 'POST', {
        id: newOrderId(), input, quote: plan.total,
      });
      setSent(plan.total);
      setConfirmed(false);
      await refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'ส่งใบหยิบไม่ได้ กรุณาลองอีกครั้ง');
    } finally { setSending(false); }
  }

  return (
    <>
      <div className="market-hero market-hero--basket mb-4 px-4 py-6 text-white sm:mb-5 sm:px-8 sm:py-10">
        <h1 className="max-w-[22ch] text-3xl leading-tight font-bold sm:text-4xl">ติ๊กของ เลือกแผง<br />ได้ใบหยิบแยกแผง</h1>
        <p className="mt-2 max-w-[36ch] text-base text-leaf">สำหรับร้านอาหารที่ซื้อวัตถุดิบจากตลาด · ประหยัดเวลา และได้ราคาถูกสุด</p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(20rem,0.9fr)_minmax(0,1.25fr)] lg:gap-5">
        <section className="panel" aria-labelledby="basket-form">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="basket-form" className="text-2xl font-bold text-pine">ตั้งตะกร้า</h2>
            <button type="button" className="button-secondary text-sm" onClick={() => {
              reset();
              setBudget('1200');
              setPicked(Object.fromEntries(items
                .filter((item) => SAMPLE[item.id])
                .map((item) => [item.id, SAMPLE[item.id]])));
            }}>ใส่ตัวอย่างร้านข้าวแกง</button>
          </div>
          <div className="mt-4 space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block min-w-0 text-sm font-semibold">ตลาด
                <select className="field mt-1" value={market} onChange={(event) => { reset(); setMarket(event.target.value); }}>
                  {markets.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="block min-w-0 text-sm font-semibold">งบเป็นเพดานเตือน (บาท)
                <input className="field mt-1" type="number" inputMode="decimal" min={1} max={100_000} step={1}
                  value={budget} onChange={(event) => { reset(); setBudget(event.target.value); }} />
              </label>
            </div>
            <ModePicker mode={mode} onChange={(value) => { reset(); setMode(value); }} />
            <fieldset className="min-w-0">
              <legend className="font-bold">เลือกวัตถุดิบและปริมาณ</legend>
              <p className="mt-1 text-sm text-muted">ติ๊กแล้วใส่จำนวนเอง ระบบไม่เดาชนิดหรือปริมาณแทน · {items.length} ชนิด จาก {new Set(offers.filter((offer) => offer.orderable && offer.vendor === market).map((offer) => offer.shop)).size} แผง</p>
              <div className="mt-2 grid max-h-96 gap-2 overflow-y-auto pr-1 lg:max-h-none lg:overflow-visible">
                {items.map((item) => {
                  const value = picked[item.id];
                  const unit = value ? item.units.find((entry) => entry.unit === value.unit) : undefined;
                  return (
                    <div key={item.id} className={`min-w-0 rounded-xl border p-2.5 ${value ? 'border-forest bg-leaf' : 'border-line'}`}>
                      <label className="flex min-h-9 items-center gap-2 font-semibold">
                        <input type="checkbox" className="size-4 shrink-0 accent-forest" checked={Boolean(value)}
                          onChange={(event) => update(item, event.target.checked ? { unit: item.units[0].unit, quantity: '1' } : null)} />
                        <span className="min-w-0 wrap-anywhere">{item.name}</span>
                      </label>
                      {value && (
                        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(4.5rem,auto)] items-end gap-2 ps-6">
                          <label className="block min-w-0 text-sm font-semibold">จำนวน
                            <input className="field mt-1" type="number" inputMode="decimal" min={0.1} max={100_000}
                              step={value.unit === 'กก.' ? 0.1 : 1} value={value.quantity}
                              onChange={(event) => update(item, { ...value, quantity: event.target.value })} />
                          </label>
                          {item.units.length > 1 ? (
                            <label className="block min-w-0 text-sm font-semibold">หน่วย
                              <select className="field mt-1" value={value.unit}
                                onChange={(event) => update(item, { ...value, unit: event.target.value })}>
                                {item.units.map((entry) => <option key={entry.unit}>{entry.unit}</option>)}
                              </select>
                            </label>
                          ) : <p className="pb-2 text-sm font-semibold">{value.unit}</p>}
                          <p className="col-span-2 text-sm text-muted">
                            ถูกสุด {unit ? money(unit.cheapest) : '—'} / {value.unit} · {unit?.stalls ?? 0} แผง
                            {item.units.length > 1 && ` · มีหน่วย ${item.units.map((entry) => entry.unit).join(', ')}`}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <p className="rounded-xl bg-canvas px-3 py-2 text-sm text-muted">ราคาเป็นข้อมูลจำลองสำหรับเดโม · ภาพตลาดเป็นภาพประกอบ ไม่ใช่ใบเสนอราคาจากแผง</p>
          </div>
        </section>

        <div className="min-w-0 space-y-4">
          <section className="panel" aria-labelledby="plan-title">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div>
                <h2 id="plan-title" className="text-2xl font-bold text-pine">ใบหยิบแยกแผง</h2>
                <p className="mt-1 text-sm text-muted" role="status">{MARKET_MODES.find((entry) => entry.id === mode)?.label} · {plan.itemCount} วัตถุดิบ · {plan.stallCount} แผง</p>
              </div>
              {ready && <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${plan.status === 'over-budget' ? 'bg-tomato-soft text-tomato' : 'bg-leaf text-pine'}`}>
                {plan.status === 'over-budget' ? `เกินงบ ${money(plan.budgetGap)}` : 'อยู่ในงบ'}
              </span>}
            </div>

            {!input.lines.length ? (
              <p className="mt-4 rounded-xl bg-canvas px-3 py-3 text-muted">ติ๊กวัตถุดิบและใส่ปริมาณเพื่อดูใบหยิบ · หรือกดใส่ตัวอย่างร้านข้าวแกง</p>
            ) : incomplete ? (
              <p className="mt-4 rounded-xl bg-tomato-soft px-3 py-3 text-tomato">ใส่ปริมาณให้ครบทุกรายการที่ติ๊ก</p>
            ) : !budgetValid ? (
              <p className="mt-4 rounded-xl bg-tomato-soft px-3 py-3 text-tomato">ใส่งบเป็นเพดานเตือนก่อนดูใบหยิบ</p>
            ) : !ready ? (
              <p className="mt-4 rounded-xl bg-tomato-soft px-3 py-3 text-tomato">{plan.warnings[0] ?? 'ยังคำนวณใบหยิบไม่ได้ กรุณาตรวจรายการ'}</p>
            ) : (
              <>
                <div className="mt-4 rounded-2xl bg-canvas p-3 sm:p-4">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-sm text-muted">ยอดรวม · ราคาสินค้า + ค่าบริการ 5%</p>
                      <p className="text-3xl font-bold text-pine tabular-nums">{money(plan.total)}</p>
                    </div>
                    <p className="text-sm text-muted">แวะ {plan.stallCount} แผง · รับที่ตลาด</p>
                  </div>
                  <details className="mt-2 border-t border-line">
                    <summary className="disclosure flex items-center justify-between gap-3">ดูรายละเอียดราคา</summary>
                    <div className="pb-1"><TotalsBreakdown totals={{ goods: plan.goods, service: plan.service, total: plan.total }} /></div>
                  </details>
                </div>

                <div className="mt-3 rounded-xl border border-line px-3 py-2.5">
                  <p className="text-sm">
                    <span className="font-semibold">{MARKET_MODES.find((entry) => entry.id === otherMode)?.label}:</span>{' '}
                    {other.total === plan.total ? 'ยอดเท่ากัน' : other.total > plan.total ? `จ่ายเพิ่ม ${money(other.total - plan.total)}` : `ประหยัด ${money(plan.total - other.total)}`}
                    {' · '}
                    {other.stallCount === plan.stallCount ? 'แวะเท่ากัน' : `แวะ${other.stallCount > plan.stallCount ? 'เพิ่ม' : 'ลด'} ${Math.abs(other.stallCount - plan.stallCount)} แผง`}
                  </p>
                  <button type="button" className="button-secondary mt-2 w-full text-sm" onClick={() => { reset(); setMode(otherMode); }}>
                    สลับไปท่า{MARKET_MODES.find((entry) => entry.id === otherMode)?.label}
                  </button>
                </div>

                {plan.warnings.length > 0 && (
                  <div className="mt-3 rounded-xl bg-tomato-soft px-3 py-2.5 text-sm text-tomato">
                    <p className="font-semibold">{plan.status === 'over-budget' ? 'งบไม่พอ แต่ยังดูใบหยิบได้' : 'ข้อควรตรวจก่อนส่ง'}</p>
                    <ul className="mt-1 list-inside list-disc space-y-1">{plan.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
                  </div>
                )}

                <div className="mt-4 grid gap-3">
                  {plan.sheets.map((sheet, index) => <PlanSheet key={sheet.stall} sheet={sheet} index={index} />)}
                </div>

                <div className="mt-4 rounded-2xl border border-line p-3 sm:p-4">
                  {rounding.length > 0 && (
                    <label className="flex items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-forest" checked={confirmed}
                        onChange={(event) => setConfirmed(event.target.checked)} />
                      <span>ยืนยันการปัดหน่วยซื้อ {rounding.length} รายการ แล้วส่งใบหยิบ</span>
                    </label>
                  )}
                  <button type="button" className="checkout-button mt-3" disabled={!canSend} onClick={send}>
                    {sending ? 'กำลังส่ง…' : `ยืนยันส่งใบหยิบ ${plan.sheets.length} แผง`}
                  </button>
                  {sent !== undefined && <p role="status" className="mt-3 rounded-xl bg-leaf px-3 py-2 text-sm font-semibold text-pine">ส่งใบหยิบแล้ว · {money(sent)} · รอแผงรับออเดอร์</p>}
                  {error && <p role="alert" className="mt-3 text-sm text-tomato">{error}</p>}
                </div>
              </>
            )}
          </section>

          {orders.length > 0 && (
            <section className="panel" aria-labelledby="orders-title">
              <h2 id="orders-title" className="text-xl font-bold text-pine">ใบหยิบที่ส่งแล้ว</h2>
              <ul className="mt-3 divide-y divide-line">
                {orders.slice(0, 10).map((order) => (
                  <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5">
                    <span className="min-w-0 font-semibold wrap-anywhere">{order.shop}</span>
                    <span className="text-sm tabular-nums">{money(order.totals.total)}</span>
                    <span className={`text-sm ${order.status === 'accepted' ? 'text-forest' : 'text-muted'}`}>
                      {progress(order)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
