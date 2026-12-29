const fs=require('fs'),vm=require('vm'),assert=require('assert');const root=__dirname+'/dist/';
const memory=new Map();
function boot(search="?qa=test"){
 const nodes=new Map();
 class N {
  constructor(tag='div'){this.tag=tag;this.style={};this.dataset={};this.children=[];this.hidden=true;this.disabled=false;this.textContent='';this.scrollTop=0;this.clientWidth=390;this.clientHeight=844;this.attrs={};this.className='';this.classList={add:(x)=>{},remove:(x)=>{},toggle:()=>{}}}
  append(...n){this.children.push(...n)} remove(){} addEventListener(){} setPointerCapture(){} setAttribute(k,v){this.attrs[k]=v}
  insertAdjacentHTML(){} querySelector(){return new N('i')}
  querySelectorAll(sel){return this.children.filter(b=>b.tag==='button')}
  set innerHTML(v){this._html=v;this.children=[];for(let x of v.matchAll(/id="([^"]+)"/g)){let n=new N();nodes.set(x[1],n)}
    for(let group of ['couriers','routes','guardians']){let start=v.indexOf('id="'+group+'"');if(start<0)continue;let end=v.indexOf('</div>',start);let segment=v.slice(start,end);let n=nodes.get(group);for(let m of segment.matchAll(/data-(value|piece)="([^"]+)"/g)){let b=new N('button');b.dataset[m[1]]=m[2];n.children.push(b)}}
  }
  get innerHTML(){return this._html}
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,new N());return nodes.get(id)};
 let ctx={console,URLSearchParams,location:{search},localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},document:{getElementById:get,createElement:t=>new N(t),addEventListener:()=>{}},addEventListener(){},dispatchEvent(){},Event:class{constructor(type){this.type=type}},requestAnimationFrame(){},setTimeout:(fn)=>{fn();return 1},clearTimeout(){},Image:class{decode(){return Promise.resolve()}},speechSynthesis:{cancel(){},getVoices(){return []}},Math,Date};ctx.window=ctx;vm.createContext(ctx);for(let f of ['chess.js','encounter.js','watchfire.js','navigation.js','alderwatch-terrain.js','character.js','saves.js','realm-quest.js','npc-behavior.js','character-ui.js','game.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),ctx,{filename:f});return{ctx,nodes,get,run:code=>vm.runInContext(code,ctx)}
}
let {ctx,get,run}=boot();
const click=id=>{assert(typeof get(id).onclick==='function','missing action '+id);get(id).onclick()};
assert(run('!state.started && overlayOpen'));
click('enter');click('creatorNext');click('creatorNext');click('recommended');click('creatorFinish');
assert(run('state.started && !overlayOpen'));
let second=boot();assert(second.run('state.started && !overlayOpen'),'startup not resumed');
console.log('Resume: first-entry modal does not return after reload.');
// All four villagers use actual gait frames and a separate standing pose (not static images moving).
for(let i=0;i<4;i++)assert(fs.statSync(root+'assets/npc-'+i+'-walk-atlas.webp').size>50000);
assert(second.run("npcs.every(a=>a.img.style.backgroundImage.includes('walk-atlas.webp')&&a.img.style.backgroundSize==='1400% 100%')"));
second.run("hero.x=680;hero.y=680;const walker=npcs[2];walker.x=705;walker.y=400;walker.phase=0;walker.way=path(walker.x,walker.y,845,500);walker.wait=99999");
let gaitFrames=new Set();let dpos=[];
for(let i=0;i<130;i++){second.run('const moved'+i+'=follow(walker,.016);renderActor(walker,moved'+i+')');gaitFrames.add(second.run('walker.lastFrame'));dpos.push(second.run('({x:walker.x,y:walker.y})'))}
assert(gaitFrames.size>=6,'NPC still has no real walking cycle');
second.run('walker.way=[];renderActor(walker,false)');assert(second.run('walker.lastFrame===12||walker.lastFrame===13'));
assert(dpos.at(-1).x>dpos[0].x+70,'NPC walking distance incorrect');
console.log('Villager gait: six real walking poses per view, separate idle pose and movement-driven frames.');
const markerTest=boot();
const tagAudit=markerTest.run(`(()=>{hero.x=680;hero.y=680;let unique=new Map(npcs.map(a=>[a.id,new Set()])),count=0;
for(let i=0;i<1250;i++){
 tick(lastTime+16);
 for(const a of npcs){
  const m=markerEls.get(a.id);
  if(!m||m.anchor.style.transform!==a.dom.style.transform||m.lastTr!==a.lastTr||m.anchor.style.width!==a.w+'px')throw Error('Name tag detached at frame '+i+' from '+a.id);
  unique.get(a.id).add(a.lastTr);count++;
 }
 if(i===300){panCamera(80,-25);zoomBy(1.1)}
 if(i===600)centerOnHero();
}
const before=markerEls.get('bram').anchor;state.stage=2;drawMarkers();renderMarkers();
if(before!==markerEls.get('bram').anchor||markerEls.get('bram').badge.className!=='label'||markerEls.get('elara').badge.className!=='marker')throw Error('Quest marker changed incorrectly');
return {count,positions:[...unique.values()].map(s=>s.size)}})()`);
assert.equal(tagAudit.count,5000);assert(tagAudit.positions.every(n=>n>200));
console.log('Name tag regression: 5,000 frame checks, zero relative transform drift including camera pan/zoom and quest changes.');

const patrolTest=boot();
const circulation=patrolTest.run(`(()=>{hero.x=680;hero.y=680;let prev=npcs.map(a=>({x:a.x,y:a.y})),idle=[0,0,0,0],longest=[0,0,0,0],moved=[0,0,0,0];
for(let n=0;n<1875;n++){const now=n*16;for(let i=0;i<npcs.length;i++){let a=npcs[i];advanceNpc(a,.016,now);assertTerrain(a);let d=Math.hypot(a.x-prev[i].x,a.y-prev[i].y);if(d>.005){moved[i]+=d;idle[i]=0}else{idle[i]++;longest[i]=Math.max(longest[i],idle[i])}prev[i]={x:a.x,y:a.y}}}return {moved,longest:longest.map(n=>n*.016)};function assertTerrain(a){if(!walk(a.x,a.y))throw Error('NPC left path')}})()`);
console.log('30s village patrols:',circulation);assert(circulation.moved.every(v=>v>650),'A villager is permanently stalled');assert(circulation.longest.every(v=>v<5),'A villager is stalled too long');


run('face(hero,1,1)');assert(run('hero.back===false&&hero.flip===false'));
run('face(hero,-1,1)');assert(run('hero.back===false&&hero.flip===true'));
run('face(hero,1,-1)');assert(run('hero.back===true&&hero.flip===false'));
run('face(hero,-1,-1)');assert(run('hero.back===true&&hero.flip===true'));
run('face(npcs[0],1,-1)');assert(run('npcs[0].back===true&&npcs[0].flip===true'));
run('face(npcs[0],1,1)');assert(run('npcs[0].back===false&&npcs[0].flip===false'));
run('camera(.016)');const old=run('({x:hero.x,y:hero.y,cx:cam.x,cy:cam.y})');
run('panCamera(-90,20)');assert(run('cam.manual'));assert.equal(run('hero.x'),old.x);assert.equal(run('hero.y'),old.y);assert.notEqual(run('cam.x'),old.cx);
const pan=run('({cx:cam.x,cy:cam.y})');run('camera(.016)');assert.equal(run('cam.x'),pan.cx);assert.equal(run('cam.y'),pan.cy);
run('centerOnHero()');assert(run('!cam.manual&&cam.recenter'));run('camera(.016)');console.log('Camera: drag is independent of hero, recenter resumes follow; all four projected movement directions face correctly.');

for(let id of run('Object.keys(points)')){let p=run('points['+JSON.stringify(id)+']');assert(run('path(680,548,'+p.x+','+p.y+').length>0'),'unreachable '+id)}
// Scene contract: all usable terrain belongs to one connected mesh, and obstacles remain inaccessible.
assert.equal(run('new Set(Array.from(nav.component).filter(n=>n>=0)).size'),1);
for(const [x,y] of [[900,391],[371,453],[290,721],[650,800],[720,167],[1090,194],[1400,570],[460,270],[1220,409]])assert(!run('walk('+x+','+y+')'),'impassable art '+x+','+y);
const starts=[[680,548],[395,346],[716,269],[1107,314],[309,569],[1430,452],[120,743],[1050,520],[570,345],[785,480]];
for(let a of starts)for(let b of starts){const r=run('path('+a.join(',')+','+b.join(',')+')');assert(r.length,'Route missing '+a+' to '+b);let prev={x:a[0],y:a[1]};for(let q of r){assert(run('nav.segment('+[prev.x,prev.y,q.x,q.y].join(',')+')'),'Route crossed blocked art');prev=q}assert(Math.hypot(prev.x-b[0],prev.y-b[1])<20,'Route ended short')}
console.log('Navigation mesh: all 100 multi-direction routes reach their destination without crossing blocked art.');
// A stationary NPC on a direct route forces a detour, not a stop.
run("npcs.forEach((a,i)=>{a.x=[800,1145,640,570][i];a.y=[545,427,280,370][i];a.way=[];a.wait=99999});hero.x=680;hero.y=545;goToGround({x:1050,y:545})");
let closest=Infinity,detour=0;
for(let i=0;i<700&&run('hero.destination!==null');i++){run('tick(lastTime+16)');assert(run('walk(hero.x,hero.y)'));closest=Math.min(closest,run('Math.hypot(hero.x-npcs[0].x,hero.y-npcs[0].y)'));detour=Math.max(detour,run('Math.abs(hero.y-545)'))}
assert(run('Math.hypot(hero.x-1050,hero.y-545)<5'),'NPC stopped hero; destination missed');assert(closest>=39&&detour>=35,'Hero did not walk around NPC');assert(run('npcs[0].x===800&&npcs[0].y===545'),'NPC was pushed');
console.log('NPC blocker regression: hero detours and reaches destination without overlapping NPC.');
// The joystick uses the same predictive detour, not NPC movement. Release must stop the hero.
run("hero.x=680;hero.y=545;clearHeroRoute();joy.x=1;joy.y=0");
let joyClosest=Infinity;
for(let n=0;n<350&&run('hero.x<1020');n++){run('tick(lastTime+16)');joyClosest=Math.min(joyClosest,run('Math.hypot(hero.x-npcs[0].x,hero.y-npcs[0].y)'));assert(run('walk(hero.x,hero.y)'))}
assert(run('hero.x>=1020'),'Joystick did not pass the NPC');assert(joyClosest>=34,'Joystick crossed person clearance');assert(run('npcs[0].x===800&&npcs[0].y===545'),'Joystick pushed NPC');
run("joy.x=0;joy.y=0;tick(lastTime+16)");let stopped=run('({x:hero.x,y:hero.y})');for(let n=0;n<60;n++)run('tick(lastTime+16)');assert(run('hero.x')===stopped.x&&run('hero.y')===stopped.y,'Hero kept walking after joystick release');
console.log('Joystick regression: hero passes a stationary NPC, does not move NPC, stops when released.');
// A temporary narrow lane obstruction must NOT be shoved. The hero resumes when the person's ordinary movement clears the path.
run("state.stage=5;bridgeClerics.forEach(g=>g.hidden=true);npcs[1].x=1300;npcs[1].y=460;npcs[1].way=[];npcs[1].wait=99999;hero.x=1430;hero.y=452;goToGround({x:1070,y:510})");
for(let n=0;n<130;n++)run('tick(lastTime+16)');
assert(run('npcs[1].x===1300&&npcs[1].y===460'),'NPC was displaced in narrow lane');assert(run('Math.hypot(hero.x-npcs[1].x,hero.y-npcs[1].y)>34'),'Hero crowded the NPC');
run("npcs[1].way=path(npcs[1].x,npcs[1].y,1145,427);npcs[1].wait=99999");
for(let n=0;n<1100&&run('hero.destination!==null');n++)run('tick(lastTime+16)');
assert(run('Math.hypot(hero.x-1070,hero.y-510)<6'),'Hero did not resume when NPC naturally walked away');
run("npcs[1].x=1145;npcs[1].y=427;npcs[1].way=[];npcs[1].wait=99999");
console.log('Narrow-lane regression: comfortable wait without pushing, followed by automatic resume.');
// All doors must work from the far side of the bridge, the village road, and either side of the well.
for(let [x,y] of [[1430,452],[120,743],[1050,520],[570,345]])for(let id of run('Object.keys(entrances)')){
 run('hero.x='+x+';hero.y='+y+';goTo('+JSON.stringify(id)+')');
 for(let n=0;n<1600&&!run('overlayOpen');n++){run('tick(lastTime+16)');assert(run('walk(hero.x,hero.y)'))}
 if(!run('overlayOpen'))console.log(run('({hero:{x:hero.x,y:hero.y,target:hero.target,dest:hero.destination,way:hero.way,blocked:hero.blockedFor},npcs:npcs.map(n=>({x:n.x,y:n.y,id:n.id}))})'));assert(run('overlayOpen'),'Door failed from '+x+','+y+': '+id);click('leaveRoom');
}
console.log('Door approach regressions: 16 routes spanning the entire scene, including the opened bridge, all usable.');
run('state.stage=0;resetBridgeClerics()');
run("hero.x=points.market.x;hero.y=points.market.y;goTo('market')");assert(run('overlayOpen'));const roomBefore=get('dialogBody').innerHTML;run("goTo('market');interact('market');tick(lastTime+16)");assert(get('dialogBody').innerHTML===roomBefore);click('leaveRoom');for(let i=0;i<140;i++)run('tick(lastTime+16)');assert(run('!overlayOpen&&hero.target===null'));console.log('Doors: repeated intents are ignored during modal, no proximity-triggered reopening.');
// Restore ordinary patio NPC positions before existing quest tests.
run("npcs.forEach(a=>{Object.assign(a,good(points[a.id]));a.way=[];a.wait=2});hero.x=680;hero.y=548");
// Every visible door is targeted on its own artwork, reached via a walkable approach,
 // and opens room content without changing the main quest or losing the hero under scenery.
assert(get('heroLayer').children.includes(run('hero.dom')));
for (let id of run('Object.keys(entrances)')) {
 const entry=run('entrances['+JSON.stringify(id)+']');
 const [l,t,r,b]=entry.hit;assert.equal(run('doorAt({x:'+((l+r)/2)+',y:'+((t+b)/2)+'})'),id);
 assert(run('Math.hypot(good(entrances.'+id+').x-entrances.'+id+'.x,good(entrances.'+id+').y-entrances.'+id+'.y)<42'),'entrance approach '+id);
 run('hero.x=680;hero.y=548;goTo('+JSON.stringify(id)+')');
 assert(run('hero.target==='+JSON.stringify(id)));
 for(let i=0;i<1800 && !run('overlayOpen');i++)run('tick(lastTime+16)');
 assert(run('overlayOpen'),'door never opened '+id);
 assert(get('dialogBody').innerHTML.includes('room-'+entry.scene+'.jpg'));
 click('leaveRoom');assert(run('!overlayOpen&&state.stage===0'));
}
run("room('market')");let funds=run('state.coins');assert(!get('dialogBody').innerHTML.includes('buy-fieldnotes'));click('buy-moonleaf');assert(run("!has('moonleaf')")&&get('dialogBody').innerHTML.includes('item-moonleaf.webp'));click('takeItem');assert(run("has('moonleaf')&&state.coins==="+(funds-4)));assert(!get('dialogBody').innerHTML.includes('buy-moonleaf'));click('leaveRoom');
run("room('cottage')");click('chests');click('chest-Oak');click('chest-Copper');click('openChests');assert(!run("has('cottageSeal')"));click('chest-Oak');click('chest-Copper');click('chest-Silver');click('chest-Ash');click('openChests');assert(run("!has('cottageSeal')"));click('takeItem');assert(run("has('cottageSeal')&&state.coins==="+(funds+2)));click('leaveRoom');
run("room('apothecary')");click('recipeNotes');assert(run("discovered('recipe')"));click('leaveRoom');
run("room('forgeDoor')");click('inspectBench');assert(run("discovered('bench')"));click('leaveRoom');
const roomResume=boot();assert(roomResume.run("has('cottageSeal')&&has('moonleaf')&&discovered('recipe')&&state.stage===0"));
run("room('cottage')");assert(!get('dialogBody').innerHTML.includes('id="chests"'));click('leaveRoom');run("room('forgeDoor')");assert(!get('dialogBody').innerHTML.includes('id="inspectBench"'));click('leaveRoom');run("interact('oren')");click('choice0');run("interact('oren')");assert(!get('dialogBody').innerHTML.includes('Remember this'));click('choice0');console.log('Completed room and NPC choices are removed while the remaining tasks stay available.');

run("room('apothecary')");click('arcaneGuild');click('joinGuild');assert(run("guildRank('arcane')===1"));click('guildFirst');get('cipherCode').value='1234';click('solveCipher');assert(run("guildRank('arcane')===1"));get('cipherCode').value='3254';click('solveCipher');assert(run("guildRank('arcane')===2"));click('guildSecond');assert(run("guildRank('arcane')===2"));click('leaveRoom');
run("room('forgeDoor')");assert(!get('dialogBody').innerHTML.includes('id="wardenGuild"'));click('leaveRoom');
run("state.chapterNumber=2;room('forgeDoor')");click('wardenGuild');click('joinGuild');click('guildFirst');for(let [x,y] of [[3,2],[5,3],[4,5],[3,3],[4,1],[2,2],[4,3],[5,5]])click('kc-'+x+'-'+y);assert(run("guildRank('warden')===2"));click('leaveRoom');run('state.chapterNumber=1');
assert(run("!eligibleForInvitation()"));
// Exhaustively validate new challenging puzzles, not visual guesses.
const codeSolutions=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)for(let d=1;d<=9;d++)for(let e=1;e<=9;e++){const n=[a,b,c,d,e];if(new Set(n).size===5&&a+b+c+d+e===27&&a+e===b+d&&b*e===12&&c%2===1&&c>b&&c>d&&n.slice(1).filter((v,i)=>Math.abs(v-n[i])===1).length===1&&a>d)codeSolutions.push(n.join(''))}
assert.deepEqual(codeSolutions,['86742']);
const chestSolutions=[];for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const [c,o,s,r,a,g]=[0,1,2,3,4,5].map(n=>n===i||n===j);if([a||s,!r&&!a,c!==o,a===o,r===c,s===a].filter(Boolean).length===3)chestSolutions.push([i,j])}assert.deepEqual(chestSolutions,[[2,4]]);
const k=run('KNIGHT_COURIER');let routeWins=0,allRoutes=0;const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];function routes(seq){let p=seq.at(-1);if(seq.length===9){if(eq(p,k.finish)){allRoutes++;if(k.runes.every(r=>seq.some(q=>eq(r,q)))&&!seq.slice(1).some((q,i)=>k.runes.some(r=>eq(r,q))&&k.runes.some(r=>eq(r,seq[i]))))routeWins++}return}for(let x=0;x<6;x++)for(let y=0;y<6;y++){let q=[x,y];if(Math.abs(x-p[0])*Math.abs(y-p[1])!==2||seq.some(r=>eq(r,q))||k.stones.some(r=>eq(r,q))||(eq(q,k.finish)&&seq.length!==8))continue;routes([...seq,q])}}routes([k.start]);assert.equal(allRoutes,942);assert.equal(routeWins,1);console.log('Puzzle uniqueness: five-dial cipher, six-box pair, eight-jump unnumbered knight challenge; Chapter II guild hidden in Chapter I.');

