/* The journey: ten long levels, three places in each, one boss at the very end. */
const T2=(k,b,o)=>THEMES[k]={...THEMES[b],...o};
T2('v_am','village',{sky:['#8FB4C4','#9DBEC8','#ADC8CB','#C0D2CC','#D2DAC9','#E2DFC4','#EEE2BE','#F5E3B8','#F8E3B4','#F8E3B4'],sun:['#FFF4D2',90,96,12]});
T2('v_road','village',{sky:['#8C93A8','#A09FAE','#B8ABAE','#CFB6A6','#E0BE9B','#EBC190','#F0BE84','#EFB67A','#EFB67A','#EFB67A'],near:['#5F7A66','#54705C','#476350','#4E6B57'],sun:['#FCE0A8',210,124,14],night:.15});
T2('v_night','village',{sky:['#151B2C','#192035','#1E273E','#252F48','#2D3852','#36425B','#404C63','#4A566A','#525E6F','#525E6F'],sun:null,stars:0,cl:['#2D3852','#273149'],far:['#2F3B50','#46536A','#2A354A'],near:['#26332F','#212D2A','#1C2725','#1F2B28'],g:'#3D5140',l:'#5D7355',d:'#3E332F',k:'#322925',t:'#4C403A',tuft:['#5D7355','#33463A'],flow:0,night:1,fx:'fly',tint:['#101830',.2]});
T2('f_edge','forest',{sky:['#54708A','#6A8494','#86999A','#A3AC98','#BDBA92','#D2C28A','#DDC384','#E0BF80','#E0BF80','#E0BF80'],night:.2,tint:null,fx:'leaf'});
T2('f_deep','forest',{sky:['#10201F','#132725','#172E2B','#1C3631','#223E37','#28473D','#2F4F43','#365748','#365748','#365748'],dark:.16,night:1});
T2('m_low','mountain',{sky:['#7E98AC','#90A6B4','#A6B6BA','#BCC5BE','#D0D0BC','#E0D6B6','#E8D7AE','#EAD4A8','#EAD4A8','#EAD4A8'],tint:null,night:.1});
T2('m_storm','mountain',{sky:['#2F3946','#364250','#3F4B59','#495663','#54616C','#5F6B74','#69757B','#727D80','#727D80','#727D80'],cl:['#4A5562','#404B58'],night:.7,tint:['#1C2430',.2]});
T2('c_deep','cave',{dark:.3,g:'#5A4A6C',l:'#A184B8',tuft:['#8A6EA2','#5A4A6C']});
T2('h_night','harbor',{sky:['#16202F','#1B2838','#213142','#293B4C','#334757','#3E5361','#4A5F69','#56696F','#56696F','#56696F'],sun:['#E8E2D2',320,60,12],night:.9,tint:['#101A2C',.18],cl:['#334757','#2C3E4D']});
T2('s_high','sky',{sky:['#141A38','#1B2348','#252F5B','#323F6F','#435284','#586797','#7180A8','#8D98B6','#A9B1C4','#A9B1C4'],stars:0,sun:['#F6F3E4',300,40,10],far:['#5F6E98','#8792B4','#556389'],near:['#8D98BC','#808CB2',null,null],night:.8});
T2('k_heart','clock',{sky:['#2E1512','#3A1A15','#481F18','#58271C','#6A3021','#7C3A26','#8C452C','#985033','#985033','#985033'],near:['#3A1C18',null,null,null],night:.9});
T2('u_low','summit',{sky:['#5B6B86','#6D7C94','#828FA2','#99A3AE','#B0B5B6','#C6C4B8','#D6CEB6','#DFD2B2','#DFD2B2','#DFD2B2'],stars:0,night:.3,tint:null});
const spk=(dx,w)=>LV.haz.push({k:'spk',x:gx+dx,w,y:gyy}),amb=(w,...l)=>{f(w);LV.amb.push({x0:gx-w+24,x1:gx-24,w:l,st:0})},gift=(k,dx,dy=-18)=>LV.items.push({k:'gift',g:k,x:gx+dx-6,y:gyy+dy}),les=(dx,b,t)=>LV.les.push({x:gx+dx,b,t});
let ENL=['hog'],DD=1,DEC=['tree'];
let en=(dx,k)=>{k=k||ENL[sr(ENL.length)|0];e(k,dx,{up:k=='crow'?56:k=='fish'?38:0,n:k=='slime'?Math.min(3,1+(DD/3|0)):4})},dec=dx=>{const k=DEC[sr(DEC.length)|0];D(k,dx,...(k=='house'?[sr(50,38)|0,sr(42,34)|0]:k=='gear'?[sr(28,16)|0]:k=='crate'?[1+sr(3)|0]:k=='fence'?[sr(70,40)|0]:[sr(1.35,.8)]))},rest=n=>{dec(sr(n*.7,8));f(n)};
/* skill pieces. d = difficulty, about 0 to 12 */
/* old bosses stand on the road. The first eight in their own lands, then three come back stronger */
const MID={'0,2':['loop',1],'1,2':['twins',1],'2,2':['stack',1],'3,2':['rec',1],'4,2':['kraken',1],'5,2':['sine',1],'6,2':['dead',1],'7,2':['moon',1],'8,0':['twins',1.4],'8,2':['stack',1.4],'9,0':['sine',1.3]},midOf=(n,p)=>LEVELS[n]&&LEVELS[n].mid?LEVELS[n].mid[p]:null;
const PC={
boss(){const q=hh;hh=0;f(60);ck(-30);f(60);LV.marks.a0=Math.round(gx);f(380);LV.marks.a1=LV.marks.a0+380;f(80);ck(-40);f(40);hh=q},
walk(d){rest(110);en(-40);if(d>5)en(-80)},duel(d){rest(170);en(-120);en(-50)},
hills(d){for(let i=0;i<2;i++){s(80,-30-d*2);s(80,30+d*2);line(-150,7,18)}en(-20)},
down(d){pad(4);line(10,20,17);s(360,150);if(d>3)saw(-140,-60,0,0,1,10);f(40);en(-20,'hog')},up(d){line(0,8,22);s(200,-100);en(-20)},
steps(d){for(let i=0;i<3;i++){cl(-36);f(66);if(d>2&&i<2)spk(-26,16);if(i==1)en(-46)}},
gap(d){const w=Math.min(118,64+d*5);arc(0,w,5,26);g(w)},
isles(d){for(let i=0;i<3;i++){const w=Math.min(104,60+d*4);arc(0,w,4,24);g(w);f(Math.max(26,46-d*1.5));if(d>4&&i==1)saw(-14,-50,0,26,2,9)}},
spikes(d){for(let i=0;i<3+(d>6);i++){f(72-d*1.6);const w=Math.min(44,18+d*2.4);spk(0,w);f(w)}f(30)},
spikefield(d){const w=170+d*5;spk(0,w);so('mover',14,-26,38,8,{ax:0,ay:10,sp:2,ph:0});so('mover',w/2-6,-34,36,8,{ax:34,ay:0,sp:1.2+d*.05,ph:1});arc(20,w-40,7,26,-44);f(w)},
saws(d){f(50);saw(20,-10,44,0,1.4+d*.08);f(120);saw(20,-10,44,0,1.7+d*.08);f(110)},
sawjump(d){g(70);saw(-35,-38,0,34,2+d*.06,10);f(60);g(80);saw(-40,-44,0,38,2.2+d*.06,10)},
press(d){for(let i=0;i<3;i++){press2(26,34,Math.max(1.7,2.5-d*.06),i*.7);f(74-d)}f(20)},
laser(d){for(let i=0;i<3;i++){laser(26,Math.max(1.9,2.8-d*.07),i*(d>5?.75:1.2));f(72)}},
crumb(d){const n=5+(d>5);for(let i=0;i<n;i++)so('crumb',14+i*44,-6-(i%2)*10,Math.max(22,31-d),8);arc(16,n*42,8,24,-30);g(n*44+18)},
crumbsaw(d){for(let i=0;i<6;i++)so('crumb',14+i*44,-6,28,8);saw(72,-44,0,32,2,9);saw(160,-44,0,32,2.3,9);g(282)},
wheel(d){wheel(102,-26,60,4,.8+d*.04);if(d>5)saw(102,-26,0,0,1,14);arc(30,146,8,60,-44);g(204)},
bits(d){for(let i=0;i<4;i++)bit(14+i*50,-6-(i%2)*8,1-i%2,Math.max(26,36-d));if(d>5)saw(114,-60,0,28,2,9);arc(20,180,7,22,-34);g(214)},
shaft(d){f(110);so('rock',-74,-206,28,158);col(-24,7,20,-34);cl(-158);rest(80)},
spring(d){spg(-14);cl(-98);rest(90);en(-30)},springspike(d){spk(-90,40);spg(-14,345);cl(-108);f(26);spk(0,20);f(70)},
vec(d){vec(44,-36,-32,375);arc(50,170,8,64,-44);g(240)},vec2(d){vec(44,-36,-40,385);vec(172,-104,-28,385);if(d>5)saw(112,-150,0,20,2,9);arc(44,260,10,100,-50);cl(-60);g(300)},
wind(d){zone('wind',12,60,240,30);col(42,7,22,-20);cl(-112);g(88);if(d>5)saw(-10,-60,0,26,2,8);rest(80)},
cloud(d){for(let i=0;i<4;i++)so('cloud',16+i*64,-6-i*14,Math.max(32,46-d),9);if(d>6)saw(116,-86,0,0,1,9);arc(20,220,8,22,-50);cl(-40);g(270)},
mover(d){so('mover',16,-6,40,8,{ax:0,ay:26,sp:1.3+d*.04,ph:0});so('mover',96,-6,40,8,{ax:0,ay:30,sp:1.3+d*.04,ph:2.4});so('mover',176,-6,40,8,{ax:0,ay:26,sp:1.3+d*.04,ph:4.6});if(d>5)saw(84,-30,0,0,1,9);g(232)},
ride(d){so('mover',18,-8,46,8,{ax:0,ay:3,sp:2,ph:0});so('mover',150,-8,44,8,{ax:66,ay:0,sp:.9,ph:0});laser(150,2.6,0,120);arc(20,280,10,20,-34);g(304)},
portal(d){f(120);en(-60);portA(-16);cl(-190);portB(26);rest(110)},
boats(d){for(let i=0;i<4;i++){so('mover',14+i*78,-6,40,8,{ax:0,ay:4,sp:2,ph:i});if(i<3)leap(72+i*78,i*.5,84+d*3)}arc(20,280,10,24,-34);g(318)},
stone(d){rest(80);so('slab',-26,-7,24,7,{src:1,dx:24,dy:0});g(124)},
low(d){zone('low',0,270,240,40);if(d>5)saw(130,-90,0,50,1.4,12);arc(10,240,11,90,-20);g(260)},
ice(d){zone('ice',0,320,200,140);line(10,16,18);s(300,120);saw(-150,-14,60,0,1.4,11);f(60);if(d>5)spk(-34,22)},
fight(d){const n=2+(d>3)+(d>7),a=[],b=[];for(let i=0;i<n;i++)a.push(ENL[sr(ENL.length)|0]);for(let i=0;i<n;i++)b.push(ENL[sr(ENL.length)|0]);amb(330,a,b)},
gauntlet(d){laser(30,2.4,0);f(80);spk(0,20);f(70);press2(20,32,2.1,.4);f(80);saw(30,-10,40,0,2);f(120)}};
/* a road made of pieces; "ck" is a lamp */
const road=(d,list,o={})=>()=>{DD=d;hh=o.hh||0;rest(210);let k=0;for(const w of list.split(' ')){if(w=='ck'){f(40);ck(-20);f(20);continue}if(w=='heart'){it('heart',-30,-18);continue}if(w=='shard'){it('shard',-40,-24);continue}
 if(gyy<250){line(0,12,20);s(260,210)}if(gyy>(w=='long'?570:800)){spg(-14);cl(-104);rest(60);spg(-14);cl(-104);rest(50)}PC[w](d+k*.12);if(sr()<.55)s(96,(gyy>470?-1:1)*(sr(64,24)|0));const en_=w!='fight'&&sr()<.28+d*.045;rest(en_?104:sr(76,46)|0);if(en_)en(-52);k++}if(o.end)o.end()};
