/* Arena: fights on platforms. Damage makes you fly farther; out of the picture means one life less.
   Everybody, you and the bots, lives by the same rules and gets the same buttons. */
let AR=null;
const AH=216,GRV=780,FALL=265,JV=262,BLX=345,BLT=-285,BLB=185;
/* a move: su start, ac active, re rest, d damage, kb push, kg how much damage adds to the push, a angle, x y r where it hits */
const M_=(su,ac,re,d,kb,kg,a,x,y,r,o={})=>({su,ac,re,d,kb,kg,a,x,y,r,...o});
const LMV={n1:M_(.07,.06,.11,4,55,.15,55,13,-9,9,{ch:'n2'}),n2:M_(.06,.06,.12,4,60,.15,60,14,-9,9,{ch:'n3'}),n3:M_(.08,.08,.24,6,125,1.35,40,15,-9,12),
 s:M_(.1,.08,.2,7,120,1.25,30,17,-8,10,{mv:170}),u:M_(.09,.1,.2,7,150,1.15,84,4,-22,12),d:M_(.09,.08,.2,6,135,.5,74,15,-3,9),
 an:M_(.07,.12,.16,6,105,1,48,9,-8,12),as:M_(.09,.09,.18,7,115,1.3,28,15,-8,10),au:M_(.08,.1,.18,7,140,1.2,86,2,-23,12),ad:M_(.14,.14,.24,9,115,2,-78,1,3,11)};
