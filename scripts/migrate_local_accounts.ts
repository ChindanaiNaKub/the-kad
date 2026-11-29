import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Role } from '../src/lib/server/accounts.ts';
import { KAAD_D1_ID } from '../src/lib/server/d1-config.ts';
import { sqliteLiteral } from './sql-literal.ts';

type LocalAccount = {
  id: string;
  email: string;
  name: string;
  role: Role;
  password: string;
  catalog: string | null;
};

const path = process.env.KAAD_DB_PATH || resolve('.kaad/kaad.sqlite');
const source = new DatabaseSync(path, { readOnly: true });
let accounts: LocalAccount[];
try {
  accounts = source.prepare(`
    SELECT id, email, name, role, password, catalog FROM users ORDER BY rowid
  `).all() as LocalAccount[];
} finally {
  source.close();
}

if (!accounts.length) {
  console.log('The local SQLite database has no accounts.');
  process.exit(0);
}
if (accounts.some((account) =>
  !account.id || !account.email || !account.name
  || (account.role !== 'business_customer' && account.role !== 'seller')
  || !/^[a-f\d]{32}:[a-f\d]{128}$/.test(account.password)
  || (account.role === 'seller' ? typeof account.catalog !== 'string' : account.catalog !== null)
)) {
  throw new Error('A local account row has an unsupported shape or password hash.');
}

const statements = accounts.map((account) => ({
  sql: `INSERT INTO users (id, email, name, role, password, catalog)
    VALUES (${[
      account.id, account.email, account.name, account.role, account.password, account.catalog,
    ].map(sqliteLiteral).join(', ')})
    ON CONFLICT(email) DO NOTHING`,
}));
const directory = resolve('.tmp');
const batchFile = resolve(directory, 'kaad-accounts.json');
mkdirSync(directory, { recursive: true, mode: 0o700 });
writeFileSync(batchFile, JSON.stringify(statements), { mode: 0o600 });
try {
  const output = execFileSync('cf', [
    'd1', 'raw', KAAD_D1_ID, '--batch', `@${batchFile}`,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const results = JSON.parse(output) as { meta: { changes: number } }[];
  const imported = results.reduce((count, result) => count + result.meta.changes, 0);
  console.log(`Imported ${imported} local accounts. Password hashes were copied; sessions were not.`);
} finally {
  unlinkSync(batchFile);
}
