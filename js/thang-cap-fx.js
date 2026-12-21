/*
 * Cảnh thăng cấp (v1.8.15) — lõi gọn, chiếu dọc toàn màn hình khi ĐỘT PHÁ THÀNH CÔNG lên ĐẠI CẢNH giới mới (lần đầu mỗi cảnh giới).
 * Vòng vẽ nhẹ: các lớp sáng lớn là DOM (chỉ đổi opacity), canvas chỉ vẽ vệt/hạt/quả cầu; tự hạ độ phân giải nếu máy chậm.
 * Gọi: THANG_CAP_FX.play({ branchId, daoQuy, name, fromName, floor, danGrade, onDone })
 * Phẩm Kim Đan (danGrade): "default" | "nhan-dao" | "dia-dao" | "thien-dao" | "quy-di" | "me-vong" (quy tắc thăng phẩm đặt ở engine.js, resolveKimDanGrade).
 * Bật đếm FPS để thử: THANG_CAP_FX.debug(true)
 */
const THANG_CAP_FX = (function(){
"use strict";
"use strict";
var LW=720, LH=1280;
function clamp01(v){return v<0?0:(v>1?1:v)}
function easeOutCubic(t){t=clamp01(t);return 1-Math.pow(1-t,3)}
function easeInOutQuad(t){t=clamp01(t);return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2}
function seeded(s){return function(){s=(s*16807)%2147483647;return(s-1)/2147483646}}

    // Safe Web Audio API wrapper so sandboxed/embedded WebViews never block playback
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    const sync = typeof window !== "undefined" ? window[Symbol.for("hvtd.audio-sync")] : null;
    if (!this.enabled || (sync && typeof sync.getEnabled === "function" && !sync.getEnabled()) || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    } catch (_) {
      return null;
    }
  }

  tone(freq, dur, type, gainVal, delay) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainVal || 0.05), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    } catch (_) {}
  }

  playThunderStrike(idx) {
    this.tone(115 - idx * 14, 0.36, "sawtooth", 0.05, 0);
    this.tone(52, 0.65, "triangle", 0.085, 0.03);
  }

  playHeavenChime() {
    this.tone(880, 1.15, "sine", 0.045, 0);
    this.tone(1318.5, 1.35, "triangle", 0.03, 0.08);
  }

  playDantianEntry() {
    this.tone(145, 0.45, "sine", 0.075, 0);
  }

  playGlitchStatic() {
    this.tone(360 + Math.random() * 540, 0.08, "square", 0.02, 0);
  }
}


var audio=new AudioEngine();

// ---------------- dữ liệu ----------------
var ALIASES={"quy-di-huyet":"quy-di","quy-di-kiep":"quy-di"};
var THEMES={
  "luyen-khi":{label:"Luyện Khí",core:"#f6cf6b",glow:"#d98a2b",accent:"#fff0bd",alt:"#4fb4ff",sub:"Linh khí quán thể, đạo cơ thêm vững.",from:"Phàm Thai"},
  "truc-co":{label:"Trúc Cơ",core:"#5ce1e6",glow:"#1c7ed6",accent:"#d8ffff",alt:"#ffd15c",sub:"Đạo cơ đúc thành, khí hải thông suốt.",from:"Luyện Khí"},
  "kim-dan":{label:"Kim Đan",core:"#ffd15c",glow:"#c87d1a",accent:"#fff6d1",alt:"#ff9f2e",sub:"Đan thành quy vị, vạn pháp quy tâm.",from:"Trúc Cơ"},
  "dao-quy":{label:"Đạo Quỷ",core:"#d93848",glow:"#6e1121",accent:"#ffd0d4",alt:"#ff8a96",sub:"Quỷ đạo mở mắt, âm khí triều dâng.",from:"Luyện Khí"},
  "quy-tu":{label:"Quỷ Tu",core:"#9b6bff",glow:"#48249c",accent:"#e3d4ff",alt:"#5ce1e6",sub:"U minh ngưng phách, quỷ hỏa lượn quanh.",from:"Luyện Khí"},
  "luyen-the":{label:"Luyện Thể",core:"#ff8a3d",glow:"#9e3410",accent:"#ffe1c7",alt:"#ffd15c",sub:"Cốt luyện kim cương, huyết khí bốc trào.",from:"Luyện Khí"},
  "kiem-tu":{label:"Kiếm Tu",core:"#c8e4ff",glow:"#4b79b8",accent:"#ffffff",alt:"#4fb4ff",sub:"Kiếm ý ngưng mang, một niệm phá không.",from:"Luyện Khí"},
  "quy-di":{label:"Quỷ Dị",core:"#8a1122",glow:"#2b040a",accent:"#ff596d",alt:"#ff9aa4",sub:""}
};
var GRADES={
  "default":{name:"Kim Đan",desc:"Đan cầu ngưng tụ, thu đan quy vị."},
  "nhan-dao":{name:"Nhân Đạo Kim Đan",desc:"Hương khí ôn hòa, nhập thể an định."},
  "dia-dao":{name:"Địa Đạo Kim Đan",desc:"Địa mạch cộng hưởng, chấn động dâng trào."},
  "thien-dao":{name:"Thiên Đạo Kim Đan",desc:"Tam trọng lôi kiếp giáng hạ, thiên quang xuyên mây."},
  "quy-di":{name:"Quỷ Dị Kim Đan",desc:"Nhật thực nuốt lõi, gân huyết đảo nghịch."},
  "me-vong":{name:"Mê Võng Kim Đan",desc:"Nhiễu loạn tầng không, dư ảnh lệch pha."}
};
var QUEUE=[{b:"luyen-khi"},{b:"truc-co"},{b:"kim-dan",g:"default"},{b:"kim-dan",g:"nhan-dao"},{b:"kim-dan",g:"dia-dao"},{b:"kim-dan",g:"thien-dao"},{b:"kim-dan",g:"quy-di"},{b:"kim-dan",g:"me-vong"},{b:"dao-quy"},{b:"quy-tu"},{b:"luyen-the"},{b:"kiem-tu"}];

