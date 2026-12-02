import {readLocalKey,signedRequest} from './client.mjs';
import {fileURLToPath} from 'node:url';
const key=readLocalKey(process.env.CATALOGUE_OPERATOR_KEY_FILE||fileURLToPath(new URL('../../.cleanup-verification/phase2c/keys/operator.dpapi',import.meta.url)));
const result=await signedRequest('https://nbd-catalogue-phase2c-staging.hersraghav93.workers.dev','/ops/status','operator',key);
try {
 const r=await fetch('https://seo-phase2c-publication.nailsbydivya-staging.pages.dev/publication-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Manifest unavailable');const hosted=await r.json();
 if(hosted.revision!==result.revision||hosted.artifactId!==result.artifactId)result.warnings.push('HOSTED_MANIFEST_DISAGREEMENT');
} catch {result.warnings.push('HOSTED_MANIFEST_UNAVAILABLE');}
if(process.env.CATALOGUE_JOURNAL_FILE)try {
 const {readFile}=await import('node:fs/promises');
 const journal=JSON.parse(await readFile(process.env.CATALOGUE_JOURNAL_FILE,'utf8'));
 if(journal.active?.artifactId!==result.artifactId)result.warnings.push('JOURNAL_DISAGREEMENT');
} catch {result.warnings.push('JOURNAL_UNAVAILABLE');}
console.log(JSON.stringify(result,null,2));
// A local operator/approved existing check can expose a warning without sending
// emails or provisioning a notification provider. No unattended alert is claimed.
if(result.warnings.length)process.exitCode=2;
