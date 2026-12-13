/* ===================== COACHING QUIZ (engine) ===================== */
const QUIZ=[
 {q:'Your business made $200k revenue and spent $150k. What is its profit?',o:['$50k','$200k','$350k','$150k'],a:0,w:'Profit is revenue minus expenses: $200k − $150k = $50k.'},
 {q:'Which is usually the safest investment?',o:['Government bonds','High-yield bonds','A single tech stock','A brand-new startup'],a:0,w:'Government bonds have the lowest default risk, which is why they pay less.'},
 {q:'What does "net worth" mean?',o:['Everything you own minus everything you owe','Your yearly salary','Your cash in the bank','Your business revenue'],a:0,w:'Net worth is assets minus liabilities.'},
 {q:'A loan at 10% interest on $100k costs about how much interest in the first year?',o:['$10k','$1k','$100k','$20k'],a:0,w:'10% of $100k is $10k.'},
 {q:'Why do customers on recurring service contracts matter so much?',o:['Predictable revenue every year','They never complain','They pay no tax','They cost nothing to serve'],a:0,w:'Recurring contracts make revenue predictable, which also raises what a business is worth.'},
 {q:'What is cash flow?',o:['Money actually coming in and going out','Profit on paper','Your credit limit','The value of your property'],a:0,w:'A profitable business can still run out of cash if customers pay late.'},
 {q:'Accounts receivable are…',o:['Invoices customers have not paid yet','Bills you owe suppliers','Your savings','Tax refunds'],a:0,w:'Receivables are money owed to you. Collect them or they can turn into bad debt.'},
 {q:'Diversifying your investments mainly…',o:['Reduces risk','Guarantees higher returns','Avoids all taxes','Increases fees only'],a:0,w:'Spreading money across different assets means one bad bet hurts less.'},
 {q:'A business valued at 5× profit makes $80k profit. Roughly what is it worth?',o:['$400k','$80k','$160k','$800k'],a:0,w:'5 × $80k = $400k.'},
 {q:'If a technician can service 45 contracts and you have 60, what happens?',o:['Some inspections get missed','Revenue doubles','Nothing changes','Costs drop'],a:0,w:'Selling beyond capacity damages reputation. Hire before you oversell.'},
 {q:'Raising prices usually…',o:['Raises revenue per sale but can lose customers','Always increases profit','Has no effect on customers','Lowers costs'],a:0,w:'Pricing is a trade-off between margin and volume.'},
 {q:'What usually improves your credit score?',o:['Paying debts on time and keeping debt low','Taking many new loans','Missing a payment','Closing your business'],a:0,w:'Lenders reward reliable payment and moderate debt with lower rates.'},
 {q:'Gross margin is…',o:['Revenue minus the direct cost of what you sold','Total revenue','Profit after tax','Cash in the bank'],a:0,w:'Gross margin shows how much each sale contributes before overheads.'},
 {q:'Why might a company lease vans instead of buying them?',o:['Keeps cash free for growth','Leasing is always cheaper overall','Leased vans never break','No insurance is needed'],a:0,w:'Leasing spreads the cost; buying costs more up front but ends the payments.'},
 {q:'Low staff morale most often leads to…',o:['Higher turnover and worse service','Lower wages','More customers','Higher prices'],a:0,w:'Replacing staff is expensive, and service suffers while you do.'},
 {q:'Compound growth means…',o:['Earning returns on your past returns','Paying interest twice','A one-time bonus','Fixed yearly income'],a:0,w:'Reinvested returns grow on themselves. Time is your biggest ally.'},
 {q:'An emergency cash reserve is mostly for…',o:['Surviving a bad year without selling assets cheap','Buying luxury items','Paying higher taxes','Impressing lenders only'],a:0,w:'Cash reserves stop a bad year from forcing fire sales or bankruptcy.'},
 {q:'If interest rates rise, borrowing becomes…',o:['More expensive','Cheaper','Free','Unaffected'],a:0,w:'Higher rates mean higher payments on new and variable-rate debt.'},
 {q:'What is a win rate in sales?',o:['Share of quotes that turn into customers','Number of salespeople','Average price','Profit margin'],a:0,w:'Better reputation and sharper pricing raise your win rate.'},
 {q:'A holding company is mainly used to…',o:['Hold businesses and investments, often for tax planning','Pay employees','Sell products directly','Avoid all debt'],a:0,w:'Holdcos separate ownership from operations and can help with tax and risk.'},
];
function quizDue(){return S&&S.screen==='close'&&(S.year%Math.max(1,Math.round(roundsPerYear()/4))===0)}
function quizFor(p){return QUIZ[(S.year*7+p.id*3+(S.seedQ||0))%QUIZ.length]}
ACT.quiz=function(pid,ans){const p=P()[pid];if(!p||!quizDue()||p.quizY===S.year)return;const q=quizFor(p);p.quizY=S.year;p.quizN=(p.quizN||0)+1;
  if(+ans===q.a){p.cash+=5*K;p.quizOK=(p.quizOK||0)+1;p.quizLast=1;log(tf('{0} aced the coaching question (+{1}).',p.name,fmt(5*K)))}else p.quizLast=0;};
