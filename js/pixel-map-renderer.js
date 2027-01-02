(function(global){
"use strict";
var VIEW_W=448,VIEW_H=288,TS=32;
var atlasCache=new Map();
var layerCache=new Map();
var MAX_CACHED_MAPS=4;
var mapCache=new Map();
var MAX_WILD_GROUND_CACHE=6;
var wildGroundCache=new Map();
var PLAYER_FRAMES={
idle:{url:"assets/sprites/player/idle.png",anchorX:0.647,anchorY:0.977},
walk1:{url:"assets/sprites/player/walk-1.png",anchorX:0.535,anchorY:0.977},
walk2:{url:"assets/sprites/player/walk-2.png",anchorX:0.596,anchorY:0.977},
attack:{url:"assets/sprites/player/attack.png",anchorX:0.476,anchorY:0.977}
};
var PLAYER_SPRITE_URLS={idle:PLAYER_FRAMES.idle.url,walk1:PLAYER_FRAMES.walk1.url,walk2:PLAYER_FRAMES.walk2.url,attack:PLAYER_FRAMES.attack.url};
var PLAYER_SPRITES_ENABLED=true;
var ENTITY_SPRITES={
portal:{url:"assets/sprites/entities/portal.png",anchorX:0.5,anchorY:0.93,h:50,shRx:16,shRy:5.5,aura:true},
leyline:{url:"assets/sprites/entities/leyline.png",anchorX:0.5,anchorY:0.95,h:44,shRx:13,shRy:4.5,aura:true},
shop:{url:"assets/sprites/entities/shop.png",anchorX:0.46,anchorY:0.96,h:44,shRx:13,shRy:4.5,aura:false},
garden:{url:"assets/sprites/entities/garden.png",anchorX:0.5,anchorY:0.95,h:38,shRx:12,shRy:4.2,aura:false},
foe:{url:"assets/sprites/entities/foe.png",anchorX:0.5,anchorY:0.95,h:40,shRx:14,shRy:4.5,aura:false},
wild_mob:{url:"assets/sprites/entities/foe.png",anchorX:0.5,anchorY:0.95,h:40,shRx:14,shRy:4.5,aura:false},
linh_di:{url:"assets/sprites/entities/foe.png",anchorX:0.5,anchorY:0.95,h:42,shRx:15,shRy:4.8,floatSpeed:2.4,aura:false},
ghost:{url:"assets/sprites/entities/ghost.png",anchorX:0.5,anchorY:0.88,h:42,shRx:11,shRy:3.8,floatSpeed:2.6,aura:false},
hidden:{url:"assets/sprites/entities/hidden.png",anchorX:0.5,anchorY:0.86,h:34,shRx:11,shRy:3.6,floatSpeed:2.2,aura:true},
domain_portal:{url:"assets/sprites/entities/portal.png",anchorX:0.5,anchorY:0.93,h:52,shRx:18,shRy:6,aura:true},
domain_entity:{url:"assets/sprites/entities/foe.png",anchorX:0.5,anchorY:0.95,h:44,shRx:15,shRy:5,floatSpeed:2.2,aura:false},
domain_clue:{url:"assets/sprites/entities/hidden.png",anchorX:0.5,anchorY:0.86,h:32,shRx:10,shRy:3.4,floatSpeed:2.0,aura:true},
domain_exit:{url:"assets/sprites/entities/portal.png",anchorX:0.5,anchorY:0.93,h:42,shRx:14,shRy:4.8,aura:true},
herb_node:{url:"assets/ui/icons/items/archetypes/arch-mat-linh-thao.webp",anchorX:0.5,anchorY:0.86,h:28,shRx:11,shRy:4,floatSpeed:1.9,aura:false},
town_portal:{url:"assets/sprites/entities/portal.png",anchorX:0.5,anchorY:0.93,h:34,shRx:13,shRy:4.5,floatSpeed:1.6,aura:true},
town_npc:{url:"assets/sprites/entities/shop.png",anchorX:0.5,anchorY:0.92,h:32,shRx:12,shRy:4.2,floatSpeed:1.4,aura:false},
town_patrol_npc:{url:"assets/sprites/entities/shop.png",anchorX:0.5,anchorY:0.95,h:42,shRx:13,shRy:4.5,aura:false},
town_sign:{url:"assets/ui/icons/items/archetypes/arch-con-phu-luc.webp",anchorX:0.5,anchorY:0.90,h:26,shRx:10,shRy:3.6,floatSpeed:1.2,aura:false},
brew_vat:{url:"assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp",anchorX:0.5,anchorY:0.90,h:28,shRx:11,shRy:4.0,floatSpeed:1.3,aura:false}
};
var QUY_NHAN_INTRO_FIRST_TIME_ONLY=true;
var RENDER_MOTION_CONFIG={
MAX_DT:0.05,
CAM_DAMP_K:8.5,
BOB_AMP:3.6,
BOB_FREQ:11.5,
BOB_DAMP_K:18,
SHADOW_BOB_SCALE:0.045,
LEAN_MAX_RAD:0.058,
LEAN_DAMP_K:12,
IDLE_BREATH_AMP:0.012,
IDLE_BREATH_FREQ:2.3,
IDLE_SPEED_EPS:0.05,
DUST_POOL_MAX:18,
DUST_INTERVAL:0.095,
DUST_LIFE:0.36,
DUST_MIN_SPEED_RATIO:0.22,
TAP_RIPPLE_DUR:0.35,
TAP_RIPPLE_MAX:6,
TAP_RIPPLE_R0:5,
TAP_RIPPLE_R1:24,
TAP_RIPPLE_LINE_W:1.5,
WALK_FRAME_STEP:0.15
};
var DUST_MAX=RENDER_MOTION_CONFIG.DUST_POOL_MAX;
var ATTACK_DUR=0.22;
var WEATHER_POOL_NARROW=40,WEATHER_POOL_WIDE=80;
var STEP_FX_CAP=20;
var stepFxPool=new Array(STEP_FX_CAP);
for(var _sfi=0;_sfi<STEP_FX_CAP;_sfi++){stepFxPool[_sfi]={active:false,kind:"",x:0,y:0,life:0,maxLife:1,rot:0,side:1};}
var stepFxHead=0;
var stepFxDistAcc=0;
var stepFxRippleCd=0;
var stepFxSide=1;
var stepFxPrevX=null;
var stepFxPrevY=null;
var soundWaveFx={active:false,x:0,y:0,life:0,maxLife:0.9,maxR:210};
var LANTERN_TIMING_DUR=1.5;
var LANTERN_WIN_START=0.38;
var LANTERN_WIN_END=0.68;
var rt={mounted:false,wrap:null,stage:null,canvas:null,ctx:null,hudName:null,hudPos:null,lockEl:null,hintEl:null,actBtn:null,domainExitBtn:null,weatherChip:null,weatherTip:null,weatherTipOpen:false,weatherPool:[],weatherPoolId:null,currentWeather:null,weatherFlashAlpha:0,weatherLightningTimer:3.2,weatherBoltPts:null,stealthBar:null,stealthTag:null,slipBtn:null,ambushBtn:null,shelterChip:null,lanternBox:null,lanternCursor:null,lanternZoneEl:null,lanternCostEl:null,lanternHitBtn:null,lanternCancelBtn:null,stealthState:null,shelterState:null,nearStealthMob:null,nearWildPoi:null,shelterSaveAcc:0,lanternRevealTimer:0,lanternTiming:{active:false,progress:0,coordKey:"",poi:null},zone:null,pos:null,camX:0,camY:0,camSnap:true,lastTransform:null,velX:0,velY:0,speedRatio:0,animBob:0,walkPhase:0,walkTime:0,attackTimer:0,animFrame:"idle",leanRad:0,lastFaceSign:1,turnSquash:0,dustPool:[],dustCd:0,domainParticles:[],domainFxToken:0,domainFxLocked:false,domainFxTimeout:null,mapDrawerObs:null,trail:[],ripples:[],tapTarget:null,stuckSec:0,keys:{},pad:{up:false,down:false,left:false,right:false},rafId:null,lastMs:0,elapsed:0,lastSaveAt:0,wasMoving:false,listeners:[],activeMapId:null,lastGameZoneId:null,inSafeHub:true,debugOverlay:false,lastGroundW:0,fadeAlpha:0,fadePhase:"",pendingTransition:null,edgeBlockedMsg:"",edgeBlockedTimer:0,linhDiModal:null,linhDiNode:null,outerCoordKey:null};
function preloadPlayerSprites(){
if(!PLAYER_SPRITES_ENABLED)return;
Object.keys(PLAYER_FRAMES).forEach(function(k){loadLayerImage(PLAYER_FRAMES[k].url);});
}
function preloadEntitySprites(){
Object.keys(ENTITY_SPRITES).forEach(function(k){loadLayerImage(ENTITY_SPRITES[k].url);});
}
function evictMapCacheIfNeeded(keepZoneId){
var curZoneId=(rt.zone&&rt.zone.id)||rt.activeMapId||null;
while(mapCache.size>MAX_CACHED_MAPS){
var victim=null;
mapCache.forEach(function(_,zid){if(victim===null&&zid!==keepZoneId&&zid!==curZoneId)victim=zid;});
if(victim===null)break;
var rec=mapCache.get(victim);
if(rec&&rec.urls){
rec.urls.forEach(function(u){
var ent=layerCache.get(u);
if(ent&&ent.img){ent.img.onload=ent.img.onerror=null;ent.img.removeAttribute("src");}
layerCache.delete(u);
});
}
mapCache.delete(victim);
}
}
function touchMapCache(zoneId,url){
if(!zoneId)return;
var rec=mapCache.get(zoneId);
if(rec){mapCache.delete(zoneId);}
else{rec={urls:new Set()};}
if(url)rec.urls.add(url);
mapCache.set(zoneId,rec);
evictMapCacheIfNeeded(zoneId);
}
function getMapCacheInfo(){
return{cachedIds:Array.from(mapCache.keys()),size:mapCache.size,max:MAX_CACHED_MAPS,wildGroundSize:wildGroundCache.size,wildGroundMax:MAX_WILD_GROUND_CACHE,featheredGroundSize:featheredGroundCache.size,featheredGroundMax:MAX_FEATHERED_GROUND_CACHE};
}
function loadLayerImage(url,zoneId){
if(!url||typeof Image==="undefined")return{img:null,status:"error"};
if(zoneId)touchMapCache(zoneId,url);
if(layerCache.has(url))return layerCache.get(url);
var entry={img:new Image(),status:"loading",url:url};
entry.img.onload=function(){entry.status="ready";if(rt.mounted&&rt.zone&&!rt.rafId)renderFrame(getSt(),false);};
entry.img.onerror=function(){entry.status="error";if(rt.mounted&&rt.zone&&!rt.rafId)renderFrame(getSt(),false);};
entry.img.src=url;
layerCache.set(url,entry);
return entry;
}
function getSt(){return typeof gameState!=="undefined"?gameState:(global.gameState||null);}
function getLog(){return typeof addLog==="function"?addLog:(global.addLog||null);}
function saveSt(s){if(typeof saveGameState==="function")saveGameState(s);else if(typeof global.saveGameState==="function")global.saveGameState(s);}
function listen(t,ev,fn,o){if(!t||!t.addEventListener)return;t.addEventListener(ev,fn,o);rt.listeners.push([t,ev,fn,o]);}
function buildAtlas(z){
if(atlasCache.has(z.id))return atlasCache.get(z.id);
var c=document.createElement("canvas");c.width=TS*9;c.height=TS;
var x=c.getContext("2d");x.imageSmoothingEnabled=false;var p=z.palette;
function ground(ox){x.fillStyle=p.g0;x.fillRect(ox,0,TS,TS);x.fillStyle=p.g1;x.fillRect(ox+4,6,3,2);x.fillRect(ox+19,14,4,2);x.fillRect(ox+10,24,3,2);x.fillRect(ox+25,4,2,3);x.fillStyle=p.w0;x.fillRect(ox+13,18,5,1);}
for(var i=0;i<9;i++)ground(i*TS);
var px=1*TS;x.fillStyle=p.p1;x.fillRect(px,0,TS,TS);x.fillStyle=p.p0;x.fillRect(px+2,2,12,12);x.fillRect(px+16,2,14,12);x.fillRect(px+2,16,18,14);x.fillRect(px+22,16,8,14);x.fillStyle=p.w0;x.fillRect(px+6,8,3,1);x.fillRect(px+20,21,4,1);
var wx=2*TS;x.fillStyle=p.w0;x.fillRect(wx,0,TS,TS);x.fillStyle=p.w1;x.fillRect(wx+1,2,30,10);x.fillRect(wx+3,14,12,14);x.fillRect(wx+17,14,12,14);x.fillStyle="#0b0e12";x.fillRect(wx+8,5,2,6);x.fillRect(wx+22,16,2,9);x.fillRect(wx+15,12,2,20);
var tx=3*TS;x.fillStyle="#121619";x.fillRect(tx+12,16,8,14);x.fillStyle=p.tr;x.fillRect(tx+4,4,24,14);x.fillStyle=p.w1;x.fillRect(tx+7,6,18,6);x.fillStyle=p.fo;x.fillRect(tx+9,8,2,2);x.fillRect(tx+21,10,2,2);x.fillStyle="#0c0f12";x.fillRect(tx+14,20,2,8);
var ux=4*TS;x.fillStyle=p.wa;x.fillRect(ux,0,TS,TS);x.fillStyle=p.fo;x.globalAlpha=0.28;x.fillRect(ux+4,8,10,2);x.fillRect(ux+16,18,11,2);x.fillRect(ux+7,25,8,2);x.globalAlpha=1;
var lx=5*TS;x.fillStyle=p.p1;x.fillRect(lx+4,4,24,24);x.fillStyle=p.ac;x.globalAlpha=0.22;x.fillRect(lx+7,7,18,18);x.globalAlpha=1;
var gx=6*TS;x.fillStyle=p.p1;x.fillRect(gx+2,2,28,28);x.strokeStyle=p.ac;x.lineWidth=2;x.strokeRect(gx+5,5,22,22);
var ax=7*TS;x.fillStyle="#282f36";x.fillRect(ax+11,6,10,24);x.fillStyle="#47535e";x.fillRect(ax+10,4,12,4);x.fillStyle="#7e222e";x.fillRect(ax+13,12,6,10);x.fillStyle="#f5d08a";x.fillRect(ax+15,15,2,4);
var bx=8*TS;x.fillStyle="#6c757d";x.fillRect(bx+8,18,7,3);x.fillRect(bx+18,22,6,3);x.fillStyle="#3f474f";x.fillRect(bx+11,12,10,4);
atlasCache.set(z.id,c);return c;
}
function entityPhase(e){
var h=0,s=String((e&&e.id)||"");
for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%628;
return (h*0.01)+(Number(e&&e.x)||0)*1.37+(Number(e&&e.y)||0)*0.83;
}
function drawEnt(ctx,e,cx,cy,t,z,st){
var sx=Math.floor(e.x*TS-cx),sy=Math.floor(e.y*TS-cy),p=z.palette;
if(sx<-56||sy<-64||sx>VIEW_W+24||sy>VIEW_H+24)return;
var spec=ENTITY_SPRITES[e.kind];
if(spec){
var entry=loadLayerImage(spec.url);
if(entry&&entry.status==="ready"&&entry.img&&entry.img.naturalHeight>0){
var footX=sx+16,footY=sy+28;
var phase=entityPhase(e);
var isFloating=Boolean(spec.floatSpeed);
var bobY=isFloating?(Math.sin(t*spec.floatSpeed+phase)*3):0;
var shScale=isFloating?(1-bobY*0.03):1;
var done=e.kind==="leyline"&&Boolean(st&&st.leylineScoutDoneForEntry);
ctx.save();
// Hào quang nền mờ dưới chân điểm tương tác (alpha <= 0.25)
if(spec.aura&&!done){
var auraA=0.12+0.11*(0.5+0.5*Math.sin(t*3.1+phase));
var auraR=spec.shRx*1.55;
var g=ctx.createRadialGradient(footX,footY,2,footX,footY,auraR);
g.addColorStop(0,e.kind==="hidden"?"rgba(127,209,201,"+auraA.toFixed(3)+")":"rgba(116,198,190,"+auraA.toFixed(3)+")");
g.addColorStop(1,"rgba(116,198,190,0)");
ctx.fillStyle=g;
ctx.beginPath();ctx.ellipse(footX,footY,auraR,spec.shRy*1.65,0,0,Math.PI*2);ctx.fill();
}
// Bóng đổ ellipse mực mờ dưới chân
ctx.fillStyle="rgba(8,10,12,0.42)";
ctx.beginPath();ctx.ellipse(footX,footY,spec.shRx*shScale,spec.shRy*shScale,0,0,Math.PI*2);ctx.fill();
// Vẽ sprite thủy mặc mượt, không làm mờ layer nền phía dưới
ctx.imageSmoothingEnabled=true;
if(done)ctx.globalAlpha=0.72;
var sc=spec.h/entry.img.naturalHeight,dw=entry.img.naturalWidth*sc,dh=spec.h;
ctx.drawImage(entry.img,footX-dw*spec.anchorX,footY-dh*spec.anchorY+bobY,dw,dh);
ctx.restore();
return;
}
}
var bob=Math.round(Math.sin(t*3.2+e.x)*1.5);
if(e.kind==="portal"){
ctx.fillStyle=p.ac;ctx.globalAlpha=0.35+0.25*Math.sin(t*4);ctx.fillRect(sx+6,sy+4,20,24);ctx.globalAlpha=1;
ctx.fillStyle="#e8f9f7";ctx.fillRect(sx+12,sy+8,8,16);ctx.fillStyle=p.ac;ctx.fillRect(sx+14,sy+10,4,12);
}else if(e.kind==="leyline"){
var doneFb=Boolean(st&&st.leylineScoutDoneForEntry);
ctx.fillStyle="#2b333c";ctx.fillRect(sx+9,sy+6,14,22);ctx.fillStyle="#45505c";ctx.fillRect(sx+11,4+sy,10,4);
ctx.fillStyle=doneFb?"#5c6670":p.ac;ctx.fillRect(sx+14,sy+10,4,12);if(!doneFb){ctx.globalAlpha=0.35+0.25*Math.sin(t*5);ctx.fillRect(sx+11,sy+8,10,16);ctx.globalAlpha=1;}
}else if(e.kind==="shop"){
ctx.fillStyle="#222a33";ctx.fillRect(sx+8,sy+14,16,14);ctx.fillStyle="#7c6340";ctx.fillRect(sx+5,sy+8,22,6);ctx.fillStyle="#d8c3a5";ctx.fillRect(sx+12,sy+12,8,5);ctx.fillStyle="#f6c453";ctx.fillRect(sx+22,sy+16,4,6);
}else if(e.kind==="garden"){
ctx.fillStyle="#26382b";ctx.fillRect(sx+7,sy+15,18,12);ctx.fillStyle="#47664c";ctx.fillRect(sx+9,sy+12,14,4);ctx.fillStyle="#8be09f";ctx.fillRect(sx+12,sy+7+bob,3,5);ctx.fillRect(sx+18,sy+8-bob,3,4);
}else if(e.kind==="foe"||e.kind==="ghost"){
ctx.fillStyle=e.kind==="ghost"?"#170910":"#151820";ctx.fillRect(sx+8,sy+7+bob,16,20);ctx.fillStyle=e.kind==="ghost"?"#7a1626":"#363f4c";ctx.fillRect(sx+10,sy+5+bob,12,8);ctx.fillStyle=e.kind==="ghost"?"#ff4d5f":"#ff6b6b";ctx.fillRect(sx+12,sy+10+bob,3,2);ctx.fillRect(sx+18,sy+10+bob,3,2);
}else if(e.kind==="hidden"){
ctx.globalAlpha=0.55+0.4*Math.sin(t*6);ctx.fillStyle="#7fd1c9";ctx.fillRect(sx+10,sy+10,12,12);ctx.fillStyle="#ffffff";ctx.fillRect(sx+14,sy+14,4,4);ctx.globalAlpha=1;
}
}
function resetRendererMotion(){
rt.velX=0;rt.velY=0;rt.speedRatio=0;rt.animBob=0;rt.leanRad=0;rt.walkTime=0;rt.stuckSec=0;
}
function pickPlayerAnimFrame(moving){
if(rt.attackTimer>0)return"attack";
var sr=Number(rt.speedRatio)||0;
if(moving&&sr>=RENDER_MOTION_CONFIG.IDLE_SPEED_EPS)return(Math.floor(rt.walkTime/RENDER_MOTION_CONFIG.WALK_FRAME_STEP)%2===0)?"walk1":"walk2";
return"idle";
}
function updatePlayerAnim(dt,moving){
var stepDt=Math.min(RENDER_MOTION_CONFIG.MAX_DT,Math.max(0,Number(dt)||0));
for(var i=rt.dustPool.length-1;i>=0;i--){
var d=rt.dustPool[i];
d.life-=stepDt;
if(d.life<=0){rt.dustPool.splice(i,1);continue;}
d.x+=d.vx*stepDt;d.y+=d.vy*stepDt;d.r+=stepDt*2.4;
}
if(!rt.pos)return;
var sr=Math.max(0,Math.min(1,Number(rt.speedRatio)||0));
var isMoving=Boolean(moving&&sr>=RENDER_MOTION_CONFIG.IDLE_SPEED_EPS);
var faceSign=rt.pos.facing==="left"?-1:1;
if(faceSign!==rt.lastFaceSign){rt.lastFaceSign=faceSign;rt.turnSquash=1;}
if(rt.turnSquash>0)rt.turnSquash=Math.max(0,rt.turnSquash-stepDt*6.5);
var leanSign=Math.abs(rt.velX||0)>10?((rt.velX||0)<0?-1:1):faceSign;
var targetLean=isMoving?(leanSign*RENDER_MOTION_CONFIG.LEAN_MAX_RAD*sr):0;
var leanAlpha=1-Math.exp(-RENDER_MOTION_CONFIG.LEAN_DAMP_K*stepDt);
rt.leanRad+=(targetLean-rt.leanRad)*leanAlpha;
if(!isMoving&&Math.abs(rt.leanRad)<0.001)rt.leanRad=0;
var targetBob=(isMoving&&rt.attackTimer<=0)?(-Math.abs(Math.sin(rt.walkTime*RENDER_MOTION_CONFIG.BOB_FREQ))*RENDER_MOTION_CONFIG.BOB_AMP*sr):0;
var bobAlpha=1-Math.exp(-RENDER_MOTION_CONFIG.BOB_DAMP_K*stepDt);
rt.animBob=(rt.animBob||0)+(targetBob-(rt.animBob||0))*bobAlpha;
if(!isMoving&&Math.abs(rt.animBob)<0.04)rt.animBob=0;
if(isMoving&&sr>=RENDER_MOTION_CONFIG.DUST_MIN_SPEED_RATIO){
rt.dustCd-=stepDt;
if(rt.dustCd<=0){
rt.dustCd=RENDER_MOTION_CONFIG.DUST_INTERVAL;
while(rt.dustPool.length>=RENDER_MOTION_CONFIG.DUST_POOL_MAX)rt.dustPool.shift();
var isL=Boolean(rt.zone&&rt.zone.isLayered);
var spread=isL?1.5:1;
rt.dustPool.push({
x:rt.pos.x+16-faceSign*5*spread+(Math.random()-0.5)*5*spread,
y:rt.pos.y+(isL?34:27)+(Math.random()-0.5)*3*spread,
vx:-faceSign*(10+Math.random()*12)*spread*sr,
vy:-(4+Math.random()*7)*spread,
r:(1.8+Math.random()*1.4)*spread,
life:RENDER_MOTION_CONFIG.DUST_LIFE,maxLife:RENDER_MOTION_CONFIG.DUST_LIFE
});
}
}else{rt.dustCd=0;}
}
function drawDustPool(ctx,cx,cy){
if(!rt.dustPool.length)return;
ctx.save();
for(var i=0;i<rt.dustPool.length;i++){
var d=rt.dustPool[i],a=Math.max(0,d.life/d.maxLife);
var px=d.x-cx,py=d.y-cy;
ctx.fillStyle="rgba(22,28,32,"+(a*0.42).toFixed(3)+")";
ctx.beginPath();ctx.arc(px,py,d.r,0,Math.PI*2);ctx.fill();
ctx.fillStyle="rgba(165,178,184,"+(a*0.24).toFixed(3)+")";
ctx.beginPath();ctx.arc(px,py-d.r*0.2,d.r*0.55,0,Math.PI*2);ctx.fill();
}
ctx.restore();
}
function drawTapRipples(ctx,cx,cy,stepDt,isLayered,accentColor){
if(!rt.ripples.length)return;
var dur=RENDER_MOTION_CONFIG.TAP_RIPPLE_DUR;
var r0=isLayered?RENDER_MOTION_CONFIG.TAP_RIPPLE_R0:3;
var r1=isLayered?RENDER_MOTION_CONFIG.TAP_RIPPLE_R1:15;
ctx.save();
for(var r=rt.ripples.length-1;r>=0;r--){
var rp=rt.ripples[r];
rp.life-=stepDt/dur;
if(rp.life<=0){rt.ripples.splice(r,1);continue;}
var prog=1-rp.life;
var ease=1-(1-prog)*(1-prog);
var rad=r0+(r1-r0)*ease;
var alpha=Math.max(0,rp.life*rp.life);
var rx=rp.x-cx,ry=rp.y-cy;
ctx.strokeStyle="rgba(18,24,28,"+(alpha*0.55).toFixed(3)+")";
ctx.lineWidth=isLayered?(RENDER_MOTION_CONFIG.TAP_RIPPLE_LINE_W+0.9):1.4;
ctx.beginPath();ctx.ellipse(rx,ry,rad,rad*0.58,0,0,Math.PI*2);ctx.stroke();
ctx.strokeStyle=accentColor||"#7fd1c9";
ctx.globalAlpha=alpha*0.85;
ctx.lineWidth=isLayered?RENDER_MOTION_CONFIG.TAP_RIPPLE_LINE_W:1;
ctx.beginPath();ctx.ellipse(rx,ry,rad*0.92,rad*0.52,0,0,Math.PI*2);ctx.stroke();
ctx.globalAlpha=1;
}
ctx.restore();
}
function drawInkSlashArc(ctx,footX,footY,faceSign,isLayered){
var ap=Math.max(0,Math.min(1,1-(rt.attackTimer/ATTACK_DUR)));
var alpha=ap<0.25?(ap/0.25):Math.max(0,1-(ap-0.25)/0.75);
var rad=isLayered?28:22;
var startA=-1.25+ap*0.45,endA=startA+1.55*(1-ap*0.2);
ctx.save();
ctx.translate(footX,footY-(isLayered?24:19));
ctx.scale(faceSign,1);
ctx.lineCap="round";
ctx.strokeStyle="rgba(14,18,22,"+(alpha*0.82).toFixed(3)+")";
ctx.lineWidth=isLayered?6.5:5;
ctx.beginPath();ctx.arc(6,0,rad,startA,endA);ctx.stroke();
ctx.strokeStyle="rgba(232,243,241,"+(alpha*0.88).toFixed(3)+")";
ctx.lineWidth=isLayered?2.4:1.8;
ctx.beginPath();ctx.arc(7,0,rad-1.5,startA+0.12,endA-0.08);ctx.stroke();
ctx.restore();
}
function drawPlayer(ctx,pos,cx,cy,t,phase,moving){
var sx=pos.x-cx,sy=pos.y-cy;
var frameKey=pickPlayerAnimFrame(moving);
rt.animFrame=frameKey==="walk1"?"walk-1":(frameKey==="walk2"?"walk-2":frameKey);
var footX=sx+16,footY=sy+28;
var isLayered=Boolean(rt.zone&&rt.zone.isLayered);
var faceSign=pos.facing==="left"?-1:1;
var isAtk=rt.attackTimer>0;
var sr=Number(rt.speedRatio)||0;
var isIdle=(!moving||sr<RENDER_MOTION_CONFIG.IDLE_SPEED_EPS)&&!isAtk;
var bobY=isAtk?0:(Number(rt.animBob)||0);
var scaleY=isIdle?(1+RENDER_MOTION_CONFIG.IDLE_BREATH_AMP*Math.sin(t*RENDER_MOTION_CONFIG.IDLE_BREATH_FREQ)):1;
var scaleX=1-(rt.turnSquash||0)*0.12;
var atkLean=isAtk?(faceSign*Math.sin((1-rt.attackTimer/ATTACK_DUR)*Math.PI)*0.11):0;
var lean=(rt.leanRad||0)+atkLean;
var shScale=Math.max(0.76,1+bobY*RENDER_MOTION_CONFIG.SHADOW_BOB_SCALE);
ctx.save();
ctx.fillStyle="rgba(8,10,12,0.44)";
ctx.beginPath();ctx.ellipse(footX,footY,(isLayered?13:10)*shScale,(isLayered?5:4)*shScale,0,0,Math.PI*2);ctx.fill();
ctx.restore();
if(PLAYER_SPRITES_ENABLED){
var frameSpec=PLAYER_FRAMES[frameKey]||PLAYER_FRAMES.idle;
var spEnt=loadLayerImage(frameSpec.url);
if(spEnt&&spEnt.status==="ready"&&spEnt.img&&spEnt.img.naturalHeight>0){
var targetH=frameKey==="attack"?(isLayered?56:44):(isLayered?52:40);
var scale=targetH/spEnt.img.naturalHeight,dw=spEnt.img.naturalWidth*scale,dh=targetH;
ctx.save();
ctx.imageSmoothingEnabled=true;
ctx.translate(footX,footY+bobY);
if(lean)ctx.rotate(lean);
ctx.scale(faceSign*scaleX,scaleY);
ctx.drawImage(spEnt.img,-dw*frameSpec.anchorX,-dh*frameSpec.anchorY+1,dw,dh);
ctx.restore();
if(isAtk)drawInkSlashArc(ctx,footX,footY+bobY,faceSign,isLayered);
return;
}
}
var step=(!isIdle)?Math.round(Math.sin(phase)*2):0;
ctx.fillStyle="#182028";ctx.fillRect(sx+10,sy+13+bobY,12,14);
ctx.fillStyle="#cfd8e3";ctx.fillRect(sx+12,sy+13+bobY,8,12);
ctx.fillStyle="#7fd1c9";ctx.fillRect(sx+15,sy+15+bobY,2,10);
ctx.fillStyle="#12161b";ctx.fillRect(sx+10,sy+25+Math.max(0,step),4,4);ctx.fillRect(sx+18,sy+25+Math.max(0,-step),4,4);
ctx.fillStyle="#e2c7ab";ctx.fillRect(sx+11,sy+7+bobY,10,7);
ctx.fillStyle="#0f1216";ctx.fillRect(sx+10,sy+3+bobY,12,5);ctx.fillRect(sx+13,sy+1+bobY,6,3);
if(pos.facing==="left"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+12,sy+10+bobY,2,2);}else if(pos.facing==="right"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+18,sy+10+bobY,2,2);}else if(pos.facing==="down"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+13,sy+10+bobY,2,2);ctx.fillRect(sx+17,sy+10+bobY,2,2);}
if(isAtk)drawInkSlashArc(ctx,footX,footY+bobY,faceSign,isLayered);
}
function paintFog(ctx,z,cx,cy){
var nodes=rt.fogNodes;if(!nodes||rt.fogZoneId!==z.id||nodes.length!==z.w*z.h)return;
if(!rt.fogCanvas||rt.fogCanvas.width!==z.w||rt.fogCanvas.height!==z.h){rt.fogCanvas=document.createElement("canvas");rt.fogCanvas.width=z.w;rt.fogCanvas.height=z.h;rt.fogImg=null;rt.fogDirty=true;}
if(rt.fogDirty){
var fc=rt.fogCanvas.getContext("2d");if(!rt.fogImg)rt.fogImg=fc.createImageData(z.w,z.h);
var d=rt.fogImg.data;
for(var i=0;i<nodes.length;i++){var o=i*4;d[o]=8;d[o+1]=11;d[o+2]=15;d[o+3]=Math.round((1-nodes[i].revealAlpha)*210);}
fc.putImageData(rt.fogImg,0,0);rt.fogDirty=false;
}
ctx.imageSmoothingEnabled=true;
ctx.drawImage(rt.fogCanvas,cx/TS-0.5,cy/TS-0.5,VIEW_W/TS,VIEW_H/TS,0,0,VIEW_W,VIEW_H);
ctx.imageSmoothingEnabled=false;
}
function ensureCanvasSize(z){
if(!rt.canvas)return;
if(z&&z.isLayered){
var r=rt.canvas.getBoundingClientRect();
var dpr=Math.min(2,Math.max(1,global.devicePixelRatio||1));
var tw=Math.max(320,Math.round((r.width||448)*dpr));
var th=Math.max(180,Math.round((r.height||288)*dpr));
if(rt.canvas.width!==tw||rt.canvas.height!==th){rt.canvas.width=tw;rt.canvas.height=th;}
}else{
if(rt.canvas.width!==VIEW_W||rt.canvas.height!==VIEW_H){rt.canvas.width=VIEW_W;rt.canvas.height=VIEW_H;}
}
}
function getLayeredTransform(z,viewW,viewH){
var ww=(z&&z.worldSize&&z.worldSize.w)||1600,wh=(z&&z.worldSize&&z.worldSize.h)||900;
var vw=Math.max(1,Number(viewW)||448),vh=Math.max(1,Number(viewH)||288);
if(rt.editorView&&rt.editorView.active&&!rt.editorView.playtest){
var eZoom=Math.max(1,Math.min(4,Number(rt.editorView.zoom)||1));
var eScale=Math.min(vw/ww,vh/wh)*eZoom;
var eVisW=vw/eScale,eVisH=vh/eScale;
var eOffX=eVisW>ww?(vw-ww*eScale)*0.5:0;
var eOffY=eVisH>wh?(vh-wh*eScale)*0.5:0;
var eMaxCamX=Math.max(0,ww-eVisW),eMaxCamY=Math.max(0,wh-eVisH);
return{ww:ww,wh:wh,viewW:vw,viewH:vh,zoom:eZoom,scale:eScale,scaleX:eScale,scaleY:eScale,offsetX:eOffX,offsetY:eOffY,visW:eVisW,visH:eVisH,maxCamX:eMaxCamX,maxCamY:eMaxCamY,contain:eZoom<=1};
}
if(z&&z.isSpecialDomain){
var cScale=Math.min(vw/ww,vh/wh);
var offX=(vw-ww*cScale)*0.5,offY=(vh-wh*cScale)*0.5;
return{ww:ww,wh:wh,viewW:vw,viewH:vh,zoom:1,scale:cScale,scaleX:cScale,scaleY:cScale,offsetX:offX,offsetY:offY,visW:ww,visH:wh,maxCamX:0,maxCamY:0,contain:true};
}
var zoom=Math.max(1,Number(z&&z.cameraZoom)||1);
var scale=Math.max(vw/ww,vh/wh)*zoom;
var visW=vw/scale,visH=vh/scale;
var maxCamX=Math.max(0,ww-visW),maxCamY=Math.max(0,wh-visH);
return{ww:ww,wh:wh,viewW:vw,viewH:vh,zoom:zoom,scale:scale,scaleX:scale,scaleY:scale,offsetX:0,offsetY:0,visW:visW,visH:visH,maxCamX:maxCamX,maxCamY:maxCamY,contain:false};
}
function updateLayeredCamera(z,tr,dt){
if(!rt.pos||!tr)return;
if(rt.editorView&&rt.editorView.active&&!rt.editorView.playtest){
rt.camX=Math.max(0,Math.min(tr.maxCamX,Number(rt.editorView.camX)||0));
rt.camY=Math.max(0,Math.min(tr.maxCamY,Number(rt.editorView.camY)||0));
rt.editorView.camX=rt.camX;
rt.editorView.camY=rt.camY;
rt.camSnap=false;
return;
}
if(tr.contain){rt.camX=0;rt.camY=0;rt.camSnap=false;return;}
var stepDt=Math.min(RENDER_MOTION_CONFIG.MAX_DT,Math.max(0,Number(dt)||0));
var targetX=Math.max(0,Math.min(tr.maxCamX,(rt.pos.x+16)-tr.visW*0.5));
var targetY=Math.max(0,Math.min(tr.maxCamY,(rt.pos.y+16)-tr.visH*0.5));
if(rt.camSnap||!(stepDt>0)){
rt.camX=targetX;
rt.camY=targetY;
rt.camSnap=false;
}else{
var alpha=1-Math.exp(-RENDER_MOTION_CONFIG.CAM_DAMP_K*stepDt);
rt.camX=Math.max(0,Math.min(tr.maxCamX,rt.camX+(targetX-rt.camX)*alpha));
rt.camY=Math.max(0,Math.min(tr.maxCamY,rt.camY+(targetY-rt.camY)*alpha));
}
}
function updateTileCamera(ww,wh,dt){
if(!rt.pos)return;
var maxCamX=Math.max(0,ww-VIEW_W),maxCamY=Math.max(0,wh-VIEW_H);
var targetX=Math.max(0,Math.min(maxCamX,(rt.pos.x+16)-VIEW_W*0.5));
var targetY=Math.max(0,Math.min(maxCamY,(rt.pos.y+16)-VIEW_H*0.5));
var stepDt=Math.min(RENDER_MOTION_CONFIG.MAX_DT,Math.max(0,Number(dt)||0));
if(rt.camSnap||!(stepDt>0)){
rt.camX=targetX;
rt.camY=targetY;
rt.camSnap=false;
}else{
var alpha=1-Math.exp(-RENDER_MOTION_CONFIG.CAM_DAMP_K*stepDt);
rt.camX=Math.max(0,Math.min(maxCamX,rt.camX+(targetX-rt.camX)*alpha));
rt.camY=Math.max(0,Math.min(maxCamY,rt.camY+(targetY-rt.camY)*alpha));
}
}
function worldToScreen(wx,wy){
if(!rt.canvas||!rt.zone)return null;
var r=rt.canvas.getBoundingClientRect();
if(!r.width||!r.height)return null;
if(rt.zone.isLayered){
var tr=getLayeredTransform(rt.zone,r.width,r.height);
var cx=Math.max(0,Math.min(tr.maxCamX,Number(rt.camX)||0));
var cy=Math.max(0,Math.min(tr.maxCamY,Number(rt.camY)||0));
var sx=(tr.offsetX||0)+(wx-cx)*tr.scale;
var sy=(tr.offsetY||0)+(wy-cy)*tr.scale;
return{x:sx,y:sy,clientX:r.left+sx,clientY:r.top+sy,scale:tr.scale,scaleX:tr.scale,scaleY:tr.scale};
}
var sx2=((wx-(Number(rt.camX)||0))/VIEW_W)*r.width;
var sy2=((wy-(Number(rt.camY)||0))/VIEW_H)*r.height;
return{x:sx2,y:sy2,clientX:r.left+sx2,clientY:r.top+sy2,scale:r.width/VIEW_W,scaleX:r.width/VIEW_W,scaleY:r.height/VIEW_H};
}
function screenToWorld(clientX,clientY){
if(!rt.canvas||!rt.zone)return null;
var r=rt.canvas.getBoundingClientRect();
if(!r.width||!r.height)return null;
if(rt.zone.isLayered){
var tr=getLayeredTransform(rt.zone,r.width,r.height);
var cx=Math.max(0,Math.min(tr.maxCamX,Number(rt.camX)||0));
var cy=Math.max(0,Math.min(tr.maxCamY,Number(rt.camY)||0));
var wx=((clientX-r.left)-(tr.offsetX||0))/tr.scale+cx;
var wy=((clientY-r.top)-(tr.offsetY||0))/tr.scale+cy;
return{x:Math.max(0,Math.min(tr.ww,wx)),y:Math.max(0,Math.min(tr.wh,wy))};
}
return{x:((clientX-r.left)/r.width)*VIEW_W+rt.camX,y:((clientY-r.top)/r.height)*VIEW_H+rt.camY};
}
function drawLayeredFallback(ctx,z,tr){
ctx.fillStyle="#242a2d";ctx.fillRect(0,0,tr.ww,tr.wh);
ctx.fillStyle="#3a4448";ctx.fillRect(0,0,tr.ww,tr.wh*0.38);
ctx.fillStyle="#1a343b";ctx.fillRect(0,tr.wh*0.72,tr.ww,tr.wh*0.18);
if(z.walkableBridge){
ctx.fillStyle="#6d5238";ctx.beginPath();
z.walkableBridge.forEach(function(pt,i){var x=pt[0]*tr.ww,y=pt[1]*tr.wh;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
ctx.closePath();ctx.fill();
}
}
function drawLayeredLights(ctx,z,tr,t){
var lights=z.lights||[];
ctx.save();
ctx.globalCompositeOperation="lighter";
for(var i=0;i<lights.length;i++){
var L=lights[i],lx=L.x*tr.ww,ly=L.y*tr.wh,lr=L.r*Math.min(tr.ww,tr.wh);
var pulse=L.kind==="brazier"?(0.86+0.14*Math.sin(t*9.5+i*2.1)+0.06*Math.cos(t*17+i)):(L.kind==="gate"?(0.84+0.16*Math.sin(t*2.8)):(0.90+0.10*Math.sin(t*3.7+i*1.4)));
var a=(L.alpha||0.25)*pulse;
var grd=ctx.createRadialGradient(lx,ly,lr*0.06,lx,ly,lr*pulse);
grd.addColorStop(0,"rgba("+L.color+","+a.toFixed(3)+")");
grd.addColorStop(0.55,"rgba("+L.color+","+(a*0.35).toFixed(3)+")");
grd.addColorStop(1,"rgba("+L.color+",0)");
ctx.fillStyle=grd;
ctx.beginPath();ctx.arc(lx,ly,lr*pulse,0,Math.PI*2);ctx.fill();
}
ctx.restore();
}
function drawLayeredFogPuffs(ctx,z,tr,t){
var fc=(z&&z.fog&&z.fog.color)||"170,192,202";
var fa=(z&&z.fog&&z.fog.alpha)||0.10;
ctx.save();
for(var i=0;i<5;i++){
var fx=((i*340+t*(14+i*3))%(tr.ww+360))-180;
var fy=(i<2?tr.wh*(0.06+i*0.05):tr.wh*(0.84+(i-2)*0.05))+Math.sin(t*0.7+i)*10;
var fr=160+i*24;
var fg=ctx.createRadialGradient(fx,fy,10,fx,fy,fr);
fg.addColorStop(0,"rgba("+fc+","+fa+")");
fg.addColorStop(1,"rgba("+fc+",0)");
ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,fr,0,Math.PI*2);ctx.fill();
}
ctx.restore();
}
function readWildDecayValue(){
try{
if(typeof WORLD_DECAY!=="undefined"&&WORLD_DECAY!==null){
if(typeof WORLD_DECAY==="number")return Number.isFinite(WORLD_DECAY)?WORLD_DECAY:0;
if(typeof WORLD_DECAY.getDecay==="function"){
var v=Number(WORLD_DECAY.getDecay());
return Number.isFinite(v)?v:0;
}
}
}catch(_){}
return 0;
}
function sampleWildCurve(pts,ww,wh,stepPx,isQuad){
var out=[];
if(!Array.isArray(pts)||pts.length<2)return out;
var p=[];
for(var i=0;i<pts.length;i++)p.push([pts[i][0]*ww,pts[i][1]*wh]);
if(isQuad&&p.length===3){
var approx=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])+Math.hypot(p[2][0]-p[1][0],p[2][1]-p[1][1]);
var n=Math.max(10,Math.ceil(approx/Math.max(8,stepPx)));
for(var k=0;k<=n;k++){
var u=k/n,iu=1-u;
var x=iu*iu*p[0][0]+2*iu*u*p[1][0]+u*u*p[2][0];
var y=iu*iu*p[0][1]+2*iu*u*p[1][1]+u*u*p[2][1];
var dx=2*iu*(p[1][0]-p[0][0])+2*u*(p[2][0]-p[1][0]);
var dy=2*iu*(p[1][1]-p[0][1])+2*u*(p[2][1]-p[1][1]);
var len=Math.hypot(dx,dy)||1;
out.push({x:x,y:y,tx:dx/len,ty:dy/len,u:u});
}
return out;
}
var segLens=[],totLen=0;
for(var s=0;s<p.length-1;s++){
var sl=Math.hypot(p[s+1][0]-p[s][0],p[s+1][1]-p[s][1]);
segLens.push(sl);totLen+=sl;
}
if(totLen<=1e-3){out.push({x:p[0][0],y:p[0][1],tx:1,ty:0,u:0});return out;}
var acc=0;
for(var si=0;si<p.length-1;si++){
var slen=segLens[si],steps=Math.max(2,Math.ceil(slen/Math.max(8,stepPx)));
var stx=(p[si+1][0]-p[si][0])/(slen||1),sty=(p[si+1][1]-p[si][1])/(slen||1);
for(var j=0;j<steps;j++){
var f=j/steps;
out.push({x:p[si][0]+(p[si+1][0]-p[si][0])*f,y:p[si][1]+(p[si+1][1]-p[si][1])*f,tx:stx,ty:sty,u:(acc+slen*f)/totLen});
}
acc+=slen;
}
var lastP=p[p.length-1],prevP=p[p.length-2],ll=Math.hypot(lastP[0]-prevP[0],lastP[1]-prevP[1])||1;
out.push({x:lastP[0],y:lastP[1],tx:(lastP[0]-prevP[0])/ll,ty:(lastP[1]-prevP[1])/ll,u:1});
// Làm mượt pháp tuyến nội bộ để dải sông không bị gãy góc
for(var m=1;m<out.length-1;m++){
var sx=out[m+1].x-out[m-1].x,sy=out[m+1].y-out[m-1].y,sl2=Math.hypot(sx,sy)||1;
out[m].tx=sx/sl2;out[m].ty=sy/sl2;
}
return out;
}
function drawSoftWashEllipse(g,cx,cy,rx,ry,rot,c0,c1,c2){
if(rx<=0.5||ry<=0.5)return;
g.save();
g.translate(cx,cy);
if(rot)g.rotate(rot);
g.scale(1,ry/rx);
var grd=g.createRadialGradient(0,0,0,0,0,rx);
grd.addColorStop(0,c0);
if(c1)grd.addColorStop(0.56,c1);
grd.addColorStop(1,c2);
g.fillStyle=grd;
g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();
g.restore();
}
function traceWobblyEllipse(g,cx,cy,rx,ry,saltPrefix,detRand,count,jitter){
var n=Math.max(10,count||16),jit=jitter!=null?jitter:0.13;
var pts=[];
for(var i=0;i<n;i++){
var a=(i/n)*Math.PI*2;
var sc=1+(detRand(saltPrefix+"_w"+i)-0.5)*2*jit;
pts.push([cx+Math.cos(a)*rx*sc,cy+Math.sin(a)*ry*sc]);
}
g.beginPath();
var sx=(pts[n-1][0]+pts[0][0])*0.5,sy=(pts[n-1][1]+pts[0][1])*0.5;
g.moveTo(sx,sy);
for(var j=0;j<n;j++){
var nxt=pts[(j+1)%n];
g.quadraticCurveTo(pts[j][0],pts[j][1],(pts[j][0]+nxt[0])*0.5,(pts[j][1]+nxt[1])*0.5);
}
g.closePath();
}
var MAX_FEATHERED_GROUND_CACHE=8;
var featheredGroundCache=new Map();
function getFeatheredGroundTile(url,img){
if(!url||!img||typeof document==="undefined")return img;
if(featheredGroundCache.has(url)){
var fhit=featheredGroundCache.get(url);
featheredGroundCache.delete(url);
featheredGroundCache.set(url,fhit);
return fhit;
}
var sz=256,fade=26;
var c=document.createElement("canvas");c.width=sz;c.height=sz;
var x=c.getContext("2d");
if(!x)return img;
x.drawImage(img,0,0,sz,sz);
x.globalCompositeOperation="destination-in";
var gx=x.createLinearGradient(0,0,sz,0);
gx.addColorStop(0,"rgba(0,0,0,0)");
gx.addColorStop(fade/sz,"rgba(0,0,0,1)");
gx.addColorStop(1-fade/sz,"rgba(0,0,0,1)");
gx.addColorStop(1,"rgba(0,0,0,0)");
x.fillStyle=gx;x.fillRect(0,0,sz,sz);
var gy=x.createLinearGradient(0,0,0,sz);
gy.addColorStop(0,"rgba(0,0,0,0)");
gy.addColorStop(fade/sz,"rgba(0,0,0,1)");
gy.addColorStop(1-fade/sz,"rgba(0,0,0,1)");
gy.addColorStop(1,"rgba(0,0,0,0)");
x.fillStyle=gy;x.fillRect(0,0,sz,sz);
while(featheredGroundCache.size>=MAX_FEATHERED_GROUND_CACHE){
var oldestFKey=featheredGroundCache.keys().next().value;
var oldFCanvas=featheredGroundCache.get(oldestFKey);
if(oldFCanvas&&typeof oldFCanvas.width==="number"){oldFCanvas.width=0;oldFCanvas.height=0;}
featheredGroundCache.delete(oldestFKey);
}
featheredGroundCache.set(url,c);
return c;
}
function getWildGroundCanvas(z,tr,wSeed,ocx,ocy,detRand){
var decayVal=readWildDecayValue();
var decayTier=Math.min(4,Math.floor(decayVal/25));
var highDecay=decayVal>=100;
var cl=z.groundCluster||{id:"ash_earth",baseHex:"#1b2126",grainHex:"#273038",pathHex:"#363f47",pathEdgeHex:"#262e35",waterHex:"#15232b",waterBankHex:"#26363e",mudHex:"#202728",gravelHex:"#313940"};
var wantTile=Boolean(cl&&cl.hasCustomGroundTile===true&&cl.tileUrl);
var tileEnt=wantTile?loadLayerImage(cl.tileUrl):null;
var tileReady=Boolean(tileEnt&&tileEnt.status==="ready"&&tileEnt.img&&tileEnt.img.naturalWidth>0);
var coordKey=ocx+","+ocy;
var baseKey=coordKey+"|"+wSeed+"|"+String(z.biomeId||"")+"|"+decayTier+"|"+(highDecay?"d1":"d0")+"|"+tr.ww+"x"+tr.wh;
var cacheKey=baseKey+"|"+(tileReady?"t1":"t0");
if(wildGroundCache.has(cacheKey)){
var hit=wildGroundCache.get(cacheKey);
wildGroundCache.delete(cacheKey);
wildGroundCache.set(cacheKey,hit);
return hit;
}
if(tileReady&&wildGroundCache.has(baseKey+"|t0")){
var oldT0=wildGroundCache.get(baseKey+"|t0");
if(oldT0&&typeof oldT0.width==="number"){oldT0.width=0;oldT0.height=0;}
wildGroundCache.delete(baseKey+"|t0");
}
if(typeof document==="undefined")return null;
var off=document.createElement("canvas");
off.width=tr.ww;off.height=tr.wh;
var g=off.getContext("2d");
if(!g)return null;
var ww=tr.ww,wh=tr.wh;
var p=z.palette||{g0:cl.baseHex,g1:cl.grainHex,p0:cl.pathHex,p1:cl.pathEdgeHex,w0:"#11161b",w1:"#3c4650",tr:"#1b2520",wa:cl.waterHex,fo:"#8b9baa",ac:"#7fd1c9"};
var biomeCfg=(global.WILD_CHUNK_DATA&&typeof global.WILD_CHUNK_DATA.getBiomeConfig==="function")
  ?global.WILD_CHUNK_DATA.getBiomeConfig(z.biomeId):null;
var tintHex=(z.biomeConfig&&z.biomeConfig.tintHex)||(biomeCfg&&biomeCfg.tintHex)||cl.baseHex||"#1b2126";
var isBlood=(cl.id==="blood_grove");
var isMarsh=(cl.id==="moss_marsh");
var isBrick=(cl.id==="ruin_brick");

// Layer 0: Lặp tile nền assets/ground/*.webp kèm xoay tất định phá nhịp (fallback baseHex nếu tải lỗi/chưa xong)
if(tileReady){
var tileSz=256;
var cols=Math.ceil(ww/tileSz),rows=Math.ceil(wh/tileSz);
g.save();
g.imageSmoothingEnabled=true;
if(isBrick){
// Gạch đá: xoay tất định 0°/180° giữ thẳng hàng mạch gạch
for(var gy=0;gy<rows;gy++){
for(var gx=0;gx<cols;gx++){
var rotB=detRand("gtrot_"+gx+"_"+gy)<0.5?0:2;
g.save();
g.translate(gx*tileSz+tileSz*0.5,gy*tileSz+tileSz*0.5);
if(rotB)g.rotate(Math.PI);
g.drawImage(tileEnt.img,-tileSz*0.5,-tileSz*0.5,tileSz+0.5,tileSz+0.5);
g.restore();
}
}
}else{
// Địa hình hữu cơ (ash_earth/moss_marsh/blood_grove): nền nối liền 0° + phủ lớp xoay 0°/90°/180°/270° viền mềm để 0 lộ đường thẳng ghép ô
for(var by0=0;by0<rows;by0++){
for(var bx0=0;bx0<cols;bx0++){
g.drawImage(tileEnt.img,bx0*tileSz,by0*tileSz,tileSz+0.5,tileSz+0.5);
}
}
var softTile=getFeatheredGroundTile(cl.tileUrl,tileEnt.img);
var drawSz=tileSz+52;
for(var gy1=0;gy1<=rows;gy1++){
for(var gx1=0;gx1<=cols;gx1++){
var rotSteps=Math.floor(detRand("gtrot_"+gx1+"_"+gy1)*4);
if(rotSteps===0)continue;
var ox=(detRand("gtox_"+gx1+"_"+gy1)-0.5)*36;
var oy=(detRand("gtoy_"+gx1+"_"+gy1)-0.5)*36;
g.save();
g.translate(gx1*tileSz+tileSz*0.5+ox,gy1*tileSz+tileSz*0.5+oy);
g.rotate(rotSteps*(Math.PI*0.5));
g.drawImage(softTile,-drawSz*0.5,-drawSz*0.5,drawSz,drawSz);
g.restore();
}
}
}
// Phá nhịp lặp nhẹ bằng các mảng sáng/tối địa mạo rất mảnh
for(var vp=0;vp<14;vp++){
var vx=detRand("tvx_"+vp)*ww,vy=detRand("tvy_"+vp)*wh;
var vrx=95+detRand("tvrx_"+vp)*150,vry=58+detRand("tvry_"+vp)*96;
var vAlpha=0.045+detRand("tva_"+vp)*0.055;
var vCol=(vp%2===0)?tintHex:(cl.baseHex||"#14181c");
drawSoftWashEllipse(g,vx,vy,vrx,vry,detRand("tvr_"+vp)*3.14,hexToRgba(vCol,vAlpha),hexToRgba(vCol,vAlpha*0.42),hexToRgba(vCol,0));
}
// Phủ tintHex nhẹ theo biome để 14 biome có sắc thái riêng mà vẫn giữ chi tiết tile
g.fillStyle=tintHex;
g.globalAlpha=isBlood?0.15:(isBrick?0.20:0.18);
g.fillRect(0,0,ww,wh);
g.restore();
}else{
var bg=g.createLinearGradient(0,0,ww,wh);
bg.addColorStop(0,cl.baseHex||p.g0);
bg.addColorStop(0.52,p.g1||cl.grainHex);
bg.addColorStop(1,cl.baseHex||p.g0);
g.fillStyle=bg;
g.fillRect(0,0,ww,wh);
g.save();
for(var gr=0;gr<44;gr++){
var gx0=detRand("gpx_"+gr)*ww,gy0=detRand("gpy_"+gr)*wh;
var grx=26+detRand("gprx_"+gr)*64,gry=14+detRand("gpry_"+gr)*32;
var gcol=(gr%2===0)?(cl.grainHex||"#273038"):(cl.baseHex||"#1b2126");
var ga=0.14+detRand("gpa_"+gr)*0.12;
drawSoftWashEllipse(g,gx0,gy0,grx,gry,detRand("gpr_"+gr)*3.14,hexToRgba(gcol,ga),hexToRgba(gcol,ga*0.4),hexToRgba(gcol,0));
}
for(var spk=0;spk<72;spk++){
g.fillStyle=spk%3===0?(cl.gravelHex||"#313940"):(cl.grainHex||"#273038");
g.globalAlpha=0.22;
g.fillRect(Math.floor(detRand("sx_"+spk)*ww),Math.floor(detRand("sy_"+spk)*wh),3,2);
}
g.restore();
}
if(z.secondaryBiomeId&&z.secondaryPalette&&z.blendWeight>0){
var sp=z.secondaryPalette;
g.save();
g.globalAlpha=Math.min(tileReady?0.17:0.26,0.08+z.blendWeight*0.36);
var bGrd=g.createRadialGradient(ww*0.84,wh*0.24,40,ww*0.84,wh*0.24,ww*0.55);
bGrd.addColorStop(0,sp.p0||sp.g1);
bGrd.addColorStop(0.55,sp.g1||sp.g0);
bGrd.addColorStop(1,"rgba(0,0,0,0)");
g.fillStyle=bGrd;
g.fillRect(0,0,ww,wh);
g.restore();
}

// Bảng sắc nước / bùn mềm theo cụm (riêng blood_grove giữ sắc nước đen pha đỏ khô rất trầm)
var bankHex=isBlood?"#1a0e10":(isMarsh?"#172019":"#1c2428");
var midWaterHex=isBlood?"#210e13":(isMarsh?"#152824":"#162730");
var deepWaterHex=isBlood?"#0d0608":(isMarsh?"#0a1516":"#0b161d");
var mudCoreHex=isBlood?"#180d10":(isMarsh?"#161f19":"#1c2224");
var mudRimHex=isBlood?"#241418":(isMarsh?"#202b23":"#252d30");
var rippleRgb=isBlood?"142,92,98":(isMarsh?"132,162,152":"144,168,178");

// Layer 1a: Mảng sỏi (gravel) & vũng bùn mềm (mud) — bỏ viền stroke cứng
var tzs=Array.isArray(z.terrainZones)?z.terrainZones:[];
g.save();
for(var ti=0;ti<tzs.length;ti++){
var tz=tzs[ti];
if(tz.kind==="gravel"){
var gcx=tz.cx*ww,gcy=tz.cy*wh,grx0=tz.rx*ww,gry0=tz.ry*wh;
drawSoftWashEllipse(g,gcx,gcy,grx0*1.12,gry0*1.12,0,hexToRgba(cl.gravelHex||"#313940",0.22),hexToRgba(cl.gravelHex||"#313940",0.09),hexToRgba(cl.gravelHex||"#313940",0));
for(var pb=0;pb<20;pb++){
var ang=detRand(tz.id+"_a"+pb)*6.283,rad=Math.sqrt(detRand(tz.id+"_r"+pb));
var pbx=gcx+Math.cos(ang)*grx0*0.86*rad;
var pby=gcy+Math.sin(ang)*gry0*0.86*rad;
var pw=1.6+detRand(tz.id+"_pw"+pb)*2.6,ph=1.2+detRand(tz.id+"_ph"+pb)*1.8;
g.fillStyle="rgba(8,10,12,0.34)";
g.beginPath();g.ellipse(pbx+0.8,pby+0.9,pw,ph,ang,0,Math.PI*2);g.fill();
g.fillStyle=(pb%3===0)?"rgba(154,158,154,0.36)":hexToRgba(cl.gravelHex||"#485056",0.48);
g.beginPath();g.ellipse(pbx,pby,pw,ph,ang,0,Math.PI*2);g.fill();
}
}else if(tz.kind==="mud"){
var mcx=tz.cx*ww,mcy=tz.cy*wh,mrx=tz.rx*ww,mry=tz.ry*wh;
// Bờ bùn loang lồi lõm nhiều lớp radialGradient (0 viền cứng)
drawSoftWashEllipse(g,mcx,mcy,mrx*1.26,mry*1.26,0,hexToRgba(mudRimHex,0.44),hexToRgba(mudRimHex,0.18),hexToRgba(mudRimHex,0));
for(var ml=0;ml<7;ml++){
var ma=(ml/7)*6.283+detRand(tz.id+"_ma"+ml)*0.55;
var md=0.22+detRand(tz.id+"_md"+ml)*0.34;
var lx=mcx+Math.cos(ma)*mrx*md,ly=mcy+Math.sin(ma)*mry*md;
var lrx=mrx*(0.46+detRand(tz.id+"_lr"+ml)*0.26);
var lry=mry*(0.46+detRand(tz.id+"_lh"+ml)*0.26);
drawSoftWashEllipse(g,lx,ly,lrx,lry,ma*0.5,hexToRgba(mudCoreHex,0.62),hexToRgba(mudRimHex,0.30),hexToRgba(mudRimHex,0));
}
drawSoftWashEllipse(g,mcx,mcy,mrx*0.72,mry*0.72,0,hexToRgba(deepWaterHex,0.42),hexToRgba(mudCoreHex,0.22),hexToRgba(mudCoreHex,0));
for(var ms=0;ms<6;ms++){
var msx=mcx+(detRand(tz.id+"_sx"+ms)-0.5)*mrx*1.1;
var msy=mcy+(detRand(tz.id+"_sy"+ms)-0.5)*mry*1.0;
g.fillStyle="rgba("+rippleRgb+",0.11)";
g.beginPath();g.ellipse(msx,msy,4+detRand(tz.id+"_sw"+ms)*6,1.2,0,0,Math.PI*2);g.fill();
}
}
}
g.restore();

// Layer 1b: Lối mòn mềm nhiều lớp (đất nén viền mờ nhiễu hạt + sỏi rải lác đác theo seed dọc đường, giữ nguyên tọa độ edgeHash)
var pathList=Array.isArray(z.paths)?z.paths:[];
if(pathList.length){
var pathEdgeCol=isBlood?"#26191b":(isMarsh?"#212922":(isBrick?"#2c3035":"#332f2a"));
var pathCoreCol=isBlood?"#3a292b":(isMarsh?"#363e34":(isBrick?"#464a4e":"#4c463e"));
var pathDustCol=isBlood?"#4f3a3a":(isMarsh?"#4b5246":(isBrick?"#5e6366":"#645d53"));
var coreStrength=isBrick?0.21:0.26;
g.save();
for(var pa=0;pa<pathList.length;pa++){
var pts=pathList[pa].pts;
if(!pts||pts.length<2)continue;
var pSamples=sampleWildCurve(pts,ww,wh,18,pts.length===3);
// Pass 1: Viền đất nén mờ tán rộng (pin chuẩn tại u=0 và u=1 để khớp biên 2 chiều)
for(var si=0;si<pSamples.length;si++){
var sm=pSamples[si];
var pin=Math.min(1,sm.u*5,(1-sm.u)*5);
var jx=(detRand("pe_jx_"+pa+"_"+si)-0.5)*10*pin;
var jy=(detRand("pe_jy_"+pa+"_"+si)-0.5)*10*pin;
var er=44+detRand("pe_r_"+pa+"_"+si)*14;
drawSoftWashEllipse(g,sm.x+jx,sm.y+jy,er,er*0.86,Math.atan2(sm.ty,sm.tx),hexToRgba(pathEdgeCol,0.22),hexToRgba(pathEdgeCol,0.09),hexToRgba(pathEdgeCol,0));
}
// Pass 2: Lõi đất nén rải mềm + nhiễu hạt đất dọc đường
for(var si2=0;si2<pSamples.length;si2++){
var sm2=pSamples[si2];
var pin2=Math.min(1,sm2.u*5,(1-sm2.u)*5);
var cx2=sm2.x+(detRand("pc_jx_"+pa+"_"+si2)-0.5)*8*pin2;
var cy2=sm2.y+(detRand("pc_jy_"+pa+"_"+si2)-0.5)*8*pin2;
var cr=26+detRand("pc_r_"+pa+"_"+si2)*11;
drawSoftWashEllipse(g,cx2,cy2,cr,cr*0.80,Math.atan2(sm2.ty,sm2.tx),hexToRgba(pathCoreCol,coreStrength),hexToRgba(pathCoreCol,coreStrength*0.44),hexToRgba(pathCoreCol,0));
// Nhiễu hạt bụi/đất nén mảnh
var nx=-sm2.ty,ny=sm2.tx;
for(var grn=0;grn<4;grn++){
var gOff=(detRand("pg_o_"+pa+"_"+si2+"_"+grn)-0.5)*54;
var gx2=sm2.x+nx*gOff+(detRand("pg_x_"+pa+"_"+si2+"_"+grn)-0.5)*14;
var gy2=sm2.y+ny*gOff+(detRand("pg_y_"+pa+"_"+si2+"_"+grn)-0.5)*14;
g.fillStyle=(grn%2===0)?hexToRgba(pathDustCol,0.20):hexToRgba(pathEdgeCol,0.24);
g.fillRect(Math.floor(gx2),Math.floor(gy2),2+(grn%2),2);
}
}
// Pass 3: Sỏi rải lác đác theo seed dọc 2 mép lối mòn
for(var si3=0;si3<pSamples.length;si3++){
if(detRand("ps_skip_"+pa+"_"+si3)<0.22)continue;
var sm3=pSamples[si3];
var nx3=-sm3.ty,ny3=sm3.tx;
var pCount=1+(detRand("ps_cnt_"+pa+"_"+si3)>0.58?1:0);
for(var pk=0;pk<pCount;pk++){
var side=detRand("ps_sd_"+pa+"_"+si3+"_"+pk)<0.5?-1:1;
var dist=14+detRand("ps_d_"+pa+"_"+si3+"_"+pk)*26;
var px0=sm3.x+nx3*side*dist+(detRand("ps_dx_"+pa+"_"+si3+"_"+pk)-0.5)*10;
var py0=sm3.y+ny3*side*dist+(detRand("ps_dy_"+pa+"_"+si3+"_"+pk)-0.5)*10;
var prx=1.5+detRand("ps_rx_"+pa+"_"+si3+"_"+pk)*2.4;
var pry=1.1+detRand("ps_ry_"+pa+"_"+si3+"_"+pk)*1.5;
var pang=detRand("ps_ag_"+pa+"_"+si3+"_"+pk)*3.14;
g.fillStyle="rgba(8,10,12,0.34)";
g.beginPath();g.ellipse(px0+0.7,py0+0.8,prx,pry,pang,0,Math.PI*2);g.fill();
g.fillStyle=(pk%2===0)?hexToRgba(pathDustCol,0.44):"rgba(148,150,144,0.32)";
g.beginPath();g.ellipse(px0,py0,prx,pry,pang,0,Math.PI*2);g.fill();
}
}
}
g.restore();
}

// Layer 1c: Sông / suối & vũng nước nông — bờ lồi lõm tự nhiên bằng nét loang bùn tối -> nước đục sâu ở tâm
g.save();
g.lineCap="round";g.lineJoin="round";
for(var wi=0;wi<tzs.length;wi++){
var wz=tzs[wi];
if(wz.kind==="river"&&Array.isArray(wz.pts)&&wz.pts.length>=2){
var halfW=(wz.width||0.072)*Math.min(ww,wh)*0.625;
var rSamples=sampleWildCurve(wz.pts,ww,wh,14,false);
var phL1=detRand(wz.id+"_pl1")*6.283,phL2=detRand(wz.id+"_pl2")*6.283;
var phR1=detRand(wz.id+"_pr1")*6.283,phR2=detRand(wz.id+"_pr2")*6.283;
var bankL=[],bankR=[],waterL=[],waterR=[];
for(var ri=0;ri<rSamples.length;ri++){
var rs=rSamples[ri];
var pinR=Math.min(1,rs.u*6,(1-rs.u)*6);
var wobL=1+(Math.sin(rs.u*19+phL1)*0.14+Math.sin(rs.u*41+phL2)*0.08)*pinR;
var wobR=1+(Math.sin(rs.u*17+phR1)*0.14+Math.sin(rs.u*37+phR2)*0.08)*pinR;
var rnx=-rs.ty,rny=rs.tx;
bankL.push([rs.x+rnx*halfW*1.10*wobL,rs.y+rny*halfW*1.10*wobL]);
bankR.push([rs.x-rnx*halfW*1.10*wobR,rs.y-rny*halfW*1.10*wobR]);
waterL.push([rs.x+rnx*halfW*0.86*wobL,rs.y+rny*halfW*0.86*wobL]);
waterR.push([rs.x-rnx*halfW*0.86*wobR,rs.y-rny*halfW*0.86*wobR]);
}
// Lớp 1: Loang bùn ẩm sẫm tán mềm dọc bờ (0 viền mảnh cứng)
for(var bi0=0;bi0<rSamples.length;bi0++){
var bsm=rSamples[bi0];
var radOut=halfW*(1.56+detRand(wz.id+"_bo"+bi0)*0.22);
drawSoftWashEllipse(g,bsm.x,bsm.y,radOut,radOut*0.92,0,hexToRgba(bankHex,0.34),hexToRgba(bankHex,0.14),hexToRgba(bankHex,0));
if(bi0%2===0){
drawSoftWashEllipse(g,bankL[bi0][0],bankL[bi0][1],halfW*0.54,halfW*0.44,Math.atan2(bsm.ty,bsm.tx),hexToRgba(mudCoreHex,0.44),hexToRgba(bankHex,0.18),hexToRgba(bankHex,0));
drawSoftWashEllipse(g,bankR[bi0][0],bankR[bi0][1],halfW*0.54,halfW*0.44,Math.atan2(bsm.ty,bsm.tx),hexToRgba(mudCoreHex,0.44),hexToRgba(bankHex,0.18),hexToRgba(bankHex,0));
}
}
// Lớp 2: Bờ bùn lồi lõm mềm (alpha thấp để mép loang hòa tự nhiên vào nền)
g.fillStyle=hexToRgba(bankHex,0.42);
g.beginPath();
g.moveTo(bankL[0][0],bankL[0][1]);
for(var bl=1;bl<bankL.length;bl++)g.lineTo(bankL[bl][0],bankL[bl][1]);
for(var br=bankR.length-1;br>=0;br--)g.lineTo(bankR[br][0],bankR[br][1]);
g.closePath();g.fill();
// Lớp 3: Mặt nước đục ven bờ -> nước sâu tối dần vào tâm (kèm đầu nối tròn mềm tránh cắt cụt ở ngã ba sông)
g.fillStyle=hexToRgba(midWaterHex,0.68);
g.beginPath();
g.moveTo(waterL[0][0],waterL[0][1]);
for(var wl=1;wl<waterL.length;wl++)g.lineTo(waterL[wl][0],waterL[wl][1]);
for(var wr=waterR.length-1;wr>=0;wr--)g.lineTo(waterR[wr][0],waterR[wr][1]);
g.closePath();g.fill();
for(var di0=0;di0<rSamples.length;di0++){
var dsm=rSamples[di0];
drawSoftWashEllipse(g,dsm.x,dsm.y,halfW*0.96,halfW*0.88,Math.atan2(dsm.ty,dsm.tx),hexToRgba(midWaterHex,0.52),hexToRgba(midWaterHex,0.22),hexToRgba(midWaterHex,0));
var dRad=halfW*(0.68+detRand(wz.id+"_dr"+di0)*0.14);
drawSoftWashEllipse(g,dsm.x,dsm.y,dRad,dRad*0.86,Math.atan2(dsm.ty,dsm.tx),hexToRgba(deepWaterHex,0.82),hexToRgba(deepWaterHex,0.38),hexToRgba(deepWaterHex,0));
}
// Bo mềm 2 đầu đoạn sông (tránh đầu cụt ở nhánh phụ)
var rEnd0=rSamples[0],rEnd1=rSamples[rSamples.length-1];
drawSoftWashEllipse(g,rEnd0.x,rEnd0.y,halfW*1.05,halfW*1.05,0,hexToRgba(deepWaterHex,0.72),hexToRgba(midWaterHex,0.44),hexToRgba(bankHex,0));
drawSoftWashEllipse(g,rEnd1.x,rEnd1.y,halfW*1.05,halfW*1.05,0,hexToRgba(deepWaterHex,0.72),hexToRgba(midWaterHex,0.44),hexToRgba(bankHex,0));
// Lớp 4: Gợn dòng mảnh bên trong alpha thấp (3 sợi uốn ngắt quãng mềm)
var lanes=[-0.28,0.03,0.26];
for(var ln=0;ln<lanes.length;ln++){
g.strokeStyle="rgba("+rippleRgb+","+(ln===1?"0.14":"0.10")+")";
g.lineWidth=ln===1?1.3:1.0;
g.setLineDash(ln===1?[14,22,8,20]:[10,24,6,18]);
g.lineDashOffset=detRand(wz.id+"_ld"+ln)*24;
g.beginPath();
for(var fi=0;fi<rSamples.length;fi++){
var fs=rSamples[fi];
var fnx=-fs.ty,fny=fs.tx;
var swayOff=(lanes[ln]+Math.sin(fs.u*14+ln*2.1)*0.07)*halfW;
var fx=fs.x+fnx*swayOff,fy=fs.y+fny*swayOff;
if(fi===0)g.moveTo(fx,fy);else g.lineTo(fx,fy);
}
g.stroke();
}
g.setLineDash([]);
}else if(wz.kind==="shallow_water"){
var scx=wz.cx*ww,scy=wz.cy*wh,srx=wz.rx*ww,sry=wz.ry*wh;
// Bờ bùn ẩm loang mềm quanh vũng nước nông
drawSoftWashEllipse(g,scx,scy,srx*1.32,sry*1.32,0,hexToRgba(bankHex,0.46),hexToRgba(bankHex,0.18),hexToRgba(bankHex,0));
for(var sb=0;sb<7;sb++){
var sa=(sb/7)*6.283+detRand(wz.id+"_sa"+sb)*0.45;
var sbx=scx+Math.cos(sa)*srx*0.62,sby=scy+Math.sin(sa)*sry*0.62;
drawSoftWashEllipse(g,sbx,sby,srx*0.58,sry*0.56,sa*0.4,hexToRgba(mudCoreHex,0.42),hexToRgba(bankHex,0.18),hexToRgba(bankHex,0));
}
// Thân vũng nước bờ lồi lõm mềm (không stroke viền cứng)
g.save();
traceWobblyEllipse(g,scx,scy,srx*1.02,sry*1.02,wz.id+"_sh",detRand,18,0.13);
g.clip();
drawSoftWashEllipse(g,scx,scy,srx*1.25,sry*1.25,0,hexToRgba(deepWaterHex,0.92),hexToRgba(midWaterHex,0.86),hexToRgba(bankHex,0.58));
drawSoftWashEllipse(g,scx-srx*0.08,scy-sry*0.06,srx*0.68,sry*0.64,0,hexToRgba(deepWaterHex,0.68),hexToRgba(deepWaterHex,0.24),hexToRgba(deepWaterHex,0));
// Gợn nước mảnh alpha thấp bên trong
g.strokeStyle="rgba("+rippleRgb+",0.13)";
g.lineWidth=1.1;
for(var rp=0;rp<4;rp++){
var rpx=scx+(detRand(wz.id+"_rx"+rp)-0.5)*srx*0.82;
var rpy=scy+(detRand(wz.id+"_ry"+rp)-0.5)*sry*0.76;
var rlen=12+detRand(wz.id+"_rl"+rp)*18;
g.beginPath();
g.moveTo(rpx-rlen*0.5,rpy);
g.quadraticCurveTo(rpx,rpy-2.2,rpx+rlen*0.5,rpy+0.5);
g.stroke();
}
g.restore();
}
}
g.restore();

// Layer 1d: Nền mềm quanh khu POI & vệt rò rỉ cổng Bí Cảnh (bleedTag — dùng radialGradient mềm)
var poiList=Array.isArray(z.poiAnchors)?z.poiAnchors:[];
if(poiList.length){
g.save();
for(var pi0=0;pi0<poiList.length;pi0++){
var pa0=poiList[pi0];
drawSoftWashEllipse(g,pa0.nx*ww,pa0.ny*wh,58,28,0,hexToRgba(cl.baseHex||"#181d22",0.16),hexToRgba(cl.baseHex||"#181d22",0.07),hexToRgba(cl.baseHex||"#181d22",0));
}
g.restore();
}
if(z.bleedTag){
g.save();
if(z.bleedTag==="bach_cot_bleed"){
for(var bi=0;bi<10;bi++){
var bx=(0.16+detRand("bbx_"+bi)*0.68)*ww,by=(0.16+detRand("bby_"+bi)*0.68)*wh;
var bRx=22+detRand("bbr_"+bi)*28,bRy=11+detRand("bbr2_"+bi)*14;
var isAsh=(bi%2===0);
drawSoftWashEllipse(g,bx,by,bRx,bRy,detRand("bba_"+bi)*3.14,isAsh?"rgba(176,172,164,0.14)":"rgba(56,12,18,0.24)",isAsh?"rgba(176,172,164,0.05)":"rgba(56,12,18,0.09)","rgba(0,0,0,0)");
}
}else if(z.bleedTag==="truong_hoc_bleed"){
for(var ci=0;ci<9;ci++){
var cx0=(0.18+detRand("thx_"+ci)*0.64)*ww,cy0=(0.18+detRand("thy_"+ci)*0.64)*wh;
drawSoftWashEllipse(g,cx0,cy0,24+detRand("thr_"+ci)*24,9+detRand("thr2_"+ci)*9,detRand("tha_"+ci)*3.14,"rgba(214,212,200,0.11)","rgba(214,212,200,0.04)","rgba(0,0,0,0)");
g.strokeStyle="rgba(222,220,208,0.13)";g.lineWidth=1.1;g.setLineDash([4,5]);
g.beginPath();g.moveTo(cx0-10,cy0-2);g.lineTo(cx0+12,cy0+3);g.stroke();
}
g.setLineDash([]);
}else if(z.bleedTag==="thuong_mai_bleed"){
for(var mi=0;mi<5;mi++){
var mx0=(0.20+detRand("tmx_"+mi)*0.60)*ww,my0=(0.20+detRand("tmy_"+mi)*0.60)*wh;
var rg=g.createRadialGradient(mx0,my0,4,mx0,my0,56);
rg.addColorStop(0,mi%2===0?"rgba(142,208,224,0.13)":"rgba(6,8,12,0.32)");
rg.addColorStop(1,"rgba(0,0,0,0)");
g.fillStyle=rg;g.beginPath();g.arc(mx0,my0,56,0,Math.PI*2);g.fill();
}
// Mảnh kính vỡ nhỏ alpha dịu
g.fillStyle="rgba(176,214,226,0.24)";
for(var sh=0;sh<14;sh++){
var sx0=(0.18+detRand("shx_"+sh)*0.64)*ww,sy0=(0.18+detRand("shy_"+sh)*0.64)*wh;
g.beginPath();g.moveTo(sx0,sy0);g.lineTo(sx0+6,sy0+2);g.lineTo(sx0+2,sy0+6);g.closePath();g.fill();
}
}
g.restore();
}
// Kéo tối nhẹ toàn nền khi WORLD_DECAY >= 100
if(highDecay){
g.fillStyle="rgba(10,7,10,0.20)";
g.fillRect(0,0,ww,wh);
g.fillStyle="rgba(68,12,18,0.08)";
g.fillRect(0,0,ww,wh);
}

while(wildGroundCache.size>=MAX_WILD_GROUND_CACHE){
var oldestKey=wildGroundCache.keys().next().value;
var oldCanvas=wildGroundCache.get(oldestKey);
if(oldCanvas&&typeof oldCanvas.width==="number"){oldCanvas.width=0;oldCanvas.height=0;}
wildGroundCache.delete(oldestKey);
}
wildGroundCache.set(cacheKey,off);
return off;
}
function drawWildCrossings(ctx,z,tr){
var crs=Array.isArray(z.crossings)?z.crossings:[];
if(!crs.length)return;
for(var i=0;i<crs.length;i++){
var c=crs[i];
var px=c.nx*tr.ww,py=c.ny*tr.wh;
var spec=(global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.resolveWildPropSprite==="function")
  ?global.PIXEL_MAP_DATA.resolveWildPropSprite(c,i):null;
if(spec&&spec.hasCustomAsset&&spec.url){
var ent=loadLayerImage(spec.url);
if(ent&&ent.status==="ready"&&ent.img&&ent.img.naturalHeight>0){
var dh=(spec.h||88)*(c.scale||1);
var dw=dh*(ent.img.naturalWidth/ent.img.naturalHeight);
ctx.save();
ctx.translate(px,py);
ctx.imageSmoothingEnabled=true;
ctx.drawImage(ent.img,-dw*0.5,-dh*0.5,dw,dh);
ctx.restore();
continue;
}
}
// Fallback procedural khi ảnh cầu/đá nhảy chưa load xong
ctx.save();
ctx.translate(px,py);
if(c.slug==="cau-go-muc"){
ctx.fillStyle="#4c3b2c";ctx.strokeStyle="#1e1711";ctx.lineWidth=2;
ctx.fillRect(-54,-24,108,48);ctx.strokeRect(-54,-24,108,48);
}else{
ctx.fillStyle="#5f676c";ctx.strokeStyle="#202528";ctx.lineWidth=1.5;
for(var s=-1;s<=1;s++){ctx.beginPath();ctx.ellipse(s*24,(s%2)*7,14,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
}
ctx.restore();
}
}
function drawWildChunkBase(ctx,z,tr,t){
var stNow=getSt();
var wSeed=(stNow&&Number.isFinite(Number(stNow.worldSeed)))?Math.floor(Number(stNow.worldSeed)):1;
var ocx=(z.outerCoord&&Number.isFinite(Number(z.outerCoord.cx)))?Math.trunc(Number(z.outerCoord.cx)):0;
var ocy=(z.outerCoord&&Number.isFinite(Number(z.outerCoord.cy)))?Math.trunc(Number(z.outerCoord.cy)):0;
var detRand=function(salt){
  if(global.OUTER_RING_GEN&&typeof global.OUTER_RING_GEN.hash2D==="function"){
    return global.OUTER_RING_GEN.hash2D(wSeed,ocx,ocy,salt);
  }
  var s=wSeed+"|"+ocx+"|"+ocy+"|"+salt,h=2166136261>>>0;
  for(var hi=0;hi<s.length;hi++){h^=s.charCodeAt(hi);h=Math.imul(h,16777619)>>>0;}
  return (h>>>0)/4294967296;
};
var drewTplArt=false;
var wtpl=z.wildTemplate;
if(wtpl&&wtpl.hasArt===true&&wtpl.groundPath){
var tplEnt=loadLayerImage(wtpl.groundPath);
if(tplEnt&&tplEnt.status==="ready"&&tplEnt.img&&tplEnt.img.naturalHeight>0){
ctx.save();
ctx.imageSmoothingEnabled=true;
if(wtpl.flipX){
ctx.translate(tr.ww,0);
ctx.scale(-1,1);
}
ctx.drawImage(tplEnt.img,0,0,tr.ww,tr.wh);
ctx.restore();
drewTplArt=true;
}
}
if(!drewTplArt){
var cached=getWildGroundCanvas(z,tr,wSeed,ocx,ocy,detRand);
if(cached){
ctx.drawImage(cached,0,0,tr.ww,tr.wh);
}else{
ctx.fillStyle=(z.groundCluster&&z.groundCluster.baseHex)||"#1b2126";
ctx.fillRect(0,0,tr.ww,tr.wh);
}
// Layer 2a: Vẽ cầu gỗ mục & đá nhảy phẳng nằm trên mặt nước, dưới chân nhân vật
drawWildCrossings(ctx,z,tr);
}
// Vẽ props phẳng nằm sát mặt đất (đầm sương / khe hư vô); các prop đứng sẽ được Y-sort cùng nhân vật
var props=z.props||[];
for(var i=0;i<props.length;i++){
var pr=props[i];
if(pr.kind!=="mist_pool"&&pr.kind!=="void_rift")continue;
var px=pr.nx*tr.ww,py=pr.ny*tr.wh,sc=pr.scale||1;
var pid=pr.id||("pr_"+i);
var phase=detRand(pid+"_ph")*Math.PI*2;
ctx.save();
ctx.translate(px,py);ctx.scale(sc,sc);
if(pr.kind==="mist_pool"){
  // Nhiều lớp radialGradient mềm (xám tro / xanh mực trầm / ngọc tối nhạt), trôi và co giãn nhẹ theo t (deltaTime)
  var breath=1+0.045*Math.sin(t*0.65+phase);
  var driftX=Math.sin(t*0.42+phase)*3.2;
  var driftY=Math.cos(t*0.36+phase*1.3)*1.8;
  var puffs=[
    {ox:-10+detRand(pid+"_x0")*8,oy:-3+detRand(pid+"_y0")*6,rx:34,ry:16,c0:"rgba(30,44,50,0.34)",c1:"rgba(64,86,92,0.14)"},
    {ox:8+detRand(pid+"_x1")*9,oy:2+detRand(pid+"_y1")*5,rx:28,ry:13,c0:"rgba(122,136,144,0.22)",c1:"rgba(76,104,104,0.09)"},
    {ox:-2+detRand(pid+"_x2")*6,oy:-4+detRand(pid+"_y2")*6,rx:22,ry:10,c0:"rgba(84,118,116,0.16)",c1:"rgba(138,148,154,0.06)"}
  ];
  for(var mp=0;mp<puffs.length;mp++){
    var pf=puffs[mp];
    var sx=pf.ox+driftX*(mp===0?0.7:(mp===1?-0.9:0.45));
    var sy=pf.oy+driftY*(mp===1?-0.6:0.8);
    ctx.save();
    ctx.translate(sx,sy);
    ctx.scale(breath,breath*(pf.ry/pf.rx));
    var mg=ctx.createRadialGradient(0,0,2,0,0,pf.rx);
    mg.addColorStop(0,pf.c0);
    mg.addColorStop(0.55,pf.c1);
    mg.addColorStop(1,"rgba(24,34,40,0)");
    ctx.fillStyle=mg;
    ctx.beginPath();ctx.arc(0,0,pf.rx,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
}else if(pr.kind==="void_rift"){
  // Khe nứt gãy khúc tất định, không viền neon, bóng mực trầm ở đáy
  var rot=(detRand(pid+"_rot")-0.5)*1.1;
  var riftPulse=0.82+0.14*Math.sin(t*0.95+phase);
  ctx.rotate(rot);
  var vg=ctx.createRadialGradient(0,0,2,0,0,26);
  vg.addColorStop(0,"rgba(12,10,16,"+(0.48*riftPulse).toFixed(3)+")");
  vg.addColorStop(0.55,"rgba(46,34,58,"+(0.18*riftPulse).toFixed(3)+")");
  vg.addColorStop(1,"rgba(18,14,24,0)");
  ctx.save();
  ctx.scale(1.25,0.58);
  ctx.fillStyle=vg;
  ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fill();
  ctx.restore();
  var pts=[[-20,-3+detRand(pid+"_r0")*5]];
  for(var rk=1;rk<=5;rk++){
    var rx=-20+rk*8+(detRand(pid+"_rx"+rk)-0.5)*3.4;
    var ry=(detRand(pid+"_ry"+rk)-0.5)*10.5;
    pts.push([rx,ry]);
  }
  ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="rgba(14,11,18,"+(0.88*riftPulse).toFixed(3)+")";
  ctx.lineWidth=3.1;
  ctx.beginPath();
  for(var rj=0;rj<pts.length;rj++){if(rj===0)ctx.moveTo(pts[rj][0],pts[rj][1]);else ctx.lineTo(pts[rj][0],pts[rj][1]);}
  ctx.stroke();
  ctx.strokeStyle="rgba(120,96,142,"+(0.34*riftPulse).toFixed(3)+")";
  ctx.lineWidth=1.15;
  ctx.stroke();
  // Nhánh nứt phụ ngắn
  var bIdx=2;
  var bx=pts[bIdx][0],by=pts[bIdx][1];
  var bDir=detRand(pid+"_bd")<0.5?-1:1;
  ctx.strokeStyle="rgba(18,14,24,"+(0.72*riftPulse).toFixed(3)+")";
  ctx.lineWidth=1.6;
  ctx.beginPath();
  ctx.moveTo(bx,by);
  ctx.lineTo(bx+(detRand(pid+"_bx1")-0.3)*8,by+bDir*(6+detRand(pid+"_by1")*6));
  ctx.stroke();
}
ctx.restore();
}
}
function isChunkLanternLit(z,st){
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.outerCoord||!st)return false;
var key=Math.trunc(z.outerCoord.cx)+","+Math.trunc(z.outerCoord.cy);
if(st.clearedChunks&&global.OUTER_RING_GEN&&typeof global.OUTER_RING_GEN.isClearedEntry==="function"&&global.OUTER_RING_GEN.isClearedEntry(st.clearedChunks,"lantern:"+key,Date.now()))return true;
if(typeof global.isWildLanternLit==="function")return global.isWildLanternLit(st,key);
var wp=st.wildPois&&st.wildPois[key];
if(!wp||wp.litCycle==null)return false;
var cur=typeof global.getWildDecayCycle==="function"?global.getWildDecayCycle(st):(Number(st.wildDecayCycle)||0);
return Math.floor(Number(wp.litCycle))===Math.floor(Number(cur));
}
function drawWildPropItem(ctx,pr,idx,z,tr,t){
var p=z.palette||{g0:"#1c2228",g1:"#262e36",p0:"#353e47",w0:"#11161b",w1:"#3c4650",tr:"#1b2520",wa:"#131e24",fo:"#8b9baa",ac:"#7fd1c9"};
var px=pr.nx*tr.ww,py=pr.ny*tr.wh,sc=pr.scale||1;
var pal=pr.fromSecondary&&z.secondaryPalette?z.secondaryPalette:p;
var spec=(global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.resolveWildPropSprite==="function")
  ?global.PIXEL_MAP_DATA.resolveWildPropSprite(pr,idx):null;
var prId=pr.id||("prop-"+idx);
var isStealthCover=Boolean(pr.slug==="bui-lau"&&rt.stealthState&&rt.stealthState.active&&rt.stealthState.coverPropId===prId);
if(spec&&spec.hasCustomAsset&&spec.url){
var ent=loadLayerImage(spec.url);
if(ent&&ent.status==="ready"&&ent.img&&ent.img.naturalHeight>0){
var dh=spec.h*sc;
var dw=dh*(ent.img.naturalWidth/ent.img.naturalHeight);
var dx=px-dw*(spec.anchorX!=null?spec.anchorX:0.5);
var dy=py-dh*(spec.anchorY!=null?spec.anchorY:0.94);
ctx.save();
ctx.fillStyle="rgba(6,8,12,0.34)";
ctx.beginPath();ctx.ellipse(px,py+2,(spec.shRx||22)*sc,(spec.shRy||7)*sc,0,0,Math.PI*2);ctx.fill();
ctx.imageSmoothingEnabled=true;
if(isStealthCover)ctx.globalAlpha=0.62;
if(spec.sway&&!isReducedMotion()){
var windF=rt.currentWeather&&Number.isFinite(rt.currentWeather.windX)?Math.max(-1.6,Math.min(1.6,rt.currentWeather.windX/60)):-0.35;
var rustle=isStealthCover?(Math.sin(t*5.4+idx)*0.055):0;
var sway=Math.sin(t*2.1+idx*1.7)*0.045+windF*0.03+rustle;
ctx.translate(px,py);
ctx.transform(1,0,sway,1,0,0);
ctx.drawImage(ent.img,dx-px,dy-py,dw,dh);
}else{
ctx.drawImage(ent.img,dx,dy,dw,dh);
}
ctx.globalAlpha=1;
if(spec.halo&&pr.slug==="den-dau"){
var lit=isChunkLanternLit(z,getSt());
if(lit){
var rm=isReducedMotion();
var flk=rm?0.96:(0.90+0.10*Math.sin(t*4.2+idx*1.3));
var gx=px,gy=dy+dh*0.30;
var haloR=205*sc;
var hg=ctx.createRadialGradient(gx,gy,6,gx,gy,haloR);
hg.addColorStop(0,"rgba(236,178,96,"+(0.42*flk).toFixed(3)+")");
hg.addColorStop(0.45,"rgba(202,138,62,"+(0.18*flk).toFixed(3)+")");
hg.addColorStop(1,"rgba(160,96,42,0)");
ctx.fillStyle=hg;
ctx.beginPath();ctx.arc(gx,gy,haloR,0,Math.PI*2);ctx.fill();
var coreG=ctx.createRadialGradient(gx,gy,1,gx,gy,18*sc);
coreG.addColorStop(0,"rgba(250,220,154,"+(0.68*flk).toFixed(3)+")");
coreG.addColorStop(1,"rgba(226,164,84,0)");
ctx.fillStyle=coreG;
ctx.beginPath();ctx.arc(gx,gy,18*sc,0,Math.PI*2);ctx.fill();
}
}else if(spec.halo){
var highDecay=readWildDecayValue()>=100;
var pulse=(highDecay?0.065:0.14)+(highDecay?0.02:0.05)*Math.sin(t*2.2+idx);
var gx2=px,gy2=dy+dh*0.30;
var hg2=ctx.createRadialGradient(gx2,gy2,4,gx2,gy2,(highDecay?34:48)*sc);
hg2.addColorStop(0,highDecay?("rgba(182,138,116,"+pulse.toFixed(3)+")"):("rgba(148,220,202,"+pulse.toFixed(3)+")"));
hg2.addColorStop(1,"rgba(148,220,202,0)");
ctx.fillStyle=hg2;
ctx.beginPath();ctx.arc(gx2,gy2,(highDecay?34:48)*sc,0,Math.PI*2);ctx.fill();
}
ctx.restore();
return;
}
}
// Fallback procedural khi ảnh prop chưa tải xong hoặc lỗi
ctx.save();
ctx.translate(px,py);ctx.scale(sc,sc);
if(pr.kind==="dead_tree"){
ctx.fillStyle="rgba(8,10,12,0.34)";ctx.beginPath();ctx.ellipse(0,8,18,6,0,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=pal.w0||"#11161b";ctx.lineWidth=5;ctx.lineCap="round";
ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(-2,-18);ctx.moveTo(-1,-8);ctx.lineTo(-14,-20);ctx.moveTo(-1,-11);ctx.lineTo(13,-22);ctx.stroke();
ctx.fillStyle=pal.tr||"#1b2520";ctx.globalAlpha=0.55;ctx.beginPath();ctx.arc(-8,-20,9,0,Math.PI*2);ctx.arc(8,-21,8,0,Math.PI*2);ctx.fill();
}else if(pr.kind==="cracked_stele"){
ctx.fillStyle="rgba(8,10,12,0.34)";ctx.beginPath();ctx.ellipse(0,6,14,5,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle=pal.w1||"#3c4650";ctx.fillRect(-7,-20,14,26);
ctx.strokeStyle=pal.w0||"#11161b";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-2,-18);ctx.lineTo(3,-8);ctx.lineTo(-1,2);ctx.stroke();
}else if(pr.kind==="ruined_lantern"){
ctx.fillStyle=pal.w1||"#3c4650";ctx.fillRect(-3,-14,6,18);ctx.fillRect(-6,-17,12,4);
ctx.fillStyle=pal.fo||"#90a2b0";ctx.globalAlpha=0.32+0.12*Math.sin(t*2.4+idx);ctx.beginPath();ctx.arc(0,-10,5,0,Math.PI*2);ctx.fill();
}else if(pr.kind==="bone_pile"||pr.kind==="ash_mound"){
ctx.fillStyle=pal.w0||"#141618";ctx.beginPath();ctx.ellipse(0,3,16,7,0,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=pal.fo||"#9aa5ae";ctx.globalAlpha=0.45;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-8,2);ctx.lineTo(7,-2);ctx.moveTo(-5,-2);ctx.lineTo(8,3);ctx.stroke();
}else if(pr.kind==="blood_reed"){
ctx.strokeStyle=pal.w1||"#5d323b";ctx.lineWidth=2;
ctx.beginPath();ctx.moveTo(-5,6);ctx.lineTo(-7,-12);ctx.moveTo(0,6);ctx.lineTo(1,-15);ctx.moveTo(5,6);ctx.lineTo(7,-10);ctx.stroke();
}else{
ctx.fillStyle=pal.w1||"#3c4650";ctx.beginPath();ctx.ellipse(0,2,13,8,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle=pal.tr||"#1b2520";ctx.globalAlpha=0.5;ctx.beginPath();ctx.ellipse(-3,0,7,4,0,0,Math.PI*2);ctx.fill();
}
ctx.restore();
}
function drawOuterEdgeMarkers(ctx,z,tr,t,st){
global.HV_EDGE_LABELS={};if(!z||!z.outerCoord||!z.exitEdges)return;
var curFloor=typeof global.getCurrentRealm==="function"?Math.max(1,Number(global.getCurrentRealm(st)&&global.getCurrentRealm(st).floor)||1):1;
var rd=global.OUTER_RING_DATA;
var dirs=[
{key:"N",dcx:0,dcy:-1,x:tr.ww*0.5,y:18,w:tr.ww,h:34,ox:0,oy:0},
{key:"S",dcx:0,dcy:1,x:tr.ww*0.5,y:tr.wh-18,w:tr.ww,h:34,ox:0,oy:tr.wh-34},
{key:"W",dcx:-1,dcy:0,x:22,y:tr.wh*0.5,w:34,h:tr.wh,ox:0,oy:0},
{key:"E",dcx:1,dcy:0,x:tr.ww-22,y:tr.wh*0.5,w:34,h:tr.wh,ox:tr.ww-34,oy:0}
];
ctx.save();
for(var i=0;i<dirs.length;i++){
var d=dirs[i],open=Boolean(z.exitEdges[d.key]);
if(!open){
// Biên rìa R=6: sương Hư Vô chặn mềm
ctx.fillStyle="rgba(10,12,16,0.68)";
ctx.fillRect(d.ox,d.oy,d.w,d.h);
ctx.fillStyle="rgba(176,184,192,0.78)";
ctx.font="600 13px 'Be Vietnam Pro',sans-serif";
ctx.textAlign="center";ctx.textBaseline="middle";
ctx.fillText("Sương Hư Vô chặn lối",d.x,d.y);
continue;
}
var adjLm=rd&&typeof rd.getLandmarkAt==="function"?rd.getLandmarkAt(z.outerCoord.cx+d.dcx,z.outerCoord.cy+d.dcy):null;
var isHighFloor=Boolean(adjLm&&adjLm.minFloor>curFloor);
var pulse=0.32+0.20*Math.sin(t*3.2+i);
var edgeR=isHighFloor?22:18;
var edgeRgb=isHighFloor?"185,59,52":"127,209,201";
var edgeGrd=ctx.createRadialGradient(d.x,d.y,2,d.x,d.y,edgeR);
edgeGrd.addColorStop(0,"rgba("+edgeRgb+","+(pulse*(isHighFloor?0.78:0.52)).toFixed(3)+")");
edgeGrd.addColorStop(0.55,"rgba("+edgeRgb+","+(pulse*(isHighFloor?0.30:0.18)).toFixed(3)+")");
edgeGrd.addColorStop(1,"rgba("+edgeRgb+",0)");
ctx.fillStyle=edgeGrd;
ctx.beginPath();ctx.arc(d.x,d.y,edgeR,0,Math.PI*2);ctx.fill();
if(adjLm){
ctx.font="700 12px 'Be Vietnam Pro',sans-serif";
ctx.textAlign="center";ctx.textBaseline="middle";
var tx=d.key==="W"?Math.max(82,d.x+56):(d.key==="E"?Math.min(tr.ww-82,d.x-56):d.x);
var ty=d.key==="N"?34:(d.key==="S"?tr.wh-34:d.y);
if(d.key==="N"){try{var m0=ctx.getTransform(),cr1=ctx.canvas.getBoundingClientRect(),k0=cr1.width/ctx.canvas.width;if(cr1.width>0&&cr1.width<560&&m0.d>0&&k0>0){var minWorldY=(166/k0-m0.f)/m0.d;if(minWorldY>ty)ty=minWorldY;}}catch(e){}}
ctx.fillStyle=isHighFloor?"rgba(185,59,52,0.92)":"rgba(18,22,26,0.82)";
var lbl=(isHighFloor?"⚠ ":"◈ ")+adjLm.name+(isHighFloor?" (T"+adjLm.minFloor+")":"");
var tw=ctx.measureText(lbl).width+14;
ctx.fillRect(tx-tw*0.5,ty-10,tw,20);
try{var m=ctx.getTransform(),cr0=ctx.canvas.getBoundingClientRect(),k=cr0.width/ctx.canvas.width;
(global.HV_EDGE_LABELS=global.HV_EDGE_LABELS||{})[d.key]={x:(m.a*(tx-tw*0.5)+m.e)*k,y:(m.d*(ty-10)+m.f)*k,w:m.a*tw*k,h:m.d*20*k,cw:cr0.width,ch:cr0.height};}catch(e){}
ctx.fillStyle=isHighFloor?"#fff1ee":"#d8e4e0";
ctx.fillText(lbl,tx,ty+1);
}
}
ctx.restore();
}
function drawLayeredEnt(ctx,e,z,t,st){
var spec=ENTITY_SPRITES[e.kind];
if(!spec)return;
var ec=global.PIXEL_MAP_ENGINE.getEntityCenter(e,z);
var footX=ec.x,footY=ec.y;
var phase=entityPhase(e);
var isFloating=Boolean(spec.floatSpeed);
var bobY=isFloating?(Math.sin(t*spec.floatSpeed+phase)*4.5):0;
var shScale=isFloating?(1-bobY*0.025):1;
var done=e.kind==="leyline"&&Boolean(st&&st.leylineScoutDoneForEntry);
// Chỉ tải assetPath khi hasCustomAsset === true, ngược lại ưu tiên spriteUrl/iconUrl thật của town hoặc spec.url (0 request 404)
var imgUrl=(e.hasCustomAsset===true&&e.assetPath)?e.assetPath:(e.spriteUrl||e.iconUrl||spec.url);
var entry=loadLayerImage(imgUrl);
ctx.save();
if(e.kind==="brew_vat"){
var vIdx=Number(e.vatIdx||0);
var vInfo=(global.BREWING_SYSTEM&&typeof global.BREWING_SYSTEM.getVatSlotStatus==="function")
  ?global.BREWING_SYSTEM.getVatSlotStatus(st,vIdx,Date.now())
  :{unlocked:false,status:"locked",vat:null};
var bobV=Math.sin(t*1.3+phase)*1.6;
var rVat=15;
var cyV=footY-18+bobV;
ctx.fillStyle="rgba(8,10,12,0.42)";
ctx.beginPath();ctx.ellipse(footX,footY,rVat*0.9,rVat*0.34,0,0,Math.PI*2);ctx.fill();
var strokeCol="#525b66";
var fillBg="rgba(20,24,28,0.82)";
var badgeTxt="V"+(vIdx+1);
var badgeCol="#94a3b8";
if(!vInfo.unlocked){
strokeCol="#475569";fillBg="rgba(16,19,23,0.72)";badgeTxt="🔒V"+(vIdx+1);badgeCol="#64748b";
}else if(vInfo.status==="ready"){
var qShort=(vInfo.quality&&vInfo.quality.t&&vInfo.quality.t!=="pham")?("·"+(global.BREWING_DATA?global.BREWING_DATA.getRealmTierDef(vInfo.quality.t).shortLabel:"")):"";
strokeCol=(vInfo.quality&&vInfo.quality.d)?"#e58b73":"#5ff5dc";
fillBg="rgba(18,34,34,0.90)";badgeTxt="✦V"+(vIdx+1)+qShort;badgeCol=(vInfo.quality&&vInfo.quality.d)?"#f6b8a6":"#7ff7e2";
drawSoftWashEllipse(ctx,footX,footY,26,10,0,"rgba(95,245,220,0.34)","rgba(95,245,220,0.12)","rgba(95,245,220,0)");
}else if(vInfo.status==="spoiled"){
strokeCol="#d97757";fillBg="rgba(34,20,18,0.90)";badgeTxt="⚠V"+(vIdx+1);badgeCol="#f4a28c";
}else if(vInfo.status==="fermenting"){
strokeCol="#d6ae62";fillBg="rgba(28,25,19,0.88)";badgeTxt="⏳V"+(vIdx+1);badgeCol="#f2d38a";
}else{
strokeCol="#8fa3b0";fillBg="rgba(22,26,30,0.86)";badgeTxt="○V"+(vIdx+1);badgeCol="#d5dde5";
}
ctx.fillStyle=fillBg;
ctx.beginPath();ctx.arc(footX,cyV,rVat,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=strokeCol;ctx.lineWidth=1.6;
ctx.beginPath();ctx.arc(footX,cyV,rVat,0,Math.PI*2);ctx.stroke();
if(entry&&entry.status==="ready"&&entry.img&&entry.img.naturalHeight>0){
ctx.save();
ctx.globalAlpha=vInfo.unlocked?1:0.35;
ctx.beginPath();ctx.arc(footX,cyV,rVat-2.2,0,Math.PI*2);ctx.clip();
var iszV=(rVat-2)*1.9;
ctx.imageSmoothingEnabled=true;
ctx.drawImage(entry.img,footX-iszV*0.5,cyV-iszV*0.5,iszV,iszV);
ctx.restore();
}
ctx.font="600 11px sans-serif";
ctx.textAlign="center";ctx.textBaseline="middle";
var twV=ctx.measureText(badgeTxt).width;
var bxV=footX-twV*0.5-5,byV=cyV-rVat-16,bwV=twV+10,bhV=16;
ctx.fillStyle="rgba(16,20,24,0.86)";ctx.fillRect(bxV,byV,bwV,bhV);
ctx.strokeStyle=strokeCol;ctx.lineWidth=1;ctx.strokeRect(bxV,byV,bwV,bhV);
ctx.fillStyle=badgeCol;ctx.fillText(badgeTxt,footX,byV+bhV*0.5+0.5);
ctx.restore();
return;
}
if(e.kind==="town_portal"||e.kind==="town_npc"||e.kind==="town_sign"){
var bobT=Math.sin(t*(spec.floatSpeed||1.4)+phase)*2.0;
var rCirc=e.kind==="town_portal"?18:16;
var cyT=footY-20+bobT;
ctx.fillStyle="rgba(8,10,12,0.44)";
ctx.beginPath();ctx.ellipse(footX,footY,rCirc*0.95,rCirc*0.36,0,0,Math.PI*2);ctx.fill();
if(e.kind==="town_portal"){
drawSoftWashEllipse(ctx,footX,footY,32,12,0,"rgba(95,245,220,0.34)","rgba(95,245,220,0.12)","rgba(95,245,220,0)");
}
ctx.fillStyle="rgba(23,27,31,0.88)";
ctx.beginPath();ctx.arc(footX,cyT,rCirc,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=e.kind==="town_portal"?"#5ff5dc":(e.kind==="town_npc"?"#d6ae62":"#8fa3b0");
ctx.lineWidth=1.6;
ctx.beginPath();ctx.arc(footX,cyT,rCirc,0,Math.PI*2);ctx.stroke();
if(entry&&entry.status==="ready"&&entry.img&&entry.img.naturalHeight>0){
ctx.save();
ctx.beginPath();ctx.arc(footX,cyT,rCirc-2.2,0,Math.PI*2);ctx.clip();
var isz=(rCirc-2)*1.92;
ctx.imageSmoothingEnabled=true;
ctx.drawImage(entry.img,footX-isz*0.5,cyT-isz*0.5,isz,isz);
ctx.restore();
}
if(e.name){
ctx.font="600 12px sans-serif";
ctx.textAlign="center";
ctx.textBaseline="middle";
var tw=ctx.measureText(e.name).width;
var bx=footX-tw*0.5-6,by=cyT-rCirc-17,bw=tw+12,bh=17;
ctx.fillStyle="rgba(16,20,24,0.84)";
ctx.fillRect(bx,by,bw,bh);
ctx.strokeStyle="rgba(148,163,184,0.38)";
ctx.lineWidth=1;
ctx.strokeRect(bx,by,bw,bh);
ctx.fillStyle=e.kind==="town_portal"?"#aef7ea":"#efe6d5";
ctx.fillText(e.name,footX,by+bh*0.5+0.5);
}
ctx.restore();
return;
}
if(e.kind==="linh_di"){
// Vầng ấn tím âm mềm bằng radialGradient + nét đứt rất mờ (bỏ vòng tròn cứng)
var ringPulse=0.80+0.20*Math.sin(t*4.2+phase);
drawSoftWashEllipse(ctx,footX,footY,52*ringPulse,22*ringPulse,0,"rgba(168,120,212,"+(0.38*ringPulse).toFixed(3)+")","rgba(130,84,178,"+(0.16*ringPulse).toFixed(3)+")","rgba(155,116,189,0)");
ctx.strokeStyle="rgba(212,178,242,"+(0.34*ringPulse).toFixed(3)+")";
ctx.lineWidth=1.15;
ctx.setLineDash([5,7]);
ctx.beginPath();ctx.ellipse(footX,footY,42*ringPulse,16.5*ringPulse,0,t*0.9,t*0.9+Math.PI*2);ctx.stroke();
ctx.setLineDash([]);
}else if(e.kind==="wild_mob"){
var nowMs=Date.now();
var evaded=Number(e._evadedUntil||0)>nowMs;
var alerted=Number(e._alertUntil||0)>nowMs;
if(e.tint){
drawSoftWashEllipse(ctx,footX,footY,spec.shRx*2.1,spec.shRy*2.1,0,hexToRgba(e.tint,evaded?0.10:0.22),hexToRgba(e.tint,evaded?0.04:0.08),hexToRgba(e.tint,0));
}
if(!evaded){
// Dấu hiệu telegraph mảnh alpha thấp quanh yêu vật tuần tra / nấp gần bụi lau, tường gãy
var rm0=isReducedMotion();
var tgPulse=rm0?0.75:(0.55+0.45*Math.sin(t*(alerted?5.4:2.8)+phase));
var tgR=alerted?(30+tgPulse*8):(24+tgPulse*5);
ctx.strokeStyle=alerted?("rgba(214,88,78,"+(0.34*tgPulse).toFixed(3)+")"):(e._nearCover?("rgba(198,118,104,"+(0.24*tgPulse).toFixed(3)+")"):("rgba(176,112,102,"+(0.16*tgPulse).toFixed(3)+")"));
ctx.lineWidth=alerted?1.4:1.1;
ctx.beginPath();
ctx.ellipse(footX,footY,tgR,tgR*0.40,0,0.35,1.25);
ctx.stroke();
ctx.beginPath();
ctx.ellipse(footX,footY,tgR,tgR*0.40,0,Math.PI+0.35,Math.PI+1.25);
ctx.stroke();
// Vệt bóng cào mảnh cạnh chân (rõ hơn nhẹ khi gần bụi lau / tường gãy)
if(e._nearCover||alerted){
var vib=rm0?0:Math.sin(t*11+phase)*1.2;
ctx.strokeStyle="rgba(212,126,114,"+(alerted?0.30:0.18).toFixed(3)+")";
ctx.lineWidth=1.0;
ctx.beginPath();
ctx.moveTo(footX-11+vib,footY+4);ctx.lineTo(footX-5+vib,footY+8);
ctx.moveTo(footX-7+vib,footY+3);ctx.lineTo(footX-1+vib,footY+7);
ctx.stroke();
}
if(rt.lanternRevealTimer>0){
var revA=Math.min(0.42,rt.lanternRevealTimer*0.14);
drawSoftWashEllipse(ctx,footX,footY-18,34,42,0,"rgba(232,182,110,"+revA.toFixed(3)+")","rgba(212,150,74,"+(revA*0.35).toFixed(3)+")","rgba(212,150,74,0)");
}
}
}else if(e.kind==="domain_portal"){
var domId=e.domainId||(typeof e.id==="string"&&e.id.indexOf("domain_portal:")===0?e.id.slice(14):"");
var pStat=(global.DOMAIN_MAP_DATA&&typeof global.DOMAIN_MAP_DATA.getDomainPortalStatus==="function")
  ?global.DOMAIN_MAP_DATA.getDomainPortalStatus(domId,st&&st.clearedChunks)
  :{sealed:Boolean(st&&st.clearedChunks&&(st.clearedChunks["domain_portal:"+domId]===true||Number(st.clearedChunks["domain_portal:"+domId]||0)>Date.now()))};
if(pStat.sealed){
  // Đã phong ấn: hào quang xám-ngọc mềm + nét đứt mờ
  drawSoftWashEllipse(ctx,footX,footY,44,18,0,"rgba(116,154,148,0.26)","rgba(116,154,148,0.10)","rgba(116,154,148,0)");
  ctx.strokeStyle="rgba(140,174,168,0.34)";
  ctx.lineWidth=1.2;
  ctx.setLineDash([6,6]);
  ctx.beginPath();ctx.ellipse(footX,footY,34,14,0,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([]);
}else{
  // Chưa phong ấn: hào quang tím âm mềm + nét đứt rất mờ
  var pPulse=0.82+0.18*Math.sin(t*2.1+phase);
  drawSoftWashEllipse(ctx,footX,footY,50*pPulse,21*pPulse,0,"rgba(155,116,189,"+(0.36*pPulse).toFixed(3)+")","rgba(122,82,162,"+(0.15*pPulse).toFixed(3)+")","rgba(155,116,189,0)");
  ctx.strokeStyle="rgba(196,162,228,"+(0.34*pPulse).toFixed(3)+")";
  ctx.lineWidth=1.2;
  ctx.setLineDash([5,7]);
  ctx.beginPath();ctx.ellipse(footX,footY,40*pPulse,16*pPulse,0,t*0.5,t*0.5+Math.PI*2);ctx.stroke();
  ctx.setLineDash([]);
}
e._portalSealed=pStat.sealed;
}else if(spec.aura&&!done){
var auraA=0.12+0.11*(0.5+0.5*Math.sin(t*3.1+phase));
var auraR=spec.shRx*2.4;
var g=ctx.createRadialGradient(footX,footY,3,footX,footY,auraR);
g.addColorStop(0,"rgba(116,198,190,"+auraA.toFixed(3)+")");
g.addColorStop(1,"rgba(116,198,190,0)");
ctx.fillStyle=g;
ctx.beginPath();ctx.ellipse(footX,footY,auraR,spec.shRy*2.5,0,0,Math.PI*2);ctx.fill();
}
if(e.kind==="herb_node"){
var tierDef=(global.TIER_CONFIG&&typeof global.TIER_CONFIG.getTierDef==="function")?global.TIER_CONFIG.getTierDef(e.rarity||"Phàm"):null;
var rimColor=(tierDef&&tierDef.border)||"#8b959e";
var traitCols=(global.HERB_SPAWN_CONFIG&&global.HERB_SPAWN_CONFIG.traitColors)||{};
var traitDot=traitCols[e.trait]||"#6fb7b0";
var herbBob=isReducedMotion()?0:(Math.sin(t*2.2+phase)*1.75);
var cyNode=footY-22+herbBob;
var nodeR=19;
ctx.fillStyle="rgba(0,0,0,0.45)";
ctx.beginPath();ctx.ellipse(footX,footY,16,5.5,0,0,Math.PI*2);ctx.fill();
ctx.fillStyle="rgba(29,33,38,0.86)";
ctx.strokeStyle=rimColor;
ctx.lineWidth=1.8;
ctx.beginPath();ctx.arc(footX,cyNode,nodeR,0,Math.PI*2);ctx.fill();ctx.stroke();
if(entry&&entry.status==="ready"&&entry.img&&entry.img.naturalHeight>0){
ctx.imageSmoothingEnabled=true;
var hSize=28;
ctx.drawImage(entry.img,footX-hSize*0.5,cyNode-hSize*0.5,hSize,hSize);
}
var dotOff=nodeR*0.7071;
ctx.fillStyle=traitDot;
ctx.strokeStyle="#111518";
ctx.lineWidth=1.2;
ctx.beginPath();ctx.arc(footX+dotOff,cyNode+dotOff,4.2,0,Math.PI*2);ctx.fill();ctx.stroke();
}else{
ctx.fillStyle="rgba(8,10,12,0.44)";
ctx.beginPath();ctx.ellipse(footX,footY,spec.shRx*1.55*shScale,spec.shRy*1.55*shScale,0,0,Math.PI*2);ctx.fill();
if(entry&&entry.status==="ready"&&entry.img&&entry.img.naturalHeight>0){
ctx.imageSmoothingEnabled=true;
var entScale=Number(e.scale)>0?Number(e.scale):1;
var breathe=(e.kind==="wild_mob")?(1+0.035*Math.sin(t*3.0+phase)):1;
var targetH=spec.h*1.65*entScale;
var sc=targetH/entry.img.naturalHeight,dw=entry.img.naturalWidth*sc,dh=targetH*breathe;
if(e.kind==="linh_di"){
// Bóng trễ tím âm + nháy opacity phase-flicker
var lagX=Math.sin(t*4.5+phase)*5.5;
ctx.save();
ctx.globalAlpha=0.34;
ctx.filter="hue-rotate(250deg) saturate(1.4) brightness(0.85)";
ctx.drawImage(entry.img,footX-dw*spec.anchorX+lagX,footY-dh*spec.anchorY+bobY-2,dw,dh);
ctx.restore();
ctx.globalAlpha=0.58+0.36*(0.5+0.5*Math.sin(t*5.4+phase));
ctx.drawImage(entry.img,footX-dw*spec.anchorX,footY-dh*spec.anchorY+bobY,dw,dh);
}else{
if(done)ctx.globalAlpha=0.72;
else if(e.kind==="wild_mob"&&Number(e._evadedUntil||0)>Date.now())ctx.globalAlpha=0.48;
else if(e.kind==="domain_portal"&&e._portalSealed)ctx.globalAlpha=0.86;
ctx.drawImage(entry.img,footX-dw*spec.anchorX,footY-dh*spec.anchorY+bobY,dw,dh);
}
}
}
if(e.kind==="domain_portal"&&e._portalSealed){
  // Dấu ấn nhỏ hình triện/tâm kín vẽ canvas sắc nét (0 ảnh mới)
  var sx=footX,sy=footY-spec.h*1.65-10;
  ctx.save();
  ctx.globalAlpha=0.95;
  ctx.fillStyle="rgba(16,24,26,0.92)";
  ctx.strokeStyle="#8ab3ac";
  ctx.lineWidth=1.8;
  ctx.beginPath();
  ctx.moveTo(sx,sy-9);ctx.lineTo(sx+9,sy);ctx.lineTo(sx,sy+9);ctx.lineTo(sx-9,sy);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.strokeStyle="#bfd8d3";
  ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(sx-4,sy);ctx.lineTo(sx+4,sy);ctx.moveTo(sx,sy-4);ctx.lineTo(sx,sy+4);ctx.stroke();
  ctx.fillStyle="#d7ebe7";
  ctx.beginPath();ctx.arc(sx,sy,1.8,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
if(e.kind==="town_patrol_npc"&&e.name){
  var pyLbl=footY-spec.h*1.65-10;
  ctx.save();
  ctx.font="600 11px sans-serif";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  var ptw=ctx.measureText(e.name).width;
  ctx.fillStyle="rgba(16,20,24,0.82)";
  ctx.fillRect(footX-ptw*0.5-5,pyLbl-8,ptw+10,16);
  ctx.strokeStyle="rgba(214,174,98,0.42)";
  ctx.lineWidth=1;
  ctx.strokeRect(footX-ptw*0.5-5,pyLbl-8,ptw+10,16);
  ctx.fillStyle="#ebd6ab";
  ctx.fillText(e.name,footX,pyLbl+0.5);
  ctx.restore();
}
ctx.restore();
}
function drawLayeredWeatherTint(ctx,tr,st){
if(rt.zone&&(rt.zone.isSpecialDomain||rt.zone.isInterior||global.WEATHER_ENGINE))return;
if(typeof WEATHER_SYSTEM==="undefined"||typeof WEATHER_SYSTEM.getCurrent!=="function")return;
var w=WEATHER_SYSTEM.getCurrent(st);
var wid=String((w&&w.id)||"");
var tint="";
if(wid==="huyet-nguyet")tint="rgba(145,28,36,0.10)";
else if(wid==="suong-xam")tint="rgba(128,150,160,0.08)";
else if(wid==="loi-bao"||wid==="bao-loi")tint="rgba(46,74,102,0.10)";
else if(wid==="am-tram")tint="rgba(22,30,38,0.06)";
if(!tint)return;
ctx.save();
ctx.fillStyle=tint;
ctx.fillRect(0,0,tr.ww,tr.wh);
ctx.restore();
}
function isReducedMotion(){
try{return Boolean(global.matchMedia&&global.matchMedia("(prefers-reduced-motion: reduce)").matches);}catch(_){return false;}
}
function hexToRgba(hex,alpha){
var s=String(hex||"#1b2329").replace("#","");
if(s.length===3)s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
var n=parseInt(s,16);
if(!Number.isFinite(n))return"rgba(27,35,41,"+alpha+")";
var r=(n>>16)&255,g=(n>>8)&255,b=n&255;
return"rgba("+r+","+g+","+b+","+Number(alpha||0).toFixed(3)+")";
}
function getWeatherMistSprite(){
if(rt.weatherMistSprite)return rt.weatherMistSprite;
if(typeof document==="undefined")return null;
var c=document.createElement("canvas");c.width=96;c.height=48;
var g=c.getContext("2d");
if(!g)return null;
g.save();g.scale(2,1);
var rad=g.createRadialGradient(24,24,2,24,24,24);
rad.addColorStop(0,"rgba(176,192,198,0.85)");
rad.addColorStop(0.55,"rgba(156,174,180,0.34)");
rad.addColorStop(1,"rgba(148,166,172,0)");
g.fillStyle=rad;g.fillRect(0,0,48,48);
g.restore();
rt.weatherMistSprite=c;
return c;
}
function ensureWeatherPool(){
if(rt.weatherPool.length>=WEATHER_POOL_WIDE)return;
for(var i=rt.weatherPool.length;i<WEATHER_POOL_WIDE;i++){
rt.weatherPool.push({active:false,kind:"ash",x:0,y:0,vx:0,vy:0,len:0,size:2,alpha:0.3,phase:0,life:0,maxLife:1});
}
}
function resetWeatherPool(){
for(var i=0;i<rt.weatherPool.length;i++)rt.weatherPool[i].active=false;
rt.weatherPoolId=null;
rt.currentWeather=null;
rt.weatherFlashAlpha=0;
rt.weatherBoltPts=null;
}
function resolveOuterWeather(z,st){
if(!z||z.isSpecialDomain||z.isInterior){resetWeatherPool();return null;}
if(!global.WEATHER_ENGINE||typeof global.WEATHER_ENGINE.resolveFromState!=="function")return null;
var coordKey=(z.outerCoord&&Number.isFinite(z.outerCoord.cx)&&Number.isFinite(z.outerCoord.cy))?(z.outerCoord.cx+","+z.outerCoord.cy):(rt.outerCoordKey||"0,0");
var biomeId=z.biomeId||z.id||"unknown";
var w=global.WEATHER_ENGINE.resolveFromState(st,coordKey,biomeId);
rt.currentWeather=w;
return w;
}
function seedWeatherParticle(p,idx,w,cw,ch,randomY){
p.active=true;
p.phase=Math.random()*6.283;
p.x=Math.random()*cw;
p.y=randomY?(Math.random()*ch):(-8-Math.random()*24);
if(w.id==="rain"||w.id==="squall"){
var isRipple=(idx%5===0);
p.kind=isRipple?"ripple":"drop";
if(isRipple){
p.x=Math.random()*cw;
p.y=ch*(0.24+Math.random()*0.72);
p.vx=0;p.vy=0;
p.size=3+Math.random()*3;
p.maxLife=0.45+Math.random()*0.4;
p.life=randomY?(Math.random()*p.maxLife):0;
p.alpha=0.26+Math.random()*0.2;
}else{
var spd=0.85+Math.random()*0.4;
p.vx=w.windX*spd;
p.vy=w.windY*spd;
p.len=w.id==="squall"?(13+Math.random()*11):(9+Math.random()*8);
p.size=w.id==="squall"?1.4:1.1;
p.alpha=0.28+Math.random()*0.32;
}
}else if(w.id==="fog"){
p.kind="mist";
p.vx=(w.windX||14)*(0.6+Math.random()*0.7);
p.vy=(Math.random()-0.5)*3.5;
p.size=34+Math.random()*42;
p.len=p.size*(2.2+Math.random()*1.1);
p.alpha=0.075+Math.random()*0.095;
p.y=ch*(0.15+Math.random()*0.82);
}else if(w.id==="tide_bleed"){
var isBlood=(idx%3!==0);
p.kind=isBlood?"blood":"ash";
var bSpd=0.8+Math.random()*0.45;
p.vx=w.windX*bSpd;
p.vy=isBlood?(w.windY*bSpd):(22+Math.random()*24);
p.len=isBlood?(8+Math.random()*8):0;
p.size=isBlood?1.4:(1.8+Math.random()*2.0);
p.alpha=isBlood?(0.36+Math.random()*0.32):(0.30+Math.random()*0.32);
}else{
p.kind="ash";
p.vx=(w.windX||-22)*(0.65+Math.random()*0.7);
p.vy=(w.windY||8)*(0.55+Math.random()*0.9);
p.size=1.5+Math.random()*1.8;
p.alpha=0.22+Math.random()*0.30;
}
}
function updateAndDrawOuterWeather(ctx,z,st,cw,ch,dt){
if(!z||z.isSpecialDomain||z.isInterior){resetWeatherPool();return;}
var w=resolveOuterWeather(z,st);
if(!w)return;
var rm=isReducedMotion();
var wide=(cw>=760&&ch>=360);
var cap=wide?WEATHER_POOL_WIDE:WEATHER_POOL_NARROW;
var activeCount=rm?Math.min(12,cap):Math.max(16,Math.round(cap*(0.55+0.45*Math.min(1,w.intensity||0.5))));
ensureWeatherPool();
if(rt.weatherPoolId!==w.id){
rt.weatherPoolId=w.id;
rt.weatherFlashAlpha=0;
rt.weatherBoltPts=null;
for(var si=0;si<WEATHER_POOL_WIDE;si++){
if(si<activeCount)seedWeatherParticle(rt.weatherPool[si],si,w,cw,ch,true);
else rt.weatherPool[si].active=false;
}
}
ctx.save();
// 1) Lớp tint tĩnh dịu theo thời tiết
if(w.tintAlpha>0){
ctx.fillStyle=hexToRgba(w.tintHex,w.tintAlpha);
ctx.fillRect(0,0,cw,ch);
}
if(w.id==="fog"){
var fg=ctx.createLinearGradient(0,ch*0.35,0,ch);
fg.addColorStop(0,"rgba(148,164,170,0)");
fg.addColorStop(0.55,"rgba(148,164,170,0.09)");
fg.addColorStop(1,"rgba(116,132,138,0.18)");
ctx.fillStyle=fg;
ctx.fillRect(0,0,cw,ch);
}
// 2) Cập nhật & vẽ particle pool cố định (0 blur, 0 allocation)
var spdMult=rm?0.12:1;
var stepDt=dt>0?Math.min(0.05,dt):0;
var lt0=rt.lastTransform;
var shelterActive=Boolean(rt.shelterState&&rt.shelterState.sheltered&&rt.pos&&lt0);
var shelterCx=0,shelterCy=0;
if(shelterActive){
shelterCx=(lt0.offsetX||0)+((rt.pos.x+16)-lt0.camX)*lt0.scale;
shelterCy=(lt0.offsetY||0)+((rt.pos.y+16)-lt0.camY)*lt0.scale;
}
var litLanternCx=-9999,litLanternCy=-9999,hasLitLantern=false;
if(z.isWildChunk&&!z.isSpecialDomain&&lt0&&isChunkLanternLit(z,st)){
var anchors=Array.isArray(z.poiAnchors)&&z.poiAnchors.length?z.poiAnchors:(Array.isArray(z.props)?z.props:[]);
for(var li=0;li<anchors.length;li++){
if(anchors[li]&&anchors[li].slug==="den-dau"){
litLanternCx=(lt0.offsetX||0)+(anchors[li].nx*lt0.ww-lt0.camX)*lt0.scale;
litLanternCy=(lt0.offsetY||0)+(anchors[li].ny*lt0.wh-lt0.camY)*lt0.scale;
hasLitLantern=true;
break;
}
}
}
for(var i=0;i<activeCount;i++){
var p=rt.weatherPool[i];
if(!p.active)seedWeatherParticle(p,i,w,cw,ch,true);
if(p.kind==="ripple"){
p.life+=stepDt*spdMult;
if(p.life>=p.maxLife){seedWeatherParticle(p,i,w,cw,ch,false);p.y=ch*(0.24+Math.random()*0.72);p.life=0;}
var prog=p.life/Math.max(0.01,p.maxLife);
var ra=p.alpha*(1-prog);
if(ra>0.02){
var rx=p.size*(0.5+prog*2.1),ry=rx*0.42;
ctx.strokeStyle="rgba(182,206,216,"+ra.toFixed(3)+")";
ctx.lineWidth=1;
ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.stroke();
}
}else if(p.kind==="drop"||p.kind==="blood"){
p.x+=p.vx*stepDt*spdMult;
p.y+=p.vy*stepDt*spdMult;
if(p.y>ch+20||p.x<-40||p.x>cw+40){
p.x=Math.random()*(cw+60)-30;
p.y=-10-Math.random()*24;
}
// Trú mưa dưới mái hiên miếu đổ: chỉ che hạt mưa ngay trên đầu nhân vật, không tắt mưa toàn map
if(shelterActive&&Math.abs(p.x-shelterCx)<=48&&p.y>=shelterCy-76&&p.y<=shelterCy+26)continue;
var mag=Math.hypot(p.vx,p.vy)||1;
var dx=(p.vx/mag)*p.len,dy=(p.vy/mag)*p.len;
ctx.strokeStyle=(p.kind==="blood")?("rgba(186,38,52,"+p.alpha.toFixed(3)+")"):("rgba(184,208,218,"+p.alpha.toFixed(3)+")");
ctx.lineWidth=p.size;
ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-dx,p.y-dy);ctx.stroke();
}else if(p.kind==="mist"){
p.x+=p.vx*stepDt*spdMult;
p.y+=p.vy*stepDt*spdMult;
if(p.x-p.len>cw+20)p.x=-p.len-10;
else if(p.x+p.len<-20)p.x=cw+p.len+10;
var ms=getWeatherMistSprite();
if(ms){
var mistA=p.alpha*1.15;
if(hasLitLantern){
var dLit=Math.hypot(p.x-litLanternCx,p.y-litLanternCy);
if(dLit<190)mistA*=Math.max(0.16,dLit/190);
}
ctx.globalAlpha=mistA;
ctx.drawImage(ms,p.x-p.len,p.y-p.size*0.48,p.len*2,p.size*0.96);
ctx.globalAlpha=1;
}
}else{
p.x+=p.vx*stepDt*spdMult+Math.sin(rt.elapsed*1.6+p.phase)*6*stepDt*spdMult;
p.y+=p.vy*stepDt*spdMult;
if(p.x<-12)p.x=cw+10;else if(p.x>cw+12)p.x=-10;
if(p.y>ch+12)p.y=-8;else if(p.y<-12)p.y=ch+8;
ctx.fillStyle=w.isTideBleed?("rgba(194,54,66,"+p.alpha.toFixed(3)+")"):("rgba(178,186,190,"+p.alpha.toFixed(3)+")");
ctx.fillRect(Math.floor(p.x),Math.floor(p.y),Math.ceil(p.size),Math.max(1,Math.floor(p.size*0.8)));
}
}
if(hasLitLantern){
var lgW=ctx.createRadialGradient(litLanternCx,litLanternCy-16,6,litLanternCx,litLanternCy-16,185);
lgW.addColorStop(0,"rgba(234,178,100,0.16)");
lgW.addColorStop(0.5,"rgba(198,136,64,0.06)");
lgW.addColorStop(1,"rgba(160,96,42,0)");
ctx.fillStyle=lgW;
ctx.beginPath();ctx.arc(litLanternCx,litLanternCy-16,185,0,Math.PI*2);ctx.fill();
}
// 3) Chớp lạnh (tắt hoàn toàn khi prefers-reduced-motion)
if(w.hasLightning&&!rm){
rt.weatherLightningTimer-=stepDt;
if(rt.weatherLightningTimer<=0){
rt.weatherFlashAlpha=w.isTideBleed?0.22:0.26;
rt.weatherLightningTimer=4.2+Math.random()*5.8;
var bx=cw*(0.16+Math.random()*0.68);
rt.weatherBoltPts=[[bx,0],[bx+(Math.random()-0.5)*28,ch*0.16],[bx+(Math.random()-0.5)*34,ch*0.33],[bx+(Math.random()-0.5)*26,ch*0.48]];
}
if(rt.weatherFlashAlpha>0.01){
rt.weatherFlashAlpha=Math.max(0,rt.weatherFlashAlpha-stepDt*1.45);
ctx.fillStyle=w.isTideBleed?("rgba(196,42,56,"+(rt.weatherFlashAlpha*0.55).toFixed(3)+")"):("rgba(216,232,242,"+(rt.weatherFlashAlpha*0.5).toFixed(3)+")");
ctx.fillRect(0,0,cw,ch);
if(rt.weatherBoltPts&&rt.weatherFlashAlpha>0.09){
ctx.strokeStyle=w.isTideBleed?("rgba(255,152,158,"+Math.min(0.85,rt.weatherFlashAlpha*3).toFixed(3)+")"):("rgba(232,244,252,"+Math.min(0.88,rt.weatherFlashAlpha*3.1).toFixed(3)+")");
ctx.lineWidth=1.5;
ctx.beginPath();
for(var bi=0;bi<rt.weatherBoltPts.length;bi++){
if(bi===0)ctx.moveTo(rt.weatherBoltPts[bi][0],rt.weatherBoltPts[bi][1]);
else ctx.lineTo(rt.weatherBoltPts[bi][0],rt.weatherBoltPts[bi][1]);
}
ctx.stroke();
}
}
}else{
rt.weatherFlashAlpha=0;
rt.weatherBoltPts=null;
}
ctx.restore();
}
var WEATHER_SHORT_LABELS={overcast:"☁ Quang U",rain:"🌧 Mưa Lạnh",fog:"🌫 Sương Đục",squall:"⚡ Gió Chớp",tide_bleed:"◆ Hắc Triều"};
function closeWeatherTip(){
rt.weatherTipOpen=false;
if(rt.weatherTip)rt.weatherTip.hidden=true;
if(rt.weatherChip)rt.weatherChip.setAttribute("aria-expanded","false");
}
function toggleWeatherTip(){
if(!rt.weatherChip||!rt.weatherTip||rt.weatherChip.hidden)return;
rt.weatherTipOpen=!rt.weatherTipOpen;
rt.weatherTip.hidden=!rt.weatherTipOpen;
rt.weatherChip.setAttribute("aria-expanded",rt.weatherTipOpen?"true":"false");
}
function updateWeatherChip(z,st,ovOpen,drawerOpen){
if(!rt.weatherChip||!rt.weatherTip)return;
if(!z||z.isSpecialDomain||z.isInterior||ovOpen||drawerOpen){
rt.weatherChip.hidden=true;
closeWeatherTip();
return;
}
var w=rt.currentWeather||resolveOuterWeather(z,st);
if(!w){
rt.weatherChip.hidden=true;
closeWeatherTip();
return;
}
var shortTxt=WEATHER_SHORT_LABELS[w.id]||w.label||"Quang U";
if(rt.weatherChip.textContent!==shortTxt)rt.weatherChip.textContent=shortTxt;
rt.weatherChip.dataset.weatherId=w.id;
rt.weatherChip.classList.toggle("is-tide-bleed",Boolean(w.isTideBleed));
rt.weatherChip.hidden=false;
var tipTitle=rt.weatherTip.querySelector(".hv-weather-tip-title");
var tipDesc=rt.weatherTip.querySelector(".hv-weather-tip-desc");
if(tipTitle&&tipTitle.textContent!==w.label)tipTitle.textContent=w.label;
if(tipDesc&&tipDesc.textContent!==w.desc)tipDesc.textContent=w.desc;
rt.weatherTip.hidden=!rt.weatherTipOpen;
}
function drawLayeredVignette(ctx,vw,vh){
ctx.save();
var cx=vw*0.5,cy=vh*0.5,rad=Math.hypot(vw,vh)*0.56;
var vig=ctx.createRadialGradient(cx,cy,rad*0.48,cx,cy,rad);
vig.addColorStop(0,"rgba(12,17,22,0)");
vig.addColorStop(0.76,"rgba(14,20,26,0.14)");
vig.addColorStop(1,"rgba(10,14,19,0.48)");
ctx.fillStyle=vig;ctx.fillRect(0,0,vw,vh);
if(rt.fadeAlpha>0.01){
ctx.fillStyle="rgba(10,12,15,"+Math.min(1,rt.fadeAlpha).toFixed(3)+")";
ctx.fillRect(0,0,vw,vh);
}
ctx.restore();
}
function drawCollisionGridOverlay(ctx,z,tr){
var ov=rt.collisionOverlay;
var mcd=global.MAP_COLLISION_DATA;
if(!mcd||!z)return;
var grid=(ov&&ov.grid)||mcd.getActiveGrid(z.id);
if(!grid)return;
var cols=mcd.GRID_COLS||80,rows=mcd.GRID_ROWS||45,ts=mcd.TILE_SIZE||20;
var alpha=ov&&Number.isFinite(Number(ov.alpha))?Math.max(0.08,Math.min(0.85,Number(ov.alpha))):0.42;
var colors={
1:"rgba(239,68,68,"+alpha.toFixed(2)+")",
2:"rgba(56,189,248,"+alpha.toFixed(2)+")",
3:"rgba(217,119,6,"+alpha.toFixed(2)+")",
4:"rgba(168,85,247,"+alpha.toFixed(2)+")"
};
ctx.save();
for(var r=0;r<rows;r++){
var rowOff=r*cols;
var y=r*ts;
for(var c=0;c<cols;c++){
var code=grid[rowOff+c];
if(code>=1&&code<=4){
ctx.fillStyle=colors[code];
ctx.fillRect(c*ts,y,ts,ts);
}
}
}
ctx.strokeStyle="rgba(255,255,255,"+Math.min(0.28,alpha*0.45).toFixed(2)+")";
ctx.lineWidth=tr&&tr.scale>0?(1/tr.scale):1;
ctx.beginPath();
for(var gx=0;gx<=cols;gx++){var px=gx*ts;ctx.moveTo(px,0);ctx.lineTo(px,rows*ts);}
for(var gy=0;gy<=rows;gy++){var py=gy*ts;ctx.moveTo(0,py);ctx.lineTo(cols*ts,py);}
ctx.stroke();
var meta=typeof mcd.getMapMeta==="function"?mcd.getMapMeta(z.id):null;
var sp=(ov&&ov.spawn)||(meta&&meta.spawn)||z.spawn;
if(sp&&Number.isFinite(Number(sp.nx))&&Number.isFinite(Number(sp.ny))){
var sx=Number(sp.nx)*tr.ww,sy=Number(sp.ny)*tr.wh;
ctx.fillStyle="rgba(34,197,94,0.88)";
ctx.strokeStyle="#052e16";
ctx.lineWidth=2.5;
ctx.beginPath();ctx.arc(sx,sy,10,0,Math.PI*2);ctx.fill();ctx.stroke();
ctx.fillStyle="#ffffff";
ctx.font="bold 11px sans-serif";
ctx.textAlign="center";ctx.textBaseline="middle";
ctx.fillText("S",sx,sy+0.5);
}
if(ov&&ov.rectPreview){
var rp=ov.rectPreview;
var x0=Math.min(rp.c0,rp.c1)*ts,y0=Math.min(rp.r0,rp.r1)*ts;
var rw=(Math.abs(rp.c1-rp.c0)+1)*ts,rh=(Math.abs(rp.r1-rp.r0)+1)*ts;
ctx.fillStyle="rgba(250,204,21,0.22)";
ctx.strokeStyle="#facc15";
ctx.lineWidth=2;
ctx.fillRect(x0,y0,rw,rh);
ctx.strokeRect(x0,y0,rw,rh);
}
ctx.restore();
}
function drawLayeredDebug(ctx,z,tr){
ctx.save();
if(rt.collisionOverlay&&rt.collisionOverlay.visible){
drawCollisionGridOverlay(ctx,z,tr);
ctx.restore();
return;
}
var cols=z.colliders||[];
for(var i=0;i<cols.length;i++){
var c=cols[i];if(!c.pts||c.pts.length<3)continue;
ctx.fillStyle=c.kind==="water"?"rgba(56,189,248,0.28)":"rgba(239,68,68,0.28)";
ctx.strokeStyle=c.kind==="water"?"#38bdf8":"#ef4444";ctx.lineWidth=2.5;
ctx.beginPath();
for(var j=0;j<c.pts.length;j++){var x=c.pts[j][0]*tr.ww,y=c.pts[j][1]*tr.wh;if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
ctx.closePath();ctx.fill();ctx.stroke();
}
if(z.walkableBridge){
ctx.fillStyle="rgba(34,197,94,0.30)";ctx.strokeStyle="#22c55e";ctx.lineWidth=3;
ctx.beginPath();
for(var b=0;b<z.walkableBridge.length;b++){var bx=z.walkableBridge[b][0]*tr.ww,by=z.walkableBridge[b][1]*tr.wh;if(b===0)ctx.moveTo(bx,by);else ctx.lineTo(bx,by);}
ctx.closePath();ctx.fill();ctx.stroke();
}
if(z.spawn){
var sx=z.spawn.nx*tr.ww,sy=z.spawn.ny*tr.wh;
ctx.fillStyle="#facc15";ctx.beginPath();ctx.arc(sx,sy,12,0,Math.PI*2);ctx.fill();
ctx.strokeStyle="#000";ctx.lineWidth=2;ctx.stroke();
}
(z.entities||[]).forEach(function(e){
var ec=global.PIXEL_MAP_ENGINE.getEntityCenter(e,z);
var er=global.PIXEL_MAP_ENGINE.getEntityRadiusPx(e,z,60);
ctx.strokeStyle="#2dd4bf";ctx.fillStyle="rgba(45,212,191,0.18)";ctx.lineWidth=3;
ctx.beginPath();ctx.arc(ec.x,ec.y,er,0,Math.PI*2);ctx.fill();ctx.stroke();
});
ctx.restore();
}
function updateDomainParticles(domId,ww,wh,dt){
if(!Array.isArray(rt.domainParticles))rt.domainParticles=[];
var targetCount=domId==="bach-cot-thu"?26:(domId==="truong-hoc-so-3"?20:22);
if(rt.domainParticles.length!==targetCount||rt._domainParticleId!==domId){
rt.domainParticles=[];
rt._domainParticleId=domId;
for(var i=0;i<targetCount;i++){
var s=((i+1)*2654435761>>>0)/4294967296;
var s2=((i+17)*1597334677>>>0)/4294967296;
if(domId==="bach-cot-thu"&&i<6){
rt.domainParticles.push({kind:"blood_drop",x:ww*(0.502+(s-0.5)*0.014),y:wh*(0.37+s2*0.21),vy:wh*(0.15+s*0.07),r:2.1+s*1.2,alpha:0.86});
}else{
rt.domainParticles.push({kind:"mote",x:ww*s,y:wh*s2,vx:(s-0.5)*16,vy:-(6+s2*12),r:1.3+s*1.6,alpha:0.18+s2*0.26});
}
}
}
if(dt>0){
for(var j=0;j<rt.domainParticles.length;j++){
var pt=rt.domainParticles[j];
if(pt.kind==="blood_drop"){
pt.y+=pt.vy*dt;
if(pt.y>wh*0.59){pt.y=wh*0.37;}
}else{
pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;
if(pt.y<wh*0.06)pt.y=wh*0.92;
if(pt.x<0)pt.x=ww;else if(pt.x>ww)pt.x=0;
}
}
}
}
function drawSpecialDomainBase(ctx,z,tr,t,dt){
var d=z.domainData;
var ww=tr.ww,wh=tr.wh;
if(!d){drawLayeredFallback(ctx,z,tr);return;}
if(d.hasCustomAsset===true&&d.assetBasePath){
var imgEnt=loadLayerImage(d.assetBasePath,z.id);
if(imgEnt&&imgEnt.status==="ready"){
ctx.drawImage(imgEnt.img,0,0,ww,wh);
rt.lastGroundW=imgEnt.img.naturalWidth||ww;
// Riêng Trung Tâm Thương Mại: tăng nhẹ tương phản ranh sáng–tối cho lightZones vs shadowZones (0 backdrop-filter)
if(d.id==="trung-tam-thuong-mai"){
var palWebp=d.fallbackPalette||{};
var flk=0.88+0.12*Math.sin(t*10.5)*Math.sin(t*3.3);
var lzArr=Array.isArray(d.lightZones)?d.lightZones:[];
for(var li=0;li<lzArr.length;li++){
var Lz=lzArr[li];
var lgr=ctx.createRadialGradient(ww*Lz.nx,wh*Lz.ny,14,ww*Lz.nx,wh*Lz.ny,ww*Lz.rx);
lgr.addColorStop(0,"rgba("+(palWebp.lightCool||"152,216,232")+","+(0.16*flk).toFixed(3)+")");
lgr.addColorStop(1,"rgba("+(palWebp.lightCool||"152,216,232")+",0)");
ctx.fillStyle=lgr;ctx.fillRect(0,0,ww,wh);
}
var szArr=Array.isArray(d.shadowZones)?d.shadowZones:[];
for(var si=0;si<szArr.length;si++){
var Sz=szArr[si];
var sgr=ctx.createRadialGradient(ww*Sz.nx,wh*Sz.ny,18,ww*Sz.nx,wh*Sz.ny,ww*Sz.rx);
sgr.addColorStop(0,"rgba("+(palWebp.shadowDeep||"6,8,12")+",0.44)");
sgr.addColorStop(1,"rgba("+(palWebp.shadowDeep||"6,8,12")+",0)");
ctx.fillStyle=sgr;ctx.fillRect(0,0,ww,wh);
}
}
updateDomainParticles(d.id,ww,wh,dt);
drawDomainAmbientParticles(ctx,d.id);
return;
}
}
rt.lastGroundW=ww;
var pal=d.fallbackPalette||{};
ctx.fillStyle=pal.bg||"#090b0e";
ctx.fillRect(0,0,ww,wh);
if(d.id==="bach-cot-thu"){
// Nền đá nứt tối
var tile=64;
for(var gy=Math.floor(wh*0.22);gy<wh;gy+=tile){
for(var gx=0;gx<ww;gx+=tile){
var alt=((Math.floor(gx/tile)+Math.floor(gy/tile))%2===0);
ctx.fillStyle=alt?(pal.floor0||"#1c1f22"):(pal.floor1||"#25292d");
ctx.fillRect(gx+2,gy+2,tile-4,tile-4);
}
}
// Khe nứt lối ra Nam-giữa
ctx.fillStyle="#2e3338";
ctx.fillRect(ww*0.43,wh*0.88,ww*0.14,wh*0.12);
ctx.strokeStyle="#0d0f12";ctx.lineWidth=4;
ctx.beginPath();ctx.moveTo(ww*0.50,wh*0.88);ctx.lineTo(ww*0.485,wh*0.94);ctx.lineTo(ww*0.51,wh);ctx.stroke();
// Rễ bạch cốt tỏa ra hai bên
ctx.strokeStyle=pal.bone1||"#9d9484";ctx.lineCap="round";
var roots=[
[[0.46,0.52],[0.36,0.59],[0.26,0.61]],[[0.48,0.54],[0.39,0.65],[0.31,0.72]],
[[0.54,0.52],[0.64,0.59],[0.74,0.61]],[[0.52,0.54],[0.61,0.65],[0.69,0.72]],
[[0.49,0.56],[0.44,0.68],[0.41,0.75]],[[0.51,0.56],[0.56,0.68],[0.59,0.75]]
];
for(var r=0;r<roots.length;r++){
ctx.lineWidth=14-r;
ctx.beginPath();
ctx.moveTo(ww*roots[r][0][0],wh*roots[r][0][1]);
ctx.quadraticCurveTo(ww*roots[r][1][0],wh*roots[r][1][1],ww*roots[r][2][0],wh*roots[r][2][1]);
ctx.stroke();
}
// Thân & cành cây bạch cốt
ctx.fillStyle=pal.bone0||"#cfc7b8";
ctx.beginPath();
ctx.moveTo(ww*0.43,wh*0.55);ctx.lineTo(ww*0.45,wh*0.18);ctx.lineTo(ww*0.30,wh*0.04);
ctx.lineTo(ww*0.36,wh*0.04);ctx.lineTo(ww*0.49,wh*0.15);ctx.lineTo(ww*0.51,wh*0.15);
ctx.lineTo(ww*0.64,wh*0.04);ctx.lineTo(ww*0.70,wh*0.04);ctx.lineTo(ww*0.55,wh*0.18);
ctx.lineTo(ww*0.57,wh*0.55);ctx.closePath();ctx.fill();
// Cành ngang treo da người / xác khô 2 bên
ctx.strokeStyle=pal.bone1||"#9d9484";ctx.lineWidth=10;
ctx.beginPath();ctx.moveTo(ww*0.44,wh*0.19);ctx.lineTo(ww*0.21,wh*0.14);ctx.moveTo(ww*0.56,wh*0.19);ctx.lineTo(ww*0.79,wh*0.14);ctx.stroke();
ctx.fillStyle="#6c5e52";
ctx.fillRect(ww*0.25,wh*0.15,24,78);ctx.fillRect(ww*0.31,wh*0.17,22,108);
ctx.fillRect(ww*0.66,wh*0.17,22,108);ctx.fillRect(ww*0.72,wh*0.15,24,78);
// Bóng đen cao ~4m treo ngược đầu chúc đất + đinh quan tài sắt rỉ sét (KHÔNG tự vẽ chớp mắt đỏ để tránh đè lên màn xuất hiện Quỷ Nhãn)
ctx.fillStyle="#050507";
ctx.beginPath();
ctx.roundRect(ww*0.472,wh*0.13,ww*0.056,wh*0.31,14);
ctx.fill();
ctx.beginPath();ctx.arc(ww*0.50,wh*0.475,20,0,Math.PI*2);ctx.fill();
// Đinh quan tài sắt rỉ sét xuyên ngực
ctx.strokeStyle=pal.rust||"#703a28";ctx.lineWidth=7;
ctx.beginPath();ctx.moveTo(ww*0.498,wh*0.39);ctx.lineTo(ww*0.522,wh*0.355);ctx.stroke();
ctx.fillStyle="#8a4b38";ctx.beginPath();ctx.arc(ww*0.524,wh*0.353,6,0,Math.PI*2);ctx.fill();
// Vũng máu đen dưới chân gốc cây
ctx.fillStyle=pal.blood||"#4a0c12";
ctx.beginPath();ctx.ellipse(ww*0.50,wh*0.62,64,20,0,0,Math.PI*2);ctx.fill();
}else if(d.id==="truong-hoc-so-3"){
// Tường Bắc úa vàng + 6 cánh cửa lớp (cửa thứ 4 màu đỏ khép hờ)
ctx.fillStyle=pal.wall0||"#5d5744";ctx.fillRect(0,0,ww,wh*0.34);
ctx.fillStyle=pal.wall1||"#3e3c31";ctx.fillRect(0,wh*0.24,ww,wh*0.10);
var doors=[0.09,0.24,0.40,0.56,0.72,0.88];
for(var di=0;di<doors.length;di++){
var dx=ww*doors[di]-38,dy=wh*0.09,dw=76,dh=wh*0.25;
if(di===3){
ctx.fillStyle="#08070a";ctx.fillRect(dx,dy,dw,dh);
ctx.strokeStyle=pal.redDoorFrame||"#3b1114";ctx.lineWidth=6;ctx.strokeRect(dx,dy,dw,dh);
ctx.fillStyle=pal.redDoor||"#5f1d21";
ctx.beginPath();ctx.moveTo(dx,dy+4);ctx.lineTo(dx-24,dy+22);ctx.lineTo(dx-24,dy+dh+16);ctx.lineTo(dx,dy+dh);ctx.closePath();ctx.fill();
}else{
ctx.fillStyle=pal.doorWood||"#4f4637";ctx.fillRect(dx,dy,dw,dh);
ctx.strokeStyle="#28241d";ctx.lineWidth=4;ctx.strokeRect(dx,dy,dw,dh);
ctx.fillStyle="#2f3a3d";ctx.fillRect(dx+14,dy+46,dw-28,46);
}
}
// Sàn gạch hành lang cũ
var ts=56;
for(var sy=Math.floor(wh*0.34);sy<wh;sy+=ts){
for(var sx=0;sx<ww;sx+=ts){
ctx.fillStyle=((Math.floor(sx/ts)+Math.floor(sy/ts))%2===0)?(pal.floor0||"#474740"):(pal.floor1||"#595547");
ctx.fillRect(sx+1,sy+1,ts-2,ts-2);
}
}
// Vạch phấn trắng "ĐỪNG MỞ" trước cửa đỏ
ctx.save();
ctx.fillStyle=pal.chalk||"#e5e3d8";ctx.globalAlpha=0.72;
ctx.font="bold 15px monospace";ctx.textAlign="center";
ctx.fillText("ĐỪNG MỞ",ww*0.48,wh*0.42);
ctx.restore();
// Dãy bàn ghế đổ rìa Tây / Nam / Đông
ctx.fillStyle=pal.deskWood||"#5c4028";ctx.strokeStyle="#261a10";ctx.lineWidth=3;
var desks=[[0.03,0.38,0.08,0.08],[0.03,0.52,0.08,0.09],[0.04,0.68,0.09,0.09],[0.06,0.86,0.10,0.09],[0.20,0.87,0.11,0.09],[0.38,0.87,0.11,0.09],[0.52,0.86,0.09,0.10],[0.88,0.39,0.09,0.09],[0.87,0.54,0.10,0.09]];
for(var dk=0;dk<desks.length;dk++){
ctx.fillRect(ww*desks[dk][0],wh*desks[dk][1],ww*desks[dk][2],wh*desks[dk][3]);
ctx.strokeRect(ww*desks[dk][0],wh*desks[dk][1],ww*desks[dk][2],wh*desks[dk][3]);
}
// Cầu thang tối góc Đông Nam + lan can bê tông
ctx.fillStyle="#353835";ctx.fillRect(ww*0.75,wh*0.67,ww*0.25,wh*0.10);
ctx.fillStyle="#121417";ctx.fillRect(ww*0.77,wh*0.77,ww*0.23,wh*0.23);
for(var stp=0;stp<6;stp++){
ctx.fillStyle="#2b3033";ctx.fillRect(ww*(0.77+stp*0.02),wh*0.77,16,wh*0.23);
}
}else if(d.id==="trung-tam-thuong-mai"){
// Sàn gạch lạnh sảnh thương mại
var ms=60;
for(var my=Math.floor(wh*0.22);my<wh*0.84;my+=ms){
for(var mx=Math.floor(ww*0.04);mx<ww*0.96;mx+=ms){
ctx.fillStyle=((Math.floor(mx/ms)+Math.floor(my/ms))%2===0)?(pal.floor0||"#353b40"):(pal.floor1||"#454e55");
ctx.fillRect(mx+1,my+1,ms-2,ms-2);
}
}
// Tường Bắc cửa cuốn rỉ + bùa giấy vàng
ctx.fillStyle=pal.wall0||"#2b3036";ctx.fillRect(0,0,ww,wh*0.24);
for(var sh=0;sh<3;sh++){
var sx0=ww*(0.33+sh*0.19);
ctx.fillStyle=pal.shutter||"#35393e";ctx.fillRect(sx0,wh*0.06,ww*0.16,wh*0.17);
ctx.fillStyle=pal.talisman||"#c29c4b";
ctx.fillRect(sx0+28,wh*0.11,14,26);ctx.fillRect(sx0+ww*0.11,wh*0.14,14,24);
}
// Thang cuốn hỏng Tây Bắc
ctx.fillStyle="#3f464d";ctx.strokeStyle="#181c20";ctx.lineWidth=4;
ctx.beginPath();ctx.moveTo(ww*0.11,wh*0.05);ctx.lineTo(ww*0.23,wh*0.05);ctx.lineTo(ww*0.33,wh*0.38);ctx.lineTo(ww*0.21,wh*0.41);ctx.closePath();ctx.fill();ctx.stroke();
// Quầy kính vỡ Đông Bắc
ctx.fillStyle="rgba(110,139,153,0.45)";ctx.strokeStyle="#8ab1c2";ctx.lineWidth=3;
ctx.fillRect(ww*0.70,wh*0.24,ww*0.15,wh*0.14);ctx.strokeRect(ww*0.70,wh*0.24,ww*0.15,wh*0.14);
// Hai bên vách + ma-nơ-canh cụt cổ
ctx.fillStyle=pal.wall1||"#1a1e23";
ctx.fillRect(0,wh*0.24,ww*0.12,wh*0.60);ctx.fillRect(ww*0.88,wh*0.24,ww*0.12,wh*0.60);
ctx.fillStyle=pal.mannequin||"#b7b3a8";
var mq=[[0.11,0.42],[0.12,0.50],[0.11,0.58],[0.88,0.45],[0.89,0.54]];
for(var q=0;q<mq.length;q++){ctx.fillRect(ww*mq[q][0]-6,wh*mq[q][1]-22,12,44);}
// Ranh Sáng–Tối: 2 dải đèn tuýp lạnh Tây & Đông (nhấp nháy nhẹ theo dt) + vũng tối sâu giữa sảnh
var flicker=0.84+0.16*Math.sin(t*11.0)*Math.sin(t*3.7);
var lZones=Array.isArray(d.lightZones)?d.lightZones:[];
for(var lz=0;lz<lZones.length;lz++){
var L=lZones[lz];
var lg=ctx.createRadialGradient(ww*L.nx,wh*L.ny,16,ww*L.nx,wh*L.ny,ww*L.rx);
lg.addColorStop(0,"rgba("+(pal.lightCool||"152,216,232")+","+(0.28*flicker).toFixed(3)+")");
lg.addColorStop(1,"rgba("+(pal.lightCool||"152,216,232")+",0)");
ctx.fillStyle=lg;ctx.fillRect(0,0,ww,wh);
}
var sZones=Array.isArray(d.shadowZones)?d.shadowZones:[];
for(var sz=0;sz<sZones.length;sz++){
var S=sZones[sz];
var sg=ctx.createRadialGradient(ww*S.nx,wh*S.ny,20,ww*S.nx,wh*S.ny,ww*S.rx);
sg.addColorStop(0,"rgba("+(pal.shadowDeep||"6,8,12")+",0.68)");
sg.addColorStop(1,"rgba("+(pal.shadowDeep||"6,8,12")+",0)");
ctx.fillStyle=sg;ctx.fillRect(0,0,ww,wh);
}
// Khe cửa cuốn kéo hé Nam-giữa
ctx.fillStyle="#14181d";ctx.fillRect(0,wh*0.82,ww*0.42,wh*0.18);ctx.fillRect(ww*0.58,wh*0.82,ww*0.42,wh*0.18);
ctx.fillStyle=pal.shutter||"#35393e";ctx.fillRect(ww*0.42,wh*0.82,ww*0.16,wh*0.09);
ctx.fillStyle="rgba(152,216,232,0.22)";ctx.fillRect(ww*0.42,wh*0.91,ww*0.16,wh*0.09);
}
updateDomainParticles(d.id,ww,wh,dt);
drawDomainAmbientParticles(ctx,d.id);
}
function drawDomainAmbientParticles(ctx,domId){
if(!Array.isArray(rt.domainParticles)||!rt.domainParticles.length)return;
ctx.save();
for(var i=0;i<rt.domainParticles.length;i++){
var pt=rt.domainParticles[i];
if(pt.kind==="blood_drop"){
ctx.fillStyle="rgba(68,10,16,"+pt.alpha+")";
ctx.beginPath();ctx.ellipse(pt.x,pt.y,pt.r*0.7,pt.r*1.5,0,0,Math.PI*2);ctx.fill();
}else{
ctx.fillStyle=domId==="truong-hoc-so-3"?"rgba(225,220,198,"+pt.alpha+")":(domId==="trung-tam-thuong-mai"?"rgba(176,220,235,"+pt.alpha+")":"rgba(218,214,206,"+pt.alpha+")");
ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,Math.PI*2);ctx.fill();
}
}
ctx.restore();
}
function clearStepFxBuffer(){
for(var i=0;i<STEP_FX_CAP;i++){stepFxPool[i].active=false;}
stepFxHead=0;
stepFxDistAcc=0;
stepFxRippleCd=0;
stepFxPrevX=null;
stepFxPrevY=null;
soundWaveFx.active=false;
soundWaveFx.life=0;
}
function emitStepFx(kind,wx,wy,facing,isRainy){
var rm=isReducedMotion();
var slot=stepFxPool[stepFxHead];
stepFxHead=(stepFxHead+1)%STEP_FX_CAP;
slot.active=true;
slot.kind=kind;
slot.side=stepFxSide;
stepFxSide=-stepFxSide;
var rot=facing==="left"?Math.PI:(facing==="right"?0:(facing==="up"?-Math.PI*0.5:Math.PI*0.5));
var perpX=-Math.sin(rot)*4.5*slot.side;
var perpY=Math.cos(rot)*4.5*slot.side;
slot.x=wx+(kind==="footprint"?perpX:0);
slot.y=wy+(kind==="footprint"?perpY:0);
slot.rot=rot;
slot.maxLife=kind==="footprint"?(rm?0.9:2.2):(rm?0.5:(isRainy?1.05:0.88));
slot.life=slot.maxLife;
}
function triggerSoundWaveFx(wx,wy){
soundWaveFx.active=true;
soundWaveFx.x=wx;
soundWaveFx.y=wy;
soundWaveFx.maxLife=0.95;
soundWaveFx.life=soundWaveFx.maxLife;
soundWaveFx.maxR=220;
}
function stepWildStepFx(z,pos,weather,moved,dt){
var stepDt=dt>0?Math.min(0.05,dt):0;
for(var i=0;i<STEP_FX_CAP;i++){
var s=stepFxPool[i];
if(!s.active)continue;
s.life-=stepDt;
if(s.life<=0){s.active=false;s.life=0;}
}
if(soundWaveFx.active){
soundWaveFx.life-=stepDt;
if(soundWaveFx.life<=0){soundWaveFx.active=false;soundWaveFx.life=0;}
}
if(!z||!z.isWildChunk||z.isSpecialDomain||!pos||!global.PIXEL_MAP_ENGINE||typeof global.PIXEL_MAP_ENGINE.getWildSurfaceKind!=="function")return;
var footX=pos.x+16,footY=pos.y+30;
if(stepFxPrevX===null||stepFxPrevY===null){stepFxPrevX=footX;stepFxPrevY=footY;}
var dMoved=Math.hypot(footX-stepFxPrevX,footY-stepFxPrevY);
stepFxPrevX=footX;stepFxPrevY=footY;
var surf=global.PIXEL_MAP_ENGINE.getWildSurfaceKind(z,pos.x,pos.y);
var rm=isReducedMotion();
var isRainy=Boolean(weather&&(weather.id==="rain"||weather.id==="squall"));
if(surf==="mud"){
stepFxDistAcc+=dMoved;
var mudStep=rm?32:18;
if(stepFxDistAcc>=mudStep){
stepFxDistAcc=0;
emitStepFx("footprint",footX,footY,pos.facing||"down",false);
}
}else if(surf==="shallow_water"||surf==="river"){
stepFxDistAcc+=dMoved;
stepFxRippleCd=Math.max(0,stepFxRippleCd-stepDt);
var waterStep=rm?34:(isRainy?15:20);
if(stepFxDistAcc>=waterStep||(isRainy&&stepFxRippleCd<=0&&!rm)){
stepFxDistAcc=0;
stepFxRippleCd=isRainy?0.58:0.85;
emitStepFx("water_ripple",footX,footY,pos.facing||"down",isRainy);
}
}else{
stepFxDistAcc=0;
}
}
function drawWildStepFx(ctx){
ctx.save();
for(var i=0;i<STEP_FX_CAP;i++){
var s=stepFxPool[i];
if(!s.active)continue;
var ratio=Math.max(0,Math.min(1,s.life/Math.max(0.01,s.maxLife)));
if(s.kind==="footprint"){
ctx.save();
ctx.translate(s.x,s.y);
ctx.rotate(s.rot);
ctx.strokeStyle="rgba(120,132,126,"+(ratio*0.24).toFixed(3)+")";
ctx.lineWidth=0.9;
ctx.fillStyle="rgba(12,9,7,"+(ratio*0.64).toFixed(3)+")";
ctx.beginPath();
ctx.ellipse(2.4,0,5.2,2.8,0,0,Math.PI*2);
ctx.fill();ctx.stroke();
ctx.fillStyle="rgba(18,14,11,"+(ratio*0.50).toFixed(3)+")";
ctx.beginPath();
ctx.ellipse(-4.6,0,3.0,2.3,0,0,Math.PI*2);
ctx.fill();ctx.stroke();
ctx.restore();
}else if(s.kind==="water_ripple"){
var prog=1-ratio;
var rx=8+prog*26;
var ry=rx*0.44;
ctx.strokeStyle="rgba(186,214,224,"+(ratio*0.46).toFixed(3)+")";
ctx.lineWidth=1.2;
ctx.beginPath();
ctx.ellipse(s.x,s.y,rx,ry,0,0,Math.PI*2);
ctx.stroke();
if(prog<0.68){
var rx2=5+prog*15;
ctx.strokeStyle="rgba(164,198,210,"+(ratio*0.26).toFixed(3)+")";
ctx.lineWidth=0.9;
ctx.beginPath();
ctx.ellipse(s.x,s.y,rx2,rx2*0.44,0,0,Math.PI*2);
ctx.stroke();
}
}
}
ctx.restore();
}
function drawSoundWaveFx(ctx){
if(!soundWaveFx.active)return;
var ratio=Math.max(0,Math.min(1,soundWaveFx.life/Math.max(0.01,soundWaveFx.maxLife)));
var prog=1-ratio;
var rad=18+prog*soundWaveFx.maxR;
ctx.save();
ctx.strokeStyle="rgba(218,162,116,"+(ratio*0.42).toFixed(3)+")";
ctx.lineWidth=1.6;
ctx.setLineDash([7,6]);
ctx.beginPath();
ctx.ellipse(soundWaveFx.x,soundWaveFx.y,rad,rad*0.46,0,0,Math.PI*2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();
}
function drawWildStealthRing(ctx,pos,t){
if(!rt.stealthState||!rt.stealthState.active||!pos)return;
var fx=pos.x+16,fy=pos.y+30;
var rm=isReducedMotion();
var pulse=rm?0.82:(0.72+0.20*Math.sin(t*3.2));
ctx.save();
drawSoftWashEllipse(ctx,fx,fy,32,14,0,"rgba(18,28,32,"+(0.32*pulse).toFixed(3)+")","rgba(24,42,46,"+(0.14*pulse).toFixed(3)+")","rgba(18,28,32,0)");
ctx.strokeStyle="rgba(134,204,196,"+(0.34*pulse).toFixed(3)+")";
ctx.lineWidth=1.2;
ctx.setLineDash([5,5]);
ctx.beginPath();
ctx.ellipse(fx,fy,26,11,0,0,Math.PI*2);
ctx.stroke();
ctx.setLineDash([]);
ctx.restore();
}
function renderLayeredFrame(ctx,z,st,moving,dt){
ensureCanvasSize(z);
var cw=rt.canvas.width,ch=rt.canvas.height,t=rt.elapsed;
var stepDt=Number.isFinite(dt)&&dt>0?dt:0;
var tr=getLayeredTransform(z,cw,ch);
updateLayeredCamera(z,tr,stepDt);
rt.lastTransform={scale:tr.scale,scaleX:tr.scaleX,scaleY:tr.scaleY,offsetX:tr.offsetX||0,offsetY:tr.offsetY||0,ww:tr.ww,wh:tr.wh,viewW:cw,viewH:ch,visW:tr.visW,visH:tr.visH,maxCamX:tr.maxCamX,maxCamY:tr.maxCamY,camX:rt.camX,camY:rt.camY};
ctx.save();
ctx.imageSmoothingEnabled=true;
ctx.fillStyle="#050608";ctx.fillRect(0,0,cw,ch);
if(tr.offsetX||tr.offsetY)ctx.translate(tr.offsetX||0,tr.offsetY||0);
ctx.scale(tr.scale,tr.scale);
ctx.translate(-rt.camX,-rt.camY);
var structsOver=z.structuresAbove!==false;
var sEnt=null;
if(z.isSpecialDomain){
drawSpecialDomainBase(ctx,z,tr,t,stepDt);
}else if(z.isWildChunk){
rt.lastGroundW=tr.ww;
drawWildChunkBase(ctx,z,tr,t);
}else{
var gEnt=loadLayerImage(z.layers&&z.layers.ground,z.id);
var wantStructs=z.hasStructures!==false&&Boolean(z.layers&&z.layers.structures);
sEnt=wantStructs?loadLayerImage(z.layers.structures,z.id):null;
if(gEnt.status==="ready"){ctx.drawImage(gEnt.img,0,0,tr.ww,tr.wh);rt.lastGroundW=gEnt.img.naturalWidth||0;}
else{rt.lastGroundW=0;drawLayeredFallback(ctx,z,tr);}
if(!structsOver&&sEnt&&sEnt.status==="ready")ctx.drawImage(sEnt.img,0,0,tr.ww,tr.wh);
if(z.isSubZone&&z.isInterior){
var vg=ctx.createRadialGradient(tr.ww*0.5,tr.wh*0.52,tr.wh*0.36,tr.ww*0.5,tr.wh*0.5,tr.ww*0.60);
vg.addColorStop(0,"rgba(10,12,14,0)");
vg.addColorStop(0.72,"rgba(10,12,14,0.18)");
vg.addColorStop(1,"rgba(10,12,14,0.78)");
ctx.fillStyle=vg;
ctx.fillRect(0,0,tr.ww,tr.wh);
}
}
// 1) Ánh sáng & sương nền vẽ TRƯỚC nhân vật/thực thể để không làm bệch sáng sprite
drawLayeredLights(ctx,z,tr,t);
drawLayeredFogPuffs(ctx,z,tr,t);
drawOuterEdgeMarkers(ctx,z,tr,t,st);
if(z.isWildChunk&&!z.isSpecialDomain){
drawWildStepFx(ctx);
drawSoundWaveFx(ctx);
drawWildStealthRing(ctx,rt.pos,t);
}
// 1b) Phản hồi địa hình chậm (mã 3) theo deltaTime & bóng đổ ellipse mềm (0 shadowBlur)
if(!Array.isArray(rt.slowMudFx))rt.slowMudFx=[];
for(var smi=rt.slowMudFx.length-1;smi>=0;smi--){
var smp=rt.slowMudFx[smi];
smp.life-=stepDt;
smp.x+=smp.vx*stepDt;
smp.y+=smp.vy*stepDt;
smp.r+=stepDt*10;
if(smp.life<=0)rt.slowMudFx.splice(smi,1);
}
if(moving&&st&&st.terrainEffect==="slow"&&stepDt>0){
rt.slowMudCd=(rt.slowMudCd||0)-stepDt;
if(rt.slowMudCd<=0){
rt.slowMudCd=0.14;
var ang=(rt.elapsed*7.3)%6.283;
rt.slowMudFx.push({x:rt.pos.x+16+Math.cos(ang)*5,y:rt.pos.y+32+Math.sin(ang)*2,vx:Math.cos(ang)*14,vy:Math.sin(ang)*6-4,r:3.5,life:0.45,maxLife:0.45});
if(rt.slowMudFx.length>14)rt.slowMudFx.shift();
}
}
for(var smd=0;smd<rt.slowMudFx.length;smd++){
var mp=rt.slowMudFx[smd];
var ma=Math.max(0,mp.life/mp.maxLife)*0.42;
ctx.save();
ctx.fillStyle="rgba(180,126,56,"+ma.toFixed(3)+")";
ctx.beginPath();ctx.ellipse(mp.x,mp.y,mp.r,mp.r*0.52,0,0,Math.PI*2);ctx.fill();
ctx.restore();
}
for(var i=0;i<rt.trail.length;i++){var trl=rt.trail[i];ctx.fillStyle=trl.blood?"#9e2432":"#9bb0be";ctx.globalAlpha=Math.max(0,trl.life/2.2)*0.45;ctx.fillRect(trl.x-4,trl.y-2,8,5);}ctx.globalAlpha=1;
drawTapRipples(ctx,0,0,stepDt,true,"#7fd1c9");
drawDustPool(ctx,0,0);
// 2) Y-sort nhân vật + thực thể + đạo cụ (props / staticProps) cho CẢ 15 map chính & Chunk Hoang theo tọa độ y đáy chân
var visEnts=global.PIXEL_MAP_ENGINE.getVisibleEntities(z,st,rt.pos);
var yList=[];
for(var ei=0;ei<visEnts.length;ei++){
var ent=visEnts[ei];
if(!ENTITY_SPRITES[ent.kind])continue;
var ec=global.PIXEL_MAP_ENGINE.getEntityCenter(ent,z);
yList.push({t:"e",id:ent.id,y:ec.y,e:ent});
}
if(Array.isArray(z.props)){
for(var pi=0;pi<z.props.length;pi++){
var wpr=z.props[pi];
if(!wpr||wpr.kind==="mist_pool"||wpr.kind==="void_rift"||wpr.layer==="ground_crossing"||wpr.layer==="ground_fx")continue;
var pry=Number.isFinite(Number(wpr.footY))?Number(wpr.footY):(Number(wpr.ny||0)*tr.wh);
yList.push({t:"pr",id:wpr.id||("prop-"+pi),y:pry,pr:wpr,idx:pi});
}
}
if(Array.isArray(z.staticProps)){
for(var spi=0;spi<z.staticProps.length;spi++){
var spr=z.staticProps[spi];
if(!spr)continue;
var spy=Number.isFinite(Number(spr.footY))?Number(spr.footY):(Number(spr.ny||0)*tr.wh);
yList.push({t:"sp",id:spr.id||("sprop-"+spi),y:spy,sp:spr,idx:spi});
}
}
var pFootY=rt.pos.y+16+12*1.65;
yList.push({t:"p",id:"player",y:pFootY});
yList.sort(function(a,b){return a.y-b.y;});
rt.lastRenderOrder=yList.map(function(it){return{t:it.t,id:it.id,y:Math.round(it.y)};});
for(var yi=0;yi<yList.length;yi++){
if(yList[yi].t==="p"){
ctx.save();
ctx.fillStyle="rgba(6,8,12,0.34)";
ctx.beginPath();ctx.ellipse(rt.pos.x+16,pFootY-2,17,7.5,0,0,Math.PI*2);ctx.fill();
ctx.restore();
ctx.save();ctx.translate(rt.pos.x+16,rt.pos.y+16);ctx.scale(1.65,1.65);ctx.translate(-16,-16);
ctx.imageSmoothingEnabled=false;
drawPlayer(ctx,{x:0,y:0,facing:rt.pos.facing},0,0,t,rt.walkPhase,moving);
ctx.restore();
}else if(yList[yi].t==="pr"){
drawWildPropItem(ctx,yList[yi].pr,yList[yi].idx,z,tr,t);
}else if(yList[yi].t==="sp"){
var spItem=yList[yi].sp;
var spX=Number.isFinite(Number(spItem.x))?Number(spItem.x):(Number(spItem.nx||0)*tr.ww);
var spY=yList[yi].y;
var spW=Number(spItem.w)||48,spH=Number(spItem.h)||64;
ctx.save();
ctx.fillStyle="rgba(6,8,12,0.30)";
ctx.beginPath();ctx.ellipse(spX,spY-2,Math.max(10,spW*0.32),Math.max(5,spW*0.14),0,0,Math.PI*2);ctx.fill();
ctx.restore();
if(spItem.src){
var spImgEnt=loadLayerImage(spItem.src,z.id);
if(spImgEnt&&spImgEnt.status==="ready"){
ctx.drawImage(spImgEnt.img,spX-spW*0.5,spY-spH,spW,spH);
}
}
}else{
drawLayeredEnt(ctx,yList[yi].e,z,t,st);
}
}
ctx.imageSmoothingEnabled=true;
// 3) Lớp che mái/vòm cổng (structures) vẽ SAU player + entities
if(!z.isWildChunk&&structsOver&&sEnt&&sEnt.status==="ready")ctx.drawImage(sEnt.img,0,0,tr.ww,tr.wh);
// 4) Tint thời tiết nhẹ (<= 0.12) & debug / lưới va chạm 80x45
drawLayeredWeatherTint(ctx,tr,st);
if(rt.debugOverlay||(rt.collisionOverlay&&rt.collisionOverlay.visible))drawLayeredDebug(ctx,z,tr);
ctx.restore();
// 4b) Thời tiết & hạt Vòng Ngoài (tự tắt hoàn toàn khi isSpecialDomain === true)
updateAndDrawOuterWeather(ctx,z,st,cw,ch,stepDt);
// 5) Vignette & fade mực kẹp chặt trong khung canvas
drawLayeredVignette(ctx,cw,ch);
}
function renderFrame(st,moving,dt){
if(!rt.ctx||!rt.zone||!rt.pos)return;
if(rt.zone.isLayered){renderLayeredFrame(rt.ctx,rt.zone,st,moving,dt);return;}
ensureCanvasSize(rt.zone);
var ctx=rt.ctx,z=rt.zone,t=rt.elapsed,ww=z.w*TS,wh=z.h*TS;
var stepDt=Math.min(RENDER_MOTION_CONFIG.MAX_DT,Math.max(0,Number(dt)||0));
updateTileCamera(ww,wh,stepDt);
var cx=Math.floor(rt.camX),cy=Math.floor(rt.camY);
ctx.imageSmoothingEnabled=false;ctx.fillStyle="#080b0f";ctx.fillRect(0,0,VIEW_W,VIEW_H);
var atlas=buildAtlas(z);
var tx0=Math.max(0,Math.floor(cx/TS)),ty0=Math.max(0,Math.floor(cy/TS));
var tx1=Math.min(z.w-1,Math.ceil((cx+VIEW_W)/TS)),ty1=Math.min(z.h-1,Math.ceil((cy+VIEW_H)/TS));
for(var ty=ty0;ty<=ty1;ty++){for(var tx=tx0;tx<=tx1;tx++){var tid=global.PIXEL_MAP_ENGINE.tileIdAt(z,tx,ty);ctx.drawImage(atlas,tid*TS,0,TS,TS,tx*TS-cx,ty*TS-cy,TS,TS);}}
for(var i=0;i<rt.trail.length;i++){var tr=rt.trail[i];ctx.fillStyle=tr.blood?"#9e2432":z.palette.fo;ctx.globalAlpha=Math.max(0,tr.life/2.2)*0.45;ctx.fillRect(Math.floor(tr.x-cx-2),Math.floor(tr.y-cy-1),4,3);}ctx.globalAlpha=1;
drawTapRipples(ctx,cx,cy,stepDt,false,z.palette.ac);
drawDustPool(ctx,cx,cy);
var list=global.PIXEL_MAP_ENGINE.getVisibleEntities(z,st,rt.pos).map(function(e){return{y:e.y*TS+16,t:"e",e:e};});
list.push({y:rt.pos.y+18,t:"p"});list.sort(function(a,b){return a.y-b.y;});
for(var k=0;k<list.length;k++){if(list[k].t==="p")drawPlayer(ctx,rt.pos,cx,cy,t,rt.walkPhase,moving);else drawEnt(ctx,list[k].e,cx,cy,t,z,st);}
ctx.fillStyle=z.palette.fo;ctx.globalAlpha=0.14;for(var m=0;m<8;m++){var mx=((m*97+t*(10+m*2))%(VIEW_W+60))-30,my=(m*43+Math.sin(t+m)*8)%VIEW_H;ctx.fillRect(Math.floor(mx),Math.floor(my),28,5);}ctx.globalAlpha=1;
paintFog(ctx,z,cx,cy);
if(st&&st.activeZoneMutation){ctx.fillStyle=st.activeZoneMutation.type==="ghost_tide"?"rgba(155,28,48,0.14)":"rgba(110,42,130,0.14)";ctx.fillRect(0,0,VIEW_W,VIEW_H);}
}
function resetStick(){
rt.stick={active:false,pointerId:null,startX:0,startY:0,vx:0,vy:0,dragging:false};
if(rt.stickEl)rt.stickEl.hidden=true;
if(rt.stickKnob)rt.stickKnob.style.transform="translate(-50%,-50%)";
if(typeof document!=="undefined"&&document.body)document.body.classList.remove("hv-vstick-active");
}
function getDir(){
var st=getSt();
if(global.PIXEL_MAP_ENGINE&&(global.PIXEL_MAP_ENGINE.isHudOverlayOpen()||global.PIXEL_MAP_ENGINE.isLocked(st)))return{dx:0,dy:0};
if(rt.stick&&rt.stick.dragging&&(rt.stick.vx||rt.stick.vy))return{dx:rt.stick.vx,dy:rt.stick.vy};
var dx=(rt.keys.ArrowRight||rt.keys.KeyD?1:0)-(rt.keys.ArrowLeft||rt.keys.KeyA?1:0);
var dy=(rt.keys.ArrowDown||rt.keys.KeyS?1:0)-(rt.keys.ArrowUp||rt.keys.KeyW?1:0);
return{dx:dx,dy:dy};
}
function syncMapDrawerState(){
var mapBody=typeof document!=="undefined"?document.getElementById("map-zone-collapsible-body"):null;
var open=Boolean(mapBody&&!mapBody.classList.contains("is-collapsed"));
if(typeof document!=="undefined"&&document.body)document.body.classList.toggle("hv-map-drawer-open",open);
if(rt.actBtn&&open){rt.actBtn.hidden=true;rt.actBtn.disabled=true;}
return open;
}
function closeMapDrawer(){
var mapBody=typeof document!=="undefined"?document.getElementById("map-zone-collapsible-body"):null;
if(mapBody)mapBody.classList.add("is-collapsed");
var tb=typeof document!=="undefined"?document.getElementById("btn-toggle-map"):null;
if(tb){tb.setAttribute("aria-expanded","false");tb.textContent="Mở rộng";}
if(typeof document!=="undefined"&&document.body)document.body.classList.remove("hv-map-drawer-open");
return syncMapDrawerState();
}
function disconnectMapDrawerObserver(){
if(rt.mapDrawerObs){try{rt.mapDrawerObs.disconnect();}catch(_){}rt.mapDrawerObs=null;}
}
function showWildToast(msg){
if(!msg||typeof document==="undefined")return;
var toast=document.getElementById("nv-feedback-toast");
if(toast){toast.textContent=msg;toast.classList.remove("is-visible");void toast.offsetWidth;toast.classList.add("is-visible");}
}
function openWildPoiDialog(res,z){
if(!res||!rt.stage||typeof document==="undefined")return false;
closeLinhDiDialog();
clearKeys();
var box=document.createElement("div");
box.className="hv-linhdi-modal hv-wild-poi-modal";
box.setAttribute("role","dialog");
box.setAttribute("aria-label",res.title||"Khảo sát Hoang Dã");
var coordTxt=z&&z.outerCoord?("["+z.outerCoord.cx+", "+z.outerCoord.cy+"]"):"";
var tagTxt=res.slug==="mieu-do"?"MIẾU ĐỔ HOANG DÃ":(res.slug==="bia-nut"?"BIA CỔ NỨT VỠ":"KHẢO SÁT");
box.innerHTML="<div class=\"hv-linhdi-card hv-wild-poi-card\">"+
"<div class=\"hv-linhdi-head\"><span class=\"hv-linhdi-tag\">"+tagTxt+"</span><span class=\"hv-linhdi-coord\">"+coordTxt+"</span></div>"+
"<h3 class=\"hv-linhdi-title\"></h3>"+
"<p class=\"hv-linhdi-desc\"></p>"+
"<div class=\"hv-linhdi-actions\">"+
"<button type=\"button\" class=\"hv-linhdi-btn is-primary\" data-wpoi-act=\"close\">Đóng</button>"+
"</div></div>";
box.querySelector(".hv-linhdi-title").textContent=res.title||"Khảo Sát";
box.querySelector(".hv-linhdi-desc").textContent=res.desc||"";
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
box.addEventListener("click",function(ev){
ev.stopPropagation();
var btn=ev.target&&ev.target.closest?ev.target.closest("[data-wpoi-act]"):null;
if(btn)closeLinhDiDialog();
});
rt.stage.appendChild(box);
rt.linhDiModal=box;
return true;
}
function closeLanternTiming(){
rt.lanternTiming.active=false;
rt.lanternTiming.progress=0;
rt.lanternTiming.coordKey="";
rt.lanternTiming.poi=null;
if(rt.lanternBox)rt.lanternBox.hidden=true;
}
function updateLanternTimingDom(){
if(!rt.lanternBox)return;
var lt=rt.lanternTiming;
if(!lt||!lt.active){rt.lanternBox.hidden=true;return;}
rt.lanternBox.hidden=false;
if(rt.lanternZoneEl){
rt.lanternZoneEl.style.left=(LANTERN_WIN_START*100).toFixed(1)+"%";
rt.lanternZoneEl.style.width=((LANTERN_WIN_END-LANTERN_WIN_START)*100).toFixed(1)+"%";
}
if(rt.lanternCursor){
rt.lanternCursor.style.left=(Math.max(0,Math.min(1,lt.progress))*100).toFixed(2)+"%";
var inWin=lt.progress>=LANTERN_WIN_START&&lt.progress<=LANTERN_WIN_END;
rt.lanternCursor.classList.toggle("is-in-zone",inWin);
}
}
function openLanternTiming(poi,st){
if(!poi||!rt.zone||!rt.zone.isWildChunk||rt.zone.isSpecialDomain)return false;
var info=(typeof global.resolveWildPoiInteraction==="function")
  ?global.resolveWildPoiInteraction("den-dau",poi.coordKey,rt.zone,{action:"check"})
  :{lit:poi.lit,cost:8,have:Number(st&&st.linhThach)||0,canAfford:true};
if(info&&info.lit){
showWildToast("🏮 Dẫn Hồn Đăng đang sáng trong chu kỳ này.");
return true;
}
var cost=(info&&info.cost)||8;
if(rt.lanternCostEl){
rt.lanternCostEl.textContent="-"+cost+" Linh Thạch"+(info&&!info.canAfford?(" (có "+info.have+")"):"");
rt.lanternCostEl.classList.toggle("is-lack",Boolean(info&&!info.canAfford));
}
rt.lanternTiming.active=true;
rt.lanternTiming.progress=0;
rt.lanternTiming.coordKey=poi.coordKey;
rt.lanternTiming.poi=poi;
updateLanternTimingDom();
startLoop();
return true;
}
function handleLanternTimingMiss(poi,st){
closeLanternTiming();
if(!rt.zone||!rt.pos)return false;
var wx=(poi&&poi.x)||(rt.pos.x+16),wy=(poi&&poi.y)||(rt.pos.y+16);
triggerSoundWaveFx(wx,wy);
var alerted=null;
if(global.PIXEL_MAP_ENGINE&&typeof global.PIXEL_MAP_ENGINE.alertNearestWildMob==="function"&&rt.zone.worldSize){
var pnx=(rt.pos.x+16)/rt.zone.worldSize.w,pny=(rt.pos.y+16)/rt.zone.worldSize.h;
alerted=global.PIXEL_MAP_ENGINE.alertNearestWildMob(rt.zone,st,pnx,pny,5000);
}
var log=getLog();
if(typeof log==="function"){
log("⚠ [Dẫn Hồn Đăng] Căn nhịp trượt! Tiếng đá lửa vang lên"+(alerted?(" kéo "+alerted.name+" hướng về phía ngươi!"):" giữa màn sương."));
}
showWildToast("⚠ Trượt nhịp! Tiếng động đánh động yêu vật quanh đây.");
startLoop();
return false;
}
function resolveLanternTimingAttempt(){
var lt=rt.lanternTiming;
if(!lt||!lt.active)return false;
var st=getSt();
var poi=lt.poi;
var coordKey=lt.coordKey;
var inWin=lt.progress>=LANTERN_WIN_START&&lt.progress<=LANTERN_WIN_END;
if(!inWin){
return handleLanternTimingMiss(poi,st);
}
closeLanternTiming();
if(typeof global.resolveWildPoiInteraction==="function"){
var res=global.resolveWildPoiInteraction("den-dau",coordKey,rt.zone,{action:"light"});
if(res&&res.insufficient){
showWildToast("⚠ Cần "+res.cost+" Linh Thạch để thắp đèn (hiện có "+res.have+").");
return false;
}
if(res&&res.ok){
rt.lanternRevealTimer=4.2;
showWildToast("🏮 Đã thắp Dẫn Hồn Đăng! Sương đục lùi lại, thoáng lộ bóng yêu vật.");
if(rt.mounted){renderFrame(st,false,0);updateHud(st,"");startLoop();}
return true;
}
}
return false;
}
function stepLanternTiming(dt,st){
var lt=rt.lanternTiming;
if(!lt||!lt.active)return;
if(!rt.zone||!rt.zone.isWildChunk||rt.zone.isSpecialDomain){closeLanternTiming();return;}
var stepDt=dt>0?Math.min(0.05,dt):0;
lt.progress+=stepDt/LANTERN_TIMING_DUR;
if(lt.progress>=1){
handleLanternTimingMiss(lt.poi,st);
return;
}
updateLanternTimingDom();
}
function openSteleChoiceDialog(info,poi,z,st){
if(!info||!rt.stage||typeof document==="undefined")return false;
closeLinhDiDialog();
clearKeys();
var box=document.createElement("div");
box.className="hv-linhdi-modal";
box.setAttribute("role","dialog");
box.setAttribute("aria-label","Bia Cổ Nứt Vỡ");
var coordTxt=z&&z.outerCoord?("["+z.outerCoord.cx+", "+z.outerCoord.cy+"]"):"";
var carveLabel="Khai bia (-"+(info.costPct||10)+"% "+(info.resLabel||"Minh Tâm")+")";
box.innerHTML="<div class=\"hv-linhdi-card\">"+
"<div class=\"hv-linhdi-head\"><span class=\"hv-linhdi-tag\">BIA CỔ NỨT VỠ</span><span class=\"hv-linhdi-coord\">"+coordTxt+"</span></div>"+
"<h3 class=\"hv-linhdi-title\"></h3>"+
"<p class=\"hv-linhdi-desc\"></p>"+
"<div class=\"hv-linhdi-actions\">"+
"<button type=\"button\" class=\"hv-linhdi-btn is-primary\" data-stele-act=\"trace\">Dò vết (An toàn)</button>"+
"<button type=\"button\" class=\"hv-linhdi-btn\" data-stele-act=\"carve\">"+carveLabel+"</button>"+
"<button type=\"button\" class=\"hv-linhdi-btn\" data-stele-act=\"close\">Rời đi</button>"+
"</div></div>";
box.querySelector(".hv-linhdi-title").textContent=info.title||"Bia Cổ Nứt Vỡ";
box.querySelector(".hv-linhdi-desc").textContent=info.desc||"";
var carveBtn=box.querySelector('[data-stele-act="carve"]');
if(carveBtn&&!info.canCarve){carveBtn.disabled=true;carveBtn.style.opacity="0.5";}
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
box.addEventListener("click",function(ev){
ev.stopPropagation();
var btn=ev.target&&ev.target.closest?ev.target.closest("[data-stele-act]"):null;
if(!btn)return;
var act=btn.getAttribute("data-stele-act");
closeLinhDiDialog();
if(act==="close")return;
if(typeof global.resolveWildPoiInteraction==="function"){
var res=global.resolveWildPoiInteraction("bia-nut",poi.coordKey,z,{action:act,nx:poi.nx,ny:poi.ny});
if(res&&res.ambushStarted)return;
if(res&&(res.ok||res.alreadyDone||res.insufficient)){
openWildPoiDialog(res,z);
if(rt.mounted){renderFrame(st,false,0);updateHud(st,"");startLoop();}
}
}
});
rt.stage.appendChild(box);
rt.linhDiModal=box;
return true;
}
function interactWildPoi(poi,st){
if(!poi||!rt.zone||!rt.zone.isWildChunk||rt.zone.isSpecialDomain)return false;
if(poi.slug==="den-dau"){
return openLanternTiming(poi,st);
}
if(typeof global.resolveWildPoiInteraction==="function"){
var res=global.resolveWildPoiInteraction(poi.slug,poi.coordKey,rt.zone,{action:poi.slug==="bia-nut"?"check":undefined,nx:poi.nx,ny:poi.ny});
if(res&&res.needChoice&&poi.slug==="bia-nut"){
return openSteleChoiceDialog(res,poi,rt.zone,st);
}
if(res&&res.ambushStarted){
closeLinhDiDialog();
return true;
}
if(res&&(res.ok||res.alreadyDone)){
openWildPoiDialog(res,rt.zone);
return true;
}
}
return false;
}
function handleStealthSlipClick(){
var st=getSt();
var mob=rt.nearStealthMob&&rt.nearStealthMob.ent;
if(!st||!mob||!rt.zone||!rt.zone.isWildChunk||rt.zone.isSpecialDomain)return false;
if(typeof global.attemptWildMobSlip!=="function")return false;
var stealth=rt.stealthState||{active:false,source:"",weatherMod:0};
var px=rt.pos?(rt.pos.x+16):0,py=rt.pos?(rt.pos.y+16):0;
var ddx=rt.nearStealthMob.x-px,ddy=rt.nearStealthMob.y-py;
var dl=Math.hypot(ddx,ddy)||1;
var pushDx=rt.zone.worldSize?((ddx/dl)*86)/rt.zone.worldSize.w:0.05;
var pushDy=rt.zone.worldSize?((ddy/dl)*86)/rt.zone.worldSize.h:0.05;
var res=global.attemptWildMobSlip(mob,rt.zone,{
stealthSource:stealth.source||"",
weatherStealthMod:stealth.weatherMod||0,
pushDx:pushDx,
pushDy:pushDy
});
if(res&&res.locked){
showWildToast("⚠ Minh Tâm gần cạn (<10), chưa thể lách êm!");
return false;
}
if(res&&res.success){
showWildToast("🌫 Lách êm qua "+mob.name+" (-"+res.cost+" Minh Tâm)!");
if(rt.mounted){updateHud(st,"");pushHudSnapshot(st,0);startLoop();}
return true;
}
return Boolean(res&&res.ok);
}
function handleStealthAmbushClick(){
var st=getSt();
var mob=rt.nearStealthMob&&rt.nearStealthMob.ent;
if(!st||!mob||!rt.zone||!rt.zone.isWildChunk||rt.zone.isSpecialDomain)return false;
if(typeof global.startWildMobAmbush!=="function")return false;
var stealthed=Boolean(rt.stealthState&&(rt.stealthState.active||rt.stealthState.weatherMod>=0.20));
var res=global.startWildMobAmbush(mob,rt.zone,{stealthed:stealthed});
if(res&&res.ok){
if(rt.stealthBar)rt.stealthBar.hidden=true;
return true;
}
return false;
}
function updateWildGameplayHud(z,st,lock,ovOpen,drawerOpen){
var isWild=Boolean(z&&z.isWildChunk&&!z.isSpecialDomain&&rt.pos);
var eng=global.PIXEL_MAP_ENGINE;
if(!isWild||!eng){
rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
if(rt.stealthBar)rt.stealthBar.hidden=true;
if(rt.shelterChip)rt.shelterChip.hidden=true;
closeLanternTiming();
return;
}
var w=rt.currentWeather||resolveOuterWeather(z,st);
rt.stealthState=typeof eng.getWildStealthState==="function"?eng.getWildStealthState(z,rt.pos,w):null;
rt.shelterState=typeof eng.isShelteredUnderShrine==="function"?eng.isShelteredUnderShrine(z,rt.pos,w):null;
rt.nearWildPoi=(!lock&&!ovOpen&&!drawerOpen&&typeof eng.findNearbyWildPoi==="function")?eng.findNearbyWildPoi(z,rt.pos,st):null;
rt.nearStealthMob=(!lock&&!ovOpen&&!drawerOpen&&!rt.lanternTiming.active&&typeof eng.findNearbyWildMobForStealth==="function")?eng.findNearbyWildMobForStealth(z,st,rt.pos,w):null;
if(rt.shelterChip){
var showShelter=Boolean(!lock&&!ovOpen&&!drawerOpen&&rt.shelterState&&rt.shelterState.sheltered);
rt.shelterChip.hidden=!showShelter;
if(showShelter){
var sanTxt=st&&Number(st.sanity||0)<Number(st.maxSanity||100)?"◈ Đang trú mưa · +Minh Tâm":"◈ Đang trú mưa";
if(rt.shelterChip.textContent!==sanTxt)rt.shelterChip.textContent=sanTxt;
}
}
if(rt.stealthBar){
var showBar=Boolean(rt.nearStealthMob&&!lock&&!ovOpen&&!drawerOpen&&!rt.lanternTiming.active);
rt.stealthBar.hidden=!showBar;
if(showBar){
var stInfo=rt.stealthState||{active:false,source:"",slipChance:0.52,weatherMod:0};
var pct=Math.round((stInfo.slipChance||0.52)*100);
var tagTxt=stInfo.source==="bui-lau"?("Ẩn thân · Bụi lau ("+pct+"%)"):(stInfo.source==="tuong-gay"?("Ẩn thân · Tường gãy ("+pct+"%)"):(stInfo.weatherMod>=0.15?("Sương/Mưa che ("+pct+"%)"):("Tiếp cận ("+pct+"%)")));
if(rt.stealthTag&&rt.stealthTag.textContent!==tagTxt)rt.stealthTag.textContent=tagTxt;
rt.stealthBar.classList.toggle("is-stealthed",Boolean(stInfo.active));
var minSan=(global.WILD_STEALTH_CONFIG&&global.WILD_STEALTH_CONFIG.slipMinSanity)||10;
var lowSan=Number(st&&st.sanity||0)<minSan;
if(rt.slipBtn){
rt.slipBtn.classList.toggle("is-low-sanity",lowSan);
rt.slipBtn.setAttribute("aria-disabled",lowSan?"true":"false");
rt.slipBtn.title=lowSan?"Minh Tâm gần cạn (<10)":"Tốn 6 Minh Tâm để lách êm qua yêu vật";
}
if(rt.ambushBtn){
rt.ambushBtn.classList.toggle("is-stealth-bonus",Boolean(stInfo.active||stInfo.weatherMod>=0.20));
}
}
}
}
function updateHud(st,lock){
if(!rt.zone||!rt.pos)return;
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone.isLayered));
var ovOpen=Boolean(global.PIXEL_MAP_ENGINE&&global.PIXEL_MAP_ENGINE.isHudOverlayOpen());
var drawerOpen=syncMapDrawerState();
if(rt.lockEl){rt.lockEl.hidden=!lock||ovOpen||drawerOpen;rt.lockEl.textContent=lock||"";}
updateWildGameplayHud(rt.zone,st,lock,ovOpen,drawerOpen);
var near=!lock&&!ovOpen&&!drawerOpen?global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46):null;
var nearPoi=rt.nearWildPoi;
var usePoi=Boolean(nearPoi&&(!near||near.kind==="wild_mob"||nearPoi.dist<44));
if(rt.hintEl){
if(lock)rt.hintEl.textContent="Tạm dừng: "+lock;
else if(usePoi)rt.hintEl.textContent=nearPoi.label+" • "+nearPoi.hint;
else if(near)rt.hintEl.textContent=near.name+" • "+near.hint;
else if(rt.shelterState&&rt.shelterState.sheltered)rt.hintEl.textContent="Đang trú mưa dưới mái miếu đổ — Minh Tâm hồi dần";
else if(rt.stealthState&&rt.stealthState.active)rt.hintEl.textContent="Đang ẩn thân ("+(rt.stealthState.source==="bui-lau"?"Bụi lau":"Tường gãy")+")";
else rt.hintEl.textContent="Giữ kéo trái hoặc chạm đất để đi";
}
if(rt.actBtn){
var hasAct=Boolean(usePoi||near);
rt.actBtn.disabled=Boolean(lock||ovOpen||drawerOpen||!hasAct||rt.lanternTiming.active);
rt.actBtn.hidden=Boolean(lock||ovOpen||drawerOpen||!hasAct||rt.lanternTiming.active);
if(usePoi)rt.actBtn.textContent=nearPoi.label;
else if(near)rt.actBtn.textContent=near.kind==="city_gate"?"◈ Mở Cổng Thành":(near.kind==="portal"?"◈ Đổi Khu":(near.kind==="herb_node"?"🌿 Hái "+near.name:(near.kind==="brew_vat"?"🏺 "+near.name:(near.kind==="town_portal"?"◈ "+near.name:(near.kind==="town_npc"||near.kind==="town_patrol_npc"?"💬 "+near.name:"✦ "+near.name)))));
}
updateWeatherChip(rt.zone,st,ovOpen,drawerOpen);
}
function interactNearby(){
var st=getSt();
if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isHudOverlayOpen()||global.PIXEL_MAP_ENGINE.isLocked(st))return false;
if(rt.lanternTiming&&rt.lanternTiming.active)return resolveLanternTimingAttempt();
var near=global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46);
var nearPoi=(typeof global.PIXEL_MAP_ENGINE.findNearbyWildPoi==="function")?global.PIXEL_MAP_ENGINE.findNearbyWildPoi(rt.zone,rt.pos,st):null;
var usePoi=Boolean(nearPoi&&(!near||near.kind==="wild_mob"||nearPoi.dist<44));
if(usePoi)return interactWildPoi(nearPoi,st);
return near?global.PIXEL_MAP_ENGINE.interact(near,rt.zone,st,getLog()):false;
}
function setLegacyDPadHidden(hidden){
rt.legacyPadHidden=Boolean(hidden);
if(rt.wrap)rt.wrap.classList.toggle("hv-hud2d-on",rt.legacyPadHidden);
}
function recordDiscoveredCoord(st,cx,cy){
if(!st||typeof st!=="object")return;
var key=Math.trunc(cx)+","+Math.trunc(cy);
if(!Array.isArray(st.discoveredCoords))st.discoveredCoords=["0,0"];
if(st.discoveredCoords.indexOf(key)===-1)st.discoveredCoords.push(key);
}
function spawnAtEntryDir(z,entryDir){
var sp=global.PIXEL_MAP_ENGINE.getSpawnPos(z);
if(!entryDir||!z||!z.worldSize)return sp;
var ww=z.worldSize.w,wh=z.worldSize.h;
var nx=0.5,ny=0.5,face="up";
if(entryDir==="E"){nx=0.11;ny=0.5;face="right";}
else if(entryDir==="W"){nx=0.89;ny=0.5;face="left";}
else if(entryDir==="S"){nx=0.5;ny=0.16;face="down";}
else if(entryDir==="N"){nx=0.5;ny=0.84;face="up";}
var hit=global.PIXEL_MAP_ENGINE.HITBOX||{w:18,h:16,ox:7,oy:12};
var px=Math.round(nx*ww-(hit.ox+hit.w*0.5));
var py=Math.round(ny*wh-(hit.oy+hit.h*0.5));
if(global.PIXEL_MAP_ENGINE.canOccupy(z,px,py)){
return{zoneId:z.id,x:px,y:py,facing:face,layoutVersion:z.layoutVersion||1};
}
return sp;
}
function applyCoordSwitch(st,cx,cy,entryDir){
if(!st||!global.PIXEL_MAP_DATA||typeof global.PIXEL_MAP_DATA.getChunkZone!=="function")return false;
if(global.TOWN_UI&&typeof global.TOWN_UI.close==="function")global.TOWN_UI.close();
st.activeSubZoneId="";
var seed=Number(st.worldSeed)||1;
var z=global.PIXEL_MAP_DATA.getChunkZone(seed,cx,cy);
if(!z)return false;
var safeId=global.PIXEL_MAP_DATA.SAFE_HUB_ID||"hanh-tran-bien-gioi";
st.outerPos={cx:cx,cy:cy};
recordDiscoveredCoord(st,cx,cy);
rt.outerCoordKey=cx+","+cy;
rt.zone=z;
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
clearStepFxBuffer();
closeLanternTiming();
rt.lanternRevealTimer=0;
rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
if(z.isWildChunk){
rt.inSafeHub=false;
rt.activeMapId=z.id;
st.pixelMapSafeHub=false;
}else if(z.id===safeId){
rt.inSafeHub=true;
rt.activeMapId=safeId;
st.pixelMapSafeHub=true;
}else{
rt.inSafeHub=false;
rt.activeMapId=z.id;
rt.lastGameZoneId=z.id;
st.pixelMapSafeHub=false;
if(typeof global.getMapZones==="function"){
var zList=global.getMapZones();
var zIdx=zList.findIndex(function(item){return item&&item.id===z.id;});
if(zIdx>=0)st.zoneIndex=zIdx;
}
}
rt.pos=entryDir?spawnAtEntryDir(z,entryDir):global.PIXEL_MAP_ENGINE.getSpawnPos(z);
st.pixelMapPos={zoneId:z.id,x:Math.round(rt.pos.x),y:Math.round(rt.pos.y),facing:rt.pos.facing,layoutVersion:z.layoutVersion||1};
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone&&rt.zone.isLayered));
cancelDomainIntroFx();
rt.domainParticles=[];
rt._domainParticleId=null;
if(st&&st.activeDomain)st.activeDomain=null;
syncDomainExitButton(st);
closeLinhDiDialog();
if(global.COMBAT_STAGE&&typeof global.COMBAT_STAGE.cancelMobTelegraph==="function")global.COMBAT_STAGE.cancelMobTelegraph();
if(typeof global.closeLinhDiEncounter==="function")global.closeLinhDiEncounter({silent:true});
closeMapDrawer();
saveSt(st);
return true;
}
function applyTownSubZoneSwitch(st,targetSubZoneId,returnPos){
if(!st||!global.PIXEL_MAP_DATA)return false;
if(global.TOWN_UI&&typeof global.TOWN_UI.close==="function")global.TOWN_UI.close();
if(global.BREWING_UI&&typeof global.BREWING_UI.close==="function")global.BREWING_UI.close();
var safeId=global.PIXEL_MAP_DATA.SAFE_HUB_ID||"hanh-tran-bien-gioi";
var subId=String(targetSubZoneId||"").trim();
var z=subId&&typeof global.PIXEL_MAP_DATA.getTownSubZone==="function"?global.PIXEL_MAP_DATA.getTownSubZone(subId):null;
if(!z){
subId="";
z=global.PIXEL_MAP_DATA.SAFE_HUB_MAP||global.PIXEL_MAP_DATA.getZone(safeId);
}
if(!z)return false;
st.outerPos={cx:0,cy:0};
st.pixelMapSafeHub=true;
st.activeSubZoneId=subId;
if(subId){
if(!st.townState||typeof st.townState!=="object")st.townState={dayKey:"",dailyStockUsed:{},buybackUsed:0,tavernRestUsed:0,tavernMealUsed:0,homeBedRestUsed:0,visitedSubZones:[],housing:{ownedTier:0,rentedTier:0,rentedUntil:0},npcAffinity:{},activeQuests:[],completedDailyIds:[]};
if(!Array.isArray(st.townState.visitedSubZones))st.townState.visitedSubZones=[];
if(st.townState.visitedSubZones.indexOf(subId)<0)st.townState.visitedSubZones.push(subId);
}
rt.outerCoordKey="0,0";
rt.inSafeHub=true;
rt.activeMapId=z.id;
rt.zone=z;
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
clearStepFxBuffer();closeLanternTiming();rt.lanternRevealTimer=0;
rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
var sp=global.PIXEL_MAP_ENGINE.getSpawnPos(z);
if(returnPos&&returnPos.nx!=null&&returnPos.ny!=null&&z.worldSize){
var hit=global.PIXEL_MAP_ENGINE.HITBOX||{w:18,h:16,ox:7,oy:12};
var rpx=Math.round(Number(returnPos.nx)*z.worldSize.w-(hit.ox+hit.w*0.5));
var rpy=Math.round(Number(returnPos.ny)*z.worldSize.h-(hit.oy+hit.h*0.5));
if(global.PIXEL_MAP_ENGINE.canOccupy(z,rpx,rpy)){
sp={zoneId:z.id,x:rpx,y:rpy,facing:returnPos.facing||"down",layoutVersion:z.layoutVersion||1};
}
}
rt.pos=sp;
st.pixelMapPos={zoneId:z.id,x:Math.round(rt.pos.x),y:Math.round(rt.pos.y),facing:rt.pos.facing,layoutVersion:z.layoutVersion||1};
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone&&rt.zone.isLayered));
closeMapDrawer();
saveSt(st);
return true;
}
function enterTownSubZone(targetSubZoneId,returnPos,opts){
var st=getSt();
if(!st)return false;
opts=opts||{};
if(opts.instant){
rt.pendingTransition=null;
rt.fadePhase="";
rt.fadeAlpha=0;
var ok=applyTownSubZoneSwitch(st,targetSubZoneId,returnPos);
if(ok&&rt.mounted){renderFrame(st,false,0);updateHud(st,"");pushHudSnapshot(st,0);startLoop();}
return ok;
}
if(rt.pendingTransition)return false;
rt.pendingTransition={isTownSubZone:true,targetSubZoneId:String(targetSubZoneId||""),returnPos:returnPos||null};
rt.fadePhase="out";
rt.fadeAlpha=Math.max(rt.fadeAlpha||0,0.02);
rt.tapTarget=null;
startLoop();
return true;
}
function travelToCoord(cx,cy,opts){
var st=getSt();
if(!st)return false;
var gen=global.OUTER_RING_GEN;
if(gen&&typeof gen.isInBounds==="function"&&!gen.isInBounds(cx,cy))return false;
opts=opts||{};
if(opts.instant){
rt.pendingTransition=null;
rt.fadePhase="";
rt.fadeAlpha=0;
var ok=applyCoordSwitch(st,cx,cy,opts.entryDir||null);
if(ok&&rt.mounted){renderFrame(st,false,0);updateHud(st,"");pushHudSnapshot(st,0);startLoop();}
return ok;
}
if(rt.pendingTransition)return false;
rt.pendingTransition={cx:cx,cy:cy,entryDir:opts.entryDir||null};
rt.fadePhase="out";
rt.fadeAlpha=Math.max(rt.fadeAlpha||0,0.02);
rt.tapTarget=null;
startLoop();
return true;
}
function stepTransition(dt,st){
if(!rt.fadePhase)return false;
var halfSec=(((global.OUTER_RING_DATA&&global.OUTER_RING_DATA.RING_CONFIG&&global.OUTER_RING_DATA.RING_CONFIG.transitionMs)||180)/1000)*0.5;
var rate=halfSec>0?(1/halfSec):10;
if(rt.fadePhase==="out"){
rt.fadeAlpha=Math.min(1,rt.fadeAlpha+dt*rate);
if(rt.fadeAlpha>=1){
if(rt.pendingTransition){
var pt=rt.pendingTransition;rt.pendingTransition=null;
if(pt.isTownSubZone)applyTownSubZoneSwitch(st,pt.targetSubZoneId,pt.returnPos);
else applyCoordSwitch(st,pt.cx,pt.cy,pt.entryDir);
}
rt.fadePhase="in";
}
return true;
}
if(rt.fadePhase==="in"){
rt.fadeAlpha=Math.max(0,rt.fadeAlpha-dt*rate);
if(rt.fadeAlpha<=0){rt.fadeAlpha=0;rt.fadePhase="";}
return true;
}
return false;
}
function closeLinhDiDialog(){
if(rt.linhDiModal&&rt.linhDiModal.parentNode)rt.linhDiModal.parentNode.removeChild(rt.linhDiModal);
rt.linhDiModal=null;rt.linhDiNode=null;
}
function openLinhDiDialog(node,z,st){
if(!node||!rt.stage||typeof document==="undefined")return false;
closeLinhDiDialog();
clearKeys();
rt.linhDiNode=node;
var box=document.createElement("div");
box.className="hv-linhdi-modal";
box.setAttribute("role","dialog");
box.setAttribute("aria-label","Hiện tượng Linh Dị");
var coordTxt=z&&z.outerCoord?("["+z.outerCoord.cx+", "+z.outerCoord.cy+"]"):"";
var resolvedDef=global.LINH_DI_DATA&&typeof global.LINH_DI_DATA.resolveLinhDiForNode==="function"
  ?global.LINH_DI_DATA.resolveLinhDiForNode(node,z&&z.biomeId):null;
var titleTxt=(resolvedDef&&resolvedDef.name)||node.name||"Dị Tượng Vô Danh";
var descTxt=(resolvedDef&&resolvedDef.loreLine)||"Khí tức âm trầm rỉ ra từ vết nứt sương mù. Đối diện để khảo sát quy luật hoặc phong ấn.";
box.innerHTML="<div class=\"hv-linhdi-card\">"+
"<div class=\"hv-linhdi-head\"><span class=\"hv-linhdi-tag\">HIỆN TƯỢNG LINH DỊ</span><span class=\"hv-linhdi-coord\">"+coordTxt+"</span></div>"+
"<h3 class=\"hv-linhdi-title\"></h3>"+
"<p class=\"hv-linhdi-desc\"></p>"+
"<div class=\"hv-linhdi-actions\">"+
"<button type=\"button\" class=\"hv-linhdi-btn is-primary\" data-ld-act=\"inspect\">Đối diện / Khảo sát</button>"+
"<button type=\"button\" class=\"hv-linhdi-btn\" data-ld-act=\"retreat\">Rút lui</button>"+
"</div></div>";
box.querySelector(".hv-linhdi-title").textContent=titleTxt;
box.querySelector(".hv-linhdi-desc").textContent=descTxt;
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
box.addEventListener("click",function(ev){
ev.stopPropagation();
var btn=ev.target&&ev.target.closest?ev.target.closest("[data-ld-act]"):null;
if(!btn)return;
var act=btn.getAttribute("data-ld-act");
if(act==="inspect"){
closeLinhDiDialog();
if(typeof global.onLinhDiEncounter==="function"){
global.onLinhDiEncounter({node:node,chunk:z&&z.chunkData||null,biomeId:z&&z.biomeId||"",state:st});
}
}else if(act==="retreat"){
var log2=getLog();
if(typeof log2==="function")log2("[Linh Dị] Tạm rút lui khỏi «"+titleTxt+"».");
closeLinhDiDialog();
}
});
rt.stage.appendChild(box);
rt.linhDiModal=box;
return true;
}
function cancelDomainIntroFx(){
rt.domainFxToken=(Number(rt.domainFxToken)||0)+1;
rt.domainFxLocked=false;
if(rt.domainFxTimeout){clearTimeout(rt.domainFxTimeout);rt.domainFxTimeout=null;}
var qno=(typeof QUY_NHAN_OVERLAY!=="undefined"&&QUY_NHAN_OVERLAY)||(global&&global.QUY_NHAN_OVERLAY);
if(qno){
if(typeof qno.forceStop==="function")qno.forceStop();
else if(typeof qno.hide==="function")qno.hide();
}
var qnf=(typeof QUY_NHAN_FX!=="undefined"&&QUY_NHAN_FX)||(global&&global.QUY_NHAN_FX);
if(qnf&&typeof qnf.stop==="function")qnf.stop();
}
function syncDomainExitButton(st){
if(!rt.domainExitBtn)return;
var inDom=Boolean(st&&st.activeDomain&&st.activeDomain.domainId&&rt.zone&&rt.zone.isSpecialDomain);
rt.domainExitBtn.hidden=!inDom;
}
function enterSpecialDomain(domainId){
var st=getSt();
if(!st||st.isDead||Number(st.hp)<=0)return false;
if(!global.DOMAIN_MAP_DATA||!global.PIXEL_MAP_DATA||typeof global.PIXEL_MAP_DATA.getSpecialDomainZone!=="function")return false;
var domDef=global.DOMAIN_MAP_DATA.getDomainMapById(domainId);
if(!domDef)return false;
var domZone=global.PIXEL_MAP_DATA.getSpecialDomainZone(domDef.id);
if(!domZone)return false;
cancelDomainIntroFx();
closeLinhDiDialog();
closeMapDrawer();
clearKeys();
var retCoord=(st.activeDomain&&st.activeDomain.returnCoord)
  ||(st.outerPos&&Number.isFinite(Number(st.outerPos.cx))&&Number.isFinite(Number(st.outerPos.cy))?{cx:Math.trunc(Number(st.outerPos.cx)),cy:Math.trunc(Number(st.outerPos.cy))}:null)
  ||{cx:domDef.portalCoord.cx,cy:domDef.portalCoord.cy};
st.activeDomain={domainId:domDef.id,returnCoord:{cx:retCoord.cx,cy:retCoord.cy},enteredAt:Date.now()};
st.pixelMapSafeHub=false;
rt.inSafeHub=false;
rt.activeMapId=domZone.id;
rt.zone=domZone;
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
clearStepFxBuffer();
closeLanternTiming();
rt.lanternRevealTimer=0;
rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
rt.domainParticles=[];rt._domainParticleId=null;
rt.pos=global.PIXEL_MAP_ENGINE.getSpawnPos(domZone);
st.pixelMapPos={zoneId:domZone.id,x:Math.round(rt.pos.x),y:Math.round(rt.pos.y),facing:rt.pos.facing,layoutVersion:1};
if(rt.canvas)rt.canvas.classList.toggle("is-layered",true);
syncDomainExitButton(st);
var log=getLog();
if(typeof log==="function")log("◈ [Bí Cảnh] Bước vào «"+domDef.name+"» — "+domDef.subtitle+".");
saveSt(st);
if(rt.mounted){renderFrame(st,false,0);updateHud(st,"");pushHudSnapshot(st,0);startLoop();}
return true;
}
function exitSpecialDomain(opts){
var st=getSt();
cancelDomainIntroFx();
closeLinhDiDialog();
rt.domainParticles=[];
rt._domainParticleId=null;
if(typeof global.closeLinhDiEncounter==="function")global.closeLinhDiEncounter({silent:true});
if(!st)return false;
var ret=(st.activeDomain&&st.activeDomain.returnCoord)||(st.outerPos)||{cx:0,cy:0};
var cx=Number.isFinite(Number(ret.cx))?Math.trunc(Number(ret.cx)):0;
var cy=Number.isFinite(Number(ret.cy))?Math.trunc(Number(ret.cy)):0;
st.activeDomain=null;
syncDomainExitButton(st);
var ok=applyCoordSwitch(st,cx,cy,null);
if(!(opts&&opts.silent)){
var log=getLog();
if(typeof log==="function")log("↩ [Bí Cảnh] Đã rời khỏi Bí Cảnh, trở lại Vòng Ngoài ["+cx+", "+cy+"].");
}
if(ok&&rt.mounted){renderFrame(st,false,0);updateHud(st,"");pushHudSnapshot(st,0);startLoop();}
return ok;
}
function openDomainPortalDialog(ent,z,st){
if(!ent||!rt.stage||typeof document==="undefined")return false;
var domDef=global.DOMAIN_MAP_DATA&&global.DOMAIN_MAP_DATA.getDomainMapById(ent.domainId);
if(!domDef)return false;
closeLinhDiDialog();
clearKeys();
rt.linhDiNode=ent;
var box=document.createElement("div");
box.className="hv-linhdi-modal";
box.setAttribute("role","dialog");
box.setAttribute("aria-label","Cổng Bí Cảnh");
var coordTxt="["+domDef.portalCoord.cx+", "+domDef.portalCoord.cy+"]";
var pStatus=(global.DOMAIN_MAP_DATA&&typeof global.DOMAIN_MAP_DATA.getDomainPortalStatus==="function")
  ?global.DOMAIN_MAP_DATA.getDomainPortalStatus(domDef.id,st&&st.clearedChunks)
  :{sealed:Boolean(st&&st.clearedChunks&&(st.clearedChunks["domain_portal:"+domDef.id]===true||Number(st.clearedChunks["domain_portal:"+domDef.id]||0)>Date.now())),tagLabel:"Bí Cảnh — Chưa Phong Ấn",actionLabel:"Bước vào Bí Cảnh"};
box.dataset.portalSealed=pStatus.sealed?"1":"0";
box.innerHTML="<div class=\"hv-linhdi-card\">"+
"<div class=\"hv-linhdi-head\"><span class=\"hv-linhdi-tag\">"+pStatus.tagLabel+"</span><span class=\"hv-linhdi-coord\">"+coordTxt+"</span></div>"+
"<h3 class=\"hv-linhdi-title\"></h3>"+
"<p class=\"hv-linhdi-desc\"></p>"+
"<div class=\"hv-linhdi-actions\">"+
"<button type=\"button\" class=\"hv-linhdi-btn is-primary\" data-dom-act=\"enter\">"+pStatus.actionLabel+"</button>"+
"<button type=\"button\" class=\"hv-linhdi-btn\" data-dom-act=\"close\">Tạm lùi</button>"+
"</div></div>";
box.querySelector(".hv-linhdi-title").textContent=domDef.name;
box.querySelector(".hv-linhdi-desc").textContent=domDef.portalWarning||domDef.loreDesc;
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
box.addEventListener("click",function(ev){
ev.stopPropagation();
var btn=ev.target&&ev.target.closest?ev.target.closest("[data-dom-act]"):null;
if(!btn)return;
var act=btn.getAttribute("data-dom-act");
closeLinhDiDialog();
if(act==="enter")enterSpecialDomain(domDef.id);
});
rt.stage.appendChild(box);
rt.linhDiModal=box;
return true;
}
function openDomainClueDialog(ent,z,st){
if(!ent||!rt.stage||typeof document==="undefined")return false;
closeLinhDiDialog();
clearKeys();
var domId=ent.domainId||(z&&z.domainId)||"";
if(st&&domId){
if(!st.domainCluesSeen||typeof st.domainCluesSeen!=="object")st.domainCluesSeen={};
if(!Array.isArray(st.domainCluesSeen[domId]))st.domainCluesSeen[domId]=[];
if(st.domainCluesSeen[domId].indexOf(ent.id)===-1){
st.domainCluesSeen[domId].push(ent.id);
saveSt(st);
}
}
var log=getLog();
if(typeof log==="function")log("◈ [Manh Mối Bí Cảnh] "+ent.name+": "+(ent.text||""));
var box=document.createElement("div");
box.className="hv-linhdi-modal";
box.setAttribute("role","dialog");
box.setAttribute("aria-label","Manh mối Bí Cảnh");
box.innerHTML="<div class=\"hv-linhdi-card\">"+
"<div class=\"hv-linhdi-head\"><span class=\"hv-linhdi-tag\">MANH MỐI BÍ CẢNH</span><span class=\"hv-linhdi-coord\">"+(z&&z.name?z.name:"")+"</span></div>"+
"<h3 class=\"hv-linhdi-title\"></h3>"+
"<p class=\"hv-linhdi-desc\"></p>"+
"<div class=\"hv-linhdi-actions\">"+
"<button type=\"button\" class=\"hv-linhdi-btn is-primary\" data-clue-act=\"close\">Đã ghi nhớ</button>"+
"</div></div>";
box.querySelector(".hv-linhdi-title").textContent=ent.name||"Dấu vết lạ";
box.querySelector(".hv-linhdi-desc").textContent=ent.text||"";
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
box.addEventListener("click",function(ev){
ev.stopPropagation();
var btn=ev.target&&ev.target.closest?ev.target.closest("[data-clue-act]"):null;
if(btn)closeLinhDiDialog();
});
rt.stage.appendChild(box);
rt.linhDiModal=box;
return true;
}
function triggerDomainEntity(ent,z,st){
if(!ent||!st||st.isDead||Number(st.hp)<=0)return false;
if(rt.domainFxLocked)return false;
var domId=ent.domainId||(z&&z.domainId)||(st.activeDomain&&st.activeDomain.domainId)||null;
var retCoord=(st.activeDomain&&st.activeDomain.returnCoord)||(z&&z.outerCoord)||null;
var openCombat=function(){
if(typeof global.onLinhDiEncounter==="function"){
global.onLinhDiEncounter(ent.ghostId,{fromDomainId:domId,returnCoord:retCoord,node:ent,state:st});
}
};
// Riêng Bạch Cốt Thụ (Quỷ Nhãn): tái sử dụng đúng màn xuất hiện sẵn (QUY_NHAN_OVERLAY + QUY_NHAN_FX), KHÔNG tạo màn thứ 2
if(domId==="bach-cot-thu"&&ent.ghostId==="quy-nhan"){
var seenArr=(st.domainCluesSeen&&Array.isArray(st.domainCluesSeen["bach-cot-thu"]))?st.domainCluesSeen["bach-cot-thu"]:[];
var alreadySeen=QUY_NHAN_INTRO_FIRST_TIME_ONLY&&seenArr.indexOf("intro_seen")!==-1;
if(alreadySeen){
openCombat();
return true;
}
rt.domainFxLocked=true;
clearKeys();
var token=++rt.domainFxToken;
var markIntroSeen=function(){
if(!st.domainCluesSeen||typeof st.domainCluesSeen!=="object")st.domainCluesSeen={};
if(!Array.isArray(st.domainCluesSeen["bach-cot-thu"]))st.domainCluesSeen["bach-cot-thu"]=[];
if(st.domainCluesSeen["bach-cot-thu"].indexOf("intro_seen")===-1){
st.domainCluesSeen["bach-cot-thu"].push("intro_seen");
}
saveSt(st);
};
var finishIntro=function(fallbackWarn){
if(rt.domainFxTimeout){clearTimeout(rt.domainFxTimeout);rt.domainFxTimeout=null;}
if(token!==rt.domainFxToken)return;
rt.domainFxLocked=false;
var curSt=getSt();
if(!curSt||curSt.isDead||Number(curSt.hp)<=0||!curSt.activeDomain||curSt.activeDomain.domainId!=="bach-cot-thu")return;
if(fallbackWarn){
var lg=getLog();
if(typeof lg==="function")lg("⚠ [Quỷ Nhãn] "+fallbackWarn);
}else{
markIntroSeen();
}
var qno=(typeof QUY_NHAN_OVERLAY!=="undefined"&&QUY_NHAN_OVERLAY)||(global&&global.QUY_NHAN_OVERLAY);
if(qno&&typeof qno.forceStop==="function")qno.forceStop();
if(rt.mounted)startLoop();
openCombat();
};
var runLoadedOverlay=function(){
if(token!==rt.domainFxToken)return;
if(rt.domainFxTimeout){clearTimeout(rt.domainFxTimeout);rt.domainFxTimeout=null;}
var qno=(typeof QUY_NHAN_OVERLAY!=="undefined"&&QUY_NHAN_OVERLAY)||(global&&global.QUY_NHAN_OVERLAY);
if(qno&&typeof qno.playIntro==="function"){
qno.playIntro("bach-cot-thu-quy-nhan",function(){finishIntro("");});
}else{
finishIntro("Không tìm thấy QUY_NHAN_OVERLAY — chuyển thẳng vào đối diện Quỷ Nhãn.");
}
};
var qnoNow=(typeof QUY_NHAN_OVERLAY!=="undefined"&&QUY_NHAN_OVERLAY)||(global&&global.QUY_NHAN_OVERLAY);
if(qnoNow&&typeof qnoNow.playIntro==="function"){
runLoadedOverlay();
return true;
}
if(typeof global.loadFxScriptsOnce==="function"&&global.HV_FX_SCRIPTS&&Array.isArray(global.HV_FX_SCRIPTS.QUY_NHAN)){
rt.domainFxTimeout=setTimeout(function(){
finishIntro("Quá thời gian nạp hiệu ứng Quỷ Nhãn (3s) — mở thẳng đối diện.");
},3000);
global.loadFxScriptsOnce(global.HV_FX_SCRIPTS.QUY_NHAN)
  .then(function(){runLoadedOverlay();})
  .catch(function(){finishIntro("Không nạp được hiệu ứng Quỷ Nhãn — mở thẳng đối diện.");});
return true;
}
finishIntro("Thiếu bộ nạp hiệu ứng Quỷ Nhãn — mở thẳng đối diện.");
return true;
}
openCombat();
return true;
}
function pushHudSnapshot(st,dt){
var c=global.HUD2D_CONTROLLER;if(!c||!st||typeof c.flush!=="function")return;
var f=rt.pos&&rt.pos.facing,deg=f==="right"?90:f==="down"?180:f==="left"?270:0;
var decay=0;try{if(typeof WORLD_DECAY!=="undefined"&&WORLD_DECAY.isHacTrieuActive(st))decay=1;else if(typeof WORLD_DECAY!=="undefined"&&typeof WORLD_DECAY.getDecay==="function"){var wd=Number(WORLD_DECAY.getDecay());if(Number.isFinite(wd)&&wd>0)decay=Math.max(0,Math.min(1,wd/100));}}catch(e){}
if(decay===0&&Number.isFinite(Number(st.worldDecay)))decay=Math.max(0,Math.min(1,Number(st.worldDecay)/100));
var maxSan=Number(st.maxSanity);if(!Number.isFinite(maxSan)||maxSan<=0)maxSan=100;
var san=Number(st.sanity);if(!Number.isFinite(san))san=maxSan;
var mindPct=Math.max(0,Math.min(100,(Math.max(0,san)/maxSan)*100));
var w=[];
if(typeof WEATHER_SYSTEM!=="undefined"&&typeof WEATHER_SYSTEM.getCurrent==="function"){
try{var cw=WEATHER_SYSTEM.getCurrent(st);if(cw&&cw.id)w=[{id:cw.id,rawId:cw.id,name:cw.name||cw.id,turnsLeft:Number(cw.turnsLeft)||0}];}catch(e){}
}else if(st.weather&&st.weather.id){
var wid=String(st.weather.id);
w=[{id:wid,rawId:wid,name:st.weather.name||wid,turnsLeft:Number(st.weather.turnsLeft)||0}];
}
var charName=String((st.cloudMeta&&st.cloudMeta.daoHao)||st.daoHao||(typeof CLOUD_SERVICE!=="undefined"&&CLOUD_SERVICE._profile&&CLOUD_SERVICE._profile.dao_hao)||"").trim();
if(!charName)charName=typeof getDisplayCharacterName==="function"?getDisplayCharacterName(st):(st.characterName||"Vô Danh Đạo Nhân");
var oCoord=(rt.zone&&rt.zone.outerCoord)||(st.outerPos)||{cx:0,cy:0};
var zName=(rt.zone&&rt.zone.name)||"";
c.flush({hp:Number(st.hp)||0,maxHp:Number(st.maxHp)||100,mind:mindPct,decayRatio:decay,ghostTaint:Number(st.ghostTaint)||0,mutTaint:Number(st.mutTaint)||0,compassDeg:deg,weatherList:w,charName:charName,outerCoord:{cx:oCoord.cx,cy:oCoord.cy},zoneName:zName},dt);
}
function stopLoop(){if(rt.rafId!=null&&typeof cancelAnimationFrame==="function"){cancelAnimationFrame(rt.rafId);rt.rafId=null;}rt.lastMs=0;}
function isStagePaneHidden(){
var pane=document.getElementById("pane-stage");
if(!pane)return false;
if(!pane.classList.contains("is-open"))return true;
if(typeof getComputedStyle==="function"&&getComputedStyle(pane).display==="none")return true;
return false;
}
function checkPendingWildMobClear(st){
var eng=global.PIXEL_MAP_ENGINE;
if(!st||!eng||typeof eng.getPendingWildMob!=="function")return;
var p=eng.getPendingWildMob();
if(!p)return;
if(st.currentFoe&&Number(st.currentFoe.hp||0)>0)return;
if(st.activeScenario)return;
if(p.victory===true&&!st.isDead&&Number(st.hp||0)>0){
if(!st.clearedChunks||typeof st.clearedChunks!=="object")st.clearedChunks={};
st.clearedChunks[p.id]=Date.now()+(Number(p.ttlSec)||900)*1000;
if(global.TOWN_SYSTEM&&typeof global.TOWN_SYSTEM.recordWildClearForQuests==="function")global.TOWN_SYSTEM.recordWildClearForQuests(st);
saveSt(st);
}
if(typeof eng.clearPendingWildMob==="function")eng.clearPendingWildMob();
}
function tick(now){
if(!rt.mounted||document.hidden){stopLoop();return;}
if(isStagePaneHidden()){stopLoop();return;}
var dt=rt.lastMs>0?Math.min(RENDER_MOTION_CONFIG.MAX_DT,Math.max(0,(now-rt.lastMs)/1000)):0;rt.lastMs=now;rt.elapsed+=dt;
if(rt.attackTimer>0)rt.attackTimer=Math.max(0,rt.attackTimer-dt);
if(rt.edgeBlockedTimer>0)rt.edgeBlockedTimer=Math.max(0,rt.edgeBlockedTimer-dt);
if(rt.lanternRevealTimer>0)rt.lanternRevealTimer=Math.max(0,rt.lanternRevealTimer-dt);
var st=getSt();syncZone(st);
checkPendingWildMobClear(st);
var transitioning=stepTransition(dt,st);
var res=transitioning?{moved:false,lockedReason:"",interacted:false,speedRatio:0}:global.PIXEL_MAP_ENGINE.step(rt,st,dt,getDir(),getLog());
if(rt.zone&&rt.zone.isSubZone&&global.TOWN_SYSTEM&&typeof global.TOWN_SYSTEM.updateNpcPatrol==="function"){
var townDlgOpen=Boolean((global.TOWN_UI&&typeof global.TOWN_UI.isOpen==="function"&&global.TOWN_UI.isOpen())||(global.BREWING_UI&&typeof global.BREWING_UI.isOpen==="function"&&global.BREWING_UI.isOpen()));
global.TOWN_SYSTEM.updateNpcPatrol(dt,rt.zone,rt.pos,townDlgOpen||Boolean(res.lockedReason));
}
if(res.portalTransition){
var pt=res.portalTransition;
if(pt.targetSubZoneId){enterTownSubZone(pt.targetSubZoneId,pt.returnPos||null);}
else if(Number.isFinite(Number(pt.toCx))&&Number.isFinite(Number(pt.toCy))){travelToCoord(Number(pt.toCx),Number(pt.toCy),{entryDir:pt.entryDir||null});}
else if(pt.targetZoneId){setZone(pt.targetZoneId);}
else if(pt.action==="zone_list"){global.PIXEL_MAP_ENGINE.interact({id:pt.id||"city_gate",kind:"city_gate",name:pt.label||(pt.id==="city_gate"?"Cổng Thành":"Cổng Dịch Chuyển")},rt.zone,st,getLog());syncMapDrawerState();}
}else if(res.edgeTransition){
travelToCoord(res.edgeTransition.toCx,res.edgeTransition.toCy,{entryDir:res.edgeTransition.dir});
}else if(res.edgeBlocked&&rt.edgeBlockedTimer<=0){
rt.edgeBlockedTimer=1.8;
if(rt.hintEl)rt.hintEl.textContent="Sương Hư Vô chặn lối";
showWildToast("Sương Hư Vô chặn lối");
}
var srTick=Math.max(0,Math.min(1,Number(rt.speedRatio)||0));
if(res.moved&&srTick>=RENDER_MOTION_CONFIG.IDLE_SPEED_EPS)rt.walkTime=(rt.walkTime||0)+dt*Math.max(0.45,srTick);
else if(!res.moved&&srTick<RENDER_MOTION_CONFIG.IDLE_SPEED_EPS)rt.walkTime=0;
updatePlayerAnim(dt,res.moved);
// Lô 9G.3: Cập nhật ring buffer dấu chân/gợn nước, hồi Minh Tâm khi trú mưa dưới mái miếu đổ & thanh nhịp Dẫn Hồn Đăng
if(!res.lockedReason&&!transitioning&&rt.zone&&rt.zone.isWildChunk&&!rt.zone.isSpecialDomain){
var curW=rt.currentWeather||resolveOuterWeather(rt.zone,st);
stepWildStepFx(rt.zone,rt.pos,curW,res.moved,dt);
stepLanternTiming(dt,st);
if(global.PIXEL_MAP_ENGINE&&typeof global.PIXEL_MAP_ENGINE.isShelteredUnderShrine==="function"&&!global.PIXEL_MAP_ENGINE.isHudOverlayOpen()){
var sh=global.PIXEL_MAP_ENGINE.isShelteredUnderShrine(rt.zone,rt.pos,curW);
rt.shelterState=sh;
if(sh.sheltered&&dt>0&&st&&!st.isDead&&Number(st.hp||0)>0){
var maxSan=Math.max(1,Number(st.maxSanity)||100);
var curSan=Number(st.sanity);if(!Number.isFinite(curSan))curSan=maxSan;
if(curSan<maxSan){
st.sanity=Math.min(maxSan,curSan+dt*2.4);
rt.shelterSaveAcc=(rt.shelterSaveAcc||0)+dt;
if(rt.shelterSaveAcc>=1.8){rt.shelterSaveAcc=0;saveSt(st);}
}
}
}
}
renderFrame(st,res.moved,dt);updateHud(st,res.lockedReason);pushHudSnapshot(st,dt);
var ms=Date.now();
if(res.moved&&ms-rt.lastSaveAt>1800){saveSt(st);rt.lastSaveAt=ms;}else if(rt.wasMoving&&!res.moved){saveSt(st);rt.lastSaveAt=ms;}rt.wasMoving=res.moved;
if(res.lockedReason){resetStick();stopLoop();return;}
rt.rafId=requestAnimationFrame(tick);
}
function startLoop(){if(rt.rafId==null&&rt.mounted&&!document.hidden&&typeof requestAnimationFrame==="function"){rt.lastMs=0;rt.rafId=requestAnimationFrame(tick);}}
function syncZone(st){
if(!st)return;
if(st.isDead||Number(st.hp)<=0)cancelDomainIntroFx();
if(st.activeDomain&&st.activeDomain.domainId&&global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.getSpecialDomainZone==="function"){
var wantDomId="domain:"+st.activeDomain.domainId;
if(!rt.zone||rt.zone.id!==wantDomId){
var dz=global.PIXEL_MAP_DATA.getSpecialDomainZone(st.activeDomain.domainId);
if(dz){
rt.inSafeHub=false;
rt.activeMapId=dz.id;
rt.zone=dz;
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
clearStepFxBuffer();closeLanternTiming();rt.lanternRevealTimer=0;
rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
rt.domainParticles=[];rt._domainParticleId=null;
resetWeatherPool();closeWeatherTip();
rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);
if(rt.canvas)rt.canvas.classList.toggle("is-layered",true);
syncDomainExitButton(st);
return;
}else{
st.activeDomain=null;
}
}else{
if(!rt.pos){rt.camSnap=true;rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}
syncDomainExitButton(st);
return;
}
}
syncDomainExitButton(st);
// Gói 4.1: Kiểm tra Sub-zone Khu Sau Trấn (chỉ hiệu lực khi ở hub 0,0)
var wantSubId=(global.TOWN_SYSTEM&&typeof global.TOWN_SYSTEM.resolveActiveSubZoneId==="function")
  ?global.TOWN_SYSTEM.resolveActiveSubZoneId(st):"";
if(wantSubId&&global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.getTownSubZone==="function"){
  if(!rt.zone||rt.zone.id!==wantSubId){
    var sz=global.PIXEL_MAP_DATA.getTownSubZone(wantSubId);
    if(sz){
      rt.inSafeHub=true;
      rt.activeMapId=sz.id;
      rt.zone=sz;
      rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
      clearStepFxBuffer();closeLanternTiming();rt.lanternRevealTimer=0;
      rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;
      rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);
      if(rt.canvas)rt.canvas.classList.toggle("is-layered",true);
      return;
    }
  }else{
    if(!rt.pos){rt.camSnap=true;rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}
    return;
  }
}else if(st.activeSubZoneId&&!wantSubId){
  st.activeSubZoneId="";
}
var safeId=(global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi";
var cur=typeof global.getCurrentMapZone==="function"?global.getCurrentMapZone(st):null;
var gameZid=cur&&cur.id?cur.id:"vong-the-bien-gioi";
var rd=global.OUTER_RING_DATA;
var hasOuter=Boolean(rd&&global.OUTER_RING_GEN&&global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.getChunkZone==="function");
if(!rt.activeMapId){
rt.lastGameZoneId=gameZid;
if(hasOuter&&st.outerPos&&Number.isFinite(Number(st.outerPos.cx))&&Number.isFinite(Number(st.outerPos.cy))){
var ocx=Math.trunc(Number(st.outerPos.cx)),ocy=Math.trunc(Number(st.outerPos.cy));
var oz=global.PIXEL_MAP_DATA.getChunkZone(Number(st.worldSeed)||1,ocx,ocy);
if(oz){
rt.outerCoordKey=ocx+","+ocy;
rt.inSafeHub=oz.id===safeId;
rt.activeMapId=oz.id;
rt.zone=oz;
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();
rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);
recordDiscoveredCoord(st,ocx,ocy);
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone&&rt.zone.isLayered));
return;
}
}
var wantSafe=st.pixelMapSafeHub===true||(st.pixelMapSafeHub!==false&&(!st.pixelMapPos||!st.pixelMapPos.zoneId||st.pixelMapPos.zoneId===safeId));
rt.inSafeHub=wantSafe;
rt.activeMapId=wantSafe?safeId:gameZid;
}else if(gameZid!==rt.lastGameZoneId){
rt.lastGameZoneId=gameZid;
rt.inSafeHub=false;
st.pixelMapSafeHub=false;
rt.activeMapId=gameZid;
if(hasOuter&&rd&&typeof rd.getLandmarkByZoneId==="function"){
var lm=rd.getLandmarkByZoneId(gameZid);
if(lm){st.outerPos={cx:lm.cx,cy:lm.cy};rt.outerCoordKey=lm.cx+","+lm.cy;recordDiscoveredCoord(st,lm.cx,lm.cy);}
}
closeMapDrawer();
}
var zid=rt.inSafeHub?safeId:(rt.activeMapId||gameZid);
if(!rt.zone||rt.zone.id!==zid){
if(hasOuter&&st.outerPos){
var zc=global.PIXEL_MAP_DATA.getChunkZone(Number(st.worldSeed)||1,st.outerPos.cx,st.outerPos.cy);
rt.zone=(zc&&zc.id===zid)?zc:global.PIXEL_MAP_DATA.getZone(zid);
}else{
rt.zone=global.PIXEL_MAP_DATA.getZone(zid);
}
rt.trail=[];rt.dustPool=[];rt.tapTarget=null;rt.camSnap=true;resetRendererMotion();rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);
}else if(!rt.pos){rt.camSnap=true;rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone&&rt.zone.isLayered));
}
function ensureDrawerCloseButtons(){
var mapBody=document.getElementById("map-zone-collapsible-body");
if(mapBody){
mapBody.classList.add("is-collapsed");
var head=mapBody.querySelector(".hv-drawer-head");
if(!head){
head=document.createElement("div");
head.className="hv-drawer-head";
var title=document.createElement("span");
title.className="hv-drawer-title";
title.textContent="Bản Đồ Khu Vực • Chọn Ải";
head.appendChild(title);
var oldMb=mapBody.querySelector("#hv-drawer-close-map");
if(oldMb)head.appendChild(oldMb);
mapBody.insertBefore(head,mapBody.firstChild);
}
if(!head.querySelector("#hv-drawer-close-map")){
var mb=document.createElement("button");
mb.type="button";mb.id="hv-drawer-close-map";mb.className="hv-drawer-close hv-drawer-close-inline";mb.setAttribute("aria-label","Đóng danh sách khu vực");mb.textContent="✕";
head.appendChild(mb);
listen(mb,"click",function(){closeMapDrawer();});
}
if(typeof MutationObserver!=="undefined"){
disconnectMapDrawerObserver();
rt.mapDrawerObs=new MutationObserver(function(){syncMapDrawerState();});
rt.mapDrawerObs.observe(mapBody,{attributes:true,attributeFilter:["class"]});
}
syncMapDrawerState();
}
var evPanel=document.getElementById("event-panel");
if(evPanel&&!evPanel.querySelector("#hv-drawer-close-event")){
var eb=document.createElement("button");
eb.type="button";eb.id="hv-drawer-close-event";eb.className="hv-drawer-close hv-drawer-close-event";eb.setAttribute("aria-label","Ẩn bảng sự kiện về bản đồ");eb.textContent="✕";
evPanel.insertBefore(eb,evPanel.firstChild);
listen(eb,"pointerdown",function(ev){ev.stopPropagation();});
listen(eb,"click",function(){
var st=getSt();
var mg=st&&st.activeMinigame&&typeof st.activeMinigame==="object"?st.activeMinigame:null;
var mgType=mg?String(mg.kind||mg.type||mg.id||""):"";
var loiOpen=Boolean(global.LOI_MINIGAME&&((typeof global.LOI_MINIGAME.isActive==="function"&&global.LOI_MINIGAME.isActive())||(typeof global.LOI_MINIGAME.isPanelOpen==="function"&&global.LOI_MINIGAME.isPanelOpen())));
if(mgType==="mutation_suppression"||mgType==="mutation-suppression"||mgType==="tranh_hon"||mgType==="tran-hon-pha-cam"){
var toast=document.getElementById("nv-feedback-toast");
if(toast){toast.textContent="Không thể bỏ qua biến cố này — hãy chọn 1 phương án!";toast.classList.remove("is-visible");void toast.offsetWidth;toast.classList.add("is-visible");}
return;
}
if(mgType==="leyline_scout"||mgType==="leyline-scout"||loiOpen){
if(mgType==="leyline_scout"||mgType==="leyline-scout"){
st.activeMinigame=null;
if(typeof global.addLog==="function")global.addLog("Rút lui khỏi mạch địa linh.");
}
if(loiOpen&&global.LOI_MINIGAME){
if(typeof global.LOI_MINIGAME.closePanel==="function")global.LOI_MINIGAME.closePanel();
else if(typeof global.LOI_MINIGAME.cancel==="function")global.LOI_MINIGAME.cancel();
}
if(document.body)document.body.classList.remove("hv-event-drawer-open","hv-minigame-open");
if(typeof global.saveGameState==="function"&&st)global.saveGameState(st);
if(typeof global.render==="function")global.render();
return;
}
if(document.body)document.body.classList.remove("hv-event-drawer-open");
});
}
}
function mountDom(){
var panel=document.getElementById("world-map-panel");if(!panel)return false;
var body=document.getElementById("map-zone-collapsible-body");
var w=document.createElement("div");w.id="hv-pm-wrap";w.className="hv-pm-wrap hv-hud2d-on";
w.innerHTML="<div class=\"hv-pm-stage\"><canvas id=\"hv-pm-canvas\" class=\"hv-pm-canvas\" width=\"448\" height=\"288\"></canvas><div id=\"hv-vstick\" class=\"hv-vstick\" hidden><div class=\"hv-vstick-base\"></div><div class=\"hv-vstick-knob\"></div></div><button type=\"button\" id=\"hv-weather-chip\" class=\"hv-weather-chip\" hidden aria-expanded=\"false\" aria-controls=\"hv-weather-tip\"></button><div id=\"hv-weather-tip\" class=\"hv-weather-tip\" role=\"tooltip\" hidden><strong class=\"hv-weather-tip-title\"></strong><p class=\"hv-weather-tip-desc\"></p></div><div id=\"hv-shelter-chip\" class=\"hv-shelter-chip\" hidden>◈ Đang trú mưa</div><div id=\"hv-stealth-bar\" class=\"hv-stealth-bar\" hidden><span id=\"hv-stealth-tag\" class=\"hv-stealth-tag\">Ẩn thân</span><div class=\"hv-stealth-btns\"><button type=\"button\" id=\"hv-btn-slip\" class=\"hv-stealth-btn is-slip\">Lách êm</button><button type=\"button\" id=\"hv-btn-ambush\" class=\"hv-stealth-btn is-ambush\">Đánh úp</button></div></div><div id=\"hv-lantern-timing\" class=\"hv-lantern-timing\" role=\"dialog\" aria-label=\"Thắp Dẫn Hồn Đăng\" hidden><div class=\"hv-lt-head\"><span class=\"hv-lt-title\">🏮 Dẫn Hồn Đăng</span><span id=\"hv-lt-cost\" class=\"hv-lt-cost\">-8 Linh Thạch</span></div><div class=\"hv-lt-track\"><div id=\"hv-lt-zone\" class=\"hv-lt-zone\"></div><div id=\"hv-lt-cursor\" class=\"hv-lt-cursor\"></div></div><div class=\"hv-lt-actions\"><button type=\"button\" id=\"hv-lt-hit\" class=\"hv-lt-btn is-primary\">Châm Lửa (Space)</button><button type=\"button\" id=\"hv-lt-cancel\" class=\"hv-lt-btn\">Hủy</button></div></div><button type=\"button\" id=\"hv-domain-exit-btn\" class=\"hv-domain-exit-btn\" hidden>↩ Rời Bí Cảnh</button><button type=\"button\" id=\"hv-pm-act\" class=\"hv-pm-btn hv-pm-act\" disabled hidden>Chạm Mở</button><div id=\"hv-pm-lock\" class=\"hv-pm-lock\" hidden></div></div><div class=\"hv-pm-bar\"><div class=\"hv-pm-side\"><div id=\"hv-pm-hint\" class=\"hv-pm-hint\">Giữ kéo trái hoặc chạm đất để đi</div></div></div>";
if(body)panel.insertBefore(w,body);else panel.appendChild(w);
rt.wrap=w;rt.stage=w.querySelector(".hv-pm-stage");rt.canvas=w.querySelector("#hv-pm-canvas");rt.ctx=rt.canvas.getContext("2d");rt.lockEl=w.querySelector("#hv-pm-lock");rt.hintEl=w.querySelector("#hv-pm-hint");rt.actBtn=w.querySelector("#hv-pm-act");rt.domainExitBtn=w.querySelector("#hv-domain-exit-btn");rt.weatherChip=w.querySelector("#hv-weather-chip");rt.weatherTip=w.querySelector("#hv-weather-tip");rt.weatherTipOpen=false;rt.shelterChip=w.querySelector("#hv-shelter-chip");rt.stealthBar=w.querySelector("#hv-stealth-bar");rt.stealthTag=w.querySelector("#hv-stealth-tag");rt.slipBtn=w.querySelector("#hv-btn-slip");rt.ambushBtn=w.querySelector("#hv-btn-ambush");rt.lanternBox=w.querySelector("#hv-lantern-timing");rt.lanternZoneEl=w.querySelector("#hv-lt-zone");rt.lanternCursor=w.querySelector("#hv-lt-cursor");rt.lanternCostEl=w.querySelector("#hv-lt-cost");rt.lanternHitBtn=w.querySelector("#hv-lt-hit");rt.lanternCancelBtn=w.querySelector("#hv-lt-cancel");rt.stickEl=w.querySelector("#hv-vstick");rt.stickKnob=w.querySelector(".hv-vstick-knob");resetStick();ensureDrawerCloseButtons();
return true;
}
function clearKeys(){rt.keys={};rt.tapTarget=null;resetStick();}
function getHerbHitRadiusWorld(){
if(!rt.zone||!rt.zone.isLayered||!rt.canvas)return 28;
var r=rt.canvas.getBoundingClientRect();
var tr=getLayeredTransform(rt.zone,r.width||448,r.height||288);
var sc=(tr&&tr.scale>0)?tr.scale:1;
if(global.HERB_SPAWN_SYSTEM&&typeof global.HERB_SPAWN_SYSTEM.computeWorldHitRadius==="function"){
return global.HERB_SPAWN_SYSTEM.computeWorldHitRadius(sc);
}
return Math.max(28,22/sc);
}
function getTapEntityLimit(e){
var base=global.PIXEL_MAP_ENGINE.getEntityRadiusPx(e,rt.zone,28);
if(rt.zone&&rt.zone.isLayered){
return Math.max(base,getHerbHitRadiusWorld());
}
return base;
}
function closeTownNotice(){var n=typeof document!=="undefined"?document.getElementById("hv-town-notice"):null;if(n&&n.parentNode)n.parentNode.removeChild(n);}
function showTownNotice(msg,opts){
if(!msg||typeof document==="undefined")return false;
opts=opts||{};
showWildToast(msg);
if(!rt.stage)return false;
closeTownNotice();
rt.tapTarget=null;
var box=document.createElement("div");
box.id="hv-town-notice";box.className="hv-linhdi-modal hv-town-notice";box.setAttribute("role","alertdialog");
box.style.cssText="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;max-width:86%;padding:12px 14px;background:rgba(20,26,32,.96);border:1px solid #d6ae62;border-radius:8px;color:#efe6d5;text-align:center;font-size:13px;line-height:1.4";
var t=document.createElement("div");t.textContent=msg;box.appendChild(t);
if(opts.reason){var r=document.createElement("div");r.textContent=opts.reason;r.style.cssText="opacity:.75;font-size:11px;margin-top:4px";box.appendChild(r);}
var row=document.createElement("div");row.style.cssText="display:flex;gap:8px;justify-content:center;margin-top:10px";
if(opts.targetSubZoneId){var go=document.createElement("button");go.type="button";go.textContent=opts.actionLabel||"Đi ngay";go.setAttribute("data-town-notice-go","1");go.style.cssText="padding:6px 12px";go.addEventListener("click",function(ev){ev.stopPropagation();closeTownNotice();enterTownSubZone(opts.targetSubZoneId,opts.returnPos||null);});row.appendChild(go);}
var cl=document.createElement("button");cl.type="button";cl.textContent="Đóng";cl.setAttribute("data-town-notice-close","1");cl.style.cssText="padding:6px 12px";cl.addEventListener("click",function(ev){ev.stopPropagation();closeTownNotice();});row.appendChild(cl);
box.appendChild(row);
box.addEventListener("pointerdown",function(ev){ev.stopPropagation();});
rt.stage.appendChild(box);
return true;
}
function triggerTapAt(clientX,clientY,st){
var wpt=screenToWorld(clientX,clientY);if(!wpt)return;
var wx=wpt.x,wy=wpt.y,hit=null,bd=Infinity;
global.PIXEL_MAP_ENGINE.getVisibleEntities(rt.zone,st,rt.pos).forEach(function(e){var c=global.PIXEL_MAP_ENGINE.getEntityCenter(e,rt.zone),lim=getTapEntityLimit(e),d=Math.hypot(c.x-wx,c.y-wy),dp=d-global.PIXEL_MAP_ENGINE.getEntityPriorityBias(e);if(d<=lim&&dp<bd){bd=dp;hit=e;}});
if(hit){var hc=global.PIXEL_MAP_ENGINE.getEntityCenter(hit,rt.zone);rt.tapTarget={x:hc.x,y:hc.y,entityId:hit.id};rt.ripples.push({x:hc.x,y:hc.y,life:1});}
else{rt.tapTarget={x:wx,y:wy,entityId:null};rt.ripples.push({x:wx,y:wy,life:1});}
if(rt.ripples.length>RENDER_MOTION_CONFIG.TAP_RIPPLE_MAX)rt.ripples.shift();
startLoop();
}
function bindAll(){
var DRAG_MIN=10,STICK_R=38,DEADZONE=0.18;
var surface=rt.stage||rt.canvas;
listen(surface,"contextmenu",function(ev){if(ev.target===rt.canvas||ev.target===rt.stage)ev.preventDefault();});
listen(surface,"pointerdown",function(ev){
if(rt.editorView&&rt.editorView.active&&!rt.editorView.playtest)return;
if(ev.target!==rt.canvas&&ev.target!==rt.stage)return;
if(rt.weatherTipOpen)closeWeatherTip();
var st=getSt();if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isLocked(st)||global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return;
var r=surface.getBoundingClientRect();if(!r.width||!r.height)return;
var isLeftHalf=(ev.clientX-r.left)<r.width*0.5;
var wpt=ev.target===rt.canvas?screenToWorld(ev.clientX,ev.clientY):null;
var hitEnt=false;
if(wpt){global.PIXEL_MAP_ENGINE.getVisibleEntities(rt.zone,st,rt.pos).forEach(function(e){var c=global.PIXEL_MAP_ENGINE.getEntityCenter(e,rt.zone),lim=getTapEntityLimit(e);if(Math.hypot(c.x-wpt.x,c.y-wpt.y)<=lim)hitEnt=true;});}
if(isLeftHalf&&!hitEnt){
if(rt.stick&&rt.stick.active)return;
ev.preventDefault();
rt.stick={active:true,pointerId:ev.pointerId,startX:ev.clientX,startY:ev.clientY,vx:0,vy:0,dragging:false};
if(surface.setPointerCapture&&ev.pointerId!=null){try{surface.setPointerCapture(ev.pointerId);}catch(_){}}
}else if(ev.target===rt.canvas){
triggerTapAt(ev.clientX,ev.clientY,st);
}
});
listen(surface,"pointermove",function(ev){
if(!rt.stick||!rt.stick.active||ev.pointerId!==rt.stick.pointerId)return;
var st=getSt();if(!st||global.PIXEL_MAP_ENGINE.isLocked(st)||global.PIXEL_MAP_ENGINE.isHudOverlayOpen()){resetStick();return;}
var dx=ev.clientX-rt.stick.startX,dy=ev.clientY-rt.stick.startY,dist=Math.hypot(dx,dy);
if(!rt.stick.dragging&&dist>=DRAG_MIN){
rt.stick.dragging=true;rt.tapTarget=null;
if(typeof document!=="undefined"&&document.body)document.body.classList.add("hv-vstick-active");
if(rt.stickEl&&rt.stage){
var sr=rt.stage.getBoundingClientRect();
var sx=rt.stick.startX-sr.left,sy=rt.stick.startY-sr.top;
if(sx<200&&sy>sr.height-112)sy=Math.max(58,sr.height-112);
rt.stickEl.style.left=sx+"px";
rt.stickEl.style.top=sy+"px";
rt.stickEl.hidden=false;
}
}
if(rt.stick.dragging){
var norm=Math.min(1,dist/STICK_R);
var cx=dist>0?(dx/dist)*Math.min(dist,STICK_R):0,cy=dist>0?(dy/dist)*Math.min(dist,STICK_R):0;
if(rt.stickKnob)rt.stickKnob.style.transform="translate(calc(-50% + "+cx.toFixed(1)+"px),calc(-50% + "+cy.toFixed(1)+"px))";
if(norm<DEADZONE||dist<=0){rt.stick.vx=0;rt.stick.vy=0;}
else{rt.stick.vx=(dx/dist)*norm;rt.stick.vy=(dy/dist)*norm;startLoop();}
}
});
listen(surface,"pointerup",function(ev){
if(!rt.stick||!rt.stick.active||ev.pointerId!==rt.stick.pointerId)return;
var wasDrag=rt.stick.dragging;
resetStick();
if(!wasDrag&&ev.target===rt.canvas){var st=getSt();if(st&&rt.zone&&rt.pos&&!global.PIXEL_MAP_ENGINE.isLocked(st)&&!global.PIXEL_MAP_ENGINE.isHudOverlayOpen())triggerTapAt(ev.clientX,ev.clientY,st);}
});
listen(surface,"pointercancel",function(ev){if(!rt.stick||ev.pointerId===rt.stick.pointerId)resetStick();});
listen(window,"blur",clearKeys);
listen(rt.actBtn,"click",function(){interactNearby();});
if(rt.domainExitBtn){listen(rt.domainExitBtn,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.domainExitBtn,"click",function(ev){ev.stopPropagation();exitSpecialDomain();});}
if(rt.weatherChip){listen(rt.weatherChip,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.weatherChip,"click",function(ev){ev.stopPropagation();toggleWeatherTip();});}
if(rt.weatherTip){listen(rt.weatherTip,"pointerdown",function(ev){ev.stopPropagation();});}
if(rt.stealthBar){listen(rt.stealthBar,"pointerdown",function(ev){ev.stopPropagation();});}
if(rt.slipBtn){listen(rt.slipBtn,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.slipBtn,"click",function(ev){ev.stopPropagation();handleStealthSlipClick();});}
if(rt.ambushBtn){listen(rt.ambushBtn,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.ambushBtn,"click",function(ev){ev.stopPropagation();handleStealthAmbushClick();});}
if(rt.lanternBox){listen(rt.lanternBox,"pointerdown",function(ev){ev.stopPropagation();});}
if(rt.lanternHitBtn){listen(rt.lanternHitBtn,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.lanternHitBtn,"click",function(ev){ev.stopPropagation();resolveLanternTimingAttempt();});}
if(rt.lanternCancelBtn){listen(rt.lanternCancelBtn,"pointerdown",function(ev){ev.stopPropagation();});listen(rt.lanternCancelBtn,"click",function(ev){ev.stopPropagation();closeLanternTiming();});}
listen(window,"keydown",function(ev){
if(ev.target&&(ev.target.tagName==="INPUT"||ev.target.tagName==="TEXTAREA"||ev.target.tagName==="SELECT"))return;
if(rt.lanternTiming&&rt.lanternTiming.active){
if(ev.code==="Space"||ev.code==="Enter"){ev.preventDefault();resolveLanternTimingAttempt();return;}
if(ev.code==="Escape"){ev.preventDefault();closeLanternTiming();return;}
}
if(global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return;
if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"].includes(ev.code)){rt.keys[ev.code]=true;if(rt.mounted&&!global.PIXEL_MAP_ENGINE.isLocked(getSt()))startLoop();}
else if(ev.code==="KeyE"){interactNearby();}
});
listen(window,"keyup",function(ev){rt.keys[ev.code]=false;});
listen(document,"visibilitychange",function(){if(document.hidden){clearKeys();stopLoop();}else{rt.lastMs=0;sync(getSt());}});
listen(window,"resize",handleResize);
listen(window,"orientationchange",handleResize);
}
function triggerAttackAnim(){rt.attackTimer=ATTACK_DUR;if(rt.mounted){renderFrame(getSt(),false);startLoop();}}
function destroy(){stopLoop();cancelDomainIntroFx();closeLinhDiDialog();closeLanternTiming();clearStepFxBuffer();disconnectMapDrawerObserver();resetWeatherPool();closeWeatherTip();wildGroundCache.forEach(function(cv){if(cv&&typeof cv.width==="number"){cv.width=0;cv.height=0;}});wildGroundCache.clear();featheredGroundCache.forEach(function(cv){if(cv&&typeof cv.width==="number"){cv.width=0;cv.height=0;}});featheredGroundCache.clear();if(typeof document!=="undefined"&&document.body)document.body.classList.remove("hv-map-drawer-open");for(var i=0;i<rt.listeners.length;i++){var a=rt.listeners[i];if(a[0]&&a[0].removeEventListener)a[0].removeEventListener(a[1],a[2],a[3]);}rt.listeners=[];if(rt.wrap&&rt.wrap.parentNode)rt.wrap.parentNode.removeChild(rt.wrap);rt.mounted=false;rt.wrap=null;rt.stage=null;rt.canvas=null;rt.ctx=null;rt.domainExitBtn=null;rt.weatherChip=null;rt.weatherTip=null;rt.weatherTipOpen=false;rt.stealthBar=null;rt.stealthTag=null;rt.slipBtn=null;rt.ambushBtn=null;rt.shelterChip=null;rt.lanternBox=null;rt.lanternZoneEl=null;rt.lanternCursor=null;rt.lanternCostEl=null;rt.lanternHitBtn=null;rt.lanternCancelBtn=null;rt.stealthState=null;rt.shelterState=null;rt.nearStealthMob=null;rt.nearWildPoi=null;rt.shelterSaveAcc=0;rt.lanternRevealTimer=0;rt.weatherPool=[];rt.weatherPoolId=null;rt.currentWeather=null;rt.weatherFlashAlpha=0;rt.weatherBoltPts=null;rt.weatherMistSprite=null;rt.stickEl=null;rt.stickKnob=null;rt.keys={};rt.tapTarget=null;rt.attackTimer=0;rt.walkTime=0;rt.leanRad=0;rt.turnSquash=0;rt.dustPool=[];rt.dustCd=0;rt.domainParticles=[];rt._domainParticleId=null;rt.animFrame="idle";rt.camSnap=true;resetRendererMotion();rt.lastTransform=null;rt.fadeAlpha=0;rt.fadePhase="";rt.pendingTransition=null;resetStick();rt.fogNodes=null;rt.fogCanvas=null;rt.fogImg=null;rt.fogZoneId=null;}
function maybeLoadCollisionEditor(){
if(typeof window==="undefined"||!window.location||typeof document==="undefined")return;
var q=String(window.location.search||"");
if(!/(?:^|[?&])editCollision=1(?:&|$)/.test(q))return;
if(global.MAP_COLLISION_EDITOR&&typeof global.MAP_COLLISION_EDITOR.mount==="function"){
global.MAP_COLLISION_EDITOR.mount();
return;
}
if(document.getElementById("hv-collision-editor-script"))return;
var sc=document.createElement("script");
sc.id="hv-collision-editor-script";
sc.src="js/map-collision-editor.js?v=9.16.2";
sc.async=false;
document.body.appendChild(sc);
}
function setCollisionOverlay(opts){
rt.collisionOverlay=opts&&typeof opts==="object"?Object.assign({},opts):null;
if(rt.mounted)renderFrame(getSt(),false);
}
function setEditorView(opts){
rt.editorView=opts&&typeof opts==="object"?Object.assign({},opts):null;
rt.camSnap=true;
if(rt.mounted)renderFrame(getSt(),false);
}
function forceRender(){if(rt.mounted)renderFrame(getSt(),false);}
function init(){destroy();if(typeof document==="undefined"||!global.PIXEL_MAP_DATA||!global.PIXEL_MAP_ENGINE)return false;if(!mountDom())return false;rt.mounted=true;preloadPlayerSprites();preloadEntitySprites();bindAll();setLegacyDPadHidden(true);sync(getSt());if(global.HUD2D_CONTROLLER&&global.HUD2D_CONTROLLER.attach)global.HUD2D_CONTROLLER.attach();maybeLoadCollisionEditor();return true;}
function sync(st){if(!rt.mounted){init();if(!rt.mounted)return;}syncZone(st);var lock=global.PIXEL_MAP_ENGINE.isLocked(st);renderFrame(st,false);updateHud(st,lock);pushHudSnapshot(st,0);if(!lock)startLoop();else stopLoop();}
function setZone(zoneId){
cancelDomainIntroFx();
var safeId=(global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi";
var targetId=String(zoneId||safeId);
if(targetId===safeId)return enterSafeHub();
var rd=global.OUTER_RING_DATA;
if(rd&&typeof rd.getLandmarkByZoneId==="function"){
var lm=rd.getLandmarkByZoneId(targetId);
if(lm)return travelToCoord(lm.cx,lm.cy,{instant:true});
}
var st=getSt();
if(st&&typeof st==="object")st.activeDomain=null;
rt.inSafeHub=false;
rt.activeMapId=targetId;
rt.lastGameZoneId=targetId;
if(st&&typeof st==="object")st.pixelMapSafeHub=false;
rt.zone=null;rt.pos=null;rt.camSnap=true;
clearStepFxBuffer();closeLanternTiming();
closeMapDrawer();
sync(st);
return true;
}
function enterSafeHub(stOpt){
cancelDomainIntroFx();
var st=stOpt||getSt();
if(st&&typeof st==="object")st.activeDomain=null;
if(global.OUTER_RING_DATA&&global.PIXEL_MAP_DATA&&typeof global.PIXEL_MAP_DATA.getChunkZone==="function"&&st){
return travelToCoord(0,0,{instant:true});
}
var safeId=(global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi";
rt.inSafeHub=true;
rt.activeMapId=safeId;
if(st&&typeof st==="object"){
st.pixelMapSafeHub=true;
st.pixelMapPos=null;
st.outerPos={cx:0,cy:0};
}
rt.zone=null;rt.pos=null;rt.camSnap=true;
clearStepFxBuffer();closeLanternTiming();
closeMapDrawer();
sync(st);
if(st)saveSt(st);
return true;
}
function handleResize(){rt.camSnap=true;if(rt.mounted)renderFrame(getSt(),false);}
function setDebugOverlay(on){rt.debugOverlay=Boolean(on);if(rt.mounted)renderFrame(getSt(),false);}
function getEntitySpriteStatus(){
var out={};
Object.keys(ENTITY_SPRITES).forEach(function(k){
var e=layerCache.get(ENTITY_SPRITES[k].url);
out[k]={url:ENTITY_SPRITES[k].url,status:e?e.status:"missing",naturalWidth:e&&e.img?e.img.naturalWidth:0,naturalHeight:e&&e.img?e.img.naturalHeight:0};
});
return out;
}
function getWildHooksState(){
var activeFx=0,fpCount=0,rpCount=0;
for(var i=0;i<STEP_FX_CAP;i++){
if(stepFxPool[i].active){
activeFx++;
if(stepFxPool[i].kind==="footprint")fpCount++;
else if(stepFxPool[i].kind==="water_ripple")rpCount++;
}
}
return{
stepFxCap:STEP_FX_CAP,
stepFxPoolLength:stepFxPool.length,
stepFxActive:activeFx,
footprintCount:fpCount,
rippleCount:rpCount,
wildGroundCacheSize:wildGroundCache.size,
featheredGroundCacheSize:featheredGroundCache.size,
weatherPoolSize:Array.isArray(rt.weatherPool)?rt.weatherPool.length:0,
listenerCount:Array.isArray(rt.listeners)?rt.listeners.length:0,
soundWaveActive:Boolean(soundWaveFx.active),
stealth:rt.stealthState?Object.assign({},rt.stealthState):null,
shelter:rt.shelterState?{sheltered:Boolean(rt.shelterState.sheltered)}:null,
nearPoi:rt.nearWildPoi?{slug:rt.nearWildPoi.slug,coordKey:rt.nearWildPoi.coordKey,poiDone:rt.nearWildPoi.poiDone,lit:rt.nearWildPoi.lit}:null,
nearMobId:rt.nearStealthMob&&rt.nearStealthMob.ent?rt.nearStealthMob.ent.id:null,
lanternLit:isChunkLanternLit(rt.zone,getSt()),
lanternRevealTimer:Number(rt.lanternRevealTimer||0),
lanternTiming:{active:Boolean(rt.lanternTiming&&rt.lanternTiming.active),progress:Number(rt.lanternTiming&&rt.lanternTiming.progress)||0,winStart:LANTERN_WIN_START,winEnd:LANTERN_WIN_END}
};
}
global.enterSpecialDomain=enterSpecialDomain;
global.exitSpecialDomain=exitSpecialDomain;
global.PIXEL_MAP={RENDER_MOTION_CONFIG:RENDER_MOTION_CONFIG,setLegacyDPadHidden:setLegacyDPadHidden,clearKeys:clearKeys,worldToScreen:worldToScreen,screenToWorld:screenToWorld,handleResize:handleResize,setZone:setZone,enterSafeHub:enterSafeHub,enterTownSubZone:enterTownSubZone,showTownNotice:showTownNotice,closeTownNotice:closeTownNotice,travelToCoord:travelToCoord,enterSpecialDomain:enterSpecialDomain,exitSpecialDomain:exitSpecialDomain,openDomainPortalDialog:openDomainPortalDialog,openDomainClueDialog:openDomainClueDialog,triggerDomainEntity:triggerDomainEntity,cancelDomainIntroFx:cancelDomainIntroFx,isDomainFxLocked:function(){return Boolean(rt.domainFxLocked);},getOuterCoord:function(){return(rt.zone&&rt.zone.outerCoord)||(getSt()&&getSt().outerPos)||{cx:0,cy:0};},getCurrentChunk:function(){return(rt.zone&&rt.zone.chunkData)||null;},getCurrentWeather:function(){return rt.currentWeather?Object.assign({},rt.currentWeather):null;},getHerbHitRadiusWorld:getHerbHitRadiusWorld,getWildHooksState:getWildHooksState,emitWildStepFxTest:emitStepFx,openLinhDiDialog:openLinhDiDialog,closeLinhDiDialog:closeLinhDiDialog,isLinhDiModalOpen:function(){return Boolean(rt.linhDiModal);},isInSafeHub:function(){return Boolean(rt.inSafeHub);},closeMapDrawer:closeMapDrawer,syncMapDrawerState:syncMapDrawerState,disconnectMapDrawerObserver:disconnectMapDrawerObserver,setDebugOverlay:setDebugOverlay,setCollisionOverlay:setCollisionOverlay,setEditorView:setEditorView,forceRender:forceRender,triggerAttackAnim:triggerAttackAnim,getEntitySpriteStatus:getEntitySpriteStatus,getMapCacheInfo:getMapCacheInfo,getWrap:function(){return rt.wrap;},init:init,destroy:destroy,sync:sync,interactNearby:interactNearby,getRuntime:function(){return rt;}};
})(typeof window!=="undefined"?window:globalThis);
