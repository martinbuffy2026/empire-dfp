/* ===================== VISUALS: scenes, city map, avatars, icons, effects ===================== */
const VIS_ICON={fire:'🔥',food:'🍽️',build:'🏗️',tech:'💻',retail:'🛍️',hotel:'🏨',realty:'🏘️',bank:'🏦',health:'🩺',media:'📺',energy:'⚡',law:'⚖️',consult:'📊',logistics:'🚚',farm:'🌾',auto:'🚗',insure:'🛡️'};
function visColor(p){return (p&&p.color)||CH_COL[(p?p.id:0)%10]}
function avatar(p,size=26){const c=visColor(p);const ini=(p.logo||String(p.name||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2)).toUpperCase();
  return `<span title="${esc(p.name)}" style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${c};color:#111;font-weight:700;font-size:${Math.round(size*.42)}px;border:2px solid #111;vertical-align:middle">${esc(ini)}</span>`}
function svgVan(x,y,c){return `<g transform="translate(${x},${y})"><rect x="0" y="6" width="34" height="16" rx="3" fill="#f4f4f4"/><rect x="24" y="0" width="14" height="22" rx="3" fill="#f4f4f4"/><rect x="27" y="3" width="9" height="7" rx="1" fill="#8fb8d8"/><rect x="0" y="13" width="38" height="3" fill="#111"/><rect x="0" y="16" width="38" height="2" fill="${c}"/><circle cx="8" cy="23" r="4" fill="#222"/><circle cx="30" cy="23" r="4" fill="#222"/></g>`}
function svgTower(x,base,floors,w,c){let s='';for(let i=0;i<floors;i++){const y=base-(i+1)*14;s+=`<rect x="${x}" y="${y}" width="${w}" height="14" fill="${i%2?'#3a3a3a':'#444'}" stroke="#222"/>`;for(let j=0;j<Math.floor(w/10);j++)s+=`<rect x="${x+3+j*10}" y="${y+4}" width="5" height="6" fill="${Math.random()<.7?'#ffd27a':'#555'}"/>`}
  return s+`<rect x="${x-2}" y="${base-floors*14-4}" width="${w+4}" height="4" fill="${c}"/>`}
