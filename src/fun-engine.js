/* ===================== ARENA: competition & fun (engine) ===================== */
const FUN_CHALLENGES={hire3:['Have 3+ technicians or 3+ staff in one business',p=>p.bizzes.some(b=>(b.fp&&b.fp.techs>=3)||b.employees.length>=3)],lvl3:['Grow a business to level 3',p=>p.bizzes.some(b=>b.level>=3)],
  m1:['Reach $1M net worth',p=>netWorth(p)>=1e6],quiz3:['Answer 3 coaching questions right',p=>(p.quizOK||0)>=3],give:['Donate to charity',p=>(p.given||0)>0],acct:['Sign a key account',p=>p.bizzes.some(b=>b.fp&&(b.fp.accts||[]).length)],
  two:['Own two businesses',p=>p.bizzes.length>=2],debt0:['Be debt-free with a business',p=>p.bizzes.length&&!p.loans.length],port:['Hold a stock portfolio',p=>Object.values(p.port||{}).some(n=>n>0)],ally:['Form an alliance',p=>(S.alliances||[]).some(a=>a.a===p.id||a.b===p.id)],
  nem:['Beat your nemesis in a season',p=>(p.nemWins||0)>0],m5:['Reach $5M net worth',p=>netWorth(p)>=5e6]};
const FUN_TITLES=[[p=>(p.nemWins||0)>=2,'Nemesis Slayer'],[p=>p.bizzes.some(b=>b.fp&&b.fp.contracts>=100),'Fire Baron'],[p=>netWorth(p)>=1e7,'Tycoon'],[p=>p.bizzes.length&&!p.loans.length,'Debt-Free Boss'],
  [p=>(p.given||0)>=100*K,'Philanthropist'],[p=>(p.sabWins||0)>=2,'Shadow Operator'],[p=>(p.takeovers||0)>=1,'Corporate Raider'],[p=>(p.quizOK||0)>=10,'Professor'],[p=>(p.passLvl||0)>=5,'Season Veteran'],[p=>(p.underdog||0)>=2,'Comeback Kid']];
function funTitle(p){const x=FUN_TITLES.find(([f])=>{try{return f(p)}catch(e){return false}});return x?x[1]:''}
const FUN_GLOBAL={pandemic:{name:'Global event: pandemic',hit:{food:.7,hotel:.6,retail:.75,health:1.2,tech:1.1}},firecode:{name:'Global event: new fire code',hit:{fire:1.25},fee:10*K},
  crash:{name:'Global event: market crash',stock:-.25},boom:{name:'Global event: construction boom',hit:{build:1.3,realty:1.2,fire:1.1}}};
