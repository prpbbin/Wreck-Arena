/* The twelve fights. Every animal walks, strikes and leaps like you, and has one power that looks like cheating.
   b.m: how serious it is. Below 1 a friendly match, 1 an argument, above 1.3 a real fight. Hit it exactly when it shines: that is a counter. */
const RT={hare:['Zeno the Hare','the next half is always faster'],fox:['Goto the Fox','he is already behind you'],tort:['Lim the Tortoise','nothing ever reaches him'],deer:['Phi the Deer','137.5 degrees, again and again'],wolf:['Fork the Wolf','one of them is real'],rac:['Quick the Raccoon','small first, big last'],mag:['Hash the Magpie','everything has its slot'],frog:['Monte the Frog','he does not know it either'],spi:['Edge the Spider','all nodes are connected'],owl:['Log the Owl','half, and half again'],snake:['Key the Snake','you see only noise'],oct:['Thread the Octopus','eight things at once']};
const segD=(px,py,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=clamp(((px-a[0])*x+(py-a[1])*y)/(x*x+y*y||1),0,1);return Math.hypot(a[0]+x*t-px,a[1]+y*t-py)};
const RV={
 tell(b,t){b.tw=t;b.tell=t;b.shine=1;S.warn()},
 open(b,t){b.st='rest2';b.tell=0;b.shine=0;b.open=(TH.swim?1.6:1)*t*(b.m<1?1.35:b.m<1.3?1.1:.95);b.al=1;b.guard=0;b.on=true;b.vx=0},
 end(b,t=.5){b.st='think';b.t=t/b.sp;b.tell=0;b.shine=0;b.al=1;b.guard=0;b.on=true;b.k=0;b.go=0},
 feet:b=>b.G-b.r,
 hitBox(b,dx,w,h=34){if(P.x+8>b.x+dx-w&&P.x<b.x+dx+w&&P.y+14>b.y+b.r-h&&P.y<b.y+b.r+4)ouch(b.x)}};
/* one special move for every animal. Returns true when it is over */
const RS={
hare(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.q=0;RV.tell(b,.55/b.sp);b.dx=sgn(px-b.x);title('1/2 + 1/4 + 1/8 ...','',1)}
 if(b.q==0){b.ln=[b.x,b.dx];if((b.tell-=dt)<=0){b.q=1;const far=b.dx>0?A1-26:A0+26,e=px+b.dx*150/2**(b.k*.7);b.x0=b.x;b.x1=clamp(b.k?e:far,A0+26,A1-26);b.u=0;S.dash();b.shine=0}}
 else{b.u+=dt/(.19+.08/(b.k+1));b.x=lerp(b.x0,b.x1,Math.min(1,b.u));ghostsR(b);RV.hitBox(b,0,17,26);if(b.u>=1){b.k++;b.ln=0;if(b.k>=n)return 1;b.q=0;b.dx=sgn(px-b.x);b.f=b.dx;RV.tell(b,Math.max(.2,.46*.72**b.k)/b.sp)}}},
fox(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.q=0;b.w=.3;S.swap();burst(b.x,b.y,16,O_,1);title('goto cat;','',1)}
 b.w-=dt;if(b.q==0){b.al=0;b.on=false;if(b.w<=0){b.q=1;b.w=(b.m<1?.5:.4)/b.sp;const s=Math.random()<.5?1:-1;b.up_=b.ph>1&&b.k%3==2;b.x=clamp(px+(b.up_?0:s*50),A0+20,A1-20);if(Math.abs(b.x-px)<30&&!b.up_)b.x=clamp(px-s*50,A0+20,A1-20);b.y=b.up_?b.G-120:RV.feet(b);b.f=sgn(px-b.x)||1;b.al=1;b.on=true;rings.push({x:b.x,y:b.y,r:4,m:30,t:.3});S.neg();b.shine=1;b.tell=b.w}}
 else if(b.q==1){b.tell=b.w;if(b.w<=0){b.q=2;b.w=.2;b.shine=0;b.vy=b.up_?430:0;S.dash()}}
 else{if(b.up_){b.y=Math.min(RV.feet(b),b.y+b.vy*dt);if(b.y>=RV.feet(b)&&!b.bm_){b.bm_=1;shocks(b.x,150);S.boom();jolt(5,.03)}RV.hitBox(b,0,16,30)}else{b.x=clamp(b.x+b.f*400*dt,A0+18,A1-18);ghostsR(b);RV.hitBox(b,b.f*8,18,26)}
  if(b.w<=(b.up_?-.2:0)){b.bm_=0;if(++b.k>=n)return 1;b.q=0;b.w=.24/b.sp;S.swap();burst(b.x,b.y,8,O_,1)}}},
