/* ---------- tuning ---------- */
const CFG={run:134,acc:560,turn:1000,fric:480,max:320,air:640,g:640,jump:216,coyote:.1,buffer:.2,dash:300,dashT:.15,dashCd:.45,hp:3,
 slow:.14,heroSlow:.26,spinT:.28,catchT:2.4,digit0:24,digitN:7.5,tol:11,aimT:1.7,luckCd:1,undoCd:6,breakT:9,meterHit:.06,superBits:40,bossHp:150};
let W=360,sol=[],near=[],ens=[],bl=[],fxs=[],bits=[],items=[],checks=[],springs=[],P,F,B,cam=0,cmy=0,mx=0,mode='play',clock=0,time=0,stop=0,shake=0,brk=0,meter=0,weapon=null,wcd=0,undoCd=0,hist=[],histT=0,ghosts=[],chk=40,sup=null,cut=null,lastSup=-1,lock=false,dawn=0,falls=0,combo=0,comboT=0,slowmo=0,tide=0,hintT=0,bitRun=0,bitT=0,paused=false,sq=0,sqv=0,tail=[],lvl=0,clear=[],A0=0,A1=0,FOES=[],loaded=-1,portT=0;
const key={l:0,r:0,d:0,u:0},M=LV.marks,tips={};
const POW=['mul','neg','swap','sin','zero'],WP=['div','sum','pi','vec'],CH={mul:'×',neg:'−',swap:'⇄',sin:'∿',zero:'0·',div:'÷',sum:'Σ',pi:'π',vec:'→'},S=AU.S;
const SUP=[{g:'T',n:'Transpose',s:'Rows become columns',d:1.9},{g:'I',n:'Integral',s:'Everything under the line fills up',d:13},{g:'F',n:'Absolute Zero',s:'The world stops counting',d:9},{g:'G',n:'Exponent',s:'2, 4, 8, 16, cat',d:11},{g:'H',n:'Divide by Zero',s:'The world has no answer',d:7}];

/* ---------- physics on slopes ---------- */
Object.assign(SOFT,{plank:1,seg:1,cloud:1,mover:1,crumb:1,bit:1});
const cc=x=>clamp(Math.floor(x),0,LW-1);
function blk(o,x,y){if(x<0||x+o.w>LW)return true;if(ce&&(y<ce[cc(x+.5)]-7||y<ce[cc(x+o.w-.5)]-7))return true;const ft=y+o.h;if(gh[cc(x+.5)]<ft-7||gh[cc(x+o.w-.5)]<ft-7)return true;for(const s of near)if(!SOFT[s.k]&&!s.off&&x+o.w>s.x&&x<s.x+s.w&&ft>s.y+7.01&&y<s.y+s.h)return true;return false}
const wave=x=>sup.y+Math.sin(x*.055+clock*3.2)*3;
function flo(o,ft){const m=gh[cc(o.x+o.w/2)];let f=m;o.gs=null;if(o==P&&P.hyp>0&&m>=PIT&&P.hy>=ft-7)f=P.hy;for(const x of[o.x+.5,o.x+o.w-.5]){const g=gh[cc(x)];if(g>=ft-7&&Math.abs(g-m)>10&&g<f)f=g}
 for(const s of near)if(!s.off&&o.x+o.w>s.x+1&&o.x<s.x+s.w-1&&s.y>=ft-7.1&&s.y<f){f=s.y;o.gs=s}
 if(o==P&&sup&&sup.k==1){const w=wave(o.x+4);if(w>=ft-9&&w<f){f=w;o.gs=null;o.wet=1}}return f}
function moveX(o,d){const n=Math.ceil(Math.abs(d)/2)||1,q=d/n;for(let i=0;i<n;i++){if(blk(o,o.x+q,o.y))return true;o.x+=q;if(o.on){const ft=o.y+o.h,f=flo(o,ft);if(f-ft<2.6+Math.abs(q)*1.3)o.y=f-o.h}}return false}
function moveY(o,d){if(d>=0){const n=Math.ceil(d/6)||1,q=d/n;for(let i=0;i<n;i++){const ft=o.y+o.h,f=flo(o,ft);if(ft+q>=f){o.y=f-o.h;return true}o.y+=q}return false}
 const ny=o.y+d;if(ce){const c=ce[cc(o.x+o.w/2)];if(ny<c&&!(o.y<c-12)){o.y=c;return true}}for(const s of near)if(!SOFT[s.k]&&!s.off&&o.x+o.w>s.x&&o.x<s.x+s.w&&ny<s.y+s.h&&o.y>=s.y+s.h-7){if(o==P){const l=o.x+o.w-s.x,r=s.x+s.w-o.x;if(l<5&&!blk(o,o.x-l,o.y)){o.x-=l;continue}if(r<5&&!blk(o,o.x+r,o.y)){o.x+=r;continue}}o.y=s.y+s.h;return true}o.y=ny;return false}
const slopeAt=x=>{const a=gh[cc(x-3)],b=gh[cc(x+3)];return a>=PIT||b>=PIT||Math.abs(a-b)>14?0:(b-a)/6};
function unstick(o){for(let k=0;k<200&&(blk(o,o.x,o.y)||gh[cc(o.x+o.w/2)]<o.y+o.h-8);k++)o.y-=1}
const ov=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,mid=o=>o.r?[o.x,o.y]:[o.x+o.w/2,o.y+o.h/2];

/* ---------- small effects ---------- */
function burst(x,y,n,col,nm){for(let i=0;i<n;i++){const a=rnd(6.283),v=rnd(110,25);fxs.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-26,t:rnd(.65,.25),col,n:nm?Math.random()*10|0:-1,g:nm?0:260})}}
function puff(x,y,c){fxs.push({x,y,vx:rnd(16,-16),vy:-rnd(22,4),t:rnd(.4,.2),col:c||TH.puff,n:-1,g:-10})}
const jolt=(s,h=0)=>{if(!calm&&SET.sh)shake=Math.max(shake,s);stop=Math.max(stop,h)},calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function shoot(o){bl.push({own:0,d:1,t:3,r:3,g:0,a:0,...o})}
function hint(t,s=2.6){$('hint').textContent=t;$('hint').className='on';hintT=s}
function title(a,b,s=2){$('t1').textContent=a;$('t2').textContent=b;$('title').className='on';clearTimeout(title.h);title.h=setTimeout(()=>$('title').className='',s*1000)}

/* ---------- start and checkpoints ---------- */
function loadLevel(n){lvl=n;loaded=n;buildLevel(n);A0=M.a0||1e7;A1=M.a1||1e7+380;const EX=Math.min(A0,LW-150);B=null;FOES=[...LV.ents];const l=PT().fill||['none'];placeRare();
 for(let x=420;x<EX-200;x+=95){const y=gh[x|0],k=l[(x/95|0)%l.length];if(k!='none'&&y<PIT&&[-40,-20,20,40].every(d=>Math.abs(gh[x+d]-y)<16)&&!FOES.some(e=>Math.abs(e.x-x)<(n<NL?Math.max(150,250-dOf(n)*13):n==IE?170:300))&&!LV.checks.some(c=>Math.abs(c.x-x)<60)&&!LV.haz.some(h=>Math.abs(h.x-x)<60)&&!LV.amb.some(a=>x>a.x0-60&&x<a.x1+60)&&!LV.items.some(i=>i.k=='gift'&&Math.abs(i.x-x)<120)&&x>620*(lvl==0)&&!LV.ports.some(p=>Math.abs(p.a.x-x)<70||Math.abs(p.b.x-x)<70))FOES.push({k,x,up:UPK[k]||0,n:k=='slime'?(n<2?1:2+(x/95|0)%2):4})}}
