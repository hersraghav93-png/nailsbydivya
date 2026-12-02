const encoder=new TextEncoder();
export const AUDIENCE='nbd-catalogue-phase2c-staging';
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function signingMessage(request,body,timestamp,nonce) {
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(body))),x=>x.toString(16).padStart(2,'0')).join('');
  return encoder.encode([AUDIENCE,request.method,new URL(request.url).pathname,timestamp,nonce,digest].join('\n'));
}
export async function authenticate(request,body,env,now=Date.now()) {
  const role=request.headers.get('X-Publication-Role'),timestamp=request.headers.get('X-Publication-Time'),nonce=request.headers.get('X-Publication-Nonce');
  const publicKey=role==='operator'?env.OPERATOR_PUBLIC_KEY:role==='publisher'?env.PUBLISHER_PUBLIC_KEY:null;
  if(!publicKey)throw Error('AUTH_NOT_CONFIGURED');
  if(!Number.isFinite(Date.parse(env.AUTH_KEY_EXPIRES_AT))||Date.parse(env.AUTH_KEY_EXPIRES_AT)<=now)throw Error('AUTH_NOT_CONFIGURED');
  if(!/^\d{13}$/.test(timestamp||'')||Math.abs(now-Number(timestamp))>60000||!/^[a-f0-9-]{36}$/.test(nonce||''))throw Error('INVALID_SIGNATURE');
  try {
    const key=await crypto.subtle.importKey('spki',bytes(publicKey),{name:'Ed25519'},false,['verify']);
    if(!await crypto.subtle.verify('Ed25519',key,bytes(request.headers.get('X-Publication-Signature')||''),await signingMessage(request,body,timestamp,nonce)))throw Error('INVALID_SIGNATURE');
  } catch {throw Error('INVALID_SIGNATURE');}
  return {role,nonce};
}
export async function boundedJson(request,max=4096) {
  const reader=request.body?.getReader();let size=0;const chunks=[];
  if(reader)for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('BODY_TOO_LARGE');}chunks.push(value);}
  const data=new Uint8Array(size);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.byteLength;}
  const body=new TextDecoder().decode(data);return {body,value:body?JSON.parse(body):{}};
}
export async function authenticateHint(request,body,env,now=Date.now()) {
  if(!env.BACKEND_HINT_SECRET)throw Error('AUTH_NOT_CONFIGURED');
  const signature=request.headers.get('X-Catalogue-Signature')||'';
  if(body.length>2048||!/^[a-f0-9]{64}$/.test(signature))throw Error('INVALID_SIGNATURE');
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.BACKEND_HINT_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g).map(x=>parseInt(x,16))),encoder.encode(body)))throw Error('INVALID_SIGNATURE');
  const event=JSON.parse(body);
  if(event.type!=='catalogue.changed'||typeof event.id!=='string'||event.id.length>100||!Number.isFinite(Date.parse(event.timestamp))||Math.abs(now-Date.parse(event.timestamp))>300000)throw Error('INVALID_SIGNATURE');
  return event;
}