tort(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.q=0;RV.tell(b,.7);b.guard=1;b.bub=1;title('lim','Hit him when he stops',1.2)}
 b.rl=(b.rl||0)+dt*(b.q?12:4)*b.f;for(const q of bl)if(q.own&&Math.hypot(q.x-b.x,q.y-b.y)<56){q.vx*=1-7*dt;q.vy*=1-7*dt;q.t-=dt*2}
 if(!b.q){b.y=RV.feet(b)-3;if((b.tell-=dt)<=0){b.q=1;b.shine=0;b.f=sgn(px-b.x);b.vx=b.f*(b.m<1?190:225)*b.sp;b.vy=0;S.roll()}}
 else{b.x+=b.vx*dt;b.vy+=620*dt;b.y=Math.min(RV.feet(b),b.y+b.vy*dt);if(b.y>=RV.feet(b)){if(b.vy>120){shocks(b.x,130);S.boom()}b.vy=0;if(b.ph>1&&Math.abs(b.x-(A0+A1)/2)<14&&!b.hp_){b.hp_=1;b.vy=-250;S.jump()}}if(Math.random()<.5)puff(b.x,b.G);RV.hitBox(b,0,15,24);if(b.x<A0+18||b.x>A1-18){b.x=clamp(b.x,A0+18,A1-18);b.vx*=-1.04;b.f*=-1;b.hp_=0;jolt(5,.02);S.land(1);if(++b.k>=n){b.bub=0;b.vx=0;b.y=RV.feet(b);return 1}}}},
deer(b,dt,px,py){const n=b.m<1?26:b.ph>1?52:38;if(!b.go){b.go=1;b.k=0;b.w=.7;b.q=0;RV.tell(b,.7);title('× 137.5°','Find the way between the petals',1.2);b.a0=Math.random()*6.28}
 if(b.q==0){b.x=lerp(b.x,(A0+A1)/2,3*dt);b.w-=dt;if(b.w<=0){b.q=1;b.w=0;b.shine=0}}
 else if(b.q==1){b.w-=dt;while(b.w<=0&&b.k<n){b.w+=.055/b.sp;const a=b.a0+b.k*2.39996;b.k++;if(Math.sin(a)<.62)shoot({x:b.x+Math.cos(a)*16,y:b.y-10+Math.sin(a)*14,vx:Math.cos(a)*84,vy:Math.sin(a)*84,k:'petal',t:4,r:2.5});if(b.k%5==0)S.bit(b.k/5%5|0)}if(b.k>=n){b.q=2;RV.tell(b,.5);b.f=sgn(px-b.x)}}
 else if(b.q==2){if((b.tell-=dt)<=0){b.q=3;b.shine=0;b.vx=b.f*330;S.goat();S.dash()}}
 else{b.x+=b.vx*dt;ghostsR(b);RV.hitBox(b,b.f*10,18,30);if(b.x<A0+22||b.x>A1-22){b.x=clamp(b.x,A0+22,A1-22);jolt(7,.04);S.boom();return 1}}},
