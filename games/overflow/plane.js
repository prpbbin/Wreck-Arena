/* Function: time almost stops, the world becomes a coordinate plane, and the cat runs along a curve.
   Enemies drop the functions. The stick changes a. */
const FN={
 line:{n:'y = a·x',w:10,f:(x,a)=>a*x*.8,L:300},
 par:{n:'y = a·x·(4 − x)',w:10,f:(x,a)=>a*x*(300-x)/105,L:300},
 sin:{n:'y = a·sin x',w:10,f:(x,a)=>a*Math.sin(x*.0419)*62,L:330,two:1},
 abs:{n:'y = a·|x − 2|',w:8,f:(x,a)=>a*(Math.abs(x-150)-150)*-.72,L:300},
 sqrt:{n:'y = a·√x',w:8,f:(x,a)=>a*Math.sqrt(x)*7.6,L:340},
 floor:{n:'y = a·⌊x⌋',w:7,f:(x,a)=>a*Math.floor(x/48+.02)*30,L:310,quake:1},
 exp:{n:'y = a·2ˣ',w:4,f:(x,a)=>a*(2**(x/52)-1)*2.9,L:300,grow:1},
 inv:{n:'y = a / (x − 2)',w:3,f:(x,a)=>{const u=(x-150)/42;return Math.abs(u)<.12?0:clamp(-a*34/u-a*9.5,-170,170)},L:300,jump:1}};
