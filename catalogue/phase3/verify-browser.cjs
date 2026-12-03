const {chromium}=require('../node_modules/playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.PHASE3_URL||'http://127.0.0.1:8788',dir=process.env.NBD_EVIDENCE_DIR||'.cleanup-verification/phase3';
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),rows=[];
 try {for(const width of [320,360,390,430,768,1024,1440]){
  const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),backend=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/onrender.com|localhost:3000/.test(r.url()))backend.push({method:r.method(),path:new URL(r.url()).pathname});});
  await p.route('**/*',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
  for(const [name,route]of [['product','/products/classic-micro-french/'],['guide','/guides/measure-press-on-nails/'],['home','/']]){
   await p.goto(base+route,{waitUntil:'networkidle'});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' '+width);
   const broken=await p.locator('img').evaluateAll(ns=>ns.filter(n=>n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&n.complete&&!n.naturalWidth).map(n=>n.src));assert.deepEqual(broken,[],name+' '+width);
   if(name==='product')assert.equal(await p.locator('#product-modal-add-bag').isDisabled(),true);
   if([390,1440].includes(width))await p.screenshot({path:`${dir}/${base.includes('127.0.0.1')?'local':'hosted'}-${name}-${width}.png`,fullPage:true,animations:'disabled'});
  }
  assert.deepEqual(backend,[],'Evergreen initial rendering must not wake the application backend');assert.deepEqual(errors,[]);
  rows.push({width,overflow:false,brokenImages:false,initialBackendRequests:backend.length,errors});await c.close();
 }}finally{await browser.close();fs.writeFileSync(`${dir}/${base.includes('127.0.0.1')?'local':'hosted'}-browser.json`,JSON.stringify(rows,null,2));}
 console.log(JSON.stringify(rows));
})().catch(e=>{console.error(e);process.exitCode=1});
