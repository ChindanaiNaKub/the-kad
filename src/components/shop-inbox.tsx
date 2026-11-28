'use client';

import { useState } from 'react';
import { acceptOrder } from '../lib/storage/orders';
import { useOrders } from '../lib/storage/use-orders';
import type { Order } from '../lib/storage/orders';
import { dateTime, fulfillmentLabel, money, number } from './format';
import { TotalsBreakdown } from './totals';

function Status({ order }: { order: Order }) {
  return <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${order.status === 'accepted' ? 'bg-leaf text-pine' : 'bg-amber-50 text-amber-950'}`}>
    {order.status === 'accepted' ? 'รับออเดอร์แล้ว' : 'รอรับออเดอร์'}
  </span>;
}

export function ShopInbox() {
  const orders = useOrders();
  const [activeId, setActiveId] = useState<string>();
  const [error, setError] = useState('');
  const active = orders.find((order) => order.id === activeId) ?? orders[0];

  function accept(id: string) {
    try {
      acceptOrder(id);
      setError('');
    } catch {
      setError('รับออเดอร์ไม่ได้ กรุณาตรวจพื้นที่จัดเก็บในเบราว์เซอร์แล้วลองอีกครั้ง');
    }
  }

  return (
    <>
      <div className="mb-6 rounded-3xl bg-forest px-5 py-6 text-white sm:px-8 sm:py-8">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">จัดออเดอร์ร้าน</h1>
        <p className="mt-2 max-w-2xl text-base text-green-50 sm:text-lg">เปิดใบเตรียมของเพื่อดูปริมาณ จำนวนแพ็ก และยอดร้านได้รับก่อนกดรับ</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,0.7fr)_minmax(0,1.5fr)]">
        <section className="panel" aria-labelledby="inbox-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="inbox-title" className="text-2xl font-bold">ออเดอร์เข้า</h2><span className="text-sm text-muted">{number(orders.length)} ออเดอร์</span></div>
          {orders.length ? (
            <ul className="mt-4 grid gap-3">
              {orders.map((order) => (
                <li key={order.id}>
                  <button type="button" aria-pressed={active?.id === order.id} onClick={() => { setActiveId(order.id); setError(''); }}
                    className={`block w-full min-w-0 rounded-2xl border p-3 text-left ${active?.id === order.id ? 'border-forest bg-canvas' : 'border-line hover:bg-canvas'}`}>
                    <span className="flex flex-wrap items-center justify-between gap-1"><strong>{order.shop}</strong><Status order={order} /></span>
                    <span className="mt-1 block break-words text-sm text-muted">{dateTime(order.createdAt)} · #{order.id.slice(0, 8)}</span>
                    <span className="mt-1 block text-sm">{order.lines.length} วัตถุดิบ · {money(order.totals.goods)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p role="status" className="mt-4 rounded-2xl bg-canvas p-4 text-muted">ยังไม่มีออเดอร์ ยืนยันส่งจากหน้าครัวเรือนในเบราว์เซอร์นี้เพื่อเริ่มเดโม</p>}
        </section>
        {active && (
          <section className="panel" aria-labelledby="prep-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 id="prep-title" className="text-2xl font-bold">ใบเตรียมของ</h2><p className="mt-1 text-sm text-muted">{active.shop} · {fulfillmentLabel(active.fulfillment)} · #{active.id.slice(0, 8)}</p></div>
              <Status order={active} />
            </div>
            <ul className="mt-4 divide-y divide-line rounded-2xl border border-line px-3 sm:px-4">
              {active.lines.map((line) => (
                <li key={line.id} className="grid min-w-0 gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <p className="font-bold break-words">{line.name}</p>
                  <p className="text-sm font-semibold tabular-nums">{number(line.grams)} ก. · {line.packs === null ? 'ขายตามน้ำหนัก' : `${number(line.packs)} แพ็ก`}</p>
                  <p className="text-sm text-muted">{line.packs === null ? 'ชั่งตามน้ำหนักที่ระบุ' : 'หยิบแพ็กเต็มตามจำนวน'}{line.packCount > 1 ? ` · ${line.packCount} ชิ้น/แพ็ก` : ''}{line.surplus > 0 ? ` · ครัวเรือนได้ส่วนเกิน ${number(line.surplus)} ก.` : ''}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-leaf p-4"><p className="text-sm text-pine">ยอดร้านได้รับ</p><p className="mt-1 text-2xl font-bold tabular-nums">{money(active.totals.goods)}</p><p className="mt-1 text-sm text-pine">ราคาสินค้าฐาน</p></div>
              <div className="rounded-2xl bg-canvas p-4"><p className="text-sm font-semibold">เป้าหมายการทดลองร้าน</p><p className="mt-1 text-sm text-muted">วัดเวลาจากเปิดใบเตรียมของถึงจัดของครบ ส่วนเกินจากแพ็กส่งให้ครัวเรือน</p></div>
            </div>
            <div className="mt-5 rounded-2xl bg-canvas p-4"><TotalsBreakdown totals={active.totals} shop /></div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {active.status === 'submitted' && <button type="button" className="button-primary w-full sm:w-auto" onClick={() => accept(active.id)}>รับออเดอร์</button>}
              {active.status === 'accepted' && <p role="status" className="text-sm font-semibold text-forest">แจ้งสถานะให้หน้าครัวเรือนแล้ว</p>}
              {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
            </div>
          </section>
        )}
      </div>
      <p className="mt-5 text-sm text-muted">หน้าร้านจำลองสำหรับเดโม ข้อมูลออเดอร์ซิงก์ได้ในสองแท็บของเบราว์เซอร์เดียวกัน</p>
    </>
  );
}
