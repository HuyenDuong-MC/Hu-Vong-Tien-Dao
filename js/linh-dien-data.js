/* Linh Điền (Thời Gian Thực) — Data-Driven Config (Lô 4) */
(function (global) {
  "use strict";

  var TIER_GROWTH_MS = Object.freeze({
    pham: 900000,      // 15 phút
    linh: 3600000,     // 1 giờ
    huyen: 21600000,   // 6 giờ
    dia: 57600000,     // 16 giờ
    thien: 126000000   // 35 giờ (trần tối đa)
  });

  var LINH_DIEN_CONFIG = Object.freeze({
    plotCount: 6,
    initialUnlocked: 3,
    unlockCosts: Object.freeze([0, 0, 0, 180, 420, 900]), // Linh Thạch mở ô 4 / 5 / 6
    maxGrowthMs: 35 * 3600 * 1000, // 126000000
    wetSpeedMultiplier: 1.25,
    waterDurationRatio: 0.45,
    waterDurationMinMs: 30 * 60 * 1000,
    waterDurationMaxMs: 12 * 3600 * 1000,
    waterCostLinhThach: 5, // 5 Linh Thạch / lần tưới Linh Thủy
    purifyItemId: "mat-tran-ma-thuy",
    mutCheckDryRatio: 0.50,
    witherDryRatio: 0.95,
    witherMinDryMs: 2 * 3600 * 1000,
    taintThresholds: Object.freeze({
      ghostTaint: 30,
      mutTaint: 30,
      worldDecay: 40
    }),
    mutatedYieldMult: 1.5,
    mutatedHarvestTaintGain: 6
  });

  var LINH_DIEN_ASSETS = Object.freeze({
    plotDry: "assets/linh-dien/plot-dry.png",
    plotWet: "assets/linh-dien/plot-wet.png",
    plotLocked: "assets/linh-dien/plot-locked.png",
    plotCorrupted: "assets/linh-dien/plot-corrupted.png",
    stageSprout: "assets/linh-dien/stage-sprout.png",
    stageYoung: "assets/linh-dien/stage-young.png",
    stageWithered: "assets/linh-dien/stage-withered.png",
    stageMutated: "assets/linh-dien/stage-mutated.png"
  });

  var HERB_SEEDS = Object.freeze({
    "thanh-tam-thao": Object.freeze({
      id: "thanh-tam-thao",
      name: "Thanh Tâm Thảo",
      tier: "pham",
      tierLabel: "Phàm",
      seedItemId: "seed-thanh-tam-thao",
      harvestItemId: "herb-thanh-tam-thao",
      growthMs: TIER_GROWTH_MS.pham,
      yield: Object.freeze([1, 2]),
      mutChance: 0.35,
      shopPrice: 25,
      icon: "assets/linh-dien/herb-thanh-tam-thao.png",
      source: "Thương Hội & ải đầu"
    }),
    "huyet-linh-chi": Object.freeze({
      id: "huyet-linh-chi",
      name: "Huyết Linh Chi",
      tier: "linh",
      tierLabel: "Linh",
      seedItemId: "seed-huyet-linh-chi",
      harvestItemId: "herb-huyet-linh-chi",
      growthMs: TIER_GROWTH_MS.linh,
      yield: Object.freeze([1, 2]),
      mutChance: 0.40,
      shopPrice: 75,
      icon: "assets/linh-dien/herb-huyet-linh-chi.png",
      source: "Thương Hội & ải đầu"
    }),
    "quy-dien-hoa": Object.freeze({
      id: "quy-dien-hoa",
      name: "Quỷ Diện Hoa",
      tier: "huyen",
      tierLabel: "Huyền",
      seedItemId: "seed-quy-dien-hoa",
      harvestItemId: "herb-quy-dien-hoa",
      growthMs: TIER_GROWTH_MS.huyen,
      yield: Object.freeze([1, 2]),
      mutChance: 0.65,
      shopPrice: null,
      icon: "assets/linh-dien/herb-quy-dien-hoa.png",
      source: "Rớt vùng Quỷ/Dị cao"
    }),
    "nhan-can-thao": Object.freeze({
      id: "nhan-can-thao",
      name: "Nhân Căn Thảo",
      tier: "dia",
      tierLabel: "Địa",
      seedItemId: "seed-nhan-can-thao",
      harvestItemId: "mat-nhan-can-thao", // Tái dùng đúng ID Nhân Căn Thảo có sẵn trong js/items.js
      growthMs: TIER_GROWTH_MS.dia,
      yield: Object.freeze([1, 1]),
      mutChance: 0.45,
      shopPrice: null,
      icon: "assets/linh-dien/herb-nhan-can-thao.png",
      source: "Chỉ rớt từ quái/ải"
    })
  });

  var HERB_SEED_LIST = Object.freeze(Object.keys(HERB_SEEDS).map(function (k) { return HERB_SEEDS[k]; }));

  global.TIER_GROWTH_MS = TIER_GROWTH_MS;
  global.LINH_DIEN_CONFIG = LINH_DIEN_CONFIG;
  global.LINH_DIEN_ASSETS = LINH_DIEN_ASSETS;
  global.HERB_SEEDS = HERB_SEEDS;
  global.HERB_SEED_LIST = HERB_SEED_LIST;
})(typeof window !== "undefined" ? window : globalThis);
