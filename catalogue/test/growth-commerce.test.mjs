import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const create=createRequire(import.meta.url)('../../growth-commerce.js');
const product=(sku='WORK-002',price=599)=>({sku,basePrice:1099,effectivePrice:price,isPromoApplied:price<1099,isAvailable:true});
function setup(fetchProduct){let time=1000;const timers=[],expired=[];return {cache:create({fetchProduct,allowed:['WORK-002','WORK-003'],now:()=>time,schedule:f=>timers.push(f),onExpire:s=>expired.push(s)}),setTime:n=>time=n,timers,expired};}
test('evergreen shopping is opt-in, deduplicates concurrent verification and never invents prices',async()=>{
 let calls=0;const s=setup(async()=>{calls++;return product();});assert.equal(s.cache.canBuy('WORK-002'),false);
 const [a,b]=await Promise.all([s.cache.verify('WORK-002'),s.cache.verify('WORK-002')]);assert.equal(calls,1);assert.deepEqual(a,b);assert.equal(a.effectivePrice,599);assert.equal(s.cache.canBuy('WORK-002'),true);
 await s.cache.verify('WORK-002');assert.equal(calls,1);await s.cache.verify('WORK-002',{force:true});assert.equal(calls,2);
 await assert.rejects(()=>s.cache.verify('PAR-009'),{status:404});
});
test('one-hour cached commercial expiry and a backwards clock fail closed',async()=>{
 const s=setup(async()=>product());await s.cache.verify('WORK-002');s.setTime(3601000);assert.equal(s.cache.canBuy('WORK-002'),false);assert.equal(s.expired.length,1);
 await s.cache.verify('WORK-002');s.setTime(100);assert.equal(s.cache.canBuy('WORK-002'),false);
});
test('invalidated delayed responses cannot restore commercial controls or clear a newer request',async()=>{
 const pending=[];const s=setup(()=>new Promise(resolve=>pending.push(resolve)));
 const old=s.cache.verify('WORK-002');await Promise.resolve();s.cache.invalidate('WORK-002');
 const next=s.cache.verify('WORK-002');await Promise.resolve();pending[1](product('WORK-002',799));await next;
 pending[0](product());await assert.rejects(()=>old,/superseded/);assert.equal(s.cache.peek('WORK-002').effectivePrice,799);
});
test('unavailable, malformed, missing and failed product responses never enable purchasing',async()=>{
 for(const response of [{...product(),isAvailable:false},{...product(),isArchived:true},{...product(),sku:'OTHER'},{...product(),effectivePrice:NaN},{...product(),isPromoApplied:false}]){
  const s=setup(async()=>response);try{await s.cache.verify('WORK-002');}catch{}assert.equal(s.cache.canBuy('WORK-002'),false);
 }
 const s=setup(async()=>{throw Object.assign(Error('not found'),{status:404});});await assert.rejects(()=>s.cache.verify('WORK-002'));assert.equal(s.cache.canBuy('WORK-002'),false);
});
test('a genuine slow connection can finish without extending the one-hour cache, but an over-limit reply cannot restore buying',async()=>{
 let slow;const a=setup(()=>new Promise(r=>slow=r));const pending=a.cache.verify('WORK-002');await Promise.resolve();a.setTime(26000);slow(product());await pending;assert.equal(a.cache.canBuy('WORK-002'),true);a.setTime(3626000);assert.equal(a.cache.canBuy('WORK-002'),false);
 let late;const b=setup(()=>new Promise(r=>late=r));const stale=b.cache.verify('WORK-002');await Promise.resolve();b.setTime(47000);late(product());await assert.rejects(()=>stale,/timed out/);assert.equal(b.cache.canBuy('WORK-002'),false);
});
