import {createHmac,timingSafeEqual} from 'node:crypto';
import {readFile,writeFile,mkdir,open,rename,unlink} from 'node:fs/promises';
import {validateSnapshot} from './model.mjs';
export function verifyEvent(body,signature,secret,now=Date.now()) {
  if(!secret||body.length>2048||!/^[a-f0-9]{64}$/.test(signature||''))throw Error('Invalid event signature');
  const expected=createHmac('sha256',secret).update(body).digest();
  if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))throw Error('Invalid event signature');
  const event=JSON.parse(body);
  if(typeof event.id!=='string'||event.id.length>100||event.type!=='catalogue.changed'||Math.abs(now-Date.parse(event.timestamp))>300000||!Number.isFinite(Date.parse(event.timestamp)))throw Error('Invalid or expired event');
  return event;
}
export class FileStore {
  constructor(directory){this.directory=directory;}
  async lease(){await mkdir(this.directory,{recursive:true});try{const f=await open(this.directory+'/lock','wx');await f.writeFile(JSON.stringify({pid:process.pid,at:new Date().toISOString()}));return async()=>{await f.close();await unlink(this.directory+'/lock');};}catch(e){if(e.code==='EEXIST')throw Error('Publication already running; reconciliation will retry');throw e;}}
  async read(){try{return JSON.parse(await readFile(this.directory+'/state.json','utf8'));}catch(e){if(e.code==='ENOENT')return {};throw e;}}
  async write(state){const file=this.directory+'/state.json.tmp';await writeFile(file,JSON.stringify(state,null,2));await rename(file,this.directory+'/state.json');}
}
export async function publish({store,collect,build,deploy,event,readActive,now=()=>Date.now()}) {
  const release=await store.lease();let state;
  try {
    state=await store.read();
    if(readActive){const remote=await readActive();if(remote&&(!state.active||Date.parse(remote.verifiedAt)>Date.parse(state.active.verifiedAt)))state.active=remote;}
    if(event&&state.events?.includes(event.id)) return {status:'duplicate',revision:state.active?.revision};
    const snapshot=validateSnapshot(await collect(),now());
    if(state.active&&Date.parse(snapshot.verifiedAt)<Date.parse(state.active.verifiedAt))throw Error('Out-of-order source snapshot rejected');
    const candidate=await build(snapshot,state.active||{});
    if(Date.parse(candidate.manifest.expiresAt)<=now())throw Error('Candidate expired during build');
    // deploy must return only after remote revision + HTTP verification, not acceptance/queueing.
    const outcome=await deploy(candidate);
    if(outcome.revision!==candidate.manifest.revision||outcome.verified!==true)throw Error('Deployment verification failed');
    const previous=state.active;
    state={active:candidate.manifest,previous,events:[...(state.events||[]),...(event?[event.id]:[])].slice(-200),history:[...(state.history||[]),{status:'published',at:new Date(now()).toISOString(),revision:candidate.manifest.revision,deployment:outcome.id}].slice(-100)};
    await store.write(state);
    return {status:'published',...outcome};
  } catch(e){if(state)await store.write({...state,history:[...(state.history||[]),{status:'failed',at:new Date(now()).toISOString(),reason:String(e.message).slice(0,200)}].slice(-100)});throw e;}
  finally {await release();}
}
export async function validateRollback(candidate,currentSnapshot,now=Date.now()) {
  const current=validateSnapshot(currentSnapshot,now);
  if(candidate.manifest.revision!==current.revision||Date.parse(candidate.manifest.expiresAt)<=now)throw Error('Rollback would advertise stale commercial data');
  return candidate;
}
export async function rollbackPublication({store,candidate,collect,deploy,now=()=>Date.now()}) {
  const release=await store.lease();
  try {
    const state=await store.read();await validateRollback(candidate,await collect(),now());
    for(const [sku,r]of Object.entries(state.active?.routes||{}))if(candidate.manifest.routes[sku]?.slug!==r.slug||candidate.manifest.routes[sku]?.status!==r.status)throw Error('Rollback would lose route identity or retirement history');
    const result=await deploy(candidate);if(!result.verified||result.revision!==candidate.manifest.revision)throw Error('Rollback verification failed');
    await store.write({...state,previous:state.active,active:candidate.manifest,history:[...(state.history||[]),{status:'rolled_back',at:new Date(now()).toISOString(),deployment:result.id}].slice(-100)});
    return result;
  } finally {await release();}
}