const UPS=(o={})=>M_(.07,.24,.22,10,150,1.9,80,3,-14,13,{up:-345,mv:60,...o});
/* fighters: s speed, w weight, p power, j air jumps, K size, and three signs of their own. k is what the sign does */
const FT_={
cat:{n:'Null',s:1,w:1.02,p:1.0,j:2,K:1.25,S:{s:M_(.15,.1,.3,14,150,3.1,34,20,-9,14,{n:'Cut',mv:260,fx:'cut'}),u:UPS({n:'Exponent'}),d:M_(.14,.2,.28,12,140,2.7,62,0,-7,24,{n:'Modulo',fx:'spin'})},U:'rain',un:'Overflow'},
hare:{n:'Zeno',s:1.24,w:1.0,p:1.17,j:2,K:.86,S:{s:M_(.09,.3,.2,4.5,60,1.2,35,10,-8,13,{n:'Half, half, half',mv:380,mh:3,last:3.8,fx:'dash'}),u:UPS({n:'Limit up',up:-375}),d:M_(.12,.24,.26,4,70,1,72,0,-3,17,{n:'1/2 + 1/4 + 1/8',mh:3,last:3,fx:'spin'})},U:'dash',un:'Infinite steps'},
wolf:{n:'Fork',s:1.08,w:0.9,p:0.82,j:2,K:.86,S:{s:M_(.18,.05,.32,0,0,0,0,0,0,0,{n:'fork()',pr:{k:'wolf',vx:270,vy:0,r:11,t:.75,d:12,kb:150,kg:2.7,a:35}}),u:UPS({n:'Child process'}),d:M_(.17,.16,.32,11,170,2.6,50,0,-8,30,{n:'Howl',fx:'ring'})},U:'pack',un:'Fork bomb'},
owl:{n:'Log',s:.98,w:0.87,p:0.93,j:4,K:.8,S:{s:M_(.2,.05,.32,0,0,0,0,0,0,0,{n:'Search',pr:{k:'half',vx:330,vy:0,r:7,t:.9,d:11,kb:130,kg:2.7,a:32,home:1.2}}),u:UPS({n:'log n',up:-330}),d:M_(.13,.14,.26,12,130,2.7,-60,4,2,15,{n:'Halve',fx:'cut',air:1})},U:'beam',un:'Binary beam'},
fox:{n:'Goto',s:1.14,w:0.99,p:1.05,j:2,K:.84,S:{s:M_(.27,.08,.36,11,130,2.3,36,15,-9,13,{n:'goto',tp:1,fx:'cut'}),u:UPS({n:'goto up',up:-300,blink:44}),d:M_(.14,.05,.26,0,0,0,0,0,0,0,{n:'label:',pr:{k:'trap',vx:0,vy:60,g:500,r:11,t:7,d:11,kb:190,kg:2,a:80,arm:.5}})},U:'dash',un:'Spaghetti code'},
deer:{n:'Phi',s:1.04,w:1.05,p:1.12,j:2,K:.72,S:{s:M_(.15,.14,.28,15,165,3.2,42,19,-12,15,{n:'Antlers',mv:210}),u:UPS({n:'Golden jump',up:-365}),d:M_(.15,.05,.3,0,0,0,0,0,0,0,{n:'Phyllotaxis',pr:{k:'leaf',n:6,vx:130,r:6,t:.95,d:5,kb:95,kg:1.1,a:60,ring:1}})},U:'rain',un:'Golden rain'},
tort:{n:'Lim',s:0.86,w:1.53,p:1.29,j:2,K:.95,S:{s:M_(.2,.42,.3,13,150,2.8,38,2,-9,14,{n:'Shell',mv:250,fx:'ball',arm:1}),u:UPS({n:'Upper limit',up:-335}),d:M_(.05,.38,.24,0,0,0,0,0,0,0,{n:'Epsilon',ctr:1})},U:'quake',un:'Converge'},
rac:{n:'Quick',s:1.12,w:1.02,p:1.09,j:2,K:.95,S:{s:M_(.1,.34,.24,3,45,.8,40,14,-9,12,{n:'Sort',mv:90,mh:5,last:4,fx:'cut'}),u:UPS({n:'Bubble up'}),d:M_(.16,.05,.28,0,0,0,0,0,0,0,{n:'Partition',pr:{k:'bin',n:2,vx:200,vy:-90,g:420,r:8,t:1.1,d:10,kb:130,kg:2.2,a:55,both:1}})},U:'dash',un:'O(n log n)'},
mag:{n:'Hash',s:1.06,w:1.0,p:1.13,j:4,K:.92,S:{s:M_(.15,.05,.28,0,0,0,0,0,0,0,{n:'Feathers',pr:{k:'leaf',n:3,vx:300,r:5,t:.7,d:5,kb:90,kg:1.4,a:34,fan:.2}}),u:UPS({n:'Take off',up:-340}),d:M_(.15,.05,.28,0,0,0,0,0,0,0,{n:'Collision',pr:{k:'bin',vx:20,vy:40,g:420,r:10,t:1.6,d:13,kb:150,kg:2.6,a:75,boom:1}})},U:'rain',un:'Rehash'},
frog:{n:'Monte',s:1,w:1.1,p:1.11,j:2,K:1,S:{s:M_(.11,.12,.2,10,120,.7,140,34,-10,9,{n:'Tongue',fx:'tongue',lx:50}),u:UPS({n:'Random walk',up:-390}),d:M_(.17,.05,.3,0,0,0,0,0,0,0,{n:'Dice',pr:{k:'dice',vx:120,vy:-190,g:520,r:8,t:1.4,d:12,kb:120,kg:2.6,a:65,boom:1,rnd:1}})},U:'quake',un:'Law of large numbers'},
spi:{n:'Edge',s:1.02,w:0.84,p:0.82,j:2,K:.86,S:{s:M_(.15,.05,.28,0,0,0,0,0,0,0,{n:'Edge',pr:{k:'web',vx:290,r:8,t:.8,d:5,kb:40,kg:.2,a:60,stun:.45}}),u:UPS({n:'Thread up',up:-380}),d:M_(.16,.16,.32,12,140,2.5,66,0,-6,21,{n:'Node',fx:'ring'})},U:'hole',un:'Closed graph'},
snake:{n:'Key',s:1.06,w:1.06,p:1.17,j:2,K:.95,S:{s:M_(.13,.16,.3,9,125,2.2,30,24,-9,12,{n:'Bite',mv:240,pois:4}),u:UPS({n:'Shift left'}),d:M_(.16,.05,.3,0,0,0,0,0,0,0,{n:'XOR cloud',pr:{k:'cloud',vx:30,vy:-10,r:22,t:3.2,d:3,kb:30,kg:.2,a:80,multi:.45,pois:2}})},U:'beam',un:'One-time pad'},
oct:{n:'Thread',s:.94,w:1.1,p:1.03,j:2,K:.8,S:{s:M_(.18,.05,.3,0,0,0,0,0,0,0,{n:'Three threads',pr:{k:'bin',n:3,vx:250,r:7,t:.8,d:6,kb:95,kg:1.5,a:36,fan:.24}}),u:UPS({n:'Jet',up:-360}),d:M_(.13,.3,.28,4,60,.9,70,0,-9,26,{n:'Parallel',mh:3,last:3,fx:'spin'})},U:'hole',un:'Deadlock'}};
const FK_=Object.keys(FT_);
/* powers that fall from the sky */
const ORB={x2:{c:'#E85C5C',g:'×2',n:'Double',d:'Your hits push twice as hard for 8 s'},inf:{c:'#DDA24A',g:'∞',n:'Infinity',d:'Nothing can push you for 5 s'},root:{c:'#8CE0A0',g:'√',n:'Root',d:'Your damage gets much smaller'},swap:{c:'#C8A0E0',g:'↔',n:'Swap',d:'Changes place and damage with the healthiest enemy'},zero:{c:'#A0D8F0',g:'×0',n:'Times zero',d:'All enemies stop for 1.6 s'},grav:{c:'#80A8F0',g:'−g',n:'Minus g',d:'Your enemies fall up'},dx:{c:'#F0D070',g:'dx',n:'Small dx',d:'Enemies are slow for 4 s'},sum:{c:'#F09060',g:'Σ',n:'Sum',d:'Seven digits find their targets'},pi:{c:'#60D0C0',g:'π',n:'Pi',d:'Three discs turn around you for 8 s'},fact:{c:'#F07070',g:'n!',n:'Factorial',d:'One huge explosion around you'},ctch:{c:'#F0E8D6',g:'try',n:'catch',d:'The next fall does not take a life'}};
const OK_=Object.keys(ORB);
/* stages: zero is the middle of the ground. f: ice, low gravity, wind */
const STG=[
{n:'Village Rock',th:'w0_0',tr:'village',so:[[-135,0,270,60]],sf:[[-100,-46,60],[40,-46,60],[-32,-86,64]]},
{n:'Paper Cliff',th:'w2_1',tr:'orig',so:[[-150,0,120,70],[30,0,120,70]],sf:[[-32,-34,64,0,26,.9],[-120,-62,56],[64,-62,56]]},
{n:'Roof of the Train',th:'w5_0',tr:'rail',so:[[-170,0,340,34]],sf:[[-120,-48,70],[50,-48,70]],f:'wind'},
{n:'Night Wheel',th:'w8_0',tr:'fair',so:[[-90,0,180,60]],sf:[[-150,-30,54,-40,0,.7],[96,-30,54,40,0,.7],[-27,-74,54,0,20,1.1]]},
{n:'Lamp Rock',th:'w12_0',tr:'light',so:[[-120,0,240,60]],sf:[[-170,-40,56],[114,-40,56],[-30,-70,60]]},
{n:'Reading Room',th:'w10_0',tr:'lib',so:[[-140,0,280,60]],sf:[[-140,-44,60],[80,-44,60],[-40,-44,80],[-90,-88,60],[30,-88,60]]},
{n:'Ice Field',th:'w20_1',tr:'ice',so:[[-150,0,300,60]],sf:[[-90,-52,70],[20,-52,70]],f:'ice'},
{n:'Crater',th:'w23_0',tr:'volc',so:[[-160,0,110,70],[50,0,110,70]],sf:[[-30,-20,60],[-105,-60,56],[49,-60,56]]},
{n:'Orbit',th:'w29_0',tr:'orbit',so:[[-110,0,220,50]],sf:[[-130,-60,60],[70,-60,60],[-30,-110,60]],f:'low'},
{n:'Under the Moon',th:'w11_1',tr:'summit',so:[[-125,0,250,60]],sf:[[-32,-54,64,-70,0,.8]]},
{n:'Hotel Lobby',th:'w31_0',tr:'hotel',so:[[-145,0,290,60]],sf:[[-110,-48,54,0,18,1],[56,-48,54,0,18,1.2],[-27,-92,54]]},
{n:'The Margin',th:'w34_0',tr:'god',so:[[-130,0,260,60]],sf:[[-100,-50,60],[40,-50,60]]}];
const softs=(s,t)=>s.sf.map(q=>({x:q[0]+(q[3]||0)*Math.sin(t*(q[5]||1)),y:q[1]+(q[4]||0)*Math.sin(t*(q[5]||1)),w:q[2],vx:(q[3]||0)*(q[5]||1)*Math.cos(t*(q[5]||1)),vy:(q[4]||0)*(q[5]||1)*Math.cos(t*(q[5]||1))}));
const HT=()=>FK_;
function mkF(k,o={}){const T=FT_[k];return{k,T,x:0,y:-60,vx:0,vy:0,on:0,sfp:null,dir:1,st:0,t:0,mv:null,mk:'',hs:new Map,aj:T.j,uj:0,wj:2,wl:0,dc:0,dg:0,dmg:0,li:3,mt:0,inv:1.6,fz:0,it:null,ef:{},w:T.w,p:T.p,s:T.s,rg:1,K:T.K,an:0,cb:0,bf:{},in_:{},stun:0,team:0,hum:0,ko:0,q:.5,flash:0,drop:0,dh:0,perk:{},cn:0,out:0,last:null,gc:0,name:T.n,...o}}
/* one small step of a body: used by fighters and by bots that think ahead */
function body(b,dt,sf){const A=AR.stage;let hit=0;b.x+=b.vx*dt;b.wl=0;
 for(const[x,y,w,h]of A.so)if(b.y>y+3&&b.y-17<y+h&&b.x+6>x&&b.x-6<x+w){if(b.x<x+w/2){b.x=x-6;b.wl=1}else{b.x=x+w+6;b.wl=-1}if(b.st!=2)b.vx=0;else b.vx*=-.5}
 const y0=b.y;b.y+=b.vy*dt;b.on=0;b.sfp=null;
 for(const[x,y,w,h]of A.so)if(b.x+5>x&&b.x-5<x+w){if(b.vy>=0&&y0<=y+4&&b.y>=y){b.y=y;b.vy=0;b.on=1}else if(b.vy<0&&y0-17>=y+h-4&&b.y-17<y+h){b.y=y+h+17;b.vy=0}}
 if(!b.on&&b.vy>=0&&!(b.drop>0))for(const s of sf)if(b.x+4>s.x&&b.x-4<s.x+s.w&&y0<=s.y+5&&b.y>=s.y-1){b.y=s.y;b.vy=0;b.on=1;b.sfp=s}
 return b.on}
