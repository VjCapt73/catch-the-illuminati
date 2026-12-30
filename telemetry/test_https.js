// Private TLS transport regression. Does not contact Google or write a Sheet.
const fs=require('node:fs'),https=require('node:https'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [keyPath,certPath]=process.argv.slice(2),key=fs.readFileSync(keyPath),cert=fs.readFileSync(certPath);
const source=fs.readFileSync('src/telemetry.js','utf8'),html=fs.readFileSync('Catch_The_Illuminati_QA.html');
const receiver=vm.createContext({});vm.runInContext(fs.readFileSync('telemetry/Code.gs','utf8')+';this.checkPacket=valid;',receiver);
let received=[],attempts=[],assertions=0;
function eq(a,b,msg){assert.deepEqual(a,b,msg);assertions++}
const serve=handler=>new Promise((resolve,reject)=>{const s=https.createServer({key,cert},handler);s.on('error',reject);s.listen(0,'127.0.0.1',()=>resolve(s))});
const request=(port,options={})=>new Promise((resolve,reject)=>{let r=https.request({host:'127.0.0.1',port,path:options.path||'/',method:options.method||'GET',headers:options.headers||{},ca:cert},res=>{let buf=[];res.on('data',b=>buf.push(b));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(buf)}))});r.on('error',reject);r.end(options.body)});
const wait=()=>new Promise(r=>setTimeout(r,40));
(async()=>{
 const front=await serve((req,res)=>{res.setHeader('Content-Type','text/html');res.end(html)});
 const back=await serve((req,res)=>{let b='';req.on('data',c=>b+=c);req.on('end',()=>{let packet;try{packet=JSON.parse(b)}catch{}
  received.push({packet,contentType:req.headers['content-type'],cookie:req.headers.cookie,referer:req.headers.referer,valid:receiver.checkPacket(packet)});
  res.writeHead(200,{'Content-Type':'text/plain'});res.end('ok')
 })});
 try {
  const page=await request(front.address().port);eq(page.body.equals(html),true,'trusted local TLS served exact production build');
  const handlers={},dh={},toggle={setAttribute(){}},label={},notice={hidden:false,querySelector:s=>s.includes('Toggle')?toggle:label};
  let failFirst=true;
  const document={hidden:false,getElementById:()=>null,querySelectorAll:s=>s.includes('Toggle')?[toggle]:[notice],addEventListener:(s,f)=>dh[s]=f};
  const window={navigator:{onLine:true},addEventListener:(s,f)=>handlers[s]=f};
  // Location & touch are emulated, transport is a real authenticated TLS request.
  // The production endpoint is redirected exclusively inside this synthetic harness.
  const context=vm.createContext({document,window,location:{protocol:'https:'},touch:()=>true,crypto:{getRandomValues:crypto.webcrypto.getRandomValues.bind(crypto.webcrypto)},fetch:(url,opts)=>{
    attempts.push(opts);
    if(failFirst){failFirst=false;return Promise.reject(Error('simulated mobile keepalive rejection'))}
    return request(back.address().port,{path:'/exec',method:opts.method,headers:opts.headers,body:opts.body})
  }});
  vm.runInContext(source+';reporting.bind();',context);
  const run=s=>vm.runInContext(s,context);
  eq(notice.hidden,false,'HTTPS notice visible');run("reporting.start();for(const target of [3500,2500,4000,3000,4500,2500,3500,4500,3000,4000])reporting.round({ms:0,base:1000,bonus:10,points:1010},null,target);reporting.finish('complete')");
  for(let i=0;i<25&&received.length===0;i++)await wait();
  eq(attempts.length,2,'one retry');eq(attempts[0].keepalive,true,'first uses keepalive');eq(attempts[1].keepalive,false,'fallback uses ordinary fetch');
  eq(attempts[0].body,attempts[1].body,'same stable payload ID');eq(attempts[1].credentials,'omit','no credentials requested');eq(attempts[1].referrerPolicy,'no-referrer','no referrer requested');eq(attempts[1].mode,'no-cors','simple cross-origin request mode');
  eq(received.length,1,'one actual TLS arrival');eq(received[0].valid,true,'exact deployed validator accepts');eq(received[0].packet.device,'touch','touch category');eq(received[0].packet.status,'complete','ten-round complete');eq(received[0].packet.rounds.reduce((n,r)=>n+r.score,0),10100,'unchanged scoring');eq(received[0].cookie,undefined,'no cookie sent');eq(received[0].referer,undefined,'no referrer sent');
  // If offline during retry, opt-out cancels queued data before reconnect.
  failFirst=true;window.navigator.onLine=false;run("reporting.start();reporting.finish('abandoned')");await wait();const count=attempts.length;toggle.onclick();window.navigator.onLine=true;handlers.online();await wait();eq(attempts.length,count,'opt-out cancels pending retry');
  run("reporting.start();reporting.finish('abandoned')");await wait();eq(received.length,1,'opt-out produces no new arrival');
  toggle.onclick();run("reporting.start();reporting.round({ms:8,base:992,bonus:0,points:992},-13,3500)");handlers.pagehide();
  for(let i=0;i<25&&received.length<2;i++)await wait();
  eq(received.length,2,'abandoned report arrives');eq(received[1].valid,true,'abandoned passes validator');eq(received[1].packet.rounds[0].gap,-13,'cumulative gap retained');eq(received[1].packet.rounds[0].reveal,'glimpse','glimpse retained');
  console.log('PASS',assertions,'TLS transport + validator assertions (mobile/browser APIs emulated; no Google endpoint contact).');
 }finally{front.close();back.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