function playLevel(n,x=40,keep){lvl=n;LS=null;CT=null;$('les').className='';$('say').className='';P=null;chk=x;hitsL=0;timeL=0;tried=0;deaths=0;RSTG=null;if(loaded!=n){loadLevel(n);placeLife();placeMeet()}else crit=[];start(x);grantMissed();AU.track(PT().tr||LEVELS[n].tr);if(x<=40)title(LEVELS[n].inf?INF.day?'Level of the day':'Floor '+INF.floor:LEVELS[n].parts?PT().n:LEVELS[n].n,LEVELS[n].parts?(part?`${LEVELS[n].n}, place ${part+1} of 3`:`Level ${n+1}. ${LEVELS[n].n}: ${LEVELS[n].s}`):LEVELS[n].s,2.6);save()}
function start(x=40){
 near=[];pfx.length=0;trl.length=0;AL=null;HP_=null;for(const k in pcd)pcd[k]=0;sol=LV.sol.map(s=>({...s,x0:s.x,y0:s.y,t:s.t||0}));if(B&&B.saved)restoreArena();
 ens=[];for(const e of FOES)if(e.x>x+90){const o=mkFoe(e.k,e.x,e);o.y=gyAt(e.x+5)-o.h-(e.up||0);if(e.k=='stack'){o.h=36;o.y=gyAt(e.x)-36}if(e.k=='slime'){sizeSlime(o);o.y=gyAt(e.x+o.w/2)-o.h-2}if(e.k=='bat')o.y=Math.max(ce?ce[e.x|0]+4:0,gyAt(e.x)-150);const dq=dOf(lvl);if(o.k!='stack')o.hp*=1+dq*.04;if(Math.random()<.045&&!['slime','bat','fish','comp'].includes(o.k)){o.gold=1;o.hp*=2.5}ens.push(o)}
 bits=LV.bits.map((b,i)=>({x:b.x,y:b.rel?gyAt(b.x)+b.rel:b.y,got:b.x<x-30,i}));items=LV.items.filter(i=>i.x>x-20||i.k=='prime'||i.k=='relic'||i.k=='gift').filter(i=>!(i.k=='relic'&&SV.sup.includes(i.n))&&!(i.k=='gift'&&SV.un[i.g])).map(i=>({...i}));checks=LV.checks.map(c=>({x:c.x,y:gyAt(c.x),on:c.x<=x+5}));springs=LV.springs.map(s=>({...s,y:gyAt(s.x),t:0}));
 CFG.hp=maxHp();for(const a of LV.amb)a.st=a.x1<x+60?2:0;slices.length=0;CT=null;cutCd=0;back=0;flipB=1;const keep=P?P.bits:SV.bank;P={x:x-4,y:gyAt(x)-14,w:8,h:14,vx:0,vy:0,dir:1,on:1,co:0,bf:0,dT:0,dC:0,air:1,ws:0,wc:0,wr:0,lk:0,aT:0,aC:0,cb:0,cbT:0,inv:0,hp:CFG.hp,an:0,roll:0,dive:0,bits:keep,K:1,idle:0,safe:x,sy:gyAt(x),hits:new Set,blink:0,held:0};
 F={st:'idle',cd:0,t:0,ab:null,n:0,last:null,d:[],got:[]};bl=[];fxs=[];ghosts=[];hist=[];brk=0;weapon=null;meter=0;undoCd=0;sup=null;cut=null;FX=null;fxCd=0;lock=false;stop=shake=slowmo=tide=0;dawn=0;combo=0;mode='play';tail=Array.from({length:8},(_,i)=>[P.x-i*2,P.y+8]);
 const mb=midOf(lvl,part),bk=mb?mb[0]:LEVELS[lvl].boss||'loop',K=BK[bk],bm_=mb?mb[1]:LEVELS[lvl].inf?.6+INF.floor*.07:1;Object.assign(LAW,{flip:0,mir:0,ice:0,t:1});portT=0;B={st:mb&&x>A1?'gone':'sky',mid:!!mb,kind:bk,x:A0+190,y:0,r:K.r,hp:K.hp*bm_*(K.an?bm_>=1.3?2.1:bm_>=1?1.55:1:1),max:K.hp*bm_*(K.an?bm_>=1.3?2.1:bm_>=1?1.55:1:1),m:bm_,an:K.an||null,bm:[],tr:[],th:[],dir:-1,ph:1,t:0,vx:0,vy:0,a:0,n:0,hurt:0,open:0,gone:[],r2:0};cam=Math.max(0,P.x-W*.4);cmy=P.y-104;AU.quiet(0);$('card').hidden=true;
}
/* ---------- fortune ---------- */
const LINE=94,COL=6;
const newDigit=(c,first)=>({n:1+(Math.random()*9|0),c,y:first?rnd(56,-14):-18});
function fortune(){
 if(mode!='play'||cut||paused||CT||FX||sup&&sup.k==0||!has('luck')&&brk<=0)return;
 if(brk>0){if(wcd<=0){const o=WP.filter(w=>w!=weapon);weapon=o[Math.random()*3|0];wcd=1;S.spin();S.swap();burst(P.x+4,P.y-4,10,'#DDA24A',1)}return}
 if(F.st=='idle'){if(F.cd>0)return;F.st='spin';F.t=CFG.spinT;const o=powers().filter(a=>a!=F.last);F.ab=o[Math.random()*o.length|0];F.got=[]}
 else if(F.st=='catch'){const g=F.d.filter(d=>Math.abs(d.y+7-LINE)<CFG.tol);take(g.length?g:[null])}
 else if(F.st=='held')use();
}
function take(l){if(l[0]){for(const d of l)if(!F.got.includes(d))F.got.push(d);F.win=.13}else done()}
function done(){const g=F.got;F.n=g.reduce((a,d)=>a+d.n,0)||1;if(has('memo')){const m=F.n;if(F.mem)F.n+=F.mem>>1;F.mem=m}F.st='held';F.t=CFG.aimT;F.d=[];if(g.length){S.grab(F.n,g.length>1);if(g.length>1){title(g.map(d=>d.n).join(' + ')+' = '+F.n,'Sum!',1.1);jolt(3)}}else S.miss()}
function foesNear(max,face,all){const px=P.x+4,py=P.y+7,l=[];for(const e of B.on?[...ens,B]:ens){if(e.dead||e.hid)continue;const[x,y]=mid(e);if(Math.abs(x-cam-W/2)>W/2+8)continue;let d=Math.hypot(x-px,y-py)-(e.r||0);if(face&&(x-px)*P.dir<0)d+=60;if(d<max)l.push([d,e])}l.sort((a,b)=>a[0]-b[0]);return all?l.map(q=>q[1]):l[0]?.[1]}
function target(){const a=F.ab;
 if(a=='mul'){let s=null,q=120;for(const o of near)if(o.src){const d=Math.abs(o.x+12-P.x);if(d<q&&(o.x+34-P.x)*P.dir>-12){q=d;s=o}}const e=foesNear(230,1);return s&&!(e&&foesNear(q<80?30:60,1))?{k:'slab',o:s}:e?{k:'foe',o:e}:{k:'self'}}
 if(a=='neg'){if(bl.some(b=>!b.own&&Math.hypot(b.x-P.x,b.y-P.y)<120))return{k:'shots'};const e=foesNear(120,1);return e?{k:'foe',o:e}:{k:'self'}}
 if(a=='swap'){const e=foesNear(90+F.n*12,1);return e?{k:'foe',o:e}:{k:'self'}}
 if(a=='zero'){const e=foesNear(110+F.n*6,0);return e?{k:'foe',o:e}:{k:'self'}}return{k:'self'}}
function use(){
 const n=F.n,g=target(),x=P.x+4,y=P.y+7,O='#DDA24A',e=g.o;
 if(F.ab=='mul'){S.mul(n);
  if(g.k=='slab'){for(let i=1;i<=n;i++){const b={k:'plank2',x:e.x+24*i*P.dir,y:e.y,w:24,h:7,math:Math.min(9,n),born:-i*.035,t:0};if(gh[cc(b.x+12)]<b.y-2)break;sol.push(b);near.push(b);burst(b.x+12,b.y,3,O,1)}e.src=0}
  else for(let i=0;i<Math.min(16,n);i++){const a=(e?Math.atan2(mid(e)[1]-y,mid(e)[0]-x):P.dir>0?0:Math.PI)+(i-(Math.min(16,n)-1)/2)*.15;shoot({x,y,vx:Math.cos(a)*230,vy:Math.sin(a)*230,own:1,d:1.4,k:'cat',t:1.3,seek:e})}}
 if(F.ab=='neg'){S.neg();
  if(g.k=='shots'){for(const b of bl)if(!b.own&&Math.hypot(b.x-x,b.y-y)<140)flipShot(b,2+n*.6)}
  else if(e){for(const q of foesNear(60+n*7,0,1).slice(0,n))if(q.r){q.open=Math.max(q.open,.8);harm(q,3+n)}else{q.fling=2;q.fd=n;q.vy=-250;q.vx=0;q.warn=0}}
  else{P.vy=-(250+n*11);P.on=0;P.held=1;P.air=1;P.float=.5+n*.05;burst(x,y+8,10,O,1)}}
 if(F.ab=='swap'){S.swap();
  if(e){const[ex,ey]=mid(e);P.x=ex-4;P.y=ey-7;P.on=0;if(e.r){e.x=clamp(x,A0+40,A1-40);e.open=Math.max(e.open,1);P.y=Math.min(P.y,B.G-16)}else{e.x=x-e.w/2;e.y=y+7-e.h;e.vy=0;unstick(e)}unstick(P);burst(x,y,14,O,1);harm(e,2+n)}
  else{let d=24+n*8;for(;d>6;d-=3)if(!blk(P,P.x+P.dir*d,P.y))break;if(d>6){for(let i=0;i<6;i++)ghosts.push({x:P.x+P.dir*d*i/6,y:P.y,t:.12+i*.03});P.x+=P.dir*d}}
  P.vy=Math.min(P.vy,-90);P.air=1}
 if(F.ab=='sin'){S.sin();for(const s of[-1,1])shoot({x:x+s*6,y:P.y+14,vx:s*190,vy:0,own:1,k:'wave',d:1+n*.5,t:.5+n*.06,pierce:new Map,amp:6+n*.7});P.vx=P.dir*Math.max(Math.abs(P.vx),190+n*7);if(P.on)P.roll=1;jolt(3)}
 if(F.ab=='zero'){S.zero();const r=110+n*6;for(const q of foesNear(r,0,1))if(q.r)q.open=Math.max(q.open,.7+n*.1);else{q.ice=1.4+n*.25;q.warn=0}for(const b of bl)if(!b.own&&Math.hypot(b.x-x,b.y-y)<r){b.t=0;burst(b.x,b.y,3,'#C9DCE2',1)}rings.push({x,y,r:8,m:r,t:.4})}
 burst(P.x+4,P.y+7,10,O,1);jolt(3,.05);F.last=F.ab;F.st='idle';F.cd=has('nocd')?0:CFG.luckCd;P.inv=Math.max(P.inv,.35);
}
const rings=[];
function flipShot(b,d){b.own=1;b.d=d;b.t=Math.max(b.t,1.6);b.home=null;if(b.k=='cres'){b.k='zero'}const e=foesNear(260,0);const a=e?Math.atan2(mid(e)[1]-b.y,mid(e)[0]-b.x):Math.atan2(-b.vy,-b.vx),v=Math.max(230,Math.hypot(b.vx,b.vy)*1.5);b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.g=0}
function undo(){if(!has('undo')||mode!='play'||cut||undoCd>0||hist.length<3)return;const h=hist[0];hist.forEach((q,i)=>ghosts.push({x:q.x,y:q.y,t:.1+i*.022}));P.x=h.x;P.y=h.y;P.hp=Math.max(P.hp,h.hp);P.vx=P.vy=0;P.roll=P.dive=0;P.inv=.9;P.on=0;unstick(P);hist=[];undoCd=has('tape')?3:CFG.undoCd;S.undo();jolt(2,.06)}
function goBreak(){if(brk>0||mode!='play')return;brk=CFG.breakT;meter=1;weapon=WP[Math.random()*4|0];wcd=.3;if(F.st!='held'){F.st='idle';F.d=[]}title('Matrix Break','Change your weapon every second',1.7);S.brk();jolt(6,.14)}

