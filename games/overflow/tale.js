/* Friends, then a quarrel, then twelve fights. Short lines, simple words. */
const MEETS={
hare:[['hare','You are fast! And you are ... a hole?','I am a hole too. Look, there is a sky in me.'],['hare','He made more mistakes than one.','I am Zeno. Half the road, then half of the rest, then half again.'],['hare','Take my speed. We are friends now.','']],
fox:[['fox','Why do you walk? Walking is slow.','I am Goto. I am here. Now I am there.'],['fox','We holes must stay together.','Point where you want to be, and be there.']],
tort:[['tort','Everybody hurries here.','I am Lim. Things come near me and never touch me.'],['tort','Take it. Stand still when the world is loud.','']],
deer:[['deer','Do you see it? Each petal turns a little.','137 and a half degrees. Always.'],['deer','I am Phi. This garden counts for me.','Let it count for you.']],
wolf:[['wolf','I was alone. Then I called fork().','Now I am many, and nobody is alone.'],['wolf','Call it when you need a pack, little cat.','']],
rac:[['rac','Stop! You stand in the wrong order.','Small first, big last. So. Now it is beautiful.'],['rac','I am Quick. I sort things.','Here, sort your enemies.']],
mag:[['mag','This goes to box 7. That goes to box 3.','And you? You are new. I have no box for you.'],['mag','I am Hash. I find everything in one step.','Take this. I have a copy.']],
oct:[['oct','Eight arms. Eight jobs. One head.','I am Thread.'],['oct','Never wait for one thing. Do all of them.','']],
frog:[['frog','Left or right? I threw a die. It said: you.','I am Monte.'],['frog','One guess is nothing. A thousand guesses are the truth.','Try!']],
owl:[['owl','I knew you would be here.','It took me only seven questions.'],['owl','I am Log. Half, and half again. Everyone is found.','']],
spi:[['spi','Careful. You stand on my graph.','I am Edge. I see who is connected with whom.'],['spi','Between us there is a line now.','Do not cut it.']],
snake:[['snake','Hssh. The stones listen.','I am Key. I hide words, and I hide myself.'],['snake','Take this. And a secret:','one of the friends does not say the truth.']]};
/* what they say before a fight */
const PREF={
 'desert,2':[['fox','A friendly match! No claws.','Tip: hit me when I shine. That is a counter.']],
 'garden,2':[['hare','Race me? No. Catch me!','']],
 'canyon,2':[['rac','I put you between Small and Big.','Show me that I am wrong.']],
 'reef,2':[['oct','Can you look at eight things at once?','Let us play.']],
 'marsh,2':[['frog','Heads, we fight. Tails, we fight.','Fair, right?']],
 'city,2':[['spi','Every time we use a power, a number disappears.','I saw it on the graph. You use it the most.'],['spi','I only want you to stop.','']],
 'bazaar,2':[['mag','My box number seven is empty.','Somebody took a power from it. You have it.'],['mag','I gave it? I do not remember that.','']],
 'glacier,2':[['hare','I gave you my speed.','And now everybody says that you are the fast one.'],['hare','Run. Let us see whose speed it is.','']],
 'ruins,2':[['snake','They asked me about you. I said nothing.','They did not like that nothing.'],['snake','Now you do not trust me too. I see it.','']],
 'tree,2':[['owl','I looked for an answer. I cut the world in half.','And in half again.'],['owl','The world can hold one hole. Not thirteen.','I checked it three times.']],
 'volcano,2':[['rac','I sorted us. From the strongest to the weakest.','The weak ones must close first.'],['rac','You are ... I cannot find your place.','That makes me angry!']],
 'plains,2':[['frog','I threw the die about you. A thousand times.','It said "friend" 612 times.'],['frog','And 388 times it did not.','I am sorry.']],
 'coast,2':[['oct','Seven arms want to stop this.','One arm wants to win.'],['oct','That arm is very strong.','']],
 'heap,2':[['spi','I cut the line between us.','It hurts less when there is no line.']],
 'lake,2':[['snake','I am your friend. I am not your friend.','Both are true until you look.'],['snake','So look.','']],
 'grove,2':[['deer','Even flowers fight for light.','I did not want to know it.']],
 'orbit,2':[['hare','Half the way to the end is behind us.','I will be there first. Then he will let ME stay.']],
 'turing,1':[['mag','I put you into the box "enemies".','It is easy to find you there.']],
 'turing,2':[['owl','Is there an answer where we all stay?','I searched. I did not find it.'],['owl','So one of us must stop here.','']],
 'hotel,2':[['wolf','I have many voices in me now.','All of them say: only the pack.'],['wolf','You were pack.','']],
 '8,2':[['tort','I waited. I thought the quarrel would come near','and never arrive.'],['tort','It arrived. At your own door.','Forgive me, little cat.']],
 'stones,2':[['fox','At the fire I said "Promise" the loudest.','That is why it must be me.'],['fox','I can be anywhere in one step.','But I cannot step out of this.'],['fox','No jokes now. Come.','']]};
