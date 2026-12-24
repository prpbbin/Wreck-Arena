/* The world: terrain with real slopes, objects, and all static art. */
const VH=180,WH=960,INKC='#171D1F';
const $=i=>document.getElementById(i),rnd=(a=1,b=0)=>b+Math.random()*(a-b),clamp=(v,a,b)=>v<a?a:v>b?b:v,sgn=v=>v<0?-1:1,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]};
let seed=11;const sr=(a=1,b=0)=>b+(seed=(seed*16807)%2147483647)/2147483647*(a-b);
const R=(c,f,x,y,w,h)=>{c.fillStyle=f;c.fillRect(Math.floor(x),Math.floor(y),w,h)};
const disc=(c,f,x,y,q)=>{x|=0;y|=0;q|=0;c.fillStyle=f;for(let j=-q;j<=q;j++){const w=Math.sqrt(q*q-j*j+.5)|0;c.fillRect(x-w,y+j,w*2+1,1)}};
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],rgba=(r,g,b)=>(255<<24|b<<16|g<<8|r)>>>0;

/* ---------- glyphs ---------- */
const DG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'].map(s=>[...s].map(Number));
const GL={mul:'1000001,0100010,0010100,0001000,0010100,0100010,1000001',neg:'0000010,0000110,0000010,1110010,0000010,0000010,0000111',swap:'0000100,1111110,0000100,0000000,0010000,0111111,0010000',sin:'0110000,1001000,1001000,0001001,0001001,0000110,0000000',zero:'0011100,0100010,0100110,0101010,0110010,0100010,0011100',
 sum:'1111111,0110001,0011000,0001100,0011000,0110001,1111111',pi:'1111111,0100010,0100010,0100010,0100010,0100010,0100011',div:'0001000,0001000,0000000,1111111,0000000,0001000,0001000',vec:'0001000,0000100,0000010,1111111,0000010,0000100,0001000',
 T:'1111111,1001001,0001000,0001000,0001000,0001000,0011100',I:'0000110,0001001,0001000,0001000,0001000,1001000,0110000',F:'1001001,0101010,0011100,1111111,0011100,0101010,1001001',G:'0000011,0100011,1100000,0101110,0101010,0101010,1111110',H:'0001000,0000000,1111111,0000000,0011100,0100010,0011100',bit:'0110000,1001000,1001000,1001000,0110000,0000000,0000000'};
for(const k in GL)GL[k]=GL[k].split(',');
const dig=(c,n,x,y,col,s=1)=>{c.fillStyle=col;x=Math.floor(x);y=Math.floor(y);const d=DG[n];for(let i=0;i<15;i++)if(d[i])c.fillRect(x+i%3*s,y+(i/3|0)*s,s,s)};
const num=(c,n,x,y,col,s=1)=>{for(const k of String(n)){dig(c,+k,x,y,col,s);x+=4*s}return x};
const glyph=(c,g,x,y,col,s=1)=>{c.fillStyle=col;x=Math.floor(x);y=Math.floor(y);GL[g].forEach((l,j)=>{for(let i=0;i<7;i++)if(l[i]=='1')c.fillRect(x+i*s,y+j*s,s,s)})};
const spr=(c,a,x,y,m,flip,vf)=>{x=Math.round(x);y=Math.round(y);const h=a.length,w=a[0].length;for(let j=0;j<h;j++){const l=a[vf?h-1-j:j];for(let i=0;i<w;i++){const k=m[l[flip?w-1-i:i]];if(k){c.fillStyle=k;c.fillRect(x+i,y+j,1,1)}}}};

