'use strict';
const $=id=>document.getElementById(id),W=1600,H=900;
const params=new URLSearchParams(location.search),qaKey=params.get('qa'),reviewMode=params.get('review'),profileReview=['profiles','classes'].includes(reviewMode);
const storage='lucidsquare.adventure.alderwatch.v1'+(profileReview?(reviewMode==='classes'?'.class-review-14':'.profile-review-12'):qaKey!==null?(qaKey==='1'?'.qa':'.qa'+qaKey.replace(/[^a-z0-9]/gi,'')):'');
const fresh=()=>({stage:0,x:680,y:548,xp:0,renown:0,bag:[],clues:[],riddleTries:0,wardTries:0,chessTries:0,chapterDone:false,started:false,voice:false,coins:12,discoveries:[],guilds:{arcane:0,warden:0},chapterNumber:1,secret:{invited:false,accepted:false},dialogSeen:[],conversations:{},savedAt:null,character:RealmCharacter.base('arcanist',0)});
function load(){try{return AdventureSaves.state(JSON.parse(localStorage.getItem(storage)),fresh())||fresh()}catch{return fresh()}}
let state=load();
const BOOK_KEY=storage+'.manual-saves.v1';
function readBook(){try{return AdventureSaves.cleanBook(JSON.parse(localStorage.getItem(BOOK_KEY)),fresh())||{slots:[],previous:null}}catch{return {slots:[],previous:null}}}
let saveBook=readBook();
function snapshot(){return {...AdventureSaves.clone(state),x:Math.round(hero.x),y:Math.round(hero.y),savedAt:new Date().toISOString()}}
function persistBook(next){try{localStorage.setItem(BOOK_KEY,JSON.stringify(next));saveBook=next;return true}catch{return false}}
function save(){try{const q=snapshot();localStorage.setItem(storage,JSON.stringify(q));state.x=q.x;state.y=q.y;state.savedAt=q.savedAt;return true}catch{return false}}
const bagItems={
 sigil:{name:'Fallen sigil',symbol:'✧',desc:'A broken metal fragment from the cobblestones beside the fountain. Bram suspects the stamped mark belongs to the Dominion.'},
 moonleaf:{name:'Moonleaf',symbol:'☘',desc:'A silver-green leaf that grows in the fountain’s shade. Its veins react to concealed magic.'},
 emberdust:{name:'Emberdust',symbol:'✧',desc:'A fine enchanted residue gathered from the hearth or purchased from Oren. It awakens Moonleaf’s concealed magic.'},
 veilwater:{name:'Veilwater',symbol:'◈',desc:'A sealed vial of enchanted water hidden by the courier Sel in a stone cache beneath the bridge parapet. It binds the two dry ingredients.'},
 elixir:{name:'Veilwalk Elixir',symbol:'⚗',desc:'A revelation draught made from Moonleaf, Emberdust and Veilwater. Pour it into the bridge’s ritual brazier; the fire will turn blue and expose the Watchfires enchantment. Do not drink it.'},
 echo:{name:'Echo of the Covenant',symbol:'♕',desc:'A fragment of memory recovered at the bridge.'},
 fieldnotes:{name:'Courier field notes',symbol:'▤',desc:'Oren’s private observations of the Dominion’s courier movements. The two entries may help you interpret Elara’s coded ledger.'},
 cottageSeal:{name:'Weaver’s token',symbol:'✧',desc:'A reward for opening the weaver’s hidden chest.'}
};
const itemArt=id=>'assets/item-'+id+'.webp';
const objectives=AlderwatchQuest.stages.map((q,i)=>typeof q.objective==='function'?q.objective({stage:i,bag:[],discoveries:[]}):q.objective);
const points={
 bram:{x:1125,y:380,label:'Bram',sprite:'npc-0',desc:'Blacksmith'},
 elara:{x:1070,y:525,label:'Elara',sprite:'npc-1',desc:'Scout'},
 oren:{x:645,y:278,label:'Oren',sprite:'npc-2',desc:'Merchant'},
 mira:{x:570,y:370,label:'Mira',sprite:'npc-3',desc:'Healer'},
 sigil:{x:520,y:570,label:'Fallen sigil'},
 moonleaf:{x:540,y:439,label:'Moonleaf'},
 emberdust:{x:1075,y:300,label:'Emberdust'},
 veilwater:{x:1275,y:465,label:'Bridge cache'},
 ward:{x:1294,y:460,label:'Ritual brazier'}
};
// Door hit regions match the drawn entrances, independently of the walking destination.
const entrances={
 cottage:{label:'Weaver’s cottage',x:309,y:569,hit:[191,365,268,492],scene:'cottage'},
 apothecary:{label:'Healer’s house',x:395,y:346,hit:[330,202,410,309],scene:'apothecary'},
 market:{label:'Merchant’s shop',x:716,y:269,hit:[674,101,762,221],scene:'market'},
 forgeDoor:{label:'Forge',x:1107,y:314,hit:[1017,111,1201,260],scene:'forge'}
};
Object.assign(points,entrances);
const WORLD_SOURCES={
 sigil:{art:'sigil',x:520,y:570,size:32,hit:[490,512,550,580],label:'Unusual fragment'},
 moonleaf:{art:'moonleaf',x:507,y:444,size:26,hit:[473,400,559,464],label:'Moonleaf plant'},
 emberdust:{art:null,x:1075,y:300,hit:[1051,276,1100,316],label:'Forge residue'},
 veilwater:{art:'cache',x:1300,y:482,size:35,height:19,hit:[1275,444,1329,491],label:'Stone cache'}
};
// Encounter layout: the ward occupies the bridge's full cross-section, while
// the three animate independently on real stone ground beyond it.
const WARD_GATE_X=1328,WARD_STOP_X=1305;
const BRIDGE_PROPS=[
 {id:'fireWall',x:WARD_GATE_X,y:503,w:76,h:113,art:'ward-wall',label:'Flaming barrier'},
 {id:'brazier',x:1309,y:437,w:45,h:66,art:'ward-brazier',label:'Ritual brazier'}
];
function wardActivated(){return state.stage>=5||discovered('wardRevealed')}
function wardBlocks(){return AlderwatchQuest.barrier('bridge',state)}
function bridgePropArt(prop){return wardActivated()?prop.art+'-lit':prop.art}
function bridgePropVisible(prop){return prop.id==='brazier'||wardBlocks()}
function bridgeHit(p){
 if(wardBlocks()&&p.x>WARD_GATE_X-36&&p.x<WARD_GATE_X+40&&p.y>376&&p.y<515)return 'ward';
 if(Math.abs(p.x-WARD_GATE_X)<29&&p.y>=385&&p.y<=464)return 'ward';
 const g=bridgeClerics.find(g=>!g.hidden&&Math.abs(p.x-g.x)<g.w*.48&&p.y>=g.y-g.h&&p.y<=g.y+6);
 return g?(wardBlocks()?'ward':g.id):null
}
const bridgePropEls=new Map();
function drawBridgeProps(){
 for(const prop of BRIDGE_PROPS){let el=bridgePropEls.get(prop.id);
  if(!el){el=document.createElement('img');el.className='bridge-prop'+(prop.id==='fireWall'?' fire-wall':'');el.dataset.prop=prop.id;el.alt=prop.label;el.style.left=prop.x+'px';el.style.top=prop.y+'px';el.style.width=prop.w+'px';el.style.height=prop.h+'px';el.style.transform='translate(-50%,-100%)';$('worldItems').append(el);bridgePropEls.set(prop.id,el)}
  const art=bridgePropArt(prop);if(el.dataset.art!==art){el.src='assets/'+art+'.webp';el.dataset.art=art}el.hidden=!bridgePropVisible(prop)
 }
}
let bridgeBark={index:0,next:0,inside:false};let activeActorBark=null;
function resetBridgeBarks(){bridgeBark={index:0,next:0,inside:false};activeActorBark=null;$('npcBark').hidden=true}
function showActorBark(actor,line,now){activeActorBark={actor,line,until:now+2850};const e=$('npcBark');e.textContent=actor.label+': '+line;e.hidden=false}
function renderActorBark(now){
 const e=$('npcBark'),b=activeActorBark;if(!b||b.until<=now||overlayOpen||b.actor.hidden){e.hidden=true;return}
 const box=bounds(),rect=$('viewport').getBoundingClientRect?.()||{left:0,top:0};
 const gameRect=$('game').getBoundingClientRect?.()||{left:0,top:0};
 const x=b.actor.x*cam.zoom+cam.x,y=(b.actor.y-b.actor.h)*cam.zoom+cam.y;
 const half=Math.min(118,box.w*.38);
 e.style.left=(rect.left-gameRect.left+Math.max(half,Math.min(box.w-half,x)))+'px';
 e.style.top=(rect.top-gameRect.top+Math.max(54,Math.min(box.h-30,y-8)))+'px';
 e.hidden=false
}

function updateBridgeBarks(now){
 if(state.stage>=6){resetBridgeBarks();return}
 const d=Math.hypot(hero.x-points.ward.x,hero.y-points.ward.y);
 if(d>260){resetBridgeBarks();return}if(d>200||overlayOpen)return;
 if(!bridgeBark.inside){bridgeBark.inside=true;bridgeBark.index=0;bridgeBark.next=now}
 if(now<bridgeBark.next||bridgeBark.index>=3)return;
 const lines=wardActivated()?[
  ['Dominion Acolyte','THE FLAME HAS CHANGED!'],
  ['High Warden Malrec','YOU DARE UNBIND OUR WARD?'],
  ['Dominion Acolyte','YOU SHALL ANSWER TO MALREC!']
 ]:[
  ['Dominion Acolyte','STOP! THE BRIDGE IS SEALED!'],
  ['High Warden Malrec','TURN BACK, WANDERER!'],
  ['Dominion Acolyte','KEEP YOUR HANDS FROM THE FLAME!']
 ];
 const speaker=bridgeClerics[bridgeBark.index];const [who,line]=lines[bridgeBark.index++];bridgeBark.next=now+3100;if(speaker){RealmNPC.speak(speaker,now,{duration:1850,focus:hero});showActorBark(speaker,line,now)}if(state.voice&&naturalVoice())voice(line)
}
function worldSource(id){return WORLD_SOURCES[id]||null}
function sourceKnown(id){return targetForStage()===id}
function sourceHit(p){return Object.keys(WORLD_SOURCES).find(id=>{const [l,t,r,b]=WORLD_SOURCES[id].hit;return targetAvailable(id)&&p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b})||null}

const nav=new RealmNavigation(ALDERWATCH_TERRAIN);
const walk=(x,y)=>nav.walk(x,y);
const path=(x,y,xx,yy,actors=[])=>nav.findPath({x,y},{x:xx,y:yy},actors);
const good=p=>nav.project(p.x,p.y)||{x:680,y:548};
function heroSafePosition(p){return good(wardBlocks()&&p.x>WARD_STOP_X?{x:1294,y:460}:p)}
const start=heroSafePosition({x:state.x,y:state.y});
const hero={destination:null,replanAt:0,id:'hero',x:start.x,y:start.y,w:76,h:120,phase:0,back:true,flip:false,way:[],target:null,speed:176};
const npcs=Object.entries(points).filter(([k,p])=>p.sprite).map(([id,p],i)=>({...p,id,...good(p),w:64,h:100,phase:0,back:false,flip:false,way:[],wait:i*.3,speed:68,route:0,patrolGoal:null,autoPatrol:false,blockedFor:0,replanAt:0}));
// The roles determine behaviour. Only the sentry makes rounds; the leader
// commands from his post, and the ritual attendant studies the ward.
const bridgeClerics=[
 {id:'acolyteWest',label:'Dominion Acolyte',role:'ritual attendant',sprite:'ward-acolyte',w:78,h:97,speed:29,profile:{initialDelay:8,initialPose:2,stations:[
  {x:1450,y:451,action:'study',min:9,max:14,poses:[0,2,3],face:false},
  {x:1464,y:467,action:'inspect',min:7,max:12,poses:[2,0,3],face:false}
 ],exit:{x:1580,y:504}}},
 {id:'chief',label:'High Warden Malrec',role:'commander',sprite:'ward-cleric',w:88,h:110,speed:28,profile:{initialDelay:14,stations:[
  {x:1377,y:451,action:'command',min:15,max:22,poses:[0,1,3],face:false},
  {x:1388,y:459,action:'watch',min:13,max:19,poses:[0,1,2],face:false}
 ],exit:{x:1580,y:504}}},
 {id:'acolyteEast',label:'Dominion Acolyte',role:'sentry',sprite:'ward-acolyte',w:78,h:97,speed:39,profile:{initialDelay:1.6,initialPose:1,stations:[
  {x:1521,y:479,action:'scan',min:3,max:6,poses:[0,1,3],face:true},
  {x:1554,y:494,action:'scan',min:4,max:7,poses:[0,1,3],face:false},
  {x:1510,y:478,action:'watch',min:5,max:9,poses:[0,1,3],face:false}
 ],exit:{x:1580,y:504}}}
].map((g,i)=>{const a={...g,...good(g.profile.stations[0]),bridgeGuard:true,phase:i*2,flip:false,back:false,way:[]};RealmNPC.reset(a,g.profile);a.hidden=state.stage>=6;return a});
for(const g of bridgeClerics)points[g.id]={x:g.x,y:g.y,label:g.label};
function resetBridgeClerics(){for(const g of bridgeClerics){Object.assign(g,good(g.profile.stations[0]),{phase:0,flip:false});RealmNPC.reset(g,g.profile);g.hidden=state.stage>=6;if(g.dom)g.dom.hidden=g.hidden}}
function updateBridgeCleric(g,dt,now){
 return RealmNPC.update(g,dt,now,{
  retreat:state.stage>=6,
  route:(a,p)=>path(a.x,a.y,good(p).x,good(p).y,blockers(a)),
  move:follow,
  hasExited:a=>a.x>=1571,
  hide:a=>{if(a.dom)a.dom.hidden=true}
 })
}
// Longer, uninterrupted patrols through each character's own working area.
const patrol={oren:[[645,288],[805,270],[745,345],[655,325]],mira:[[570,370],[605,445],[550,545],[568,450]],bram:[[1125,380],[1145,345],[1065,352],[1080,418]],elara:[[1070,525],[1140,460],[1120,565],[1035,580]]};
const NPC_FRAMES=6, NPC_TOTAL=14;
const npcArt=a=>a.sprite+'-walk-atlas.webp';

