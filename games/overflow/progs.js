/* Programs: fourteen abilities. Twelve come from the animals, two from the road. One button runs, a small one changes. */
const PGI={speed:'#........,##...#...,###..##..,####.###.,#########,####.###.,###..##..,##...#...,#........',goto:'##.....##,#.......#,..#......,..##.....,########.,..##....#,..#......,#.......#,##.....##',lim:'..#####..,.#.....#.,#..###..#,#.#...#.#,#.#.#.#.#,#.#...#.#,#..###..#,.#.....#.,..#####..',phi:'...###...,..#...#..,.#..#..#.,.#.#.#..#,.#.#.#..#,.#..##..#,..#....#.,...####..,.........',fork:'.##...##.,.##...##.,..#...#..,..#...#..,..##.##..,...###...,....#....,....#....,....#....',sort:'........#,......#.#,......#.#,....#.#.#,....#.#.#,..#.#.#.#,..#.#.#.#,#.#.#.#.#,#.#.#.#.#',hash:'..#...#..,..#...#..,#########,..#...#..,..#...#..,..#...#..,#########,..#...#..,..#...#..',thread:'#.#.#.#.#,#.#.#.#.#,#.#.#.#.#,#.#.#.#.#,#.#.#.#.#,#.#.#.#.#,#.#.#.#.#,.........,#.#.#.#.#',monte:'#....#...,...#....#,.#....#..,....#....,#..#...#.,..#...#..,.....#..#,#..#.....,...#...#.',log:'#########,#.......#,#########,....#....,....#####,....#...#,....#####,......#..,......###',graph:'##.....##,##.....##,..#...#..,...#.#...,....##...,...#.##..,..#....#.,##.....##,##.....##',xor:'..#####..,.#..#..#.,#...#...#,#...#...#,#########,#...#...#,#...#...#,.#..#..#.,..#####..',psi:'#...#...#,#...#...#,#...#...#,##..#..##,.#######.,...###...,....#....,....#....,...###...',grad:'##.......,.##......,..#......,..##.....,...##....,....###..,......###,.......##,......###',next:'..###....,.#...#..#,#.....###,#......##,#........,##......#,###.....#,#..#...#.,....###..'};
const PG={
speed:{n:'Hyperspeed',c:'½ + ¼ + ⅛ + ... = 1',d:'Run so fast that empty air holds you. You hurt everything on your way.',cd:13},
goto:{n:'Teleport',c:'goto x',d:'Jump to a new place at once, through walls too. Point the stick to choose where: also up and down.',cd:3.4},
lim:{n:'Limit',c:'lim 1/n = 0',d:'Near you everything gets slower and slower. Bullets come close, but never arrive.',cd:15},
phi:{n:'Golden Spiral',c:'φ = 1.618...',d:'Petals fly out, each turned by 137.5 degrees. This is how a sunflower fills its circle.',cd:9},
fork:{n:'Fork',c:'fork()',d:'Copies of you appear. They do what you do, a moment later.',cd:16},
sort:{n:'Sort',c:'a[0] < a[1] < a[2]',d:'Enemies go up and stand in order, from weak to strong. Then they fall.',cd:13},
hash:{n:'Hash',c:'h(x) = x mod n',d:'Every bullet on the screen becomes a # and flies back.',cd:10},
thread:{n:'Eight Threads',c:'thread x 8',d:'Eight small works at the same time. Each one finds its own enemy.',cd:9},
monte:{n:'Monte Carlo',c:'π ≈ 4 · in / all',d:'A rain of random points. Count how many are inside the circle, and you get π.',cd:11},
log:{n:'Binary Search',c:'log₂ n',d:'Half, half again, and half again. Three cuts find anyone. Each cut takes half of its life.',cd:11},
graph:{n:'Shortest Path',c:'G = (V, E)',d:'Lightning goes from one enemy to the nearest next one, along the edges.',cd:10},
xor:{n:'Cipher',c:'a ⊕ k ⊕ k = a',d:'You are encrypted: nobody can see or touch you. Your first hit is 3 times stronger.',cd:15},
psi:{n:'Superposition',c:'|0⟩ + |1⟩',d:'You are in two places. If something hits you, that one was not real.',cd:16},
grad:{n:'Gradient',c:'x = x − η · f′(x)',d:'Balls roll down to the enemy. Each one learns from the last and hits harder.',cd:9}};
const PO=Object.keys(PG),pown=()=>SV.test?PO:PO.filter(k=>SV.un['p_'+k]),strong=k=>has('s_'+k),pcd={},pfx=[],trl=[];
const curP=()=>{const l=pown();return l.includes(SV.pq)?SV.pq:l[0]};
function progNext(){const l=pown();if(l.length<2)return;let i=l.indexOf(curP());SV.pq=l[(i+1)%l.length];S.bit(i%5);hint(PG[SV.pq].n+':  '+PG[SV.pq].c,1.8);lu=''}
const cdOf=k=>PG[k].cd*(strong(k)?.65:1)*(has('cache')?.8:1);
function runProg(k){k=k||curP();if(!k||mode!='play'||cut||CT||FX||sup&&sup.k==0||pcd[k]>0)return;const s=strong(k);if(PRUN[k](s)===false)return;PROGHIT=clock+1.6;pcd[k]=cdOf(k);for(const q in PG)if(q!=k&&!(pcd[q]>2.6))pcd[q]=k=='goto'?Math.max(pcd[q]||0,.8):2.6;if(!SV.pu)SV.pu={};if(!SV.pu[k]){SV.pu[k]=1;title(PG[k].n,PG[k].c,1.6)}jolt(3,.05);lu=''}
const penTo=(x0,y0,x1,y1,c,col,w=1,p=1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)|0;for(let i=0;i<=n;i++)if(p==1||(i+(clock*40|0))%6<p*6)R(c,col,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,w,w)};
const arenaB=()=>{const a=LV.amb.find(a=>a.st==1);return lock?[A0+4,A1-12]:a?[a.x0+3,a.x1-11]:[2,LW-12]};
const PRUN={
speed(s){P.hyp=s?4.4:3;P.hy=P.sy;S.pad();S.dash();P.roll=P.dive=0},
goto(s){const dx=(key.r-key.l)||(key.d||key.u?0:P.dir),dy=key.d?1:key.u?-1:0,[lo,hi]=arenaB(),x0=P.x,y0=P.y,n=Math.hypot(dx,dy)||1;let d=s?156:116,nx,ny;for(;d>14;d-=3){nx=clamp(P.x+dx/n*d,lo,hi);ny=P.y+dy/n*d;const g=gh[cc(nx+4)];if(g<PIT&&ny+14>g&&ny+14<g+34)ny=g-14;if(!blk(P,nx,ny)&&ny>cmy-60)break}if(d<=14)return false;
 for(let i=0;i<9;i++){const t=i/9;ghosts.push({x:lerp(x0,nx,t),y:lerp(y0,ny,t),t:.1+i*.02});fxs.push({x:lerp(x0,nx,t)+4,y:lerp(y0,ny,t)+rnd(12),vx:0,vy:rnd(10,-20),t:.4,col:O_,n:Math.random()*10|0,g:0})}
 P.x=nx;P.y=ny;P.on=0;P.vy=Math.min(0,dy*60-70);P.air=1;P.dj=1;P.inv=Math.max(P.inv,s?.7:.4);P.roll=P.dive=0;P.dT=0;if(P.hyp>0)P.hy=P.sy;rings.push({x:x0+4,y:y0+7,r:22,m:3,t:.3},{x:nx+4,y:ny+7,r:4,m:34,t:.35});tail.forEach(t=>{t[0]=nx+4;t[1]=ny+8});S.swap();S.neg();for(const e of foesNear(34,0,1))harm(e,s?5:3,P.dir)},
lim(s){pfx.push({k:'lim',t:s?5:3.6,r:74});S.zero()},
phi(s){pfx.push({k:'phi',t:9,n:s?34:21,i:0,c:0,a:0});S.sin()},
fork(s){pfx.push({k:'fork',t:s?8:6,n:s?3:2,h:0});S.mul(3)},
sort(s){const l=ens.filter(e=>!e.dead&&Math.abs(e.x-cam-W/2)<W/2+10).sort((a,b)=>a.hp*(a.n||1)-b.hp*(b.n||1)).slice(0,10);if(B.on&&B.bar){B.open=Math.max(B.open,s?1.4:.9);harm(B,s?9:5)}else if(!l.length){hint('Nobody to sort',1);return false}pfx.push({k:'sort',t:2.2,l,x:P.x+4,y:P.y-54,d:s?6:3.5});S.mul(5)},
hash(s){let n=0;for(const b of bl)if(!b.own&&n<24){n++;b.own=1;b.k='hashb';b.d=s?3:2;b.t=2;b.g=0;b.home=null;b.pierce=null;b.seek=foesNear(320,0);b.vx=rnd(90,-90);b.vy=-rnd(140,60);burst(b.x,b.y,3,O_,1)}for(let i=n;i<(s?6:4);i++)shoot({x:P.x+4,y:P.y,vx:rnd(120,-120),vy:-rnd(160,80),own:1,k:'hashb',d:s?3:2,t:1.8,seek:foesNear(260,0)});S.mul(4)},
thread(s){const l=foesNear(260,0,1),n=8;for(let i=0;i<n;i++){const a=i/n*6.283;shoot({x:P.x+4,y:P.y+4,vx:Math.cos(a)*150,vy:Math.sin(a)*150-40,own:1,k:'thr',d:s?2.4:1.5,t:1.7,seek:l[i%Math.max(1,l.length)],hs:i})}S.mul(8)},
monte(s){pfx.push({k:'monte',t:s?2:1.5,q:0,p:[],all:0,in:0,d:s?2.6:1.7});S.sin()},
log(s){const e=foesNear(280,0);if(!e){hint('Nobody to find',1);return false}pfx.push({k:'log',t:1.1,e,i:0,q:.24,lo:0,hi:W,s});S.warn()},
graph(s){const l=[],all=foesNear(200,0,1);let x=P.x+4,y=P.y+7;const pts_=[[x,y]];while(all.length&&l.length<(s?9:6)){let b=0,q=1e9;all.forEach((e,i)=>{const[a,c]=mid(e),d=Math.hypot(a-x,c-y);if(d<q){q=d;b=i}});if(q>200)break;const e=all.splice(b,1)[0];[x,y]=mid(e);l.push(e);pts_.push([x,y])}if(!l.length){hint('No edges here',1);return false}pfx.push({k:'graph',t:1,l,p:pts_,i:0,q:0,d:l.length==1?(s?13:8):(s?6:4)});S.shot()},
xor(s){P.xr=s?5:3.6;P.inv=Math.max(P.inv,P.xr);S.neg();S.zero();burst(P.x+4,P.y+7,14,'#7FE6B8',1)},
psi(s){P.psi=s?8:5.5;S.swap();S.zero()},
grad(s){pfx.push({k:'grad',t:1.2,q:0,i:0,n:s?8:5});S.roll()}};
/* what a program does while it works */
function progStep(dt){for(const k in pcd)if(pcd[k]>0){const v=Math.ceil(pcd[k]);pcd[k]-=dt;if(k==curP()&&Math.ceil(pcd[k])!=v)lu=''}
 for(const k of['hyp','xr','psi'])if(P[k]>0){P[k]-=dt;if(P[k]<=0&&k=='xr')P.inv=Math.min(P.inv,.2)}
 trl.unshift([P.x,P.y,P.dir,P.on,P.vx]);if(trl.length>150)trl.pop();
 if(P.on&&gh[cc(P.x+4)]<PIT&&!P.gs)P.hy=P.y+14;
 if(P.hyp>0){if(Math.abs(P.vx)>150){ghosts.push({x:P.x,y:P.y,t:.2});if(Math.random()<.5)fxs.push({x:P.x+4,y:P.y+rnd(14),vx:-P.vx*.2,vy:0,t:.3,col:'#FFE08C',n:Math.random()*10|0,g:0})}for(const e of foesNear(17,0,1))if(!(e.hq>clock)){e.hq=clock+.3;harm(e,3,P.dir)}}
 for(const f of pfx){f.t-=dt;const px=P.x+4,py=P.y+7;
  if(f.k=='lim'){for(const b of bl)if(!b.own){const d=Math.hypot(b.x-px,b.y-py);if(d<f.r){const q=1-Math.min(1,(f.r-d)/f.r*9*dt+3*dt);b.vx*=q;b.vy*=q;b.g=0;if(b.k=='cres')b.q-=dt*.6;if(d<18||Math.hypot(b.vx,b.vy)<9){b.t=0;burst(b.x,b.y,3,'#BFF0E0',1)}}}for(const e of ens){const[x,y]=mid(e);if(Math.hypot(x-px,y-py)<f.r&&Math.random()<.85)e.ice=Math.max(e.ice,.05)}}
  if(f.k=='phi'){f.q=(f.q||0)-dt;while(f.q<=0&&f.i<f.n){f.q+=.045;const a=f.i*2.39996;f.i++;shoot({x:px+Math.cos(a)*10,y:py+Math.sin(a)*10,vx:Math.cos(a)*(120+f.i*3),vy:Math.sin(a)*(120+f.i*3),own:1,k:'petal',d:1.6,t:1.5,pierce:new Map});if(f.i%4==0)S.bit(f.i/4|0)}if(f.i>=f.n)f.t=0}
  if(f.k=='fork'){const h=P.aT>.12;if(h&&!f.w){f.w=1;for(let i=1;i<=f.n;i++){const q=trl[Math.min(trl.length-1,i*13)];for(const e of(B.on?[...ens,B]:ens)){const[x,y]=mid(e);if(Math.abs(x-q[0]-4-q[2]*14)<22+(e.r||0)&&Math.abs(y-q[1]-7)<20+(e.r||0))harm(e,1.4,q[2])}}}if(!h)f.w=0}
  if(f.k=='sort'){f.l=f.l.filter(e=>!e.dead);const n=f.l.length;f.l.forEach((e,i)=>{e.ice=Math.max(e.ice,.1);e.x=lerp(e.x,f.x+(i-(n-1)/2)*24-e.w/2,7*dt);e.y=lerp(e.y,f.y-(e.h/2),7*dt);e.vx=e.vy=0});if(f.t<=0)for(const e of f.l){e.ice=0;e.fling=2;e.fd=f.d;e.vy=140;e.vx=0}}
  if(f.k=='monte'){f.q-=dt;while(f.q<=0){f.q+=.022;const x=cam+rnd(W-8,8),y=cmy+rnd(VH-6,16),i=Math.hypot(x-cam-W/2,y-cmy-94)<76;f.all++;if(i)f.in++;f.p.push([x,y,.5,i]);for(const e of(B.on?[...ens,B]:ens)){if(e.dead)continue;const[a,b]=mid(e);if(Math.hypot(a-x,b-y)<16+(e.r||6))harm(e,f.d)}}for(const p of f.p)p[2]-=dt;f.p=f.p.filter(p=>p[2]>0);if(f.t<=0)title('π ≈ '+(4*f.in/f.all*.785*W*VH*.88/(3.1416*76*76)).toFixed(2),f.all+' points',1.4)}
  if(f.k=='log'){if(f.e.dead){f.t=0;continue}f.q-=dt;if(f.q<=0&&f.i<3){f.q=.26;f.i++;const x=mid(f.e)[0]-cam,m=(f.lo+f.hi)/2;x<m?f.hi=m:f.lo=m;S.grab(f.i*3);jolt(3,.04);SRC='cut';harm(f.e,f.e.r?(f.s?9:5.5):Math.max(2.5,f.e.k=='stack'?3:f.e.hp/2+.01));SRC=''}}
  if(f.k=='graph'){f.q-=dt;if(f.q<=0&&f.i<f.l.length){f.q=.075;const e=f.l[f.i++];S.grab(f.i);SRC='cut';if(!e.dead)harm(e,f.d);SRC='';const[x,y]=f.p[f.i];burst(x,y,8,'#F0C0FF',1)}}
  if(f.k=='grad'){f.q-=dt;if(f.q<=0&&f.i<f.n){f.q=.2;f.i++;const e=foesNear(300,0),s=e?sgn(mid(e)[0]-px):P.dir;shoot({x:px+s*8,y:P.y+13,vx:s*150,vy:0,own:1,k:'grad',d:.8+f.i*.55,t:2.2,seek2:e,hs:f.i});S.step(1)}if(f.i>=f.n)f.t=Math.min(f.t,0)}}
 for(let i=pfx.length;i--;)if(pfx[i].t<=0)pfx.splice(i,1)}
