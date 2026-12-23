// DEAD ZONE multiplayer server: static files + WebSocket relay (rooms, host election)
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');const {WebSocketServer}=require('ws');
const PORT=+process.env.PORT||8080,DIR=__dirname,CAP=8;const PFX278={};
const IDX=(()=>{try{const a=fs.statSync(path.join(DIR,'0-index.html')).size;if(a>1000)return '0-index.html'}catch(e){}return 'index.html'})();
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.ico':'image/x-icon','.mp3':'audio/mpeg','.jpg':'image/jpeg','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const FILES=new Set(['index.html','0-index.html','dbg.html','three.module.min.js','br_layout.js','fx.js','loaders.js','webgpu.js','wgfx.js']);
let BUILD='0';try{BUILD=(fs.readFileSync(path.join(DIR,IDX),'utf8').match(/const BUILD='(\w+)'/)||[])[1]||'0'}catch(e){}
const rooms=new Map();let nextId=1;const CD_MS=+process.env.DZ_TEST_CD||5000;
// v367 AUTO TEST reports : POST /at367 (json <= 64 KB , per ip rate limit , last 30 in memory + appended to a small json file) , GET /at367?n=10 newest first . perf data only
const AT367={l:[],ip:new Map(),f:process.env.DZ_AT_FILE||path.join(DIR,'at367.json')};try{const j=JSON.parse(fs.readFileSync(AT367.f,'utf8'));if(Array.isArray(j))AT367.l=j.slice(-30)}catch(e){}
function at367(req,res,u){const H={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type','access-control-allow-methods':'GET,POST,OPTIONS'};const J=(c,o)=>{try{res.writeHead(c,H);res.end(JSON.stringify(o))}catch(e){}};
 if(req.method==='OPTIONS'){res.writeHead(204,H);return res.end()}
 if(req.method==='GET'){let n=parseInt(u.searchParams.get('n')||'10',10);if(!(n>0))n=10;if(n>30)n=30;return J(200,{n:Math.min(n,AT367.l.length),total:AT367.l.length,reports:AT367.l.slice(-n).reverse()})}
 if(req.method!=='POST')return J(405,{ok:false,err:'method'});
 const ip=String((req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress||'?').slice(0,64),now=Date.now();let r=AT367.ip.get(ip);if(!r||now-r.t>600000)r={t:now,n:0};r.n++;AT367.ip.set(ip,r);if(AT367.ip.size>2000)for(const [k,v] of AT367.ip)if(now-v.t>600000)AT367.ip.delete(k);
 if(r.n>6){req.resume();return J(429,{ok:false,err:'rate limited , try later'})}
 let len=0,body=[],dead=false;req.on('data',c=>{if(dead)return;len+=c.length;if(len>65536){dead=true;body=null;J(413,{ok:false,err:'too large'});try{req.destroy()}catch(e){}return}body.push(c)});
 req.on('error',()=>{dead=true});req.on('end',()=>{if(dead)return;let o;try{o=JSON.parse(Buffer.concat(body).toString('utf8'))}catch(e){return J(400,{ok:false,err:'bad json'})}if(!o||typeof o!=='object'||Array.isArray(o))return J(400,{ok:false,err:'bad json'});
  const id=String(o.id||'').slice(0,40);if(id&&AT367.l.some(x=>x.id===id))return J(200,{ok:true,dup:true});
  const e=Object.assign({},o,{id:id||now.toString(36),rx:new Date(now).toISOString()});AT367.l.push(e);while(AT367.l.length>30)AT367.l.shift();
  try{fs.writeFile(AT367.f,JSON.stringify(AT367.l),()=>{})}catch(e){}J(200,{ok:true,n:AT367.l.length})})}
const srv=http.createServer((req,res)=>{let u;try{u=new URL(req.url,'http://x')}catch(e){res.writeHead(400);return res.end()}
 if(u.pathname==='/at367')return at367(req,res,u);
 if(u.pathname==='/sw301.js'){res.writeHead(200,{'content-type':'application/javascript; charset=utf-8','cache-control':'no-cache','service-worker-allowed':'/'});return res.end(SW301)}if(u.pathname==='/vapid301'){let k='';try{k=vapid301().pub}catch(e){}res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({k}))}
 if(u.pathname=='/hb218'){res.writeHead(200,{'content-type':'text/plain','cache-control':'no-store'});return res.end('ok')}if(u.pathname=='/rk274'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});let o={};try{o=rkLb274()}catch(e){}return res.end(JSON.stringify(o))}if(u.pathname=='/lb218'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});let o={};try{o=lbGet218()}catch(e){}return res.end(JSON.stringify(o))}if(u.pathname=='/rooms'){const md=u.searchParams.get('mode');res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({rooms:[...rooms.values()].filter(r=>r.pub&&r.clients.length&&(!md||r.mode===md)).map(r=>({room:r.name,mode:r.mode,map:r.state.map,sub:r.state.sub||null,on:!!r.state.on,players:r.clients.length,cap:r.mode=='1v1'?2:CAP}))}))}
 if(u.pathname=='/selftest'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify(Object.assign({build:BUILD,awake:!!PUB},ST)))}
 if(process.env.DZ_TEST&&u.pathname=='/dbgroom'){const out=[...rooms].map(([k,r])=>({room:k,on:r.state.on,sub:r.state.sub,walk:(r.walk&&r.walk.p?r.walk.p.length:0),gbIv:!!r.gbIv,clients:r.clients.map(c=>({id:c.id,bot:!!c.bot,gb:!!c.gbot,ig:!!c.inGame,pal:!!c.pal,pos:c.pos,gbp:c.gbp?c.gbp.i:null,see:c.losBy?Object.keys(c.losBy).length:0}))}));res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify(out))}
 if(u.pathname=='/health'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({ok:true,rooms:[...rooms].map(([k,r])=>({room:k,mode:r.mode,players:r.clients.length,on:r.state.on,wave:r.state.wave,map:r.state.map}))}))}
 if(u.pathname==='/manifest.webmanifest'){res.writeHead(200,{'content-type':'application/manifest+json','cache-control':'no-cache'});return res.end(JSON.stringify({name:'DEAD ZONE',short_name:'DEAD ZONE',description:'DEAD ZONE zombie shooter',id:'/',start_url:'/',scope:'/',display:'fullscreen',display_override:['fullscreen','standalone'],orientation:'any',background_color:'#000000',theme_color:'#000000',icons:[{src:'/tx/dz_icon.jpg',sizes:'900x900',type:'image/jpeg',purpose:'any'}]}))}
 /*au1*/if(/\.mp3$/i.test(u.pathname)){try{let a=u.pathname.slice(1).replace(/^\/+/,'');let cand=[a];if(/^(vo|au)\//i.test(a))cand.push(a.replace(/^(vo|au)\//i,''));let hit=null;for(const c of cand){try{if(fs.existsSync(path.join(DIR,c))){hit=c;break}}catch(e){}}if(!hit){res.writeHead(404,{'content-type':'text/plain','cache-control':'no-store'});return res.end('not found')}const st=fs.statSync(path.join(DIR,hit));const et='"'+st.size.toString(36)+'-'+Math.floor(st.mtimeMs).toString(36)+'"';if(req.headers['if-none-match']===et){res.writeHead(304,{etag:et,'cache-control':'no-cache'});return res.end()}const b=fs.readFileSync(path.join(DIR,hit));res.writeHead(200,{'content-type':'audio/mpeg','cache-control':'public, max-age=86400','content-length':b.length,etag:et});return res.end(b)}catch(e){try{res.writeHead(404,{'content-type':'text/plain'});res.end('not found')}catch(e2){}return}}
 if(u.pathname==='/ver.json'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({v:BUILD}))}
 let f=u.pathname=='/'?'index.html':u.pathname.slice(1);if(f==='dbg.html'&&!process.env.DZ_TEST){res.writeHead(404,{'content-type':'text/plain'});return res.end('not found')}if(!FILES.has(f)&&!/^(vo|au)\/(st\/)?[a-z0-9_]+\.mp3$/.test(f)&&!/^(tx|md)\/[A-Za-z0-9_]+\.(jpg|png|glb|hdr)$/.test(f)){res.writeHead(404,{'content-type':'text/plain'});return res.end('not found')}
 if(/^(tx|md)\//.test(f)){if(PFX278[f]!==undefined)f=PFX278[f]||f;else{let r='';try{if(!fs.existsSync(path.join(DIR,f))){const d=path.dirname(f),b=path.basename(f),m=fs.readdirSync(path.join(DIR,d)).find(x=>/^\d+-/.test(x)&&x.replace(/^\d+-/,'')===b);if(m)r=d+'/'+m}}catch(e){}PFX278[f]=r;if(r)f=r}}
 fs.stat(path.join(DIR,f=='index.html'?IDX:f),(se,st)=>{const et=st?'"'+st.size.toString(36)+'-'+Math.floor(st.mtimeMs).toString(36)+'"':'';const js=/\.js$/.test(f);if(et&&(f=='index.html'||js)&&req.headers['if-none-match']===et){res.writeHead(304,{etag:et,'cache-control':'no-cache'});return res.end()}fs.readFile(path.join(DIR,f=='index.html'?IDX:f),(e,b)=>{if(e){res.writeHead(500);return res.end()}const h_={'content-type':TYPES[path.extname(f)]||'application/octet-stream','cache-control':(f=='index.html'||js)?'no-cache':'public, max-age=86400'};if(et)h_.etag=et;res.writeHead(200,h_);res.end(b)})})});


// ---------- weapon stats (read from index.html so client + server share one table) ----------
const MOVE209=0.92;
let ARS=[],ATTS={},ADT0={};
function loadStats(){try{const vm=require('vm');const h=fs.readFileSync(path.join(DIR,IDX),'utf8');
 const m265=/(?:const|let|var)\s+ARS\s*=\s*\[/.exec(h);if(!m265)throw new Error('ARS table not found');const a=m265.index,a2=h.indexOf('];',a);const b=h.indexOf('const ATTS={'),b2=h.indexOf('\nlet XP=',b);if(a2<0||b<0||b2<0)throw new Error('stats slice not found');
 const ctx={};vm.runInNewContext('ARS=['+h.slice(a+m265[0].length,a2+2),ctx,{timeout:1000});vm.runInNewContext(h.slice(b,b2).replace('const ATTS=','ATTS=').replace('const COSM=','COSM=').replace('const ADT0=','ADT0='),ctx,{timeout:1000});
 ARS=ctx.ARS||[];ATTS=ctx.ATTS||{};console.log('stats loaded:',ARS.length,'guns',Object.keys(ATTS).length,'attachment slots')}catch(e){console.log('stats load failed',e.message)}}
loadStats();
// same math as the client's eff() for what the server checks: damage, pellets, fire rate, range, splash, burn
const PKALL=['quickfix','overkill','highalert','ghost','resupply','killchain','hardline','bloodrush','bombsquad','fasthands','ninja','birdseye','lethalreach','combatgrid','battlehardened','scavenger','tracker','coldblooded'];
function SECOK(i){const a=ARS[i];return !!a&&(a.c==='PST'||a.n==='RPG LAUNCHER'||a.n==='AKIMBO PISTOLS')}
function hasPk(c,k){return !!(c&&c.perks&&c.perks.has&&c.perks.has(k))}
// v215: resolve attachments exactly like the client's eff() (hidden->real, per-class alt, cs overrides, slugs) so the clamp matches real damage
function attIdx215(c,n){return ATTS[c]?ATTS[c].findIndex(x=>x.n===n):-1}
function attRes215(c,j,cls){let o=ATTS[c]&&ATTS[c][j];if(!o)return 0;if(o.hid&&o.to){const k=attIdx215(c,o.to);if(k>=0){j=k;o=ATTS[c][k]}}if(o.only&&!o.only.includes(cls)){const an=o.alt&&o.alt[cls];const k=an?attIdx215(c,an):-1;return k>=0&&!(ATTS[c][k].only&&!ATTS[c][k].only.includes(cls))?k:0}return j}
function effS(gi,AO){const b=ARS[gi];if(!b)return null;const w={c:b.c,dmg:b.dmg,pel:b.pel||1,rate:b.rate,r0:b.r0,r1:b.r1,fm:b.fm,boom:b.boom||0,burn:0,burst:b.burst||0,n:b.n,pvm:b.pvm||1};AO=AO&&typeof AO=='object'?AO:{};
 for(const c of Object.keys(ATTS)){const L=ATTS[c];let o=L[attRes215(c,AO[c]|0,b.c)]||L[0]||{};if(o.only&&!o.only.includes(b.c))o=L[0]||{};if(o.cs&&o.cs[b.c])o=Object.assign({},o,o.cs[b.c]);if(o.slug){w.pel=1;w.dmg*=o.slug}if(o.dmg)w.dmg*=o.dmg;if(o.rng){w.r0*=o.rng;w.r1*=o.rng}if(o.rate)w.rate*=o.rate;if(o.burn)w.burn=o.burn}
 w.far=b.c==='SG'?Math.min(60,Math.max(45,w.r1*3)):Math.max(140,Math.min(160,w.r1*2));return w}
function maxHit(w,dist){const dd=Math.max(0,dist-6);const fm2=w.fm>=1?1:w.fm*.9;const fc215=dd<=w.r0?1:dd<=w.r1?1-(1-fm2)*.5:fm2;const fo=Math.max(fc215,dd<=w.r0?1:dd>=w.r1?w.fm:1-(1-w.fm)*(dd-w.r0)/(w.r1-w.r0));return w.dmg*20*w.pel*2*fo*(w.boom?2:1)*1.4*((w.c==='SN'||w.c==='SP')?1:.87)*Math.max(1,w.pvm||1)+3}

// ---------- PvP (multiplayer FFA/TDM + 1v1), server-authoritative hp ----------
const TG=+process.env.DZ_TEST_GOAL||0;const PVP_KILLS={ffa:TG||50,tdm:TG||100},PVP_TIME=+process.env.DZ_TEST_TIME||900000,PVP_TIME_TM=+process.env.DZ_TEST_TIME||1200000,R1V1_WIN=TG?2:5,ROUND_TIME=90000;
function pvT(r){try{return (GT[gtOf(r)]||GT.ffa).tm?PVP_TIME_TM:PVP_TIME}catch(e){return PVP_TIME}}
function pvLeft(r){if(!r.state.on||!isPvp(r))return;if(gtOf(r)==='br'){if(!inG(r).some(c=>!c.bot))pvEnd(r,'empty');else brCheckWin(r);return}try{if(r.ob&&r.ob.g==='sd')sdCheck(r)}catch(e){}const g=inG(r);if(r.mode==='1v1'&&g.length<2){if(g.length===1&&(g[0].rw||0)>0||r.round){pvEnd(r,'left')}else{r.round=null;bcast(r,{t:'wait'})}}else if(!g.length)pvEnd(r,'empty')}
function isPvp(r){return r.mode==='pvp'||r.mode==='1v1'}
function inG(r){return r.clients.filter(c=>c.inGame)}
function sb(r){return inG(r).map(c=>({id:c.id,name:c.name,k:c.pk||0,d:c.pd||0,tm:c.tm|0,w:c.rw||0,bot:c.bot?1:0,al:c.pal?1:0,dm:Math.round(c.dm218||c.brDmg||0),as:c.as218|0,sc:c.sc218|0}))}
function pvState(r){const s=r.state;return {mode:r.mode,sub:s.sub,t0:s.t0,left:s.on&&r.mode==='pvp'?Math.max(0,Math.min(pvT(r),pvT(r)-(Date.now()-s.t0))):0,goal:goalOf(r),gt:gtOf(r),ts:r.ts||[0,0],round:r.round||null}}
function pvJoin(r,c){if(c.sp===undefined)stkReset(c);c.pk=c.pk||0;c.pd=c.pd||0;c.rw=c.rw||0;if(r.state.sub==='tdm'){const t0=inG(r).filter(x=>x!==c&&x.tm===0).length,t1=inG(r).filter(x=>x!==c&&x.tm===1).length;c.tm=t0<=t1?0:1;const mate=c.ptid&&inG(r).find(x=>x!==c&&x.ptid===c.ptid);if(mate&&(PT437?(mate.tm?t1:t0)<Math.ceil(capOf(r.mode,r.name)/2):Math.abs((mate.tm?t1+1:t0+1)-(mate.tm?t0:t1))<=3))c.tm=mate.tm|0}else c.tm=0;
 c.ck267=0;c.spawnT=Date.now()+CD_MS;c.shotSince=0;c.loPend=null;eqReset(c);if(gtOf(r)==='br'){brJoin(r,c);return}if(r.mode==='1v1'){c.pal=false;c.php=100}else{c.pal=true;c.php=100;c.prot=Date.now()+2500}
 if(r.mode==='pvp'&&gtOf(r)==='gun'){c.gg=c.gg|0;ggSet(c)}if(r.mode==='pvp'&&gtOf(r)==='sd'&&r.ob&&r.ob.st!=='wait'&&r.ob.st!=='pre'){c.pal=false;c.php=0}}
function pvStart(r){r.q274=new Set();r.nukeOn=0;r.winOverride=null;r.fires=[];r.round=null;r.nukeAt=0;r.nukeWin=null;if(r.helis)for(const h of r.helis.values())clearInterval(h.iv);r.helis=new Map();r.crates=new Map();for(const c of r.clients){c.pk=0;c.pd=0;c.rw=0;c.gg=0;c.dm218=0;c.as218=0;c.sc218=0;stkReset(c)}r.firstBlood=0;r.ts=[0,0];if(r.mode==='pvp')obInit(r);else r.ob=null}
function pvEnd(r,why){if(!r.state.on)return;setTimeout(()=>{try{for(const b of r.clients.filter(c=>c.gbot)){const i=r.clients.indexOf(b);if(i>=0)r.clients.splice(i,1);bcast(r,{t:'leave',id:b.id})}gbStop(r)}catch(e){}},50);const s=sb(r);let win=null;if(r.mode==='pvp'&&r.state.sub==='tdm'){win=r.ts[0]===r.ts[1]?'draw':(r.ts[0]>r.ts[1]?'team0':'team1')}else{const top=[...s].sort((a,b)=>r.mode==='1v1'?b.w-a.w:b.k-a.k);win=top[0]?top[0].id:null;if(top[1]&&(r.mode==='1v1'?top[0].w===top[1].w:top[0].k===top[1].k))win='draw'}
 if(why==='nuke'&&r.nukeWin!=null)win=r.nukeWin;if(r.winOverride!=null){win=r.winOverride;r.winOverride=null}if(r.helis)for(const h of r.helis.values())clearInterval(h.iv);r.helis=new Map();r.crates=new Map();if(gtOf(r)==='br'){win=r.brWin!=null?r.brWin:win}const brx=gtOf(r)==='br'?brEndInfo(r):null;let mvp218=null;try{mvp218=mvpPick218(r,s)}catch(e){}try{const n274=Date.now();for(const c of r.clients)if(c.dc&&c.pid&&n274-c.dc>=20000)rkQuit274(r,c)}catch(e){}try{lbRec218(r,win)}catch(e){}r.state.on=false;for(const c of r.clients)c.inGame=false;bcast(r,{t:'pend',why,win,sb:s,ts:r.ts,mode:r.mode,sub:r.state.sub,gt:gtOf(r),br:brx,mvp218});try{rkSend269(r)}catch(e){}r.ob=null;r.round=null;if(r.br)brStop(r)}
function startRound(r){const g=inG(r);if(g.length<2){r.round=null;bcast(r,{t:'wait'});return}const n=(r.round&&r.round.n||0)+1;r.round={n,t0:Date.now()+CD_MS,active:false};
 g.forEach((c,i)=>{c.pal=true;c.php=100;c.prot=Date.now()+CD_MS;c.slot=i;loResp(r,c)});bcast(r,{t:'rstart',n,slots:g.map(c=>[c.id,c.slot]),sb:sb(r),at:CD_MS})}
function endRound(r,winner){if(!r.round)return;const w=r.clients.find(c=>c.id===winner);if(w)w.rw=(w.rw||0)+1;bcast(r,{t:'rend',win:winner||null,sb:sb(r)});r.round=null;
 if(w&&w.rw>=R1V1_WIN){setTimeout(()=>pvEnd(r,'rounds'),1500);return}setTimeout(()=>{if(r.state.on)startRound(r)},2500)}


// v304: master class ownership. Only a 304+ client sends b304 + mo304 (its owned + picked-up master class ids); older clients are untouched.
function mcStrip304(ws,m){if(!m||!(+m.b304>=304)||!Array.isArray(m.mo304)||!Array.isArray(m.lo))return 0;const own=new Set(m.mo304.slice(0,200).map(x=>String(x).slice(0,40)));let n=0;
 for(const x of m.lo){if(!x||!x.a||typeof x.a!=='object')continue;const gi=x.g|0;if(!ARS[gi])continue;for(const c of Object.keys(x.a)){if(c==='CAMO'||!ATTS[c])continue;const j=x.a[c]|0;if(j<=0)continue;const o=ATTS[c][j];if(o&&o.mc&&(o.g!==gi||!own.has(String(o.mc)))){x.a[c]=0;n++}}}
 if(n)ws.mcs304=(ws.mcs304|0)+n;return n}
function applyLo(r,ws,m){try{mcStrip304(ws,m)}catch(e){}if(m.eq)eqSet(ws,m.eq);if(Array.isArray(m.pk)){ws.perks=new Set(m.pk.filter(k=>PKALL.includes(k)).slice(0,3))}if(Array.isArray(m.lo)&&m.lo.length<=2){if(isPvp(r)&&m.lo[1]&&!(ws.perks&&ws.perks.has('overkill'))&&!SECOK(m.lo[1].g|0)){m.lo[1]={g:8,a:{}}}ws.loRaw=m.lo.map(x=>({g:(x&&x.g)|0,a:(x&&x.a&&typeof x.a=='object')?Object.fromEntries(Object.entries(x.a).slice(0,12).map(([k,v])=>[String(k).slice(0,10),v|0])):{}}));if(isPvp(r)&&r.state.on&&gtOf(r)==='snp'&&m.lo[0]&&!['SN','MR'].includes((ARS[m.lo[0].g|0]||{}).c)){const sn=ARS.findIndex(a=>a.c==='SN');m.lo[0]={g:sn<0?0:sn,a:{}}}ws.lo=m.lo.map(x=>x&&effS(x.g|0,x.a)).filter(Boolean);if(isPvp(r)&&r.state.on&&gtOf(r)==='gun')ggSet(ws);if(hasPk(ws,'lethalreach'))for(const w of ws.lo)if(w.boom)w.far*=1.5;if(ws.lo.length!==2)ws.lo=null}}
function loValid(m){if(!Array.isArray(m.lo)||m.lo.length!==2)return 'needs 2 weapons';for(const x of m.lo){if(!x||!ARS[x.g|0])return 'unknown weapon'}if(Array.isArray(m.pk)&&m.pk.some(k=>!PKALL.includes(k)))return 'unknown perk';return ''}
function loResp(r,ws){ws.spawnT=Date.now();ws.shotSince=0;eqReset(ws);if(ws.loPend){const m=ws.loPend;ws.loPend=null;applyLo(r,ws,m);send(ws,{t:'loack',now:2})}}

// ---------- equipment (lethal / tactical) , server decides who gets hurt ----------
const EQS={frag:{t:'L',fuse:2.4,R:6.5,dmg:150},semtex:{t:'L',fuse:1.6,R:5,dmg:140},molotov:{t:'L',imp:1,R:4},flash:{t:'T',fuse:1.4,R:14},smoke:{t:'T',fuse:1.2,R:6},stun:{t:'T',fuse:1.4,R:9}};
function eqReset(c){c.eq=c.eq||{L:'frag',T:'flash'};c.eqc={L:1,T:2};c.eqLive={}}
function eqSet(c,q){if(q&&EQS[q.L]&&EQS[q.L].t==='L'&&EQS[q.T]&&EQS[q.T].t==='T')c.eq={L:q.L,T:q.T}}
function onEqt(r,ws,m){if(!r.state.on||!isPvp(r)||!ws.inGame||!ws.pal)return;const now=Date.now();if(now<(r.state.cd||0))return;if(r.mode==='1v1'&&(!r.round||now<r.round.t0))return;if(!ws.eqc)eqReset(ws);
 const k=String(m.k||''),E=EQS[k];if(!E||ws.eq[E.t]!==k){send(ws,{t:'eqno',why:'thats not in ur class',c:ws.eqc});return}if(E.t==='L'&&gtOf(r)==='gun'){send(ws,{t:'eqno',why:'no lethals in gun game',c:ws.eqc});return}
 if((ws.eqc[E.t]|0)<=0){send(ws,{t:'eqno',why:'none left till u respawn',c:ws.eqc});return}
 const o=Array.isArray(m.o)?m.o.map(Number):null,v=Array.isArray(m.v)?m.v.map(Number):null;if(!o||!v||o.length!==3||v.length!==3||o.some(x=>!isFinite(x))||v.some(x=>!isFinite(x)))return;if(ws.pos&&Math.hypot(o[0]-ws.pos[0],o[2]-ws.pos[1])>4)return;if(Math.hypot(v[0],v[1],v[2])>24)return;
 ws.eqc[E.t]--;ws.shotSince=1;const id=m.id|0;ws.eqLive=ws.eqLive||{};ws.eqLive[id]={k,t:now,o};bcast(r,{t:'eqt',by:ws.id,id,k,o,v},ws)}
function onEqx(r,ws,m){if(!r.state.on||!isPvp(r)||!ws.inGame)return;const id=m.id|0;const L=ws.eqLive&&ws.eqLive[id];if(!L)return;delete ws.eqLive[id];const E=EQS[L.k],now=Date.now();
 const p=Array.isArray(m.p)?m.p.map(Number):null;if(!p||p.length!==3||p.some(x=>!isFinite(x)))return;if(Math.hypot(p[0]-L.o[0],p[2]-L.o[2])>45)return;if(E.fuse&&now-L.t<E.fuse*1000-500)return;
 bcast(r,{t:'eqfx',id,k:L.k,p,by:ws.id});
 const tgts=inG(r).filter(c=>c.pal&&c.pos&&(c===ws||enemyOf(r,ws,c)));
 if(L.k==='frag'||L.k==='semtex'){for(const c of tgts){const d=Math.hypot(c.pos[0]-p[0],c.pos[1]-p[2]);if(d>E.R)continue;if((c.prot||0)>now)continue;let dm=Math.round(E.dmg*Math.pow(1-d/E.R,.8));if(hasPk(c,'bombsquad'))dm=Math.round(dm*.6);if(c===ws){dm=Math.min(Math.round(dm*.5),Math.max(0,c.php-1));if(dm>0){c.php-=dm;c.lastDmg=now;bcast(r,{t:'phit',to:c.id,f:ws.id,d:dm,hp:c.php|0,h:0})}continue}if(dm>0)applyPd(r,ws,c,dm,0,L.k==='frag'?'FRAG':'SEMTEX');if(!r.state.on)return}}
 else if(L.k==='molotov'){r.fires=r.fires||[];r.fires.push({x:p[0],z:p[2],R:E.R,until:now+5000,by:ws.id})}
 else if(L.k==='flash'||L.k==='stun'){for(const c of tgts){const d=Math.hypot(c.pos[0]-p[0],c.pos[1]-p[2]);if(d>E.R)continue;let s=1-d/E.R;if(c===ws)s*=.5;if(hasPk(c,'bombsquad'))s*=.6;send(c,{t:'eqhit',k:L.k,s:+s.toFixed(2),p})}}}
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.fires||!r.fires.length)continue;if(!r.state.on){r.fires=[];continue}r.fires=r.fires.filter(f=>f.until>now);for(const f of r.fires){const by=r.clients.find(c=>c.id===f.by);if(!by)continue;for(const c of inG(r)){if(!c.pal||!c.pos||(c!==by&&!enemyOf(r,by,c)))continue;if((c.prot||0)>now)continue;if(Math.hypot(c.pos[0]-f.x,c.pos[1]-f.z)>f.R)continue;let dm=c===by?6:14;if(hasPk(c,'bombsquad'))dm=Math.round(dm*.6);if(c===by){dm=Math.min(dm,Math.max(0,c.php-1));if(dm>0){c.php-=dm;c.lastDmg=now;bcast(r,{t:'phit',to:c.id,f:by.id,d:dm,hp:c.php|0,h:0})}}else applyPd(r,by,c,dm,0,'FIRE');if(!r.state.on)break}}}},500);
// ---------- objective game types (server-authoritative) ----------
let OBJP={},GGLS=[];
function loadObj(){try{const vm=require('vm');const h=fs.readFileSync(path.join(DIR,IDX),'utf8');const a=h.indexOf('const OBJP={'),a2=h.indexOf('};',a);const g=h.indexOf('const GGL=['),g2=h.indexOf('];',g);const ctx={};vm.runInNewContext(h.slice(a,a2+2).replace('const OBJP=','OBJP=')+'\n'+h.slice(g,g2+2).replace('const GGL=','GGL='),ctx,{timeout:1000});OBJP=ctx.OBJP||{};GGLS=ctx.GGL||[];console.log('objectives loaded:',Object.keys(OBJP).length,'maps , gun game',GGLS.length,'guns')}catch(e){console.log('obj load failed',e.message)}}
loadObj();
const GT={ffa:{tm:0,goal:50},tdm:{tm:1,goal:100},kc:{tm:1,goal:80},dom:{tm:1,goal:300},hz:{tm:1,goal:300},gun:{tm:0,goal:99},snp:{tm:0,goal:50},sd:{tm:1,goal:6},ctf:{tm:1,goal:5},br:{tm:0,goal:0},ship:{tm:1,goal:100},dt24:{tm:1,goal:150},cr267:{tm:0,goal:30},hc267:{tm:1,goal:75}};
// v269 RANKED TEAM MODES : separate team SR (LB218 store), monthly UTC seasons w soft reset, +-1 tier matching that widens after ~20s
const RKG269=['tdm','kc','dom','hz','sd','ctf'],RQW269=new Map();
function sea269(){const n=Date.now(),d=new Date(n),y=d.getUTCFullYear(),mo=d.getUTCMonth();const ov=+process.env.DZ_SEA269||0;return {id:ov||y*100+mo+1,left:Date.UTC(y,mo+1,1)-n}}
function rkU269(u){if(!u)return 1000;const S=sea269().id;if(u.ts269==null||!isFinite(u.ts269)){u.ts269=1000;u.tn269=S;u.tr269=0}else if(u.tn269!==S){const b=1000,s=u.ts269|0;u.tp269=s;u.ts269=s>b?Math.round(b+(s-b)*.5):s;u.tn269=S;u.tr269=0;u.rs269=1}return u.ts269|0}
function rkT269(sr){return Math.max(0,Math.min(7,Math.floor((sr|0)/600)))}
function rt269(r,ws,m){if(r.mode!=='pvp')return null;const inR=/^rk269-/.test(r.name);const g=(ws.rk269&&typeof m.rk269==='string'&&RKG269.includes(m.rk269))?m.rk269:'';if(!g){if(inR){const q=quickRoom('pvp');return {name:q.name}}return null}m.sub=g;const now=Date.now(),key=ws.pid||ws.id;let t0=RQW269.get(key);if(!t0||now-t0>120000){if(RQW269.size>5000)RQW269.clear();t0=now;RQW269.set(key,t0)}const me=rkT269(rkU269(lbU218(ws))),hop=m.hop|0,wide=now-t0>=20000||hop>=2;const pre='rk269-'+g+'-',own=pre+me;const qn=x=>x.clients.filter(c=>c!==ws&&(c.mmq||c.inGame)).length;const tk=x=>Math.max(0,Math.min(7,parseInt(x.name.slice(pre.length),10)||0));const ok=x=>x.mode==='pvp'&&x.name.indexOf(pre)===0&&x.clients.length<capOf('pvp',x.name);
 if(inR&&r.name.indexOf(pre)===0){if(Math.abs(tk(r)-me)>1&&!wide&&hop<3)return {name:own};if(!m.rkw269||hop>=4)return null;let best=null,bn=qn(r);for(const x of rooms.values()){if(x===r||!ok(x))continue;if(!wide&&Math.abs(tk(x)-me)>1)continue;const n=qn(x);if(n>bn){best=x;bn=n}}return best?{name:best.name}:null}
 if(hop>=3)return null;let best=null,bs=-1e9;for(const x of rooms.values()){if(!ok(x))continue;const dk=Math.abs(tk(x)-me);if(dk>1&&!wide)continue;const n=qn(x);if(!n&&x.name!==own)continue;const sc=n*10-dk*3;if(sc>bs){bs=sc;best=x}}return {name:best?best.name:own}}
function rkRec269(r,c,u,won,win){if(!/^rk269-/.test(r.name)||win==null)return;if(r.q274&&c.pid&&r.q274.has(frCode(c.pid)))return;const gt=gtOf(r);if(!RKG269.includes(gt)||!(GT[gt]&&GT[gt].tm))return;const s0=rkU269(u);if(win==='draw'){c.rk269o={d:0,sr:s0,s0,gt};return}const hum=inG(r).filter(x=>!x.bot&&!x.gbot&&x.pid).length;const pf=Math.max(-6,Math.min(8,Math.round(((c.pk|0)-(c.pd|0))*1.5)));let d=(won?22:-18)+pf;d=won?Math.max(8,d):Math.min(-6,d);if(hum<2&&d>0)d=Math.round(d*.4);d=Math.max(-30,Math.min(30,d));const s1=Math.max(0,Math.min(9999,s0+d));u.ts269=s1;u.tr269=(u.tr269|0)+1;try{rkM274(u,gt,s1-s0)}catch(e){}c.rk269o={d:s1-s0,sr:s1,s0,gt}}
function rkSend269(r){const S=sea269();for(const c of r.clients){const o=c.rk269o;if(!o)continue;c.rk269o=null;send(c,Object.assign({t:'rk269',sea:S.id,left:S.left},o))}}
function rkSnd269(ws){if(!ws||!ws.pid)return;const S=sea269(),u=lbU218(ws);if(!u)return;const had=u.tn269;const sr=rkU269(u);if(had!==u.tn269)lbSave218();send(ws,{t:'rk269',sr,sea:S.id,left:S.left,mr:u.tr269|0,rs:u.rs269?1:0});u.rs269=0;try{if(u.qp274&&(ws.bld242|0)>=274){if(u.qp274.sea===S.id)send(ws,Object.assign({t:'rk274q'},u.qp274));u.qp274=null;lbSave218()}}catch(e){}}
// v274 team-SR leaderboard (per ranked mode , current season) + ranked quitter penalty
const QP274=10;let rkC274=null;
function rkM274(u,gt,d){if(!u||!RKG269.includes(gt))return;const S=sea269().id;let t=u.tm274;if(!t||t.s!==S)t=u.tm274={s:S};const a=Array.isArray(t[gt])?t[gt]:[1000,0];t[gt]=[Math.max(0,Math.min(9999,(a[0]|0)+(d|0))),(a[1]|0)+1]}
function rkLb274(){if(rkC274&&Date.now()-rkC274.t<15000)return rkC274.o;const S=sea269(),m={all:[]};for(const g of RKG269)m[g]=[];for(const [k,u] of Object.entries(LB218.u)){if(!u)continue;if(u.tn269===S.id&&(u.tr269|0)>0)m.all.push([u.n||'PLAYER',k,u.ts269|0]);const t=u.tm274;if(t&&t.s===S.id)for(const g of RKG269){const a=t[g];if(Array.isArray(a)&&(a[1]|0)>0)m[g].push([u.n||'PLAYER',k,a[0]|0])}}for(const g in m)m[g]=m[g].sort((a,b)=>b[2]-a[2]).slice(0,25);rkC274={t:Date.now(),o:{sea:S.id,left:S.left,m}};return rkC274.o}
function rkQuit274(r,ws){try{if(!r||!ws||!ws.pid||!r.q274||!r.state||!r.state.on||!/^rk269-/.test(r.name))return;const gt=gtOf(r);if(!RKG269.includes(gt)||!(GT[gt]&&GT[gt].tm))return;const fc=frCode(ws.pid);if(r.q274.has(fc))return;const tm=ws.tm|0;if(!r.clients.some(c=>c!==ws&&!c.bot&&!c.gbot&&!c.dc&&c.inGame&&c.pid&&(c.tm|0)!==tm))return;r.q274.add(fc);const u=LB218.u[fc];if(!u)return;const s0=rkU269(u),s1=Math.max(0,s0-(18+QP274));u.ts269=s1;u.tr269=(u.tr269|0)+1;rkM274(u,gt,s1-s0);u.qp274={d:s1-s0,sr:s1,gt,sea:sea269().id};const w=PRES.get(ws.pid);if(w&&w!==ws&&w.readyState===1&&w.rk269&&(w.bld242|0)>=274){send(w,Object.assign({t:'rk274q'},u.qp274));u.qp274=null}lbSave218()}catch(e){}}
// v267 FEATURED playlist : server-side daily rotation (CRANKED / HARDCORE TDM)
const CK267=30000,HC267=100/30;function ft267(){const n=Date.now(),d=Math.floor(n/864e5),f=process.env.DZ_FT267;return {m:(f==='cr267'||f==='hc267')?f:(d%2?'hc267':'cr267'),left:(d+1)*864e5-n}}function ft267m(){const f=ft267();return {t:'ft267',m:f.m,left:f.left}}
function rt267(r,ws,m){if(r.mode!=='pvp')return null;const fs=m.sub==='cr267'||m.sub==='hc267',inF=/^ft267-/.test(r.name);if(fs)m.sub=ws.ft267?ft267().m:'tdm';if(fs&&ws.ft267){const nm=m.sub==='cr267'?'ft267-cr':'ft267-hc';if(inF&&r.name.indexOf(nm)===0)return null;if((m.hop|0)>=3)return null;return {name:nm}}if(inF){const q=quickRoom('pvp');return {name:q.name}}return null}
const OBJGT=['dom','hz','sd','ctf'];
function gtOf(r){return (r.state&&r.state.gt)||(r.state&&r.state.sub)||'ffa'}
function goalOf(r){if(r.mode==='1v1')return R1V1_WIN;const g=gtOf(r);if(g==='br')return 0;if(TG&&!r.noTG&&g!=='sd'&&g!=='ctf'&&g!=='gun')return TG;if(g==='gun')return GGLS.length||18;return (GT[g]||GT.ffa).goal}
function cleanGt(s){s=String(s||'');return GT[s]?s:'ffa'}
function d2(a,x,z){return a&&a.pos?Math.hypot(a.pos[0]-x,a.pos[1]-z):1e9}
function obP(r){return OBJP[r.state.map]||OBJP.SUBURB||{b:[[-30,0],[30,0]],d:[[-24,0],[0,-20],[24,0]],h:[[-16,0],[0,16],[16,0],[0,-16]],s:[[24,-12],[24,14]]}}
function obInit(r){const g=gtOf(r),P=obP(r),now=Date.now();r.ob={g,ver:0};
 if(g==='kc')r.ob.tags=[];
 if(g==='dom')r.ob.f=P.d.map(p=>({x:p[0],z:p[1],o:-1,p:0}));
 if(g==='hz'){r.ob.z=P.h.map(p=>({x:p[0],z:p[1]}));r.ob.t0=r.state.t0}
 if(g==='ctf')r.ob.fl=[0,1].map(t=>({st:'home',x:P.b[t][0],z:P.b[t][1],hx:P.b[t][0],hz:P.b[t][1],by:0,t:0}));
 if(g==='sd'){r.ob.s=P.s.map(p=>({x:p[0],z:p[1]}));r.ob.n=0;r.ob.atk=0;r.ob.bomb=null;r.ob.st='wait'}
 if(g==='gun')for(const c of r.clients)c.gg=0}
