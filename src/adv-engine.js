/* ===================== ADVANCED MODE (engine) =====================
   Turned on per game with S.adv=true. Adds: business operations (price, quality,
   wages, satisfaction, morale, market share), a fire-protection company with a
   contract book, sector stocks, bonds, credit score, mortgages, holding company,
   yearly events and decisions, and rivalry actions. Basic games never touch this. */
const ADV_PRICE={budget:{m:.88,sat:10,pull:1.15,win:12},standard:{m:1,sat:0,pull:1,win:0},premium:{m:1.15,sat:-10,pull:.9,win:-10}};
const ADV_WAGE={low:{m:.85,mor:-20},market:{m:1,mor:0},high:{m:1.2,mor:15}};
const ADV_SECTORS={tech:{name:'Technology',vol:.22,div:.005,link:'tech'},energy:{name:'Energy',vol:.2,div:.04,link:'energy'},
  re:{name:'Real estate (REITs)',vol:.12,div:.035,link:'prop'},consumer:{name:'Consumer & retail',vol:.1,div:.025,link:'retail'},
  finance:{name:'Banks & finance',vol:.11,div:.03,link:'bank'},index:{name:'TSX index fund',vol:.08,div:.028,link:null}};
const ADV_BONDS={gov:{name:'Government of Canada bond',rate:.04,yrs:5,risk:0},corp:{name:'Corporate bond',rate:.075,yrs:5,risk:.04},
  junk:{name:'High-yield bond',rate:.11,yrs:4,risk:.12}};
const FP_DIV={ext:{name:'Extinguishers & emergency lights',cost:0,val:2.5*K,techs:1},alarm:{name:'Fire alarm',cost:40*K,val:3.5*K,techs:1},
  supp:{name:'Kitchen & special suppression',cost:30*K,val:3*K,techs:1},sprk:{name:'Sprinkler',cost:120*K,val:6*K,techs:2},
  mon:{name:'24/7 monitoring',cost:60*K,val:1.5*K,techs:1}};
const FP_TECH_WAGE=72*K,FP_TECH_CAP=35,FP_VAN_LEASE=14*K,FP_VAN_BUY=48*K;
function advOn(){return !!(S&&S.adv)}
function advInit(){
  if(!S.mk){S.mk={};Object.keys(ADV_SECTORS).forEach(k=>S.mk[k]={px:100,chg:0})}
  P().forEach(p=>{if(p.credit==null)p.credit=680;p.port=p.port||{};p.bonds=p.bonds||[];p.decisions=p.decisions||[];p.advNews=p.advNews||[];
    p.bizzes.forEach(advBizInit)});
}
function advBizInit(b){
  if(!b.ops)b.ops={price:'standard',quality:3,wages:'market',sat:60,morale:60,bonus:0,hit:0,train:0};
  if(b.type==='fire'&&!b.fp)b.fp={contracts:6,techs:1,vans:1,owned:0,div:{ext:1},rate:'standard',rep:55,ar:0,collect:0,lost:0,won:0};
}
const myTurnP=pid=>{const p=P()[pid];return(p&&S.screen==='act'&&p===actor()&&!p.turnDone&&!inPrison(p))?p:null};
function advNews(p,txt){p.advNews.unshift(txt);if(p.advNews.length>12)p.advNews.pop();log(p.name+': '+txt)}
/* ---- business operations ---- */
function fpContractValue(b){const f=b.fp;let v=0;Object.keys(f.div).forEach(k=>{if(f.div[k])v+=FP_DIV[k].val});return v*ADV_PRICE[f.rate].m}
function fpCapacity(b){const f=b.fp;const vansShort=Math.max(0,f.techs-f.vans);return Math.round((f.techs-vansShort*.5)*FP_TECH_CAP)}
function advRivals(b){const out=[];P().forEach(o=>o.bizzes.forEach(x=>{if(x!==b&&x.type===b.type)out.push(x)}));return out}
function advPull(b){const o=b.ops;return Math.max(5,o.sat)*ADV_PRICE[o.price].pull}
function advShare(b){const r=advRivals(b);if(!r.length)return 1;const all=[b,...r].map(advPull);const avg=all.reduce((s,x)=>s+x,0)/all.length;
  return Math.max(.75,Math.min(1.25,advPull(b)/avg))}
