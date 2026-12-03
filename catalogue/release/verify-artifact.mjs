import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {load} from 'cheerio';
import {buildContext,API,STAGING_API} from './context.mjs';
const context=buildContext(process.argv.slice(2)),dir='catalogue/out/'+context.output,manifest=JSON.parse(await fs.readFile(dir+'/publication-manifest.json'));
const report={target:context.target,origin:context.origin,pages:[],files:0,unexpectedStagingReferences:[],initialProductCommerce:false};
const pages=Object.keys(manifest.pages),published=Object.values(manifest.routes).filter(r=>r.status==='published').length;assert.equal(pages.length,16+published);assert.equal(pages.filter(p=>p.startsWith('/products/')).length,published);
for(const route of [...pages,'/account.html','/admin.html']){
 const file=route==='/'?'index.html':route.endsWith('/')?route.slice(1)+'index.html':route.slice(1),body=await fs.readFile(path.join(dir,file),'utf8'),$=load(body),privatePage=['/account.html','/admin.html'].includes(route);
 if(!privatePage)assert.equal($('h1').length,1,route);assert.match($('meta[name="robots"]').attr('content'),context.indexable&&!privatePage?/^index,/:/noindex/);
 if(!privatePage)assert.equal($('link[rel=canonical]').attr('href'),context.origin+route);
 $('script[type="application/ld+json"]').each((_,n)=>JSON.parse($(n).text()));
 if(route.startsWith('/products/')){assert.equal(/"(?:offers|basePrice|effectivePrice|isAvailable|priceAdjustment)"/.test(body),false,route);assert.equal($('#product-modal-add-bag').attr('disabled')!==undefined,true);}
 report.pages.push({route,indexable:context.indexable&&!privatePage});
}
const xml=await fs.readFile(dir+'/sitemap.xml','utf8');assert.equal((xml.match(/<loc>/g)||[]).length,pages.length);assert.ok(!/account|admin|electric-lavender|molten-chrome/.test(xml));assert.ok(xml.includes(context.origin));
for(const name of await fs.readdir('assets/branding'))assert.deepEqual(await fs.readFile(dir+'/assets/branding/'+name),await fs.readFile('assets/branding/'+name));
assert.match(await fs.readFile(dir+'/_redirects','utf8'),/\/favicon\.ico \/assets\/optimized\/favicon-64\.png 301/);
async function scan(parent=''){for(const e of await fs.readdir(path.join(dir,parent),{withFileTypes:true})){const f=path.join(parent,e.name);if(e.isDirectory()){await scan(f);continue;}report.files++;if(context.production&&/\.(?:html|js|json|css|xml|txt)$/.test(f)){const text=await fs.readFile(path.join(dir,f),'utf8');if(/nailsbydivya-staging-api\.onrender\.com|nails-by-divya-staging|feature-divv-shopping\.nailsbydivya-staging/.test(text))report.unexpectedStagingReferences.push(f);}}}
await scan();assert.deepEqual(report.unexpectedStagingReferences,[]);
const config=await fs.readFile(dir+'/firebase-config.js','utf8'),api=await fs.readFile(dir+'/account-api.js','utf8');
if(context.production){for(const host of ['nailsbydivya.store','www.nailsbydivya.store']){const sandbox={window:{location:{hostname:host}},module:{exports:{}}};vm.runInNewContext(config,sandbox);assert.equal(sandbox.window.NAILS_CONFIG.apiUrl,API);assert.equal(sandbox.window.NAILS_CONFIG.firebase.projectId,'nails-by-divya');vm.runInNewContext(api,sandbox);assert.equal(sandbox.window.NailsApi.getBaseUrl(),API);}}
const headers=await fs.readFile(dir+'/_headers','utf8');if(context.protectedPreview)assert.match(headers,/^\/\*\n  X-Robots-Tag: noindex/m);
await fs.writeFile('.cleanup-verification/release/artifact-'+context.target+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify({target:context.target,pages:pages.length,files:report.files,stagingLeak:false,configuration:context.production?API:STAGING_API}));
