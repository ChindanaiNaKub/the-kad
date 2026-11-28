'use client';

import Link from 'next/link';
import { useState } from 'react';
import { acceptOrder } from '../lib/storage/orders';
import { useOrders } from '../lib/storage/use-orders';
import type { Order } from '../lib/storage/orders';
import { dateTime, fulfillmentLabel, money, number } from './format';
import { TotalsBreakdown } from './totals';

function Status({ order }: { order: Order }) {
  return <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${order.status === 'accepted' ? 'bg-leaf text-pine' : 'bg-tomato-soft text-tomato'}`}>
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
      <div className="market-hero mb-4 px-4 py-6 text-white sm:mb-5 sm:px-8 sm:py-8">
        <h1 className="text-3xl leading-tight font-bold sm:text-4xl">จัดออเดอร์ร้าน</h1>
        <p className="mt-2 max-w-xl text-base text-leaf">ดูออเดอร์เข้า เปิดใบเตรียมของ แล้วกดรับออเดอร์</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(17rem,0.75fr)_minmax(0,1.6fr)] lg:gap-5">
        <section className="panel" aria-labelledby="inbox-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="inbox-title" className="text-2xl font-bold text-pine">ออเดอร์เข้า</h2><span className="text-sm text-muted">{number(orders.length)} ออเดอร์</span></div>
          {orders.length ? (
            <ul className="mt-4 grid gap-3">
              {orders.map((order) => (
                <li key={order.id}>
                  <button type="button" aria-pressed={active?.id === order.id} onClick={() => { setActiveId(order.id); setError(''); }}
                    className={`block w-full min-w-0 rounded-2xl border p-3 text-left ${active?.id === order.id ? 'border-forest bg-leaf' : 'border-line hover:bg-canvas'}`}>
                    <span className="flex flex-wrap items-center justify-between gap-1"><strong>{order.shop}</strong><Status order={order} /></span>
                    <span className="mt-1 block break-words text-sm text-muted">{dateTime(order.createdAt)} · #{order.id.slice(0, 8)}</span>
                    <span className="mt-1 block text-sm">{order.lines.length} วัตถุดิบ · {money(order.totals.goods)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl bg-canvas p-4">
              <p role="status" className="font-bold text-pine">ยังไม่มีออเดอร์</p>
              <p className="mt-1 text-sm text-muted">ส่งออเดอร์จากหน้าครัวเรือนในเบราว์เซอร์นี้เพื่อเริ่มเดโม</p>
              <Link href="/" className="button-secondary mt-3 text-sm">ไปหน้าจัดตะกร้า</Link>
            </div>
          )}
        </section>
        {active && (
          <section className="panel" aria-labelledby="prep-title">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 id="prep-title" className="text-2xl font-bold text-pine">ใบเตรียมของ</h2><p className="mt-1 text-sm text-muted">{active.shop} · {fulfillmentLabel(active.fulfillment)} · #{active.id.slice(0, 8)}</p></div>
              <Status order={active} />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas p-3 sm:p-4">
              <div><p className="text-sm text-muted">ยอดร้านได้รับ</p><p className="text-2xl font-bold text-pine tabular-nums">{money(active.totals.goods)}</p></div>
              {active.status === 'submitted' && <button type="button" className="button-primary w-full sm:w-auto" onClick={() => accept(active.id)}>รับออเดอร์</button>}
              {active.status === 'accepted' && <p role="status" className="text-sm font-semibold text-forest">แจ้งสถานะให้หน้าครัวเรือนแล้ว</p>}
              {error && <p role="alert" className="w-full text-sm text-tomato">{error}</p>}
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
            <div className="mt-4 rounded-xl bg-canvas p-4"><TotalsBreakdown totals={active.totals} shop /></div>
            <details className="mt-3 border-t border-line">
              <summary className="disclosure flex items-center justify-between gap-2">เป้าหมายการทดลองร้าน</summary>
              <p className="text-sm text-muted">วัดเวลาจากเปิดใบเตรียมของถึงจัดของครบ ส่วนเกินจากแพ็กส่งให้ครัวเรือน</p>
            </details>
          </section>
        )}
      </div>
      <p className="mt-5 text-sm text-muted">หน้าร้านจำลองสำหรับเดโม ข้อมูลออเดอร์ซิงก์ได้ในสองแท็บของเบราว์เซอร์เดียวกัน</p>
    </>
  );
}
