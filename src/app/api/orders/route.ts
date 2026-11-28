import { NextResponse } from 'next/server';
import { currentAccount } from '../../../lib/server/session';
import { listOrders, placePurchase, setOrderLineStatus } from '../../../lib/server/purchases';

const options = { 'Cache-Control': 'private, no-store' };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: options });
}

function sameOrigin(request: Request) {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (!host || !origin || request.headers.get('sec-fetch-site') === 'cross-site') return false;
  try { return new URL(origin).host === host; }
  catch { return false; }
}

export async function GET(request: Request) {
  const account = await currentAccount();
  if (!account) return json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);
  if (request.headers.get('x-kaad-account') !== account.id) return json({ error: 'บัญชีเปลี่ยนแล้ว กรุณาเปิดหน้าใหม่' }, 409);
  return json({ orders: listOrders(account) });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'คำขอไม่ถูกต้อง' }, 403);
  const account = await currentAccount();
  if (!account) return json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);
  if (request.headers.get('x-kaad-account') !== account.id) return json({ error: 'บัญชีเปลี่ยนแล้ว กรุณาเปิดหน้าใหม่' }, 409);
  if (account.role === 'seller') return json({ error: 'บัญชีนี้ส่งออเดอร์ไม่ได้' }, 403);
  if (Number(request.headers.get('content-length')) > 16_000) return json({ error: 'ข้อมูลออเดอร์ยาวเกินกำหนด' }, 413);
  let payload: unknown;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 16_000) return json({ error: 'ข้อมูลออเดอร์ยาวเกินกำหนด' }, 413);
    payload = JSON.parse(body);
  }
  catch { return json({ error: 'ข้อมูลออเดอร์ไม่ถูกต้อง' }, 400); }
  const error = placePurchase(account, payload);
  return error ? json({ error }, 400) : json({ ok: true });
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'คำขอไม่ถูกต้อง' }, 403);
  const account = await currentAccount();
  if (!account) return json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);
  if (request.headers.get('x-kaad-account') !== account.id) return json({ error: 'บัญชีเปลี่ยนแล้ว กรุณาเปิดหน้าใหม่' }, 409);
  if (account.role !== 'seller') return json({ error: 'บัญชีนี้หยิบออเดอร์ไม่ได้' }, 403);
  const id = new URL(request.url).searchParams.get('id');
  let payload: unknown;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 4_000) return json({ error: 'ข้อมูลรายการยาวเกินกำหนด' }, 413);
    payload = JSON.parse(body);
  } catch { return json({ error: 'ข้อมูลรายการไม่ถูกต้อง' }, 400); }
  const { lineId, status } = (payload ?? {}) as { lineId?: unknown; status?: unknown };
  if (!id || typeof lineId !== 'string' || (status !== 'pending' && status !== 'picked' && status !== 'out')) {
    return json({ error: 'ข้อมูลรายการไม่ถูกต้อง' }, 400);
  }
  if (!setOrderLineStatus(account, id, lineId, status)) return json({ error: 'ไม่พบรายการในออเดอร์ของคุณ' }, 404);
  return json({ ok: true });
}
