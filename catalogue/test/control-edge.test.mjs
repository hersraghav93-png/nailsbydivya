import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate} from '../render.mjs';
import {readCommercialState,serveControlled} from '../control/edge.mjs';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/catalogue-public.json',import.meta.url)));
const publication=()=>generate({...fixture,verifiedAt:new Date().toISOString()},{template:fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8'),files:{},policy:JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url))),origin:'https://stage.test',controlUrl:'https://nbd-catalogue-phase2c-staging.example.workers.dev'});
const good=p=>({eligible:true,state:'verified',revision:p.manifest.revision,artifactId:p.manifest.artifactId,epoch:0,verifiedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString(),checkedAt:new Date().toISOString()});
test('missing storage, mismatched revisions, cached status and expired leases suppress offers',async()=>{
 const p=publication();for(const mutate of [s=>s.revision='wrong',s=>s.artifactId='wrong',s=>s.expiresAt=new Date(0).toISOString(),s=>s.checkedAt=new Date(0).toISOString(),s=>s.eligible=false]){
  const s=good(p);mutate(s);assert.equal((await readCommercialState(p,async()=>Response.json(s,{headers:{'Cache-Control':'no-store'}}))).eligible,false);
 }
 assert.equal((await readCommercialState(p,async()=>Response.json(good(p),{headers:{'Age':'10','Cache-Control':'no-store'}}))).eligible,false);
 for(const age of ['invalid','-1'])assert.equal((await readCommercialState(p,async()=>Response.json(good(p),{headers:{'Age':age,'Cache-Control':'no-store'}}))).eligible,false);
 assert.equal((await readCommercialState(p,async()=>Response.json(good(p)))).eligible,false);
 assert.equal((await readCommercialState(p,async()=>{throw Error('Storage unavailable');})).eligible,false);
});
test('renewed state changes only freshness stamps, leaves sitemap and semantic content intact',async()=>{
 const p=publication(),before=structuredClone(p.manifest),state=good(p),binding={getByName:()=>({status:async()=>state})};
 const r=await serveControlled(new Request('https://stage.test/products/classic-micro-french/'),p,undefined,Date.now(),binding);
 const body=await r.text();assert.ok(body.includes('"@type":"Offer"'));assert.ok(body.includes('₹599'));assert.ok(!body.includes('__NBD_FRESH_'));
 assert.deepEqual(p.manifest,before);
 const xml=await serveControlled(new Request('https://stage.test/sitemap.xml'),p,()=>{throw Error('Sitemap must stay static');});assert.equal(await xml.text(),p.documents['/sitemap.xml']);
});
test('coordinator outage preserves informative HTML and sitemap while withdrawing feed and purchases',async()=>{
 const p=publication(),down=async()=>{throw Error('Down');};
 const r=await serveControlled(new Request('https://stage.test/products/classic-micro-french/'),p,down),body=await r.text();
 assert.equal(r.status,200);assert.ok(body.includes('Classic Micro French'));assert.ok(!body.includes('"@type":"Offer"'));assert.ok(body.includes('Price being refreshed'));
 assert.equal((await serveControlled(new Request('https://stage.test/catalogue-public.json'),p,down)).status,503);
});
