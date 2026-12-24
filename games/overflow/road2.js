/* New places need new ground: numbers that hold you or not, columns that sort themselves, a wave you can walk on. */
const SOFT={};Object.assign(SOFT,{num:1,col:1,queue:1,dice:1,cell:1,qgh:1,sink:1,wave:1,mod:1,node:1});
let JC=0;const isP=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i==0)return false;return true};
const bx_=(c,x,y,w,h,a,b,d)=>{R(c,d,x,y,w,h);R(c,a,x,y,w,h-1);R(c,b,x,y,w,2)};
/* fn moves a platform, dr draws it */
const SFN={
 num(s){},
 col(s,t){const G=s.G;if(s.i==0){G.t+=t;if(G.t>G.w){G.t=0;const a=G.a;let k=-1;for(let i=0;i<a.length-1;i++)if(a[i]>a[i+1]){k=i;break}if(k<0){if(++G.r>2){G.r=0;for(let i=a.length;i--;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}}}else{[a[k],a[k+1]]=[a[k+1],a[k]];G.hot=k;if(Math.abs(s.x-P.x)<W*.7)AU.S.step(1)}}}s.v=G.a[s.i];const y=s.y0-s.v*G.u;s.y+=clamp(y-s.y,-90*t,90*t)},
 queue(s,t){s.t+=t;const q=((s.t*s.sp+s.ph)%s.L+s.L)%s.L;s.off=q>s.L-14;s.x=s.x0+q},
 dice(s,t){s.t+=t;const k=Math.floor((s.t+s.ph)/1.9),f=1+(h2(k,s.id)*6|0);s.n=f;s.nx=1+(h2(k+1,s.id)*6|0);s.wn=((s.t+s.ph)%1.9)>1.35&&s.nx<3;s.off=f<3},
 cell(s,t){s.t+=t;const v=Math.floor((s.t+s.ph)/1.3)%2;s.V=v;const X=s.x0+(v?14:0),Y=s.y0-(v?14:0);s.x=X;s.y=Y;s.w=v?14:42},
 qgh(s,t){s.t+=t;const near_=Math.abs(P.x-s.x0-s.w/2)<118;if(!near_)s.fix=0;else if(!s.fix)s.fix=(s.t*3|0)%2?1:2;const b=s.fix?s.fix==1:(s.t*3|0)%2;s.b=b;s.y=s.y0-(b?0:26)},
 sink(s,t){const on=P.on&&P.gs==s;s.v=clamp((s.v||0)+(on?1.1:-.7)*t,0,1);s.y=s.y0+s.v*46},
 wave(s,t){s.t+=t;s.y=s.y0+Math.sin(s.x0*.045-s.t*2.1)*s.am},
 mod(s){const G=s.G;if(P.on&&!P.gs&&(P.x<G.x0||P.x>G.x1))G.b=JC,G.d=P.x>G.x1?-1:1;const k=((JC-(G.b??JC))%3+3)%3;s.off=k!=(G.d>0?(s.i+1)%3:(G.n-s.i)%3)},
 node(s,t){const p=s.p;s.t+=t*s.sp;const n=p.length,k=Math.floor(s.t)%n,u=ease(clamp((s.t%1)*1.35,0,1)),a=p[k],b=p[(k+1)%n];s.x=lerp(a[0],b[0],u);s.y=lerp(a[1],b[1],u)}};
