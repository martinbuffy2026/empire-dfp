/* ===================== ADVANCED MODE (screens) ===================== */
let _adv=false,_advTab='ops';
function advSel(id,cur,opts,fn){return `<select id="${id}" onchange="${fn}" style="margin:0;padding:6px;min-height:0">${opts.map(([v,l])=>`<option value="${v}" ${String(v)===String(cur)?'selected':''}>${l}</option>`).join('')}</select>`}
function advBar(v,good){const c=v>=60?'var(--gold)':v>=40?'#bbb':'var(--brick)';return `<span style="display:inline-block;width:70px;height:8px;background:#333;border-radius:4px;vertical-align:middle;margin-right:6px"><span style="display:block;width:${Math.max(3,Math.min(100,v))}%;height:8px;background:${c};border-radius:4px"></span></span>${Math.round(v)}`}
function advRow(l,v,sub){return `<div class="row"><span class="l">${l}${sub?`<small>${sub}</small>`:''}</span><span class="v">${v}</span></div>`}
function advOpsCard(p,b,bi){advBizInit(b);const o=b.ops;const r=advRivals(b);
  const fpBlock=b.fp?(()=>{const f=b.fp;const cap=fpCapacity(b);return `<div style="border-top:1px solid #444;margin-top:8px;padding-top:8px"><b>${t("Fire protection operations")}</b>
    ${advRow(t('Service contracts'),f.contracts,tf('capacity {0} with {1} tech(s), {2} van(s) · won {3}, lost {4} so far',cap,f.techs,f.vans,f.won,f.lost))}
    ${f.contracts>cap?`<div class="status" style="border-left:4px solid var(--brick)">${t("Over capacity — hire techs or you will miss inspections and lose contracts.")}</div>`:''}
    ${advRow(t('Average contract value'),fmt(fpContractValue(b))+'/'+t('yr'))}
    ${advRow(t('Reputation'),advBar(f.rep))}
    ${advRow(t('Receivables (unpaid invoices)'),fmt(f.ar),f.collect?t('collections push booked'):t('5% goes bad each year unless you run collections'))}
    ${advRow(t('Contract pricing'),advSel('fpr'+bi,f.rate,[['budget',t('Budget — wins more quotes')],['standard',t('Standard')],['premium',t('Premium — higher value, fewer wins')]],`dispatch('advOps',${bi},'fprate',this.value)`))}
    ${advRow(t('Divisions'),Object.keys(FP_DIV).filter(k=>f.div[k]).map(k=>t(FP_DIV[k].name)).join(', '))}
    <div class="grid2">
      ${opt(t('Sales push'),t('Send quotes to win contracts'),'$6k',`dispatch('fpSales',${bi})`,!p.actions||p.cash<6*K)}
      ${opt(t('Hire a technician'),tf('{0}/yr wage',fmt(FP_TECH_WAGE)),'$8k',`dispatch('fpHire',${bi})`,!p.actions||p.cash<8*K)}
      ${opt(t('Lease a van'),tf('{0}/yr',fmt(FP_VAN_LEASE)),'',`dispatch('fpVan',${bi},false)`,false)}
      ${opt(t('Buy a van'),t('No lease cost'),fmt(FP_VAN_BUY),`dispatch('fpVan',${bi},true)`,p.cash<FP_VAN_BUY)}
      ${opt(t('Collections push'),t('Collect all overdue invoices'),'$3k',`dispatch('fpCollect',${bi})`,!!f.collect||p.cash<3*K)}
      ${f.techs>1?opt(t('Lay off a technician'),t('Morale −10'),'',`dispatch('fpLay',${bi})`,false):''}
    </div>
    ${Object.keys(FP_DIV).filter(k=>!f.div[k]).map(k=>opt(tf('Get certified: {0}',t(FP_DIV[k].name)),tf('+{0} per contract · needs {1} tech(s)',fmt(FP_DIV[k].val),FP_DIV[k].techs),fmt(FP_DIV[k].cost),`dispatch('fpDiv',${bi},'${k}')`,!p.actions||p.cash<FP_DIV[k].cost||f.techs<FP_DIV[k].techs)).join('')}</div>`})():'';
  return `<div class="card" style="text-align:left"><h3>${esc(bizName(b))} <span class="small muted">${t(LVL(b.level,b.type).name)}</span></h3>
    ${advRow(t('Customer satisfaction'),advBar(o.sat),t('Drives revenue (±20%) and market share'))}
    ${advRow(t('Staff morale'),advBar(o.morale),t('Below 35, staff start quitting'))}
    ${advRow(t('Market share'),r.length?Math.round(advShare(b)*100)+'%':t('no rivals'),r.length?tf('{0} competitor(s) in this industry',r.length):'')}
    ${o.bonus?advRow(t('Extra locations'),'+'+Math.round(o.bonus*100)+'% '+t('revenue')):''}
    ${o.hit?advRow(t('This year'),'−'+Math.round(o.hit*100)+'% '+t('revenue'),t('strike or price war')):''}
    ${advRow(t('Pricing'),advSel('pr'+bi,o.price,[['budget',t('Budget (−12%, +satisfaction)')],['standard',t('Standard')],['premium',t('Premium (+15%, −satisfaction)')]],`dispatch('advOps',${bi},'price',this.value)`))}
    ${advRow(t('Quality'),advSel('q'+bi,o.quality,[[1,t('1 — cheapest')],[2,'2'],[3,t('3 — normal')],[4,'4'],[5,t('5 — best')]],`dispatch('advOps',${bi},'quality',this.value)`),t('Each step costs or saves 4% of revenue'))}
    ${advRow(t('Wages'),advSel('w'+bi,o.wages,[['low',t('Below market (−15%)')],['market',t('Market')],['high',t('Above market (+20%)')]],`dispatch('advOps',${bi},'wages',this.value)`))}
    ${opt(t('Staff training program'),t('Morale +15 this year'),fmt(5*K*Math.max(1,b.employees.length+(b.fp?b.fp.techs:0))),`dispatch('advTrain',${bi})`,!p.actions||!!o.trained)}
    ${r.length?opt(t('Start a price war'),t('Rivals −15% revenue, you −5%'),'',`dispatch('advPriceWar',${bi})`,!p.actions):''}
    ${fpBlock}</div>`}