let overlayOpen=false,talking=null,focusId=null,cam={x:0,y:0,zoom:1,targetZoom:1,ready:false,manual:false,recenter:false,anchor:null},lastTime=0,saveTimer=0,keys=new Set(),joy={x:0,y:0},joystickId=null,toastTimer=null;
function heroArt(){return state.character.appearance==='arcanist'?'hero-atlas.png':'character/hero-'+state.character.appearance+'.webp'}
function heroTexture(){return state.character.appearance==='arcanist'?'hero':'hero-'+state.character.appearance}
function syncHeroArt(){if(hero.img){hero.img.style.backgroundImage='url(assets/'+heroArt()+')';hero.lastFrame=-1}}
function makeActor(a){const n=document.createElement('div');n.className='actor'+(a===hero?' hero':'');n.dataset.actor=a.id;n.style.width=a.w+'px';n.style.height=a.h+'px';const im=document.createElement('div');im.className='sprite';im.style.backgroundImage='url(assets/'+(a===hero?heroArt():npcArt(a))+')';im.style.backgroundSize=(a===hero?'1600%':(a.bridgeGuard?12:NPC_TOTAL)*100+'%')+' 100%';n.append(im);(a===hero?$('heroLayer'):$('actors')).append(n);a.dom=n;a.img=im;}
[hero,...npcs,...bridgeClerics].forEach(makeActor);bridgeClerics.forEach(g=>{g.dom.hidden=g.hidden});
function occlusion(poly,z){const d=document.createElement('div');d.className='occlusion';d.style.clipPath='polygon('+poly.map(q=>q[0]+'px '+q[1]+'px').join(',')+')';d.style.zIndex=z;$('occlusions').append(d);return d}
const wellMask=occlusion([[827,299],[886,246],[948,252],[990,299],[1009,385],[980,428],[930,448],[854,439],[814,402],[814,346]],452);
occlusion([[341,381],[381,349],[421,378],[448,425],[463,455],[450,480],[413,504],[347,498],[310,468],[317,426]],512);
occlusion([[1156,459],[1193,441],[1243,445],[1250,478],[1236,509],[1184,526],[1155,510]],528);
// CSS sprites already request their own textures. Do not eagerly download/decode every alternate hero appearance. The selected sprite is loaded by the renderer as needed.
function animationFrame(a,moving){
 if(a===hero)return (a.back?0:8)+(moving?(state.character.appearance==='arcanist'?Math.floor(a.phase)%8:1+Math.floor(a.phase)%7):0);
 if(a.bridgeGuard)return RealmNPC.pose(a,moving,lastTime);
 return moving?(a.back?NPC_FRAMES:0)+Math.floor(a.phase)%NPC_FRAMES:(a.back?13:12)
}
function heroBehindWell(){return hero.x>812&&hero.x<1012&&hero.y>=245&&hero.y<355}
function updateWellDepth(){if(window.phaserWorldActive)return;const behind=heroBehindWell();$('heroLayer').style.zIndex=behind?'0':'1200';wellMask.style.opacity=behind?'.72':'1'}
function renderActor(a,moving){
 if(a.bridgeGuard&&a.hidden){a.dom.hidden=true;return}if(a.bridgeGuard)a.dom.hidden=false;
 const f=animationFrame(a,moving);
 if(window.phaserWorldActive){a.lastFrame=f;a.lastTr='translate3d('+(a.x-a.w/2).toFixed(2)+'px,'+(a.y-a.h).toFixed(2)+'px,0)';return}
 if(a.lastFrame!==f){a.img.style.backgroundPosition=(f/(a===hero?15:a.bridgeGuard?11:NPC_TOTAL-1)*100).toFixed(4)+'% 0';a.lastFrame=f}
 // Feet are anchored to a fixed ground point. Gait comes from genuine artwork frames,
 // never from vertically bobbing or sliding a frozen image.
 const tr='translate3d('+(a.x-a.w/2).toFixed(2)+'px,'+(a.y-a.h).toFixed(2)+'px,0)';
 if(a.lastTr!==tr){a.dom.style.transform=tr;a.lastTr=tr}
 if(a.lastFlip!==a.flip){a.img.style.transform=a.flip?'scaleX(-1)':'';a.lastFlip=a.flip}
 const z=Math.floor(a.y);if(a.lastZ!==z){a.dom.style.zIndex=z;a.lastZ=z}
}
function face(a,dx,dy){if(a.bridgeGuard){if(Math.abs(dx)>.08)a.flip=dx>0;return}if(Math.abs(dy)>.16)a.back=dy<0;if(Math.abs(dx)>.12){const artFacesLeft=a!==hero&&a.back;a.flip=artFacesLeft?dx>0:dx<0}}
// Every actor obeys the scene ground mesh. Characters take short steps with physical clearance.
const HARD_CLEARANCE=34, PREFERRED_CLEARANCE=46;
function bridgeGuardBlockers(except=null){const brazier=BRIDGE_PROPS.find(p=>p.id==='brazier');return [{x:brazier.x,y:brazier.y,r:15},...bridgeClerics.filter(g=>g!==except&&!g.hidden).map(g=>({x:g.x,y:g.y,r:22}))]}
function blockers(a,r=HARD_CLEARANCE){return a===hero?[...npcs.map(n=>({x:n.x,y:n.y,r})),...bridgeGuardBlockers()]:[{x:hero.x,y:hero.y,r:HARD_CLEARANCE},...npcs.filter(n=>n!==a).map(n=>({x:n.x,y:n.y,r:28})),...bridgeGuardBlockers(a)]}
function canStep(a,x,y,obs){if(!a.bridgeGuard&&wardBlocks()&&x>WARD_STOP_X)return false;if(!nav.segment(a.x,a.y,x,y))return false;for(const b of obs){let before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(x-b.x,y-b.y);if(after<b.r&&after<before+.15)return false}return true}
// Plan the hero's own detour. NPCs keep their own schedules and are never moved by this routine.
function safeHeroPath(goal){
 if(wardBlocks()&&goal.x>WARD_STOP_X)goal=heroSafePosition(goal);
 for(const r of [PREFERRED_CLEARANCE,HARD_CLEARANCE]){
  const route=path(hero.x,hero.y,goal.x,goal.y,blockers(hero,r));
  if(route.length){hero.clearance=r;return route}
 }
 return []
}
function approachingNpc(dx,dy,look=105,r=PREFERRED_CLEARANCE){
 const len=Math.hypot(dx,dy);if(len<.01)return false;let ux=dx/len,uy=dy/len;
 return [...npcs.map(a=>({x:a.x,y:a.y,r})),...bridgeGuardBlockers()].some(a=>{const x=a.x-hero.x,y=a.y-hero.y,forward=x*ux+y*uy;
  if(forward<=0||forward>look+a.r)return false;
  const t=Math.min(look,forward);return Math.hypot(x-ux*t,y-uy*t)<a.r
 })
}
function blockedAhead(r=HARD_CLEARANCE,look=92){
 const p=hero.way[0];if(!p)return false;let dx=p.x-hero.x,dy=p.y-hero.y;
 return approachingNpc(dx,dy,Math.min(look,Math.hypot(dx,dy)),r)
}
function leaveOverlap(dt){
 const close=npcs.filter(a=>Math.hypot(hero.x-a.x,hero.y-a.y)<HARD_CLEARANCE);
 if(!close.length)return false;const sorted=close.sort((a,b)=>Math.hypot(hero.x-a.x,hero.y-a.y)-Math.hypot(hero.x-b.x,hero.y-b.y));const a=sorted[0];let angle=Math.atan2(hero.y-a.y,hero.x-a.x);
 for(const offset of [0,.5,-.5,1,-1,1.4,-1.4])
  if(step(hero,Math.cos(angle+offset)*100,Math.sin(angle+offset)*100,dt,false))return true;
 return false
}
let manualIntent=null;
function manualWalk(dx,dy,dt,now){
 const length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
 if(!manualIntent||ux*manualIntent.x+uy*manualIntent.y<.90){clearHeroRoute();manualIntent={x:ux,y:uy,planAt:0}}
 if(npcs.some(a=>Math.hypot(hero.x-a.x,hero.y-a.y)<HARD_CLEARANCE))return leaveOverlap(dt);
 if(hero.way.length){
  if(!blockedAhead(HARD_CLEARANCE,Math.min(52,length*95)))return follow(hero,dt);
  hero.way=[];
 }
 if(approachingNpc(ux,uy,108,PREFERRED_CLEARANCE)){
  if(now>=manualIntent.planAt){manualIntent.planAt=now+180;
   for(const distance of [166,132,104]){let goal={x:hero.x+ux*distance,y:hero.y+uy*distance};if(!walk(goal.x,goal.y))continue;
    const route=safeHeroPath(goal);if(route.length&&Math.hypot(route.at(-1).x-goal.x,route.at(-1).y-goal.y)<18){hero.way=route;return follow(hero,dt)}
   }
  }
  // If the lane is physically too narrow, keep your distance until the person naturally moves.
  if(approachingNpc(ux,uy,42,HARD_CLEARANCE))return false
 }
 return step(hero,ux*300,uy*300,dt,true)
}
function step(a,dx,dy,dt,steer=true){const dist=Math.hypot(dx,dy);if(dist<.001)return false;let speed=Math.min(a.speed*dt,dist),theta=Math.atan2(dy,dx),obs=blockers(a);
 const offsets=steer?[0,.37,-.37,.78,-.78,1.2,-1.2]:[0];
 for(let off of offsets){let xx=a.x+Math.cos(theta+off)*speed,yy=a.y+Math.sin(theta+off)*speed;if(!canStep(a,xx,yy,obs))continue;let vx=xx-a.x,vy=yy-a.y,moved=Math.hypot(vx,vy);a.x=xx;a.y=yy;if(moved>.001)face(a,vx/moved,vy/moved);a.phase+=moved*(a===hero?.092:NPC_FRAMES/42);return moved>.005}
 return false
}
function follow(a,dt){
 if(!a.way?.length)return false;
 let remain=dt,moved=false,blocked=false;
 // Carry the unused part of a movement step through adjoining waypoints;
 // no one-frame stop and idle sprite when crossing a short path segment.
 for(let count=0;count<12&&remain>1e-6&&a.way.length;count++){
  let p=a.way[0],d=Math.hypot(p.x-a.x,p.y-a.y);
  if(d<.04){a.way.shift();continue}
  let beforeX=a.x,beforeY=a.y,sub=Math.min(remain,d/a.speed);
  if(!step(a,p.x-a.x,p.y-a.y,sub,false)){blocked=true;break}
  let spent=Math.hypot(a.x-beforeX,a.y-beforeY)/a.speed;
  moved=true;remain=Math.max(0,remain-spent);
  if(Math.hypot(p.x-a.x,p.y-a.y)<.04)a.way.shift();
  if(spent<1e-6)break;
 }
 if(blocked&&a.way.length)a.blockedFor=(a.blockedFor||0)+remain;else if(moved)a.blockedFor=0;
 return moved
}
function npcRoute(a,goal){
 const safe=path(a.x,a.y,goal.x,goal.y,blockers(a));
 if(safe.length&&Math.hypot(safe.at(-1).x-goal.x,safe.at(-1).y-goal.y)<18)return safe;
 return []
}
function advanceNpc(a,dt,now){
 if(a.way.length){
  const moved=follow(a,dt);
  if(a.way.length&&a.patrolGoal&&a.blockedFor>.25&&now>=a.replanAt){
   a.replanAt=now+560;const way=npcRoute(a,a.patrolGoal);
   if(way.length){a.way=way;a.blockedFor=0}
  }
  if(!a.way.length&&a.autoPatrol){
   a.autoPatrol=false;a.patrolGoal=null;a.blockedFor=0;
   // A real idle at the first waypoint makes the worker feel alive. Other links continue.
   a.wait=a.route===0?1.4+Math.random()*.9:0;
  }
  if(a.way.length||moved)return moved
 }
 if((a.wait-=dt)>0)return false;
 if(!a.patrolGoal){const route=patrol[a.id];a.route=(a.route+1)%route.length;a.patrolGoal=good({x:route[a.route][0],y:route[a.route][1]})}
 if(now<a.replanAt)return false;
 a.replanAt=now+560;
 const way=npcRoute(a,a.patrolGoal);
 if(!way.length){a.wait=.25;return false}
 a.way=way;a.autoPatrol=true;a.blockedFor=0;
 return follow(a,dt)
}
function routeHero(to){hero.destination=heroSafePosition(to);hero.blockedFor=0;hero.replanAt=0;
 let route=safeHeroPath(hero.destination);
 // When the destination is temporarily occupied, retain its intent and approach the nearest clear area.
 if(!route.length){hero.clearance=HARD_CLEARANCE;route=path(hero.x,hero.y,hero.destination.x,hero.destination.y)}
 hero.way=route;return route
}
function approachFor(id){
 const p=byId(id);if(!p)return null;
 if(id==='chief'&&state.stage===5){const q=good({x:Math.max(WARD_GATE_X+10,p.x-38),y:p.y+4});return q}
 if(entrances[id])return good(p);
 if(!p.sprite)return good(p);
 // An interactable person is approached at conversational distance, never at their feet.
 let opts=[];for(let i=0;i<12;i++){let angle=i*Math.PI/6,q={x:p.x+Math.cos(angle)*50,y:p.y+Math.sin(angle)*50};if(walk(q.x,q.y)&&!nav.blocked(q.x,q.y,blockers(hero)))opts.push(q)}
 opts.sort((a,b)=>Math.hypot(hero.x-a.x,hero.y-a.y)-Math.hypot(hero.x-b.x,hero.y-b.y));
 for(const opt of opts){if(safeHeroPath(opt).length)return opt}
 return good({x:p.x,y:p.y+45})
}
function clearHeroRoute(){hero.target=null;hero.destination=null;hero.way=[];hero.blockedFor=0;hero.replanAt=0;manualIntent=null}
function canInteract(id){
 const p=byId(id);if(!p)return false;
 if(id==='chief'&&state.stage===5&&hero.x<=WARD_GATE_X+5)return false;
 const near=Math.hypot(hero.x-p.x,hero.y-p.y);
 if(entrances[id]){const q=good(p);return Math.hypot(hero.x-q.x,hero.y-q.y)<42&&nav.segment(hero.x,hero.y,q.x,q.y)}
 const q=good(p);return near<(p.sprite?72:77)&&nav.segment(hero.x,hero.y,q.x,q.y); // no interaction through solid scenery
}
function replanHero(now){
 if(now<(hero.replanAt||0))return false;
 hero.replanAt=now+220;const goal=hero.target?approachFor(hero.target):hero.destination;
 if(!goal)return false;hero.destination=goal;
 const route=safeHeroPath(goal);if(route.length){hero.way=route;hero.blockedFor=0;return true}
 return false
}
const byId=id=>npcs.find(a=>a.id===id)||bridgeClerics.find(a=>a.id===id)||points[id];
function targetForStage(){return AlderwatchQuest.target(state)}
function targetAvailable(id){if(entrances[id])return true;if(['bram','elara','oren','mira'].includes(id))return true;if(worldSource(id))return id==='veilwater'||!has(id);if(id==='ward')return true;if(bridgeClerics.some(g=>g.id===id))return !wardBlocks()&&state.stage<6;return false}
function pointLabel(id){if(worldSource(id)){if(id==='sigil'&&state.stage>0)return 'Fallen sigil';return worldSource(id).label}if(id==='ward')return state.stage>=5?'Ritual brazier · ward broken':'Ritual brazier';return points[id].label}
// Name tags and quest markers have their own unoccluded visual layer,
// but use exactly the same composited world transform as the corresponding character.
// Only membership/text is throttled; position follows the render loop every frame.
let markerEls=new Map(),worldItemEls=new Map();
let markerTarget=null;
function drawMarkers(){
 const target=targetForStage();markerTarget=target?byId(target):null;drawBridgeProps();
 for(const id of Object.keys(points)){
  const available=targetAvailable(id)&&!entrances[id]&&(id!=='ward'||target===id);
  if(!available){const old=markerEls.get(id);if(old){old.anchor.remove();markerEls.delete(id)}const sprite=worldItemEls.get(id);if(sprite){sprite.remove();worldItemEls.delete(id)}continue}
  const t=byId(id),source=worldSource(id),loot=!!source;let m=markerEls.get(id);
  if(source?.art&&!worldItemEls.has(id)){
   const art=document.createElement('img');art.className='world-item';art.src=itemArt(source.art);art.alt=pointLabel(id);art.dataset.item=id;
   art.style.left=source.x+'px';art.style.top=source.y+'px';art.style.width=source.size+'px';art.style.height=(source.height||source.size)+'px';$('worldItems').append(art);worldItemEls.set(id,art);
  }
  // No quest label or glowing beacon until the clue has actually been learned.
  if(source&&!sourceKnown(id)){if(m){m.anchor.remove();markerEls.delete(id)}const art=worldItemEls.get(id);if(art)art.classList.toggle('active-item',false);continue}

  if(!m){
   const anchor=document.createElement('div'),badge=document.createElement('div');
   anchor.className='marker-anchor';anchor.dataset.actor=id;
   anchor.style.width=(t.sprite?t.w:0)+'px';
   anchor.append(badge);$('markers').append(anchor);m={anchor,badge,t,lastTr:null,lastZ:null};markerEls.set(id,m)
  }
  const active=target===id,cls=active&&!loot?'marker':'label',label=active&&!loot?'':pointLabel(id);
  if(m.badge.className!==cls)m.badge.className=cls;
  if(m.badge.textContent!==label)m.badge.textContent=label;
  if(!t.sprite){m.badge.style.color='#fde0a0';m.badge.style.borderColor='#d8b166'}m.priority=loot&&active?1000:0;if(loot){m.badge.classList.toggle('loot-label',active);const art=worldItemEls.get(id);if(art)art.classList.toggle('active-item',active)}
 }
 $('minigoal').style.display=markerTarget?'block':'none';
}
function markerPosition(m){
 const a=m.t,source=worldSource(m.anchor.dataset.actor),tf=a.sprite?a.lastTr:'translate3d('+(source?.x??a.x).toFixed(2)+'px,'+((source?.y??a.y)-(source?(source.height||source.size||24)+5:24)).toFixed(2)+'px,0)';
 if(tf&&m.lastTr!==tf){m.anchor.style.transform=tf;m.lastTr=tf}
 const z=Math.floor(a.y+1500+(m.priority||0));if(m.lastZ!==z){m.anchor.style.zIndex=z;m.lastZ=z}
}
function setMapPosition(n,p){
 const left=(p.x/W*100).toFixed(3)+'%',top=(p.y/H*100).toFixed(3)+'%';
 if(n.style.left!==left)n.style.left=left;if(n.style.top!==top)n.style.top=top
}
function renderMarkers(){
 if(!window.phaserWorldActive)for(const m of markerEls.values())markerPosition(m);
 if(markerTarget)setMapPosition($('minigoal'),markerTarget);
 setMapPosition($('minipin'),hero);
}
let viewBounds={w:$('viewport').clientWidth,h:$('viewport').clientHeight};function bounds(){return viewBounds}
// Fill both viewport axes, not the smaller 'contain' scale that letterboxes wide maps in portrait.
function coverZoom(b=bounds()){return Math.max(0.001,b.w/W,b.h/H)}
function limitZoom(z,b=bounds()){const floor=coverZoom(b),value=Number.isFinite(z)?z:floor*1.20;return Math.max(floor,Math.min(Math.max(2.05,floor),value))}
function initCam(){cam.zoom=cam.targetZoom=limitZoom(coverZoom()*1.20);cam.ready=false}
initCam();
function camLimits(x,y,z){let {w,h}=bounds(),zw=W*z,zh=H*z;return {x:zw<w?(w-zw)/2:Math.max(w-zw,Math.min(0,x)),y:zh<h?(h-zh)/2:Math.max(h-zh,Math.min(0,y))}}
// Movement never changes the selected camera mode; only the Center control resumes follow.
function centerOnHero(){cam.manual=false;cam.recenter=true;cam.anchor=null;refreshCameraButton()}
function refreshCameraButton(){const b=$('center');b.classList.toggle('manual',cam.manual);b.setAttribute('aria-pressed',String(cam.manual))}
function freeCamera(){cam.manual=true;cam.recenter=false;refreshCameraButton()}
function panCamera(dx,dy){freeCamera();cam.anchor=null;let p=camLimits(cam.x+dx,cam.y+dy,cam.zoom);cam.x=p.x;cam.y=p.y;camera(0)}
function anchoredZoom(z,screenX,screenY,worldPoint=null){freeCamera();let p=worldPoint||{x:(screenX-cam.x)/cam.zoom,y:(screenY-cam.y)/cam.zoom};cam.anchor={wx:p.x,wy:p.y,sx:screenX,sy:screenY};cam.targetZoom=limitZoom(z)}
function zoomBy(f,screenX,screenY){let b=bounds();if(cam.manual||Number.isFinite(screenX)){anchoredZoom(cam.targetZoom*f,screenX??b.w/2,screenY??b.h/2)}else cam.targetZoom=limitZoom(cam.targetZoom*f)}
function camera(dt){let {w,h}=bounds(),oldZoom=cam.zoom;cam.zoom+=(cam.targetZoom-cam.zoom)*Math.min(1,dt*10);if(Math.abs(cam.targetZoom-cam.zoom)<.0005)cam.zoom=cam.targetZoom;cam.zoom=limitZoom(cam.zoom);
 let x=cam.x,y=cam.y;
 if(cam.manual){if(cam.anchor){x=cam.anchor.sx-cam.anchor.wx*cam.zoom;y=cam.anchor.sy-cam.anchor.wy*cam.zoom;if(cam.zoom===cam.targetZoom)cam.anchor=null}let p=camLimits(x,y,cam.zoom);cam.x=p.x;cam.y=p.y;cam.ready=true}
 else{
  if(!cam.ready||cam.recenter||Math.abs(cam.zoom-oldZoom)>.001){x=w/2-hero.x*cam.zoom;y=h*.49-hero.y*cam.zoom}
  else{let hx=hero.x*cam.zoom+x,hy=hero.y*cam.zoom+y;if(hx>w*.64)x-=hx-w*.64;if(hx<w*.36)x+=w*.36-hx;if(hy>h*.65)y-=hy-h*.65;if(hy<h*.35)y+=h*.35-hy}
  let p=camLimits(x,y,cam.zoom);
  if(!cam.ready){cam.x=p.x;cam.y=p.y;cam.ready=true}else{let f=Math.min(1,dt*10);cam.x+=(p.x-cam.x)*f;cam.y+=(p.y-cam.y)*f}
  if(cam.recenter&&Math.hypot(p.x-cam.x,p.y-cam.y)<.8){cam.x=p.x;cam.y=p.y;cam.recenter=false}
 }
 // Interpolating a camera near a shrinking world must never overshoot its new edges.
 const visible=camLimits(cam.x,cam.y,cam.zoom);cam.x=visible.x;cam.y=visible.y;
 const tf='translate3d('+cam.x.toFixed(2)+'px,'+cam.y.toFixed(2)+'px,0) scale('+cam.zoom.toFixed(4)+')';if(cam.last!==tf){if(!window.phaserWorldActive)$('world').style.transform=tf;cam.last=tf}}
