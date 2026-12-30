/*
 * js/alchemy-v2-config.js — Cấu hình Data-Driven cho Alchemy v2 (Gói 3.2, ?v=9.12.0)
 * Toàn bộ thông số nhịp điều hỏa, luyện nhanh, ma trận tương sinh/khắc trait,
 * Dẫn Tễ thật, Tái luyện Phế Đan, Tàn Phương Dị Đan, hiệu ứng 5 Đan mở khóa & Level Curve.
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.ALCHEMY_V2_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // 3 nhịp Khống Hỏa (tổng ~8.1s: Tẩy Tạp 2.6s -> Dung Hợp 2.8s -> Ngưng Đan 2.7s)
  var BREW_BEATS = Object.freeze({
    phases: Object.freeze([
      Object.freeze({ id: "tay-tap", label: "Nhịp 1 • Tẩy Tạp", durationSec: 2.6, speed: 0.72, zoneWidth: 0.30, perfectWidth: 0.11, jitter: 0.02 }),
      Object.freeze({ id: "dung-hop", label: "Nhịp 2 • Dung Hợp", durationSec: 2.8, speed: 0.88, zoneWidth: 0.25, perfectWidth: 0.09, jitter: 0.035 }),
      Object.freeze({ id: "ngung-dan", label: "Nhịp 3 • Ngưng Đan", durationSec: 2.7, speed: 1.04, zoneWidth: 0.21, perfectWidth: 0.08, jitter: 0.05 })
    ]),
    // Xếp hạng phẩm chất theo tổng điểm 3 nhịp (0..300; mỗi nhịp: Perfect=100, Good=70, Miss=0)
    grades: Object.freeze([
      Object.freeze({ id: "phe", label: "Phế", minScore: 0, purity: 0.20, toxMult: 1.45, outputWaste: true, xp: 6 }),
      Object.freeze({ id: "ha", label: "Hạ", minScore: 70, purity: 0.60, toxMult: 1.15, outputWaste: false, xp: 14 }),
      Object.freeze({ id: "trung", label: "Trung", minScore: 140, purity: 0.80, toxMult: 0.95, outputWaste: false, xp: 20 }),
      Object.freeze({ id: "thuong", label: "Thượng", minScore: 210, purity: 0.95, toxMult: 0.75, outputWaste: false, xp: 28 }),
      Object.freeze({ id: "cuc", label: "Cực", minScore: 270, purity: 1.12, toxMult: 0.55, outputWaste: false, xp: 38 }),
      Object.freeze({ id: "dan-van", label: "Đan Văn", minScore: 300, purity: 1.28, toxMult: 0.40, outputWaste: false, xp: 52 })
    ]),
    missWasteThreshold: 2, // Hụt >= 2 nhịp -> xuất Phế Đan Hỗn Tạp (dan-phe-tap-duoc)
    batchMetaCapPerPill: 20
  });

  // Luyện Nhanh: khóa trần ở Trung (level < 5) hoặc Thượng (level >= 5), toxMult cao hơn Khống Hỏa tay
  var QUICK_BREW = Object.freeze({
    capGradeLowLevel: "trung",
    capGradeHighLevel: "thuong",
    highLevelThreshold: 5,
    toxMult: 1.20,
    purityByGrade: Object.freeze({
      ha: 0.58,
      trung: 0.76,
      thuong: 0.90
    }),
    xpMult: 0.65
  });

  // Trait mặc định của 5 Dị Hỏa thật trong js/flames-data.js
  var FLAME_TRAITS = Object.freeze({
    "u-minh-quy-hoa": "âm-sát",
    "huyet-diem-thi-tam": "ôn",
    "hu-vong-lanh-hoa": "hàn",
    "chu-tuoc-tan-viem": "ôn",
    "hon-don-thanh-hoa": "hài-hòa"
  });

  // Metadata bổ sung cho 4 cây Linh Điền thật trong js/linh-dien-data.js
  var LINH_DIEN_HERB_META = Object.freeze({
    "herb-thanh-tam-thao": Object.freeze({ id: "herb-thanh-tam-thao", name: "Thanh Tâm Thảo", rarity: "Phàm", trait: "hàn", tierIndex: 0, isLinhDienHerb: true, alchemyBonus: { successBonus: 0.07, highGradeBonus: 0.04, explodeReduce: 0.04 } }),
    "herb-huyet-linh-chi": Object.freeze({ id: "herb-huyet-linh-chi", name: "Huyết Linh Chi", rarity: "Linh", trait: "ôn", tierIndex: 4, isLinhDienHerb: true, alchemyBonus: { successBonus: 0.14, highGradeBonus: 0.10, explodeReduce: 0.07 } }),
    "herb-quy-dien-hoa": Object.freeze({ id: "herb-quy-dien-hoa", name: "Quỷ Diện Hoa", rarity: "Huyền", trait: "âm-sát", tierIndex: 5, isLinhDienHerb: true, alchemyBonus: { successBonus: 0.16, highGradeBonus: 0.12, explodeReduce: 0.08 } }),
    "mat-nhan-can-thao": Object.freeze({ id: "mat-nhan-can-thao", name: "Nhân Căn Thảo", rarity: "Địa", trait: "độc", tierIndex: 5, isLinhDienHerb: true, alchemyBonus: { successBonus: 0.17, highGradeBonus: 0.13, explodeReduce: 0.08 } })
  });

  // Ma trận tương sinh/khắc trait giữa Chủ Dược, Phụ Dược và nguồn Hỏa
  var TRAIT_MATRIX = Object.freeze({
    flameTraits: FLAME_TRAITS,
    // Cặp tương sinh (thuận chiều)
    synergyPairs: Object.freeze([
      ["ôn", "ôn"],
      ["hàn", "hàn"],
      ["âm-sát", "độc"],
      ["âm-sát", "âm-sát"],
      ["độc", "độc"]
    ]),
    // Cặp tương khắc (ngược chiều)
    clashPairs: Object.freeze([
      ["hàn", "ôn"],
      ["ôn", "độc"],
      ["hàn", "âm-sát"]
    ]),
    modifiers: Object.freeze({
      harmony: Object.freeze({
        label: "Thuận Dược (Tương Sinh)",
        zoneDelta: 0.07,
        jitterMult: 0.72,
        speedMult: 0.92,
        danVanBonus: 0.06,
        toxDelta: -0.08
      }),
      neutral: Object.freeze({
        label: "Bình Hòa",
        zoneDelta: 0,
        jitterMult: 1.0,
        speedMult: 1.0,
        danVanBonus: 0,
        toxDelta: 0
      }),
      clash: Object.freeze({
        label: "Nghịch Dược (Tương Khắc — Rủi ro cao, dễ mở Đan Văn)",
        zoneDelta: -0.065,
        jitterMult: 1.45,
        speedMult: 1.12,
        danVanBonus: 0.24,
        toxDelta: 0.10
      }),
      clashStabilized: Object.freeze({
        label: "Nghịch Dược đã Điều Hòa (có Dẫn Tễ)",
        zoneDelta: -0.015,
        jitterMult: 1.05,
        speedMult: 1.02,
        danVanBonus: 0.18,
        toxDelta: 0
      })
    })
  });

  // 5 Dẫn Tễ thật có sẵn trong js/items.js & js/content-pack-v28.js
  var CATALYSTS = Object.freeze([
    Object.freeze({
      id: "mat-tran-ma-thuy",
      name: "Trấn Ma Thủy",
      rarity: "Địa",
      stabilizeClash: true,
      zoneBonus: 0.04,
      toxReduce: 0.12,
      danVanBonus: 0.05,
      desc: "Hòa dịu xung khắc Hàn–Ôn/Âm–Độc, nới vùng xanh +4% & giảm Đan Độc."
    }),
    Object.freeze({
      id: "mat-thien-loi-dich",
      name: "Thiên Lôi Dịch",
      rarity: "Thiên",
      stabilizeClash: true,
      zoneBonus: 0.02,
      toxReduce: 0.06,
      danVanBonus: 0.16,
      desc: "Dẫn lôi tinh rèn đan: tăng mạnh xác suất Đan Văn (+16%) & hòa dịu Nghịch Dược."
    }),
    Object.freeze({
      id: "mat-cuc-am-hon",
      name: "Cực Âm Hồn",
      rarity: "Thiên",
      stabilizeClash: false,
      zoneBonus: -0.01,
      toxReduce: 0,
      danVanBonus: 0.14,
      preferredTrait: "âm-sát",
      desc: "Cường hóa Dị Đan thiên Âm Sát (+14% Đan Văn)."
    }),
    Object.freeze({
      id: "mat-dia-long-le",
      name: "Địa Long Lệ",
      rarity: "Thiên",
      stabilizeClash: true,
      zoneBonus: 0.05,
      toxReduce: 0.10,
      danVanBonus: 0.06,
      desc: "Ổn định hỏa hầu bền bỉ (+5% vùng xanh, giảm 10% Đan Độc)."
    }),
    Object.freeze({
      id: "mat-an-ky-vuc-chu",
      name: "Ấn Ký Vực Chủ",
      rarity: "Thiên",
      stabilizeClash: true,
      zoneBonus: 0.03,
      toxReduce: 0.15,
      danVanBonus: 0.22,
      desc: "Chí bảo dẫn tễ: hóa giải xung khắc & mở +22% Đan Văn."
    })
  ]);

  // Tái luyện Phế Đan: 3 x dan-phe-tap-duoc + 1 x Phụ Dược (độc / âm-sát) -> Dị Đan
  var RECYCLE_RECIPES = Object.freeze([
    Object.freeze({
      id: "recycle-am-sat-quy",
      wasteId: "dan-phe-tap-duoc",
      wasteCount: 3,
      auxTrait: "âm-sát",
      outputPillId: "dan-di-am-sat-quy",
      linhThach: 120,
      label: "Tái Luyện Âm Sát Quỷ Hoàn",
      desc: "3 × Phế Đan Hỗn Tạp + 1 × Phụ Dược [âm-sát] → 1 × Âm Sát Quỷ Hoàn."
    }),
    Object.freeze({
      id: "recycle-bao-nguyen",
      wasteId: "dan-phe-tap-duoc",
      wasteCount: 3,
      auxTrait: "độc",
      outputPillId: "dan-di-bao-nguyen",
      linhThach: 110,
      label: "Tái Luyện Bạo Nguyên Huyết Đan",
      desc: "3 × Phế Đan Hỗn Tạp + 1 × Phụ Dược [độc] → 1 × Bạo Nguyên Huyết Đan."
    }),
    Object.freeze({
      id: "recycle-doc-bien",
      wasteId: "dan-phe-tap-duoc",
      wasteCount: 3,
      auxTrait: "độc",
      minAuxRarity: "Thượng",
      outputPillId: "dan-di-doc-bien",
      linhThach: 220,
      label: "Tái Luyện Độc Biến Nghịch Cốt Đan",
      desc: "3 × Phế Đan Hỗn Tạp + 1 × Phụ Dược [độc, Thượng+] → 1 × Độc Biến Nghịch Cốt Đan."
    })
  ]);

  // 4 Tàn Phương Dị Đan ẩn (rơi khi hái thảo Địa/Huyền+ hoặc hạ Hộ Dược Linh Dị)
  var HIDDEN_RECIPES = Object.freeze([
    Object.freeze({
      id: "tan-phuong-bang-tam-giai-doc",
      name: "Tàn Phương: Băng Tâm Giải Độc Đan",
      outputPillId: "dan-thanh-doc-linh",
      reqTraits: Object.freeze(["hàn"]),
      minMainRarity: "Trung",
      linhThach: 180,
      desc: "Chủ Dược [Trung+] + Phụ Dược [hàn] → Băng Tâm Giải Độc Đan."
    }),
    Object.freeze({
      id: "tan-phuong-ngu-tang-bo-khi",
      name: "Tàn Phương: Ngũ Tạng Bổ Khí Cao",
      outputPillId: "dan-di-ho-tang",
      reqTraits: Object.freeze(["ôn"]),
      minMainRarity: "Trung",
      linhThach: 200,
      desc: "Chủ Dược [Trung+] + Phụ Dược [ôn] → Ngũ Tạng Bổ Khí Cao."
    }),
    Object.freeze({
      id: "tan-phuong-tang-khi-an-tuc",
      name: "Tàn Phương: Tàng Khí Ẩn Tức Đan",
      outputPillId: "dan-di-tang-khi",
      reqTraits: Object.freeze(["âm-sát"]),
      minMainRarity: "Hạ",
      linhThach: 150,
      desc: "Chủ Dược [Hạ+] + Phụ Dược [âm-sát] → Tàng Khí Ẩn Tức Đan."
    }),
    Object.freeze({
      id: "tan-phuong-tinh-gioi-ho-dao",
      name: "Tàn Phương: Tịnh Giới Hộ Đạo Đan",
      outputPillId: "dan-di-tu-tinh-thien",
      reqTraits: Object.freeze(["hàn", "âm-sát"]),
      reqCatalyst: true,
      minMainRarity: "Địa",
      linhThach: 620,
      desc: "Chủ Dược [Địa+] + 2 Phụ Dược [hàn + âm-sát] + Dẫn Tễ → Tịnh Giới Hộ Đạo Đan."
    })
  ]);

  var HIDDEN_RECIPE_DROP = Object.freeze({
    eligibleRarities: Object.freeze(["Địa", "Huyền", "Hoàng", "Thiên", "Tiên", "Thánh", "Thần"]),
    baseChance: 0.16,
    guardianBonus: 0.12
  });

  // Kích hoạt hoàn chỉnh 5 Đan từng gắn alchemyV2Pending: true — bám biến thật của engine
  var SPECIAL_PILL_EFFECTS = Object.freeze({
    "dan-pha-canh-truc-co": Object.freeze({
      activePillBuff: { name: "Trúc Cơ Phá Chướng", breakthroughBonusPct: 0.12, turns: 3 },
      note: "+12% tỷ lệ Đột Phá (3 lượt)"
    }),
    "dan-pha-canh-kim-dan": Object.freeze({
      activePillBuff: { name: "Ngưng Đan Phá Cảnh", breakthroughBonusPct: 0.18, turns: 4 },
      note: "+18% tỷ lệ Đột Phá (4 lượt)"
    }),
    "dan-pha-canh-nguyen-anh": Object.freeze({
      activePillBuff: { name: "Toái Đan Hóa Anh", breakthroughBonusPct: 0.25, turns: 5 },
      note: "+25% tỷ lệ Đột Phá (5 lượt)"
    }),
    "dan-di-tang-khi": Object.freeze({
      stealthDurationMs: 90 * 1000,
      stealthSlipBonus: 0.25,
      note: "Ẩn Tức trên Map 90s (+25% lách quái)"
    }),
    "dan-di-doc-bien": Object.freeze({
      activePillBuff: { name: "Độc Biến Nghịch Cốt", atkPct: 0.22, defPct: 0.14, turns: 5 },
      mutScalePer10: 0.02,
      maxAtkPct: 0.36,
      note: "Nghịch Cốt 5 lượt (+22%..36% Công theo Dị Hóa, +14% Thủ)"
    })
  });

  // Đường cong cấp Đan Đạo (alchemyMeta.level)
  var LEVEL_CURVE = Object.freeze({
    maxLevel: 20,
    expReqForLevel: function (lvl) {
      var lv = Math.max(1, Math.floor(Number(lvl) || 1));
      return 40 + (lv - 1) * 35 + Math.floor((lv - 1) * (lv - 1) * 6);
    },
    zoneBonusPerLevel: 0.005, // +0.5% vùng xanh / cấp (tối đa +8%)
    maxZoneBonus: 0.08,
    danVanBonusPerLevel: 0.008 // +0.8% Đan Văn / cấp
  });

  return Object.freeze({
    version: "9.12.0",
    BREW_BEATS: BREW_BEATS,
    QUICK_BREW: QUICK_BREW,
    TRAIT_MATRIX: TRAIT_MATRIX,
    LINH_DIEN_HERB_META: LINH_DIEN_HERB_META,
    CATALYSTS: CATALYSTS,
    RECYCLE_RECIPES: RECYCLE_RECIPES,
    HIDDEN_RECIPES: HIDDEN_RECIPES,
    HIDDEN_RECIPE_DROP: HIDDEN_RECIPE_DROP,
    SPECIAL_PILL_EFFECTS: SPECIAL_PILL_EFFECTS,
    LEVEL_CURVE: LEVEL_CURVE
  });
});
