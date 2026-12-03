// Local interception at the canonical origin verifies exact candidate bytes and
// genuine read-only production catalogue/CORS. This is NOT a production deployment.
const {chromium}=require('../node_modules/playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),result={shadowOrigin:true,productionWrites:0,stagingRequests:[],preview:{errors:[],backendRequests:0}};
 try{
  const c=await browser.newContext({viewport:{width:390,height:950}}),p=await c.newPage();p.on('pageerror',e=>result.preview.errors.push(e.message));p.on('request',r=>{if(r.url().includes('nails-ai-backend.onrender.com'))result.preview.backendRequests++;});
  await p.goto('https://release-production-config.nailsbydivya-staging.pages.dev/products/classic-micro-french/',{waitUntil:'networkidle'});result.preview.blocked=await p.evaluate(()=>window.NBD_RELEASE_PREVIEW===true);assert.equal(result.preview.blocked,true);assert.equal(result.preview.backendRequests,0);await c.close();
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/nailsbydivya-staging|nails-by-divya-staging/.test(r.url()))result.stagingRequests.push(new URL(r.url()).origin);});
  await context.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url());if(!['GET','HEAD','OPTIONS'].includes(q.method()))return r.abort();
   if(u.hostname!=='nailsbydivya.store')return r.continue();
   let name=decodeURIComponent(u.pathname).slice(1);if(!name||name.endsWith('/'))name+='index.html';const file=path.resolve('catalogue/out/release-candidate',name),root=path.resolve('catalogue/out/release-candidate')+path.sep;if(!file.startsWith(root))return r.abort();
   try{const body=fs.readFileSync(file),type={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',xml:'application/xml',webp:'image/webp',woff2:'font/woff2',png:'image/png',svg:'image/svg+xml'}[file.split('.').pop()]||'application/octet-stream';return r.fulfill({status:200,contentType:type,body});}catch{return r.fulfill({status:404,body:'Not found'});}
  });
  await page.goto('https://nailsbydivya.store/products/classic-micro-french/',{waitUntil:'networkidle'});
  result.config=await page.evaluate(()=>({api:NailsApi.getBaseUrl(),project:NAILS_CONFIG.firebase.projectId,authDomain:NAILS_CONFIG.firebase.authDomain,preview:!!window.NBD_RELEASE_PREVIEW}));assert.equal(result.config.api,'https://nails-ai-backend.onrender.com');assert.equal(result.config.project,'nails-by-divya');assert.equal(result.config.preview,false);
  const response=page.waitForResponse(r=>r.url()==='https://nails-ai-backend.onrender.com/api/products/WORK-002',{timeout:60000});await page.locator('#product-check-price').click();const r=await response,product=(await r.json()).product;assert.equal(r.status(),200);await page.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:60000});result.price=await page.locator('#product-modal-price').innerText();assert.ok(result.price.includes('₹'+product.effectivePrice.toLocaleString('en-IN')));result.cors=r.headers()['access-control-allow-origin'];assert.equal(result.cors,'https://nailsbydivya.store');assert.deepEqual(result.stagingRequests,[]);assert.deepEqual(errors,[]);
  await page.screenshot({path:'.cleanup-verification/release/production-shadow-1440.png',fullPage:false,animations:'disabled'});await context.close();
 }finally{await browser.close();fs.writeFileSync('.cleanup-verification/release/production-config-browser.json',JSON.stringify(result,null,2));}
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
