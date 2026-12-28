// Both the hosted game and the offline WKWebView use local MP3 audio.
// The primary mixer decodes the script packs (also works over file:).
// Compatibility mode hands the original files straight to the media player.
window.NekoClips={};
window.createRoomAudio=(prefs,notify)=>{
 'use strict';
 const packs=new Map(),buffers=new Map(),clips=window.NekoClips;
 const volume=x=>Number.isFinite(x)?Math.min(100,Math.max(0,x))/100:0;
 let ctx,cat,music,track,voice,pending,serial=0,active=false,lastCall=0,lastName='',lastAction=-1e6;
 let hidden=!!document.hidden,state='idle',attempt=0,watch,contextError=false;
 let songEl,callEl,stopCall,session,mediaTicket=0;
 let probe,clock,baseline=0;
 const samples=new Float32Array(1024);
 function signal(){
  if(!enabled()||state!=='ready')return false;
  if(prefs.direct)return [songEl,callEl].some(el=>el&&!el.paused&&el.currentTime>0);
  if(!probe)return false;
  probe.getFloatTimeDomainData(samples);
  return samples.some(v=>Math.abs(v)>.0005)
 }
 const wanted=()=>prefs.sound&&!!(volume(prefs.catVolume)||volume(prefs.musicVolume));
 const enabled=()=>active&&!hidden&&wanted();
 const level=(g,x)=>g.gain.setTargetAtTime(x,ctx.currentTime,.024);
 function report(next){
  if(state!==next){state=next;notify(next)}
 }
 function route(on){
  // Request the media output only while sound is enabled in the foreground.
  try{
   const a=window.navigator?.audioSession;
   if(!a)return;
   if(on&&session===undefined){const old=a.type;a.type='playback';session=old||'auto'}
   else if(!on&&session!==undefined){a.type=session;session=undefined}
  }catch{}
 }
 function load(key){
  if(clips[key])return Promise.resolve(clips[key]);
  if(!packs.has(key))packs.set(key,new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src=key+'.js'+(location.protocol==='file:'?'':'?v=10');
   const fail=()=>{script.remove();packs.delete(key);reject(Error(key))};
   script.onload=()=>{if(!clips[key])return fail();script.remove();resolve(clips[key])};
   script.onerror=fail;document.head.appendChild(script)
  }));
  return packs.get(key)
 }
 function decode(name){
  if(!buffers.has(name)){
   const next=load(name==='music'?'soundtrack':'voices').then(pack=>{
    const bin=atob(pack[name]),bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return ctx.decodeAudioData(bytes.buffer)
   }).catch(e=>{buffers.delete(name);throw e});
   buffers.set(name,next)
  }
  return buffers.get(name)
 }
 function silence(){
  serial++;clearTimeout(stopCall);
  if(callEl)callEl.pause();
  if(!voice)return;
  const old=voice;voice=null;
  old.fade.gain.cancelScheduledValues(ctx.currentTime);
  old.fade.gain.setTargetAtTime(0,ctx.currentTime,.018);
  old.sound.stop(ctx.currentTime+.085)
 }
 function failed(){
  if(!enabled())return;
  clearTimeout(watch);clearTimeout(clock);contextError=true;report('blocked')
 }
 function check(){
  if(!enabled()||contextError||state!=='starting')return;
  if(prefs.direct){
   if(prefs.musicVolume&&(!songEl||songEl.paused||songEl.readyState<2))return;
   if(!prefs.musicVolume&&(!callEl||callEl.paused||callEl.readyState<2))return
  }else{
   if(ctx?.state!=='running'||(prefs.musicVolume&&!track))return;
   if(ctx.currentTime<=baseline){
    clearTimeout(clock);clock=setTimeout(check,90);return
   }
  }
  clearTimeout(watch);report('ready')
 }
 function monitor(){
  clearTimeout(watch);contextError=false;
  const token=++attempt;
  report('starting');
  watch=setTimeout(()=>{if(token===attempt&&state==='starting')failed()},8000);
  return token
 }
 function media(name){
  const el=new Audio('sounds/'+name+'.mp3');
  el.setAttribute('playsinline','');el.preload='auto';return el
 }
 function directMusic(song){
  if(!song){mediaTicket++;songEl?.pause();return}
  if(!songEl){songEl=media('music');songEl.loop=true}
  songEl.volume=song*.94;
  if(!songEl.paused){check();return}
  const ticket=++mediaTicket;
  songEl.onplaying=check;
  songEl.onerror=()=>{if(ticket===mediaTicket)failed()};
  songEl.play()?.then(check,()=>{if(ticket===mediaTicket)failed()})
 }
 function directCall(name,duration){
  const ticket=serial;
  if(!callEl)callEl=media(name);
  else{callEl.src='sounds/'+name+'.mp3'}
  const el=callEl;
  el.volume=volume(prefs.catVolume)*.94;
  el.onplaying=()=>{
   if(ticket!==serial)return;
   check();
   if(duration)stopCall=setTimeout(()=>{if(ticket===serial)el.pause()},duration*1000)
  };
  el.onerror=()=>{if(ticket===serial)failed()};
  el.play()?.then(check,()=>{if(ticket===serial)failed()})
 }
 function rest(){
  window.roomFoley?.stop?.(ctx);
  attempt++;mediaTicket++;clearTimeout(watch);clearTimeout(clock);
  silence();songEl?.pause();
  if(ctx&&ctx.state!=='closed'){
   cat.gain.cancelScheduledValues(ctx.currentTime);cat.gain.value=0;
   music.gain.cancelScheduledValues(ctx.currentTime);music.gain.value=0;
   ctx.suspend().catch(()=>{})
  }
  route(false);report('idle')
 }
 function mix(){
  if(!enabled()){if(active)rest();return}
  const song=volume(prefs.musicVolume),calls=volume(prefs.catVolume);
  if(!calls){silence();window.roomFoley?.stop?.(ctx)}
  if(prefs.direct){
   if(callEl)callEl.volume=calls*.94;
   directMusic(song);return
  }
  if(!ctx)return;
  level(cat,calls*.94);level(music,song*.94);
  if(!song||pending||track)return;
  const owner=ctx;
  pending=decode('music').then(buffer=>{
   if(owner!==ctx||!enabled()||prefs.direct||!volume(prefs.musicVolume))return;
   const loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;
   loop.connect(music);loop.start();track=loop;check()
  }).catch(()=>{if(owner===ctx&&prefs.musicVolume)failed()}).finally(()=>{if(owner===ctx)pending=null})
 }
 function unlock(){
  if(!wanted()||hidden)return;
  if(enabled()&&state==='ready'&&(prefs.direct||ctx?.state==='running')){mix();return}
  active=true;route(true);
  const token=monitor();
  try{
   if(prefs.direct){mix();return}
   if(!ctx||ctx.state==='closed'){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){prefs.direct=true;mix();return}
    ctx=new AC();cat=ctx.createGain();music=ctx.createGain();
    probe=ctx.createAnalyser();probe.fftSize=samples.length;probe.connect(ctx.destination);
    cat.gain.value=music.gain.value=0;cat.connect(probe);music.connect(probe);
    const owner=ctx;
    ctx.onstatechange=()=>{
     if(ctx!==owner||!enabled()||prefs.direct)return;
     if(ctx.state==='running')check();
     else if(state==='ready')failed()
    }
   }
   // Start the graph in the tap handler itself, before any network or decode awaits.
   baseline=ctx.currentTime;
   if(ctx.state!=='running')ctx.resume().then(check,()=>{if(token===attempt)failed()});
   const kick=ctx.createBufferSource();
   kick.buffer=ctx.createBuffer(1,1,ctx.sampleRate);kick.connect(ctx.destination);kick.start();
   window.roomFoley?.prime?.(ctx);
   mix();check()
  }catch{failed()}
 }
 function switchPlayer(){
  active=false;rest();
  if(ctx){
   ctx.onstatechange=null;ctx.close().catch(()=>{});ctx=null;
   track=null;pending=null;buffers.clear()
  }
  prefs.direct=!prefs.direct;unlock()
 }
 function visibility(value){
  if(value===hidden)return;
  hidden=value;
  if(hidden){if(active)rest()}
  else if(active&&wanted()){
   if(prefs.direct&&!prefs.musicVolume){active=false;return}
   unlock()
  }
 }
 for(const event of ['pointerup','touchend','click','keydown'])document.addEventListener(event,e=>{
  if(e?.target?.closest?.('#sound,#startAudio,#mix,#dismissAudio'))return;
  if(wanted()&&(!active||state==='blocked'||state==='idle'||(!prefs.direct&&ctx?.state!=='running')))unlock()
 },{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>visibility(document.hidden));
 window.addEventListener('pagehide',()=>visibility(true));
 window.addEventListener('pageshow',()=>visibility(!!document.hidden));
 function bell(done){
  (done?[523,659,784,1047]:[523,784]).forEach((f,i)=>{
   const t=ctx.currentTime+.135*i,o=ctx.createOscillator(),g=ctx.createGain();
   o.frequency.value=f;g.gain.setValueAtTime(.0001,t);
   g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.54);
   o.connect(g);g.connect(cat);o.start(t);o.stop(t+.55)
  })
 }
 async function play(action='pet',preview=false){
  if(!enabled()||!volume(prefs.catVolume))return;
  if(!prefs.direct&&(action==='focus'||action==='end')){if(ctx){silence();bell(action==='end')}return}
  const purr=action==='pet'||action==='sleep',short=action==='touch'||action==='wake';
  const now=performance.now();
  if(!preview&&now-lastAction<(purr&&lastName==='purr'?1400:300))return;
  let key='purr';
  if(!purr){
   const pool=(short?[2,4]:action==='feed'?[1,3]:[1,2,3,4]).filter(i=>i!==lastCall);
   lastCall=pool[Math.floor(Math.random()*pool.length)];
   key='meow'+lastCall
  }
  silence();const ticket=serial;
  lastAction=now;lastName=key;
  try{
   const cap=purr?(action==='sleep'?7.9:3.25):0;
   if(prefs.direct){directCall(key,cap);return}
   const buffer=await decode(key);
   if(ticket!==serial||!enabled()||!volume(prefs.catVolume))return;
   const sound=ctx.createBufferSource(),fade=ctx.createGain(),t=ctx.currentTime;
   sound.buffer=buffer;sound.connect(fade);fade.connect(cat);
   const duration=Math.min(buffer.duration,cap||buffer.duration);
   fade.gain.setValueAtTime(0,t);
   fade.gain.linearRampToValueAtTime(1,t+(purr?.095:.012));
   fade.gain.setValueAtTime(1,t+duration-(purr?.48:.05));
   fade.gain.linearRampToValueAtTime(0,t+duration);
   voice={sound,fade};
   sound.onended=()=>{if(voice?.sound===sound)voice=null;fade.disconnect();sound.disconnect()};
   sound.start(t,0,duration);check()
  }catch{if(ticket===serial)failed()}
 }
 function scene(clip){
  if(!enabled()||state!=='ready'||performance.now()-lastAction<16000)return;
  if(clip==='m15')play('pet');
  else if(clip==='m04'||clip==='m08')play('touch')
 }
 function foley(kind,gain=1,options={}){
  if(!enabled()||!prefs.catVolume||state==='blocked')return;
  if(prefs.direct)window.roomFoley?.(null,null,kind,gain*volume(prefs.catVolume)*.94,{...options,direct:true});
  else if(ctx?.state==='running')window.roomFoley?.(ctx,cat,kind,gain,options)
 }
 return {foley,unlock,mix,play,scene,switchPlayer,signal,get state(){return state}}
};