wolf(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.w=.7;RV.tell(b,.7);b.fk=[];b.ri=Math.random()*n|0;title('fork();','Only one has bright eyes',1.3);S.roar();b.sd=px<(A0+A1)/2?1:-1;for(let i=0;i<n;i++){const s=i%2?-b.sd:b.sd;b.fk.push({s,x:s>0?A1+30+i*8:A0-30-i*8,t:.8+i*(.62/b.sp),h:b.ph>1&&i%3==2?1:0,real:i==b.ri})}b.al=0;b.on=false}
 b.shine=0;let live=0;for(const f of b.fk){f.t-=dt;if(f.t>0){live=1;continue}if(f.end)continue;live=1;f.x-=f.s*255*b.sp*dt;const u=clamp((f.s>0?A1-f.x:f.x-A0)/380,0,1);f.y=f.h?Math.sin(u*3.14)*66:0;if(Math.abs(f.x-px)<15&&Math.abs(b.G-f.y-14-py)<15)ouch(f.x);if(f.real){b.x=f.x;b.y=RV.feet(b)-f.y;b.on=true;b.f=-f.s}if(f.s>0?f.x<A0-30:f.x>A1+30){f.end=1;if(f.real)b.on=false}if(Math.random()<.3)puff(f.x,b.G)}
 if(!live){b.fk=null;b.x=px<(A0+A1)/2?A1-50:A0+50;b.y=RV.feet(b);b.al=1;b.on=true;b.f=sgn(px-b.x);burst(b.x,b.y,12,AN.wolf.h,1);return 1}},
rac(b,dt,px,py){const n=7,w=(A1-A0)/n;if(!b.go){b.go=1;b.w=b.m<1?1.5:b.ph>1?1:1.25;b.k=-1;b.sl=[1,2,3,4,5,6,7].sort(()=>Math.random()-.5);b.dn=b.ph>1&&Math.random()<.5;RV.tell(b,.5);title(b.dn?'7, 6, 5, 4 ...':'1, 2, 3, 4 ...','They fall in this order',1.4);S.mul(7)}
 b.shine=0;b.x=lerp(b.x,A0+w*.5+w*(b.dn?0:6),1.5*dt);b.w-=dt;if(b.w<=0){b.k++;if(b.k>=n){b.sl=null;return 1}b.w=(b.m<1?.46:b.ph>1?.3:.38);const i=b.sl.indexOf(b.dn?7-b.k:b.k+1);beam(A0+w*(i+.5),.42,w-8);S.grab(b.k)}},
mag(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4,w=(A1-A0)/5;if(!b.go){b.go=1;b.k=0;b.q=0;b.w=.8;RV.tell(b,.6);S.crow()}
 b.shine=0;b.y=lerp(b.y,b.q==2?b.y:b.G-112,4*dt);b.air=1;if(b.q==0){b.x=lerp(b.x,px,1.5*dt);b.w-=dt;if(b.w<=0){const v=10+(Math.random()*89|0);b.hv=v;b.hr=b.ph>1&&b.k%2?v%5:Math.min(4,(px-A0)/w|0);b.hv=v-v%5+b.hr;b.q=1;b.w=(b.m<1?1.25:.95)/b.sp;title(b.hv+' mod 5 = '+b.hr,'',.9);beam(A0+w*(b.hr+.5),b.w,w-6);if(b.ph>1)beam(A0+w*((b.hr+2)%5+.5),b.w+.18,w-6)}}
 else if(b.q==1){b.w-=dt;if(b.w<=-.25){b.k++;if(b.k>=n){b.air=0;b.hv=0;return 1}b.q=b.k%2?2:0;b.w=.5;if(b.q==2){b.x0=px>(A0+A1)/2?A0+20:A1-20;b.d_=sgn(px-b.x0);b.u=-.55}}}
 else{if(b.u<0){b.x=lerp(b.x,b.x0,6*dt);b.y=lerp(b.y,b.G-90,6*dt);b.u+=dt*.9;b.f=b.d_;if(b.u>=0){b.u=0;S.dash()}}else{b.u+=dt/(.95/b.sp);b.x=b.x0+b.d_*b.u*340;b.y=b.G-90+Math.sin(Math.min(1,b.u)*3.14)*74;ghostsR(b);if(Math.hypot(b.x-px,b.y-py)<18&&ouch(b.x)){const s=Math.min(12,P.bits);P.bits-=s;if(s)title('- '+s+' bits','Thank you',1)}if(b.u>=1){b.q=0;b.w=.35}}}},