const limOn=()=>pfx.some(f=>f.k=='lim');
function progDraw(c){const px=P.x+4-cx,py=P.y+7-cy;
 for(const f of pfx){if(f.k=='lim')for(let k=1;k<7;k++){const r=f.r/k;c.globalAlpha=.75-k*.08;for(let a=0;a<6.283;a+=1.7/r+.03)R(c,k==1?'#BFF0E0':'#6CC8C0',px+Math.cos(a+clock*(k%2?1:-1)*.6)*r,py+Math.sin(a+clock*(k%2?1:-1)*.6)*r,1,1);c.globalAlpha=1}
  if(f.k=='fork')for(let i=f.n;i>0;i--){const q=trl[Math.min(trl.length-1,i*13)];if(!q)continue;catDraw(c,q[0]+4-cx,q[1]+15-cy,{pose:P.aT>0?'hit':!q[3]?'up':Math.abs(q[4])>14?'run':'idle',ph:P.an-i,dir:q[2],K:1,t:clock,mat:1,rim:.7,k:P.cb});num(c,i,q[0]+3-cx,q[1]-8-cy,O_)}
  if(f.k=='sort'){const n=f.l.length;f.l.forEach((e,i)=>{const x=f.x+(i-(n-1)/2)*24-cx,h=6+i*5;R(c,O_,x-8,f.y+16-cy,16,1);R(c,'#F6DDA0',x-6,f.y+18-cy,12,h);num(c,i+1,x-1,f.y+20-cy,INKC)})}
  if(f.k=='monte'){for(let a=0;a<6.283;a+=.02)R(c,O_,W/2+Math.cos(a)*76,94+Math.sin(a)*76,1,1);for(const[x,y,t,i]of f.p){disc(c,i?O_:'#8FD0C6',x-cx,y-cy,t>.4?4:t>.2?2:1)}}
  if(f.k=='log'&&!f.e.dead){const y=mid(f.e)[1]-cy;for(const x of[f.lo,f.hi]){R(c,O_,x-1,y-34,2,68);R(c,O_,x+(x==f.lo?0:-6),y-34,6,2);R(c,O_,x+(x==f.lo?0:-6),y+32,6,2)}const m=(f.lo+f.hi)/2;for(let j=-30;j<30;j+=4)R(c,BONE,m,y+j,1,2)}
  if(f.k=='graph')for(let i=0;i<f.p.length;i++){const[x,y]=f.p[i];if(i<=f.i){disc(c,'#FFFFFF',x-cx,y-cy,3);if(i){const[a,b]=f.p[i-1];let X=a,Y=b;for(let k=1;k<=6;k++){const nx=lerp(a,x,k/6)+(k<6?rnd(9,-9):0),ny=lerp(b,y,k/6)+(k<6?rnd(9,-9):0);penTo(X-cx,Y-cy,nx-cx,ny-cy,c,k%2?'#FFFFFF':'#E0A0FF',2);X=nx;Y=ny}}}}}
 if(P.psi>0){const d=P.dir*-36,o=catPose();o.mat=1;o.rim=.8;c.globalAlpha=.55+.25*Math.sin(clock*18);catDraw(c,px+d,py+8,o);c.globalAlpha=1;for(let i=0;i<14;i++){const t=i/13;R(c,'#B4E8FF',lerp(px,px+d,t),py+Math.sin(t*9.4+clock*9)*5,2,1)}}}
