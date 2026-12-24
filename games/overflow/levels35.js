/* Thirty-five places. First a long way alone, then twelve animals, then the quarrel.
   ? = a short road that was used the least so far, so neighbours never look the same. */
Object.assign(DECO,{
 origt(c,x,G,a=1){const q=[['#8CC0B0','#4C8C8C'],['#F0A888','#D0705C'],['#F4DCA8','#D0A068']][Math.abs(x)%3];for(let k=0;k<3;k++){const h=17*a,w=(15-k*3)*a,y=G-k*12*a;for(let j=0;j<h;j++){const v=w*(1-j/h);R(c,q[0],x-v,y-j,v,1);R(c,q[1],x,y-j,v,1)}}},
 crane2(c,x,G){for(let j=0;j<12;j++){R(c,'#FFFFFF',x-j,G-6-j,j*1.6,1);R(c,'#E0C8B8',x,G-6-j,j*.9,1)}for(let i=0;i<14;i++)R(c,'#FFFFFF',x+i*.8,G-6-i*1.3,3,1);R(c,'#D0705C',x+11,G-25,5,2);R(c,'#C4A4A4',x-9,G-6,18,3)},
 signal(c,x,G,a=1){const h=52*a|0;R(c,'#443E48',x-1,G-h,4,h);for(let j=6;j<h;j+=9)R(c,'#6C5C5C',x-3,G-j,8,1);R(c,'#D05848',x+2,G-h+2,22,6);R(c,'#FFF0D8',x+9,G-h+2,4,6);disc(c,'#22242C',x-5,G-h+6,4);disc(c,x%2?'#8CE0A0':'#FF7058',x-5,G-h+6,2)},
 milk(c,x,G){for(let i=0;i<3;i++){R(c,'#8C949C',x+i*11,G-14,8,14);R(c,'#C4CCD0',x+i*11,G-14,2,14);R(c,'#8C949C',x+i*11+2,G-18,4,4)}},
 bench(c,x,G){R(c,'#6C4C3C',x,G-9,34,3);R(c,'#8C6448',x,G-19,34,3);R(c,'#8C6448',x,G-14,34,2);for(const d of[3,28]){R(c,'#3A3440',x+d,G-20,2,20)}},
 tent2(c,x,G,a=1){const q=[['#E85C5C','#FFF0D8'],['#4CA0B0','#FFF0D8'],['#E8A848','#8C3C5C']][Math.abs(x)%3],h=44*a;for(let j=0;j<h;j++){const v=j<h*.55?(j/(h*.55))**1.3*27*a:23*a;for(let i=-v|0;i<v;i+=2)R(c,q[Math.abs(Math.floor(i/v*4))%2],x+i,G-h+j,2,1)}R(c,'#241A2C',x-5,G-17,11,17);R(c,q[0],x-1,G-h-8,2,8);R(c,q[1],x+1,G-h-8,8,4)},
 bulbs(c,x,G){for(const d of[0,70])R(c,'#4A3A50',x+d,G-52,2,52);for(let i=0;i<70;i+=1)R(c,'#4A3A50',x+i,G-51+Math.sin(i/70*3.14)*13,1,1);for(let i=5;i<70;i+=9){const y=G-49+Math.sin(i/70*3.14)*13;disc(c,LPC[(i/9|0)%4],x+i,y+2,2);R(c,'#FFFFFF',x+i,y+1,1,1)}},
 horse(c,x,G){const q=['#F0D8C0','#C8A0E0','#80C8D0'][Math.abs(x)%3];R(c,'#E8B848',x+9,G-54,2,54);R(c,q,x,G-24,20,9);R(c,q,x+16,G-34,6,13);R(c,q,x+19,G-35,8,5);for(const d of[1,6,14,18])R(c,q,x+d,G-16,2,9);R(c,'#E85C5C',x+6,G-27,8,4);R(c,'#8C5CA0',x-4,G-24,4,9);R(c,'#241A2C',x+22,G-33,1,1)},
 shelfd(c,x,G,a=1){const h=62*a|0;R(c,'#30221E',x,G-h,44,h);R(c,'#B08050',x-2,G-h-3,48,3);for(let y=G-h+3;y<G-6;y+=15){let i=2;while(i<40){const w=2+h2(i+x,y)*4|0,q=9+h2(y,i)*3|0;R(c,['#B84C40','#4C7C84','#C89444','#5C8454','#7C5484','#D8C09C'][h2(i,y+x)*6|0],x+i,y+12-q,w,q);i+=w+(h2(i,y)>.85?3:0)}R(c,'#7C5438',x,y+12,44,2)}},
 bookp(c,x,G){let y=G;for(let k=0;k<4;k++){const w=20+h2(x,k)*12|0,h=5+h2(k,x)*3|0,q=['#B84C40','#4C7C84','#C89444','#5C8454'][k];y-=h;R(c,q,x+h2(k,x+1)*7,y,w,h);R(c,'#FFF0D0',x+h2(k,x+1)*7+2,y+2,w-2,h-3)}},
 globe(c,x,G){R(c,'#7C5438',x-7,G-3,15,3);R(c,'#7C5438',x-1,G-14,3,12);disc(c,'#4C8C9C',x,G-24,11);disc(c,'#8CC08C',x-4,G-27,5);disc(c,'#8CC08C',x+4,G-20,4);for(let a=-1.6;a<1.7;a+=.08)R(c,'#E8B848',x+Math.cos(a)*13,G-24+Math.sin(a)*13,2,2)},
 rope2(c,x,G){for(const d of[0,26,52]){R(c,'#6C5C50',x+d,G-20,4,20);R(c,'#8C7C68',x+d,G-21,4,2)}for(let i=0;i<52;i++)R(c,'#B8A488',x+i+2,G-16+Math.sin(i/26*3.14%3.14)*6,1,2)},
 buoy(c,x,G){for(let j=0;j<18;j++)R(c,(j/5|0)%2?'#F0E8D8':'#D06454',x-9+Math.abs(j-9)*.4,G-18+j,18-Math.abs(j-9)*.8,1);R(c,'#54505A',x-1,G-30,3,12);R(c,'#FFF0B0',x-2,G-34,5,5)},
 anchor(c,x,G){R(c,'#54606C',x-1,G-32,4,30);R(c,'#54606C',x-7,G-26,16,3);for(let a=.2;a<3;a+=.05)R(c,'#54606C',x+1+Math.cos(a)*14,G-15+Math.sin(a)*13,3,3);disc(c,'#54606C',x+1,G-35,4);disc(c,'#8C98A4',x+1,G-35,2)},
 vane(c,x,G){R(c,'#4A443C',x,G-38,2,38);for(let i=0;i<4;i++)R(c,['#D06454','#F0E8D8'][i%2],x+2+i*6,G-38+i,6,8-i*1.5)},
 cairn(c,x,G){for(const[w,y,q]of[[18,0,'#6C6C70'],[14,7,'#84848C'],[10,13,'#74747C'],[6,18,'#94949C']]){R(c,q,x-w/2,G-y-7,w,7);R(c,'#B4B4BC',x-w/2,G-y-7,w,1)}},
 stump(c,x,G){R(c,'#5A4038',x-9,G-12,18,13);R(c,'#785850',x-9,G-12,5,13);R(c,'#C8A078',x-10,G-14,20,3);R(c,'#8C6448',x-5,G-13,10,1)},
 logs(c,x,G){for(const[a,b]of[[0,6],[13,6],[26,6],[6,17],[19,17],[13,28]]){disc(c,'#5A4038',x+a,G-b,6);disc(c,'#C8A078',x+a,G-b,4);disc(c,'#8C6448',x+a,G-b,2)}},
 cart2(c,x,G){R(c,'#7C5438',x,G-19,34,11);R(c,'#B08050',x,G-19,34,2);for(let i=0;i<9;i++)disc(c,['#C8A04C','#E0C070'][i%2],x+4+i*3.4,G-22-(i%3)*2,4);for(const d of[7,27]){disc(c,'#3A2C28',x+d,G-6,6);disc(c,'#8C6448',x+d,G-6,4)}},
 haystk(c,x,G){for(let j=0;j<24;j++){const w=Math.sqrt(1-(1-(j+1)/25)**2)*16;R(c,j%5?'#D8B058':'#B88C3C',x-w,G-24+j,w*2,1)}},
 pumpk(c,x,G){for(const[d,r]of[[0,7],[15,5],[-13,5]]){disc(c,'#B85C28',x+d,G-r,r);disc(c,'#E88838',x+d-1,G-r-1,r-2);R(c,'#5C7C3C',x+d,G-r*2-3,2,4)}},
 birch(c,x,G,a=1){const h=62*a|0;R(c,'#E8E4D8',x-2,G-h,5,h+2);for(let j=4;j<h;j+=7)R(c,'#4A443C',x-2+(j%3),G-j,3,1);for(let i=0;i<26;i++)disc(c,['#A8B848','#D0C858','#7C9440'][i%3],x+sr(16,-16)*a,G-h+sr(18,-20)*a,4)}});