run("interact('bram')");click('choice1');assert(run("dialogSeen('dominionLore')"));click('choice1');assert(run('state.stage===0'));run("interact('bram')");assert(!get('dialogBody').innerHTML.includes('What is the Dominion?'));click('choice0');assert(run('state.stage===1'));
run('drawMarkers();renderMarkers()');assert(run("worldItemEls.has('sigil')&&worldItemEls.get('sigil').src.includes('item-sigil.webp')"));assert(run("markerEls.get('sigil').badge.className==='label'"));
run('showMenu()');click('saveGame');click('newSave');assert(run('saveBook.slots.length===1&&saveBook.slots[0].state.stage===1'));click('saveBack');click('resume');
run("showJournal('quests')");assert(get('dialogBody').innerHTML.includes('Next step')&&get('dialogBody').innerHTML.includes('broken sigil'));click('journal-conversations');assert(get('dialogBody').innerHTML.includes('Bram'));click('journalClose');
run("interact('sigil')");assert(run("!has('sigil')&&state.stage===1")&&get('dialogBody').innerHTML.includes('item-sigil.webp'));click('takeItem');assert(run("state.stage===2&&has('sigil')&&!worldItemEls.has('sigil')"));
run('showBag()');assert(get('dialogBody').innerHTML.includes('item-sigil.webp')&&!get('dialogBody').innerHTML.includes('item-echo.webp'));click('bag-sigil');assert(get('dialogBody').innerHTML.includes('Dominion'));click('backBag');run('close()');
run('showLoadSlots()');click('load-0');click('confirmLoad');assert(run("state.stage===1&&!has('sigil')&&saveBook.previous.state.stage===2"));run('showLoadSlots()');click('loadPrevious');click('confirmLoad');assert(run("state.stage===2&&has('sigil')&&saveBook.slots.length===1"));
console.log('Manual save/load: older save restored, previous session recovered, collectible state preserved.');
run("interact('oren')");assert(get('dialogBody').innerHTML.includes('Why should I trust you?'));click('choice2');assert(get('dialogBody').innerHTML.includes('Your threats will not persuade me'));click('choice0');assert(!get('dialogBody').innerHTML.includes('Press him'));click('choice0');click('choice0');assert(get('dialogBody').innerHTML.includes('item-fieldnotes.webp'));click('takeItem');assert(run("has('fieldnotes')"));run("showItem('fieldnotes')");assert(get('dialogBody').innerHTML.includes('I took the Highroad myself')&&get('dialogBody').innerHTML.includes('forest carried Moonleaf'));click('backBag');run('close()');console.log('Oren: unsuccessful pressure did not block a trust-based path to the notes.');


