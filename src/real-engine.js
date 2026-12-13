/* ===================== REAL-LIFE LAYER (engine) ===================== */
const R_FIRST=['Jordan','Taylor','Sam','Alex','Priya','Marco','Lena','Chris','Dana','Ravi','Jess','Omar','Kyle','Nina','Brett','Aisha'];
const R_LAST=['Singh','Nguyen','MacLeod','Tremblay','Brown','Chen','Olsen','Patel','Wilson','Gill','Martin','Lee'];
const R_TERMS={net15:{name:'Net 15',days:15,rev:0},net30:{name:'Net 30',days:30,rev:.03},net60:{name:'Net 60',days:60,rev:.06}};
const rName=()=>R_FIRST[Math.floor(Math.random()*R_FIRST.length)]+' '+R_LAST[Math.floor(Math.random()*R_LAST.length)];
function rEcon(){if(!S.econ)S.econ={rate:2.75,oil:58,cpi:2.2,cpiIdx:1,src:'Bank of Canada 2.75% (Dec 9, 2026)'};return S.econ}
function rInit(p){p.rrsp=p.rrsp||0;p.tfsa=p.tfsa||0;p.rrspRoom=p.rrspRoom==null?20*K:p.rrspRoom;p.tfsaRoom=p.tfsaRoom==null?7*K:p.tfsaRoom;if(p.energy==null)p.energy=100;p.loc=p.loc||{limit:0,bal:0};}
function rFp(f){f.techList=f.techList||Array.from({length:f.techs},()=>({n:rName(),skill:3,wage:FP_TECH_WAGE,ramp:0}));f.techs=f.techList.length;
  f.vanAge=f.vanAge==null?2:f.vanAge;f.cert=f.cert||{};Object.keys(f.div).forEach(k=>{if(f.div[k]&&f.cert[k]==null)f.cert[k]=S.year});(f.accts||[]).forEach(rAcct)}
function rAcct(a){if(!a.contact){a.contact=rName();a.sat=70;a.renew=S.year+yearsToRounds(3)}}
function rCapMult(f){if(!f.techList||!f.techList.length)return 1;const avg=f.techList.reduce((s,x)=>s+x.skill,0)/f.techList.length;const ramp=f.techList.filter(x=>x.ramp>0).length;
  return Math.max(.3,(.8+avg*.07)*(1-ramp*.5/f.techList.length)*(f.broke?.9:1))}