/* ---------- super fortune ---------- */
const superOk=()=>supers().length&&!FX&&F.st!='spin'&&F.st!='catch'&&P.bits>=CFG.superBits&&P.hp>1&&!sup&&!cut&&mode=='play';
function superFortune(k){if(!superOk()){if(mode=='play'&&!cut&&!sup)hint(P.hp<2?'Super costs 1 heart. You need 2':'Super costs '+CFG.superBits+' bits and 1 heart',2);return}
 P.bits-=CFG.superBits;P.hp--;const sl=supers();let q=k??sl[Math.random()*sl.length|0];if(k==null&&q==lastSup&&sl.length>1)q=sl[(sl.indexOf(q)+1)%sl.length];lastSup=q;cut={k:q,t:0,len:3,hit:0};F.st='idle';F.d=[];S.rise();AU.quiet(1);$('hint').className='';$('title').className=''}
function superGo(k){cut=null;AU.quiet(0);sup={k,t:SUP[k].d,y:P.sy+6,x:P.x+4+P.dir*70,hy:P.y-34,tick:0};P.inv=1.2;jolt(6,.05);
 if(k==0){for(const e of ens)if(Math.abs(e.x-cam-W/2)<W/2+30){e.fling=9;e.vx=0;e.vy=0;e.col=1}bl=[]}if(k==1)sup.y=P.y+60;if(k==2){bl.forEach(b=>{if(!b.own)b.t=0});rings.push({x:P.x,y:P.y,r:10,m:300,t:.7})}}
function superStep(dt){const k=sup.k;sup.t-=dt;sup.tick-=dt;const tk=sup.tick<=0;if(tk)sup.tick=.4;
 if(k==0){for(const e of ens)if(e.col){e.fling=9;e.vx+=900*dt;e.vy=0;e.x+=e.vx*dt;if(e.x>cam+W+40){e.dead=1;loot(e)}}if(tk&&B.on)harm(B,6)}
 if(k==1){sup.y+=clamp(P.sy+5-sup.y,-90*dt,90*dt);if(tk)for(const e of ens){const s=wave(e.x);if(e.y+e.h>s+3&&Math.abs(e.x-cam)<W*1.5){e.fling=.5;e.vy=-120;harm(e,1.5)}}if(tk&&B.on&&B.y+B.r>sup.y)harm(B,3)}
 if(k==2){for(const e of ens)e.ice=Math.max(e.ice,.2);if(B.on)B.open=Math.max(B.open,.15);for(const b of bl)if(!b.own)b.t-=dt*3;if(Math.random()<.5)fxs.push({x:cam+rnd(W),y:cmy-4,vx:-14,vy:rnd(44,22),t:4,col:'#F0F2EE',n:-1,g:0})}
 if(k==3&&tk)for(const e of foesNear(38,0,1)){harm(e,5);if(!e.r&&!e.dead){e.fling=1;e.vy=-170;e.vx=sgn(e.x-P.x)*130}}
 if(k==4){const r=150;for(const e of ens){const dx=sup.x-e.x-5,dy=sup.hy-e.y-5,d=Math.hypot(dx,dy);if(d<r){e.fling=.4;e.vy=dy/d*190;e.vx=dx/d*190+dy/d*70;e.y+=e.vy*dt;if(d<15){e.dead=1;loot(e);burst(sup.x,sup.hy,14,'#DDA24A',1);S.kill();jolt(3)}}}for(const b of bl)if(!b.own){const dx=sup.x-b.x,dy=sup.hy-b.y,d=Math.hypot(dx,dy)||1;b.vx+=dx/d*900*dt;b.vy+=dy/d*900*dt;if(d<14)b.t=0}for(const b of bits)if(!b.got&&Math.hypot(b.x-sup.x,b.y-sup.hy)<r)b.pull=1;if(tk&&B.on){harm(B,4);B.x=lerp(B.x,sup.x,.1)}fxs.push({x:sup.x+Math.cos(clock*9)*rnd(90,50),y:sup.hy+Math.sin(clock*9)*60,vx:-Math.cos(clock*9)*110,vy:-Math.sin(clock*9)*80,t:.5,col:'#C9C8BC',n:Math.random()*10|0,g:0})}
 if(sup.t<=0){if(k==0)ens.forEach(e=>{if(e.col){e.dead=1;loot(e)}});sup=null;rings.push({x:P.x,y:P.y,r:6,m:120,t:.4});S.unmat()}}

/* ---------- combat ---------- */
function loot(e){if(e.lt)return;e.lt=1;const[x,y]=mid(e);if(e.gold){title('Perfect number 28','A golden enemy. Very rare',1.8);S.sup(2)}for(let i=0;i<(e.gold?28:(e.k=='mini'?1:4)*(SV.up.gold?2:1));i++)P.bits<999&&bits.push({x:x+rnd(12,-12),y:y+rnd(8,-8),got:0,i:Math.random()*8|0,pull:1,dl:.25+i*.06})}
function harm(e,d,dx=0){
 if(e.dead||e.hid||(e.r&&!e.on))return;if(PLAIN&&guarded(e)){clank(e);return}if(e.r&&e.an){if(PLAIN&&rivalHit(e)==2)d*=1.5;if(e.guard){d*=.12;if(PLAIN)clank(e)}}d=perk(e,d);if(e.ice>0)d*=2.5;if(e.r&&e.open>0)d*=1.6;const[x,y]=mid(e);e.hurt=.1;combo++;comboT=2;
 fxs.push({x:x-2,y:y-(e.r||8)-6,vx:dx*14,vy:-34,t:.65,col:'#DDA24A',n:clamp(Math.round(d),1,9),g:0});burst(x-dx*4,y,6,e.ice>0?'#C9DCE2':'#F0E8D6');jolt(2.4,e.r?.035:.055);S.hit();
 if(brk<=0){meter+=CFG.meterHit*(1+Math.min(1,combo*.06));if(meter>=1)goBreak()}
 if(e.k=='stack'){let k=Math.ceil(d/1.3);while(k-->0){if(e.n>0){e.n--;e.y+=7;burst(x,e.y,5,'#A8A08B')}else{e.dead=1;break}}}else{e.hp-=d;if(!e.r)e.vx+=dx*80;if(e.hp<=0)e.dead=1}
 if(e.r){if(e.hp<=0)bossDie();else if(e.kind=='moon'&&e.hp<e.max*(e.ph==1?.66:.33)&&e.ph<3&&!e.up)e.up=1;return}
 if(e.dead){perkKill(e,x,y);if(e.k!='mini'&&e.k!='tent')fxDrop(x,y,e.gold);SV.kn=SV.kn||{};const nk=e.k=='mini'?'crow':e.k;if(!SV.kn[nk]&&NB[nk]){SV.kn[nk]=1;hint('Notebook: '+NB[nk][0]+' = '+NB[nk][1],2.4)}if(e.k=='tent')B.cut++;S.kill();burst(x,y,16,'#B8483A',1);jolt(3,.075);loot(e);P.air=1;if(e.k=='crow'&&!(sup&&sup.k!=3))for(const s of[-1,1])ens.push(mkFoe('mini',x+s*6,{y:y-4,vx:s*120,vy:-70,st:1,c:.9,t:0}));if(e.k=='slime'&&e.n>1)for(const s of[-1,1]){const q=mkFoe('slime',x+s*e.w*.25,{n:e.n-1,boss:e.boss});sizeSlime(q);q.x=clamp(x+s*e.w*.28-q.w/2,3,LW-q.w-3);q.y=e.y+e.h-q.h-3;q.vx=s*110;q.vy=-150;q.c=rnd(.9,.4);q.t=0;q.st=0;ens.push(q)}if(P.hp<CFG.hp&&Math.random()<.05)items.push({k:'heart',x:x-3,y:Math.min(y,gyAt(x)-12)})}
}
function ouch(sx){if(P.inv>0||P.dT>0||P.hyp>0||mode!='play'||(sup&&(sup.k==3||sup.k==0)))return false;if(P.psi>0){P.psi=0;P.inv=1;S.swap();rings.push({x:P.x+4-P.dir*36,y:P.y+7,r:4,m:40,t:.35});burst(P.x+4-P.dir*36,P.y+7,16,'#B4E8FF',1);title('That one was not real','',1);return false}if(has('mirror')&&CAUSE=='shot'&&Math.random()<.34||has('tunnel')&&Math.random()<.2){P.inv=.7;S.parry();burst(P.x+4,P.y+7,10,'#B4E8FF',1);return false}if(has('mutex')&&!(P.mt>0)){P.mt=12;P.inv=1;S.parry();rings.push({x:P.x+4,y:P.y+7,r:6,m:34,t:.35});jolt(3,.05);return false}hitsL++;P.hp--;P.why=CAUSE;P.inv=has('salt')?1.8:1;P.vx=(P.x+4<sx?-1:1)*150;P.vy=-130;P.on=0;P.roll=P.dive=0;P.lk=.18;jolt(6,.1);S.hurt();burst(P.x+4,P.y+7,12,'#171D1F',1);combo=0;if(P.hp<=0)die();else if(HZ[CAUSE]){back=.16;P.lk=.4;P.inv=9}return true}
let tried=0,deaths=0,flipB=1;
function die(){if(SV.up.try&&!tried){tried=1;P.hp=2;P.inv=2.5;P.y=Math.min(P.y,P.sy-20);P.vy=-200;title('catch (e)','Not this time',1.4);S.check();return}deaths++;SV.bank=P.bits=Math.floor(P.bits*.9);save();mode='dead';CT=null;{const w=WHY[P.why]||WHY.boss;$('hint').className='';title(w[0],w[1],2.6)}clockD=0;falls++;burst(P.x+4,P.y+7,40,'#E8E2D2',1);S.die();AU.quiet(1)}let clockD=0;
function attack(){
 if(mode!='play'||cut||CT||P.aC>0||P.dT>0)return;const w=brk>0?weapon:null,big=sup&&sup.k==3;
 if(!P.on&&key.d&&!w){if(!P.dive){P.dive=1;P.vy=400;P.vx*=.25;S.dash();P.hits=new Set}return}
 P.roll=0;P.cb=P.cbT>0?(P.cb+1)%3:0;P.cbT=.5;P.aT=.17;P.hits=new Set;P.w0=w;P.aC={div:.22,sum:.46,pi:.32,vec:.15}[w]||(P.cb==2?.44:.2);
 const x=P.x+4+P.dir*8,y=P.y+7;S.swipe(P.cb);if(P.cb==2&&has('echo')&&!w)for(let i=0;i<(has('frac')?2:1);i++)shoot({x:P.x+4-P.dir*10,y:P.y+4-i*9,vx:P.dir*210,vy:-i*40,own:1,k:'cat',d:1.5,t:.8,seek:foesNear(150,1)});if(P.on&&!w)P.vx+=P.dir*(P.cb==2?90:34);else if(!w)P.vy=Math.min(P.vy,-28);
 if(w=='pi')shoot({x,y,own:1,k:'pi',d:2,t:1.7,a:P.dir>0?0:Math.PI,s:P.dir,pierce:new Map});
 if(w=='vec'){shoot({x,y,vx:P.dir*380,vy:0,own:1,k:'vec',d:1.6,t:.8,pierce:new Map});S.shot()}
 if(w=='sum'){jolt(5,.03);S.boom();for(const s of[-1,1])shoot({x:P.x+4+s*8,y:P.y+14,vx:s*170,vy:0,own:1,k:'sum',d:3,t:.6,pierce:new Map})}
}

