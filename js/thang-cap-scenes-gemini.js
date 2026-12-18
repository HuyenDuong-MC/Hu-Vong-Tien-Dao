/* thang-cap-scenes-gemini.js — 12 cảnh thăng cấp giàu hiệu ứng (Hư Võng Tiên Đạo) */
(function () {
  "use strict";

  const FX_ROOT = typeof window !== "undefined" ? window.THANG_CAP_FX : null;
  if (!FX_ROOT || typeof FX_ROOT.registerScene !== "function") return;

  const FALLBACK_THEMES = {
    "thien-dao": { core: "#fde047", accent: "#f59e0b", glow: "#fef08a", alt: "#38bdf8" },
    default:     { core: "#fbbf24", accent: "#d97706", glow: "#fde68a", alt: "#92400e" },
    "nhan-dao":  { core: "#fdba74", accent: "#fb923c", glow: "#fed7aa", alt: "#f59e0b" },
    "dia-dao":   { core: "#a16207", accent: "#ca8a04", glow: "#eab308", alt: "#78350f" },
    "quy-di":    { core: "#991b1b", accent: "#dc2626", glow: "#7f1d1d", alt: "#f87171" },
    "me-vong":   { core: "#22d3ee", accent: "#f43f5e", glow: "#a5f3fc", alt: "#fb7185" },
    "luyen-khi": { core: "#60a5fa", accent: "#facc15", glow: "#93c5fd", alt: "#38bdf8" },
    "truc-co":   { core: "#2dd4bf", accent: "#14b8a6", glow: "#99f6e4", alt: "#0f766e" },
    "dao-quy":   { core: "#ef4444", accent: "#b91c1c", glow: "#fca5a5", alt: "#7f1d1d" },
    "quy-tu":    { core: "#a855f7", accent: "#7e22ce", glow: "#d8b4fe", alt: "#4c1d95" },
    "luyen-the": { core: "#f97316", accent: "#ea580c", glow: "#fdba74", alt: "#fbbf24" },
    "kiem-tu":   { core: "#f8fafc", accent: "#cbd5e1", glow: "#ffffff", alt: "#94a3b8" }
  };

  const SPRITE_CACHE = Object.create(null);

  function getTheme(h, key) {
    const t = h && h.themes && h.themes[key];
    const fb = FALLBACK_THEMES[key] || FALLBACK_THEMES.default;
    return {
      core: (t && t.core) || fb.core,
      accent: (t && t.accent) || fb.accent,
      glow: (t && t.glow) || fb.glow,
      alt: (t && t.alt) || fb.alt
    };
  }

  function clamp01(h, v) {
    return h && typeof h.clamp01 === "function" ? h.clamp01(v) : (v < 0 ? 0 : v > 1 ? 1 : v);
  }

  function makeCanvas(w, h) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function getPackSprites(key, theme) {
    if (SPRITE_CACHE[key]) return SPRITE_CACHE[key];
    const halo = makeCanvas(220, 220);
    if (halo) {
      const g = halo.getContext("2d");
      const r = g.createRadialGradient(110, 110, 8, 110, 110, 106);
      r.addColorStop(0, theme.glow);
      r.addColorStop(0.36, theme.core);
      r.addColorStop(0.72, theme.alt);
      r.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 220, 220);
    }
    const rays = makeCanvas(280, 280);
    if (rays) {
      const g = rays.getContext("2d");
      g.strokeStyle = theme.glow;
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < 28; i++) {
        const a = (Math.PI * 2 * i) / 28;
        const r0 = 20 + (i % 3) * 8;
        const r1 = 102 + (i % 4) * 9;
        g.moveTo(140 + Math.cos(a) * r0, 140 + Math.sin(a) * r0);
        g.lineTo(140 + Math.cos(a) * r1, 140 + Math.sin(a) * r1);
      }
      g.stroke();
    }
    const cloud = makeCanvas(280, 110);
    if (cloud) {
      const g = cloud.getContext("2d");
      g.strokeStyle = theme.alt;
      g.lineWidth = 2.4;
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const rx = 38 + i * 24;
        const ry = 18 + (i % 2) * 8;
        g.moveTo(140 + rx, 55);
        g.ellipse(140, 55, rx, ry, 0, 0, Math.PI * 2);
      }
      g.stroke();
    }
    SPRITE_CACHE[key] = { halo, rays, cloud };
    return SPRITE_CACHE[key];
  }

  function makeRng(h, seed) {
    return h && typeof h.seeded === "function" ? h.seeded(seed) : Math.random;
  }

  function createSwirlPool(rng, power, minR, maxR) {
    const count = Math.round(150 + clamp01(null, power) * 100);
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      arr[i] = {
        a: rng() * Math.PI * 2,
        r: minR + rng() * (maxR - minR),
        trail: 10 + rng() * 26,
        sz: 1.6 + rng() * 2.8,
        dir: rng() < 0.5 ? -1 : 1,
        ph: rng() * 6.28,
        spd: 0.6 + rng() * 0.9,
        isAlt: i % 2 === 1
      };
    }
    return arr;
  }

  function createBurstPool(rng, count) {
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.24;
      arr[i] = {
        a,
        spd: 140 + rng() * 340,
        sz: 2.2 + rng() * 4.2,
        drag: 0.78 + rng() * 0.18,
        isAlt: i % 3 === 0
      };
    }
    return arr;
  }

  function createTrail(cx, cy, len) {
    const t = new Array(len);
    for (let i = 0; i < len; i++) t[i] = { x: cx, y: cy };
    return t;
  }

  function pushTrail(trail, x, y) {
    for (let i = trail.length - 1; i > 0; i--) {
      trail[i].x = trail[i - 1].x;
      trail[i].y = trail[i - 1].y;
    }
    trail[0].x = x;
    trail[0].y = y;
  }

  function drawTrail(ctx, trail, color, maxW, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    for (let i = 0; i < trail.length - 1; i++) {
      const k = 1 - i / trail.length;
      ctx.globalAlpha = k * alpha;
      ctx.lineWidth = Math.max(1.5, maxW * k);
      ctx.beginPath();
      ctx.moveTo(trail[i].x, trail[i].y);
      ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSwirl(ctx, pool, theme, cx, cy, e, flashAt, swirlBoost, radPull, yAspect) {
    const afterText = e > flashAt + 450;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 2;

    ctx.strokeStyle = theme.core;
    ctx.globalAlpha = 0.56;
    ctx.beginPath();
    for (let i = 0; i < pool.length; i++) {
      const m = pool[i];
      if (m.isAlt) continue;
      const a = m.a + e * 0.0013 * m.dir * m.spd * swirlBoost;
      const r = m.r * radPull;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * yAspect;
      if (afterText && y > 800) continue;
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(a + m.dir * 0.38) * m.trail, y - Math.sin(a + m.dir * 0.38) * m.trail * yAspect);
    }
    ctx.stroke();

    ctx.strokeStyle = theme.alt;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let i = 0; i < pool.length; i++) {
      const m = pool[i];
      if (!m.isAlt) continue;
      const a = m.a + e * 0.0013 * m.dir * m.spd * swirlBoost;
      const r = m.r * radPull;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * yAspect;
      if (afterText && y > 800) continue;
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.cos(a + m.dir * 0.38) * m.trail, y - Math.sin(a + m.dir * 0.38) * m.trail * yAspect);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawBurst(ctx, pool, theme, ox, oy, sinceFlash, gravity) {
    if (sinceFlash < 0) return;
    const bt = sinceFlash / 1000;
    if (bt > 1.5) return;
    const afterText = sinceFlash > 450;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - bt * 0.68);

    ctx.fillStyle = theme.core;
    ctx.beginPath();
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (b.isAlt) continue;
      const dist = b.spd * bt * (1 - (1 - b.drag) * bt * 0.5);
      const x = ox + Math.cos(b.a) * dist;
      const y = oy + Math.sin(b.a) * dist + gravity * bt * bt;
      if (afterText && y > 800) continue;
      ctx.rect(x, y, b.sz, b.sz);
    }
    ctx.fill();

    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (!b.isAlt) continue;
      const dist = b.spd * bt * (1 - (1 - b.drag) * bt * 0.5);
      const x = ox + Math.cos(b.a) * dist;
      const y = oy + Math.sin(b.a) * dist + gravity * bt * bt;
      if (afterText && y > 800) continue;
      ctx.rect(x, y, b.sz, b.sz);
    }
    ctx.fill();
    ctx.restore();
  }

  function drawShockRings(ctx, theme, x, y, sinceFlash, count, maxR) {
    if (sinceFlash < 0) return;
    for (let w = 0; w < count; w++) {
      const wk = (sinceFlash - w * 130) / 920;
      if (wk > 0 && wk < 1) {
        ctx.save();
        ctx.strokeStyle = w % 2 === 1 ? theme.alt : theme.glow;
        ctx.globalAlpha = (1 - wk) * 0.82;
        ctx.lineWidth = 3.2 - w * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 28 + wk * maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawCoreOrb(ctx, spritesPack, theme, x, y, rad, rayAlpha, haloAlpha, darkCore) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (spritesPack.rays && rayAlpha > 0.01) {
      const rs = Math.min(280, rad * 4.5);
      ctx.globalAlpha = rayAlpha;
      ctx.drawImage(spritesPack.rays, x - rs * 0.5, y - rs * 0.5, rs, rs);
    }
    if (spritesPack.halo && haloAlpha > 0.01) {
      const hs = Math.min(220, rad * 3.7);
      ctx.globalAlpha = haloAlpha;
      ctx.drawImage(spritesPack.halo, x - hs * 0.5, y - hs * 0.5, hs, hs);
    }
    ctx.globalCompositeOperation = "source-over";

    ctx.globalAlpha = 1;
    ctx.fillStyle = darkCore ? "#060204" : theme.core;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = darkCore ? theme.accent : theme.glow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, rad * 1.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function updateDomBase(fx, e, flashAt, duration, useBeam, scanPeak, glowPeak) {
    const sf = e - flashAt;
    const flashOp = sf >= 0 && sf < 250 ? (1 - sf / 250) * 0.9 : 0;
    const beamOp = useBeam && sf > 120
      ? Math.sin(Math.min(1, (sf - 120) / Math.max(1, duration - flashAt - 120)) * Math.PI) * 0.92
      : 0;
    const glowOp = (0.28 + 0.55 * Math.sin(Math.min(1, e / duration) * Math.PI)) * glowPeak;
    const scanOp = sf > 0 ? scanPeak * 0.55 : scanPeak;
    fx.setOp(fx.flash, flashOp);
    fx.setOp(fx.beam, beamOp);
    fx.setOp(fx.glow, glowOp);
    fx.setOp(fx.scan, scanOp);
  }

  function buildBolt(rng, x0, y0, x1, y1, segs, jitter, width, branchCount) {
    const pts = new Array(segs + 1);
    pts[0] = { x: x0, y: y0 };
    let ox = 0;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const damp = Math.sin(t * Math.PI);
      ox += (rng() - 0.5) * jitter * 0.65;
      pts[i] = {
        x: x0 + (x1 - x0) * t + ox * damp,
        y: y0 + (y1 - y0) * t + (rng() - 0.5) * 14 * damp
      };
    }
    pts[segs] = { x: x1, y: y1 };
    const branches = [];
    for (let b = 0; b < branchCount; b++) {
      const idx = 2 + Math.floor(rng() * Math.max(1, segs - 4));
      const base = pts[idx];
      const dir = rng() < 0.5 ? -1 : 1;
      const len = 36 + rng() * 54;
      branches.push([
        { x: base.x, y: base.y },
        { x: base.x + dir * len * 0.55, y: base.y + len * 0.35 },
        { x: base.x + dir * len, y: base.y + len * 0.82 }
      ]);
    }
    return { pts, branches, width };
  }

  function strokeBoltPack(ctx, bolt, theme, alpha, scale) {
    if (!bolt || alpha <= 0.01) return;
    const pts = bolt.pts;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = theme.alt;
    ctx.globalAlpha = alpha * 0.55;
    ctx.lineWidth = bolt.width * scale * 2.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = theme.glow;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = bolt.width * scale;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    if (bolt.branches && bolt.branches.length) {
      ctx.strokeStyle = theme.core;
      ctx.globalAlpha = alpha * 0.8;
      ctx.lineWidth = Math.max(1.2, bolt.width * scale * 0.45);
      ctx.beginPath();
      for (let b = 0; b < bolt.branches.length; b++) {
        const bp = bolt.branches[b];
        ctx.moveTo(bp[0].x, bp[0].y);
        ctx.lineTo(bp[1].x, bp[1].y);
        ctx.lineTo(bp[2].x, bp[2].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 1. kim-dan:thien-dao
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:thien-dao", {
    duration: 5600,
    flashAt: 1600,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 101);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.bolts = [
        buildBolt(rng, 165, 120, st.cx - 32, st.cy - 18, 11, 36, 3.0, 2),
        buildBolt(rng, 555, 120, st.cx + 38, st.cy - 10, 11, 38, 3.0, 2),
        buildBolt(rng, 115, 132, st.cx - 12, st.cy + 6, 12, 42, 3.3, 3),
        buildBolt(rng, 605, 132, st.cx + 18, st.cy + 14, 12, 42, 3.3, 3)
      ];
      st.dragonBolt = buildBolt(rng, st.cx, 120, st.cx, st.cy + 16, 16, 56, 8.8, 5);
      st.swirl = createSwirlPool(rng, pwr, 36, 230);
      st.burst = createBurstPool(rng, 88);
      st.pillar = new Array(28);
      for (let i = 0; i < 28; i++) {
        st.pillar[i] = { ox: (rng() - 0.5) * 140, ph: rng(), spd: 0.45 + rng() * 0.65, sz: 2 + rng() * 3.5 };
      }
      st.trail = createTrail(st.cx, st.cy, 10);
      st.fired = [false, false, false, false, false, false];
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "thien-dao");
      const sp = getPackSprites("thien-dao", theme);
      const ctx = fx.ctx;
      const audio = h.audio;
      const flashAt = 1600, duration = 5600;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      let groundFlash = 0;
      for (let i = 0; i < 4; i++) {
        const t0 = i * 240;
        if (e >= t0 && e < t0 + 220) {
          if (!st.fired[i]) {
            st.fired[i] = true;
            st.shake = Math.max(st.shake || 0, 8 + pwr * 7);
            if (audio && audio.playThunderStrike) audio.playThunderStrike(i);
          }
          const k = 1 - (e - t0) / 220;
          groundFlash = Math.max(groundFlash, k * 0.35);
          strokeBoltPack(ctx, st.bolts[i], theme, k, 1.1);
        }
      }
      if (e >= 980 && e < 1460) {
        if (!st.fired[4]) {
          st.fired[4] = true;
          st.shake = Math.max(st.shake || 0, 18 + pwr * 10);
          if (audio && audio.playThunderStrike) audio.playThunderStrike(4);
        }
        const k = 1 - (e - 980) / 480;
        groundFlash = Math.max(groundFlash, k * 0.55);
        strokeBoltPack(ctx, st.dragonBolt, theme, k, 1.35);
        const rk = clamp01(h, (e - 980) / 480);
        ctx.save();
        ctx.strokeStyle = theme.glow;
        ctx.globalAlpha = (1 - rk) * 0.85;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(st.cx, 995, 36 + rk * 260, 12 + rk * 42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      updateDomBase(fx, e, flashAt, duration, true, 0.1, 0.85);
      if (groundFlash > 0) fx.setOp(fx.flash, Math.max(groundFlash, sf >= 0 && sf < 250 ? (1 - sf / 250) * 0.9 : 0));

      const beamOp = sf > 120 ? Math.sin(clamp01(h, (sf - 120) / (duration - flashAt - 120)) * Math.PI) * 0.92 : 0;
      if (beamOp > 0.02) {
        ctx.save();
        if (sp.cloud) {
          ctx.globalAlpha = beamOp * 0.85;
          ctx.drawImage(sp.cloud, st.cx - 140, 120, 280, 110);
        }
        ctx.fillStyle = theme.glow;
        ctx.beginPath();
        for (let i = 0; i < st.pillar.length; i++) {
          const pm = st.pillar[i];
          const p = (pm.ph + e * 0.00055 * pm.spd) % 1;
          const y = 980 - p * 820;
          if (y > 800 && sf > 450) continue;
          ctx.rect(st.cx + pm.ox * (1 - p * 0.35), y, pm.sz, pm.sz);
        }
        ctx.globalAlpha = beamOp * 0.7;
        ctx.fill();
        ctx.restore();
      }

      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, e < flashAt ? 1 + (e / flashAt) * 2.4 : 0.85, e < flashAt ? 1 - 0.45 * (e / flashAt) - 0.14 * preComp : 1.05, 0.78);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "thien-dao", sf >= 0 ? 0.65 + 0.25 * Math.sin(e * 0.011) : 0.35 + 0.2 * Math.sin(e * 0.011));
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 320);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 140);

      let ox = st.cx, oy = st.cy, rad = (24 + pwr * 16) * (1 - 0.16 * preComp);
      if (sf >= 0) {
        const swell = sf < 220 ? 1 + 0.65 * Math.sin((sf / 220) * Math.PI) : 1;
        const moveK = clamp01(h, (sf - 240) / 1400);
        const ease = moveK * moveK * (3 - 2 * moveK);
        ox = st.cx + (st.dx - st.cx) * ease;
        oy = st.cy + (st.dy - st.cy) * ease;
        rad = (24 + pwr * 16) * swell * (1 - 0.38 * ease);
      }
      pushTrail(st.trail, ox, oy);
      drawTrail(ctx, st.trail, theme.glow, rad * 0.6, 0.45);
      drawCoreOrb(ctx, sp, theme, ox, oy, rad, sf >= 0 ? 0.65 : 0.3 + 0.2 * preComp, 0.75, false);

      if (sf > 1100) {
        if (!st.fired[5] && audio && audio.playDantianEntry) {
          st.fired[5] = true;
          audio.playDantianEntry();
        }
        const rk = clamp01(h, (sf - 1100) / 1100);
        ctx.save();
        ctx.globalAlpha = (1 - rk) * 0.9;
        ctx.lineWidth = 3;
        ctx.strokeStyle = theme.glow;
        ctx.beginPath();
        ctx.arc(st.dx, st.dy, 16 + rk * 84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = theme.alt;
        ctx.beginPath();
        ctx.arc(st.dx, st.dy, 10 + rk * 54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 2. kim-dan:default
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:default", {
    duration: 5000,
    flashAt: 1450,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 202);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 42, 220);
      st.burst = createBurstPool(rng, 84);
      st.trail = createTrail(st.cx, st.cy, 10);
      st.fired = [false, false];
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "default");
      const sp = getPackSprites("default", theme);
      const ctx = fx.ctx;
      const flashAt = 1450, duration = 5000;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired[0]) {
        st.fired[0] = true;
        st.shake = Math.max(st.shake || 0, 12 + pwr * 8);
        if (h.audio && h.audio.playHeavenChime) h.audio.playHeavenChime();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.06, 0.78);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, e < flashAt ? 1 + (e / flashAt) * 2.1 : 0.75, e < flashAt ? 1 - 0.42 * (e / flashAt) - 0.14 * preComp : 1.0, 0.75);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "default", 0.45 + 0.2 * Math.sin(e * 0.009));

      // Vòng quỹ đạo nghiêng quanh đan cầu
      ctx.save();
      ctx.translate(st.cx, st.cy);
      ctx.rotate(e * 0.0014);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 130 * (1 - 0.12 * preComp), 42, 0.35, 0, Math.PI * 2);
      ctx.ellipse(0, 0, 110 * (1 - 0.12 * preComp), 36, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 280);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 110);

      let ox = st.cx, oy = st.cy, rad = (24 + pwr * 15) * (1 - 0.16 * preComp);
      if (sf >= 0) {
        const swell = sf < 240 ? 1 + 0.68 * Math.sin((sf / 240) * Math.PI) : 1;
        const moveK = clamp01(h, (sf - 240) / 1350);
        const ease = moveK * moveK * (3 - 2 * moveK);
        ox = st.cx + (st.dx - st.cx) * ease;
        oy = st.cy + (st.dy - st.cy) * ease;
        rad = (24 + pwr * 15) * swell * (1 - 0.4 * ease);
      }
      pushTrail(st.trail, ox, oy);
      drawTrail(ctx, st.trail, theme.glow, rad * 0.62, 0.48);
      drawCoreOrb(ctx, sp, theme, ox, oy, rad, sf >= 0 ? 0.6 : 0.28, 0.72, false);

      if (sf > 1050) {
        if (!st.fired[1] && h.audio && h.audio.playDantianEntry) {
          st.fired[1] = true;
          h.audio.playDantianEntry();
        }
        const rk = clamp01(h, (sf - 1050) / 1100);
        ctx.save();
        ctx.strokeStyle = theme.glow;
        ctx.globalAlpha = (1 - rk) * 0.85;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(st.dx, st.dy, 14 + rk * 78, 0, Math.PI * 2);
        ctx.ellipse(st.dx, st.dy + 12, 26 + rk * 95, 10 + rk * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 3. kim-dan:nhan-dao
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:nhan-dao", {
    duration: 5200,
    flashAt: 1500,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 303);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 44, 220);
      st.burst = createBurstPool(rng, 82);
      st.petals = new Array(36);
      for (let i = 0; i < 36; i++) {
        st.petals[i] = { x: 80 + rng() * 560, y: 120 + rng() * 680, vy: 28 + rng() * 44, ph: rng() * 6.28, sz: 3 + rng() * 4 };
      }
      st.trail = createTrail(st.cx, st.cy, 9);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "nhan-dao");
      const sp = getPackSprites("nhan-dao", theme);
      const ctx = fx.ctx;
      const flashAt = 1500, duration = 5200;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 4 + pwr * 3); // ôn hòa, không rung mạnh
        if (h.audio && h.audio.playHeavenChime) h.audio.playHeavenChime();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.02, 0.72);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, e < flashAt ? 0.9 + (e / flashAt) * 1.4 : 0.65, 1 - 0.35 * clamp01(h, e / flashAt) - 0.12 * preComp, 0.8);

      // Dải hương khí cong mảnh bay lên
      ctx.save();
      ctx.strokeStyle = theme.glow;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let s = 0; s < 5; s++) {
        const bx = st.cx + (s - 2) * 68;
        ctx.moveTo(bx, 790);
        for (let y = 790; y >= 220; y -= 60) {
          const wx = bx + Math.sin(y * 0.016 + e * 0.002 + s) * 26;
          ctx.lineTo(wx, y);
        }
      }
      ctx.stroke();

      // Cánh sáng nhẹ rơi
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let i = 0; i < st.petals.length; i++) {
        const pt = st.petals[i];
        const y = 140 + ((pt.y + e * 0.04 * (pt.vy / 35)) % 650);
        const x = pt.x + Math.sin(e * 0.002 + pt.ph) * 22;
        ctx.rect(x, y, pt.sz, pt.sz * 0.7);
      }
      ctx.fill();
      ctx.restore();

      const breathe = 0.5 + 0.5 * Math.sin(e * 0.005);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "nhan-dao", 0.4 + 0.25 * breathe);
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 2, 260);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 45);

      let ox = st.cx, oy = st.cy;
      const rad = (24 + pwr * 14) * (1 - 0.14 * preComp) * (1 + 0.08 * breathe);
      if (sf >= 0) {
        const moveK = clamp01(h, (sf - 200) / 1400);
        const ease = moveK * moveK * (3 - 2 * moveK);
        ox = st.cx + (st.dx - st.cx) * ease;
        oy = st.cy + (st.dy - st.cy) * ease;
      }
      pushTrail(st.trail, ox, oy);
      drawTrail(ctx, st.trail, theme.glow, rad * 0.55, 0.4);
      drawCoreOrb(ctx, sp, theme, ox, oy, rad, 0.35 + 0.2 * breathe, 0.72, false);
    }
  });

  // =========================================================================
  // 4. kim-dan:dia-dao
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:dia-dao", {
    duration: 5200,
    flashAt: 1500,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 404);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 50, 230);
      st.burst = createBurstPool(rng, 86);
      st.fissures = [];
      for (let i = 0; i < 10; i++) {
        const dir = i < 5 ? -1 : 1;
        const len = 90 + rng() * 190;
        st.fissures.push({ x0: st.cx + (rng() - 0.5) * 80, y0: 990, x1: st.cx + dir * len, y1: 950 - rng() * 110 });
      }
      st.trail = createTrail(st.cx, st.cy, 8);
      st.waves = [false, false, false];
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "dia-dao");
      const sp = getPackSprites("dia-dao", theme);
      const ctx = fx.ctx;
      const flashAt = 1500, duration = 5200;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      updateDomBase(fx, e, flashAt, duration, false, 0.08, 0.75);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, e < flashAt ? 0.8 + (e / flashAt) * 1.5 : 0.6, 1 - 0.35 * clamp01(h, e / flashAt) - 0.15 * preComp, 0.62);

      // Nứt đất phát sáng lan từ dưới chân + 3 đợt xung chấn ngang mạnh dần
      const crackGrow = clamp01(h, e / 1300);
      ctx.save();
      ctx.strokeStyle = theme.glow;
      ctx.globalAlpha = sf > 450 ? 0.25 : 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < st.fissures.length; i++) {
        const f = st.fissures[i];
        ctx.moveTo(f.x0, f.y0);
        ctx.lineTo(f.x0 + (f.x1 - f.x0) * crackGrow, f.y0 + (f.y1 - f.y0) * crackGrow);
      }
      ctx.stroke();

      for (let i = 0; i < 3; i++) {
        const t0 = 300 + i * 360;
        if (e >= t0 && !st.waves[i]) {
          st.waves[i] = true;
          st.shake = Math.max(st.shake || 0, 10 + i * 5 + pwr * 8);
          if (h.audio && h.audio.playThunderStrike) h.audio.playThunderStrike(i);
        }
        const wk = clamp01(h, (e - t0) / 620);
        if (wk > 0 && wk < 1 && !(sf > 450)) {
          ctx.strokeStyle = theme.accent;
          ctx.globalAlpha = (1 - wk) * 0.85;
          ctx.lineWidth = 3 + i;
          ctx.strokeRect(st.cx - wk * 300, 960 - wk * 16, wk * 600, 56 + wk * 32);
        }
      }
      ctx.restore();

      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "dia-dao", 0.55);
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 290);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 220);

      // Quả cầu nặng và chậm
      const moveK = sf >= 0 ? clamp01(h, sf / 1900) : 0;
      const ease = moveK * moveK * (3 - 2 * moveK);
      const ox = st.cx + (st.dx - st.cx) * ease;
      const oy = st.cy + (st.dy - st.cy) * ease;
      const rad = (28 + pwr * 18) * (1 - 0.15 * preComp) * (sf >= 0 && sf < 260 ? 1.28 : 1 - 0.3 * ease);
      pushTrail(st.trail, ox, oy);
      drawTrail(ctx, st.trail, theme.accent, rad * 0.65, 0.45);
      drawCoreOrb(ctx, sp, theme, ox, oy, rad, 0.45, 0.78, false);
    }
  });

  // =========================================================================
  // 5. kim-dan:quy-di (nhật thực, quay ngược, KHÔNG mắt dọc)
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:quy-di", {
    duration: 5400,
    flashAt: 1550,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 505);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 44, 240);
      st.burst = createBurstPool(rng, 92);
      st.veins = [];
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16;
        st.veins.push({ a, len: 180 + rng() * 140 });
      }
      st.trail = createTrail(st.cx, st.cy, 9);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "quy-di");
      const sp = getPackSprites("quy-di", theme);
      const ctx = fx.ctx;
      const flashAt = 1550, duration = 5400;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 16 + pwr * 9);
        if (h.audio && h.audio.playGlitchStatic) h.audio.playGlitchStatic();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.22, 0.9);
      // Xoáy ngược chiều
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, -e, flashAt, e < flashAt ? 1 + (e / flashAt) * 2.3 : 0.9, 1 - 0.4 * clamp01(h, e / flashAt) - 0.14 * preComp, 0.8);

      // Gân huyết mọc từ lõi ra rồi quay NGƯỢC chiều + ấn tròn nhiều lớp quay ngược
      const vGrow = clamp01(h, e / 1450);
      ctx.save();
      ctx.translate(st.cx, st.cy);
      ctx.rotate(-e * 0.0016);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < st.veins.length; i++) {
        const v = st.veins[i];
        const l = v.len * vGrow;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(v.a) * l, Math.sin(v.a) * l);
      }
      ctx.stroke();

      ctx.strokeStyle = theme.alt;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 118, 0, Math.PI * 2);
      ctx.arc(0, 0, 166, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "quy-di", 0.6);
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 300);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 95);

      const rad = (26 + pwr * 16) * (1 - 0.16 * preComp) * (sf >= 0 && sf < 240 ? 1.45 : 1);
      pushTrail(st.trail, st.cx, st.cy);
      drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.6, 0.85, true); // lõi đen có vành lửa đỏ
    }
  });

  // =========================================================================
  // 6. kim-dan:me-vong
  // =========================================================================
  FX_ROOT.registerScene("kim-dan:me-vong", {
    duration: 5000,
    flashAt: 1400,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 606);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 40, 230);
      st.burst = createBurstPool(rng, 84);
      st.trail = createTrail(st.cx, st.cy, 8);
      st.lastStep = -1;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "me-vong");
      const sp = getPackSprites("me-vong", theme);
      const ctx = fx.ctx;
      const flashAt = 1400, duration = 5000;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      const step = Math.floor(e / 130);
      if (step !== st.lastStep) {
        st.lastStep = step;
        if (step % 4 === 0 && h.audio && h.audio.playGlitchStatic) h.audio.playGlitchStatic();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.85, 0.65);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 1.6, 1 - 0.35 * clamp01(h, e / flashAt) - 0.14 * preComp, 0.78);

      const blinkHide = step % 7 === 0 && e < flashAt;
      if (!blinkHide && typeof h.drawFigure === "function") h.drawFigure(ctx, st, "me-vong", 0.55);

      const off = ((step % 5) - 2) * 16;
      const rad = (24 + pwr * 15) * (1 - 0.15 * preComp) * (sf >= 0 && sf < 220 ? 1.45 : 1);
      pushTrail(st.trail, st.cx + off, st.cy);
      drawTrail(ctx, st.trail, theme.core, rad * 0.5, 0.4);

      // Dư ảnh quả cầu chồng 3 lớp trượt qua lại
      drawCoreOrb(ctx, sp, { core: theme.core, accent: theme.core, glow: theme.core }, st.cx - off, st.cy, rad * 0.94, 0.4, 0.45, false);
      drawCoreOrb(ctx, sp, { core: theme.accent, accent: theme.accent, glow: theme.accent }, st.cx + off, st.cy, rad * 0.94, 0.4, 0.45, false);
      if (!blinkHide) drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.55, 0.7, false);

      // Các thanh nhiễu xanh/đỏ lệch pha
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = theme.core;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const y = 170 + ((i * 150 + step * 43) % 610);
        ctx.rect(68 - off, y, 560, 5);
      }
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const y = 185 + ((i * 150 + step * 43) % 610);
        ctx.rect(82 + off, y, 560, 4);
      }
      ctx.fill();
      ctx.restore();

      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 290);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 70);
    }
  });

  // =========================================================================
  // 7. luyen-khi (KHÔNG hoa sen)
  // =========================================================================
  FX_ROOT.registerScene("luyen-khi", {
    duration: 4800,
    flashAt: 1400,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 707);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 38, 250);
      st.burst = createBurstPool(rng, 86);
      st.trail = createTrail(st.dx, st.dy, 8);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "luyen-khi");
      const sp = getPackSprites("luyen-khi", theme);
      const ctx = fx.ctx;
      const flashAt = 1400, duration = 4800;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 10 + pwr * 7);
        if (h.audio && h.audio.playDantianEntry) h.audio.playDantianEntry();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.04, 0.78);
      // Hội tụ về đan điền (dx, dy)
      drawSwirl(ctx, st.swirl, theme, st.dx, st.dy, e, flashAt, e < flashAt ? 1 + (e / flashAt) * 2.2 : 0.85, e < flashAt ? 1 - 0.65 * (e / flashAt) - 0.15 * preComp : 1.1, 0.82);

      // Kinh mạch sáng lên từ đan điền ra tứ chi
      const mk = clamp01(h, e / 1350);
      ctx.save();
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(st.dx, st.dy); ctx.lineTo(st.dx, st.dy - 175 * mk);
      ctx.moveTo(st.dx, st.dy - 120 * mk); ctx.lineTo(st.dx - 110 * mk, st.dy - 55 * mk);
      ctx.moveTo(st.dx, st.dy - 120 * mk); ctx.lineTo(st.dx + 110 * mk, st.dy - 55 * mk);
      ctx.moveTo(st.dx, st.dy); ctx.lineTo(st.dx - 85 * mk, st.dy + 135 * mk);
      ctx.moveTo(st.dx, st.dy); ctx.lineTo(st.dx + 85 * mk, st.dy + 135 * mk);
      ctx.stroke();
      ctx.restore();

      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "luyen-khi", 0.35 + 0.45 * mk);
      drawShockRings(ctx, theme, st.dx, st.dy, sf, 3, 270);
      drawBurst(ctx, st.burst, theme, st.dx, st.dy, sf, 80);

      const rad = (18 + pwr * 14) * (0.4 + 0.6 * mk) * (1 - 0.16 * preComp) * (sf >= 0 && sf < 220 ? 1.55 : 1);
      pushTrail(st.trail, st.dx, st.dy);
      drawCoreOrb(ctx, sp, theme, st.dx, st.dy, rad, 0.6, 0.8, false);
    }
  });

  // =========================================================================
  // 8. truc-co
  // =========================================================================
  FX_ROOT.registerScene("truc-co", {
    duration: 4900,
    flashAt: 1400,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 808);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 42, 230);
      st.burst = createBurstPool(rng, 88);
      st.trail = createTrail(st.dx, st.dy, 8);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "truc-co");
      const sp = getPackSprites("truc-co", theme);
      const ctx = fx.ctx;
      const flashAt = 1400, duration = 4900;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 12 + pwr * 7);
        if (h.audio && h.audio.playHeavenChime) h.audio.playHeavenChime();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.04, 0.78);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 1.5, 1 - 0.35 * clamp01(h, e / flashAt) - 0.14 * preComp, 0.78);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "truc-co", 0.55);

      // Hai đa giác xoay ngược chiều quanh người, nối nhau bằng tia
      const r1 = 165 * (1 - 0.12 * preComp), r2 = 112 * (1 - 0.12 * preComp);
      const a1 = e * 0.0012, a2 = -e * 0.0016;
      ctx.save();
      ctx.strokeStyle = theme.core;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = a1 + (Math.PI * 2 * i) / 6;
        const x = st.cx + Math.cos(ang) * r1, y = st.cy + Math.sin(ang) * r1;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = a2 + (Math.PI * 2 * i) / 6;
        const x = st.cx + Math.cos(ang) * r2, y = st.cy + Math.sin(ang) * r2;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = theme.glow;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const g1 = a1 + (Math.PI * 2 * i) / 6;
        const g2 = a2 + (Math.PI * 2 * i) / 6;
        ctx.moveTo(st.cx + Math.cos(g1) * r1, st.cy + Math.sin(g1) * r1);
        ctx.lineTo(st.cx + Math.cos(g2) * r2, st.cy + Math.sin(g2) * r2);
      }
      ctx.stroke();
      ctx.restore();

      drawShockRings(ctx, theme, st.dx, st.dy, sf, 3, 280);
      drawBurst(ctx, st.burst, theme, st.dx, st.dy, sf, 120);

      // Khối pha lê xanh ở đan điền
      const cr = (22 + pwr * 12) * (1 - 0.15 * preComp) * (sf >= 0 && sf < 220 ? 1.5 : 1);
      pushTrail(st.trail, st.dx, st.dy);
      drawCoreOrb(ctx, sp, theme, st.dx, st.dy, cr * 0.85, 0.55, 0.75, false);
      ctx.save();
      ctx.translate(st.dx, st.dy);
      ctx.rotate(e * 0.001);
      ctx.fillStyle = theme.glow;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -cr * 1.3); ctx.lineTo(cr * 0.85, 0); ctx.lineTo(0, cr * 1.3); ctx.lineTo(-cr * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  });

  // =========================================================================
  // 9. dao-quy
  // =========================================================================
  FX_ROOT.registerScene("dao-quy", {
    duration: 5200,
    flashAt: 1500,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 909);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 42, 240);
      st.burst = createBurstPool(rng, 92);
      st.veins = [];
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * 2 * i) / 18 + (rng() - 0.5) * 0.2;
        st.veins.push({ x0: st.cx + Math.cos(a) * 350, y0: st.cy + Math.sin(a) * 470 });
      }
      st.drops = new Array(28);
      for (let i = 0; i < 28; i++) {
        st.drops[i] = { x: 110 + rng() * 500, ph: rng(), spd: 0.4 + rng() * 0.7, sz: 2.5 + rng() * 3.5 };
      }
      st.openEye = rng() > 0.3;
      st.trail = createTrail(st.cx, st.cy, 8);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "dao-quy");
      const sp = getPackSprites("dao-quy", theme);
      const ctx = fx.ctx;
      const flashAt = 1500, duration = 5200;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      // Tim đập gấp dần (cả màn rung nhịp)
      const beatHz = e < flashAt ? 1.4 + (e / flashAt) * 4.8 : 1.6;
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(e * 0.00628 * beatHz), 3);
      if (pulse > 0.92 && e < flashAt) st.shake = Math.max(st.shake || 0, 3 + (e / flashAt) * 6);
      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 17 + pwr * 9);
        if (h.audio && h.audio.playGlitchStatic) h.audio.playGlitchStatic();
      }

      updateDomBase(fx, e, flashAt, duration, false, 0.22, 0.55 + 0.45 * pulse);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 1.2 + pulse * 1.4, 1 - 0.38 * clamp01(h, e / flashAt) - 0.14 * preComp, 0.8);

      // Gân đỏ bò dày từ mép vào tâm
      const vk = clamp01(h, e / 1450);
      ctx.save();
      ctx.strokeStyle = theme.core;
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < st.veins.length; i++) {
        const v = st.veins[i];
        ctx.moveTo(v.x0, v.y0);
        ctx.lineTo(v.x0 + (st.cx - v.x0) * vk, v.y0 + (st.cy - v.y0) * vk);
      }
      ctx.stroke();

      // Máu đen nhỏ giọt ngược lên
      ctx.fillStyle = "#180306";
      ctx.beginPath();
      for (let i = 0; i < st.drops.length; i++) {
        const d = st.drops[i];
        const p = (d.ph + e * 0.0005 * d.spd) % 1;
        const y = 960 - p * 780;
        if (y > 800 && sf > 450) continue;
        ctx.rect(d.x, y, d.sz, d.sz * 2.2);
      }
      ctx.fill();
      ctx.restore();

      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "dao-quy", 0.45 + 0.4 * pulse);
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 300);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, -60);

      const rad = (24 + pwr * 15) * (1 - 0.16 * preComp) * (1 + 0.25 * pulse);
      pushTrail(st.trail, st.cx, st.cy);
      drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.55, 0.8, false);

      // Bùng nổ mở một mắt dọc
      if (sf >= 0 && st.openEye) {
        const ek = clamp01(h, sf / 300);
        ctx.save();
        ctx.fillStyle = "#060102";
        ctx.strokeStyle = theme.glow;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(st.cx, st.cy, 14 * ek, 52 * ek, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // =========================================================================
  // 10. quy-tu
  // =========================================================================
  FX_ROOT.registerScene("quy-tu", {
    duration: 5200,
    flashAt: 1450,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 1010);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 46, 235);
      st.burst = createBurstPool(rng, 88);
      st.ghosts = new Array(16);
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16;
        st.ghosts[i] = { a, spd: 110 + rng() * 190, sz: 14 + rng() * 16 };
      }
      st.trail = createTrail(st.cx, st.cy, 9);
      st.fired = false;
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "quy-tu");
      const sp = getPackSprites("quy-tu", theme);
      const ctx = fx.ctx;
      const flashAt = 1450, duration = 5200;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      if (sf >= 0 && !st.fired) {
        st.fired = true;
        st.shake = Math.max(st.shake || 0, 15 + pwr * 8);
        if (h.audio && h.audio.playGlitchStatic) h.audio.playGlitchStatic();
      }
      updateDomBase(fx, e, flashAt, duration, false, 0.2, 0.85);
      // Quỷ hỏa tím bay lên theo dải xoắn
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 1.8, 1 - 0.4 * clamp01(h, e / flashAt) - 0.15 * preComp, 0.85);

      // Xích hồn nhiều lớp siết dần quanh người
      const tight = 1 - 0.48 * clamp01(h, e / 1400) - 0.12 * preComp;
      ctx.save();
      ctx.strokeStyle = theme.glow;
      ctx.setLineDash([14, 8]);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const yy = st.cy - 90 + i * 68;
        ctx.moveTo(st.cx + 210 * tight, yy);
        ctx.ellipse(st.cx, yy, 210 * tight, 32, 0.16 * (i % 2 === 0 ? 1 : -1), 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "quy-tu", 0.6);
      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 300);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, -50);

      // Hồn ma mờ tản ra lúc bùng nổ
      if (sf >= 0) {
        const gt = sf / 1200;
        if (gt < 1.3) {
          ctx.save();
          ctx.fillStyle = theme.glow;
          ctx.globalAlpha = Math.max(0, (1 - gt * 0.75) * 0.45);
          ctx.beginPath();
          for (let i = 0; i < st.ghosts.length; i++) {
            const g = st.ghosts[i];
            const dist = g.spd * gt;
            const gx = st.cx + Math.cos(g.a + gt) * dist;
            const gy = st.cy + Math.sin(g.a + gt) * dist - 60 * gt;
            if (gy > 800 && sf > 450) continue;
            ctx.moveTo(gx + g.sz, gy);
            ctx.arc(gx, gy, g.sz, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.restore();
        }
      }

      const rad = (24 + pwr * 15) * (1 - 0.16 * preComp) * (sf >= 0 && sf < 230 ? 1.5 : 1);
      pushTrail(st.trail, st.cx, st.cy);
      drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.58, 0.82, true);
    }
  });

  // =========================================================================
  // 11. luyen-the
  // =========================================================================
  FX_ROOT.registerScene("luyen-the", {
    duration: 5000,
    flashAt: 1450,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 1111);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 44, 235);
      st.burst = createBurstPool(rng, 90);
      st.drips = new Array(22);
      for (let i = 0; i < 22; i++) {
        st.drips[i] = { ox: (rng() - 0.5) * 140, ph: rng(), spd: 0.5 + rng() * 0.7, sz: 3 + rng() * 3 };
      }
      st.trail = createTrail(st.cx, st.cy, 9);
      st.hits = [false, false, false, false];
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "luyen-the");
      const sp = getPackSprites("luyen-the", theme);
      const ctx = fx.ctx;
      const flashAt = 1450, duration = 5000;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      // Nhịp đấm 3 lần mạnh dần
      for (let i = 0; i < 3; i++) {
        const t0 = 260 + i * 340;
        if (e >= t0 && !st.hits[i]) {
          st.hits[i] = true;
          st.shake = Math.max(st.shake || 0, 10 + i * 5 + pwr * 7);
          if (h.audio && h.audio.playThunderStrike) h.audio.playThunderStrike(i);
        }
        const wk = clamp01(h, (e - t0) / 520);
        if (wk > 0 && wk < 1) {
          ctx.save();
          ctx.strokeStyle = theme.alt;
          ctx.globalAlpha = (1 - wk) * 0.85;
          ctx.lineWidth = 3.5 + i;
          ctx.beginPath();
          ctx.arc(st.cx, st.cy, 28 + wk * (170 + i * 45), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (sf >= 0 && !st.hits[3]) {
        st.hits[3] = true;
        st.shake = Math.max(st.shake || 0, 18 + pwr * 9);
      }

      updateDomBase(fx, e, flashAt, duration, false, 0.05, 0.82);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 1.7, 1 - 0.38 * clamp01(h, e / flashAt) - 0.15 * preComp, 0.78);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "luyen-the", 0.65);

      // Đồng nóng chảy nhỏ giọt từ bóng người
      ctx.save();
      ctx.fillStyle = theme.alt;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      for (let i = 0; i < st.drips.length; i++) {
        const d = st.drips[i];
        const p = (d.ph + e * 0.0007 * d.spd) % 1;
        const y = st.cy - 40 + p * 430;
        if (y > 800 && sf > 450) continue;
        ctx.rect(st.cx + d.ox, y, d.sz, d.sz * 2.4);
      }
      ctx.fill();
      ctx.restore();

      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 310);
      // Đá vỡ bay lên rồi rơi (trọng lực cao)
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 280);

      const rad = (25 + pwr * 16) * (1 - 0.16 * preComp) * (sf >= 0 && sf < 230 ? 1.55 : 1);
      pushTrail(st.trail, st.cx, st.cy);
      drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.6, 0.8, false);
    }
  });

  // =========================================================================
  // 12. kiem-tu
  // =========================================================================
  FX_ROOT.registerScene("kiem-tu", {
    duration: 4800,
    flashAt: 1350,
    init(st) {
      const h = FX_ROOT.helpers || {};
      const rng = makeRng(h, 1212);
      const pwr = clamp01(h, Number(st.power) || 0.5);
      st.swirl = createSwirlPool(rng, pwr, 46, 250);
      st.burst = createBurstPool(rng, 92);
      st.swords = new Array(16);
      for (let i = 0; i < 16; i++) {
        st.swords[i] = { a: (Math.PI * 2 * i) / 16, r0: 390 + (i % 3) * 45 };
      }
      st.trail = createTrail(st.cx, st.cy, 10);
      st.fired = [false, false];
    },
    frame(fx, st, e) {
      const h = fx.helpers || {};
      const theme = getTheme(h, "kiem-tu");
      const sp = getPackSprites("kiem-tu", theme);
      const ctx = fx.ctx;
      const flashAt = 1350, duration = 4800;
      const pwr = clamp01(h, Number(st.power) || 0.5);
      const sf = e - flashAt;
      const preComp = e >= flashAt - 120 && e < flashAt ? (e - (flashAt - 120)) / 120 : 0;

      updateDomBase(fx, e, flashAt, duration, false, 0.04, 0.72);
      drawSwirl(ctx, st.swirl, theme, st.cx, st.cy, e, flashAt, 2.2, 1 - 0.45 * clamp01(h, e / flashAt) - 0.16 * preComp, 0.76);
      if (typeof h.drawFigure === "function") h.drawFigure(ctx, st, "kiem-tu", 0.6);

      // Kiếm quang từ mép hội tụ vào tâm
      const ck = clamp01(h, e / 1250);
      ctx.save();
      ctx.strokeStyle = theme.core;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < st.swords.length; i++) {
        const sw = st.swords[i];
        const r = sw.r0 * (1 - ck * 0.92);
        ctx.moveTo(st.cx + Math.cos(sw.a) * r, st.cy + Math.sin(sw.a) * r);
        ctx.lineTo(st.cx + Math.cos(sw.a) * (r + 95), st.cy + Math.sin(sw.a) * (r + 95));
      }
      ctx.stroke();

      // Vạch sáng cắt không gian ngay trước khi chém (120ms cuối)
      if (preComp > 0) {
        ctx.strokeStyle = theme.glow;
        ctx.globalAlpha = preComp;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(80, 220); ctx.lineTo(640, 740);
        ctx.moveTo(640, 220); ctx.lineTo(80, 740);
        ctx.stroke();
      }

      // Hai nhát chém chéo để lại vệt tan dần
      if (sf >= 0) {
        if (!st.fired[0]) {
          st.fired[0] = true;
          st.shake = Math.max(st.shake || 0, 14 + pwr * 8);
          if (h.audio && h.audio.playThunderStrike) h.audio.playThunderStrike(1);
        }
        const s1 = clamp01(h, sf / 320);
        const fade1 = clamp01(h, 1 - sf / 1400);
        if (fade1 > 0.01) {
          ctx.strokeStyle = theme.glow;
          ctx.globalAlpha = fade1;
          ctx.lineWidth = 8 * fade1 + 1.5;
          ctx.beginPath();
          ctx.moveTo(80, 220);
          ctx.lineTo(80 + 560 * s1, 220 + 520 * s1);
          ctx.stroke();
        }
      }
      if (sf >= 260) {
        if (!st.fired[1]) {
          st.fired[1] = true;
          st.shake = Math.max(st.shake || 0, 16 + pwr * 8);
          if (h.audio && h.audio.playThunderStrike) h.audio.playThunderStrike(2);
        }
        const s2 = clamp01(h, (sf - 260) / 320);
        const fade2 = clamp01(h, 1 - (sf - 260) / 1400);
        if (fade2 > 0.01) {
          ctx.strokeStyle = theme.accent;
          ctx.globalAlpha = fade2;
          ctx.lineWidth = 8 * fade2 + 1.5;
          ctx.beginPath();
          ctx.moveTo(640, 220);
          ctx.lineTo(640 - 560 * s2, 220 + 520 * s2);
          ctx.stroke();
        }
      }
      ctx.restore();

      drawShockRings(ctx, theme, st.cx, st.cy, sf, 3, 310);
      drawBurst(ctx, st.burst, theme, st.cx, st.cy, sf, 90);

      const rad = (22 + pwr * 14) * (1 - 0.18 * preComp) * (sf >= 0 && sf < 220 ? 1.5 : 1);
      pushTrail(st.trail, st.cx, st.cy);
      drawCoreOrb(ctx, sp, theme, st.cx, st.cy, rad, 0.68, 0.78, false);
    }
  });
})();
