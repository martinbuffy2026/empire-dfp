/* ===================== ADVANCED MODE: DEEP OPTIONS (engine) ===================== */
Object.assign(ADV_SECTORS,{gold:{name:'Gold',vol:.12,div:0,link:null},oil:{name:'Crude oil',vol:.26,div:0,link:'energy'},crypto:{name:'Crypto',vol:.65,div:0,link:'tech'}});
const D_SCEN={none:{name:'Normal economy'},recession:{name:'Long recession (first 3 years)',rev:.85,yrs:3},boom:{name:'Economic boom (first 3 years)',rev:1.12,yrs:3},
  highrates:{name:'High interest rates (whole game)',rate:.03},labour:{name:'Labour shortage (whole game)',wage:1.2,mor:-10},techboom:{name:'Tech boom (first 5 years)',tech:1.25,yrs:5}};
const D_ROLES={sales:{name:'Sales rep',wage:65*K,desc:'+4% revenue each'},est:{name:'Estimator',wage:70*K,desc:'+8% quote win rate (fire) or +3% revenue'},
  admin:{name:'Office admin',wage:50*K,desc:'Collects invoices automatically, +3 morale'},svc:{name:'Service manager',wage:95*K,desc:'+20% technician capacity, +5 satisfaction'}};
const D_SEG={residential:{name:'Residential',m:.92,desc:'Steady, lower prices'},commercial:{name:'Commercial',m:1,desc:'Balanced'},industrial:{name:'Industrial',m:1.15,desc:'Bigger jobs, bigger swings'},government:{name:'Government',m:1.08,desc:'Reliable but slow to pay'}};
const D_CITIES={edmonton:{name:'Edmonton',cost:120*K,m:.14},reddeer:{name:'Red Deer',cost:60*K,m:.06},lethbridge:{name:'Lethbridge',cost:60*K,m:.06},vancouver:{name:'Vancouver',cost:250*K,m:.2}};
const D_DEV={fourplex:{name:'Fourplex',cost:900*K,yrs:2,val:1.25},condo:{name:'Condo building',cost:3.2*M_(),yrs:3,val:1.3},industrial:{name:'Industrial units',cost:1.5*M_(),yrs:2,val:1.28}};
function M_(){return 1000*K}
const D_LIFE={frugal:{name:'Frugal',m:.75},normal:{name:'Comfortable',m:1},lavish:{name:'Lavish',m:1.6}};
const D_INS={liab:{name:'Liability',cost:8*K},prop:{name:'Property & equipment',cost:6*K},key:{name:'Key person',cost:5*K}};
const D_ACH={firstbiz:'Opened a first business',million:'Net worth $1M',ten:'Net worth $10M',fifty:'Net worth $50M',debtfree:'Debt-free business owner',five:'Five businesses',
  fire100:'100 fire protection contracts',quiz:'Quiz master (10 right)',giver:'Philanthropist ($100k given)',ipo:'Took a company public',franchise:'Franchisor',ceo:'Hired a CEO',dev:'Completed a development',jv:'Joint venture partner'};
function dScen(){return D_SCEN[S.scen]||D_SCEN.none}
function dScenActive(){const s=dScen();return !s.yrs||elapsedYears()<=s.yrs}
function dInit(p){p.ins=p.ins||{};p.dev=p.dev||[];p.jv=p.jv||[];p.jvOffers=p.jvOffers||[];p.ach=p.ach||{};p.life=p.life||'normal';p.given=p.given||0;p.brand=p.brand||0}
function dBiz(b){advBizInit(b);const o=b.ops;o.staff=o.staff||{};o.cities=o.cities||[];o.seg=o.seg||'commercial';o.sup=o.sup||'float';o.fr=o.fr||0}
function deepRevMult(p,b){dInit(p);dBiz(b);const o=b.ops;let m=D_SEG[o.seg].m;
  o.cities.forEach(c=>m+=D_CITIES[c].m);m+=(o.staff.sales||0)*.04+(b.type!=='fire'?(o.staff.est||0)*.03:0);m+=(o.syn||0);
  if(S.timescale==='month'){const mo=(S.year-1)%12;const winter=mo>=11||mo<=1,summer=mo>=5&&mo<=7;
    if(winter&&['retail','food','hotel','build'].includes(b.type))m-=.15;if(winter&&b.type==='energy')m+=.1;if(summer&&['build','hotel','food'].includes(b.type))m+=.12;}
  const sc=dScen();if(dScenActive()){if(sc.rev)m*=sc.rev;if(sc.tech&&b.type==='tech')m*=sc.tech}
  m*=1+Math.min(.15,(p.brand||0)/200);
  return Math.max(.3,m)}
