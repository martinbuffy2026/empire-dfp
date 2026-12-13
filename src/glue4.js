// ===== EMPIRE hosted server: accounts, saved long-running games, real-time deadlines =====
const crypto=require('crypto'),fs=require('fs'),path=require('path');
const sb={console,setTimeout,clearTimeout};vm.createContext(sb);vm.runInContext(ENGINE,sb);
const G=sb.EMPIRE_API;
const ADMIN_EMAIL=String(process.env.ADMIN_EMAIL||'').toLowerCase().trim();
const HOSTONLY={advance:1,countVotes:1,renegotiateDone:1};
const BLOCKED={restart:1};
const PACES={fast:{label:'Fast test',turnH:1,phaseH:0.5},standard:{label:'Standard',turnH:24,phaseH:12},relaxed:{label:'Relaxed',turnH:48,phaseH:24},slow:{label:'Slow',turnH:72,phaseH:36}};
const H=3600e3;
const CLOCKS={'day-month':{label:'1 real day = 1 game month',ts:'month',roundH:24},'half-month':{label:'12 real hours = 1 game month',ts:'month',roundH:12},'week-year':{label:'1 real week = 1 game year',ts:'year',roundH:168},'day-year':{label:'1 real day = 1 game year',ts:'year',roundH:24},'hour-month':{label:'1 real hour = 1 game month (for testing)',ts:'month',roundH:1},custom:{label:'Custom',ts:null,roundH:null}};

// ---------- storage: everything kept in memory, written through to Postgres (or a JSON file locally) ----------
const mem={user:new Map(),session:new Map(),game:new Map(),config:new Map()};
let backend;
async function initStore(){
  if(process.env.DATABASE_URL){
    const pg=global.__PG||require('pg');
    const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='off'?false:{rejectUnauthorized:false},max:4});
    await pool.query('create table if not exists empire_store(kind text not null,id text not null,data jsonb not null,updated timestamptz default now(),primary key(kind,id))');
    const rows=(await pool.query('select kind,id,data from empire_store')).rows;
    rows.forEach(r=>{const m=mem[r.kind];if(m)m.set(r.kind==='session'||r.kind==='config'?r.id:Number(r.id),typeof r.data==='string'?JSON.parse(r.data):r.data)});
    const chain=new Map();
    backend={name:'postgres',
      put:(kind,id,data)=>{const k=kind+':'+id;const p=(chain.get(k)||Promise.resolve()).then(()=>pool.query(
        'insert into empire_store(kind,id,data,updated) values($1,$2,$3,now()) on conflict(kind,id) do update set data=excluded.data,updated=now()',[kind,String(id),JSON.stringify(data)])).catch(e=>console.error('save failed',k,e.message));chain.set(k,p);return p},
      del:(kind,id)=>pool.query('delete from empire_store where kind=$1 and id=$2',[kind,String(id)]).catch(e=>console.error('delete failed',e.message))};
  }else{
    const file=process.env.DATA_FILE||path.join(__dirname,'empire-data.json');
    try{const d=JSON.parse(fs.readFileSync(file,'utf8'));for(const k in mem)(d[k]||[]).forEach(([id,v])=>mem[k].set(id,v))}catch(e){}
    let t=null;const flush=()=>{t=null;const o={};for(const k in mem)o[k]=[...mem[k]];fs.writeFileSync(file+'.tmp',JSON.stringify(o));fs.renameSync(file+'.tmp',file)};
    backend={name:'file '+file,put:()=>{if(!t)t=setTimeout(flush,300)},del:()=>{if(!t)t=setTimeout(flush,300)},flush};
    console.log('  NOTE: no DATABASE_URL set — saving to a local file. On Render free, set DATABASE_URL so games survive restarts.');
  }
}
const save=(kind,id)=>backend.put(kind,id,mem[kind].get(id));
const nextId=m=>Math.max(0,...m.keys())+1;

// ---------- alerts: email (Resend) and Microsoft Teams (workflow webhook) ----------
const PUBLIC_URL=(process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL||'').replace(/\/$/,'');
const hrs=ms=>{const h=ms/H;return h>=48?Math.round(h/24)+' days':h>=1?Math.round(h)+' h':Math.max(1,Math.round(ms/6e4))+' min'};
async function sendEmail(to,subject,text){const k=process.env.RESEND_API_KEY;if(!k||!to)return;
  try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+k,'Content-Type':'application/json'},
    body:JSON.stringify({from:process.env.MAIL_FROM||'EMPIRE <onboarding@resend.dev>',to:[to],subject,text:text+(PUBLIC_URL?'\n\nPlay: '+PUBLIC_URL:'')+'\n\n(Turn off these emails under Profile in the game.)'})});
    if(!r.ok)console.error('email failed',r.status,(await r.text()).slice(0,200))}catch(e){console.error('email error',e.message)}}
async function sendTeams(text){const u=process.env.TEAMS_WEBHOOK_URL;if(!u)return;const full=text+(PUBLIC_URL?' — '+PUBLIC_URL:'');
  try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'message',text:full,attachments:[{contentType:'application/vnd.microsoft.card.adaptive',content:{type:'AdaptiveCard',version:'1.4',body:[{type:'TextBlock',text:full,wrap:true}]}}]})});
    if(!r.ok)console.error('teams failed',r.status)}catch(e){console.error('teams error',e.message)}}
async function sendSMS(to,text){const sid=process.env.TWILIO_SID,tok=process.env.TWILIO_TOKEN,from=process.env.TWILIO_FROM;if(!sid||!tok||!from||!to)return;
  try{const r=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+sid+'/Messages.json',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(sid+':'+tok).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:to,From:from,Body:text.slice(0,300)+(PUBLIC_URL?' '+PUBLIC_URL:'')}).toString()});if(!r.ok)console.error('sms failed',r.status)}catch(e){console.error('sms error',e.message)}}