function obMsg(r){const o=r.ob;if(!o)return null;const now=Date.now();const m={t:'obj',g:o.g,ts:r.ts};
 if(o.g==='kc')m.tags=o.tags.map(t=>[t.id,+t.x.toFixed(1),+t.z.toFixed(1),t.tm]);
 if(o.g==='dom')m.f=o.f.map(f=>[f.x,f.z,f.o,+f.p.toFixed(2),f.c|0]);
 if(o.g==='hz'){const i=Math.floor(Math.max(0,now-o.t0)/60000)%o.z.length;m.z=[o.z[i].x,o.z[i].z,i,Math.max(0,60000-(Math.max(0,now-o.t0)%60000)),o.hold==null?-1:o.hold]}
 if(o.g==='ctf')m.fl=o.fl.map(f=>[f.st,+f.x.toFixed(1),+f.z.toFixed(1),f.by|0,f.hx,f.hz]);
 if(o.g==='sd'){m.s=o.s.map(s=>[s.x,s.z]);m.n=o.n;m.atk=o.atk;m.st=o.st;m.rl=o.rEnd?Math.max(0,o.rEnd-now):0;const b=o.bomb;m.b=b?[b.st,+b.x.toFixed(1),+b.z.toFixed(1),b.by|0,b.site==null?-1:b.site,b.at?Math.max(0,b.at-now):0,+(b.pp||0).toFixed(2)]:null;m.al=[0,1].map(t=>inG(r).filter(c=>c.tm===t&&c.pal).length);m.ali=inG(r).filter(c=>c.pal).map(c=>c.id)}
 return m}
function obSend(r){const m=obMsg(r);if(m)bcast(r,m)}
function obXP(c,x,why){send(c,{t:'oxp',x,w:why})}
function obKill(r,ws,tg){const o=r.ob,g=gtOf(r);
 if(['tdm','ship','dt24'].includes(g))r.ts[ws.tm|0]++;
 if(!o)return;
 if(g==='kc'&&tg.pos){o.tags.push({id:++o.ver,x:tg.pos[0],z:tg.pos[1],tm:tg.tm|0,t:Date.now()});obSend(r)}
 if(g==='ctf'){for(const f of o.fl)if(f.st==='carried'&&f.by===tg.id){f.st='dropped';f.by=0;f.t=Date.now();if(tg.pos){f.x=tg.pos[0];f.z=tg.pos[1]}bcast(r,{t:'oev',e:'fdrop',tm:o.fl.indexOf(f)})}obSend(r)}
 if(g==='sd'){const b=o.bomb;if(b&&b.st==='carried'&&b.by===tg.id){b.st='dropped';b.by=0;if(tg.pos){b.x=tg.pos[0];b.z=tg.pos[1]}}if(tg.hold)tg.hold=0;obSend(r)}
 if(g==='gun'){ws.gg=(ws.gg|0)+1;if(ws.gg>=GGLS.length){r.winOverride=ws.id;pvEnd(r,'score');return}ggSet(ws);bcast(r,{t:'gg',id:ws.id,gg:ws.gg})}}
function ggSet(c){const gi=GGLS[Math.min(c.gg|0,GGLS.length-1)];c.lo=[effS(gi,{}),effS(8,{})].filter(Boolean);if(c.lo.length!==2)c.lo=null;c.loRaw=[{g:gi,a:{}},{g:8,a:{}}]}
function obEndCheck(r,ws){const g=gtOf(r);if(r.mode==='1v1'){endRound(r,ws.id);return}
 if(['tdm','ship','dt24','kc'].includes(g)){if(r.ts[ws.tm|0]>=goalOf(r))pvEnd(r,'score')}
 else if(g==='ffa'||g==='snp'){if(ws.pk>=goalOf(r))pvEnd(r,'score')}
 else if(g==='sd')sdCheck(r)}
// ---- search & destroy rounds ----
function sdRound(r){const o=r.ob;o.n++;o.atk=(o.n-1)%2;o.st='pre';const now=Date.now();o.rStart=now+4000;o.rEnd=o.rStart+90000;o.pre=now+4000;
 const g=inG(r);for(const c of g){c.pal=true;c.php=100;c.prot=now+4000;c.hold=0;c.burnQ=null;loResp(r,c)}const atk=g.filter(c=>c.tm===o.atk);const car=atk.length?atk[Math.random()*atk.length|0]:null;
 o.bomb={st:car?'carried':'dropped',by:car?car.id:0,x:obP(r).b[0][0],z:obP(r).b[0][1],site:null,at:0,pp:0};
 bcast(r,{t:'sdr',n:o.n,atk:o.atk,car:car?car.id:0,at:4000,sb:sb(r),ts:r.ts});obSend(r)}
function sdWin(r,team,why){const o=r.ob;if(o.st==='over')return;o.st='over';r.ts[team]++;bcast(r,{t:'sdw',w:team,why,ts:r.ts});obSend(r);
 if(r.ts[team]>=goalOf(r)){setTimeout(()=>pvEnd(r,'score'),2500);return}setTimeout(()=>{if(r.state.on&&r.ob&&r.ob.g==='sd')sdRound(r)},4500)}
function sdCheck(r){const o=r.ob;if(!o||o.g!=='sd'||(o.st!=='live'&&o.st!=='planted'))return;const g=inG(r);const al=t=>g.filter(c=>c.tm===t&&c.pal).length;const A=o.atk,D=1-o.atk;
 if(!g.some(c=>c.tm===A)||!g.some(c=>c.tm===D))return;
 if(al(D)===0){sdWin(r,A,'elim');return}if(al(A)===0&&o.st!=='planted'){sdWin(r,D,'elim');return}}
setInterval(()=>{const now=Date.now(),dt=.2;for(const r of rooms.values()){if(!r.state.on||r.mode!=='pvp'||!r.ob)continue;const o=r.ob,g=o.g;const al=inG(r).filter(c=>c.pal&&c.pos);let ch=false;
 if(g==='kc'){for(let i=o.tags.length-1;i>=0;i--){const t=o.tags[i];if(now-t.t>30000){o.tags.splice(i,1);ch=true;continue}const p=al.find(c=>d2(c,t.x,t.z)<1.8);if(p){o.tags.splice(i,1);ch=true;if(p.tm!==t.tm){r.ts[p.tm|0]++;obXP(p,50,'KILL CONFIRMED');addPts(r,p,50);if(r.ts[p.tm|0]>=goalOf(r)){pvEnd(r,'score');break}}else{obXP(p,25,'KILL DENIED');addPts(r,p,25)}}}}
 else if(g==='dom'){for(const f of o.f){const n0=al.filter(c=>c.tm===0&&d2(c,f.x,f.z)<4.5),n1=al.filter(c=>c.tm===1&&d2(c,f.x,f.z)<4.5);const op=f.p,oo=f.o;f.c=0;
   if(n0.length&&n1.length)f.c=3;else if(n0.length||n1.length){const t=n0.length?0:1,ns=(t?n1:n0).length;const dir=t===0?1:-1;if(f.o!==t){f.c=t+1;f.p+=dir*dt/6*(1+.35*(ns-1));if(f.o===1-t&&(dir>0?f.p>=0:f.p<=0)){f.o=-1}if(dir>0?f.p>=1:f.p<=-1){f.p=dir;f.o=t;for(const c of (t?n1:n0)){obXP(c,100,'CAPTURED '+'ABC'[o.f.indexOf(f)]);addPts(r,c,100)}bcast(r,{t:'oev',e:'cap',i:o.f.indexOf(f),tm:t})}}}
   else if(f.o===-1&&f.p!==0){f.p=Math.abs(f.p)<dt/6?0:f.p-Math.sign(f.p)*dt/6}else if(f.o!==-1){f.p=f.o===0?1:-1}
   if(Math.abs(op-f.p)>.001||oo!==f.o)ch=true}
  if(!o.sT||now-o.sT>=2000){o.sT=now;for(const f of o.f)if(f.o>=0)r.ts[f.o]++;ch=true;for(const t of [0,1])if(r.ts[t]>=goalOf(r)){pvEnd(r,'score');break}}}
 else if(g==='hz'){const i=Math.floor(Math.max(0,now-o.t0)/60000)%o.z.length,z=o.z[i];if(o.zi!==i){o.zi=i;ch=true;bcast(r,{t:'oev',e:'hzmove',i})}const n0=al.filter(c=>c.tm===0&&d2(c,z.x,z.z)<5).length,n1=al.filter(c=>c.tm===1&&d2(c,z.x,z.z)<5).length;const h=n0&&n1?2:n0?0:n1?1:-1;if(h!==o.hold){o.hold=h;ch=true}
  if(!o.sT||now-o.sT>=1000){o.sT=now;if(h===0||h===1){r.ts[h]++;for(const c of al)if(c.tm===h&&d2(c,z.x,z.z)<5)addPts(r,c,10);if(r.ts[h]>=goalOf(r))pvEnd(r,'score')}ch=true}}
 else if(g==='ctf'){for(const c of al){const tm=c.tm|0,ef=o.fl[1-tm],mf=o.fl[tm];
   if(ef.st!=='carried'&&d2(c,ef.x,ef.z)<1.8){ef.st='carried';ef.by=c.id;ch=true;bcast(r,{t:'oev',e:'ftake',tm:1-tm,by:c.id})}
   if(mf.st==='dropped'&&d2(c,mf.x,mf.z)<1.8){mf.st='home';mf.x=mf.hx;mf.z=mf.hz;mf.by=0;ch=true;obXP(c,50,'FLAG RETURNED');addPts(r,c,50);bcast(r,{t:'oev',e:'fret',tm})}
   if(ef.st==='carried'&&ef.by===c.id){ef.x=c.pos[0];ef.z=c.pos[1];if(mf.st==='home'&&d2(c,mf.hx,mf.hz)<2.6){ef.st='home';ef.x=ef.hx;ef.z=ef.hz;ef.by=0;r.ts[tm]++;ch=true;obXP(c,300,'FLAG CAPTURED');addPts(r,c,300);bcast(r,{t:'oev',e:'fcap',tm,by:c.id});if(r.ts[tm]>=goalOf(r)){pvEnd(r,'score');break}}}}
  for(const f of o.fl){if(f.st==='carried'&&!al.some(c=>c.id===f.by)){f.st='dropped';f.by=0;f.t=now;ch=true}if(f.st==='dropped'&&now-f.t>20000){f.st='home';f.x=f.hx;f.z=f.hz;ch=true;bcast(r,{t:'oev',e:'fret',tm:o.fl.indexOf(f)})}}
  if(!o.sT||now-o.sT>=1000){o.sT=now;ch=true}}
 else if(g==='sd'){const g_=inG(r);if(o.st==='wait'){if(g_.some(c=>c.tm===0)&&g_.some(c=>c.tm===1))sdRound(r);else if(!o.wT||now-o.wT>3000){o.wT=now;bcast(r,{t:'oev',e:'sdwait'})}}
  else if(o.st==='pre'&&now>=o.pre){o.st='live';ch=true}
  else if(o.st==='live'||o.st==='planted'){const b=o.bomb;if(b.st==='carried'){const cr=al.find(c=>c.id===b.by);if(cr){b.x=cr.pos[0];b.z=cr.pos[1]}else{b.st='dropped';b.by=0}}
   if(b.st==='dropped'){const p=al.find(c=>c.tm===o.atk&&d2(c,b.x,b.z)<1.6);if(p){b.st='carried';b.by=p.id;ch=true;bcast(r,{t:'oev',e:'btake',by:p.id})}}
   if(o.st==='live'&&b.st==='carried'){const cr=al.find(c=>c.id===b.by);let site=-1;if(cr)o.s.forEach((s,i)=>{if(d2(cr,s.x,s.z)<3.2)site=i});if(cr&&site>=0&&cr.hold&&now-cr.hold<700){b.pp=(b.pp||0)+dt/4;ch=true;if(b.pp>=1){b.st='planted';b.site=site;b.x=o.s[site].x;b.z=o.s[site].z;b.at=now+35000;b.pp=0;o.st='planted';obXP(cr,200,'BOMB PLANTED');addPts(r,cr,200);bcast(r,{t:'oev',e:'plant',site,by:cr.id})}}else if(b.pp){b.pp=0;ch=true}}
   if(o.st==='planted'){const df=al.find(c=>c.tm!==o.atk&&d2(c,b.x,b.z)<2.6&&c.hold&&now-c.hold<700);if(df){b.pp=(b.pp||0)+dt/6;ch=true;if(b.pp>=1){b.st='defused';obXP(df,300,'BOMB DEFUSED');addPts(r,df,300);bcast(r,{t:'oev',e:'defuse',by:df.id});sdWin(r,1-o.atk,'defuse');continue}}else if(b.pp){b.pp=0;ch=true}
    if(now>=b.at){b.st='exploded';bcast(r,{t:'oev',e:'boom',x:b.x,z:b.z});for(const c of inG(r))if(c.pal&&d2(c,b.x,b.z)<9){c.pal=false;c.php=0;c.diedAt=now;c.pd=(c.pd||0)+1;bcast(r,{t:'phit',to:c.id,f:0,d:200,hp:0,h:0});bcast(r,{t:'pkill',k:0,v:c.id,w:'BOMB',h:0,sb:sb(r),ts:r.ts})}sdWin(r,o.atk,'boom');continue}}
   if(o.st==='live'&&now>=o.rEnd){sdWin(r,1-o.atk,'time');continue}
   sdCheck(r);if(!o.sT||now-o.sT>=1000){o.sT=now;ch=true}}}
 if(ch)obSend(r)}},200);
// ---------- scorestreaks (server validates earning + effects) ----------
const STK={uav:{c:400,d:30000},cuav:{c:500,d:30000},sentry:{c:550,d:30000},care:{c:600},rccar:{c:650,d:20000},missile:{c:750},k9:{c:800,d:30000},astr:{c:900},heli:{c:1000,d:40000},armor:{c:1300,d:45000},emp:{c:1500,d:20000},gunship:{c:1600,d:40000}};
const NUKE_KS=+process.env.DZ_TEST_NUKE||25;
function stkSend(c){send(c,{t:'sk',sp:c.sp|0,ks:c.ks|0,av:c.avail||[],pick:c.spick||DEFPICK})}
const DEFPICK=['uav','cuav','missile'];
function grant(c,k){if(c.room&&gtOf(c.room)==='br')return;c.avail=c.avail||[];if(c.avail.includes(k)&&k!=='nuke')return;if(c.avail.length<8)c.avail.push(k);send(c,{t:'sgrant',k})}
const PTSX=+process.env.DZ_TEST_PTSX||1;
function addPts(r,c,p){if(c)c.sc218=(c.sc218||0)+(p|0);if(r&&gtOf(r)==='br')return;c.sp=(c.sp||0)+p*PTSX;c.gotL=c.gotL||[];for(const k of (c.spick||DEFPICK)){const s=STK[k];if(s&&c.sp>=s.c-(hasPk(c,'hardline')?100:0)&&!c.gotL.includes(k)){c.gotL.push(k);grant(c,k)}}stkSend(c)}
function teamOf(r,c){return r.state.sub==='tdm'&&r.mode==='pvp'?(c.tm|0):null}
function enemyOf(r,a,b){if(a===b)return false;if(r.mode==='pvp'&&r.state.sub==='tdm')return a.tm!==b.tm;return true}
function heliPos(h,now){const a=(now-h.t0)/1000*.35+h.a0;return [h.cx+Math.cos(a)*h.rad,h.cz+Math.sin(a)*h.rad]}

// ---- #75 six new scorestreaks : SENTRY TURRET , RC BOMB CAR , K9 UNIT , AIR STRIKE , ARMOR SUIT , GUNSHIP ----
// the owner's client runs the turret / dogs / car / gunship against the real map (walls , line of sight) and reports ; the server checks every claim (owner , range , rate , damage cap) and applies the damage
const ENTK={sentry:{hp:300,n:1,rng:26,dmg:16,rate:380,nm:'SENTRY TURRET'},k9:{hp:60,n:3,rng:2.6,dmg:40,rate:650,nm:'K9 UNIT'},rccar:{hp:80,n:1,rng:0,dmg:0,rate:0,nm:'RC BOMB CAR',br:7,bd:210},gunship:{hp:1200,n:1,rng:75,dmg:18,rate:600,nm:'GUNSHIP',br:5,bd:65,brate:3800}};
function entMk(r,ws,k,m){r.ents=r.ents||new Map();const K=ENTK[k];const id=(r.eN=(r.eN||0)+1);const now=Date.now();const p0=ws.pos||[0,0];const x=Math.max(-60,Math.min(60,+m.x||p0[0])),z=Math.max(-60,Math.min(60,+m.z||p0[1]));
 const e={id,k,by:ws.id,tm:teamOf(r,ws),t0:now,dur:STK[k].d,hp:Array.from({length:K.n},()=>K.hp),pos:Array.from({length:K.n},()=>[x,z]),lat:Array(K.n).fill(0),lb:0};r.ents.set(id,e);
 bcast(r,{t:'ent',id,k,by:ws.id,tm:e.tm,x,z,dur:e.dur,hp:K.hp,n:K.n,a0:+(Math.random()*6.28).toFixed(2)});e.to=setTimeout(()=>entEnd(r,id,'time'),e.dur)}
function entEnd(r,id,why,f){if(!r.ents)return;const e=r.ents.get(id);if(!e)return;clearTimeout(e.to);r.ents.delete(id);bcast(r,{t:'eend',id,why,f})}
function entOwn(r,ws,m){if(!r.ents||!r.state.on)return null;const e=r.ents.get(m.id|0);if(!e||e.by!==ws.id)return null;return e}
function onEpos(r,ws,m){const e=entOwn(r,ws,m);if(!e||!Array.isArray(m.p))return;const now=Date.now();if(now-(e.pT||0)<120)return;e.pT=now;const P=[];for(let i=0;i<e.pos.length;i++){const q=m.p[i];if(!Array.isArray(q)||e.hp[i]<=0){P.push(null);continue}const x=Math.max(-70,Math.min(70,+q[0]||0)),z=Math.max(-70,Math.min(70,+q[1]||0));const o=e.pos[i];const dt=Math.max(.12,(now-(e.lp||now-250))/1000);const mx=(e.k==='gunship'?40:14)*dt+1.5;const dd=Math.hypot(x-o[0],z-o[1]);const f=dd>mx?mx/dd:1;e.pos[i]=[o[0]+(x-o[0])*f,o[1]+(z-o[1])*f];P.push([+e.pos[i][0].toFixed(2),+e.pos[i][1].toFixed(2),+(+q[2]||0).toFixed(2)])}e.lp=now;bcast(r,{t:'epos',id:e.id,p:P,y:m.y!=null?+(+m.y).toFixed(2):undefined},ws)}
function onEatk(r,ws,m){const e=entOwn(r,ws,m);if(!e)return;const K=ENTK[e.k];if(!K.rate)return;const i=Math.max(0,Math.min(e.pos.length-1,m.i|0));if(e.hp[i]<=0)return;const now=Date.now();if(now-e.lat[i]<K.rate*.85)return;e.lat[i]=now;
 const tg=r.clients.find(c=>c.id===(m.to|0));const hit=!!m.hit;if(e.k!=='k9')bcast(r,{t:'eshot',id:e.id,i,to:m.to|0,hit:hit?1:0},ws);else bcast(r,{t:'ebite',id:e.id,i,to:m.to|0},ws);
 if(!hit||!tg||!tg.inGame||!tg.pal||!tg.pos||!enemyOf(r,ws,tg)||(tg.prot||0)>now)return;const p=e.pos[i];const d=Math.hypot(tg.pos[0]-p[0],tg.pos[1]-p[1]);if(d>K.rng+(e.k==='gunship'?30:3))return;applyPd(r,ws,tg,K.dmg,0,K.nm)}
function onEboom(r,ws,m){const e=entOwn(r,ws,m);if(!e)return;const K=ENTK[e.k];if(!K.br)return;const now=Date.now();if(e.k==='gunship'){if(now-e.lb<K.brate*.85)return;e.lb=now}const x=+m.x||0,z=+m.z||0;const p=e.pos[0];const lim=e.k==='gunship'?70:5;if(Math.hypot(x-p[0],z-p[1])>lim)return;
 bcast(r,{t:'eboom',id:e.id,x:+x.toFixed(2),z:+z.toFixed(2),r:K.br});for(const tg of r.clients){if(!tg.inGame||!tg.pal||!tg.pos||!enemyOf(r,ws,tg)||(tg.prot||0)>now)continue;const d=Math.hypot(tg.pos[0]-x,tg.pos[1]-z);if(d>K.br)continue;applyPd(r,ws,tg,Math.round(K.bd*(1-d/K.br*.6)),0,K.nm)}if(e.k==='rccar')entEnd(r,e.id,'boom')}
function onEhit(r,ws,m){if(!r.state.on||!ws.inGame||!ws.pal||!r.ents)return;const e=r.ents.get(m.id|0);if(!e)return;const own=r.clients.find(c=>c.id===e.by);if(own&&!enemyOf(r,ws,own))return;const now=Date.now();ws.eh=(ws.eh||[]).filter(t=>now-t<1000);if(ws.eh.length>=22)return;ws.eh.push(now);
 const i=Math.max(0,Math.min(e.hp.length-1,m.i|0));if(e.hp[i]<=0)return;e.hp[i]-=Math.max(0,Math.min(60,+m.d||0));if(e.hp[i]<=0){bcast(r,{t:'ehp',id:e.id,i,hp:0,f:ws.id});addPts(r,ws,e.k==='gunship'?250:e.k==='sentry'?100:50);if(e.hp.every(h=>h<=0))entEnd(r,e.id,'down',ws.id)}else bcast(r,{t:'ehp',id:e.id,i,hp:Math.round(e.hp[i])})}
function astrGo(r,ws,m){const tm=teamOf(r,ws);const x=Math.max(-45,Math.min(45,+m.x||0)),z=Math.max(-45,Math.min(45,+m.z||0));const a=(ws.yw||0)+Math.PI/2;const pts=[];for(let i=-2;i<=2;i++)pts.push([+(x+Math.sin(a)*i*5.5).toFixed(1),+(z+Math.cos(a)*i*5.5).toFixed(1)]);bcast(r,{t:'astr',by:ws.id,tm,pts,in:2500,a:+a.toFixed(2)});
 pts.forEach((q,j)=>setTimeout(()=>{if(!r.state.on||!r.clients.includes(ws))return;const now=Date.now();for(const tg of r.clients){if(!tg.inGame||!tg.pal||!tg.pos||!enemyOf(r,ws,tg)||(tg.prot||0)>now)continue;const d=Math.hypot(tg.pos[0]-q[0],tg.pos[1]-q[1]);if(d>6)continue;applyPd(r,ws,tg,Math.round(150*(1-d/6*.6)),0,'AIR STRIKE')}},2500+j*140))}
function onSact(r,ws,m){if(!r.state.on||!isPvp(r)||!ws.inGame)return;if(gtOf(r)==='br')return;const k=String(m.k||'');const i=(ws.avail||[]).indexOf(k);if(i<0)return;if(k!=='nuke'&&!ws.pal)return;if(r.mode==='1v1'&&(!r.round||Date.now()<r.round.t0))return;
 ws.avail.splice(i,1);const now=Date.now(),tm=teamOf(r,ws);r.crates=r.crates||new Map();r.helis=r.helis||new Map();
 if(k==='uav'||k==='cuav'){r.drones=r.drones||new Map();const did=(r.dN=(r.dN||0)+1);const dr={id:did,by:ws.id,tm,hp:150,k};r.drones.set(did,dr);setTimeout(()=>{r.drones&&r.drones.delete(did)},STK[k].d+500);bcast(r,{t:'sfx',k,by:ws.id,tm,dur:STK[k].d,did,a0:+(Math.random()*6.28).toFixed(2)})}
 else if(k==='emp')bcast(r,{t:'sfx',k,by:ws.id,tm,dur:STK[k].d});
 else if(ENTK[k])entMk(r,ws,k,m);
 else if(k==='astr')astrGo(r,ws,m);
 else if(k==='armor'){ws.armU=now+STK.armor.d;bcast(r,{t:'sfx',k,by:ws.id,tm,dur:STK.armor.d})}
 else if(k==='care'){const p0=ws.pos||[0,0],yw=ws.yw||0;const p=[Math.max(-30,Math.min(30,p0[0]-Math.sin(yw)*4)),Math.max(-30,Math.min(30,p0[1]-Math.cos(yw)*4))];const id=(r.cpN=(r.cpN||0)+1);const L=['uav','cuav','missile','heli','ammo','ammo','uav'];const ct=L[Math.random()*L.length|0];r.crates.set(id,{x:p[0],z:p[1],ct,by:ws.id});bcast(r,{t:'crate',id,x:p[0],z:p[1],by:ws.id})}
 else if(k==='missile'){const x=Math.max(-40,Math.min(40,+m.x||0)),z=Math.max(-40,Math.min(40,+m.z||0));bcast(r,{t:'mis',x,z,by:ws.id,tm,in:2000});
  setTimeout(()=>{if(!r.state.on)return;bcast(r,{t:'misb',x,z});for(const tg of r.clients){if(!tg.inGame||!tg.pal||!tg.pos||!enemyOf(r,ws,tg))continue;if((tg.prot||0)>Date.now())continue;const d=Math.hypot(tg.pos[0]-x,tg.pos[1]-z);if(d>9)continue;if(!r.clients.includes(ws))continue;applyPd(r,ws,tg,Math.round(170*(1-d/9*.6)),0,'MISSILE')}},2000)}
 else if(k==='heli'){const id=(r.hN=(r.hN||0)+1);const h={id,by:ws.id,tm,hp:500,t0:now,a0:Math.random()*6.28,cx:0,cz:0,rad:17,dur:STK.heli.d};r.helis.set(id,h);bcast(r,{t:'heli',id,by:ws.id,tm,dur:h.dur,rad:h.rad,a0:h.a0,hp:h.hp});
  h.iv=setInterval(()=>{const own=r.clients.find(c=>c.id===h.by);const t=Date.now();if(!r.state.on||!r.helis.has(id)||!own||t-h.t0>h.dur){clearInterval(h.iv);if(r.helis.delete(id))bcast(r,{t:'hend',id,why:'time'});return}
   const [hx,hz]=heliPos(h,t);let best=null,bd=48;for(const tg of r.clients){if(!tg.inGame||!tg.pal||!tg.pos||!enemyOf(r,own,tg)||(tg.prot||0)>t||hasPk(tg,'coldblooded'))continue;const d=Math.hypot(tg.pos[0]-hx,tg.pos[1]-hz);if(d<bd){bd=d;best=tg}}
   if(best){const hit=Math.random()<.6;bcast(r,{t:'hshot',id,to:best.id,hit:hit?1:0});if(hit)applyPd(r,own,best,12,0,'ATTACK HELI')}},1000)}
 else if(k==='nuke'){if(r.nukeAt)return;r.nukeAt=now+10000;bcast(r,{t:'nukeIn',by:ws.id,tm,in:10000});setTimeout(()=>{r.nukeAt=0;if(!r.state.on)return;r.nukeWin=tm!==null?'team'+tm:ws.id;r.nukeOn=1;setTimeout(()=>{r.nukeOn=0;pvEnd(r,'nuke')},1500)},10000)}
 stkSend(ws)}
function onHhit(r,ws,m){if(!r.state.on||!ws.inGame||!ws.pal||!r.helis)return;const h=r.helis.get(m.id|0);if(!h)return;const own=r.clients.find(c=>c.id===h.by);if(own&&!enemyOf(r,ws,own))return;
 const now=Date.now();ws.hh=(ws.hh||[]).filter(t=>now-t<1000);if(ws.hh.length>=22)return;ws.hh.push(now);h.hp-=Math.max(0,Math.min(60,+m.d||0));
 if(h.hp<=0){clearInterval(h.iv);r.helis.delete(h.id);bcast(r,{t:'hend',id:h.id,why:'down',f:ws.id});addPts(r,ws,150)}else bcast(r,{t:'hhp',id:h.id,hp:Math.round(h.hp)})}
function onDhit(r,ws,m){if(!r.state.on||!ws.inGame||!ws.pal||!r.drones)return;const d=r.drones.get(m.id|0);if(!d)return;const own=r.clients.find(c=>c.id===d.by);if(own&&!enemyOf(r,ws,own))return;
 const now=Date.now();ws.dh=(ws.dh||[]).filter(t=>now-t<1000);if(ws.dh.length>=22)return;ws.dh.push(now);d.hp-=Math.max(0,Math.min(60,+m.d||0));
 if(d.hp<=0){r.drones.delete(d.id);bcast(r,{t:'dend',id:d.id,why:'down',f:ws.id});addPts(r,ws,100)}else bcast(r,{t:'dhp',id:d.id,hp:Math.round(d.hp)})}
function onCopen(r,ws,m){if(!r.state.on||!ws.inGame||!ws.pal||!r.crates)return;const c=r.crates.get(m.id|0);if(!c||!ws.pos)return;if(Math.hypot(ws.pos[0]-c.x,ws.pos[1]-c.z)>3.2)return;r.crates.delete(m.id|0);bcast(r,{t:'cgone',id:m.id|0,f:ws.id});
 if(c.ct==='ammo')send(ws,{t:'cgot',k:'ammo'});else{send(ws,{t:'cgot',k:c.ct});grant(ws,c.ct)}stkSend(ws)}
function stkReset(c){c.kt=[];c.kl=[];c.dnk=0;c.lastKiller=null;c.dealt={};c.sp=0;c.ks=0;c.gotL=[];c.avail=[];c.nukeGot=0;c.dmgBy={}}
// v234 : server-checked car run-over (driver reports , server checks car/speed/dist/cooldown , damage through applyPd -> brDmg in BR)
function vhit234(r,ws,m){if(!r||!r.state||!r.state.on||!ws.inGame||!ws.pal||!ws.vt234)return;const now=Date.now();if(now<(r.state.cd||0))return;if(now-(ws.vT234||0)>1500||(ws.vh234||0)<6)return;
 if(!r.br&&!isPvp(r))return;const tg=r.clients.find(c=>c.id===m.to);if(!tg||tg===ws||!tg.inGame||!tg.pal)return;if((tg.prot||0)>now)return;if(!enemyOf(r,ws,tg))return;if(r.br&&ws.tm===tg.tm)return;if(r.mode==='1v1'&&(!r.round||now<r.round.t0))return;
 const vp=ws.vp234||ws.pos,tp=tg.pos;if(!vp||!tp||Math.hypot(vp[0]-tp[0],vp[1]-tp[1])>6)return;ws.vhc234=ws.vhc234||{};if(now-(ws.vhc234[tg.id]||0)<1000)return;ws.vhc234[tg.id]=now;
 const s=Math.min(Math.max(0,+m.s||0),ws.vh234+3);const d=vhd245(s);ws.prot=0;applyPd(r,ws,tg,d,0,'CAR')}
function vhd245(s){return Math.max(15,Math.min(100,Math.round((s-4)*6)))}
/* v245 : BR bot cars run people over , server side only (bots are server driven) ; v245 clients get fx + exact parked spot */
// v248 : driven BR car sync (parked cars , ids from shared seed cs248). only the driver can move a car , speed clamped , released on exit/leave
function sn248(r,M,ex){const s=JSON.stringify(M);for(const c of r.clients)if(c!==ex&&!c.bot&&c.readyState===1&&(c.bld242|0)>=248)send(c,s)}
function vown248(r,d){return r.clients.some(c=>c.id===d&&!c.bot&&c.inGame&&!c.dc)}
function vc248(r,ws,m){const B=r.br;if(!B||!B.vc248||!ws.inGame||ws.bot)return;const i=m.i;if(B.dd250&&B.dd250.has(i))return;if(!Number.isInteger(i)||i<0||i>=64||typeof m.x!=='number'||typeof m.z!=='number')return;let x=+m.x,z=+m.z;const y=Math.max(-5,Math.min(80,+m.y||0)),yw=+m.r||0;if(!isFinite(x)||!isFinite(z)||!isFinite(yw)||Math.abs(x)>3000||Math.abs(z)>3000)return;
 const now=Date.now();let c=B.vc248.get(i);
 if(c&&c.d&&c.d!==ws.id&&vown248(r,c.d))return;
 if(!c||c.d!==ws.id){if(ws.pos&&Math.hypot(ws.pos[0]-x,ws.pos[1]-z)>18)return;if(ws.vi248!=null&&ws.vi248!==i)vrl248(ws);c={d:ws.id,x,z,y,r:yw,T:now};B.vc248.set(i,c);ws.vi248=i}
 else{if(now-c.T<70)return;const dt=Math.min(2,(now-c.T)/1000),mx=45*dt+1.5,d=Math.hypot(x-c.x,z-c.z);if(d>mx){const k=mx/d;x=c.x+(x-c.x)*k;z=c.z+(z-c.z)*k}c.x=x;c.z=z;c.y=y;c.r=yw;c.T=now}
 sn248(r,{t:'vc248',i,d:ws.id,x:+x.toFixed(2),z:+z.toFixed(2),y:+y.toFixed(2),r:+yw.toFixed(3)},ws)}
function vx248(r,ws,m){const B=r&&r.br;if(!B||!B.vc248)return;const i=m.i;const c=B.vc248.get(i);if(!c||c.d!==ws.id)return;let x=+m.x,z=+m.z;if(isFinite(x)&&isFinite(z)){const dt=Math.min(2,(Date.now()-c.T)/1000),mx=45*dt+1.5,d=Math.hypot(x-c.x,z-c.z);if(d>mx){const k=mx/d;x=c.x+(x-c.x)*k;z=c.z+(z-c.z)*k}c.x=x;c.z=z}if(isFinite(+m.r))c.r=+m.r;c.d=0;c.T=Date.now();if(ws.vi248===i)ws.vi248=null;sn248(r,{t:'vx248',i,x:+c.x.toFixed(2),z:+c.z.toFixed(2),y:+(+c.y||0).toFixed(2),r:+(+c.r||0).toFixed(3)},ws)}
// v250 : driver blew the car up -> mark dead , free it , refuse more vc248 , relay to 248+ ; resumed 250+ clients get the dead list
function vd250(r,ws,m){const B=r&&r.br;if(!B||!B.vc248||ws.bot)return;const i=m.i;if(!Number.isInteger(i)||i<0||i>=64)return;if(!B.dd250)B.dd250=new Set();if(B.dd250.has(i))return;const c=B.vc248.get(i);if(!c||c.d!==ws.id)return;
 B.dd250.add(i);c.d=0;c.dead=1;c.T=Date.now();if(ws.vi248===i)ws.vi248=null;{const s_=JSON.stringify({t:'vd250',i,d:ws.id});for(const c_ of r.clients)if(c_!==ws&&!c_.bot&&c_.readyState===1&&(c_.bld242|0)>=250)send(c_,s_)}}
function vdl250(r,ws){const B=r&&r.br;if(!B||!B.dd250||!B.dd250.size||(ws.bld242|0)<250)return;const L=[...B.dd250];setTimeout(()=>{try{if(r.br!==B||ws.readyState!==1)return;for(const i of L)send(ws,{t:'vd250',i})}catch(e){}},1500)}
function vrl248(ws){const r=ws.room,i=ws.vi248;ws.vi248=null;const B=r&&r.br;if(!B||!B.vc248||i==null)return;const c=B.vc248.get(i);if(!c||c.d!==ws.id)return;c.d=0;sn248(r,{t:'vx248',i,x:+c.x.toFixed(2),z:+c.z.toFixed(2),y:+(+c.y||0).toFixed(2),r:+(+c.r||0).toFixed(3)},ws)}
function sn245(r,M){for(const c of r.clients)if(!c.bot&&c.readyState===1&&(c.bld242|0)>=245)send(c,M)}
function tm245(T,x,z){for(const c of T)if(Math.hypot(c.pos[0]-x,c.pos[1]-z)<2.8)return true;return false}
function rn245(r,b,v,now){const s=v.s||0;if(s<7||!b.pos)return;const fx=-Math.sin(b.yw),fz=-Math.cos(b.yw);const C=b.rnc245||(b.rnc245={});
 for(const tg of r.clients.slice()){if(tg===b||!tg.inGame||!tg.pal||tg.down||tg.air||!tg.pos||tg.tm===b.tm||tg.gulg||tg.gulgBot)continue;if(tg.bot?tg.dv240:((tg.bld242|0)<240||tg.vt234))continue;if((tg.prot||0)>now||now-(tg.lnd245||0)<5000)continue;
  const dx=tg.pos[0]-b.pos[0],dz=tg.pos[1]-b.pos[1];if(Math.abs(dx)>3.2||Math.abs(dz)>3.2)continue;const lf=dx*fx+dz*fz,ls=Math.abs(dx*fz-dz*fx);if(lf<-1.2||lf>3||ls>1.5)continue;
  const ty=tg.bot?(tg.y||0):(+tg.py||0)-1.6;if(Math.abs(ty-(b.y||0))>2.5)continue;if(now-(C[tg.id]||0)<1500)continue;C[tg.id]=now;
  sn245(r,{t:'bvh245',d:b.id,v:tg.id,fx:+fx.toFixed(2),fz:+fz.toFixed(2),s:+s.toFixed(1)});applyPd(r,b,tg,vhd245(s),0,'RAN OVER');v.s*=.75;if(!b.dv240)return}}
