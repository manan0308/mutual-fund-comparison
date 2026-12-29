import { compareFunds, monthAfter, simulateSip } from './history';

const history = navs => ({ navData: Object.entries(navs).map(([date, nav]) => ({ date, nav })) });
const left = history({ '2024-01-31': 10, '2024-02-29': 20, '2024-04-01': 30, '2024-04-02': 40 });
const right = history({ '2024-04-01': 20, '2024-02-29': 20, '2024-01-31': 20 });
const params = { amount: 1000, investmentType: 'lump', startDate: '2024-01-30', endDate: '2024-04-02' };

test('lump sum buys on first common NAV and values both holdings on last common date', () => {
  const result = compareFunds(left, right, null, params);
  expect(result.metadata).toEqual({ firstPurchase: '2024-01-31', payments: 1, asOf: '2024-04-01' });
  expect(result.current.value).toBe(3000);
  expect(result.comparison.value).toBe(1000);
  expect(result.index).toBeNull();
});

test('SIP dates recover their original anchors after shorter months and include the final day', () => {
  expect(monthAfter('2024-01-31', 1)).toBe('2024-02-29');
  expect(monthAfter('2024-01-31', 2)).toBe('2024-03-31');
  const result = compareFunds(left, right, null, { ...params, startDate: '2024-01-31', investmentType: 'sip' });
  expect(result.current.invested).toBe(3000);
  expect(result.current.value).toBeCloseTo(5500);
  expect(result.comparison.value).toBe(3000);
});

test('a benchmark needs matching quotes on every purchase and valuation date', () => {
  const benchmark = { data: [{ date: '2024-01-31', close: 50 }, { date: '2024-04-01', close: 55 }] };
  expect(compareFunds(left, right, benchmark, params).index.currentValue).toBeCloseTo(1100);
  expect(compareFunds(left, right, benchmark, { ...params, investmentType: 'sip' }).index).toBeNull();
});

test('rejects same-day dates and inadequate shared history', () => {
  expect(() => compareFunds(left, right, null, { ...params, endDate: params.startDate })).toThrow();
  expect(() => compareFunds(left, right, null, { ...params, startDate: '2023-01-01' })).toThrow();
  expect(() => compareFunds(left, right, null, { ...params, amount: -1 })).toThrow();
});

test('multi-fund SIP accounts for split contributions, all payments and the last NAV', () => {
  const rows = Array.from({ length: 12 }, (_, i) => [monthAfter('2023-01-01', i), 10]);
  const one = history(Object.fromEntries([...rows, ['2023-12-31', 20]]));
  const two = history(Object.fromEntries([...rows, ['2023-12-31', 10]]));
  const mix = [{ allocation: 40 }, { allocation: 60 }];
  const result = simulateSip(mix, [one, two], 1000, 12, '2023-01-01');
  expect(result.summary.totalInvested).toBe(12000);
  expect(result.summary.currentValue).toBe(16800);
  expect(result.chartData).toHaveLength(12);
  expect(result.summary.returnPercentage).toBeCloseTo(40);
  expect(() => simulateSip(mix, [one, two], 1000, 13, '2023-01-01')).toThrow();
  expect(() => simulateSip([{ allocation: 70 }], [one], 1000, 12, '2023-01-01')).toThrow();
});
