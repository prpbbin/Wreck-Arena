/* The menu, the map, the loading screen and the pause. A separate world: the cat runs over lines of code. */
const SET={m:4,s:4,sh:1};try{Object.assign(SET,JSON.parse(localStorage.getItem('ovfset')))}catch(e){}
const setSave=()=>{AU.vol(SET.m/4,SET.s/4);try{localStorage.setItem('ovfset',JSON.stringify(SET))}catch(e){}};
let scr=null,ld=null,boot=0,bootK=0,mt=0,sub='pow',fromGame=0;
/* letters as pixels: the font is turned into dots once */
const LT={};function ltr(ch,col){const k=ch+col;if(LT[k])return LT[k];const[c,x]=mk(8,8),[,b]=mk(64,64);b.font='64px "Press Start 2P",monospace';b.fillText(ch,0,64);const d=b.getImageData(0,0,64,64).data;x.fillStyle=col;for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(d[((j*8+4)*64+i*8+4)*4+3]>120)x.fillRect(i,j,1,1);return LT[k]=c}
if(document.fonts)document.fonts.load('64px "Press Start 2P"').then(()=>{for(const k in LT)delete LT[k]}).catch(()=>{});
const put=(c,s,x,y,col,k=1)=>{for(const h of s){c.drawImage(ltr(h,col),Math.round(x),Math.round(y),8*k,8*k);x+=8*k}return x};
const thOf=i=>i==IE?'summit':i==IH?'board':LEVELS[i].parts?LEVELS[i].parts[0].th:LEVELS[i].th;const oOf=i=>i>=NL?(i==IE?10:i==IN?11:9):LEVELS[i].o??-1;

/* any picture as numbers: dark cells, digits in the colour of the picture */
function digits(src,dst,w,h,t,f){for(let y=0;y<h;y+=6)for(let x=0;x<w;x+=4){if(f&&!f(x+2,y+3))continue;const p=src[Math.min(h-1,y+2)*w+Math.min(w-1,x+1)],r=p&255,g=p>>8&255,b=p>>16&255,l=(r*3+g*5+b)/2295,q=.3+l*.75,H=Math.imul(x*73856093^y*19349663,1540483477)>>>16,D=DG[(H+(t*(1+H%5)*.35|0))%10],on=(255<<24|Math.min(255,b*q+14)<<16|Math.min(255,g*q+18)<<8|Math.min(255,r*q+14))>>>0,bg=(255<<24|(b*.1+22)<<16|(g*.1+20)<<8|(r*.1+16))>>>0;
 for(let j=0;j<6&&y+j<h;j++)for(let i=0;i<4&&x+i<w;i++)dst[(y+j)*w+x+i]=i<3&&j<5&&D[j*3+i]?on:bg}}

/* ---------- pictures of every place, for the map and the loading screen ---------- */
const BW=170,STRIP=[],gY=x=>126+Math.sin(x*.021)*5+Math.sin(x*.053+1)*2.5;
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const roofed=(c,x,y,w,h,a,b)=>{R(c,a,x,y-h,w,h);for(let i=0;i<w/2+3;i++)R(c,i%3==2?'#6E3427':b,x-3+i,y-h-i*.8,w+6-i*2,1);R(c,'#F6DDA0',x+4,y-h+5,4,5);R(c,'#F6DDA0',x+w-8,y-h+5,4,5);R(c,'#5A3A2C',x+w/2-2,y-8,5,8)};
const pine=(c,x,y,h,q)=>{R(c,'#4B382C',x-1,y-5,2,5);for(let j=0;j<h;j++){const w=j*.36+(j%5)*.5;R(c,q,x-w,y-4-h+j,w*2+1,1)}};
const cog=(c,x,y,r,q,a=0)=>{for(let k=0;k<12;k++)R(c,q,x+Math.cos(k*.5236+a)*(r+2)-2,y+Math.sin(k*.5236+a)*(r+2)-2,5,5);disc(c,q,x,y,r);disc(c,'#2B2320',x,y,r*.5);disc(c,q,x,y,r*.2)};
const LAND=[
 (c,g)=>{roofed(c,18,g(30),24,17,'#C6B293','#8F4F3D');roofed(c,122,g(134),28,20,'#CDBB9C','#7C4636');R(c,'#5E4636',58,g(58)-22,3,22);for(let i=0;i<9;i++)disc(c,i%3?'#5F7646':'#879556',59+Math.sin(i*2.4)*8,g(58)-26+Math.cos(i*2.4)*6,5)},
 (c,g)=>{for(let i=0;i<5;i++)dig(c,i%2,112+i*5,g(120)-9,'#F0DC8C')},
 (c,g)=>{R(c,'#5E4636',30,g(30)-14,2,14);R(c,'#B8483A',32,g(30)-14,10,6);R(c,'#D9705C',32,g(30)-14,10,2)},
 (c,g)=>{},
 (c,g)=>{for(let i=0;i<5;i++){const x=14+(i%3)*14+(i>2?7:0),y=g(28)-11-(i>2?11:0);R(c,'#4A3530',x,y,13,10);R(c,['#C8695A','#E0AC5C','#7FA39A','#B8704C','#E0AC5C'][i],x+1,y+1,11,8);R(c,'rgba(255,255,255,.3)',x+1,y+1,11,1);R(c,'rgba(0,0,0,.25)',x+6,y+1,1,8)}},
 (c,g)=>{},
 (c,g)=>{},
 (c,g)=>{},
 (c,g)=>{},
 (c,g)=>{for(let j=0;j<44;j++){const w=8+j*.36;R(c,'#22322E',128-w,g(128)-44+j,w*2,1);R(c,'#E8E2D2',128-w,g(128)-44+j,1,1);R(c,'#E8E2D2',128+w,g(128)-44+j,1,1)}disc(c,'#E8E2D2',128,g(128)-52,15);disc(c,'#22322E',128,g(128)-52,13);disc(c,O,128,g(128)-52,6);disc(c,'#22322E',128,g(128)-52,4);R(c,BONE,127,g(128)-53,2,3);glyph(c,'pi',18,60,'#E8E2D2',2);glyph(c,'sum',44,42,'#7D8F87',2);R(c,'#7D8F87',16,84,40,1)},
 (c,g)=>{glyph(c,'bit',106,40,'#F6DDA0',0);for(let i=0;i<70;i++){const a=i/70*6.283,x=85+Math.sin(a)*52,y=62+Math.sin(a*2)*18;dig(c,i%10,x,y,i%3?'#8FA39A':'#F6DDA0')}},
 (c,g)=>{for(let j=0;j<40;j++)R(c,'#F0E8D6',110+j*.1,g(128)-46+j,34,1);for(let j=0;j<5;j++)R(c,'#9DB0BC',115,g(128)-38+j*6,22,1);dig(c,0,34,60,'#8A98A2',5)}];