function bizScene(b,p){const c=visColor(p);const lv=b.level||1;const W=320,H=110,G=92;let art='';
  const sky=`<defs><linearGradient id="sk${b.type}${p.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2b3a"/><stop offset="1" stop-color="#40506a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk${b.type}${p.id})"/><rect y="${G}" width="${W}" height="${H-G}" fill="#2b2b2b"/><rect y="${G+8}" width="${W}" height="2" fill="#555" stroke-dasharray="8 6"/>`;
  if(b.type==='fire'){const f=b.fp||{vans:1,techs:1};const vans=Math.min(6,f.vans||1);
    art+=`<rect x="14" y="${G-48}" width="120" height="48" fill="#3b3b3b"/><rect x="14" y="${G-56}" width="120" height="10" fill="${c}"/><text x="74" y="${G-48}" text-anchor="middle" font-size="8" font-weight="700" fill="#111">FIRE PROTECTION</text>`;
    for(let i=0;i<Math.min(3,1+Math.floor(lv/2));i++)art+=`<rect x="${22+i*36}" y="${G-34}" width="30" height="34" fill="#222" stroke="#555"/><line x1="${22+i*36}" y1="${G-24}" x2="${52+i*36}" y2="${G-24}" stroke="#555"/>`;
    for(let i=0;i<vans;i++)art+=svgVan(148+(i%3)*56,G-26-Math.floor(i/3)*0,c);
    if((f.branches||[]).length)art+=`<text x="${W-6}" y="12" text-anchor="end" font-size="9" fill="#fff">+${f.branches.length} branch${f.branches.length>1?'es':''}</text>`;}
  else if(b.type==='food'){const r=b.rest||{seats:15};const tables=Math.min(6,Math.ceil((r.seats||15)/10));
    art+=`<rect x="20" y="${G-54}" width="150" height="54" fill="#4a3a2a"/>`;for(let i=0;i<8;i++)art+=`<path d="M${20+i*19} ${G-54} l19 0 l-3 12 l-13 0z" fill="${i%2?c:'#f4f4f4'}"/>`;
    art+=`<rect x="40" y="${G-36}" width="60" height="26" fill="#ffd27a" opacity=".85"/><rect x="118" y="${G-36}" width="22" height="36" fill="#222"/><text x="95" y="${G-58}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${esc(bizName(b)).slice(0,22)}</text>`;
    for(let i=0;i<tables;i++)art+=`<g transform="translate(${190+i*21},${G-14})"><rect x="0" y="0" width="14" height="3" fill="#ddd"/><rect x="6" y="3" width="2" height="10" fill="#999"/><circle cx="7" cy="-6" r="4" fill="${c}" opacity=".9"/></g>`;}
  else if(b.type==='build'){const cs=b.cons||{crews:1,backlog:0,done:0};const fl=Math.min(5,1+Math.floor((cs.done||0)/2)+lv-1);
    art+=svgTower(150,G,fl,60,c)+`<line x1="110" y1="${G}" x2="110" y2="8" stroke="${c}" stroke-width="4"/><line x1="90" y1="12" x2="250" y2="12" stroke="${c}" stroke-width="3"/><line x1="230" y1="12" x2="230" y2="${G-fl*14-10}" stroke="#ccc"/><rect x="224" y="${G-fl*14-12}" width="12" height="6" fill="#888"/>`;
    for(let i=0;i<Math.min(4,cs.crews||1);i++)art+=`<g transform="translate(${30+i*16},${G-16})"><circle cx="4" cy="2" r="4" fill="#ffd24a"/><rect x="0" y="6" width="8" height="10" fill="${c}"/></g>`;
    art+=`<text x="${W-6}" y="12" text-anchor="end" font-size="9" fill="#fff">${tf('{0} in backlog',cs.backlog||0)}</text>`;}
  else{art+=svgTower(110,G,Math.min(6,1+lv),70,c)+`<text x="40" y="${G-20}" font-size="30">${VIS_ICON[b.type]||'🏢'}</text>`;if(lv>=3)art+=svgTower(200,G,Math.min(5,lv-1),50,c)}
  const stars='★'.repeat(Math.min(5,lv));
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;border-radius:10px;margin:-4px 0 8px;display:block" role="img" aria-label="${esc(bizName(b))}">${sky}${art}<text x="6" y="14" font-size="11" fill="${c}">${stars}</text></svg>`}
function capRing(pct,label){const r=22,C=2*Math.PI*r,v=Math.max(0,Math.min(1,pct/100));const col=pct>100?'var(--brick)':pct>90?'#ffd24a':'var(--gold)';
  return `<svg viewBox="0 0 60 60" width="60" height="60" style="vertical-align:middle"><circle cx="30" cy="30" r="${r}" fill="none" stroke="#333" stroke-width="7"/><circle cx="30" cy="30" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-dasharray="${C*v} ${C}" transform="rotate(-90 30 30)" stroke-linecap="round"/><text x="30" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${Math.round(pct)}%</text></svg><span class="small"> ${label||''}</span>`}
/* City map: every player's businesses as buildings in their colours */
let _city=false;
function cityScreen(){const ps=P();const W=360,rowH=78;const H=30+ps.length*rowH;let g='';
  ps.forEach((p,i)=>{const y=30+i*rowH,base=y+rowH-14;const c=visColor(p);g+=`<rect x="0" y="${y}" width="${W}" height="${rowH}" fill="${i%2?'#1b1b1b':'#202020'}"/><text x="8" y="${y+16}" font-size="11" fill="${c}" font-weight="700">${esc(p.name)}${p.bot?' 🤖':''}</text><text x="${W-8}" y="${y+16}" text-anchor="end" font-size="10" fill="#aaa">${fmt(netWorth(p))}</text>`;
    let x=10;p.bizzes.forEach(b=>{const fl=Math.min(4,b.level||1);g+=svgTower(x,base,fl,30,c)+`<text x="${x+15}" y="${base-fl*14-8}" text-anchor="middle" font-size="12">${VIS_ICON[b.type]||'🏢'}</text>`;x+=40;
      ((b.fp&&b.fp.branches)||[]).forEach(()=>{g+=svgTower(x,base,1,18,c);x+=24})});
    (p.props||[]).slice(0,4).forEach(()=>{g+=`<path d="M${x} ${base} l0 -14 l9 -8 l9 8 l0 14z" fill="#666" stroke="${c}"/>`;x+=24});
    if(!p.bizzes.length&&!(p.props||[]).length)g+=`<text x="12" y="${base-6}" font-size="10" fill="#777">${t('Empty lot — no businesses yet')}</text>`;
    g+=`<rect x="0" y="${base}" width="${W}" height="3" fill="#444"/>`});
  el(`${topbar('🗺️ '+t('City'))}<svg viewBox="0 0 ${W} ${H}" style="width:100%;border-radius:10px"><text x="8" y="20" font-size="12" fill="#fff" font-weight="700">${t('Business district')} — ${t(periodLabel())} ${S.year}</text>${g}</svg>
   <p class="small muted">${t('Each building is a business: taller means a higher level. Small towers are branches; small houses are properties.')}</p>
   <button class="btn primary" onclick="_city=false;render()">${t('Back')}</button>`)}
/* Standings race bars */
function raceBars(){const ps=P().map(p=>({p,v:netWorth(p)})).sort((a,b)=>b.v-a.v);const mx=Math.max(1,...ps.map(x=>Math.abs(x.v)));
  return `<div class="card" style="text-align:left"><h3>🏁 ${t('Standings race')}</h3>${ps.map((x,i)=>`<div style="display:flex;align-items:center;gap:6px;margin:5px 0">${avatar(x.p,22)}<div style="flex:1;background:#2a2a2a;border-radius:6px;height:18px;overflow:hidden"><div class="racebar" style="height:18px;width:0;background:${visColor(x.p)};border-radius:6px;transition:width 1.2s ease" data-w="${Math.max(2,Math.abs(x.v)/mx*100)}"></div></div><span class="small" style="min-width:64px;text-align:right">${fmt(x.v)}</span></div>`).join('')}</div>`}
function animateRace(){setTimeout(()=>document.querySelectorAll('.racebar').forEach(e=>e.style.width=e.dataset.w+'%'),30)}
/* Effects */
function confetti(){const cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9998';cv.width=innerWidth;cv.height=innerHeight;document.body.appendChild(cv);const x=cv.getContext('2d');
  const cols=['#F26A1B','#FF8A3D','#ffd24a','#fff','#4FC3F7'];const ps=Array.from({length:120},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.5,vx:(Math.random()-.5)*3,vy:2+Math.random()*3,r:Math.random()*6,c:cols[Math.floor(Math.random()*5)],a:Math.random()*6}));
  let n=0;(function f(){x.clearRect(0,0,cv.width,cv.height);ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.a+=.1;x.fillStyle=p.c;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillRect(-p.r/2,-p.r/2,p.r,p.r*1.6);x.restore()});if(n++<160)requestAnimationFrame(f);else cv.remove()})()}
