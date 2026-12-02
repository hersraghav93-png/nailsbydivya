const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml; charset=utf-8','.json':'application/json; charset=utf-8'};
export async function serve(request,publication,fetcher=fetch,now=Date.now()) {
  const {manifest,documents,staleDocuments}=publication,url=new URL(request.url),expired=now>=Date.parse(manifest.expiresAt);
  const privatePage=/^\/(account|admin|cart|checkout|api)([/.]|$)/.test(url.pathname);
  const headers={...((manifest.staging||privatePage)?{'X-Robots-Tag':'noindex, nofollow'}:{}),'Cache-Control':'no-store','X-Catalogue-Revision':manifest.revision,'X-Catalogue-Verified':manifest.verifiedAt};
  const respond=(body,status=200,type='text/html; charset=utf-8')=>new Response(request.method==='HEAD'?null:body,{status,headers:{...headers,'Content-Type':type}});
  const redirect=path=>new Response(null,{status:308,headers:{...headers,Location:path}});
  if(!['GET','HEAD'].includes(request.method))return respond('Method not allowed',405,'text/plain');
  if(url.pathname==='/robots.txt')return respond(manifest.staging?'User-agent: Googlebot\nAllow: /\nUser-agent: bingbot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /api/\nSitemap: '+manifest.origin+'/sitemap.xml\n',200,'text/plain');
  if(url.pathname==='/index.html')return redirect('/'+url.search);
  if(['/account','/admin','/press-on-nails-india','/nail-extensions','/nail-art'].includes(url.pathname))return redirect(url.pathname+'.html'+url.search);
  const selected=url.searchParams.get('set');
  if(url.pathname==='/'&&selected){const r=manifest.routes[selected.toUpperCase()];if(!r)return respond('<h1>Set not found</h1>',404);if(r.status!=='published')return respond('<h1>This set has been retired</h1>',410);return redirect(`/products/${r.slug}/${url.searchParams.get('from')==='divv'?'?from=divv':''}`);}
  if(url.pathname.startsWith('/products/')){
    const slug=url.pathname.replace(/^\/products\//,'').replace(/\/$/,'');
    const r=Object.values(manifest.routes).find(x=>x.slug===slug);
    if(!r)return respond('<h1>Set not found</h1><a href="/#shop">Browse press-ons</a>',404);
    if(r.status!=='published')return respond('<h1>This set has been retired</h1><a href="/#shop">Browse current designs</a>',410);
    if(!url.pathname.endsWith('/'))return redirect(url.pathname+'/'+url.search);
  }
  if(url.pathname==='/catalogue-public.json'&&expired)return respond(JSON.stringify({error:'Catalogue refresh pending'}),503,'application/json');
  let body=expired&&staleDocuments[url.pathname]||documents[url.pathname];
  if(body!==undefined){const ext=url.pathname.match(/\.[a-z]+$/)?.[0]||'.html';return respond(body,200,types[ext]||'text/plain');}
  const asset=publication.assets?.[url.pathname];
  if(asset)return respond(Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0)),200,asset.type);
  // Only genuine static assets may reach the fixed static origin; never APIs or HTML fallbacks.
  if(!url.pathname.startsWith('/assets/')||url.pathname.includes('..'))return respond('<h1>Page not found</h1>',404);
  const target=new URL('https://feature-divv-shopping.nailsbydivya-staging.pages.dev');target.pathname=url.pathname;
  try {const upstream=await fetcher(target,{redirect:'manual',signal:AbortSignal.timeout(10000)});if(upstream.headers.get('content-type')?.includes('text/html'))return respond('Asset not found',404,'text/plain');return new Response(upstream.body,{status:upstream.status,headers:{'Content-Type':upstream.headers.get('content-type')||'application/octet-stream','X-Robots-Tag':'noindex, nofollow','Cache-Control':'public,max-age=300'}});}
  catch{return respond('Image unavailable',503,'text/plain');}
}