function advRevMult(p,b){if(!advOn())return 1;advBizInit(b);const o=b.ops;
  return ADV_PRICE[o.price].m*(.8+o.sat/250)*advShare(b)*(1+(o.bonus||0))*(1-(o.hit||0))}
function advWageMult(b){return advOn()&&b.ops?ADV_WAGE[b.ops.wages].m:1}
/* Fire protection: revenue comes from the contract book, capped by tech capacity. */
function fpIncome(p,b,ts,L){
  const f=b.fp;const cap=fpCapacity(b);const served=Math.min(f.contracts,cap);
  const rev=Math.round(served*fpContractValue(b)*(.8+b.ops.sat/250)*advShare(b)*ts);
  const collected=Math.round(rev*.85+f.ar*(f.collect?1:.95)),bad=f.collect?0:Math.round(f.ar*.05);
  f.ar=rev-Math.round(rev*.85);f.collect=0;
  p.cash+=collected;b.yr.rev+=rev;p.taxable+=0;
  L.push([`${bizName(b)} service contracts (${served} serviced)`,collected]);
  if(bad){b.yr.exp+=bad;L.push([`${bizName(b)} bad debt written off`,0]);}
  const wages=Math.round(f.techs*FP_TECH_WAGE*ADV_WAGE[b.ops.wages].m*ts),vans=Math.round(Math.max(0,f.vans-f.owned)*FP_VAN_LEASE*ts),
    parts=Math.round(rev*.18*(1+(b.ops.quality-3)*.08));
  p.cash-=wages+vans+parts;b.yr.exp+=wages+vans+parts;
  L.push([`${bizName(b)} technician wages (${f.techs})`,-wages]);if(vans)L.push([`${bizName(b)} van leases`,-vans]);L.push([`${bizName(b)} parts & materials`,-parts]);
  // Over capacity: missed inspections cost reputation and contracts.
  if(f.contracts>cap){const miss=f.contracts-cap;f.rep=Math.max(0,f.rep-Math.min(20,miss));const gone=Math.ceil(miss*.4);f.contracts-=gone;f.lost+=gone;
    advNews(p,tf('{0} missed {1} inspections (not enough techs) and lost {2} contracts.',bizName(b),miss,gone));}
  // Natural churn, lower with good reputation.
  const churn=Math.round(f.contracts*Math.max(.02,.12-f.rep/1000)*ts);if(churn>0){f.contracts-=churn;f.lost+=churn}
}
function advIncome(){
  if(!advOn())return;advInit();const f=fx();
  P().forEach(p=>{const L=p.lines,ts=TS();
    p.bizzes.forEach(b=>{advBizInit(b);
      if(b.type==='fire')fpIncome(p,b,ts,L);
      const q=b.ops.quality-3;if(q!==0&&b.yr.rev>0&&b.type!=='fire'){const c=Math.round(b.yr.rev*q*.04);p.cash-=c;b.yr.exp+=c;L.push([`${bizName(b)} ${q>0?'quality investment':'quality savings'}`,-c])}
      if(b.ops.train){const c=b.ops.train;b.ops.train=0;b.yr.exp+=0;}
    });
    // Sector portfolio dividends and bonds
    let div=0;Object.keys(p.port).forEach(k=>{const n=p.port[k]||0;if(n>0)div+=n*S.mk[k].px*ADV_SECTORS[k].div*ts});div=Math.round(div);
    if(div){p.cash+=div;p.taxable+=div;L.push(['Sector fund dividends',div])}
    p.bonds.forEach(bd=>{const B=ADV_BONDS[bd.kind];const i=Math.round(bd.amt*bd.rate*ts);
      if(B.risk&&Math.random()<B.risk*ts){const loss=Math.round(bd.amt*.6);bd.amt-=loss;bd.defaulted=1;advNews(p,tf('A {0} you hold defaulted. You lost {1}.',t(B.name),fmt(loss)));return}
      p.cash+=i;p.taxable+=i;L.push([`${t(B.name)} interest`,i]);bd.yrs-=ts;
      if(bd.yrs<=1e-6){p.cash+=bd.amt;L.push([`${t(B.name)} matured — principal returned`,bd.amt]);bd.amt=0}});
    p.bonds=p.bonds.filter(bd=>bd.amt>0);
    // Holding company: tax deferral on business profit
    if(p.holdco){const prof=p.bizzes.reduce((s,b)=>s+Math.max(0,b.yr.rev-b.yr.exp),0);const r=Math.round(prof*.06);if(r>0){p.cash+=r;L.push(['Holding company tax deferral',r])}}
  });
}
/* Yearly drift of satisfaction, morale, markets, credit; events and decisions. */
function advStartYear(){
  if(!advOn())return;advInit();const f=fx();
  Object.keys(S.mk).forEach(k=>{const s=ADV_SECTORS[k];const m=S.mk[k];const base=(f.stock||0)/100;const link=s.link&&f.rev?((f.rev[s.link]||1)-1)*.8:0;
    const shock=(Math.random()+Math.random()+Math.random()-1.5)*s.vol*TS()*1.6;const chg=Math.max(-.45,Math.min(.6,base+link+shock+.05*TS()));m.chg=chg;m.px=Math.max(5,Math.round(m.px*(1+chg)*100)/100)});
  P().forEach(p=>{p.advNews=[];
    // resolve anything left undecided with the safe default
    (p.decisions||[]).forEach(d=>advResolve(p,d,d.def));p.decisions=[];
    p.bizzes.forEach(b=>{advBizInit(b);const o=b.ops;o.hit=0;
      const morT=55+ADV_WAGE[o.wages].mor+(o.trained?15:0);o.trained=0;o.morale=Math.round(o.morale+(morT-o.morale)*.5);
      const satT=50+(o.quality-3)*10+ADV_PRICE[o.price].sat+(o.morale-50)/4+(b.type==='fire'?(b.fp.rep-50)/5:0);o.sat=Math.max(0,Math.min(100,Math.round(o.sat+(satT-o.sat)*.5)));
      if(o.morale<35&&b.employees.length&&Math.random()<.35){const e=b.employees.pop();advNews(p,tf('Low morale: a {0} quit {1}.',e.name,bizName(b)))}
      if(b.type==='fire')b.fp.rep=Math.max(0,Math.min(100,Math.round(b.fp.rep+(o.sat-b.fp.rep)*.3)));
    });
    // credit score
    const nw=netWorth(p),debt=debtOf(p);let d=10;if(p.cash<0)d-=45;if(nw>0&&debt/Math.max(1,nw+debt)>.6)d-=25;if(p.bankruptYear===S.year-1)p.credit=450;
    if(p.holdco)d+=3;p.credit=Math.max(300,Math.min(900,(p.credit||680)+d));
    if(p.bizzes.length&&Math.random()<.7)advEvent(p);
  });
}
function advPickBiz(p){return p.bizzes[Math.floor(Math.random()*p.bizzes.length)]}
const ADV_EVENTS=[
  (p,b)=>{if(b.ops.quality>=4){b.ops.sat=Math.min(100,b.ops.sat+15);return tf('{0} got a glowing review that went viral. Satisfaction up.',bizName(b))}b.ops.sat=Math.max(0,b.ops.sat-12);return tf('A bad review of {0} went viral. Satisfaction down.',bizName(b))},
  (p,b)=>{if(b.ops.quality<=2){const c=20*K*b.level;p.cash-=c;return tf('{0} failed a safety inspection: fined {1}.',bizName(b),fmt(c))}b.ops.sat=Math.min(100,b.ops.sat+5);return tf('{0} passed a surprise safety inspection with flying colours.',bizName(b))},
  (p,b)=>{const c=10*K*b.level;p.cash-=c;return tf('Supplier shortage hit {0}: {1} in rush orders.',bizName(b),fmt(c))},
  (p,b)=>{const c=insured(p)?8*K:35*K;p.cash-=c;return tf('Cyber attack on {0}: cost {1}{2}.',bizName(b),fmt(c),insured(p)?' '+t('(insurance covered most of it)'):'')},
  (p,b)=>{const c=Math.round(15*K*b.level*(b.ops.quality>=4?.5:1));p.cash-=c;return tf('Equipment failure at {0}: {1} in repairs.',bizName(b),fmt(c))},
  (p,b)=>{b.ops.sat=Math.min(100,b.ops.sat+10);return tf('{0} won an industry award.',bizName(b))},
  (p,b)=>{if(b.ops.quality<=2){const c=40*K;p.cash-=c;return tf('A customer sued {0} over poor work: settled for {1}.',bizName(b),fmt(c))}return tf('A customer lawsuit against {0} was dismissed.',bizName(b))},
  (p,b)=>{const r=drawCustomer(p,b);return r.ok?tf('{0} landed a new client: {1}.',bizName(b),r.c.name):tf('{0} was offered a client but had no room for them.',bizName(b))},
  (p,b)=>{if(b.ops.wages==='low'){b.ops.morale=Math.max(0,b.ops.morale-15);return tf('Staff at {0} are upset about low pay. Morale down.',bizName(b))}b.ops.morale=Math.min(100,b.ops.morale+5);return tf('Your fair pay at {0} is noticed. Morale up.',bizName(b))},
  (p,b)=>{if(b.type!=='fire')return null;const n=3+Math.floor(Math.random()*6);b.fp.contracts+=n;b.fp.won+=n;return tf('A property manager moved {0} buildings to {1}.',n,bizName(b))},
];
const ADV_DECISIONS={
  buyout:{make:(p,b)=>({title:tf('Buyout offer for {0}',bizName(b)),body:tf('An investor offers {0} cash for the whole business (about 1.3× its value).',fmt(Math.round(bizValue(b)*1.3))),opts:['Sell it','Decline'],def:1,bi:p.bizzes.indexOf(b),amt:Math.round(bizValue(b)*1.3)}),
    run:(p,d,c)=>{const b=p.bizzes[d.bi];if(c!==0||!b)return t('You turned down the buyout.');p.bizzes.splice(d.bi,1);p.cash+=d.amt;return tf('You sold {0} for {1}.',bizName(b),fmt(d.amt))}},
  expand:{make:(p,b)=>({title:tf('Second location for {0}?',bizName(b)),body:tf('A great site came up. Opening costs {0} and adds about 20% revenue for good.',fmt(60*K*b.level)),opts:['Open it','Pass'],def:1,bi:p.bizzes.indexOf(b),amt:60*K*b.level}),
    run:(p,d,c)=>{const b=p.bizzes[d.bi];if(c!==0||!b)return t('You passed on the new location.');if(p.cash<d.amt)return t('Not enough cash — the site went to someone else.');p.cash-=d.amt;b.ops.bonus=(b.ops.bonus||0)+.2;return tf('{0} opened a second location.',bizName(b))}},
  union:{make:(p,b)=>({title:tf('Staff at {0} want a raise',bizName(b)),body:t('Agree to high wages (better morale, higher cost), or refuse and risk a strike that cuts revenue 30% this year.'),opts:['Agree','Refuse'],def:0,bi:p.bizzes.indexOf(b)}),
    run:(p,d,c)=>{const b=p.bizzes[d.bi];if(!b)return '';if(c===0){b.ops.wages='high';b.ops.morale=Math.min(100,b.ops.morale+20);return t('You agreed to the raise. Morale up.')}
      b.ops.morale=Math.max(0,b.ops.morale-20);if(Math.random()<.4){b.ops.hit=.3;return tf('Staff at {0} went on strike. Revenue down 30% this year.',bizName(b))}return t('You refused. Staff are unhappy but stayed on the job.')}},
  tender:{make:(p,b)=>({title:t('Government tender'),body:tf('Bid on a 3-year public contract for {0}. Preparing the bid costs {1}; about a 50% chance to win.',bizName(b),fmt(10*K)),opts:['Bid','Skip'],def:1,bi:p.bizzes.indexOf(b)}),
    run:(p,d,c)=>{const b=p.bizzes[d.bi];if(c!==0||!b)return t('You skipped the tender.');p.cash-=10*K;const odds=.5+(b.ops.quality-3)*.08;
      if(Math.random()<odds){if(b.type==='fire'){b.fp.contracts+=12;b.fp.won+=12}else if(b.customers.length<bizSlots(b))b.customers.push(GOV());else b.ops.bonus=(b.ops.bonus||0)+.08;return t('You won the tender!')}return t('You lost the tender.')}},
  pricewar:{make:(p,b)=>({title:tf('Price war in {0}',BIZ[b.type].name),body:t('A competitor slashed prices. Match them (budget pricing this year, protect your customers) or hold your prices (lose 12% revenue this year).'),opts:['Match','Hold'],def:1,bi:p.bizzes.indexOf(b)}),
    run:(p,d,c)=>{const b=p.bizzes[d.bi];if(!b)return '';if(c===0){b.ops.price='budget';return t('You matched the price cut.')}b.ops.hit=(b.ops.hit||0)+.12;return t('You held your prices and lost some volume.')}},
};
function advResolve(p,d,c){const D=ADV_DECISIONS[d.kind];if(!D)return;const msg=D.run(p,d,c);if(msg)advNews(p,msg)}
function advEvent(p){const b=advPickBiz(p);if(!b)return;advBizInit(b);
  if(Math.random()<.4){const keys=Object.keys(ADV_DECISIONS).filter(k=>k!=='pricewar'||advRivals(b).length);const k=keys[Math.floor(Math.random()*keys.length)];
    const d=ADV_DECISIONS[k].make(p,b);d.kind=k;p.decisions.push(d);return}
  for(let i=0;i<4;i++){const e=ADV_EVENTS[Math.floor(Math.random()*ADV_EVENTS.length)];const msg=e(p,b);if(msg){advNews(p,msg);return}}
}
function advWorth(p){if(!advOn())return 0;let n=0;Object.keys(p.port||{}).forEach(k=>n+=(p.port[k]||0)*S.mk[k].px);(p.bonds||[]).forEach(b=>n+=b.amt);
  p.bizzes.forEach(b=>{if(b.fp)n+=b.fp.owned*FP_VAN_BUY*.5+b.fp.ar});return Math.round(n)}
