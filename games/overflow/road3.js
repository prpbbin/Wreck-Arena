/* New ground: fold, train, swing, coaster, books, light. And many short roads, so that no place repeats another. */
Object.assign(SOFT,{fold:1,plane:1,car:1,swing:1,rail:1,book:1,lit:1});
Object.assign(SFN,{
 fold(s,t){s.t+=t;const c=((s.t+s.ph)%s.per)/s.per,u=c<.16?c/.16:c<.68?1:c<.84?1-(c-.68)/.16:0;s.u=u;s.wn=c>.54&&c<.68;s.w=Math.max(1,s.W*u);s.off=u<.3},
 plane(s,t){const on=P.on&&P.gs==s;if(!s.go){if(on)s.go=1;s.y=s.y0+Math.sin(clock*2+s.ph)*2;return}if(s.go>1){s.bk2-=t;if(s.bk2<=0){s.go=0;s.x=s.x0;s.y=s.y0;s.off=0}return}s.v=Math.min(s.sp,(s.v||20)+90*t);s.x+=s.v*t;const dv=on&&key.d?46:on&&key.u?-6:s.sk;s.y+=dv*t;if(s.x>s.x0+s.L||s.y>s.y0+90){s.go=2;s.off=1;s.bk2=1.2;s.v=0;burst(s.x+20,s.y+4,8,'#FFFFFF')}},
 car(s,t){s.t+=t;const q=((s.t*s.sp+s.ph)%s.L+s.L)%s.L;s.off=q>s.L-26;s.x=s.x0+q;s.y=s.y0+((q/14|0)%2?0:-.6)},
 swing(s,t){s.t+=t;const a=Math.sin(s.t*s.sp+s.ph)*s.am;s.a=a;s.x=s.x0+Math.sin(a)*s.L;s.y=s.y0+(Math.cos(a)-1)*s.L},
 rail(s,t){const on=P.on&&P.gs==s;if(!s.go){if(on){s.go=1;S.pad()}return}if(s.go>1){s.bk2-=t;if(s.bk2<=0){s.go=0;s.q=0;s.x=s.x0;s.y=s.y0;s.off=0}return}s.v=Math.min(s.sp,(s.v||30)+150*t);s.q=(s.q||0)+s.v*t;s.x=s.x0+s.q;s.y=railY(s,s.q);if(s.q>s.L){s.go=2;s.bk2=.8;s.v=0;s.off=1}},
 book(s,t){s.t+=t;const c=((s.t+s.ph)%s.per)/s.per,u=c<.14?ease(c/.14):c<.72?1:c<.86?1-ease((c-.72)/.14):0;s.wn=c>.58&&c<.72;s.u=u;s.x=s.x0+(s.sd>0?0:s.W*(1-u));s.w=Math.max(1,s.W*u);s.off=u<.35},
 lit(s,t){const G=s.G;if(s.i==0){G.t+=t;G.x=G.x0+(.5+.5*Math.sin(G.t*G.sp-1.4))*G.w}const d=Math.abs(s.x+s.w/2-G.x);s.gl=d<G.r?1:Math.max(0,(s.gl||0)-t*1.5);s.off=s.gl<=.12}});