/* old places keep their hand-made road; the arena at the end is now only a clearing */
let FINAL=0;const arena0=arena;
const LEND=()=>{f(200);LV.gate={x:gx-120};f(140)};
{const old={};for(const L of LEVELS)old[L.n]=L.go;
const first=()=>{ENL=['slime'];DD=0;D('house',40,48,38);D('lamp',112);D('tree',170);f(200);les(-190,'move','Move with your left thumb');line(10,6);f(100);les(-60,'jump','Jump. Hold it to go higher');cl(-22);f(90);cl(-22);f(80);arc(0,54,4,24);g(54);D('tree',30);f(130);D('fence',-110,60);
 les(-90,'hit','Hit the slime. Wait until it lands');e('slime',-10,{n:1});f(150);e('slime',-60,{n:1});f(60);line(10,10,16);s(170,70);les(-150,'roll','Run, then pull the stick down to roll');s(90,-30);f(80);ck(-40);D('lamp',-70);
 les(-10,'wall','Jump at the wall. On the wall, press Jump again');f(60);cl(-52);f(110);D('house',20,44,36);e('hog',-20);les(-100,'open','Hogs are closed. Hit when it lies on its back');f(200);D('fence',-120,70);cl(-60);f(110);it('heart',-50,-16);
 gift('dash',-20);f(90);les(-60,'dash','New: Dash. Jump, then dash over the gap');arc(0,128,6,30);g(132);f(140);ck(-90);D('tree',-40,1.2);e('crow',-10,{up:60});les(-110,'crow','A crow falls on you. Step away, then hit');f(150);line(0,14,17);pad(-10);s(260,110);r(70,-40);arc(4,130,7,40,-24);g(140);f(140);e('hog',-60);e('slime',-20,{n:2});f(120)};
const withGift=(fn,g,t)=>()=>{gift(g,150);les(170,g=='luck'?'luck':'cut',t);if(g=='luck')D('mush',118);fn()};
const V=LEVELS.find(l=>l.n=='Village'),lv=(n,s,parts)=>({n,s,parts,fill:V.fill,tips:[]}),pt=(n,th,go,tr,fl)=>({n,th,go,tr,fl});
const dv=['tree','tree','bush','fence','house','lamp'],df=['tree','tree','mush','bush'],dm=['pine','pine','rock','ruin'],dcv=['cry','cry','rock'],dh=['crate','crate','light','lamp','crane'],ds=['tree','ruin','fence'],dk_=['gear','gear','lamp'],du=['spine','spine','ruin'];
const L=[
 lv('Village','where numbers sleep',[pt('First Steps','v_am',first),pt('Windmill Road','village',withGift(old.Village,'luck','New: Fortune. A small friend rolls a power for you')),pt('The Road Out','v_road',withGift(road(2,'walk gap hills fight ck steps walk wheel spikes boss duel isles down heart fight stone walk'),'cut','New: Cut. Time stops. Draw lines through enemies'))]),
 lv('Binary Forest','every jump flips 0 and 1',[pt('Edge of the Woods','f_edge',road(2.5,'walk bits hills gap ck spikes bits fight spring walk ck shaft bits down duel isles')),pt('Zero and One','forest',old['Binary Forest']),pt('Deep Woods','f_deep',road(3.5,'bits walk spikefield fight ck bits crumb shaft saws boss bits springspike duel down heart bits fight'))]),
 lv('Mountain','last in, first out',[pt('Foothills','m_low',road(3.5,'up walk isles steps ck shaft duel spikes mover ck down fight gap steps walk')),pt('The Long Climb','mountain',old.Mountain),pt('Storm Pass','m_storm',road(4.5,'wind steps crumb fight ck shaft spikes wheel duel boss saws wind isles down heart fight crumbsaw'))]),
 lv('Recursion Cave','to understand it, enter it',[pt('The Mouth','cave',road(4.5,'walk isles spikes portal ck crumb fight saws steps ck portal duel mover spikefield walk',{hh:250})),pt('Doors in Doors','cave',old['Recursion Cave']),pt('The Bottom','c_deep',road(5.5,'crumbsaw duel portal spikes ck saws fight mover sawjump boss portal bits spikefield heart fight isles',{hh:250}))]),
 lv('Network Harbor','packets go by sea',[pt('The Docks','harbor',road(5.5,'walk boats steps fight ck mover spikes duel boats ck crumb saws ride walk')),pt('Between the Ships','harbor',old['Network Harbor']),pt('Open Sea','h_night',road(6.5,'boats isles ride fight ck boats sawjump mover boss ride heart crumb boats duel wheel'))]),
 lv('Vector Sky','direction and length',[pt('Cloud Stairs','sky',road(6.5,'cloud walk vec isles ck wind duel cloud vec2 ck wheel fight cloud mover')),pt('Along the Arrows','sky',old['Vector Sky']),pt('Above Everything','s_high',road(7.5,'vec2 cloud sawjump fight ck wind vec wheel cloud boss vec2 crumb heart duel vec2 isles'))]),
 lv('Deadlock Works','two machines wait for each other',[pt('Gate of Gears','clock',road(7.5,'press walk laser saws ck wheel fight gauntlet mover ck press crumbsaw duel laser')),pt('The Assembly Line','clock',old['Deadlock Works']),pt('The Heart','k_heart',road(8.5,'laser press sawjump fight ck gauntlet wheel spikefield bits boss press saws ride heart duel gauntlet'))]),
 lv('Summit','under the full moon',[pt('Snow Line','u_low',road(8.5,'ice steps shaft fight ck isles spikes wind duel ck ice mover crumbsaw walk')),pt('The Ridge','summit',old.Summit),pt('Under the Moon','summit',road(9.5,'shaft ice sawjump fight ck crumbsaw wheel wind spikes boss ice vec2 springspike heart fight isles'))]),
 lv('Home','the door has your shape',[pt('The Way Back','v_night',road(9.5,'duel spikes bits laser ck isles fight saws wheel boss vec2 crumbsaw press duel'),'board'),pt('Empty Street','v_night',road(10,'stone gauntlet mover fight ck bits sawjump portal ck cloud spikefield laser heart fight wind'),'board'),pt('The Door','v_night',road(10.5,'gauntlet crumbsaw vec2 fight ck sawjump press bits wheel boss gauntlet isles ride heart fight springspike'),'board')]),
 lv('Blackboard','here the laws are written',[pt('The Margin','board',road(10.5,'low duel ice laser ck wheel fight sawjump low boss crumbsaw vec2 gauntlet bits')),pt('Laws','board',old.Blackboard),pt('The Formula','board',road(11.5,'gauntlet low vec2 fight ck sawjump ice crumbsaw heart ck',{end(){FINAL=1}}))])];
const F_=[['hog','crow','slime'],['slime','bat','hog','crow'],['goat','stack','crow','hog'],['slime','bat','stack','bat'],['fish','crow','stack','slime'],['fish','crow','goat','fish'],['comp','goat','bat','stack'],['goat','stack','crow','hog'],['goat','comp','slime','bat','stack'],['comp','goat','fish','slime']],DC=[dv,df,dm,dcv,dh,ds,dk_,du,['tree','house','lamp','fence'],[]];
L.forEach((l,i)=>{l.fl=F_[i];l.dc=DC[i];l.tr=['village','forest','mountain','cave','harbor','sky','clock','summit','board','board'][i];l.y=560;const o=LEVELS.find(q=>q.n==l.n);l.parts[1].y=o?o.y:560;l.parts[1].tips=o?o.tips:null;l.parts[1].fill=o?o.fill:null});
L[9].boss='god';
const E_=LEVELS.find(l=>l.inf),N_={n:'Null'};
const HALL={n:'Boss Hall',s:'old friends',th:'board',tr:'board',boss:'loop',y:560,fill:['none'],tips:[],go(){D('column',40);D('column',150);f(300);FINAL=1}};
LEVELS.length=0;LEVELS.push(...L,E_,N_,HALL)}
const IE=30,IN=31,IH=32;let part=0;
const PT=()=>{const L=LEVELS[lvl];return L.parts?L.parts[part]:L};
/* one entry point for building any place */
function plan(n){const L=LEVELS[n],p=L.parts?L.parts[part]:L;FINAL=0;ENL=L.fl||['hog','crow','slime','goat'];DEC=L.dc&&L.dc.length?L.dc:p.th=='board'?['eq0']:['tree'];TH=THEMES[p.th];gyy=p.y||L.y||560;gx=0;hh=0;LV.marks.a0=LV.marks.a1=0;LV.gate=null;LV.meet=null;p.go();
 if(L.parts&&!(n==0&&part==0))harden(L.o??L.d);
 if(FINAL||!L.parts){if(!LV.marks.a0||FINAL)arenaReal()}else LEND();return p}
