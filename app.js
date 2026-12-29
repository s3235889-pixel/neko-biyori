(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const bound=(n,a,b)=>Math.min(Math.max(n,a),b), pad=n=>String(n).padStart(2,'0');
const P=window.PhotoRoom;
const bridge=window.webkit?.messageHandlers?.neko;
const key='nekobiyori.duck.room.v1', prefKey='nekobiyori.duck.prefs.v1';
const initial={nameVersion:1,names:['沐沐','芝麻'],selected:0,food:[68,78],love:[72,64],updatedAt:0,focusStart:0,focusEnd:0,focusCat:0};
const valid=s=>!!s&&s.selected===0&&s.focusCat===0&&Array.isArray(s.names)&&s.names.length===2&&s.names.every(v=>typeof v==='string'&&v.trim()&&[...v].length<=10)&&[s.food,s.love].every(a=>Array.isArray(a)&&a.length===2&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=100))&&[s.updatedAt,s.focusStart,s.focusEnd].every(v=>Number.isSafeInteger(v)&&v>=0);
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function migrate(data){
 if(!data.nameVersion&&data.names[0]==='小鴨')data.names[0]='沐沐';
 data.nameVersion=1;return data
}
let state=read(key);if(!valid(state))state=initial;
else if(!state.nameVersion){migrate(state);try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
let prefs=Object.assign({sound:true,catVolume:78,musicVolume:45,direct:false,soundChoice:false,roam:true,follow:true,uhd:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,minutes:25},read(prefKey));
if(!['slow','active','natural'].includes(prefs.pace))prefs.pace='natural';
let warned=false,toastTimer,ui='',preFocusEl=null;
function notice(text,ms=2600){
 const n=$('#notice');n.hidden=false;n.textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,ms)
}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{if(!warned&&!bridge){warned=true;notice('瀏覽器未允許儲存，關閉網頁後進度可能消失。',4500)}}}
function native(type,base=state.updatedAt){if(bridge)bridge.postMessage(type==='ready'?{type}:{type,state,base})}
function save(type='save'){
 const base=state.updatedAt;state.updatedAt=Math.max(Date.now(),base+1);
 write(key,state);native(type,base);P.syncNames();refresh()
}
function icons(where=document){where.querySelectorAll('[data-icon]').forEach(c=>drawIcon(c,c.dataset.icon))}
function icon(n){return '<canvas aria-hidden="true" data-icon="'+n+'"></canvas>'}
function stamp(id,pose='sit'){return '<canvas width="64" height="64" data-stamp="'+id+'" data-pose="'+pose+'"></canvas>'}
const escapeName=s=>s.replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k]);
const name=id=>escapeName(state.names[id]);
const roomAudio=window.createRoomAudio(prefs,()=>refreshSpeaker());
const playSound=mode=>roomAudio.play(mode);
function enableSound(){
 prefs.sound=true;prefs.soundChoice=true;
 if(!prefs.musicVolume&&!prefs.catVolume){prefs.musicVolume=45;prefs.catVolume=78}
 roomAudio.unlock();roomAudio.play('play',true);
 write(prefKey,prefs);refreshSpeaker()
}
function mixer(){
 // Always give audible feedback when entering, including visits with saved sound.
 enableSound();
 const channel=(id,text)=>'<label class="mixRow"><span>'+text+'</span><output id="'+id+'Level" for="'+id+'"></output><input id="'+id+'" type="range" min="0" max="100" step="1" value="'+prefs[id]+'" aria-label="'+text+'"></label>';
 dialog('mixer','聲音與音樂','<div id="mix"><label class="switch">開啟聲音<span id="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span><input type="checkbox" id="master" checked></label>'+
  channel('catVolume','貓咪與環境音效')+'<div class="audition"><button class="sub" data-sample="play">聽喵叫</button><button class="sub" data-sample="pet">聽呼嚕</button></div>'+
  '<div class="audition fxListen">'+[['floor','地毯'],['sofa','沙發'],['table','木桌'],['ball','鈴鐺球']].map(([id,title])=>'<button class="sub" data-fx="'+id+'">'+title+'</button>').join('')+'</div>'+
  channel('musicVolume','背景音樂')+'<p class="hint" id="mixHint" role="status"></p><button type="button" id="playerMode"></button><button class="primary" data-do="back">完成</button></div>');
 const master=$('#master');
 const update=(sample=false)=>{
  prefs.sound=master.checked;
  for(const id of ['catVolume','musicVolume']){
   const el=$('#'+id);el.disabled=!prefs.sound;
   prefs[id]=Number(el.value);
   const label=el.value==='0'?'靜音':el.value+'%';
   $('#'+id+'Level').textContent=label;el.setAttribute('aria-valuetext',label)
  }
  for(const b of $$('[data-sample],[data-fx]'))b.disabled=!prefs.sound||!prefs.catVolume;
  if(prefs.sound&&(prefs.catVolume||prefs.musicVolume)){
   if(roomAudio.state==='idle'||roomAudio.state==='blocked')roomAudio.unlock();
   else roomAudio.mix();
   if(sample)roomAudio.play('play',true)
  }else roomAudio.mix();
  refreshSpeaker();write(prefKey,prefs)
 };
 master.onchange=()=>{
  if(master.checked&&!prefs.catVolume&&!prefs.musicVolume){$('#catVolume').value=78;$('#musicVolume').value=45}
  update(master.checked)
 };
 for(const el of $$('#mix input[type=range]'))el.oninput=()=>update();
 $('#catVolume').onchange=()=>{roomAudio.unlock();roomAudio.play('play',true)};
 for(const b of $$('[data-sample]'))b.onclick=()=>{roomAudio.unlock();roomAudio.play(b.dataset.sample,true)};
 for(const b of $$('[data-fx]'))b.onclick=()=>{
  roomAudio.unlock();roomAudio.foley(b.dataset.fx,1,{event:'preview'})
 };
 $('#playerMode').onclick=()=>{
  roomAudio.switchPlayer();roomAudio.play('play',true);
  write(prefKey,prefs);refreshSpeaker()
 };
 update()
}
// The meter reacts to decoded samples from the actual output bus.
setInterval(()=>{
 if(ui!=='mixer'||document.hidden)return;
 const meter=$('#signal');
 if(!meter)return;
 meter.classList.toggle('live',roomAudio.signal())
},120);
function refreshSpeaker(){
 const a=$('#sound'),on=prefs.sound&&!!(prefs.catVolume||prefs.musicVolume);
 const status=roomAudio.state,blocked=status==='blocked',playing=on&&status==='ready';
 a.setAttribute('aria-pressed',String(playing));
 a.title=playing?'調整貓聲與音樂':'開啟貓聲與音樂';
 a.setAttribute('aria-label',a.title);
 drawIcon(a.firstElementChild,playing?'on':'off');
 const ask=$('#audioPrompt');
 ask.hidden=!(on?(status==='idle'||blocked):!prefs.soundChoice);
 $('#startLabel').textContent=blocked?'重新開啟聲音':'開啟貓聲和音樂';
 const hint=$('#mixHint');
 if(!hint)return;
 const mode=$('#playerMode');
 mode.hidden=!on;
 mode.textContent=prefs.direct?'切回標準播放':'沒聽到？改用相容播放';
 hint.textContent=!prefs.sound?'已靜音，音量設定會保留。':
  !on?'兩個音量都為零，請拉高音量。':
  blocked?'播放中斷，請點下方按鈕切換播放方式。':
  status==='starting'?'正在啟動聲音…':
  prefs.direct?'已使用相容播放。請用手機音量鍵調整音量。':
  '試聽時可按手機音量鍵調高媒體音量。';
 hint.classList.toggle('failed',on&&blocked)
}
$('#startAudio').onclick=()=>{
 if(roomAudio.state==='blocked'){mixer();return}
 enableSound()
};
$('#dismissAudio').onclick=()=>{
 prefs.sound=false;prefs.soundChoice=true;roomAudio.mix();refreshSpeaker();write(prefKey,prefs)
};
icons();
for(let i=0;i<25;i++){
 const f=document.createElement('i');
 f.style.cssText='left:'+(20+Math.random()*60)+'%;top:'+(24+Math.random()*53)+'%;animation-delay:'+(-5.5*Math.random())+'s';
 $('#glints').append(f)
}
const pets=[0].map(id=>{
 const el=document.createElement('button');el.className='pet';el.id='cat'+id;
 el.innerHTML='<span class="shadow"></span><canvas width="64" height="64" class="fur"></canvas><span class="tag">'+icon('heart')+'<span></span></span><span class="bubble" hidden></span><span class="zzz"><small>z</small> Z</span><canvas class="prop" hidden></canvas>';
 $('#pets').append(el);icons(el);
 const p={id,el,ctx:el.querySelector('.fur').getContext('2d'),tag:el.querySelector('.tag'),bubble:el.querySelector('.bubble'),prop:el.querySelector('.prop'),shadow:el.querySelector('.shadow'),side:id,
   pose:'sit',dir:id?-1:1,began:performance.now(),until:0,next:performance.now()+7500+id*5500,x:0,y:0,z:0,tx:0,ty:0,drag:null,pinned:false,lastFrame:''};
 el.addEventListener('pointerdown',e=>beginDrag(e,p));
 el.addEventListener('pointermove',e=>moveDrag(e,p));
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>finishDrag(e,p));
 el.addEventListener('click',e=>{if(e.detail===0&&!p.drag&&performance.now()-(p.lastTouch||-2000)>500)interact('pet',id)});
 el.addEventListener('contextmenu',e=>e.preventDefault());return p;
});
let W,H,S,ground,compact,first=true;
function layout(){
 const oldW=W,oldY=ground;
 W=$('#home').clientWidth;H=$('#home').clientHeight;S=Math.min(W*.38,H*.36);
 const top=$('#dock').getBoundingClientRect().top;
 compact=W<=670||W/H<=.8;
 ground=Math.min(H*(compact?.735:.786),top-Math.max(16,H*.055));
 if(H<=520&&W>H)ground=top-15;
 if(P.active)P.layout(W,H,ground);
}
function place(p){
 const el=p.el;
 const pos=[p.x,p.y,p.z,state.selected,ground].join('/');
 if(p.placed===pos)return;
 p.placed=pos;
 el.style.transform='translate3d('+p.x.toFixed(3)+'px,'+(p.y-p.z).toFixed(3)+'px,0) translate(-50%,-100%)';
 fitLabel(p);
 p.shadow.style.transform='translateY('+p.z+'px) scale('+Math.max(.57,1-p.z/(p.photoSize||S)*1.7)+')';
 el.style.zIndex=String(2+(p.id===state.selected?2:0)+(p.y>ground?1:0));
}
function pose(p,mode,ms=0){
 p.cue={name:mode,brief:!!ms};
 p.pose=mode;p.began=performance.now();p.until=ms&&(!p.actor||!prefs.motion)?p.began+ms:0;p.z=0;p.lastFrame='';
 p.next=p.began+(mode==='sit'?5500+Math.random()*9300:0);
 p.el.classList.toggle('sleep',mode==='sleep');p.el.classList.toggle('drag',mode==='drag');
 p.prop.hidden=p.actor||mode!=='eat'&&mode!=='play';p.prop.dataset.key='';
 if(!p.prop.hidden&&!P.active){drawIcon(p.prop,mode==='eat'?'feed':'ball');p.prop.style.cssText=mode==='eat'?'':'width:25%;bottom:2%;left:'+(p.dir>0?95:5)+'%'}
 if(mode==='sit'||mode==='sleep')p.dir=p.x>W/2?-1:1;
}
function fitLabel(p){
 const label=p.bubble.hidden?p.tag:p.bubble;
 const title=label.textContent;
 if(p.measureFor!==label||title!==p.measureName||W!==p.measureWidth){
  p.measureFor=label;p.measureName=title;p.measureWidth=W;
  p.edge=label.offsetWidth/2+6
 }
 const edge=p.edge;
 label.style.marginLeft=(bound(p.x,edge,W-edge)-p.x)+'px'
}
function speak(p,text,duration=1800){
 clearTimeout(p.speech);p.bubble.textContent=text;
 p.bubble.hidden=!text;p.tag.hidden=!!text;
 fitLabel(p);
 if(text)p.speech=setTimeout(()=>speak(p,''),duration)
}
function burst(p,kind='heart'){
 if(!prefs.motion)return;
 for(let i=0;i<5;i++){const f=document.createElement('canvas');
  drawIcon(f,i%2?'spark':kind);f.className='fx';
  f.style.cssText='left:'+(p.x+S*(i-2)*.145)+'px;top:'+(p.y-S*.69+Math.abs(i-2)*10)+'px;--x:'+((i-2)*22)+'px;animation-delay:'+(i%3)*.07+'s;opacity:0';
  $('#effects').append(f);setTimeout(()=>f.remove(),1350)
 }
}
function refresh(){
 if(state.selected>=P.count)state.selected=0;
 const id=state.selected,p=pets[id];refreshSpeaker();
 $('#glints').hidden=!prefs.motion;
 $('#petName').textContent=state.names[id];P.stamp($('#face').getContext('2d'),id,'base');
 $('.portrait').style.background=id?'#b3dfcc':'#ffdd9f';
 for(const k of ['love','food']){
  const n=Math.round(state[k][id]),m=$('#'+k);m.setAttribute('aria-valuenow',n);m.firstElementChild.style.width=n+'%'
 }
 $('#profile').title=state.names[id]+' · 親密度 '+state.love[id]+' · 飽足感 '+state.food[id]+'，點一下查看狀態';
 for(const [j,q] of pets.entries()){
  q.el.classList.toggle('active',id===j);q.tag.lastElementChild.textContent=state.names[j];q.el.setAttribute('aria-label',state.names[j]+(q.actor?'，點一下叫牠過來，拖曳抱起':'，點一下摸摸，拖曳抱起'));
  q.el.setAttribute('aria-pressed',String(j===id));if(W&&!q.el.hidden)fitLabel(q);
 }
 const sleep=$('[data-act=sleep]');sleep.classList.toggle('active',p.pose==='sleep');sleep.lastElementChild.textContent=p.pose==='sleep'?'叫醒':'睡覺';
 drawIcon(sleep.firstElementChild,p.pose==='sleep'?'sun':'sleep');
 $('#countdown').hidden=!state.focusEnd;$('#countdown span').textContent=state.names[state.focusCat]+' 陪你專注';
 $('[data-act=focus]').classList.toggle('active',!!state.focusEnd);
 updateTime()
}
function enjoy(id,f,l){
 state.food[id]=bound(state.food[id]+f,0,100);state.love[id]=bound(state.love[id]+l,0,100)
}
function pet(p){
 // A new pose replaces the cue, so a meal, nap or toy breaks the sequence.
 // Let a cat already coming over finish the approach even with rapid taps.
 const now=performance.now(),prior=p.cue?.comfort;
 if(prior?.roll&&!prior.done){
  if(!prefs.motion)p.until=now+3600;
  speak(p,'呼嚕呼嚕…',1250);burst(p);return
 }
 const strokes=(prior?.strokes||[]).filter(t=>now-t<=12000);
 strokes.push(now);
 const roll=strokes.length>=3;
 if(p.actor&&prefs.motion){
  if(!prior||prior.done)pose(p,'nuzzle',2050);
  if(strokes.length===2)speak(p,'再摸一下～',1450);
  if(strokes.length>1)burst(p)
 }else{
  pose(p,roll?'belly':'happy',roll?3600:12000);
  speak(p,roll?'好舒服～':strokes.length===2?'再摸一下～':'呼嚕呼嚕…')
 }
 p.cue.comfort={strokes:roll?[]:strokes,roll,done:false}
}
function interact(act,id=state.selected){
 if(act==='play'&&P.toys())return;
 if(act==='litter'){P.litter();return}
 if(act==='album'){P.album();return}
 if(act==='focus'){focusSheet();return}
 const p=pets[id];if(p.drag||act==='feed'&&p.cue?.name==='dinner'&&p.pose==='dinner')return;
 state.selected=id;if(act!=='feed'&&(act!=='pet'||!prefs.motion))playSound(act==='sleep'&&p.pose==='sleep'?'wake':act);speak(p,'');
 switch(act){
 case 'feed':{
  pose(p,'dinner',3650);break
 }
 case 'pet':
  enjoy(id,0,10);pet(p);break;
 case 'play':
  enjoy(id,-5,8);p.dir=p.x>W/2?-1:1;pose(p,'play',3100);burst(p);break;
 case 'sleep':
  if(p.pose==='sleep'){pose(p,'happy',1350);speak(p,'早安呀！',1200)}else{pose(p,'sleep')}
  break
 }
 save();
}
function beginDrag(e,p){
 if(e.button!==0||e.isPrimary===false||p.drag||pets.some(b=>b.drag))return;
 p.el.setPointerCapture(e.pointerId);p.drag={pid:e.pointerId,x:e.clientX,y:e.clientY,ox:p.x,oy:p.y,moved:false};
}
function moveDrag(e,p){
 const a=p.drag;if(!a||a.pid!==e.pointerId)return;
 const dx=e.clientX-a.x,dy=e.clientY-a.y;
 if(!a.moved&&Math.hypot(dx,dy)<7)return;
 if(!a.moved){
  a.moved=true;state.selected=p.id;speak(p,'');
  if(!p.actor)pose(p,'drag');
  p.el.classList.add('drag');p.shadow.hidden=false;
  P.pickUp(p);refresh()
 }
 P.position(p,a.ox+dx,a.oy+dy)
}
function finishDrag(e,p){
 const a=p.drag;if(!a||a.pid!==e.pointerId)return;
 // A short swipe can arrive in a single native pointerup.
 if(e.type==='pointerup'&&!a.moved&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>=7)moveDrag(e,p);
 p.lastTouch=performance.now();p.drag=null;
 if(P.editing&&!a.moved){P.tune(p.id);return}
 if(!a.moved){
  if(e.type==='pointerup'){
   if(!p.actor&&p.pose==='sleep')interact('sleep',p.id);else interact('pet',p.id)
  }
  return
 }
 p.shadow.hidden=false;p.el.classList.remove('drag');
 if(e.type!=='pointerup')P.position(p,a.ox,a.oy);
 P.setDown(p);
 if(e.type==='pointerup'){P.sendPosition(p,W,H);save()}
}
let lastDraw=-100;
function animate(now){
 requestAnimationFrame(animate);
 if(!P.visible||document.hidden||book.isOpen()||now-lastDraw<1000/60-1)return;
 lastDraw=now;
 for(const p of pets){
  if(p.el.hidden)continue;
  if(p.until&&now>=p.until)pose(p,'sit');
  place(p);P.render(p,now);
 }
}
const sheet=$('#sheet'), content=$('#content');
function closeSheet(){if(sheet.open)sheet.close();ui='';preFocusEl?.focus?.({preventScroll:true});preFocusEl=null}
function dialog(view,title,html){
 ui=view;
 $('#heading').textContent=title;content.innerHTML=html;
 icons(content);
 $$('[data-stamp]').forEach(c=>P.stamp(c.getContext('2d'),Number(c.dataset.stamp),c.dataset.pose));
 if(!sheet.open){preFocusEl=document.activeElement;sheet.showModal()}
 sheet.scrollTop=0;
}
function profile(){
 const rows=pets.slice(0,P.count).map((p,i)=>'<button class="choice catChoice '+(state.selected===i?'chosen':'')+'" data-choose="'+i+'" aria-pressed="'+(state.selected===i)+'">'+stamp(i)+'<span><strong>'+name(i)+'</strong><span class="low">親密度 '+state.love[i]+'　飽足感 '+state.food[i]+'</span></span><i></i></button>').join('');
 dialog('profile','我的貓咪',rows+'<p class="hint">12 秒內摸 3 次，牠會舒服地翻肚。按住拖曳可以抱起牠。</p><button class="sub" data-do="settings">設定名字</button>')
}
function settings(){
 dialog('settings','房間設定','<form id="edit"><div class="editNames">'+pets.slice(0,P.count).map((p,i)=>'<label>'+stamp(i)+'<span>貓咪<input type="text" id="name'+i+'" maxlength="6" required aria-label="貓咪的名字" value="'+name(i)+'" autocomplete="off"></span></label>').join('')+'</div><label class="switch">自由走動與玩耍<input type="checkbox" id="roam" '+(prefs.roam?'checked':'')+'></label><label class="switch">播放動畫<input type="checkbox" id="motion" '+(prefs.motion?'checked':'')+'></label><div id="cameraOptions"><label class="switch">活動頻率<select id="tempo"><option value="slow">偶爾</option><option value="natural">悠閒</option><option value="active">活潑</option></select></label><label class="switch">4K 升頻<input type="checkbox" id="uhd" '+(prefs.uhd?'checked':'')+'></label><p class="hint">開啟後以 4K 畫布合成，會增加耗電。若播放不順，可關閉此選項。</p></div><p class="hint">設定和進度保存在這台裝置。</p><button class="primary" type="submit">儲存設定</button></form><button class="textBtn" data-do="transfer">轉移進度</button>')
 $('#roam').parentElement.hidden=!P.duckMode;$('#cameraOptions').hidden=!P.duckMode;
 const tempo=$('#tempo'),roam=$('#roam');
 tempo.value=prefs.pace;
 const updateTempo=()=>tempo.disabled=!roam.checked||!$('#motion').checked;
 roam.onchange=$('#motion').onchange=updateTempo;updateTempo();
 $('#edit').onsubmit=e=>{
  e.preventDefault();
  const items=[$('#name0')];
  for(const f of items)if(!f.value.trim()){f.setCustomValidity('請輸入名字');f.reportValidity();f.oninput=()=>f.setCustomValidity('');return}
  items.forEach((f,i)=>state.names[i]=f.value.trim());prefs.roam=$('#roam').checked;const changed=prefs.motion!==$('#motion').checked;
  prefs.motion=$('#motion').checked;prefs.pace=tempo.value;prefs.uhd=$('#uhd').checked;
  if(changed){P.resetMode();book.rollover(true)}
  if(changed)for(const p of pets)if(p.actor)pose(p,p.pose==='sleep'?'sleep':'sit');
  write(prefKey,prefs);closeSheet();save();layout();notice('已儲存設定')
 }
}
function transfer(){
 const payload=JSON.stringify([state.names,state.food,state.love,state.selected,book.export()]);
 const code='DUCK2-'+btoa(String.fromCharCode(...new TextEncoder().encode(payload)));
 dialog('transfer','轉移進度','<p class="hint">進度碼包含貓名、親密度、飽足感和手帳進度。圖鑑相片、佈置與專注計時會留在原來的裝置。</p><label class="transfer">這裡的進度碼<textarea id="export" readonly rows="2" spellcheck="false"></textarea></label><button id="copy" class="sub">複製進度碼</button><label class="transfer incoming">從另一個房間帶回進度<textarea id="import" rows="2" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="貼上另一份進度碼"></textarea></label><p role="status" id="preview"></p><button id="restore" class="primary" disabled>套用進度</button>');
 const from=$('#export'),to=$('#import'),status=$('#preview'),apply=$('#restore'),cp=$('#copy');
 from.value=code;
 cp.onclick=async()=>{
  try{await navigator.clipboard.writeText(code);cp.textContent='已複製'}
  catch{from.focus();from.select();from.setSelectionRange(0,code.length);cp.textContent=document.execCommand('copy')?'已複製':'請長按上方進度碼複製'}
 };
 let next;
 to.oninput=()=>{
  const input=to.value.replace(/\s+/g,'');next=null;apply.disabled=true;status.textContent='';
  if(!input)return;
  try{
   if(input.length>12000||!/^DUCK[12]-/.test(input))throw Error();
   const [names,food,love,selected,history]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(input.slice(6)),c=>c.charCodeAt(0))));
   const data={...state,names,food,love,selected};
   if(!valid(data)||names.some(n=>n.length>6||/[\x00-\x1F]/.test(n))||![...food,...love].every(Number.isInteger))throw Error();
   const newer=input.startsWith('DUCK2-');
   if(newer&&!window.MumuProgress.valid(history))throw Error();
   next={data:{names,food,love,selected},history:newer?history:null};
   status.textContent=names.slice(0,P.count).map((n,i)=>n+'（親密度 '+love[i]+'、飽足感 '+food[i]+'）').join('、')+(newer?'。套用會取代名字、數值及手帳（'+history.xp+' 點）。原有相片只保留相同紀錄，請先另存目前進度碼。':'。舊版進度碼只取代目前的名字和數值。');
   apply.disabled=false;
  }catch{status.textContent='無法讀取，請確認已複製完整進度碼。'}
 };
 apply.onclick=()=>{if(!next)return;Object.assign(state,next.data);if(next.history)book.restore(next.history);closeSheet();save();notice('已帶回貓咪的進度！')};
}
const remaining=()=>{let n=Math.max(0,Math.ceil((state.focusEnd-Date.now())/1000));return pad(Math.floor(n/60))+':'+pad(n%60)};
function updateTime(){
 const d=new Date(),clock=pad(d.getHours())+':'+pad(d.getMinutes());
 if($('#clock').textContent!==clock)$('#clock').textContent=clock;
 const str=state.focusEnd?remaining():pad(prefs.minutes)+':00';
 $$('.remaining').forEach(el=>el.textContent=str);
 const bar=$('#timebar');
 if(bar)bar.style.width=(state.focusEnd?bound(100*(Date.now()-state.focusStart)/(state.focusEnd-state.focusStart),0,100):0)+'%'
}
function focusSheet(){
 const active=!!state.focusEnd, cat=active?state.focusCat:state.selected;
 dialog('focus','陪我專注','<div class="focusCard">'+stamp(cat,'sleep')+'<strong>'+name(cat)+' 陪你專心</strong><div class="digits remaining"></div>'+(active?'<div class="progress"><div id="timebar"></div></div>':'<div class="segments">'+[5,15,25,50].map(n=>'<button class="choice" data-mins="'+n+'" aria-pressed="'+(prefs.minutes===n)+'">'+n+' 分</button>').join('')+'</div>')+'</div><p class="hint">'+(bridge?'開始後可在鎖定畫面與支援的動態島查看倒數。':'計時會依結束時間接續。離開網頁後，回到房間就能看到進度。')+'</p>'+(active?'<button class="primary" data-do="back">回到房間</button><button class="textBtn" data-do="stop">提前結束</button>':'<button class="primary" data-do="start">開始專注</button>'));
 updateTime()
}
function start(){
 if(state.focusEnd){focusSheet();return}
 state.focusStart=Date.now();state.focusEnd=state.focusStart+60000*prefs.minutes;state.focusCat=state.selected;
 closeSheet();for(const p of pets){speak(p,'');if(p.pose==='walk')pose(p,'sit')}
 const p=pets[state.selected];pose(p,'sit');speak(p,'我陪你！');playSound('focus');save('start')
}
function finish(done){
 if(!state.focusEnd)return;
 const p=pets[state.focusCat];
 state.focusStart=state.focusEnd=0;
 if(done){book.record('focus');enjoy(p.id,0,5);pose(p,'happy',2500);burst(p);playSound('end')}
 if(ui==='focus'||ui==='phone')closeSheet();
 save('stop');notice(done?'專注完成！休息一下吧。':'已結束專注',3600)
}
function phone(tab='widget'){
 const i=state.selected,f=state.focusEnd?state.focusCat:i;
 const widget='<div class="mock homeScreen"><div class="widget">'+stamp(i)+'<div><strong>'+name(i)+'</strong><p>親密度 '+state.love[i]+'　飽足感 '+state.food[i]+'</p></div><div class="mockBtns"><button data-care="feed">'+icon('feed')+'餵食</button><button data-care="pet">'+icon('heart')+'摸摸</button></div></div></div>';
 const live='<div class="mock lockScreen"><div class="island">'+stamp(f)+'<span class="remaining"></span></div><div class="lockCard">'+stamp(f,'sleep')+'<div>'+name(f)+' 陪你專注</div><span class="remaining"></span></div></div>';
 const hint=tab==='widget'?(bridge?'長按主畫面空白處，選擇加入小工具，搜尋「貓日和」。':'可以試按餵食或摸摸，數值會同步到房間。Safari 用分享選單的「加入主畫面」可建立網站圖示。互動小工具需安裝 iOS App。'):(bridge?'從 App 開始專注，鎖定畫面會顯示倒數。動態島需支援的機型。':'圖中是動態島和鎖定畫面的示意。網站可計時，實際顯示即時動態需安裝 iOS App。');
 dialog('phone',bridge?'iPhone 使用方式':'iPhone 預覽','<div class="tabs"><button data-phone="widget" aria-pressed="'+(tab==='widget')+'">主畫面小工具</button><button data-phone="live" aria-pressed="'+(tab==='live')+'">動態島與鎖定畫面</button></div>'+(tab==='widget'?widget:live)+'<div class="caption">模擬畫面</div><p class="hint">'+hint+'</p>'+(tab==='widget'?'<button class="primary" data-do="back">回到房間</button>':'<button class="primary" data-do="focus">'+(state.focusEnd?'查看專注計時':'設定專注時間')+'</button>'));
 if($('.mock'))$('.mock').style.backgroundImage='url("'+P.background+'")';
 updateTime()
}
content.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.choose!==undefined){state.selected=Number(d.choose);closeSheet();save();playSound('touch');burst(pets[state.selected]);return}
 if(d.mins){prefs.minutes=+d.mins;write(prefKey,prefs);$$('[data-mins]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));updateTime();return}
 if(d.phone){phone(d.phone);return}
 if(d.care){
  if(d.care==='feed'){closeSheet();interact('feed');return}
  interact(d.care);phone('widget');
  const c=$('.widget canvas');P.stamp(c.getContext('2d'),state.selected,d.care==='feed'?'eat':'happy');
  setTimeout(()=>{if(c.isConnected)P.stamp(c.getContext('2d'),state.selected,'base')},820);return
 }
 if(d.do)({settings,transfer,focus:focusSheet,stop:()=>finish(false),start,back:closeSheet})[d.do]?.()
});
$('#gear').onclick=settings;$('#profile').onclick=profile;$('#phone').onclick=()=>phone();
$('#close').onclick=closeSheet;sheet.oncancel=e=>{e.preventDefault();closeSheet()};
sheet.onclick=e=>{if(e.target===sheet){const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSheet()}};
$('#sound').onclick=mixer;
$('#countdown').onclick=focusSheet;
$$('[data-act]').forEach(b=>b.onclick=()=>interact(b.dataset.act));
let synced=!bridge;
function tick(){
 if(document.hidden||!synced)return;
 book.rollover();
 if(state.focusEnd&&Date.now()>=state.focusEnd)finish(true);
 updateTime()
}
function adopt(next){
 state=migrate(next);write(key,state);refresh();
 if(ui==='focus')focusSheet();if(ui==='profile')profile();if(ui==='phone')phone($('.island')?'live':'widget')
}
window.nekoReceive=msg=>{
 if(msg?.type==='notice'){notice(String(msg.text),4700);return}
 if(msg?.type!=='sync')return;
 synced=true;
 if(valid(msg.state)&&(msg.force||msg.state.updatedAt>=state.updatedAt))adopt(msg.state);
 else if(!state.updatedAt)save();
 else native('save');
 tick()
};
window.addEventListener('storage',e=>{
 if(e.key!==key||bridge)return;
 const data=read(key);if(valid(data)&&data.updatedAt>state.updatedAt)adopt(data)
});
document.addEventListener('visibilitychange',()=>{
 if(bridge){synced=false;if(!document.hidden)native('ready')}
 if(!document.hidden){layout();tick()}
});
window.addEventListener('resize',layout);
if(window.ResizeObserver){const observer=new ResizeObserver(layout);for(const node of $$('#dock,#countdown,#home header'))observer.observe(node)}
const book=window.MumuBook.create({prefs,notice,name:()=>state.names[0],perform(k){
 if(k==='settings'){settings();return}
 if(window.MumuProgress.toys.includes(k)){
  if(!prefs.motion){settings();return}
  P.toy(k);return
 }
 if(k==='pet'||k==='feed'){interact(k);return}
 const p=pets[0];if(p.drag||p.lift)return;
 if(k==='sleep'&&p.el.classList.contains('sleep')&&p.el.dataset.pose==='sleep'&&(!prefs.motion||['m05','lapcat'].includes(p.el.dataset.clip)))book.record('sleep',P.photo);
 else{pose(p,k==='cross'?'toTable':k);save()}
}});
P.init({book,moment:book.record,foley:roomAudio.foley,
 ate:()=>{
  enjoy(0,20,3);save()
 },
 call:()=>interact('pet'),played:()=>{enjoy(0,-2,5);speak(pets[0],'');save()},
 caress:phase=>{
  const p=pets[0],comfort=p.cue?.comfort;
  playSound('pet');
  speak(p,phase==='belly'?'好舒服～':comfort?.strokes.length===2?'再摸一下～':'呼嚕呼嚕…',1550);burst(p)
 },
 clipSound:clip=>{if(!state.focusEnd&&!sheet.open)roomAudio.scene(clip)},preferences:()=>write(prefKey,prefs),pets,state:()=>state,prefs,layout,pose,speak,place,refresh,notice,save,finish:()=>finish(false),
 enter(){
  P.syncNames();refresh();
 }
});
refresh();layout();requestAnimationFrame(animate);
if(bridge)native('ready');else tick();
setInterval(tick,500);
})();
