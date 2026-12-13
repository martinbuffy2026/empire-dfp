/* ===================== AUTOPILOT, NEGOTIATION TABLE, LESSONS (engine) ===================== */
function autoPlay(p){if(!p||p.turnDone||inPrison(p))return;const wasBot=p.bot,wasD=p.botDiff;p.bot=true;p.botDiff='normal';
  try{advBotTurn(p);botTurn(p)}finally{p.bot=wasBot;if(wasD===undefined)delete p.botDiff;else p.botDiff=wasD;if(!wasBot)delete p.bot}}
ACT.autopilot=function(pid,on){const p=P()[pid];if(p&&!p.bot)p.autopilot=!!on};
/* Offers between players at any time: buy a business, sell one, or buy a stake. */
function offerValid(o){const from=P()[o.from],to=P()[o.to];if(!from||!to)return false;const owner=o.kind==='sell'?from:to;const b=owner.bizzes[o.bi];
  if(!b||bizName(b)!==o.bname)return false;if(o.kind==='stake')return o.pct>0&&o.pct<=Math.min(.49,ownPct(b)-.01);return ownPct(b)>.99&&!hasBiz(o.kind==='sell'?to:from,b.type)}
ACT.nOffer=function(pid,to,kind,bi,pct,price){const p=P()[pid],o=P()[to];price=Math.round(+price);pct=Math.round(+pct)/100;
  if(!p||!o||o===p||!['buy','sell','stake'].includes(kind)||!(price>0)||S.screen==='final')return;const owner=kind==='sell'?p:o;const b=owner.bizzes[bi];if(!b)return;
  if(kind!=='sell'&&p.cash<price)return;S.offers=S.offers||[];if(S.offers.filter(x=>x.from===pid).length>=5)return;
  const off={id:(S.offerSeq=(S.offerSeq||0)+1),from:pid,to,kind,bi,bname:bizName(b),pct:kind==='stake'?pct:1,price,year:S.year};if(!offerValid(off))return;S.offers.push(off);
  log(tf('{0} made {1} an offer for {2}.',p.name,o.name,off.bname));if(o.bot)botAnswerOffer(off)};
function nSettle(off){const from=P()[off.from],to=P()[off.to];const buyer=off.kind==='sell'?to:from,seller=off.kind==='sell'?from:to;if(buyer.cash<off.price)return false;
  const b=seller.bizzes[off.bi];buyer.cash-=off.price;seller.cash+=off.price;
  if(off.kind==='stake'){b.shareholders=b.shareholders||[];const ex=b.shareholders.find(x=>x.pid===buyer.id);if(ex)ex.pct+=off.pct;else b.shareholders.push({pid:buyer.id,pct:off.pct})}
  else{seller.bizzes.splice(off.bi,1);buyer.bizzes.push(b);(b.shareholders||[]).forEach(x=>{if(x.pid===buyer.id)x.pid=seller.id});}
  log(tf('Deal: {0} bought {1}{2} from {3} for {4}.',buyer.name,off.kind==='stake'?Math.round(off.pct*100)+'% of ':'',off.bname,seller.name,fmt(off.price)));return true}
ACT.nAnswer=function(pid,id,yes){const i=(S.offers||[]).findIndex(x=>x.id===id);if(i<0)return;const off=S.offers[i];
  if(off.to!==pid&&!(off.from===pid&&!yes))return;S.offers.splice(i,1);if(!yes||!offerValid(off))return;nSettle(off);
  S.offers=S.offers.filter(x=>offerValid(x))};
function botAnswerOffer(off){const bot=P()[off.to];const d=botDiff(bot);const owner=off.kind==='sell'?P()[off.from]:bot;const b=owner.bizzes[off.bi];const v=bizValue(b)*(off.kind==='stake'?off.pct:1);
  const need=off.kind==='sell'?(d==='hard'?.7:d==='normal'?.9:1.2):(d==='hard'?1.8:d==='normal'?1.4:1.1);
  const ok=off.kind==='sell'?off.price<=v*need&&bot.cash>off.price*1.3:off.price>=v*need;ACT.nAnswer(bot.id,off.id,ok)}
/* Lessons: short guided challenges for one player. */
const LESSONS={
  cash:{name:'Cash-flow crisis',goal:'End with positive cash and net worth above $400k after 3 years.',rounds:3,
    setup:p=>{p.cash=20*K;p.licenses=0;p.equipment=0;p.bizzes.push({type:'fire',level:2,customers:[],employees:[],shareholders:[],yr:{rev:0,exp:0},lastProfit:0,startYear:1,
      ops:{price:'budget',quality:2,wages:'low',sat:40,morale:30,bonus:0,hit:0},fp:{contracts:70,techs:1,vans:1,owned:0,div:{ext:1},rate:'budget',rep:40,ar:60*K,collect:0,lost:0,won:0}})},
    check:p=>p.cash>0&&netWorth(p)>=400*K},
  grow:{name:'Grow the fire company',goal:'Reach 90 service contracts within 3 years without going over capacity at the end.',rounds:3,
    setup:p=>{p.cash=300*K;p.bizzes.push({type:'fire',level:1,customers:[],employees:[],shareholders:[],yr:{rev:0,exp:0},lastProfit:0,startYear:1})},
    check:p=>{const b=p.bizzes.find(x=>x.fp);return !!b&&b.fp.contracts>=90&&b.fp.contracts<=fpCapacity(b)}},
  invest:{name:'The investor',goal:'Grow $500k to $650k net worth in 3 years — with no businesses.',rounds:3,
    setup:p=>{p.cash=500*K;p.job=null},check:p=>netWorth(p)>=650*K&&!p.bizzes.length},
};
function lessonSetup(k){const L=LESSONS[k];if(!L)return;S.lesson=k;S.adv=true;advInit();L.setup(P()[0]);advInit()}
function lessonResult(){const L=LESSONS[S.lesson];return L?{name:L.name,goal:L.goal,passed:!!L.check(P()[0])}:null}