// ---------------- hình người + sprite dựng sẵn ----------------
function mkCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
function hex(h,a){var n=parseInt(h.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")"}
var FIG_SRC="assets/nguoi-thien.webp?v=1.8.15";
var figImg=new Image(),figReady=false,glowCache={};
var FIG_W=440,FIG_DX=.482,FIG_DY=.746,figH=486;
figImg.onload=function(){figReady=true;figH=Math.round(FIG_W*figImg.naturalHeight/figImg.naturalWidth);glowCache={};
  setTimeout(function(){for(var k in THEMES)figGlow(k)},60); // dựng sẵn quầng sáng, tránh khựng lần chiếu đầu
};
figImg.src=FIG_SRC;
var THEME_ALIAS={"default":"kim-dan","nhan-dao":"kim-dan","dia-dao":"kim-dan","thien-dao":"kim-dan","me-vong":"kim-dan"};
function themeKeyOf(k){return THEMES[k]?k:(THEME_ALIAS[k]||"kim-dan")}
var spriteCache={};
function sprites(key){
  key=themeKeyOf(key);
  if(spriteCache[key])return spriteCache[key];
  var T=THEMES[key],o=mkCanvas(256,256),g=o.getContext("2d"),r=g.createRadialGradient(128,128,4,128,128,128);
  r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.18,hex(T.accent,.95));r.addColorStop(.45,hex(T.core,.55));r.addColorStop(1,hex(T.glow,0));
  g.fillStyle=r;g.fillRect(0,0,256,256);
  var sp=mkCanvas(128,128),h=sp.getContext("2d"),q=h.createRadialGradient(46,42,4,64,64,62);
  q.addColorStop(0,hex(T.accent,1));q.addColorStop(.45,hex(T.core,1));q.addColorStop(1,hex(T.glow,1));
  h.fillStyle=q;h.beginPath();h.arc(64,64,62,0,Math.PI*2);h.fill();
  return (spriteCache[key]={orb:o,sphere:sp});
}
function figGlow(key){ // bóng người + quầng sáng theo chủ đề, vẽ sẵn 1 lần
  key=themeKeyOf(key);
  if(glowCache[key]||!figReady)return glowCache[key]||null;
  var pad=70,c=mkCanvas(FIG_W+pad*2,figH+pad*2),g=c.getContext("2d"),T=THEMES[key];
  g.shadowColor=hex(T.core,1);g.shadowBlur=34;g.drawImage(figImg,pad,pad,FIG_W,figH);
  return (glowCache[key]=c);
}

// ---------------- trạng thái từng cảnh ----------------
function makeBolt(rng,x1,y1,x2,y2){var pts=[[x1,y1]],segs=7,i,t;
  for(i=1;i<segs;i++){t=i/segs;pts.push([x1+(x2-x1)*t+(rng()-.5)*(1-Math.abs(t-.5)*1.4)*30,y1+(y2-y1)*t+(rng()-.5)*10])}
  pts.push([x2,y2]);return pts}
function strokeLine(ctx,pts){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke()}
function initState(st){
  var rng=seeded(11),k,n=Math.round(110+st.power*150);
  st.streaks=[];for(k=0;k<n;k++){st.streaks.push({a:rng()*6.283,r:90+rng()*430,len:36+rng()*112,sp:(.14+rng()*.46)*(rng()<.5?1:-1),grp:rng()<.55?0:1,ph:rng()*6.283})}
  st.fired=[false,false,false];st.chime=false;st.entry=false;st.entryAt=0;st.flashFx=false;st.trail=[];st.lastGlitch=0;st.bars=[];st.dia=[false,false];st.txtShown=false;
  if(st.grade==="thien-dao"){st.bolts=[];for(k=0;k<3;k++){var ox=(k-1)*58,b={main:makeBolt(rng,st.cx+ox,0,st.cx+ox*.3,st.cy-10),br:[]},m=b.main[4];
    b.br.push(makeBolt(rng,m[0],m[1],m[0]+(rng()-.5)*140,m[1]+90+rng()*60));b.br.push(makeBolt(rng,m[0],m[1],m[0]+(rng()-.5)*140,m[1]+90+rng()*60));st.bolts.push(b)}}
  if(st.grade==="quy-di"){st.veins=[];for(k=0;k<10;k++){var a=k/10*6.283,r=24,pts=[],s;for(s=0;s<6;s++){r+=24+(s%2)*10;a+=Math.sin(k*1.7+s)*.22;pts.push([Math.cos(a)*r,Math.sin(a)*r])}st.veins.push(pts)}}
}

