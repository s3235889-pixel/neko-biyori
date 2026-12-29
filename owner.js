'use strict';
// Photographic poses in room coordinates. The cat has its own action queue:
// only the contact part of a visit is driven by that queue's elapsed time.
window.MumuOwner=(()=>{
 const sheets={
  reading:[4,256,512],rise:[6,320,520],steps:[6,368,560],greet:[7,368,360],
  garden:[4,296,436],tea:[4,184,444],rest:[4,630,190],slowblink:[4,320,320],
  lapread:[4,240,368],lapcat:[4,320,320],rubleg:[4,320,320]
 };
 const feet=[[1118,375],[1118,375],[1118,375],[1123,375],[1118,375],[1118,375],
  [1118,375],[1118,375],[1119,375],[1124,377],[1131,382],[1138,390],
  [1146,400],[1150,408],[1152,412],[1153,413],[1155,414],[1155,414],
  [1155,415],[1155,416],[1155,417],[1155,418],[1155,419],[1155,420]];
 const strides=[0,17,48,70,83,95,106,120,135,154,184,206,222,248,271,282,295,306,330,359,392,412,425,436,444];
 const footX=[106,95,58,35,20,15,2,-13,-24,-47,-95,-89,102,79,51,38,31,25,-4,-33,-65,-87,-89,-88,106];
 const STANDING=15,KNEELING=23;
 const canGreet=()=>['rise','greet','slowblink'].every(available);
 // One exposure list drives BOTH actors, so a dropped frame can't leave the
 // cat waiting with closed eyes or a moving hand suspended above its head.
 // The values are [seconds elapsed, arm exposure, response exposure].
 // Negative response indices play the existing right-facing seated footage.
 const petFrames=[
  [0,5,-1],[.10,6,-1],[.20,7,-2],[.28,8,-2],[.36,9,-3],[.45,10,-3],
  [.54,11,0],[.62,13,0],[.70,14,0],
  [.79,15,0],[.87,16,1],[.97,17,2],[1.05,18,3],[1.13,19,4],[1.21,20,5],
  [1.30,21,6],[1.40,22,7],[1.51,23,8],[1.63,25,9],[1.74,26,10],[1.86,26,11],
  [2.01,25,12],[2.11,23,12],[2.22,22,11],[2.34,23,10],[2.46,25,10],
  [2.56,26,11],[2.67,27,12],[2.79,27,13],[2.92,27,14],[3.08,27,15],
  [3.25,26,14],[3.36,25,13],[3.47,23,12],[3.57,22,11],[3.66,21,10],
  [3.75,20,9],[3.83,19,8],[3.91,18,7],[4.02,17,6],[4.14,16,5],
  [4.26,17,6],[4.36,18,7],[4.45,19,8],[4.54,20,9],[4.65,21,10],
  [4.76,22,11],[4.88,23,12],[5.01,25,12],[5.12,26,13],[5.24,27,14],
  [5.39,27,15],[5.57,27,14],[5.68,26,13],[5.79,25,12],[5.90,23,11],
  [6.00,22,10],[6.10,21,9],[6.20,20,8],[6.29,19,7],[6.38,18,6],
  [6.47,17,5],[6.55,16,4],[6.63,15,4],[6.72,14,3],[6.80,13,2],
  [6.89,11,1],[6.97,10,0],[7.05,9,0],[7.13,8,-3],[7.21,7,-3],
  [7.29,6,-2],[7.37,5,-2],[7.45,4,-2],[7.53,3,-1],[7.62,2,-1],[7.71,1,-1],[7.80,0,-1]
 ];
 const duration=7.94;
 // On interruption, lift through the same photographed arm poses in reverse.
 const release=[...new Set(petFrames.map(row=>row[1]))].sort((a,b)=>b-a);
 const releaseStep=.048;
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
  const url=key+'.webp?v='+(['lapread','lapcat','rubleg'].includes(key)?21:20);
  image.onerror=()=>{if(!image.dataset.retry){image.dataset.retry='1';image.src=url+'-retry'}};
  image.src=url;
 }
 function create({pref,view,find,invite,notice,save}){
  const el=id=>document.getElementById(id);
  const canvas=document.createElement('canvas'),W=680,H=464,dpr=1.25;
  canvas.id='homeOwner';canvas.setAttribute('aria-hidden','true');
  canvas.width=W*dpr;canvas.height=H*dpr;
  const ctx=canvas.getContext('2d');
  view.appendChild(canvas);
  const action=el('ownerAction'),status=el('ownerStatus');
  const slider=el('ownerPresence'),level=el('ownerLevel'),options=el('snuggleButtons');
  let opacity=.52;
  function setLevel(value){
   opacity=Math.min(1,Math.max(.2,value/100));
   slider.value=Math.round(opacity*100);
   level.textContent=slider.value+'%';canvas.style.opacity=opacity
  }
  setLevel(Number.isFinite(pref.presence)?pref.presence:52);
  slider.oninput=()=>setLevel(+slider.value);
  slider.onchange=()=>{pref.presence=+slider.value;save()};
  const availableVisit=()=>['reading','lapread','lapcat','rubleg','steps','rise'].every(available);
  let cuddle='',caption='';
  function offer(kind){
   if(meet)return find();
   if(!pref.motion)return notice('請先在設定開啟「播放動畫」。');
   if(!availableVisit())return notice('正在載入撒嬌動作，請稍候。');
   invite(kind)
  }
  el('rubOwner').onclick=()=>offer('rubOwner');
  el('lapOwner').onclick=()=>offer('lapOwner');
  let period='',pose='',x=1150,frame=0,flip=false,age=0,elapsed=0,due=0,eventAt=0,turnLength=0;
  let meet=false,nextVisit=0,destination='',fromX=0,toX=0,fromPose=0,toPose=0;
  let origin=0,previous='',transform='',seen=false,seenFor=0,hasTurned=false,trip=0;
  let beat=null,releasing=-1;
  function stroke(t){
   if(!meet||pose!=='greet'||releasing>=0)return -1;
   const seconds=t*duration;
   let j=0;
   while(j+1<petFrames.length&&petFrames[j+1][0]<=seconds)j++;
   beat=petFrames[j];frame=beat[1];
   const next=petFrames[j+1];
   if(next&&Math.abs(next[2]-beat[2])===1&&(beat[2]<0)===(next[2]<0)
      &&seconds>=(beat[0]+next[0])/2)beat=[beat[0],frame,(beat[2]+next[2])/2];
   return beat[2]
  }
  function enter(k){
   beat=null;releasing=-1;pose=k;age=0;frame=0;flip=false;due=Infinity;
   if(k==='rest'){x=3045;eventAt=random(24,52);turnLength=random(7,12);seenFor=0;hasTurned=false}
   if(k==='reading'){x=1150;eventAt=random(4,9);due=cuddle?Infinity:random(48,83)}
   if(k==='lapread')x=1150;
   if(k==='garden'){x=624;eventAt=1;due=random(23,35)}
   if(k==='tea'){x=period==='evening'?3572:433;flip=period==='day';eventAt=1.5;if(flip)due=random(27,48)}
   if(k==='greet')x=1090;
   if(k==='rise'){x=1150;frame=fromPose;due=Math.abs(toPose-fromPose)*.065+.12}
   if(k==='steps'){x=fromX;flip=toX<fromX;due=Math.abs(toX-fromX)/243}
  }
  function stand(a,b,then){fromPose=a;toPose=b;destination=then;enter('rise')}
  function walk(goal,then){fromX=x;toX=goal;destination=then;enter('steps')}
  function backToSofa(){
   if(x<1135)walk(1150,'sofa');
   else stand(STANDING,meet?KNEELING:0,meet?'greet':'reading')
  }
  function next(){
   if(pose==='greet'){
    if(meet)enter('greet');else stand(KNEELING,0,'reading')
   }else if(pose==='reading'){
    const plant=trip++%2===0;
    stand(0,STANDING,plant?'plant':'window')
   }else if(pose==='tea'||pose==='garden')backToSofa();
   else if(destination==='plant')walk(624,'garden');
   else if(destination==='window')walk(433,'tea');
   else if(destination==='sofa')stand(STANDING,meet&&!cuddle?KNEELING:0,meet&&!cuddle?'greet':'reading');
   else enter(destination)
  }
  function begin(kind){
   if(kind){
    if(period!=='day'||meet||!pref.motion||!availableVisit())return false;
    meet=true;cuddle=kind;caption='等貓咪靠近';
    if(pose==='reading')due=Infinity;
    else if(pose==='rise')stand(frame,0,'reading');
    else if(pose==='greet')stand(KNEELING,0,'reading');
    else if(x<1135)walk(1150,'sofa');
    else enter('reading');
    return true
   }
   if(period!=='day'||meet||!pref.motion||!canGreet())return false;
   meet=true;
   if(pose==='lapread')enter('reading');
   if(pose==='greet')return true; // Finish lifting before a new invitation.
   if(pose==='reading')stand(0,KNEELING,'greet');
   else if(pose==='rise')stand(frame,KNEELING,'greet');
   else backToSofa();
   return true
  }
  function finish(){
   if(!meet)return;
   meet=false;nextVisit=elapsed+random(90,155);
   if(cuddle){
    cuddle='';caption='';
    if(pose==='lapread')enter('reading');
    if(pose==='reading')due=age+random(22,53);
    return
   }
   if(pose==='greet'&&pref.motion&&frame>=.5){
    beat=null;age=0;releasing=release.indexOf(Math.round(frame));
    due=(release.length-releasing)*releaseStep
   }else if(pose==='greet')stand(KNEELING,0,'reading');
   else if(pose==='rise')stand(frame,0,'reading');
   else if(pose==='steps')backToSofa()
  }
  function update(dt,ms){
   const mode=hourMode(pref,ms);
   if(mode!==period){
    period=mode;meet=false;cuddle='';caption='';nextVisit=elapsed+random(7,11);
    enter(mode==='sleep'?'rest':mode==='day'?'reading':'tea')
   }
   if(!pref.motion){
    if(meet)finish();
    if(pose==='steps'||pose==='rise'||pose==='greet'||pose==='lapread')enter('reading');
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
     // Keep the hand at beckoning height until the cat has sat down.
     if(releasing>=0)frame=release[Math.min(release.length-1,releasing+Math.floor(age/releaseStep))];
     else if(!beat)frame=timeline([[0,0],[.44,5],[.63,6],[.83,5]],age)
    }else if(pose==='lapread'){
     // Keep holding the book aside until all four paws have left the lap.
     if(!meet){
      frame=Math.max(0,fromPose-Math.round(age/.105));
      if(!frame){enter('reading');due=random(22,53)}
     }
    }else if(pose==='rest'){
     if(seen&&!hasTurned&&(seenFor+=dt)>6&&age<eventAt){eventAt=age;hasTurned=true}
     const t=age-eventAt;
     if(t>=0)hasTurned=true;
     frame=timeline([[0,0],[.58,5],[1.33,15],[1.88,19],[turnLength-1.94,19],[turnLength-1.38,15],[turnLength-.58,5],[turnLength,0]],t);
     if(t>turnLength){eventAt=age+random(40,80);turnLength=random(7,13)}
    }else{
     const t=age-eventAt;
     if(pose==='reading'){
      frame=timeline([[0,0],[.28,3],[.85,8],[1.1,12],[1.43,15]],t);
      if(t>1.8)eventAt=age+random(9,19)
     }else{
      const garden=pose==='garden';
      frame=timeline(garden?
       [[0,0],[.3,3],[1.13,12],[1.37,14],[2.23,14],[2.40,15],[2.74,15],[2.97,14],[3.42,14],[4.72,0]]:
       [[0,0],[.92,10],[1.43,15],[2.75,15],[3.19,11],[4.25,0]],t);
      if(t>(garden?4.72:4.25))eventAt=age+random(10,20)
     }
    }
   }
   const text=caption||(meet?'正在陪貓玩':pose==='lapread'?'翻開書本':labels[pose]);
   const hide=period!=='day'||meet;
   if(options.hidden!==hide)options.hidden=hide;
   if(status.textContent!==text)status.textContent=text;
   const label=period==='sleep'?'看翻身':period==='evening'?'看喝茶':meet?'回到陪玩':'陪貓玩';
   if(action.textContent!==label)action.textContent=label
  }
  function show(animate){
   if(animate&&!pref.motion)return notice('請先在設定開啟「播放動畫」。');
   if(animate&&period==='day'){
    if(!meet&&!canGreet())return notice('正在載入互動畫面，請稍候。');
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
    case 'steps':i%=24;height=h*.71;left=x-184*.71;top=405-554*.71;break;
    case 'rise':left=993;top=0;height=455;break;
    case 'reading':left=1065;top=29;height=360;break;
    case 'lapread':left=1019;top=24;height=368;break;
    case 'greet':left=1154-260/1.4;top=422-344/1.4;height=h/1.4;break;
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
   }else if(k==='reading'||k==='rise'||k==='lapread'){
    if(f<6||k!=='rise')shade(1171,275,71,13,.46);
    const [cx,cy]=k==='rise'?feet[Math.round(f)]:[1118,375];
    shade(cx,cy,53,7,.46);shade(cx,cy,84,13,.15)
   }else if(k==='garden'){
    shade(624,375,60,8,.42);
    if(f>=12){
     const [a,b]=[[784,249],[784,261],[782,273],[780,286]][f-12];
     ctx.strokeStyle='rgba(202,222,236,.56)';ctx.lineWidth=1.45;
     ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(791,b+4,791,289);ctx.stroke()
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
  // Only the fingers pass in front of the fur; keep the coat fully opaque.
  const palmShade=document.createElement('canvas');
  palmShade.width=160;palmShade.height=136;
  const tint=palmShade.getContext('2d');
  function maskHand(c,x,y,n,base,w){
   if(!beat||frame<10||!seen)return;
   const left=944,top=311,sw=127,sh=106;
   const dx=(left-x+n/2)*w/n,dy=(top-y+base*n)*w/n;
   c.save();
   if(frame>=15){
    // Tint only the existing fur; erasing a shadow would expose the sofa.
    tint.clearRect(0,0,160,136);
    tint.globalCompositeOperation='source-over';
    tint.drawImage(canvas,(left-origin)*dpr,top*dpr,sw*dpr,sh*dpr,0,0,160,136);
    tint.globalCompositeOperation='source-in';tint.fillStyle='#42281c';tint.fillRect(0,0,160,136);
    c.globalCompositeOperation='source-atop';c.globalAlpha=.12;
    for(const [a,b] of [[.3,1.3],[1,2.3],[1.3,3.2]])c.drawImage(palmShade,dx+a*w/n,dy+b*w/n,sw*w/n,sh*w/n);
    c.globalAlpha=1
   }
   c.globalCompositeOperation='source-atop';c.globalAlpha=opacity;
   c.drawImage(canvas,(left-origin)*dpr,top*dpr,sw*dpr,sh*dpr,dx,dy,sw*w/n,sh*w/n);
   c.restore()
  }
  function snapshot(c,a,b,w,h){
   if(!seen)return;
   c.save();c.globalAlpha=opacity;
   c.drawImage(canvas,(origin/3852-a)*420/w,-b*300/h,W*420/(3852*w),H*300/(724*h));
   c.restore()
  }
  update(0,Date.now());
  return {update,sync,touch,begin,finish,snapshot,stroke,maskHand,duration,
   resumeBook(){
    if(!cuddle||pose!=='lapread'){finish();return}
    fromPose=Math.min(frame,16);age=0;meet=false;cuddle='';caption='';
    nextVisit=elapsed+random(90,155)
   },
   lap(i,text){
    if(!cuddle)return;
    if(text)caption=text;
    if(i==null)return;
    if(pose!=='lapread')enter('lapread');
    frame=i
   },
   get atSofa(){return pose==='reading'||pose==='lapread'},
   get canCuddle(){return availableVisit()},
   get lapArm(){return pose==='lapread'?frame:-1},
   get opacity(){return opacity},
   sheet:k=>images[k],
   get response(){return beat&&beat[2]>=0?beat[2]:-1},
   get hand(){return beat?beat[1]:-1},
   get blink(){return images.slowblink},
   get target(){return {x:pose==='rest'?3100:x,y:pose==='rest'?203:pose==='greet'?305:200}},
   get asleep(){return period==='sleep'},get seated(){return pose==='reading'||pose==='rise'||pose==='lapread'},
   get meeting(){return meet},get kneeling(){return pose==='greet'&&releasing<0},
   get ready(){return period==='day'&&!meet&&pose==='reading'&&elapsed>=nextVisit&&(canGreet()||availableVisit())}
  }
 }
 return {create}
})();
