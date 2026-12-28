'use strict';
// The dial is stationary in room coordinates. Clock hands always use device
// time, independently of the room's animation rate and lighting preview.
window.makeWallClock=function(){
 const sheet=()=>{
  const el=document.createElement('canvas');
  el.width=el.height=512;
  const c=el.getContext('2d');
  c.translate(256,256);return c
 };
 const dial=sheet(),out=sheet(),turn=Math.PI*2;
 function disk(c,r,fill,x=0,y=0){
  c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=fill;c.fill()
 }
 function gradient(g,...pairs){
  for(let i=0;i<pairs.length;i+=2)g.addColorStop(pairs[i],pairs[i+1]);
  return g
 }
 function wood(){
  // Rounded front bevel, a narrow deep edge and curved lines in the grain.
  const fill=(...stops)=>gradient(dial.createLinearGradient(-198,-132,192,156),...stops);
  disk(dial,224,fill(0,'#ae6f40',.32,'#6d4026',.68,'#57301a',1,'#3e2112'),1,3);
  disk(dial,224,fill(0,'#774122',.22,'#e4ac75',.43,'#a0683e',.74,'#8e4a25',1,'#5d321b'));
  disk(dial,220,fill(0,'#cd8b4f',.24,'#ba703b',.55,'#97512c',.73,'#a95d31',1,'#c88750'));
  dial.save();dial.beginPath();dial.arc(0,0,220,0,turn);dial.clip();
  for(let i=-57;i<=57;i++){
   const y=i*4.4+Math.cos(i*11);
   dial.beginPath();dial.moveTo(-230,y-20);
   dial.bezierCurveTo(-110,y+16*Math.sin(i*.13),81,y-14,230,y+26);
   dial.lineWidth=.6+Math.sin(i*2)**2*1.6;
   dial.strokeStyle=i%3?'rgba(89,43,18,.22)':'rgba(255,226,155,.24)';
   dial.stroke()
  }
  dial.restore();
  disk(dial,204,fill(0,'#4c2715',.5,'#754226',1,'#d49863'));
  disk(dial,199,'#5b3823');
  disk(dial,197,fill(0,'#fff9e9',.62,'#f6efd9',1,'#efe0bd'));
  disk(dial,197,gradient(dial.createRadialGradient(6,8,157,6,8,209),
   0,'rgba(77,41,17,0)',.55,'rgba(77,41,17,.035)',1,'rgba(51,27,8,.38)'))
 }
 function markings(){
  dial.save();
  for(let i=0;i<60;i++){
   const major=i%5===0;
   dial.fillStyle=major?'#3a2b22':'#766047';
   if(major)dial.fillRect(-3.2,-188,6.4,15);
   else dial.fillRect(-1.4,-187,2.8,7);
   dial.rotate(turn/60)
  }
  dial.restore();
  dial.fillStyle='#312922';dial.textAlign='center';dial.textBaseline='middle';
  dial.font='600 47px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  for(let i=1;i<=12;i++){
   const t=turn*i/12;
   dial.fillText(String(i),140*Math.sin(t),2-140*Math.cos(t))
  }
  // Reflection of the tall window on the upper-left edge of the glass.
  dial.save();
  dial.beginPath();dial.arc(0,0,196,0,turn);dial.clip();
  dial.rotate(.45);dial.fillStyle='rgba(255,255,255,.068)';
  dial.fillRect(-208,-198,64,395);dial.fillRect(-139,-198,10,395);
  dial.restore()
 }
 function hand(t,length,width){
  out.save();out.rotate(t*turn);
  out.beginPath();out.moveTo(-width*.51,23);
  out.lineTo(-width*.36,-length);out.lineTo(width*.36,-length);
  out.lineTo(width*.51,23);out.closePath();
  out.fillStyle='#271f1b';out.fill();
  out.restore()
 }
 const evening=gradient(out.createLinearGradient(-225,-20,219,45),
  0,'rgba(255,179,64,.28)',.45,'rgba(220,104,25,.24)',1,'rgba(93,42,32,.34)');
 const lamp=gradient(out.createLinearGradient(-222,-38,227,35),
  0,'rgba(13,20,47,.64)',.46,'rgba(63,40,37,.52)',1,'rgba(214,116,34,.40)');
 wood();markings();
 let last='';
 function update(date,dusk=0,night=0,motion=true){
  const hour=date.getHours()%12,minute=date.getMinutes(),second=motion?date.getSeconds():0;
  const key=[hour,minute,second,motion,Math.round(128*dusk),Math.round(128*night)].join('/');
  if(key===last)return false;
  last=key;
  out.clearRect(-256,-256,512,512);
  const offset=8+dusk*3-night*17;
  out.save();
  out.shadowColor='rgba(38,19,10,.41)';out.shadowBlur=13;
  out.shadowOffsetX=offset;out.shadowOffsetY=9;
  disk(out,221,'#472616');out.restore();
  out.drawImage(dial.canvas,-256,-256);
  out.save();
  out.shadowColor='rgba(56,35,15,.3)';out.shadowOffsetX=offset*.24;
  out.shadowOffsetY=2.5;out.shadowBlur=3;
  const m=(minute+second/60)/60;
  hand((hour+m)/12,107,19);
  hand(m,164,13);
  disk(out,13,'#261c16');
  if(motion){
   out.rotate(turn*second/60);
   out.fillStyle='#b43616';out.fillRect(-1.8,-179,3.6,219);
   disk(out,6.2,'#b43616',0,35)
  }
  out.restore();
  disk(out,8.7,'#c78a4d');disk(out,4.9,'#62351f');
  if(dusk||night){
   out.save();out.globalCompositeOperation='source-atop';
   if(dusk){out.globalAlpha=dusk;out.fillStyle=evening;out.fillRect(-256,-256,512,512)}
   if(night){out.globalAlpha=night;out.fillStyle=lamp;out.fillRect(-256,-256,512,512)}
   out.restore()
  }
  return true
 }
 return {canvas:out.canvas,update}
};