/* ---------- hero ---------- */
let back=0;
function heroStep(dt){
 if(back>0){back-=dt;if(back<=0&&mode=='play'){burst(P.x+4,P.y+7,8,'#22282B',1);P.hp++;hitsL--;const w=P.why;fell();P.why=w}else{P.vx*=.9;P.vy=0;return}}
 const p=P,live=mode=='play';p.stun=(p.stun||0)-dt;let want=live&&p.lk<=0&&p.stun<=0?key.r-key.l:0,zi=LAW.ice,zl=0;for(const z of LV.zones)if(p.x+4>z.x&&p.x+4<z.x+z.w&&p.y+7>z.y0&&p.y+7<z.y1){if(z.k=='ice')zi=1;if(z.k=='low')zl=1;if(z.k=='belt'&&p.on&&!p.gs&&p.dT<=0){const d=z.v*dt;if(!blk(p,p.x+d,p.y))p.x+=d}if(z.k=='wind'||z.k=='lift'){p.vy=Math.max(p.vy-1500*dt,-190);p.on=0;p.co=0;p.air=1;p.dive=p.roll=0}}const down=live&&key.d,big=sup&&sup.k==3;
 for(const k of['inv','dC','aC','aT','co','bf','wc','lk','wr','cbT','float'])p[k]=(p[k]||0)-dt;p.K=lerp(p.K,big?3.6:1,1-Math.exp(-7*dt));
 if(want&&p.aT<=0)p.dir=want;const sl=p.on&&!p.gs&&!p.wet?slopeAt(p.x+4):0,cap=CFG.run*(big?1.25:1)*(p.hyp>0?2.25:has('opt')?1.1:1),v0=p.vx,wasOn=p.on;p.wet=0;
 if(p.dT>0){p.dT-=dt;p.vx=p.dir*CFG.dash;p.vy=0;ghosts.push({x:p.x,y:p.y,t:.16});if(p.dT<=0)p.vx=p.dir*(p.on?230:190)}
 else{
  if(p.on){
   if(!p.roll&&down&&Math.abs(p.vx)>48){p.roll=1;S.roll();p.hits=new Set}
   if(p.roll){p.vx+=sl*560*dt;if(want&&want!=sgn(p.vx))p.vx+=want*420*dt;else p.vx-=sgn(p.vx)*Math.min(Math.abs(p.vx),(down?26:70)*dt);if(Math.abs(p.vx)<30||(!down&&Math.abs(p.vx)<110))p.roll=0}
   else if(want){if(p.vx*want<-20){p.vx+=want*CFG.turn*(zi?.28:1)*dt;if(Math.abs(p.vx)>70&&Math.random()<.5){puff(p.x+4+p.vx*.03,p.y+14);if(!p.sk){S.skid();p.sk=1}}}else{p.sk=0;if(Math.abs(p.vx)<cap)p.vx+=want*CFG.acc*(zi?.5:1)*(p.hyp>0?3:1)*dt;else p.vx-=sgn(p.vx)*34*dt;p.vx+=sl*(sl*want>0?330:120)*dt}}
   else p.vx-=sgn(p.vx)*Math.min(Math.abs(p.vx),CFG.fric*(zi?.05:1)*dt);
  }else if(!p.dive){if(want){if(p.vx*want<cap)p.vx+=want*CFG.air*dt}else p.vx*=1-1.3*dt}
  p.vx=clamp(p.vx,-CFG.max,CFG.max);
  p.sw_=(p.sw_||0)-dt;let g=CFG.g*(tide>0||zl?.36:TH.swim?.44:TH.low?.62:1)*(p.float>0?.5:1);if(Math.abs(p.vy)<46&&p.held)g*=.62;if(p.wr>0)g*=.45;if(!p.on||p.vy<0)p.vy=Math.min(p.vy+g*dt,p.dive?430:tide>0||zl?130:TH.swim?key.jump&&has('glide')?60:112:key.jump&&has('glide')?72:330);
 }
 /* walls: grip, slide, run up */
 p.ws=0;if(!p.on&&want&&!p.dive&&p.dT<=0&&blk(p,p.x+want*1.6,p.y)&&blk(p,p.x+want*1.6,p.y-4)){p.ws=want;p.wc=.22;p.wcs=want;p.air=1;p.roll=0;if(p.vy>0){p.gr=(p.gr??.3)-dt;p.vy=p.gr>0?0:Math.min(p.vy,down?170:34);if(p.gr<=0&&Math.random()<.35)puff(p.x+4+want*5,p.y+4)}}else p.gr=.3;
 /* a wall counts even if the thumb already moved away from it */
 if(!p.on&&!p.ws&&!p.dive&&p.dT<=0)for(const s of[p.wcs||p.dir,-(p.wcs||p.dir)])if(blk(p,p.x+s*3.5,p.y+2)&&blk(p,p.x+s*3.5,p.y-3)){p.wc=.2;p.wcs=s;p.air=1;break}
 /* jump */
 if(p.bf>0&&live&&p.stun<=0){
  if(p.co>0||p.on){p.vy=-(CFG.jump+Math.min(46,Math.abs(p.vx)*.13)+(big?40:0))+Math.min(0,p.vx*sl*.45);p.co=p.bf=0;p.cv=p.gs&&SFN[p.gs.k]&&Math.abs(p.gs.vx_)>30?p.gs.vx_*.94:0;p.on=0;p.held=1;sqv=5;S.jump();flipB^=1;JC++;if(TH.swim)p.vy*=.84;if(TH.low)p.vy*=.92;for(let i=0;i<5;i++)puff(p.x+4,p.y+14)}
  else if(p.wc>0){const s=p.wcs;p.vy=-246;p.vx=-s*(want==s?150:182);p.dir=-s;p.lk=.13;p.bf=p.wc=0;p.wr=0;p.held=2;p.ws=0;sqv=5.5;S.wall();for(let i=0;i<7;i++)puff(p.x+4+s*5,p.y+10);jolt(1);p.dj=1}
  else if(has('dj')&&p.dj&&!p.dive&&!(p.vy>0&&flo(p,p.y+14)-p.y-14<16)){p.dj=0;p.vy=-208;p.bf=0;p.held=1;p.roll=0;sqv=5;S.wall();rings.push({x:p.x+4,y:p.y+14,r:3,m:20,t:.25});if(want)p.vx=want*Math.max(100,Math.abs(p.vx));burst(p.x+4,p.y+14,5,'#DDA24A',1)}
  else if(TH.swim&&p.sw_<=0){p.sw_=.24;p.vy=-122;p.bf=0;p.held=2;p.roll=p.dive=0;sqv=4;S.land(.3);for(let i=0;i<4;i++)fxs.push({x:p.x+rnd(8),y:p.y+14,vx:rnd(20,-20),vy:rnd(30,5),t:.5,col:'#D8FFF4',n:-1,g:-90})}
 }
 /* move */
 const sp=p.vx/Math.sqrt(1+sl*sl),wall=moveX(p,sp*dt);if(p.cv){if(p.on||p.ws||p.dT>0||p.dive)p.cv=0;else if(moveX(p,p.cv*dt))p.cv=0}
 if(wall){const hard=Math.abs(p.vx);if(p.roll&&hard>120){p.vx*=-.45;p.vy=-110;p.on=0;p.roll=0;jolt(3);S.land(1)}else{if(want&&hard>96&&p.wr<-.3&&want==sgn(p.vx)&&p.dT<=0){p.wr=.36;p.vy=-Math.min(310,hard*1.25+70);p.on=0;p.held=1;S.run()}p.vx=0}}
 if(p.wr>0&&want&&!blk(p,p.x+want*2,p.y)){p.vx=want*120;p.wr=0}
 if(p.ws&&p.vy>-110&&p.vy<=36&&!blk(p,p.x+want*3,p.y-15)){p.vy=-165}
 if(p.on){const ft=p.y+p.h,fl=flo(p,ft);if(fl-ft>2.6&&p.vy>=0){p.on=0;p.co=CFG.coyote;p.vy=clamp(p.vx*(p.ps||0),-270,130)}}
 p.ps=sl;const ride=p.gs,vy=p.vy;
 if(p.on&&p.vy>=0){const fl=flo(p,p.y+p.h);p.y=fl-p.h;p.vy=0}
 else if(moveY(p,p.vy*dt)){if(vy>=0){p.on=1;p.co=0;p.air=1;p.wr=0;const q=clamp(vy/330,0,1);if(q>.25){sq=-.34*q;sqv=0;S.land(q);for(let i=0;i<4+q*6;i++)puff(p.x+rnd(12,-4),p.y+14)}
   const s2=!p.gs?slopeAt(p.x+4):0;if(s2*sgn(p.vx||p.dir)>.15)p.vx+=s2*vy*.45;if(down&&Math.abs(p.vx)>60){p.roll=1;p.hits=new Set}else p.roll=0;
   if(p.dive||(big&&q>.4)){p.dive=0;jolt(6,.05);S.boom();rings.push({x:p.x+4,y:p.y+12,r:6,m:big?110:56,t:.25});for(const e of foesNear(big?110:54,0,1)){harm(e,big?5:2);if(!e.dead&&!e.r){e.fling=1;e.vy=-190;e.vx=0}}}
   if(p.gs&&p.gs.k=='crumb'&&!p.gs.c)p.gs.c=.5;if(p.gs&&p.gs.k=='cloud'&&vy>60&&!down){p.gs.b=.25;sqv=8;S.spring();p.bn=-(290+(p.bf>0?50:0))}}
  p.vy=0;if(p.bn){p.vy=p.bn;p.bn=0;p.on=0;p.co=0;p.held=0;p.air=1}}
 if(p.on||p.ws)p.dj=1;p.mt=(p.mt||0)-dt;if(p.on)p.co=CFG.coyote;if(p.gs&&p.gs.k=='crumb'&&p.on&&!p.gs.c)p.gs.c=.5;
 if(p.x<2)p.x=2;if(lock)p.x=clamp(p.x,A0+4,A1-12);
 if(p.on&&!p.gs&&!(sup&&sup.k==1)){const c=cc(p.x+4);if([-16,-8,8,16].every(d=>Math.abs(gh[cc(c+d)]-gh[c])<18)&&gh[c]<PIT&&!LV.haz.some(h=>h.k=='spk'?c>h.x-20&&c<h.x+h.w+20:Math.abs((h.x0??h.x)-c)<(h.ax||0)+(h.r||(h.w||0)/2)+22)){p.safe=p.x+4;p.sy=gh[c]}}
 if(p.y>(B.ph==3&&B.kind=='moon'&&B.on?B.G+80:gyAt(p.x)+120)||p.y>WH+20)fell();
 /* springs, arrow pads, checkpoints, bits, items */
 for(const s of springs){s.t-=dt;if(p.vy>=0&&Math.abs(s.x-p.x-4)<11&&p.y+14>s.y-11&&p.y+14<s.y+3){p.vy=-s.v;p.on=0;p.y=s.y-26;p.held=0;p.air=1;p.roll=0;p.dive=0;s.t=.3;sqv=8;S.spring();burst(s.x,s.y-10,6,'#DDA24A')}}
 for(const s of LV.pads)if(p.on&&Math.abs(s.x-p.x-4)<14&&Math.abs(gyAt(s.x)-p.y-14)<14&&p.vx*s.d<270){p.vx=s.d*300;p.dir=s.d;S.pad();for(let i=0;i<8;i++)puff(p.x+4,p.y+12);jolt(2)}
 for(const v of LV.vecs){v.t=(v.t||0)-dt;if(v.t<=0&&Math.hypot(v.x-p.x-4,v.y-p.y-7)<17){v.t=.5;p.x=v.x-4;p.y=v.y-7;p.vx=Math.cos(v.a)*v.v;p.vy=Math.sin(v.a)*v.v;p.on=0;p.lk=.22;p.float=.32;p.air=1;p.held=1;p.dive=p.roll=0;p.dT=0;p.dir=sgn(p.vx);sqv=6;S.pad();S.spring();jolt(3,.04);burst(v.x,v.y,10,'#DDA24A')}}
 portT-=dt;for(const q of LV.ports)if(portT<=0&&Math.hypot(q.a.x-p.x-4,q.a.y-p.y-7)<16){portT=.6;rings.push({x:q.a.x,y:q.a.y,r:30,m:4,t:.4});p.x=q.b.x-4;p.y=q.b.y-8;unstick(p);cam+=q.b.x-q.a.x;cmy+=q.b.y-q.a.y;p.vx=Math.max(120,Math.abs(p.vx));p.dir=1;rings.push({x:q.b.x,y:q.b.y,r:6,m:46,t:.4});tail.forEach(t=>{t[0]=p.x;t[1]=p.y+8});hist=[];S.swap();S.mat();jolt(4,.06)}
 for(const c of checks)if(!c.on&&p.x+4>c.x&&Math.abs(p.x-c.x)<60&&Math.abs(p.y-c.y)<90){c.on=1;chk=c.x;p.hp=Math.min(CFG.hp,p.hp+1);S.check();burst(c.x,c.y-24,16,'#F3D79A');save()}
 bitT-=dt;if(bitT<0)bitRun=0;for(const b of bits){if(b.got||Math.abs(b.x-p.x)>90&&!b.pull)continue;if(b.dl>0){b.dl-=dt;continue}const dx=p.x+4-b.x,dy=p.y+7-b.y,d=Math.hypot(dx,dy);if(d<(SV.up.mag?82:36)||b.pull){const v=Math.min(420,120+900/(d+4)+(b.pull?150:0));b.x+=dx/(d||1)*v*dt;b.y+=dy/(d||1)*v*dt}if(d<11){b.got=1;p.bits=Math.min(999,p.bits+1);S.bit(bitRun++);bitT=.5;fxs.push({x:b.x,y:b.y,vx:0,vy:-20,t:.2,col:'#F0E8D6',n:-1,g:0})}}
 for(const i of items)if(!i.got&&ov(p,{x:i.x-3,y:i.y-3,w:13,h:13})){if(i.k=='heart'){if(p.hp>=CFG.hp)continue;p.hp++;S.heart()}else if(i.k=='shard')goBreak();else if(i.k=='fx')fxPick(i);else pick(i);i.got=1;burst(i.x+4,i.y+4,14,'#DDA24A',1)}
 /* hits */
 if(p.aT>0&&p.w0!='pi'&&p.w0!='vec'){const w0=p.w0,k=big?3:1,w=(w0=='div'?36:w0=='sum'?30:p.cb==2?26:21)*k,h=(w0?30:p.cb==2?26:20)*k,b={x:p.dir>0?p.x+2:p.x+6-w,y:p.y+7-h*(big?.75:.5),w,h},d=(w0=='div'?2.5:w0=='sum'?3.5:p.cb==2?2:1)*(big?3:1)*(1+(SV.up.claw||0)*.3);
  PLAIN=!w0&&!big;for(const e of ens)if(!e.dead&&!p.hits.has(e)&&ov(b,e)){p.hits.add(e);harm(e,d,p.dir);if(p.cb==2&&!e.dead&&e.k!='stack'){if(!guarded(e)){e.fling=1;e.vy=-130;e.vx=p.dir*120}}}PLAIN=0;
  if(B.on&&!p.hits.has(B)&&ov(b,{x:B.x-B.r,y:B.y-B.r,w:B.r*2,h:B.r*2})){p.hits.add(B);harm(B,d,p.dir)}
  for(const q of bl)if(!q.own&&q.k!='shock'&&q.x>b.x-3&&q.x<b.x+b.w+3&&q.y>b.y-3&&q.y<b.y+b.h+3){flipShot(q,3);S.parry();jolt(2,.06);burst(q.x,q.y,8,'#F0E8D6');p.inv=Math.max(p.inv,.25)}}
 /* tail */
 const bx=p.x+4-p.dir*4,by=p.y+p.h-6;tail[0]=[bx,by];for(let i=1;i<tail.length;i++){const q=tail[i-1],n=tail[i],k=1-Math.exp(-(26-i*2)*dt),tx=q[0]-p.dir*(p.on&&Math.abs(p.vx)<20?1.5:2.2),ty=q[1]+(p.on?Math.abs(p.vx)<20?-1.7+Math.sin(clock*2.4+i*.6)*.8:-.3+Math.sin(clock*13+i*.9)*.9:clamp(-p.vy*.012,-1.9,1.9));n[0]+=(tx-n[0])*k;n[1]+=(ty-n[1])*k;const dx=n[0]-q[0],dy=n[1]-q[1],d=Math.hypot(dx,dy);if(d>2.6){n[0]=q[0]+dx/d*2.6;n[1]=q[1]+dy/d*2.6}}
 p.an+=Math.abs(p.vx)*dt*(p.roll?.14:.115);const s0=p.st0||0;if(p.on&&!p.roll&&Math.abs(p.vx)>20&&(p.an/Math.PI|0)!=s0){p.st0=p.an/Math.PI|0;S.step(TH.step);if(Math.abs(p.vx)>120)puff(p.x+4-p.dir*4,p.y+14)}
 if(Math.abs(p.vx)>205&&Math.random()<.6)ghosts.push({x:p.x,y:p.y,t:.1});
 p.idle=p.on&&Math.abs(p.vx)<8?p.idle+dt:0;p.blink-=dt;if(p.blink<-.12)p.blink=rnd(4,1.4);
 histT+=dt;if(histT>.1){histT=0;hist.push({x:p.x,y:p.y,hp:p.hp});if(hist.length>20)hist.shift()}
}
const HZ={spk:1,saw:1,press:1,laser:1,leap:1,pend:1,gey:1};
function fell(){if(mode!='play')return;P.hp--;P.why='pit';hitsL++;jolt(5,.06);S.hurt();if(P.hp<=0){die();if(mode=='dead')return}let x=P.safe,y=P.sy;if(B.on&&B.ph==3&&B.kind=='moon'){const s=sol.find(s=>s.ar&&!s.off);if(s){x=s.x+s.w/2;y=s.y-20}}else if(gh[cc(x)]>=PIT)y=gyAt(x);P.x=x-4;P.y=y-36;P.vx=P.vy=0;P.on=0;P.inv=1.1;P.roll=P.dive=0;hist=[];tail.forEach(t=>{t[0]=P.x;t[1]=P.y+8})}

