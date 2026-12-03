import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {validateSnapshot} from '../model.mjs';
export const PRODUCTION='https://nailsbydivya.store';
export const API='https://nails-ai-backend.onrender.com';
export const STAGING_API='https://nailsbydivya-staging-api.onrender.com';
export function buildContext(args=[]){
 const index=args.indexOf('--target'),target=index<0?'phase3':args[index+1];
 if(!['phase3','staging','candidate','production'].includes(target))throw Error('Unknown release target');
 const production=['candidate','production'].includes(target);
 return {target,production,indexable:production,protectedPreview:target==='candidate',origin:production?PRODUCTION:target==='staging'?'https://release-seo-candidate.nailsbydivya-staging.pages.dev':'https://seo-phase3-growth.nailsbydivya-staging.pages.dev',apiOrigin:production?API:STAGING_API,output:target==='phase3'?'phase3':'release-'+target};
}
async function json(url){const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('Catalogue HTTP '+r.status);return r.json();}
const stable=p=>JSON.stringify(Object.fromEntries(['sku','slug','name','categoryId','categoryName','description','craftsmanshipDetails','basePrice','effectivePrice','isPromoApplied','promoName','isAvailable','isMadeToOrder','variants'].map(k=>[k,p[k]])));
// Candidate-only bridge to the already public production API. The final production
// command requires the atomic export; this bridge never writes catalogue records.
export async function candidateSnapshot(){
 const first=await json(API+'/api/products?limit=100'),products=[];
 if(first.total!==first.products?.length||!first.total)throw Error('Incomplete production listing');
 for(const item of first.products){const {product}=await json(API+'/api/products/'+encodeURIComponent(item.sku));if(stable(item)!==stable(product))throw Error('Catalogue changed during candidate capture');products.push(product);}
 const second=await json(API+'/api/products?limit=100');
 if(first.total!==second.total||first.products.map(stable).sort().join('\n')!==second.products.map(stable).sort().join('\n'))throw Error('Catalogue changed during candidate capture');
 const observedAt=new Date().toISOString();
 return {schemaVersion:1,currency:'INR',verifiedAt:observedAt,products:products.map(p=>({...p,modifiedAt:observedAt,images:p.images.map(i=>({imageUrl:i.imageUrl,altText:i.altText||p.name}))})),captureMethod:'double-checked existing public APIs; not an atomic database export'};
}
export async function loadBuildInputs(context,root,args=[]){
 let input,method='atomic public export';
 const snapshotIndex=args.indexOf('--snapshot');
 if(snapshotIndex>=0){if(context.target==='production')throw Error('Final publication requires a fresh atomic export');input=JSON.parse(await fs.readFile(path.resolve(root,args[snapshotIndex+1]),'utf8'));method='explicit isolated snapshot';}
 else if(context.target==='candidate'){input=await candidateSnapshot();method=input.captureMethod;}
 else input=await json(context.apiOrigin+'/api/products/publication');
 const snapshot=validateSnapshot(input),policy=JSON.parse(await fs.readFile(path.join(root,'catalogue/policy.json'),'utf8'));
 const registry=JSON.parse(await fs.readFile(path.join(root,'catalogue/release/routes.json'),'utf8'));
 const known=new Map(registry.map(r=>[r.sku,r]));
 for(const p of snapshot.products){const r=known.get(p.sku);if(!r||r.status!=='published'||r.slug!==p.slug)throw Error('Review catalogue identity delta before publication: '+p.sku);}
 const absent=registry.filter(r=>r.status==='published'&&!snapshot.products.some(p=>p.sku===r.sku));if(absent.length)throw Error('Review unpublication/retirement delta before publication: '+absent.map(r=>r.sku).join(','));
 let firebase;
 if(context.production){firebase=await fs.readFile(path.join(root,'firebase-config.js'),'utf8');const live=await fetch(PRODUCTION+'/firebase-config.js',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Production SDK configuration unavailable');return r.text();});const digest=s=>createHash('sha256').update(s.replaceAll('\r\n','\n')).digest('hex');if(digest(firebase)!==digest(live))throw Error('Production SDK configuration differs from independently observed live configuration');}
 else{const r=await fetch('https://nailsbydivya-staging.pages.dev/firebase-config.js');if(!r.ok)throw Error('Staging SDK configuration unavailable');firebase=await r.text();if(!firebase.includes('nails-by-divya-staging'))throw Error('Wrong staging SDK configuration');}
 await fs.mkdir(path.join(root,'.cleanup-verification/release'),{recursive:true});await fs.writeFile(path.join(root,'.cleanup-verification/release/snapshot-'+context.target+'.json'),JSON.stringify(snapshot,null,2));
 return {snapshot,policy,firebase,registry,method};
}
