'use strict';
// Room-local care clock. Only a completed visit dirties the tray.
// Use wall time for reminders even when the animation clock is paused.
window.MumuCare=({popup,close,notice,visit,locate,cleaned,changed})=>{
 const key='nekobiyori.care.v1',minute=60000,limit=6;
 const intervals=[1,15,30,60,120,240],routine=['pee','pee','poop'];
 const $=selector=>document.querySelector(selector);
 const button=$('#actions [data-act=litter]'),studio=$('#studio');
 let clock=-1,timer,warned=false,view,rendered;
 function parse(raw){
  try{
   const x=JSON.parse(raw);
   const count=n=>Number.isInteger(n)&&n>=0&&n<=limit;
   if(x&&count(x.pee)&&count(x.poop)&&x.pee+x.poop<=limit&&
    intervals.includes(x.minutes)&&[0,1,2].includes(x.step)&&
    Number.isSafeInteger(x.nextAt)&&x.nextAt>0&&
    Number.isSafeInteger(x.dirtyAt)&&Number.isSafeInteger(x.dueAt)&&
    (x.pee+x.poop?x.dirtyAt>=0&&x.dueAt>x.dirtyAt:!x.dirtyAt&&!x.dueAt)){
     if(!Array.isArray(x.order)||x.order.length!==x.pee+x.poop||
        x.order.filter(k=>k==='pee').length!==x.pee||x.order.filter(k=>k==='poop').length!==x.poop){
      x.order=[...Array(x.pee).fill('pee'),...Array(x.poop).fill('poop')]
     }
     return x
    }
  }catch{}
  return null
 }
 function load(){try{return parse(localStorage.getItem(key))}catch{return null}}
 let state=load();
 function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}
  catch{if(!warned){warned=true;notice?.('這次的貓砂紀錄只能保留到關閉遊戲。')}}
 }
 if(!state){
  state={pee:0,poop:0,order:[],step:0,nextAt:Date.now()+3*minute,minutes:120,dirtyAt:0,dueAt:0};
  save()
 }
 function update(now){
  const total=state.pee+state.poop,full=total>=limit,flies=total>0&&now>=state.dueAt;
  view={...state,total,full,flies,nextKind:routine[state.step]};
  if(button){
   button.classList.toggle('needsScoop',flies||full);
   button.classList.toggle('hasLitter',total>0);
   button.title=flies?'貓砂盆該清理了':full?'貓砂盆已滿':total?'貓砂盆有 '+total+' 處待清理':'貓砂盆';
   button.setAttribute?.('aria-description',total?button.title:'貓砂盆很乾淨')
  }
  refresh(now)
 }
 function commit(now=Date.now()){
  save();update(now);changed?.()
 }
 function due(){return !view.full&&Date.now()>=view.nextAt?view.nextKind:null}
 function used(kind){
  if((kind!=='pee'&&kind!=='poop')||view.full)return false;
  const now=Date.now();
  if(!view.total){state.dirtyAt=now;state.dueAt=now+state.minutes*minute}
  state[kind]++;state.order.push(kind);
  state.step=kind==='poop'?0:Math.min(2,state.step+1);
  state.nextAt=now+(20+Math.floor(26*Math.random()))*minute;
  commit(now);return true
 }
 function fed(){
  const soon=Date.now()+90000;
  if(state.nextAt>soon){state.nextAt=soon;commit()}
 }
 function clean(){
  if(!view.total)return;
  const now=Date.now();
  state.order=[];state.pee=state.poop=state.dirtyAt=state.dueAt=0;
  // Do not make up for missed visits immediately after scooping a full tray.
  if(state.nextAt<=now)state.nextAt=now+3*minute;
  commit(now);close();cleaned();notice?.('貓砂盆清乾淨了！')
 }
 function tick(){
  const now=Date.now(),second=Math.floor(now/1000);
  if(clock===second&&view.flies===Boolean(view.total&&now>=view.dueAt))return;
  clock=second;
  if(view.flies!==Boolean(view.total&&now>=view.dueAt)){
   update(now);changed?.();
   if(view.flies&&!studio?.open&&!document.hidden)notice?.('貓砂盆該清理了，點「貓砂」就能整理。',3900)
  }else refresh(now)
 }
 function duration(minutes){return minutes<60?minutes+' 分鐘':minutes/60+' 小時'}
 const pad=n=>String(n).padStart(2,'0');
 function remaining(ms){
  const sec=Math.ceil(Math.max(0,ms)/1000);
  return (sec>=3600?Math.floor(sec/3600)+' 小時 ':'')+pad(Math.floor(sec/60)%60)+' 分 '+pad(sec%60)+' 秒'
 }
 function refresh(now){
  if(!studio?.open||!$('#trayCare'))return;
  const {flies,total,full,pee,poop,dueAt,minutes}=view;
  if(total||rendered!==view){
   const message=flies?'逾時 '+remaining(now-dueAt):total?'還有 '+remaining(dueAt-now):'目前不用清理';
   if($('#trayTime').textContent!==message)$('#trayTime').textContent=message
  }
  if(rendered===view)return;
  rendered=view;
  $('#trayCare').classList.toggle('urgent',flies||full);
  $('#traySummary').textContent=flies?'有蒼蠅了，該清理囉':full?'貓砂盆滿了':total?'有 '+total+' 處待清理':'貓砂盆很乾淨';
  $('#trayCounts').textContent='尿塊 '+pee+' 處　便便 '+poop+' 處';
  $('#trayInterval').value=String(minutes);
  $('#trayHelp').textContent=flies?'清理後蒼蠅就會飛走。新的時間從下次使用起算。':
   '從清理後第一次使用起算，超時就會出現蒼蠅。';
  $('#trayClean').disabled=!total;
  $('#trayPee').disabled=$('#trayPoop').disabled=full
 }
 function open(){
  tick();
  popup('貓砂盆',`<section id="trayCare">
   <div class="trayBanner">
    <img src="mumu/tray.webp" alt="">
    <div><strong id="traySummary" aria-live="polite"></strong>
     <p id="trayCounts"></p></div>
   </div>
   <div class="trayActions">
    <button id="trayLocate">看砂盆</button><button id="trayClean">清理貓砂</button>
   </div>
   <label class="traySetting" for="trayInterval">多久後要清理
    <select id="trayInterval" aria-describedby="trayHelp">${intervals.map(m=>'<option value="'+m+'">'+duration(m)+'</option>').join('')}</select>
   </label>
   <p id="trayTime"></p>
   <p id="trayHelp"></p>
   <div class="trayActions">
    <button id="trayPee">帶去尿尿</button><button id="trayPoop">帶去便便</button>
   </div>
  </section>`,close);
  rendered=null;refresh(Date.now());
  $('#trayClean').onclick=clean;
  $('#trayLocate').onclick=()=>{close();locate()};
  const go=kind=>{if(!view.full){close();visit(kind)}};
  $('#trayPee').onclick=()=>go('pee');
  $('#trayPoop').onclick=()=>go('poop');
  $('#trayInterval').onchange=e=>{
   const n=Number(e.target.value),now=Date.now();
   if(!intervals.includes(n))return;
   state.minutes=n;
   if(view.total&&now<state.dueAt)state.dueAt=state.dirtyAt+n*minute;
   commit(now)
  };
  // The main room clock may pause under a modal.
  clearInterval(timer);timer=setInterval(tick,1000);
  studio.addEventListener('close',()=>clearInterval(timer),{once:true})
 }
 update(Date.now());
 window.addEventListener('storage',event=>{
  if(event.key!==key)return;
  const incoming=parse(event.newValue);
  if(incoming){state=incoming;update(Date.now());changed?.()}
 });
 return {open,get:()=>view,due,used,fed,tick}
};
