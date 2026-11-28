'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { BUSINESS_MODES, householdOffers, planPurchase } from '../lib/domain/business';
import { CATEGORY_LABELS } from '../lib/domain/model';
import type { BusinessInput, SellerOption } from '../lib/domain/business';
import type { DraftIngredientOption, Fulfillment, Offer } from '../lib/domain/model';
import { changeOrder, newOrderId, useOrders } from '../lib/storage/use-orders';
import { date, money, number } from './format';
import { TotalsBreakdown } from './totals';
import { CustomerIngredientFilter, UnpricedIngredientOptions } from './customer-ingredient-filter';

export function BusinessBasket({ sellers, accountId, offers, drafts }: {
  sellers: SellerOption[]; accountId: string; offers: Offer[]; drafts: DraftIngredientOption[];
}) {
  const ingredients = [...new Map(householdOffers(offers, sellers).filter((offer) => offer.orderable).map((offer) => [offer.id, offer])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'th'));
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [categoryFilter, setCategoryFilter] = useState('all');
  const visibleIngredients = ingredients.filter((item) => categoryFilter === 'all' || item.category === categoryFilter || Object.hasOwn(picked, item.id));
  const visibleDrafts = drafts.filter((item) => categoryFilter === 'all' || (item.category ?? 'uncategorized') === categoryFilter);
  const [plan, setPlan] = useState<{ input: BusinessInput; id: string }>();
  const [mode, setMode] = useState<BusinessInput['mode']>('value');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const { orders, refresh } = useOrders(accountId);
  const result = plan && planPurchase(offers, sellers, plan.input);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const distance = data.get('fulfillment');
    const fulfillment: Fulfillment = distance === 'near' || distance === 'middle' || distance === 'far'
      ? { kind: 'delivery', distance } : { kind: 'pickup' };
    setError('');
    setPlan({ id: newOrderId(), input: {
      budget: Math.round(Number(data.get('budget')) * 100),
      servings: Number(data.get('servings')), mode, fulfillment,
      gramsPerServing: Object.fromEntries(Object.entries(picked).map(([id, grams]) => [id, Number(grams)])),
    } });
  }

  async function send() {
    if (!plan || !result?.groups || sending) return;
    setSending(true);
    setError('');
    try {
      await changeOrder(accountId, 'POST', { ...plan, quote: result.cost, sellerIds: result.groups.map((group) => group.seller.id) });
      setPlan(undefined);
      await refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'ส่งออเดอร์ไม่ได้ กรุณาลองอีกครั้ง');
    } finally { setSending(false); }
  }

  return (
    <>
      <header className="market-hero mb-5 px-4 py-6 text-white sm:px-8 sm:py-8">
        <h1 className="text-3xl font-bold">จัดซื้อวัตถุดิบสำหรับร้านอาหาร</h1>
        <p className="mt-2 text-leaf">ตั้งงบ จำนวนมื้อ และปริมาณต่อมื้อ แล้วเลือกวิธีจัดซัพพลายเออร์</p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <form onSubmit={calculate} onChange={() => { setPlan(undefined); setError(''); }} className="panel">
          <fieldset disabled={sending} className="min-w-0 space-y-4">
            <legend className="mb-4 text-xl font-bold text-pine">ตั้งค่าตะกร้าร้านอาหาร</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">งบจัดซื้อรวม (บาท)
                <input name="budget" className="field mt-1" type="number" min="0.01" max="100000" step="0.01" defaultValue="3000" required />
              </label>
              <label className="text-sm font-semibold">จำนวนมื้อที่จะทำขาย
                <input name="servings" className="field mt-1" type="number" min="1" max="500" defaultValue="20" required />
              </label>
            </div>
            <fieldset className="min-w-0">
              <legend className="font-bold">โหมดจัดตะกร้า</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {BUSINESS_MODES.map(([id, label]) => <label className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-sm has-checked:bg-leaf" key={id}>
                  <input type="radio" name="mode" className="accent-forest" checked={id === mode} onChange={() => setMode(id)} />{label}
                </label>)}
              </div>
              <p className="mt-2 text-sm text-muted">{mode === 'value' ? 'เน้นยอดรวมต่ำ' : mode === 'fewer' ? 'เน้นจำนวนร้านน้อยที่สุดในงบ' : 'กระจายรายการให้หลายร้านที่สุดในงบ'}</p>
            </fieldset>
            <fieldset>
              <legend className="font-bold">วัตถุดิบที่จะใช้และกรัมส่วนที่กินได้ต่อมื้อ</legend>
              <p className="mt-1 text-sm text-muted">ตะกร้าจะใช้เฉพาะวัตถุดิบที่เลือกสำหรับเมนูของร้าน</p>
              <CustomerIngredientFilter value={categoryFilter} onChange={setCategoryFilter}
                includeUncategorized={drafts.some((item) => item.category === null)} />
              <div className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-line px-3">
                {visibleIngredients.map((item) => <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0" key={item.id}>
                  <label className="inline-flex min-h-9 items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-forest" checked={Object.hasOwn(picked, item.id)} onChange={(event) => {
                      setPicked((previous) => {
                        const next = { ...previous };
                        if (event.target.checked) next[item.id] = '100';
                        else delete next[item.id];
                        return next;
                      });
                    }} />{item.name} <span className="text-muted">· {CATEGORY_LABELS[item.category]}</span>
                  </label>
                  {Object.hasOwn(picked, item.id) && <input className="field max-w-24" type="number" min="1" max="5000" value={picked[item.id]} required
                    aria-label={`กรัมต่อมื้อ: ${item.name}`} onChange={(event) => setPicked({ ...picked, [item.id]: event.target.value })} />}
                </div>)}
                {visibleDrafts.length > 0 && <div className="grid gap-2 py-2"><UnpricedIngredientOptions drafts={visibleDrafts} /></div>}
                {visibleIngredients.length === 0 && visibleDrafts.length === 0 && <p className="py-2 text-sm text-muted">ไม่มีวัตถุดิบประเภทนี้</p>}
              </div>
            </fieldset>
            <label className="block text-sm font-semibold">วิธีรับของ
              <select name="fulfillment" className="field mt-1">
                <option value="pickup">รับเอง · ฿0</option>
                <option value="near">ส่งไม่เกิน 3 กม. · ประมาณ ฿30 ต่อร้าน</option>
                <option value="middle">ส่ง 3–7 กม. · ประมาณ ฿50 ต่อร้าน</option>
                <option value="far">ส่งมากกว่า 7 กม. · ประมาณ ฿70 ต่อร้าน</option>
              </select>
            </label>
            <button className="button-primary w-full">คำนวณตะกร้า</button>
          </fieldset>
        </form>
        <section className="panel space-y-4" aria-labelledby="business-result">
          <h2 id="business-result" className="text-xl font-bold text-pine">แผนจัดซื้อ</h2>
          {!result && <p className="text-muted">คำนวณตะกร้าเพื่อดูยอดและรายการแยกตามผู้ขาย</p>}
          {result?.error && <p role="status" className="rounded-xl bg-tomato-soft p-3 text-tomato">{result.error}</p>}
          {result?.groups && <>
            <p className="font-bold">รวม {money(result.cost)} · {number(result.groups.length)} ซัพพลายเออร์</p>
            {result.groups.map((group) => (
              <article className="rounded-xl border border-line p-3" key={group.seller.id}>
                <h3 className="font-bold text-pine">{group.seller.name}</h3>
                <p className="text-sm text-muted">แค็ตตาล็อก {group.seller.catalog}</p>
                <ul className="my-3 divide-y divide-line">
                  {group.lines.map((line) => <li className="py-2 text-sm" key={line.offer.id}>
                    <span className="font-semibold">{line.offer.name}</span> · {number(line.purchasedGrams)} ก.
                    {line.packs !== null && ` · ${line.packs} แพ็ก`}
                    {line.offer.sellerListed
                      ? <span className="ml-2">ราคาจากผู้ขาย · {date(line.offer.date)}</span>
                      : line.offer.mock
                      ? <span className="ml-2">ราคาจำลอง · {date(line.offer.date)}{line.offer.vendor && ` · ${line.offer.vendor}`}</span>
                      : <a href={line.offer.source} target="_blank" rel="noreferrer" className="ml-2 text-forest underline">{date(line.offer.date)} · แหล่งราคา</a>}
                  </li>)}
                </ul>
                <TotalsBreakdown totals={group.totals} buyerLabel="ยอดจัดซื้อ" />
              </article>
            ))}
            <p className="text-sm text-muted">ระบบส่งออเดอร์แยกให้แต่ละผู้ขายเมื่อยืนยัน</p>
            <button className="checkout-button" disabled={sending} onClick={send}>{sending ? 'กำลังส่ง…' : 'ยืนยันส่งออเดอร์ตามแผน'}</button>
          </>}
          {error && <p role="alert" className="text-tomato">{error}</p>}
        </section>
      </div>
      {orders.length > 0 && <section className="panel mt-4">
        <h2 className="mb-2 text-xl font-bold text-pine">ออเดอร์ของร้านคุณ</h2>
        <ul className="divide-y divide-line">{orders.map((order) => <li key={order.id} className="flex flex-wrap justify-between gap-2 py-2">
          <span>{order.shop} · {money(order.totals.total)}</span><span className="text-sm text-muted">{order.status === 'accepted' ? 'ผู้ขายรับออเดอร์แล้ว' : 'รอผู้ขายรับออเดอร์'}</span>
        </li>)}</ul>
      </section>}
    </>
  );
}
