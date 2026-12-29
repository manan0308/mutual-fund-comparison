const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const serve = require('../server.cjs');

const server = http.createServer(serve);
const send = global.fetch;
let base;
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

test('the public service accepts only reads and exposes no portfolio or file endpoints', async () => {
  const ready = await send(base + '/health');
  assert.equal(ready.status, 200);
  assert.equal((await ready.json()).status, 'ready');
  for (const resource of ['/api/portfolio/create', '/api/compare']) {
    const response = await send(base + resource, { method: 'POST' });
    assert.equal(response.status, 405);
  }
  for (const resource of ['/.env', '/server.cjs', '/api/portfolio/user/example', '/api/funds/123/nav']) {
    assert.equal((await send(base + resource)).status, 404);
  }
});

test('search deduplicates scheme codes, formats dates and reuses NAVs', async t => {
  const requests = [];
  t.mock.method(global, 'fetch', async url => {
    requests.push(url);
    const rows = [{ schemeCode: 123456, schemeName: 'Example Growth' }];
    return Response.json(url.includes('/search') ? rows.concat(rows) : {
      meta: { scheme_code: 123456, scheme_name: 'Example Growth' },
      data: [{ date: '01-02-2024', nav: '20.50' }, { date: '01-01-2024', nav: '0' }]
    });
  });
  const query = await send(base + '/api/funds?search=Example');
  assert.deepEqual((await query.json()).data.map(f => f.schemeCode), ['123456']);
  const byCode = await send(base + '/api/funds?search=123456');
  assert.equal((await byCode.json()).data[0].name, 'Example Growth');
  const history = await send(base + '/api/funds/123456/nav');
  assert.deepEqual((await history.json()).navData, [{ date: '2024-02-01', nav: 20.5 }]);
  assert.equal(requests.length, 2);
});

test('upstream failures return a concise error with no internal details', async t => {
  t.mock.method(global, 'fetch', async () => { throw new Error('Internal failure'); });
  const response = await send(base + '/api/funds/123457/nav');
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /Internal failure/);
});
