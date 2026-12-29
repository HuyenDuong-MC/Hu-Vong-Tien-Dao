/*
 * Hệ thống Thời Tiết (v1.8.21) — Hư Võng Tiên Đạo.
 * - 5 loại thời tiết theo trọng số từng vùng bản đồ (14 vùng), tự xoay sau 6..10 lượt hành động hoặc khi đổi khu.
 * - Hợp lý hóa nguồn rơi Thiên Lôi Dịch (chỉ ngưng tụ/rơi trong Lôi Vũ) và cộng hưởng nhẹ với các vật phẩm Kim Đan khác.
 * - Hiệu ứng nền Canvas 2D siêu nhẹ (< 36 vệt, tự dừng khi ẩn tab hoặc đang chiếu cảnh thăng cấp / Quỷ Nhãn).
 */
const WEATHER_DATA = {
  "am-tram": {
    id: "am-tram",
    name: "Âm Trầm",
    icon: "☁️",
    minTurns: 6,
    maxTurns: 9,
    summary: "Trời xám tĩnh lặng, linh khí bình ổn.",
    dropHint: "Không có cộng hưởng vật phẩm Kim Đan.",
    effects: { dmgMult: 1, xpMult: 1, cultivateMult: 1, lootMult: 1, fleeMod: 0, sanityOnWin: 0, ghostOnWin: 0 }
  },
  "loi-vu": {
    id: "loi-vu",
    name: "Lôi Vũ",
    icon: "⛈️",
    minTurns: 6,
    maxTurns: 9,
    summary: "+12% sát thương, +10% Tu Vi tu luyện • Thắng trận -1 Minh Tâm.",
    dropHint: "Điều kiện ngưng tụ [Thiên Lôi Dịch] (22% Hạch Tâm Hư Vệ, 6% quái tầng 2–3).",
    effects: { dmgMult: 1.12, xpMult: 1, cultivateMult: 1.10, lootMult: 1, fleeMod: 0, sanityOnWin: -1, ghostOnWin: 0 }
  },
  "huyet-vu": {
    id: "huyet-vu",
    name: "Huyết Vụ",
    icon: "◆",
    minTurns: 6,
    maxTurns: 8,
    summary: "+15% tỉ lệ rơi đồ • Thắng trận +2 Quỷ Hóa.",
    dropHint: "Tăng ×2 tỉ lệ rơi [Cực Âm Hồn].",
    effects: { dmgMult: 1, xpMult: 1, cultivateMult: 1, lootMult: 1.15, fleeMod: 0, sanityOnWin: 0, ghostOnWin: 2 }
  },
  "suong-xam": {
    id: "suong-xam",
    name: "Sương Xám",
    icon: "🌫️",
    minTurns: 6,
    maxTurns: 10,
    summary: "+15% Tu Vi khi thắng • -8% tỉ lệ rút lui.",
    dropHint: "Tăng ×1.5 tỉ lệ rơi [Nhân Căn Thảo].",
    effects: { dmgMult: 1, xpMult: 1.15, cultivateMult: 1, lootMult: 1, fleeMod: -0.08, sanityOnWin: 0, ghostOnWin: 0 }
  },
  "hu-khong": {
    id: "hu-khong",
    name: "Hư Không Tĩnh Mịch",
    icon: "✦",
    minTurns: 5,
    maxTurns: 8,
    summary: "+10% tỉ lệ rơi đồ • Dị tượng hiếm dễ hiện.",
    dropHint: "Tăng ×1.5 tỉ lệ rơi [Thiên Chi Tinh] & [Địa Long Lệ].",
    effects: { dmgMult: 1, xpMult: 1, cultivateMult: 1, lootMult: 1.10, fleeMod: 0, sanityOnWin: 0, ghostOnWin: 0 }
  }
};

