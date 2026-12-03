// Hosted Phase 3 acceptance. Only our anonymous staging bag may be written.
// Orders, bookings, emails, payments and AI-provider writes are blocked.
const {chromium}=require('../node_modules/playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.PHASE3_URL||'https://seo-phase3-growth.nailsbydivya-staging.pages.dev',onlyServices=process.argv.includes('--services-only');
const api='https://nailsbydivya-staging-api.onrender.com',dir=process.env.NBD_EVIDENCE_DIR||'.cleanup-verification/phase3';
const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2});
const result={base,prices:[],journeys:[],failures:[],orderSubmissions:0,bookingSubmissions:0,emailSubmissions:0,providerSubmissions:0};
(async()=>{
 assert.match(base,/^https:\/\/(?:seo-phase3-growth|release-seo-candidate)\.nailsbydivya-staging\.pages\.dev$/);
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 async function context(width,bag=false){const c=await browser.newContext({viewport:{width,height:1000}});await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());const allowed=bag&&u.origin===api&&((u.pathname==='/api/cart/items'&&q.method()==='POST')||(u.pathname==='/api/cart'&&q.method()==='DELETE'));return ['GET','HEAD','OPTIONS'].includes(q.method())||allowed?r.continue():r.abort('blockedbyclient');});return c;}
 try{
  if(!onlyServices){
  const manifest=await fetch(base+'/publication-manifest.json').then(r=>r.json());
  const c=await context(1440),p=await c.newPage();
  for(const [sku,route]of Object.entries(manifest.routes).filter(([,r])=>r.status==='published')){
   await p.goto(base+'/products/'+route.slug+'/',{waitUntil:'networkidle'});
   assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);
   const response=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/products/'+sku,{timeout:30000});
   await p.locator('#product-check-price').click();const r=await response;assert.equal(r.status(),200,sku);const product=(await r.json()).product;
   await p.waitForFunction(()=>!document.querySelector('#product-check-price').disabled);
   const text=await p.locator('#product-modal-price').innerText();assert.ok(text.includes(money(product.effectivePrice)),sku);
   if(product.isPromoApplied)assert.equal(await p.locator('#product-modal-price del').innerText(),money(product.basePrice));
   assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),!product.isAvailable);
   result.prices.push({sku,name:product.name,basePrice:product.basePrice,effectivePrice:product.effectivePrice,promo:product.isPromoApplied,display:text});
  }
  assert.equal(result.prices.length,20);await c.close();
  for(const width of [320,360,390,430,768,1024,1440]){
   const c=await context(width,width===390||width===1440),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(()=>sessionStorage.setItem('DIVV_SESSION_HISTORY',JSON.stringify([{role:'user',content:'Synthetic sizing context; no AI-provider request'}])));
   await p.goto(base+'/products/classic-micro-french/?from=divv',{waitUntil:'networkidle'});
   await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled,{timeout:30000});
   const labels=await p.locator('#product-detail-gallery button').allTextContents();assert.deepEqual(labels,['On-hand photo','Design card']);
   await p.locator('#product-detail-gallery button').last().click();assert.equal(await p.locator('#product-detail-gallery button').last().getAttribute('aria-pressed'),'true');
   await p.locator('#product-detail-gallery button').first().click();
   await p.locator('#product-modal [data-size="Custom"]').click();assert.equal(await p.locator('#modal-custom-measurements').isVisible(),true);
   const inputs=p.locator('#modal-custom-measurements input');for(let i=0;i<await inputs.count();i++)await inputs.nth(i).fill(String([15,12,13,11,8][i]));
   await p.locator('#product-modal [data-size="S"]').click();assert.equal(await p.locator('#modal-custom-measurements').isVisible(),false);
   if(width===390||width===1440){
    try{
     const added=p.waitForResponse(r=>new URL(r.url()).pathname==='/api/cart/items'&&r.request().method()==='POST');await p.locator('#product-modal-add-bag').click();assert.equal((await added).status(),201);
     const bag=await p.evaluate(async()=>{const b=await NailsApi.getCart();return {items:b.items.map(i=>({sku:i.sku,unitPrice:i.unitPrice})),totals:b.totals};});
     assert.equal(bag.items.length,1);assert.equal(bag.items[0].sku,'WORK-002');assert.equal(bag.items[0].unitPrice,result.prices.find(p=>p.sku==='WORK-002').effectivePrice);
     await p.locator('#cart-checkout-cta').click();await p.waitForFunction(()=>document.querySelector('#checkout-modal').getAttribute('aria-hidden')==='false');await p.waitForTimeout(450);
     const style=await p.locator('#checkout-modal').evaluate(n=>({opacity:getComputedStyle(n).opacity,columns:getComputedStyle(n.querySelector('.checkout-grid')).gridTemplateColumns,card:getComputedStyle(n.querySelector('.modal-card')).backgroundColor}));
     assert.equal(style.opacity,'1');assert.ok(!/rgba\([^)]*, 0\)/.test(style.card));if(width===390)assert.equal(style.columns.split(' ').length,1);
     await p.screenshot({path:`${dir}/hosted-checkout-${width}.png`,fullPage:true,animations:'disabled'});
     assert.ok((await p.locator('#checkout-total-val').innerText()).includes(money(bag.items[0].unitPrice)));
     result.journeys.push({width,bag,checkout:style,orderSubmitted:false});await p.locator('#checkout-modal-close').click();
    }finally{await p.evaluate(()=>NailsApi.clearCart());}
   }
   await p.locator('#product-return-divv').click();await p.waitForFunction(()=>document.querySelector('#divv-widget-body').textContent.includes('Synthetic sizing context'));
   assert.equal(await p.locator('#divv-widget-modal').getAttribute('aria-hidden'),'false');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
   result.journeys.push({width,gallery:true,customAndPresetSizing:true,divvContext:true,overflow:false});await c.close();
  }
  // Real hosted UI, isolated intercepted catalogue failures. Not fake AI responses.
  for(const scenario of ['failure','malformed','unavailable','retired']){
   const c=await context(390),p=await c.newPage();await p.route(api+'/api/products/WORK-002',r=>r.fulfill({status:scenario==='failure'?503:scenario==='retired'?404:200,contentType:'application/json',body:JSON.stringify(scenario==='unavailable'?{product:{sku:'WORK-002',basePrice:1099,effectivePrice:599,isPromoApplied:true,isAvailable:false}}:{product:{sku:'WRONG'}})}));
   await p.goto(base+'/products/classic-micro-french/',{waitUntil:'networkidle'});await p.locator('#product-check-price').click();await p.waitForFunction(()=>!document.querySelector('#product-check-price').disabled);
   assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);assert.ok(!/Loading price/.test(await p.locator('#product-modal-price').innerText()));result.failures.push({scenario,disabled:true,label:await p.locator('#product-modal-price').innerText()});await c.close();
  }
  }
  for(const width of [390,1440]){
   const c=await context(width),p=await c.newPage();await p.goto(base+'/',{waitUntil:'networkidle'});const buttons=p.locator('[data-action="service-book"]');assert.equal(await buttons.count(),6);
   for(let i=0;i<6;i++){await buttons.nth(i).click();await p.locator('#service-modal').waitFor({state:'visible',timeout:30000});assert.equal(await p.locator('#service-modal').isVisible(),true);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await p.locator('#service-modal-close').click();await p.locator('#service-modal').waitFor({state:'hidden'});}
   result.journeys.push({width,sixServiceDialogs:true,bookingSubmitted:false});await c.close();
  }
 }finally{await browser.close();fs.writeFileSync(dir+(onlyServices?'/hosted-services.json':'/hosted-shopping.json'),JSON.stringify(result,null,2));}
 console.log(JSON.stringify({products:result.prices.length,journeys:result.journeys.length,failureStates:result.failures.length,orders:0,bookings:0,emails:0,providerCalls:0}));
})().catch(e=>{console.error(e);process.exitCode=1});
