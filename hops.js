'use strict';
// Room-space arcs for intact photographic frames. The jumping strip points
// upward, the vault strip stretches out and then reaches down, paws first.
(() => {
 const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
 // The existing paw-play strip bridges a standing profile and the low
 // crouch on jump frames 0/15. Its indices start at 20 in these two lists.
 const gather=[21,23,0,1,2,3],riseEnd=[11,12,13,14,15,24,22,20];
 const ready=[0,1,2,3,4],land=[11,12,13,14,15];
 // Fraction of flight at which each airborne pose starts. Long traversals
 // hold the extended pose; drops reach down earlier than level hops.
 const keys={
  rise:  [[0,4],[.12,5],[.26,6],[.43,7],[.58,8],[.73,9],[.88,10]],
  high:  [[0,4],[.11,5],[.21,6],[.33,7],[.49,8],[.67,9],[.84,10]],
  drop:  [[0,5],[.13,6],[.25,7],[.37,8],[.53,9],[.71,10]],
  bound: [[0,5],[.12,6],[.26,7],[.47,8],[.69,9],[.86,10]],
  pounce:[[0,5],[.13,6],[.29,7],[.45,8],[.64,9],[.82,10]],
  skip:  [[0,5],[.14,6],[.32,7],[.49,8],[.64,9],[.82,10]]
 };
 // Half indices are the additional push-off, reach and recovery photos.
 // Always cut to the original contact exposure on the exact landing tick.
 function frameAt(list,k,exit){
  const cursor=k*list.length,i=Math.min(list.length-1,Math.floor(cursor));
  const code=list[i],next=list[i+1]??exit;
  return cursor-i>=.5&&Math.abs(next-code)<=2?(code+next)/2:code
 }
 function create({origin='',place='',x0,x,y0,y1,f0=y0,f1=y1,style=''}){
  const dx=x-x0,span=Math.abs(dx),dy=y1-y0,up=origin!==place&&dy< -32,down=origin!==place&&dy>32;
  const long=style==='long'||span>213,soft=style==='soft',hunt=style==='pounce';
  const kind=up?(long?'high':'rise'):hunt?'pounce':long?'bound':down?'drop':'skip';
  const poses=keys[kind],start=up?gather:ready,end=up?riseEnd:land;
  const cushion=place==='sofa'||place==='bed',drop=Math.max(0,dy);
  // Solve one ballistic arc. A high-to-low leap peaks soon after takeoff
  // while a floor-to-bed leap peaks just before the cat touches down.
  const clearance=clamp((down?8:up?18:hunt?27:soft?13:20)
     +(soft?-4:0)+(long?8:0)+clamp((span-140)*.123,0,28),7,57);
  const ascent=Math.sqrt(clearance+Math.max(0,-dy)),fall=Math.sqrt(clearance+drop);
  const sum=ascent+fall;
  const air=Math.max(.223,sum*Math.sqrt(2/2820),span/875-.08,
    Math.hypot(2*sum*Math.max(ascent,fall),span)/1330);
  const before=up?(long?.224:.248):hunt?.182:soft?.207:down?.228:.213;
  const after=up?.286:(drop>135?.285:cushion?.26:soft?.24:.219);
  const seconds=before+air+after;
  // Ease into the horizontal speed as the rear paws extend. Bleed off
  // that speed as the front paws take weight, then hold a fixed anchor.
  const pushTime=Math.min(before*.64,long?.071:up?.114:.089);
  const brakeTime=Math.min(after*.75,long?.082:down?.13:.117);
  const vx=dx/(air+(pushTime+brakeTime)/2);
  const volume=clamp(.68+drop*.0021+(long?.12:0)+(cushion?-.04:.065)+(soft?-.19:0),.46,1.14);
  function at(t){
   const s=clamp(t)*seconds-before,p=clamp(s/air),landed=s>=air;
   let code,X;
   if(s<0){
    code=frameAt(start,clamp(1+s/before),poses[0][1]);
    X=x0+vx*pushTime*.5*clamp(1+s/pushTime)**2
   }else if(!landed){
    let i=0;
    while(i+1<poses.length&&poses[i+1][0]<=p)i++;
    const next=poses[i+1]?.[0]??1;
    code=poses[i][1]+(p>=(poses[i][0]+next)*.5 ? .5 : 0);
    X=x0+vx*(pushTime*.5+s)
   }else{
    // Frame 11 marks the first front paw contact on both jumping strips.
    code=frameAt(end,clamp((s-air)/after));
    X=x-vx*brakeTime*.5*clamp(1-(s-air)/brakeTime)**2
   }
   const lift=sum*sum*p*(1-p);
   return {x:X,y:y0+dy*p-lift,floor:f0+(f1-f0)*p,lift,progress:p,landed,
    sheet:code>=20?'bat':up?'jump':'vault',index:code>=20?code-20:code}
  }
  return {seconds,volume,kind,at}
 }
 window.MumuHop={create};
})();
