// Offline emergency redaction of a last-good public artifact. No API/DB writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import {load} from 'cheerio';
import {hash} from '../model.mjs';
export async function withdraw({input,output,skus,privateImages=false}){
 input=path.resolve(input);output=path.resolve(output);const allowed=path.resolve('catalogue/out')+path.sep;
 if(!input.startsWith(allowed)||!output.startsWith(allowed)||input===output)throw Error('Use separate artifact directories inside catalogue/out');
 try{await fs.access(output);throw Error('Output already exists: keep previous evidence intact');}catch(e){if(e.code!=='ENOENT')throw e;}
 const manifest=JSON.parse(await fs.readFile(path.join(input,'publication-manifest.json'))),catalogue=JSON.parse(await fs.readFile(path.join(input,'catalogue-public.json')));
 const selected=catalogue.products.filter(p=>skus.includes(p.sku));if(selected.length!==skus.length)throw Error('Every requested SKU must be currently published');
 const retiredPaths=new Set(selected.map(p=>'/products/'+p.slug+'/')),denied=new Set(),sourceKeys=new Set(selected.flatMap(p=>p.images.map(i=>i.imageUrl)));
 const assetText=await fs.readFile(path.join(input,'assets/growth-assets.js'),'utf8'),assetMap=JSON.parse(assetText.slice('window.NbdAssets='.length,assetText.indexOf(';window.NbdImage')));
 for(const key of Object.keys(assetMap))if(skus.some(sku=>key.includes('/'+sku+'/')))sourceKeys.add(key);
 if(privateImages)for(const key of sourceKeys){const a=assetMap[key];if(a){for(const src of [a.src,a.full,...(a.srcset||'').split(', ').map(s=>s.split(' ')[0])])if(src)denied.add(src);denied.add(encodeURI('/'+key));delete assetMap[key];}}
 await fs.cp(input,output,{recursive:true,errorOnExist:true});
 const changedAt=new Date().toISOString();
 for(const route of [...Object.keys(manifest.pages),'/account.html','/admin.html','/404.html']){
  const file=route==='/'?'index.html':route.endsWith('/')?route.slice(1)+'index.html':route.slice(1);
  if(retiredPaths.has(route)){await fs.unlink(path.join(output,file));delete manifest.pages[route];continue;}
  const original=await fs.readFile(path.join(output,file),'utf8'),$=load(original);
  for(const sku of skus)$('[data-product-sku="'+sku+'"]').remove();
  $('a[href]').each((_,n)=>{const p=new URL($(n).attr('href'),manifest.origin).pathname;if(retiredPaths.has(p)){const article=$(n).closest('.reading-products article');if(article.length)article.remove();else $(n).remove();}});
  $('script').each((_,n)=>{const text=$(n).text();if(text.startsWith('window.NBD_PUBLICATION=')){const seed=JSON.parse(text.slice('window.NBD_PUBLICATION='.length).replace(/;$/,''));seed.products=seed.products.filter(p=>!skus.includes(p.sku));for(const sku of skus)delete seed.routes[sku];$(n).text('window.NBD_PUBLICATION='+JSON.stringify(seed).replaceAll('<','\\u003c')+';');}});
  if(privateImages){
   $('img').each((_,n)=>{const src=$(n).attr('src');if(src&&denied.has(new URL(src,manifest.origin).pathname)){const figure=$(n).closest('figure');if(figure.length)figure.remove();else $(n).remove();}});
   $('meta[property="og:image"],meta[name="twitter:image"]').each((_,n)=>{if(denied.has(new URL($(n).attr('content'),manifest.origin).pathname))$(n).remove();});
   const clean=value=>Array.isArray(value)?value.map(clean).filter(v=>v!==undefined):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clean(v)]).filter(([,v])=>v!==undefined)):typeof value==='string'&&denied.has(new URL(value,manifest.origin).pathname)?undefined:value;
   $('script[type="application/ld+json"]').each((_,n)=>$(n).text(JSON.stringify(clean(JSON.parse($(n).text())))));
  }
  const result=$.html();if(result!==original){await fs.writeFile(path.join(output,file),result);if(manifest.pages[route])manifest.pages[route]={semantic:hash(result),lastmod:changedAt};}
 }
 catalogue.products=catalogue.products.filter(p=>!skus.includes(p.sku));for(const sku of skus)manifest.routes[sku].status='retired';
 manifest.contentRevision=hash(catalogue.products);manifest.emergencyWithdrawal={at:changedAt,skus,privateImages,assets:[...denied]};
 await fs.writeFile(path.join(output,'catalogue-public.json'),JSON.stringify(catalogue));await fs.writeFile(path.join(output,'publication-manifest.json'),JSON.stringify(manifest,null,2));
 const xml=load(await fs.readFile(path.join(output,'sitemap.xml'),'utf8'),{xmlMode:true});xml('url').each((_,n)=>{if(retiredPaths.has(new URL(xml(n).find('loc').text()).pathname))xml(n).remove();});await fs.writeFile(path.join(output,'sitemap.xml'),xml.xml());
 if(privateImages){
  for(const p of denied){const file=path.resolve(output,decodeURIComponent(p.slice(1)));if(!file.startsWith(output+path.sep))throw Error('Invalid withdrawn path');await fs.unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;});}
  await fs.writeFile(path.join(output,'assets/growth-assets.js'),'window.NbdAssets='+JSON.stringify(assetMap)+';window.NbdImage'+assetText.split(';window.NbdImage')[1]);
  const redirects=(await fs.readFile(path.join(output,'_redirects'),'utf8')).split('\n').filter(l=>!denied.has(l.split(' ')[0])&&!denied.has(l.split(' ')[1]));await fs.writeFile(path.join(output,'_redirects'),redirects.join('\n'));
 }
 const routes=JSON.parse(await fs.readFile(path.join(output,'_routes.json')));if(privateImages){routes.include.push('/assets/*');routes.exclude=[];}await fs.writeFile(path.join(output,'_routes.json'),JSON.stringify(routes));
 const oldWorker=await fs.readFile(path.join(input,'_worker.js'),'utf8'),release=JSON.parse(oldWorker.match(/const RELEASE=(.*);\n/)[1]);
 await fs.writeFile(path.join(output,'_worker.js'),'const ROUTES='+JSON.stringify(manifest.routes)+';\nconst RELEASE='+JSON.stringify(release)+';\nconst WITHDRAWN_ASSETS='+JSON.stringify([...denied])+';\n'+await fs.readFile(new URL('./router.mjs',import.meta.url),'utf8'));
 return {products:catalogue.products.length,pages:Object.keys(manifest.pages).length,retired:[...retiredPaths],deniedAssets:denied.size,backendArchiveRequired:true,oldPreviewRevocationRequired:privateImages};
}
if(process.argv[1]?.endsWith('withdraw.mjs')){const arg=n=>process.argv[process.argv.indexOf(n)+1];console.log(JSON.stringify(await withdraw({input:arg('--input'),output:arg('--output'),skus:arg('--skus').split(','),privateImages:process.argv.includes('--private-images')})));}