function strip(i){if(STRIP[i])return STRIP[i];const sd=seed,t0=TH;TH=THEMES[thOf(i)];const w=BW+40,[n,c]=mk(w,VH),x0=i*BW,g=x=>gY(x0+x)|0,s_=scene(thOf(i),w,[95,40,560,60,300,380,60,560,860,120,300,0][oOf(i)]??(i*170)%1000);
 c.save();c.translate(40,0);c.drawImage(s_.sky,-40,0);if(s_.cl)c.drawImage(s_.cl,-40,-14);for(const l of s_.L)c.drawImage(l.c,-40,lyY(l,14));
 const k=TH.d,q=TH.k,z=TH.t;for(let x=-40;x<BW;x++){const y=g(x);R(c,k,x,y,1,VH);if(!TH.chalk)for(let j=6;j<60;j+=5)if((x*7+j*13+(x*j>>4))%9<3)R(c,j%2?q:z,x,y+j,1,3);R(c,TH.g,x,y,1,TH.chalk?1:4);R(c,TH.l||TH.g,x,y,1,1);if(TH.tuft&&(x*31)%7==0)R(c,TH.tuft[x%2?1:0]||TH.g,x,y-2,1,2)}
 {const o=oOf(i);if(o>=0)LAND[o](c,g);else landNew(c,g,i)}c.restore();
 const im=c.getImageData(0,0,w,VH),p=new Uint32Array(im.data.buffer),[m,mc]=mk(w,VH),mi=mc.createImageData(w,VH),mp=new Uint32Array(mi.data.buffer);digits(p,mp,w,VH,i*3);
 for(let y=0;y<VH;y++)for(let x=0;x<40&&i;x++)if((x+.5)/40<(BAY[(y&3)*4+(x&3)]+.5)/16)p[y*w+x]=0;
 if(i)for(let y=0;y<VH;y+=6)for(let x=0;x<40;x+=4)if((x+2)/40<(BAY[(y/6&3)*4+(x/4&3)]+.5)/16)for(let b=0;b<6;b++)for(let a=0;a<4;a++)mp[(y+b)*w+x+a]=0;
 c.putImageData(im,0,0);mc.putImageData(mi,0,0);TH=t0;seed=sd;return STRIP[i]={n,m}}

/* ---------- the running scene ---------- */
const CODE=['while(alive){','jump();','if(cat==null)','x += 1;','return home;','stack.push(cat)','let paws = 4;','f(n-1)+f(n-2)','// no bugs','catch(fish){}','i++;','sleep(8);','true && brave','world[7] = 0;','}'];
const HM={k:'',L:[],x:0,cy:100,vy:0,on:1,ph:0,tail:[],ring:0,rt:5,all:0};let hA,hB,hI,h32;
function homeSet(){const k=thOf(Math.min(NL-1,SV.l||0));if(HM.k==k){return}HM.k=k;HM.S=scene(k);AU.place({v_night:'night',orig:'vale',rail:'dune',fair:'town',lib:'hotel',light:'storm'}[PAL[k].of||k]||PAL[k].k)}
const KW={while:1,if:1,return:1,let:1,catch:1,true:1,null:1};
function lineAdd(){const l=HM.L[HM.L.length-1],s=CODE[HM.i=((HM.i??-1)+1)%CODE.length],y=clamp((l?l.y:124)+rnd(20,-20),104,140)|0,cl=[];s.replace(/[a-z]+|\d+|./gi,w=>{const q=s.startsWith('//')?'#9FB08A':KW[w]?'#F0B45C':/\d/.test(w)?'#9FD6CC':/[a-z]/i.test(w)?'#F0E8D6':'#C3A98A';for(const h of w)cl.push([h,q])});HM.L.push({x:l?l.x+l.w+rnd(40,28)|0:-60,y,w:cl.length*10,cl,h:cl.map(()=>0),v:cl.map(()=>0)})}
const hopAt=(l,x,v)=>l.cl.forEach((_,i)=>{const d=Math.abs(l.x+i*10+5-x);setTimeout(()=>{l.v[i]=-v*Math.max(0,1-d/90)},d*5)});
function homeStep(d){const H=HM,sp=82;H.x+=sp*d;while(!H.L.length||H.L[H.L.length-1].x<H.x+W+60)lineAdd();while(H.L[0].x+H.L[0].w<H.x-60)H.L.shift();
 const X=H.x+W*.27;H.c=H.L.find(l=>X>=l.x-2&&X<l.x+l.w+3)||null;
 if(H.on){const l=H.c;if(l)H.cy=l.y;const n=H.L.find(q=>q.x>X+1);if(!l||X>l.x+l.w-5){if(n){const T=(n.x+13-X)/sp;H.vy=(n.y-H.cy-320*T*T)/T;H.on=0;H.sp=0}}else if(l.w>90&&!l.j&&X>l.x+l.w*.42){l.j=1;H.vy=-150;H.on=0;H.sp=1;hopAt(l,X,70)}}
 else{H.vy+=640*d;H.cy+=H.vy*d;const l=H.c;if(l&&H.vy>0&&H.cy>=l.y){H.cy=l.y;H.on=1;H.vy=0;hopAt(l,X,120);H.all=1}if(H.cy>220){H.cy=l?l.y:120;H.on=1}}
 for(const l of H.L)for(let i=0;i<l.h.length;i++){l.v[i]+=(-l.h[i]*260-l.v[i]*7)*d;l.h[i]+=l.v[i]*d;if(Math.random()<d*.05)l.v[i]=-80}
 H.ph+=d*15;H.all=Math.max(0,H.all-d*1.6);
 if(H.ring>0){H.ring+=d;if(H.ring>4.6)H.ring=0}else if((H.rt-=d)<0){H.rt=7;H.ring=.01}
 const tx=X-4,ty=H.cy-6;H.tail.unshift([tx,ty+Math.sin(mt*7)*1.5]);H.tail.length=Math.min(H.tail.length,16)}
