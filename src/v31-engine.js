/* ===================== KEY ACCOUNTS, NEWS CARDS (engine) ===================== */
const FP_ACCOUNTS=[['Prairie Grocers Co-op',14],['Bow Valley Pizza (franchise group)',9],['Chinook Property Management',18],['Foothills School Division',12],['Stampede City Hotels',7],
  ['Northgate Medical Clinics',6],['Elbow River Condos',10],['Deerfoot Logistics Park',8],['Big Sky Restaurant Group',11],['Peace Country Seniors Living',9],['Calgary Auto Mall',5],['Redstone Self-Storage',6]];
function fpAcctInit(f){f.accts=f.accts||[];f.lostAccts=f.lostAccts||[]}
function fpAcctChurn(p,b){const f=b.fp;fpAcctInit(f);if(!f.accts.length)return;const risk=f.contracts>fpCapacity(b)?.35:f.rep<45?.2:.04;
  if(Math.random()<risk*TS()){const a=f.accts.splice(Math.floor(Math.random()*f.accts.length),1)[0];f.contracts=Math.max(0,f.contracts-a.c);f.lost+=a.c;f.lostAccts.push(a);
    advNews(p,tf('Key account lost: {0} ({1} sites) left {2}.',a.n,a.c,bizName(b)))}}
function fpAcctWin(p,b){const f=b.fp;fpAcctInit(f);const used=new Set(P().flatMap(q=>q.bizzes.filter(x=>x.fp).flatMap(x=>(x.fp.accts||[]).concat(x.fp.lostAccts||[]).map(a=>a.n))));
  const free=FP_ACCOUNTS.filter(a=>!used.has(a[0]));if(!free.length||Math.random()>.3)return;const [n,c]=free[Math.floor(Math.random()*free.length)];f.accts.push({n,c});f.contracts+=c;f.won+=c;
  advNews(p,tf('Key account signed: {0} moved {1} sites to {2}!',n,c,bizName(b)))}
function fpMargin(b){const f=b.fp;if(!f||!b.yr||!b.yr.rev)return null;return (b.yr.rev-b.yr.exp)/b.yr.rev}
ACT.fpWinBack=function(pid,bi,i){const p=turnOf(pid);const b=p&&p.bizzes[bi];if(!advOn()||!b||!b.fp||p.cash<8*K)return;fpAcctInit(b.fp);const a=b.fp.lostAccts[i];if(!a)return;p.cash-=8*K;p.actions--;
  if(Math.random()<.25+b.fp.rep/200){b.fp.lostAccts.splice(i,1);b.fp.accts.push(a);b.fp.contracts+=a.c;b.fp.won+=a.c;advNews(p,tf('Won back {0} ({1} sites)!',a.n,a.c))}else advNews(p,tf('{0} said no for now. Try again later.',a.n))};
const NEWS_CARDS=[
  {name:'📰 Bank of Canada raises rates to 2¾%',lines:['Real headline, Dec 2026','Interest rates +1%','Stocks −3%','Property −3%'],fx:{loan:1,stock:-3,prop:-3},news:1},
  {name:'📰 Alberta expects $18B budget turnaround',lines:['Real headline, Nov 2026 — oil royalties','Energy revenue +15%','All revenue +3%','Property +3%'],fx:{rev:{energy:1.15,all:1.03},prop:3},news:1},
  {name:'📰 Oil glut keeps crude near US$58',lines:['Real headline, Dec 2026 — Deloitte forecast','Energy revenue −12%','Stocks −2%'],fx:{rev:{energy:.88},stock:-2},news:1},
  {name:'📰 Alberta set to lead provinces in growth',lines:['Real headline, Nov 2026','All revenue +6%','Property +4%','Stocks +4%'],fx:{rev:{all:1.06},prop:4,stock:4},news:1},
  {name:'📰 Business optimism, but investment lags',lines:['Real headline, Nov 2026','Consulting revenue +10%','Construction revenue −5%'],fx:{rev:{consult:1.1,build:.95}},news:1},
];
