(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.WEATHER_ENGINE = exported;
    root.resolveChunkWeather = exported.resolveChunkWeather;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var EPOCH_WINDOW_MS = 20 * 60 * 1000; // ~20 phút thực tế

  var WEATHER_PRESETS = Object.freeze({
    overcast: Object.freeze({
      id: "overcast",
      label: "Quang U · Gió Tro",
      desc: "Trời đục không nắng, gió lạnh cuốn tro mảnh lướt qua mặt đất hoang.",
      windX: -22,
      windY: 8,
      intensity: 0.45,
      visMult: 1.0,
      stealthMod: 0,
      tintHex: "#1b2329",
      tintAlpha: 0.06,
      hasLightning: false,
      isTideBleed: false
    }),
    rain: Object.freeze({
      id: "rain",
      label: "Mưa Lạnh",
      desc: "Mưa lạnh quất xiên mặt đất, làm mờ dấu vết và át tiếng bước chân.",
      windX: -46,
      windY: 185,
      intensity: 0.85,
      visMult: 0.88,
      stealthMod: 0.15,
      tintHex: "#15222c",
      tintAlpha: 0.10,
      hasLightning: false,
      isTideBleed: false
    }),
    fog: Object.freeze({
      id: "fog",
      label: "Sương Đục",
      desc: "Sương tro dày đặc phủ thấp tầm nhìn, dễ ẩn mình nhưng khó dò lối.",
      windX: 14,
      windY: 2,
      intensity: 0.8,
      visMult: 0.74,
      stealthMod: 0.25,
      tintHex: "#5d6e75",
      tintAlpha: 0.14,
      hasLightning: false,
      isTideBleed: false
    }),
    squall: Object.freeze({
      id: "squall",
      label: "Gió Chớp",
      desc: "Gió giật mạnh kéo mưa xéo và chớp lạnh lóe ngang vòm trời u ám.",
      windX: -102,
      windY: 220,
      intensity: 1.0,
      visMult: 0.80,
      stealthMod: 0.20,
      tintHex: "#121d2a",
      tintAlpha: 0.12,
      hasLightning: true,
      isTideBleed: false
    }),
    tide_bleed: Object.freeze({
      id: "tide_bleed",
      label: "Hắc Triều Tràn",
      desc: "Suy tàn chạm đỉnh: tro đen và mưa huyết thấm rỉ xuống khắp Vòng Ngoài.",
      windX: -30,
      windY: 96,
      intensity: 1.0,
      visMult: 0.76,
      stealthMod: -0.10,
      tintHex: "#5c121b",
      tintAlpha: 0.15,
      hasLightning: true,
      isTideBleed: true
    })
  });

  // Trọng số [overcast, rain, fog, squall] theo địa mạo (fallback mặc định nếu biome lạ)
  var DEFAULT_WEIGHTS = [0.34, 0.26, 0.24, 0.16];
  var BIOME_WEIGHTS = {
    "hanh-tran-bien-gioi": [0.46, 0.22, 0.24, 0.08],
    "vong-the-bien-gioi": [0.36, 0.26, 0.24, 0.14],
    "hu-anh-tram-lam": [0.22, 0.28, 0.38, 0.12],
    "u-minh-co-trach": [0.18, 0.34, 0.36, 0.12],
    "quy-khoc-co-tran": [0.30, 0.24, 0.22, 0.24],
    "suong-xam-co-thanh": [0.24, 0.20, 0.44, 0.12],
    "co-thien-di-tich": [0.34, 0.22, 0.24, 0.20],
    "huyet-nguyet-te-dan": [0.28, 0.26, 0.20, 0.26],
    "hoang-tuyen-do-khau": [0.20, 0.30, 0.36, 0.14],
    "thi-son-huyet-hai": [0.26, 0.28, 0.22, 0.24],
    "phuc-to-than-mieu": [0.28, 0.24, 0.30, 0.18],
    "vo-gian-hu-hai": [0.18, 0.26, 0.24, 0.32],
    "vo-thuong-hu-dien": [0.24, 0.22, 0.24, 0.30],
    "hu-vong-hach-tam": [0.22, 0.22, 0.24, 0.32],
    "thien-ngoai-tang-vuc": [0.20, 0.22, 0.24, 0.34]
  };
  var BASE_IDS = ["overcast", "rain", "fog", "squall"];

  function hashString32(str) {
    var h = 2166136261 >>> 0;
    var s = String(str);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 13;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  function getEpochSlot(nowMs) {
    var ms = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    return Math.floor(ms / EPOCH_WINDOW_MS);
  }

  function cloneWeather(preset, overrides) {
    var out = {
      id: preset.id,
      label: preset.label,
      desc: preset.desc,
      windX: preset.windX,
      windY: preset.windY,
      intensity: preset.intensity,
      visMult: preset.visMult,
      stealthMod: preset.stealthMod,
      tintHex: preset.tintHex,
      tintAlpha: preset.tintAlpha,
      hasLightning: preset.hasLightning,
      isTideBleed: preset.isTideBleed
    };
    if (overrides && typeof overrides === "object") {
      for (var k in overrides) {
        if (Object.prototype.hasOwnProperty.call(overrides, k) && overrides[k] !== undefined) {
          out[k] = overrides[k];
        }
      }
    }
    return out;
  }

  function pickBaseWeatherId(seed, coordKey, biomeId, epochSlot) {
    var bKey = typeof biomeId === "string" && biomeId ? biomeId : "unknown";
    var weights = Object.prototype.hasOwnProperty.call(BIOME_WEIGHTS, bKey)
      ? BIOME_WEIGHTS[bKey]
      : DEFAULT_WEIGHTS;
    var h = hashString32(
      "hv-weather|" +
      (Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) : 1) + "|" +
      String(coordKey == null ? "0,0" : coordKey) + "|" +
      bKey + "|" +
      (Number.isFinite(Number(epochSlot)) ? Math.trunc(Number(epochSlot)) : 0)
    );
    var roll = (h % 10000) / 10000;
    var acc = 0;
    for (var i = 0; i < BASE_IDS.length; i++) {
      acc += weights[i];
      if (roll < acc) return BASE_IDS[i];
    }
    return BASE_IDS[0];
  }

  function resolveChunkWeather(worldSeed, coordKey, biomeId, epochSlot, worldDecay) {
    var decayNum = Number(worldDecay);
    var isTideBleed = Number.isFinite(decayNum) && decayNum >= 100;
    if (isTideBleed) {
      return cloneWeather(WEATHER_PRESETS.tide_bleed, { isTideBleed: true });
    }
    var slot = Number.isFinite(Number(epochSlot)) ? Math.trunc(Number(epochSlot)) : getEpochSlot();
    var baseId = pickBaseWeatherId(worldSeed, coordKey, biomeId, slot);
    var preset = WEATHER_PRESETS[baseId] || WEATHER_PRESETS.overcast;
    return cloneWeather(preset, { isTideBleed: false });
  }

  function readWorldDecaySafe() {
    try {
      if (typeof WORLD_DECAY !== "undefined" && WORLD_DECAY && typeof WORLD_DECAY.getDecay === "function") {
        var lv = Number(WORLD_DECAY.getDecay());
        return Number.isFinite(lv) ? lv : 0;
      }
      var g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : null);
      if (g && g.WORLD_DECAY && typeof g.WORLD_DECAY.getDecay === "function") {
        var v = Number(g.WORLD_DECAY.getDecay());
        return Number.isFinite(v) ? v : 0;
      }
    } catch (_) {}
    return 0;
  }

  function resolveFromState(state, coordKey, biomeId, nowMs) {
    var decay = readWorldDecaySafe();
    var override = state && typeof state.weatherOverride === "string" ? state.weatherOverride.trim() : "";
    if (override && Object.prototype.hasOwnProperty.call(WEATHER_PRESETS, override)) {
      var forced = WEATHER_PRESETS[override];
      return cloneWeather(forced, {
        isTideBleed: override === "tide_bleed" || decay >= 100
      });
    }
    var seed = state && Number.isFinite(Number(state.worldSeed)) ? Number(state.worldSeed) : 1;
    var epochSlot = getEpochSlot(nowMs);
    return resolveChunkWeather(seed, coordKey, biomeId, epochSlot, decay);
  }

  return Object.freeze({
    EPOCH_WINDOW_MS: EPOCH_WINDOW_MS,
    PRESETS: WEATHER_PRESETS,
    getEpochSlot: getEpochSlot,
    resolveChunkWeather: resolveChunkWeather,
    resolveFromState: resolveFromState
  });
});
