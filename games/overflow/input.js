/* Touch: the left thumb can land anywhere; the right thumb always hits the nearest button. */
const BT={jump:[62,62,44],hit:[154,46,38],dash:[52,158,34],luck:[136,138,38],cut:[132,222,33],undo:[234,42,28],super:[216,198,28],graph:[206,262,28],prog:[220,120,35],next:[288,116,21]};
let LK=1;const shown=k=>k=='graph'?!!(FX||SV.fx&&SV.fx.length):k=='undo'?has('undo'):k=='super'?supers().length>0:k=='dash'?has('dash'):k=='luck'?has('luck'):k=='cut'?has('cut'):k=='prog'?pown().length>0:k=='next'?pown().length>1:true;
/* pixel buttons: 30 by 30 dots, drawn like everything else */
const IC={jump:'....#....,...###...,..#####..,.###.###.,###...###,#.......#,....#....,...###...,....#....',hit:'......##.,.#....##.,.##..##..,..##.##.#,...###.##,#...####.,##..###..,.####....,..##.....',dash:'##..##...,.##..##..,..##..##.,...##..##,....##..#,...##..##,..##..##.,.##..##..,##..##...',luck:'..#####..,.##...##.,.##...##.,.....##..,....##...,....##...,.........,....##...,....##...',cut:'.......##,......###,.....###.,....###..,...###...,.####....,.###.....,#.##.....,##.......',undo:'...#.....,..##.....,.######..,..##...#.,...#....#,........#,.#......#,..#....#.,...####..',super:'....#....,....#....,...###...,#########,.#######.,..#####..,..#####..,.###.###.,.#.....#.',graph:'#........,#.....##.,#....#..#,#...#....,#...#....,##.#.....,#.#......,#........,#########',pause:'.........,.##...##.,.##...##.,.##...##.,.##...##.,.##...##.,.##...##.,.##...##.,.........',wait:'.........,.........,.........,.........,##.##.##.,##.##.##.,.........,.........,.........',eye:'....#....,...###...,..#####..,.#######.,#########,.#######.,..#####..,...###...,....#....'};
for(const k in PGI)IC['p_'+k]=PGI[k];for(const k in IC)IC[k]=IC[k].split(',');
const COLS={n:['#1B2224','#8E9A94','#F0E8D6'],on:['#5A6662','#F0E8D6','#FFFFFF'],luck:['#4B3A1C','#DDA24A','#F6DDA0'],hot:['#DDA24A','#F6DDA0','#231B0C'],brk:['#F0E8D6','#FFFFFF','#22282B'],cut:['#4A1F1A','#D0604A','#FFE3DA'],off:['#171D1F','#4A5553','#6E7A76'],ready:['#A5432F','#F6DDA0','#FFFFFF'],prog:['#1F4A4A','#6CC8C0','#E8FFF8']};
function pxb(el,ic,cl,o={}){const c=el.firstElementChild,x=c.getContext('2d'),[b,e,f]=COLS[cl];x.clearRect(0,0,30,30);const ds=(q,k)=>{for(let j=0;j<30;j++){const d=Math.abs(j-14.5),w=d>14?0:Math.min(15,Math.round(Math.sqrt(15*15-d*d)));const v=Math.max(0,w-k);if(d<15-k)R(x,q,15-v,j,v*2,1)}};ds('#0E1214',0);ds(e,1);ds(b,3);
 if(o.fill!=null){const h=Math.round(24*clamp(o.fill,0,1));x.globalCompositeOperation='source-atop';x.globalAlpha=.45;R(x,e,3,27-h,24,h);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 if(o.g){glyph(x,o.g,o.n!=null?(o.n>9?4:6):11,8,f);if(o.n!=null)num(x,o.n,o.n>9?13:16,9,f,1.5|0||1)}else IC[ic].forEach((l,j)=>{for(let i=0;i<9;i++)if(l[i]=='#'){x.fillStyle=f;x.fillRect(11+i-1,(o.y??7)+j,1,1)}})}
function layout(){LK=clamp(VHH/390,.8,1.12);for(const k in BT){const[x,y,r]=BT[k],e=$(k).style;e.width=e.height=r*2*LK+'px';e.right=(x-r)*LK+PR+'px';e.bottom=(y-r)*LK+'px'}lu=''}
{const s=$('stick').firstElementChild.getContext('2d');for(let i=0;i<72;i++){const a=i/72*6.283;R(s,'#8E9A94',15+Math.cos(a)*13.4,15+Math.sin(a)*13.4,1,1)}for(const[a,b,c,d]of[[2,14,2,2],[26,14,2,2],[14,26,2,2]])R(s,'#F0E8D6',a,b,c,d);const n=$('nub').getContext('2d');for(let j=0;j<14;j++){const w=Math.round(Math.sqrt(49-(j-6.5)**2));R(n,j<2?'#FFFFFF':'#C9C8BC',7-w,j,w*2,1)}pxb($('menu'),'pause','n',{y:10})}
const press={jump(){P.bf=CFG.buffer;key.jump=1},hit:attack,dash(){if(mode=='play'&&!cut&&!CT&&has('dash')&&P.dC<=0&&P.dT<=0&&(P.on||P.air)){P.dT=CFG.dashT;P.dC=CFG.dashCd;if(!P.on)P.air=0;P.roll=P.dive=0;if(key.r-key.l)P.dir=key.r-key.l;S.dash();sqv=-4}},undo,luck:fortune,cut:cutStart,prog:()=>runProg(),graph:()=>FX?fxGo():fxStart(),next:progNext,super:()=>{if(!CT)superFortune()}},
 rel={jump(){key.jump=0;if(P.held==1&&P.vy<0)P.vy*=.58;P.held=0}};
const held={};
const down=k=>{if(paused)return;if(FX){if(FX.st=='in'){if(FX.t>1)FX.t=9}else if(k=='jump'||k=='hit'||k=='graph'||k=='dash')fxGo();held[k]=1;lu='';return}if(cut){if(cut.t>1.5)cut.t=cut.len;return}usedB[k]=1;if(k=='jump'&&P.wc>0)usedB.wall=1;press[k]();held[k]=1;lu=''},up=k=>{rel[k]&&rel[k]();held[k]=0;lu=''};
const loc=e=>{return rot?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY-(window.INS?INS.t:0)}},pts=new Map;
function nearest(p){let b=null,q=1e9,o=0;for(const k in BT){if(!shown(k))continue;const[x,y,r]=BT[k],d=Math.hypot(VW-PR-x*LK-p.x,VHH-y*LK-p.y)/(r*LK);if(d<q){q=d;b=k}}return[b,q]}
const app=$('app');
app.addEventListener('pointerdown',e=>{if(st||ld||e.target.closest('#card,#menu,.pb,.ls,.ps,.st,.mp,.hd'))return;e.preventDefault();const p=loc(e);if(scr){if(boot){boot=0;S.check();setTimeout(mnDraw,260)}else if(scr=='map')mapPointer('down',p,e.pointerId);return}
 if(CT){cutDown(e.pointerId,p.x/VW*W,p.y/VHH*VH);return}
 if(F.st=='catch'&&mode=='play'){const x=p.x/VW*W,y=p.y/VHH*VH,X=Math.round(W/2)-54;let b=null,q=17;for(const d of F.d){const k=Math.hypot(X+8+d.c*18-x,d.y+7-y);if(k<q&&!F.got.includes(d)){q=k;b=d}}if(b){take([b]);return}}
 if(p.x<VW*.45){for(const[i,o]of pts)if(o.L)pts.delete(i);pts.set(e.pointerId,{L:1,ax:p.x,ay:p.y});stick(p,pts.get(e.pointerId))}
 else{const[b,q]=nearest(p);if(q<3.2){pts.set(e.pointerId,{b});down(b)}}},{passive:false});