/* after the last hit */
const POSTF={rac:'I was wrong about your place.',frog:'612 was the right number.',oct:'Now all eight arms agree.',spi:'I will draw the line again.',snake:'I said somebody lies. It was me.',deer:'There is enough light.',hare:'I ran from you. Not with you.',mag:'I will make a new box: "friends".',owl:'I asked the wrong question.',wolf:'All of me is sorry.',tort:'Waiting is not peace. I see it now.',fox:'...'};
/* pages at the end of a level. The old pictures stay, new ones follow */
const TALE={
 desert:[['fox','Three holes and one desert. Not bad!','Who is next?'],['hare','The road is shorter with a friend.','']],
 garden:[['deer','How many of us are there?',''],['tort','As many as he made mistakes.',''],['tort','You run ahead. I will come.','I always come.']],
 canyon:[['wolf','Ten steps, and somebody is always beside you.',''],['rac','Hare, Fox, Cat, Wolf ... no. By the tail!','Yes. Perfect.']],
 reef:[['mag','I lost my box of names once.','I will not lose yours.'],['oct','I hugged everybody at the same time.','It is easy for me.']],
 marsh:[['@fire','That night ten holes sat around one fire.','It was warm.'],['@fire:frog','Promise! A hole never fights a hole.',''],['@fire:fox','Promise.',''],['@far','Far away somebody picked up the chalk.','He wrote one sentence on the board.']],
 city:[['owl','There is a sentence in the sky.','"THE WORLD CAN HOLD ONLY ONE MISTAKE."'],['fox','He lies. Right?','... Right?'],['spi','When we are strong, the world loses numbers.',''],['tort','Then who should stop?',''],['','Nobody answered.','']],
 bazaar:[['mag','Something is missing in every box.',''],['rac','Why do you all look at me?',''],['wolf','I will say sorry after he says it.',''],['rac','I will say sorry after he says it.',''],['','They are still waiting.','']],
 glacier:[['hare','You won with my speed.','Is that fair?'],['','Hare did not come to the fire that night.','']],
 ruins:[['snake','Ask the Fox where he was last night.','Just ask.'],['fox','I was everywhere. As always.','Why?']],
 tree:[['owl','One. Not thirteen. One.',''],['@vote','They voted under the moon.','Six for peace. Six against.'],['@vote','The cat had the last voice.','But nobody asked a cat.'],['@vote:owl','Then let the strongest stay.',''],['','In the morning there were no friends.','']],
 volcano:[['rac',POSTF.rac,'Go. The frog waits on the plains.']],
 plains:[['frog',POSTF.frog,'I should count to the end next time.']],
 coast:[['oct',POSTF.oct,'']],
 heap:[['spi',POSTF.spi,'It will be a little crooked.']],
 lake:[['snake',POSTF.snake,'You did not even get angry.']],
 grove:[['deer',POSTF.deer,'There always was.']],
 orbit:[['hare',POSTF.hare,'You can keep the speed. It is yours.']],
 turing:[['mag',POSTF.mag,''],['owl',POSTF.owl,'Not "who stays?" But "who wrote it?"']],
 hotel:[['wolf',POSTF.wolf,'']],
 8:[['tort',POSTF.tort,'Only the Fox is left.']],
 stones:[['@kneel','The cat stopped one step before the Fox.','And did not strike.'],['fox','... Why?',''],['@all','Out of the smoke came Hare, and Lim, and Phi.','Then all of them.'],['@all:owl','He wrote: "only one mistake".','He never counted us as a WE.'],['@all:fox','One mistake with thirteen tails.','Let us go and tell him.']]};
