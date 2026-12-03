import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publishControlled} from '../control/publisher.mjs';
test('no-change renewals never build or upload and require no deployment credential',async()=>{
 let journal={},builds=0,uploads=0,releases=0;
 const result=await publishControlled({store:{read:async()=>journal,write:async x=>journal=x},call:async path=>{
  if(path.endsWith('/acquire'))return {epoch:0,token:'fixture',fence:1};
  if(path.endsWith('/release'))releases++;
  if(path.endsWith('/snapshot'))return {deploymentRequired:false,artifactId:'active',snapshot:{revision:'same',verifiedAt:new Date().toISOString()}};
 },readActive:async()=>({revision:'same',artifactId:'active'}),build:async()=>builds++,deploy:async()=>uploads++});
 assert.equal(result.status,'renewed');assert.equal(builds,0);assert.equal(uploads,0);assert.equal(releases,1);assert.equal(journal.lastOutcome,'renewed');
 assert.equal(journal.active.artifactId,'active');
});
test('changed data must build, verify noncommercial HTML, activate, then verify offers',async()=>{
 const steps=[];let journal={};
 const result=await publishControlled({store:{read:async()=>journal,write:async x=>journal=x},call:async path=>{
  steps.push(path);if(path.endsWith('/acquire'))return {epoch:0,token:'fixture',fence:1};
  if(path.endsWith('/snapshot'))return {deploymentRequired:true,snapshot:{revision:'new'}};
 },readActive:async()=>({}),build:async()=>({manifest:{revision:'new',artifactId:'hash',origin:'https://stage.test'}}),deploy:async()=>({id:'deployment',url:'https://candidate.test'}),verify:async(url,p,commercial)=>steps.push('verified:'+commercial)});
 assert.equal(result.status,'published');assert.ok(steps.indexOf('verified:false')<steps.indexOf('/publish/activate'));assert.ok(steps.indexOf('/publish/activate')<steps.indexOf('verified:true'));assert.equal(journal.lastOutcome,'published');
});
test('failed builds retain prior journal and release the fenced coordinator lease',async()=>{
 let journal={active:{revision:'old'}},released=false;
 await assert.rejects(()=>publishControlled({store:{read:async()=>journal,write:async x=>journal=x},call:async path=>{
  if(path.endsWith('/snapshot'))return {deploymentRequired:true,snapshot:{revision:'new'}};
  if(path.endsWith('/release'))released=true;
 },readActive:async()=>({}),build:async()=>{throw Error('Build fixture failure');}}));
 assert.equal(journal.active.revision,'old');assert.equal(journal.lastOutcome,'failed');assert.equal(released,true);
});

test('corrupt journal still releases the coordinator fence instead of wedging publication',async()=>{
 let released=false;
 await assert.rejects(()=>publishControlled({store:{read:async()=>{throw Error('Corrupt journal');},write:async()=>{}},call:async path=>{if(path.endsWith('/release'))released=true;}}),/Corrupt journal/);
 assert.equal(released,true);
});

test('an unchanged catalogue cannot report success when hosted artifact differs from the coordinator',async()=>{
 let uploaded=false,released=false;
 await assert.rejects(()=>publishControlled({store:{read:async()=>({}),write:async()=>{}},call:async path=>{
  if(path.endsWith('/snapshot'))return {deploymentRequired:false,artifactId:'expected',snapshot:{revision:'same'}};
  if(path.endsWith('/release'))released=true;
 },readActive:async()=>({revision:'same',artifactId:'wrong'}),deploy:async()=>uploaded=true}),/HOSTED_MANIFEST_MISMATCH/);
 assert.equal(uploaded,false);assert.equal(released,true);
});
