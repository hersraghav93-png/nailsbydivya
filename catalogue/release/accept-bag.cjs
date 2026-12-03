// Only our disposable anonymous staging bag is written. No transaction/auth/email calls.
const {chromium}=require('../node_modules/playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base='https://release-seo-candidate.nailsbydivya-staging.pages.dev',api='https://nailsbydivya-staging-api.onrender.com';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),c=await browser.newContext({viewport:{width:390,height:950}}),p=await c.newPage(),result={writes:[],errors:[],returningBag:false};
 p.on('pageerror',e=>result.errors.push(e.message));
 await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(['GET','HEAD','OPTIONS'].includes(q.method()))return r.continue();if(u.origin===api&&((u.pathname==='/api/cart/items'&&q.method()==='POST')||(u.pathname==='/api/cart'&&q.method()==='DELETE'))){result.writes.push(q.method()+' '+u.pathname);return r.continue();}return r.abort();});
 try{
  await p.goto(base+'/products/classic-micro-french/',{waitUntil:'networkidle'});await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:60000});
  // Genuine first verification; intercept only the forced pre-add check to test failure UI.
  await p.route(api+'/api/products/WORK-002',async r=>{await new Promise(resolve=>setTimeout(resolve,800));return r.fulfill({status:503,contentType:'application/json',body:'{}'});});
  await p.locator('#product-modal-add-bag').click();await p.waitForFunction(()=>document.querySelector('#product-modal-feedback').textContent.includes('Confirming the current'));
  await p.waitForFunction(()=>document.querySelector('#product-modal-feedback').textContent.includes('couldn’t confirm'),{timeout:30000});assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);result.failedPreflightFeedback=true;
  await p.unroute(api+'/api/products/WORK-002');await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:60000});
  const response=p.waitForResponse(r=>r.url()===api+'/api/cart/items'&&r.request().method()==='POST');await p.locator('#product-modal-add-bag').click();assert.equal((await response).status(),201);
  await p.waitForFunction(()=>document.querySelector('#cart-drawer-overlay').getAttribute('aria-hidden')==='false');
  const token=await p.evaluate(()=>NailsApi.getCartSessionToken());assert.ok(token);
  await p.goto(base+'/',{waitUntil:'networkidle'});await p.waitForFunction(()=>document.querySelector('#mobile-cart-count').textContent==='1',{timeout:60000});
  const bag=await p.evaluate(async()=>{const b=await NailsApi.getCart();return {items:b.items.map(i=>({sku:i.sku,unitPrice:i.unitPrice})),sameSession:!!NailsApi.getCartSessionToken(),shoppingStarted:!!window.NBD_SHOPPING_STARTED};});
  assert.equal(bag.items.length,1);assert.equal(bag.items[0].sku,'WORK-002');assert.equal(await p.evaluate(()=>NailsApi.getCartSessionToken()),token);result.returningBag=true;result.bag=bag;
  assert.deepEqual(result.errors,[]);await p.screenshot({path:'.cleanup-verification/release/returning-bag-390.png',fullPage:false,animations:'disabled'});
 }finally{try{if(await p.evaluate(()=>!!window.NailsApi?.getCartSessionToken()))await p.evaluate(()=>NailsApi.clearCart());result.bagCleared=true;}finally{await browser.close();fs.writeFileSync('.cleanup-verification/release/returning-bag.json',JSON.stringify(result,null,2));}}
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