const nameOf=k=>k?AN[k].n:'';
/* a stage: the land, the ground, and everybody on it */
function stage(c,t,o){const L=LEVELS[o.lv??Math.min(lvl,NL-1)],p=L.parts?L.parts[o.pt??Math.min(part,2)]:L,key=o.th||p.th,T=THEMES[key]||TH,S=scene(key);c.imageSmoothingEnabled=false;sceneDraw(c,S,(o.cx??700)+t*3,6,W,clock+t);const g=150;R(c,T.d,-9,g,W+18,40);R(c,T.g,-9,g,W+18,5);R(c,T.l,-9,g,W+18,1);for(let i=0;i<W;i+=3)if(h2(i,7)<.4)R(c,T.tuft?T.tuft[i%2]:T.l,i,g-1-i%3,1,2+i%3);return g}
const sayName=(c,s,x,y)=>{const w=s.length*8;x=clamp(x-w/2,4,W-w-4);R(c,'#171D1F',x-4,y-3,w+8,14);put(c,s,x,y,'#F6DDA0')};
function pageOf(q,ctx={}){let[who,a,b]=q;let sp=null;if(who[0]=='@'){[who,sp]=who.slice(1).split(':');}
 const nm=sp||(AN[who]?who:null),txt=[a,b||''];
 if(who=='fire'||who=='all'||who=='vote'||who=='kneel'||who=='far')return{t:txt,d(c,t){
  if(who=='far'){R(c,'#16211F',-9,-9,W+18,VH+18);for(let i=0;i<W;i+=20)R(c,'#1D2C29',i,0,1,VH);godFace(c,t,W*.72);const s='ONLY ONE';[...s].forEach((h,i)=>{if(t*4>i)put(c,h,24+i*18,70,'#E8E2D2',2)});return}
  const g=stage(c,t,{th:who=='fire'?'marsh_n':who=='vote'?'summit':'stones',cx:500}),l=who=='fire'?['hare','fox','tort','deer','wolf','rac','mag','oct','frog']:AK;
  if(who=='kneel'){beast(c,'fox',W*.62,g+1,{K:2.6,dir:-1,t,qy:.84,blink:t%3>1});catDraw(c,W*.36,g+1,{pose:'idle',K:2.6,dir:1,t:clock+t,mat:1,rim:.8});return}
  if(who=='vote'){l.forEach((k,i)=>{const s=i%2?1:-1,x=W/2+s*(46+(i>>1)*27);beast(c,k,x,g+1-(i>>1)%2*5,{K:1.25,dir:-s,t:t+i,rim:.8})});catDraw(c,W/2,g+1,{pose:'idle',K:1.5,dir:1,t:clock,mat:1,rim:.8});for(const[s,q]of[[-1,'6'],[1,'6']])put(c,q,W/2+s*92-8,56,s<0?'#8CC09A':'#D0705A',3)}
  else{const n=l.length;l.forEach((k,i)=>{const a=i/(n-1)*2-1,x=W/2+a*(W*.44),y=g+1-(1-Math.abs(a))*0-(i%2)*7,al=who=='all'?clamp(t*1.4-Math.abs(a)*.9,0,1):null;beast(c,k,x,y,{K:who=='all'?1.5:1.35,dir:a<0?1:-1,t:t+i*.7,rim:.7,a:al,air:0})});catDraw(c,W/2+(who=='fire'?-26:0),g+1,{pose:who=='fire'?'duck':'idle',K:who=='all'?2:1.6,dir:1,t:clock,mat:1,rim:.8});
   if(who=='fire'){const x=W/2+8;for(let i=0;i<3;i++)R(c,'#5C4030',x-12+i*8,g-3-i%2*2,12,4);for(let j=0;j<24;j++){const w=(1-j/24)*8*(1+.3*Math.sin(t*9+j*.6));R(c,j<8?'#FFF4C0':j<15?'#FFC050':'#E86830',x-w+Math.sin(t*7+j*.4)*2,g-4-j,w*2,1)}c.globalAlpha=.14+.03*Math.sin(t*8);for(let k=0;k<3;k++)disc(c,'#FFB050',x,g-8,96-k*26);c.globalAlpha=1;for(let i=0;i<10;i++){const u=(t*.4+i*.1)%1;dig(c,i%10,x+Math.sin(u*5+i)*14,g-20-u*70,'#FFD070')}}}
  if(sp){const i=l.indexOf(sp),n=l.length;sayName(c,nameOf(sp),who=='vote'?W/2+(i%2?1:-1)*(46+(i>>1)*27):W/2+(i/(n-1)*2-1)*(W*.44),76)}}};
 return{t:txt,d(c,t){const g=stage(c,t,ctx),al=nm;catDraw(c,W*.3,g+1,{pose:'idle',K:2.4,dir:1,t:clock+t,mat:1,rim:.8,blink:t%3.4<.13,tail:Array.from({length:11},(_,i)=>[-4-i*.95,-5-i*.95+Math.sin(t*3+i*.4)*.8])});if(al){beast(c,al,W*.68,g+1+Math.min(0,-Math.abs(Math.sin(t*5))*(t<1.2?5:0)),{K:2.5,dir:-1,t:t+1,rim:.7,blink:t%2.9<.12,hit:0});sayName(c,nameOf(al),W*.68,al=='deer'?48:al=='tort'||al=='frog'?84:70)}}}}
