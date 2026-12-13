/* ===================== CHARTS, OFFERS, REPORT, TICKER (screens) ===================== */
let _charts=false,_offers=false;
const CH_COL=['#F26A1B','#4FC3F7','#AED581','#FFD54F','#BA68C8','#E57373','#4DB6AC','#F06292','#90A4AE','#FFB74D'];
function svgLine(series,names,w=380,h=180){const all=series.flat();if(!all.length)return `<p class="small muted">${t('No data yet — check back after the first year closes.')}</p>`;
  const mx=Math.max(1,...all),mn=Math.min(0,...all),n=Math.max(2,series[0].length);const X=i=>20+i*(w-30)/(n-1),Y=v=>h-18-(v-mn)/(mx-mn||1)*(h-30);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;background:#1b1b1b;border-radius:8px"><text x="4" y="12" fill="#999" font-size="10">${fmt(mx)}</text>${series.map((s,k)=>`<polyline fill="none" stroke="${CH_COL[k%10]}" stroke-width="2" points="${s.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>`).join('')}</svg>
   <div class="small">${names.map((nm,k)=>`<span style="color:${CH_COL[k%10]}">● ${esc(nm)}</span>`).join(' &nbsp;')}</div>`}
function svgBars(items){const mx=Math.max(1,...items.map(x=>Math.abs(x[1])));return items.map(([l,v])=>`<div class="row small"><span class="l">${esc(l)}</span><span class="v" style="width:55%"><span style="display:inline-block;height:10px;width:${Math.round(Math.abs(v)/mx*70)}%;background:${v<0?'var(--brick)':'var(--gold)'};border-radius:3px;vertical-align:middle"></span> ${fmt(v)}</span></div>`).join('')}
function chartsScreen(){const me=P()[NET.mode==='net'?NET.pid:actor().id];const h=S.nwHistory||[];
  const series=P().map((p,i)=>h.map(r=>r.vals[i]||0));
  const shares=me.bizzes.filter(b=>b.ops).map(b=>{const r=advRivals(b);return [bizName(b),Math.round(advShare(b)*100/(r.length+1))]});
  el(`${topbar(t('Charts'))}<div class="card" style="text-align:left"><h3>${t('Net worth over time')}</h3>${svgLine(series,P().map(p=>p.name))}</div>
   <div class="card" style="text-align:left"><h3>${t('Your businesses — last period')}</h3>${me.bizzes.length?svgBars(me.bizzes.map(b=>[bizName(b)+' '+t('revenue'),b.yr?b.yr.rev:0]).concat(me.bizzes.map(b=>[bizName(b)+' '+t('profit'),b.yr?b.yr.rev-b.yr.exp:0]))):`<p class="small muted">${t('No businesses yet.')}</p>`}</div>
   ${S.adv&&shares.length?`<div class="card" style="text-align:left"><h3>${t('Your market share')}</h3>${shares.map(([n,v])=>advRow(esc(n),advBar(v))).join('')}</div>`:''}
   <button class="btn primary" onclick="_charts=false;render()">${t('Back')}</button>`)}
function offersScreen(){const me=P()[NET.mode==='net'?NET.pid:actor().id];const offs=S.offers||[];const others=P().filter(o=>o!==me);
  const lbl=o=>o.kind==='sell'?tf('{0} offers to SELL you {1} for {2}',esc(P()[o.from].name),esc(o.bname),fmt(o.price)):o.kind==='buy'?tf('{0} offers to BUY your {1} for {2}',esc(P()[o.from].name),esc(o.bname),fmt(o.price)):tf('{0} offers {2} for {3}% of your {1}',esc(P()[o.from].name),esc(o.bname),fmt(o.price),Math.round(o.pct*100));
  const tgt=window._nTo!=null?P()[window._nTo]:others[0];const kind=window._nKind||'buy';const src=kind==='sell'?me:tgt;
  el(`${topbar(t('Negotiation table'))}
   <div class="card" style="text-align:left"><h3>${t('Offers to you')}</h3>${offs.filter(o=>o.to===me.id).map(o=>`<div class="row"><span class="l">${lbl(o)}</span><span class="v"><button class="pill o" onclick="dispatch('nAnswer',${o.id},true)">${t('Accept')}</button> <button class="pill o" onclick="dispatch('nAnswer',${o.id},false)">${t('Decline')}</button></span></div>`).join('')||`<p class="small muted">${t('None right now.')}</p>`}
    ${offs.filter(o=>o.from===me.id).map(o=>`<div class="row small"><span class="l">${tf('Your offer to {0}: {1} — {2}',esc(P()[o.to].name),esc(o.bname),fmt(o.price))}</span><span class="v"><button class="pill o" onclick="dispatch('nAnswer',${o.id},false)">${t('Withdraw')}</button></span></div>`).join('')}</div>
   ${tgt?`<div class="card" style="text-align:left"><h3>${t('Make an offer')}</h3><p class="small muted">${t('Offers can be made any time and stay open until answered. Cash changes hands only when accepted.')}</p>
    ${advRow(t('To'),advSel('nto',tgt.id,others.map(o=>[o.id,o.name]),"window._nTo=+this.value;render()"))}
    ${advRow(t('Deal'),advSel('nk',kind,[['buy',t('Buy their business')],['sell',t('Sell them my business')],['stake',t('Buy a stake in their business')]],"window._nKind=this.value;render()"))}
    ${src&&src.bizzes.length?`${advRow(t('Business'),advSel('nb',0,src.bizzes.map((b,i)=>[i,bizName(b)+' ('+t('value')+' '+fmt(bizValue(b))+')']),''))}
     ${kind==='stake'?advRow(t('Stake %'),'<input id="np" type="number" min="1" max="49" value="20" style="width:80px;margin:0">'):''}
     ${advRow(t('Price'),'<input id="npr" type="number" min="1000" step="10000" value="'+Math.round(bizValue(src.bizzes[0])*(kind==='stake'?.2:1))+'" style="width:120px;margin:0">')}
     <button class="btn primary" onclick="dispatch('nOffer',+document.getElementById('nto').value,'${kind}',+document.getElementById('nb').value,+(document.getElementById('np')||{value:100}).value,+document.getElementById('npr').value)">${t('Send offer')}</button>`:`<p class="small muted">${t('No businesses available for this deal.')}</p>`}</div>`:''}
   <button class="btn quiet" onclick="_offers=false;render()">${t('Back')}</button>`)}
function printReport(){const p=P()[NET.mode==='net'?NET.pid:actor().id];const w=window.open('','_blank');if(!w)return;const L=(p.lines||[]);const pos=L.filter(x=>x[1]>0),neg=L.filter(x=>x[1]<0);
  const parts=typeof nwParts==='function'?nwParts(p):[];
  w.document.write(`<html><head><title>EMPIRE report — ${esc(p.name)}</title><style>body{font-family:Arial;margin:30px;color:#111}h1{color:#F26A1B}td{padding:3px 10px;border-bottom:1px solid #eee}td.v{text-align:right}</style></head><body>
   <h1>EMPIRE — ${esc(p.name)}</h1><p>${t(periodLabel())} ${S.year} ${t('of')} ${S.rounds} · ${t('Net worth')} <b>${fmt(netWorth(p))}</b> · ${t('Cash')} ${fmt(p.cash)}</p>
   <h2>${t('Income and expenses this period')}</h2><table>${pos.concat(neg).map(([l,v])=>`<tr><td>${esc(tline?tline(l):l)}</td><td class="v">${fmt(v)}</td></tr>`).join('')}<tr><td><b>${t('Net')}</b></td><td class="v"><b>${fmt(L.reduce((s,x)=>s+x[1],0))}</b></td></tr></table>
   <h2>${t('What you own and owe')}</h2><table>${(parts||[]).map(x=>`<tr><td>${esc(x[0]||x.label||'')}</td><td class="v">${fmt(x[1]!=null?x[1]:x.v||0)}</td></tr>`).join('')}</table>
   <h2>${t("Coach's notes")}</h2><ul>${coachTips(p).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <script>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close()}
function tickerHTML(){const l=(S.log||[]).slice(0,4);return l.length?`<div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:-6px 0 8px;border-left:3px solid var(--gold);padding-left:6px">📰 ${l.map(x=>esc(x.replace(/^Y\d+: /,''))).join(' · ')}</div>`:''}
