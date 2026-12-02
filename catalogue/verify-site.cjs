// Read-only application smoke. All mutation requests, including auth email,
// bookings, orders and AI calls, are blocked at the browser boundary.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev',output='.cleanup-verification/phase2c';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),results=[];
 try {
  for(const width of [320,360,390,430,768,1024,1440]) {
   const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
   const r=await page.goto(base+'/',{waitUntil:'networkidle'});assert.equal(r.status(),200);
   assert.equal(await page.locator('#shop article[data-product-sku]').count(),20);
   assert.equal(await page.locator('#shop [data-product-sku="PAR-009"],#shop [data-product-sku="CAS-004"]').count(),0);
   assert.equal(await page.locator('.brand-icon').first().evaluate(n=>n.complete&&n.naturalWidth>0),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.screenshot({path:`${output}/homepage-${width}.png`,fullPage:false});
   if([390,1440].includes(width)) {
    const buttons=page.locator('[data-action="service-book"]');assert.equal(await buttons.count(),6);
    for(let i=0;i<6;i++) {
     const title=await buttons.nth(i).getAttribute('data-service-title');await buttons.nth(i).click();
     await page.locator('#service-modal').waitFor({state:'visible'});
     assert.equal(await page.locator('#service-modal-title').innerText(),title);
     if(!await page.locator('#service-booking-form').isVisible()) {
      await page.locator('#service-quote-intro').waitFor({state:'visible'});
      await page.locator('#service-quote-continue').click();
     }
     assert.equal(await page.locator('#service-booking-form').isVisible(),true);
     await page.locator('#service-requested-date').waitFor({state:'visible'});
     await page.locator('#service-modal-close').click();results.push({width,bookingDialog:title,submitted:false});
    }
    for(const path of ['/press-on-nails-india.html','/nail-extensions.html','/nail-art.html','/account.html']) {
     const r=await page.goto(base+path,{waitUntil:'networkidle'});assert.equal(r.status(),200);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);results.push({width,path,status:r.status()});
    }
   }
   assert.deepEqual(errors,[]);results.push({width,home:200,products:20,overflow:false,errors});await context.close();
  }
 } finally {await browser.close();fs.writeFileSync(`${output}/site-browser-results.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results));}
})().catch(e=>{console.error(e);process.exitCode=1});
