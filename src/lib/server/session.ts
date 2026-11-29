import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accountForToken, revokeSession, SESSION_SECONDS } from './accounts';
import type { Account, Role } from './accounts';

// One cookie per role keeps a business login and a seller login independent, including logout.
const COOKIE: Record<Role, string> = {
  business_customer: 'kaad_session_business',
  seller: 'kaad_session_seller',
};
const slots = Object.values(COOKIE);

export const homeFor = (role: Role) => role === 'seller' ? '/shop/' : role === 'business_customer' ? '/business/' : '/login/';
export const isRole = (value: string): value is Role => value === 'business_customer' || value === 'seller';

export async function currentSessionToken(role: Role) {
  return (await cookies()).get(COOKIE[role])?.value;
}

export async function currentAccount(role?: Role) {
  const jar = await cookies();
  if (role) return accountForToken(jar.get(COOKIE[role])?.value);
  for (const slot of slots) {
    const account = await accountForToken(jar.get(slot)?.value);
    if (account) return account;
  }
  return null;
}

export async function currentAccounts(): Promise<Account[]> {
  const jar = await cookies();
  const accounts = await Promise.all(slots.map((slot) => accountForToken(jar.get(slot)?.value)));
  return accounts.filter((account): account is Account => account !== null);
}

export async function requireRole(role: Role) {
  const account = await currentAccount(role);
  if (account) {
    if (account.role === role) return account;
    redirect(homeFor(account.role));
  }
  const other = await currentAccount();
  redirect(other ? homeFor(other.role) : '/login/');
}

export async function setSession(role: Role, token: string) {
  const jar = await cookies();
  await revokeSession(jar.get(COOKIE[role])?.value);
  jar.set(COOKIE[role], token, {
    path: '/', httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.KAAD_ALLOW_HTTP !== '1',
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSession(role: Role) {
  const jar = await cookies();
  await revokeSession(jar.get(COOKIE[role])?.value);
  jar.delete(COOKIE[role]);
}