function hb281ok(ws,tg,m,W){const e=m.e,o=m.o;if(!Array.isArray(e)||e.length!==3)return false;const ex=+e[0],ey=+e[1],ez=+e[2];if(!isFinite(ex)||!isFinite(ey)||!isFinite(ez))return false;
 if(tg.pos){if(Math.hypot(ex-tg.pos[0],ez-tg.pos[1])>4.5)return false;if(typeof tg.py==='number'&&tg.py&&Math.abs(ey-tg.py)>4.5)return false}
 if(Array.isArray(o)&&o.length===3){const ox=+o[0],oy=+o[1],oz=+o[2];if(!isFinite(ox)||!isFinite(oy)||!isFinite(oz))return false;if(ws.pos&&Math.hypot(ox-ws.pos[0],oz-ws.pos[1])>8)return false;if(Math.hypot(ex-ox,ey-oy,ez-oz)>(W.far||80)*1.15+6)return false}else if(ws.pos&&tg.pos){}return true}
function onPhit(r,ws,m){ws.shotSince=1;if(!r.state.on||!isPvp(r)||!ws.inGame||!ws.pal)return;const now=Date.now();if(now<(r.state.cd||0))return;
 ws.hits=(ws.hits||[]).filter(t=>now-t<1000);if(ws.hits.length>=22)return;ws.hits.push(now);
 // per-gun checks from the shooter's real loadout (attachments included)
 const sl=(m.g|0)===1?1:0,W=ws.lo&&ws.lo[sl];let cap=400;
 if(W){const shot=m.sid|0;ws.tok=ws.tok||[2,2];ws.tokT=ws.tokT||[now,now];ws.tok[sl]=Math.min(2,ws.tok[sl]+(now-ws.tokT[sl])/1000/(W.rate*0.8));ws.tokT[sl]=now;
  // one shot can hit several players (pellets/splash): only count a token once per shot burst window
  if(!(ws.lastShot&&ws.lastShot[sl]&&now-ws.lastShot[sl]<15)){if(ws.tok[sl]<1){ws.rej=(ws.rej||0)+1;return}ws.tok[sl]-=1}ws.lastShot=ws.lastShot||[0,0];ws.lastShot[sl]=now}
 const tg=r.clients.find(c=>c.id===m.to);if(!tg||!tg.inGame||!tg.pal||tg===ws)return;if((tg.prot||0)>now)return;if(r.state.sub==='tdm'&&r.mode==='pvp'&&tg.tm===ws.tm)return;
 if(r.mode==='1v1'&&(!r.round||now<r.round.t0))return;
 if(r.br)CURRS207=!!(r.state&&r.state.rs);if(r.br&&ws.pos&&tg.pos&&!(W&&W.boom)&&Math.hypot(ws.pos[0]-tg.pos[0],ws.pos[1]-tg.pos[1])>3&&!brLos205(ws.pos[0],ws.pos[1],tg.pos[0],tg.pos[1])){ws.rej=(ws.rej||0)+1;return}if(r.br&&ws.pos&&tg.pos&&!(W&&W.boom)&&!losE214(r,ws,tg)){ws.rej=(ws.rej||0)+1;return}
 if(ws.pos&&tg.pos){const dist=Math.hypot(ws.pos[0]-tg.pos[0],ws.pos[1]-tg.pos[1]);if(dist>(W?W.far*1.15+6:160)){ws.rej=(ws.rej||0)+1;return}if(W)cap=Math.min(400,maxHit(W,dist))}
 if((ws.bld242|0)>=281&&W&&!W.boom&&!hb281ok(ws,tg,m,W)){ws.rej=(ws.rej||0)+1;ws.hbr281=(ws.hbr281||0)+1;return}
 if(W&&W.burn&&m.b){const per=Math.max(1,Math.round(W.dmg*W.burn*20*0.25));tg.burnQ={by:ws.id,left:6,per,w:W.n};}
 m.d=Math.round(Math.min(+m.d||0,cap));
 const d=Math.max(0,Math.min(400,+m.d||0));if(!d)return;ws.prot=0;applyPd(r,ws,tg,d,m.h?1:0,String(m.w||'').slice(0,16),sl)}
function applyPd(r,ws,tg,d,h,wn,sl){if(gtOf(r)==='br')return brDmg(r,ws,tg,d,h,wn,sl);const now=Date.now();let bs=0;if(hasPk(tg,'bombsquad')&&(wn==='RPG LAUNCHER'||wn==='RAY GUN')){d=Math.round(d*.6);bs=1}if((tg.armU||0)>now&&d<900){d=Math.max(1,Math.round(d*.35))}const d0_267=d;if(gtOf(r)==='hc267')d=Math.max(1,Math.round(d*HC267));const hpBefore=tg.php;tg.php-=d;if(tg!==ws)ws.dm218=(ws.dm218||0)+Math.max(0,Math.min(d,hpBefore>0?hpBefore:0));tg.lastDmg=now;(tg.dmgBy=tg.dmgBy||{})[ws.id]=now;(ws.dealt=ws.dealt||{})[tg.id]=now;
 bcast(r,{t:'phit',to:tg.id,f:ws.id,d,hp:Math.max(0,tg.php|0),h,bs});
 if(tg.php<=0){tg.pal=false;tg.diedAt=now;tg.burnQ=null;ws.pk=(ws.pk||0)+1;tg.pd=(tg.pd||0)+1;if(r.mode==='pvp')obKill(r,ws,tg);if(!r.state.on)return;
  const md=[];const team=r.mode==='pvp'&&r.state.sub==='tdm';const mates=c=>team&&c!==ws&&c.tm===ws.tm;
  if(!r.firstBlood){r.firstBlood=1;md.push('FIRST BLOOD')}
  ws.kt=(ws.kt||[]).filter(t=>now-t<3000);ws.kt.push(now);if(ws.kt.length===2)md.push('DOUBLE KILL');else if(ws.kt.length===3)md.push('TRIPLE KILL');else if(ws.kt.length>=4)md.push('RAMPAGE');
  if(h)md.push('HEADSHOT');const dist=ws.pos&&tg.pos?Math.hypot(ws.pos[0]-tg.pos[0],ws.pos[1]-tg.pos[1]):0;if(dist>=30&&wn!=='MISSILE'&&wn!=='ATTACK HELI')md.push('LONGSHOT');
  if(ws.lastKiller===tg.id){md.push('REVENGE');ws.lastKiller=null}
  if(team&&(tg.kl||[]).some(k=>now-k.t<5000&&r.clients.some(c=>c.id===k.v&&mates(c))))md.push('PAYBACK');
  if(team&&Object.entries(tg.dealt||{}).some(([id,t])=>now-t<3000&&r.clients.some(c=>c.id===+id&&mates(c)&&c.pal)))md.push('SAVIOR');
  if((tg.ks||0)>=3)md.push('BUZZKILL');if((ws.dnk||0)>=3)md.push('COMEBACK');ws.dnk=0;
  if(hpBefore>=100&&d0_267>=100&&sl!==undefined)md.push('ONE SHOT ONE KILL');if(sl!==undefined&&ws.lastKillAt&&now-ws.lastKillAt<25)md.push('COLLATERAL');if(sl!==undefined)ws.lastKillAt=now;
  ws.kl=(ws.kl||[]).filter(k=>now-k.t<10000);ws.kl.push({v:tg.id,t:now});tg.lastKiller=ws.id;tg.dnk=(tg.dnk||0)+1;
  ws.ks=(ws.ks||0)+1;if([5,10,15,20].includes(ws.ks))md.push(ws.ks+' KILLSTREAK');if(md.length)send(ws,{t:'medal',m:md});
  if(hasPk(ws,'quickfix'))ws.lastDmg=0;
  {const streakKill=wn==='MISSILE'||wn==='ATTACK HELI';if(!streakKill)addPts(r,ws,100+(h?50:0));else if(hasPk(ws,'killchain'))addPts(r,ws,50)}if(ws.ks>=NUKE_KS&&!ws.nukeGot){ws.nukeGot=1;grant(ws,'nuke');stkSend(ws)}
  for(const id in (tg.dmgBy||{})){if(+id===ws.id||now-tg.dmgBy[id]>10000)continue;const a=r.clients.find(c=>c.id===+id);if(a&&a.inGame){a.as218=(a.as218|0)+1;addPts(r,a,50)}}
  const lostAv=tg.avail||[];tg.dmgBy={};tg.sp=0;tg.ks=0;tg.gotL=[];tg.nukeGot=0;tg.avail=lostAv;stkSend(tg);
  if(gtOf(r)==='cr267'){tg.ck267=0;if(ws!==tg&&ws.pal){ws.ck267=now+CK267;send(ws,{t:'ck267',ms:CK267})}}
  bcast(r,{t:'pkill',k:ws.id,v:tg.id,w:wn,h,sb:sb(r),ts:r.ts,kg:sl!==undefined&&ws.loRaw?ws.loRaw[sl]:null,kd:Math.round(dist||0),ks:ws.ks|0});
  obEndCheck(r,ws)}}

// health regen (5s after last damage; QUICK FIX kills start it instantly) , server-authoritative
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.state.on||!isPvp(r))continue;for(const c of r.clients){if(!c.inGame||!c.pal||c.php>=100||c.burnQ||c.down)continue;if(gtOf(r)==='hc267')continue;const qf=hasPk(c,'quickfix');if(now-(c.lastDmg||0)<(qf?2500:5000))continue;c.php=Math.min(100,c.php+(qf?13:8));send(c,{t:'php',hp:c.php|0})}}},500);
// v267 CRANKED : server-authoritative fuse , 30s after ur last kill u blow up
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.state.on||r.mode!=='pvp'||gtOf(r)!=='cr267')continue;for(const c of r.clients){if(!c.ck267)continue;if(!c.inGame||!c.pal){c.ck267=0;continue}if(now<c.ck267)continue;c.ck267=0;c.pal=false;c.php=0;c.diedAt=now;c.burnQ=null;c.dmgBy={};c.pd=(c.pd||0)+1;c.ks=0;bcast(r,{t:'phit',to:c.id,f:0,d:200,hp:0,h:0});bcast(r,{t:'pkill',k:0,v:c.id,w:'CRANKED',h:0,sb:sb(r),ts:r.ts})}}},250);
// incendiary burn ticks (server-side, 6 ticks x 0.5s = 3s)
setInterval(()=>{for(const r of rooms.values()){if(!r.state.on||!isPvp(r))continue;for(const tg of r.clients){const q=tg.burnQ;if(!q)continue;if(!tg.inGame||!tg.pal||q.left<=0){tg.burnQ=null;continue}q.left--;const by=r.clients.find(c=>c.id===q.by);if(!by){tg.burnQ=null;continue}if((tg.prot||0)>Date.now())continue;applyPd(r,by,tg,q.per,0,q.w)}}},500);

// ================= INSTANT RECONNECT (slot hold) + BOT BACKFILL =================
const HOLD_MS=+process.env.DZ_HOLD_MS||60000;
function mkTok(){return require('crypto').randomBytes(12).toString('hex')}
// v241 BLACKOUT RUN squad : plan + contracts + LZ hold + downs , all server side , 1s tick
function xoSrv241(r){xoStop241(r,1);const P=BRL207.POI,n=P.length;const ix=[...Array(n).keys()].sort(()=>Math.random()-.5);const s=ix[0],c=ix.slice(1,4),l=ix[4%n];
 const rest=ix.slice(5);const sp=P[s];let e=rest.length?rest.sort((a,b)=>Math.hypot(P[b].x-sp.x,P[b].z-sp.z)-Math.hypot(P[a].x-sp.x,P[a].z-sp.z))[0]:ix[1];
 const pe=P[e];let x=pe.x,z=pe.z;for(let k=0;k<16;k++){const a=Math.random()*6.283,rr=pe.r+10+Math.random()*6,qx=pe.x+Math.cos(a)*rr,qz=pe.z+Math.sin(a)*rr;let ok=false;try{ok=ironLand207(qx,qz,2)}catch(_){}if(ok){x=qx;z=qz;break}}
 x=Math.round(x*10)/10;z=Math.round(z*10)/10;
 r.xo241={s,c,l,e,x,z,cm:0,cr:0,ld:0,h:45,ph:'loot',dn:{},bo:{},res:null,
  pl:{s,c,l,e,x,z,sn:sp.n,cn:c.map(i=>P[i].n),ln:P[l].n,en:pe.n}};
 r.xo241.i=setInterval(()=>{try{xoTick241(r)}catch(err){console.warn('xo tick',err)}},1000);return r.xo241}
function xoStop241(r,clear){const X=r&&r.xo241;if(!X)return;if(X.i){clearInterval(X.i);X.i=null}if(clear)r.xo241=null}
function xoSt241(r){const X=r.xo241;return {t:'xs241',zs:zsOk243(r)?1:0,gs:(zsOk243(r)&&gsOk249(r))?1:0,cr:X.cr,cm:X.cm,ld:X.ld,ph:X.ph,h:X.h,dn:X.dn,bo:Object.keys(X.bo).map(Number),res:X.res||0}}
function xoTick241(r){const X=r.xo241;if(!X||X.res||!r.state.on||!r.state.xr241){xoStop241(r);return}
 const P=inG(r).filter(c=>!c.bot);if(!P.length){X.res='abort';r.state.on=false;xoStop241(r);return}
 for(const c of P){if(X.bo[c.id])continue;if(c.al241===0){if(X.dn[c.id]==null)X.dn[c.id]=30;else if(--X.dn[c.id]<=0){delete X.dn[c.id];X.bo[c.id]=1}}else delete X.dn[c.id]}
 for(const k in X.dn)if(!P.some(c=>c.id===+k))delete X.dn[k];
 const al=P.filter(c=>c.al241!==0&&!X.bo[c.id]);
 if(X.ph==='loot'&&X.cr>=3&&X.ld)X.ph='exfil';
 if(X.ph==='exfil'&&al.some(c=>c.pos&&Math.hypot(c.pos[0]-X.x,c.pos[1]-X.z)<14))X.h--;
 if(X.h<=0){X.h=0;X.res='win';X.ph='done'}else if(!P.some(c=>!X.bo[c.id])){X.res='wipe';X.ph='done'}
 bcast(r,xoSt241(r));
 if(X.res){r.state.on=false;r.state.wave=0;xoStop241(r)}}
function dropClient(r,ws){try{vrl248(ws)}catch(e){}const i=r.clients.indexOf(ws);if(i>=0)r.clients.splice(i,1);bcast(r,{t:'leave',id:ws.id});pvLeft(r);if(!r.clients.some(c=>!c.bot)){if(r.br)brStop(r);gbStop(r);r.clients=[];xoStop241(r,1);rooms.delete(r.key);return}pickHost(r)}
function holdClient(r,ws){ws.dc=Date.now();const others=r.clients.some(c=>c!==ws&&!c.bot&&!c.dc&&c.inGame);
 if(r.mode==='pvp'&&r.pub&&gtOf(r)!=='br'&&others&&ws.inGame)gbOn(r,ws);else bcast(r,{t:'ghost',id:ws.id,v:1});
 if(others)pickHost(r);ws.dcT=setTimeout(()=>dcExpire(r,ws),HOLD_MS)}
function dcExpire(r,ws){if(!ws.dc||!r.clients.includes(ws))return;rkQuit274(r,ws);if(ws.gbot&&r.state.on){ws.dc=0;ws.dcGone=1;return}ws.dc=0;dropClient(r,ws)}
function tryResume(r,ws,tok){if(typeof tok!=='string'||!/^[a-f0-9]{24}$/.test(tok))return false;const g=r.clients.find(c=>c!==ws&&c.stok===tok&&(c.dc||c.gbot&&!c.dcGone));if(!g)return false;
 clearTimeout(g.dcT);const now=Date.now();const wasBot=!!g.gbot;
 if(wasBot&&!g.pal&&r.state.on){g.pal=true;g.php=100;g.prot=now+2500;bcast(r,{t:'resp',id:g.id})}
 const skip=new Set(['isAlive','dc','dcT','gbot','gbp','losBy','gcool','bot','trl']);for(const k of Object.keys(g)){if(k[0]==='_'||skip.has(k)||typeof g[k]==='function')continue;ws[k]=g[k]}
 ws.dc=0;ws.bot=g.bot&&!wasBot?g.bot:0;if(g.rname){ws.name=g.rname;ws.rname=null}g.inGame=false;g.dc=0;g.gbot=0;
 const ni=r.clients.indexOf(ws);if(ni>=0)r.clients.splice(ni,1);const gi=r.clients.indexOf(g);if(gi>=0)r.clients[gi]=ws;else r.clients.push(ws);
 if(r.host===g)r.host=ws;if(r.br&&r.br.pitQ)r.br.pitQ=r.br.pitQ.map(c=>c===g?ws:c);
 bcast(r,{t:'look',p:pinfo(ws)},ws);bcast(r,{t:'ghost',id:ws.id,v:0},ws);if(wasBot)bcast(r,{t:'gbot',id:ws.id,v:0},ws);pickHost(r);
 ws.resumeInfo={resume:1,bot:wasBot?1:0,pos:wasBot&&g.gpos?g.gpos:null,hp:ws.php|0,al:ws.pal?1:0,tm:ws.tm|0};return true}
// ---- backfill bot : walks the room's recorded walkable trail graph , shoots only at players whose own client sees it ----
function gbRec(r,ws,m){if(ws.bot||!ws.pal||typeof m.x!=='number')return;const now=Date.now();const W=r.walk&&r.walk.t0===r.state.t0?r.walk:(r.walk={t0:r.state.t0,p:[]});const T=ws.trl||(ws.trl={li:-1,lt:0});if(now-T.lt<300)return;T.lt=now;
 const y=+m.y||0;const P=W.p;const L=T.li>=0?P[T.li]:null;const d=L?Math.hypot(L.x-m.x,L.z-m.z):1e9;if(L&&d<2.2&&Math.abs(L.y-y)<.6)return;if(P.length>=1600){T.li=-1;return}
 const nd={x:+m.x,y,z:+m.z,n:[]};const i=P.length;P.push(nd);if(L&&d<7&&Math.abs(L.y-y)<2.5){nd.n.push(T.li);L.n.push(i)}
 for(let j=Math.max(0,i-400);j<i;j++){const q=P[j];if(j!==T.li&&Math.abs(q.x-nd.x)<1.1&&Math.abs(q.z-nd.z)<1.1&&Math.abs(q.y-y)<.5){nd.n.push(j);q.n.push(i)}}T.li=i}
function gbOn(r,c){c.gbot=1;c.bot=1;c.rname=c.rname||c.name;c.name=('BOT ('+c.rname+')').slice(0,22);c.losBy={};c.gcool=0;c.gpos=c.gpos||[c.pos?c.pos[0]:0,0,c.pos?c.pos[1]:0];c.gbp=null;try{const L209=[];ARS.forEach((a,i)=>{if(a&&!a.boom)L209.push(i)});if(L209.length)c.lw=L209[Math.random()*L209.length|0]}catch(e){}bcast(r,{t:'look',p:pinfo(c)});bcast(r,{t:'gbot',id:c.id,v:1});if(!r.gbIv)r.gbIv=setInterval(()=>{try{gbTick(r)}catch(e){console.warn('gb',e&&e.message)}},100)}
function gbStop(r){if(r.gbIv){clearInterval(r.gbIv);r.gbIv=null}}
function gbNear(P,x,z){let b=-1,bd=1e9;for(let i=0;i<P.length;i++){const d=Math.hypot(P[i].x-x,P[i].z-z);if(d<bd){bd=d;b=i}}return b}
function gbTick(r){const bots=r.clients.filter(c=>c.gbot);if(!bots.length||!r.state.on){if(!r.state.on){for(const b of bots){const i=r.clients.indexOf(b);if(i>=0)r.clients.splice(i,1);bcast(r,{t:'leave',id:b.id})}}gbStop(r);return}
 const now=Date.now(),P=(r.walk&&r.walk.p)||[],team=r.state.sub==='tdm';
 for(const b of bots){if(!b.inGame)continue;const G=b.gpos||(b.gpos=[0,0,0]);
  if(!b.pal){if(now-(b.diedAt||0)>3200&&gtOf(r)!=='sd'){const en=inG(r).filter(o=>o!==b&&o.pal&&o.pos&&(!team||o.tm!==b.tm));let best=-1,bs=-1;for(let k=0;k<24&&P.length;k++){const i=(Math.random()*P.length)|0;const s=Math.min(60,...en.map(o=>Math.hypot(P[i].x-o.pos[0],P[i].z-o.pos[1])),60);if(s>bs){bs=s;best=i}}if(best>=0){G[0]=P[best].x;G[1]=P[best].y;G[2]=P[best].z;b.gbp={i:best,t:-1,pv:-1}}else if(b.bf469&&en.length){const o=en[(Math.random()*en.length)|0];G[0]=o.pos[0]+(Math.random()-.5)*30;G[2]=o.pos[1]+(Math.random()-.5)*30}b.pal=true;b.php=100;b.prot=now+2500;bcast(r,{t:'resp',id:b.id})}continue}
  if(!b.gbp||b.gbp.i>=P.length){const i=P.length?gbNear(P,G[0],G[2]):-1;b.gbp={i,t:-1,pv:-1};if(i>=0&&Math.hypot(P[i].x-G[0],P[i].z-G[2])>3)b.gbp.i=-1}
  // target : nearest real enemy ; visible = its own client reported line of sight to this bot very recently
  let tg=null,td=1e9,vis=false;for(const o of r.clients){if(o===b||!o.inGame||!o.pal||o.bot||o.dc||!o.pos||(team&&o.tm===b.tm))continue;const d=Math.hypot(o.pos[0]-G[0],o.pos[1]-G[2]);const v=(b.losBy[o.id]||0)>now-900&&d<60;if((v&&!vis)||(v===vis&&d<td)){tg=o;td=d;vis=v}}
  /* v622 fallback : a fresh room has no recorded walk graph , so the bots had nowhere to go and stood still until someone ran a lap . now they steer straight at the nearest enemy , or wander a point , until the graph fills */
  if(P.length<4){const spd0=(vis?2.6:4.8)*MOVE209;let tx=null,tz=null;
   if(tg&&tg.pos){tx=tg.pos[0];tz=tg.pos[1]}
   else{if(!b.wf||now>(b.wfT||0)){b.wf=[(Math.random()-.5)*70,(Math.random()-.5)*70];b.wfT=now+12000}tx=b.wf[0];tz=b.wf[1]}
   const fdx=tx-G[0],fdz=tz-G[2],fd=Math.hypot(fdx,fdz)||1;
   if(fd>(tg?3:2)){const st=spd0*.1;G[0]+=fdx/fd*st;G[2]+=fdz/fd*st;if(!vis)b.yw=Math.atan2(-fdx,-fdz)}
   if(tg&&vis)b.yw=Math.atan2(-(tg.pos[0]-G[0]),-(tg.pos[1]-G[2]));b.pos=[G[0],G[2]]}
  const g=b.gbp;const spd=(vis?2.6:4.8)*MOVE209;
  if(g.i>=0){if(g.t<0){const nb=P[g.i].n.filter(j=>j!==g.pv);const L=nb.length?nb:P[g.i].n;if(L.length){let pick=L[(Math.random()*L.length)|0];if(tg&&Math.random()<.7){let bd=1e9;for(const j of L){const d=Math.hypot(P[j].x-tg.pos[0],P[j].z-tg.pos[1]);if(d<bd){bd=d;pick=j}}}if(vis&&td<14&&Math.random()<.5)pick=L[(Math.random()*L.length)|0];g.t=pick}}
   if(g.t>=0){const q=P[g.t],dx=q.x-G[0],dz=q.z-G[2],d=Math.hypot(dx,dz),st=spd*.1;if(d<=st){G[0]=q.x;G[2]=q.z;G[1]=q.y;g.pv=g.i;g.i=g.t;g.t=-1}else{G[0]+=dx/d*st;G[2]+=dz/d*st;const p0=P[g.i];const f=1-d/Math.max(.01,Math.hypot(q.x-p0.x,q.z-p0.z));G[1]=p0.y+(q.y-p0.y)*Math.max(0,Math.min(1,f));if(!vis)b.yw=Math.atan2(-dx,-dz)}}}
  if(tg&&vis)b.yw=Math.atan2(-(tg.pos[0]-G[0]),-(tg.pos[1]-G[2]));b.pos=[G[0],G[2]];
  // shoot
  if(tg&&vis&&now>b.gcool&&!(tg.prot>now)&&!(b.prot>now)){b.gcool=now+380+Math.random()*420;const pH=Math.max(.12,Math.min(.5,.56-td/80));const hit=Math.random()<pH;const ty=(tg.py||0)+1.2;bcast(r,{t:'sh',f:b.id,e:[+(tg.pos[0]+(hit?0:(Math.random()-.5)*2.4)).toFixed(2),+(ty+(hit?0:Math.random()*.8)).toFixed(2),+(tg.pos[1]+(hit?0:(Math.random()-.5)*2.4)).toFixed(2)],s:0,p:0,b:0,r:0});
   if(hit){const dm=Math.round((16+Math.random()*10)*(td<15?1.15:1));applyPd(r,b,tg,dm,0,'RIFLE');if(!r.state.on)return}}
  bcast(r,{t:'st',f:b.id,x:+G[0].toFixed(2),y:+G[1].toFixed(2),z:+G[2].toFixed(2),yw:+(b.yw||0).toFixed(3),pt:0,w:b.lw|0,a:vis?1:0,al:b.pal?1:0,hp:Math.max(0,b.php|0),sl:0,pf:0,pr:(b.prot||0)>now?1:0,tm:b.tm|0})}}


// ================= v130 equipment : lethals / tacticals (server-authoritative damage) , melee , field upgrades =================
const EQSV={'FRAG':{c:'l',n:2,R:7},'STICKY BOMB':{c:'l',n:1,R:5.5},'FIREBOMB':{c:'l',n:1,R:3.6},'THROWING AXE':{c:'l',n:1},'SMOKE':{c:'t',n:2},'FLASH':{c:'t',n:2},'STUN':{c:'t',n:2},'DECOY':{c:'t',n:1},'SEMTEX':{c:'l',n:1,R:6},'MOLOTOV':{c:'l',n:1,R:4},'CLAYMORE':{c:'l',n:2,R:5},'STIM':{c:'t',n:1}};
const MELS={'COMBAT KNIFE':{r:2.4,d:100},'MACHETE':{r:3.0,d:100},'BATON':{r:2.5,d:55},'SHOVEL':{r:2.6,d:100}};
function eqLife(r,ws){const k=r.state.t0+':'+(ws.lifeN|0);if(ws.eqK!==k){ws.eqK=k;ws.eqU={l:0,t:0};ws.eqRef=0;ws.eqPend=[]}}
function eqFoe(r,ws,c){if(c===ws)return true;if(r.mode==='pvp'&&r.state.sub==='tdm'&&c.tm===ws.tm)return false;return true}
function eqMsg(r,ws,m){if(process.env.DZ_TEST_HOOK)console.log('eq',m.t,m.k||'',m.to||'');if(!r.state.on||!isPvp(r)||gtOf(r)==='br'||!ws.inGame)return;const now=Date.now();eqLife(r,ws);
 if(m.t==='thr'){if(!ws.pal)return;const D=EQSV[m.k];if(!D||!Array.isArray(m.o)||!Array.isArray(m.v))return;const cap=D.n*(1+Math.min(2,ws.eqRef|0));if(ws.eqU[D.c]>=cap)return;ws.eqU[D.c]++;if(m.k==='STIM'){ws.healQ=2;ws.healA=50;return}ws.eqPend.push({k:m.k,t:now});const o=m.o.slice(0,3).map(Number),v=m.v.slice(0,3).map(Number);if(![...o,...v].every(isFinite))return;for(const c of r.clients)if(c!==ws&&!c.bot)send(c,{t:'thr',f:ws.id,k:m.k,o,v,ry:+m.ry||0});return}
 if(m.t==='thx'){const D=EQSV[m.k];if(!D)return;const i=ws.eqPend.findIndex(p=>p.k===m.k&&now-p.t<(p.k==='CLAYMORE'?120000:15000));if(i<0){if(process.env.DZ_TEST_HOOK)console.log('thx nopend',m.k,JSON.stringify(ws.eqPend));return}ws.eqPend.splice(i,1);const x=+m.x,y=+m.y||0,z=+m.z;if(!isFinite(x)||!isFinite(z))return;if(ws.pos&&Math.hypot(ws.pos[0]-x,ws.pos[1]-z)>60)return;
  for(const c of r.clients)if(c!==ws&&!c.bot)send(c,{t:'thx',f:ws.id,k:m.k,x,y,z});
  const hitable=c=>c.inGame&&c.pal&&c.pos&&!((c.prot||0)>now)&&eqFoe(r,ws,c);
  if(m.k==='FRAG'||m.k==='STICKY BOMB'||m.k==='SEMTEX'||m.k==='CLAYMORE'){for(const c of r.clients.slice()){if(!hitable(c))continue;const d=Math.hypot(c.pos[0]-x,c.pos[1]-z);if(d>D.R)continue;let dm=(m.k==='FRAG'||m.k==='CLAYMORE')?Math.max(20,130*(1-d/D.R)):Math.max(30,160*(1-d/D.R));if(m.to&&c.id===m.to&&(m.k==='STICKY BOMB'||m.k==='SEMTEX')&&d<2.5)dm=220;if(c===ws)dm=Math.min(dm*.5,ws.php-1);dm=Math.round(dm);if(dm>0){applyPd(r,ws,c,dm,0,m.k);if(!r.state.on)return}}}
  else if(m.k==='THROWING AXE'){const c=r.clients.find(q=>q.id===m.to);if(c&&c!==ws&&hitable(c)&&Math.hypot(c.pos[0]-x,c.pos[1]-z)<2.2&&(!ws.pos||Math.hypot(ws.pos[0]-x,ws.pos[1]-z)<40))applyPd(r,ws,c,150,0,'THROWING AXE')}
  else if(m.k==='FIREBOMB'){(r.eqF=r.eqF||[]).push({x,z,by:ws,end:now+6000})}else if(m.k==='MOLOTOV'){(r.eqF=r.eqF||[]).push({x,z,by:ws,end:now+6000,R:4,wn:'MOLOTOV'})}
  return}
 if(m.t==='mel'){if(!ws.pal||now-(ws.melT||0)<330)return;ws.melT=now;const k=MELS[m.k]?m.k:'COMBAT KNIFE',M=MELS[k];const c=r.clients.find(q=>q.id===m.to);if(!c||c===ws||!c.inGame||!c.pal||!c.pos||!ws.pos||(c.prot||0)>now||!eqFoe(r,ws,c))return;if(Math.hypot(c.pos[0]-ws.pos[0],c.pos[1]-ws.pos[1])>M.r+1.2)return;ws.prot=0;applyPd(r,ws,c,M.d,0,k);return}
 if(m.t==='melsw'||m.t==='melo'){if(now-(ws.mlT||0)<120&&m.t==='melsw')return;ws.mlT=now;const o=m.t==='melo'?{t:'melo',f:ws.id,on:m.on?1:0,k:MELS[m.k]?m.k:''}:{t:'melsw',f:ws.id};for(const c of r.clients)if(c!==ws&&!c.bot)send(c,o);return}
 if(m.t==='fux'){if(!ws.pal||now-(ws.fuT||0)<20000)return;ws.fuT=now;const k=String(m.k||'');if(k==='FIELD MEDKIT'){ws.healQ=6;return}if(k==='AMMO BOX'||k==='DEPLOY SHIELD'){const o={t:'fux',f:ws.id,k,x:+m.x||0,y:+m.y||0,z:+m.z||0,yw:+m.yw||0};if(k==='AMMO BOX')(r.eqBox=r.eqBox||[]).push({x:o.x,z:o.z,by:ws,end:now+30000});for(const c of r.clients)if(c!==ws&&!c.bot)send(c,o)}return}
 if(m.t==='eqr'){if(now-(ws.eqrT||0)<10000)return;const ok=(r.eqBox||[]).some(b=>b.end>now&&ws.pos&&Math.hypot(b.x-ws.pos[0],b.z-ws.pos[1])<3&&(b.by===ws||!(r.mode==='pvp'&&r.state.sub==='tdm')||b.by.tm===ws.tm));if(!ok)return;ws.eqrT=now;ws.eqRef=Math.min(2,(ws.eqRef|0)+1);return}}
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.state||!r.state.on)continue;
 if(r.eqF&&r.eqF.length){r.eqF=r.eqF.filter(f=>f.end>now);for(const f of r.eqF){for(const c of r.clients.slice()){if(!c.inGame||!c.pal||!c.pos||(c.prot||0)>now||!eqFoe(r,f.by,c))continue;if(Math.hypot(c.pos[0]-f.x,c.pos[1]-f.z)>(f.R||3.6))continue;const dm=c===f.by?Math.min(4,c.php-1):9;if(dm>0){applyPd(r,f.by,c,dm,0,f.wn||'FIREBOMB');if(!r.state.on)break}}}}
 if(r.eqBox)r.eqBox=r.eqBox.filter(b=>b.end>now);
 for(const c of r.clients){if(c.healQ>0&&c.pal&&c.inGame){c.healQ--;c.php=Math.min(100,(c.php|0)+(c.healA||17));if(c.healQ<=0)c.healA=0;send(c,{t:'php',hp:c.php})}else if(!c.pal)c.healQ=0}}},500);

function onResp(r,ws){if(r.nukeOn)return;if(!r.state.on||r.mode!=='pvp'||!ws.inGame||ws.pal||gtOf(r)==='br')return;if(gtOf(r)==='sd')return;if(Date.now()-(ws.diedAt||0)<(r.state.map==='SHIPMENT'?1200:2500))return;ws.pal=true;ws.php=100;ws.prot=Date.now()+2500;ws.lifeN=(ws.lifeN|0)+1;ws.healQ=0;ws.healA=0;loResp(r,ws);bcast(r,{t:'resp',id:ws.id})}
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.state.on||!isPvp(r))continue;
 if(r.mode==='pvp'&&now-r.state.t0>(gtOf(r)==='br'?BR_MAX_MS:pvT(r)))pvEnd(r,'time');
 if(r.mode==='1v1'&&r.round&&now-r.round.t0>ROUND_TIME){const g=inG(r).filter(c=>c.pal).sort((a,b)=>b.php-a.php);const w=g.length>=2&&g[0].php===g[1].php?null:(g[0]&&g[0].id);endRound(r,w)}}},500);

