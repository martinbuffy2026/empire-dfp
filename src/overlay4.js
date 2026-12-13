/* ===== HOSTED MODE v24: accounts, dashboard, saved long-running games ===== */
if(location.protocol!=='file:'){(function(){
  NET.mode='net';NET.host=-1;NET.online=[];
  const A={user:null,setup:false,games:[],paces:{},users:null,tab:'games',msg:'',gid:null,meta:null,pick:{}};
  window._A=A;
  async function call(p,body){try{const r=await fetch(p,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,credentials:'same-origin'});
    const j=await r.json().catch(()=>({error:'Server error'}));if(r.status===401&&A.user){A.user=null;A.gid=null;S=null;VIEW='home';render()}return j}catch(e){return{error:t('Cannot reach the game server.')}}}
  const val=id=>{const e=document.getElementById(id);return e?e.value:''};
  const left=ms=>{if(!ms)return'';const d=ms-Date.now();if(d<=60e3)return t('any minute');const h=d/36e5;return h>=48?Math.round(h/24)+' '+t('days'):h>=1?Math.round(h)+' h':Math.round(d/6e4)+' min'};
  const btnS='min-height:0;padding:10px;justify-content:center';
  // ---- actions available from onclick
  window.acct={
    async login(){A.msg='';const r=await call('/api/login',{email:val('em'),password:val('pw')});if(r.error){A.msg=r.error;render();return}A.user=r.user;await acct.loadGames();},
    async setup(){const r=await call('/api/setup',{email:val('em'),name:val('nm'),age:+val('ag')||0,password:val('pw')});if(r.error){A.msg=r.error;render();return}A.user=r.user;A.msg='';await acct.loadGames();},
    async logout(){await call('/api/logout',{});A.user=null;A.gid=null;S=null;render();},
    async changePw(){const r=await call('/api/password',{old:val('opw'),password:val('npw')});A.msg=r.error||t('Password updated.');if(r.user)A.user=r.user;render();},
    async profile(){const r=await call('/api/profile',{name:val('pn'),age:+val('pa')||0,phone:val('pph'),notify:!!document.getElementById('pnt')?.checked});A.msg=r.error||t('Profile saved.');if(r.user)A.user=r.user;render();},
    async loadGames(){const r=await call('/api/games');if(!r.error){A.games=r.games;A.clocks=r.clocks;A.lessons=r.lessons}if(A.user&&A.user.isAdmin&&!A.users){const u=await call('/api/users');if(u.users)A.users=u.users}VIEW='home';render();},
    async loadUsers(){const u=await call('/api/users');if(u.users)A.users=u.users;render();},
    tab(x){A.tab=x;A.msg='';A.rep=null;if(x==='league')acct.league();else render();},
    async addUser(){const r=await call('/api/users',{email:val('ue'),name:val('un'),age:+val('ua')||0,password:val('up'),isAdmin:document.getElementById('uadm').checked,isCoach:document.getElementById('ucoach').checked});
      A.msg=r.error||tf('Account created for {0}. Give them the temporary password — they will set their own on first sign-in.',r.user.email);if(!r.error)await acct.loadUsers();else render();},
    async reset(id,name){const p=prompt(tf('New temporary password for {0} (8+ characters):',name));if(!p)return;const r=await call('/api/users/'+id+'/reset',{password:p});A.msg=r.error||t('Password reset. They will choose a new one when they sign in.');render();},
    async remove(id,name){if(!confirm(tf('Remove {0}\'s account? Their past games stay.',name)))return;const r=await call('/api/users/'+id+'/remove',{});A.msg=r.error||t('Account removed.');await acct.loadUsers();},
    toggle(id){A.pick[id]=!A.pick[id];},
    est(){const c=(A.clocks||{})[val('gc')];if(!c)return;const len=+val('glen')||0;const cus=val('gc')==='custom'||len>0;document.getElementById('gcx').style.display=cus?'':'none';document.getElementById('gh').parentElement.style.display=len?'none':'';
      const hrsR=len?len/Math.max(1,+val('gr')||1):cus?(+val('gh')||24):c.roundH,unit=cus?val('gt'):c.ts,n=+val('gr')||0;const days=n*hrsR/24;
      document.getElementById('grl').textContent=t(unit==='month'?'Game length (months)':'Game length (years)');
      document.getElementById('gest').textContent=tf('{0} game {1} · about {2} in real life',n,t(unit==='month'?'months':'years'),days>=60?Math.round(days/30.4)+' '+t('months'):days>=2?Math.round(days)+' '+t('days'):Math.round(days*24)+' h');},
    async create(){const uids=Object.keys(A.pick).filter(k=>A.pick[k]).map(Number);
      const len=+val('glen')||0;const r=await call('/api/games',{name:val('gn'),uids,clock:len?'custom':val('gc'),roundH:len?len/Math.max(1,+val('gr')||1):(+val('gh')||24),mode:val('gm'),scen:val('gsc'),bots:[...Array(+val('be')||0).fill('easy'),...Array(+val('bn')||0).fill('normal'),...Array(+val('bh')||0).fill('hard')],early:document.getElementById('ge').checked,rounds:+val('gr')||0,timescale:val('gt'),simul:val('gs')!=='seq'});
      if(r.error){A.msg=r.error;render();return}A.pick={};A.tab='games';A.msg=t('Game created and started.');await acct.loadGames();},
    async advance(id){await call('/api/games/'+id+'/advance',{});await acct.loadGames();},
    async del(id,name){if(!confirm(tf('Delete the game "{0}"? This cannot be undone.',name)))return;await call('/api/games/'+id+'/delete',{});await acct.loadGames();},
    open(id){A.chatOpen=false;A.rep=null;A.gidShown=null;_charts=false;_offers=false;_gloss=false;_arena=false;_city=false;A.gid=id;last='';_adv=false;_debrief=false;_balance=false;_standings=false;poll();},
    back(){A.gid=null;S=null;_adv=false;VIEW='home';acct.loadGames();},
    chat(o){A.chatOpen=o;if(o)try{localStorage.setItem('empire_chat_'+A.gid,String((A.meta&&A.meta.chat||[]).length?A.meta.chat[A.meta.chat.length-1].t:0))}catch(e){}render();},
    async send(){const v=(window._chatDraft||'').trim();if(!v||!A.gid)return;window._chatDraft='';await call('/api/games/'+A.gid+'/chat',{text:v});last='';poll();},
    async install(){if(window._bip){window._bip.prompt();window._bip=null;render()}},
    async lesson(k){const r=await call('/api/lessons',{key:k});if(r.error){A.msg=r.error;render();return}A.tab='games';await acct.loadGames();acct.open(r.game.id)},
    async league(){const r=await call('/api/league');A.leagueRows=r.league||[];render()},
    async pause(id){await call('/api/games/'+id+'/pause',{});await acct.loadGames()},
    async report(id){const r=await call('/api/games/'+id+'/report');if(r.error){A.msg=r.error;render();return}A.rep=r;render()},
    async addPlayer(id){const uid=+val('ap'+id);if(!uid)return;const r=await call('/api/games/'+id+'/addplayer',{uid});A.msg=r.error||t('Player added with a catch-up starting package.');await acct.loadGames()},
    async addMate(id){const uid=+val('am'+id),pid=+val('amp'+id);if(!uid)return;const r=await call('/api/games/'+id+'/addmate',{uid,pid});A.msg=r.error||t('Teammate added. They now share that empire.');await acct.loadGames()},
    async note(gid,pid){const v=(val('nt'+pid)||'').trim();if(!v)return;const r=await call('/api/games/'+gid+'/note',{pid,text:v});A.msg=r.error||'';await acct.report(gid)},
    async box(){const r=await call('/api/games/'+A.gid+'/box',{});if(r.msg)alertNote('🎁',r.msg);last='';poll()},
    async flash(){const r=await call('/api/games/'+A.gid+'/flash',{});if(r.error)alertNote('⚡',r.error);last='';poll()},
    async bid(amt){const r=await call('/api/games/'+A.gid+'/bid',{amt});if(r.error)alertNote('🔨',r.error);last='';poll()},
    async react(i,e){await call('/api/games/'+A.gid+'/react',{i,emoji:e});last='';poll()},
    async pushOn(){try{if(!('serviceWorker' in navigator)||!('PushManager' in window)){A.msg=t('This browser cannot do notifications. On iPhone, install EMPIRE to your home screen first.');render();return}
      const k=(await call('/api/push/key')).key;if(!k){A.msg=t('Notifications are not set up on the server yet.');render();return}if(await Notification.requestPermission()!=='granted'){A.msg=t('Notifications were blocked in your browser settings.');render();return}
      const reg=await navigator.serviceWorker.ready;const b64=k.replace(/-/g,'+').replace(/_/g,'/');const raw=atob(b64+'='.repeat((4-b64.length%4)%4));const key=new Uint8Array([...raw].map(c=>c.charCodeAt(0)));
      const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});const r=await call('/api/push/sub',{sub:sub.toJSON()});A.msg=r.error||t('Notifications are on for this device.');render()}catch(e){A.msg=t('Could not turn on notifications: ')+e.message;render()}},
    async adminCash(id,pid){const amt=+prompt(t('Amount to add (use a minus sign to remove):'),'100000');if(!amt)return;await call('/api/games/'+id+'/admin',{op:'cash',pid,amt});await acct.report(id)},
    async adminFF(id){const n=+prompt(t('Fast-forward how many rounds?'),'12');if(!n)return;const r=await call('/api/games/'+id+'/admin',{op:'ff',n});A.msg=r.error||tf('Fast-forwarded to round {0}.',r.year);A.rep=null;await acct.loadGames()},
    async importGame(){const f=document.getElementById('impf').files[0];if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(e){A.msg=t('That is not an EMPIRE backup file.');render();return}const r=await call('/api/games/import',{game:d});A.msg=r.error||t('Game restored.');await acct.loadGames()},
    async ready(){if(!A.gid)return;await call('/api/games/'+A.gid+'/ready',{});poll();},
  };
  const QUIET={endTurn:1,autopilot:1,advOps:1,dSet:1,rTerms:1,rWeekends:1,funStyle:1,dLife:1,dIns:1,quiz:1};
  window.toast=(msg)=>{let d=document.getElementById('toast');if(!d){d=document.createElement('div');d.id='toast';d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:90%;background:#222;color:#fff;border-left:4px solid var(--gold);padding:10px 14px;border-radius:8px;z-index:9999;font-size:14px;box-shadow:0 4px 16px #0008';document.body.appendChild(d)}d.textContent=msg;d.style.display='block';clearTimeout(window._tt);window._tt=setTimeout(()=>d.style.display='none',4500)};
  dispatch=function(fn,...args){if(fn==='restart'){acct.back();return}if(!A.gid||A.busy)return;A.busy=true;try{closeSheet()}catch(e){}
    const before=JSON.stringify(S);call('/api/games/'+A.gid+'/act',{fn,args}).then(async()=>{last='';await poll();A.busy=false;
      if(!QUIET[fn]&&JSON.stringify(S)===before)toast(t("That didn't go through — check your cash, actions, minimum amount or requirements."));render()}).catch(()=>{A.busy=false})};
  let last='';
  async function poll(){if(!A.gid)return;const id=A.gid;const r=await call('/api/games/'+id+'/state');if(A.gid!==id)return;
    if(r.error){A.msg=r.error;A.gid=null;S=null;VIEW='home';render();return}
    NET.pid=r.pid;NET.host=r.admin?r.pid:-1;NET.online=r.online||[];A.meta=r;A.chat=r.chat||[];
    const sig=JSON.stringify([r.S,r.ready,r.deadline,r.online,r.status,A.chatOpen?r.chat:(r.chat||[]).length,r.flash,r.auction,r.boxReady,r.streak]);if(sig===last)return;last=sig;
    const me0=S&&S.players&&S.players[r.pid],me1=r.S.players[r.pid];
    if(me0&&me1&&A.gidShown===id){const d=me1.cash-me0.cash;if(Math.abs(d)>=10000)setTimeout(()=>floatMoney(d),50);const n0=(me0.advNews||[])[0],n1=(me1.advNews||[])[0];if(n1&&n1!==n0&&/won|Achievement|JACKPOT|champion|Key account signed|breakthrough|level \d+!/i.test(n1))setTimeout(confetti,100)}
    if(r.S.screen==='final'&&A.gidShown===id&&S&&S.screen!=='final')setTimeout(confetti,200);A.gidShown=id;
    S=r.S;VIEW='game';if(!document.querySelector('.sheet-bg'))render();
    if(S.screen==='act'&&!_adv&&!_arena&&_tour<0&&!(()=>{try{return localStorage.getItem('empire_tour_done')}catch(e){return 1}})())setTimeout(tourStart,600);}
  setInterval(()=>{if(A.gid&&!document.hidden)poll()},3000);
  setInterval(()=>{if(!A.gid&&A.user&&VIEW==='home'&&!document.hidden&&!document.activeElement?.matches('input,select'))acct.loadGames()},60000);
  const brand=`<p class="muted">${t("Start it. Build it. Sell it. Own it.")}</p><h1>EMPIRE</h1><p class="muted">${t("DFP Business Challenge")}</p>`;
  const msg=()=>A.msg?`<div class="status">${esc(A.msg)}</div>`:'';
  function gameRow(g){const done=g.status==='done';const you=g.you>=0;
    const st=done?t('Finished'):g.yourTurn?`<b style="color:var(--gold)">${t("Your turn!")}</b>`:g.needsReady?`<b style="color:var(--gold)">${t("Your input needed")}</b>`:g.actorName?tf("Waiting on {0}",esc(g.actorName)):(g.pendingNames&&g.pendingNames.length)?tf("Waiting on {0}",esc(g.pendingNames.join(', '))):t("In progress");
    return `<div class="card" style="text-align:left"><div class="row"><span class="l"><b>${esc(g.name)}</b></span><span class="v muted small">${g.year?`${t(g.timescale==='month'?'Month':'Year')} ${g.year} ${t("of")} ${g.rounds}`:''}</span></div>
      <div class="small muted">${esc(g.players.join(', '))}</div><div class="small muted">${g.mode==='advanced'?t('Advanced'):t('Basic')}${g.clock?' · '+esc(t(g.clock)):''}${g.paused?' · <b>⏸ '+t('Paused')+'</b>':''}${g.missed?' · '+tf('{0} missed turn(s)',g.missed):''}</div>
      ${g.lesson?`<div class="small">🎯 ${esc(t(g.lesson.goal))}${g.lesson.result?` — <b>${g.lesson.result.passed?t('Passed ✓'):t('Not passed — try again')}</b>`:''}</div>`:''}
      ${(g.board||[]).length?`<div class="small" style="margin:4px 0">${g.board.slice(0,3).map((r,i)=>`${['🥇','🥈','🥉'][i]} ${esc(r.name)} ${fmt(r.nw)}`).join(' &nbsp; ')}</div>`:''}
      <div class="row"><span class="l">${st}${g.chatN?` <span class="small muted">· 💬 ${g.chatN}</span>`:''}</span><span class="v small muted">${!done&&g.deadline?t('auto-continues in')+' '+left(g.deadline):''}</span></div>
      ${you?`<button class="btn primary" style="${btnS}" onclick="acct.open(${g.id})">${done?t("See results"):t("Open game")}</button>`:''}
      ${g.myNote?`<div class="small" style="margin:4px 0;border-left:3px solid var(--gold);padding-left:6px">📝 ${esc(g.myNote.by)}: ${esc(g.myNote.text)}</div>`:''}
      ${A.user.isCoach&&!A.user.isAdmin&&!g.lesson?`<button class="btn quiet" style="${btnS};margin-top:6px" onclick="acct.report(${g.id})">📊 ${t("Report")}</button>`:''}
      ${A.user.isAdmin&&!g.lesson?`<div class="grid2" style="margin-top:6px"><button class="btn quiet" style="${btnS}" onclick="acct.report(${g.id})">📊 ${t("Report")}</button>${done?'':`<button class="btn quiet" style="${btnS}" onclick="acct.pause(${g.id})">${g.paused?'▶ '+t('Resume'):'⏸ '+t('Pause')}</button>`}</div>
        ${done?'':`<div class="row small"><span class="l">${advSel('ap'+g.id,'',[['',t('Add a late joiner…')],...(A.users||[]).filter(u=>!g.players.some(n=>n===u.name)).map(u=>[u.id,u.name])],'')}</span><span class="v"><button class="pill o" onclick="acct.addPlayer(${g.id})">${t("Add")}</button></span></div>
        <div class="row small"><span class="l">${advSel('am'+g.id,'',[['',t('Add a teammate…')],...(A.users||[]).map(u=>[u.id,u.name])],'')} ${t("to")} ${advSel('amp'+g.id,0,g.players.map((n,i)=>[i,n]).filter(x=>!/^🤖/.test(x[1])),'')}</span><span class="v"><button class="pill o" onclick="acct.addMate(${g.id})">${t("Add")}</button></span></div>`}`:''}
      ${A.user.isAdmin&&!done?`<div class="grid2" style="margin-top:6px"><button class="btn quiet" style="${btnS}" onclick="acct.advance(${g.id})">${t("Advance now")}</button><button class="btn quiet" style="${btnS}" onclick="acct.del(${g.id},'${esc(g.name).replace(/'/g,'')}')">${t("Delete")}</button></div>`
        :A.user.isAdmin?`<button class="btn quiet" style="${btnS};margin-top:6px" onclick="acct.del(${g.id},'${esc(g.name).replace(/'/g,'')}')">${t("Delete")}</button>`:''}</div>`}
  function adminCreate(){const us=A.users||[];const sug=suggestedRounds(us.filter(u=>A.pick[u.id]).map(u=>u.age||0));
    return `<div class="card" style="text-align:left"><h3>${t("New game")}</h3>
      <label class="small">${t("Game name")}</label><input id="gn" maxlength="40" placeholder="${t("e.g. Sales team — Winter 2027")}">
      <label class="small">${t("Players")}</label>${us.map(u=>`<label class="row" style="cursor:pointer"><span class="l"><input type="checkbox" style="width:auto;margin:0 8px 0 0" ${A.pick[u.id]?'checked':''} onchange="acct.toggle(${u.id})">${esc(u.name)}</span><span class="v small muted">${esc(u.email)}</span></label>`).join('')}
      <label class="small">${t("Computer opponents (bots)")}</label><div class="grid2" style="grid-template-columns:repeat(3,1fr)">${[['be','Easy'],['bn','Normal'],['bh','Ruthless']].map(([id,l])=>`<div><span class="small muted">${t(l)}</span><input id="${id}" type="number" min="0" max="9" value="0" style="margin:0"></div>`).join('')}</div>
      <p class="small muted">${t("Bots play their turns instantly. Easy bots make mistakes; Normal play a solid game; Ruthless bots optimise everything and get a disclosed 43% revenue edge.")}</p>
      <label class="small">${t("Game mode")}</label><select id="gm"><option value="advanced">${t("Advanced — operations, fire protection, markets, events, rivalry")}</option><option value="basic">${t("Basic — the classic game")}</option></select>
      <label class="small">${t("Scenario (Advanced)")}</label><select id="gsc"><option value="none">${t("Normal economy")}</option><option value="recession">${t("Long recession (first 3 years)")}</option><option value="boom">${t("Economic boom (first 3 years)")}</option><option value="highrates">${t("High interest rates (whole game)")}</option><option value="labour">${t("Labour shortage (whole game)")}</option><option value="techboom">${t("Tech boom (first 5 years)")}</option></select>
      <label class="small">${t("Game clock")}</label><select id="gc" onchange="acct.est()">${Object.entries(A.clocks||{}).map(([k,c])=>`<option value="${k}" ${k==='day-month'?'selected':''}>${t(c.label)}</option>`).join('')}</select>
      <label class="small">${t("Real-life length of the whole game")}</label><select id="glen" onchange="acct.est()"><option value="">${t("Set by the game clock above")}</option>${[[2,'2 hours'],[6,'6 hours'],[24,'1 day'],[72,'3 days'],[168,'1 week'],[336,'2 weeks'],[730,'1 month'],[2190,'3 months'],[4380,'6 months'],[8760,'1 year']].map(([h,l])=>`<option value="${h}">${t(l)}</option>`).join('')}</select>
      <div id="gcx" style="display:none"><div class="grid2"><div><label class="small">${t("Real hours per round")}</label><input id="gh" type="number" min="0.25" step="0.25" value="24" oninput="acct.est()"></div><div><label class="small">${t("Each round is a game")}</label><select id="gt" onchange="acct.est()"><option value="month">${t("month")}</option><option value="year">${t("year")}</option></select></div></div></div>
      <label class="small">${t("Turns")}</label><select id="gs"><option value="sim">${t("Everyone plays at the same time (recommended)")}</option><option value="seq">${t("One player after another")}</option></select>
      <label class="small" id="grl">${t("Game length (rounds)")}</label><input id="gr" type="number" min="1" max="960" value="180" oninput="acct.est()">
      <label class="row" style="cursor:pointer"><span class="l"><input id="ge" type="checkbox" checked style="width:auto;margin:0 8px 0 0">${t("Move on early when everyone is done (otherwise the clock is followed exactly)")}</span></label>
      <div class="status" id="gest"></div>
      <p class="small muted">${t("Example: 1 real day = 1 game month for 180 months is a 15-year game that runs about 6 months in real life. Players get 60% of each round for their moves; the rest is shared phases (market, books, trading, year-end).")}</p>
      <button class="btn primary" onclick="acct.create()">${t("Create and start")}</button></div>`}
  function adminUsers(){const us=A.users||[];return `<div class="card" style="text-align:left"><h3>${t("Team accounts")}</h3>
      ${us.map(u=>`<div class="row"><span class="l">${esc(u.name)}${u.isAdmin?' <span class="small muted">admin</span>':u.isCoach?' <span class="small muted">'+t('Coach')+'</span>':''}<br><span class="small muted">${esc(u.email)}${u.mustChange?' · '+t('temp password'):''}</span></span><span class="v"><button class="btn quiet" style="${btnS};display:inline-flex;width:auto" onclick="acct.reset(${u.id},'${esc(u.name).replace(/'/g,'')}')">${t("Reset")}</button>${u.id!==A.user.id?` <button class="btn quiet" style="${btnS};display:inline-flex;width:auto" onclick="acct.remove(${u.id},'${esc(u.name).replace(/'/g,'')}')">${t("Remove")}</button>`:''}</span></div>`).join('')}</div>
    <div class="card" style="text-align:left"><h3>${t("Add a team member")}</h3>
      <label class="small">${t("Email")}</label><input id="ue" type="email" autocomplete="off"><label class="small">${t("Name shown in games")}</label><input id="un" maxlength="20">
      <label class="small">${t("Age (optional — sets their retirement clock)")}</label><input id="ua" type="number" min="5" max="99">
      <label class="small">${t("Temporary password (8+ characters)")}</label><input id="up" type="text" autocomplete="off">
      <label class="row" style="cursor:pointer"><span class="l"><input id="uadm" type="checkbox" style="width:auto;margin:0 8px 0 0">${t("Admin (can create games and manage accounts)")}</span></label><label class="row" style="cursor:pointer"><span class="l"><input id="ucoach" type="checkbox" style="width:auto;margin:0 8px 0 0">${t("Coach (can view reports and leave notes)")}</span></label>
      <button class="btn primary" onclick="acct.addUser()">${t("Create account")}</button></div>`}
  function profileCard(){const u=A.user;const c=u.career;return `${c?`<div class="card" style="text-align:left"><h3>${t("Career")}</h3><div class="row"><span class="l">${t("Games finished")}</span><span class="v">${c.games}</span></div><div class="row"><span class="l">${t("Wins")}</span><span class="v">${c.wins}</span></div><div class="row"><span class="l">${t("Best net worth")}</span><span class="v">${fmt(c.best)}</span></div><div class="row"><span class="l">${t("Badges earned")}</span><span class="v">${Object.keys(c.badges||{}).length} / ${Object.keys(D_ACH).length}</span></div></div>`:''}${(u.trophies||[]).length?`<div class="card" style="text-align:left"><h3>🏆 ${t("Trophy case")}</h3>${u.trophies.map(x=>`<div class="row small"><span class="l">🏆 ${esc(t(x.name))}<small>${esc(x.game)} · ${esc(x.date)}</small></span></div>`).join('')}</div>`:''}<div class="card" style="text-align:left"><h3>${t("My profile")}</h3>
      <label class="small">${t("Name shown in games")}</label><input id="pn" maxlength="20" value="${esc(u.name)}"><label class="small">${t("Age")}</label><input id="pa" type="number" min="5" max="99" value="${u.age||''}"><label class="small">${t("Mobile number for turn texts (optional)")}</label><input id="pph" type="tel" value="${esc(u.phone||'')}" placeholder="403-555-0123">
      <label class="row" style="cursor:pointer"><span class="l"><input id="pnt" type="checkbox" style="width:auto;margin:0 8px 0 0" ${u.notify!==false?'checked':''}>${t("Email me when it is my turn")}</span></label><button class="btn quiet" onclick="acct.profile()">${t("Save profile")}</button></div>
    <div class="card" style="text-align:left"><h3>${t("Change password")}</h3>${u.mustChange?'':`<label class="small">${t("Current password")}</label><input id="opw" type="password" autocomplete="current-password">`}
      <label class="small">${t("New password (8+ characters)")}</label><input id="npw" type="password" autocomplete="new-password"><button class="btn quiet" onclick="acct.changePw()">${t("Update password")}</button></div>
    <button class="btn quiet" onclick="acct.pushOn()">🔔 ${t("Turn on phone notifications")}</button>
    ${u.isAdmin?`<div class="card" style="text-align:left"><h3>${t("Restore a game from backup")}</h3><input id="impf" type="file" accept=".json,application/json"><button class="btn quiet" onclick="acct.importGame()">${t("Restore")}</button></div>`:''}
    <button class="btn ghost" onclick="acct.logout()">${t("Sign out")}</button>`}
  home=function(){
    if(!A.user){el(`<div class="hand">${brand}
      <div class="grid2" style="margin:6px 0 14px"><button class="btn ${LANG==='en'?'':'quiet'}" style="${btnS}" onclick="setLang('en')">English</button><button class="btn ${LANG==='fr'?'':'quiet'}" style="${btnS}" onclick="setLang('fr')">Français</button></div>${msg()}
      ${A.setup?`<div class="card" style="text-align:left"><h3>${t("First-time setup")}</h3><p class="small muted">${t("Create the administrator account. You can add your team after this.")}</p>
        <label class="small">${t("Email")}</label><input id="em" type="email" autocomplete="username"><label class="small">${t("Your name")}</label><input id="nm" maxlength="20"><label class="small">${t("Age (optional)")}</label><input id="ag" type="number" min="5" max="99">
        <label class="small">${t("Password (8+ characters)")}</label><input id="pw" type="password" autocomplete="new-password"></div><button class="btn primary" onclick="acct.setup()">${t("Create admin account")}</button>`
      :`<div class="card" style="text-align:left"><label class="small">${t("Email")}</label><input id="em" type="email" autocomplete="username"><label class="small">${t("Password")}</label><input id="pw" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')acct.login()"></div>
        <button class="btn primary" onclick="acct.login()">${t("Sign in")}</button><p class="small muted">${t("No account yet? Ask your manager to add you.")}</p>`}
      <button class="btn ghost" onclick="_tut=0;VIEW='tutorial';render()">${t("How to play — tutorial")}</button><p class="small muted" style="opacity:.5">${VERSION}</p></div>`);return}
    if(A.user.mustChange){el(`<div class="hand"><h1>${t("Welcome")}, ${esc(A.user.name)}</h1><p class="muted">${t("Choose your own password to finish setting up your account.")}</p>${msg()}
      <div class="card" style="text-align:left"><label class="small">${t("New password (8+ characters)")}</label><input id="npw" type="password" autocomplete="new-password"></div><button class="btn primary" onclick="acct.changePw()">${t("Save password")}</button></div>`);return}
    const adm=A.user.isAdmin;const tabs=[['games',t('Games')],['learn',t('Practice')],['league',t('League')],...(adm?[['new',t('New')],['team',t('Team')]]:[]),['me',t('Profile')]];
    const mine=A.games.filter(g=>g.you>=0&&g.status==='active'),others=A.games.filter(g=>!(g.you>=0&&g.status==='active'));
    el(`<div class="hand"><h1>EMPIRE</h1><p class="muted">${tf("Signed in as {0}",esc(A.user.name))}</p>
      <div class="grid2" style="grid-template-columns:repeat(${Math.min(4,tabs.length)},1fr);margin:6px 0 14px">${tabs.map(([k,l])=>`<button class="btn ${A.tab===k?'':'quiet'}" style="${btnS}" onclick="acct.tab('${k}')">${l}</button>`).join('')}</div>${msg()}
      ${A.rep?reportView():A.tab==='learn'?`<div class="card" style="text-align:left"><h3>${t("Practice lessons")}</h3><p class="small muted">${t("Short solo challenges in Advanced mode. They move on as soon as you are ready and don't count toward the league.")}</p>${Object.entries(A.lessons||{}).map(([k,l])=>opt(t(l.name),t(l.goal),'',`acct.lesson('${k}')`,false)).join('')}</div>`
      :A.tab==='league'?exportBtn()+`<div class="card" style="text-align:left"><h3>${t("League table")}</h3><p class="small muted">${t("Points from finished games: 10 for 1st, 6, 4, 2, 1.")}</p>${(A.leagueRows||[]).map((r,i)=>`<div class="row"><span class="l">${i+1}. ${esc(r.name)}<small>${tf('{0} games · {1} wins',r.games,r.wins)}</small></span><span class="v"><b>${r.points}</b></span></div>`).join('')||`<p class="small muted">${t("No finished games yet.")}</p>`}</div>`
      :A.tab==='games'?((A.user.career&&A.user.career.games)?'':`<div class="card" style="text-align:left;border-left:4px solid var(--gold)"><h3>👋 ${t("New here?")}</h3><p class="small">${t("1) Read How to play (2 minutes). 2) Try the Guided first game under Practice. 3) Open your team game — a short tour will show you around.")}</p><div class="grid2"><button class="btn primary" style="${btnS}" onclick="_tut=0;VIEW='tutorial';render()">📘 ${t("How to play")}</button><button class="btn quiet" style="${btnS}" onclick="acct.lesson('guide')">🧭 ${t("Guided game")}</button></div></div>`)+(A.games.length?mine.map(gameRow).join('')+(others.length?`<h3 style="text-align:left">${adm?t('Other and finished games'):t('Finished games')}</h3>`+others.map(gameRow).join(''):'')
        :`<div class="status">${adm?t("No games yet. Add your team under Team, then start one under New game."):t("You're not in any games yet. Your manager will add you.")}</div>`)
      :A.tab==='new'?(setTimeout(()=>acct.est(),0),adminCreate()):A.tab==='team'?adminUsers():profileCard()}
      ${window._bip?`<button class="btn quiet" onclick="acct.install()">📲 ${t("Install EMPIRE on this device")}</button>`:(/iphone|ipad/i.test(navigator.userAgent)&&!navigator.standalone?`<p class="small muted">📲 ${t("On iPhone: tap Share, then Add to Home Screen to install EMPIRE as an app.")}</p>`:'')}
      <div class="grid2"><button class="btn quiet" onclick="_tut=0;VIEW='tutorial';render()">📘 ${t("How to play")}</button><button class="btn quiet" onclick="try{localStorage.removeItem('empire_tour_done')}catch(e){};A.msg=t('The tour will start next time you open a game on your turn.');render()">🧭 ${t("Replay the tour")}</button></div>
      <p class="small muted" style="opacity:.5">${VERSION}</p></div>`)};
  lobby=function(){VIEW='home';home()};
  window.alertNote=(icon,msg)=>{window._arenaMsg=icon+' '+msg;render()};
  function reportView(){const r=A.rep;const ago=ms=>!ms?t('not seen'):Date.now()-ms<6e4?t('online'):Math.round((Date.now()-ms)/36e5)+' h ago';
    return `<div class="card" style="text-align:left"><h3>📊 ${esc(r.name)}</h3>${r.rows.map((x,i)=>`<div style="border-bottom:1px solid #ccc;padding:6px 0"><div class="row"><span class="l"><b>${esc(x.name)}</b>${x.bot?' 🤖':''}<small>${t('net worth')} ${fmt(x.nw)} · ${t('cash')} ${fmt(x.cash)} · ${t('debt')} ${fmt(x.debt)} · ${x.biz} ${t('business(es)')}${x.credit?' · '+t('credit')+' '+x.credit:''}</small>
      <small>${t('quiz')} ${x.quiz} · ${t('missed turns')} ${x.missed}${x.autopilot?' · '+t('autopilot on'):''} · ${x.ach} ${t('badges')} · ${x.bot?'':ago(x.lastSeen)}</small></span></div>${x.hist.length>1?svgLine([x.hist],[t('net worth')],380,70):''}
      ${x.bot?'':`${(x.notes||[]).map(n=>`<div class="small" style="border-left:3px solid var(--gold);padding-left:6px;margin:4px 0">📝 ${esc(n.by)} · ${new Date(n.t).toLocaleDateString()}: ${esc(n.text)}</div>`).join('')}
      <div class="row small"><span class="l"><input id="nt${i}" maxlength="600" placeholder="${tf('Add a note for {0}',esc(x.name))}" style="margin:0"></span><span class="v"><button class="pill o" onclick="acct.note(${r.id},${i})">${t('Save note')}</button></span></div>`}</div>`).join('')}</div>
      ${A.user.isAdmin?`<div class="card" style="text-align:left"><h3>🛠️ ${t("Admin tools")}</h3><div class="grid2"><button class="btn quiet" onclick="acct.adminFF(${r.id})">⏩ ${t("Fast-forward")}</button><a class="btn quiet" style="text-decoration:none;justify-content:center" href="/api/games/${r.id}/backup" download>💾 ${t("Download backup")}</a></div>
        <p class="small muted">${t("Give or remove cash for a player:")}</p>${r.rows.map((x,i)=>`<button class="pill o" onclick="acct.adminCash(${r.id},${i})">${esc(x.name)}</button>`).join(' ')}</div>`:''}
      <button class="btn quiet" onclick="_A.rep=null;render()">${t("Back")}</button>`}
  function exportBtn(){return A.user&&(A.user.isAdmin||A.user.isCoach)?`<a class="btn quiet" style="text-decoration:none;justify-content:center" href="/api/export.csv" download>📥 ${t("Download training records (Excel)")}</a>`:''}
  function chatScreen(){const ch=A.chat||[];el(`${topbar(t('Table chat'))}<div class="card" id="chatbox" style="text-align:left;max-height:55vh;overflow:auto">${ch.length?ch.map((c,ci)=>`<div class="row small" style="display:block"><b style="color:${c.pid===NET.pid?'var(--gold)':'inherit'}">${esc(c.name)}</b> <span class="muted" style="font-size:11px">${new Date(c.t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</span><br>${esc(c.text)}<div style="margin-top:2px">${['🔥','😂','💀','👏','😱'].map(e=>{const n=((c.r||{})[e]||[]).length;return `<span onclick="acct.react(${ci},'${e}')" style="cursor:pointer;opacity:${n?1:.35};margin-right:6px">${e}${n?' '+n:''}</span>`}).join('')}</div></div>`).join(''):`<p class="small muted">${t("No messages yet. Negotiate deals, trash-talk, form alliances.")}</p>`}</div>
    <textarea id="chatin" maxlength="500" rows="2" style="width:100%" oninput="window._chatDraft=this.value" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();acct.send()}">${esc(window._chatDraft||'')}</textarea>
    <button class="btn primary" onclick="acct.send()">${t("Send")}</button><button class="btn quiet" onclick="acct.chat(false)">${t("Back to the game")}</button>`);
    const bx=document.getElementById('chatbox');if(bx)bx.scrollTop=bx.scrollHeight;const ci=document.getElementById('chatin');if(ci&&window._chatFocus){ci.focus();ci.setSelectionRange(ci.value.length,ci.value.length)}
    if(ci)ci.addEventListener('focus',()=>window._chatFocus=true);if(ci)ci.addEventListener('blur',()=>window._chatFocus=false);
    try{localStorage.setItem('empire_chat_'+A.gid,String(ch.length?ch[ch.length-1].t:0))}catch(e){}}
  const _render=render;render=function(){if(VIEW==='game'&&S&&A.gid&&A.chatOpen){closeSheet();chatScreen();return}_render()};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window._bip=e;if(!A.gid)render()});
  const _actor=actor;actor=function(){if(S&&S.simul&&NET.pid!=null&&P()[NET.pid])return P()[NET.pid];return _actor()};
  const _tl=turnLabel;turnLabel=function(){return S&&S.simul?t('Everyone plays'):_tl()};
  const _act=act;act=function(){const me=S&&S.simul&&P()[NET.pid];if(me&&me.turnDone){el(`${topbar(turnLabel())}<h2>${t('Turn submitted')}</h2><div class="card" style="text-align:left">${P().map(p=>`<div class="row"><span class="l">${esc(p.name)}</span><span class="v">${p.turnDone?'✓ '+t('done'):t('still playing')}</span></div>`).join('')}</div><button class="btn quiet" onclick="_standings=true;render()">${t('Standings')}</button><button class="btn quiet" onclick="acct.back()">${t('Back to my games')}</button>`);return}_act()};
  const _tb=topbar;topbar=function(ph){const m=A.meta;if(!m||!S)return _tb(ph);
    const dots=P().map(p=>`<span style="margin:0 2px;opacity:${p.bot||NET.online[p.id]?1:.45}">${avatar(p,20)}</span>`).join('');
    let bar='';const dl=m.status==='active'&&m.deadline?left(m.deadline):'';
    if(S.screen==='act'&&S.simul){const n=P().filter(p=>p.turnDone).length;bar=P()[NET.pid].turnDone?tf("You're done ✓ — {0} of {1} finished. The round closes when everyone is done or in {2}.",n,P().length,dl):tf("Everyone plays this round at the same time. {0} of {1} done · closes in {2}.",n,P().length,dl);}
    else if(S.screen==='act'){const a=actor();bar=a.id===NET.pid?tf("Your turn — it ends automatically in {0}.",dl):tf("{0}'s turn — auto-ends in {1}.",esc(a.name),dl);}
    else if(S.screen!=='final'){const n=P().filter(p=>m.ready[p.id]).length,me=m.ready[NET.pid];
      bar=`${tf("{0} of {1} ready · continues when everyone is ready or in {2}.",n,P().length,dl)} ${me?`<b>${t("You're ready ✓")}</b>`:`<button class="btn primary" style="${btnS};display:inline-flex;width:auto;margin-left:6px" onclick="acct.ready()">${t("I'm ready")}</button>`}`;}
    const seenT=+(()=>{try{return localStorage.getItem('empire_chat_'+A.gid)}catch(e){return 0}})()||0;const unread=(A.chat||[]).filter(c=>c.t>seenT&&c.pid!==NET.pid).length;
    return `<div class="small" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><a href="#" onclick="acct.back();return false" style="color:var(--gold)">◀ ${t("My games")}</a><span class="muted">${esc(m.name)}</span><a href="#" onclick="_gloss=true;render();return false" style="color:var(--gold);margin-right:10px">❓</a><a href="#" onclick="acct.chat(true);return false" style="color:var(--gold)">💬 ${t("Chat")}${unread?` <b style="background:var(--gold);color:#111;border-radius:9px;padding:0 6px">${unread}</b>`:''}</a></div>`+_tb(ph)+
      `<div class="small muted" style="margin:-8px 0 10px">${dots}</div>`+tickerHTML()+(S.lesson==='guide'&&S.screen!=='final'&&P()[NET.pid]?`<div class="status" style="text-align:left;border-left:4px solid var(--gold)">🧭 ${esc(guideStep(P()[NET.pid]))}</div>`:'')+(S.lesson&&LESSONS[S.lesson]?`<div class="status" style="text-align:left">🎯 ${esc(t(LESSONS[S.lesson].goal))}${S.screen==='final'?' — <b>'+(lessonResult().passed?t('Passed ✓'):t('Not passed — try again'))+'</b>':''}</div>`:'')+(bar?`<div class="status" style="text-align:left">${bar}</div>`:'');};
  (async()=>{const r=await call('/api/me');A.user=r.user||null;A.setup=!!r.setup;if(A.user)await acct.loadGames();else render();})();
})();}
