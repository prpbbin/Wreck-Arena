/* Six bosses. Shared body B: x, y, r, hp, open (dazed), st (state). Each kind has its own step. */
const seg=(b,o)=>{const s={k:'seg',ar:1,x:-999,y:0,w:15,h:7,t:0,...o};sol.push(s);return s};
const daze=(b,t)=>{b.st='rest';b.open=t;b.t=.3;b.go=0},shocks=(x,v=150)=>{for(const s of[-1,1])shoot({x:x+s*18,y:B.G,vx:s*v,k:'shock',t:2,r:4})},touch=(b,r)=>Math.hypot(clamp(b.x,P.x,P.x+8)-b.x,clamp(b.y,P.y,P.y+14)-b.y)<r;
function beams(b,dt){for(const q of b.bm){q.t-=dt;if(q.t<=0&&!q.go){q.go=1;S.shot();S.boom();jolt(5,.03)}if(q.go&&q.t>-.32&&Math.abs(q.x-P.x-4)<q.w/2+4)ouch(q.x)}b.bm=b.bm.filter(q=>q.t>-.4)}
const beam=(x,t=.75,w=24)=>{B.bm.push({x,t,w,t0:t});S.warn()};
const BK={
/* 1. Infinite Loop: a snake that repeats the same circle until you break it */
loop:{name:'Infinite Loop',sub:'while (true)',tr:'boss',hp:72,r:14,intro(b){b.x=A0+280;b.y=b.G+40;b.tr=[];b.i=0;b.st='dig';b.t=1.6;b.k=0;S.roar()},
 step(b,dt,px,py){const G=b.G,sp=b.ph>1?1.2:.9;b.on=b.st!='dig';if(b.ph==1&&b.hp<b.max*.5){b.ph=2;title('i++','The loop runs faster',1.6);S.roar()}
  if(b.open>0){b.open-=dt;b.y=lerp(b.y,G-11,8*dt);b.ring=0;for(let i=0;i<b.tr.length;i++){const q=b.tr[i];q[1]=lerp(q[1],G-7,6*dt);q[0]=lerp(q[0],b.x-b.dir*i*3,3*dt)}if(b.open<=0){b.st='dig';b.t=.7;b.k=0;b.i=0}return}
  if(b.st=='dig'){b.ring=0;b.y=Math.min(G+44,b.y+260*dt);if(b.nx==null){b.nx=clamp(px+(b.k%2?-1:1)*96,A0+34,A1-34);b.x0=b.nx}if(Math.random()<.8)fxs.push({x:b.nx+rnd(12,-12),y:G-2,vx:rnd(20,-20),vy:-rnd(90,30),t:.4,col:TH.t,n:-1,g:260});if(Math.random()<.2)jolt(1.5);b.t-=0;if(b.t<=0){b.i++;if(b.k>=3){b.st='wheel';b.c=0;b.x=b.nx;b.y=G+30;b.dir=sgn(px-b.x);b.a=0;b.k=0;b.t=.8}else{b.st='leap';b.u=0;b.x1=clamp(b.x0+(px>b.x0?1:-1)*(130+rnd(40)),A0+30,A1-30);b.h=rnd(128,92);b.tr=[];b.sh=0}b.nx=null;S.roll();burst(b.x0,G,12,TH.t)}}
  else if(b.st=='leap'){b.u+=dt/1.35*sp;b.x=lerp(b.x0,b.x1,b.u);b.y=G+34-Math.sin(clamp(b.u,0,1)*Math.PI)*(b.h+34);if(b.ph>1&&b.u>.5&&!b.sh){b.sh=1;for(const v of[-70,0,70])shoot({x:b.x,y:b.y,vx:v,vy:10,g:190,k:'seed2',t:3})}if(b.u>=1.3){b.k++;b.st='dig';b.t=.55/sp;burst(b.x1,G,12,TH.t)}else if(b.u>1)b.y=G+40+(b.u-1)*60}
  else{b.ring=lerp(b.ring||8,29,4*dt);if(b.t>0)b.y=lerp(b.y,G-b.ring-6,6*dt);else{b.y=G-b.ring-6;b.x+=b.dir*175*sp*dt;b.a+=b.dir*6.4*sp*dt;if(Math.random()<.5)puff(b.x,G);if(b.x<A0+36||b.x>A1-36){b.x=clamp(b.x,A0+36,A1-36);b.dir*=-1;jolt(6,.03);S.boom();if(++b.c>=(b.ph>1?3:2)){title('break;','The loop is open',1.1);b.open=2.6}}}}
  const T=b.tr;if(b.ring){T.length=0;for(let i=0;i<39;i++){const a=b.a-i/39*6.283;T.push([b.x+Math.cos(a)*b.ring,b.y+Math.sin(a)*b.ring])}}else{const q=T[0];if(!q||Math.hypot(q[0]-b.x,q[1]-b.y)>3){T.unshift([b.x,b.y]);if(T.length>42)T.pop()}}
  for(let i=0;i<T.length;i+=3)if(Math.hypot(T[i][0]-px,T[i][1]-py)<12&&T[i][1]<G+4){ouch(T[i][0]);break}}},
/* 2. Stack King: throws blocks from the top; you climb them */
stack:{name:'Stack King',sub:'last in, first out',tr:'boss2',hp:100,r:16,intro(b){b.x=A0+300;b.n=0;b.y=b.G-14;b.st='push';b.t=1.6;b.th=[];S.roar();b.dir=-1},
 step(b,dt,px,py){const G=b.G,sp=b.ph>1?1.25:1;b.on=true;if(b.ph==1&&b.hp<b.max*.5){b.ph=2;b.up2=1}b.dir=sgn(px-b.x);
  for(const t of b.th){t.vy+=460*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.t+=dt;if(Math.abs(t.x-px)<24&&Math.abs(t.y-py)<16)ouch(t.x);if(t.y>=G-9){t.end=1;jolt(5,.02);S.boom();shocks(t.x,b.ph>1?120:0.01);const s={k:'block',ar:1,x:t.x-20,y:G-18,w:40,h:18,t:0,life:8};sol.push(s);near.push(s);if(ovl(P,s)){P.y=s.y-14;P.on=0}for(let i=0;i<8;i++)puff(t.x+rnd(20,-20),G)}}b.th=b.th.filter(t=>!t.end);
  for(const s of sol)if(s.k=='block'&&s.life>0&&(s.life-=dt)<=0){s.off=1;burst(s.x+20,s.y+9,10,'#A8A08B')}sol=sol.filter(s=>!(s.k=='block'&&s.off));
  const top=G-b.n*18-14;if(b.st!='hop'||!b.go)b.y=lerp(b.y,top,9*dt);
  if(b.open>0){b.open-=dt;if(b.open<=0){b.st='push';b.t=.9;for(const s of sol)if(s.k=='block')s.life=Math.min(s.life,.5)}return}
  if(b.st=='push'){if((b.pt=(b.pt||0)-dt)<=0&&b.n<6){b.pt=.17;b.n++;S.land(1);jolt(2);burst(b.x,G-6,5,'#A8A08B')}if(b.t<=0&&b.n>=6){b.st='throw';b.t=.7;b.k=0;b.pt=0;if(b.up2){b.up2=0;title('push, push, push','Two blocks at a time',1.6);S.roar()}}}
  else if(b.st=='throw'){b.wn=b.t<.4;if(b.t<=0){const m=b.ph>1?2:1;for(let i=0;i<m&&b.n>2;i++){b.n--;const T=1.05,tx=clamp(px+P.vx*.4+(i?rnd(90,-90):0),A0+24,A1-24),y0=G-b.n*18-9;b.th.push({x:b.x,y:y0,vx:(tx-b.x)/T,vy:(G-9-y0)/T-.5*460*T,t:0,tx})}S.shot();S.dash();b.t=.85/sp;if(b.n<=2){b.st='hop';b.t=.9;b.k=0;b.go=0}}}
  else if(b.st=='hop'){if(!b.go){if(b.t<=0){b.go=1;b.vy=-235;b.vx=clamp((px-b.x)/.8,-140,140);b.oy=0;S.jump()}}else{b.vy+=620*dt;b.oy=(b.oy||0)+b.vy*dt;b.x=clamp(b.x+b.vx*dt,A0+28,A1-28);b.y=top+b.oy;if(b.oy>=0){b.oy=0;b.y=top;b.go=0;jolt(7,.04);S.boom();shocks(b.x,150*sp);b.t=.4;if(++b.k>=(b.ph>1?3:2)){daze(b,3.2);b.n=1;burst(b.x,G-9,14,'#A8A08B');for(let i=0;i<3;i++)puff(b.x+rnd(20,-20),G)}}}}
  if(b.open<=0&&Math.abs(b.x-px)<25&&py>b.y-6)ouch(b.x)}},
/* 3. Recursion: f(n) = f(n-1) + f(n-1) */
rec:{name:'Recursion',sub:'f(n) = f(n−1) + f(n−1)',tr:'boss',hp:100,r:30,intro(b){b.x=A0+260;b.y=b.G-300;b.st='drop';b.vy=0;b.t=3;S.roar()},
 step(b,dt){if(b.st=='drop'){b.vy+=520*dt;b.y+=b.vy*dt;if(b.y>b.G-34){const e=mkFoe('slime',b.x-20,{n:5,boss:1});sizeSlime(e);e.y=b.G-e.h;ens.push(e);b.st='run';jolt(10,.12);S.boom();shocks(b.x);b.bar=1}return}
  let w=0;for(const e of ens)if(e.boss)w+=(2**e.n-1)*(e.n>1?1:1)-(e.n>1?(1-e.hp/e.hp0)*1:0);b.hp=b.max*w/31;b.bt=(b.bt||0)-dt;const big=ens.filter(e=>e.boss&&e.n>2).length;
  if(b.bt<=0){b.bt=big?2.4:3.4;const x=clamp(P.x+rnd(90,-90),A0+16,A1-16);for(let i=0;i<(big?3:2);i++)shoot({x:clamp(x+i*46-46,A0+10,A1-10),y:b.G-210-i*26,vy:20,g:230,k:'cryst',t:4,r:4})}
  if(!ens.some(e=>e.boss))bossDie()}},
/* 4. Sine Dragon: its back is a wave you can ride */
sine:{name:'Sine Dragon',sub:'y = A sin(kx − ωt)',tr:'boss2',hp:125,r:17,intro(b){b.dir=1;b.x=A0-60;b.y=b.G-80;b.st='pass';b.k=0;b.A=17;b.w=.034;b.on=true;b.sg=Array.from({length:17},()=>seg(b));S.roar()},
 step(b,dt,px,py){b.on=true;if(b.ph==1&&b.hp<b.max*.55){b.ph=2;title('A × 1.6,  k × 1.5','A stronger wave',1.7);S.roar()}const sp=b.ph>1?150:122,G=b.G,ba=G-58,f=x=>ba+Math.sin(x*b.w-clock*2.6)*b.A;b.A=lerp(b.A,b.ph>1?28:17,dt);b.w=lerp(b.w,b.ph>1?.05:.034,dt*.5);beams(b,dt);
  if(b.open>0){b.open-=dt;b.y=lerp(b.y,G-24,5*dt);if(b.open<=0){b.st='pass'}}
  else if(b.st=='pass'){b.x+=b.dir*sp*dt;b.y=lerp(b.y,f(b.x)-4,8*dt);b.ft=(b.ft||1)-dt;if(b.ft<=0&&b.x>A0&&b.x<A1){b.ft=b.ph>1?.75:1.1;const a=Math.atan2(py-b.y,px-b.x);for(const o of b.ph>1?[-.2,.2]:[0])shoot({x:b.x,y:b.y,vx:Math.cos(a+o)*125,vy:Math.sin(a+o)*125,k:'zero',t:3});S.shot()}
   const c=(A0+A1)/2;if(b.k%3==2&&(b.x-c)*b.dir>0){b.k++;b.open=2.8;title('y = 0','The wave is flat. Hit the head',1.1)}
   if(b.x>A1+270||b.x<A0-270){b.dir*=-1;b.k++;if(b.k%3==1)for(let i=0;i<(b.ph>1?4:3);i++)beam(clamp(px+(i-1)*62+rnd(20,-20),A0+16,A1-16),.9+i*.35)}}
  b.sg.forEach((s,i)=>{const x=b.x-b.dir*(i+1)*13,y=b.open>0?lerp(s.y,G-16-Math.sin(i*.5+clock*2)*3,5*dt):f(x);const ox=s.x;if(P.on&&P.gs==s){P.x=clamp(P.x+(x-7-ox),A0+4,A1-12);P.y=y-P.h}s.x=x-7;s.y=y;s.i=i});
  if(b.open<=0&&touch(b,b.r-3))ouch(b.x)}},
/* 5. Zero, the moon */
moon:{name:'Zero',sub:'the moon that ate the numbers',tr:'boss',hp:170,r:27,intro(b){b.st='fall';b.t=1.7;b.x=A0+230;b.y=b.G-260;S.roar()},step:(b,dt)=>moonStep(b,dt)},
/* 6. God of Physics: he does not break the laws, he edits them */
god:{name:'God of Physics',sub:'he writes the laws',tr:'god',hp:330,r:24,intro(b){b.x=A0+250;b.y=b.G-230;b.st='rest';b.t=1.8;b.on=true;b.n=-1;b.hd=[{x:b.x-40,y:b.y},{x:b.x+40,y:b.y}];b.law='';S.roar()},
 step(b,dt,px,py){const G=b.G,cx=(A0+A1)/2,ph=b.ph;b.on=true;beams(b,dt);b.lt=(b.lt||0)-dt;if(b.lt<=0&&b.law){b.law='';LAW.flip=LAW.mir=LAW.ice=0;LAW.t=1;S.unmat()}
  b.t-=dt*[0,0,.14,.3,.55][ph];const w=[0,.75,.5,.22,0][ph];if(b.hp<b.max*w&&ph<4){if(ph==3){b.ph=4;b.n=-1;b.st='rest';b.t=1.2;b.open=0;bl=[];S.roar();jolt(10,.14);title('0 / 0','All laws at once',2.2);goBreak();return}b.ph++;b.n=-1;b.st='rest';b.t=1.6;b.open=0;b.bm=[];S.roar();jolt(9,.12);bl=[];if(b.ph==2)title('Second law','Now the world is upside down',1.9);else{title('Your creature is mine','He rolls Fortune against you',2.2);b.pet=1;goBreak()}return}
  const home=(x,y,k=4)=>{b.x=lerp(b.x,x,k*dt);b.y=lerp(b.y,y,k*dt)};b.hd.forEach((h,i)=>{if(!h.go){h.x=lerp(h.x,b.x+(i?38:-38),7*dt);h.y=lerp(h.y,b.y+12+Math.sin(clock*3+i*2)*5,7*dt)}});
  if(b.open>0){b.open-=dt;home(b.x,G-27,6);if(b.open<=0){b.st='rest';b.t=.4}return}
  const law=(t,s,n)=>{b.law=t;b.lt=s;title(t,n,1.4);S.neg();jolt(4)},SQ={1:['meteor','beam','hands','ice','hands'],2:['flip','hands','fast','beam','meteor','hands'],3:['roll','roll','hands','flip','roll','mirror','hands'],4:['beam','flip','hands','roll','fast','beam','mirror','hands','meteor','roll','hands']};
  if(b.st=='rest'){home(cx+Math.sin(clock*.9)*70,G-84,2);if(b.t<=0){b.n++;b.st=SQ[b.ph][b.n%SQ[b.ph].length];b.k=0;b.go=0;b.t=.5}return}
  if(b.st=='meteor'){home(cx,G-98,3);if(!b.go){b.go=1;b.t=.4;title('F = m a','Heavy things fall',1.2)}if(b.t<=0){b.t=.36;const x=b.k%2?clamp(px+rnd(40,-40),A0+12,A1-12):rnd(A1-14,A0+14);shoot({x,y:G-230,vy:30,g:300,k:'rock6',t:3,r:7});if(++b.k>9){b.st='rest';b.t=1.1}}}
  else if(b.st=='beam'){home(clamp(px+(px<cx?120:-120),A0+40,A1-40),G-88,2.5);if(b.t<=0){if(b.k==0)title('E = m c²','Leave the light',1.1);const n=b.k;if(n<(b.ph==1?3:5)){beam(px,.72,26);if(b.ph>1)beam(clamp(px+(n%2?74:-74),A0+14,A1-14),.95,22);b.t=.62;b.k++}else{b.st='rest';b.t=1.3}}}
  else if(b.st=='hands'){home(clamp(px,A0+60,A1-60),G-90,2.2);const h=b.hd[b.k%2];if(b.k>=(b.ph==1?3:4)&&!b.hd.some(h=>h.go)){daze(b,2.6);title('Now','He is close to the ground',.9);return}if(b.t<=0&&!b.hd.some(h=>h.go)){h.go=1;h.t=.5;b.t=.2;S.warn()}for(const h of b.hd)if(h.go==1){h.x=lerp(h.x,px,7*dt);h.y=lerp(h.y,G-96,8*dt);h.t-=dt;if(h.t<=0){h.go=2;h.v=60}}else if(h.go==2){h.v+=1500*dt;h.y+=h.v*dt;if(Math.abs(h.x-px)<17&&Math.abs(h.y-py)<16)ouch(h.x);if(h.y>G-9){h.y=G-9;h.go=3;h.t=.35;jolt(7,.04);S.boom();shocks(h.x,140);burst(h.x,G,10,'#E8E2D2')}}else if(h.go==3){h.t-=dt;if(h.t<=0){h.go=0;b.k++;b.t=.25}}}
  else if(b.st=='ice'||b.st=='flip'||b.st=='fast'||b.st=='mirror'){home(cx+Math.sin(clock*1.4)*110,G-90,2);if(!b.go){b.go=1;b.t=.9;if(b.st=='ice'){law('μ = 0',6,'No friction');LAW.ice=1}if(b.st=='flip'){law('g = −g',6,'Up is down');LAW.flip=1}if(b.st=='fast'){law('t × 1.35',6,'Time runs faster');LAW.t=1.35}if(b.st=='mirror'){law('x = −x',5,'Left is right');LAW.mir=1}b.e=b.lt}
   if(b.t<=0){b.t=b.st=='ice'?1:1.25;if(b.st=='ice'||b.st=='fast'){const s=b.k%2?-1:1;shoot({x:s>0?A0+6:A1-6,y:G,vx:s*170,k:'shock',t:3,r:4})}else{const n=7,o=rnd(1);for(let i=0;i<n;i++){const a=o+i/n*6.283;shoot({x:b.x,y:b.y,vx:Math.cos(a)*84,vy:Math.sin(a)*84,k:'zero',t:4})}}S.shot();b.k++}if(b.k>=5){b.st='rest';b.t=1}}
  else if(b.st=='roll'){home(clamp(px+(px<cx?110:-110),A0+40,A1-40),G-96,2.5);if(!b.go){b.go=1;b.t=.95;b.gl=POW[Math.random()*5|0];b.gn=2+(Math.random()*8|0);S.spin()}if(b.t>.3&&(b.t*18|0)!=b.sp){b.sp=b.t*18|0;S.roll9()}if(b.t<=0&&b.go==1){b.go=2;b.t=1.1;const n=b.gn,a=Math.atan2(py-b.y,px-b.x);S.grab(n);
    if(b.gl=='mul')for(let i=0;i<n;i++)shoot({x:b.x,y:b.y,vx:Math.cos(a+(i-(n-1)/2)*.17)*150,vy:Math.sin(a+(i-(n-1)/2)*.17)*150,k:'zero',t:3});
    if(b.gl=='neg'){law('g = −g',3,'He rolled −1');LAW.flip=1}if(b.gl=='zero'){P.stun=.75;rings.push({x:b.x,y:b.y,r:10,m:240,t:.5});S.zero();shoot({x:b.x,y:b.y,vx:Math.cos(a)*120,vy:Math.sin(a)*120,k:'zero',t:4,r:5})}
    if(b.gl=='swap'){const x=P.x,y=P.y;P.x=clamp(b.x-4,A0+6,A1-14);P.y=b.y-7;P.on=0;P.vy=0;b.x=x+4;b.y=y-10;burst(P.x,P.y,12,O_,1);S.swap();beam(P.x+4,.7,30)}
    if(b.gl=='sin'){S.sin();for(let i=0;i<3;i++)for(const s of[-1,1])shoot({x:(s>0?A0:A1)-s*i*46,y:G,vx:s*(120+n*8),k:'shock',t:4,r:4})}}
   else if(b.go==2&&b.t<=0){b.st='rest';b.t=.5}}
  if(touch(b,b.r-6))ouch(b.x)}}};
