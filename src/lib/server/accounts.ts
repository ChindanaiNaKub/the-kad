import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { db } from './db.ts';
import { listCatalogs } from './offers.ts';

export type Role = 'general_customer' | 'business_customer' | 'seller';
export type Account = { id: string; email: string; name: string; role: Role };
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export const emailAddress = (value: string) => value.trim().toLowerCase();
export const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const validPassword = (value: string) => value.length >= 12 && Buffer.byteLength(value) <= 256;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 64 * 1024 ** 2 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export function attemptAllowed(key: string, limit = 8) {
  const now = Date.now();
  const database = db();
  database.prepare('DELETE FROM auth_limits WHERE expires_at <= ?').run(now);
  const row = database.prepare(`
    INSERT INTO auth_limits VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET attempts = min(attempts + 1, ?)
    RETURNING attempts
  `).get(digest(key), now + 15 * 60_000, limit + 1);
  return Number(row?.attempts) <= limit;
}

export async function createAccount(email: string, password: string, name: string, role: Role, catalog: string | null = null): Promise<Account | null> {
  email = emailAddress(email);
  name = name.trim();
  if (!validEmail(email) || !validPassword(password) || !name || name.length > 80
    || !['general_customer', 'business_customer', 'seller'].includes(role)
    || (role === 'seller' && !listCatalogs().includes(catalog ?? ''))) return null;
  const id = randomUUID();
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt);
  const result = db().prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING')
    .run(id, email, name, role, salt + ':' + hash.toString('hex'), role === 'seller' ? catalog : null);
  return result.changes ? { id, email, name, role } : null;
}

export async function authenticate(email: string, password: string): Promise<Account | null> {
  email = emailAddress(email);
  if (!validEmail(email) || !password || Buffer.byteLength(password) > 256) return null;
  const user = db().prepare('SELECT id, email, name, role, password FROM users WHERE email = ?').get(email) as (Account & { password: string }) | undefined;
  const [salt, hash] = user?.password.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const actual = await derive(password, salt);
  if (!timingSafeEqual(actual, Buffer.from(hash, 'hex')) || !user) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  db().prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  db().prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(token), userId, Date.now() + SESSION_SECONDS * 1000);
  return token;
}

export function accountForToken(token?: string): Account | null {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const account = db().prepare(`
    SELECT users.id, email, name, role FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE token_hash = ? AND expires_at > ?
  `).get(digest(token), Date.now()) as Account | undefined;
  return account ? { ...account } : null;
}

export function revokeSession(token?: string) {
  if (token && /^[a-f0-9]{64}$/.test(token)) db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token));
}
