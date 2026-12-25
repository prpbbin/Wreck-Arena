/* Drawing: the normal world, and the same world as a matrix of numbers. */
const gc=$('game'),ox=gc.getContext('2d');let ac,acC,sh,shC,ovC,ovx,ovI,ov32,rot=false,VW=0,VHH=0,cx=0,cy=0,m1=false;const O='#DDA24A',BONE='#F0E8D6';
let PL=0,PR=0;const padR=()=>Math.round(PR/VW*W),padL=()=>Math.round(PL/VW*W);
function size(){
 /* INS: edges covered by a notch or by Telegram's buttons; zero in a plain page. The picture still fills the whole screen,
    only buttons and hearts step aside: by PL on the left and PR on the right, in page pixels. FULLH: the real height where the phone reports less */
 const iw=innerWidth,ih=innerHeight<innerWidth?innerHeight:window.FULLH||innerHeight;rot=ih>iw;const I=window.INS||{t:0,r:0,b:0,l:0};PL=rot?I.t:I.l;PR=rot?I.b:I.r;const oy=rot?0:I.t;VW=rot?ih:iw;VHH=rot?iw:ih-oy;$('app').style.setProperty('--pl',PL+'px');$('app').style.setProperty('--pr',PR+'px');Object.assign($('app').style,{width:VW+'px',height:VHH+'px',left:rot?iw+'px':'0',top:oy+'px',transform:rot?'rotate(90deg)':'none'});
 W=clamp(Math.round(VH*VW/VHH/2)*2,240,440);gc.width=W*2;gc.height=VH*2;ox.imageSmoothingEnabled=false;[acC,ac]=mk(W,VH);[shC,sh]=mk(W,VH);[ovC,ovx]=mk(W*2,VH*2);ovI=ovx.createImageData(W*2,VH*2);ov32=new Uint32Array(ovI.data.buffer);if(window.layout)layout();
}
const night=()=>TH.night*(1-dawn);
function catPose(){
 const p=P,big=p.K>1.6;let a='idle',ph=p.an,k=0;const v=Math.abs(p.vx);
 if(p.roll){a='roll';ph=clock*(8+v*.07)*1}else if(p.dive)a='dive';else if(p.dT>0)a='dash';else if(p.aT>0&&!p.w0){a='hit';k=p.cb}else if(p.wr>0&&!p.on){a='wrun';ph=clock*26}else if(p.ws)a='wall';else if(!p.on)a=p.vy<20?'up':'down';else if(key.d&&v<20)a='duck';else if(p.idle>7)a='duck';else if((key.r-key.l)*p.vx<-40)a='skid';else if(v>14)a='run';
 return{pose:a,ph,k,big:v>200,dir:p.ws&&a=='wall'?p.ws:p.dir,lean:a=='run'?clamp(v/60,0,3.6):a=='dash'?5:a=='skid'?-3:a=='up'?1:0,breath:(clock*1.6|0)%2,blink:p.blink<0||p.idle>7,K:p.K,t:clock};
}
function drawCat(c){
 const p=P;if(has('mutex')&&!(p.mt>0)){c.globalAlpha=.55;for(let i=0;i<22;i++){const a=i*.2856+clock;R(c,'#8FD0C6',p.x+4-cx+Math.cos(a)*12,p.y+7-cy+Math.sin(a)*13,1,1)}c.globalAlpha=1}if(p.inv>0&&p.inv<1.15&&(p.inv*20|0)%2&&mode=='play'&&!(sup&&sup.k==3))return;const o=catPose(),x=p.x+4-cx,y=p.y+p.h-cy+1;
 let q=sq;if(!p.on&&!p.roll&&p.dT<=0)q+=clamp(Math.abs(p.vy)/1500,0,.16);if(p.dT>0)q-=.12;o.qy=1+q;o.qx=1-q*.75;o.mat=m1;o.rim=m1?0:.25+night()*.6;
 if(!p.roll&&p.K<1.5)o.tail=tail.map(t=>[t[0]-p.x-4,t[1]-p.y-p.h]);else if(p.K>=1.5)o.tail=tail.map((t,i)=>[-p.dir*(4+i*1.9),-6-i*.7+Math.sin(clock*4+i*.6)*1.4]);
 if(p.xr>0){c.globalAlpha=.3;o.mat=1;catDraw(c,x,y,o);c.globalAlpha=1;for(let i=0;i<9;i++)dig(c,(i*3+clock*9|0)%2,x-9+(i*7)%18,y-16+(i*5+clock*20)%18,'#7FE6B8')}else catDraw(c,x,y,o);
}
function drawBoss(c){
 const b=B;const j=b.st=='roll'&&!b.go||b.st=='slam'&&!b.go?rnd(3,-1.5):0,x=Math.round(b.x-cx+j),y=Math.round(b.y-cy),r=b.r,h=b.hurt>0,dz=b.open>0&&b.on;
 if(!m1){disc(c,h?'#FFFFFF':'#A9ABA2',x,y,r);disc(c,h?'#FFFFFF':'#DAD7C6',x-1,y-1,r-2);for(let k=0;k<8;k++){const a=k*2.4+b.a,q=5+(k*7)%16;disc(c,'#B9B8A8',x+Math.cos(a)*q,y+Math.sin(a)*q,2+k%3);disc(c,'#C9C7B6',x+Math.cos(a)*q+1,y+Math.sin(a)*q+1,1+k%3)}}
 else{disc(c,h?BONE:'#7E3027',x,y,r);disc(c,INKC,x,y,r-10);for(let ring=0;ring<2;ring++){const n=26-ring*7;for(let k=0;k<n;k++){const a=k/n*6.283+b.a*(ring?-1.4:1),q=r-4-ring*6;dig(c,0,x+Math.cos(a)*q-1,y+Math.sin(a)*q-2,dz?O:ring?'#B8483A':'#F0A48E')}}}
 const ex=clamp((P.x-b.x)*.04,-4,4),ey=clamp((P.y-b.y)*.04,-3,4),E=m1?BONE:'#2B2D33';
 if(dz){for(const s of[-1,1]){for(let k=-2;k<=2;k++){R(c,E,x+s*7+k,y-3+k,2,1);R(c,E,x+s*7+k,y-3-k,2,1)}}for(let k=0;k<3;k++){const a=clock*5+k*2.1;R(c,O,x+Math.cos(a)*18,y-r-5+Math.sin(a)*3,3,3)}R(c,E,x-4,y+9,8,3)}
 else{for(const s of[-1,1]){R(c,E,x+s*7-2+ex,y-6+ey,4,7);R(c,E,x+s*7-(s<0?4:1)+ex,y-9+ey+(s<0?0:0),5,2)}R(c,E,x-6+ex,y+7+ey,12,2);R(c,E,x-4+ex,y+9+ey,8,b.st=='rest'?1:3)}
 if(b.st=='charge'&&!b.go&&(clock*14|0)%2)R(c,'#B8483A',0,y-1,W,2);
}
function actors(c,now){
 c.clearRect(0,0,W,VH);const px=P.x+4-cx,py=P.y+7-cy;
 for(const s of springs){const x=s.x-cx,y=s.y-cy;if(x<-20||x>W+20)continue;const u=s.t>0?5:0;R(c,'#D8CDB4',x-3,y-7-u,6,8+u);disc(c,m1?O:'#A5533F',x,y-8-u,8);R(c,m1?INKC:'#8F4F3D',x-8,y-8-u,17,1);c.clearRect(x-9,y-7-u,6,9);c.clearRect(x+3,y-7-u,7,9);R(c,BONE,x-4,y-13-u,2,2);R(c,BONE,x+2,y-12-u,3,2)}
 for(const s of LV.pads){const x=s.x-cx,y=gyAt(s.x)-cy;if(x<-30||x>W+30)continue;for(let i=0;i<3;i++){const on=((clock*9|0)+3-i)%3==0,X=x-12+i*9;for(let k=0;k<4;k++)R(c,on?BONE:O,X+(s.d>0?k:-k),y-9+k,2,1),R(c,on?BONE:O,X+(s.d>0?k:-k),y-2-k,2,1)}}
 for(const z of LV.zones){const x=z.x-cx,y0=z.y0-cy,h=z.y1-z.y0;if(x>W||x+z.w<0)continue;const w=z.k=='wind',l=z.k=='lift';if(w||l)for(let i=0;i<z.w/5;i++){const y=((i*67-clock*(150+i%4*30))%h+h)%h,X=x+3+i*5+Math.sin(clock*3+i)*2;R(c,l?O:m1?O:'#F2F6F2',X,y0+y,1,8+i%3*4)}if(z.k=='belt'){for(let i=0;i<z.w;i+=11){const X=x+((i+clock*z.v)%z.w+z.w)%z.w,y=gyAt(z.x+4)-cy;for(let q=0;q<3;q++){R(c,m1?O:'#F0E8D6',X+(z.v>0?q:-q),y+3+q,2,1);R(c,m1?O:'#F0E8D6',X+(z.v>0?q:-q),y+7-q,2,1)}}for(let i=0;i<z.w;i+=2)R(c,'#2C3034',x+i,gyAt(z.x+4)-cy,2,1);continue}if(!w&&!m1){c.globalAlpha=.5;for(let i=0;i<z.w;i+=8){R(c,O,x+i,y0,4,1)}for(let i=0;i<h;i+=8){R(c,O,x,y0+i,1,4);R(c,O,x+z.w,y0+i,1,4)}c.globalAlpha=1}}
 gateDraw(c);lifeDraw(c);meetDraw(c);restDraw(c);hazDraw(c);
 for(const k of LV.hubs){const x=k.x-cx,y=k.y-cy;if(x<-120||x>W+120)continue;if(k.mill){for(let a=0;a<4;a++){const q=clock*.6+a*1.571;for(let i=4;i<46;i+=2){const X=x+Math.cos(q)*i,Y=y+Math.sin(q)*i;R(c,'#5C4534',X,Y,2,2);if(i>12)for(let s=1;s<4;s++)R(c,s%2?'#E9DDC2':'#CDBFA0',X-Math.sin(q)*s*2.4,Y+Math.cos(q)*s*2.4,2,2)}}disc(c,'#5C4534',x,y,4)}else{for(let a=0;a<k.n;a++){const s=sol.find(s=>s.rad&&s.x0==k.x-19&&Math.abs(s.ph-a/k.n*6.283)<.01);if(!s)continue;for(let i=6;i<k.rad;i+=4){const t=i/k.rad;R(c,m1?O:TH.board?'#8FA39A':'#7C6650',lerp(x,s.x+19-cx,t),lerp(y,s.y+4-cy,t),2,2)}}disc(c,m1?O:TH.board?'#E8E2D2':'#5C4534',x,y,5);disc(c,INKC,x,y,2)}}
 for(const v of LV.vecs){const x=v.x-cx,y=v.y-cy;if(x<-30||x>W+30)continue;const p=v.t>0?6:Math.sin(clock*5)*1.5,q=Math.cos(v.a),s=Math.sin(v.a);c.globalAlpha=.25;disc(c,O,x,y,14+p*.5);c.globalAlpha=1;for(let i=-12;i<13;i++)R(c,O,x+q*(i+p)-1,y+s*(i+p)-1,3,3);for(let i=0;i<9;i++)for(const d of[-1,1])R(c,BONE,x+q*(14+p-i)-s*d*i*.8-1,y+s*(14+p-i)+q*d*i*.8-1,3,3)}
 for(const l of LV.ports)for(const[k,q]of[[0,l.a],[1,l.b]]){const x=q.x-cx,y=q.y-cy;if(x<-30||x>W+30)continue;for(let r=0;r<4;r++){const h=19-r*4.4,w=11-r*2.6,t=clock*(k?-2:2)+r*.5;for(let i=0;i<34;i++){const a=i/34*6.283;R(c,r==3?BONE:(i+(t*5|0))%4?k?'#4F8F8C':O:BONE,x+Math.cos(a)*w,y+Math.sin(a)*h,r?1:2,r?1:2)}}}
 for(const k of checks){const x=k.x-cx,y=k.y-cy;if(x<-20||x>W+20)continue;R(c,'#4A443C',x-1,y-30,2,31);R(c,'#4A443C',x-1,y-30,9,2);R(c,'#4A443C',x+4,y-28,7,1);if(k.on){c.globalAlpha=.2;disc(c,'#F3D79A',x+7,y-23,12+Math.sin(clock*4));c.globalAlpha=1}R(c,k.on?'#FBE3A6':'#5D6260',x+4,y-27,7,8);R(c,'#4A443C',x+4,y-19,7,1)}
 for(const b of bits){if(b.got)continue;const x=b.x-cx,y=b.y-cy+Math.sin(clock*4+b.i*.7)*1.6;if(x<-8||x>W+8||y<-8||y>VH+8)continue;const n=b.i%2;R(c,m1?INKC:'#4E3B1E',x-3,y-4,n?5:7,9);n?(R(c,'#F6DDA0',x-1,y-3,2,7),R(c,'#F6DDA0',x-2,y-2,1,1)):(R(c,'#F6DDA0',x-2,y-3,5,7),R(c,m1?INKC:'#6B5024',x,y-1,1,3))}
 for(const i of items){if(i.got)continue;const x=i.x-cx,y=i.y-cy+Math.sin(clock*3)*1.5;if(i.k=='gift'){for(let k=0;k<12;k++){const a=clock*1.2+k*.5236,q=16+Math.sin(clock*3+k)*2;R(c,k%2?O:BONE,x+6+Math.cos(a)*q,y+6+Math.sin(a)*q,2,2)}if(i.g[1]=='_'){disc(c,O,x+6,y+6,11);disc(c,INKC,x+6,y+6,9);PGI[i.g.slice(2)].split(',').forEach((l,j)=>{for(let q=0;q<9;q++)if(l[q]=='#')R(c,'#F6DDA0',x+2+q,y+2+j,1,1)})}else if(i.g=='luck')spr(c,PET,x+2,y+3,PM,0,0);else{disc(c,O,x+6,y+6,10);disc(c,INKC,x+6,y+6,8);if(i.g=='dash')for(const o of[0,5])for(let k=0;k<4;k++){R(c,BONE,x+1+o+k,y+3+k,2,1);R(c,BONE,x+1+o+k,y+9-k,2,1)}else for(let k=0;k<11;k++){R(c,'#FFFFFF',x+1+k,y+11-k,2,2)}}}else if(i.k=='prime'){const o=SV.pr[i.id],q=Math.sin(clock*3+i.id);c.globalAlpha=o?.35:.28;disc(c,o?'#8FA39A':'#BFF0E6',x+6,y+5,12+q);c.globalAlpha=1;for(let k=0;k<15;k++){const w=k<6?k+1:(15-k)*.75;R(c,o?'#5F6A68':'#4FA89C',x+6-w,y-3+k,w*2,1);R(c,o?'#8FA39A':'#D8FFF4',x+6-w,y-3+k,Math.max(1,w*.6),1)}num(c,i.n,x+6-String(i.n).length*2+.5,y-12,o?'#8FA39A':BONE)}else if(i.k=='relic'){c.globalAlpha=.3;disc(c,'#F6DDA0',x+6,y+6,15+Math.sin(clock*4)*2);c.globalAlpha=1;for(let k=0;k<8;k++){const a=clock*1.5+k*.785;R(c,'#F6DDA0',x+6+Math.cos(a)*14,y+6+Math.sin(a)*14,2,2)}disc(c,'#A5432F',x+6,y+6,9);disc(c,INKC,x+6,y+6,7);glyph(c,SUP[i.n].g,x+3,y+3,'#F6DDA0')}else if(i.k=='fx')fxItemDraw(c,i);else if(i.k=='heart')spr(c,['.aa.aa.','aabaaaa','abaaaaa','.aaaaa.','..aaa..','...a...'],x,y,{a:'#C4604A',b:'#F0B8A0'});else{const k=Math.sin(clock*5)*2;disc(c,O,x+4,y+4,5+k*.4);disc(c,BONE,x+4,y+4,3);dig(c,(clock*12|0)%10,x+3,y+2,INKC)}}
 for(const e of ens){const x=e.x-cx,y=e.y-cy;if(x>-30&&x<W+30&&y>-60&&y<VH+40)foeDraw(c,e,x,y,m1,clock)}
 for(const q of B.gone)if(!q.off&&(clock*14|0)%2)R(c,'#B8483A',q.x-cx,B.G-cy,30,4);
 for(const g of ghostsB){c.globalAlpha=g.t*1.4;disc(c,m1?'#7E3027':'#C9C7B6',g.x-cx,g.y-cy,B.r-3);c.globalAlpha=1}bossDraw(c);
 for(const b of bl){const x=Math.round(b.x-cx),y=Math.round(b.y-cy),col=b.own?O:'#B8483A',lt=b.own?BONE:'#F3B8A4';
  if(b.k=='pi'){disc(c,O,x,y,5);disc(c,INKC,x,y,2);R(c,BONE,x+Math.cos(b.a*3)*4,y+Math.sin(b.a*3)*4,2,2)}else if(b.k=='vec'){const s=sgn(b.vx);R(c,O,x-9,y,18,1);for(let k=0;k<4;k++){R(c,BONE,x+s*(8-k),y-k,2,1);R(c,BONE,x+s*(8-k),y+k,2,1)}}
  else if(b.k=='shock'||b.k=='sum'){for(let k=0;k<4;k++){const h=(b.k=='sum'?16:11)-k*3+Math.sin(clock*30+k)*2;R(c,k==1?lt:col,x-5+k*3,y-h,3,h)}}
  else if(b.k=='wave'){for(let k=-9;k<=9;k++){const h=b.amp*(1+Math.cos(k/9*3.14))*.5+2;R(c,k%3?O:BONE,x+k,y-h,1,2);if(k%2)R(c,'#8F6A34',x+k,y-h+2,1,h-2)}}
  else if(b.k=='petal'){const a=Math.atan2(b.vy,b.vx)+clock*3,q=b.own?['#FFF0C8','#F8A8C8']:['#FFE0EC','#D84878'];for(let k=-3;k<4;k++)R(c,q[k<1?0:1],x+Math.cos(a)*k,y+Math.sin(a)*k,Math.abs(k)>2?1:2,Math.abs(k)>2?1:2);if(!b.own)R(c,'#8C2048',x,y,1,1)}
  else if(b.k=='hashb'){const s=b.own?'#F6DDA0':'#D0604A';for(const k of[-2,1]){R(c,s,x+k,y-4,1,9);R(c,s,x-4,y+k,9,1)}}
  else if(b.k=='thr'){const q=['#FFA890','#FFD27C','#A8F0C0','#90D8FF','#C8A0F4','#FFB8D8','#F0F0A0','#FFFFFF'][b.hs||0];for(let k=0;k<5;k++)R(c,q,x-b.vx*.012*k+Math.sin(clock*20+k+b.hs)*1.5,y-b.vy*.012*k,k?2:3,k?2:3)}
  else if(b.k=='grad'){disc(c,'#6B4A12',x,y,4+b.hs*.4);disc(c,['#58C4D8','#8CE0A0','#FFE080','#F8A860','#F07050'][Math.min(4,b.hs-1)],x-1,y-1,3+b.hs*.4)}
  else if(b.k=='needle'){for(let k=0;k<6;k++)R(c,b.own?O:k<2?'#FFFFFF':m1?'#B8483A':'#8CB45C',x-Math.cos(b.aa||0)*k,y-Math.sin(b.aa||0)*k,2,2)}
  else if(b.k=='cat'){disc(c,O,x,y,3);R(c,O,x-3,y-5,2,2);R(c,O,x+2,y-5,2,2);R(c,INKC,x-1,y-1,1,2);R(c,INKC,x+1,y-1,1,2)}
  else if(b.k=='stone'){disc(c,b.own?O:m1?'#B8483A':'#8C8574',x,y,b.r);R(c,b.own?BONE:m1?'#D98A70':'#A8A08B',x-2,y-3,3,2)}
  else if(b.k=='hat'){const w=Math.abs(Math.cos(b.a*1.5))*7+3|0;R(c,b.own?O:m1?'#B8483A':'#8A6B3C',x-w,y,w*2,2);R(c,b.own?O:m1?'#B8483A':'#8A6B3C',x-w*.5,y-3,w,3)}
  else if(b.k=='cres'){const s=Math.cos(b.a*1.2);for(let k=-8;k<=8;k++){const w=Math.sqrt(64-k*k)*.55;R(c,m1?'#D98A70':'#E8E4D2',x+s*(w-1),y+k,3,1)}}
  else if(b.k=='rock6'){disc(c,b.own?O:'#B8483A',x,y,8);disc(c,m1?INKC:'#E8E2D2',x,y,6);glyph(c,'sum',x-3,y-3,'#B8483A');R(c,'#F3B8A4',x-1,y-22,2,10)}else if(b.k=='cryst'){for(let k=0;k<13;k++){const w=k<4?k+1:(13-k)*.5;R(c,b.own?O:m1?'#B8483A':'#6FB5AE',x-w,y+6-k,w*2,1)}R(c,BONE,x-1,y,1,5)}
  else{disc(c,col,x,y,4);disc(c,m1?INKC:b.own?'#6B4A12':'#E8E2D2',x,y,1)}}
 for(const g of ghosts){c.globalAlpha=Math.min(.45,g.t*2.6);R(c,m1?O:'#3E4C52',g.x-cx-1,g.y-cy+1,10,6);R(c,m1?O:'#3E4C52',g.x-cx,g.y-cy+7,8,6);c.globalAlpha=1}
 allyDraw(c);progDraw(c);if(has('orbit')&&mode!='dead'){const X=px+Math.cos(orbA)*26,Y=py+Math.sin(orbA)*20;disc(c,'#8C8C9C',X,Y,3);disc(c,'#DCDCE8',X-1,Y-1,2)}if(mode!='dead')drawCat(c);
 if(P.aT>0&&P.w0!='pi'&&P.w0!='vec'){const k=1-P.aT/.17,K=P.K,r=(P.w0=='div'?31:P.w0=='sum'?26:P.cb==2?23:18)*K,col=P.w0?O:BONE,sp=P.cb==2;for(let i=0;i<22;i++){const f=i/21;if(f>k*1.7||f<k*1.7-.75)continue;const a=sp?-2.6+f*4.6:(-1.25+f*2.5)*(P.cb?-1:1),q=r-Math.abs(f-.5)*5,w=Math.round((1+Math.sin(f*3.14)*2.2)*Math.max(1,K*.7));R(c,col,px+Math.cos(a)*q*P.dir-w/2,py-(K-1)*7+Math.sin(a)*q*.9-w/2,w,w)}}
 {const bx=px-P.dir*15*Math.min(2,P.K)-3+Math.sin(clock*2)*2,by=py-17*Math.min(2.4,P.K)+Math.sin(clock*3.1)*2;pet.x+=(bx-pet.x)*.1;pet.y+=(by-pet.y)*.1;if(Math.abs(pet.x-bx)>70)pet.x=bx;if(mode!='dead')if(!B.pet&&has('luck'))spr(c,(clock*.7%1)<.06?PET.map(l=>l.replace(/k/g,'w')):PET,pet.x,pet.y+(F.st!='idle'?-2:0),TH.paper&&!m1?{w:'#22282B',k:'#F0E8D6'}:PM,0,0)}
 for(const r of rings){c.fillStyle=O;for(let i=0;i<48;i++){const a=i/48*6.283;c.fillRect(r.x-cx+Math.cos(a)*r.r|0,r.y-cy+Math.sin(a)*r.r|0,2,2)}}
 for(const p of fxs){const x=p.x-cx,y=p.y-cy;p.n==-2?(R(c,INKC,x-1,y-1,11,8),R(c,p.col,x,y,9,5),R(c,p.col,x+1,y+5,7,2),R(c,p.col,x+3,y+7,3,2),R(c,INKC,x+4,y+1,1,5)):p.n<0?R(c,p.col,x,y,p.t>.28?2:1,p.t>.28?2:1):dig(c,p.n,x,y,p.col)}
 cutDraw_(c);
 if(sup&&sup.k==4){const x=sup.x-cx,y=sup.hy-cy,q=11+Math.sin(clock*12);for(let i=0;i<30;i++){const a=i/30*6.283+clock*5,r=q+4+i%3*4;R(c,i%2?O:BONE,x+Math.cos(a)*r,y+Math.sin(a)*r*.45,2,1)}disc(c,'#0A0D0E',x,y,q);disc(c,'#000000',x,y,q-2)}
 if(F.st=='held'&&mode=='play'&&brk<=0){const g=target(),q=(clock*9|0)%2?O:BONE,bx=(x,y,w,h)=>{for(const[a,b,u,v]of[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){R(c,q,u>0?a:a-4,b,5,1);R(c,q,a,v>0?b:b-4,1,5)}};if(g.o&&g.o.r)bx(g.o.x-32-cx,g.o.y-32-cy,64,64);else if(g.o)bx(g.o.x-cx-4,g.o.y-cy-4,g.o.w+8,g.o.h+8);else if(g.k=='shots')bl.forEach(b=>!b.own&&bx(b.x-cx-7,b.y-cy-7,14,14));else bx(px-10,py-13,20,24)}
}
const pet={x:20,y:90},PET=['.w...w.','wwwwwww','wkwwwkw','wwwwwww','.wwwww.','..w.w..'],PM={w:'#F0E8D6',k:'#33271F'};
function solidsDraw(c){
 for(const s of sol){if(SDR[s.k]){if(s.k=='num'&&s.off)continue;const x=Math.round(s.x-cx),y=Math.round(s.y-cy);if(x<-340||x>W+60||x<-90&&s.k!='node')continue;SDR[s.k](c,x+(s.c>0?(clock*40|0)%2:0),y,s);continue}if(s.k=='bit'){const x=Math.round(s.x-cx),y=Math.round(s.y-cy);if(x<-50||x>W)continue;const q=s.ph?'#DDA24A':'#7FB8AE';if(s.off){for(let i=0;i<s.w;i+=5){R(c,q,x+i,y,2,1);R(c,q,x+i,y+s.h-1,2,1)}dig(c,s.ph,x+s.w/2-1,y+2,q)}else{R(c,q,x,y,s.w,s.h);R(c,'#F6EFD8',x,y,s.w,2);R(c,INKC,x,y+s.h-1,s.w,1);dig(c,s.ph,x+s.w/2-1,y+2,INKC)}continue}if(s.off||(s.k=='rock'&&!s.dyn))continue;if(s.born<0){s.born+=.016;continue}let x=Math.round(s.x-cx),y=Math.round(s.y-cy);if(x<-60||x>W+20)continue;if(s.c>0)x+=(clock*40|0)%2;const sn=TH.snow;if(s.k=='seg')continue;if(s.k=='block'){blockDraw(c,x,y,s.w,s.h,5,s.life<1.5&&(clock*12|0)%2);continue}if(s.k=='cloud'){s.b=(s.b||0)-.016;const d=s.b>0?4:0;for(const[a,q]of[[7,6],[17,9],[28,8],[38,6]])disc(c,'#DCE6E6',x+a,y+6+d,q);for(const[a,q]of[[8,5],[17,7],[28,6],[37,5]])disc(c,'#FBF8EE',x+a,y+4+d,q);R(c,'#FBF8EE',x+2,y+d,s.w-4,5);continue}if(TH.chalk){R(c,TH.d,x,y,s.w,s.h);R(c,TH.l,x,y,s.w,2);R(c,'#9FAEA6',x,y,1,s.h);R(c,'#9FAEA6',x+s.w-1,y,1,s.h);R(c,'#9FAEA6',x,y+s.h-1,s.w,1);continue}
  R(c,s.k=='mover'?'#7C6650':'#8C8574',x,y,s.w,s.h);R(c,s.k=='mover'?'#94795E':sn?'#E4E8E6':'#A8A08B',x,y,s.w,sn?2:1);R(c,s.k=='mover'?'#5C4534':'#6E6859',x,y+s.h-1,s.w,1);
  if(s.k=='mover'){for(let i=7;i<s.w-4;i+=8)R(c,'#5C4534',x+i,y+1,1,s.h-1);R(c,'#5C4534',x+4,y+s.h,2,3);R(c,'#5C4534',x+s.w-6,y+s.h,2,3)}if(s.k=='crumb'){R(c,'#6E6859',x+8,y+1,1,4);R(c,'#6E6859',x+17,y+3,1,5)}if(s.src){R(c,'#5F5A4E',x+8,y+2,1,3);R(c,'#5F5A4E',x+11,y+2,1,3);R(c,'#5F5A4E',x+14,y+2,1,3)}if(s.dyn)for(let k=8;k<s.h;k+=9)R(c,'#6E6859',x,y+k,s.w,1)}
}
function render(){if(AR&&!scr){arRender();return}fitC(W*2,VH*2);
 cx=Math.round(cam);cy=Math.round(cmy);m1=mx>.5;const sX=shake>0?Math.round(rnd(shake,-shake)*.5):0,sY=shake>0?Math.round(rnd(shake,-shake)*.5):0;
 if(st)return;if(FX){ox.setTransform(2,0,0,2,sX*2,sY*2);fxDraw(ox);hud();return}if(cut){cutDraw(sX,sY);return}
 actors(ac);ox.setTransform(1,0,0,1,0,0);ox.fillStyle=INKC;ox.fillRect(0,0,W*2,VH*2);ox.setTransform(2,0,0,2,sX*2,sY*2);
 const n=night(),fo=((cx*.1|0)%900+900)%900,no=((cx*.3|0)%900+900)%900,vy=clamp((700-cy)*.05,-16,34)|0,nyy=vy+4;
 if(mx<1){
  ox.save();ox.translate(-6,-4);sceneDraw(ox,BG,cx,vy,W+12,clock,{mid:dawn>0?()=>{ox.globalAlpha=Math.min(1,dawn);ox.drawImage(dawnC,0,0,460,VH,0,0,Math.max(460,W+12),VH);ox.globalAlpha=1}:null});ox.restore();
  const y0=Math.max(0,cy-8),h=Math.min(WH-y0,VH+16),x0=Math.max(0,cx-6),w=Math.min(LW-x0,W+12);if(h>0)ox.drawImage(wcC,x0,y0,w,h,x0-cx,y0-cy,w,h);solidsDraw(ox);
  if(sup&&sup.k==1){for(let x=0;x<W;x+=2){const X=cx+x,wv=wave(X),t=Math.min(gh[cc(X)],cy+VH+10);if(wv<t){ox.fillStyle='rgba(62,94,110,.78)';ox.fillRect(x,wv-cy,2,t-wv);ox.fillStyle=BONE;ox.fillRect(x,wv-cy,2,1)}}for(let x=-(cx%12);x<W;x+=12)for(let y=0;y<60;y+=10){const X=cx+x,wv=wave(X)+6+y;if(wv+5<gh[cc(X)]&&wv<cy+VH)dig(ox,((X/12|0)*7+(y/10|0)*3+(clock*3|0))%10,x+3,wv-cy,'#8FB2BE')}}
  if(sup&&sup.k==2){ox.fillStyle='rgba(190,214,224,.36)';ox.fillRect(-9,-9,W+18,VH+18)}
  if(TH.tint){ox.globalAlpha=TH.tint[1]*.4*(1-dawn);ox.fillStyle=TH.tint[0];ox.fillRect(-9,-9,W+18,VH+18);ox.globalAlpha=1}
  if(TH.fx=='snow')for(let i=0;i<(TH.fx=='snow'?46:16);i++){const z=1+i%3,x=((i*97-clock*(16+z*14)-cx*.4*z)%(W+20)+W+20)%(W+20)-10,y=(i*53+clock*(TH.fx=='snow'?16+z*10:3)-cy*.5*z)%VH;R(ox,z==3?'#F0F2EE':TH.fx=='snow'?'#AEB9C4':'#F7F3E6',x,(y+VH)%VH,TH.fx=='cloud'?6+z*5:z>2?2:1,z>2?2:1)}
  if(TH.fx=='leaf')for(let i=0;i<9;i++){const x=((i*131+clock*(22+i*3)-cx*.8)%(W+30)+W+30)%(W+30)-15,y=((i*47+clock*11-cy*.8)%VH+VH)%VH+Math.sin(clock*2+i)*7;R(ox,i%2?'#879556':'#C6A354',x,y,2,1+(clock*3+i|0)%2)}
  if((TH.rain||TH==THEMES.m_storm||TH.of=='m_storm'||TH.of=='h_night'||TH.of=='marsh_n'||TH==THEMES.h_night||TH==THEMES.marsh_n||TH.of=='harbor'&&part==1)&&!TH.cave&&Math.sin(clock*.07+1)>-.4){ox.globalAlpha=.45;for(let i=0;i<70;i++){const x=((i*61-clock*70-cx*.9)%(W+20)+W+20)%(W+20)-10,y=(i*43+clock*330-cy*.4)%VH;R(ox,'#C9D8DE',x,(y+VH)%VH,1,7)}ox.globalAlpha=1}
  if(BG.P.stars>100&&clock%7<.6){const k=clock%7/.6,s=(clock/7|0)*137%W;for(let i=0;i<14;i++)R(ox,i<3?'#FFFFFF':'#9FB0C6',s+k*110-i*3,20+k*40-i,2,1)}
  if(TH.fx=='fly')for(let i=0;i<20;i++){const x=((i*83+Math.sin(clock*.7+i)*24-cx*.8)%W+W)%W,y=((i*59+Math.cos(clock*.9+i*2)*18-cy*.8)%VH+VH)%VH,q=.5+.5*Math.sin(clock*2+i*1.7);ox.globalAlpha=q*.25;disc(ox,'#E8F0A0',x,y,4);ox.globalAlpha=q;R(ox,'#F6F8C8',x,y,2,2);ox.globalAlpha=1}
  if(TH.fx=='dust'||TH.fx=='chalk')for(let i=0;i<26;i++){const x=((i*83+Math.sin(clock*.6+i)*14-cx*.7)%W+W)%W,y=((i*59-clock*(4+i%5)-cy*.7)%VH+VH)%VH;ox.globalAlpha=.25+.3*Math.sin(clock*1.5+i);R(ox,TH.fx=='chalk'?'#E8E2D2':'#A9DDD2',x,y,1+i%2,1+i%2);ox.globalAlpha=1}
  if(TH.fx=='sand')for(let i=0;i<26;i++){const x=((i*97+clock*(60+i%5*24)-cx*.9)%(W+40)+W+40)%(W+40)-20,y=((i*41+Math.sin(clock+i)*9-cy*.7)%VH+VH)%VH;ox.globalAlpha=.35;R(ox,'#FFF0C8',x,y,5+i%4*3,1);ox.globalAlpha=1}
  if(TH.fx=='petal')for(let i=0;i<16;i++){const x=((i*113+clock*(16+i%4*6)-cx*.8)%(W+30)+W+30)%(W+30)-15,y=((i*53+clock*(12+i%3*5)-cy*.8)%VH+VH)%VH+Math.sin(clock*1.6+i)*8;R(ox,['#FFD0E0','#F8A8C4','#FFFFFF'][i%3],x,y,(clock*3+i|0)%2?2:1,2)}
  if(TH.fx=='bub')for(let i=0;i<22;i++){const x=((i*71+Math.sin(clock*1.4+i)*7-cx*.9)%W+W)%W,y=((i*47-clock*(16+i%4*9)-cy*.8)%VH+VH)%VH;ox.globalAlpha=.6;R(ox,'#D8FFF4',x,y,1+i%3,1);R(ox,'#D8FFF4',x,y,1,1+i%3);ox.globalAlpha=1}
  if(TH.fx=='ember')for(let i=0;i<26;i++){const x=((i*83+Math.sin(clock*.9+i)*16-cx*.8)%W+W)%W,y=((i*59-clock*(20+i%5*9)-cy*.7)%VH+VH)%VH;ox.globalAlpha=.5+.5*Math.sin(clock*4+i);R(ox,['#FFF0B0','#FFB040','#F07030'][i%3],x,y,1+i%2,1+i%2);ox.globalAlpha=1}
  if(TH.fx=='dust2')for(let i=0;i<18;i++){const x=((i*83+Math.sin(clock*.5+i)*18-cx*.7)%W+W)%W,y=((i*59-clock*(3+i%4)-cy*.7)%VH+VH)%VH;ox.globalAlpha=.3+.3*Math.sin(clock*1.3+i);R(ox,'#FFE8C0',x,y,1+i%2,1+i%2);ox.globalAlpha=1}
  if(TH.dark){const[t,q]=dk();q.globalCompositeOperation='copy';q.fillStyle='rgba(8,13,16,'+TH.dark+')';q.fillRect(0,0,W,VH);q.globalCompositeOperation='destination-out';const L=(x,y,r)=>{if(x<-r||x>W+r||y<-r||y>VH+r)return;for(let k=0;k<4;k++){q.globalAlpha=.34;disc(q,'#000000',x,y,r*(1-k*.2))}};L(P.x+4-cx,P.y+7-cy,78+Math.sin(clock*3)*2);for(const l of LV.lights)L(l.x-cx,l.y-cy,l.r+Math.sin(clock*2+l.x)*3);for(const l of LV.ports){L(l.a.x-cx,l.a.y-cy,44);L(l.b.x-cx,l.b.y-cy,44)}for(const b of bl)if(b.own)L(b.x-cx,b.y-cy,20);if(B.bar)L(W/2,VH/2,260);q.globalAlpha=1;ox.drawImage(t,0,0)}
 }
 if(mx>0){/* the digits are the heaviest picture: a slow phone redraws them less often and only moves the last picture between */
  MXN--;if(MXN<=0||MXL!=loaded||Math.abs(MXC-cx)+Math.abs(MXY-cy)>40){const t0=performance.now();matrix(P.x+4-cx,P.y+7-cy,vy);ovx.putImageData(ovI,0,0);MXT=lerp(MXT,performance.now()-t0,.2);MXC=cx;MXY=cy;MXL=loaded;MXN=Math.min(5,(MXT>9?4:MXT>5?3:MXT>2.5?2:1)+(sup&&sup.k==0?2:0))}ox.setTransform(1,0,0,1,sX*2,sY*2);ox.drawImage(ovC,(MXC-cx)*2,(MXY-cy)*2);ox.setTransform(2,0,0,2,sX*2,sY*2);
  sh.globalCompositeOperation='copy';sh.drawImage(acC,0,0);sh.globalCompositeOperation='source-in';sh.fillStyle=INKC;sh.fillRect(0,0,W,VH);sh.globalCompositeOperation='source-over';ox.globalAlpha=Math.min(1,mx*1.4);for(const[a,d]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[1,-1],[-1,1]])ox.drawImage(shC,a,d);ox.globalAlpha=1}
 ox.drawImage(acC,0,0);
 if(P.vx*P.vx>240*240&&!m1)for(let i=0;i<7;i++){const y=(i*61+clock*900|0)%VH;R(ox,'rgba(240,232,214,.5)',(i*97-clock*1300*sgn(P.vx)%W+W*2)%W,y,26,1)}
 if(sup&&sup.k==0&&!calm){const k=1-sup.t/SUP[0].d,a=ease(clamp(k*1.25,0,1))*Math.PI*2,z=1-Math.sin(clamp(k*1.25,0,1)*Math.PI)*.45;const[t,tx]=tmp();tx.setTransform(1,0,0,1,0,0);tx.drawImage(gc,0,0);ox.setTransform(1,0,0,1,0,0);ox.fillStyle=INKC;ox.fillRect(0,0,W*2,VH*2);ox.translate(W,VH);ox.rotate(a);ox.scale(z,z);ox.drawImage(t,-W,-VH)}
 if(LAW.f>.02||LAW.m>.02){const[t,tx]=tmp();tx.setTransform(1,0,0,1,0,0);tx.drawImage(gc,0,0);ox.setTransform(1,0,0,1,0,0);ox.fillStyle=INKC;ox.fillRect(0,0,W*2,VH*2);ox.translate(W,VH);ox.scale(1-LAW.m*2||.01,1-LAW.f*2||.01);ox.drawImage(t,-W,-VH)}
 hud();
}
let MXN=0,MXC=0,MXY=0,MXT=3,MXL=-1;
let dm_;const dk=()=>{if(!dm_||dm_[0].width!=W)dm_=mk(W,VH);return dm_};
let tm;const tmp=()=>{if(!tm||tm[0].width!=W*2)tm=mk(W*2,VH*2);return tm};
const lum=(r,g,b)=>(r*.3+g*.59+b*.11)/255;
const DGL=DG.map(d=>d.map((v,i)=>v?[(i/3|0)+1,i%3]:0).filter(v=>v));
function matrix(px,py,vy){
 const w2=W*2,full=mx>=1,rad=full?1e9:ease(mx)*(W*.62+VH*.62),tick=clock*5|0,hx0=cx&1,hy0=((cy%3)+3)%3,hole=sup&&sup.k==4,hX=hole?sup.x-cx:0,hY=hole?sup.hy-cy:0,wt=sup&&sup.k==1,H2=VH*2;ov32.fill(full?INK32:0);const lay=BG.L.map(l=>[l.d,lyX(l,cx),lyY(l,vy)]),LN=lay.length,O32=rgba(221,162,74),S32=rgba(214,208,190),E32=rgba(240,232,214);
 const dy=[];for(const s of sol)if(!s.off&&!(s.k=='rock'&&!s.dyn)&&!(s.born<0)&&s.x-cx<W&&s.x+s.w>cx&&s.y-cy<VH&&s.y+s.h>cy-2)dy.push([s.x-cx-1,s.x-cx+s.w,s.y-cy-2,s.y-cy+s.h,s.math||(s.k=='bit'?s.ph:s.n!=null?s.n%10:s.v>0?Math.min(9,s.v|0):s.src?3:s.k=='crumb'?1:7),s.math?O32:S32]);
 for(let y=-hy0;y<VH;y+=3){const ry=(cy+y)/3|0,Y0=Math.floor(cy+y)+1,yin=y>=0&&y*2+6<=H2;for(let x=-hx0;x<W;x+=2){let edge=0;if(!full){const a=x-px,b=y-py,dd=Math.sqrt(a*a+b*b);if(dd>rad)continue;edge=rad-dd<10}
  let sx=x,sy=y;if(hole){const ex=x-hX,ey=y-hY,d=Math.hypot(ex,ey)+.1;if(d<110){const k=(1-d/110)**2,a=k*4,q=1+k*1.6,c=Math.cos(a),s=Math.sin(a);sx=hX+(ex*c-ey*s)*q;sy=hY+(ex*s+ey*c)*q}}
  const X=Math.floor(cx+sx)&~1,Y=hole?Math.floor(cy+sy)+1:Y0;let n=-1,col=0;
  if(wt){const wv=wave(X);if(Y>wv&&Y<gh[cc(X)]){n=((X>>1)+ry+tick)%10;col=Y<wv+4?E32:rgba(110,150,165)}}
  if(n<0){const p=X>=0&&X<LW-1&&Y>=0&&Y<WH?wpx[Y*LW+X]:0;if(p>>>24>128){const r=p&255,g=p>>8&255,b=p>>16&255,L=(r*77+g*151+b*28)/65280,q=(.24+L*.75)*.5;n=clamp(L*11.5-1|0,0,9);col=rgba(r*.5+201*q|0,g*.5+200*q|0,b*.5+188*q|0)}
  else{for(let k=LN;k--;){const l=lay[k],yy=(sy|0)+4-l[2];if(yy<0||yy>=BGH)continue;const v=l[0][yy*BGW+((sx|0)+6+l[1]+BGW)%BGW];if(!v)continue;const q=v&255,u=v>>8&255,w=v>>16&255,dm=.3+k*.05;col=rgba(q*dm|0,u*dm|0,w*dm|0);n=clamp((q*77+u*151+w*28)/65280*11.5-1|0,0,9);break}
   if(n<0){const wc_=X>>1,h=((wc_*37+ry*91+wc_*ry*13)%100+100)%100;if(h<27){n=(h+(h%7==0?tick:0))%10;const q=h<5?98:50;col=rgba(q*.95|0,q*1.08|0,q*1.06|0)}}}}
  for(let k=0;k<dy.length;k++){const s=dy[k];if(x>=s[0]&&x<s[1]&&y>s[2]&&y<s[3]){n=s[4];col=s[5]}}
  if(edge&&n>=0)col=E32;const x2=x*2,y2=y*2;
  if(!full)for(let j=0;j<6;j++){const yy=y2+j;if(yy<0||yy>=H2)continue;const o=yy*w2;for(let i=0;i<4;i++)if(x2+i>=0&&x2+i<w2)ov32[o+x2+i]=INK32}
  if(n>=0){const D=DGL[n|0]||DGL[0];if(yin&&x>=0&&x2+3<w2)for(let i=0;i<D.length;i++)ov32[(y2+D[i][0])*w2+x2+D[i][1]]=col;else for(let i=0;i<D.length;i++){const yy=y2+D[i][0],xx=x2+D[i][1];if(yy>=0&&yy<H2&&xx>=0&&xx<w2)ov32[yy*w2+xx]=col}}}}
}
/* ---------- interface ---------- */
function hud(){
 ox.setTransform(2,0,0,2,0,0);const c=ox;if(!FX)roadHud(c);if(CT&&!CT.ph){const w=120,x=(W-w)/2|0;R(c,INKC,x-1,26,w+2,6);R(c,O,x,27,Math.round(w*clamp(CT.t/3.4,0,1)),4);for(let i=0;i<cutMax();i++)R(c,i<CT.segs.length?'#4A5553':BONE,x+i*8,36,6,3)}
 ox.setTransform(2,0,0,2,padL()*2,0);
 for(let i=0;i<CFG.hp;i++){R(c,INKC,8+i*11,8,10,9);spr(c,['aa.aa.a','aaaaaaa','aaaaaaa','.aaaaa.','..aaa..','...a...'].map((l,j)=>j?l:'.aa.aa.'),9+i*11,10,{a:i<P.hp?'#C4604A':'#4A4540'})}
 R(c,INKC,8,20,55,6);R(c,brk>0?BONE:O,9,21,Math.round(53*clamp(meter,0,1)),4);
 R(c,INKC,8,29,P.bits>99?33:29,11);R(c,'#F6DDA0',11,31,5,7);R(c,INKC,13,33,1,3);num(c,P.bits,20,32,P.bits>=CFG.superBits?O:BONE);
 if(brk>0&&weapon){R(c,INKC,8,43,19,19);glyph(c,weapon,11,46,O,2)}if(sup){R(c,INKC,8,43,19,22);glyph(c,SUP[sup.k].g,11,46,O,2);R(c,BONE,9,62,Math.round(17*clamp(sup.t/SUP[sup.k].d,0,1)),2)}
 ox.setTransform(2,0,0,2,0,0);
 if(!FX&&SV.fx)SV.fx.forEach((k,i)=>fxCard(c,k,W-34-padR()-i*18-26,9));
 if(combo>2&&comboT>0){glyph(c,'mul',W/2-14,26,BONE,1);num(c,combo,W/2-4,22,combo>9?O:BONE,2)}
 if(B.bar){const w=130,x=(W-w)/2;R(c,INKC,x-1,6,w+2,8);R(c,'#5A2A24',x,7,w,6);R(c,B.open>0?O:'#B8483A',x,7,Math.max(0,w*B.hp/B.max|0),6);for(const q of B.kind=='moon'?[.33,.66]:B.kind=='god'?[.22,.5,.75]:[])R(c,INKC,x+w*q,7,1,6);if(B.kind=='loop'&&B.i){R(c,INKC,x+w+4,5,8+String(B.i).length*4,10);num(c,B.i,x+w+7,7,O)}}
 if(mode!='play')return;const X=Math.round(W/2)-54;
 if(F.st=='spin'){const g=F.t<.1?F.ab:POW[(clock*22|0)%5];R(c,INKC,W/2-15,40,30,30);glyph(c,g,W/2-10,45,F.t<.1?O:'#8F938A',3)}
 if(F.st=='catch'){R(c,'rgba(23,29,31,.55)',X-6,14,120,LINE+4);R(c,INKC,X-6,LINE-1,120,3);R(c,O,X-6,LINE,120,1);R(c,INKC,W/2-11,16,21,21);glyph(c,F.ab,W/2-8,19,O,2);R(c,O,W/2-20,38,Math.round(40*F.t/CFG.catchT),1);
  for(const d of F.d){const x=X+4+d.c*18,y=Math.round(d.y),on=F.got.includes(d),nr=on||Math.abs(d.y+7-LINE)<CFG.tol;if(y<-14)continue;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]])dig(c,d.n,x+a,y+b,INKC,3);dig(c,d.n,x,y,on?'#FFFFFF':nr?O:BONE,3)}}
 if(F.st=='held'&&F.t>0){const q=String(F.n).length;R(c,INKC,W/2-19,30,29+q*12,21);glyph(c,F.ab,W/2-16,34,O,2);num(c,F.n,W/2+4,33,BONE,3);R(c,O,W/2-19,52,Math.round((29+q*12)*F.t/CFG.aimT),1)}
}