function advScreen(){const p=P()[NET.pid!=null&&NET.mode==='net'?NET.pid:actor().id];advInit();const mine=p===actor()&&S.screen==='act'&&!p.turnDone;
  const tabs=[['ops',t('Operations')],['money',t('Markets & finance')],['news',t('Events')+((p.decisions||[]).length?` (${p.decisions.length})`:'')],['rivals',t('Rivals')]];
  let body='';
  if(_advTab==='ops')body=p.bizzes.length?p.bizzes.map((b,bi)=>advOpsCard(p,b,bi)).join(''):`<div class="status">${t("You have no businesses yet. Launch one from your turn screen. The Fire Protection Co. has the deepest operations.")}</div>`;
  else if(_advTab==='money'){
    body=`<div class="card" style="text-align:left"><h3>${t("Stock market by sector")}</h3>${Object.keys(ADV_SECTORS).map(k=>{const m=S.mk[k],n=p.port[k]||0;
      return `<div class="row"><span class="l">${t(ADV_SECTORS[k].name)}<small>${fmt(m.px)} ${t("per share")} · <span class="${m.chg>=0?'':'neg'}">${m.chg>=0?'+':''}${Math.round(m.chg*100)}%</span> · ${t("dividend")} ${(ADV_SECTORS[k].div*100).toFixed(1)}% · ${t("you own")} ${n} (${fmt(n*m.px)})</small></span>
      <span class="v" style="white-space:nowrap"><input id="sq${k}" type="number" min="1" value="100" style="width:70px;margin:0;padding:6px"> <button class="pill o" onclick="dispatch('advBuy','${k}',+document.getElementById('sq${k}').value)">${t("Buy")}</button> <button class="pill o" onclick="dispatch('advSell','${k}',+document.getElementById('sq${k}').value)" ${n?'':'disabled'}>${t("Sell")}</button></span></div>`}).join('')}</div>
    <div class="card" style="text-align:left"><h3>${t("Bonds")}</h3>${Object.keys(ADV_BONDS).map(k=>{const B=ADV_BONDS[k];return `<div class="row"><span class="l">${t(B.name)}<small>${(B.rate*100).toFixed(1)}% ${t("a year")} · ${B.yrs} ${t("years")} · ${B.risk?tf('{0}% yearly default risk',Math.round(B.risk*100)):t('no default risk')}</small></span>
      <span class="v" style="white-space:nowrap"><input id="bd${k}" type="number" min="10000" step="10000" value="50000" style="width:90px;margin:0;padding:6px"> <button class="pill o" onclick="dispatch('advBond','${k}',+document.getElementById('bd${k}').value)">${t("Buy")}</button></span></div>`}).join('')}
      ${p.bonds.length?p.bonds.map(b=>advRow(t(ADV_BONDS[b.kind].name),fmt(b.amt),tf('{0}% · {1} years left',(b.rate*100).toFixed(1),Math.max(0,Math.round(b.yrs*10)/10)))).join(''):`<p class="small muted">${t("You hold no bonds.")}</p>`}</div>
    <div class="card" style="text-align:left"><h3>${t("Credit and structure")}</h3>
      ${advRow(t('Credit score'),advBar((p.credit-300)/6)+` <b>${p.credit}</b>`,tf('Your loan rate is {0} because of it. Pay on time, keep debt under 60% to raise it.',(advRateAdj(p)>=0?'+':'')+(advRateAdj(p)*100).toFixed(1)+'%'))}
      ${advRow(t('Holding company'),p.holdco?t('Incorporated'):t('None'),t('Defers 6% of business profit from tax each year and lifts your credit score'))}
      ${p.holdco?'':opt(t('Incorporate a holding company'),t('One-time legal fees'),'$15k',"dispatch('advHoldco')",p.cash<15*K)}
      ${p.props.map((pr,pi)=>pr.mortgaged?advRow(esc(PROP[pr.kind].name||pr.kind),t('Mortgaged')):opt(tf('Mortgage your {0}',esc(PROP[pr.kind].name||pr.kind)),tf('Borrow 75% of value over 25 years at about {0}',((.055+(fx().loan||0)/100+advRateAdj(p))*100).toFixed(1)+'%'),fmt(Math.round(propValue(pr)*.75)),`dispatch('advMortgage',${pi})`,creditBlocked(p))).join('')}</div>`;
  }else if(_advTab==='news'){
    body=`${(p.decisions||[]).map((d,i)=>`<div class="card" style="text-align:left;border-left:4px solid var(--gold)"><h3>${esc(d.title)}</h3><p class="small">${esc(d.body)}</p>
      <div class="grid2">${d.opts.map((o,c)=>`<button class="btn ${c===0?'primary':'quiet'}" style="min-height:0;padding:10px;justify-content:center" onclick="dispatch('advDecide',${i},${c})" ${mine?'':'disabled'}>${t(o)}</button>`).join('')}</div>
      <p class="small muted">${tf("If you don't decide this year, the default is: {0}.",t(d.opts[d.def]))}</p></div>`).join('')}
      <div class="card" style="text-align:left"><h3>${t("This year")}</h3>${(p.advNews||[]).length?p.advNews.map(n=>`<div class="row small"><span class="l">${esc(n)}</span></div>`).join(''):`<p class="small muted">${t("Nothing unusual yet.")}</p>`}</div>`;
  }else{
    body=`<div class="card" style="text-align:left"><h3>${t("Rivals")}</h3>${P().filter(o=>o!==p).map(o=>`<div class="row"><span class="l">${esc(o.name)}<small>${o.bizzes.map(b=>esc(bizName(b))+(b.ops?` · ${t('sat.')} ${Math.round(b.ops.sat)} · ${t(b.ops.price)}`:'')).join('<br>')||t('no businesses')}</small></span>
      <span class="v"><button class="pill o" onclick="dispatch('advSue',${o.id})" ${mine&&p.actions&&p.cash>=25*K?'':'disabled'}>${t("Sue")} $25k</button></span></div>`).join('')}
      <p class="small muted">${t("A lawsuit costs one action and $25k in legal fees. About a 45% chance to win damages (better if you own the Law Firm, worse if they do). Price wars are started from the Operations tab. Use the trade window to make buyout offers.")}</p></div>`;
  }
  el(`${topbar(t('Advanced management'))}<div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:10px">${tabs.map(([k,l])=>`<button class="btn ${_advTab===k?'':'quiet'}" style="min-height:0;padding:8px;justify-content:center;font-size:13px" onclick="_advTab='${k}';render()">${l}</button>`).join('')}</div>
    ${mine?`<div class="small muted" style="margin-bottom:8px">${tf("{0} action(s) left · cash {1}",p.actions,fmt(p.cash))}</div>`:`<div class="status">${t("You can make changes during your own turn.")}</div>`}
    ${body}<button class="btn primary" onclick="_adv=false;render()">${t("Back")}</button>`);
}
