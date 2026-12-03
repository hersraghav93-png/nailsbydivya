// Staging-only status/legacy routing. Public HTML is static; no catalogue/DO fetch.
export default {async fetch(request,env){
 const u=new URL(request.url),headers={'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'};
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const redirect=path=>new Response(null,{status:308,headers:{...headers,Location:path}});
 if(u.pathname==='/index.html')return redirect('/'+u.search);
 const legacy=['press-on-nails-india','nail-extensions','nail-art','account','admin'];
 if(legacy.some(name=>u.pathname==='/'+name))return redirect(u.pathname+'.html'+u.search);
 if(u.pathname==='/'&&u.searchParams.has('set')){
  const route=ROUTES[u.searchParams.get('set').toUpperCase()];
  if(!route)return new Response('Set not found',{status:404,headers});
  if(route.status!=='published')return new Response('This set has been retired. Browse the current collection at /press-on-nails-india.html',{status:410,headers});
  return redirect('/products/'+route.slug+'/'+(u.searchParams.get('from')==='divv'?'?from=divv':''));
 }
 if(u.pathname.startsWith('/products/')){
  const slug=u.pathname.slice(10).replace(/\/$/,''),route=Object.values(ROUTES).find(r=>r.slug===slug);
  if(!route)return new Response('Set not found',{status:404,headers});
  if(route.status!=='published')return new Response('This set has been retired. Browse the current collection at /press-on-nails-india.html',{status:410,headers});
  if(!u.pathname.endsWith('/'))return redirect(u.pathname+'/'+u.search);
 }
 // Native Pages prefers extensionless HTML. Keep the site's established .html
 // URLs by fetching those assets internally, without changing the public URL.
 let assetRequest=request;
 if(u.pathname.endsWith('.html')){u.pathname=u.pathname.slice(0,-5);assetRequest=new Request(u,request);}
 const response=await env.ASSETS.fetch(assetRequest),h=new Headers(response.headers);for(const[k,v]of Object.entries(headers))h.set(k,v);
 return new Response(response.body,{status:response.status,headers:h});
}};