function rCertOk(f,k){return k==='ext'||(f.cert&&f.cert[k]!=null&&elapsedYears()-(f.cert[k]/roundsPerYear())<3+1e-9)||!f.cert}
function rLivingMult(){return advOn()?rEcon().cpiIdx:1}
function rRate(){return advOn()?(rEcon().rate-2.75)/100:0}
/* yearly/period start */
function realStartYear(p){rInit(p);const e=rEcon();const ts=TS();
  // energy & burnout
  const used=Math.max(0,(p.actStart||0)-(p.actions0||0));p.energy=Math.max(0,Math.min(100,p.energy-used*8+25+p.bizzes.filter(b=>b.ops&&b.ops.ceo).length*10+(p.weekends?-20:0)));
  if(p.weekends)p.actions+=1;if(p.energy<25){p.actions=Math.max(0,p.actions-1);advNews(p,t('Burnout: you are exhausted and lose an action. Delegate, take a vacation or stop working weekends.'))}
  p.actStart=p.actions;
  p.bizzes.forEach(b=>{if(!b.fp)return;const f=b.fp;rFp(f);f.broke=0;
    f.techList.forEach(x=>{if(x.ramp>0)x.ramp--});
    // fleet aging & breakdowns
    f.vanAge+=ts;if(Math.random()<Math.min(.6,f.vanAge*.04*f.vans*ts)){f.broke=1;const c=5*K;p.cash-=c;advNews(p,tf('A van at {0} broke down: {1} repair and lost service days.',bizName(b),fmt(c)))}
    // injuries (WCB)
    if(Math.random()<.05*ts*f.techs&&f.techList.length){const x=f.techList[Math.floor(Math.random()*f.techList.length)];x.ramp=Math.max(x.ramp,1);advNews(p,tf('{0} was injured on the job (WCB claim) and is off for a period.',x.n))}
    // certifications
    Object.keys(f.div).forEach(k=>{if(k!=='ext'&&f.div[k]&&!rCertOk(f,k)&&!f.certWarned){f.certWarned=1;advNews(p,tf('Your {0} certification expired. Renew it or those inspections are void.',t(FP_DIV[k].name)))}});
    // key account relationships
    (f.accts||[]).forEach(a=>{rAcct(a);a.sat=Math.max(0,Math.min(100,a.sat+(f.rep-55)/6+(b.ops.quality-3)*3-(f.contracts>fpCapacity(b)?8:0)));
      if(a.sat>80&&Math.random()<.15*ts){const r=funPickAccount&&funPickAccount();if(r){f.accts.push({n:r[0],c:r[1]});f.contracts+=r[1];f.won+=r[1];advNews(p,tf('{0} at {1} referred you: {2} signed ({3} sites).',a.contact,a.n,r[0],r[1]))}}});
    (f.accts||[]).slice().forEach(a=>{if(S.year>=a.renew){if(a.sat<55){f.accts.splice(f.accts.indexOf(a),1);f.lostAccts.push(a);f.contracts=Math.max(0,f.contracts-a.c);f.lost+=a.c;advNews(p,tf('{0} ({1}) did not renew. Satisfaction was too low.',a.n,a.contact))}else{a.renew=S.year+yearsToRounds(3);advNews(p,tf('{0} renewed for 3 more years.',a.n))}}});
  });
  // audits & licences
  p.bizzes.forEach(b=>{advBizInit(b);if(Math.random()<.1*ts){if(b.ops.quality<3){p.cash-=15*K;advNews(p,tf('Audit at {0} found problems: {1} fine.',bizName(b),fmt(15*K)))}else advNews(p,tf('{0} passed a compliance audit.',bizName(b)))}});
  // mortgage renewals every 5 years
  p.loans.forEach(l=>{if(l.mortgage){l.term=(l.term||5)-ts;if(l.term<=0){l.term=5;l.rate=Math.max(.03,.055+(fx().loan||0)/100+advRateAdj(p));advNews(p,tf('Your mortgage renewed at {0}%.',(l.rate*100).toFixed(2)))}}});
  // registered accounts grow with the index; room accrues yearly
  const g=(S.mk&&S.mk.index?S.mk.index.chg:0);p.rrsp=Math.round(p.rrsp*(1+g));p.tfsa=Math.round(p.tfsa*(1+g));
  if(S.year%roundsPerYear()===0){p.rrspRoom+=Math.min(32*K,Math.round(.18*(jobSalary(p)+p.bizzes.reduce((s,b)=>s+Math.max(0,b.lastProfit||0),0)*.3)));p.tfsaRoom+=7*K}
  // line of credit covenant review
  if(p.loc.limit>0){const nw=netWorth(p);if(nw>0&&debtOf(p)/nw>.7&&!p.loc.review){p.loc.review=1;p.loc.limit=Math.round(p.loc.bal);advNews(p,t('Bank review: your debt is over 70% of net worth. Your credit line is frozen at its current balance until you pay it down.'))}else if(debtOf(p)/Math.max(1,nw)<.5)p.loc.review=0}
}
function realGlobalStart(){if(!advOn())return;const e=rEcon();
  if(e.realRate!=null&&Math.abs(e.realRate-e.rate)>.001){e.rate=e.realRate}else e.rate=Math.max(.25,Math.round((e.rate+(Math.random()-.5)*.5*Math.sqrt(TS()))*4)/4);
  e.oil=Math.max(25,Math.round(e.oil*(1+(Math.random()-.5)*.3*Math.sqrt(TS()))));e.cpi=Math.max(-1,Math.min(8,Math.round((e.cpi+(Math.random()-.5)*.8*Math.sqrt(TS()))*10)/10));e.cpiIdx*=1+e.cpi/100*TS();
  P().forEach(p=>{p.actions0=undefined});
  // RFQs: new requests for quotes
  S.rfqs=(S.rfqs||[]).filter(r=>!r.closed);S.rfqs.forEach(r=>{if(S.year>=r.due)rfqClose(r)});S.rfqs=S.rfqs.filter(r=>!r.closed);
  if(P().some(p=>p.bizzes.some(b=>b.fp))&&S.rfqs.length<3&&Math.random()<.7){const sites=4+Math.floor(Math.random()*20);const clients=['Prairie Health Region','City facilities tender','Westridge School Board','Harvest Mall REIT','Sunalta Industrial Park','Bow Tower management'];
    S.rfqs.push({id:(S.rfqSeq=(S.rfqSeq||0)+1),client:clients[Math.floor(Math.random()*clients.length)],sites,fair:4*K*(1+Math.random()*.5),due:S.year+Math.max(1,yearsToRounds(.25)),bids:{}})}
}
function rfqClose(r){r.closed=1;const comp=r.fair*(.88+Math.random()*.2);let best=null,score=0;
  Object.keys(r.bids).forEach(pid=>{const p=P()[pid];const b=p&&p.bizzes.find(x=>x.fp);if(!b)return;const bd=r.bids[pid];
    const s=(r.fair/bd.price)*60+b.fp.rep*.3+(bd.early?6:0)+(b.fp.accts||[]).length*2+Math.random()*10;if(s>score){score=s;best={p,b,price:bd.price}}});
  const compScore=(r.fair/comp)*60+55*.3+Math.random()*10;
  if(best&&score>compScore){const f=best.b.fp;f.contracts+=r.sites;f.won+=r.sites;f.rfqRev=(f.rfqRev||0)+r.sites*(best.price-fpContractValue(best.b));fpAcctInit(f);f.accts.push({n:r.client,c:r.sites,contact:rName(),sat:72,renew:S.year+yearsToRounds(3)});
    P().forEach(o=>advNews(o,tf('📋 RFQ awarded: {0} won {1} ({2} sites) at {3}/site.',best.p.name,r.client,r.sites,fmt(best.price))))}
  else Object.keys(r.bids).forEach(pid=>advNews(P()[pid],tf('📋 You lost the {0} RFQ to an outside competitor bidding about {1}/site.',r.client,fmt(Math.round(comp)))))}