// The status band owns its own space. React to map-container size changes as well
// as window resizes (e.g. a two-line quest title or rotation on mobile).
function updateViewportBounds(){
 const next={w:$('viewport').clientWidth,h:$('viewport').clientHeight};
 if(!next.w||!next.h||next.w===viewBounds.w&&next.h===viewBounds.h)return;
 // Preserve the same relative magnification and world-space focal point when the
 // installed app's first layout, status bar, orientation or viewport settles.
 const old=viewBounds,oldFloor=coverZoom(old),oldZ=Math.max(.001,cam.zoom);
 const focal={x:(old.w/2-cam.x)/oldZ,y:(old.h/2-cam.y)/oldZ};
 viewBounds=next;
 if(!old.w||!old.h||!cam.ready){cam.zoom=cam.targetZoom=limitZoom(coverZoom()*1.20)}
 else {const ratio=coverZoom()/oldFloor;cam.zoom=limitZoom(cam.zoom*ratio);cam.targetZoom=limitZoom(cam.targetZoom*ratio)}
 cam.anchor=null;
 if(cam.manual){let p=camLimits(next.w/2-focal.x*cam.zoom,next.h/2-focal.y*cam.zoom,cam.zoom);cam.x=p.x;cam.y=p.y}
 else cam.ready=false;
 // Update immediately, before a Phaser surface resize samples the camera.
 camera(0);
 dispatchEvent(new Event('realmviewportresize'))
}
addEventListener('resize',updateViewportBounds);
addEventListener('pageshow',updateViewportBounds);
window.visualViewport?.addEventListener('resize',updateViewportBounds);
if(typeof ResizeObserver==='function')new ResizeObserver(updateViewportBounds).observe($('viewport'));
function nearestAction(){let doors=Object.keys(entrances).filter(canInteract);if(doors.length)return doors.sort((a,b)=>Math.hypot(hero.x-points[a].x,hero.y-points[a].y)-Math.hypot(hero.x-points[b].x,hero.y-points[b].y))[0];const active=targetForStage();if(active&&targetAvailable(active)&&canInteract(active))return active;let best=null,dist=Infinity;for(let id in points)if(targetAvailable(id)&&canInteract(id)){let p=byId(id),d=Math.hypot(hero.x-p.x,hero.y-p.y);if(d<dist){dist=d;best=id}}return best}
function goTo(id){if(wardBlocks()&&bridgeClerics.some(g=>g.id===id))id='ward';if(overlayOpen||!targetAvailable(id)||hero.target===id)return;clearHeroRoute();if(canInteract(id))return interact(id);const dest=approachFor(id);if(!dest)return;hero.target=id;routeHero(dest)}
function goToGround(p){if(overlayOpen)return;if(wardBlocks()&&p.x>WARD_STOP_X){clearHeroRoute();routeHero({x:1294,y:460});toast('The wall of flame blocks the crossing.');return}clearHeroRoute();const q=good(p);if(Math.hypot(p.x-q.x,p.y-q.y)>80)return;routeHero(q)}
let uiTimer=1,interactionText='',interactionDisabled=null;let perfCount=0,perfTime=0;
function tick(now,schedule=true){if(schedule&&window.phaserWorldActive)return;let dt=Math.min(.10,Math.max(0,(now-lastTime)/1000||.016));lastTime=now;
 let steps=Math.ceil(dt/.016),d=dt/steps,heroMoved=false;let moved=new Map();
 for(let n=0;n<steps;n++){
 let dx=joy.x+(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=joy.y+(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
 if(!overlayOpen){if(Math.hypot(dx,dy)>.1){heroMoved=manualWalk(dx,dy,d,now)||heroMoved}
 else{
  if(manualIntent)clearHeroRoute();
  if(hero.destination&&npcs.some(a=>Math.hypot(hero.x-a.x,hero.y-a.y)<HARD_CLEARANCE)){
   heroMoved=leaveOverlap(d)||heroMoved;hero.way=[];replanHero(now)
  }else{
   // Look ahead before bodies touch. Retain the same detour while it remains clear.
   const danger=blockedAhead(Math.min(hero.clearance||HARD_CLEARANCE,42),96);
   if(danger||hero.destination&&!hero.way.length)replanHero(now);
   if(!blockedAhead(HARD_CLEARANCE,38))heroMoved=follow(hero,d)||heroMoved;
  }
  if(hero.target&&canInteract(hero.target)){const id=hero.target;clearHeroRoute();interact(id)}
  else if(hero.destination){
   const arrived=Math.hypot(hero.x-hero.destination.x,hero.y-hero.destination.y)<5;
   if(!hero.target&&arrived)clearHeroRoute();
   else if(hero.blockedFor>.12||!hero.way.length)replanHero(now);
  }
 }}
 for(let g of bridgeClerics){let m=false;if(!overlayOpen&&hero.target!==g.id)m=updateBridgeCleric(g,d,now);moved.set(g,(moved.get(g)||m))}
 for(let a of npcs){let m=false;if((!overlayOpen||talking)&&talking!==a.id&&hero.target!==a.id)m=advanceNpc(a,d,now);moved.set(a,(moved.get(a)||m))}

 }
 updateBridgeBarks(now);
 if(!overlayOpen&&!heroMoved&&!hero.target&&!hero.way.length&&eligibleForInvitation())secretInvitation(true);
 renderActor(hero,heroMoved);updateWellDepth();[...npcs,...bridgeClerics].forEach(a=>renderActor(a,moved.get(a)));camera(dt);renderActorBark(now);
 if((uiTimer+=dt)>.085){uiTimer=0;drawMarkers();let near=nearestAction(),disabled=!near||overlayOpen,t=near?pointLabel(near):'Interact';if(interactionDisabled!==disabled){$('interact').disabled=disabled;interactionDisabled=disabled}if(interactionText!==t){$('interact').innerHTML='<span>◆</span>'+esc(t);interactionText=t}}
 renderMarkers();
 if((saveTimer+=dt)>4){saveTimer=0;save()}
 perfCount++;perfTime+=dt;if(perfTime>=2){$('game').dataset.fps=String(Math.round(perfCount/perfTime));perfTime=0;perfCount=0}if(schedule)requestAnimationFrame(tick)}
function screenLocal(clientX,clientY){
 const r=$('viewport').getBoundingClientRect?.()||{left:0,top:0};
 return {x:clientX-r.left,y:clientY-r.top}
}
function worldxy(clientX,clientY){const p=screenLocal(clientX,clientY);return{x:(p.x-cam.x)/cam.zoom,y:(p.y-cam.y)/cam.zoom}}
let touchMap=new Map(),pinchDist=0,pinchStart=1,pinchWorld=null,downTap=null;
$('viewport').addEventListener('pointerdown',e=>{if(overlayOpen)return;$('viewport').setPointerCapture(e.pointerId);touchMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchMap.size===2){let [a,b]=touchMap.values();pinchDist=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));pinchStart=cam.zoom;let mx=(a.x+b.x)/2,my=(a.y+b.y)/2;pinchWorld=worldxy(mx,my);freeCamera();downTap=null;}else if(touchMap.size===1)downTap={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,id:e.pointerId,drag:false};e.preventDefault()});
$('viewport').addEventListener('pointermove',e=>{if(!touchMap.has(e.pointerId))return;touchMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchMap.size===2){let[a,b]=touchMap.values();const p=screenLocal((a.x+b.x)/2,(a.y+b.y)/2);anchoredZoom(pinchStart*Math.hypot(a.x-b.x,a.y-b.y)/pinchDist,p.x,p.y,pinchWorld);e.preventDefault();return}
 if(downTap&&downTap.id===e.pointerId){if(!downTap.drag&&Math.hypot(e.clientX-downTap.x,e.clientY-downTap.y)>9){downTap.drag=true;panCamera(e.clientX-downTap.x,e.clientY-downTap.y)}else if(downTap.drag){panCamera(e.clientX-downTap.lastX,e.clientY-downTap.lastY)}downTap.lastX=e.clientX;downTap.lastY=e.clientY;e.preventDefault()}
});
$('viewport').addEventListener('pointerup',e=>{touchMap.delete(e.pointerId);if(!downTap||downTap.id!==e.pointerId||overlayOpen||downTap.drag||Math.hypot(e.clientX-downTap.x,e.clientY-downTap.y)>9){downTap=null;return}
 let p=worldxy(e.clientX,e.clientY),id=bridgeHit(p)||sourceHit(p)||doorAt(p),dist=Infinity;if(id){goTo(id);downTap=null;return}for(let k in points){let t=byId(k);if(entrances[k]||!targetAvailable(k))continue;let hit=t.sprite?Math.abs(p.x-t.x)<t.w*.44&&p.y>=t.y-t.h&&p.y<=t.y+8:Math.hypot(p.x-t.x,p.y-t.y)<38||Math.hypot(p.x-t.x,p.y-t.y+(bagItems[k]?45:24))<28;let d=Math.hypot(p.x-t.x,p.y-t.y);if(hit&&d<dist){dist=d;id=k}}
 if(id)goTo(id);else goToGround(p);downTap=null;});
