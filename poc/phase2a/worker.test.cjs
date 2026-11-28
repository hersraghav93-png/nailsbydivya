// Runtime tests with strictly local upstream fixtures; no database connections.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Miniflare, Response, convertV4MiniflareOptions } = require(process.env.MINIFLARE_MODULE || 'miniflare');
const root = path.resolve(__dirname, '../..');
const record = JSON.parse(fs.readFileSync(path.join(root, '.cleanup-verification/phase2a/authoritative-product.json'))).product;
const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const origin = 'https://poc.test';
const env = { API_ORIGIN: 'https://nailsbydivya-staging-api.onrender.com', STATIC_ORIGIN: 'https://feature-divv-shopping.nailsbydivya-staging.pages.dev', POC_SKU: record.sku };
async function runtime(scenario, run) {
  const instance = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'phase2a-test', modules: true, scriptPath: path.join(__dirname, 'worker.mjs'), compatibilityDate: '2026-11-11', bindings: env, outboundService: async request => {
    const url = new URL(request.url);
    if (scenario === 'network-error') throw new Error('Synthetic network failure');
    if (url.pathname === '/api/products') {
      if (scenario === 'api-503') return new Response('Unavailable', { status: 503 });
      if (scenario === 'bad-json') return new Response('{');
      if (scenario === 'bad-list') return Response.json({ products: null });
      return Response.json({ products: scenario === 'missing' ? [] : [{ sku: record.sku, slug: record.slug }] });
    }
    if (url.pathname === '/api/products/' + record.sku) {
      if (scenario === 'detail-404') return new Response('Not found', { status: 404 });
      const product = { ...record };
      if (scenario === 'unavailable') product.isAvailable = false;
      if (scenario === 'archived') product.isArchived = true;
      if (scenario === 'bad-price') product.effectivePrice = null;
      if (scenario === 'wrong-sku') product.sku = 'WRONG';
      if (scenario === 'missing-photo') product.images = [];
      return Response.json({ product });
    }
    if (url.pathname === '/index.html') return new Response(template, { headers: { 'Content-Type': 'text/html' } });
    return new Response('static body', { headers: { 'Content-Type': 'text/plain', 'X-Poc-Upstream-Host': url.hostname, 'X-Poc-Has-Cookie': String(request.headers.has('cookie')), 'X-Poc-Has-Auth': String(request.headers.has('authorization')) } });
  }}] }));
  try { await run(instance); } finally { await instance.dispose(); }
}
for (const scenario of ['api-503', 'bad-json', 'bad-list', 'network-error', 'bad-price', 'wrong-sku', 'missing-photo']) {
  test(scenario + ' fails closed with no offer or purchase controls', async () => runtime(scenario, async mf => {
    const response = await mf.dispatchFetch(origin + '/products/' + record.slug + '/');
    assert.equal(response.status, 503);
    const text = await response.text();
    assert.equal(text.includes('"@type":"Offer"'), false);
    assert.equal(text.includes('id="product-modal-add-bag"'), false);
  }));
}
for (const scenario of ['missing', 'detail-404', 'archived']) {
  test(scenario + ' returns an actual 404', async () => runtime(scenario, async mf => {
    const response = await mf.dispatchFetch(origin + '/products/' + record.slug + '/');
    assert.equal(response.status, 404);
    assert.equal((await response.text()).includes('"@type":"Offer"'), false);
  }));
}
test('unavailable product never emits an Offer and hides disabled purchasing controls', async () => runtime('unavailable', async mf => {
  const response = await mf.dispatchFetch(origin + '/products/' + record.slug + '/');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(html.includes('"@type":"Offer"'), false);
  assert.match(html, /This set is currently unavailable/);
  assert.match(html, /id="product-modal-add-bag"[^>]*disabled[^>]*hidden/);
  assert.equal(html.includes('initProductPage = function'), false);
}));
test('successful product uses backend values, escaped HTML and real initial metadata', async () => runtime('ok', async mf => {
  const response = await mf.dispatchFetch(origin + '/products/' + record.slug + '/');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, new RegExp('<h1[^>]+id="product-modal-title"[^>]*>' + record.name));
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.ok(html.includes('"price":"' + record.effectivePrice.toFixed(2) + '"'));
  assert.ok(html.includes('href="' + origin + '/products/' + record.slug + '/"'));
  assert.equal(response.headers.get('cache-control'), 'no-store');
}));
test('static passthrough strips credentials and preserves response content', async () => runtime('ok', async mf => {
  const response = await mf.dispatchFetch(origin + '/style.css', { headers: { cookie: 'session=synthetic', Authorization: 'Bearer synthetic' } });
  assert.equal(await response.text(), 'static body');
  assert.equal(response.headers.get('x-poc-has-cookie'), 'false');
  assert.equal(response.headers.get('x-poc-has-auth'), 'false');
}));
test('preview never accepts state-changing requests', async () => runtime('ok', async mf => {
  assert.equal((await mf.dispatchFetch(origin + '/products/' + record.slug + '/', { method: 'POST' })).status, 405);
}));
test('static network failures are graceful 503 responses', async () => {
  const { passthrough } = await import('./worker.mjs');
  const response = await passthrough(new globalThis.Request(origin + '/style.css'), env.STATIC_ORIGIN, async () => { throw new Error('Synthetic transport failure'); });
  assert.equal(response.status, 503);
});
test('network-path input cannot replace the fixed static origin', async () => runtime('ok', async mf => {
  const response = await mf.dispatchFetch(origin + '//untrusted.invalid/style.css');
  assert.equal(response.headers.get('x-poc-upstream-host'), new URL(env.STATIC_ORIGIN).hostname);
}));
test('same-host passthrough fails before fetching to prevent preview recursion', async () => {
  const { passthrough } = await import('./worker.mjs');
  let called = false;
  const response = await passthrough(new globalThis.Request(env.STATIC_ORIGIN + '/'), env.STATIC_ORIGIN, async () => { called = true; });
  assert.equal(response.status, 503);
  assert.equal(called, false);
});
