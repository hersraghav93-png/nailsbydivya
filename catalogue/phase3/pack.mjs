// Pages' documented direct-upload protocol, using Wrangler's BLAKE3 hash format.
// This packs public deployment bytes only. Connector credentials never leave the connector.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {createBLAKE3} from 'hash-wasm';
import {buildContext} from '../release/context.mjs';
const context=buildContext(process.argv.slice(2)),at=process.argv.indexOf('--directory'),dir=at<0?'catalogue/out/'+context.output:path.resolve(process.argv[at+1]);
if(!path.resolve(dir).startsWith(path.resolve('catalogue/out')+path.sep))throw Error('Only generated artifact directories may be packed');
const output=context.target==='phase3'?'.cleanup-verification/phase3/upload':'.cleanup-verification/release/upload-'+context.target+(at<0?'':'-withdrawal');await fs.mkdir(output,{recursive:true});
const types={html:'text/html',css:'text/css',js:'application/javascript',json:'application/json',xml:'application/xml',txt:'text/plain',png:'image/png',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml',ico:'image/x-icon'};
const special=['_worker.js','_routes.json','_headers','_redirects'],manifest={},files=[],hasher=await createBLAKE3();
async function walk(relative=''){for(const entry of await fs.readdir(path.join(dir,relative),{withFileTypes:true})){
 const name=path.posix.join(relative,entry.name);if(entry.isDirectory()){await walk(name);continue;}if(special.includes(name))continue;
 const b=await fs.readFile(path.join(dir,name)),extension=path.extname(name).slice(1),key=hasher.init().update(b.toString('base64')).update(extension).digest('hex').slice(0,32);
 if(!types[extension])throw Error('Unexpected public file type: '+name);manifest['/'+name]=key;files.push({name,key,bytes:b.length,type:types[extension]});
}}
await walk();await fs.writeFile(output+'/manifest.json',JSON.stringify(manifest));await fs.writeFile(output+'/files.json',JSON.stringify(files));
if(process.argv.includes('--batches')){
 const wanted=new Set(JSON.parse(await fs.readFile(output+'/missing.json','utf8'))),unique=new Map(files.filter(f=>wanted.has(f.key)).map(f=>[f.key,f])),batches=[];let current=[],size=0;
 async function flush(){if(!current.length)return;const index=batches.length,encoded=gzipSync(Buffer.from(JSON.stringify(current))).toString('base64');await fs.writeFile(`${output}/batch-${index}.base64`,encoded);batches.push({index,files:current.length,encodedLength:encoded.length,keys:current.map(f=>f.key)});current=[];size=0;}
 for(const f of unique.values()){
  if(size+f.bytes>500000&&current.length)await flush();current.push({key:f.key,value:(await fs.readFile(path.join(dir,f.name))).toString('base64'),metadata:{contentType:f.type},base64:true});size+=f.bytes;
 }
 await flush();await fs.writeFile(output+'/batches.json',JSON.stringify(batches));console.log(JSON.stringify({files:files.length,uniqueMissing:unique.size,batches:batches.length,encodedBytes:batches.reduce((n,b)=>n+b.encodedLength,0),largestBatch:Math.max(...batches.map(b=>b.encodedLength))}));
}else console.log(JSON.stringify({files:files.length,uniqueHashes:new Set(files.map(f=>f.key)).size,bytes:files.reduce((n,f)=>n+f.bytes,0)}));
