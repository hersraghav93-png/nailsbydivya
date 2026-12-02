import assert from 'node:assert/strict';
import {load} from 'cheerio';

// This gate checks the served HTML, not merely Cloudflare's deployment status.
// It intentionally makes no application-backend request.
export async function verifyHosted(base,candidate,fetcher=fetch) {
  const get=path=>fetcher(base+path,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  const response=await get('/publication-status.json');assert.equal(response.status,200);
  const status=await response.json(),manifest=candidate.manifest;
  assert.equal(status.revision,manifest.revision);assert.equal(status.verifiedAt,manifest.verifiedAt);
  assert.ok(Date.parse(manifest.expiresAt)>Date.now(),'Candidate expired before HTTP verification');
  for(const [path,page]of Object.entries(manifest.pages)) {
    if(!path.startsWith('/products/'))continue;
    const r=await get(path);assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
    const $=load(await r.text()),expected=load(candidate.documents[path]);
    assert.equal($('h1').length,1);assert.equal($('h1').text(),expected('h1').text());
    for(const selector of ['title','meta[name="description"]','link[rel="canonical"]','meta[property="og:image"]'])assert.equal($.html($(selector)),expected.html(expected(selector)));
    assert.equal($('#product-modal-price').text(),expected('#product-modal-price').text());
    assert.deepEqual($('script[type="application/ld+json"]').toArray().map(n=>JSON.parse($(n).text())),expected('script[type="application/ld+json"]').toArray().map(n=>JSON.parse(expected(n).text())));
    assert.ok($('#product-modal-image').attr('src'));assert.ok(page.lastmod);
  }
  return {revision:manifest.revision,verifiedAt:manifest.verifiedAt,verified:true};
}