// Trọng số thời tiết theo từng vùng bản đồ
const ZONE_WEATHER_WEIGHTS = {
  "vong-the-bien-gioi":  { "am-tram": 36, "suong-xam": 34, "loi-vu": 16, "huyet-vu": 10, "hu-khong": 4 },
  "hu-anh-tram-lam":     { "am-tram": 28, "suong-xam": 38, "loi-vu": 18, "huyet-vu": 12, "hu-khong": 4 },
  "u-minh-co-trach":     { "am-tram": 22, "suong-xam": 24, "loi-vu": 18, "huyet-vu": 32, "hu-khong": 4 },
  "quy-khoc-co-tran":    { "am-tram": 18, "suong-xam": 20, "loi-vu": 22, "huyet-vu": 34, "hu-khong": 6 },
  "hu-vong-hach-tam":    { "am-tram": 14, "suong-xam": 12, "loi-vu": 38, "huyet-vu": 10, "hu-khong": 26 },
  "huyet-nguyet-te-dan": { "am-tram": 14, "suong-xam": 14, "loi-vu": 24, "huyet-vu": 38, "hu-khong": 10 },
  "co-thien-di-tich":    { "am-tram": 16, "suong-xam": 16, "loi-vu": 36, "huyet-vu": 10, "hu-khong": 22 },
  "suong-xam-co-thanh":  { "am-tram": 20, "suong-xam": 42, "loi-vu": 16, "huyet-vu": 14, "hu-khong": 8 },
  "vo-gian-hu-hai":      { "am-tram": 14, "suong-xam": 14, "loi-vu": 26, "huyet-vu": 14, "hu-khong": 32 },
  "hoang-tuyen-do-khau": { "am-tram": 16, "suong-xam": 24, "loi-vu": 18, "huyet-vu": 32, "hu-khong": 10 },
  "thi-son-huyet-hai":   { "am-tram": 12, "suong-xam": 14, "loi-vu": 18, "huyet-vu": 48, "hu-khong": 8 },
  "phuc-to-than-mieu":   { "am-tram": 14, "suong-xam": 14, "loi-vu": 22, "huyet-vu": 28, "hu-khong": 22 },
  "vo-thuong-hu-dien":   { "am-tram": 12, "suong-xam": 10, "loi-vu": 26, "huyet-vu": 14, "hu-khong": 38 },
  "thien-ngoai-tang-vuc":{ "am-tram": 12, "suong-xam": 14, "loi-vu": 28, "huyet-vu": 18, "hu-khong": 28 }
};

