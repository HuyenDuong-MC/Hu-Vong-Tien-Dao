/*
 * thang-cap-luyen-khi-v7.js — Cấu hình Data-Driven cho các cảnh Hybrid nhánh Luyện Khí (v1.9.6)
 * Khai báo:
 * - Luyện Khí (Tầng 2 — Thông Huyệt Nhập Đạo)
 * - Trúc Cơ (Tầng 3 — Ngưng Dịch Đúc Đài)
 * - Kim Đan (Tầng 4 — Hộ Đan Độ Kiếp • 6 Phẩm gồm Chuẩn, Nhân Đạo, Địa Đạo, Thiên Đạo, Quỷ Dị & Mê Võng)
 */
(function (global) {
  "use strict";
  const CORE = global.THANG_CAP_HYBRID;
  if (!CORE) return;

  // -------------------------------------------------------------------------
  // CẢNH 1: LUYỆN KHÍ (Tầng 2 — Nhánh Luyện Khí)
  // -------------------------------------------------------------------------
  CORE.registerScene("luyen-khi", {
    videoUrl: "assets/cutscenes/luyen-khi-v7.mp4",
    fallbackArtUrl: "assets/cutscenes/luyen-khi-fallback-art.webp",
    fallbackTitleUrl: "assets/cutscenes/luyen-khi-fallback-title.webp",
    videoDur: 10.0,
    climaxT: 6.65,
    skipAllowT: 8.20,
    videoTimeoutMs: 1500,
    bellBaseHz: 110.0,
    artBottomFallback: 0.264,
    titleBounds: [0.058, 0.262],
    camPullStart: 6.35,
    camPullEnd: 7.05,
    camPullDy: 0.020,
    baguaPullDy: 0.098,
    dantianVid: { x: 0.502, y: 0.550 },
    dantianArt: { x: 0.502, y: 0.5707 },
    baguaVid:   { x: 0.500, y: 0.265 },
    baguaArt:   { x: 0.500, y: 0.415 },
    pillar: false,
    particleScale: 1.0,
    taintVariant: false,
    defaultRewardMaxBonus: 5,
    defaultRewardCoreBonus: 0,
    minigame: {
      type: "tap-timing",
      start: 2.15,
      end: 5.10,
      sweetMin: 3.70,
      sweetMax: 4.65,
      hintText: "✦ Chạm đúng nhịp vòng thu vào Đan Điền ✦"
    },
    acupoints: [
      [0.500, 0.188, 0], [0.500, 0.225, 0], [0.261, 0.468, 0], [0.743, 0.468, 0], [0.258, 0.508, 0], [0.742, 0.508, 0],
      [0.500, 0.298, 1], [0.374, 0.327, 1], [0.625, 0.326, 1], [0.336, 0.528, 1], [0.664, 0.528, 1],
      [0.500, 0.355, 2], [0.346, 0.378, 2], [0.654, 0.379, 2], [0.500, 0.510, 2],
      [0.322, 0.423, 3], [0.678, 0.423, 3]
    ]
  });

  // -------------------------------------------------------------------------
  // CẢNH 2: TRÚC CƠ (Tầng 3 — Nhánh Luyện Khí • Ngưng Dịch Đúc Đài)
  // -------------------------------------------------------------------------
  CORE.registerScene("truc-co", {
    videoUrl: "assets/cutscenes/truc-co-v7.mp4",
    fallbackArtUrl: "assets/cutscenes/truc-co-fallback-art.webp",
    fallbackTitleUrl: "assets/cutscenes/truc-co-fallback-title.webp",
    videoDur: 9.6,
    climaxT: 6.20,
    skipAllowT: 7.80,
    videoTimeoutMs: 1500,
    bellBaseHz: 82.41,
    artBottomFallback: 0.252,
    titleBounds: [0.054, 0.248],
    camPullStart: 5.90,
    camPullEnd: 6.75,
    camPullDy: 0.018,
    baguaPullDy: 0.075,
    dantianVid: { x: 0.500, y: 0.585 },
    dantianArt: { x: 0.500, y: 0.602 },
    baguaVid:   { x: 0.500, y: 0.315 },
    baguaArt:   { x: 0.500, y: 0.386 },
    pillar: true,
    particleScale: 1.18,
    taintVariant: true,
    taintThreshold: 30,
    defaultRewardMaxBonus: 5,
    defaultRewardCoreBonus: 5,
    minigame: {
      type: "hold-release",
      start: 1.50,
      end: 5.75,
      pressureRate: 0.48,
      pressureSweetMin: 0.75,
      pressureSweetMax: 0.92,
      hintText: "✦ Nhấn giữ ngưng dịch • Thả tay trong vùng vàng (75–92%) để đúc Đạo Đài ✦"
    },
    acupoints: [
      [0.500, 0.162, 0], [0.500, 0.225, 0], [0.275, 0.415, 0], [0.725, 0.415, 0], [0.320, 0.452, 0], [0.680, 0.452, 0],
      [0.500, 0.276, 1], [0.410, 0.297, 1], [0.590, 0.297, 1], [0.395, 0.468, 1], [0.605, 0.468, 1],
      [0.500, 0.340, 2], [0.358, 0.356, 2], [0.642, 0.356, 2], [0.500, 0.462, 2],
      [0.335, 0.392, 3], [0.665, 0.392, 3]
    ]
  });

  // -------------------------------------------------------------------------
  // CẢNH 3: KIM ĐAN (Tầng 4 — Nhánh Luyện Khí • 6 Phẩm + Hộ Đan Độ Kiếp)
  // -------------------------------------------------------------------------
  const KIM_DAN_GRADE_STYLES = {
    "default": {
      title: "Kim Đan",
      subtitle: "Đan thành quy vị, vạn pháp quy tâm.",
      titleColors: ["#fff8d6", "#f6cf6b", "#b8791a"],
      titleGlow: "rgba(250, 204, 21, 0.72)",
      bellBaseHz: 92.50
    },
    "nhan-dao": {
      title: "Nhân Đạo Kim Đan",
      subtitle: "Hương khí ôn hòa, nhập thể an định.",
      titleColors: ["#fefce8", "#fde047", "#ca8a04"],
      titleGlow: "rgba(253, 224, 71, 0.70)",
      bellBaseHz: 98.00
    },
    "dia-dao": {
      title: "Địa Đạo Kim Đan",
      subtitle: "Địa mạch cộng hưởng, chấn động dâng trào.",
      titleColors: ["#fef3c7", "#f59e0b", "#92400e"],
      titleGlow: "rgba(245, 158, 11, 0.80)",
      earthPulse: true,
      bellBaseHz: 73.42,
      minigameOverrides: {
        waves: [2.05, 3.35, 4.65],
        approachDur: 1.05,
        parryWindow: 0.30
      }
    },
    "thien-dao": {
      title: "Thiên Đạo Kim Đan",
      subtitle: "Tam trọng lôi kiếp giáng hạ, thiên quang xuyên mây.",
      titleColors: ["#ffffff", "#fef08a", "#eab308"],
      titleGlow: "rgba(254, 240, 138, 0.95)",
      heavenBeam: true,
      dragonBolts: true,
      bellBaseHz: 87.31,
      minigameOverrides: {
        waves: [1.95, 3.18, 4.38],
        approachDur: 0.95,
        parryWindow: 0.27,
        hintText: "⚡ Thiên Lôi giáng hạ • Chạm đúng nhịp chắn 3 đợt Long Kiếp! ⚡"
      }
    },
    "quy-di": {
      title: "Quỷ Dị Kim Đan",
      subtitle: "Nhật thực nuốt lõi, gân huyết đảo nghịch.",
      titleColors: ["#ffe4e6", "#fb7185", "#9f1239"],
      titleGlow: "rgba(225, 29, 72, 0.92)",
      overrideColors: true,
      sec: [0.92, 0.14, 0.26],
      pri: [0.68, 0.14, 0.42],
      tintAmt: 0.92,
      warmShift: 0.36,
      eclipseMode: true,
      forceEldritch: "quy-di-dan",
      eldritchCol: [0.92, 0.10, 0.22],
      bellBaseHz: 65.41,
      minigameOverrides: {
        waves: [1.95, 3.15, 4.35],
        approachDur: 0.94,
        parryWindow: 0.27,
        hintText: "🩸 Nhật thực nuốt đan • Chạm đúng nhịp chắn 3 đợt Sát Lôi! 🩸"
      }
    },
    "me-vong": {
      title: "Mê Võng Kim Đan",
      subtitle: "Nhiễu loạn tầng không, dư ảnh lệch pha.",
      titleColors: ["#e0f2fe", "#22d3ee", "#f43f5e"],
      titleGlow: "rgba(34, 211, 238, 0.92)",
      overrideColors: true,
      sec: [0.13, 0.83, 0.93],
      pri: [0.96, 0.25, 0.37],
      tintAmt: 0.90,
      warmShift: 0.34,
      glitchMode: true,
      forceEldritch: "me-vong",
      eldritchCol: [0.96, 0.25, 0.37],
      bellBaseHz: 69.30,
      minigameOverrides: {
        waves: [1.95, 3.18, 4.40],
        approachDur: 0.95,
        parryWindow: 0.27,
        hintText: "❖ Tầng không lệch pha • Bỏ qua bóng mờ đỏ, chắn vòng lam thật! ❖"
      }
    }
  };

  CORE.registerScene("kim-dan", {
    videoUrl: "assets/cutscenes/kim-dan-v7.mp4",
    fallbackArtUrl: "assets/cutscenes/kim-dan-fallback-art.webp",
    fallbackTitleUrl: null,
    dynamicTitle: true, // Vẽ động tiêu đề ánh kim cho đủ 6 phẩm trên khoảng tối 25% đáy
    videoDur: 9.8,
    climaxT: 6.10,
    skipAllowT: 7.90,
    videoTimeoutMs: 1500,
    bellBaseHz: 92.50,
    artBottomFallback: 0.0, // Ảnh 2K full 1530x2720 (25% đáy tối sạch sẵn)
    camPullStart: 5.80,
    camPullEnd: 6.65,
    camPullDy: 0.015,
    baguaPullDy: 0.055,
    dantianVid: { x: 0.503, y: 0.595 },
    dantianArt: { x: 0.503, y: 0.595 },
    baguaVid:   { x: 0.498, y: 0.373 },
    baguaArt:   { x: 0.498, y: 0.373 },
    vortex:     { x: 0.501, y: 0.911 },
    pillar: true,
    particleScale: 1.25,
    taintVariant: true,
    taintThreshold: 35,
    defaultRewardMaxBonus: 5,
    defaultRewardCoreBonus: 5,
    defaultPerfectCoreBonus: 8,
    defaultHealPct: 0.40,
    defaultPerfectHealPct: 0.55,
    gradeStyles: KIM_DAN_GRADE_STYLES,
    minigame: {
      type: "multi-parry",
      start: 1.00,
      end: 5.55,
      waves: [2.10, 3.40, 4.70],
      approachDur: 1.12,
      parryWindow: 0.31,
      minHits: 2,
      hintText: "⚡ Hộ Đan Độ Kiếp • Chạm đúng lúc vòng lôi chạm rìa Kim Đan (≥2/3) ⚡"
    },
    acupoints: [
      [0.500, 0.175, 0], [0.500, 0.228, 0], [0.278, 0.410, 0], [0.722, 0.410, 0], [0.335, 0.460, 0], [0.665, 0.460, 0],
      [0.500, 0.285, 1], [0.405, 0.308, 1], [0.595, 0.308, 1], [0.400, 0.478, 1], [0.600, 0.478, 1],
      [0.500, 0.352, 2], [0.356, 0.365, 2], [0.644, 0.365, 2], [0.500, 0.455, 2],
      [0.338, 0.398, 3], [0.662, 0.398, 3]
    ]
  });

  // Tương thích ngược cho mọi script/console
  global.LUYEN_KHI_V7 = {
    play: (opts) => CORE.play("luyen-khi", opts),
    stop: () => CORE.stop(),
    isPlaying: () => CORE.isPlaying(),
    resolveElement: CORE.resolveElement,
    ELEMENTS: CORE.ELEMENTS
  };
  global.TRUC_CO_V7 = {
    play: (opts) => CORE.play("truc-co", opts),
    stop: () => CORE.stop(),
    isPlaying: () => CORE.isPlaying(),
    resolveElement: CORE.resolveElement,
    ELEMENTS: CORE.ELEMENTS
  };
  global.KIM_DAN_V7 = {
    play: (opts) => CORE.play("kim-dan", opts),
    stop: () => CORE.stop(),
    isPlaying: () => CORE.isPlaying(),
    resolveElement: CORE.resolveElement,
    ELEMENTS: CORE.ELEMENTS,
    GRADE_STYLES: KIM_DAN_GRADE_STYLES
  };
})(typeof window !== "undefined" ? window : globalThis);
