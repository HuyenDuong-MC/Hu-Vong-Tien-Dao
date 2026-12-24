(function(global){
"use strict";
var VIEW_W=448,VIEW_H=288,TS=32;
var atlasCache=new Map();
var rt={mounted:false,wrap:null,canvas:null,ctx:null,hudName:null,hudPos:null,lockEl:null,hintEl:null,actBtn:null,zone:null,pos:null,camX:0,camY:0,walkPhase:0,trail:[],ripples:[],tapTarget:null,stuckSec:0,keys:{},pad:{up:false,down:false,left:false,right:false},rafId:null,lastMs:0,elapsed:0,lastSaveAt:0,wasMoving:false,listeners:[]};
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
function drawEnt(ctx,e,cx,cy,t,z,st){
var sx=Math.floor(e.x*TS-cx),sy=Math.floor(e.y*TS-cy),p=z.palette;
if(sx<-40||sy<-40||sx>VIEW_W+8||sy>VIEW_H+8)return;
var bob=Math.round(Math.sin(t*3.2+e.x)*1.5);
if(e.kind==="portal"){
ctx.fillStyle=p.ac;ctx.globalAlpha=0.35+0.25*Math.sin(t*4);ctx.fillRect(sx+6,sy+4,20,24);ctx.globalAlpha=1;
ctx.fillStyle="#e8f9f7";ctx.fillRect(sx+12,sy+8,8,16);ctx.fillStyle=p.ac;ctx.fillRect(sx+14,sy+10,4,12);
}else if(e.kind==="leyline"){
var done=Boolean(st&&st.leylineScoutDoneForEntry);
ctx.fillStyle="#2b333c";ctx.fillRect(sx+9,sy+6,14,22);ctx.fillStyle="#45505c";ctx.fillRect(sx+11,sy+4,10,4);
ctx.fillStyle=done?"#5c6670":p.ac;ctx.fillRect(sx+14,sy+10,4,12);if(!done){ctx.globalAlpha=0.35+0.25*Math.sin(t*5);ctx.fillRect(sx+11,sy+8,10,16);ctx.globalAlpha=1;}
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
function drawPlayer(ctx,pos,cx,cy,t,phase,moving){
var sx=Math.floor(pos.x-cx),sy=Math.floor(pos.y-cy);
var step=moving?Math.round(Math.sin(phase)*2):0;
ctx.fillStyle="rgba(0,0,0,0.45)";ctx.fillRect(sx+8,sy+26,16,5);
ctx.fillStyle="#182028";ctx.fillRect(sx+10,sy+13,12,14);
ctx.fillStyle="#cfd8e3";ctx.fillRect(sx+12,sy+13,8,12);
ctx.fillStyle="#7fd1c9";ctx.fillRect(sx+15,sy+15,2,10);
ctx.fillStyle="#12161b";ctx.fillRect(sx+10,sy+25+Math.max(0,step),4,4);ctx.fillRect(sx+18,sy+25+Math.max(0,-step),4,4);
ctx.fillStyle="#e2c7ab";ctx.fillRect(sx+11,sy+7,10,7);
ctx.fillStyle="#0f1216";ctx.fillRect(sx+10,sy+3,12,5);ctx.fillRect(sx+13,sy+1,6,3);
if(pos.facing==="left"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+12,sy+10,2,2);}else if(pos.facing==="right"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+18,sy+10,2,2);}else if(pos.facing==="down"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+13,sy+10,2,2);ctx.fillRect(sx+17,sy+10,2,2);}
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
function renderFrame(st,moving){
if(!rt.ctx||!rt.zone||!rt.pos)return;
var ctx=rt.ctx,z=rt.zone,t=rt.elapsed,ww=z.w*TS,wh=z.h*TS;
rt.camX=Math.max(0,Math.min(Math.max(0,ww-VIEW_W),rt.pos.x+16-VIEW_W/2));
rt.camY=Math.max(0,Math.min(Math.max(0,wh-VIEW_H),rt.pos.y+16-VIEW_H/2));
var cx=Math.floor(rt.camX),cy=Math.floor(rt.camY);
ctx.imageSmoothingEnabled=false;ctx.fillStyle="#080b0f";ctx.fillRect(0,0,VIEW_W,VIEW_H);
var atlas=buildAtlas(z);
var tx0=Math.max(0,Math.floor(cx/TS)),ty0=Math.max(0,Math.floor(cy/TS));
var tx1=Math.min(z.w-1,Math.ceil((cx+VIEW_W)/TS)),ty1=Math.min(z.h-1,Math.ceil((cy+VIEW_H)/TS));
for(var ty=ty0;ty<=ty1;ty++){for(var tx=tx0;tx<=tx1;tx++){var tid=global.PIXEL_MAP_ENGINE.tileIdAt(z,tx,ty);ctx.drawImage(atlas,tid*TS,0,TS,TS,tx*TS-cx,ty*TS-cy,TS,TS);}}
for(var i=0;i<rt.trail.length;i++){var tr=rt.trail[i];ctx.fillStyle=tr.blood?"#9e2432":z.palette.fo;ctx.globalAlpha=Math.max(0,tr.life/2.2)*0.45;ctx.fillRect(Math.floor(tr.x-cx-2),Math.floor(tr.y-cy-1),4,3);}ctx.globalAlpha=1;
for(var r=rt.ripples.length-1;r>=0;r--){var rp=rt.ripples[r];rp.life-=0.03;if(rp.life<=0){rt.ripples.splice(r,1);continue;}ctx.strokeStyle=z.palette.ac;ctx.globalAlpha=rp.life;ctx.lineWidth=1;ctx.strokeRect(Math.floor(rp.x-cx-(1-rp.life)*10),Math.floor(rp.y-cy-(1-rp.life)*10),Math.floor((1-rp.life)*20+4),Math.floor((1-rp.life)*20+4));}ctx.globalAlpha=1;
var list=global.PIXEL_MAP_ENGINE.getVisibleEntities(z,st,rt.pos).map(function(e){return{y:e.y*TS+16,t:"e",e:e};});
list.push({y:rt.pos.y+18,t:"p"});list.sort(function(a,b){return a.y-b.y;});
for(var k=0;k<list.length;k++){if(list[k].t==="p")drawPlayer(ctx,rt.pos,cx,cy,t,rt.walkPhase,moving);else drawEnt(ctx,list[k].e,cx,cy,t,z,st);}
ctx.fillStyle=z.palette.fo;ctx.globalAlpha=0.14;for(var m=0;m<8;m++){var mx=((m*97+t*(10+m*2))%(VIEW_W+60))-30,my=(m*43+Math.sin(t+m)*8)%VIEW_H;ctx.fillRect(Math.floor(mx),Math.floor(my),28,5);}ctx.globalAlpha=1;
paintFog(ctx,z,cx,cy);
if(st&&st.activeZoneMutation){ctx.fillStyle=st.activeZoneMutation.type==="ghost_tide"?"rgba(155,28,48,0.14)":"rgba(110,42,130,0.14)";ctx.fillRect(0,0,VIEW_W,VIEW_H);}
}
function getDir(){var dx=(rt.keys.ArrowRight||rt.keys.KeyD||rt.pad.right?1:0)-(rt.keys.ArrowLeft||rt.keys.KeyA||rt.pad.left?1:0);var dy=(rt.keys.ArrowDown||rt.keys.KeyS||rt.pad.down?1:0)-(rt.keys.ArrowUp||rt.keys.KeyW||rt.pad.up?1:0);return{dx:dx,dy:dy};}
function updateHud(st,lock){
if(!rt.zone||!rt.pos)return;
if(rt.hudName)rt.hudName.textContent=rt.zone.name;
if(rt.hudPos)rt.hudPos.textContent=Math.floor((rt.pos.x+16)/TS)+","+Math.floor((rt.pos.y+16)/TS);
if(rt.lockEl){rt.lockEl.hidden=!lock;rt.lockEl.textContent=lock||"";}
var near=!lock?global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46):null;
if(rt.hintEl)rt.hintEl.textContent=lock?("Tạm dừng: "+lock):(near?(near.name+" • "+near.hint):"Giữ phím hoặc chạm đất để đi");
if(rt.actBtn)rt.actBtn.disabled=Boolean(lock||!near);
}
function interactNearby(){var st=getSt();if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return false;var e=global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46);return e?global.PIXEL_MAP_ENGINE.interact(e,rt.zone,st,getLog()):false;}
function setLegacyDPadHidden(hidden){
rt.legacyPadHidden=Boolean(hidden);
if(!rt.wrap)return;
rt.wrap.classList.toggle("hv-hud2d-on",rt.legacyPadHidden);
var pad=rt.wrap.querySelector(".hv-pm-pad");if(pad)pad.style.display=rt.legacyPadHidden?"none":"";
if(rt.legacyPadHidden){rt.pad={up:false,down:false,left:false,right:false};}
}
function pushHudSnapshot(st,dt){
var c=global.HUD2D_CONTROLLER;if(!c||!st||typeof c.flush!=="function")return;
var f=rt.pos&&rt.pos.facing,deg=f==="right"?90:f==="down"?180:f==="left"?270:0;
var decay=0;try{if(typeof WORLD_DECAY!=="undefined"&&WORLD_DECAY.isHacTrieuActive(st))decay=1;}catch(e){}
var w=st.weather&&st.weather.id?[{id:st.weather.id,turnsLeft:Number(st.weather.turnsLeft)||0}]:[];
c.flush({hp:Number(st.hp)||0,maxHp:Number(st.maxHp)||100,mind:Number(st.minhHon)||0,decayRatio:decay,ghostTaint:Number(st.ghostTaint)||0,mutTaint:Number(st.mutTaint)||0,compassDeg:deg,weatherList:w,charName:typeof getDisplayCharacterName==="function"?getDisplayCharacterName(st):(st.characterName||"")},dt);
}
function stopLoop(){if(rt.rafId!=null&&typeof cancelAnimationFrame==="function"){cancelAnimationFrame(rt.rafId);rt.rafId=null;}rt.lastMs=0;}
function tick(now){
if(!rt.mounted||document.hidden){stopLoop();return;}
var pane=document.getElementById("pane-stage");if(pane&&pane.offsetParent===null){stopLoop();return;}
var dt=rt.lastMs>0?Math.min(0.05,Math.max(0,(now-rt.lastMs)/1000)):0;rt.lastMs=now;rt.elapsed+=dt;
var st=getSt();syncZone(st);
var res=global.PIXEL_MAP_ENGINE.step(rt,st,dt,getDir(),getLog());
renderFrame(st,res.moved);updateHud(st,res.lockedReason);pushHudSnapshot(st,dt);
var ms=Date.now();
if(res.moved&&ms-rt.lastSaveAt>1800){saveSt(st);rt.lastSaveAt=ms;}else if(rt.wasMoving&&!res.moved){saveSt(st);rt.lastSaveAt=ms;}rt.wasMoving=res.moved;
if(res.lockedReason){stopLoop();return;}
rt.rafId=requestAnimationFrame(tick);
}
function startLoop(){if(rt.rafId==null&&rt.mounted&&!document.hidden&&typeof requestAnimationFrame==="function"){rt.lastMs=0;rt.rafId=requestAnimationFrame(tick);}}
function syncZone(st){
if(!st||typeof global.getCurrentMapZone!=="function")return;
var cur=global.getCurrentMapZone(st),zid=cur&&cur.id?cur.id:"vong-the-bien-gioi";
if(!rt.zone||rt.zone.id!==zid){rt.zone=global.PIXEL_MAP_DATA.getZone(zid);rt.trail=[];rt.tapTarget=null;rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}else if(!rt.pos){rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}
}
function mountDom(){
var panel=document.getElementById("world-map-panel");if(!panel)return false;
var body=document.getElementById("map-zone-collapsible-body");
var w=document.createElement("div");w.id="hv-pm-wrap";w.className="hv-pm-wrap";
w.innerHTML="<div class=\"hv-pm-hud\"><b id=\"hv-pm-name\">Vọng Thê Biên Giới</b><span id=\"hv-pm-pos\">8,8</span></div><div class=\"hv-pm-stage\"><canvas id=\"hv-pm-canvas\" class=\"hv-pm-canvas\" width=\"448\" height=\"288\"></canvas><div id=\"hv-pm-lock\" class=\"hv-pm-lock\" hidden></div></div><div class=\"hv-pm-bar\"><div class=\"hv-pm-pad\"><button type=\"button\" class=\"hv-pm-btn hv-pm-u\" data-dir=\"up\" aria-label=\"Đi lên\">▲</button><button type=\"button\" class=\"hv-pm-btn hv-pm-l\" data-dir=\"left\" aria-label=\"Đi trái\">◄</button><button type=\"button\" class=\"hv-pm-btn hv-pm-d\" data-dir=\"down\" aria-label=\"Đi xuống\">▼</button><button type=\"button\" class=\"hv-pm-btn hv-pm-r\" data-dir=\"right\" aria-label=\"Đi phải\">►</button></div><div class=\"hv-pm-side\"><div id=\"hv-pm-hint\" class=\"hv-pm-hint\">Giữ phím hoặc chạm đất để đi</div><button type=\"button\" id=\"hv-pm-act\" class=\"hv-pm-btn hv-pm-act\" disabled>Chạm Mở</button></div></div>";
if(body)panel.insertBefore(w,body);else panel.appendChild(w);
rt.wrap=w;rt.canvas=w.querySelector("#hv-pm-canvas");rt.ctx=rt.canvas.getContext("2d");rt.hudName=w.querySelector("#hv-pm-name");rt.hudPos=w.querySelector("#hv-pm-pos");rt.lockEl=w.querySelector("#hv-pm-lock");rt.hintEl=w.querySelector("#hv-pm-hint");rt.actBtn=w.querySelector("#hv-pm-act");
return true;
}
function bindAll(){
listen(rt.canvas,"pointerdown",function(ev){var st=getSt();if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isLocked(st))return;var r=rt.canvas.getBoundingClientRect();if(!r.width||!r.height)return;var wx=((ev.clientX-r.left)/r.width)*VIEW_W+rt.camX,wy=((ev.clientY-r.top)/r.height)*VIEW_H+rt.camY;var hit=null,bd=28;global.PIXEL_MAP_ENGINE.getVisibleEntities(rt.zone,st,rt.pos).forEach(function(e){var c=global.PIXEL_MAP_ENGINE.getEntityCenter(e),d=Math.hypot(c.x-wx,c.y-wy);if(d<=bd){bd=d;hit=e;}});if(hit){var hc=global.PIXEL_MAP_ENGINE.getEntityCenter(hit);rt.tapTarget={x:hc.x,y:hc.y,entityId:hit.id};rt.ripples.push({x:hc.x,y:hc.y,life:1});}else{rt.tapTarget={x:wx,y:wy,entityId:null};rt.ripples.push({x:wx,y:wy,life:1});}if(rt.ripples.length>6)rt.ripples.shift();startLoop();});
rt.wrap.querySelectorAll("button[data-dir]").forEach(function(b){var d=b.dataset.dir;var down=function(ev){ev.preventDefault();rt.pad[d]=true;b.classList.add("is-down");startLoop();};var up=function(){rt.pad[d]=false;b.classList.remove("is-down");};listen(b,"pointerdown",down);listen(b,"pointerup",up);listen(b,"pointercancel",up);listen(b,"pointerleave",up);});
listen(rt.actBtn,"click",function(){interactNearby();});
listen(window,"keydown",function(ev){if(ev.target&&(ev.target.tagName==="INPUT"||ev.target.tagName==="TEXTAREA"||ev.target.tagName==="SELECT"))return;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"].includes(ev.code)){rt.keys[ev.code]=true;if(rt.mounted&&!global.PIXEL_MAP_ENGINE.isLocked(getSt()))startLoop();}else if(ev.code==="KeyE"){interactNearby();}});
listen(window,"keyup",function(ev){rt.keys[ev.code]=false;});
listen(document,"visibilitychange",function(){if(document.hidden)stopLoop();else sync(getSt());});
}
function destroy(){stopLoop();for(var i=0;i<rt.listeners.length;i++){var a=rt.listeners[i];if(a[0]&&a[0].removeEventListener)a[0].removeEventListener(a[1],a[2],a[3]);}rt.listeners=[];if(rt.wrap&&rt.wrap.parentNode)rt.wrap.parentNode.removeChild(rt.wrap);rt.mounted=false;rt.wrap=null;rt.canvas=null;rt.ctx=null;rt.keys={};rt.pad={up:false,down:false,left:false,right:false};rt.fogNodes=null;rt.fogCanvas=null;rt.fogImg=null;rt.fogZoneId=null;}
function init(){destroy();if(typeof document==="undefined"||!global.PIXEL_MAP_DATA||!global.PIXEL_MAP_ENGINE)return false;if(!mountDom())return false;rt.mounted=true;bindAll();setLegacyDPadHidden(rt.legacyPadHidden);sync(getSt());if(global.HUD2D_CONTROLLER&&global.HUD2D_CONTROLLER.attach)global.HUD2D_CONTROLLER.attach();return true;}
function sync(st){if(!rt.mounted){init();if(!rt.mounted)return;}syncZone(st);var lock=global.PIXEL_MAP_ENGINE.isLocked(st);renderFrame(st,false);updateHud(st,lock);if(!lock)startLoop();else stopLoop();}
global.PIXEL_MAP={setLegacyDPadHidden:setLegacyDPadHidden,getWrap:function(){return rt.wrap;},init:init,destroy:destroy,sync:sync,interactNearby:interactNearby,getRuntime:function(){return rt;}};
})(typeof window!=="undefined"?window:globalThis);
