import { createHash, randomBytes } from 'node:crypto';
import { createAccount } from '../src/lib/server/accounts.ts';
import type { Role } from '../src/lib/server/accounts.ts';
import { db } from '../src/lib/server/db.ts';
import { listCatalogs } from '../src/lib/server/offers.ts';

const catalogs = listCatalogs();
if (!catalogs.length) throw new Error('Run npm run db:migrate before seeding accounts.');
const sellerAliases = new Map([
  ['กาดต้นพยอม (จำลอง)', 'ton-payom'],
  ['กาดวโรรอส (จำลอง)', 'warorot'],
  ['ตลาดเมืองใหม่ (จำลอง)', 'muang-mai'],
]);

const accounts: { email: string; name: string; role: Role; catalog?: string }[] = [
  { email: 'household@kaad.test', name: 'ครัวเรือนเดโม', role: 'general_customer' },
  { email: 'business@kaad.test', name: 'ครัวธุรกิจเดโม', role: 'business_customer' },
  ...catalogs.map((catalog) => {
    const alias = sellerAliases.get(catalog) ?? createHash('sha256').update(catalog).digest('hex').slice(0, 16);
    return { email: `seller-${alias}@kaad.test`, name: catalog, role: 'seller' as const, catalog };
  }),
];
const created: typeof accounts = [];
const password = randomBytes(18).toString('base64url');
const database = db();
database.exec('BEGIN IMMEDIATE');
try {
  for (const account of accounts) {
    if (database.prepare('SELECT 1 FROM users WHERE email = ?').get(account.email)) continue;
    if (!await createAccount(account.email, password, account.name, account.role, account.catalog)) {
      throw new Error(`Could not seed ${account.email}`);
    }
    created.push(account);
  }
  database.exec('COMMIT');
} catch (error) {
  database.exec('ROLLBACK');
  throw error;
}

if (created.length) {
  console.table(created);
  console.log(`Password for the newly created demo accounts: ${password}`);
} else {
  console.log('Demo accounts already exist.');
}