/* ---------- moving parts and shots ---------- */
function solidsStep(dt){
 for(const s of sol){if(s.k=='bit')s.off=s.ph!=flipB;if(SFN[s.k]&&(s.x0-cam<W+400&&s.x0-cam>-700||s.k=='mod'))kick(s,dt);if(s.k=='mover'||s.ar&&s.k=='plank'){s.t+=dt;const ox=s.x,oy=s.y;if(s.rad){const a=s.t*s.sp+s.ph;s.x=s.x0+Math.cos(a)*s.rad;s.y=s.y0+Math.sin(a)*s.rad}else{s.x=s.x0+Math.sin(s.t*s.sp+s.ph)*s.ax;s.y=s.y0+Math.sin(s.t*s.sp+s.ph)*s.ay}if(P.on&&P.gs==s){const d=s.x-ox;if(!blk(P,P.x+d,P.y))P.x+=d;P.y=s.y-P.h}}
  if(s.c>0){s.c-=dt;if(s.c<=0){s.off=1;s.bk=2.4;burst(s.x+s.w/2,s.y+4,10,'#A8A08B')}}else if(s.bk>0&&(s.bk-=dt)<=0){s.off=0;s.c=0}}
}
function shotsStep(dt){CAUSE='shot';
 const px=P.x+4,py=P.y+7;for(const b of bl){b.t-=dt;b.a+=dt*9*(b.s||1);
  if(b.k=='pi'){const q=16+(1.7-b.t)*30;b.x=px+Math.cos(b.a)*q;b.y=py+Math.sin(b.a)*q*.8}
  else if(b.k=='cres'&&!b.own){b.q+=dt/1.5;b.x=b.x0+b.s*Math.sin(b.q*Math.PI)*200;b.y=b.y0+Math.sin(b.q*Math.PI*2)*b.v;if(b.q>1)b.t=0}
  else{if(b.home&&!b.own){const h=b.home;b.vx+=clamp(h.x+6-b.x,-60,60)*5*dt;b.y+=(h.y+2-b.y)*1.2*dt;if(h.dead||(b.t<1.2&&Math.abs(b.x-h.x-6)<8))b.t=0}if(b.seek2&&!b.seek2.dead)b.vx=lerp(b.vx,sgn(mid(b.seek2)[0]-b.x)*190,5*dt);if(b.seek&&!b.seek.dead){const[x,y]=mid(b.seek),a=Math.atan2(y-b.y,x-b.x);b.vx=lerp(b.vx,Math.cos(a)*270,3.5*dt);b.vy=lerp(b.vy,Math.sin(a)*270,3.5*dt)}b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}
  if(b.k=='wave'||b.k=='sum'||b.k=='shock'||b.k=='grad'){const y=gh[cc(b.x)];if(b.k=='grad'){if(b.gv||b.y<Math.min(y,WH)-5){b.gv=(b.gv||0)+500*dt;b.y+=b.gv*dt;if(b.y>=y-4){b.y=y-4;b.gv=0}}else if(y<PIT)b.y=y-4;else b.gv=1}else if(y>=PIT||Math.abs(y-b.y)>16)b.t=0;else b.y=y}
  else if((!['pi','cres','zero','moon','petal','thr','hashb'].includes(b.k)&&gh[cc(b.x)]<b.y||ce&&b.y<ce[cc(b.x)]-30)){b.t=0;if(!b.own||b.k=='cat')burst(b.x,b.y,4,b.own?'#E8E2D2':'#A8A08B')}
  if(b.own){for(const e of B.on?[...ens,B]:ens){if(e.dead||b.t<=0)continue;const[x,y]=mid(e),near=e.r?Math.hypot(b.x-x,b.y-y)<e.r+4:Math.abs(b.x-x)<e.w/2+5&&Math.abs(b.y-(b.amp||b.k=='sum'?8:0)-y)<e.h/2+7;if(near){if(b.pierce){if((b.pierce.get(e)??9)<=b.t+.3)continue;b.pierce.set(e,b.t)}else b.t=0;harm(e,b.d,sgn(b.vx||1)*.6);if(b.k=='wave'&&!e.dead&&!e.r){e.fling=1.2;e.vy=-210;e.vx=0}}}}
  else{const r=b.r+3,hy=b.k=='shock'?b.y-5:b.y;if(Math.abs(b.x-px)<r+3&&Math.abs(hy-py)<r+6)if(ouch(b.x)&&b.k!='cres')b.t=0}}
 bl=bl.filter(b=>b.t>0&&b.y<cmy+400&&b.y>cmy-240);
}
function foesStep(dt){
 const FS=1+Math.min(.36,dOf(lvl)*.033);for(const e of ens){if(e.dead)continue;CAUSE=e.k=='mini'?'crow':e.k;foeStep(e,dt*FS,P,W);if(e.dead||e.hid)continue;e.hc=(e.hc||0)-dt;
  const box={x:e.x+1,y:e.y+1,w:e.w-2,h:e.h-1};if(!ov({x:P.x+1,y:P.y+1,w:6,h:13},box)||e.fling>0||((e.k=='crow')&&!e.st))continue;
  const spike=(e.k=='hog'&&e.st!=3||e.k=='fish'&&e.big>.4||e.k=='cact'||e.k=='jelly'&&e.big>.6)&&!(e.ice>0);
  if(P.dT>0&&has('pdash')){if(e.hc<=0){e.hc=.3;harm(e,3,P.dir);P.dC=0}}
  else if(e.k=='tent'&&(e.c>0||(e.up||0)<.5)){}
  else if((P.roll||P.dive)&&!(e.k=='hog'&&e.st==2)){if(e.hc<=0){e.hc=.3;PLAIN=!P.dive;harm(e,P.dive?3:2,sgn(P.vx));PLAIN=0;if(!e.dead)P.vx*=-.5;if(P.dive){P.vy=-230;P.dive=0;P.on=0}}}
  else if(P.vy>30&&P.y+P.h<e.y+e.h*(e.n>3&&e.k=='slime'?.4:.62)+4&&!spike){harm(e,2);P.vy=key.jump?-250:-200;P.on=0;P.held=1;P.air=1;P.y=Math.min(P.y,e.y-P.h);sqv=5;S.stomp()}
  else if(e.ice>0||(e.k=='hog'&&e.st==3)||(e.k=='goat'&&e.st==3)){}
  else if(e.k=='hog'&&e.st==2&&P.roll){P.vx*=-.7;e.vx*=-.7;e.dir*=-1;S.parry();jolt(3,.05)}
  else if(ouch(e.x+e.w/2)&&e.k=='goat'&&e.st==2)P.vy=-240}
 ens=ens.filter(e=>!e.dead);
}