const SDR={
 num(c,x,y,s){const p=isP(s.n);bx_(c,x,y,s.w,s.h,p?'#C9A45C':s.c>0?'#B8604A':'#8C8574',p?'#F6DDA0':'#A8A08B','#4A3E30');num(c,s.n,x+s.w/2-String(s.n).length*4+1,y+s.h+3,p?'#F6DDA0':'#A8A08B',2)},
 col(c,x,y,s){const hot=s.G.hot==s.i||s.G.hot+1==s.i,h=['#5E98A2','#6FB5AE','#8CC09A','#C9B45C','#DDA24A','#D0704A','#B8485A'][s.v];const b=s.base-cy;R(c,'#22282B',x,y,s.w,b-y);R(c,h,x+1,y,s.w-2,b-y);R(c,'#FFF6E0',x+1,y,s.w-2,2);R(c,'rgba(0,0,0,.18)',x+s.w-6,y+2,5,b-y);num(c,s.v,x+s.w/2-3,y+6,hot?'#FFFFFF':'#22282B',2)},
 queue(c,x,y,s){bx_(c,x,y,s.w,s.h,'#7C98A4','#B4CCD4','#34444E');for(let i=3;i<s.w-3;i+=7){R(c,'#34444E',x+i,y+3,3,1);R(c,'#34444E',x+i+2,y+4,2,1);R(c,'#34444E',x+i,y+5,3,1)}},
 dice(c,x,y,s){if(s.off){for(let i=0;i<s.w;i+=5){R(c,'#C9B79A',x+i,y,2,1);R(c,'#C9B79A',x+i,y+s.h-1,2,1)}}else bx_(c,x+(s.wn?(clock*40|0)%2:0),y,s.w,s.h,s.wn&&(clock*10|0)%2?'#D98A70':'#F0E8D6','#FFFFFF','#6E6859');const q=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]][s.n]||[];for(const[a,b]of q)R(c,s.off?'#C9B79A':'#B8483A',x+s.w/2-1+a*8,y+s.h/2-1+b*3,2,2)},
 cell(c,x,y,s){for(let i=0;i<3;i++){const X=s.V?x:x+i*14,Y=s.V?y+i*14:y;R(c,'#2C4C34',X,Y,13,s.V?13:9);R(c,'#8CC860',X+1,Y+1,11,s.V?11:7);R(c,'#D8F090',X+1,Y+1,11,2)}},
 qgh(c,x,y,s){const a=s.y0-cy,b=a-26;if(!s.fix){c.globalAlpha=.4;R(c,'#B4E8FF',x,a,s.w,s.h);R(c,'#C8A8F8',x,b,s.w,s.h);c.globalAlpha=1}else{c.globalAlpha=.18;R(c,'#B4E8FF',x,s.b?b:a,s.w,s.h);c.globalAlpha=1;bx_(c,x,y,s.w,s.h,'#84B4E0','#E4F8FF','#2C4478')}},
 sink(c,x,y,s){bx_(c,x,y,s.w,s.h,'#8C6CC0','#E0C8FF','#34205C');const n=Math.round((s.v||0)*5);for(let i=0;i<5;i++)R(c,i<n?'#FFD890':'#5C4490',x+s.w/2-10+i*4,y+4,3,2);for(let i=0;i<8;i++)R(c,'#5C4490',x+s.w/2,y+s.h+i*3,1,2)},
 wave(c,x,y,s){R(c,'#2C5C74',x,y,s.w,60);R(c,'#7FD0DC',x,y,s.w-1,3);R(c,'#4C94AC',x,y+3,s.w-1,5);for(let j=12;j<60;j+=8)R(c,'rgba(180,240,250,'+(.3-j*.005)+')',x+2,y+j,s.w-4,1)},
 mod(c,x,y,s){const q=['#E07C60','#E8C05C','#6CC0A8'][s.i%3];if(s.off){for(let i=0;i<s.w;i+=5){R(c,q,x+i,y,2,1);R(c,q,x+i,y+s.h-1,2,1)}}else bx_(c,x,y,s.w,s.h,q,'#FFF6E0','#3C3430');num(c,(s.i+1)%3,x+s.w/2-1,y+2,s.off?q:'#22282B')},
 node(c,x,y,s){const p=s.p;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];for(let q=0;q<=20;q+=1)R(c,'#E8C878',lerp(a[0],b[0],q/20)+s.w/2-cx,lerp(a[1],b[1],q/20)+4-cy,2,1);disc(c,'#4C3A28',a[0]+s.w/2-cx,a[1]+4-cy,5);disc(c,'#FFD868',a[0]+s.w/2-cx,a[1]+4-cy,3)}bx_(c,x,y,s.w,s.h,'#B07CC8','#F0D0FF','#40285C')}};
