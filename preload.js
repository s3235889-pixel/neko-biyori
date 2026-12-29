// Compact original movie frames, shared by forward and reverse transitions.
// Keep HTML images instead of permanent ImageBitmaps so Safari can reclaim
// decoded pixels under pressure. Retain compressed sources for this visit.
window.MumuMedia=(()=>{
 'use strict';
 const {width,sizes,cuts,frames,links}=window.NekoShots;
 const local=location.protocol==='file:',pages=[],urls=[],waiting=new Map();
 const full=sizes.reduce((a,b)=>a+b,0),sequences=Object.entries(cuts);
 const needs=sequences.map(([,keys])=>[...new Set(keys.map(i=>frames[i][0]))]);
 let busy=null,complete=false,disposed=false;
 function status(){
  const bytes=sizes.reduce((a,n,i)=>a+(pages[i]?n:0),0);
  const ready=needs.filter(row=>row.every(i=>pages[i])).length;
  return {ready,count:sequences.length,missing:sequences.length-ready,bytes,total:full,local}
 }
 async function optional(p,ms){
  let timer;
  try{return await Promise.race([p,new Promise(ok=>timer=setTimeout(ok,ms))])}
  catch{return null}finally{clearTimeout(timer)}
 }
 async function cacheHandle(){
  try{return await optional(window.caches.open('neko-biyori-frames-v13'),1200)}
  catch{return null}
 }
 async function check(response,n){
  if(response?.status!==200)return null;
  const blob=await response.blob();
  if(blob.size!==n||await blob.slice(8,12).text()!=='WEBP')return null;
  return blob.type==='image/webp'?blob:blob.slice(0,blob.size,'image/webp')
 }
 function loadImage(src){
  return new Promise((ok,no)=>{
   const img=new Image();
   const timer=setTimeout(()=>{img.onload=img.onerror=null;no(Error('timeout'))},16000);
   img.onload=()=>{clearTimeout(timer);ok(img)};
   img.onerror=()=>{clearTimeout(timer);no(Error('image'))};
   img.decoding='async';img.src=src
  })
 }
 async function get(i,cache,retry){
  const path=new URL('reel/'+i+'.webp',location.href);
  if(local){pages[i]=await loadImage(path.href);return}
  path.searchParams.set('v','13');
  let blob=null,save=false;
  if(!retry&&cache)blob=await optional(cache.match(path.href).then(r=>check(r,sizes[i])),1400);
  if(!blob){
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),24000);
   try{
    blob=await check(await fetch(path.href,{cache:retry?'reload':'default',credentials:'same-origin',signal:abort.signal}),sizes[i]);
    if(!blob)throw Error('Incomplete reel');
    save=true
   }finally{clearTimeout(timer)}
  }
  const url=URL.createObjectURL(blob);
  try{
   const img=await loadImage(url);
   if(disposed){URL.revokeObjectURL(url);return}
   pages[i]=img;urls.push(url)
  }catch(e){URL.revokeObjectURL(url);throw e}
  if(cache&&save){
   try{await optional(cache.put(path.href,new Response(blob,{headers:{'Content-Type':'image/webp'}})),1300)}catch{}
  }
 }
 function decode(page){
  const img=pages[page];
  if(!img?.decode)return Promise.resolve();
  if(!waiting.has(page)){
   const task=optional(img.decode(),2200).finally(()=>waiting.delete(page));
   waiting.set(page,task)
  }
  return waiting.get(page)
 }
 function warm(keys){
  if(!keys)return;
  const group=new Set(keys.map(n=>frames[n][0]));
  for(const page of group)decode(page)
 }
 async function preload(path,update){
  if(busy)return busy;
  busy=(async()=>{
   update(status());
   const cache=local?null:await cacheHandle();
   const pending=sizes.map((_,i)=>i).filter(i=>!pages[i]);
   let lost=0;
   async function worker(){
    while(pending.length&&lost<2&&!disposed){
     const i=pending.shift();
     try{await get(i,cache,false)}
     catch{
      try{await get(i,cache,true)}
      catch{lost++}
     }
     if(pages[i])await decode(i);
     update(status())
    }
   }
   await Promise.all(Array.from({length:3},worker));
   complete=status().missing===0;
   return status()
  })();
  try{return await busy}finally{busy=null}
 }
 function paint(ctx,index,next){
  const [page,x,y,w,h,l,t]=frames[index];
  if(!pages[page])return false;
  if(ctx.canvas.width!==width||ctx.canvas.height!==width)ctx.canvas.width=ctx.canvas.height=width;
  ctx.clearRect(0,0,width,width);
  const cut=window.MumuDetail?.transition('film',index,next);
  if(cut)window.MumuDetail.compose(ctx,width,cut,(i,dx,dy)=>{
   const [p,sx,sy,sw,sh,left,top]=frames[i];
   ctx.drawImage(pages[p],sx,sy,sw,sh,left+dx,top+dy,sw,sh)
  });
  else ctx.drawImage(pages[page],x,y,w,h,l,t,w,h);
  return true
 }
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return;
  disposed=true;urls.forEach(x=>URL.revokeObjectURL(x));urls.length=pages.length=0;complete=false
 });
 return {preload,cuts,frames,links,width,paint,warm,page:i=>pages[i],
  get ready(){return complete},
  // Only the optional fallback video path uses URL-based media.
  source:()=>undefined,fallback:()=>{}}
})();