// ================= FRIENDS + PARTY (names only , no free chat) =================
const FRF=process.env.DZ_FRIENDS_FILE||path.join(os.homedir(),'dz_friends.json');let FR={u:{}};try{FR=JSON.parse(fs.readFileSync(FRF,'utf8'))||{u:{}};FR.u=FR.u||{}}catch(e){}
let frT=null;function frSave(){clearTimeout(frT);frT=setTimeout(()=>{try{fs.writeFileSync(FRF+'.tmp',JSON.stringify(FR));fs.renameSync(FRF+'.tmp',FRF)}catch(e){console.warn('friends save',e.message)}},400)}
const PRES=new Map(),FREQ=new Map(),PARTY=new Map();let reqN=1,ptN=1;const QMSG=['gg','run it back','nice shot','1 more?','lets go','ty'];
function frCode(pid){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';if(pid){const h=require('crypto').createHash('sha256').update('dzfc:'+pid).digest();let c='';for(let i=0;i<6;i++)c+=A[h[i]&31];return c}for(;;){let c='';for(let i=0;i<6;i++)c+=A[Math.random()*A.length|0];if(!Object.values(FR.u).some(u=>u.code===c))return c}}
function frSync(ws,fl){const me=FR.u[ws.pid];if(!me||!Array.isArray(fl))return;const cl=[];for(const x of fl.slice(0,150)){const p=x&&String(x.pid||'');if(!/^[a-z0-9]{12,24}$/.test(p)||p===ws.pid)continue;cl.push(p);const o=frU(p,FR.u[p]?null:clean(x.name,14)||'Player');if(me.b.includes(p)||o.b.includes(ws.pid))continue;if(((o.cl||[]).includes(ws.pid)||o.f.includes(ws.pid))&&!me.f.includes(p)){me.f.push(p);if(!o.f.includes(ws.pid))o.f.push(ws.pid);frPush(p)}}me.cl=cl;frSave()}
function frPend(ws){const now=Date.now();for(const [k,q] of FREQ){if(now-q.t>7*864e5){FREQ.delete(k);continue}if(q.to===ws.pid&&!q.sent&&q.k==='fr'){const fu=FR.u[q.from];q.sent=1;send(ws,{t:'fr_in',rid:k,name:(fu&&fu.name)||'Player',k:'fr'})}}}
function frU(pid,name){let u=FR.u[pid];if(!u){u=FR.u[pid]={name:name||'Player',code:frCode(pid),f:[],b:[]};frSave()}if(u.code!==frCode(pid)){u.code=frCode(pid);frSave()}if(name&&u.name!==name){u.name=name;frSave()}return u}
function presGet203(p){if(!p)return null;const w=PRES.get(p);if(w&&w.readyState===1)return w;try{for(const c of wss.clients)if(c.pid===p&&c.readyState===1){PRES.set(p,c);return c}}catch(e){}return null}
function frWhere(ws){if(!ws||ws.readyState!==1)return 'offline';if(ws.inGame)return 'in match';if(ws.mmq)return 'searching';return 'in lobby'}
function frList(ws){const u=FR.u[ws.pid];if(!u)return;const pt=ws.ptid&&PARTY.get(ws.ptid);send(ws,{t:'fr_list',code:u.code,f:u.f.map(p=>{const o=FR.u[p]||{};const w=presGet203(p);return{pid:p,name:o.name||'?',st:frWhere(w),mode:w&&w.room?w.room.mode:''}}),b:u.b.map(p=>({pid:p,name:(FR.u[p]||{}).name||'?'})),party:pt?{id:pt.id,lead:pt.lead,m:pt.m.map(p=>{const w=presGet203(p);return {pid:p,name:(FR.u[p]||{}).name||'?',on:!!w,st:w?(w.inGame?'IN MATCH':w.mmq?'SEARCHING':'READY'):'OFFLINE',cls:w&&w.cls||'',pr:w&&w.look?w.look.pr|0:0,mode:w&&w.room?w.room.mode:''}})}:null})}
function frPush(pid){const w=presGet203(pid);if(w)frList(w)}
function frRate(ws){const now=Date.now();ws.frT=(ws.frT||[]).filter(t=>now-t<60000);if(ws.frT.length>=6){send(ws,{t:'fr_msg',m:'slow down , too many requests'});return false}ws.frT.push(now);return true}
function frTarget(r,m){if(m.code){const c=String(m.code).toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1').slice(0,6);const c2=String(m.code).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);const e=Object.entries(FR.u).find(([p,u])=>u.code===c||u.code===c2);if(e)return e[0];for(const p of PRES.keys())if(frCode(p)===c||frCode(p)===c2)return p;return null}if(m.pid&&FR.u[m.pid])return String(m.pid);const c=r.clients.find(x=>x.id===(m.id|0));return c&&c.pid||null}
function onSocial(r,ws,m){if(!ws.pid)return;const me=frU(ws.pid,ws.name);
 switch(m.t){
 case 'fr_get':if(m.cls)ws.cls=clean(m.cls,16);frList(ws);break;
 case 'fr_req':{if(!frRate(ws))return;const to=frTarget(r,m);if(!to){send(ws,{t:'fr_msg',m:'player not found'});return}if(to===ws.pid)return;const tu=frU(to);if(me.f.includes(to)){send(ws,{t:'fr_msg',m:'already friends'});return}if(tu.b.includes(ws.pid)||me.b.includes(to)){send(ws,{t:'fr_msg',m:'cant send to that player'});return}
  if((tu.cl||[]).includes(ws.pid)||tu.f.includes(ws.pid)){if(!me.f.includes(to))me.f.push(to);if(!tu.f.includes(ws.pid))tu.f.push(ws.pid);frSave();frList(ws);frPush(to);send(ws,{t:'fr_msg',m:'🤝 u and '+tu.name+' are friends now'});return}const tw=presGet203(to&&to);for(const [k,q] of FREQ)if(q.from===ws.pid&&q.to===to)FREQ.delete(k);const id=reqN++;FREQ.set(id,{from:ws.pid,to,t:Date.now(),k:'fr',sent:tw&&tw.readyState===1?1:0});if(!tw||tw.readyState!==1){send(ws,{t:'fr_msg',m:'friend request sent , '+tu.name+' will see it next time they log on'});return}send(tw,{t:'fr_in',rid:id,name:me.name,k:'fr'});send(ws,{t:'fr_msg',m:'friend request sent to '+tu.name});break}
 case 'fr_ans':{const q=FREQ.get(m.rid|0);if(!q||q.to!==ws.pid)return;FREQ.delete(m.rid|0);const fu=frU(q.from);if(q.k==='fr'){if(m.ok&&!me.b.includes(q.from)){if(!me.f.includes(q.from))me.f.push(q.from);if(!fu.f.includes(ws.pid))fu.f.push(ws.pid);frSave();const fw=presGet203(q.from);if(fw)send(fw,{t:'fr_msg',m:'🤝 '+me.name+' accepted ur friend request'});send(ws,{t:'fr_msg',m:'🤝 u and '+fu.name+' are friends now'})}else{const fw=presGet203(q.from);if(fw)send(fw,{t:'fr_msg',m:me.name+' declined'})}frPush(q.from);frList(ws)}
  else if(q.k==='pt'){const pt=PARTY.get(q.pt);if(m.ok&&pt&&pt.m.length<6){ptLeave(ws,true);if(!pt.m.includes(ws.pid))pt.m.push(ws.pid);ws.ptid=pt.id;ptPush(pt);if(ws.vc)vcMsg(ws,{t:'vc_on',v:1});const lw=presGet203(pt.lead);if(lw)send(lw,{t:'fr_msg',m:'🎉 '+me.name+' joined ur party'})}else{const fw=presGet203(q.from);if(fw)send(fw,{t:'fr_msg',m:me.name+' declined the party invite'})}}
  else if(q.k==='ch203'){const fw=presGet203(q.from);if(!m.ok){if(fw)send(fw,{t:'fr_msg',m:me.name+' declined ur 1v1'});break}if(!fw||Date.now()-q.t>45000){send(ws,{t:'fr_msg',m:'that 1v1 challenge expired'});break}if(fw.inGame){send(ws,{t:'fr_msg',m:fu.name+' is in a match rn'});send(fw,{t:'fr_msg',m:me.name+' accepted ur 1v1 but ur in a match'});break}if(ws.inGame){send(ws,{t:'fr_msg',m:'finish ur match first'});send(fw,{t:'fr_msg',m:me.name+' is in a match rn'});break}let rn='c1v1-';while(rn.length<11)rn+='abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0];send(fw,{t:'ch203go',room:rn,vs:me.name});send(ws,{t:'ch203go',room:rn,vs:fu.name})}break}
 case 'ch203':{if(!frRate(ws))return;const to=String(m.pid||'');if(!to||to===ws.pid||!me.f.includes(to)){send(ws,{t:'fr_msg',m:'u can only 1v1 ur friends'});return}const tu=frU(to);if(tu.b.includes(ws.pid)||me.b.includes(to)){send(ws,{t:'fr_msg',m:'cant challenge that player'});return}if(ws.inGame){send(ws,{t:'fr_msg',m:'finish ur match first'});return}const tw=presGet203(to);if(!tw){send(ws,{t:'fr_msg',m:tu.name+' is offline rn'});return}if(tw.inGame){send(ws,{t:'fr_msg',m:tu.name+' is in a match rn , try again after'});return}for(const [k,q] of FREQ)if(q.k==='ch203'&&q.from===ws.pid&&q.to===to)FREQ.delete(k);const id=reqN++;FREQ.set(id,{from:ws.pid,to,t:Date.now(),k:'ch203'});send(tw,{t:'fr_in',rid:id,name:me.name,k:'ch203'});send(ws,{t:'fr_msg',m:'⚔️ 1v1 challenge sent to '+tu.name+' , waiting for them to accept'});break}
 case 'fr_rm':{const p=String(m.pid||'');me.f=me.f.filter(x=>x!==p);if(FR.u[p])FR.u[p].f=FR.u[p].f.filter(x=>x!==ws.pid);frSave();frList(ws);frPush(p);break}
 case 'fr_block':{const p=String(m.pid||'');if(!FR.u[p])return;try{vcDrop(ws,[p])}catch(e){}me.f=me.f.filter(x=>x!==p);FR.u[p].f=FR.u[p].f.filter(x=>x!==ws.pid);if(!me.b.includes(p))me.b.push(p);frSave();for(const [k,q] of FREQ)if((q.from===p&&q.to===ws.pid))FREQ.delete(k);const pt=ws.ptid&&PARTY.get(ws.ptid);if(pt&&pt.m.includes(p)){const pw=presGet203(p);if(pw)ptLeave(pw)}frList(ws);frPush(p);break}
 case 'fr_unblock':{const p=String(m.pid||'');me.b=me.b.filter(x=>x!==p);frSave();frList(ws);break}
 case 'pt_inv':{if(!frRate(ws))return;const to=frTarget(r,m);if(!to||to===ws.pid)return;const tu=frU(to);if(tu.b.includes(ws.pid)||me.b.includes(to)){send(ws,{t:'fr_msg',m:'cant invite that player'});return}const tw=presGet203(to);if(!tw){send(ws,{t:'fr_msg',m:tu.name+' is offline rn'});return}
  let pt=ws.ptid&&PARTY.get(ws.ptid);if(!pt){pt={id:ptN++,lead:ws.pid,m:[ws.pid]};PARTY.set(pt.id,pt);ws.ptid=pt.id;ptPush(pt)}if(pt.m.includes(to)){send(ws,{t:'fr_msg',m:tu.name+' is already in ur party'});return}const id=reqN++;FREQ.set(id,{from:ws.pid,to,t:Date.now(),k:'pt',pt:pt.id});send(tw,{t:'fr_in',rid:id,name:me.name,k:'pt'});send(ws,{t:'fr_msg',m:'party invite sent to '+tu.name});break}
 case 'pt_leave':ptLeave(ws);break;
 case 'qm':{const i=m.i|0;if(i<0||i>=QMSG.length)return;const now=Date.now();if(now-(ws.qmT||0)<2500)return;ws.qmT=now;const pt=ws.ptid&&PARTY.get(ws.ptid);const tg=new Set();if(pt)pt.m.forEach(p=>tg.add(p));for(const c of r.clients)if(c.pid&&c.inGame)tg.add(c.pid);tg.delete(ws.pid);for(const p of tg){const w=presGet203(p);if(w&&!(FR.u[p]&&FR.u[p].b.includes(ws.pid)))send(w,{t:'fr_qm',name:me.name,m:QMSG[i]})}break}
 }}
setInterval(()=>{for(const pt of PARTY.values()){const sig=pt.m.map(p=>{const w=presGet203(p);return w?(w.inGame?'g':w.mmq?'q':'r')+(w.cls||''):'o'}).join(',');if(sig!==pt.sig){pt.sig=sig;ptPush(pt)}}},1500);

// ===== VOICE CHAT signaling : party members + everyone in the same room/lobby , blocked players never connect =====
function vcOK(a,b){if(!a||!b||a===b||!a.pid||!b.pid||a.bot||b.bot)return false;const sameP=!!(a.ptid&&a.ptid===b.ptid),sameR=!!(a.room&&a.room===b.room);if(!sameP&&(!sameR||(a.bld242|0)>=300||(b.bld242|0)>=300))return false;const ua=FR.u[a.pid],ub=FR.u[b.pid];if(ua&&ua.b.includes(b.pid))return false;if(ub&&ub.b.includes(a.pid))return false;return true}
function vcMates(ws){const S=new Set();const pt=ws.ptid&&PARTY.get(ws.ptid);if(pt)for(const p of pt.m){const w=presGet203(p);if(w)S.add(w)}if(ws.room&&ws.room.clients)for(const c of ws.room.clients)if(c&&!c.bot&&c.pid&&presGet203(c.pid)===c)S.add(c);return [...S].filter(w=>w&&w!==ws&&w.readyState===1&&vcOK(ws,w))}
function vcMsg(ws,m){if(!ws.pid)return;if(m.t==='vc_on'){ws.vc=!!m.v;for(const w of vcMates(ws)){if(ws.vc&&w.vc){send(ws,{t:'vc_peer',pid:w.pid,name:w.name});send(w,{t:'vc_peer',pid:ws.pid,name:ws.name})}else if(!ws.vc)send(w,{t:'vc_bye',pid:ws.pid})}return}
 if(m.t==='vc_sig'){const w=presGet203(String(m.to||''));if(!w||!vcOK(ws,w)||!ws.vc||!w.vc)return;const d=m.d&&typeof m.d=='object'?m.d:null;if(!d)return;const s=JSON.stringify(d);if(s.length>20000)return;send(w,{t:'vc_sig',from:ws.pid,d})}}
const PROF300={s:['fuck','fuk','shit','bitch','biatch','cunt','nigg','niga','fagg','fagot','whore','slut','pussy','pusy','retard','motherf','dildo','porn','penis','vagina','asshole','dumbass','jackass'],x:['fag','fags','ass','asses','dick','dicks','dik','cock','cocks','hoe','hoes','tit','tits','twat','wank','cum','nazi','kys','rape','raped','rapist']};
function prof300(t){return String(t).replace(/\S+/g,w=>{const n=w.toLowerCase().replace(/[0@4]/g,c=>c==='0'?'o':'a').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/[5$]/g,'s').replace(/7/g,'t').replace(/[^a-z]/g,'');if(!n)return w;const c=n.replace(/(.)\1+/g,'$1');const bad=PROF300.s.some(b=>n.includes(b)||c.includes(b))||PROF300.x.includes(n)||PROF300.x.includes(c);return bad?'*'.repeat(Math.min(w.length,12)):w})}
// v300 party text chat : party only , v300+ clients only , rate limited , filtered
function pcMsg300(ws,m){if(!ws.pid||(ws.bld242|0)<300)return;const pt=ws.ptid&&PARTY.get(ws.ptid);if(!pt||pt.m.length<2){send(ws,{t:'fr_msg',m:'join a party to chat'});return}
 const now=Date.now();ws.pcT300=(ws.pcT300||[]).filter(t=>now-t<10000);if(ws.pcT300.length>=5||now-(ws.pcL300||0)<600){if(now-(ws.pcW300||0)>3000){ws.pcW300=now;send(ws,{t:'fr_msg',m:'slow down , chat limit'})}return}
 let t=String(m.m||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,120);if(!t)return;ws.pcT300.push(now);ws.pcL300=now;t=prof300(t);
 const nm=(FR.u[ws.pid]&&FR.u[ws.pid].name)||ws.name||'Player';
 for(const p of pt.m){const w=presGet203(p);if(!w||w.readyState!==1||(w.bld242|0)<300)continue;if(p!==ws.pid&&FR.u[p]&&FR.u[p].b.includes(ws.pid))continue;send(w,{t:'pc300',pid:ws.pid,name:nm,m:t})}}
function vcDrop(ws,pids){for(const p of pids){const w=presGet203(p);if(w&&w!==ws){send(w,{t:'vc_bye',pid:ws.pid});send(ws,{t:'vc_bye',pid:p})}}}
function ptPush(pt){for(const p of pt.m){const w=presGet203(p);if(w)frList(w)}}
function ptLeave(ws,quiet){const pt=ws.ptid&&PARTY.get(ws.ptid);if(pt)try{vcDrop(ws,pt.m)}catch(e){}ws.ptid=0;if(!pt)return;pt.m=pt.m.filter(p=>p!==ws.pid);if(pt.lead===ws.pid)pt.lead=pt.m[0];if(pt.m.length<=1){for(const p of pt.m){const w=presGet203(p);if(w){w.ptid=0;frList(w)}}PARTY.delete(pt.id)}else ptPush(pt);if(!quiet)frList(ws)}
function ptQueue(r,ws,m){const pt=ws.ptid&&PARTY.get(ws.ptid);if(!pt)return;let n437=0;for(const p of pt.m){if(p===ws.pid)continue;const w=presGet203(p);if(!w||w.readyState!==1)continue;if(w.room===r&&(w.mmq||w.inGame))continue;send(w,{t:'pt_go',room:r.name,mode:r.mode,sub:m.sub||'ffa',lead:FR.u[ws.pid].name});n437++}if(PT437&&n437&&r.mode!=='1v1'){pt.go437=Date.now()+7000;pt.rk437=r.name}}
// v437 PT437: a party mate already queued or playing in this room anchors the rest of the party here , so mmRoute (quick play hop , ranked tier , ft267) cant send them to a different match
function ptAnc437(r,ws){if(!ws.ptid||r.mode==='1v1'||!PARTY.get(ws.ptid))return false;if(!r.clients.some(c=>c!==ws&&c.ptid===ws.ptid&&(c.mmq||c.inGame)))return false;if(r.state.on&&(gtOf(r)==='br'||inG(r).length>=capOf(r.mode,r.name)))return false;return true}
// v437 PT437: true while a queued party in this room still has mates on their way (pt_go sent , not arrived yet)
function ptWait437(r,now){for(const c of mmQ(r)){const p=c.ptid&&PARTY.get(c.ptid);if(!p||p.rk437!==r.name||!(p.go437>now))continue;for(const id of p.m){const w=presGet203(id);if(w&&!(w.room===r&&(w.mmq||w.inGame)))return p.go437}}return 0}
setInterval(()=>{const now=Date.now();for(const [k,q] of FREQ)if(now-q.t>60000)FREQ.delete(k)},10000);

// ================= DROP ZONE (battle royale) =================
const BRLAY=require('./br_layout.js');const BR_CAP=+process.env.DZ_BR_CAP||50,BR_MS=+process.env.DZ_BR_MS||27000,BR_SOLO_MS=+process.env.DZ_BR_SOLO_MS||27000,BR_MIN=+process.env.DZ_BR_MIN||44,BR_MAX_MS=20*60000,BR_TS=+process.env.DZ_BR_TS||1;
const BRL=BRLAY.brLayout(),BRB=BRLAY.brAABB(BRL).filter(b=>b[5]-b[4]>.5&&b[4]<1.4);
const BRGRID=new Map();for(const b of BRB){for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRGRID.has(k))BRGRID.set(k,[]);BRGRID.get(k).push(b)}}
// v207 IRONGATE ISLAND (RESURGENCE map) , same layout as the client
// IRONGATE ISLAND (v207) : compact RESURGENCE island , shared by client and server (same numbers on both sides)
const IRT216=[[70,92,2,20,.7,7],[82,98,22,56,2.6,6],[-76,-56,-110,-90,2.6,6],[-114,-79,-69,-51,2.6,6],[-38,-22,-78,-62,6.2,7]],IRD216=[[66,50,.8],[28,50,3.6],[20,42,4.4],[58,30,7.6],[66,22,8.4],[24,15,11.2]].map(p=>[(p[0]+p[1])*.70711,(p[0]-p[1])*.70711,p[2]]);
const K222=1.25;function ironElevG222(x,z){return ironElevB222(x/K222,z/K222)}function ironElev210(x,z){return ironElevB222(x/K222,z/K222)}
function ironElevB222(x,z){const S=(a,b,v)=>{v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v)};const u=(x+z)*.70711,v=(x-z)*.70711,au=Math.abs(u),hw=63-15*S(70,186,au)+5*Math.exp(-(u+60)*(u+60)/3200);
 const r=Math.cbrt(Math.pow(au/186,3)+Math.pow(Math.abs(v)/hw,3));let h=2.4;
 for(const m of [[-150,10,1.4,9],[-40,-44,1.2,7],[96,-30,1.3,8],[150,6,1.2,8],[-90,40,1,7]])h+=m[2]*Math.exp(-((u-m[0])*(u-m[0])+(v-m[1])*(v-m[1]))/(2*m[3]*m[3]));
 h+=8.8*(1-S(1,1.4,Math.hypot((u+8)/80,(v+2)/36)));
 {const w=1-S(24,36,Math.hypot(u-118,v+4));h+=(5.4-h)*w}
 for(const p of IRT216){const dx=Math.max(p[0]-x,0,x-p[1]),dz=Math.max(p[2]-z,0,z-p[3]),w=1-S(0,p[5],Math.hypot(dx,dz));h+=(p[4]-h)*w}
 {let bw=0,bh=0;for(let i=0;i<IRD216.length-1;i++){const a=IRD216[i],b=IRD216[i+1],ex=b[0]-a[0],ez=b[1]-a[1],l2=ex*ex+ez*ez;let t=((x-a[0])*ex+(z-a[1])*ez)/l2;t=t<0?0:t>1?1:t;const d=Math.hypot(x-a[0]-ex*t,z-a[1]-ez*t),w=1-S(2.4,5.4,d);if(w>bw){bw=w;bh=a[2]+(b[2]-a[2])*t}}h+=(bh-h)*bw}
 const dk=1-S(10,22,Math.hypot(x-86,z-11));h+=(-3.2-h)*((1-dk)*S(.9,1,r)+dk*S(1,1.12,r));
 return h<-3.2?-3.2:h}
function ironLayout207(){let s_=207207;const R=()=>{s_=(s_*16807)%2147483647;return (s_-1)/2147483646};const A=200,P=[],L=[],T=[],U213=[];
 const SG222=[],ZC222=[],ZL222a=[];let OX222=0,OZ222=0,SK222=1;const ironElev210=(x,z)=>ironElevG222(x*SK222+OX222,z*SK222+OZ222);const IRDK222=IRD216.map(p=>[p[0]*K222,p[1]*K222]);
 const O222=(ax,az,sc)=>{SK222=sc?K222:1;OX222=sc?0:ax*(K222-1);OZ222=sc?0:az*(K222-1);SG222.push([P.length,L.length,T.length,U213.length,ZN213.length,OX222,OZ222,SK222])};
 const POI=[{n:'CELLHOUSE',x:-10,z:-5,r:40},{n:'REC YARD',x:-31,z:-32,r:18},{n:'LIGHTHOUSE',x:33,z:-12,r:16},{n:'DOCK',x:86,z:22,r:28},{n:'WATER TOWER',x:-30,z:-70,r:14},{n:'POWER HOUSE',x:-82,z:-82,r:30},{n:'PARADE GROUND',x:80,z:86,r:26}];
 let E0=null;const bz=(x,z)=>E0==null?ironElev210(x,z):E0;const rd213=v=>+v.toFixed(2);
 const bxA213=(x,z,w,d,h,c,y)=>{P.push({k:'box',x:rd213(x),z:rd213(z),w:rd213(w),d:rd213(d),h:rd213(h),y:rd213(y),c})};
 const box=(x,z,w,d,h,c,y)=>bxA213(x,z,w,d,h,c,(y||0)+bz(x,z));
 const ltA213=(x,z,y)=>L.push([+x.toFixed(1),+z.toFixed(1),rd213(y)]);
 const loot=(x,z,y)=>ltA213(x,z,(y||0)+bz(x,z));
 const shed=(x,z,w,d,h,c,door,nl)=>{const t=.3;box(x,z-d/2,w,t,h,c);if(door){const g=2.2,s=(w-g)/2;box(x-w/2+s/2,z+d/2,s,t,h,c);box(x+w/2-s/2,z+d/2,s,t,h,c);box(x,z+d/2,g,t,h-2.4,c,2.4)}else box(x,z+d/2,w,t,h,c);box(x-w/2,z,t,d,h,c);box(x+w/2,z,t,d,h,c);box(x,z,w+.4,d+.4,.3,'roof',h);if(!nl)for(let i=0;i<Math.max(1,Math.round(w*d/40));i++)loot(x+(R()-.5)*(w-2),z+(d/2-1.2)-R()*(d/2))};
 const cont=(x,z,rot,c)=>{box(x,z,rot?2.5:6,rot?6:2.5,2.6,c||'cont');if(R()<.5)loot(x+(rot?2.2:0),z+(rot?0:2.2))};
 const tree=(x,z,s)=>T.push([+x.toFixed(1),+z.toFixed(1),+(s||1).toFixed(2)]);
 const ZN213=[];const rU216=(x,z,y)=>U213.push([rd213(x),rd213(z),rd213(y)]);
 // stairway : starts at (x0,z0) at height t0 and walks out along (dx,dz) , dropping 0.33 per step whenever the ground lets it , runs past len until it meets the ground , optional side walls
 const fl213=(x0,z0,dx,dz,len,w,t0,sw)=>{let t=t0,cur=null;const D=.8,px=-dz,pz=dx,G=[];
  for(let s=0;s<len+14;s+=D){const cx=x0+dx*(s+D/2),cz=z0+dz*(s+D/2);let mx=-99,mn=99;for(const a of [-1,1])for(const b of [-1,1]){const e=ironElev210(cx+dx*b*D/2+px*a*w/2,cz+dz*b*D/2+pz*a*w/2);mx=Math.max(mx,e);mn=Math.min(mn,e)}
   const want=mx+.04;if(s>=len&&t-want<.3)break;if(t-.33>=want)t=rd213(t-.33);else if(want>t)t=rd213(want);
   if(cur&&cur.t===t){cur.s1=s+D;cur.mn=Math.min(cur.mn,mn)}else{cur={t,s0:s,s1:s+D,mn};G.push(cur)}}
  for(const g of G){const a=(g.s0+g.s1)/2,l=g.s1-g.s0,y=g.mn-.3;bxA213(x0+dx*a,z0+dz*a,dx?l:w,dx?w:l,g.t-y,'conc',y)}
  const end=G.length?G[G.length-1].s1:0;ZN213.push([Math.min(x0,x0+dx*end)-w,Math.max(x0,x0+dx*end)+w,Math.min(z0,z0+dz*end)-w,Math.max(z0,z0+dz*end)+w]);
  if(sw)for(let i=0;i<G.length;i+=3){const g=G.slice(i,i+3),s0=g[0].s0,s1=g[g.length-1].s1,a=(s0+s1)/2,l=s1-s0,tp=Math.max(...g.map(q=>q.t))+1,y=Math.min(...g.map(q=>q.mn))-.3;
   for(const sd of [-1,1])bxA213(x0+dx*a+px*sd*(w/2+.15),z0+dz*a+pz*sd*(w/2+.15),dx?l:.3,dx?.3:l,tp-y,'wall',y)}};
 // multi-floor building : floors 3.5 m apart , .3 slabs , 10-step flights (0.35 rise) in two side strips that alternate , windows front/back , door on the +z side (o.f flips to -z) , parapet roof yu can stand on . returns the ground floor height
 const bld213=(x,z,w,d,n,c,o)=>{o=o||{};const sg=o.f?-1:1,t=.3,FH=3.5,sw=1.6,hw=w/2,hd=d/2;ZN213.push([x-hw-2,x+hw+2,z-hd-2,z+hd+2]);
  let mn=99,mx=-99;for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){const e=bz(x+a*hw,z+b*hd);mn=Math.min(mn,e);mx=Math.max(mx,e)}const b0=mx+.05,top=b0+n*FH;
  const W=(lx,lz,ww,dd,h,y,cc)=>bxA213(x+lx,z+sg*lz,ww,dd,h,cc||c,y);
  W(0,0,w,d,b0-mn+.6,mn-.6,'conc');if(b0-mn>.3){fl213(x,z+sg*hd,0,sg,0,2.4,b0,0);if(o.bd)fl213(x,z-sg*hd,0,-sg,0,2.4,b0,0)}
  W(-hw+t/2,0,t,d,n*FH+.9,b0);W(hw-t/2,0,t,d,n*FH+.9,b0);
  for(let f=0;f<n;f++){const y=b0+f*FH;for(const s of [-1,1]){const lz=s*(hd-t/2),door=f===0&&(s===1||(o.bd&&s===-1));const ops=door?[0]:(o.win===2?[-w/4,w/4]:[0]),ow=door?2.2:1.4,lt=door?2.4:2.3;
    let x0=-hw+t;for(const c0 of ops){const a=c0-ow/2;if(a-x0>.05)W((x0+a)/2,lz,a-x0,t,FH,y);if(!door)W(c0,lz,ow,t,1,y);W(c0,lz,ow,t,FH-lt,y+lt);x0=c0+ow/2}const e_=hw-t;if(e_-x0>.05)W((x0+e_)/2,lz,e_-x0,t,FH,y)}}
  W(0,-(hd-t/2),w-2*t,t,.9,top);W(0,hd-t/2,w-2*t,t,.9,top);
  const xi0=-hw+t,xi1=hw-t,zi0=-hd+t,zi1=hd-t,xA=xi0+sw/2,xB=xi1-sw/2,m0=xi0+sw,m1=xi1-sw,mc=(m0+m1)/2,mw=m1-m0,db=o.db||5,at=o.at;
  for(let f=1;f<=n;f++){const y=b0+f*FH-.3,aA=f%2===1,xs=aA?xA:xB,h0=aA?zi0+1:zi1-9,h1=aA?zi0+9:zi1-1,sc=f===n?'roof':'conc';
   if(h0-zi0>.05)W(xs,(zi0+h0)/2,sw,h0-zi0,.3,y,sc);if(zi1-h1>.05)W(xs,(h1+zi1)/2,sw,zi1-h1,.3,y,sc);W(aA?xB:xA,0,sw,zi1-zi0,.3,y,sc);
   if(at&&f<n){W(mc,zi0+db/2,mw,db,.3,y,sc);W(mc,zi1-.8,mw,1.6,.3,y,sc);W(mc,zi0+db+.06,mw,.12,1,y+.3,'hang');W(mc,zi1-1.66,mw,.12,1,y+.3,'hang')}else W(mc,0,mw,zi1-zi0,.3,y,sc)}
  for(let f=0;f<n;f++){const y=b0+f*FH,aA=(f+1)%2===1;for(let k=0;k<10;k++){const lz=aA?zi0+1.4+k*.8:zi1-1.4-k*.8,tp=.35*(k+1),hh=Math.min(tp,1.05);W(aA?xA:xB,lz,sw,.8,hh,y+tp-hh,'conc')}}
  if(o.cells)for(let f=0;f<Math.min(2,n);f++){const y=b0+f*FH;for(let px=m0+2;px<m1-1;px+=4)W(px,zi0+2,.25,4,FH-.3,y,'conc');for(let px=m0+4;px<m1;px+=8)ltA213(x+px,z+sg*(zi0+1.5),y)}
  const nl=o.lpf||2;ltA213(x+mc+(R()-.5)*(mw-2),z+sg*(at?zi0+db+2+R()*2:R()*(hd-2)),b0);
  for(let f=1;f<n;f++)for(let i=0;i<nl;i++){const lz=at?(i%2?zi1-.8:zi0+1+R()*(db-2)):zi0+1+R()*(zi1-zi0-2);ltA213(x+mc+(R()-.5)*(mw-2),z+sg*lz,b0+f*FH);if(i===0)U213.push([rd213(x+mc),rd213(z+sg*lz),rd213(b0+f*FH)])}
  ltA213(x+mc+(R()-.5)*(mw-3),z+(R()-.5)*(d-4),top);if(n>=3)U213.push([rd213(x+mc),rd213(z),rd213(top)]);return b0};
 const fnc213=(x0,z0,x1,z1,h,c)=>{const ax=Math.abs(x1-x0)>Math.abs(z1-z0);box((x0+x1)/2,(z0+z1)/2,ax?Math.abs(x1-x0):.2,ax?.2:Math.abs(z1-z0),h||2.3,c||'hang')};
 const walk213=(x,z,w,d)=>{const e=bz(x,z);bxA213(x,z,w+.4,d+.4,.25,'roof',e+2.9);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])bxA213(x+a*(w/2-.15),z+b*(d/2-.15),.3,.3,2.9,'hang',e)};
 // square stair wrapped round a core (lighthouse , water tower) : n steps of .35 from y0 , half-size q
 const wst216=(cx,cz,q,n,y0,c)=>{const C=[[-q,-q],[q,-q],[q,q],[-q,q]],sp=(2*q-2.5)/5;let k=0;for(let s=2;k<n;s++){const a=C[s%4],b=C[(s+1)%4],dx=Math.sign(b[0]-a[0]),dz=Math.sign(b[1]-a[1]);
   for(let j=0;j<6&&k<n;j++,k++){const u=1.25+j*sp,tp=.35*(k+1),hh=k<3?tp:.3;bxA213(cx+a[0]+dx*u,cz+a[1]+dz*u,dx?.9:1.6,dx?1.6:.9,hh,c,y0+tp-hh)}
   if(k<n){const tp=.35*(k+1),hh=k<3?tp:.3;bxA213(cx+b[0],cz+b[1],1.6,1.6,hh,c,y0+tp-hh);k++}}};
 // guard tower : 5x5 core , 24-step flight along (sx,sz) , railed deck at 8.4 , roof
 const gtw216=(tx,tz,sx,sz)=>{const e=ironElev210(tx,tz),D=e+8.4;ZN213.push([tx-3+Math.min(0,sx*22),tx+5+Math.max(0,sx*22),tz-3+Math.min(0,sz*22),tz+5+Math.max(0,sz*22)]);bxA213(tx,tz,5,5,8.8,'conc',e-.4);for(let k=0;k<24;k++){const o=2.5+19.2-k*.8-.4;bxA213(sx?tx+sx*o:tx+3.3,sz?tz+sz*o:tz+3.3,sx?.85:1.6,sx?1.6:.85,rd213(.35*(k+1)+.4),'conc',e-.4)}bxA213(sx?tx:tx+3.3,sz?tz:tz+3.3,sx?5:1.6,sx?1.6:5,8.8,'conc',e-.4);
  for(const [a,b,w,d] of [[0,2.4,5,.2],[-2.4,0,.2,5],[0,-2.4,5,.2],[2.4,0,.2,5]])if(!((sz&&a>0)||(sx&&b>0)))bxA213(tx+a,tz+b,w,d,1,'hang',D);
  for(const [ox,oz] of [[-2.3,-2.3],[2.3,-2.3],[-2.3,2.3],[2.3,2.3]])bxA213(tx+ox,tz+oz,.25,.25,2.6,'hang',D);bxA213(tx,tz,5.6,5.6,.25,'roof',D+2.6);ltA213(tx,tz,D);ltA213(tx-1.2,tz-1.2,D);U213.push([rd213(tx-1),rd213(tz+1),rd213(D)])};
 O222(-10,-5);
 // CELLHOUSE on the ridge : dining hall (west end) , the main cell house (3 tiers , cell rows both sides of the centre corridor , catwalk galleries) , admin wing + library (east end) , walkable roofs
 {const cz=-5;
  const bD=bld213(-35,cz,14,22,1,'conc',{win:2,bd:1,lpf:2});for(let i=0;i<6;i++){const x=-39+(i%2)*7,z=cz-6+((i/2)|0)*5;bxA213(x,z,4.4,1.1,.8,'hut',bD);if(i%2)ltA213(x,z+1.3,bD)}
  const bC=bld213(-10,cz,36,22,3,'conc',{at:1,db:5,win:2,cells:1,bd:1,lpf:5});{const tp=bC+10.5;for(const [a,b] of [[-12,-6],[12,6],[-4,7]]){rU216(-10+a,cz+b,tp);ltA213(-10+a+1,cz+b,tp)}rU216(-35,cz+4,bD+3.5);ltA213(-33,cz-5,bD+3.5)}
  for(let px=-14;px<=14;px+=4)if(Math.abs(px)>3)bxA213(-10+px,cz+8.7,.25,4,3.2,'conc',bC);ltA213(-22,cz+8.6,bC);ltA213(2,cz+8.6,bC);
  const bA=bld213(15,cz,14,22,3,'cab',{win:2,bd:1,lpf:4});rU216(15,cz-7,bA+10.5);ZC222.push([-10*SK222+OX222,cz*SK222+OZ222,36,22,bC+10.5],[15*SK222+OX222,cz*SK222+OZ222,14,22,bA+10.5]);
  bxA213(15,cz-3,7,.25,3.2,'cab',bA);bxA213(15,cz+3,7,.25,3.2,'cab',bA);for(const z of [cz-6.5,cz+6.5]){bxA213(13,z,2.4,1.2,.8,'hut',bA);ltA213(15.5,z,bA)}
  for(let i=0;i<4;i++)bxA213(11+i*2.6,cz-6.2,.6,4,2.2,'hut',bA+3.5);for(const i of [0,2])bxA213(12.5+i*3,cz+6,.6,3.4,2.2,'hut',bA+3.5);ltA213(15,cz,bA+3.5);
  walk213(-10,cz+15,6,3);walk213(15,cz+15,3,3);loot(-26,cz+14);loot(4,cz-14)}
 O222(-31,-32);
 // REC YARD behind the cell house : high walls , tiered concrete steps on the north side , guard catwalks along the top , gate to the dining hall
 {E0=ironElev210(-31,-32);const x0=-46,x1=-16,z0=-44,z1=-20,H=6;box((x0+x1)/2,z0,x1-x0,.8,H,'wall');box(x0,(z0+z1)/2,.8,z1-z0,H,'wall');box(x1,(z0+z1)/2,.8,z1-z0,H,'wall');
  box((x0-36.3)/2,z1,-36.3-x0,.8,H,'wall');box((-33.7+x1)/2,z1,x1+33.7,.8,H,'wall');box(-35,z1,2.6,.8,H-2.6,'wall',2.6);
  for(let i=0;i<5;i++)box((x0+x1)/2,z0+1.2+i*.9+.45,x1-x0-1.6,.9,.6*(5-i),'conc');
  for(const [x,z,w,d] of [[(x0+x1)/2,z0+.4,x1-x0,1.8],[x0+.4,(z0+z1)/2,1.8,z1-z0]])box(x,z,w,d,.25,'roof',H);box((x0+x1)/2,z0-.6,x1-x0,.12,1,'hang',H+.25);box(x0-.6,(z0+z1)/2,.12,z1-z0,1,'hang',H+.25);
  box(x0+2,z0+2,4,4,.25,'roof',H+.25);box(x0+2,z0+2,4.4,4.4,.25,'roof',H+3);for(const [a,b] of [[0,0],[3.8,0],[0,3.8],[3.8,3.8]])box(x0+.1+a,z0+.1+b,.25,.25,2.6,'hang',H+.4);
  loot(x0+2,z0+2,H+.25);loot(x0+.6,-28,H+.25);loot(-26,z0+.6,H+.25);U213.push([x0+2,z0+2,rd213(E0+H+.25)]);U213.push([-24,rd213(z0+.4),rd213(E0+H+.25)]);
  for(let i=0;i<4;i++){const x=-40+i*6,z=-30+(i%2)*3;box(x,z,2.4,.9,1,'conc');loot(x,z+1.3)}loot(-31,z0+3.5,1.8);loot(-20,z0+4.4,1.2);
  E0=null;gtw216(-50,-17,0,1)}
 O222(33,-12);
 // LIGHTHOUSE by the admin end , stair wrapped round the tower to the lamp deck
 {const lx=33,lz=-12,ly=rd213(ironElev210(lx,lz)),LH=20;P.push({k:'lh',x:lx,z:lz,h:LH,y:ly});wst216(lx,lz,3.5,57,ly,'hang');
  bxA213(lx,lz,5.4,5.4,.3,'hang',ly+LH);bxA213(lx,lz,1.8,1.8,2,'hang',ly+LH+.3);ltA213(lx+1.9,lz+1.9,ly+LH+.3);ltA213(lx-1.9,lz-1.9,ly+LH+.3);U213.push([rd213(lx+1.6),rd213(lz-1.6),rd213(ly+LH+.3)])}
 O222(37,10);
 // WARDEN'S HOUSE : burnt-out 2 storey shell , walls with holes , no roof , chimney
 {const x=37,z=10,e=ironElev210(x,z)-.3,w=14,d=10,h=7;const sh216=(cx,cz,len,ax,gaps)=>{let a=-len/2;for(const g of gaps.concat([[len/2,0]])){const l=g[0]-a;if(l>.2){const m=a+l/2;bxA213(ax?cx+m:cx,ax?cz:cz+m,ax?l:.4,ax?.4:l,g[1]===0&&g[0]===len/2?h:h-(R()<.4?2.5:0),'ruin',e)}a=g[0]+g[1]}};
  sh216(x,z-d/2,w,1,[[-4,1.6],[1.5,2.2]]);sh216(x,z+d/2,w,1,[[-1.1,2.2],[3.5,1.4]]);sh216(x-w/2,z,d,0,[[-1,1.8]]);sh216(x+w/2,z,d,0,[[1,1.6]]);bxA213(x,z,.4,d-.6,h-3.4,'ruin',e);bxA213(x+w/2-1,z-d/2+1,1.6,1.6,h+2.5,'ruin',e);
  for(let i=0;i<5;i++){const a=x+(R()-.5)*(w-3),b=z+(R()-.5)*(d-3);bxA213(a,b,1+R()*1.6,1+R()*1.6,.4+R()*.7,'rock',e)}loot(x-3,z-2,.3);loot(x+3.5,z+2,.3);loot(x-4,z+3,.3)}
 O222(-30,-70);
 // WATER TOWER on the north slope : tall legs , braces , deck , tank , stair wrapped round the legs
 {const x=-30,z=-70,e=ironElev210(x,z),H=14;for(const [a,b] of [[-3,-3],[3,-3],[-3,3],[3,3]]){const g=ironElev210(x+a,z+b);bxA213(x+a,z+b,.6,.6,e+H-g+.4,'hang',g-.4)}
  for(const y of [4.5,9])for(const [a,b,w,d] of [[0,-3,6,.25],[0,3,6,.25],[-3,0,.25,6],[3,0,.25,6]])bxA213(x+a,z+b,w,d,.25,'hang',e+y);
  bxA213(x,z,8,8,.3,'roof',e+H);for(const [a,b,w,d] of [[0,-3.9,8,.15],[0,3.9,8,.15],[-3.9,0,.15,8]])bxA213(x+a,z+b,w,d,1,'hang',e+H+.3);
  P.push({k:'tank',x,z,r:2.6,h:5,y:rd213(e+H+.3)});wst216(x,z,4.6,39,e,'hang');ltA213(x+3,z+3,e+H+.3);ltA213(x-3,z-3,e+H+.3);U213.push([rd213(x+3),rd213(z-3),rd213(e+H+.3)]);loot(x,z);loot(x+6,z+5)}
 O222(-66,-100);
 // POWER HOUSE + smokestack on the north-west shore
 {const b=bld213(-66,-100,14,12,2,'ware',{win:2,f:1,lpf:3});rU216(-66,-97,b+7);bxA213(-60,-108,2.4,2.4,22,'conc',b-.5);for(let i=0;i<3;i++){const x=-75+i*4;bxA213(x,-91,1.6,1.6,1.4,'tank',b-.3);loot(x+1.4,-91)}shed(-72,-86,6,5,3,'hut',1)}
 O222(-96.5,-60);
 // MODEL INDUSTRIES building : long 2 floor workshop on the west shore , loading yard
 {const bI=bld213(-96,-60,30,12,2,'ware',{win:2,lpf:5});rU216(-104,-58,bI+7);rU216(-88,-62,bI+7);ltA213(-90,-58,bI+7);bld213(-92,-75,12,10,2,'cab',{f:1});for(let j=0;j<2;j++)cont(-104+j*7,-50,0,j?'cont2':'cont');fnc213(-112,-48,-80,-48)}
 O222(81,11);
 // DOCK : landing pad , pier out over the water , quartermaster warehouse , guard tower , BARRACKS (building 64) above the landing
 {for(const z of [6,16]){bxA213(99,z,16,5,.35,'hut',-.05);for(let i=0;i<4;i++)for(const s of [-1,1])bxA213(93+i*4,z+s*2.2,.3,.3,1.85,'hut',-1.9);ltA213(102,z,.3)}
  shed(80,4,12,8,4.2,'ware',1);for(let i=0;i<3;i++)cont(74+i*3.2,14,1,i%2?'cont':'cont2');box(82,17,6,2.5,2.6,'cont2');loot(86,18);
  gtw216(76,-9,-1,0);
  O222(90,39);const b=bld213(90,39,12,32,3,'conc',{win:2,lpf:5});ZC222.push([90*SK222+OX222,39*SK222+OZ222,12,32,b+10.5]);rU216(90,30,b+10.5);rU216(90,48,b+10.5);ltA213(91,52,b+10.5);walk213(80.5,32,3,6);loot(80,44);loot(80,26)}
 O222(28,42);
 // OFFICERS' CLUB (2 floors) , CHAPEL (2 floors) up the road , APARTMENT block by the parade ground , road / hill / south guard towers
 {const ofc216=bld213(28,42,16,12,2,'cab',{win:2,lpf:3});rU216(28,40,ofc216+7);O222(50,-30);const chp216=bld213(50,-30,10,12,2,'conc',{lpf:3,f:1});rU216(50,-30,chp216+7);O222(52,62);const qtr216=bld213(52,62,20,10,3,'conc',{win:2,lpf:3});rU216(46,62,qtr216+10.5);ZC222.push([52*SK222+OX222,62*SK222+OZ222,20,10,qtr216+10.5]);
  O222(10,30);gtw216(10,30,0,1);O222(106,100);gtw216(106,100,0,1);O222(-70,-40);gtw216(-70,-40,0,1)}
 O222(0,0,1);
 // switchback road walls : low concrete curbs on the downhill side of each leg
 for(let i=0;i<IRD216.length-1;i++){const a=IRD216[i],b=IRD216[i+1],n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/7);for(let j=1;j<n;j+=2){const t=j/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,dx=(b[0]-a[0]),dz=(b[1]-a[1]),l=Math.hypot(dx,dz),sx=dz/l,sz=-dx/l,q=i%2?-1:1;box(x+sx*q*3.2,z+sz*q*3.2,2.4,2.4,.9,'wall',-.2)}}
 O222(80,86);
 // PARADE GROUND : flat rubble field where the old housing stood , broken foundations and wall stubs
 {const px=80,pz=86;E0=ironElev210(px,pz);for(let i=0;i<7;i++){const a=i/7*6.283+.3,rr=8+R()*12,x=px+Math.cos(a)*rr,z=pz+Math.sin(a)*rr,ax=i%2;box(x,z,ax?6+R()*4:.6,ax?.6:6+R()*4,1.2+R()*1.6,'ruin');loot(x+(ax?0:1.4),z+(ax?1.4:0))}
  for(let i=0;i<14;i++){const x=px+(R()-.5)*42,z=pz+(R()-.5)*42;if(Math.hypot(x-px,z-pz)>23)continue;box(x,z,1.5+R()*2.5,1.5+R()*2.5,.5+R()*.9,'rock')}
  box(px-6,pz-4,10,7,.4,'conc');box(px+9,pz+7,8,6,.4,'conc');loot(px-6,pz-4,.4);loot(px+9,pz+7,.4);E0=null;shed(px-14,pz+12,6,6,3.2,'ruin',1)}
 // v222 : move every block to its spot on the bigger island , then fill the new space
 {SG222.push([P.length,L.length,T.length,U213.length,ZN213.length,0,0,1]);const m_=(v,s,o)=>+(v*s+o).toFixed(2);
  for(let g=0;g<SG222.length-1;g++){const a=SG222[g],b=SG222[g+1],s=a[7],ox=a[5],oz=a[6];
   for(let i=a[0];i<b[0];i++){const p=P[i];p.x=m_(p.x,s,ox);p.z=m_(p.z,s,oz)}
   for(let i=a[1];i<b[1];i++){const l=L[i];l[0]=m_(l[0],s,ox);l[1]=m_(l[1],s,oz)}
   for(let i=a[2];i<b[2];i++){const t=T[i];t[0]=m_(t[0],s,ox);t[1]=m_(t[1],s,oz)}
   for(let i=a[3];i<b[3];i++){const u=U213[i];u[0]=m_(u[0],s,ox);u[1]=m_(u[1],s,oz)}
   for(let i=a[4];i<b[4];i++){const r=ZN213[i];r[0]=m_(r[0],s,ox);r[1]=m_(r[1],s,ox);r[2]=m_(r[2],s,oz);r[3]=m_(r[3],s,oz)}}
  OX222=0;OZ222=0;SK222=1;for(const p of POI){p.x=+(p.x*K222).toFixed(1);p.z=+(p.z*K222).toFixed(1);p.r=Math.round(p.r*K222*1.12)}
  const rdF222=(x,z,m)=>IRDK222.some((a,i)=>{const b=IRDK222[i+1];if(!b)return false;const ex=b[0]-a[0],ez=b[1]-a[1];let t=((x-a[0])*ex+(z-a[1])*ez)/(ex*ex+ez*ez);t=t<0?0:t>1?1:t;return Math.hypot(x-a[0]-ex*t,z-a[1]-ez*t)<m});
  const fit222=(x,z,hw,hd,gap)=>{if(Math.max(Math.abs(x),Math.abs(z))>A-14)return false;for(const p of P){const pw=p.k==='box'?p.w/2:3.2,pd=p.k==='box'?p.d/2:3.2;if(Math.abs(x-p.x)<hw+pw+gap&&Math.abs(z-p.z)<hd+pd+gap)return false}
   for(const r of ZN213)if(x+hw>r[0]&&x-hw<r[1]&&z+hd>r[2]&&z-hd<r[3])return false;if(rdF222(x,z,Math.max(hw,hd)+6))return false;
   let mn=99,mx=-99;for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0],[0,1],[1,0],[0,-1],[-1,0]]){const e=ironElev210(x+a*hw,z+b*hd);mn=Math.min(mn,e);mx=Math.max(mx,e)}return mn>1&&mx-mn<4};
  const CL222=['conc','cab','ware'];
  for(const p of POI){let nb=0,ns=0,nc=0;for(let t=0;t<160&&(nb<2||ns<1||nc<3);t++){const a=R()*6.283,d=p.r*(.4+R()*.8),x=+(p.x+Math.cos(a)*d).toFixed(1),z=+(p.z+Math.sin(a)*d).toFixed(1);
    if(nb<2){const w=10+((R()*4)|0)*2,dd=10+((R()*3)|0)*2,n=nb===0?3:2;if(fit222(x,z,w/2+1,dd/2+1,2)){const f=z>p.z?1:0,b0=bld213(x,z,w,dd,n,CL222[(R()*3)|0],{win:2,lpf:3,f});rU216(x,z,b0+n*3.5);if(n===3)ZC222.push([x,z,w,dd,b0+10.5]);nb++;continue}}
    if(ns<1){if(fit222(x,z,4.5,4,2)){shed(x,z,7,6,3.2,R()<.5?'hut':'ware',1);ns++;continue}}
    if(nc<3){if(fit222(x,z,3.5,3.5,1.5)){const r_=R()<.5;cont(x,z,r_?1:0,R()<.5?'cont':'cont2');box(x+(r_?3:0),z+(r_?0:3),1.6,1.6,1.1,'conc');loot(x+(r_?-2.2:0),z+(r_?0:-2.2));nc++}}}}
  // open-ground cover clusters out in the new ring (rock walls , crates , low concrete)
  for(let i=0,t=0;i<26&&t<700;t++){const a=R()*6.283,d=95+R()*85,x=+(Math.cos(a)*d).toFixed(1),z=+(Math.sin(a)*d).toFixed(1);if(POI.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+4)||!fit222(x,z,3,3,2))continue;i++;
   const k=i%3;if(k===0){box(x,z,5,.8,1.3,'wall');box(x+2.1,z+1.6,.8,3.2,1.3,'wall')}else if(k===1){box(x,z,2.6+R()*2,2.4+R()*2,1+R()*1.4,'rock');box(x+3,z-1,1.8,1.8,.9,'rock')}else{box(x,z,1.4,1.4,1.4,'hut');box(x+1.6,z,1.4,1.4,1.4,'hut');box(x+.8,z,1.4,1.4,1.4,'hut',1.4)}loot(x+(k?-2:0),z+2.4)}
  // ziplines : rope from the ground out front up to a post on the roof of tall buildings
  for(const [cx,cz,w,d,top] of ZC222){let done=0;const sd=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>(a[0]*cx+a[1]*cz)-(b[0]*cx+b[1]*cz));
   for(const [sx,sz] of sd){if(done)break;const hw=w/2,hd=d/2,ex=sx?cx+sx*(hw-1.6):cx,ez=sz?cz+sz*(hd-1.6):cz,bx=sx?cx+sx*(hw+10):cx,bz_=sz?cz+sz*(hd+10):cz,g=ironElev210(bx,bz_);
    if(g<.6||Math.abs(bx)>A-8||Math.abs(bz_)>A-8)continue;let ok=1;for(const p of P){if(p.k!=='box'&&p.k!=='tank'&&p.k!=='lh')continue;const pw=p.k==='box'?p.w/2:3.2,pd=p.k==='box'?p.d/2:3.2;if(Math.abs(bx-p.x)<pw+1.4&&Math.abs(bz_-p.z)<pd+1.4&&p.y+p.h>g+.4){ok=0;break}}if(!ok)continue;
    const ty=rd213(top+3),by=rd213(g+2.3);bxA213(ex,ez,.3,.3,3.1,'hang',top);bxA213(bx,bz_,.3,.3,2.5,'hang',g-.1);ZN213.push([bx-2,bx+2,bz_-2,bz_+2]);
    ZL222a.push([rd213(bx),rd213(bz_),by,rd213(ex),rd213(ez),ty,rd213(sx?cx+sx*(hw-3.2):cx),rd213(sz?cz+sz*(hd-3.2):cz),rd213(top)]);done=1}}}
 // filler : rock piles and garden walls on the slopes , trees (kept off the POIs , buildings , stairways and the sea)
 const off=(x,z,m)=>POI.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+m)||ZN213.some(r=>x>r[0]-m&&x<r[1]+m&&z>r[2]-m&&z<r[3]+m)||IRDK222.some((a,i)=>{const b=IRDK222[i+1];if(!b)return false;const ex=b[0]-a[0],ez=b[1]-a[1];let t=((x-a[0])*ex+(z-a[1])*ez)/(ex*ex+ez*ez);t=t<0?0:t>1?1:t;return Math.hypot(x-a[0]-ex*t,z-a[1]-ez*t)<5+m});
 for(let i=0,t=0;i<34&&t<900;t++){const x=(R()-.5)*280*K222,z=(R()-.5)*280*K222;if(off(x,z,6)||ironElev210(x,z)<1)continue;i++;const e=ironElev210(x,z),w=3+R()*3,d=3+R()*3,m=Math.min(e,ironElev210(x-w/2,z-d/2),ironElev210(x+w/2,z-d/2),ironElev210(x-w/2,z+d/2),ironElev210(x+w/2,z+d/2))-.25;bxA213(x,z,w,d,(i%3?1.2+R()*1.6:.9)+e-m,i%3?'rock':'wall',m);loot(x+w/2+1.2,z+d/2+1.2)}
 for(let i=0,t=0;i<135&&t<2400;t++){const x=(R()-.5)*280*K222,z=(R()-.5)*280*K222;if(off(x,z,-2))continue;if(ironElev210(x,z)<1||P.some(p=>p.k==='box'&&Math.abs(x-p.x)<p.w/2+1&&Math.abs(z-p.z)<p.d/2+1))continue;tree(x,z,.8+R()*.7);i++}
 const B_=ironAABB207({P,T});const L2=L.filter(l=>!B_.some(b=>l[0]>b[0]-.3&&l[0]<b[1]+.3&&l[1]>b[2]-.3&&l[1]<b[3]+.3&&b[4]<=l[2]+.5&&b[5]>l[2]+.5));
 return {A,POI,P,L:L2,T,U:U213,Z:ZL222a}}