for(const k of['origt','signal','tent2','shelfd','birch'])RND_DEC.push(k);
/* five new places in the lonely part of the way */
T3('orig',{g:'#D0705C',l:'#FFF4DC',d:'#C4A4A4',k:'#A48898',t:'#E0C8B8',strata:1,tuft:['#8CC0B0','#F4DCA8'],puff:'#FFFFFF',step:0});T3('rail',{g:'#8C7C48',l:'#DCC078',d:'#5C4C44',k:'#4A3C3A',t:'#74604F',strata:1,tuft:['#DCC078','#847C50'],flow:.02,puff:'#D4B898',step:1,fx:'leaf'});
T3('fair',{g:'#5C3C6C',l:'#E0A0C8',d:'#3C2850',k:'#2C1E40',t:'#4C3464',tuft:['#8C5CA0','#4C3464'],night:1,puff:'#E0A0C8',fx:'fly'});T3('lib',{g:'#7C5438',l:'#E4BC7C',d:'#4C3428',k:'#3A2820',t:'#5C4030',strata:1,night:.7,puff:'#E4BC7C',fx:'dust2'});T3('light',{g:'#54605C',l:'#A8B8AC',d:'#3C484E',k:'#2C363E',t:'#54605F',strata:1,step:1,night:.9,rain:1,tuft:['#6C8074','#3C4C48'],puff:'#C0D0CC',water:['#5C7C80','#142A36']});
Object.assign(N20,{
orig:LV30('Paper Valley','everything here was once flat',['origt','origt','crane2','vane'],['crow','hog','bat','fish'],[
 ['First Fold','orig','orig','? folds ? ? ck plane ? fight ? folds ck ? ? heart foldup ? ?'],
 ['The Crease','orig','orig','folds ? foldup ck ? planes ? fight2 ck ? folds ? ? heart ck plane ? ?'],
 ['Thousand Cranes','orig','orig','plane ? fight ck foldup ? folds ? ck ? planes ? boss folds ? heart ? fight3']],{mid:{2:['craneb',1]}}),
rail:LV30('Semaphore Line','one goes, one waits',['signal','signal','milk','bench','cart2'],['hog','goat','crow','bomb'],[
 ['Morning Train','rail','rail','? ? train ? ck ? fight ? ? train2 ck ? ? heart ? ? ?'],
 ['Between the Wagons','rail','rail','train ? ? ck ? train2 ? fight3 ck ? ? train ? heart ck ? ? ?'],
 ['The Last Station','rail','rail','? train2 ? fight ck ? ? train ? ck ? boss ? train2 heart ? ? fight2']],{mid:{2:['engine',1]}}),
fair:LV30('Night Fair','nobody wins every time',['tent2','tent2','bulbs','horse','stall'],['bomb','bat','slime','hog'],[
 ['Lights On','fair','fair','? swings ? ? ck ? fight ? coaster ? ck ? swingup ? heart ? ?'],
 ['The Big Loop','fair','fair','coaster ? swings ck ? ? fight2 coaster2 ck ? swingup ? ? heart ck coaster ? ?'],
 ['After Midnight','fair','fair','swings ? fight ck coaster2 ? ? swingup ck ? ? boss coaster ? heart ? swings fight3']],{mid:{2:['wheelb',1]}}),
lib:LV30('Endless Library','half, half, and half again',['shelfd','shelfd','bookp','globe'],['ghost','bat','comp','stack'],[
 ['Reading Room','lib','lib','? shelves ? ? ck shelfup ? fight ? ? shelves ck ? ? heart ? ?'],
 ['Letter Q','lib','lib','shelves ? shelfup ck ? ? fight3 shelves ? ck ? shelfup ? heart ck ? shelves ?'],
 ['The Page That Is Missing','lib','lib','shelfup ? fight2 ck shelves ? ? ? ck shelfup ? boss ? shelves heart ? ? fight']],{mid:{2:['worm',1]}}),
light:LV30('Lamp Rocks','true, false, true',['rope2','buoy','anchor','cairn'],['fish','ghost','crow','drone'],[
 ['The Storm Begins','light','light','? lamps ? ? ck ? fight ? lamps2 ? ck ? ? heart lamps ? ?'],
 ['Only in the Light','light','light','lamps ? lamps2 ck ? ? fight2 ? lamps ck ? ? lamps2 heart ck ? ? ?'],
 ['The Keeper','light','light','lamps2 ? fight ck ? lamps ? ? ck ? lamps2 boss ? ? heart lamps ? fight3']],{mid:{2:['keeper',1]}})});
