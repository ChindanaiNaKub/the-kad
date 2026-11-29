import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sqliteLiteral } from '../scripts/sql-literal.ts';

test('SQLite values keep nulls and escape string quotes', () => {
  assert.equal(sqliteLiteral(null), 'NULL');
  assert.equal(sqliteLiteral(12), '12');
  assert.equal(sqliteLiteral("O'Neil"), "'O''Neil'");
  assert.throws(() => sqliteLiteral({}), TypeError);
});
