'use strict';
window.MumuBook=(()=>{
 const G=window.MumuProgress;
 const key='nekobiyori.journal.v1', prefix='nekobiyori.snapshot.';
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const parse=str=>{try{const b=JSON.parse(str);return G.valid(b)?b:null}catch{return null}};
 const format=ms=>{const d=new Date(ms);return (d.getMonth()+1)+' 月 '+d.getDate()+' 日'};
 const $=q=>document.querySelector(q);
 const ico=(k='tick')=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+({
  tick:'<path d="m5 12 5 5 9-10"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  heart:'<path d="M12 20C10 18 3 14 3 8.5a5 5 0 0 1 9-3 5 5 0 0 1 9 3C21 14 14 18 12 20Z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
  photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>'
 })[k]+'</svg>';
 const thumb=k=>{
  const n={pet:'01',sleep:'05',belly:'10',knead:'15',wash:'14',stretch:'09',yawn:'13',pounce:'08',underBed:'06',underTable:'06',sofa:'02',bed:'01',cross:'03'}[k];
  return n?'livecat/'+n+'.png':'mumu/'+({feed:'tin',cups:'duck',sill:'listen-icon',table:'sitAngle-icon'}[k]||k)+'.webp'
 };
 const img=k=>'<img alt="" src="'+thumb(k)+'">';
 // Crop a small part of the current scene once per discovery, at native aspect.
 // Reuse the actual light masks and pose; JPEG encoding happens off the drawing path.
 function photo({bg,sky,canvas,l,p,owner}){
  if(!l.w||!l.h||!p.photoSize||!canvas.width)return;
  const width=Math.min(l.w,l.h*1.4,p.photoSize*1.83),height=width/1.4;
  const x=clamp(p.x-width/2,0,l.w-width),y=clamp(p.y-p.photoSize*.36-height/2,0,l.h-height);
  if(p.x<x||p.x>x+width||p.y<y||p.y>y+height+p.photoSize*.34)return;
  const out=document.createElement('canvas');out.width=420;out.height=300;
  const c=out.getContext('2d'),a=(l.left+x)/l.bw,b=(l.top+y)/l.bh,w=width/l.bw,h=height/l.bh;
  function part(im,mode='source-over'){
   const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
   c.globalCompositeOperation=mode;c.drawImage(im,a*iw,b*ih,w*iw,h*ih,0,0,420,300)
  }
  part(bg);owner?.snapshot(c,a,b,w,h);
  if(sky.night||sky.dusk){
   if(sky.layers){part(sky.layers[0].canvas,'multiply');part(sky.layers[1].canvas,'screen')}
  }
  c.globalCompositeOperation='source-over';
  if('filter' in c)c.filter=canvas.style.filter||'none';
  c.drawImage(canvas,x*canvas.width/l.w,y*canvas.height/l.h,width*canvas.width/l.w,height*canvas.height/l.h,0,0,420,300);
  return out
 }
 function create({prefs,notice,name,perform}){
  let state=parse(read(key))||G.fresh(),warned=false,dispose,view='today',detail='',lastNote=0,failedPhoto=false;
  const btn=$('#journalButton'),dlg=document.createElement('dialog');
  dlg.id='journal';dlg.setAttribute('aria-labelledby','jTitle');
  dlg.innerHTML='<div class="jHead"><h2 id="jTitle"></h2><button aria-label="關閉手帳">'+ico('close')+'</button></div><div class="jTabs" role="group" aria-label="手帳分頁"></div><section class="jPage"></section>';
  document.body.appendChild(dlg);
  const page=dlg.querySelector('.jPage'),tabs=dlg.querySelector('.jTabs'),title=dlg.querySelector('h2');
  const labels={today:'今天',album:'圖鑑',toys:'玩具櫃',game:'小遊戲'};
  tabs.innerHTML=Object.entries(labels).map(([k,t])=>'<button data-page="'+k+'">'+t+'</button>').join('');
  const validPic=url=>/^data:image\/(jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(url);
  function storePicture(k,canvas,stamp){
   if(!canvas?.toBlob)return;
   canvas.toBlob(blob=>{
    if(!blob||blob.size>72000)return;
    const reader=new FileReader();
    reader.onload=()=>{
     try{
      if(state.photos[k]===stamp&&validPic(reader.result)){
       localStorage.setItem(prefix+k,JSON.stringify([stamp,reader.result]));
       if(dlg.open&&view==='album'){
        const el=dlg.querySelector('img[data-picture="'+k+'"]');
        if(el){el.src=reader.result;el.classList.remove('jPoster')}
       }
      }
     }catch{failedPhoto=true}
    };
    reader.readAsDataURL(blob)
   },'image/jpeg',.83)
  }
  function picture(k){
   let src='';
   if(state.photos[k])try{
    const [at,url]=JSON.parse(read(prefix+k)||'[]');
    if(at===state.photos[k]&&validPic(url))src=url
   }catch{}
   return '<img data-picture="'+k+'" alt="" class="'+(src?'':'jPoster')+'" src="'+(src||thumb(k))+'">'
  }
  function badge(){
   const d=G.done(state);
   btn.querySelector('b').textContent=d+'/3';
   btn.classList.toggle('jFull',d===3);
   btn.setAttribute('aria-description','今日心願已完成 '+d+' 個，共 3 個');
   btn.hidden=false
  }
  function save(){
   try{localStorage.setItem(key,JSON.stringify(state))}
   catch{if(!warned){warned=true;notice('裝置空間不足，這次的陪伴紀錄可能無法保留。')}}
   badge()
  }
  function rollover(force=false){
   const now=Date.now();
   if(!force&&state.day>=G.dateNo(new Date(now)))return;
   const prior=JSON.stringify(state);G.turn(state,now,prefs.motion);
   if(JSON.stringify(state)!==prior)save();else badge();
   if(dlg.open&&view!=='game')show(view,detail)
  }
  function record(k,shot,byPlayer=false,score=0){
   const now=Date.now(),r=G.record(state,k,now,prefs.motion,score,byPlayer);
   if(!r)return '';
   if(r.found&&shot)try{storePicture(k,shot(),now)}catch{failedPhoto=true}
   if(r.first||k==='cups'||byPlayer||r.found||r.visit||r.xp)save();
   const lv=G.level(state.xp),newToy=G.names[G.toys[lv+2]];
   const msg=r.up?'新玩具解鎖 · '+newToy:r.badge?'獲得本週探索章':r.complete?'今天的心願全達成了':r.wish?'完成心願 · '+G.names[k]:r.found?'新圖鑑 · '+G.names[k]:r.visit?'本週探索 '+state.visited.length+' / 4':'';
   const points=r.xp?'陪伴值 +'+r.xp:'';
   const hint=[msg,points].filter(Boolean).join('　');
   if(k==='cups')return hint||'今日遊戲獎勵已領完，仍可挑戰滿分。';
   if(dlg.open){if(view!=='game')show(view,detail);return}
   if(msg&&(!prefs.roam||r.up||r.wish||r.badge||now-lastNote>8500)&&!$('#sheet').open&&!$('#studio').open&&!$('#countdown:not([hidden])')){
    notice(hint,2450);lastNote=now
   }
  }
  function progress(){
   const lv=G.level(state.xp),next=G.levels[lv],goal=next?G.names[G.toys[lv+3]]:'',base=G.levels[lv-1];
   const percent=next?100*(state.xp-base)/(next-base):100;
   return '<div class="jCover"><div class="jSummary"><strong>Lv. '+lv+'　'+G.titles[lv-1]+'</strong><span>陪伴 '+state.days+' 天　·　'+state.xp+' 點</span>'+
   '<div class="jTrack"><i style="width:'+percent+'%"></i></div><small>'+(next?'再 '+(next-state.xp)+' 點解鎖'+goal:'六件新玩具都到齊了')+'</small></div>'+
   '<img src="livecat/01.png" alt=""></div>'
  }
  const locked=k=>G.toys.includes(k)&&!G.unlocked(state,k);
  const unavailable=k=>!prefs.motion&&!G.still.includes(k);
  const short=k=>G.tasks[k]||G.names[k];
  const check=on=>on?'<i class="jCheck">'+ico()+'</i>':'';
  function today(){
   const day=G.done(state),win=!!state.weekBonus;
   const weekTitle=state.route.some(k=>!G.weeks[state.weekBadge][1].includes(k))?'在家慢慢玩':G.weeks[state.weekBadge][0];
   return progress()+
   '<div class="jLine"><h3>今日心願</h3><span>'+format(Date.now())+'　'+day+' / 3</span></div>'+
   '<div class="jList">'+state.wishes.map(k=>{
    const yes=state.today.includes(k);
    return '<button class="jWish" data-go="'+k+'" '+(yes?'disabled':'')+'>'+img(k)+'<span>'+short(k)+'</span>'+(yes?check(true):'<b>'+(k==='cups'?'開一局':G.toys.includes(k)?'拿玩具':'陪牠玩')+'</b>')+'</button>'
   }).join('')+'</div><p class="jMuted">'+(day===3?'三個心願都完成了，已加 6 點。明天再見！':'每個心願加 4 點，全完成再加 6 點。')+'</p>'+
   '<div class="jLine"><h3>本週探索</h3><span>'+weekTitle+'　'+state.visited.length+' / 4</span></div><div class="jRoute">'+
   state.route.map(k=>'<button data-go="'+k+'" '+(state.visited.includes(k)?'disabled':'')+'><span>'+img(k)+check(state.visited.includes(k))+'</span>'+({cross:'跨家具',sill:'窗台',underTable:'桌下',underBed:'床底',sofa:'沙發',table:'茶几',bed:'大床',pounce:'飛撲',knead:'踩奶',stretch:'伸懶腰',yawn:'打哈欠',sleep:'睡覺',feed:'吃罐頭',pet:'摸摸',belly:'翻肚',wash:'洗臉'}[k]||G.names[k])+'</button>').join('')+
   '</div><p class="jMuted">'+(win?'拿到本週探索章和 16 點了！':'點上方圖案出發，集滿 4 項拿探索章和 16 點。')+'</p>'+
   '<details><summary>陪伴值怎麼累積？</summary><p>今天第一次完成不同活動各加 1 點，最多 12 點。每張新圖鑑加 2 點。每天第一次清貓砂、完成專注，各多 3 點。</p><p>每天前 3 局找小鴨，每局加 1 點，每答對一回合再加 1 點。累積到指定點數，玩具會自動放進玩具籃。</p><p>心願每天午夜更新，探索每週一換新。中斷幾天不扣點。已陪伴 '+state.days+' 天、完成 '+state.stamps+' 個心願。</p></details>'+
   (warned?'<p class="jMuted">目前無法儲存進度。</p>':'')
  }
  function album(){
   const n=Object.keys(state.photos).length;
   return '<div class="jLine"><h3>第一次的回憶</h3><span>'+n+' / '+G.cards.length+'</span></div>'+
   '<p class="jIntro">點選任一格，看看怎麼收集。牠自己做出的動作也算。</p>'+
   G.groups.map(([label,list])=>'<div class="jLine"><h4>'+label+'</h4><span>'+list.filter(k=>state.photos[k]).length+' / '+list.length+'</span></div><div class="jPhotos">'+list.map(k=>'<button data-detail="'+k+'" class="'+(state.photos[k]?'':'jEmpty')+'"><span>'+picture(k)+(state.photos[k]?'':ico(locked(k)?'lock':'photo'))+'</span>'+G.names[k]+'</button>').join('')+'</div>').join('')+
   '<div class="jLine"><h4>每週探索章</h4><span>'+Object.keys(state.badges).length+' / 4</span></div><div class="jBadges">'+G.weeks.map(([n],i)=>'<span class="'+(state.badges[i]?'earned':'')+'">'+ico('star')+n+' × '+(state.badges[i]||0)+'</span>').join('')+
   '<p class="jMuted">相片只留在這台裝置。'+(failedPhoto?'無法儲存的相片會顯示動作示意圖。':'')+'</p>'
  }
  function close(){dispose?.();dispose=null;dlg.close()}
  function toyShelf(){
   const fav=G.favourite(state);
   return progress()+'<div class="jLine"><h3>玩具櫃</h3><span>已解鎖 '+(G.level(state.xp)+3)+' / 10</span></div>'+
   '<p class="jIntro">'+(fav?'你們最常玩的是'+G.names[fav]+'。牠自己玩時也會更常挑這件。':'選一件玩具，再點地板丟出去。玩久了，牠會更常挑你們一起玩的那件。')+'</p>'+
   '<div class="jShelf">'+[...G.toys.slice(4),...G.toys.slice(0,4)].map(k=>{
    const need=G.levels[G.toys.indexOf(k)-3]-state.xp;
    return '<button data-go="'+k+'" class="'+(locked(k)?'jLocked':'')+'" '+(locked(k)?'disabled':'')+'>'+img(k)+'<strong>'+G.names[k]+'</strong><span>'+(locked(k)?ico('lock')+'差 '+need+' 點':(fav===k?ico('heart'):'')+'丟給牠')+'</span></button>'
   }).join('')+'</div>'+(prefs.motion?'':'<p class="jMuted">開啟「播放動畫」即可丟玩具。</p>')
  }
  function card(k){
   const at=state.photos[k],action=G.toys.includes(k)?'拿起'+G.names[k]:short(k);
   const tip=locked(k)?'累積到 '+G.levels[G.toys.indexOf(k)-3]+' 點就能解鎖這件玩具。':unavailable(k)?'在設定開啟「播放動畫」就能體驗這個動作。':G.toys.includes(k)?'點地板丟出去，等牠一掌拍中。':({pet:'等牠走到鏡頭前，把臉輕輕靠過來。',feed:'等牠低下頭，吃到第一口罐頭。',belly:'也可以在 12 秒內連摸三次，等牠舒服地翻過來。',cross:'先上沙發，接著一口氣跳到茶几。',underBed:'等牠鑽進床底，從床沿下探頭看你。',underTable:'等牠躲在兩隻桌腳之間，再輕輕叫牠出來。'}[k]||'等牠做出這個動作，就會收進圖鑑。');
   return '<button class="jBack" data-page="album">回圖鑑</button><div class="jDetail">'+picture(k)+'<div class="jLine"><h3>'+G.names[k]+'</h3><span>'+(at?format(at)+' 收藏':'還沒收集')+'</span></div><p>'+(at?(unavailable(k)?'開啟「播放動畫」就能再玩一次。':''):tip)+'</p>'+
   (locked(k)?'<button class="jAction" data-page="toys">看玩具櫃</button>':unavailable(k)?'<button class="jAction" data-go="settings">開啟房間設定</button>':'<button class="jAction" data-go="'+k+'">'+action+'</button>')+'</div>'
  }
  function show(tab='today',k=''){
   dispose?.();dispose=null;view=tab;detail=k;
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(tab===b.dataset.page));
   title.textContent=name()+'的手帳';
   if(tab==='game'){
    page.innerHTML='<div id="jCupRoot"></div><p class="jMuted" id="jPlayCount"></p>';
    const refresh=()=>{$('#jPlayCount').textContent='今日獎勵剩 '+(3-state.plays)+' 局　·　累計滿分 '+state.wins+' 局'};
    dispose=window.MumuCups.mount($('#jCupRoot'),{onExit:()=>show('today'),best:state.best,motion:prefs.motion,cat:name(),onFinish(score){
     const msg=record('cups',null,true,score);refresh();return msg
    }});refresh()
   }else page.innerHTML=k?card(k):tab==='today'?today():tab==='toys'?toyShelf():album();
   dlg.scrollTop=0
  }
  function open(tab='today'){
   rollover(true);show(tab);window.DuckFilm?.pause();
   if(!dlg.open)dlg.showModal()
  }
  dlg.querySelector('.jHead button').onclick=close;
  dlg.oncancel=e=>{e.preventDefault();close()};
  dlg.onclick=e=>{
   if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();return}
   const b=e.target.closest('button');if(!b||b.disabled||!dlg.open)return;
   const {page,detail,go}=b.dataset;
   if(page)return show(page);
   if(detail)return show('album',detail);
   if(!go)return;
   if(go==='cups')return show('game');
   if(locked(go))return show('toys');
   close();perform(go)
  };
  function sync(){
   const next=parse(read(key));if(!next)return;
   state=next;rollover(true);badge();
   if(dlg.open&&view!=='game')show(view,detail)
  }
  window.addEventListener('storage',e=>{if(e.key===key)sync()});
  btn.onclick=()=>open();rollover(true);badge();
  return {open,record,rollover,isOpen:()=>dlg.open,found:k=>!!state.photos[k],has:k=>G.unlocked(state,k),favourite:()=>G.favourite(state),export:()=>state,
   restore:b=>{if(G.valid(b)){state=G.turn(b,Date.now(),prefs.motion);save()}}}
 }
 return {create,photo}
})();
