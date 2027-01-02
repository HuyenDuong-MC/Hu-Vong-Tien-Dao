(function(global){
"use strict";
var TS=32,SPEED=112,HIT={w:18,h:16,ox:7,oy:12};
var MOVE_CONFIG={
MAX_DT:0.05,
TILE_SPEED:112,
LAYERED_SPEED:220,
ACCEL_TIME:0.11,
DECEL_TIME:0.12,
ARRIVAL_RADIUS_TILE:34,
ARRIVAL_RADIUS_LAYERED:58,
ARRIVAL_STOP_DIST:8,
MIN_ARRIVAL_MULT:0.24,
STOP_EPS:2.5,
FACING_HYSTERESIS:1.25,
FACING_MIN_SPEED:18,
SLIDE_SUBSTEPS:4
};
var FACES=["up","down","left","right"];
var claimed=new Set();
var pendingWildMob=null;
function resetMotionState(rt){if(!rt)return;rt.velX=0;rt.velY=0;rt.speedRatio=0;rt.stuckSec=0;}
function setPendingWildMob(obj){pendingWildMob=obj?Object.assign({},obj):null;}
function getPendingWildMob(){return pendingWildMob;}
function markPendingWildMobVictory(){if(pendingWildMob)pendingWildMob.victory=true;}
function clearPendingWildMob(){pendingWildMob=null;}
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
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.isDomainFxLocked==="function"&&global.PIXEL_MAP.isDomainFxLocked())return"Đang chiếu dị tượng...";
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
function pointInPoly(x,y,pts){
if(!Array.isArray(pts)||pts.length<3)return false;
var inside=false;
for(var i=0,j=pts.length-1;i<pts.length;j=i++){
var xi=pts[i][0],yi=pts[i][1],xj=pts[j][0],yj=pts[j][1];
if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/((yj-yi)||1e-9)+xi))inside=!inside;
}
return inside;
}
function inOpenEdgeGate(z,nx,ny){
if(!z||!z.outerCoord||!z.exitEdges)return false;
var e=z.exitEdges;
var pe=(z.isWildChunk&&z.pathEdges)?z.pathEdges:null;
var tE=pe&&Number.isFinite(Number(pe.E))?Number(pe.E):0.5;
var tW=pe&&Number.isFinite(Number(pe.W))?Number(pe.W):0.5;
var tN=pe&&Number.isFinite(Number(pe.N))?Number(pe.N):0.5;
var tS=pe&&Number.isFinite(Number(pe.S))?Number(pe.S):0.5;
if(e.E&&nx>=0.84&&ny>=tE-0.11&&ny<=tE+0.11)return true;
if(e.W&&nx<=0.16&&ny>=tW-0.11&&ny<=tW+0.11)return true;
if(e.N&&ny<=0.20&&nx>=tN-0.10&&nx<=tN+0.10)return true;
if(e.S&&ny>=0.80&&nx>=tS-0.10&&nx<=tS+0.10)return true;
return false;
}
function canOccupy(z,px,py,opts){
if(z&&z.isLayered&&z.worldSize){
var ww=z.worldSize.w,wh=z.worldSize.h;
var cx=px+HIT.ox+HIT.w*0.5,cy=py+HIT.oy+HIT.h*0.5;
var rx=8,ry=6;
if(cx-rx<4||cy-ry<4||cx+rx>ww-4||cy+ry>wh-4)return false;
var pts=[[cx,cy],[cx-rx,cy-ry],[cx+rx,cy-ry],[cx-rx,cy+ry],[cx+rx,cy+ry]];
var mcd=global.MAP_COLLISION_DATA;
if(mcd&&typeof mcd.hasActiveGrid==="function"&&mcd.hasActiveGrid(z.id)){
var canWater=Boolean((opts&&opts.canTraverseWater)||(z&&z._canTraverseWater));
for(var g=0;g<pts.length;g++){
var gnx=pts[g][0]/ww,gny=pts[g][1]/wh;
if(inOpenEdgeGate(z,gnx,gny))continue;
var code=mcd.getCellAtWorld(z.id,pts[g][0],pts[g][1]);
if(code===1)return false;
if(code===2&&!canWater)return false;
}
return true;
}
for(var p=0;p<pts.length;p++){
var nx=pts[p][0]/ww,ny=pts[p][1]/wh;
if(z.walkableBridge&&pointInPoly(nx,ny,z.walkableBridge))continue;
if(inOpenEdgeGate(z,nx,ny))continue;
var cols=z.colliders||[];
for(var c=0;c<cols.length;c++){
if(pointInPoly(nx,ny,cols[c].pts))return false;
}
}
return true;
}
var x0=px+HIT.ox,y0=py+HIT.oy,x1=x0+HIT.w-1,y1=y0+HIT.h-1;
if(x0<0||y0<0||x1>=z.w*TS||y1>=z.h*TS)return false;
return !isSolidAtTile(z,Math.floor(x0/TS),Math.floor(y0/TS))&&!isSolidAtTile(z,Math.floor(x1/TS),Math.floor(y0/TS))&&!isSolidAtTile(z,Math.floor(x0/TS),Math.floor(y1/TS))&&!isSolidAtTile(z,Math.floor(x1/TS),Math.floor(y1/TS));
}
function getSpawnPos(z){
var sf=(z.spawn&&z.spawn.facing)||"up";
if(z&&z.isLayered&&z.worldSize){
var mcd=global.MAP_COLLISION_DATA;
var spNx=(z.spawn&&z.spawn.nx)||0.5,spNy=(z.spawn&&z.spawn.ny)||0.6;
var hasGrid=Boolean(mcd&&typeof mcd.hasActiveGrid==="function"&&mcd.hasActiveGrid(z.id));
if(hasGrid&&typeof mcd.getMapMeta==="function"){
var meta=mcd.getMapMeta(z.id);
if(meta&&meta.spawn&&Number.isFinite(Number(meta.spawn.nx))&&Number.isFinite(Number(meta.spawn.ny))){
spNx=Number(meta.spawn.nx);spNy=Number(meta.spawn.ny);
if(meta.spawn.facing)sf=meta.spawn.facing;
}
}
var sx=Math.round(spNx*z.worldSize.w-(HIT.ox+HIT.w*0.5));
var sy=Math.round(spNy*z.worldSize.h-(HIT.oy+HIT.h*0.5));
if(hasGrid&&!canOccupy(z,sx,sy)&&typeof mcd.findNearestWalkable==="function"){
var safe=mcd.findNearestWalkable(z.id,sx+HIT.ox+HIT.w*0.5,sy+HIT.oy+HIT.h*0.5);
if(safe){
sx=Math.round(safe.x-(HIT.ox+HIT.w*0.5));
sy=Math.round(safe.y-(HIT.oy+HIT.h*0.5));
}
}
return{zoneId:z.id,x:sx,y:sy,facing:sf,layoutVersion:z.layoutVersion||1};
}
return{zoneId:z.id,x:z.spawn.x*TS,y:z.spawn.y*TS,facing:sf};
}
function ensurePos(st,z){
var sp=getSpawnPos(z);
var raw=st&&st.pixelMapPos&&typeof st.pixelMapPos==="object"?st.pixelMapPos:null;
var verOk=!z.isLayered||(Number(raw&&raw.layoutVersion||0)===Number(z.layoutVersion||1));
var ok=raw&&raw.zoneId===z.id&&verOk&&Number.isFinite(Number(raw.x))&&Number.isFinite(Number(raw.y))&&canOccupy(z,Number(raw.x),Number(raw.y));
var pos=ok?{zoneId:z.id,x:Number(raw.x),y:Number(raw.y),facing:FACES.includes(raw.facing)?raw.facing:sp.facing}:sp;
if(st&&typeof st==="object"){
var saved={zoneId:pos.zoneId,x:Math.round(pos.x),y:Math.round(pos.y),facing:pos.facing};
if(z.isLayered)saved.layoutVersion=z.layoutVersion||1;
st.pixelMapPos=saved;
}
return pos;
}
function getSenseRadiusPx(st){
var tt=Math.max(0,_f(st&&st.attrs&&st.attrs.triTue,10));
var mt=Math.max(0,_f(st&&st.attrs&&st.attrs.minhTam,10));
return(2.4+Math.min(2.2,(tt+mt)/350))*TS;
}
function claimKey(zId,st,entId){return zId+":"+Math.max(1,Math.floor(_f(st&&st.stageTurn,1)))+":"+entId;}
function isHiddenClaimed(zId,st,entId){return claimed.has(claimKey(zId,st,entId));}
function getEntityCenter(e,z){
if(e&&e.kind==="wild_mob"&&e._patrolNx!=null&&z&&z.worldSize)return{x:e._patrolNx*z.worldSize.w,y:e._patrolNy*z.worldSize.h};
if(e&&e.nx!=null&&z&&z.worldSize)return{x:e.nx*z.worldSize.w,y:e.ny*z.worldSize.h};
return{x:e.x*TS+16,y:e.y*TS+16};
}
function getEntityRadiusPx(e,z,fallback){
var rVal=(e&&e.interactionRadius!=null)?e.interactionRadius:(e?e.radius:null);
if(rVal!=null&&z&&z.worldSize)return rVal*Math.min(z.worldSize.w,z.worldSize.h);
return _f(fallback,46);
}
function getVisibleEntities(z,st,pos){
var sr=getSenseRadiusPx(st),taint=Math.max(_f(st&&st.ghostTaint,0),_f(st&&st.mutTaint,0));
var px=pos.x+16,py=pos.y+16;
var gen=global.OUTER_RING_GEN;
var nowMs=Date.now();
var visLinhDiIds=null;
if(z&&z.isWildChunk&&z.chunkData&&gen&&typeof gen.getVisibleLinhDiNodes==="function"){
var isQt=typeof gen.isQuyTuPath==="function"?gen.isQuyTuPath(st):Boolean(st&&st.branchId==="quy-tu");
var ldList=gen.getVisibleLinhDiNodes(z.chunkData,isQt,st&&st.clearedChunks,nowMs);
visLinhDiIds=new Set(ldList.map(function(n){return n.id;}));
}
var baseList=(z.entities||[]).filter(function(e){
if(e.kind==="hidden"){if(isHiddenClaimed(z.id,st,e.id))return false;var c=getEntityCenter(e,z);return Math.hypot(c.x-px,c.y-py)<=sr;}
if(e.kind==="ghost")return taint>=_f(e.minTaint,50);
if(e.kind==="wild_mob"){
if(gen&&typeof gen.isClearedEntry==="function"&&gen.isClearedEntry(st&&st.clearedChunks,e.id,nowMs))return false;
return true;
}
if(e.kind==="linh_di"){
if(!visLinhDiIds)return false;
return visLinhDiIds.has(e.id);
}
return true;
});
if(z&&z.isSubZone&&global.TOWN_SYSTEM&&typeof global.TOWN_SYSTEM.getPatrolEntitiesForZone==="function"){
var patrols=global.TOWN_SYSTEM.getPatrolEntitiesForZone(z.id);
if(patrols&&patrols.length)baseList=baseList.concat(patrols);
}
if(z&&z.isLayered&&global.HERB_SPAWN_SYSTEM&&typeof global.HERB_SPAWN_SYSTEM.getActiveNodesForZone==="function"){
var herbNodes=global.HERB_SPAWN_SYSTEM.getActiveNodesForZone(z,st,nowMs);
if(herbNodes&&herbNodes.length)return baseList.concat(herbNodes);
}
return baseList;
}
// v9.14.2: NPC/patrol thắng portal/sign khi chồng vùng bắt (ưu tiên bắt click)
function getEntityPriorityBias(e){return e&&(e.kind==="town_patrol_npc"||e.kind==="town_npc")?24:0;}
function findNearbyEntity(z,st,pos,maxD){
var px=pos.x+16,py=pos.y+16,best=null,bd=Infinity,now=Date.now();
getVisibleEntities(z,st,pos).forEach(function(e){
if(e.kind==="wild_mob"&&Number(e._evadedUntil||0)>now)return;
var lim=getEntityRadiusPx(e,z,maxD);
var c=getEntityCenter(e,z),d=Math.hypot(c.x-px,c.y-py);
var dp=d-getEntityPriorityBias(e);if(d<=lim&&dp<bd){bd=dp;best=e;}
});
return best;
}
function slideAxis(z,pos,delta,isX,opts){
if(delta===0)return{moved:0,blocked:false};
var tx=isX?(pos.x+delta):pos.x;
var ty=isX?pos.y:(pos.y+delta);
if(canOccupy(z,tx,ty,opts)){
if(isX)pos.x=tx;else pos.y=ty;
return{moved:delta,blocked:false};
}
var lo=0,hi=1;
for(var s=0;s<MOVE_CONFIG.SLIDE_SUBSTEPS;s++){
var mid=(lo+hi)*0.5;
var mx=isX?(pos.x+delta*mid):pos.x;
var my=isX?pos.y:(pos.y+delta*mid);
if(canOccupy(z,mx,my,opts))lo=mid;else hi=mid;
}
var applied=delta*lo;
if(applied!==0){
if(isX)pos.x+=applied;else pos.y+=applied;
}
return{moved:applied,blocked:true};
}
function moveWithSlide(z,pos,dx,dy,opts){
var ox=pos.x,oy=pos.y;
var rx=slideAxis(z,pos,dx,true,opts);
var ry=slideAxis(z,pos,dy,false,opts);
return{dist:Math.hypot(pos.x-ox,pos.y-oy),dx:pos.x-ox,dy:pos.y-oy,blockedX:rx.blocked,blockedY:ry.blocked};
}
function updateFacingStable(pos,vx,vy){
var spd=Math.hypot(vx,vy);
if(spd<MOVE_CONFIG.FACING_MIN_SPEED)return;
var ax=Math.abs(vx),ay=Math.abs(vy),h=MOVE_CONFIG.FACING_HYSTERESIS;
var cur=pos.facing||"down";
var isVert=(cur==="up"||cur==="down");
if(isVert){
if(ax>ay*h){pos.facing=vx<0?"left":"right";}
else if(ay>=MOVE_CONFIG.FACING_MIN_SPEED*0.35){pos.facing=vy<0?"up":"down";}
}else{
if(ay>ax*h){pos.facing=vy<0?"up":"down";}
else if(ax>=MOVE_CONFIG.FACING_MIN_SPEED*0.35){pos.facing=vx<0?"left":"right";}
}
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
if(e.kind==="town_portal"){
if(e.lock==="home"&&global.BREWING_SYSTEM&&typeof global.BREWING_SYSTEM.canEnterHome==="function"){
var homeChk=global.BREWING_SYSTEM.canEnterHome(st);
if(!homeChk.ok){
var homeMsg="Chưa thuê/mua nhà — tới Chưởng Quầy Tửu Lâu";
log("[Tư Gia] "+homeMsg+". "+(homeChk.reason||""));
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.showTownNotice==="function"){global.PIXEL_MAP.showTownNotice(homeMsg,{reason:homeChk.reason||"",actionLabel:"Tới Tửu Lâu",targetSubZoneId:"tuu-lau-in",returnPos:{nx:0.33,ny:0.73,facing:"up"}});}
return false;
}
}
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.enterTownSubZone==="function"){
return global.PIXEL_MAP.enterTownSubZone(e.targetSubZoneId||"",e.returnPos||null);
}
return false;
}
if(e.kind==="brew_vat"){
if(global.BREWING_UI&&typeof global.BREWING_UI.openVat==="function"){
return global.BREWING_UI.openVat(Number(e.vatIdx||0),st,log);
}
log("[Hầm Rượu] "+(e.name||"Vò Rượu")+" chưa thể tương tác.");
return true;
}
if(e.kind==="town_npc"||e.kind==="town_patrol_npc"||e.kind==="town_sign"){
if(global.TOWN_UI&&typeof global.TOWN_UI.openForEntity==="function"){
return global.TOWN_UI.openForEntity(e,st,log);
}
log("["+(e.name||"Hậu Trấn")+"] "+(e.hint||"Không có phản hồi."));
return true;
}
if(e.kind==="herb_node"){
if(global.HERB_SPAWN_SYSTEM&&typeof global.HERB_SPAWN_SYSTEM.harvestNode==="function"){
var res=global.HERB_SPAWN_SYSTEM.harvestNode(e,z,st,log);
return Boolean(res&&res.ok);
}
return false;
}
if(e.kind==="domain_portal"){
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.openDomainPortalDialog==="function"){
return global.PIXEL_MAP.openDomainPortalDialog(e,z,st);
}
if(typeof global.enterSpecialDomain==="function")return global.enterSpecialDomain(e.domainId);
return false;
}
if(e.kind==="domain_clue"){
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.openDomainClueDialog==="function"){
return global.PIXEL_MAP.openDomainClueDialog(e,z,st);
}
log("◈ [Manh Mối Bí Cảnh] "+(e.text||e.name));
return true;
}
if(e.kind==="domain_entity"){
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.triggerDomainEntity==="function"){
return global.PIXEL_MAP.triggerDomainEntity(e,z,st);
}
var retCoord=(st&&st.activeDomain&&st.activeDomain.returnCoord)||(z&&z.outerCoord)||null;
if(typeof global.onLinhDiEncounter==="function"){
return global.onLinhDiEncounter(e.ghostId,{fromDomainId:e.domainId||(z&&z.domainId)||null,returnCoord:retCoord,node:e,state:st});
}
log("◈ [Bí Cảnh] Đối diện "+e.name+".");
return true;
}
if(e.kind==="domain_exit"){
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.exitSpecialDomain==="function"){
return global.PIXEL_MAP.exitSpecialDomain();
}
if(typeof global.exitSpecialDomain==="function")return global.exitSpecialDomain();
return false;
}
if(e.kind==="linh_di"){
if(global.PIXEL_MAP&&typeof global.PIXEL_MAP.openLinhDiDialog==="function"){
return global.PIXEL_MAP.openLinhDiDialog(e,z,st);
}
log("[Linh Dị] Phát hiện "+e.name+" tại vùng hoang dã.");
return true;
}
if(e.kind==="wild_mob"){
if(typeof global.createStageEntryScenario==="function"){
var zones=typeof global.getMapZones==="function"?global.getMapZones():[];
var baseZone=zones.find(function(zm){return zm&&zm.id===z.biomeId;})||(typeof global.getCurrentMapZone==="function"?global.getCurrentMapZone(st):null)||{id:z.biomeId||"vong-the-bien-gioi",name:z.name||"Vùng Hoang",minFloor:z.minFloor||1,foePower:1};
var scaledZone=Object.assign({},baseZone,{name:e.name+" • "+(z.name||baseZone.name),foePower:Number(((baseZone.foePower||1)*(e.tierMod||1)).toFixed(2))});
setPendingWildMob({id:e.id,chunkKey:e.chunkKey,ttlSec:(global.OUTER_RING_DATA&&global.OUTER_RING_DATA.RING_CONFIG&&global.OUTER_RING_DATA.RING_CONFIG.chunkRespawnSec)||900,victory:false});
st.activeScenario=global.createStageEntryScenario(scaledZone);
log("[Vòng Ngoài] Chạm trán "+e.name+" (Bậc ×"+Number(e.tierMod||1).toFixed(2)+")!");
if(typeof global.saveGameState==="function")global.saveGameState(st);
if(typeof global.render==="function")global.render();
return true;
}
return false;
}
if(e.kind==="portal"||e.kind==="city_gate"){
if(typeof document!=="undefined"){
var body=document.getElementById("map-zone-collapsible-body");
var btn=document.getElementById("btn-toggle-map");
var list=document.getElementById("map-zone-list");
if(body)body.classList.remove("is-collapsed");
if(btn){btn.setAttribute("aria-expanded","true");btn.textContent="Thu gọn";}
if(list&&typeof list.scrollIntoView==="function")list.scrollIntoView({behavior:"smooth",block:"center"});
}
log(e.kind==="city_gate"?"[Cổng Thành] Đã mở danh sách khu vực tại Cổng Thành Hành Trấn.":"[Bản Đồ] Đã mở danh sách khu vực tại Cổng Trận Pháp.");return true;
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
var nqSys=typeof NGU_QUY_SYSTEM!=="undefined"?NGU_QUY_SYSTEM:global.NGU_QUY_SYSTEM;
if(e.kind==="ghost"&&nqSys&&typeof nqSys.maybeTriggerEncounter==="function"){
if(nqSys.maybeTriggerEncounter(st,log)){if(typeof global.saveGameState==="function")global.saveGameState(st);if(typeof global.render==="function")global.render();return true;}}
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
function isHudOverlayOpen(){var h=global.HUD2D_RUNTIME;var ld=Boolean(global.PIXEL_MAP&&typeof global.PIXEL_MAP.isLinhDiModalOpen==="function"&&global.PIXEL_MAP.isLinhDiModalOpen());return Boolean((h&&(h.hudOverlayOpen||h.compassOpen))||ld);}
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
var z=rt&&rt.zone,pos=rt&&rt.pos;if(!z||!pos||z.isLayered)return false;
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
function stepWildMobs(z,dt){
if(!z||!z.isWildChunk||z.isSpecialDomain||!Array.isArray(z.entities)||!(dt>0))return;
var now=Date.now();
var props=Array.isArray(z.props)?z.props:null;
for(var i=0;i<z.entities.length;i++){
var e=z.entities[i];
if(e.kind!=="wild_mob")continue;
var curNx=e._patrolNx!=null?e._patrolNx:e.nx;
var curNy=e._patrolNy!=null?e._patrolNy:e.ny;
if(Number(e._alertUntil||0)>now&&e._alertTarget){
var adx=e._alertTarget.nx-curNx,ady=e._alertTarget.ny-curNy;
var ad=Math.hypot(adx,ady);
if(ad>0.015){
var astep=Math.min(ad,dt*0.095);
curNx=Math.max(0.14,Math.min(0.86,curNx+(adx/ad)*astep));
curNy=Math.max(0.14,Math.min(0.86,curNy+(ady/ad)*astep));
}
e._patrolNx=curNx;
e._patrolNy=curNy;
}else if(Number(e._evadedUntil||0)>now){
if(e._evadePushNx||e._evadePushNy){
var decay=Math.min(1,dt*3.2);
var stepX=(e._evadePushNx||0)*decay,stepY=(e._evadePushNy||0)*decay;
curNx=Math.max(0.14,Math.min(0.86,curNx+stepX));
curNy=Math.max(0.14,Math.min(0.86,curNy+stepY));
e._evadePushNx=(e._evadePushNx||0)*(1-decay);
e._evadePushNy=(e._evadePushNy||0)*(1-decay);
if(Math.abs(e._evadePushNx)<0.0005)e._evadePushNx=0;
if(Math.abs(e._evadePushNy)<0.0005)e._evadePushNy=0;
e._patrolNx=curNx;
e._patrolNy=curNy;
}
}else if(Array.isArray(e.patrolPts)&&e.patrolPts.length>=2){
e._alertTarget=null;
e._patrolT=(e._patrolT||0)+dt*0.42;
var u=0.5-0.5*Math.cos(e._patrolT);
var p0=e.patrolPts[0],p1=e.patrolPts[1];
e._patrolNx=p0[0]+(p1[0]-p0[0])*u;
e._patrolNy=p0[1]+(p1[1]-p0[1])*u;
}
if(props&&z.worldSize){
var nearCover=false;
var mx=(e._patrolNx!=null?e._patrolNx:e.nx)*z.worldSize.w;
var my=(e._patrolNy!=null?e._patrolNy:e.ny)*z.worldSize.h;
for(var pi=0;pi<props.length;pi++){
var pr=props[pi];
if(!pr||(pr.slug!=="bui-lau"&&pr.slug!=="tuong-gay"))continue;
if(Math.hypot(pr.nx*z.worldSize.w-mx,pr.ny*z.worldSize.h-my)<=125){nearCover=true;break;}
}
e._nearCover=nearCover;
}
}
}
function checkEdgeCrossing(z,pos,vx,vy){
if(!z||!z.isLayered||!z.worldSize||!z.outerCoord||!z.exitEdges)return null;
var ww=z.worldSize.w,wh=z.worldSize.h;
var cx=pos.x+HIT.ox+HIT.w*0.5,cy=pos.y+HIT.oy+HIT.h*0.5;
var m=24;
var dir=null,dcx=0,dcy=0;
if(cx>=ww-m&&vx>0.15){dir="E";dcx=1;}
else if(cx<=m&&vx<-0.15){dir="W";dcx=-1;}
else if(cy<=m&&vy<-0.15){dir="N";dcy=-1;}
else if(cy>=wh-m&&vy>0.15){dir="S";dcy=1;}
if(!dir)return null;
if(!z.exitEdges[dir])return{blocked:dir};
return{dir:dir,fromCx:z.outerCoord.cx,fromCy:z.outerCoord.cy,toCx:z.outerCoord.cx+dcx,toCy:z.outerCoord.cy+dcy};
}
function _distPtSeg(px,py,ax,ay,bx,by){
var dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
if(l2<=1e-9)return Math.hypot(px-ax,py-ay);
var t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l2));
return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function getWildSurfaceKind(z,px,py){
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize)return"ground";
var nx=(px+HIT.ox+HIT.w*0.5)/z.worldSize.w;
var ny=(py+HIT.oy+HIT.h*0.5)/z.worldSize.h;
// Cầu gỗ mục / đá nhảy che mặt nước & bùn bên dưới
var crs=z.crossings;
if(Array.isArray(crs)){
for(var ci=0;ci<crs.length;ci++){
var c=crs[ci];
var rx=c.rx||0.068,ry=c.ry||0.052;
if(Math.abs(nx-c.nx)<=rx&&Math.abs(ny-c.ny)<=ry)return"crossing";
}
}
var tzs=z.terrainZones;
if(Array.isArray(tzs)){
for(var ti=0;ti<tzs.length;ti++){
var tz=tzs[ti];
if(tz.kind==="river"&&Array.isArray(tz.pts)){
var hw=(tz.width||0.07)*0.55;
for(var s=0;s<tz.pts.length-1;s++){
if(_distPtSeg(nx,ny,tz.pts[s][0],tz.pts[s][1],tz.pts[s+1][0],tz.pts[s+1][1])<=hw)return"river";
}
}else if(tz.kind==="shallow_water"||tz.kind==="mud"){
var ex=(nx-tz.cx)/Math.max(0.01,tz.rx||0.07);
var ey=(ny-tz.cy)/Math.max(0.01,tz.ry||0.05);
if(ex*ex+ey*ey<=1)return tz.kind;
}
}
}
return"ground";
}
function getTerrainSpeedMult(z,px,py){
var mcd=global.MAP_COLLISION_DATA;
if(z&&z.isLayered&&mcd&&typeof mcd.hasActiveGrid==="function"&&mcd.hasActiveGrid(z.id)){
var code=mcd.getCellAtWorld(z.id,px+HIT.ox+HIT.w*0.5,py+HIT.oy+HIT.h*0.5);
if(code===3)return 0.65;
return 1;
}
var kind=getWildSurfaceKind(z,px,py);
return(kind==="river"||kind==="shallow_water"||kind==="mud")?0.85:1;
}
function getWildStealthState(z,pos,weather){
var wMod=Number(weather&&weather.stealthMod)||0;
var visMult=Number(weather&&weather.visMult)||1;
var stRef=(typeof gameState!=="undefined"&&gameState)?gameState:(global.gameState||null);
var pillStealthOn=Boolean(stRef&&Number(stRef.stealthPillUntil||0)>Date.now());
var pillBonus=pillStealthOn?((global.ALCHEMY_V2_CONFIG&&global.ALCHEMY_V2_CONFIG.SPECIAL_PILL_EFFECTS&&global.ALCHEMY_V2_CONFIG.SPECIAL_PILL_EFFECTS["dan-di-tang-khi"]&&global.ALCHEMY_V2_CONFIG.SPECIAL_PILL_EFFECTS["dan-di-tang-khi"].stealthSlipBonus)||0.25):0;
var out={active:pillStealthOn,source:pillStealthOn?"tang-khi-dan":"",coverPropId:null,weatherMod:wMod,visMult:visMult,stealthPillActive:pillStealthOn,slipChance:Math.max(0.25,Math.min(0.94,0.52+wMod+pillBonus))};
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize||!pos||!Array.isArray(z.props))return out;
var ww=z.worldSize.w,wh=z.worldSize.h;
var px=pos.x+HIT.ox+HIT.w*0.5,py=pos.y+HIT.oy+HIT.h*0.5;
var bestWall=null;
for(var i=0;i<z.props.length;i++){
var pr=z.props[i];
if(!pr)continue;
var prx=pr.nx*ww,pry=pr.ny*wh,sc=Number(pr.scale)||1;
if(pr.slug==="bui-lau"){
if(Math.hypot(px-prx,py-pry)<=46*sc){
out.active=true;out.source="bui-lau";out.coverPropId=pr.id||("prop-"+i);
out.slipChance=Math.max(0.25,Math.min(0.94,0.52+0.28+wMod));
return out;
}
}else if(pr.slug==="tuong-gay"&&!bestWall){
if(Math.abs(px-prx)<=78*sc&&Math.abs(py-pry)<=48*sc){
bestWall={id:pr.id||("prop-"+i)};
}
}
}
if(bestWall){
out.active=true;out.source="tuong-gay";out.coverPropId=bestWall.id;
out.slipChance=Math.max(0.25,Math.min(0.94,0.52+0.18+wMod));
}
return out;
}
function isShelteredUnderShrine(z,pos,weather){
var none={sheltered:false,prop:null,x:0,y:0};
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize||!pos||!weather)return none;
var wid=weather.id;
if(wid!=="rain"&&wid!=="squall"&&wid!=="tide_bleed")return none;
var ww=z.worldSize.w,wh=z.worldSize.h;
var px=pos.x+HIT.ox+HIT.w*0.5,py=pos.y+HIT.oy+HIT.h*0.5;
var list=Array.isArray(z.poiAnchors)&&z.poiAnchors.length?z.poiAnchors:(Array.isArray(z.props)?z.props:[]);
for(var i=0;i<list.length;i++){
var p=list[i];
if(!p||p.slug!=="mieu-do")continue;
var sx=p.nx*ww,sy=p.ny*wh;
var dx=px-sx,dy=py-sy;
if(Math.abs(dx)<=82&&dy>=-24&&dy<=84){
return{sheltered:true,prop:p,x:sx,y:sy};
}
}
return none;
}
function findNearbyWildPoi(z,pos,st){
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize||!pos)return null;
var ww=z.worldSize.w,wh=z.worldSize.h;
var px=pos.x+HIT.ox+HIT.w*0.5,py=pos.y+HIT.oy+HIT.h*0.5;
var list=Array.isArray(z.poiAnchors)&&z.poiAnchors.length?z.poiAnchors:(Array.isArray(z.props)?z.props:[]);
var coordKey=(z.outerCoord&&Number.isFinite(z.outerCoord.cx)&&Number.isFinite(z.outerCoord.cy))?(z.outerCoord.cx+","+z.outerCoord.cy):"";
var poiRec=(st&&st.wildPois&&coordKey&&st.wildPois[coordKey])?st.wildPois[coordKey]:null;
var curCycle=typeof global.getWildDecayCycle==="function"?global.getWildDecayCycle(st):(st&&Number.isFinite(Number(st.wildDecayCycle))?Math.floor(Number(st.wildDecayCycle)):0);
var lanternLit=typeof global.isWildLanternLit==="function"?global.isWildLanternLit(st,coordKey,curCycle):Boolean(poiRec&&poiRec.litCycle!=null&&Math.floor(Number(poiRec.litCycle))===curCycle);
var best=null,bd=Infinity;
for(var i=0;i<list.length;i++){
var p=list[i];
if(!p||(p.slug!=="mieu-do"&&p.slug!=="bia-nut"&&p.slug!=="den-dau"))continue;
var sx=p.nx*ww,sy=p.ny*wh;
var maxR=p.slug==="mieu-do"?96:78;
var d=Math.hypot(px-sx,py-sy);
if(d<=maxR&&d<bd){
bd=d;
var done=Boolean(poiRec&&poiRec.poiDone===true);
var lbl="",hint="";
if(p.slug==="mieu-do"){
lbl=done?"◈ Miếu Đổ (Đã Khảo)":"◈ Khảo Sát Miếu Đổ";
hint=done?"Có thể đứng dưới mái hiên trú mưa":"Bấm để khảo sát bàn thờ (1 lần)";
}else if(p.slug==="bia-nut"){
lbl=done?"❖ Bia Nứt (Đã Đọc)":"❖ Đọc Bia Cổ";
hint=done?"Đã ghi nhớ cổ tự trên bia":"Bấm để đọc ghi chép cổ & tìm vật rơi";
}else{
lbl=lanternLit?"🏮 Dẫn Hồn Đăng (Sáng)":"🏮 Thắp Dẫn Hồn Đăng";
hint=lanternLit?"Ánh đèn đang đẩy sương cục bộ":"Bấm để căn nhịp thắp đèn (-8 Linh Thạch)";
}
best={id:p.id||("poi-"+p.slug+"-"+i),slug:p.slug,kind:"wild_poi",nx:p.nx,ny:p.ny,x:sx,y:sy,dist:d,coordKey:coordKey,poiDone:done,lit:lanternLit,label:lbl,hint:hint};
}
}
return best;
}
function findNearbyWildMobForStealth(z,st,pos,weather){
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize||!pos)return null;
var px=pos.x+HIT.ox+HIT.w*0.5,py=pos.y+HIT.oy+HIT.h*0.5;
var visMult=Math.max(0.75,Math.min(1.1,Number(weather&&weather.visMult)||1));
var maxR=185*visMult;
var now=Date.now();
var best=null,bd=Infinity;
var vis=getVisibleEntities(z,st,pos);
for(var i=0;i<vis.length;i++){
var e=vis[i];
if(!e||e.kind!=="wild_mob")continue;
if(Number(e._evadedUntil||0)>now)continue;
var c=getEntityCenter(e,z);
var d=Math.hypot(c.x-px,c.y-py);
if(d<=maxR&&d<bd){bd=d;best={ent:e,x:c.x,y:c.y,dist:d};}
}
return best;
}
function alertNearestWildMob(z,st,targetNx,targetNy,durationMs){
if(!z||!z.isWildChunk||z.isSpecialDomain||!z.worldSize||!Array.isArray(z.entities))return null;
var tx=targetNx*z.worldSize.w,ty=targetNy*z.worldSize.h;
var now=Date.now();
var best=null,bd=Infinity;
var vis=getVisibleEntities(z,st,{x:tx-16,y:ty-16});
for(var i=0;i<vis.length;i++){
var e=vis[i];
if(!e||e.kind!=="wild_mob")continue;
var c=getEntityCenter(e,z);
var d=Math.hypot(c.x-tx,c.y-ty);
if(d<bd){bd=d;best=e;}
}
if(best){
best._evadedUntil=0;
best._alertTarget={nx:Math.max(0.14,Math.min(0.86,targetNx)),ny:Math.max(0.14,Math.min(0.86,targetNy))};
best._alertUntil=now+(Number(durationMs)||4800);
}
return best;
}
function step(rt,st,dtSec,inp,logFn){
var dt=Math.min(MOVE_CONFIG.MAX_DT,Math.max(0,_f(dtSec,0)));
var lock=isLocked(st);
if(!lock&&isHudOverlayOpen()){rt.tapTarget=null;resetMotionState(rt);return{moved:false,lockedReason:"",interacted:false,speedRatio:0};}
if(lock){rt.tapTarget=null;resetMotionState(rt);return{moved:false,lockedReason:lock,interacted:false,speedRatio:0};}
var z=rt.zone,pos=rt.pos;
stepWildMobs(z,dt);
var spd=(z&&z.isLayered?MOVE_CONFIG.LAYERED_SPEED:MOVE_CONFIG.TILE_SPEED)*getTerrainSpeedMult(z,pos.x,pos.y);
var inX=_f(inp&&inp.dx,0),inY=_f(inp&&inp.dy,0);
var targetVx=0,targetVy=0,hasInput=false,dirX=0,dirY=0;
if(inX!==0||inY!==0){
rt.tapTarget=null;
var inLen=Math.hypot(inX,inY)||1;
var mag=inLen>1?1:inLen;
dirX=inX/inLen;dirY=inY/inLen;
targetVx=dirX*spd*mag;targetVy=dirY*spd*mag;
hasInput=true;
}else if(rt.tapTarget){
if(rt.tapTarget.entityId){
var te=getVisibleEntities(z,st,pos).find(function(x){return x.id===rt.tapTarget.entityId;});
if(!te){rt.tapTarget=null;}
else{
var tc=getEntityCenter(te,z),td=Math.hypot(tc.x-(pos.x+16),tc.y-(pos.y+16));
var trigR=getEntityRadiusPx(te,z,40);
if(td<=trigR){rt.tapTarget=null;resetMotionState(rt);var ok=interact(te,z,st,logFn);return{moved:false,lockedReason:"",interacted:ok,speedRatio:0};}
dirX=(tc.x-(pos.x+16))/(td||1);dirY=(tc.y-(pos.y+16))/(td||1);
var entArrR=(z&&z.isLayered?MOVE_CONFIG.ARRIVAL_RADIUS_LAYERED:MOVE_CONFIG.ARRIVAL_RADIUS_TILE)*0.5;
var remEnt=Math.max(0,td-trigR);
var entMult=remEnt<entArrR?(0.55+0.45*(remEnt/entArrR)):1;
targetVx=dirX*spd*entMult;targetVy=dirY*spd*entMult;
hasInput=true;
}
}else{
var gx=rt.tapTarget.x-(pos.x+16),gy=rt.tapTarget.y-(pos.y+16),gd=Math.hypot(gx,gy);
if(gd<=MOVE_CONFIG.ARRIVAL_STOP_DIST){rt.tapTarget=null;}
else{
dirX=gx/gd;dirY=gy/gd;
var arrR=z&&z.isLayered?MOVE_CONFIG.ARRIVAL_RADIUS_LAYERED:MOVE_CONFIG.ARRIVAL_RADIUS_TILE;
var arrMult=gd<arrR?(MOVE_CONFIG.MIN_ARRIVAL_MULT+(1-MOVE_CONFIG.MIN_ARRIVAL_MULT)*(gd/arrR)):1;
targetVx=dirX*spd*arrMult;targetVy=dirY*spd*arrMult;
hasInput=true;
}
}
}
var curVx=_f(rt.velX,0),curVy=_f(rt.velY,0);
if(dt>0){
var tau=hasInput?MOVE_CONFIG.ACCEL_TIME:MOVE_CONFIG.DECEL_TIME;
var k=tau>0?(3/tau):25;
var blend=1-Math.exp(-k*dt);
curVx+=(targetVx-curVx)*blend;
curVy+=(targetVy-curVy)*blend;
if(!hasInput&&Math.hypot(curVx,curVy)<MOVE_CONFIG.STOP_EPS){curVx=0;curVy=0;}
}
var moved=false;
var edgeRes=null;
var portalRes=null;
if(rt._portalCooldown>0)rt._portalCooldown=Math.max(0,rt._portalCooldown-dt);
var moveOpts={canTraverseWater:Boolean(st&&st.canTraverseWater)};
if((curVx!==0||curVy!==0)&&dt>0){
var slide=moveWithSlide(z,pos,curVx*dt,curVy*dt,moveOpts);
if(slide.blockedX&&Math.abs(slide.dx)<0.05)curVx=0;
if(slide.blockedY&&Math.abs(slide.dy)<0.05)curVy=0;
var curSpd=Math.hypot(curVx,curVy);
var ratio=spd>0?Math.min(1,curSpd/spd):0;
if(slide.dist>0.05){
moved=true;rt.stuckSec=0;
rt.walkPhase=(rt.walkPhase||0)+dt*(4.5+4.5*ratio);
}else if(rt.tapTarget&&hasInput){
rt.stuckSec=(rt.stuckSec||0)+dt;
if(rt.stuckSec>0.42){rt.tapTarget=null;rt.stuckSec=0;curVx=0;curVy=0;}
}
updateFacingStable(pos,curVx,curVy);
var ex=hasInput?dirX:(curSpd>0?curVx/curSpd:0);
var ey=hasInput?dirY:(curSpd>0?curVy/curSpd:0);
edgeRes=checkEdgeCrossing(z,pos,ex,ey);
}else{
curVx=0;curVy=0;
}
var mcdStep=global.MAP_COLLISION_DATA;
if(z&&z.isLayered&&mcdStep&&typeof mcdStep.hasActiveGrid==="function"&&mcdStep.hasActiveGrid(z.id)){
var footX=pos.x+HIT.ox+HIT.w*0.5,footY=pos.y+HIT.oy+HIT.h*0.5;
var footCode=mcdStep.getCellAtWorld(z.id,footX,footY);
if(st&&typeof st==="object"){
st.terrainEffect=footCode===3?"slow":(footCode===2?"water":null);
}
if(footCode===4&&!(rt._portalCooldown>0)&&moved&&typeof mcdStep.getMapMeta==="function"){
var pMeta=mcdStep.getMapMeta(z.id);
var pCell=mcdStep.worldToCell(footX,footY);
var pList=(pMeta&&Array.isArray(pMeta.portals))?pMeta.portals:[];
for(var pi=0;pi<pList.length;pi++){
var pt=pList[pi];
if(!pt)continue;
var hitPortal=(Number(pt.col)===pCell.col&&Number(pt.row)===pCell.row)||(Array.isArray(pt.cols)&&Array.isArray(pt.rows)&&pCell.col>=pt.cols[0]&&pCell.col<=pt.cols[1]&&pCell.row>=pt.rows[0]&&pCell.row<=pt.rows[1])||(Number.isFinite(Number(pt.nx))&&Number.isFinite(Number(pt.ny))&&Math.hypot(footX-Number(pt.nx)*z.worldSize.w,footY-Number(pt.ny)*z.worldSize.h)<=Number(pt.radiusPx||32));
if(hitPortal){
rt._portalCooldown=1.2;
portalRes=pt;
break;
}
}
}
}else if(st&&typeof st==="object"&&st.terrainEffect){
st.terrainEffect=null;
}
rt.velX=curVx;rt.velY=curVy;
rt.speedRatio=spd>0?Math.min(1,Math.hypot(curVx,curVy)/spd):0;
if(Array.isArray(rt.trail)){
for(var i=rt.trail.length-1;i>=0;i--){rt.trail[i].life-=dt;if(rt.trail[i].life<=0)rt.trail.splice(i,1);}
if(moved){
var last=rt.trail[rt.trail.length-1];
if(!last||Math.hypot(pos.x+16-last.x,pos.y+26-last.y)>=(z&&z.isLayered?20:12)){
var tPeak=Math.max(_f(st.ghostTaint,0),_f(st.mutTaint,0));
rt.trail.push({x:pos.x+16,y:pos.y+26,life:2.2,blood:tPeak>=50});
if(rt.trail.length>16)rt.trail.shift();
}
}
}
var savedPos={zoneId:z.id,x:Math.round(pos.x),y:Math.round(pos.y),facing:pos.facing};
if(z&&z.isLayered)savedPos.layoutVersion=z.layoutVersion||1;
st.pixelMapPos=savedPos;
stepFogVeil(rt,st,dt);
return{moved:moved,lockedReason:"",interacted:false,speedRatio:rt.speedRatio,edgeTransition:edgeRes&&!edgeRes.blocked?edgeRes:null,edgeBlocked:edgeRes&&edgeRes.blocked?edgeRes.blocked:null,portalTransition:portalRes};
}
function worldToScreen(wx,wy){return global.PIXEL_MAP&&typeof global.PIXEL_MAP.worldToScreen==="function"?global.PIXEL_MAP.worldToScreen(wx,wy):null;}
function screenToWorld(sx,sy){return global.PIXEL_MAP&&typeof global.PIXEL_MAP.screenToWorld==="function"?global.PIXEL_MAP.screenToWorld(sx,sy):null;}
global.PIXEL_MAP_ENGINE={TILE_SIZE:TS,HITBOX:HIT,MOVE_CONFIG:MOVE_CONFIG,pointInPoly:pointInPoly,isLocked:isLocked,tileIdAt:tileIdAt,isSolidAtTile:isSolidAtTile,canOccupy:canOccupy,moveWithSlide:moveWithSlide,updateFacingStable:updateFacingStable,resetMotionState:resetMotionState,getWildSurfaceKind:getWildSurfaceKind,getTerrainSpeedMult:getTerrainSpeedMult,getWildStealthState:getWildStealthState,isShelteredUnderShrine:isShelteredUnderShrine,findNearbyWildPoi:findNearbyWildPoi,findNearbyWildMobForStealth:findNearbyWildMobForStealth,alertNearestWildMob:alertNearestWildMob,getSpawnPos:getSpawnPos,ensurePos:ensurePos,getSenseRadiusPx:getSenseRadiusPx,isHiddenClaimed:isHiddenClaimed,getEntityCenter:getEntityCenter,getEntityRadiusPx:getEntityRadiusPx,getVisibleEntities:getVisibleEntities,findNearbyEntity:findNearbyEntity,getEntityPriorityBias:getEntityPriorityBias,interact:interact,step:step,stepFogVeil:stepFogVeil,isHudOverlayOpen:isHudOverlayOpen,worldToScreen:worldToScreen,screenToWorld:screenToWorld,setPendingWildMob:setPendingWildMob,getPendingWildMob:getPendingWildMob,markPendingWildMobVictory:markPendingWildMobVictory,clearPendingWildMob:clearPendingWildMob};
})(typeof window!=="undefined"?window:globalThis);
