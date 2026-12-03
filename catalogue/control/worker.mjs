import {DurableObject} from 'cloudflare:workers';
import {initialState,transition,commercialStatus,operatorStatus} from './state.mjs';
import {authenticate,authenticateHint,boundedJson} from './auth.mjs';
import {validateSnapshot} from '../model.mjs';
const endpoint='https://nailsbydivya-staging-api.onrender.com/api/products/publication';
const responseHeaders={'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:responseHeaders});
async function collect(){
  try {
  const r=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(90000)});
  if(!r.ok)throw Error('COLLECTION_FAILED');
  return validateSnapshot((await boundedJson(r,262144)).value);
  } catch {throw Error('COLLECTION_FAILED');}
}
export class CatalogueControl extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS publication_state (id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL)');
    ctx.storage.sql.exec('INSERT OR IGNORE INTO publication_state(id,body) VALUES(1,?)',JSON.stringify(initialState()));
  }
  #read(){return JSON.parse(this.ctx.storage.sql.exec('SELECT body FROM publication_state WHERE id=1').one().body);}
  #change(action,args){return this.ctx.storage.transactionSync(()=>{
    const {state,result}=transition(this.#read(),action,args);
    this.ctx.storage.sql.exec('UPDATE publication_state SET body=? WHERE id=1',JSON.stringify(state));return result;
  });}
  status(){return commercialStatus(this.#read());}
  async #observe(lease,renew=true){
    const snapshot=await collect();
    const result=this.#change('observe',{...lease,renew,revision:snapshot.revision,verifiedAt:snapshot.verifiedAt,validUntil:snapshot.commercialValidUntil});
    return {snapshot,...result};
  }
  async #reconcile(){
    let lease,collected=false;
    try {
      lease=this.#change('acquire',{token:crypto.randomUUID()});const result=await this.#observe(lease);
      collected=true;
      if(result.deploymentRequired&&!await this.#dispatch(result.snapshot.revision))throw Error('PUBLISHER_NOT_CONFIGURED');
      return {status:result.status,deploymentRequired:result.deploymentRequired};
    } catch(error){
      if(!collected&&!['BUSY','WITHDRAWN'].some(x=>error.message.includes(x))){this.#change('failure',{kind:'collectionFailures'});throw Error('RECONCILIATION_FAILED');}
      throw error;
    } finally {if(lease)try{this.#change('release',lease);}catch{}}
  }
  async #dispatch(revision){
    const before=this.#read(),last=before.metrics.lastDispatch;
    if(last?.revision===revision&&last.epoch===before.epoch&&Date.now()-last.at<300000)return true;
    if(this.env.STAGING_DISPATCH_TOKEN)try {
      const r=await fetch('https://api.github.com/repos/hersraghav93-png/nailsbydivya-staging-publication/dispatches',{
        method:'POST',headers:{Authorization:'Bearer '+this.env.STAGING_DISPATCH_TOKEN,'User-Agent':'nbd-staging-publication','Accept':'application/vnd.github+json','Content-Type':'application/json'},
        body:JSON.stringify({event_type:'nbd-catalogue-changed',client_payload:{revision,epoch:before.epoch}}),signal:AbortSignal.timeout(10000)});
      if(r.ok){this.#change('dispatchSuccess',{revision});return true;}
    } catch {}
    this.#change('failure',{kind:'dispatchFailures'});return false;
  }
  async #event(id){
    const event=this.#change('event',{id});
    if(event.duplicate)return {status:'duplicate'};
    if(event.deferred)return {status:'pending',retryAfterSeconds:30};
    const result=await this.#reconcile();this.#change('eventComplete',{id});return result;
  }
  // A Pages namespace binding grants only safe reads or signed commands.
  // All state transitions and private history remain encapsulated.
  async command(envelope){
    try {
      if(typeof envelope.body!=='string'||envelope.body.length>4096)throw Error('BODY_TOO_LARGE');
      const request=new Request(envelope.url,{method:'POST',headers:envelope.headers,body:envelope.body});
      const path=new URL(request.url).pathname;
      if(path==='/backend/hint'){
        const event=await authenticateHint(request,envelope.body,this.env);
        return {status:200,value:await this.#event(event.id)};
      }
      const identity=await authenticate(request,envelope.body,this.env);
      this.#change('nonce',{nonce:identity.nonce});
      const value=JSON.parse(envelope.body||'{}');
      if(['/ops/status','/ops/withdraw','/ops/resume','/ops/schedule','/ops/recovery-observation'].includes(path)){
        if(identity.role!=='operator')return {status:403,value:{error:'Forbidden'}};
        if(path==='/ops/status')return {status:200,value:operatorStatus(this.#read())};
        if(path==='/ops/schedule'){
          this.#change('schedule',{...value,intervalMs:300000,maxRuns:3});
          await this.ctx.storage.setAlarm(Date.now()+300000);
          return {status:200,value:{status:'bounded_observation_scheduled',maximumRuns:3}};
        }
        if(path==='/ops/recovery-observation'){
          this.#change('recoverySchedule',{expectedEpoch:value.expectedEpoch,runAt:value.runAt});
          await this.ctx.storage.setAlarm(value.runAt);
          return {status:200,value:{status:'one_shot_recovery_scheduled',maximumRuns:1,runAt:value.runAt}};
        }
        const result=this.#change(path.endsWith('withdraw')?'withdraw':'resume',{expectedEpoch:value.expectedEpoch});
        await this.ctx.storage.deleteAlarm();return {status:200,value:result};
      }
      if(identity.role!=='publisher')return {status:403,value:{error:'Forbidden'}};
      let result;
      if(path==='/publish/reconcile')result=await this.#reconcile();
      else if(path==='/publish/event'){
        if(typeof value.id!=='string'||value.id.length>100)throw Error('INVALID_EVENT');
        result=await this.#event(value.id);
      } else if(path==='/publish/acquire')result=this.#change('acquire',{token:crypto.randomUUID()});
      else if(path==='/publish/release')result=this.#change('release',value);
      else if(path==='/publish/snapshot')result=await this.#observe(value,value.prepare!==true);
      else if(path==='/publish/activate'){
        const current=await this.#observe(value,false);
        if(current.snapshot.revision!==value.revision)throw Error('CATALOGUE_CHANGED');
        const url=new URL(value.previewUrl);
        if(url.protocol!=='https:'||!(/^[a-f0-9]{8}\.nailsbydivya-staging\.pages\.dev$/.test(url.hostname)))throw Error('INVALID_PREVIEW');
        const r=await fetch(url.origin+'/publication-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
        if(!r.ok)throw Error('VERIFICATION_FAILED');const m=await r.json();
        if(m.artifactId!==value.artifactId||m.revision!==value.revision||m.origin!=='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev')throw Error('VERIFICATION_FAILED');
        result=this.#change('activate',{...value,routes:m.routes});
      } else return {status:404,value:{error:'Not found'}};
      return {status:200,value:result};
    } catch(error){
      if(String(error.message).includes('VERIFICATION_FAILED'))this.#change('failure',{kind:'verificationFailures'});
      if(String(error.message).includes('COLLECTION_FAILED'))this.#change('failure',{kind:'collectionFailures'});
      console.warn(JSON.stringify({event:'publication_request_failed',code:String(error.code||error.message).split('\n')[0].slice(0,60)}));
      const status=/AUTH_NOT_CONFIGURED|PUBLISHER_NOT_CONFIGURED|RECONCILIATION_FAILED|COLLECTION_FAILED/.test(error.message)?503:error.message.includes('SIGNATURE')?401:error.message.includes('RATE_LIMIT')?429:409;
      return {status,value:{error:status===401?'Unauthorized':status===503?'Automation not configured':'Request could not be completed'}};
    }
  }
  async alarm(){
    const before=this.#read(),schedule=before.schedule;
    if(!schedule||before.withdrawn||schedule.epoch!==before.epoch||schedule.attempts>=schedule.maxRuns||Date.now()>=schedule.until)return;
    let renewed=false;try {renewed=(await this.#reconcile()).status==='renewed';}catch{}
    try {this.#change('scheduledResult',{renewed});}catch{return;}
    const next=this.#read().schedule;
    if(next&&next.intervalMs>0&&next.attempts<next.maxRuns&&Date.now()+next.intervalMs<next.until)await this.ctx.storage.setAlarm(Date.now()+next.intervalMs);
  }
}
export default {async fetch(request,env){
  try {
    const control=env.CONTROL.getByName('nailsbydivya:staging',{locationHint:'apac'}),path=new URL(request.url).pathname;
    if(path==='/commercial-status'&&request.method==='GET')return json(await control.status());
    if(request.method!=='POST')return json({error:'Not found'},404);
    const {body}=await boundedJson(request);
    const result=await control.command({url:request.url,body,headers:Object.fromEntries(request.headers)});
    return json(result.value,result.status);
  } catch {return json({error:'Coordinator unavailable'},503);}
}};