function ironAABB207(lay){const B=[];for(const p of lay.P){if(p.k==='box')B.push([p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.y,p.y+p.h]);else if(p.k==='tank')B.push([p.x-p.r*.9,p.x+p.r*.9,p.z-p.r*.9,p.z+p.r*.9,p.y||0,(p.y||0)+p.h]);else if(p.k==='lh')B.push([p.x-2.6,p.x+2.6,p.z-2.6,p.z+2.6,p.y||0,(p.y||0)+p.h])}for(const t of lay.T){const e=ironElev210(t[0],t[1]);B.push([t[0]-.4,t[0]+.4,t[1]-.4,t[1]+.4,e,e+6])}return B}

const BRL207=ironLayout207(),BRB207=ironAABB207(BRL207).filter(b=>b[5]-b[4]>.5&&b[4]<ironElev210((b[0]+b[1])/2,(b[2]+b[3])/2)+1.4&&b[5]>ironElev210((b[0]+b[1])/2,(b[2]+b[3])/2)+.6);let CURRS207=0;
const BRGRID207=new Map();for(const b of BRB207){for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRGRID207.has(k))BRGRID207.set(k,[]);BRGRID207.get(k).push(b)}}
const BRB207b=ironAABB207({P:BRL207.P.filter(p=>p.k==='box'||p.k==='tank'||p.k==='lh'),T:BRL207.T}).filter(b=>{const e=ironElev210((b[0]+b[1])/2,(b[2]+b[3])/2);return b[5]-b[4]>.5&&b[4]<e+1.4&&b[5]>e+1.4});
const BRGF210=new Map();for(const b of ironAABB207(BRL207)){for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRGF210.has(k))BRGF210.set(k,[]);BRGF210.get(k).push(b)}}
let LS214=0;const BRGF214=new Map();{const A=BRLAY.brAABB({P:BRL.P.filter(p=>p.k==='box'),T:BRL.T});for(const p of BRL.P)if(p.k==='house'){A.push([p.x-4.2,p.x+4.2,p.z-4.2,p.z+4.2,5.75,6.3]);A.push([p.x-3.9,p.x+3.9,p.z-3.9,p.z+3.9,2.85,3.1])}for(const b of A){if(b[5]-b[4]<.05)continue;for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRGF214.has(k))BRGF214.set(k,[]);BRGF214.get(k).push(b)}}}
function seg214(b,o,dd,k,pd){let lo=b[k]+pd,hi=b[k+1]-pd;if(hi<lo){lo=hi=(b[k]+b[k+1])/2}if(Math.abs(dd)<1e-9)return o<lo||o>hi?null:[-1e9,1e9];let ta=(lo-o)/dd,tb=(hi-o)/dd;return ta<tb?[ta,tb]:[tb,ta]}
function los3d214(ax,ay,az,bx,by,bz,G){const dx=bx-ax,dy=by-ay,dz=bz-az,d=Math.hypot(dx,dz);if(d<1&&Math.abs(dy)<1)return true;const st=++LS214,n=Math.max(1,Math.ceil(d/10));let px=ax,pz=az;
 for(let i=1;i<=n;i++){const t=i/n,qx=ax+dx*t,qz=az+dz*t,x0=Math.floor(Math.min(px,qx)/20),x1=Math.floor(Math.max(px,qx)/20),z0=Math.floor(Math.min(pz,qz)/20),z1=Math.floor(Math.max(pz,qz)/20);px=qx;pz=qz;
  for(let gx=x0;gx<=x1;gx++)for(let gz=z0;gz<=z1;gz++){const L=G.get(gx+','+gz);if(!L)continue;for(const b of L){if(b.s214===st)continue;b.s214=st;
   if(ax>b[0]&&ax<b[1]&&az>b[2]&&az<b[3]&&ay>b[4]-.1&&ay<b[5]+.1)continue;if(bx>b[0]&&bx<b[1]&&bz>b[2]&&bz<b[3]&&by>b[4]-.1&&by<b[5]+.1)continue;
   const X=seg214(b,ax,dx,0,.12);if(!X)continue;const Z=seg214(b,az,dz,2,.12);if(!Z)continue;const Y=seg214(b,ay,dy,4,.02);if(!Y)continue;
   const t0=Math.max(.02,X[0],Z[0],Y[0]),t1=Math.min(.98,X[1],Z[1],Y[1]);if(t0<=t1)return false}}}
 return true}
function losE214(r,a,o){if(!a||!o||!a.pos||!o.pos)return true;const G=r.state&&r.state.rs?BRGF210:BRGF214,ay=((a.bot?a.y:a.py)||0)+(a.pn221?.4:a.cr221?1:1.5),oy=(o.bot?o.y:o.py)||0,h1=o.pn221?.3:o.cr221?.8:1.2,h2=o.pn221?.45:o.cr221?1.1:1.7;return los3d214(a.pos[0],ay,a.pos[1],o.pos[0],oy+h1,o.pos[1],G)||los3d214(a.pos[0],ay,a.pos[1],o.pos[0],oy+h2,o.pos[1],G)}
/* v240 : BR bots sometimes grab a car and drive toward the zone , bail when close or shot (max 2 at once) */
function dv240(r,b,N,dt,now){const v=b.dv240;
 if(v){const gd=Math.hypot(b.pos[0]-N.x,b.pos[1]-N.z);if(b.down||b.air||!b.pal||b.gulg||b.zl233||gd<Math.max(12,N.r*.5)||(b.sht240&&b.sht240>v.t0)||now>v.end){b.dv240=null;b.dvc240=now+40000+Math.random()*40000;b.wp=null;try{if(b.pos)sn245(r,{t:'bpk245',id:b.id,x:+b.pos[0].toFixed(2),z:+b.pos[1].toFixed(2),r:+(b.yw||0).toFixed(2)})}catch(e){}return false}
  const dx=N.x-b.pos[0],dz=N.z-b.pos[1],d=Math.hypot(dx,dz)||1;v.s=Math.min(14,(v.s||0)+7*dt);const T245=r.clients.filter(c=>c!==b&&c.inGame&&c.pal&&c.pos&&c.tm===b.tm&&Math.abs(c.pos[0]-b.pos[0])<20&&Math.abs(c.pos[1]-b.pos[1])<20);if(T245.some(c=>Math.hypot(c.pos[0]-b.pos[0],c.pos[1]-b.pos[1])<8))v.s=Math.min(v.s,8);const st=v.s*dt;const BND=155*K222;let mv=0;
  for(const a of [0,.6,-.6,1.2,-1.2]){const ca=Math.cos(a),sa=Math.sin(a),ux=(dx*ca-dz*sa)/d,uz=(dx*sa+dz*ca)/d;const nx=b.pos[0]+ux*st,nz=b.pos[1]+uz*st;if(Math.abs(nx)>BND||Math.abs(nz)>BND||(T245.length&&(tm245(T245,nx,nz)||tm245(T245,nx+ux*3,nz+uz*3)))||brSolid(nx,nz,1)||ironElev210(nx,nz)<-.3||(r.terh&&srvTerH(r.terh,nx,nz)<-1.2))continue;b.pos[0]=nx;b.pos[1]=nz;b.yw=Math.atan2(-ux,-uz);mv=1;if(a)v.s*=.92;break}
  if(!mv){v.s*=.3;v.bk240=(v.bk240||0)+dt;if(v.bk240>1.5)v.end=0}else{v.bk240=0;try{rn245(r,b,v,now)}catch(e){console.warn('rn245',e&&e.message)}}b.y=srvGround210(b.pos[0],b.pos[1],b.y||0);b.see=null;return true}
 if(b.see||b.down||b.air||b.lsk209||b.zl233||!b.lo||!b.lo[0]||now<(b.dvc240||0))return false;b.dvc240=now+15000+Math.random()*20000;
 const gd=Math.hypot(b.pos[0]-N.x,b.pos[1]-N.z);if(gd<Math.max(80,N.r*1.1)||Math.random()>.25)return false;
 let n=0;for(const c of r.clients)if(c.bot&&c.dv240)n++;if(n>=2)return false;if(brSolid(b.pos[0],b.pos[1],1.6))return false;
 b.dv240={t0:now,end:now+45000,s:0};return true}
/* BR bots ride IRONGATE ziplines toward their goal (same path + speeds as the player's line) */
function zlS233(r,b,N,dt,now){let z=b.zl233;if(z&&(b.down||b.air||!b.pal)){b.zl233=null;b.y=srvGround210(b.pos[0],b.pos[1],(b.y||0)+.5);return false}
 if(!z){if((b.see&&b.see.pos&&b.see.pal&&Math.hypot(b.see.pos[0]-b.pos[0],b.see.pos[1]-b.pos[1])<16)||b.down||b.lsk209||!BRL207.Z||!BRL207.Z.length||now<(b.zlc233||0))return false;const hd233=b.wp&&b.wpT>now&&BRL207.Z.some(e=>(e[0]===b.wp[0]&&e[1]===b.wp[1])||(e[6]===b.wp[0]&&e[7]===b.wp[1]));b.zlc233=now+(hd233?600:3000+Math.random()*5000);if(!hd233&&Math.random()>.4)return false;
  const gd=Math.hypot(b.pos[0]-N.x,b.pos[1]-N.z),y0=b.y||0;let zlw233=null,wd=60;
  for(const e of BRL207.Z){const bg=srvGround210(e[0],e[1],e[2]-2),l0=srvGround210(e[6],e[7],e[8]+1),ly=l0>=e[8]-1?Math.max(e[8],l0):e[8];
   for(const d of [1,-1]){const s=d>0?[e[0],bg,e[1]]:[e[6],ly,e[7]],f=d>0?[e[6],ly,e[7]]:[e[0],bg,e[1]];
    const fd=Math.hypot(f[0]-N.x,f[2]-N.z);if(fd>gd-6&&fd>N.r*.8)continue;const sd=Math.hypot(b.pos[0]-s[0],b.pos[1]-s[2]);
    if(sd>4||Math.abs(y0-s[1])>2.5){if(sd<wd&&Math.abs(y0-s[1])<8){wd=sd;zlw233=s}continue}
    const P=[s,[e[3],e[5]-2.2,e[4]],f],d1=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]),d2=Math.hypot(P[2][0]-P[1][0],P[2][1]-P[1][1],P[2][2]-P[1][2]);
    z=b.zl233={P,t:0,T1:Math.max(.6,d1/(d>0?13:17)),T2:Math.max(.25,d2/6)};b.see=null;b.wp=null;break}if(z)break}
  if(!z){if(zlw233&&Math.random()<.5){b.wp=[zlw233[0],zlw233[2]];b.wpT=now+15000;b.zlc233=now+1200}return false}}
 z.t+=dt;const P=z.P;let a,c,f;if(z.t<z.T1){a=P[0];c=P[1];f=z.t/z.T1;f=f*f*(3-2*f)}else{a=P[1];c=P[2];f=Math.min(1,(z.t-z.T1)/z.T2)}
 const dx=c[0]-a[0],dz=c[2]-a[2];if(Math.abs(dx)+Math.abs(dz)>.01)b.yw=Math.atan2(-dx,-dz);b.pos[0]=a[0]+dx*f;b.y=a[1]+(c[1]-a[1])*f;b.pos[1]=a[2]+dz*f;
 if(z.t>=z.T1+z.T2){b.pos[0]=P[2][0];b.pos[1]=P[2][2];b.y=P[2][1];b.zl233=null;b.zlc233=now+8000;b.wpT=0}
 return true}
function srvGround210(x,z,y){let g=ironElev210(x,z);const c=BRGF210.get(Math.floor(x/20)+','+Math.floor(z/20));if(c)for(const b of c){if(x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&b[5]<=y+.45&&b[5]>g)g=b[5]}return g<-.35?-.35:g}
const BRG207b=new Map();for(const b of BRB207b){for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRG207b.has(k))BRG207b.set(k,[]);BRG207b.get(k).push(b)}}
function ironLand207(x,z,rad){return Math.max(Math.abs(x),Math.abs(z))<155*K222&&ironElev210(x,z)>-.3&&!brSolid(x,z,rad||1)}
function brSolid(x,z,rad){const L=(CURRS207?BRGRID207:BRGRID).get(Math.floor(x/20)+','+Math.floor(z/20));if(!L)return false;for(const b of L)if(x>b[0]-rad&&x<b[1]+rad&&z>b[2]-rad&&z<b[3]+rad)return true;return false}
function srvTerH(T,x,z){const n=T.n,fx=(x+T.A)/T.cs,fz=(z+T.A)/T.cs;if(!(fx>=0&&fz>=0&&fx<n-1&&fz<n-1))return 0;const i=fx|0,j=fz|0,u=fx-i,v=fz-j,h=T.h,k=j*n+i;return ((h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+n]*(1-u)+h[k+n+1]*u)*v)/8-2}
function srvTerLos(r,ax,az,bx,bz){const T=r&&r.terh;if(!T)return true;if((T.m==='IRON207')!==!!(r.state&&r.state.rs))return true;const a=srvTerH(T,ax,az)+1.5,b=srvTerH(T,bx,bz)+1.2;const d=Math.hypot(bx-ax,bz-az),n=Math.min(200,Math.ceil(d/2));for(let i=1;i<n;i++){const t=i/n;if(srvTerH(T,ax+(bx-ax)*t,az+(bz-az)*t)>a+(b-a)*t+.1)return false}return true}
const BRB205=BRLAY.brAABB({P:BRL.P.filter(p=>p.k==='box'),T:BRL.T}).filter(b=>b[5]-b[4]>.5&&b[4]<1.4&&b[5]>1.4);
const BRG205=new Map();for(const b of BRB205){for(let gx=Math.floor(b[0]/20);gx<=Math.floor(b[1]/20);gx++)for(let gz=Math.floor(b[2]/20);gz<=Math.floor(b[3]/20);gz++){const k=gx+','+gz;if(!BRG205.has(k))BRG205.set(k,[]);BRG205.get(k).push(b)}}
function brLos205(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz);if(d<1.2)return true;const t0=.5/d,t1=1-.5/d,seen=new Set();for(let i=0;i<=Math.ceil(d/5);i++){const t=Math.min(1,i*5/d),x=ax+dx*t,z=az+dz*t;for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const L=(CURRS207?BRG207b:BRG205).get((Math.floor(x/20)+ox)+','+(Math.floor(z/20)+oz));if(!L)continue;for(const b of L){if(seen.has(b))continue;seen.add(b);const px=Math.min(.3,(b[1]-b[0])*.25),pz=Math.min(.3,(b[3]-b[2])*.25);let lo=t0,hi=t1;const ok=(p,q,mn,mx)=>{if(Math.abs(q)<1e-9)return p>mn&&p<mx;let u=(mn-p)/q,v=(mx-p)/q;if(u>v){const w=u;u=v;v=w}if(u>lo)lo=u;if(v<hi)hi=v;return lo<hi};if(ok(ax,dx,b[0]+px,b[1]-px)&&ok(az,dz,b[2]+pz,b[3]-pz))return false}}}return true}
function brLos(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/2);for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;const L=(CURRS207?BRGRID207:BRGRID).get(Math.floor(x/20)+','+Math.floor(z/20));if(!L)continue;for(const b of L)if(b[5]>1.4&&x>b[0]&&x<b[1]&&z>b[2]&&z<b[3])return false}return true}
const RAR=[{n:'COMMON',m:1},{n:'UNCOMMON',m:1.06},{n:'RARE',m:1.12},{n:'EPIC',m:1.18},{n:'LEGENDARY',m:1.25}];
const BOTN=['NOVA','RAZOR','GHOSTLY','VIPER7','ZERO','KITE','BLAZE','ORBIT','MAVRIK','PIXEL','TANGO','SHADE','RIPTIDE','COMET','JOLT','DRIFT','ECHO9','FLINT','HAVOC','IVY','JINX','KODA','LYNX','MOSS','NYX','ONYX','PRISM','QUILL','REX','SABLE','TORQUE','UMBRA','VOLT','WREN','XENO','YETI','ZEPH','ASH','BOLT','CRUX','DUSK','EMBER','FROST','GRIT','HUSK','ION','JADE','KNOX','LUMEN','MANTA'];
function brGuns(){const L=[];ARS.forEach((a,i)=>{if(!a||a.boom||/RAY|RPG|AKIMBO|KNIFE/.test(a.n||''))return;if(['AR','SMG','SG','LMG','MR','SN','PST'].includes(a.c))L.push(i)});return L}
function brPistol(){const i=ARS.findIndex(a=>a&&a.c==='PST');return i<0?0:i}
function brRar(R){const x=R();return x<.5?0:x<.77?1:x<.91?2:x<.98?3:4}
function lootAtt214(g,ra,crate,Rf){try{Rf=Rf||Math.random;const A=ARS[g];if(!A||!ATTS)return {};const cls=A.c,out={};const SL=['SIGHT','BARREL','MAG','STOCK','AMMO','LIGHT','GRIP','BOLT'].filter(k=>Array.isArray(ATTS[k]));let n=(ra|0)+(crate?1+(Rf()<.5?1:0):0);if(!crate&&!ra&&Rf()<.35)n=1;n=Math.min(n,5);const pool=SL.slice();while(n>0&&pool.length){const k=pool.splice(Rf()*pool.length|0,1)[0];const L=ATTS[k];const ok=[];for(let i=1;i<L.length;i++){const o=L[i]||{};if(o.hid||o.dmg||o.slug||o.burn||o.rate)continue;if(o.only&&!o.only.includes(cls))continue;ok.push(i)}if(!ok.length)continue;out[k]=ok[Rf()*ok.length|0];n--}return out}catch(e){return {}}}
function brStart(r,q){const R=Math.random,now=Date.now();r.state.rs=r.clients.some(c=>c.inGame&&!c.bot&&c.rs205)?1:0;r.terh=null;CURRS207=!!r.state.rs;const real=inG(r).filter(c=>!c.bot);const G=brGuns();
 const a=R()*Math.PI*2,off=(R()-.5)*(r.state.rs?75:120);const dx=Math.cos(a),dz=Math.sin(a),px=-dz*off,pz=dx*off;const plane={x0:px-dx*330,z0:pz-dz*330,dx,dz,sp:20,h:170,t0:r.state.t0};
 // circle keyframes (ms after t0 , center , radius)
 const rsk205=r.state.rs?1:0;const K=[{t:0,x:0,z:0,r:rsk205?225:440}];let cx=0,cz=0,rr=rsk205?225:440;const ST=rsk205?[[68,45,155],[52,38,102],[45,30,64],[38,30,36],[30,22,15],[22,22,0]]:[[100,58,260],[66,50,165],[58,44,100],[50,36,58],[44,30,26],[30,30,0]];let t=0;
 for(const [w,s,nr] of ST){t+=w*1000/BR_TS;K.push({t,x:cx,z:cz,r:rr});const ang=R()*Math.PI*2,mv=Math.max(0,(rr-nr))*R()*.8;let nx=cx+Math.cos(ang)*mv,nz=cz+Math.sin(ang)*mv;{const CL207=rsk205?60*K222:200;nx=Math.max(-CL207,Math.min(CL207,nx));nz=Math.max(-CL207,Math.min(CL207,nz))}if(rsk205){const u216=Math.max(-90*K222,Math.min(90*K222,(nx+nz)*.70711)),v216=Math.max(-22*K222,Math.min(22*K222,(nx-nz)*.70711));nx=(u216+v216)*.70711;nz=(u216-v216)*.70711}t+=s*1000/BR_TS;K.push({t,x:nx,z:nz,r:nr});cx=nx;cz=nz;rr=nr}
 const loot=[];let lid=1;const brIt=()=>{const k=R();if(k>.975)return {k:'bp229',n:R()<.6?1:R()<.8?2:3};if(k<.42){const g=G[R()*G.length|0];return (()=>{const ra=brRar(R);return {k:'gun',g,ra,a:lootAtt214(g,ra,0,R)}})()}if(k<.62)return {k:'ammo',n:60};if(k<.76)return {k:'plate',n:[1,1,2,3][R()*4|0]};if(k<.80)return {k:'frag',n:1};if(k<.82)return {k:'semtex',n:1};if(k<.84)return {k:'molotov',n:1};if(k<.865)return {k:'smoke',n:1};if(k<.88)return {k:'stim',n:1};if(k<.89)return {k:'claymore',n:1};if(k<.93)return {k:R()<.18?'gcrate':'crate'};return {k:'cash',n:[100,200,300,500][R()*4|0]}};
 for(const s of (rsk205?BRL207:BRL).L){const up210=rsk205&&s[2]>ironElev210(s[0],s[1])+1;if(rsk205&&!up210&&!ironLand207(s[0],s[1],.3))continue;const n=R()<.35?3:2;for(let i=0;i<n;i++){const x=s[0]+(i?(R()-.5)*(up210?1:2.6):0),z=s[1]+(i?(R()-.5)*(up210?1:2.6):0),y=s[2];const it=brIt();it.id=lid++;it.x=+x.toFixed(1);it.z=+z.toFixed(1);it.y=y;loot.push(it)}}
 // light loot out in the open fields
 for(let i=0,tries=0;i<(rsk205?58:36)&&tries<700;tries++){const a_=R()*Math.PI*2,rr_=rsk205?20+R()*130*K222:40+R()*300;const x=Math.cos(a_)*rr_,z=Math.sin(a_)*rr_;if(brSolid(x,z,1.2))continue;if(rsk205&&!ironLand207(x,z,1.2))continue;const it=R()<.5?brIt():{k:R()<.5?'ammo':'plate',n:R()<.5?60:1};if(it.k==='plate'&&!it.n)it.n=1;if(it.k==='ammo')it.n=60;it.id=lid++;it.x=+x.toFixed(1);it.z=+z.toFixed(1);it.y=rsk205?+ironElev210(x,z).toFixed(2):0;loot.push(it);i++}
 r.br={plane,K,loot:new Map(loot.map(l=>[l.id,l])),lid,smokes:[],t0:r.state.t0,alive:0,out:[],tick:0,stage:0};r.br.st229=st229mk();r.br.vc248=new Map();r.br.cs248=(Math.random()*2147483646|0)+1;for(const c of r.clients)c.vi248=null;
 // server bots fill the lobby
 const nb=Math.max(0,Math.min(BR_CAP,Math.max(BR_MIN,real.length+2))-real.length);const used=new Set(real.map(c=>c.name));const bots=[];
 for(let i=0;i<nb;i++){let nm=BOTN[(R()*BOTN.length)|0];if(used.has(nm))nm=nm+((R()*90+10)|0);used.add(nm);const gi=G[R()*G.length|0];
  const PO207=(rsk205?BRL207:BRL).POI,poi=PO207[R()*PO207.length|0];let tg207=[poi.x+(R()-.5)*poi.r,poi.z+(R()-.5)*poi.r];if(rsk205){let k207=0;while(k207++<12&&!ironLand207(tg207[0],tg207[1],1))tg207=[poi.x+(R()-.5)*poi.r,poi.z+(R()-.5)*poi.r];if(!ironLand207(tg207[0],tg207[1],1))tg207=[0,-60]}const b={id:nextId++,bot:1,readyState:3,name:nm,look:{sk:(R()*5)|0,sh:(R()*6)|0,pa:(R()*5)|0},inGame:true,pal:true,php:100,arm:R()<.4?50:0,tm:0,pk:0,pd:0,rw:0,
   lo:[],gi:null,ra:brRar(R),air:true,jump:rsk205?7500+R()*14000:4000+R()*18000,tgt:tg207,pos:[plane.x0,plane.z0],y:plane.h,yw:0,cool:0,see:null,seeT:0,wp:null,mask:6,cash:0,dealt_:0};
  b.tm=b.id;if(b.lo[0])b.lo[0].dmg*=RAR[b.ra].m;bots.push(b);r.clients.push(b)}
 for(const c of inG(r))c.brAt=now;
 const msg={t:'brinit',plane,K,loot,bots:bots.map(b=>({id:b.id,name:b.name,look:b.look,tm:b.tm})),ts:BR_TS,cap:BR_CAP,rs:r.state.rs?1:0,st229:r.br.st229||[],cs248:r.br.cs248};
 for(const c of r.clients)send(c,msg);brCount(r);
 if(!r.brIv)r.brIv=setInterval(()=>{try{brTick(r)}catch(e){console.warn('brTick',e&&e.message)}},100)}