const grv=f=>GRV*(AR.stage.f=='low'?.62:1)*(f.ef&&f.ef.grav>0?-.55:1);
const fxA=(x,y,o)=>AR.fx.push({x,y,t:.4,t0:o.t||.4,...o});
const boomA=(x,y,n,c,v=120)=>{for(let i=0;i<n;i++){const a=rnd(6.28),q=rnd(v,v*.2);AR.pt.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-30,t:rnd(.6,.25),c:Array.isArray(c)?c[i%c.length]:c,n:i%3?-1:Math.random()*10|0})}if(AR.pt.length>220)AR.pt.splice(0,AR.pt.length-220)};
const foesOf=f=>AR.f.filter(e=>e!=f&&!e.dead&&(e.team!=f.team));
/* being hit: damage first, then the flight */
function hurtA(e,q,dir,by,x,y){if(e.dead||e.inv>0||e.dg>0)return 0;if(e.mv&&e.mv.ctr&&e.t>e.mv.su&&e.t<e.mv.su+e.mv.ac&&by&&!q.nc){e.inv=.35;e.st=0;e.mv=null;S.parry();fxA(e.x,e.y-9,{k:'ring',r:34,c:'#BFF0E0'});AR.slow=.12;hurtA(by,{d:q.d*1.1+4,kb:170,kg:2.7,a:45,nc:1},sgn(by.x-e.x),e,by.x,by.y-9);return 0}
 const P_=by&&by.perk||{},E_=e.perk;let d=q.d*(by?by.p:1),kb=1;if(by){if(by.ef.x2>0)kb*=1.45;if(P_.crit&&++by.cn%5==0){d*=2;kb*=1.25;fxA(x,y,{k:'txt',s:'×2',c:'#F6DDA0'})}if(by.ctr_>0&&P_.punish){d*=1.5;by.ctr_=0}if(P_.kb)kb*=1+.1*P_.kb;if(P_.fire){e.ef.pois=Math.max(e.ef.pois||0,1.5*P_.fire)}if(P_.cold)e.ef.slow=Math.max(e.ef.slow||0,.5*P_.cold);if(P_.vamp)by.dmg=Math.max(0,by.dmg-d*.12*P_.vamp)}
 e.dmg=Math.min(999,e.dmg+d);if(by){by.mt=Math.min(100,by.mt+d*.95*(1+.3*(P_.meter||0)));by.dealt=(by.dealt||0)+d;e.last=by;e.lt=5;if(E_.thorn&&!q.nc)by.dmg+=d*.25*E_.thorn}e.mt=Math.min(100,e.mt+d*.5);if(q.pois)e.ef.pois=Math.max(e.ef.pois||0,q.pois);
 e.flash=.09;const arm=e.ef.inf>0||e.mv&&e.mv.arm&&e.t>e.mv.su||e.boss&&d<5;let v=(q.kb+q.kg*.86*e.dmg)*kb*(by&&by.kbm||1)/(e.w*(1+.12*(E_.wt||0)));if(q.last_)v*=1;S.hit(v>300?2:1);
 const fz=clamp(.035+v*.00016,.035,.16);if(by&&!q.far)by.fz=fz;e.fz=fz;AR.sh=Math.min(9,AR.sh+v*.011);boomA(x,y,3+v/50|0,[O_,BONE,'#E8684C'],60+v*.35);fxA(x,y,{k:'hit',r:6+v*.03,t:.18});
 if(arm)return d;
 let a=q.a*Math.PI/180;const I=e.in_,ix=(I.r||0)-(I.l||0),iy=(I.d||0)-(I.u||0);if(v>150&&(ix||iy)){const vx=Math.cos(a)*dir,vy=-Math.sin(a),cr=vx*iy-vy*ix;a-=clamp(cr,-1,1)*.24*dir}
 e.vx=Math.cos(a)*v*dir;e.vy=-Math.sin(a)*v;if(e.on&&e.vy>0)e.vy*=-.7;e.on=0;e.st=2;e.mv=null;e.stun=clamp(.13+v*.00125,.14,.95)+(q.stun||0);if(q.stun){e.vx*=.3;e.vy*=.3;e.web=q.stun}e.uj=0;e.aj=Math.max(e.aj,1);if(v>430){AR.slow=.14;S.boom();fxA(x,y,{k:'ring',r:46,c:BONE})}
 if(e.hum)habit('hit',e);return d}
