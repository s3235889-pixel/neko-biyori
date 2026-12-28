/* Tiny, original 32-pixel icons. All geometry is snapped to a square grid. */
(function () {
const ink='#4a2b2a', pink='#fc6575', cream='#fff9dc', yellow='#ffd550', gold='#f39330', skin='#ffca87', white='#fffef2', red='#dc394a', coral='#ff8952', teal='#5abda3', sky='#74ceeb';
window.drawIcon = function(c,n) {
 const g=c.getContext('2d');
 c.width=c.height=32;
 g.imageSmoothingEnabled=false;
 function r(x,y,w,h,col=ink){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function dot(x,y,color){r(x,y,1,1,color)}
 function line(x,y,X,Y,col=ink,d=1){
 let N=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
 for(let i=0;i<=N;i++)r(Math.round(x+(X-x)*i/N),Math.round(y+(Y-y)*i/N),d,d,col)
 }
 function ell(cx,cy,a,b,col=ink){
  for(let j=-b;j<=b;j++){let k=Math.round(a*Math.sqrt(1-j*j/((b+.25)**2)));r(cx-k,cy+j,2*k+1,1,col)}
 }
 function box(x,y,w,h,rad,col){r(x,y+rad,w,h-2*rad,col);r(x+rad,y,w-2*rad,h,col); if(rad>1)r(x+1,y+1,w-2,h-2,col)}
 function pix(rows,x,y,cols,s=1){rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(cols[v])r(x+i*s,y+j*s,s,s,cols[v])}))}
 function heart(x,y,s=1){
 pix(['.###.###.','#ppp#ppp#','#pwpprpp#','#ppppppr#','.#ppppr#.','..#ppr#..','...#r#...','....#....'],x,y,{'#':ink,p:pink,r:red,w:white},s)
 }
 function star(x,y,col=yellow){r(x,y-3,1,7,col);r(x-2,y,5,1,col);r(x-1,y-1,3,3,col)}
 function pad(x,y,a,b){
  ell(x,y,a,b);ell(x,y,a-1,b-1,pink);r(x-1,y-b+1,2,1,cream)
 }
 switch(n){
 case 'paw':
 [[4,14,3,4],[12,8,3,5],[20,8,3,5],[28,14,3,4]].forEach(a=>pad(...a))
 ell(16,19,8,6);ell(11,23,6,5);ell(21,23,6,5);
 ell(11,23,5,4,pink);ell(21,23,5,4,pink);ell(16,20,7,6,pink);r(12,17,3,2,cream);r(14,16,2,1,cream);break;
 case 'heart': heart(2,4,3);break;
 case 'feed':
 case 'bowl':
  for(let [x,y] of [[8,14],[13,11],[18,11],[22,13],[13,15],[18,15]]){ell(x,y,3,3);ell(x,y,2,2,'#bf6434');r(x-1,y-1,2,1,skin)}
  for(let i=0;i<10;i++)r(5-Math.floor(i/3),15+i,22+Math.floor(i/3)*2,1);
  for(let i=0;i<9;i++)r(6-Math.floor(i/3),16+i,20+Math.floor(i/3)*2,1,'#ed5848')
  box(1,23,30,5,2,ink);r(2,24,28,2,gold);r(3,24,25,1,coral);
  box(3,14,26,4,1,ink);r(4,15,24,1,skin);r(4,16,24,1,coral);
  r(6,18,2,4,coral);r(5,21,2,2,coral);r(25,19,1,4,red)
  ell(15,20,3,1,cream);r(14,19,3,3,cream);r(18,20,2,1,cream);r(20,19,1,3,cream);dot(14,20,ink)
  star(5,6);star(25,5);break;
 case 'pet':
  heart(20,2);
  pix(['.......##.......','......#ww#......','......#ws#......','...##.#ws#......','..#ww##ws###....','..#ws##ws#ww###.','..#ws##ws#ws#ww#','..#ws##ws#ws#ws#','..#ws##ws#ws#ws#','..#ws#sssssssss#','..#wsssssssssss#','.##wsssssssssss#','#wwssssssssssso#','#ws#sssssssssso#','#wss#ssssssssso#','.#wss#sssssssoo#','..#wsssssssssoo#','..#wssssssssoo#.','...#wssssssoo#..','....#ooooooo#...','....#########...','....#ttttttt#...','....#########...'],6,6,{'#':ink,w:cream,s:skin,o:'#ed9657',t:teal})
  r(3,12,2,1);r(4,13,1,1);r(2,16,2,1);r(24,14,2,1);r(25,13,2,1);star(6,5);break;
 case 'play':
  line(4,26,20,4,ink,4);line(5,27,21,5,gold,2);line(6,26,21,5,skin)
  line(4,26,9,19,ink,5);line(5,27,10,20,'#7ad7c3',3);line(5,27,10,20,white)
  pix(['..####.','.#....#','#......#','.......#','.......#','......#.','.....#..','.....#..'],20,3,{'#':ink})
  ell(24,13,3,3);ell(24,13,2,2,yellow);r(23,12,2,1,white)
  pix(['......##...','....##rr#..','..##rwrp#..','.#rrwppp#..','.#rwpppp#..','#rwpppp#...','#rpppp#....','#ppp##.....','####.......'],16,15,{'#':ink,r:'#ffb9b1',w:white,p:pink});
  pix(['##...','#t#..','#wt#.','#wt#.','#wtt#','#ttt#','#ttt#','.#tt#','..#t#','...##'],25,16,{'#':ink,t:teal,w:white});star(10,7);star(14,23);break;
 case 'sleep':
  ell(15,17,12,12);ell(15,17,11,11,gold);ell(14,16,10,10,yellow)
  g.globalCompositeOperation='destination-out';ell(21,11,11,10);g.globalCompositeOperation='source-over'
  for(let y=5;y<21;y++){let dx=Math.round(11*Math.sqrt(1-(y-11)**2/110));r(20-dx,y,2,1)}
  r(15,20,3,1);r(17,21,4,1);r(20,22,7,1);r(26,21,1,1);
  r(8,11,1,4,cream);r(9,10,1,2,cream);r(11,17,2,2);r(15,20,2,1);
  pix(['..#..','.#y#.','#yyy#','.#y#.','..#..'],17,10,{'#':ink,y:yellow})
  r(23,4,6,2);line(28,5,23,10,ink,1);r(23,10,6,2);star(4,6);break;
 case 'focus':
  box(12,2,8,5,1,ink);r(13,3,6,2,coral);r(14,6,4,3)
  line(22,9,25,6,ink,3);line(24,5,27,8,ink,2);line(25,6,26,7,skin)
  ell(16,18,12,12);ell(16,18,11,11,'#dc4941');ell(15,17,10,10,'#ff745d');
  r(10,9,4,1,'#ffbb8f');r(8,11,2,1,cream)
  ell(16,18,8,8);ell(16,18,7,7,white)
  r(16,11,1,2);r(10,18,1,1);r(22,18,1,1);r(16,24,1,1);r(15,15,2,4);line(16,18,20,16,ink);r(15,17,2,2,red);break;
 case 'sun':
  for(let i=0;i<8;i++){let a=i*Math.PI/4;line(Math.round(15+11*Math.cos(a)),Math.round(15+11*Math.sin(a)),Math.round(15+13*Math.cos(a)),Math.round(15+13*Math.sin(a)),ink,2)}
  ell(15,15,8,8);ell(15,15,7,7,gold);ell(14,14,6,6,yellow);r(11,11,2,3,cream);r(13,10,2,1,cream);break;
 case 'phone':
  box(6,1,20,30,3,ink);box(8,3,16,26,1,'#83c9c3');r(9,4,14,21,'#b8e5da');r(12,3,8,2);r(14,26,4,2,cream);heart(11,11);break;
 case 'ball':
  ell(16,16,13,13);ell(16,16,11,11,red);ell(14,14,9,9,pink);for(let i=0;i<4;i++)line(6+i*2,12+i*2,14+i*2,5+i*2,'#bc3240');line(9,23,23,10,'#ffb5a7',2);line(17,25,25,17,ink);r(9,11,3,2,cream);break;
 case 'gear':
  for(let i=0;i<8;i++){let a=i*Math.PI/4;let x=Math.round(13+11*Math.cos(a)),y=Math.round(13+11*Math.sin(a));box(x,y,6,6,1,ink)}
  ell(16,16,11,11);ell(16,16,9,9,'#a8c3bd')
  for(let i=0;i<8;i++){let a=i*Math.PI/4;let x=Math.round(15+11*Math.cos(a)),y=Math.round(15+11*Math.sin(a));box(x,y,2,3,0,'#a8c3bd')}
  ell(16,16,6,6);ell(16,16,4,4,cream);break;
 case 'on':case 'off':
  for(let j=0;j<7;j++)r(8+j,11-j,2,10+j*2)
  r(2,10,9,12);r(4,12,7,8,skin);for(let j=0;j<5;j++)r(9+j,12-j,1,8+j*2,skin)
  if(n==='on'){for(let x of [19,24]){line(x,x===19?10:6,x+3,x===19?14:12,ink,2);r(x+3,13,2,6);line(x+3,x===19?17:18,x,x===19?21:25,ink,2)}}else{line(20,12,27,19,ink,3);line(27,12,20,19,ink,3)}break;
 case 'fish':
  pix(['...####......','..#bbbb#..##.','.#bwwbbb##b#.','#bbbbbbbbbb#.','#bkbbbbbbbbb#','.#bbbbbb##b#.','..#tttt#..##.','...####......'],3,8,{'#':ink,b:sky,w:cream,k:ink,t:teal},2);break
 case 'spark':star(16,15,cream);star(7,8,yellow);star(22,23,yellow);break;
 case 'close':line(7,7,22,22,ink,3);line(22,7,7,22,ink,3);break
 }
}
})();
