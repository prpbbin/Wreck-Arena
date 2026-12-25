/* The bots. They press the same buttons as you and see the picture with a delay, like a person.
   Every moment a bot looks a little into the future: where will he be, where will I be, will this blow land,
   does it end the fight, and what happens to me if I miss. It also remembers what you usually do. */
const reactOf=q=>Math.round(lerp(24,9,q));                       /* frames between the picture and the thought */
const seenA=(e,r)=>{const H=AR.hist,h=H[Math.max(0,H.length-1-r)];return h&&h.find(q=>q.f==e)||{f:e,x:e.x,y:e.y,vx:e.vx,vy:e.vy,st:e.st,t:e.t,mv:e.mv,dir:e.dir,on:e.on,stun:e.stun,dg:e.dg,dc:e.dc,aj:e.aj,uj:e.uj,inv:e.inv,dmg:e.dmg}};
const overG=(x,m=0)=>AR.stage.so.some(s=>x>s[0]+m&&x<s[0]+s[2]-m);
const floorAt=(x,y)=>{let b=999;for(const s of AR.stage.so)if(x>s[0]&&x<s[0]+s[2]&&s[1]>=y-4)b=Math.min(b,s[1]);for(const s of AR.sf)if(x>s.x&&x<s.x+s.w&&s.y>=y-4)b=Math.min(b,s.y);return b};
/* where something will be after t seconds: a fall is only a parabola */
function aheadA(o,t){let x=o.x+o.vx*t*(o.st==2?1-.45*t:1),y=o.y,v=o.vy;if(!o.on){const g=GRV*(AR.stage.f=='low'?.62:1)*(o.st==2?.8:1),tm=v<FALL?Math.min(t,(FALL-v)/g):0;y+=v*tm+g*tm*tm/2+(t-tm)*Math.max(v,FALL);const f=floorAt(x,o.y);if(y>f)y=f}return[x,y]}
/* one blow against one future: does it touch? */
function touchA(f,m,dir,T,o,hy){const rs=(f.boss?1.35:1),slow=f.ef.slow>0?1/.6:1;for(const u of[.15,.5,.9]){const t=(m.su+m.ac*u)*slow;let sx=f.x+f.vx*(f.on?.25:.7)*Math.min(t,.22),sy=f.y;const tm=Math.max(0,t-m.su);if(m.tp){const e=T;if(Math.abs(e.x-f.x)<112&&Math.abs(e.y-f.y)<52)return .7;return 0}if(m.up){sy+=m.up*tm+GRV*.4*tm*tm;sx+=0}else if(!f.on)sy+=f.vy*t+GRV*.42*t*t;if(m.mv)sx+=dir*m.mv*tm*(m.up?0:1);
  let[ex,ey]=aheadA(o,t);if(hy==1){ey=Math.min(ey,o.y-JV*Math.max(0,t-.05)+GRV*.5*t*t)}if(hy==2)ex+=sgn(o.x-f.x)*55*t/.3;
  const hx=sx+dir*m.x*rs,hyy=sy+m.y*rs,nx=clamp(hx,ex-6,ex+6),ny=clamp(hyy,ey-17,ey);if(Math.hypot(nx-hx,ny-hyy)<m.r*f.rg*rs-1)return 1;if(m.lx&&(ex-f.x)*dir>6&&Math.abs(ex-f.x)<m.lx&&Math.abs(ey-9-hyy)<11)return 1}return 0}
function touchP(f,m,dir,o){const p=m.pr,dx=o.x-f.x;if(p.k=='trap')return Math.abs(dx)<46&&o.on?.35:0;if(p.ring)return Math.hypot(dx,o.y-f.y)<70?.7:.15;if(p.both)return Math.abs(dx)>16&&Math.abs(dx)<120&&Math.abs(o.y-f.y)<26?.75:0;if(p.k=='cloud')return Math.abs(dx)<62&&dx*dir>0&&Math.abs(o.y-f.y)<26?.6:0;if(dx*dir<8)return 0;if(p.g){for(let t=.05;t<p.t;t+=.07){const x=f.x+dir*12+p.vx*dir*t,y=f.y-9+(p.vy||0)*t+p.g*t*t/2,[ex,ey]=aheadA(o,m.su+t);if(Math.hypot(ex-x,ey-9-y)<p.r+(p.boom?14:7))return .75}return 0}
 const t=m.su+Math.abs(dx)/(p.vx||200);if(t>p.t+m.su)return 0;const[,ey]=aheadA(o,t);const e=Math.abs(ey-9-(f.y-9));return e<p.r+9+(p.fan?16:0)?.85-Math.min(.4,Math.abs(dx)/500):p.home&&e<50?.4:0}