$('viewport').addEventListener('pointercancel',e=>{touchMap.delete(e.pointerId);downTap=null});
$('viewport').addEventListener('wheel',e=>{e.preventDefault();const p=screenLocal(e.clientX,e.clientY);zoomBy(e.deltaY<0?1.1:.9,p.x,p.y)},{passive:false});
const stick=$('joystick');function moveStick(e){let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,max=r.width*.36,d=Math.hypot(x,y);if(d>max){x=x/d*max;y=y/d*max}joy.x=x/max;joy.y=y/max;stick.querySelector('i').style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))'}
stick.addEventListener('pointerdown',e=>{if(overlayOpen)return;joystickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===joystickId)moveStick(e)});function stopStick(e){if(e.pointerId!==joystickId)return;joystickId=null;joy.x=joy.y=0;stick.querySelector('i').style.transform='translate(-50%,-50%)'}stick.addEventListener('pointerup',stopStick);stick.addEventListener('pointercancel',stopStick);
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' '].includes(e.key)){if(!overlayOpen){keys.add(e.key);e.preventDefault();if(e.key===' '){let n=nearestAction();if(n)interact(n)}}}if(e.key==='Escape'&&overlayOpen&&!$('close').hidden)close()});addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
$('minimap').onclick=e=>{let r=$('minimap').getBoundingClientRect(),p={x:(e.clientX-r.x)/r.width*W,y:(e.clientY-r.y)/r.height*H},id=targetForStage();if(id&&Math.hypot(byId(id).x-p.x,byId(id).y-p.y)<160)goTo(id);else goToGround(p)};
$('in').onclick=()=>zoomBy(1.2);$('out').onclick=()=>zoomBy(1/1.2);$('center').onclick=centerOnHero;$('interact').onclick=()=>{let n=nearestAction();if(n)interact(n)};$('bag').onclick=showBag;$('journal').onclick=showJournal;$('menu').onclick=showMenu;$('characterOpen').onclick=()=>showCharacter();
function has(id){return state.bag.includes(id)}
function add(id){if(!bagItems[id]||has(id))return false;state.bag.push(id);gain(10);return true}
function lootImage(id,cls='loot-image'){return '<img class="'+cls+'" src="'+itemArt(id)+'" alt="'+(cls==='loot-image'?esc(bagItems[id].name):'')+'">'}
function acquire(id,after=close,{price=0,title='Item discovered',returnTo=close,actionLabel=null,allowLeave=false,description=null}={}){
 if(!bagItems[id]||has(id))return after();
 if(price>state.coins)return toast('Not enough copper crowns.');
 let taken=false;
 show('<div class="loot-reveal"><small class="kicker">'+esc(title.toUpperCase())+'</small><div class="loot-art">'+lootImage(id)+'</div><h2>'+esc(bagItems[id].name)+'</h2><p>'+esc(description||bagItems[id].desc)+'</p>'+itemInformation(id)+'<div class="loot-reward">'+(price?price+' copper crowns · ':'')+'+10 XP</div><button class="primary" id="takeItem">'+(actionLabel|| (price?'Purchase & add to satchel':'Take into inventory'))+'</button>'+(price||allowLeave?'<button class="ghost" id="cancelLoot">'+(price?'Cancel':'Leave it for now')+'</button>':'')+'</div>',{closeable:false});
 bind('takeItem',()=>{if(taken||has(id)||state.coins<price)return;taken=true;state.coins-=price;add(id);after();save();drawMarkers();renderMarkers()});
 bind('cancelLoot',returnTo)
}
function clue(s){if(!state.clues.includes(s)){state.clues.push(s);save()}}
function gain(x,renown=0){const before=RealmCharacter.totals(state.character,state.xp);state.xp+=x;state.renown+=renown;const after=RealmCharacter.totals(state.character,state.xp);if(after.level>before.level){state.character.health=Math.min(after.health,state.character.health+after.health-before.health)}refresh();save()}
function stage(n){state.stage=AlderwatchQuest.advance(state,n);refresh();save()}
function objectiveText(){return AlderwatchQuest.objective(state)}
function refresh(){let lvl=RealmCharacter.level(state.xp);$('heroClass').textContent=RealmCharacter.className(state.character.classId).toUpperCase();$('heroPortrait').src=characterPortrait(state.character.appearance);$('level').textContent='Level '+lvl;$('xpBar').style.width=(state.xp%100)+'%';$('objective').textContent=objectiveText();}
function toast(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.add('toast-on');toastTimer=setTimeout(()=>$('toast').classList.remove('toast-on'),2800)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stopVoice(){try{speechSynthesis.cancel()}catch{}}
function naturalVoice(){try{return speechSynthesis.getVoices().find(v=>/^en[-_]/i.test(v.lang)&&/enhanced|premium|natural|neural/i.test(v.name))||null}catch{return null}}
function voice(line){let v=naturalVoice();if(!v){toast('A natural English voice isn’t available on this device.');return}stopVoice();let u=new SpeechSynthesisUtterance(line);u.voice=v;u.rate=.88;u.pitch=.91;speechSynthesis.speak(u)}
function resetWorldInput(){touchMap.clear();downTap=null;pinchWorld=null;pinchDist=0;joystickId=null;joy.x=joy.y=0;keys.clear();const knob=$('joystick').querySelector('i');if(knob)knob.style.transform='translate(-50%,-50%)'}
// A state change within a screen preserves the actual viewport; a genuine navigation
// to a different view starts at its heading. This is shared by every modal and puzzle.
let dialogViewKey=null,viewRevision=0,dialogGesture=0;
$('dialog').addEventListener('pointerdown',()=>{dialogGesture++},{passive:true});
$('dialog').addEventListener('wheel',()=>{dialogGesture++},{passive:true});
function show(html,{npc=null,closeable=true,preserveScroll=null,viewKey=null}={}){
 const panel=$('dialog'),heading=html.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1]||null;
 const nextKey=viewKey??(heading&&!npc?'screen:'+heading:null);
 const sameView=!!(overlayOpen&&nextKey&&dialogViewKey===nextKey);
 const keep=sameView&&preserveScroll!==false,prevScroll=keep?panel.scrollTop:0;
 const rev=++viewRevision,gesture=dialogGesture;
 dialogViewKey=nextKey;overlayOpen=true;talking=npc;
 if(npc){const a=byId(npc);face(a,hero.x-a.x,hero.y-a.y);face(hero,a.x-hero.x,a.y-hero.y)}
 clearHeroRoute();resetWorldInput();panel.classList.toggle('npc',!!npc);panel.classList.toggle('character-panel',!!nextKey?.startsWith('character:'));$('dialogBody').innerHTML=html;$('overlay').hidden=false;$('close').hidden=!closeable;
 panel.scrollTop=prevScroll;
 // Safari may recalculate the scroll range in the next frame after swapping DOM.
 // Restore only while it is still the same uninterrupted view and no new gesture occurred.
 if(keep)requestAnimationFrame(()=>{if(overlayOpen&&viewRevision===rev&&dialogGesture===gesture&&Math.abs(panel.scrollTop-prevScroll)>1)panel.scrollTop=prevScroll});
 stopVoice()
}
function bind(id,fn){const n=$(id);if(n)n.onclick=fn}
function close(){stopVoice();$('overlay').hidden=true;overlayOpen=false;talking=null;dialogViewKey=null;viewRevision++;clearHeroRoute();resetWorldInput();save()}
$('close').onclick=close;$('shade').onclick=()=>{if(!$('close').hidden)close()};
function dialogSeen(key){return state.dialogSeen.includes(key)}
function markDialogue(key){if(!dialogSeen(key)){state.dialogSeen.push(key);save()}}
function recordConversation(id,line){state.conversations[id]={line,at:new Date().toISOString()};save()}
function dialog(id,line,options){let p=points[id],index=+p.sprite.slice(-1);recordConversation(id,line);show('<div class="npc-layout"><div class="portrait-wrap"><img class="portrait" src="assets/portrait-'+index+'.jpg" alt="'+esc(p.label)+'"><button class="voice ghost" id="replay">♪ Voice</button></div><div><small class="kicker">ALDERWATCH · NONABEL</small><h2>'+esc(p.label+' · '+p.desc)+'</h2><p class="story">'+esc(line)+'</p><div class="choices">'+options.map((o,i)=>'<button class="choice" id="choice'+i+'"><i>'+(i+1)+'</i>'+esc(o[0])+'</button>').join('')+'</div></div></div>',{npc:id,viewKey:'npc:'+id+':'+line});options.forEach((o,i)=>bind('choice'+i,o[1]));bind('replay',()=>voice(line));if(state.voice&&naturalVoice())voice(line)}
function doorAt(p){return Object.keys(entrances).find(id=>{const [l,t,r,b]=entrances[id].hit;return p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b})||null}
function discovered(id){return state.discoveries.includes(id)}
function discover(id,description,xp=10){if(discovered(id))return;state.discoveries.push(id);clue(description);gain(xp+(xp>0?2*state.character.skillRanks.explore:0));save()}
const guilds={
 arcane:{room:'apothecary',name:'Order of the Silver Flame',mentor:'Liora, Mistress of the Silver Flame',ranks:['Visitor','Initiate','Adept','Flamekeeper'],first:'The alchemist’s cipher',second:'Master the Veilwalk Elixir'},
 warden:{chapter:2,room:'forgeDoor',name:'Wardens of the Iron Road',mentor:'Garran, Captain of the Iron Road',ranks:['Visitor','Recruit','Sentinel','Roadwarden'],first:'The courier’s knight-path',second:'Break the bridge ward'}
};
function guildRank(id){return state.guilds[id]||0}
function completeGuild(id,rank,coins,xp){if(guildRank(id)!==rank-1)return;state.guilds[id]=rank;state.coins+=coins;clue(guilds[id].name+': advanced to '+guilds[id].ranks[rank]+'.');gain(xp,1);save()}
function guildHall(id,message=''){
 const g=guilds[id],rank=guildRank(id);if(g.chapter&&state.chapterNumber<g.chapter)return room(g.room);
 const description=id==='arcane'?'“Knowledge untested is only rumor. We preserve the old arts, and teach those with the patience to understand them.”':'“The roads are not held by steel alone. A warden wins by seeing what others miss.”';
 let content='<div class="card guild-rank"><b>'+esc(g.mentor)+'</b><p>Rank: '+g.ranks[rank]+' · '+Math.max(0,rank-1)+'/2 village missions</p><div class="progressline"><span style="width:'+Math.max(0,rank-1)*50+'%"></span></div></div>';
 if(message)content+='<p role="status">'+esc(message)+'</p>';
 if(!rank)content+='<button class="primary" id="joinGuild">Join the guild</button>';
 else if(rank===1)content+='<button id="guildFirst">'+esc(g.first)+' · 4 crowns, 35 XP</button>';
 else if(rank===2)content+='<button id="guildSecond">'+esc(g.second)+' · 6 crowns, 50 XP</button>';
 else content+='<p>Village assignments completed.</p>';
 content+='<button id="guildBack" class="room-leave">Back to the room</button>';
 roomFrame(g.room,g.name,description,content);
 bind('guildBack',()=>room(g.room));
 if(!rank)bind('joinGuild',()=>{state.guilds[id]=1;clue('Joined the '+g.name+'.');save();guildHall(id,'Welcome, '+g.ranks[1]+'. Your first mission awaits.')});
 if(rank===1)bind('guildFirst',()=>id==='arcane'?alchemyCipher():knightCourier());
 if(rank===2)bind('guildSecond',()=>{if(id==='arcane'?!has('elixir'):state.stage<6)return guildHall(id,id==='arcane'?'Return after brewing the Veilwalk Elixir.':'Return after defeating the Warden at the bridge.');completeGuild(id,3,6,50);guildHall(id,'Your work is recognized. You have attained '+g.ranks[3]+'.')});
}
// Puzzle catalog: the first guild trial is deliberately moderate. The old, harder
// cipher is kept intact as reserved content, not accessible in the opening village.
const ALCHEMY_CIPHERS={
 village:{tier:'moderate',digits:4,range:6,answer:'3254',clues:[
  'The four different dials add up to 14.',
  'The first and third dials add up to 8.',
  'The last dial is twice the second dial.',
  'The third dial is greater than the first.'
 ],hint:'Separate the first-and-third pair from the other two; their combined total is fixed.'},
 late:{tier:'advanced',reservedFor:'later realms / higher guild rank',digits:5,range:9,answer:'86742',clues:[
  'The five different dials add up to 27.',
  'The first plus fifth equals the second plus fourth.',
  'The second multiplied by the fifth is 12.',
  'The third is odd and greater than both its immediate neighbours.',
  'Exactly one adjacent pair differs by 1.',
  'The first is greater than the fourth.'
 ]}
};
function alchemyCipher(message=''){
 const puzzle=ALCHEMY_CIPHERS.village;
 roomFrame('apothecary','The alchemist’s cipher','Liora hands you a sealed case. Its four dials each bear numbers from 1 to 6. No digit repeats. Read the four inscriptions to unlock it.','<div class="card"><ol class="cipher-clues">'+puzzle.clues.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ol></div><label for="cipherCode">Four-digit code</label><input id="cipherCode" inputmode="numeric" maxlength="'+puzzle.digits+'" autocomplete="off" class="guild-input"><p id="cipherStatus" role="status">'+esc(message)+'</p><div class="row"><button id="solveCipher" class="primary">Test the seal</button><button id="cipherHint" class="ghost">Hint</button></div><button id="guildBack" class="room-leave">Return to Liora</button>');
 bind('solveCipher',()=>{if($('cipherCode').value.trim()!==puzzle.answer){$('cipherStatus').textContent='The seal remains closed. Check the inscriptions and try again.';return}completeGuild('arcane',2,4,35);guildHall('arcane','The case opens. Liora promotes you to Adept.')});
 bind('cipherHint',()=>$('cipherStatus').textContent=puzzle.hint);bind('guildBack',()=>guildHall('arcane'))
}
function knightMove(a,b){let x=Math.abs(a[0]-b[0]),y=Math.abs(a[1]-b[1]);return x*y===2}
// Shared illustrated puzzle objects; presentation never changes puzzle geometry or movement rules.
function puzzleIcon(kind,extra=''){return '<span aria-hidden="true" class="puzzle-icon puzzle-icon--'+kind+(extra?' '+extra:'')+'"></span>'}
const KNIGHT_COURIER={size:6,moves:8,start:[1,1],finish:[5,5],runes:[[4,1],[4,3],[5,3]],stones:[[0,0],[1,4],[4,0],[4,4]]};
function knightCourier(route=[KNIGHT_COURIER.start],message=''){
 const k=KNIGHT_COURIER,same=(a,b)=>a[0]===b[0]&&a[1]===b[1],last=route.at(-1);
 let cells='';for(let y=k.size-1;y>=0;y--)for(let x=0;x<k.size;x++){
  const q=[x,y],visited=route.some(p=>same(p,q)),rune=k.runes.some(p=>same(p,q)),stone=k.stones.some(p=>same(p,q));
  const symbol=same(q,last)?'<img src="assets/royal/wn.png" alt="">':same(q,k.finish)?puzzleIcon('chest'):stone?puzzleIcon('pillar'):rune?puzzleIcon('medallion',visited?'puzzle-icon-collected':''):'';
  cells+='<button aria-label="'+String.fromCharCode(97+x)+(y+1)+(stone?' blocked by stone pillar':rune?(visited?' collected medallion':' sapphire medallion'):same(q,k.finish)?' treasure chest':same(q,last)?' knight':'')+'" id="kc-'+x+'-'+y+'" class="sq '+((x+y)%2?'light':'dark')+(rune?' rune-cell':'')+(stone?' blocked-cell':'')+(visited?' visited-cell':'')+'" '+(stone?'disabled':'')+'>'+symbol+'</button>'
 }
 roomFrame('forgeDoor','The courier’s knight-path','Reach the treasure chest in exactly eight knight moves. Collect every sapphire medallion in any order, but land on at least one ordinary square between collections. Avoid stone pillars and never land on the same square twice.','<div class="knight-board knight-six">'+cells+'</div><p role="status">'+esc(message||'Moves: '+(route.length-1)+'/8 · Medallions: '+k.runes.filter(r=>route.some(q=>same(r,q))).length+'/3')+'</p><div class="row"><button id="retryKnight">Restart route</button><button id="guildBack">Return to Garran</button></div>');
 bind('retryKnight',()=>knightCourier());bind('guildBack',()=>guildHall('warden'));
 for(let y=0;y<k.size;y++)for(let x=0;x<k.size;x++)bind('kc-'+x+'-'+y,()=>{
  const q=[x,y];if(k.stones.some(p=>same(p,q))||!knightMove(last,q)||route.some(p=>same(p,q)))return knightCourier(route,'Use a legal knight move to an unvisited, unblocked square.');
  if(k.runes.some(p=>same(p,last))&&k.runes.some(p=>same(p,q)))return knightCourier(route,'Land on at least one ordinary square between medallion collections.');
  const r=[...route,q],all=k.runes.every(t=>r.some(p=>same(p,t)));
  if(r.length===k.moves+1){if(same(q,k.finish)&&all){completeGuild('warden',2,4,35);return guildHall('warden','Courier safely delivered. You are now a Sentinel.')}return knightCourier([k.start],'The route did not meet every condition. Try again.')}
  if(same(q,k.finish))return knightCourier(route,'Enter the exit on your eighth move.');knightCourier(r)
 })
}
// Reserved for later chapters. No advance invitation or map marker in Chapter I.
// Chapter III must supply the meeting visit/location and further missions.
function eligibleForInvitation(){return state.chapterNumber>=3&&state.xp>=500&&state.renown>=5&&!state.secret.invited}
function secretInvitation(first=false){
 if(first){state.secret.invited=true;save()}
 show('<div class="secret-letter"><div class="seal">✦</div><small>PRIVATE CORRESPONDENCE</small><h2>To the bearer of the unbroken flame</h2><p>Your deeds have not gone unnoticed. The roads you opened and the choices you made speak more eloquently than any oath.</p><p>If you would hear what lies beneath the Dominion’s promises, come alone to the Lantern Room beneath the old tollhouse at dusk. Three knocks. No names.</p><p class="letter-signature">In silence, we endure.<br><em>The Lantern Covenant</em></p></div><p>A cloaked emissary leaves the sealed invitation in your hand and slips away.</p><button id="acceptInvite" class="primary">'+(state.secret.accepted?'Keep invitation':'Accept the invitation')+'</button> <button id="deferInvite">Keep for later</button>');
 bind('acceptInvite',()=>{state.secret.accepted=true;clue('The Lantern Covenant invited me to a discreet meeting beneath the old tollhouse. Three knocks at dusk.');save();close()});bind('deferInvite',close)
}
function roomFrame(id,title,description,content){
 const door=entrances[id];
 show('<small class="kicker">ALDERWATCH · INTERIOR</small><h2>'+esc(title)+'</h2><img class="room-scene" src="assets/room-'+door.scene+'.jpg" alt="'+esc(door.label)+' interior"><p>'+esc(description)+'</p>'+content+'<button id="leaveRoom" class="ghost room-leave">Return outside</button>',{viewKey:'room:'+id+':'+title});
 bind('leaveRoom',close);
}
function room(id){
 if(id==='apothecary'){
  roomFrame(id,'Mira’s apothecary','Dried herbs hang above the worktable. Mira has left her notes beside the mortar and pestle.','<div class="stack">'+(!dialogSeen('apothecaryTalk')?'<button id="roomTalk">Speak with Mira</button>':'')+(!discovered('recipe')?'<button id="recipeNotes">Read the alchemy notes</button>':'')+'<button id="arcaneGuild">Visit the Silver Flame</button><button id="restMira">Rest and recover with Mira</button>'+abilityButton('ward','Offer Mira a protective blessing')+abilityButton('oath','Swear to protect the displaced villagers')+abilityButton('verdant','Share knowledge of woodland remedies')+abilityButton('track','Ask Mira about the scout’s trail')+'</div>');
  bind('arcaneGuild',()=>guildHall('arcane'));bind('restMira',()=>{RealmCharacter.restore(state.character,state.xp,true);save();room(id);toast('Health restored.')});bind('useAbility-ward',()=>abilityReward('ward','Mira accepts your blessing. The protection eases the strain of the village’s curses, and she helps restore your vitality.',()=>room(id),()=>{RealmCharacter.restore(state.character,state.xp,true);RealmCharacter.deed(state.character,{morality:1})}));bind('useAbility-track',()=>abilityReward('track','Mira remembers a scout who rested by the fountain and headed toward the old crossing. Your tracking knowledge confirms the signs; the trail is worth investigating.',()=>room(id),()=>{state.renown+=1;RealmCharacter.addGear(state.character,'restorative')}));bind('useAbility-oath',()=>abilityReward('oath','You pledge to safeguard the families displaced by the Dominion. Mira recognizes the old order’s vow and promises to speak on your behalf. The villagers will remember your promise.',()=>room(id),()=>{state.renown+=2;RealmCharacter.deed(state.character,{morality:1,order:2})}));bind('useAbility-verdant',()=>abilityReward('verdant','You identify a naturally growing medicinal plant in Mira’s herb garden. Working with her, you distill two restorative draughts from the leaves without disturbing the grove.',()=>room(id),()=>{RealmCharacter.addGear(state.character,'restorative');RealmCharacter.addGear(state.character,'restorative')}));
  bind('roomTalk',()=>{markDialogue('apothecaryTalk');recordConversation('mira','The Dominion fears what it cannot understand. Moonleaf, Emberdust and Veilwater together reveal concealed magic.');roomFrame(id,'A word with Mira','“The Dominion fears what it cannot understand. Some wards do not yield to force. Moonleaf, Emberdust and Veilwater together reveal concealed magic.”','<button id="roomBack">Back to the apothecary</button>');bind('roomBack',()=>room(id))});
  bind('recipeNotes',()=>{discover('recipe','Mira’s notes: the Veilwalk Elixir uses Moonleaf, Emberdust and Veilwater. Brew it in your bag before approaching the ward.');roomFrame(id,'Alchemy notes','Veilwalk Elixir: crush Moonleaf, mix in Emberdust, then add Veilwater. The journal now records this recipe.','<button id="roomBack">Back to the apothecary</button>');bind('roomBack',()=>room(id))});
 }
 if(id==='market'){
  const stock=[['moonleaf',4],['emberdust',4]].filter(([item])=>!has(item)).map(([item,price])=>[item,RealmCharacter.discount(state.character,price)]);const supplies=['amulet','ring','restorative'].filter(i=>i==='restorative'||!state.character.gear[i]);
  roomFrame(id,'Oren’s provisions','“Even in hard times, a traveler needs supplies. What can I offer you?”','<div class="room-money">Copper crowns: <b>'+state.coins+'</b></div><div class="stack">'+(!discovered('merchantRoad')||state.stage>=2&&!has('fieldnotes')?'<button id="roomTalk">'+(state.stage>=2&&!has('fieldnotes')?'Ask Oren about the couriers':'Ask Oren about the roads')+'</button>':'')+stock.map(([item,price])=>'<button class="shop-item" id="buy-'+item+'" '+(state.coins<price?'disabled':'')+'>'+lootImage(item,'shop-icon')+'<span><b>'+esc(bagItems[item].name)+'</b><small>'+price+' crowns</small></span></button>').join('')+(stock.length?'':'<p>Quest ingredients already acquired.</p>')+supplies.map(i=>'<button class="shop-item" id="shopgear-'+i+'" '+(state.coins<RealmCharacter.discount(state.character,RealmCharacter.ITEMS[i].price)?'disabled':'')+'>'+gearIcon(i,'shop-icon')+'<span><b>'+esc(RealmCharacter.ITEMS[i].name)+'</b><small>'+RealmCharacter.discount(state.character,RealmCharacter.ITEMS[i].price)+' crowns</small></span></button>').join('')+abilityButton('insight','Recite the old ballad of the Covenant')+'</div>');
  bind('roomTalk',()=>{
   if(!discovered('merchantRoad'))discover('merchantRoad','Oren says the forest route is still watched; the bridge is the village’s only safe passage.');
   if(state.stage>=2&&!has('fieldnotes'))return orenInformation(()=>room(id));
   roomFrame(id,'Oren’s warning','“The route through the forest is watched. Learn the courier routes before wandering too far.”','<button id="roomBack">Browse supplies</button>');bind('roomBack',()=>room(id))
  });
  for(const [item,price] of stock)bind('buy-'+item,()=>acquire(item,()=>room(id),{price,title:'Oren’s provisions',returnTo:()=>room(id)}));for(const i of supplies)bind('shopgear-'+i,()=>shopGear(i,()=>room(id)));bind('useAbility-insight',()=>abilityReward('insight','Oren recognizes a verse from the old Covenant ballad, once sung by his family. Your shared knowledge earns his confidence, and he promises to bargain fairly with you.',()=>{if(state.stage>=2&&!has('fieldnotes'))orenInformation(()=>room(id));else room(id)},()=>{state.renown+=1;RealmCharacter.deed(state.character,{morality:1,order:1})}));
 }
 if(id==='forgeDoor'){
  roomFrame(id,'Bram’s forge','An orange glow warms the empty apprentice’s bench. Tools and a half-finished hinge lie where they were abandoned.','<div class="stack">'+(state.stage<7?'<button id="roomTalk">Speak with Bram</button>':'')+(!discovered('bench')?'<button id="inspectBench">Examine the apprentice’s bench</button>':'')+(state.chapterNumber>=2?'<button id="wardenGuild">Visit the Iron Road Wardens</button>':'')+(!has('emberdust')?'<button id="gatherForge">Examine the hearth residue</button>':'')+abilityButton('might','Ease the jammed apprentice’s bench drawer')+(RealmCharacter.hasSkill(state.character,'lore',1)&&!discovered('forgeLore')?'<button id="forgeLore">Interpret the apprentice’s scorched seal · Lore 1</button>':'')+'</div>');
  bind('wardenGuild',()=>guildHall('warden'));bind('useAbility-might',()=>abilityReward('might','You carefully free the jammed drawer beneath the abandoned apprentice’s bench. Its contents are ordinary forge tools, but Bram rewards your help with three copper crowns.',()=>room(id),()=>{state.coins+=3;RealmCharacter.deed(state.character,{morality:1})}));bind('gatherForge',()=>gatherWorld('emberdust',()=>room('forgeDoor')));
  bind('roomTalk',()=>interact('bram'));
  bind('forgeLore',()=>{discover('forgeLore','The sigil at the forge predates the Dominion. Its central mark once represented the duty of protecting travelers, but the new outer markings invert that promise. Someone has deliberately corrupted the old symbols.',15);roomFrame(id,'The forgotten seal','Your study of historical symbols reveals that the Dominion has distorted the old covenant’s protective emblem. The journal records your discovery.','<button id="roomBack">Back to the forge</button>');bind('roomBack',()=>room(id))});
  bind('inspectBench',()=>{discover('bench','The apprentice’s bench bears a scorched Dominion seal. Bram’s apprentice left in a hurry.');roomFrame(id,'The apprentice’s bench','The hinge bears a strange mark, as if a blade had been heated with unnatural fire. Someone left in a hurry.','<button id="roomBack">Back to the forge</button>');bind('roomBack',()=>room(id))});
 }
 if(id==='cottage'){
  roomFrame(id,'The weaver’s cottage','The room is quiet. A note rests next to six little keepsake boxes.','<div class="stack">'+(!discovered('weaverNote')&&!discovered('keepsake')?'<button id="readNote">Read the weaver’s note</button>':'')+(!discovered('keepsake')?'<button id="chests">Investigate the six keepsake boxes</button>':'<p>The recovered keepsake is in your satchel.</p>')+'</div>');
  bind('readNote',()=>{discover('weaverNote','The weaver hid a small gift before leaving Alderwatch. Two of the six keepsake boxes hold halves of a token. Exactly three inscriptions are true.');roomFrame(id,'A note from the weaver','“I left a gift in two halves, hidden in two of these six boxes. Exactly three inscriptions are true. Identify both boxes; mistakes will not destroy the keepsake.”','<button id="roomBack">Back to the cottage</button>');bind('roomBack',()=>room(id))});
  bind('chests',()=>cottagePuzzle());
 }
}
const COTTAGE_INSCRIPTIONS=[
 ['Copper','At least one of Ash and Silver holds a half.'],
 ['Oak','Neither Iron nor Ash holds a half.'],
 ['Silver','Exactly one of Copper and Oak holds a half.'],
 ['Iron','Ash and Oak either both hold halves or both are empty.'],
 ['Ash','Iron and Copper either both hold halves or both are empty.'],
 ['Glass','Silver and Ash either both hold halves or both are empty.']
];
function cottagePuzzle(message='',selected=[]){
 markDialogue('cottageTrial');
 if(discovered('keepsake'))return room('cottage');
 roomFrame('cottage','The weaver’s keepsake','Two of six boxes hold the halves of a woven token. Exactly three of the six inscriptions are true. Which two boxes should you open?','<div class="stack">'+COTTAGE_INSCRIPTIONS.map(([name,line])=>'<button class="chest-choice '+(selected.includes(name)?'selected':'')+'" id="chest-'+name+'" aria-pressed="'+selected.includes(name)+'"><b>'+name+(selected.includes(name)?' ✓':'')+'</b><span>'+esc(line)+'</span></button>').join('')+'</div><p id="chestStatus" role="status">'+esc(message||selected.length+'/2 boxes selected')+'</p><button id="openChests" class="primary" '+(selected.length!==2?'disabled':'')+'>Open selected boxes</button><button id="roomBack">Back to the cottage</button>');
 bind('roomBack',()=>room('cottage'));
 function refreshSelection(status=''){
  const p=$('dialog'),scroll=p.scrollTop;
  for(const [name,line] of COTTAGE_INSCRIPTIONS){
   const button=$('chest-'+name),active=selected.includes(name);
   button.className='chest-choice '+(active?'selected':'');
   button.setAttribute('aria-pressed',String(active));
   button.innerHTML='<b>'+name+(active?' ✓':'')+'</b><span>'+esc(line)+'</span>';
  }
  $('chestStatus').textContent=status||selected.length+'/2 boxes selected';$('openChests').disabled=selected.length!==2;
  p.scrollTop=scroll;
 }
 for(const [name] of COTTAGE_INSCRIPTIONS)bind('chest-'+name,()=>{selected=selected.includes(name)?selected.filter(x=>x!==name):selected.length<2?[...selected,name]:[selected[0],name];refreshSelection()});
 bind('openChests',()=>{if(selected.length!==2)return;if(!selected.includes('Silver')||!selected.includes('Ash'))return refreshSelection('The latches remain sealed. Exactly three inscriptions must hold true for your proposed pair.');
  acquire('cottageSeal',()=>{state.coins+=6;discover('keepsake','The weaver’s keepsake was recovered. You earned six copper crowns.',20);room('cottage')},{title:'The keepsake boxes open'})
 })
}
const ELIXIR_LORE='The Dominion’s three clerics keep a wall of living fire across the bridge using a bronze ritual brazier. They patrol and guard the eastern side; the flames separate them from the western approach. Veilwalk Elixir is not a healing potion: pour it into the burning bowl and its flame will turn blue, revealing the Watchfires pattern. Moonleaf grows in the fountain’s shade; Emberdust is near Bram’s forge; Sel hid Veilwater in a stone cache by the bridge; the Alley route code opens its latch. Collect all three, brew the elixir in your satchel, then approach the brazier.';
function activeMainQuest(){
 const stageNo=state.stage;
 const texts=[
  ['Bram · Blacksmith','Alderwatch is under the Dominion’s shadow. Bram has asked for help finding his missing apprentice.','Speak with Bram in the village or at his forge.'],
  ['Bram · Blacksmith','His apprentice disappeared after a cloaked messenger quietly passed through Alderwatch. A fallen sigil may reveal a clue.','Find the broken sigil on the pavement beside the fountain.'],
  ['Elara · Scout','The sigil may belong to the Dominion, whose movements are concealed. Elara intercepted a coded courier ledger.','Bring the sigil to Elara and decipher the courier ledger.'],
  ['Elara & Mira','Bram’s apprentice was taken beyond the bridge. Three Dominion clerics keep its ward burning in a bronze ritual brazier. The elixir will expose its concealed pattern.','Gather Moonleaf from the fountain’s plants and Emberdust from the forge. Use Sel’s route code to open the stone cache beneath the bridge parapet and retrieve Veilwater. Then brew the elixir in your satchel.'],
  ['Elara · Scout','The bronze brazier sustains a wall of flame across the bridge. Three clerics guard the far side. From this side, pour the elixir into the bowl to reveal the guardian pattern.','Approach the ritual brazier, pour the elixir into the flame, and solve the Watchfires.'],
  ['Elara · Scout','The Watchfires ward is broken; the chief cleric, High Warden, challenges you to a binding contest of strategy. Victory releases the apprentice and forces the three clerics to retreat.','Cross the now-open bridge to confront the High Warden and find the forced checkmate. You can retry if needed.'],
  ['Bram · Blacksmith','The Warden has fallen, the bridge is open, and the apprentice is free.','Return to Bram and tell him the apprentice is safe.'],
  ['Bram · Blacksmith','Alderwatch’s first passage is liberated and Bram’s apprentice has been rescued.','Chapter complete. Explore the village, finish optional guild missions or review your journal.']
 ];
 if(stageNo===3&&['moonleaf','emberdust','veilwater'].every(has))texts[3][2]='All three ingredients are in your satchel. Brew the Veilwalk Elixir, then pour it into the bridge brazier.';
 if(stageNo===4&&wardActivated())texts[4]=['Elara · Scout','The elixir has been poured into the bronze brazier. Its blue flame reveals the Watchfires pattern.','Return to the brazier and solve the Watchfires guardian arrangement.'];
 return texts[stageNo]||texts[0]
}
function bramDialogue(){
 if(state.stage===0){
  const accept=()=>{clue('Bram’s apprentice disappeared after a Dominion messenger passed through. Elara saw a broken sigil beside the fountain.');gain(25,1);if(has('sigil'))clue('Bram recognized the fragment you had already found. Take it to Elara.');stage(1);close()};
  const options=[[has('sigil')?'Show the fragment and offer to investigate.':'I will investigate.',accept]];
  if(!dialogSeen('dominionLore'))options.push(['What is the Dominion?',()=>{markDialogue('dominionLore');clue('The Veiled Dominion rules through fear and coerced obedience.');dialog('bram','They call fear devotion and demand obedience in the name of peace. Those who challenge them are made to disappear. We have learned to keep our voices low.',[['I will investigate.',accept],['I need time to think.',close]])}]);
  options.push(['Not now',close]);
  return dialog('bram','You came at the right moment, wanderer. My apprentice vanished after a cloaked messenger left this village. '+(has('sigil')?'You have already recovered the broken sigil Elara saw. Show it to her; she can tell you more. Will you help us?':'Elara saw a broken sigil by the fountain, but the Dominion’s patrols watch the roads. Will you help us find him?'),options)
 }
 if(state.stage===6)return dialog('bram','You broke the ward! My apprentice is safe and the bridge is open. Word will travel beyond Alderwatch tonight. Take this fragment of the Covenant; it belongs with someone who understands what hope costs.',[['Accept the relic',()=>acquire('echo',()=>{gain(120,3);state.chapterDone=true;stage(7);showComplete()},{title:'Covenant reward'})]]);
 if(state.stage===7)return dialog('bram','We still have much to rebuild, but you gave my apprentice back his life. Alderwatch will remember.',[['Farewell',close]]);
 return dialog('bram',activeMainQuest()[1]+' '+activeMainQuest()[2],[['I understand.',close]])
}
function elaraDialogue(){
 if(state.stage<2)return dialog('elara','Bram is looking for help. He believes a broken sigil is connected to his missing apprentice. Find him and recover the sigil first.',[['I’ll investigate.',close]]);
 if(state.stage===2){
  const options=[['Decipher the courier ledger',showRiddle]];
  if(!dialogSeen('courierWitness'))options.push(['What did you see?',()=>{markDialogue('courierWitness');clue('Elara intercepted four couriers’ coded route ledger. The cipher conceals the destination of an ingredient needed to reveal the ward.');dialog('elara','Four couriers traveled separate routes with deliberately mixed cargo. Their ledger is all we have. If you untangle the assignments, we can discover where the missing ingredient was hidden.',[['Read the ledger',showRiddle],['Later',close]])}]);
  options.push(['Later',close]);return dialog('elara','This sigil is a lock, not a crest. It matches the runes etched into the bridge’s ritual brazier. The Dominion uses it to sustain a magical ward, with three clerics bound to their posts. I intercepted the Dominion’s courier ledger. We need to decipher it to learn what the couriers carried and where.',options)
 }
 if(state.stage===3)return dialog('elara','The ledger reveals how to recover the final ingredient. '+ELIXIR_LORE,[['I’ll gather the ingredients.',close]]);
 if(state.stage===4)return dialog('elara','The three clerics patrol beyond the wall of flame. The fire separates them from this side of the bridge; you can reach the bowl from the western approach. '+(wardActivated()?'The flame is already blue; solve the Watchfires pattern.':'Pour the elixir into the bronze bowl, not onto the ground. The blue flame will reveal the Watchfires.')+' The journal has your next step.',[['I’m ready.',close]]);
 if(state.stage===5)return dialog('elara','The magical seal is gone, but the Warden will not let the apprentice pass. Defeat the Warden in the chess encounter. A tactical setback is not the end; try again if you need to.',[['I’ll face the Warden.',close]]);
 return dialog('elara','The ward has fallen and the apprentice is safe. Bram will be waiting for your news.',[['Farewell',close]])
}
function orenInformation(returnTo=close){
 if(has('fieldnotes'))return dialog('oren','I have already told you what I learned. Keep those observations safe.',[['Thank you',returnTo]]);
 const receive=(paid=false,effect=null)=>acquire('fieldnotes',()=>{if(effect)effect();clue('Oren’s courier notes: Oren took the Highroad, and the Forest courier carried Moonleaf.');markDialogue('orenConfidence');RealmCharacter.deed(state.character,{morality:1,order:1});returnTo()},{price:paid?3:0,title:paid?'Oren accepts your offer':'Oren shares his confidence',actionLabel:paid?'Compensate Oren & accept notes':'Keep the notes',returnTo});
 const options=[];
 if(state.character.classId==='envoy'&&state.character.used.includes('insight'))options.push(['Remind Oren of our confidential agreement',()=>receive(false)]);
 if(state.character.classId==='paladin'&&state.character.used.includes('oath'))options.push(['Invoke your vow to protect the villagers',()=>receive(false)]);
 if(RealmCharacter.CLASSES[state.character.classId].ability==='insight'&&!state.character.used.includes('insight'))options.push(['[Insight] Promise Oren discretion',()=>abilityReward('insight','You read his concern for his family and explain how you will keep his identity confidential. Oren agrees to share his observations.',()=>receive(false),()=>RealmCharacter.deed(state.character,{morality:1,order:1}))]);
 if(has('sigil'))options.push(['Show the sigil and promise to protect his identity',()=>{dialog('oren','You carry the sigil. That is proof enough that you are investigating the Dominion. Keep my name out of this, and take the observations I made in secret.',[['I give you my word.',()=>receive(false)],['Leave for now',returnTo]])}]);
 if(state.coins>=3)options.push(['Offer three crowns for the risk he is taking',()=>{dialog('oren','Three crowns will help my family if speaking puts us in danger. I will part with my observations, but do not reveal where they came from.',[['Agree and accept the notes',()=>receive(true)],['Reconsider',()=>orenInformation(returnTo)]])}]);
 if(!dialogSeen('orenPressed'))options.push(['Press him to tell you what he knows',()=>{markDialogue('orenPressed');RealmCharacter.deed(state.character,{morality:-1,order:-1});dialog('oren','I have a family to protect. Your threats will not persuade me. Show me you can be trusted, or leave my shop.',[['Apologize and try a different approach',()=>orenInformation(returnTo)],['Leave for now',returnTo]])}]);
 const c=state.character;
 if(c.morality>=2)options.push(['[Good] Offer to safeguard his family',()=>{dialog('oren','Your concern for my family means more than money. I will trust you with what I know.',[['Accept his confidence',()=>receive(false,()=>{state.renown+=1})],['Reconsider',()=>orenInformation(returnTo)]])}]);
 if(c.order>=2)options.push(['[Lawful] Give a binding promise of discretion',()=>receive(false,()=>RealmCharacter.deed(c,{order:1}))]);
 if(c.order<=-2)options.push(['[Chaotic] Keep his name out of the official ledger',()=>receive(false,()=>RealmCharacter.deed(c,{order:-2}))]);
 if(c.morality<=-2)options.push(['[Ruthless] Demand information in exchange for protection',()=>receive(false,()=>{state.renown=Math.max(0,state.renown-1);RealmCharacter.deed(c,{morality:-2})})]);
 options.push(['Leave for now',returnTo]);
 return dialog('oren','I have watched the Dominion’s couriers, but speaking openly could endanger my family. I wrote down what I saw and have kept the notes out of sight. Why should I trust you?',options)
}
function gatherWorld(id,returnTo=close){
 if(!worldSource(id))return returnTo();if(id==='veilwater')return showBridgeCache();if(has(id))return returnTo();
 if(id==='sigil')return acquire(id,()=>{
  clue('A strange broken fragment was recovered beside the fountain.');gain(15);
  if(state.stage===1){clue('Bram believes Elara can recognize the fragment.');stage(2)}
  returnTo()
 },{title:'Fragment on the cobblestones',allowLeave:true,description:state.stage===0?'A damaged piece of metal glints between two cobblestones. Someone must have dropped it.':null,returnTo});
 if(id==='moonleaf'){
 const harvest=()=>acquire(id,()=>{clue('Moonleaf grows naturally in the fountain’s shade.');returnTo();if(state.stage===3&&['moonleaf','emberdust','veilwater'].every(has))toast('All ingredients collected. Open Bag to brew the elixir.')},{title:'Fountain herb',actionLabel:'Harvest a few leaves',allowLeave:true,returnTo});
 if(['track','verdant'].includes(RealmCharacter.CLASSES[state.character.classId].ability)&&!state.character.used.includes(RealmCharacter.CLASSES[state.character.classId].ability)){show('<h2>Fountain garden</h2><div class="loot-art">'+lootImage('moonleaf')+'</div><p>The silvery leaves grow in the fountain’s shade. Faint tracks cross the wet stone, and medicinal plants thrive along the edge.</p>'+abilityButton('track','Follow the scout’s tracks')+abilityButton('verdant','Commune with the medicinal plants')+'<button id="harvestNormal" class="primary">Harvest Moonleaf</button><button id="leaveGarden">Leave</button>');bind('harvestNormal',harvest);bind('leaveGarden',returnTo);bind('useAbility-track',()=>abilityReward('track','The faint bootprints reveal that a scout paused by the fountain before heading toward the crossing. You record the trail and gather a few ordinary medicinal leaves from beside the path.',harvest,()=>{state.renown+=1;RealmCharacter.addGear(state.character,'restorative')}));bind('useAbility-verdant',()=>abilityReward('verdant','The spring still carries a trace of the ancient natural magic. You separate two portions of the existing medicinal plants and prepare two restorative draughts, leaving the roots intact.',harvest,()=>{RealmCharacter.addGear(state.character,'restorative');RealmCharacter.addGear(state.character,'restorative')}));return}
 return harvest()
}
 if(id==='emberdust')return acquire(id,()=>{clue('Enchanted residue can be gathered from Bram’s forge.');returnTo();if(state.stage===3&&['moonleaf','emberdust','veilwater'].every(has))toast('All ingredients collected. Open Bag to brew the elixir.')},{title:'Glowing forge residue',actionLabel:'Gather some residue',allowLeave:true,returnTo});
 if(id==='veilwater')return showBridgeCache();
}
function showBridgeCache(){
 if(has('veilwater')&&!(RealmCharacter.CLASSES[state.character.classId].ability==='lock'&&!state.character.used.includes('lock')))return toast('The cache is empty.');
 const knows=state.stage>=3;
 show('<small class="kicker">BENEATH THE BRIDGE PARAPET</small><h2>Hidden stone cache</h2><div class="cache-view"><img src="assets/bridge-cache.webp" alt="Old stonework near the bridge"><img class="cache-hatch" src="assets/item-cache.webp" alt="Carved stone hatch"></div><p>A narrow stone hatch in the bridge deck conceals a small compartment beneath the parapet. Its latch bears four carved route marks.</p>'+ (has('veilwater')?'<p>The compartment is empty, but you may examine the latch.</p>':knows?'<p>The deciphered courier ledger identifies Sel’s route code. You can open the latch without damaging it.</p><button id="openCache" class="primary">Use the courier route code</button>':'<p>The latch will not open. You need to discover the route code before trying again.</p>')+abilityButton('lock','Examine the courier latch')+'<button id="leaveCache" class="ghost room-leave">Return to the bridge</button>');
 bind('leaveCache',close);bind('useAbility-lock',()=>abilityReward('lock','The latch uses the four route symbols rather than a key. Reading its wear confirms that the mechanism is operated by the courier’s code; the ledger must still be deciphered.',showBridgeCache));if(knows&&!has('veilwater'))bind('openCache',()=>acquire('veilwater',()=>{clue('Sel’s stone cache was opened using the courier route code. The Veilwater was inside.');close();if(['moonleaf','emberdust','veilwater'].every(has))toast('All ingredients collected. Open Bag to brew the elixir.')},{title:'Inside the courier’s cache',allowLeave:true,returnTo:showBridgeCache,actionLabel:'Take the sealed vial'}))
}
function interact(id){
 if(entrances[id]){if(!overlayOpen)return room(id);return}
 if(id==='bram')return bramDialogue();
 if(id==='elara')return elaraDialogue();
 if(id==='oren'){
  if(state.stage>=2&&!has('fieldnotes'))return orenInformation();
  const key='orenMoonleaf',line='The Dominion seized our trade routes. One route led through the forest; the courier there carried Moonleaf. Elara’s ledger may tell you the rest.';
  return dialog(id,dialogSeen(key)?'I have told you what I know of the forest route. My shop has provisions if you need them.':line,dialogSeen(key)?[['Farewell',close]]:[['Remember this',()=>{markDialogue(key);clue('Oren confirms the forest courier carried Moonleaf.');close()}],['Leave',close]])
 }
 if(id==='mira'){
  const key='miraMoonleaf',line='Moonleaf grows where the sun cannot reach; my old fountain shelters a few leaves. Keep Veilwater separate until the elixir is brewed. The potion reveals concealed enchantments; it is not for healing.';
  return dialog(id,dialogSeen(key)?(state.stage===3?'The three ingredients form the Veilwalk Elixir. The recipe is in your satchel once you collect them.':'The apothecary is always open to you.'):line,dialogSeen(key)?[['Farewell',close]]:[['Remember this',()=>{markDialogue(key);clue('Mira says Moonleaf grows in the fountain’s shade. The Veilwalk Elixir reveals concealed enchantments.');close()}],['Leave',close]])
 }
 if(worldSource(id)&&targetAvailable(id))return gatherWorld(id);
 if(id==='ward')return showBridgeWard();
 if(bridgeClerics.some(g=>g.id===id)){if(wardBlocks())return showBridgeWard();if(state.stage!==5)return close();return showGuardChallenge(id)}
}
function showGuardChallenge(id){
 if(id!=='chief'){show('<small class="kicker">THE VEILED DOMINION</small><h2>'+esc(pointLabel(id))+'</h2><div class="bridge-ritual-art"><img src="assets/ward-acolyte.webp" alt="Dominion acolyte"></div><p>“The flame is broken, but our Warden has not yielded. He will bind your fate to the board!”</p><button class="primary" id="backFromGuard">Step away</button>');bind('backFromGuard',close);return}
 show('<small class="kicker">THE VEILED DOMINION</small><h2>High Warden Malrec</h2><div class="bridge-ritual-art"><img src="assets/ward-cleric.webp" alt="High Warden"></div><p>“You shattered our Watchfires, wanderer. Now prove your reasoning against mine. Defeat me in the ancient contest, and my followers will withdraw.”</p><button class="primary" id="challengeWarden">Accept the chess challenge</button><button class="ghost room-leave" id="guardLater">Return later</button>');bind('challengeWarden',()=>showEncounter(true));bind('guardLater',close)
}
function showBridgeWard(){
 const activated=wardActivated(),free=state.stage>=6,ready=state.stage===4&&has('elixir')&&!activated;
 const intro=free?'The blue flame burns quietly. The clerics have retreated, their oath broken; the passage is free.':activated?(state.stage===5?'The brazier’s spell has shattered. The wall of flame has disappeared. Cross the bridge and confront the High Warden on the other side.':'The barrier has turned sapphire blue. The concealed Watchfires pattern hangs above the bowl; solve it to extinguish the wall and cross the bridge. It remains revealed even if you leave.'):state.stage<3?'A wall of orange fire stretches across the full width of the bridge. Three hostile clerics patrol behind it. A bronze bowl of enchanted flame stands at the barrier; ancient runes circle its rim. You can inspect it but do not yet know how to undo its spell.':'The bronze bowl feeds a wall of fire across the full bridge. Three clerics pace on the far side, shouting threats, but the wall separates them from your side. Elara explained that the Veilwalk Elixir must be poured into this fire.';
 const image=activated?'ward-brazier-lit':'ward-brazier';
 show('<small class="kicker">THE SEALED BRIDGE</small><h2>'+(free?'The liberated bridge':activated?'The sapphire flame':'The ritual brazier')+'</h2><div class="bridge-ritual-art"><img class="ritual-brazier" src="assets/'+image+'.webp" alt="Bronze ritual bowl with '+(activated?'blue':'orange')+' flame">'+(!free?'<img class="ritual-guard" src="assets/ward-cleric.webp" alt="High Warden">':'')+(ready?'<img class="ritual-vial" src="'+itemArt('elixir')+'" alt="Veilwalk Elixir">':'')+'</div><p>'+esc(intro)+'</p>'+abilityButton('arcane','Detect arcana in the flame')+(ready?'<button id="useElixir" class="primary">Pour Veilwalk Elixir into the flame</button>':state.stage===4&&activated?'<button id="revealWatchfires" class="primary">Examine the Watchfires pattern</button>':state.stage===5?'<button id="approachWarden" class="primary">Approach the High Warden</button>':'')+'<button class="ghost room-leave" id="wardLater">'+(free?'Return to Alderwatch':'Return later')+'</button>');
 bind('wardLater',close);bind('useAbility-arcane',()=>abilityReward('arcane','The enchantment is anchored to a circle of ancient marks around the bronze bowl. The ward responds to revelation magic, not force. Elara’s quest and the Watchfires must still be solved.',showBridgeWard));
 if(ready)bind('useElixir',()=>{if(wardActivated()||!has('elixir'))return;discover('wardRevealed','The Veilwalk Elixir was poured into the bridge brazier. The sapphire flame exposed the Watchfires pattern; the draught has been spent.',0);resetBridgeBarks();refresh();drawBridgeProps();showBridgeWard()});
 if(state.stage===4&&activated)bind('revealWatchfires',showWatchfire);
 if(state.stage===5)bind('approachWarden',()=>{close();goTo('chief')});
}
function showRiddle(){let courier='',route='';show('<small class="kicker">CODED COURIER LEDGER · ORIGINAL LOGIC TRIAL</small><h2>Echoes of the four roads</h2><p>Four couriers carried one different ingredient along one different route. Identify who carried the Veilwater and which route they took.</p><div class="card"><b class="badge">RECOVERED CLUES</b><p>1. Mira took neither the River nor the Highroad.</p><p>2. The Forest courier carried Moonleaf.</p><p>3. Oren took the Highroad.</p><p>4. Sel did not take the Forest or carry Emberdust.</p><p>5. Bren carried the Amberseal.</p><p>6. The Alley courier carried neither Emberdust nor the Amberseal.</p></div><div class="card"><b>Couriers</b><div class="row" id="couriers">'+['Mira','Oren','Sel','Bren'].map(n=>'<button class="small-button ghost" data-value="'+n+'">'+n+'</button>').join('')+'</div><b>Routes</b><div class="row" id="routes">'+['River','Forest','Highroad','Alley'].map(n=>'<button class="small-button ghost" data-value="'+n+'">'+n+'</button>').join('')+'</div></div><div class="result" id="riddleStatus" role="status"></div><button class="primary" id="checkRiddle" disabled>Submit deduction</button> <button class="ghost" id="riddleHint">Hint</button>');
 const select=(container,set)=>$(container).querySelectorAll('button').forEach(b=>b.onclick=()=>{set(b.dataset.value);$(container).querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));$('checkRiddle').disabled=!courier||!route});
 select('couriers',v=>courier=v);select('routes',v=>route=v);bind('riddleHint',()=>$('riddleStatus').textContent='Start with Bren’s Amberseal: it cannot travel either the Forest or the Alley.');bind('checkRiddle',()=>{if(courier==='Sel'&&route==='Alley'){clue('The courier ledger reveals Sel carried Veilwater through the Alley. Sel stored it in a stone cache beneath the bridge parapet. The route code is the latch key.');clue(ELIXIR_LORE);gain(40,1);stage(3);dialog('elara','You cracked the ledger! Sel carried the Veilwater. '+ELIXIR_LORE,[['I’ll gather the ingredients.',close]])}else{state.riddleTries++;save();$('riddleStatus').textContent='That combination contradicts at least one clue. Try again.'}})
}
function itemInformation(id){
 if(id==='fieldnotes')return '<div class="note-page"><small>OREN’S PRIVATE OBSERVATIONS</small><h3>The courier routes</h3><p>I took the Highroad myself. I was told to keep my cargo route separate from the others.</p><p>The courier who traveled through the forest carried Moonleaf. I saw the silver-green leaves in his satchel.</p><p class="note-sig">Oren</p></div><p>'+ (state.stage<3?'Keep these clues for Elara’s coded courier ledger.':'The ledger has been deciphered. These notes remain in your satchel as a record.')+'</p>';
 return '';
}
function showItem(id){
 if(!has(id)||id==='elixir'&&wardActivated())return showBag();
 show('<div class="loot-reveal"><small class="kicker">YOUR SATCHEL</small><div class="loot-art">'+lootImage(id)+'</div><h2>'+esc(bagItems[id].name)+'</h2><p>'+esc(id==='sigil'&&state.stage===0?'A damaged fragment of metal. Its stamped mark is unfamiliar.':bagItems[id].desc)+'</p>'+itemInformation(id)+'<button class="primary" id="backBag">Back to satchel</button></div>');
 bind('backBag',showBag)
}
function showBag(){
 const need=['moonleaf','emberdust','veilwater'],ready=need.every(has),items=state.bag.filter(id=>bagItems[id]&&!(id==='elixir'&&wardActivated()));
 let recipe='';
 if(state.stage>=3||discovered('recipe'))recipe='<div class="card recipe"><h3>Veilwalk Elixir</h3><p>Pour into the bronze ritual brazier to expose its ward.</p><div class="recipe-items">'+need.map(id=>'<div class="recipe-part '+(has(id)?'owned':'')+'">'+lootImage(id,'recipe-icon')+'<span>'+esc(bagItems[id].name)+'</span><b>'+(has(id)?'✓':'○')+'</b></div>').join('')+'</div>'+(wardActivated()?'<p class="gold">Used · poured into the bridge brazier</p>':has('elixir')?'<p class="gold">Brewed · in your satchel</p>':state.stage===3?'<button id="brew" class="primary" '+(!ready?'disabled':'')+'>Brew elixir</button>':'<p>You can collect ingredients while exploring. Elara will explain the recipe.</p>')+'</div>';
 show('<small class="kicker">'+esc(RealmCharacter.className(state.character.classId).toUpperCase())+' · INVENTORY</small><h2>Your satchel</h2><div class="room-money">Copper crowns: <b>'+state.coins+'</b></div>'+(items.length?'<div class="inventory illustrated">'+items.map(id=>'<button class="item" id="bag-'+id+'">'+lootImage(id,'inventory-icon')+'<b>'+esc(bagItems[id].name)+'</b></button>').join('')+'</div>':'<p>No quest items yet.</p>')+recipe+'<h3>Gear & supplies</h3><div class="equipment-grid">'+Object.entries(state.character.gear).filter(([id,q])=>q>0).map(([id,q])=>'<button id="bagGear-'+id+'">'+gearIcon(id)+'<b>'+esc(RealmCharacter.ITEMS[id].name)+'</b><small>'+(id==='restorative'?'× '+q:Object.values(state.character.equipped).includes(id)?'Equipped':'')+'</small></button>').join('')+'</div>');
 for(const id of items)bind('bag-'+id,()=>showItem(id));for(const [id,q] of Object.entries(state.character.gear))if(q>0)bind('bagGear-'+id,()=>showGearDetail(id,showBag));
 bind('brew',()=>{if(ready&&state.stage===3&&!has('elixir'))acquire('elixir',()=>{gain(30);clue('The Veilwalk Elixir has been brewed. Pour it into the ritual brazier at the bridge.');stage(4);close()},{title:'Alchemy complete'})})
}
function journalTabs(tab){return '<div class="journal-tabs">'+[['quests','Quests'],['knowledge','Knowledge'],['conversations','Discussions']].map(([k,label])=>'<button id="journal-'+k+'" class="'+(tab===k?'selected':'ghost')+'">'+label+'</button>').join('')+'</div>'}
const journalCard=(title,who,issue,next,status='Active')=>'<article class="card quest-card"><small class="badge">'+esc(status)+'</small><h3>'+esc(title)+'</h3><small>'+esc(who)+'</small><p>'+esc(issue)+'</p>'+(next?'<div class="next-step"><b>Next step</b><p>'+esc(next)+'</p></div>':'')+'</article>';
function questJournal(){
 const q=activeMainQuest(),guildCards=[];
 for(const id of Object.keys(guilds)){
  const rank=guildRank(id),g=guilds[id];if(!rank)continue;if(g.chapter&&state.chapterNumber<g.chapter){guildCards.push(journalCard(g.name,g.ranks[rank],'Your previously earned rank is kept. The guild resumes in Chapter II.','','Later chapter'));continue}
  const next=rank===1?g.first+' — return to '+g.mentor.split(',')[0]+'.':rank===2?(id==='arcane'?'Brew the Veilwalk Elixir, then return to Liora.':'Defeat the Warden at the bridge, then return to Garran.'):'';
  guildCards.push(journalCard(g.name,g.mentor+' · '+g.ranks[rank],rank===3?'The village guild assignments are complete.':'Earn the next rank by completing your current guild mission.',next,rank===3?'Completed':'Guild quest'))
 }
 let extra='';
 if(discovered('weaverNote')||discovered('keepsake')||dialogSeen('cottageTrial')){
  extra+=journalCard('The weaver’s keepsake','Weaver’s cottage',discovered('keepsake')?'You recovered the woven token and six crowns.':'The weaver left two token halves concealed in six boxes. Exactly three inscriptions are true.',discovered('keepsake')?'':'Return to the cottage and deduce which two boxes contain the token halves.',discovered('keepsake')?'Completed':'Side quest')
 }
 return journalCard('The missing apprentice',q[0],q[1],q[2],state.chapterDone?'Completed':'Main quest')+guildCards.join('')+extra+(state.secret.invited?'<button id="secretLetter">Read sealed invitation</button>':'')
}
function showJournal(tab='quests'){
 if(!['quests','knowledge','conversations'].includes(tab))tab='quests';
 let body=tab==='quests'?questJournal():tab==='knowledge'?(state.clues.length?state.clues.map(c=>'<div class="card knowledge-note">'+esc(c)+'</div>').join(''):'<p>No discoveries yet.</p>'):(Object.entries(state.conversations).length?Object.entries(state.conversations).map(([id,c])=>'<article class="card conversation"><b>'+esc(points[id]?.label||id)+'</b><p>'+esc(c.line)+'</p></article>').join(''):'<p>Important discussions appear here as you speak with the villagers.</p>');
 if(tab==='knowledge'&&state.stage>=3&&!state.clues.includes(ELIXIR_LORE))body='<div class="card knowledge-note"><h3>Veilwalk Elixir</h3>'+esc(ELIXIR_LORE)+'</div>'+body;
 if(tab==='conversations'&&state.stage>0)body='<div class="card"><h3>Current quest recap</h3><p>'+esc(activeMainQuest()[1])+'</p><b>Next: '+esc(activeMainQuest()[2])+'</b></div>'+body;
 show('<small class="kicker">CHAPTER I · FALL OF THE VEILED THRONE</small><h2>Journey journal</h2>'+journalTabs(tab)+body+'<button class="primary room-leave" id="journalClose">Return to village</button>',{viewKey:'journal:'+tab});
 for(const k of ['quests','knowledge','conversations'])bind('journal-'+k,()=>showJournal(k));bind('journalClose',close);if(state.secret.invited)bind('secretLetter',()=>secretInvitation())
}
function saveDate(s){try{return s?new Date(s).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Not saved yet'}catch{return s||'Not saved yet'}}
function saveSummary(q){return (q.character?.name||'Wanderer')+' · '+RealmCharacter.className(q.character?.classId)+' · Level '+(1+Math.floor(q.xp/100))+' · '+q.xp+' XP · Chapter '+q.chapterNumber+' · '+objectives[q.stage]}
function saveRow(record,action,id){return '<button class="save-row" id="'+id+'"><span><b>'+esc(saveDate(record.at))+'</b><small>'+esc(saveSummary(record.state))+'</small></span><strong>'+action+'</strong></button>'}
function addManualSave(replaceId=null){
 const rec=AdventureSaves.create(snapshot(),replaceId||undefined),next=AdventureSaves.clone(saveBook);
 if(replaceId)next.slots=next.slots.filter(x=>x.id!==replaceId);
 next.slots.unshift(rec);
 if(next.slots.length>200||!persistBook(next)){toast('Unable to write the save. Export a backup or free device storage.');return false}
 save();showSaveSlots('Game saved.');return true
}
function showSaveSlots(message=''){
 if(typeof message!=='string')message='';
 show('<small class="kicker">LOCAL GAME SAVES</small><h2>Save game</h2><p>Autosave: '+esc(saveDate(state.savedAt))+'</p>'+(message?'<p class="gold" role="status">'+esc(message)+'</p>':'')+'<button class="primary room-leave" id="newSave">Create new save</button>'+(saveBook.slots.length?'<h3 class="save-heading">Manual saves</h3><div class="stack">'+saveBook.slots.map((r,i)=>saveRow(r,'Replace','replace-'+i)).join('')+'</div>':'')+'<button class="ghost room-leave" id="saveBack">Back to menu</button>');
 bind('newSave',()=>addManualSave());bind('saveBack',showMenu);
 saveBook.slots.forEach((r,i)=>bind('replace-'+i,()=>{show('<h2>Replace this save?</h2><p>'+esc(saveDate(r.at))+' · '+esc(saveSummary(r.state))+'</p><p>This replaces only this manual save.</p><div class="row"><button id="cancelReplace">Cancel</button><button class="primary" id="confirmReplace">Replace save</button></div>');bind('cancelReplace',showSaveSlots);bind('confirmReplace',()=>addManualSave(r.id))}))
}
function applyLoaded(q,importBook=null){
 const sanitized=AdventureSaves.state(q,fresh());if(!sanitized){toast('Invalid save. Your current game is unchanged.');return false}
 let book=AdventureSaves.clone(saveBook);
 if(importBook){
  let imported=AdventureSaves.clone(importBook);
  if(imported.previous)imported.slots.push(imported.previous); 
  book=AdventureSaves.merge(book,imported)
 }
 if(book.slots.length>200){toast('Too many saves to merge. Your current game was not changed.');return false}
 book.previous=AdventureSaves.create(snapshot());
 if(!persistBook(book)){toast('Unable to preserve current progress. Load cancelled.');return false}
 sanitized.savedAt=new Date().toISOString();
 try{localStorage.setItem(storage,JSON.stringify(sanitized))}catch{toast('Could not restore the save. Current progress is still safe.');return false}
 state=sanitized;syncHeroArt();resetBridgeBarks();resetBridgeClerics();const pos=heroSafePosition({x:state.x,y:state.y});hero.x=pos.x;hero.y=pos.y;clearHeroRoute();hero.back=true;hero.flip=false;hero.phase=0;
 refresh();renderActor(hero,false);drawMarkers();renderMarkers();centerOnHero();close();if(!state.started)showIntro();else toast('Journey loaded.');return true
}
function confirmLoad(rec){show('<small class="kicker">LOCAL GAME SAVES</small><h2>Load this game?</h2><p>'+esc(saveDate(rec.at))+' · '+esc(saveSummary(rec.state))+'</p><p>Your current progress will be retained as “Previous session”.</p><div class="row"><button id="cancelLoad">Cancel</button><button class="primary" id="confirmLoad">Load game</button></div>');bind('cancelLoad',showLoadSlots);bind('confirmLoad',()=>applyLoaded(rec.state))}
function showLoadSlots(){
 const rows=saveBook.slots.map((r,i)=>saveRow(r,'Load','load-'+i)).join('');
 show('<small class="kicker">LOCAL GAME SAVES</small><h2>Load game</h2><p>Current autosave: '+esc(saveDate(state.savedAt))+'</p>'+(rows?'<div class="stack">'+rows+'</div>':'<p>No manual saves yet. Create one from Save game.</p>')+(saveBook.previous?'<h3 class="save-heading">Previous session</h3>'+saveRow(saveBook.previous,'Load','loadPrevious'):'')+'<button class="ghost room-leave" id="loadBack">Back to menu</button>');
 saveBook.slots.forEach((r,i)=>bind('load-'+i,()=>confirmLoad(r)));if(saveBook.previous)bind('loadPrevious',()=>confirmLoad(saveBook.previous));bind('loadBack',showMenu)
}
function exportGame(){
 const value=AdventureSaves.backup(snapshot(),saveBook);
 const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='Fall-of-the-Veiled-Throne-Alderwatch-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
}
async function importGame(file){
 if(!file)return;
 try{
  if(file.size>5*1024*1024)throw Error('File too large');
  const parsed=AdventureSaves.parseBackup(JSON.parse(await file.text()),fresh());if(!parsed)throw Error('Invalid or unsupported backup');
  show('<small class="kicker">SAVE BACKUP</small><h2>Restore backup?</h2><p>'+esc(saveSummary(parsed.active))+'</p><p>'+parsed.book.slots.length+' manual saves will be merged with yours. Your current session will be preserved.</p><div class="row"><button id="cancelImport">Cancel</button><button class="primary" id="confirmImport">Restore backup</button></div>');
  bind('cancelImport',showBackups);bind('confirmImport',()=>applyLoaded(parsed.active,parsed.book))
 }catch{showBackups('This file is not a valid Alderwatch backup. Nothing was changed.')}
}
function showBackups(message=''){
 if(typeof message!=='string')message='';
 show('<small class="kicker">LOCAL GAME SAVES</small><h2>Backups</h2><p>Your game is stored in this browser on this device. Clearing website data may delete it. Export a backup file for safekeeping or transfer to another device.</p>'+(message?'<p role="status">'+esc(message)+'</p>':'')+'<div class="stack"><button class="primary" id="exportGame">Export backup file</button><button id="chooseImport">Restore backup file</button><input type="file" id="importFile" accept=".json,application/json" hidden><button class="ghost" id="backupBack">Back to menu</button></div>');
 bind('exportGame',exportGame);bind('chooseImport',()=>$('importFile').click());$('importFile').onchange=e=>importGame(e.target.files?.[0]);bind('backupBack',showMenu)
}
function showMenu(){
 show('<small class="kicker">FALL OF THE VEILED THRONE · ADVENTURE PREVIEW</small><h2>Paused</h2><div class="stack"><button id="resume" class="primary">Resume</button><button id="openCharacter">Character</button><button id="saveGame">Save game</button><button id="loadGame">Load game</button><button id="backups">Backups</button><button id="rendererTest">Engine comparison</button><button id="fit">Zoom to wider view</button><button id="voiceSetting">Natural device voice: '+(state.voice?'On':'Off')+'</button><button id="reset" class="ghost">'+(profileReview?'Try another character':'Restart chapter')+'</button></div>');
 bind('resume',close);bind('openCharacter',()=>showCharacter());bind('saveGame',showSaveSlots);bind('loadGame',showLoadSlots);bind('backups',showBackups);bind('rendererTest',()=>window.rendererTrial?.show());
 bind('fit',()=>{let b=bounds();cam.anchor=null;cam.targetZoom=limitZoom(Math.min(b.w/W,b.h/H));centerOnHero();close()});
 bind('voiceSetting',()=>{state.voice=!state.voice;save();showMenu();if(state.voice&&!naturalVoice())toast('No enhanced English voice detected. Voice stays silent.')});
 bind('reset',()=>{show('<h2>'+(profileReview?'Try another character?':'Restart Alderwatch?')+'</h2><p>'+ (profileReview?'Your original adventure is unaffected. The current review session will be saved as Previous session.':'Your manual saves stay intact. The current session will be saved as Previous session.')+'</p><div class="row"><button id="cancelReset">Cancel</button><button id="confirmReset" class="primary">Restart</button></div>');bind('cancelReset',showMenu);bind('confirmReset',()=>applyLoaded(fresh()))});
}

const sqXY=s=>[s.charCodeAt(0)-97,8-Number(s[1])],sqName=(x,y)=>'abcdefgh'[x]+(8-y);
function attacks(from,type,occupied,stones){let [x,y]=sqXY(from),out=new Set();if(type==='n'){for(let[dx,dy]of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]){let a=x+dx,b=y+dy;if(a>=0&&a<8&&b>=0&&b<8){let s=sqName(a,b);if(!stones.has(s))out.add(s)}}return out}
 let lines={r:[[1,0],[-1,0],[0,1],[0,-1]],b:[[1,1],[1,-1],[-1,1],[-1,-1]],q:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]}[type];
 for(let [dx,dy] of lines){for(let a=x+dx,b=y+dy;a>=0&&a<8&&b>=0&&b<8;a+=dx,b+=dy){let s=sqName(a,b);if(stones.has(s))break;out.add(s);if(occupied.has(s))break}}
 return out}
