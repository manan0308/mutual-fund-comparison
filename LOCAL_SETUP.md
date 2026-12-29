# Development and deployment

[Open the hosted calculator](https://www.mananagarwal.in/ai-tinkering/mutual-fund/) · [How the calculations work](README.md) · [Manual checks](test_scenarios.md)

## Development

You need Node.js 22.13+ and npm. From the repository root, install the frontend dependencies and run the two offline suites. The read-only data server uses only Node built-ins.

```sh
npm ci --prefix frontend
npm test
```

For hot reload, run `npm start` in one terminal and `npm run dev` in another. Open the URL printed by Vite, normally [localhost on port 3000](http://localhost:3000/). The Vite server proxies `/api` to the Node server on port 3001. For a production-style local check run `npm run build` and open [the production build](http://127.0.0.1:3001/) with the Node server running.

No database or environment file is required. Optional public settings are documented in [frontend/.env.example](frontend/.env.example). Vite embeds these values in browser code. Never place credentials there.

## Deploy a production build

Run `npm run build`. Copy only `server.cjs` and `frontend/build/` to the host, preserving that folder structure. Run the Node service as an unprivileged account behind an HTTPS reverse proxy. It listens on the IPv4 loopback interface.

```sh
PORT=3001 node server.cjs
```

The page loads its assets and calls `./api` relative to the page URL. Use a trailing slash for subdirectories. This Nginx example strips the external prefix before forwarding requests. Configure request limits and log retention at the proxy.

```nginx
location = /mutual-fund { return 308 /mutual-fund/; }
location /mutual-fund/ {
    access_log off;
    proxy_pass http://127.0.0.1:3001/;
}
```

Check the local service and upstream price data separately. A healthy service can still experience delays or unavailable market feeds.

```sh
curl -fsS http://127.0.0.1:3001/health
curl -fsS 'http://127.0.0.1:3001/api/funds?search=122639'
```

## Optional maintenance

`npm audit --prefix frontend` checks the bundled interface and build tools. The separate legacy service has its own lockfile, checked with `npm audit --prefix backend`. Neither installing nor exposing the legacy service is part of the public deployment.
