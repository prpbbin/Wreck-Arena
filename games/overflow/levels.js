/* Six levels. Each one: a place, a mechanic, a boss. */
const DAWN=['#7FA3B8','#93B1BE','#AABFC1','#C3CDC0','#DCD7BC','#EEDDB5','#F7DCA8','#FAD49A','#FACB8E','#FACB8E'];
const THEMES={
village:{sky:['#9DB6BC','#A6BBBD','#B2C2BD','#C2CABB','#D0CEB5','#DCCFAD','#E4CDA5','#E9C79C','#EDC090','#EDC090'],sun:['#F6E2B8',170,104,11],cl:['#DDD9C6','#C9CFC4'],far:['#8FA0A6','#D6D8D2','#82949B'],near:['#7D8F7E','#71836F','#647860','#6C8068'],g:'#6F8049',l:'#879556',d:'#5E4636',k:'#4B382C',t:'#745844',tuft:['#879556','#5B6C3F'],flow:.02,night:0,puff:'#C9B79A',step:0,fx:'leaf'},
mountain:{sky:['#5E7086','#6D7E92','#7F8E9D','#959EA5','#ABACAA','#C0B7A9','#D0BDA2','#D8BC9A','#D8BC9A','#D8BC9A'],cl:['#A9A8A8','#8E99A2'],far:['#7C8C98','#BFC3C4','#707F8B'],near:['#647568','#586A5C','#4C5F50','#54675A'],g:'#718360',l:'#8E9C72',d:'#6A6459',k:'#565148',t:'#7A7467',strata:1,tuft:['#8E9C72','#5B6C3F'],night:.35,puff:'#A8A08B',step:1,fx:'leaf',tint:['#3B4560',.1]},
cave:{cave:1,sky:['#0E1518','#0F171A','#10191C','#111B1F','#121D21','#131F23','#132024','#142226','#142226','#142226'],far:['#18282C',null,'#15242',],near:['#1D3136','#1A2C31',null,null],g:'#3F5E5C',l:'#6FA39B',d:'#435359',k:'#354349',t:'#56686E',strata:1,tuft:['#5C8F88','#3F5E5C'],night:1,puff:'#6E8488',step:1,fx:'dust',dark:.22},
sky:{sky:['#5C93B4','#6FA2BD','#83B1C6','#98BFCE','#ADCBD3','#C2D7D8','#D5E0DB','#E4E6DC','#EFE9D9','#EFE9D9'],sun:['#FFF6DC',300,46,14],cl:['#F7F3E6','#DCE6E6'],far:['#B7CDD6','#EDF0EA','#AAC3CE'],near:['#D3E0E2','#C6D6DA',null,null],isle:1,g:'#7B9A5A',l:'#A5BD72',d:'#8C7A66',k:'#75644F',t:'#A5927A',tuft:['#A5BD72','#6B8A4C'],flow:.05,night:0,puff:'#F2F0E6',step:0,fx:'cloud'},
summit:{sky:['#1C2438','#212B42','#28344D','#313F59','#3C4B65','#485970','#56687B','#657785','#65777F','#65777F'],stars:1,cl:['#3F4E68','#36445E'],far:['#4C5A72','#8C98AA','#445168'],near:['#3C4B60','#354356','#2C3A4B','#324153'],g:'#D9DFDE',l:'#F0F2EE',d:'#5C6470',k:'#434B57',t:'#737D89',strata:1,snow:1,night:1,puff:'#F0F2EE',step:2,fx:'snow',tint:['#1E2A48',.24]},
board:{board:1,sky:Array(10).fill('#16211F'),far:null,near:null,g:'#2A3B37',l:'#E8E2D2',d:'#1D2B28',k:'#1D2B28',t:'#243430',chalk:1,night:1,puff:'#E8E2D2',step:1,fx:'chalk',open:1}};

