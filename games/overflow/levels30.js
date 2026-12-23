/* Thirty places in a row. Ten old lands and twenty new ones, three parts each: ninety roads. */
const UPK={crow:56,fish:38,drone:62,ghost:44,jelly:52};
/* small things on the ground */
const DECO={
 cactus(c,x,G,a=1){const h=26*a|0;R(c,'#6C9C54',x-3,G-h,7,h);R(c,'#A8C870',x-3,G-h,2,h);R(c,'#3E6A48',x+3,G-h,1,h);R(c,'#6C9C54',x-10,G-h*.6,7,4);R(c,'#6C9C54',x-10,G-h*.85,4,h*.3);R(c,'#6C9C54',x+4,G-h*.45,7,4);R(c,'#3E6A48',x+8,G-h*.75,4,h*.35);for(let j=3;j<h;j+=5)R(c,'#F0F0C0',x+(j%2?-1:1),G-h+j,1,1);R(c,'#F08898',x-2,G-h-2,5,2)},
 bones(c,x,G){for(let i=0;i<4;i++){R(c,'#F0E4CC',x+i*7,G-12+Math.abs(i-1.5)*2,2,12);R(c,'#F0E4CC',x+i*7+1,G-14+Math.abs(i-1.5)*2,4,2)}R(c,'#D8C8A8',x-3,G-3,32,3)},
 obel(c,x,G,a=1){const h=46*a|0,n=[2,3,5,7,11,13,17][Math.abs(x)%7];for(let j=0;j<h;j++){const w=5+j*.09|0;R(c,'#D8B078',x-w,G-h+j,w*2,1);R(c,'#F0D098',x-w,G-h+j,2,1);R(c,'#A87850',x+w-3,G-h+j,3,1)}for(let j=0;j<5;j++)R(c,'#F0D098',x-j,G-h-5+j,j*2,1);num(c,n,x-String(n).length*2,G-h+12,'#6C4838')},
 blossom(c,x,G,q=1){R(c,'#5A4038',x-3,G-42*q,5,44*q);R(c,'#785850',x-3,G-42*q,2,44*q);[['#A8648C',40,18],['#D880A8',36,16],['#F8B0CC',26,12],['#FFE4F0',12,9]].forEach((l,j)=>{for(let i=0;i<l[1];i++)disc(c,l[0],x+sr(.5,-.5)*(42-j*5)*q-j*1.5,G-58*q+sr(.5,-.5)*(28-j*4)*q-j*3,(6.5-j*1.4)*q)})},
 flower(c,x,G,a=1){const h=22*a|0,q=['#F8B0CC','#F8D870','#C8A0F0'][Math.abs(x)%3];R(c,'#5C8C48',x,G-h,1,h);R(c,'#5C8C48',x+1,G-h*.5,4,2);for(let i=0;i<34;i++){const a_=i*2.39996,r=Math.sqrt(i)*1.25;R(c,i<9?'#6C4430':q,x+Math.cos(a_)*r,G-h+Math.sin(a_)*r,2,2)}},
 boulder(c,x,G,a=1){for(let i=0;i<4;i++){const q=(12-i*2.6)*a;disc(c,['#8C4A34','#B8643C','#D8844C','#F0AC6C'][i],x-i*1.6,G-q*.7-i,q)}},
 coral(c,x,G,a=1){const q=[['#E0627A','#FFA8A0'],['#F09A50','#FFD890'],['#9068D0','#D0B0F8'],['#46BE9C','#A8F8D8']][Math.abs(x)%4],br=(X,Y,an,l,w)=>{for(let i=0;i<l;i++)R(c,q[w>2?0:1],X+Math.cos(an)*i,Y+Math.sin(an)*i,w,w);if(l>4)for(const d of[-.55,.45])br(X+Math.cos(an)*l,Y+Math.sin(an)*l,an+d,l*.68,Math.max(1,w-1))};br(x,G,-1.57,13*a,4)},
 kelp(c,x,G,a=1){for(let k=0;k<3;k++){const h=(40+k*14)*a;for(let j=0;j<h;j++){const X=x+k*6-6+Math.sin(j*.09+k)*4;R(c,'#1E6A64',X,G-j,2,1);if(j%8<4)R(c,j%16<8?'#3C9C7C':'#2C8470',X+(j%16<8?2:-4),G-j,4,1)}}},
 reed(c,x,G,a=1){for(let k=0;k<7;k++){const h=(18+h2(x,k)*18)*a|0;for(let j=0;j<h;j++)R(c,k%2?'#5C7C44':'#88A858',x+k*4-12+(j/h)**2*(k-3),G-j,1,1);if(k%3==0)R(c,'#7C5C3C',x+k*4-13+(k-3),G-h-5,3,6)}},
 deadt(c,x,G,a=1){const br=(X,Y,an,l,w)=>{for(let i=0;i<l;i++)R(c,'#4A4038',X+Math.cos(an)*i,Y+Math.sin(an)*i,w,w);if(l>5)for(const d of[-.6,.5])br(X+Math.cos(an)*l,Y+Math.sin(an)*l,an+d+sr(.3,-.15),l*.66,Math.max(1,w-1.4))};br(x,G+2,-1.57,24*a,5)},
 stall(c,x,G,a=0){const q=[['#D0604A','#F6E6C4'],['#4C90A0','#F6E6C4'],['#D8A040','#8C4838']][Math.abs(x)%3];R(c,'#6A4A38',x,G-34,3,34);R(c,'#6A4A38',x+43,G-34,3,34);R(c,'#8C6446',x-2,G-14,50,14);R(c,'#B0845C',x-2,G-14,50,2);for(let i=0;i<9;i++){R(c,q[i%2],x-4+i*6,G-42,6,9);R(c,q[i%2],x-3+i*6,G-33,4,2)}for(let i=0;i<6;i++)disc(c,['#E8A040','#D0604A','#8CB454'][i%3],x+5+i*7,G-17,3)},
 lampt(c,x,G){R(c,'#3A3440',x-1,G-46,3,46);R(c,'#3A3440',x-5,G-48,11,2);R(c,'#FFE8A0',x-3,G-56,7,8);R(c,'#3A3440',x-4,G-58,9,2);R(c,'#3A3440',x-4,G-2,9,2)},
 cable(c,x,G){for(const o of[0,60]){R(c,'#4A3E4C',x+o,G-60,3,60);R(c,'#4A3E4C',x+o-6,G-58,15,2)}for(let i=0;i<60;i++){R(c,'#2A2430',x+i+1,G-57+Math.sin(i/60*3.14)*10,1,1);if(i%12==6)R(c,'#FFD868',x+i,G-56+Math.sin(i/60*3.14)*10,3,3)}},
 icec(c,x,G,a=1){for(const[d,h_,w]of[[-9,16,5],[8,20,5],[0,34,7]]){const H=h_*a|0;for(let j=0;j<H;j++){const t=j/H,v=(t<.25?t/.25:1)*w*a;R(c,'#7CB4DC',x+d*a-v/2-(H-j)*d*.02,G-H+j,Math.max(1,v),1);R(c,'#E8FAFF',x+d*a-v/2-(H-j)*d*.02,G-H+j,Math.max(1,v*.35),1)}}},
 palmt(c,x,G,a=1){const h=52*a|0;for(let j=0;j<h;j++){R(c,j%5?'#8C6C48':'#6A4E36',x+Math.sin(j/h*1.3)*9,G-j,4,1)}const X=x+11,Y=G-h;for(let f=0;f<9;f++){const an=-2.9+f*.33;for(let i=0;i<22*a;i++){const t=i/(22*a);R(c,f<3?'#8CC05C':f<6?'#5C9848':'#3C703C',X+Math.cos(an)*i,Y+Math.sin(an)*i*.7+t*t*14,2,Math.max(1,4-t*3))}}},
 totem(c,x,G,a=1){const h=44*a|0;for(let j=0;j<h;j++){R(c,j%11?'#9C9070':'#5E5846',x-8,G-h+j,16,1);R(c,'#C8BC94',x-8,G-h+j,3,1);R(c,'#6E664E',x+5,G-h+j,3,1)}for(let k=0;k<h/11-1;k++)dig(c,(x+k*7)%2,x-3,G-h+3+k*11,'#7CF0C8',2);for(let i=0;i<6;i++)R(c,'#5C9848',x-8+i*3,G-h-2+(i%2),2,5+i%3*4)},
 basalt(c,x,G,a=1){for(let i=0;i<5;i++){const h=(20+h2(x,i)*30)*a|0;R(c,'#2C2028',x+i*7-16,G-h,7,h+2);R(c,'#5C4448',x+i*7-16,G-h,2,h);R(c,'#7C5C5C',x+i*7-16,G-h,7,2)}R(c,'#F88830',x-9,G-6,1,6);R(c,'#F88830',x+5,G-9,1,9)},
 fernd(c,x,G,a=1){for(let s=-1;s<2;s++)for(let i=0;i<30*a;i++){const t=i/(30*a),X=x+s*i*.5+s*t*t*8,Y=G-i*(1.1-Math.abs(s)*.3);R(c,'#246C70',X,Y,1,2);const l=(1-t)*9;for(let k=1;k<l;k++){R(c,k%2?'#48A888':'#8CE0A0',X+k,Y-k*.4,1,1);R(c,k%2?'#48A888':'#2C8480',X-k,Y-k*.4,1,1)}}},
 neuron(c,x,G,a=1){LV.lights.push({x,y:G-40*a,r:40});const br=(X,Y,an,l,w,k)=>{for(let i=0;i<l;i++)R(c,i<l*.5?'#6C5498':'#A888C8',X+Math.cos(an)*i,Y+Math.sin(an)*i,w,w);if(k>0)for(const d of[-.6,.5])br(X+Math.cos(an)*l,Y+Math.sin(an)*l,an+d+sr(.3,-.15),l*.7,Math.max(1,w-1),k-1);else{const X_=X+Math.cos(an)*l,Y_=Y+Math.sin(an)*l;disc(c,x%2?'#F8A860':'#58C4D8',X_,Y_,3);disc(c,x%2?'#FFE8B0':'#C8FAFF',X_,Y_-1,1)}};br(x,G+2,-1.57,17*a,4,2)},
 dish(c,x,G){R(c,'#64748C',x-1,G-22,3,22);R(c,'#A4B4C8',x-7,G-2,15,3);for(let i=-11;i<12;i++){const y=G-24-(i*i)*.07;R(c,'#E4ECF4',x+i,y-4,1,4);R(c,'#64748C',x+i,y,1,1)}R(c,'#A4B4C8',x,G-38,1,10);R(c,'#FF6050',x-1,G-40,3,3)},
 flag(c,x,G){R(c,'#E4ECF4',x,G-30,2,30);R(c,'#5C8CE0',x+2,G-30,16,10);dig(c,1,x+8,G-28,'#FFFFFF')},
 doorh(c,x,G){const n=[1,2,4,8,16,32,64][Math.abs(x)%7];R(c,'#E8A860',x-2,G-48,30,48);R(c,'#304854',x,G-46,26,46);R(c,'#4C6C78',x,G-46,9,46);num(c,n,x+13-String(n).length*2,G-38,'#FFE4A0');R(c,'#FFE4A0',x+20,G-22,2,2)},
 plant(c,x,G){R(c,'#B8644C',x-6,G-10,12,10);R(c,'#D8846C',x-6,G-10,12,2);for(let i=0;i<9;i++)for(let k=0;k<16;k++)R(c,i%2?'#5C9860':'#3C7050',x+(i-4)*k*.16*1.2,G-10-k*1.1+Math.abs(i-4)*k*.12,2,1)},
 reel(c,x,G,a=16){disc(c,'#44403E',x,G-a,a);disc(c,'#A08C70',x,G-a,a-2);for(let k=0;k<3;k++){const q=k*2.09;disc(c,'#44403E',x+Math.cos(q)*a*.5,G-a+Math.sin(q)*a*.5,a*.24)}disc(c,'#D8C8A0',x,G-a,a*.2)},
 cell10(c,x,G){for(let i=0;i<5;i++){R(c,'#D8C8A0',x+i*15,G-17,14,16);R(c,'#F8F0D8',x+i*15,G-17,14,2);dig(c,(x+i*3)%2,x+4+i*15,G-13,'#3C3834',2)}R(c,'#6C5C50',x-2,G-1,78,2)},
 megal(c,x,G,a=1){const h=50*a|0;for(let j=0;j<h;j++){const w=9+Math.sin(j*.2+x)*1.5;R(c,'#8C6C70',x-w,G-h+j,w*2,1);R(c,'#C8A08C',x-w,G-h+j,3,1);R(c,'#5C4858',x+w-4,G-h+j,4,1)}for(const s of[-4,3])R(c,'#FFC070',x+s,G-h+12,2,2)}};
{const d0=drawDeco;drawDeco=function(q){const f=DECO[q[0]];if(!f)return d0(q);const x=q[1]|0;f(wc,x,gyAt(x)+3,q[2],q[3])}}
const OLD=LEVELS.slice(0,10),E30=LEVELS[10],N30=LEVELS[11],H30=LEVELS[12];
const RND_DEC=['cactus','obel','blossom','flower','boulder','coral','kelp','reed','deadt','icec','palmt','totem','basalt','fernd','neuron','megal'];
{const d0=dec;dec=dx=>{const k=DEC[sr(DEC.length)|0];if(DECO[k])D(k,dx,...(k=='reel'?[sr(20,12)|0]:RND_DEC.includes(k)?[sr(1.25,.75)]:[]));else{const s_=DEC;DEC=[k];d0(dx);DEC=s_}}}
{const e0=en;en=(dx,k)=>{k=k||ENL[sr(ENL.length)|0];if(UPK[k]&&k!='crow'&&k!='fish')e(k,dx,{up:UPK[k]+sr(14)|0});else e0(dx,k)}}
/* the friend waits at the start of an old road */
const metFirst=(L,k)=>{const fn=L.parts[0].go,y=L.parts[0].y||L.y;L.parts[0].go=()=>{hh=TH.cave?250:0;f(150);LV.meet={x:gx+40};f(210);fn()};L.ally=k;L.meet=k};
const LV30=(n,s,dc,fl,parts,o)=>({n,s,parts,dc,fl,y:560,tips:[],...o});
const N20={
desert:LV30('Prime Desert','only primes hold you',['cactus','cactus','obel','bones','rock'],['hog','worm','crow','cact'],[
 ['Hot Numbers','dune','dune','walk meet sieve hills duel ck sieve steps cliff walk heart ck saws sieve fight long isles walk'],
 ['The Sieve','dune_d','dune','walk sieve isles hills ck sieve shaft duel spikes ck long fight sieve crumb walk heart ck wheel sieve hills duel'],
 ['Night over the Sand','dune_n','dune','sieve duel mover ck expo saws sieve fight ck spikes bits long boss duel sieve heart isles fight walk']],{ally:'fox',meet:'fox',mid:{2:['r_fox',.52]}}),
garden:LV30('Fibonacci Garden','every step is the last two',['blossom','blossom','flower','flower','fence','bush'],['hog','bat','slime','crow'],[
 ['Petals','garden','garden','walk meet fibo hills duel ck fibo spring walk long ck fight steps fibo heart crumb walk'],
 ['Golden Road','garden','garden','fibo wheel hills ck bits fibo duel springspike ck long fight cloud fibo heart ck saws wheel hills duel'],
 ['Garden at Dusk','garden_d','garden','fibo saws duel ck pendgap fibo fight mover ck expo cloud long boss fibo heart duel isles fight']],{ally:'deer',meet:'deer',mid:{2:['r_hare',.62]}}),
canyon:LV30('Sorting Canyon','small first, big last',['boulder','boulder','cactus','bush','rock'],['goat','hog','bomb','crow'],[
 ['Red Walls','mesa','mesa','walk meet sortc hills duel ck cliff sortc spikes walk ck fight steps sortc heart long isles walk'],
 ['Bubble Bridge','mesa','mesa','sortc saws cliff ck fight sortc pend duel ck expo shaft long sortc heart ck wheel spikefield fight hills'],
 ['Echo of the Canyon','mesa_d','mesa','cliff sortc duel ck pendgap saws fight sortc ck crumbsaw long tunnel boss sortc heart duel bits fight']],{ally:'rac',meet:'rac',mid:{2:['r_rac',.66]}}),
reef:LV30('Queue Reef','first in, first out',['coral','coral','kelp','kelp','rock'],['jelly','fish','jelly','bat'],[
 ['Under the Light','reef','reef','walk meet queue isles duel ck wavep hills queue walk ck fight steps mover heart queue long walk'],
 ['The Long Queue','reef','reef','queue wavep saws ck duel queue isles pend ck fight long cantor queue heart ck wavep sawjump duel hills'],
 ['Blue Dark','reef_d','reef','wavep queue duel ck pendgap mover fight queue ck saws crumb long boss wavep heart duel queue fight']],{ally:'oct',meet:'oct',mid:{2:['r_oct',.55]}}),
marsh:LV30('Random Marsh','nobody knows the next step',['deadt','reed','reed','reed','mush'],['slime','bat','fish','bomb'],[
 ['Wet Dice','marsh','marsh','walk meet dice hills duel ck dice crumb walk spikes ck fight dice steps heart long isles walk'],
 ['A Thousand Tries','marsh','marsh','dice wheel saws ck duel dice bits pend ck fight long sink dice heart ck crumbsaw mixa duel hills'],
 ['Fire in the Fog','marsh_n','marsh','dice duel pendgap ck mixa fight saws dice ck cloud springspike long boss dice heart duel mover fight']],{ally:'frog',meet:'frog',mid:{2:['r_frog',.74]}}),
city:LV30('Graph City','every road is an edge',['lampt','lampt','cable','stall'],['drone','crow','bomb','comp'],[
 ['Roofs','town_d','town','walk meet towers graph duel ck fight towers saws long ck graph laser cliff heart walk duel graph'],
 ['Strings of Light','town_n','town','graph towers duel ck pend graph wheel fight ck tunnel long graph heart ck laser towers mixa duel cliff'],
 ['The Last Edge','town_n','town','towers graph fight ck gauntlet graph pendgap duel ck crumbsaw towers long boss graph heart duel vec2 fight']],{ally:'spi',meet:'spi',mid:{2:['r_spi',1]}}),
bazaar:LV30('Hash Bazaar','every thing has its box',['stall','stall','stall','lampt','crate'],['bomb','slime','drone','hog'],[
 ['Morning Market','town','bazaar','walk rooms duel sieve ck fight stone towers rooms walk ck mixa long spikes heart rooms duel'],
 ['Box Number Seven','town','bazaar','rooms press duel ck sieve belt fight rooms ck towers long tunnel heart ck mixa rooms saws duel cliff'],
 ['Closed Shops','town_d','bazaar','rooms gauntlet duel ck belt towers fight sieve ck pendgap rooms long boss press heart duel mixa fight']],{mid:{2:['r_mag',1.05]}}),
glacier:LV30('Mirror Glacier','left is right, right is left',['icec','icec','spine','rock'],['goat','ghost','crow','stack'],[
 ['Blue Wall','ice','ice','walk ice shaft isles ck duel cliff ice spikes ck fight wind long heart ice mover walk duel'],
 ['Under the Lights','ice_n','ice','ice cantor duel ck pend cliff ice fight ck mover long crumbsaw heart ck ice wind sawjump duel shaft'],
 ['The Race','ice_d','ice','long ice duel ck pendgap long fight ice ck cliff vec2 long boss ice heart duel cantor fight']],{mid:{2:['r_hare',1.1]}}),
ruins:LV30('Cipher Ruins','read it twice',['totem','totem','palmt','palmt','fernd'],['snakeling','worm','bat','stack'],[
 ['Green Stones','ruin','ruin','walk meet mod3 duel tunnel ck bits cliff fight mod3 ck pend long rooms heart mod3 duel walk'],
 ['The Key','ruin','ruin','mod3 tunnel duel ck rooms pendgap fight mod3 ck cantor long spikefield heart ck bits tunnel duel cliff'],
 ['Whispers','ruin_n','ruin','tunnel mod3 fight ck gauntlet rooms duel mod3 ck pendgap crumbsaw long boss mod3 heart duel tunnel fight']],{ally:'snake',meet:'snake',mid:{2:['r_snake',1.12]}}),
tree:LV30('Tree of Choices','left or right',['tree','tree','mush','bush'],['bat','crow','slime','ghost'],[
 ['Roots','tree1','tree','walk tree duel bits ck cloud fight tree isles ck wind long tree heart walk duel crumb'],
 ['Branches','tree1','tree','tree cloud duel ck pend tree fight vec ck long wheel tree heart ck cantor wind mixa duel'],
 ['The Crown','f_deep','tree','cloud tree fight ck vec2 pendgap duel tree ck mixb long crumbsaw boss tree heart duel cloud fight']],{mid:{2:['r_owl',1.15]}}),
volcano:LV30('Compiler Volcano','it runs hot',['basalt','basalt','basalt','rock'],['goat','bomb','hog','stack'],[
 ['Warm Stones','volc','volc','walk gey duel spikes ck geypit cliff fight gey ck saws long geypit heart tunnel duel gey walk'],
 ['Optimization','volc','volc','geypit gauntlet duel ck sortc gey fight pend ck geypit long press heart ck gey sortc crumbsaw duel'],
 ['Crater','volc_h','volc','gey geypit fight ck gauntlet pendgap duel gey ck geypit sawjump long boss gey heart duel spikefield fight']],{mid:{0:['loop',1.7],2:['r_rac',1.5]}}),
plains:LV30('Plains of Life','two or three neighbours',['tree','flower','flower','bush','fence'],['hog','crow','worm','jelly'],[
 ['Green Cells','plain','plain','walk life duel hills ck life long fight pend ck life steps spikes heart mixa duel life walk'],
 ['Generations','plain_d','plain','life long duel ck wheel life fight saws ck long life pendgap heart ck cantor life springspike duel hills'],
 ['Still Life','plain_n','plain','life duel gauntlet ck pendgap life fight long ck mixa crumbsaw life boss duel heart life long fight']],{mid:{0:['twins',1.7],2:['r_frog',1.5]}}),
coast:LV30('Fractal Coast','the closer, the longer',['fernd','fernd','rock','boulder'],['fish','drone','bat','slime'],[
 ['Small and Smaller','fract','fract','walk cantor duel wavep ck isles fight cantor boats ck saws long wavep heart cantor duel cliff'],
 ['Zoom','fract','fract','cantor wavep duel ck expo pendgap fight cantor ck boats long mixa heart ck wavep cantor sawjump duel'],
 ['Endless Shore','fract_n','fract','wavep cantor fight ck pendgap boats duel cantor ck vec2 long mixb boss wavep heart duel cantor fight']],{mid:{0:['sine',1.7],2:['r_oct',1.55]}}),
heap:LV30('Heap Wastes','what nobody remembers',['bones','megal','deadt','rock'],['worm','ghost','bomb','stack'],[
 ['Lost Objects','dune_n','heap','walk belt duel tunnel ck sieve fight belt pend ck long gauntlet belt heart cliff duel isles'],
 ['The Collector','mesa_n','heap','belt saws duel ck tunnel pendgap fight belt ck sortc long press heart ck belt crumbsaw towers duel'],
 ['Free Memory','mesa_n','heap','belt gauntlet fight ck pendgap tunnel duel belt ck sieve sawjump long boss belt heart duel graph fight']],{mid:{0:['kraken',1.6],2:['r_spi',1.6]}}),
lake:LV30('Quantum Lake','here and there at once',['spine','reed','reed','icec'],['ghost','fish','ghost','bat'],[
 ['Still Water','lake','lake','walk quant duel wavep ck quant cliff fight gift_psi quant ck long mixb pend heart quant duel walk'],
 ['Two Moons','lake_n','lake','quant wavep duel ck pendgap quant fight boats ck long mixb quant heart ck cantor sawjump quant duel'],
 ['The Observer','lake_n','lake','quant mixb fight ck gauntlet quant duel pendgap ck wavep crumbsaw long boss quant heart duel mixb fight']],{mid:{0:['moon',1.3],2:['r_snake',1.65]}}),
grove:LV30('Neural Grove','it learns while you walk',['neuron','neuron','neuron','mush'],['drone','ghost','slime','comp'],[
 ['First Layer','grove','grove','walk sink duel graph ck sink fight pend gift_grad sink ck long mixb tree heart sink duel walk'],
 ['Hidden Layer','grove','grove','sink graph duel ck pendgap sink fight tree ck long mixb laser heart ck sink graph sawjump duel'],
 ['Output','grove_h','grove','graph sink fight ck gauntlet pendgap duel mixb ck tree crumbsaw long boss sink heart duel graph fight']],{mid:{0:['rec',1.5],2:['r_deer',1.7]}}),
orbit:LV30('Orbit','falling forever, never landing',['dish','flag','rock','dish'],['drone','comp','drone','bomb'],[
 ['Low Ground','orbit','orbit','walk orbit duel isles ck vec orbit fight laser ck long wheel orbit heart pend duel cliff'],
 ['The Station','orbit','orbit','orbit laser duel ck graph vec2 fight orbit ck gauntlet long wheel heart ck pendgap orbit cloud duel'],
 ['Escape Velocity','orbit','orbit','vec2 orbit fight ck long pendgap duel orbit ck laser sawjump long boss vec2 heart duel orbit fight']],{mid:{0:['dead',1.6],2:['r_hare',1.75]}}),
turing:LV30('Turing Road','read, write, move',['reel','cell10','reel','gear'],['comp','drone','stack','bomb'],[
 ['The Tape','tape','tape','walk belt duel bits ck mod3 fight belt press ck long gauntlet mod3 heart belt duel tunnel'],
 ['Read and Write','tape','tape','belt mod3 duel ck press pendgap fight sortc ck laser long boss belt heart mod3 duel bits fight'],
 ['Does It Stop?','tape_n','tape','mod3 belt fight ck gauntlet pendgap duel sortc ck laser tunnel long boss belt heart duel mod3 fight']],{mid:{1:['r_mag',1.6],2:['r_owl',1.75]}}),
hotel:LV30('Infinite Hotel','no free rooms, but one more for you',['doorh','doorh','plant','lampt'],['ghost','comp','bomb','goat'],[
 ['Lobby','hotel','hotel','walk rooms duel towers ck press fight rooms mixa ck long tunnel rooms heart gauntlet duel cliff'],
 ['Room n + 1','hotel','hotel','rooms pend duel ck towers sortc fight rooms ck press long pendgap heart ck rooms dice graph duel'],
 ['Room ∞','hotel','hotel','rooms gauntlet fight ck pendgap towers duel rooms ck mixb crumbsaw long boss rooms heart duel press fight']],{mid:{0:['stack',1.9],2:['r_wolf',1.85]}}),
stones:LV30('Twelve Stones','if only one can stay',['megal','megal','deadt','rock'],['goat','ghost','drone','worm'],[
 ['Who Is Right','stones','stones','walk gauntlet duel sieve ck fibo fight sortc queue ck long dice graph heart mod3 duel life'],
 ['Everything You Learned','stones','stones','tree wavep duel ck cantor rooms fight quant ck long sink belt heart ck gey orbit mixa duel'],
 ['The First Friend','stones','stones','gauntlet pendgap fight ck mixb crumbsaw duel vec2 ck long sawjump mixa boss walk heart duel hills']],{mid:{0:['twins',2],2:['r_fox',2.05]}})};