function homePaint(c){const H=HM;sceneDraw(c,H.S,H.x*.8,12,W,mt);
 linesPaint(c);
 const X=W*.27|0,o={pose:H.on?'run':H.sp?'roll':H.vy<0?'up':'down',ph:H.sp&&!H.on?mt*14:H.ph,dir:1,K:1,lean:H.on?2:1,t:mt,rim:.4,big:1};if(o.pose!='roll')o.tail=Array.from({length:9},(_,i)=>[-4-i*1.3,-5-i*.5+Math.sin(mt*8-i*.7)*1.3*(1+i*.12)]);catDraw(c,X,H.cy+1,o)}
function linesPaint(c){const H=HM;for(const l of H.L){const x=l.x-H.x|0;if(x>W||x+l.w<0)continue;l.cl.forEach(([h,q],i)=>{const z=l.h[i],dn=Math.max(0,z)*.5|0,X=x+i*10,Y=l.y+dn;R(c,'#12191B',X,Y,10,13);R(c,'#2C393A',X,Y,9,11);R(c,'#4A5B5A',X,Y,9,1);R(c,'#1D2729',X,Y+10,9,1);if(h!=' '){const u=Math.min(0,z);if(u<-3){R(c,'#1B2527',X+1,Y+2,7,8)}c.drawImage(ltr(h,q),X+1,Math.round(Y+2+u))}})}}
function logo(c){const s='OVERFLOW',e=ease(clamp(bootK,0,1)),k=W<336?2:3,K=k+(1-e)*(W<300?1:1),w=8*K*8,x0=lerp((W-w)/2,W*.035+2+padL(),e),y0=lerp(44,24,e);[...s].forEach((h,i)=>{const a=Math.max(0,Math.sin(mt*2.6-i*.55))**6*5+HM.all*3*(i%2?1:.4),x=x0+i*8*K,y=y0-a;for(const[d,q]of[[K+1,'#171D1F'],[K*.7,'#A5562F']])LG(c,h,x,y+d,q,K,i);for(const[dx,dy]of[[-1,0],[1,0],[0,-1]])LG(c,h,x+dx,y+dy,'#171D1F',K,i);LG(c,h,x,y,'#F6E9CC',K,i)})}
function LG(c,h,x,y,q,K,i){c.drawImage(ltr(h,q),Math.round(x),Math.round(y),Math.round(8*K),Math.round(8*K));if(!i){const u=8*K/8;R(c,q,x+u,y-u*2,u,u*2);R(c,q,x+u*2,y-u,u,u);R(c,q,x+u*5,y-u*2,u,u*2);R(c,q,x+u*4,y-u,u,u)}}
function menuDraw(d){fitC(W*2,VH*2);mt+=d;clock+=d;AU.heat(.75);if(!boot)bootK=Math.min(1,bootK+d*2.6);
 if(!hA||hA[0].width!=W){const c=document.createElement('canvas');c.width=W;c.height=VH;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;hA=[c,x];hB=mk(W,VH);hI=hB[1].createImageData(W,VH);h32=new Uint32Array(hI.data.buffer)}
 const c=hA[1];ox.setTransform(2,0,0,2,0,0);ox.globalAlpha=1;ox.imageSmoothingEnabled=false;
 if(scr=='map'){mapDraw(ox,d);return}
 homeSet();homeStep(d);homePaint(c);ox.drawImage(hA[0],0,0);
 const home=scr=='home',r=home?HM.ring<=0?0:HM.ring<3.6?Math.min(230,HM.ring*150):Math.max(0,(4.6-HM.ring)*230):999;
 if(r>0){h32.fill(0);const X=W*.27,Y=HM.cy-8;digits(new Uint32Array(c.getImageData(0,0,W,VH).data.buffer),h32,W,VH,mt*4,home?(x,y)=>(x-X)**2+(y-Y)**2<r*r:null);hB[1].putImageData(hI,0,0);ox.drawImage(hB[0],0,0);if(home)linesPaint(ox);if(home)catDraw(ox,W*.27|0,HM.cy+1,{pose:HM.on?'run':HM.vy<0?'up':'down',ph:HM.ph,dir:1,K:1,lean:2,t:mt,mat:1,big:1})}
 if(home){logo(ox);if(boot){const s='Tap to start';if(mt%1.1<.75){const w=s.length*8,x=(W-w)/2;R(ox,'#171D1F',x-7,91,w+13,15);put(ox,s,x,95,'#F6DDA0')}}}
 else{ox.fillStyle='rgba(16,21,23,.6)';ox.fillRect(0,0,W,VH);if(scr=='fighters')arMenuArt(ox);if(scr=='cats'){const x=W*.17+padL()|0,y=134;R(ox,'#DDA24A',x-34,y,68,2);R(ox,'#6B4A24',x-30,y+2,60,3);catDraw(ox,x,y,{pose:mt%7<1.4?'duck':'idle',K:4.4,dir:1,t:mt,mat:1,breath:(mt*1.6|0)%2,blink:mt%3.1<.14,tail:Array.from({length:11},(_,i)=>[-4-i*.95-(i>7?-(i-7)*.8:0),-5-i*.95+Math.sin(mt*3+i*.4)*.8])})}}}

