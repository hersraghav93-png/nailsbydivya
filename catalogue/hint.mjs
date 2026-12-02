export async function handleHint(request,env,now=Date.now(),fetcher=fetch) {
  const headers={'X-Robots-Tag':'noindex,nofollow','Cache-Control':'no-store'};
  if(request.method!=='POST')return new Response('Method not allowed',{status:405,headers});
  if(!env?.PUBLICATION_WEBHOOK_SECRET||!env?.PUBLICATION_GITHUB_TOKEN)return new Response('Publication automation not configured',{status:503,headers});
  if(Number(request.headers.get('Content-Length'))>2048)return new Response('Invalid event',{status:400,headers});
  const sig=request.headers.get('X-Catalogue-Signature')||'';
  if(!/^[a-f0-9]{64}$/.test(sig))return new Response('Invalid signature',{status:401,headers});
  let raw='',bytes=0;const reader=request.body?.getReader(),decoder=new TextDecoder();
  if(reader){for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2048){await reader.cancel();return new Response('Invalid event',{status:400,headers});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.PUBLICATION_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(sig.match(/../g).map(x=>parseInt(x,16))),new TextEncoder().encode(raw)))return new Response('Invalid signature',{status:401,headers});
  let event;try{event=JSON.parse(raw);}catch{return new Response('Invalid event',{status:400,headers});}
  if(event.type!=='catalogue.changed'||typeof event.id!=='string'||event.id.length>100||!Number.isFinite(Date.parse(event.timestamp))||Math.abs(now-Date.parse(event.timestamp))>300000)return new Response('Expired event',{status:400,headers});
  try {const response=await fetcher('https://api.github.com/repos/hersraghav93-png/nailsbydivya/dispatches',{method:'POST',headers:{Authorization:'Bearer '+env.PUBLICATION_GITHUB_TOKEN,'User-Agent':'nbd-staging-publication','Accept':'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({event_type:'catalogue-publication',client_payload:{id:event.id}}),signal:AbortSignal.timeout(10000)});
    return new Response(response.ok?'Reconciliation queued':'Dispatch unavailable',{status:response.ok?202:503,headers});
  } catch { return new Response('Dispatch unavailable',{status:503,headers}); }
}