const pagesOf=(l,ctx)=>(l||[]).map(q=>pageOf(q,ctx));
const tkey=n=>{const L=LEVELS[n];return L.id||(L.o==8?'8':String(n))};
/* pages after a level: the old drawing first */
function endPages(n){const L=LEVELS[n],r=[];if(L.o!=null&&SC[L.o])r.push(SC[L.o]);const T=TALE[L.id||(L.o==8?'8':'-')];if(T)r.push(...pagesOf(T,{lv:n,pt:2}));return r}
/* talk without leaving the place */
function talk(l,end){if(window.__fast||!l||!l.length){end&&end();return}const tr=AU.cur,hs=!scr;storyGo(pagesOf(l),()=>{paused=false;key.l=key.r=key.d=0;AU.track(B&&B.bar?BK[B.kind].tr:PT().tr||LEVELS[lvl].tr);end&&end()});if(l[0][0]&&!(B&&B.bar))AU.track('fire')}
/* meeting on the road */
let MT=null;const LV_TREE=ORD.indexOf('tree');
function placeMeet(){MT=null;const L=LEVELS[lvl];const mk_=L.parts&&L.parts[part].meet;if(!LV.meet||!mk_)return;MT={k:mk_,x:LV.meet.x,y:gyAt(LV.meet.x)};FOES=FOES.filter(e=>Math.abs(e.x-MT.x)>150)}
function meetStep(){if(!MT||B&&B.bar)return;const d=MT.x-P.x-4;if(!MT.done&&!SV.un['m_'+MT.k]&&d<62&&d>-40&&P.on){MT.done=1;const k=MT.k;P.vx=0;talk(MEETS[k],()=>{SV.un['m_'+k]=1;SV.un['p_'+AN[k].pg]=1;SV.pq=AN[k].pg;save();S.sup(2);jolt(5,.1);title('New: '+PG[AN[k].pg].n,PG[AN[k].pg].c,2.6);usedB.prog=0;LV.les.push({x:P.x-10,b:'prog',t:PG[AN[k].pg].d.split('.')[0]+'. Try it!'});for(let i=0;i<14;i++)bits.push({x:MT?MT.x:P.x,y:P.y-20,got:0,i,pull:1,dl:.2+i*.05});MT=null;lu=''})}else if(!MT.done&&SV.un['m_'+MT.k])MT=null}
function meetDraw(c){if(!MT)return;const x=MT.x-cx,y=MT.y-cy+1;if(x<-50||x>W+50)return;const nr_=Math.abs(MT.x-P.x)<130;beast(c,MT.k,x,y-(nr_?Math.abs(Math.sin(clock*5))*3:0),{K:2,dir:P.x<MT.x?-1:1,t:clock,mat:m1,rim:.6,blink:clock%3.1<.13});for(let i=0;i<8;i++){const a=clock*1.4+i*.785;R(c,i%2?O:BONE,x+Math.cos(a)*30,y-22+Math.sin(a)*24,2,2)}}
/* how many still call you a friend: shown on the map and before a level */
const FIGHT={volcano:['rac'],plains:['frog'],coast:['oct'],heap:['spi'],lake:['snake'],grove:['deer'],orbit:['hare'],turing:['mag','owl'],hotel:['wolf'],8:['tort'],stones:['fox']};
function trust(){let m=0;for(const k of AK)if(SV.un['m_'+k])m++;const quarrel=!!SV.cl[LV_TREE];if(!quarrel)return[m,m];let b=0;for(const k in FIGHT)for(const a of FIGHT[k])if(SV.un['s_'+AN[a].pg])b++;return[b,m]}
/* the old hands: missing gifts of places already passed */
function grantMissed(){if(lvl>=NL)return;for(let i=0;i<lvl;i++)for(const q of LEVELS[i].parts){const k=q.meet;if(k)SV.un['p_'+AN[k].pg]=1}if(lvl>ORD.indexOf('lake'))SV.un.p_psi=1;if(lvl>ORD.indexOf('grove'))SV.un.p_grad=1}