const O_='#DDA24A',ovl=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,LAW={flip:0,mir:0,ice:0,t:1,f:0,m:0};
function bossStep(dt){const b=B,K=BK[b.kind];b.G=b.G||gh[A0+190];
 if(b.st=='sky'){if(P.x>A0+90&&mode=='play'){saveArena();lock=true;for(const x of[A0-26,A1])sol.push({k:'rock',dyn:1,x,y:b.G-260,w:26,h:300,t:0});b.keep=ens.filter(e=>e.x>A1+30);ens=[];AU.track(K.an&&b.m<1.3?b.m<1?'rival':'rival2':K.an=='fox'?'duel':K.an?'rival2':K.tr);b.bar=1;K.intro(b);save();const pk_=K.an&&lvl<NL?(LEVELS[lvl].o==8?'8':LEVELS[lvl].id)+','+part:'';title(K.name,K.sub,2.6);if(PREF[pk_]&&!pretold[pk_]){pretold[pk_]=1;talk(PREF[pk_],()=>title(K.name,K.sub,2.2))}}return}
 if(b.st=='dead'||b.st=='gone')return;b.hurt-=dt;b.t-=dt;if(b.kind!='loop')b.a+=dt*.7;K.step(b,dt,P.x+4,P.y+7);if(b.kind=='god')helpStep(b,dt)}