/* what you usually do: the bots remember it */
const HB_=()=>{const A=SV.ar;A.h=A.h||{};return A.h};
function habit(ctx,e){e.wt_={c:ctx,t:ctx=='hit'?-1:.4}}
function habitDone(e,a){const w=e.wt_;if(!w)return;e.wt_=null;const h=HB_(),q=h[w.c]=h[w.c]||{j:2,g:2,a:2,n:2};for(const k in q)q[k]=+(q[k]*.97).toFixed(2);q[a]=+((q[a]||0)+1).toFixed(2)}
const habitP=c=>{const q=HB_()[c]||{j:2,g:2,a:2,n:2},s=q.j+q.g+q.a+q.n;return{j:q.j/s,g:q.g/s,a:q.a/s,n:q.n/s,s}};
function startM(f,k,m){f.st=1;f.mk=k;f.mv=m;f.t=0;f.hs=new Map;f.shot=0;f.mh=0;f.bf.L=f.bf.H=0;f.an=0;if(k!='n2'&&k!='n3'){const d=(f.in_.r||0)-(f.in_.l||0);if(d)f.dir=d}if(m.tp){f.tp=0}if(f.hum==0)f.used=k;for(const e of foesOf(f))if(e.hum&&!e.wt_&&Math.abs(e.x-f.x)<60&&Math.abs(e.y-f.y)<40)habit('thr',e)}
const moveOf=(f,b)=>{const I=f.in_,s=(I.r||0)-(I.l||0);if(b=='L'){if(f.on)return I.u?'u':I.d?'d':s?'s':'n1';return I.u?'au':I.d?'ad':s?'as':'an'}return I.u?'U':I.d?'D':'S'},mvD=(f,k)=>k=='S'?f.T.S.s:k=='U'?f.T.S.u:k=='D'?f.T.S.d:LMV[k];
const spdM=f=>1/(f.ef.slow>0?.55:1);
function shotA(f,p,o={}){AR.pr.push({by:f,x:f.x+f.dir*12,y:f.y-9,dir:f.dir,hs:new Map,age:0,...p,vx:(p.vx||0)*f.dir,vy:p.vy||0,...o})}
function fire(f,p){const n=p.n||1;if(p.ring)for(let i=0;i<n;i++){const a=i*2.39996;shotA(f,p,{x:f.x,vx:Math.cos(a)*p.vx,vy:Math.sin(a)*p.vx*.8-30,dir:Math.cos(a)<0?-1:1})}else if(p.both)for(const s of[-1,1])shotA(f,p,{x:f.x+s*10,vx:s*p.vx,dir:s});else for(let i=0;i<n;i++){const a=(i-(n-1)/2)*(p.fan||0);shotA(f,p,{vx:Math.cos(a)*p.vx*f.dir,vy:Math.sin(a)*p.vx+(p.vy||0)})}if(p.rnd){const q=AR.pr[AR.pr.length-1];q.nn=1+(Math.random()*6|0);q.d=4+q.nn*2.4;q.kg=1.4+q.nn*.4}S.shot()}
/* the big sign of each fighter, 100 points of energy */
function ult(f){f.mt=0;f.inv=Math.max(f.inv,.7);f.st=0;f.mv=null;f.vx*=.3;f.vy=Math.min(f.vy,-60);AR.ul={f,t:.75,n:f.T.un};S.rise();S.mat();const k=f.T.U,T=foesOf(f).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0],add=(t,fn)=>AR.q.push({t:AR.t+t,fn});
 if(k=='rain')for(let i=0;i<16;i++)add(.5+i*.1,()=>shotA(f,{k:'dig',r:8,t:2,d:6,kb:110,kg:1.5,a:55,g:260},{x:(T&&!T.dead?T.x:f.x)+rnd(90,-90),y:-190,vx:rnd(30,-30),vy:120,dir:Math.random()<.5?-1:1}));
 if(k=='dash')for(let i=0;i<5;i++)add(.5+i*.17,()=>{const e=foesOf(f).filter(e=>!(e.inv>0)).sort((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)-Math.hypot(b.x-f.x,b.y-f.y))[0];if(!e||f.dead||Math.hypot(e.x-f.x,e.y-f.y)>230)return;const s=i%2?1:-1;fxA(f.x,f.y-9,{k:'line',x1:e.x+s*14,y1:e.y-9,c:O_,t:.25});f.x=e.x-s*14;f.y=Math.min(e.y,110);f.dir=s;f.vy=-40;f.inv=.3;hurtA(e,i<4?{d:4,kb:50,kg:.1,a:80,far:1}:{d:9,kb:190,kg:3,a:38},s,f,e.x,e.y-9);S.dash()});
 if(k=='pack')for(let i=0;i<8;i++)add(.5+i*.13,()=>{const s=i%2?1:-1;shotA(f,{k:'wolf',r:11,t:1.4,d:6,kb:120,kg:1.6,a:42},{x:-s*250,y:(T&&!T.dead?T.y:f.y)-9-(i%3)*14,vx:s*360,dir:s})});
 if(k=='beam')add(.55,()=>{const d=f.dir;for(let i=0;i<5;i++)add(i*.1,()=>{fxA(f.x+d*10,f.y-10,{k:'beam',d,t:.13});S.zero();for(const e of foesOf(f))if((e.x-f.x)*d>0&&Math.abs(e.y-f.y)<26)hurtA(e,i<4?{d:4,kb:30,kg:.1,a:20,far:1}:{d:10,kb:210,kg:2.9,a:30,far:1},d,f,e.x,e.y-9)})});
 if(k=='quake')add(.5,()=>{f.vy=420;f.qk=1});
 if(k=='hole')add(.45,()=>{const x=T&&!T.dead?clamp(T.x,-150,150):f.x+f.dir*60,y=T&&!T.dead?clamp(T.y-14,-120,-20):f.y-20;AR.pr.push({by:f,k:'hole',x,y,vx:0,vy:0,r:16,t:2,age:0,d:0,kb:0,kg:0,a:0,hs:new Map,dir:1})})}
