/*
 * js/craft-config.js — Cấu hình Data-Driven cho Bàn Thao Tác Thủ Công (Gói 4.2b, ?v=9.15.0)
 * - Tập trung toàn bộ thông số nhịp khuấy, hành lang trám bùn, thang điểm, phần thưởng Trường Niên,
 *   ngưỡng Quen Tay, đường dẫn art lazy & thông số SFX Web Audio.
 * - Mở rộng được cho Luyện Đan / Khí Đạo / Phù Đạo về sau.
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.CRAFT_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var ASSET_VERSION = "9.15.0";

  var QUALITY_TIERS = Object.freeze([
    Object.freeze({
      id: "normal",
      label: "Bình Thường",
      minScore: 0,
      maxScore: 54,
      bonusAgeMs: 0,
      diBienResist: 0,
      color: "#cbd5e1",
      stampColor: "#8b5a2b",
      stampMark: "Thường"
    }),
    Object.freeze({
      id: "good",
      label: "Thuận Tay",
      minScore: 55,
      maxScore: 84,
      bonusAgeMs: 15 * 60 * 1000,
      diBienResist: 0.15,
      color: "#6ee7b7",
      stampColor: "#2e7d5b",
      stampMark: "Thuận"
    }),
    Object.freeze({
      id: "perfect",
      label: "Hoàn Hảo",
      minScore: 85,
      maxScore: 100,
      bonusAgeMs: 30 * 60 * 1000,
      diBienResist: 0.30,
      color: "#fbbf24",
      stampColor: "#9e1c1c",
      stampMark: "Tuyệt"
    })
  ]);

  var TIER_BY_ID = Object.create(null);
  QUALITY_TIERS.forEach(function (t) { TIER_BY_ID[t.id] = t; });

  // Độ khó pha Khuấy theo bậc công thức (tốc độ kim rad/s & độ rộng vùng xanh tính theo radian)
  var BREW_RECIPE_DIFFICULTY = Object.freeze({
    "brew-thanh-phong": Object.freeze({
      tierOrder: 1,
      needleSpeedRad: 2.15,
      greenArcRad: 0.92,
      perfectCenterRad: 0.34,
      liquidColorA: "#8ec5b5",
      liquidColorB: "#3e6f63"
    }),
    "brew-xich-hoa": Object.freeze({
      tierOrder: 2,
      needleSpeedRad: 2.45,
      greenArcRad: 0.80,
      perfectCenterRad: 0.30,
      liquidColorA: "#d97757",
      liquidColorB: "#7a2e22"
    }),
    "brew-vong-uu": Object.freeze({
      tierOrder: 3,
      needleSpeedRad: 2.75,
      greenArcRad: 0.72,
      perfectCenterRad: 0.27,
      liquidColorA: "#7ec8e3",
      liquidColorB: "#2b5b72"
    }),
    "brew-quy-dien": Object.freeze({
      tierOrder: 4,
      needleSpeedRad: 3.05,
      greenArcRad: 0.64,
      perfectCenterRad: 0.24,
      liquidColorA: "#84cc7a",
      liquidColorB: "#2d4f32"
    })
  });

  var DEFAULT_RECIPE_DIFFICULTY = Object.freeze({
    tierOrder: 1,
    needleSpeedRad: 2.25,
    greenArcRad: 0.86,
    perfectCenterRad: 0.32,
    liquidColorA: "#b89f72",
    liquidColorB: "#5a462c"
  });

  var BREW = Object.freeze({
    STIR_BEATS: 3,
    STIR_MAX_POINTS: 60,
    STIR_PERFECT_PTS: 20,
    STIR_GOOD_PTS: 14,
    STIR_MISS_PTS: 5,
    SEAL_MAX_POINTS: 40,
    SEAL_SEGMENTS: 36,
    SEAL_MIN_COVERAGE: 0.75, // ~270 deg
    SEAL_FULL_COVERAGE: 0.96, // ~345 deg+
    SEAL_CORRIDOR_MIN_PX: 42, // >= 36px rộng cho ngón cái mobile
    SEAL_CORRIDOR_RATIO: 0.30, // tỉ lệ so với bán kính miệng vò
    SEAL_STAMP_HIT_RADIUS_MIN_PX: 56,
    MASTERY_PERFECT_THRESHOLD: 3,
    EXEMPT_TRUONG_NIEN_IDS: Object.freeze(["hu-tuu-chua"]),
    MAX_BONUS_AGE_MS: 30 * 60 * 1000,
    MAX_DIBIEN_RESIST: 0.30,
    RECIPE_DIFFICULTY: BREW_RECIPE_DIFFICULTY,
    DEFAULT_DIFFICULTY: DEFAULT_RECIPE_DIFFICULTY,
    ASSETS: Object.freeze({
      benchBg: "assets/craft/brew/bench-bg.webp?v=" + ASSET_VERSION,
      vatMouth: "assets/craft/brew/vat-mouth.webp?v=" + ASSET_VERSION,
      yeastSpoon: "assets/craft/brew/prop-yeast-spoon.webp?v=" + ASSET_VERSION,
      claySeal: "assets/craft/brew/prop-clay-seal.webp?v=" + ASSET_VERSION
    })
  });

  var STAGE = Object.freeze({
    MAX_DT_SEC: 0.05,
    PARTICLE_POOL_SIZE: 40,
    HITSTOP_MS: 50,
    SHAKE_DECAY: 12,
    MIN_HITBOX_PX: 44,
    LAMP_FLICKER_SPEED: 3.1
  });

  var AUDIO = Object.freeze({
    masterGain: 0.22,
    cooldownMs: Object.freeze({
      stir: 70,
      green: 80,
      miss: 80,
      clay: 95,
      stamp: 140,
      perfect: 200
    })
  });

  function resolveQualityTier(score) {
    var s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    for (var i = QUALITY_TIERS.length - 1; i >= 0; i--) {
      if (s >= QUALITY_TIERS[i].minScore) return QUALITY_TIERS[i];
    }
    return QUALITY_TIERS[0];
  }

  function getQualityTierById(id) {
    return TIER_BY_ID[String(id || "normal")] || QUALITY_TIERS[0];
  }

  function getBrewDifficulty(recipeId) {
    return BREW_RECIPE_DIFFICULTY[String(recipeId || "")] || DEFAULT_RECIPE_DIFFICULTY;
  }

  function buildQuickMasteryResult() {
    var t = getQualityTierById("good");
    return {
      tier: t.id,
      label: t.label,
      score: 75,
      bonusAgeMs: t.bonusAgeMs,
      diBienResist: t.diBienResist,
      mode: "quick_mastery"
    };
  }

  return Object.freeze({
    version: ASSET_VERSION,
    QUALITY_TIERS: QUALITY_TIERS,
    BREW: BREW,
    STAGE: STAGE,
    AUDIO: AUDIO,
    resolveQualityTier: resolveQualityTier,
    getQualityTierById: getQualityTierById,
    getBrewDifficulty: getBrewDifficulty,
    buildQuickMasteryResult: buildQuickMasteryResult
  });
});