frog(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.q=0;b.w=.4;b.pt=[];RV.tell(b,.4);title('random()','Watch the ground',1.1)}
 b.shine=b.q==0;b.w-=dt;if(b.q==0){if(b.w<=0){b.q=1;b.air=1;b.x0=b.x;b.x1=Math.random()<.45?clamp(px,A0+24,A1-24):A0+24+Math.random()*(A1-A0-48);b.h=70+Math.random()*60;b.u=0;b.f=sgn(b.x1-b.x);S.jump()}}
 else if(b.q==1){b.u+=dt/(.72/b.sp);b.x=lerp(b.x0,b.x1,Math.min(1,b.u));b.y=RV.feet(b)-Math.sin(Math.min(1,b.u)*3.14)*b.h;if(b.u>.5)RV.hitBox(b,0,15,28);if(b.u>=1){b.air=0;b.y=RV.feet(b);jolt(5,.03);S.boom();shocks(b.x,130*b.sp);b.k++;b.q=b.k>=n?2:0;b.w=b.q==2?0:.34/b.sp;b.nd=0}}
 else{b.w-=dt;if(b.w<=0&&b.nd<(b.m<1?22:b.ph>1?48:34)){b.w=.07;b.nd++;b.pt.push({x:A0+8+Math.random()*(A1-A0-16),y:b.G-6-Math.random()*96,t:.75})}if(b.nd>=(b.m<1?22:b.ph>1?48:34)&&!b.pt.length)return 1}
 for(const q of b.pt){q.t-=dt;if(q.t<0&&!q.h){q.h=1;if(Math.hypot(q.x-px,q.y-py)<13)ouch(q.x);burst(q.x,q.y,3,'#F8E070')}}b.pt=b.pt.filter(q=>q.t>-.12)},
owl(b,dt,px,py){const n=b.m<1?2:3;if(!b.go){b.go=1;b.k=0;b.lo=A0;b.hi=A1;b.q=0;b.w=.4;b.rd=(b.rd||0);title('log₂ n','Stand in the half that stays dark',1.4)}
 b.air=1;b.x=lerp(b.x,(b.lo+b.hi)/2,2*dt);b.y=lerp(b.y,b.G-90,4*dt);b.w-=dt;const m=(b.lo+b.hi)/2;
 if(b.q==0&&b.w<=0){b.q=1;b.w=b.tw_=[1.05,.85,.72][b.k]/(b.m<1?.8:b.sp);b.hl=px<m?0:1;S.warn()}
 else if(b.q==1&&b.w<=0){b.q=2;b.w=.3;S.boom();jolt(6,.04);const[a,c]=b.hl?[m,b.hi]:[b.lo,m];b.fl=[a,c];if(px>a&&px<c||px<b.lo||px>b.hi)ouch(px<m?px-4:px+4);b.hl?b.hi=m:b.lo=m}
 else if(b.q==2&&b.w<=0){b.fl=0;b.k++;b.q=0;b.w=.12;if(b.k>=n){b.rd++;if(b.ph>1&&b.rd%2){b.go=0;return}b.air=0;b.lo=b.hi=0;return 1}}},
spi(b,dt,px,py){const n=b.m<1?2:b.ph>1?4:3;if(!b.go){b.go=1;b.k=0;b.q=0;b.w=.3;title('G = (V, E)','Do not touch the edges',1.3)}
 b.y=lerp(b.y,b.G-98,3*dt);b.x=lerp(b.x,(A0+A1)/2,2*dt);b.th_=1;b.w-=dt;
 if(b.q==0&&b.w<=0){b.q=1;b.w=b.tw_=(b.m<1?1.15:.9)/b.sp;b.nd_=[];const c=6;for(let i=0;i<c;i++)b.nd_.push([A0+14+(A1-A0-28)*(i+.15+Math.random()*.7)/c,b.G-[8,58,14,72,26,50][(i+b.k*2)%6]-Math.random()*14]);b.eg=[];for(let i=0;i<c-1;i++)b.eg.push([i,i+1]);if(b.ph>1)b.eg.push([0,2],[3,5]);S.warn()}
 else if(b.q==1&&b.w<=0){b.q=2;b.w=.42;S.shot();S.sin();jolt(4,.03)}
 else if(b.q==2){for(const[i,j]of b.eg)if(segD(px,py,b.nd_[i],b.nd_[j])<9){ouch(px);break}if(b.w<=0){b.nd_=null;b.q=0;b.w=.28;if(++b.k>=n){b.q=3;b.vy=0;b.w=.4;b.x0=b.x}}}
 else if(b.q==3){b.x=lerp(b.x,px,4*dt);b.shine=1;if(b.w<=0){b.vy+=1300*dt;b.y+=b.vy*dt;RV.hitBox(b,0,18,26);if(b.y>=RV.feet(b)){b.y=RV.feet(b);b.th_=0;shocks(b.x,150);jolt(8,.05);S.boom();return 1}}}},