// ===== v192 BR GULAG : first death (no squadmate up , early circles) -> 1v1 pistols vs a gulag bot , winner redeploys =====
const GULGX=600,GULGB=[[GULGX-1.5,GULGX+1.5,-1.5,1.5,1],[GULGX-7,GULGX-5,-6,-4,0],[GULGX+5,GULGX+7,4,6,0],[GULGX+5,GULGX+7,-6,-4,0],[GULGX-7,GULGX-5,4,6,0]];
function gulgSolid(x,z){return GULGB.some(b=>x>b[0]-.4&&x<b[1]+.4&&z>b[2]-.4&&z<b[3]+.4)}
function gulgLos(ax,az,bx,bz){for(let i=1;i<20;i++){const t=i/20,x=ax+(bx-ax)*t,z=az+(bz-az)*t;for(const b of GULGB)if(b[4]&&x>b[0]&&x<b[1]&&z>b[2]&&z<b[3])return false}return true}
function gulgOk(r,tg){if(r.state.rs||tg.bot||tg.gulgUsed||tg.gulg||!r.br||r.br.won||tg.readyState!==1)return false;const ms=Date.now()-r.br.t0;if(ms>r.br.K[6].t)return false;return [...brSquadsAlive(r)].some(t=>t!==tg.tm)}
function gulgStart(r,tg,ws,wn){const now=Date.now(),R=Math.random;tg.gulg=1;tg.gulgUsed=1;tg.down=false;tg.dhp=0;tg.php=100;tg.arm=0;tg.rev=null;for(const c of r.clients)if(c.rev&&c.rev.tg===tg)c.rev=null;
 try{const p_=tg.pos||[0,0];if(tg.brG)tg.brG.forEach((G_,q)=>{if(G_)brDrop(r,p_[0]+(q?-.7:.7),p_[1]+.4,{k:'gun',g:G_.g,ra:G_.ra|0,a:G_.a})});if(tg.carry>0)brDrop(r,p_[0],p_[1]-.7,{k:'plate',n:Math.min(3,tg.carry)})}catch(e){}
 tg.brG=[null,null];tg.carry=0;const pi=brPistol();tg.lo=[effS(pi,{}),effS(pi,{})];if(tg.bot&&!tg.gulgBot){tg.gi=null;tg.lo=[];tg.lsk209=0;tg.ga214=null}
 if(ws&&ws!==tg)ws.pk=(ws.pk||0)+1;tg.pd=(tg.pd||0)+1;
 const nm=BOTN[(R()*BOTN.length)|0]+((R()*90+10)|0);
 const b={id:nextId++,bot:1,gulgBot:1,readyState:3,name:nm,look:{sk:(R()*5)|0,sh:(R()*6)|0,pa:(R()*5)|0},inGame:true,pal:true,php:100,arm:0,tm:0,pk:0,pd:0,rw:0,lo:[effS(pi,{}),effS(pi,{})],gi:pi,ra:0,air:false,pos:[GULGX,10],y:0,yw:0,cool:now+2600,see:null,seeT:0,wp:null,mask:0,cash:0,dealt_:0};b.tm=b.id;
 b.gulgVs=tg;tg.gulgVs=b;tg.pos=[GULGX,-10];r.clients.push(b);
 if(tg.gulgT)clearTimeout(tg.gulgT);tg.gulgT=setTimeout(()=>{try{const B=tg.gulgVs;gulgDone(r,tg,B?(tg.php<B.php):1)}catch(e){console.warn('gulag',e&&e.message)}},40000);
 send(tg,{t:'brgul',x:GULGX,z:-10,bid:b.id,bn:b.name,bl:b.look,by:ws?ws.name:(wn||'THE GAS'),ms:40000});brMe(tg);
 bcast(r,{t:'brgulk',k:ws?ws.id:0,v:tg.id,w:wn||'THE GAS'})}
function gulgDone(r,P,lost){if(!P.gulg)return;P.gulg=0;if(P.gulgT){clearTimeout(P.gulgT);P.gulgT=null}const b=P.gulgVs;P.gulgVs=null;
 if(b){b.pal=false;b.inGame=false;r.clients=r.clients.filter(c=>c!==b)}
 if(!r.br||!r.state.on)return;
 if(lost||!P.inGame){P.php=0;brElim(r,P,b||null,'GULAG',0);return}
 const C=brCircleAt(r,Date.now()-r.br.t0);P.php=100;P.arm=0;P.down=false;P.air=true;P.gulgAir=1;P.gulgAirT=Date.now()+30000;P.pos=[C.x,C.z];
 send(P,{t:'brgulw',x:+C.x.toFixed(1),z:+C.z.toFixed(1),bid:b?b.id:0});brMe(P);bcast(r,{t:'brgulr',id:P.id})}
function brLootSeek209(r,b,now){const br=r.br;if(!br||!br.loot)return;if(b.lsk209&&!br.loot.has(b.lsk209))b.lsk209=0;
 if(!b.lsk209&&(br.tick%5)!==(b.id%5))return;let best=null,bd=b.lsk209?1e9:45;
 if(b.lsk209)best=br.loot.get(b.lsk209);else for(const it of br.loot.values()){if(!it||it.k!=='gun'||it.g==null||!ARS[it.g])continue;const d=Math.hypot(it.x-b.pos[0],it.z-b.pos[1]);if(d<bd){bd=d;best=it}}
 if(!best){b.lsk209=0;return}b.lsk209=best.id;const d=Math.hypot(best.x-b.pos[0],best.z-b.pos[1]);
 if(d<2.5){br.loot.delete(best.id);bcast(r,{t:'brlg',id:best.id});b.gi=best.g;b.ra=best.ra|0;b.ga214=best.a;const w=effS(best.g,best.a||{});if(w){w.dmg*=(RAR[b.ra]||RAR[0]).m;b.lo=[w]}b.lsk209=0;b.wp=null;b.wpT=0;return}
 b.wp=[best.x,best.z];b.wpT=now+20000}
function gulgAI(r,b,now,dt){const o=b.gulgVs;if(!o||!o.gulg||!o.pos||!o.inGame)return;const dx=o.pos[0]-b.pos[0],dz=o.pos[1]-b.pos[1],d=Math.hypot(dx,dz)||1;b.yw=Math.atan2(-dx,-dz);
 const s=Math.sin(now/650+b.id);let mvx=-dz/d*s,mvz=dx/d*s;if(d>9){mvx+=dx/d*.8;mvz+=dz/d*.8}else if(d<4){mvx-=dx/d;mvz-=dz/d}
 const nx=Math.max(GULGX-12.5,Math.min(GULGX+12.5,b.pos[0]+mvx*3.4*MOVE209*dt)),nz=Math.max(-12.5,Math.min(12.5,b.pos[1]+mvz*3.4*MOVE209*dt));if(!gulgSolid(nx,b.pos[1]))b.pos[0]=nx;if(!gulgSolid(b.pos[0],nz))b.pos[1]=nz;
 if(now>b.cool&&gulgLos(b.pos[0],b.pos[1],o.pos[0],o.pos[1])){const W=b.lo[0];if(!W)return;b.cool=now+Math.max(280,1000/(W.rate||5))+Math.random()*280;const pHit=Math.max(.14,Math.min(.42,.5-d/60));const hit=Math.random()<pHit;
  bcastNear(r,b.pos,90,{t:'sh',f:b.id,e:[o.pos[0]+(hit?0:(Math.random()-.5)*3),hit?1.2:1+Math.random(),o.pos[1]+(hit?0:(Math.random()-.5)*3)],p:0});if(hit)brDmg(r,b,o,Math.round(Math.max(8,Math.min(22,(W.dmg||1)*20*.55))),0,'GULAG')}}
function brJoin(r,c){if(c.gulgT)clearTimeout(c.gulgT);c.gulg=0;c.rsAt=0;c.gulgUsed=0;c.gulgAir=0;c.gulgVs=null;c.gulgT=null;c.pal=true;c.php=100;c.arm=0;c.carry=0;c.frag=0;c.smoke=0;c.bsx=0;c.bml=0;c.brstim=0;c.bcl=0;c.cash=0;c.ld228=0;c.mask=6;c.bp229=0;c.srk229=0;c.uv229=0;c.bb229=0;c.mk229=0;c.pl229=0;c.down=false;c.brOut=false;c.air=true;c.brCl=null;c.brDmg=0;c.prot=0;c.place=0;
 c.tm=(c.ptid&&(c.brsz||3)>1)?100000+c.ptid:c.id;c.lo=[effS(brPistol(),{}),effS(brPistol(),{})];c.brG=[null,null]}
function brStop(r){if(r.brIv){clearInterval(r.brIv);r.brIv=null}r.clients=r.clients.filter(c=>!c.bot);r.br=null}
function brSquadUp(r,tm,except){return r.clients.some(c=>c!==except&&c.inGame&&c.tm===tm&&c.pal&&!c.down)}
function brSquadsAlive(r){const s=new Set();for(const c of r.clients)if(c.inGame&&c.pal&&!c.gulgBot)s.add(c.tm);return s}
function brCount(r){const al=r.clients.filter(c=>c.inGame&&c.pal&&!c.gulgBot).length;r.br.alive=al;bcast(r,{t:'bral',n:al,sq:brSquadsAlive(r).size})}
function cap229(c){return 5+[0,2,4,6][Math.max(0,Math.min(3,(c&&c.bp229)|0))]}
const PR229={pl3:500,srk:1000,uav:750,bb:2000,msk:600,bp:800};
function st229mk(){const out=[];try{const L=CURRS207?BRL207:BRL;const ok=(x,z)=>CURRS207?ironLand207(x,z,1.5):(Math.max(Math.abs(x),Math.abs(z))<150*K222&&!brSolid(x,z,1.5));for(const p of (L.POI||[])){let f=null;const a0=((Math.abs(p.x*7+p.z*13)|0)%8)*Math.PI/4;for(let k=0;k<24&&!f;k++){const a=a0+k*Math.PI/4,d=(p.r||10)*(.35+.12*(k>>3));const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(ok(x,z))f=[+x.toFixed(1),+z.toFixed(1)]}if(f)out.push(f);if(out.length>=8)break}}catch(e){}return out}
function stNear229(r,ws){if(!r.br||!r.br.st229||!ws.pos)return false;for(const p of r.br.st229)if(Math.hypot(p[0]-ws.pos[0],p[1]-ws.pos[1])<5)return true;return false}
function brMe(c){send(c,{t:'brme',hp:Math.max(0,c.php|0),arm:c.arm|0,carry:c.carry|0,frag:c.frag|0,smoke:c.smoke|0,sx:c.bsx|0,ml:c.bml|0,stm:c.brstim|0,cly:c.bcl|0,cash:c.cash|0,bp:c.bp229|0,cap:cap229(c),srk:c.srk229|0,mask:+(c.mask||0).toFixed(1),dn:c.down?1:0,dhp:c.down?Math.max(0,c.dhp|0):0,bt:c.down?Math.max(0,c.downT-Date.now()):0})}
function brNear222(b,ents){for(const c of ents){if(c.bot||!c.pos)continue;if(Math.abs(c.pos[0]-b.pos[0])<90&&Math.abs(c.pos[1]-b.pos[1])<90)return true}return false}
function brCircleAt(r,ms){const K=r.br.K;if(ms<=0)return K[0];for(let i=1;i<K.length;i++){if(ms<=K[i].t){const a=K[i-1],b=K[i],f=(ms-a.t)/Math.max(1,b.t-a.t);return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,r:a.r+(b.r-a.r)*f,i}}}return K[K.length-1]}
function brDmg(r,ws,tg,d,h,wn,sl){const now=Date.now();if(!r.br||!tg.inGame||!tg.pal)return;if(tg.air||(ws&&ws.air))return;if(ws&&ws!==tg&&ws.tm===tg.tm)return;if(ws&&!!(ws.gulg||ws.gulgBot)!==!!(tg.gulg||tg.gulgBot))return;
 if(ws){ws.brDmg=(ws.brDmg||0)+d;ws.prot=0}tg.lastDmg=now;tg.lastHitBy=ws?ws.id:tg.lastHitBy;if(ws&&ws!==tg)tg.sht240=now;if(tg.rev)tg.rev=null;
 if(tg.down){tg.dhp-=d;bcast(r,{t:'phit',to:tg.id,f:ws?ws.id:0,d,hp:0,arm:0,h,dn:1});if(tg.dhp<=0)brElim(r,tg,ws,wn,h);else brMe(tg);return}
 let left=d;if(tg.arm>0){const a=Math.min(tg.arm,left);tg.arm-=a;left-=a;if(a>0&&tg.arm<=0&&ws&&!ws.bot)send(ws,{t:'brbrk'})}tg.php-=left;
 bcast(r,{t:'phit',to:tg.id,f:ws?ws.id:0,d,hp:Math.max(0,tg.php|0),arm:tg.arm|0,h});if(!tg.bot)brMe(tg);
 if(tg.php<=0){if(tg.gulg){gulgDone(r,tg,1);return}if(tg.gulgBot){if(tg.gulgVs)gulgDone(r,tg.gulgVs,0);return}if(brSquadUp(r,tg.tm,tg)){tg.down=true;tg.dhp=100;tg.downT=now+30000;tg.php=0;tg.arm=0;bcast(r,{t:'brdown',id:tg.id,by:ws?ws.id:0,w:wn});if(!tg.bot)brMe(tg);brSquadCheck(r,tg.tm)}else brElim(r,tg,ws,wn,h)}}
function rs205Ok(r,tg){if(!r.state.rs||!r.br||r.br.won||tg.gulg||tg.gulgBot)return false;if(brSquadUp(r,tg.tm,tg))return true;const sz=r.clients.filter(c=>c.inGame&&c.tm===tg.tm&&!c.gulgBot).length;return sz<=1&&Date.now()-r.br.t0<r.br.K[8].t&&brSquadsAlive(r).size>1}
function rs205Q(r,tg,ws,wn,h){const now=Date.now();tg.down=false;tg.dhp=0;tg.rev=null;for(const c of r.clients)if(c.rev&&c.rev.tg===tg)c.rev=null;
 try{const p_=tg.pos||[0,0];if(tg.bot){if(tg.gi!=null)brDrop(r,p_[0]+.6,p_[1],{k:'gun',g:tg.gi,ra:tg.ra|0,a:tg.ga214})}else if(tg.brG){tg.brG.forEach((G_,q)=>{if(G_)brDrop(r,p_[0]+(q?-.7:.7),p_[1]+.4,{k:'gun',g:G_.g,ra:G_.ra|0,a:G_.a})})}}catch(e){}
 tg.brG=[null,null];tg.carry=0;const pi=brPistol();tg.lo=[effS(pi,{}),effS(pi,{})];if(tg.bot&&!tg.gulgBot){tg.gi=null;tg.lo=[];tg.lsk209=0;tg.ga214=null}
 if(ws&&ws!==tg){ws.pk=(ws.pk||0)+1;if(!ws.bot){send(ws,{t:'medal',m:h?['HEADSHOT']:[]});ws.cash=(ws.cash|0)+300;try{brMe(ws)}catch(e){}}}tg.pd=(tg.pd||0)+1;
 tg.pal=false;tg.diedAt=now;tg.rsAt=now+16000;
 bcast(r,{t:'pkill',k:ws?ws.id:0,v:tg.id,w:wn||'THE GAS',h:h?1:0,sb:sb(r),ts:r.ts,kd:0,ks:0,br:1});
 if(!tg.bot)send(tg,{t:'brres205',ms:16000});
 const tm=r.clients.filter(c=>c.inGame&&c.tm===tg.tm&&!c.gulgBot);
 if(tm.length>1&&!tm.some(c=>c.pal&&!c.down)){for(const c of tm)if(c.pal&&c.down){c.pal=false;c.down=false;bcast(r,{t:'pkill',k:0,v:c.id,w:'BLED OUT',h:0,sb:sb(r),ts:r.ts,br:1})}
  for(const c of tm)c.rsAt=0;const place=brSquadsAlive(r).size+1;for(const c of tm)if(!c.place){c.place=place;if(!c.bot)send(c,{t:'brout',place,of:r.br.n0||r.br.alive,k:c.pk|0,dmg:Math.round(c.brDmg||0),cash:c.cash|0,by:ws?ws.name:'THE GAS',bi:ws?ws.id:0})}}
 brCount(r);brCheckWin(r)}
function brElim(r,tg,ws,wn,h){if(!tg.pal)return;if(rs205Ok(r,tg)){rs205Q(r,tg,ws,wn,h);return}if(gulgOk(r,tg)){gulgStart(r,tg,ws,wn);return}const now=Date.now();tg.pal=false;tg.down=false;tg.diedAt=now;tg.rev=null;for(const c of r.clients)if(c.rev&&c.rev.tg===tg)c.rev=null;
 if(ws&&ws!==tg){ws.pk=(ws.pk||0)+1;if(!ws.bot){send(ws,{t:'medal',m:h?['HEADSHOT']:[]});ws.cash=(ws.cash|0)+300;try{brMe(ws)}catch(e){}}}tg.pd=(tg.pd||0)+1;
 try{const p_=tg.pos||[0,0];if(tg.bot){if(tg.gi!=null)brDrop(r,p_[0]+.6,p_[1],{k:'gun',g:tg.gi,ra:tg.ra|0,a:tg.ga214});if(Math.random()<.6)brDrop(r,p_[0]-.6,p_[1],{k:'ammo',n:60})}else if(tg.brG){tg.brG.forEach((G_,q)=>{if(G_)brDrop(r,p_[0]+(q?-.7:.7),p_[1]+.4,{k:'gun',g:G_.g,ra:G_.ra|0,a:G_.a})});if(tg.carry>0)brDrop(r,p_[0],p_[1]-.7,{k:'plate',n:Math.min(3,tg.carry)})}}catch(e){}
 bcast(r,{t:'pkill',k:ws?ws.id:0,v:tg.id,w:wn||'THE GAS',h:h?1:0,sb:sb(r),ts:r.ts,kd:0,ks:0,br:1});
 // whole squad down or out -> squad out , everyone downed in it is eliminated too
 if(!brSquadUp(r,tg.tm)){for(const c of r.clients)if(c.inGame&&c.tm===tg.tm&&c.pal&&c.down){c.pal=false;c.down=false;bcast(r,{t:'pkill',k:0,v:c.id,w:'BLED OUT',h:0,sb:sb(r),ts:r.ts,br:1})}
  const place=brSquadsAlive(r).size+1;for(const c of r.clients)if(c.inGame&&c.tm===tg.tm&&!c.place){c.place=place;if(!c.bot)send(c,{t:'brout',place,of:r.br.n0||r.br.alive,k:c.pk|0,dmg:Math.round(c.brDmg||0),cash:c.cash|0,by:ws?ws.name:'THE GAS',bi:ws?ws.id:0})}}
 brCount(r);brCheckWin(r)}
function brSquadCheck(r,tm){if(!brSquadUp(r,tm)){const c=r.clients.find(c=>c.inGame&&c.tm===tm&&c.pal);if(c)brElim(r,c,r.clients.find(x=>x.id===c.lastHitBy)||null,'BLED OUT',0)}}
function brCheckWin(r){if(!r.br||!r.state.on||r.br.won)return;const S=brSquadsAlive(r);if(r.state.rs)for(const c of r.clients)if(c.inGame&&c.rsAt)S.add(c.tm);if(S.size<=1){r.br.won=1;const tm=[...S][0];r.brWin=tm!=null?'team'+tm:'draw';for(const c of r.clients)if(c.inGame&&c.tm===tm)c.place=1;setTimeout(()=>{if(r.state.on)pvEnd(r,'br')},1800)}}
function brEndInfo(r){const P={};for(const c of r.clients)if(c.inGame&&!c.bot)P[c.id]={place:c.place||1,k:c.pk|0,dmg:Math.round(c.brDmg||0),cash:c.cash|0};return {pl:P,of:r.br?r.br.n0:0}}
function brDrop(r,x,z,it,y){it.id=r.br.lid++;it.x=+x.toFixed(1);it.z=+z.toFixed(1);it.y=y||0;r.br.loot.set(it.id,it);bcast(r,{t:'brla',it})}
const BC268S={assault:{cd:30000},medic:{cd:45000},scout:{cd:40000},tank:{cd:45000},eng268:{cd:40000},hush268:{cd:35000}},BC268H=35,BC268R=55;
function brMsg(r,ws,m){const br=r.br,now=Date.now();if(!br||!ws.inGame)return;
 if(m.t==='brland'){if(ws.air){ws.air=false;ws.prot=0;ws.lnd245=Date.now();if(typeof m.x=='number')ws.pos=[m.x,m.z];const K_=ws.gulgAir?null:{assault:{arm:50,frag:2},medic:{carry:2},scout:{frag:1,smoke:2},tank:{arm:100},eng268:{smoke:1},hush268:{frag:1}}[m.cl];ws.gulgAir=0;if(K_){ws.brCl=m.cl;ws.bc268=0;if(K_.arm)ws.arm=Math.max(ws.arm|0,K_.arm);if(K_.frag)ws.frag=(ws.frag|0)+K_.frag;if(K_.smoke)ws.smoke=(ws.smoke|0)+K_.smoke;if(K_.carry)ws.carry=(ws.carry|0)+K_.carry;brMe(ws)}}return}
 if(!ws.pal)return;
 if(m.t==='brsrk229'){if(ws.down&&(ws.srk229|0)>0&&!ws.rev229){ws.srk229--;ws.down=false;ws.dhp=0;ws.php=30;ws.rev=null;for(const c of r.clients)if(c.rev&&c.rev.tg===ws)c.rev=null;bcast(r,{t:'brup',id:ws.id,by:ws.id});brMe(ws);send(ws,{t:'brbuy229',i:'srku',ok:1})}return}
 if(m.t==='brrev'){const tg=r.clients.find(c=>c.id===(m.id|0));if(!m.v){if(ws.rev){ws.rev=null;bcast(r,{t:'brrv',id:ws.id,to:0})}return}if(ws.down||!tg||!tg.down||tg.tm!==ws.tm||!ws.pos||!tg.pos)return;if(Math.hypot(ws.pos[0]-tg.pos[0],ws.pos[1]-tg.pos[1])>3.2)return;ws.rev={tg,t0:now,p:ws.pos.slice(),hp:ws.php};bcast(r,{t:'brrv',id:ws.id,to:tg.id,ms:ws.brCl==='medic'?2000:4000});return}
 if(ws.down||ws.air)return;
 if(m.t==='brc268a'){const k=ws.brCl,D=BC268S[k];if(!D||ws.gulg||ws.gulgBot||!ws.pos||m.k!==k){send(ws,{t:'brc268',ok:0,k:String(m.k||'').slice(0,12)});return}if(now<(ws.bc268||0)){send(ws,{t:'brc268',ok:0,k,cd:ws.bc268-now});return}ws.bc268=now+D.cd;const o={t:'brc268',ok:1,k,cd:D.cd};
  if(k==='medic'){const h=Math.max(0,Math.min(BC268H,100-(ws.php|0)));ws.php=Math.min(100,(ws.php|0)+h);o.h=h;send(ws,o);brMe(ws);return}
  if(k==='scout'){const e=[];for(const c of r.clients){if(c===ws||!c.inGame||!c.pal||c.air||!c.pos||c.tm===ws.tm||c.gulg||c.gulgBot)continue;if(Math.hypot(c.pos[0]-ws.pos[0],c.pos[1]-ws.pos[1])>BC268R)continue;e.push([+(+c.pos[0]).toFixed(1),+(+c.pos[1]).toFixed(1)]);if(e.length>=10)break}send(ws,o);send(ws,{t:'brp268',e,ms:4000});return}
  if(k==='tank'||k==='eng268'){let x=+m.x,z=+m.z,y=+m.y||0;if(!isFinite(x)||!isFinite(z)||Math.hypot(x-ws.pos[0],z-ws.pos[1])>4){x=ws.pos[0];z=ws.pos[1]}if(!isFinite(y))y=0;const fk=k==='tank'?'DEPLOY SHIELD':'AMMO BOX',f={t:'fux',f:ws.id,k:fk,x:+(+x).toFixed(2),y:+(+y).toFixed(2),z:+(+z).toFixed(2),yw:isFinite(+m.yw)?+m.yw:0};for(const c of r.clients)if(c!==ws&&!c.bot&&c.inGame)send(c,f)}
  send(ws,o);return}
 if(m.t==='brld228'){if(!ws.pos)return;if(ws.ld228){send(ws,{t:'fr_msg',m:'loadout drop already used this match'});return}if((ws.cash|0)<1500){send(ws,{t:'fr_msg',m:'loadout drop costs $1500'});return}const G=brGuns(),P=brPistol(),L=Array.isArray(m.lo)?m.lo.slice(0,2):[],out=[];for(const o of L){const g=(o&&o.g)|0;if(!ARS[g]||(!G.includes(g)&&g!==P)||out.some(x=>x.g===g))continue;const a={};if(o.a&&typeof o.a=='object')for(const k of Object.keys(ATTS)){const v=o.a[k];if(v!=null&&Array.isArray(ATTS[k]))a[k]=Math.max(0,Math.min(ATTS[k].length-1,v|0))}out.push({k:'gun',g,ra:1,a})}if(!out.length){send(ws,{t:'fr_msg',m:'no valid guns in that class for BR'});return}ws.cash-=1500;ws.ld228=1;out.push({k:'plate',n:2});out.forEach((it,q)=>{const a_=q/out.length*Math.PI*2;brDrop(r,ws.pos[0]+Math.cos(a_)*1.4,ws.pos[1]+Math.sin(a_)*1.4,it)});send(ws,{t:'brld228',ok:1});brMe(ws);return}
 if(m.t==='brbuy229'){const i=String(m.i||''),no=t=>send(ws,{t:'fr_msg',m:t});if(!ws.pos||!r.br)return;if(!stNear229(r,ws)){no('get closer to a buy station');return}const pr=PR229[i];if(!pr)return;
  let price=pr;if(i==='bp')price=pr*Math.max(1,((ws.bp229|0)+1));
  if((ws.cash|0)<price){no('not enough cash ($'+price+')');return}
  let tgt=null;
  if(i==='pl3'){if((ws.carry|0)>=cap229(ws)){no('plate carrier full ('+cap229(ws)+')');return}if((ws.pl229|0)>=6){no('station is out of plates for u');return}}
  else if(i==='srk'){if((ws.srk229|0)>=1){no('u already got a self-revive');return}}
  else if(i==='uav'){if((ws.uv229|0)>=2){no('uav limit hit (2 per match)');return}}
  else if(i==='msk'){if((ws.mk229|0)>=1){no('gas mask already bought');return}}
  else if(i==='bp'){if((ws.bp229|0)>=3){no('backpack already maxed');return}}
  else if(i==='bb'){if((ws.bb229|0)>=2){no('buyback limit hit');return}tgt=r.clients.find(c=>c.inGame&&!c.bot&&c!==ws&&c.tm===ws.tm&&!c.pal&&!c.place&&!c.gulg&&!c.gulgBot&&!c.rsAt);if(!tgt){no('no teammate to buy back');return}}
  let pa230=0;if(i==='pl3'){pa230=Math.max(0,Math.min(3,cap229(ws)-(ws.carry|0)));if(pa230<=0){no('no room for plates');return}if(pa230<3)price=Math.max(1,Math.round(price*pa230/3))}
  ws.cash=(ws.cash|0)-price;
  if(i==='pl3'){ws.carry=(ws.carry|0)+pa230;ws.pl229=(ws.pl229|0)+1}
  else if(i==='srk')ws.srk229=1;
  else if(i==='uav'){ws.uv229=(ws.uv229|0)+1}
  else if(i==='msk'){ws.mk229=1;ws.mask=Math.max(ws.mask||0,30)}
  else if(i==='bp')ws.bp229=Math.min(3,(ws.bp229|0)+1);
  else if(i==='bb'){ws.bb229=(ws.bb229|0)+1;const now=Date.now(),c=tgt;c.pal=true;c.php=100;c.arm=0;c.down=false;c.dhp=0;c.rev=null;c.carry=Math.min(cap229(c),1);c.lo=[effS(brPistol(),{}),effS(brPistol(),{})];c.brG=[null,null];let p=[ws.pos[0]+2,ws.pos[1]+2];for(let k=0;k<12;k++){const a=k*Math.PI/6,q=[ws.pos[0]+Math.cos(a)*3,ws.pos[1]+Math.sin(a)*3];if(CURRS207?ironLand207(q[0],q[1],1.2):!brSolid(q[0],q[1],1.2)){p=q;break}}c.pos=[+p[0].toFixed(1),+p[1].toFixed(1)];c.air=true;c.gulgAir=1;c.gulgAirT=now+25000;send(c,{t:'brres205',go:1,x:c.pos[0],z:c.pos[1],bb230:1});send(c,{t:'brbuy229',i:'bbk',ok:1,by:ws.name||''});brMe(c);try{brCount(r)}catch(e){}}
  brMe(ws);send(ws,{t:'brbuy229',i,ok:1,n:tgt?tgt.name:'',pa230});return}
 if(m.t==='brpk'){const it=br.loot.get(m.id|0);if(!it||!ws.pos)return;if(Math.hypot(ws.pos[0]-it.x,ws.pos[1]-it.z)>4)return;
  if(it.k==='plate'&&ws.carry>=cap229(ws)){send(ws,{t:'fr_msg',m:'plate carrier full ('+cap229(ws)+')'});return}if(it.k==='bp229'&&(ws.bp229|0)>=(it.n|0)){send(ws,{t:'fr_msg',m:'u already got a backpack that big'});return}if((it.k==='frag'&&ws.frag>=3)||(it.k==='smoke'&&ws.smoke>=3)||(it.k==='semtex'&&(ws.bsx|0)>=2)||(it.k==='molotov'&&(ws.bml|0)>=2)||(it.k==='stim'&&(ws.brstim|0)>=2)||(it.k==='claymore'&&(ws.bcl|0)>=2)){send(ws,{t:'fr_msg',m:'cant carry more'});return}
  br.loot.delete(it.id);bcast(r,{t:'brlg',id:it.id});let sl=null;
  if(it.k==='gun'){sl=(m.sl|0)===1?1:0;const old=ws.brG[sl];ws.brG[sl]={g:it.g,ra:it.ra,a:it.a};const w=effS(it.g,it.a||{});if(w){w.dmg*=RAR[it.ra].m;ws.lo[sl]=w}if(old)brDrop(r,ws.pos[0]+.8,ws.pos[1]+.8,{k:'gun',g:old.g,ra:old.ra,a:old.a})}
  else if(it.k==='crate'||it.k==='gcrate'){const G=brGuns(),gold=it.k==='gcrate';const N=gold?4:3;const L_=[(o=>(o.a=lootAtt214(o.g,o.ra,1,Math.random),o))({k:'gun',g:G[Math.random()*G.length|0],ra:gold?(Math.random()<.4?4:3):Math.max(1,brRar(Math.random))}),{k:'ammo',n:60},{k:'plate',n:gold?3:2},gold?(o=>(o.a=lootAtt214(o.g,o.ra,1,Math.random),o))({k:'gun',g:G[Math.random()*G.length|0],ra:2+(Math.random()*2|0)}):(Math.random()<.5?{k:'frag',n:1}:{k:'cash',n:200})];for(let q=0;q<N;q++){const a_=q/N*Math.PI*2+.4;brDrop(r,it.x+Math.cos(a_)*1.1,it.z+Math.sin(a_)*1.1,L_[q],it.y)}}
   else if(it.k==='plate')ws.carry=Math.min(cap229(ws),ws.carry+(it.n||1));else if(it.k==='frag')ws.frag++;else if(it.k==='smoke')ws.smoke++;else if(it.k==='semtex')ws.bsx=(ws.bsx|0)+1;else if(it.k==='molotov')ws.bml=(ws.bml|0)+1;else if(it.k==='stim')ws.brstim=(ws.brstim|0)+1;else if(it.k==='claymore')ws.bcl=(ws.bcl|0)+1;else if(it.k==='cash')ws.cash+=it.n;else if(it.k==='bp229')ws.bp229=Math.max(ws.bp229|0,Math.min(3,it.n|0));
  send(ws,{t:'brgot',it,sl});brMe(ws);return}
 if(m.t==='brplt'){if(ws.carry>0&&ws.arm<150&&now-(ws.pltT||0)>600){ws.pltT=now;ws.carry--;ws.arm=Math.min(150,ws.arm+50);brMe(ws);bcast(r,{t:'brpl',id:ws.id,arm:ws.arm},ws)}return}
 if(m.t==='brcly232'){if(!ws.pos||ws.down)return;const x=+m.x,z=+m.z,y=+m.y||0,a=+m.a||0;if(!isFinite(x)||!isFinite(z)||!isFinite(a)||Math.hypot(ws.pos[0]-x,ws.pos[1]-z)>40)return;if((ws.bcl|0)<=0)return;ws.bcl--;brMe(ws);const id=String(m.id==null?ws.id+'_'+now:m.id).slice(0,48);br.cly232=br.cly232||[];br.cly232.push({id,x,z,y,a,by:ws,arm:now+1000,end:now+120000});if(br.cly232.length>60){const o=br.cly232.shift();bcast(r,{t:'brcly232x',id:o.id})}bcast(r,{t:'brcly232',id,x,z,y,a,f:ws.id},ws);return}
 if(m.t==='brthr'){if(!ws.pos||ws.down)return;const k=m.k;
  if(k==='stim'){if((ws.brstim|0)<=0)return;ws.brstim--;ws.php=Math.min(100,(ws.php|0)+50);brMe(ws);setTimeout(()=>{if(ws.pal&&!ws.down){ws.php=Math.min(100,(ws.php|0)+50);brMe(ws)}},500);return}
  const x=+m.x,z=+m.z;if(!isFinite(x)||!isFinite(z)||Math.hypot(ws.pos[0]-x,ws.pos[1]-z)>40)return;
  if(k==='molotov'){if((ws.bml|0)<=0)return;ws.bml--;brMe(ws);(br.fires=br.fires||[]).push({x,z,by:ws,end:now+6000});bcast(r,{t:'brfire',x,z,y:+m.y||0,f:ws.id},ws);return}
  let R_,wn;if(k==='semtex'){if((ws.bsx|0)<=0)return;ws.bsx--;R_=6;wn='SEMTEX'}else if(k==='claymore'){if((ws.bcl|0)<=0)return;ws.bcl--;R_=5;wn='CLAYMORE'}else return;brMe(ws);bcast(r,{t:'brboom',x,z,y:+m.y||0,f:ws.id},ws);
  for(const c of r.clients){if(!c.inGame||!c.pal||!c.pos||c.air)continue;if(c!==ws&&c.tm===ws.tm)continue;const d=Math.hypot(c.pos[0]-x,c.pos[1]-z);if(d>R_)continue;const dm=Math.round(c===ws?60*(1-d/R_):Math.max(18,130*(1-d/R_)));brDmg(r,ws,c,dm,0,wn)}return}
 if(m.t==='brfrag'){if(ws.frag<=0||!ws.pos)return;const x=+m.x,z=+m.z;if(!isFinite(x)||!isFinite(z)||Math.hypot(ws.pos[0]-x,ws.pos[1]-z)>40)return;ws.frag--;brMe(ws);bcast(r,{t:'brboom',x,z,y:+m.y||0,f:ws.id},ws);
  for(const c of r.clients){if(!c.inGame||!c.pal||!c.pos||c.air)continue;if(c!==ws&&c.tm===ws.tm)continue;const d=Math.hypot(c.pos[0]-x,c.pos[1]-z);if(d>7)continue;const dm=Math.round(c===ws?60*(1-d/7):Math.max(18,125*(1-d/7)));brDmg(r,ws,c,dm,0,'FRAG')}return}
 if(m.t==='brsmk'){if(ws.smoke<=0)return;const x=+m.x,z=+m.z;if(!isFinite(x)||!isFinite(z))return;ws.smoke--;brMe(ws);br.smokes.push({x,z,t:now+13000});bcast(r,{t:'brsmk',x,z,f:ws.id});return}}