function funGlobalMult(b){const g=S.globalEv&&S.globalEv.year===S.year?FUN_GLOBAL[S.globalEv.k]:null;return g&&g.hit&&g.hit[b.type]||1}
function funStartYear(){if(!advOn())return;const ps=P();
  // global event
  S.globalEv=null;if(Math.random()<.12*Math.max(TS(),.25)){const k=Object.keys(FUN_GLOBAL)[Math.floor(Math.random()*4)];S.globalEv={k,year:S.year};const G2=FUN_GLOBAL[k];
    if(G2.stock&&S.mk)Object.values(S.mk).forEach(m=>m.px=Math.max(5,Math.round(m.px*(1+G2.stock)*100)/100));
    ps.forEach(p=>{if(G2.fee&&p.bizzes.length){p.cash-=G2.fee;}advNews(p,t(G2.name)+(G2.fee?' — '+tf('compliance costs {0}',fmt(G2.fee)):''))})}
  // nemesis seasons: every 4 game years
  const season=Math.floor(elapsedYears()/4);if(S.nemSeason!==season&&ps.length>1){const prev=S.nem||{};
    Object.keys(prev).forEach(a=>{const p=ps[a],o=ps[prev[a]];if(p&&o&&netWorth(p)>netWorth(o)){p.nemWins=(p.nemWins||0)+1;p.cash+=25*K;advNews(p,tf('You beat your nemesis {0} this season: +{1}!',o.name,fmt(25*K)))}});
    S.nem={};const ids=ps.map(p=>p.id).sort(()=>Math.random()-.5);ids.forEach((id,i)=>S.nem[id]=ids[(i+1)%ids.length]);S.nemSeason=season;
    ps.forEach(p=>advNews(p,tf('New season: your nemesis is {0}. Finish the season ahead of them for a bonus.',ps[S.nem[p.id]].name)))}
  // takeovers execute if undefended
  (S.takeovers||[]).filter(x=>x.year<S.year).forEach(x=>funTakeoverExec(x));S.takeovers=(S.takeovers||[]).filter(x=>x.year>=S.year);
  // underdog bonus
  const nws=ps.map(p=>netWorth(p)).sort((a,b)=>a-b),med=nws[Math.floor(nws.length/2)];
  ps.forEach(p=>{p.sabUsed=0;if(ps.length>2&&netWorth(p)===nws[0]&&netWorth(p)<med*.4){p.actions+=1;p.cash+=25*K;p.underdog=(p.underdog||0)+1;advNews(p,tf('Underdog boost: +1 action and {0} to fight back.',fmt(25*K)))}});
  // season pass
  ps.forEach(p=>{p.chal=p.chal||{};Object.keys(FUN_CHALLENGES).forEach(k=>{if(!p.chal[k]&&FUN_CHALLENGES[k][1](p)){p.chal[k]=S.year;p.xp=(p.xp||0)+50}});
    const lvl=Math.floor((p.xp||0)/100);while((p.passLvl||0)<lvl){p.passLvl=(p.passLvl||0)+1;const prize=10*K*p.passLvl;p.cash+=prize;advNews(p,tf('Season pass level {0}! Reward: {1}.',p.passLvl,fmt(prize)))}});
  // alliance perks
  (S.alliances||[]).forEach(a=>{[a.a,a.b].forEach(id=>{const p=ps[id];if(p)p.bizzes.forEach(b=>{advBizInit(b);b.ops.ally=.03})})});
}
function funAllyBonus(p,b){return (S.alliances||[]).some(a=>a.a===p.id||a.b===p.id)?.03:0}
/* Mystery box & flash deal & auction settlement: called by the server with real-time checks done there. */
function funBox(pid){const p=P()[pid];if(!p)return '';const r=Math.random();let msg;
  if(r<.45){const c=Math.round((5+Math.random()*10))*K;p.cash+=c;msg=tf('Mystery box: {0} cash.',fmt(c))}
  else if(r<.65){p.actions+=1;msg=t('Mystery box: +1 action this period!')}
  else if(r<.78){p.xp=(p.xp||0)+60;msg=t('Mystery box: +60 season pass XP.')}
  else if(r<.88){const b=p.bizzes[0];if(b){advBizInit(b);b.ops.sat=Math.min(100,b.ops.sat+12);msg=tf('Mystery box: a celebrity shout-out for {0}. Satisfaction +12.',bizName(b))}else{p.cash+=8*K;msg=tf('Mystery box: {0} cash.',fmt(8*K))}}
  else if(r<.95){p.taxHoliday=S.year;p.cash+=30*K;msg=tf('Mystery box: tax holiday! {0} refund.',fmt(30*K))}
  else{const b=p.bizzes.find(x=>x.fp);if(b){const a=funPickAccount();if(a){fpAcctInit(b.fp);b.fp.accts.push({n:a[0],c:a[1]});b.fp.contracts+=a[1];msg=tf('JACKPOT! {0} signed with you ({1} sites).',a[0],a[1])}}if(!msg){p.cash+=100*K;msg=tf('JACKPOT! {0} cash.',fmt(100*K))}}
  advNews(p,msg);return msg}
function funPickAccount(){const used=new Set(P().flatMap(q=>q.bizzes.filter(x=>x.fp).flatMap(x=>(x.fp.accts||[]).concat(x.fp.lostAccts||[]).map(a=>a.n))));const free=FP_ACCOUNTS.filter(a=>!used.has(a[0]));return free[Math.floor(Math.random()*free.length)]}
function funDealMake(){const types=Object.keys(BIZ);const type=types[Math.floor(Math.random()*types.length)];const level=2+Math.floor(Math.random()*3);
  const value=Math.round(LVL(level,type).cost*1.4+bizBase(type,level)*1.5);return{type,level,value,price:Math.round(value*.6/K)*K,name:BIZ[type].name}}
function funGiveBiz(p,d){if(hasBiz(p,d.type)||p.bizzes.length>=MAXBIZ)return false;const b={type:d.type,level:d.level,customers:[],employees:[],shareholders:[],yr:{rev:0,exp:0},lastProfit:0,startYear:S.year};
  p.bizzes.push(b);if(advOn())advBizInit(b);for(let i=0;i<Math.min(4,bizSlots(b));i++)drawCustomer(p,b);return true}
