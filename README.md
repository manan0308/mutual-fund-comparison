# Mutual Fund Regret Calculator

**[Open the calculator](https://www.mananagarwal.in/ai-tinkering/mutual-fund/)** · [All apps](https://www.mananagarwal.in/apps/)

What would the same investment have been worth in a different Indian mutual fund? Compare a monthly systematic investment plan (SIP) or a lump sum across two funds. See the rupee difference, total invested, end values and cumulative returns.

## Try a direct versus regular plan

1. Open **Fund Analysis** and choose **Load Parag Parikh Flexi Cap · Direct vs Regular**. To find the same growth plans manually, search for scheme codes `122639` and `122640`. You can also search by name.
2. Choose **SIP (Monthly)**, enter **₹10,000**, and select **1 January 2021** through **31 December 2025**. To try a single investment, switch to **Lump Sum**.
3. Choose **Compare funds**. Read the actual purchase and valuation dates alongside the rupee gap. A price index appears when matching quotes are available.

These dates and amounts are examples. A historical gap between direct and regular plans measures the difference in their net performance. It cannot establish the exact amount paid to a distributor or predict future returns.

## Two more ways to use the calculator

| Mode | What to enter | What you get |
| --- | --- | --- |
| **Portfolio Builder** | Name a plan, add up to ten funds and enter each contribution, frequency and start date. | A breakdown of planned contributions and a downloadable `portfolio.json`. Save the file before changing tabs. |
| **Multi-SIP Calculator** | Add two to ten funds, set a monthly amount and completed duration, then assign percentages totalling 100% or choose **Auto Balance**. | A replay of the combined SIP, a payment-date chart and each fund’s contribution to the end value. |

For keyboard search, type at least two characters, move through the matches with the arrow keys and press Enter to choose a scheme. Escape closes the list.

## How to read the result

The calculator buys units on the first common date with positive net asset values (NAVs) on or after each due date. Monthly payments keep the original day of the month, capped at month-end. A delay longer than seven days produces an error. Each investment buys the amount divided by its purchase NAV.

End values use the accumulated units and the last shared NAV on or before the chosen end date. Multi-SIP uses the last common NAV before the next payment would be due. The percentage return is the gain or loss divided by total contributions, without annualisation. Check the displayed valuation date, especially for discontinued schemes or delayed price feeds.

Historical NAVs come from [MFAPI](https://www.mfapi.in/docs/). The optional Yahoo Finance comparison uses up to ten years of price index observations and excludes dividends. Missing index quotes leave the two-fund comparison available. The simulation excludes taxes, exit loads and cash distributions. Use growth options for a like-for-like comparison.

## Privacy

Calculations run in the browser. Amounts, allocations, dates and portfolio names stay on your device. Search terms and public scheme or index identifiers go to a read-only Node service, which requests public market data and caches responses in memory for up to 30 minutes. It has no account, order, upload or portfolio storage routes. A downloaded portfolio file contains the details you entered. Keep it private.

## Run locally

Use Node.js 22.13+ and npm. The calculator requires internet access for searches and quotes. No database, API key or environment file is required.

```sh
git clone https://github.com/manan0308/mutual-fund-comparison.git
cd mutual-fund-comparison
npm ci --prefix frontend
npm test
npm run build
npm start
```

Open [the local calculator](http://127.0.0.1:3001/). The tests run offline with fixtures. For hot reload, leave the Node service running and use `npm run dev` in a second terminal. See [development and deployment](LOCAL_SETUP.md) and the [manual checks](test_scenarios.md).

The public app uses `server.cjs` and the Vite build in `frontend/build/`. The older Express and PostgreSQL experiments in `backend/`, `database/` and `scripts/` are separate. Keep those experimental write routes private.
