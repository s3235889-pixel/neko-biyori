'use strict';
// The base of the tray follows a rounded rectangle, including the two
// raised corners. Coordinates refer to the 174 × 72 artwork in the room.
window.makeTrayLight=function(source){
 const layer=(w,h,resolution=1)=>{
  const c=document.createElement('canvas');c.width=w*resolution;c.height=h*resolution;
  const g=c.getContext('2d');g.scale(resolution,resolution);return g
 };
 const clamp=x=>Math.min(1,Math.max(0,x));
 const feather=(d,width)=>{
  const t=clamp(.5-.5*d/width);
  return t*t*(3-2*t)
 };
 // Distance from the oval corners and flat middle of the footprint.
 // Horizontal and vertical radii differ due to the camera angle.
 function footprint(x,y){
  const dx=(Math.abs(x)-57)*.51,dy=Math.abs(y+17.2)-6;
  const u=Math.max(0,dx),v=Math.max(0,dy);
  return Math.sqrt(u*u+v*v)+Math.min(0,Math.max(dx,dy))-9.9
 }
 // A short occlusion at carpet level, plus wider penumbrae cast away
 // from the window (day) and the lamp on the right (night).
 const shadow=layer(268,82);
 const plane=shadow.createImageData(268,82),contact=new Uint8Array(268*82);
 const windowCast=new Uint8Array(contact.length),lampCast=new Uint8Array(contact.length);
 let seed=349;
 function grain(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296-.5
 }
 for(let j=0,k=0;j<82;j++)for(let i=0;i<268;i++,k++){
  const x=i-133.5,y=j-52.5,n=grain();
  const d=footprint(x,y+.54*n);
  const ao=.63*feather(d-.34,1.78)+.39*feather(d-.64,4.85)+.24*feather(d-1.2,11);
  contact[k]=Math.round(255*clamp(ao*(1+.07*n)));
  const shade=(dx,dy,width)=>feather(footprint(x-dx,y-dy)+n*.84-1.6,width);
  windowCast[k]=Math.round(255*(.17*shade(17,7,8)+.13*shade(30,12,9))*(1+.14*n));
  lampCast[k]=Math.round(255*(.13*shade(-14,6,10)+.08*shade(-24,9,11))*(1+.16*n));
  const p=k*4;
  plane.data[p]=43;plane.data[p+1]=27;plane.data[p+2]=15
 }
 const tray=layer(174,72,2);
 let previous=-1;
 function prepare(dusk,night){
  const a=Math.round(dusk*72),b=Math.round(night*72),key=a*80+b;
  if(key===previous)return;
  previous=key;
  const sun=clamp(1-(b+.3*a)/72),lamp=(b+.44*a)/72;
  for(let i=0;i<contact.length;i++){
   const cast=windowCast[i]*sun+lampCast[i]*lamp;
   plane.data[i*4+3]=contact[i]+(1-contact[i]/255)*cast
  }
  shadow.putImageData(plane,0,0);
  const g=tray;
  g.save();g.clearRect(0,0,174,72);
  g.imageSmoothingQuality='high';g.drawImage(source,0,0,174,72);
  // Source-atop preserves the cutout and cannot tint the rug or the
  // cat's paws. It also works when iOS disallows reading image pixels.
  g.globalCompositeOperation='source-atop';
  function wash(x0,y0,x1,y1,stops){
   const gradient=g.createLinearGradient(x0,y0,x1,y1);
   for(const [p,tone] of stops)gradient.addColorStop(p,tone);
   g.fillStyle=gradient;g.fillRect(0,0,174,72)
  }
  wash(0,0,0,72,[[0,'#41291716'],[.56,'#381d0f13'],[.73,'#321c1037'],[.91,'#b0895d18'],[1,'#21110870']]);
  wash(0,0,174,0,[[0,'#75452a08'],[.75,'#57321405'],[1,'#39200e55']]);
  g.globalAlpha=sun;
  wash(0,36,158,42,[[0,'#fff3cf91'],[.08,'#fff2c754'],[.21,'#ffeabb10'],[.53,'#d3905912'],[1,'#45221113']]);
  // A few gaps in the leaves project onto the rim and granules.
  function light(x,y,w,h,strength){
   g.save();g.translate(x,y);g.rotate(-.065);g.scale(w,h);
   const v=g.createRadialGradient(0,0,0,0,0,1);
   const tint='rgba(255,246,210,';
   v.addColorStop(0,tint+strength+')');v.addColorStop(.43,tint+(strength*.89)+')');v.addColorStop(1,tint+'0)');
   g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore()
  }
  light(34,5,37,5,.44);light(28,24,30,6,.68);light(55,21,15,4,.26);
  light(23,44,27,7,.26);light(68,43,21,6,.58);light(93,40,13,4,.19);
  light(84,48,14,4,.33);light(140,31,18,5,.17);light(128,10,12,4,.17);
  g.globalAlpha=lamp;
  wash(7,17,171,12,[[0,'#27192359'],[.65,'#412c2215'],[1,'#ffd99e34']]);
  g.globalAlpha=b/72;
  wash(19,0,132,77,[[0,'#849fef8c'],[.45,'#5471c97a'],[.72,'#374f9484'],[1,'#35447764']]);
  g.globalAlpha=a/72;
  wash(16,0,132,60,[[0,'#ff9a4299'],[.5,'#f4863133'],[1,'#743b3742']]);
  g.restore()
 }
 return {paint(ctx,x,y,w,h,front,dusk=0,night=0){
  prepare(dusk,night);
  const base=y+23;
  if(!front)ctx.drawImage(shadow.canvas,x-w*134/174,base-h*53/72,w*268/174,h*82/72);
  ctx.drawImage(tray.canvas,x-w*.5,base-h,w,h)
 }}
};
