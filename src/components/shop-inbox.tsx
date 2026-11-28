'use client';

import { useState } from 'react';
import { changeOrder, useOrders } from '../lib/storage/use-orders';
import type { Order, OrderLineStatus } from '../lib/domain/order';
import { dateTime, money, number } from './format';

function Status({ order }: { order: Order }) {
  const resolved = order.lines.filter((line) => line.status !== 'pending').length;
  if (order.status === 'accepted') return <span className="rounded-full bg-leaf px-2.5 py-1 text-sm font-semibold text-pine">หยิบครบแล้ว</span>;
  if (resolved) return <span className="rounded-full bg-leaf px-2.5 py-1 text-sm font-semibold text-pine">กำลังหยิบ {number(resolved)}/{number(order.lines.length)}</span>;
  return <span className="rounded-full bg-canvas px-2.5 py-1 text-sm font-semibold text-muted">รอหยิบ</span>;
}

function LineStatus({ status }: { status: OrderLineStatus }) {
  if (status === 'picked') return <span className="rounded-full bg-leaf px-2.5 py-1 text-sm font-semibold text-pine">หยิบแล้ว</span>;
  if (status === 'out') return <span className="rounded-full bg-tomato-soft px-2.5 py-1 text-sm font-semibold text-tomato">ของหมด</span>;
  return <span className="rounded-full bg-canvas px-2.5 py-1 text-sm font-semibold text-muted">รอหยิบ</span>;
}

