'use strict';
// Shared by every adventure scene. Scene data defines the walkable ground, not the art's bounding box.
class RealmNavigation {
 constructor({width,height,ground,obstacles=[],cell=10,radius=10}) {
  Object.assign(this,{width,height,ground,obstacles,cell,radius});
  this.cols=Math.ceil(width/cell);this.rows=Math.ceil(height/cell);
  this.size=this.cols*this.rows;
  // Fine, padded collision mask: constant-time cost during every animation frame.
  this.unit=4;this.fw=Math.ceil(width/this.unit);this.fh=Math.ceil(height/this.unit);
  const total=this.fw*this.fh,rawMask=new Uint8Array(total);
  for(let i=0;i<total;i++)rawMask[i]=this.raw((i%this.fw+.5)*this.unit,(Math.floor(i/this.fw)+.5)*this.unit)?1:0;
  this.mask=new Uint8Array(total);
  const pad=Math.ceil((radius+2)/this.unit),checks=[];
  for(let yy=-pad;yy<=pad;yy++)for(let xx=-pad;xx<=pad;xx++)if(xx*xx+yy*yy<=(pad+.25)**2)checks.push([xx,yy]);
  for(let i=0;i<total;i++)if(rawMask[i]){const x=i%this.fw,y=Math.floor(i/this.fw);if(checks.every(([dx,dy])=>x+dx>=0&&x+dx<this.fw&&y+dy>=0&&y+dy<this.fh&&rawMask[(y+dy)*this.fw+x+dx]))this.mask[i]=1}
  // A scene uses one continuous walking surface; routes to other maps are explicit portals.
  const visited=new Uint8Array(total);let biggest=[];
  for(let i=0;i<total;i++)if(this.mask[i]&&!visited[i]){let q=[i];visited[i]=1;for(let k=0;k<q.length;k++){let j=q[k],x=j%this.fw,y=Math.floor(j/this.fw);for(let v of [x>0?j-1:-1,x<this.fw-1?j+1:-1,y>0?j-this.fw:-1,y<this.fh-1?j+this.fw:-1])if(v>=0&&this.mask[v]&&!visited[v]){visited[v]=1;q.push(v)}}if(q.length>biggest.length)biggest=q}
  this.mask.fill(0);for(let i of biggest)this.mask[i]=1;
  this.grid=new Uint8Array(this.size);
  for(let i=0;i<this.size;i++){const p=this.pos(i);this.grid[i]=this.walk(p.x,p.y)?1:0}
  this.links=Array.from({length:this.size},()=>[]);
  for(let i=0;i<this.size;i++)if(this.grid[i]){
   const x=i%this.cols,y=Math.floor(i/this.cols),p=this.pos(i);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=this.cols||yy>=this.rows)continue;
    const j=yy*this.cols+xx;if(!this.grid[j])continue;
    if(dx&&dy&&(!this.grid[y*this.cols+xx]||!this.grid[yy*this.cols+x]))continue;
    const q=this.pos(j);if(this.segment(p.x,p.y,q.x,q.y))this.links[i].push(j)
   }
  }
  // Flood-fill once so arrival positions never snap across an inaccessible wall.
  this.component=new Int32Array(this.size).fill(-1);let c=0;
  for(let i=0;i<this.size;i++)if(this.grid[i]&&this.component[i]<0){
   const q=[i];this.component[i]=c;
   for(let k=0;k<q.length;k++)for(const j of this.links[q[k]])if(this.component[j]<0){this.component[j]=c;q.push(j)}
   c++;
  }
 }
 static inside(x,y,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
 raw(x,y){return x>2&&x<this.width-2&&y>2&&y<this.height-2&&this.ground.some(p=>RealmNavigation.inside(x,y,p))&&!this.obstacles.some(p=>RealmNavigation.inside(x,y,p))}
 walk(x,y){const xx=Math.floor(x/this.unit),yy=Math.floor(y/this.unit);return xx>=0&&xx<this.fw&&yy>=0&&yy<this.fh&&!!this.mask[yy*this.fw+xx]}
 pos(i){return {x:(i%this.cols+.5)*this.cell,y:(Math.floor(i/this.cols)+.5)*this.cell}}
 blocked(x,y,actors=[]){return actors.some(a=>Math.hypot(x-a.x,y-a.y)<(a.r||29))}
 segment(x,y,xx,yy,actors=[]){
  // Exact coverage of the fine raster, including both sides when a line passes a cell corner.
  if(!this.walk(x,y)||!this.walk(xx,yy))return false;
  const dx=xx-x,dy=yy-y,d2=dx*dx+dy*dy;
  for(const a of actors){const t=d2?Math.max(0,Math.min(1,((a.x-x)*dx+(a.y-y)*dy)/d2)):0;if(Math.hypot(x+t*dx-a.x,y+t*dy-a.y)<(a.r||29))return false}
  const u=this.unit,m=this.mask,w=this.fw,h=this.fh;
  let cx=Math.floor(x/u),cy=Math.floor(y/u),ex=Math.floor(xx/u),ey=Math.floor(yy/u),sx=Math.sign(dx),sy=Math.sign(dy);
  const ok=(i,j)=>i>=0&&i<w&&j>=0&&j<h&&m[j*w+i];
  let tx=dx?((sx>0?(cx+1)*u:cx*u)-x)/dx:Infinity,ty=dy?((sy>0?(cy+1)*u:cy*u)-y)/dy:Infinity;
  const ix=dx?u/Math.abs(dx):Infinity,iy=dy?u/Math.abs(dy):Infinity;
  while(cx!==ex||cy!==ey){
   if(cx===ex){cy+=sy;ty+=iy}
   else if(cy===ey){cx+=sx;tx+=ix}
   else if(Math.abs(tx-ty)<1e-9){if(!ok(cx+sx,cy)||!ok(cx,cy+sy))return false;cx+=sx;cy+=sy;tx+=ix;ty+=iy}
   else if(tx<ty){cx+=sx;tx+=ix}else{cy+=sy;ty+=iy}
   if(!ok(cx,cy))return false
  }
  return true
 }

 nearest(x,y,{component=-1,actors=[],from=null}={}){
  if(from){
   // The start is always near the actor's feet. Test nearest candidates first rather than
   // checking long line segments from one end of the entire map.
   const cx=Math.floor(x/this.cell),cy=Math.floor(y/this.cell);
   for(let radius=1;radius<=4;radius++){let candidates=[];
    for(let yy=Math.max(0,cy-radius);yy<=Math.min(this.rows-1,cy+radius);yy++)
     for(let xx=Math.max(0,cx-radius);xx<=Math.min(this.cols-1,cx+radius);xx++){
      const i=yy*this.cols+xx;if(!this.grid[i]||component>=0&&this.component[i]!==component)continue;const p=this.pos(i);if(!this.blocked(p.x,p.y,actors))candidates.push([i,(p.x-x)**2+(p.y-y)**2]);
     }
    candidates.sort((a,b)=>a[1]-b[1]);
    for(const [i] of candidates){const p=this.pos(i);if(this.segment(from.x,from.y,p.x,p.y,actors))return i}
   }
   return -1
  }
  let best=-1,dist=Infinity;
  for(let i=0;i<this.size;i++){if(!this.grid[i]||component>=0&&this.component[i]!==component)continue;
   const p=this.pos(i),dd=(p.x-x)**2+(p.y-y)**2;if(dd>=dist||this.blocked(p.x,p.y,actors))continue;
   if(from&&!this.segment(from.x,from.y,p.x,p.y,actors))continue;
   best=i;dist=dd;
  }
  return best
 }
 project(x,y){if(this.walk(x,y))return {x,y};const i=this.nearest(x,y);return i<0?null:this.pos(i)}
 findPath(from,to,actors=[]){
  if(!this.walk(from.x,from.y))return [];
  // Never pretend a nearby actor has disappeared. Callers first walk out of an overlap.
  if(this.blocked(from.x,from.y,actors))return [];
  if(this.segment(from.x,from.y,to.x,to.y,actors))return [to];
  let start=this.nearest(from.x,from.y,{from,actors});if(start<0)return [];
  let goal=this.nearest(to.x,to.y,{component:this.component[start],actors});if(goal<0)return [];
  if(Math.hypot(this.pos(goal).x-to.x,this.pos(goal).y-to.y)>90)return [];
  const exact=this.walk(to.x,to.y)&&!this.blocked(to.x,to.y,actors)&&Math.hypot(this.pos(goal).x-to.x,this.pos(goal).y-to.y)<this.cell*1.5?to:this.pos(goal);
  if(this.segment(from.x,from.y,exact.x,exact.y,actors))return [exact];
  const prev=new Int32Array(this.size).fill(-1),g=new Float64Array(this.size).fill(Infinity),done=new Uint8Array(this.size);
  const gp=this.pos(goal),score=i=>g[i]+Math.hypot(this.pos(i).x-gp.x,this.pos(i).y-gp.y);
  const heap=[];function push(i){let j=heap.length;heap.push(i);while(j){let p=(j-1)>>1;if(score(heap[p])<=score(i))break;heap[j]=heap[p];j=p;heap[j]=i}}
  function pop(){const first=heap[0],last=heap.pop();if(heap.length){let j=0;heap[0]=last;while(true){const l=j*2+1,r=l+1;if(l>=heap.length)break;let k=r<heap.length&&score(heap[r])<score(heap[l])?r:l;if(score(heap[k])>=score(last))break;heap[j]=heap[k];heap[k]=last;j=k}}return first}
  g[start]=0;push(start);
  while(heap.length){const i=pop();if(done[i])continue;done[i]=1;
   if(i===goal){let route=[];for(let j=goal;j>=0;j=prev[j]){route.push(this.pos(j));if(j===start)break}route.reverse();if(this.segment(route.at(-1).x,route.at(-1).y,exact.x,exact.y,actors))route.push(exact);
    let result=[],p=from;for(let j=0;j<route.length;){let k=route.length-1;while(k>j&&!this.segment(p.x,p.y,route[k].x,route[k].y,actors))k--;if(!this.segment(p.x,p.y,route[k].x,route[k].y,actors))return [];if(Math.hypot(p.x-route[k].x,p.y-route[k].y)>1)result.push(route[k]);p=route[k];j=k+1}return result.length?result:[exact];
   }
   const p=this.pos(i);for(const j of this.links[i]){if(done[j])continue;const q=this.pos(j);if(actors.length&&!this.segment(p.x,p.y,q.x,q.y,actors))continue;
    let ng=g[i]+Math.hypot(p.x-q.x,p.y-q.y);if(ng<g[j]){prev[j]=i;g[j]=ng;push(j)}
   }
  }
  return []
 }
}
if(typeof module!=='undefined')module.exports=RealmNavigation;
