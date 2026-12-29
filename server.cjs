// Public calculator. Only public market data crosses this boundary.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const build = path.join(__dirname, 'frontend', 'build');
const indices = new Map(Object.entries({
  nifty50: '^NSEI',
  sensex: '^BSESN',
  niftybank: '^NSEBANK',
  niftyit: '^CNXIT'
}));
const types = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html' };
const cache = new Map();
const pending = new Map();

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

async function cached(key, load) {
  const entry = cache.get(key);
  if (entry && entry.expires > Date.now()) return entry.result;
  if (pending.has(key)) return pending.get(key);
  if (pending.size >= 16) throw fail(503, 'Market data is busy. Try again shortly.');
  const request = load().then(result => {
    // Bound history storage even if a large number of distinct schemes are requested.
    if (cache.size >= 96) cache.delete(cache.keys().next().value);
    cache.set(key, { result, expires: Date.now() + 30 * 60000 });
    return result;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

async function getJSON(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MutualFundComparison/1.0)', Accept: 'application/json' },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw fail(502, 'Market data is unavailable. Try again later.');
  return response.json();
}

function history(code) {
  return cached('scheme:' + code, async () => {
    const { meta, data } = await getJSON('https://api.mfapi.in/mf/' + code);
    if (!meta || String(meta.scheme_code) !== code || !data?.length) {
      throw fail(404, 'No NAV history for scheme ' + code + '. Choose another scheme.');
    }
    const navData = data.map(item => ({
      date: item.date.split('-').reverse().join('-'),
      nav: Number(item.nav)
    })).filter(row => Number.isFinite(row.nav) && row.nav > 0);
    return { schemeCode: code, fundName: meta.scheme_name, navData };
  });
}

async function search(term) {
  if (/^\d{6}$/.test(term)) {
    const { fundName } = await history(term);
    return [{ schemeCode: term, schemeName: fundName }];
  }
  if (term.length < 2) return [];
  if (term.length > 100) throw fail(400, 'Search for a shorter fund name.');
  return cached('search:' + term.toLowerCase(), async () => {
    const rows = await getJSON('https://api.mfapi.in/mf/search?q=' + encodeURIComponent(term));
    if (!Array.isArray(rows)) throw fail(502, 'Fund search is temporarily unavailable.');
    return [...new Map(rows.map(row => [String(row.schemeCode), row])).values()]
      .sort((a, b) => Number(/growth/i.test(b.schemeName)) - Number(/growth/i.test(a.schemeName)));
  });
}

async function api({ pathname, searchParams }) {
  if (pathname === '/api/funds') {
    const rows = await search((searchParams.get('search') || '').trim());
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 50));
    return { data: rows.slice(0, limit).map(({ schemeCode, schemeName }) => ({
      id: String(schemeCode), schemeCode: String(schemeCode), name: schemeName,
      category: /growth/i.test(schemeName) ? 'Growth' : 'Check distribution option'
    })) };
  }
  const nav = pathname.match(/^\/api\/funds\/(\d{6})\/nav$/);
  if (nav) return history(nav[1]);
  const index = pathname.match(/^\/api\/indices\/([a-z0-9]+)\/history$/);
  if (index && indices.has(index[1])) {
    const symbol = indices.get(index[1]);
    return cached('index:' + symbol, async () => {
      const { chart } = await getJSON('https://query1.finance.yahoo.com/v8/finance/chart/' +
        encodeURIComponent(symbol) + '?range=10y&interval=1d');
      const series = chart?.result?.[0];
      if (!series?.timestamp?.length) throw fail(502, 'No index data available.');
      const data = series.timestamp.map((time, i) => ({
        date: new Date(time * 1000).toISOString().slice(0, 10),
        close: series.indicators.quote[0].close[i]
      })).filter(row => Number.isFinite(row.close) && row.close > 0);
      return { data: { symbol, data } };
    });
  }
  throw fail(404, 'Unknown data request.');
}

async function serve(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'");
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (!['HEAD', 'GET'].includes(req.method)) throw fail(405, 'Only read requests are supported.');
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/health') return res.end(JSON.stringify({ status: 'ready' }));
    if (url.pathname.startsWith('/api/')) {
      const data = await api(url);
      res.setHeader('Cache-Control', 'private, max-age=300');
      return res.end(JSON.stringify(data));
    }
    const file = url.pathname === '/' ? '/index.html' : url.pathname;
    if (file !== '/index.html' && !/^\/static\/(js|css)\/[a-zA-Z0-9._-]+\.(js|css)$/.test(file)) {
      throw fail(404, 'File not found.');
    }
    const content = await fs.readFile(path.join(build, file));
    res.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
    res.setHeader('Cache-Control', file === '/index.html' ? 'no-cache' : 'public, max-age=86400');
    return res.end(content);
  } catch (error) {
    res.statusCode = error.status || 502;
    res.end(JSON.stringify({ error: error.status ? error.message : 'Data unavailable. Please try again.' }));
  }
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  http.createServer(serve).listen(port, '127.0.0.1', () => {
    console.log('Fund calculator listening on http://127.0.0.1:' + port);
  });
}
module.exports = serve;