snake(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.q=0;b.w=.6;title('c = m ⊕ k','Watch the dust',1.2);S.neg();burst(b.x,b.y,20,'#70D888',1)}
 b.w-=dt;if(b.q==0){b.al=.06;b.on=false;b.x=lerp(b.x,px+P.vx*.2,3.4*b.sp*dt);if(Math.random()<.6)puff(b.x+rnd(10,-10),b.G);if(b.ph>1&&Math.random()<.25)puff(A0+rnd(380),b.G);if(b.w<=0){b.q=1;b.w=.46/b.sp;b.x=clamp(b.x,A0+20,A1-20);S.warn();b.dg=1}}
 else if(b.q==1){if(Math.random()<.9)fxs.push({x:b.x+rnd(14,-14),y:b.G-1,vx:rnd(40,-40),vy:-rnd(110,40),t:.4,col:'#70D888',n:Math.random()*10|0,g:260});if(b.w<=0){b.q=2;b.w=.5;b.dg=0;b.al=1;b.on=true;b.u=0;S.crow();S.dash();jolt(5,.03);if(b.ph>1)for(const a of[-2.3,-1.9,-1.25,-.85])shoot({x:b.x,y:b.G-30,vx:Math.cos(a)*130,vy:Math.sin(a)*130,k:'zero',t:2.4})}}
 else{b.u+=dt*3;b.y=RV.feet(b)-Math.sin(Math.min(1,b.u)*3.14)*46;if(b.u<.9)RV.hitBox(b,0,14,30);if(b.w<=0){b.y=RV.feet(b);if(++b.k>=n){b.al=1;return 1}b.q=0;b.w=.75/b.sp}}},
oct(b,dt,px,py){const n=b.m<1?3:b.ph>1?6:4;if(!b.go){b.go=1;b.k=0;b.w=.5;RV.tell(b,.5);title('8 threads','Stand between them',1.2)}
 b.shine=0;b.y=lerp(b.y,b.G-96,3*dt);b.x=lerp(b.x,(A0+A1)/2+Math.sin(clock)*60,2*dt);b.air=1;b.w-=dt;if(b.w<=0){if(b.k>=n){b.air=0;return 1}const o=b.k%2?.5:0,w=(A1-A0)/8;b.k++;b.w=(b.m<1?1.05:b.ph>1?.62:.8);if(b.ph>1&&b.k%3==0){for(let i=0;i<8;i++){const a=i*.785+b.k;shoot({x:b.x+Math.cos(a)*14,y:b.y+Math.sin(a)*14,vx:Math.cos(a)*110,vy:Math.sin(a)*110,k:'zero',t:3})}}else for(let i=0;i<8;i++)beam(A0+w*(i+o)+6,b.m<1?.8:.62,17)}}};