const railY=(s,q)=>{const u=q/s.L;return s.y0+Math.sin(u*Math.PI*s.n)*s.am-Math.sin(u*Math.PI)*s.up+(s.dy||0)*u};
Object.assign(SDR,{
 fold(c,x,y,s){if(s.u<=0){R(c,'#E8D8C0',x,y,3,s.h);return}const n=6,w=s.w/n;for(let i=0;i<n;i++){R(c,i%2?'#F0A888':'#FFF6E4',x+i*w,y+(1-s.u)*(i%2?4:0),w+1,s.h);R(c,i%2?'#D0705C':'#E0C8B8',x+i*w,y+s.h-2+(1-s.u)*(i%2?4:0),w+1,2)}if(s.wn&&(clock*12|0)%2)R(c,'#D0604A',x,y,s.w,1)},
 plane(c,x,y,s){if(s.off)return;for(let j=0;j<9;j++){R(c,'#FFFFFF',x+j*1.5,y-1+j*.2,s.w-j*3.4,1);R(c,j<4?'#E0C8B8':'#C4A4A4',x+j*2,y+j,s.w*.8-j*4,1)}R(c,'#D0705C',x+s.w-7,y-1,7,2);if(s.go==1)for(let i=0;i<3;i++)R(c,'#FFFFFF',x-9-i*8,y+2+i%2*3,6,1)},
 car(c,x,y,s){const q=['#8C4440','#44646C','#94743C','#5C5478'][s.ci%4];if(s.off)return;R(c,'#22242C',x-1,y,s.w+2,s.h+18);R(c,q,x,y+3,s.w,s.h+12);R(c,'#D8C8A8',x-2,y,s.w+4,3);for(let i=6;i<s.w-10;i+=13){R(c,'#22242C',x+i-1,y+6,10,8);R(c,'#FFE0A0',x+i,y+7,8,6)}for(const i of[8,s.w-12])for(let k=0;k<1;k++){disc(c,'#22242C',x+i,y+s.h+18,5);disc(c,'#9C9CA8',x+i,y+s.h+18,3);const a=clock*9;R(c,'#22242C',x+i+Math.cos(a)*2,y+s.h+18+Math.sin(a)*2,1,1)}R(c,'#22242C',x+s.w,y+s.h+8,9,2)},
 swing(c,x,y,s){const X=s.x0+s.w/2-cx,Y=s.y0-s.L-cy;for(const d of[4,s.w-5])penTo(X+(d-s.w/2)*.2,Y,x+d,y,c,m1?'#D98A70':'#8C7C68',1);disc(c,'#4A443C',X,Y,4);disc(c,'#DDA24A',X,Y,2);R(c,'#4A2E3C',x,y,s.w,s.h);R(c,'#E85C5C',x,y,s.w,s.h-2);for(let i=0;i<s.w;i+=8)R(c,'#FFF0D8',x+i,y,4,s.h-2);R(c,'#FFE080',x,y,s.w,1)},
 rail(c,x,y,s){for(let q=0;q<=s.L;q+=2){const X=s.x0+q+s.w/2-cx,Y=railY(s,q)+s.h-cy;if(X<-2||X>W+2)continue;R(c,'#C8A0E0',X,Y+2,2,2);R(c,'#5C4078',X,Y+4,2,1);if(q%14==0)for(let j=Y+5;j<Math.min(VH,Y+90);j+=2)R(c,'#4C3868',X,j,1,1);if(q%22==0)R(c,LPC[(q/22+(clock*4|0))%4],X,Y+5,2,2)}if(s.off)return;R(c,'#22242C',x,y,s.w,s.h+3);R(c,'#E8A848',x+1,y,s.w-2,s.h);R(c,'#FFF0D8',x+1,y,s.w-2,2);R(c,'#8C3C5C',x+4,y+4,s.w-8,3);R(c,'#FFE080',x+s.w-4,y+4,3,3)},
 book(c,x,y,s){const q=['#B84C40','#4C7C84','#C89444','#5C8454','#7C5484'][s.n%5],bx=(s.sd>0?s.x0-10:s.x0+s.W)-cx;R(c,'#30221E',bx,y-7,10,s.h+14);R(c,'#7C5438',bx+1,y-6,8,s.h+12);if(s.u<=.02)return;R(c,'#241A18',x,y,s.w,s.h);R(c,q,x,y,s.w,s.h-1);R(c,'#FFF0D0',x+1,y+3,Math.max(0,s.w-2),s.h-6);R(c,'rgba(255,255,255,.35)',x,y,s.w,1);if(s.w>20)num(c,s.n,x+s.w/2-4,y+s.h+3,s.wn&&(clock*12|0)%2?'#FF8060':'#F6DDA0',2)},
 lit(c,x,y,s){if(s.i==0){const G=s.G,X=G.x-cx,Y=G.y-cy;c.globalAlpha=.13;for(let j=0;j<150;j+=2)R(c,'#FFF0B0',X-G.r*(j/150)-3,Y+j,G.r*2*(j/150)+6,2);c.globalAlpha=1;R(c,'#54505A',X-7,Y-7,14,9);R(c,'#FFFFFF',X-4,Y+1,8,3);for(let i=G.x0;i<G.x0+G.w;i+=9)R(c,'#54505A',i-cx,Y-9,5,2)}if(s.off){for(let i=0;i<s.w;i+=6){R(c,'#6C8084',x+i,y,2,1);R(c,'#6C8084',x+i,y+s.h-1,2,1)}}else{c.globalAlpha=.35+.65*Math.min(1,s.gl);R(c,'#54505A',x,y,s.w,s.h);R(c,'#F0E8D8',x,y,s.w,s.h-2);R(c,'#FFF8D0',x,y,s.w,2);dig(c,1,x+s.w/2-1,y+3,'#54505A');c.globalAlpha=1}}});
