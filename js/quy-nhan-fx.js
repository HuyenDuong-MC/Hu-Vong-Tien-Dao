/*
 * Quỷ Nhãn — hiệu ứng hình ảnh riêng cho quỷ dị "Quỷ Nhãn" (nhánh Quỷ Tu).
 * Trích từ bản demo/admin-tool do người chơi cung cấp, bỏ hết phần bảng điều khiển,
 * HUD, FPS counter — chỉ giữ lại phần vẽ mắt + Quỷ Vực + hiệu ứng vỡ, chạy gọn trong
 * 1 canvas nhỏ bên trong khung lựa chọn (không full-viewport như bản gốc).
 *
 * API:
 *   QUY_NHAN_FX.start(canvasEl)   — gắn và bắt đầu chạy trên 1 canvas có sẵn kích thước
 *   QUY_NHAN_FX.setPhase('encounter' | 'wrong' | 'correct')
 *   QUY_NHAN_FX.stop()            — dừng vòng lặp, giải phóng canvas
 */
const QUY_NHAN_FX = (() => {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTime = 0;
  let running = false;

  const config = {
    liteMode: false,
    domainLayer: 3,
    erosion: 37,
    // --- thông số chỉnh được (QUY_NHAN_FX.tune) ---
    encounterEyes: 0,   // số mắt phụ khi gặp mặt (0-6)
    wrongEyes: 4,       // số mắt phụ khi đoán sai (0-6)
    revivalEyes: 6,     // số mắt phụ khi Phục Tô / sống lại (0-6)
    openSpeed: 1.25,       // tốc độ mở mắt phụ (nhân)
    blinkPeriod: 3.4,   // chu kỳ chớp (giây)
    blinkDepth: 0.9,    // độ khép khi chớp (0-1)
    gazeLerp: 0.045,    // độ nhanh tròng mắt phụ liếc (nhỏ = chậm)
    gazeEvery: 1,       // nhân thời gian giữa 2 lần liếc
    mainGazeLerp: 0.08,// độ nhanh tròng mắt giữa liếc
    bleedSpeed: 0.75,   // tốc độ máu rỉ xuống
    smoke: 0.1,         // độ đậm khói đỏ ở viền mắt
    subScale: 1.2,        // kích thước mắt phụ (nhân)
    seed: 7731          // bố cục vết nứt
  };

  const state = {
    width: 0, height: 0, dpr: 1, cx: 0, cy: 0, baseRadius: 60,
    upperLid: 0.05, lowerLid: 0.05, targetUpper: 0.9, targetLower: 0.68,
    fullscreen: false, targetX: 0, targetY: 0, lookX: 0, lookY: 0, pointer: { active: false, x: 0, y: 0 },
    saccadeTimer: 0, time: 0, ringAngle: 0, subEyeAngle: 0,
    shake: 0, flash: 0, rgbSplit: 2.5, crackAlpha: 0.3,
    cracks: [], shards: [], veins: [], wisps: [],
    subEyes: [], subOrder: [], subExtX: 1, subExtY: 1, blink: 0, blinkT: 0,
    phase: "encounter"
  };

  // Sinh bố cục vết nứt + mắt phụ: 6 tia tỏa từ tâm, góc/độ dài lệch nhau (bất đối xứng), cố định theo seed
  function generateSubEyes() {
    let seed = config.seed;
    const rnd = () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const N = 6;
    const weights = Array.from({ length: N }, () => 0.55 + rnd() * 1.0);
    const total = weights.reduce((a, b) => a + b, 0);
    let ang = rnd() * Math.PI * 2;
    const eyes = [];
    let extX = 0.5, extY = 0.5;
    for (let i = 0; i < N; i++) {
      const a = ang;
      ang += (weights[i] / total) * Math.PI * 2;
      const ux = Math.cos(a), uy = Math.sin(a);
      const dEye = 1.75 + rnd() * 1.1;
      const size = 0.23 + rnd() * 0.15;
      const start = 0.7 + 0.5 * Math.abs(ux);
      const end = dEye + size + 0.3 + rnd() * 0.9;
      const crack = [];
      let d = start;
      let off = 0;
      while (d < end) {
        const near = Math.min(1, Math.abs(d - dEye) / 0.45);
        off += (rnd() - 0.5) * 0.2;
        crack.push({ d, off: off * near });
        d += 0.26 + rnd() * 0.24;
      }
      crack.push({ d: end, off: off * 0.6 });
      const branches = [];
      const bc = 1 + Math.floor(rnd() * 2.2);
      for (let b = 0; b < bc; b++) {
        const base = crack[1 + Math.floor(rnd() * (crack.length - 2))];
        const bd = (rnd() < 0.5 ? -1 : 1) * (0.45 + rnd() * 0.7);
        const len = 0.4 + rnd() * 0.7;
        const pts = [{ d: base.d, off: base.off }];
        for (let s = 1; s <= 3; s++) {
          pts.push({
            d: base.d + (s / 3) * len * 0.85,
            off: base.off + bd * (s / 3) * len * 0.8 + (rnd() - 0.5) * 0.1
          });
        }
        branches.push(pts);
      }
      for (const p of crack.concat(...branches)) {
        extX = Math.max(extX, Math.abs(ux * p.d - uy * p.off));
        extY = Math.max(extY, Math.abs(uy * p.d + ux * p.off));
      }
      eyes.push({
        ux, uy, dEye, size, crack, branches,
        tilt: (rnd() - 0.5) * 0.5,
        ph: rnd() * 6.28,
        pulseSpd: 0.8 + rnd() * 1.4,
        speed: 1.4 + rnd() * 1.6,
        rank: 0,
        open: 0,
        kind: 'slit',
        asym: 0.6 + rnd() * 0.8,
        gx: 0, gy: 0, tx: 0, ty: 0,
        gazeT: rnd() * 2,
        gazeEvery: 1.8 + rnd() * 2.2,
        bleed: 0,
        drips: Array.from({ length: 3 }, () => ({ at: 0.25 + rnd() * 0.65, len: 0.25 + rnd() * 0.5, spd: 0.6 + rnd() * 0.9 }))
      });
    }
    // thứ tự xuất hiện lệch (không xếp đều quanh vòng)
    const order = eyes.map((_, i) => i).sort(() => rnd() - 0.5);
    order.forEach((idx, rank) => { eyes[idx].rank = rank; });
    const kinds = ['slit', 'ring', 'narrow', 'lid', 'slit', 'ring'];
    order.forEach((idx, rank) => { eyes[idx].kind = kinds[rank % kinds.length]; });
    state.subOrder = order.map((idx) => eyes[idx]);
    state.subEyes = eyes;
    state.subExtX = extX;
    state.subExtY = extY;
  }

  function initAtmosphere() {
    state.veins = Array.from({ length: 14 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.22,
      curve: (Math.random() - 0.5) * 0.48,
      len: 0.58 + Math.random() * 0.4,
      width: 0.6 + Math.random() * 1.0
    }));
    state.wisps = Array.from({ length: 16 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.65 + Math.random() * 1.65,
      speed: (0.14 + Math.random() * 0.24) * (Math.random() < 0.5 ? -1 : 1),
      size: 1.2 + Math.random() * 2.2,
      alpha: 0.14 + Math.random() * 0.36
    }));
  }

  function generateCracks() {
    state.cracks = [];
    const count = config.liteMode ? 5 : 10;
    const maxR = Math.max(state.width, state.height) * 0.68;
    for (let i = 0; i < count; i++) {
      let a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
      let r = state.baseRadius * 0.22;
      const pts = [];
      while (r < maxR) {
        r += 20 + Math.random() * 34;
        a += (Math.random() - 0.5) * 0.25;
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      state.cracks.push(pts);
    }
  }

  function triggerShatter(mult = 1) {
    state.shake = Math.min(28, 14 * mult);
    state.flash = Math.min(0.6, 0.32 * mult);
    state.rgbSplit = Math.min(18, 10 * mult);
    state.crackAlpha = 1;
    generateCracks();
    const maxShards = config.liteMode ? 14 : 36;
    const count = Math.floor(maxShards * Math.min(1.4, mult));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260 * mult;
      state.shards.push({
        x: state.cx + Math.cos(a) * state.baseRadius * 0.42,
        y: state.cy + Math.sin(a) * state.baseRadius * 0.3,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30,
        rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 14,
        size: 3 + Math.random() * 9, life: 1, decay: 0.8 + Math.random() * 0.6
      });
    }
  }

  let baseErosion = config.erosion;

  function setPhase(phase) {
    state.phase = phase;
    if (phase === "encounter") {
      state.targetUpper = 0.9; state.targetLower = 0.68;
      state.rgbSplit = 2; state.shake = 3; state.crackAlpha = 0.35;
    } else if (phase === "wrong") {
      state.targetUpper = 1.05; state.targetLower = 0.96;
      config.erosion = Math.min(100, config.erosion + 14);
      triggerShatter(1.3);
    } else if (phase === "revival") {
      // Phục Tô: quỷ sống lại, mở rộng mắt, vỡ mạnh hơn đoán sai
      state.targetUpper = 1.08; state.targetLower = 1.0;
      config.erosion = Math.min(100, config.erosion + 20);
      triggerShatter(1.6);
    } else if (phase === "correct") {
      state.targetUpper = 0.02; state.targetLower = 0.02;
      state.rgbSplit = 0; state.shake = 0; state.flash = 0.12;
    }
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    state.width = Math.max(40, rect.width);
    state.height = Math.max(40, rect.height);
    state.dpr = Math.min(window.devicePixelRatio || 1, config.liteMode ? 1 : 1.5);
    canvas.width = Math.max(1, Math.floor(state.width * state.dpr));
    canvas.height = Math.max(1, Math.floor(state.height * state.dpr));
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    state.cx = state.width / 2;
    state.cy = state.height / 2;
    state.baseRadius = state.fullscreen
      ? Math.max(40, Math.min(150, state.width * 0.24, state.height * 0.15))
      : Math.max(30, Math.min(80, state.width * 0.2, state.height * 0.2));
    generateCracks();
  }

  function renderGhostDomain() {
    const tier = config.domainLayer;
    const pressure = tier / 10;
    const fog = ctx.createRadialGradient(state.cx, state.cy, state.baseRadius * (0.3 - pressure * 0.14), state.cx, state.cy, Math.max(state.width, state.height) * 0.74);
    fog.addColorStop(0, `rgba(68, 5, 13, ${0.22 + pressure * 0.25})`);
    fog.addColorStop(0.55, `rgba(18, 2, 6, ${0.76 + pressure * 0.16})`);
    fog.addColorStop(1, "rgba(2, 1, 2, 0.98)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, state.width, state.height);

    if (!config.liteMode) {
      for (const wp of state.wisps) {
        const a = wp.angle + state.time * wp.speed;
        const wx = state.cx + Math.cos(a) * state.baseRadius * wp.radius * 1.25 - state.lookX * 8;
        const wy = state.cy + Math.sin(a) * state.baseRadius * wp.radius * 0.72 - state.lookY * 6;
        ctx.fillStyle = `rgba(220, 38, 38, ${(wp.alpha * (0.4 + pressure * 0.9)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(wx, wy, wp.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Mắt phụ mở ra dọc các vết nứt bất đối xứng, tỏa như ngôi sao từ tâm (cố định, không xoay quanh mắt chính).
  function renderSubEyes() {
    if (!state.subEyes.length) return;
    const t = ctx;
    const w = state.width, h = state.height, r = state.baseRadius;
    const erosionRatio = config.erosion / 100;
    const kx = Math.min(1, (w * 0.46) / (r * state.subExtX));
    const ky = Math.min(1.7, (h * 0.46) / (r * state.subExtY));
    const sc = Math.min(1.1, (kx + ky) / 2);
    const ox = state.cx - state.lookX * 10;
    const oy = state.cy - state.lookY * 8;
    const P = (e, d, off) => ({
      x: ox + (e.ux * d - e.uy * off) * r * kx,
      y: oy + (e.uy * d + e.ux * off) * r * ky
    });

    // Khói đỏ nhạt ở viền mắt giữa
    {
      const pulseS = 0.75 + 0.25 * Math.sin(state.time * 1.1);
      t.save();
      t.translate(state.cx - state.lookX * 6, state.cy - state.lookY * 5);
      t.scale(1.75, 0.95);
      const sg = t.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.25);
      sg.addColorStop(0, "rgba(185, 28, 28, 0)");
      sg.addColorStop(0.5, `rgba(185, 28, 28, ${(config.smoke * pulseS).toFixed(3)})`);
      sg.addColorStop(1, "rgba(185, 28, 28, 0)");
      t.fillStyle = sg;
      t.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
      t.restore();
    }

    for (const e of state.subEyes) {
      if (e.open < 0.02) continue;
      const f = Math.min(1, e.open * 1.3);
      const strokePath = (pts) => {
        const n = Math.max(1, Math.floor((pts.length - 1) * f));
        t.beginPath();
        for (let i = 0; i <= n; i++) {
          const p = P(e, pts[i].d, pts[i].off);
          if (i === 0) t.moveTo(p.x, p.y); else t.lineTo(p.x, p.y);
        }
        t.stroke();
      };
      t.lineCap = "round";
      t.lineJoin = "round";
      t.strokeStyle = `rgba(70, 6, 12, ${0.55 * e.open})`;
      t.lineWidth = 3.4;
      strokePath(e.crack);
      t.strokeStyle = `rgba(239, 68, 68, ${0.7 * e.open})`;
      t.lineWidth = 1.1;
      strokePath(e.crack);
      // Vết rách rỉ máu: giọt máu chảy xuống từ vết nứt
      if (e.bleed > 0.02) {
        const nC = e.crack.length;
        for (const dr of e.drips) {
          const ci = Math.min(nC - 1, Math.floor(dr.at * nC));
          if (ci > (nC - 1) * f) continue;
          const dp = P(e, e.crack[ci].d, e.crack[ci].off);
          const len = dr.len * r * Math.min(1, e.bleed * dr.spd);
          const gr = t.createLinearGradient(dp.x, dp.y, dp.x, dp.y + len);
          gr.addColorStop(0, "rgba(160, 14, 24, 0.85)");
          gr.addColorStop(1, "rgba(110, 6, 14, 0.15)");
          t.strokeStyle = gr;
          t.lineWidth = 1.5;
          t.beginPath();
          t.moveTo(dp.x, dp.y);
          t.lineTo(dp.x, dp.y + len);
          t.stroke();
          t.fillStyle = "rgba(150, 12, 22, 0.8)";
          t.beginPath();
          t.arc(dp.x, dp.y + len, 1.7, 0, Math.PI * 2);
          t.fill();
        }
      }
      for (const br of e.branches) {
        t.strokeStyle = `rgba(70, 6, 12, ${0.45 * e.open})`;
        t.lineWidth = 2.2;
        strokePath(br);
        t.strokeStyle = `rgba(220, 38, 38, ${0.55 * e.open})`;
        t.lineWidth = 0.8;
        strokePath(br);
      }
    }

    for (const e of state.subEyes) {
      const eo = Math.max(0, (e.open - 0.45) / 0.55);
      if (eo <= 0.01) continue;
      const ease = eo * eo * (3 - 2 * eo);
      const pulse = 0.82 + 0.18 * Math.sin(state.time * e.pulseSpd + e.ph);
      const p = P(e, e.dEye, 0);
      const ang = Math.atan2(e.uy * ky, e.ux * kx) + e.tilt;
      const sw = r * e.size * Math.max(sc, 0.75) * 1.7 * config.subScale * (1 + erosionRatio * 0.35);
      const subBlink = (state.blinkT + e.ph) % config.blinkPeriod < 0.22 ? 0.75 : 0;
      const sh = sw * 0.62 * ease * pulse * (1 - subBlink);
      {
        const sg2 = t.createRadialGradient(p.x, p.y, sw * 0.3, p.x, p.y, sw * 1.7);
        sg2.addColorStop(0, `rgba(185, 28, 28, ${(config.smoke * 1.1 * ease).toFixed(3)})`);
        sg2.addColorStop(1, "rgba(185, 28, 28, 0)");
        t.fillStyle = sg2;
        t.fillRect(p.x - sw * 1.8, p.y - sw * 1.8, sw * 3.6, sw * 3.6);
      }

      t.save();
      t.translate(p.x, p.y);
      t.rotate(ang);
      t.beginPath();
      t.moveTo(-sw, 0);
      t.quadraticCurveTo(-sw * 0.1, -sh * 1.5 * e.asym, sw, 0);
      t.quadraticCurveTo(sw * 0.1, sh * 1.35 * (2 - e.asym), -sw, 0);
      t.closePath();
      t.fillStyle = "#190306";
      t.fill();
      t.strokeStyle = "rgba(185, 28, 28, 0.75)";
      t.lineWidth = 1.2;
      t.stroke();
      t.clip();

      const lx = e.gx * Math.cos(ang) + e.gy * Math.sin(ang);
      const ly = -e.gx * Math.sin(ang) + e.gy * Math.cos(ang);
      const px = lx * sw * 0.25;
      const py = ly * sh * 0.25;
      const ir = Math.max(0.5, sh * 0.85);
      t.fillStyle = "#7f1d1d";
      t.beginPath();
      t.arc(px, py, ir, 0, Math.PI * 2);
      t.fill();
      if (e.kind === "ring") {
        t.strokeStyle = "rgba(20, 2, 4, 0.85)";
        t.lineWidth = 0.9;
        for (let k = 1; k <= 3; k++) {
          t.beginPath();
          t.arc(px, py, ir * (k / 3.4), 0, Math.PI * 2);
          t.stroke();
        }
        t.fillStyle = "#050101";
        t.beginPath();
        t.arc(px, py, Math.max(0.5, ir * 0.22), 0, Math.PI * 2);
        t.fill();
      } else if (e.kind === "lid") {
        t.fillStyle = "#050101";
        t.beginPath();
        t.ellipse(px, py + ir * 0.15, ir * 0.5, ir * 0.55, 0, 0, Math.PI * 2);
        t.fill();
        t.fillStyle = "rgba(25, 3, 6, 0.9)";
        t.fillRect(-sw, -sh * 2, sw * 2, sh * 1.25);
      } else {
        const slitW = e.kind === "narrow" ? 0.06 : 0.12;
        t.fillStyle = "#050101";
        t.beginPath();
        t.ellipse(px, py, sw * slitW, Math.max(0.5, sh * 0.75), 0, 0, Math.PI * 2);
        t.fill();
      }
      t.restore();
    }
  }

  function renderEye() {
    const r = state.baseRadius;
    const erosionRatio = config.erosion / 100;
    const eyeW = r * 1.35;
    const topH = r * 0.73 * Math.max(0.02, state.upperLid * (1 - state.blink));
    const botH = r * 0.71 * Math.max(0.02, state.lowerLid * (1 - state.blink));
    const irisX = state.lookX * r * 0.24;
    const irisY = state.lookY * r * 0.14;
    const pupilX = state.lookX * r * 0.3;
    const pupilY = state.lookY * r * 0.17;

    ctx.save();
    ctx.translate(state.cx, state.cy);

    ctx.beginPath();
    ctx.moveTo(-eyeW * 1.05, 2);
    ctx.bezierCurveTo(-eyeW * 0.56, -topH * 1.48, eyeW * 0.45, -topH * 1.26, eyeW, -2);
    ctx.bezierCurveTo(eyeW * 0.42, botH * 1.26, -eyeW * 0.52, botH * 1.44, -eyeW * 1.05, 2);
    ctx.closePath();
    ctx.fillStyle = "#080102";
    ctx.fill();
    ctx.strokeStyle = state.phase === "wrong" ? "rgba(248, 113, 113, 0.92)" : "rgba(153, 27, 27, 0.82)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.clip();

    const sclera = ctx.createRadialGradient(irisX * 0.4, irisY * 0.4, r * 0.1, 0, 0, eyeW);
    sclera.addColorStop(0, `rgb(${92 + erosionRatio * 76}, 10, 14)`);
    sclera.addColorStop(0.65, "#1d0307");
    sclera.addColorStop(1, "#050102");
    ctx.fillStyle = sclera;
    ctx.fillRect(-eyeW * 1.2, -r * 1.5, eyeW * 2.4, r * 3);

    ctx.strokeStyle = `rgba(220, 38, 38, ${0.3 + erosionRatio * 0.42})`;
    for (const v of state.veins) {
      const ex = Math.cos(v.angle) * eyeW * v.len;
      const ey = Math.sin(v.angle) * r * 0.66 * v.len;
      ctx.lineWidth = v.width;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo(ex * 0.5 + irisX * 0.3, ey * 0.5 + v.curve * 30, irisX, irisY);
      ctx.stroke();
    }

    const irisR = r * (0.48 + erosionRatio * 0.06);
    const irisGrad = ctx.createRadialGradient(irisX, irisY, irisR * 0.12, irisX, irisY, irisR);
    irisGrad.addColorStop(0, "#b91c1c");
    irisGrad.addColorStop(0.55, "#4c050c");
    irisGrad.addColorStop(1, "#120103");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR, 0, Math.PI * 2);
    ctx.fill();

    const slitW = irisR * (0.12 + erosionRatio * 0.25);
    const slitH = irisR * (0.83 - erosionRatio * 0.14);
    ctx.fillStyle = "#030101";
    ctx.beginPath();
    ctx.ellipse(pupilX, pupilY, slitW, slitH, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 235, 238, 0.18)";
    ctx.beginPath();
    ctx.ellipse(irisX - irisR * 0.32, irisY - irisR * 0.28, irisR * 0.14, irisR * 0.06, -0.35, 0, Math.PI * 2);
    ctx.fill();

    const lidGrad = ctx.createLinearGradient(0, -topH * 1.2, 0, botH * 1.2);
    lidGrad.addColorStop(0, "rgba(0,0,0,0.84)");
    lidGrad.addColorStop(0.22, "rgba(0,0,0,0)");
    lidGrad.addColorStop(0.78, "rgba(0,0,0,0)");
    lidGrad.addColorStop(1, "rgba(0,0,0,0.88)");
    ctx.fillStyle = lidGrad;
    ctx.fillRect(-eyeW * 1.2, -r * 1.5, eyeW * 2.4, r * 3);
    ctx.restore();
  }

  function renderCracksAndShards(dt) {
    if (state.crackAlpha > 0.01) {
      ctx.save();
      ctx.translate(state.cx, state.cy);
      ctx.strokeStyle = `rgba(239, 68, 68, ${state.crackAlpha * 0.38})`;
      ctx.lineWidth = 1;
      for (const segs of state.cracks) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (const p of segs) ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const s = state.shards[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt;
      s.rot += s.vRot * dt; s.life -= s.decay * dt;
      if (s.life <= 0) { state.shards.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = "#7f1d1d";
      ctx.strokeStyle = "rgba(254, 202, 202, 0.58)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.7, s.size * 0.55);
      ctx.lineTo(-s.size * 0.8, s.size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function update(dt) {
    state.time += dt;
    const lidSpeed = state.phase === "encounter" ? 1.4 : 5.5;
    state.upperLid += (state.targetUpper - state.upperLid) * Math.min(1, dt * lidSpeed);
    state.lowerLid += (state.targetLower - state.lowerLid) * Math.min(1, dt * lidSpeed);

    if (state.pointer.active) {
      // Ngón tay / chuột đang chạm khung: mắt giữa dõi theo
      state.targetX = state.pointer.x;
      state.targetY = state.pointer.y * 0.8;
      state.saccadeTimer = 0;
    } else state.saccadeTimer += dt;
    const hot = state.phase === "wrong" || state.phase === "revival";
    const saccadeEvery = hot ? 0.45 : 2.2;
    if (state.saccadeTimer > saccadeEvery) {
      state.saccadeTimer = 0;
      const amp = hot ? 0.5 : 0.2;
      state.targetX = (Math.random() - 0.5) * 2 * amp;
      state.targetY = (Math.random() - 0.5) * 1.2 * amp;
    }
    const lerp = 1 - Math.pow(1 - (state.pointer.active ? 0.14 : hot ? 0.12 : config.mainGazeLerp), dt * 60);
    state.lookX += (state.targetX - state.lookX) * lerp;
    state.lookY += (state.targetY - state.lookY) * lerp;
    state.ringAngle += dt * 0.35;
    state.subEyeAngle += dt * 0.2;

    // Chớp theo nhịp (mắt giữa): chu kỳ ~3.4s, khép nhanh rồi mở lại
    state.blinkT += dt;
    const bp = state.blinkT % config.blinkPeriod;
    state.blink = bp < 0.3 ? Math.sin((Math.PI * bp) / 0.3) * (state.phase === "encounter" ? config.blinkDepth : config.blinkDepth * 0.28) : 0;

    // Mắt phụ mở lần lượt: mắt giữa mở trước, rồi từng mắt một (vết nứt rỉ máu -> mắt hé ra).
    // Gặp mặt = 4 mắt; đoán sai = cả 6 mắt; đoán đúng = khép lại hết.
    const subCount = state.phase === "revival" ? config.revivalEyes : state.phase === "wrong" ? config.wrongEyes : state.phase === "correct" ? 0 : config.encounterEyes;
    state.subOrder.forEach((e, idx) => {
      const prevOk = idx === 0 ? state.upperLid > 0.7 : state.subOrder[idx - 1].open > 0.55;
      const want = e.rank < subCount && (prevOk || e.open > 0.02);
      const target = want ? 1 : 0;
      const speed = state.phase === "correct" ? 3.5 : (0.9 + e.speed * 0.25) * config.openSpeed;
      e.open += (target - e.open) * Math.min(1, dt * speed);
      if (e.open > 0.6) e.bleed = Math.min(1.5, e.bleed + dt * config.bleedSpeed);
      else if (e.open < 0.25) e.bleed = 0;
      // Tròng mắt nhìn ngó bất quy tắc nhưng chậm rãi
      e.gazeT += dt;
      if (state.pointer.active) {
        // mắt phụ cũng liếc theo, lệch nhẹ mỗi con một kiểu cho bất quy tắc
        e.tx = state.pointer.x * 1.4 + Math.sin(e.ph + state.time * 0.7) * 0.25;
        e.ty = state.pointer.y * 1.2 + Math.cos(e.ph * 1.3 + state.time * 0.6) * 0.2;
      } else if (e.gazeT > e.gazeEvery) {
        e.gazeT = 0;
        e.gazeEvery = (1.6 + Math.random() * 3.2) * config.gazeEvery;
        e.tx = (Math.random() - 0.5) * 2.4;
        e.ty = (Math.random() - 0.5) * 2.0;
      }
      const gl = 1 - Math.pow(1 - (state.pointer.active ? config.gazeLerp * 3 : config.gazeLerp), dt * 60);
      e.gx += (e.tx - e.gx) * gl;
      e.gy += (e.ty - e.gy) * gl;
    });
    state.shake = Math.max(0, state.shake - dt * 34);
    state.flash = Math.max(0, state.flash - dt * 1.8);
    state.rgbSplit = Math.max(0, state.rgbSplit - dt * 26);
    state.crackAlpha = Math.max(state.phase === "wrong" ? 0.2 : 0.06, state.crackAlpha - dt * 0.4);
  }

  function render() {
    const jx = (Math.random() - 0.5) * state.shake;
    const jy = (Math.random() - 0.5) * state.shake;
    ctx.save();
    ctx.translate(jx, jy);
    renderGhostDomain();
    renderSubEyes();
    renderEye();
    renderCracksAndShards(1 / 30);
    ctx.restore();
    if (state.flash > 0.01) {
      ctx.fillStyle = `rgba(185, 28, 28, ${state.flash * 0.4})`;
      ctx.fillRect(0, 0, state.width, state.height);
    }
  }

  function loop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    try {
      update(dt);
      render();
    } catch (_) {
      // Không để lỗi hiệu ứng làm gãy phần còn lại của game.
    }
  }

  function setPointer(ev) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    state.pointer.x = Math.max(-1, Math.min(1, nx * 1.15));
    state.pointer.y = Math.max(-1, Math.min(1, ny * 1.15));
    state.pointer.active = true;
  }
  function releasePointer() { state.pointer.active = false; }
  let pointerCanvas = null;
  function bindPointer(el) {
    el.addEventListener("pointerdown", setPointer);
    el.addEventListener("pointermove", setPointer);
    el.addEventListener("pointerup", releasePointer);
    el.addEventListener("pointercancel", releasePointer);
    el.addEventListener("pointerleave", releasePointer);
    pointerCanvas = el;
  }
  function unbindPointer() {
    if (!pointerCanvas) return;
    pointerCanvas.removeEventListener("pointerdown", setPointer);
    pointerCanvas.removeEventListener("pointermove", setPointer);
    pointerCanvas.removeEventListener("pointerup", releasePointer);
    pointerCanvas.removeEventListener("pointercancel", releasePointer);
    pointerCanvas.removeEventListener("pointerleave", releasePointer);
    pointerCanvas = null;
    state.pointer.active = false;
  }

  return {
    start(canvasEl, opts) {
      if (!canvasEl || typeof canvasEl.getContext !== "function") return;
      this.stop();
      canvas = canvasEl;
      state.fullscreen = !!(opts && opts.fullscreen);
      config.erosion = baseErosion;
      bindPointer(state.fullscreen ? window : canvas);
      ctx = canvas.getContext("2d");
      if (!ctx) return;
      config.liteMode = Math.min(window.innerWidth, window.innerHeight) < 420;
      state.phase = "encounter";
      state.upperLid = 0.04; state.lowerLid = 0.02;
      state.targetX = 0; state.targetY = 0; state.lookX = 0; state.lookY = 0;
      state.shards = [];
      initAtmosphere();
      generateSubEyes();
      resize();
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    },
    setPhase,
    // Chỉnh thông số lúc chạy. Đổi seed hoặc gọi replay() sẽ dựng lại bố cục / chạy lại hoạt ảnh mở mắt.
    tune(opts) {
      if (!opts) return;
      Object.keys(opts).forEach((k) => {
        if (k in config && typeof opts[k] === "number" && isFinite(opts[k])) config[k] = opts[k];
      });
      if ("erosion" in opts) baseErosion = config.erosion;
      if ("seed" in opts) generateSubEyes();
    },
    getTune() {
      return JSON.parse(JSON.stringify(config));
    },
    replay() {
      generateSubEyes();
      state.upperLid = 0.04; state.lowerLid = 0.02;
      state.blinkT = 0;
    },
    isRunning() { return running; },
    stop() {
      unbindPointer();
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      canvas = null;
      ctx = null;
    }
  };
})();
