/* The band: every instrument is built note by note from physics and maths, with no audio files. */
const mf=m=>440*2**((m-69)/12);
const PCS={C:0,D:2,E:4,F:5,G:7,A:9,B:11},pc=s=>(PCS[s[0]]+(s[1]=='#'?1:s[1]=='b'?-1:0)+12)%12,midi=s=>{const o=+s.slice(-1);return PCS[s[0]]+(s[1]=='#'?1:s[1]=='b'?-1:0)+12*(o+1)};
const QL={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],m9:[0,3,10,14],9:[0,4,7,14],6:[0,4,7,9],m6:[0,3,7,9],m7b5:[0,3,6,10],add9:[0,4,7,14],maj9:[0,4,11,14],sus2:[0,2,7],sus4:[0,5,7]};
const chord=s=>{const m=s.match(/^([A-G][#b]?)(.*)$/);return{r:pc(m[1]),t:QL[m[2]].map(x=>(x+pc(m[1]))%12)}};
/* melody and chords are turned into a list of events once, then only played */
function compile(S){if(S.ev)return S;const st=S.st||16;S.sw=S.sw||0;S.bars=[];let prev=[52,57,60,64];for(const f of S.form){const[c,m]=S[f],cs=c.split(' ').map(chord),ms=m.split('|');cs.forEach((h,b)=>{const mel=[];let p=0;for(const k of ms[b].trim().split(/\s+/)){const[n,l]=k.split(':');if(n!='-')mel.push([p*2,midi(n),l*2]);p+=+l}
 /* voice leading: every chord takes the notes nearest to the last one */
 const v=h.t.map((q,i)=>{const a=prev[Math.min(i,prev.length-1)];let n=q+48;while(n<a-6)n+=12;while(n>a+6)n-=12;return clampM(n,48,69)}).sort((a,b)=>a-b);while(v.length<4)v.push(v[v.length-3]+12);v.sort((a,b)=>a-b);prev=v;S.bars.push({mel,v,r:h.r,t:h.t,q:cs.map((_,k)=>k)[b],nm:c.split(' ')[b],inst:S.inst[f],f})})}S.ev=1;S.st=st;return S}
const clampM=(n,a,b)=>{while(n<a)n+=12;while(n>b)n-=12;return n};
function Band(ac,dest){
 const cache={},SR=ac.sampleRate,buf=(n,sr=SR)=>{const b=ac.createBuffer(1,Math.max(1,n|0),sr);return[b,b.getChannelData(0)]},TAU=Math.PI*2;
 const norm=(d,p=.9)=>{let m=0;for(let i=0;i<d.length;i++)m=Math.max(m,Math.abs(d[i]));if(m)for(let i=0;i<d.length;i++)d[i]*=p/m;const e=Math.min(400,d.length);for(let i=0;i<e;i++)d[d.length-1-i]*=i/e};
 const saw=(d,sr,f,dets,harm,env,cut)=>{const TS=2048,tb=new Float32Array(TS);for(let i=0;i<TS;i++){let s=0;for(let h=1;h<=harm&&h*f<sr*.42;h++)s+=Math.sin(TAU*h*i/TS)/h/(1+(h*f/cut)**2);tb[i]=s}for(const q of dets){let p=Math.random()*TS;const st=f*q*TS/sr;for(let i=0;i<d.length;i++){d[i]+=tb[p|0]*env(i/sr);p+=st;if(p>=TS)p-=TS}}};
 const G={
  gtr(f){const[b,d]=buf(SR*2.2),L=SR/f-.5,n=Math.ceil(L)+2,r=new Float32Array(n);let lp=0;for(let i=0;i<n;i++){lp+=(Math.random()*2-1-lp)*.42;r[i]=lp}const pk=Math.floor(n*.18);const r0=r.slice();for(let i=0;i<n;i++)r[i]=r0[i]-r0[(i+pk)%n]*.7;let w=0,o=0;const g=.9965-.0016*(f/440);for(let i=0;i<d.length;i++){const rp=(w-L+n*4)%n,a=rp|0,fr=rp-a,s=r[a]*(1-fr)+r[(a+1)%n]*fr;o=(s*.62+o*.38);r[w]=o*g;d[i]=s;w=(w+1)%n}let bd=0;for(let i=0;i<d.length;i++){bd+=(d[i]-bd)*.35;d[i]=d[i]*.55+bd*.6}norm(d);return b},
  piz(f){const[b,d]=buf(SR*.7);saw(d,SR,f,[1,1.003],14,t=>Math.exp(-t*9)*Math.min(1,t*300),1500);for(let i=0;i<SR*.012;i++)d[i]+=(Math.random()-.5)*.3*(1-i/(SR*.012));norm(d);return b},
  kal(f){const[b,d]=buf(SR*2);for(let i=0;i<d.length;i++){const t=i/SR;d[i]=Math.sin(TAU*f*t)*Math.exp(-t*2.6)+.32*Math.sin(TAU*f*2.01*t)*Math.exp(-t*5)+.22*Math.sin(TAU*f*5.42*t)*Math.exp(-t*16)+(i<SR*.006?(Math.random()-.5)*.25:0)}norm(d);return b},
  cel(f){const[b,d]=buf(SR*2.4);for(let i=0;i<d.length;i++){const t=i/SR;d[i]=Math.sin(TAU*f*t+.5*Math.exp(-t*5)*Math.sin(TAU*f*4*t))*Math.exp(-t*2)+.25*Math.sin(TAU*f*3*t)*Math.exp(-t*4)}norm(d);return b},
  mar(f){const[b,d]=buf(SR*.9);for(let i=0;i<d.length;i++){const t=i/SR;d[i]=Math.sin(TAU*f*t)*Math.exp(-t*7)+.35*Math.sin(TAU*f*3.93*t)*Math.exp(-t*22)+(i<SR*.004?(Math.random()-.5)*.4:0)}norm(d);return b},
  ep(f){const[b,d]=buf(SR*2.6);for(let i=0;i<d.length;i++){const t=i/SR,e=Math.exp(-t*1.7);d[i]=Math.sin(TAU*f*t+(1.5*Math.exp(-t*4)+.25)*Math.sin(TAU*f*1.001*t))*e+.16*Math.sin(TAU*f*14*t)*Math.exp(-t*24);d[i]*=1-.12*Math.sin(TAU*4.6*t)}norm(d);return b},
  pno(f){const[b,d]=buf(SR*3.4),n=Math.min(12,SR*.4/f|0);for(let h=1;h<=n;h++){const fh=f*h*Math.sqrt(1+.00035*h*h),a=1/h**1.35*(h==7?.4:1),dc=.75+h*.42+f*.0011;for(const dt of[1,1.0009]){const w=TAU*fh*dt/SR,c=2*Math.cos(w);let y1=0,y2=-Math.sin(w);for(let i=0;i<d.length;i++){const y=c*y1-y2;y2=y1;y1=y;d[i]+=y*a*Math.exp(-i/SR*dc)}}}for(let i=0;i<SR*.02;i++)d[i]+=(Math.random()-.5)*.12*(1-i/(SR*.02));for(let i=0;i<90;i++)d[i]*=i/90;norm(d);return b},
  flute(f){const[b,d]=buf(SR*3);let n=0,p=0;for(let i=0;i<d.length;i++){const t=i/SR,v=1+.0048*Math.sin(TAU*5.1*t)*Math.min(1,Math.max(0,t-.18)*3);p+=TAU*f*v/SR;n+=((Math.random()*2-1)-n)*.2;const e=Math.min(1,t*16);d[i]=(Math.sin(p)+.28*Math.sin(2*p)+.1*Math.sin(3*p)+n*(.1+.5*Math.exp(-t*26)))*e}norm(d);return b},
  reed(f){const[b,d]=buf(SR*3),e=t=>Math.min(1,t*28)*(1+.07*Math.sin(TAU*5.4*t));saw(d,SR,f,[1,1.004],16,e,1500);const o=new Float32Array(d.length);saw(o,SR,f*2,[.999],8,e,1600);for(let i=0;i<d.length;i++)d[i]=d[i]*.7+o[i]*.35;norm(d);return b},
  lead(f){const[b,d]=buf(SR*3);const n=Math.min(14,SR*.4/f|0);const TS=2048,tb=new Float32Array(TS);for(let i=0;i<TS;i++)for(let h=1;h<=n;h++)tb[i]+=Math.sin(Math.PI*h*.32)*Math.cos(TAU*h*i/TS)/h/(1+(h*f/2600)**2);let p=0,q=0;for(let i=0;i<d.length;i++){const t=i/SR,v=1+.005*Math.sin(TAU*5.6*t)*Math.min(1,Math.max(0,t-.15)*4);p=(p+f*v*TS/SR)%TS;q=(q+f*1.0045*v*TS/SR)%TS;d[i]=(tb[p|0]+tb[q|0]*.7)*Math.min(1,t*90)*(.75+.25*Math.exp(-t*5))}norm(d);return b},
  str(f){const[b,d]=buf(SR*3);saw(d,SR,f,[.9955,1,1.0048,1.0021],18,t=>Math.min(1,t*13)*(1+.05*Math.sin(TAU*5*t)),2100);norm(d);return b},
  pad(f){const sr=22050,[b,d]=buf(sr*5.2,sr);saw(d,sr,f,[.994,.998,1.0025,1.0065],10,t=>Math.min(1,t*1.5),720);norm(d);return b},
  bass(f){const sr=22050,[b,d]=buf(sr*1.6,sr);let l=0,l2=0;const o=new Float32Array(d.length);saw(o,sr,f,[1],22,()=>1,2500);for(let i=0;i<d.length;i++){const t=i/sr,c=.05+.24*Math.exp(-t*8);l+=(o[i]-l)*c;l2+=(l-l2)*c;d[i]=(l2*1.3+Math.sin(TAU*f*t)*.75)*Math.min(1,t*180)*Math.exp(-t*1.5)}norm(d);return b},
  dbass(f){const b=G.bass(f),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*3.4)*.8;norm(d);return b},
  /* a piano with felt on the hammers: few overtones, a soft start, a long tail, a little tape wobble */
  felt(f){const sr=24000,[b,d]=buf(sr*5.5,sr),n=Math.min(9,sr*.4/f|0);for(let h=1;h<=n;h++){const fh=f*h*Math.sqrt(1+.0003*h*h),a=1/h**2.05*(h==1?1:h==2?1.25:1),dc=.42+h*.36+f*.0007;for(const dt of[.9996,1.0007]){const w=TAU*fh*dt/sr,c=2*Math.cos(w);let y1=0,y2=-Math.sin(w),e=a,k=Math.exp(-dc/sr);for(let i=0;i<d.length;i++){const y=c*y1-y2;y2=y1;y1=y;d[i]+=y*e;e*=k}}}let l=0;for(let i=0;i<sr*.09;i++){l+=((Math.random()*2-1)-l)*.09;d[i]+=l*.5*Math.exp(-i/sr*46)}for(let i=0;i<sr*.014;i++)d[i]*=i/(sr*.014);norm(d);return b},
  /* a distant glass bell */
  glass(f){const sr=24000,[b,d]=buf(sr*5,sr);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=(Math.sin(TAU*f*t+.35*Math.sin(TAU*.7*t))*Math.exp(-t*.95)+.3*Math.sin(TAU*f*2.003*t)*Math.exp(-t*1.7)+.1*Math.sin(TAU*f*4.02*t)*Math.exp(-t*4))*Math.min(1,t*28)}norm(d);return b},
  /* a long warm chord voice, eleven seconds */
  haze(f){const sr=16000,[b,d]=buf(sr*13,sr);saw(d,sr,f,[.9962,.9991,1.0018,1.0044],8,t=>Math.min(1,t/3)**1.6*(1+.12*Math.sin(TAU*.13*t+f)),Math.min(900,260+f*1.4));norm(d);return b},
  /* air: breath with a note inside */
  air(f){const sr=16000,[b,d]=buf(sr*13,sr);let a=0,c=0;const w=TAU*f*2/sr,r=.9965;for(let i=0;i<d.length;i++){const x=Math.random()*2-1,y=x+2*r*Math.cos(w)*a-r*r*c;c=a;a=y;const t=i/sr;d[i]=y*Math.min(1,t/4)**2*(.7+.3*Math.sin(TAU*.09*t))}norm(d);return b},
  /* a slow bow on low strings */
  bow(f){const sr=24000,[b,d]=buf(sr*6,sr);saw(d,sr,f,[.9965,1,1.0036],12,t=>Math.min(1,t*2.2)*(1+.07*Math.sin(TAU*4.6*t)*Math.min(1,t)),1300);norm(d);return b},
  chip(f){const[b,d]=buf(SR*.3);for(let i=0;i<d.length;i++){const t=i/SR;d[i]=((t*f%1)<.25?1:-.33)*Math.exp(-t*12)}norm(d,.6);return b}};
 const nb=(n,fn)=>{const[b,d]=buf(SR*n);let l=0,h=0,p=0;for(let i=0;i<d.length;i++){const x=Math.random()*2-1;d[i]=fn(i/SR,x,i)}norm(d);return b};
 const hp=k=>{let l=0;return x=>{l+=(x-l)*k;return x-l}},lpf=k=>{let l=0;return x=>l+=(x-l)*k};
 const DR={k(){return nb(.42,t=>Math.sin(TAU*(46*t+(118-46)/26*(1-Math.exp(-26*t))))*Math.exp(-t*7.5)+(t<.004?.5:0)*(1-t/.004))},s(){const h=hp(.12),l=lpf(.6);return nb(.24,(t,x)=>l(h(x))*Math.exp(-t*17)*.9+Math.sin(TAU*190*t)*Math.exp(-t*26)*.7)},so(){const h=hp(.3),l=lpf(.5);return nb(.12,(t,x)=>l(h(x))*Math.exp(-t*34)+Math.sin(TAU*410*t)*Math.exp(-t*60)*.6)},h(){const h=hp(.72);return nb(.07,(t,x)=>h(h(x))*Math.exp(-t*62))},ho(){const h=hp(.7);return nb(.26,(t,x)=>h(x)*Math.exp(-t*13))},shk(){const h=hp(.5);return nb(.11,(t,x)=>h(x)*Math.min(1,t*50)*Math.exp(-t*30))},tom(){return nb(.45,(t,x)=>Math.sin(TAU*(78*t+40/14*(1-Math.exp(-14*t))))*Math.exp(-t*7)+x*Math.exp(-t*60)*.15)},tick(){return nb(.06,t=>(Math.sin(TAU*2300*t)+.6*Math.sin(TAU*3700*t))*Math.exp(-t*120))},drip(){return nb(.3,t=>Math.sin(TAU*(900*t+500*t*t*3))*Math.exp(-t*16))},wind(){const l=lpf(.035),q=lpf(.06);return nb(4,(t,x)=>q(l(x))*Math.sin(Math.PI*t/4)**2)},crash(){const h=hp(.45);return nb(1.8,(t,x)=>h(x)*Math.exp(-t*2.6))}};
 /* room, echo, mix */
 const mus=ac.createGain(),duck=ac.createGain(),filt=ac.createBiquadFilter(),drm=ac.createGain(),rev=ac.createConvolver(),rs=ac.createGain(),dl=ac.createDelay(1.5),fb=ac.createGain(),dw=ac.createGain(),dlp=ac.createBiquadFilter();
 {const n=SR*2.3|0,b=ac.createBuffer(2,n,SR);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=((Math.random()*2-1)-l)*(.6-.45*t);d[i]=l*(1-t)**3.2}}rev.buffer=b}
 filt.type='lowpass';filt.frequency.value=15000;filt.Q.value=.4;const sh=ac.createBiquadFilter(),lo=ac.createBiquadFilter();sh.type='highshelf';sh.frequency.value=2200;sh.gain.value=7;lo.type='highpass';lo.frequency.value=48;mus.connect(duck);duck.connect(sh);sh.connect(filt);drm.connect(filt);filt.connect(lo);lo.connect(dest);rs.gain.value=.55;rs.connect(rev);rev.connect(duck);fb.gain.value=.32;dw.gain.value=.5;dlp.type='lowpass';dlp.frequency.value=2600;dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(dw);dw.connect(duck);
 /* the slow music has its own room: large, dark, long. Each song plays into its own bus, so an old one can fade away */
 const rv2=ac.createConvolver(),r2=ac.createGain(),wl=ac.createBiquadFilter();{const n=SR*6.5|0,b=ac.createBuffer(2,n,SR);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=((Math.random()*2-1)-l)*(.42-.34*Math.sqrt(t));d[i]=l*(1-t)**2.6*Math.min(1,i/(SR*.03))}}rv2.buffer=b}
 wl.type='lowpass';wl.frequency.value=6200;r2.gain.value=1.1;r2.connect(rv2);rv2.connect(wl);wl.connect(filt);let song=null;const fresh=t=>{if(song)song.gain.setTargetAtTime(0,t,.7);song=ac.createGain();song.connect(wl);return song};fresh(0);
 let SK=1;const LA={felt:.5,glass:.26,haze:.15,air:.05,bow:.17};
 function soft(k,m,t,d,v,o={}){const s=ac.createBufferSource(),g=ac.createGain(),b=get(k,m),L=v*LA[k]*SK,rl=o.rl||1.6;s.buffer=b;s.playbackRate.value=1+(Math.random()-.5)*.0028;const e=Math.min(t+d,t+b.duration-rl-.05);if(k=='felt'||k=='glass')g.gain.setValueAtTime(L,t);else{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(L,t+.4)}g.gain.setValueAtTime(L,Math.max(t+.41,e));g.gain.setTargetAtTime(0,Math.max(t+.42,e),rl/3);s.connect(g);let out=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=o.pan||0;g.connect(p);out=p}out.connect(song);const q=ac.createGain();q.gain.value=o.wet??.6;out.connect(q);q.connect(r2);if(o.echo){const z=ac.createGain();z.gain.value=o.echo;out.connect(z);z.connect(dl)}s.start(t);s.stop(Math.min(e+rl*1.6,t+b.duration))}
 function thump(k,t,v,r){const s=ac.createBufferSource(),g=ac.createGain(),q=ac.createGain();s.buffer=drum(k);s.playbackRate.value=r;g.gain.value=v;q.gain.value=.7;s.connect(g);g.connect(song);g.connect(q);q.connect(r2);s.start(t)}
 const low=r=>clampM(r+36,36,47);
 /* one sixteenth of a slow song */
 function slow(S,n,t,sp,x,mode){SK=S.pulse?1:1.32;const bi=Math.floor(n/16)%S.bars.length,B=S.bars[bi],pv=S.bars[(bi+S.bars.length-1)%S.bars.length],i=n%16,lap=Math.floor(n/16/S.bars.length),dig=mode==1,brk=mode==2,late=()=>Math.random()*.035,hu=()=>.78+Math.random()*.34,br=low(B.r),ch=bi==0||pv.nm!=B.nm||pv.f!=B.f;
  if(i==0&&ch){let L=1;while(bi+L<S.bars.length&&S.bars[bi+L].nm==B.nm&&S.bars[bi+L].f==B.f)L++;const d=L*16*sp+1.2;soft('haze',br,t,d,.95,{rl:4,wet:.35});soft('haze',br+7,t+.2,d,.55,{rl:4,pan:-.35});B.v.slice(1).forEach((m,q)=>soft('haze',m,t+.3+q*.25,d,.62,{rl:4.5,pan:[-.5,.45,.1][q]||0}));if(S.deep||S.choir||B.f=='_')soft('air',B.v[1]+12,t+.6,d,S.choir?1.6:1,{rl:5,wet:1})}
  if(!dig)for(const[p,m,l]of B.mel)if(p==i&&!(lap%2&&Math.random()<.16)){const k=B.inst;soft(k,m,t+late(),l*sp+(k=='bow'?.3:2.4),(p==0||l>5?1.05:.85)*hu(),{wet:k=='glass'?1.1:.75,echo:k=='bow'?.12:.2,pan:.12});if(lap%2&&l>5&&k=='felt')soft('glass',m+12,t+.5+late(),3,.4,{wet:1.3,pan:.5})}
  if(S.lh&&!dig){const c=S.lh[bi%S.lh.length][i];if(c!='.'){const T=B.t,m=c=='R'?br+12:c=='5'?br+19:c=='8'?br+24:br+12+((T[1]-T[0]+24)%12);soft('felt',m,t+late(),3.2,.44*hu(),{pan:-.22,wet:.55})}}
  if(B.f=='_'&&!S.pulse&&(i==4||i==11)&&Math.random()<.42)soft('glass',B.v[Math.random()*4|0]+(Math.random()<.4?24:12),t+late(),4,.42*hu(),{wet:1.5,echo:.4,pan:Math.random()*1.4-.7});
  if(S.pulse){const b=S.pulse;if(i==0||i==3||b>1&&i==8||b>2&&i==11)thump('tom',t,(i==0?.5:.3)*(dig?.5:1),i==0?.62:.7);if(b>2&&i==0)thump('k',t,.34,.8);if(bi%8==7&&i>11)thump('tom',t,.16+(i-11)*.07,.9);const o=S.ost[i];if(o!='.'&&!dig)soft('felt',[br+12,br+19,br+12+((B.t[1]-B.t[0]+24)%12)][+o],t+late()*.4,.9,.5*hu(),{rl:.5,wet:.3,pan:-.15});if(i==0&&bi%2==0)soft('bow',br,t,30*sp,.8,{rl:2})}
  if(S.tick&&i%4==0)thump('tick',t,i%8?.018:.028,.7);
  if(dig&&i%4==0)soft('glass',B.v[(i/4*3+bi)%B.v.length]+(i%8?24:12),t,1.6,.5,{wet:1.2,echo:.5,pan:i%8?.5:-.5});
  if(brk){if(i%4==0)thump('tom',t,.3,.75);if(i%2==0)soft('glass',B.v[(i/2)%B.v.length]+12,t,.9,.5,{echo:.3})}
  return B}
 const LV_={gtr:.5,piz:.55,kal:.5,cel:.42,mar:.55,ep:.42,pno:.55,flute:.34,reed:.24,lead:.25,str:.27,pad:.2,bass:.34,dbass:.25,chip:.16},WET={kal:.5,cel:.6,flute:.5,str:.45,pno:.4,ep:.35,lead:.3,gtr:.22,reed:.3,piz:.3,mar:.3,pad:.4,chip:.3},PAN={gtr:-.3,piz:.32,kal:.24,mar:.28,cel:.15,ep:-.15};
 const get=(k,m)=>cache[k+m]||(cache[k+m]=G[k](mf(m))),drum=k=>cache['#'+k]||(cache['#'+k]=DR[k]());
 function play(k,m,t,d,v=1,o={}){const s=ac.createBufferSource(),g=ac.createGain(),b=get(k,m),L=v*LV_[k],rl=o.rl||(k=='pad'?1.2:k=='gtr'||k=='kal'||k=='pno'||k=='cel'||k=='ep'?.35:.1);s.buffer=b;if(o.rate)s.playbackRate.value=o.rate;g.gain.setValueAtTime(L,t);const e=Math.min(t+d,t+b.duration-.02);g.gain.setValueAtTime(L,e);g.gain.exponentialRampToValueAtTime(.0008,e+rl);s.connect(g);let out=g;if(ac.createStereoPanner&&PAN[k]){const p=ac.createStereoPanner();p.pan.value=PAN[k]*(o.pan||1);g.connect(p);out=p}out.connect(o.bus||mus);const w=(WET[k]||0)*(o.wet||1);if(w){const q=ac.createGain();q.gain.value=w;out.connect(q);q.connect(rs)}if(o.echo){const q=ac.createGain();q.gain.value=o.echo;out.connect(q);q.connect(dl)}s.start(t);s.stop(Math.min(e+rl+.03,t+b.duration+.1))}
 function hit(k,t,v,r=1,bus=drm){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=drum(k);s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(bus);if(k=='s'||k=='tom'||k=='drip'||k=='tick'){const q=ac.createGain();q.gain.value=k=='drip'?1:.22;g.connect(q);q.connect(rs)}s.start(t)}
 /* one sixteenth of a song. x: how hot the action is (0..1) */
 function step(S,n,t,sp,x,mode){const st=S.st,bi=Math.floor(n/st)%S.bars.length,B=S.bars[bi],nx=S.bars[(bi+1)%S.bars.length],i=n%st,dig=mode==1,brk=mode==2,lap=Math.floor(n/st/S.bars.length),hu=()=>.9+Math.random()*.2,j=()=>Math.random()*.006,wet=S.wet||1,sw=i%2?S.sw*sp:0,T=t+sw;
  for(const[p,m,l]of B.mel)if(p==i&&!dig){const k=B.inst,first=p==0;play(k,m,T+j(),l*sp*.94,(first?1.75:1.5)*hu(),{wet,echo:.24});if(brk)play('chip',m+12,T,l*sp*.5,.9,{echo:.3});else if(lap%2&&B.f!='A'&&k!='kal')play('kal',m+12,T,l*sp,.4,{wet,echo:.35})}
  const br=clampM(B.r+24,31,42),b=S.bass[i];if(b&&b!='.'){let m=br;if(b=='5')m+=7;if(b=='o')m+=12;if(b=='a'){const q=clampM(nx.r+24,31,42);m=q+(q>br?-1:1)*(q==br?0:1)}let l=1;while(i+l<st&&S.bass[i+l]=='.')l++;play(S.drive||brk?'dbass':'bass',m,T,Math.min(l,5)*sp*.9,(i==0?1:.82)*hu(),{rl:.08})}
  for(const[k,pt,v]of S.comp){const c=pt[i];if(!c||c=='.')continue;if(c=='c')B.v.forEach((m,q)=>play(k,m+(k=='str'?0:0),T+q*(k=='gtr'?.011:.004),sp*(k=='str'?1.4:2.4),v*.62*hu(),{wet}));else{const m=B.v[(+c)%B.v.length]+(k=='kal'||k=='cel'?12:0);play(k,m,T+j(),sp*3,v*hu()*(i%4?.85:1),{wet,echo:k=='kal'?.25:0})}}
  if(i==0&&S.pad)B.v.slice(0,4).forEach((m,q)=>play('pad',m,t,st*sp*1.02,S.pad*(q?1:.8),{wet}));
  if(dig&&i%2==0){const m=B.v[(i/2*3)%B.v.length]+12+(i%8==4?12:0);play('chip',m,t,sp,.7,{echo:.5})}
  const dv=(.5+.5*x)*(dig?.35:1),D=(s,k,v,r)=>{const c=s[i];if(c=='x'||c=='o')hit(k,T,v*(c=='o'?.5:1)*dv*hu(),r)};
  D(S.k,'k',.44);if(S.k[i]=='x'&&!dig){duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(S.drive?.72:.86,t);duck.gain.linearRampToValueAtTime(1,t+.16)}
  if(S.s[i]=='x')hit('s',T,.5*dv*hu());if(S.s[i]=='o')hit('so',T,.26*dv*hu());D(S.h,S.p=='tick'?'tick':'h',S.p=='tick'?.16:.3);
  if(S.p=='shk'&&i%2==0&&x>.25)hit('shk',T,.1*(i%4?1:.6)*dv);if(S.p=='tom'&&x>.35&&(bi%4==3&&i>=st-4||i%8==6&&bi%2))hit('tom',T,.4*dv,1+(st-i)*.06);if(S.p=='drip'&&Math.random()<.07)hit('drip',T+j()*9,.16,.7+Math.random()*.8,mus);if(S.p=='wind'&&i==0&&bi%2==0)hit('wind',t,.3,.8+Math.random()*.3,mus);
  if(brk&&i%4==0)hit('k',t,.6);if(brk&&i%2)hit('h',t,.16);if(i==0&&bi%8==0&&x>.4&&(S.drive||brk))hit('crash',t,.16);
  return B}
 return{step:(S,...a)=>S.lh||S.pulse?slow(S,...a):step(S,...a),play,hit,filt,mus,drm,dl,fresh,r2,warm(S){const l=[];if(S.lh||S.pulse){for(const B of S.bars){const r=low(B.r);l.push(['haze',r],['haze',r+7]);for(const m of B.v.slice(1))l.push(['haze',m]);for(const[,m]of B.mel)l.push([B.inst,m]);l.push(['felt',r+12],['felt',r+19]);if(S.pulse)l.push(['bow',r]);if(S.deep||S.choir||B.f=='_')l.push(['air',B.v[1]+12]);else for(const m of B.v)l.push(['glass',m+12])}}else for(const B of S.bars){for(const[,m]of B.mel)l.push([B.inst,m]);for(const m of B.v){l.push(['pad',m]);for(const[k]of S.comp)l.push([k,m+(k=='kal'||k=='cel'?12:0)])}const r=clampM(B.r+24,31,42);l.push([S.drive?'dbass':'bass',r],[S.drive?'dbass':'bass',r+7])}if(!S.lh&&!S.pulse)for(const k of['k','s','so','h','shk'])l.push(['#',k]);const q=[...new Map(l.map(a=>[a.join(),a])).values()].filter(a=>!cache[a.join('')]);return()=>{const a=q.shift();if(!a)return false;a[0]=='#'?drum(a[1]):get(a[0],a[1]);return true}}};
}
const AU=(()=>{
let ac,out,sfx,mst,band,noise,on=true,cur='village',n=0,next=0,mat=0,brk=0,quiet=0,heat=.4,CH=[53,57,60,65],wm=null,fade=1,pend=null,busT=0;
for(const k in SONGS)compile(SONGS[k]);
/* On an iPhone, web sound follows the silent switch, but a playing <audio> element does not: a silent one opens the door. */
let el=null,iv=0,tries=0,way=0,cmp=null,msd=null;
function wav(sec,f){const r=8000,n=r*sec|0,b=new Uint8Array(44+n*2),d=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i)};w(0,'RIFF');d.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,r,true);d.setUint32(28,r*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,n*2,true);if(f)for(let i=0;i<n;i++)d.setInt16(44+i*2,Math.sin(i/r*6.283*f)*9000*Math.exp(-i/r*5),true);let s='';for(const v of b)s+=String.fromCharCode(v);return'data:audio/wav;base64,'+btoa(s)}
function door(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 try{if(!el){el=document.createElement('audio');el.setAttribute('playsinline','');el.loop=true;el.src=wav(1)}if(el.paused){const p=el.play();p&&p.catch(()=>{})}}catch(e){}}
function route(){if(!cmp)return;try{cmp.disconnect()}catch(e){}if(way==1&&ac.createMediaStreamDestination){msd=ac.createMediaStreamDestination();cmp.connect(msd);if(el)el.pause();el=document.createElement('audio');el.setAttribute('playsinline','');el.srcObject=msd.stream;const p=el.play();p&&p.catch(()=>{})}else{if(el&&el.srcObject){el.pause();el=null}cmp.connect(ac.destination);door()}}
/* called from the Settings button: a new engine, another way out, and a test sound through the simplest player */
function repair(){way^=1;clearInterval(iv);if(ac)try{ac.close()}catch(e){}ac=null;land=null;pend=null;init();route();try{const a=new Audio(wav(.5,660));const p=a.play();p&&p.catch(()=>{})}catch(e){}}
function init(){
 if(way==0)door();else if(el&&el.paused){const p=el.play();p&&p.catch(()=>{})}
 if(ac&&ac.state!='running'&&performance.now()-tries>1200){clearInterval(iv);try{ac.close()}catch(e){}ac=null;land=null}
 if(ac){if(ac.state!='running'){ac.resume().catch(()=>{});try{const b=ac.createBufferSource();b.buffer=ac.createBuffer(1,1,22050);b.connect(ac.destination);b.start(0)}catch(e){}}return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;tries=performance.now();ac=new A();ac.resume().catch(()=>{});
 mst=ac.createGain();mst.gain.value=.85;const c=ac.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=4;c.attack.value=.005;c.release.value=.18;mst.connect(c);cmp=c;if(way==1)route();else c.connect(ac.destination);
 out=ac.createGain();out.gain.value=.8;out.connect(muB=ac.createGain());muB.gain.value=mv;muB.connect(mst);sfx=ac.createGain();sfx.gain.value=.46*sv;sfx.connect(mst);band=Band(ac,out);
 dly=ac.createDelay(1);dly.delayTime.value=.24;const fb=ac.createGain();fb.gain.value=.3;const w=ac.createGain();w.gain.value=.25;dly.connect(fb).connect(dly);dly.connect(w).connect(sfx);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 wm=band.warm(SONGS[cur]);next=ac.currentTime+.4;iv=setInterval(tick,30);
}
let dly,muB,mv=1,sv=1;
const env=(t,d,v,a=.004)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);return g};
function osc(f,t,d,v,ty,to,bus,wet){const o=ac.createOscillator(),g=env(t,d,v);o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(Math.max(18,to),t+d);o.connect(g);g.connect(bus);if(wet)g.connect(dly);o.start(t);o.stop(t+d+.02)}
function nz(t,d,v,fr,q,ty,bus,to){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=env(t,d,v,.002);s.buffer=noise;f.type=ty||'bandpass';f.frequency.setValueAtTime(fr,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+d);f.Q.value=q||1;s.connect(f).connect(g).connect(bus);s.start(t,Math.random()*.7);s.stop(t+d+.02)}
function tick(){
 if(wm){const t0=performance.now();while(performance.now()-t0<5)if(!wm()){wm=null;break}}
 if(!on||ac.state!='running'||document.hidden){next=Math.max(next,ac.currentTime+.05);return}
 landSet();if(ac.currentTime>lvT){lvT=ac.currentTime+.6+Math.random()*.5;land.live()}
 if(pend&&ac.currentTime>=busT){cur=pend;pend=null;n=0;band.fresh(ac.currentTime);wm=band.warm(SONGS[cur]);out.gain.cancelScheduledValues(ac.currentTime);out.gain.setValueAtTime(.8,ac.currentTime+.12);next=ac.currentTime+.16;return}
 if(pend)return;if(next<ac.currentTime-.2)next=ac.currentTime+.03;
 while(next<ac.currentTime+.14){const S=SONGS[cur],sp=60/S.bpm/4*(mat&&!brk?1.5:1);if(n==0)band.dl.delayTime.value=Math.min(1.4,60/S.bpm*.75);if(!quiet)CH=band.step(S,n,next,sp,heat,brk?2:mat?1:0).v;next+=sp;n++}
}
/* the sound of the land: wind, sea, rain, birds, crickets, drops. All of it is filtered noise and small sine waves */
let land=null,plc='';
const LANDS={vale:{wind:.5,bird:1},night:{wind:.4,cric:1},wood:{wind:.6,bird:1.3},deep:{wind:.5,cric:1.2},alps:{wind:1},storm:{wind:1.2,rain:1},snow:{wind:1.3},cavern:{hum:.8,drip:1},sea:{sea:1,wind:.3},isles:{wind:.9},works:{hum:1,wind:.2},chalk:{hum:.5}};
function Land(){const g=ac.createGain(),L=[];g.gain.value=0;g.connect(mst);const N=ac.sampleRate*7|0,b=ac.createBuffer(2,N,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let a=0,e=0;for(let i=0;i<N;i++){const w=Math.random()*2-1;a=.985*a+.13*w;e=.9*e+.2*w;d[i]=a*.6+e*.3+w*.04}for(let i=0;i<4000;i++)d[i]=d[i]*i/4000+d[N-4000+i]*(1-i/4000)}
 const lay=(ty,f,q,v,lf,dp,fd)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),a=ac.createGain(),o=ac.createOscillator(),oa=ac.createGain();s.buffer=b;s.loop=true;s.loopEnd=(N-4000)/ac.sampleRate;fl.type=ty;fl.frequency.value=f;fl.Q.value=q;a.gain.value=v;o.frequency.value=lf;oa.gain.value=v*dp;o.connect(oa);oa.connect(a.gain);if(fd){const z=ac.createGain();z.gain.value=fd;o.connect(z);z.connect(fl.frequency)}s.connect(fl);fl.connect(a);a.connect(g);s.start(0,Math.random()*5);o.start();L.push(s,o)};
 return{g,L,lay,set(k){for(const s of L.splice(0))try{s.stop(ac.currentTime+.05)}catch(e){}const K=LANDS[k]||{};this.k=K;if(K.wind){lay('bandpass',420,.7,.2*K.wind,.07,.7,160);lay('bandpass',900,1.6,.05*K.wind,.043,.9,300)}if(K.sea){lay('lowpass',700,.3,.24,.105,.85,350);lay('bandpass',1900,.5,.06,.105,.95,500)}if(K.rain){lay('highpass',2400,.3,.16,.05,.2);lay('bandpass',1100,.4,.12,.09,.3)}if(K.hum)lay('lowpass',150,1,.5*K.hum,.06,.4);g.gain.setTargetAtTime(.5*mv,ac.currentTime,1.6)},vol(m){g.gain.setTargetAtTime(.5*m,ac.currentTime,.2)},
 /* small voices, now and then */
 live(){const K=this.k||{},t=ac.currentTime+.05,out=(p,v)=>{const a=ac.createGain(),q=ac.createGain();a.gain.value=v;q.gain.value=1.4;let o=a;if(ac.createStereoPanner){o=ac.createStereoPanner();o.pan.value=p;a.connect(o)}o.connect(g);o.connect(q);q.connect(band.r2);return a},tn=(a,f,to,at,d,v)=>{const o=ac.createOscillator(),e=ac.createGain();o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+d);e.gain.setValueAtTime(0,at);e.gain.linearRampToValueAtTime(v,at+d*.3);e.gain.linearRampToValueAtTime(0,at+d);o.connect(e);e.connect(a);o.start(at);o.stop(at+d+.02)},p=Math.random()*1.6-.8;
  if(K.bird&&Math.random()<.16*K.bird){const a=out(p,.07),f=2300+Math.random()*1500,n=2+Math.random()*4|0,k=Math.random()*3|0;for(let i=0;i<n;i++)k==0?tn(a,f,f*1.25,t+i*.13,.08,1):k==1?tn(a,f*1.2,f*.85,t+i*.19,.13,1):tn(a,f*(1+i%2*.18),f*(1.05+i%2*.18),t+i*.09,.07,1)}
  if(K.cric&&Math.random()<.5){const a=out(p,.018*K.cric),f=3900+Math.random()*500;for(let j=0;j<2+Math.random()*3;j++)for(let i=0;i<3;i++)tn(a,f,f*.995,t+j*.42+i*.045,.032,1)}
  if(K.drip&&Math.random()<.3){const a=out(p,.16),f=700+Math.random()*900;tn(a,f,f*1.7,t,.05,1);if(Math.random()<.4)tn(a,f*1.2,f*2,t+.16,.04,.5)}}}}
