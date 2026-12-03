// Genuine anonymous consultation through the existing isolated staging service.
// No owner identity, provider credential, customer email or transaction is used.
const {chromium}=require('../node_modules/playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const base='https://release-seo-candidate.nailsbydivya-staging.pages.dev',api='https://nailsbydivya-staging-api.onrender.com',browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),c=await browser.newContext({viewport:{width:390,height:950}}),p=await c.newPage(),result={base,actualProvider:true,turns:[],recommendations:[],transactions:0};
 try{
  await c.route('**/*',r=>{const q=r.request();return ['GET','HEAD','OPTIONS'].includes(q.method())||(q.url()===api+'/chat'&&q.method()==='POST')?r.continue():r.abort();});
  await p.goto(base+'/',{waitUntil:'networkidle'});await p.locator('#shop-divv-help').click();
  for(const message of ['How do I measure my nails for press-ons?','Compare Classic Micro French and Milky Almond Cloud for a short everyday look. Which would you suggest?','Can I order your first suggestion in a custom size?']){
   const pending=p.waitForResponse(r=>r.url()===api+'/chat'&&r.request().method()==='POST',{timeout:65000}),start=Date.now();await p.locator('#divv-input-field').fill(message);await p.locator('#divv-send-btn').click();const response=await pending,data=await response.json(),payload=response.request().postDataJSON();
   result.turns.push({message,status:response.status(),ms:Date.now()-start,historyTurns:payload.history?.length||0,reply:data.reply||null,error:data.error||null});
   if(response.status()!==200){result.providerUnavailable=true;await p.waitForTimeout(250);result.userMessageRetained=(await p.locator('#divv-widget-body').innerText()).includes(message);result.retryVisible=await p.locator('[data-divv-retry]').count()>0;await p.screenshot({path:'.cleanup-verification/release/divv-provider-failure-390.png',fullPage:false,animations:'disabled'});break;}
   assert.ok(data.reply?.length>40);assert.ok(!/couldn.t connect|temporarily unavailable/i.test(data.reply));await p.waitForFunction(()=>!document.querySelector('#divv-send-btn').disabled);
  }
  if(!result.providerUnavailable){
   assert.ok(result.turns[2].historyTurns>=4);await p.waitForTimeout(700);
   const cards=p.locator('[data-divv-product]');assert.ok(await cards.count()>0,'Real provider recommendations must resolve to actual catalogue products');
   result.recommendations=await cards.evaluateAll(ns=>ns.map(n=>({sku:n.dataset.divvProduct,href:n.getAttribute('href'),name:n.querySelector('h4')?.textContent,price:n.querySelector('[data-divv-price]')?.textContent})));
   assert.ok(result.recommendations.every(r=>!['PAR-009','CAS-004'].includes(r.sku)));
   await p.screenshot({path:'.cleanup-verification/release/divv-live-390.png',fullPage:false,animations:'disabled'});
   const first=cards.first(),sku=await first.getAttribute('data-divv-product');await first.click();assert.equal(await p.locator('#product-modal').getAttribute('data-active-sku'),sku);await p.locator('#product-return-divv').click();assert.ok((await p.locator('#divv-widget-body').innerText()).includes(result.turns[2].message));result.returnContext=true;
  }
 }finally{await browser.close();fs.writeFileSync('.cleanup-verification/release/divv-live.json',JSON.stringify(result,null,2));}
 console.log(JSON.stringify(result));if(result.providerUnavailable)process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=1});
