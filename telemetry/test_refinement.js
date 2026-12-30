const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
const ids=[...fs.readFileSync('src/index.html','utf8').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
let time=1000, checks=0, packets=[], eventHandlers={}, docHandlers={}, popup=null;
class El{
 constructor(id='',doc){this.id=id;this.doc=doc;this.style={};this.attrs={};this.hidden=false;this.disabled=false;this.children=[];this.classList={remove(){},add(){},toggle(){}};if(id==='world'||id==='fx')this.canvas=createCanvas(1280,720)}
 get textContent(){return this._value??''}set textContent(v){this._value=String(v)}
 get innerHTML(){return this._value??''}set innerHTML(v){this._value=String(v)}
 setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}
 getContext(t){let c=this.canvas.getContext(t);if(!c._wrapped){const old=c.drawImage.bind(c);c.drawImage=(src,...args)=>old(src.canvas??src,...args);c._wrapped=true}return c}
 querySelector(s){if(s==='span'){return this.startSpan??=new El()}return null}
 querySelectorAll(){return []}appendChild(x){this.children.push(x)}replaceChildren(){this.children=[]}
 insertBefore(){}insertAdjacentHTML(){}focus(){}blur(){}addEventListener(){}setPointerCapture(){}
}
function makeDoc(isMain){
 let m={};const d={hidden:false,activeElement:null,createElement:()=>new El(),head:new El(),body:new El(),getElementById:id=>m[id]??(m[id]=new El(id,d)),querySelector:s=>s==='style'?{textContent:'body{}'}:new El(),querySelectorAll:()=>[],importNode:()=>new El('stage',d),addEventListener:(e,f)=>{if(isMain)docHandlers[e]=f}};
 for(const id of ids)d.getElementById(id);return d
}
const document=makeDoc(true), window={navigator:{maxTouchPoints:5,onLine:true}, visualViewport:{width:390,height:844,addEventListener(){}},addEventListener:(e,f)=>eventHandlers[e]=f,open:()=>{popup={document:makeDoc(false),closed:false,innerWidth:1280,innerHeight:720,focus(){},addEventListener(){}};return popup}};
const env=vm.createContext({document,window,location:{protocol:'https:'},HTMLElement:El,performance:{now:()=>time},localStorage:{getItem(){return null},setItem(){}},matchMedia:s=>({matches:s.includes('pointer:coarse')}),requestAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},innerWidth:390,innerHeight:844,reporting:{enabled:true,bind(){},start(){},round(...r){packets.push(r)},finish(){}},console});
const exec=s=>vm.runInContext(s,env), val=s=>JSON.parse(JSON.stringify(exec(s)));
function eq(a,b,msg){assert.deepEqual(a,b,msg);checks++}
function tick(t){time=t;exec('frame()')}
function visible(v){document.hidden=!v;docHandlers.visibilitychange()}
function key(code){eventHandlers.keydown({code,repeat:false,ctrlKey:false,metaKey:false,altKey:false,target:{closest:()=>null},preventDefault(){}});eventHandlers.keyup({code})}
function hash(canvas){return crypto.createHash('sha256').update(Buffer.from(canvas.getContext('2d').getImageData(0,0,1280,720).data)).digest('hex')}
exec(fs.readFileSync('src/scenery.js','utf8')+'\n'+fs.readFileSync('src/game.js','utf8'));
exec('muted=true; start();');
tick(4000);eq(exec('state'),'play','countdown');eq(val('course'),[3500,2500,4000,3000,4500,2500,3500,4500,3000,4000],'course unchanged');
exec('spectator()');eq(popup.document.getElementById('stage').attrs['data-state'],'play','mirror state');
tick(5000);let h1=hash(document.getElementById('fx').canvas);eq(hash(popup.document.getElementById('fx').canvas),h1,'live mirror pixels');
tick(5500);let h2=hash(document.getElementById('fx').canvas);eq(h1===h2,false,'live moving shapes');eq(hash(popup.document.getElementById('fx').canvas),h2,'next live mirror pixels');
visible(false);const before=exec('started');tick(35500);eq(exec('state'),'play','hidden freezes play');eq(exec('panel'),'quit','visibility pause');eq(popup.document.getElementById('mirrorPause').hidden,false,'spectator pause');
visible(true);exec('closePanel()');eq(exec('started'),before+30000,'resume adjusts active time');eq(popup.document.getElementById('mirrorPause').hidden,true,'mirror resume');
let first=exec('started');time=first+3506;exec('hit(performance.now())');eq(val('rows[0]'),{ms:6,base:994,bonus:0,points:994},'glimpse boundary');
tick(time+500);eq(hash(popup.document.getElementById('fx').canvas),hash(document.getElementById('fx').canvas),'glimpse mirror');
tick(exec('shown')+1500);eq(exec('round'),1,'next round');time=exec('started')+2505;exec('hit(performance.now())');eq(val('rows[1]'),{ms:5,base:995,bonus:10,points:1005},'full threshold');tick(time+700);eq(hash(popup.document.getElementById('fx').canvas),hash(document.getElementById('fx').canvas),'full reveal mirror pixels');
visible(false);const reveal=exec('shown');tick(time+25000);eq(exec('state'),'result','hidden cannot skip reveal');visible(true);exec('closePanel()');eq(exec('shown'),reveal+25000,'reveal time restored');
tick(exec('shown')+2500);eq(exec('round'),2,'full tier dwell');
for(let i=2;i<10;i++){time=exec('started')+exec('course[round]');exec('hit(performance.now())');tick(time+2500)}
eq(exec('state'),'done','run complete');eq(exec('total(previous)'),10079,'cumulative score');eq(exec('board.runs'),1,'leaderboard');eq(document.getElementById('next').disabled,true,'result lock');key('Space');key('Escape');eq(exec('state'),'done','result ignores stray Space and Escape');exec('start()');eq(exec('state'),'done','lock prevents direct start');
tick(time+1501);eq(document.getElementById('next').disabled,false,'explicit next unlocked');key('Space');eq(exec('state'),'done','space does not auto-advance');
visible(false);tick(time+60000);visible(true);tick(time+1);eq(exec('state'),'done','hidden time does not expire results');
document.getElementById('choices').children[1].onclick();document.getElementById('next').onclick();eq(exec('incoming'),'Beat my score!','preset handoff preserved');tick(time+3000);
eq(document.getElementById('mine').textContent,'—','current round unplayed');eq(document.getElementById('theirs').textContent,'994','previous round points');
time=exec('started')+exec('course[round]');exec('hit(performance.now())');eq(document.getElementById('mine').textContent,'1,010','current round score');eq(document.getElementById('lead').textContent,'+16 AHEAD','cumulative gap R1');tick(time+2500);
eq(document.getElementById('theirs').textContent,'1,005','previous R2 only');time=exec('started')+exec('course[round]')+11;exec('hit(performance.now())');eq(document.getElementById('mine').textContent,'989','current R2 only');eq(document.getElementById('lead').textContent,'TIED','cumulative tie');
tick(time+1500);tick(exec('started')+10000);eq(val('rows[2]'),{ms:null,base:0,bonus:0,points:0},'timeout score');eq(exec('reporting.enabled'),true,'telemetry remains bound');
eq(packets.length,13,'all scored rounds reported exactly once');
document.getElementById('pauseRun').onclick();eq(exec('panel'),'quit','button pauses result');document.getElementById('confirm').onclick();eq(exec('state'),'home','confirmed abandonment');eq(exec('board.runs'),1,'abandoned run does not enter leaderboard');
exec('start()');tick(time+1000);const countStart=exec('countdown');visible(false);tick(time+19000);visible(true);exec('closePanel()');eq(exec('countdown'),countStart+19000,'countdown hidden time excluded');tick(exec('countdown')+1999);eq(exec('state'),'count','countdown remains active');tick(exec('countdown')+3000);eq(exec('state'),'play','countdown resumes');
for(let i=0;i<10;i++){time=exec('started')+exec('course[round]');exec('hit(performance.now())');tick(time+2500)}
eq(exec('total(previous)'),10100,'maximum unchanged');eq(exec('board.top[0].score'),10100,'leaderboard ranked');
const idle=exec('doneAt');tick(idle+29999);eq(exec('state'),'done','visible idle result retained');tick(idle+30000);eq(exec('state'),'home','deliberate booth idle reset retained');
// Production pause control: actual registered click and key handlers; simulated DOM/clock.
const pause=document.getElementById('pauseRun'), hint=document.getElementById('hint');
eq(fs.readFileSync('src/index.html','utf8').includes('>Pause (Esc)</button>'),true,'single labelled control');
eq(pause.hidden,true,'home pause hidden');eq(hint.hidden,false,'home hints restored');
exec('start()');tick(time+1000);eq(pause.hidden,false,'count pause visible');eq(hint.hidden,true,'redundant run hint hidden');
const countBefore=exec('countdown');
pause.onclick();eq(exec('panel'),'quit','button opens pause');eq(document.getElementById('panelTitle').textContent,'RUN PAUSED','pause heading');
eq(document.getElementById('close').textContent,'Resume','resume label');eq(document.getElementById('confirm').textContent,'End Run','end label');
tick(time+20000);eq(exec('state'),'count','pause freezes countdown');
document.getElementById('close').onclick();eq(exec('countdown'),countBefore+20000,'resume excludes pause time');
tick(exec('countdown')+3000);eq(exec('state'),'play','count resumes');
const playBefore=exec('started');key('Escape');eq(exec('panel'),'quit','Escape same panel');
tick(time+15000);exec('hit(performance.now())');eq(exec('rows.length'),0,'paused input cannot score');
key('Escape');eq(exec('panel'),null,'Escape resumes');eq(exec('started'),playBefore+15000,'play pause excludes elapsed time');
time=exec('started')+exec('course[round]');exec('hit(performance.now())');eq(val('rows[0]'),{ms:0,base:1000,bonus:10,points:1010},'perfect score after pause');
pause.onclick();const resultBefore=exec('shown');tick(time+19000);eq(exec('state'),'result','paused reveal cannot skip');document.getElementById('close').onclick();eq(exec('shown'),resultBefore+19000,'resumed reveal keeps dwell');
tick(exec('shown')+2500);eq(exec('round'),1,'handoff to next round after pause');
pause.onclick();document.getElementById('confirm').onclick();eq(exec('state'),'home','End Run returns to menu');eq(exec('board.runs'),2,'End Run preserves completed leaderboard');eq(pause.hidden,true,'no pause on menu');
console.log('PASS',checks,'state-machine and real Canvas pixel-copy assertions (DOM and clock simulated).');