run("interact('elara')");click('choice0');assert(get('couriers').children.length===4);
get('couriers').children.find(n=>n.dataset.value==='Mira').onclick();get('routes').children.find(n=>n.dataset.value==='Forest').onclick();click('checkRiddle');assert(run('state.stage===2&&state.riddleTries===1'));
get('couriers').children.find(n=>n.dataset.value==='Sel').onclick();get('routes').children.find(n=>n.dataset.value==='Alley').onclick();click('checkRiddle');assert(run('state.stage===3'));assert(get('dialogBody').innerHTML.includes('Veilwalk Elixir'));click('choice0');run("showJournal('knowledge')");assert(get('dialogBody').innerHTML.includes('wall of living fire'));click('journalClose');
for(let id of ['moonleaf','emberdust','veilwater']){if(run("has('"+id+"')"))continue;run("interact('"+id+"')");if(id==='veilwater'){assert(get('dialogBody').innerHTML.includes('Use the courier route code'));click('openCache')}assert(get('dialogBody').innerHTML.includes('item-'+id+'.webp'));click('takeItem');assert(run("has('"+id+"')"))}
run('showBag()');click('brew');assert(get('dialogBody').innerHTML.includes('item-elixir.webp'));click('takeItem');assert(run("state.stage===4&&has('elixir')"));
const wf=run('WATCHFIRE');const placements=[];for(let r of wf.pads)for(let b of wf.pads)for(let n of wf.pads)for(let q of wf.pads){let a={r,b,n,q};if(new Set(Object.values(a)).size===4&&run('evaluateWatchfire('+JSON.stringify(a)+').valid'))placements.push(a)}
assert.equal(placements.length,1,'watchfire unique');console.log('Watchfires: exactly one valid solution from 360 arrangements.');
run("interact('ward')");assert(get('dialogBody').innerHTML.includes('ward-brazier.webp')&&get('dialogBody').innerHTML.includes('Pour Veilwalk Elixir into the flame'));click('wardLater');run("interact('ward')");click('useElixir');assert(run("wardActivated()&&discovered('wardRevealed')"));assert(get('dialogBody').innerHTML.includes('ward-brazier-lit.webp'));assert(!get('dialogBody').innerHTML.includes('id="useElixir"'));click('wardLater');run("showBag()");assert(get('dialogBody').innerHTML.includes('Used · poured into the bridge brazier')&&!get('dialogBody').innerHTML.includes('id="bag-elixir"'));run('close()');run("interact('ward')");click('revealWatchfires');
const puzzleTiles=get('watchBoard').children;
assert.equal(puzzleTiles.length,64);
for (const [role,squares] of Object.entries({pedestal:wf.pads,pillar:wf.stones,trophy:wf.fires,enemy:[wf.safe]})){
 const icons=puzzleTiles.filter(n=>(n.innerHTML||'').includes('puzzle-icon--'+role));
 assert.equal(icons.length,squares.length,role+' artwork count');
 for(const sq of squares)assert(icons.some(n=>n.attrs['aria-label'].startsWith(sq+' ')),role+' artwork position '+sq);
}
assert(get('dialogBody').innerHTML.includes('sapphire trophy'));
assert(get('watchBoard').children.filter(n=>n.disabled).length===58);
assert(fs.statSync(root+'assets/puzzle-objects.png').size>10000);assert(fs.readFileSync(root+'style.css','utf8').includes('assets/puzzle-objects.png'));
console.log('Watchfires visuals: all 14 objects on the original squares; only six pedestals interact.');

