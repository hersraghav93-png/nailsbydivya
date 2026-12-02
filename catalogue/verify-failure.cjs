const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const evidence=[];
 try {for(const expired of [false,true]){const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();let blocked=0;
   await page.route('**/*',route=>{if(route.request().url().includes('nailsbydivya-staging-api.onrender.com')){blocked++;return route.abort();}return route.continue();});
   if(expired)await context.addInitScript(()=>{Date.now=()=>Date.parse('2099-01-01T00:00:00Z');});
   const response=await page.goto('https://seo-phase2c-publication.nailsbydivya-staging.pages.dev/products/classic-micro-french/',{waitUntil:'networkidle'});
   await page.waitForTimeout(1500);assert.equal(response.status(),200);const price=await page.locator('#product-modal-price').innerText();
   if(expired){assert.ok(price.includes('refreshed'));assert.equal(await page.locator('#product-modal-add-bag').isDisabled(),true);assert.equal(await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.some(n=>JSON.parse(n.textContent).offers)),false);}
   else assert.ok(price.includes('599'));
   await page.screenshot({path:`.cleanup-verification/phase2c/${expired?'expiry':'outage'}-fixture.png`,fullPage:true});evidence.push({expired,blockedBackendCalls:blocked,price,status:response.status()});await context.close();
 }}finally{await browser.close();fs.writeFileSync('.cleanup-verification/phase2c/failure-browser.json',JSON.stringify(evidence,null,2));console.log(evidence);}
})().catch(e=>{console.error(e);process.exitCode=1});
