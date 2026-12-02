import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {load} from 'cheerio';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const snapshot=JSON.parse(await fs.readFile(path.join(root,'catalogue/out/snapshot.json'),'utf8'));
const $=load(await fs.readFile(path.join(root,'index.html'),'utf8')),rows=[];
for(const p of snapshot.products){
 for(const image of p.images)rows.push({sku:p.sku,name:p.name,kind:'product photograph',file:image.imageUrl});
 const reference=$(`#shop [data-product-sku="${p.sku}"]`).attr('data-design-reference');
 if(reference)rows.push({sku:p.sku,name:p.name,kind:'design illustration',file:reference});
}
for(const file of ['assets/optimized/brand-mark-192.webp','assets/optimized/favicon-64.png'])rows.push({kind:'brand',file});
const fontUrls=new Set();
for(const entry of await fs.readdir(root))if(/\.(html|css)$/.test(entry)){
 const text=await fs.readFile(path.join(root,entry),'utf8');
 for(const m of text.matchAll(/(?:url\(["']?)([^\s"')]+\.(?:woff2?|ttf|otf))(?:["']?\))/g)){
  if(m[1].startsWith('assets/'))rows.push({kind:'font',file:m[1]});else fontUrls.add(m[1]);
 }
 for(const m of text.matchAll(/https:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^"'\s<)]+/g))fontUrls.add(m[0]);
}
const details={};
for(const file of new Set(rows.map(r=>r.file))){
 if(!file.startsWith('assets/')||file.includes('..'))throw Error('Unexpected asset path');
 try {const data=await fs.readFile(path.join(root,file));details[file]={bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),format:path.extname(file).slice(1)};}
 catch{details[file]={missing:true};}
}
const python='import json,sys\nfrom PIL import Image\nout={}\nfor p in json.load(sys.stdin):\n try:\n  im=Image.open(p);out[p]={"width":im.width,"height":im.height,"format":im.format,"orientation":im.getexif().get(274)}\n except Exception: pass\nprint(json.dumps(out))';
const dimensions=JSON.parse(execFileSync('python',['-c',python],{input:JSON.stringify(Object.keys(details).map(f=>path.join(root,f))),encoding:'utf8'}));
for(const row of rows)Object.assign(row,details[row.file],dimensions[path.join(root,row.file)]||{});
if(process.argv.includes('--http'))for(const row of rows){
 const r=await fetch('https://seo-phase2c-publication.nailsbydivya-staging.pages.dev/'+row.file,{signal:AbortSignal.timeout(15000)});
 const body=Buffer.from(await r.arrayBuffer()),sha256=createHash('sha256').update(body).digest('hex');
 row.http={status:r.status,type:r.headers.get('Content-Type'),bytes:body.length,sha256,matchesLocal:sha256===row.sha256};
 if(!r.ok||!row.http.type?.startsWith('image/')||!row.http.matchesLocal)throw Error('Hosted image failed integrity/MIME check: '+row.file);
}
const result={at:new Date().toISOString(),activeProducts:snapshot.products.length,rows,externalFontUrls:[...fontUrls],
 sourceOwner:'Existing tracked portfolio/catalogue assets; no replacement or generated photography',
 temporaryOrigin:'https://feature-divv-shopping.nailsbydivya-staging.pages.dev',
 proposedDurableOrigin:'Co-deploy content-addressed genuine assets with the production publication; approve separately',
 ...(process.argv.includes('--http')?{httpVerifiedAt:new Date().toISOString()}: {})};
await fs.mkdir(path.join(root,'catalogue/evidence'),{recursive:true});
await fs.writeFile(path.join(root,'catalogue/evidence/phase2c-assets.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({products:snapshot.products.length,assetReferences:rows.length,uniqueFiles:Object.keys(details).length,missing:rows.filter(r=>r.missing).map(r=>r.file),externalFontUrls:[...fontUrls]}));