function funFlashBuy(pid,d){const p=P()[pid];if(!p||p.cash<d.price||!funGiveBiz(p,d))return false;p.cash-=d.price;P().forEach(o=>advNews(o,tf('⚡ {0} grabbed the flash deal: a level {1} {2} for {3}.',p.name,d.level,t(d.name),fmt(d.price))));return true}
function funAuctionSettle(a){const bids=(a.bids||[]).slice().sort((x,y)=>y.amt-x.amt);for(const bd of bids){const p=P()[bd.pid];if(p&&p.cash>=bd.amt&&funGiveBiz(p,a.deal)){p.cash-=bd.amt;
  P().forEach(o=>advNews(o,tf('🔨 Auction won by {0}: {1} for {2}.',p.name,t(a.deal.name),fmt(bd.amt))));return bd}}return null}
function funBotBids(a){P().forEach(p=>{if(!p.bot||hasBiz(p,a.deal.type)||p.bizzes.length>=MAXBIZ)return;const d=botDiff(p);const cap=a.deal.value*(d==='hard'?.95:d==='normal'?.8:.65);
  const top=Math.max(a.deal.price,...(a.bids||[]).map(b=>b.amt));if(top*1.05<=cap&&p.cash>top*1.6&&Math.random()<.7)(a.bids=a.bids||[]).push({pid:p.id,amt:Math.round(top*1.05/K)*K})})}
/* Takeovers */
function funTakeoverExec(x){const by=P()[x.by],tg=P()[x.target];const b=tg&&tg.bizzes[x.bi];if(!by||!b||bizName(b)!==x.bname)return;
  if(by.cash<x.price||hasBiz(by,b.type)){advNews(by,tf('Your takeover of {0} collapsed — not enough cash.',x.bname));return}
  by.cash-=x.price;tg.cash+=x.price;tg.bizzes.splice(x.bi,1);b.shareholders=(b.shareholders||[]).filter(s=>s.pid!==by.id);by.bizzes.push(b);by.takeovers=(by.takeovers||0)+1;
  P().forEach(o=>advNews(o,tf('💼 Hostile takeover: {0} took {1} from {2} for {3}.',by.name,x.bname,tg.name,fmt(x.price))))}
ACT.funTakeover=function(pid,oid,bi){const p=myTurnP(pid),o=P()[oid];if(!advOn()||!p||!o||o===p)return;const b=o.bizzes[bi];if(!b)return;const st=(b.shareholders||[]).find(s=>s.pid===p.id);
  if(!st||st.pct<.25||hasBiz(p,b.type)||(S.takeovers||[]).some(x=>x.target===oid&&x.bi===bi))return;const price=Math.round(bizValue(b)*(1-st.pct)*1.25);if(p.cash<price)return;
  (S.takeovers=S.takeovers||[]).push({id:Date.now()%1e9+pid,by:pid,target:oid,bi,bname:bizName(b),price,year:S.year});
  advNews(o,tf('🚨 {0} launched a hostile takeover of your {1}! Defend before next period or it goes for {2}.',p.name,bizName(b),fmt(price)));advNews(p,tf('Takeover bid launched for {0}. It completes next period unless {1} defends.',bizName(b),o.name));
  if(o.bot&&o.cash>bizValue(b)*.5)ACT.funDefend(oid,S.takeovers[S.takeovers.length-1].id)};
ACT.funDefend=function(pid,id){const p=P()[pid];const x=(S.takeovers||[]).find(t=>t.id===id&&t.target===pid);if(!p||!x)return;const b=p.bizzes[x.bi];if(!b)return;const by=P()[x.by];
  const st=(b.shareholders||[]).find(s=>s.pid===x.by);const cost=Math.round(bizValue(b)*(st?st.pct:0)*1.1);if(p.cash<cost)return;p.cash-=cost;if(by)by.cash+=cost;b.shareholders=(b.shareholders||[]).filter(s=>s.pid!==x.by);
  S.takeovers=S.takeovers.filter(t=>t!==x);advNews(p,tf('You fought off the takeover: bought back {0}\'s stake for {1}.',by?by.name:'',fmt(cost)));if(by)advNews(by,tf('{0} defended against your takeover and bought your stake for {1}.',p.name,fmt(cost)))};