// hàng trăm vệt linh khí: gom theo màu, mỗi màu 1 nét + 1 lần tô hạt
function drawStreaks(ctx,st,T,e,rf,sp,alpha){
  var cols=[hex(T.core,.62*alpha),hex(T.alt,.6*alpha)],beads=[hex(T.accent,.95*alpha),hex(T.accent,.8*alpha)],g,i,s,a,r,x,y,tx,ty,l,t=e*.001;
  ctx.lineWidth=2;ctx.lineCap="butt";
  for(g=0;g<2;g++){
    ctx.strokeStyle=cols[g];ctx.beginPath();
    for(i=0;i<st.streaks.length;i++){s=st.streaks[i];if(s.grp!==g)continue;
      a=s.a+t*s.sp*sp;r=s.r*rf;x=st.cx+Math.cos(a)*r;y=st.sy+Math.sin(a)*r*1.3;
      tx=-Math.sin(a);ty=Math.cos(a)*1.3;l=s.len*(.5+.5*rf)*(s.sp>0?1:-1);
      ctx.moveTo(x,y);ctx.lineTo(x-tx*l,y-ty*l)}
    ctx.stroke();
    ctx.fillStyle=beads[g];ctx.beginPath();
    for(i=0;i<st.streaks.length;i++){s=st.streaks[i];if(s.grp!==g)continue;
      a=s.a+t*s.sp*sp;r=s.r*rf;ctx.rect(st.cx+Math.cos(a)*r-2,st.sy+Math.sin(a)*r*1.3-2,4,4)}
    ctx.fill();
  }
}
function drawOrb(ctx,S,x,y,r,alpha){var s=r*4.6;ctx.globalAlpha=alpha;ctx.drawImage(S.orb,x-s/2,y-s/2,s,s);ctx.globalAlpha=1}