function stick(p,o){let dx=p.x-o.ax,dy=p.y-o.ay;const R0=46*LK,d=Math.hypot(dx,dy);if(d>R0){o.ax+=dx*(1-R0/d);o.ay+=dy*(1-R0/d);dx=p.x-o.ax;dy=p.y-o.ay}
 key.r=+(dx>9*LK);key.l=+(dx<-9*LK);key.d=+(dy>22*LK&&dy>Math.abs(dx)*.55);key.u=+(dy<-20*LK&&-dy>Math.abs(dx)*.55);if(key.l||key.r)usedB.move=1;if(key.d&&Math.abs(P.vx)>40)usedB.roll=1;const s=$('stick').style;s.opacity=.95;s.transform=`translate(${o.ax}px,${o.ay}px)`;$('nub').style.transform=`translate(${dx}px,${dy}px)`}
app.addEventListener('pointermove',e=>{if(scr){if(MP.drag)mapPointer('move',loc(e),e.pointerId);return}if(CT&&CT.cur){const p=loc(e);cutMove(e.pointerId,p.x/VW*W,p.y/VHH*VH)}const o=pts.get(e.pointerId);if(!o)return;const p=loc(e);if(o.L)stick(p,o);else{const[b,q]=nearest(p);if(b!=o.b&&q<.95&&['jump','hit','dash'].includes(b)){up(o.b);o.b=b;down(b)}}});
const end=e=>{if(scr){mapPointer('up',loc(e),e.pointerId);return}cutUp(e.pointerId);const o=pts.get(e.pointerId);if(!o)return;pts.delete(e.pointerId);if(o.L){key.l=key.r=key.d=key.u=0;$('stick').style.opacity=.35;$('nub').style.transform='';$('stick').style.transform=`translate(${PL+86*LK}px,${VHH-78*LK}px)`}else up(o.b)};
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>end(e));
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'d',KeyS:'d',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyJ:'hit',KeyX:'hit',KeyK:'dash',ShiftLeft:'dash',KeyC:'dash',KeyL:'luck',KeyF:'luck',KeyU:'undo',KeyZ:'undo',KeyO:'graph',KeyB:'graph',KeyI:'super',KeyG:'super',KeyE:'cut',KeyV:'cut',KeyR:'prog',KeyH:'prog',KeyQ:'next',KeyT:'next'};
addEventListener('keydown',e=>{if(e.code=='Escape'){backKey();return}if(scr&&!ld){if(boot){boot=0;S.check();setTimeout(mnDraw,260)}else if(scr=='map'&&/^Arrow(L|R)/.test(e.code))mapPick(MP.sel+(e.code=='ArrowLeft'?-1:1));return}if(FX&&FX.st=='aim'&&(e.code=='ArrowUp'||e.code=='KeyW')){key.u=1;e.preventDefault();return}const k=KM[e.code];if(!k||paused||!$('card').hidden)return;e.preventDefault();if(e.repeat)return;k.length==1?key[k]=1:down(k)});
addEventListener('keyup',e=>{if(e.code=='ArrowUp'||e.code=='KeyW')key.u=0;const k=KM[e.code];if(k)k.length==1?key[k]=0:up(k)});
addEventListener('contextmenu',e=>{if(e.target.id!='sc')e.preventDefault()});document.addEventListener('touchmove',e=>{if(!e.target.closest('.ls'))e.preventDefault()},{passive:false});document.addEventListener('dblclick',e=>e.preventDefault());
$('menu').onclick=pauseGame;
let lu='';function ui(){$('app').classList.toggle('cut',!!cut||!!st);const b=(clock*5|0)%2&&LS?LS.b:'',r=superOk(),s=brk>0?['g',weapon,wcd>0?'Wait':'Switch','brk']:F.st=='catch'?['i','eye','Catch','hot']:F.st=='held'?['g',F.ab,'Use','hot']:F.st=='spin'?['i','wait','','luck']:['i','luck','Fortune',F.cd>0?'off':'luck'];
 const q=[FX?FX.st:SV.fx?SV.fx.length:0,s,b,r,undoCd>0,P.dC>0,Math.ceil(cutCd),!!CT,P.bits,F.n,JSON.stringify(held),SV.test,curP(),Math.ceil(pcd[curP()]||0),Object.keys(SV.un).length,supers().length].join();if(q==lu)return;lu=q;
 for(const k in BT)$(k).style.display=shown(k)&&!(CT&&k!='cut')&&!(FX&&k!='jump')?'':'none';const B_=(k,ic,cl,l,o)=>{pxb($(k),ic,b==k||b=='wall'&&k=='jump'||(b=='hit'||b=='open'||b=='crow')&&k=='hit'?'hot':held[k]?'on':cl,o);$(k).lastElementChild.textContent=l};
 B_('jump',FX?'graph':'jump',FX&&FX.st=='aim'?'hot':'n',FX?FX.st=='aim'?'Go':'':'Jump');B_('hit','hit','n','Hit');B_('dash','dash',P.dC>0?'off':'n','Dash');B_('graph','graph','luck',FX?FX.st=='aim'?'Go':'...':'Graph');B_('undo','undo',undoCd>0?'off':'n',undoCd>0?Math.ceil(undoCd):'Undo');B_('cut','cut',CT?'hot':cutCd>0?'off':'cut',CT?'Draw':cutCd>0?Math.ceil(cutCd):'Cut',{fill:cutCd>0?1-cutCd/9:null});B_('super','super',r?'ready':'off',r?'Super':Math.min(P.bits,40)+'/40',{fill:r?null:P.bits/40});
 {const k=curP();if(k){const d=pcd[k]||0;B_('prog','p_'+k,d>0?'off':'prog',d>0?Math.ceil(d):PG[k].n.split(' ').pop(),{fill:d>0?1-d/cdOf(k):null});B_('next','p_next','n','')}}
 B_('luck',s[1],s[3],s[2],s[0]=='g'?{g:s[1],n:F.st=='held'&&brk<=0?F.n:null}:{})}

