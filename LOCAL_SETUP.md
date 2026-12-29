# Development

Use Node.js 20+ and npm from the repository root. Install the React build dependencies and run both offline test suites.

```sh
npm ci --prefix frontend
npm test
```

Start the read-only data server in one terminal.

```sh
npm start
```

In a second terminal, start the React development server with hot reload.

```sh
npm start --prefix frontend
```

Visit [the development UI](http://localhost:3000/). Requests under `./api` are proxied to port 3001. The server health check is available at [the readiness endpoint](http://127.0.0.1:3001/health). No database, credentials or environment file is needed.

## Production check

Run `npm run build` in the repository root. With the Node server running, open [the production build](http://127.0.0.1:3001/). Use a web server to load the app because the UI expects same-origin API routes.

1. Search for a scheme name and compare two growth plans. Use **Load a direct vs regular example** to try a pair without typing.
2. Change from SIP to lump sum and check the investment and end dates. Make sure the results show the actual first and last shared NAV dates.
3. In the multi-fund calculator, add two funds, choose **Auto Balance**, and replay a completed period with NAV data for both.
4. In Portfolio Builder, create a sample plan and download the JSON. No investment input should appear in outgoing requests.

See [README.md](README.md) for serving a build under a URL prefix.