function brTick(r){const br=r.br;if(!br||!r.state.on){if(r.brIv){clearInterval(r.brIv);r.brIv=null}return}const now=Date.now(),ms=now-br.t0;CURRS207=!!r.state.rs;br.tick++;const dt=.1;
 if(r.state.rs&&!br.won){let ch=0;for(const c of r.clients){if(!c.inGame||!c.rsAt||now<c.rsAt)continue;c.rsAt=0;ch=1;c.pal=true;c.php=100;c.arm=0;c.down=false;c.dhp=0;const C=brCircleAt(r,Math.max(0,ms)),a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*C.r*.7,x=+(C.x+Math.cos(a)*d).toFixed(1),z=+(C.z+Math.sin(a)*d).toFixed(1);c.pos=[x,z];for(let k207=0;k207<16&&!ironLand207(c.pos[0],c.pos[1],1.2);k207++){const a2=Math.random()*Math.PI*2,d2=Math.sqrt(Math.random())*C.r*.7;c.pos=[+(C.x+Math.cos(a2)*d2).toFixed(1),+(C.z+Math.sin(a2)*d2).toFixed(1)]}if(!ironLand207(c.pos[0],c.pos[1],1.2)){let bq216=null,bd216=1e9;for(const l of BRL207.L){if(Math.abs(l[2]-ironElev210(l[0],l[1]))>1||!ironLand207(l[0],l[1],1.2))continue;const d=Math.hypot(l[0]-C.x,l[1]-C.z);if(d<bd216){bd216=d;bq216=l}}c.pos=bq216?[bq216[0],bq216[1]]:[+Math.max(-150*K222,Math.min(150*K222,C.x)).toFixed(1),+Math.max(-150*K222,Math.min(150*K222,C.z)).toFixed(1)]}if(!c.bot&&BRL207.U&&Math.random()<.3){const up213=BRL207.U.filter(u=>Math.hypot(u[0]-C.x,u[1]-C.z)<C.r*.8);if(up213.length){const u=up213[(Math.random()*up213.length)|0];c.pos=[u[0],u[1]]}}if(c.bot){c.air=false;c.lnd245=now;c.see=null;c.zl233=null}else{c.air=true;c.gulgAir=1;c.gulgAirT=now+25000;send(c,{t:'brres205',go:1,x:c.pos[0],z:c.pos[1]});brMe(c)}}if(ch)brCount(r)}
 if(ms<0)return;if(!br.n0)br.n0=r.clients.filter(c=>c.inGame).length;
 br.smokes=br.smokes.filter(s=>s.t>now);if(br.fires&&br.fires.length){br.fires=br.fires.filter(f=>f.end>now);if(br.tick%5===0)for(const f of br.fires)for(const c of r.clients.slice()){if(!c.inGame||!c.pal||!c.pos||c.air)continue;if(c!==f.by&&c.tm===f.by.tm)continue;if(Math.hypot(c.pos[0]-f.x,c.pos[1]-f.z)>4)continue;brDmg(r,f.by,c,c===f.by?3:8,0,'MOLOTOV')}}if(br.cly232&&br.cly232.length){for(let i=br.cly232.length-1;i>=0;i--){const f=br.cly232[i];if(now>f.end||!f.by||!r.clients.includes(f.by)||!f.by.inGame){br.cly232.splice(i,1);bcast(r,{t:'brcly232x',id:f.id});continue}if(now<f.arm)continue;const fx=-Math.sin(f.a),fz=-Math.cos(f.a);let hit=null;for(const c of r.clients){if(!c.inGame||!c.pal||!c.pos||c.air||c===f.by||c.tm===f.by.tm)continue;if(typeof c.py==='number'&&Math.abs(c.py-f.y)>2.5)continue;const dx=c.pos[0]-f.x,dz=c.pos[1]-f.z;const t=Math.max(0,Math.min(3.4,dx*fx+dz*fz));if(Math.hypot(dx-fx*t,dz-fz*t)<.75||Math.hypot(dx,dz)<1.4){hit=c;break}}if(!hit)continue;br.cly232.splice(i,1);bcast(r,{t:'brcly232x',id:f.id});bcast(r,{t:'brboom',x:f.x,z:f.z,y:f.y,f:f.by.id});const R_=5;for(const c of r.clients.slice()){if(!c.inGame||!c.pal||!c.pos||c.air)continue;if(c!==f.by&&c.tm===f.by.tm)continue;const d=Math.hypot(c.pos[0]-f.x,c.pos[1]-f.z);if(d>R_)continue;const dm=Math.round(c===f.by?60*(1-d/R_):Math.max(18,130*(1-d/R_)));brDmg(r,f.by,c,dm,0,'CLAYMORE')}}}const C=brCircleAt(r,ms);const N=brCircleAt(r,Math.min(br.K[br.K.length-1].t,ms+60000));
 const P=br.plane,pt=Math.min(1,(ms/1000*P.sp*BR_TS)/660),ppx=P.x0+P.dx*660*pt,ppz=P.z0+P.dz*660*pt;
 const ents=r.clients.filter(c=>c.inGame&&c.pal);
 // real players still in the plane after it leaves the island get auto-dropped protection off later
 for(const c of ents){if(!c.bot&&c.air&&(c.gulgAir?now>c.gulgAirT:ms>60000/BR_TS)){c.air=false;c.gulgAir=0}}
 for(const b of ents){if(!b.bot)continue;const fr222=!b.air&&!b.gulgBot&&!brNear222(b,ents);if(fr222&&(br.tick%3)!==(b.id%3))continue;const dt=fr222?.3:.1;if(b.gulgBot){gulgAI(r,b,now,dt);continue}
  if(b.air){if(ms<b.jump){b.pos=[ppx,ppz];b.y=P.h;b.yw=Math.atan2(-P.dx,-P.dz);continue}const dx=b.tgt[0]-b.pos[0],dz=b.tgt[1]-b.pos[1],dd=Math.hypot(dx,dz);const hs=Math.min(dd,(b.y>60?22:9)*dt);if(dd>.1){b.pos[0]+=dx/dd*hs;b.pos[1]+=dz/dd*hs;b.yw=Math.atan2(-dx,-dz)}b.y-=(b.y>60?32:7)*dt;const g210=r.state.rs?srvGround210(b.pos[0],b.pos[1],b.y):0;if(b.y<=g210){b.y=g210;b.air=false;b.wp=null}continue}
  if(r.state.rs&&dv240(r,b,N,dt,now))continue;
  if(r.state.rs&&zlS233(r,b,N,dt,now))continue;
  // ground AI
  const inC=Math.hypot(b.pos[0]-N.x,b.pos[1]-N.z)<N.r*.85;let mvx=0,mvz=0,spd=4.6;
  if(b.see&&(!b.see.inGame||!b.see.pal||b.see.air||b.see.gulg))b.see=null;
  if(br.tick%5===(b.id%5)){let best=null,bd=60;for(const o of ents){if(o===b||o.tm===b.tm||o.air||!o.pos||o.gulg||o.gulgBot)continue;const d=Math.hypot(o.pos[0]-b.pos[0],o.pos[1]-b.pos[1]);if(d<bd&&brLos(b.pos[0],b.pos[1],o.pos[0],o.pos[1])&&srvTerLos(r,b.pos[0],b.pos[1],o.pos[0],o.pos[1])&&!br.smokes.some(s=>Math.hypot(s.x-o.pos[0],s.z-o.pos[1])<5||Math.hypot(s.x-b.pos[0],s.z-b.pos[1])<5)&&losE214(r,b,o)){bd=d;best=o}}if(best!==b.see){b.see=best;b.seeT=now+500+Math.random()*500}}
  if(!b.lo[0]&&!b.down){try{brLootSeek209(r,b,now)}catch(e){}if(b.lsk209&&b.see&&Math.hypot(b.see.pos[0]-b.pos[0],b.see.pos[1]-b.pos[1])>8)b.see=null}
  if(b.see){const o=b.see,dx=o.pos[0]-b.pos[0],dz=o.pos[1]-b.pos[1],d=Math.hypot(dx,dz);b.yw=Math.atan2(-dx,-dz);
   if(d>22){mvx=dx/d;mvz=dz/d}else{const s=Math.sin(now/700+b.id);mvx=-dz/d*s;mvz=dx/d*s;spd=3}
   if(now>b.seeT&&now>b.cool&&b.lo[0]&&!losE214(r,b,o))b.cool=now+300;else if(now>b.seeT&&now>b.cool&&b.lo[0]){const W=b.lo[0];b.cool=now+Math.max(110,1000/(W.rate||8))+Math.random()*120;const mov=o.bot?0:1;const pHit=Math.max(.06,Math.min(.5,.55-d/95))*(mov?.85:1)*(o.down?1.2:1);
    const hit=Math.random()<pHit;bcastNear(r,b.pos,90,{t:'sh',f:b.id,e:[o.pos[0]+(hit?0:(Math.random()-.5)*3),hit?1.2:1+Math.random(),o.pos[1]+(hit?0:(Math.random()-.5)*3)],p:W.pel>1?0:0});
    if(hit){const fo=d<=W.r0?1:d>=W.r1?W.fm:1-(1-W.fm)*(d-W.r0)/Math.max(1,W.r1-W.r0);const dm=Math.round(Math.max(6,Math.min(45,W.dmg*20*(W.pel||1)*fo*.55*((W.c==='SN'||W.c==='SP')?1:.87)*(W.pvm||1))));brDmg(r,b,o,dm,0,ARS[b.gi]?ARS[b.gi].n:'RIFLE')}}}
  else{if(!inC){const dx=N.x-b.pos[0],dz=N.z-b.pos[1],d=Math.hypot(dx,dz)||1;mvx=dx/d;mvz=dz/d;spd=5.6;b.wp=null}else{if(!b.wp||Math.hypot(b.wp[0]-b.pos[0],b.wp[1]-b.pos[1])<2||now>(b.wpT||0)){const LL207=(r.state.rs?BRL207:BRL).L,L=LL207[(Math.random()*LL207.length)|0];const cand=Math.hypot(L[0]-N.x,L[1]-N.z)<N.r*.8&&Math.hypot(L[0]-b.pos[0],L[1]-b.pos[1])<120?[L[0],L[1]]:[b.pos[0]+(Math.random()-.5)*30,b.pos[1]+(Math.random()-.5)*30];if(r.terh&&srvTerH(r.terh,cand[0],cand[1])<-.35){cand[0]=b.pos[0]+(N.x-b.pos[0])*.35;cand[1]=b.pos[1]+(N.z-b.pos[1])*.35}b.wp=cand;b.wpT=now+25000}const dx=b.wp[0]-b.pos[0],dz=b.wp[1]-b.pos[1],d=Math.hypot(dx,dz)||1;mvx=dx/d;mvz=dz/d}if(mvx||mvz)b.yw=Math.atan2(-mvx,-mvz)}
  if(r.terh&&srvTerH(r.terh,b.pos[0],b.pos[1])<-1.45){spd*=.5;if(b.wp&&srvTerH(r.terh,b.wp[0],b.wp[1])<-.35)b.wpT=0}
  if(mvx||mvz){const nx=b.pos[0]+mvx*spd*MOVE209*dt,nz=b.pos[1]+mvz*spd*MOVE209*dt;const BND207=r.state.rs?155*K222:255;if(!brSolid(nx,b.pos[1],.4))b.pos[0]=Math.max(-BND207,Math.min(BND207,nx));else b.wpT=0;if(!brSolid(b.pos[0],nz,.4))b.pos[1]=Math.max(-BND207,Math.min(BND207,nz));else b.wpT=0;if(r.state.rs&&!b.air)b.y=srvGround210(b.pos[0],b.pos[1],b.y)}}
 // revive progress
 for(const c of ents){const v=c.rev;if(!v)continue;const tg=v.tg;if(!tg.down||!tg.pal||c.down||!c.pos||Math.hypot(c.pos[0]-v.p[0],c.pos[1]-v.p[1])>1.6||c.php<v.hp-1){c.rev=null;bcast(r,{t:'brrv',id:c.id,to:0});continue}if(now-v.t0>=(c.brCl==='medic'?2000:4000)){c.rev=null;tg.down=false;tg.php=c.brCl==='medic'?50:30;tg.arm=0;bcast(r,{t:'brup',id:tg.id,by:c.id});bcast(r,{t:'brrv',id:c.id,to:0});if(!tg.bot)brMe(tg);if(!c.bot)send(c,{t:'medal',m:['REVIVE']})}}
 // once a second : gas , bleed out , counts
 if(br.tick%10===0){const dm=[1,2,4,7,10,14,18][Math.min(6,C.i?Math.floor((C.i-1)/2):0)]||1;
  for(const c of ents){if(c.air||!c.pos||c.gulg||c.gulgBot)continue;if(c.down&&now>c.downT){brElim(r,c,r.clients.find(x=>x.id===c.lastHitBy)||null,'BLED OUT',0);continue}
   const out=Math.hypot(c.pos[0]-C.x,c.pos[1]-C.z)>C.r;if(out){let d=dm;if(c.mask>0){c.mask=Math.max(0,c.mask-1);d=Math.max(1,Math.round(d*.3))}if(c.down)c.dhp-=d*2;else{c.php-=d;c.lastDmg=now}if(!c.bot){send(c,{t:'brgas',d});brMe(c)}if(c.down&&c.dhp<=0)brElim(r,c,null,'THE GAS',0);else if(!c.down&&c.php<=0)brDmg(r,null,c,1,0,'THE GAS')}}}
 // interest-managed bot positions : near every tick , far once a second
 const far=br.tick%10===0;for(const c of r.clients){if(c.bot||c.readyState!==1||!c.inGame)continue;const cp=c.pos||[ppx,ppz];const L=[];for(const b of r.clients){if(!b.bot||!b.inGame)continue;const d=Math.hypot(b.pos[0]-cp[0],b.pos[1]-cp[1]);if(d<170||far)L.push([b.id,+b.pos[0].toFixed(2),+(b.y||0).toFixed(1),+b.pos[1].toFixed(2),+b.yw.toFixed(2),b.pal?1:0,b.down?1:0,b.air?1:0,b.zl233&&b.pal?1:0,b.dv240&&b.pal?1:0])}if(L.length)send(c,{t:'bst',b:L})}}
function bcastNear(r,p,rad,o){const s=JSON.stringify(o);for(const c of r.clients){if(c.bot||c.readyState!==1)continue;if(!c.pos||Math.hypot(c.pos[0]-p[0],c.pos[1]-p[1])<rad)send(c,s)}}

// ================= MATCHMAKING (public rooms): server picks a random map , search timer , bot fill when alone =================
const MP_POOL=['SUBURB','DESERT','SNOW','SCRAPYARD','SHIPMENT','TRILANE','RELAY242','OUTPOST270','CROSSING270','HELIX272'],ZM_POOL=['STREETS','FOREST','WAREHOUSE','FARM','MINISTRY','STARFALL221','BLACKSITE272','DEADSTREET273'];const MM_MS=+process.env.DZ_MM_MS||20000;
// ---- v469 BF469 : server-driven MP bot backfill (ON by default; env DZ_BF469=0 turns it off) ----
const BF469=process.env.DZ_BF469!=='0',BF469_MS=+process.env.DZ_BF469_MS||12000,BF469_N=Math.max(2,Math.min(CAP,+process.env.DZ_BF469_N||6));
function bf469Bots(r){return r.clients.filter(c=>c.bf469)}
function bf469Ok(r){return BF469&&r.mode==='pvp'&&r.pub&&r.state.on&&gtOf(r)!=='br'&&!/^br-/.test(r.name)}
function bf469Fill(r){if(!bf469Ok(r))return 0;const R=Math.random,used=new Set(r.clients.map(c=>c.name));let n=0;
 const hum=inG(r).filter(c=>!c.bot).length;if(!hum)return 0;const near=inG(r).find(c=>!c.bot&&c.pos);
 while(inG(r).length<BF469_N&&r.clients.length<CAP){let nm=BOTN[(R()*BOTN.length)|0];if(used.has(nm)||used.has('BOT ('+nm+')'))nm=nm+((R()*90+10)|0);used.add(nm);
  const b={id:nextId++,bot:1,bf469:1,readyState:3,name:nm,look:{sk:(R()*5)|0,sh:(R()*6)|0,pa:(R()*5)|0},inGame:true,pal:true,php:100,prot:Date.now()+CD_MS+2500,pk:0,pd:0,rw:0,tm:0,losBy:{},send(){},close(){},terminate(){}};
  b.gpos=near?[near.pos[0]+(R()-.5)*8,0,near.pos[1]+(R()-.5)*8]:[(R()-.5)*10,0,(R()-.5)*10];b.pos=[b.gpos[0],b.gpos[2]];
  r.clients.push(b);pvJoin(r,b);bcast(r,{t:'ing',id:b.id,g:1,tm:b.tm|0,sb:sb(r)});gbOn(r,b);n++}
 if(process.env.DZ_MMLOG&&n)console.log('bf469 fill',r.key,n);return n}
function bf469Swap(r,ws){if(!BF469||!r.state.on)return 0;const B=bf469Bots(r);if(!B.length)return 0;let pick=B[0];
 if(r.state.sub==='tdm'){const t0=inG(r).filter(c=>c!==ws&&c.tm===0).length,t1=inG(r).filter(c=>c!==ws&&c.tm===1).length;const big=t0>=t1?0:1;pick=B.find(b=>(b.tm|0)===big)||B[0]}
 const i=r.clients.indexOf(pick);if(i>=0)r.clients.splice(i,1);pick.inGame=false;pick.gbot=0;bcast(r,{t:'leave',id:pick.id});
 if(process.env.DZ_MMLOG)console.log('bf469 swap',r.key,pick.name,'->',ws.name);return 1}

// v242: RELAY242 only when every client in the room runs build>=242 (old clients dont have the map)
// v243: squad zombie sync only when every client in the room runs build>=243
function gsOk249(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=249))}
function zsOk243(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=243))}
function zsRl243(ws){const t=Date.now();if(!ws.rl243||t-ws.rl243.t>1000)ws.rl243={t,n:0};return ++ws.rl243.n<=60}
function zsRm243(r){return !!(r&&r.xo241&&r.state&&r.state.on&&r.state.xr241&&zsOk243(r))}
function rlOk242(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=242))}
function ok270(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=270))}
function nw270(k){return k==='OUTPOST270'||k==='CROSSING270'}
function ok272(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=272))}
function nw272(k){return k==='HELIX272'||k==='BLACKSITE272'}
function ok273(r){const c=r&&r.clients;return !!(c&&c.length&&c.every(w=>w.bot||(w.bld242|0)>=273))}
function nw273(k){return k==='DEADSTREET273'}
function fixMap242(r,k){if(nw273(k)&&!ok273(r))return 'STREETS';if(nw272(k)&&!ok272(r))return k==='BLACKSITE272'?'STREETS':'TRILANE';return ((k==='RELAY242'&&!rlOk242(r))||(nw270(k)&&!ok270(r)))?'TRILANE':k}
function spdBad242(ws){const lim=ws.vt234?Math.max(40,(ws.vh234||0)+10):40;return (ws.spd242||0)>lim}
function pickMap(mode,sub,last,rm242){if(sub==='ship')return 'SHIPMENT';if(sub==='dt24')return 'DESERT';const obj=OBJGT.includes(sub);const P=(mode==='zombies'?ZM_POOL:MP_POOL).filter(k=>k!==last&&(k!=='RELAY242'||rlOk242(rm242))&&(!nw270(k)||ok270(rm242))&&(!nw272(k)||ok272(rm242))&&(!nw273(k)||ok273(rm242))&&(mode==='zombies'||k!=='SHIPMENT'||(!obj&&Math.random()<.5)));const L=P.length?P:(mode==='zombies'?ZM_POOL:MP_POOL).filter(k=>(k!=='RELAY242'||rlOk242(rm242))&&(!nw270(k)||ok270(rm242))&&(!nw272(k)||ok272(rm242))&&(!nw273(k)||ok273(rm242)));return L[Math.random()*L.length|0]}
function mmQ(r){return r.mm?r.clients.filter(c=>c.mmq):[]}
function mmInfo(r){const q=mmQ(r);const vc=mvTally(r);return {t:'mm',opts:r.mm.opts||null,vc,map:r.mm.map,sub:r.mm.sub,ship:r.mm.sub==='ship'?1:0,left:Math.max(0,r.mm.end-Date.now()),n:q.length,need:r.mode==='1v1'?2:2,cap:r.mode==='1v1'?2:CAP,names:q.map(c=>c.name).slice(0,8),pool:mmPoolN(r.mode,rGt(r)),hw218:q.length===1&&r.mode!=='zombies'&&r.mm.sub!=='br'?Math.max(0,HW218-(Date.now()-(r.mm.c0||Date.now()))):0,cap:r.mm.sub==='br'?BR_CAP:(r.mode==='1v1'?2:CAP)}}
function mvTally(r){const mm=r.mm;if(!mm||!mm.opts)return null;const q=mmQ(r);const c=mm.opts.map(()=>0);for(const w of q){const v=mm.votes[w.id];if(v!=null&&c[v]!=null)c[v]++}let b=mm.opts.indexOf(mm.map);if(b<0)b=0;for(let i=0;i<c.length;i++)if(c[i]>c[b])b=i;mm.map=mm.opts[b];return c}
function mmBcast(r){if(!r.mm)return;const o=mmInfo(r);for(const c of mmQ(r))send(c,o)}

// ===== shared matchmaking pool : one pool per mode + game type across every public room =====
function rGt(r){return r.mode==='pvp'?cleanGt(r.state.on?(r.state.gt||r.state.sub):(r.mm?r.mm.sub:'tdm')):(r.mode==='1v1'?'1v1':'zm')}
function wantGt(r,m){return r.mode==='pvp'?cleanGt(m.sub):(r.mode==='1v1'?'1v1':'zm')}
function joinable(r){if(!r.state.on||!r.pub||gtOf(r)==='br')return false;const cap=r.mode==='1v1'?2:CAP;const nb469=BF469?bf469Bots(r).length:0;if(inG(r).length-nb469>=cap||r.clients.length-nb469>=cap)return false;if(r.mode==='zombies')return true;if(r.mode==='1v1')return false;
 const el=Date.now()-r.state.t0;if(pvT(r)-el<60000)return false;try{const g=goalOf(r);if(g){const best=r.state.sub==='tdm'?Math.max(...(r.ts||[0,0])):Math.max(0,...inG(r).map(c=>c.pk|0));if(best>=g*.85||(gtOf(r)==='sd'&&best>=g-1))return false}}catch(e){}return true}
function mmPoolN(mode,gt){let n=0,live=0;for(const r of rooms.values()){if(r.mode!==mode||!r.pub)continue;for(const c of r.clients){if(c.mmq&&(!r.mm||rGt(r)===gt))n++;if(c.fill&&(c.fillGt||gt)===gt)n++}if(r.state.on&&rGt(r)===gt)live+=inG(r).length}return {n,live}}
let BRNEXT=null;function mmRoute(r,ws,m){{const x269=rt269(r,ws,m);if(x269)return x269}{const x267=rt267(r,ws,m);if(x267)return x267}if(r.mode==='pvp'&&cleanGt(m.sub)==='br'&&(m.hop|0)<3){const okR=x=>/^br-/.test(x.name)&&!x.state.on&&x.clients.filter(c=>!c.bot).length<=BR_CAP;if(process.env.DZ_MMLOG)console.log('brroute',ws.name,r.name,r.clients.length,okR(r));if(okR(r))return null;let best=null;for(const x of rooms.values())if(x.mode==='pvp'&&x!==r&&okR(x)&&(x.mm||x.clients.length)&&(!best||x.clients.length>best.clients.length))best=x;if(best)return best;const nw=Date.now();if(!BRNEXT||nw-BRNEXT.t>8000||(rooms.get('pvp:'+BRNEXT.name)&&!okR(rooms.get('pvp:'+BRNEXT.name))))BRNEXT={name:'br-'+Math.random().toString(36).slice(2,6),t:nw};return {name:BRNEXT.name}}
 if(!r.pub||(m.hop|0)>=2)return null;const gt=wantGt(r,m);const cap=r.mode==='1v1'?2:CAP;let best=null,bs=-1;
 for(const x of rooms.values()){if(x.mode!==r.mode||!x.pub||!x.clients.length)continue;const room=x===r?0:1;if(x!==r&&x.clients.length>=cap)continue;let s=-1;
  if(x.state.on){if(rGt(x)===gt&&joinable(x))s=300+inG(x).length}
  else if(x.mm&&rGt(x)===gt&&mmQ(x).filter(c=>c!==ws).length)s=200+mmQ(x).length;
  else if(x.clients.some(c=>c!==ws&&c.fill&&(c.fillGt||gt)===gt))s=150;
  if(s<0)continue;s-=room*.5;if(s>bs){bs=s;best=x}}
 if(best&&best!==r)return best;
 // this room is busy with something else : start a fresh public lobby for this game type
 if(!best&&((r.state.on&&!(rGt(r)===gt&&joinable(r)))||(r.mm&&rGt(r)!==gt&&mmQ(r).some(c=>c!==ws)))){return {name:'pub-'+Math.random().toString(36).slice(2,6),fresh:1}}
 return null}
function onMmq(r,ws,m){if(m.cls)ws.cls=clean(m.cls,16);ws.hop218=m.hop|0;if(m.sk218&&typeof m.sk218==='object'){const n_=(v,a)=>Math.max(0,Math.min(a,+v||0));ws.sk218=n_(m.sk218.sr,5000)*.4+n_(m.sk218.lv,500)*6+n_(m.sk218.kd,5)*200}if(/^br-/.test(r.name)&&r.state.on&&!ws.inGame){const nw=Date.now();if(!BRNEXT||nw-BRNEXT.t>8000||BRNEXT.name===r.name)BRNEXT={name:'br-'+Math.random().toString(36).slice(2,6),t:nw};send(ws,{t:'mmgo',room:BRNEXT.name,hop:1});return}{let anc=false;try{anc=PT437&&ptAnc437(r,ws)}catch(e){}const to=anc?null:mmRoute(r,ws,m);if(to){send(ws,{t:'mmgo',room:to.name,hop:(m.hop|0)+1});return}}try{ptQueue(r,ws,m)}catch(e){}if(process.env.DZ_MMLOG)console.log('mmq',r.key,ws.id,r.mm&&r.mm.map,r.state.on);if(!r.pub)return send(ws,{t:'mmno'});if(r.state.on){ws.mmq=0;try{bf469Swap(r,ws)}catch(e){}ws.inGame=true;if(isPvp(r))pvJoin(r,ws);send(ws,{t:'state',cdl:Math.max(0,(r.state.cd||0)-Date.now()),state:r.state,host:r.host&&r.host.id,go:1,pv:isPvp(r)?pvState(r):null,tm:ws.tm|0,sb:sb(r)});bcast(r,{t:'ing',id:ws.id,g:1,tm:ws.tm|0,sb:sb(r)},ws);if(gtOf(r)!=='br')bcast(r,{t:'mjoin',name:ws.name},ws);if(r.mode==='1v1'&&!r.round&&inG(r).length>=2)startRound(r);return}
 const sub=r.mode==='pvp'?cleanGt(m.sub):(m.sub==='tdm'?'tdm':'ffa');
 if(!r.mm)r.mm={map:sub==='br'?'EMBER':pickMap(r.mode,sub,clean(m.last,12)||r.lastMap,r),sub,c0:Date.now(),end:Date.now()+(BF469&&r.mode!=='1v1'?BF469_MS:(sub==='br'?BR_SOLO_MS:r.mode==='zombies'?Math.round(MM_MS/2):MM_MS))};
 if(r.mm&&!r.mm.opts&&sub!=='br'&&sub!=='ship'&&sub!=='dt24'){const ls=clean(m.last,12)||r.lastMap;const op=[r.mm.map];for(let k=0;k<12&&op.length<3;k++){const x=pickMap(r.mode,sub,ls,r);if(!op.includes(x))op.push(x)}if(op.length>1){r.mm.opts=op;r.mm.votes={}}}
 if(/^rk269-/.test(r.name)&&r.mm&&!r.mm.rk269){r.mm.rk269=1;r.mm.end=Math.max(r.mm.end,r.mm.c0+32000)}
 ws.mmq=1;ws.fill=0;ws.fillPend=0;
 // someone is playing alone against bots in this lobby : pull them into the real match
 const fills=r.clients.filter(c=>c.fill&&c!==ws);if(fills.length){r.mm.end=Math.min(r.mm.end,Date.now()+6000);for(const c of fills){c.fillPend=Date.now();send(c,{t:'mmreal',map:r.mm.map})}}
 const q=mmQ(r);if(r.mm.sub==='br'){{const pt=ws.ptid&&PARTY.get(ws.ptid);if(pt&&pt.lead===ws.pid&&pt.m.some(p=>{const w=presGet203(p);return w&&w!==ws&&w.room!==r}))r.mm.end=Math.max(r.mm.end,Date.now()+9000)}if(q.length>=2&&!r.mm.two){r.mm.two=1;r.mm.end=Math.max(r.mm.end,Math.min(r.mm.c0+(BF469?BF469_MS:30000),Date.now()+(BF469?Math.min(BR_MS,BF469_MS):BR_MS)))}if(q.length>=BR_CAP)r.mm.end=Math.min(r.mm.end,Date.now()+3000);mmBcast(r);return}if(q.length>=(r.mode==='1v1'?2:CAP))r.mm.end=Math.min(r.mm.end,Date.now()+3000);else if(q.length>=4&&r.mode==='pvp')r.mm.end=Math.min(r.mm.end,Date.now()+8000);
 mmBcast(r)}
function mmStart(r){if(process.env.DZ_MMLOG)console.log('mmStart',r.key,r.mm.map,mmQ(r).map(c=>c.id));const q=mmQ(r),mm=r.mm;r.mm=null;const gt=r.mode==='pvp'?cleanGt(mm.sub):(mm.sub==='tdm'?'tdm':'ffa');const sub=(GT[gt]||GT.ffa).tm?'tdm':'ffa';
 r.state={on:true,map:fixMap242(r,mm.map),seed:(Math.random()*2**31)|0,wave:0,mode:r.mode,sub,gt,t0:Date.now()+CD_MS,cd:Date.now()+CD_MS,mm:1};r.lastMap=mm.map;
 for(const c of r.clients){c.inGame=false;c.fill=0}r.host=q[0];if(isPvp(r))pvStart(r);for(const c of q){if(c.pid)RQW269.delete(c.pid);c.mmq=0;c.inGame=true;if(isPvp(r))pvJoin(r,c)}try{if(isPvp(r)&&r.state.sub==='tdm'&&gt!=='br')bal218(r)}catch(e){}
 bcast(r,{t:'host',id:r.host.id,state:r.state});for(const c of q)send(c,{t:'state',cdl:CD_MS,state:r.state,host:r.host.id,go:1,pv:isPvp(r)?pvState(r):null,tm:c.tm|0,sb:sb(r)});
 for(const c of r.clients)if(!q.includes(c))send(c,{t:'newgame',id:r.host.id,state:r.state,cdl:CD_MS});if(gt==='br')brStart(r,q);
 if(r.mode==='1v1'&&inG(r).length>=2)startRound(r)}
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(!r.mm)continue;const q=mmQ(r);if(!q.length){r.mm=null;continue}
 try{if(q.length===1&&r.mode!=='zombies'&&r.mm.sub!=='br'&&now<r.mm.end&&now-(r.mm.c0||now)>HW218&&!q[0].ptid&&mmPoolN(r.mode,rGt(r)).n<=1&&!r.clients.some(c=>c!==q[0]&&!c.bot&&c.readyState===1))r.mm.end=now}catch(e){}
 if(now<r.mm.end){if(!r.mmT||now-r.mmT>1000){r.mmT=now;mmBcast(r)}continue}
 if(PT437&&!r.mm.pw437&&r.mm.sub!=='br'&&r.mode!=='1v1'){let t437=0;try{t437=ptWait437(r,now)}catch(e){}if(t437){r.mm.pw437=1;r.mm.end=Math.min(t437,now+6000);continue}}
 if(q.length<2&&r.clients.some(c=>c.fillPend&&now-c.fillPend<10000&&!c.mmq)){r.mm.end=now+500;continue}
 if(q.length===1&&r.mm.sub!=='br'&&!q[0].ptid){const x218=(q[0].hop218|0)<2?merge218(r):null;if(x218){const c=q[0];c.mmq=0;send(c,{t:'mmgo',room:x218.name,hop:(c.hop218|0)+1});if(x218.mm.end<now+2500)x218.mm.end=now+2500;r.mm=null;continue}if(!r.mm.ex218&&[...rooms.values()].some(x=>x!==r&&x.mm&&merge218(x)===r)){r.mm.ex218=1;r.mm.end=now+3000;continue}}
 if(r.mode==='zombies'||q.length>=2||r.mm.sub==='br'||(BF469&&r.mode==='pvp'&&r.pub)){mmStart(r);try{bf469Fill(r)}catch(e){console.warn('bf469',e&&e.message)}}
 else{const c=q[0];if(process.env.DZ_MMLOG)console.log('mmbots',r.key,c.id,r.mm.map);c.mmq=0;c.fill=1;send(c,{t:'mmbots',map:fixMap242(r,r.mm.map),sub:r.mm.sub});r.lastMap=r.mm.map;r.mm=null}}},250);
