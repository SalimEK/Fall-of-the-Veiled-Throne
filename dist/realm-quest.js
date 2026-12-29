'use strict';
// Quest and world-state definitions stay separate from rendering, map input and
// dialogue UI. Numeric stage is retained exclusively for compatibility with old saves.
const RealmQuest=(()=>{
 const has=(s,id)=>Array.isArray(s.bag)&&s.bag.includes(id);
 const fact=(s,id)=>Array.isArray(s.discoveries)&&s.discoveries.includes(id);
 function define(stages,{earlyAdvance=null,barriers={}}={}){
  if(!stages.length||new Set(stages.map(s=>s.id)).size!==stages.length)throw Error('Invalid quest definition');
  const phase=s=>stages[s.stage]||stages[0];
  function advance(s,next){
   if(next===s.stage)return s.stage;
   if(next!==s.stage+1||next>=stages.length)return s.stage;
   const rule=stages[next].requires;
   if(rule&&!rule(s))return s.stage;
   return earlyAdvance?.(s,next)??next
  }
  return Object.freeze({
   stages,phase,advance,
   objective:s=>typeof phase(s).objective==='function'?phase(s).objective(s):phase(s).objective,
   target:s=>typeof phase(s).target==='function'?phase(s).target(s):phase(s).target,
   barrier:(id,s)=>Boolean(barriers[id]?.(s))
  })
 }
 return {define,has,fact};
})();
const AlderwatchQuest=RealmQuest.define([
 {id:'meet-bram',objective:'Find Bram the blacksmith.',target:'bram'},
 {id:'recover-sigil',objective:'Recover the fallen sigil at the fountain.',target:'sigil'},
 {id:'decode-ledger',objective:'Speak with Elara by the bridge.',target:'elara',requires:s=>RealmQuest.has(s,'sigil')},
 {id:'brew-elixir',objective:s=>['moonleaf','emberdust','veilwater'].every(i=>RealmQuest.has(s,i))?'Brew the Veilwalk Elixir in your satchel.':'Gather three ingredients and brew the Veilwalk Elixir.',target:s=>['moonleaf','emberdust','veilwater'].find(i=>!RealmQuest.has(s,i))||null,requires:s=>RealmQuest.has(s,'sigil')},
 {id:'reveal-watchfires',objective:s=>RealmQuest.fact(s,'wardRevealed')?'Solve the revealed Watchfires ward.':'Pour the elixir into the bridge brazier.',target:'ward',requires:s=>['moonleaf','emberdust','veilwater','elixir'].every(i=>RealmQuest.has(s,i))},
 {id:'confront-malrec',objective:'Cross the bridge and challenge Warden Malrec.',target:'chief',requires:s=>RealmQuest.fact(s,'wardRevealed')},
 {id:'return-to-bram',objective:'Return to Bram.',target:'bram'},
 {id:'chapter-complete',objective:'Chapter complete. Explore or review your journal.',target:null,requires:s=>s.chapterDone&&RealmQuest.has(s,'echo')}
],{earlyAdvance:(s,next)=>next===1&&RealmQuest.has(s,'sigil')?2:next,barriers:{bridge:s=>s.stage<5}});
if(typeof module!=='undefined')module.exports={RealmQuest,AlderwatchQuest};
