import { readFileSync } from 'node:fs';
import { replaceOffers } from '../src/lib/server/offers.ts';

const snapshot = readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8');
console.log(`Imported ${replaceOffers(snapshot)} offers into SQLite.`);
