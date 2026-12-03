// Hosted browser negative acceptance. No orders, mail, bookings or AI requests.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),results=[];
 try {for(const fixture of ['malformed-time','old-artifact','old-epoch','stale-cache','delayed-status','outage']){
  const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();let writes=0,blockedAnalytics=0;
  await page.route('**/*',async route=>{
   const r=route.request();if(!['GET','HEAD','OPTIONS'].includes(r.method())){
    const u=new URL(r.url());
    if(u.origin==='https://nailsbydivya-staging-api.onrender.com'&&u.pathname==='/api/analytics/events')blockedAnalytics++;
    else writes++;
    return route.abort();
   }
   if(new URL(r.url()).pathname==='/commercial-status'){
    if(fixture==='outage')return route.abort();
    const real=await route.fetch(),body=await real.json();
    if(fixture==='malformed-time')body.checkedAt='not-a-date';
    if(fixture==='old-artifact')body.artifactId='0'.repeat(64);
    if(fixture==='old-epoch')body.epoch++;
    if(fixture==='delayed-status')body.checkedAt=new Date(Date.now()-10000).toISOString();
    return route.fulfill({status:200,contentType:'application/json',headers:{'Cache-Control':'no-store',...(fixture==='stale-cache'?{Age:'10'}:{})},body:JSON.stringify(body)});
   }
   return route.continue();
  });
  await page.goto(base+'/products/classic-micro-french/',{waitUntil:'networkidle'});
  await page.locator('#product-modal [data-size="S"]').click();
  await page.waitForFunction(()=>!document.querySelector('#product-modal-add-bag').disabled);
  await page.locator('#product-modal-add-bag').click();
  await page.waitForFunction(()=>window.NBD_PUBLICATION.expired===true);
  assert.equal(writes,0);assert.equal(await page.locator('#product-modal-add-bag').isDisabled(),true);
  assert.match(await page.locator('#product-modal-price').innerText(),/refreshed/);
  assert.equal(await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.some(n=>JSON.parse(n.textContent).offers)),false);
  results.push({fixture,writes,blockedAnalytics,expired:true,offers:false});await context.close();
 }}finally{await browser.close();fs.writeFileSync('.cleanup-verification/phase2c/control-browser-results.json',JSON.stringify(results,null,2));console.log(results);}
})().catch(e=>{console.error(e);process.exitCode=1;});
