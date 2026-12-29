/* 沐沐的全景客廳。佈置與原有的個人相簿分開保存。 */
window.PhotoRoom=(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),bridge=window.webkit?.messageHandlers?.neko;
const symbols={
 camera:'<path d="M4 6.5h3.2L9 4h6l1.8 2.5H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4.2"/><circle cx="18.5" cy="9.7" r=".65" fill="currentColor" stroke="none"/>',
 brand:'<path fill="currentColor" stroke="none" d="M4 8 3 2q0-2 2.2-1L10 4q2-.45 4 0l4.8-3Q21 0 21 2l-1 6q2.9 3.5 2.4 7.1C22 20 17 22 12 22S2 20 1.6 15.1Q1.1 11.5 4 8Z"/><g stroke="#fffdf6" stroke-width="1.5"><path d="M7 12v1m10-1v1m-7 3q1 1.4 2-.1 1.1 1.5 2 .1"/></g>',
 paw:'<g stroke="none" fill="currentColor"><ellipse cx="4.2" cy="10" rx="2.4" ry="3.4" transform="rotate(-25 4.2 10)"/><ellipse cx="9.2" cy="5.5" rx="2.4" ry="3.5" transform="rotate(-10 9.2 5.5)"/><ellipse cx="15.4" cy="5.5" rx="2.4" ry="3.5" transform="rotate(12 15.4 5.5)"/><ellipse cx="20" cy="10.7" rx="2.4" ry="3.4" transform="rotate(24 20 10.7)"/><path d="M12 10c-3 0-4 2.5-6.4 5.3C2 19 5 23 9 21.5q3-1.2 6 0c4 1.5 7-2.5 3.4-6.2C16 12.5 15 10 12 10Z"/></g>',
 cat:'<path d="M4 10 3.5 3.8c0-.9.7-1 1.5-.5L10 6q2-.4 4 0l5-2.7q1.5-.8 1.5.5L20 10q2.3 2.7 1.3 6c-2.1 7-16.5 7-18.6 0Q1.7 12.7 4 10Z"/><path d="M8 12.5v1m8-1v1m-6 2q1 1.4 2-.1 1.1 1.5 2 .1"/>',
 room:'<path d="m2 10 9-7q1-.8 2 0l9 7M5 8v11q0 2 2 2h10q2 0 2-2V8M9 21v-6q0-1 1-1h4q1 0 1 1v6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',pencil:'<path d="m16 4 4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5Z"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 tune:'<path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',minus:'<path d="M5 12h14"/>',
 photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-4.5 3 2 4-4 5 5"/>',
 undo:'<path d="M3 10h11a6 6 0 0 1 0 12M3 10l6-6m-6 6 6 6"/>',
 play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
};
const sym=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+symbols[n]+'</svg>';
$$('[data-symbol]').forEach(el=>el.innerHTML=sym(el.dataset.symbol));
const welcome=$('#welcome'),panel=$('#panel'),studio=$('#studio'),tuner=$('#tuner');
const panorama='home.webp',sceneKey='nekobiyori.duck.scene.v1';
let room=null,api,editing=false,origin=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const copy=r=>({...r,cats:r.cats.map(c=>({...c}))});
function readScene(){
 const cat={duck:true,name:'沐沐',scale:1,light:100,shadow:35,x:null,y:null};
 poses.forEach((key,i)=>cat[key]=duckURL(i+1));
 const scene={bg:panorama,offset:50,offsetY:54,cats:[cat]};
 try{
  const saved=JSON.parse(localStorage.getItem(sceneKey));
  const restore=(obj,key,min,max)=>{if(Number.isFinite(saved?.[key]))obj[key]=clamp(saved[key],min,max)};
  for(const key of ['offset','offsetY'])restore(scene,key,0,100);
  for(const key of ['x','y'])restore(cat,key,0,1);
  scene.extended=saved?.span===3852;
  if(scene.extended){restore(cat,'worldX',121,3731);restore(cat,'worldY',210,567)}
  if(['table','sofa','bed','sill'].includes(saved?.surface))cat.surface=saved.surface;
  restore(cat,'scale',.4,1.55);restore(cat,'light',55,148);restore(cat,'shadow',0,90)
 }catch{}
 return scene
}
function persist(){
 if(!room)return;
 const {offset,offsetY}=room,{x,y,scale,light,shadow,surface}=room.cats[0];
 // Placements are saved on drop or explicit layout confirmation. A
 // rotated screen has a different crop but the same point on the floor.
 const worldX=x==null?undefined:(lens.left+lens.w*x)*3852/lens.bw;
 const worldY=y==null?undefined:(lens.top+lens.h*y)*724/lens.bh;
 try{localStorage.setItem(sceneKey,JSON.stringify({span:room.extended?3852:2172,offset,offsetY,x,y,worldX,worldY,scale,light,shadow,surface}))}
 catch{api.notice('這次佈置只能保留到關閉遊戲。')}
}
function cv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function draw(source,max=1600){
 const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height,s=Math.min(1,max/Math.max(w,h));
 const c=cv(w*s,h*s),ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,c.width,c.height);return c
}
function load(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('無法載入 '+src));im.src=src})}
function popup(title,html,back){
 panel.innerHTML='<div class="studioHead"><h2 id="studioTitle">'+title+'</h2><button id="studioClose" aria-label="關閉">'+sym('close')+'</button></div><div class="studioBody">'+html+'</div>';
 $('#studioClose').onclick=back;studio.oncancel=e=>{e.preventDefault();back()};
 if(!studio.open)studio.showModal();studio.scrollTop=0
}
const poses=['base','stand','walk','happy','sleep','loaf','eat','play','stretch','belly','approach','retreat','yawn','wash','knead','sniff'];
const poseNames=['歪頭眨眼','抬頭看','側身散步','舉手擊掌','熟睡','趴下休息','舔嘴巴','出掌撲玩','伸懶腰','翻肚肚','走近','走遠回頭','打哈欠','舔爪爪','趴著踩奶','低頭嗅聞'];
function duckURL(index){
 return 'livecat/'+String(index).padStart(2,'0')+'.png'+(/^https?:$/.test(location.protocol)?'?v=5':'')
}
function hideWelcome(){
 document.body.classList.remove('setupOpen');welcome.hidden=true;$('#home').inert=false;api.layout()
}
const frames=new Map();
let carryStrip=null,carryLoad=null;
function warmCarry(){
 if(!carryLoad)carryLoad=load('livecat/carry.webp'+(/^https?:$/.test(location.protocol)?'?v=7':'')).then(im=>{carryStrip=im}).catch(()=>{carryLoad=null});
 return carryLoad
}
let layers=[],director,opening=false;
const meter=$('#movieProgress'),track=meter.querySelector('.loadTrack'),fill=track.querySelector('i');
const hint=$('#loadHint'),actions=$('.loadActions'),skip=$('#continueLoad');
function progress(info){

 const percent=Math.floor(info.bytes/info.total*100);
 meter.hidden=false;
 fill.style.transform='scaleX('+(info.bytes/info.total)+')';
 track.setAttribute('aria-valuenow',percent);
 $('#clipCount').textContent='動作影片　'+info.ready+' / '+info.count+' 段';
 $('#clipPct').textContent=percent+'%';
}
async function prepareMovies(){
 const status=$('#loadingText'),retry=$('#retry');

 status.textContent='正在載入貓咪的動作…';
 hint.textContent=location.protocol==='file:'?'正在準備內建動作。':'動作影格約 9.7 MB，完成後自動進入客廳。';hint.hidden=false;
 for(;;){
  const info=await window.DuckFilm.preload(progress);
  if(!info.missing)return;
  welcome.setAttribute('aria-busy','false');
  status.textContent='還有 '+info.missing+' 段影片尚未載入';
  hint.textContent='可以重試，也可以先玩。先進入客廳會改用備用影片。';
  retry.textContent='重試下載';skip.hidden=retry.hidden=actions.hidden=false;
  const retryMissing=await new Promise(resolve=>{
   retry.onclick=()=>resolve(true);skip.onclick=()=>resolve(false)
  });
  skip.hidden=retry.hidden=actions.hidden=true;skip.onclick=null;retry.onclick=()=>enter();
  welcome.setAttribute('aria-busy','true');
  if(!retryMissing)return;
  status.textContent='正在補齊動作影片…';hint.textContent='已載入的影片會保留。'
 }
}
async function enter(){
 if(opening)return;
 opening=true;
 const button=$('#retry'),status=$('#loadingText');
 if(!window.DuckFilm||!window.MumuMedia||!window.MumuRoom?.art){
  welcome.setAttribute('aria-busy','false');opening=false;
  status.textContent='未能載入遊戲，請確認網路後重新載入。';
  button.onclick=()=>location.reload();actions.hidden=button.hidden=false;return
 }
 button.hidden=actions.hidden=meter.hidden=hint.hidden=skip.hidden=true;
 welcome.setAttribute('aria-busy','true');status.textContent='正在準備客廳…';
 const data=readScene(),c=data.cats[0];
 try{
  const urls=[data.bg,...poses.map(k=>c[k])];
  const images=Promise.all(urls.map(src=>load(src===panorama&&/^https?:$/.test(location.protocol)?src+'?v=16':src)));
  // All of the original cuts share preloaded, transparent frames,
  // unless the player explicitly chooses the partial-download fallback.
  const roomArt=Promise.all([images,warmCarry(),window.MumuRoom.art()]).catch(()=>null);
  await prepareMovies();
  status.textContent='正在準備客廳和玩具…';hint.hidden=true;
  const loaded=await roomArt;
  if(!loaded)throw Error('room art');
  urls.forEach((src,i)=>frames.set(src,loaded[0][i]));
  resetCamera();$('#bgPhoto').src=frames.get(data.bg).src;
  document.body.classList.add('real');
  $('#dock').classList.add('hasAlbum');
  $('[data-act=album]').hidden=false;
  const p=api.pets[0],base=draw(frames.get(c.base),840);
  resetLift(p);p.drag=null;p.actor=true;p.el.classList.add('actor');
  p.el.hidden=false;p.lastFrame='';p.placed='';api.speak(p,'');api.pose(p,'sit');
  for(const other of api.pets.slice(1))other.el.hidden=true;
  layers=[{base,id:0,stage:{},heading:-1,current:'',depth:0,drift:0,originDepth:0,originDrift:0}];
  director=await window.MumuRoom({api,p,layer:layers[0],lens,viewState,paintView,poses,frames,getRoom:()=>room,editing:()=>editing,popup,close:()=>studio.close()});
  room=data;
  if(bridge){
   try{bridge.postMessage({type:'portraits',images:[draw(base,245).toDataURL('image/png')],count:1})}
   catch{api.notice('小工具縮圖暫時無法更新。')}
  }
  api.enter(data.cats,true,false);syncLens();hideWelcome()
 }catch(e){
  console.error('room load',e);room=null;welcome.hidden=false;document.body.classList.add('setupOpen');$('#home').inert=true;
  status.textContent='暫時無法載入小屋，請再試一次。';hint.hidden=meter.hidden=skip.hidden=true;
  button.textContent='重新載入';button.onclick=()=>enter();actions.hidden=button.hidden=false
 }finally{opening=false;welcome.setAttribute('aria-busy','false')}
}
function stamp(ctx,i,pose){
 ctx.canvas.width=ctx.canvas.height=180;const c=room?.cats[i];
 if(!c)return;
 const im=frames.get(c[pose]||c.base);if(!im)return;
 if(c.duck&&ctx.canvas.id==='face'){
  ctx.drawImage(im,im.width*.287,im.height*.06,im.width*.426,im.height*.426,0,0,180,180);return
 }
 const len=ctx.canvas.id==='face'?200:178,s=len/Math.max(im.width,im.height);
 ctx.drawImage(im,(180-im.width*s)/2,ctx.canvas.id==='face'?1:(180-im.height*s)/2,im.width*s,im.height*s)
}
function sendPosition(p,w,h){
 const c=room?.cats[p.id];if(!c)return;
 const layer=layers[p.id];
 director?.drop();
 layer.anchorX=p.x;layer.anchorY=p.y;
 // Only dragging edits the room. Camera travel never overwrites the saved anchor.
 if(c.duck){layer.originDepth=layer.depth;layer.originDrift=layer.drift;
  // Persist the composition at release, not the last walk's temporary offset.
  if((layer.stage?.follow||director)&&lens.mx>0){
   commitView();
   if(editing)$('[data-control=offset]').value=room.offset;
   paintView()
  }
  if(layer.box)planStage(layer)}
 else if(layer.id!=null&&lens.active){
  commitView();
  for(const other of layers)if(other?.stage?.reach){
   other.originDrift=other.drift;other.anchorX=api.pets[other.id].x;
   room.cats[other.id].x=other.anchorX/w;planStage(other)
  }
 }
 c.x=p.x/w;c.y=p.y/h;if(!editing)persist()
}
function position(p,x,y){
 const box=layers[p.id]?.bounds;if(!box)return;
 p.x=clamp(x,box.left,box.right);p.y=clamp(y,box.top,box.bottom);
 api.place(p)
}
// The backdrop, the contact shadow and the paws share the same coordinates.
// A moving lens does not change the cat's position relative to the floor.
// The controls use viewport coordinates. Artist placement, camera travel and
// the user's lens setting remain separate, including on iPhone rotation.
const cameraButton=$('#camera'),tray=$('#lensPanel'),slider=$('#magnify');
const modes={follow:'跟拍',fixed:'定鏡',close:'特寫'};
const presets={follow:1,fixed:.75,close:1.5};
const viewState={mode:'follow',z:1,target:1,raf:0,pointers:new Map(),pinch:null};
const closeTray=()=>{tray.hidden=true;cameraButton.setAttribute('aria-expanded','false')};
function syncLens(){
 const {mode,z}=viewState;
 for(const el of $$('[data-lens]'))el.setAttribute('aria-pressed',String(el.dataset.lens===mode));
 const n=Math.round(z*100),txt=Number((n/100).toFixed(2))+'×';
 if(+slider.value!==n)slider.value=n;
 $('#magValue').textContent=txt;slider.setAttribute('aria-valuetext',txt);
 $('#camMode').textContent=modes[mode];
 cameraButton.title=modes[mode]+' · '+txt;
 for(const el of $$('[data-zoom]'))el.disabled=+el.dataset.zoom<0?n<=75:n>=180;
 $('#camHint').textContent=mode==='fixed'?'固定取景，指定遠處的家具時會重新取景。':mode==='close'?'讓貓咪保持在畫面中央，方便看清表情。':'貓咪先走，鏡頭再跟上。雙指開合可調整倍率。';
 if(!room?.cats.some(c=>c.duck))$('#camHint').textContent='雙指開合可調整取景範圍。'
}
function initLens(){
 const pref=api.prefs;
 viewState.mode=Object.hasOwn(modes,pref.camera)?pref.camera:pref.follow===false?'fixed':'follow';
 // At phone aspect ratios leave room between the toolbar and the seated reader.
 const initial=viewState.mode==='follow'&&matchMedia('(max-aspect-ratio: 3/5)').matches ? .89 : presets[viewState.mode];
 viewState.z=viewState.target=clamp(+pref.zoom||initial,.75,1.8);
 pref.follow=viewState.mode!=='fixed';syncLens()
}
function saveLens(){
 Object.assign(api.prefs,{camera:viewState.mode,follow:viewState.mode!=='fixed',zoom:+viewState.target.toFixed(3)});
 api.preferences()
}
function reshoot(z){
 if(!room)return;
 viewState.z=z;
 syncLens();
 if(!welcome.hidden||editing)return;
 // Recompute the perspective without replacing the movie or seeking.
 api.layout()
}
function setZoom(target,direct=false){
 const v=viewState;
 if(v.raf)cancelAnimationFrame(v.raf);
 v.raf=0;v.target=clamp(target,.75,1.8);
 if(direct||!api.prefs.motion||Math.abs(v.z-v.target)<.002&&v.mix!==0){v.mix=1;reshoot(v.target);return}
 const initial=v.z,start=performance.now();
 const step=now=>{
  v.raf=0;
  if(editing||!welcome.hidden)return;
  const u=clamp((now-start)/290,0,1);
  const smooth=u*u*(3-2*u);
  if(v.mix!=null&&v.mix<1)v.mix=smooth;
  reshoot(initial+(v.target-initial)*smooth);
  if(u<1)v.raf=requestAnimationFrame(step)
 };
 v.raf=requestAnimationFrame(step)
}
function anchorView(){
  if(!room||editing||!welcome.hidden||!lens.w)return;
  // Preserve the current frame as the new reference instead of snapping
  // back to the middle of the panorama when the camera is locked.
  if(lens.active||director)commitView();
  for(const l of layers)if(l?.box){
   const p=api.pets[l.id];
   room.cats[l.id].x=p.x/lens.w;room.cats[l.id].y=p.y/lens.h;
   l.originDepth=l.depth;l.originDrift=l.drift
  }
}
function switchLens(mode,reset=false){
 if(!Object.hasOwn(modes,mode))return;
 anchorView();
 if(mode!==viewState.mode){
  viewState.fromSpan=spanFactor();
  viewState.mix=0;
  viewState.mode=mode;api.prefs.follow=mode!=='fixed';
  lens.zoom=1;lens.x=lens.y=0;
  syncLens();api.layout()
 }
 setZoom(reset?1:presets[mode]);saveLens()
}
function initCameraControls(){
 initLens();
 cameraButton.onclick=()=>{
  if(!tray.hidden){closeTray();return}
  tray.hidden=false;cameraButton.setAttribute('aria-expanded','true');syncLens()
 };
 $('#camClose').onclick=()=>{closeTray();cameraButton.focus({preventScroll:true})};
 $('#camReset').onclick=()=>switchLens('follow',true);
 for(const b of $$('[data-lens]'))b.onclick=()=>switchLens(b.dataset.lens);
 for(const b of $$('[data-zoom]'))b.onclick=()=>{
  if(!viewState.raf)anchorView();
  setZoom(Math.round(viewState.target*100+Number(b.dataset.zoom))/100);saveLens()
 };
 slider.onpointerdown=anchorView;
 slider.oninput=()=>setZoom(+slider.value/100,true);
 slider.onchange=saveLens;
 document.addEventListener('pointerdown',e=>{
  if(!tray.hidden&&!tray.contains(e.target)&&!cameraButton.contains(e.target))closeTray()
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tray.hidden)closeTray()});
 const field=$('#pets'),v=viewState,pts=v.pointers;
 const gap=()=>{const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 const reset=()=>{if(v.pinch)saveLens();v.pinch=null;pts.clear()};
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 field.addEventListener('pointerdown',e=>{
  if(editing||!room||e.pointerType==='mouse'||!welcome.hidden)return;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1)return;
  e.stopPropagation();e.preventDefault();
  if(pts.size>2)return;
  // A second finger cancels a pending touch or lift without scoring a rub.
  for(const p of api.pets)if(p.drag){
   const d=p.drag;p.drag=null;p.lastTouch=performance.now();
   if(d.moved){p.el.classList.remove('drag');position(p,d.ox,d.oy);setDown(p)}
  }
  for(const id of pts.keys())try{field.setPointerCapture(id)}catch{}
  anchorView();setZoom(v.z,true);
  v.pinch={base:v.z,gap:Math.max(10,gap())}
 },{capture:true,passive:false});
 field.addEventListener('pointermove',e=>{
  if(!pts.has(e.pointerId))return;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!v.pinch)return;
  e.stopPropagation();e.preventDefault();
  if(pts.size!==2)return;
  const z=clamp(Math.round(v.pinch.base*gap()/v.pinch.gap*100)/100,.75,1.8);
  if(z!==v.z){setZoom(z,true);api.notice($('#magValue').textContent,600)}
 },{capture:true,passive:false});
 const release=e=>{
  if(!pts.delete(e.pointerId))return;
  if(v.pinch){
   e.stopPropagation();
   if(pts.size<2)reset()
  }
 };
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release,true);
 for(const event of ['gesturestart','gesturechange','gestureend'])field.addEventListener(event,e=>{if(!editing)e.preventDefault()},{passive:false});
 let wheelSave;
 field.addEventListener('wheel',e=>{
  if(!room||editing||!welcome.hidden||api.pets.some(q=>q.drag)||!e.deltaY)return;
  e.preventDefault();
  if(!wheelSave)anchorView();
  setZoom(v.target*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-165,165)*.00175),true);
  clearTimeout(wheelSave);wheelSave=setTimeout(()=>{saveLens();wheelSave=0},220)
 },{passive:false})
}

