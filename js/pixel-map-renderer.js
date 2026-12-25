(function(global){
"use strict";
var VIEW_W=448,VIEW_H=288,TS=32;
var atlasCache=new Map();
var layerCache=new Map();
var PLAYER_SPRITE_URLS={idle:"assets/sprites/player/idle.png",walk1:"assets/sprites/player/walk-1.png",walk2:"assets/sprites/player/walk-2.png",attack:"assets/sprites/player/attack.png"};
var PLAYER_SPRITES_ENABLED=true;
var rt={mounted:false,wrap:null,stage:null,canvas:null,ctx:null,hudName:null,hudPos:null,lockEl:null,hintEl:null,actBtn:null,zone:null,pos:null,camX:0,camY:0,walkPhase:0,walkTime:0,attackTimer:0,animFrame:"idle",trail:[],ripples:[],tapTarget:null,stuckSec:0,keys:{},pad:{up:false,down:false,left:false,right:false},rafId:null,lastMs:0,elapsed:0,lastSaveAt:0,wasMoving:false,listeners:[],activeMapId:null,lastGameZoneId:null,debugOverlay:false};
function preloadPlayerSprites(){
if(!PLAYER_SPRITES_ENABLED)return;
Object.keys(PLAYER_SPRITE_URLS).forEach(function(k){loadLayerImage(PLAYER_SPRITE_URLS[k]);});
}
function loadLayerImage(url){
if(!url||typeof Image==="undefined")return{img:null,status:"error"};
if(layerCache.has(url))return layerCache.get(url);
var entry={img:new Image(),status:"loading",url:url};
entry.img.onload=function(){entry.status="ready";if(rt.mounted&&rt.zone&&rt.zone.isLayered)renderFrame(getSt(),false);};
entry.img.onerror=function(){entry.status="error";if(rt.mounted&&rt.zone&&rt.zone.isLayered)renderFrame(getSt(),false);};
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
function pickPlayerAnimFrame(moving){
if(rt.attackTimer>0)return"attack";
if(moving)return(Math.floor(rt.walkTime/0.15)%2===0)?"walk1":"walk2";
return"idle";
}
function drawPlayer(ctx,pos,cx,cy,t,phase,moving){
var sx=Math.floor(pos.x-cx),sy=Math.floor(pos.y-cy);
var frameKey=pickPlayerAnimFrame(moving);
rt.animFrame=frameKey==="walk1"?"walk-1":(frameKey==="walk2"?"walk-2":frameKey);
var footX=sx+16,footY=sy+28;
var isLayered=Boolean(rt.zone&&rt.zone.isLayered);
ctx.save();
ctx.fillStyle="rgba(8,10,12,0.44)";
ctx.beginPath();ctx.ellipse(footX,footY,isLayered?13:10,isLayered?5:4,0,0,Math.PI*2);ctx.fill();
ctx.restore();
if(PLAYER_SPRITES_ENABLED){
var spEnt=loadLayerImage(PLAYER_SPRITE_URLS[frameKey]||PLAYER_SPRITE_URLS.idle);
if(spEnt&&spEnt.status==="ready"&&spEnt.img&&spEnt.img.naturalHeight>0){
var targetH=frameKey==="attack"?(isLayered?56:44):(isLayered?52:40);
var scale=targetH/spEnt.img.naturalHeight,dw=spEnt.img.naturalWidth*scale,dh=targetH;
ctx.save();
ctx.imageSmoothingEnabled=true;
ctx.translate(footX,footY);
if(pos.facing==="left")ctx.scale(-1,1);
ctx.drawImage(spEnt.img,-dw*0.5,-dh+2,dw,dh);
ctx.restore();
return;
}
}
var step=moving?Math.round(Math.sin(phase)*2):0;
ctx.fillStyle="#182028";ctx.fillRect(sx+10,sy+13,12,14);
ctx.fillStyle="#cfd8e3";ctx.fillRect(sx+12,sy+13,8,12);
ctx.fillStyle="#7fd1c9";ctx.fillRect(sx+15,sy+15,2,10);
ctx.fillStyle="#12161b";ctx.fillRect(sx+10,sy+25+Math.max(0,step),4,4);ctx.fillRect(sx+18,sy+25+Math.max(0,-step),4,4);
ctx.fillStyle="#e2c7ab";ctx.fillRect(sx+11,sy+7,10,7);
ctx.fillStyle="#0f1216";ctx.fillRect(sx+10,sy+3,12,5);ctx.fillRect(sx+13,sy+1,6,3);
if(pos.facing==="left"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+12,sy+10,2,2);}else if(pos.facing==="right"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+18,sy+10,2,2);}else if(pos.facing==="down"){ctx.fillStyle="#0f1216";ctx.fillRect(sx+13,sy+10,2,2);ctx.fillRect(sx+17,sy+10,2,2);}
if(rt.attackTimer>0){
ctx.save();ctx.strokeStyle="#e8f3f1";ctx.lineWidth=2;ctx.beginPath();
var dirSign=pos.facing==="left"?-1:1;
ctx.arc(footX+dirSign*8,sy+16,12,dirSign>0?-0.9:2.2,dirSign>0?0.9:4.0);
ctx.stroke();ctx.restore();
}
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
function getLayeredTransform(z,cw,ch){
var ww=(z&&z.worldSize&&z.worldSize.w)||1600,wh=(z&&z.worldSize&&z.worldSize.h)||900;
var scale=Math.min(cw/ww,ch/wh);
var ox=(cw-ww*scale)*0.5,oy=(ch-wh*scale)*0.5;
return{ww:ww,wh:wh,scale:scale,ox:ox,oy:oy};
}
function screenToWorld(clientX,clientY){
if(!rt.canvas||!rt.zone)return null;
var r=rt.canvas.getBoundingClientRect();
if(!r.width||!r.height)return null;
if(rt.zone.isLayered){
var tr=getLayeredTransform(rt.zone,r.width,r.height);
var wx=(clientX-r.left-tr.ox)/tr.scale;
var wy=(clientY-r.top-tr.oy)/tr.scale;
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
function drawLayeredFog(ctx,tr,t){
ctx.save();
var cx=tr.ww*0.5,cy=tr.wh*0.5,rad=Math.hypot(tr.ww,tr.wh)*0.56;
var vig=ctx.createRadialGradient(cx,cy,rad*0.42,cx,cy,rad);
vig.addColorStop(0,"rgba(12,17,22,0)");
vig.addColorStop(0.72,"rgba(14,20,26,0.16)");
vig.addColorStop(1,"rgba(10,14,19,0.52)");
ctx.fillStyle=vig;ctx.fillRect(0,0,tr.ww,tr.wh);
for(var i=0;i<5;i++){
var fx=((i*340+t*(14+i*3))%(tr.ww+360))-180;
var fy=(i<2?tr.wh*(0.06+i*0.05):tr.wh*(0.84+(i-2)*0.05))+Math.sin(t*0.7+i)*10;
var fr=160+i*24;
var fg=ctx.createRadialGradient(fx,fy,10,fx,fy,fr);
fg.addColorStop(0,"rgba(170,192,202,0.12)");
fg.addColorStop(1,"rgba(170,192,202,0)");
ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,fr,0,Math.PI*2);ctx.fill();
}
ctx.restore();
}
function drawLayeredDebug(ctx,z,tr){
ctx.save();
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
function renderLayeredFrame(ctx,z,st,moving){
ensureCanvasSize(z);
var cw=rt.canvas.width,ch=rt.canvas.height,t=rt.elapsed;
var tr=getLayeredTransform(z,cw,ch);
ctx.save();
ctx.imageSmoothingEnabled=true;
ctx.fillStyle="#080b0f";ctx.fillRect(0,0,cw,ch);
ctx.translate(tr.ox,tr.oy);
ctx.scale(tr.scale,tr.scale);
var gEnt=loadLayerImage(z.layers&&z.layers.ground);
var sEnt=loadLayerImage(z.layers&&z.layers.structures);
if(gEnt.status==="ready")ctx.drawImage(gEnt.img,0,0,tr.ww,tr.wh);
else drawLayeredFallback(ctx,z,tr);
if(sEnt.status==="ready")ctx.drawImage(sEnt.img,0,0,tr.ww,tr.wh);
for(var i=0;i<rt.trail.length;i++){var trl=rt.trail[i];ctx.fillStyle=trl.blood?"#9e2432":"#9bb0be";ctx.globalAlpha=Math.max(0,trl.life/2.2)*0.45;ctx.fillRect(trl.x-4,trl.y-2,8,5);}ctx.globalAlpha=1;
for(var r=rt.ripples.length-1;r>=0;r--){var rp=rt.ripples[r];rp.life-=0.03;if(rp.life<=0){rt.ripples.splice(r,1);continue;}ctx.strokeStyle="#7fd1c9";ctx.globalAlpha=rp.life;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(rp.x,rp.y,(1-rp.life)*26+6,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
ctx.save();ctx.translate(rt.pos.x+16,rt.pos.y+16);ctx.scale(1.65,1.65);ctx.translate(-16,-16);
ctx.imageSmoothingEnabled=false;
drawPlayer(ctx,{x:0,y:0,facing:rt.pos.facing},0,0,t,rt.walkPhase,moving);
ctx.restore();
ctx.imageSmoothingEnabled=true;
drawLayeredLights(ctx,z,tr,t);
drawLayeredFog(ctx,tr,t);
if(rt.debugOverlay)drawLayeredDebug(ctx,z,tr);
ctx.restore();
}
function renderFrame(st,moving){
if(!rt.ctx||!rt.zone||!rt.pos)return;
if(rt.zone.isLayered){renderLayeredFrame(rt.ctx,rt.zone,st,moving);return;}
ensureCanvasSize(rt.zone);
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
function resetStick(){
rt.stick={active:false,pointerId:null,startX:0,startY:0,vx:0,vy:0,dragging:false};
if(rt.stickEl)rt.stickEl.hidden=true;
if(rt.stickKnob)rt.stickKnob.style.transform="translate(-50%,-50%)";
}
function getDir(){
var st=getSt();
if(global.PIXEL_MAP_ENGINE&&(global.PIXEL_MAP_ENGINE.isHudOverlayOpen()||global.PIXEL_MAP_ENGINE.isLocked(st)))return{dx:0,dy:0};
if(rt.stick&&rt.stick.dragging&&(rt.stick.vx||rt.stick.vy))return{dx:rt.stick.vx,dy:rt.stick.vy};
var dx=(rt.keys.ArrowRight||rt.keys.KeyD?1:0)-(rt.keys.ArrowLeft||rt.keys.KeyA?1:0);
var dy=(rt.keys.ArrowDown||rt.keys.KeyS?1:0)-(rt.keys.ArrowUp||rt.keys.KeyW?1:0);
return{dx:dx,dy:dy};
}
function updateHud(st,lock){
if(!rt.zone||!rt.pos)return;
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone.isLayered));
var ovOpen=Boolean(global.PIXEL_MAP_ENGINE&&global.PIXEL_MAP_ENGINE.isHudOverlayOpen());
if(rt.lockEl){rt.lockEl.hidden=!lock||ovOpen;rt.lockEl.textContent=lock||"";}
var near=!lock&&!ovOpen?global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46):null;
if(rt.hintEl)rt.hintEl.textContent=lock?("Tạm dừng: "+lock):(near?(near.name+" • "+near.hint):"Giữ kéo trái hoặc chạm đất để đi");
if(rt.actBtn){
rt.actBtn.disabled=Boolean(lock||ovOpen||!near);
rt.actBtn.hidden=Boolean(lock||ovOpen||!near);
if(near)rt.actBtn.textContent=near.kind==="city_gate"?"⛩ Mở Cổng Thành":(near.kind==="portal"?"⛩ Đổi Khu":"✦ "+near.name);
}
}
function interactNearby(){var st=getSt();if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return false;var e=global.PIXEL_MAP_ENGINE.findNearbyEntity(rt.zone,st,rt.pos,46);return e?global.PIXEL_MAP_ENGINE.interact(e,rt.zone,st,getLog()):false;}
function setLegacyDPadHidden(hidden){
rt.legacyPadHidden=Boolean(hidden);
if(rt.wrap)rt.wrap.classList.toggle("hv-hud2d-on",rt.legacyPadHidden);
}
function pushHudSnapshot(st,dt){
var c=global.HUD2D_CONTROLLER;if(!c||!st||typeof c.flush!=="function")return;
var f=rt.pos&&rt.pos.facing,deg=f==="right"?90:f==="down"?180:f==="left"?270:0;
var decay=0;try{if(typeof WORLD_DECAY!=="undefined"&&WORLD_DECAY.isHacTrieuActive(st))decay=1;}catch(e){}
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
c.flush({hp:Number(st.hp)||0,maxHp:Number(st.maxHp)||100,mind:mindPct,decayRatio:decay,ghostTaint:Number(st.ghostTaint)||0,mutTaint:Number(st.mutTaint)||0,compassDeg:deg,weatherList:w,charName:charName},dt);
}
function stopLoop(){if(rt.rafId!=null&&typeof cancelAnimationFrame==="function"){cancelAnimationFrame(rt.rafId);rt.rafId=null;}rt.lastMs=0;}
function isStagePaneHidden(){
var pane=document.getElementById("pane-stage");
if(!pane)return false;
if(!pane.classList.contains("is-open"))return true;
if(typeof getComputedStyle==="function"&&getComputedStyle(pane).display==="none")return true;
return false;
}
function tick(now){
if(!rt.mounted||document.hidden){stopLoop();return;}
if(isStagePaneHidden()){stopLoop();return;}
var dt=rt.lastMs>0?Math.min(0.05,Math.max(0,(now-rt.lastMs)/1000)):0;rt.lastMs=now;rt.elapsed+=dt;
if(rt.attackTimer>0)rt.attackTimer=Math.max(0,rt.attackTimer-dt);
var st=getSt();syncZone(st);
var res=global.PIXEL_MAP_ENGINE.step(rt,st,dt,getDir(),getLog());
if(res.moved)rt.walkTime=(rt.walkTime||0)+dt;
else rt.walkTime=0;
renderFrame(st,res.moved);updateHud(st,res.lockedReason);pushHudSnapshot(st,dt);
var ms=Date.now();
if(res.moved&&ms-rt.lastSaveAt>1800){saveSt(st);rt.lastSaveAt=ms;}else if(rt.wasMoving&&!res.moved){saveSt(st);rt.lastSaveAt=ms;}rt.wasMoving=res.moved;
if(res.lockedReason){resetStick();stopLoop();return;}
rt.rafId=requestAnimationFrame(tick);
}
function startLoop(){if(rt.rafId==null&&rt.mounted&&!document.hidden&&typeof requestAnimationFrame==="function"){rt.lastMs=0;rt.rafId=requestAnimationFrame(tick);}}
function syncZone(st){
if(!st)return;
var safeId=(global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi";
var cur=typeof global.getCurrentMapZone==="function"?global.getCurrentMapZone(st):null;
var gameZid=cur&&cur.id?cur.id:"vong-the-bien-gioi";
if(!rt.activeMapId){
rt.lastGameZoneId=gameZid;
rt.activeMapId=(st.pixelMapPos&&st.pixelMapPos.zoneId&&st.pixelMapPos.zoneId!==safeId&&gameZid!=="vong-the-bien-gioi")?gameZid:safeId;
}else if(gameZid!==rt.lastGameZoneId){
rt.lastGameZoneId=gameZid;
rt.activeMapId=gameZid;
var zb=document.getElementById("map-zone-collapsible-body");
if(zb)zb.classList.add("is-collapsed");
}
var zid=rt.activeMapId||safeId;
if(!rt.zone||rt.zone.id!==zid){rt.zone=global.PIXEL_MAP_DATA.getZone(zid);rt.trail=[];rt.tapTarget=null;rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}else if(!rt.pos){rt.pos=global.PIXEL_MAP_ENGINE.ensurePos(st,rt.zone);}
if(rt.canvas)rt.canvas.classList.toggle("is-layered",Boolean(rt.zone&&rt.zone.isLayered));
}
function ensureDrawerCloseButtons(){
var mapBody=document.getElementById("map-zone-collapsible-body");
if(mapBody){
mapBody.classList.add("is-collapsed");
if(!mapBody.querySelector("#hv-drawer-close-map")){
var mb=document.createElement("button");
mb.type="button";mb.id="hv-drawer-close-map";mb.className="hv-drawer-close";mb.setAttribute("aria-label","Đóng danh sách khu vực");mb.textContent="✕";
mapBody.insertBefore(mb,mapBody.firstChild);
listen(mb,"click",function(){mapBody.classList.add("is-collapsed");var tb=document.getElementById("btn-toggle-map");if(tb){tb.setAttribute("aria-expanded","false");tb.textContent="Mở rộng";}});
}
}
var evPanel=document.getElementById("event-panel");
if(evPanel&&!evPanel.querySelector("#hv-drawer-close-event")){
var eb=document.createElement("button");
eb.type="button";eb.id="hv-drawer-close-event";eb.className="hv-drawer-close";eb.setAttribute("aria-label","Ẩn bảng sự kiện về bản đồ");eb.textContent="✕";
evPanel.insertBefore(eb,evPanel.firstChild);
listen(eb,"click",function(){if(document.body)document.body.classList.remove("hv-event-drawer-open");});
}
}
function mountDom(){
var panel=document.getElementById("world-map-panel");if(!panel)return false;
var body=document.getElementById("map-zone-collapsible-body");
var w=document.createElement("div");w.id="hv-pm-wrap";w.className="hv-pm-wrap hv-hud2d-on";
w.innerHTML="<div class=\"hv-pm-stage\"><canvas id=\"hv-pm-canvas\" class=\"hv-pm-canvas\" width=\"448\" height=\"288\"></canvas><div id=\"hv-vstick\" class=\"hv-vstick\" hidden><div class=\"hv-vstick-base\"></div><div class=\"hv-vstick-knob\"></div></div><button type=\"button\" id=\"hv-pm-act\" class=\"hv-pm-btn hv-pm-act\" disabled hidden>Chạm Mở</button><div id=\"hv-pm-lock\" class=\"hv-pm-lock\" hidden></div></div><div class=\"hv-pm-bar\"><div class=\"hv-pm-side\"><div id=\"hv-pm-hint\" class=\"hv-pm-hint\">Giữ kéo trái hoặc chạm đất để đi</div></div></div>";
if(body)panel.insertBefore(w,body);else panel.appendChild(w);
rt.wrap=w;rt.stage=w.querySelector(".hv-pm-stage");rt.canvas=w.querySelector("#hv-pm-canvas");rt.ctx=rt.canvas.getContext("2d");rt.lockEl=w.querySelector("#hv-pm-lock");rt.hintEl=w.querySelector("#hv-pm-hint");rt.actBtn=w.querySelector("#hv-pm-act");rt.stickEl=w.querySelector("#hv-vstick");rt.stickKnob=w.querySelector(".hv-vstick-knob");resetStick();ensureDrawerCloseButtons();
return true;
}
function clearKeys(){rt.keys={};rt.tapTarget=null;resetStick();}
function triggerTapAt(clientX,clientY,st){
var wpt=screenToWorld(clientX,clientY);if(!wpt)return;
var wx=wpt.x,wy=wpt.y,hit=null,bd=Infinity;
global.PIXEL_MAP_ENGINE.getVisibleEntities(rt.zone,st,rt.pos).forEach(function(e){var c=global.PIXEL_MAP_ENGINE.getEntityCenter(e,rt.zone),lim=global.PIXEL_MAP_ENGINE.getEntityRadiusPx(e,rt.zone,28),d=Math.hypot(c.x-wx,c.y-wy);if(d<=lim&&d<bd){bd=d;hit=e;}});
if(hit){var hc=global.PIXEL_MAP_ENGINE.getEntityCenter(hit,rt.zone);rt.tapTarget={x:hc.x,y:hc.y,entityId:hit.id};rt.ripples.push({x:hc.x,y:hc.y,life:1});}
else{rt.tapTarget={x:wx,y:wy,entityId:null};rt.ripples.push({x:wx,y:wy,life:1});}
if(rt.ripples.length>6)rt.ripples.shift();
startLoop();
}
function bindAll(){
var DRAG_MIN=10,STICK_R=38,DEADZONE=0.18;
var surface=rt.stage||rt.canvas;
listen(surface,"contextmenu",function(ev){if(ev.target===rt.canvas||ev.target===rt.stage)ev.preventDefault();});
listen(surface,"pointerdown",function(ev){
if(ev.target!==rt.canvas&&ev.target!==rt.stage)return;
var st=getSt();if(!st||!rt.zone||!rt.pos||global.PIXEL_MAP_ENGINE.isLocked(st)||global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return;
var r=surface.getBoundingClientRect();if(!r.width||!r.height)return;
var isLeftHalf=(ev.clientX-r.left)<r.width*0.5;
var wpt=ev.target===rt.canvas?screenToWorld(ev.clientX,ev.clientY):null;
var hitEnt=false;
if(wpt){global.PIXEL_MAP_ENGINE.getVisibleEntities(rt.zone,st,rt.pos).forEach(function(e){var c=global.PIXEL_MAP_ENGINE.getEntityCenter(e,rt.zone),lim=global.PIXEL_MAP_ENGINE.getEntityRadiusPx(e,rt.zone,28);if(Math.hypot(c.x-wpt.x,c.y-wpt.y)<=lim)hitEnt=true;});}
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
if(rt.stickEl&&rt.stage){
var sr=rt.stage.getBoundingClientRect();
rt.stickEl.style.left=(rt.stick.startX-sr.left)+"px";
rt.stickEl.style.top=(rt.stick.startY-sr.top)+"px";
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
listen(window,"keydown",function(ev){if(ev.target&&(ev.target.tagName==="INPUT"||ev.target.tagName==="TEXTAREA"||ev.target.tagName==="SELECT"))return;if(global.PIXEL_MAP_ENGINE.isHudOverlayOpen())return;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD"].includes(ev.code)){rt.keys[ev.code]=true;if(rt.mounted&&!global.PIXEL_MAP_ENGINE.isLocked(getSt()))startLoop();}else if(ev.code==="KeyE"){interactNearby();}});
listen(window,"keyup",function(ev){rt.keys[ev.code]=false;});
listen(document,"visibilitychange",function(){if(document.hidden){clearKeys();stopLoop();}else sync(getSt());});
}
function triggerAttackAnim(){rt.attackTimer=0.22;if(rt.mounted){renderFrame(getSt(),false);startLoop();}}
function destroy(){stopLoop();for(var i=0;i<rt.listeners.length;i++){var a=rt.listeners[i];if(a[0]&&a[0].removeEventListener)a[0].removeEventListener(a[1],a[2],a[3]);}rt.listeners=[];if(rt.wrap&&rt.wrap.parentNode)rt.wrap.parentNode.removeChild(rt.wrap);rt.mounted=false;rt.wrap=null;rt.stage=null;rt.canvas=null;rt.ctx=null;rt.stickEl=null;rt.stickKnob=null;rt.keys={};rt.tapTarget=null;rt.attackTimer=0;rt.walkTime=0;rt.animFrame="idle";resetStick();rt.fogNodes=null;rt.fogCanvas=null;rt.fogImg=null;rt.fogZoneId=null;}
function init(){destroy();if(typeof document==="undefined"||!global.PIXEL_MAP_DATA||!global.PIXEL_MAP_ENGINE)return false;if(!mountDom())return false;rt.mounted=true;preloadPlayerSprites();bindAll();setLegacyDPadHidden(true);sync(getSt());if(global.HUD2D_CONTROLLER&&global.HUD2D_CONTROLLER.attach)global.HUD2D_CONTROLLER.attach();return true;}
function sync(st){if(!rt.mounted){init();if(!rt.mounted)return;}syncZone(st);var lock=global.PIXEL_MAP_ENGINE.isLocked(st);renderFrame(st,false);updateHud(st,lock);pushHudSnapshot(st,0);if(!lock)startLoop();else stopLoop();}
function setZone(zoneId){rt.activeMapId=String(zoneId||((global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi"));rt.zone=null;rt.pos=null;sync(getSt());}
function enterSafeHub(){setZone((global.PIXEL_MAP_DATA&&global.PIXEL_MAP_DATA.SAFE_HUB_ID)||"hanh-tran-bien-gioi");}
function setDebugOverlay(on){rt.debugOverlay=Boolean(on);if(rt.mounted)renderFrame(getSt(),false);}
global.PIXEL_MAP={setLegacyDPadHidden:setLegacyDPadHidden,clearKeys:clearKeys,screenToWorld:screenToWorld,setZone:setZone,enterSafeHub:enterSafeHub,setDebugOverlay:setDebugOverlay,triggerAttackAnim:triggerAttackAnim,getWrap:function(){return rt.wrap;},init:init,destroy:destroy,sync:sync,interactNearby:interactNearby,getRuntime:function(){return rt;}};
})(typeof window!=="undefined"?window:globalThis);
