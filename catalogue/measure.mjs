import fs from 'node:fs/promises';
const base=process.env.CATALOGUE_MEASURE_URL||'https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
const samples=[];
async function sample(label){const start=performance.now(),r=await fetch(base+'/products/classic-micro-french/',{signal:AbortSignal.timeout(15000)}),headersMs=performance.now()-start,body=await r.text();const row={label,at:new Date().toISOString(),status:r.status,headersMs:+headersMs.toFixed(2),totalMs:+(performance.now()-start).toFixed(2),bytes:body.length,revision:r.headers.get('x-catalogue-revision')};samples.push(row);await fs.writeFile(new URL('../.cleanup-verification/phase2c/performance.json',import.meta.url),JSON.stringify(samples,null,2));console.log(JSON.stringify(row));if(r.status!==200||!body.includes('Classic Micro French'))throw Error('Static page failed');}
for(let i=0;i<12;i++)await sample('warm-'+i);
if(process.argv.includes('--idle')){console.log('Starting 16-minute interval; no backend requests are made by this probe.');await new Promise(r=>setTimeout(r,960000));for(let i=0;i<8;i++)await sample('post-idle-'+i);}
