// Anonymous staging reads only. Never signs in or submits a transaction.
const {chromium}=require('../node_modules/playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const after=Date.parse('2026-12-03T12:50:11.418Z')+15*60*1000;if(Date.now()<after)throw Error('The genuine inactivity interval has not elapsed; do not probe the backend early.');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),c=await browser.newContext({viewport:{width:390,height:950}}),p=await c.newPage(),requests=[],result={idleSince:'2026-12-03T12:50:11.418Z',sleepStateNotAssumed:true,checks:[]};
 try{
  await p.route('**/*',r=>['GET','HEAD','OPTIONS'].includes(r.request().method())?r.continue():r.abort());p.on('request',r=>{if(r.url().includes('nailsbydivya-staging-api.onrender.com'))requests.push(r.url());});
  await p.goto('https://release-seo-candidate.nailsbydivya-staging.pages.dev/products/classic-micro-french/',{waitUntil:'networkidle'});assert.equal(requests.length,0);
  for(const state of ['after-inactivity','warm']){
   const start=Date.now(),response=p.waitForResponse(r=>r.url().endsWith('/api/products/WORK-002'),{timeout:65000});await p.locator('#product-check-price').click();const r=await response,data=await r.json();await p.waitForFunction(()=>!document.querySelector('#product-check-price').disabled,{timeout:65000});
   const enabled=!(await p.locator('#product-modal-add-bag').isDisabled());result.checks.push({state,startedAt:new Date(start).toISOString(),ms:Date.now()-start,status:r.status(),enabled,price:await p.locator('#product-modal-price').innerText()});
   assert.equal(r.status(),200);assert.equal(enabled,true);assert.ok((await p.locator('#product-modal-price').innerText()).includes('₹'+data.product.effectivePrice.toLocaleString('en-IN')));
  }
  await p.screenshot({path:'.cleanup-verification/release/cold-price-390.png',fullPage:false,animations:'disabled'});
 }finally{await browser.close();fs.writeFileSync('.cleanup-verification/release/cold-acceptance.json',JSON.stringify(result,null,2));}
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
