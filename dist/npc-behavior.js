'use strict';
// Renderer-independent actor behaviour. A routine is authored as purposeful stations,
// not as a repeated walk cycle. Locomotion, animation, speech and visibility are separate.
const RealmNPC=(()=>{
 const rand=(a,b,rng)=>a+(b-a)*rng();
 function reset(actor,profile,now=0){
  actor.profile=profile;
  actor.behavior={mode:profile.stations[0].action||'hold',station:0,remaining:profile.initialDelay??3,poseClock:0,pose:profile.initialPose??0,goal:null,shout:false,retreat:false,retry:0};
  actor.way=[];actor.blockedFor=0;actor.shoutUntil=0;actor.hidden=false
 }
 function speak(actor,now,{duration=1850,focus=null}={}){
  const b=actor.behavior;if(!b||actor.hidden)return;
  actor.shoutUntil=now+duration;b.mode='speak';actor.way=[];b.goal=null;b.remaining=0;
  if(focus&&Math.abs(focus.x-actor.x)>2)actor.flip=focus.x>actor.x;
 }
 function choosePose(actor,b,dt,rng){
  b.poseClock-=dt;
  if(b.poseClock<=0){
   const station=actor.profile.stations[b.station],options=station.poses||[0,1,3,0];
   // Real authored idle frames, held for human-scale intervals. No sprite bob.
   let choices=options.filter(p=>p!==b.pose);b.pose=(choices.length?choices:options)[Math.floor(rng()*(choices.length||options.length))];
   b.poseClock=rand(2.4,5.4,rng);
  }
 }
 function hold(actor,b,station,rng,extra=0){
  actor.way=[];b.goal=null;b.mode=station.action||'hold';b.remaining=rand(station.min??4,station.max??8,rng)+extra;
  if(typeof station.face==='boolean')actor.flip=station.face;
  actor.blockedFor=0;
 }
 function update(actor,dt,now,world){
  if(actor.hidden)return false;const b=actor.behavior,p=actor.profile,rng=world.random||Math.random;
  if(world.retreat&&!b.retreat){
   b.retreat=true;b.mode='retreat';b.goal=null;b.retry=0;actor.way=[];actor.shoutUntil=0
  }
  if(actor.shoutUntil>now){b.mode='speak';return false}
  if(b.mode==='speak'){hold(actor,b,p.stations[b.station],rng,2.2)}
  if(b.retreat){
   if(world.hasExited(actor)){actor.hidden=true;b.mode='departed';world.hide(actor);return false}
   b.retry=Math.max(0,b.retry-dt);
   if(!actor.way.length&&b.retry<=0){actor.way=world.route(actor,p.exit);b.retry=.8}
   const moved=actor.way.length?world.move(actor,dt):false;
   if(actor.blockedFor>.6){actor.way=[];actor.blockedFor=0;b.retry=.6}
   return moved
  }
  if(b.mode==='travel'){
   if(actor.way.length){
    const moved=world.move(actor,dt);
    if(actor.blockedFor>.55){b.mode='retry';b.remaining=.7;actor.way=[];actor.blockedFor=0;return moved}
    if(!actor.way.length){hold(actor,b,p.stations[b.station],rng)}
    return moved
   }
   hold(actor,b,p.stations[b.station],rng)
  }
  choosePose(actor,b,dt,rng);
  b.remaining-=dt;if(b.remaining>0)return false;
  if(b.mode!=='retry'){
   b.station=(b.station+1)%p.stations.length;
   b.goal=p.stations[b.station];
  }
  const goal=b.goal||p.stations[b.station];
  if(Math.hypot(actor.x-goal.x,actor.y-goal.y)<3){hold(actor,b,goal,rng);return false}
  actor.way=world.route(actor,goal);
  if(!actor.way.length){b.mode='retry';b.remaining=rand(.7,1.5,rng);return false}
  b.mode='travel';return world.move(actor,dt)
 }
 function pose(actor,moving,now){
  if(actor.shoutUntil>now)return 7;
  return moving?Math.floor(actor.phase)%6:8+(actor.behavior?.pose??0);
 }
 return Object.freeze({reset,speak,update,pose});
})();
if(typeof module!=='undefined')module.exports=RealmNPC;
