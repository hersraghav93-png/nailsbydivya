/* Optional evergreen shopping state. Never used as payment authority. */
(function(root,factory){
 const create=factory();if(typeof module==='object'&&module.exports)module.exports=create;
 else if(root.NBD_PUBLICATION?.mode==='evergreen'){
 root.NBD_Commerce=create({
  fetchProduct:sku=>root.NailsApi.getProductBySku(sku).then(r=>r.product),
  allowed:root.NBD_PUBLICATION.products.map(p=>p.sku),
  onExpire:sku=>root.dispatchEvent(new CustomEvent('nbd-commercial-expired',{detail:{sku}}))
 });
 const expireRestored=()=>root.NBD_PUBLICATION.products.forEach(p=>root.NBD_Commerce.peek(p.sku));
 root.addEventListener('pageshow',expireRestored);
 root.document.addEventListener('visibilitychange',()=>{if(root.document.visibilityState==='visible')expireRestored();});
 }
})(typeof window==='object'?window:globalThis,function(){
 return function create({fetchProduct,allowed,now=Date.now,schedule=setTimeout,onExpire=()=>{}}){
  const states=new Map(),maxAge=3600000;
  const state=sku=>{if(!states.has(sku))states.set(sku,{generation:0,record:null,pending:null});return states.get(sku);};
  function invalidate(sku){const s=state(sku);s.generation++;s.record=null;s.pending=null;onExpire(sku);}
  function peek(sku){const s=state(sku);if(s.record&&(now()>=s.record.expiresAt||now()<s.record.verifiedAt)){invalidate(sku);return null;}return s.record?.product||null;}
  function verify(sku,{force=false}={}){
   if(!allowed.includes(sku))return Promise.reject(Object.assign(Error('Set not in the published collection'),{status:404}));
   const s=state(sku),cached=peek(sku);if(!force&&cached)return Promise.resolve(cached);if(s.pending)return s.pending;
   const generation=++s.generation,start=now();s.record=null;
   const pending=Promise.resolve().then(()=>fetchProduct(sku)).then(p=>{
    if(generation!==s.generation||now()-start>45000||now()<start)throw Error('Price verification superseded or timed out');
    if(p?.sku!==sku||typeof p.isAvailable!=='boolean'||typeof p.isPromoApplied!=='boolean'||!Number.isFinite(p.basePrice)||!Number.isFinite(p.effectivePrice)||p.basePrice<=0||p.effectivePrice<=0||p.effectivePrice>p.basePrice||p.isPromoApplied!==(p.effectivePrice<p.basePrice))throw Error('Invalid catalogue response');
    const record={product:p,verifiedAt:now(),expiresAt:now()+maxAge};s.record=record;
    schedule(()=>{if(s.record===record)invalidate(sku);},maxAge);
    return p;
   }).catch(error=>{if(s.generation===generation)invalidate(sku);throw error;}).finally(()=>{if(s.pending===pending)s.pending=null;});
   s.pending=pending;return pending;
  }
  return {verify,peek,invalidate,canBuy:sku=>{const p=peek(sku);return Boolean(p&&p.isAvailable&&!p.isArchived);},maxAgeMs:maxAge};
 };
});
