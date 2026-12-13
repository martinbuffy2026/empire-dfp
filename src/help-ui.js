/* ===================== HELP: next best move, guided tour, extra tutorial slides ===================== */
function nextMoves(p){const out=[];const add=(icon,txt,why)=>{if(out.length<4)out.push([icon,txt,why])};const adv=S.adv;
  if(inPrison&&inPrison(p))return [['⛓️',t('You are in prison this period.'),t('Tap Done — you can act again when you are released.')]];
  (p.decisions||[]).length&&add('📬',t('Answer your decisions'),t('Advanced management → Events. If you ignore them, the default choice is made for you.'));
  if(!p.bizzes.length){
    if(!p.actions)add('⏭️',t('Tap Done to end your turn'),t('You have no actions left. Actions build up each period.'));
    else if(!p.licenses)add('🪪',t('Buy a licence ($12k)'),t('Every business needs a licence and equipment before you can launch it.'));
    else if(!p.equipment)add('🧰',t('Buy equipment ($28k)'),t('The second thing you need before launching.'));
    else add('🚀',adv?t('Launch the Fire Protection Co.'):t('Launch your first business'),adv?t('It has the deepest operations and steady contract revenue. Tap "Choose from available businesses".'):t('Pick one you can afford; businesses are how you grow net worth fastest.'));
    if(p.cash<220*K)add('🏦',t('Short on cash? Take a loan'),t('Borrow enough to launch, but keep the payments affordable.'));}
  p.bizzes.forEach(b=>{const n=bizName(b);
    if(b.fp){const f=b.fp,cap=fpCapacity(b);
      if(f.contracts>cap)add('👷',tf('Hire a technician for {0}',n),tf('You have {0} contracts but capacity for {1}. Missed inspections lose clients.',f.contracts,cap));
      else if(f.vans<f.techs)add('🚐',t('Lease a van'),t('Every technician needs a van or their capacity is halved.'));
      else if(f.contracts<cap*.75)add('📣',t('Run a sales push'),tf('Your techs have room for about {0} more contracts.',cap-f.contracts));
      if(f.ar>30*K&&!f.collect)add('💰',t('Run a collections push'),tf('{0} in unpaid invoices is sitting with customers.',fmt(f.ar)))}
    if(b.cons&&b.cons.backlog<b.cons.crews*2)add('🏗️',tf('Bid on projects for {0}',n),t('Your crews need a backlog of work or they sit idle.'));
    if(b.rest&&b.rest.cooks*15<b.rest.seats*1.5*.9)add('🧑‍🍳',tf('Hire a cook for {0}',n),t('Demand is higher than your kitchen can handle.'));
    if(b.ops&&b.ops.morale<40)add('🎓',tf('Fix morale at {0}',n),t('Run training or raise wages before staff quit.'));});
  const net=(p.lines||[]).reduce((s,x)=>s+x[1],0);if(net<0&&p.cash<-net*2)add('⚠️',t('Watch your cash'),t('You lost money last period and your cash is thin. Cut costs or pause expansion.'));
  if(p.bizzes.length&&p.actions&&p.cash>250*K)add('⬆️',t('Grow: upgrade a business or add a second one'),t('You have spare cash and actions. Businesses usually beat leaving cash idle.'));
  if(!out.length)add('✅',p.actions?t('You are in good shape'):t('Tap Done to end your turn'),p.actions?t('Use leftover actions to grow, or end your turn.'):t('Nothing urgent — income and events happen between turns.'));
  return out}
