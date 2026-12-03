import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
export function collectAssetSources(texts,products){
 const names=new Set(texts.flatMap(t=>[...t.matchAll(/assets\/[a-zA-Z0-9_% ./-]+\.(?:png|jpe?g|webp|avif|svg|ico)/g)].map(m=>decodeURIComponent(m[0]))));
 for(const p of products)for(const i of p.images)names.add(i.imageUrl);
 for(const name of names)if(name.split('/').includes('..')||!name.startsWith('assets/'))throw Error('Unsafe source asset path');
 return names;
}
export async function prepareAssets(root,dist,texts,products){
 const names=collectAssetSources(texts,products);
 const map={},rows=[];const siblings=(await fs.readdir(path.dirname(dist))).filter(n=>n.startsWith('phase3-build-')&&n!==path.basename(dist)).sort();const caches=['phase3',...siblings.reverse()];await fs.mkdir(path.join(dist,'assets/generated'),{recursive:true});
 for(const source of [...names].sort()){
  const input=await fs.readFile(path.join(root,source)).catch(()=>null);if(!input)throw Error('Missing genuine source asset: '+source);
  if(/\.(svg|ico)$/.test(source)||/favicon-64\.png$/.test(source)){
   await fs.mkdir(path.dirname(path.join(dist,source)),{recursive:true});await fs.writeFile(path.join(dist,source),input);map[source]={src:'/'+source};continue;
  }
  const meta=await sharp(input).metadata(),rotated=[5,6,7,8].includes(meta.orientation),width=rotated?meta.height:meta.width,height=rotated?meta.width:meta.height;
  const widths=[...new Set([320,640,960,1280].filter(w=>w<width).concat(Math.min(width,1280)))];
  const base=path.basename(source,path.extname(source)).replace(/[^a-zA-Z0-9-]/g,'-')+'-'+digest(Buffer.concat([input,Buffer.from('webp-q88-v1-'+sharp.versions.vips)])),variants=[];
  for(const w of widths){
   const filename=`assets/generated/${base}-${w}.webp`,target=path.join(dist,filename);
   let buffer;try{buffer=await fs.readFile(target);}catch{for(const cached of caches){try{buffer=await fs.readFile(path.join(path.dirname(dist),cached,filename));break;}catch{}}if(!buffer)buffer=await sharp(input).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:88,effort:5}).toBuffer();await fs.writeFile(target,buffer);}
   variants.push({src:'/'+filename,width:w,bytes:buffer.length});
  }
  const preferred=variants.find(v=>v.width>=640)||variants.at(-1);
  map[source]={src:preferred.src,width:preferred.width,height:Math.round(height*preferred.width/width),srcset:variants.map(v=>`${v.src} ${v.width}w`).join(', '),full:variants.at(-1).src,fullWidth:variants.at(-1).width,fullHeight:Math.round(height*variants.at(-1).width/width)};
  rows.push({source,width,height,originalBytes:input.length,variants});
 }
 await fs.mkdir(path.join(dist,'assets/fonts'),{recursive:true});
 const locked=JSON.parse(await fs.readFile(path.join(root,'assets/fonts/manifest.json'),'utf8'));
 if(locked.fonts.length!==6)throw Error('Unexpected font faces');
 for(const file of locked.files){
  if(path.basename(file.name)!==file.name)throw Error('Invalid font source path');
  const bytes=await fs.readFile(path.join(root,'assets/fonts',file.name));
  if(createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Locked font bytes changed');
  await fs.writeFile(path.join(dist,'assets/fonts',file.name),bytes);
 }
 return {map,rows,fonts:locked.fonts,fontStylesheet:locked.fontStylesheet};
}