/* ---------- the map: one long road. Places without a name are still numbers ---------- */
const MP={x:0,sel:0,cat:-1,drag:null,v:0};const zN=()=>open_(IN)?IN+1:IE+1,nX=i=>i*BW+85;
const STP=['..#..','..#..','#####','.###.','.#.#.'],star5=(c,x,y,on)=>STP.forEach((l,j)=>{for(let i=0;i<5;i++)if(l[i]=='#')R(c,on?'#F6DDA0':'#3C4745',x+i,y+j,1,1)});
function mapOpen(){MP.sel=clamp(SV.l||0,0,NL-1);if(MP.cat<0)MP.cat=nX(MP.sel)-22;MP.x=clamp(nX(MP.sel)-W/2,0,zN()*BW-W);MP.v=0}
function mapPick(i){i=clamp(i,0,zN()-1);if(i!=MP.sel)S.bit(i%5);MP.sel=i;MP.to=clamp(nX(i)-W/2,0,zN()*BW-W);mnDraw()}
function mapDraw(c,d){const M=MP,mxX=zN()*BW-W;if(M.to!=null){M.x+=(M.to-M.x)*(1-Math.exp(-d*6));if(Math.abs(M.to-M.x)<.5)M.to=null}else if(!M.drag){M.x+=M.v*d;M.v*=Math.exp(-d*4)}M.x=clamp(M.x,0,mxX);const X=Math.round(M.x);
 for(let i=0;i<zN();i++){const x=i*BW-X;if(x>W||x+BW<-40)continue;const s=strip(i);if(!open_(i))c.globalAlpha=.8;c.drawImage(open_(i)?s.n:s.m,x-40,0);c.globalAlpha=1;if(!open_(i))for(let k=0;k<16;k++){const a=(k*37+(mt*3|0)*53+i*17)%42*4,b=(k*23+(mt*3|0)*29)%21*6;R(c,'#12191B',x+a,b,3,5);dig(c,(k+(mt*9|0))%10,x+a,b,k%4?'#6F827B':'#F6DDA0')}}
 for(let i=0;i<zN();i++){const x=nX(i)-X,y=gY(nX(i))|0,o=open_(i),dn=i<NL&&SV.cl[i],me=M.sel==i;if(x<-90||x>W+90)continue;
  if(i<NL)for(let k=0;k<3;k++){const q=x+(k-1)*30+62,yy=gY(q+X)|0,on=dn||i==SV.l&&k<(SV.p||0);if(q>x+30){R(c,'#171D1F',q-3,yy+5,8,5);R(c,on?'#F6DDA0':o?'#8A7C68':'#3C4745',q-2,yy+6,6,3)}}
  const b=me?Math.round(Math.sin(mt*5)*1.2):0,f=!o?'#2A3432':dn?'#C98A3C':'#F0E8D6',e=!o?'#51605B':dn?'#F6DDA0':'#FFFFFF',t=!o?'#6F827B':'#231B0C';
  R(c,'#171D1F',x-2,y-14,5,16);R(c,o?'#74553C':'#3C4745',x-1,y-14,3,16);R(c,'#171D1F',x-15,y-34+b,31,22);R(c,f,x-14,y-33+b,29,20);R(c,e,x-14,y-33+b,29,2);R(c,'rgba(0,0,0,.22)',x-14,y-15+b,29,2);
  if(!o){R(c,t,x-3,y-24+b,7,6);R(c,t,x-2,y-28+b,1,4);R(c,t,x+2,y-28+b,1,4);R(c,t,x-1,y-29+b,3,1)}else if(i==IE)put(c,'>>',x-7,y-27+b,t);else{const s=String(i==IN?0:i+1);num(c,s,x-(s.length*8-3)/2+.5,y-28+b,t,2)}
  if(o&&i<NL){R(c,'#171D1F',x-12,y-44+b,25,9);for(let k=0;k<3;k++)star5(c,x-10+k*8,y-42+b,k<stars(i))}
  if(me){const u=Math.round(Math.abs(Math.sin(mt*4))*3);for(let j=0;j<4;j++)R(c,'#DDA24A',x-3+j,y-54-u+j,7-j*2,1)}}
 const tx=nX(M.sel)-24,dx=tx-M.cat,go_=Math.abs(dx)>2,sp=Math.max(120,Math.abs(dx)*1.6);if(go_)M.cat+=sgn(dx)*Math.min(Math.abs(dx),sp*d);const o={pose:go_?'run':'idle',ph:mt*16,dir:go_?sgn(dx):1,K:1.25,lean:go_?2:0,t:mt,rim:.7,breath:(mt*1.6|0)%2,blink:mt%3.3<.13,mat:!open_(clamp(M.cat/BW|0,0,zN()-1)),tail:Array.from({length:10},(_,i)=>[-4-i*(go_?1.2:.9),-5-i*(go_?.4:.9)+Math.sin(mt*(go_?9:3)+i*.5)])};catDraw(c,M.cat-X,gY(M.cat)+1,o)}
