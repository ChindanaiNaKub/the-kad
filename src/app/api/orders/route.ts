import { NextResponse } from 'next/server';
import { currentAccounts } from '../../../lib/server/session';
import type { Account } from '../../../lib/server/accounts';
import { listOrders, placePurchase, setOrderLineStatus } from '../../../lib/server/purchases';

const options = { 'Cache-Control': 'private, no-store' };

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: options });
}

// The header names the account so each role's independent session resolves to its own cookie.
async function requestAccount(request: Request): Promise<{ account: Account } | { status: 401 | 409 }> {
  const accounts = await currentAccounts();
  const account = accounts.find((row) => row.id === request.headers.get('x-kaad-account'));
  if (account) return { account };
  return accounts.length ? { status: 409 } : { status: 401 };
}

function unauthorized(status: 401 | 409) {
  return status === 401 ? json({ error: 'กรุณาเข้าสู่ระบบ' }, 401) : json({ error: 'บัญชีเปลี่ยนแล้ว กรุณาเปิดหน้าใหม่' }, 409);
}

function sameOrigin(request: Request) {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (!host || !origin || request.headers.get('sec-fetch-site') === 'cross-site') return false;
  try { return new URL(origin).host === host; }
  catch { return false; }
}

export async function GET(request: Request) {
  const auth = await requestAccount(request);
  if ('status' in auth) return unauthorized(auth.status);
  return json({ orders: await listOrders(auth.account) });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'คำขอไม่ถูกต้อง' }, 403);
  const auth = await requestAccount(request);
  if ('status' in auth) return unauthorized(auth.status);
  const account = auth.account;
  if (account.role === 'seller') return json({ error: 'บัญชีนี้ส่งออเดอร์ไม่ได้' }, 403);
  if (Number(request.headers.get('content-length')) > 16_000) return json({ error: 'ข้อมูลออเดอร์ยาวเกินกำหนด' }, 413);
  let payload: unknown;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 16_000) return json({ error: 'ข้อมูลออเดอร์ยาวเกินกำหนด' }, 413);
    payload = JSON.parse(body);
  }
  catch { return json({ error: 'ข้อมูลออเดอร์ไม่ถูกต้อง' }, 400); }
  const error = await placePurchase(account, payload);
  return error ? json({ error }, 400) : json({ ok: true });
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'คำขอไม่ถูกต้อง' }, 403);
  const auth = await requestAccount(request);
  if ('status' in auth) return unauthorized(auth.status);
  const account = auth.account;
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
  if (!await setOrderLineStatus(account, id, lineId, status)) return json({ error: 'ไม่พบรายการในออเดอร์ของคุณ' }, 404);
  return json({ ok: true });
}
