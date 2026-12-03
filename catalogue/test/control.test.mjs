import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,transition,commercialStatus,operatorStatus} from '../control/state.mjs';
import {generateKeyPairSync,sign,randomUUID,createHmac} from 'node:crypto';
import {authenticate,signingMessage,authenticateHint} from '../control/auth.mjs';
const A='a'.repeat(64),B='b'.repeat(64),artifact='c'.repeat(64),t=Date.now();
function machine(){let state=initialState();return {run(action,args={},now=t){const r=transition(state,action,args,now);state=r.state;return r.result;},get state(){return state;}};}
function bootstrap(m){const lease=m.run('acquire',{token:'first'});m.run('observe',{...lease,revision:A,verifiedAt:new Date(t).toISOString()});m.run('activate',{...lease,revision:A,artifactId:artifact,routes:{ONE:{sku:'ONE',slug:'one',status:'published'}}});m.run('release',lease);return lease;}
test('three no-change cycles renew exact revision without deployment or lastmod mutation',()=>{
 const m=machine();bootstrap(m);const original=m.state.active.artifactId;
 for(let i=1;i<=3;i++){const now=t+i*300000,l=m.run('acquire',{token:'cycle-'+i},now);assert.equal(m.run('observe',{...l,revision:A,verifiedAt:new Date(now).toISOString()},now).deploymentRequired,false);m.run('release',l,now);}
 assert.equal(m.state.active.artifactId,original);assert.equal(m.state.metrics.lastSuccessfulDeployment,t);
});
test('B never renews A; failed replacement and old export cannot extend A',()=>{
 const m=machine();bootstrap(m);const expiry=m.state.active.expiresAt,l=m.run('acquire',{token:'change'},t+1000);
 assert.equal(m.run('observe',{...l,revision:B,verifiedAt:new Date(t+1000).toISOString()},t+1000).deploymentRequired,true);
 assert.equal(m.state.active.expiresAt,expiry);assert.equal(commercialStatus(m.state,t+1000).eligible,false);
 m.run('failure',{kind:'verificationFailures'},t+1000);
 assert.throws(()=>m.run('observe',{...l,revision:A,verifiedAt:new Date(t).toISOString()},t+1000),/OUT_OF_ORDER/);
 assert.throws(()=>m.run('activate',{...l,revision:A,artifactId:artifact},t+1000),/UNVERIFIED/);
});
test('concurrent publishers, expired leases and emergency epochs fence delayed jobs',()=>{
 const m=machine();const l=bootstrap(m),a=m.run('acquire',{token:'owner'});
 assert.throws(()=>m.run('acquire',{token:'competitor'}),/BUSY/);
 m.run('withdraw',{expectedEpoch:0});assert.equal(commercialStatus(m.state).state,'withdrawn');
 assert.throws(()=>m.run('observe',{...a,revision:A,verifiedAt:new Date().toISOString()}),/EPOCH_CHANGED/);
 m.run('resume',{expectedEpoch:1});assert.equal(commercialStatus(m.state).eligible,false);
 assert.throws(()=>m.run('activate',{...l,revision:A,artifactId:artifact}),/EPOCH_CHANGED/);
});
test('expiry, unavailable storage records and promotion boundaries fail closed',()=>{
 const m=machine();bootstrap(m);assert.equal(commercialStatus(m.state,t+3600000).state,'expired');
 const broken=structuredClone(m.state);delete broken.active.artifactId;assert.equal(commercialStatus(broken).eligible,false);
 const l=m.run('acquire',{token:'boundary'},t+1000);m.run('observe',{...l,revision:A,verifiedAt:new Date(t+1000).toISOString(),validUntil:new Date(t+5000).toISOString()},t+1000);
 assert.equal(commercialStatus(m.state,t+5000).state,'expired');
 assert.ok(operatorStatus(m.state,t+3600000).warnings.includes('APPROACHING_EXPIRY'));
});
test('replayed hints/nonces are bounded and do not execute duplicate work',()=>{
 const m=machine();assert.equal(m.run('event',{id:'one'}).duplicate,undefined);assert.equal(m.run('event',{id:'one'}).deferred,true);
 assert.equal(m.run('event',{id:'one'},t+30000).deferred,undefined);
 m.run('eventComplete',{id:'one'});assert.equal(m.run('event',{id:'one'}).duplicate,true);
 m.run('nonce',{nonce:'one'});assert.throws(()=>m.run('nonce',{nonce:'one'}),/REPLAY/);
});
test('activation cannot erase published URL history; known changed data prevents unsafe rollback',()=>{
 const m=machine();bootstrap(m);const l=m.run('acquire',{token:'rollback'},t+1000);
 m.run('observe',{...l,revision:A,verifiedAt:new Date(t+1000).toISOString(),renew:false},t+1000);
 assert.throws(()=>m.run('activate',{...l,revision:A,artifactId:artifact,routes:{}},t+1000),/LOST_ROUTE/);
 assert.equal(m.state.active.verifiedAt,new Date(t).toISOString());
});
test('Ed25519 role-bound staging signatures reject tampering, expiry and key reuse after rotation',async()=>{
 const pair=generateKeyPairSync('ed25519'),body='{}',nonce=randomUUID(),stamp=String(Date.now());
 const base=new Request('https://staging.example/publish/reconcile',{method:'POST',body});
 const signature=sign(null,await signingMessage(base,body,stamp,nonce),pair.privateKey).toString('base64');
 const request=new Request(base,{headers:{'X-Publication-Role':'publisher','X-Publication-Time':stamp,'X-Publication-Nonce':nonce,'X-Publication-Signature':signature}});
 const env={PUBLISHER_PUBLIC_KEY:pair.publicKey.export({format:'der',type:'spki'}).toString('base64'),AUTH_KEY_EXPIRES_AT:new Date(Date.now()+60000).toISOString()};
 assert.equal((await authenticate(request,body,env)).role,'publisher');
 await assert.rejects(()=>authenticate(request,'{"price":1}',env));
 await assert.rejects(()=>authenticate(request,body,env,Date.now()+120000));
 const replacement=generateKeyPairSync('ed25519');
 await assert.rejects(()=>authenticate(request,body,{...env,PUBLISHER_PUBLIC_KEY:replacement.publicKey.export({format:'der',type:'spki'}).toString('base64')}));
});
test('backend hints are signed, time bounded, role limited and independent of operator credentials',async()=>{
 const body=JSON.stringify({id:'synthetic-hint',type:'catalogue.changed',timestamp:new Date().toISOString(),price:1,branch:'untrusted'}),secret='fixture-only-secret';
 const signature=createHmac('sha256',secret).update(body).digest('hex');
 const request=new Request('https://stage.test/backend/hint',{method:'POST',headers:{'X-Catalogue-Signature':signature},body});
 assert.equal((await authenticateHint(request,body,{BACKEND_HINT_SECRET:secret})).id,'synthetic-hint');
 await assert.rejects(()=>authenticateHint(request,body+' ',{BACKEND_HINT_SECRET:secret}));
 await assert.rejects(()=>authenticateHint(request,body,{BACKEND_HINT_SECRET:secret},Date.now()+600000));
 await assert.rejects(()=>authenticateHint(request,body,{}));
});
test('bounded scheduler cannot turn into a keep-alive or survive an emergency epoch change',()=>{
 const m=machine();bootstrap(m);m.run('schedule',{expectedEpoch:0,intervalMs:300000,maxRuns:3,until:t+1500000});
 for(let i=0;i<3;i++)m.run('scheduledResult',{renewed:true},t+(i+1)*300000);
 assert.equal(m.state.schedule.attempts,3);assert.equal(m.state.schedule.successes,3);
 m.run('withdraw',{expectedEpoch:0});assert.equal(m.state.schedule,null);
 assert.throws(()=>m.run('schedule',{expectedEpoch:0,intervalMs:300000,maxRuns:100,until:t+86400000}),/EPOCH_CHANGED|INVALID_OBSERVATION/);
});

test('missed hint and verification timing warnings do not renew data; recovery alarm is one shot',()=>{
 const m=machine();bootstrap(m);m.run('event',{id:'pending'});
 const status=operatorStatus(m.state,t+46*60000);
 assert.ok(status.warnings.includes('SIGNED_HINT_PENDING_OVER_TARGET'));
 assert.ok(status.warnings.includes('RECONCILIATION_INACTIVE'));
 assert.ok(status.warnings.includes('APPROACHING_EXPIRY'));
 assert.equal(m.state.active.verifiedAt,new Date(t).toISOString());
 assert.throws(()=>m.run('recoverySchedule',{expectedEpoch:0,runAt:t+4000000}),/INVALID_OBSERVATION/);
 m.run('recoverySchedule',{expectedEpoch:0,runAt:t+3600000});
 assert.equal(m.state.schedule.maxRuns,1);assert.equal(m.state.schedule.intervalMs,0);
 assert.throws(()=>m.run('recoverySchedule',{expectedEpoch:0,runAt:t+3600001}),/OBSERVATION_IN_PROGRESS/);
 m.run('withdraw',{expectedEpoch:0});assert.equal(m.state.schedule,null);
});