let webpush=null;
function initPush(){try{webpush=global.__WEBPUSH||require('web-push')}catch(e){console.log('  web-push not installed: phone notifications off');return}
  let k=mem.config.get('vapid');if(!k){k=webpush.generateVAPIDKeys();mem.config.set('vapid',k);save('config','vapid')}webpush.setVapidDetails('mailto:'+(ADMIN_EMAIL||'admin@example.com'),k.publicKey,k.privateKey)}
function sendPush(u,title,body){if(!webpush||!u.pushSubs||!u.pushSubs.length)return;u.pushSubs.slice().forEach(sub=>webpush.sendNotification(sub,JSON.stringify({title,body:body.slice(0,180),url:PUBLIC_URL||'/'})).catch(e=>{if(e.statusCode===404||e.statusCode===410){u.pushSubs=u.pushSubs.filter(x=>x!==sub);save('user',u.id)}}))}
function mailPlayers(g,ids,subject,text){ids.forEach(i=>{const pl=g.players[i];if(!pl||pl.bot)return;[pl.uid,...(pl.mates||[])].forEach(uid=>{const u=mem.user.get(uid);if(u&&!u.disabled&&u.notify!==false){sendEmail(u.email,subject,text.replace('{name}',u.name));sendPush(u,subject.replace(/^EMPIRE: /,''),text.replace('{name}',u.name));if(u.phone&&u.sms!==false&&!/weekly/i.test(subject))sendSMS(u.phone,subject+': '+text.replace('{name}',u.name))}})})}
function notifyStep(g,S){const per=S.timescale==='month'?'Month':'Year';const left=hrs(g.deadline-Date.now());
  if(S.screen==='act'){
    if(S.simul){mailPlayers(g,S.players.map(p=>p.id),'EMPIRE: your move in '+g.name,'Hi {name}, '+per+' '+S.year+' of '+g.name+' is open. Everyone plays at the same time — you have '+left+' to take your turn.');
      sendTeams('🔥 EMPIRE — '+g.name+': '+per+' '+S.year+' is open. Everyone has '+left+' to play.');}
    else{const a=S.players[(S.first+S.turn)%S.players.length];mailPlayers(g,[a.id],'EMPIRE: your turn in '+g.name,'Hi {name}, it is your turn in '+g.name+' ('+per+' '+S.year+'). You have '+left+'.');
      sendTeams('🔥 EMPIRE — '+g.name+': '+a.name+"'s turn ("+per+' '+S.year+'), '+left+' to play.');}}
  else if(S.screen==='final'){const w=S.players.slice().sort((a,b)=>G.netWorth(b)-G.netWorth(a))[0];
    mailPlayers(g,S.players.map(p=>p.id),'EMPIRE: '+g.name+' is over','Hi {name}, '+g.name+' has finished. '+(w?w.name+' wins.':'')+' Open the game to see the final standings and what drove each result.');
    sendTeams('🏆 EMPIRE — '+g.name+' is over. '+(w?w.name+' wins!':''));}}
function remind(g){if(g.paused||!g.sum||g.sum.screen!=='act'||!g.deadline||g.status!=='active')return;const key=g.stage;if(g.reminded===key)return;
  const left=g.deadline-Date.now();if(left>Math.min(6*H,g.cfg.turnH*H*0.25))return;g.reminded=key;save('game',g.id);
  const ids=g.sum.simul?g.sum.pending:[g.sum.actor].filter(i=>i>=0);if(!ids.length)return;
  mailPlayers(g,ids,'EMPIRE: '+hrs(left)+' left in '+g.name,'Hi {name}, your turn in '+g.name+' ends in '+hrs(left)+'. If you do not play, it ends automatically.');
  sendTeams('⏰ EMPIRE — '+g.name+': still waiting on '+ids.map(i=>g.players[i].name).join(', ')+' — '+hrs(left)+' left.');}

// ---------- arena: daily rewards, flash deals, auctions, rank alerts ----------
const dayOf=ts=>new Date(ts-6*H).toISOString().slice(0,10);// Mountain time-ish day
function daily(u){const today=dayOf(Date.now());if(u.lastDay===today)return;const yest=dayOf(Date.now()-24*H);u.streak=u.lastDay===yest?(u.streak||0)+1:1;u.lastDay=today;save('user',u.id);
  const bonus=Math.min(15*K_,2*K_*u.streak);for(const g of mem.game.values()){if(g.status!=='active'||g.lesson||!g.cfg||g.cfg.mode!=='advanced')continue;const pid=pidIn(g,u);if(pid<0)continue;
    withGame(g,S=>{S.players[pid].cash+=bonus;(S.players[pid].advNews=S.players[pid].advNews||[]).unshift('Daily login bonus: $'+Math.round(bonus/1000)+'k (streak '+u.streak+')')})}}
const K_=1000;
let REAL_RATE=null;async function fetchRate(){try{const r=await fetch('https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1');const j=await r.json();const v=parseFloat(j.observations[0].V39079.v);if(v>0)REAL_RATE=v}catch(e){}}
setTimeout(fetchRate,5000);setInterval(fetchRate,12*H);
function arenaTick(g,now){if(REAL_RATE!=null&&g.status==='active'&&g.cfg&&g.cfg.mode==='advanced'&&g.realRate!==REAL_RATE){g.realRate=REAL_RATE;withGame(g,S=>{S.realRate=REAL_RATE})}if(g.status!=='active'||g.paused||g.lesson||!g.cfg||g.cfg.mode!=='advanced')return;
  if(g.flash&&g.flash.until<now){g.flash=null;save('game',g.id)}
  if(!g.flash&&Math.random()<1/(16*60)){G.loadS(g.S);g.flash={deal:G.funDealMake(),until:now+2*H};save('game',g.id);sendTeams('⚡ EMPIRE — '+g.name+': flash deal! A level '+g.flash.deal.level+' '+g.flash.deal.name+' for $'+Math.round(g.flash.deal.price/1000)+'k. First to grab it in the next 2 hours wins.')}
  if(g.auction&&g.auction.until<now){const a=g.auction;g.auction=null;withGame(g,()=>{G.funAuctionSettle(a)})}
  if(!g.auction&&Math.random()<1/(20*60)){G.loadS(g.S);const a={deal:G.funDealMake(),until:now+6*H,bids:[]};a.deal.price=Math.round(a.deal.value*.4/K_)*K_;G.funBotBids(a);g.auction=a;save('game',g.id);
    sendTeams('🔨 EMPIRE — '+g.name+': live auction for a level '+a.deal.level+' '+a.deal.name+'. Bidding closes in 6 hours.')}}