/* the ten old lands: new roads */
const OLDR={
0:[['First Steps','village','? ? isles ck camel fight ? ledges heart ? ? tworoads ?'],0,['The Road Out','village','? wheel ? fight ck ? slide ? ? boss ? stone heart ? fight2']],
1:[['Edge of the Woods','forest','bits ? ? ck bitstairs ? fight ? bitlong ck ? ? heart ?'],0,['Deep Woods','forest','bitlong ? ? fight ck ? bitstairs ? ? ck boss ? bits heart ? fight3']],
2:[['Foothills','mountain','? cliff ? ? ck shaft ? fight ? stone ck ? ? heart ? ?'],0,['Storm Pass','mountain','wind ? cliff ck fight ? ? shaft ? ck boss ? stone ? heart ? fight2']],
3:[['The Mouth','cave','? portal ? ? ck ? fight ? rooms ck ? ? heart ? ?'],0,['The Bottom','cave','portal ? fight ck ? rooms ? ? ck boss ? portal ? heart ? fight3']],
4:[['The Docks','harbor','boats ? ? fight ck fishrun ? ? ride ck ? ? heart boats ?'],0,['Open Sea','harbor','ride ? boats ck fight ? fishrun ? ck ? boss boats ? heart ? ? fight2']],
5:[['Cloud Stairs','sky','cloud ? vec ? ck cloudup ? fight wind ck ? arrows ? heart ?'],0,['Above Everything','sky','vec2 ? cloud fight ck wind ? arrows ? ck boss cloudup ? heart vec2 ? fight3']],
6:[['Gate of Gears','clock','press ? ? laser ck gearsaw ? fight ? crossing ck ? ? heart press ?'],0,['The Heart','clock','lasers2 ? gearsaw fight ck ? gauntlet ? ? ck boss press ? crossing heart ? fight2']],
7:[['Snow Line','summit','ice ? ? cliff ck ? fight ? ice ck ? ? heart ? ?'],0,['Under the Moon','summit','ice ? shaft fight ck ? ? ice ? ck ? boss ? vec2 heart ? fight3']],
8:[['The Way Back','board','? bitlong ? cliff ck train ? fight ? press ck boss ? vec2 heart ? ?'],['Empty Street','board','stone ? folds fight2 ck ? portal ? lamps ck ? swings ? heart fight ?'],['The Door','board','gauntlet ? shelves fight ck ? coaster2 ? ? ck boss ? ride heart fight3 ? ?']],
9:[['The Margin','board','low ? ice ck wheels2 ? fight ? low ck boss ? ? heart arrows ?'],0,['The Formula','board','low ? vec2 fight ck ? ice ? ? heart ck']]};
/* the views: base | air | middle | big thing near, big thing far */
const VIEWS={
0:['v_am||rolls|hives,windpump','village|||aqueduct,castle','v_road|gold|terr|windpump,balloon'],
1:['f_edge|mint||arch,giant','forest|||brokentower,pagoda','f_deep|violet|fogtops|shroom,hand'],
orig:['orig|||pagoda,balloon','orig|rose|terr|cubes,torii','orig|violet||floats,lanterns'],
2:['m_low|clear|islands|hangbridge,castle','mountain|||dam,needles','m_storm|storm|karst|cabins,pylons'],
3:['cave|||spire,needles','cave|mint|ruinsw|faces,arch','c_deep|ember||ribs,tentacles'],
rail:['rail|||pylons,windpump','rail|rain|rolls|hangbridge,cityfar','rail|violet|steps|clockt,dishes'],
4:['harbor|||harborc,sails','harbor|fog|islands|wreck,cascade','h_night|teal||sails,obelisks'],
5:['sky|||floats,balloon','sky|rose|karst|stairs,zeppelin','s_high||fogtops|armil,cubes'],
fair:['fair|||coaster,balloon','fair|teal|steps|clockt,zeppelin','fair|ember||lanterns,coaster'],
6:['clock|||gearhill,clockt','clock|rain|ruinsw|dam,chain','k_heart|||tentacles,gearhill'],
lib:['lib|||books,observ','lib|teal||abacus,chess','lib|ember||babel,books'],
7:['u_low|||observ,cabins','summit|||needles,castle','summit|violet|bergs|armil,henge'],
light:['light|||wreck,ribs','light|fog|islands|harborc,sails','light|violet||spire,wreck'],
desert:['dune|||ziggurat,obelisks','dune|storm|walls|ribs,faces','dune|teal||amphora,ziggurat'],
garden:['garden|||torii,pagoda','garden|lemon|terr|glassdome,windpump','garden|violet|fogtops|giant,balloon'],
canyon:['mesa|||hangbridge,arch','mesa|clear|karst|dominoes,abacus','mesa|ember|walls|henge,faces'],
reef:['reef|||tentacles,wreck','reef|lemon|ruinsw|amphora,colos','reef|violet||chain,ribs'],
marsh:['marsh|||shroom,brokentower','marsh|rain|islands|hives,giant','marsh|teal|fogtops|lanterns,hand'],
city:['town|gold||terracity,clockt','town|violet|steps|zeppelin,cityfar','town|teal||antennas,glassdome'],
bazaar:['town|clear|ruinsw|amphora,ziggurat','town|rose|terr|colos,balloon','town|ember||babel,obelisks'],
glacier:['ice|||spire,dishes','ice|teal|bergs|observ,needles','ice|rose|karst|hangbridge,zeppelin'],
ruins:['ruin|||faces,cascade','ruin|gold|ruinsw|ziggurat,colos','ruin|moonl|fogtops|catstone,stairs'],
tree:['tree1|||giant,shroom','tree1|lemon|rolls|hives,floats','f_deep|teal||stairs,lanterns'],
volcano:['volc|||volcano,brokentower','volc|storm|walls|chain,dam','volc|violet||spire,volcano'],
plains:['plain|||windpump,aqueduct','plain|rain|pines|dominoes,arch','plain|rose|islands|balloon,catstone'],
coast:['fract|||cascade,sails','fract|teal|karst|arch,armil','fract|ember|islands|cubes,floats'],
heap:['mesa|fog|ruinsw|gearhill,wreck','dune|rain|steps|rocket,cabins','mesa|teal|bergs|books,zeppelin'],
lake:['lake|||catstone,torii','lake|mint|pines|glassdome,observ','lake|violet|islands|armil,spire'],
grove:['grove|||tentacles,antennas','grove|teal|fogtops|hand,cubes','grove|ember|karst|shroom,armil'],
orbit:['orbit|||rocket,dishes','orbit|||glassdome,rocket','orbit|||antennas,henge'],
turing:['tape|||abacus,gearhill','tape|gold|steps|dominoes,harborc','tape|moonl|walls|pylons,abacus'],
hotel:['hotel|||stairs,terracity','hotel|teal||chess,clockt','hotel|violet||cityfar,terracity'],
8:['v_night||pines|catstone,cityfar','v_night|storm|ruinsw|castle,hand','v_night|violet|rolls|hives,stairs'],
stones:['stones|||henge,colos','stones|storm|walls|hand,obelisks','stones|ember|bergs|dam,catstone'],
9:['board|||chess,cubes','board|||babel,abacus','board|||armil,hives']};
const DCX=['birch','stump','logs','cart2','haystk','pumpk','cairn','vane','rock','bush','mush','fence','flower','boulder','deadt','reed','obel','bones','totem','rope2','bench','spine','plant'];
const ORD=[0,1,'orig',2,3,'rail',4,5,'fair',6,'lib',7,'light','desert','garden','canyon','reef','marsh','city','bazaar','glacier','ruins','tree','volcano','plains','coast','heap','lake','grove','orbit','turing','hotel',8,'stones',9],NL=ORD.length,OLDTO=ORD.map((v,i)=>[v,i]).filter(q=>typeof q[0]=='number').sort((a,b)=>a[0]-b[0]).map(q=>q[1]),
 ORD30=[0,1,'desert',2,'garden',3,'canyon',4,'reef','marsh',5,'city','bazaar',6,'glacier','ruins','tree',7,'volcano','plains','coast','heap','lake','grove','orbit','turing','hotel',8,'stones',9],TO35=ORD30.map(v=>ORD.indexOf(v)),SOLO=13;
