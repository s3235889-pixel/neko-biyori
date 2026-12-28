'use strict';
// Photographic poses in room coordinates. The cat has its own action queue:
// only the contact part of a visit is driven by that queue's elapsed time.
window.MumuOwner=(()=>{
 const sheets={
  reading:[4,256,512],rise:[4,288,444],steps:[6,368,560],greet:[4,512,448],
  garden:[4,296,436],tea:[4,184,444],rest:[2,630,190]
 };
 const rise=[[1021,13,376],[1006,24,367],[1006,24,371],[1030,25,385],
  [1015,24,398],[1021,48,383],[1046,91,350],[1050,112,333]];
 const feet=[[1119,377],[1119,377],[1122,380],[1134,395],[1153,413],[1155,422],[1155,428],[1155,430]];
 const strides=[0,54,90,109,144,193,222,289,309,340,389,416,444];
 const footX=[102,52,12,12,-18,-70,104,36,34,6,-90,-94,102];
 const clamp=x=>Math.max(0,Math.min(1,x)),random=(a,b)=>a+(b-a)*Math.random();
 const labels={reading:'客廳看書',garden:'澆盆栽',tea:'窗邊喝茶',rest:'臥室熟睡',steps:'客廳散步',rise:'沙發旁',greet:'陪貓玩'};
 const hourMode=(pref,ms)=>{
  if(pref.daylight==='night')return 'sleep';
  if(pref.daylight==='day'||pref.daylight==='dusk')return 'day';
  const h=new Date(ms).getHours();
  return h>=23||h<7?'sleep':h>=22?'evening':'day'
 };
 // Timeline knots are pose numbers, never control points for image warping.
 function timeline(knots,t){
  for(let i=1;i<knots.length;i++){
   const [a,x]=knots[i-1],[b,y]=knots[i];
   if(t<=b)return x+(y-x)*clamp((t-a)/(b-a))
  }
  return knots.at(-1)[1]
 }
 // Start the small motion sheets alongside the cat clips without blocking startup.
 const images={},available=k=>images[k].naturalWidth>0&&images[k].complete;
 for(const key of Object.keys(sheets)){
  const image=images[key]=new Image();image.decoding='async';image.fetchPriority='low';
  image.src=key+'.webp';
  image.onerror=()=>{if(!image.dataset.retry){image.dataset.retry='1';image.src=key+'.webp?v=19'}}
 }
 function create({pref,view,find,invite,notice}){
  const el=id=>document.getElementById(id);
  const canvas=document.createElement('canvas'),W=680,H=464,dpr=1.25;
  canvas.id='homeOwner';canvas.setAttribute('aria-hidden','true');
  canvas.width=W*dpr;canvas.height=H*dpr;
  const ctx=canvas.getContext('2d');
  view.appendChild(canvas);
  const action=el('ownerAction'),status=el('ownerStatus');
  let period='',pose='',x=1150,frame=0,flip=false,age=0,elapsed=0,due=0,eventAt=0,turnLength=0;
  let meet=false,contact=0,nextVisit=0,destination='',fromX=0,toX=0,fromPose=0,toPose=0;
  let origin=0,previous='',transform='',seen=false,seenFor=0,hasTurned=false,trip=0;
  function enter(k){
   pose=k;age=0;frame=0;flip=false;due=Infinity;
   if(k==='rest'){x=3045;eventAt=random(24,52);turnLength=random(7,12);seenFor=0;hasTurned=false}
   if(k==='reading'){x=1150;eventAt=random(4,9);due=random(48,83)}
   if(k==='garden'){x=665;eventAt=1;due=random(23,35)}
   if(k==='tea'){x=period==='evening'?3572:433;flip=period==='day';eventAt=1.5;if(flip)due=random(27,48)}
   if(k==='greet'){x=1090}
   if(k==='rise'){x=1150;frame=fromPose;due=Math.abs(toPose-fromPose)*.135+.12}
   if(k==='steps'){x=fromX;flip=toX<fromX;due=Math.abs(toX-fromX)/243}
  }
  function stand(a,b,then){fromPose=a;toPose=b;destination=then;enter('rise')}
  function walk(goal,then){fromX=x;toX=goal;destination=then;enter('steps')}
  function backToSofa(){
   if(x<1135)walk(1150,'sofa');
   else stand(4,meet?7:0,meet?'greet':'reading')
  }
  function next(){
   if(pose==='reading'){
    const plant=trip++%2===0;
    stand(0,4,plant?'plant':'window')
   }else if(pose==='tea'||pose==='garden')backToSofa();
   else if(destination==='plant')walk(665,'garden');
   else if(destination==='window')walk(433,'tea');
   else if(destination==='sofa')stand(4,meet?7:0,meet?'greet':'reading');
   else enter(destination)
  }
  function begin(){
   if(period!=='day'||meet||!pref.motion||!available('greet'))return false;
   meet=true;contact=0;
   if(pose==='reading')stand(0,7,'greet');
   else if(pose==='rise')stand(frame,7,'greet');
   else backToSofa();
   return true
  }
  function finish(){
   if(!meet)return;
   meet=false;contact=0;nextVisit=elapsed+random(90,155);
   if(pose==='greet')stand(7,0,'reading');
   else if(pose==='rise')stand(frame,0,'reading');
   else if(pose==='steps')backToSofa()
  }
  function update(dt,ms){
   const mode=hourMode(pref,ms);
   if(mode!==period){
    period=mode;meet=false;contact=0;nextVisit=elapsed+random(7,11);
    enter(mode==='sleep'?'rest':mode==='day'?'reading':'tea')
   }
   if(!pref.motion){
    if(meet)finish();
    if(pose==='steps'||pose==='rise')enter('reading');
    frame=0
   }else{
    age+=dt;elapsed+=dt;
    if(age>=due){
     if(pose==='reading'&&!['rise','steps','garden','tea'].every(available))due=age+10;
     else next()
    }
    if(pose==='steps'){
     const dist=Math.min(age*243,Math.abs(toX-fromX));

     const phase=dist/.71%444;
     let i=0;while(strides[i+1]<phase)i++;
     frame=Math.round(i+(phase-strides[i])/(strides[i+1]-strides[i]));
     // Advance the body with its photographed foot plants, never slide a held step.
     const step=Math.min(Math.abs(toX-fromX),dist+.71*(strides[frame]-phase));
     x=fromX+(flip?-step:step)
    }else if(pose==='rise')frame=fromPose+(toPose-fromPose)*clamp((age-.06)/Math.max(.001,due-.12));
    else if(pose==='greet'){
     // Beckon, reach out, then pause for the cat to lean up into the hand.
     frame=contact?timeline([[0,1],[.17,3],[.29,5],[.39,4],[.52,6],[.64,5],[.75,7],[.86,5],[.96,2],[1,0]],contact):clamp(age*2)
    }else if(pose==='rest'){
     if(seen&&!hasTurned&&(seenFor+=dt)>6&&age<eventAt){eventAt=age;hasTurned=true}
     const t=age-eventAt;
     if(t>=0)hasTurned=true;
     frame=timeline([[0,0],[.42,1],[1.36,7],[1.94,9],[turnLength-1.95,9],[turnLength-1.5,8],[turnLength-.45,1],[turnLength,0]],t);
     if(t>turnLength){eventAt=age+random(40,80);turnLength=random(7,13)}
    }else{
     const t=age-eventAt;
     if(pose==='reading'){
      frame=timeline([[0,0],[.3,1],[1.08,6],[1.38,7]],t);
      if(t>1.8)eventAt=age+random(9,19)
     }else{
      frame=timeline([[0,0],[1.2,7],[3.1,7],[4.3,0]],t);
      if(t>4.3)eventAt=age+random(10,20)
     }
    }
   }
   const text=meet?'正在陪貓玩':labels[pose];
   if(status.textContent!==text)status.textContent=text;
   const label=period==='sleep'?'看翻身':period==='evening'?'看喝茶':meet?'回到陪玩':'陪貓玩';
   if(action.textContent!==label)action.textContent=label
  }
  function show(animate){
   if(animate&&!pref.motion)return notice('請先在設定開啟「播放動畫」。');
   if(animate&&period==='day'){
    if(!available('greet')||!available('rise'))return notice('正在載入互動畫面，請稍候。');
    if(meet)find();else invite();
    return
   }
   find();
   if((pose==='rest'||pose==='tea'||pose==='garden'||pose==='reading')&&(age<eventAt||age-eventAt>(pose==='rest'?turnLength:4.3))){
    eventAt=age+(animate?1.4:3);
    if(pose==='rest')hasTurned=true
   }
  }
  el('findOwner').onclick=()=>show(false);
  action.onclick=()=>show(true);
  function touch(px,py){
   if(!seen||meet)return false;
   const within=pose==='rest'?px>2760&&px<3210&&py>149&&py<248:
    Math.abs(px-x)<(pose==='reading'||pose==='rise'?65:50)&&py>36&&py<(pose==='reading'?260:338);
   if(within)show(true);
   return within
  }
  function shade(cx,cy,rx,ry,a){
   ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(50,29,16,'+a+')');g.addColorStop(1,'rgba(50,29,16,0)');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function draw(k,i){
   const [columns,w,h]=sheets[k];
   let left,top,height;
   switch(k){
    case 'steps':i%=12;height=h*.71;left=x-184*.71;top=405-554*.71;break;
    case 'rise':[left,top,height]=rise[i];break;
    case 'reading':left=1065;top=29;height=360;break;
    case 'greet':left=948;top=176;height=252;break;
    case 'rest':left=2702;top=104;height=535*h/w;break;
    case 'garden':left=542;top=6;height=375;break;
    case 'tea':height=flip?368:400;top=flip?16:18;left=x-height*w/h*.5;break
   }
   const width=height*w/h;
   ctx.save();
   if(flip){ctx.translate(left+width,0);ctx.scale(-1,1);left=0}
   ctx.drawImage(images[k],i%columns*w,Math.floor(i/columns)*h,w,h,left,top,width,height);
   ctx.restore()
  }
  function paint(k,f){
   ctx.setTransform(dpr,0,0,dpr,-origin*dpr,0);ctx.clearRect(origin,0,W,H);
   // Hold a complete photograph until the next pose. Crossfading two
   // different head positions causes ghosted eyes and double hands.
   draw(k,f);
   ctx.globalCompositeOperation='destination-over';
   if(k==='rest'){
    shade(2956,254,283,15,.41);shade(3168,250,72,14,.37)
   }else if(k==='greet'){
    shade(1154,419,61,7,.57);shade(1159,421,86,15,.27)
   }else if(k==='steps'){
    const foot=x+(flip?-1:1)*footX[Math.round(f)]*.71;
    shade(foot,405,37,6,.51);shade(x,404,107,13,.18)
   }else if(k==='reading'||k==='rise'){
    if(f<2||k==='reading')shade(1171,275,71,13,.46);
    const [cx,cy]=k==='rise'?feet[Math.round(f)]:[1118,375];
    shade(cx,cy,53,7,.46);shade(cx,cy,84,13,.15)
   }else if(k==='garden'){
    shade(646,375,60,8,.42);
    if(f>5){
     ctx.strokeStyle='rgba(194,217,227,'+(.48*clamp(f-5))+')';ctx.lineWidth=1.6;
     ctx.beginPath();ctx.moveTo(768,272);ctx.quadraticCurveTo(780,276,780,289);ctx.stroke()
    }
   }else shade(x,flip?380:413,50,7,.44);
   ctx.globalCompositeOperation='source-over'
  }
  function sync(l){
   if(canvas!==view.lastElementChild)view.appendChild(canvas);
   const scale=Math.max(l.bw/3852,l.bh/724);
   const dx=(l.bw-3852*scale)/2-l.left,dy=(l.bh-724*scale)/2-l.top;
   origin=pose==='rest'?2630:pose==='steps'?x-W/2:Math.round(x)-W/2;
   const left=pose==='rest'?2702:x-157,right=pose==='rest'?3237:x+157;
   seen=available(pose)&&dx+right*scale>0&&dx+left*scale<l.w;
   if(canvas.hidden===seen)canvas.hidden=!seen;
   if(!seen)return;
   const matrix='translate3d('+(dx+origin*scale)+'px,'+dy+'px,0) scale('+scale/dpr+')';
   if(transform!==matrix){transform=matrix;canvas.style.transform=matrix}
   const f=Math.round(frame),key=pose+'/'+f+'/'+flip;
   if(previous!==key){
    previous=key;canvas.dataset.action=pose;canvas.dataset.frame=String(f);
    paint(pose,f)
   }
  }
  function snapshot(c,a,b,w,h){
   if(seen)c.drawImage(canvas,(origin/3852-a)*420/w,-b*300/h,W*420/(3852*w),H*300/(724*h))
  }
  update(0,Date.now());
  return {update,sync,touch,begin,finish,snapshot,stroke:t=>{contact=t},
   get target(){return {x:pose==='rest'?3100:x,y:pose==='rest'?203:pose==='greet'?305:200}},
   get asleep(){return period==='sleep'},get seated(){return pose==='reading'||pose==='rise'},
   get meeting(){return meet},get kneeling(){return pose==='greet'},
   get ready(){return period==='day'&&!meet&&pose==='reading'&&elapsed>=nextVisit&&available('greet')&&available('rise')}
  }
 }
 return {create}
})();
