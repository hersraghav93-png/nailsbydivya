// Produces a disposable Pages advanced-mode bundle, never production assets.
// Its optional SSG benchmark is derived from the actual HTTP-rendered product.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const output = path.resolve(__dirname, '../../.cleanup-verification/phase2a');
const source = fs.readFileSync(path.join(__dirname, 'worker.mjs'), 'utf8');
const env = {
  STATIC_ORIGIN: 'https://feature-divv-shopping.nailsbydivya-staging.pages.dev',
  API_ORIGIN: 'https://nailsbydivya-staging-api.onrender.com',
  POC_SKU: 'WORK-002',
};
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const url = process.env.POC_URL || 'https://seo-phase2a-poc.nailsbydivya-staging.pages.dev';
  // Explicitly selected captured evidence is allowed ONLY for this labelled,
  // noindex benchmark, never as a dynamic-page fallback or production build.
  const capture = process.env.POC_CAPTURED_HTML;
  const response = capture ? null : await fetch(url + '/products/classic-micro-french/');
  if (response && !response.ok) throw new Error('Cannot publish snapshot: product request failed: ' + response.status);
  const capturedAt = capture ? fs.statSync(capture).mtime.toISOString() : new Date().toISOString();
  const raw = capture ? fs.readFileSync(capture, 'utf8') : await response.text();
  const html = raw.replace(/(<body[^>]*>)/, '$1<aside style="padding:12px;text-align:center;background:#fff3dc;color:#302020">Static benchmark from verified catalogue evidence captured ' + capturedAt + '. This is not a live price quote.</aside>');
  if (!html.includes('"@type":"Product"') || !html.includes('"sku":"WORK-002"')) throw new Error('Snapshot validation failed');
  const generatedAt = new Date().toISOString();
  const code = source.replace('export default { async fetch(request, env) {', `const handler = { async fetch(request, ignored) { const env = ${JSON.stringify(env)};`)
    + `\nconst snapshot = ${JSON.stringify(html)};\nexport default { async fetch(request, env) {
      if (new URL(request.url).pathname === '/__poc/static-product/') {
        if (!['GET','HEAD'].includes(request.method)) return new Response('Read only', { status: 405 });
        return new Response(request.method === 'HEAD' ? null : snapshot, { headers: {
          'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store', 'X-Poc-Snapshot-Generated': ${JSON.stringify(generatedAt)}, 'Server-Timing': 'snapshot;dur=0'
        }});
      }
      return handler.fetch(request, env);
    }};\n`;
  fs.writeFileSync(path.join(output, '_worker.js'), code);
  fs.writeFileSync(path.join(output, 'build.json'), JSON.stringify({ generatedAt, capturedAt, sourceUrl: response?.url || 'explicit captured HTTP evidence', sku: env.POC_SKU, sha256: crypto.createHash('sha256').update(code).digest('hex'), snapshotBytes: Buffer.byteLength(html) }, null, 2));
  console.log('Disposable bundle written; no deployment performed.');
})();
