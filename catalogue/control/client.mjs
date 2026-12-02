import {execFileSync} from 'node:child_process';
import {createPrivateKey,sign,randomUUID} from 'node:crypto';
import {signingMessage} from './auth.mjs';

// Only public keys leave this computer. Private acceptance keys use Windows
// DPAPI and inherited access is removed by create-local-keys.ps1.
export function readLocalKey(file) {
  if(process.platform!=='win32')throw Error('Supply a protected key agent on this platform; plaintext keys are not accepted');
  const literal="'"+file.replaceAll("'","''")+"'";
  const code=`$s=(Get-Content -Raw -LiteralPath ${literal}).Trim() | ConvertTo-SecureString; $p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); try {[Runtime.InteropServices.Marshal]::PtrToStringBSTR($p)} finally {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}`;
  let encoded;
  try {encoded=execFileSync(process.env.NBD_POWERSHELL||'pwsh.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; "+code],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();}
  catch {throw Error('Protected staging key could not be opened by the current Windows user');}
  return createPrivateKey({key:Buffer.from(encoded,'base64'),format:'der',type:'pkcs8'});
}
export async function signedRequest(base,path,role,key,value={}) {
  if(!/^https:\/\/nbd-catalogue-phase2c-staging\.[a-z0-9-]+\.workers\.dev$/.test(base)&&!base.startsWith('http://127.0.0.1:'))throw Error('Only the isolated coordinator may be called');
  const body=JSON.stringify(value),timestamp=String(Date.now()),nonce=randomUUID(),request=new Request(base+path,{method:'POST',body});
  const signature=sign(null,await signingMessage(request,body,timestamp,nonce),key).toString('base64');
  const response=await fetch(base+path,{method:'POST',body,headers:{'Content-Type':'application/json','X-Publication-Role':role,'X-Publication-Time':timestamp,'X-Publication-Nonce':nonce,'X-Publication-Signature':signature},signal:AbortSignal.timeout(120000)});
  const result=await response.json();if(!response.ok)throw Error(`Coordinator ${response.status}: ${result.error}`);return result;
}