for(let piece of ['r','b','n','q']){
 let sel=get('guardians').children.find(n=>n.dataset.piece===piece);sel.onclick();let sq=get('watchBoard').children.find(n=>n.attrs['aria-label']===placements[0][piece]+' pedestal');assert(sq);sq.onclick()
}
click('checkWatch');assert(run('state.stage===5'));
const validated=run(`(()=>{let b=new Chess(ENCOUNTER.fen),wins=[],mate1=false;for(let m of b.moves({verbose:true})){if(m.san.endsWith('#'))mate1=true;b.move(m);let replies=b.moves({verbose:true}),ok=replies.length>0;for(let r of replies){b.move(r);let ms=b.moves({verbose:true}).filter(x=>x.san.endsWith('#'));if(!ms.length)ok=false;b.undo();}b.undo();if(ok)wins.push(m.from+m.to+(m.promotion||''))}return {wins,mate1}})()`);
assert(!validated.mate1&&validated.wins.length===1&&validated.wins[0]===run('ENCOUNTER.answers[0]'));console.log('Chess composition: no mate in one; unique forced mate in two.');
run("interact('chief')");click('challengeWarden');const first=run('ENCOUNTER.answers[0]');run("chessTap('"+first.slice(0,2)+"');chessTap('"+first.slice(2,4)+"')");assert(run('encStep===1'));const fin=run('ENCOUNTER.lines[firstMove][encReply][0]');run("chessTap('"+fin.slice(0,2)+"');chessTap('"+fin.slice(2,4)+"')");assert(run('state.stage===6'));run('drawBridgeProps()');assert(run('BRIDGE_PROPS.filter(bridgePropVisible).length===1'));
run("interact('bram')");click('choice0');assert(get('dialogBody').innerHTML.includes('item-echo.webp'));click('takeItem');assert(run("state.stage===7&&state.chapterDone&&has('echo')"));
run("guildHall('arcane')");click('guildSecond');assert(run("guildRank('arcane')===3"));click('leaveRoom');run("state.chapterNumber=2;guildHall('warden')");click('guildSecond');assert(run("guildRank('warden')===3"));click('leaveRoom');run('state.chapterNumber=1');
assert(run("!eligibleForInvitation()"));console.log('Chapter I does not expose the delayed secret society.');
console.log('Full chapter flow: NPC → item → ledger → alchemy → watchfires → chess → completion. XP',run('state.xp'));
// Backup format preserves valid current progress, manual saves and recovery.
const backup=run('AdventureSaves.backup(snapshot(),saveBook)');
assert(run('!!AdventureSaves.parseBackup('+JSON.stringify(backup)+',fresh())'));
assert(!run('AdventureSaves.parseBackup({format:"lucid-square-adventure",version:1,active:{stage:4,x:44,y:44},book:{slots:[]}},fresh())'));
run('showJournal("quests")');assert(get('dialogBody').innerHTML.includes('Completed'));click('journalClose');
console.log('Backup schema: complete export/import round-trip, invalid incomplete progress rejected.');
const third=boot();assert(third.run('state.stage===7 && state.chapterDone && !overlayOpen'));assert(third.run("guildRank('arcane')===3&&guildRank('warden')===3&&has('cottageSeal')"));
console.log('Reload retained completed quest, guild ranks, rewards and skipped opening modal.');
third.run('state.chapterNumber=3;state.xp=600;state.renown=5');assert(third.run('eligibleForInvitation()'));third.run('secretInvitation(true)');assert(third.run('state.secret.invited&&!eligibleForInvitation()'));third.get('acceptInvite').onclick();assert(third.run('state.secret.accepted'));
console.log('Future chapter invitation eligibility and one-time delivery verified; Chapter I remains hidden.');

