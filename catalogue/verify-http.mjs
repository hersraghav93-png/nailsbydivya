import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
const base='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
const snapshot=JSON.parse(await fs.readFile(new URL('./out/snapshot.json',import.meta.url)));
const home=load(await fetch(base+'/').then(r=>r.text()));
assert.equal(home('#shop article[data-product-sku]').length,snapshot.products.length);
const rows=[];
for(const product of snapshot.products){
 const response=await fetch(base+'/products/'+product.slug+'/'),html=await response.text(),$=load(html);
 assert.equal(response.status,200);assert.equal($('h1').length,1);assert.equal($('h1').text(),product.name);
 assert.equal($('link[rel=canonical]').attr('href'),base+'/products/'+product.slug+'/');
 const schema=$('script[type="application/ld+json"]').toArray().map(n=>JSON.parse($(n).text())).find(s=>s['@type']==='Product');
 assert.equal(Number(schema.offers.price),product.effectivePrice);assert.equal(schema.description,product.description);
 assert.ok($('#product-modal-price').text().includes(product.effectivePrice.toLocaleString('en-IN')));
 const card=home(`#shop article[data-product-sku="${product.sku}"]`);
 assert.ok(card.find('.product-price').text().includes(product.effectivePrice.toLocaleString('en-IN')));
 if(product.isPromoApplied){
  const original='₹'+product.basePrice.toLocaleString('en-IN');
  assert.equal($('#product-modal-price del').text(),original);assert.equal(card.find('.product-price del').text(),original);
 }
 const detail=await fetch('https://nailsbydivya-staging-api.onrender.com/api/products/'+product.sku).then(r=>r.json());
 assert.equal(detail.product.basePrice,product.basePrice);assert.equal(detail.product.effectivePrice,product.effectivePrice);
 assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');
 const image=await fetch(base+'/'+product.images[0].imageUrl,{method:'HEAD'});assert.equal(image.status,200);
 rows.push({sku:product.sku,name:product.name,base:product.basePrice,effective:product.effectivePrice,visible:$('#product-modal-price').text(),schema:Number(schema.offers.price),status:response.status,image:image.status});
}
const robots=await fetch(base+'/robots.txt').then(r=>r.text());assert.ok(robots.includes('Allow: /'));
const sitemap=await fetch(base+'/sitemap.xml').then(r=>r.text());assert.equal((sitemap.match(/\/products\//g)||[]).length,20);assert.ok(!/account|admin|electric-lavender|molten-chrome/.test(sitemap));
for(const path of ['/products/electric-lavender/','/products/molten-chrome-ripple/','/?set=PAR-009','/?set=CAS-004'])assert.equal((await fetch(base+path,{redirect:'manual'})).status,410);
assert.equal((await fetch(base+'/products/unknown/')).status,404);
assert.equal((await fetch(base+'/index.html',{redirect:'manual'})).status,308);
const bodies=[];for(const agent of ['Mozilla/5.0','Googlebot','bingbot','OAI-SearchBot','GPTBot']){const r=await fetch(base+'/products/classic-micro-french/',{headers:{'User-Agent':agent}});assert.equal(r.status,200);bodies.push(await r.text());}assert.equal(new Set(bodies.map(b=>b.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g,'VERIFIED_TIMESTAMP'))).size,1);
await fs.writeFile(new URL('../.cleanup-verification/phase2c/http-price-results.json',import.meta.url),JSON.stringify({rows,homepageCardsVerified:20,originalPricesVerified:true,uaEquivalent:true,sitemapProducts:20,retired:410,unknown:404},null,2));
console.log(JSON.stringify({products:rows.length,crawlersEquivalent:true,pricesMatch:true,images:'20/20',retired:410}));