function floatMoney(d){const e=document.createElement('div');e.textContent=(d>0?'+':'')+fmt(d);e.style.cssText=`position:fixed;left:50%;top:38%;transform:translate(-50%,0);font-size:34px;font-weight:800;color:${d>0?'#7CFC9A':'#ff6b6b'};text-shadow:0 2px 8px #000;z-index:9999;pointer-events:none;transition:all 1.6s ease`;document.body.appendChild(e);
  requestAnimationFrame(()=>{e.style.top='22%';e.style.opacity='0'});setTimeout(()=>e.remove(),1700)}
const VIS_OPT_ICONS=[[/sales push/i,'📣'],[/technician|candidate/i,'👷'],[/van/i,'🚐'],[/certif/i,'📜'],[/collection/i,'💰'],[/training/i,'🎓'],[/ceo/i,'👔'],[/franchise/i,'🏪'],[/ipo|public/i,'📈'],[/r&d/i,'🔬'],[/bond/i,'📃'],[/loan|mortgage|credit|refinanc/i,'🏦'],[/vacation/i,'🏖️'],[/donat|charity/i,'❤️'],[/insur/i,'🛡️'],[/hire|crew|cook/i,'🧑‍🔧'],[/branch|expand|cities|seats/i,'📍'],[/licen/i,'🪪'],[/equipment/i,'🧰'],[/customer|campaign/i,'📢'],[/price war/i,'⚔️'],[/lawsuit|sue/i,'⚖️'],[/develop|fourplex|condo|units/i,'🏗️'],[/upgrade|level/i,'⬆️'],[/win back/i,'🤝'],[/holding/i,'🏛️']];