const LPC=['#FFE080','#FF8C78','#80E0D0','#F8A0E0'];
const rk_=(dx,dy,w,h)=>so('rock',dx,dy,w,h),st_=(dx,dy,w)=>so('mover',dx,dy,w,8,{ax:0,ay:0,sp:1,ph:0}),V=(a,b)=>sr(b,a)|0,pillar=(w,up)=>{const y=gyy;gyy+=up;f(w);gyy=y};
Object.assign(PC,{
/* paper */
folds(d){lesOnce('fold',-90,'Paper folds back. Run while it is flat');const n=4+(d>4);for(let i=0;i<n;i++)pf('fold',10+i*56,-4-(i%2)*9,44,8,{W:44,per:3.1-d*.05,ph:-i*.42+9,t:0,u:1});arc(16,n*52,9,24,-32);g(n*56+12)},
foldup(d){for(let i=0;i<5;i++)pf('fold',12+i*46,-10-i*17,40,8,{W:40,per:2.9,ph:(i%2)*1.45,t:0,u:1});col(30,5,20,-30);cl(-84);g(246);f(70)},
plane(d){lesOnce('plane',-90,'Step on the paper plane. It flies slowly down');pf('plane',8,-20,50,8,{sp:96+d*2,sk:9,L:380,go:0});for(let i=0;i<3;i++)saw(130+i*84,-46+i*8,0,18,1.6+i*.2,9);arc(60,300,12,16,-40);cl(26);g(400);f(60)},
planes(d){pf('plane',8,-24,48,8,{sp:100,sk:12,L:200,go:0});pf('plane',214,-34,48,8,{sp:110,sk:12,L:210,go:0,ph:2});arc(40,340,12,26,-46);cl(14);g(424);f(60)},
/* train */
train(d){lesOnce('train',-90,'The train goes without a stop. Jump over the low signals');const L=620,n=6;for(let i=0;i<n;i++)pf('car',2,-3,78,8,{L,sp:62+d*2,ph:i*L/n,t:0,ci:i});for(let i=0;i<4;i++)saw(140+i*118,i%2?-52:-13,0,0,1,8);arc(40,540,16,20,-30);g(L-10)},
train2(d){const L=560,n=5;for(let i=0;i<n;i++)pf('car',2,-3-(i%2)*22,66,8,{L,sp:76+d*2,ph:i*L/n,t:0,ci:i+1});laser(180,2.7,0,96);laser(360,2.7,1.2,96);arc(40,480,14,26,-46);g(L-10)},
/* fair */
swings(d){lesOnce('swing',-90,'A swing stops for a moment at each end. Jump there');const n=3+(d>5);for(let i=0;i<n;i++)pf('swing',44+i*104,-4,38,7,{L:104,am:.52,sp:1.35+d*.02,ph:i*1.5,t:0});arc(30,n*100,11,26,-34);g(n*104+34)},
swingup(d){for(let i=0;i<3;i++)pf('swing',40+i*96,-8-i*34,38,7,{L:96,am:.5,sp:1.5,ph:i*2,t:0});col(150,5,18,-60);cl(-88);g(300);f(60)},
coaster(d){lesOnce('coaster',-90,'Get in. Jump over the lamps, not out of the cart');const o={L:520,n:4,am:30,up:34,sp:150+d*3,go:0};pf('rail',4,-10,46,8,o);const s={...o,y0:0};for(const q of[150,290,420])LV.haz.push({k:'saw',x:gx+27+q,y:gyy-10+railY(s,q)-10,x0:gx+27+q,y0:gyy-10+railY(s,q)-10,ax:0,ay:0,sp:1,r:7});for(let q=40;q<500;q+=26)LV.bits.push({x:gx+27+q,y:gyy-34+railY(s,q)});g(540);f(50)},
coaster2(d){const o={L:430,n:3,am:-34,up:10,sp:165,go:0,dy:-60};pf('rail',4,-10,46,8,o);const s={...o,y0:0};for(let q=40;q<420;q+=24)LV.bits.push({x:gx+27+q,y:gyy-32+railY(s,q)});laser(230,2.4,0,150);cl(-58);g(450);f(50)},
/* library */
shelves(d){lesOnce('book',-90,'Books slide out and back. The number turns red before they go');const n=5;for(let i=0;i<n;i++)pf('book',14+i*54,-4-(i%3)*10,40,12,{W:40,sd:i%2?-1:1,per:3.4-d*.05,ph:9-i*.55,t:0,u:1,n:[50,25,37,31,34][i]});arc(20,240,9,26,-36);g(n*54+16)},
shelfup(d){f(60);for(let i=0;i<5;i++)pf('book',i%2?10:52,-26-i*27,42,12,{W:42,sd:i%2?1:-1,per:3.8,ph:(i%2)*1.2,t:0,u:1,n:2**(i+1)});col(52,6,24,-30);f(96);cl(-150);f(100)},
/* light */
lamps(d){lesOnce('lit',-90,'A stone is real only in the light. Follow the lamp');const n=6,G={x:0,x0:gx,w:n*48,sp:.9+d*.02,r:62,t:0,y:gyy-140};for(let i=0;i<n;i++)pf('lit',10+i*48,-4-(i%2)*10,36,9,{i,G,gl:0});arc(16,n*46,10,24,-34);g(n*48+10)},
lamps2(d){const n=5,G={x:0,x0:gx,w:n*50,sp:1.15,r:58,t:1,y:gyy-170};for(let i=0;i<n;i++)pf('lit',12+i*50,-8-i*15,36,9,{i,G,gl:0});cl(-72);g(n*50+10);f(60)},
/* short roads for everybody. V(a, b): a new number every time */
stepdn(d){for(let i=0;i<V(3,5);i++){f(V(44,70));if(d>2&&i%2)spk(-24,14);cl(V(18,34))}rest(60)},
bowl(d){const h=V(60,96);s(120,h);f(30);saw(-15,-24-V(0,14),40,0,1.5+d*.05,11);col(-15,4,16,-60);s(120,-h);en(-20)},
camel(d){for(let i=0;i<3;i++){const h=V(18,48);s(64,-h);en(-4);s(64,h)}},
ledges(d){const n=V(4,6);for(let i=0;i<n;i++){const w=V(44,Math.min(72,56+d*2));g(w);pillar(V(26,40),-V(0,26));if(d>5&&i%2)saw(-14,-46,0,20,2,8)}g(50);arc(-n*80,n*70,8,18,-36)},
plankb(d){const n=V(4,6);for(let i=0;i<n;i++)st_(10+i*62,-3-Math.sin(i/(n-1)*3.14)*-12,46);if(d>1)pend(n*31,98,1.6+d*.04,.95,V(0,6));if(d>6)pend(n*31+80,98,1.9,.9,2);g(n*62+6)},
lowroof(d){f(30);const w=V(150,220);rk_(0,-150,w,104);for(let i=30;i<w-20;i+=62)saw(i,-6,0,d>3?0:0,1,8);line(20,w/22|0,22,-26);f(w);f(40)},
tworoads(d){const w=V(220,300);for(let i=0;i<w/52-1;i++)so('crumb',26+i*52,-34-(i%2)*8,32,8);arc(30,w-50,9,14,-70);spk(60,w-120);f(w);rest(40)},
dropd(d){f(50);cl(V(90,130));col(20,5,18,-20);f(70);en(-30);en(-60)},
pipe(d){pad(-14);s(140,V(80,110));f(40);en(-10);s(130,-V(70,100));r(60,-30);arc(0,110,7,36,-22);g(116);f(60)},
rhythm(d){const n=V(4,6),q=V(40,58);for(let i=0;i<n;i++){const w=V(12,Math.min(34,16+d*2));spk(0,w);f(w+q)}},
sawhall(d){const w=230;rk_(0,-170,w,108);for(let i=0;i<3;i++)saw(40+i*74,-30,0,24,1.7+d*.06+i*.1,10);line(20,9,24,-14);f(w);f(30)},
springs(d){for(let i=0;i<3;i++){g(V(50,76));pillar(26,-i*8);LV.springs.push({x:gx-13,v:V(300,345)})}arc(-190,200,9,60,-60);g(84);f(60)},
arrows(d){vec(40,-30,-34,360);vec(172,-66,-6,350);vec(300,-60,-42,350);if(d>5)saw(236,-96,0,24,1.8,9);arc(40,320,11,54,-60);g(400);f(50)},
cloudup(d){for(let i=0;i<5;i++)so('cloud',14+i*50,-10-i*22,44,9);col(110,4,20,-80);cl(-116);g(270);f(60)},
shuttle(d){so('mover',70,-6,44,8,{ax:62,ay:0,sp:1.1+d*.02,ph:-1.5});so('mover',250,-6,44,8,{ax:62,ay:0,sp:1.1+d*.02,ph:1.5});if(d>3)saw(182,-52,0,28,1.8,9);arc(20,320,10,24,-34);g(366)},
twopend(d){for(let i=0;i<2;i++){f(26);const w=V(76,Math.min(104,84+d*2));pend(w/2,100,1.6+d*.04,1,i*1.7);arc(0,w,5,24);g(w)}f(50)},
updraft(d){for(let i=0;i<3;i++){const h=[90,130,70][i];zone('wind',8,56,h+130,30);col(36,4,20,-20);g(72);pillar(30,-h+40)}cl(-30);f(70)},
upside(d){f(110);portA(-16);cl(-V(130,180));portB(26);f(80);for(let i=0;i<2;i++){f(40);if(i)spk(-26,16);cl(V(40,60))}f(60)},
crumbup(d){for(let i=0;i<5;i++)so('crumb',14+i*44,-10-i*13,30,8);if(d>4)saw(130,-84,0,24,1.8,8);cl(-64);g(238);f(50)},
bigrocks(d){for(let i=0;i<2;i++){g(V(60,92));const u=V(12,34);cl(-u);f(120);en(-40);if(d>3)saw(-90,-12,24,0,1.3,9);cl(u-V(0,10))}f(40)},
tower1(d){f(70);const h=V(70,96);rk_(0,-h,24,h);col(12,4,16,-h-16);f(24);if(d>4)spk(10,26);f(80);en(-20)},
towers2(d){f(60);for(let i=0;i<2;i++){const h=60+i*32;rk_(0,-h,22,h);f(22);spk(4,V(40,60));f(72)}f(50)},
wheelup(d){wheel(98,-46,58,4,.85+d*.02);cl(-70);arc(30,140,8,50,-20);g(200);f(60)},
wheels2(d){wheel(92,-14,50,3,.9);wheel(236,-34,50,3,-.95);arc(20,280,11,50,-50);g(332)},
bitstairs(d){for(let i=0;i<5;i++)bit(12+i*46,-10-i*14,i%2,34);cl(-60);g(244);f(50)},
bitlong(d){for(let i=0;i<7;i++)bit(10+i*46,-5-Math.sin(i)*12,(i>>0)%2,32);arc(20,300,10,24,-38);g(336)},
lasers2(d){for(let i=0;i<3;i++){cl(i%2?22:-22);laser(30,2.5-d*.04,i*.7);f(76)}f(20)},
gearsaw(d){const w=250;for(let i=0;i<4;i++)st_(8+i*62,-6-(i%2)*14,40);for(let i=0;i<3;i++)saw(58+i*62,-4,0,38,1.5+i*.2+d*.03,9);g(w+4)},
slide(d){pad(-6);r(150,V(70,100));if(d>2)spk(-40,16);r(150,V(40,70));en(-20,'hog');f(50)},
hang(d){f(40);const n=3;for(let i=0;i<n;i++)rk_(20+i*92,-126,30,96-V(0,14));for(let i=0;i<n;i++)pf('swing',26+i*92,-6,36,7,{L:84,am:.4,sp:1.5,ph:i*2.2,t:0});g(n*92+10)},
fishrun(d){for(let i=0;i<4;i++){st_(12+i*76,-6-(i%2)*8,40);if(i<3)leap(68+i*76,i*.55,70+d*3)}arc(16,280,9,24,-36);g(312)},
shaft(d){const h=V(96,170);f(110);rk_(-74,-h-48,28,h);col(-24,h/22|0,20,-34);cl(-h);rest(70)},
cliff(d){const h=V(90,150);f(90);rk_(-58,-h-46,24,h);col(-20,h/24|0,20,-34);cl(-h);f(50);en(-20);s(V(90,150),V(30,60))},
crossing(d){for(let i=0;i<3;i++){press2(30,30,2.3-d*.04,i*.8);f(56);spk(0,16+d);f(50)}},
gapsaws(d){for(let i=0;i<3;i++){const w=V(58,84);saw(w/2,-6,0,44,1.7+d*.04+i*.15,9);arc(0,w,3,30);g(w);f(V(36,56))}},
pushwind(d){belt(0,V(180,260),-(46+d*3));for(let i=0;i<3;i++)spk(50+i*62,14);f(260)},
geyrow(d){for(let i=0;i<4;i++){gey(26,2.5-d*.04,i*.6,96);f(56)}},
fallrocks(d){const w=260;for(let i=0;i<5;i++)so('crumb',10+i*50,-4+(i%2)*6,34,8);pend(80,110,1.5,1,0);pend(190,110,1.5,1,1.6);g(w)},
overunder(d){const w=240;st_(40,-34,50);st_(130,-58,60);saw(110,-12,60,0,1.3+d*.04,10);arc(50,140,7,12,-80);f(w);en(-20)},
valley(d){s(90,V(40,70));en(-10);cl(-V(30,50));f(56);s(80,V(30,50));en(-10);cl(-V(30,52));f(60)},
crest(d){s(150,-V(60,100));f(30);en(0);g(V(60,90));f(30);s(130,V(50,80));},
fight2(d){amb(300,[ENL[V(0,ENL.length)],ENL[V(0,ENL.length)],...(d>4?[ENL[0]]:[])],[ENL[V(0,ENL.length)],ENL[V(0,ENL.length)]],...(d>6?[[ENL[1%ENL.length],ENL[0],ENL[V(0,ENL.length)]]]:[]))},
fight3(d){const w=360;st_(110,-42,60);st_(210,-60,60);amb(w,[ENL[V(0,ENL.length)],ENL[V(0,ENL.length)],ENL[V(0,ENL.length)]],[ENL[V(0,ENL.length)],ENL[V(0,ENL.length)]])}});
/* what lies between two pieces: never the same twice in a row */
let LKn=-1;const LINK=[()=>rest(V(66,104)),()=>{s(80,-V(16,40));rest(40)},()=>{s(80,V(16,44));rest(40)},()=>{f(40);cl(-V(14,34));rest(V(46,70))},()=>{f(40);cl(V(14,38));rest(V(46,70))},()=>{const h=V(14,34);s(50,-h);s(50,h);f(20)},()=>{const h=V(14,34);s(56,h);s(50,-h);f(20)},()=>{f(34);cl(-20);f(38);cl(-20);rest(44)},()=>{r(74,-V(20,44));f(40)},()=>{r(80,V(20,46));f(36)},()=>{f(36);g(V(30,46));rest(50)},()=>{f(50);rk_(-16,-15,22,15);rest(66)},()=>{rest(90);st_(-70,-40,46);line(-62,3,14,-54)},()=>{for(let i=0;i<3;i++)s(36,i%2?V(8,18):-V(8,18));f(20)},()=>{f(28);cl(V(20,40));f(44);cl(-V(20,36));rest(50)}];
const UPL=[1,3,7,8],DNL=[2,4,9,14];
function link(sh,k){let c=sh=='up'?(sr()<.62?UPL:null):sh=='down'?(sr()<.62?DNL:null):sh=='wave'?[1,2,5,6,13]:sh=='step'?[3,4,7,14,11]:sh=='flat'?[0,5,11,12,13]:null;if(gyy<330)c=DNL;if(gyy>500)c=UPL;let i,n=0;do{i=c?c[V(0,c.length)]:V(0,LINK.length)}while(i==LKn&&n++<5);LKn=i;LINK[i]()}
/* the road: a list of words. ? takes a short road that was used the least in the whole game */
const MIND={swings:3,swingup:5,sawhall:4,lasers2:4,gearsaw:5,geyrow:5,fallrocks:4,crossing:4,twopend:3,plankb:1,gapsaws:3,springspike:4,crumbsaw:4,cantor:4,sawjump:5,laser:4,press:3,wheels2:3,arrows:3,updraft:3,vec2:6,spikefield:3,gauntlet:5,hang:4,towers2:4,pendgap:4,fight3:2,shuttle:1.5,towers:3,tunnel:4,lowroof:1.5,pushwind:3,wind:3,bitlong:2,bits:1,bitstairs:2,cloudup:1.5,portal:1.5,upside:2,expo:1.5,rhythm:1,ride:4,springs:1.5},
 POOL=['stepdn','bowl','camel','ledges','plankb','lowroof','tworoads','dropd','pipe','rhythm','sawhall','springs','arrows','cloudup','shuttle','twopend','updraft','upside','crumbup','bigrocks','tower1','towers2','wheelup','wheels2','bitstairs','bitlong','lasers2','gearsaw','slide','hang','fishrun','crossing','gapsaws','pushwind','fallrocks','overunder','valley','crest','steps','isles','spikes','spikefield','saws','sawjump','press','laser','crumb','crumbsaw','wheel','shaft','springspike','vec','vec2','wind','mover','ride','portal','stone','cliff','tunnel','towers','expo','cantor','pendgap','long','hills'],USED={};
