// All amounts, allocations and dates stay in the browser.
const day = 86400000;

export function monthAfter(start, offset) {
  const [year, month, date] = start.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + offset, Math.min(date, last))).toISOString().slice(0, 10);
}

function prices(history) {
  return new Map(history.filter(row => Number.isFinite(row.nav) && row.nav > 0)
    .map(row => [row.date, row.nav]));
}

function schedule(histories, start, end, sip) {
  if (!start || !end || start >= end || end > new Date().toISOString().slice(0, 10)) {
    throw new Error('Choose a start date before the end date and an end date no later than today.');
  }
  const calendar = [...histories[0].keys()].filter(date =>
    date >= start && date <= end && histories.every(series => series.has(date))
  ).sort();
  if (calendar.length < 2) throw new Error('No overlapping NAV history. Try a different period or fund.');
  const asOf = calendar[calendar.length - 1];
  const purchases = [];
  let pos = 0;
  for (let i = 0; ; i++) {
    // Always anchor on the original day, including following a shorter month.
    const due = monthAfter(start, i);
    if (due > asOf) break;
    while (calendar[pos] < due) pos++;
    if (Date.parse(calendar[pos]) - Date.parse(due) > 7 * day) {
      throw new Error('No common NAV within a week of ' + due + '. Try a later start or different funds.');
    }
    purchases.push(calendar[pos]);
    if (!sip) break;
  }
  if (purchases[0] >= asOf) throw new Error('Choose a longer period with at least two NAV dates.');
  return { asOf, purchases };
}

function valueAt(series, { purchases, asOf }, amount) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1e10) throw new Error('Enter a valid amount.');
  const units = purchases.reduce((sum, date) => sum + amount / series.get(date), 0);
  const value = units * series.get(asOf);
  const invested = amount * purchases.length;
  return { invested, value, absoluteReturn: value - invested, returnPercentage: (value / invested - 1) * 100 };
}

export function compareFunds(left, right, benchmark, params) {
  const { amount, startDate, endDate, investmentType } = params;
  const funds = [prices(left.navData), prices(right.navData)];
  const dates = schedule(funds, startDate, endDate, investmentType === 'sip');
  const [current, comparison] = funds.map(fund => valueAt(fund, dates, amount));
  const quotes = prices((benchmark?.data || []).map(row => ({ date: row.date, nav: row.close })));
  let index = null;
  // Never substitute a different period for an unavailable benchmark.
  if (quotes.has(dates.asOf) && dates.purchases.every(date => quotes.has(date))) {
    const simulated = valueAt(quotes, dates, amount);
    index = { ...simulated, currentValue: simulated.value };
  }
  return {
    current: { ...current, fund: left.fundName },
    comparison: { ...comparison, fund: right.fundName },
    index,
    metadata: { firstPurchase: dates.purchases[0], payments: dates.purchases.length, asOf: dates.asOf }
  };
}

export function simulateSip(funds, history, amount, months, start) {
  if (!Number.isInteger(months) || months < 12 || months > 600 || !start) {
    throw new Error('Choose a start date and a duration of 12 to 600 months.');
  }
  if (funds.some(f => !(f.allocation > 0)) ||
      Math.abs(funds.reduce((s, f) => s + f.allocation, 0) - 100) > 0.000001) {
    throw new Error('Assign each fund a positive percentage totalling 100%.');
  }
  const series = history.map(fund => prices(fund.navData));
  const end = new Date(Date.parse(monthAfter(start, months)) - day).toISOString().slice(0, 10);
  const dates = schedule(series, start, end, true);
  if (dates.purchases.length !== months) throw new Error('Insufficient historical data. Shorten the SIP period.');
  const rows = funds.map((fund, i) => {
    const monthlyAmount = amount * fund.allocation / 100;
    const result = valueAt(series[i], dates, monthlyAmount);
    return { ...fund, ...result, monthlyAmount, totalInvested: result.invested, currentValue: result.value };
  });
  const totalInvested = months * amount;
  const currentValue = rows.reduce((sum, fund) => sum + fund.currentValue, 0);
  const units = funds.map(() => 0);
  const chartData = dates.purchases.map(date => {
    const totalValue = rows.reduce((sum, row, i) => {
      const nav = series[i].get(date);
      units[i] += row.monthlyAmount / nav;
      return sum + units[i] * nav;
    }, 0);
    return { date, totalValue };
  });
  return {
    funds: rows, chartData,
    summary: {
      totalInvested, currentValue, absoluteReturn: currentValue - totalInvested,
      returnPercentage: (currentValue / totalInvested - 1) * 100,
      asOf: dates.asOf, amount, months
    }
  };
}
