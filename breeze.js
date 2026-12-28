'use strict';
// The wind moves only the original photo behind the gameplay canvas.
// Coordinates follow the 3852 x 724 panorama, including during a pinch.
window.MumuBreeze=function(bg){
 if(!bg?.parentElement)return null;
 const W=3852,H=724,w=1780,h=404;
 const patch=document.createElement('canvas');
 patch.width=w;patch.height=h;
 patch.setAttribute('aria-hidden','true');
 patch.style.cssText='position:absolute;pointer-events:none;top:0;left:0;transform-origin:0 0;image-rendering:auto;display:none';
 // Sparse grids run the fold and branch calculations once per vertex.
 // The rest of the panorama (walls, frames, furniture, pots) stays still.
 const zones=[[592,0,996,380],[0,204,124,404],[1364,56,1548,324],[1592,0,1780,132],
              [3336,0,3560,404],[3648,0,3852,312]];
 const vs=`
  attribute vec2 pos;
  uniform float zone;
  uniform float time;
  varying highp vec2 uv;
  varying lowp vec2 shade;
  float fade(float a,float b,float v){return smoothstep(a,b,v);}
  float spot(vec2 c,vec2 r){
   vec2 v=(pos-c)/r;
   return 1.0-fade(.42,1.0,dot(v,v));
  }
  void main(){
   float x=pos.x,y=pos.y,t=time-.0016*(x-620.);
   float gust=.68+.23*sin(.71*t)+.09*sin(1.25*t+2.4);
   float trunk=sin(1.63*t+.58)+.28*sin(2.7*t);
   float leaf=sin(3.7*t+.041*x-.025*y)+.30*sin(6.2*t+.1*x);
   vec2 shift=vec2(0.);
   float light=1.,alpha=0.;
   if(zone<.5){
    // The sheer fabric hangs from the track and brushes the sill.
    float hem=fade(0.,330.,y);
    float bulge=hem*(1.-.54*fade(298.,366.,y));
    float pleat=sin(.15*x+.021*y-2.15*t);
    float cloth=fade(595.,617.,x)*(1.-fade(723.,749.,x))*(1.-fade(363.,376.,y));
    float wave=sin(1.58*t-.008*y)+.33*sin(2.86*t-.017*y+.5);
    float reach=sin(t*.93-.009*y);
    // Upper leaves move together, the slender lower branches lag behind.
    float crown=fade(721.,750.,x)*(1.-fade(978.,994.,x))*(1.-fade(148.,181.,y));
    float twig=spot(vec2(765.,199.),vec2(98.,80.))*(1.-fade(842.,853.,x));
    float stem=spot(vec2(807.,177.),vec2(40.,106.));
    float tree=max(crown,max(twig,stem));
    float bend=(1.-fade(0.,285.,y))*.82;
    float tip=fade(8.,112.,abs(x-802.));
    float flex=.35+.65*tip;
    float flick=twig*sin(2.38*t-.019*x);
    vec2 leaves=vec2((3.1*bend+.85*tip)*trunk+flex*(.70*leaf+1.4*flick),
                      (.99*leaf+.89*flick+.50*trunk)*flex*fade(0.,22.,y));
    vec2 fabric=vec2(bulge*(6.4*wave+1.7*pleat-1.8),
                     -hem*(.95+.72*reach+.42*pleat));
    shift=mix(fabric*cloth,leaves,tree);
    alpha=max(cloth,tree);
    light+=.022*pleat*bulge*cloth*(1.-tree)*gust;
   }else if(zone<1.5){
    // Trailing vines on the window bench, rooted at the rim.
    float vine=fade(25.,47.,x)*(1.-fade(99.,118.,x))*fade(253.,293.,y)*(1.-fade(391.,402.,y));
    float head=spot(vec2(58.,253.),vec2(65.,48.))*fade(0.,22.,x);
    float arc=fade(261.,390.,y);
    alpha=max(vine,head);
    shift=vec2(vine*(arc*3.35*sin(1.54*t-.011*y)+.52*leaf)+head*(trunk+.38*leaf),
               head*.71*leaf+vine*.33*leaf*arc);
   }else if(zone<2.5){
    // Smaller drafts reach the cabinet across the room.
    float flower=fade(1366.,1379.,x)*(1.-fade(1512.,1526.,x))*fade(57.,70.,y)*(1.-fade(81.,141.,y));
    float vine=fade(1450.,1467.,x)*(1.-fade(1507.,1520.,x))*fade(188.,281.,y)*(1.-fade(313.,323.,y));
    alpha=max(flower,vine);
    shift=vec2(vine*(1.8*trunk+.39*leaf)+flower*(1.1*trunk+.30*leaf),.29*leaf*alpha);
   }else if(zone<3.5){
    float stem=fade(1594.,1607.,x)*(1.-fade(1651.,1772.,x))*(1.-fade(117.,130.,y));
    alpha=stem;
    shift=vec2(2.3*trunk+.58*leaf,(.81*leaf-.70*trunk)*fade(0.,30.,y))*stem;
   }else if(zone<4.5){
    // The bedside vase and books stay still in front of the fabric.
    float hem=fade(0.,343.,y);
    float drape=fade(3390.,3457.,x)*(1.-fade(3549.,3559.,x))*(1.-fade(393.,402.,y));
    drape*=1.-fade(178.,201.,y)*(1.-fade(3447.,3463.,x));
    float sprig=spot(vec2(3399.,148.),vec2(60.,54.))*(1.-fade(170.,200.,y));
    float pleat=sin(.17*x+.023*y-1.87*t);
    float wave=sin(1.48*t-.009*y)+.26*sin(2.65*t-.02*y);
    float billow=hem*(1.-.47*fade(326.,391.,y));
    vec2 cloth=vec2(billow*(5.7*wave+1.3*pleat+1.2),-hem*(.86+.48*wave+.30*pleat));
    shift=mix(cloth*drape,vec2(1.65*trunk+.36*leaf,.29*leaf),sprig);
    alpha=max(drape,sprig);
    light+=.019*pleat*billow*drape*(1.-sprig)*gust;
   }else{
    // The ficus branches flex toward the window, anchored at the pot.
    float top=fade(3650.,3686.,x)*(1.-fade(143.,180.,y));
    float side=spot(vec2(3716.,143.),vec2(65.,57.));
    float low=spot(vec2(3776.,215.),vec2(103.,61.));
    float stem=spot(vec2(3776.,194.),vec2(25.,104.));
    float bend=1.-fade(0.,302.,y);
    float tip=fade(8.,101.,abs(x-3776.));
    alpha=max(max(top,side),max(low,stem))*(1.-fade(3841.,3852.,x));
    shift=vec2((3.45*bend+.58*tip)*trunk+(.29+.71*tip)*leaf,
               (.37+.65*tip)*(.78*leaf-.55*trunk)*fade(0.,24.,y))*alpha;
   }
   uv=(pos+shift*gust)/vec2(3852.,724.);
   shade=vec2(alpha,light);
   gl_Position=vec4(pos*vec2(2./3852.,-2./404.)+vec2(-1.,1.),0.,1.);
  }`;
 const fs=`
  precision mediump float;
  uniform sampler2D photo;
  varying highp vec2 uv;
  varying lowp vec2 shade;
  void main(){
   vec3 rgb=texture2D(photo,uv).rgb;
   gl_FragColor=vec4(rgb*shade.x*shade.y,shade.x);
  }`;
 let gl,program,clock,zone,parts,last=-Infinity,phase=0,ready=false,failed=false,visible=false;
 function setup(){
  if(!gl){
   gl=patch.getContext('webgl',{alpha:true,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
   if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<W)throw Error('No graphics context')
  }
  program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Breeze shader');
  gl.useProgram(program);
  clock=gl.getUniformLocation(program,'time');zone=gl.getUniformLocation(program,'zone');
  const xy=[];
  parts=zones.map(([x0,y0,x1,y1])=>{
   const start=xy.length/2;
   for(let y=y0;y<y1;y+=4){
    if(y>y0)xy.push(x1,y,x0,y);
    for(let x=x0;x<=x1;x+=4)xy.push(x,y,x,y+4)
   }
   return [start,xy.length/2-start]
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(xy),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'pos');
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bg);
  if(gl.getError()!==gl.NO_ERROR)throw Error('Breeze photo');
  if(!patch.parentElement)bg.parentElement.appendChild(patch);
  ready=true;last=-Infinity
 }
 function hide(){patch.style.display='none';visible=false;last=-Infinity}
 patch.addEventListener('webglcontextlost',e=>{e.preventDefault();hide();failed=true;ready=false});
 patch.addEventListener('webglcontextrestored',()=>{failed=false});
 let previousMask=0,previousTransform='';
 function update(lens,now,enabled){
  if(failed||!enabled||!bg.complete||bg.naturalWidth!==W||bg.naturalHeight!==H){
   if(visible)hide();
   return
  }
  // Match the image's centered object-fit: cover, including fractional pixels.
  const {bw,bh,w:vw,h:vh,left,top,zoom=1}=lens;
  const scale=Math.max(bw/W,bh/H)*zoom;
  if(!scale)return;
  const dx=(bw*zoom-W*scale)*.5-left,dy=(bh*zoom-H*scale)*.5-top;
  let mask=0,start=W,end=0;
  for(let i=0;i<zones.length;i++){
   const [a,b,c,d]=zones[i];
   if(a*scale+dx<vw&&c*scale+dx>0&&b*scale+dy<vh&&d*scale+dy>0){
    mask|=1<<i;start=Math.min(start,a);end=Math.max(end,c)
   }
  }
  if(!mask){
   if(visible)hide();
   previousMask=0;
   return
  }
  if(!ready){
   try{setup()}catch{failed=true;hide();return}
  }
  // Slide one small drawing buffer between rooms on a phone. Only a
  // panorama showing both sets of windows needs the larger backing store.
  if(end-start>patch.width)patch.width=W;
  const transform='translate3d('+(dx+start*scale).toFixed(3)+'px,'+dy.toFixed(3)+'px,0) scale('+scale.toFixed(7)+')';
  if(transform!==previousTransform){patch.style.transform=transform;previousTransform=transform}
  if(!visible||!previousMask){patch.style.display='block';visible=true}
  if(mask===previousMask&&now-last<32)return;
  phase+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  gl.viewport(-start,0,W,h);
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(clock,phase);
  for(let i=0;i<parts.length;i++)if(mask&(1<<i)){
   gl.uniform1f(zone,i);gl.drawArrays(gl.TRIANGLE_STRIP,parts[i][0],parts[i][1])
  }
  previousMask=mask
 }
 return {update,get visible(){return visible}}
};
