/*
 * Cảnh thăng cấp (v1.8.11) — chiếu toàn màn hình khi ĐỘT PHÁ THÀNH CÔNG lên ĐẠI CẢNH GIỚI mới.
 * Mỗi nhánh một không khí riêng:
 *   luyen-khi : linh khí vàng quán thể (tiên hiệp)
 *   dao-quy   : Luyện Khí đã chọn hấp thu Dị Hóa — huyết nhục, gân đỏ, tim đập, mắt dọc mở ra
 *   quy-tu    : hồn quỷ xanh tím, xích khóa siết lại
 *   luyen-the : đồng nóng chảy, chấn động, đá vỡ
 *   kiem-tu   : kiếm quang thép trắng hội tụ rồi chém
 * Dùng: THANG_CAP_FX.play({ branchId, daoQuy, name, floor, onDone })
 * Cảnh dài ~4.4s, chặn thao tác; chạm sau ~1.6s để bỏ qua. Đại cảnh càng cao hiệu ứng càng mạnh.
 */
const THANG_CAP_FX = (function () {
  const TOTAL = 4.4;
  const SKIP_AFTER = 1.6;
  const FLASH_AT = 1.7;

  const THEMES = {
    "luyen-khi": {
      label: "Linh khí quán thể, đạo cơ thêm vững.",
      bg: [10, 8, 2], c1: "253,224,71", c2: "255,247,205", c3: "56,189,248",
      font: "serif"
    },
    "dao-quy": {
      label: "Huyết nhục reo mừng — thứ dị trong ngươi lại lớn thêm một vòng.",
      bg: [8, 0, 2], c1: "220,38,38", c2: "254,202,202", c3: "60,0,8",
      font: "serif"
    },
    "quy-tu": {
      label: "Quỷ trong người lặng đi một nhịp, rồi cúi đầu.",
      bg: [3, 3, 14], c1: "139,92,246", c2: "196,255,244", c3: "45,212,191",
      font: "serif"
    },
    "luyen-the": {
      label: "Gân cốt vang như chuông đồng, khí huyết cuộn như sông.",
      bg: [12, 4, 0], c1: "251,146,60", c2: "254,243,199", c3: "180,83,9",
      font: "serif"
    },
    "kiem-tu": {
      label: "Kiếm ý thông minh, một kiếm phá trời.",
      bg: [2, 5, 10], c1: "226,232,240", c2: "255,255,255", c3: "34,211,238",
      font: "serif"
    }
  };

  let root = null, canvas = null, ctx = null, rafId = 0, running = false;
  let T = 0, last = 0, cfg = null, theme = null, parts = [], rays = [], veins = [], onDoneCb = null;
  let W = 0, H = 0, dpr = 1, rng = null, power = 0.5, finished = false, canSkip = false;

  function mkRng(seed) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const rgba = (c, a) => `rgba(${c},${clamp(a, 0, 1).toFixed(3)})`;

  function ensureDom() {
    if (root) return;
    root = document.createElement("div");
    root.id = "thang-cap-fx";
    root.style.cssText = "position:fixed;inset:0;z-index:21000;display:none;background:#000;opacity:0;transition:opacity .3s ease;touch-action:none;";
    canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;";
    root.appendChild(canvas);
    document.body.appendChild(root);
    window.addEventListener("resize", () => { if (running) resize(); });
    root.addEventListener("pointerdown", () => { if (running && canSkip) finish(); });
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(60, r.width); H = Math.max(60, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- dựng hạt / tia / gân theo chủ đề ----------
  function build() {
    parts = []; rays = []; veins = [];
    const n = Math.round(90 + power * 110);
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) * 0.6;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const d = (0.35 + rng() * 0.65) * R;
      parts.push({
        a, d, sp: 0.7 + rng() * 0.9, ph: rng() * 6.28, sz: 0.8 + rng() * 2.2,
        spin: (rng() - 0.5) * 2.2, delay: rng() * 0.9, hue: rng()
      });
    }
    const rc = Math.round(10 + power * 18);
    for (let i = 0; i < rc; i++) rays.push({ a: rng() * Math.PI * 2, w: 0.01 + rng() * 0.03, l: 0.5 + rng() * 0.6 });
    if (cfg.theme === "dao-quy") {
      const vc = Math.round(9 + power * 9);
      for (let i = 0; i < vc; i++) {
        const a = (i / vc) * Math.PI * 2 + (rng() - 0.5) * 0.5;
        const pts = [];
        let r = R, aa = a;
        while (r > 40) { r -= 22 + rng() * 34; aa += (rng() - 0.5) * 0.28; pts.push({ r, a: aa }); }
        veins.push({ pts, w: 1 + rng() * 2, delay: rng() * 0.7 });
      }
    }
  }

  function bgFill() {
    const b = theme.bg;
    ctx.fillStyle = `rgb(${b[0]},${b[1]},${b[2]})`;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- pha 1: hội tụ (0 → FLASH_AT) ----------
  function drawGather(p) {
    const cx = W / 2, cy = H / 2, k = ease(p);
    const isDao = cfg.theme === "dao-quy", isQuy = cfg.theme === "quy-tu";
    // vầng sáng lõi tăng dần
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * (0.12 + 0.5 * k));
    g.addColorStop(0, rgba(theme.c2, 0.15 + 0.5 * k));
    g.addColorStop(0.5, rgba(theme.c1, 0.1 + 0.25 * k));
    g.addColorStop(1, rgba(theme.c1, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (cfg.theme === "kiem-tu") {
      ctx.lineCap = "round";
      rays.forEach((r) => {
        const t = clamp((T - r.l * 0.35) / (FLASH_AT - r.l * 0.35), 0, 1);
        if (t <= 0) return;
        const e = ease(t), R = Math.hypot(W, H);
        const d0 = R * (1 - e), d1 = d0 + R * 0.28 * (1 - e * 0.6);
        ctx.strokeStyle = rgba(r.l > 0.9 ? theme.c3 : theme.c2, 0.25 + 0.6 * e);
        ctx.lineWidth = 0.8 + r.w * 40 * e;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(r.a) * d0, cy + Math.sin(r.a) * d0);
        ctx.lineTo(cx + Math.cos(r.a) * d1, cy + Math.sin(r.a) * d1);
        ctx.stroke();
      });
    }

    if (isDao) {
      // gân đỏ bò từ mép vào tâm + tim đập
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      veins.forEach((v) => {
        const t = clamp((T - v.delay) / (FLASH_AT - v.delay), 0, 1);
        const upto = Math.floor(v.pts.length * ease(t));
        if (upto < 2) return;
        ctx.strokeStyle = rgba(theme.c3, 0.7); ctx.lineWidth = v.w + 2;
        ctx.beginPath();
        for (let i = 0; i < upto; i++) { const q = v.pts[i]; const x = cx + Math.cos(q.a) * q.r, y = cy + Math.sin(q.a) * q.r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
        ctx.strokeStyle = rgba(theme.c1, 0.55 + 0.25 * Math.sin(T * 9)); ctx.lineWidth = v.w * 0.8;
        ctx.beginPath();
        for (let i = 0; i < upto; i++) { const q = v.pts[i]; const x = cx + Math.cos(q.a) * q.r, y = cy + Math.sin(q.a) * q.r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      });
      const beat = Math.pow(Math.max(0, Math.sin(T * (5 + 6 * k))), 6);
      ctx.fillStyle = rgba(theme.c1, 0.1 * beat + 0.04);
      ctx.fillRect(0, 0, W, H);
    }

    if (cfg.theme === "luyen-the") {
      // nhịp đấm: 3 sóng xung kích tăng dần
      for (let i = 0; i < 3; i++) {
        const t0 = 0.35 + i * 0.45, t = (T - t0) / 0.7;
        if (t < 0 || t > 1) continue;
        const rr = Math.min(W, H) * (0.1 + 0.55 * t * (0.7 + i * 0.2));
        ctx.strokeStyle = rgba(theme.c1, (1 - t) * (0.35 + i * 0.15));
        ctx.lineWidth = 3 + (1 - t) * 8;
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      }
    }

    if (isQuy) {
      // xích hồn: các cung siết dần quanh tâm
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const rr = Math.min(W, H) * (0.5 - 0.3 * k + i * 0.045);
        ctx.strokeStyle = rgba(i % 2 ? theme.c3 : theme.c1, 0.2 + 0.4 * k);
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -T * (30 + i * 12) * (i % 2 ? 1 : -1);
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // hạt hội tụ (xoắn ốc với luyện khí / quỷ tu)
    parts.forEach((q) => {
      const t = clamp((T - q.delay * 0.6) / (FLASH_AT - q.delay * 0.6) * q.sp, 0, 1);
      if (t <= 0) return;
      const e = ease(t);
      let a = q.a + (cfg.theme === "luyen-khi" || isQuy ? q.spin * (1 - e) * 2.4 : 0);
      let d = q.d * (1 - e);
      if (isQuy) d += Math.sin(T * 5 + q.ph) * 8 * (1 - e);
      let x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      if (isDao) y += (1 - e) * 20; // như giọt máu bị hút ngược
      const col = q.hue > 0.7 ? theme.c3 : q.hue > 0.35 ? theme.c1 : theme.c2;
      ctx.fillStyle = rgba(col, 0.25 + 0.7 * e);
      if (cfg.theme === "luyen-the") {
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.ph + T * q.spin);
        ctx.fillRect(-q.sz, -q.sz * 0.6, q.sz * 2.2, q.sz * 1.2); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(x, y, q.sz * (0.7 + 0.6 * e), 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  // ---------- pha 2: bùng nổ + hiện cảnh giới (FLASH_AT → TOTAL) ----------
  function drawBurst(p) {
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) * 0.55;
    const e = ease(p);
    // tia / sóng
    if (cfg.theme === "kiem-tu") {
      // hai nhát chém chéo
      ctx.lineCap = "round";
      [[-0.55, 0], [0.55, 0.14]].forEach(([ang, dl]) => {
        const t = clamp((p - dl) / 0.35, 0, 1);
        if (t <= 0) return;
        const L = R * 2 * ease(t), fade = 1 - clamp((p - 0.5) / 0.5, 0, 1);
        ctx.strokeStyle = rgba(theme.c2, fade); ctx.lineWidth = 5 + 14 * (1 - t);
        ctx.beginPath(); ctx.moveTo(cx - Math.cos(ang) * L, cy - Math.sin(ang) * L); ctx.lineTo(cx + Math.cos(ang) * L, cy + Math.sin(ang) * L); ctx.stroke();
        ctx.strokeStyle = rgba(theme.c3, fade * 0.7); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - Math.cos(ang) * L, cy - Math.sin(ang) * L); ctx.lineTo(cx + Math.cos(ang) * L, cy + Math.sin(ang) * L); ctx.stroke();
      });
    } else {
      rays.forEach((r) => {
        const fade = 1 - clamp((p - 0.3) / 0.7, 0, 1);
        const d = R * (0.1 + 1.2 * e) * r.l;
        ctx.strokeStyle = rgba(r.l > 0.9 ? theme.c3 : theme.c1, fade * 0.5);
        ctx.lineWidth = 1 + r.w * 60 * (1 - e);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(r.a) * d * 0.15, cy + Math.sin(r.a) * d * 0.15); ctx.lineTo(cx + Math.cos(r.a) * d, cy + Math.sin(r.a) * d); ctx.stroke();
      });
    }
    // vòng chấn
    const rings = cfg.theme === "luyen-the" ? 3 : 2;
    for (let i = 0; i < rings; i++) {
      const t = clamp((p - i * 0.12) / 0.7, 0, 1);
      if (t <= 0) continue;
      ctx.strokeStyle = rgba(i % 2 ? theme.c2 : theme.c1, (1 - t) * 0.8);
      ctx.lineWidth = 2 + (1 - t) * 10 * (0.6 + power);
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.9 * ease(t), 0, Math.PI * 2); ctx.stroke();
    }
    // chủ đề riêng khi bùng nổ
    if (cfg.theme === "dao-quy") {
      // mắt dọc mở ra giữa màn hình
      const o = ease(clamp(p / 0.35, 0, 1)) * (1 - clamp((p - 0.8) / 0.2, 0, 1) * 0.6);
      const ew = Math.min(W, H) * 0.34, eh = ew * 0.36 * o;
      ctx.save(); ctx.translate(cx, cy - H * 0.14);
      ctx.beginPath(); ctx.moveTo(-ew, 0); ctx.quadraticCurveTo(0, -eh * 1.6, ew, 0); ctx.quadraticCurveTo(0, eh * 1.6, -ew, 0); ctx.closePath();
      ctx.fillStyle = "#12020a"; ctx.fill(); ctx.strokeStyle = rgba(theme.c1, 0.9); ctx.lineWidth = 1.6; ctx.stroke(); ctx.clip();
      ctx.fillStyle = rgba(theme.c1, 0.9); ctx.beginPath(); ctx.arc(0, 0, eh * 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#050101"; ctx.beginPath(); ctx.ellipse(0, 0, ew * 0.07, eh * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // nứt ngang toàn màn
      ctx.strokeStyle = rgba(theme.c1, (1 - e) * 0.9); ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        let x = 0, y = H * (0.2 + i * 0.15);
        ctx.beginPath(); ctx.moveTo(x, y);
        const rr = mkRng(i * 77 + 5);
        while (x < W * ease(clamp(p / 0.4, 0, 1))) { x += 18 + rr() * 26; y += (rr() - 0.5) * 22; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
    if (cfg.theme === "luyen-the") {
      // đá vỡ bay lên
      parts.slice(0, 50).forEach((q) => {
        const t = clamp(p * 1.1, 0, 1), ang = q.a, dd = R * 0.9 * ease(t) * (0.3 + q.sp * 0.5);
        const x = cx + Math.cos(ang) * dd, y = cy + Math.sin(ang) * dd - 120 * Math.sin(t * 3.14) + 160 * t * t;
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.ph + t * 6 * q.spin);
        ctx.fillStyle = rgba(q.hue > 0.5 ? theme.c3 : theme.c1, 1 - t);
        ctx.fillRect(-q.sz * 2, -q.sz * 1.4, q.sz * 4, q.sz * 2.8); ctx.restore();
      });
    }
    if (cfg.theme === "quy-tu") {
      parts.slice(0, 60).forEach((q) => {
        const t = clamp(p, 0, 1), x = cx + Math.cos(q.a) * R * 0.8 * ease(t) * (0.3 + q.sp * 0.5) + Math.sin(T * 3 + q.ph) * 10;
        const y = cy + Math.sin(q.a) * R * 0.8 * ease(t) * (0.3 + q.sp * 0.5) - 60 * t;
        ctx.fillStyle = rgba(q.hue > 0.5 ? theme.c3 : theme.c1, (1 - t) * 0.8);
        ctx.beginPath(); ctx.arc(x, y, q.sz * 1.8, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (cfg.theme === "luyen-khi") {
      // hoa sen linh khí
      ctx.save(); ctx.translate(cx, cy);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + T * 0.2, pr = Math.min(W, H) * 0.3 * ease(clamp(p / 0.5, 0, 1));
        ctx.save(); ctx.rotate(ang);
        ctx.beginPath(); ctx.ellipse(pr * 0.6, 0, pr * 0.42, pr * 0.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = rgba(theme.c1, 0.22 * (1 - p * 0.5)); ctx.fill();
        ctx.strokeStyle = rgba(theme.c2, 0.5 * (1 - p * 0.6)); ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawText(tt) {
    // tt: giây kể từ lúc bùng nổ
    const a = ease(clamp((tt - 0.45) / 0.7, 0, 1));
    if (a <= 0) return;
    const cx = W / 2, base = H * 0.62;
    const name = String(cfg.name || "").split("•")[0].trim();
    let fs1 = Math.min(W * 0.16, 64);
    ctx.font = `700 ${fs1}px ${theme.font}`;
    const tw = ctx.measureText(name).width;
    if (tw > W * 0.86) fs1 = Math.floor(fs1 * (W * 0.86) / tw);
    const fs2 = Math.min(W * 0.045, 18), fs3 = Math.min(W * 0.036, 14);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const glitch = cfg.theme === "dao-quy";
    const draw = (txt, y, size, weight, col, alpha, dx) => {
      ctx.font = `${weight} ${size}px ${theme.font}`;
      ctx.fillStyle = rgba(col, alpha);
      ctx.fillText(txt, cx + (dx || 0), y);
    };
    ctx.save();
    ctx.shadowColor = rgba(theme.c1, 0.9); ctx.shadowBlur = 18 + 20 * a;
    draw("ĐỘT PHÁ THÀNH CÔNG", base - fs1 * 1.0, fs2, 600, theme.c2, a * 0.85);
    if (glitch) {
      draw(name, base, fs1, 700, "255,0,40", a * 0.55, -3 - Math.sin(T * 40) * 2);
      draw(name, base, fs1, 700, "0,200,255", a * 0.3, 3 + Math.sin(T * 33) * 2);
    }
    draw(name, base, fs1, 700, theme.c2, a);
    ctx.shadowBlur = 0;
    draw(`Đại cảnh giới • Tầng ${cfg.floor}`, base + fs1 * 0.75, fs2, 500, glitch ? "254,226,226" : theme.c1, a * 0.95);
    draw(theme.label, base + fs1 * 1.35, fs3, 400, theme.c2, a * 0.6);
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    if (T >= SKIP_AFTER) canSkip = true;
    bgFill();
    ctx.save();
    // rung màn hình khi bùng nổ (mạnh hơn với luyện thể / đại cảnh cao)
    const sinceFlash = T - FLASH_AT;
    if (sinceFlash > 0 && sinceFlash < 0.5) {
      const amp = (cfg.theme === "luyen-the" ? 14 : 6) * power * (1 - sinceFlash / 0.5);
      ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    }
    if (T < FLASH_AT) drawGather(T / FLASH_AT);
    else { drawGather(1); drawBurst(clamp(sinceFlash / (TOTAL - FLASH_AT), 0, 1)); }
    ctx.restore();
    // tối mép
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // loé sáng
    if (sinceFlash > -0.12 && sinceFlash < 0.7) {
      const f = sinceFlash < 0 ? 1 + sinceFlash / 0.12 : 1 - sinceFlash / 0.7;
      ctx.fillStyle = rgba(theme.c2, clamp(f, 0, 1) * (0.55 + 0.35 * power));
      ctx.fillRect(0, 0, W, H);
    }
    if (sinceFlash > 0) drawText(sinceFlash);
    // tắt dần cuối
    if (T > TOTAL - 0.35) { ctx.fillStyle = `rgba(0,0,0,${clamp((T - (TOTAL - 0.35)) / 0.35, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    if (T >= TOTAL) { finish(); return; }
    rafId = requestAnimationFrame(frame);
  }

  function finish() {
    if (finished) return;
    finished = true; running = false;
    cancelAnimationFrame(rafId);
    root.style.opacity = "0";
    setTimeout(() => { if (!running) root.style.display = "none"; }, 320);
    const cb = onDoneCb; onDoneCb = null;
    if (typeof cb === "function") cb();
  }

  return {
    play(opts) {
      if (typeof document === "undefined") { if (opts && opts.onDone) opts.onDone(); return; }
      if (running) return;
      const branch = (opts && opts.branchId) || "luyen-khi";
      const key = opts && opts.daoQuy ? "dao-quy" : (THEMES[branch] ? branch : "luyen-khi");
      cfg = { theme: key, name: (opts && opts.name) || "", floor: Number((opts && opts.floor) || 2) };
      theme = THEMES[key];
      power = clamp((cfg.floor - 1) / 8, 0.15, 1); // đại cảnh 2..9 -> 0.15..1
      onDoneCb = (opts && opts.onDone) || null;
      ensureDom();
      root.style.display = "block";
      resize();
      rng = mkRng(1000 + cfg.floor * 31 + key.length * 7);
      build();
      T = 0; finished = false; canSkip = false; running = true; last = performance.now();
      requestAnimationFrame(() => { root.style.opacity = "1"; });
      rafId = requestAnimationFrame(frame);
    },
    isPlaying() { return running; }
  };
})();
