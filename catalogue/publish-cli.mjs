import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {publish,FileStore} from './publication.mjs';
import {buildPublication} from './build.mjs';
import {verifyHosted} from './verify-publication.mjs';
import {execFileSync} from 'node:child_process';
const endpoint='https://nailsbydivya-staging-api.onrender.com/api/products/publication';
const account=process.env.CLOUDFLARE_ACCOUNT_ID, token=process.env.CLOUDFLARE_API_TOKEN;
const project='nailsbydivya-staging',branch='seo-phase2b-static';
const sourceRevision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const sourceDirty=Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim());
if(!account||!token)throw Error('Staging Cloudflare credentials required; no deployment attempted');
const store=new FileStore(fileURLToPath(new URL('./state',import.meta.url)));
async function api(path,method='GET',body){const r=await fetch('https://api.cloudflare.com/client/v4'+path,{method,headers:{Authorization:'Bearer '+token},body,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Cloudflare '+method+' returned '+r.status);const d=await r.json();if(!d.success)throw Error('Cloudflare request rejected');return d.result;}
const event=process.env.PUBLICATION_EVENT_ID?{id:process.env.PUBLICATION_EVENT_ID}:undefined;
const outcome=await publish({store,event,readActive:async()=>{
 const r=await fetch('https://seo-phase2b-static.nailsbydivya-staging.pages.dev/publication-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(r.status===404)return null;if(!r.ok)throw Error('Cannot reconcile hosted publication');return r.json();
},collect:async()=>{
 for(let attempt=0;attempt<3;attempt++)try{const r=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('Catalogue HTTP '+r.status);return await r.json();}catch(e){if(attempt===2)throw e;await new Promise(r=>setTimeout(r,1000*(attempt+1)));}
},build:buildPublication,deploy:async(candidate)=>{
 const projectInfo=await api(`/accounts/${account}/pages/projects/${project}`);if([branch,'seo-phase2b-candidate'].includes(projectInfo.production_branch))throw Error('Preview branch became production; refusing deployment');
 const active=await fetch('https://seo-phase2b-static.nailsbydivya-staging.pages.dev/publication-status.json',{cache:'no-store'});
 if(active.ok){const current=await active.json();if(Date.parse(current.verifiedAt)>Date.parse(candidate.manifest.verifiedAt))throw Error('Newer remote publication exists');}
 else if(active.status!==404)throw Error('Cannot verify current publication before deploying');
 const artifact=await fs.readFile(new URL('./out/_worker.js',import.meta.url));
 async function upload(targetBranch) {
 const form=new FormData();form.append('branch',targetBranch);form.append('manifest','{}');form.append('commit_hash',sourceRevision);form.append('commit_dirty',String(sourceDirty));form.append('_worker.js',new Blob([artifact],{type:'application/javascript+module'}),'_worker.js');
 const dep=await api(`/accounts/${account}/pages/projects/${project}/deployments`,'POST',form);
 for(let i=0;i<24;i++){const d=await api(`/accounts/${account}/pages/projects/${project}/deployments/${dep.id}`);if(d.latest_stage.status==='failure')throw Error('Preview deploy failed');if(d.latest_stage.name==='deploy'&&d.latest_stage.status==='success')break;if(i===23)throw Error('Preview deployment did not finish');await new Promise(r=>setTimeout(r,2500));}
 return dep;
 }
 // Verify the immutable deployment URL before switching the public preview.
 const preflight=await upload('seo-phase2b-candidate');await verifyHosted(preflight.url,candidate);
 const dep=await upload(branch);
 for(let i=0;i<12;i++)try{return {id:dep.id,...await verifyHosted('https://seo-phase2b-static.nailsbydivya-staging.pages.dev',candidate)};}catch(e){if(i===11)throw e;await new Promise(r=>setTimeout(r,1000));}
}});
console.log(JSON.stringify(outcome));