/* ---------- boss: Zero, the moon ---------- */
function setGround(x0,x1,on){for(let x=x0;x<x1;x++)gh[x]=on?B.saved.gh[x-A0]:PIT;const w=x1-x0;if(on){wc.putImageData(B.saved.im,A0,0,x0-A0,0,w,WH);for(let y=0;y<WH;y++)wpx.set(B.saved.px.subarray(y*(A1-A0)+x0-A0,y*(A1-A0)+x1-A0),y*LW+x0)}else{const t=(B.G|0)-6;wc.clearRect(x0,t,w,WH);for(let y=t;y<WH;y++)wpx.fill(0,y*LW+x0,y*LW+x1)}}
function saveArena(){const im=wc.getImageData(A0,0,A1-A0,WH);B.saved={im,px:new Uint32Array(im.data.buffer),gh:gh.slice(A0,A1)}}
function restoreArena(){setGround(A0,A1,1);B.saved=null}
const boss_seq={1:['roll','cres','slam','ring'],2:['slam','erase','cres','tide','roll','ring'],3:['orbit','charge','cres','drop','charge']};
function moonStep(b,dt){const px=P.x+4,py=P.y+7;
 const cx=(A0+A1)/2,sp=[0,1,1.15,1.25][b.ph],G=b.G-b.r;
 if(b.open>0&&!['roll','slam','charge','fall'].includes(b.st)||b.open>0&&!b.go){b.open-=dt;b.vx=0;if(b.ph<3&&b.st!='tide')b.y=Math.min(G,b.y+170*dt);if(b.open>0)return}
 for(const q of b.gone){q.t-=dt;if(!q.off&&q.t<=0){q.off=1;q.t=2.8;setGround(q.x,q.x+30,0);burst(q.x+15,b.G+4,22,'#E8E2D2',1);S.erase()}else if(q.off&&q.t<=0&&!q.end){q.end=1;setGround(q.x,q.x+30,1);if(P.x+8>q.x&&P.x<q.x+30&&P.y+14>b.G)P.y=b.G-16}}b.gone=b.gone.filter(q=>!q.end);
 const next=()=>{if(b.up){b.up=0;b.ph++;b.n=0;b.st='phase';b.t=1.5;S.roar();jolt(8,.1);bl=[];b.gone.forEach(q=>q.off&&setGround(q.x,q.x+30,1));b.gone=[];title(b.ph==2?'Zero multiplies':'Zero divides the ground',b.ph==2?'0 × 2':'Stay on the stones',1.8);if(b.ph==3)goBreak();return}const s=boss_seq[b.ph];b.st=s[b.n++%s.length];b.go=0;b.k=0;b.t={roll:.6,slam:.4,cres:.7,ring:.6,erase:1,tide:1,orbit:3.4,charge:.9,drop:.8}[b.st]/sp};const daze=t=>{b.st='rest';b.open=t;b.t=.3;b.go=0};
 if(b.st=='fall'){b.y=lerp(b.G-300,G,ease(clamp(1-b.t/1.7,0,1))**2);if(b.t<=0){b.y=G;b.on=1;jolt(10,.12);S.boom();AU.quiet(0);for(const s of[-1,1])shoot({x:b.x+s*20,y:b.G,vx:s*150,k:'shock',t:2,r:4});daze(.5)}return}
 if(b.st=='rest'){if(b.t<=0)next();return}
 if(b.st=='phase'){b.x=lerp(b.x,cx,3*dt);b.y=lerp(b.y,b.G-90,3*dt);b.a+=dt*9;if(b.t<.7&&b.ph==3&&!b.fell){b.fell=1;setGround(A0+2,A1-2,0);for(let i=0;i<3;i++){sol.push({k:'plank',ar:1,x:0,y:0,x0:A0+50+i*112,y0:b.G-(i==1?30:2),w:58,h:8,ax:i==1?0:16,ay:i==1?12:6,sp:1,ph:i*2,t:0})}P.vy=Math.min(P.vy,-260);P.on=0;P.float=.6;P.inv=1.6;for(let i=0;i<12;i++)burst(A0+i*32,b.G+6,7,'#E8E2D2',1);S.boom();jolt(10,.1)}if(b.t<=0)next();return}
 if(b.st=='roll'){if(!b.go){b.a-=sgn(px-b.x)*dt*14;if(b.t<=0){b.go=1;b.vx=sgn(px-b.x)*185*sp;b.c=0;S.roll()}}else{b.y=Math.min(G,b.y+300*dt);b.x+=b.vx*dt;b.a+=b.vx*dt/b.r;if(Math.random()<.6)puff(b.x-sgn(b.vx)*14,b.G);if(b.x<A0+b.r||b.x>A1-b.r){b.x=clamp(b.x,A0+b.r,A1-b.r);b.vx*=-1.05;jolt(6);S.boom();for(let i=0;i<3;i++)shoot({x:b.x+rnd(120,-120),y:b.G-200-i*30,vy:60,g:260,k:'stone',r:4,t:3});if(++b.c>b.ph){daze(1.3)}}}}
 else if(b.st=='slam'){if(!b.go){if(b.t<=0){b.go=1;b.vy=-370;b.vx=clamp((px-b.x)/1.1,-190,190);S.jump()}}else{b.vy+=(b.vy>-40?1150:620)*dt;b.x=clamp(b.x+b.vx*dt,A0+b.r,A1-b.r);b.y+=b.vy*dt;if(b.y>G){b.y=G;jolt(8,.05);S.boom();for(const s of[-1,1])shoot({x:b.x+s*20,y:b.G,vx:s*150*sp,k:'shock',t:2,r:4});rings.push({x:b.x,y:b.G,r:10,m:70,t:.3});if(++b.k>=(b.ph==1?2:3))daze(1.5);else{b.go=0;b.t=.3}}}}
 else if(b.st=='cres'){b.y=lerp(b.y,b.ph==3?b.G-74:G-26,4*dt);if(b.t<=0){const s=sgn(px-b.x);if(!b.k){b.k=1;b.t=1.7;S.dash();for(const d of b.ph==1?[s]:[-1,1])shoot({x:b.x,y:b.y,x0:b.x,y0:b.ph==3?b.y+34:b.G-20,s:d,q:0,v:26,k:'cres',t:3,r:7});if(b.ph>1)shoot({x:b.x,y:b.y,x0:b.x,y0:b.G-52,s,q:-.12,v:-20,k:'cres',t:3,r:7})}else daze(b.ph==3?.9:.5)}}
 else if(b.st=='ring'){b.y=lerp(b.y,G-40,4*dt);b.a+=dt*4;if(b.t<=0){const n=b.ph==1?9:11,o=b.k*.3;for(let i=0;i<n;i++){const a=o+i/n*6.283;shoot({x:b.x+Math.cos(a)*20,y:b.y+Math.sin(a)*20,vx:Math.cos(a)*88*sp,vy:Math.sin(a)*88*sp,k:'zero',t:3.4})}S.shot();b.t=.5;if(++b.k>=(b.ph==1?2:3))daze(.8)}}
 else if(b.st=='erase'){b.y=lerp(b.y,G-54,4*dt);if(!b.go&&b.t<.6){b.go=1;const l=[clamp(px-15|0,A0+14,A1-46)];for(let k=0;k<40&&l.length<4;k++){const x=A0+14+rnd(A1-A0-62)|0;if(l.every(q=>Math.abs(q-x)>52))l.push(x)}for(const x of l)b.gone.push({x,t:.9});S.warn()}if(b.t<=0)daze(.7)}
 else if(b.st=='tide'){b.x=lerp(b.x,cx,3*dt);b.y=lerp(b.y,b.G-126,3*dt);if(!b.go){if(b.t<=0){b.go=1;b.t=4.4;tide=4.4;title('Low tide','Low gravity',1.3);S.zero()}}else{b.k-=dt;if(b.k<=0){b.k=.42;const x=b.w=Math.random()<.5?px+rnd(30,-30):rnd(A1-20,A0+20);bl.push({own:0,d:1,x,y:b.G-4,vx:0,vy:-8,g:-420,k:'zero',t:2.4,r:3,a:0});burst(x,b.G,3,'#B8483A')}if(b.t<=0){tide=0;b.st='slam';b.go=1;b.vy=60;b.vx=clamp((px-b.x)/.6,-120,120);b.k=9}}}
 else if(b.st=='orbit'){const k=(3.4/sp-b.t);b.x=cx+Math.sin(k*1.6)*140;b.y=b.G-92+Math.cos(k*3.2)*16;b.k-=dt;if(b.k<=0){b.k=.75;const a=Math.atan2(py-b.y,px-b.x);for(const o of[-.22,0,.22])shoot({x:b.x,y:b.y,vx:Math.cos(a+o)*120,vy:Math.sin(a+o)*120,k:'zero',t:3});S.shot()}if(b.t<=0)next()}
 else if(b.st=='charge'){if(!b.go){b.s=b.s||(px>cx?-1:1);b.x=lerp(b.x,b.s<0?A0-6:A1+6,6*dt);b.y=lerp(b.y,clamp(py-4,b.G-70,b.G-18),5*dt);if(b.t<.25&&!b.wn){b.wn=1;S.warn()}if(b.t<=0){b.go=1;b.vx=-b.s*380;S.dash()}}else{b.x+=b.vx*dt;b.a+=dt*16*sgn(b.vx);if(Math.random()<.8)ghostsB.push({x:b.x,y:b.y,t:.25});if((b.vx>0&&b.x>A1-50)||(b.vx<0&&b.x<A0+50)){jolt(7,.05);S.boom();b.s=-b.s;b.wn=0;b.y=Math.max(b.y,b.G-46);daze(1.8)}}}
 else if(b.st=='drop'){if(!b.go){b.x=lerp(b.x,px,5*dt);b.y=lerp(b.y,b.G-120,5*dt);if(b.t<=0){b.go=1;b.vy=40}}else{b.vy+=1000*dt;b.y+=b.vy*dt;const s=sol.find(s=>s.ar&&!s.off&&Math.abs(s.x+s.w/2-b.x)<s.w/2+10&&b.y+b.r>s.y);if(s){s.off=1;s.bk=3;b.y=s.y-b.r;burst(s.x+s.w/2,s.y,18,'#E8E2D2',1);jolt(9,.06);S.boom();b.vy=0;daze(1.5)}else if(b.y>b.G+50){b.vy=0;b.y=b.G-10;daze(1)}}}
 if(b.open<=0&&Math.hypot(clamp(b.x,P.x,P.x+8)-b.x,clamp(b.y,P.y,P.y+14)-b.y)<b.r-4)ouch(b.x);
}
const ghostsB=[];
function bossDie(){const b=B;b.on=0;b.bar=0;b.bm=[];Object.assign(LAW,{flip:0,mir:0,ice:0,t:1});ens=[];b.st='dead';b.hp=0;tide=0;bl=[];brk=0;sup=null;slowmo=1.4;AU.quiet(1);S.boom();S.roar();for(let i=0;i<9;i++)burst(b.x+rnd(26,-26),b.y+rnd(26,-26),14,i%2?'#E8E2D2':'#DDA24A',i%2);jolt(12,.4);sol=sol.filter(s=>!s.ar&&!s.dyn);restoreArena();if(P.y>b.G-14)P.y=b.G-40;if(b.an){RSTG={k:b.an,x:clamp(b.x,A0+40,A1-40),y:b.G};const pg=AN[b.an].pg;if(b.m>=1.3&&lvl<NL&&!SV.un['s_'+pg]){SV.un['s_'+pg]=1;SV.un['p_'+pg]=1;setTimeout(()=>title(AN[b.an].n+' gives in',PG[pg].n+' is stronger now',2.6),2900)}}if(b.mid){b.st='gone';lock=false;ens=b.keep||[];slowmo=.7;P.inv=2;P.bits=Math.min(999,P.bits+20);P.hp=Math.min(CFG.hp,P.hp+1);setTimeout(()=>title(b.an?b.m<1?'Good match!':'The road is open':'The road is open',b.an&&b.m>=1.3&&POSTF[b.an]?'"'+POSTF[b.an]+'"':b.kind=='moon'?'20 bits. The night is quiet again':'20 bits and one heart',2),900);save();setTimeout(()=>{AU.quiet(0);AU.track(PT().tr||LEVELS[lvl].tr)},1600);return}mode='won';clockD=0;setTimeout(()=>{AU.quiet(0);AU.track(PT().tr||LEVELS[lvl].tr)},2200)}

