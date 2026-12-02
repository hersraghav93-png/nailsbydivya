import {load} from 'cheerio';
import {readFileSync} from 'node:fs';
import {hash,validateSnapshot,advanceRegistry} from './model.mjs';
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const money=p=>'₹'+p.toLocaleString('en-IN');
const rendererRevision=hash(readFileSync(new URL('./render.mjs',import.meta.url),'utf8'));
export function generate(input,{template,files,policy,previous={},origin='https://nailsbydivya.store',staging=true,controlUrl=null}) {
  const snapshot=validateSnapshot(input,Date.now(),policy.maxAgeMs), routes=advanceRegistry(snapshot,previous,policy);
  const expiresAt=new Date(Math.min(Date.parse(snapshot.verifiedAt)+policy.maxAgeMs,snapshot.commercialValidUntil?Date.parse(snapshot.commercialValidUntil):Infinity)).toISOString();
  const publication={revision:snapshot.revision,verifiedAt:snapshot.verifiedAt,expiresAt,products:snapshot.products,routes:Object.fromEntries(Object.values(routes).filter(r=>r.status==='published').map(r=>[r.sku,`/products/${r.slug}/`]))};
  const $base=load(template);const cards=new Map();
  for(const card of $base('#shop article[data-product-sku]').toArray()) cards.set($base(card).attr('data-product-sku'),$base.html(card));
  function price($,node,p,stale){
    $(node).empty();if(stale||!p.isAvailable){$(node).text(stale?'Price being refreshed — please ask Divya.':'This set is currently unavailable');return;}
    const row=$('<span class="product-price-row">');$(node).append(row);
    $(node).toggleClass('festive-pricing',p.isPromoApplied);
    if(p.isPromoApplied)row.append($('<del class="product-price-original">').text(money(p.basePrice)),' ');
    row.append($('<strong>').attr('class',p.isPromoApplied?'product-price-promo':'product-price-regular').text(money(p.effectivePrice)));
    if(p.isPromoApplied)row.append(' ',$('<span class="festive-offer-label">').text('Offer price'));
  }
  function cardHtml(p,stale){
    const $=load(cards.get(p.sku)||'<article class="product-card"><div class="product-image-wrap"><img></div><h3><a class="product-title-link"></a></h3><p class="product-description"></p><div class="product-price"></div><button class="product-view-btn" type="button">View set &amp; sizes</button></article>',null,false);
    $('article').attr('data-product-sku',p.sku); $('h3,h4').first().empty().append($('<a class="product-title-link">').attr('href',publication.routes[p.sku]).text(p.name));
    $('img').first().attr({src:'/'+p.images[0].imageUrl,alt:p.images[0].altText,loading:'lazy'}).removeAttr('srcset');
    $('.product-description').text(p.description); $('[data-product-category]').attr('data-product-category',p.categoryId);
    price($,'.product-price',p,stale); return $.html();
  }
  const documents={}, staleDocuments={}, pages={};
  const semanticShell=load(template);semanticShell('#main-content').empty();
  const templateHash=hash(semanticShell.html()+rendererRevision);
  const artifactId=hash({revision:snapshot.revision,templateHash,files,routes,origin,controlUrl});
  publication.artifactId=artifactId;
  function render(product,stale=false){
    const $=load(template);$('head').prepend('<base href="/">');
    if(product) $('script[type="application/ld+json"]').remove();
    if(product){
      const modal=$('#product-modal').remove();modal.attr('class','studio-product-page').removeAttr('role aria-hidden aria-modal');
      const title=modal.find('#product-modal-title');title.replaceWith($('<h1>').attr({id:'product-modal-title',class:'modal-title',tabindex:'-1'}).text(product.name));
      modal.find('#product-modal-desc').text(product.description);modal.find('#product-modal-category').text(product.categoryName);
      if(product.craftsmanshipDetails)modal.find('#product-modal-desc').after($('<p class="modal-desc">').text(product.craftsmanshipDetails));
      modal.find('#product-modal-desc').after($('<p class="modal-category-tag">').text(stale?'Please confirm current availability with Divya.':!product.isAvailable?'Currently unavailable':product.isMadeToOrder?'Handmade to order':'Available to order'));
      modal.find('#product-modal-image').attr({src:'/'+product.images[0].imageUrl,alt:product.images[0].altText,fetchpriority:'high'});
      price($,modal.find('#product-modal-price'),product,stale);
      modal.find('#product-modal-add-bag,#product-modal-checkout-btn').attr('disabled','disabled');
      if(stale||!product.isAvailable) modal.find('#product-modal-add-bag,#product-modal-checkout-btn').attr('hidden','hidden');
      const hidden=$('<section id="shop" hidden>').html(snapshot.products.map(p=>cardHtml(p,stale)).join(''));
      $('#main-content').empty().append(hidden,modal);
      modal.find('.product-detail-toolbar').prepend($('<nav aria-label="Breadcrumb" class="studio-text-link">').append($('<a href="/">').text('Home'),' / ',$('<a href="/#shop">').text('Press-ons'),' / '+product.name));
      modal.find('.product-detail-copy').append($('<nav aria-label="Related designs">').append('<h2>Explore another set</h2>',snapshot.products.filter(p=>p.sku!==product.sku&&p.categoryId===product.categoryId).slice(0,3).map(p=>$('<p>').append($('<a class="studio-text-link">').attr('href',publication.routes[p.sku]).text(p.name)))));
      $('html').attr('class','studio-set-route');
      const url=origin+publication.routes[product.sku], titleText=product.name+' Press-On Nails | Nails by Divya';
      $('title').text(titleText);$('meta[name="description"]').attr('content',product.description);$('link[rel="canonical"]').attr('href',url);
      for(const [key,value]of Object.entries({'og:type':'product','og:title':titleText,'og:description':product.description,'og:url':url,'og:image':origin+'/'+product.images[0].imageUrl,'og:image:alt':product.name})) $('meta[property="'+key+'"]').attr('content',value);
      $('meta[property="og:image:width"],meta[property="og:image:height"]').remove();
      for(const [key,value]of Object.entries({'twitter:title':titleText,'twitter:description':product.description,'twitter:image':origin+'/'+product.images[0].imageUrl,'twitter:image:alt':product.name})) $('meta[name="'+key+'"]').attr('content',value);
      const schema={'@context':'https://schema.org','@type':'Product',name:product.name,description:product.description,sku:product.sku,url,image:product.images.map(i=>origin+'/'+i.imageUrl),brand:{'@type':'Brand',name:'Nails by Divya'}};
      if(product.isMadeToOrder)schema.additionalProperty=[{'@type':'PropertyValue',name:'Made to order',value:true}];
      // Google does not list Schema.org MadeToOrder as a supported Offer availability.
      // Omit that recommended field rather than pretending custom-made stock is ready.
      if(!stale&&product.isAvailable) schema.offers={'@type':'Offer',priceCurrency:'INR',price:product.effectivePrice.toFixed(2),url,...(!product.isMadeToOrder?{availability:'https://schema.org/InStock'}:{})};
      $('head').append('<script type="application/ld+json">'+json(schema)+'</script>','<script type="application/ld+json">'+json({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home',origin+'/'],['Press-ons',origin+'/press-on-nails-india.html'],[product.name,url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))})+'</script>');
    }else{
      $('link[rel="canonical"]').attr('href',origin+'/');$('meta[property="og:url"]').attr('content',origin+'/');
      // Preserve editorial composition; replace each existing category track's data.
      const used=new Set();
      $('#shop article[data-product-sku]').each((_,node)=>{const sku=$(node).attr('data-product-sku'),p=snapshot.products.find(p=>p.sku===sku);if(!p)$(node).remove();else{$(node).replaceWith(cardHtml(p,stale));used.add(sku);}});
      const extra=snapshot.products.filter(p=>!used.has(p.sku)); if(extra.length) $('#shop .product-grid,.product-grid').first().append(extra.map(p=>cardHtml(p,stale)).join(''));
    }
    $('header a[href^="#"],footer a[href^="#"],#cart-empty-shop-btn').each((_,node)=>{const h=$(node).attr('href');if(h!=='#divv') $(node).attr('href','/'+h);});
    if(staging) $('meta[name="robots"]').attr('content','noindex, nofollow');
    if(stale) $('#product-modal-price').attr('role','status');
    const data={...publication,expired:stale,product:product||null,...(controlUrl?{
      verifiedAt:'__NBD_FRESH_VERIFIED_AT__',expiresAt:'__NBD_FRESH_EXPIRES_AT__',epoch:'__NBD_FRESH_EPOCH__',
      requireCommercialCheck:true}: {})};
    $('head').prepend('<script>window.NBD_PUBLICATION='+json(data)+';</script>');
    $('a.product-title-link').each((_,n)=>{const sku=$(n).closest('[data-product-sku]').attr('data-product-sku');if(publication.routes[sku]) $(n).attr('href',publication.routes[sku]);});
    return $.html();
  }
  for(const p of snapshot.products){const {modifiedAt,...content}=p;const path=publication.routes[p.sku],semantic=hash({content,templateHash});const lastmod=previous.pages?.[path]?.semantic===semantic?previous.pages[path].lastmod:snapshot.verifiedAt;
    pages[path]={semantic,lastmod};documents[path]=render(p);staleDocuments[path]=render(p,true);}
  documents['/']=render(null);staleDocuments['/']=render(null,true);
  const homeSemantic=hash({template:hash(template),products:snapshot.products.map(({modifiedAt,...content})=>content)});
  pages['/']={semantic:homeSemantic,lastmod:previous.pages?.['/']?.semantic===homeSemantic?previous.pages['/'].lastmod:snapshot.verifiedAt};
  for(const [name,text]of Object.entries(files)) {if(name==='index.html')continue;
    if(name.endsWith('.html')){const $=load(text);$('head').prepend('<base href="/">');$('meta[name="robots"]').attr('content','noindex, nofollow');
      if(!['admin.html','account.html'].includes(name)){
        $('link[rel="canonical"]').attr('href',origin+'/'+name);$('meta[property="og:url"]').attr('content',origin+'/'+name);
        const semantic=hash(text);pages['/'+name]={semantic,lastmod:previous.pages?.['/'+name]?.semantic===semantic?previous.pages['/'+name].lastmod:snapshot.verifiedAt};
      }
      $('a[href*="?set="]').each((_,n)=>{const m=$(n).attr('href').match(/[?&]set=([^&]+)/);if(m&&publication.routes[m[1]])$(n).attr('href',publication.routes[m[1]]);});
      documents['/'+name]=$.html();}
    else documents['/'+name]=text;
  }
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  documents['/sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.entries(pages).map(([p,m])=>'<url><loc>'+esc(origin+p)+'</loc><lastmod>'+m.lastmod+'</lastmod></url>').join('')+'</urlset>';
  // Commercial expiry does not retire a useful, canonical published page.
  staleDocuments['/sitemap.xml']=documents['/sitemap.xml'];
  const manifest={revision:snapshot.revision,artifactId,controlUrl,verifiedAt:snapshot.verifiedAt,expiresAt,routes,pages,staging,origin};
  documents['/publication-status.json']=JSON.stringify({revision:snapshot.revision,verifiedAt:snapshot.verifiedAt,expiresAt});
  documents['/publication-manifest.json']=JSON.stringify(manifest);
  documents['/catalogue-public.json']=JSON.stringify({currency:snapshot.currency,products:snapshot.products});
  return {manifest,documents,staleDocuments};
}
