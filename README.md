# Mutual Fund Regret Calculator

Compare the same rupee investment in two Indian mutual funds. Enter a monthly SIP or a lump sum and see the difference at the last available common NAV. Select the Parag Parikh Flexi Cap shortcut to compare its direct and regular growth plans. You can also search by name or six-digit scheme code.

## Run locally

Use Node.js 20 or newer and npm. The public calculator needs no database, API key or environment file.

```sh
git clone https://github.com/manan0308/mutual-fund-comparison.git
cd mutual-fund-comparison
npm ci --prefix frontend
npm test
npm run build
npm start
```

Open [the calculator](http://127.0.0.1:3001/). Click **Load Parag Parikh Flexi Cap · Direct vs Regular**, then **Compare funds**. The shortcut uses the same live data paths as manual search. Search and valuation require internet access. The tests use local fixtures.

- **Fund Analysis** shows the rupee gap between the two plans and each plan’s cumulative return. An optional price index appears when matching observations are available.
- **Portfolio Builder** lets you plan contributions and download a JSON file. Save the file before changing tabs.
- **Multi-SIP Calculator** replays a completed period across two to ten funds. Enter percentages totalling 100% or choose **Auto Balance**.

## How a comparison works

1. Use the dates for which both funds have positive NAVs. Buy on the first common date on or after the selected start. Each subsequent SIP is due on the same calendar day of the month, capped at month-end. A delay over seven days produces an error.
2. Divide each contribution by its purchase NAV to obtain units. Multiply accumulated units by the final common NAV on or before the selected end date. Check the date shown, particularly for discontinued plans or delayed data.
3. Compare the two end values. The percentage shown is gain or loss divided by total contributions. The multi-fund view uses the last common NAV before the next instalment would be due.

Historical NAVs come from [MFAPI](https://www.mfapi.in/docs/). Yahoo Finance provides optional price index observations for up to ten years. A missing purchase or valuation quote leaves the comparison between funds intact. Price index results exclude dividends.

The simulation excludes exit loads, taxes and cash distributions. Prefer growth options for like-for-like comparisons. The gap between direct and regular plan NAVs reflects differences in net performance. It cannot establish the exact amount of distributor compensation. These are historical illustrations.

## Privacy and deployment

The React frontend performs all calculations in the browser. Amounts, allocations, dates and portfolio names stay on the device. The Node server receives searches and public scheme or index identifiers, requests the corresponding public data and caches responses in memory for up to 30 minutes. The server has no account, upload, order or portfolio storage routes. It does not write request logs.

Build once and copy **server.cjs** and **frontend/build/** together, preserving their relative paths. The runtime uses Node built-ins only. Run as an unprivileged account behind an HTTPS reverse proxy. Configure request limits and log retention at the proxy. The server listens on the IPv4 loopback interface.

```sh
PORT=3001 node server.cjs
```

Use a trailing slash for a subpath. For example, the following Nginx locations strip the prefix so the same build also works at the domain root.

```nginx
location = /mutual-fund { return 308 /mutual-fund/; }
location /mutual-fund/ {
    access_log off;
    proxy_pass http://127.0.0.1:3001/;
}
```

Check readiness and a live search separately.

```sh
curl -fsS http://127.0.0.1:3001/health
curl -fsS 'http://127.0.0.1:3001/api/funds?search=122639'
```

See [LOCAL_SETUP.md](LOCAL_SETUP.md) for development. The older Express and PostgreSQL experiments remain under `backend/`, `database/` and `scripts/` for reference. The public app uses `server.cjs`. Keep the older unauthenticated write routes private.