const ghostsR=b=>{if(Math.random()<.8)(b.gh_=b.gh_||[]).push({x:b.x,y:b.y,f:b.f,t:.22})};
function rivalStep(b,dt,px,py){const G=b.G,real=b.m>=1.3;b.r=17;b.air=0;beams(b,dt);if(b.gh_){for(const g of b.gh_)g.t-=dt;b.gh_=b.gh_.filter(g=>g.t>0)}
 b.ph_=(b.ph_||0)+Math.abs(b.x-(b.ox??b.x))*.1;b.mv=lerp(b.mv||0,clamp(Math.abs(b.x-(b.ox??b.x))/dt/110,0,1),.3);b.ox=b.x;
 if(b.m>=1&&b.ph==1&&b.hp<b.max*.5&&b.st!='sp'){b.ph=2;b.sp*=1.16;title(real?'Now for real':'You are strong',b.name,1.5);S.roar();jolt(6,.08);rings.push({x:b.x,y:b.y,r:10,m:80,t:.4});RV.end(b,.5)}
 if(b.open>0){b.open-=dt;b.y=lerp(b.y,RV.feet(b),12*dt);b.st='rest2';if(b.open<=0)RV.end(b,.35);return}
 if(b.st=='rest2'){RV.end(b,.3);return}
 if(b.st=='think'){b.f=sgn(px-b.x);b.y=lerp(b.y,RV.feet(b),12*dt);const want=b.k_%3==1?130:74;if(Math.abs(px-b.x)>want+14)b.x+=b.f*(real?96:76)*dt;else if(Math.abs(px-b.x)<want-26)b.x-=b.f*70*dt;b.x=clamp(b.x,A0+20,A1-20);
  if(real&&P.aT>.13&&Math.abs(px-b.x)<44&&!(b.dc>0)&&Math.random()<.4){b.dc=1.6;b.st='dodge';b.vy=-150;b.vx=-b.f*210;S.jump();return}b.dc=(b.dc||0)-dt;
  if(b.t<=0){const sq=b.m<1?['strike','leap','sp','strike']:real?['sp','strike','leap','strike','sp','leap']:['strike','sp','leap','strike','strike','sp'];b.st=sq[b.k_++%sq.length];b.go=0;b.k=0;b.q=0;if(b.st=='sp')b.t=9}return}
 if(b.st=='dodge'){b.vy+=640*dt;b.x=clamp(b.x+b.vx*dt,A0+20,A1-20);b.y+=b.vy*dt;b.air=1;ghostsR(b);if(b.y>=RV.feet(b)){b.y=RV.feet(b);RV.end(b,.12)}return}
 if(b.st=='strike'){const N=real?3:b.m<1?1:2;if(b.q==0){b.f=sgn(px-b.x);b.w=(b.w>0?b.w:1)-dt;if(Math.abs(px-b.x)>52&&b.w>0)b.x+=b.f*165*b.sp*dt;else{b.q=1;RV.tell(b,(b.m<1?.5:b.k?.24:.38)/b.sp)}}
  else if(b.q==1){if((b.tell-=dt)<=0){b.q=2;b.w=.17;b.shine=0;S.swipe(2);b.vx=b.f*(330+Math.random()*70)}}
  else{b.x=clamp(b.x+b.vx*dt,A0+18,A1-18);b.vx*=1-4*dt;b.sw=b.w;ghostsR(b);RV.hitBox(b,b.f*14,19,30);if((b.w-=dt)<=0){b.sw=0;if(++b.k>=N)RV.open(b,real?.75:1.1);else{b.q=1;b.f=sgn(px-b.x);RV.tell(b,.26/b.sp)}}}return}
 if(b.st=='leap'){if(b.q==0){if(!b.go){b.go=1;RV.tell(b,.42/b.sp);b.f=sgn(px-b.x)}if((b.tell-=dt)<=0){b.q=1;b.shine=0;b.vy=-330;b.vx=clamp((px-b.x)/.95,-260,260);S.jump()}}
  else{b.air=1;b.vy+=(b.vy>0?1000:620)*dt;b.x=clamp(b.x+b.vx*dt,A0+20,A1-20);b.y+=b.vy*dt;if(b.vy>0)RV.hitBox(b,0,15,28);if(b.y>=RV.feet(b)){b.y=RV.feet(b);b.air=0;jolt(6,.03);S.boom();shocks(b.x,(real?165:140)*b.sp);RV.open(b,.7)}}return}
 if(b.st=='sp'){if(RS[b.an](b,dt,px,py)){b.bm=b.bm.filter(q=>q.go);RV.open(b,real?1.7:2.1)}}}