const WEATHER_SYSTEM = (() => {
  const FX_PREF_KEY = "hvtd_weather_fx_enabled_v1";
  let rafId = 0;
  let activeWeatherId = "am-tram";
  let fxEnabled = true;
  try {
    const saved = localStorage.getItem(FX_PREF_KEY);
    if (saved === "0") fxEnabled = false;
  } catch (_) {}

  let canvas = null;
  let ctx = null;
  let particles = [];
  let flashAlpha = 0;
  let nextFlashAt = 0;
  let lastFrameAt = 0;
  let resizeBound = false;
  let visibilityBound = false;

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function getZoneId(state, zoneObj) {
    if (zoneObj && zoneObj.id) return zoneObj.id;
    if (typeof getCurrentMapZone === "function") {
      const z = getCurrentMapZone(state);
      if (z && z.id) return z.id;
    }
    return "vong-the-bien-gioi";
  }

  function pickWeatherIdForZone(zoneId, prevId) {
    const weights = ZONE_WEATHER_WEIGHTS[zoneId] || ZONE_WEATHER_WEIGHTS["vong-the-bien-gioi"];
    const entries = Object.entries(weights);
    let total = 0;
    const adjusted = entries.map(([id, w]) => {
      const val = id === prevId ? Math.max(4, Math.round(w * 0.55)) : w;
      total += val;
      return [id, val];
    });
    let roll = Math.random() * total;
    for (let i = 0; i < adjusted.length; i++) {
      roll -= adjusted[i][1];
      if (roll <= 0) return adjusted[i][0];
    }
    return "am-tram";
  }

  function normalize(state) {
    if (!state || typeof state !== "object") return { id: "am-tram", turnsLeft: 7, changedAt: Date.now(), forcedByItem: false };
    const w = state.weather;
    if (!w || typeof w !== "object" || !WEATHER_DATA[w.id]) {
      const zoneId = getZoneId(state);
      const id = pickWeatherIdForZone(zoneId, null);
      const spec = WEATHER_DATA[id];
      state.weather = {
        id,
        turnsLeft: randInt(spec.minTurns, spec.maxTurns),
        changedAt: Date.now(),
        forcedByItem: false
      };
    } else {
      const turns = Number(w.turnsLeft);
      if (!Number.isFinite(turns) || turns < 1) {
        const spec = WEATHER_DATA[w.id];
        w.turnsLeft = randInt(spec.minTurns, spec.maxTurns);
      }
    }
    return state.weather;
  }

  function getCurrent(state) {
    const w = normalize(state);
    const spec = WEATHER_DATA[w.id] || WEATHER_DATA["am-tram"];
    return {
      ...spec,
      turnsLeft: w.turnsLeft,
      forcedByItem: Boolean(w.forcedByItem)
    };
  }

  function getEffects(state) {
    const cur = getCurrent(state);
    return cur.effects || WEATHER_DATA["am-tram"].effects;
  }

  function setWeather(state, weatherId, turns, logFn, sourceLabel) {
    if (!state || !WEATHER_DATA[weatherId]) return null;
    const spec = WEATHER_DATA[weatherId];
    const dur = Math.max(1, Number(turns) || randInt(spec.minTurns, spec.maxTurns));
    state.weather = {
      id: weatherId,
      turnsLeft: dur,
      changedAt: Date.now(),
      forcedByItem: Boolean(sourceLabel)
    };
    if (typeof logFn === "function") {
      const prefix = sourceLabel ? `[${sourceLabel}] ` : "[Thiên Tượng] ";
      logFn(`${prefix}Thời tiết chuyển sang ${spec.icon} ${spec.name} (${dur} lượt) — ${spec.summary}`);
    }
    syncAmbient(state);
    if (typeof saveGameState === "function") saveGameState(state);
    return getCurrent(state);
  }

  function rollNextWeather(state, zoneObj, logFn, reasonLabel) {
    if (!state) return null;
    const prev = state.weather && state.weather.id ? state.weather.id : null;
    const zoneId = getZoneId(state, zoneObj);
    const nextId = pickWeatherIdForZone(zoneId, prev);
    const spec = WEATHER_DATA[nextId];
    const dur = randInt(spec.minTurns, spec.maxTurns);
    state.weather = {
      id: nextId,
      turnsLeft: dur,
      changedAt: Date.now(),
      forcedByItem: false
    };
    if (typeof logFn === "function" && nextId !== prev) {
      const tag = reasonLabel ? `[Thiên Tượng • ${reasonLabel}]` : "[Thiên Tượng]";
      logFn(`${tag} Trời đất biến đổi: ${spec.icon} ${spec.name} (${dur} lượt) — ${spec.summary}`);
    }
    syncAmbient(state);
    return getCurrent(state);
  }

  function tickTurn(state, logFn) {
    if (!state || state.isDead) return null;
    if (Number(state.loiMinigameCooldown || 0) > 0) {
      state.loiMinigameCooldown = Math.max(0, Math.floor(Number(state.loiMinigameCooldown)) - 1);
    }
    const w = normalize(state);
    w.turnsLeft = Math.max(0, Number(w.turnsLeft || 1) - 1);
    if (w.turnsLeft <= 0) {
      return rollNextWeather(state, null, logFn, "Chuyển Thời");
    }
    return getCurrent(state);
  }

  function onZoneChange(state, zoneObj, logFn) {
    if (!state) return null;
    // Giữ lại cơn Lôi Vũ do Cầu Lôi Phù gọi khi người chơi đổi khu đi săn
    if (state.weather && state.weather.forcedByItem && state.weather.turnsLeft > 0) {
      syncAmbient(state);
      return getCurrent(state);
    }
    return rollNextWeather(state, zoneObj, logFn, zoneObj ? zoneObj.name : "Đổi Khu");
  }

  // --- Hiệu ứng nền Canvas 2D siêu nhẹ (< 36 vệt, tự nghỉ khi không cần) ---
  function bindVisibility() {
    if (visibilityBound || typeof document === "undefined") return;
    document.addEventListener("visibilitychange", onVisibilityChange);
    visibilityBound = true;
  }

  function ensureCanvas() {
    bindVisibility();
    if (canvas && ctx) return true;
    canvas = document.getElementById("weather-ambient-canvas");
    if (!canvas) return false;
    ctx = canvas.getContext("2d");
    resizeCanvas();
    if (!resizeBound && typeof window !== "undefined") {
      window.addEventListener("resize", resizeCanvas);
      resizeBound = true;
    }
    return Boolean(ctx);
  }

  function onVisibilityChange() {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      stopAmbient();
      return;
    }
    if (!fxEnabled || activeWeatherId === "am-tram" || isFullscreenMapActive()) return;
    if (!ensureCanvas()) return;
    canvas.style.display = "";
    if (!particles.length) seedParticles(activeWeatherId);
    if (!rafId) {
      lastFrameAt = performance.now();
      nextFlashAt = lastFrameAt + 2500;
      rafId = requestAnimationFrame(stepAmbient);
    }
  }

  function destroy() {
    stopAmbient();
    if (resizeBound && typeof window !== "undefined") {
      window.removeEventListener("resize", resizeCanvas);
      resizeBound = false;
    }
    if (visibilityBound && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      visibilityBound = false;
    }
    particles = [];
    ctx = null;
    canvas = null;
  }

  function resizeCanvas() {
    if (!canvas) return;
    const w = Math.min(window.innerWidth || 720, 1280);
    const h = Math.min(window.innerHeight || 640, 1280);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function seedParticles(weatherId) {
    const w = canvas ? canvas.width : 360;
    const h = canvas ? canvas.height : 640;
    const count = weatherId === "loi-vu" ? 34 : weatherId === "hu-khong" ? 20 : 16;
    particles = new Array(count);
    for (let i = 0; i < count; i++) {
      particles[i] = {
        x: Math.random() * w,
        y: Math.random() * h,
        len: weatherId === "loi-vu" ? 16 + Math.random() * 20 : 40 + Math.random() * 70,
        spd: weatherId === "loi-vu" ? 420 + Math.random() * 240 : 14 + Math.random() * 22,
        sz: weatherId === "hu-khong" ? 1.5 + Math.random() * 2.2 : 1.2 + Math.random() * 1.4,
        alpha: 0.14 + Math.random() * 0.28,
        ph: Math.random() * 6.28
      };
    }
  }

  function isFullscreenMapActive() {
    return Boolean(typeof document !== "undefined" && document.body && document.body.classList.contains("hv-fullscreen-map"));
  }

  function isOverlayBlocking() {
    if ((typeof document !== "undefined" && document.hidden) || isFullscreenMapActive()) return true;
    const tc = document.getElementById("tcfx-stage");
    if (tc && tc.classList.contains("show")) return true;
    const qn = document.getElementById("quy-nhan-overlay");
    if (qn && qn.style.display !== "none") return true;
    return false;
  }

  function stopAmbient() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (canvas && isFullscreenMapActive()) canvas.style.display = "none";
  }

  function stepAmbient(now) {
    if (isFullscreenMapActive() || (typeof document !== "undefined" && document.hidden)) {
      stopAmbient();
      return;
    }
    rafId = requestAnimationFrame(stepAmbient);
    if (!fxEnabled || activeWeatherId === "am-tram" || isOverlayBlocking()) {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      lastFrameAt = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.008, (now - (lastFrameAt || now)) / 1000));
    lastFrameAt = now;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (activeWeatherId === "loi-vu") {
      ctx.strokeStyle = "rgba(147, 197, 253, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x -= p.spd * 0.22 * dt;
        p.y += p.spd * dt;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * (w + 80); }
        if (p.x < -20) p.x = w + 20;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.len * 0.22, p.y + p.len);
      }
      ctx.stroke();

      if (now >= nextFlashAt) {
        flashAlpha = 0.16;
        nextFlashAt = now + 4200 + Math.random() * 5200;
      }
      if (flashAlpha > 0.005) {
        ctx.fillStyle = `rgba(186, 230, 253, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        flashAlpha *= 0.86;
      }
    } else if (activeWeatherId === "huyet-vu" || activeWeatherId === "suong-xam") {
      const col = activeWeatherId === "huyet-vu" ? "rgba(185, 28, 28, 0.09)" : "rgba(148, 163, 184, 0.09)";
      ctx.fillStyle = col;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.spd * dt;
        if (p.x > w + p.len) { p.x = -p.len; p.y = Math.random() * h; }
        ctx.fillRect(p.x, p.y, p.len * 1.4, 22);
      }
    } else if (activeWeatherId === "hu-khong") {
      ctx.fillStyle = "rgba(196, 181, 253, 0.35)";
      ctx.beginPath();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y -= p.spd * dt;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const ox = Math.sin(now * 0.001 + p.ph) * 8;
        ctx.rect(p.x + ox, p.y, p.sz, p.sz);
      }
      ctx.fill();
    }
  }

  function syncAmbient(state) {
    const cur = getCurrent(state);
    const changed = cur.id !== activeWeatherId;
    activeWeatherId = cur.id;
    bindVisibility();
    if (!fxEnabled || activeWeatherId === "am-tram" || isFullscreenMapActive() || (typeof document !== "undefined" && document.hidden)) {
      stopAmbient();
      if (isFullscreenMapActive()) {
        const c = canvas || document.getElementById("weather-ambient-canvas");
        if (c) c.style.display = "none";
      }
      return;
    }
    if (!ensureCanvas()) return;
    canvas.style.display = "";
    if (changed || !particles.length) seedParticles(activeWeatherId);
    if (!rafId) {
      lastFrameAt = performance.now();
      nextFlashAt = lastFrameAt + 2500;
      rafId = requestAnimationFrame(stepAmbient);
    }
  }

  function isFxEnabled() {
    return fxEnabled;
  }

  function toggleFx(state) {
    fxEnabled = !fxEnabled;
    try { localStorage.setItem(FX_PREF_KEY, fxEnabled ? "1" : "0"); } catch (_) {}
    syncAmbient(state);
    return fxEnabled;
  }

  return {
    DATA: WEATHER_DATA,
    ZONE_WEIGHTS: ZONE_WEATHER_WEIGHTS,
    normalize,
    getCurrent,
    getEffects,
    setWeather,
    tickTurn,
    onZoneChange,
    syncAmbient,
    stopAmbient,
    destroy,
    isAmbientRunning: () => Boolean(rafId),
    isFxEnabled,
    toggleFx
  };
})();
