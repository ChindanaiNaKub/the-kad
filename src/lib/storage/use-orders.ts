'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { Order } from '../domain/order';

export function useOrders(accountId: string) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/orders/', { signal, cache: 'no-store', headers: { 'X-Kaad-Account': accountId } });
      if (signal?.aborted) return;
      if (response.status === 401 || response.status === 409) {
        setOrders([]);
        router.replace('/login/');
        router.refresh();
        return;
      }
      if (response.ok) {
        const data = await response.json() as { orders: Order[] };
        if (!signal?.aborted) setOrders(data.orders);
      }
    } catch { /* A later refresh can recover temporary connection errors. */ }
  }, [accountId, router]);
  useEffect(() => {
    const controller = new AbortController();
    const request = () => { void refresh(controller.signal); };
    request();
    const timer = window.setInterval(request, 4000);
    window.addEventListener('focus', request);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', request);
    };
  }, [refresh]);
  return { orders, refresh };
}

export async function changeOrder(accountId: string, method: 'POST' | 'PATCH', payload?: unknown, id?: string) {
  const response = await fetch(id ? '/api/orders/?id=' + encodeURIComponent(id) : '/api/orders/', {
    method, headers: { 'Content-Type': 'application/json', 'X-Kaad-Account': accountId },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  if (!response.ok) {
    const data = await response.json() as { error?: string };
    throw new Error(data.error ?? 'ดำเนินการไม่สำเร็จ กรุณาลองอีกครั้ง');
  }
}

export function newOrderId() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
      .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