// Art-ground footprint: traverse the visible lane behind the well, never its stone base.
assert(third.run('nav.segment(1010,300,800,300)&&nav.segment(800,285,1010,285)&&!walk(900,391)'));
const walkWell=boot();walkWell.run("npcs.forEach((a,i)=>{a.x=[1125,1145,645,570][i];a.y=[380,427,280,370][i];a.way=[];a.wait=99999;a.patrolGoal=null});hero.x=1010;hero.y=300;goToGround({x:800,y:300})");
let passedBehind=false;
for(let i=0;i<400&&walkWell.run('hero.destination!==null');i++){walkWell.run('tick(lastTime+16)');assert(walkWell.run('walk(hero.x,hero.y)'));if(walkWell.run('heroBehindWell()'))passedBehind=true}
assert(passedBehind&&walkWell.run('Math.hypot(hero.x-800,hero.y-300)<5'));
console.log('Well lane: hero crosses behind the roof in both directions; physical base remains blocked.');
memory.clear();const early=boot(),earlyClick=id=>early.get(id).onclick();
earlyClick('enter');earlyClick('creatorNext');earlyClick('creatorNext');earlyClick('recommended');earlyClick('creatorFinish');assert(early.run("state.stage===0&&targetAvailable('sigil')&&worldItemEls.has('sigil')&&!markerEls.has('sigil')&&worldItemEls.has('moonleaf')&&worldItemEls.has('veilwater')&&!worldItemEls.has('emberdust')"));
early.run("interact('veilwater')");assert(early.get('dialogBody').innerHTML.includes('will not open')&&!early.get('dialogBody').innerHTML.includes('id="openCache"'));earlyClick('leaveCache');
early.run("interact('sigil')");assert(early.get('dialogBody').innerHTML.includes('Leave it for now'));earlyClick('cancelLoot');assert(early.run("!has('sigil')&&worldItemEls.has('sigil')"));
early.run("interact('sigil')");earlyClick('takeItem');assert(early.run("has('sigil')&&state.stage===0&&!worldItemEls.has('sigil')"));
early.run("interact('bram')");assert(early.get('dialogBody').innerHTML.includes('already recovered'));earlyClick('choice0');assert(early.run("state.stage===2&&has('sigil')"));
early.run("room('forgeDoor')");assert(early.get('dialogBody').innerHTML.includes('Examine the hearth residue'));earlyClick('gatherForge');earlyClick('takeItem');assert(early.run("has('emberdust')&&state.stage===2"));
early.run("room('market')");assert(!early.get('dialogBody').innerHTML.includes('buy-veilwater'));
console.log('World persistence: early fragment & herb visible without quest labels; locked cache gates vial; prior fragment acknowledged; forge supplies contextual.');
// Same-screen options must not reset a long modal's scroll position.
memory.clear();const ui=boot();const uiClick=id=>ui.get(id).onclick();uiClick('enter');uiClick('creatorNext');uiClick('creatorNext');uiClick('recommended');uiClick('creatorFinish');
ui.run('cottagePuzzle()');ui.get('dialog').scrollTop=370;
const ironButton=ui.get('chest-Iron');uiClick('chest-Iron');
assert.strictEqual(ui.get('chest-Iron'),ironButton);assert.equal(ui.get('dialog').scrollTop,370);assert.equal(ui.get('chestStatus').textContent,'1/2 boxes selected');
uiClick('chest-Copper');assert.equal(ui.get('dialog').scrollTop,370);uiClick('openChests');
assert.equal(ui.get('dialog').scrollTop,370);assert(ui.get('chestStatus').textContent.includes('latches remain sealed'));
uiClick('roomBack');assert.equal(ui.get('dialog').scrollTop,0);
ui.run('knightCourier()');const courierMarkup=ui.get('dialogBody').innerHTML;
assert.equal((courierMarkup.match(/puzzle-icon--chest/g)||[]).length,1);
assert.equal((courierMarkup.match(/puzzle-icon--medallion/g)||[]).length,3);
assert.equal((courierMarkup.match(/puzzle-icon--pillar/g)||[]).length,4);
assert(courierMarkup.includes('assets/royal/wn.png'));
ui.get('dialog').scrollTop=244;uiClick('kc-1-2');assert.equal(ui.get('dialog').scrollTop,244);
uiClick('guildBack');assert.equal(ui.get('dialog').scrollTop,0);
ui.run('close(); hero.x=680;hero.y=680;npcs.forEach((a,i)=>{a.x=[1125,1145,645,570][i];a.y=[380,427,280,370][i];a.way=[];a.wait=99999;a.patrolGoal=null});initCam();camera(.016);panCamera(-100,12)');
const fixed=ui.run('({x:cam.x,y:cam.y,z:cam.zoom})');ui.run('goToGround({x:1000,y:620})');
for(let i=0;i<240;i++)ui.run('tick(lastTime+16)');
assert(ui.run('cam.manual&&Math.hypot(cam.x-('+fixed.x+'),cam.y-('+fixed.y+'))<0.01'));assert(ui.run('hero.x>850'));
ui.run('joy.x=-1;joy.y=0');for(let i=0;i<20;i++)ui.run('tick(lastTime+16)');assert(ui.run('cam.manual&&Math.hypot(cam.x-('+fixed.x+'),cam.y-('+fixed.y+'))<0.01'));
ui.run('joy.x=0;centerOnHero()');assert(ui.run('!cam.manual&&cam.recenter'));
console.log('UI regression: long modal selection, wrong answer, changed view, knight move, tap and joystick keep manual camera fixed; explicit recenter works.');
const earlyCipherSolutions=[];
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++){
 if(new Set([a,b,c,d]).size!==4)continue;
 if(a+b+c+d===14&&a+c===8&&d===2*b&&c>a)earlyCipherSolutions.push(''+a+b+c+d)
}
assert.deepEqual(earlyCipherSolutions,['3254']);
assert(ui.run("ALCHEMY_CIPHERS.village.answer==='3254'&&ALCHEMY_CIPHERS.late.answer==='86742'&&ALCHEMY_CIPHERS.late.reservedFor.includes('later realms')"));
ui.run("state.guilds.arcane=1;alchemyCipher()");assert(ui.get('dialogBody').innerHTML.includes('numbers from 1 to 6')&&!ui.get('dialogBody').innerHTML.includes('1 to 9'));
ui.get('cipherCode').value='1234';ui.get('dialog').scrollTop=140;uiClick('solveCipher');assert(ui.run("guildRank('arcane')===1"));assert(ui.get('cipherStatus').textContent.includes('try again'));assert.equal(ui.get('dialog').scrollTop,140);assert.equal(ui.get('cipherCode').value,'1234');uiClick('cipherHint');assert(ui.get('cipherStatus').textContent.includes('combined total'));ui.get('cipherCode').value='3254';uiClick('solveCipher');assert(ui.run("guildRank('arcane')===2"));
console.log('Balanced cipher has exactly one solution out of 360 four-dial distinct permutations; original advanced cipher reserved; retries and hints preserve input and scroll.');
// A persistent quest header must never break map touch coordinates.
ui.run("cam.x=-205;cam.y=-90;cam.zoom=1.25;$('viewport').getBoundingClientRect=()=>({left:4,top:117,width:422,height:650})");
const local=ui.run('screenLocal(204,317)'),world=ui.run('worldxy(204,317)');
assert.equal(local.x,200);assert.equal(local.y,200);assert.equal(world.x,324);assert.equal(world.y,232);
const point=ui.run("(()=>{const p=screenLocal(204,317);return {tap:[p.x,p.y],expected:[(p.x-cam.x)/cam.zoom,(p.y-cam.y)/cam.zoom]}})()");
assert.equal(point.expected[0],324);
console.log('Inset viewport pointer conversion: header offset removed before camera transform.');


