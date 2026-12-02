import {createHash} from 'node:crypto';
export const hash = value => createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
export function validateSnapshot(input, now=Date.now(), maxAgeMs=3600000) {
  if(input?.schemaVersion!==1 || input.currency!=='INR' || !Array.isArray(input.products) || !input.products.length) throw Error('Incomplete catalogue; keeping last publication');
  const time=Date.parse(input.verifiedAt);
  if(!Number.isFinite(time)||time>now+60000||now-time>maxAgeMs) throw Error('Untrusted or expired source timestamp');
  const skus=new Set(),slugs=new Set();
  const products=input.products.map(p=>{
    if(!/^[A-Z0-9-]+$/.test(p.sku)||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||skus.has(p.sku)||slugs.has(p.slug)) throw Error('SKU/slug collision or invalid identity');
    skus.add(p.sku);slugs.add(p.slug);
    for(const field of ['name','description','categoryId','categoryName']) if(typeof p[field]!=='string'||!p[field].trim()) throw Error('Missing public '+field);
    if(!Number.isFinite(p.basePrice)||!Number.isFinite(p.effectivePrice)||p.basePrice<=0||p.effectivePrice<=0||p.effectivePrice>p.basePrice||typeof p.isPromoApplied!=='boolean'||typeof p.isAvailable!=='boolean'||typeof p.isMadeToOrder!=='boolean') throw Error('Invalid authoritative commercial data');
    if(p.isPromoApplied!==(p.effectivePrice<p.basePrice)) throw Error('Inconsistent promotional pricing');
    if(!Number.isFinite(Date.parse(p.modifiedAt)) || !Array.isArray(p.images)||!p.images.length||!Array.isArray(p.variants)) throw Error('Incomplete public product');
    const images=p.images.map(i=>{
      if(typeof i.imageUrl!=='string'||!/^assets\/[a-zA-Z0-9_ .\/-]+\.(png|jpe?g|webp|avif)$/i.test(i.imageUrl)||i.imageUrl.includes('..')) throw Error('Unsafe image path');
      return {imageUrl:i.imageUrl,altText:String(i.altText||p.name)};
    });
    // Explicit allowlist: identifiers/SQL/audit/customer/internal fields never reach artifacts.
    return {sku:p.sku,slug:p.slug,name:p.name,description:p.description,categoryId:p.categoryId,categoryName:p.categoryName,
      craftsmanshipDetails:typeof p.craftsmanshipDetails==='string'?p.craftsmanshipDetails:'',basePrice:p.basePrice,effectivePrice:p.effectivePrice,
      isPromoApplied:p.isPromoApplied,promoName:p.isPromoApplied?String(p.promoName||'Offer price'):null,isAvailable:p.isAvailable,isMadeToOrder:p.isMadeToOrder,
      modifiedAt:p.modifiedAt,images,variants:p.variants.map(v=>{
        if(!['shape','length','sizingMode'].every(key=>typeof v[key]==='string'&&v[key].trim())||!Number.isFinite(v.priceAdjustment))throw Error('Invalid public variant');
        return {shape:v.shape,length:v.length,sizingMode:v.sizingMode,priceAdjustment:v.priceAdjustment};
      })};
  }).sort((a,b)=>a.sku.localeCompare(b.sku));
  const commercialValidUntil=input.commercialValidUntil??null;
  if(commercialValidUntil!==null&&!Number.isFinite(Date.parse(commercialValidUntil)))throw Error('Invalid commercial boundary');
  // Source bookkeeping timestamps are not a public content revision. A real
  // promotion boundary is: it must invalidate offers even with an idle source.
  return {schemaVersion:1,currency:'INR',verifiedAt:input.verifiedAt,commercialValidUntil,
    revision:hash({products:products.map(({modifiedAt,...publicContent})=>publicContent),commercialValidUntil}),products};
}
export function advanceRegistry(snapshot, previous={}, policy) {
  const routes=structuredClone(previous.routes||{}), seen=new Set();
  for(const p of snapshot.products){
    if(policy.retired.some(x=>x.sku===p.sku)) throw Error('Retired product in active export');
    const old=routes[p.sku];
    if(old && old.slug!==p.slug) throw Error('Published slug is immutable: '+p.sku);
    if(Object.values(routes).some(x=>x.sku!==p.sku&&x.slug===p.slug)) throw Error('Published or retired slug collision');
    routes[p.sku]={sku:p.sku,slug:p.slug,status:'published'};seen.add(p.sku);
  }
  for(const [sku,r] of Object.entries(routes)) if(!seen.has(sku)) r.status='retired';
  for(const r of policy.retired) routes[r.sku]={...r,status:'retired'};
  return routes;
}