/* a power from the sky */
function useIt(f){const k=f.it;if(!k)return;f.it=null;const E=foesOf(f);S.grab(6);fxA(f.x,f.y-20,{k:'txt',s:ORB[k].n,c:ORB[k].c,t:.9});
 if(k=='x2')f.ef.x2=8;if(k=='inf')f.ef.inf=5;if(k=='root')f.dmg=Math.min(f.dmg,Math.sqrt(f.dmg)*4);if(k=='pi')f.ef.pi=8;if(k=='ctch')f.ef.ctch=99;
 if(k=='zero')E.forEach(e=>{if(e.inv<=0&&e.dg<=0){e.ef.frz=1.6;e.st=0;e.mv=null;e.vx=e.vy=0}});if(k=='grav')E.forEach(e=>e.ef.grav=1.7);if(k=='dx')E.forEach(e=>e.ef.slow=4);
 if(k=='sum')for(let i=0;i<7;i++)AR.q.push({t:AR.t+i*.12,fn:()=>shotA(f,{k:'dig',r:6,t:2.4,d:4,kb:85,kg:1,a:55,home:5,far:1},{y:f.y-20,vx:rnd(120,-120),vy:-150})});
 if(k=='fact'){AR.q.push({t:AR.t+.4,fn:()=>{if(f.dead)return;S.boom();AR.sh=9;fxA(f.x,f.y-9,{k:'ring',r:90,c:'#F07070',t:.5});boomA(f.x,f.y-9,40,['#F07070',O_,BONE],260);for(const e of foesOf(f))if(Math.hypot(e.x-f.x,e.y-f.y)<78)hurtA(e,{d:18,kb:200,kg:2.7,a:45,far:1},sgn(e.x-f.x),f,e.x,e.y-9)}})}
 if(k=='swap'){const e=E.filter(e=>!e.boss).sort((a,b)=>a.dmg-b.dmg)[0]||E[0];if(e){[f.x,e.x]=[e.x,f.x];[f.y,e.y]=[e.y,f.y];if(e.dmg<f.dmg)[f.dmg,e.dmg]=[e.dmg,f.dmg];f.vx=f.vy=e.vx=e.vy=0;S.swap();for(const q of[f,e])fxA(q.x,q.y-9,{k:'ring',r:30,c:'#C8A0E0'})}}}