/* income-side additions */
function realIncome(p){rInit(p);const L=p.lines,ts=TS();let payroll=0;
  p.bizzes.forEach(b=>{advBizInit(b);payroll+=empWage(b)*ts;if(b.fp){rFp(b.fp);payroll+=b.fp.techList.reduce((s,x)=>s+x.wage,0)*ts;
      const f=b.fp;const maint=Math.round(f.vans*(3*K+1.5*K*f.vanAge)*ts),ins=Math.round(f.vans*2*K*ts);p.cash-=maint+ins;b.yr.exp+=maint+ins;L.push([bizName(b)+' fleet maintenance & insurance',-(maint+ins)]);
      if(f.rfqRev){const v=Math.round(f.rfqRev*ts);p.cash+=v;b.yr.rev+=v;L.push([bizName(b)+' RFQ contract pricing',v])}}
    // invoice terms: longer terms win more revenue but delay cash
    const T=R_TERMS[b.ops.terms||'net30'];if(b.type!=='fire'&&b.yr.rev>0){const prev=b.ops.ar||0;const ar=Math.round(b.yr.rev*T.days/365*ts*4);const d=prev-ar;if(d){p.cash+=d;L.push([bizName(b)+(d<0?' invoices not yet paid ('+T.name+')':' customer payments received'),d])}b.ops.ar=ar}
    const lic=Math.round(1*K*ts);p.cash-=lic;L.push([bizName(b)+' business licence renewal',-lic]);
  });
  if(payroll>0){const rem=Math.round(payroll*.075);p.cash-=rem;L.push(['Payroll remittances (employer CPP & EI)',-rem]);if(p.cash<0){const pen=Math.round(rem*.1);p.cash-=pen;L.push(['CRA late remittance penalty',-pen])}}
  if(S.year%roundsPerYear()===0&&p.bizzes.length){const fee=p.bizzes.length*3*K;p.cash-=fee;L.push(['Year-end accountant, T4s & corporate filings',-fee])}
  if(p.loc.bal>0){const i=Math.round(p.loc.bal*(loanRate(p)-.02)*ts);p.cash-=i;L.push(['Line of credit interest',-i])}
}
function realLOCDraw(p){if(!advOn()||!p.loc||p.loc.review)return false;const room=p.loc.limit-p.loc.bal;if(room<=0||p.cash>=0)return p.cash>=-50*K;const d=Math.min(room,-p.cash+5*K);p.loc.bal+=d;p.cash+=d;
  p.lines&&p.lines.push(['Drew on line of credit',d]);return p.cash>=-50*K}
