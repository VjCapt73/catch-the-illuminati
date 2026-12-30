const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/telemetry.js','utf8');
const receiver=fs.readFileSync('telemetry/Code.gs','utf8');
const fake='https://script.google.com/macros/s/SYNTHETIC_TEST/exec';
const course=[3500,2500,4000,3000,4500,2500,3500,4500,3000,4000];
const server=vm.createContext({});
vm.runInContext(receiver+';this.validator=valid;',server);
function create({protocol='https:',touch=false,fail=false,noCrypto=false}={}) {
 const received=[],handlers={},els=Array.from({length:2},()=>{const toggle={setAttribute(){}};const label={};return {toggle,label,hidden:false,querySelector(s){return s.includes('Toggle')?toggle:label}}});
 const env=vm.createContext({location:{protocol},crypto:noCrypto?{}:require('node:crypto').webcrypto,touch:()=>touch,fetch:(url,opts)=>{if(fail)throw Error('offline');received.push({url,...opts});return Promise.resolve()},document:{getElementById:()=>null,querySelectorAll(s){return s.includes('Toggle')?els.map(e=>e.toggle):els}},window:{addEventListener(e,f){handlers[e]=f}}});
 const code=source.replace(/const endpoint = '[^']+';/,"const endpoint = '"+fake+"';");
 vm.runInContext(code+';reporting.bind();',env);
 const exec=s=>vm.runInContext(s,env);
 return {received,handlers,els,exec};
}
function packet(r,n){const p=JSON.parse(r.received[n].body);assert(server.validator(p),JSON.stringify(p));return p}
const a=create();
assert(a.els.every(e=>!e.hidden));
a.exec("reporting.start();reporting.round({ms:-5,base:995,bonus:10,points:1005},null,3500);reporting.finish('abandoned');reporting.finish('abandoned')");
assert.equal(a.received.length,1);
assert.equal(packet(a,0).rounds[0].reveal,'full');assert.equal(packet(a,0).rounds[0].ms,-5);
assert.equal(a.received[0].credentials,'omit');assert.equal(a.received[0].referrerPolicy,'no-referrer');
a.exec("reporting.start();reporting.round({ms:8,base:992,bonus:0,points:992},-13,3500);");a.handlers.pagehide();
assert.equal(a.received.length,2);assert.equal(packet(a,1).rounds[0].gap,-13);
a.els[1].toggle.onclick();a.exec("reporting.start();reporting.finish('abandoned')");assert.equal(a.received.length,2);
assert(a.els.every(e=>e.toggle.textContent==='Turn on'));
a.els[0].toggle.onclick();
a.exec("reporting.start();for(const target of "+JSON.stringify(course)+")reporting.round({ms:0,base:1000,bonus:10,points:1010},null,target);reporting.finish('complete')");
assert.equal(a.received.length,3);const full=packet(a,2);assert.equal(full.status,'complete');assert.equal(full.rounds.reduce((s,r)=>s+r.score,0),10100);
a.exec("reporting.start();reporting.round({ms:null,base:0,bonus:0,points:0},null,3500);reporting.finish('abandoned')");assert.equal(packet(a,3).rounds[0].ms,null);
const local=create({protocol:'file:'});local.exec("reporting.start();reporting.finish('abandoned')");assert.equal(local.received.length,0);assert(local.els.every(e=>e.hidden));
const phone=create({touch:true});phone.exec("reporting.start();reporting.finish('abandoned')");assert.equal(phone.received.length,1);const p=packet(phone,0);assert.match(p.id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);assert.equal(p.run,1);assert.equal(p.device,'touch');assert(phone.els.every(e=>e.label.textContent==='Sends timing and scores to our private Google sheet to balance difficulty. No names.'));
for(const protocol of ['http:','content:']){const c=create({protocol,touch:true});c.exec("reporting.start();reporting.finish('abandoned')");assert.equal(c.received.length,0);assert(c.els.every(e=>e.hidden));}
phone.exec("reporting.start();reporting.round({ms:0,base:1000,bonus:10,points:1010},null,3500)");phone.els[0].toggle.onclick();phone.els[1].toggle.onclick();phone.exec("reporting.finish('abandoned')");assert.equal(phone.received.length,1);
const offline=create({fail:true});assert.doesNotThrow(()=>offline.exec("reporting.start();reporting.finish('abandoned')"));
const noCrypto=create({noCrypto:true});assert.doesNotThrow(()=>noCrypto.exec("reporting.start();reporting.finish('abandoned')"));assert.equal(noCrypto.received.length,0);
console.log('PASS: client/receiver compatibility, ten-round 10,100 max, full/glimpse, gap, timeout, repeat finish, opt-out, unload, HTTPS-only production, normal UUID and ordinal, mid-run opt-out, touch, offline and crypto failure isolation.');
