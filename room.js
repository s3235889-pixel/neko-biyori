'use strict';
// Both rooms share one 3852 × 724 photograph. Movement, light and hit
// testing are in room space. Only the final camera pass knows the screen size.
window.MumuRoom=async function({api,p,layer:L,lens:l,viewState:v,paintView,poses,frames,getRoom,editing,popup,close}){
 const $=s=>document.querySelector(s), field=$('#pets'),pref=api.prefs;
 const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const rand=(a,b)=>lerp(a,b,Math.random()),smooth=t=>t*t*(3-2*t),pick=a=>a[Math.floor(Math.random()*a.length)];
 const home=()=>getRoom().cats[0],canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const toyTypes={
  yarn:{label:'毛線球',size:25,bounce:.29,roll:84,spin:1.7},
  mouse:{label:'布老鼠',size:34,bounce:.10,roll:35,spin:.22},
  ball:{label:'鈴鐺球',size:23,bounce:.52,roll:119,spin:2.6},
  duck:{label:'小鴨玩偶',size:29,bounce:.15,roll:43,spin:.36},
  fish:{label:'小魚布偶',size:43,bounce:.14,roll:48,spin:.27,contact:.28,sound:'mouse'},
  shrimp:{label:'炸蝦布偶',size:46,bounce:.12,roll:35,spin:.20,contact:.23,sound:'duck'},
  berry:{label:'草莓玩偶',size:32,bounce:.24,roll:64,spin:.52,contact:.44,sound:'yarn'},
  star:{label:'星星布偶',size:38,bounce:.17,roll:47,spin:.32,contact:.40,sound:'duck'},
  melon:{label:'西瓜球',size:34,bounce:.38,roll:107,spin:1.74,contact:.44,sound:'yarn'},
  bread:{label:'可頌玩偶',size:44,bounce:.10,roll:37,spin:.28,contact:.35,sound:'mouse'}
 };
 const available=k=>Object.hasOwn(toyTypes,k)&&(!toyTypes[k].sound||api.book?.has(k));
 const toyKeys=()=>Object.keys(toyTypes).filter(available);
 const moments=new Set();let tappedToy='';
 const note=k=>{if(k)moments.add(k)};
 const art=await window.MumuRoom.art();
 canvas.id='sunroom';canvas.setAttribute('aria-hidden','true');$('#view').after(canvas);
 document.body.classList.add('sunroom');
 const scene={sofa:{x:1054,y:275,floor:395,lo:940,hi:1179,hit:[864,188,1254,344]},
  sill:{x:193,y:278,floor:392,lo:162,hi:228,hit:[110,226,303,307]},
  bed:{x:2960,y:260,floor:418,lo:2744,hi:3176,hit:[2603,240,3270,398]},
  table:{x:1380,y:354,floor:448,lo:1318,hi:1442,hit:[1234,336,1526,400]}};
 const spot=(x,y)=>Object.keys(scene).find(k=>{let [a,b,c,d]=scene[k].hit;return x>=a&&x<=c&&y>=b&&y<=d});
 const span=3852,threshold=2172,rooms={lounge:1086,bedroom:2960};
 const bedroom=()=>cat.x>=threshold;
 let guiding='',nextVisit=55,trackingToy=false;
 let shelter=null,nextHide=23,nextCross=15;
 const dens={
  underTable:{x:1380,y:425,edge:376,entry:464,run:88,hit:[1255,376,1506,440]},
  underBed:{x:2960,y:414,edge:384,entry:463,run:108,hit:[2638,380,3251,428]}
 };
 const denAt=(x,y)=>Object.keys(dens).find(k=>{
  const [a,b,c,d]=dens[k].hit;return x>=a&&x<=c&&y>=b&&y<=d
 });
 const floorAt=x=>411+41*smooth(clip(Math.min(x-1155,1600-x)/85))+28*smooth(clip((x-2145)/192));
 const sx=()=>l.bw/span,sy=()=>l.bh/724,wx=x=>(x+l.left)/sx(),wy=y=>(y+l.top)/sy();
 const front=()=>Math.max(490,Math.min(567,(l.my+L.box.bottom-10)/sy()));
 const depthSize=y=>Math.max(86,118+(y-392)*.414)*home().scale;
 const sizeAt=y=>Math.min(depthSize(y),.99*l.w/sx(),(L.box.bottom-L.box.top+14)/(.84*sy()));
 // The larger the cat, the farther its forepaws reach past the rail.
 const denDepth=den=>clip(den.edge+.294*sizeAt(den.y),den.y,den.entry-23);
 const cat={x:1086,y:478,floor:478,on:'',side:-1,stance:'angle',lift:0,frame:'listen',idx:4};
 let flight=null,time=0,first=true,cue=p.cue,act=null,pending=null,manual=null,queue=[],agenda=[],ready=2.7,auto=false;
 let toy=null,armed='',pointer=null,frameId=0,previous='',lastPaint=-100,shot=null,editingFrom=null;
 // The lap is a moving landing spot, never a saved room furnishing.
 const affection=window.MumuSnuggle,lap={x:1134,y:245,floor:395};
 let snuggle=null,visits=0;
 const size=()=>{
  const n=sizeAt(cat.floor);
  if(!snuggle)return n;
  const mix=flight?.dest==='lap'?flight.progress:flight?.origin==='lap'?1-flight.progress:cat.on==='lap'?1:0;
  // Keep the cat sized to the seat, including unusually small/large saved scales.
  return lerp(n,clip(sizeAt(lap.floor),119,123),smooth(mix))
 };
 const fx=(key,volume=1,event='impact',where=cat,hit=0)=>{
  const u=clip((where.x*sx()-l.left)/l.w);
  const pan=(2*u-1)*.52,near=clip(((where.floor||where.y)-390)/160);
  api.foley?.((key==='bed'||key==='sill')?'sofa':toyTypes[key]?.sound||key,volume*(key==='bed'?.78:1)*(.75+.25*near),{event,pan,hit})
 };
 function bounds(pad=.51*size()){
  let left=121,right=span-121;
  if(v.mode==='fixed'){
   left=Math.max(left,wx(0)+pad);right=Math.min(right,wx(l.w)-pad);
   if(right<left)left=right=clip(wx(l.w/2),121,span-121)
  }
  return [left,right]
 }
 const roomX=(x,pad)=>clip(x,...bounds(pad));
 const media=window.MumuMedia,links=media?.ready?media.links:null;
 const strips=links?{arcL:links.left,arcR:links.right,poise:links.stand,advance:links.come,landSeat:links.seat}:{};
 const linkCtx=document.createElement('canvas').getContext('2d');
 const poseCtx=document.createElement('canvas').getContext('2d');
 let lastPose='';
 let lastLink=-1;
 const detail=window.MumuDetail;
 const half=n=>Math.round(n*2)/2;
 const cycle=(k,n,count,start=0)=>{
  const q=Math.floor(n*2)/2%count;
  sample(k,start+Math.floor(q),q%1?start+(Math.floor(q)+1)%count:null)
 };
 function sample(frame,idx=0,next=null){
  if(idx%1){next=Math.ceil(idx);idx=Math.floor(idx)}
  cat.next=next;
  cat.frame=frame;cat.idx=idx;
  if(frame==='turn')cat.stance=idx===13?'back':'turn';
  else if(frame==='pivot')cat.stance=idx===13?'front':'pivot';
  else if(['listen','diagonal','sweep'].includes(frame))cat.stance='angle';
  else if(frame==='over')cat.stance='rear';
  else if(frame==='watch'||frame==='sitAngle')cat.stance='angledSit';
  else if(frame==='arcL'||frame==='arcR')cat.stance='arc';
  else if(['come','advance','movie','poise','landSeat'].includes(frame))cat.stance='front';
  else cat.stance=frame==='gaze'?'back':frame==='away'?'away':'side'
 }
 function clearMovie(){
  if(manual){window.DuckFilm.stop();manual=null;frameId++;sample(links?'poise':'come')}
 }
 // Each small bridge is indivisible. A newer command replaces the intention
 // queued at its end, not the actual posture currently on screen.
 const add=fn=>queue.push(fn);
 function timed(name,seconds,step,end){
  act={name,start:time,seconds,step,end};step(0)
 }
 const wait=seconds=>add(()=>timed('listen',seconds,()=>{}));
 function seq(k,a,b,s){
  add(()=>{
   if(a===b){sample(k,b);return}
   timed(k,s,t=>sample(k,half(lerp(a,b,t))));
   act.join=k!=='sniff'||s<1
  })
 }
 function arc(d,outward){
  const key=d===1?'arcR':'arcL',last=links?strips[key].length-1:0;
  if(links){media.warm(strips[key]);seq(key,outward?0:last,outward?last:0,last*.045)}
  else seq('pivot',outward?13:4,outward?4:13,.49);
  add(()=>sample(outward?'walk':links?'poise':'come',outward&&links&&d===1?7:0))
 }
 // A quarter-facing cat only needs the last part of a profile turn.
 // Use the matching shoulder position on each of the two front turns.
 function quarter(d,out){
  const key=d===1?'arcR':'arcL',join=d===1?10:2;
  if(links)media.warm(strips[key]);
  if(links&&out)seq(key,0,join,join*.047);
  const end=links?12:13;
  seq('pivot',out?end:8,out?8:end,.268);
  if(links&&!out)seq(key,join,0,join*.047);
  add(()=>sample(out?'listen':links?'poise':'come',out?8:0))
 }
 // Reach the nearest common pose before changing direction. The two
 // separate front-to-profile turns share the exact same neutral frame.
 function orient(target,d=cat.side){
  let s=cat.stance,i=cat.idx,k=cat.frame;
  const change=cat.side!==d;
  // A queued command may take over right at the end of one sub-turn.
  if(s==='arc'){
   if(!i)s='front';
   else if(i===strips[k].length-1)s='side';
   else{s='angle';i=8}
  }
  if(s==='pivot'){s=i===4?'side':'angle';i=8}
  if(k==='sweep'&&!i)s='side';
  if(s==='angledSit'){
   if(k==='watch'){
    const end=i<8?0:15;
    if(i!==end)seq('watch',i,end,Math.abs(i-end)*.059);
    i=14
   }
   seq('sitAngle',Math.min(i,9),0,.69);s='angle';i=11
  }
  if(s==='angle'){
   if(target==='angle'&&!change)return;
   if(k==='listen'&&(i<3||i>13))seq('listen',i,i<3?5:11,.28);
   if(target==='front'||change){
    quarter(cat.side,false);
    if(target==='front')return;
    s='front'
   }else{seq('sweep',10,0,.58);s='side'}
  }else if(s==='rear'){
   if(target==='over'&&!change)return;
   const end=i<8?0:15;
   if(i!==end)seq('over',i,end,Math.abs(i-end)*.057);
   s='turn';i=2
  }
  if(s==='back'||s==='turn'||s==='away'){
   const a=s==='back'?13:s==='turn'?i:3,b=target==='over'&&!change?2:0;
   if(a!==b)seq('turn',a,b,Math.abs(a-b)*.063);
   if(b===2)return;
   s='side'
  }
  if(s==='front'){
   if(k==='landSeat')seq(k,i,0,.59);
   else if(k==='poise'&&i)seq(k,i,0,i*.064);
   if(target==='front'){add(()=>sample(links?'poise':'come'));return}
  }else{
   if(k==='sniff'&&i>1&&i<14)seq(k,i,i<8?0:15,Math.min(i,15-i)*.054);
   if(target==='front'||change)arc(cat.side,false);
   if(target==='front')return
  }
  if(s==='front'||change){
   add(()=>{cat.side=d});
   if(target==='angle'){quarter(d,true);return}
   arc(d,true)
  }
  if(target==='angle')seq('sweep',0,10,.58);
  else if(target==='over')seq('turn',0,2,.16)
 }
 const side=d=>orient('side',d),face=()=>orient('front');
 const idleRate={listen:6.7,watch:6,over:6.6,gaze:6.5,sniff:5.6,poise:4.2};
 let idleKey='',idleSince=0,idleIndex=0;
 function idle(){
  const k=cat.frame,rate=idleRate[k];
  if(!rate)return;
  if(idleKey!==k){idleKey=k;idleSince=time;idleIndex=cat.idx}
  const i=idleIndex+(time-idleSince)*rate;
  if(k==='poise')sample(k,half(5-Math.abs(i%10-5)));
  else cycle(k,i,16)
 }
 function linger(k,duration,initial=0){
  add(()=>{
   const start=cat.frame===k?cat.idx:initial;
   timed(k,duration,t=>cycle(k,start+t*duration*idleRate[k],16))
  })
 }
 function angle(d=cat.side,seated=false,duration=rand(3.6,6.5)){
  if(seated&&cat.frame==='watch'&&cat.side===d){linger('watch',duration);return}
  orient('angle',d);
  if(seated){
   add(()=>{const i=cat.frame==='listen'?cat.idx:5;seq('listen',i,11,Math.max(.12,Math.abs(11-i)*.075));
    seq('sitAngle',0,14,1.16);linger('watch',duration)})
  }else linger('listen',duration,5)
 }
 function peek(d=cat.side,duration=rand(2.6,4.4)){
  orient('over',d);linger('over',duration)
 }
 function diagonal(x,y,d){
  const dist=Math.hypot(x-cat.x,(y-cat.y)*1.2),unit=(size()+sizeAt(y))*.5;
  if(dist<12){angle(d);return}
  orient('angle',d);
  const n=Math.max(1,Math.round(dist/(unit*.46)));
  add(()=>{
   const x0=cat.x,y0=cat.y;
   timed('diagonal',clip(dist/(unit*.59),.63*n,.94*n),t=>{
    const u=lerp(t,smooth(t),.21);
    cat.x=lerp(x0,x,u);cat.y=cat.floor=Math.max(floorAt(cat.x),lerp(y0,y,u));
    cycle('diagonal',Math.min(u*16*n,n*16-1),16)
   },()=>sample('listen',10))
  })
 }
 function stepToward(d){
  down(null,()=>{
   const [lo,hi]=bounds(.36*size());
   if(!d)d=cat.x-lo<.55*size()?1:hi-cat.x<.55*size()?-1:cat.side;
   const x=clip(cat.x+d*.53*size(),lo,hi);
   const y=Math.max(cat.y,Math.min(front(),cat.y+size()*.29));
   if((x-cat.x)*d<12){angle(d);return}
   diagonal(x,y,d);linger('listen',rand(2.6,4.2),10)
  })
 }
 // Time and displacement of the planted paws in the 24-exposure walk.
 const ticks=[0,2,5,7,8,10,12,14,18,21,24],stride=[0,8,24,37,49,69,85,105,130,143,150];
 function phase(t){
  const q=24*t;
  let i=0;while(i<9&&ticks[i+1]<=q)i++;
  return lerp(stride[i],stride[i+1],(q-ticks[i])/(ticks[i+1]-ticks[i]))/150
 }
 function travel(x,y,mode='walk'){
  const dx=x-cat.x,dy=y-cat.y,d=Math.sign(dx)||cat.side;
  if(mode==='walk'&&dy>23&&Math.abs(dx)>21&&dy>Math.abs(dx)*.31&&dy<Math.abs(dx)*1.38){
   diagonal(x,y,d);return
  }
  // A side gallop needs horizontal runway. For a target directly in
  // front, first flank it, then turn back toward the toy.
  if(mode!=='bend'&&Math.abs(dy)>22&&Math.abs(dx)<Math.abs(dy)*1.16){
   const [lo,hi]=bounds(size()*.38);
   const direction=cat.x-lo>hi-cat.x?-1:1;
   const turnX=clip(cat.x+direction*Math.max(size()*.6,Math.abs(dy)*1.22),lo,hi);
   if(Math.abs(turnX-cat.x)>35&&Math.abs(turnX-x)>29){
    travel(turnX,Math.max(floorAt(turnX),lerp(cat.y,y,.48)),'bend');
    // Finish both legs before a queued meal, jump or litter visit starts.
    add(()=>{
     const after=queue.splice(0);
     travel(x,y,'bend');queue.push(...after)
    });return
   }
  }
  const dist=Math.hypot(dx,dy*1.05);
  if(dist<5)return;
  const unit=(size()+sizeAt(y))*.5,run=mode==='run'&&Math.abs(dx)>.78*unit;
  const away=dy<-18&&(mode==='away'||-dy>.39*Math.abs(dx));
  side(d);
  if(away)seq('turn',0,3,.24);
  const n=Math.max(1,Math.round(dist/(unit*(run?1.27:away?.48:.54))));
  const secs=run?clip(dist/(unit*2.99),n*.40,n*.51):clip(dist/(unit*.64),n*.58,n*.96);
  add(()=>{
   const x0=cat.x,y0=cat.y;
   timed(run?'run':away?'away':'walk',secs,t=>{
    // Short acceleration ramps at either end preserve stride synchronisation.
    const r=Math.min(.16,.17/n),ease=(t<r?.5*t*t/r:t>1-r?1-r-.5*(1-t)**2/r:t-r*.5)/(1-r);
    const q=clip(ease)*n,i=Math.min(Math.floor(q),n-1),f=q-i,step=phase(f);
    const gallop=f<.15?f*.65:f>.89?1-(1-f)*.66:.0975+(f-.15)*(.8299/.74);
    const u=(i+(run?gallop:away?f:lerp(step,f,.29)))/n;
    cat.x=lerp(x0,x,u);cat.y=cat.floor=Math.max(floorAt(cat.x),lerp(y0,y,u));
    if(run)sample('run',(8+Math.floor(f*24))%24);
    else if(away)cycle('away',f*16,16);
    else sample('walk',Math.min(23,Math.floor(f*24)))
   },()=>{cat.x=x;cat.y=cat.floor=Math.max(y,floorAt(x));sample(away?'turn':'walk',away?3:0)})
  })
 }
 const inShot=x=>Math.abs(x-wx(l.w/2))<l.w/sx()*.31;
 const nearest=()=>bedroom()?'bed':cat.x<601?'sill':cat.x<1210?'sofa':'table';
 // Keep the cushion beside her and the foot of the quilt free for Mumu.
 function perchX(place,x){
  if(place==='bed'&&owner?.asleep)return clip(x,2660,2698);
  if(owner&&place==='sofa')return clip(x,940,1005);
  return x
 }
 function leap(place,x,style='',landing){
  x=perchX(place,x);
  const target=place==='lap'?lap:scene[place],d=Math.sign(x-cat.x)||cat.side;
  side(d);
  add(()=>{
   const x0=cat.x,f0=cat.floor,y0=cat.y,f1=target?.floor??landing??Math.max(466,floorAt(x)),y1=target?.y??f1;
   const origin=cat.on;
   const plan=window.MumuHop.create({origin,place,x0,x,y0,y1,f0,f1,style});
   let landed=false;
   const feature=style==='pounce'?'pounce':origin&&place&&origin!==place?'cross':'';
   flight={origin,dest:place,progress:0,kind:plan.kind,feature};
   timed('jump',plan.seconds,t=>{
    const frame=plan.at(t);
    flight.progress=frame.progress;
    cat.x=frame.x;cat.y=frame.y;cat.floor=frame.floor;cat.lift=frame.lift;
    sample(frame.sheet,frame.index);
    if(!landed&&frame.landed){
     landed=true;cat.on=place;
     if(place)note(place==='lap'?'sofa':place);
     if(origin&&place&&origin!==place)note('cross');
     if(style==='pounce')note('pounce');
     fx(place==='lap'?'sofa':place||'floor',plan.volume*(place==='lap'?.58:1),'land')
    }
   },()=>{flight=null;Object.assign(cat,{on:place,x,y:y1,floor:f1,lift:0});sample(place==='lap'?'lapcat':'walk')})
  })
 }
 function down(towards,after,style=''){
  if(!cat.on){after();return}
  let d=towards?Math.sign(towards-cat.x)||cat.side:cat.side;
  if(cat.on==='sill')d=1;
  const dist=style==='long'?228:style==='soft'?82:127;
  const x=auto&&v.mode==='fixed'?roomX(cat.x+d*dist,.38*size()):clip(cat.x+d*dist,121,span-121);
  leap('',x,style,Math.max(floorAt(x)+7,style==='long'?491:style==='soft'?454:466));
  add(after)
 }
 function perch(k,style='',done){
  const dest=scene[k];
  const settle=done||(()=>k==='bed'||k==='sill'?angle(cat.side,true,rand(6.4,10.2)):look(3.8));
  if(cat.on===k){settle();return}
  // A direct hop clears the table edge; there is no intermediate floor landing.
  if((cat.on==='sofa'&&k==='table')||(cat.on==='table'&&k==='sofa')){
   const x=k==='table'?1343:1141;
   leap(k,x,'long');add(settle);nextCross=time+58;return
  }
  down(dest.x,()=>{
   const dir=k==='sill'?-1:cat.x<dest.x?1:-1;
   const land=perchX(k,dest.x-dir*(k==='sill'?0:24));
   const distance=(land-cat.x)*dir;
   // Use a short spring from nearby or a longer running approach. When
   // the cat is already at the edge, let it jump without backing up.
   const gap=style==='soft'?91:k==='bed'?149:k==='table'?116:141;
   const edge=distance>55&&distance<gap+38?cat.x:land-dir*gap;
   if(Math.abs(edge-cat.x)>6||Math.abs(cat.y-453)>51){
    travel(edge,Math.max(450,floorAt(edge)),Math.abs(cat.x-edge)>300?'run':'walk')
   }
   add(()=>{leap(k,land,style);add(settle)})
  })
 }
 function crossFurniture(to){
  const from=to==='table'?'sofa':'table';
  if(cat.on===from){perch(to);return}
  perch(from,'',()=>{wait(.65);add(()=>perch(to))})
 }
 function jumpDown(style){
  const jump=()=>down(null,()=>{if(style==='soft')sniff();else look(3.8)},style);
  if(cat.on)jump();
  else perch(nearest(),'',()=>{wait(.74);add(jump)})
 }
 function pounce(){
  down(null,()=>{
   const d=cat.x<355?1:cat.x>span-355?-1:cat.side;
   const x=clip(cat.x+d*rand(154,210),121,span-121);
   const landing=clip(cat.y+24,Math.max(460,floorAt(x)+7),front());
   leap('',x,'pounce',landing);
   add(()=>{seq('bat',0,15,.95);add(sniff)})
  })
 }
 // One path into a hiding place and a separate forward path out. The
 // actor remains on the same shot and the camera follows its real position.
 function hideIn(key){
  const den=dens[key];
  nextHide=time+72;
  down(den.x,()=>{
   const d=cat.x<=den.x?1:-1,entry=den.x-d*den.run;
   travel(entry,den.entry,Math.abs(cat.x-entry)>281?'run':'walk');
   add(()=>{
    side(d);
    add(()=>{
     const from={x:cat.x,y:cat.y};
     const s=shelter={key,den,phase:'enter',shade:0,stay:rand(12,20)};
     timed('crawlIn',2.05,t=>{
      const walk=smooth(clip((t-.10)/.70)),depth=smooth(clip((t-.21)/.62));
      cat.x=lerp(from.x,den.x,walk);
      cat.y=cat.floor=lerp(from.y,denDepth(den),depth);
      s.shade=smooth(clip((t-.28)/.54));
      const i=t<.20?half(t*20):t<.77?4+half((t-.20)*12):t<.88?11:11+half((t-.88)*34);
      sample('stalk',Math.min(15,i))
     },()=>{
      s.phase='hide';note(key);s.at=time;s.shade=1;sample('stalk',15);ready=time+s.stay;
      p.pose='sit';api.refresh()
     });
     act.join=true
    })
   })
  })
 }
 function leaveDen(){
  const s=shelter,{den}=s;
  const x0=cat.x,y0=cat.y,idx=cat.idx;
  s.phase='leave';queue=[];auto=false;
  timed('crawlOut',1.77,t=>{
   const u=smooth(clip((t-.12)/.73)),depth=smooth(clip((t-.12)/.66));
   cat.x=x0+cat.side*den.run*u;
   cat.y=cat.floor=lerp(y0,den.entry,depth);
   s.shade=1-smooth(clip((t-.15)/.57));
   // Turn the eyes back along the path, extend paws and rise after clearing the edge.
   const i=t<.16?half(lerp(idx,11,t/.16)):t<.26?10:t<.76?4+half((t-.26)*12):Math.max(0,4-half((t-.76)*17));
   sample('stalk',i)
  },()=>{
   shelter=null;sample('walk');ready=time+4.5;
   if(!pending){p.pose='sit';api.refresh();angle(cat.side,false,2.65)}
  });
  act.join=true
 }
 function clearDen(){
  if(!shelter)return;
  shelter=null;cat.floor=cat.y=Math.max(floorAt(cat.x)+4,cat.y);cat.on='';cat.lift=0;
  sample('walk');delete p.el.dataset.hide;callOut.hidden=true
 }
 // The tray has a fixed spot by the window in panorama coordinates.
 // Keep the can at the actual feeding location, separate from the tray.
 const tray={x:625,y:411,w:174,h:72};
 const breeze=window.MumuBreeze?.($('#bgPhoto'));
 const trayLight=window.makeTrayLight?.(art.tray);
 const lightCycle=window.MumuDaylight?.create({bg:$('#bgPhoto'),canvas,actor:p.el,pref,save:api.preferences,
  showClock:()=>peekAt('clock',11000)});
 const sky=lightCycle||{key:0,night:0,dusk:0};
 const owner=window.MumuOwner?.create({pref,view:$('#view'),notice:api.notice,save:api.preferences,
  find:()=>{sky.open?.(false);if(owner.meeting)endPeek();else peekAt('owner',17000)},
  invite:(kind='greetOwner')=>{
   sky.open?.(false);
   endPeek();
   if(p.drag||p.lift||meal||visit||armed||api.state().focusEnd||editing()||p.pose==='sleep'){
    api.notice('沐沐正在忙，等牠有空再一起玩吧。');return
   }
   api.pose(p,kind)
  }
 });
 if(owner)$('#ownerRow').hidden=false;
 let focus='tray';
 let visit=null,meal=null,scooping=null,peekUntil=0,peekMix=0,peekFrom=null,lifeClock=0;
 const backToCat=$('#backToCat');
 function endPeek(){
  peekUntil=0;
  if(backToCat)backToCat.hidden=true;
  document.body.classList.remove('wallView')
 }
 function peekAt(target,duration){
  if(editing())return;
  if(focus!==target){peekMix=0;focus=target}
  if(!peekMix)peekFrom={x:(l.left+l.w/2)/sx(),y:(l.top+l.h/2)/sy()};
  peekUntil=Date.now()+duration;
  document.body.classList.toggle('wallView',target==='clock'||target==='owner');
  if(backToCat)backToCat.hidden=false
 }
 function showTray(clean=false){
  peekAt('tray',clean?3300:9000);
  if(clean){
   scooping={start:Date.now()+(pref.motion?380:0),sound:false};
   if(!pref.motion)fx('scoop',1,'clean',tray)
  }
  previous=''
 }
 if(backToCat)backToCat.onclick=endPeek;
 const care=window.MumuCare?.({
  popup,close,notice:api.notice,visit:kind=>{endPeek();api.pose(p,kind)},
  locate:()=>showTray(),cleaned:()=>{showTray(true);note('clean')},changed:()=>{previous='';lastView=''}
 });
 function frameTray(t){
  const watching=peekUntil&&Date.now()<peekUntil;
  if(!watching&&peekUntil)endPeek();
  if(!peekMix&&!watching)return;
  peekMix=pref.motion?clip(peekMix+(watching?t:-t)/.54):+!!watching;
  if(!peekMix&&!watching)peekFrom=null
 }
 function releaseView(){
  endPeek();peekMix=0;peekFrom=null;
  if(scooping){scooping=null;previous='';lastView=''}
 }
 function endHabit(){
  if(visit){
   cat.lift=0;cat.y=cat.floor;
   if(inTray(cat.x,cat.y)){
    cat.x=tray.x+cat.side*126;
    cat.floor=cat.y=453
   }
  }
  if(visit||meal){visit=null;meal=null;previous='';lastView=''}
 }
 const inTray=(x,y)=>Math.abs(x-tray.x)<tray.w*.52&&y>=tray.y-tray.h+19&&y<=tray.y+27;
 function visitTray(kind){
  if(care?.get().full){api.notice('貓砂盆滿了，先清理一下吧。');return}
  const d=cat.x>tray.x?-1:1;
  const edge=tray.x-d*123;
  down(edge,()=>{
   travel(edge,450,Math.abs(cat.x-edge)>290?'run':'walk');
   add(()=>{
    side(d);
    add(()=>{
     visit={kind,inside:false};auto=false;
     const from=cat.x,y0=cat.y;
     // Enter, turn the hips into a squat, cover the spot and step out.
     // Release the next command only after the hind paws clear the rim.
     let dirt=false;
     const enter=.72,bend=.68,hold=kind==='poop'?3.1:2.15,rise=.64,scratch=1.16,exit=.74;
     const leave=enter+bend+hold+rise+scratch,total=leave+exit;
     const taps=[enter+.02,leave-scratch+.12,leave-.52,leave+.57];
     let q=0;
     timed('toilet',total,t=>{
      const e=t*total;
      if(e<enter||e>=leave){
       const entering=e<enter,u=clip(entering?e/enter:(e-leave)/exit);
       const h=smooth(clip((u-.19)/.6));
       cat.x=lerp(entering?from:tray.x,entering?tray.x:tray.x+d*126,h);
       cat.y=cat.floor=lerp(entering?y0:tray.y,entering?tray.y:453,h);
       cat.lift=4*h*(1-h)*36;cat.y-=cat.lift;
       visit.inside=entering?h>.46:h<.52;
       sample('jump',Math.min(15,half(u*16)))
      }else{
       cat.x=tray.x;cat.y=cat.floor=tray.y;cat.lift=0;visit.inside=true;
       const a=e-enter;
       if(a<bend)sample('squat',half(a/bend*7));
       else if(a<bend+hold){
        sample('squat',7+half(8*Math.sin((a-bend)/hold*Math.PI)));
        if(!dirt&&a>bend+hold*.6){
         dirt=true;
         if(care?.used(kind))api.notice(kind==='poop'?'砂盆裡多了一份便便。':'砂盆裡多了一個尿塊。',1850)
        }
       }else if(a<bend+hold+rise)sample('squat',half(7*(1-(a-bend-hold)/rise)));
       else sample('bat',Math.min(15,half((e-leave+scratch)*16/scratch)))
      }
      if(q<taps.length&&e>=taps[q]){
       if(q===3)fx('floor',.62,'land');
       else fx('dig',q?.94:.61,'dig');
       q++
      }
     },()=>{
      cat.lift=0;visit=null;sample('walk');p.pose='sit';api.refresh();
      if(!pending)angle(cat.side,false,2)
     });
     act.join=true
    })
   })
  })
 }
 function tableForOne(){
  if(Math.abs(tray.x-cat.x)<224)return tray.x+(cat.x<tray.x?-250:250);
  return clip(cat.x,170,span-170)
 }
 function positionCan(){
  const n=size(),d=cat.side;
  Object.assign(meal,{x:cat.x+d*n*.346,y:cat.y+n*.077,w:n*.208,h:n*.131})
 }
 function setCan(){
  meal={level:1,opacity:1};positionCan();
  fx('tin',.84,'place',meal)
 }
 function dinner(){
  fx('open',1,'open');
  down(null,()=>{
   const x=tableForOne(),y=clip(cat.y,463,501);
   if(Math.abs(x-cat.x)>12||Math.abs(y-cat.y)>25)travel(x,y,Math.abs(x-cat.x)>190?'run':'walk');
   add(()=>{
    const d=cat.x<205?1:cat.x>span-205?-1:cat.side;
    side(d);
    add(()=>{
     setCan();let bites=0;
     const start=.37,lower=.61,lick=4.65,raise=.67,total=start+lower+lick+raise+1.48;
     timed('dinner',total,t=>{
      const u=t*total-start;
      if(u<0)sample('meal',0);
      else if(u<lower)sample('meal',half(5*u/lower));
      else if(u<lower+lick){
       const z=(u-lower)/lick;
       cycle('meal',z*44,11,5);
       if(z*8>=bites&&bites<8){
        if(!bites){api.ate?.();note('feed');care?.fed()}
        bites++;fx('lick',rand(.89,1.12),'bite',meal)
       }
       meal.level=1-smooth(z)
      }else{
       meal.level=0;
       const v=u-lower-lick;
       if(v<raise)sample('meal',half(5*(1-v/raise)));
       else sample('meal',0);
       meal.opacity=1-smooth(clip((v-raise-.91)/.57))
      }
     },()=>{
      meal=null;p.pose='sit';api.refresh();sample('meal',0);
      if(!pending)angle(cat.side,false,2.2)
     })
    })
   })
  })
 }
 // Keep the same position and clock throughout the crossing. Slow down
 // for the last stride, then let the normal idle planner take over.
 function goRoom(name){
  const target=rooms[name];
  guiding=name;nextVisit=time+70;trackingToy=false;
  down(target,()=>{
   const dx=target-cat.x,far=Math.abs(dx)>315;
   if(far)travel(target-Math.sign(dx)*93,479,'run');
   add(()=>{
    travel(target,479);
    add(()=>{guiding='';angle(cat.side,true,rand(4.5,7.2))})
   })
  })
 }
 function byWindow(){
  const right=bedroom(),at=right?3596:773;
  down(at,()=>{
   travel(at,465,Math.abs(cat.x-at)>235?'run':'walk');
   add(()=>angle(right?1:-1,true,6.1))
  })
 }
 function sniff(){side(cat.side);seq('sniff',0,15,1.84)}
 function look(duration){
  if(cat.stance==='turn'||cat.stance==='away'||Math.random()<.23)peek(cat.side,duration);
  else angle(cat.side,!!cat.on||Math.random()<.38,duration)
 }
 function move(way,run=false,away=false){
  down(null,()=>{
   const [lo,hi]=bounds(),d=way||((cat.x<440?1:cat.x>span-442?-1:Math.random()<.62?cat.side:-cat.side));
   let distance=run?rand(320,585):away?rand(104,178):rand(134,265);
   if(way)distance=run?420:185;
   let x=clip(cat.x+d*distance,lo,hi);
   if(Math.abs(x-cat.x)<.45*size())x=clip(cat.x-d*distance,lo,hi);
   const y=away?Math.max(floorAt(x),cat.y-56):clip(cat.y+rand(-45,28),Math.max(425,floorAt(x)),505);
   travel(x,y,away?'away':run?'run':'walk');
   add(()=>{if(away||Math.random()<.76)look(rand(3.4,6.2));else sniff()})
  })
 }
 function approach(rub){
  window.DuckFilm?.warm(2,rub);
  down(wx(l.w/2),()=>{
   // In the wide shot take a few ordinary steps toward the lens axis first.
   const center=clip(wx(l.w/2),121,span-121);
   if(Math.abs(center-cat.x)>.44*size())travel(center,cat.y);
   add(()=>{
    face();add(()=>{
     const y0=cat.y,y1=Math.max(y0,front()),dist=y1-y0,cycles=Math.max(1,Math.round(dist/49));
     const x0=cat.x,x1=x0+clip(center-x0,-18,18)*clip(dist/36);
     if(dist>7)timed('come',cycles*.87,t=>{
      const u=lerp(t,smooth(t),.33);
      cat.x=lerp(x0,x1,u);cat.y=cat.floor=lerp(y0,y1,u);
      // Use the standing frame only at the ends, never between strides.
      const step=u*12*cycles;
      if(links&&(step<1||step>=12*cycles-1))cycle('advance',step,12);
      else cycle('come',step,12)
     })
    });
    add(()=>{if(rub)api.caress();movie(rub?'nuzzle':'stand')})
   })
  })
 }
 function movie(name){
  const index=name==='nuzzle'?2:Math.max(0,poses.indexOf(name))+1;
  const floorReturn=name!=='sleep'&&(pref.roam||p.cue?.brief||name==='nuzzle');
  manual={name,index,start:time,request:{index,stage:L.stage,heading:cat.side,depth:0,drift:0,brief:false,
   fromStand:true,floorReturn,standingRub:name==='nuzzle'}};
  act={name:'movie'};p.pose=name;api.refresh()
 }
 function film(now,held){
  const m=manual;
  if(!held&&!pending&&!m.leaving&&m.name==='nuzzle'&&m.first&&p.cue?.comfort?.roll){
   // Redirect the next cut while the rub is still playing. The shared
   // film clock then follows stand → sit → lie → belly → lie → sit → stand.
   m.index=poses.indexOf('belly')+1;
   m.name='belly';m.petRoll=true;m.first=null;
   m.request={...m.request,index:m.index,standingRub:false,floorReturn:true}
  }
  const s=window.DuckFilm.frame(p.ctx,m.request,false,held,now);
  if(s?.painted&&!s.failed){
   sample('movie',s.serial);L.phase=s.current.video.currentTime/s.current.video.duration||0;
   if(m.clip!==s.clip.name){
    m.clip=s.clip.name;api.clipSound?.(m.clip);
    if(m.petRoll&&m.clip==='m10'&&!m.leaving){
     p.pose='belly';api.caress('belly')
    }
   }
   // Catalogue the expressive part of the movie, past its neutral joining frame.
   if(!m.leaving&&s.idle&&s.clip.to===m.index&&m.noted!==m.name){
    const rub=m.name==='nuzzle'&&s.clip.rub;
    if(rub&&(p.cue?.comfort?.roll||L.phase>=.27)||m.name==='sleep'||L.phase>=.38){
     if(rub)note('pet');
     else if(['sleep','stretch','belly','yawn','wash','knead'].includes(m.name))note(m.name);
     m.noted=m.name
    }
   }
   m.visible=s.top;
   if(!m.first&&s.idle&&s.clip.to===m.index&&(!m.request.standingRub||s.clip.rub))m.first=s.current;
   m.lastSlot=s.current;
   const returning=m.first&&s.current!==m.first&&m.request.floorReturn;
   const leaving=m.leaving&&(m.exitSlot!==s.current||s.current.video.currentTime<.042);
   if(!held&&s.clip.name==='m02'&&(leaving||returning))m.end=true;
   if(!m.leaving&&m.first&&!m.request.floorReturn&&pref.roam&&m.name!=='sleep'){
    leaveFilm(m)
   }
  }
  if((!s?.painted||s.failed)&&time-m.start>1.3){sample('movie',-m.index);m.poster=true;if(m.noted!==m.name){note(m.name==='nuzzle'?'pet':m.name);m.noted=m.name}}
  if(!held&&(m.end||time-m.start>11&&m.request.floorReturn||m.leaving&&time-m.leaveAt>5.5)){
   clearMovie();act=null;ready=time+.64;
   if(pending){flush();return}
   if(p.cue?.comfort)p.cue.comfort.done=true;
   p.pose='sit';api.refresh()
  }
 }
 function leaveFilm(m){
  m.exitSlot=m.lastSlot;
  m.request={...m.request,index:2,standingRub:false,leave:true,floorReturn:false};
  m.leaving=true;m.leaveAt=time
 }
 function flush(){
  const task=pending;pending=null;task?.()
 }
 // Surface height and cat scale both depend on depth. Solve for the seated
 // paws with the crown directly under the fingertips, including the lens cap.
 function petSpot(){
  let y=505;
  for(let i=0;i<16;i++){
   const n=sizeAt(y);
   y=Math.max(floorAt(960),378+.783*n-Math.max(0,90-n)*.037-Math.max(0,n-180)*.012)
  }
  const n=sizeAt(y);
  return {x:991-.18*n+Math.max(0,110-n)*.15-Math.max(0,67-n)*.09,y}
 }
 function greeting(){
  if(!owner?.begin())return false;
  const {x,y}=petSpot();
  p.pose='sit';
  down(x,()=>{
   travel(x,y,Math.abs(cat.x-x)>265?'run':'walk');
   add(()=>{
    orient('angle',1);
    add(()=>{
     const i=cat.frame==='listen'?cat.idx:5;
     seq('listen',i,11,Math.max(.12,Math.abs(11-i)*.075));
     seq('sitAngle',0,14,1.12);
     add(function cuddle(){
      if(!owner.meeting)return;
      if(!owner.kneeling){wait(.12);add(cuddle);return}
      let purred=false;
      timed('greetOwner',owner.duration,t=>{
       const response=owner.stroke(t);
       sample('watch',response<0?-response:3);
       if(owner.hand>=15&&!purred){purred=true;api.clipSound?.('m15')}
      },()=>{owner.finish();ready=time+2.8})
     })
    })
   })
  });
  return true
 }
 // Let the existing navigation and jump director bring both actors together.
 // Only after the cat reaches the reader do we reserve their paired poses.
 function snuggleUp(kind){
  if(!owner?.begin(kind))return false;
  snuggle={kind,phase:'reach',sleeping:false,after:null};
  p.pose='sit';api.refresh();
  const rub=kind!=='lapOwner';
  const near=()=>rub?1098-sizeAt(408)*.57:980;
  down(near(),()=>{
   const x=near();
   // Approach the near shin from the left even when arriving from the bedroom.
   if(cat.x>x+8)travel(x-67,431,cat.x-x>240?'run':'walk');
   add(()=>{
    travel(x,413);
    add(()=>{
     side(1);
     add(function together(){
      if(!owner.atSofa){wait(.1);add(together);return}
      if(rub)rubShin();else closeBook()
     })
    })
   })
  });
  return true
 }
 function rubShin(){
  snuggle.phase='rub';let purred=false;
  const start=cat.x,ground=cat.y;
  owner.lap(null,'蹭蹭撒嬌');
  timed('rubleg',5.05,t=>{
   const s=t*5.05,i=affection.rub(s),near=smooth(clip(s/.54)),off=smooth(clip((s-4.34)/.67));
   cat.floor=cat.y=lerp(ground,391,near*(1-off));
   // Move only on the last planted step. The head and spine then do the work.
   cat.x=lerp(start,1097-.306*size(),near)-off*size()*.055;
   sample('rubleg',i);
   if(i>=6&&!purred){purred=true;note('pet');api.clipSound?.('m15')}
  },()=>{
   if(snuggle.kind==='rubOwner'){finishSnuggle();angle(1);return}
   closeBook()
  })
 }
 function closeBook(){
  snuggle.phase='book';
  owner.lap(0,'闔上書本');
  timed('book',1.88,t=>{
   const i=Math.round(15*smooth(t));
   owner.lap(i===13?12:i);
   if(cat.frame==='rubleg')sample('rubleg',half(19-3*smooth(t)))
  },()=>{
   owner.lap(16,'跳上膝蓋');
   snuggle.phase='jump';
   leap('lap',lap.x,'soft');
   add(settleLap)
  })
 }
 function settleLap(){
  snuggle.phase='settle';owner.lap(16,'輕輕摸摸');
  let purred=false;
  timed('nest',11.8,t=>{
   const [body,arm]=affection.settle(t*11.8);
   sample('lapcat',body);owner.lap(arm);
   if(t>.19&&!purred){purred=true;note('pet');api.clipSound?.('m15')}
  },()=>{
   snuggle.phase='nap';snuggle.sleeping=true;
   owner.lap(20,'在腿上睡著了');
   p.pose='sleep';api.refresh();note('sleep');
   const length=rand(38,68);
   timed('nap',length,t=>{
    const [body,arm]=affection.nap(t*length);
    sample('lapcat',body);owner.lap(arm)
   },()=>leaveLap())
  })
 }
 function wakeLap(){
  if(!snuggle?.sleeping)return;
  snuggle.sleeping=false;
  if(p.pose==='sleep'&&p.cue?.name!=='sleep'){p.pose='sit';api.refresh()}
 }
 function leaveLap(after){
  if(after)snuggle.after=after;
  if(snuggle.phase==='leaving')return;
  wakeLap();snuggle.phase='leaving';queue=[];pending=null;
  const start=Math.min(15,cat.idx),palm=owner.lapArm;
  owner.lap(null,'準備起身');
  timed('wake',after?.72:1.83,t=>{
   const body=half(lerp(start,2,smooth(t)));
   sample('lapcat',body);
   // Clear the ears before the cat pushes up onto both front paws.
   const hand=Math.round(lerp(palm,16,smooth(clip(t*2.65))));
   owner.lap(t<.38?(hand===17?15:hand):body>6?15:16)
  },()=>{
   // The landing mat to the right of the reader is clear of the coffee table.
   leap('',1230,'soft',473);
   add(()=>{const then=snuggle.after;finishSnuggle(true);ready=time+3;then?.()})
  })
 }
 function finishSnuggle(reopen=false){
  if(!snuggle)return;
  if(cat.frame==='rubleg'&&cat.y<floorAt(cat.x)){
   cat.floor=cat.y=floorAt(cat.x);sample('walk')
  }
  wakeLap();snuggle=null;
  if(reopen&&owner.meeting)owner.resumeBook();
  else owner.finish()
 }
 function resetSnuggle(){
  if(!snuggle)return;
  if(flight){act?.end?.();flight=null}
  if(cat.on==='lap'){
   Object.assign(cat,{x:996,on:'sofa',floor:scene.sofa.floor,y:scene.sofa.y,lift:0});
   sample('walk')
  }else if(cat.frame==='rubleg'){cat.floor=cat.y=411;sample('walk')}
  finishSnuggle();act=null;pending=null;queue=[];auto=false
 }
 function plan(){
  trackingToy=false;
  const kind=care?.due();
  if(kind){visitTray(kind);return}
  if(owner?.ready&&!bedroom()&&!guiding&&!meal&&!visit&&!p.drag&&
     (v.mode!=='fixed'||inShot(1097))&&(!toy||toy.done)){
   const kind=visits===0?'both':pick(['rubOwner','lapOwner','both','greetOwner']);
   if((kind!=='greetOwner'&&owner.canCuddle&&snuggleUp(kind))||greeting()){visits++;return}
  }
  if(cat.on){
   if((cat.on==='sofa'||cat.on==='table')&&time>=nextCross&&v.mode!=='fixed'&&Math.random()<.38){
    nextCross=time+58;perch(cat.on==='sofa'?'table':'sofa');return
   }
   down(null,()=>sniff(),Math.random()<.33?'long':'soft');return
  }
  if(!agenda.length){
   agenda=['walk','run','sofa','table','play','away','step','watch','seat','walk','peek','step','visit','hide','bound'];
   for(let i=agenda.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[agenda[j],agenda[i]]=[agenda[i],agenda[j]]}
  }
  let next=firstTrip?'step':agenda.pop();firstTrip=false;
  if(next==='hide'){
   const key=bedroom()?'underBed':'underTable';
   if(time>nextHide&&(v.mode!=='fixed'||inShot(dens[key].x))){hideIn(key);return}
   next='peek'
  }
  if(next==='bound'){
   const k=nearest();
   if(Math.abs(scene[k].x-cat.x)<550&&(v.mode!=='fixed'||inShot(scene[k].x))){perch(k,'soft');return}
   next='step'
  }
  if(next==='visit'){
   if(v.mode!=='fixed'&&time>=nextVisit){goRoom(bedroom()?'lounge':'bedroom');return}
   next='watch'
  }
  if(bedroom()){
   if(next==='sofa')next='bed';
   if(next==='table')next='window'
  }
  if(scene[next]&&v.mode==='fixed'&&Math.abs(scene[next].x-wx(l.w/2))>l.w/sx()*.29)next='watch';
  if(scene[next])perch(next);
  else if(next==='play')solo();
  else if(next==='window'&&v.mode!=='fixed')byWindow();
  else if(next==='watch')angle();
  else if(next==='seat')angle(cat.side,true);
  else if(next==='peek')peek();
  else if(next==='step')stepToward(0);
  else move(0,next==='run',next==='away')
 }
 let firstTrip=true;
 function command(name,way){
  if(snuggle){
   if(!pref.motion||!owner.meeting)resetSnuggle();
   else if(snuggle.phase==='leaving'){snuggle.after=()=>command(name,way);return}
   else if(act?.name==='jump'||act?.join){pending=()=>command(name,way);return}
   else if(cat.on==='lap'){leaveLap(()=>command(name,way));return}
   else finishSnuggle(owner.lapArm>=0)
  }
  if(name!=='greetOwner'&&owner?.meeting)owner.finish();
  if(peekMix||peekUntil)endPeek();
  if(shelter){
   if(!pref.motion){clearDen();act=null;queue=[];pending=null}
   else{
    // Complete the low crawl in either direction before a new task can
    // stand the cat up. During that crossing the last request wins.
    if(shelter.phase==='enter'){pending=()=>command(name,way);return}
    pending=name==='comeOut'||name===shelter.key?null:()=>command(name,way);
    if(shelter.phase==='hide')leaveDen();
    return
   }
  }
  if(visit&&pref.motion&&act?.name==='toilet'){
   // Litter use is interruptible before entry. Once inside, step out
   // safely before handing control back to the movement planner.
   pending=()=>command(name,way);return
  }
  if(meal&&pref.motion&&act?.name==='dinner'&&cat.frame==='meal'&&cat.idx>0){
   pending=()=>command(name,way);
   if(!meal.raising){
    meal.raising=true;const i=cat.idx;
    timed('dinner',.46,t=>{sample('meal',half((1-t)*Math.min(i,5)));meal.opacity=1-t})
   }
   return
  }
  if(pref.motion&&(act?.join||act?.name==='jump')){
   pending=()=>command(name,way);return
  }
  if(act?.name==='jump')act.end();
  if(manual&&pref.motion){
   if(poses.includes(name)&&!['walk','approach','retreat'].includes(name)){
    // Keep the running clock and current picture. DuckFilm can route
    // directly through the current sit / loaf / stand node.
    pending=null;queue=[];auto=false;arm('');movie(name);return
   }
   if(!manual.leaving)leaveFilm(manual);
   pending=()=>command(name,way);return
  }
  guiding='';trackingToy=name==='chase'||name==='solo';
  endHabit();act=null;queue=[];auto=false;clearMovie();pending=null;ready=time+2;
  if(!['chase','solo'].includes(name))arm('');
  if(name!=='sleep'&&p.el.classList.contains('sleep')){p.pose='sit';api.refresh()}
  if(name==='dinner')p.pose='dinner';
  if(!pref.motion){
   if(toy&&!toy.done){toy.x=toy.tx;toy.y=toy.ty;toy.done=true;toy.z=0}
   if(dens[name]){
    const den=dens[name],y=denDepth(den);
    Object.assign(cat,{x:den.x,y,floor:y,lift:0,on:'',side:cat.x<=den.x?1:-1});
    shelter={key:name,den,phase:'hide',shade:1,at:time,stay:rand(12,20)};
    sample('stalk',15);note(name);p.pose='sit';shot=null;
    l.x=clip(cat.x*sx()-l.w/2,0,l.mx)-l.ox;paintView()
   }else if(name==='bedroom'||name==='lounge'){
    Object.assign(cat,{x:rooms[name],side:name==='bedroom'?1:-1,on:'',y:479,floor:479,lift:0});
    sample('listen',5);p.pose='sit';shot=null;nextVisit=time+70;
    l.x=clip(cat.x*sx()-l.w/2,0,l.mx)-l.ox;paintView()
   }else if(name==='dinner'){
    cat.on='';cat.x=tableForOne();cat.floor=cat.y=clip(cat.floor,463,501);
    if(cat.x<205||cat.x>span-205)cat.side=cat.x<205?1:-1;
    setCan();sample('meal',7);api.ate?.();note('feed');care?.fed();fx('lick',1,'bite')
   }else if(name==='pee'||name==='poop'){
    sample('walk');
    if(care?.used(name)){showTray();fx('dig',.8,'dig',tray)}
   }else if(name==='sit'||!poses.includes(name))sample('walk');
   else{
    sample('movie',-Math.max(1,poses.indexOf(name)+1));
    if(name==='happy'&&p.cue.comfort)note('pet');
    if(['sleep','stretch','belly','yawn','wash','knead'].includes(name))note(name)
   }
   return
  }
  if(name==='rubOwner'||name==='lapOwner'){if(!snuggleUp(name)){p.pose='sit';angle(cat.side,true)}}
  else if(name==='greetOwner'){if(!greeting()){p.pose='sit';angle(cat.side,true)}}
  else if(dens[name])hideIn(name);
  else if(name==='comeOut')look(2.5);
  else if(name==='bound'){if(cat.on)down(null,()=>sniff());else perch(nearest())}
  else if(name==='softDown'||name==='farDown')jumpDown(name==='softDown'?'soft':'long');
  else if(name==='toTable'||name==='toSofa')crossFurniture(name==='toTable'?'table':'sofa');
  else if(name==='pounce')pounce();
  else if(name==='bedroom'||name==='lounge')goRoom(name);
  else if(name==='dinner')dinner();
  else if(name==='pee'||name==='poop')visitTray(name);
  else if(name==='window')byWindow();
  else if(name==='chase'){const target=toy;wait(.13);add(()=>chase(target))}
  else if(name==='solo')solo();
  else if(scene[name])perch(name);
  else if(name==='floor')down(null,()=>sniff());
  else if(name==='walk'||name==='run'||name==='retreat')move(way,name==='run',name==='retreat');
  else if(name==='approach'||name==='nuzzle')approach(name==='nuzzle');
  else if(name==='sit')angle(cat.side,true);
  else if(name==='left45'||name==='right45')angle(name==='left45'?-1:1);
  else if(name==='seatLeft'||name==='seatRight')angle(name==='seatLeft'?-1:1,true);
  else if(name==='peekLeft'||name==='peekRight')peek(name==='peekLeft'?-1:1);
  else if(name==='stepLeft'||name==='stepRight')stepToward(name==='stepLeft'?-1:1);
  else{window.DuckFilm?.warm(poses.indexOf(name)+1);face();add(()=>movie(name))}
 }
 function tick(dt,now,held){
  if(cue!==p.cue){cue=p.cue;command(cue.name,cue.way)}
  if(peekUntil&&!held){if(manual)film(now,true);return}
  if(manual){if(!held){time+=dt;stepToy()}film(now,held);return}
  if(shelter?.phase==='hide')cat.floor=cat.y=denDepth(shelter.den);
  if(held||!pref.motion)return;
  time+=dt;stepToy();
  if(shelter?.phase==='hide'){
   const age=time-shelter.at;
   if(pref.roam&&!api.state().focusEnd&&!armed&&(age>=shelter.stay||age>4&&care?.due()))leaveDen();
   else{
    // Pause between glances. No frame deformation, no continuous loop of head turns.
    const beat=age%6.8,idx=beat<2?15:beat<2.53?15-Math.min(3,half((beat-2)*7)):beat<4.55?12:Math.min(15,12+half((beat-4.55)*7));
    sample('stalk',idx);
    return
   }
  }
  if(snuggle&&auto&&(!pref.roam||api.state().focusEnd)){auto=false;command('sit')}
  if(auto&&(!pref.roam||api.state().focusEnd)&&!pending&&!act?.join&&act?.name!=='jump'){owner?.finish();queue=[];act=null;auto=false;guiding='';trackingToy=false;if(!idleRate[cat.frame])angle(cat.side,false,.45)}
  if(act){
   const a=act,u=clip((time-a.start)/a.seconds);a.step(u);
   if(u===1){act=null;a.end?.();flush()}
  }
  if(!shelter&&!act&&!queue.length&&pref.roam&&!api.state().focusEnd&&time>=ready&&!armed){
   auto=true;plan()
  }
  for(let n=0;!act&&queue.length&&n<24;n++){
   queue.shift()();
   if(!queue.length)ready=time+(act?.seconds||0)+({slow:10,active:1.3,natural:4.1}[pref.pace]||4)*rand(.78,1.24)
  }
  if(!act&&!queue.length)idle();else idleKey=''
 }
 // A throw targets a spot in the photographed carpet, even while the lens
 // moves. Every successive bounce loses energy. A paw strike is a new throw.
 function throwToy(key,x,y,toss,from,passes=2){
  const spec=toyTypes[key],start=from||{x:wx(l.w*.5),y:wy(l.h)+30,z:28};
  const target=roomX(x,22),yy=clip(y,Math.max(434,floorAt(target)+7),front()-5);
  const dist=Math.hypot(start.x-target,start.y-yy);
  toy={key,toss,x:start.x,y:start.y,z:start.z||0,start:{...start},tx:target,ty:yy,t0:time,
   duration:toss?clip(.39+dist*.00066,.44,.76):.37+spec.bounce*.32,
   height:toss?Math.min(165,86+dist*.17):14+spec.bounce*31,
   spin:Math.sign(target-start.x)*spec.spin*(toss?1:.55),angle:0,passes,hits:0}
 }
 function stepToy(){
  if(!toy||toy.done)return;
  const a=toy,b=toyTypes[a.key].bounce,t=(time-a.t0)/a.duration;
  const q=clip(t),skip=clip((t-1)/(.42+b)),u=lerp(q,.5-.5*Math.cos(q*Math.PI),.24)*(1-b*.23)+b*.23*(1-(1-skip)**2);
  a.x=lerp(a.start.x,a.tx,u);a.y=lerp(a.start.y,a.ty,u);
  a.angle=a.spin*2*Math.PI*u;
  if(t<1)a.z=lerp(a.start.z||0,0,q)+4*q*(1-q)*a.height;
  else{
   const phase=skip<.63?skip/.63:(skip-.63)/.37;
   a.z=4*phase*(1-phase)*a.height*b*b*(skip<.63?1:.29);
   // Contacts occur at the zeros of the same two arcs used for drawing.
   // A fabric toy loses far more energy than a ball with a rattle in it.
   const hit=skip>=1?2:skip>=.63?1:0;
   if(hit>=a.hits){
    const strength=clip(Math.sqrt(a.height/96),.55,1.13),loss=.12+.79*b;
    fx(a.key,strength*Math.pow(loss,hit),'impact',a,hit);a.hits=hit+1;
    if(hit===1&&(a.key==='ball'||a.key==='yarn'))fx(a.key,strength*.64,'roll',a)
   }
   if(skip>=1){a.done=true;a.z=0;a.x=a.tx;a.y=a.ty}
  }
 }
 function chase(a){
  if(!a||a!==toy)return;
  down(a.tx,()=>{
   if(a!==toy)return;
   const d=Math.sign(a.tx-cat.x)||cat.side,y=Math.max(floorAt(a.tx),a.ty+3),reach=.429*sizeAt(y);
   let dir=d,x=a.tx-dir*reach;
   const [lo,hi]=bounds(sizeAt(y)*.38);
   if(x<lo||x>hi){dir=-d;x=a.tx-dir*reach}
   x=clip(x,lo,hi);
   const dx=Math.abs(x-cat.x);
   if(a.passes===2&&dx>size()*.77&&dx<size()*1.68&&Math.abs(y-cat.y)<47&&
     Math.sign(x-cat.x)===dir&&Math.abs(floorAt((x+cat.x)/2)-cat.floor)<45){
    leap('',x,'pounce',Math.max(y,floorAt(x)))
   }else if(dx>8||Math.abs(y-cat.y)>8)travel(x,Math.max(y,floorAt(x)),'run');
   add(()=>{
    side(dir);
    add(()=>{
     if(!a.done)wait(Math.max(.04,a.duration*(1.42+toyTypes[a.key].bounce)-(time-a.t0)));
     let hit=false;
     add(()=>timed('bat',1.02,t=>{
      sample('bat',Math.min(15,half(t*16)));
      if(hit||a!==toy||t<.39)return;
      hit=true;fx(a.key,.88,'bat',a);
      if(a.passes===2){note(a.key);if(a.toss)tappedToy=a.key}
      const b=toyTypes[a.key],dist=b.roll*rand(.95,1.39),end=roomX(a.x+dir*dist,19);
      const goal=Math.abs(end-a.x)>18?end:roomX(a.x-dir*dist*.86,19);
      throwToy(a.key,goal,a.y+rand(-23,19),false,a,a.passes-1)
     },()=>{
      sample('walk');
      if(toy&&toy!==a&&toy.passes>0){wait(.24);add(()=>chase(toy))}
      else{wait(.51);add(sniff)}
     }))
    })
   })
  })
 }
 function solo(){
  trackingToy=true;
  const d=cat.x>span-630?-1:cat.x<600?1:cat.side;
  const x=roomX(cat.x+d*rand(137,265),24),y=Math.max(floorAt(x)+8,rand(457,499));
  if(!toy||!toy.done||Math.abs(toy.x-cat.x)>485){
   const fav=api.book?.favourite();
   const key=fav&&available(fav)&&Math.random()<.42?fav:pick(toyKeys());
   throwToy(key,x,y,false,{x:roomX(x+d*132,24),y:y-2,z:9},2)
  }else{toy.passes=2;toy.toss=false}
  const a=toy;add(()=>chase(a))
 }
 const callOut=$('#callOut');
 callOut.onclick=()=>{if(shelter&&!p.drag)api.pose(p,'comeOut')};
 const door=$('#roomDoor');
 function doorTarget(){
  return (guiding?guiding==='bedroom':bedroom())?'lounge':'bedroom'
 }
 function openDoor(){
  if(editing()||p.drag||p.lift||v.pinch)return;
  api.speak?.(p,'');api.pose(p,doorTarget())
 }
 function updateDoor(){
  const target=doorTarget();
  if(door.dataset.to===target)return;
  door.dataset.to=target;
  door.querySelector('span').textContent=target==='bedroom'?'主人的房間':'回客廳'
 }
 door.onclick=openDoor;
 const bar=$('#throwBar');
 function arm(k){
  armed=k;bar.hidden=!k;field.classList.toggle('aim',!!k);
  if(k){bar.querySelector('img').src=art[k].src;bar.querySelector('span').textContent='點地板或滑動，丟出'+toyTypes[k].label}
 }
 bar.querySelector('button').onclick=()=>arm('');
 function selectToy(key){
  if(!available(key))return;
  if(!pref.motion)return api.notice('請在設定開啟「播放動畫」再丟玩具。');
  arm(key)
 }
 function toys(){
  popup('玩具籃','<p class="playTip">選好玩具後，點地板或用手指滑動丟出。</p><div class="toySet">'+
   Object.entries(toyTypes).filter(([k])=>available(k)).map(([k,t])=>'<button data-toy="'+k+'"><img src="'+art[k].src+'" alt="">'+t.label+'</button>').join('')+
   '</div><button class="toyCabinet" data-game="cabinet">手帳玩具櫃　'+(toyKeys().length-4)+' / 6</button><div class="stroll"><button data-game="solo">讓牠自己玩</button><button data-game="tidy">收起玩具</button></div>',close);
  document.querySelectorAll('[data-toy]').forEach(b=>b.onclick=()=>{
   close();selectToy(b.dataset.toy)
  });
  $('[data-game=cabinet]').onclick=()=>{close();api.book?.open('toys')};
  $('[data-game=solo]').onclick=()=>{close();if(!pref.motion)return api.notice('請先在設定開啟「播放動畫」。');arm('');api.pose(p,'solo')};
  $('[data-game=tidy]').onclick=()=>{close();arm('');if(toy){toy=null;api.pose(p,'sit')}}
 }
 field.addEventListener('pointerdown',e=>{
  if(editing()||v.pinch||!api.prefs.motion||e.isPrimary===false||e.button!==0||e.target!==field){pointer=null;return}
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};
  field.setPointerCapture(e.pointerId)
 });
 field.addEventListener('pointercancel',()=>pointer=null);
 window.addEventListener('blur',()=>pointer=null);
 field.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId||v.pinch||editing())return;
  const a=pointer;pointer=null;
  const dx=e.clientX-a.x,dy=e.clientY-a.y,swipe=Math.hypot(dx,dy)>12;
  const x=wx(e.clientX),y=wy(e.clientY);
  if(armed){
   const strength=swipe?Math.min(.9,135/Math.max(110,performance.now()-a.at)):0;
   const from=swipe?{x:wx(a.x),y:Math.max(460,wy(a.y)+75),z:Math.max(75,460-wy(a.y))}:null;
   throwToy(armed,x+dx*strength/sx(),y+dy*strength/sy(),true,from);
   arm('');api.pose(p,'chase');api.played(toy.key);return
  }
  if(swipe)return;
  if(sky.clockSpot&&Math.hypot(x-sky.clockSpot.x,y-sky.clockSpot.y)<sky.clockSpot.w*.5){sky.open(true);return}
  if(inTray(x,y)){care?.open();return}
  if(owner?.touch(x,y))return;
  if(x>1940&&x<2210&&y<373){openDoor();return}
  const den=denAt(x,y);
  if(den){api.pose(p,shelter?.key===den?'comeOut':den);return}
  const where=spot(x,y);
  if(where)api.pose(p,cat.on===where?'floor':where);
  else if(toy&&Math.hypot(x-toy.x,y-toy.y+14)<28){toy.passes=2;toy.toss=true;api.pose(p,'chase')}
  else api.call()
 });
 // Camera. Leave a runway before panning, retain room position across a
 // pinch. Manual furniture jumps can reframe the locked shot if necessary.
 function camera(dt,redraw){
  const {w,h,bottom,top}=L.box,scale=sx(),vertical=sy();
  if(first){
   cat.x=clip(home().worldX??wx(w*(home().x??.5)),121,span-121);
   const y=home().worldY??(home().y==null?478:wy(h*home().y));
   const k=home().surface||spot(cat.x,y);
   if(k&&scene[k]&&Math.abs(scene[k].x-cat.x)<(k==='bed'?330:170)){
    cat.on=k;cat.x=perchX(k,clip(cat.x,scene[k].lo,scene[k].hi));cat.y=scene[k].y;cat.floor=scene[k].floor
   }else cat.floor=cat.y=clip(y,floorAt(cat.x),555)
  }
  let left=l.left,up=l.top;
  if(first&&home().worldX!=null)left=cat.x*scale-w*(home().x??.5);
  if(first&&home().worldY!=null)up=cat.y*vertical-h*(home().y??.5);
  if(redraw&&shot&&!editing()){
   left=(cat.x*scale-shot.rx*w);up=(cat.y*vertical-shot.ry*h)
  }
  const n=size()*scale,cx=cat.x*scale,cy=cat.y*vertical;
  const dist=Math.min(w*.17,Math.max(0,w/2-n*.54)),near=cat.stance==='front'||v.mode==='close';
  const margin=Math.min(w*.49,n*(cat.frame==='run'?.54:.424)+8);
  const follow=owner?.meeting||guiding||shelter||v.mode!=='fixed'||cx-left<margin-1||cx-left>w-margin+1;
  if(!editing()&&!v.pinch&&follow){
   let goal=near?cx-w*.5:clip(left,cx-w*.5-dist,cx-w*.5+dist);
   if(guiding||shelter||cat.on&&!flight||visit||meal)goal=cx-w*.5;
   const together=owner?.meeting&&!snuggle&&!flight&&Math.abs(cat.x-985)<150;
   if(together)goal=cx-w*.5+Math.min(w*.245,87*scale);
   if(snuggle&&Math.abs(cat.x-lap.x)<220)
    goal=cx-w*.5+clip((lap.x-cat.x)*scale*.57,-w*.19,w*.19);
   if(owner?.seated&&!owner.meeting&&v.mode==='follow'&&w<h*.66&&!flight&&!meal&&!shelter&&Math.abs(cat.x-1150)<155)
    goal=(cat.x+1150)*.5*scale-w*.5;
   if(meal)goal+=cat.side*Math.min(n*.036,Math.max(0,w/2-n*.47));
   if(!flight&&trackingToy&&toy&&['bat','run','walk'].includes(cat.frame)&&Math.abs(toy.x-cat.x)*scale<w*.6)
    goal=clip(goal,toy.x*scale-w+27,toy.x*scale-27);
   const f=first?1:1-Math.exp(-dt*(near?7:12));
   const pad=together?Math.min(margin,w*.255):margin;
   left=clip(Math.abs(left-goal)<.16?goal:lerp(left,goal,f),cx-w+pad,cx-pad)
  }
  if(!editing()&&!v.pinch){
   const low=Math.min(bottom-6,Math.max(top+size()*vertical*.78,bottom*.76));
   const aim=act?.name==='jump'?Math.max(0,(cat.floor-67)*vertical-low):cy-low;
   const limit=top+size()*vertical*.79;
   let target=clip(up,cy-bottom+5,cy-Math.min(limit,bottom-6));
   if(v.mode==='close'||cat.stance==='front'&&v.mode!=='fixed')target=aim;
   if(shelter)target=cy-(top+(bottom-top)*.65);
   if(cat.on&&!flight&&v.mode==='follow')target=cy-(top+bottom)*.47;
   // Keep the wall in shot when there is space above the cat at normal zoom.
   if(!shelter&&v.mode==='follow'&&sky.clockSpot&&vertical*724<=h*1.55&&
      Math.abs(sky.clockSpot.x*scale-left-w*.5)<w*.53&&!meal&&!visit&&!flight&&!cat.on&&cat.stance!=='front'){
    target=Math.max(cy-bottom+24,Math.min(target,vertical*43))
   }
   if(snuggle&&Math.abs(cat.x-lap.x)<220)target=Math.max(cy-bottom+14,0);
   else if(owner?.meeting&&!flight&&Math.abs(cat.x-985)<170)target=Math.max(cy-bottom+20,vertical*155-top);
   if(!owner?.meeting&&owner?.seated&&v.mode==='follow'&&Math.abs(cat.x-1150)<155&&!flight&&!meal&&!shelter)
    target=Math.max(cy-bottom+9,0);
   if(first)up=target;
   else up=Math.abs(up-target)<.12?target:lerp(up,target,1-Math.exp(-dt*7));
   up=clip(up,cy-bottom+2,cy-Math.min(limit-20,bottom-6))
  }
  if(visit||meal||act?.name==='toilet'){
   const goal=cy-Math.min(bottom-35,top+(bottom-top)*.73);
   up=lerp(up,goal,1-Math.exp(-dt*8))
  }
  if(peekFrom&&peekMix){
   const f=smooth(peekMix);
   const clock=focus==='clock',target=clock?sky.clockSpot:focus==='owner'?owner.target:tray;
   const aim=clock?Math.max(top*.9+target.w*vertical*.45,Math.min(.34*h,top+(bottom-top)*.27)):focus==='owner'?h*.45:top+(bottom-top)*.59;
   left=lerp(peekFrom.x*scale-w/2,clip(target.x*scale-w/2,0,l.mx),f);
   up=lerp(peekFrom.y*vertical-h/2,clip(target.y*vertical-aim,0,l.my),f)
  }
  l.x=clip(left,0,l.mx)-l.ox;l.y=clip(up,0,l.my)-l.oy;l.zoom=1;paintView();
  p.x=cx-l.left;p.y=cy-l.top;
  shot={rx:p.x/w,ry:p.y/h};first=false;
  const edge=Math.min(w*.49,n*.37);
  L.bounds={left:edge,right:w-edge,top:Math.min(bottom,top+n*.62),bottom};
  if(Math.abs(n-p.photoSize)>.08||redraw){
   p.photoSize=n;p.el.style.width=n+'px';p.el.style.height=n*.88+'px';
   bar.style.bottom=(h-bottom+2)+'px';
   callOut.style.bottom=(h-bottom+2)+'px'
  }
  api.place(p)
 }
 // The window light stays in the room when the camera moves. Broad beams
 // and softer leaf gaps cross both the carpet and the transparent sprites.
 const beams=[[126,86,.54],[321,92,.75],[501,99,.61],[699,76,.56],[913,64,.43],[1043,53,.47],[1270,84,.28],[1620,110,.15],[1936,120,.12]];
 const sun=(x,y)=>{
  let k=.10+.26*clip((1560-x)/985);
  for(const [center,w,power] of beams)k+=power*Math.exp(-(((x-center-(y-386)*.67)/w)**2)*2);
  return clip(k)
 };
 function ellipse(x,y,w,h,opacity,tone='51,31,21',target=ctx){
  if(opacity<.002)return;
  target.save();target.translate(x,y);target.scale(w,h);
  const g=target.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba('+tone+','+clip(opacity)+')');g.addColorStop(.5,'rgba('+tone+','+clip(opacity*.54)+')');g.addColorStop(1,'rgba('+tone+',0)');
  target.fillStyle=g;target.fillRect(-1,-1,2,2);target.restore()
 }
 // Cached light on the living room rug. Pan the existing
 // artwork on the compositor, avoiding dozens of gradients per tick.
 const lightmap=document.createElement('canvas');lightmap.width=2172;lightmap.height=410;
 const tableShadows=document.createElement('canvas');tableShadows.width=2172;tableShadows.height=410;
 const glow=lightmap.getContext('2d');
 function sunlight(){
  glow.save();glow.translate(0,71);glow.transform(1,0,.67,1,0,0);
  for(const [x,w,strength] of beams){
   ellipse(x,139,w*1.08,211,.17*strength,'255,237,185',glow);
   ellipse(x-7,98,w*.56,178,.16*strength,'255,245,211',glow);
   // Gaps in the projected foliage, fixed to the same floor coordinates.
   for(let j=1;j<=6;j++){
    const k=Math.sin(j*x*1.7),r=Math.cos(j*x*.28);
    ellipse(x+.46*w*k,91+63*r,w*(.19+.05*k),6+3*r,.095*strength,'255,250,219',glow)
   }
  }
  glow.restore()
 }
 sunlight();
 function table(){
  const glow=tableShadows.getContext('2d');
  // Static furniture shadows share the precomputed window light. Draw
  // the original oak image separately to preserve its detail at 4K.
  glow.save();glow.translate(0,-314);
  const shadow=(x,y,w,h,a)=>ellipse(x,y,w,h,a,'51,31,21',glow);
  shadow(1423,420,199,35,.16);
  shadow(1387,414,158,21,.21);
  for(const [x,y] of [[1250,433],[1271,408],[1488,408],[1510,433]]){
   shadow(x+14,y+1,30,4.8,.22);shadow(x,y,11,3.8,.53)
  }
  glow.restore()
 }
 table();
 const buffer=document.createElement('canvas'),ink=buffer.getContext('2d');
 const touched=document.createElement('canvas'),touchedInk=touched.getContext('2d');
 const shade=document.createElement('canvas'),sctx=shade.getContext('2d');
 shade.width=shade.height=112;
 let previousStamp='',touchStamp='';
 function exposed(src,col,row,tile,flip,x,y,n,base,cacheKey){
  const light=home().light;
  // Avoid upscaling a 320px pose to 496px just to light it and shrink it
  // back to phone size. Keep both the original detail and the UHD path.
  const w=Math.min(tile,496);
  const key=[cacheKey,w,flip,light,Math.round((shelter?.shade||0)*48),sky.key,Math.round(x/3),Math.round(y/3),Math.round(n/3),Math.round(cat.lift/3)].join('/');
  if(key===previousStamp)return;
  previousStamp=key;
  if(buffer.width!==w)buffer.width=buffer.height=w;
  ink.clearRect(0,0,w,w);
  ink.save();
  if(flip){ink.translate(w,0);ink.scale(-1,1)}
  if(light!==100&&'filter' in ink)ink.filter='brightness('+light+'%)';
  ink.drawImage(src,col*tile,row*tile,tile,tile,0,0,w,w);ink.restore();
  // Tint only covered pixels. No mesh, stretch, independent eye or face motion.
  ink.save();ink.globalCompositeOperation='source-atop';
  window.MumuFur?.tint(ink,w,x,y,n,base,sky,cat);
  if(shelter?.shade){
   // Ambient occlusion falls away near the front paws at the opening.
   const strength=shelter.shade*(shelter.key==='underBed'?.56:.37);
   const cover=ink.createLinearGradient(0,w*.49,0,w*.89);
   for(const [t,m] of [[0,1],[.38,.76],[.65,.54],[1,.30]])cover.addColorStop(t,'rgba(21,15,20,'+strength*m+')');
   ink.fillStyle=cover;ink.fillRect(0,0,w,w)
  }
  if(light!==100&&!('filter' in ink)){
   ink.fillStyle=light>100?'rgba(255,252,226,'+((light-100)/152)+')':'rgba(26,20,28,'+((100-light)/100)+')';ink.fillRect(0,0,w,w)
  }
  ink.restore();
  sctx.clearRect(0,0,112,112);sctx.drawImage(buffer,0,0,112,112);
  sctx.globalCompositeOperation='source-in';sctx.fillStyle='#36281f';sctx.fillRect(0,0,112,112);sctx.globalCompositeOperation='source-over'
 }
 function drawCat(){
  let {x,y,idx,frame:k,side:d,lift,on}=cat,amt=home().shadow/35;
  const local=window.MumuFur?.sample(x,y+lift,sky,lift),light=local?.level??sun(x,y);
  const movie=k==='movie',poster=movie&&idx<0,large=k==='jump'||k==='run';
  const strip=strips[k],single=movie||!!strip,key=strip?.[idx],record=strip&&media.frames[key];
  let next=cat.next;
  if(strip){
   const link=key+':'+next;
   if(lastLink!==link){media.paint(linkCtx,key,next==null?null:strip[next]);lastLink=link}
  }
  const blink=k==='watch'&&owner?.response>=0;
  if(blink){
   idx=Math.floor(owner.response);next=idx===owner.response?null:idx+1
  }
  const paired=k==='lapcat'||k==='rubleg',stride=k==='walk'||k==='run';
  const mid=(k==='jump'||k==='vault')&&next!=null&&art[k+'Mid'];
  let src=paired?owner.sheet(k):blink?owner.blink:strip?linkCtx.canvas:movie?(poster?frames.get(home()[poses[-idx-1]]):p.ctx.canvas):mid||art[k];
  const cols=single?1:stride?6:4,tile=src.width/cols,flip=!paired&&!blink&&!single&&k!=='come'&&d>0;
  const n=size()*(large?16/13:1),base=large?.8333:single?.88:.885;
  const bank=mid?k+'Mid':k;
  const cut=!single&&!mid&&detail?.transition(blink?'slowblink':k,idx,next);
  const contact=(cut&&detail.contacts[blink?'slowblink':k]?.[cut.from+':'+cut.to])
    ||detail?.feet[bank]?.[idx]||window.pawContact[k]?.[blink?3:idx];
  const [top,end,...feet]=contact||[manual?.visible??(record?record[6]/media.width:.14),.88];
  const ground=y+lift;
  const stamp=[k,idx,next,frameId,blink].join(':');
  if(cut){
   if(lastPose!==stamp){
    if(poseCtx.canvas.width!==tile)poseCtx.canvas.width=poseCtx.canvas.height=tile;
    poseCtx.clearRect(0,0,tile,tile);detail.sheet(poseCtx,src,tile,cols,cut);
    lastPose=stamp
   }
   src=poseCtx.canvas
  }
  const footLift=Math.max(0,(base-end)*n);
  exposed(src,single||cut?0:idx%cols,single||cut?0:Math.floor(idx/cols),tile,flip,x,ground,n,base,stamp);
  // Clip both the coat and contact shadows behind the actual front rail.
  // The tabletop and nearer legs are composited in front below.
  if(shelter){
   ctx.save();
   if(shelter.key==='underBed'&&y<=445){
    const boundary=shelter.den.edge;
    ctx.beginPath();ctx.rect(x-n*1.6,boundary,3.2*n,724-boundary);ctx.clip()
   }
  }
  // In flight the floor and the upholstery/tabletop receive separate
  // shadows. Neither shadow can drift across the vertical front of a sofa.
  function receiver(on,ground,weight){
   if(weight<.001)return;
   if(on==='lap'){
    ctx.save();ctx.globalAlpha=weight*owner.opacity;
    ellipse(lap.x,lap.y-1,53,6,.52*amt);ellipse(lap.x-5,lap.y+2,60,11,.31*amt);
    ctx.restore();return
   }
   const air=Math.max(0,ground-y)+footLift,h=clip(air/size()),touch=clip(1-air/(.077*n));
   ctx.save();ctx.globalAlpha=weight;
   if(on){
    ctx.beginPath();
    if(on==='sill')ctx.rect(102,266,201,28);else if(on==='bed')ctx.rect(2640,235,640,42);else if(on==='sofa')ctx.rect(864,251,390,37);else ctx.rect(1233,336,294,31);
    ctx.clip()
   }else if(flight){
    ctx.beginPath();ctx.rect(0,382,span,344);ctx.rect(2586,382,702,33);
    ctx.rect(1234,382,292,53);ctx.clip('evenodd')
   }
   const side=(k==='gaze'||k==='come'||movie)?.65:1;
   const cast=(local?.cast??.32)*(on?.56:1),drop=on?.14:.22;
   // Short filtered projection underneath the lit edge. Only the shadow is sheared.
   ctx.save();ctx.translate(x+air*cast,ground+air*drop-.005*n);
   ctx.transform(1,0,-cast,-drop,0,0);
   const soften=n*(.014+.068*h);
   ctx.globalAlpha=weight*clip((.053+.164*light)*amt*(1-.89*h))/7;
   for(let i=0;i<7;i++){
    const r=i*Math.PI/3;
    ctx.drawImage(shade,-n*.5+(i?Math.cos(r)*soften:0),-base*n+(i?Math.sin(r)*soften*1.75:0),n,n)
   }
   ctx.restore();
   ellipse(x+(n*.13+air*.42)*cast,ground+.004*n,n*(.45+.1*h)*side,n*(.061+.105*h),amt*(.19-.16*h));
   ellipse(x,ground-.014*n,n*.36*side,n*.037,.26*amt*touch);
   for(const [pos,width,bottom] of feet){
    const strength=touch*clip(1-(end-bottom)*16);
    ellipse(x+(flip?.5-pos:pos-.5)*n,y+(bottom-base-.004)*n,n*(width*.64+.025),n*.014,amt*.49*strength)
   }
   ctx.restore()
  }
  if(amt>0){
   if(flight){
    const {origin,dest,progress}=flight;
    const mix=smooth(clip((progress-.22)/.56));
    const surface=k=>k==='lap'?lap.y:scene[k]?.y??Math.max(cat.floor,floorAt(x));
    if(origin===dest)receiver(origin,surface(origin),1);
    else{receiver(origin,surface(origin),1-mix);receiver(dest,surface(dest),mix)}
   }else receiver(on,ground,1)
  }
  if(owner?.hand>=10||k==='lapcat'||k==='rubleg'){
   // Leave the pickup texture intact if the player drags Mumu mid-stroke.
   const w=buffer.width;
   if(touched.width!==w)touched.width=touched.height=w;
   const contactKey=[previousStamp,owner.hand,owner.lapArm,owner.opacity,x,y,n].join('/');
   if(contactKey!==touchStamp){
    touchStamp=contactKey;
    touchedInk.clearRect(0,0,w,w);touchedInk.drawImage(buffer,0,0);
    if(k==='lapcat')affection.hand(touchedInk,owner.sheet('lapread'),owner.lapArm,x,y,n,base,w,owner.opacity);
    else if(k==='rubleg'){
     const u=(1096-x+n/2)*w/n;
     touchedInk.save();touchedInk.globalCompositeOperation='source-atop';
     const shadow=touchedInk.createLinearGradient(u-w*.057,0,u+w*.08,0);
     shadow.addColorStop(0,'#492a1400');shadow.addColorStop(1,'#492a143a');
     touchedInk.fillStyle=shadow;touchedInk.fillRect(0,0,w,w);touchedInk.restore()
    }else owner.maskHand(touchedInk,x,y,n,base,w)
   }
   ctx.drawImage(touched,x-n/2,y-base*n,n,n)
  }else ctx.drawImage(buffer,x-n/2,y-base*n,n,n);
  if(shelter){
   ctx.restore();
   if(shelter.key==='underTable'&&y<=440){
    // Use the exact oak cutout so the near legs occlude the moving body.
    ctx.save();ctx.beginPath();ctx.rect(1230,323,300,53.5);
    ctx.rect(1232,376,29,64);ctx.rect(1498,376,30,64);ctx.clip();
    ctx.drawImage(art.oak,1230,323,300,117.82);ctx.restore()
   }
  }
  const label=clip(((base-top)*n)/(.88*size()),.39,1.17);
  p.el.style.setProperty('--label-bottom',Math.round(label*100)+'%')
 }
 function trayInView(){
  return wx(0)<tray.x+tray.w&&wx(l.w)>tray.x-tray.w
 }
 function trayPaint(front){
  if(!trayInView())return;
  const state=care?.get(),{x,y,w,h}=tray,top=y+23-h,left=x-w/2;
  ctx.save();
  if(front){
   // Redraw the front lip over the paws when the cat is inside.
   ctx.beginPath();ctx.moveTo(left,top+h*.48);ctx.lineTo(x-w*.39,top+h*.65);
   ctx.lineTo(x+w*.39,top+h*.65);ctx.lineTo(x+w*.5,top+h*.48);
   ctx.lineTo(x+w*.5,top+h);ctx.lineTo(left,top+h);ctx.closePath();ctx.clip()
  }
  if(trayLight)trayLight.paint(ctx,x,y,w,h,front,sky.dusk,sky.night);
  else ctx.drawImage(art.tray,left,top,w,h);
  if(!front&&state?.total){
   const spots=[[-.22,.48],[.12,.42],[-.04,.56],[.30,.54],[.01,.37],[-.33,.59]];
   for(let i=0;i<state.total;i++){
    const [a,b]=spots[i],u=x+w*a,v=top+h*b;
    if(state.order?state.order[i]==='pee':i<state.pee){
     ellipse(u,v,13,5.7,.83,'115,82,37');ellipse(u+4,v-.7,7,3.5,.53,'133,90,32');
     for(let j=0;j<11;j++){
      ctx.fillStyle=j%3?'#b88d5e':'#846745';
      ctx.fillRect(u+Math.cos(j*7)*7,v+Math.sin(j*3)*2,1.23,.84)
     }
    }else{
     ellipse(u+1,v+1,10,3.1,.47);
     for(let j=0;j<3;j++){
      const px=u+(j-1)*4.3,py=v-j*1.1;
      const g=ctx.createRadialGradient(px-1,py-1.8,.4,px,py,4);
      g.addColorStop(0,'#866143');g.addColorStop(.64,'#563d2c');g.addColorStop(1,'#322317');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(px,py,4,3.1,-.18,0,Math.PI*2);ctx.fill()
     }
    }
   }
  }
  ctx.restore()
 }
 function trayEffects(){
  if(!trayInView())return;
  const {x,y}=tray;
  if(care?.get().flies){
   const t=pref.motion?lifeClock/1000:0;
   for(let i=0;i<4;i++){
    const p=t*(1.51+i*.12)+i*3.26;
    const a=x+Math.cos(p)*54+Math.sin(p*4.9)*9;
    const b=y-65+Math.sin(p*2.1+i)*19+Math.cos(p*5.3)*4-i*4;
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.cos(p)*.94-.4);
    ctx.fillStyle='#e3e8dfcc';ctx.strokeStyle='#40342d9c';ctx.lineWidth=.47;
    for(const j of [-1,1]){
     ctx.beginPath();ctx.ellipse(-1.5,j*1.36,2.9,.96,j*(.42+.24*Math.cos(t*50)),0,Math.PI*2);ctx.fill();ctx.stroke()
    }
    ctx.fillStyle='#302d25';ctx.beginPath();ctx.ellipse(0,0,2.13,1.24,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(1.83,0,1.04,0,Math.PI*2);ctx.fill();ctx.restore()
   }
  }
  if(scooping&&pref.motion){
   const u=clip((lifeClock-scooping.start)/1400);
   if(!scooping.sound&&u>.18){scooping.sound=true;fx('scoop',1,'clean',tray)}
   if(u>0&&u<1){
    ctx.save();ctx.globalAlpha=clip(Math.min(u*7,(1-u)*5));
    ctx.translate(x-51+u*83,y-39-36*Math.cos(u*Math.PI)**2);
    ctx.rotate(-.35+.35*Math.sin(u*Math.PI));
    ctx.drawImage(art.scoop,-12,-51,71,65);ctx.restore()
   }
  }
 }
 function canPaint(front){
  if(!meal)return;
  const {x,y,w,h,opacity,level}=meal;
  ctx.save();ctx.globalAlpha=opacity;
  if(front){
   // The kitten's tongue sits behind the near edge of the can.
   ctx.beginPath();ctx.rect(x-w*.51,y-h*.42,w*1.02,h*.43);ctx.clip()
  }else{
   ellipse(x+w*.04,y-h*.04,w*.73,h*.23,.31);
   ellipse(x,y-h*.035,w*.54,h*.12,.45)
  }
  ctx.drawImage(art.empty,x-w/2,y-h,w,h);
  if(level>0){
   ctx.globalAlpha=opacity*level;
   ctx.drawImage(art.tin,x-w/2,y-h,w,h)
  }
  ctx.restore()
 }
 function drawToy(){
  const {x,y,z,key,angle}=toy,t=toyTypes[key],n=t.size*depthSize(y)/home().scale/152;
  const h=clip(z/95),k=t.contact??(key==='mouse'?.29:.41);
  const cast=window.MumuFur?.sample(x,y,sky,z).cast??.42;
  ellipse(x+(z+9)*cast,y,n*(.66+.4*h),n*(.16+.18*h),.31-.24*h);
  ellipse(x,y-1,n*.43,2.7,.45*clip(1-z/10));
  ctx.save();ctx.translate(x,y-z-n*k);ctx.rotate(key==='duck'||key==='mouse'||t.contact&&key!=='melon'?Math.sin(angle)*(.08+1.5*h):angle);
  ctx.drawImage(art[key],-n/2,-n/2,n,n);ctx.restore()
 }
 let uhdOff=false,lastView='',lastBounds=null;
 // When only the cat or toy moved, repaint the union of old and new
 // bounds. Clip in whole canvas pixels so no faint edge is left behind.
 function actorBounds(cw,ch){
  const r=size(),x=cat.x,y=cat.y;
  let a=x-r*1.19,b=y-r*1.13,c=x+r*1.19,d=y+r*.51;
  if(trayInView()&&(visit||scooping||care?.get().flies)){
   a=Math.min(a,tray.x-128);b=Math.min(b,tray.y-165);
   c=Math.max(c,tray.x+138);d=Math.max(d,tray.y+54)
  }
  if(toy){
   const pad=toyTypes[toy.key].size*depthSize(toy.y)/home().scale/152+6;
   a=Math.min(a,toy.x-toy.z*.55-pad);b=Math.min(b,toy.y-toy.z-pad);
   c=Math.max(c,toy.x+toy.z*.55+pad);d=Math.max(d,toy.y+pad)
  }
  return [Math.floor((a*sx()-l.left)*cw/l.w)-4,Math.floor((b*sy()-l.top)*ch/l.h)-4,
   Math.ceil((c*sx()-l.left)*cw/l.w)+4,Math.ceil((d*sy()-l.top)*ch/l.h)+4]
 }
 function draw(redraw=false,carry=false){
  const {w,h,left,top}=l,c=home(),hd=pref.uhd&&!uhdOff&&!editing()&&!carry;
  const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(4400000/w/h));
  const cw=hd?(w>h?3840:2160):Math.round(w*ratio),ch=hd?(w>h?2160:3840):Math.round(h*ratio);
  // Keep the composited clock and the changing panorama below the
  // action canvas. Only the moving foreground needs the UHD backing store.
  const paintPhoto=hd&&!lightCycle&&!breeze?.visible;
  const cycle=pref.motion&&trayInView()&&(scooping||care?.get().flies)?Math.floor(lifeClock/50):0;
  const key=[owner?.hand,owner?.lapArm,owner?.opacity,owner?.response,shelter?.key,shelter?.shade,left,top,l.bw,l.bh,cw,ch,paintPhoto,sky.key,cycle,visit?.inside,meal?.level?.toFixed(2),meal?.opacity?.toFixed(2),cat.frame,cat.idx,cat.next,cat.x,cat.y,cat.side,cat.lift,c.light,c.shadow,c.scale,carry,frameId,toy?.x,toy?.y,toy?.z,toy?.angle,toy?.key].join(',');
  if(!redraw&&previous===key)return;
  previous=key;
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  ctx.setTransform(1,0,0,1,0,0);
  const view=[left,top,l.bw,l.bh,cw,ch,hd,paintPhoto,sky.key].join('/');
  const region=!redraw&&lastBounds&&view===lastView&&!flight&&!cat.lift;
  const box=(!flight&&!cat.lift)?actorBounds(cw,ch):null;
  if(region){
   const x=Math.min(lastBounds[0],box[0]),y=Math.min(lastBounds[1],box[1]);
   ctx.save();ctx.beginPath();
   ctx.rect(x,y,Math.max(lastBounds[2],box[2])-x,Math.max(lastBounds[3],box[3])-y);ctx.clip()
  }
  lastView=view;lastBounds=box;
  if(paintPhoto)ctx.drawImage(frames.get(getRoom().bg),left/sx(),top/sy(),w/sx(),h/sy(),0,0,cw,ch);
  else ctx.clearRect(0,0,cw,ch);
  ctx.setTransform(cw/w*sx(),0,0,ch/h*sy(),-left*cw/w,-top*ch/h);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
  ctx.globalAlpha=1-sky.night*.98;
  if(wx(0)<threshold)ctx.drawImage(lightmap,0,314);ctx.globalAlpha=1;
  if(wx(0)<threshold)ctx.drawImage(tableShadows,0,314);
  if(wx(0)<=1530&&wx(l.w)>=1230)ctx.drawImage(art.oak,1230,323,300,117.82);
  const behind=toy&&toy.y+10<cat.y&&toy.z<12;
  trayPaint(false);canPaint(false);
  if(behind)drawToy();
  if(!carry)drawCat();
  if(visit?.inside&&!carry)trayPaint(true);
  canPaint(true);trayEffects();
  if(toy&&!behind)drawToy();
  if(region)ctx.restore()
 }
 canvas.addEventListener('contextlost',()=>{uhdOff=true;previous='';api.notice('已切回標準畫質以節省記憶體。')});
 function render(now,redraw,held){
  if(!redraw&&!held&&pref.uhd&&now-lastPaint<30)return;
  care?.tick();
  lifeClock=Date.now();lightCycle?.update(lifeClock);
  if(scooping&&lifeClock-scooping.start>1470){scooping=null;previous='';lastView=''}
  if(!redraw&&p.cue===cue&&held&&!manual){lastPaint=now;return}
  const delta=clip((now-lastPaint)/1000,0,.085);lastPaint=now;
  if(!held)frameTray(delta);
  const inVisit=owner?.meeting;
  owner?.update(held||peekUntil&&focus!=='owner'?0:delta,lifeClock);
  if(inVisit&&!owner.meeting){
   // A clock change can end a visit while a meal or another request
   // waits for the jump down. Preserve the latest user request.
   const resume=snuggle&&(snuggle.after||pending);
   resetSnuggle();
   if(cue===p.cue){
    if(resume&&pref.motion)resume();
    else api.pose(p,'sit')
   }
  }
  if(owner?.asleep&&cat.on==='bed'&&!flight)cat.x=perchX('bed',cat.x);
  tick(held?0:delta,now,held);
  if(p.drag&&!redraw)return;
  if(owner?.hand>=0){
   // A rotation or pinch can change the maximum rendered cat size.
   const spot=petSpot();cat.floor=cat.y=spot.y;cat.x=spot.x
  }
  if(meal)positionCan();
  camera(held?0:delta,redraw);updateDoor();
  breeze?.update(l,now,pref.motion&&!editing());
  owner?.sync(l);
  p.el.classList.toggle('withOwner',!!owner?.meeting);
  door.classList.toggle('readerNearby',!!owner?.seated&&Math.abs(1150*sx()-l.left-l.w*.5)<l.w*.6);
  lightCycle?.sync(l);
  const hiding=shelter?.phase==='hide'?shelter.key:'';
  if(hiding!==p.el.dataset.hide){
   if(hiding)p.el.dataset.hide=hiding;
   else if(p.el.dataset.hide)delete p.el.dataset.hide
  }
  if(callOut.hidden===!!hiding)callOut.hidden=!hiding;
  if(visit) p.el.dataset.activity=visit.kind;
  else if(meal)p.el.dataset.activity='meal';
  else if(p.el.dataset.activity)delete p.el.dataset.activity;
  const k=manual?.clip||cat.frame;
  const pose=snuggle?.sleeping?'sleep':(!pref.motion?p.pose:manual?.name)||({lapcat:'loaf',meal:'eat',squat:'sit',watch:'sit',listen:'stand',gaze:'watch',over:'watch',come:'stand',poise:'stand'}[k]||'walk');
  const angle=cat.stance==='front'?'front':cat.stance==='back'?'back':
   (cat.side<0?'left':'right')+({angle:45,angledSit:45,rear:135,away:135}[cat.stance]||90);
  if(p.el.dataset.angle!==angle)p.el.dataset.angle=angle;
  if(p.el.dataset.clip!==k)p.el.dataset.clip=k;
  if(p.el.dataset.pose!==pose)p.el.dataset.pose=pose;
  const on=cat.on||'floor';
  if(p.el.dataset.surface!==on)p.el.dataset.surface=on;
  p.el.classList.toggle('sleep',pose==='sleep'&&(!pref.motion||k==='m05'||k==='lapcat'||manual?.poster===true));
  draw(redraw);
  if(flight?.feature&&flight.progress>=.4&&flight.progress<.82&&!flight.checked){
   flight.checked=true;
   if(api.book?.found?.(flight.feature)===false){
    try{flight.photo=capture()}catch{}
   }
  }
  if(moments.size){
   // Hold the airborne picture until the paws actually touch down.
   for(const action of moments){
    const still=flight?.feature===action&&flight.photo;
    api.moment?.(action,still?()=>still:capture,tappedToy===action)
   }
   tappedToy='';
   moments.clear()
  }
 }
 function capture(){return window.MumuBook?.photo({bg:frames.get(getRoom().bg),sky,canvas,l,p,owner})}
 function lift(){
  resetSnuggle();
  owner?.finish();
  if(p.cue?.comfort)delete p.cue.comfort;
  guiding='';trackingToy=false;releaseView();endHabit();dropPending=false;
  clearDen();draw(true,true);
  if(p.ctx.canvas.width!==buffer.width)p.ctx.canvas.width=p.ctx.canvas.height=buffer.width;
  p.ctx.clearRect(0,0,buffer.width,buffer.height);p.ctx.drawImage(buffer,0,0);
  if(flight){act.end();flight=null}else if(cat.lift){cat.lift=0;cat.y=cat.floor}
  act=null;queue=[];pending=null;clearMovie();arm('');ready=time+2
 }
 let dropPending=false;
 function touchDown(){
  if(dropPending){dropPending=false;fx(cat.on||'floor',.57,'place')}
 }
 function drop(){
  clearDen();dropPending=!editing();
  const x=clip(wx(p.x),121,span-121),y=wy(p.y),k=spot(x,y),s=scene[k];
  cat.on=k||'';cat.x=s?perchX(k,clip(x,s.lo,s.hi)):x;
  cat.floor=s?s.floor:clip(y,floorAt(x),front());cat.y=s?s.y:cat.floor;cat.lift=0;
  if(links)sample('landSeat',links.seat.length-1);else sample('come');home().surface=cat.on;
  p.x=cat.x*sx()-l.left;p.y=cat.y*sy()-l.top;api.place(p)
 }
 function edit(on,save){
  if(on){
   resetSnuggle();
   owner?.finish();
   if(p.cue?.comfort)delete p.cue.comfort;
   clearDen();guiding='';trackingToy=false;releaseView();endHabit();
   arm('');if(act?.name==='jump')act.end();
   if(cat.lift){cat.lift=0;cat.y=cat.floor}
   act=null;queue=[];pending=null;clearMovie();editingFrom={...cat};if(['sleep','dinner','pee','poop'].includes(p.pose)){p.pose='sit';api.refresh()}
   if(cat.stance==='side')sample('walk');
  }
  else if(!save&&editingFrom){Object.assign(cat,editingFrom);l.x=0;l.y=0;shot=null}
  if(!on){
   if(save){home().surface=cat.on;home().x=p.x/l.w;home().y=p.y/l.h}
   editingFrom=null
  }
 }
 function offset(screen){
  cat.x=clip(wx(screen),121,span-121);cat.on='';cat.floor=cat.y=clip(cat.y,floorAt(cat.x),front());home().surface='';home().x=screen/l.w;home().y=(cat.y*sy()-l.top)/l.h;
 }
 // Pickup frames use a separate canvas. Retint the source, never the
 // previously tinted result, as the hand moves between bands of light.
 function carryKey(){
  return [Math.round(wx(p.x)/4),Math.round(wy(p.y)/4),Math.round(p.z/4),sky.key].join(':')
 }
 function carryLight(ink,w){
  ink.save();ink.globalCompositeOperation='source-atop';
  window.MumuFur?.tint(ink,w,wx(p.x),wy(p.y),p.photoSize/sx(),.88,sky,{lift:p.z/sy()});
  ink.restore()
 }
 return {render,toys,photo:capture,selectToy,lift,drop,touchDown,carryLight,carryKey,litter:()=>care?.open(),edit,offset,disarm:()=>arm('')}
};

