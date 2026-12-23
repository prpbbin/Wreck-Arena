/* The hero: a cat-shaped window. Drawn from parts, so every pose can stretch and lean. */
const SKYC=['#9DB6BC','#A6BBBD','#B2C2BD','#C2CABB','#D6D0B2','#E4CDA5','#E9C79C','#EDC090','#A3AE9F','#83957F','#728060','#6F8049','#6F8049','#5E7040','#5E4636'].map(h=>rgba(...hx(h)));
const CN=40,CX=20,CY=34,cmask=new Uint8Array(CN*CN),cbuf=[mk(170,170)],INK32=rgba(23,29,31),CHK=rgba(139,147,140),EYE=rgba(240,232,214),EYD=rgba(51,39,31),SUN=rgba(248,233,196);
const cput=(x,y,v=1)=>{x=Math.round(x)+CX;y=Math.round(y)+CY;if(x>=0&&y>=0&&x<CN&&y<CN)cmask[y*CN+x]=v},cbox=(x,y,w,h,v)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)cput(x+i,y+j,v)};
const cline=(x0,y0,x1,y1,w=2)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)|0;for(let i=0;i<=n;i++){const t=i/n;for(let k=0;k<w;k++)cput(x0+(x1-x0)*t+k,y0+(y1-y0)*t)}};
/* a: pose name, ph: run phase, look, tail points (relative to feet, already in screen pixels) */
function catDraw(c,sx,sy,o){
 const{pose:a,ph=0,dir=1,K=1,qx=1,qy=1,tail,mat,rim=0,t=0,flash=0}=o;cmask.fill(0);
 let lean=o.lean||0,hy=0,ey=0,ex=0;const B=(o.blink?1:2),L=y=>Math.round(lean*(-y)/14);
 if(a=='roll'){for(let j=-6;j<=6;j++){const w=Math.sqrt(40-j*j);for(let i=-w;i<=w;i++)cput(i,j-6)}for(const k of[.5,1.25]){const q=ph+k;cput(Math.cos(q)*7,-6+Math.sin(q)*7);cput(Math.cos(q)*8,-6+Math.sin(q)*8);cput(Math.cos(q+.16)*7,-6+Math.sin(q+.16)*7)}const q=ph+1.6;cbox(Math.cos(q)*3,-6+Math.sin(q)*3,1,2,2)}
 else{
  let f1=[-3,0],f2=[2,0],ar=null,hip=-4;
  if(a=='idle'){hy=o.breath?1:0}
  if(a=='run'){const w=o.big?6.5:4.6;f1=[Math.cos(ph)*w-1,Math.min(0,-Math.sin(ph)*3.4)];f2=[-Math.cos(ph)*w-1,Math.min(0,Math.sin(ph)*3.4)];hy=Math.abs(Math.sin(ph))>.6?-1:0;ar=[[2+Math.cos(ph)*3,-4]]}
  if(a=='up'){f1=[-5,1];f2=[-1,2];ar=[[5,-8]];hy=-1}
  if(a=='down'){f1=[-4,-1];f2=[3,-1];ar=[[6,-9],[-5,-9]];hy=0;ey=1}
  if(a=='wall'){f1=[4,-1];f2=[4,-4];ar=[[5,-8]];ex=-3}
  if(a=='wrun'){f1=[4,Math.sin(ph)*4-2];f2=[4,-Math.sin(ph)*4-2];ar=[[5,-9]];ey=-1}
  if(a=='dash'){f1=[-8,-2];f2=[-7,-4];ar=[[6,-6]];hy=2}
  if(a=='skid'){f1=[4,0];f2=[1,0];ar=[[-4,-6]]}
  if(a=='duck'){hy=4;hip=-3}
  if(a=='hit'){f1=[-5,0];f2=[4,0];ar=[[7,-7+(o.k||0)*3]];hy=0}
  if(a=='dive'){f1=[-2,-13];f2=[1,-14];hip=-9;ar=[[2,0],[0,1]];hy=6}
  const bx=y=>L(y);
  cline(-3+bx(hip),hip,f1[0],f1[1]-1);cline(1+bx(hip),hip,f2[0],f2[1]-1);cput(f1[0]+2,f1[1]-1);cput(f2[0]+2,f2[1]-1);
  if(a!='duck'&&a!='dive')for(let y=-8;y<=-4;y++)cbox((y<-6?-3:-4)+bx(y),y+(hy>1?1:0),y<-6?6:8,1);else cbox(-5,-5,10,4);
  if(ar)for(const p of ar)cline(0+bx(-7),-7+(hy>1?1:0),p[0],p[1]);
  const top=[[4,-13],[5,-12],[5,-11],[5,-10],[5,-9],[4,-8]];for(const[w,y]of top)cbox(-w-1+bx(y),y+hy,w*2+2,1);
  const e=bx(-14);for(const s of[-1,1]){const x=s<0?-5:3;cbox(x+e,-14+hy,2,1);cput(x+(s<0?0:1)+e,-15+hy-(o.ear?0:0))}
  if(flash!=2){cbox(-2+ex+bx(-10)+1,-11+hy+ey+(2-B),1,B,2);cbox(2+ex+bx(-10)+1,-11+hy+ey+(2-B),1,B,2)}
 }
 if(tail)tail.forEach((p,i)=>{const x=(p[0]*dir),y=p[1];if(i<tail.length-1){const n=tail[i+1];cline(x,y,n[0]*dir,n[1],i<tail.length-4?2:1)}});
 /* paint with scale, so squash, stretch and the giant cat are all the same picture */
 const KN=SKINS[SV.skin]||SKINS[0],w=Math.ceil(CN*K*qx)+4,h=Math.ceil(CN*K*qy)+4,[bc,bx2]=cbuf[0];if(bc.width<w||bc.height<h){bc.width=w;bc.height=h}
 const im=bx2.createImageData(w,h),p=new Uint32Array(im.data.buffer),ox=Math.round(CX*K*qx)+2,oy=Math.round(CY*K*qy)+2,rimc=rim>0?(((rim*255)|0)<<24|0xD0C4B8)>>>0:0;
 const at=(i,j)=>{const u=Math.floor((i-ox)/(K*qx)+CX+.5/K),v=Math.floor((j-oy)/(K*qy)+CY+.5/K);const uu=dir>0?u:CN-1-u+1;return uu<0||v<0||uu>=CN||v>=CN?0:cmask[v*CN+uu]};
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const m=at(i,j);let q=0;if(m){
   if(flash==1)q=EYE;else if(m==2)q=mat?EYD:KN.e;
   else{const ly=(j-oy)/(K*qy)+15,lx=(i-ox)/(K*qx);if(mat)q=(ly-8.5)**2+(lx+.5)**2<3.4?KN.s:KN.c[clamp(ly|0,0,14)];else{q=KN.i;const x=i-ox+200,cc=x>>2,yy=j+(t*(9+cc%3*4)|0),d=yy%6;if((ly>8.4||K>2&&ly>7)&&x%4<3&&d<5&&DG[((yy/6|0)*7+cc*3)%10][d*3+x%4])q=KN.d}}}
  else if(rimc&&(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1)))q=rimc;p[j*w+i]=q}
 bx2.clearRect(0,0,bc.width,bc.height);bx2.putImageData(im,0,0);c.drawImage(bc,0,0,w,h,Math.round(sx)-ox,Math.round(sy)-oy,w,h);
}
