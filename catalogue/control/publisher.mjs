// Dependency-injected orchestration. The deployed coordinator is the authority
// for fences, source verification and active freshness; this journal is evidence.
export async function publishControlled({call,build,deploy,verify,readActive,store,force=false}) {
  const lease=await call('/publish/acquire',{});let state={};
  try {
    state=await store.read();
    const source=await call('/publish/snapshot',{...lease,prepare:force});
    const previous=await readActive();
    if(!force&&!source.deploymentRequired) {
      if(!previous||previous.revision!==source.snapshot.revision||previous.artifactId!==source.artifactId)throw Error('HOSTED_MANIFEST_MISMATCH');
      await store.write({...state,active:previous,lastOutcome:'renewed',lastVerifiedAt:source.snapshot.verifiedAt});
      return {status:'renewed',deploymentRequired:false,revision:source.snapshot.revision};
    }
    const candidate=await build(source.snapshot,previous||{});
    const deployment=await deploy(candidate);
    await verify(deployment.url,candidate,false);
    await call('/publish/activate',{...lease,revision:candidate.manifest.revision,artifactId:candidate.manifest.artifactId,previewUrl:deployment.url});
    await verify(candidate.manifest.origin,candidate,true);
    await store.write({active:candidate.manifest,previous:state.active,lastOutcome:'published',deployment:deployment.id});
    return {status:'published',deploymentRequired:true,deployment:deployment.id,revision:candidate.manifest.revision};
  } catch(error) {
    await store.write({...state,lastOutcome:'failed',lastFailureAt:new Date().toISOString()});throw error;
  } finally {try{await call('/publish/release',lease);}catch{}}
}