/* ---------- drawing the bosses ---------- */
function bossDraw(c){const b=B;if(b.st=='sky'||b.st=='dead'||b.st=='gone')return;const x=Math.round(b.x-cx),y=Math.round(b.y-cy),h=b.hurt>0,dz=b.open>0,G=b.G-cy,E=m1||b.kind=='god'?BONE:'#22262A';
 const face=(x,y,s=6,w=3)=>{if(dz){for(const q of[-1,1])for(let k=-2;k<=2;k++){R(c,E,x+q*s+k,y+k,1,1);R(c,E,x+q*s+k,y-k,1,1)}for(let k=0;k<3;k++){const a=clock*5+k*2.1;R(c,O_,x+Math.cos(a)*(s+9),y-14+Math.sin(a)*3,3,3)}}else for(const q of[-1,1]){R(c,E,x+q*s-(w>>1),y-2,w,5);R(c,E,x+q*s-(q<0?w:1),y-4,w+1,1)}};
 if(b.kind=='moon'){drawBoss(c);return}
 const KD=BK[b.kind].draw;if(KD&&b.kind!='dead'){KD(c,b,h,face);return}helpDraw(c);
 for(const q of b.bm||[]){const X=q.x-cx;if(!q.go){const k=1-q.t/q.t0;c.globalAlpha=.25+.3*((clock*18|0)%2);R(c,'#B8483A',X-q.w/2*k,0,Math.max(2,q.w*k),G);c.globalAlpha=1;R(c,'#B8483A',X-q.w/2,G-2,q.w,3)}else{const w=q.w*clamp(1+q.t/.4,0,1);R(c,'#F0C67C',X-w/2,-10,w,G+10);R(c,'#FFF8E6',X-w/4,-10,w/2,G+10)}}
 if(KD){KD(c,b,h,face);return}
 if(b.kind=='loop'){const T=b.tr;for(let i=T.length-1;i>=0;i--){if(i%3)continue;const q=T[i],X=q[0]-cx,Y=q[1]-cy,r=i>30?5:i>18?7:8,n=i/3|0;if(m1){disc(c,h?BONE:'#7E3027',X,Y,r);dig(c,(n+b.i)%10,X-1,Y-2,'#F0A48E')}else{disc(c,'#3F5134',X,Y,r);disc(c,h?'#FFFFFF':n%2?'#7A8B4E':'#5F7646',X,Y-1,r-1);R(c,'#C9B273',X-2,Y+r-3,4,2)}}
  if(b.st!='dig'||dz||b.y<b.G){const d=b.ring?0:sgn(b.dir||(b.x1-b.x0)||1);disc(c,m1?'#B8483A':'#4C6140',x,y,12);disc(c,h?'#FFFFFF':m1?'#D98A70':'#8A9C56',x,y-1,10);R(c,m1?'#7E3027':'#C9B273',x-7,y+5,14,3);face(x,y-3,5);if(!dz&&(clock*3|0)%3==0){R(c,'#B8483A',x-1,y+8,2,5);R(c,'#B8483A',x-3,y+12,2,2);R(c,'#B8483A',x+1,y+12,2,2)}}
  /* hide what is under the ground */const g0=G+2;c.clearRect(0,g0,W,VH-g0+1)}
 if(b.kind=='stack'){const by=y+14;for(let i=0;i<b.n;i++){const Y=by+i*18,X=x+Math.round(Math.sin(clock*3+i)*1.2);blockDraw(c,X-22,Y,44,18,b.n-1-i,h)}
  R(c,m1?'#B8483A':'#8C8574',x-17,y-12,34,26);R(c,h?'#FFFFFF':m1?'#D98A70':'#B3AB97',x-17,y-12,34,4);R(c,m1?'#7E3027':'#6E6859',x-17,y+11,34,3);for(const k of[-14,-5,4])R(c,O_,x+k,y-19,6,7),R(c,O_,x+k+2,y-22,2,3);R(c,O_,x-15,y-14,30,3);face(x,y,8,4);R(c,E,x-7,y+7,14,dz?1:b.wn?4:2);for(const t of b.th){blockDraw(c,t.x-20-cx,t.y-9-cy,40,18,7,0);R(c,'#B8483A',t.tx-cx-20,G-2,40,3)}}
 if(b.kind=='rec'&&b.st=='drop')slimeDraw(c,{n:5,w:54,h:40,x:b.x-27,y:b.y-20,vy:200,hurt:0,ice:0,on:0,t:clock},x-27,y-20,m1,clock);
 if(b.kind=='sine'){for(let i=b.sg.length-1;i>=0;i--){const s=b.sg[i],X=s.x-cx+7,Y=s.y-cy,r=Math.max(4,9-i*.32)|0;if(m1){disc(c,h?BONE:'#7E3027',X,Y+r,r);dig(c,(i*3+(clock*6|0))%10,X-1,Y+r-2,'#F0A48E')}else{disc(c,'#2F5A66',X,Y+r,r);disc(c,h?'#FFFFFF':i%2?'#5E98A2':'#4C8490',X,Y+r-1,r-1);R(c,'#E9DDB8',X-2,Y+r*2-3,5,2)}if(i%2==0){R(c,m1?O_:'#D98A5A',X-1,Y-4,3,4);R(c,m1?O_:'#D98A5A',X-b.dir*2,Y-2,3,2)}}
  const d=b.dir;disc(c,m1?'#7E3027':'#2F5A66',x,y,16);disc(c,h?'#FFFFFF':m1?'#B8483A':'#5E98A2',x,y-1,14);R(c,h?'#FFFFFF':m1?'#B8483A':'#5E98A2',d>0?x+8:x-22,y,14,9);R(c,'#E9DDB8',d>0?x+8:x-22,y+9,14,3);for(let k=0;k<9;k++){R(c,O_,x-d*(7+k),y-13-k*.8,2,3);R(c,O_,x-d*(1+k),y-15-k*.8,2,3)}face(x+d*3,y-3,5);for(let k=0;k<8;k++)R(c,O_,x+d*(20-k*1.6)+Math.sin(clock*6+k)*2,y+11+k,1,1)}
 if(b.kind=='god'){const I=m1?'#D98A70':'#E8E2D2',D=m1?'#3A1712':'#22322E';for(let k=0;k<26;k++){const a=k/26*6.283+clock*.5;dig(c,(k*7+(clock*2|0))%10,x+Math.cos(a)*36-1,y-12+Math.sin(a)*36-2,k%3?'#7D8F87':O_)}
  for(let j=0;j<44;j++){const w=6+j*.42+Math.sin(j*.35+clock*4)*(j>30?2:0);R(c,D,x-w,y-4+j,w*2,1);R(c,I,x-w,y-4+j,1,1);R(c,I,x+w,y-4+j,1,1);if(j%9==4)R(c,I,x-w+3,y-4+j,Math.max(1,w-5),1)}
  disc(c,I,x,y-14,13);disc(c,h?'#FFFFFF':D,x,y-14,12);if(b.gl&&b.st=='roll'&&b.go){glyph(c,b.t>.3&&b.go==1?POW[(clock*20|0)%5]:b.gl,x-10,y-24,O_,3);if(b.go==2)num(c,b.gn,x+13,y-30,BONE,2)}else{if(dz)face(x,y-14,5);else{disc(c,O_,x,y-14,5);disc(c,D,x,y-14,3);R(c,BONE,x-1+clamp((P.x-b.x)*.03,-3,3),y-15,2,2)}}
  for(const s of[-1,1])for(let k=0;k<7;k++)R(c,I,x+s*(5+k),y-26-k,2,1);
  b.hd.forEach((q,i)=>{const X=Math.round(q.x-cx),Y=Math.round(q.y-cy),f=q.go>1;disc(c,I,X,Y,f?11:8);disc(c,D,X,Y,f?10:7);for(let k=0;k<4;k++)R(c,I,X-8+k*4,Y-(f?6:12),1,f?10:7);if(q.go==1)R(c,'#B8483A',P.x+4-cx-14,G-2,28,3)});
  if(b.pet)spr(c,PET,x-24+Math.sin(clock*3)*4,y-44,PM,0,0);
  if(b.law){R(c,INKC,W/2-24,18,48,3);R(c,O_,W/2-23,19,46*clamp(b.lt/6,0,1),1)}}
}
const blockDraw=(c,x,y,w,h,n,f)=>{R(c,m1?'#B8483A':'#8C8574',x,y,w,h);R(c,f?'#FFFFFF':m1?'#D98A70':'#A8A08B',x,y,w,2);R(c,m1?'#7E3027':'#6E6859',x,y+h-2,w,2);R(c,m1?'#7E3027':'#6E6859',x+w*.3,y+2,1,h-4);if(m1)dig(c,n%10,x+w/2-2,y+5,BONE,2);else R(c,'#6E6859',x+w*.7,y+2,1,h-4)};
function slimeDraw(c,e,x,y,m,t){const q=e.on?1+Math.sin(e.t*6)*.06+(e.sq||0):1-clamp(e.vy/900,-.2,.2),w=e.w*(2-q),h=e.h*q,X=x+e.w/2,Y=y+e.h,f=e.hurt>0,ic=e.ice>0;for(let j=0;j<h;j++){const k=j/h,v=w/2*Math.sqrt(1-(1-Math.min(1,k*1.25+.12))**2);c.fillStyle=f?'#FFFFFF':ic?'#C9DCE2':m?(j<3?'#D98A70':'#B8483A'):(j<3?'#A9DDD2':k>.8?'#3E7A78':'#5FA8A2');c.fillRect(X-v|0,Y-h+j|0,v*2|0,1)}
 const s=Math.max(2,e.w*.16)|0,E=m?BONE:'#17282B';R(c,E,X-s-(e.n>2?2:1),Y-h*.62,e.n>2?4:2,e.n>2?6:3);R(c,E,X+s-1,Y-h*.62,e.n>2?4:2,e.n>2?6:3);if(e.n>1){num(c,e.n,X-1,Y-h*.32,m?BONE:'#D8F2EA',e.n>3?2:1)}}
