'use strict';
const $=id=>document.getElementById(id), TAU=Math.PI*2;
const world=$('world').getContext('2d'), fx=$('fx').getContext('2d');
const mint='#65fff0', fire='#ff946e', paper='#fff5de';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=19871;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function line(c,x,y,a,b,color,width=1){
  c.beginPath(); c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color==='#fff'?'#ffffff00':color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function grad(c,y0,y1,stops){
  const g=c.createLinearGradient(0,y0,0,y1);
  for(const [p,col] of stops)g.addColorStop(p,col);return g
}
function shape(c,pts,fill){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
  c.closePath();c.fillStyle=fill;c.fill();
}
// The stonework, celestial dial, dust and reflections are cached on the world canvas.
function paint(){
 const c=world;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 function circle(x,y,r,col,w=1){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 rect(0,0,1280,720,grad(c,0,475,[[0,'#050925'],[.34,'#18103f'],[.65,'#462275'],[.85,'#985180'],[1,'#e2a45e']]));
 for(let i=0;i<160;i++){
   const x=rand()*1280,y=120+rand()*207+Math.cos(x/152)*54;
   glow(c,x,y,rand()*134+20,i%3?'#583bba13':'#9976ff1a')
 }
 for(let i=0;i<1300;i++){
  const x=rand()*1280,y=rand()*420,r=rand()**5;
  rect(x,y,r*1.6+.55,r*1.6+.55,'rgba(255,231,199,'+(.16+rand()*.65)+')');
  if(r>.93){glow(c,x,y,10,'#ffcb8660');line(c,x-4,y,x+4,y,'#fff0c590');line(c,x,y-6,x,y+6,'#fff0c5ba')}
 }
 glow(c,640,401,310,'#ffa53b7a');
 c.save();c.translate(640,379);
 for(const r of [138,151,156,248,252,277,361,369,470])circle(0,0,r,'#fdd79437',r===151?2:1);
 for(let i=0;i<180;i++){
  c.rotate(TAU/180);line(c,255,0,i%5?261:273,0,'#f9cb8766',i%5?1:2);
  if(i%15===0){circle(369,0,5,'#f6d2849c');line(c,282,0,362,0,'#f9cb873a')}
 }
 c.restore();
 for(let i=0;i<100;i++){
   let x=rand()*1280,y=305+rand()*145;
   shape(c,[[x-110,y],[x-30,y-rand()*3],[x+rand()*230,y],[x,y+1]],'#ffe7b41c')
 }
 function pyramid(x,y,h,w,dir,near){
  c.save();c.translate(x,y-h);c.scale(dir,1);
  const k=w*.22;
  const face=grad(c,0,h,[[0,near?'#915a67':'#895282'],[.5,near?'#48295e':'#603577'],[1,near?'#181337':'#462253']]);
  shape(c,[[-w, h],[0,0],[k,h]],near?'#0c0c2d':'#342059');
  shape(c,[[0,0],[k,h],[w,h]],face);
  const n=near?41:23;
  for(let j=1;j<=n;j++){
    const t=j/n,l=k*t,r=w*t,b=h*t;
    line(c,-r,b,l,b,'#9275c426',1);line(c,l,b,r,b,'#ffc38348',1);
    for(let z=l+rand()*18;z<r-4;z+=11+rand()*12)line(c,z,b,z-3,b-h/n,'#2b103153',1);
    if(j%7===0)line(c,l,b,r,b,'#ffbe7d5a',1.6)
  }
  line(c,0,0,w,h,'#ffcd84b8',1.6);line(c,0,0,k,h,'#ffdc858e',1);
  line(c,0,0,-w,h,'#9574d891',1);
  const cap=.135;
  shape(c,[[0,0],[-w*cap,h*cap],[w*cap,h*cap]],grad(c,0,h*cap,[[0,'#fffaac'],[.52,'#dc9742'],[1,'#784327']]));
  shape(c,[[0,0],[k*cap,h*cap],[w*cap,h*cap]],'#ffdf88');
  line(c,-w*cap,h*cap,w*cap,h*cap,'#fff1ba',1.5);
  glow(c,0,0,near?66:23,'#ffb23d8c');glow(c,0,0,12,'#ffffcd');
  if(near){
   line(c,0,-82,0,43,'#fff5b869');line(c,-29,0,29,0,'#ffe090a8');
   for(const r of [47,51,74])circle(0,0,r,'#ebbd644d');
   for(let i=0;i<36;i++){c.rotate(TAU/36);line(c,53,0,i%3?58:69,0,'#ffd57f75')}
  }
  c.restore()
 }
 for(let s of [-1,1]){
  pyramid(640+s*190,474,117,152,-s,false);
  pyramid(640+s*285,470,163,201,-s,false);
  pyramid(640+s*453,472,251,313,-s,true)
 }
 // Receding terraces, a gilded processional causeway and flame-lit obelisks.
 rect(0,467,1280,253,grad(c,467,720,[[0,'#452750'],[.28,'#1c1540'],[1,'#030922']]));
 for(let i=0;i<1300;i++){
  const x=rand()*1280,y=rand()**2*208;
  line(c,x,468+y,x+rand()*(12+y*.22),468+y,Math.abs(x-640)<rand()*128?'#ffcf7839':'#bb8cf824')
 }
 for(let side=0;side<2;side++){
   c.save();if(side){c.translate(1280,0);c.scale(-1,1)}
   for(let i=0;i<4;i++){
     let x=490-i*93,y=461+i*39;
     shape(c,[[0,y-32],[x,y],[x-18,y+28],[0,y+105]],i%2?'#0b0b26':'#151131');
     line(c,0,y-32,x,y,'#e6a95290',2);
     for(let j=0;j<14;j++)rect(x-22*j,y-2*j-5,18,5,'#181130');
   }
   for(let j=0;j<4;j++){
    let x=442-106*j-7*j*j,y=474+7*j*j+12*j,h=44+8*j+7*j*j,w=h*.106;
    shape(c,[[x-w,y],[x-w*.7,y-h],[x,y-h-w*2],[x+w*.7,y-h],[x+w,y]],'#070924');
    line(c,x+w*.7,y-h,x+w,y,'#d79854',1.5);
    for(let z=0;z<5;z++)line(c,x-w*.5,y-h+7+z*5,x+w*.5,y-h+7+z*5,'#e5af5d80');
    glow(c,x,y-h,32,'#ff92137a');glow(c,x,y-h,10,'#ffe88bdb');
    shape(c,[[x-3,y-h],[x,y-h-11],[x+3,y-h]],'#fff6b1')
   }
   for(let j=0;j<3;j++)line(c,580-j*9,468,90-j*59,720,'#d8904f73',j===1?3:1);
   c.restore()
 }
 rect(0,477,1280,243,grad(c,477,720,[[0,'#06072200'],[1,'#050621ed']]));
 glow(c,640,370,212,'#34184466')
}
paint();
const sparks=Array.from({length:48},()=>[rand(),rand(),rand()]);
function ring(c,x,y,r,col,angle,dir,trail){
 c.save(); c.translate(x,y);
 if(trail){
   const fade=c.createLinearGradient(0,0,-dir*175,0);fade.addColorStop(0,col+'aa');fade.addColorStop(1,col+'00');
   for(let j=-2;j<=2;j++){
     const off=r*j*.34;line(c,0,off,-dir*(125+35*Math.cos(j*3+angle)),off,fade,j?1:2)
   }
 }
 glow(c,0,0,r*1.48,col+'3c');
 c.lineCap='round';
 function arc(rad,a,b,w,ink){
   c.beginPath();c.arc(0,0,rad,a,b);c.lineWidth=w;c.strokeStyle=ink;c.stroke()
 }
 arc(r,0,TAU,17,col+'22');arc(r,0,TAU,10,col+'70');arc(r,0,TAU,6,col);
 arc(r-3,0,TAU,1.3,'#fffdf5cc');
 for(let i=0;i<3;i++){
   const a=angle+TAU*i/3;
   arc(r+10,a,a+.97,2,col+'bc');arc(r+10,a+1.13,a+1.18,3,col);
   arc(r-10,-a,-a+.32,1.6,col+'9c')
 }
 arc(r,angle,angle+.51,3,'#fff6d9');
 const px=r*Math.cos(angle),py=r*Math.sin(angle);glow(c,px,py,21,col);glow(c,px,py,9,'#fff');
 c.restore()
}
// Rotating geometry never changes the scoring center.
function triangle(c,x,y,r,t){
 c.save();c.translate(x,y);
 const tail=c.createLinearGradient(0,0,170,0);tail.addColorStop(0,'#ff9052aa');tail.addColorStop(1,'#ff905200');
 for(let i=-2;i<=2;i++)line(c,0,i*11,150+18*Math.sin(t*2+i),i*11,tail,i?1:2);
 glow(c,0,0,r*1.65,'#ff9d3274');
 c.rotate(t*1.07);c.lineJoin='round';
 // Centroid at the timing point. Each vertex is r from the center.
 function cut(w){
   const h=w*Math.sqrt(3)/2;
   c.beginPath();c.moveTo(0,-w);c.lineTo(h,w/2);c.lineTo(-h,w/2);c.closePath()
 }
 cut(r);c.fillStyle='#bc372c33';c.fill();
 for(const [width,color] of [[16,'#ff5b391a'],[9,'#ffad3788'],[5,'#ffac4b'],[2,'#fff3b7']]){
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 cut(r-12);c.strokeStyle='#ffc98dbb';c.lineWidth=1.4;c.stroke();
 for(let i=0;i<3;i++){
   glow(c,0,-r,10,'#ffdc91aa');
   c.rotate(TAU/3)
 }
 c.beginPath();c.arc(0,0,2.4,0,TAU);c.fillStyle='#ffefd0';c.fill();
 c.restore()
}
function emblem(c,open,time){
 c.save();c.scale(1,Math.max(.035,open));
 c.beginPath();c.moveTo(-66,0);c.bezierCurveTo(-26,-40,26,-40,66,0);
 c.bezierCurveTo(26,40,-26,40,-66,0);c.closePath();
 c.fillStyle='#ffedb8';c.fill();c.lineWidth=3;c.strokeStyle='#ffb465';c.stroke();
 c.clip();c.translate(6*Math.sin(time*5),0);
 function circle(r,col){c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=col;c.fill()}
 circle(30,'#16102b');circle(26,'#15857e');
 for(let i=0;i<48;i++){
   c.rotate(TAU/48);line(c,0,13,0,21+3*Math.sin(i*7),i%2?'#54ffe8':'#c0ffed',1.2)
 }
 circle(14,'#091329');glow(c,0,0,13,'#20114c');
 c.translate(-7,-9);circle(4,'#fffde2');c.translate(15,15);circle(1.7,'#fff');
 c.restore()
}
function seal(c,openness,t,large){
 const gold='#ffd28b';
 c.save();c.lineJoin='round';
 if(large){
   for(let j=0;j<72;j++){
     const a=j*TAU/72+t*.13, x=Math.cos(a),y=Math.sin(a),len=112+(j%3===0?19:5)+Math.sin(j*5+t*8)*4;
     line(c,101*x,101*y,len*x,len*y,j%3===0?'#ffc575dd':'#ffb58566',j%3===0?2:1)
   }
   c.beginPath();c.arc(0,0,96,0,TAU);c.strokeStyle='#ffd28b77';c.lineWidth=1;c.stroke()
 }
 c.beginPath();c.moveTo(0,-112);c.lineTo(107,65);c.lineTo(-107,65);c.closePath();
 c.fillStyle='#110d29f5';c.fill();c.strokeStyle=gold;c.lineWidth=3.5;c.stroke();
 c.beginPath();c.moveTo(0,-94);c.lineTo(91,56);c.lineTo(-91,56);c.closePath();c.lineWidth=1;c.stroke();
 glow(c,0,7,74,'#ff974330');c.translate(0,7);emblem(c,openness,t);
 c.restore()
}
// The particles are a fixed set. Their position depends only on elapsed time.
const splinters=Array.from({length:148},(_,i)=>{
 const a=i*2.399963+rand()*.19;
 return [Math.cos(a),Math.sin(a),rand(),rand(),rand()]
});
function blast(c,age){
 if(age<=0||age>=1||reduced)return;
 const p=1-(1-age)**3, fade=(1-age)**1.45;
 c.save();c.translate(640,266);
 c.globalCompositeOperation='lighter';
 c.globalAlpha=.86*fade;
 glow(c,0,0,370,'#ed972c86');
 for(let j=0;j<3;j++){
   const u=age-j*.072;
   if(u<0)continue;
   const r=74+(1-(1-u)**3)*550;
   c.beginPath();c.ellipse(0,0,r,r*.39,0,0,TAU);
   c.strokeStyle=j?'#ffab4680':'#ffdf7e';
   c.lineWidth=(1-u)*(j?3:6);c.stroke();
   c.lineWidth=19;c.strokeStyle='#ff861828';c.stroke()
 }
 for(const [dx,dy,v,w,k] of splinters){
   const radius=64+p*(142+477*v);
   const x=dx*radius,y=dy*radius*.47+age*age*74;
   const len=3+(1-p)*89*w+7*k;
   c.globalAlpha=fade*(.42+.58*w);
   const tint=v>.6?'#fff6ce':v>.17?'#ffbd4f':'#fffbe5';
   line(c,x,y,x-dx*len,y-dy*len*.47,tint,.9+w*2.3);
   if(k>.6){
     c.save();c.translate(x,y);c.rotate(8*age*w+v*TAU);
     shape(c,[[-3,0],[0,-2],[6+w*7,0],[0,2]],tint);c.restore()
   }
 }
 c.globalAlpha=fade*.86;
 for(const d of [-1,1]){
   const g=c.createLinearGradient(0,0,620*d,0);
   g.addColorStop(0,'#fff4be');g.addColorStop(1,'#ea940000');
   line(c,0,0,620*d,0,g,4);line(c,0,-5,580*d,-5,g,1)
 }
 c.restore()
}
function impact(c,t){
 if(t<0)return;
 const k=reduced?0:Math.max(0,1-t/.155)**3;
 const recoil=reduced?0:Math.sin(t*47)*Math.exp(-12*t);
 c.save();c.translate(640+recoil*9,391-8*k+6*recoil);c.scale(1+.94*k-.074*recoil,1+.55*k+.105*recoil);
 c.textAlign='center';c.textBaseline='middle';c.font='52px Display, sans-serif';c.lineJoin='round';
 const words="I'M WATCHING YOU",wide=c.measureText(words).width/2;
 for(const s of [-1,1]){
   const x=s*(wide+26);
   line(c,x,0,x+98*s,0,'#ffc550',2);
   line(c,x+11*s,5,x+69*s,5,'#f0ae526e',1);
   shape(c,[[x-6,0],[x,-5],[x+6,0],[x,5]],'#ffe9ab')
 }
 c.strokeStyle='#130c22';c.lineWidth=9;c.strokeText(words,0,0);
 c.fillStyle='#98481e';c.fillText(words,0,4);
 c.fillStyle=grad(c,-19,20,[[0,'#fffce5'],[.46,'#ffe393'],[.5,'#ffb34c'],[1,'#ffde88']]);
 c.fillText(words,0,0);
 c.restore()
}
function reveal(c,now,full){
 const age=Math.max(0,(now-shown)/1000),duration=full?2.49:.94;
 if(age>=duration)return;
 const ease=x=>Math.min(1,Math.max(0,x));
 const alpha=Math.min(ease(age/.085),ease((duration-age)/.12));
 const open=reduced?1:Math.min(ease((age-.035)/(full ? .28:.15)),ease((duration-.025-age)/.18));
 c.save();c.globalAlpha=alpha;
 c.fillStyle=grad(c,137,435,[[0,'#10082000'],[.12,'#0c061dfc'],[.85,'#11091ffa'],[1,'#0d092100']]);
 c.fillRect(0,137,1280,298);
 const y=full?262:286;
 glow(c,640,y,280,full?'#ff955b69':'#49e3cf45');
 const q=age-.50;
 if(full)blast(c,q);
 c.save();c.translate(640,y);
 const pulse=(full&&!reduced&&q>=0) ? .16*Math.exp(-8*q)*Math.sin(q*24):0;
 const size=(full ? .92:.68)*(reduced?1:.74+.26*Math.sin(ease(age/.31)*Math.PI/2)+pulse);
 c.scale(size,size);seal(c,open,reduced?0:age,full);
 if(full&&q>0){
   const light=ease(1-q/.42);
   glow(c,0,7,50,'#ffcc5635');
   if(!reduced){c.globalAlpha=light;glow(c,0,7,71,'#fffdebaf')}
 }
 c.restore();
 if(full)impact(c,q);
 c.restore()
}
function scene(time){
 const c=fx,t=reduced?0:time/1000;
 c.clearRect(0,0,1280,720);
 const active=state==='play'||state==='result';
 if(active){
   c.fillStyle='#070920b5';c.fillRect(0,0,1280,720);
   c.fillStyle=grad(c,328,480,[[0,'#0a081c00'],[1,'#0a081cdb']]);c.fillRect(0,328,1280,392)
 }
 if(state==='home'||active){
   for(const [u,v,q] of sparks){
     const x=u*1280, y=450-(v*255+t*(6+q*13))%255;
     c.globalAlpha=.25+.22*Math.cos(5*t+u*86);c.fillStyle=q>.5?'#fff5bc':'#ffa27b';
     c.fillRect(x,y,1.6+q*1.6,1.6+q*1.6)
   }
   c.globalAlpha=1
 }
 if(state==='home'){
   const d=68+Math.sin(t*1.6)*25;
   ring(c,640-d,386,62,mint,t*1.45,1,true);
   triangle(c,640+d,386,37,t);
   c.save();c.translate(640,48);c.scale(.215,.215);c.globalAlpha=.84;seal(c,1,0,false);c.restore();
   glow(c,640,386,42,'#fffcdc5e')
 }
 if(active){
   const y=289;
   line(c,100,y,1180,y,'#fff7da50',1.5);
   for(let j=-22;j<=22;j++){
     const h=j%5?3:7;line(c,640+j*24,y-h,640+j*24,y+h,'#fff7da63',1.4)
   }
   for(const s of [-1,1])shape(c,[[630,y+s*106],[650,y+s*106],[640,y+s*94]],paper);
   const elapsed=state==='play'?Math.max(0,time-started):frozen;
   const off=454*Math.max(-1,1-elapsed/course[round]);
   ring(c,640-off,y,72,mint,t*2,1,true);
   triangle(c,640+off,y,42,t);
   if(state==='result'&&!reduced&&rows.at(-1).base<990&&rows.at(-1).points>0){
     const p=Math.min(1,Math.max(0,(time-shown)/720));
     c.globalAlpha=(1-p)**2;
     for(let i=0;i<36;i++){
       const a=TAU*i/36,rad=(1-(1-p)**3)*(90+110*Math.sin(i*35)**2);
       line(c,640+Math.cos(a)*rad,y+Math.sin(a)*rad,640+Math.cos(a)*(rad+9),y+Math.sin(a)*(rad+9),i%2?mint:paper,2.5)
     }c.globalAlpha=1
   }
 }
 if(state==='result'&&rows.at(-1).base>=990)reveal(c,time,rows.at(-1).bonus>0)
}
