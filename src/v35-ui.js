/* ===================== v35 screens: summary, runway, industries, glossary, awards ===================== */
function runwayCard(p){const net=(p.lines||[]).reduce((s,x)=>s+x[1],0);const perMo=Math.round(net/Math.max(1,12*TS()));const run=perMo<0?Math.floor(p.cash/-perMo):null;
  return `<div class="card" style="text-align:left"><h3>💵 ${t('Cash outlook')}</h3>${advRow(t('Last period net'),fmt(net))}${advRow(t('Per month'),fmt(perMo))}
   ${advRow(t('Cash runway'),run==null?t('Cash-positive'):run+' '+t('months'),run!=null&&run<6?t('Under 6 months — cut costs or raise revenue before you expand.'):t('Before any hire or purchase, check it keeps you cash-positive.'))}</div>`}
function fireSummary(p,b,bi){const f=b.fp;const cap=fpCapacity(b);const pct=Math.round(f.contracts/Math.max(1,cap)*100);const m=fpMargin(b);
  return `<div class="card" style="text-align:left;border-left:4px solid var(--gold)"><h3>🔥 ${esc(bizName(b))} ${t('at a glance')}</h3>
   ${advRow(t('Contracts / capacity'),f.contracts+' / '+cap,`${advBar(Math.min(100,pct),1)} ${pct}%`)}
   ${advRow(t('Technicians'),(f.techList||[]).map(x=>esc(x.n.split(' ')[0])+(x.ramp?'*':'')).join(', ')||f.techs,t('* = still ramping up'))}
   ${advRow(t('Vans'),f.vans+(f.vans<f.techs?' ⚠️':''),f.vans<f.techs?t('Fewer vans than techs halves their capacity'):'')}
   ${advRow(t('Branches'),['Calgary',...(f.branches||[]).map(c=>t(D_CITIES[c].name))].join(', '))}
   ${advRow(t('Unpaid invoices'),fmt(f.ar))}${m!=null?advRow(t('Margin'),Math.round(m*100)+'%',t('Target 35–40%')):''}
   ${advRow(t('Payroll per year'),fmt((f.techList||[]).reduce((s,x)=>s+x.wage,0)),tf('Each new tech adds about {0}/yr plus a van',fmt(FP_TECH_WAGE)))}
   <div class="grid2">${Object.keys(D_CITIES).filter(c=>!(f.branches||[]).includes(c)).slice(0,2).map(c=>opt(tf('Open a {0} branch',t(D_CITIES[c].name)),tf('+20% capacity · branch manager {0}/yr',fmt(FP_BRANCH_MGR)),fmt(FP_BRANCH_COST),`dispatch('fpBranch',${bi},'${c}')`,!p.actions||p.cash<FP_BRANCH_COST)).join('')}</div></div>`}
function indCard(p,b,bi){indInit(b);if(b.rest){const r=b.rest;return `<div class="card" style="text-align:left"><h3>🍽️ ${t('Restaurant operations')}</h3>
   ${advRow(t('Cooks'),r.cooks,tf('Each cook handles about {0} covers a day',45))}${advRow(t('Seats'),r.seats)}${advRow(t('Food cost'),Math.round(r.foodCost*100)+'%',t('Higher quality raises food cost'))}
   ${advRow(t('Average cheque'),`<input type="number" min="12" max="120" value="${r.cheque}" style="width:70px;margin:0;padding:6px" onchange="dispatch('indCheque',${bi},+this.value)">`,t('Higher cheques earn more but lower satisfaction'))}
   <div class="grid2">${opt(t('Hire a cook'),t('More covers per day'),'$4k',`dispatch('indCook',${bi},1)`,!p.actions||p.cash<4*K)}${opt(t('Add 20 seats'),t('More demand'),'$60k',`dispatch('indSeats',${bi})`,!p.actions||p.cash<60*K)}</div></div>`}
  if(b.cons){const c=b.cons;return `<div class="card" style="text-align:left"><h3>🏗️ ${t('Construction operations')}</h3>
   ${advRow(t('Crews'),c.crews,t('Each crew finishes about 2 projects a year'))}${advRow(t('Backlog'),c.backlog+' '+t('projects'))}${advRow(t('Average margin'),Math.round(c.margin*100)+'%')}
   <div class="row"><span class="l">${t('Bid on 3 projects at margin')} <select id="cm${bi}" style="margin:0;padding:6px;min-height:0">${[.08,.12,.18,.25,.32].map(v=>`<option value="${v}" ${v===.18?'selected':''}>${Math.round(v*100)}%</option>`).join('')}</select></span><span class="v"><button class="pill o" onclick="dispatch('indBid',${bi},+document.getElementById('cm${bi}').value)" ${p.actions&&p.cash>=5*K?'':'disabled'}>${t('Bid')} $5k</button></span></div>
   <div class="grid2">${opt(t('Hire a crew'),tf('{0}/yr',fmt(240*K)),'$10k',`dispatch('indCrew',${bi},1)`,!p.actions||p.cash<10*K)}${c.crews>1?opt(t('Lay off a crew'),'','',`dispatch('indCrew',${bi},-1)`,false):''}</div></div>`}return ''}
const GLOSSARY=[['Net worth','Everything you own minus everything you owe.'],['Revenue','Money customers pay you before any costs.'],['Profit','Revenue minus all expenses.'],
 ['Margin','Profit as a % of revenue. Fire companies aim for 35–40%.'],['Capacity','How many contracts your techs can service. Over capacity, you miss inspections and lose clients.'],
 ['Receivables','Invoices customers haven\'t paid yet. Collect them or some turn into bad debt.'],['Cash runway','How many months your cash lasts at the current burn rate.'],
 ['Line of credit','A pre-approved bank loan you draw on when cash runs short. Interest only on what you use.'],['Covenant','A bank rule, like keeping debt under 70% of net worth. Break it and the bank freezes your credit.'],
 ['Credit score','Sets your loan rates. Paying on time and keeping debt low raises it.'],['Valuation','What a business is worth: roughly profit × an industry multiple.'],
 ['Dividend','A share of profit paid to shareholders.'],['Bond','A loan you make to a government or company in return for interest.'],['RRSP','Retirement account: contributions cut taxes now, withdrawals are taxed.'],
 ['TFSA','Tax-free savings account: no tax on growth or withdrawals.'],['CPP & EI','Payroll deductions the employer must remit to CRA for every employee.'],['Holding company','A company that owns your businesses and investments, mainly for tax planning.'],
 ['RFQ','Request for quote: a client asks several companies to bid on a job.'],['Churn','Customers who leave each year.'],['IPO','Selling part of a company to the public on the stock market.']];
function glossaryScreen(){el(`${topbar(t('Glossary'))}<div class="card" style="text-align:left">${GLOSSARY.map(([k,v])=>`<div class="row" style="display:block"><b>${t(k)}</b><br><span class="small">${t(v)}</span></div>`).join('')}</div>
  <div class="card" style="text-align:left"><h3>${t('Reading your books')}</h3><p class="small">${t('Each period lists money in (positive) and out (negative). Big negative lines are your biggest costs: payroll, fleet, rent, interest. If the total is negative most periods, your cash runway is shrinking.')}</p></div>
  <button class="btn primary" onclick="_gloss=false;render()">${t('Back')}</button>`)}
let _gloss=false;
function awardsCard(){const a=seasonAwards();return a.length?`<div class="card" style="text-align:left"><h3>🏅 ${t('Season awards')}</h3>${a.map(([k,w])=>advRow(k,`<b>${esc(w.who)}</b>`,w.v)).join('')}</div>`:''}
