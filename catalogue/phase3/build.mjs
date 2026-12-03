import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import {generate} from '../render.mjs';
import {validateSnapshot,hash} from '../model.mjs';
import {prepareAssets} from './assets.mjs';
import {guides,collections,guideBody} from './content.mjs';
import {buildContext,loadBuildInputs} from '../release/context.mjs';
const context=buildContext(process.argv.slice(2)),root=path.resolve(fileURLToPath(new URL('../../',import.meta.url))),published=path.join(root,'catalogue/out',context.output),dist=published+'-build-'+Date.now();
const origin=context.origin;
await fs.mkdir(dist,{recursive:true});
let previous={};try{previous=JSON.parse(await fs.readFile(path.join(published,'publication-manifest.json'),'utf8'));}catch{}
const {snapshot,policy,firebase,registry,method}=await loadBuildInputs(context,root,process.argv.slice(2));
previous.routes={...Object.fromEntries(registry.map(r=>[r.sku,r])),...(previous.routes||{})};
const files={};for(const f of await fs.readdir(root))if(/\.(html|css|js)$/.test(f)&&!f.startsWith('test-')&&!f.startsWith('firebase-config.'))files[f]=await fs.readFile(path.join(root,f),'utf8');
files['firebase-config.js']=firebase;
const template=files['index.html'],base=generate(snapshot,{template,files,policy,previous,origin,staging:true});
const $home=load(template),sizeTable='<div class="reading-table-wrap">'+$home('#sizing-guide table').toString()+'</div>';
const safeProduct=p=>Object.fromEntries(['sku','slug','name','description','categoryId','categoryName','craftsmanshipDetails','images'].map(k=>[k,p[k]]));
const products=snapshot.products.map(safeProduct),bySku=Object.fromEntries(products.map(p=>[p.sku,p]));
const assets=await prepareAssets(root,dist,Object.entries(files).filter(([n])=>!n.startsWith('admin')).map(([,t])=>t),products),routes=base.manifest.routes;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const productUrl=p=>'/products/'+p.slug+'/';
function tiles(items){return '<div class="reading-products">'+items.map(p=>`<article><a href="${productUrl(p)}"><img src="/${p.images[0].imageUrl}" alt="${esc(p.images[0].altText)}" loading="lazy"><h3>${esc(p.name)}</h3></a><p>${esc(p.description)}</p><a class="studio-text-link" href="${productUrl(p)}">View set &amp; sizes</a></article>`).join('')+'</div>';}
const navigation='<a href="/lookbook/">Lookbook</a><a href="/press-on-nails-india.html">Press-ons</a><a href="/nail-extensions.html">At-home</a><a href="/about/">About</a><a href="/guides/">Guides</a><a href="/account.html">Account</a>';
const header=`<header class="reading-header"><a class="reading-brand" href="/"><img src="/assets/optimized/brand-mark-192.webp" alt="" width="30" height="30">Nails by Divya</a><nav class="reading-navigation" aria-label="Main">${navigation}</nav><details class="reading-menu"><summary>Explore</summary><div>${navigation}</div></details></header>`;
const footer=$home('footer').last().toString().replaceAll('href="#','href="/#').replaceAll('href="account.html"','href="/account.html"').replaceAll('href="admin.html"','href="/admin.html"');
const side=`<aside class="reading-side"><h2>A little guidance</h2>${guides.map(g=>`<a href="/guides/${g.slug}/">${g.title}</a>`).join('')}<a href="/press-on-nails-india.html">Explore handmade sets</a><a href="/nail-extensions.html">At-home service menu</a><a href="https://wa.me/918447391310">Ask Divya on WhatsApp</a></aside>`;
const schemas=(url,title,description,image,article=false)=>[
 {'@context':'https://schema.org','@type':article?'Article':'WebPage',name:title,headline:title,description,url,...(image?{image:origin+image}:{}),...(article?{author:{'@type':'Organization',name:'Nails by Divya',url:'https://nailsbydivya.store/'}}:{})},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Home','/'],...(url.includes('/guides/')&&url!==origin+'/guides/'?[['Guides','/guides/']]:[]),[title,new URL(url).pathname]].map(([name,p],i)=>({'@type':'ListItem',position:i+1,name,item:origin+p}))}
 ];