function fighter(f,dt){const T=f.T,I=f.in_,sf=AR.sf;if(f.dead){f.rt-=dt;if(f.rt<=0&&f.li>0)spawnA(f);return}
 for(const k of['x2','inf','slow','grav','pi','frz'])if(f.ef[k]>0)f.ef[k]-=dt;f.flash-=dt;f.inv-=dt;f.lt=(f.lt||0)-dt;if(f.lt<0)f.last=null;f.ctr_=(f.ctr_||0)-dt;f.gc-=dt;
 if(f.ef.pois>0){f.ef.pois-=dt;f.dmg+=dt*3.2;if(Math.random()<dt*9)AR.pt.push({x:f.x+rnd(6,-6),y:f.y-rnd(16),vx:0,vy:-30,t:.4,c:'#8CD070',n:-1})}
 if(f.fz>0){f.fz-=dt;return}if(f.ef.frz>0){f.vx=f.vy=0;return}if(f.ef.slow>0)dt*=.6;
 f.an+=dt;f.dc-=dt;f.drop-=dt;for(const k in f.bf)f.bf[k]-=dt;
 for(const[k,b]of[['jump','J'],['light','L'],['heavy','H'],['dodge','G'],['pow','P']])if(I[k]){f.bf[b]=.11;I[k]=0}
 const ix=(I.r||0)-(I.l||0),sp=138*f.s*(1+.08*(f.perk.spd||0)),ice=AR.stage.f=='ice';
 if(f.on){f.aj=T.j+(f.perk.jump||0);f.uj=0;f.wj=2;if(f.sfp){f.x+=f.sfp.vx*dt}}
 if(f.st==2){f.stun-=dt;f.vx*=1-(f.on?5:1.15)*dt;f.vx+=ix*150*dt;f.vy=Math.min(f.vy+grv(f)*.8*dt,420);const vy=f.vy;body(f,dt,f.vy>200?[]:sf);if(f.on&&vy>150&&f.stun>.12){f.vy=-vy*.45;f.on=0}if(f.stun<=0){f.st=0;f.web=0;if(f.wt_&&f.wt_.t<0)f.wt_.t=.4}
  if(Math.hypot(f.vx,f.vy)>230&&Math.random()<.7)AR.pt.push({x:f.x,y:f.y-9,vx:0,vy:0,t:.35,c:f.dmg>100?'#E8684C':BONE,n:Math.random()*10|0});return}
 if(f.wt_){const a=f.bf.G>0?'g':f.bf.J>0?'j':f.bf.L>0||f.bf.H>0?'a':0;if(f.wt_.t>=0){if(a)habitDone(f,a);else if((f.wt_.t-=dt)<0)habitDone(f,'n')}}
 if(f.st==3){f.dg-=dt;f.t+=dt;f.vx*=1-4*dt;if(f.dgy)f.vy*=1-4*dt;else f.vy+=grv(f)*.5*dt;body(f,dt,sf);if(f.dg<=0){f.st=0;f.dg=0;f.ctr_=.7;if(f.perk.nova){fxA(f.x,f.y-9,{k:'ring',r:36,c:'#F6DDA0'});for(const e of foesOf(f))if(Math.hypot(e.x-f.x,e.y-f.y)<36)hurtA(e,{d:5*f.perk.nova,kb:120,kg:.8,a:55,far:1},sgn(e.x-f.x),f,e.x,e.y-9)}}return}
 if(f.st==1){const m=f.mv,t0=f.t;f.t+=dt*(1+.08*(f.perk.fast||0));if(m.up&&f.t>=m.su&&t0<m.su){f.vy=m.up*(1+.05*(f.perk.jump||0));f.uj=1;f.on=0;f.vx=ix*90;if(m.blink){fxA(f.x,f.y-9,{k:'ring',r:20,c:O_});f.y-=m.blink;S.swap()}else S.dash()}
  if(m.tp&&t0<m.su*.6&&f.t>=m.su*.6){const e=foesOf(f).filter(e=>Math.abs(e.x-f.x)<120&&Math.abs(e.y-f.y)<60).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];fxA(f.x,f.y-9,{k:'ring',r:20,c:'#E8683C'});if(e){const s=sgn(e.x-f.x);f.x=e.x+s*15;f.y=Math.min(e.y,60);f.dir=-s;f.vy=-20}else f.x=clamp(f.x+f.dir*80,-BLX+30,BLX-30);S.swap()}
  const act=f.t>=m.su&&f.t<m.su+m.ac;if(m.mv&&act&&!m.up)f.vx=f.dir*m.mv*(f.on?1:.85);else if(!m.up)f.vx*=1-(f.on?(ice?2:9):1.6)*dt;if(m.up)f.vx=lerp(f.vx,ix*95,4*dt);f.vy=Math.min(f.vy+grv(f)*(m.up&&act?.75:.85)*dt,FALL);
  /* never slide off your own rock during a blow */if(f.on&&m.mv&&act&&!f.hum){const nx=f.x+f.vx*dt;if(!AR.stage.so.some(s=>nx>s[0]&&nx<s[0]+s[2])&&!f.sfp)f.vx=0}
  body(f,dt,sf);
  if(m.pr&&!f.shot&&f.t>=m.su){f.shot=1;fire(f,m.pr)}
  if(act&&m.d){const n=m.mh||1,i=Math.min(n-1,(f.t-m.su)/m.ac*n|0),r=m.r*f.rg*(1+.1*(f.perk.rg||0))*(f.boss?1.35:1),hx=f.x+f.dir*m.x*(f.boss?1.35:1),hy=f.y+m.y*(f.boss?1.35:1);for(const e of foesOf(f)){if(f.hs.get(e)==i)continue;const w=6*e.K/e.T.K,h=17*e.K/e.T.K;let nx=clamp(hx,e.x-w,e.x+w),ny=clamp(hy,e.y-h,e.y),hit=Math.hypot(nx-hx,ny-hy)<r;if(m.lx)hit=hit||(e.x-f.x)*f.dir>0&&Math.abs(e.x-f.x)<m.lx+6&&Math.abs(e.y-9-hy)<13;if(!hit)continue;f.hs.set(e,i);const last=i==n-1&&n>1,q={d:m.d,kb:m.kb*(last?m.last:1),kg:m.kg*(last?m.last:1),a:m.a,pois:m.pois};if(hurtA(e,q,Math.abs(m.x)<4&&!m.up?sgn(e.x-f.x):f.dir,f,nx,ny))f.land=1}}
  if(f.t>m.su+m.ac&&m.ch&&f.bf.L>0){startM(f,m.ch,LMV[m.ch]);S.swipe(m.ch=='n3'?2:1);return}
  if(f.t>=m.su+m.ac+m.re*(f.land?.82:1)){f.st=0;f.mv=null;f.land=0}return}
 /* free */
 if(f.on){const w=ix*sp;f.vx=Math.abs(w-f.vx)<20?w:f.vx+sgn(w-f.vx)*(ice?320:1250)*dt;if(ix)f.dir=ix}else{if(ix){if(f.vx*ix<sp)f.vx+=ix*760*dt}else f.vx*=1-1.6*dt;if(ix)f.dir=ix;f.vx=clamp(f.vx,-340,340)}
 if(AR.stage.f=='wind'&&!f.on)f.vx+=Math.sin(AR.t*.5)*110*dt;
 if(f.bf.P>0){f.bf.P=0;if(f.it)useIt(f);else if(f.mt>=100){ult(f);return}else if(f.hum)S.miss()}
 if(f.bf.G>0&&f.dc<=0){f.bf.G=0;f.st=3;f.dg=.26;f.t=0;f.dc=(f.on?.75:1.25)*(1-.2*(f.perk.dodge||0));const iy=(I.d||0)-(I.u||0);f.dgy=!f.on&&(ix||iy);f.vx=ix*(f.on?270:215);if(f.dgy)f.vy=iy*200-(iy?0:20);S.dash();return}
 const kb=f.bf.H>0?'H':f.bf.L>0?'L':0;if(kb){let k=moveOf(f,kb),m=mvD(f,k);if(k=='U'&&f.uj)f.bf.H=0;else{startM(f,k,m);S.swipe(kb=='H'?2:0);return}}
 f.wl_=!f.on&&f.wl&&ix==f.wl&&f.vy>0&&f.wj>0;
 if(f.bf.J>0){if(f.on&&I.d&&f.sfp){f.drop=.16;f.on=0;f.bf.J=0;f.y+=3}else if(f.on){f.vy=-JV;f.on=0;f.bf.J=0;S.jump();f.an=0}else if(f.wl_){f.vx=-f.wl*190;f.vy=-JV*.95;f.wj--;f.bf.J=0;S.wall()}else if(f.aj>0){f.aj--;f.vy=-JV*.93;f.bf.J=0;if(ix&&f.vx*ix<0)f.vx=0;S.jump();fxA(f.x,f.y,{k:'puff',t:.25})}}
 if(f.on&&f.sfp&&I.d&&!ix){f.dh+=dt;if(f.dh>.17){f.drop=.16;f.dh=0;f.y+=3;f.on=0}}else f.dh=0;
 let g=grv(f);if(!f.on){if(f.vy<0&&!I.jh)g*=1.5;f.vy=Math.min(f.vy+g*dt,I.d&&f.vy>0?390:FALL);if(f.ef.grav>0)f.vy=Math.max(f.vy,-130);if(f.wl_)f.vy=Math.min(f.vy,55)}
 const a=f.on,vy=f.vy;body(f,dt,sf);if(f.on&&!a){if(vy>120)fxA(f.x,f.y,{k:'puff',t:.25});if(f.qk){f.qk=0;S.boom();AR.sh=9;for(const s of[-1,1])for(let i=1;i<8;i++)AR.q.push({t:AR.t+i*.05,fn:()=>fxA(f.x+s*i*22,f.y,{k:'spike',t:.3})});for(const e of foesOf(f))if(Math.abs(e.y-f.y)<60&&Math.abs(e.x-f.x)<175)hurtA(e,{d:20,kb:190,kg:2.7,a:68,far:1},sgn(e.x-f.x),f,e.x,e.y-9)}}
 if(f.ef.pi>0||f.perk.disc){const n=f.ef.pi>0?3:f.perk.disc;for(let i=0;i<n;i++){const b=AR.t*4+i*6.283/n,x=f.x+Math.cos(b)*27,y=f.y-9+Math.sin(b)*22;for(const e of foesOf(f))if(Math.hypot(e.x-x,e.y-9-y)<13&&!(e.pit>AR.t)){e.pit=AR.t+.5;hurtA(e,{d:4,kb:90,kg:.8,a:50,far:1},sgn(e.x-f.x),f,x,y)}}}}