const FK=Object.keys(FN),fxMax=()=>1+(has('fold')?1:0)+(has('shelf')?1:0);
let FX=null,fxPity=0,fxCd=0;
const fxCards=()=>SV.fx||(SV.fx=[]);
function fxDrop(x,y,gold){if(!SV.un.cut&&lvl==0&&part==0&&kills<2)return;fxPity++;const p=has('odds')?.24:.15;if(!gold&&fxPity<(has('odds')?6:9)&&Math.random()>p)return;if(items.some(i=>i.k=='fx'&&!i.got&&Math.abs(i.x-x)<300))return;fxPity=0;const l=FK.flatMap(k=>Array(gold?14-FN[k].w:FN[k].w+(has('odds')&&FN[k].w<5?5:0)).fill(k));items.push({k:'fx',f:l[Math.random()*l.length|0],x:x-6,y:Math.min(y-8,gyAt(x)-24),born:clock})}
function fxPick(i){const l=fxCards();if(l.length>=fxMax())l.shift();l.push(i.f);S.sup(2);jolt(3,.05);title(FN[i.f].n,SV.fxs?'Press Graph to run on it':'New power. Press Graph: time stops and you run on the curve',SV.fxs?1.6:3);lu=''}
/* how much of the curve is free: no way through a closed fight, a boss door or the end of the land */
function fxPath(F0){const f=FN[F0.k],L=f.L*(has('domain')?1.35:1),A=arenaB(),lo=A[0]+6,hi=Math.min(A[1]-2,B&&B.st=='sky'&&A0<1e6?Math.max(A0+84,F0.x):1e9,LV.gate?LV.gate.x-8:1e9),pt=[];let py=F0.y,cut_=0;for(let q=0;q<=L;q+=3){const x=F0.x+q*F0.d;if(x<lo||x>hi)break;let y=F0.y-f.f(q,F0.a);y=clamp(y,30,WH-30);const c=cc(x);if(ce&&y<ce[c]+16)y=ce[c]+16;const g=gh[c];if(g<PIT&&y>g-8)y=g-8;pt.push([x,y,Math.abs(y-py)>60&&f.jump?1:0]);py=y}return pt}
function fxStart(){const l=fxCards();if(!l.length||mode!='play'||cut||CT||FX||paused||fxCd>0||sup&&sup.k==0||F.st=='spin'||F.st=='catch')return;const k=l.pop();SV.fxs=1;FX={k,st:'in',t:0,x:P.x+4,y:P.y+7,d:P.dir,a:.55,q:0,hit:new Set,hx:cam,hy:cmy,sp:0};FX.pt=fxPath(FX);P.vx=P.vy=0;P.roll=P.dive=P.dT=0;P.inv=3;S.rise();S.mat();AU.quiet(1);$('hint').className='';$('title').className='';lu=''}
function fxGo(){if(!FX||FX.st!='aim')return;FX.st='run';FX.t=0;FX.q=0;S.dash();S.pad();jolt(4,.04)}
function fxStep(dt){fxCd-=dt;if(!FX)return;const X=FX,f=FN[X.k];X.t+=dt;P.inv=Math.max(P.inv,.6);P.vx=P.vy=0;
 if(X.st=='in'){if((X.t*14|0)!=X.sp){X.sp=X.t*14|0;S.bit(X.sp%8)}if(X.t>1.9){X.st='aim';X.t=0;S.check()}return}
 if(X.st=='aim'){const da=(key.u?1:0)-(key.d?1:0);if(da)X.a=clamp(X.a+da*1.5*dt,-1,1);const s=key.r-key.l;if(s&&s!=X.d){X.d=s;P.dir=s}X.pt=fxPath(X);if((X.a*8|0)!=X.sa){X.sa=X.a*8|0;S.bit(4+X.sa)}if(X.t>2.6)fxGo();return}
 const n=X.pt.length;if(n<4){fxEnd();return}const i=Math.min(n-1,X.q|0),p=X.pt[i],p2=X.pt[Math.min(n-1,i+1)],len=Math.hypot(p2[0]-p[0],p2[1]-p[1]);X.q+=dt*430/Math.max(3,p2[2]?3:len);
 if(p2[2]&&!X.tp){X.tp=1;S.swap();S.neg();rings.push({x:p[0],y:p[1],r:26,m:4,t:.35},{x:p2[0],y:p2[1],r:4,m:40,t:.4});jolt(5,.05)}
 P.x=p[0]-4;P.y=p[1]-7;P.on=0;P.dir=X.d;P.vy=0;P.air=1;tail.forEach((t,k)=>{const q=X.pt[Math.max(0,i-k)];t[0]=q[0];t[1]=q[1]});ghosts.push({x:P.x,y:P.y,t:.3});
 if(Math.random()<.9)fxs.push({x:p[0]+rnd(6,-6),y:p[1]+rnd(6,-6),vx:rnd(30,-30),vy:rnd(30,-30),t:.5,col:i%2?O_:BONE,n:Math.random()*10|0,g:0});
 const R0=has('lumen')?46:20,dm=f.grow?2+i/n*9:4;for(const e of B.on?[...ens,B]:ens){if(e.dead||e.hid)continue;const[x,y]=mid(e),id=f.two?(i>n/2?1:0):0,s=X.hit;if(Math.hypot(x-p[0],y-p[1])<R0+(e.r||e.w/2)&&!s.has(e)&&!s.has(e)&&!(X.h2&&X.h2.has(e)&&id==0)){s.add(e);PROGHIT=0;if(e.r)e.open=Math.max(e.open||0,.4);harm(e,e.r?dm*2.2:dm,X.d);if(!e.dead&&!e.r){e.fling=1;e.vy=-190;e.vx=X.d*90}}}
 if(f.two&&i>n/2&&!X.h){X.h=1;X.hit=new Set}
 if(f.quake&&((i*3/48|0)!=X.fl)){X.fl=i*3/48|0;jolt(3,.02);S.land(1);rings.push({x:p[0],y:p[1]+7,r:4,m:50,t:.3});for(const e of foesNear(50,0,1))if(!X.hit.has(e))harm(e,2)}
 for(const b of bits)if(!b.got&&Math.hypot(b.x-p[0],b.y-p[1])<40)b.pull=1;for(const b of bl)if(!b.own&&Math.hypot(b.x-p[0],b.y-p[1])<24)b.t=0;
 if(i>=n-1)fxEnd()}
function fxEnd(){const X=FX,n=X.pt.length;let i=Math.max(0,Math.min(n-1,X.q|0));/* never leave the cat inside a stone */
 while(i>0&&(blk(P,X.pt[i][0]-4,X.pt[i][1]-7)))i--;const p=X.pt[i]||[X.x,X.y],q=X.pt[Math.max(0,i-3)]||p;P.x=p[0]-4;P.y=p[1]-7;unstick(P);P.vx=X.d*clamp(Math.abs(p[0]-q[0])*22,120,250);P.vy=clamp((p[1]-q[1])*16,-240,140);P.on=0;P.air=1;P.dj=1;P.inv=1;P.float=.25;P.held=0;hist=[];FX=null;fxCd=.6;AU.quiet(0);S.unmat();S.sup(3);rings.push({x:P.x+4,y:P.y+7,r:6,m:60,t:.35});burst(P.x+4,P.y+7,18,O_,1);lu=''}
