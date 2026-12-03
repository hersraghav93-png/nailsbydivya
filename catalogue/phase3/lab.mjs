import fs from 'node:fs/promises';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
const label=process.argv[2]||'baseline',base=process.env.LAB_BASE||'https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
const dir=new URL('../../.cleanup-verification/phase3/',import.meta.url);await fs.mkdir(dir,{recursive:true});
const rows=[];
for(const formFactor of (process.env.LAB_DIAGNOSTICS?['mobile']:['mobile','desktop']))for(const path of (process.env.LAB_DIAGNOSTICS?['/products/classic-micro-french/']:['/','/products/classic-micro-french/','/nail-extensions.html'])){
 const chrome=await launch({chromePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',chromeFlags:['--headless=new','--disable-gpu','--no-sandbox']});
 try {
  const r=await lighthouse(base+path,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance'],formFactor,
   screenEmulation:{mobile:formFactor==='mobile',width:formFactor==='mobile'?390:1440,height:900,deviceScaleFactor:1,disabled:false},
   throttlingMethod:'simulate',throttling:formFactor==='mobile'?{rttMs:150,throughputKbps:1638.4,cpuSlowdownMultiplier:4}:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1},
   blockedUrlPatterns:['*onrender.com*','*google-analytics.com*']});
  const a=r.lhr.audits,row={formFactor,path,url:base+path,at:new Date().toISOString(),lcpMs:a['largest-contentful-paint'].numericValue,cls:a['cumulative-layout-shift'].numericValue,tbtMs:a['total-blocking-time'].numericValue,bytes:a['total-byte-weight'].numericValue,score:r.lhr.categories.performance.score,runtimeError:r.lhr.runtimeError||null};
  if(process.env.LAB_DIAGNOSTICS){
   row.cpu=(a['bootup-time']?.details?.items||[]).map(i=>({...i,url:i.url?.replace(/\?.*$/,'')}));
   row.longTasks=(a['long-tasks']?.details?.items||[]).map(i=>({...i,url:i.url?.replace(/\?.*$/,'')}));
   row.mainThread=a['mainthread-work-breakdown']?.details?.items||[];
  }
  rows.push(row);await fs.writeFile(new URL(label+'-lab.json',dir),JSON.stringify({base,label,sampleCountPerPage:1,blockedBackendWritesAndReads:true,labOnly:true,rows},null,2));console.log(JSON.stringify(row));
 }finally{await chrome.kill();}
}
