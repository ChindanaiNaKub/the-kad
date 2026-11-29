import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Offer } from '../src/lib/domain/model.ts';
import { KAAD_D1_ID } from '../src/lib/server/d1-config.ts';
import { sqliteLiteral } from './sql-literal.ts';

type ImportOffer = Offer & {
  nameEn: string;
  minPrice: number;
  maxPrice: number;
  asSoldUnitPrice: number;
  priceBasis: string;
  pieceGrams?: number;
};

const remote = process.argv.includes('--remote');
const databaseId = KAAD_D1_ID;

const rows = JSON.parse(readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8')) as ImportOffer[];
const columns = `shop, vendor, id, name, nameEn, category, orderable, mock, soldAs, unit, soldUnit, unitGrams, photo,
  packGrams, packCount, pieceGrams, packPrice, minPrice, maxPrice, asSoldUnitPrice, unitPrice,
  energy, protein, yieldRatio, allergens, source, date, time, priceBasis, note`;
const statements = [
  { sql: 'DELETE FROM offers' },
  ...rows.map((row) => ({
    sql: `INSERT INTO offers (${columns}) VALUES (${[
      row.shop, row.vendor, row.id, row.name, row.nameEn, row.category, Number(row.orderable), Number(row.mock),
      row.soldAs, row.unit, row.soldUnit, row.unitGrams, row.photo, row.packGrams, row.packCount,
      row.pieceGrams ?? null, row.packPrice, row.minPrice, row.maxPrice, row.asSoldUnitPrice, row.unitPrice,
      row.energy, row.protein, row.yieldRatio, JSON.stringify(row.allergens), row.source, row.date, row.time,
      row.priceBasis, row.note,
    ].map(sqliteLiteral).join(', ')})`,
  })),
];
const directory = resolve('.tmp');
const batchFile = resolve(directory, 'kaad-offers.json');
mkdirSync(directory, { recursive: true });
writeFileSync(batchFile, JSON.stringify(statements));
try {
  execFileSync('cf', [
    'd1', 'migrations', 'apply', databaseId, '--dir', 'migrations',
    ...(remote ? [] : ['--local']),
  ], { stdio: 'inherit' });
  execFileSync('cf', [
    'd1', 'raw', databaseId, '--batch', `@${batchFile}`,
    ...(remote ? [] : ['--local']), '--quiet',
  ], { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(`Imported ${rows.length} offers into ${remote ? 'remote' : 'local'} D1.`);
} finally {
  unlinkSync(batchFile);
}
