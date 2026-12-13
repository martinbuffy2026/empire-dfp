// Rebuilds empire-server.js from empire3.html (the complete game).
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../empire.html','utf8');
const MARK='/* ===================== NETWORK';
const js=html.split('<script>')[1].split('</script>')[0];
const pre=js.slice(0,js.indexOf(MARK));
// ---- ENGINE: game logic only, host-only checks become "pid 0" (server maps the real host to 0)
let ENGINE=pre.replace(/!isHost\(\)/g,'(pid!==0)')+
 "\nvar EMPIRE_API={newGame,suggestedRounds,ACT,getS:()=>S,setS:v=>{S=v},netWorth,botPass,funBox,funDealMake,funFlashBuy,funAuctionSettle,funBotBids,autoPlay,lessonSetup,lessonResult,LESSONS,BOT_NAMES,STYLE_KEYS,loadS:s=>{S=JSON.parse(s)},dumpS:()=>JSON.stringify(S)};\n";
// ---- CLIENT: full game + networked overlay
let CLIENT=html
 .replace("const isHost=()=>NET.pid===0||NET.mode==='local';",
          "const isHost=()=>NET.mode==='net'?NET.pid===NET.host:(NET.pid===0||NET.mode==='local');")
 .replace('onclick="S=null;S_START=null;VIEW=',
          'onclick="if(NET.mode===\'net\'){dispatch(\'restart\');return;}S=null;S_START=null;VIEW=');
CLIENT=CLIENT.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="EMPIRE"></head>');
const ICONS={'192':fs.readFileSync(__dirname+'/icons/icon-192.png').toString('base64'),'512':fs.readFileSync(__dirname+'/icons/icon-512.png').toString('base64')};
const OVERLAY=fs.readFileSync(''+__dirname+'/overlay4.js','utf8');
CLIENT=CLIENT.replace('snapshotEN();applyLang();render();',OVERLAY+'\nsnapshotEN();applyLang();render();');
const GLUE=fs.readFileSync(''+__dirname+'/glue4.js','utf8');
const out="#!/usr/bin/env node\n/* EMPIRE — hosted multiplayer server. Run: node empire-server.js */\n"+
 "const http=require('http'),vm=require('vm');\nconst PORT=Number(process.env.PORT)||8080;\n"+
 "const ICONS="+JSON.stringify(ICONS)+";\n"+"const ENGINE="+JSON.stringify(ENGINE)+";\nconst CLIENT_HTML="+JSON.stringify(CLIENT)+";\n"+GLUE;
fs.writeFileSync(__dirname+'/../empire-server.js',out);
console.log('built: engine',ENGINE.length,'client',CLIENT.length,'server',out.length);
