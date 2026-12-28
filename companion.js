'use strict';
// Small, serializable records. Daily pages turn at local midnight; photos live
// separately so a save or a transfer never needs to serialize image data.
window.MumuProgress=(()=>{
 const toys=['yarn','mouse','ball','duck','fish','shrimp','berry','star','melon','bread'];
 const labels=['毛線球','布老鼠','鈴鐺球','小鴨玩偶','小魚布偶','炸蝦布偶','草莓玩偶','星星布偶','西瓜球','可頌玩偶'];
 const levels=[0,5,25,65,130,220,340];
 const titles=['剛認識','開始撒嬌','玩在一起','形影不離','專屬玩伴','心有靈犀','最好的家人'];
 const groups=[
  ['日常相伴',['pet','feed','sleep','belly','knead','yawn','wash','stretch']],
  ['角落探險',['underBed','underTable','sill','sofa','bed','table','cross','pounce']],
  ['玩具時光',toys]
 ];
 const names={
  pet:'靠過來蹭蹭',feed:'罐頭開飯',sleep:'進入夢鄉',belly:'肚皮曬太陽',knead:'踩踩小麵糰',yawn:'大哈欠',wash:'仔細洗臉',stretch:'伸個懶腰',
  underBed:'床底的祕密',underTable:'桌腳間捉迷藏',sill:'窗邊觀察員',sofa:'沙發上的王座',bed:'占領大床',table:'茶几巡邏',cross:'家具間的飛躍',pounce:'小獵手',
  cups:'小鴨躲哪裡',clean:'整理貓砂盆',focus:'陪我專注'
 };
 toys.forEach((k,i)=>names[k]=labels[i]);
 const cards=groups.flatMap(g=>g[1]),all=[...cards,'cups','clean','focus'];
 const tasks={
  pet:'摸摸牠',feed:'開罐頭給牠吃',sleep:'陪牠打個盹',belly:'看牠翻肚',knead:'看牠踩奶',yawn:'看牠打哈欠',wash:'陪牠洗洗臉',stretch:'伸個懶腰',
  underBed:'鑽進床底',underTable:'躲到桌下',sill:'跳上窗台',sofa:'跳上沙發',bed:'跳上床',table:'跳上茶几',cross:'從沙發跳到茶几',pounce:'向前飛撲',cups:'找小鴨，玩完一局',
  yarn:'拍一下毛線球',mouse:'追布老鼠',ball:'拍一下鈴鐺球',duck:'追小鴨玩偶'
 };
 const still=['pet','feed','sleep','belly','knead','stretch','yawn','wash','underBed','underTable','cups'];
 const weeks=[
  ['躲貓貓高手',['underTable','underBed','pounce','duck']],
  ['高處的風景',['sofa','cross','sill','bed']],
  ['追逐遊戲',['yarn','ball','mouse','pounce']],
  ['慵懶的午後',['knead','stretch','yawn','sleep']]
 ];
 const dateNo=date=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const weekNo=n=>Math.floor((n+3)/7);
 const level=x=>levels.filter(y=>x>=y).length;
 const unlocked=(s,k)=>toys.includes(k)&&toys.indexOf(k)<level(s.xp)+3;
 const num=(x,max=1e8)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
 const dict=(d,keys,limit)=>!!d&&typeof d==='object'&&!Array.isArray(d)&&Object.entries(d).every(([k,v])=>keys.includes(k)&&num(v,limit));
 const flags=(v,keys,len)=>Array.isArray(v)&&v.length<=len&&new Set(v).size===v.length&&v.every(k=>keys.includes(k));
 function valid(b){
  return b?.v===1&&['xp','days','wins','rounds','first','day','week','stamps'].every(k=>num(b[k]))&&
   b.first>0&&b.first<=b.day&&b.day<=1000000&&b.week===weekNo(b.day)&&num(b.best,3)&&num(b.plays,3)&&num(b.weekBadge,3)&&num(b.todayBonus,1)&&num(b.weekBonus,1)&&
   flags(b.wishes,Object.keys(tasks),3)&&b.wishes.length===3&&flags(b.route,Object.keys(tasks),4)&&b.route.length===4&&
   flags(b.today,all,all.length)&&flags(b.visited,Object.keys(tasks),4)&&
   dict(b.photos,cards,8640000000000000)&&dict(b.likes,toys,1e8)&&dict(b.badges,['0','1','2','3'],1e8)&&num(b.active,1)
 }
 function fresh(){return {v:1,first:0,xp:0,days:0,wins:0,rounds:0,stamps:0,photos:{},likes:{},badges:{},best:0,day:0,week:0}}
 function wishes(n,first,motion){
  if(n===first)return ['pet','underTable','cups'];
  const slot=(a,i)=>a[i%a.length];
  const a=slot(['feed','pet','stretch','wash','knead','yawn','belly'],n);
  const b=slot(motion?['underBed','sill','sofa','underTable','bed','cross','table','pounce']:['underBed','underTable'],n);
  const c=slot(motion?['cups','mouse','duck','yarn','ball','cups']:['cups','sleep','cups','stretch'].filter(x=>x!==a),n);
  return [a,b,c]
 }
 function adapt(list,done,options,n){
  return list.map((key,i)=>{
   if(still.includes(key)||done.includes(key))return key;
   for(let z=0;z<options.length;z++){
    const next=options[(n+z)%options.length];
    if(!list.includes(next)&&!done.includes(next)){list[i]=next;return next}
   }
   const fallback=options.find(next=>!list.includes(next));
   if(fallback){list[i]=fallback;return fallback}
   return key
  })
 }
 function turn(s,now,motion=true){
  const day=Math.max(s.day,dateNo(new Date(now))),week=weekNo(day);
  if(!s.first)s.first=day;
  if(s.day!==day){
   s.day=day;s.today=[];s.plays=0;s.todayBonus=0;s.active=0;
   s.wishes=wishes(day,s.first,motion)
  }
  if(s.week!==week){
   s.week=week;s.weekBadge=week%4;s.visited=[];s.weekBonus=0;
   s.route=weeks[s.weekBadge][1].slice()
  }
  if(!motion){
   const before=done(s);
   s.wishes=adapt(s.wishes,s.today,still,day);
   const diff=done(s)-before;
   if(diff>0){s.xp+=diff*4;s.stamps+=diff}
   if(done(s)===3&&!s.todayBonus){s.todayBonus=1;s.xp+=6}
   s.route=adapt(s.route,s.visited,still.filter(k=>k!=='cups'),week)
  }
  return s
 }
 const done=s=>s.wishes.filter(k=>s.today.includes(k)).length;
 // Award only on entry to each unique milestone. No daily expiry for earned toys.
 function record(s,k,now,motion=true,score=0,user=false){
  if(!num(now,8640000000000000)||!now||k==='cups'&&!num(score,3))return null;
  if(!all.includes(k)||toys.includes(k)&&!unlocked(s,k))return null;
  turn(s,now,motion);
  const before=s.xp,lv=level(before),first=!s.today.includes(k);
  const found=cards.includes(k)&&!s.photos[k],wish=first&&s.wishes.includes(k);
  if(!s.active){s.active=1;s.days++}
  if(found){s.photos[k]=now;s.xp+=2}
  if(first){
   s.today.push(k);
   if(s.today.length<=12)s.xp+=1;
   if(k==='clean'||k==='focus')s.xp+=3
  }
  if(toys.includes(k)&&user)s.likes[k]=(s.likes[k]||0)+1;
  if(k==='cups'){
   s.rounds++;s.best=Math.max(s.best,score);
   if(score===3)s.wins++;
   if(s.plays<3){s.xp+=score+1;s.plays++}
  }
  if(wish){s.xp+=4;s.stamps++}
  const complete=!s.todayBonus&&done(s)===3;
  if(complete){s.todayBonus=1;s.xp+=6}
  const visit=s.route.includes(k)&&!s.visited.includes(k);
  if(visit)s.visited.push(k);
  const badge=!s.weekBonus&&s.visited.length===4;
  if(badge){
   s.weekBonus=1;s.badges[s.weekBadge]=(s.badges[s.weekBadge]||0)+1;s.xp+=16
  }
  return {xp:s.xp-before,found,wish,complete,badge,visit,first,up:level(s.xp)>lv}
 }
 function favourite(s){
  return toys.filter(k=>unlocked(s,k)&&s.likes[k]>0).sort((a,b)=>s.likes[b]-s.likes[a])[0]||''
 }
 return {levels,titles,groups,toys,names,cards,level,valid,unlocked,turn,fresh,done,record,dateNo,weeks,tasks,still,favourite}
})();