// ---- cảnh viết ngoài (ví dụ do Gemini làm) đăng ký qua THANG_CAP_FX.registerScene ----
var EXT={};
// Lớp nền chung (đàn vệt linh khí + vòng đôi + tia sáng khi bùng nổ), vẽ DƯỚI cảnh ngoài. Tắt: THANG_CAP_FX.setBase(false) hoặc scene.base=false.
function drawBaseLayer(fx,st,e){
  var ctx=fx.ctx,kim=st.branch==="kim-dan",tk=(kim&&st.grade==="quy-di")?"quy-di":st.branch,T=THEMES[tk],pw=st.power,i;
  var dF=e-st.flashAt,rf,sp,al;
  if(kim){var pl=easeOutCubic((e-st.flashAt-300)/1550);rf=1-pl*.45;sp=1+pl*2.2;al=1-clamp01(e/st.duration)*.25}
  else{var gth=easeInOutQuad(e/st.flashAt);rf=dF<0?1-.6*gth:.4+.7*easeOutCubic(dF/1500);sp=dF<0?1+gth*2.4:1.4;al=dF<0?.45+.55*gth:Math.max(.18,1-clamp01(dF/2600)*.8)}
  drawStreaks(ctx,st,THEMES[kim?"kim-dan":st.branch],e,rf,sp,al);
  if(dF>=0){
    var rP=clamp01(dF/1100),rcx=kim?st.cx:st.dx,rcy=kim?st.cy+60:st.dy-30;
    var rr=kim?170:180+pw*30,rR=dF<1100?(rr*.35+rr*.9*easeOutCubic(rP)):rr+Math.sin(e*.003)*5;
    ctx.strokeStyle=hex(T.core,.34);ctx.lineWidth=16;ctx.beginPath();ctx.arc(rcx,rcy,rR,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle=hex(T.accent,.8);ctx.lineWidth=3;ctx.beginPath();ctx.arc(rcx,rcy,rR*.74,0,Math.PI*2);ctx.stroke();
    var rayA=.5*(1-clamp01((dF-300)/3200)),n=Math.round(26+pw*18),ra2=e*.00008;
    ctx.strokeStyle=hex(T.core,rayA);ctx.lineWidth=1.3;ctx.beginPath();
    for(i=0;i<n;i++){var ar=ra2+i/n*6.283,rl=520+((i*37)%5)*90;ctx.moveTo(rcx+Math.cos(ar)*rR*.8,rcy+Math.sin(ar)*rR*.8);ctx.lineTo(rcx+Math.cos(ar)*rl,rcy+Math.sin(ar)*rl)}
    ctx.stroke();
  }
}
var USE_BASE=false; // bản Gemini mới đã đủ dày; bật lại bằng THANG_CAP_FX.setBase(true)
function extFrame(fx,st,ext,e,dt){
  var ctx=fx.ctx;
  st.shake*=Math.pow(.86,dt*60);
  ctx.save();ctx.translate((Math.random()-.5)*st.shake,(Math.random()-.5)*st.shake);
  if(USE_BASE&&ext.base!==false)drawBaseLayer(fx,st,e);
  ext.frame(fx,st,e,dt);
  ctx.restore();
  if(!st.txtShown&&e-st.flashAt>=450){st.txtShown=true;fx.txtEl.classList.add("show")}
}

function frame(fx,st,e,dt){
  var extScene=EXT[st.key];
  if(extScene){extFrame(fx,st,extScene,e,dt);return}
  var ctx=fx.ctx,kim=st.branch==="kim-dan",grade=st.grade,cx=st.cx,i;
  var tk=(kim&&grade==="quy-di")?"quy-di":st.branch,T=THEMES[tk],S=sprites(tk),pw=st.power;
  var dF=e-st.flashAt,pre=(dF>=-120&&dF<0)?easeInOutQuad((dF+120)/120):0,burst=dF>=0?Math.max(0,1-dF/720):0;
  var p=clamp01(e/st.duration);
  var pull=kim?easeOutCubic((e-1650)/1550):0, gth=kim?0:easeInOutQuad(e/st.flashAt);
  // bán kính + tốc độ xoáy của đàn vệt
  var rf=kim?(1-pull*.45):(dF<0?1-.6*gth:.4+.7*easeOutCubic(dF/1500)), sp=kim?(1+pull*2.2):(dF<0?1+gth*2.4:1.4);
  var sAlpha=kim?1-p*.25:(dF<0?.45+.55*gth:Math.max(.18,1-clamp01(dF/2600)*.8));

  st.shake*=Math.pow(.86,dt*60);
  ctx.save();ctx.translate((Math.random()-.5)*st.shake,(Math.random()-.5)*st.shake);

  drawStreaks(ctx,st,THEMES[st.branch==="kim-dan"?"kim-dan":st.branch],e,rf,sp,sAlpha);

  // người ngồi thiền + quầng sáng đan điền
  var fx0=cx-FIG_W/2,fy0=st.fy;
  if(figReady){
    ctx.drawImage(figImg,fx0,fy0,FIG_W,figH);
    var gl=figGlow(kim?"kim-dan":st.branch);
    if(gl){ctx.globalAlpha=clamp01(.25+(kim?burst*.55+pull*.2:gth*.4+burst*.6));ctx.drawImage(gl,fx0-70,fy0-70);ctx.globalAlpha=1}
  }

  var beamA=0,flashPeak=.3+pw*.3,R,bx=st.dx,by=st.dy-30;
  if(!kim){
    // ----- các nhánh thường: đan điền sáng dần, hội tụ rồi bùng nổ -----
    ctx.globalCompositeOperation="lighter";
    drawOrb(ctx,S,st.dx,st.dy,16+gth*44+burst*86-pre*14,.92);ctx.globalCompositeOperation="source-over";
    if(st.branch==="truc-co"){ // hai đa giác xoay quanh bóng người
      for(i=0;i<2;i++){var pr=(170+i*60)*(dF<0?1-.3*gth:1),pa=e*.0006*(i?-1:1),k2;
        ctx.strokeStyle=hex(i?THEMES["truc-co"].alt:T.core,.5);ctx.lineWidth=2;ctx.beginPath();
        for(k2=0;k2<=6;k2++){var aa=pa+k2/6*6.283;ctx.lineTo(cx+Math.cos(aa)*pr,st.sy+Math.sin(aa)*pr*1.1)}ctx.stroke()}}
    if(dF>=0){bx=st.dx;by=st.dy-30}
  }else{
    // ----- Kim Đan: đan cầu phình lên rồi thu đan quy vị -----
    if(grade==="dia-dao"){for(i=0;i<2;i++){var wp=clamp01((e-(1420+i*260))/900);
      if(wp>0&&wp<1){if(!st.dia[i]){st.dia[i]=true;st.shake=Math.max(st.shake,8-i*2)}
        ctx.strokeStyle=hex("#e5b55b",(1-wp)*.55);ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,LH*.78,80+wp*300,16+wp*50,0,0,Math.PI*2);ctx.stroke()}}}
    if(grade==="thien-dao"){flashPeak=.4+pw*.2;var strikes=[1260,1420,1580];
      for(i=0;i<3;i++){if(e>=strikes[i]&&e<strikes[i]+220){
        if(!st.fired[i]){st.fired[i]=true;audio.playThunderStrike(i);st.shake=Math.max(st.shake,14-i*2)}
        var fl=.65+.35*Math.sin(e*.09+i),bo=st.bolts[i],j;
        ctx.strokeStyle="rgba(191,232,255,"+(.5*fl)+")";ctx.lineWidth=7;strokeLine(ctx,bo.main);
        ctx.strokeStyle="rgba(235,248,255,"+(.95*fl)+")";ctx.lineWidth=2.2;strokeLine(ctx,bo.main);
        ctx.lineWidth=1.6;for(j=0;j<bo.br.length;j++)strokeLine(ctx,bo.br[j])}}
      if(e>=1740){if(!st.chime){st.chime=true;audio.playHeavenChime()}beamA=clamp01((e-1740)/500)*(1-clamp01((e-3200)/700))}}
    var swell=(burst*36-pre*14)*1.2,ox=cx+(st.dx-cx)*pull,oy=st.cy+(st.dy-st.cy)*pull,r=Math.max(14,(62+swell)*(1-pull*.68));
    st.trail.push(ox,oy,r*.55);if(st.trail.length>24)st.trail.splice(0,3);
    ctx.globalCompositeOperation="lighter";
    for(i=0;i<st.trail.length;i+=3){var rt=(i/3+1)/(st.trail.length/3),s2=st.trail[i+2]*rt*2.6;
      ctx.globalAlpha=rt*.3;ctx.drawImage(S.orb,st.trail[i]-s2/2,st.trail[i+1]-s2/2,s2,s2)}
    ctx.globalAlpha=1;
    if(grade==="quy-di"){
      drawOrb(ctx,S,ox,oy,r*1.25,.95);
      ctx.strokeStyle="rgba(255,77,97,.52)";ctx.lineWidth=1.6;ctx.beginPath();
      for(i=0;i<st.veins.length;i++){var vp=st.veins[i],q;ctx.moveTo(ox+vp[0][0],oy+vp[0][1]);for(q=1;q<vp.length;q++)ctx.lineTo(ox+vp[q][0],oy+vp[q][1])}
      ctx.stroke();ctx.globalCompositeOperation="source-over";
      ctx.fillStyle="#070406";ctx.beginPath();ctx.arc(ox,oy,r*.52,0,Math.PI*2);ctx.fill();
      var ra=-e*.00145;ctx.strokeStyle="rgba(255,77,97,.72)";ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(ox,oy,r*.92,ra,ra+Math.PI*1.65);ctx.stroke();
    }else{
      ctx.globalCompositeOperation="source-over";
      var ss=r*2.1;ctx.globalAlpha=.98;ctx.drawImage(S.sphere,ox-ss/2,oy-ss/2,ss,ss);ctx.globalAlpha=1;       // quả cầu vàng như bản trước
      ctx.strokeStyle=hex(T.accent,.7);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(ox,oy,r*1.5,r*.5,-.35,0,Math.PI*2);ctx.stroke(); // vòng quanh cầu
      ctx.globalCompositeOperation="lighter";drawOrb(ctx,S,ox,oy,r*1.2,.55);
      if(grade==="me-vong"){var off=12+6*Math.sin(e*.012);drawOrb(ctx,S,ox-off,oy+off*.3,r,.28);drawOrb(ctx,S,ox+off,oy-off*.3,r,.22)}
      ctx.globalCompositeOperation="source-over";
    }
    ctx.globalCompositeOperation="source-over";
    if(grade==="me-vong"){
      if(e-st.lastGlitch>130){st.lastGlitch=e;if(Math.random()<.65)audio.playGlitchStatic();
        st.bars.length=0;for(i=0;i<3;i++)st.bars.push([st.cy-140+Math.random()*300,4+Math.random()*16,(Math.random()-.5)*50])}
      for(i=0;i<st.bars.length;i++){var b2=st.bars[i];
        ctx.fillStyle="rgba(92,225,230,.24)";ctx.fillRect(cx-260+b2[2],b2[0],520,b2[1]);
        ctx.fillStyle="rgba(217,56,72,.22)";ctx.fillRect(cx-260-b2[2],b2[0]+3,520,b2[1]*.7)}
    }
    if(pull>.85){ctx.globalCompositeOperation="lighter";drawOrb(ctx,S,st.dx,st.dy,30+(pull-.85)*150,clamp01((1-pull)*4));ctx.globalCompositeOperation="source-over"}
    if(pull>.92&&!st.entry){st.entry=true;st.entryAt=e;audio.playDantianEntry();st.shake=Math.max(st.shake,6)}
    if(st.entry){var rp=clamp01((e-st.entryAt)/600);
      if(rp<1){ctx.strokeStyle=hex(T.accent,(1-rp)*.65);ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(st.dx,st.dy,26+rp*150,(26+rp*150)*.55,0,0,Math.PI*2);ctx.stroke()}}
    bx=ox;by=oy;
  }
  // ----- bùng nổ: vòng đôi + tia sáng (như bản trước) -----
  if(dF>=-60){
    if(!st.flashFx&&dF>=0){st.flashFx=true;st.shake=Math.max(st.shake,(kim?6:12)*(.5+pw));if(!kim)audio.playHeavenChime()}
    var rP=clamp01(dF/1100),rc=kim?{x:st.cx,y:st.cy+60}:{x:bx,y:by};
    if(dF>=0){
      var rr=kim?170:180+pw*30,rR=dF<1100?(rr*.35+rr*.9*easeOutCubic(rP)):rr+Math.sin(e*.003)*5;
      ctx.strokeStyle=hex(T.core,.34);ctx.lineWidth=16;ctx.beginPath();ctx.arc(rc.x,rc.y,rR,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle=hex(T.accent,.8);ctx.lineWidth=3;ctx.beginPath();ctx.arc(rc.x,rc.y,rR*.74,0,Math.PI*2);ctx.stroke();
      var rayA=.5*(1-clamp01((dF-300)/3200)),n=Math.round(26+pw*18),ra2=e*.00008;
      ctx.strokeStyle=hex(T.core,rayA);ctx.lineWidth=1.3;ctx.beginPath();
      for(i=0;i<n;i++){var ar=ra2+i/n*6.283,rl=520+((i*37)%5)*90;ctx.moveTo(rc.x+Math.cos(ar)*rR*.8,rc.y+Math.sin(ar)*rR*.8);ctx.lineTo(rc.x+Math.cos(ar)*rl,rc.y+Math.sin(ar)*rl)}
      ctx.stroke();
    }
  }
  ctx.restore();
  // chữ hiện sau bùng nổ (DOM)
  if(!st.txtShown&&dF>=450){st.txtShown=true;fx.txtEl.classList.add("show")}
  fx.setOp(fx.beam,beamA);
  fx.setOp(fx.flash,burst>.02?clamp01(burst*flashPeak*1.15):0);
  fx.setOp(fx.glow,.35+.5*Math.min(1,p*2));
  fx.setOp(fx.scan,(kim&&grade==="me-vong")?.28:0);
}

// ---------------- lõi ----------------
var CSS="#tcfx-stage{position:fixed;inset:0;z-index:21000;background:#000;display:none;overflow:hidden;touch-action:none}#tcfx-stage.show{display:block}#tcfx-stage>*{position:absolute;left:0;top:0;width:100%;height:100%}#tcfx-fx{object-fit:cover;display:block}@media (orientation:landscape){#tcfx-fx{object-fit:contain}}#tcfx-glow,#tcfx-flash,#tcfx-scan,#tcfx-beam{pointer-events:none;opacity:0;will-change:opacity}#tcfx-beam{left:42%;width:16%;height:62%;background:linear-gradient(to bottom,rgba(255,249,220,.55),rgba(255,209,92,.05))}#tcfx-scan{background:repeating-linear-gradient(0deg,rgba(0,0,0,.38) 0 1px,rgba(0,0,0,0) 1px 3px)}#tcfx-txt{top:63%;height:auto;text-align:center;font-family:'Noto Serif','Source Serif Pro',Georgia,'Times New Roman',serif;opacity:0;transition:opacity .7s ease;pointer-events:none;padding:0 14px}#tcfx-txt.show{opacity:1}#tcfx-t1{font-size:clamp(11px,3.4vw,16px);letter-spacing:.14em;font-weight:700;opacity:.85}#tcfx-t2{font-size:clamp(40px,14vw,76px);font-weight:700;line-height:1.1;margin:4px 0 2px}#tcfx-t3{font-size:clamp(12px,3.6vw,17px);font-weight:600}#tcfx-t4{font-size:clamp(12px,3.6vw,17px);opacity:.78;margin-top:3px}#tcfx-t5{font-size:clamp(14px,4.4vw,21px);font-style:italic;font-weight:700;margin-top:14px}#tcfx-t6{font-size:clamp(10px,3vw,13px);opacity:.62;margin-top:8px}#tcfx-fps{display:none;top:6px;left:8px;width:auto;height:auto;font:11px ui-monospace,monospace;color:#9fe3a4;background:rgba(0,0,0,.5);padding:2px 6px;border-radius:6px;pointer-events:none}#tcfx-stage.debug #tcfx-fps{display:block}";
var domReady=false;
function buildDom(){
  if(domReady||typeof document==="undefined")return;
  var st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);
  var d=document.createElement("div");d.id="tcfx-stage";
  d.innerHTML='<div id="tcfx-glow"></div><canvas id="tcfx-fx"></canvas><div id="tcfx-beam"></div><div id="tcfx-flash"></div><div id="tcfx-scan"></div><div id="tcfx-txt"><div id="tcfx-t1">ĐỘT PHÁ THÀNH CÔNG</div><div id="tcfx-t2"></div><div id="tcfx-t3"></div><div id="tcfx-t4"></div><div id="tcfx-t5"></div><div id="tcfx-t6"></div></div><div id="tcfx-fps">FPS --</div>';
  document.body.appendChild(d);domReady=true;
}
buildDom();
var $=function(id){return document.getElementById("tcfx-"+id)};
var canvas=$("fx");
var FX={
  canvas:canvas,ctx:canvas.getContext("2d",{alpha:false}),stage:$("stage"),txtEl:$("txt"),
  beam:$("beam"),flash:$("flash"),glow:$("glow"),scan:$("scan"),fpsEl:$("fps"),
  scale:.75,auto:true,raf:0,st:null,last:0,fpsAcc:0,fpsN:0,fpsT:0,slow:0,_op:new Map(),queue:[],tourTotal:0,gap:0,
  setOp:function(el,v){v=Math.round(v*50)/50;if(this._op.get(el)!==v){this._op.set(el,v);el.style.opacity=v}},
  resize:function(s){this.scale=s;var w=Math.round(LW*s),h=Math.round(LH*s);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}},
  applyScale:function(){this.ctx.setTransform(this.scale,0,0,this.scale,0,0)},
  play:function(o,onDone){
    var branch=THEMES[o.b]&&o.b!=="quy-di"?o.b:"kim-dan",grade=ALIASES[o.g]||o.g;grade=GRADES[grade]?grade:"default";
    var T=THEMES[branch],kim=branch==="kim-dan",tk=(kim&&grade==="quy-di")?"quy-di":branch,gT=THEMES[tk];
    this.halt(true);audio.ensure();this.resize(this.scale);
    this.stage.classList.add("show");
    this.glow.style.background="radial-gradient(circle at 50% 46%,"+hex(gT.glow,.36)+" 0%,"+hex(gT.glow,.11)+" 40%,rgba(5,6,9,0) 74%)";
    this.flash.style.background="radial-gradient(circle at 50% 46%,"+hex(gT.accent,1)+" 0%,"+hex(gT.core,.55)+" 48%,"+hex(gT.glow,0)+" 82%)";
    var fig=Math.round(LH*.40-figH/2),st={branch:branch,grade:grade,power:clamp01((o.floor-1)/8),duration:kim?5200:6200,flashAt:kim?1350:2700,e:0,
      cx:LW*.5,cy:LH*.36,sy:LH*.42,fy:fig,dx:LW*.5,dy:fig+figH*FIG_DY,shake:0,onDone:onDone||null};
    st.dx=LW*.5-FIG_W/2+FIG_W*FIG_DX;
    st.key=kim?"kim-dan:"+grade:branch;
    initState(st);
    var extScene=EXT[st.key];
    if(extScene){if(extScene.duration)st.duration=extScene.duration;if(extScene.flashAt)st.flashAt=extScene.flashAt;if(extScene.init)extScene.init(st)}
    this.st=st;
    var name=o.name,from=o.from;
    $("t2").textContent=name;$("t2").style.fontSize=name.length>11?"clamp(30px,10vw,52px)":"";$("t2").style.color=gT.accent;$("t2").style.textShadow="0 0 24px "+hex(gT.core,.8);
    $("t1").style.color=gT.accent;
    $("t3").textContent="Đại cảnh giới • Tầng "+o.floor;$("t3").style.color=gT.core;
    $("t4").textContent=from?from+"  ➜  "+name:"";$("t4").style.color=gT.accent;
    $("t5").textContent=o.floor<=2?"Tiên đồ đã mở.":"Tiên đồ lại mở thêm một bậc.";$("t5").style.color=gT.core;$("t5").style.textShadow="0 0 14px "+hex(gT.core,.8);
    $("t6").textContent=o.sub||"";$("t6").style.color=gT.accent;
    this.txtEl.classList.remove("show");
    this.fpsAcc=0;this.fpsN=0;this.fpsT=0;this.slow=0;this.last=performance.now();
    audio.tone(240,.55,"sine",.04,0);
    var self=this;this.raf=requestAnimationFrame(function(t){self.tick(t)});
  },
  tick:function(now){
    var st=this.st;if(!st)return;
    var raw=now-this.last;this.last=now;var ms=Math.max(0,Math.min(50,raw)),dt=ms*.001;st.e+=ms;
    this.fpsAcc+=raw;this.fpsN++;this.fpsT+=raw;
    if(raw>26)this.slow++;else if(this.slow>0)this.slow--;
    if(this.auto&&this.slow>=14&&this.scale>.5){this.resize(Math.max(.5,this.scale-.125));this.slow=0}
    if(this.fpsT>=500){var f=Math.round(1000/(this.fpsAcc/this.fpsN));
      this.fpsEl.textContent="FPS "+f+" • "+canvas.width+"×"+canvas.height+" ("+Math.round(this.scale*100)+"%)"+(this.auto?" auto":"");
      this.fpsEl.style.color=f>=50?"#9fe3a4":(f>=30?"#f2d36b":"#f28b82");this.fpsAcc=0;this.fpsN=0;this.fpsT=0}
    this.applyScale();this.ctx.fillStyle="#000";this.ctx.fillRect(0,0,LW,LH);
    frame(this,st,st.e,dt);
    var self=this;
    if(st.e<st.duration){this.raf=requestAnimationFrame(function(t){self.tick(t)})}else this.finish();
  },
  finish:function(){var st=this.st,done=st&&st.onDone;this.halt(false);if(done)done()},
  skip:function(){if(this.st&&this.st.e>1600)this.finish()},
  halt:function(keepStage){
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.st=null;
    this.setOp(this.beam,0);this.setOp(this.flash,0);this.setOp(this.scan,0);this.txtEl.classList.remove("show");
    if(!keepStage)this.stage.classList.remove("show");
  },
  stopAll:function(){this.halt(false)}
};
FX.resize(.75);
for(var tk in THEMES)sprites(tk);
FX.helpers={clamp01:clamp01,easeOutCubic:easeOutCubic,easeInOutQuad:easeInOutQuad,seeded:seeded,hex:hex,
  sprites:sprites,figGlow:figGlow,drawStreaks:drawStreaks,drawOrb:drawOrb,themes:THEMES,audio:audio,
  drawFigure:function(ctx,st,themeKey,glowAlpha){
    if(!figReady)return;ctx.drawImage(figImg,st.cx-FIG_W/2,st.fy,FIG_W,figH);
    var g=figGlow(themeKey);if(g&&glowAlpha>0){ctx.globalAlpha=clamp01(glowAlpha);ctx.drawImage(g,st.cx-FIG_W/2-70,st.fy-70);ctx.globalAlpha=1}}};
