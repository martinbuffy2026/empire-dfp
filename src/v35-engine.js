/* ===================== v35: industries, branches, awards, guide, offer expiry (engine) ===================== */
/* Restaurant & construction operations: capacity-based like the fire company. */
function indInit(b){if(b.type==='food'&&!b.rest)b.rest={cooks:2,cheque:28,seats:40,foodCost:.31};if(b.type==='build'&&!b.cons)b.cons={crews:1,backlog:2,done:0,margin:.18,bids:0}}
function indIncome(p,b,ts,L){indInit(b);const o=b.ops;
  if(b.rest){const r=b.rest;const cap=r.cooks*45*365*ts;const demand=r.seats*2.2*365*ts*(.6+o.sat/120)*ADV_PRICE[o.price].pull*deepRevMult(p,b);const covers=Math.round(Math.min(cap,demand));
    const rev=Math.round(covers*r.cheque*ADV_PRICE[o.price].m);const food=Math.round(rev*r.foodCost*(1+(o.quality-3)*.06));p.cash+=rev-food;b.yr.rev+=rev;b.yr.exp+=food;
    L.push([`${bizName(b)} dining (${covers.toLocaleString()} covers)`,rev]);L.push([`${bizName(b)} food costs`,-food]);
    if(demand>cap*1.1){o.sat=Math.max(0,o.sat-4);advNews(p,tf('{0} turned guests away — the kitchen is short-staffed.',bizName(b)))}}
  if(b.cons){const c=b.cons;const can=Math.min(c.backlog,Math.max(0,Math.round(c.crews*2*ts*10)/10));const rev=Math.round(can*180*K*(1+(b.level-1)*.4));const cost=Math.round(rev*(1-c.margin*(1+(o.quality-3)*.1)));
    if(rev){p.cash+=rev-cost;b.yr.rev+=rev;b.yr.exp+=cost;c.backlog=Math.max(0,c.backlog-can);c.done+=can;L.push([`${bizName(b)} projects completed (${can})`,rev]);L.push([`${bizName(b)} materials & subtrades`,-cost])}
    const crew=Math.round(c.crews*240*K*ts);p.cash-=crew;b.yr.exp+=crew;L.push([`${bizName(b)} crew wages (${c.crews})`,-crew]);
    if(!c.backlog)advNews(p,tf('{0} has no projects in the backlog. Bid on work to keep crews busy.',bizName(b)))}}
ACT.indCook=function(pid,bi,d){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||b.type!=='food')return;indInit(b);if(d>0){if(p.cash<4*K)return;p.cash-=4*K;b.rest.cooks++;p.actions--}else if(b.rest.cooks>1)b.rest.cooks--};
ACT.indSeats=function(pid,bi){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.rest||p.cash<60*K)return;p.cash-=60*K;p.actions--;b.rest.seats+=20;advNews(p,tf('{0} added 20 seats.',bizName(b)))};
ACT.indCheque=function(pid,bi,v){const p=myTurnP(pid);const b=p&&p.bizzes[bi];v=Math.round(+v);if(!b||!b.rest||!(v>=12&&v<=120))return;b.rest.cheque=v;b.ops.sat=Math.max(0,Math.min(100,b.ops.sat-(v>40?2:0)))};
ACT.indBid=function(pid,bi,mg){const p=turnOf(pid);const b=p&&p.bizzes[bi];mg=+mg;if(!advOn()||!b||b.type!=='build'||!(mg>=.05&&mg<=.4)||p.cash<5*K)return;indInit(b);p.cash-=5*K;p.actions--;
  const n=3;let w=0;for(let i=0;i<n;i++)if(Math.random()<Math.max(.05,.75-mg*2+(b.ops.sat-50)/200))w++;b.cons.backlog+=w;b.cons.margin=(b.cons.margin*b.cons.backlog+mg*w)/Math.max(1,b.cons.backlog+w)||mg;
  advNews(p,tf('Bid on 3 projects at {0}% margin and won {1}.',Math.round(mg*100),w))};
ACT.indCrew=function(pid,bi,d){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.cons)return;if(d>0){if(p.cash<10*K)return;p.cash-=10*K;b.cons.crews++;p.actions--}else if(b.cons.crews>1)b.cons.crews--};
/* Fire company branches */
const FP_BRANCH_COST=150*K,FP_BRANCH_MGR=95*K;
ACT.fpBranch=function(pid,bi,city){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp||p.cash<FP_BRANCH_COST||!D_CITIES[city])return;const f=b.fp;f.branches=f.branches||[];if(f.branches.includes(city))return;
  p.cash-=FP_BRANCH_COST;p.actions--;f.branches.push(city);f.capBonus=(f.capBonus||0)+.2;advNews(p,tf('Opened a {0} branch of {1} with its own branch manager.',t(D_CITIES[city].name),bizName(b)))};
/* Offer expiry */
function v35StartYear(){const life=Math.max(2,yearsToRounds(.5));S.offers=(S.offers||[]).filter(o=>S.year-o.year<=life);S.allyOffers=(S.allyOffers||[]).filter(o=>o.year==null||S.year-o.year<=life);
  P().forEach(p=>{(p.bizzes||[]).forEach(b=>{if(b.fp&&b.fp.branches&&b.fp.branches.length){const c=Math.round(b.fp.branches.length*FP_BRANCH_MGR*TS());p.cash-=c;b.yr.exp+=c;(p.lines||[]).push([bizName(b)+' branch managers',-c])}})})}
/* Guided first game */
function guideStep(p){if(!p.licenses)return t('Step 1: buy a licence (your turn screen → Get licensed).');if(!p.equipment)return t('Step 2: buy equipment.');
  const b=p.bizzes.find(x=>x.fp);if(!b)return t('Step 3: launch the Fire Protection Co.');const f=b.fp;const cap=fpCapacity(b);
  if(f.contracts>cap*.9)return tf('You are at {0}% of capacity. Hire a technician (Advanced → Operations or Admin → Hiring market).',Math.round(f.contracts/cap*100));
  if(f.vans<f.techs)return t('Each technician needs a van. Lease one in Advanced → Operations.');
  if(f.contracts<cap*.7)return t('Your techs have spare time. Run a sales push (Advanced → Operations) to win contracts.');
  if(f.ar>30*K)return t('Unpaid invoices are piling up. Run a collections push.');return t('Looking good. End your turn and watch the books at year-end.')}
/* Season awards */
function seasonAwards(){const ps=P();const best=(f,fmtV)=>{let w=null,v=-Infinity;ps.forEach(p=>{const x=f(p);if(x>v){v=x;w=p}});return w&&v>-Infinity&&v>0?{who:w.name,v:fmtV(v)}:null};
  return [[t('Richest'),best(p=>netWorth(p),fmt)],[t('Biggest fire company'),best(p=>Math.max(0,...p.bizzes.map(b=>b.fp?b.fp.contracts:0)),v=>v+' '+t('contracts'))],
    [t('Quiz champion'),best(p=>p.quizOK||0,v=>v+' '+t('right'))],[t('Most generous'),best(p=>p.given||0,fmt)],[t('Season pass leader'),best(p=>p.xp||0,v=>v+' XP')],
    [t('Nemesis slayer'),best(p=>p.nemWins||0,v=>v+' '+t('seasons'))],[t('Comeback kid'),best(p=>p.underdog?netWorth(p):0,fmt)]].filter(x=>x[1])}
