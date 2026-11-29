import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { db } from './db.ts';
import { listCatalogs } from './offers.ts';

export type Role = 'business_customer' | 'seller';
export type Account = { id: string; email: string; name: string; role: Role };
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export const emailAddress = (value: string) => value.trim().toLowerCase();
export const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const validPassword = (value: string) => value.length >= 12 && Buffer.byteLength(value) <= 256;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const validToken = (token: string | undefined): token is string => Boolean(token && /^[a-f0-9]{64}$/.test(token));

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 64 * 1024 ** 2 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + (await derive(password, salt)).toString('hex');
}

async function matchesPassword(password: string, stored?: string) {
  const [salt, hash] = stored?.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}

export async function attemptAllowed(key: string, limit = 8) {
  const now = Date.now();
  const database = await db();
  await database.prepare('DELETE FROM auth_limits WHERE expires_at <= ?').bind(now).run();
  const row = await database.prepare(`
    INSERT INTO auth_limits VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET attempts = min(attempts + 1, ?)
    RETURNING attempts
  `).bind(digest(key), now + 15 * 60_000, limit + 1).first<{ attempts: number }>();
  return Number(row?.attempts) <= limit;
}

export async function createAccount(email: string, password: string, name: string, role: Role, catalog: string | null = null): Promise<Account | null> {
  email = emailAddress(email);
  name = name.trim();
  if (!validEmail(email) || !validPassword(password) || !name || name.length > 80
    || !['business_customer', 'seller'].includes(role)
    || (role === 'seller' && !(await listCatalogs()).includes(catalog ?? ''))) return null;
  const id = randomUUID();
  const hash = await hashPassword(password);
  const result = await (await db()).prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING')
    .bind(id, email, name, role, hash, role === 'seller' ? catalog : null).run();
  return result.meta.changes ? { id, email, name, role } : null;
}

async function verifyCredentials(email: string, password: string) {
  email = emailAddress(email);
  if (!validEmail(email) || !password || Buffer.byteLength(password) > 256) return null;
  const user = await (await db()).prepare(
    'SELECT id, email, name, role, password FROM users WHERE email = ?',
  ).bind(email).first<Account & { password: string }>();
  if (!user || (user.role !== 'business_customer' && user.role !== 'seller')) return null;
  return await matchesPassword(password, user.password) ? user : null;
}

export async function authenticate(email: string, password: string): Promise<Account | null> {
  const user = await verifyCredentials(email, password);
  return user && { id: user.id, email: user.email, name: user.name, role: user.role };
}

export async function authenticateSession(email: string, password: string) {
  const user = await verifyCredentials(email, password);
  if (!user) return null;
  const token = await insertSession(user.id, user.password);
  return token ? { token, role: user.role } : null;
}

async function insertSession(userId: string, expectedPassword: string | null) {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const database = await db();
  await database.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run();
  const result = await database.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    SELECT ?, id, ? FROM users WHERE id = ? AND (? IS NULL OR password = ?)
  `).bind(digest(token), now + SESSION_SECONDS * 1000, userId, expectedPassword, expectedPassword).run();
  return result.meta.changes ? token : null;
}

export async function createSession(userId: string) {
  const token = await insertSession(userId, null);
  if (!token) throw new Error('Cannot create a session for a missing account.');
  return token;
}

export async function accountForToken(token?: string): Promise<Account | null> {
  if (!validToken(token)) return null;
  const account = await (await db()).prepare(`
    SELECT users.id, email, name, role FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE token_hash = ? AND expires_at > ?
  `).bind(digest(token), Date.now()).first<Account>();
  return account && (account.role === 'business_customer' || account.role === 'seller') ? account : null;
}

export async function revokeSession(token?: string) {
  if (validToken(token)) await (await db()).prepare('DELETE FROM sessions WHERE token_hash = ?').bind(digest(token)).run();
}

export async function changeDisplayName(token: string | undefined, name: string): Promise<'saved' | 'invalid' | 'signed-out'> {
  if (!validToken(token)) return 'signed-out';
  name = name.trim();
  if (!name || name.length > 80 || /[\p{Cc}\p{Bidi_Control}]/u.test(name)) return 'invalid';
  const result = await (await db()).prepare(`
    UPDATE users SET name = ? WHERE id = (
      SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?
    )
  `).bind(name, digest(token), Date.now()).run();
  return result.meta.changes ? 'saved' : 'signed-out';
}

export async function changePassword(token: string | undefined, current: string, next: string) {
  if (!validToken(token)) return 'signed-out';
  const tokenHash = digest(token);
  const database = await db();
  const user = await database.prepare(`
    SELECT users.id, password FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE token_hash = ? AND expires_at > ?
  `).bind(tokenHash, Date.now()).first<{ id: string; password: string }>();
  if (!user) return 'signed-out';
  if (!validPassword(next) || current === next) return 'invalid';
  if (!await attemptAllowed('change-password:' + user.id, 5)) return 'limited';
  if (!current || Buffer.byteLength(current) > 256 || !await matchesPassword(current, user.password)) return 'incorrect';
  const hash = await hashPassword(next);

  const [updated] = await database.batch([
    database.prepare(`
      UPDATE users SET password = ? WHERE id = ? AND password = ?
        AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ? AND user_id = users.id AND expires_at > ?)
    `).bind(hash, user.id, user.password, tokenHash, Date.now()),
    database.prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password = ?)')
      .bind(user.id, user.id, hash),
    database.prepare('DELETE FROM auth_limits WHERE key = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password = ?)')
      .bind(digest('change-password:' + user.id), user.id, hash),
  ]);
  return updated.meta.changes ? 'saved' : 'signed-out';
}