/* ---------- go ---------- */
loadSave();size();addEventListener('resize',size);lvl=SV.l<NL?SV.l:0;part=SV.p||0;chk=SV.c||40;CFG.hp=maxHp();scr='home';boot=1;paused=true;AU.track('menu');setSave();
$('stick').style.opacity=.35;$('stick').style.transform=`translate(${PL+86*LK}px,${VHH-78*LK}px)`;
let last=performance.now(),acc=0;
app.addEventListener('pointerdown',()=>{if(st)storyNext()});addEventListener('keydown',()=>{if(st)storyNext()});
function loop(now){const d=Math.min(.1,(now-last)/1000);last=now;if(!document.hidden){acc+=d;let n=0;while(acc>=1/60&&n++<5){step(1/60);acc-=1/60}if(acc>.1)acc=0;$('app').classList.toggle('off',!!(scr||ld||st||pz));if(ld)loadDraw(d);else if(st)storyDraw(d);else if(scr)menuDraw(d);else{render();ui()}}requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{last=performance.now();acc=0;key.l=key.r=key.d=key.u=0;pts.clear();if(document.hidden&&mode=='play'&&!paused&&!cut)pauseGame()});
if(!window.__test)requestAnimationFrame(loop);

/* sound: the browser allows it only after a finished tap, so the sound engine is born inside that tap */
for(const t of['touchend','pointerup','click','keydown'])addEventListener(t,()=>AU.init(),{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{AU.sleep(document.hidden)});
