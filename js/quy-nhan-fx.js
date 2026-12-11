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
    erosion: 18
  };

  const state = {
    width: 0, height: 0, dpr: 1, cx: 0, cy: 0, baseRadius: 60,
    upperLid: 0.05, lowerLid: 0.05, targetUpper: 0.9, targetLower: 0.68,
    targetX: 0, targetY: 0, lookX: 0, lookY: 0,
    saccadeTimer: 0, time: 0, ringAngle: 0, subEyeAngle: 0,
    shake: 0, flash: 0, rgbSplit: 2.5, crackAlpha: 0.3,
    cracks: [], shards: [], veins: [], wisps: [],
    phase: "encounter"
  };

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

  function setPhase(phase) {
    state.phase = phase;
    if (phase === "encounter") {
      state.targetUpper = 0.9; state.targetLower = 0.68;
      state.rgbSplit = 2; state.shake = 3; state.crackAlpha = 0.35;
    } else if (phase === "wrong") {
      state.targetUpper = 1.05; state.targetLower = 0.96;
      config.erosion = Math.min(100, config.erosion + 14);
      triggerShatter(1.3);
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
    state.baseRadius = Math.max(36, Math.min(90, Math.min(state.width, state.height) * 0.36));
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

  function renderEye() {
    const r = state.baseRadius;
    const erosionRatio = config.erosion / 100;
    const eyeW = r * 1.35;
    const topH = r * 0.73 * Math.max(0.02, state.upperLid);
    const botH = r * 0.71 * Math.max(0.02, state.lowerLid);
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

    state.saccadeTimer += dt;
    const saccadeEvery = state.phase === "wrong" ? 0.3 : 1.0;
    if (state.saccadeTimer > saccadeEvery) {
      state.saccadeTimer = 0;
      const amp = state.phase === "wrong" ? 0.5 : 0.2;
      state.targetX = (Math.random() - 0.5) * 2 * amp;
      state.targetY = (Math.random() - 0.5) * 1.2 * amp;
    }
    const lerp = 1 - Math.pow(1 - 0.12, dt * 60);
    state.lookX += (state.targetX - state.lookX) * lerp;
    state.lookY += (state.targetY - state.lookY) * lerp;
    state.ringAngle += dt * 0.35;
    state.subEyeAngle += dt * 0.2;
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

  return {
    start(canvasEl) {
      if (!canvasEl || typeof canvasEl.getContext !== "function") return;
      this.stop();
      canvas = canvasEl;
      ctx = canvas.getContext("2d");
      if (!ctx) return;
      config.liteMode = Math.min(window.innerWidth, window.innerHeight) < 420;
      state.phase = "encounter";
      state.upperLid = 0.04; state.lowerLid = 0.02;
      state.targetX = 0; state.targetY = 0; state.lookX = 0; state.lookY = 0;
      state.shards = [];
      initAtmosphere();
      resize();
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    },
    setPhase,
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      canvas = null;
      ctx = null;
    }
  };
})();