function mapPointer(k,p,id){const x=p.x/VW*W;if(k=='down'){MP.drag={id,x,x0:x,px:MP.x,m:0,t:performance.now()};MP.to=null;MP.v=0;return}const D=MP.drag;if(!D||D.id!=id)return;
 if(k=='move'){const n=performance.now(),dt=Math.max(4,n-D.t)/1000,dx=x-D.x;MP.v=lerp(MP.v,-dx/dt,.4);D.t=n;D.x=x;D.m=Math.max(D.m,Math.abs(x-D.x0));MP.x=clamp(D.px-(x-D.x0),0,zN()*BW-W)}
 else{MP.drag=null;if(performance.now()-D.t>90)MP.v=0;if(D.m<7){MP.v=0;mapPick((MP.x+x)/BW|0)}else mnDraw()}}

/* ---------- the loading screen: a picture turns from numbers into a place ---------- */
const TIPS=[[0,'You are a hole in the shape of a cat.'],[0,'Saws always move the same way. Watch once, then go.'],[0,'Run and press down: you roll under things.'],[0,'Jump at a wall, then jump again.'],[0,'Some enemies are closed in front. Try from behind.'],['dash','You are safe during a dash.'],['luck','Two digits caught together make a sum.'],['luck','The faster the digit falls, the stronger it is.'],['cut','Cut is best when three enemies stand close.'],['cut','Every line of Cut gets its own random digit.'],['undo','Last in, first out: Undo takes you back 2 seconds.'],[0,'Enemies drop small graphs. Take one, then press Graph.'],[0,'On the plane, move the stick up or down: it changes a.'],[0,'A jump from a train keeps the speed of the train.']];
let tipN=0;const snapC=mk(2,2);
function snap(){const c=snapC[0];c.width=gc.width;c.height=gc.height;snapC[1].drawImage(gc,0,0)}
function wipe(work,o={}){if(ld)return;snap();paused=true;ld={t:0,ph:0,work,...o};$('mn').className='off';S.roll9();key.l=key.r=key.d=key.jump=0;pts.clear()}
function load(n,work){const L=LEVELS[n],P3=L.parts,a=TIPS.filter(t=>!t[0]||has(t[0])),i=n==IH?NL-1:n;wipe(work,{card:1,i,name:n==IE?INF.day?'Level of the day':'Floor '+INF.floor:n==IH?BK[L.boss].name:P3?P3[part].n:L.n,top:P3?`Level ${n+1}. ${L.n}`:n==IE?'Infinity':n==IH?'Boss Hall':'A secret page',dots:P3?part:-1,tip:midOf(n,part)&&BK[midOf(n,part)[0]].an?`${BK[midOf(n,part)[0]].name} waits on this road${midOf(n,part)[1]<1?', for a friendly match':midOf(n,part)[1]<1.3?'. He is angry':'. Now it is serious'}.`:P3&&P3[part].meet&&!SV.un['m_'+P3[part].meet]?'Somebody is waiting for you on this road.':midOf(n,part)?`${BK[midOf(n,part)[0]].name} is on this road${midOf(n,part)[1]>1?', and it is stronger now':''}.`:!SV.t&&!n&&!part?TIPS[0][1]:a[tipN++%a.length][1]})}
let hole;function iris(k){/* the world closes into a cat-shaped window */
 if(!hole){hole=mk(44,44);catDraw(hole[1],20,38,{pose:'idle',K:1,dir:1,t:0,tail:Array.from({length:9},(_,i)=>[-4-i*.9,-5-i])})}const b=wipeB;if(b[0].width!=W){b[0].width=W;b[0].height=VH}const x=b[1];x.imageSmoothingEnabled=false;x.globalCompositeOperation='source-over';x.fillStyle='#101517';x.fillRect(0,0,W,VH);if(k>.02){x.globalCompositeOperation='destination-out';x.drawImage(hole[0],W/2-20*k,VH/2-31*k,44*k,44*k)}ox.setTransform(1,0,0,1,0,0);ox.globalAlpha=1;ox.drawImage(b[0],0,0,gc.width,gc.height)}
const wipeB=mk(2,2);
function loadDraw(d){const L=ld;L.t+=d;ox.setTransform(1,0,0,1,0,0);ox.globalAlpha=1;ox.imageSmoothingEnabled=false;const CLOSE=.42,OPEN=.5,DUR=L.card?1.9:.06;
 if(L.ph==0){ox.drawImage(snapC[0],0,0,gc.width,gc.height);const q=clamp(L.t/CLOSE,0,1);iris(46*(1-q)**2.4);if(q>=1){fitC(W*2,VH*2);L.ph=1;L.t=0;L.done=0;if(L.card){$('ldc').innerHTML=`<p>${L.top}</p><h1>${L.name}</h1>${L.dots>=0?`<div>${[0,1,2].map(k=>`<i class="${k<L.dots?'a':k==L.dots?'b':''}"></i>`).join('')}<span>Place ${L.dots+1} of 3</span></div>`:''}<small>${L.tip}</small>`;$('ldc').hidden=false}}return}
 if(L.ph==1){ox.setTransform(2,0,0,2,0,0);R(ox,'#101517',0,0,W,VH);
  if(L.card){const s=strip(L.i),x=Math.round(W*.06)+padL(),w=Math.min(BW,W*.42|0),y=34,h=112,q=clamp(L.t/(DUR-.25),0,1),X=x+q*w;R(ox,'#6B4A24',x-4,y-4,w+8,h+8);R(ox,'#DDA24A',x-4,y-4,w+8,2);R(ox,'#101517',x-1,y-1,w+2,h+2);const sy=40;ox.drawImage(s.m,40,sy,w,h,x,y,w,h);if(q>0)ox.drawImage(s.n,40,sy,Math.max(1,q*w|0),h,x,y,Math.max(1,q*w|0),h);
   for(let k=0;k<14;k++)dig(ox,(k*3+(mt*20|0))%10,X-1+(k*7+(mt*30|0))%7,y+k*8,k%3?'#8FA39A':'#F6DDA0');catDraw(ox,X-10,y-sy+gY(L.i*BW+q*w-10)+1,{pose:'run',ph:L.t*17,dir:1,K:1.25,lean:2,t:mt,rim:.6,big:1,tail:Array.from({length:9},(_,i)=>[-4-i*1.3,-5-i*.4+Math.sin(L.t*9+i*.5)])});
   for(let k=0;k<20;k++)R(ox,k/20<q?'#DDA24A':'#2B3633',x+k*(w/20),y+h+9,w/20-1,4)}
  mt+=d;if(!L.done&&L.t>(L.card?.3:0)){L.done=1;L.work();$('title').className='';paused=true;L.t=Math.max(L.t,.3);last=performance.now()}
  if(L.done&&L.t>DUR){L.ph=2;L.t=0;$('ldc').hidden=true;S.sup&&S.dash()}return}
 if(scr)menuDraw(d);else{render();ui()}const q=clamp(L.t/OPEN,0,1);iris(46*q**2.4);if(q>=1){ld=null;$('mn').className='';if(scr)mnDraw();else{paused=false;if(L.after)L.after()}}}

