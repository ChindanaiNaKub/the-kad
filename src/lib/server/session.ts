import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountForToken, revokeSession, SESSION_SECONDS } from './accounts';
import type { Role } from './accounts';

const COOKIE = 'kaad_session';
export const homeFor = (role: Role) => role === 'seller' ? '/shop/' : role === 'business_customer' ? '/business/' : '/login/';

export async function currentSessionToken() {
  return (await cookies()).get(COOKIE)?.value;
}

export async function currentAccount() {
  return accountForToken(await currentSessionToken());
}

export async function requireRole(role: Role) {
  const account = await currentAccount();
  if (!account) redirect('/login/');
  if (account.role !== role) redirect(homeFor(account.role));
  return account;
}

export async function setSession(token: string) {
  const jar = await cookies();
  revokeSession(jar.get(COOKIE)?.value);
  jar.set(COOKIE, token, {
    path: '/', httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.KAAD_ALLOW_HTTP !== '1',
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSession() {
  const jar = await cookies();
  revokeSession(jar.get(COOKIE)?.value);
  jar.delete(COOKIE);
}