FX.stage.addEventListener("pointerdown",function(){FX.skip()});


// ---------------- API cho game ----------------
function cleanName(s){return String(s||"").split("•")[0].trim()}
var API={
  /* opts: { branchId, daoQuy, name, fromName, floor, danGrade, onDone }
     - luyen-khi: đại cảnh 2 = Luyện Khí, 3 = Trúc Cơ, từ 4 = Kim Đan (phẩm theo danGrade, mặc định "default")
     - daoQuy = true: dùng cảnh Đạo Quỷ
     - luyen-the / quy-tu / kiem-tu: chủ đề riêng ở mọi đại cảnh */
  play:function(opts){
    opts=opts||{};
    var floor=Math.max(2,Math.min(9,parseInt(opts.floor,10)||2)),b=opts.branchId||"luyen-khi",key;
    var hybridKey=null;
    if(b==="luyen-khi"){
      if(floor<=2)hybridKey="luyen-khi";
      else if(floor===3)hybridKey="truc-co";
      else if(floor===4)hybridKey="kim-dan";
      else if(floor===5)hybridKey="nguyen-anh";
      else if(floor===6)hybridKey=opts.daoQuy?"dao-quy-hoa-than":"hoa-than";
      else if(floor===7)hybridKey=opts.daoQuy?"dao-quy-luyen-hu":"luyen-hu";
      else if(floor===8)hybridKey=opts.daoQuy?"dao-quy-dai-thua":"dai-thua";
      else hybridKey=opts.daoQuy?"dao-quy-do-kiep":"do-kiep";
    }
    if(hybridKey&&typeof window!=="undefined"&&window.THANG_CAP_HYBRID&&window.THANG_CAP_HYBRID.hasScene(hybridKey)){
      var gH=ALIASES[opts.danGrade]||opts.danGrade;
      gH=((hybridKey==="kim-dan"||hybridKey==="nguyen-anh")&&GRADES[gH])?gH:"default";
      FX.stopAll();
      window.THANG_CAP_HYBRID.play(hybridKey,{
        elementId:opts.elementId||null,
        rootName:opts.rootName||"",
        danGrade:gH,
        previewOnly:Boolean(opts.previewOnly),
        ghostTaint:opts.ghostTaint||0,
        mutTaint:opts.mutTaint||0,
        tribulationCount:opts.tribulationCount||0,
        tribulationDmg:opts.tribulationDmg||0,
        rewardMaxBonus:opts.rewardMaxBonus,
        rewardCoreBonus:opts.rewardCoreBonus,
        rewardPerfectCoreBonus:opts.rewardPerfectCoreBonus,
        rewardHealPct:opts.rewardHealPct,
        rewardPerfectHealPct:opts.rewardPerfectHealPct,
        onMinigameResult:opts.onMinigameResult,
        onThongHuyet:opts.onThongHuyet,
        onDone:opts.onDone
      });
      return;
    }
    if(opts.daoQuy)key="dao-quy";
    else if(b==="luyen-khi")key=floor<=2?"luyen-khi":(floor===3?"truc-co":"kim-dan");
    else key=(THEMES[b]&&b!=="quy-di")?b:"luyen-khi";
    if(!domReady||!FX.ctx){if(opts.onDone)opts.onDone();return}
    var g=ALIASES[opts.danGrade]||opts.danGrade;g=(key==="kim-dan"&&GRADES[g])?g:"default";
    var T=THEMES[key],nm=cleanName(opts.name)||(key==="kim-dan"?GRADES[g].name:T.label);
    if(key==="kim-dan"&&g!=="default")nm=GRADES[g].name;
    FX.play({b:key,g:g,floor:floor,name:nm,from:cleanName(opts.fromName)||T.from||"",sub:key==="kim-dan"?GRADES[g].desc:T.sub},opts.onDone);
  },
  /* Đăng ký cảnh viết ngoài. key: "luyen-khi" | "truc-co" | "dao-quy" | "quy-tu" | "luyen-the" | "kiem-tu"
     | "kim-dan:default" | "kim-dan:nhan-dao" | "kim-dan:dia-dao" | "kim-dan:thien-dao" | "kim-dan:quy-di" | "kim-dan:me-vong"
     scene: { duration, flashAt, init(st), frame(fx, st, e, dt) } — xem mô tả ở đầu file. */
  registerScene:function(key,scene){EXT[key]=scene},
  setBase:function(on){USE_BASE=!!on}, // bật/tắt lớp nền chung dưới cảnh ngoài (mặc định TẮT)
  hasScene:function(key){return !!EXT[key]},
  stop:function(){FX.stopAll();if(typeof window!=="undefined"&&window.THANG_CAP_HYBRID)window.THANG_CAP_HYBRID.stop()},
  isPlaying:function(){return !!FX.st||(typeof window!=="undefined"&&window.THANG_CAP_HYBRID&&window.THANG_CAP_HYBRID.isPlaying())},
  setAudio:function(on){audio.enabled=!!on},
  debug:function(on){FX.stage.classList.toggle("debug",!!on)}
};

if(typeof window!=="undefined")window.THANG_CAP_FX=API; // để file cảnh ngoài tìm thấy qua window.THANG_CAP_FX
return API;
})();