function spawnA(f,first){f.dead=0;const n=AR.f.indexOf(f),s=AR.stage.so,p=first?s[n%s.length]:s[Math.random()*s.length|0],c=AR.f.length;f.x=first&&s.length==1?p[0]+p[2]*(n+.7)/(c+.4):p[0]+p[2]*(.3+Math.random()*.4);f.y=-120;f.vx=0;f.vy=60;f.st=0;f.mv=null;f.dg=0;f.inv=first?.6:1.8;f.stun=0;f.ef={ctch:0};f.dir=f.x>0?-1:1;f.aj=f.T.j;f.uj=0;f.fz=0;f.last=null;f.ai=null;fxA(f.x,f.y,{k:'ring',r:26,c:BONE})}
function outA(f){const e=f.last;if(f.ef.ctch>0||f.perk.catch_>0&&!f.usedC){if(!(f.ef.ctch>0))f.usedC=1;f.ef.ctch=0;f.x=0;f.y=-130;f.vx=f.vy=0;f.st=0;f.inv=1.6;S.undo();fxA(0,-130,{k:'txt',s:'catch',c:BONE,t:1});return}
 const x=clamp(f.x,AR.cx-AR.W/2+10,AR.cx+AR.W/2-10),y=clamp(f.y,AR.cy-AH/2+10,AR.cy+AH/2-10);fxA(x,y,{k:'ko',t:.7,a:Math.atan2(-60-y,-x)});boomA(x,y,34,[BONE,O_,f.T?ramC(f):O_],300);AR.sh=10;AR.slow=.2;S.boom();if(f.hum)S.die();else S.kill();f.li--;f.dead=1;f.rt=1.3;f.dmg=0;f.it=null;f.mt=Math.max(0,f.mt*.5);f.st=0;f.mv=null;f.wt_=null;if(e&&e!=f){e.ko++;if(e.hum){AR.kos=(AR.kos||0)+1;AR.say=e.k!=f.k?[f.name+' is out',.9]:null}}AR.on.out&&AR.on.out(f,e)}
const ramC=f=>f.k=='cat'?'#A8C4C0':AN[f.k].hs[2];
function shotsA(dt){for(const p of AR.pr){p.t-=dt;p.age+=dt;if(p.home){const e=foesOf(p.by).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(e){const v=Math.hypot(p.vx,p.vy)||1,a=Math.atan2(e.y-9-p.y,e.x-p.x),V=Math.max(v,170);p.vx=lerp(p.vx,Math.cos(a)*V,p.home*dt);p.vy=lerp(p.vy,Math.sin(a)*V,p.home*dt)}}
  if(p.k=='hole'){for(const e of foesOf(p.by)){const d=Math.hypot(e.x-p.x,e.y-9-p.y);if(d<120&&e.dg<=0&&e.inv<=0){const q=520*dt*(1-d/150);e.vx-=(e.x-p.x)/d*q*1.6;e.vy-=(e.y-9-p.y)/d*q*2.2;if(d<16&&e.st!=2){e.dmg+=dt*22}}}if(p.t<=0)for(const e of foesOf(p.by))if(Math.hypot(e.x-p.x,e.y-9-p.y)<56)hurtA(e,{d:12,kb:190,kg:2.7,a:55,far:1},sgn(e.x-p.x||1),p.by,p.x,p.y);if(p.t<=0){S.boom();fxA(p.x,p.y,{k:'ring',r:60,c:'#C8A0E0'})}continue}
  p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.g||p.k=='wolf')for(const[x,y,w,h]of AR.stage.so)if(p.x>x&&p.x<x+w&&p.y>y-3&&p.y<y+h){if(p.k=='trap'||p.k=='dice'&&!p.bn||p.k=='bin'&&!p.boom){p.y=y-3;p.vy=p.k=='trap'?0:-120;p.vx*=p.k=='trap'?0:.8;p.bn=1;if(p.k=='trap')p.g=0}else if(p.boom||p.k=='dig')p.t=0}
  if(p.age<(p.arm||0))continue;for(const e of foesOf(p.by)){const w=6*e.K/e.T.K,h=17*e.K/e.T.K,nx=clamp(p.x,e.x-w,e.x+w),ny=clamp(p.y,e.y-h,e.y);if(Math.hypot(nx-p.x,ny-p.y)>p.r||p.hs.get(e)>AR.t)continue;if(e.dg>0||e.inv>0)continue;if(p.boom){p.t=0;break}p.hs.set(e,AR.t+(p.multi||99));hurtA(e,{d:p.d,kb:p.kb,kg:p.kg,a:p.a,stun:p.stun,pois:p.pois,far:1},p.k=='cloud'||p.k=='trap'?sgn(e.x-p.x):p.dir,p.by,nx,ny);if(!p.multi&&p.k!='wolf')p.t=0}
  if(p.boom&&p.t<=0){fxA(p.x,p.y,{k:'ring',r:30,c:O_});boomA(p.x,p.y,14,[O_,BONE],160);S.boom();for(const e of foesOf(p.by))if(Math.hypot(e.x-p.x,e.y-9-p.y)<30)hurtA(e,{d:p.d,kb:p.kb,kg:p.kg,a:p.a,far:1},sgn(e.x-p.x),p.by,p.x,p.y)}}
 AR.pr=AR.pr.filter(p=>p.t>0&&Math.abs(p.x)<420&&p.y<260)}
