import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountForToken, createSession, revokeSession, SESSION_SECONDS } from './accounts';
import type { Role } from './accounts';

const COOKIE = 'kaad_session';
export const homeFor = (role: Role) => role === 'seller' ? '/shop/' : role === 'business_customer' ? '/business/' : '/';

export async function currentAccount() {
  return accountForToken((await cookies()).get(COOKIE)?.value);
}

export async function requireRole(role: Role) {
  const account = await currentAccount();
  if (!account) redirect('/login/');
  if (account.role !== role) redirect(homeFor(account.role));
  return account;
}

export async function setSession(userId: string) {
  const jar = await cookies();
  revokeSession(jar.get(COOKIE)?.value);
  jar.set(COOKIE, createSession(userId), {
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
