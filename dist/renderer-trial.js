'use strict';
// This isolated comparison changes the presentation layer, not quests, navigation or saves.
// Phaser 3.90.0 (MIT) is bundled locally to keep the test independent of a CDN.
(()=> {
 const params=new URLSearchParams(location.search), desired=params.get('renderer')==='dom'?'dom':'phaser';
 let density=null;
 let mode=desired==='dom'?'Original HTML':'Loading Phaser…',ready=desired==='dom',engine=null,scene=null,frames=[],frameLast=0,fail='',active=0;
 const lab=document.createElement('button');lab.className='engine-lab';lab.textContent=mode;lab.setAttribute('aria-label','Engine comparison');document.querySelector('.identity > div').append(lab);
 function stats(){const vals=frames.slice().sort((a,b)=>a-b),count=vals.length;
  const by=p=>vals[Math.min(count-1,Math.floor(count*p))]||0;
  return {count,fps:count?Math.round(1000/(vals.reduce((a,b)=>a+b,0)/count)):0,p95:Math.round(by(.95)*10)/10,slow:vals.filter(x=>x>34).length};
 }
 function record(now){if(document.hidden||overlayOpen||!ready){frameLast=0;return}if(frameLast&&active>60&&now-frameLast<1000){frames.push(now-frameLast);if(frames.length>1800)frames.shift()}frameLast=now;active++;}
 function domRaf(now){if(!window.phaserWorldActive){record(now);requestAnimationFrame(domRaf)}}requestAnimationFrame(domRaf);
 const metricKey=storage+'.engine-comparison-v2';
 function prior(){try{return JSON.parse(localStorage.getItem(metricKey))||{}}catch{return {}}}
 function remember(){const s=stats();if(s.count<120)return;try{const p=prior();p[desired]={...s,label:mode};localStorage.setItem(metricKey,JSON.stringify(p))}catch{}}
 function comparison(){const p=prior();let h='';for(const key of ['phaser','dom'])if(key!==desired&&p[key]){const a=p[key];h+='<div class="card"><span class="badge">LAST OTHER RESULT</span><h3>'+esc(a.label)+'</h3><p>'+Number(a.fps)+' FPS · '+Number(a.p95)+' ms p95 · '+Number(a.count)+' frames</p></div>'}return h}
 function setMode(to){remember();save();let u=new URL(location.href);u.searchParams.set('renderer',to);location.href=u.href}
 function showTest(){
  const s=stats();show('<small class="kicker">ALDERWATCH · ENGINE LAB</small><h2>Compare the game engines</h2><p>Same artwork, roads, NPCs, quests and inventory. This private test has its own saves; your existing Alderwatch preview is untouched.</p><div class="card"><span class="badge">ACTIVE RENDERER</span><h3>'+esc(mode)+'</h3>'+(density&&desired==='phaser'?'<p>Canvas: '+density.width+' × '+density.height+' pixels · '+density.scale.toFixed(2)+'× display scale</p>':'')+(fail?'<p>'+esc(fail)+'</p>':'')+'</div><div class="engine-metrics"><div class="card"><strong>'+(s.count?s.fps:'—')+'</strong><small>AVERAGE FPS</small></div><div class="card"><strong>'+(s.count?s.p95+' ms':'—')+'</strong><small>95TH PERCENTILE FRAME</small></div><div class="card"><strong>'+s.count+'</strong><small>FRAMES RECORDED</small></div><div class="card"><strong>'+s.slow+'</strong><small>FRAMES OVER 34 MS</small></div></div>'+comparison()+'<p class="guide-row">Move around for 20–30 seconds in each mode. Higher FPS, fewer slow frames and lower frame time are better. Switch renderer to restart the measurement without losing progress in this test.</p><div class="stack"><button id="phaserTry" class="'+(desired==='phaser'?'primary':'ghost')+'">Phaser renderer</button><button id="domTry" class="'+(desired==='dom'?'primary':'ghost')+'">Original renderer</button><button id="resetMetrics">Reset measurement and resume</button><button id="returnTest" class="ghost">Return to game</button></div>');
  bind('phaserTry',()=>setMode('phaser'));bind('domTry',()=>setMode('dom'));bind('resetMetrics',()=>{frames=[];frameLast=0;active=0;close()});bind('returnTest',close)
 }
 lab.onclick=showTest;window.rendererTrial={show:showTest,stats};
 function fallback(reason){fail=reason;ready=true;mode='Original HTML (fallback)';lab.textContent=mode;document.getElementById('viewport').classList.remove('phaser-active');if(window.phaserWorldActive){window.phaserWorldActive=false;for(const a of [hero,...npcs,...bridgeClerics]){delete a.lastFrame;delete a.lastTr;delete a.lastFlip;delete a.lastZ}cam.last=null;for(const m of markerEls.values())m.lastTr=null;lastTime=performance.now();requestAnimationFrame(tick);requestAnimationFrame(domRaf)}if(engine)engine.destroy(true)}
 if(desired==='dom')return;
 const script=document.createElement('script');script.src='vendor/phaser.min.js';script.onload=start;script.onerror=()=>fallback('Phaser did not load. Original renderer retained.');document.head.append(script);
 function start(){
  try {
  const P=window.Phaser;
  let failed=false;
  let mobileDensityCap=Infinity,lastTune=0;
  const viewportDensity=()=>RealmRenderResolution(bounds().w,bounds().h,Math.min(mobileDensityCap,params.has('qa')&&params.has('qaDpr')?Number(params.get('qaDpr')):window.devicePixelRatio||1));
  function tuneDensity(current){
   if(document.hidden||overlayOpen||active-lastTune<180||frames.length<120)return;
   lastTune=active;
   if(current.game.renderer.type!==P.WEBGL)return; // fallback renderer has its own cost profile
   const cap=RealmRenderResolution.nextCap(frames,density.scale,Math.min(bounds().w,bounds().h));
   if(cap===null)return;
   mobileDensityCap=Math.min(mobileDensityCap,cap);density=viewportDensity();
   current.scale.resize(density.width,density.height);sizeCanvas(current.game.canvas);
  }
  density=viewportDensity();
  const initialSkin=heroTexture();
  function skinPath(key){return key==='hero'?'assets/hero-atlas.png':'assets/character/'+key+'.webp'}
  function sizeCanvas(canvas){canvas.style.width=density.cssW+'px';canvas.style.height=density.cssH+'px';canvas.dataset.density=density.scale.toFixed(2)}
  class WorldScene extends P.Scene{
   constructor(){super('Alderwatch')}
   preload(){
    this.load.on('loaderror',f=>{failed=true;fail='Unable to load '+f.key});
    this.load.image('village','assets/village.jpg');
    // Only the current character is needed on cold startup. Other skins load when selected.
    this.load.spritesheet(initialSkin,skinPath(initialSkin),{frameWidth:156,frameHeight:240});
    for(let i=0;i<4;i++)this.load.spritesheet('npc-'+i,'assets/npc-'+i+'-walk-atlas.webp',{frameWidth:148,frameHeight:228});
    for(const id of Object.keys(bagItems))this.load.image('item-'+id,itemArt(id));this.load.image('item-cache',itemArt('cache'));
    for(const art of ['ward-brazier','ward-brazier-lit','ward-wall','ward-wall-lit'])this.load.image(art,'assets/'+art+'.webp');
    for(const art of ['ward-cleric','ward-acolyte'])this.load.spritesheet(art,'assets/'+art+'-walk-atlas.webp',{frameWidth:192,frameHeight:240});
    for(let i=0;i<3;i++)this.load.image('occ'+i,'assets/render-occlusion-'+i+'.png');
   }
   create(){
    if(failed){setTimeout(()=>fallback(fail),0);return}
    scene=this;this.stage=this.add.container(0,0);
    this.pendingSkins=new Set();
    this.load.on('filecomplete',key=>this.pendingSkins.delete(key));
    this.load.on('loaderror',file=>{if(this.pendingSkins.delete(file.key))setTimeout(()=>fallback('Character artwork did not load. Original renderer retained.'),0)});
    // The initial visual viewport can settle while textures are loading on iOS.
    updateViewportBounds();density=viewportDensity();this.scale.resize(density.width,density.height);
    const map=this.add.image(0,0,'village').setOrigin(0,0).setDepth(-1000);this.stage.add(map);
    this.glows=[];
    for(const [i,g] of [[0,[1124,180,120,100,'255,140,61']],[1,[375,457,92,55,'145,202,255']],[2,[1415,645,130,63,'154,223,255']]]){
      const canvas=this.textures.createCanvas('glow'+i,128,128),ctx=canvas.context;
      const grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba('+g[4]+',0.22)');grad.addColorStop(1,'rgba('+g[4]+',0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);canvas.refresh();
      const sprite=this.add.image(g[0],g[1],'glow'+i).setDisplaySize(g[2],g[3]).setDepth(3).setBlendMode(P.BlendModes.SCREEN);this.stage.add(sprite);this.glows.push(sprite)
    }
    const masks=[[814,246,452],[310,349,512],[1155,441,528]];
    this.masks=masks.map(([x,y,z],i)=>{const m=this.add.image(x,y,'occ'+i).setOrigin(0).setDepth(z);this.stage.add(m);return m});
    this.actors=new Map();this.badges=new Map();this.loot=new Map();this.bridge=new Map();
    for(const prop of BRIDGE_PROPS){const art=bridgePropArt(prop),sprite=this.add.image(prop.x,prop.y,art).setOrigin(.5,1).setDisplaySize(prop.w,prop.h).setDepth(prop.id==='brazier'?500:Math.floor(prop.y)+1).setFlipX(!!prop.flip);this.stage.add(sprite);this.bridge.set(prop.id,{prop,sprite,art})}
    for(const a of [hero,...npcs,...bridgeClerics]){
      const group=this.add.container(a.x,a.y);
      const shadow=this.add.ellipse(0,-3,a.w*.54,a===hero?10:8,0x000000,.36);
      if(a===hero)shadow.setStrokeStyle(1,0xcaa85a,.5);
      const skin=a===hero?(this.textures.exists(heroTexture())?heroTexture():initialSkin):a.sprite;
      const sprite=this.add.sprite(0,0,skin,animationFrame(a,false)).setOrigin(.5,1).setDisplaySize(a.w,a.h);
      group.add([shadow,sprite]);this.stage.add(group);
      this.actors.set(a.id,{a,group,sprite,skin,lastFrame:-1,lastFlip:null});
    }
    sizeCanvas(this.game.canvas);this.sync();
    document.getElementById('viewport').classList.add('phaser-active');
    lastTime=performance.now();window.phaserWorldActive=true;ready=true;this.game.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>fallback('Graphics context was lost. Original renderer retained.'),0),{once:true});frames=[];frameLast=0;active=0;
    mode='Phaser · '+(this.game.renderer.type===P.WEBGL?'WebGL':'Canvas');lab.textContent=mode;
   }
   sync(){
    if(!this.stage)return;
    // The stage uses the same logical world/camera as input and navigation.
    this.stage.setPosition(cam.x*density.x,cam.y*density.y).setScale(cam.zoom*density.x,cam.zoom*density.y);
    for(const entry of this.actors.values()){
      const {a,group,sprite}=entry;
      group.setPosition(a.x,a.y).setDepth(a===hero&&!heroBehindWell()?1200:Math.floor(a.y));if(a.bridgeGuard)group.setVisible(!a.hidden);
      if(a===hero&&entry.skin!==heroTexture()){
       const key=heroTexture();
       if(this.textures.exists(key)){sprite.setTexture(key).setDisplaySize(a.w,a.h);entry.skin=key;entry.lastFrame=-1}
       else if(!this.pendingSkins.has(key)){this.pendingSkins.add(key);this.load.spritesheet(key,skinPath(key),{frameWidth:156,frameHeight:240});if(!this.load.isLoading())this.load.start()}
      }
      const frame=a.lastFrame>=0?a.lastFrame:animationFrame(a,false);
      if(entry.lastFrame!==frame){sprite.setFrame(frame);entry.lastFrame=frame}
      if(entry.lastFlip!==a.flip){sprite.setFlipX(a.flip);entry.lastFlip=a.flip}
    }
    // Labels and items now share the exact sprite render frame. No DOM/canvas racing.
    this.masks[0].setAlpha(heroBehindWell()?.72:1);
    for(const entry of this.bridge.values()){const {prop,sprite}=entry,art=bridgePropArt(prop);if(entry.art!==art){sprite.setTexture(art).setDisplaySize(prop.w,prop.h);entry.art=art}sprite.setVisible(bridgePropVisible(prop));if(prop.id==='fireWall')sprite.setAlpha(.86+.13*Math.sin(performance.now()/130))}
    const target=targetForStage();
    for(const id of Object.keys(points)){
      const visible=targetAvailable(id)&&!entrances[id]&&(id!=='ward'||target===id),source=worldSource(id),item=Boolean(source);
      let el=this.badges.get(id),loot=this.loot.get(id);
      if(!visible){if(el){el.group.destroy();this.badges.delete(id)}if(loot){loot.destroy();this.loot.delete(id)}continue}
      const a=byId(id),isQuest=target===id&&!item;
      if(source?.art&&!loot){loot=this.add.image(source.x,source.y,'item-'+source.art).setOrigin(.5,.9).setDisplaySize(source.size,source.height||source.size).setDepth(source.art==='cache'?6:1150);this.stage.add(loot);this.loot.set(id,loot)}
      if(source&&!sourceKnown(id)){if(el){el.group.destroy();this.badges.delete(id)}continue}
      if(!el){
        const group=this.add.container(0,0).setDepth(1350);
        const label=this.add.text(0,-3,'',{fontFamily:'system-ui, sans-serif',fontSize:'33px',fontStyle:'bold',color:'#ffe1a2',backgroundColor:'#211322',padding:{x:15,y:9}}).setOrigin(.5,1).setScale(1/3);
        const diamond=this.add.rectangle(0,-3,17,17,0x925927,.95).setStrokeStyle(2,0xffe1a0).setAngle(45);
        const mark=this.add.text(0,-3,'!',{fontFamily:'system-ui, sans-serif',fontSize:'39px',fontStyle:'bold',color:'#fff3ca'}).setOrigin(.5,.5).setScale(1/3);
        group.add([label,diamond,mark]);this.stage.add(group);el={group,label,diamond,mark,lastLabel:null,quest:null};this.badges.set(id,el);
      }
      const label=pointLabel(id);
      if(el.lastLabel!==label){el.label.setText(label);el.lastLabel=label}
      if(el.quest!==isQuest){el.label.setVisible(!isQuest);el.diamond.setVisible(isQuest);el.mark.setVisible(isQuest);el.quest=isQuest}
      el.group.setPosition(source?.x??a.x,(source?.y??a.y)-(a.sprite?a.h:source?(source.height||source.size||24)+5:24)).setDepth(1500+Math.floor(a.y)+(item&&target===id?1000:0));
    }
    for(const [i,glow] of this.glows.entries())glow.setAlpha(.68+.30*Math.sin(performance.now()/950+i));
    this.stage.sort('depth');
   }
   update(){if(!window.phaserWorldActive)return;const now=performance.now();record(now);tuneDensity(this);tick(now,false);this.sync()}
  }
  engine=new P.Game({type:P.AUTO,parent:'phaserSurface',width:density.width,height:density.height,backgroundColor:'#141016',pixelArt:false,antialias:true,render:{roundPixels:false},input:{keyboard:false,mouse:false,touch:false,gamepad:false},audio:{noAudio:true},fps:{target:60,forceSetTimeOut:false,smoothStep:false},scale:{mode:P.Scale.NONE,autoCenter:P.Scale.NO_CENTER},scene:WorldScene});
  addEventListener('realmviewportresize',()=>{if(window.phaserWorldActive&&scene){density=viewportDensity();engine.scale.resize(density.width,density.height);sizeCanvas(engine.canvas);scene.sync()}});
  document.addEventListener('visibilitychange',()=>{lastTime=performance.now();frameLast=0;if(!document.hidden)updateViewportBounds()});
  setTimeout(()=>{if(!ready)fallback('Phaser initialization timed out. Original renderer retained.')},15000);
  }catch(e){fallback('Phaser initialization failed: '+e.message)}
 }
})();