/* drawing: the plane, the axes, the curve */
function fxDraw(c){if(!FX)return;const X=FX,f=FN[X.k],u=X.st=='in'?ease(clamp(X.t/.7,0,1)):1,ox_=X.x-cx,oy=X.y-cy;c.globalAlpha=.86*u;R(c,'#101A22',-9,-9,W+18,VH+18);c.globalAlpha=1;
 const g=24,r=u*(W+VH);for(let x=((ox_%g)+g)%g;x<W;x+=g)if(Math.abs(x-ox_)<r)R(c,'#1E3440',x,0,1,VH);for(let y=((oy%g)+g)%g;y<VH;y+=g)if(Math.abs(y-oy)<r)R(c,'#1E3440',0,y,W,1);
 /* the ground stays visible as a thin line */
 for(let x=0;x<W;x+=1){const y=gh[cc(cx+x)];if(y<PIT){R(c,'#4C7C84',x,y-cy,1,2);if((x+cx)%6==0)R(c,'#2C4C54',x,y-cy+4,1,5)}}for(const s of near)if(!s.off&&s.w>3){R(c,'#4C7C84',s.x-cx,s.y-cy,s.w,1);R(c,'#4C7C84',s.x-cx,s.y-cy+Math.min(s.h,60),s.w,1);R(c,'#4C7C84',s.x-cx,s.y-cy,1,Math.min(s.h,60));R(c,'#4C7C84',s.x+s.w-cx,s.y-cy,1,Math.min(s.h,60))}
 const a=clamp((X.st=='in'?X.t-.3:9)/.5,0,1);R(c,BONE,ox_-a*W,oy,a*W*2,1);R(c,BONE,ox_,oy-a*VH,1,a*VH*2);if(a>=1){for(let k=-9;k<10;k++)if(k){R(c,BONE,ox_+k*48,oy-2,1,5);num(c,Math.abs(k),ox_+k*48-1,oy+5,'#7D9CA4');if(Math.abs(k)<4)R(c,BONE,ox_-2,oy-k*48,5,1)}for(let k=0;k<4;k++){R(c,BONE,W-6+k-3,oy-3+k,1,1);R(c,BONE,W-6+k-3,oy+3-k,1,1)}}
 const v=X.st=='in'?clamp((X.t-.8)/.8,0,1):1,n=X.pt.length*v|0,run=X.st=='run'?X.q|0:-1;for(let i=1;i<n;i++){const[x0,y0]=X.pt[i-1],[x1,y1,j]=X.pt[i];if(j)continue;const m=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)|0,col=i<run?'#6B5430':O_;for(let k=0;k<=m;k++)R(c,col,x0+(x1-x0)*k/m-cx-1,y0+(y1-y0)*k/m-cy-1,X.st=='run'?2:3,X.st=='run'?2:3)}
 if(n>1&&X.st!='run'){const p=X.pt[n-1];disc(c,BONE,p[0]-cx,p[1]-cy,3+Math.sin(clock*9));for(let k=0;k<5;k++){const q=X.pt[(clock*60+k*n/5|0)%n];if(q)R(c,'#FFFFFF',q[0]-cx-1,q[1]-cy-1,2,2)}}
 /* everybody hit by the curve gets a frame */
 for(const e of B.on?[...ens,B]:ens){const[x,y]=mid(e);if(e.dead||e.hid||x-cx<-20||x-cx>W+20)continue;const w=(e.r||e.w/2)+4,on=X.pt.some((p,i)=>i%2&&Math.hypot(p[0]-x,p[1]-y)<20+w-4);foeOr(c,e);if(on)for(const s of[-1,1])for(const t of[-1,1]){R(c,O_,x-cx+s*w-(s>0?4:0),y-cy+t*w,5,1);R(c,O_,x-cx+s*w,y-cy+t*w-(t>0?4:0),1,5)}}
 for(const p of fxs)if(p.n>=0)dig(c,p.n,p.x-cx,p.y-cy,p.col);
 for(const h of ghosts){c.globalAlpha=h.t;R(c,O_,h.x-cx,h.y-cy+2,8,10);c.globalAlpha=1}for(const h of rings)for(let i=0;i<40;i++){const b=i*.157;R(c,O_,h.x-cx+Math.cos(b)*h.r,h.y-cy+Math.sin(b)*h.r,2,2)}
 const i=Math.max(0,run),pp=X.pt[Math.min(X.pt.length-1,i)]||[X.x,X.y],s=X.st=='run'?1.35:1;catDraw(c,pp[0]-cx,pp[1]-cy+8,{pose:X.st=='run'?'run':'idle',K:s,dir:X.d,t:clock,ph:clock*26,lean:X.st=='run'?4:0,mat:1,rim:.9,big:X.st=='run',tail:Array.from({length:9},(_,k)=>[-X.d*(4+k*1.6),-6-k*.5+Math.sin(clock*12-k*.6)*1.4])});
 /* the formula writes itself */
 const t=f.n,sh=X.st=='in'?Math.min(t.length,Math.max(0,(X.t-.5)*18|0)):t.length;c.font='26px "Jersey 10",monospace';const tw=Math.ceil(c.measureText(t).width/2)+10;c.fillStyle='#101A22';c.fillRect(W/2-tw|0,9,tw*2,27);c.fillStyle=O_;c.fillRect(W/2-tw|0,9,tw*2,1);c.fillRect(W/2-tw|0,35,tw*2,1);c.fillStyle='#F6DDA0';c.textAlign='center';c.fillText(t.slice(0,sh),W/2,30);c.textAlign='left';
 if(X.st=='aim'){c.font='18px "Jersey 10",monospace';c.fillStyle='#C9C8BC';c.textAlign='center';c.fillText('a = '+(X.a<0?'−':'')+Math.abs(X.a).toFixed(2)+'   stick up / down',W/2,50);c.textAlign='left';R(c,INKC,W/2-41,55,82,5);R(c,O_,W/2-40,56,80*clamp(1-X.t/2.6,0,1),3)}
 if(X.st=='in'){const h=Math.round(10*clamp(X.t*5,0,1));R(c,'#000000',-9,-9,W+18,h+9);R(c,'#000000',-9,VH-h,W+18,h+9)}}
