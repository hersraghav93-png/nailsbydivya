import fs from 'node:fs/promises';
import {validateSnapshot} from '../model.mjs';
import {buildContext} from './context.mjs';
const context=buildContext(process.argv.slice(2)),registry=JSON.parse(await fs.readFile(new URL('./routes.json',import.meta.url))),r=await fetch(context.apiOrigin+'/api/products/publication',{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('Export unavailable; no registry change');
const snapshot=validateSnapshot(await r.json()),old=new Map(registry.map(p=>[p.sku,p]));
const delta={created:snapshot.products.filter(p=>!old.has(p.sku)).map(({sku,slug})=>({sku,slug})),missing:registry.filter(r=>r.status==='published'&&!snapshot.products.some(p=>p.sku===r.sku)),identityChanges:snapshot.products.filter(p=>old.has(p.sku)&&old.get(p.sku).slug!==p.slug).map(({sku,slug})=>({sku,slug}))};
console.log(JSON.stringify(delta,null,2));console.log('Review the delta and edit only the public routes registry before rebuilding. No records or routes were changed.');
