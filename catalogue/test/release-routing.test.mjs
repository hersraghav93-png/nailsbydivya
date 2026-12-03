import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {buildContext} from '../release/context.mjs';
const source=await fs.readFile(new URL('../release/router.mjs',import.meta.url),'utf8');
const routes={'WORK-002':{slug:'classic-micro-french',status:'published'},'PAR-009':{slug:'electric-lavender',status:'retired'}};
const worker=(await import('data:text/javascript;base64,'+Buffer.from('const ROUTES='+JSON.stringify(routes)+';const RELEASE='+JSON.stringify({indexable:true,robots:'User-agent: *\nAllow: /\n'})+';'+source).toString('base64'))).default;
const env={ASSETS:{fetch:async()=>new Response('<h1>Real static document fixture</h1>',{headers:{'X-Robots-Tag':'noindex'}})}};
test('release targets never confuse the production API/SDK audience with staging',()=>{
 assert.equal(buildContext(['--target','candidate']).apiOrigin,'https://nails-ai-backend.onrender.com');assert.equal(buildContext(['--target','staging']).apiOrigin,'https://nailsbydivya-staging-api.onrender.com');assert.equal(buildContext(['--target','candidate']).protectedPreview,true);assert.equal(buildContext(['--target','production']).protectedPreview,false);assert.throws(()=>buildContext(['--target','other']));
});
test('only canonical production public HTML is indexable; private and preview pages stay excluded',async()=>{
 assert.equal((await worker.fetch(new Request('https://nailsbydivya.store/products/classic-micro-french/'),env)).headers.get('x-robots-tag'),null);
 for(const url of ['https://preview.nailsbydivya-staging.pages.dev/products/classic-micro-french/','https://nailsbydivya.store/account.html','https://nailsbydivya.store/admin.html'])assert.match((await worker.fetch(new Request(url),env)).headers.get('x-robots-tag'),/noindex/);
 assert.match(await(await worker.fetch(new Request('https://preview.nailsbydivya-staging.pages.dev/robots.txt'),env)).text(),/Disallow: \//);
 assert.match(await(await worker.fetch(new Request('https://nailsbydivya.store/robots.txt'),env)).text(),/Allow: \//);
});
test('known old URLs retain identity and Divv context; retired and unknown routes never redirect home',async()=>{
 for(const [path,status,location]of [['/?set=WORK-002&from=divv',308,'/products/classic-micro-french/?from=divv'],['/index.html',308,'/'],['/products/classic-micro-french',308,'/products/classic-micro-french/'],['/products/electric-lavender/',410,null],['/?set=PAR-009',410,null],['/products/unknown/',404,null]]){
  const r=await worker.fetch(new Request('https://nailsbydivya.store'+path),env);assert.equal(r.status,status);assert.equal(r.headers.get('location'),location);
 }
 assert.equal((await worker.fetch(new Request('https://www.nailsbydivya.store/guides/'),env)).headers.get('location'),'https://nailsbydivya.store/guides/');
});
