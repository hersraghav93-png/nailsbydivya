import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createPrivateKey} from 'node:crypto';
import {FileStore} from './publication.mjs';
import {buildPublication} from './build.mjs';
import {verifyHosted} from './verify-publication.mjs';
import {readLocalKey,signedRequest} from './control/client.mjs';
import {publishControlled} from './control/publisher.mjs';
const base='https://nbd-catalogue-phase2c-staging.hersraghav93.workers.dev';
const preview='https://seo-phase2c-publication.nailsbydivya-staging.pages.dev';
const key=process.env.CI==='true'&&process.env.PUBLISHER_KEY_SOURCE==='protected-ci'
 ?createPrivateKey({key:Buffer.from(process.env.CATALOGUE_PUBLISHER_PKCS8||'','base64'),format:'der',type:'pkcs8'})
 :readLocalKey(process.env.CATALOGUE_PUBLISHER_KEY_FILE||fileURLToPath(new URL('../.cleanup-verification/phase2c/keys/publisher.dpapi',import.meta.url)));
const call=(path,value)=>signedRequest(base,path,'publisher',key,value);
await fs.mkdir(new URL('./state/phase2c',import.meta.url),{recursive:true});
const store=new FileStore(fileURLToPath(new URL('./state/phase2c',import.meta.url)));
const result=await publishControlled({call,store,force:process.env.CATALOGUE_FORCE_BUILD==='true',build:async(...args)=>{
 if(process.env.CATALOGUE_CONTROL_EXPERIMENT!=='true')throw Error('PERFORMANCE_GATE_NOT_ACCEPTED: controlled delivery is an isolated staging experiment');
 return buildPublication(...args);
},
 readActive:async()=>{const r=await fetch(preview+'/publication-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(r.status===404)return null;if(!r.ok)throw Error('HOSTED_MANIFEST_UNAVAILABLE');return r.json();},
 verify:(url,candidate,commercial)=>verifyHosted(url,candidate,fetch,commercial),
 deploy:async candidate=>{
  const account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
  if(!account||!token)throw Error('STAGING_DEPLOY_CREDENTIAL_REQUIRED: no-change renewal needs no Pages token; a changed publication does');
  const root=`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/nailsbydivya-staging`;
  const api=async(url,options={})=>{const r=await fetch(url,{...options,headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000)});const d=await r.json();if(!r.ok||!d.success)throw Error('STAGING_PAGES_REQUEST_FAILED');return d.result;};
  const info=await api(root);if(info.production_branch==='seo-phase2c-publication')throw Error('PREVIEW_BECAME_PRODUCTION');
  const form=new FormData();form.append('branch','seo-phase2c-publication');form.append('manifest','{}');
  form.append('commit_hash',execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
  form.append('commit_dirty',String(Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim())));
  form.append('_worker.js',new Blob([await fs.readFile(new URL('./out/_worker.js',import.meta.url))],{type:'application/javascript+module'}),'_worker.js');
  const dep=await api(root+'/deployments',{method:'POST',body:form});
  for(let i=0;i<24;i++){const d=await api(root+'/deployments/'+dep.id);if(d.latest_stage.status==='failure')throw Error('DEPLOY_FAILED');if(d.latest_stage.name==='deploy'&&d.latest_stage.status==='success')return dep;await new Promise(r=>setTimeout(r,2500));}
  throw Error('DEPLOY_TIMEOUT');
 }});
console.log(JSON.stringify(result));