const lens={x:0,y:0,zoom:1,last:0,active:false};
function resetCamera(){
 closeTray();
 Object.assign(lens,{x:0,y:0,zoom:1,last:0,active:false,shot:'',w:0});
 const bg=$('#bgPhoto');bg.style.cssText='';
 clearUHD()
}
function frameRoom(w,h){
 const img=frames.get(room.bg);if(!img)return;
 const bg=$('#bgPhoto'),iw=img.naturalWidth,ih=img.naturalHeight;
 const on=room.cats.some(c=>c.duck)&&api.prefs.motion&&api.prefs.follow!==false;
 const full=room.bg===panorama;
 // Portrait photos with little spare width use an overscan crop, never tile or mirror the photo.
 const r=Math.max(w/iw,h/ih);
 const mag=viewState.z;
 const over=full?Math.max(1,mag/.75,on?(w+Math.min(.86*w,h))/(iw*r):1):Math.max(1,on?(w+Math.min(.53*w,h*.46))/(iw*r):1,mag);
 const bw=Math.ceil(iw*r*over),bh=Math.ceil(ih*r*over),mx=bw-w,my=bh-h;
 // Existing compositions are relative to the original 2172px living
 // room. Migrate once after we know the actual crop and zoom.
 if(full&&!room.extended&&mx>0){
  room.offset*=Math.max(0,bw*2172/3852-w)/mx;
  room.extended=true
 }
 const start=clamp(room.offset/100,0,1);
 const ox=mx*start,oy=my*clamp((room.offsetY??(full?54:room.offset))/100,0,1);
 const was=director?!!lens.bw:lens.active&&on;
 lens.x=was?clamp(lens.x*bw/lens.bw,-ox,mx-ox):0;
 lens.y=was?clamp(lens.y*bh/lens.bh,-oy,my-oy):0;
 lens.zoom=was?lens.zoom:1;
 Object.assign(lens,{active:on,full,bg,w,h,bw,bh,mx,my,ox,oy,mag,mode:viewState.mode,last:0,shot:''});
 bg.style.width=bw+'px';bg.style.height=bh+'px';bg.style.objectPosition='50% 50%';
 bg.style.transformOrigin='0 0';bg.style.inset='0 auto auto 0';
 paintView()
}
function paintView(){
 const {w,h,bw,bh,x,y,zoom,ox,oy}=lens;
 const left=clamp((ox+x+w*.5)*zoom-w*.5,0,bw*zoom-w);
 const top=clamp((oy+y+h*.54)*zoom-h*.54,0,bh*zoom-h);
 const key=[left,top,zoom].join('_');
 if(lens.shot===key)return;
 lens.shot=key;lens.left=left;lens.top=top;
 lens.bg.style.transform='translate3d('+(-left).toFixed(3)+'px,'+(-top).toFixed(3)+'px,0) scale('+zoom.toFixed(6)+')'
}
function commitView(){
 if(!lens.active&&!director)return;
 if(lens.mx>0)room.offset=100*clamp((lens.ox+lens.x)/lens.mx,0,1);
 if(lens.my>0)room.offsetY=100*clamp((lens.oy+lens.y)/lens.my,0,1);
 lens.ox+=lens.x;lens.oy+=lens.y;lens.x=0;lens.y=0;
 for(const l of layers)if(l&&!room.cats[l.id].duck){
  l.anchorX=api.pets[l.id].x;room.cats[l.id].x=l.anchorX/lens.w
 }
}
function spanFactor(){
 const v=viewState;
 const target=!lens.active&&api.prefs.motion ? .44+(lens.mag-.75)*.10 : lens.mode==='close'&&room.cats.length===1?1.19:1;
 return v.mix<1?v.fromSpan+(target-v.fromSpan)*v.mix:target
}
function maxSpan(w,h,inset,top,bottom){
 const width=w-2*inset;
 // A fixed camera needs a runway on both sides. Reserve almost a
 // full walk, even on narrow phones. Close-up follows a tighter crop.
 return Math.max(1,Math.min((bottom-top)/.94,width*spanFactor()))
}
function planStage(layer){
 const {w,h,bottom,top,cap,inset}=layer.box,scale=room.cats[layer.id].scale;
 const max=maxSpan(w,h,inset,top,bottom);
 const reach=Math.min(max,cap*scale);
 const factor=d=>Math.min(max,cap*scale*(1+d*(d<0?.33:.18)))/reach;
 const other=layers[1-layer.id];
 // Leave enough room for both cats when a still portrait shares the scene.
 let lo=lens.active?-lens.ox:0,hi=lens.active?lens.mx-lens.ox:0;
 if(other&&Number.isFinite(other.anchorX)&&other.bounds){
  const edge=other.bounds.left;
  const x=clamp(other.anchorX,edge,w-edge);
  lo=Math.max(lo,x-(w-edge));hi=Math.min(hi,x-edge);
 }
 const limit=Math.min(w/2,inset+.475*factor(1)*reach);
 const actualInset=Math.min(w/2,inset+.475*factor(layer.depth)*reach);
 const anchor=clamp(layer.anchorX,Math.max(actualInset,lo+limit),Math.min(w-actualInset,hi+w-limit));
 const old=layer.stage;
 let origin=layer.originDrift;
 const pad=limit;
 const left=Math.min(0,(lo+pad-anchor)/reach),right=Math.max(0,(hi+w-pad-anchor)/reach);
 // A rotation can replace a panorama with a narrow crop in the middle of a stride.
 // Re-anchor the room instead of letting the next step absorb an invalid position.
 if(old.reach&&(old.w!==w||old.h!==h||old.reach!==reach||old.follow!==lens.active)){
  origin=layer.drift-clamp(layer.drift-origin,left,right);
  layer.originDrift=origin
 }
 return Object.assign(layer.stage,{revision:(old.revision||0)+1,min:origin+left,max:origin+right,factor,reach,anchor,origin,lo,hi,w,h,pace:api.prefs.pace,light:!api.prefs.uhd&&max<540&&reach<330&&lens.mode!=='close',follow:lens.active})
}
function followCat(p,l,now,redraw,hold){
 if(p.drag||p.lift||!l.box||!l.stage)return;
 const {w,h}=l.box,s=l.stage,reach=s.reach,b=l.bounds;
 const depth=l.depth,travel=(l.drift-s.origin)*reach;
 const ground=d=>reach*d*(d<0?.221:.152);
 const floor=l.anchorY+ground(depth)-ground(l.originDepth);
 let world=s.anchor+travel;
 if(!lens.active){
  l.lastTravel=travel;position(p,world,floor);return
 }
 // Damp vertical and close-up camera corrections independently of frame rate.
 const dt=clamp(now-lens.last,0,62);lens.last=now;
 const k=redraw?1:hold?0:1-Math.exp(-dt/113);
 const ease=(a,b)=>Math.abs(a-b)<.025?b:a+(b-a)*k;
 // A stance remains stationary against the floor. Integrate only distance
 // walked, so there is no residual pan or catch-up after a stop or stall.
 const deltaX=travel-(l.lastTravel??travel);
 l.lastTravel=travel;
 const runway=(b.right-b.left)*.5,mid=w*.5;
 let pan=lens.x;
 if(lens.mode==='close'){
  const target=travel+(s.anchor-mid)*(viewState.mix??1);
  pan=ease(lens.x,clamp(target,s.lo,s.hi))
 }else if(!redraw&&deltaX&&runway>0){
  // As the cat enters the outer part of the frame, gradually pick up its
  // speed. On a reversal she crosses the frame before the camera follows.
  const n=Math.max(1,Math.ceil(Math.abs(deltaX)/3)),dx=deltaX/n;
  for(let i=0;i<n;i++){
   const x=world-deltaX+(i+.5)*dx-pan;
   const t=clamp((Math.sign(dx)*(x-mid)/runway-.22)/.74,0,1);
   pan+=dx*t*t*(3-2*t)
  }
 }

 const other=layers[1-p.id],delta=other?0:depth-l.originDepth;
 const vertical=clamp(reach*delta*.058,-lens.oy,lens.my-lens.oy);
 if(!hold||redraw){
  // Prevent a wandering body from being cropped by the bezel as a paw lands.
  lens.x=clamp(clamp(pan,world-b.right,world-b.left),s.lo,s.hi);
  lens.y=ease(lens.y,vertical);
  paintView()
 }
 if(other?.bounds){
  const buddy=api.pets[other.id];
  if(!buddy.drag&&!buddy.lift)position(buddy,other.anchorX-lens.x,other.anchorY)
 }
 position(p,world-lens.x,floor-lens.y)
}
// UHD is an optional 8.29 MP final scene buffer. Only changed samples repaint it.
// The decoded source is a matched 768px RGB / coverage pair in both settings.
let cinema=null,screenCtx=null,paintKey='',prevStream=null,uhdError=false;
function clearUHD(){
 document.body.classList.remove('cinema');
 paintKey='';prevStream=null;
 if(cinema){cinema.width=cinema.height=1;cinema.remove();cinema=null;screenCtx=null}
}
function paintUHD(p,l,s){
 if(!api.prefs.uhd||uhdError||!s?.painted||s.failed||p.lift||editing||!api.prefs.motion){
  if(cinema)clearUHD();return
 }
 const {w,h,bw,bh,zoom,left,top}=lens;
 if(!w||!h)return;
 // One 4K frame per media sample while moving. Do not upload a
 // second 8 megapixel frame between identical source exposures.
 const key=[lens.shot,p.x,p.y,p.photoSize,s.serial,w,h,cameraButton.title,room.cats[p.id].light,room.cats[p.id].shadow].join(',');
 const now=performance.now();
 if(cinema&&prevStream===s&&s.clip?.to===3&&now-(l.uhdAt||0)<29)return;
 l.uhdAt=now;
 if(prevStream===s&&paintKey===key)return;
 try{
  if(!cinema){
   cinema=document.createElement('canvas');cinema.id='scene4k';cinema.setAttribute('aria-hidden','true');
   $('#view').after(cinema);screenCtx=cinema.getContext('2d',{alpha:false});
   if(!screenCtx)throw Error('canvas');
   cinema.addEventListener('contextlost',failUHD)
  }
  const cw=w>h?3840:2160,ch=w>h?2160:3840;
  if(cinema.width!==cw||cinema.height!==ch){cinema.width=cw;cinema.height=ch}
  const ctx=screenCtx,rw=cw/w,rh=ch/h,n=p.photoSize,c=room.cats[p.id];
  ctx.setTransform(rw,0,0,rh,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=s.clip?.to===3?'medium':'high';
  const bg=frames.get(room.bg),sx=bg.naturalWidth/(bw*zoom),sy=bg.naturalHeight/(bh*zoom);
  ctx.drawImage(bg,left*sx,top*sy,w*sx,h*sy,0,0,w,h);
  ctx.save();
  const wide=p.pose==='stretch'||p.pose==='belly';
  ctx.translate(p.x,p.y-.007*n);ctx.scale(n*(wide?.415:.31),.046*n);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  const amt=c.shadow*.01;
  g.addColorStop(0,'rgba(35,22,9,'+amt+')');g.addColorStop(.55,'rgba(43,26,10,'+amt*.44+')');g.addColorStop(1,'rgba(43,26,10,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  if(c.light===100||'filter' in ctx){
   ctx.save();if(c.light!==100)ctx.filter='brightness('+c.light+'%)';
   ctx.drawImage(p.ctx.canvas,p.x-n/2,p.y-.88*n,n,n);
   ctx.restore();document.body.classList.add('cinema');
  }else{clearUHD();return}
  paintKey=key;prevStream=s
 }catch{failUHD()}
}
function failUHD(){
 uhdError=true;clearUHD();api.notice('這台裝置暫時無法使用 4K 升頻，已切回高畫質。')
}

function layout(w,h,ground){
 frameRoom(w,h);
 for(const p of api.pets){
  const c=room.cats[p.id];if(!c)continue;
  if(p.drag){
   const moving=p.drag.moved;p.shadow.hidden=false;p.drag=null;p.el.classList.remove('drag');
   if(moving)setDown(p)
  }
  const layer=layers[p.id],count=room.cats.length,side=p.id?1:-1;
  layer.anchorX=w*(c.x??(count===1?.5:.5+side*(w/h<.91?.22:.15)));
  layer.anchorY=c.y!=null?c.y*h:ground+(p.id?-.01:.007)*h;
  p.placed='';p.lastFrame='';
 }
 const now=performance.now();
 // Establish the other cat's bounds before positioning the camera.
 for(const p of api.pets)if(room.cats[p.id]&&!p.actor)render(p,now,true);
 for(const p of api.pets)if(room.cats[p.id]&&p.actor)render(p,now,true)
}
function arrangeActor(p,layer,c,depth,drift,redraw){
 if(!redraw&&layer.depth===depth&&layer.drift===drift&&layer.box)return;
 if(redraw||!layer.box){
  const w=$('#home').clientWidth,h=$('#home').clientHeight;
  const head=$('#home header').getBoundingClientRect(),countdown=$('#countdown');
  const inset=h<=520&&w>h?Math.max(5,head.left,w-head.right):5;
  const top=Math.ceil(Math.max(head.bottom,countdown.hidden?0:countdown.getBoundingClientRect().bottom))+50;
  const bottom=Math.floor((editing?tuner:$('#dock')).getBoundingClientRect().top)-10;
  const cap=lens.mag*(room.cats.length===1?Math.min(w*.59,h*.41):Math.min(w*.43,h*.35));
  layer.box={w,h,inset,top,bottom,cap};planStage(layer);
  p.el.style.setProperty('--light',c.light+'%');p.el.style.setProperty('--shade',c.shadow/100);
  p.el.classList.add('hasSleep')
 }
 const {w,h,inset,top,bottom,cap}=layer.box;
 // A uniform camera scale and vertical displacement share the same ground plane.
 // The common square's contact point is 88% down. Reserve room for its shadow.
 const factor=1+depth*(depth<0?.33:.18);
 const size=Math.max(1,Math.min(cap*c.scale*factor,maxSpan(w,h,inset,top,bottom)));
 const edge=Math.min(w/2,inset+size*.475),foot=bottom-size*.06;
 layer.bounds={left:edge,right:w-edge,top:Math.min(top+.88*size,foot),bottom:foot};
 layer.depth=depth;layer.drift=drift;
 if(p.photoSize!==size||redraw){
  p.el.style.width=size+'px';p.el.style.height=(size*.88)+'px';p.photoSize=size
 }
 // Use the cat's scale to keep stride length proportional on both landscape and portrait screens.
 // followCat places the paws after computing the camera for this tick.
}
// A touch never distorts the face. The arm and paw motion is a short photographic sequence.
// The rest of the motion is rigid, with inertia around the shoulders and a separate ground shadow.
function resetLift(p){
 p.z=0;p.lift=null;p.placed='';p.shadow.hidden=false;
 p.el.classList.remove('held','landing');
 p.el.style.removeProperty('--contact');p.el.style.removeProperty('--penumbra');
 p.ctx.canvas.style.removeProperty('transform')
}
function liftPath(p,l){
 const name=p.el.dataset.clip||'',f=l.phase||0;
 const upright=[3,2,1,0],down=[7,6,5,0],path=[];
 if(name==='t0102'||name==='t0201'){
  const step=Math.round((name==='t0102'?f:1-f)*4);
  path.push(...upright.slice(4-step))
 }else if(name==='t0106'||name==='t0601'){
  const step=Math.round((name==='t0106'?f:1-f)*4);
  path.push(...down.slice(4-step))
 }else if(['sleep','loaf','belly','knead'].includes(p.el.dataset.pose)||['t0605','t0506'].includes(name)){
  if(name==='m10'&&f>.16&&f<.85)path.push(...(f>.3&&f<.74?[20,19]:[19]),8);
  if(name==='m05'||name==='t0605'||name==='t0506')path.push(10,9,8);
  path.push(...down)
 }else if(['stand','walk','play','stretch','approach','retreat','sniff'].includes(p.el.dataset.pose)){
  if(name==='m09'&&f>.2&&f<.8)path.push(23,22);
  if(name==='m12'&&f>.22&&f<.77)path.push(...(f<.63?[24,25,26]:[25,26]));
  else if((name==='m03'||name==='m03s')&&f>.09&&f<.91)path.push(24,25,26);
  else if((name==='m03r'||name==='m03rs')&&f>.08&&f<.92)path.push(33,32,31,30);
  path.push(4,...upright)
 }else if(name==='m04'&&f>.17&&f<.85)path.push(28,27,0);
 return [...path,12,13,14,15,16,17,18]
}
function pickUp(p){
 const layer=layers[p.id],now=performance.now(),prev=p.lift;
 const animated=!!(p.actor&&api.prefs.motion&&carryStrip&&!editing);
 if(p.actor){window.DuckFilm?.pause();clearUHD()}
 director?.lift();
 const path=animated?liftPath(p,layer):[];
 // Reverse a partial landing on a rapid second grab from the pose already displayed.
 if(animated&&prev?.drawn>=12&&prev?.drawn<=18)path.splice(0,path.length,...Array.from({length:19-prev.drawn},(_,i)=>prev.drawn+i));
 p.lift={animated,path,start:now,t:now,x:p.x,angle:prev?.angle||0,velocity:0,initial:p.z,
   baseHeight:Math.max(10,Math.min(82,p.photoSize*.155)),drawn:null,land:null,entry:p.cue};
 p.el.classList.remove('landing');p.el.classList.add('held');
 p.el.classList.remove('sleep');
 p.el.dataset.clip='pickup';p.el.dataset.pose='lift';
 if(!api.prefs.motion)p.z=0
}
function setDown(p){
 const a=p.lift;if(!a){if(!p.actor)api.pose(p,'sit');return}
 const now=performance.now();
 a.land=api.prefs.motion?Math.max(now,a.start+(a.animated?Math.max(190,a.path.length*31):90)):now;
 a.endHeight=p.z;
 p.el.classList.remove('held');p.el.classList.add('landing')
}
function liftFrame(p,a,path,t){
 const f=Math.min(t*path.length,path.length-1),i=Math.floor(f);
 paintLift(p,a,path[i],f-i>=.5?path[i+1]:null)
}
function paintLift(p,a,num,next){
 const key=director?.carryKey?.();
 if(a.drawn===num&&next===a.next&&key===a.lightKey)return;
 a.next=next;
 a.lightKey=key;
 const c=p.ctx.canvas;
 const tile=carryStrip.naturalWidth/6||384;
 if(c.width!==tile||c.height!==tile)c.width=c.height=tile;
 p.ctx.clearRect(0,0,tile,tile);
 const cut=window.MumuDetail?.transition('carry',num,next);
 if(cut)window.MumuDetail.sheet(p.ctx,carryStrip,tile,6,cut);
 else p.ctx.drawImage(carryStrip,num%6*tile,Math.floor(num/6)*tile,tile,tile,0,0,tile,tile);
 director?.carryLight?.(p.ctx,tile);
 a.drawn=num
}
function animateLift(p,layer,c,now,redraw){
 const a=p.lift;
 if(!p.drag&&a.land==null)setDown(p);
 const still=!api.prefs.motion;
 const dt=clamp((now-a.t)/1000,.001,.045);
 const landing=a.land!=null&&now>=a.land;
 const elapsed=Math.max(0,now-a.start),duration=Math.max(245,a.path.length*34);
 const riseEnd=a.land!=null?Math.min(duration,Math.max(1,a.land-a.start)):duration;
 const lift=clamp(elapsed/riseEnd,0,1),u=landing?(still?1:clamp((now-a.land)/302,0,1)):0;
 const input=clamp((p.x-a.x)/(p.photoSize||1)/dt,-5,5);
 const goal=landing?0:clamp(-input*3.5,-10,10);
 a.velocity+=((goal-a.angle)*156-a.velocity*17)*dt;
 a.angle=clamp(a.angle+a.velocity*dt,-8,8);
 a.x=p.x;a.t=now;
 const zmax=Math.min(a.baseHeight,Math.max(0,p.y-p.el.offsetHeight-9));
 let z=a.initial+(zmax-a.initial)*(1-Math.pow(1-lift,3));
 if(landing){
  if(a.releaseZ==null)a.releaseZ=Math.max(.65*zmax,Math.min(zmax,Math.max(p.z,a.endHeight)));
  const fall=clamp(u/.79,0,1);
  z=a.releaseZ*(1-fall*fall);
  if(u>.79)z=.033*zmax*Math.sin(Math.PI*(u-.79)/.21)
 }else if(lift>=1)z+=Math.sin((elapsed-duration)*.005)*1.35;
 p.z=still?0:Math.max(0,z);
 if(landing&&u>=.79&&!a.contact){
  a.contact=true;
  if(!editing)director?.touchDown?.()
 }
 const ratio=clamp(p.z/a.baseHeight,0,1);
 p.el.style.setProperty('--contact',String(1-.61*ratio));
 p.el.style.setProperty('--penumbra',2+ratio*5+'px');
 p.ctx.canvas.style.transform=still?'none':'rotate('+(a.angle*(1-u)).toFixed(2)+'deg)';
 api.place(p);
 if(a.animated&&!still){
  if(landing){
   const land=[18,17,16,15,14,13,12,0,0];
   liftFrame(p,a,land,u);
   p.el.dataset.clip='landing'
  }else{
   liftFrame(p,a,a.path,lift);p.el.dataset.clip=lift>=1?'carry':'pickup'
  }
 }
 if(u<1)return true;
 resetLift(p);api.place(p);
 if(a.animated){
  window.DuckFilm.stop();layer.current='';layer.playing=false;
  if(a.entry===p.cue)api.pose(p,'sit');
  layer.cue=null;
  if(api.state().selected===p.id)api.refresh()
 }else if(!p.actor&&a.entry===p.cue)api.pose(p,'sit');
 if(redraw)layer.box=null;
 return false
}

function renderActor(p,c,layer,now,redraw){
 const {el,ctx}=p;
 const cue=p.cue;
 if(!layer.box)arrangeActor(p,layer,c,layer.depth,layer.drift,true);
 if(layer.cue!==cue){
  layer.cue=cue;
  const index=Math.max(0,poses.indexOf(cue?.name))+1;
  layer.request={index,stage:layer.stage,heading:layer.heading,way:cue?.way||0,brief:!!cue?.brief,rub:cue?.name==='nuzzle',depth:layer.depth,drift:layer.drift}
 }
 const enabled=api.prefs.motion&&window.DuckFilm;
 const automatic=api.prefs.roam&&!api.state().focusEnd;
 const hold=!!viewState.pinch||api.pets.some(q=>!!q.drag||!!q.lift)||editing||!welcome.hidden||$('#sheet').open||studio.open;
 const state=enabled?window.DuckFilm.frame(ctx,layer.request,automatic,hold,now):null;
 if(!enabled&&layer.playing)window.DuckFilm?.stop();
 layer.playing=!!enabled;
 const playing=!!state&&!state.failed;
 const pose=playing?poses[state.pose-1]:poses[layer.request.index-1];
 layer.sample=state?.sample??0;layer.rest=state?.clip?.to??layer.request.index;
 layer.phase=state?.current?.video?.duration?state.current.video.currentTime/state.current.video.duration:0;
 const clip=playing?state.clip.name:'';
 // Follow the top of the silhouette, leaving clear space above the ears.
 const visible=playing&&state.painted?state.top:({base:.11,happy:.11,sleep:.45,loaf:.45,belly:.47}[pose]??.20);
 const label=Math.floor(visible*50);
 if(layer.label!==label){
  layer.label=label;el.style.setProperty('--label-bottom',(100-label*2/.88)+'%')
 }
 if(el.dataset.clip!==clip){el.dataset.clip=clip;if(!hold&&playing)api.clipSound?.(clip)}
 if(el.dataset.pose!==pose)el.dataset.pose=pose;
 el.classList.toggle('looping',!!state?.painted&&playing);
 if(playing&&state.command===layer.request&&state.idle&&state.reason!=='request'&&p.pose!==pose){
  const sleepChanged=(p.pose==='sleep')!==(pose==='sleep');
  p.pose=pose;p.began=now;
  if(sleepChanged&&api.state().selected===p.id)api.refresh()
 }
 el.classList.toggle('sleep',pose==='sleep'&&(!playing||state.idle));
 if(!playing||!state.painted){
  // Only the first load needs a poster. The previous decoded frame remains on
  // screen while switching between media files, including on slower networks.
  if(layer.current!==pose){
   const im=frames.get(c[pose])||layer.base;
   ctx.canvas.width=im.width;ctx.canvas.height=im.height;ctx.drawImage(im,0,0);
   layer.current=pose
  }
 }else layer.current='';
 if(state?.heading)layer.heading=state.heading;
 arrangeActor(p,layer,c,state?.depth??layer.depth,state?.drift??layer.drift,redraw);
 followCat(p,layer,now,redraw,hold);
 paintUHD(p,layer,state)
}
function render(p,now,redraw=false){
 const c=room?.cats[p.id],layer=layers[p.id];if(!c||!layer)return;
 if(p.lift&&animateLift(p,layer,c,now,redraw))return;
 if(director){
  if(!layer.box||redraw)arrangeActor(p,layer,c,0,0,true);
  director.render(now,redraw,!!viewState.pinch||!!p.drag||editing||!welcome.hidden||$('#sheet').open||studio.open)
 }else renderActor(p,c,layer,now,redraw)
}
const views=[
 ['left45','listen','左側 45°'],['right45','listen','右側 45°'],
 ['seatLeft','sitAngle','左斜坐'],['seatRight','sitAngle','右斜坐'],
 ['stepLeft','diagonal','左斜走'],['stepRight','diagonal','右斜走'],
 ['peekLeft','over','左回眸'],['peekRight','over','右回眸']
];
function album(){
 const id=room.cats.findIndex(c=>c.duck);if(id<0)return;
 const c=room.cats[id];
 const hidden=api.pets[id].el.dataset.hide;
 const group=(title,items,style='')=>'<h3 class="poseHead">'+title+'</h3><div class="stroll routes '+style+'">'+
  items.map(([k,label])=>'<button '+(typeof k==='number'?'data-way':'data-pose')+'="'+k+'">'+label+'</button>').join('')+'</div>';
 const dens=[['underBed','鑽進床底'],['underTable','躲到桌下']];
 if(hidden)dens.push(['comeOut','叫牠出來']);
 else if(api.pets[id].el.dataset.surface&&api.pets[id].el.dataset.surface!=='floor')dens.push(['floor','回地毯']);
 popup(esc(api.state().names[0])+'的動作','<p class="playTip">點床面或桌面讓沐沐跳上去。點下方的空隙，牠會鑽進去躲好。</p>'+
  group('躲貓貓',dens,'hideRoutes')+
  group('跳上跳下',[['bed','跳上床'],['sofa','跳上沙發'],['table','跳上茶几'],['sill','跳上窗台'],['softDown','輕輕跳下'],['farDown','往前躍下'],['toTable','沙發跳茶几'],['toSofa','茶几跳沙發'],['pounce','向前飛撲']])+
  group('四處走走',[[-1,'往左走'],[1,'往右走'],['run','快跑'],['lounge','回客廳'],['bedroom','去主人的房間'],['window','去窗邊']])+
  '<h3 class="poseHead">換個角度</h3><div class="album angles">'+
  views.map(([k,key,label],i)=>'<button data-pose="'+k+'"><img alt="" src="mumu/'+key+'-icon.webp"'+(i%2?' class="mirror"':'')+'>'+label+'</button>').join('')+
  '</div><h3 class="poseHead">日常動作</h3><div class="album">'+[...poses.slice(12),...poses.slice(0,12)].map(k=>'<button data-pose="'+k+'"><img alt="" src="'+c[k]+'">'+poseNames[poses.indexOf(k)]+'</button>').join('')+'</div>',()=>studio.close());
 for(const b of $$('[data-way]'))b.onclick=()=>{
  studio.close();api.state().selected=id;const p=api.pets[id];api.speak(p,'');
  if(!api.prefs.motion)api.notice('請先在設定開啟「播放動畫」。');
  else{api.pose(p,'walk');p.cue.way=Number(b.dataset.way);api.save()}
 };
 for(const b of $$('#panel [data-pose]'))b.onclick=()=>{
  studio.close();api.state().selected=id;const p=api.pets[id];api.speak(p,'');if(!api.prefs.motion&&['run','table','sofa','bed','sill','bound','softDown','farDown','toTable','toSofa','pounce','floor','window',...views.map(([k])=>k)].includes(b.dataset.pose))return api.notice('請先在設定開啟「播放動畫」。');api.pose(p,b.dataset.pose);api.save();
 }
}
function endEdit(commit){
 director?.edit(false,commit);
 editing=false;tuner.hidden=true;document.body.classList.remove('arranging');
 if(!commit&&origin){
  room=origin;
  for(const layer of layers)if(layer?.restore)Object.assign(layer,layer.restore)
 }
 for(const layer of layers)if(layer)delete layer.restore;
 $('#bgPhoto').style.objectPosition=room.offset+'% '+room.offset+'%';
 if(commit)persist();origin=null;api.layout()
}
function tune(id){
 if(!room)return;
 if(!editing){
  director?.edit(true);origin=copy(room);editing=true;
  if((lens.active||director)&&lens.mx>0){
   commitView()
  }
  for(const layer of layers)if(layer){
   layer.restore={originDepth:layer.originDepth,originDrift:layer.originDrift};
   if(layer.stage?.reach){
    const pet=api.pets[layer.id];
    layer.originDrift=layer.drift;room.cats[layer.id].x=pet.x/lens.w
   }
  }
 }
 document.body.classList.add('arranging');tuner.hidden=false;
 const c=room.cats[id];const slider=(key,name,value,min,max)=>'<label>'+name+'<input type="range" min="'+min+'" max="'+max+'" value="'+value+'" data-control="'+key+'"></label>';
 tuner.innerHTML='<div class="tuneHeader">'+room.cats.map((q,i)=>'<button data-edit="'+i+'" aria-pressed="'+(i===id)+'">'+esc(api.state().names[i])+'</button>').join('')+'<button data-end="no">取消</button><button data-end="yes">完成</button></div><div class="tuneRows">'+slider('scale','大小',Math.round(c.scale*100),40,155)+slider('light','亮度',c.light,55,148)+slider('shadow','陰影',c.shadow,0,90)+slider('offset','背景',room.offset,0,100)+'</div><div class="editLink"><small>直接拖曳貓咪調整位置</small></div>';
 for(const el of $$('[data-control]'))el.oninput=()=>{
  const k=el.dataset.control;
  if(k==='offset'){
   room.offset=+el.value;if(!lens.active)room.offsetY=room.offset;
   for(const l of layers)if(l?.stage?.reach){l.originDrift=l.drift}
   const x=api.pets[0].x;lens.x=0;api.layout();director?.offset(x);api.layout()
  }
  else{c[k]=+el.value/(k==='scale'?100:1);api.layout()}
 };
 for(const b of $$('[data-edit]'))b.onclick=()=>tune(+b.dataset.edit);
 for(const b of $$('[data-end]'))b.onclick=()=>endEdit(b.dataset.end==='yes');
 api.layout()
}
$('#adjust').onclick=()=>tune(api.state().selected);
function syncNames(){if(room)room.cats[0].name=api.state().names[0]}
function init(hooks){
 api=hooks;initCameraControls();$('#home').inert=true;
 $('#retry').onclick=enter;return enter()
}
return {init,photo:()=>director?.photo(),toy:key=>director?.selectToy(key),litter(){director?.litter()},toys(){if(!director)return false;director.toys();return true},pickUp,setDown,resetMode(){
  uhdError=false;director?.disarm();
  for(const layer of layers)if(layer?.stage?.reach){
   layer.originDrift=layer.drift;
   layer.request=null;layer.cue=null;layer.box=null
  }
 },get panorama(){return true},get active(){return !!room},get visible(){return !!room&&welcome.hidden},get count(){return 1},get editing(){return editing},get background(){return panorama},get duckMode(){return true},get selectedDuck(){return true},stamp,render,position,sendPosition,album,layout,syncNames,tune}
})();
