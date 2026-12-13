/* ===================== COACHING (screens) ===================== */
function coachTips(p){const tips=[];const nw=netWorth(p),debt=debtOf(p),lc=livingCost(p)*TS();
  p.bizzes.forEach(b=>{const pr=b.yr?b.yr.rev-b.yr.exp:0;if(b.yr&&b.yr.rev>0&&pr<0)tips.push(tf('{0} lost {1} this period. Check its pricing, wages and costs, or grow revenue before expanding.',bizName(b),fmt(-pr)))});
  if(p.cash<lc)tips.push(t('Your cash would not cover one period of living costs. Build a reserve so a bad year does not force a fire sale.'));
  if(nw>0&&debt>nw*.6)tips.push(t('Debt is over 60% of your net worth. Pay some down before borrowing more; it is lowering your credit and raising your rates.'));
  if(!p.bizzes.length&&p.cash>250*K)tips.push(t('You have plenty of cash but no business. Idle cash does not grow; consider launching or buying one.'));
  if(p.bizzes.length===1&&nw>0&&bizValue(p.bizzes[0])>nw*.85)tips.push(t('Almost everything you own is in one business. Diversify into property, bonds or funds to cut your risk.'));
  if(S.adv)p.bizzes.forEach(b=>{if(!b.ops)return;
    if(b.fp&&b.fp.contracts>fpCapacity(b))tips.push(tf('{0} has more contracts than your techs can service. Hire before you lose them.',bizName(b)));
    if(b.fp&&b.fp.contracts<fpCapacity(b)*.6)tips.push(tf('{0} techs are under-used. Run a sales push to fill their schedules.',bizName(b)));
    if(b.ops.morale<40)tips.push(tf('Morale at {0} is low. Raise wages or run training before people quit.',bizName(b)));
    if(b.ops.sat<40)tips.push(tf('Customers of {0} are unhappy. Better quality or fairer prices will lift revenue.',bizName(b)));
    if(b.fp&&b.fp.ar>40*K&&!b.fp.collect)tips.push(tf('{0} has {1} in unpaid invoices. Run a collections push.',bizName(b),fmt(b.fp.ar)))});
  if(S.adv&&p.credit<600)tips.push(t('Your credit score is weak, so loans cost you more. Keep cash positive and debt down to rebuild it.'));
  if(!tips.length)tips.push(t('Solid period: cash covers your costs, debt is under control and your businesses are profitable. Keep reinvesting.'));
  return tips.slice(0,3)}
function coachCard(p){const q=quizDue()&&quizFor(p);const done=p.quizY===S.year;
  return `<div class="card" style="text-align:left;border-left:4px solid var(--gold)"><h3>${t("Coach's notes")}${NET.mode==='net'?'':' — '+esc(p.name)}</h3>${coachTips(p).map(x=>`<div class="row small"><span class="l">• ${esc(x)}</span></div>`).join('')}
  ${q?`<div style="border-top:1px solid #ccc;margin-top:8px;padding-top:8px"><b>${t("Quick question")}</b> <span class="small muted">${t("(+$5k if right)")}</span><p class="small">${esc(t(q.q))}</p>
    ${done?`<div class="status">${p.quizLast?t('Correct! +$5k.'):tf('Not quite. The answer: {0}.',esc(t(q.o[q.a])))} ${esc(t(q.w))}</div>`
    :`<div class="grid2">${q.o.map((o,i)=>[o,i]).sort((a,b)=>((a[1]*7+S.year)%4)-((b[1]*7+S.year)%4)).map(([o,i])=>`<button class="btn quiet" style="min-height:0;padding:8px;justify-content:center;font-size:13px" onclick="dispatch('quiz',${i})">${esc(t(o))}</button>`).join('')}</div>`}
    ${p.quizN?`<p class="small muted">${tf('Your score: {0} of {1}',p.quizOK||0,p.quizN)}</p>`:''}</div>`:''}</div>`}
