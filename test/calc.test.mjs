import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitPaycheck } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('$2,000 pay less $800 rent leaves $1,200, split 50/50 into $600 each', () => {
  const r = splitPaycheck(2000, 'biweekly', [
    { name: 'Rent', type: 'fixed', amount: 800 },
    { name: 'Spending', type: 'percent', amount: 50 },
    { name: 'Savings', type: 'percent', amount: 50 },
  ]);
  near(r.rows[1].perPaycheck, 600);
  near(r.rows[2].perPaycheck, 600);
  near(r.leftover, 0);
  assert.equal(r.warning, '');
});

test('biweekly $600 is $1,300 a month (600 x 26 / 12) and $15,600 a year', () => {
  const r = splitPaycheck(600, 'biweekly', [{ name: 'Save', type: 'fixed', amount: 600 }]);
  near(r.rows[0].monthly, 1300);
  near(r.rows[0].yearly, 15600);
});

test('weekly $100 is $433.33 a month (100 x 52 / 12)', () => {
  const r = splitPaycheck(100, 'weekly', [{ name: 'Save', type: 'fixed', amount: 100 }]);
  near(r.rows[0].monthly, 433.3333);
});

test('50/30/20 on $2,000 gives $1,000, $600 and $400', () => {
  const r = splitPaycheck(2000, 'biweekly', [
    { name: 'Needs', type: 'percent', amount: 50 },
    { name: 'Wants', type: 'percent', amount: 30 },
    { name: 'Savings', type: 'percent', amount: 20 },
  ]);
  near(r.rows[0].perPaycheck, 1000);
  near(r.rows[1].perPaycheck, 600);
  near(r.rows[2].perPaycheck, 400);
});

test('percents adding to 90% warn and leave $120 unallocated', () => {
  const r = splitPaycheck(2000, 'biweekly', [
    { name: 'Rent', type: 'fixed', amount: 800 },
    { name: 'A', type: 'percent', amount: 60 },
    { name: 'B', type: 'percent', amount: 30 },
  ]);
  assert.match(r.warning, /90%/);
  near(r.leftover, 120);
});

test('fixed buckets larger than the pay leave nothing and warn', () => {
  const r = splitPaycheck(1000, 'monthly', [
    { name: 'Rent', type: 'fixed', amount: 1200 },
    { name: 'Food', type: 'percent', amount: 100 },
  ]);
  near(r.remainder, 0);
  near(r.leftover, 0);
  assert.ok(r.warning.length > 0);
});

test('zero pay and no buckets give empty results, never NaN', () => {
  const r = splitPaycheck(0, 'weekly', []);
  assert.deepEqual(r.rows, []);
  near(r.leftover, 0);
  assert.equal(Number.isNaN(r.fixedTotal), false);
});