/* ---------- screens ---------- */
const mn=h=>{$('mn').innerHTML=h;$('mn').hidden=!h},on_=(s,f)=>$('mn').querySelectorAll(s).forEach(b=>b.onclick=()=>{S.spin();f(b.dataset)});
const openMenu=(t,quick)=>{const f=()=>{scr=t;AR=null;$('card').hidden=true;fromGame=0;$('les').className=$('say').className='';AU.quiet(0);AU.state(0,0);AU.track('menu');if(t=='map')mapOpen();mnDraw()};if(P)SV.bank=P.bits;quick||scr&&(t=='map')==(scr=='map')?f():wipe(f)},hub=t=>openMenu(t||'home');
const head=(t,x='')=>`<div class="hd"><button class="pb" data-k="home">Back</button><h2>${t}</h2>${x}<span class="bk"><i></i>${SV.bank}</span></div>`;
const bar=(k,n)=>`<div class="rw"><div><b>${n}</b></div><button class="st" data-v="${k}" aria-label="${n} ${SET[k]} of 4">${[1,2,3,4].map(i=>`<i class="${i<=SET[k]?'on':''}"></i>`).join('')}<em>${SET[k]?'':'Off'}</em></button></div>`;
const setRows=()=>bar('m','Music')+bar('s','Sounds')+`<div class="rw"><div><b>Screen shake</b></div><button class="pb" data-v="sh">${SET.sh?'On':'Off'}</button></div>`;
const setBind=f=>on_('[data-v]',d=>{const k=d.v;SET[k]=k=='sh'?+!SET.sh:(SET[k]+4)%5;setSave();S.bit(2);f()});
const placeN=()=>{const L=LEVELS[SV.l]||LEVELS[0];return L.parts?L.parts[SV.p||0].n:L.n};
const resume=()=>{lvl=clamp(SV.l||0,0,NL-1);part=SV.p||0;const c=SV.c||40;loaded=-1;load(lvl,()=>{scr=null;mn('');playLevel(lvl,c)})};
const enter=i=>{if(i==IE&&!INF.day){INF.floor=1;infRoll()}loaded=-1;part=0;hitsL=timeL=0;go(i)};
function mnDraw(){if(arScreens())return;const old=$('mn').querySelector('.ls'),sc=old?old.scrollTop:0;let h='';$('mn').className='s_'+scr;
 if(scr=='home'){if(boot){mn('');return}const fresh=!SV.t&&!SV.cl[0],I=[['arena','Arena'],['map','Map'],...(SV.cl[0]||SV.test?[['boss','Bosses'],['lab','Lab'],['cats','Cats']]:[]),...(SV.cl[0]||has('dash')?[['book','Book']]:[]),['set','Settings']];
  mn(`<div class="hm"><button id="pl" class="pb hot"><b>${fresh?'Play':'Continue'}</b><small>${fresh?'Level 1. Village':`Level ${SV.l+1}. ${placeN()}`}</small></button><div class="gr n${I.length}">${I.map(([k,n])=>`<button class="pb" data-k="${k}">${n}</button>`).join('')}</div></div>`);$('pl').onclick=()=>{S.check();resume()}}
 if(scr=='map'){const i=MP.sel,L=LEVELS[i],o=open_(i),pr=[0,1,2].filter(k=>SV.pr[i*3+k]).length,cur=i==SV.l&&i<NL&&(SV.p>0||SV.c>40),q=(k,t)=>`<span class="${k?'y':''}"><i class="s${k?1:0}"></i>${t}</span>`;
  const tr_=trust(),nm=i==IE?'Infinity':i==IN?'Null':`${i+1}. ${o?L.n:'?'}`,ds=!o?i==IE?'Win against the last boss first':`Finish level ${i} first. This place has no name yet`:i==IE?SV.best?'Your best: floor '+SV.best:'An endless road with random laws':i==IN?'A secret page':L.parts.map((p,k)=>SV.cl[i]||i==SV.l&&k<=(SV.p||0)||SV.test?p.n:'?').join(', ');
  mn(head('Map',`<button class="pb" id="dy">Today${SV.day&&SV.day.d==dayKey()?': '+SV.day.t+' s':''}</button>`)+`<div class="mp"><div class="mi"><b>${nm}</b><small>${ds}</small>${tr_[1]&&i<NL?`<small class="tr">Friends: ${tr_[0]} of ${tr_[1]}</small>`:''}</div>${o&&i<NL?`<div class="mq">${q(SV.cl[i],'Finished')}${q(SV.st[i]&&SV.st[i].h<=6,'6 hits or fewer')}${q(pr==3,`Primes ${pr}/3`)}</div>`:''}${o?`${cur?'<button class="pb" id="fr">From start</button>':''}<button class="pb hot" id="pg">${cur?'Continue':'Play'}</button>`:''}</div>`);
  $('dy').onclick=()=>{S.check();dayRoll();loaded=-1;part=0;go(IE)};if(o){$('pg').onclick=()=>{S.check();if(cur)resume();else{INF.day=0;enter(i)}};if(cur)$('fr').onclick=()=>enter(i)}}
 if(scr=='boss')h=head('Bosses')+'<div class="ls">'+HA.map(k=>{const o=hallOpen(k);return row(o?BK[k].name:'?',o?SV.bs[k]?'Best: '+SV.bs[k]+' s':'First win: 40 bits':BK[k].an?'Win a real fight against this animal first':'Finish level '+(HBAT(k)+1),o?`<button class="pb" data-h="${k}">Fight</button>`:'',o?'':'dim')}).join('')+'</div>';
 if(scr=='lab')h=head('Lab')+'<div class="ls">'+SHOP.map((u,i)=>{const n=SV.up[u.k]||0,c=u.c[n];return row(u.n+(u.c.length>1?` ${n}/${u.c.length}`:''),u.d,c==null?'<span>Owned</span>':`<button class="pb ${SV.bank>=c?'hot':'no'}" data-b="${i}">${c}</button>`)}).join('')+'</div>';
 if(scr=='cats')h=head('Cats',`<span class="bk">${primes()}/${NL*3} primes</span>`)+'<div class="ls one">'+SKINS.map((s,i)=>{const o=SV.test||(s.k?!!SV.un[s.k]:primes()>=s.p);if(s.hid&&!o)return'';return row(s.n,o?s.hid?'The world of '+s.n+', inside your cat':'The world inside your cat':s.k?'A secret':`Needs ${s.p} primes`,o?`<button class="pb ${SV.skin==i?'hot':''}" data-s="${i}">${SV.skin==i?'On':'Wear'}</button>`:'<span>Locked</span>','')}).join('')+'</div>';
 if(scr=='book')h=head('Book',`<button class="pb ${sub=='pow'?'hot':''}" data-q="pow">Powers</button><button class="pb ${sub=='prog'?'hot':''}" data-q="prog">Programs</button><button class="pb ${sub=='team'?'hot':''}" data-q="team">Friends</button><button class="pb ${sub=='note'?'hot':''}" data-q="note">Notes</button>`)+'<div class="ls">'+(sub=='note'?noteRows():sub=='prog'?progRows():sub=='team'?teamRows():[['dash','Dash','Fast and safe for a moment'],['luck','Fortune','Roll a power, catch a digit, use it'],['cut','Cut','Stop time, draw lines, each has a random digit']].map(([k,n,d])=>row(has(k)?n:'?',has(k)?d:'You will find it in level 1','',has(k)?'':'dim')).join('')+RW.map((r,i)=>{const o=SV.test||SV.cl[i];return row(o?r.t:'?',o?r.d:'Finish level '+(i+1),'',o?'':'dim')}).join('')+SUP.map((s,i)=>row(supers().includes(i)?s.n:'Rare relic',supers().includes(i)?'Super Fortune: '+s.s:'Hidden in a level','',supers().includes(i)?'':'dim')).join(''))+'</div>';
 if(scr=='set')h=head('Settings')+'<div class="ls">'+setRows()+`<div class="rw"><div><b>No sound?</b><small id="si">Engine: ${AU.info}</small></div><button class="pb" id="rp">Try again</button></div><div class="rw"><div><b>Save code</b><small>Take your progress to another place</small></div><button class="pb" id="cs">Open</button></div><div class="rw"><div><b>New game</b><small>Deletes all progress</small></div><button class="pb" id="nw">Reset</button></div><div class="rw"><div><b>Test mode</b><small>Opens everything</small></div><button class="pb" id="tm">${SV.test?'On':'Off'}</button></div></div>`;
 if(h)mn(h);const ls=$('mn').querySelector('.ls');if(ls)ls.scrollTop=sc;
 on_('[data-k]',d=>openMenu(d.k));on_('[data-p]',d=>{SV.pq=d.p;S.heart();save();lu='';mnDraw()});on_('[data-q]',d=>{sub=d.q;mnDraw();$('mn').querySelector('.ls').scrollTop=0});
 on_('[data-h]',d=>{LEVELS[IH].boss=d.h;loaded=-1;RSTG=null;part=0;go(IH)});
 on_('[data-b]',d=>{const u=SHOP[d.b],n=SV.up[u.k]||0,c=u.c[n];if(SV.bank<c)return;SV.bank-=c;if(P)P.bits=SV.bank;SV.up[u.k]=n+1;if(u.k=='heart')CFG.hp=maxHp();S.check();save();mnDraw()});
 on_('[data-s]',d=>{SV.skin=+d.s;hole=null;S.heart();save();mnDraw()});
 if(scr=='set'){setBind(mnDraw);$('rp').onclick=()=>{AU.repair();setTimeout(()=>{S.check();if($('si'))$('si').textContent='Engine: '+AU.info},500)};$('tm').onclick=()=>{SV.test=!SV.test;save();mnDraw()};$('cs').onclick=codeCard;$('nw').onclick=()=>{mn('<div class="ps"><h2>New game?</h2><p>This deletes your progress, bits and cats.</p><button class="pb hot" id="no">No, go back</button><button class="pb" id="ys">Yes, delete all</button></div>');$('no').onclick=mnDraw;$('ys').onclick=newGame}}}

