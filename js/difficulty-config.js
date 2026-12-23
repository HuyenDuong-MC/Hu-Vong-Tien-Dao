/**
 * js/difficulty-config.js — Cấu Hình Độ Khó 5 Trụ Cột, Adaptive Soft-Scaling,
 * 3 Cơ Chế Kỹ Năng & Bảng Vá Đan Dược (v3.1.3)
 * 100% Data-Driven — tách hoàn toàn khỏi logic (js/difficulty-system.js) & UI (js/difficulty-ui.js).
 */
(function (global) {
  "use strict";

  const ACTIVE_DIFFICULTY = "hell";

  const PRESETS = Object.freeze({
    normal: Object.freeze({
      id: "normal",
      name: "Thường",
      shortName: "Thường",
      statMult: 0.85,
      defeatXpLossRatio: 0.08,
      tribulationFailDemoteChance: 0,
      tribulationFailWearAdd: 0,
      wearChanceMult: 0.75,
      instabilityMult: 0.80,
      toxicityMult: 0.85
    }),
    hell: Object.freeze({
      id: "hell",
      name: "Địa Ngục",
      shortName: "Địa Ngục",
      statMult: 1.00,
      defeatXpLossRatio: 0.12,
      tribulationFailDemoteChance: 0,
      tribulationFailWearAdd: 6,
      wearChanceMult: 1.00,
      instabilityMult: 1.00,
      toxicityMult: 1.00
    }),
    abyss: Object.freeze({
      id: "abyss",
      name: "Vô Gian Địa Ngục",
      shortName: "Vô Gian",
      statMult: 1.28,
      defeatXpLossRatio: 0.25,
      tribulationFailDemoteChance: 0.35,
      tribulationFailWearAdd: 18,
      wearChanceMult: 1.35,
      instabilityMult: 1.30,
      toxicityMult: 1.20
    })
  });

  // 1) Đường cong chỉ số quái: T1–T2 vừa tay tân thủ, T3+ tăng dốc theo hàm mũ
  const STAT_CURVE = Object.freeze({
    floorHpMult:  Object.freeze([1.00, 1.08, 1.32, 1.68, 2.18, 2.85, 3.72, 4.88, 6.40]),
    floorAtkMult: Object.freeze([1.00, 1.06, 1.24, 1.48, 1.80, 2.22, 2.75, 3.42, 4.28]),
    floorDefPct:  Object.freeze([0.00, 0.02, 0.06, 0.10, 0.14, 0.18, 0.22, 0.26, 0.30]),
    tiers: Object.freeze({
      normal:     Object.freeze({ hpMult: 1.00, atkMult: 1.00, affixCount: 0 }),
      elite:      Object.freeze({ hpMult: 1.65, atkMult: 1.40, affixCount: 1 }),
      boss:       Object.freeze({ hpMult: 2.40, atkMult: 1.65, affixCount: 2 }),
      hiddenBoss: Object.freeze({ hpMult: 3.20, atkMult: 1.95, affixCount: 2 })
    })
  });

  // Adaptive Soft-Scaling (tránh bẫy 1:1): chỉ cộng phần vượt chuẩn theo hệ số mềm + có trần theo tầng
  const ADAPTIVE_SCALING = Object.freeze({
    baselinePowerByFloor: Object.freeze([140, 240, 400, 660, 1080, 1750, 2800, 4400, 6800]),
    softCoeff: Object.freeze({
      normal: 0.20,
      elite: 0.35,
      boss: 0.50,
      hiddenBoss: 0.60
    }),
    maxBonusByFloor: Object.freeze([0.25, 0.35, 0.50, 0.65, 0.80, 0.95, 1.15, 1.35, 1.60])
  });

  // 2) 5 Từ Tố quái/Boss
  const MONSTER_AFFIXES = Object.freeze({
    "phan-chan": Object.freeze({
      id: "phan-chan",
      name: "Phản Chấn",
      badge: "🛡 Phản Chấn",
      reflectMin: 0.12,
      reflectMax: 0.18,
      desc: "Phản 12–18% sát thương vật lý/kiếm khí."
    }),
    "hut-hon": Object.freeze({
      id: "hut-hon",
      name: "Hút Hồn",
      badge: "🩸 Hút Hồn",
      lifesteal: 0.15,
      ghostAdd: 4,
      mutAdd: 3,
      desc: "Hút 15% máu gây ra + tăng Quỷ/Dị Hóa."
    }),
    "thieu-mach": Object.freeze({
      id: "thieu-mach",
      name: "Thiêu Mạch",
      badge: "🔥 Thiêu Mạch",
      dotMaxHpPct: 0.03,
      dotTicks: 3,
      desc: "Đốt 3% HP tối đa mỗi nhịp trong 3 nhịp."
    }),
    "pha-giap": Object.freeze({
      id: "pha-giap",
      name: "Phá Giáp",
      badge: "⚔ Phá Giáp",
      armorPenPct: 0.25,
      desc: "Xuyên 25% phòng ngự của tu sĩ."
    }),
    "cuong-no": Object.freeze({
      id: "cuong-no",
      name: "Cuồng Nộ",
      badge: "💢 Cuồng Nộ",
      hpThreshold: 0.30,
      atkBonus: 0.45,
      extraHitChance: 0.30,
      desc: "Dưới 30% HP tăng +45% ATK & tốc đánh."
    })
  });

  // 3) Phạt chiến đấu & Uy Áp
  const SUPPRESSION_RULES = Object.freeze({
    dmgDealtPenalty: 0.35,
    dmgTakenIncrease: 0.45,
    missChance: 0.20
  });

  const COMBAT_PENALTIES = Object.freeze({
    injuryDurationMs: 180000, // 3 phút Trọng Thương Ngũ Tạng
    injuryStatPenalty: 0.30,  // -30% toàn chỉ số khi đang Trọng Thương
    healInjuryLinhThachBase: 120,
    healInjuryLinhThachPerFloor: 60
  });

  // 4) Bất Ổn Kinh Mạch (Tẩu Hỏa Nhập Ma)
  const CULTIVATION_INSTABILITY = Object.freeze({
    highTaintThreshold: 45,
    gainOnHighTaint: 14,
    gainOnOverGradeMindMethod: 18,
    slowThreshold: 70,
    slowQiPenalty: 0.35,
    explodeThreshold: 100,
    explodeHpLossPct: 0.35,
    explodeXpLossPct: 0.10,
    resetAfterExplode: 40,
    calmReduce: 24,
    decayIntervalMs: 60000,
    decayPerInterval: 2
  });

  // 5) Đan Độc, Hao Mòn Lò & Nhịp Điều Hỏa
  const ALCHEMY_HARDCORE = Object.freeze({
    lowMaxTierIdx: 4, // Phàm..Linh: +18..25; Địa+: +6..12
    lowToxicityRange: Object.freeze([18, 25]),
    highToxicityRange: Object.freeze([6, 12]),
    highGradeToxicityMult: 0.65,
    toleranceThreshold: 70,
    toleranceEffectMult: 0.40, // -60% hiệu lực khi Nhờn Dược
    outbreakThreshold: 100,
    outbreakHpPctPerSec: 0.015,
    outbreakSanityLoss: 5,
    decayIntervalMs: 60000,
    decayPerInterval: 3,
    furnaceWear: Object.freeze({
      minTierIdx: 5, // Địa Phẩm trở lên
      explodeWearAdd: 22,
      missBeatWearAdd: 14,
      maxWear: 100,
      successPenaltyPer10Wear: 0.04,
      repairLtBase: 160,
      repairLtPerTier: 110,
      repairNormalMats: 2
    }),
    fireControlBeat: Object.freeze({
      minTierIdx: 5, // Địa Phẩm trở lên
      durationSec: 2.6,
      cursorSpeed: 0.96,
      zoneStart: 0.36,
      zoneEnd: 0.64,
      hitToxicityMult: 0.50,
      hitHighGradeBonus: 0.15,
      missExplodeBonus: 0.18
    })
  });

  // 6) Đa Trọng Lôi Kiếp (3 -> 9 đạo lôi) + 3 Thế Thủ
  const TRIBULATION_MULTI_WAVE = Object.freeze({
    wavesByFloor: Object.freeze({ 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 9 }),
    waveDurationSec: 6.0,
    failMasteryLossPct: 0.15,
    failGhostAdd: 14,
    failMutAdd: 12,
    stances: Object.freeze({
      "nganh-khang": Object.freeze({
        id: "nganh-khang",
        name: "Ngạnh Kháng",
        icon: "🛡",
        favoredBranches: Object.freeze(["luyen-the"]),
        basePassChance: 0.68,
        favoredPassBonus: 0.18,
        baseHpLossPct: 0.12,
        favoredDmgReduce: 0.40,
        desc: "Lấy HP/Thủ đỡ thẳng đạo lôi (lợi Thể Tu)."
      }),
      "hoa-khi": Object.freeze({
        id: "hoa-khi",
        name: "Hóa Khí",
        icon: "🌀",
        favoredBranches: Object.freeze(["luyen-khi", "kiem-tu"]),
        basePassChance: 0.72,
        favoredPassBonus: 0.16,
        masteryCost: 2,
        coreCost: 14,
        baseHpLossPct: 0.06,
        desc: "Tiêu Linh Khí / 2 Thông Thạo triệt tiêu lôi lực (lợi Luyện Khí · Kiếm Tu)."
      }),
      "nghich-kiep": Object.freeze({
        id: "nghich-kiep",
        name: "Nghịch Kiếp",
        icon: "🩸",
        favoredBranches: Object.freeze(["quy-tu"]),
        basePassChance: 0.84,
        favoredPassBonus: 0.12,
        ghostAdd: 8,
        mutAdd: 6,
        baseHpLossPct: 0.05,
        desc: "Nhận thêm +8 Quỷ/+6 Dị Hóa để tăng mạnh tỉ lệ vượt đạo lôi (lợi Quỷ Tu)."
      })
    })
  });

  // 7) Chướng Khí Tầng (T3+) & Huyết Nguyệt (5 phút mỗi 30 phút thực)
  const FLOOR_HAZARDS = Object.freeze({
    3: Object.freeze({ id: "am-sat",      key: "am-sat-t3",     name: "Âm Sát Chướng",   icon: "🌫", atkPenaltyPct: 0.08, taintPerTurn: 2,  resistKey: "taintResistPct",  desc: "Tầng 3: -8% Công & +2 Quỷ Hóa mỗi lượt nếu chưa kháng." }),
    4: Object.freeze({ id: "hoa-doc",     key: "hoa-doc-t4",    name: "Hỏa Độc Chướng",  icon: "🔥", hpDotPct: 0.025,     toxAdd: 2,        resistKey: "toxicityReducePct", desc: "Tầng 4: Đốt 2.5% HP & +2 Đan Độc mỗi lượt nếu chưa kháng." }),
    5: Object.freeze({ id: "trong-ap",    key: "trong-ap-t5",   name: "Trọng Áp Chướng", icon: "⛰", defPenaltyPct: 0.12, dodgePenalty: 0.08, resistKey: "defPct",        desc: "Tầng 5: -12% Thủ & -8% Né nếu chưa kháng." }),
    6: Object.freeze({ id: "nhieu-than",  key: "nhieu-than-t6", name: "Nhiễu Thần Vụ",   icon: "👁", sanityDrain: 4,      instabAdd: 4,     resistKey: "backlashReducePct", desc: "Tầng 6: -4 Minh Tâm & +4 Bất Ổn Kinh Mạch mỗi lượt." }),
    7: Object.freeze({ id: "am-sat-t7",   key: "am-sat-t7",     name: "Cửu U Âm Sát",    icon: "🌫", atkPenaltyPct: 0.12, taintPerTurn: 3,  resistKey: "taintResistPct",  desc: "Tầng 7: -12% Công & +3 Quỷ Hóa mỗi lượt." }),
    8: Object.freeze({ id: "hoa-doc-t8",  key: "hoa-doc-t8",    name: "Thiên Hỏa Độc",   icon: "🔥", hpDotPct: 0.035,     toxAdd: 3,        resistKey: "toxicityReducePct", desc: "Tầng 8: Đốt 3.5% HP & +3 Đan Độc mỗi lượt." }),
    9: Object.freeze({ id: "trong-ap-t9", key: "trong-ap-t9",   name: "Vô Gian Trọng Áp", icon: "⛰", defPenaltyPct: 0.18, dodgePenalty: 0.12, resistKey: "defPct",       desc: "Tầng 9: -18% Thủ & -12% Né nếu chưa kháng." })
  });

  const BLOOD_MOON = Object.freeze({
    cycleMs: 30 * 60 * 1000, // 30 phút thực
    activeMs: 5 * 60 * 1000, // 5 phút Huyết Nguyệt
    foeAtkMult: 1.50,
    taintMult: 1.35,
    rareDropMult: 2.0
  });

  // Cơ chế 1: Sát Chiêu Boss (Phá Chiêu 1.5s–2.0s)
  const BOSS_PARRY_SKILL = Object.freeze({
    windowMinSec: 1.5,
    windowMaxSec: 2.0,
    triggerChanceBoss: 0.42,
    triggerChanceHiddenBoss: 0.58,
    parryBlockPct: 0.80,
    parryReflectPct: 0.20,
    parryStunTurns: 1,
    missMaxHpPct: 0.65,
    missAppliesInjury: true
  });

  // 8) Bảng kiểm toán & vá 100% Đan Dược (móc chuẩn vào injuryUntil, pillToxicity, meridianInstability, activePillBuffs)
  const PILL_PATCH_MAP = Object.freeze({
    // Nhóm Trị Thương / Điều Tạng -> giải Trọng Thương Ngũ Tạng (injuryUntil)
    "tieu-duong-tang-dan": Object.freeze({ cureInjury: true, toxicityImmune: true, toxicityReduce: 10, hpGainPctExtra: 0.12 }),
    "dai-duong-tang-dan":  Object.freeze({ cureInjury: true, toxicityImmune: true, toxicityReduce: 20, hpGainPctExtra: 0.25 }),
    "vp-ho-mach-linh-dan": Object.freeze({ cureInjury: true, toxicityReduce: 12 }),
    "vp-thanh-hu-tinh-tang-dan": Object.freeze({ cureInjury: true, toxicityReduce: 18, instabilityReduce: 14 }),
    // Nhóm Giải Độc / Thanh Tâm -> xả pillToxicity + meridianInstability + kháng Chướng Khí
    "thanh-tam-dan": Object.freeze({ toxicityImmune: true, toxicityReduce: 22, instabilityReduce: 28, buff: Object.freeze({ id: "buff-thanh-tam", name: "Thanh Tâm Hộ Linh", hazardResist: true, remainingTurns: 4 }) }),
    "ho-than-dan":   Object.freeze({ toxicityImmune: true, toxicityReduce: 16, instabilityReduce: 24, buff: Object.freeze({ id: "buff-ho-than", name: "Hộ Thần Kháng Chướng", defPct: 0.10, hazardResist: true, remainingTurns: 4 }) }),
    "vp-thien-lo-giai-doc-hoan": Object.freeze({ toxicityImmune: true, toxicityReduce: 35, instabilityReduce: 20, cureInjury: true }),
    "vp-thanh-minh-dan-lo":      Object.freeze({ toxicityImmune: true, toxicityReduce: 28, instabilityReduce: 20, buff: Object.freeze({ id: "buff-thanh-minh", name: "Thanh Minh Kháng Chướng", hazardResist: true, remainingTurns: 3 }) }),
    "vp-tinh-tran-ngoc-lo":      Object.freeze({ toxicityImmune: true, toxicityReduce: 24, instabilityReduce: 18 }),
    "vp-tinh-tam-huong":         Object.freeze({ toxicityImmune: true, toxicityReduce: 18, instabilityReduce: 26 }),
    "vp-dao-tam-thanh-tuy":      Object.freeze({ toxicityImmune: true, toxicityReduce: 20, instabilityReduce: 30, buff: Object.freeze({ id: "buff-dao-tam", name: "Đạo Tâm Kiên Định", breakthroughBonusPct: 0.04, remainingTurns: 3 }) }),
    "vp-dinh-than-quy-nguyen-huong": Object.freeze({ toxicityImmune: true, toxicityReduce: 16, instabilityReduce: 28, buff: Object.freeze({ id: "buff-dinh-than", name: "Định Thần Kháng Nhiễu", hazardResist: true, remainingTurns: 4 }) }),
    "vp-quy-am-tinh-hon-dan":    Object.freeze({ toxicityImmune: true, toxicityReduce: 16, instabilityReduce: 22 }),
    // Nhóm Đan Buff chiến đấu / tu luyện / đột phá -> lưu chuẩn vào activePillBuffs
    "vp-cuong-huyet-dan": Object.freeze({ buff: Object.freeze({ id: "buff-cuong-huyet", name: "Cuồng Huyết Bộc Phát", atkPct: 0.35, remainingTurns: 2 }) }),
    "vp-cuu-chuyen-ho-dao-dan": Object.freeze({ cureInjury: true, buff: Object.freeze({ id: "buff-cuu-chuyen", name: "Cửu Chuyển Hộ Đạo", dmgReducePct: 0.30, defPct: 0.15, hazardResist: true, remainingTurns: 3 }) }),
    "vp-huyen-cot-hoan-dan": Object.freeze({ cureInjury: true, hpGainPctExtra: 0.18, buff: Object.freeze({ id: "buff-huyen-cot", name: "Huyền Cốt Hộ Thể", defPct: 0.12, remainingTurns: 3 }) }),
    "vp-kim-than-ho-mach-cao": Object.freeze({ cureInjury: true, hpGainPctExtra: 0.16, buff: Object.freeze({ id: "buff-kim-than-cao", name: "Kim Thân Hộ Mạch", defPct: 0.15, hazardResist: true, remainingTurns: 3 }) }),
    "vp-nhuc-than-ban-nhuoc-dan": Object.freeze({ cureInjury: true, hpGainPctExtra: 0.18, instabilityReduce: 16, buff: Object.freeze({ id: "buff-ban-nhuoc", name: "Bát Nhã Kim Thân", defPct: 0.14, atkPct: 0.10, remainingTurns: 3 }) }),
    "vp-tu-linh-ngoc-dich": Object.freeze({ instabilityReduce: 12, buff: Object.freeze({ id: "buff-tu-linh", name: "Tụ Linh Tăng Tốc", qiRatePct: 0.15, remainingTurns: 3 }) }),
    "vp-hon-dang-dan-dan": Object.freeze({ instabilityReduce: 12, buff: Object.freeze({ id: "buff-hon-dang", name: "Hồn Đăng Dẫn Đột Phá", breakthroughBonusPct: 0.05, remainingTurns: 3 }) }),
    "vp-cuu-menh-huyet-ngoc": Object.freeze({ cureInjury: true, hpGainPctExtra: 0.22 }),
    "vp-thien-tang-huyen-tinh": Object.freeze({ cureInjury: true, toxicityReduce: 20, instabilityReduce: 20 }),
    // Dòng Đan 14 bậc từ Lò Luyện Đan (nhận diện theo prefix)
    "__prefix:dan-homenh-": Object.freeze({ cureInjury: true }),
    "__prefix:dan-tinhhon-": Object.freeze({ toxicityImmune: true, toxicityReduce: 24, instabilityReduce: 26, buff: Object.freeze({ id: "buff-tinh-hon", name: "Tịnh Hồn Kháng Chướng", hazardResist: true, remainingTurns: 3 }) }),
    "__prefix:dan-tuvi-": Object.freeze({ buff: Object.freeze({ id: "buff-tu-vi-dan", name: "Dược Lực Tụ Khí", qiRatePct: 0.10, remainingTurns: 2 }) })
  });

  function getPillPatch(itemId) {
    if (!itemId) return null;
    if (PILL_PATCH_MAP[itemId]) return PILL_PATCH_MAP[itemId];
    const id = String(itemId);
    if (id.startsWith("dan-homenh-")) return PILL_PATCH_MAP["__prefix:dan-homenh-"];
    if (id.startsWith("dan-tinhhon-")) return PILL_PATCH_MAP["__prefix:dan-tinhhon-"];
    if (id.startsWith("dan-tuvi-")) return PILL_PATCH_MAP["__prefix:dan-tuvi-"];
    return null;
  }

  // Bảng tỷ lệ gặp quái & Boss Tầng 1–2 (1-based floor key: 1 = T1, 2 = T2; giữ nguyên T3+ và đường cong chỉ số Boss)
  const FLOOR_SPAWN_RATES = Object.freeze({
    1: Object.freeze({
      normal: 0.67,
      elite: 0.20,
      boss: 0.10,
      hiddenBoss: 0.03,
      bossGraceFights: 2,
      pityBoss: 12,
      pityHiddenBoss: 30,
      tierVariants: Object.freeze({
        elite: Object.freeze({ suffix: "Tinh Anh", kind: "Tinh Anh", xpMult: 1.35 }),
        boss: Object.freeze({
          kind: "Boss",
          xpMult: 1.8,
          names: Object.freeze(["Sương Cốt Yêu Tướng", "Cổ Mộc Trấn Lâm Chủ"])
        }),
        hiddenBoss: Object.freeze({
          kind: "Boss Ẩn",
          isHiddenBoss: true,
          xpMult: 2.3,
          names: Object.freeze(["U Hồn Tàn Đế (Boss Ẩn)", "Hư Sương Cổ Ma (Boss Ẩn)"])
        })
      })
    }),
    2: Object.freeze({
      normal: 0.60,
      elite: 0.23,
      boss: 0.13,
      hiddenBoss: 0.04,
      bossGraceFights: 0,
      pityBoss: 10,
      pityHiddenBoss: 25,
      tierVariants: Object.freeze({
        elite: Object.freeze({ suffix: "Tinh Anh", kind: "Tinh Anh", xpMult: 1.35 }),
        boss: Object.freeze({
          kind: "Boss",
          xpMult: 1.85,
          names: Object.freeze(["U Trạch Độc Thi Vương", "Quỷ Khốc Cổ Trận Chủ"])
        }),
        hiddenBoss: Object.freeze({
          kind: "Boss Ẩn",
          isHiddenBoss: true,
          xpMult: 2.4,
          names: Object.freeze(["Huyết Ảnh Minh Quân (Boss Ẩn)", "Cổ Trạch Dị Hồn Chủ (Boss Ẩn)"])
        })
      })
    })
  });

  global.DIFFICULTY_CONFIG = Object.freeze({
    version: "3.1.3",
    ACTIVE_DIFFICULTY,
    PRESETS,
    STAT_CURVE,
    ADAPTIVE_SCALING,
    FLOOR_SPAWN_RATES,
    MONSTER_AFFIXES,
    SUPPRESSION_RULES,
    COMBAT_PENALTIES,
    CULTIVATION_INSTABILITY,
    ALCHEMY_HARDCORE,
    TRIBULATION_MULTI_WAVE,
    FLOOR_HAZARDS,
    BLOOD_MOON,
    BOSS_PARRY_SKILL,
    PILL_PATCH_MAP,
    getPreset: (mode) => PRESETS[mode] || PRESETS[ACTIVE_DIFFICULTY],
    getPillPatch,
    getFloorSpawnRates: (floor) => FLOOR_SPAWN_RATES[Math.floor(Number(floor) || 0)] || null
  });
})(typeof window !== "undefined" ? window : globalThis);