let lvT=0;const landSet=()=>{if(!ac)return;if(!land)land=Land();if(land.now!=plc){land.now=plc;land.set(plc)}};
const now=()=>ac.currentTime,ok=()=>ac&&on&&ac.state=='running',PL=(k,m,d,v,dt=0,e=0)=>ok()&&band.play(k,m,now()+dt,d,v,{bus:sfx,echo:e});
const N=(f,d,v,ty,to,dt=0,wet)=>ok()&&osc(f,now()+dt,d,v,ty,to,sfx,wet),Z=(d,v,f,q,ty,to,dt=0)=>ok()&&nz(now()+dt,d,v,f,q,ty,sfx,to);
const S={
 jump(){N(290,.1,.075,'triangle',520);Z(.05,.03,1800,1)},wall(){N(380,.12,.13,'triangle',760);Z(.07,.12,2600,2)},run(){N(420,.16,.08,'triangle',900)},
 step(k){k==0?Z(.03,.045,900,1.5):k==1?Z(.035,.07,1700,3):Z(.05,.06,3600,1)},land(v){Z(.08,.06+v*.1,420,1);N(110,.08,.1,'sine',60)},skid(){Z(.1,.06,1500,3)},
 dash(){Z(.18,.2,700,1.2,'bandpass',3800);N(240,.16,.08,'sawtooth',90)},roll(){N(170,.2,.09,'triangle',330)},
 swipe(k){Z(.09,.16,1600+k*900,1.2,'bandpass',500);if(k==2)N(520,.14,.07,'square',150)},hit(){Z(.07,.24,1100,.8);N(190,.1,.17,'square',70)},kill(){N(320,.22,.13,'square',50);Z(.2,.2,900,.7,'bandpass',200)},parry(){N(1400,.2,.13,'triangle',1900,0,1);N(2100,.16,.07,'sine',0,.03,1)},
 stomp(){N(150,.16,.22,'sine',420)},spring(){N(220,.3,.18,'triangle',980,0,1)},pad(){N(300,.3,.09,'sawtooth',1300);Z(.3,.12,900,1,'bandpass',4000)},
 bit(k){const q=CH[k%CH.length]+12+12*Math.min(2,k/CH.length|0);PL('kal',q,.18,.62,0,.2)},heart(){[0,1,2,3].forEach(i=>PL('cel',CH[i%CH.length]+12+(i>2?12:0),.3,.8,i*.07,.2))},check(){for(let i=0;i<6;i++)PL('kal',CH[i%CH.length]+12+(i>3?12:0),.6,.9,i*.085,.35);PL('str',CH[0],.7,.6)},
 hurt(){N(620,.12,.12,'sawtooth',900);N(880,.26,.12,'sawtooth',330,.1);Z(.12,.18,500,1)},die(){[76,75,72,69,64].forEach((m,i)=>PL('pno',m-(i>3?12:0),.5,.95,i*.17,.3))},
 mat(){N(520,.5,.13,'sine',55);Z(.5,.09,3000,2,'bandpass',200)},unmat(){N(60,.3,.12,'sine',420)},roll9(){N(700+Math.random()*500,.04,.05,'square')},
 grab(n,many){for(let i=0;i<(many?6:3);i++)PL('mar',CH[i%CH.length]+12+(i>3?12:0),.2,.95,i*.055,.25)},miss(){N(150,.25,.13,'sawtooth',70)},
 mul(n){for(let i=0;i<Math.min(8,n);i++)PL('mar',CH[i%CH.length]+12*(1+(i/CH.length|0)),.15,.8,i*.045,.2)},neg(){N(200,.4,.12,'sawtooth',1000)},swap(){N(900,.12,.1,'square',300);N(300,.14,.1,'square',900,.09)},sin(){for(let i=0;i<6;i++)N(260+Math.sin(i)*110,.13,.1,'sine',0,i*.05)},zero(){N(1700,.6,.08,'sine',1690,0,1);N(80,.4,.16,'sine',40)},
 undo(){for(let i=0;i<7;i++)PL('cel',CH[(6-i)%CH.length]+12+(i<3?12:0),.12,.75,i*.045,.3)},brk(){for(let i=0;i<6;i++)PL('str',CH[i%CH.length]+(i>3?12:0),.5,1,i*.045,.3);Z(.7,.22,300,.8,'bandpass',5000)},
 roar(){N(70,1.1,.3,'sawtooth',34);N(105,1,.14,'square',48);Z(1,.2,240,1)},boom(){N(95,.5,.45,'sine',26);Z(.4,.32,300,.7,'lowpass',80)},warn(){N(760,.1,.08,'square');N(760,.1,.08,'square',0,.14)},shot(){N(540,.12,.08,'square',240)},erase(){N(260,.4,.1,'sawtooth',30);Z(.35,.14,2000,1,'bandpass',200)},
 spin(){N(900+Math.random()*600,.05,.08,'square')},rise(){N(80,1.1,.14,'sawtooth',900);Z(1.1,.2,300,1,'bandpass',6000)},
 sup(k){const c=[[48,55,60,64,67],[45,52,57,60,64],[52,59,64,71,76],[41,48,53,57,65],[40,46,52,58,61]][k];c.forEach((m,i)=>{N(mf(m),1.4,.12,'sawtooth',0,i*.02,1);N(mf(m+12),1.2,.05,'square',0,.1+i*.05,1)});N(60,.8,.5,'sine',28);Z(.6,.35,500,.6,'lowpass',120)},
 crow(){N(900,.09,.06,'sawtooth',560);N(860,.1,.06,'sawtooth',500,.1)},goat(){for(let i=0;i<4;i++)N(330+i%2*40,.07,.07,'sawtooth',300,i*.06)}};
return{init,S,repair,sleep(h){if(!el)return;if(h)el.pause();else init()},get info(){return(ac?ac.state:'not started')+(way?', way 2':', way 1')},vol(m,s){mv=m;sv=s;if(ac){muB.gain.value=m;sfx.gain.value=.46*s;if(land)land.vol(m)}},toggle(){on=!on;if(ac)mst.gain.value=on?.85:0;return on},
 track(k){if(!SONGS[k])k='village';if((pend||cur)==k)return;if(!ac||!on){cur=k;pend=null;n=0;return}if(k==cur){pend=null;out.gain.cancelScheduledValues(ac.currentTime);out.gain.value=.8;return}pend=k;busT=ac.currentTime+.45;out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(.0001,ac.currentTime,.12)},quiet(q){quiet=q},place(k){plc=k},
 /* the music listens to the game: standing still is soft, running and fighting is full */
 heat(x){heat+=(x-heat)*.02},
 state(m,b){if(m==mat&&b==brk)return;mat=m;brk=b;if(ac){band.filt.frequency.setTargetAtTime(m&&!b?900:15000,ac.currentTime,.1)}},
 get cur(){return cur},get live(){return !ac||!on||ac.state=='running'}};
})();
