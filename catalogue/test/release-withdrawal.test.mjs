import fs from 'node:fs/promises';
import path from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withdraw} from '../release/withdraw.mjs';
test('offline emergency withdrawal redacts public and private shells, sitemap, image bytes and controls without any backend dependency',async()=>{
 const root=path.resolve('catalogue/out/withdraw-fixture-'+Date.now()),input=root+'/input',output=root+'/output';await fs.mkdir(input+'/assets/generated',{recursive:true});await fs.mkdir(input+'/products/example',{recursive:true});
 const product={sku:'FIXTURE-ONE',slug:'example',name:'Disposable fixture',images:[{imageUrl:'assets/products/FIXTURE-ONE/photo.webp'}]},routes={'FIXTURE-ONE':{sku:product.sku,slug:product.slug,status:'published'}};
 const seed={mode:'evergreen',products:[product],routes:{[product.sku]:'/products/example/'}};
 const html='<h1>Fixture</h1><script>window.NBD_PUBLICATION='+JSON.stringify(seed)+';</script><article class="product-card" data-product-sku="FIXTURE-ONE"><a href="/products/example/">Disposable fixture</a></article><img src="/assets/generated/photo.webp">';
 for(const file of ['index.html','account.html','admin.html','404.html','products/example/index.html'])await fs.writeFile(input+'/'+file,html);
 await fs.writeFile(input+'/publication-manifest.json',JSON.stringify({origin:'https://fixture.invalid',pages:{'/':{},'/products/example/':{}},routes}));await fs.writeFile(input+'/catalogue-public.json',JSON.stringify({products:[product]}));
 await fs.writeFile(input+'/assets/growth-assets.js','window.NbdAssets='+JSON.stringify({'assets/products/FIXTURE-ONE/photo.webp':{src:'/assets/generated/photo.webp',full:'/assets/generated/photo.webp'}})+';window.NbdImage=()=>{};');await fs.writeFile(input+'/assets/generated/photo.webp','fixture only');
 await fs.writeFile(input+'/sitemap.xml','<urlset><url><loc>https://fixture.invalid/</loc></url><url><loc>https://fixture.invalid/products/example/</loc></url></urlset>');await fs.writeFile(input+'/_redirects','/assets/products/FIXTURE-ONE/photo.webp /assets/generated/photo.webp 301');await fs.writeFile(input+'/_routes.json',JSON.stringify({version:1,include:['/','/products/*'],exclude:['/assets/*']}));await fs.writeFile(input+'/_worker.js','const RELEASE='+JSON.stringify({indexable:false,robots:''})+';\n');
 const result=await withdraw({input,output,skus:[product.sku],privateImages:true});assert.equal(result.products,0);assert.equal(result.pages,1);
 for(const file of ['index.html','account.html','admin.html']){const text=await fs.readFile(output+'/'+file,'utf8');assert.ok(!text.includes('Disposable fixture'));assert.ok(!text.includes('data-product-sku="FIXTURE-ONE"'));}
 await assert.rejects(()=>fs.access(output+'/products/example/index.html'));await assert.rejects(()=>fs.access(output+'/assets/generated/photo.webp'));
 const worker=(await import('data:text/javascript;base64,'+Buffer.from(await fs.readFile(output+'/_worker.js')).toString('base64'))).default;
 assert.equal((await worker.fetch(new Request('https://fixture.invalid/products/example/'),{})).status,410);assert.equal((await worker.fetch(new Request('https://fixture.invalid/assets/generated/photo.webp'),{})).status,410);
 assert.equal(JSON.parse(await fs.readFile(output+'/publication-manifest.json')).routes[product.sku].status,'retired');
});
