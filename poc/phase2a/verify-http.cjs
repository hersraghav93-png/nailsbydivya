const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const output = path.resolve(__dirname, '../../.cleanup-verification/phase2a');
const base = process.env.POC_URL || 'https://seo-phase2a-poc.nailsbydivya-staging.pages.dev';
const hash = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
(async () => {
  const paths = ['/', '/press-on-nails-india.html', '/press-on-nails-india', '/nail-extensions.html', '/nail-extensions', '/nail-art.html', '/nail-art', '/account.html', '/account', '/style.css', '/studio.css', '/script.js', '/account-api.js', '/auth.js', '/firebase-config.js', '/sitemap.xml', '/assets/branding/favicon%20black.png', '/assets/products/work/WORK-002/herowork2.jpg'];
  const results = [];
  for (const origin of ['https://feature-divv-shopping.nailsbydivya-staging.pages.dev', 'https://nailsbydivya.store']) {
    for (const pathname of paths) {
      const proxyPath = origin.includes('nailsbydivya.store') ? '/__poc/github-pages' + pathname : pathname;
      const [upstream, proxy] = await Promise.all([fetch(origin + pathname, { redirect: 'manual' }), fetch(base + proxyPath, { redirect: 'manual' })]);
      const a = Buffer.from(await upstream.arrayBuffer()), b = Buffer.from(await proxy.arrayBuffer());
      const item = { origin, path: pathname, status: proxy.status, originStatus: upstream.status, sameBody: hash(a) === hash(b), type: proxy.headers.get('content-type') };
      assert.equal(proxy.status, upstream.status, JSON.stringify(item));
      assert.equal(item.sameBody, true, JSON.stringify(item));
      results.push(item);
    }
  }
  const product = await fetch('https://nailsbydivya-staging-api.onrender.com/api/products/WORK-002').then(r => r.json());
  fs.writeFileSync(path.join(output, 'authoritative-product.json'), JSON.stringify(product, null, 2));
  const response = await fetch(base + '/products/classic-micro-french/');
  const html = await response.text();
  const schemas = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const schema = schemas.find(s => s['@type'] === 'Product');
  assert.equal(schema.sku, product.product.sku);
  assert.equal(schema.name, product.product.name);
  assert.equal(Number(schema.offers.price), product.product.effectivePrice);
  assert.equal(schema.description, product.product.description);
  assert.match(html, /<h1[^>]*id="product-modal-title"/);
  assert.match(html, /property="og:type" content="product"/);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  for (const pathname of ['/products/does-not-exist/', '/products/electric-lavender/', '/products/molten-chrome-ripple/']) {
    const r = await fetch(base + pathname); const body = await r.text();
    assert.equal(r.status, 404); assert.equal(body.includes('"@type":"Offer"'), false);
    results.push({ path: pathname, status: r.status, offers: false });
  }
  const cors = await fetch('https://nailsbydivya-staging-api.onrender.com/api/cart', { method: 'OPTIONS', headers: { Origin: base, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization,content-type,x-cart-session' } });
  assert.equal(cors.headers.get('access-control-allow-origin'), base);
  results.push({ path: '/api/cart', preflightStatus: cors.status, cors: cors.headers.get('access-control-allow-origin') });
  fs.writeFileSync(path.join(output, 'http-results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ checks: results.length, passthrough: 'body hashes match', schemaPrice: schema.offers.price, results }, null, 2));
})().catch(e => { console.error(e); process.exitCode = 1; });
