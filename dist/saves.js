'use strict';
// Shared local save format. No network or account storage.
const AdventureSaves=(()=>{
 const FORMAT='lucid-square-adventure',VERSION=1;
 const clone=o=>JSON.parse(JSON.stringify(o));
 const textList=x=>Array.isArray(x)?[...new Set(x.filter(s=>typeof s==='string'&&s.length<=2000))].slice(0,1000):[];
 const number=(v,otherwise=0,max=1e9)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):otherwise;
 const time=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))?new Date(s).toISOString():null;
 function state(raw,base){
  if(!raw||typeof raw!=='object'||!Number.isInteger(raw.stage)||raw.stage<0||raw.stage>7||!Number.isFinite(raw.x)||!Number.isFinite(raw.y))return null;
  const result={...clone(base),stage:raw.stage,x:number(raw.x,base.x,1600),y:number(raw.y,base.y,900)};
  for(const k of ['xp','renown','coins','riddleTries','wardTries','chessTries','chapterNumber'])result[k]=number(raw[k],base[k]);
  for(const k of ['chapterDone','voice'])result[k]=raw[k]===true;
  result.chapterNumber=Math.max(1,result.chapterNumber);
  result.started=raw.started===true||raw.stage>0;
  result.character=RealmCharacter.sanitize(raw.character,result.xp,result.started);
  result.bag=textList(raw.bag).filter(x=>['sigil','moonleaf','emberdust','veilwater','elixir','echo','fieldnotes','cottageSeal'].includes(x));
  if(result.stage===1&&result.bag.includes('sigil'))result.stage=2;
  for(const k of ['clues','discoveries','dialogSeen'])result[k]=textList(raw[k]);
  result.guilds={arcane:number(raw.guilds?.arcane,0,3),warden:number(raw.guilds?.warden,0,3)};
  result.secret={invited:raw.secret?.invited===true,accepted:raw.secret?.accepted===true};
  result.savedAt=time(raw.savedAt);
  result.conversations={};
  if(raw.conversations&&typeof raw.conversations==='object')for(const id of ['bram','elara','oren','mira','liora','garran']){
   const c=raw.conversations[id];if(c&&typeof c.line==='string')result.conversations[id]={line:c.line.slice(0,2000),at:time(c.at)};
  }
  return result;
 }
 const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
 function coherent(s){return !!s&&(!(s.stage>=2)||s.bag.includes('sigil'))&&(!(s.stage>=4)||['moonleaf','emberdust','veilwater','elixir'].every(x=>s.bag.includes(x)))&&(!(s.stage===7)||(s.chapterDone&&s.bag.includes('echo')))}
 function entry(raw,base){
  if(!raw||typeof raw.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(raw.id))return null;
  const s=state(raw.state,base),stamp=time(raw.at);return coherent(s)&&stamp?{id:raw.id,at:stamp,state:s}:null
 }
 function cleanBook(raw,base,strict=false){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.slots))return strict?null:{slots:[],previous:null};
  const slots=[],seen=new Set();
  if(raw.slots.length>200)return null;
  for(const x of raw.slots){const rec=entry(x,base);if(!rec||seen.has(rec.id)){if(strict)return null;continue}seen.add(rec.id);slots.push(rec)}
  let previous=raw.previous?entry(raw.previous,base):null;if(raw.previous&&!previous&&strict)return null;
  slots.sort((a,b)=>b.at.localeCompare(a.at));return {slots,previous}
 }
 function create(s,id=newId()){return {id,at:new Date().toISOString(),state:clone(s)}}
 function merge(a,b){
  const slots=a.slots.map(clone),ids=new Set(slots.map(x=>x.id));
  for(const rec of b.slots){const match=slots.find(x=>x.id===rec.id);
   if(match&&JSON.stringify(match.state)===JSON.stringify(rec.state))continue;
   const copy=clone(rec);if(ids.has(copy.id))copy.id=newId();ids.add(copy.id);slots.push(copy)
  }
  return {slots:slots.sort((x,y)=>y.at.localeCompare(x.at)),previous:a.previous}
 }
 function backup(active,book){return {format:FORMAT,version:VERSION,createdAt:new Date().toISOString(),active:clone(active),book:clone(book)}}
 function parseBackup(raw,base){
  if(raw?.format!==FORMAT||raw.version!==VERSION)return null;
  const active=state(raw.active,base),book=cleanBook(raw.book,base,true);
  return coherent(active)&&book?{active,book}:null
 }
 return {clone,state,cleanBook,create,merge,backup,parseBackup};
})();
if(typeof module!=='undefined')module.exports=AdventureSaves;