function evaluateWatchfire(placed){let stones=new Set(WATCHFIRE.stones),occ=new Set(Object.values(placed)),counts={},safe=true,allUnique=Object.keys(placed).length===4&&new Set(Object.values(placed)).size===4;WATCHFIRE.fires.forEach(s=>counts[s]=0);let conflicts=new Set(),each=true;
 for(let [t,s] of Object.entries(placed)){let a=attacks(s,t,occ,stones),n=0;for(let f of WATCHFIRE.fires)if(a.has(f)){counts[f]++;n++}if(n!==1)each=false;if(a.has(WATCHFIRE.safe))safe=false;for(let q of occ)if(q!==s&&a.has(q)){conflicts.add(s);conflicts.add(q)}}
 return {counts,safe,each,conflicts,valid:allUnique&&safe&&each&&!conflicts.size&&Object.values(counts).every(x=>x===1)}}
function showWatchfire(){let selected='r',placed={},message='';let draw=()=>{let z=evaluateWatchfire(placed);show('<small class="kicker">ENCHANTED WARD · ORIGINAL CHESS LOGIC TRIAL</small><h2>The four watchfires</h2><p class="qs">Place a rook, bishop, knight and queen on four of the six gilded pedestals.</p><div class="row guardian-toolbar" id="guardians">'+['r','b','n','q'].map(t=>'<button class="small-button ghost '+(selected===t?'selected':'')+'" data-piece="'+t+'" aria-label="'+({r:'Rook',b:'Bishop',n:'Knight',q:'Queen'}[t])+'"><img style="width:31px;height:31px;vertical-align:middle" src="assets/royal/w'+t+'.png" alt="'+({r:'Rook',b:'Bishop',n:'Knight',q:'Queen'}[t])+'">'+(placed[t]?' ✓':'')+'</button>').join('')+'</div><div class="game-puzzle-layout"><div class="board" id="watchBoard" role="group" aria-label="Watchfire board"></div><div><div class="card qs">Each guardian must reach exactly one sapphire trophy using its chess movement. Every trophy must be reached once. Stone pillars block rays. No guardian may attack another or the crimson enemy.</div><div class="result" id="watchStatus">'+esc(message||Object.values(z.counts).filter(n=>n===1).length+'/4 trophies correctly reached')+'</div><button id="checkWatch" class="primary" '+(Object.keys(placed).length<4?'disabled':'')+'>Test the ward</button> <button class="ghost small-button" id="clearWatch">Clear</button> <button class="ghost small-button" id="watchHint">Hint</button></div></div>',{preserveScroll:true});
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){let s=sqName(x,y),b=document.createElement('button');b.className='sq '+((x+y)%2?'dark':'');b.setAttribute('aria-label',s+(WATCHFIRE.pads.includes(s)?' pedestal':WATCHFIRE.stones.includes(s)?' stone pillar':WATCHFIRE.fires.includes(s)?' sapphire trophy, '+z.counts[s]+' guardians reaching it':s===WATCHFIRE.safe?' protected crimson enemy':''));let t=Object.keys(placed).find(k=>placed[k]===s);
 if(WATCHFIRE.pads.includes(s)){b.style.outline='2px solid #bda15b';b.style.outlineOffset='-3px';b.innerHTML=t?'<img src="assets/royal/w'+t+'.png" alt="'+t+'">':puzzleIcon('pedestal');b.onclick=()=>{if(t===selected){delete placed[selected]}else if(t){message='That pedestal is occupied. Select another.';draw();return}else{placed[selected]=s;const next=['r','b','n','q'].find(k=>!placed[k]);if(next)selected=next}message='';draw()};if(z.conflicts.has(s))b.classList.add('conflict')}
 else if(WATCHFIRE.stones.includes(s)){b.innerHTML=puzzleIcon('pillar');b.disabled=true}
 else if(WATCHFIRE.fires.includes(s)){b.innerHTML=puzzleIcon('trophy',z.counts[s]===1?'puzzle-icon-lit':z.counts[s]>1?'puzzle-icon-overcharged':'');b.disabled=true}
 else if(s===WATCHFIRE.safe){b.innerHTML=puzzleIcon('enemy');b.disabled=true}
 else b.disabled=true;
 if(x===0||y===7)b.insertAdjacentHTML('beforeend','<i>'+ (x===0?8-y:'')+(y===7?'abcdefgh'[x]:'')+'</i>');$('watchBoard').append(b)}
 $('guardians').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=b.dataset.piece;message='';draw()});
 bind('clearWatch',()=>{placed={};selected='r';message='';draw()});bind('watchHint',()=>{message='The knight needs a pedestal from which it reaches exactly one trophy without threatening the crimson enemy. Check the trophy count after every placement.';draw()});
 bind('checkWatch',()=>{if(evaluateWatchfire(placed).valid){clue('The four watchfires were aligned. The Dominion ward is unsealed.');gain(65,1);stage(5);close()}else{state.wardTries++;save();message='The ward still flickers. Ensure each guardian reaches exactly one trophy and does not attack another guardian or the crimson enemy.';draw()}})};draw()}
