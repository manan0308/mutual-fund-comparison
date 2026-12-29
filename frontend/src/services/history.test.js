import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareFunds, monthAfter, simulateSip } from './history.js';

const history = navs => ({ navData: Object.entries(navs).map(([date, nav]) => ({ date, nav })) });
const left = history({ '2024-01-31': 10, '2024-02-29': 20, '2024-04-01': 30, '2024-04-02': 40 });
const right = history({ '2024-04-01': 20, '2024-02-29': 20, '2024-01-31': 20 });
const params = { amount: 1000, investmentType: 'lump', startDate: '2024-01-30', endDate: '2024-04-02' };

test('lump sum buys on first common NAV and values both holdings on last common date', () => {
  const result = compareFunds(left, right, null, params);
  assert.deepEqual(result.metadata, { firstPurchase: '2024-01-31', payments: 1, asOf: '2024-04-01' });
  assert.equal(result.current.value, 3000);
  assert.equal(result.comparison.value, 1000);
  assert.equal(result.index, null);
});

test('SIP dates recover their original anchors after shorter months and include the final day', () => {
  assert.equal(monthAfter('2024-01-31', 1), '2024-02-29');
  assert.equal(monthAfter('2024-01-31', 2), '2024-03-31');
  const result = compareFunds(left, right, null, { ...params, startDate: '2024-01-31', investmentType: 'sip' });
  assert.equal(result.current.invested, 3000);
  assert.ok(Math.abs(result.current.value - 5500) < 1e-6);
  assert.equal(result.comparison.value, 3000);
});

test('a benchmark needs matching quotes on every purchase and valuation date', () => {
  const benchmark = { data: [{ date: '2024-01-31', close: 50 }, { date: '2024-04-01', close: 55 }] };
  assert.ok(Math.abs(compareFunds(left, right, benchmark, params).index.currentValue - 1100) < 1e-6);
  assert.equal(compareFunds(left, right, benchmark, { ...params, investmentType: 'sip' }).index, null);
});

test('rejects same-day dates and inadequate shared history', () => {
  assert.throws(() => compareFunds(left, right, null, { ...params, endDate: params.startDate }));
  assert.throws(() => compareFunds(left, right, null, { ...params, startDate: '2023-01-01' }));
  assert.throws(() => compareFunds(left, right, null, { ...params, amount: -1 }));
});

test('multi-fund SIP accounts for split contributions, all payments and the last NAV', () => {
  const rows = Array.from({ length: 12 }, (_, i) => [monthAfter('2023-01-01', i), 10]);
  const one = history(Object.fromEntries([...rows, ['2023-12-31', 20]]));
  const two = history(Object.fromEntries([...rows, ['2023-12-31', 10]]));
  const mix = [{ allocation: 40 }, { allocation: 60 }];
  const result = simulateSip(mix, [one, two], 1000, 12, '2023-01-01');
  assert.equal(result.summary.totalInvested, 12000);
  assert.equal(result.summary.currentValue, 16800);
  assert.equal(result.chartData.length, 12);
  assert.ok(Math.abs(result.summary.returnPercentage - 40) < 1e-6);
  assert.throws(() => simulateSip(mix, [one, two], 1000, 13, '2023-01-01'));
  assert.throws(() => simulateSip([{ allocation: 70 }], [one], 1000, 12, '2023-01-01'));
});