function dLine(p,label,v){if(!v)return;p.cash+=v;p.lines.push([label,v])}
function deepIncome(p){dInit(p);const ts=TS();
  p.bizzes.forEach(b=>{dBiz(b);const o=b.ops;const nm=bizName(b);
    if(o.ceo){const c=Math.round(150*K*ts);b.yr.exp+=c;dLine(p,nm+' CEO salary',-c)}
    let w=0;Object.keys(o.staff).forEach(k=>w+=(o.staff[k]||0)*D_ROLES[k].wage);w=Math.round(w*ADV_WAGE[o.wages].m*(dScen().wage||1)*ts);if(w){b.yr.exp+=w;dLine(p,nm+' specialist staff',-w)}
    if(o.fr){const r=Math.round(o.fr*baseRevenue(b)*.06*ts);b.yr.rev+=r;dLine(p,nm+` franchise royalties (${o.fr})`,r)}
    if(o.sup==='locked'){const s=Math.round(b.yr.rev*.04*.6);dLine(p,nm+' locked supplier pricing',s)}else{const s=Math.round(b.yr.rev*(Math.random()-.5)*.08*.6);if(s)dLine(p,nm+(s>0?' supplier prices fell':' supplier prices rose'),s)}
    if(o.seg==='government'&&b.yr.rev>0){const lag=Math.round(b.yr.rev*.04);dLine(p,nm+' government payment delays',-lag)}
    if(o.seg==='industrial'&&Math.random()<.2*ts){const sw=Math.round(b.yr.rev*.1*(Math.random()<.5?-1:1));dLine(p,nm+(sw>0?' industrial project bonus':' industrial project cancelled'),sw)}
    if(o.staff.admin&&b.fp)b.fp.collect=1;
    const pub=(b.shareholders||[]).find(x=>x.pid===-2);if(pub){const dv=Math.round(bizValue(b)*pub.pct*.03*ts);dLine(p,nm+' dividends to public shareholders',-dv)}
  });
  // personal life
  const lc=Math.round(livingCost(p)*TS()*(D_LIFE[p.life].m-1));if(lc)dLine(p,p.life==='lavish'?'Lavish lifestyle':'Frugal living savings',-lc);
  let prem=0;Object.keys(p.ins).forEach(k=>{if(p.ins[k])prem+=D_INS[k].cost});prem=Math.round(prem*ts);if(prem)dLine(p,'Insurance premiums',-prem);
  // developments
  p.dev.forEach(d=>{d.left-=ts;if(d.left<=1e-6&&!d.done){d.done=1;const D=D_DEV[d.kind];let cost=d.cost;if(Math.random()<.25){const over=Math.round(cost*.15);p.cash-=over;p.lines.push([D.name+' cost overrun',-over])}
    const sale=Math.round(d.cost*D.val*(0.85+Math.random()*.3)*S.propIdx);dLine(p,D.name+' completed and sold',sale);p.ach.dev=p.ach.dev||S.year;advNews(p,tf('Your {0} project finished and sold for {1}.',t(D.name),fmt(sale)))}});
  p.dev=p.dev.filter(d=>!d.done);
  // joint ventures
  p.jv.forEach(j=>{const r=Math.round(j.amt*(.04+Math.random()*.16)*ts);dLine(p,'Joint venture with '+j.with+' profit share',r);j.yrs-=ts;if(j.yrs<=1e-6){dLine(p,'Joint venture with '+j.with+' wound up — capital returned',j.amt);j.amt=0}});
  p.jv=p.jv.filter(j=>j.amt>0);
}
function deepStartYear(p){dInit(p);
  p.bizzes.forEach(b=>{dBiz(b);if(b.ops.ceo)p.actions+=S.timescale==='month'?0:1;if(b.ops.staff.admin)b.ops.morale=Math.min(100,b.ops.morale+3);if(b.ops.staff.svc)b.ops.sat=Math.min(100,b.ops.sat+5);if(b.ops.esop)b.ops.morale=Math.max(b.ops.morale,55);
    if(dScen().mor)b.ops.morale=Math.max(0,b.ops.morale+dScen().mor/4)});
  if(p.vacation){p.vacation=0;p.actions+=1}
  p.brand=Math.max(0,(p.brand||0)*.9);
  const nw=netWorth(p);const A=(k)=>{if(!p.ach[k]){p.ach[k]=S.year;advNews(p,tf('Achievement unlocked: {0}',t(D_ACH[k])))}};
  if(p.bizzes.length)A('firstbiz');if(nw>=1e6)A('million');if(nw>=1e7)A('ten');if(nw>=5e7)A('fifty');if(p.bizzes.length&&!p.loans.length)A('debtfree');if(p.bizzes.length>=5)A('five');
  if(p.bizzes.some(b=>b.fp&&b.fp.contracts>=100))A('fire100');if((p.quizOK||0)>=10)A('quiz');if(p.given>=100*K)A('giver');if(p.bizzes.some(b=>(b.shareholders||[]).some(x=>x.pid===-2)))A('ipo');
  if(p.bizzes.some(b=>b.ops&&b.ops.fr))A('franchise');if(p.bizzes.some(b=>b.ops&&b.ops.ceo))A('ceo');if(p.ach.dev)A('dev');if(p.jvAch)A('jv');
}
function deepWorth(p){dInit(p);let n=0;p.dev.forEach(d=>n+=d.cost);p.jv.forEach(j=>n+=j.amt);return n}
const tp=pid=>turnOf(pid),fp_=pid=>myTurnP(pid);
const DEEP_ACT={
  dCEO(pid,bi){const p=fp_(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b)return;dBiz(b);b.ops.ceo=b.ops.ceo?0:1;advNews(p,b.ops.ceo?tf('Hired a CEO to run {0}.',bizName(b)):tf('Let the CEO of {0} go.',bizName(b)))},
  dFranchise(pid,bi){const p=tp(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||b.level<3)return;dBiz(b);if(b.ops.fr>=b.level*2||p.cash<50*K)return;p.cash-=50*K;p.actions--;b.ops.fr++;if(b.ops.quality<3)b.ops.sat=Math.max(0,b.ops.sat-4);advNews(p,tf('Sold a franchise of {0}.',bizName(b)))},
  dIPO(pid,bi){const p=tp(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||b.level<4||(b.shareholders||[]).some(x=>x.pid===-2)||ownPct(b)<.4)return;const v=Math.round(bizValue(b)*.3*1.2);
    b.shareholders=b.shareholders||[];b.shareholders.push({pid:-2,pct:.3});p.cash+=v;p.actions--;advNews(p,tf('Took {0} public: sold 30% for {1}. Public shareholders now expect a 3% yearly dividend.',bizName(b),fmt(v)))},
  dMerge(pid,a,c){const p=tp(pid);if(!advOn()||!p||a===c)return;const A=p.bizzes[a],B=p.bizzes[c];if(!A||!B||p.cash<40*K)return;dBiz(A);dBiz(B);p.cash-=40*K;p.actions--;
    const keep=A.level>=B.level?A:B,gone=keep===A?B:A;keep.customers.push(...gone.customers.splice(0));while(keep.customers.length>bizSlots(keep))S.cDisc.push(keep.customers.pop());keep.employees.push(...gone.employees);keep.ops.syn=(keep.ops.syn||0)+.1;
    p.bizzes.splice(p.bizzes.indexOf(gone),1);advNews(p,tf('Merged {0} into {1}: +10% efficiency.',bizName(gone),bizName(keep)))},
  dRole(pid,bi,k,d){const p=fp_(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!D_ROLES[k])return;dBiz(b);const n=(b.ops.staff[k]||0)+(d>0?1:-1);if(n<0||n>5)return;b.ops.staff[k]=n;
    if(k==='svc'&&b.fp)b.fp.capBonus=n*.2},
  dESOP(pid,bi){const p=tp(pid);const b=p&&p.bizzes[bi];if(b)dBiz(b);if(!advOn()||!b||b.ops.esop||ownPct(b)<.1)return;b.shareholders=b.shareholders||[];b.shareholders.push({pid:-3,pct:.05});b.ops.esop=1;b.ops.morale=Math.min(100,b.ops.morale+25);p.actions--;advNews(p,tf('Gave staff of {0} a 5% stock option pool. Morale up.',bizName(b)))},
  dRnD(pid,bi){const p=tp(pid);const b=p&&p.bizzes[bi];if(b)dBiz(b);if(!advOn()||!b||p.cash<50*K)return;p.cash-=50*K;p.actions--;
    if(Math.random()<.3){b.ops.bonus=(b.ops.bonus||0)+.15;advNews(p,tf('R&D breakthrough at {0}: +15% revenue for good!',bizName(b)))}else{b.ops.sat=Math.min(100,b.ops.sat+3);advNews(p,tf('R&D at {0} produced small improvements.',bizName(b)))}},
  dCity(pid,bi,c){const p=tp(pid);const b=p&&p.bizzes[bi];const C=D_CITIES[c];if(!advOn()||!b||!C)return;dBiz(b);if(b.ops.cities.includes(c)||p.cash<C.cost*b.level)return;p.cash-=C.cost*b.level;p.actions--;b.ops.cities.push(c);advNews(p,tf('{0} expanded to {1}.',bizName(b),t(C.name)))},
  dSet(pid,bi,k,v){const p=fp_(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b)return;dBiz(b);if(k==='seg'&&D_SEG[v])b.ops.seg=v;if(k==='sup'&&(v==='float'||v==='locked'))b.ops.sup=v},
  dCorpBond(pid,bi){const p=fp_(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||b.ops.bonded||b.level<3)return;const amt=Math.round(bizValue(b)*.2/K)*K;if(amt<50*K)return;b.ops.bonded=1;p.cash+=amt;p.loans.push({lender:null,bal:amt,rate:.065+advRateAdj(p),yrs:7,bond:true});advNews(p,tf('{0} issued {1} of company bonds at a fixed rate.',bizName(b),fmt(amt)))},
  dRefi(pid,li){const p=fp_(pid);const l=p&&p.loans[li];if(!advOn()||!l||l.lender!=null)return;const fee=Math.round(l.bal*.02);if(p.cash<fee)return;p.cash-=fee;l.rate=loanRate(p);advNews(p,tf('Refinanced a loan to {0}% for a {1} fee.',(l.rate*100).toFixed(1),fmt(fee)))},
  dDevelop(pid,k){const p=tp(pid);const D=D_DEV[k];if(!advOn()||!p||!D||p.cash<D.cost)return;dInit(p);p.cash-=D.cost;p.actions--;p.dev.push({kind:k,cost:D.cost,left:D.yrs});advNews(p,tf('Started building a {0}.',t(D.name)))},
  dLife(pid,v){const p=fp_(pid);if(!advOn()||!p||!D_LIFE[v])return;dInit(p);p.life=v},
  dVacation(pid){const p=tp(pid);if(!advOn()||!p||p.vacation||p.cash<15*K)return;p.cash-=15*K;p.actions--;p.vacation=1;advNews(p,t('Booked a vacation: you come back rested with an extra action next period.'))},
  dIns(pid,k){const p=fp_(pid);if(!advOn()||!p||!D_INS[k])return;dInit(p);p.ins[k]=p.ins[k]?0:1},
  dDonate(pid,amt){const p=fp_(pid);amt=Math.round(+amt);if(!advOn()||!p||!(amt>=5*K)||p.cash<amt)return;dInit(p);p.cash-=amt;p.taxable=Math.max(0,(p.taxable||0)-amt);p.given+=amt;p.brand+=amt/(10*K);advNews(p,tf('Donated {0} to charity. Your brand and reputation grew.',fmt(amt)))},
  dJVPropose(pid,oid,amt){const p=fp_(pid);const o=P()[oid];amt=Math.round(+amt);if(!advOn()||!p||!o||o===p||!(amt>=50*K)||p.cash<amt)return;dInit(o);
    o.jvOffers.push({from:pid,amt,yrs:5});advNews(o,tf('{0} proposed a {1} joint venture (each side puts in {1}).',p.name,fmt(amt)));
    if(o.bot&&botDiff(o)!=='easy'&&o.cash>amt*2)ACT.dJVAnswer(oid,o.jvOffers.length-1,1,true)},
  dJVAnswer(pid,i,yes,bot){const p=bot?P()[pid]:fp_(pid);if(!advOn()||!p)return;dInit(p);const off=p.jvOffers[i];if(!off)return;p.jvOffers.splice(i,1);const o=P()[off.from];if(!yes||!o){if(o)advNews(o,tf('{0} declined your joint venture.',p.name));return}
    if(p.cash<off.amt||o.cash<off.amt){advNews(p,t('The joint venture fell through — not enough cash.'));return}dInit(o);
    p.cash-=off.amt;o.cash-=off.amt;p.jv.push({with:o.name,amt:off.amt,yrs:off.yrs});o.jv.push({with:p.name,amt:off.amt,yrs:off.yrs});p.jvAch=o.jvAch=1;advNews(p,tf('Joint venture with {0} launched.',o.name));advNews(o,tf('Joint venture with {0} launched.',p.name))},
};
Object.assign(ACT,DEEP_ACT);