function rankAlerts(g,before){const after=(g.sum&&g.sum.board||[]).map(r=>r.name);if(!before||before.length!==after.length)return;const today=dayOf(Date.now());
  after.forEach((nm,newIdx)=>{const oldIdx=before.indexOf(nm);if(oldIdx<0||newIdx>=oldIdx)return;before.slice(0,oldIdx).filter(x=>after.indexOf(x)>newIdx).forEach(passed=>{
    const pl=g.players.find(p=>p.name===passed&&!p.bot);const u=pl&&mem.user.get(pl.uid);if(!u||u.rankDay===today||u.notify===false)return;u.rankDay=today;save('user',u.id);
    sendEmail(u.email,'EMPIRE: '+nm+' just passed you in '+g.name,'Hi '+u.name+', '+nm+' just moved ahead of you in '+g.name+'. Time to fight back!')})})}

// ---------- accounts ----------
const hashPw=(pw,salt=crypto.randomBytes(16).toString('hex'))=>salt+':'+crypto.scryptSync(String(pw),salt,64).toString('hex');
function checkPw(pw,stored){const[salt,h]=String(stored||'').split(':');if(!salt||!h)return false;const a=Buffer.from(h,'hex'),b=crypto.scryptSync(String(pw),salt,64);return a.length===b.length&&crypto.timingSafeEqual(a,b)}
const pub=u=>u&&{id:u.id,email:u.email,name:u.name,age:u.age||0,isAdmin:!!u.isAdmin,isCoach:!!(u.isCoach||u.isAdmin),mustChange:!!u.mustChange,notify:u.notify!==false,career:u.career||null,trophies:(u.trophies||[]).slice(-20),streak:u.streak||0,phone:u.phone||''};
const findEmail=e=>[...mem.user.values()].find(u=>u.email===String(e||'').toLowerCase().trim());
const validPw=p=>typeof p==='string'&&p.length>=8&&p.length<=200;
function cookieOf(req){const m=/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie||'');return m?m[1]:null}
function userOf(req){const t=cookieOf(req);const s=t&&mem.session.get(t);if(!s)return null;const u=mem.user.get(s.uid);return u&&!u.disabled?u:null}
function newSession(res,req,u){const t=crypto.randomBytes(32).toString('hex');mem.session.set(t,{uid:u.id,created:Date.now()});save('session',t);
  const secure=(req.headers['x-forwarded-proto']||'').includes('https')?'; Secure':'';
  res.setHeader('Set-Cookie','sid='+t+'; HttpOnly; Path=/; SameSite=Lax; Max-Age=31536000'+secure);}
const fails=new Map();
const tooMany=ip=>{const f=fails.get(ip);return f&&f.n>=10&&Date.now()-f.t<15*60e3};
const noteFail=ip=>{const f=fails.get(ip);if(!f||Date.now()-f.t>15*60e3)fails.set(ip,{n:1,t:Date.now()});else f.n++};

// ---------- games ----------
const seen={};// gameId -> {pid:lastSeen}
function summarize(g){G.loadS(g.S);const S=G.getS();const n=S.players.length;const a=S.players[(S.first+S.turn)%n];
  const simAct=S.simul&&S.screen==='act';g.sum={screen:S.screen,year:S.year,rounds:S.rounds,timescale:S.timescale||'year',simul:!!S.simul,actor:S.screen==='act'&&a&&!S.simul?a.id:-1,pending:simAct?S.players.filter(p=>!p.turnDone&&!p.bot).map(p=>p.id):[],
    board:S.players.map(p=>({name:p.name,nw:G.netWorth(p)})).sort((x,y)=>y.nw-x.nw)};}
function stepKey(S){return S.year+'|'+S.screen+'|'+(S.screen==='act'?S.turn:'')}
function withGame(g,fn){
  G.loadS(g.S);const before=stepKey(G.getS());
  try{fn(G.getS())}catch(e){console.error('game',g.id,'action error',e.message)}
  try{for(let i=0;i<8;i++){if(!G.getS()||!G.botPass())break}}catch(e){console.error('game',g.id,'bot error',e.message)}
  const S=G.getS();if(!S)return;g.S=G.dumpS();
  const key=stepKey(S);
  const prevBoard=(g.sum&&g.sum.board||[]).map(r=>r.name);const changed=key!==before||!g.deadline;if(changed){g.ready={};g.stage=key;g.deadline=Date.now()+H*(S.screen==='act'?g.cfg.turnH:g.cfg.phaseH)}
  if(S.screen==='final'&&g.status!=='done'){g.status='done';g.deadline=0;career(g,S)}
  g.updated=Date.now();summarize(g);save('game',g.id);if(changed&&g.sum.screen==='market')rankAlerts(g,prevBoard);if(changed&&(S.screen==='act'||S.screen==='final'))notifyStep(g,S);
}
function career(g,S){if(g.lesson){g.lessonResult=G.lessonResult();return}const board=S.players.map(p=>({p,nw:G.netWorth(p)})).sort((a,b)=>b.nw-a.nw);
  board.forEach((r,rank)=>{const pl=g.players[r.p.id];const u=pl&&!pl.bot&&mem.user.get(pl.uid);if(!u)return;const c=u.career=u.career||{games:0,wins:0,best:0,badges:{}};
    c.games++;if(rank===0)c.wins++;c.best=Math.max(c.best,r.nw);Object.keys(r.p.ach||{}).forEach(k=>c.badges[k]=1);save('user',u.id)});}
