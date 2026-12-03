import {serve} from '../router.mjs';
// No positive cache: a commercial response is gated by a linearizable read.
// Ordinary assets, sitemap, robots and private application shells stay static.
export async function readCommercialState(publication,fetcher=fetch,now=Date.now(),binding=null) {
  const {manifest}=publication,base=manifest.controlUrl;
  if(!/^https:\/\/nbd-catalogue-phase2c-staging\.[a-z0-9-]+\.workers\.dev$/.test(base||''))return {eligible:false,state:'unverified'};
  try {
    let s;
    if(binding){let timer;try{s=await Promise.race([binding.getByName('nailsbydivya:staging',{locationHint:'apac'}).status(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Coordinator timeout')),500);})]);}finally{clearTimeout(timer);}}
    else {
      const r=await fetcher(base+'/commercial-status?nonce='+crypto.randomUUID(),{cache:'no-store',signal:AbortSignal.timeout(500)});
      if(!r.ok||Number(r.headers.get('Age')||0)!==0||!r.headers.get('Cache-Control')?.includes('no-store'))throw Error('Unverifiable status');
      s=await r.json();
    }
    const verified=Date.parse(s.verifiedAt),expires=Date.parse(s.expiresAt),checked=Date.parse(s.checkedAt);
    const valid=s.eligible===true&&s.state==='verified'&&s.revision===manifest.revision&&s.artifactId===manifest.artifactId&&
      Number.isInteger(s.epoch)&&s.epoch>=0&&Number.isFinite(checked)&&Math.abs(now-checked)<5000&&
      Number.isFinite(verified)&&verified<=now+60000&&expires>now&&expires<=verified+3600000;
    return {...s,eligible:valid,state:valid?'verified':s.state==='verified'?'mismatch':s.state};
  } catch {return {eligible:false,state:'unverified'};}
}
export async function serveControlled(request,publication,fetcher=fetch,now=Date.now(),binding=null) {
  const path=new URL(request.url).pathname;
  const gated=path==='/'||path.startsWith('/products/')||['/catalogue-public.json','/commercial-status','/publication-status.json'].includes(path);
  if(!gated)return serve(request,publication,fetcher,now);
  const record=await readCommercialState(publication,fetcher,now,binding);
  if(['/commercial-status','/publication-status.json'].includes(path))return new Response(JSON.stringify({
    revision:publication.manifest.revision,artifactId:publication.manifest.artifactId,state:record.state,
    eligible:record.eligible,epoch:record.epoch??null,verifiedAt:record.eligible?record.verifiedAt:null,
    expiresAt:record.eligible?record.expiresAt:null,checkedAt:new Date(now).toISOString()
  }),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
  const verifiedAt=record.eligible?record.verifiedAt:publication.manifest.verifiedAt;
  const expiresAt=record.eligible?record.expiresAt:new Date(0).toISOString();
  const stamp=text=>typeof text==='string'?text
    .replaceAll('__NBD_FRESH_VERIFIED_AT__',verifiedAt)
    .replaceAll('__NBD_FRESH_EXPIRES_AT__',expiresAt)
    .replaceAll('"__NBD_FRESH_EPOCH__"',String(record.epoch??0)):text;
  // A per-request view; never mutate shared module data or cache a positive lease.
  const wrap=map=>new Proxy(map,{get:(target,key)=>stamp(target[key])});
  return serve(request,{...publication,manifest:{...publication.manifest,verifiedAt,expiresAt},
    documents:wrap(publication.documents),staleDocuments:wrap(publication.staleDocuments)},fetcher,now);
}
