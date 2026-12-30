/*
 * js/herb-spawn-config.js — Cấu hình Data-Driven cho Linh Thảo Spawn trên Map 2D & Vòng Ngoài R=6 (v9.11.0)
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.HERB_SPAWN_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // Trọng số số lượng hạt giống rớt phụ chuẩn hóa từ tỷ lệ 90:50:10 -> tổng = 1.0.
  // Ghi chú chuyển sang mô hình cascade (10% ra 0 / 45% ra 1 / 40.5% ra 2 / 4.5% ra 3):
  //   Thay seedDropGate.baseChance = 0.90 và seedQtyWeights = { 1: 0.50, 2: 0.45, 3: 0.05 }
  //   (khi đó xác suất toàn phần là 0: 10%, 1: 45%, 2: 40.5%, 3: 4.5%).
  var SEED_QTY_WEIGHTS = Object.freeze({
    1: 0.60,
    2: 0.3333,
    3: 0.0667
  });

  // 4 ID hạt giống Linh Điền lấy nguyên gốc từ js/linh-dien-data.js
  var LINH_DIEN_SEED_IDS = Object.freeze([
    "seed-thanh-tam-thao",
    "seed-huyet-linh-chi",
    "seed-quy-dien-hoa",
    "seed-nhan-can-thao"
  ]);

  var TRAIT_COLORS = Object.freeze({
    "hàn": "#6fb7b0",
    "ôn": "#c98a52",
    "âm-sát": "#9b74bd",
    "độc": "#7fa65a"
  });

  // Trọng số trait theo từng biome/zone (14 khu vực LAYERED_ZONE_CONFIGS + fallback)
  var BIOME_TRAIT_WEIGHTS = Object.freeze({
    "default":              { "hàn": 0.25, "ôn": 0.25, "âm-sát": 0.25, "độc": 0.25 },
    "vong-the-bien-gioi":   { "hàn": 0.35, "ôn": 0.35, "âm-sát": 0.15, "độc": 0.15 },
    "hu-anh-tram-lam":      { "hàn": 0.25, "ôn": 0.20, "âm-sát": 0.15, "độc": 0.40 },
    "u-minh-co-trach":      { "hàn": 0.30, "ôn": 0.08, "âm-sát": 0.32, "độc": 0.30 },
    "quy-khoc-co-tran":     { "hàn": 0.15, "ôn": 0.15, "âm-sát": 0.50, "độc": 0.20 },
    "suong-xam-co-thanh":   { "hàn": 0.45, "ôn": 0.20, "âm-sát": 0.25, "độc": 0.10 },
    "co-thien-di-tich":     { "hàn": 0.25, "ôn": 0.45, "âm-sát": 0.20, "độc": 0.10 },
    "huyet-nguyet-te-dan":  { "hàn": 0.10, "ôn": 0.35, "âm-sát": 0.35, "độc": 0.20 },
    "hoang-tuyen-do-khau":  { "hàn": 0.35, "ôn": 0.10, "âm-sát": 0.40, "độc": 0.15 },
    "vo-gian-hu-hai":       { "hàn": 0.40, "ôn": 0.10, "âm-sát": 0.40, "độc": 0.10 },
    "thi-son-huyet-hai":    { "hàn": 0.08, "ôn": 0.22, "âm-sát": 0.35, "độc": 0.35 },
    "phuc-to-than-mieu":    { "hàn": 0.20, "ôn": 0.30, "âm-sát": 0.35, "độc": 0.15 },
    "hu-vong-hach-tam":     { "hàn": 0.30, "ôn": 0.20, "âm-sát": 0.30, "độc": 0.20 },
    "vo-thuong-hu-dien":    { "hàn": 0.35, "ôn": 0.25, "âm-sát": 0.30, "độc": 0.10 },
    "thien-ngoai-tang-vuc": { "hàn": 0.25, "ôn": 0.15, "âm-sát": 0.40, "độc": 0.20 }
  });

  // Pool linh thảo theo trait (gồm 10 Phụ Dược mới + thảo cơ bản/Linh Điền)
  var HERB_POOLS_BY_TRAIT = Object.freeze({
    "ôn": [
      { id: "thao-pham", rarity: "Phàm", weight: 1.0, minDist: 0 },
      { id: "phu-duoc-xich-duong-thao", rarity: "Hạ", weight: 1.25, minDist: 0 },
      { id: "thao-trung", rarity: "Trung", weight: 0.9, minDist: 0 },
      { id: "thao-thuong", rarity: "Thượng", weight: 0.75, minDist: 1 },
      { id: "phu-duoc-hoa-cot-sam", rarity: "Linh", weight: 0.85, minDist: 2 },
      { id: "thao-dia", rarity: "Địa", weight: 0.45, minDist: 3 },
      { id: "thao-thien", rarity: "Thiên", weight: 0.22, minDist: 4 }
    ],
    "hàn": [
      { id: "herb-thanh-tam-thao", rarity: "Phàm", weight: 1.0, minDist: 0 },
      { id: "phu-duoc-bach-suong-diep", rarity: "Hạ", weight: 1.25, minDist: 0 },
      { id: "thao-trung", rarity: "Trung", weight: 0.85, minDist: 0 },
      { id: "phu-duoc-han-tuy-lien", rarity: "Linh", weight: 0.85, minDist: 2 },
      { id: "phu-duoc-huyen-bang-hoa", rarity: "Địa", weight: 0.5, minDist: 3 },
      { id: "thao-thien", rarity: "Thiên", weight: 0.22, minDist: 4 }
    ],
    "âm-sát": [
      { id: "thao-ha", rarity: "Hạ", weight: 0.9, minDist: 0 },
      { id: "phu-duoc-co-mo-thao", rarity: "Trung", weight: 1.2, minDist: 0 },
      { id: "herb-huyet-linh-chi", rarity: "Linh", weight: 0.75, minDist: 2 },
      { id: "herb-quy-dien-hoa", rarity: "Huyền", weight: 0.45, minDist: 3 },
      { id: "phu-duoc-hon-anh-chi", rarity: "Địa", weight: 0.55, minDist: 3 },
      { id: "phu-duoc-tich-tan-huong", rarity: "Thiên", weight: 0.28, minDist: 4 }
    ],
    "độc": [
      { id: "thao-pham", rarity: "Phàm", weight: 0.85, minDist: 0 },
      { id: "phu-duoc-xich-doc-dang", rarity: "Trung", weight: 1.25, minDist: 0 },
      { id: "phu-duoc-muc-nhan-qua", rarity: "Thượng", weight: 1.0, minDist: 1 },
      { id: "thao-linh", rarity: "Linh", weight: 0.65, minDist: 2 },
      { id: "herb-quy-dien-hoa", rarity: "Huyền", weight: 0.5, minDist: 3 },
      { id: "thao-dia", rarity: "Địa", weight: 0.4, minDist: 3 }
    ]
  });

  return Object.freeze({
    version: "9.11.0",
    respawnWindowMs: 20 * 60 * 1000, // 20 phút / chu kỳ hồi nút thảo
    harvestedCap: 200,               // Trần cứng lưu trong state.herbNodesHarvested
    minNodesPerMap: 3,
    maxNodesPerMap: 6,
    worldSize: Object.freeze({ w: 1600, h: 900 }),
    iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-thao.webp",
    baseHitRadiusWorld: 28,
    minHitRadiusCssPx: 22,           // Sàn ~22 CSS px bán kính (~44px đường kính) ở mọi màn
    spawnAvoidRadiusNorm: 0.09,
    minNodeSpacingNorm: 0.11,
    rareRarities: Object.freeze(["Linh", "Địa", "Huyền", "Hoàng", "Thiên"]),
    rareGuardianChance: 0.18,
    decayRisk: Object.freeze({
      minDecayForTaint: 35,
      ghostGain: 2,
      mutGain: 2,
      highDecayThreshold: 70,
      highGhostGain: 4,
      highMutGain: 4
    }),
    rainWeatherIds: Object.freeze(["acid_rain", "ghost_fog", "thunderstorm", "tide_bleed", "rain", "storm"]),
    seedDropGate: Object.freeze({
      baseChance: 0.18,
      outerRingBonus: 0.05,
      rainBonus: 0.04
    }),
    seedQtyWeights: SEED_QTY_WEIGHTS,
    linhDienSeedIds: LINH_DIEN_SEED_IDS,
    traitColors: TRAIT_COLORS,
    biomeTraitWeights: BIOME_TRAIT_WEIGHTS,
    herbPoolsByTrait: HERB_POOLS_BY_TRAIT
  });
});