function autoStep(g){
  withGame(g,S=>{const A=G.ACT;
    if(S.screen==='act'&&S.simul){let pend=S.players.filter(p=>!p.turnDone).map(p=>p.id);g.missed=g.missed||{};pend.forEach(id=>{const q=S.players[id];if(q.bot)return;g.missed[id]=(g.missed[id]||0)+1;if(q.autopilot){S._cur=id;try{G.autoPlay(q)}catch(e){console.error('autopilot',e.message)}}});if(!pend.length){S.players[0].turnDone=false;pend=[0]}pend.forEach(id=>{S._cur=id;A.endTurn(id)});delete S._cur}
    else if(S.screen==='act'){const a=S.players[(S.first+S.turn)%S.players.length];if(!a.bot){g.missed=g.missed||{};g.missed[a.id]=(g.missed[a.id]||0)+1;if(a.autopilot)try{G.autoPlay(a)}catch(e){}}A.endTurn(a.id)}
    else if(S.screen==='election')A.countVotes(0);
    else if(S.screen==='renegotiate')A.renegotiateDone(0);
    else if(S.screen!=='final')A.advance(0);
  });
}
function tick(){const now=Date.now();
  for(const g of mem.game.values())if(g.status==='active'&&!g.paused&&g.deadline&&now>=g.deadline){const k=g.sum&&g.sum.screen+g.sum.year+g.sum.actor;autoStep(g);
    if(g.status==='active'&&g.deadline<=now)g.deadline=now+H*g.cfg.phaseH;// never spin on a stuck step
  }
  for(const g of mem.game.values()){remind(g);digest(g);arenaTick(g,now)}}
function digest(g){if(g.status!=='active'||!g.sum||!g.sum.board)return;const now=Date.now();if(now-(g.digestAt||g.created)<7*24*H)return;
  const prev=g.lastBoard||{};const per=g.sum.timescale==='month'?'Month':'Year';const k=v=>'$'+Math.round(v/1000)+'k';
  const lines=g.sum.board.map((r,i)=>{const d=prev[r.name]!=null?r.nw-prev[r.name]:null;return (i+1)+'. '+r.name+' — '+k(r.nw)+(d!=null?' ('+(d>=0?'+':'−')+k(Math.abs(d))+' this week)':'')});
  let mover=null;g.sum.board.forEach(r=>{if(prev[r.name]!=null){const d=r.nw-prev[r.name];if(!mover||d>mover.d)mover={n:r.name,d}}});
  const text=g.name+' weekly update — now at '+per+' '+g.sum.year+' of '+g.sum.rounds+'.\n\n'+lines.join('\n')+(mover&&mover.d>0?'\n\nBiggest gain this week: '+mover.n+' (+'+k(mover.d)+').':'');
  mailPlayers(g,g.players.map((_,i)=>i),'EMPIRE weekly: '+g.name,text);sendTeams('📊 EMPIRE weekly — '+g.name+': '+lines.slice(0,3).join(' · '));
  if(mover&&mover.d>0){const pl=g.players.find(p=>p.name===mover.n);const pid=g.players.indexOf(pl);if(pl&&!pl.bot){const u=mem.user.get(pl.uid);if(u){(u.trophies=u.trophies||[]).push({name:'Weekly champion',game:g.name,date:dayOf(now)});save('user',u.id)}}
    if(pid>=0)withGame(g,S=>{S.players[pid].cash+=20*K_;(S.players[pid].advNews=S.players[pid].advNews||[]).unshift('🏆 Weekly champion: +$20k')});sendTeams('🏆 EMPIRE — '+g.name+' weekly champion: '+mover.n+' (+'+k(mover.d)+' this week)');}
  g.digestAt=now;g.lastBoard={};g.sum.board.forEach(r=>g.lastBoard[r.name]=r.nw);save('game',g.id);}
setInterval(tick,60e3);
function pidIn(g,u){return u?g.players.findIndex(p=>p.uid===u.id||(p.mates||[]).includes(u.id)):-1}
function gameCard(g,u){const me=pidIn(g,u);const s=g.sum||{};
  return{id:g.id,name:g.name,status:g.status,players:g.players.map(p=>p.bot?'🤖 '+p.name+' ('+({easy:'Easy',normal:'Normal',hard:'Ruthless'}[p.diff])+')':p.name),you:me,year:s.year,rounds:s.rounds,timescale:s.timescale,screen:s.screen,
    actor:s.actor,actorName:s.actor>=0?g.players[s.actor]?.name:'',yourTurn:me>=0&&(s.actor===me||(s.simul&&(s.pending||[]).includes(me))),simul:!!s.simul,pendingNames:(s.pending||[]).map(i=>g.players[i]&&g.players[i].name),myNote:me>=0?((g.notes||{})[me]||[]).slice(-1)[0]||null:null,deadline:g.deadline,clock:g.cfg.clockLabel||g.cfg.pace,mode:g.cfg.mode||'basic',early:g.cfg.early!==false,
    paused:!!g.paused,lesson:g.lesson?{name:G.LESSONS[g.lesson].name,goal:G.LESSONS[g.lesson].goal,result:g.lessonResult||null}:null,missed:me>=0?((g.missed||{})[me]||0):0,board:s.board||[],chatN:(g.chat||[]).length,needsReady:me>=0&&s.screen!=='act'&&s.screen!=='final'&&!(g.ready||{})[me],created:g.created}}

