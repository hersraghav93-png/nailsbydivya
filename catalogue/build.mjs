import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generate} from './render.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'catalogue/out');
const origin=process.env.CATALOGUE_PREVIEW_ORIGIN||'https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
// The measured per-page coordinator path is an explicit staging experiment,
// not an accepted replacement for Phase 2B's fast static delivery.
const controlUrl=process.env.CATALOGUE_CONTROL_EXPERIMENT==='true'
 ?process.env.CATALOGUE_CONTROL_URL||'https://nbd-catalogue-phase2c-staging.hersraghav93.workers.dev':null;
if(!/^https:\/\/[a-z0-9-]+\.nailsbydivya-staging\.pages\.dev$/.test(origin))throw Error('Staging origin required');
export async function buildPublication(snapshot,previous={}) {
const policy=JSON.parse(await fs.readFile(path.join(root,'catalogue/policy.json'),'utf8'));
const files={};
for(const entry of await fs.readdir(root))if(/\.(html|css|js)$/.test(entry)&&!entry.startsWith('test-')&&!entry.startsWith('firebase-config.')) files[entry]=await fs.readFile(path.join(root,entry),'utf8');
// Existing public staging configuration only; production source remains untouched.
const config=await fetch('https://feature-divv-shopping.nailsbydivya-staging.pages.dev/firebase-config.js',{signal:AbortSignal.timeout(15000)});
if(!config.ok)throw Error('Staging configuration unavailable');
files['firebase-config.js']=await config.text();
if(!files['firebase-config.js'].includes('nails-by-divya-staging'))throw Error('Staging Firebase configuration not verified');
const result=generate(snapshot,{template:files['index.html'],files,policy,previous,origin,staging:true,controlUrl});
// These Phase 1 brand derivatives do not exist on the older staging asset
// origin. Include the genuine checked-in bytes, never its HTML fallback.
result.assets={};
for(const name of ['brand-mark-192.webp','favicon-64.png']) result.assets['/assets/optimized/'+name]={type:name.endsWith('.webp')?'image/webp':'image/png',base64:(await fs.readFile(path.join(root,'assets/optimized',name))).toString('base64')};
await fs.mkdir(output,{recursive:true});
await fs.writeFile(path.join(output,'publication.json'),JSON.stringify(result));
const worker=await fs.readFile(path.join(root,'catalogue/router.mjs'),'utf8');
const hints=await fs.readFile(path.join(root,'catalogue/hint.mjs'),'utf8');
const edge=(await fs.readFile(path.join(root,'catalogue/control/edge.mjs'),'utf8')).replace(/^import .*\r?\n/,'');
// Intern identical markup fragments across pages. This is lossless build-time
// compression, with no backend fetch or template rendering at request time.
const strings=[],interned=new Map();
const pack=documents=>Object.fromEntries(Object.entries(documents).map(([name,text])=>[name,text.split(/(?=<)|(?<=>)|(?<=,)|(?<=\n)/).map(piece=>{if(!interned.has(piece)){interned.set(piece,strings.length);strings.push(piece);}return interned.get(piece);})]));
const documents=pack(result.documents),staleDocuments=pack(result.staleDocuments);
const compiled='const strings='+JSON.stringify(strings)+';const unpack=map=>new Proxy(map,{get:(target,key)=>target[key]?.map(i=>strings[i]).join(\"\")});const publication={manifest:'+JSON.stringify(result.manifest)+',assets:'+JSON.stringify(result.assets)+',documents:unpack('+JSON.stringify(documents)+'),staleDocuments:unpack('+JSON.stringify(staleDocuments)+')};';
const delivery=controlUrl?'serveControlled(request,publication,fetch,Date.now(),env.NBD_CONTROL)':'serve(request,publication)';
await fs.writeFile(path.join(output,'_worker.js'),worker+'\n'+hints+'\n'+edge+'\n'+compiled.replace(/</g,'\\u003c')+'\nexport default {async fetch(request,env){if(new URL(request.url).pathname==="/__publication/hint")return handleHint(request,env);return '+delivery+';}};');
await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify(result.manifest,null,2));
console.log(JSON.stringify({products:snapshot.products.length,revision:result.manifest.revision,expiresAt:result.manifest.expiresAt,output}));
return result;
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
 const snapshot=JSON.parse(await fs.readFile(process.env.CATALOGUE_SNAPSHOT||path.join(output,'snapshot.json'),'utf8'));
 const previous=process.env.CATALOGUE_PREVIOUS?JSON.parse(await fs.readFile(process.env.CATALOGUE_PREVIOUS,'utf8')):{};
 await buildPublication(snapshot,previous);
}
