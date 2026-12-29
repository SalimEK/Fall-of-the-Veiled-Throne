'use strict';
// Persistent character rules; renderer/UI/quest independent. Numeric adventure XP
// retains the prototype's level curve until the campaign balance is approved.
const RealmCharacter=(()=>{
 const ATTR=['strength','dexterity','constitution','intelligence','wisdom','charisma'];
 const ATTR_DESC={strength:'Force, heavy objects and intimidation.',dexterity:'Precision, agility, locks and stealth.',constitution:'Health, resilience and resistance to hazards.',intelligence:'Research, deciphering and spellcraft.',wisdom:'Perception, tracking and remedies.',charisma:'Persuasion, bargaining and leadership.'};
 const CLASSES={
 knight:{name:'Fighter',tag:'Might and resolve',stats:['strength','constitution'],ability:'might',weapon:'sword',description:'Move heavy obstacles, protect those in danger and withstand adversity.',origin:'You once guarded a caravan on the roads of Nonabel. When the Dominion seized the crossings, you refused to abandon the people under your protection. A coded message from a survivor points you toward Alderwatch.'},
 paladin:{name:'Paladin',tag:'Oaths and honor',stats:['strength','charisma'],ability:'oath',weapon:'sunblade',description:'Earn trust through solemn pledges, defend the innocent and uncover the truth behind broken oaths.',origin:'Your order swore to safeguard the realm, but its council surrendered to the Dominion. You carry its abandoned sun emblem, determined to discover who betrayed the covenant. A healer in Alderwatch has asked for help.'},
 ranger:{name:'Ranger',tag:'Tracks and trails',stats:['dexterity','wisdom'],ability:'track',weapon:'bow',description:'Read the land, locate resources, and uncover hidden paths.',origin:'For years you watched the ancient woodland roads. The Dominion drove the forest guides from their homes and a missing scout left a trail toward Alderwatch. You follow it, hoping to find the truth.'},
 rogue:{name:'Rogue',tag:'Stealth and locks',stats:['dexterity','charisma'],ability:'lock',weapon:'dagger',description:'Study concealed mechanisms, find subtle approaches and infiltrate.',origin:'You learned to survive among the traders of the old capital. A stolen ledger revealed a conspiracy within the ruling circle, and now its owners are hunting you. A courier who escaped toward Alderwatch may know more.'},
 arcanist:{name:'Wizard',tag:'Arcane sight',stats:['intelligence','wisdom'],ability:'arcane',weapon:'staff',description:'Reveal concealed magic, understand ancient wards, and master alchemy.',origin:'Your former teacher vanished after finding a forbidden enchantment woven through the Dominion’s seals. Among the last pages of the missing spellbook was the name Alderwatch. You follow that clue, carrying the staff you inherited.'},
 mystic:{name:'Cleric',tag:'Blessings and healing',stats:['wisdom','constitution'],ability:'ward',weapon:'scepter',description:'Heal, purify curses and decipher sacred protective rites.',origin:'You tended the sick at a sanctuary whose doors were closed by the Dominion. A strange curse has begun spreading through nearby villages. Mira of Alderwatch sent word of a flame that no ordinary remedy can extinguish.'},
 druid:{name:'Druid',tag:'Nature and hidden remedies',stats:['wisdom','constitution'],ability:'verdant',weapon:'rootstaff',description:'Interpret nature’s signs, discover hidden remedies and restore corrupted places.',origin:'Your sacred grove has grown silent as the Dominion’s wards poison the old waterways. A message woven into the roots led you to Alderwatch’s fountain, where a trace of the ancient natural magic still survives.'},
 envoy:{name:'Bard',tag:'Stories and persuasion',stats:['charisma','intelligence'],ability:'insight',weapon:'lute',description:'Uncover forgotten stories, read motives, negotiate and gain the trust of strangers.',origin:'You traveled from court to village collecting songs and accounts of the old covenant. After a peace gathering was betrayed and its witnesses scattered, you discovered an unfinished verse containing a name: Alderwatch.'}
 };
 // Keep previous internal class and appearance IDs so all old saves migrate losslessly.
 const GENDER_SKINS={knight:{male:'knight-m',female:'knight'},paladin:{male:'paladin-m',female:'paladin-f'},ranger:{male:'ranger',female:'ranger-f'},rogue:{male:'rogue-m',female:'rogue'},arcanist:{male:'arcanist',female:'arcanist-f'},mystic:{male:'mystic-m',female:'mystic'},druid:{male:'druid-m',female:'druid-f'},envoy:{male:'envoy',female:'envoy-f'}};
 const APPEARANCES=Object.fromEntries(Object.entries(GENDER_SKINS).flatMap(([classId,skins])=>Object.entries(skins).map(([gender,id])=>[id,{classId,gender}])));
 const defaultAppearance=(id,gender='male')=>GENDER_SKINS[id]?.[gender]||'arcanist';
 const appearanceGender=id=>APPEARANCES[id]?.gender||'male';
 const appearanceName=id=>CLASSES[APPEARANCES[id]?.classId]?.name||'Wizard';
 const appearancesFor=gender=>Object.keys(CLASSES).map(id=>defaultAppearance(id,gender));
 const BACKGROUNDS={scholar:{name:'Scholar',skill:'lore',desc:'Research and lore'},artisan:{name:'Artisan',skill:'craft',desc:'Crafting and appraisal'},wanderer:{name:'Wanderer',skill:'explore',desc:'Exploration and finding resources'},soldier:{name:'Former Soldier',skill:'resolve',desc:'Discipline and resilience'},courtier:{name:'Courtier',skill:'speech',desc:'Etiquette and diplomacy'}};
 const ALIGNMENTS=['Lawful Good','Neutral Good','Chaotic Good','Lawful Neutral','True Neutral','Chaotic Neutral','Lawful Evil','Neutral Evil','Chaotic Evil'];
 const ALIGN_DESC={Lawful:'Values order and commitments.',Neutral:'Balances rules and circumstances.',Chaotic:'Values independence over imposed rules.',Good:'Acts to help others.',Evil:'Pursues self-interest without regard for others.',True:'Balances personal and collective priorities.'};
 const ABILITIES={
 arcane:{name:'Detect Arcana',target:'ward',where:'The bridge brazier',attr:'intelligence',min:12,skill:'focus',rank:1,desc:'Read the brazier’s concealed magic; gain contextual knowledge, not a solution.'},
 might:{name:'Break Obstruction',target:'forgeDoor',where:'Bram’s forge',attr:'strength',min:12,desc:'Help free the jammed apprentice bench drawer. Discover what was left inside.'},
 track:{name:'Track',target:'moonleaf',where:'The fountain garden',attr:'wisdom',min:12,desc:'Identify useful medicinal leaves in the existing garden and prepare a restorative remedy.'},
 lock:{name:'Lockcraft',target:'veilwater',where:'The stone cache by the bridge',attr:'dexterity',min:12,desc:'Study the cache’s latch and learn how its courier marks function. The route code is still required.'},
 ward:{name:'Protective Ward',target:'mira',where:'Mira the healer',attr:'wisdom',min:12,skill:'focus',rank:1,desc:'Aid Mira with a protective blessing and restore your own vitality.'},
 oath:{name:'Oath of Protection',target:'apothecary',where:'Mira’s apothecary',attr:'charisma',min:12,desc:'Make a solemn promise of protection; reassure the villagers and earn their trust.'},
 verdant:{name:'Verdant Communion',target:'moonleaf',where:'The fountain garden',attr:'wisdom',min:12,skill:'focus',rank:1,desc:'Read the ancient water and gather existing medicinal plants to create additional remedies.'},
 insight:{name:'Insight',target:'oren',where:'Oren the merchant',attr:'charisma',min:12,desc:'Earn Oren’s confidence through conversation without paying for his information.'}
 };
 const SKILLS={lore:{name:'Lore',attr:'intelligence',desc:'Read ancient inscriptions and interpret historical clues.'},craft:{name:'Potioncraft',attr:'intelligence',desc:'Improve recovery from crafted and purchased remedies.'},explore:{name:'Exploration',attr:'wisdom',desc:'Earn two additional XP per rank from new discoveries.'},resolve:{name:'Resolve',attr:'constitution',desc:'Increase maximum health.'},speech:{name:'Persuasion',attr:'charisma',desc:'Negotiate lower prices with village merchants.'},focus:{name:'Arcana',attr:'wisdom',desc:'Rank 1: detect enchantments and use simple wards. Higher ranks unlock more concealed passages and advanced magic.'}};
 const ITEMS={
 lute:{name:'Goldenwood Lute',slot:'main',bonus:{charisma:1},art:14,desc:'A finely carved instrument used to share the old stories of Nonabel.'},
 sunblade:{name:'Suncrest Blade',slot:'main',bonus:{charisma:1},art:12,desc:'A ceremonial blade and shield bearing the old order’s sun emblem.'},
 rootstaff:{name:'Verdant Staff',slot:'main',bonus:{wisdom:1},art:13,desc:'A living wooden staff crowned with a jade crystal.'},
 staff:{name:'Amethyst Staff',slot:'main',bonus:{intelligence:1},art:0,desc:'A focus for magical insight.'},
 sword:{name:'Fighter’s Blade',slot:'main',bonus:{strength:1},art:1,desc:'A sturdy blade and symbol of resolve.'},
 bow:{name:'Woodland Bow',slot:'main',bonus:{dexterity:1},art:2,desc:'Built for travel and careful aim.'},
 dagger:{name:'Shadow Dagger',slot:'main',bonus:{dexterity:1},art:3,desc:'A narrow tool for subtle work.'},
 scepter:{name:'Luminous Scepter',slot:'main',bonus:{wisdom:1},art:4,desc:'A conduit for protective magic.'},
 scroll:{name:'Bard’s Ballad Manuscript',slot:'main',bonus:{charisma:1},art:5,desc:'An illuminated collection of songs, tales and verses.'},
 robe:{name:'Traveler’s Mantle',slot:'body',bonus:{health:5},art:6,desc:'Warm clothing for the roads of Nonabel.'},
 boots:{name:'Roadworn Boots',slot:'feet',bonus:{dexterity:1},art:7,desc:'Reliable footwear for uneven ground.'},
 amulet:{name:'Amethyst Amulet',slot:'amulet',bonus:{wisdom:1},art:8,price:8,desc:'An enchanted amulet that improves perception and wisdom.'},
 ring:{name:'Silver Signet',slot:'ring',bonus:{charisma:1},art:9,price:7,desc:'A finely crafted signet ring.'},
 satchel:{name:'Adventurer’s Satchel',slot:'satchel',bonus:{},art:10,desc:'Holds supplies and keepsakes.'},
 restorative:{name:'Restorative Draught',slot:null,bonus:{},art:11,price:3,desc:'Restores 24 health before Potioncraft bonuses.'}
 };
 const SLOTS={main:'Main hand',body:'Body',feet:'Feet',amulet:'Amulet',ring:'Ring',satchel:'Satchel'};
 const ids=Object.keys(CLASSES),className=id=>CLASSES[id]?.name||CLASSES.arcanist.name;
 const int=(v,lo,hi,f=lo)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.floor(v))):f;
 const level=xp=>1+Math.floor(int(xp,0,1e9,0)/100);
 const zero=keys=>Object.fromEntries(keys.map(k=>[k,0]));
 const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
 function startingSkills(id,bg){const ranks=zero(Object.keys(SKILLS));ranks[BACKGROUNDS[bg].skill]=1;if(id==='arcanist'||id==='mystic'||id==='druid')ranks.focus=1;return ranks}
 const initial=(id)=>Object.fromEntries(ATTR.map(k=>[k,10+(CLASSES[id].stats.includes(k)?2:0)]));
 function recommended(id){const a=zero(ATTR);a[CLASSES[id].stats[0]]=3;a[CLASSES[id].stats[1]]=2;let third=ATTR.find(k=>!CLASSES[id].stats.includes(k)&&k==='constitution')||ATTR.find(k=>!CLASSES[id].stats.includes(k));a[third]=1;return a}
 function validAllocation(id,a){return ATTR.every(k=>Number.isInteger(a?.[k])&&a[k]>=0&&initial(id)[k]+a[k]<=16)&&sum(Object.fromEntries(ATTR.map(k=>[k,a[k]])))===6}
 function base(id='arcanist',xp=0,{legacy=false}={}){
  if(!CLASSES[id])id='arcanist';const bg='wanderer',weapon=CLASSES[id].weapon;
  const c={version:3,created:legacy,legacyReview:legacy,name:'Wanderer',classId:id,appearance:defaultAppearance(id),gender:'male',background:bg,alignment:'Neutral Good',order:0,morality:1,allocation:recommended(id),attributeRanks:zero(ATTR),skillRanks:startingSkills(id,bg),gear:{[weapon]:1,robe:1,boots:1,satchel:1,restorative:1},equipped:{main:weapon,body:'robe',feet:'boots',satchel:'satchel'},used:[],health:null};
  const max=totals(c,xp);c.health=max.health;return c
 }
 function totals(c,xp){const lev=level(xp),stats=initial(c.classId),bonuses={health:0};for(const k of ATTR)stats[k]+=Number(c.allocation[k]||0)+Number(c.attributeRanks[k]||0);
  for(const id of Object.values(c.equipped||{})){const item=ITEMS[id];if(!item||!(c.gear[id]>0))continue;for(const [k,v] of Object.entries(item.bonus))if(k in stats)stats[k]+=v;else bonuses[k]=(bonuses[k]||0)+v}
  const health=Math.max(30,60+5*(stats.constitution-10)+5*(lev-1)+bonuses.health+4*(c.skillRanks.resolve||0));
  return {stats,health,level:lev,attributePoints:Math.max(0,lev-1-sum(c.attributeRanks)),skillPoints:Math.max(0,lev-1-sum(c.skillRanks)+sum(startingSkills(c.classId,c.background)))}
 }
 function sanitize(raw,xp,legacy=true){
  if(!raw||typeof raw!=='object')return base('arcanist',xp,{legacy});
  const id=CLASSES[raw.classId]?raw.classId:'arcanist',c=base(id,xp,{legacy:raw.created===true});
  c.legacyReview=raw.legacyReview===true;c.name=typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,36):'Wanderer';c.appearance=APPEARANCES[raw.appearance]?raw.appearance:defaultAppearance(id);c.gender=appearanceGender(c.appearance);
  c.background=BACKGROUNDS[raw.background]?raw.background:'wanderer';c.alignment=ALIGNMENTS.includes(raw.alignment)?raw.alignment:'Neutral Good';c.order=int(raw.order,-9,9,0);c.morality=int(raw.morality,-9,9,1);
  c.allocation=validAllocation(id,raw.allocation)?Object.fromEntries(ATTR.map(k=>[k,raw.allocation[k]])):recommended(id);
  let left=level(xp)-1;for(const k of ATTR){let n=int(raw.attributeRanks?.[k],0,Math.min(left,Math.max(0,20-initial(id)[k]-c.allocation[k])),0);c.attributeRanks[k]=n;left-=n}
  c.skillRanks=startingSkills(id,c.background);left=level(xp)-1;
  // Version 1 had no free class Arcana rank. Preserve earned ranks and refund any overflow.
  const oldBase=raw.version>=2?startingSkills(id,c.background):{[BACKGROUNDS[c.background].skill]:1};
  for(const k of Object.keys(SKILLS)){const n=int((raw.skillRanks?.[k]||0)-(oldBase[k]||0),0,Math.min(left,3-c.skillRanks[k]),0);c.skillRanks[k]+=n;left-=n}
  if(raw.gear&&typeof raw.gear==='object'){c.gear={};for(const k of Object.keys(ITEMS)){const q=int(raw.gear[k],0,k==='restorative'?99:1,0);if(q)c.gear[k]=q}}
  if(raw.equipped&&typeof raw.equipped==='object'){c.equipped={};for(const slot of Object.keys(SLOTS)){const k=raw.equipped[slot];if(ITEMS[k]?.slot===slot&&c.gear[k]>0)c.equipped[slot]=k}}
  c.used=Array.isArray(raw.used)?[...new Set(raw.used.filter(x=>typeof x==='string'&&x.length<120))].slice(0,1000):[];
  const m=totals(c,xp);c.health=int(raw.health,0,m.health,m.health);return c
 }
 function create(draft,xp=0){
  if(!CLASSES[draft.classId]||!APPEARANCES[draft.appearance]||!BACKGROUNDS[draft.background]||!ALIGNMENTS.includes(draft.alignment)||!validAllocation(draft.classId,draft.allocation))return null;
  const c=base(draft.classId,xp,{legacy:true});c.legacyReview=false;c.name=String(draft.name||'Wanderer').trim().slice(0,36)||'Wanderer';c.appearance=draft.appearance;c.gender=appearanceGender(c.appearance);c.background=draft.background;c.alignment=draft.alignment;c.allocation={...draft.allocation};c.skillRanks=startingSkills(c.classId,c.background);
  c.order=c.alignment.startsWith('Lawful')?3:c.alignment.startsWith('Chaotic')?-3:0;c.morality=c.alignment.endsWith('Good')?3:c.alignment.endsWith('Evil')?-3:0;const max=totals(c,xp);c.health=max.health;return c
 }
 function personalize(previous,draft,xp){
  if(!previous.legacyReview)return null;
  const next=create(draft,xp);if(!next)return null;
  next.used=[...previous.used];for(const id of ['amulet','ring','restorative']){const q=previous.gear[id]||0;if(q)next.gear[id]=q;else delete next.gear[id]}
  for(const slot of ['amulet','ring'])if(previous.equipped[slot]&&next.gear[previous.equipped[slot]])next.equipped[slot]=previous.equipped[slot];
  for(const k of ATTR)next.attributeRanks[k]=Math.min(previous.attributeRanks[k],Math.max(0,20-initial(next.classId)[k]-next.allocation[k]));
  let left=level(xp)-1;for(const k of Object.keys(SKILLS)){const earned=Math.max(0,previous.skillRanks[k]-startingSkills(previous.classId,previous.background)[k]),n=Math.min(earned,left,3-next.skillRanks[k]);next.skillRanks[k]+=n;left-=n}
  const total=totals(next,xp),old=totals(previous,xp);
  next.health=Math.max(1,Math.min(total.health,Math.round(previous.health/old.health*total.health)));
  return next
 }
 function allocate(c,xp,k){if(!ATTR.includes(k)||totals(c,xp).attributePoints<1||initial(c.classId)[k]+c.allocation[k]+c.attributeRanks[k]>=20)return false;c.attributeRanks[k]++;return true}
 function train(c,xp,k){if(!SKILLS[k]||totals(c,xp).skillPoints<1||c.skillRanks[k]>=3)return false;c.skillRanks[k]++;return true}
 function equip(c,xp,id){const item=ITEMS[id];if(!item?.slot||!c.gear[id])return false;if(c.equipped[item.slot]===id)delete c.equipped[item.slot];else c.equipped[item.slot]=id;const m=totals(c,xp);c.health=Math.min(c.health,m.health);return true}
 function addGear(c,id){if(!ITEMS[id])return false;if(id==='restorative')c.gear[id]=Math.min(99,(c.gear[id]||0)+1);else if(c.gear[id])return false;else c.gear[id]=1;return true}
 function restore(c,xp,full=false){const m=totals(c,xp),b=4*c.skillRanks.craft;c.health=Math.min(m.health,full?m.health:c.health+24+b)}
 function drink(c,xp){if(!c.gear.restorative)return false;const m=totals(c,xp);if(c.health>=m.health)return false;c.gear.restorative--;restore(c,xp);return true}
 function discount(c,price){return Math.max(1,price-(c.classId==='envoy'?1:0)-Math.min(2,c.skillRanks.speech))}
 // Learned ranks are durable knowledge: using a skill never depletes it.
 function hasSkill(c,id,rank=1){return !!SKILLS[id]&&Number.isInteger(rank)&&rank>=1&&rank<=3&&(c.skillRanks[id]||0)>=rank}
 function canAbility(c,xp,id){const a=ABILITIES[id];return !!a&&CLASSES[c.classId].ability===id&&!c.used.includes(id)&&totals(c,xp).stats[a.attr]>=a.min&&(!a.skill||hasSkill(c,a.skill,a.rank))}
 function ability(c,xp,id){if(!canAbility(c,xp,id))return false;c.used.push(id);return true}
 function deed(c,{order=0,morality=0}){c.order=int(c.order+order,-9,9,0);c.morality=int(c.morality+morality,-9,9,0);const a=c.order>=2?'Lawful':c.order<=-2?'Chaotic':'Neutral',b=c.morality>=2?'Good':c.morality<=-2?'Evil':'Neutral';c.alignment=a==='Neutral'&&b==='Neutral'?'True Neutral':a+' '+b}
 return Object.freeze({ATTR,ATTR_DESC,CLASSES,APPEARANCES,GENDER_SKINS,defaultAppearance,appearanceGender,appearanceName,appearancesFor,BACKGROUNDS,ALIGNMENTS,ALIGN_DESC,ABILITIES,SKILLS,ITEMS,SLOTS,ids,className,level,initial,recommended,validAllocation,base,totals,sanitize,create,personalize,allocate,train,equip,addGear,restore,drink,discount,hasSkill,canAbility,ability,deed});
})();
if(typeof module!=='undefined')module.exports=RealmCharacter;