/* ---------- pause: only what you need in the middle of a jump ---------- */
let pz=0,mx0=0;
function pauseGame(){if(AR&&!scr){arPause();return}if(mode!='play'||cut||st||scr||ld||pz)return;pz=1;paused=true;mx0=mx;mx=1;save();pauseDraw()}
function pauseEnd(){pz=0;mx=mx0;paused=false;mn('')}
function pauseDraw(s){const L=LEVELS[lvl];$('mn').className='s_pause';
 if(s){mn('<div class="ps wide"><h2>Settings</h2>'+setRows()+'<button class="pb hot" id="bk">Back</button></div>');setBind(()=>pauseDraw(1));$('bk').onclick=()=>pauseDraw();return}
 mn(`<div class="ps"><h2>Pause</h2><p>${L.parts?`${PT().n}, place ${part+1} of 3`:lvl==IH?BK[L.boss].name:lvl==IE&&!INF.day?'Floor '+INF.floor:L.n}</p><button class="pb hot" id="cn">Continue</button><button class="pb" id="rs">Start this place again</button><button class="pb" id="se">Settings</button><button class="pb" id="lv">Leave</button></div>`);
 $('cn').onclick=pauseEnd;$('rs').onclick=()=>{pz=0;mx=0;mn('');go(lvl)};$('se').onclick=()=>{S.spin();pauseDraw(1)};$('lv').onclick=()=>{pz=0;mx=0;mn('');openMenu(lvl==IH?'boss':lvl<NL?'home':'map')}}