early.run("state.stage=0;state.discoveries=[];state.started=true;close();resetBridgeClerics();drawBridgeProps();hero.x=1175;hero.y=450;resetBridgeBarks()");
assert(early.run("BRIDGE_PROPS.filter(bridgePropVisible).length===2&&bridgeClerics.length===3&&bridgeClerics.every(g=>!g.hidden&&g.x>WARD_GATE_X&&nav.walk(g.x,g.y))&&bridgePropArt(BRIDGE_PROPS[0])==='ward-wall'&&targetAvailable('ward')"));
early.run("interact('ward')");assert(early.get('dialogBody').innerHTML.includes('Three hostile clerics')&&!early.get('dialogBody').innerHTML.includes('id="useElixir"'));early.run("close();hero.x=1270;hero.y=450;resetBridgeBarks();updateBridgeBarks(1000)");
assert(early.get('npcBark').textContent.includes('Dominion Acolyte'));assert(early.run('bridgeClerics[0].shoutUntil===2850'));
early.run('updateBridgeBarks(4200)');assert(early.get('npcBark').textContent.includes('High Warden Malrec'));
early.run('updateBridgeBarks(7400)');assert(early.get('npcBark').textContent.includes('KEEP YOUR HANDS FROM THE FLAME'));
early.run('updateBridgeBarks(10600)');assert(early.run('bridgeBark.index===3'));
early.run('hero.x=900;hero.y=500;updateBridgeBarks(12000)');assert(early.run('bridgeBark.index===0&&!bridgeBark.inside'));
assert(early.run("bridgeHit({x:1328,y:420})==='ward'"));
// Guards act according to roles; only one patrols initially. Stationary poses
// are distinct art, not map decorations or synthetic bobbing.
early.run('hero.x=900;hero.y=500;resetBridgeClerics();resetBridgeBarks()');
const guardStart=early.run('bridgeClerics.map(g=>({x:g.x,y:g.y}))'),guardFrames=guardStart.map(()=>new Set()),guardMax=guardStart.map(()=>0),guardModes=guardStart.map(()=>new Set());
let allWalkingFrames=0;
for(let i=0;i<1500;i++){
 early.run('tick(lastTime+16)');
 const gs=early.run('bridgeClerics.map(g=>({x:g.x,y:g.y,frame:g.lastFrame,mode:g.behavior.mode}))');
 if(gs.every(g=>g.mode==='travel'))allWalkingFrames++;
 for(let j=0;j<3;j++){guardModes[j].add(gs[j].mode);guardFrames[j].add(gs[j].frame);guardMax[j]=Math.max(guardMax[j],Math.hypot(gs[j].x-guardStart[j].x,gs[j].y-guardStart[j].y));assert(early.run('nav.walk('+gs[j].x+','+gs[j].y+')')&&gs[j].x>1328)}
 if(i===190){assert(guardMax[0]<1&&guardMax[1]<1,'the attendant and commander must not march');assert(guardMax[2]>10,'sentry should make rounds')}
}
assert(allWalkingFrames<18,'three guards must not move in a synchronized line');
for(let i=0;i<3;i++)assert(guardFrames[i].size>=3,'independent animated poses '+i);
assert(guardModes[0].has('study')&&guardModes[0].has('inspect')&&guardModes[1].has('command')&&guardModes[1].has('watch')&&guardModes[2].has('travel'));
assert(early.run("bridgeClerics.every(g=>!g.label.toLowerCase().includes('first')&&!g.label.toLowerCase().includes('second'))"));
for(const f of ['ward-cleric-walk-atlas.webp','ward-acolyte-walk-atlas.webp','ward-wall.webp','ward-wall-lit.webp'])assert(fs.statSync(root+'assets/'+f).size>10000);
early.run('hero.x=1190;hero.y=470;goToGround({x:1530,y:485})');
for(let i=0;i<400;i++){early.run('tick(lastTime+16)');assert(early.run('hero.x<=WARD_STOP_X'))}
early.run('joy.x=1;joy.y=0');for(let i=0;i<120;i++){early.run('tick(lastTime+16)');assert(early.run('hero.x<=WARD_STOP_X'))}early.run('joy.x=0;joy.y=0;clearHeroRoute()');
assert(early.run('heroSafePosition({x:1500,y:480}).x<=WARD_STOP_X'));
assert(early.run('wardBlocks()&&bridgePropVisible(BRIDGE_PROPS[0])'));
early.run('state.stage=4;state.discoveries=["wardRevealed"]');assert(early.run('wardBlocks()&&bridgePropArt(BRIDGE_PROPS[0])==="ward-wall-lit"'));
early.run('state.stage=5;resetBridgeClerics();hero.x=1294;hero.y=460;goTo("chief")');assert(early.run('!wardBlocks()&&!bridgePropVisible(BRIDGE_PROPS[0])&&targetForStage()==="chief"'));
for(let i=0;i<900&&!early.run('overlayOpen');i++)early.run('tick(lastTime+16)');
assert(early.run('overlayOpen&&hero.x>WARD_GATE_X'),'after opening, hero must physically cross and approach the Warden');
assert(early.get('dialogBody').innerHTML.includes('Accept the chess challenge'));
console.log('Bridge encounter: distinct commander, ritual attendant and sentry behaviors, independently animated gestures and patrols; wall blocks tap and joystick; blue wall persists until puzzle is solved; hero crosses and approaches actual Warden.');

