// Read-only, wall-clock observation. Never changes Date, source prices or leases.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
const base='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev',dir='.cleanup-verification/phase2c';
const start=Date.now(),end=start+4500000,events=[];
let sawExpiry=false,sawRecovery=false,previous=null;
const record=async event=>{events.push({at:new Date().toISOString(),...event});await fs.writeFile(dir+'/expiry-recovery-observation.json',JSON.stringify({startedAt:new Date(start).toISOString(),elapsedMs:Date.now()-start,sawExpiry,sawRecovery,events},null,2));};
while(Date.now()<end){
 try {
  const r=await fetch(base+'/commercial-status?nonce='+crypto.randomUUID(),{cache:'no-store',signal:AbortSignal.timeout(10000)}),status=await r.json();
  if(status.state!==previous){await record({type:'state',status});previous=status.state;}
  if(!status.eligible&&!sawExpiry&&status.state==='expired'){
   const response=await fetch(base+'/products/classic-micro-french/'),body=await response.text(),$=load(body);
   const product=$('script[type="application/ld+json"]').toArray().map(n=>JSON.parse($(n).text())).find(n=>n['@type']==='Product');
   assert.equal(response.status,200);assert.equal(product.offers,undefined);assert.match($('#product-modal-price').text(),/refreshed/);
   assert.ok($('#product-modal-add-bag').attr('disabled')!==undefined);
   const feed=await fetch(base+'/catalogue-public.json'),sitemap=await fetch(base+'/sitemap.xml').then(r=>r.text());
   assert.equal(feed.status,503);assert.equal((sitemap.match(/\/products\//g)||[]).length,20);
   await fs.writeFile(dir+'/expired-response.html',body);sawExpiry=true;await record({type:'expired_http',page:200,offers:false,feed:503,sitemapProducts:20});
  }
  if(sawExpiry&&status.eligible){
   const response=await fetch(base+'/products/classic-micro-french/'),body=await response.text(),$=load(body);
   const product=$('script[type="application/ld+json"]').toArray().map(n=>JSON.parse($(n).text())).find(n=>n['@type']==='Product');
   assert.equal(response.status,200);assert.ok(product.offers);assert.ok(Number(product.offers.price)>0);
   await fs.writeFile(dir+'/recovered-response.html',body);sawRecovery=true;await record({type:'recovered_http',page:200,offerPrice:product.offers.price,status});break;
  }
 } catch(error){await record({type:'observation_error',message:error.message.slice(0,100)});}
 await new Promise(resolve=>setTimeout(resolve,10000));
}
if(!sawExpiry||!sawRecovery){await record({type:'incomplete'});process.exitCode=1;}