const pf=(k,dx,dy,w,h,o={})=>so(k,dx,dy,w,h,{ph:0,...o}),pend=(dx,L=96,sp=1.9,am=1.05,ph=0)=>LV.haz.push({k:'pend',x:gx+dx,x0:gx+dx,y0:gyy-L-18,y:gyy-18,L,sp,am,ph,r:10}),gey=(dx,per=2.8,ph=0,h=110)=>LV.haz.push({k:'gey',x:gx+dx,y:gyy,h,per,ph}),belt=(dx,w,v)=>LV.zones.push({k:'belt',x:gx+dx,w,v,y0:gyy-60,y1:gyy+20});
let SVN=2,DID=1;
const les2={};
const lesOnce=(k,dx,t)=>{if(!les2[k]||les2[k]==lvl+'_'+part){les2[k]=lvl+'_'+part;LV.les.push({x:gx+dx,b:'see',t})}};
Object.assign(PC,{
meet(){f(60);LV.meet={x:gx+130};f(290)},
sieve(d){lesOnce('sieve',-90,'Prime numbers hold you. The others fall');const n=8+(d>8?2:0),b=SVN;SVN=b>40?2:b+n;for(let i=0;i<n;i++)pf('num',12+i*40,-4-(i%3)*7,31,9,{n:b+i});arc(16,n*40-20,8,26,-30);g(n*40+16);rest(70)},
fibo(d){lesOnce('fibo',-90,'1, 1, 2, 3, 5, 8: each step is the sum of the last two');let h=0,x=14;const F_=[1,1,2,3,5,8];for(let i=0;i<6;i++){h+=Math.min(38,F_[i]*4.8);pf('num',x,-h,34,9,{n:F_[i],fib:1});x+=34+Math.min(40,20+F_[i]*2.4)}g(x+4);cl(-h-4);rest(90)},
sortc(d){lesOnce('sort',-100,'The columns sort themselves. Go when they make stairs');const a=[4,1,6,3,5,2],G={a,t:0,w:Math.max(.42,.62-d*.012),u:13,r:0,hot:-1};for(let i=0;i<6;i++)pf('col',10+i*32,-a[i]*13,31,8,{i,G,v:a[i],base:gyy+70});for(let i=0;i<6;i++)LV.sol[LV.sol.length-6+i].y=gyy+8;g(204);cl(-66);rest(90)},
queue(d){lesOnce('queue',-90,'A queue: first in, first out. Ride to the end');const L=250+d*6,n=4;for(let i=0;i<n;i++)pf('queue',2,-2,40,8,{L,sp:58+d*2,ph:i*L/n,t:0});if(d>6)saw(L*.55,-46,0,26,2,9);arc(20,L-30,8,24,-30);g(L+20)},
dice(d){lesOnce('dice',-90,'1 and 2 are holes. 3, 4, 5, 6 hold you');for(let i=0;i<5;i++)pf('dice',12+i*48,-4-(i%2)*8,36,12,{id:DID++,t:0,ph:i*.37});arc(16,230,8,24,-34);g(254)},
life(d){lesOnce('life',-90,'A cell lives, then turns. Wait for the bridge');for(let i=0;i<4;i++)pf('cell',14+i*62,-2,42,9,{t:0,ph:(i%2)*1.3});arc(16,240,8,24,-34);g(264)},
quant(d){lesOnce('quant',-90,'It is in two places, until you come near');for(let i=0;i<4+(d>9);i++)pf('qgh',14+i*58,-4-(i%2)*4,40,9,{t:i*.17});arc(16,230,8,34,-44);g((4+(d>9))*58+16)},
sink(d){lesOnce('sink',-90,'It goes down under your weight. Do not stop');for(let i=0;i<4;i++)pf('sink',14+i*62,-14-(i%2)*8,42,9,{});if(d>8)saw(76,-62,0,18,2,9);arc(16,240,8,30,-40);g(264)},
wavep(d){lesOnce('wavep',-90,'y = sin(x − t). Walk on it');for(let i=0;i<15+(d>8?4:0);i++)pf('wave',8+i*16,-12,16,8,{t:0,am:13+d*.7});arc(16,230,9,30,-50);g((15+(d>8?4:0))*16+16)},
mod3(d){lesOnce('mod3',-90,'Every jump adds 1. After 2 comes 0');const G={x0:gx-2,n:5};for(let i=0;i<5;i++)pf('mod',14+i*50,-4-(i%2)*8,38,9,{i,G});G.x1=gx+262;arc(16,230,8,24,-34);g(268)},
graph(d){lesOnce('graph',-90,'It goes along the edges, from node to node');const X=gx,Y=gyy,q=a=>a.map(([x,y])=>[X+x,Y+y]);pf('node',8,-6,42,9,{p:q([[8,-6],[80,-34],[150,-6],[80,-34]]),sp:.62,t:0});pf('node',238,-6,42,9,{p:q([[238,-6],[196,-44],[150,-44],[196,-6]]),sp:.62,t:.5});if(d>7)saw(150,-92,0,20,2,9);arc(20,260,9,40,-44);g(292)},
pend(d){f(40);pend(40,96,1.8+d*.05,1.05,0);f(100);pend(30,96,1.8+d*.05,1.05,1.6);f(110)},
pendgap(d){f(30);const w=Math.min(112,80+d*3);pend(w/2,104,1.7+d*.04,1.1,.8);arc(0,w,5,24);g(w);f(60);if(d>7){pend(w/2,104,1.9,1.1,2);g(w);f(60)}},
gey(d){for(let i=0;i<3;i++){gey(30,Math.max(1.9,2.9-d*.07),i*.8);f(74)}f(20)},
geypit(d){for(let i=0;i<3;i++){pf('crumb',18+i*64,-6,34,8);gey(56+i*64+14,2.2,i*.6,84)}so('mover',212,-8,40,8,{ax:0,ay:10,sp:1.6});arc(16,220,8,24,-34);g(262)},
belt(d){lesOnce('belt',-60,'The tape moves under your feet');belt(0,220,-(52+d*3));line(10,12,18);spk(76,18);spk(160,20);f(220);belt(0,150,70+d*3);saw(90,-10,34,0,1.6,10);f(170)},
expo(d){lesOnce('expo',-70,'2, 4, 8, 16, 32, 64');for(const h of[4,8,16,32,56]){cl(-h);f(48);if(h==16&&d>5)spk(-22,14)}rest(60)},
cantor(d){lesOnce('cantor',-90,'Take away the middle. Again. And again');const u=30;for(const i of[0,2,6,8])pf('mover',12+i*u,-6,u+4,8,{ax:0,ay:0,sp:1});if(d>6)pend(12+4.5*u,90,2,.8);arc(16,280,9,40,-36);g(9*u+22)},
tree(d){lesOnce('tree',-80,'Left or right? Both ways go up');const h=150;for(const s of[0,1]){pf('cloud',26+s*84,-26,40,9);pf('cloud',4+s*128,-66,38,9);pf('cloud',26+s*84,-106,40,9)}pf('cloud',66,-138,46,9);col(88,5,22,-40);g(180);cl(-h);rest(90)},
orbit(d){zone('low',0,330,260,60);wheel(100,-30,58,3,.7+d*.02);pf('node',214,-20,40,9,{p:[[gx+214,gyy-20],[gx+264,gyy-60],[gx+214,gyy-100],[gx+184,gyy-60]],sp:.5,t:0});arc(20,290,11,90,-30);g(320);rest(70)},
rooms(d){f(90);portA(-16);cl(-150);portB(26);f(110);en(-40);spk(-90,18);portA(-16);cl(170);portB(26);rest(110)},
tunnel(d){for(let i=0;i<3;i++){f(40);so('rock',10,-150,20,118,{});press2(66,28,Math.max(1.7,2.4-d*.05),i*.6);f(90)}},
towers(d){for(let i=0;i<3;i++){cl(-44);f(40);if(d>5&&i==1)laser(-20,2.4,0);g(52);}rest(80)},
long(d){pad(4);line(10,36,16);s(260,110);f(70);en(-30);s(220,90);if(d>4)spk(-70,20);r(84,-46);arc(4,170,9,52,-26);g(180);f(90)},
cliff(d){f(90);so('rock',-60,-186,26,138);col(-20,6,20,-34);cl(-138);f(60);en(-20);s(150,60)},
mixa(d){pf('num',14,-6,30,9,{n:7});pf('num',58,-14,30,9,{n:9});pf('cell',104,-4,42,9,{t:0,ph:0});pf('dice',170,-8,36,12,{id:DID++,t:0,ph:.4});arc(16,190,7,26,-34);g(224)},
mixb(d){pf('sink',14,-10,40,9,{});pf('qgh',76,-10,40,9,{t:0});pf('sink',138,-22,40,9,{});saw(116,-60,0,26,2,9);pf('qgh',200,-14,40,9,{t:.2});arc(16,220,8,30,-40);g(256)}});
/* hooks */
const kick=(s,dt)=>{const ox=s.x,oy=s.y;SFN[s.k](s,dt);s.vx_=Math.abs(s.x-ox)<9&&dt>0?(s.x-ox)/dt:0;if(P.on&&P.gs==s){if(s.off){P.gs=null;P.on=0;return}const d=s.x-ox;if(Math.abs(d)<9&&!blk(P,P.x+d,P.y))P.x+=d;if(Math.abs(s.y-oy)<9)P.y=s.y-P.h}if(s.k=='num'&&!s.fib&&!isP(s.n)&&P.on&&P.gs==s&&!s.c)s.c=.2};
const HAZ2={
pend(h,px,py){const a=Math.sin(h.t*h.sp+h.ph)*h.am;h.x=h.x0+Math.sin(a)*h.L;h.y=h.y0+Math.cos(a)*h.L;if(Math.hypot(h.x-px,h.y-py)<h.r+5)ouch(h.x)},
gey(h,px,py){const c=(h.t+h.ph)%h.per/h.per;h.on=c>.58&&c<.92;h.pre=c>.36&&c<=.58;h.u=lerp(h.u||0,h.on?1:0,.25);if(h.on&&Math.abs(h.x-px)<9&&py>h.y-h.h&&py<h.y+6)ouch(h.x);if(h.pre&&Math.random()<.4)fxs.push({x:h.x+rnd(8,-8),y:h.y-2,vx:rnd(16,-16),vy:-rnd(70,30),t:.5,col:TH.lava?'#FFB050':'#D8F0F4',n:-1,g:160})}};
const HDR2={
pend(c,h,x,y){const X=h.x0-cx,Y=h.y0-cy;penTo(X,Y,x,y,c,m1?'#D98A70':'#6E6458',1);disc(c,'#4A443C',X,Y,3);disc(c,m1?'#7E3027':'#3E4650',x,y,h.r);disc(c,m1?'#B8483A':'#6C7886',x-1,y-1,h.r-2);R(c,'#C9D4DC',x-5,y-5,3,2);for(let k=0;k<8;k++){const a=k*.785;R(c,m1?'#D98A70':'#A9B4C0',x+Math.cos(a)*(h.r+1)-1,y+Math.sin(a)*(h.r+1)-1,2,2)}},
gey(c,h,x,y){const L=TH.lava,A=L?['#FFF4B0','#FFB040','#E05828']:['#FFFFFF','#C8ECF4','#7CB8D0'];R(c,'#3A3034',x-8,y-3,16,4);R(c,A[2],x-6,y-4,12,2);const H=h.h*(h.u||0);if(H>4)for(let j=0;j<H;j+=2){const w=5+Math.sin(j*.3-clock*22)*1.6+(j>H-10?3:0);R(c,A[2],x-w,y-j,w*2,2);R(c,A[1],x-w*.65,y-j,w*1.3,2);R(c,A[0],x-w*.25,y-j,w*.5,2)}}};
/* the new grounds */
const T3=(k,o)=>THEMES[k]={night:0,step:0,puff:'#C9B79A',fx:null,...o};
T3('dune',{g:'#D99C54',l:'#F8D490',d:'#A8683E',k:'#8C5236',t:'#C4804C',strata:1,tuft:['#A9B45C','#74894A'],puff:'#EBCB9C',fx:'sand'});T3('dune_d',{...THEMES.dune,g:'#C87C54',l:'#F4B488',d:'#8C4C44',k:'#70383C',t:'#A46050',night:.2,puff:'#E0A48C'});T3('dune_n',{...THEMES.dune,g:'#5C5468',l:'#8C84A0',d:'#3C3448',k:'#30293C',t:'#4C4258',night:1,tuft:['#5C7468','#3C5450'],puff:'#8C84A0'});
T3('garden',{...THEMES.village,g:'#7CA04C',l:'#A8CC64',flow:.09,tuft:['#A8CC64','#F0A8C0'],fx:'petal'});T3('garden_d',{...THEMES.garden,g:'#8C9458',l:'#CCB870',d:'#6C4C48',k:'#543A3C',t:'#84605A',tuft:['#CCB870','#E090A8'],night:.2});T3('garden_n',{...THEMES.v_night});
T3('mesa',{g:'#A8703C',l:'#E0A058',d:'#9C4C34',k:'#7C3830',t:'#BC6440',strata:1,tuft:['#A8B858','#6B8A44'],step:1,puff:'#E0A880'});T3('mesa_d',{...THEMES.mesa,g:'#985848',l:'#D08864',d:'#80403C',k:'#642F36',t:'#9C5448',night:.2});T3('mesa_n',{...THEMES.mesa,g:'#54424C',l:'#80687A',d:'#40303C',k:'#322530',t:'#503C48',night:1,tuft:['#5C7060','#3C5048']});
T3('reef',{g:'#3C8C84',l:'#8CE0C0',d:'#2C5470',k:'#20425C',t:'#3C6C84',tuft:['#5CC8A0','#E87898'],flow:.06,puff:'#A8E8E0',swim:1,fx:'bub',tint:['#0C5070',.22]});T3('reef_d',{...THEMES.reef,g:'#2C6474',l:'#64B0B0',d:'#1E3C58',k:'#162E48',t:'#2A4C68',night:.6,tint:['#081C40',.4]});
T3('marsh',{g:'#4C6C40',l:'#88A858',d:'#4A4236',k:'#38332C',t:'#5C5444',tuft:['#88A858','#3C5C3C'],flow:.03,fx:'fly',night:.1,puff:'#A8AC80',water:['#7CA08C','#35605C']});T3('marsh_n',{...THEMES.marsh,g:'#30504C',l:'#5C8474',d:'#2C3038',k:'#22252E',t:'#3A4048',tuft:['#5C8474','#2C4848'],night:.9,tint:['#101C30',.16]});
T3('town',{g:'#8C6C5C',l:'#C49C7C',d:'#705448',k:'#5A4240',t:'#86685A',strata:1,step:1,puff:'#D0B090',fx:'leaf'});T3('town_n',{...THEMES.town,g:'#4C4458',l:'#7C7090',d:'#382F42',k:'#2C2536',t:'#463C50',night:1,fx:null});T3('town_d',{...THEMES.town,g:'#7C5458',l:'#C08078',d:'#5C3E48',k:'#48303C',t:'#704C54',night:.4});
T3('ice',{g:'#D4E8F4',l:'#FFFFFF',d:'#7CA4CC',k:'#5C84B4',t:'#A4C8E4',strata:1,snow:1,step:2,puff:'#FFFFFF',fx:'snow',slip:1});T3('ice_n',{...THEMES.ice,g:'#90ACDC',l:'#D4E4FC',d:'#44609C',k:'#344C84',t:'#5878B4',night:.9});T3('ice_d',{...THEMES.ice,g:'#D8C8E0',l:'#FFF0F4',d:'#8C80B4',k:'#6C649C',t:'#ACA0CC',night:.2});
T3('ruin',{g:'#4C7C40',l:'#8CB45C',d:'#7C7258',k:'#5E5846',t:'#9C9070',strata:1,tuft:['#8CB45C','#3C6438'],flow:.05,step:1,fx:'leaf',puff:'#B8B088'});T3('ruin_n',{...THEMES.ruin,g:'#305444',l:'#5C8468',d:'#444840',k:'#343834',t:'#585C50',tuft:['#5C8468','#284838'],night:.9,fx:'fly'});
T3('tree1',{...THEMES.f_edge,g:'#A87838',l:'#E8B050',tuft:['#E8B050','#C06838'],flow:.08,fx:'leaf'});
T3('volc',{g:'#5C4448',l:'#947068',d:'#3C2C34',k:'#2C2028',t:'#4E3A40',strata:1,step:1,night:.6,puff:'#8C6C64',lava:1,sea:0,fx:'ember'});T3('volc_h',{...THEMES.volc,g:'#6C3C38',l:'#B46448',d:'#40242C',k:'#2E1A22',t:'#583038'});
T3('plain',{g:'#6CA048',l:'#A8D464',d:'#7C6044',k:'#644C38',t:'#947454',tuft:['#A8D464','#588440'],flow:.12,fx:'petal',puff:'#D8D0A0'});T3('plain_d',{...THEMES.plain,g:'#889048',l:'#C8C064',d:'#6C4C44',k:'#543A38',t:'#845E50',tuft:['#C8C064','#687040'],night:.2});T3('plain_n',{...THEMES.plain,g:'#34584C',l:'#608C70',d:'#3C3840',k:'#2E2B34',t:'#4C4650',tuft:['#608C70','#2C4C44'],night:1,fx:'fly'});
T3('fract',{g:'#8C5C8C',l:'#F0A898',d:'#54386C',k:'#402A58',t:'#6C4880',strata:1,tuft:['#48A888','#8CE0A0'],night:.3,puff:'#E8B0B0',step:1,fx:'dust2'});T3('fract_n',{...THEMES.fract,g:'#4C3C70',l:'#8C78B0',d:'#30264C',k:'#241C3C',t:'#40345C',night:.9});
T3('lake',{g:'#4C6888',l:'#9CBCDC',d:'#38486C',k:'#2C3858',t:'#4C5C80',strata:1,tuft:['#80D0F0','#5C7CA0'],flow:.05,night:.5,puff:'#B4D0E8',fx:'fly',water:['#6C84B0','#2C4070']});T3('lake_n',{...THEMES.lake,g:'#344C74',l:'#7098C4',d:'#26345C',k:'#1C2848',t:'#36466E',night:1});
T3('grove',{g:'#584888',l:'#B094E0',d:'#38285C',k:'#2C204C',t:'#4C3874',tuft:['#FFD890','#58C4D8'],flow:.04,night:.9,puff:'#B094E0',fx:'fly'});T3('grove_h',{...THEMES.grove,g:'#844C74',l:'#E89CA0',d:'#50284C',k:'#3E1E3C',t:'#683860'});
T3('orbit',{g:'#9494A4',l:'#DCDCE8',d:'#5C6074',k:'#484C60',t:'#747890',strata:0,night:1,puff:'#C4C4D0',step:2,low:1,fx:null});
T3('hotel',{g:'#A83C48',l:'#E8A860',d:'#6C3C3C',k:'#542C32',t:'#845048',strata:1,night:.4,puff:'#E8C090',step:0,fx:'dust2'});
T3('tape',{g:'#6C7468',l:'#C8C09C',d:'#444C4C',k:'#363C3E',t:'#565E5A',strata:1,night:.3,step:1,puff:'#B8B498'});T3('tape_n',{...THEMES.tape,g:'#3C4854',l:'#7C8C98',d:'#2A323E',k:'#212832',t:'#36404C',night:1});
T3('stones',{g:'#6C5450',l:'#C08C70',d:'#443440',k:'#342832',t:'#54404C',strata:1,night:.6,step:1,puff:'#C09C84',tuft:['#8C6C5C','#54443C'],fx:'dust2'});