function nextMovesSheet(){const p=actor();sheet('🧭 '+t('What should I do now?'),nextMoves(p).map(([i,a,w])=>`<div class="row" style="display:block"><b>${i} ${esc(a)}</b><br><span class="small">${esc(w)}</span></div>`).join('')+`<p class="small muted">${t('Tap ❓ at the top for the glossary, or replay the tour from the dashboard.')}</p>`)}
/* Guided tour (coach marks) */
const TOUR=[
  [()=>document.querySelector('#app h2, #app .small'),'👋 '+'Welcome! This quick tour shows you around. You can replay it any time from the dashboard.'],
  [()=>[...document.querySelectorAll('#app .status')].find(e=>/plays|turn|ready/i.test(e.textContent)),'⏱️ This bar says whose move it is and when the round closes on its own.'],
  [()=>[...document.querySelectorAll('#app div')].find(e=>/^\s*\$?[−-]?\$?[\d.,]+[kMB]?\s*cash/i.test(e.textContent)&&e.children.length<=3),'💵 Your cash, net worth (the score) and actions left. Each move like hiring or launching costs one action.'],
  [()=>[...document.querySelectorAll('#app button')].find(e=>/What should I do now/i.test(e.textContent)),'🧭 Stuck? This tells you the best next moves for your situation.'],
  [()=>[...document.querySelectorAll('#app .card')].find(e=>/No businesses yet|Valuation/i.test(e.textContent)),'🏢 Your businesses. Start by buying a licence and equipment, then launch one.'],
  [()=>[...document.querySelectorAll('#app button')].find(e=>/Advanced management/i.test(e.textContent)),'⚙️ Advanced management: run operations, hire, invest and answer events. Open it once you have a business.'],
  [()=>[...document.querySelectorAll('#app button')].find(e=>/Take a loan|Buy property/i.test(e.textContent)),'🧰 More moves: loans, property, vehicles, investments.'],
  [()=>[...document.querySelectorAll('#app button')].find(e=>/Charts|City|Arena/i.test(e.textContent)),'🗺️ See the standings, the city map, and the 🏆 Arena for daily rewards and rivalries.'],
  [()=>[...document.querySelectorAll('#app button')].find(e=>/End my turn|^\s*Done\s*$/i.test(e.textContent)),'✅ When you are finished, end your turn. Income, expenses and events happen between turns.'],
  [()=>[...document.querySelectorAll('#app a')].find(e=>e.textContent.trim()==='❓'),'❓ Any word you do not know is explained here. Good luck!']];
let _tour=-1;
function tourStart(){_tour=0;tourShow()}
function tourEnd(){_tour=-1;document.getElementById('tourbox')?.remove();document.querySelectorAll('.tourhl').forEach(e=>{e.classList.remove('tourhl');e.style.boxShadow=''});try{localStorage.setItem('empire_tour_done','1')}catch(e){}}
function tourShow(){document.querySelectorAll('.tourhl').forEach(e=>{e.classList.remove('tourhl');e.style.boxShadow=''});if(_tour<0)return;
  let i=_tour;while(i<TOUR.length&&!TOUR[i][0]())i++;if(i>=TOUR.length){tourEnd();return}_tour=i;const el2=TOUR[i][0]();
  el2.classList.add('tourhl');el2.style.boxShadow='0 0 0 4px var(--gold),0 0 0 9999px rgba(0,0,0,.55)';el2.style.position=el2.style.position||'relative';el2.scrollIntoView({block:'center',behavior:'smooth'});
  let box=document.getElementById('tourbox');if(!box){box=document.createElement('div');box.id='tourbox';box.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);width:min(92vw,480px);background:#fff;color:#111;border-radius:14px;padding:14px;z-index:10000;box-shadow:0 8px 30px #000a;border-top:5px solid var(--gold)';document.body.appendChild(box)}
  box.innerHTML=`<div style="font-size:15px;line-height:1.4">${t(TOUR[i][1])}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><a href="#" onclick="tourEnd();return false" style="color:#888">${t('Skip tour')}</a><span class="small" style="color:#888">${i+1}/${TOUR.length}</span><button class="btn primary" style="width:auto;min-height:0;padding:8px 16px" onclick="_tour++;tourShow()">${i===TOUR.length-1?t('Finish'):t('Next')}</button></div>`}
/* Extra tutorial slides for the hosted / Advanced game */
(function(){const base=tutorialSteps;tutorialSteps=function(){const s=base();return [
  {h:t("Start here: your first 5 minutes"),b:t("1) Open your game from the dashboard. 2) On your turn, buy a Licence and Equipment, then launch a business — the Fire Protection Co. is a great first pick. 3) Tap \"What should I do now?\" whenever you are unsure. 4) Tap Done to end your turn. Everyone plays at the same time; the round moves on when everyone is done or the clock runs out.")},
  ...s,
  {h:t("Advanced mode in one minute"),b:t("Advanced management has tabs. Operations: pricing, quality, wages and your fire company's techs, vans and sales. Growth: CEO, franchising, new cities, R&D. Admin: invoice terms, line of credit, hiring market, quote requests, fleet. Markets: stocks, bonds, mortgages, property development. Life: lifestyle, insurance, RRSP/TFSA, energy. Events: decisions to answer. Rivals: lawsuits and price wars.")},
  {h:t("Running a fire company"),b:t("Revenue comes from service contracts. Each technician can service about 45 contracts and needs a van. Sales pushes win new contracts; over capacity you miss inspections and lose clients. Certifications (alarm, suppression, sprinkler) raise contract value. Collect unpaid invoices and keep margin at 35–40%.")},
  {h:t("Winning"),b:t("The highest net worth at the end wins. Grow profitable businesses, keep debt under control, invest spare cash, and watch the Arena for daily rewards, flash deals, auctions and your nemesis.")}]}})();