/* pencil helpers for the new pieces */
const zone=(k,dx,w,h,dy=0)=>LV.zones.push({k,x:gx+dx,w,y1:gyy+dy,y0:gyy+dy-h}),vec=(dx,dy,a,v=330)=>LV.vecs.push({x:gx+dx,y:gyy+dy,a:a*Math.PI/180,v}),wheel=(dx,dy,rad,n=4,sp=.8)=>{LV.hubs.push({x:gx+dx,y:gyy+dy,rad,n,sp});for(let i=0;i<n;i++)LV.sol.push({k:'mover',x:gx+dx-19,y:gyy+dy,w:38,h:8,rad,sp,ph:i/n*6.283,ax:0,ay:0})};
let pq=null;const portA=(dx,dy=-16)=>pq={x:gx+dx,y:gyy+dy},portB=(dx,dy=-16)=>LV.ports.push({a:pq,b:{x:gx+dx,y:gyy+dy}});
const arena=(a,b)=>{if(a)D(a,14);f(90)};

const LEVELS=[
{n:'Village',s:'where numbers sleep',th:'village',tr:'village',boss:'loop',y:560,go(){
 D('tree',34);D('house',76,48,38);D('lamp',146);D('fence',160,58);f(240);
 line(10,6);s(90,-24);D('tree',10,1.1);s(110,42);e('hog',10);D('fence',0,60);f(100);D('bush',-30);arc(-6,48,5,26);g(38);
 D('house',20,44,36);f(150);e('crow',-60);D('tree',-20,1.1);line(10,10,16);s(190,70);r(70,-36);arc(0,96,7,34,-20);g(88);
 D('tree',24);D('lamp',60);D('house',80,50,40);f(190);e('hog',-70);e('crow',-110,{up:60});so('slab',-26,-7,24,7,{src:1,dx:24,dy:0});g(120);
 D('scarehay',90);D('fence',20,70);f(190);ck(-160);e('scare',-60);col(-60,5,18,-40);
 D('tree',30,.9);s(130,-34);D('bush',10);f(80);e('crow',-40,{up:50});e('hog',-20);D('tree',-50);
 /* the windmill */
 D('mill',60);f(130);wheel(92,-34,54,4,.75);arc(20,144,8,60,-40);g(184);D('house',40,46,38);f(170);ck(-150);e('hog',-60);e('crow',-30,{up:60});
 D('tree',40,1.2);s(260,-110);e('scare',-20);D('fence',10,80);f(120);it('heart',-40,-16);pad(-20);line(0,22,16);e('hog',160);D('tree',90);D('tree',250,1.1);s(430,170);r(80,-44);arc(0,160,9,44,-22);g(165);
 D('mill',90);f(200);e('crow',-90,{up:60});e('crow',-60,{up:40});spg(-14);cl(-96);D('house',40,44,36);f(150);wheel(100,-20,60,4,-.9);col(100,3,18,-20);g(200);D('tree',30);f(120);D('lamp',-20);D('tree',50,1.1);
 arena('tree','tree')}},
{n:'Mountain',s:'last in, first out',th:'mountain',tr:'mountain',boss:'stack',y:850,go(){
 D('pine',30);D('pine',90,1.2);D('rock',150);f(210);line(20,9,18);s(250,-96);e('goat',-70);D('pine',20);f(110);D('rock',-30);
 cl(-56);D('pine',50,1.3);f(140);e('stack',-50);line(10,8,16);s(170,74);f(50);cl(-64);D('pine',30);f(90);it('heart',-60,-16);
 so('mover',10,-8,40,8,{ax:58,ay:0,sp:1.1,ph:0});arc(20,110,6,14,-26);g(160);D('pine',20,1.1);D('ruin',70);f(130);ck(-105);e('crow',-30,{up:60});
 f(110);so('rock',-74,-206,28,158);col(-24,7,20,-34);cl(-158);D('pine',50);D('ruin',110);f(190);e('goat',-60);it('shard',-120,-22);
 pad(6);line(20,34,16);e('hog',250);e('hog',420);D('pine',60);D('pine',150,1.2);D('pine',260);D('pine',370,1.3);D('pine',470);s(600,240);pad(-20);r(110,-64);arc(6,190,10,48,-26);g(200);
 D('ruin',30);D('pine',90,1.2);f(210);ck(-180);e('stack',-90);e('crow',-40,{up:70});
 spg(-14);cl(-104);D('pine',30);f(100);e('hog',-50);spg(-14,345);col(-10,4,20,-60);cl(-112);D('pine',40,1.2);f(110);g(66);D('rock',12);f(54);g(66);f(54);e('crow',-30,{up:44});g(66);arc(-60,54,4,20);
 D('ruin',30);f(220);e('scare',-110);col(-110,6,18,-40);it('heart',-104,-150);line(20,9,20);s(210,-84);e('goat',-60);D('pine',-60);f(70);
 for(let i=0;i<6;i++)so('crumb',14+i*40,-7+(i%2)*-8,28,8);arc(10,230,9,22,-30);g(250);D('ruin',20);f(140);arena('ruin','pine')}},
{n:'Recursion Cave',s:'to understand it, enter it',th:'cave',tr:'cave',boss:'rec',y:630,go(){
 hh=0;D('pine',40);f(120);hh=150;D('cry',70);f(180);e('slime',-40,{n:2});line(10,8,16);s(200,70);D('cry',-60,1.2);f(60);e('bat',-20);e('bat',10);
 hh=120;g(60);D('cry',30);f(120);e('slime',-50,{n:3});cl(44);f(90);D('cry',-40,1.3);s(160,80);line(-150,8,18);f(80);ck(-50);
 /* door one: a wall nobody can climb */
 hh=110;e('bat',20);f(170);D('cry',-120,1.1);portA(-16);cl(-300);hh=130;portB(28);D('cry',80,1.4);f(180);e('slime',-60,{n:2});col(-110,4,16,-30);
 for(let i=0;i<4;i++)so('crumb',12+i*44,-6-i*4,30,8);g(190);cl(-20);f(120);e('bat',-60);e('bat',-30);e('bat',-10);hh=170;
 D('cry',30);pad(10);line(20,20,18);e('slime',190,{n:2});s(420,210);r(80,-40);arc(6,130,7,36,-24);g(150);D('cry',40,1.5);f(150);ck(-130);it('shard',-60,-24);
 hh=190;f(70);so('rock',-66,-190,24,146);col(-22,6,20,-34);cl(-146);hh=130;D('cry',40);f(150);e('stack',-50);
 so('mover',16,30,40,8,{ax:0,ay:46,sp:1.1,ph:0});so('mover',96,10,40,8,{ax:0,ay:46,sp:1.1,ph:2.6});arc(20,120,6,10,-20);g(160);cl(-10);f(110);it('heart',-40,-16);
 /* the door that calls itself */
 hh=110;s(180,90);e('slime',-40,{n:3});f(120);D('cry',-60,1.2);portA(-16);cl(-220);hh=120;portB(26);f(110);e('bat',-20);spg(-14);cl(-88);hh=150;f(90);portA(-16);cl(-190);portB(26);D('cry',70,1.5);f(140);e('slime',-40,{n:3});hh=170;
 pad(4);line(16,16,18);s(330,170);D('cry',-120,1.3);f(80);e('scare',-20);col(-20,5,18,-30);g(64);f(70);g(64);hh=210;f(120);D('cry',-40,1.6);arena('cry','cry')}},
{n:'Vector Sky',s:'direction and length',th:'sky',tr:'sky',boss:'sine',y:640,go(){
 D('tree',50);D('fence',110,60);f(210);e('fish',-50,{up:34});arc(-4,64,5,26);g(56);f(90);e('crow',-30,{up:50});
 vec(46,-34,-28,360);arc(50,130,7,46,-40);g(190);D('tree',40,1.1);f(120);e('hog',-40);line(-100,6);
 zone('wind',18,70,250,40);col(52,7,22,-20);cl(-120);g(110);D('ruin',30);f(120);ck(-100);e('fish',-30,{up:40});
 vec(40,-40,-50,370);vec(150,-110,-10,350);arc(40,240,10,60,-60);cl(-60);g(290);D('tree',40);f(130);e('stack',-40);
 so('cloud',18,-8,46,9);so('cloud',86,-26,46,9);so('cloud',154,-44,46,9);arc(20,180,8,16,-40);cl(-44);g(220);D('column',30);f(110);it('heart',-50,-16);e('crow',-20,{up:60});
 pad(-20);line(0,20,16);s(320,130);D('tree',-160);r(90,-52);arc(4,190,9,54,-26);g(200);D('tree',30,1.2);f(140);ck(-120);e('goat',-40);
 wheel(100,-30,62,4,.9);arc(30,140,8,70,-40);g(200);D('ruin',30);f(120);e('fish',-80,{up:30});e('fish',-40,{up:60});
 zone('wind',10,64,300,40);vec(44,-180,-20,360);col(42,6,24,-20);cl(-90);g(260);D('column',40);f(120);it('shard',-60,-24);
 for(let i=0;i<4;i++)so('cloud',14+i*62,-6-(i%2)*22,40,9);arc(14,230,10,26,-36);g(264);D('tree',40);f(110);e('scare',-40);
 vec(44,-36,-34,390);vec(180,-86,-56,380);arc(44,270,11,90,-50);cl(-90);g(320);D('tree',40,1.2);f(120);arena('column','column')}},
{n:'Summit',s:'under the full moon',th:'summit',tr:'summit',boss:'moon',y:560,go(){
 D('spine',40);D('ruin',100);D('spine',170,1.2);f(220);line(10,30,16);pad(-20);s(130,58);D('spine',-40);s(130,-66);e('hog',-20);s(130,60);D('spine',-30,1.2);s(130,-78);e('goat',10);D('spine',30);f(90);
 so('mover',14,0,38,8,{ax:0,ay:46,sp:1.2,ph:0});so('mover',84,-30,38,8,{ax:0,ay:46,sp:1.2,ph:3});col(32,4,18,-30);col(102,4,18,-60);cl(-40);g(140);D('spine',40,1.2);f(150);ck(-130);e('stack',-70);e('crow',-20,{up:60});
 f(110);so('rock',-74,-226,28,178);col(-24,8,20,-34);cl(-178);D('spine',30);D('ruin',80);f(180);it('heart',-90,-16);line(-120,6,16);e('goat',-20);
 for(let i=0;i<5;i++)so('crumb',14+i*44,-7+(i%2)*-10,28,8);arc(10,210,8,22,-30);g(236);D('ruin',30);f(120);ck(-100);e('crow',-60,{up:60});e('crow',-20,{up:40});
 zone('ice',0,300,60,300);pad(4);line(20,24,16);e('hog',180);D('spine',120,1.3);D('spine',260);s(420,190);r(110,-66);arc(6,190,10,50,-26);g(200);D('spine',40,1.2);f(140);it('shard',-60,-24);e('goat',-20);
 wheel(96,-40,60,4,1);g(190);f(90);spg(-14,350);cl(-116);D('column',30);f(120);e('stack',-30);D('spine',60);s(210,-46);D('ruin',-20);f(70);arena('column','column')}},
{n:'Blackboard',s:'here the laws are written',th:'board',tr:'board',boss:'god',y:600,go(){
 D('eq',50,-90,'F = m a');f(230);line(-160,8,18);e('comp',-30);g(60);f(110);D('eq',-100,-100,'2 + 2 = 4');e('hog',-30);
 zone('low',0,280,260,40);D('eq',60,-130,'g / 6');arc(10,250,12,96,-20);g(270);f(140);ck(-120);e('fish',-50,{up:40});
 zone('ice',0,330,70,60);D('eq',60,-110,'μ = 0');line(10,18,17);s(160,50);s(160,-50);e('goat',10);f(80);
 D('eq',30,-150,'− g');zone('lift',14,76,260,40);col(52,8,22,-20);cl(-150);g(120);f(110);e('comp',-50);it('heart',-24,-16);
 D('eq',30,-100,'sin²x + cos²x = 1');wheel(110,-20,66,5,1);arc(30,160,9,60,-50);g(220);f(100);wheel(110,-30,66,5,-1.2);g(220);f(130);ck(-110);e('stack',-40);
 vec(44,-36,-40,380);vec(170,-104,-40,380);arc(44,280,12,120,-50);D('eq',70,-190,'v = (x, y)');cl(-110);g(320);f(140);it('shard',-70,-24);e('crow',-30,{up:60});
 pad(4);line(20,24,16);D('eq',120,-120,'dy / dx');e('hog',200);s(440,230);r(90,-54);arc(4,200,9,54,-26);g(210);f(120);e('comp',-60);portA(-14);cl(-260);portB(26);D('eq',40,-90,'f(x) = f(x − 1)');f(150);e('slime',-40,{n:3});
 D('eq',30,-120,'E = m c²');f(120);arena(null,null)}}];