/* the order of the journey: o = the number of an old level */
const ORD=[0,1,'desert',2,'garden',3,'canyon',4,'reef','marsh',5,'city','bazaar',6,'glacier','ruins','tree',7,'volcano','plains','coast','heap','lake','grove','orbit','turing','hotel',8,'stones',9],NL=ORD.length,OLDTO=ORD.map((v,i)=>[v,i]).filter(q=>typeof q[0]=='number').sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
Object.assign(PC,{gift_psi(){f(40);gift('p_psi',40);f(90)},gift_grad(){f(40);gift('p_grad',40);f(90)}});
{const out=[];ORD.forEach((v,i)=>{let L;const d=i*.41;if(typeof v=='number'){L=OLD[v];L.o=v;L.mid={};for(const k in MID){const[a,b]=k.split(',').map(Number);if(a==v)L.mid[b]=MID[k]}}
 else{L=N20[v];L.id=v;L.parts=L.parts.map(([n,th,tr,list],p)=>({n,th,tr,go:road(d+p*.5,list,L.id=='hotel'?{}:{})}))}L.d=d;out.push(L)});
 metFirst(OLD[1],'hare');metFirst(OLD[2],'tort');metFirst(OLD[3],'wolf');metFirst(OLD[4],'mag');metFirst(OLD[5],'owl');OLD[8].mid[2]=['r_tort',1.9];
 for(const k in N20)N20[k].fl=N20[k].fl.map(q=>q=='snakeling'?'cact':q);
 LEVELS.length=0;LEVELS.push(...out,E30,N30,H30)}
