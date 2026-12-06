import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortUntil, heldLong } from '../src/pm/ledger.ts';
// Holding period is counted in calendar months ("more than 12 months"), not in days: a span that contains 29 February is 366 days for one year.
test('12 months: exact anniversary is still short-term, the day after is long-term', () => {
  assert.equal(heldLong('2023-05-10', '2024-05-10', 365), false);
  assert.equal(heldLong('2023-05-10', '2024-05-11', 365), true);
});
test('12 months across 29 Feb 2024: sale on the anniversary (366 days) is short-term, one day later long-term', () => {
  assert.equal(heldLong('2023-03-01', '2024-03-01', 365), false);
  assert.equal(heldLong('2023-03-01', '2024-03-02', 365), true);
});
test('24 months across 29 Feb: anniversary short, next day long', () => {
  assert.equal(heldLong('2023-03-01', '2025-03-01', 730), false);
  assert.equal(heldLong('2023-03-01', '2025-03-02', 730), true);
});
test('bought on 29 Feb: 12 months ends 28 Feb', () => {
  assert.equal(shortUntil('2024-02-29', 365), '2025-02-28');
  assert.equal(heldLong('2024-02-29', '2025-02-28', 365), false);
  assert.equal(heldLong('2024-02-29', '2025-03-01', 365), true);
});
test('never-long marker falls back to a day count', () => { assert.equal(heldLong('2024-01-01', '2030-01-01', 1e9), false); });