const foeOr=(c,e)=>{if(e.r){const K=BK[e.kind].draw;disc(c,'#7E3027',e.x-cx,e.y-cy,e.r);disc(c,'#B8483A',e.x-cx-1,e.y-cy-1,e.r-3);R(c,BONE,e.x-cx-6,e.y-cy-3,3,5);R(c,BONE,e.x-cx+4,e.y-cy-3,3,5)}else foeDraw(c,e,Math.round(e.x-cx),Math.round(e.y-cy),true,clock)};
/* the card that enemies drop */
const FGL={line:x=>8-x,par:x=>Math.round((x-4)*(x-4)*.45)+0,sin:x=>4-Math.round(Math.sin(x*.8)*3.4),abs:x=>Math.abs(x-4)*1.7|0,sqrt:x=>8-Math.sqrt(x)*2.7|0,floor:x=>8-(x/3|0)*3,exp:x=>8-Math.round(2**(x/2.65)-1),inv:x=>x==4?-9:4-Math.round(4/(x-4)*1)};
function fxCard(c,k,x,y,b=1){R(c,INKC,x-1,y-1,16,16);R(c,FN[k].w<5?'#F6DDA0':'#8CC8C0',x,y,14,14);R(c,'#1A2C36',x+1,y+1,12,12);R(c,'#38545E',x+2,y+7,10,1);R(c,'#38545E',x+6,y+2,1,10);for(let i=0;i<9;i++){const q=clamp(FGL[k](i),-1,9);if(q>=0&&q<=9)R(c,O_,x+2+i,y+2+q,2,1)}}
function fxItemDraw(c,i){const x=i.x-cx,y=i.y-cy+Math.sin(clock*3)*2,a=clock*2;c.globalAlpha=.25;disc(c,'#8CC8C0',x+7,y+7,13+Math.sin(clock*5));c.globalAlpha=1;for(let k=0;k<6;k++)R(c,O_,x+7+Math.cos(a+k*1.05)*15,y+7+Math.sin(a+k*1.05)*15,2,2);fxCard(c,i.f,x|0,y|0)}
