// Two representative release smoke samples, not a field CWV or INP claim.
import fs from 'node:fs/promises';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
const base='https://release-seo-candidate.nailsbydivya-staging.pages.dev',rows=[];
for(const [formFactor,path] of [['mobile','/products/classic-micro-french/'],['desktop','/']]){
 const chrome=await launch({chromePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',chromeFlags:['--headless=new','--disable-gpu','--no-sandbox']});
 try{
  const r=await lighthouse(base+path,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance'],formFactor,screenEmulation:{mobile:formFactor==='mobile',width:formFactor==='mobile'?390:1440,height:900,deviceScaleFactor:1,disabled:false},throttlingMethod:'simulate',throttling:formFactor==='mobile'?{rttMs:150,throughputKbps:1638.4,cpuSlowdownMultiplier:4}:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1},blockedUrlPatterns:['*onrender.com*','*google-analytics.com*']});
  const a=r.lhr.audits;rows.push({formFactor,path,at:new Date().toISOString(),lcpMs:a['largest-contentful-paint'].numericValue,cls:a['cumulative-layout-shift'].numericValue,tbtMs:a['total-blocking-time'].numericValue,bytes:a['total-byte-weight'].numericValue,score:r.lhr.categories.performance.score,runtimeError:r.lhr.runtimeError||null});
 }finally{await chrome.kill();}
}
await fs.writeFile('.cleanup-verification/release/lab-smoke.json',JSON.stringify({base,samplesPerPage:1,labOnly:true,rows},null,2));console.log(JSON.stringify(rows));
