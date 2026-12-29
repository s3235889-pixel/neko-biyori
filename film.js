// Normal playback uses a single in-memory clock and pre-cut photographic frames.
// The MP4 decoding path is retained for an explicitly skipped partial download.
// Variable-length footage. Every cut is an authored endpoint or a marked safe exit.
// The two MP4 halves store premultiplied RGB and coverage at matching pixel positions.
// Example: window.DuckFilmConfig = { sharedNeutral:true, enabled:[1,4,6], floorMotion:false }.
// For matched loops and directed bridges omit sharedNeutral and provide tAABB files.
// Optional clips.m01 = { fps:24, exits:[1.2,2.4], duplicateLast:true }.
// Mark duplicateLast only when the final source sample duplicates the next first sample.
(() => {
 'use strict';
 const cfg=window.DuckFilmConfig||{}, shared=cfg.sharedNeutral===true;
 const root=(cfg.root||'livecat/').replace(/\/*$/,'/'), version=String(cfg.revision??9);
 const all=Array.from({length:16},(_,i)=>i+1);
 const enabled=Object.freeze(all.filter(i=>(!Array.isArray(cfg.enabled)||cfg.enabled.includes(i))&&
  cfg.clips?.['m'+String(i).padStart(2,'0')]!==false));
 const has=i=>enabled.includes(i), fallback=has(1)?1:enabled[0];
 // Each motion begins and ends in the same photographed rest frame.
 // A seated cat can lift a paw and lick her nose without standing in between.
 const groups=[0,1,2,2,1,5,6,1,2,2,6,2,2,1,1,6,2];
 const rest=i=>shared?i:groups[i];
 const graph=Array.from({length:17},()=>[]);
 for(const [a,b] of [[1,2],[1,6],[6,5]]){
  if(has(a)&&has(b)){graph[a].push(b);graph[b].push(a)}
 }
 const pad=i=>String(i).padStart(2,'0');
 const loop=i=>'m'+pad(i), edge=(a,b)=>'t'+pad(a)+pad(b);
 const idle=i=>({from:i,to:i,name:loop(i)});
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 let active=null;
 function usable(s,key){
  return cfg.clips?.[key]!==false&&!s.missing.has(key)
 }
 // Re-evaluate paths after a missing asset. Never substitute a cut between
 // unmatched poses. In the shared-neutral format every clip leaves from rest.
 function routes(s,source){
  const hop=new Map([[source,source]]);
  if(shared){
   for(const item of enabled)hop.set(item,item)
  }else{
   const q=[rest(source)];hop.set(q[0],q[0]);
   for(const at of q)for(const to of graph[at]){
    if(hop.has(to)||!usable(s,edge(at,to)))continue;
    hop.set(to,at===rest(source)?to:hop.get(at));q.push(to)
   }
  }
  for(const i of enabled)if(hop.has(rest(i)))hop.set(i,hop.get(rest(i)));
  return hop
 }
 function pick(s,source){
  const paths=routes(s,source);
  const choices=enabled.filter(i=>i!==source&&paths.has(i)&&usable(s,loop(i)));
  if(!choices.length)return source;
  const d=s.finish?.depth??s.depth;

  const good=i=>(i!==11||d<.92)&&(i!==12||d>-.92);
  let options=choices.filter(i=>s.bag.includes(i)&&good(i));
  if(!options.length){
   s.bag=enabled.slice();
   options=choices.filter(good);
   if(!options.length)options=choices
  }
  if((source===11||source===12)&&options.some(i=>i!==11&&i!==12))options=options.filter(i=>i!==11&&i!==12);
  if((s.first||s.beats>=5)&&source!==3&&choices.includes(3)&&s.command.stage?.follow)return 3;
  if(s.first&&options.includes(12))return 12;
  if(d<-.9&&source!==12&&options.includes(11))return 11;
  const nearby=options.filter(i=>rest(i)===rest(source));
  const pool=nearby.length&&Math.random()<.71?nearby:options;
  return pool[Math.floor(Math.random()*pool.length)]
 }
 // Reserve quiet time only at an authored rest frame. No timers during
 // backgrounding, dialogs, dragging or a stalled video. Human input wins.
 function setRhythm(s){
  s.settle=0;s.restAt=null;
  if(shared||!s.auto||s.clip.rub||s.brief||s.first&&s.pose===1)return;
  const pace=s.command.stage?.pace||'natural';
  const slow=pace==='slow',fast=pace==='active';
  const seconds=fast?3.9+Math.random()*2.1:slow?11+Math.random()*5:7+Math.random()*3.5;
  if(s.pose===5){
   if(!s.sleepLoops)s.sleepLoops=Math.max(2,Math.round(seconds*.96));
   return
  }
  // Keep the same quiet posture alive for a few cycles. A paw raise,
  // pounce or yawn happens just once, then the cat takes a breath.
  const gentle=[1,2,6].includes(s.pose);
  if(!s.calm&&gentle&&!s.continuation)s.calm=fast?0:(slow?3:1);
  if(s.calm>0&&gentle){
   s.calm--;s.settle=680+Math.random()*830;
   s.continuation=true;return
  }
  const extra=s.continuation?(slow?9:3.2):0;
  s.continuation=false;s.calm=0;
  const length=s.current?.video?.duration;
  const footage=Number.isFinite(length)?length:2.4;
  s.settle=1000*Math.max(.75,Math.min(slow?8.5:6.6,seconds-footage-extra))
 }
 function dwell(s){
  // A free-roaming cat enters and leaves the portrait clips standing.
  // Let each authored sit/lie/wake bridge finish before giving the floor back.
  if(s.command.floorReturn&&s.clip.to===s.command.index){
   s.goal=2;s.reason='rest';return
  }
  const id=s.clip.to;
  if(!s.auto&&has(2)&&[3,11,12].includes(id)&&!shared){s.goal=2;s.reason='rest'}
  else if(s.auto){
   if(s.continuation||id===5&&s.sleepLoops>1){
    if(id===5)s.sleepLoops--;
    s.goal=id;s.reason='repeat'
   }else{
    s.sleepLoops=0;s.goal=pick(s,id);s.reason='random'
   }
  }
  else if(s.brief&&id!==fallback){s.goal=fallback;s.reason='rest'}
  else{s.goal=id;s.reason='stay'}
 }
 // Let the resting cat breathe and glance around before the next
 // activity without changing its stance, moving the floor or repeating
 // a gesture such as a yawn.
 function linger(s){
  const base=rest(s.pose),name='calm'+pad(base);
  if(!shared&&s.auto&&!s.rub&&!s.clip.rub&&s.settle>2800&&[1,2,6].includes(base)&&usable(s,name)){
   s.quiet={name,from:base,to:base,quiet:true};
   s.afterRest=Math.max(0,s.settle-3400);
   s.settle=Math.min(600,s.afterRest);s.afterRest-=s.settle
  }
 }
 // Each direction has its own turn, paw sequence and stop.
 function stride(s,at){
  const stage=s.command.stage;
  if(!stage||shared||cfg.floorMotion===false)return idle(3);
  const d=s.finish?.depth??s.depth;
  const w=1.10*stage.factor(d),step=.60*stage.factor(d),left=at-stage.min,right=stage.max-at;
  let way=s.reason==='request'&&s.command.way||s.heading||-1;
  const available=way<0?left:right,other=way<0?right:left;
  // A person may direct a shorter walk. Automatic walks turn only when
  // the remaining floor cannot fit the recorded steps.
  const need=s.reason==='request'&&s.command.way?step:w;
  if(available<need-.0001&&other>available+.0001)way=-way;
  if(!usable(s,'m03r'))way=-1;
  const name=way>0?'m03r':'m03',room=way<0?left:right;
  const short=room<w-.0001&&usable(s,name+'s');
  return {...idle(3),name:name+(short?'s':''),way,short}
 }
 function next(s){
  const at=s.clip.to,paths=routes(s,at);
  if(s.quiet&&usable(s,s.quiet.name))return s.quiet;
  if(s.rub){
   const r=rest(at),name='rub'+pad(r);
   if(r===5&&usable(s,'t0506'))return {from:5,to:6,name:'t0506'};
   if([1,2,6].includes(r)&&usable(s,name))return {from:r,to:r,name,rub:true};
   s.rub=false
  }
  if(!paths.has(s.goal)||!usable(s,loop(s.goal))){
   s.goal=s.auto?pick(s,at):at;s.reason='recovery';s.brief=false;
   if(!usable(s,loop(s.goal)))s.goal=enabled.find(i=>paths.has(i)&&usable(s,loop(i)));
   if(s.goal==null)return null
  }
  // A travel request at its physical limit resolves to a calm stand instead of walking in place.
  const atDepth=s.finish?.depth??s.depth;
  if(!shared&&has(2)&&usable(s,'m02')&&paths.has(2)&&((s.goal===11&&atDepth>.96)||(s.goal===12&&atDepth<-.96)))s.goal=2;
  if(s.goal===3&&rest(at)===rest(3))return stride(s,s.finish?.drift??s.drift);
  const to=paths.get(s.goal);
  return shared||rest(at)===rest(s.goal)?idle(s.goal):{from:rest(at),to,name:edge(rest(at),to)}
 }
 const library=window.MumuMedia;
 function path(name){
  const src=new URL(root+name+'.mp4',location.href);
  if(/^https?:$/.test(src.protocol))src.searchParams.set('v',version);
  return src.href
 }
 let warmSlot=null;
 // A frame slot shares the same route/gesture logic as a video slot. No
 // media element, decoder startup, alpha readback or allocations at a cut.
 // Keep the original 30 Hz contact / sound timeline. Subdivide each run
 // of held exposures once, including one-tick gestures. Never insert a
 // transition across a cut, and leave the last rest exposure intact.
 const schedules=new WeakMap();
 function exposureTiming(keys){
  if(schedules.has(keys))return schedules.get(keys);
  const mid=new Int32Array(keys.length*2).fill(-1);
  for(let start=0,end;start<keys.length;start=end){
   end=start+1;
   while(end<keys.length&&keys[end]===keys[start])end++;
   if(end<keys.length)mid.fill(keys[end],start+end,2*end)
  }
  schedules.set(keys,mid);
  return mid
 }
 function frameSlot(clip,keys){
  const clock={duration:keys.length/30,currentTime:0,playbackRate:1,paused:true,
   pause(){this.paused=true},play(){this.paused=false}};
  library.warm(keys);
  return {clip,keys,mid:exposureTiming(keys),video:clock,meta:{},fps:30,lastRead:-Infinity,head:true}
 }
 function show(s,slot,tick){
  const index=tick>>1,key=slot.keys[index],next=slot.mid[tick];
  if(s.frameKey!==key||s.nextKey!==next||!s.painted){
   library.paint(s.ctx,key,next<0?null:next);
   s.top=(library.frames[key][6]+library.frames[next<0?key:next][6])/(2*library.width);
   s.frameKey=key;s.nextKey=next;s.painted=true;s.serial=(s.serial||0)+1
  }
  slot.lastRead=slot.video.currentTime;slot.drew=true;slot.index=index
 }
 function make(clip){
  if(warmSlot?.clip.name===clip.name){
   const slot=warmSlot;warmSlot=null;
   if(!slot.error){slot.clip=clip;return slot}
   close(slot)
  }
  if(library.ready&&library.cuts[clip.name])return frameSlot(clip,library.cuts[clip.name]);
  const video=document.createElement('video'),meta=cfg.clips?.[clip.name]||{};
  const slot={clip,video,meta,decoded:-1,ticks:0,lastRead:-Infinity,
   fps:clamp(Number(meta.fps||cfg.fps)||30,1,120)};
  video.preload='auto';video.playsInline=true;video.muted=true;video.defaultMuted=true;
  video.disablePictureInPicture=true;video.disableRemotePlayback=true;
  for(const attr of ['muted','playsinline','webkit-playsinline'])video.setAttribute(attr,'');
  video.setAttribute('aria-hidden','true');video.tabIndex=-1;
  video.style.cssText='position:fixed;top:0;left:0;width:2px;height:1px;opacity:0;pointer-events:none;z-index:-1';
  document.body.appendChild(video);
  const local=library?.source(clip.name);
  video.onerror=()=>{
   if(slot.closed)return;
   if(local&&video.src===local&&!slot.drew){
    library.fallback(clip.name);
    slot.requested=false;slot.blocked=false;slot.error=false;
    video.src=path(clip.name);video.load();return
   }
   slot.error=true
  };
  video.src=local||path(clip.name);video.load();
  return slot
 }
 function close(slot){
  if(!slot||slot.closed)return;
  const v=slot.video;
  slot.closed=true;slot.head=null;v.onerror=null;
  if(slot.keys)return;
  if(slot.token!=null)v.cancelVideoFrameCallback?.(slot.token);
  try{v.pause();v.removeAttribute('src');v.load()}catch{}
  v.remove()
 }
 function stop(){
  close(warmSlot);warmSlot=null;
  if(!active)return;
  close(active.current);close(active.upcoming);
  active.packed.width=active.packed.height=0;
  active=null
 }
 function play(slot){
  if(!slot||slot.closed||slot.error||slot.requested||slot.blocked||!slot.video.paused||slot.video.ended)return;
  slot.requested=true;
  const rejected=e=>{
   slot.requested=false;
   if(slot.closed||e?.name==='AbortError')return;
   if(e?.name==='NotAllowedError')slot.blocked=true;
   else slot.error=true
  };
  try{
   const p=slot.video.play();
   if(p?.then)p.then(()=>{slot.requested=false},rejected);
   else slot.requested=false
  }catch(e){rejected(e)}
 }
 function prepare(s){
  const clip=next(s);
  if(s.upcoming?.clip.name===clip?.name)return;
  close(s.upcoming);s.upcoming=clip?make(clip):null;
  s.waiting=null
 }
 function cue(s,command,auto){
  s.quiet=null;s.afterRest=0;
  const changed=auto!==s.auto;
  s.auto=auto;
  if(command!==s.command){
   s.settle=0;s.sleepLoops=0;s.continuation=false;s.calm=0;s.command=command;
   s.rub=!!command.rub;
   if(s.current?.video)s.current.video.playbackRate=s.current.keys&&!s.idle?1.32:1;
   if(s.rub){
    s.first=false;s.missing.clear();s.reason='request';s.brief=false;s.exitAt=Infinity;
    // Finish the gesture already under way. Keep a single pending caress.
    const v=s.current.video,t=v.currentTime,left=v.duration-t;
    if(!s.clip.rub){
     const restTime=({calm01:.36,calm02:.33,calm06:.30,m01:.185,m02:.145,m04:.11,m05:2.02,m06:.24,m07:.12,m08:.14,m09:.11,m10:.088,m13:.18,m14:.18,m15:.18,m16:.18})[s.clip.name];
     if(restTime&&t<restTime-.028)s.exitAt=t+.012;
     if(s.clip.name==='m05')s.exitAt=t+.03;
     if(left>.4)v.playbackRate=Math.min([3,11,12].includes(s.pose)?1.55:2.15,Math.max(1,left/.46))
    }
   }else if(has(command.index)){
    // A deliberate new tap can retry a clip that failed during an earlier load.
    s.missing.clear();

    s.first=false;s.goal=command.index;s.reason='request';s.brief=!!command.brief;
    if(s.idle&&(command.leave||s.pose!==s.goal))s.current.video.playbackRate=command.leave?1.55:1.35;
    s.exitAt=Infinity;
    if(s.clip.quiet){
     const t=s.current.video.currentTime;
     if(s.current.video.duration-t>.9)s.current.video.playbackRate=1.35;
     const [a,b,c]=({calm01:[11,50,61],calm02:[10,45,61],calm06:[9,64,76]})[s.clip.name];
     if(t*30<a-1)s.exitAt=t+.01;
     else if(t*30<c-1)s.exitAt=Math.max(t+.01,b/30)
    }
    if(s.idle&&s.pose!==s.goal&&Array.isArray(s.current.meta.exits)){
     const now=s.current.video.currentTime;
     for(const t of s.current.meta.exits){
      if(Number.isFinite(t)&&t>now+.02)s.exitAt=Math.min(s.exitAt,t)
     }
    }
   }
  }else if(changed&&s.reason!=='request'){
   s.settle=0;s.sleepLoops=0;s.continuation=false;s.calm=0;
   if(s.idle)dwell(s);
   else if(!s.auto){s.goal=s.clip.to;s.reason='stay'}
  }
  prepare(s)
 }
 function setTravel(s){
  const id=s.pose;
  s.finish=null;s.start={depth:s.depth,drift:s.drift};
  if(!s.idle||cfg.floorMotion===false||s.current.meta.floorMotion===false)return;
  const stage=s.command.stage;
  const bound=x=>stage?clamp(x,stage.min,stage.max):x;
  if(id===11)s.finish={depth:Math.min(1,s.depth+1.08),drift:bound(s.drift+.108)};
  if(id===12)s.finish={depth:Math.max(-1,s.depth-1.08),drift:bound(s.drift-.196)};
  if(id===3){
   const way=s.clip.way||-1;
   const length=(s.clip.short ? .60 : 1.10)*(stage?stage.factor(s.depth):1);
   const end=bound(s.drift+way*length);
   s.finish={depth:s.depth,drift:end};
   s.heading=way
  }
 }
 // Only the camera/ground coordinates are interpolated. Never morph pixels.
 const contact={"m12":[0,0,0,0.015,0.015,0.125,0.125,0.125,0.125,0.277,0.277,0.4,0.4,0.4,0.4,0.575,0.575,0.785,0.785,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  "m11":[0,0,0,0.018,0.018,0.15,0.15,0.21,0.21,0.21,0.22,0.22,0.323,0.323,0.488,0.488,0.55,0.55,0.55,0.55,0.55,0.56,0.56,0.831,0.831,0.983,0.983,0.983,1,1,1,1],
  "m03":[0,0.0000824,0.0005881,0.0013025,0.0024076,0.0036843,0.0051927,0.0070387,0.0093358,0.0119284,0.0148979,0.0188603,0.0242424,0.030303,0.0343804,0.0383675,0.0425757,0.0495868,0.0619835,0.0797806,0.1060084,0.1286772,0.1481399,0.1666277,0.1841861,0.2053403,0.2312173,0.2545455,0.2720198,0.2873393,0.3030303,0.319649,0.3365006,0.354235,0.373784,0.3961775,0.4189964,0.4393939,0.4567834,0.4720928,0.4846075,0.4946924,0.5054545,0.5169697,0.534326,0.5605538,0.5832227,0.6026853,0.6211732,0.6387316,0.6598857,0.6857628,0.7090909,0.7265653,0.7418847,0.7575758,0.7741945,0.7910461,0.8087805,0.8283295,0.850723,0.8735419,0.8939394,0.9113289,0.9266383,0.939617,0.9506299,0.9573546,0.9616093,0.9656196,0.969697,0.9757576,0.9811397,0.9851021,0.9880716,0.9906642,0.9929613,0.9948073,0.9963157,0.9975924,0.9986975,0.9994119,0.9999176,1],
  "m03r":[0,0.0000311,0.000207,0.0003901,0.0006061,0.001008,0.0013588,0.0016667,0.0024242,0.0033333,0.0041108,0.0050527,0.0063636,0.0087879,0.0121212,0.0166667,0.0227273,0.030303,0.0378788,0.0424072,0.0514116,0.0710333,0.093219,0.1190961,0.1424242,0.1598986,0.1752181,0.1909091,0.2075278,0.2243794,0.2421138,0.2616628,0.2840563,0.3068752,0.3272727,0.3446622,0.3599716,0.3724863,0.3825712,0.3933333,0.4048485,0.4222048,0.4484326,0.4711015,0.4905641,0.5090519,0.5266104,0.5477645,0.5736416,0.5969697,0.6144441,0.6297635,0.6454545,0.6620733,0.6789249,0.6966593,0.7162082,0.7386018,0.7614207,0.7818182,0.7992077,0.8145171,0.8270317,0.8371166,0.8478788,0.8593939,0.8767503,0.9029781,0.926666,0.9481666,0.9576227,0.9621212,0.969697,0.9772727,0.9833333,0.9878788,0.9912121,0.9936364,0.9949473,0.9958892,0.9966667,0.9975758,0.9983333,0.9986412,0.998992,0.9993939,0.9996099,0.999793,0.9999689,1],
  "m03s":[0,0.000151,0.0010781,0.002388,0.0044139,0.0067545,0.00952,0.0129043,0.0171156,0.0218688,0.0273127,0.0345773,0.0444444,0.0555556,0.0630307,0.0703404,0.0780554,0.0909091,0.1136364,0.1462644,0.1943487,0.2359083,0.2715898,0.3054841,0.3376746,0.3764571,0.4238984,0.4666667,0.498703,0.5267887,0.5555556,0.5860232,0.6169178,0.6494309,0.6852707,0.7263255,0.7681601,0.8055556,0.8374363,0.8655035,0.8892978,0.9094881,0.9218168,0.929617,0.9369693,0.9444444,0.9555556,0.9654227,0.9726873,0.9781312,0.9828844,0.9870957,0.99048,0.9932455,0.9955861,0.997612,0.9989219,0.999849,1],
  "m03rs":[0,0.000057,0.0003795,0.0007153,0.0011111,0.0018479,0.0024912,0.0030556,0.0044444,0.0061111,0.0075364,0.0092634,0.0116667,0.0161111,0.0222222,0.0305556,0.0416667,0.0555556,0.0694444,0.0777465,0.0942547,0.1302277,0.1709016,0.2183429,0.2611111,0.2931474,0.3212331,0.35,0.3804677,0.4113623,0.4438753,0.4797151,0.5207699,0.5626045,0.6,0.6318807,0.6599479,0.6828915,0.7013805,0.7211111,0.7422222,0.7740421,0.8221264,0.8655543,0.9049722,0.9223083,0.9305556,0.9444444,0.9583333,0.9694444,0.9777778,0.9838889,0.9883333,0.9907366,0.9924636,0.9938889,0.9955556,0.9969444,0.9975088,0.9981521,0.9988889,0.9992847,0.9996205,0.999943,1]};
 const exposures={calm01:"11111111111122233334444555555555555555566667777888999999999999aaabbbbbccccccccccdddddeeeffffffffffff",
  calm02:"1111111111122223333344444444444444445555566667777777777777777788889999aaaabbbbbbbbbbbbccccddddeeeeffffffffff",
  calm06:"11111111112222233334444455556667777777777778889999aaaaabbbbcccccdddddddddddddeeeeffffffffffgggghhhhhhhhhh",
  "m01":"11111112233445566778899aabbccddeefffffgggggghhiijjkkllmmnnooppqqrrsstttt",
  "m02":"111112233445566778899aabbccddddeeeeffffgggghhiijjkkllmmnnooppqqrrsstttttt",
  "m03":"1122334455667899aabbccddeefffggghhhhiiijjkkllmmnnoopppqqqrrrrsssttuuvvwxyyzz00112233",
  "m04":"111122334566778899aabbccddeeeeffffgggghhiijjkkllmmnnooppqqrrssss",
  "m05":"111111222222222333333333444444444444444444555555555666666666777777777",
  "m06":"111111112223334445556667777777888999aaabbbcccddddddd",
  "m07":"11112233456789abcddeefffgggggg",
  "m08":"1111122345677889abccddeeffgghhhhh",
  "m09":"11112233445566778899aabbccdddddeeeeefffffggggghhiijjkkllmmnnooppqqrrsstttt",
  "m10":"111223344556789aabbccddeeeeffffgggghhhhiiijjjkkllmmnnopqrssttuuvvwwww",
  "m11":"111223344455667788899aabbcccdddd",
  "m12":"1112233445566778899aaaaaaabbccddeeffgghhiijjkkllmmmnnn",
  "t0102":"11122334455678899aabbccddeee",
  "t0201":"11122334455667789aabbccddeee",
  "t0106":"11122334456778899aabbcccdddeee",
  "t0601":"11122233344556677889abbccddeee",
  "t0605":"1112223344555666777888999aaabbbccccdddd",
  "t0506":"11112222333444555666777888999aabbcccddd",
  "rub01":"1122334445566777888999aabbccddeeffggg",
  "rub02":"1122334445556666777888999aaabbccc",
  "rub06":"112233445566778889999aaabbccddeeffggg",
  "m03r":"1122344567889abcdefgghhiiijjjkkkklllmmnnooppqqrrssstttuuuuvvvwwxxyyzz001234567889abccdeeff",
  "m03s":"1122334455667899aabbccddeefffggghhhhiiijjkkllmnooppqqrrsstt",
  "m03rs":"1122344567889abcdefgghhiiijjjkkkklllmmnnooppqqrstuvwxyyz012234455",
  "m13":"11111122233445566778889999aaaabbbccddeeeffffggghhhhhh",
  "m14":"1111112233445556667778899aabbccdddeefffgghhiijjkklllmmmnnnooppqqqqqq",
  "m15":"111111223334445566677788999aaabbbccdddeeefffgghhhiiijjkkklllmmnnnooopppqqrrrssstttuuvvwwwwww",
  "m16":"1111112233445566778899aabbcccdddeeefffgggghhhhiijjjkkkllmmmnnoopppqqqqrrrssttuuvvwwxxyyzz0011223344555555"};
 // Ease distance changes around each planted paw, with a centered
 // four-frame window. The motion is stationary before/after the steps.
 for(const key of ['m11','m12']){
  const path=contact[key],first=path.findIndex(k=>k>0)-1,last=path.indexOf(1)+1;
  contact[key]=path.map((v,i)=>{
   if(i<=first||i>=last)return v;
   let sum=0;
   for(let j=-2;j<=2;j++)sum+=path[clamp(i+j,0,path.length-1)]*(3-Math.abs(j));
   return sum/9
  })
 }
 function travel(s,t,duration){
  if(!s.finish||!(duration>0))return;
  const path=contact[s.clip.name];if(!path)return;
  const sample=clamp(Math.floor(t*s.current.fps+.0001),0,path.length-1);
  let k=path[sample];s.sample=sample;
  if(sample+1<path.length){
   k+=(path[sample+1]-k)*clamp(t*s.current.fps-sample,0,1)
  }
  s.depth=s.start.depth+(s.finish.depth-s.start.depth)*k;
  s.drift=s.start.drift+(s.finish.drift-s.start.drift)*k
 }
 function read(s,slot){
  const v=slot.video,original=v.videoHeight;
  const n=original===768&&s.command.stage?.light?512:original;
  if(v.seeking||v.readyState<2||!n)return null;
  if(original>1536||v.videoWidth!==2*original){slot.error=true;return null}
  const input=s.input;
  if(s.packed.height!==n){s.packed.width=n*2;s.packed.height=n}
  input.drawImage(v,0,0,n*2,n);
  const image=input.getImageData(0,0,n*2,n),data=image.data,stride=n*4;
  let top=n,visible=0;
  for(let row=0;row<n;row++){
   const end=(row*2+1)*stride;
   for(let i=end-stride,j=end;i<end;i+=4,j+=4){
    const alpha=(data[j]+data[j+1]*2+data[j+2]+2)>>2;
    if(alpha<=5){data[i+3]=0;continue}
    visible++;if(alpha>166&&row<top)top=row;
    if(alpha>=251)continue;
    const gain=255/alpha;
    data[i]*=gain;data[i+1]*=gain;data[i+2]*=gain;data[i+3]=alpha
   }
  }
  if(visible<n*n*.005)return null;
  return {image,n,top:clamp(top/n,0,.53)}
 }
 function display(s,frame){
  if(!frame)return;
  const {image,n,top}=frame;
  const c=s.ctx.canvas;
  if(c.width!==n||c.height!==n)c.width=c.height=n;
  s.ctx.putImageData(image,0,0,0,0,n,n);
  s.top=top;s.painted=true;s.serial=(s.serial||0)+1;
  s.current.drew=true;s.current.decoded=s.current.ticks;s.current.lastRead=s.current.video.currentTime
 }
 function start(s,slot,now,restore=false){
  const old=s.current;
  if(slot===s.upcoming)s.upcoming=null;
  s.current=slot;s.clip=slot.clip;
  const {from,to}=s.clip,v=slot.video;
  if(s.clip.rub)s.rub=false;
  if(s.rub&&from!==to)v.playbackRate=1.75;
  else if(s.command.fromStand&&from!==to)v.playbackRate=1.32;
  s.idle=from===to;s.waiting=null;s.lastProgress=now;s.lastTime=-1;s.exitAt=Infinity;
  s.sample=0;s.settle=0;s.restAt=null;s.quiet=null;
  if(s.clip.quiet){
   s.finish=null;s.pose=to;s.settle=s.afterRest||0;s.afterRest=0
  }else if(s.idle&&!restore){
   s.pose=to;setTravel(s);setRhythm(s);
   s.beats=to===3?0:(s.beats||0)+(s.reason==='repeat'?0:1);
   s.bag=s.bag.filter(i=>i!==to);
   if(to!==fallback)s.first=false;
   if(s.reason!=='request')s.brief=false;
   dwell(s);linger(s)
  }else if(!restore)s.finish=null;
  if(v.requestVideoFrameCallback){
   const tick=(stamp,metadata)=>{if(!slot.closed){slot.mediaTime=metadata?.mediaTime;slot.ticks++;slot.token=v.requestVideoFrameCallback(tick)}};
   slot.token=v.requestVideoFrameCallback(tick)
  }
  if(slot.keys){
   s.frameAt=now;
   show(s,slot,0)
  }else if(slot.head){display(s,slot.head);slot.head=null}
  close(old);
  if(!s.paused&&!slot.seek)play(slot);
  prepare(s)
 }
 function pause(s){
  if(!s||s.paused)return;
  s.paused=true;
  s.current?.video.pause();s.upcoming?.video.pause()
 }
 function resume(s,now){
  s.paused=false;s.frameAt=now;s.lastProgress=now;if(s.restAt!=null)s.restAt=now;
  if(s.waiting!=null)s.waiting=now;
  if(s.current&&!s.current.seek)play(s.current);
  if(s.upcoming?.waking)play(s.upcoming)
 }
 function prime(s,now){
  const q=s.upcoming;
  if(!q)return;
  if(q.keys)return;
  // Decode the next first frame while the current video is running. Even on
  // WebKit, a slow next video cannot clear the already painted canvas.
  if(!q.head&&!q.error&&q.video.readyState>=2&&(!q.check||now>=q.check)){
   q.check=now+80;
   q.head=read(s,q);
   // An empty matte may be transient while WebKit initializes. If playback
   // still shows empty samples, skip that broken clip instead of freezing.
   if(!q.head&&q.waking&&!q.video.seeking&&q.video.currentTime>0)q.error=true
  }
  if(q.error||s.waiting!=null&&!q.head&&!q.blocked&&now-s.waiting>9500){
   s.missing.add(q.clip.name);
   close(q);s.upcoming=null;s.waiting=null;prepare(s)
  }
 }
 function boundary(s,now,early){
  const q=s.upcoming;
  if(!q)return;
  if(q.head){
   start(s,q,now);
   return
  }
  if(early)return;
  // iOS may defer preloading until play() is called. Keep the old frame
  // visible while the second element wakes up and supplies valid pixels.
  if(s.waiting==null){s.waiting=now;s.current.video.pause()}
  q.waking=true;play(q)
 }
 function recover(s,now){
  const slot=s.current;
  if(!slot.drew&&!s.painted){
   s.missing.add(slot.clip.name);
   const id=enabled.find(i=>usable(s,loop(i)));
   if(id){
    close(s.upcoming);s.upcoming=null;
    start(s,make(idle(id)),now);
    return
   }
  }
  if(slot.drew&&!slot.retried){
   close(slot);
   const fresh=make(slot.clip);
   fresh.retried=true;fresh.seek=slot.lastRead>0?slot.lastRead:0;
   start(s,fresh,now,true);
   return
  }
  // A missing current file cannot justify jumping to an unrelated still.
  // Stay on the last displayed frame and allow a network or touch retry.
  s.failed=!s.painted;s.suspended=true;
  slot.video.pause()
 }
 function advanceFrames(s,now){
  // Advance only by visible time. Preserve sub-frame remainder across a
  // boundary. The previous last and next first indices are the same key.
  let dt=clamp((now-s.frameAt)/1000,0,.080);
  s.frameAt=now;
  for(let step=0;step<3;step++){
   const slot=s.current,clock=slot.video,q=s.upcoming;
   if(clock.paused)return;
   const wake=slot.clip.name==='m05'&&q?.clip.name==='t0506'&&(s.rub||s.command.leave||s.reason==='request');
   const limit=wake?clock.currentTime:Math.min(s.exitAt,clock.duration);
   const until=Math.max(0,(limit-clock.currentTime)/clock.playbackRate);
   clock.currentTime=Math.min(limit,clock.currentTime+dt*clock.playbackRate);
   const i=Math.min(slot.mid.length-1,Math.floor(clock.currentTime*60+.00001));
   show(s,slot,i);
   if(dt+.000001<until||!q?.keys)return;
   if(s.settle>0&&s.auto&&s.reason!=='request'){
    s.settle=Math.max(0,s.settle-dt*1000);
    if(s.settle>0)return
   }
   dt=Math.max(0,dt-until);
   start(s,q,now);
   if(dt<.000001)return
  }
 }
 function advance(s,now){
  if(s.current.keys){advanceFrames(s,now);return}
  const q=s.current,v=q.video,t=v.currentTime,duration=v.duration;
  if(q.blocked)return;
  if(q.error){recover(s,now);return}
  if(q.seek&&v.readyState>=1){
   v.currentTime=q.seek;q.seek=0;play(q);return
  }
  if(t!==s.lastTime){s.lastProgress=now;s.lastTime=t}
  if(!v.ended&&now-s.lastProgress>10000){recover(s,now);return}
  // The asleep loop has no foot movement. As soon as the wake-up shot has decoded, start it.
  if((s.rub||s.command.leave)&&q.clip.name==='m05'&&s.upcoming?.clip.name==='t0506'&&s.upcoming.head){
   boundary(s,now,true);return
  }
  const marked=q.meta.duplicateLast&&Number.isFinite(duration)&&t>=duration-1/q.fps-.0001;
  const atEnd=v.ended||marked;
  const early=!atEnd&&s.reason==='request'&&t+.001>=s.exitAt;
  if(early){
   const exit=s.exitAt;
   s.exitAt=Infinity;
   // An unavailable early exit is skipped, never cut through the next beat.
   if(s.upcoming?.head&&t<=exit+1/q.fps&&t<=q.lastRead+2/q.fps){
    travel(s,t,duration);boundary(s,now,true);return
   }
  }
  if(atEnd&&q.drew){
   if(s.settle>0&&s.auto&&s.reason!=='request'){
    if(s.restAt==null){
     s.restAt=now;
     if(!q.held){q.held=true;display(s,read(s,q))}
     travel(s,duration,duration)
    }
    s.settle=Math.max(0,s.settle-clamp(now-s.restAt,0,120));s.restAt=now;
    if(s.settle>0)return
   }
   if(!s.upcoming?.head&&!q.held){
    q.held=true;
    display(s,read(s,q))
   }
   travel(s,duration,duration);boundary(s,now,false);return
  }
  if(!q.seek&&!v.ended&&v.paused&&!v.seeking)play(q);
  const pts=Number.isFinite(q.mediaTime)&&Math.abs(q.mediaTime-t)<.12?q.mediaTime:t;
  // The picture may be held for two exposures. Leave it on the canvas
  // while still tracking the video clock on every animation update.
  if(q.drew&&s.finish&&!q.seek&&!v.seeking){
   travel(s,clamp(t,pts,pts+1/q.fps),duration)
  }
  if(!q.seek&&(q.decoded!==q.ticks||Math.abs(t-q.lastRead)>(q.mediaTime!=null?3:.95)/q.fps)){
   const table=!shared&&exposures[q.clip.name];
   const step=table&&table[Math.floor(pts*q.fps+.0001)];
   if(q.drew&&step&&Math.abs(q.lastRead-t)<.1&&step===q.exposure&&q.light===s.command.stage?.light){
    q.decoded=q.ticks;q.lastRead=t;

    return
   }
   const decoded=read(s,q);
   if(decoded){
    display(s,decoded);
    q.exposure=step;q.light=s.command.stage?.light;
    travel(s,clamp(t,pts,pts+1/q.fps),duration)
   }
  }
  if(v.ended&&!q.drew)recover(s,now)
 }
 // Start the first decoder while the cat is still turning or walking.
 // No autoplay, and at most one standby element when there is no active film.
 function opening(id,rub){
  if(rub)return {from:2,to:2,name:'rub02',rub:true};
  const to=rest(id)===2?null:routes({missing:new Set()},2).get(id);
  return to?{from:2,to,name:edge(2,to)}:idle(id)
 }
 function warm(id,rub=false){
  if(active||!has(id))return;
  const clip=opening(id,rub);
  if(warmSlot?.clip.name===clip.name)return;
  close(warmSlot);warmSlot=null;
  if(library.ready||location.protocol==='file:'){
   try{warmSlot=make(clip)}catch{}
  }
 }
 function frame(ctx,command,automatic,hold,now=performance.now()){
  if(active&&active.ctx!==ctx)stop();
  if(!active){
   if(!enabled.length)return null;
   const packed=document.createElement('canvas'),id=command.standingRub?2:command.rub?1:has(command.index)?command.index:fallback;
   const s=active={ctx,packed,input:packed.getContext('2d',{willReadFrequently:true,alpha:false}),
    pose:id,goal:id,command,auto:automatic,reason:'request',first:true,bag:enabled.slice(),missing:new Set(),
    depth:command.depth??0,drift:command.drift??0,heading:command.heading||-1,painted:false,brief:!!command.brief,paused:document.hidden||hold};
   if(!library.ready&&(!s.input||!document.createElement('video').canPlayType('video/mp4'))){s.failed=true;return s}
   try{
    const first=command.rub?{from:1,to:1,name:'rub01',rub:true}:
     command.fromStand?opening(id,command.standingRub):id===3?stride(s,s.drift):idle(id);
    if(warmSlot&&warmSlot.clip.name!==first.name){close(warmSlot);warmSlot=null}
    start(s,make(first),now)
   }catch{s.failed=true}
  }
  const s=active;
  if(s.failed||s.suspended)return s;
  if(document.hidden||hold){pause(s);return s}
  try{
   if(s.paused)resume(s,now);
   if(s.command!==command||s.auto!==automatic)cue(s,command,automatic);
   if(command.stage&&s.stageVersion!==command.stage.revision){
    s.stageVersion=command.stage.revision;
    if(s.upcoming?.clip.to===3)prepare(s)
   }
   prime(s,now);advance(s,now)
  }catch{
   s.failed=!s.painted;s.suspended=true;
   pause(s)
  }
  return s
 }
 function retry(){
  const s=active;
  if(!s||document.hidden)return;
  if(s.failed){const {ctx,command,auto}=s;stop();frame(ctx,command,auto,false);return}
  if(s.suspended){
   s.suspended=false;s.paused=false;s.missing.clear();
   close(s.current);
   const q=make(s.clip);q.seek=Math.max(0,s.current.lastRead);
   start(s,q,performance.now(),true);return
  }
  if(s.paused)return;
  for(const q of [s.current,s.upcoming]){
   if(q?.blocked){
    s.lastProgress=performance.now();
    if(s.waiting!=null)s.waiting=s.lastProgress;
    q.blocked=false;play(q)
   }
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(active)});
 window.addEventListener('pagehide',()=>pause(active));
 window.addEventListener('pointerdown',retry,{capture:true,passive:true});
 window.addEventListener('online',retry);
 window.DuckFilm={frame,stop,warm,preload:update=>library.preload(path,update),pause:()=>pause(active),enabled,has};
})();