const {AlderwatchQuest:Q}=require('./dist/realm-quest.js');
const sample={stage:0,bag:[],discoveries:[]};
assert.equal(Q.advance(sample,5),0,'cannot skip quest dependencies');
assert.equal(Q.advance({...sample,bag:['sigil']},1),2,'earlier discovery still counts');
assert.equal(Q.advance({...sample,stage:3},4),3,'no potion, no ritual');
assert.equal(Q.advance({...sample,stage:4},5),4,'ward must be revealed');
assert.equal(Q.advance({...sample,stage:4,discoveries:['wardRevealed']},5),5);
assert.equal(Q.target({...sample,stage:5}),'chief');assert(!Q.barrier('bridge',{...sample,stage:5}));
console.log('Shared quest definition: skips rejected, earlier finds recognized, ritual requirements enforced, target and gate derived from same quest state.');

// Character creation is orthogonal to campaign state and validated at save boundaries.
const RC=require('./dist/character.js');
for(const id of RC.ids){
 const allocation=RC.recommended(id);assert(RC.validAllocation(id,allocation));
 const c=RC.create({classId:id,appearance:RC.defaultAppearance(id,'female'),name:'Test Hero',background:'scholar',alignment:'Lawful Good',allocation},330);
 assert.equal(c.classId,id);assert.equal(RC.totals(c,330).level,4);assert.equal(RC.totals(c,330).attributePoints,3);assert.equal(RC.totals(c,330).skillPoints,3);
 assert(RC.allocate(c,330,'constitution'));assert(RC.train(c,330,'focus'));
 assert(RC.ability(c,330,RC.CLASSES[id].ability));assert(!RC.ability(c,330,RC.CLASSES[id].ability));
 assert(RC.addGear(c,'amulet'));let wisdom=RC.totals(c,330).stats.wisdom;assert(RC.equip(c,330,'amulet'));assert.equal(RC.totals(c,330).stats.wisdom,wisdom+1);assert(!('mana' in RC.totals(c,330))&&!('mana' in c));
 c.health=1;assert(RC.drink(c,330));assert(c.health>1);
 const re=RC.sanitize(JSON.parse(JSON.stringify(c)),330);assert.equal(re.classId,id);assert.equal(re.appearance,c.appearance);assert.deepEqual(re.used,c.used);assert.equal(re.equipped.amulet,'amulet');assert.equal(re.health,c.health);assert.equal(re.attributeRanks.constitution,1);
 for(const gender of ['male','female']){const skin=RC.defaultAppearance(id,gender);assert.equal(RC.appearanceGender(skin),gender);assert(fs.statSync(root+'assets/character/portrait-'+skin+'.webp').size>10000);if(skin!=='arcanist')assert(fs.statSync(root+'assets/character/hero-'+skin+'.webp').size>25000)}assert(RC.CLASSES[id].origin.length>75);
}
for(const id of [...RC.ids,'skills'])assert(fs.statSync(root+'assets/character/ability-'+id+'.webp').size>1000);
for(const id of Object.keys(RC.ITEMS))assert(fs.statSync(root+'assets/character/gear-'+id+'.webp').size>1000);
const legacy=RC.sanitize(null,671,true);assert(legacy.created&&legacy.legacyReview&&legacy.classId==='arcanist');assert.equal(RC.totals(legacy,671).level,7);
const bad=RC.recommended('knight');bad.strength=20;assert(!RC.validAllocation('knight',bad));
memory.clear();let char=boot();const cc=id=>{assert.equal(typeof char.get(id).onclick,'function',id);char.get(id).onclick()};
cc('enter');cc('chooseClass-knight');cc('creatorNext');cc('appearance-ranger');cc('background-courtier');cc('alignment-3');cc('creatorNext');cc('recommended');cc('creatorFinish');
assert(char.run("state.character.classId==='knight'&&state.character.appearance==='ranger'&&state.character.background==='courtier'&&state.character.alignment==='Lawful Neutral'&&!overlayOpen"));
cc('characterOpen');cc('charTab-skills');cc('charTab-equipment');cc('gearDetail-sword');cc('gearAction');
assert(char.run("!state.character.equipped.main"));cc('gearAction');assert(char.run("state.character.equipped.main==='sword'"));cc('gearBack');cc('charClose');
char.run("room('forgeDoor')");cc('useAbility-might');assert(char.run("state.character.used.includes('might')&&state.xp===20"));cc('abilityContinue');char.run("close();state.coins=20;room('market')");cc('shopgear-amulet');cc('confirmGear');assert(char.run("state.character.gear.amulet===1&&state.coins===13"));
char.run('close();save()');const resumedChar=boot();assert(resumedChar.run("state.character.classId==='knight'&&state.character.appearance==='ranger'&&state.character.used.includes('might')&&state.character.gear.amulet===1"));
console.log('Character system: eight classes, independent appearance, creation allocation, legacy migration, level attributes/skills, unique signature ability, equipment, purchase and save/reload validated.');

