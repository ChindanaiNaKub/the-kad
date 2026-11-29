import { randomBytes } from 'node:crypto';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { resolve } from 'node:path';
import { createAccount } from '../src/lib/server/accounts.ts';
import type { Role } from '../src/lib/server/accounts.ts';
import { db, setTestDatabase } from '../src/lib/server/db.ts';
import { KAAD_D1_ID } from '../src/lib/server/d1-config.ts';
import { listCatalogs } from '../src/lib/server/offers.ts';

const remote = process.argv.includes('--remote');
if (remote) throw new Error('Demo accounts can only be seeded into local D1.');
const directory = resolve('.tmp');
const configPath = resolve(directory, 'kaad-seed.wrangler.jsonc');
mkdirSync(directory, { recursive: true });
writeFileSync(configPath, JSON.stringify({
  name: 'kaad-seed',
  compatibility_date: '2026-11-29',
  compatibility_flags: ['nodejs_compat'],
  d1_databases: [{ binding: 'DB', database_name: 'kaad', database_id: KAAD_D1_ID }],
}));
const platform = await getPlatformProxy({
  configPath,
  persist: { path: resolve('.cloudflare/state/v3') },
  remoteBindings: false,
});
setTestDatabase(platform.env.DB as D1Database);
try {
  const catalogs = await listCatalogs();
  if (!catalogs.length) throw new Error('Run npm run db:migrate before seeding accounts.');

  const accounts: { email: string; name: string; role: Role; catalog?: string }[] = [
    { email: 'business@kaad.test', name: 'ร้านข้าวแกงป้าไก่ (เดโม)', role: 'business_customer' },
    ...catalogs.map((catalog, index) => ({
      email: `seller-${String(index + 1).padStart(2, '0')}@kaad.test`,
      name: catalog,
      role: 'seller' as const,
      catalog,
    })),
  ];
  const created: typeof accounts = [];
  const password = randomBytes(18).toString('base64url');
  const database = await db();
  for (const account of accounts) {
    const exists = await database.prepare('SELECT 1 AS found FROM users WHERE email = ?').bind(account.email).first();
    if (exists) continue;
    if (!await createAccount(account.email, password, account.name, account.role, account.catalog)) {
      throw new Error(`Could not seed ${account.email}`);
    }
    created.push(account);
  }

  if (created.length) {
    console.table(created);
    console.log(`Password for the newly created demo accounts: ${password}`);
  } else {
    console.log('Demo accounts already exist.');
  }
} finally {
  await platform.dispose();
  unlinkSync(configPath);
}