function advRateAdj(p){if(!advOn()||p.credit==null)return 0;return (700-p.credit)/10000}
/* ---- actions ---- */
const ADV_ACT={
  advOps(pid,bi,key,val){const p=myTurnP(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b)return;advBizInit(b);
    if(key==='price'&&ADV_PRICE[val])b.ops.price=val;else if(key==='wages'&&ADV_WAGE[val])b.ops.wages=val;else if(key==='quality'){const q=Math.round(+val);if(q>=1&&q<=5)b.ops.quality=q}
    else if(key==='fprate'&&b.fp&&ADV_PRICE[val])b.fp.rate=val;},
  advTrain(pid,bi){const p=turnOf(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b)return;advBizInit(b);const c=5*K*Math.max(1,b.employees.length+(b.fp?b.fp.techs:0));if(p.cash<c||b.ops.trained)return;
    p.cash-=c;p.actions--;b.ops.trained=1;b.ops.morale=Math.min(100,b.ops.morale+15);if(b.fp)b.fp.rep=Math.min(100,b.fp.rep+5);advNews(p,tf('Ran a training program at {0} ({1}).',bizName(b),fmt(c)))},
  fpSales(pid,bi){const p=turnOf(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b||!b.fp)return;const c=6*K;if(p.cash<c)return;p.cash-=c;p.actions--;const f=b.fp;
    const quotes=10+b.level*4;const win=Math.max(.05,Math.min(.7,.25+ADV_PRICE[f.rate].win/100+(f.rep-50)/250));let n=0;for(let i=0;i<quotes;i++)if(Math.random()<win)n++;
    f.contracts+=n;f.won+=n;advNews(p,tf('Sales push: sent {0} quotes, won {1} new contracts ({2}% win rate).',quotes,n,Math.round(win*100)))},
  fpHire(pid,bi){const p=turnOf(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b||!b.fp)return;const c=8*K;if(p.cash<c)return;p.cash-=c;p.actions--;b.fp.techs++;advNews(p,tf('Hired a technician for {0}.',bizName(b)))},
  fpLay(pid,bi){const p=myTurnP(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b||!b.fp||b.fp.techs<=1)return;b.fp.techs--;b.ops.morale=Math.max(0,b.ops.morale-10);advNews(p,tf('Laid off a technician at {0}.',bizName(b)))},
  fpVan(pid,bi,buy){const p=myTurnP(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b||!b.fp)return;
    if(buy){if(p.cash<FP_VAN_BUY)return;p.cash-=FP_VAN_BUY;b.fp.vans++;b.fp.owned++;}else b.fp.vans++;},
  fpDiv(pid,bi,k){const p=turnOf(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];const D=FP_DIV[k];if(!b||!b.fp||!D||b.fp.div[k])return;if(p.cash<D.cost||b.fp.techs<D.techs)return;
    p.cash-=D.cost;p.actions--;b.fp.div[k]=1;advNews(p,tf('{0} is now certified for {1}.',bizName(b),t(D.name)))},
  fpCollect(pid,bi){const p=myTurnP(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b||!b.fp||b.fp.collect)return;const c=3*K;if(p.cash<c)return;p.cash-=c;b.fp.collect=1;},
  advBuy(pid,k,n){const p=myTurnP(pid);n=Math.floor(+n);if(!advOn()||!p||!ADV_SECTORS[k]||!(n>0))return;const c=Math.round(n*S.mk[k].px);if(p.cash<c)return;p.cash-=c;p.port[k]=(p.port[k]||0)+n},
  advSell(pid,k,n){const p=myTurnP(pid);n=Math.floor(+n);if(!advOn()||!p||!ADV_SECTORS[k])return;n=Math.min(n,p.port[k]||0);if(!(n>0))return;p.cash+=Math.round(n*S.mk[k].px);p.port[k]-=n},
  advBond(pid,k,amt){const p=myTurnP(pid);amt=Math.round(+amt);const B=ADV_BONDS[k];if(!advOn()||!p||!B||!(amt>=10*K)||p.cash<amt)return;p.cash-=amt;p.bonds.push({kind:k,amt,rate:B.rate,yrs:B.yrs})},
  advMortgage(pid,pi){const p=myTurnP(pid);if(!advOn()||!p)return;const pr=p.props[pi];if(!pr||pr.mortgaged||creditBlocked(p))return;const amt=Math.round(propValue(pr)*.75);
    pr.mortgaged=1;p.cash+=amt;p.loans.push({lender:null,bal:amt,rate:Math.max(.03,.055+(fx().loan||0)/100+advRateAdj(p)),yrs:25,mortgage:true});advNews(p,tf('Took a {0} mortgage on your property.',fmt(amt)))},
  advHoldco(pid){const p=myTurnP(pid);if(!advOn()||!p||p.holdco||p.cash<15*K)return;p.cash-=15*K;p.holdco=1;advNews(p,t('Incorporated a holding company.'))},
  advDecide(pid,i,c){const p=myTurnP(pid);if(!advOn()||!p)return;const d=(p.decisions||[])[i];if(!d||!(c===0||c===1))return;p.decisions.splice(i,1);advResolve(p,d,c)},
  advSue(pid,oid){const p=turnOf(pid);const o=P()[oid];if(!advOn()||!p||!o||o===p||p.cash<25*K)return;p.cash-=25*K;p.actions--;
    const odds=.45+(hasBiz(p,'law')?.15:0)-(hasBiz(o,'law')?.15:0);
    if(Math.random()<odds){const dmg=Math.min(250*K,Math.max(60*K,Math.round(Math.max(0,o.cash)*.05)));o.cash-=dmg;p.cash+=dmg;advNews(p,tf('You won your lawsuit against {0}: {1} in damages.',o.name,fmt(dmg)));advNews(o,tf('{0} won a lawsuit against you: you paid {1}.',p.name,fmt(dmg)))}
    else{advNews(p,tf('Your lawsuit against {0} was dismissed.',o.name));advNews(o,tf('{0} sued you and lost.',p.name))}},
  advPriceWar(pid,bi){const p=turnOf(pid);if(!advOn()||!p)return;const b=p.bizzes[bi];if(!b)return;const r=advRivals(b);if(!r.length)return;p.actions--;advBizInit(b);b.ops.hit=(b.ops.hit||0)+.05;
    r.forEach(x=>{advBizInit(x);x.ops.hit=(x.ops.hit||0)+.15;const o=P().find(q=>q.bizzes.includes(x));if(o)advNews(o,tf('{0} started a price war against {1}. Revenue down 15% this year.',p.name,bizName(x)))});
    advNews(p,tf('You started a price war in {0}.',BIZ[b.type].name))},
};
Object.assign(ACT,ADV_ACT);