/* Sabotage (1 per period, can backfire) */
const FUN_SAB={rumour:{name:'Spread a rumour',cost:15*K},poach:{name:'Poach a key employee',cost:25*K},complaint:{name:'File a regulatory complaint',cost:10*K}};
ACT.funSabotage=function(pid,oid,k){const p=turnOf(pid),o=P()[oid];const S2=FUN_SAB[k];if(!advOn()||!p||!o||o===p||!S2||p.sabUsed||p.cash<S2.cost||!o.bizzes.length)return;p.cash-=S2.cost;p.actions--;p.sabUsed=1;
  if(Math.random()<.3){p.cash-=25*K;p.brand=Math.max(0,(p.brand||0)-10);advNews(p,tf('Your sabotage was exposed! You paid {0} and your reputation took a hit.',fmt(25*K)));advNews(o,tf('{0} tried to sabotage you and got caught.',p.name));return}
  const b=o.bizzes[Math.floor(Math.random()*o.bizzes.length)];advBizInit(b);p.sabWins=(p.sabWins||0)+1;
  if(k==='rumour'){b.ops.sat=Math.max(0,b.ops.sat-15);advNews(o,tf('A nasty rumour about {0} is spreading. Satisfaction −15.',bizName(b)))}
  else if(k==='poach'){if(b.fp&&b.fp.techs>1)b.fp.techs--;else if(b.employees.length)b.employees.pop();b.ops.morale=Math.max(0,b.ops.morale-10);advNews(o,tf('A rival poached a key person from {0}.',bizName(b)))}
  else{const fine=b.ops.quality>=4?0:30*K;o.cash-=fine;advNews(o,fine?tf('A regulatory complaint against {0} stuck: fined {1}.',bizName(b),fmt(fine)):tf('A complaint against {0} was thrown out — your quality held up.',bizName(b)))}
  advNews(p,tf('Your {0} against {1} worked.',t(S2.name).toLowerCase(),o.name))};
/* Alliances */
ACT.funAlly=function(pid,oid){const p=myTurnP(pid),o=P()[oid];if(!advOn()||!p||!o||o===p||(p.allyBan||0)>S.year)return;S.alliances=S.alliances||[];S.allyOffers=S.allyOffers||[];
  if(S.alliances.some(a=>[a.a,a.b].includes(pid)||[a.a,a.b].includes(oid))||S.allyOffers.some(x=>x.from===pid))return;S.allyOffers.push({from:pid,to:oid});advNews(o,tf('{0} proposed an alliance: +3% revenue for both of you while it lasts.',p.name));
  if(o.bot&&botDiff(o)!=='easy'&&Math.random()<.6)ACT.funAllyAnswer(oid,pid,true)};
ACT.funAllyAnswer=function(pid,from,yes){const i=(S.allyOffers||[]).findIndex(x=>x.from===from&&x.to===pid);if(i<0)return;S.allyOffers.splice(i,1);const a=P()[from],b=P()[pid];if(!a||!b)return;
  if(!yes){advNews(a,tf('{0} declined your alliance.',b.name));return}if(S.alliances.some(x=>[x.a,x.b].includes(pid)||[x.a,x.b].includes(from)))return;
  S.alliances.push({a:from,b:pid,since:S.year});advNews(a,tf('Alliance formed with {0}.',b.name));advNews(b,tf('Alliance formed with {0}.',a.name))};
ACT.funBetray=function(pid){const p=myTurnP(pid);const i=(S.alliances||[]).findIndex(a=>a.a===pid||a.b===pid);if(!p||i<0)return;const al=S.alliances.splice(i,1)[0];const o=P()[al.a===pid?al.b:al.a];
  const grab=Math.min(200*K,Math.max(0,Math.round(o.cash*.1)));o.cash-=grab;p.cash+=grab;p.brand=Math.max(0,(p.brand||0)-20);p.allyBan=S.year+yearsToRounds(4);
  P().forEach(x=>advNews(x,tf('🗡️ Betrayal! {0} broke their alliance with {1} and walked off with {2}.',p.name,o.name,fmt(grab))))};
ACT.funStyle=function(pid,logo,color){const p=P()[pid];if(!p)return;if(typeof logo==='string'&&[...logo].length<=2)p.logo=logo;if(/^#[0-9a-fA-F]{6}$/.test(color||''))p.color=color};
