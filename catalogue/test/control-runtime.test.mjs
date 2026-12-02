import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {signingMessage} from '../control/auth.mjs';
import {validateSnapshot} from '../model.mjs';
test('real workerd SQLite RPC enforces roles, renewals, replay, withdrawal and persistence',async()=>{
 const operator=generateKeyPairSync('ed25519'),publisher=generateKeyPairSync('ed25519');
 const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/catalogue-public.json',import.meta.url)));
 let calls=0,unavailable=false;
 const snapshot=()=>validateSnapshot({...structuredClone(fixture),verifiedAt:new Date().toISOString()});
 const harness={type:'ESModule',path:fileURLToPath(new URL('../control/test-entry.mjs',import.meta.url)),contents:"import worker from './worker.mjs';export {CatalogueControl} from './worker.mjs';export default {async fetch(r,e){if(new URL(r.url).pathname==='/probe-private'){try{await e.CONTROL.getByName('nailsbydivya:staging').change('resume',{});return Response.json({denied:false});}catch{return Response.json({denied:true});}}return worker.fetch(r,e);}};"};
 const options={name:'catalogue-control-fixture',modules:[harness,...['control/worker.mjs','control/state.mjs','control/auth.mjs','model.mjs'].map(p=>({type:'ESModule',path:fileURLToPath(new URL('../'+p,import.meta.url))}))],
  compatibilityDate:'2026-11-11',compatibilityFlags:['nodejs_compat'],
  durableObjects:{CONTROL:{className:'CatalogueControl',useSQLite:true,unsafeUniqueKey:'catalogue-control-fixture'}},
  isolatedResourcePersistencePath:path.resolve('.cleanup-verification/phase2c/sqlite-'+randomUUID()),
  bindings:{OPERATOR_PUBLIC_KEY:operator.publicKey.export({type:'spki',format:'der'}).toString('base64'),PUBLISHER_PUBLIC_KEY:publisher.publicKey.export({type:'spki',format:'der'}).toString('base64'),AUTH_KEY_EXPIRES_AT:new Date(Date.now()+3600000).toISOString()},
  outboundService:async request=>{
   calls++;if(unavailable)return new Response('unavailable',{status:503});
   if(new URL(request.url).pathname==='/api/products/publication')return Response.json(snapshot());
   return Response.json({revision:snapshot().revision,artifactId:'a'.repeat(64),origin:'https://seo-phase2c-publication.nailsbydivya-staging.pages.dev',routes:{}});
  }};
 const runtimeOptions=()=>({...convertV4MiniflareOptions(options),resourcePersistencePath:options.isolatedResourcePersistencePath,isolatedResourcePersistencePath:options.isolatedResourcePersistencePath});
 let mf=new Miniflare(runtimeOptions());
 async function send(path,role,key,value={},reuse=null){
  const body=JSON.stringify(value),stamp=String(Date.now()),nonce=reuse?.nonce||randomUUID();
  const r=new Request('https://fixture.test'+path,{method:'POST',body});
  const headers=reuse?.headers||{'X-Publication-Role':role,'X-Publication-Time':stamp,'X-Publication-Nonce':nonce,'X-Publication-Signature':sign(null,await signingMessage(r,body,stamp,nonce),key).toString('base64')};
  const response=await mf.dispatchFetch(r.url,{method:'POST',body,headers});return {status:response.status,body:await response.json(),nonce,headers};
 }
 try {
  const lease=(await send('/publish/acquire','publisher',publisher.privateKey)).body;
  const observed=await send('/publish/snapshot','publisher',publisher.privateKey,lease);assert.equal(observed.status,200);
  const activated=await send('/publish/activate','publisher',publisher.privateKey,{...lease,revision:observed.body.snapshot.revision,artifactId:'a'.repeat(64),previewUrl:'https://aaaaaaaa.nailsbydivya-staging.pages.dev'});assert.equal(activated.status,200);
  await send('/publish/release','publisher',publisher.privateKey,lease);
  const event=await send('/publish/event','publisher',publisher.privateKey,{id:'one-event'});assert.equal(event.body.status,'renewed');
  const after=calls;assert.equal((await send('/publish/event','publisher',publisher.privateKey,{id:'one-event'})).body.status,'duplicate');assert.equal(calls,after);
  assert.equal((await send('/publish/event','publisher',publisher.privateKey,{id:'one-event'},event)).status,409);
  assert.equal((await send('/ops/withdraw','publisher',publisher.privateKey,{expectedEpoch:0})).status,403);
  assert.equal((await send('/ops/withdraw','operator',operator.privateKey,{expectedEpoch:0})).status,200);
  assert.equal((await mf.dispatchFetch('https://fixture.test/commercial-status').then(r=>r.json())).state,'withdrawn');
  assert.equal((await send('/publish/reconcile','publisher',publisher.privateKey)).status,409);
  await send('/ops/resume','operator',operator.privateKey,{expectedEpoch:1});
  assert.equal((await mf.dispatchFetch('https://fixture.test/commercial-status').then(r=>r.json())).eligible,false);
  unavailable=true;assert.equal((await send('/publish/reconcile','publisher',publisher.privateKey)).status,503);
  assert.equal((await mf.dispatchFetch('https://fixture.test/commercial-status').then(r=>r.json())).eligible,false);
  assert.equal((await mf.dispatchFetch('https://fixture.test/probe-private').then(r=>r.json())).denied,true);
  const status=await send('/ops/status','operator',operator.privateKey);assert.ok(status.body.metrics.collectionFailures);
  await mf.dispose();mf=new Miniflare(runtimeOptions());
  const restored=await send('/ops/status','operator',operator.privateKey);assert.equal(restored.body.epoch,2);assert.ok(restored.body.metrics.collectionFailures);
 } finally {await mf.dispose();}
});
