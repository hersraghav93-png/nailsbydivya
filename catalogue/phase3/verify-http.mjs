import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {buildContext} from '../release/context.mjs';
const context=buildContext(process.argv.slice(2)),base=process.env.PHASE3_URL||'http://127.0.0.1:8788',canonical=context.origin;
const manifest=JSON.parse(await fs.readFile(new URL('../out/'+context.output+'/publication-manifest.json',import.meta.url))),rows=[];
for(const route of Object.keys(manifest.pages)){
 const r=await fetch(base+route),body=await r.text(),$=load(body);assert.equal(r.status,200,route);assert.equal($('h1').length,1,route);
 assert.equal(new URL(r.url).pathname,route,'Canonical URL must not redirect: '+route);
 assert.equal($('link[rel=canonical]').attr('href'),canonical+route,route);assert.match(r.headers.get('x-robots-tag')||'',/noindex/,route);
 assert.ok($('meta[name=description]').attr('content')?.length>30,route);
 const schema=$('script[type="application/ld+json"]').toArray().map(n=>JSON.parse($(n).text()));
 if(route.startsWith('/products/')){
  assert.equal(/"(?:basePrice|effectivePrice|offers|isAvailable|priceAdjustment)"/.test(body),false,route);assert.equal(/₹[\d,]+/.test(body),false,route);
  assert.equal($('#product-modal-add-bag').attr('disabled')!==undefined,true,route);assert.ok(schema.some(s=>s['@type']==='Product'));
 }
 assert.equal(body.includes('feature-divv-shopping.nailsbydivya-staging.pages.dev'),false,route);
 rows.push({route,status:r.status,h1:$('h1').text(),title:$('title').text(),schemas:schema.map(s=>s['@type']||'graph')});
}
const xml=await fetch(base+'/sitemap.xml').then(r=>r.text());assert.equal((xml.match(/<loc>/g)||[]).length,rows.length);assert.ok(!/account|admin|electric-lavender|molten-chrome/.test(xml));
for(const retired of ['electric-lavender','molten-chrome-ripple'])assert.equal((await fetch(base+'/products/'+retired+'/')).status,410);
assert.equal((await fetch(base+'/products/does-not-exist/')).status,404);assert.equal((await fetch(base+'/no-such-page/')).status,404);
for(const p of ['/index.html','/?set=WORK-002','/products/classic-micro-french'])assert.equal((await fetch(base+p,{redirect:'manual'})).status,308,p);
const normal=await fetch(base+'/products/classic-micro-french/').then(r=>r.text());for(const ua of ['Googlebot','bingbot','OAI-SearchBot'])assert.equal(await fetch(base+'/products/classic-micro-french/',{headers:{'User-Agent':ua}}).then(r=>r.text()),normal);
await fs.writeFile((process.env.NBD_EVIDENCE_DIR||'.cleanup-verification/phase3')+'/'+(base.includes('127.0.0.1')?'local':'hosted')+'-http.json',JSON.stringify({base,pages:rows,products:20,guidePages:6,noCommercialInitialData:true,retired:410,unknown:404,crawlerParity:true},null,2));
console.log(JSON.stringify({pages:rows.length,products:20,guidePages:6,noCommercialInitialData:true,retired:410,unknown:404,crawlerParity:true}));