/* extra danger on flat ground, more of it later in the journey */
function harden(n){const sp=Math.max(300,(part==1?400:640)-n*24);for(let x=460;x<gh.length-120;x+=sp*(.8+sr(.4))|0){const y=gh[x];if(!(y<PIT))continue;let ok=1;for(let q=-58;q<=58;q+=4)if(!(Math.abs(gh[x+q]-y)<3)){ok=0;break}if(LV.marks.a0&&x>LV.marks.a0-90&&x<LV.marks.a1+90)continue;if(!ok||LV.haz.some(h=>Math.abs(h.x+(h.w||0)/2-x)<110+(h.ax||0))||LV.amb.some(a=>x>a.x0-60&&x<a.x1+60)||LV.items.some(i=>Math.abs(i.x-x)<80)||LV.meet&&Math.abs(LV.meet.x-x)<220||LV.checks.some(c=>Math.abs(c.x-x)<70)||LV.ports.some(p=>Math.abs(p.a.x-x)<80||Math.abs(p.b.x-x)<80)||LV.springs.some(s=>Math.abs(s.x-x)<70)||LV.sol.some(s=>x>s.x-80&&x<s.x+s.w+80&&Math.abs(s.y-y)<240)||LV.pads.some(p=>Math.abs(p.x-x)<140))continue;
 const k=sr();if(k<.42||n<1){const w=Math.min(46,20+n*3);LV.haz.push({k:'spk',x:x-w/2,w,y})}else if(k<.74)LV.haz.push({k:'saw',x,y:y-10,x0:x,y0:y-10,ax:34,ay:0,sp:1.3+n*.09,r:11});else if(n>4&&k<.88)LV.haz.push({k:'laser',x,y,h:130,per:2.5,ph:sr(2)});else LV.haz.push({k:'saw',x,y:y-30,x0:x,y0:y-30,ax:0,ay:24,sp:1.8+n*.08,r:11})}}
const arenaReal=()=>{ck(-40);f(70);LV.marks.a0=Math.round(gx);f(380);LV.marks.a1=LV.marks.a0+380;f(180)};
const NEW_PRIMES=[107,109,113];
