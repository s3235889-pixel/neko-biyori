'use strict';
// Integer exposures are full photos. Half steps use registered pairs. Room time drives both
// actors, even after an interrupted requestAnimationFrame or camera pinch.
window.MumuSnuggle=(()=>{
 const frames=(track,t)=>{
  let i=0;
  while(i+1<track.length&&t>=track[i+1][0])i++;
  const row=track[i],next=track[i+1],result=row.slice(1);
  // Both actors share the same key times. Advance the leading half of
  // the cat's pose on the offbeat without advancing the fingertips.
  if(row.length===3||track===rub){
   if(next&&Math.abs(row[1]-next[1])===1&&t>=(row[0]+next[0])/2)
    result[0]=(row[1]+next[1])/2
  }
  return result
 };
 const rubTimes=[0,.09,.20,.34,.43,.56,.68,.85,1.04,1.16,1.29,1.42,1.53,1.65,1.77,1.92,2.14];
 const rub=rubTimes.map((t,i)=>[t,i]);
 // Nuzzle a second time before looking up. The far paws stay planted.
 for(let i=15;i>=7;i--)rub.push([2.46+(15-i)*.106,i]);
 for(let i=8;i<=19;i++)rub.push([3.52+(i-8)*.115,i]);
 // [seconds after touch-down, body, hand]. Settle the weight onto the
 // front paws first. Kneading slows before the head sinks onto the paws.
 const settle=[
  [0,0,16],[.12,1,16],[.26,2,16],[.53,3,16],[.7,4,16],[.84,5,16],
  [1.03,4,16],[1.25,3,16],[1.5,4,16],[1.69,5,16],[1.9,6,16],
  [2.08,7,15],[2.29,8,15],[2.56,9,15],[2.87,10,15],[3.05,11,14],
  [3.26,12,14],[3.59,11,14],[3.82,10,15],[4.13,9,15],[4.42,10,15],
  [4.67,11,14],[5.05,12,14],[5.44,13,19],[5.62,14,20],[5.80,14,21],
  [5.98,14,22],[6.14,14,23],[6.32,14,24],[6.54,15,25],[6.85,15,24],
  [7.10,14,23],[7.26,14,22],[7.42,13,21],[7.57,13,20],[7.76,13,19],
  [8.04,12,14],[8.47,13,19],[8.85,14,20],[9.14,14,21],[9.38,15,22],
  [9.56,15,23],[9.79,15,24],[10.1,15,25],[10.46,15,24],[10.85,15,23],
  [11.15,15,22],[11.4,15,21],[11.65,15,20]
 ];
 const breaths=[[0,16,0],[.57,17,0],[1.17,18,0],[1.88,17,0],[2.47,16,0]];
 function nap(t){
  const b=t%2.95;
  const twitch=Math.abs(t%11.8-7.42);
  const cat=twitch<.09?19:twitch<.16?18.5:frames(breaths,b)[0];
  const beat=t%9.3;
  const arm=beat<5?20:frames([[5,21],[5.3,22],[5.6,23],[5.88,24],[6.3,25],[6.9,24],[7.35,23],[7.65,22],[8,21],[8.45,20]],beat)[0];
  return [cat,arm]
 }
 // Each outline follows the actual fingers, palm and cuff of one photograph.
 // It only clips the hand to the coat. The cat stays opaque underneath.
 const hands={
  14:[122,162,135,157,149,156,171,165,159,174,150,171,123,165],
  15:[127,147,138,143,152,142,171,151,165,167,151,157,128,150],
  16:[126,138,139,133,153,133,171,144,162,159,151,148,127,141],
  18:[130,161,145,156,155,156,176,167,171,181,153,170,131,164],
  19:[123,165,136,160,149,159,172,168,165,182,149,174,123,167],
  20:[115,172,137,166,146,167,164,175,158,187,140,180,116,175],
  21:[103,179,122,173,133,172,153,178,178,174,179,193,152,191,130,186,104,181],
  22:[99,182,120,176,132,176,152,181,178,177,178,193,148,193,127,189,99,184],
  23:[96,186,115,180,126,180,146,186,152,188,147,195,143,199,124,194,96,189],
  24:[93,187,114,181,126,182,146,187,151,188,147,194,142,201,126,196,94,190],
  25:[88,186,108,181,122,181,143,187,150,189,146,195,139,200,120,194,88,189]
 };
 function hand(c,sheet,frame,x,y,n,base,w,opacity){
  const hull=hands[frame];if(!hull)return;
  c.save();c.globalCompositeOperation='source-atop';
  const r=w/n;
  c.translate((1019-x+n/2)*r,(24-y+base*n)*r);c.scale(r,r);
  const outline=new Path2D('M'+hull.join(' ')+'Z');
  c.save();c.translate(.55,2);c.fillStyle='#573420';c.globalAlpha=opacity*.22;
  c.shadowBlur=2*r;c.shadowColor='#331906';c.shadowOffsetY=1.5*r;
  c.fill(outline);c.restore();
  c.clip(outline);c.globalAlpha=opacity;
  c.drawImage(sheet,frame%4*240,(frame>>2)*368,240,368,0,0,240,368);c.restore()
 }
 return {rub:t=>frames(rub,t)[0],settle:t=>frames(settle,t),nap,hand}
})();
