// Short, original 24 kHz mono foley clips. Cache decoded samples on the
// unlocked game mixer, independently from meows, music and their fades.
(()=>{
 'use strict';
 const clips=window.MumuFX,bank=new WeakMap(),players=new Map(),last=new Map();
 function prime(ctx){
  if(!ctx||!clips||bank.has(ctx))return;
  const sounds=new Map(),live=new Set();
  for(const [key,encoded] of Object.entries(clips)){
   const src=atob(encoded),count=(src.length-44)/2;
   const b=ctx.createBuffer(1,count,24000),s=b.getChannelData(0);
   for(let i=0,p=44;i<count;i++,p+=2)
    s[i]=(src.charCodeAt(p)|(src.charCodeAt(p+1)<<24>>16))/32768;
   sounds.set(key,b)
  }
  bank.set(ctx,{sounds,live})
 }
 function variation(key,list){
  const choices=list.filter(x=>x!==last.get(key));
  const sample=choices[Math.floor(Math.random()*choices.length)]||list[0];
  last.set(key,sample);return sample
 }
 const sounds={
  floor:['rug1','rug2'],table:['oak1','oak2'],sofa:['couch1','couch2'],
  ball:['ball','ball2'],dig:['dig','dig2'],lick:['lick1','lick2','lick3']
 };
 function select(key,opt){
  if(opt.event==='bat')return key==='ball'?'tapbell':'paw';
  if(opt.event==='roll')return key+'roll';
  return sounds[key]?variation(key,sounds[key]):key
 }
 function play(ctx,out,kind,volume=1,opt={}){
  if(!clips||!Number.isFinite(volume)||volume<=0)return;
  const key=select(kind,opt),pan=Math.max(-1,Math.min(1,opt.pan||0));
  const pitch=(opt.event==='place'?1.10:1)*(1+(opt.hit||0)*.028)*(.972+Math.random()*.056);
  if(!clips[key])return;
  if(opt.direct){
   // The fallback player owns separate short clips, never callEl/songEl.
   // Do not queue delayed audio if the device refuses background autoplay.
   try{
    let el=players.get(key);
    if(!el){
     el=new Audio('data:audio/wav;base64,'+clips[key]);el.preload='auto';el.setAttribute('playsinline','');
     players.set(key,el)
    }
    if(!el.paused)el.pause();
    el.currentTime=0;el.volume=Math.min(1,volume);el.playbackRate=pitch;
    el.play()?.catch(()=>{})
   }catch{}
   return
  }
  if(ctx?.state!=='running'||!out)return;
  prime(ctx);
  const {sounds,live}=bank.get(ctx);
  if(live.size>=10)return;
  const src=ctx.createBufferSource(),gain=ctx.createGain(),stereo=ctx.createStereoPanner?.();
  src.buffer=sounds.get(key);src.playbackRate.value=pitch;
  gain.gain.value=Math.min(1.5,volume);
  src.connect(gain);
  if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(out)}
  else gain.connect(out);
  src.onended=()=>{live.delete(src);src.disconnect();gain.disconnect();stereo?.disconnect()};
  live.add(src);src.start()
 }
 play.prime=prime;
 play.stop=ctx=>{
  const cache=ctx&&bank.get(ctx);
  if(cache){for(const s of cache.live)s.stop();cache.live.clear()}
  for(const el of players.values())el.pause()
 };
 window.roomFoley=play
})();
