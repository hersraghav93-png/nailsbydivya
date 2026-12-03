// Static routing only. No request-time application, database or freshness fetch.
export default {async fetch(request,env){
 const u=new URL(request.url),live=RELEASE.indexable&&u.hostname==='nailsbydivya.store';
 if(typeof WITHDRAWN_ASSETS!=='undefined'&&WITHDRAWN_ASSETS.includes(u.pathname))return new Response('This image has been withdrawn',{status:410,headers:{'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'}});
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const privatePath=/^\/(account|admin)(?:\.html|\/|$)/.test(u.pathname);
 if(!live||privatePath)headers['X-Robots-Tag']='noindex, nofollow';
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
 const redirect=target=>new Response(null,{status:308,headers:{...headers,Location:target}});
 if(RELEASE.indexable&&u.hostname==='www.nailsbydivya.store')return redirect('https://nailsbydivya.store'+u.pathname+u.search);
 if(u.pathname==='/robots.txt')return new Response(live?RELEASE.robots:(RELEASE.previewRobots||'User-agent: *\nDisallow: /\n'),{headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
 if(u.pathname==='/index.html')return redirect('/'+u.search);
 const legacy=['press-on-nails-india','nail-extensions','nail-art','account','admin'];
 if(legacy.some(n=>u.pathname==='/'+n))return redirect(u.pathname+'.html'+u.search);
 if(u.pathname==='/'&&u.searchParams.has('set')){
  const sku=u.searchParams.get('set').toUpperCase(),route=Object.hasOwn(ROUTES,sku)&&ROUTES[sku];
  if(!route)return new Response('Set not found',{status:404,headers});
  if(route.status!=='published')return new Response('This set is no longer published. Explore /press-on-nails-india.html',{status:410,headers});
  return redirect('/products/'+route.slug+'/'+(u.searchParams.get('from')==='divv'?'?from=divv':''));
 }
 if(u.pathname.startsWith('/products/')){
  const slug=u.pathname.slice(10).replace(/\/$/,''),route=Object.values(ROUTES).find(r=>r.slug===slug);
  if(!route)return new Response('Set not found',{status:404,headers});
  if(route.status!=='published')return new Response('This set is no longer published. Explore /press-on-nails-india.html',{status:410,headers});
  if(!u.pathname.endsWith('/'))return redirect(u.pathname+'/'+u.search);
 }
 let assetRequest=request;if(u.pathname.endsWith('.html')){u.pathname=u.pathname.slice(0,-5);assetRequest=new Request(u,request);}
 const r=await env.ASSETS.fetch(assetRequest),h=new Headers(r.headers);for(const[k,v]of Object.entries(headers))h.set(k,v);
 if(live&&!privatePath&&r.status===200)h.delete('X-Robots-Tag');
 if(r.status>=400)h.set('X-Robots-Tag','noindex, nofollow');
 return new Response(r.body,{status:r.status,headers:h});
}};