function realWorth(p){rInit(p);let n=p.rrsp+p.tfsa-p.loc.bal;p.bizzes.forEach(b=>{if(b.fp&&b.fp.owned)n+=Math.round(b.fp.owned*FP_VAN_BUY*Math.pow(.85,b.fp.vanAge||0))-Math.round(b.fp.owned*FP_VAN_BUY*.5);n+=b.ops&&b.ops.ar||0});return n}
/* actions */
const REAL_ACT={
  rTerms(pid,bi,k){const p=myTurnP(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!R_TERMS[k])return;advBizInit(b);b.ops.terms=k},
  rLOC(pid){const p=myTurnP(pid);if(!advOn()||!p||creditBlocked(p))return;rInit(p);if(p.loc.limit>0)return;const lim=Math.round(p.bizzes.reduce((s,b)=>s+bizValue(b),0)*.15/K)*K+(p.credit>700?25*K:0);if(lim<20*K)return;p.loc.limit=lim;advNews(p,tf('The bank approved a {0} line of credit.',fmt(lim)))},
  rLOCPay(pid,amt){const p=myTurnP(pid);amt=Math.round(+amt);if(!advOn()||!p||!(amt>0))return;rInit(p);amt=Math.min(amt,p.loc.bal,p.cash);if(amt<=0)return;p.cash-=amt;p.loc.bal-=amt},
  rHire(pid,bi,ci){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp)return;rFp(b.fp);const c=(S.cands||[])[ci];if(!c||p.cash<3*K)return;p.cash-=3*K;p.actions--;S.cands.splice(ci,1);
    b.fp.techList.push({n:c.n,skill:c.skill,wage:c.wage,ramp:c.notice?2:1});b.fp.techs=b.fp.techList.length;advNews(p,tf('Hired {0} (skill {1}/5) at {2}/yr. Starts ramping up {3}.',c.n,c.skill,fmt(c.wage),c.notice?t('after their notice period'):t('now')))},
  rLetGo(pid,bi,ti){const p=myTurnP(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp)return;rFp(b.fp);if(b.fp.techList.length<=1)return;const x=b.fp.techList.splice(ti,1)[0];if(!x)return;b.fp.techs=b.fp.techList.length;const sev=Math.round(x.wage/12);p.cash-=sev;b.ops.morale=Math.max(0,b.ops.morale-8);advNews(p,tf('Let {0} go ({1} severance).',x.n,fmt(sev)))},
  rBid(pid,id,price){const p=myTurnP(pid);price=Math.round(+price);const r=(S.rfqs||[]).find(x=>x.id===id);if(!advOn()||!p||!r||!p.bizzes.some(b=>b.fp)||!(price>=500))return;r.bids[pid]={price,early:Object.keys(r.bids).length===0}},
  rVans(pid,bi){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp)return;const f=b.fp;const cost=f.owned*FP_VAN_BUY*.6;if(p.cash<cost)return;p.cash-=cost;p.actions--;f.vanAge=0;advNews(p,tf('Replaced the fleet at {0}: brand-new vans.',bizName(b)))},
  rCert(pid,bi,k){const p=myTurnP(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp||!b.fp.div[k])return;const c=Math.round(FP_DIV[k].cost*.2);if(p.cash<c)return;p.cash-=c;b.fp.cert[k]=S.year;b.fp.certWarned=0},
  rVisit(pid,bi,ai){const p=turnOf(pid);const b=p&&p.bizzes[bi];const a=b&&b.fp&&(b.fp.accts||[])[ai];if(!advOn()||!a||p.cash<2*K)return;p.cash-=2*K;p.actions--;rAcct(a);a.sat=Math.min(100,a.sat+18);advNews(p,tf('Met with {0} at {1}. Relationship improved.',a.contact,a.n))},
  rRRSP(pid,amt){const p=myTurnP(pid);amt=Math.round(+amt);if(!advOn()||!p||!(amt>0))return;rInit(p);amt=Math.min(amt,p.rrspRoom,p.cash);if(amt<=0)return;p.cash-=amt;p.rrsp+=amt;p.rrspRoom-=amt;p.taxable=Math.max(0,(p.taxable||0)-amt)},
  rTFSA(pid,amt){const p=myTurnP(pid);amt=Math.round(+amt);if(!advOn()||!p||!(amt>0))return;rInit(p);amt=Math.min(amt,p.tfsaRoom,p.cash);if(amt<=0)return;p.cash-=amt;p.tfsa+=amt;p.tfsaRoom-=amt},
  rWithdraw(pid,k,amt){const p=myTurnP(pid);amt=Math.round(+amt);if(!advOn()||!p||!(amt>0)||!['rrsp','tfsa'].includes(k))return;rInit(p);amt=Math.min(amt,p[k]);p[k]-=amt;p.cash+=amt;if(k==='rrsp')p.taxable=(p.taxable||0)+amt;else p.tfsaRoom+=amt},
  rWeekends(pid,on){const p=myTurnP(pid);if(p)p.weekends=!!on},
};
Object.assign(ACT,REAL_ACT);
function realCands(){if(!advOn())return;if(!S.cands||S.candYear!==S.year){S.candYear=S.year;S.cands=Array.from({length:4},()=>{const sk=1+Math.floor(Math.random()*5);return{n:rName(),skill:sk,wage:Math.round((58+sk*7+Math.random()*8)*K/1000)*1000,notice:Math.random()<.5}})}}
