// Pure transitions shared by the SQLite coordinator and isolated tests.
// Every caller mutation is fenced; only the trusted collector supplies exports.
export const MAX_AGE_MS = 3600000;
const reject = code => { throw Object.assign(new Error(code), {code}); };
const revision = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const time = value => { const n=Date.parse(value); if(!Number.isFinite(n))reject('INVALID_TIME'); return n; };
export function initialState() {
  return {schemaVersion:1,epoch:0,withdrawn:false,fence:0,active:null,known:null,lease:null,
    events:[],nonces:[],history:[],metrics:{collectionFailures:0,dispatchFailures:0,verificationFailures:0}};
}
function audit(s,type,now,extra={}) {
  s.history.push({type,at:new Date(now).toISOString(),...extra});s.history=s.history.slice(-100);
}
function fence(s,a,now) {
  if(a.epoch!==s.epoch)reject('EPOCH_CHANGED');
  if(!s.lease||s.lease.token!==a.token||s.lease.fence!==a.fence||s.lease.until<=now)reject('LEASE_LOST');
  if(s.withdrawn)reject('WITHDRAWN');
}
export function transition(input,action,a={},now=Date.now()) {
  const s=structuredClone(input);let result={};
  if(action==='nonce') {
    if(typeof a.nonce!=='string'||a.nonce.length>100)reject('INVALID_NONCE');
    s.nonces=s.nonces.filter(n=>n.until>now);
    if(s.nonces.some(n=>n.value===a.nonce))reject('REPLAY');
    if(s.nonces.length>=100)reject('RATE_LIMIT');
    s.nonces.push({value:a.nonce,until:now+300000});
  } else if(action==='event') {
    const existing=s.events.find(e=>e.id===a.id);
    if(existing?.complete)return {state:s,result:{duplicate:true}};
    if(existing&&now-(existing.attemptAt??existing.at)<30000)return {state:s,result:{deferred:true}};
    if(existing)existing.attemptAt=now;
    else s.events.push({id:a.id,at:now,attemptAt:now,complete:false});
    s.events=s.events.slice(-200);s.metrics.lastEventAt=now;
  } else if(action==='eventComplete') {
    const event=s.events.find(e=>e.id===a.id);if(event)event.complete=true;
  } else if(action==='dispatchSuccess') {
    s.metrics.dispatchFailures=0;s.metrics.lastDispatch={revision:a.revision,epoch:s.epoch,at:now};
  } else if(action==='acquire') {
    if(s.withdrawn)reject('WITHDRAWN');
    if(s.lease&&s.lease.until>now)reject('BUSY');
    s.fence++;s.lease={token:a.token,fence:s.fence,until:now+300000};
    s.metrics.lastAttemptAt=now;result={...s.lease,epoch:s.epoch};
  } else if(action==='release') {
    fence(s,a,now);s.lease=null;
  } else if(action==='observe') {
    fence(s,a,now);
    if(!revision(a.revision))reject('INVALID_REVISION');
    const at=time(a.verifiedAt),boundary=a.validUntil?time(a.validUntil):Infinity;
    if(at>now+60000||now-at>=MAX_AGE_MS||boundary<=now)reject('INVALID_EXPORT_AGE');
    if(s.known&&at<time(s.known.verifiedAt))reject('OUT_OF_ORDER');
    if(s.known&&at===time(s.known.verifiedAt)&&s.known.revision!==a.revision)reject('CONFLICTING_EXPORT');
    const expiresAt=new Date(Math.min(at+MAX_AGE_MS,boundary)).toISOString();
    s.known={revision:a.revision,verifiedAt:a.verifiedAt,expiresAt};
    s.metrics.lastSuccessfulReconciliation=now;s.metrics.collectionFailures=0;
    if(s.active?.revision===a.revision&&a.renew!==false) {
      s.active={...s.active,verifiedAt:a.verifiedAt,expiresAt};
      result={status:'renewed',deploymentRequired:false,artifactId:s.active.artifactId};
    } else {
      // An observed B invalidates offers on A immediately; a failed replacement
      // cannot keep extending A. Informative A HTML remains available.
      result={status:s.active?.revision===a.revision?'candidate_verified':'changed',deploymentRequired:true};
    }
    audit(s,result.status,now,{revision:a.revision});
  } else if(action==='activate') {
    fence(s,a,now);
    if(!revision(a.artifactId)||a.revision!==s.known?.revision||time(s.known.expiresAt)<=now)reject('UNVERIFIED_CANDIDATE');
    if(s.active?.routes)for(const [sku,r]of Object.entries(s.active.routes)) {
      if(a.routes?.[sku]?.slug!==r.slug||(r.status==='retired'&&a.routes[sku].status!=='retired'))reject('LOST_ROUTE_HISTORY');
    }
    s.previous=s.active;
    s.active={...s.known,artifactId:a.artifactId,routes:a.routes};
    s.metrics.lastSuccessfulDeployment=now;s.metrics.verificationFailures=0;
    audit(s,'activated',now,{revision:a.revision,artifactId:a.artifactId});result={status:'activated'};
  } else if(action==='failure') {
    const allowed=['collectionFailures','dispatchFailures','verificationFailures'];if(!allowed.includes(a.kind))reject('INVALID_FAILURE');
    s.metrics[a.kind]++;s.metrics.lastFailureAt=now;audit(s,a.kind,now);
  } else if(action==='withdraw'||action==='resume') {
    // Operator-only gateway routes. Neither scheduler nor hint can call these.
    if(a.expectedEpoch!==s.epoch)reject('EPOCH_CHANGED');
    s.epoch++;s.withdrawn=action==='withdraw';s.lease=null;s.schedule=null;
    // Resume is not renewal: a new authoritative collection is mandatory.
    s.known=null;if(s.active)s.active={...s.active,expiresAt:new Date(now).toISOString()};
    audit(s,action,now);result={epoch:s.epoch,withdrawn:s.withdrawn};
  } else if(action==='schedule') {
    if(a.expectedEpoch!==s.epoch||s.withdrawn)reject('EPOCH_CHANGED');
    if(a.intervalMs!==300000||a.maxRuns!==3||!Number.isFinite(a.until)||a.until<=now||a.until>now+2700000)reject('INVALID_OBSERVATION_WINDOW');
    s.schedule={epoch:s.epoch,intervalMs:a.intervalMs,maxRuns:3,attempts:0,successes:0,until:a.until};
    audit(s,'bounded_observation_started',now);
  } else if(action==='scheduledResult') {
    if(!s.schedule||s.schedule.epoch!==s.epoch)reject('EPOCH_CHANGED');
    s.schedule.attempts++;if(a.renewed)s.schedule.successes++;
    s.metrics.lastScheduledAt=now;audit(s,a.renewed?'scheduled_renewed':'scheduled_failed',now);
  } else if(action==='recoverySchedule') {
    if(a.expectedEpoch!==s.epoch||s.withdrawn)reject('EPOCH_CHANGED');
    if(s.schedule&&s.schedule.attempts<s.schedule.maxRuns&&s.schedule.until>now)reject('OBSERVATION_IN_PROGRESS');
    if(!Number.isFinite(a.runAt)||a.runAt<=now||a.runAt>now+3900000)reject('INVALID_OBSERVATION_WINDOW');
    s.schedule={epoch:s.epoch,intervalMs:0,maxRuns:1,attempts:0,successes:0,until:a.runAt+120000,runAt:a.runAt};
    audit(s,'one_shot_recovery_scheduled',now);
  } else reject('UNKNOWN_ACTION');
  return {state:s,result};
}
export function commercialStatus(s,now=Date.now()) {
  const a=s.active;
  const valid=a&&revision(a.revision)&&revision(a.artifactId)&&Number.isFinite(Date.parse(a.verifiedAt))&&
    Number.isFinite(Date.parse(a.expiresAt))&&Date.parse(a.expiresAt)<=Date.parse(a.verifiedAt)+MAX_AGE_MS&&Date.parse(a.verifiedAt)<=now+60000;
  const state=s.withdrawn?'withdrawn':!valid?'unverified':s.known?.revision!==a.revision?'changed':
    !Number.isFinite(Date.parse(a.expiresAt))||Date.parse(a.expiresAt)<=now?'expired':'verified';
  return {state,eligible:state==='verified',epoch:s.epoch,revision:a?.revision||null,artifactId:a?.artifactId||null,
    verifiedAt:a?.verifiedAt||null,expiresAt:a?.expiresAt||null,checkedAt:new Date(now).toISOString()};
}
export function operatorStatus(s,now=Date.now()) {
  const status=commercialStatus(s,now),age=s.active?now-Date.parse(s.active.verifiedAt):null;
  const remaining=s.active?Date.parse(s.active.expiresAt)-now:null;
  const warnings=[];
  if(remaining!==null&&remaining<=900000)warnings.push('APPROACHING_EXPIRY');
  if(remaining!==null&&remaining<=300000)warnings.push('EXPIRY_IMMINENT');
  if(!s.metrics.lastAttemptAt||now-s.metrics.lastAttemptAt>2100000)warnings.push('RECONCILIATION_INACTIVE');
  if(s.metrics.collectionFailures>=2)warnings.push('REPEATED_COLLECTION_FAILURE');
  if(s.metrics.dispatchFailures)warnings.push('PUBLISHER_DISPATCH_FAILURE');
  if(s.events.some(e=>!e.complete&&now-e.at>300000))warnings.push('SIGNED_HINT_PENDING_OVER_TARGET');
  if(s.metrics.verificationFailures)warnings.push('DEPLOYMENT_VERIFICATION_FAILURE');
  if(status.state!=='verified')warnings.push(status.state.toUpperCase());
  return {...status,ageMs:age,remainingMs:remaining,warnings,metrics:s.metrics,knownRevision:s.known?.revision||null,
    lease:s.lease?{fence:s.lease.fence,until:s.lease.until}:null,schedule:s.schedule||null,history:s.history};
}