/* ===================== HOSTED BOTS ===================== */
function advBotTurn(p){if(!advOn())return;advInit();const d=botDiff(p);const rnd=Math.random;
  (p.decisions||[]).slice().forEach(dd=>{const i=p.decisions.indexOf(dd);let c=dd.def;
    if(d!=='easy'){if(dd.kind==='expand')c=p.cash>dd.amt*2?0:1;else if(dd.kind==='union')c=0;else if(dd.kind==='tender')c=0;else if(dd.kind==='buyout')c=(d==='normal'&&rnd()<.3)?0:1;else if(dd.kind==='pricewar')c=d==='hard'?0:1;}
    else c=rnd()<.5?0:1;ACT.advDecide(p.id,i,c)});
  p.bizzes.forEach((b,bi)=>{advBizInit(b);const o=b.ops;
    if(d==='easy'){if(rnd()<.3)ACT.advOps(p.id,bi,'quality',1+Math.floor(rnd()*5));if(rnd()<.2)ACT.advOps(p.id,bi,'price',['budget','standard','premium'][Math.floor(rnd()*3)]);}
    else{ACT.advOps(p.id,bi,'quality',d==='hard'?4:3+(o.sat<50?1:0));ACT.advOps(p.id,bi,'wages',o.morale<(d==='hard'?60:45)?'high':'market');
      if(d==='hard')ACT.advOps(p.id,bi,'price',advShare(b)<1?'budget':(o.sat>70?'premium':'standard'));
      if(o.morale<40&&p.actions>0)ACT.advTrain(p.id,bi);}
    if(b.fp){const f=b.fp,cap=fpCapacity(b);
      if(f.vans<f.techs)ACT.fpVan(p.id,bi,d==='hard'&&p.cash>FP_VAN_BUY*3);
      if(d!=='easy'&&f.ar>30*K)ACT.fpCollect(p.id,bi);
      if(f.contracts>cap*.95&&p.actions>0&&p.cash>FP_TECH_WAGE)ACT.fpHire(p.id,bi);
      else if(f.contracts<cap*.85&&p.actions>0&&(d!=='easy'||rnd()<.5))ACT.fpSales(p.id,bi);
      if(d==='hard'&&p.actions>0){const k=Object.keys(FP_DIV).find(k=>!f.div[k]&&p.cash>FP_DIV[k].cost*3&&f.techs>=FP_DIV[k].techs);if(k)ACT.fpDiv(p.id,bi,k)}}
  });
  const full=p.bizzes.length>=botMaxBiz(p)&&p.bizzes.every(b=>b.level>=3);if(d==='hard'){if(!p.holdco&&p.cash>150*K)ACT.advHoldco(p.id);const spare=p.cash-botReserve(p)*2;if(full&&spare>250*K){ACT.advBuy(p.id,'index',Math.floor(spare*.3/S.mk.index.px));ACT.advBond(p.id,'gov',Math.round(spare*.2/10000)*10000)}}
  else if(d==='normal'){const spare=p.cash-botReserve(p)*2.5;if(full&&spare>300*K)ACT.advBuy(p.id,'index',Math.floor(spare*.2/S.mk.index.px))}
}
function botPass(){if(!S)return false;let ch=false;
  if(S.screen==='election')P().forEach(p=>{if(p.bot&&!inPrison(p)&&S.votes[p.id]==null){botVote(p);ch=true}});
  if(S.screen==='renegotiate')P().forEach(pp=>{if(pp.bot)pp.bizzes.forEach((b,i)=>{if(canRenegotiate(b)){ACT.renegotiate(pp.id,i);ch=true}})});
  if(S.screen==='act'){
    if(S.simul){P().forEach(p=>{if(p.bot&&!p.turnDone){S._cur=p.id;if(!inPrison(p)){advBotTurn(p);botTurn(p)}ACT.endTurn(p.id);ch=true}});delete S._cur}
    else{let g=0;while(S.screen==='act'&&actor().bot&&g++<20){const p=actor();if(!inPrison(p)){advBotTurn(p);botTurn(p)}ACT.endTurn(p.id);ch=true}}}
  if(S.screen==='trade'&&S.trade){const c=S.trade.bid?S.trade.seller:S.trade.buyer;if(P()[c]&&P()[c].bot){botAnswerTrade();ch=true}}
  return ch}
