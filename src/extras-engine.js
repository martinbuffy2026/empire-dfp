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
