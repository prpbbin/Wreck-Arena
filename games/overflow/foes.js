/* Enemies: each one has its own idea. */
const CROW=[['..kk......','.kkkk.....','ykekkk....','..kkkkkk..','..kkkkkkkk','...kkkkk..','....k.k...','....k.k...'],['......kk..','..kk.kkk..','.kkkkkkk..','ykekkkkk..','..kkkkkkkk','....kkkk..','..........','..........'],['..kk......','.kkkk.....','ykekkkkkkk','..kkkkkk..','...kkkkk..','....kkkk..','.....kkk..','......k...'],['..........','kkk.......','.kkkk..kk.','..kkkkkkkk','...kkkkek.','....kkkkky','......kk..','..........']];
const CROWS=[['...kk...','.kk.kkk.','ykekkkk.','..kkkkkk','...kkk..'],['.kk.....','ykekkkkk','..kkkkk.','...kkk..','....k...']];
const HOG=[['....qqqqq...','..qqdqqdqq..','.qqdqqdqqdq.','.qqqdqqdqqqq','eennqqqqqqqq','nnnnnqqqqqq.','.nnnnnnnnnn.','..n..n..n.n.'],['....qqqqq...','..qqdqqdqq..','.qqdqqdqqdq.','.qqqdqqdqqqq','eennqqqqqqqq','nnnnnqqqqqq.','.nnnnnnnnnn.','...n.n.n..n.'],['..n..n.n..n.','.nnnnnnnnnn.','xxnnnnnnnnnq','xxnnnnnnnnqq','.qnnnnnnnqqq','.qqqqdqqdqq.','..qdqqdqqq..','...qqqqqq...']];
const SCARE=['.....aaaa.....','....aaaaaa....','..aaaaaaaaaa..','....tttttt....','....tkttkt....','....tttttt....','.....tkkt.....','y..cccccccc..y','yycccccccccccy','y..cccmmccc..y','....cmccmc....','....cccccc....','....cmccmc....','....cccccc....','....c.cc.c....','......vv......','......vv......','......vv......','......vv......','......vv......','......vv......','......vv......'];
const GOAT=[['.hh.............','hh.h............','.hwww...........','.wkwww..........','wwwwwwwwwwwww.w.','.wwwwwwwwwwwwww.','.gwwwwwwwwwwww..','.g..wwwwwwwwww..','....wwwggwwwww..','....ww....www...','....gg....gg....','....gg....gg....','....kk....kk....'],['.hh.............','hh.h............','.hwww...........','.wkwww..........','wwwwwwwwwwwww.w.','.wwwwwwwwwwwwww.','.gwwwwwwwwwwww..','.g..wwwwwwwwww..','....wwwggwwwww..','...ww......www..','..gg........gg..','.gg..........gg.','.kk..........kk.'],['................','................','..hhh...........','.h.hwwwwwwwww.w.','hhwwwwwwwwwwwww.','.wkwwwwwwwwwww..','wwwwwwwwwwwwww..','.gwwwwwwwwwwww..','..g.wwwggwwwww..','...ww......www..','..gg........gg..','.gg..........gg.','.kk..........kk.']];
const EN={crow:{k:'#2B2D33',e:'#E9C79C',y:'#8C7440'},hog:{q:'#6B5442',d:'#8B7055',n:'#C9A67E',e:'#2A211C',x:'#2A211C'},scare:{a:'#8A6B3C',t:'#D9BC85',k:'#3B2C20',c:'#7B4F43',m:'#9A6A55',y:'#CDA85B',v:'#5C4534'},goat:{h:'#8B7B5E',w:'#D9D3C4',k:'#2A2522',g:'#A59C8A'},stack:{a:'#8C8574',b:'#A8A08B',c:'#6E6859',k:'#2A2522',e:'#E9C79C'}};
const RU={crow:{k:'#B8483A',e:'#F0E8D6',y:'#DDA24A'},hog:{q:'#B8483A',d:'#7E3027',n:'#D98A70',e:'#F0E8D6',x:'#F0E8D6'},scare:{a:'#8E362B',t:'#D98A70',k:'#171D1F',c:'#B8483A',m:'#7E3027',y:'#D98A70',v:'#7E3027'},goat:{h:'#F0C67C',w:'#B8483A',k:'#F0E8D6',g:'#7E3027'},stack:{a:'#B8483A',b:'#D98A70',c:'#7E3027',k:'#171D1F',e:'#F0E8D6'}};
const SZ={crow:[10,8,2],mini:[8,5,1],hog:[10,8,3],scare:[12,22,6],goat:[14,13,5],stack:[12,8,4],slime:[14,10,3],bat:[10,7,1],fish:[12,11,2],comp:[10,12,4],tent:[10,40,4]};
const sizeSlime=e=>{e.w=6+e.n*9;e.h=5+e.n*6.4|0;e.hp=e.hp0=e.boss?[0,2.5,6,13,23,34][e.n]:e.n*2};
const BAT=[['k........k','kk..kk..kk','kkkkekkekk','.kkkkkkkk.','..k.kk.k..','....kk....','..........'],['..........','....kk....','..kkekke..','.kkkkkkkk.','kkkkkkkkkk','kk..kk..kk','k........k']];
const mkFoe=(k,x,o={})=>({k,x,y:0,w:SZ[k][0],h:SZ[k][1],hp:SZ[k][2],vx:0,vy:0,dir:-1,t:rnd(3),st:0,c:0,hurt:0,ice:0,fling:0,n:4,...o});
function foeStep(e,dt,P,W){
 e.hurt-=dt;const px=P.x+4,py=P.y+7,ex=e.x+e.w/2,ey=e.y+e.h/2,d=px-ex,ad=Math.abs(d);if(ad>W*.62+30&&!e.fling)return;
 if(e.ice>0){e.ice-=dt;return}e.t+=dt;e.c-=dt;
 if(e.fling>0){e.fling-=dt;e.vy+=420*dt;e.x+=e.vx*dt;if(e.vy>0&&moveY(e,e.vy*dt)){const q=e.fd||0;e.fling=0;e.fd=0;e.vx=0;e.vy=0;if(q)harm(e,q);jolt(3,.04);if(e.k=='hog'){e.st=3;e.c=1.6}}else if(e.vy<=0)e.y+=e.vy*dt;if(e.y>gyAt(e.x)+130)e.dead=1;return}
 const fall=()=>{e.vy=Math.min(300,e.vy+520*dt);e.on=moveY(e,e.vy*dt);if(e.on)e.vy=0;if(e.y>gyAt(e.x)+130)e.dead=1},edge=()=>{const c=clamp(e.x+(e.dir>0?e.w+4:-4)|0,0,LW-1);return e.on&&gh[c]>e.y+e.h+12};
 if(e.k=='crow'||e.k=='mini'){const m=e.k=='mini';
  if(e.st==0){if(ad<130&&Math.abs(py-ey)<130){e.st=1;e.c=m?.5:rnd(1.1,.6);AU.S.crow()}}
  if(e.st==1){e.dir=sgn(d);const tx=px-e.dir*(m?40:64),ty=py-52+Math.sin(e.t*3)*9;e.vx+=clamp((tx-ex)/30,-1,1)*260*dt;e.vy+=clamp((ty-ey)/24,-1,1)*260*dt;e.vx*=1-2.2*dt;e.vy*=1-2.6*dt;if(e.c<=0){e.st=2;e.c=.42;AU.S.warn()}}
  else if(e.st==2){e.vx*=1-6*dt;e.vy=lerp(e.vy,-26,6*dt);e.warn=1;if(e.c<=0){e.warn=0;e.st=3;e.c=.62;const a=Math.atan2(py+4-ey,d),v=m?170:215;e.vx=Math.cos(a)*v;e.vy=Math.sin(a)*v}}
  else if(e.st==3){e.vy-=250*dt;if(e.c<=0){e.st=1;e.c=m?1.1:rnd(1.7,1.1)}}
  if(e.st){e.x+=e.vx*dt;e.y+=e.vy*dt;const G=gyAt(e.x+e.w/2)-e.h-2;if(e.y>G){e.y=G;e.vy=-90}}}
 if(e.k=='slime'){fall();if(e.on&&!e.was){e.sq=-.3;e.vx=0;if(e.n>3){jolt(4);AU.S.boom();if(e.boss)for(const s of[-1,1])shoot({x:ex+s*e.w*.4,y:e.y+e.h,vx:s*130,k:'shock',t:1.3,r:4})}else if(e.n>1)AU.S.land(.5)}e.was=e.on;e.sq=(e.sq||0)*(1-7*dt);
  if(e.on){if(e.c<=0){e.dir=sgn(d);e.c=e.boss?rnd(1.1,.55):rnd(1.7,.9);e.vy=-(165+e.n*24);e.vx=e.dir*(e.boss?rnd(120,60):70);e.on=0}}else if(moveX(e,e.vx*dt))e.vx*=-.6;if(e.boss)e.x=clamp(e.x,A0+3,A1-e.w-3)}
 if(e.k=='tent'){e.up=lerp(e.up||0,e.c>0?.12:1,7*dt);if(e.t>(e.life=e.life||e.t+6))e.dead=1;return}
 if(e.k=='bat'){if(!e.st){if(ad<120){e.st=1;e.by=e.y;e.dir=sgn(d);e.c=.35;AU.S.crow()}}else{e.vx=lerp(e.vx,e.dir*96,3*dt);e.by=lerp(e.by,py-8,1.1*dt);e.x+=e.vx*dt;e.y=e.by+Math.sin(e.t*7)*13;if(Math.abs(d)>150)e.dir=sgn(d)}}
 if(e.k=='fish'){e.y0=e.y0??e.y;e.big=lerp(e.big||0,e.st?1:0,9*dt);e.y=e.y0+Math.sin(e.t*1.8)*16;e.x+=sgn(Math.sin(e.t*.5))*12*dt;if(!e.st&&Math.hypot(d,py-ey)<58&&e.c<=0){e.st=1;e.c=1.5;AU.S.roll()}else if(e.st&&e.c<=0){e.st=0;e.c=1.3}}
 if(e.k=='comp'){fall();e.a=(e.a||0)+dt*2.5*(e.dir||1);const L=44,ax=ex+Math.cos(e.a)*L,ay=e.y+2+Math.sin(e.a)*L*.9;for(let i=2;i<=5;i++)if(Math.hypot(lerp(ex,ax,i/5)-px,lerp(e.y+2,ay,i/5)-py)<8){ouch(ex);break}}
 if(e.k=='hog'){fall();
  if(e.st==0){e.vx=lerp(e.vx,e.dir*22,6*dt);if(edge())e.dir*=-1;if(moveX(e,e.vx*dt))e.dir*=-1;if(ad<125&&Math.abs(py-ey)<46&&e.on&&e.c<=0){e.st=1;e.c=.45;e.dir=sgn(d);AU.S.warn()}}
  else if(e.st==1){e.vx=0;e.warn=1;if(e.on&&e.c<.3&&!e.hop){e.vy=-90;e.hop=1}if(e.c<=0){e.warn=0;e.hop=0;e.st=2;e.c=2;e.vx=e.dir*60;AU.S.roll()}}
  else if(e.st==2){const c=clamp(e.x+e.w/2|0,4,LW-5),sl=gh[c+3]<PIT&&gh[c-3]<PIT?(gh[c+3]-gh[c-3])/6:0;e.vx=clamp(e.vx+(e.dir*190+sl*330)*dt,-215,215);if(moveX(e,e.vx*dt)){e.st=3;e.c=1.5;e.vx=0;jolt(2,0);AU.S.land(1)}else if(e.c<=0){e.st=3;e.c=1.3}}
  else{e.vx*=1-5*dt;moveX(e,e.vx*dt);if(e.c<=0){e.st=0;e.c=.8;e.dir=sgn(d)}}}
 if(e.k=='goat'){fall();
  if(e.st==0){e.dir=sgn(d);e.vx*=1-8*dt;moveX(e,e.vx*dt);if(ad<140&&Math.abs(py-ey)<60&&e.on&&e.c<=0){e.st=1;e.c=.6;AU.S.goat()}}
  else if(e.st==1){e.warn=1;e.vx=-e.dir*24;moveX(e,e.vx*dt);if(e.c<=0){e.warn=0;e.st=2;e.c=1.15;e.vx=e.dir*215}}
  else if(e.st==2){if(edge()&&e.on){e.vy=-190;e.on=0}if(moveX(e,e.vx*dt)){e.st=3;e.c=1.7;e.vx=-e.dir*50;e.vy=-90;jolt(5,.04);AU.S.boom();burst(ex+e.dir*8,ey,8,'#A8A08B')}else if(e.c<=0){e.st=0;e.c=1.1}if(Math.random()<.5)puff(ex-e.dir*6,e.y+e.h)}
  else{e.vx*=1-4*dt;moveX(e,e.vx*dt);if(e.c<=0){e.st=0;e.c=.5}}}
 if(e.k=='stack'){e.h=8+e.n*7;const by=e.y;fall();e.dir=sgn(d);
  if(ad<190&&e.c<=0){if(e.n>0&&e.go!=2){if(!e.go){e.go=1;e.c=.4;e.warn=1}else{e.warn=0;e.go=0;e.n--;e.y+=7;const T=.85,tx=clamp(d+P.vx*.45,-190,190);shoot({x:ex,y:e.y-4,vx:tx/T,vy:(py-e.y)/T-.5*380*T,g:380,k:'stone',r:4,t:3});AU.S.shot();e.c=1.25;e.push=1.6}}else{e.c=1}}
  e.push=(e.push??1.6)-dt;if(e.push<=0){e.push=2.1;if(e.n<4){e.n++;e.y-=7;burst(ex,e.y+3,4,'#A8A08B')}}}
 if(e.k=='scare'){fall();if(ad<170){e.cd=(e.cd??1)-dt;e.warn=e.cd<.6&&e.cd>0;if(e.cd<=0){if(!e.zone){e.zone=2.2;N9()}e.zone-=dt;if(e.zone<=0){e.zone=0;e.cd=1.9;shoot({x:ex,y:e.y+2,vx:sgn(d)*190,vy:0,k:'hat',t:2,home:e,r:4});AU.S.shot()}}}else e.zone=0;
  if(e.zone>0){if(ad<44&&P.y>e.y-150&&P.y<e.y+30){P.vy=Math.max(P.vy-1150*dt,-190);P.on=0;P.co=0;P.air=1}if(Math.random()<.6)fxs.push({x:ex+rnd(44,-44),y:e.y+e.h-2,vx:0,vy:-rnd(150,90),t:1,col:'#97A05C',n:-1,g:0})}}
 e.warn=e.warn&&(e.st==1||e.st==2&&(e.k=='crow'||e.k=='mini')||e.go||e.k=='scare');
}
const N9=()=>AU.S.sin();
function foeDraw(c,e,x,y,m,t){
 const K=e.k=='mini'||e.k=='bat'?'crow':EN[e.k]?e.k:'hog',w=(e.warn&&(t*16|0)%2)||e.hurt>0,P0=e.gold?{k:'#B8862B',e:'#FFFFFF',y:'#FFF0B0',q:'#D9A93C',d:'#FFF0B0',n:'#F6DDA0',x:'#7A5228',a:'#D9A93C',t:'#FFF0B0',c:'#B8862B',m:'#F6DDA0',v:'#8A6236',h:'#FFF0B0',w:'#E9BE55',g:'#B8862B',b:'#FFF0B0'}:(m?RU:EN)[K],pal=w?Object.fromEntries(Object.keys(P0).map(k=>[k,'#F0E8D6'])):e.ice>0?Object.fromEntries(Object.keys(P0).map((k,i)=>[k,i%2?'#C9DCE2':'#8FB2BE'])):P0,v=e.fling>0,fl=e.dir>0;
 if(e.k=='crow')spr(c,CROW[e.st==0?0:e.st==3?3:1+((e.t*(e.st==2?16:9)|0)%2)],x,y,pal,e.st==3?!fl:fl,v);
 if(e.k=='mini')spr(c,CROWS[(e.t*13|0)%2],x,y,pal,fl,v);
 if(e.k=='hog'){if(e.st==2||(e.st==1&&!e.on)){disc(c,pal.q,x+5,y+3,5);for(let i=0;i<7;i++){const a=e.t*(e.st==2?14:0)*e.dir+i*.9;R(c,pal.d,x+5+Math.cos(a)*5.4,y+3+Math.sin(a)*5.4,2,2)}}else spr(c,HOG[e.st==3?2:(e.t*6|0)%2],x-1,y,pal,fl,v)}
 if(e.k=='goat')spr(c,GOAT[e.st==2?1+((e.t*12|0)%2&&1):e.st==1?2:0],x-1,y,pal,fl,v||e.st==3&&0);
 if(e.k=='slime')slimeDraw(c,e,x,y,m,t);
 if(e.k=='tent'){const u=e.up||0,q=w?'#FFFFFF':m?'#B8483A':'#845E86';for(let j=0;j<40*u;j++){const X=x+5+Math.sin(t*4+j*.13+e.hx)*j*.16,v=5-j*.09;R(c,q,X-v,y+40-j,v*2,1);if(j%6<2)R(c,m?'#F0A48E':'#C9A0C4',X+v-2,y+40-j,2,1)}}
 if(e.k=='bat')e.st?spr(c,BAT[(e.t*11|0)%2],x,y,pal,0,v):(R(c,pal.k,x+2,y-1,6,7),R(c,pal.k,x+1,y-3,2,3),R(c,pal.k,x+7,y-3,2,3),R(c,pal.e,x+3,y+3,1,1),R(c,pal.e,x+6,y+3,1,1));
 if(e.k=='fish'){const q=e.big||0,r=5+q*5|0,X=x+6,Y=y+6;disc(c,w?BONE:e.ice>0?'#C9DCE2':m?'#7E3027':'#C08A4A',X,Y,r);disc(c,w?BONE:e.ice>0?'#8FB2BE':m?'#B8483A':'#E3B36A',X,Y-1,r-1);if(q>.3)for(let i=0;i<9;i++){const a=i*.698+.2;R(c,m?BONE:'#7A5228',X+Math.cos(a)*(r+2)-1,Y+Math.sin(a)*(r+2)-1,2,2)}R(c,'#22262A',X+(fl?1:-3),Y-2,2,3);R(c,m?O_:'#C08A4A',X+(fl?-r-4:r+1),Y-2+Math.sin(t*9)*1.5,4,4)}
 if(e.k=='comp'){const X=x+5,Y=y+2,A=e.a||0,q=w?'#B8483A':m?'#D98A70':'#E8E2D2';c.globalAlpha=.35;for(let i=0;i<40;i++){const a=A-i*.06*(e.dir||1);R(c,q,X+Math.cos(a)*44,Y+Math.sin(a)*40,1,1)}c.globalAlpha=1;for(let i=0;i<44;i++)R(c,i>38?'#B8483A':q,X+Math.cos(A)*i,Y+Math.sin(A)*i*.9,2,2);for(let i=0;i<11;i++){R(c,q,X-i*.45,Y+i,1,1);R(c,q,X+i*.45,Y+i,1,1)}disc(c,q,X,Y,4);disc(c,INKC,X,Y,2)}
 if(e.k=='scare'){spr(c,SCARE,x-1,y,pal,0,v);if(e.zone>0||e.warn)for(let k=0;k<14;k++){const h=((k*37-t*(e.zone>0?130:0))%150+150)%150;R(c,m?'#B8483A':'#97A05C',x+6-44+k*6.6,y+20-(150-h),1,e.zone>0?7:2)}}
 if(e.k=='stack'){const wob=Math.sin(e.t*4);for(let i=0;i<=e.n;i++){const yy=y+e.h-8-i*7,xx=x+Math.round(wob*i*.4),top=i==e.n;R(c,i%2?pal.a:pal.b,xx+(top?1:0),yy,top?10:12,7);R(c,pal.c,xx+(top?1:0),yy+6,top?10:12,1);if(top){R(c,pal.k,xx+(fl?5:2),yy+2,2,3);R(c,pal.k,xx+(fl?9:6),yy+2,2,3)}else if(m)dig(c,i,xx+5,yy+1,'#F0E8D6')}}
}