function rivalDraw(c,b,h){const x=b.x-cx,y=b.y+b.r-cy+1,k=b.an,G=b.G-cy,dz=b.open>0,t=clock;
 /* marks on the ground, before the hit */
 if(b.sl){const w=(A1-A0)/7;b.sl.forEach((v,i)=>{const X=A0+w*(i+.5)-cx,dn=b.dn?7-b.k<v+0:b.k+1>v,u=b.dn?v>7-b.k-1+0:v<=b.k;R(c,INKC,X-9,G-26,18,20);R(c,u?'#4A5553':['#5E98A2','#6FB5AE','#8CC09A','#C9B45C','#DDA24A','#D0704A','#B8485A'][v-1],X-8,G-25,16,18);num(c,v,X-3,G-21,'#FFFFFF',2)})}
 if(b.st=='sp'&&k=='mag')for(let i=0;i<5;i++){const w=(A1-A0)/5;R(c,'#F0E8D6',A0+w*i-cx,G-3,1,5);num(c,i,A0+w*(i+.5)-cx-3,G+5,O_,2)}
 if(b.ln){const[a,d]=b.ln;penTo(a-cx,b.y-cy,(d>0?A1:A0)-cx,b.y-cy,c,'#D0604A',2,.6)}
 if(b.lo&&b.st=='sp'){const m=(b.lo+b.hi)/2;c.globalAlpha=.4;R(c,'#080A14',A0-cx,0,b.lo-A0,G);R(c,'#080A14',b.hi-cx,0,A1-b.hi,G);c.globalAlpha=1;if(b.q==1){const[a,d]=b.hl?[m,b.hi]:[b.lo,m];c.globalAlpha=.2+.25*(1-b.w/b.tw_)+.1*((clock*14|0)%2);R(c,'#D0604A',a-cx,0,d-a,G);c.globalAlpha=1;R(c,'#D0604A',a-cx,G-3,d-a,4)}if(b.fl){c.globalAlpha=.85;R(c,'#FFF0C0',b.fl[0]-cx,0,b.fl[1]-b.fl[0],G);c.globalAlpha=1}for(const q of[b.lo,b.hi,m])R(c,O_,q-cx-1,0,2,G)}
 if(b.nd_){for(const[i,j]of b.eg){const a=b.nd_[i],d=b.nd_[j];if(b.q==2){let X=a[0],Y=a[1];for(let q=1;q<=7;q++){const nx=lerp(a[0],d[0],q/7)+(q<7?rnd(8,-8):0),ny=lerp(a[1],d[1],q/7)+(q<7?rnd(8,-8):0);penTo(X-cx,Y-cy,nx-cx,ny-cy,c,q%2?'#FFFFFF':'#F0A0E8',3);X=nx;Y=ny}}else penTo(a[0]-cx,a[1]-cy,d[0]-cx,d[1]-cy,c,'#D0604A',1,.6)}for(const[X,Y]of b.nd_){disc(c,'#40285C',X-cx,Y-cy,5);disc(c,'#FFD868',X-cx,Y-cy,3)}}
 if(b.pt)for(const q of b.pt){if(q.t>0){const r=3+q.t*12;for(let a=0;a<6.283;a+=.5)R(c,'#D0604A',q.x-cx+Math.cos(a)*r,q.y-cy+Math.sin(a)*r,1,1)}else disc(c,'#F8E070',q.x-cx,q.y-cy,11)}
 if(b.th_)R(c,'#E8D8F0',x,0,1,Math.max(0,b.y-cy-10));
 if(b.fk)for(const f of b.fk)if(!f.end&&f.t<=0)beast(c,'wolf',f.x-cx,G-(f.y||0)+1,{K:2,dir:-f.s,ph:t*22,m:1,t,mat:m1||!f.real,rim:f.real?1:.4,eye:f.real?0xFF80F8FF:0xFF604030,flash:f.real&&h,a:f.real?1:.8,hit:1});else if(!f.end&&f.t<.45){R(c,(t*16|0)%2?'#D0604A':'#F0C0A0',f.s>0?W-7:2,G-24,5,14)}
 for(const g of b.gh_||[])beast(c,k,g.x-cx,g.y+b.r-cy+1,{K:2,dir:g.f,ph:b.ph_,m:1,t,mat:m1,a:g.t*1.6,air:b.air});
 if(b.bub)for(let q=1;q<5;q++){const r=60/q;for(let a=0;a<6.283;a+=2.4/r+.04)R(c,'#BFF0E0',x+Math.cos(a+t*(q%2?1:-1))*r,b.y-cy+Math.sin(a+t*(q%2?1:-1))*r,1,1)}
 if(b.al>0&&!b.fk){const sh=b.shine&&(t*20|0)%2;beast(c,k,x+(b.tell>0&&b.tell<.2?rnd(2,-1):0),y,{K:2,dir:b.f,ph:b.bub?b.rl:b.ph_,m:b.mv||0,air:b.air,t,mat:m1,ball:b.bub,flash:h,rim:sh?1:.5,a:b.al<1?b.al:null,hit:b.sw>0,blink:dz&&(t*4|0)%2,qy:b.tell>0?.92:1,qx:b.tell>0?1.06:1});
  if(sh)for(let i=0;i<4;i++){const a=i*1.571;for(let q=2;q<9;q++)R(c,'#FFFFFF',x+b.f*10+Math.cos(a)*q,b.y-cy-14+Math.sin(a)*q,q<5?2:1,q<5?2:1)}
  if(b.sw>0){const u=1-b.sw/.17;for(let i=0;i<20;i++){const f=i/19;if(f>u*1.7)continue;const a=-1.3+f*2.6;R(c,AN[k].h,x+b.f*8+Math.cos(a)*30*b.f,b.y-cy+Math.sin(a)*24,3,3)}}}
 if(dz)for(let q=0;q<3;q++){const a=t*5+q*2.1;R(c,O_,x+Math.cos(a)*16,b.y-cy-b.r-14+Math.sin(a)*3,3,3)}
 for(const q of b.bm||[]){const X=q.x-cx,A=AN[k].h;if(!q.go){const u=1-q.t/q.t0;c.globalAlpha=.22+.25*((clock*18|0)%2);R(c,'#B8483A',X-q.w/2*u,0,Math.max(2,q.w*u),G);c.globalAlpha=1;R(c,'#D0604A',X-q.w/2,G-2,q.w,3)}else{const w=q.w*clamp(1+q.t/.4,0,1);R(c,'#F0C67C',X-w/2,-10,w,G+10);R(c,'#FFF8E6',X-w/4,-10,w/2,G+10)}}}