const dOf=n=>{const L=LEVELS[n];return L.inf?Math.min(12,INF.floor*.9+2):L.d??0};
/* the endless road knows the new pieces too */
for(const k of['sieve','fibo','sortc','queue','dice','life','quant','sink','wavep','mod3','graph','pend','pendgap','belt','cantor','rooms','tunnel','towers','cliff','mixa','mixb'])CH_.push(d=>PC[k](d));
const INF_TH=['village','forest','mountain','harbor','sky','clock','summit','board','dune','garden','mesa_d','reef','marsh','town_n','ice','ruin','volc','plain','fract','lake_n','grove','orbit','tape','hotel','stones'],INF_TR=['village','forest','mountain','harbor','sky','clock','summit','board','dune','garden','mesa','reef','marsh','town','ice','ruin','volc','plain','fract','lake','grove','orbit','tape','hotel','stones'];
infRoll=function(){const bs=['loop','twins','stack','rec','kraken','sine','dead','moon',...AK.map(k=>'r_'+k),'god'];INF.seed=Math.random()*1e6|0;const i=INF.seed%INF_TH.length;ENDLESS.th=INF_TH[i];ENDLESS.tr=INF_TR[i];ENDLESS.boss=bs[(INF.floor*3+INF.seed)%Math.min(bs.length,4+INF.floor*2)]};