// Learned magic gates actions by permanent rank, not expendable points.
const mage=RC.base('arcanist',200,{legacy:true});assert(RC.hasSkill(mage,'focus',1));assert(!RC.hasSkill(mage,'focus',2));
mage.skillRanks.focus=0;assert(!RC.canAbility(mage,200,'arcane'));assert(RC.train(mage,200,'focus'));assert(RC.canAbility(mage,200,'arcane'));
const learned=mage.skillRanks.focus;assert(RC.ability(mage,200,'arcane'));assert.equal(mage.skillRanks.focus,learned);assert(RC.train(mage,200,'focus'));assert(RC.hasSkill(mage,'focus',2));
const oldCharacter={...RC.base('arcanist',330,{legacy:true}),version:1,mana:0,skillRanks:{lore:0,craft:1,explore:1,resolve:0,speech:0,focus:1}};oldCharacter.gear.amulet=1;oldCharacter.equipped.amulet='amulet';
const migrated=RC.sanitize(oldCharacter,330);assert(!('mana' in migrated));assert.equal(migrated.skillRanks.focus,2);assert.equal(migrated.skillRanks.craft,1);assert.equal(migrated.equipped.amulet,'amulet');assert.equal(RC.totals(migrated,330).skillPoints,1);assert.deepEqual(RC.sanitize(JSON.parse(JSON.stringify(migrated)),330),migrated);
// The review URL starts independently and can safely repeat the character creator.
const originalReviewSave=boot('');originalReviewSave.run("state.started=true;state.xp=150;state.character.created=true;state.character.name='Original hero';save()");
const review=boot('?review=profiles');const rv=id=>{assert.equal(typeof review.get(id).onclick,'function',id);review.get(id).onclick()};
assert(review.run('!state.started&&state.xp===0&&profileReview'));
rv('enter');rv('chooseClass-mystic');rv('creatorNext');rv('creatorNext');assert(review.run('Object.values(creatorDraft.allocation).every(n=>n===0)'));assert(review.get('dialogBody').innerHTML.includes('6 points available'));assert(review.get('dialogBody').innerHTML.includes('Apply recommendation'));rv('attr-plus-wisdom');assert(review.get('dialogBody').innerHTML.includes('5 points available'));rv('clearAllocation');assert(review.get('dialogBody').innerHTML.includes('6 points available'));rv('recommended');assert(review.get('dialogBody').innerHTML.includes('0 points available'));rv('creatorFinish');assert(review.run("state.character.classId==='mystic'&&state.character.skillRanks.focus===1"));
rv('characterOpen');assert(!/mana/i.test(review.get('dialogBody').innerHTML));rv('charTab-skills');assert(review.get('dialogBody').innerHTML.includes('Arcana rank 1'));assert(!/mana/i.test(review.get('dialogBody').innerHTML));rv('charClose');
rv('menu');assert(review.get('dialogBody').innerHTML.includes('Try another character'));rv('reset');rv('confirmReset');assert(review.run('!state.started&&state.xp===0&&overlayOpen'));rv('enter');assert(review.get('dialogBody').innerHTML.includes('Choose your class'));const originalReload=boot('');assert(originalReload.run("state.character.name==='Original hero'&&state.xp===150"));
console.log('Permanent Arcana ranks, version 1 migration, review isolation and safe character restart confirmed.');

// Creation, all gender models and new class abilities are independently verified.
assert.deepEqual(RC.ids.map(RC.className),['Fighter','Paladin','Ranger','Rogue','Wizard','Cleric','Druid','Bard']);
assert.equal(Object.keys(RC.APPEARANCES).length,16);
for(const id of RC.ids){const male=RC.create({classId:id,appearance:RC.defaultAppearance(id,'male'),background:'scholar',alignment:'Neutral Good',allocation:RC.recommended(id)},0);const female=RC.create({classId:id,appearance:RC.defaultAppearance(id,'female'),background:'scholar',alignment:'Neutral Good',allocation:RC.recommended(id)},0);assert.equal(male.gender,'male');assert.equal(female.gender,'female');assert.deepEqual(RC.totals(male,0),RC.totals(female,0));assert.equal(RC.sanitize(female,0).appearance,female.appearance)}
const priorFighter=RC.sanitize({...RC.base('knight',200,{legacy:true}),version:2,appearance:'knight'},200);assert.equal(priorFighter.gender,'female');assert.equal(priorFighter.appearance,'knight');assert.equal(priorFighter.classId,'knight');
memory.clear();const newclass=boot('?qa=eight-classes');const gc=id=>{assert.equal(typeof newclass.get(id).onclick,'function',id);newclass.get(id).onclick()};gc('enter');assert(newclass.get('dialogBody').innerHTML.includes('portrait-knight-m.webp'));gc('gender-female');assert(newclass.get('dialogBody').innerHTML.includes('portrait-knight.webp'));gc('chooseClass-paladin');assert(newclass.get('dialogBody').innerHTML.includes('council surrendered'));gc('creatorNext');gc('creatorNext');gc('recommended');gc('creatorFinish');assert(newclass.run("state.character.gender==='female'&&state.character.appearance==='paladin-f'&&state.character.classId==='paladin'"));newclass.run("room('apothecary')");gc('useAbility-oath');assert(newclass.run("state.character.used.includes('oath')&&state.renown===2"));gc('abilityContinue');newclass.run("close();state.character=RealmCharacter.create({classId:'druid',appearance:'druid-m',name:'Druid',background:'wanderer',alignment:'Neutral Good',allocation:RealmCharacter.recommended('druid')},state.xp);room('apothecary')");gc('useAbility-verdant');assert(newclass.run("state.character.used.includes('verdant')&&state.character.gear.restorative===3"));
console.log('All eight class stories, 16 gender appearances, equal mechanics by gender, old appearance preservation and distinct Paladin/Druid actions verified.');

// Installed-window resize regression: transient cold-load geometry, then settled portrait and rotate.
const cameraQA=boot();
const cRun=cameraQA.run;
const covered='cam.zoom*W>=bounds().w-.001 && cam.zoom*H>=bounds().h-.001 && cam.x<=.001 && cam.y<=.001 && cam.x+W*cam.zoom>=bounds().w-.001 && cam.y+H*cam.zoom>=bounds().h-.001';
cRun("viewBounds={w:430,h:150};initCam();camera(.016);$('viewport').clientWidth=430;$('viewport').clientHeight=780;updateViewportBounds()");
assert(cRun(covered),'cold-installed portrait resize must fill entire map viewport');
cRun("zoomBy(.001);for(let i=0;i<70;i++)camera(.016)");
assert(cRun(covered),'maximum zoom-out must not show black bars');
cRun("panCamera(-25,-15);$('viewport').clientWidth=780;$('viewport').clientHeight=430;updateViewportBounds()");
assert(cRun('cam.manual'));assert(cRun(covered),'landscape rotation must fill the world and preserve camera mode');
cRun("centerOnHero();camera(.016);$('viewport').clientWidth=430;$('viewport').clientHeight=780;updateViewportBounds()");
assert(cRun(covered),'rotation back to portrait must fill both axes');
const renderer=fs.readFileSync(root+'renderer-trial.js','utf8'),gameSource=fs.readFileSync(root+'game.js','utf8');
assert(renderer.includes('this.load.spritesheet(initialSkin,skinPath(initialSkin)'));
assert(!renderer.includes("Object.keys(RealmCharacter.APPEARANCES).filter"));
assert(!gameSource.includes("Object.keys(RealmCharacter.APPEARANCES).filter(id=>id!=='arcanist').map"));
assert(gameSource.includes("if(schedule)requestAnimationFrame(tick)"));
assert(renderer.includes("updateViewportBounds();density=viewportDensity();this.scale.resize"));
assert(gameSource.includes('class="intro-logo" src="assets/icon-192.png"'));
console.log('Cold portrait/landscape, max zoom-out, single animation loop, lazy hero textures and reduced intro-logo payload: passed.');

const resolution=require(root+'render-resolution.js');
assert.equal(resolution.nextCap(Array(120).fill(16.7),3,430),null);
assert(Math.abs(resolution.nextCap(Array(120).fill(33),3,430)-2.55)<.001);
assert.equal(resolution.nextCap(Array(120).fill(33),2,430),null);
assert.equal(resolution.nextCap(Array(120).fill(33),3,720),null);
assert.equal(resolution.nextCap(Array(80).fill(33),3,430),null);
console.log('Adaptive mobile graphics: sustained slow frames lower render density only when needed; normal frame rate retains full resolution.');