const HW218=6000;
function merge218(r){if(!r.mm||!r.pub)return null;const g=rGt(r),q0=mmQ(r).length,cap=r.mode==='1v1'?2:CAP;let best=null,bn=0;for(const x of rooms.values()){if(x===r||!x.mm||!x.pub||x.mode!==r.mode||x.state.on||x.mm.sub==='br'||rGt(x)!==g)continue;const n=mmQ(x).length;if(!n||n+q0>cap)continue;if(n<q0||(n===q0&&x.key>r.key))continue;if(!best||n>bn){best=x;bn=n}}return best}
function bal218(r){const g=inG(r).filter(c=>!c.bot);if(g.length<2)return;const P=new Map();for(const c of g){const k=c.ptid?'p'+c.ptid:'s'+c.id;if(!P.has(k))P.set(k,[]);P.get(k).push(c)}const sk=c=>c.sk218||0;const U=[...P.values()].map(m=>({m,s:m.reduce((a,c)=>a+sk(c),0)})).sort((a,b)=>b.m.length-a.m.length||b.s-a.s);const half=Math.ceil(g.length/2),T=[{n:0,s:0},{n:0,s:0}];for(const u of U){const k=u.m.length;let t=T[0].s<=T[1].s?0:1;if(T[t].n+k>half&&T[t^1].n+k<=half)t^=1;else if(T[t].n+k>half&&T[t^1].n<T[t].n)t^=1;for(const c of u.m)c.tm=t;T[t].n+=k;T[t].s+=u.s}for(const c of inG(r).filter(c=>c.bot)){const t=T[0].n<=T[1].n?0:1;c.tm=t;T[t].n++}}
function mvpPick218(r,s){if(r.mode!=='pvp'||gtOf(r)==='br'||!s||s.length<2)return null;const L=[...s].sort((a,b)=>(b.sc|0)-(a.sc|0)||(b.k|0)-(a.k|0)||(b.dm|0)-(a.dm|0)||(a.d|0)-(b.d|0));const t=L[0];if(!t||!((t.sc|0)>0||(t.k|0)>0))return null;return {id:t.id,name:t.name,k:t.k|0,d:t.d|0,dm:t.dm|0,as:t.as|0,sc:t.sc|0,tm:t.tm|0,bot:t.bot|0}}
const LBF218=path.join(DIR,'lb218.json');let LB218={u:{}};try{LB218=JSON.parse(fs.readFileSync(LBF218,'utf8'))||{u:{}};LB218.u=LB218.u||{}}catch(e){}
let lbT218=null,lbC218=null;
function lbSave218(){lbC218=null;rkC274=null;if(lbT218)return;lbT218=setTimeout(()=>{lbT218=null;try{const ks=Object.keys(LB218.u);if(ks.length>4000)for(const k of ks)if((LB218.u[k].m|0)<=1&&!(LB218.u[k].zr>0))delete LB218.u[k];fs.writeFile(LBF218+'.tmp',JSON.stringify(LB218),e=>{if(!e)fs.rename(LBF218+'.tmp',LBF218,()=>{})})}catch(e){}},5000)}
function lbU218(c){if(!c||c.bot||c.gbot||!c.pid)return null;const fc=frCode(c.pid);const u=LB218.u[fc]||(LB218.u[fc]={n:'',sr:1000,r1:0,k:0,w:0,zr:0,m:0});u.n=String(c.name||'').slice(0,14);return u}
function lbre230(ws,o){if(!ws||!ws.pid||ws.lbr230||!o||typeof o!=='object')return;ws.lbr230=1;const n=(x,mx)=>Math.max(0,Math.min(mx,Math.floor(+x||0)));const k=n(o.k,100000),w=n(o.w,10000),zr=n(o.zr,200),sr=n(o.sr,5000);if(!(k||w||zr||sr))return;const u=lbU218(ws);if(!u)return;let ch=0;if(k>(u.k|0)){u.k=k;ch=1}if(w>(u.w|0)){u.w=w;ch=1}if(zr>(u.zr|0)){u.zr=zr;ch=1}if(sr>0&&!(u.r1>0)){u.sr=sr;u.r1=1;ch=1}const mm=Math.max(u.m|0,u.w|0,u.r1|0,Math.ceil((u.k|0)/500));if(mm>(u.m|0)){u.m=mm;ch=1}if(ch)lbSave218()}
// v437 C1437: friendly pals 1v1 rooms (c1v1-) never touch SR or lb stats . kill switch env DZ_C1437=0
const C1437=process.env.DZ_C1437!=='0',PT437=process.env.DZ_PT437!=='0';
function lbRec218(r,win){if(!r.state.on||r.mode==='zombies')return;if(C1437&&/^c1v1-/.test(r.name||''))return;let ch=0;for(const c of inG(r)){const u=lbU218(c);if(!u)continue;const won=win!=null&&win!=='draw'&&(win===c.id||win==='team'+(c.tm|0));u.m++;u.k+=Math.max(0,Math.min(500,c.pk|0));if(won)u.w++;if(r.mode==='1v1'&&win!=null&&win!=='draw'){u.r1++;u.sr=Math.max(0,Math.min(9999,u.sr+(won?25:-20)))}try{rkRec269(r,c,u,won,win)}catch(e){}ch=1}if(ch)lbSave218()}
function lbZm218(r,w){w=Math.max(0,Math.min(999,w|0));if(!w||r.mode!=='zombies')return;let ch=0;for(const c of inG(r)){const u=lbU218(c);if(!u)continue;u.m++;if(w>u.zr){u.zr=w;ch=1}}if(ch)lbSave218()}
function lbGet218(){if(lbC218)return lbC218;const A=Object.entries(LB218.u);const top=(f,ok)=>A.filter(([k,u])=>ok(u)).sort((a,b)=>f(b[1])-f(a[1])).slice(0,25).map(([k,u])=>[u.n||'PLAYER',k,f(u)]);lbC218={sr:top(u=>u.sr|0,u=>u.r1>0),k:top(u=>u.k|0,u=>u.k>0),w:top(u=>u.w|0,u=>u.w>0),zr:top(u=>u.zr|0,u=>u.zr>0),n:A.length};return lbC218}
setInterval(()=>{try{for(const [k,r] of rooms){if(r.clients.length||r.mm)continue;try{if(r.br)brStop(r);gbStop(r);xoStop241(r,1)}catch(e){}rooms.delete(k)}}catch(e){}},60000);
const wss=new WebSocketServer({server:srv,maxPayload:64*1024});
function clean(s,n){return String(s||'').replace(/[^\w \-.!?']/g,'').trim().slice(0,n)}
function roomName(s){s=String(s||'').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,16);return s||'main'}
function isPubName(n){return /^rk269-/.test(n)||/^ft267-/.test(n)||n==='main'||/^main-\d+$/.test(n)||/^pub-/.test(n)||/^br-/.test(n)}
function capOf(mode,name){return mode=='1v1'?2:(/^br-/.test(name||'')?BR_CAP:CAP)}
function findHeld(mode,tok){if(typeof tok!=='string'||!/^[a-f0-9]{24}$/.test(tok))return null;for(const r of rooms.values()){if(r.mode!==mode)continue;if(r.clients.some(c=>c.stok===tok&&(c.dc||c.gbot&&!c.dcGone)))return r}return null}
function getRoom(base,mode){let name=base,i=2;while(true){const cap=capOf(mode,name);const key=mode+':'+name;let r=rooms.get(key);if(!r){r={key,name,mode,clients:[],host:null,pub:isPubName(name),state:{on:false,map:mode==='zombies'?'STREETS':'SUBURB',seed:0,wave:0,mode}};rooms.set(key,r)}if(r.clients.length<cap)return r;name=base+'-'+(i++)}}
function quickRoom(mode){let best=null;for(const r of rooms.values()){if(r.mode!==mode||!r.pub||r.clients.length>=capOf(mode,r.name)||!r.clients.length||/^br-/.test(r.name)||/^ft267-/.test(r.name)||/^rk269-/.test(r.name))continue;if(!best||r.clients.length>best.clients.length)best=r}if(best)return best;return getRoom('pub-'+Math.random().toString(36).slice(2,6),mode)}
function roomInfo(r){return {t:'rinfo',room:r.name,pub:r.pub?1:0,host:r.host&&r.host.id,bots221:r.bots221|0,bd221:r.bd221||'NORMAL'}}
function send(c,o){if(c.readyState===1)try{c.send(typeof o=='string'?o:JSON.stringify(o))}catch(e){}}
function bcast(r,o,except){const s=JSON.stringify(o);for(const c of r.clients)if(c!==except)send(c,s)}
function pinfo(c){return{id:c.id,name:c.name,look:c.look,g:c.inGame?1:0,gb:c.gbot?1:0,gh:c.dc&&!c.gbot?1:0,bt:c.bot?1:0}}
function pickHost(r){const old=r.host;let h=r.host&&r.clients.includes(r.host)?r.host:null;
 if(r.state.on){if(!h||!h.inGame||h.bot||h.dc)h=r.clients.find(c=>c.inGame&&!c.bot&&!c.dc)||r.clients.find(c=>c.inGame&&c.dc&&!c.gbot)||null;if(!h){r.state.on=false;r.state.wave=0;bcast(r,{t:'end',why:'empty'})}}
 if(!h)h=r.clients.find(c=>!c.bot&&!c.dc)||r.clients.find(c=>!c.bot)||null;r.host=h;if(h!==old&&h)bcast(r,{t:'host',id:h.id,state:r.state})}
wss.on('connection',(ws,req)=>{let u;try{u=new URL(req.url,'http://x')}catch(e){u=new URL('http://x/')}
 const mode=['zombies','pvp','1v1'].includes(u.searchParams.get('mode'))?u.searchParams.get('mode'):'zombies';const r=findHeld(mode,u.searchParams.get('stok'))||(u.searchParams.get('qm')==='1'?quickRoom(mode):getRoom(roomName(u.searchParams.get('room')),mode));ws.id=nextId++;ws.stok=mkTok();ws.name='Player'+ws.id;ws.look={};ws.inGame=false;ws.alive=true;ws.room=r;r.clients.push(ws);
 if(!r.host)r.host=ws;
 ws.on('message',(buf,isBin)=>{if(isBin)return;let m;try{m=JSON.parse(buf.toString())}catch(e){return}if(!m||typeof m.t!='string')return;const isH=r.host===ws;
  try{switch(m.t){
   case 'rk269q':if(ws.rk269)rkSnd269(ws);break;
case 'ft267q':if(ws.ft267)send(ws,ft267m());break;
   case 'hello':{if(m.rk269){ws.rk269=1;setTimeout(()=>{try{rkSnd269(ws)}catch(e){}},300)}if(m.ft267){ws.ft267=1;try{send(ws,ft267m())}catch(e){}}ws.bld242=parseInt(m.build,10)||0;if(String(m.build||'')!==BUILD){ws.oldBuild=1;setTimeout(()=>{try{send(ws,{t:'upd',v:BUILD});if(!m.build)send(ws,{t:'fr_msg',m:'🆕 UPDATE AVAILABLE · refresh the page (or close + reopen DEAD ZONE) to get the new update'})}catch(e){}},400)}let rs_=false;try{if(m.stok)rs_=tryResume(r,ws,m.stok)}catch(e){console.warn('resume',e&&e.message)}if(rs_)try{vdl250(r,ws)}catch(e){}if(!rs_)ws.name=clean(m.name,14)||ws.name}if(typeof m.pid=='string'&&/^[a-z0-9]{12,24}$/.test(m.pid)){ws.pid=m.pid;const old=PRES.get(m.pid);const wo301=!!(old&&old!==ws&&old.readyState===1);PRES.set(m.pid,ws);const u=frU(ws.pid,ws.name);for(const pt of PARTY.values())if(pt.m.includes(ws.pid))ws.ptid=pt.id;if(old&&old!==ws&&old.ptid)ws.ptid=old.ptid;try{frSync(ws,m.fl)}catch(e){}try{lbre230(ws,m.lb230)}catch(e){}setTimeout(()=>{frList(ws);for(const f of u.f)frPush(f);try{frPend(ws)}catch(e){}try{pushFr301(ws,wo301)}catch(e){}},50)}ws.look=m.look&&typeof m.look=='object'?m.look:{};send(ws,Object.assign({t:'welcome',id:ws.id,room:r.name,mode:r.mode,stok:ws.stok,pub:r.pub?1:0,bots221:r.bots221|0,bd221:r.bd221||'NORMAL',host:r.host&&r.host.id,state:r.state,players:r.clients.filter(c=>c!==ws).map(pinfo)},ws.resumeInfo||{},ws.resumeInfo&&isPvp(r)?{pv:pvState(r),sb:sb(r)}:{}));if(ws.resumeInfo){ws.resumeInfo=null}else bcast(r,{t:'join',p:pinfo(ws)},ws);break;
   case 'look':ws.name=clean(m.name,14)||ws.name;ws.look=m.look&&typeof m.look=='object'?m.look:{};bcast(r,{t:'look',p:pinfo(ws)},ws);break;
   case 'ping':send(ws,{t:'pong',c:m.c});break;
   case 'mmq':onMmq(r,ws,m);break;
   case 'mvote':{if(r.mm&&r.mm.opts&&ws.mmq){const i=m.i|0;if(i>=0&&i<r.mm.opts.length&&Date.now()<r.mm.end-1200){r.mm.votes[ws.id]=i;mmBcast(r)}}}break;
   case 'sdh':ws.hold=m.v?Date.now():0;break;
   case 'eqt':onEqt(r,ws,m);break;
   case 'eqx':onEqx(r,ws,m);break;
   case 'obq':{const om=obMsg(r);if(om)send(ws,om)}break;
   case 'mmx':ws.mmq=0;if(r.mm)mmBcast(r);{const pt=ws.ptid&&PARTY.get(ws.ptid);if(pt&&pt.lead===ws.pid)for(const p of pt.m){if(p===ws.pid)continue;const w=presGet203(p);if(w&&w.mmq&&!w.inGame)send(w,{t:'pt_cancel',lead:ws.name})}}break;
   case 'fill':ws.fill=m.v?1:0;ws.fillGt=m.v&&r.mode==='pvp'&&m.sub?cleanGt(m.sub):(r.mode==='1v1'?'1v1':null);if(!m.v)ws.fillGt=null;break;
   case 'pub':if(r.host===ws&&!r.state.on){r.pub=!!m.v;bcast(r,roomInfo(r))}break;
   case 'pbots221':if(r.host===ws&&!r.state.on&&!r.pub){r.bots221=Math.max(0,Math.min(11,m.n|0));r.bd221=['EASY','NORMAL','HARD','VETERAN'].includes(m.d)?m.d:'NORMAL';bcast(r,roomInfo(r))}break;
   case 'start':if(/^br-/.test(r.name)){onMmq(r,ws,{sub:'br',hop:0});break}if(r.state.on){if(r.xo241&&!r.xo241.res&&!ws.inGame&&inG(r).filter(c=>!c.bot).length>=4){send(ws,{t:'xs241',full:1});break}try{if(!ws.inGame)bf469Swap(r,ws)}catch(e){}ws.inGame=true;if(isPvp(r))pvJoin(r,ws);send(ws,{t:'state',cdl:Math.max(0,(r.state.cd||0)-Date.now()),state:r.state,host:r.host&&r.host.id,go:1,pv:isPvp(r)?pvState(r):null,tm:ws.tm|0,sb:sb(r)});bcast(r,{t:'ing',id:ws.id,g:1,tm:ws.tm|0,sb:sb(r)},ws);if(r.mode==='1v1'&&!r.round&&inG(r).length>=2)startRound(r);if(r.xo241&&r.xo241.i)send(ws,xoSt241(r));break}
    r.state={on:true,map:(m.map==='RANDOM'||!m.map)?pickMap(r.mode,m.sub==='tdm'?'tdm':'ffa',r.lastMap,r):fixMap242(r,clean(m.map,12)),seed:(Math.random()*2**31)|0,wave:0,mode:r.mode,sub:(GT[cleanGt(m.sub)]||GT.ffa).tm?'tdm':'ffa',gt:cleanGt(m.sub),t0:Date.now()+CD_MS,cd:Date.now()+CD_MS};if(r.mode!=='pvp'){r.state.gt=r.state.sub=m.sub=='tdm'?'tdm':'ffa'}if(r.mode==='pvp'&&r.state.gt==='dt24')r.state.map='DESERT';if(r.mode==='pvp'&&r.state.gt==='ship')r.state.map='SHIPMENT';if(r.mode==='pvp'&&OBJGT.includes(r.state.gt)&&r.state.map==='SHIPMENT')r.state.map=pickMap('pvp','dom','SHIPMENT',r);if(m.xr241&&r.mode==='zombies'){xoSrv241(r);r.state.map='IRON207';r.state.xr241=r.xo241.pl}else xoStop241(r,1);r.lastMap=r.state.map;r.mm=null;for(const c of r.clients){c.inGame=false;c.mmq=0}ws.inGame=true;r.host=ws;if(isPvp(r)){pvStart(r);pvJoin(r,ws)}bcast(r,{t:'host',id:ws.id,state:r.state});bcast(r,{t:'newgame',id:ws.id,state:r.state,cdl:CD_MS},ws);send(ws,{t:'state',cdl:CD_MS,state:r.state,host:ws.id,go:1,pv:isPvp(r)?pvState(r):null,tm:ws.tm|0,sb:sb(r)});if(r.mode==='1v1')bcast(r,{t:'wait'});break;
   case 'out':ws.inGame=false;bcast(r,{t:'ing',id:ws.id,g:0},ws);pvLeft(r);pickHost(r);break;
   case 'wave':if(isH&&r.state.on){r.state.wave=m.w|0;bcast(r,m,ws)}break;
   case 'zdiff':if(isH){r.zd=m.zd|0;bcast(r,{t:'zdiff',zd:r.zd},ws)}break;
   case 'end':if(isH&&r.state.on){xoStop241(r,1);try{lbZm218(r,Math.max(r.state.wave|0,m.w|0))}catch(e){}r.state.on=false;r.state.wave=0;for(const c of r.clients)c.inGame=false;bcast(r,{t:'end',why:'dead',w:m.w},ws)}break;
   case 'zs':case 'kill':if(isH){m.f=ws.id;bcast(r,m,ws)}break;
   case 'zm221':if(r.state.on&&r.mode==='zombies'&&ws.inGame){const o={t:'zm221',a:clean(m.a,3),i:Math.max(0,Math.min(9,m.i|0))};if(Array.isArray(m.dr))o.dr=m.dr.slice(0,3).map(v=>v?1:0);if(m.pw)o.pw=1;bcast(r,o,ws)}break;
   case 'lo':{if(gtOf(r)==='br'&&r.state.on&&ws.inGame){if(Array.isArray(m.pk))ws.perks=new Set(m.pk.filter(k=>PKALL.includes(k)).slice(0,3));break}if(m.pend&&isPvp(r)&&r.state.on&&ws.inGame){const bad=loValid(m);if(bad){send(ws,{t:'loack',bad});break}if(gtOf(r)==='gun'){send(ws,{t:'loack',bad:'gun game picks the guns'});break}if(ws.pal&&Date.now()-(ws.spawnT||0)<5500&&!ws.shotSince){applyLo(r,ws,m);ws.loPend=null;send(ws,{t:'loack',now:1})}else{ws.loPend=m;send(ws,{t:'loack',now:0})}break}applyLo(r,ws,m)}break;
   case 'phit':onPhit(r,ws,m);break;case 'vc248':try{vc248(r,ws,m)}catch(e){console.warn('vc248',e&&e.message)}break;case 'vx248':try{vx248(r,ws,m)}catch(e){}break;case 'vd250':try{vd250(r,ws,m)}catch(e){console.warn('vd250',e&&e.message)}break;case 'vhit234':try{vhit234(r,ws,m)}catch(e){console.warn('vhit234',e&&e.message)}break;case 'thr':case 'thx':case 'mel':case 'melsw':case 'melo':case 'fux':case 'eqr':try{eqMsg(r,ws,m)}catch(e){console.warn('eq',e&&e.message)}break;case 'unprot':ws.prot=0;break;case 'mping':{const now=Date.now();if(now-(ws.pingT||0)<500||!ws.inGame)break;ws.pingT=now;const k=['e','l','p','o','d'].includes(m.k)?m.k:'p';const P={t:'mping',f:ws.id,by:ws.name,k,x:+m.x||0,y:+m.y||0,z:+m.z||0};if(m.rm===1)P.rm=1;const P0=P.rm?null:(k==='o'||k==='d')?{...P,k:'p'}:P;const gb=gtOf(r)==='br';const tdm=r.mode==='pvp'&&r.state&&r.state.sub==='tdm';for(const c of r.clients){if(c===ws||c.bot||!c.inGame)continue;const mate=r.mode==='zombies'||((gb||tdm)?c.tm===ws.tm:(!!ws.ptid&&c.ptid===ws.ptid));if(mate){const Q=(c.bld242|0)>=415?P:P0;if(Q)send(c,Q)}}break}case 'brsz':ws.brsz=Math.max(1,Math.min(3,m.n|0));break;case 'brrs205':ws.rs205=m.v?1:0;break;
   case 'brx':if(process.env.DZ_BR_TEST&&r.br){if(m.k==='killbots')for(const b of r.clients)if(b.bot&&b.pal)brElim(r,b,ws,'TEST',0);if(m.k==='give'){ws.carry=3;ws.frag=2;ws.smoke=2;brMe(ws)}if(m.k==='hurt'){brDmg(r,null,ws,+m.d||50,0,'TEST')}}break;
   case 'brdrown208':if(r.br&&ws.inGame&&ws.pal&&!ws.air&&!ws.gulg&&ws.pos){const now=Date.now();if(now-(ws.dr208||0)>=850){ws.dr208=now;const d=10;if(ws.down)ws.dhp-=d*2;else{ws.php-=d;ws.lastDmg=now}send(ws,{t:'brgas',d});brMe(ws);if(ws.down&&ws.dhp<=0)brElim(r,ws,null,'DROWNED',0);else if(!ws.down&&ws.php<=0)brDmg(r,null,ws,1,0,'DROWNED')}}break;
   case 'bln211':if(r.br&&ws.inGame){const n211=Date.now();if(n211-(ws.bl211||0)>15000){ws.bl211=n211;bcast(r,{t:'bln211',id:ws.id,x:+m.x||0,z:+m.z||0})}}break;
   case 'brc268a':case 'brld228':case 'brpk':case 'brplt':case 'brthr':case 'brcly232':case 'brfrag':case 'brsmk':case 'brrev':case 'brland':if(r.br)brMsg(r,ws,m);break;
   case 'spick':if(Array.isArray(m.s)){const s=[...new Set(m.s.map(String))].filter(k=>STK[k]).slice(0,3);if(s.length)ws.spick=s;stkSend(ws)}break;
   case 'sact':onSact(r,ws,m);break;case 'epos':onEpos(r,ws,m);break;case 'eatk':onEatk(r,ws,m);break;case 'eboom':onEboom(r,ws,m);break;case 'ehit':onEhit(r,ws,m);break;case 'tst_gr':if(process.env.DZ_TEST_HOOK&&ws.inGame){grant(ws,String(m.k||''));stkSend(ws)}break;case 'tst_ks':if(process.env.DZ_TEST_HOOK&&ws.inGame&&r.state.on){r.noTG=1;const n=Math.max(1,Math.min(49,m.n|0));ws.pk=n;ws.ks=n;if(ws.ks>=NUKE_KS&&!ws.nukeGot){ws.nukeGot=1;grant(ws,'nuke');stkSend(ws)}obEndCheck(r,ws);send(ws,{t:'tst_ks',on:r.state.on?1:0,goal:goalOf(r),pk:ws.pk});r.noTG=0}break;case 'ncall':if(ws.inGame)for(const c of r.clients)if(c!==ws)send(c,{t:'ncall',id:ws.id,on:m.on?1:0,k:typeof m.k==='string'?m.k.slice(0,8):undefined,d:m.d?1:0});break;
   case 'fr_get':case 'fr_req':case 'ch203':case 'fr_ans':case 'fr_rm':case 'fr_block':case 'fr_unblock':case 'pt_inv':case 'pt_leave':case 'qm':onSocial(r,ws,m);break;
   case 'vc_on':case 'vc_sig':vcMsg(ws,m);break;
   case 'pc300':pcMsg300(ws,m);break;
   case 'push301':if((ws.bld242|0)>=301)push301(ws,m);break;
   case 'hhit':onHhit(r,ws,m);break;
   case 'dhit':onDhit(r,ws,m);break;
   case 'copen':onCopen(r,ws,m);break;
   case 'resp':onResp(r,ws);break;
   case 'hit':case 'nuke':if(!isH&&r.host){m.f=ws.id;send(r.host,m)}break;
   case 'dmg':if(isH){const c=r.clients.find(c=>c.id===m.to);if(c)send(c,m)}break;
   case 'terh':try{if((m.m==='EMBER'||m.m==='IRON207')&&(m.n|0)>8&&(m.n|0)<=260&&typeof m.q==='string'&&m.q.length<90000){const b=Buffer.from(m.q,'base64');if(b.length===(m.n|0)*(m.n|0))r.terh={m:m.m,n:m.n|0,cs:+m.cs||4,A:+m.A||260,h:b,t:Date.now()}}}catch(e){}break;
   case 'los':if(Array.isArray(m.v)){const n_=Date.now();for(const id of m.v.slice(0,16)){const b=r.clients.find(c=>c.id===(id|0)&&c.gbot);if(b)b.losBy[ws.id]=n_}}break;
   case 'st':ws.cr221=m.cr221?1:0;ws.pn221=m.pn221?1:0;ws.vh234=Math.max(0,Math.min(60,+m.vh231||0));ws.vt234=m.vt233?1:0;if(m.vt233)ws.vp234=[+m.vx233||0,+m.vz233||0];ws.vT234=Date.now();if(typeof m.x=='number'){{const t_=Date.now();if(ws.pos&&ws.pT242){const d_=(t_-ws.pT242)/1000;if(d_>=.05)ws.spd242=Math.hypot(m.x-ws.pos[0],m.z-ws.pos[1])/d_}ws.pT242=t_}ws.pos=[m.x,m.z];ws.yw=+m.yw||0;ws.py=+m.y||0;ws.lw=m.w|0;if(isPvp(r))gbRec(r,ws,m)}ws.al241=m.al===0?0:1;ws.hp241=m.hp|0;m.f=ws.id;if(isPvp(r)){m.pf=(hasPk(ws,'ghost')?1:0)|(hasPk(ws,'coldblooded')?2:0)|(hasPk(ws,'ninja')?4:0);m.al=ws.pal?1:0;m.pr=(ws.prot||0)>Date.now()?1:0;m.tm=ws.tm|0}bcast(r,m,ws);break;
   case 'xo241':{const X=r.xo241;if(!X||X.res||!r.state.on||!ws.inGame||ws.al241===0||X.bo[ws.id])break;const n_=Date.now();if(n_-(ws.xoT241||0)<250)break;ws.xoT241=n_;const near=(i,pad)=>{const p=BRL207.POI[i];return !!(p&&ws.pos&&Math.hypot(ws.pos[0]-p.x,ws.pos[1]-p.z)<p.r+pad)};if(m.k==='cr'){const j=m.j|0;if(spdBad242(ws))break;if(j<0||j>2||(X.cm&(1<<j))||!near(X.c[j],35))break;X.cm|=1<<j;X.cr=Math.min(3,X.cr+1)}else if(m.k==='ld'){if(X.ld||!near(X.l,120))break;X.ld=1}else break;if(X.ph==='loot'&&X.cr>=3&&X.ld)X.ph='exfil';bcast(r,xoSt241(r));break}
   case 'xr241':{const X=r.xo241;if(!X||X.res||!ws.inGame||ws.al241===0||X.bo[ws.id])break;const id=m.id|0,tg=r.clients.find(c=>c.id===id);if(!tg||!tg.inGame||X.dn[id]==null||X.bo[id]||!tg.pos||!ws.pos||Math.hypot(tg.pos[0]-ws.pos[0],tg.pos[1]-ws.pos[1])>4)break;delete X.dn[id];tg.al241=1;bcast(r,{t:'xv241',id,by:ws.id});break}
   case 'xz243':case 'xk243':if(isH&&ws.inGame&&buf.length<8000&&zsRm243(r)&&zsRl243(ws)){m.f=ws.id;bcast(r,m,ws)}break;
   case 'xh243':case 'xn243':case 'xq243':if(!isH&&r.host&&ws.inGame&&buf.length<300&&zsRm243(r)&&zsRl243(ws)){m.f=ws.id;send(r.host,m)}break;
   case 'gd373':case 'gdt373':{const n_=Date.now();if(ws.inGame&&buf.length<700&&typeof m.n==='string'&&m.n.length<60&&(ws.gdT373||(ws.gdT373={}))&&n_-(ws.gdT373[m.t]||0)>80){ws.gdT373[m.t]=n_;m.f=ws.id;bcast(r,m,ws)}break}
   case 'sh':case 'pk':m.f=ws.id;bcast(r,m,ws);break;
   case 'dr403':{/* v404 door sync : validate , light rate limit , keep the room map in r.state.doors403 (new game = new r.state = fresh map) , relay */if(!r.state.on||!ws.inGame)break;const i=m.i;if(!Number.isInteger(i)||i<0||i>255||typeof m.o!=='boolean')break;const nw=Date.now();if(nw-(ws.drT404||0)>1000){ws.drT404=nw;ws.drN404=0}if(++ws.drN404>6)break;const D=r.state.doors403||(r.state.doors403={});D[i]=m.o?1:0;bcast(r,{t:'dr403',i,o:m.o,f:ws.id},ws)}break;
  }}catch(e){console.warn('msg err',m&&m.t,e&&e.message)}});
 ws.isAlive=true;ws.on('pong',()=>ws.isAlive=true);
 ws.on('close',()=>{try{vrl248(ws)}catch(e){}if(ws.pid&&ws.vc){try{for(const w of vcMates(ws))send(w,{t:'vc_bye',pid:ws.pid})}catch(e){}}if(ws.pid&&PRES.get(ws.pid)===ws){PRES.delete(ws.pid);presGet203(ws.pid);const u=FR.u[ws.pid];if(u)setTimeout(()=>{if(!presGet203(ws.pid))for(const f of u.f)frPush(f)},4000);setTimeout(()=>{if(!presGet203(ws.pid)&&ws.ptid){ptLeave(ws,true)}},60000)}if(r.state.on&&ws.inGame&&!ws.bot&&!ws.noHold&&r.clients.includes(ws)){holdClient(r,ws);return}dropClient(r,ws)});
 ws.on('error',()=>{});
});
setInterval(()=>{for(const c of wss.clients){if(!c.isAlive){c.terminate();continue}c.isAlive=false;try{c.ping()}catch(e){}}},15000);
// ================= v301 WEB PUSH (VAPID + RFC 8291 aes128gcm , node crypto only) =================
/*pc301a*/
const CR301=require('crypto');
function b64u301(b){return Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function ub64u301(s){return Buffer.from(String(s||'').replace(/-/g,'+').replace(/_/g,'/'),'base64')}
function hmac301(k,d){return CR301.createHmac('sha256',k).update(d).digest()}
function pushEnc301(p256dh,auth,plain,o){o=o||{};const ua=ub64u301(p256dh),au=ub64u301(auth);if(ua.length!==65||ua[0]!==4||au.length<16)throw new Error('bad keys');
 const E=CR301.createECDH('prime256v1');if(o.asPriv)E.setPrivateKey(o.asPriv);else E.generateKeys();const as=E.getPublicKey(),sec=E.computeSecret(ua),salt=o.salt||CR301.randomBytes(16);
 const ikm=hmac301(hmac301(au,sec),Buffer.concat([Buffer.from('WebPush: info'),Buffer.from([0]),ua,as,Buffer.from([1])]));const prk=hmac301(salt,ikm);
 const cek=hmac301(prk,Buffer.concat([Buffer.from('Content-Encoding: aes128gcm'),Buffer.from([0,1])])).subarray(0,16),nonce=hmac301(prk,Buffer.concat([Buffer.from('Content-Encoding: nonce'),Buffer.from([0,1])])).subarray(0,12);
 const c=CR301.createCipheriv('aes-128-gcm',cek,nonce);const ct=Buffer.concat([c.update(Buffer.concat([Buffer.from(plain),Buffer.from([2])])),c.final(),c.getAuthTag()]);
 const hd=Buffer.alloc(21);Buffer.from(salt).copy(hd,0);hd.writeUInt32BE(4096,16);hd[20]=65;return Buffer.concat([hd,as,ct])}
function vkey301(pub,priv){const P=ub64u301(pub);if(P.length!==65||P[0]!==4)throw new Error('bad vapid pub');return CR301.createPrivateKey({key:{kty:'EC',crv:'P-256',d:priv,x:b64u301(P.subarray(1,33)),y:b64u301(P.subarray(33,65))},format:'jwk'})}
function vgen301(){const j=CR301.generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({format:'jwk'});return {pub:b64u301(Buffer.concat([Buffer.from([4]),ub64u301(j.x),ub64u301(j.y)])),priv:j.d}}
function jwt301(aud,sub,key,exp){const d=b64u301(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64u301(JSON.stringify({aud,exp,sub}));return d+'.'+b64u301(CR301.sign('sha256',Buffer.from(d),{key,dsaEncoding:'ieee-p1363'}))}
/*pc301b*/
if(process.argv.includes('--vapid301')){const k=vgen301();console.log('DZ_VAPID_PUB='+k.pub+'\nDZ_VAPID_PRIV='+k.priv);process.exit(0)}
const HT301=require('https');const PUF301=process.env.DZ_PUSH_FILE||path.join(os.homedir(),'dz_push301.json');
let PU301={s:{},lb:'',vp:null};try{const j=JSON.parse(fs.readFileSync(PUF301,'utf8'));if(j&&typeof j=='object')PU301=Object.assign(PU301,j);PU301.s=PU301.s||{}}catch(e){}
let puT301=null;function puSave301(){clearTimeout(puT301);puT301=setTimeout(()=>{try{fs.writeFileSync(PUF301+'.tmp',JSON.stringify(PU301));fs.renameSync(PUF301+'.tmp',PUF301)}catch(e){console.warn('push save',e&&e.message)}},500)}
function vapid301(){if(vapid301.k)return vapid301.k;let pub=process.env.DZ_VAPID_PUB,priv=process.env.DZ_VAPID_PRIV;
 if(!(pub&&priv)&&PU301.vp&&PU301.vp.pub){pub=PU301.vp.pub;priv=PU301.vp.priv}
 if(!(pub&&priv)){const k=vgen301();pub=k.pub;priv=k.priv;PU301.vp=k;puSave301();console.log('v301 made new VAPID keys in',PUF301,'(set DZ_VAPID_PUB + DZ_VAPID_PRIV to keep them across deploys , node server.js --vapid301 prints a pair)')}
 return vapid301.k={pub,priv,key:vkey301(pub,priv)}}
const SW301="self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));\nself.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={b:e.data?e.data.text():''}}e.waitUntil(self.registration.showNotification(d.t||'DEAD ZONE',{body:d.b||'',icon:'/tx/dz_icon.jpg',badge:'/tx/dz_icon.jpg',tag:d.g||'dz',data:{u:d.u||'/'}}))});\nself.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.u)||'/';e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return self.clients.openWindow(u)}))});\n";
const PH301=/^(fcm\.googleapis\.com|android\.googleapis\.com|[a-z0-9.-]*\.push\.services\.mozilla\.com|[a-z0-9.-]*\.push\.apple\.com|[a-z0-9.-]*\.notify\.windows\.com)$/;
const jwtC301={};
function pushSend301(code,obj){const e=PU301.s[code];if(!e||!e.sub)return;let U;try{U=new URL(e.sub.endpoint)}catch(x){delete PU301.s[code];puSave301();return}if(U.protocol!=='https:'||!PH301.test(U.hostname))return;
 let body,k;try{body=pushEnc301(e.sub.keys.p256dh,e.sub.keys.auth,JSON.stringify(obj));k=vapid301()}catch(x){console.warn('push enc',x&&x.message);return}
 const now=Math.floor(Date.now()/1000),sb=process.env.DZ_VAPID_SUB||PUB||'mailto:deadzone@users.noreply.github.com';let c=jwtC301[U.origin];if(!c||c.e-now<3600){c=jwtC301[U.origin]={t:jwt301(U.origin,sb,k.key,now+43200),e:now+43200}}
 try{const rq=HT301.request(U,{method:'POST',timeout:10000,headers:{'TTL':'86400','Urgency':'normal','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream','Content-Length':body.length,'Authorization':'vapid t='+c.t+', k='+k.pub}},rs=>{rs.resume();const sc=rs.statusCode;if(sc===404||sc===410){delete PU301.s[code];puSave301()}else if(sc>=400)console.warn('push',sc,U.hostname)});
 rq.on('timeout',()=>rq.destroy());rq.on('error',()=>{});rq.end(body)}catch(x){}}
function push301(ws,m){if(!ws.pid)return;const now=Date.now();ws.pu301=(ws.pu301||[]).filter(t=>now-t<60000);if(ws.pu301.length>=5)return;ws.pu301.push(now);const code=frCode(ws.pid);
 if(m.off){if(PU301.s[code]){delete PU301.s[code];puSave301()}return send(ws,{t:'push301',ok:0})}
 const s=m.sub;if(!s||typeof s!='object'||typeof s.endpoint!='string'||s.endpoint.length>1024||!s.keys||typeof s.keys.p256dh!='string'||typeof s.keys.auth!='string'||s.keys.p256dh.length>200||s.keys.auth.length>64)return send(ws,{t:'push301',err:'bad subscription'});
 let U;try{U=new URL(s.endpoint)}catch(e){return send(ws,{t:'push301',err:'bad subscription'})}if(U.protocol!=='https:'||!PH301.test(U.hostname))return send(ws,{t:'push301',err:'push service not supported'});
 try{const E=CR301.createECDH('prime256v1');E.generateKeys();E.computeSecret(ub64u301(s.keys.p256dh));if(ub64u301(s.keys.auth).length<16)throw 0}catch(e){return send(ws,{t:'push301',err:'bad subscription key'})}
 const o=PU301.s[code],fo=m.fo?1:0;if(!o&&Object.keys(PU301.s).length>=5000)return send(ws,{t:'push301',err:'alerts full , try later'});
 const ch=!o||!o.sub||o.sub.endpoint!==s.endpoint||o.sub.keys.p256dh!==s.keys.p256dh||o.fo!==fo||now-(o.t||0)>86400000;
 PU301.s[code]={sub:{endpoint:s.endpoint,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}},fo,pid:ws.pid,t:ch?now:o.t};if(ch)puSave301();send(ws,{t:'push301',ok:1,fo})}
const frT301=new Map(),seen301=new Map();
function pushFr301(ws,wasOn){if(!ws||!ws.pid)return;const now=Date.now(),ls=seen301.get(ws.pid)||0;seen301.set(ws.pid,now);if(wasOn||now-ls<600000)return;
 if(seen301.size>20000){for(const [k,t] of seen301)if(now-t>600000)seen301.delete(k)}
 const me=PU301.s[frCode(ws.pid)];if(!me||!me.fo)return;const u=FR.u[ws.pid];if(!u||!Array.isArray(u.f))return;let n=0;
 for(const f of u.f){if(n>=20)break;if(presGet203(f))continue;const fc=frCode(f),e=PU301.s[fc];if(!e||!e.fo)continue;const fu=FR.u[f];if(fu&&((Array.isArray(fu.b)&&fu.b.includes(ws.pid))||(Array.isArray(fu.f)&&!fu.f.includes(ws.pid))))continue;
  const key=fc+'|'+ws.pid;if(now-(frT301.get(key)||0)<1800000)continue;frT301.set(key,now);n++;pushSend301(fc,{t:'DEAD ZONE',b:'👥 '+String(u.name||'a friend').slice(0,20)+' is online , hop in',g:'fo301'})}
 if(frT301.size>5000){for(const [k,t] of frT301)if(now-t>1800000)frT301.delete(k)}}
function pushBuild301(){try{if(PU301.lb===BUILD||BUILD==='0')return;const prev=PU301.lb;PU301.lb=BUILD;puSave301();if(!prev)return;
 let b='🧟 new update is live , tap to play';try{const w=(fs.readFileSync(path.join(DIR,IDX),'utf8').match(/WN=\["(v\d+: [^"]{0,300})/)||[])[1];if(w)b=w.length>120?w.slice(0,117)+'...':w}catch(e){}
 Object.keys(PU301.s).forEach((c,i)=>setTimeout(()=>pushSend301(c,{t:'DEAD ZONE v'+BUILD+' is out',b,g:'b301'}),i*60))}catch(e){console.warn('push build',e&&e.message)}}
srv.listen(PORT,()=>{console.log('DEAD ZONE server on',PORT);try{setTimeout(pushBuild301,+process.env.DZ_PUSH_DELAY||20000).unref()}catch(e){}});

process.on('uncaughtException',e=>console.warn('uncaught',e&&e.message));

// ================= KEEP AWAKE + TEST BOT =================
// every 10 min the server visits its own public link (so Render never puts it to sleep)
// and a test bot logs in over websocket and checks the build + friend code. results at /selftest
const ST={last:null,ok:null,ms:0,err:'',runs:0,fails:0};
const PUB=String(process.env.RENDER_EXTERNAL_URL||process.env.DZ_PUBLIC_URL||'').replace(/\/+$/,'');
function stRun(){if(!PUB||typeof fetch!=='function')return;const t0=Date.now();ST.runs++;
 fetch(PUB+'/ver.json',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(String(j.v)!==BUILD)throw new Error('live build is '+j.v+' not '+BUILD);
  if(typeof WebSocket!=='function'){ST.err='http only';return}
  return new Promise((res,rej)=>{let w;try{w=new WebSocket(PUB.replace(/^http/,'ws')+'/?room=dzselftest&mode=zombies')}catch(e){return rej(e)}
   const to=setTimeout(()=>{try{w.close()}catch(e){}rej(new Error('test bot got no reply'))},12000);
   w.onopen=()=>{try{w.send(JSON.stringify({t:'hello',name:'TESTBOT',pid:'dzselftestbot0001',build:BUILD,fl:[]}))}catch(e){}};
   w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m&&m.t==='fr_list'){clearTimeout(to);try{w.close()}catch(x){}if(!m.code||String(m.code).length!==6)return rej(new Error('friend code missing'));if(m.code!==frCode('dzselftestbot0001'))return rej(new Error('friend code not stable'));res()}};
   w.onerror=()=>{clearTimeout(to);rej(new Error('websocket error'))}})
 }).then(()=>{ST.ok=true;if(ST.err!=='http only')ST.err='';ST.ms=Date.now()-t0;ST.last=new Date().toISOString()})
 .catch(e=>{ST.ok=false;ST.fails++;ST.err=String(e&&e.message||e).slice(0,160);ST.ms=Date.now()-t0;ST.last=new Date().toISOString();console.warn('TESTBOT FAIL',ST.err)})}
setTimeout(stRun,45000);setInterval(stRun,10*60*1000);