/* ---------- super cutscenes ---------- */
const catBig=(x,y,K,o={})=>catDraw(ox,x,y,{pose:'idle',K,dir:1,t:clock,tail:Array.from({length:11},(_,i)=>[-4-i*.95-(i>7?-(i-7)*.8:0),-5-i*.95+Math.sin(clock*3+i*.4)*.8]),rim:.7,...o});
function cutDraw(sX,sY){
 const{k,t}=cut,q=clamp((t-.75)/.35,0,1),c=ox,T=t-.75;c.setTransform(2,0,0,2,sX*2,sY*2);R(c,INKC,-9,-9,W+18,VH+18);
 if(T<0){const u=t/.75;for(let i=0;i<34;i++){const a=i*2.4+t*3,r=(1-u)*190+14+i%5*5;dig(c,i%10,W/2+Math.cos(a)*r,90+Math.sin(a)*r*.7,i%3?'#5F6A68':O,1+i%2)}const g=SUP[(t*16|0)%5].g;disc(c,O,W/2,88,30+Math.sin(t*20)*2);disc(c,INKC,W/2,88,27);glyph(c,g,W/2-17,71,BONE,5);return}
 if(k==0){for(let r=0;r<9;r++)for(let i=0;i<9;i++){const s=ease(clamp(T*1.1-.35-(r+i)*.03,0,1)),x=lerp(i,r,s),y=lerp(r,i,s);dig(c,(i+r*3)%10,W*.58+x*15,18+y*16,i==r?O:s>.02&&s<.98?BONE:'#7D857F',2)}}
 if(k==1){const f=x=>112-Math.sin(x*.03+.6)*34-Math.sin(x*.011)*16,m=T*W*.75;for(let x=0;x<W;x+=2){if(x<m){R(c,'#2F4954',x,f(x),2,VH);if(x%8==0)for(let y=f(x)+6;y<VH;y+=9)dig(c,(x+y|0)%10,x,y,'#7FA2AE')}R(c,x<m?BONE:'#5F6A68',x,f(x)-1,2,2)}R(c,O,Math.min(m,W),0,1,VH)}
 if(k==2){R(c,'#22333C',-9,-9,W+18,VH+18);const X=W*.68,L=clamp(T*70,0,64);for(let a=0;a<6;a++)for(let r=0;r<L;r+=2){const d=a*1.0472+.52;R(c,BONE,X+Math.cos(d)*r,84+Math.sin(d)*r,2,2);if(r>16&&r%16<2)for(let h=0;h<14&&h<L-r;h+=2)for(const s of[-1,1])R(c,'#8FB2BE',X+Math.cos(d)*r+Math.cos(d+s*.95)*h,84+Math.sin(d)*r+Math.sin(d+s*.95)*h,2,2)}for(let i=0;i<40;i++)R(c,'#C9DCE2',(i*89)%W,(i*57+Math.min(T,.8)*90)%VH,2,2)}
 if(k==3){R(c,'#4A3B2A',-9,-9,W+18,VH+18);const e=Math.min(4,T*2.6),K=1.4*2**e*.5,G=168;R(c,'#6F8049',-9,G,W+18,30);for(let i=0;i<5;i++){const s=1/(1+e*.55),x=W*.1+i*70*s+40;R(c,'#C6B293',x,G-26*s,30*s,26*s);R(c,'#8F4F3D',x-3*s,G-34*s,36*s,9*s)}catBig(W*.62,G+1,Math.min(9.5,K),{rim:1});let x=18;for(let i=1;i<=Math.min(4,1+(e|0));i++)x=num(c,2**i,x,16,i==(1+(e|0))?O:'#C9B79A',3)+8;return bars(T)}
 if(k==4){const X=W*.66,r=clamp(T*60,0,40);for(let i=0;i<150;i++){const a=i*2.399+T*(5+30/(8+i%50)),d=(r+6+((i*37)%120))*(1-clamp(T-1.5,0,1)*.8);dig(c,i%10,X+Math.cos(a)*d,86+Math.sin(a)*d*.62,i%4?'#6B756F':O)}disc(c,O,X,86,r+2);disc(c,'#000000',X,86,r)}
 catBig(lerp(-60,W*.24,1-(1-q)**3),172,7.2,{mat:k==0||k==4,pose:k==4?'skid':'idle'});bars(T);
}
function bars(T){const h=Math.round(12*clamp(T*5,0,1));R(ox,'#000000',-9,-9,W+18,h+9);R(ox,'#000000',-9,VH-h,W+18,h+9);if(T<.12){ox.fillStyle='rgba(240,232,214,'+(1-T/.12)+')';ox.fillRect(-9,-9,W+18,VH+18)}if(cut.len-cut.t<.18){ox.fillStyle='rgba(240,232,214,'+(1-(cut.len-cut.t)/.18)+')';ox.fillRect(-9,-9,W+18,VH+18)}}
