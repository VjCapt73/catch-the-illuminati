// Run from repository root: node telemetry/validate.js
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const sandbox={};vm.createContext(sandbox);vm.runInContext(fs.readFileSync('telemetry/Code.gs','utf8'),sandbox);
const sample={v:1,id:'12345678-1234-4123-8123-123456789abc',run:1,device:'touch',status:'abandoned',rounds:[{target:3500,ms:-5,score:1005,gap:null,reveal:'full'}]};
assert(sandbox.valid(sample));
for(const [key,value] of [['email','example@example.com'],['id','name'],['status','complete'],['device','iPhone 17'],['run',0]]){
 const p=structuredClone(sample);p[key]=value;assert(!sandbox.valid(p),key);
}
for(const [key,value] of [['ms',-9000],['score',1000],['gap',9999],['reveal','none'],['target',1],['name','sample']]){
 const p=structuredClone(sample);p.rounds[0][key]=value;assert(!sandbox.valid(p),key);
}
assert(sandbox.valid({...sample,rounds:[]}));
console.log('13 validation checks passed');
