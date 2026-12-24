(function(global){
"use strict";
var TS=32,SPEED=112,HIT={w:18,h:16,ox:7,oy:12};
var FACES=["up","down","left","right"];
var claimed=new Set();
function _f(v,d){var n=Number(v);return v!=null&&v!==""&&Number.isFinite(n)?n:d;}
function isLocked(st){
if(!st||!st.started)return"Chưa nhập đạo";
if(st.isDead||Number(st.hp)<=0)return"Đã tử vong";
if(st.currentFoe&&Number(st.currentFoe.hp||0)>0)return"Đang giao chiến";
if(st.activeScenario)return"Đang xử lý sự kiện";
if(st.activeMinigame)return"Đang làm minigame";
if(st.activeTribulation)return"Đang độ kiếp";
if(st.secretRealm)return"Đang trong Bí Cảnh";
if(st.nguyenAnhChoice==="pending")return"Đang chọn Nguyên Anh";
return"";
}
function tileIdAt(z,tx,ty){
if(!z||tx<0||ty<0||tx>=z.w||ty>=z.h)return 2;
var ch=z.grid[ty].charAt(tx);
var m=global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.CHAR_TO_ID;
return m&&Object.prototype.hasOwnProperty.call(m,ch)?m[ch]:2;
}
function isSolidAtTile(z,tx,ty){
var id=tileIdAt(z,tx,ty);
var s=global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SOLID;
return s?Boolean(s[id]):id===2;
}
function canOccupy(z,px,py){
var x0=px+HIT.ox,y0=py+HIT.oy,x1=x0+HIT.w-1,y1=y0+HIT.h-1;
if(x0<0||y0<0||x1>=z.w*TS||y1>=z.h*TS)return false;
return !isSolidAtTile(z,Math.floor(x0/TS),Math.floor(y0/TS))&&!isSolidAtTile(z,Math.floor(x1/TS),Math.floor(y0/TS))&&!isSolidAtTile(z,Math.floor(x0/TS),Math.floor(y1/TS))&&!isSolidAtTile(z,Math.floor(x1/TS),Math.floor(y1/TS));
}
function ensurePos(st,z){
var sx=z.spawn.x*TS,sy=z.spawn.y*TS,sf=z.spawn.facing||"up";
var raw=st&&st.pixelMapPos&&typeof st.pixelMapPos==="object"?st.pixelMapPos:null;
var ok=raw&&raw.zoneId===z.id&&Number.isFinite(Number(raw.x))&&Number.isFinite(Number(raw.y))&&canOccupy(z,Number(raw.x),Number(raw.y));
var pos=ok?{zoneId:z.id,x:Number(raw.x),y:Number(raw.y),facing:FACES.includes(raw.facing)?raw.facing:sf}:{zoneId:z.id,x:sx,y:sy,facing:sf};
if(st&&typeof st==="object")st.pixelMapPos={zoneId:pos.zoneId,x:Math.round(pos.x),y:Math.round(pos.y),facing:pos.facing};
return pos;
}
function getSenseRadiusPx(st){
var tt=Math.max(0,_f(st&&st.attrs&&st.attrs.triTue,10));
var mt=Math.max(0,_f(st&&st.attrs&&st.attrs.minhTam,10));
return(2.4+Math.min(2.2,(tt+mt)/350))*TS;
}
function claimKey(zId,st,entId){return zId+":"+Math.max(1,Math.floor(_f(st&&st.stageTurn,1)))+":"+entId;}
function isHiddenClaimed(zId,st,entId){return claimed.has(claimKey(zId,st,entId));}
function getEntityCenter(e){return{x:e.x*TS+16,y:e.y*TS+16};}
function getVisibleEntities(z,st,pos){
var sr=getSenseRadiusPx(st),taint=Math.max(_f(st&&st.ghostTaint,0),_f(st&&st.mutTaint,0));
var px=pos.x+16,py=pos.y+16;
return(z.entities||[]).filter(function(e){
if(e.kind==="hidden"){if(isHiddenClaimed(z.id,st,e.id))return false;var c=getEntityCenter(e);return Math.hypot(c.x-px,c.y-py)<=sr;}
if(e.kind==="ghost")return taint>=_f(e.minTaint,50);
return true;
});
}
function findNearbyEntity(z,st,pos,maxD){
var lim=_f(maxD,46),px=pos.x+16,py=pos.y+16,best=null,bd=lim;
getVisibleEntities(z,st,pos).forEach(function(e){var c=getEntityCenter(e),d=Math.hypot(c.x-px,c.y-py);if(d<=bd){bd=d;best=e;}});
return best;
}
function moveWithSlide(z,pos,dx,dy){
var ox=pos.x,oy=pos.y;
if(dx!==0&&canOccupy(z,pos.x+dx,pos.y))pos.x+=dx;
if(dy!==0&&canOccupy(z,pos.x,pos.y+dy))pos.y+=dy;
return Math.hypot(pos.x-ox,pos.y-oy);
}
function openTabIfFound(keys,logFn,msg){
if(typeof document!=="undefined"){
for(var i=0;i<keys.length;i++){
var b=document.querySelector("[data-tab='"+keys[i]+"']");
if(b&&typeof b.click==="function"){b.click();return true;}
}}
if(typeof logFn==="function")logFn(msg);
return false;
}
function interact(e,z,st,logFn){
if(!e||!z||isLocked(st))return false;
var log=typeof logFn==="function"?logFn:function(){};
if(e.kind==="portal"){
if(typeof document!=="undefined"){
var body=document.getElementById("map-zone-collapsible-body");
var btn=document.getElementById("btn-toggle-map");
var list=document.getElementById("map-zone-list");
if(body)body.classList.remove("is-collapsed");
if(btn){btn.setAttribute("aria-expanded","true");btn.textContent="Thu gọn";}
if(list&&typeof list.scrollIntoView==="function")list.scrollIntoView({behavior:"smooth",block:"center"});
}
log("[Bản Đồ] Đã mở danh sách khu vực tại Cổng Trận Pháp.");return true;
}
if(e.kind==="leyline"){
if(st.leylineScoutDoneForEntry){log("[Bia Địa Mạch] Đã thăm dò địa mạch trong lượt ải này rồi.");return true;}
if(typeof global.createLeylineScoutMinigame==="function"&&typeof global.getCurrentMapZone==="function"){
st.activeMinigame=global.createLeylineScoutMinigame(global.getCurrentMapZone(st),st);
log("[Bia Địa Mạch] Thần thức chạm địa mạch — hãy chọn hướng dẫn khí!");
if(typeof global.saveGameState==="function")global.saveGameState(st);
if(typeof global.render==="function")global.render();
return true;}
log("[Bia Địa Mạch] Chưa thể mở thăm dò địa mạch lúc này.");return false;
}
if(e.kind==="foe"||e.kind==="ghost"){
if(e.kind==="ghost"&&typeof global.NGU_QUY_SYSTEM!=="undefined"&&typeof global.NGU_QUY_SYSTEM.maybeTriggerEncounter==="function"){
if(global.NGU_QUY_SYSTEM.maybeTriggerEncounter(st,log)){if(typeof global.saveGameState==="function")global.saveGameState(st);if(typeof global.render==="function")global.render();return true;}}
if(typeof global.createStageEntryScenario==="function"&&typeof global.getCurrentMapZone==="function"){
st.activeScenario=global.createStageEntryScenario(global.getCurrentMapZone(st));
log("[Bản Đồ] Tiếp cận "+e.name+" — chọn hướng đối phó!");
if(typeof global.saveGameState==="function")global.saveGameState(st);
if(typeof global.render==="function")global.render();
return true;}return false;
}
if(e.kind==="shop"){return openTabIfFound(["shop","thuong-hoi","market"],log,"[Thương Nhân] Hãy mở tab Thương Hội NPC để giao dịch.");}
if(e.kind==="garden"){return openTabIfFound(["dongphu","dong-phu","cave","garden"],log,"[Dược Lư] Hãy mở tab Động Phủ -> Vườn Thuốc để chăm linh dược.");}
if(e.kind==="hidden"){
if(isHiddenClaimed(z.id,st,e.id))return false;
claimed.add(claimKey(z.id,st,e.id));
var fl=typeof global.getCurrentRealm==="function"?Math.max(1,Math.floor(_f(global.getCurrentRealm().floor,1))):1;
var xp=10+fl*6,lt=15+fl*12;
st.xp=Math.max(0,_f(st.xp,0))+xp;
if(typeof global.ECONOMY_HELPERS!=="undefined"&&typeof global.ECONOMY_HELPERS.addLinhThach==="function")global.ECONOMY_HELPERS.addLinhThach(st,lt);
else st.linhThach=Math.max(0,_f(st.linhThach,0))+lt;
st.sanity=Math.min(Math.max(1,_f(st.maxSanity,100)),Math.max(0,_f(st.sanity,0))+4);
log("★ [Mạch Ẩn Tụ Linh] Dò được "+e.name+": +"+xp+" Tu Vi, +"+lt+" Linh Thạch, +4 Minh Tâm!");
if(typeof global.saveGameState==="function")global.saveGameState(st);
if(typeof global.render==="function")global.render();
return true;
}
return false;
}
function isHudOverlayOpen(){var h=global.HUD2D_RUNTIME;return Boolean(h&&h.hudOverlayOpen);}
var FOG_MEM=0.4,FOG_IN_SEC=0.35,FOG_OUT_SEC=2;
function buildFogNodes(rt,z){
var nodes=[];
for(var ty=0;ty<z.h;ty++)for(var tx=0;tx<z.w;tx++)nodes.push({cx:tx*TS+16,cy:ty*TS+16,revealAlpha:0,seen:false});
rt.fogNodes=nodes;rt.fogZoneId=z.id;rt.fogW=z.w;rt.fogH=z.h;rt.fogDirty=true;
}
function fogTarget(n,px,py,inner,outer){
var d=Math.hypot(n.cx-px,n.cy-py);
var near=d<=inner?1:(d>=outer?0:1-(d-inner)/(outer-inner));
if(near>0.9)n.seen=true;
return Math.max(near,n.seen?FOG_MEM:0);
}
/* Sương mù runtime-only: revealAlpha 1=quang, 0=sương dày. Tính theo dt, tạm dừng khi overlay HUD mở. */
function stepFogVeil(rt,st,dtSec){
if(isHudOverlayOpen())return false;
var z=rt&&rt.zone,pos=rt&&rt.pos;if(!z||!pos)return false;
var dt=Math.min(0.05,Math.max(0,_f(dtSec,0)));
var fresh=!rt.fogNodes||rt.fogZoneId!==z.id;
if(fresh)buildFogNodes(rt,z);
var taint=Math.max(_f(st&&st.ghostTaint,0),_f(st&&st.mutTaint,0));
var sr=getSenseRadiusPx(st)*(1-Math.min(100,taint)/250);
var inner=sr*0.9,outer=sr*1.8,px=pos.x+16,py=pos.y+16,changed=false;
var up=dt/FOG_IN_SEC,down=dt/FOG_OUT_SEC,nodes=rt.fogNodes;
for(var i=0;i<nodes.length;i++){
var n=nodes[i],t=fogTarget(n,px,py,inner,outer),r=n.revealAlpha;
if(fresh)r=t;else if(t>r)r=Math.min(t,r+up);else if(t<r)r=Math.max(t,r-down);
if(r!==n.revealAlpha){n.revealAlpha=r;changed=true;}
}
if(changed||fresh)rt.fogDirty=true;
return changed;
}
function step(rt,st,dtSec,inp,logFn){
var dt=Math.min(0.05,Math.max(0,_f(dtSec,0)));
var lock=isLocked(st);
if(!lock&&isHudOverlayOpen()){rt.tapTarget=null;return{moved:false,lockedReason:"",interacted:false};}
if(lock){rt.tapTarget=null;return{moved:false,lockedReason:lock,interacted:false};}
var z=rt.zone,pos=rt.pos;
var vx=_f(inp&&inp.dx,0),vy=_f(inp&&inp.dy,0);
if(vx!==0||vy!==0){rt.tapTarget=null;}
else if(rt.tapTarget){
if(rt.tapTarget.entityId){
var te=getVisibleEntities(z,st,pos).find(function(x){return x.id===rt.tapTarget.entityId;});
if(!te){rt.tapTarget=null;}
else{
var tc=getEntityCenter(te),td=Math.hypot(tc.x-(pos.x+16),tc.y-(pos.y+16));
if(td<=40){rt.tapTarget=null;var ok=interact(te,z,st,logFn);return{moved:false,lockedReason:"",interacted:ok};}
vx=tc.x-(pos.x+16);vy=tc.y-(pos.y+16);
}
}else{
var gx=rt.tapTarget.x-(pos.x+16),gy=rt.tapTarget.y-(pos.y+16),gd=Math.hypot(gx,gy);
if(gd<=6)rt.tapTarget=null;else{vx=gx;vy=gy;}
}
}
var moved=false;
if((vx!==0||vy!==0)&&dt>0){
var len=Math.hypot(vx,vy)||1;
vx/=len;vy/=len;
if(Math.abs(vx)>Math.abs(vy))pos.facing=vx<0?"left":"right";else pos.facing=vy<0?"up":"down";
var dist=moveWithSlide(z,pos,vx*SPEED*dt,vy*SPEED*dt);
if(dist>0.15){moved=true;rt.stuckSec=0;rt.walkPhase=(rt.walkPhase||0)+dt*9;}
else if(rt.tapTarget){rt.stuckSec=(rt.stuckSec||0)+dt;if(rt.stuckSec>0.42){rt.tapTarget=null;rt.stuckSec=0;}}
}
if(Array.isArray(rt.trail)){
for(var i=rt.trail.length-1;i>=0;i--){rt.trail[i].life-=dt;if(rt.trail[i].life<=0)rt.trail.splice(i,1);}
if(moved){
var last=rt.trail[rt.trail.length-1];
if(!last||Math.hypot(pos.x+16-last.x,pos.y+26-last.y)>=12){
var tPeak=Math.max(_f(st.ghostTaint,0),_f(st.mutTaint,0));
rt.trail.push({x:pos.x+16,y:pos.y+26,life:2.2,blood:tPeak>=50});
if(rt.trail.length>16)rt.trail.shift();
}
}
}
st.pixelMapPos={zoneId:z.id,x:Math.round(pos.x),y:Math.round(pos.y),facing:pos.facing};
stepFogVeil(rt,st,dt);
return{moved:moved,lockedReason:"",interacted:false};
}
global.PIXEL_MAP_ENGINE={TILE_SIZE:TS,HITBOX:HIT,isLocked:isLocked,tileIdAt:tileIdAt,isSolidAtTile:isSolidAtTile,canOccupy:canOccupy,ensurePos:ensurePos,getSenseRadiusPx:getSenseRadiusPx,isHiddenClaimed:isHiddenClaimed,getEntityCenter:getEntityCenter,getVisibleEntities:getVisibleEntities,findNearbyEntity:findNearbyEntity,interact:interact,step:step,stepFogVeil:stepFogVeil,isHudOverlayOpen:isHudOverlayOpen};
})(typeof window!=="undefined"?window:globalThis);
