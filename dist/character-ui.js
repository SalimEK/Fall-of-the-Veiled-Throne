'use strict';
const characterPortrait=id=>'assets/character/portrait-'+(RealmCharacter.APPEARANCES[id]?id:'arcanist')+'.webp';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const gearArt=id=>'assets/character/gear-'+id+'.webp';
function gearIcon(id,cls='gear-icon'){return '<img class="'+cls+'" src="'+gearArt(id)+'" alt="">'}
function classCard(id,selected,gender,prefix='chooseClass'){const c=RealmCharacter.CLASSES[id];return '<button class="hero-class-card '+(selected?'selected':'')+'" id="'+prefix+'-'+id+'" aria-pressed="'+selected+'"><img src="'+characterPortrait(RealmCharacter.defaultAppearance(id,gender))+'" alt=""><span><strong>'+esc(c.name)+'</strong><small>'+esc(c.tag)+'</small></span>'+(selected?'<i aria-hidden="true">✓</i>':'')+'</button>'}
let creatorDraft=null,creatorLegacy=false;
function genderPicker(D){return '<div class="gender-picker" role="group" aria-label="Character gender">'+['male','female'].map(g=>'<button id="gender-'+g+'" class="'+(D.gender===g?'selected':'')+'" aria-pressed="'+(D.gender===g)+'">'+cap(g)+'</button>').join('')+'</div>'}
const unallocated=()=>Object.fromEntries(RealmCharacter.ATTR.map(k=>[k,0]));
function beginCharacterCreation(legacy=false){
 const c=state.character,cls=legacy?c.classId:'arcanist';
 creatorLegacy=legacy;creatorDraft={classId:cls,gender:legacy?RealmCharacter.appearanceGender(c.appearance):'male',appearance:legacy?c.appearance:RealmCharacter.defaultAppearance(cls),name:legacy&&c.name!=='Wanderer'?c.name:'',background:legacy?c.background:'wanderer',alignment:legacy?c.alignment:'Neutral Good',allocation:legacy?{...c.allocation}:unallocated()};
 showCreator(1)
}
function creatorName(){const el=$('heroName');if(el&&typeof el.value==='string')creatorDraft.name=el.value}
function creatorHeader(step,title){return '<div class="creator-brand"><small>FALL OF THE VEILED THRONE</small><h2>'+esc(title)+'</h2><p class="gold">Step '+step+' of 3</p></div>'}
function showCreator(step){
 const D=creatorDraft,R=RealmCharacter,cls=R.CLASSES[D.classId];
 let content='',title='';
 if(step===1){
  title='Choose your class';
  content='<label class="char-label">Gender</label>'+genderPicker(D)+'<div class="hero-class-grid">'+R.ids.map(id=>classCard(id,D.classId===id,D.gender)).join('')+'</div><div class="card class-description"><b>'+esc(cls.name)+'</b><p>'+esc(cls.description)+'</p><h3 class="origin-heading">Your origin</h3><p class="origin-story">'+esc(cls.origin)+'</p><small>+'+2+' '+cap(cls.stats[0])+' · +2 '+cap(cls.stats[1])+' · '+esc(R.ABILITIES[cls.ability].name)+'</small></div><button class="primary wide" id="creatorNext">Continue</button>';
 }else if(step===2){
  title='Create your identity';
  content='<label class="char-label" for="heroName">Character name</label><input class="char-input" id="heroName" maxlength="36" placeholder="Wanderer" value="'+esc(D.name)+'" autocomplete="off"><h3>Gender & appearance</h3>'+genderPicker(D)+'<p class="char-muted">Choose a portrait and animated character. Appearance does not alter your skills.</p><div class="appearance-grid">'+R.appearancesFor(D.gender).map(id=>'<button id="appearance-'+id+'" class="appearance-card '+(D.appearance===id?'selected':'')+'" aria-label="'+R.appearanceName(id)+' '+cap(D.gender)+' appearance" aria-pressed="'+(D.appearance===id)+'"><img src="'+characterPortrait(id)+'" alt="">'+(D.appearance===id?'<i>✓</i>':'')+'</button>').join('')+'</div><h3>Background</h3><div class="profile-options">'+Object.entries(R.BACKGROUNDS).map(([id,v])=>'<button id="background-'+id+'" class="'+(D.background===id?'selected':'')+'" aria-pressed="'+(D.background===id)+'"><b>'+esc(v.name)+'</b><small>'+esc(v.desc)+'</small></button>').join('')+'</div><h3>Alignment</h3><p class="char-muted">Your starting values. Your decisions can change them over time.</p><div class="alignment-grid">'+R.ALIGNMENTS.map((v,i)=>'<button id="alignment-'+i+'" class="'+(D.alignment===v?'selected':'')+'" aria-pressed="'+(D.alignment===v)+'">'+esc(v)+'</button>').join('')+'</div><div class="row"><button id="creatorBack" class="ghost">Back</button><button class="primary" id="creatorNext">Continue</button></div>';
 }else{
  title='Shape your attributes';
  const base=R.initial(D.classId),remaining=6-Object.values(D.allocation).reduce((a,b)=>a+b,0);
  content='<div class="card char-summary"><b>'+esc(D.name||'Wanderer')+' · '+esc(cls.name)+'</b><p>'+esc(D.alignment)+' · '+esc(R.BACKGROUNDS[D.background].name)+'</p><strong class="gold">'+remaining+' points available</strong></div><div class="creation-attrs">'+R.ATTR.map(k=>'<div class="creation-attr"><div><b>'+cap(k)+'</b><small>'+esc(R.ATTR_DESC[k])+'</small></div><div class="stat-counter"><button id="attr-minus-'+k+'" aria-label="Decrease '+k+'" '+(!D.allocation[k]?'disabled':'')+'>−</button><strong>'+(base[k]+D.allocation[k])+'</strong><button id="attr-plus-'+k+'" aria-label="Increase '+k+'" '+(remaining<1||base[k]+D.allocation[k]>=16?'disabled':'')+'>+</button></div></div>').join('')+'</div><button id="recommended" class="ghost wide">Apply recommendation</button><button id="clearAllocation" class="ghost wide">Reset allocation</button><div class="row"><button class="ghost" id="creatorBack">Back</button><button class="primary" id="creatorFinish" '+(!R.validAllocation(D.classId,D.allocation)?'disabled':'')+'>'+(creatorLegacy?'Confirm character':'Begin adventure')+'</button></div>';
 }
 if(creatorLegacy)content+='<button class="ghost room-leave" id="cancelCreator">Keep existing character</button>';
 show(creatorHeader(step,title)+content,{closeable:false,viewKey:'character:create:'+step});
 if(step===1||step===2)for(const g of ['male','female'])bind('gender-'+g,()=>{if(D.gender===g)return;if(step===2)creatorName();D.gender=g;D.appearance=R.defaultAppearance(D.classId,g);showCreator(step)});
 if(step===1){for(const id of R.ids)bind('chooseClass-'+id,()=>{if(D.classId===id)return;D.classId=id;D.appearance=R.defaultAppearance(id,D.gender);D.allocation=unallocated();showCreator(1)});bind('creatorNext',()=>showCreator(2))}
 if(step===2){
  if($('heroName'))$('heroName').oninput=creatorName;
  for(const id of R.appearancesFor(D.gender))bind('appearance-'+id,()=>{creatorName();D.appearance=id;showCreator(2)});
  for(const id of Object.keys(R.BACKGROUNDS))bind('background-'+id,()=>{creatorName();D.background=id;showCreator(2)});
  R.ALIGNMENTS.forEach((v,i)=>bind('alignment-'+i,()=>{creatorName();D.alignment=v;showCreator(2)}));bind('creatorNext',()=>{creatorName();showCreator(3)});bind('creatorBack',()=>{creatorName();showCreator(1)})
 }
 if(step===3){
  for(const k of R.ATTR){bind('attr-minus-'+k,()=>{if(D.allocation[k]>0){D.allocation[k]--;showCreator(3)}});bind('attr-plus-'+k,()=>{if(Object.values(D.allocation).reduce((a,b)=>a+b,0)<6&&R.initial(D.classId)[k]+D.allocation[k]<16){D.allocation[k]++;showCreator(3)}})}
  bind('recommended',()=>{D.allocation=R.recommended(D.classId);showCreator(3)});bind('clearAllocation',()=>{D.allocation=unallocated();showCreator(3)});bind('creatorBack',()=>showCreator(2));
  bind('creatorFinish',()=>{const c=creatorLegacy?R.personalize(state.character,D,state.xp):R.create(D,state.xp);if(!c)return;state.character=c;state.started=true;creatorDraft=null;syncHeroArt();refresh();save();close();if(creatorLegacy)showCharacter();else toast('Your journey begins.')})
 }
 if(creatorLegacy)bind('cancelCreator',()=>{creatorDraft=null;showCharacter()})
}
function bar(label,value,max,color){return '<div class="char-bar '+color+'"><div><b>'+esc(label)+'</b><small>'+value+' / '+max+'</small></div><i><span style="width:'+Math.max(0,Math.min(100,max?value/max*100:0))+'%"></span></i></div>'}
function charTabs(tab){return '<div class="character-tabs">'+[['attributes','Attributes'],['skills','Skills'],['equipment','Equipment'],['journal','Journal']].map(([id,label])=>'<button id="charTab-'+id+'" class="'+(id===tab?'selected':'')+'">'+label+'</button>').join('')+'</div>'}
function showCharacter(tab='attributes'){
 const R=RealmCharacter,c=state.character,t=R.totals(c,state.xp),cls=R.CLASSES[c.classId],ab=R.ABILITIES[cls.ability];if(!['attributes','skills','equipment'].includes(tab))tab='attributes';
 const header='<div class="character-head"><div class="character-portrait"><img src="'+characterPortrait(c.appearance)+'" alt="'+esc(R.appearanceName(c.appearance))+' portrait"></div><div class="character-identity"><h2>'+esc(c.name)+'</h2><b>'+esc(cls.name)+' · '+cap(c.gender)+' · Level '+t.level+'</b><small>'+esc(c.alignment)+' · '+esc(R.BACKGROUNDS[c.background].name)+'</small>'+bar('XP',state.xp%100,100,'experience')+bar('Health',c.health,t.health,'health')+'</div></div>';
 let body='';
 if(tab==='attributes'){
  body='<details class="card origin-card"><summary>Your origin</summary><p>'+esc(cls.origin)+'</p></details><div class="character-section-head"><h3>Attributes</h3><small>'+t.attributePoints+' available</small></div><div class="character-stats">'+R.ATTR.map((k,i)=>'<div class="character-stat"><span class="stat-art stat-art-'+i+'" aria-hidden="true"></span><div><small>'+cap(k)+'</small><strong>'+t.stats[k]+'</strong></div>'+(t.attributePoints?'<button class="char-plus" id="levelAttr-'+k+'" aria-label="Increase '+k+'" '+(R.initial(c.classId)[k]+c.allocation[k]+c.attributeRanks[k]>=20?'disabled':'')+'>+</button>':'')+'</div>').join('')+'</div><div class="character-section-head"><h3>Abilities</h3><small>'+t.skillPoints+' skill points</small></div><div class="character-abilities"><button id="heroAbility"><img src="assets/character/ability-'+c.classId+'.webp" alt=""><b>'+esc(ab.name)+'</b></button><button id="heroSkills"><img src="assets/character/ability-skills.webp" alt=""><b>Skills & magic</b></button></div><h3>Equipment</h3><div class="equipment-summary">'+Object.entries(c.equipped).map(([slot,id])=>'<button id="gearDetail-'+id+'">'+gearIcon(id)+'<small>'+esc(R.ITEMS[id].name)+'</small></button>').join('')+'</div>';
 }else if(tab==='skills'){
  body='<h3>Signature ability</h3><div class="ability-detail"><img src="assets/character/ability-'+c.classId+'.webp" alt=""><div><b>'+esc(ab.name)+'</b><p>'+esc(ab.desc)+'</p><small>'+esc(ab.where)+' · '+(ab.skill?R.SKILLS[ab.skill].name+' rank '+ab.rank+' · ':'')+cap(ab.attr)+' '+ab.min+'</small><button class="primary small-button" id="findAbility">Find opportunity</button></div></div><div class="character-section-head"><h3>Learned skills</h3><small>'+t.skillPoints+' points available</small></div><div class="skill-list">'+Object.entries(R.SKILLS).map(([id,v])=>'<div class="skill-row"><div><b>'+esc(v.name)+' · Rank '+c.skillRanks[id]+'/3</b><small>'+esc(v.desc)+'</small></div><button id="train-'+id+'" '+(t.skillPoints<1||c.skillRanks[id]>=3?'disabled':'')+'>Train</button></div>').join('')+'</div><p class="char-muted">Training improves your options outside chess. Guild rank develops separately.</p>';
 }else{
  body='<h3>Equipment slots</h3><div class="equipment-slots">'+Object.entries(R.SLOTS).map(([slot,label])=>{const id=c.equipped[slot];return '<button id="slot-'+slot+'" class="equipment-slot">'+(id?gearIcon(id):'<span class="slot-empty">—</span>')+'<b>'+esc(label)+'</b><small>'+esc(id?R.ITEMS[id].name:'Empty')+'</small></button>'}).join('')+'</div><h3>Owned gear and supplies</h3><div class="equipment-grid">'+Object.entries(c.gear).filter(([id,q])=>q>0).map(([id,q])=>'<button id="gearDetail-'+id+'">'+gearIcon(id)+'<b>'+esc(R.ITEMS[id].name)+'</b><small>'+(Object.values(c.equipped).includes(id)?'Equipped':id==='restorative'?'Quantity: '+q:'In satchel')+'</small></button>').join('')+'</div><p class="char-muted">Select an item to inspect its effects, equip it or use it.</p>';
 }
 const review=c.legacyReview?'<button id="personalizeHero" class="ghost wide">Personalize your existing character</button>':'';
 show('<small class="kicker">FALL OF THE VEILED THRONE · CHARACTER</small>'+header+charTabs(tab)+body+review+'<button id="charClose" class="ghost room-leave">Return to adventure</button>',{viewKey:'character:sheet:'+tab});
 for(const v of ['attributes','skills','equipment'])bind('charTab-'+v,()=>showCharacter(v));bind('charTab-journal',()=>showJournal());
 bind('charClose',close);if(c.legacyReview)bind('personalizeHero',()=>beginCharacterCreation(true));
 for(const k of R.ATTR)bind('levelAttr-'+k,()=>{if(R.allocate(c,state.xp,k)){save();showCharacter('attributes')}});
 bind('heroAbility',()=>showCharacter('skills'));bind('heroSkills',()=>showCharacter('skills'));bind('findAbility',()=>{if(c.used.includes(cls.ability)){toast('You have already completed this opportunity.');return}close();const id=ab.target;if(id==='moonleaf'&&has('moonleaf')||id==='mira')return goTo('apothecary');if(id==='oren')return goTo('market');goTo(id);});
 for(const k of Object.keys(R.SKILLS))bind('train-'+k,()=>{if(R.train(c,state.xp,k)){save();showCharacter('skills')}});
 for(const [id,q] of Object.entries(c.gear))if(q>0)bind('gearDetail-'+id,()=>showGearDetail(id,()=>showCharacter('equipment')));
 for(const slot of Object.keys(R.SLOTS))bind('slot-'+slot,()=>{const id=c.equipped[slot];if(id)showGearDetail(id,()=>showCharacter('equipment'));else toast('Select a compatible item from owned gear.')})
}
function showGearDetail(id,returnTo=()=>showCharacter('equipment')){
 const R=RealmCharacter,c=state.character,item=R.ITEMS[id];if(!item||!(c.gear[id]>0))return returnTo();
 const equipped=Object.values(c.equipped).includes(id),effects=Object.entries(item.bonus).map(([k,v])=>'+'+v+' '+cap(k)).join(' · '),t=R.totals(c,state.xp);
 show('<small class="kicker">YOUR GEAR</small><h2>'+esc(item.name)+'</h2><div class="gear-detail-art">'+gearIcon(id)+'</div><p>'+esc(item.desc)+'</p>'+(effects?'<div class="card gold">'+esc(effects)+'</div>':'')+(item.slot?'<button class="primary wide" id="gearAction">'+(equipped?'Unequip':'Equip '+esc(R.SLOTS[item.slot]))+'</button>':'<button class="primary wide" id="gearDrink" '+(c.health>=t.health?'disabled':'')+'>Drink restorative draught ('+c.gear[id]+')</button>')+'<button class="ghost room-leave" id="gearBack">Back</button>',{viewKey:'character:item:'+id});
 bind('gearBack',returnTo);bind('gearAction',()=>{if(R.equip(c,state.xp,id)){save();showGearDetail(id,returnTo)}});
 bind('gearDrink',()=>{if(R.drink(c,state.xp)){save();returnTo();toast('Vitality restored.')}})
}
function shopGear(id,returnTo){
 const R=RealmCharacter,c=state.character,item=R.ITEMS[id];if(!item?.price)return returnTo();
 const price=R.discount(c,item.price),owned=id!=='restorative'&&c.gear[id]>0;
 show('<small class="kicker">OREN’S PROVISIONS</small><h2>'+esc(item.name)+'</h2><div class="gear-detail-art">'+gearIcon(id)+'</div><p>'+esc(item.desc)+'</p><p class="gold">'+price+' copper crowns · You have '+state.coins+'</p><button class="primary wide" id="confirmGear" '+(owned||state.coins<price?'disabled':'')+'>'+(owned?'Already owned':'Purchase')+'</button><button class="ghost room-leave" id="gearBack">Back to shop</button>');
 bind('gearBack',returnTo);bind('confirmGear',()=>{if(state.coins>=price&&R.addGear(c,id)){state.coins-=price;save();returnTo()}})
}
function abilityButton(id,label){return RealmCharacter.CLASSES[state.character.classId].ability===id&&!state.character.used.includes(id)?'<button class="signature-action" id="useAbility-'+id+'">'+esc(label||RealmCharacter.ABILITIES[id].name)+(RealmCharacter.ABILITIES[id].skill?' <small>· '+esc(RealmCharacter.SKILLS[RealmCharacter.ABILITIES[id].skill].name)+' '+RealmCharacter.ABILITIES[id].rank+'</small>':'')+'</button>':''}
function abilityReward(id,line,returnTo,reward=null){
 const R=RealmCharacter,c=state.character;if(!R.ability(c,state.xp,id)){toast('This action requires '+(R.ABILITIES[id].skill?R.SKILLS[R.ABILITIES[id].skill].name+' rank '+R.ABILITIES[id].rank+' and ':'')+cap(R.ABILITIES[id].attr)+' '+R.ABILITIES[id].min+'.');return}
 if(reward)reward();clue(line);gain(20);show('<small class="kicker">CLASS ABILITY</small><h2>'+esc(R.ABILITIES[id].name)+'</h2><div class="gear-detail-art"><img src="assets/character/ability-'+c.classId+'.webp" alt=""></div><p>'+esc(line)+'</p><p class="gold">+20 XP</p><button class="primary wide" id="abilityContinue">Continue</button>');bind('abilityContinue',returnTo)
}
