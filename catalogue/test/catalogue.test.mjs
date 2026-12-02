import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHmac} from 'node:crypto';
import {generate} from '../render.mjs';
import {serve} from '../router.mjs';
import {validateSnapshot,advanceRegistry} from '../model.mjs';
import {publish,verifyEvent,validateRollback,rollbackPublication} from '../publication.mjs';
import {handleHint} from '../hint.mjs';
import {verifyHosted} from '../verify-publication.mjs';
const captured=JSON.parse(fs.readFileSync(new URL('./fixtures/catalogue-public.json',import.meta.url)));
const policy=JSON.parse(fs.readFileSync(new URL('../policy.json',import.meta.url)));
const template=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const fixture=()=>({...structuredClone(captured),verifiedAt:new Date().toISOString()});
const build=(s,previous={})=>generate(s,{template,files:{},policy,previous,origin:'https://stage.example',staging:true});
test('same validated snapshot generates deterministic documents and hashes',()=>{const s=fixture();assert.deepEqual(build(s),build(s));});
test('all 20 genuine products have HTML, matching schema prices, photographs, canonicals and breadcrumbs',async()=>{
 const s=fixture(),p=build(s);assert.equal(s.products.length,20);
 for(const product of s.products){const path='/products/'+product.slug+'/';const r=await serve(new Request('https://stage.example'+path),p,()=>{throw Error('Unexpected network call');});assert.equal(r.status,200);const html=await r.text();assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.ok(html.includes(product.name));assert.ok(html.includes('"price":"'+product.effectivePrice.toFixed(2)+'"'));assert.ok(html.includes('BreadcrumbList'));assert.ok(html.includes(product.images[0].imageUrl));assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');}
});
test('missing/empty catalogue, bad price, incomplete images and slug collisions fail closed',()=>{
 for(const mutate of [s=>s.products=[],s=>s.products[0].effectivePrice=null,s=>s.products[0].images=[],s=>s.products[1].slug=s.products[0].slug]){const s=fixture();mutate(s);assert.throws(()=>build(s));}
});
test('publication identity is immutable across renames and retirement; unseen private products get no route',async()=>{
 const s=fixture(),a=build(s),sku=s.products[0].sku,slug=s.products[0].slug;
 s.products[0].name='Synthetic fixture rename';assert.equal(build(s,a.manifest).manifest.routes[sku].slug,slug);
 s.products[0].slug='different';assert.throws(()=>build(s,a.manifest));s.products[0].slug=slug;s.products.shift();
 const b=build(s,a.manifest);assert.equal((await serve(new Request('https://stage.example/products/'+slug+'/'),b)).status,410);
 assert.equal((await serve(new Request('https://stage.example/products/private-draft/'),b)).status,404);
});
test('expiry strips prices and Offer schema, disables purchase and omits product sitemap entries without a backend',async()=>{
 const s=fixture(),p=build(s),path='/products/'+s.products[0].slug+'/',now=Date.parse(p.manifest.expiresAt)+1;
 const r=await serve(new Request('https://stage.example'+path),p,()=>{throw Error('No backend allowed');},now);const html=await r.text();assert.ok(html.includes('Price being refreshed'));assert.ok(!html.includes('"@type":"Offer"'));assert.match(html,/id="product-modal-add-bag"[^>]*disabled[^>]*hidden/);
 const sitemap=await serve(new Request('https://stage.example/sitemap.xml'),p,undefined,now);assert.ok(!(await sitemap.text()).includes('/products/'));
});
test('unavailable products have no Offers; active sitemap excludes account/admin/retired routes',()=>{
 const s=fixture();s.products[0].isAvailable=false;const p=build(s);assert.ok(!p.documents['/products/'+s.products[0].slug+'/'].includes('"@type":"Offer"'));assert.ok(!p.documents['/sitemap.xml'].includes('account'));assert.ok(!p.documents['/sitemap.xml'].includes('electric-lavender'));
});
test('unchanged content retains lastmod; actual price/availability changes update page semantics',()=>{
 const s=fixture(),a=build(s);s.verifiedAt=new Date(Date.now()+1000).toISOString();const b=build(s,a.manifest);assert.deepEqual(a.manifest.pages,b.manifest.pages);
 s.products[0].basePrice+=100;s.products[0].isAvailable=false;const c=build(s,b.manifest);const path='/products/'+s.products[0].slug+'/';assert.notEqual(c.manifest.pages[path].semantic,b.manifest.pages[path].semantic);
});
test('index, legacy SKU and trailing-slash compatibility use canonical redirects and retired links are 410',async()=>{
 const p=build(fixture());for(const [url,status]of [['/index.html',308],['/?set=WORK-002&from=divv',308],['/products/classic-micro-french',308],['/?set=PAR-009',410],['/not-real',404]])assert.equal((await serve(new Request('https://stage.example'+url),p)).status,status);
});
test('public projection never exports unknown/internal fields',()=>{const s=fixture();s.products[0].privateNotes='secret';assert.equal(validateSnapshot(s).products[0].privateNotes,undefined);});
function memory(){let state={},locked=false;return {read:async()=>state,write:async s=>state=structuredClone(s),lease:async()=>{if(locked)throw Error('locked');locked=true;return()=>{locked=false;};},get:()=>state};}
test('duplicate hints are idempotent, stale source is rejected, failed builds/deploys retain active catalogue',async()=>{
 const store=memory(),s=fixture();let deployments=0;
 const opts={store,collect:async()=>s,build,deploy:async p=>({revision:p.manifest.revision,verified:true,id:String(++deployments)}),event:{id:'one'}};
 await publish(opts);assert.equal((await publish(opts)).status,'duplicate');assert.equal(deployments,1);const active=store.get().active;
 await assert.rejects(()=>publish({...opts,event:{id:'two'},collect:async()=>{throw Error('upstream unavailable');}}));assert.deepEqual(store.get().active,active);
 await assert.rejects(()=>publish({...opts,event:{id:'two'},build:()=>{throw Error('build failure');}}));assert.deepEqual(store.get().active,active);
 await assert.rejects(()=>publish({...opts,event:{id:'two'},deploy:async()=>({verified:false})}));assert.deepEqual(store.get().active,active);
 const old=fixture();old.verifiedAt=new Date(Date.parse(s.verifiedAt)-1000).toISOString();await assert.rejects(()=>publish({...opts,event:{id:'older'},collect:async()=>old}));
});
test('concurrent publications cannot overwrite one another; reconciliation repairs missed hints',async()=>{
 const store=memory(),s=fixture();let resolve;const wait=new Promise(r=>resolve=r);
 const opts={store,collect:async()=>{await wait;return s;},build,deploy:async p=>({revision:p.manifest.revision,verified:true,id:'test'})};
 const first=publish(opts);await new Promise(r=>setTimeout(r,10));await assert.rejects(()=>publish(opts));resolve();await first;
 s.products[0].isAvailable=false;await publish({...opts,collect:async()=>s});assert.equal(store.get().active.revision,build(s).manifest.revision);
});
test('price, availability, creation and removal publish atomically; safe rollback never resurrects old commercial data',async()=>{
 const s=fixture(),a=build(s);await validateRollback(a,s);s.products[0].basePrice+=100;const b=build(s,a.manifest);assert.notEqual(a.manifest.revision,b.manifest.revision);await assert.rejects(()=>validateRollback(a,s));
 s.products[0].isAvailable=false;assert.ok(!build(s).documents['/products/'+s.products[0].slug+'/'].includes('"@type":"Offer"'));
 const copy=structuredClone(s.products[0]);copy.sku='FIXTURE-ONLY';copy.slug='fixture-only';s.products.push(copy);assert.ok(build(s,a.manifest).documents['/products/fixture-only/']);s.products.pop();assert.ok(!build(s).documents['/products/fixture-only/']);
});
test('signed events reject tampering and expired signatures',()=>{
 const body=JSON.stringify({id:'fixture',type:'catalogue.changed',timestamp:new Date().toISOString()}),secret='synthetic-test-key';const sig=createHmac('sha256',secret).update(body).digest('hex');assert.equal(verifyEvent(body,sig,secret).id,'fixture');assert.throws(()=>verifyEvent(body+' ',sig,secret));assert.throws(()=>verifyEvent(body,sig,secret,Date.now()+600000));
});
test('edge hint validates bounded signed requests and dispatches only a fixed event',async()=>{
 const body=JSON.stringify({id:'fixture-edge',type:'catalogue.changed',timestamp:new Date().toISOString(),price:1,branch:'untrusted'}),key='synthetic-secret';
 const signature=createHmac('sha256',key).update(body).digest('hex'),env={PUBLICATION_WEBHOOK_SECRET:key,PUBLICATION_GITHUB_TOKEN:'fixture-token'};let sent;
 const request=()=>new Request('https://stage.example/__publication/hint',{method:'POST',headers:{'X-Catalogue-Signature':signature},body});
 const r=await handleHint(request(),env,Date.now(),async(url,options)=>{sent={url,payload:JSON.parse(options.body)};return new Response(null,{status:204});});
 assert.equal(r.status,202);assert.equal(sent.url,'https://api.github.com/repos/hersraghav93-png/nailsbydivya/dispatches');assert.deepEqual(sent.payload,{event_type:'catalogue-publication',client_payload:{id:'fixture-edge'}});
 assert.equal((await handleHint(request(),{})).status,503);
 assert.equal((await handleHint(new Request('https://stage.example',{method:'POST',body}),env)).status,401);
 assert.equal((await handleHint(request(),env,Date.now()+600000)).status,400);
});
test('backend-only modified timestamps do not fabricate sitemap changes',()=>{
 const s=fixture(),a=build(s);s.products[0].modifiedAt=new Date().toISOString();const b=build(s,a.manifest);assert.deepEqual(b.manifest.pages,a.manifest.pages);
});
test('rollback deploys and verifies a still-current artifact without resetting its age',async()=>{
 const store=memory(),s=fixture(),candidate=build(s);await store.write({active:candidate.manifest});let deployed=false;
 await rollbackPublication({store,candidate,collect:async()=>s,deploy:async p=>{deployed=true;return {revision:p.manifest.revision,verified:true,id:'rollback-fixture'};}});
 assert.equal(deployed,true);assert.equal(store.get().active.verifiedAt,s.verifiedAt);assert.equal(store.get().history[0].status,'rolled_back');
});
test('HTTP release gate validates actual generated HTML and rejects mismatched content',async()=>{
 const candidate=build(fixture());
 const fetcher=url=>serve(new Request(url),candidate,()=>{throw Error('Backend must not be called');});
 assert.equal((await verifyHosted('https://stage.example',candidate,fetcher)).verified,true);
 await assert.rejects(()=>verifyHosted('https://stage.example',candidate,async url=>String(url).includes('/products/')?new Response('<h1>Wrong product</h1>',{headers:{'X-Robots-Tag':'noindex, nofollow'}}):fetcher(url)));
});
test('malformed variant data cannot silently become a zero-priced adjustment',()=>{
 const s=fixture();s.products[0].variants=[{shape:'Almond',length:'Medium',sizingMode:'custom_or_preset',priceAdjustment:'invalid'}];assert.throws(()=>build(s),/Invalid public variant/);
});
test('bundled brand assets work and static-origin HTML fallbacks are rejected',async()=>{
 const p=build(fixture());p.assets={'/assets/brand.png':{base64:Buffer.from('fixture-bytes').toString('base64'),type:'image/png'}};
 const r=await serve(new Request('https://stage.example/assets/brand.png'),p);assert.equal(r.headers.get('content-type'),'image/png');assert.equal(await r.text(),'fixture-bytes');
 assert.equal((await serve(new Request('https://stage.example/assets/missing.webp'),p,async()=>new Response('<h1>Fallback</h1>',{headers:{'Content-Type':'text/html'}}))).status,404);
});
test('staging crawlers can see noindex and are never given an indexable response',async()=>{
 const p=build(fixture()),r=await serve(new Request('https://stage.example/robots.txt'),p);
 const robots=await r.text();assert.match(robots,/User-agent: Googlebot\nAllow: \//);assert.match(robots,/User-agent: OAI-SearchBot\nAllow: \//);assert.match(robots,/User-agent: \*\nDisallow: \//);assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
 for(const path of ['/', '/products/classic-micro-french/', '/missing'])assert.equal((await serve(new Request('https://stage.example'+path),p)).headers.get('x-robots-tag'),'noindex, nofollow');
});