function reading(url,title,description,lead,body,photo,{article=false,sidebar=true,kicker='Nails by Divya · Studio notes'}={}){
 const img=photo?`<figure class="reading-figure"><img src="/${photo.images[0].imageUrl}" alt="${esc(photo.images[0].altText)}" fetchpriority="high"><figcaption>Genuine nail artwork from the Nails by Divya collection.</figcaption></figure>`:'';
 const full=origin+url;
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} | Nails by Divya</title><meta name="description" content="${esc(description)}"><meta name="robots" content="noindex, nofollow"><link rel="canonical" href="${full}"><meta property="og:type" content="${article?'article':'website'}"><meta property="og:site_name" content="Nails by Divya"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${full}"><meta property="og:image" content="${origin}/${photo?.images[0].imageUrl||'assets/optimized/brand-mark-192.webp'}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/optimized/favicon-64.png"><link rel="stylesheet" href="${assets.fontStylesheet}"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/studio.css"><link rel="stylesheet" href="/growth.css">${schemas(full,title,description,photo?'/'+photo.images[0].imageUrl:null,article).map(s=>'<script type="application/ld+json">'+JSON.stringify(s).replaceAll('<','\\u003c')+'</script>').join('')}</head><body class="reading-page">${header}<main class="reading-main" id="main-content"><ol class="reading-breadcrumb" aria-label="Breadcrumb"><li><a href="/">Home</a></li>${article?'<li><a href="/guides/">Guides</a></li>':''}<li aria-current="page">${title}</li></ol><div class="reading-intro"><div><p class="reading-kicker">${kicker}</p><h1>${title}</h1><p class="reading-lead">${lead}</p></div>${img}</div><div class="${sidebar?'reading-layout':''}"><article class="reading-copy">${body}</article>${sidebar?side:''}</div></main>${footer}</body></html>`;
}
const docs={...base.documents};
// Evergreen discovery projection contains no commercial fields, including hidden inline data.
for(const [route,html]of Object.entries(docs))if(route==='/'||route.startsWith('/products/')){
 const $=load(html),sku=Object.entries(routes).find(([,r])=>route===`/products/${r.slug}/`)?.[0];
 $('script').each((_,n)=>{if($(n).text().includes('window.NBD_PUBLICATION='))$(n).remove();});
 const seed={mode:'evergreen',products,routes:Object.fromEntries(products.map(p=>[p.sku,productUrl(p)])),product:sku?bySku[sku]:null};
 $('head').prepend('<script>window.NBD_PUBLICATION='+JSON.stringify(seed).replaceAll('<','\\u003c')+';</script>');
 $('.product-price').text('View set to check the current price');
 $('#product-modal-price').text('Check the current price and availability when you are ready.').attr({'aria-live':'polite',role:'status'});
 $('#product-modal-price').after('<button id="product-check-price" type="button">Check current price</button><p class="product-discovery-note">Current prices and purchasing options are checked with the studio catalogue. No purchase is enabled before verification.</p>');
 $('#product-modal-add-bag,#product-modal-checkout-btn').attr('disabled','disabled').removeAttr('hidden');
 $('#reviews h2').first().after('<button type="button" id="load-studio-reviews" class="studio-text-link">Read client reviews</button>');
 $('#verified-presson-offer').text('Check a set’s current price and any applicable offer in its product view.');
 $('#shop [data-price],#shop [data-original-price],#shop [data-offer-price]').removeAttr('data-price data-original-price data-offer-price');
 if(sku){
  $('#product-modal .product-detail-copy nav[aria-label="Related designs"]').remove();
  $('#product-modal .product-detail-layout').append('<section class="product-related"><h2>More from this edit</h2>'+tiles(products.filter(p=>p.categoryId===bySku[sku].categoryId&&p.sku!==sku).slice(0,3))+'</section>');
  $('#product-fit-title').after('<p><a href="/guides/measure-press-on-nails/">See the measuring guide</a> · <a href="/guides/choose-nail-shape-length-size/">Choose shape &amp; length</a></p>');
 }
 $('#faq details').each((_,n)=>{if(/How long do handmade/.test($(n).text()))$(n).find('p').text('Wear depends on your adhesive and care. Ask Divya about the directions supplied with your set; no fixed wear duration is promised here.');});
 docs[route]=$.html();
}
for(const g of guides){const p=bySku[g.photo],url='/guides/'+g.slug+'/';docs[url]=reading(url,g.title,g.description,g.lead,guideBody(g,sizeTable),p,{article:true});}
docs['/guides/']=reading('/guides/','A little guidance for your next set','Practical guides to measuring, choosing, applying and ordering handmade press-on nails, plus at-home appointment guidance.','Start with the question on your mind. These studio notes bring the existing sizing, kit and ordering guidance into one place.',`<ol class="reading-index">${guides.map(g=>`<li><div><h2><a href="/guides/${g.slug}/">${g.title}</a></h2><p>${g.description}</p></div></li>`).join('')}</ol>`,bySku['WORK-002'],{sidebar:false});
for(const c of collections){const list=products.filter(p=>c.categories.includes(p.categoryId)),url='/collections/'+c.slug+'/';if(!list.length)throw Error('Empty real collection: '+c.slug);docs[url]=reading(url,c.name,c.lead,c.lead,tiles(list)+`<section><h2>${c.question}</h2><p>${c.answer}</p><p><a href="/guides/measure-press-on-nails/">Find your fit</a> · <a href="/guides/ordering-and-appointments/">How ordering works</a></p></section>`,list[0],{sidebar:false,kicker:'The handmade press-on edit'});}
docs['/about/']=reading('/about/','Nail art with a personal touch','Meet the freelance artist behind Nails by Divya: hand-painted custom press-ons across India and personal at-home nail appointments in selected Delhi NCR areas.','“Nails are an intimate form of self-expression.” Divya paints each press-on set by hand after you order and brings nail appointments to your home.',`<section><h2>A set made around you</h2><p>Shape, finish and fit are part of the conversation. Choose a design from the collection or share an outfit or reference for a custom discussion. Divya checks your measurements with you before painting.</p></section><section><h2>Two ways to work with Divya</h2><p>Handmade soft-gel press-ons can be shipped across India. At-home appointments serve selected residential areas of South Delhi, Central Delhi, Gurgaon / Gurugram, Noida and Aerocity, subject to travel and schedule confirmation.</p><p>Appointments are reviewed manually. Published hours are Tuesday–Sunday, 12 PM–6 PM IST; Monday is closed.</p></section><section><h2>See the work, then start a conversation</h2><p>The photographs on this site are existing studio portfolio and catalogue assets. A portfolio reference is inspiration, not a ready-stock promise.</p><p><a href="/lookbook/">View Divya’s portfolio</a> · <a href="/nail-art.html">Discuss a custom design</a></p></section><section><h2>Direct studio contact</h2><p><a href="https://wa.me/918447391310">WhatsApp: +91 84473 91310</a><br><a href="https://www.instagram.com/nailsbydivya13/">Instagram: @nailsbydivya13</a></p></section>`,bySku['WED-005']);
const looks=$home('#lookbook-grid .lookbook-card').toArray().map(n=>({title:$home(n).find('.lookbook-title').text(),src:$home(n).find('img').attr('src')||$home(n).find('img').attr('data-src'),alt:$home(n).find('img').attr('alt')})).filter(p=>p.src);
docs['/lookbook/']=reading('/lookbook/','From Divya’s lookbook','Explore genuine nail-art portfolio photographs: French lines, hand-painted details, bridal references and chrome finishes.','A collection of the studio’s real work. Bring a photograph into your consultation to discuss colour, shape, length and detail.',`<div class="reading-portfolio">${looks.map(p=>`<figure><img src="${p.src}" alt="${esc(p.alt||p.title)}" loading="lazy"><figcaption>${esc(p.title)}</figcaption></figure>`).join('')}</div><p>Portfolio photographs are references for a conversation. Confirm any adaptation, timing and price directly with Divya.</p><div class="reading-actions"><a href="/nail-art.html" class="button primary-button">Discuss your design</a><a href="/press-on-nails-india.html">Explore the current collection</a></div>`,bySku['WED-001'],{sidebar:false,kicker:'Original portfolio · Nails by Divya'});
// Improve existing URLs rather than duplicating general commercial landing pages.
for(const route of ['/press-on-nails-india.html','/nail-extensions.html','/nail-art.html']){
 const $=load(docs[route]);
 $('main').append('<section class="reading-main"><h2>Before you choose</h2><div class="reading-actions"><a href="/guides/measure-press-on-nails/">Measure for press-ons</a><a href="/guides/press-ons-versus-extensions/">Press-ons or an appointment?</a><a href="/guides/ordering-and-appointments/">Ordering &amp; appointment details</a></div></section>');
 if(route==='/press-on-nails-india.html'){
  $('main').append('<section class="reading-main"><h2>Find your edit</h2><div class="reading-actions">'+collections.map(c=>`<a href="/collections/${c.slug}/">${c.name}</a>`).join('')+'</div>'+tiles(products)+'</section>');
  $('.product-price,[data-product-price]').text('Check the current price in set details');
 }
 docs[route]=$.html();
}
const pages={},rewrites=[];
function transform(html,route){
 const $=load(html);$('base').remove();$('head').prepend('<base href="/">');$('meta[name="robots"]').remove();$('head').append('<meta name="robots" content="'+(context.indexable&&!['/account.html','/admin.html'].includes(route)?'index, follow, max-image-preview:large':'noindex, nofollow')+'">');
 if(context.target!=='phase3')$('head').prepend('<script>window.NBD_RELEASE='+JSON.stringify({production:context.production})+';</script><script src="/release-guard.js"></script>');
 $('link[rel=stylesheet][href*="fonts.googleapis.com"],link[rel=preconnect][href*="fonts."]').remove();$('head').append('<link rel="stylesheet" href="'+assets.fontStylesheet+'"><link rel="stylesheet" href="/growth.css"><script defer src="/growth-referral.js"></script>');
  for(const f of assets.fonts.filter(f=>f.subset==='latin'&&f.style==='normal'))$('head').append($('<link>').attr({rel:'preload',as:'font',href:'/'+f.file,type:'font/woff2',crossorigin:''}));
 $('link[rel=canonical]').attr('href',origin+route);$('meta[property="og:url"]').attr('content',origin+route);
 const image=src=>{const name=src?decodeURIComponent(src.replace(/^\//,'').split('?')[0]):src;return assets.map[name];};
 const firstImage=$('main img').filter((_,n)=>!$(n).closest('[hidden]').length).first()[0];
 $('img').each((_,n)=>{
  const src=$(n).attr('src')||$(n).attr('data-src'),a=image(src);if(!a)return;
  $(n).attr('src',a.src);if(a.srcset)$(n).attr({srcset:a.srcset,sizes:route.startsWith('/products/')?'(min-width: 1024px) 520px, (min-width: 681px) 48vw, 100vw':'(min-width: 1024px) 600px, (min-width: 681px) 50vw, 100vw',width:a.width,height:a.height});
  if($(n).closest('#shop,.reading-products').length)$(n).attr('sizes','(min-width: 1024px) 300px, (min-width: 681px) 45vw, 80vw');
  if($(n).closest('.reading-portfolio').length)$(n).attr('sizes','(min-width: 1024px) 360px, 45vw');
  if($(n).attr('data-src'))$(n).attr('data-src',a.src);
  if(n===firstImage||$(n).is('#product-modal-image')||$(n).closest('.reading-intro').length)$(n).attr({loading:'eager',fetchpriority:'high'});else $(n).attr('loading','lazy');
 });
 $('[data-photo-sources]').each((_,n)=>{let v=$(n).attr('data-photo-sources');for(const[k,a]of Object.entries(assets.map))v=v.replaceAll(k,a.src);$(n).attr('data-photo-sources',v);});
 $('meta[property="og:image"],meta[name="twitter:image"]').each((_,n)=>{const content=$(n).attr('content');try{const p=new URL(content,origin).pathname,a=image(p);if(a){$(n).attr('content',origin+(a.full||a.src));if($(n).attr('property')==='og:image'){$('meta[property="og:image:width"]').attr('content',a.fullWidth||a.width);$('meta[property="og:image:height"]').attr('content',a.fullHeight||a.height);}}}catch{}});
 $('script[type="application/ld+json"]').each((_,n)=>{
  const clean=value=>{if(Array.isArray(value))return value.filter(x=>x?.['@type']!=='Offer').map(clean);if(value&&typeof value==='object'){const result=Object.fromEntries(Object.entries(value).filter(([k])=>!['offers','makesOffer','aggregateRating','review'].includes(k)).map(([k,v])=>[k,clean(v)]));if(value['@type']==='ImageObject'){try{const a=image(new URL(value.contentUrl||value.url,origin).pathname);if(a){result.width=a.width;result.height=a.height;}}catch{}}return result;}if(typeof value==='string'){try{const a=image(new URL(value,origin).pathname);if(a)return origin+(a.full||a.src);}catch{}return value.replaceAll('https://nailsbydivya.store',origin);}return value;};
  try{$(n).text(JSON.stringify(clean(JSON.parse($(n).text()))));}catch{throw Error('Invalid structured data: '+route);}
 });
 $('a[href]').each((_,n)=>{let h=$(n).attr('href');if(h.startsWith('#'))h='/'+h;if(/^\.\/#/.test(h))h='/'+h.slice(2);if(h==='index.html')h='/';if(/^(account|admin|press-on-nails-india|nail-extensions|nail-art)\.html$/.test(h))h='/'+h;const m=h.match(/[?&]set=([^&]+)/);if(m&&bySku[m[1]])h=productUrl(bySku[m[1]]);$(n).attr('href',h);});
 $('footer').append('<div class="reading-main" style="padding-block:1rem"><a href="/guides/" style="color:inherit">Sizing, application &amp; ordering guides</a> · <a href="/about/" style="color:inherit">About Divya</a> · <a href="/lookbook/" style="color:inherit">Lookbook</a></div>');
 if($('script[src^="script.js"]').length){
  if(!$('script').toArray().some(n=>$(n).text().includes('window.NBD_PUBLICATION=')))$('head').prepend('<script>window.NBD_PUBLICATION='+JSON.stringify({mode:'evergreen',products,routes:Object.fromEntries(products.map(p=>[p.sku,productUrl(p)])),product:null})+';</script>');
  $('script[src="script.js?v=seo-phase-1"]').before('<script src="/assets/growth-assets.js"></script><script src="/growth-commerce.js"></script>');
 }
 if(route.startsWith('/products/')){
  $('title').text(bySku[Object.keys(routes).find(k=>route===`/products/${routes[k].slug}/`)].name+' Press-On Nails | Nails by Divya');
  // Hidden generic form placeholders are not live prices either.
  $('[id^="checkout-"][id$="-val"],#service-modal-price').text('—');
 }
 let result=$.html();if(route.startsWith('/products/'))result=result.replace(/₹[\d,]+(?:\.\d+)?/g,'Check current price');
 const normalized=hash(result);pages[route]={semantic:normalized,lastmod:previous.pages?.[route]?.semantic===normalized?previous.pages[route].lastmod:new Date().toISOString()};
 return result;
}
for(const [route,text]of Object.entries(docs)){
 if(!route.endsWith('.html')&&route!=='/'&&!route.startsWith('/products/')&&!route.startsWith('/guides/')&&!route.startsWith('/collections/')&&!['/lookbook/','/about/'].includes(route))continue;
 if(route.startsWith('/publication')||route==='/catalogue-public.json')continue;
 const html=transform(text,route),file=route==='/'?'index.html':route.endsWith('/')?route.slice(1)+'index.html':route.slice(1);
 await fs.mkdir(path.dirname(path.join(dist,file)),{recursive:true});await fs.writeFile(path.join(dist,file),html);
 if(['/account.html','/admin.html'].includes(route))delete pages[route];
}
for(const [name,text]of Object.entries(files))if(/\.(js|css)$/.test(name))await fs.writeFile(path.join(dist,name),text);
// Keep previously public, space-containing brand URLs usable by old documents.
// These original bytes are never used as new-page LCP images.
await fs.cp(path.join(root,'assets/branding'),path.join(dist,'assets/branding'),{recursive:true});
const imageRuntime=`window.NbdAssets=${JSON.stringify(assets.map)};window.NbdImage=(img,src)=>{let key;try{key=new URL(src,document.baseURI).pathname.slice(1);}catch{return;}const a=window.NbdAssets[key];if(a){img.src=a.src;if(a.srcset){img.srcset=a.srcset;img.sizes='(min-width: 1024px) 520px, 100vw';img.width=a.width;img.height=a.height;}}else img.src=src;};`;
await fs.writeFile(path.join(dist,'assets/growth-assets.js'),imageRuntime);
for(const[source,a]of Object.entries(assets.map))if(a.full&&('/'+source)!==a.full)rewrites.push(encodeURI('/'+source)+' '+a.full+' 301');
rewrites.push('/favicon.ico /assets/optimized/favicon-64.png 301');
await fs.writeFile(path.join(dist,'_redirects'),rewrites.join('\n')+'\n');
const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.entries(pages).map(([p,m])=>`<url><loc>${origin+p}</loc><lastmod>${m.lastmod}</lastmod></url>`).join('')+'</urlset>';
await fs.writeFile(path.join(dist,'sitemap.xml'),sitemap);
const productionRobots='User-agent: *\nAllow: /\nDisallow: /account.html\nDisallow: /admin.html\nDisallow: /cart/\nDisallow: /checkout/\n\nSitemap: https://nailsbydivya.store/sitemap.xml\n';
const previewRobots='User-agent: Googlebot\nAllow: /\nUser-agent: bingbot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: *\nDisallow: /\n';
await fs.writeFile(path.join(dist,'robots.txt'),context.indexable?productionRobots:previewRobots);
await fs.writeFile(path.join(dist,'404.html'),reading('/404.html','Page not found','This page could not be found.','Explore the current collection or find a studio guide.','<p><a href="/press-on-nails-india.html">Browse press-ons</a> · <a href="/guides/">Read the guides</a></p>',null,{sidebar:false}));
await fs.writeFile(path.join(dist,'catalogue-public.json'),JSON.stringify({mode:'evergreen',products}));
const manifest={mode:'evergreen',origin,contentRevision:hash(products),contentSourceCheckedAt:snapshot.verifiedAt,routes,pages,staging:!context.indexable,target:context.target,sourceMethod:method};
await fs.writeFile(path.join(dist,'publication-manifest.json'),JSON.stringify(manifest,null,2));
await fs.writeFile(path.join(dist,'_headers'),'/*\n'+(!context.indexable||context.protectedPreview?'  X-Robots-Tag: noindex, nofollow\n':'')+'  X-Content-Type-Options: nosniff\n/assets/generated/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/account.html\n  X-Robots-Tag: noindex, nofollow\n/admin.html\n  X-Robots-Tag: noindex, nofollow\n');
await fs.writeFile(path.join(dist,'_routes.json'),JSON.stringify({version:1,include:['/','/index.html','/products/*','/guides','/guides/*','/collections/*','/about','/about/*','/lookbook','/lookbook/*','/robots.txt','/sitemap.xml','/publication-manifest.json',...['press-on-nails-india','nail-extensions','nail-art','account','admin'].flatMap(n=>['/'+n,'/'+n+'.html'])],exclude:['/assets/*']}));
await fs.writeFile(path.join(dist,'_worker.js'),'const ROUTES='+JSON.stringify(routes)+';\nconst RELEASE='+JSON.stringify({indexable:context.indexable,robots:productionRobots,previewRobots})+';\n'+await fs.readFile(new URL('../release/router.mjs',import.meta.url),'utf8'));
await fs.writeFile(path.join(root,'.cleanup-verification/phase3/assets.json'),JSON.stringify({rows:assets.rows,fonts:assets.fonts},null,2));
await fs.writeFile(path.join(root,'.cleanup-verification/phase3/snapshot.json'),JSON.stringify(snapshot,null,2));
try{await fs.rename(published,published+'-previous-'+Date.now());}catch(e){if(e.code!=='ENOENT')throw e;}
await fs.rename(dist,published);
console.log(JSON.stringify({products:products.length,pages:Object.keys(pages).length,assets:Object.keys(assets.map).length,dist:published,mode:'evergreen',guides:guides.length}));
