import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {chromium} from 'playwright';
import {buildContext} from '../release/context.mjs';
const context=buildContext(process.argv.slice(2)),base=process.env.PHASE3_URL||context.origin,dir=new URL('../../'+(process.env.NBD_EVIDENCE_DIR||'.cleanup-verification/phase3')+'/',import.meta.url);
const root=new URL('../out/'+context.output+'/',import.meta.url),manifest=JSON.parse(await fs.readFile(new URL('publication-manifest.json',root))),snapshot=JSON.parse(await fs.readFile(context.target==='phase3'?new URL('snapshot.json',dir):new URL('../../.cleanup-verification/release/snapshot-'+context.target+'.json',import.meta.url)));
const file=p=>new URL(p==='/'?'index.html':p.endsWith('/')?p.slice(1)+'index.html':p.slice(1),root);
const documents=new Map(),assets=new Set(),badLinks=[],schemas=[],external=new Set();
for(const route of Object.keys(manifest.pages))documents.set(route,load(await fs.readFile(file(route),'utf8')));
for(const [route,$]of documents){
 for(const n of $('a[href]').toArray()){
  const href=$(n).attr('href');if(!href||/^(?:mailto:|tel:|javascript:)/.test(href))continue;
  const u=new URL(href,base+route);if(u.origin!==new URL(base).origin){external.add(u.href);continue;}
  if(u.pathname==='/account.html'||u.pathname==='/admin.html')continue;
  const target=documents.get(u.pathname);if(!target){badLinks.push({route,href,reason:'Unknown public target'});continue;}
  if(u.hash&&!target('[id]').toArray().some(n=>target(n).attr('id')===decodeURIComponent(u.hash.slice(1))))badLinks.push({route,href,reason:'Unknown anchor'});
 }
 for(const n of $('img[src]').toArray()){
  const src=$(n).attr('src');if(!src||src.startsWith('data:'))continue;
  assert.equal($(n).attr('alt')!==undefined,true,route+' image needs alt');const u=new URL(src,base+route);assert.equal(u.origin,new URL(base).origin,route+' external image');assets.add(u.pathname);
 }
 for(const n of $('script[type="application/ld+json"]').toArray())schemas.push({route,value:JSON.parse($(n).text())});
 if(route.startsWith('/products/')){
  const product=snapshot.products.find(p=>route==='/products/'+p.slug+'/'),schema=schemas.find(s=>s.route===route&&s.value['@type']==='Product')?.value;
  assert.equal($('#product-modal-title').text(),product.name);assert.equal($('#product-modal-desc').text(),product.description);assert.equal(schema.name,product.name);assert.equal(schema.description,product.description);assert.ok(!schema.offers);
 }
}
await fs.writeFile(new URL('discovery-links.json',dir),JSON.stringify({badLinks,external:[...external],images:assets.size},null,2));assert.deepEqual(badLinks,[]);
const queue=[...assets],imageResults=[];let next=0;
await Promise.all(Array.from({length:6},async()=>{while(next<queue.length){const asset=queue[next++],r=await fetch(base+asset);assert.equal(r.status,200,asset);assert.match(r.headers.get('content-type')||'',/^image\//,asset);imageResults.push({asset,status:r.status,type:r.headers.get('content-type')});await r.arrayBuffer();}}));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),noJs=[];
try{for(const width of [390,1440]){
 const c=await browser.newContext({javaScriptEnabled:false,viewport:{width,height:1000}}),p=await c.newPage();
 for(const route of ['/products/classic-micro-french/','/guides/measure-press-on-nails/','/collections/bridal-press-ons/','/about/','/lookbook/']){
  await p.goto(base+route,{waitUntil:'networkidle'});assert.equal(await p.locator('h1').count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);noJs.push({route,width,h1:await p.locator('h1').innerText()});
  if(route.startsWith('/products/')){assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);assert.ok(!/₹\d/.test(await p.locator('body').innerText()));}
 }
 await c.close();
}}finally{await browser.close();}
await fs.writeFile(new URL('hosted-discovery.json',dir),JSON.stringify({pages:documents.size,internalLinks:true,images:imageResults,structuredDataObjects:schemas.length,internalValidationOnly:true,noJs,externalLinksNotSubmittedOrAuthenticated:[...external]},null,2));
console.log(JSON.stringify({pages:documents.size,internalLinks:true,images:imageResults.length,structuredDataObjects:schemas.length,noJs:noJs.length}));