/* ---------- a friend who walks with you ---------- */
let AL=null;const allyOf=()=>{const L=LEVELS[lvl];return L&&L.ally&&(part>0||L.met)&&SV.un['m_'+L.ally]?L.ally:null};
function allyStep(dt){const k=allyOf();if(!k||lock||mode!='play'){AL=null;return}const q=trl[Math.min(trl.length-1,30)];if(!AL||AL.k!=k)AL={k,x:P.x-26,y:P.y,ph:0,c:2,dir:1,vx:0};const o=AL.x;let tx=q[0]-P.dir*(P.idle>.3?14:0),ty=q[1];
 AL.c-=dt;if(AL.go>0){AL.go-=dt;const e=AL.e;if(e&&!e.dead){const[x,y]=mid(e);AL.x=lerp(AL.x,x-4,14*dt);AL.y=lerp(AL.y,y-7,14*dt);if(Math.hypot(AL.x+4-x,AL.y+7-y)<16&&!AL.h){AL.h=1;harm(e,3,sgn(x-o));burst(x,y,10,AN[k].h,1);S.hit()}}}else{const far=Math.hypot(AL.x-tx,AL.y-ty)>240;AL.x=far?tx:lerp(AL.x,tx,16*dt);AL.y=far?ty:lerp(AL.y,ty,16*dt);if(AL.c<=0){const e=foesNear(120,0,1).find(e=>!guarded(e)&&!e.r&&!e.hid);if(e){AL.e=e;AL.h=0;AL.go=.5;AL.c=2.6}else AL.c=.4}}
 AL.vx=(AL.x-o)/dt;if(Math.abs(AL.vx)>12)AL.dir=sgn(AL.vx);AL.ph+=Math.abs(AL.vx)*dt*.1;AL.air=!q[3]}
function allyDraw(c){if(!AL)return;const x=AL.x+4-cx;if(x<-40||x>W+40)return;const g=AL.y+15-cy;beast(c,AL.k,x,g,{K:1,dir:AL.dir,ph:AL.ph,m:clamp(Math.abs(AL.vx)/120,0,1),air:AL.air||AL.go>0,t:clock,mat:m1})}
/* another friend comes for one moment: in the last fight */
let HP_=null;