// ---------- http ----------
function send(res,code,type,b){res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(b)}
const json=(res,o,code=200)=>send(res,code,'application/json',JSON.stringify(o));
function readBody(req){return new Promise(r=>{let d='';req.on('data',c=>{d+=c;if(d.length>2e5)req.destroy()});req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch(e){r({})}})})}
const server=http.createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://x');const P=u.pathname;const M=req.method;
  if(P==='/'||P==='/index.html'){send(res,200,'text/html; charset=utf-8',CLIENT_HTML);return}
  if(P==='/manifest.webmanifest'){send(res,200,'application/manifest+json',JSON.stringify({name:'EMPIRE — DFP Business Challenge',short_name:'EMPIRE',start_url:'/',display:'standalone',background_color:'#111111',theme_color:'#111111',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}));return}
  if(P==='/icon-192.png'||P==='/icon-512.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=604800'});res.end(Buffer.from(ICONS[P.slice(6,9)],'base64'));return}
  if(P==='/sw.js'){send(res,200,'text/javascript',"self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>self.clients.claim());self.addEventListener('fetch',e=>{});self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.title||'EMPIRE',{body:d.body||'',icon:'/icon-192.png',badge:'/icon-192.png',data:d.url||'/'}))});self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data||'/'))});");return}
  if(P==='/healthz'){json(res,{ok:true,store:backend.name});return}
  if(!P.startsWith('/api/')){send(res,404,'text/plain','Not found');return}
  if(M==='POST'&&!(req.headers['content-type']||'').includes('application/json')){json(res,{error:'Bad request'},400);return}
  tick();
  const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
  const me=userOf(req);const b=M==='POST'?await readBody(req):{};
  // --- account endpoints
  if(P==='/api/me'){json(res,{user:pub(me),setup:mem.user.size===0,adminEmailHint:mem.user.size===0&&!!ADMIN_EMAIL});return}
  if(P==='/api/setup'&&M==='POST'){
    if(mem.user.size>0){json(res,{error:'Setup is already done. Sign in instead.'});return}
    const email=String(b.email||'').toLowerCase().trim();
    if(ADMIN_EMAIL&&email!==ADMIN_EMAIL){json(res,{error:'Only the administrator email set on the server can do first-time setup.'});return}
    if(!/^\S+@\S+\.\S+$/.test(email)||!validPw(b.password)){json(res,{error:'Enter a valid email and a password of at least 8 characters.'});return}
    const nu={id:1,email,name:String(b.name||'Admin').trim().slice(0,20)||'Admin',age:Math.round(+b.age||0),hash:hashPw(b.password),isAdmin:true,created:Date.now()};
    mem.user.set(1,nu);save('user',1);newSession(res,req,nu);json(res,{user:pub(nu)});return}
  if(P==='/api/login'&&M==='POST'){
    if(tooMany(ip)){json(res,{error:'Too many attempts. Wait 15 minutes and try again.'});return}
    const x=findEmail(b.email);
    if(!x||x.disabled||!checkPw(b.password,x.hash)){noteFail(ip);json(res,{error:'Email or password is incorrect.'});return}
    newSession(res,req,x);json(res,{user:pub(x)});return}
  if(P==='/api/logout'&&M==='POST'){const t=cookieOf(req);if(t){mem.session.delete(t);backend.del('session',t)}res.setHeader('Set-Cookie','sid=; Path=/; Max-Age=0');json(res,{ok:true});return}
  if(!me){json(res,{error:'Please sign in.',auth:false},401);return}
  if(P==='/api/password'&&M==='POST'){
    if(!me.mustChange&&!checkPw(b.old,me.hash)){json(res,{error:'Your current password is incorrect.'});return}
    if(!validPw(b.password)){json(res,{error:'New password must be at least 8 characters.'});return}
    me.hash=hashPw(b.password);me.mustChange=false;save('user',me.id);json(res,{user:pub(me)});return}
  if(P==='/api/profile'&&M==='POST'){const nm=String(b.name||'').trim().slice(0,20);if(nm)me.name=nm;const a=Math.round(+b.age||0);if(a===0||(a>=5&&a<=99))me.age=a;if(typeof b.notify==='boolean')me.notify=b.notify;if(typeof b.phone==='string'){const ph=b.phone.replace(/[^\d+]/g,'');me.phone=ph.length>=10?(ph.startsWith('+')?ph:'+1'+ph.slice(-10)):''}save('user',me.id);json(res,{user:pub(me)});return}
  // --- admin: users
  if(P==='/api/users'&&M==='GET'){if(!me.isAdmin&&!me.isCoach){json(res,{error:'Admins only.'},403);return}
    json(res,{users:[...mem.user.values()].filter(x=>!x.disabled).map(pub)});return}
  if(P==='/api/users'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}
    const email=String(b.email||'').toLowerCase().trim();
    if(!/^\S+@\S+\.\S+$/.test(email)){json(res,{error:'Enter a valid email.'});return}
    if(findEmail(email)){json(res,{error:'That email already has an account.'});return}
    if(!validPw(b.password)){json(res,{error:'Temporary password must be at least 8 characters.'});return}
    const id=nextId(mem.user);const nu={id,email,name:String(b.name||'').trim().slice(0,20)||email.split('@')[0],age:Math.round(+b.age||0),hash:hashPw(b.password),isAdmin:!!b.isAdmin,isCoach:!!b.isCoach,mustChange:true,created:Date.now()};
    mem.user.set(id,nu);save('user',id);json(res,{user:pub(nu)});return}
  let m=/^\/api\/users\/(\d+)\/(reset|remove)$/.exec(P);
  if(m&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}
    const x=mem.user.get(+m[1]);if(!x){json(res,{error:'No such user.'});return}
    if(m[2]==='reset'){if(!validPw(b.password)){json(res,{error:'Temporary password must be at least 8 characters.'});return}x.hash=hashPw(b.password);x.mustChange=true;}
    else{if(x.id===me.id){json(res,{error:'You cannot remove yourself.'});return}x.disabled=true;}
    for(const[t,s]of mem.session)if(s.uid===x.id){mem.session.delete(t);backend.del('session',t)}
    save('user',x.id);json(res,{ok:true});return}
  // --- games
  if(P==='/api/games'&&M==='GET'){const list=[...mem.game.values()].filter(g=>me.isAdmin||me.isCoach&&!g.lesson||pidIn(g,me)>=0).sort((a,b)=>b.created-a.created).map(g=>gameCard(g,me));
    json(res,{games:list,clocks:CLOCKS,lessons:Object.fromEntries(Object.entries(G.LESSONS).map(([k,v])=>[k,{name:v.name,goal:v.goal}]))});return}
  if(P==='/api/lessons'&&M==='POST'){const k=String(b.key||'');if(!G.LESSONS[k]){json(res,{error:'Unknown lesson.'});return}
    G.newGame([me.name],[me.age||0],G.LESSONS[k].rounds,0,[],'year');G.getS().simul=true;G.lessonSetup(k);const id=nextId(mem.game);
    const g={id,name:'Lesson: '+G.LESSONS[k].name,lesson:k,status:'active',created:Date.now(),createdBy:me.id,players:[{uid:me.id,name:me.name,age:me.age||0}],cfg:{clock:'lesson',clockLabel:'Practice — moves on when you are ready',roundH:24*7,turnH:24*7,phaseH:24*7,early:true,mode:'advanced'},S:G.dumpS(),ready:{},deadline:0};
    mem.game.set(id,g);withGame(g,()=>{});json(res,{game:gameCard(g,me)});return}
  if(P==='/api/export.csv'){if(!me.isAdmin&&!me.isCoach){json(res,{error:'Coaches only.'},403);return}
    const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const rows=[['Player','Email','Game','Status','Rank','Players','Net worth','Quiz correct','Quiz answered','Missed turns','Badges','Coach notes','Last updated']];
    for(const g of mem.game.values()){if(g.lesson)continue;G.loadS(g.S);const S=G.getS();const board=S.players.map(p=>p.id).sort((a,b)=>G.netWorth(S.players[b])-G.netWorth(S.players[a]));
      g.players.forEach((pl,i)=>{if(pl.bot)return;const u=mem.user.get(pl.uid);const p=S.players[i];rows.push([pl.name,u?u.email:'',g.name,g.status,board.indexOf(i)+1,S.players.length,Math.round(G.netWorth(p)),p.quizOK||0,p.quizN||0,(g.missed||{})[i]||0,Object.keys(p.ach||{}).length,((g.notes||{})[i]||[]).length,new Date(g.updated||g.created).toISOString().slice(0,10)])})}
    for(const g of mem.game.values())if(g.lesson){const pl=g.players[0];const u=mem.user.get(pl.uid);rows.push([pl.name,u?u.email:'',g.name,g.lessonResult?(g.lessonResult.passed?'lesson passed':'lesson not passed'):'lesson in progress','',1,'','','','','','',new Date(g.updated||g.created).toISOString().slice(0,10)])}
    res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="EMPIRE training records.csv"','Cache-Control':'no-store'});res.end('\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'));return}
  if(P==='/api/push/key'){const k=mem.config.get('vapid');json(res,{key:webpush&&k?k.publicKey:null});return}
  if(P==='/api/push/sub'&&M==='POST'){const sub=b.sub;if(!sub||!sub.endpoint){json(res,{error:'Bad subscription'});return}me.pushSubs=(me.pushSubs||[]).filter(x=>x.endpoint!==sub.endpoint).concat([sub]).slice(-5);save('user',me.id);sendPush(me,'Notifications on','You will get a ping here when it is your turn.');json(res,{ok:true});return}
  if(P==='/api/games/import'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}const d=b.game;if(!d||typeof d.S!=='string'||!Array.isArray(d.players)){json(res,{error:'That is not an EMPIRE backup file.'});return}
    try{G.loadS(d.S)}catch(e){json(res,{error:'Backup is damaged.'});return}const id=nextId(mem.game);const g=Object.assign({},d,{id,name:(d.name||'Game')+' (restored)',created:Date.now()});mem.game.set(id,g);summarize(g);save('game',id);json(res,{game:gameCard(g,me)});return}
  if(P==='/api/league'){const pts=[10,6,4,2,1];const T={};for(const g of mem.game.values()){if(g.status!=='done'||g.lesson||!g.sum||!g.sum.board)continue;
      g.sum.board.forEach((r,i)=>{const pl=g.players.find(x=>x.name===r.name);if(!pl||pl.bot)return;const u=mem.user.get(pl.uid);if(!u)return;const e=T[u.id]=T[u.id]||{name:u.name,points:0,games:0,wins:0};e.points+=pts[i]||0;e.games++;if(i===0)e.wins++})}
    json(res,{league:Object.values(T).sort((a,b)=>b.points-a.points)});return}
  if(P==='/api/games'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Only an admin can create games.'},403);return}
    const uids=[...new Set((Array.isArray(b.uids)?b.uids:[]).map(Number))].filter(id=>mem.user.has(id)).slice(0,10);
    if(uids.length<1){json(res,{error:'Pick at least one human player.'});return}
    const clk=CLOCKS[b.clock]?b.clock:'day-month';let roundH=CLOCKS[clk].roundH;if(clk==='custom')roundH=Math.max(.02,Math.min(24*60,+b.roundH||24));const players=uids.map(id=>{const x=mem.user.get(id);return{uid:id,name:x.name,age:x.age||0}});
    const bots=(Array.isArray(b.bots)?b.bots:[]).filter(x=>['easy','normal','hard'].includes(x)).slice(0,Math.max(0,10-players.length));
    const used=new Set(players.map(p=>p.name.toLowerCase()));const pool=G.BOT_NAMES.filter(n=>!used.has(n.toLowerCase()));
    bots.forEach((d,i)=>players.push({uid:null,bot:true,diff:d,name:pool[i%pool.length]||('Bot '+(i+1)),age:30+Math.floor(Math.random()*20),style:(()=>{const pool=d==='hard'?['builder','financier']:d==='normal'?['builder','tycoon','financier','landlord']:G.STYLE_KEYS;const ok=pool.filter(x=>G.STYLE_KEYS.includes(x));const arr=ok.length?ok:G.STYLE_KEYS;return arr[Math.floor(Math.random()*arr.length)]})()}));
    const ts=CLOCKS[clk].ts||(b.timescale==='month'?'month':'year');const r=Math.round(+b.rounds||0);
    G.newGame(players.map(p=>p.name),players.map(p=>p.age),r>0?r:0,0,[],ts);G.getS().simul=b.simul!==false;players.forEach((pl,i)=>{if(pl.bot){const q=G.getS().players[i];q.bot=true;q.botDiff=pl.diff;q.botStyle=pl.style}});G.getS().adv=b.mode==='advanced';G.getS().help=['off','fade','always'].includes(b.help)?b.help:'fade';G.getS().scen=['recession','boom','highrates','labour','techboom'].includes(b.scen)?b.scen:'none';
    const id=nextId(mem.game);const g={id,name:String(b.name||'').trim().slice(0,40)||('Game '+id),status:'active',created:Date.now(),createdBy:me.id,players,
      cfg:{clock:clk,clockLabel:clk==='custom'?('1 game '+ts+' every '+(roundH>=24?Math.round(roundH/24*10)/10+' days':roundH>=1?Math.round(roundH*10)/10+' hours':Math.max(1,Math.round(roundH*60))+(Math.round(roundH*60)<=1?' minute':' minutes'))+' (real time)'):CLOCKS[clk].label,roundH,turnH:Math.max(roundH*.6,4/60),phaseH:Math.max(roundH*.1,1.5/60),early:b.early!==false,mode:b.mode==='advanced'?'advanced':'basic'},S:G.dumpS(),ready:{},deadline:0};
    mem.game.set(id,g);withGame(g,()=>{});json(res,{game:gameCard(g,me)});return}
  m=/^\/api\/games\/(\d+)\/(state|act|ready|advance|delete|chat|pause|addplayer|addmate|report|note|box|flash|bid|react|backup|admin)$/.exec(P);
  if(m){const g=mem.game.get(+m[1]);const pid=g?pidIn(g,me):-1;
    if(!g||(pid<0&&!me.isAdmin&&!me.isCoach)){json(res,{error:'Game not found.'},404);return}
    const op=m[2];
    if(op==='state'){if(pid<0){json(res,{error:'You are not a player in this game.'});return}
      (seen[g.id]=seen[g.id]||{})[pid]=Date.now();const now=Date.now();daily(me);
      const online=g.players.map((_,i)=>now-((seen[g.id]||{})[i]||0)<20000);
      send(res,200,'application/json','{"pid":'+pid+',"admin":'+!!me.isAdmin+',"name":'+JSON.stringify(g.name)+',"status":"'+g.status+'","deadline":'+(g.deadline||0)+
        ',"ready":'+JSON.stringify(g.ready||{})+',"online":'+JSON.stringify(online)+',"pace":'+JSON.stringify(g.cfg)+',"chat":'+JSON.stringify((g.chat||[]).slice(-80))+',"streak":'+(me.streak||0)+',"boxReady":'+(((me.box||{})[g.id])!==dayOf(now))+',"flash":'+JSON.stringify(g.flash||null)+',"auction":'+JSON.stringify(g.auction||null)+',"S":'+g.S+'}');return}
    if(op==='backup'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="EMPIRE backup - '+String(g.name).replace(/[^\w -]/g,'')+'.json"','Cache-Control':'no-store'});res.end(JSON.stringify(g));return}
    if(op==='report'){if(!me.isAdmin&&!me.isCoach){json(res,{error:'Admins only.'},403);return}G.loadS(g.S);const S=G.getS();const now=Date.now();
      json(res,{id:g.id,name:g.name,rows:S.players.map((p,i)=>({name:p.name,bot:!!p.bot,nw:G.netWorth(p),cash:Math.round(p.cash),debt:Math.round(p.loans.reduce((s,l)=>s+l.bal,0)),biz:p.bizzes.length,credit:p.credit||null,quiz:(p.quizOK||0)+'/'+(p.quizN||0),missed:(g.missed||{})[i]||0,autopilot:!!p.autopilot,lastSeen:(seen[g.id]||{})[i]||0,ach:Object.keys(p.ach||{}).length,help:p.helpUses||0,helpLate:((p.helpByStage||{})[2]||0)+((p.helpByStage||{})[0]||0),notes:(g.notes||{})[i]||[],
        hist:(S.nwHistory||[]).map(h=>h.vals[i]||0)}))});return}
    if(M!=='POST'){json(res,{error:'Bad request'},400);return}
    if(op==='note'&&M==='POST'){if(!me.isAdmin&&!me.isCoach){json(res,{error:'Coaches only.'},403);return}const np=+b.pid,txt=String(b.text||'').trim().slice(0,600);if(!g.players[np]||!txt){json(res,{error:'Nothing to save.'});return}
      g.notes=g.notes||{};(g.notes[np]=g.notes[np]||[]).push({by:me.name,text:txt,t:Date.now()});save('game',g.id);mailPlayers(g,[np],'EMPIRE: a note from '+me.name,'Hi {name}, '+me.name+' left you a coaching note in '+g.name+':\n\n'+txt);json(res,{ok:true});return}
    if(op==='admin'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}
      if(b.op==='cash'){const amt=Math.round(+b.amt)||0,tp=+b.pid;withGame(g,S=>{if(S.players[tp]){S.players[tp].cash+=amt;(S.players[tp].advNews=S.players[tp].advNews||[]).unshift('Admin adjustment: '+(amt>=0?'+':'')+'$'+Math.round(amt/1000)+'k')}});json(res,{ok:true});return}
      if(b.op==='ff'){const n=Math.max(1,Math.min(60,Math.round(+b.n)||1));let steps=0;G.loadS(g.S);const target=G.getS().year+n;while(g.status==='active'&&steps++<n*12){G.loadS(g.S);if(G.getS().year>=target)break;autoStep(g)}json(res,{ok:true,year:g.sum.year});return}
      json(res,{error:'Unknown tool.'});return}
    if(op==='pause'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}if(g.paused){g.paused=false;g.deadline=Date.now()+(g.pausedLeft||H)}else{g.paused=true;g.pausedLeft=Math.max(H,(g.deadline||0)-Date.now())}save('game',g.id);json(res,{game:gameCard(g,me)});return}
    if(op==='addplayer'&&M==='POST'){if(!me.isAdmin||g.status!=='active'){json(res,{error:'Admins only.'},403);return}const u=mem.user.get(+b.uid);if(!u||pidIn(g,u)>=0||g.players.length>=10){json(res,{error:'Cannot add that player.'});return}
      G.newGame([u.name],[u.age||0],1,0,[],g.sum.timescale);const np=JSON.parse(G.dumpS()).players[0];G.loadS(g.S);const S=G.getS();np.id=S.players.length;
      const nws=S.players.map(p=>G.netWorth(p)).sort((a,b)=>a-b);const med=nws[Math.floor(nws.length/2)]||0;np.cash+=Math.max(0,Math.round((med-np.cash)*.5));S.players.push(np);(S.nwHistory||[]).forEach(h=>h.vals.push(0));
      g.players.push({uid:u.id,name:u.name,age:u.age||0});g.S=G.dumpS();summarize(g);save('game',g.id);json(res,{game:gameCard(g,me)});return}
    if(op==='addmate'&&M==='POST'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}const u=mem.user.get(+b.uid),pl=g.players[+b.pid];if(!u||!pl||pl.bot||pidIn(g,u)>=0){json(res,{error:'Cannot add that teammate.'});return}
      pl.mates=pl.mates||[];pl.mates.push(u.id);save('game',g.id);json(res,{game:gameCard(g,me)});return}
    if(op==='delete'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}mem.game.delete(g.id);backend.del('game',g.id);json(res,{ok:true});return}
    if(op==='advance'){if(!me.isAdmin){json(res,{error:'Admins only.'},403);return}if(g.status==='active')autoStep(g);json(res,{game:gameCard(g,me)});return}
    if(g.status!=='active'||pid<0){json(res,{ok:false});return}
    if(op==='box'){if(g.status!=='active'||pid<0||!g.cfg||g.cfg.mode!=='advanced'){json(res,{ok:false});return}const today=dayOf(Date.now());me.box=me.box||{};if(me.box[g.id]===today){json(res,{error:'Already opened today.'});return}
      me.box[g.id]=today;save('user',me.id);let msg='';withGame(g,()=>{msg=G.funBox(pid)});json(res,{msg});return}
    if(op==='flash'){const f=g.flash;if(!f||f.until<Date.now()||g.status!=='active'){json(res,{error:'That deal is gone.'});return}let ok=false;withGame(g,()=>{ok=G.funFlashBuy(pid,f.deal)});if(ok)g.flash=null,save('game',g.id);json(res,ok?{ok:true}:{error:'Could not buy it (cash, or you already own that type).'});return}
    if(op==='bid'){const a=g.auction;const amt=Math.round(+b.amt);if(!a||a.until<Date.now()){json(res,{error:'Auction closed.'});return}const top=Math.max(a.deal.price,...a.bids.map(x=>x.amt));
      if(!(amt>=Math.max(a.deal.price,a.bids.length?top*1.05:a.deal.price))){json(res,{error:'Bid must beat the top bid by 5%.'});return}G.loadS(g.S);if(G.getS().players[pid].cash<amt){json(res,{error:'Not enough cash.'});return}
      a.bids.push({pid,amt});G.funBotBids(a);if(a.until-Date.now()<10*60e3)a.until=Date.now()+10*60e3;save('game',g.id);json(res,{ok:true});return}
    if(op==='react'){const ch=g.chat||[];const c=ch[Math.max(0,ch.length-80)+(+b.i)]||null;const em=String(b.emoji||'');if(!c||!['🔥','😂','💀','👏','😱'].includes(em)){json(res,{ok:false});return}
      c.r=c.r||{};const arr=c.r[em]=c.r[em]||[];const j=arr.indexOf(pid);if(j>=0)arr.splice(j,1);else arr.push(pid);save('game',g.id);json(res,{ok:true});return}
    if(op==='chat'){const txt=String(b.text||'').trim().slice(0,500);if(!txt||pid<0){json(res,{ok:false});return}g.chat=g.chat||[];g.chat.push({t:Date.now(),pid,name:g.players[pid].name,text:txt});if(g.chat.length>300)g.chat.splice(0,g.chat.length-300);save('game',g.id);json(res,{ok:true});return}
    if(op==='ready'){g.ready=g.ready||{};g.ready[pid]=true;save('game',g.id);
      if(g.cfg.early!==false&&g.sum.screen!=='act'&&g.players.every((pl,i)=>pl.bot||g.ready[i]))autoStep(g);json(res,{ok:true});return}
    if(op==='act'){const fn=String(b.fn||'');if(!G.ACT[fn]||BLOCKED[fn]){json(res,{ok:false});return}
      let apid=pid;if(HOSTONLY[fn]){if(!me.isAdmin){json(res,{ok:false});return}apid=0}
      if(fn==='endTurn'&&g.cfg.early===false&&g.sum.simul&&g.sum.screen==='act'&&g.sum.pending.length===1&&g.sum.pending[0]===pid){G.loadS(g.S);const S=G.getS();S.players[pid].turnDone=true;g.S=G.dumpS();summarize(g);save('game',g.id);json(res,{ok:true});return}
      withGame(g,S=>{if(S.simul&&!HOSTONLY[fn])S._cur=apid;try{G.ACT[fn](apid,...(Array.isArray(b.args)?b.args.slice(0,8):[]))}finally{delete S._cur}});json(res,{ok:true});return}
  }
  json(res,{error:'Not found'},404);
}catch(e){console.error('request error',e);try{json(res,{error:'Server error'},500)}catch(_){}}});
async function boot(){await initStore();initPush();
  for(const g of mem.game.values())if(g.status==='active'&&g.deadline&&g.deadline<Date.now())g.deadline=Date.now()+H*g.cfg.phaseH/2;// woke up late: give a grace window
  server.listen(PORT,'0.0.0.0',()=>console.log('\n  EMPIRE server running on port '+PORT+' — storage: '+backend.name+'\n'));}
if(require.main===module)boot();else module.exports={boot,server,mem,G,tick};