let lastP=[[],[]];
function words(list,d,sd){let q=sd*7919+13;const rn=()=>(q=q*16807%2147483647)/2147483647,own=[];const out=list.split(' ').map(w=>{if(w[0]!='?')return w;const c=POOL.filter(p=>(MIND[p]||0)<=d+.3&&!own.includes(p)&&!list.split(' ').includes(p)&&!lastP.some(l=>l.includes(p))),m=Math.min(...c.map(p=>USED[p]||0)),b=c.filter(p=>(USED[p]||0)==m),p=b[rn()*b.length|0];USED[p]=(USED[p]||0)+1;own.push(p);return p});lastP=[lastP[1],own];return out}
const road35=(d,W_,sh,o={})=>()=>{DD=d;hh=o.hh||0;LKn=-1;rest(o.st||150);let k=0;const deep={long:570,slide:540,pipe:600,dropd:560,stepdn:560,bowl:600,upside:640,valley:640},high={shaft:1,cliff:1,cloudup:1,upside:1,portal:1,shelfup:1,updraft:1,expo:1,rooms:1,wind:1,swingup:1,foldup:1};
 for(const w of W_){if(w=='ck'){f(40);ck(-20);f(20);continue}if(w=='heart'){it('heart',-30,-18);continue}
  if(gyy>(deep[w]||690)){spg(-14);cl(-104);rest(60);if(gyy>560){spg(-14);cl(-104);rest(50)}}if(gyy<(high[w]?330:235)){r(170,100);f(30);if(gyy<300&&high[w]){r(140,90);f(20)}}
  PC[w](d+k*.1);link(sh,k);if(!/fight|meet|boss|gift/.test(w)&&sr()<.2+d*.035){f(46);en(-30)}k++}if(o.end)o.end()};