/* who waits where: at most two new friends in one land */
const MEETAT={desert:['fox','hare'],garden:['deer','tort'],canyon:['rac','wolf'],reef:['oct','mag'],marsh:['frog'],city:['spi','owl'],ruins:['snake']};
Object.assign(PC,{gift_psi(){f(40);gift('p_psi',40);f(90)},gift_grad(){f(40);gift('p_grad',40);f(90)}});
const M2={volcano:'engine',plains:'twins',coast:'sine',heap:'worm',lake:'moon',grove:'rec',orbit:'wheelb',hotel:'stack',stones:'keeper'};
const GEN=new Set([...POOL,'walk','duel','gap','down','up','bits','cloud','spring','boats','expo','low','wind']);
{const keep={canyon:['cliff'],coast:['cantor'],glacier:['ice','cliff'],hotel:['rooms','press'],turing:['press','belt'],orbit:['laser','vec2']},out=[];
 const clean=(list,id)=>{const n={};let fi=0;return list.split(' ').filter(w=>w!='meet').map(w=>{if(w=='fight')return['fight','fight2','fight3'][fi++%3];if(GEN.has(w)&&!(keep[id]||[]).includes(w))return'?';if(!/^(ck|heart|boss|gift_|\?)/.test(w)){n[w]=(n[w]||0)+1;if(n[w]>3)return'?'}return w}).join(' ')};
 const SH=['up','flat','wave','down','step','any'];
 ORD.forEach((v,i)=>{let L;const d=.7+i*.325,old=typeof v=='number';if(old){L=OLD[v];L.o=v;L.mid={};for(const k in MID){const[a,b]=k.split(',').map(Number);if(a==v)L.mid[b]=MID[k]}
   L.parts=L.parts.map((q,p)=>{const r=OLDR[v][p];if(!r)return{...q};return{n:r[0],th:q.th,tr:r[1],go:road35(d+p*.35,words(r[2],d,i*3+p+1),SH[(i*2+p)%6],{hh:v==3?250:0,end:v==9&&p==2?()=>{FINAL=1}:0})}})}
  else{L=N20[v];L.id=v;const nw=i<SOLO;L.parts=L.parts.map(([n,th,tr,list],p)=>({n,th,tr,go:road35(d+p*.35,words((nw?list:clean(list,v))+(p==0&&M2[v]?' ck boss ? ?':''),d,i*3+p+1),SH[(i*2+p)%6])}))}
  L.d=d;L.parts.forEach((q,p)=>{const id='w'+i+'_'+p;mkView(id,VIEWS[v][p],i*3+p+1);q.th=id;let s=(i*3+p)*97+5;const rn=()=>(s=s*16807%2147483647)/2147483647;q.dc=v==9||!L.dc?null:[...L.dc,...L.dc.filter((_,k)=>k%2==p%2),DCX[rn()*DCX.length|0],DCX[rn()*DCX.length|0]]});
  L.ally=L.meet=null;out.push(L)});
 for(const k in MEETAT){const L=N20[k];L.ally=MEETAT[k][0];MEETAT[k].forEach((a,p)=>{const q=L.parts[p],fn=q.go;q.meet=a;q.go=()=>{f(130);LV.meet={x:gx+40};f(190);fn()}})}
 N20.garden.mid[2]=['r_deer',.62];N20.glacier.ally='wolf';OLD[8].mid={0:['craneb',1.5],2:['r_tort',1.9]};OLD[9].mid={0:['keeper',1.4]};
 for(const k in M2){const m=N20[k].mid[0];N20[k].mid[0]=[M2[k],m?m[1]*.92:1.5]}
 for(const k in N20)N20[k].fl=N20[k].fl.map(q=>q=='snakeling'?'cact':q);
 LEVELS.length=0;LEVELS.push(...out,E30,N30,H30)}
/* the endless road knows everything */
for(const k of['sieve','fibo','sortc','queue','dice','life','quant','sink','wavep','mod3','graph','belt','rooms','mixa','mixb','folds','planes','train2','swings','coaster2','shelves','lamps',...POOL])CH_.push(d=>PC[k](d));
const INF_TH=['village','forest','mountain','harbor','sky','clock','summit','board','dune','garden','mesa_d','reef','marsh','town_n','ice','ruin','volc','plain','fract','lake_n','grove','orbit','tape','hotel','stones'],INF_TR=['village','forest','mountain','harbor','sky','clock','summit','board','dune','garden','mesa','reef','marsh','town','ice','ruin','volc','plain','fract','lake','grove','orbit','tape','hotel','stones'];
infRoll=function(){const bs=['loop','twins','stack','rec','kraken','sine','dead','moon','craneb','engine','wheelb','worm','keeper',...AK.map(k=>'r_'+k),'god'];INF.seed=Math.random()*1e6|0;const i=INF.seed%INF_TH.length;ENDLESS.th=INF_TH[i];ENDLESS.tr=INF_TR[i];ENDLESS.boss=bs[(INF.floor*3+INF.seed)%Math.min(bs.length,4+INF.floor*2)]};
