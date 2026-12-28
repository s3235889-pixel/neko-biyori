'use strict';
(() => {
 let serial=0;
 const places=['左邊','中間','右邊'];
 const choose=n=>Math.floor(Math.random()*n);
 const instances=new WeakMap();

 function cup(id){
  return `<svg viewBox="0 0 100 95" aria-hidden="true">
   <defs>
    <linearGradient id="${id}p">
     <stop stop-color="#dca770"/><stop offset=".14" stop-color="#fff5dc"/><stop offset=".37" stop-color="#fff9e8"/><stop offset=".8" stop-color="#ebcba0"/><stop offset="1" stop-color="#bc855b"/>
    </linearGradient>
    <linearGradient id="${id}s">
     <stop stop-color="#24483b"/><stop offset=".22" stop-color="#598068"/><stop offset=".54" stop-color="#426852"/><stop offset=".9" stop-color="#244b3c"/><stop offset="1" stop-color="#17382e"/>
    </linearGradient>
   </defs>
   <path fill="url(#${id}p)" stroke="#a16846" stroke-width=".8" d="M16 10Q51 0 84 10L94 82Q52 96 6 82Z"/>
   <ellipse cx="50" cy="10" rx="34" ry="7" fill="#fff7dd" stroke="#b4835f" stroke-width=".85"/>
   <ellipse cx="50" cy="10" rx="29.5" ry="4.6" fill="#efd7b4"/>
   <path d="M21 11C23 5 70 4 79 11" fill="none" stroke="#b58458" opacity=".47" stroke-width="1.8"/>
   <path fill="url(#${id}s)" d="M14 26Q50 37 86 26L92 64Q50 78 8 64Z"/>
   <path d="M14 30Q50 41 86 30M11 61Q50 74 89 61" stroke="#f8e7b7" opacity=".64" fill="none" stroke-width=".9" stroke-dasharray="2.5 2.5"/>
   <circle cx="50" cy="51" r="16" fill="#1e4230" opacity=".55"/>
   <circle cx="50" cy="50" r="15.5" fill="#f7e6bf"/>
   <circle cx="50" cy="50" r="13.5" stroke="#ad7444" fill="none" stroke-dasharray="1.5 1.7"/>
   <g fill="#bd622c" transform="rotate(-13 50 50)">
    <ellipse cx="43" cy="48" rx="2" ry="2.8"/><ellipse cx="47.5" cy="44.5" rx="2.1" ry="3"/><ellipse cx="52.5" cy="44.5" rx="2.1" ry="3"/><ellipse cx="57" cy="48" rx="2" ry="2.8"/>
    <path d="M44 54Q50 43 56 54C58 60 53 57 50 57S42 60 44 54"/>
   </g>
   <path d="M7 79Q50 94 93 79" stroke="#af7955" opacity=".4" fill="none" stroke-width="3"/>
   <path d="M6 81Q50 96 94 81" stroke="#936040" fill="none" stroke-linecap="round" stroke-width="7"/>
   <path d="M6 80.5Q50 95.5 94 80.5" stroke="url(#${id}p)" fill="none" stroke-linecap="round" stroke-width="6"/>
  </svg>`
 }

 function duck(id){
  return `<svg aria-hidden="true" viewBox="0 0 88 72">
   <defs><radialGradient id="${id}d" cx=".38" cy=".24" r=".77">
   <stop stop-color="#fff593"/><stop offset=".56" stop-color="#ffda31"/><stop offset="1" stop-color="#eda10b"/>
   </radialGradient></defs>
   <ellipse cx="44" cy="64" rx="31" ry="6.5" fill="#6e3e20" opacity=".22"/>
   <path fill="url(#${id}d)" stroke="#c6750c" stroke-width="1.5" d="M18 35C3 8 44-5 53 20Q56 27 52 34Q66 39 77 28C84 52 68 65 44 65Q11 66 11 48Q11 40 18 35Z"/>
   <path d="M13 26Q19 31 27 29C29 37 9 41 5 31Q3 27 13 26Z" fill="#fb8733" stroke="#c66318" stroke-width="1.4"/>
   <path d="M39 45C48 34 56 49 67 40C69 54 42 64 39 49" fill="#ffdf46" stroke="#df960d" stroke-width="1.5" stroke-linecap="round"/>
   <circle cx="26" cy="22" r="4.6" fill="#452812"/><circle cx="24.7" cy="20.4" r="1.5" fill="#fff"/>
   <path d="M33 13Q40 12 44 18M43 45Q46 42 52 44" stroke="#fff9bf" stroke-width="3" fill="none" stroke-linecap="round"/>
   <ellipse cx="36" cy="31" rx="5.5" ry="3.2" fill="#ff965d" opacity=".72"/>
  </svg>`
 }

 function mount(root,{onFinish=()=>'',onExit=()=>{},motion=true,best=0,cat='沐沐'}={}){
  instances.get(root)?.();
  const id='mumuCup'+(++serial)+'-',quiet=!motion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const name=typeof cat==='string'&&cat.trim()?cat.trim():'沐沐';
  const el=document.createElement('section');
  el.className='pawplay';
  el.setAttribute('aria-label','小鴨躲哪裡');
  el.innerHTML=`
   <div class="pp-title"><strong>小鴨躲哪裡</strong><span class="pp-best"></span></div>
   <div class="pp-score"><span>第 1 / 3 回合</span><span>找到 0 次</span></div>
   <div class="pp-board" role="group" aria-label="木桌上的三個杯子">
    <svg aria-hidden="true" class="pp-grain" viewBox="0 0 360 188" preserveAspectRatio="none" fill="none">
     <path stroke="#995b2a" opacity=".28" d="M0 54L360 43M0 131L360 128"/>
     <path stroke="#fffada" opacity=".67" d="M0 55L360 44M0 132L360 129"/>
     <g stroke="#a56434" opacity=".21" stroke-linecap="round">
      <path d="M0 9C54 16 94 5 135 9S243 4 320 5M74 17C164 13 182 28 236 15S335 17 360 14M0 22C89 26 99 11 164 24S285 19 354 20M23 38Q104 25 165 35T363 27M-1 45C84 35 122 42 150 42"/>
      <ellipse cx="208" cy="27" rx="16" ry="3" transform="rotate(-3 208 27)"/><ellipse cx="209" cy="27" rx="9" ry="1"/>
      <path d="M0 70Q94 60 148 67T360 62M0 85Q78 78 115 86T266 83T365 78M0 114Q123 99 181 110T362 98M17 120Q89 116 124 118M201 119L360 112M0 153C63 150 104 141 174 151S281 144 360 150M-4 170Q27 166 74 173T202 169T359 167M0 177C70 168 64 193 130 178S250 183 360 174"/>
      <ellipse cx="79" cy="181" rx="15" ry="2.5"/><ellipse cx="81" cy="181" rx="6" ry=".8"/>
     </g>
    </svg>
    <div class="pp-duck">${duck(id)}</div>
    ${places.map((pos,i)=>`<div class="pp-shell" aria-hidden="true"><i></i>${cup(id+i)}</div>`).join('')}
    ${places.map((pos,i)=>`<button type="button" class="pp-hit" aria-label="${pos}的杯子" aria-keyshortcuts="${i+1}" disabled><b>${i+1}</b></button>`).join('')}
   </div>
   <div role="status" aria-atomic="true" class="pp-status"></div>
   <div class="pp-actions"><button type="button" class="pp-exit">回手帳</button><button type="button" class="pp-go">開始挑戰</button></div>`;
  root.replaceChildren(el);
  const find=selector=>el.querySelector(selector);
  const status=find('.pp-status'),go=find('.pp-go'),back=find('.pp-exit'),duckling=find('.pp-duck');
  const cups=Array.from(el.querySelectorAll('.pp-shell')),hits=Array.from(el.querySelectorAll('.pp-hit'));
  let current='intro',round=0,score=0,slot=1,answer=1,raf=0,dead=false;
  let record=Math.max(0,Math.min(3,Math.trunc(+best||0)));
  const win=el.ownerDocument.defaultView;
  const canPlay=()=>!dead&&root.contains(el);
  function clean(){
   if(dead)return;
   dead=true;
   win.cancelAnimationFrame(raf);
   el.removeEventListener('keydown',key);
   for(const btn of [go,back,...hits])btn.onclick=null;
   el.remove();
   instances.delete(root)
  }
  instances.set(root,clean);
  back.onclick=()=>{clean();onExit()};
  function metrics(){
   find('.pp-best').textContent='最佳 '+record+' / 3';
   find('.pp-score span:first-child').textContent='第 '+(round+1)+' / 3 回合';
   find('.pp-score span:last-child').textContent='找到 '+score+' 次'
  }
  function message(line,extra=''){
   status.textContent=line;
   if(extra){
    const s=document.createElement('small');s.textContent=extra;
    status.appendChild(s)
   }
  }
  // Unobserved time in a background tab never advances a shuffle.
  function animate(ms,step,next){
   let prev,elapsed=0;
   function frame(t){
    if(!canPlay())return;
    if(!document.hidden)elapsed+=Math.min(step?115:225,Math.max(0,t-(prev??t)));
    prev=t;
    const u=Math.min(1,elapsed/ms);
    if(step)step(u*u*(3-2*u));
    if(u<1)raf=win.requestAnimationFrame(frame);
    else next()
   }
   raf=win.requestAnimationFrame(frame)
  }
  function place(cup,index,raised=0,front=0){
   cup.style.transform='translate3d('+(index*100)+'%, '+(-raised*62+front*13)+'%, 0)';
   cup.style.zIndex=front>0?'2':'1';
   cup.firstElementChild.style.opacity=String(.45-.29*raised);
   cup.firstElementChild.style.transform='translateY('+(raised*620)+'%)'
  }
  function show(where,height){
   duckling.style.transform='translateX('+(where*100)+'%)';
   cups.forEach((cup,i)=>place(cup,i,i===where?height:0))
  }
  function ready(){
   current='guess';
   hits.forEach(b=>b.disabled=false);
   go.textContent='請選一杯';
   message('小鴨躲在哪個杯子裡？','點一個杯子，或按 1、2、3。');
   if(!el.contains(document.activeElement)||document.activeElement===go)hits[0].focus({preventScroll:true})
  }
  function shuffle(){
   const swaps=round+2,ms=[810,655,535][round];
   let count=0,last=-1;
   function swap(){
    if(count===swaps){ready();return}
    // Always move the duck first. Avoid undoing a swap immediately.
    const eligible=[0,1,2].filter(omit=>omit!==last&&(count||omit!==answer));
    last=eligible[choose(eligible.length)];
    const [a,b]=[0,1,2].filter(i=>i!==last);
    const dir=choose(2)?1:-1;
    message('跟著杯子移動','第 '+(++count)+' 次換位，共 '+swaps+' 次');
    animate(ms,u=>{
     const h=Math.sin(Math.PI*u)*dir;
     place(cups[a],a+(b-a)*u,0,h);
     place(cups[b],b+(a-b)*u,0,-h)
    },()=>{
     if(answer===a)answer=b;else if(answer===b)answer=a;
     // Cups are identical. Reset hit regions to screen order between swaps.
     cups.forEach((c,i)=>place(c,i));
     animate(115,null,swap)
    })
   }
   swap()
  }
  function play(){
   if(!canPlay()||go.disabled)return;
   if(current==='finish'){round=0;score=0}
   else if(current==='result')round++;
   else if(current!=='intro')return;
   current='watch';go.disabled=true;go.textContent=quiet?'記住位置':'看好小鴨';
   hits.forEach(b=>{b.disabled=true;b.removeAttribute('data-mark')});
   metrics();
   slot=answer=choose(3);
   show(slot,1);duckling.hidden=false;
   message('小鴨在'+places[slot]+'，記好囉！',quiet?'等杯子蓋好，找出小鴨。':'接下來杯子會交換位置。');
   animate(quiet?[1800,1280,900][round]:1550,null,()=>{
    function cover(){
     duckling.hidden=true;
     if(quiet){show(slot,0);message('記得是哪一杯嗎？');animate(540+round*340,null,ready)}
     else animate(200,null,shuffle)
    }
    if(quiet)cover();else animate(370,u=>show(slot,1-u),cover)
   })
  }
  function reveal(i){
   if(!canPlay()||current!=='guess')return;
   current='reveal';
   const correct=i===answer;
   hits.forEach((b,j)=>{
    b.disabled=true;
    if(j===answer)b.dataset.mark='found';
    else if(j===i)b.dataset.mark='miss'
   });
   if(correct)score++;
   metrics();duckling.hidden=false;show(answer,0);
   const msg=correct?'找到了！小鴨在'+places[answer]+'。':'原來躲在'+places[answer]+'！';
   message(msg);
   function conclude(){
    if(round===2){
     current='finish';
     record=Math.max(record,score);
     metrics();
     const extra=onFinish(score);
     if(!canPlay())return;
     message(msg+' 找到 '+score+' / 3 次',extra||['下次再一起找找看。','已經抓到訣竅囉。','差一點就全中了！','三次全中！'][score]);
     go.textContent='再玩一局'
    }else{
     current='result';go.textContent='下一回合';
     message(msg,correct?'下一回合會更快一點。':'沒關係，下一回合再試一次。')
    }
    go.disabled=false;go.focus({preventScroll:true})
   }
   function lift(u){cups.forEach((c,j)=>place(c,j,j===i||j===answer?u:0))}
   if(quiet){lift(1);conclude()}else animate(380,lift,conclude)
  }
  function key(e){
   if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||current!=='guess')return;
   if(/^[1-3]$/.test(e.key)){e.preventDefault();reveal(+e.key-1)}
   else if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    hits[(Math.max(0,hits.indexOf(e.target))+(e.key==='ArrowLeft'?2:1))%3].focus()
   }
  }
  el.addEventListener('keydown',key);
  hits.forEach((b,j)=>b.onclick=()=>reveal(j));
  go.onclick=play;
  metrics();show(1,1);
  message('和'+name+'一起找小鴨',quiet?'記住小鴨的位置，等杯子蓋好再選。':'記住有小鴨的杯子，等杯子停下再選。');
  return clean
 }
 window.MumuCups={mount}
})();