/* ---------- main step ---------- */
function step(dt){
 if(AR&&!scr){if(!ld&&!AR.pan){arStep(dt);if(AR.done&&(AR.end>2.2))arEnd()}return}
 if(paused||st||ld||!P)return;clock+=dt;if(hintT>0&&(hintT-=dt)<=0)$('hint').className='';
 if(FX||fxCd>0){fxStep(dt);if(FX){for(const p of fxs){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}fxs=fxs.filter(p=>p.t>0);for(const l of[ghosts,rings]){for(const g of l){g.t-=dt;if(g.m)g.r=lerp(g.r,g.m,8*dt)}for(let i=l.length;i--;)if(l[i].t<=0)l.splice(i,1)}shake=Math.max(0,shake-dt*22);{const p=P.x+4+FX.d*34,q=P.y;cam+=(clamp(p-W/2,0,LW-W)-cam)*(1-Math.exp(-dt*4));cmy+=(Math.min(q-90,WH-VH)-cmy)*(1-Math.exp(-dt*4))}return}}
 if(cut){cut.t+=dt;if(cut.t<.75){if((cut.t*16|0)!=cut.sp){cut.sp=cut.t*16|0;S.spin()}}else if(!cut.hit){cut.hit=1;S.sup(cut.k);title(SUP[cut.k].n,SUP[cut.k].s,2.1);jolt(6)}shake=Math.max(0,shake-dt*20);if(cut.t>cut.len)superGo(cut.k);return}
 shake=Math.max(0,shake-dt*22);if(stop>0){stop-=dt;return}
 if(slowmo>0){slowmo-=dt;dt*=.25}if(mode=='play')time+=dt;
 const f=F,sel=f.st=='spin'||f.st=='catch',aim=f.st=='held'&&f.t>0,slow=(sel||aim)&&mode=='play';
 if(brk>0){brk-=dt;meter=Math.max(0,brk/CFG.breakT);wcd-=dt;if(brk<=0){meter=0;weapon=null;S.unmat()}}
 CAUSE='boss';const ws=CT?0:(slow?CFG.slow:brk>0?.62:1)*LAW.t,hs=CT?0:(slow?CFG.heroSlow:1)*(1+(LAW.t-1)*.5);LAW.f=lerp(LAW.f,LAW.flip,1-Math.exp(-9*dt));LAW.m=lerp(LAW.m,LAW.mir,1-Math.exp(-9*dt));tide-=dt;
 near=sol.filter(s=>s.x<cam+W+260&&s.x+s.w>cam-260);comboT-=dt;if(comboT<0)combo=0;
 if(mode=='play'){f.cd-=dt;undoCd-=dt;
  if(f.st=='spin'){f.t-=dt;if((f.t*30|0)!=f.sp){f.sp=f.t*30|0;S.roll9()}if(f.t<=0){f.st='catch';f.t=CFG.catchT;f.win=0;f.d=Array.from({length:COL},(_,i)=>newDigit(i,1));if(!tips.c){tips.c=1;hint('Catch a digit on the line. Two together: a sum',3)}}}
  else if(f.st=='catch'){if(f.win>0){f.win-=dt;if(f.win<=0)done()}else{f.t-=dt;f.d.forEach((d,i)=>{d.y+=(CFG.digit0+d.n*CFG.digitN)*(1-(SV.up.eye||0)*.16)*dt;if(d.y>LINE+16)f.d[i]=newDigit(i)});if(f.t<=0)done()}}
  else if(f.st=='held'&&f.t>0)f.t-=dt;
  cutStep(dt);solidsStep(dt*ws);timeL+=dt;ambStep();lesStep();gateStep();heroStep(dt*hs);if(mode=='play'){progStep(dt);allyStep(dt);meetStep();orbStep(dt)}lifeStep(dt);hazStep(dt*ws*(sup&&sup.k==2?0:1));if(mode=='play'){if(sup&&!CT)superStep(dt);foesStep(dt*ws*(sup&&sup.k==2?.05:1));shotsStep(dt*ws);CAUSE='boss';bossStep(dt*ws*(limOn()&&B.on?.55:1));if(st)return}
  if(!tips.p&&superOk()){tips.p=1;hint('Super is ready. The price: 1 heart',3)}const T=PT().tips||[];for(const[x,s]of T)if(P.x>x&&P.x<x+260&&!tips[s]){tips[s]=1;hint(s,3)}
 }else{clockD+=dt;if(mode=='won'){key.l=key.r=key.d=0;heroStep(dt);if(TH.stars||TH.board)dawn=Math.min(1,dawn+dt*.4);if(clockD>(B.st=='dead'?4:1.1)&&$('card').hidden&&!st)endCard()}else if(clockD>2.3){if(LEVELS[lvl].inf&&!INF.day){if($('card').hidden){SV.best=Math.max(SV.best,INF.floor);save();$('cb').innerHTML='<h1>Floor '+INF.floor+'</h1><p>Your best: floor '+SV.best+'</p><div class="ft"><button id="go">Again</button><button class="b2" id="mp">Map</button></div>';$('card').hidden=false;$('go').onclick=()=>{INF.floor=1;infRoll();loaded=-1;go(IE)};$('mp').onclick=()=>hub('map')}}else{const h=deaths>2?2:0;start(chk);if(h){P.hp+=h;hint('+2 hearts. Try again',2)}}}}
 for(const p of fxs){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g||0)*dt}fxs=fxs.filter(p=>p.t>0);if(fxs.length>320)fxs.splice(0,fxs.length-320);
 for(const l of[ghosts,ghostsB,rings]){for(const g of l){g.t-=dt;if(g.m)g.r=lerp(g.r,g.m,8*dt)}for(let i=l.length;i--;)if(l[i].t<=0)l.splice(i,1)}
 sqv+=(-sq*520-sqv*22)*dt;sq=clamp(sq+sqv*dt,-.4,.4);
 const want=mode=='play'&&(slow||CT||brk>0||(sup&&(sup.k==0||sup.k==4||sup.k==1&&sup.t>11)));if(want&&mx==0)S.mat();if(!want&&mx>=1&&!sup)S.unmat();mx=clamp(mx+(want?dt*3.2:-dt*2.4),0,1);AU.state(want?1:0,brk>0?1:0);AU.heat(B&&B.bar?1:P.idle>3?.05:clamp(.3+Math.abs(P.vx)/330+combo*.06,0,1));
 let tx=P.x+4+P.dir*16+P.vx*.26-W/2,ty=P.y-108+(P.on?0:clamp(P.vy*.05,-10,18))+(key.d&&P.idle>.5?26:0);if(lock||mode=='won'&&!B.mid&&P.x>A0-40){tx=(A0+A1)/2-W/2;ty=(B.G||gh[A0+190])-146}
 tx=clamp(tx,0,LW-W);cam+=(tx-cam)*(1-Math.exp(-dt*(lock?3.2:5.5)));cmy+=(ty-cmy)*(1-Math.exp(-dt*(Math.abs(P.vy)>200?7:4)));cmy=Math.min(cmy,WH-VH);
}
function go(n,hp){$('card').hidden=true;load(n,()=>{scr=null;mn('');playLevel(n);if(hp)P.hp=hp})}
