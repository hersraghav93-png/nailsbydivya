// Read-only acceptance for retry, restored-state expiry and existing page shells.
const {chromium}=require('../node_modules/playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://seo-phase3-growth.nailsbydivya-staging.pages.dev',api='https://nailsbydivya-staging-api.onrender.com';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),result={shells:[],clockAcceleratedExpiry:false,retryRecovery:false};
 try{
  const c=await browser.newContext({viewport:{width:390,height:900}}),p=await c.newPage();
  await c.route('**/*',r=>['GET','HEAD','OPTIONS'].includes(r.request().method())?r.continue():r.abort());
  await p.clock.install();let failed=true;
  await p.route(api+'/api/products/WORK-002',r=>failed?r.fulfill({status:503,contentType:'application/json',body:'{"error":"temporary"}'}):r.continue());
  await p.goto(base+'/products/classic-micro-french/',{waitUntil:'networkidle'});await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-check-price').disabled);
  assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);failed=false;
  await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:30000});result.retryRecovery=true;
  await p.clock.fastForward(3600001);await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);assert.ok(!/₹\d/.test(await p.locator('#product-modal-price').innerText()));result.clockAcceleratedExpiry=true;
  await p.screenshot({path:'.cleanup-verification/phase3/hosted-expired-390.png',fullPage:false,animations:'disabled'});
  await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:30000});result.expiryRecovery=true;
  await p.screenshot({path:'.cleanup-verification/phase3/hosted-product-current-390.png',fullPage:false,animations:'disabled'});
  await c.close();
  for(const width of [320,360,390,430,768,1024,1440]){
   const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.route('**/*',r=>['GET','HEAD','OPTIONS'].includes(r.request().method())?r.continue():r.abort());
   for(const route of ['/account.html','/press-on-nails-india.html','/nail-extensions.html','/nail-art.html','/collections/everyday-press-ons/','/collections/bridal-press-ons/','/collections/party-press-ons/','/about/','/lookbook/','/guides/']){
    await p.goto(base+route,{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route+' '+width);result.shells.push({width,route,overflow:false});
    if(width===1440&&route==='/guides/')await p.screenshot({path:'.cleanup-verification/phase3/hosted-guides-1440-viewport.png',fullPage:false,animations:'disabled'});
   }
   assert.deepEqual(errors,[]);await c.close();
  }
 }finally{await browser.close();fs.writeFileSync('.cleanup-verification/phase3/hosted-commercial-extra.json',JSON.stringify(result,null,2));}
 console.log(JSON.stringify({shells:result.shells.length,retryRecovery:result.retryRecovery,clockAcceleratedExpiry:result.clockAcceleratedExpiry,expiryRecovery:result.expiryRecovery}));
})().catch(e=>{console.error(e);process.exitCode=1});
