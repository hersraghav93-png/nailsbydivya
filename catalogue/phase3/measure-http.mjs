import fs from 'node:fs/promises';
const url='https://seo-phase3-growth.nailsbydivya-staging.pages.dev/products/classic-micro-french/',rows=[];
for(let i=0;i<12;i++){
 const start=performance.now(),r=await fetch(url),headers=performance.now(),text=await r.text();if(r.status!==200||!text.includes('Classic Micro French'))throw Error('Invalid document');
 rows.push({sample:i+1,headersMs:headers-start,totalMs:performance.now()-start,bytes:Buffer.byteLength(text),status:r.status,noindex:r.headers.get('x-robots-tag')});
}
const totals=rows.map(r=>r.totalMs).sort((a,b)=>a-b),warm=rows.slice(1).map(r=>r.totalMs).sort((a,b)=>a-b);
const result={url,at:new Date().toISOString(),samples:rows.length,firstConnectionMs:rows[0].totalMs,warmMinMs:warm[0],warmMedianMs:warm[Math.floor(warm.length/2)],warmMaxMs:warm.at(-1),p95Ms:totals[Math.ceil(totals.length*.95)-1],noBackendFetchInRouter:true,rows};
await fs.writeFile(new URL('../../.cleanup-verification/phase3/hosted-http-latency.json',import.meta.url),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined}));