/* does this push throw him out? fly the parabola and look */
function flyA(e,o,q,dir,mul=1){const v=(q.kb+q.kg*.86*(o.dmg+q.d))*mul/(e.w*(1+.12*(e.perk.wt||0))),a=q.a*Math.PI/180;let x=o.x,y=o.y,vx=Math.cos(a)*v*dir,vy=-Math.sin(a)*v;const st=clamp(.13+v*.00125,.14,.95),k=AR.shr||1;for(let t=0;t<st+.12;t+=.05){x+=vx*.05;y+=vy*.05;vx*=.945;vy+=GRV*.04;if(Math.abs(x)>BLX*k||y<BLT*k||y>BLB)return 1}return overG(x)?0:y>20?.55:Math.abs(x)>250?.4:.18}
/* the way home: try plans in the head, take one that arrives */
const PLN=[];for(const a of[0,.12,.28,.5,.8])for(const o of['J','U','JU','JJ','JJU','UJ','GU','JGU',''])PLN.push([a,o]);
function planHome(f){let best=null,bs=-1e9;const s0=AR.stage.so.reduce((a,s)=>{const c=clamp(f.x,s[0]+12,s[0]+s[2]-12);return Math.abs(c-f.x)<Math.abs(a-f.x)?c:a},1e4),dir=sgn(s0-f.x);
 for(const[a,o]of PLN){const n=(o.match(/J/g)||[]).length;if(n>f.aj||o.includes('U')&&f.uj||o.includes('G')&&f.dc>.2)continue;const b={x:f.x,y:f.y,vx:f.vx,vy:f.vy,on:0,st:0,drop:0};let i=0,w=a,t=0,ok=0;for(;t<2.4;t+=1/30){const h=Math.abs(s0-b.x)<5?0:sgn(s0-b.x);if(w>0)w-=1/30;if(i<o.length&&w<=0&&(i==0||b.vy>-30)){const c=o[i++];if(c=='J'){b.vy=-JV*.93;if(b.vx*h<0)b.vx=0}if(c=='U'){b.vy=(f.T.S.u.up||-345);b.vx=h*90;if(f.T.S.u.blink)b.y-=f.T.S.u.blink}if(c=='G'){b.vx=h*215;b.vy=-120}w=.1}
   if(b.vx*h<138*f.s)b.vx+=h*760/30;b.vy=Math.min(b.vy+GRV*(AR.stage.f=='low'?.62:1)/30*(b.vy<0?1:1),FALL);if(body(b,1/30,AR.sf)){ok=1;break}if(b.wl&&b.y<70&&f.wj>0){ok=.8;break}if(b.y>BLB-8||Math.abs(b.x)>BLX)break}
  const sc=(ok?100*ok:-Math.abs(s0-b.x)*.2-60)-n*7-(o.includes('U')?11:0)-(o.includes('G')?8:0)-t*7+a*6;if(sc>bs){bs=sc;best=[a,o,ok,dir]}}return best}