/* ---------- level: a pencil that draws the ground from left to right ---------- */
const PIT=9999;let LW=0;const gh=[],deco=[],LV={ents:[],sol:[],items:[],bits:[],checks:[],springs:[],pads:[],marks:{},zones:[],vecs:[],hubs:[],ports:[],lights:[],haz:[],amb:[],les:[]};
let gyy=790,gx=0,hh=0,TH,ce=null;const rh=[];
const rp=n=>{for(let i=0;i<n;i++)rh.push(hh)},f=n=>{rp(n);for(let i=0;i<n;i++)gh.push(gyy);gx+=n},s=(n,d)=>{rp(n);const y=gyy;for(let i=1;i<=n;i++)gh.push(y+d*ease(i/n));gyy+=d;gx+=n},r=(n,d)=>{rp(n);const y=gyy;for(let i=1;i<=n;i++)gh.push(y+d*i/n);gyy+=d;gx+=n},g=n=>{rp(n);for(let i=0;i<n;i++)gh.push(PIT);gx+=n},cl=d=>{gyy+=d};
const D=(k,dx,...a)=>deco.push([k,gx+dx,...a]),e=(k,dx,o)=>LV.ents.push({k,x:gx+dx,...o}),so=(k,dx,dy,w,h,o)=>LV.sol.push({k,x:gx+dx,y:gyy+dy,w,h,...o}),it=(k,dx,dy)=>LV.items.push({k,x:gx+dx,y:gyy+dy});
const line=(dx,n,st=14,dy=-16)=>{for(let i=0;i<n;i++)LV.bits.push({x:gx+dx+i*st,rel:dy})},arc=(dx,w,n,hh,base=-14)=>{for(let i=0;i<n;i++){const t=i/(n-1);LV.bits.push({x:gx+dx+w*t,y:gyy+base-Math.sin(t*Math.PI)*hh})}},col=(dx,n,st=16,dy=-20)=>{for(let i=0;i<n;i++)LV.bits.push({x:gx+dx,y:gyy+dy-i*st})};
const ck=dx=>LV.checks.push({x:gx+dx}),spg=(dx,v=330)=>LV.springs.push({x:gx+dx,v}),pad=(dx,d=1)=>LV.pads.push({x:gx+dx,d});
/* ---------- pixels ---------- */
const [wcC,wc]=mk(8,8);let wpx;
const gyAt=x=>{x=clamp(x|0,0,LW-1);let k=0;while(gh[x]==PIT&&k<300){k++;if(gh[x-k]!=PIT&&x-k>=0)return gh[x-k];if(x+k<LW&&gh[x+k]!=PIT)return gh[x+k]}return gh[x]};
let BG=null,dawnC=null;
function paintSkies(){const k0=keyOf(TH),kp=PAL[k0]||{},kn=TH.of||k0;AU.place({v_night:'night',f_deep:'deep',m_storm:'storm',summit:'snow',u_low:'snow',orig:'vale',rail:'dune',fair:'town',lib:'hotel',light:'storm'}[kn]||kp.k);BG=scene(k0);if(!dawnC){const[c,x]=mk(460,VH);dawnC=c;const L=skyPaint({sky:['#5F9CC4','#9CC4CC','#DCDDC0','#F9DFA6','#FACB8E'],sun:[230,104,16,'#FFFBE6','#FFE2A0']},460);x.drawImage(toCv(L),0,0)}/* the first drawing of a big picture is slow: do it now, behind the loading screen */const[,wx]=mk(W,VH);sceneDraw(wx,BG,0,4,W,0)}
function drawDeco([k,x,a=1,b]){if(k=='eq0'){b=['x² + y² = r²','∫ f(x) dx','a → b','0 / 0','n!','log₂ n','e = 2.718','∀x ∃y'][Math.abs(x*7|0)%8];k='eq';a=-70-(x|0)%40}
 const c=wc,G=gyAt(x)+3;x|=0;
 if(k=='mush')for(const[d,h2]of[[-8,12],[0,20],[9,9]]){R(c,'#D8CDB4',x+d-1,G-h2,3,h2);disc(c,d?'#8F4F3D':'#A5633F',x+d,G-h2,h2*.4);c.clearRect(x+d-h2*.45,G-h2+1,h2*.4,h2*.45);c.clearRect(x+d+2,G-h2+1,h2*.45,h2*.45);R(c,'#F0E8D6',x+d-2,G-h2-2,2,2)}
 if(k=='light'){for(let j=0;j<86;j++){const w=8+j*.09|0;R(c,(j/14|0)%2?'#B5523F':'#E8E0CC',x-w,G-86+j,w*2,1);R(c,'rgba(0,0,0,.14)',x-w,G-86+j,4,1)}R(c,'#4A443C',x-11,G-90,22,4);R(c,'#FBE3A6',x-6,G-101,12,11);R(c,'#4A443C',x-8,G-105,16,4)}
 if(k=='crate')for(let i=0;i<a;i++){const y=G-20*(i+1),X=x+(i%2)*5,q=['#A5533F','#4C7A86','#B58A42'][i%3];R(c,q,X,y,38,20);R(c,'rgba(255,255,255,.18)',X,y,38,2);R(c,'rgba(0,0,0,.22)',X,y+18,38,2);for(let k=5;k<36;k+=6)R(c,'rgba(0,0,0,.16)',X+k,y+3,2,14)}
 if(k=='crane'){R(c,'#8A6236',x,G-120,6,120);for(let i=0;i<120;i+=10)R(c,'#6B4B2A',x,G-i,6,2);R(c,'#8A6236',x-24,G-120,110,5);R(c,'#4A443C',x+70,G-115,1,34);R(c,'#4C7A86',x+56,G-82,30,16);R(c,'#5C4534',x-24,G-115,16,12)}
 if(k=='gear'){for(let i=0;i<12;i++){const q=i*.524;R(c,'#6E5538',x+Math.cos(q)*(a+3)-3,G-34+Math.sin(q)*(a+3)-3,7,7)}disc(c,'#6E5538',x,G-34,a);disc(c,'#8A6B45',x,G-34,a-3);disc(c,'#54402B',x,G-34,a*.4);R(c,'#54402B',x-2,G-34,4,36)}
 if(k=='mill'){for(let j=0;j<74;j++){const w=11+j*.12|0;R(c,j%9==0?'#A08D70':'#C6B293',x-w,G-74+j,w*2,1);R(c,'#AD9A7D',x-w,G-74+j,4,1)}for(let j=0;j<14;j++)R(c,j%3==2?'#7A4233':'#8F4F3D',x-j,G-88+j,j*2+1,1);R(c,'#5C4534',x-5,G-20,11,21);R(c,'#F3D79A',x-3,G-52,7,9);R(c,'#5C4534',x,G-52,1,9);LV.hubs.push({x,y:G-70,mill:1})}
 if(k=='cry'){LV.lights.push({x,y:G-14*a,r:46*a});for(const[d,h2,w]of[[-9,13,5],[7,16,6],[0,27,8]]){const H=h2*a|0,q=w*a|0;for(let j=0;j<H;j++){const t=j/H,v=t<.3?t/.3*q:q;R(c,'#4F8F8C',x+d*a-v/2-(H-j)*d*-.03,G-H+j,Math.max(1,v|0),1);R(c,'#A9DDD2',x+d*a-v/2-(H-j)*d*-.03,G-H+j,Math.max(1,v*.35|0),1)}}}
 if(k=='eq'){c.font='26px "Jersey 10",monospace';c.fillStyle=TH.ink?'rgba(34,40,43,.6)':'rgba(232,226,210,.62)';c.fillText(b,x,G+a);c.fillStyle=TH.ink?'rgba(34,40,43,.25)':'rgba(232,226,210,.3)';c.fillRect(x,G+a+7,c.measureText(b).width,2)}
 if(k=='tree'){const q=a;R(c,'#4B3829',x-3,G-44*q,6,46*q);R(c,'#614A36',x,G-44*q,2,46*q);[['#4C6140',38,20],['#5F7646',35,18],['#7A8B4E',23,13],['#97A05C',12,10]].forEach((l,j)=>{for(let i=0;i<l[1];i++)disc(c,l[0],x+sr(.5,-.5)*(40-j*5)*q-j*1.5,G-62*q+sr(.5,-.5)*(28-j*4)*q-j*3,(7-j*1.4)*q)})}
 if(k=='pine'||k=='spine'){const h=54*a|0,sn=k=='spine';R(c,'#43352B',x-2,G-12,4,14);for(let t=0;t<5;t++){const y0=G-h+t*h*.17,hh=h*.26|0;for(let j=0;j<hh;j++){const w=(j*.62+t*1.5)|0;R(c,j>hh-3?'#33483C':'#3F5A48',x-w,y0+j,w*2+1,1);R(c,'#52705A',x-w,y0+j,Math.max(1,w*.6|0),1);if(sn&&j<hh*.55)R(c,'#DDE2E0',x-w,y0+j,w*1.5|0,1)}}}
 if(k=='house'){const w=a,h=b,y=G-h;R(c,'#C6B293',x,y,w,h+3);R(c,'#AD9A7D',x,y,5,h+3);for(let i=0;i<w/2;i++)R(c,'#B7A385',x+6+sr(w-10),y+3+sr(h-6),3,1);for(let i=0;i<17;i++)R(c,i%3==2?'#7A4233':'#8F4F3D',x-5+i,y-i,w+10-i*2,1);R(c,'#6A392D',x-5,y,w+10,1);R(c,'#7B6655',x+w-13,y-19,6,13);R(c,'#5F4E42',x+w-14,y-20,8,2);const d=x+(w/2|0)-5;R(c,'#5C4534',d,G-21,11,22);R(c,'#6F5440',d+1,G-20,9,21);R(c,'#DDA24A',d+8,G-10,1,1);for(const p of[x+7,x+w-14]){R(c,'#5C4534',p-1,y+9,9,11);R(c,'#F3D79A',p,y+10,7,9);R(c,'#5C4534',p+3,y+10,1,9);R(c,'#5C4534',p,y+14,7,1)}}
 if(k=='fence')for(let i=0;i<a;i++){const y=gyAt(x+i)+2;if(i%8==2||i%8==3)R(c,'#6B5542',x+i,y-15,1,15);R(c,'#7C6650',x+i,y-12,1,2);R(c,'#7C6650',x+i,y-7,1,1)}
 if(k=='lamp'){R(c,'#4A443C',x,G-40,2,40);R(c,'#4A443C',x-3,G-42,8,2);R(c,'#F3D79A',x-2,G-40,6,6);R(c,'#4A443C',x-3,G-34,8,1)}
 if(k=='bush')for(let i=0;i<12;i++)disc(c,['#4C6140','#5F7646','#7A8B4E'][i/4|0],x+sr(24),G-4-sr(7),4-(i>>2));
 if(k=='scarehay'){disc(c,'#A8873F',x,G-9,9);disc(c,'#C6A354',x,G-10,7);disc(c,'#A8873F',x,G-9,4);disc(c,'#C6A354',x,G-9,2)}
 if(k=='rock'){for(let i=0;i<4;i++){const q=8-i*2;disc(c,i%2?'#8C8574':'#7A7567',x+i*5-6,G-q/2,q)}}
 if(k=='ruin'||k=='column'){const h=k=='column'?70:40;for(const o of k=='ruin'?[0,30]:[0]){const H=h-(o?14:0);R(c,'#837E72',x+o,G-H,9,H+3);R(c,'#9B9588',x+o,G-H,3,H+3);R(c,'#6E6A60',x+o+7,G-H,2,H+3);for(let y=G-H+8;y<G;y+=9)R(c,'#6E6A60',x+o,y,9,1);R(c,'#9B9588',x+o-2,G-H-3,13,3)}if(k=='ruin')R(c,'#837E72',x-3,G-h-8,sr(20,14)|0,5)}
}
function buildLevel(n){
 const L=LEVELS[n];seed=L.inf?INF.seed%900000+INF.floor*31+7:11+(L.o??n+40)*97+part*1013;gh.length=deco.length=rh.length=0;for(const k in LV)if(k!='marks'&&k!='gate'&&k!='meet')LV[k].length=0;plan(n);LW=gh.length;
 ce=null;if(TH.cave){const a=new Float32Array(LW);for(let x=0;x<LW;x++)a[x]=rh[x]?gyAt(x)-rh[x]-Math.abs(Math.sin(x*.05))*14-Math.abs(Math.sin(x*.017+1))*22:-400;ce=new Float32Array(LW);for(let x=0;x<LW;x++){let m=a[x];for(let d=-44;d<=44;d+=4){const q=a[clamp(x+d,0,LW-1)];if(q<m)m=q}ce[x]=m}}
 paintSkies();wcC.width=LW;wcC.height=WH;wc.imageSmoothingEnabled=false;deco.forEach(drawDeco);
 const im=wc.getImageData(0,0,LW,WH),p=new Uint32Array(im.data.buffer),h=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},vn=(x,y,q)=>{const a=Math.floor(x/q),b=Math.floor(y/q),u=ease(x/q-a),v=ease(y/q-b);return lerp(lerp(h(a,b),h(a+1,b),u),lerp(h(a,b+1),h(a+1,b+1),u),v)};
 const G=hx(TH.g),Lc=hx(TH.l),A=hx(TH.d),K=hx(TH.k),Tt=hx(TH.t),tf=(TH.tuft||[]).map(q=>rgba(...hx(q)));
 const rock=(x,y,d)=>{const n=vn(x,y*1.7+vn(x,y,40)*30,9)*.6+vn(x,y*2.4,22)*.4,st=TH.strata&&((y+vn(x,0,60)*40|0)%23)<2,q=st||n<.36?K:n>.62?Tt:A,sh=1-Math.min(TH.cave?.62:.5,d*(TH.cave?.006:.0028));return[q[0]*sh,q[1]*sh,q[2]*sh]};
 let a0=0;for(let x=0;x<LW;x++){const y0=gh[x];
  if(ce&&ce[x]>-300){const c=ce[x]|0;for(let y=0;y<c;y++){const d=c-y;let q=d<2?Lc.map(v=>v*.55):d<4+h(x>>1,4)*3?G.map(v=>v*.6):rock(x,y,d);p[y*LW+x]=rgba(q[0]|0,q[1]|0,q[2]|0)}if(h(x,21)<.1){const n=h(x,22)*10|0;for(let k=0;k<n;k++)p[(c+k)*LW+x]=rgba(G[0]*.6|0,G[1]*.6|0,G[2]*.6|0)}}
  if(y0==PIT){if(TH.isle||TH.open)continue;let a=x,b2=x;while(gh[a]==PIT)a--;while(gh[b2]==PIT)b2++;const pt=Math.max(gh[a],gh[b2])+14|0;for(let y=pt;y<WH;y++){if(!TH.sea&&!TH.lava&&!TH.water&&y<pt+16&&h(x>>1,y>>1)>(y-pt)/16)continue;const v=clamp(36-(y-pt)*.14,15,36)*(TH.cave?.5:1);if(TH.lava||TH.water){const d=y-pt,v2=h(x>>3,y>>1);let q;if(TH.lava)q=d<2?[255,246,190]:v2<.12?[255,196,84]:[246-d*.7,130-d*1.1,48-d*.3];else{const a=hx(TH.water[0]),b=hx(TH.water[1]),k=Math.min(1,d/60);q=d<2?[232,236,220]:v2<.1?a.map(v=>v*1.15):a.map((v,i)=>v+(b[i]-v)*k)}p[y*LW+x]=rgba(clamp(q[0],24,255)|0,clamp(q[1],16,255)|0,clamp(q[2],16,255)|0);continue}if(TH.sea){const d=y-pt,q=d<2?[220,230,226]:h(x>>3,y>>1)<.12?[122,158,168]:[70-d*.2,106-d*.25,122-d*.25];p[y*LW+x]=rgba(Math.max(20,q[0])|0,Math.max(40,q[1])|0,Math.max(52,q[2])|0);continue}p[y*LW+x]=rgba(v*1.05|0,v|0,v*1.02|0)}continue}
  const top=Math.round(y0),gt=3+h(x>>1,5)*4+(TH.snow?2:0),pl=gh[Math.max(0,x-1)],pr=gh[Math.min(LW-1,x+1)],side=pl==PIT||pl-y0>12?1:pr==PIT||pr-y0>12?-1:0;
  let bot=WH;if(TH.isle||TH.chalk){let a=x,b2=x;while(a>0&&gh[a-1]!=PIT)a--;while(b2<LW-1&&gh[b2+1]!=PIT)b2++;const w=b2-a,t=(x-a)/(w||1);if(TH.isle)bot=Math.min(WH,top+16+Math.sin(t*Math.PI)**.6*Math.min(130,w*.42)+vn(x,3,7)*14|0)}
  for(let y=top;y<bot;y++){const d=y-top;let q;
   if(TH.chalk){const ln=d<2||side&&d>1||x>0&&Math.abs(pl-y0)>12;q=d<2?Lc.map(v=>v*(h(x>>1,y)<.12?.55:1)):(x+y)%14==0&&d<34&&h(x>>2,y>>2)<.7?(TH.ink?[190,184,166]:[94,112,104]):A}
   else{q=d==0?Lc:d<gt?G:rock(x,y,d);if(side&&d>2)q=q.map(v=>v*(side>0?1.12:.74));if(TH.isle&&bot-y<5)q=q.map(v=>v*.72)}
   p[y*LW+x]=rgba(Math.min(255,q[0])|0,Math.min(255,q[1])|0,Math.min(255,q[2])|0)}
  if(TH.chalk&&side)for(let y=top;y<WH;y++)if(h(3,y>>1)>.12)p[y*LW+x]=TH.ink?rgba(50,56,60):rgba(196,190,174);
  if(tf.length&&h(x,9)<.32)for(let k=1;k<=1+h(x,3)*3;k++)p[(top-k)*LW+x]=tf[h(x,2)<.5?0:1];
  if(TH.flow&&h(x,77)<TH.flow){p[(top-4)*LW+x]=rgba(214,196,160);p[(top-5)*LW+x]=h(x,8)<.5?rgba(196,120,96):rgba(232,214,160)}}
 wc.putImageData(im,0,0);const cap=TH.chalk?TH.l:TH.g;
 for(const o of LV.sol)if(o.k=='rock'){for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const q=TH.chalk?A:rock(o.x+x,o.y+y,x<2?0:x>o.w-3?90:20);wc.fillStyle=`rgb(${q.map(v=>v|0)})`;wc.fillRect(o.x+x,o.y+y,1,1)}R(wc,cap,o.x-1,o.y-1,o.w+2,4);for(let x=0;x<o.w;x+=2)R(wc,cap,o.x+x,o.y+3,1,sr(4)|0)}
 wpx=new Uint32Array(wc.getImageData(0,0,LW,WH).data.buffer);
}
