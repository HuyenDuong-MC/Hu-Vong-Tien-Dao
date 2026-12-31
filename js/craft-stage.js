/*
 * js/craft-stage.js — Bàn Thao Tác Thủ Công Pluggable (Gói 4.2b, ?v=9.15.0)
 * - Khung cắm adapter: registerCraftAdapter(id, adapter), openCraftStage(adapterId, ctx), closeCraftStage().
 * - Vòng lặp rAF theo deltaTime kẹp dt <= 0.05s, state tạm chỉ sống ở RAM (craftStageRuntime).
 * - Hiệu năng: 0 CSS blur, 0 canvas blur, pool hạt <= 40, offscreen radial gradient cache.
 * - Web Audio procedural micro-SFX (lazy AudioContext, tôn trọng #sound-toggle).
 * - Responsive 390x844 & 915x412, Pointer Events + Space/Enter, dọn sạch rAF & listener khi đóng/hủy.
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.CRAFT_STAGE = exported;
    root.registerCraftAdapter = exported.registerCraftAdapter;
    root.openCraftStage = exported.openCraftStage;
    root.closeCraftStage = exported.closeCraftStage;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (global) {
  "use strict";

  var adapters = Object.create(null);
  var assetCache = Object.create(null);
  var audioState = { ctx: null, lastAt: Object.create(null) };
  var lampCacheCanvas = null;

  var craftStageRuntime = null;

  function getCfg() {
    return (global && global.CRAFT_CONFIG) || {
      STAGE: { MAX_DT_SEC: 0.05, PARTICLE_POOL_SIZE: 40, HITSTOP_MS: 50, SHAKE_DECAY: 12, MIN_HITBOX_PX: 44, LAMP_FLICKER_SPEED: 3.1 },
      AUDIO: { masterGain: 0.22, cooldownMs: { stir: 70, green: 80, miss: 80, clay: 95, stamp: 140, perfect: 200 } }
    };
  }

  function escHtml(v) {
    if (global && global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // === LAZY ASSET LOADER ===
  function loadAsset(url) {
    if (!url || typeof Image === "undefined") return null;
    if (assetCache[url]) return assetCache[url];
    var rec = { img: new Image(), loaded: false, failed: false, url: url };
    rec.img.decoding = "async";
    rec.img.onload = function () { rec.loaded = true; };
    rec.img.onerror = function () { rec.failed = true; };
    rec.img.src = url;
    assetCache[url] = rec;
    return rec;
  }

  function getReadyImage(url) {
    if (!url) return null;
    var rec = assetCache[url] || loadAsset(url);
    if (rec && rec.loaded && !rec.failed && rec.img && rec.img.naturalWidth > 0) {
      return rec.img;
    }
    return null;
  }

  // === OFFSCREEN OIL-LAMP GLOW CACHE (0 shadowBlur) ===
  function getLampGlowCanvas() {
    if (lampCacheCanvas || typeof document === "undefined") return lampCacheCanvas;
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var g = c.getContext("2d");
    if (g) {
      var rg = g.createRadialGradient(128, 128, 8, 128, 128, 128);
      rg.addColorStop(0, "rgba(255, 204, 118, 0.34)");
      rg.addColorStop(0.45, "rgba(232, 152, 68, 0.14)");
      rg.addColorStop(1, "rgba(232, 152, 68, 0)");
      g.fillStyle = rg;
      g.fillRect(0, 0, 256, 256);
    }
    lampCacheCanvas = c;
    return lampCacheCanvas;
  }

  // === WEB AUDIO PROCEDURAL MICRO-SFX ===
  function isSoundEnabled() {
    if (typeof document === "undefined") return false;
    var t = document.getElementById("sound-toggle");
    if (t && typeof t.checked === "boolean") return t.checked;
    return true;
  }

  function ensureAudioCtx() {
    var Ctx = global && (global.AudioContext || global.webkitAudioContext);
    if (!Ctx) return null;
    if (!audioState.ctx) {
      try { audioState.ctx = new Ctx(); } catch (_) { return null; }
    }
    if (audioState.ctx && audioState.ctx.state === "suspended") {
      audioState.ctx.resume().catch(function () {});
    }
    return audioState.ctx;
  }

  function playOsc(ctx, opts) {
    var cfg = getCfg().AUDIO;
    var now = ctx.currentTime + (opts.delay || 0);
    var dur = Math.max(0.03, Number(opts.dur || 0.1));
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, opts.f0 || 240), now);
    if (opts.f1 && opts.f1 !== opts.f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.f1), now + dur);
    }
    var peak = Math.max(0.001, (opts.vol == null ? 0.45 : opts.vol) * Number(cfg.masterGain || 0.22));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = function () {
      try { osc.disconnect(); gain.disconnect(); } catch (_) {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  function playNoise(ctx, opts) {
    var cfg = getCfg().AUDIO;
    var dur = Math.max(0.04, Number(opts.dur || 0.12));
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || "bandpass";
    filter.frequency.value = opts.freq || 420;
    filter.Q.value = opts.q || 1.2;
    var gain = ctx.createGain();
    var now = ctx.currentTime + (opts.delay || 0);
    var peak = Math.max(0.001, (opts.vol == null ? 0.35 : opts.vol) * Number(cfg.masterGain || 0.22));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.onended = function () {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch (_) {}
    };
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playSfx(kind) {
    if (!kind || !isSoundEnabled()) return;
    var cfg = getCfg().AUDIO;
    var cd = (cfg.cooldownMs && cfg.cooldownMs[kind]) || 80;
    var now = Date.now();
    if (now - (audioState.lastAt[kind] || 0) < cd) return;
    audioState.lastAt[kind] = now;
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    if (kind === "stir") {
      playNoise(ctx, { dur: 0.14, freq: 520, q: 1.5, vol: 0.38 });
      playOsc(ctx, { type: "sine", f0: 210, f1: 145, dur: 0.12, vol: 0.32 });
    } else if (kind === "green") {
      playOsc(ctx, { type: "sine", f0: 440, f1: 440, dur: 0.24, vol: 0.48 });
      playOsc(ctx, { type: "triangle", f0: 660, f1: 655, dur: 0.18, delay: 0.02, vol: 0.28 });
    } else if (kind === "miss") {
      playOsc(ctx, { type: "triangle", f0: 155, f1: 82, dur: 0.13, vol: 0.42 });
    } else if (kind === "clay") {
      playNoise(ctx, { dur: 0.09, filterType: "lowpass", freq: 260, q: 0.9, vol: 0.30 });
      playOsc(ctx, { type: "sine", f0: 120, f1: 96, dur: 0.08, vol: 0.18 });
    } else if (kind === "stamp") {
      playOsc(ctx, { type: "triangle", f0: 140, f1: 54, dur: 0.18, vol: 0.62 });
      playNoise(ctx, { dur: 0.07, filterType: "lowpass", freq: 380, vol: 0.45 });
    } else if (kind === "perfect") {
      playOsc(ctx, { type: "sine", f0: 523, f1: 523, dur: 0.16, vol: 0.42 });
      playOsc(ctx, { type: "sine", f0: 659, f1: 659, dur: 0.18, delay: 0.08, vol: 0.42 });
      playOsc(ctx, { type: "sine", f0: 784, f1: 784, dur: 0.30, delay: 0.16, vol: 0.48 });
    }
  }

  // === PARTICLE POOL (<= 40) ===
  function createParticlePool(size) {
    var cap = Math.max(1, Math.min(40, Math.floor(Number(size || 40))));
    var arr = [];
    for (var i = 0; i < cap; i++) {
      arr.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, r: 3, life: 0, maxLife: 0.5, color: "#6ee7b7", alpha: 1 });
    }
    return arr;
  }

  function spawnParticles(rt, x, y, count, opts) {
    if (!rt || !rt.particles) return;
    opts = opts || {};
    var spawned = 0;
    var want = Math.min(count || 6, rt.particles.length);
    for (var i = 0; i < rt.particles.length && spawned < want; i++) {
      var p = rt.particles[i];
      if (p.active) continue;
      var ang = opts.angle != null ? (opts.angle + (Math.random() - 0.5) * (opts.spread || 1.2)) : (Math.random() * Math.PI * 2);
      var spd = (opts.speedMin || 28) + Math.random() * ((opts.speedMax || 95) - (opts.speedMin || 28));
      p.active = true;
      p.x = x + (Math.random() - 0.5) * (opts.jitter || 8);
      p.y = y + (Math.random() - 0.5) * (opts.jitter || 8);
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd + (opts.vyBias || 0);
      p.r = (opts.rMin || 2.2) + Math.random() * ((opts.rMax || 5.2) - (opts.rMin || 2.2));
      p.maxLife = (opts.lifeMin || 0.35) + Math.random() * ((opts.lifeMax || 0.75) - (opts.lifeMin || 0.35));
      p.life = p.maxLife;
      p.color = opts.color || "#6ee7b7";
      p.alpha = opts.alpha == null ? 0.9 : opts.alpha;
      spawned += 1;
    }
  }

  function addFloatingText(rt, text, x, y, color) {
    if (!rt) return;
    if (rt.floats.length >= 6) rt.floats.shift();
    rt.floats.push({ text: String(text || ""), x: x, y: y, vy: -38, life: 0.85, maxLife: 0.85, color: color || "#fbbf24" });
  }

  function triggerJuice(rt, opts) {
    if (!rt) return;
    opts = opts || {};
    var cfg = getCfg().STAGE;
    if (opts.hitstop) rt.hitstopRem = Math.max(rt.hitstopRem, (cfg.HITSTOP_MS || 50) / 1000);
    if (opts.shake) rt.shakeMag = Math.max(rt.shakeMag, Number(opts.shake));
  }

  // === STYLES (no CSS blur, 0 overflow-x) ===
  function injectStyles() {
    if (typeof document === "undefined" || document.getElementById("hv-craft-stage-style")) return;
    var st = document.createElement("style");
    st.id = "hv-craft-stage-style";
    st.textContent = [
      ".hv-craft-overlay{position:fixed;inset:0;z-index:9600;background:rgba(10,11,13,0.92);display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;overflow:hidden;color:#e6dec8;font-family:'Be Vietnam Pro',system-ui,sans-serif;}",
      ".hv-craft-shell{width:100%;max-width:520px;height:100%;max-height:820px;background:#141210;border:1px solid rgba(196,164,116,0.34);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;}",
      ".hv-craft-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#1c1814;border-bottom:1px solid rgba(196,164,116,0.22);flex-shrink:0;}",
      ".hv-craft-title-wrap{min-width:0;display:flex;flex-direction:column;gap:2px;}",
      ".hv-craft-title{font-family:'Noto Serif',Georgia,serif;font-size:15px;font-weight:700;color:#f3e5c3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".hv-craft-sub{font-size:11px;color:#b8aa8f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".hv-craft-close{min-width:44px;min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(214,174,118,0.36);background:#2a221b;color:#f3e5c3;font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0;}",
      ".hv-craft-close:active{background:#3a2e24;}",
      ".hv-craft-main{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;}",
      ".hv-craft-canvas-wrap{position:relative;flex:1;min-height:200px;background:#12100e;overflow:hidden;}",
      ".hv-craft-canvas{display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;}",
      ".hv-craft-dock{flex-shrink:0;background:#1a1612;border-top:1px solid rgba(196,164,116,0.22);padding:10px 12px;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;}",
      ".hv-craft-phases{display:flex;gap:6px;align-items:center;}",
      ".hv-craft-pill{flex:1;text-align:center;font-size:11px;font-weight:600;padding:4px 6px;border-radius:8px;background:#241f1a;color:#9b8e77;border:1px solid rgba(196,164,116,0.16);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".hv-craft-pill.is-active{background:#2d251b;color:#fbbf24;border-color:rgba(251,191,36,0.55);}",
      ".hv-craft-pill.is-done{background:#1b2822;color:#6ee7b7;border-color:rgba(110,231,183,0.45);}",
      ".hv-craft-ing-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#d6cbb2;}",
      ".hv-craft-ing-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:8px;background:#241f1a;border:1px solid rgba(196,164,116,0.2);font-size:11px;}",
      ".hv-craft-ing-chip img{width:20px;height:20px;object-fit:contain;border-radius:4px;}",
      ".hv-craft-prompt{font-size:12px;line-height:1.4;color:#e7ddc4;min-height:18px;}",
      ".hv-craft-result-card{background:#211c17;border:1px solid rgba(214,174,118,0.34);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:4px;font-size:12px;}",
      ".hv-craft-result-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}",
      ".hv-craft-score-badge{font-weight:800;font-size:15px;}",
      ".hv-craft-btn-row{display:flex;gap:8px;align-items:center;}",
      ".hv-craft-btn{flex:1;min-height:48px;padding:10px 14px;border-radius:10px;border:1px solid rgba(214,174,118,0.42);background:#2a231c;color:#f3e5c3;font-size:14px;font-weight:700;cursor:pointer;}",
      ".hv-craft-btn.is-primary{background:#7c2d12;border-color:#d97706;color:#fef3c7;}",
      ".hv-craft-btn.is-seal{background:#7f1d1d;border-color:#ef4444;color:#fee2e2;}",
      ".hv-craft-btn:disabled{opacity:0.45;cursor:not-allowed;}",
      "@media (orientation: landscape) and (max-height: 520px){",
      "  .hv-craft-overlay{padding:4px;}",
      "  .hv-craft-shell{max-width:960px;max-height:100%;}",
      "  .hv-craft-head{padding:5px 10px;}",
      "  .hv-craft-close{min-height:44px;}",
      "  .hv-craft-main{flex-direction:row;}",
      "  .hv-craft-canvas-wrap{flex:1.25;min-height:0;}",
      "  .hv-craft-dock{width:300px;max-width:40%;border-top:0;border-left:1px solid rgba(196,164,116,0.22);padding:8px 10px;justify-content:space-between;overflow-y:auto;}",
      "  .hv-craft-btn{min-height:46px;padding:8px 12px;font-size:13px;}",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  // === REGISTRY & LIFECYCLE ===
  function registerCraftAdapter(id, adapter) {
    var key = String(id || "").trim();
    if (!key || !adapter || typeof adapter !== "object") return false;
    adapters[key] = adapter;
    return true;
  }

  function getCraftAdapter(id) {
    return adapters[String(id || "").trim()] || null;
  }

  function isCraftStageOpen() {
    return Boolean(craftStageRuntime && craftStageRuntime.open);
  }

  function getCraftStageRuntime() {
    return craftStageRuntime;
  }

  function closeCraftStage(reason) {
    var rt = craftStageRuntime;
    if (!rt) return false;
    craftStageRuntime = null;
    rt.open = false;

    if (rt.rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rt.rafId);
    }
    rt.rafId = 0;

    if (Array.isArray(rt.cleanups)) {
      for (var i = 0; i < rt.cleanups.length; i++) {
        try { rt.cleanups[i](); } catch (_) {}
      }
      rt.cleanups.length = 0;
    }

    if (rt.adapter && typeof rt.adapter.onDestroy === "function") {
      try { rt.adapter.onDestroy(rt); } catch (_) {}
    }

    if (rt.overlay && rt.overlay.parentNode) {
      rt.overlay.parentNode.removeChild(rt.overlay);
    }
    rt.overlay = null;
    rt.canvas = null;
    rt.ctx2d = null;

    if (reason !== "confirmed" && rt.context && typeof rt.context.onCancel === "function") {
      try { rt.context.onCancel(reason || "closed"); } catch (_) {}
    }
    return true;
  }

  function resizeCanvas(rt) {
    if (!rt || !rt.canvas || !rt.canvasWrap) return;
    var rect = rt.canvasWrap.getBoundingClientRect();
    var w = Math.max(120, Math.floor(rect.width || 320));
    var h = Math.max(120, Math.floor(rect.height || 300));
    var dpr = Math.min(2, (global && global.devicePixelRatio) || 1);
    rt.viewW = w;
    rt.viewH = h;
    rt.dpr = dpr;
    if (rt.canvas.width !== Math.floor(w * dpr) || rt.canvas.height !== Math.floor(h * dpr)) {
      rt.canvas.width = Math.floor(w * dpr);
      rt.canvas.height = Math.floor(h * dpr);
    }
  }

  function getCanvasPoint(rt, ev) {
    var rect = rt.canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  function openCraftStage(adapterId, context) {
    var adapter = getCraftAdapter(adapterId);
    if (!adapter) return { ok: false, reason: "Không tìm thấy adapter chế tác: " + adapterId };
    if (typeof document === "undefined") return { ok: false, reason: "Không có DOM." };

    if (isCraftStageOpen()) closeCraftStage("replaced");
    if (global && global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") {
      global.PIXEL_MAP.clearKeys();
    }

    injectStyles();

    var cfg = getCfg();
    var overlay = document.createElement("div");
    overlay.id = "hv-craft-stage-overlay";
    overlay.className = "hv-craft-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("data-craft-adapter", String(adapterId));

    overlay.innerHTML =
      '<div class="hv-craft-shell">' +
        '<div class="hv-craft-head">' +
          '<div class="hv-craft-title-wrap">' +
            '<div class="hv-craft-title" data-craft-title>Bàn Thao Tác</div>' +
            '<div class="hv-craft-sub" data-craft-sub></div>' +
          '</div>' +
          '<button type="button" class="hv-craft-close" data-craft-cancel="1" aria-label="Đóng / Hủy">✕ Hủy</button>' +
        '</div>' +
        '<div class="hv-craft-main">' +
          '<div class="hv-craft-canvas-wrap">' +
            '<canvas class="hv-craft-canvas" data-craft-canvas="1"></canvas>' +
          '</div>' +
          '<div class="hv-craft-dock" data-craft-dock="1"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var canvasWrap = overlay.querySelector(".hv-craft-canvas-wrap");
    var canvas = overlay.querySelector("[data-craft-canvas]");
    var dockEl = overlay.querySelector("[data-craft-dock]");
    var titleEl = overlay.querySelector("[data-craft-title]");
    var subEl = overlay.querySelector("[data-craft-sub]");

    var rt = {
      open: true,
      adapterId: String(adapterId),
      adapter: adapter,
      context: context || {},
      overlay: overlay,
      canvasWrap: canvasWrap,
      canvas: canvas,
      ctx2d: canvas ? canvas.getContext("2d") : null,
      dockEl: dockEl,
      titleEl: titleEl,
      subEl: subEl,
      viewW: 320,
      viewH: 300,
      dpr: 1,
      time: 0,
      lastTs: 0,
      rafId: 0,
      hitstopRem: 0,
      shakeMag: 0,
      particles: createParticlePool(cfg.STAGE.PARTICLE_POOL_SIZE),
      floats: [],
      cleanups: [],
      state: {},
      pointerDown: false,
      activePointerId: null,
      helpers: {
        escHtml: escHtml,
        loadAsset: loadAsset,
        getReadyImage: getReadyImage,
        getLampGlowCanvas: getLampGlowCanvas,
        playSfx: playSfx,
        spawnParticles: function (x, y, count, opts) { spawnParticles(rt, x, y, count, opts); },
        addFloatingText: function (text, x, y, color) { addFloatingText(rt, text, x, y, color); },
        clearFloatingTexts: function () { rt.floats.length = 0; },
        triggerJuice: function (opts) { triggerJuice(rt, opts); },
        setHeader: function (title, sub) {
          if (rt.titleEl) rt.titleEl.textContent = String(title || "");
          if (rt.subEl) rt.subEl.textContent = String(sub || "");
        },
        setDockHtml: function (html) {
          if (rt.dockEl) rt.dockEl.innerHTML = html;
        },
        confirmResult: function (craftResult) {
          var cb = rt.context && rt.context.onConfirm;
          closeCraftStage("confirmed");
          if (typeof cb === "function") cb(craftResult);
        },
        cancel: function () {
          closeCraftStage("cancelled");
        }
      }
    };

    craftStageRuntime = rt;

    function addListener(target, type, fn, opts) {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(type, fn, opts);
      rt.cleanups.push(function () {
        try { target.removeEventListener(type, fn, opts); } catch (_) {}
      });
    }

    // Lazy load assets declared by adapter
    if (typeof adapter.getAssets === "function") {
      var map = adapter.getAssets(rt.context) || {};
      Object.keys(map).forEach(function (k) { loadAsset(map[k]); });
    }

    // Bind UI cancel & dock buttons
    addListener(overlay, "click", function (ev) {
      if (!rt.open) return;
      var cancelBtn = ev.target && ev.target.closest ? ev.target.closest("[data-craft-cancel]") : null;
      if (cancelBtn) {
        ev.preventDefault();
        closeCraftStage("cancelled");
        return;
      }
      var actBtn = ev.target && ev.target.closest ? ev.target.closest("[data-craft-action]") : null;
      if (actBtn && !actBtn.disabled && typeof adapter.onAction === "function") {
        ev.preventDefault();
        adapter.onAction(rt, actBtn.dataset.craftAction, actBtn);
      }
    });

    // Pointer Events on canvas (touch-action: none)
    addListener(canvas, "pointerdown", function (ev) {
      if (!rt.open) return;
      ev.preventDefault();
      rt.pointerDown = true;
      rt.activePointerId = ev.pointerId;
      if (typeof canvas.setPointerCapture === "function") {
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      }
      var pt = getCanvasPoint(rt, ev);
      if (typeof adapter.onPointerDown === "function") adapter.onPointerDown(rt, pt, ev);
    });

    addListener(canvas, "pointermove", function (ev) {
      if (!rt.open) return;
      if (!rt.pointerDown && ev.pointerType !== "mouse") return;
      var pt = getCanvasPoint(rt, ev);
      if (typeof adapter.onPointerMove === "function") adapter.onPointerMove(rt, pt, ev);
    });

    function onPointerEnd(ev) {
      if (!rt.open) return;
      if (rt.activePointerId != null && ev.pointerId !== rt.activePointerId) return;
      rt.pointerDown = false;
      rt.activePointerId = null;
      var pt = getCanvasPoint(rt, ev);
      if (typeof adapter.onPointerUp === "function") adapter.onPointerUp(rt, pt, ev);
    }
    addListener(canvas, "pointerup", onPointerEnd);
    addListener(canvas, "pointercancel", onPointerEnd);

    // Keyboard: Escape cancel, Space/Enter action
    addListener(document, "keydown", function (ev) {
      if (!rt.open) return;
      if (ev.code === "Escape") {
        ev.preventDefault();
        closeCraftStage("cancelled");
        return;
      }
      if (ev.code === "Space" || ev.code === "Enter") {
        if (typeof adapter.onKeyAction === "function") {
          ev.preventDefault();
          adapter.onKeyAction(rt, ev.code);
        }
      }
    });

    addListener(global, "resize", function () { resizeCanvas(rt); });

    resizeCanvas(rt);
    if (typeof adapter.onInit === "function") {
      adapter.onInit(rt, rt.context);
    }

    function frame(ts) {
      if (!rt.open || craftStageRuntime !== rt) return;
      if (!rt.lastTs) rt.lastTs = ts;
      var rawDt = (ts - rt.lastTs) / 1000;
      rt.lastTs = ts;
      var maxDt = Number(getCfg().STAGE.MAX_DT_SEC || 0.05);
      var dt = Math.max(0.001, Math.min(maxDt, Number.isFinite(rawDt) ? rawDt : 0.016));

      rt.time += dt;
      if (rt.shakeMag > 0.05) {
        rt.shakeMag = Math.max(0, rt.shakeMag - dt * Number(getCfg().STAGE.SHAKE_DECAY || 12));
      } else {
        rt.shakeMag = 0;
      }

      // Update particles & floating text even during hitstop for lively feedback
      for (var i = 0; i < rt.particles.length; i++) {
        var p = rt.particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
      for (var j = rt.floats.length - 1; j >= 0; j--) {
        var f = rt.floats[j];
        f.life -= dt;
        f.y += f.vy * dt;
        if (f.life <= 0) rt.floats.splice(j, 1);
      }

      if (rt.hitstopRem > 0) {
        rt.hitstopRem = Math.max(0, rt.hitstopRem - dt);
      } else if (typeof adapter.onUpdate === "function") {
        adapter.onUpdate(rt, dt);
      }

      resizeCanvas(rt);
      var g = rt.ctx2d;
      if (g) {
        g.save();
        g.setTransform(rt.dpr, 0, 0, rt.dpr, 0, 0);
        g.clearRect(0, 0, rt.viewW, rt.viewH);
        if (rt.shakeMag > 0) {
          var sx = (Math.random() - 0.5) * 2 * rt.shakeMag;
          var sy = (Math.random() - 0.5) * 2 * rt.shakeMag;
          g.translate(sx, sy);
        }
        if (typeof adapter.onRender === "function") {
          adapter.onRender(rt, g, rt.viewW, rt.viewH);
        }
        // Render particles (0 shadowBlur)
        for (var k = 0; k < rt.particles.length; k++) {
          var pt = rt.particles[k];
          if (!pt.active) continue;
          var ratio = Math.max(0, pt.life / pt.maxLife);
          g.globalAlpha = pt.alpha * ratio;
          g.fillStyle = pt.color;
          g.beginPath();
          g.arc(pt.x, pt.y, Math.max(1, pt.r * (0.45 + 0.55 * ratio)), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        // Render floating ink evaluation texts
        if (rt.floats.length) {
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = "800 17px 'Noto Serif', Georgia, serif";
          for (var m = 0; m < rt.floats.length; m++) {
            var fl = rt.floats[m];
            var a = Math.max(0, Math.min(1, fl.life / fl.maxLife));
            g.globalAlpha = a;
            g.lineWidth = 5;
            g.lineJoin = "round";
            g.strokeStyle = "rgba(8,6,5,0.96)";
            g.strokeText(fl.text, fl.x, fl.y);
            g.fillStyle = fl.color;
            g.fillText(fl.text, fl.x, fl.y);
          }
          g.globalAlpha = 1;
        }
        g.restore();
      }

      if (typeof requestAnimationFrame === "function") {
        rt.rafId = requestAnimationFrame(frame);
      }
    }

    if (typeof requestAnimationFrame === "function") {
      rt.rafId = requestAnimationFrame(frame);
    }

    return { ok: true, runtime: rt };
  }

  return Object.freeze({
    version: "9.15.0",
    registerCraftAdapter: registerCraftAdapter,
    getCraftAdapter: getCraftAdapter,
    openCraftStage: openCraftStage,
    closeCraftStage: closeCraftStage,
    isCraftStageOpen: isCraftStageOpen,
    getCraftStageRuntime: getCraftStageRuntime,
    playSfx: playSfx
  });
});