function think(f,dt){const A=f.ai||(f.ai={k:0,ag:rnd(1.2),wait:0,dd:1,ddt:0,pl:null,pt:0,mem:0,hold:0}),I=f.in_,q=f.q,r=reactOf(q);I.l=I.r=I.u=I.d=0;I.jh=1;A.wait-=dt;A.ddt-=dt;A.ag+=dt;A.hold-=dt;
 const go=d=>{if(d>0)I.r=1;else if(d<0)I.l=1},E=foesOf(f);
 /* flying: lean to the middle, and up */
 if(f.st==2){if(q>.25)go(-sgn(f.x));if(q>.5&&Math.abs(f.vx)<Math.abs(f.vy))I.d=0;A.pl=null;return}
 const off=!f.on&&!overG(f.x)&&f.y>-150&&(f.y>-14||Math.abs(f.x)>170);
 if(off&&!(A.hunt>0)){if(f.st==1)return;if(!A.pl||(A.k++%8==0&&!A.pl[4])){const p=planHome(f);if(p)A.pl=[p[0]*lerp(1.5,1,q),p[1],p[2],p[3],0]}const p=A.pl;if(p){const s0=AR.stage.so.reduce((a,s)=>{const c=clamp(f.x,s[0]+12,s[0]+s[2]-12);return Math.abs(c-f.x)<Math.abs(a-f.x)?c:a},1e4);go(sgn(s0-f.x));p[0]-=dt;if(p[0]<=0&&p[1].length&&(p[4]==0||f.vy>-30)){const c=p[1][0];p[1]=p[1].slice(1);p[4]=1;p[0]=.1;if(c=='J')I.jump=1;if(c=='U'){I.u=1;I.l=I.r=0;I.heavy=1}if(c=='G'){I.u=1;I.dodge=1}}else if(!p[1].length&&p[4]&&f.vy>40)A.pl=null;if(f.wl&&f.vy>0&&f.wj>0&&Math.random()<.3)I.jump=1}return}
 A.pl=null;if(A.hunt>0)A.hunt-=dt;if(!E.length)return;
 /* whom to fight: near, badly hurt, and not already busy with three others */
 let T=null,o=null,bs=-1e9;for(const e of E){const s=seenA(e,r),d=Math.hypot(s.x-f.x,s.y-f.y),z=-d+e.dmg*.35+(e==A.T?30:0)-(e.boss?20:0)-(s.dead?400:0);if(z>bs){bs=z;T=e;o=s}}A.T=T;if(!T||T.dead||o.dead){const c=AR.stage.so[0];if(Math.abs(f.x)>40&&f.on)go(-sgn(f.x));return}
 /* the picture is old by r frames: move it to now */
 const rt=r/60,[nx,ny]=aheadA(o,rt);o={...o,x:lerp(o.x,nx,clamp(q*1.3,0,1)),y:lerp(o.y,ny,clamp(q*1.3,0,1)),t:o.t+rt,stun:o.stun-rt};const dx=o.x-f.x,dy=o.y-f.y,ad=Math.abs(dx),d=Math.hypot(dx,dy),s=sgn(dx),hot=o.mv&&o.st==1?o.mv.su+o.mv.ac+o.mv.re-o.t:0;
 if(f.st==1){if(f.mv.ch&&f.t>f.mv.su&&A.wait<=.2&&d<30&&Math.random()<.2+q*.6)I.light=1;if(f.mv.up||f.mv.mv&&!f.on)go(overG(f.x,8)?s:-sgn(f.x));return}
 if(f.st==3)return;
 /* danger first: a blow or a shot that will reach me */
 let dan=0,din=9;for(const e of E){const h=e==T?o:seenA(e,r);if(h.st!=1||!h.mv)continue;const m=h.mv,left=m.su-h.t-(e==T?0:rt);if(left<-m.ac||m.pr)continue;const vx=m.mv?h.dir*m.mv*(m.ac*.6):0,hx=h.x+h.dir*m.x+vx,hy=h.y+m.y+(m.up?-40:0);if(Math.hypot(hx-f.x,hy-(f.y-9))<m.r+15+Math.abs(vx)*.5||m.lx&&(f.x-h.x)*h.dir>0&&Math.abs(f.x-h.x)<m.lx+8&&Math.abs(h.y-f.y)<18||m.tp&&Math.abs(h.x-f.x)<145){dan=e;din=Math.max(0,left)}}
 let sh=0;for(const p of AR.pr){if(p.by==f||p.by.team==f.team||p.age<rt*.7)continue;if(p.k=='hole'){if(Math.hypot(p.x-f.x,p.y-f.y)<100)sh=2;continue}const vx=p.vx,vy=p.vy;for(let t=0;t<.34;t+=.06)if(Math.hypot(p.x+vx*t-f.x-f.vx*t,p.y+vy*t-(f.y-9))<p.r+10){sh=1;break}}
 if((dan||sh)&&A.seen!=(dan?dan.mv||1:AR.pr.length)){A.seen=dan?dan.mv||1:AR.pr.length;if(Math.random()<.1+q*.86){
   if(sh==2){go(f.x>0?-1:1);if(f.dc<=0){I.dodge=1}return}
   const ctr=f.T.S.d.ctr&&dan&&din<.2&&f.on;if(ctr&&Math.random()<.6){I.d=1;I.heavy=1;return}
   if(f.dc<=0&&Math.random()<.72){/* through him if there is ground behind, so that he misses and I stand at his back */const D=dan?sgn(f.x-(dan.x)):-sgn(f.x),thr=-D;const w=overG(f.x+thr*62,6)&&q>.4&&Math.random()<.6?thr:overG(f.x+D*62,6)?D:0;go(w);I.dodge=1;A.ag+=1;return}
   if(f.on||f.aj>0){I.jump=1;go(-s*(overG(f.x-s*50)?1:-1));return}}}
 /* a power in the hand */
 if(f.it&&(A.itw=(A.itw||rnd(1.6,.3)*(1.6-q))-dt)<=0){const k=f.it,near=d<70;if(k=='root'&&f.dmg>45||k=='inf'&&(near&&f.dmg>50||q<.4)||k=='fact'&&d<62||k=='swap'&&T.dmg<f.dmg-25||k=='x2'&&d<110||k=='zero'&&d<120&&f.dc>-9||k=='grav'&&(!o.on||Math.random()<.02)||['dx','sum','pi'].includes(k)&&d<150||k=='ctch'||f.itT>9){I.pow=1;A.itw=0;return}f.itT=(f.itT||0)+dt}else if(!f.it)f.itT=0;
 if(!f.it&&f.mt>=100){const k=f.T.U,ok=k=='quake'?ad<120&&Math.abs(dy)<50:k=='beam'?s==f.dir&&Math.abs(dy)<16&&ad<220:k=='dash'?d<180:1;if(ok&&T.inv<=0&&(T.dmg>45||q<.5)&&Math.random()<.04+q*.06){I.pow=1;return}}
 if(A.wait>0&&!(o.st==2&&q>.45)){move();return}
 /* all blows, three futures each */
 {const hb=T.hum&&q>.3?habitP(o.st==2||T.wt_&&T.wt_.c=='hit'?'hit':'thr'):{j:.22,g:.2,a:.3,n:.28},stuck=o.st==2?o.stun:o.frz?1.2:hot>0?hot:0,K=[];const add=(k,b,dirs,u,dn,side)=>dirs.forEach(D=>K.push({k,b,D,u,d:dn,side}));
  if(f.on){add('n1','L',[f.dir],0,0,0);add('s','L',[s],0,0,1);add('u','L',[f.dir],1);if(!f.sfp||1)add('d','L',[s],0,1)}else{add('an','L',[f.dir],0,0,0);add('as','L',[s],0,0,1);add('au','L',[f.dir],1);add('ad','L',[f.dir],0,1)}
  add('S','H',[s],0,0,1);if(!f.uj&&(f.on||overG(f.x,10)))add('U','H',[f.dir],1);if(!(f.T.S.d.ctr))add('D','H',[s],0,1);
  let B=null,bv=-1e9;for(const c of K){const m=mvD(f,c.k),D=c.side?s:c.d||c.u?f.dir:c.D;if(m.mv&&f.on&&!overG(f.x+D*m.mv*m.ac*.9,2)&&!f.sfp&&f.dmg>30&&q>.4&&!(o.st==2))continue;if(!f.on&&!overG(f.x,4)&&!(A.hunt>0)&&m.su+m.ac+m.re>.45)continue;let p=0;const su=m.su*(f.ef.slow>0?1.6:1);
    if(m.pr)p=touchP(f,m,D,o)*(stuck>su?1.2:.62);else{const a=touchA(f,m,D,T,o,0);if(stuck>su+.02)p=a;else{const j=touchA(f,m,D,T,o,1),g=touchA(f,m,D,T,o,2);p=a*(hb.n+hb.a)+j*hb.j+g*hb.g*.35;if(!o.on)p=a*.7+j*.3*(o.aj>0?1:0)}}
    if(p<=0)continue;if(T.inv>su||o.dg>su)p*=.1;if(T.ef.inf>0)p*=.3;const Q=m.pr||m,fl=flyA(T,o,{d:Q.d*(m.mh||Q.n||1)*.7,kb:Q.kb*(m.last||1),kg:Q.kg*(m.last||1),a:Q.a},D,f.p*(f.ef.x2>0?1.45:1)*(f.kbm||1)),tot=su+m.ac+m.re,risk=(1-p)*(stuck>0?2:ad<44&&o.st==0?tot*20:tot*7)*(.5+q*.8);
    let v=p*(Q.d*(m.mh||1)*(m.k=='d'?1.2:1)+fl*lerp(12,70,q)+(m.stun||Q.stun?8:0))-risk;if(f.used==c.k)v-=1.6*q;v+=(Math.random()-.5)*lerp(22,3,q);if(v>bv){bv=v;B={...c,D,p}}}
  const need=lerp(1.5,3.4,q)-Math.min(3,A.ag*.6);if(B&&bv>need){if(B.side)go(B.D);if(B.u)I.u=1;if(B.d)I.d=1;I[B.b=='L'?'light':'heavy']=1;if(!B.side&&!B.u&&!B.d&&B.D!=f.dir)go(B.D);f.sfp&&B.d&&(f.dh=0);A.wait=lerp(.75,.04,Math.sqrt(q))*rnd(1.3,.6);A.ag=0;return}}
 move();
 function move(){
  /* something fell from the sky: worth a run if I am nearer */
  let gx=null,gy=0;if(!f.it&&o.st!=2)for(const p of AR.orbs){const D=Math.hypot(p.x-f.x,p.y-f.y);if(p.y>-130&&D<150&&D<Math.hypot(p.x-o.x,p.y-o.y)+20+q*20)[gx,gy]=[p.x,p.y+8]}
  if(gx!=null){if(Math.abs(gx-f.x)>5)go(sgn(gx-f.x));if(gy<f.y-20&&Math.abs(gx-f.x)<50&&(f.on||f.vy>-20&&f.aj>0&&Math.random()<.12))I.jump=1;drop(gy);edge();return}
  /* he is outside: wait at the edge, or go after him if I can surely come back */
  const out=!overG(o.x)&&!o.on;if(out&&q>.35){const e=AR.stage.so.reduce((a,s)=>{for(const c of[s[0]+9,s[0]+s[2]-9])if(Math.abs(c-o.x)<Math.abs(a-o.x))a=c;return a},1e4);if(q>.6&&f.on&&Math.abs(f.x-e)<16&&ad<105&&o.y<60&&o.y>-110&&f.dmg<115&&!f.uj&&Math.random()<.06*q){A.hunt=.42;I.jump=1;go(s);return}if(A.hunt>0){go(s);return}if(Math.abs(f.x-e)>7)go(sgn(e-f.x));else if(Math.random()<.03&&f.on)I.jump=1;return}
  /* the right distance: just outside of his arm. Step in and out, so that he hits the air */
  const shy=q>.45&&A.ag<lerp(.5,2,q)&&o.st==0&&f.dmg>T.dmg-60,want=stands()?90:shy?47+Math.sin(AR.t*3+f.x*.02)*13:12;
  if(A.ddt<=0){A.ddt=rnd(.34,.12);A.dd=Math.random()<.5?1:-1}
  let g=ad>want+10?s:ad<want-10?-s:q>.5?A.dd:0;if(hot>0||o.st==2||o.frz)g=ad>9?s:0;if(g==-s&&!overG(f.x-s*34,4))g=s;go(g);
  if(dy<-26&&ad<78&&(f.on?Math.random()<.05+q*.13:f.vy>-10&&f.aj>0&&dy<-30&&Math.random()<.09+q*.08))I.jump=1;else if(f.on&&o.st!=2&&Math.random()<.004+.012*q&&ad<120)I.jump=1;
  if(!f.on&&f.vy>0&&q>.55&&overG(f.x,6)&&dy>10&&ad<60)I.d=1;
  /* another rock on the other side of a hole */if(f.on&&!f.sfp&&g&&!overG(f.x+g*22)&&floorAt(f.x+g*26,f.y)>500){if(AR.stage.so.some(s=>g>0?s[0]>f.x&&s[0]-f.x<110:s[0]+s[2]<f.x&&f.x-s[0]-s[2]<110))I.jump=1;else{I.l=I.r=0;if(ad>30&&!overG(o.x)&&0)go(g)}}
  drop(o.y);edge();if(d>95&&f.on&&f.T.S.s.pr&&f.T.S.s.pr.vx>150&&Math.abs(dy)<16&&A.wait<=0&&Math.random()<.012+q*.02){I.l=I.r=0;go(s);I.heavy=1;A.wait=lerp(1,.35,q)}}
 function stands(){return f.T.S.s.pr&&f.T.S.s.pr.vx>250&&A.ag<2.4&&q>.5}
 function drop(y){if(f.on&&f.sfp&&y>f.y+20&&!I.light&&!I.heavy){I.l=I.r=0;I.d=1}}
 function edge(){const g=I.r-I.l;if(f.on&&g&&!f.sfp&&!I.jump&&!overG(f.x+g*13+f.vx*.09)&&floorAt(f.x+g*16,f.y)>500){I.l=I.r=0;if(Math.abs(f.vx)>50)go(-sgn(f.vx))}if(!f.on&&!overG(f.x,8)&&!(A.hunt>0)){I.l=I.r=0;const c=AR.stage.so.reduce((a,s)=>{const c=clamp(f.x,s[0]+14,s[0]+s[2]-14);return Math.abs(c-f.x)<Math.abs(a-f.x)?c:a},1e4);go(sgn(c-f.x))}}}