let chess=null,sel=null,encStep=0,encReply=null,firstMove=null,encMsg='',busy=false,encToken=0;
function showEncounter(reset=false){if(reset){encToken++;chess=new Chess(ENCOUNTER.fen);sel=null;encStep=0;encReply=null;firstMove=null;encMsg='Find a forced checkmate in two moves.';busy=false}drawEncounter()}
function drawEncounter(){let board=chess.board();show('<small class="kicker">CHESS ENCOUNTER · ORIGINAL COMPOSED POSITION</small><h2>The Warden’s ward</h2><div class="game-puzzle-layout"><div class="board" id="chessBoard" role="group" aria-label="Chess encounter board"></div><div><p>White must force checkmate in two moves. The warden will choose a legal defence. A quiet move may be stronger than a check.</p><div class="card"><span class="badge">OBJECTIVE</span><p id="chessFeedback">'+esc(encMsg)+'</p><p class="guide-row">Adventure encounters never affect rated chess.</p></div><div class="row"><button id="chessRestart" class="ghost">Restart position</button><button id="chessHint" class="ghost">Hint</button></div></div></div>',{preserveScroll:true});for(let y=0;y<8;y++)for(let x=0;x<8;x++){let s=sqName(x,y),p=board[y][x],b=document.createElement('button');b.className='sq '+((x+y)%2?'dark':'')+(s===sel?' selected':'');b.setAttribute('aria-label',s+(p?' '+(p.color==='w'?'white ':'black ')+({k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'}[p.type]):' empty'));if(p)b.innerHTML='<img src="assets/royal/'+p.color+p.type+'.png" alt="">';if(x===0||y===7)b.insertAdjacentHTML('beforeend','<i>'+(x===0?8-y:'')+(y===7?'abcdefgh'[x]:'')+'</i>');b.onclick=()=>chessTap(s);$('chessBoard').append(b)}bind('chessRestart',()=>showEncounter(true));bind('chessHint',()=>{encMsg=encStep===0?'The queen can restrict the king without giving check. Look for a square from which the bishop can deliver the final blow.':'Look for a mating move with the bishop. The king must have no escape.';drawEncounter()})}
function chessTap(s){if(busy)return;let p=chess.get(s);if(p&&p.color==='w'){sel=s;drawEncounter();return}if(!sel)return;let from=sel;sel=null;let m;try{m=chess.move({from,to:s,promotion:'q'})}catch{encMsg='That move is not legal.';drawEncounter();return}const u=m.from+m.to+(m.promotion||'');
 if(encStep===0){if(!ENCOUNTER.answers.includes(u)){chess.undo();state.chessTries++;state.character.health=Math.max(1,state.character.health-4);save();encMsg='That move does not force mate in two against every defence.';drawEncounter();return}firstMove=u;encMsg='The warden is calculating…';busy=true;drawEncounter();let replies=Object.keys(ENCOUNTER.lines[u]);let chosen=replies[Math.floor(Math.random()*replies.length)],token=encToken;setTimeout(()=>{if(token!==encToken||!overlayOpen){busy=false;return}try{let a=chess.move({from:chosen.slice(0,2),to:chosen.slice(2,4),promotion:chosen[4]||'q'});encReply=chosen;encStep=1;encMsg='Warden: '+a.san+'. Find checkmate now.';busy=false;drawEncounter()}catch{busy=false;showEncounter(true)}},550);return}
 if(chess.isCheckmate()&&ENCOUNTER.lines[firstMove]?.[encReply]?.includes(u)){clue('The High Warden lost the binding contest. His oath and the acolytes’ hold on the bridge are broken; they retreated and freed the apprentice.');gain(80,2);stage(6);close();toast('The three clerics retreat. Return to Bram.')}else{chess.undo();state.chessTries++;state.character.health=Math.max(1,state.character.health-4);save();encMsg='That move does not deliver checkmate. Look again.';drawEncounter()}}
function showComplete(){show('<div class="intro"><img src="assets/icon-192.png" class="intro-logo" alt=""><small class="kicker" style="margin-right:0">CHAPTER I · COMPLETE</small><h1>Alderwatch stands free</h1><p class="story">The bridge is open, the apprentice is safe, and hope returns to one small corner of Nonabel.</p></div><div class="card"><b>Experience: '+state.xp+' · Renown: '+state.renown+'</b><p>Courier ledger, Watchfires and Warden encounter completed.</p><p>Attempts: '+state.riddleTries+' ledger · '+state.wardTries+' ward · '+state.chessTries+' chess</p></div><div class="stack"><button id="review" class="primary">Review the journal</button><button id="continue" class="ghost">Keep exploring Alderwatch</button></div>');bind('review',showJournal);bind('continue',close)}
function showIntro(){show('<div class="intro"><img class="intro-logo" src="assets/icon-192.png" alt="Adventure emblem"><small class="kicker" style="margin-right:0">FALL OF THE VEILED THRONE</small><h1>Welcome to Nonabel</h1><p class="story">The Veiled Dominion has cast its shadow over Nonabel. On a once-peaceful village road, a wanderer arrives to find the first thread of a much larger conspiracy.</p><button class="primary" id="enter">'+(profileReview?'Review character classes':state.stage?'Continue your journey':'Begin the adventure')+'</button><p class="guide-row">Tap to walk, drag to look around, pinch to zoom. Follow the gold quest marker. Talk to villagers, solve mysteries and master chess-based encounters.</p><p class="guide-row">'+(profileReview?'Character review · your original adventure is safe.':'Playable character and chapter preview · cinematic prologue not yet implemented.')+'</p></div>',{closeable:false});bind('enter',()=>{if(!state.character.created)return beginCharacterCreation(false);state.started=true;save();close()})}
refresh();renderActor(hero,false);npcs.forEach(a=>renderActor(a,false));drawMarkers();renderMarkers();if(!state.started)showIntro();else {$('overlay').hidden=true;toast('Journey resumed.');}requestAnimationFrame(tick);
// Export deterministic rules for offline tests only.
window.adventureRules={walk,nearest:(x,y)=>nav.nearest(x,y),path,segment:(x,y,xx,yy)=>nav.segment(x,y,xx,yy),evaluateWatchfire,attack:attacks,face,camLimits};
