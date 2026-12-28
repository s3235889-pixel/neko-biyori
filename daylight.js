'use strict';
// Lighting lives in the coordinates of the photograph. The window, lantern
// and doorway stay put while the camera, curtain and cat move separately.
(()=>{
 const W=3852,H=724,clip=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
 function weights(date,mode='auto'){
  const h=date.getHours()+(date.getMinutes()+date.getSeconds()/60)/60;
  const curve=(a,b)=>{const t=clip((h-a)/(b-a));return t*t*(3-2*t)};
  if(mode==='day')return [0,0];
  if(mode==='dusk')return [1,0];
  if(mode==='night')return [0,1];
  // Dawn goes from cool blue to a touch of warmth, then full daylight.
  const morning=curve(5,7),evening=curve(16,17.5),late=curve(17.75,19);
  return [evening-late+.82*morning*(1-morning),1-morning+late]
 }
 function surface(){
  const layer=document.createElement('canvas');layer.width=W/2;layer.height=H/2;
  const ctx=layer.getContext('2d');ctx.scale(.5,.5);return ctx
 }
 function lights(night){
  const shade=surface(),shine=surface();
  function fill(ctx,color,x=0,y=0,w=W,h=H){
   ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
  }
  function pool(ctx,x,y,w,h,color,a,angle=0){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(w,h);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color);g.addColorStop(.31,color+'bb');g.addColorStop(.63,color+'46');g.addColorStop(1,color+'00');
   ctx.globalAlpha=a;fill(ctx,g,-1,-1,2,2);ctx.restore()
  }
  function sky(ctx,stops,height){
   const g=ctx.createLinearGradient(0,0,0,height);
   for(const [at,c] of stops)g.addColorStop(at,c);
   fill(ctx,g)
  }
  const outside=ctx=>{
   ctx.beginPath();ctx.rect(0,0,37,213);ctx.rect(80,0,80,184);
   ctx.moveTo(185,0);ctx.lineTo(345,0);ctx.lineTo(345,277);ctx.lineTo(308,277);
   ctx.lineTo(218,264);ctx.lineTo(207,201);ctx.lineTo(190,197);ctx.lineTo(185,201);ctx.closePath();
   ctx.rect(378,0,143,351);ctx.rect(541,0,76,351);
   ctx.rect(1984,124,33,115);
   // Bedroom glass ends at the sloping sheer and behind the stone planter.
   ctx.moveTo(3534,0);ctx.lineTo(3610,0);ctx.lineTo(3610,376);ctx.lineTo(3547,376);ctx.closePath();
   ctx.moveTo(3631,0);ctx.lineTo(W,0);ctx.lineTo(W,376);
   ctx.lineTo(3826,376);ctx.lineTo(3831,310);ctx.lineTo(3733,310);ctx.lineTo(3736,376);ctx.lineTo(3631,376);
   ctx.closePath();ctx.clip()
  };
  fill(shine,'#000000');
  if(night){
   sky(shade,[[0,'#323552'],[.46,'#414568'],[.55,'#4b5277'],[.79,'#373c61'],[1,'#282e4c']],H);
   // Soft moonlight travels in through the glass. The opaque frames and
   // window seat catch indoor light, while the garden falls into deep blue.
   pool(shade,360,290,649,510,'#5474ab',.61);
   pool(shade,449,453,710,161,'#718cc7',.36,.06);
   pool(shade,3600,244,493,440,'#4d71a5',.62);
   pool(shade,3600,443,550,130,'#7797ca',.46,-.08);
   pool(shine,3625,246,374,363,'#204877',.22);
   pool(shine,3588,440,346,72,'#184783',.15,-.10);
   shade.save();outside(shade);
   sky(shade,[[0,'#213d78'],[.63,'#182d58'],[1,'#122042']],355);
   shade.restore();
   pool(shine,419,235,477,398,'#204877',.23);
   pool(shine,405,418,345,83,'#184783',.16,.055);
   // Reflected lantern and downlight in two panes, behind the indoor stems.
   shine.save();outside(shine);
   for(const [x,y,r,a] of [[458,168,25,.096],[275,132,9,.076],[574,201,7,.12],[217,181,5,.09],[3574,217,22,.075]]){
    pool(shine,x,y,r*2,r*1.66,'#ffa454',a*.58);
    pool(shine,x,y,r,r*.83,'#ffe9b4',a)
   }
   shine.restore();
   // A wide amber bounce behind the sofa and a lower pool on the rug.
   pool(shade,1434,204,647,478,'#dd8851',.72);
   pool(shade,1123,388,584,270,'#ba8767',.33);
   pool(shade,1479,457,480,144,'#f2ad6c',.52,-.037);
   pool(shine,1416,449,421,118,'#ce7126',.075,-.025);
   pool(shade,2014,150,221,380,'#d0895a',.75);
   pool(shade,2075,71,178,217,'#ffc381',.78);
   pool(shade,1996,380,229,92,'#eda65a',.54,-.09);
   pool(shine,2039,124,156,261,'#ff9c31',.103);
   pool(shine,2028,65,54,29,'#ffca6d',.28);
   pool(shine,2028,65,9,3,'#ffebbd',.63);
   pool(shine,2011,375,103,38,'#e9954b',.13);
  }else{
   sky(shade,[[0,'#d98480'],[.5,'#ec9b68'],[.56,'#ffc776'],[.8,'#d98a6e'],[1,'#925f68']],H);
   pool(shade,249,205,690,415,'#ffb269',.69);
   pool(shade,654,409,783,141,'#ffd17e',.57,.063);
   pool(shade,1528,365,417,165,'#b67258',.40);
   pool(shade,3594,205,610,406,'#ffae69',.63);
   pool(shade,3380,443,687,155,'#ffcb7b',.56,-.14);
   pool(shine,3629,204,392,284,'#ff943e',.22);
   pool(shine,3370,438,500,34,'#ffae41',.22,-.14);
   pool(shine,3620,467,400,39,'#ffb352',.18,-.14);
   shade.save();outside(shade);
   sky(shade,[[0,'#b87c9d'],[.54,'#ff9d58'],[1,'#f5733c']],352);
   shade.restore();
   shine.save();outside(shine);
   pool(shine,399,132,410,294,'#ff9c44',.41);
   pool(shine,454,150,109,113,'#ffc455',.57);
   shine.restore();
   pool(shine,454,150,53,57,'#ffdf8d',.78);
   pool(shine,454,150,246,224,'#ff8f29',.19);
   pool(shine,725,372,543,95,'#ff9d26',.16,.12);
   pool(shine,641,448,452,39,'#ffa533',.24,.162);
   pool(shine,414,426,301,31,'#ffc363',.18,.174);
   pool(shine,1004,112,276,262,'#ff8b3e',.11)
  }
  // Actual paper shade and warm core. Pool falls off before the bookcase.
  pool(shade,1526,145,332,288,'#ffb562',night?.87:.56);
  pool(shade,1526,146,157,141,'#ffda89',.83);
  pool(shine,1526,147,227,218,'#ff8928',night?.24:.14);
  pool(shine,1526,147,99,85,'#ffb539',night?.44:.26);
  for(const ctx of [shade,shine]){
   ctx.save();ctx.beginPath();ctx.ellipse(1526,147,41,33,0,0,Math.PI*2);ctx.clip();
   ctx.beginPath();ctx.rect(1482,111,90,66);ctx.clip();
   if(ctx===shade)fill(ctx,'#ffedbb');
   else pool(ctx,1526,144,65,52,'#ffe497',night?.85:.60);
   ctx.restore()
  }
  // The bedside lamp lights the pillow, then spills over the rug.
  // Both rooms share the base sky and hallway falloff.
  pool(shade,3196,225,523,350,'#e5a164',night?.57:.19);
  pool(shade,3320,488,410,130,'#e9a569',night?.38:.14,-.06);
  pool(shade,3352,227,273,265,'#ffb765',night?.78:.43);
  pool(shade,3352,227,141,122,'#ffdf99',night?.82:.49);
  pool(shine,3352,227,202,177,'#ff8f2e',night?.21:.12);
  pool(shine,3352,227,82,71,'#ffc04b',night?.35:.17);
  for(const ctx of [shade,shine]){
   ctx.save();ctx.beginPath();ctx.ellipse(3352,228,39,30,0,0,Math.PI*2);ctx.clip();
   ctx.beginPath();ctx.rect(3312,198,80,56);ctx.clip();
   if(ctx===shade)fill(ctx,'#fff0bc');
   else pool(ctx,3352,230,56,45,'#ffe5a5',night?.77:.38);
   ctx.restore()
  }
  return [shade.canvas,shine.canvas]
 }
 const clockSpot={x:1292,y:109,w:119};
 function create({bg,canvas,actor,pref,save,showClock}){
  if(!bg?.parentElement)return null;
  const view=bg.parentElement,$=id=>document.getElementById(id);
  const trigger=$('daySwitch'),panel=$('lightPanel'),modes=[...panel.querySelectorAll('[data-light]')];
  const options={auto:'自動',day:'白天',dusk:'傍晚',night:'夜晚'};
  const clock=window.makeWallClock();
  const layers=[surface(),surface()],maps=[];
  const mount=(el,mode,z)=>{
   el.setAttribute('aria-hidden','true');
   el.style.cssText='position:absolute;top:0;left:0;pointer-events:none;transform-origin:0 0;image-rendering:auto;z-index:'+z+';mix-blend-mode:'+mode;
   view.appendChild(el)
  };
  mount(layers[0].canvas,'multiply',1);mount(layers[1].canvas,'screen',2);
  mount(clock.canvas,'normal',3);
  clock.canvas.id='wallClock';
  const scene={layers,dusk:0,night:0,key:-1,update,sync,clockSpot,open};
  let mode=Object.hasOwn(options,pref.daylight)?pref.daylight:'auto';
  let change=null,next=0,display='',lastShot='',nowTime;
  const stamp=date=>[date.getHours(),date.getMinutes()].map(k=>String(k).padStart(2,'0')).join(':');
  function controls(date){
   const label=scene.night>.51?'夜晚':scene.dusk>.47?'傍晚':'白天';
   const time=stamp(date),id=label+time+mode;
   if(id===display)return;
   display=id;
   $('clock').textContent=time;
   $('lightBadge').dataset.period=label;
   trigger.title='日夜光線與掛鐘 · '+time;
   trigger.setAttribute('aria-label','日夜光線與掛鐘，現在 '+time);
   $('lightLive').textContent=mode==='auto'?'跟隨裝置時間':'固定為'+options[mode];
   document.body.dataset.period=label;
   for(const btn of modes)btn.setAttribute('aria-pressed',String(mode===btn.dataset.light))
  }
  function sync(l){
   const {bw,bh,left,top,zoom=1}=l;
   const key=[bw,bh,left,top,zoom].join('/');
   if(lastShot===key||!bw||!bh)return;
   lastShot=key;
   const scale=Math.max(bw/W,bh/H)*zoom,dx=(bw*zoom-W*scale)*.5-left,dy=(bh*zoom-H*scale)*.5-top;
   const transform=(x,y,s)=>'translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0) scale('+s.toFixed(7)+')';
   for(const layer of layers)layer.canvas.style.transform=transform(dx,dy,scale*2);
   const {x,y,w}=clockSpot;
   clock.canvas.style.transform=transform(dx+(x-w/2)*scale,dy+(y-w/2)*scale,scale*w/clock.canvas.width)
  }
  function apply(d,n){
   const key=Math.round(d*160)*200+Math.round(n*160);
   if(scene.key===key)return;
   Object.assign(scene,{key,dusk:d,night:n});
   if(d&&!maps[0])maps[0]=lights(false);
   if(n&&!maps[1])maps[1]=lights(true);
   for(let i=0;i<2;i++){
    const ctx=layers[i];
    ctx.canvas.hidden=!(d||n);
    if(!(d||n))continue;
    ctx.globalAlpha=1;ctx.fillStyle=i?'#000':'#fff';ctx.fillRect(0,0,W,H);
    if(d){ctx.globalAlpha=clip(d/(1-n));ctx.drawImage(maps[0][i],0,0,W,H)}
    if(n){ctx.globalAlpha=n;ctx.drawImage(maps[1][i],0,0,W,H)}
   }
   const filter=!(d||n)?'brightness(1)':'brightness('+(1-.128*d-.37*n).toFixed(3)+') sepia('+(.34*d+.10*n).toFixed(3)+') saturate('+(1+.44*d-.16*n).toFixed(3)+')';
   canvas.style.filter=filter;
   actor.style.setProperty('--room-tone',filter)
  }
  function update(ms,force=false){
   if(!force&&ms<next&&ms>=next-1000)return;
   const date=new Date(ms);
   let [d,n]=weights(date,mode);
   if(change){
    const t=pref.motion?clip((ms-change.at)/925):1;
    if(t===1||ms<change.at)change=null;
    else{
     const f=t*t*(3-2*t);
     d=mix(change.d,d,f);n=mix(change.n,n,f)
    }
   }
   apply(d,n);
   clock.update(date,scene.dusk,scene.night,pref.motion);
   controls(date);nowTime=ms;
   next=change?ms+32:ms-ms%1000+1000
  }
  function open(on){
   panel.hidden=!on;trigger.setAttribute('aria-expanded',String(on));
   if(on)update(Date.now(),true)
  }
  trigger.onclick=()=>open(panel.hidden);
  $('lightsClose').onclick=()=>{open(false);trigger.focus({preventScroll:true})};
  $('findClock').onclick=()=>{open(false);showClock()};
  for(const button of modes)button.onclick=()=>{
   if(mode!==button.dataset.light){
    change={at:Date.now(),d:scene.dusk,n:scene.night};
    mode=button.dataset.light;pref.daylight=mode;save();
    update(change.at,true)
   }
   open(false)
  };
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))open(false)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){open(false);trigger.focus({preventScroll:true})}});
  const restore=()=>{if(!document.hidden){change=null;update(Date.now(),true)}};
  document.addEventListener('visibilitychange',restore);
  window.addEventListener('pageshow',restore);
  window.addEventListener('focus',restore);
  // Keep time even if the animation pauses during a drag or a dialog.
  setInterval(()=>{if(!document.hidden&&Date.now()-nowTime>=500)update(Date.now())},500);
  update(Date.now(),true);return scene
 }
 window.MumuDaylight={weights,create,clockSpot}
})();