function arStep(dt){const A=AR;if(!A||pz||A.end>2.2&&A.done)return;clock+=dt;if(A.slow>0){A.slow-=dt;dt*=.3}if(A.ul){A.ul.t-=dt;if(A.ul.t<=0){A.ul=null;S.unmat()}else dt*=.18}
 A.t+=dt;if(A.cd>0){const n=Math.ceil(A.cd);A.cd-=dt;if(Math.ceil(A.cd)!=n)A.cd<=0?S.check():S.bit(1)}
 A.sf=softs(A.stage,A.t);A.hist.push(A.f.map(f=>({f,x:f.x,y:f.y,vx:f.vx,vy:f.vy,st:f.st,t:f.t,mv:f.mv,dir:f.dir,on:f.on,stun:f.stun,dg:f.dg,dc:f.dc,dead:f.dead,aj:f.aj,uj:f.uj,frz:f.ef.frz>0,inv:f.inv,dmg:f.dmg})));if(A.hist.length>40)A.hist.shift();
 for(const q of A.q)if(q.t<=A.t){q.d_=1;q.fn()}A.q=A.q.filter(q=>!q.d_);
 for(const f of A.f){if(f.hum)human(f);else if(A.cd<=0&&!f.dead)think(f,dt);if(A.cd>0){f.in_={}}fighter(f,dt)}
 for(const f of A.f){if(f.dead)continue;/* time is running out: the picture gets smaller */const k=A.shr||1;if(Math.abs(f.x)>BLX*k||f.y>BLB||f.y<BLT*(f.st==2?1:1.25)*k||f.y<BLT*k&&f.st==2)outA(f)}
 /* two bodies cannot stand in one place */
 for(const a of A.f)for(const b of A.f)if(a!=b&&!a.dead&&!b.dead&&a.on&&b.on&&a.st!=3&&b.st!=3&&Math.abs(a.y-b.y)<8&&Math.abs(a.x-b.x)<9){const s=a.x<b.x?-1:a.x>b.x?1:A.f.indexOf(a)<A.f.indexOf(b)?-1:1;a.x+=s*22*dt}
 shotsA(dt);
 if(A.cd<=0&&!A.done){A.fight+=dt;if(A.fight>A.sud)A.shr=Math.max(.62,1-(A.fight-A.sud)*.006);A.ot-=dt;if(A.ot<=0&&A.orbs.length<2){A.ot=rnd(15,9)/(1+.4*(A.f[0].perk.luck||0));const s=A.stage.so[Math.random()*A.stage.so.length|0];A.orbs.push({k:OK_[Math.random()*OK_.length|0],x:s[0]+rnd(s[2]-16,16),y:-210,t:14})}}
 for(const o of A.orbs){o.t-=dt;const g=[...A.stage.so.map(s=>[s[0],s[1],s[2]]),...A.sf.map(s=>[s.x,s.y,s.w])].filter(s=>o.x>s[0]&&o.x<s[0]+s[2]&&s[1]>=o.y-2).sort((a,b)=>a[1]-b[1])[0];o.y=Math.min(o.y+70*dt,g?g[1]-9:999);for(const f of A.f)if(!f.dead&&!f.it&&f.st!=2&&!o.got&&Math.abs(f.x-o.x)<15&&Math.abs(f.y-8-o.y)<18){o.got=1;f.it=o.k;S.heart();fxA(o.x,o.y,{k:'ring',r:20,c:ORB[o.k].c});if(f.hum){A.say=[ORB[o.k].n+': '+ORB[o.k].d.toLowerCase(),2.6]}}}A.orbs=A.orbs.filter(o=>!o.got&&o.t>0&&o.y<200);
 for(const p of A.pt){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt}A.pt=A.pt.filter(p=>p.t>0);for(const p of A.fx)p.t-=dt;A.fx=A.fx.filter(p=>p.t>0);A.sh=Math.max(0,A.sh-dt*26);if(A.say){A.say[1]-=dt;if(A.say[1]<=0)A.say=null}
 /* the picture follows you, and a little everybody else */
 const L=A.f.filter(f=>!f.dead);if(L.length){const h=A.f.find(f=>f.hum&&!f.dead)||L[0],mx_=L.reduce((s,f)=>s+f.x,0)/L.length,my=L.reduce((s,f)=>s+f.y,0)/L.length,lx=Math.max(0,BLX-A.W/2+34);A.cx=lerp(A.cx,clamp(h.x*.55+mx_*.45,-lx,lx)+(A.bias||0),1-Math.exp(-dt*5));A.cy=lerp(A.cy,clamp((h.y*.55+my*.45)-22,-150,28),1-Math.exp(-dt*5))}
 if(A.rule)A.rule(dt);if(A.done)A.end+=dt;AU.heat(clamp(.5+A.sh*.1,0,1))}
const AI_=()=>({l:0,r:0,u:0,d:0});
function human(f){const I=f.in_;I.l=key.l;I.r=key.r;I.d=key.d;I.u=key.u||0;I.jh=held.jump;}
const arMap={jump:'jump',hit:'light',luck:'heavy',dash:'dodge',cut:'pow'};
function arDown(k){const f=AR&&AR.f.find(f=>f.hum);held[k]=1;AR.lu='';if(AR.done&&AR.end>.8){AR.end=9;return}if(f&&!pz)f.in_[arMap[k]]=1}
const arUp=k=>{held[k]=0;if(AR)AR.lu=''};
const AKM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'d',KeyS:'d',ArrowUp:'u',KeyW:'u',Space:'jump',KeyJ:'hit',KeyX:'hit',KeyL:'luck',KeyF:'luck',KeyK:'dash',ShiftLeft:'dash',KeyC:'dash',KeyI:'cut',KeyO:'cut',KeyE:'cut'};
function arKey(e,on){const k=AKM[e.code];if(!k)return;e.preventDefault();if(e.repeat)return;if(k.length==1){key[k]=on;if(k=='u'&&(on||held.jump))on?arDown('jump'):arUp('jump')}else on?arDown(k):arUp(k)}