export function ShopInbox({ accountId }: { accountId: string }) {
  const { orders, refresh } = useOrders(accountId);
  const [saving, setSaving] = useState<string>();
  const [activeId, setActiveId] = useState<string>();
  const [error, setError] = useState('');
  const active = orders.find((order) => order.id === activeId) ?? orders[0];
  const picked = active?.lines.filter((line) => line.status === 'picked') ?? [];
  const pickedGoods = picked.reduce((sum, line) => sum + line.cost, 0);
  const outCount = active?.lines.filter((line) => line.status === 'out').length ?? 0;

  async function setLine(orderId: string, lineId: string, status: 'picked' | 'out') {
    if (saving) return;
    setSaving(lineId);
    try {
      await changeOrder(accountId, 'PATCH', { lineId, status }, orderId);
      await refresh();
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'อัปเดตรายการไม่ได้ กรุณาลองอีกครั้ง');
    } finally { setSaving(undefined); }
  }

  return (
    <>
      <div className="market-hero mb-4 px-4 py-6 text-white sm:mb-5 sm:px-8 sm:py-8">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">ใบหยิบเข้าแผง</h1>
        <p className="mt-2 max-w-xl text-base text-leaf">เปิดใบหยิบ ดูรายการและปริมาณที่ต้องเตรียม แล้วกดหยิบทีละรายการ</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(17rem,0.75fr)_minmax(0,1.6fr)] lg:gap-5">
        <section className="panel" aria-labelledby="inbox-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="inbox-title" className="text-2xl font-bold text-pine">รายการเข้า</h2><span className="text-sm text-muted">{number(orders.length)} ใบ</span></div>
          {orders.length ? (
            <ul className="mt-4 grid gap-3">
              {orders.map((order) => (
                <li key={order.id}>
                  <button type="button" aria-pressed={active?.id === order.id} onClick={() => { setActiveId(order.id); setError(''); }}
                    className={`block w-full min-w-0 rounded-2xl border p-3 text-left ${active?.id === order.id ? 'border-forest bg-leaf' : 'border-line hover:bg-canvas'}`}>
                    <span className="flex flex-wrap items-center justify-between gap-1"><strong className="wrap-anywhere">{order.shop}</strong><Status order={order} /></span>
                    <span className="mt-1 block break-words text-sm text-muted">{dateTime(order.createdAt)} · #{order.id.slice(0, 8)}</span>
                    <span className="mt-1 block text-sm">{order.lines.length} วัตถุดิบ · {money(order.lines.filter((line) => line.status === 'picked').reduce((sum, line) => sum + line.cost, 0))}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl bg-canvas p-4">
              <p role="status" className="font-bold text-pine">ยังไม่มีใบหยิบ</p>
              <p className="mt-1 text-sm text-muted">ใบหยิบจะปรากฏเมื่อร้านอาหารส่งรายการมาที่แผงของคุณ</p>
            </div>
          )}
        </section>
        {active && (
          <section className="panel" aria-labelledby="prep-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 id="prep-title" className="text-2xl font-bold text-pine">ใบหยิบของแผง</h2><p className="mt-1 text-sm text-muted">{active.shop} · {active.market} · #{active.id.slice(0, 8)}</p></div>
              <Status order={active} />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas p-3 sm:p-4">
              <div>
                <p className="text-sm text-muted">{active.status === 'accepted' ? 'ยอดแผงได้รับ' : 'ยอดที่หยิบแล้ว'}</p>
                <p className="text-2xl font-bold text-pine tabular-nums">{money(pickedGoods)}</p>
                {active.status === 'submitted' && <p className="mt-1 text-sm text-muted">หยิบแล้ว {number(picked.length)}/{number(active.lines.length)} รายการ</p>}
              </div>
              {active.status === 'accepted' && <p role="status" className="text-sm font-semibold text-forest">อัปเดตสถานะให้ผู้ซื้อแล้ว</p>}
              {error && <p role="alert" className="w-full text-sm text-tomato">{error}</p>}
            </div>
            <ul className="mt-4 divide-y divide-line rounded-2xl border border-line px-3 sm:px-4">
              {active.lines.map((line) => (
                <li key={line.id} className="grid min-w-0 gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <p className="font-bold break-words">{line.name}</p>
                  <p className="text-sm font-semibold tabular-nums">{number(line.quantity)} {line.unit}</p>
                  <p className="text-sm text-muted">
                    {line.packages === null ? 'ชั่งตามน้ำหนัก' : `${number(line.packages)} × ${line.soldUnit}`}
                    {line.surplusGrams > 0 ? ` · ได้ของเกิน ${number(line.surplusGrams / line.unitGrams)} ${line.unit}` : ''}
                  </p>
                  <p className="text-sm font-semibold tabular-nums sm:text-right">{money(line.cost)}</p>
                  {line.status === 'pending' && active.status === 'submitted' ? (
                    <div className="flex flex-wrap gap-2 pt-1 sm:col-span-2">
                      <button type="button" className="button-primary text-sm" disabled={Boolean(saving)} onClick={() => setLine(active.id, line.id, 'picked')}>หยิบแล้ว</button>
                      <button type="button" className="button-secondary text-sm" disabled={Boolean(saving)} onClick={() => setLine(active.id, line.id, 'out')}>ของหมด</button>
                    </div>
                  ) : (
                    <p className="pt-1 sm:col-span-2"><LineStatus status={line.status} /></p>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-canvas p-4">
              <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
                <span>ยอดที่หยิบแล้ว</span><span className="tabular-nums">{money(pickedGoods)}</span>
              </div>
              {outCount > 0 && <p className="mt-2 text-sm text-tomato">ตัดรายการของหมด {number(outCount)} รายการออกจากยอดแล้ว</p>}
              <p className="mt-2 text-sm text-muted">แผงได้รับราคาสินค้าฐาน ไม่รวมค่าบริการของผู้ซื้อ</p>
            </div>
            <p className="mt-3 text-sm text-muted">ราคาในเดโมเป็นข้อมูลจำลอง · ภาพตลาดเป็นภาพประกอบ ไม่ใช่ใบเสนอราคาจากแผง</p>
          </section>
        )}
      </div>
      <p className="mt-5 text-sm text-muted">รายการของแผงคุณอัปเดตอัตโนมัติ</p>
    </>
  );
}
