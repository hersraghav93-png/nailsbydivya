// Independent read-only HTTP samples. --idle waits >15 minutes without sending
// keepalive traffic; it cannot prove platform sleep without platform evidence.
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.POC_URL || 'https://seo-phase2a-poc.nailsbydivya-staging.pages.dev';
const file = path.resolve(__dirname, '../../.cleanup-verification/phase2a/latency.json');
const samples = [];
async function sample(label, url) {
  const startedAt = new Date().toISOString(), started = performance.now();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    const headersMs = performance.now() - started;
    const bytes = (await response.arrayBuffer()).byteLength;
    const row = { label, startedAt, url, status: response.status, headersMs: +headersMs.toFixed(1), totalMs: +(performance.now() - started).toFixed(1), bytes, serverTiming: response.headers.get('server-timing') };
    samples.push(row); console.log(JSON.stringify(row));
  } catch (e) { samples.push({ label, startedAt, url, error: e.message, totalMs: +(performance.now()-started).toFixed(1) }); }
  fs.writeFileSync(file, JSON.stringify(samples, null, 2));
}
(async () => {
  for (let i = 1; i <= 4; i++) {
    await sample('warm-api-' + i, 'https://nailsbydivya-staging-api.onrender.com/api/products/WORK-002');
    await sample('warm-ssr-' + i, base + '/products/classic-micro-french/');
    await sample('static-' + i, base + '/__poc/static-product/');
  }
  if (!process.argv.includes('--idle')) return;
  for (let cycle = 1; cycle <= 2; cycle++) {
    console.log(JSON.stringify({ event: 'idle-start', cycle, at: new Date().toISOString(), milliseconds: 16 * 60 * 1000 }));
    await new Promise(resolve => setTimeout(resolve, 16 * 60 * 1000));
    await sample('after-16min-idle-ssr-' + cycle, base + '/products/classic-micro-french/');
    await sample('after-idle-warm-api-' + cycle, 'https://nailsbydivya-staging-api.onrender.com/api/products/WORK-002');
    await sample('after-idle-warm-ssr-' + cycle, base + '/products/classic-micro-french/');
    await sample('after-idle-static-' + cycle, base + '/__poc/static-product/');
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
