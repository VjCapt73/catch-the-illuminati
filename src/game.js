/* CATCH THE ILLUMINATI. Offline gameplay; optional disclosed HTTPS reporting. */
const course=Object.freeze([3500,2500,4000,3000,4500,2500,3500,4500,3000,4000]);
const LIMIT=10000, RESET=1500, READY=30000, RESULT_LOCK=1500;
const phrases=['Good luck!','Beat my score!','Your turn!','Great game!'];
const storeKey='echo-handoff.watcher.v1';
const fmt=n=>n.toLocaleString('en-US');
const sign=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const total=(list,n=list.length)=>list.slice(0,n).reduce((s,p)=>s+p.points,0);
const cmp=(list,other)=>other?total(list)-total(other,list.length):null;
const ink=n=>n>0?mint:n<0?fire:paper;
const gapLabel=n=>n===0?'TIED':n>0?sign(n)+' AHEAD':fmt(-n)+' BEHIND';
const pid=id=>'Player '+String(id).padStart(2,'0');
let state='home', previous=null, rows=[], round=0, started=0, shown=0, frozen=0;
let countdown=0, step=0, doneAt=0, panel=null, cueOff=false, lastDraw=-100, lastBar=0;
let muted=false, message='', incoming='', stored=true, speaker=null, timer, watcher=null;
let board={runs:0,top:[]};
let hiddenAt=null, doneUnlockedAt=0, mirrorAt=-Infinity;
const keys=new Set();
function readBoard(){
 try{
   const parsed=JSON.parse(localStorage.getItem(storeKey)||'null');
   if(parsed&&Number.isSafeInteger(parsed.runs)&&parsed.runs>=0&&Array.isArray(parsed.top)
      &&parsed.top.every(r=>Number.isSafeInteger(r.id)&&r.id>0&&r.id<=parsed.runs&&Number.isInteger(r.score)&&r.score>=0&&r.score<=10100)){
     board={runs:parsed.runs,top:parsed.top.slice(0,10).map(({id,score})=>({id,score}))}
   }
   localStorage.setItem(storeKey,JSON.stringify(board))
 }catch{stored=false}
}
function saveRun(){
 board.runs++;
 board.top.push({id:board.runs,score:total(rows)});
 board.top.sort((a,b)=>b.score-a.score||a.id-b.id);
 board.top.length=Math.min(board.top.length,10);
 if(stored)try{localStorage.setItem(storeKey,JSON.stringify(board))}catch{stored=false}
}
function boardHTML(){
 return board.top.length?board.top.map((r,i)=>'<div class="boardRow '+(i===0?'gold':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><span>'+pid(r.id)+'</span><span>'+fmt(r.score)+'</span></div>').join(''):'<p>Complete a run to set the first score.</p>'
}
const icons={
 audio:'<path d="M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 5Q25 12 19 19"/>',
 silent:'<path d="M3 9H7L12 5V19L7 15H3Z M16 10L21 15M16 15L21 10"/>',
 cast:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21H16M12 18V21"/>',
 full:'<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/>',
 how:'<circle cx="12" cy="12" r="9"/><path d="M9 9C9 5 16 6 15 10C14 12 12 11 12 14M12 17H12.1"/>',
 cup:'<path d="M7 3H17V9C17 16 7 16 7 9Z M7 5H3Q3 11 7 11M17 5H21Q21 11 17 11M12 15V20M8 21H16"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'}
// Warning by wolfdoctor, https://freesound.org/people/wolfdoctor/sounds/578767/
// https://creativecommons.org/licenses/by/4.0/ — trimmed, lowered, layered with reverb.
function tools(){
 $('audio').innerHTML=icon(muted?'silent':'audio');
 $('audio').title=muted?'Enable sound':'Mute sound';
 $('audio').setAttribute('aria-pressed',String(!muted));
 $('cast').innerHTML=icon('cast');$('full').innerHTML=icon('full')
}
function toast(s){
 $('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);
 timer=setTimeout(()=>$('toast').hidden=true,2500)
}
// Bounded voice graph: one loop, one cue at most per result.
let mainBus, musicBus, duckBus, loop, bank, volume=.32;
function decode(raw){
 const bytes=atob(raw), n=bytes.length/2;
 const sound=speaker.createBuffer(1,n,24000),out=sound.getChannelData(0);
 for(let i=0;i<n;i++){
   const v=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);
   out[i]=(v>=32768?v-65536:v)/32768
 }
 return sound
}
function mix(){
 if(!mainBus||!musicBus)return;
 const now=speaker.currentTime;
 for(const [bus,value] of [[mainBus,muted||document.hidden?0:1],[musicBus,volume*.36]]){
   bus.gain.cancelScheduledValues(now);
   bus.gain.setTargetAtTime(value,now,.035)
 }
}
function audioOn(){
 if(muted){mix();return}
 try{
   if(!speaker){
     speaker=new AudioContext();
     mainBus=speaker.createGain();mainBus.connect(speaker.destination);
     musicBus=speaker.createGain();musicBus.gain.value=volume*.36;musicBus.connect(mainBus);
     duckBus=speaker.createGain();duckBus.connect(musicBus);
     bank=Object.fromEntries(Object.entries(recordings).map(([key,value])=>[key,decode(value)]));
     loop=speaker.createBufferSource();loop.buffer=bank.Night_Current;loop.loop=true;
     loop.connect(duckBus);loop.start()
   }
   if(speaker.state==='suspended')speaker.resume().catch(()=>toast('Use the speaker to enable sound'));
   mix()
 }catch{if(speaker)speaker.close?.();speaker=mainBus=musicBus=duckBus=loop=bank=null;muted=true;tools();toast('Sound unavailable • visual cues remain on')}
}
function mystery(full){
 if(muted||!speaker||!bank)return;
 const t=speaker.currentTime,d=duckBus.gain;
 d.cancelScheduledValues(t);d.setValueAtTime(1,t);d.linearRampToValueAtTime(.08,t+.035);
 d.setValueAtTime(.08,t+(full?2.04:.69));d.linearRampToValueAtTime(1,t+(full?2.46:.96));
 const src=speaker.createBufferSource();src.buffer=full?bank.Watcher:bank.Glimpse;
 src.connect(mainBus);src.onended=()=>src.disconnect();src.start()
}
function tone(freq,length,delay=0,volume=.075,end=freq){
 if(muted||!speaker)return;
 const t=speaker.currentTime+delay,osc=speaker.createOscillator(),gain=speaker.createGain();
 osc.type='sine';osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.012);
 gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain).connect(mainBus);osc.start(t);osc.stop(t+length+.02);
 osc.onended=()=>{osc.disconnect();gain.disconnect()}
}
const touch=()=>matchMedia('(pointer:coarse)').matches||Number(window.navigator?.maxTouchPoints)>0;
let pausedAt=0;
function resize(){
 const v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight;
 const portrait=w/h<1.15,stage=$('stage');
 const W=portrait?400:1280,H=portrait?Math.min(905,Math.max(666,400*h/w)):720;
 stage.className=(portrait?'upright':w<1100||h<600?'compact':'wide')+(touch()?' touch':'');
 stage.style.width=W+'px';stage.style.height=H+'px';
 stage.style.left=((v?.offsetLeft||0)+w/2)+'px';stage.style.top=((v?.offsetTop||0)+h/2)+'px';
 stage.style.transform='translate(-50%,-50%) scale('+Math.min(w/W,h/H)+')';
 $('instruction').textContent=touch()?'Tap once when the centers align':'Click or press Space when the centers align';
 $('tapTip').textContent=touch()?'TAP THE FIELD WHEN THE CENTERS ALIGN':'CLICK OR PRESS SPACE TO CATCH';
}
function warning(reset=false){
 if(reset&&panel!=='scores'||!reset&&(panel||!['count','result','play'].includes(state)))return;
 pausedAt=performance.now();panel=reset?'reset':'quit';
 $('panelKicker').textContent=reset?'BOOTH OPERATOR':'TIMING DUEL';
 $('panelTitle').textContent=reset?'RESET SCORES?':'RUN PAUSED';
 $('contents').innerHTML=reset?'<p>This clears the local top 10, player counter, last duel and pending message. This cannot be undone.</p>':'<p>Resume to continue where you paused. Ending now discards this unfinished run. Completed scores stay saved.</p>';
 $('close').textContent=reset?'Cancel':'Resume';
 $('confirm').textContent=reset?'Clear scores':'End Run';$('confirm').hidden=false;$('reset').hidden=true;
 $('panel').hidden=false;
 for(const item of document.querySelectorAll('header,main,section,footer'))item.inert=true;
 $('close').focus({preventScroll:true});updateView()
}
function commit(){
 if(document.hidden)return;
 if(panel==='reset'){
  const empty={runs:0,top:[]};
  try{localStorage.setItem(storeKey,JSON.stringify(empty));if(localStorage.getItem(storeKey)!==JSON.stringify(empty))throw Error();stored=true}
  catch{if(stored){toast('Reset failed. Scores kept.');return}}
  board=empty;previous=null;message='';closePanel();home();toast(stored?'Local scores cleared':'Session cleared. Saved scores unverified.')
 }else if(panel==='quit'){reporting.finish(rows.length===10?'complete':'abandoned');closePanel();home()}
}
function show(next){
 state=next;
 $('stage').setAttribute('data-state',state);
 $('stage').setAttribute('data-eye',String(state==='result'&&rows.at(-1)?.base>=990));
 const activeRun=['play','count','result'].includes(state);
 $('pauseRun').hidden=!activeRun;$('hint').hidden=activeRun;
 for(const id of ['home','count','play','done'])$(id).hidden=id!==(state==='result'?'play':state);
 $('status').textContent=state==='home'?(reporting.enabled?'LOCAL PLAY':'LOCAL PLAY  /  OFFLINE'):state==='done'?'RUN COMPLETE':pid(board.runs+1);
 $('hint').innerHTML=state==='home'?'<kbd>SPACE</kbd> &nbsp; Start &nbsp; &nbsp; <kbd>F</kbd> &nbsp; Fullscreen':
   state==='done'?'Choose Next player or Menu':'';
 if(touch())$('hint').textContent=state==='home'?'Tap the gold button':state==='done'?'Choose Next player':'';
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();

 lastDraw=-100;
}
function home(){
 rows=[];round=0;incoming='';
 show('home');
 $('start').querySelector('span').textContent=previous?'NEXT PLAYER':'START GAME';
 $('tagline').textContent=previous?'Beat the last run  •  '+fmt(total(previous))+' points':'One ring. One triangle. One perfect instant.';
 updateView()
}
function openPanel(kind){
 if(document.hidden||(state==='done'&&performance.now()<doneUnlockedAt)||panel||!['done','home'].includes(state))return;
 panel=kind;$('reset').hidden=kind!=='scores';$('confirm').hidden=true;$('close').textContent='Back';
 $('panelKicker').textContent=kind==='how'?'TIMING DUEL':'OFFLINE   /   '+(stored?'LOCAL DEVICE':'THIS SESSION');
 $('panelTitle').textContent=kind==='how'?'HOW TO PLAY':'TOP 10';
 $('contents').innerHTML=kind==='how'?
 '<p><b>01 &nbsp; Watch the ring and triangle.</b> After 3–2–1–GO, '+(touch()?'tap the playfield once':'click or press Space once')+' when both centers meet. Release before the next round.</p>'+
 '<p><b>02 &nbsp; Get closer.</b> Lose 1 point per millisecond from 1,000, down to zero. No input for 10 seconds scores zero. Rounds restart automatically.</p>'+
 '<p class="gold">990–994 opens the eye briefly. At 995–1,000, the Watcher awakens and adds 10 points. Maximum run: 10,100.</p>'+
 '<p><b>03 &nbsp; Chase the last player.</b> Ten rounds, five speeds. The side scores show this round, and the central lead shows your cumulative gap. Each box keeps its round score and running gap. Player 1 sees timing errors instead.</p>'+
 '<p><b>04 &nbsp; Pass it on.</b> Choose a message if you like. Keep this tab open for the next player. Top 10 ranks completed runs.</p><p class="credit">Voice · “I’m watching you.” whispered creepy by wolfdoctor (trimmed, pitched and mixed), Freesound 578767, CC BY 4.0. Laugh · balloonhead, Freesound 362330, CC0. Full credits in source.</p>':
 boardHTML()+'<p>Anonymous runs • ties favor the earlier finish. '+(stored?'Saved in this browser when available.':'Storage unavailable. Scores last until close.')+'</p>';
 $('panel').hidden=false;
 for(const item of document.querySelectorAll('header,main,section,footer'))item.inert=true;
 $('close').focus({preventScroll:true});tone(520,.1)
}
function closePanel(){
 if(!panel||document.hidden)return;
 if(panel==='quit'){const dt=performance.now()-pausedAt;started+=dt;shown+=dt;countdown+=dt;keys.clear()}
 panel=null;$('panel').hidden=true;$('confirm').hidden=true;$('reset').hidden=true;
 for(const item of document.querySelectorAll('header,main,section,footer'))item.inert=false;
 if(state==='done')doneAt=performance.now();
 updateView()
}
function start(){
 if(panel||document.hidden||!['home','done'].includes(state)||(state==='done'&&performance.now()<doneUnlockedAt))return;
 reporting.start();audioOn();rows=[];round=0;incoming=message;message='';
 $('runLabel').textContent=pid(board.runs+1)+'   /   '+(previous?'CHASE '+fmt(total(previous)):'SET THE TARGET');
 $('note').textContent=incoming?'Previous player: “'+incoming+'”':'10 rounds   •   Watch for speed changes';
 countdown=performance.now();step=4;show('count');countStep(3)
}
function countStep(v){
 step=v;$('num').textContent=v||'GO!';
 $('num').classList.remove('pop');void $('num').offsetWidth;$('num').classList.add('pop');
 tone(v?392:784,v ? .16 : .32,0,.085,v?370:1046);updateView()
}
function cells(){
 return course.map((_,i)=>{
  const item=rows[i],gap=previous&&item?total(rows,i+1)-total(previous,i+1):null;
  return '<div class="cell '+(item?.bonus?'reward ':'')+(item?(i===rows.length-1?'last':''):(i===round?'current':'pending'))+'"><b>R'+String(i+1).padStart(2,'0')+(item?.bonus?' +10':'')+'</b><strong>'+(item?fmt(item.points):'–')+'</strong><span style="color:'+ink(gap)+'">'+(item?(gap===null?(item.ms===null?'MISS':sign(item.ms)+' ms'):(gap===0?'TIE':sign(gap))):'')+'</span></div>'
 }).join('')
}
function scoreHUD(){
 const n=rows.length,d=cmp(rows,previous);
 $('round').textContent='ROUND   '+String(round+1).padStart(2,'0')+'   /   10';
 $('mine').textContent=rows[round]?fmt(rows[round].points):'—';
 $('theirs').textContent=previous?.[round]?fmt(previous[round].points):'—';
 $('lead').textContent=previous?(n?gapLabel(d):'TIED'):'SET THE TARGET';
 $('lead').style.color=ink(d);
 $('through').textContent=previous?(n?'TOTAL · THROUGH R'+String(n).padStart(2,'0'):'CUMULATIVE LEAD'):'FIRST PLAYER';
 $('rail').innerHTML=cells()
}
function begin(now){
 round=rows.length;started=now;cueOff=round!==0;
 show('play');$('cue').textContent=round?'ALIGN THE CENTERS':'GO!';
 $('clock').style.transform='scaleX(1)';scoreHUD();
 if(round)tone(330,.1,0,.04,440);updateView()
}
function hit(now){
 if(state!=='play'||panel||document.hidden||now-started<250)return;
 frozen=now-started;
 const ms=frozen>=LIMIT?null:Math.round(frozen-course[round]);
 const base=ms===null?0:Math.max(0,1000-Math.abs(ms));
 const bonus=base>=995?10:0,points=base+bonus;
 rows.push({ms,base,bonus,points});reporting.round(rows.at(-1),cmp(rows,previous),course[round]);shown=now;show('result');
 const label=ms===null?'TIMEOUT':ms===0?'ON TIME':ms<0?'EARLY':'LATE';
 $('cue').innerHTML=label+'<span>'+(ms===null?'':sign(ms)+' ms &nbsp; / &nbsp; ')+fmt(base)+' pts</span>'+(bonus?'<span class="gift">+10 BONUS</span>':'');
 scoreHUD();
 if(base>=990)mystery(bonus>0);
 else if(points){tone(370+points*.35,.19);if(points>=900)tone(1080,.23,.07,.05)}
 else tone(196,.28,0,.075,98);
 $('clock').style.transform='scaleX(0)';updateView()
}
function choices(){
 $('choices').replaceChildren();
 for(const phrase of phrases){
   const b=document.createElement('button');b.textContent=phrase;
   b.classList.toggle('selected',message===phrase);b.setAttribute('aria-pressed',String(message===phrase));
   b.onclick=()=>{message=message===phrase?'':phrase;doneAt=performance.now();choices();tone(660,.13)};
   $('choices').appendChild(b)
 }
}
function finish(now){
 const d=cmp(rows,previous),points=total(rows),other=previous&&total(previous);
 $('finishTitle').textContent=pid(board.runs+1)+'   /   10 ROUNDS COMPLETE';
 $('verdict').textContent=d===null?'TARGET SET':d===0?'DRAW':d>0?'WON BY '+fmt(d):'LOST BY '+fmt(-d);
 $('verdict').style.color=ink(d);
 $('finishScore').textContent=fmt(points)+' PTS'+(other===null?'':'   /   PREVIOUS '+fmt(other));
 $('recap').innerHTML=cells();
 reporting.finish('complete');saveRun();previous=rows.slice();incoming='';message='';doneAt=now;doneUnlockedAt=now+RESULT_LOCK;show('done');choices();setResultControls(now);
 [392,494,587,784].forEach((f,i)=>tone(f,.4,i*.09,.065));updateView()
}
function setResultControls(now){
 const locked=state==='done'&&now<doneUnlockedAt;
 for(const id of ['next','back','ranking'])$(id).disabled=locked;
}
function frame(){
 if(document.hidden||panel==='quit'){requestAnimationFrame(frame);return}
 const now=performance.now();
 if(state==='count'){
   const v=3-Math.floor((now-countdown)/1000);
   if(v<=0){countStep(0);begin(now)}
   else if(v!==step)countStep(v)
 }else if(state==='play'){
   const elapsed=now-started;
   if(!cueOff&&elapsed>=600){cueOff=true;$('cue').textContent='ALIGN THE CENTERS';updateView()}
   if(elapsed>=LIMIT)hit(now);
   else if(now-lastBar>=40){lastBar=now;$('clock').style.transform='scaleX('+(1-elapsed/LIMIT)+')'}
 }else if(state==='result'&&now-shown>=RESET+(rows.at(-1).bonus?1000:0)){
   if(rows.length===10)finish(now);else begin(now)
 }else if(state==='done'){
   setResultControls(now);
   if(!panel&&now-doneAt>=READY)home();
 }
 if(now-lastDraw>=(state==='play'?0:state==='result'?28:state==='home'?32:200)){
    scene(now);lastDraw=now;mirrorFrame(now)
 }
 requestAnimationFrame(frame)
}
// A read-only same-origin popup mirrors the actual player canvases; no second scoring clock or audio.
let mirrorFx=null, mirrorWorld=null;
function spectator(){
 if(watcher&&!watcher.closed){watcher.focus();return}
 watcher=window.open('','_blank','popup,width=1280,height=720');
 if(!watcher){toast('Window blocked • main display still works');return}
 const doc=watcher.document;doc.title='CATCH THE ILLUMINATI • Spectators';
 const style=doc.createElement('style');
 style.textContent=document.querySelector('style').textContent+
 '\n#spectatorShell{position:absolute;top:50%;left:50%;width:1280px;height:720px;transform-origin:center;background:radial-gradient(ellipse at 30% 20%,#392967,#0c0b20 80%);text-align:center}#spectatorShell #stage{left:12px;top:78px;width:1280px;height:720px;transform:scale(.735);transform-origin:0 0;pointer-events:none;border:2px solid #ccba9350;border-radius:20px}#spectatorShell aside{position:absolute;right:22px;top:78px;bottom:110px;width:283px;background:#10112bd9;padding:16px;border-radius:24px;border:1px solid #7f769a66;overflow:hidden}#spectatorShell aside h3{font:28px Display;margin:5px 0 12px;color:#ffbd80}#spectatorShell .boardRow{height:42px;font-size:17px}#spectatorBanner{position:absolute;top:23px;left:20px;right:22px;font:25px Display;letter-spacing:1.4px;color:#ffefc6}#mirrorPause{position:absolute;z-index:5;left:250px;right:550px;top:310px;padding:24px;background:#14112df2;color:#ffdd87;border:1px solid #ffdd87;border-radius:15px;font:26px Display;text-align:center}#mirrorHelp{position:absolute;bottom:30px;left:22px;right:22px;font:18px Mono;color:#e4dced}#spectatorShell #menu,#spectatorShell #send,#spectatorShell .action,#spectatorShell .telemetryNotice,#spectatorShell .tools,#spectatorShell footer,#spectatorShell #toast,#spectatorShell #panel{display:none!important}';
 doc.head.appendChild(style);
 doc.body.innerHTML='<div id="spectatorShell"><div id="spectatorBanner">CATCH THE ILLUMINATI &nbsp; / &nbsp; REFLEX DUEL · LIVE</div><aside><h3>TOP 10 / LOCAL</h3><div id="leaders"></div></aside><div id="mirrorPause" hidden>PLAY PAUSED · WAITING FOR PLAYER</div><div id="mirrorHelp">LIVE TIMING · PRECISION · HEAD-TO-HEAD SCORES</div></div>';
 const clone=doc.importNode($('stage'),true);
 clone.className='wide';clone.removeAttribute('style');clone.inert=true;
 for(const el of clone.querySelectorAll('button,input,footer,#panel,#toast,.telemetryNotice'))el.remove();
 doc.getElementById('spectatorShell').insertBefore(clone,doc.querySelector('aside'));
 mirrorWorld=doc.getElementById('world').getContext('2d');
 mirrorFx=doc.getElementById('fx').getContext('2d');
 mirrorWorld.drawImage($('world'),0,0);
 // Refresh static canvas if the popup is resized; the same logical 1280×720 view is used.
 const fit=()=>{const shell=doc.getElementById('spectatorShell');if(shell)shell.style.transform='translate(-50%,-50%) scale('+Math.min(watcher.innerWidth/1280,watcher.innerHeight/720)+')'};
 watcher.addEventListener('resize',fit);fit();mirrorAt=-Infinity;updateView();mirrorFrame(performance.now(),true)
}
function mirrorFrame(now,force=false){
 if(!watcher||watcher.closed){watcher=null;mirrorFx=mirrorWorld=null;return}
 if(!mirrorFx)return;
 if(!force&&now-mirrorAt<33)return;
 try{
   mirrorFx.clearRect(0,0,1280,720);mirrorFx.drawImage($('fx'),0,0);
   const clock=watcher.document.getElementById('clock');if(clock)clock.style.transform=$('clock').style.transform;
   mirrorAt=now;
 }catch{watcher=null;mirrorFx=mirrorWorld=null}
}
function updateView(){
 if(!watcher||watcher.closed)return;
 try{
   const d=watcher.document,stage=d.getElementById('stage');
   if(!stage){watcher=null;mirrorFx=mirrorWorld=null;return}
   stage.setAttribute('data-state',state);
   stage.setAttribute('data-eye',String(state==='result'&&rows.at(-1)?.base>=990));
   for(const id of ['home','count','play','done'])d.getElementById(id).hidden=id!==(state==='result'?'play':state);
   for(const id of ['tagline','runLabel','num','instruction','note','round','cue','mine','theirs','lead','through','tapTip','rail','finishTitle','verdict','finishScore','recap']){
     const from=$(id),to=d.getElementById(id);if(from&&to){to.innerHTML=from.innerHTML;to.style.color=from.style.color}
   }
   d.getElementById('leaders').innerHTML=boardHTML();
   d.getElementById('mirrorPause').hidden=panel!=='quit';
   d.getElementById('mirrorHelp').textContent=state==='done'?'RUN COMPLETE · NEXT PLAYER READY':state==='home'?'WHO’S NEXT? · BEAT THE PREVIOUS PLAYER':pid(board.runs+1)+' · LIVE TIMING / PRECISION / HEAD-TO-HEAD';
 }catch{watcher=null;mirrorFx=mirrorWorld=null}
}
function visibility(){
 keys.clear();mix();
 const now=performance.now();
 if(document.hidden){
   if(hiddenAt===null)hiddenAt=now;
   if(['count','play','result'].includes(state))warning();
 }else if(hiddenAt!==null){
   // Preserve visible reading time. Active runs keep their explicit pause until Resume.
   const dt=Math.max(0,now-hiddenAt);
   if(state==='done'){doneAt+=dt;doneUnlockedAt+=dt}
   hiddenAt=null;
 }
 updateView()
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Use your browser’s full screen control')}
}
function bind(){
 document.addEventListener('click',e=>{if(e.detail>0)e.target.closest?.('button')?.blur()},true);
 // Foreground interaction gives the result reader a fresh idle window.
 document.addEventListener('pointerdown',()=>{if(state==='done'&&!document.hidden)doneAt=performance.now()},true);
 $('pauseRun').onclick=()=>warning();$('reset').onclick=()=>warning(true);$('confirm').onclick=commit;
 window.visualViewport?.addEventListener('resize',resize);
 window.addEventListener('beforeunload',e=>{if(['count','play','result'].includes(state)){e.preventDefault();e.returnValue=''}});
 $('start').onclick=$('next').onclick=start;$('back').onclick=()=>{if(state!=='done'||performance.now()>=doneUnlockedAt)home()};
 $('scores').onclick=$('ranking').onclick=()=>openPanel('scores');
 $('how').onclick=()=>openPanel('how');$('close').onclick=closePanel;
 $('full').onclick=fullscreen;$('cast').onclick=spectator;
 $('music').oninput=e=>{
   volume=Number(e.target.value)/100;$('level').textContent=e.target.value+'%';audioOn()
 };
 $('audio').onclick=()=>{muted=!muted;audioOn();tools();tone(660,.15)};
 window.addEventListener('resize',resize);
 window.addEventListener('pagehide',()=>{if(watcher&&!watcher.closed)watcher.close()});
 window.addEventListener('blur',()=>keys.clear());
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Escape'){
     if(e.repeat)return;if(panel){e.preventDefault();closePanel()}else if(['count','play','result'].includes(state)){e.preventDefault();warning()}
     return
   }
   if(panel)return;
   if(e.code==='KeyF'&&!e.repeat){fullscreen();return}
   if(e.code!=='Space')return;
   if(e.target.closest?.('button')&&e.target.matches(':focus-visible') ){
     if(e.repeat)e.preventDefault();
     return
   }
   e.preventDefault();
   if(e.repeat||keys.has('space'))return;
   keys.add('space');
   if(keys.size>1)return;
   if(state==='home')start();
   else if(state==='play')hit(performance.now())
 });
 window.addEventListener('keyup',e=>{if(e.code==='Space')keys.delete('space')});
 $('stage').addEventListener('pointerdown',e=>{
   if(panel||e.target.closest('button, .mix')||e.button!==0||!e.isPrimary)return;
   if(!['play','result','count'].includes(state))return;
   e.preventDefault();const key='p'+e.pointerId;
   if(keys.has(key))return;
   keys.add(key);
   try{$('stage').setPointerCapture(e.pointerId)}catch{}
   if(keys.size===1&&state==='play')hit(performance.now())
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
   window.addEventListener(event,e=>keys.delete('p'+e.pointerId));
 for(const id of ['how','scores'])$(id).insertAdjacentHTML('afterbegin',icon(id==='how'?'how':'cup'))
}
readBoard();tools();bind();reporting.bind();resize();home();requestAnimationFrame(frame);