// Start static art alongside the movie downloads. Reuse images across retries.
window.MumuRoom.art=(()=>{
 let pending;
 async function prepare(){
 const art={};
 await Promise.all(['jumpMid','vaultMid','stalk','vault','walk','come','pivot','turn','gaze','away','bat','sniff','jump','run','listen','diagonal','sitAngle','watch','over','sweep','tray','meal','squat','tin','empty','scoop','oak','yarn','mouse','ball','duck','fish','melon','shrimp','star','berry','bread'].map(k=>new Promise((ok,no)=>{
  const path=({jumpMid:'jumpMid',vaultMid:'vaultMid',walk:'trot22',run:'sprint22'})[k]||'mumu/'+k;
  const img=art[k]=new Image();img.onload=ok;
  img.onerror=()=>{if(k.endsWith('Mid')){delete art[k];ok()}else no(Error(path))};
  img.src=path+'.webp'
 })));
 // Decode the most common movement sheets before their first draw.
 // Serial batches avoid a burst of parallel large image decodes on mobile.
 for(const key of ['sniff','jump','jumpMid','stalk','vault','vaultMid','turn','run','pivot','away','walk','over','sitAngle','watch','sweep','diagonal','listen','meal','squat']){
  if(art[key]?.decode)try{await art[key].decode()}catch{}
 }
 return art
 }
 return ()=>pending||(pending=prepare().catch(err=>{pending=null;throw err}))
})();