for(const k of AK)BK['r_'+k]={name:RT[k][0],sub:RT[k][1],tr:'rival',hp:118,r:17,an:k,rival:1,intro(b){b.an=k;b.name=RT[k][0];b.x=A0+290;b.y=b.G-17;b.f=-1;b.sp=b.m<1?.92:b.m<1.3?1:1.1;b.k_=0;b.al=1;b.on=true;RV.end(b,1.1);S.roar()},step:rivalStep,draw:rivalDraw};
/* a counter: the hit came while it was shining */
function rivalHit(b){if(!b.an||!(b.tell>0)||!b.shine||b.open>0||b.st=='sp'&&b.guard)return 1;b.tell=0;b.shine=0;b.ln=0;b.bub=0;title('Counter!','',.9);S.parry();S.brk();jolt(6,.14);rings.push({x:b.x,y:b.y,r:6,m:60,t:.35});if(b.st=='sp')b.go=0;RV.open(b,1.5);return 2}
/* after the fight it stays where it fell, and thinks */
let RSTG=null;
const restDraw=c=>{if(!RSTG)return;const x=RSTG.x-cx;if(x<-50||x>W+50)return;const y=RSTG.y-cy+1;beast(c,RSTG.k,x,y,{K:2,dir:P.x<RSTG.x?-1:1,t:clock*.6,mat:m1,blink:clock%3<1.2,qy:.86,qx:1.05});if(Math.abs(P.x-RSTG.x)<120)for(let i=0;i<3;i++)R(c,BONE,x-4+i*4,y-46+Math.sin(clock*3+i)*1.4,2,2)};
