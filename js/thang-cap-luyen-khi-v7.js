/*
 * thang-cap-luyen-khi-v7.js — Cấu hình Data-Driven cho các cảnh Hybrid nhánh Luyện Khí
 * Khai báo Luyện Khí (Tầng 2 — Thông Huyệt Nhập Đạo) & Trúc Cơ (Tầng 3 — Ngưng Dịch Đúc Đài)
 * chạy chung trên lõi js/thang-cap-hybrid-core.js.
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
    bellBaseHz: 82.41, // Chuông đồng cổ trầm hơn (E2) tạo uy áp Trúc Cơ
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
    pillar: true,        // Cột linh khí thông thiên nối đỉnh đầu
    particleScale: 1.18, // Mật độ khí hải đậm hơn Luyện Khí
    taintVariant: true,  // Kích hoạt Đạo Đài Dị Biến khi ghostTaint/mutTaint >= 30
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
    // 17 huyệt đạo theo đúng tỉ lệ tranh 2K Trúc Cơ (Đạo Sĩ lơ lửng trên Đạo Đài)
    acupoints: [
      [0.500, 0.162, 0], [0.500, 0.225, 0], [0.275, 0.415, 0], [0.725, 0.415, 0], [0.320, 0.452, 0], [0.680, 0.452, 0],
      [0.500, 0.276, 1], [0.410, 0.297, 1], [0.590, 0.297, 1], [0.395, 0.468, 1], [0.605, 0.468, 1],
      [0.500, 0.340, 2], [0.358, 0.356, 2], [0.642, 0.356, 2], [0.500, 0.462, 2],
      [0.335, 0.392, 3], [0.665, 0.392, 3]
    ]
  });

  // Giữ tương thích ngược cho mọi script/console đang gọi LUYEN_KHI_V7 hoặc TRUC_CO_V7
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
})(typeof window !== "undefined" ? window : globalThis);