const menu=pauseGame,mapCard=()=>hub('map');
const backKey=()=>{if(ld)return;if(AR&&!scr){arPause();return}if(scr=='fighters'){openMenu('arena');return}if(pz)pauseEnd();else if(scr&&scr!='home')openMenu('home');else pauseGame()};

/* a small picture on the map for every new land: the first thing that grows there, and who lives there */
function landNew(c,g,i){const L=LEVELS[i],dk0=wcC,sx=[24,128];const w0=wc;const old=gh.length;const k=L.ally||{tree:'owl',bazaar:'mag',volcano:'rac',plains:'frog',coast:'oct',heap:'spi',lake:'snake',grove:'deer',orbit:'hare',turing:'mag',hotel:'wolf',stones:'fox'}[L.id];
 for(const[n,x]of sx.entries()){const d=L.dc[n*2%L.dc.length],G=g(x)+2;if(DECO[d]){LV.lights.length=Math.max(0,LV.lights.length);const q=LV.lights.length;DECO[d](c,x-(d=='stall'||d=='doorh'||d=='cell10'?16:d=='cable'?30:0),G,d=='reel'?14:.85);LV.lights.length=q}}
 if(k)beast(c,k,62,g(62)+1,{K:1.15,dir:1,t:i,rim:.6})}
const progRows=()=>PO.map(k=>{const o=SV.test||SV.un['p_'+k];return row(o?PG[k].n+' · '+PG[k].c:'?',o?PG[k].d+(strong(k)?' Stronger.':''):'Somebody will show it to you',o?`<button class="pb ${curP()==k?'hot':''}" data-p="${k}">${curP()==k?'On':'Use'}</button>`:'',o?'':'dim')}).join('');
const teamRows=()=>AK.map(k=>{const o=SV.test||SV.un['m_'+k],b=SV.un['s_'+AN[k].pg],q=!!SV.cl[LV_TREE];return row(o?AN[k].n+', '+AN[k].f.replace('the ','')+(b?' · friend again':q?' · against you':' · friend'):'?',o?TEAM[k]:'You will meet','',o?'':'dim')}).join('');
const TEAM={hare:'Zeno of Elea asked: if you always run half of the way, do you ever arrive? The sum says yes.',fox:'"goto" was an old command: jump to any line of a program. Strong, and dangerous.',tort:'A limit is where something goes, even if it never arrives.',deer:'Phi, 1.618, is the golden ratio. Leaves and seeds turn by the golden angle.',wolf:'fork() makes a copy of a running program. Both go on from the same line.',rac:'Quicksort: take one, put the small ones left and the big ones right, repeat.',mag:'A hash turns any thing into a box number. So you find it at once.',oct:'Threads are many small works inside one program, at the same time.',frog:'The Monte Carlo method: try at random many times, then count.',spi:'A graph is dots and lines. Maps, friends and the internet are graphs.',owl:'Binary search: 1000 pages, only 10 questions. Each one cuts the rest in half.',snake:'XOR with a key hides a message. XOR again with the same key, and it is back.'};

function codeCard(){mn('<div class="ps wide"><h2>Save code</h2><p id="sm">Copy this text and keep it in Notes. Or paste an old one.</p><textarea id="sc" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Save code"></textarea><div class="two"><button class="pb hot" id="cc">Copy</button><button class="pb" id="cp">Paste</button><button class="pb" id="cl">Load</button></div><button class="pb" id="cb">Back</button></div>');
 const T=$('sc'),say=t=>$('sm').textContent=t;T.value=codeMake();$('cb').onclick=mnDraw;
 $('cc').onclick=async()=>{T.value=codeMake();let k=0;try{await navigator.clipboard.writeText(T.value);k=1}catch(e){try{T.focus();T.select();T.setSelectionRange(0,99999);k=document.execCommand('copy');if(k)T.blur()}catch(e){}}say(k?'Copied. Now paste it into Notes.':'Select the text and copy it by hand.');if(k)S.heart()};
 $('cp').onclick=async()=>{T.value='';try{T.value=await navigator.clipboard.readText();say(T.value?'Now press Load.':'Nothing is copied yet.')}catch(e){T.focus();say('Hold your finger on the field and choose Paste.')}};
 $('cl').onclick=()=>{const o=codeRead(T.value);if(!o){say('This code is broken or not full. Nothing changed.');return}const n=clamp(o.l,0,NL-1);mn('<div class="ps"><h2>Load it?</h2><p>Level '+(n+1)+', '+(+o.bank||0)+' bits. It replaces the progress you have here now.</p><button class="pb hot" id="ys">Yes, load</button><button class="pb" id="no">No, go back</button></div>');$('no').onclick=mnDraw;$('ys').onclick=()=>{codeLoad(o);S.sup(2)}}}
