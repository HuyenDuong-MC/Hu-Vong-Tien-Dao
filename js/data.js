const ATTR_MAX_CAP = 1500;
const ATTR_SOFT_CAP_START = 550;
const ATTR_SOFT_CAP_SLOPE = 0.4;
const ATTR_ALLOC_STEPS = Object.freeze([1, 10, 100, "MAX"]);
const ATTR_ALLOC_STEP_STORAGE_KEY = "hvtd-attr-alloc-step-v1";
let _uiAttrAllocStepCache = null;

function getAttrMaxCap() {
  if (typeof ATTR_SYSTEM !== "undefined" && ATTR_SYSTEM?.config?.maxAttrCap) {
    return Number(ATTR_SYSTEM.config.maxAttrCap) || ATTR_MAX_CAP;
  }
  return ATTR_MAX_CAP;
}

function getSoftScaledAttr(v) {
  const n = Math.max(0, Number(v) || 0);
  const start =
    (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.softCapStart)) ||
    ATTR_SOFT_CAP_START;
  const slope =
    (typeof ATTR_SYSTEM !== "undefined" && Number.isFinite(Number(ATTR_SYSTEM?.config?.softCapSlope)))
      ? Number(ATTR_SYSTEM.config.softCapSlope)
      : ATTR_SOFT_CAP_SLOPE;
  return n <= start ? n : start + (n - start) * slope;
}

function normalizeAttrAllocStep(raw) {
  if (raw === "MAX" || String(raw || "").toUpperCase() === "MAX") return "MAX";
  const num = Math.floor(Number(raw));
  return ATTR_ALLOC_STEPS.includes(num) ? num : 1;
}

function getAttrAllocStep() {
  if (_uiAttrAllocStepCache != null) return _uiAttrAllocStepCache;
  let stored = 1;
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(ATTR_ALLOC_STEP_STORAGE_KEY);
      if (raw != null && raw !== "") stored = normalizeAttrAllocStep(raw);
    } catch (_) {}
  }
  _uiAttrAllocStepCache = stored;
  return _uiAttrAllocStepCache;
}

function setAttrAllocStep(step) {
  const normalized = normalizeAttrAllocStep(step);
  _uiAttrAllocStepCache = normalized;
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(ATTR_ALLOC_STEP_STORAGE_KEY, String(normalized));
    } catch (_) {}
  }
  return normalized;
}

function computeAttrAllocPreview(key, state, requestedStep) {
  const cap = getAttrMaxCap();
  const softStart =
    (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.softCapStart)) ||
    ATTR_SOFT_CAP_START;
  const currentVal = Math.max(0, Number(state?.attrs?.[key] || 0));
  const freePoints = Math.max(0, Math.floor(Number(state?.freeAttrPoints || 0)));
  const stepVal =
    typeof getAttrStepValue === "function"
      ? getAttrStepValue(key)
      : (key === "khiHuyet" ? 10 : key === "minhTam" ? 5 : 1);
  const remainingStat = Math.max(0, cap - currentVal);
  const maxPointsByCap = stepVal > 0 ? Math.ceil(remainingStat / stepVal) : 0;
  const isMax = requestedStep === "MAX" || String(requestedStep || "").toUpperCase() === "MAX";
  const reqPts = isMax ? freePoints : Math.max(0, Math.floor(Number(requestedStep) || 0));
  const pointsToSpend = Math.max(0, Math.min(reqPts, freePoints, maxPointsByCap));
  const nextVal = Math.min(cap, currentVal + pointsToSpend * stepVal);
  const statDelta = Math.max(0, nextVal - currentVal);
  return {
    pointsToSpend,
    statDelta,
    nextVal,
    currentVal,
    cap,
    stepVal,
    isSoftCapped: currentVal > softStart
  };
}

const DAOGUI_CONFIG = {
  itemIds: {
    scripture: "pb-dai-thien-luc-dao-quy",
    mask: "pb-mat-na-dong-tien-tam-truc-loa",
    sword: "vk-tam-to-xuong-song-kiem",
    shard: "mat-na-dong-tien-shard",
    monster: "phu-tang-quy"
  },
  altar: { minFloor: 7, minMutTaint: 50, chance: 0.08, step: 0 },
  gearStats: { scripture: { linhLuc: 4, triTue: 4 }, sword: { sucManh: 8, linhLuc: 5 } },
  phuTangFloor: { min: 6, max: 7 },
  shards: { required: 2, dropChance: 0.35 },
  dangGiai: {
    hpBelow: 0.3,
    minMutTaint: 50,
    minSanity: 50,
    sanityCost: 50,
    mutReduction: 15,
    shieldMaxHpPct: 0.15,
    damageBonus: 0.5,
    chanKhiMultiplier: 1.5,
    durationMs: 120000,
    cooldownMs: 1800000,
    activationsPerFree: 10
  },
  actionResources: {
    cultivation: { max: 10, rechargeMs: 180000 },
    stamina: { max: 10, rechargeMs: 90000 }
  },
  altarOffering: {
    five: { tier: 5, hpCostPct: 0.05, damageBonus: 0.05, damageTaken: 0.02 },
    fifteen: { tier: 15, hpCostPct: 0.15, damageBonus: 0.15, damageTaken: 0.05, healPct: 0.02 },
    triNhuan: { hpThreshold: 0.5, hpCostPct: 0.1, sanityCostPct: 0.2, damageBonus: 0.3, healPct: 0.15, mutGain: 2 }
  },
  mask: {
    maxHpPct: 0.05,
    maxSanityPct: 0.04,
    sanityRegenIntervalMs: 15000,
    sanityPerTick: 2,
    mutReductionPerTurn: 2,
    nextTurnDamageBonus: 0.02
  },
  sword: {
    permanentHpPenalty: 0.25,
    permanentSanityPenalty: 0.15,
    offerActivation: 5,
    offerHpBelow: 0.75,
    healPct: 0.05,
    lowHpThreshold: 0.5,
    lowHpHealPct: 0.1,
    stunChance: 0.25,
    mutationChance: 0.4,
    mutationDamagePct: 0.03
  },
  phuTangMonster: { hp: 405, atk: 73, xp: 1.5 }
};

const GAME_DATA = {
  balance: {
    baseKillXp: 10,
    killXpGrowthPerFloor: 1.5,
    tuLuyenKillEquivalent: 4,
    xpFightTargets: [
      { minFloor: 1, maxFloor: 4, minor: 30, major: 50 },
      { minFloor: 5, maxFloor: 6, minor: 100, major: 250 },
      { minFloor: 7, maxFloor: 8, minor: 250, major: 500 },
      { minFloor: 9, maxFloor: 9, minor: 500, major: 1000 }
    ],
    equipmentRequirements: {
      baseByRarity: {
        "Phàm": 12,
        "Hạ": 28,
        "Trung": 44,
        "Thượng": 60,
        "Linh": 75,
        "Địa": 90,
        "Thiên": 105,
        "Tiên": 120,
        "Thần": 135,
        "Thánh": 150,
        "Siêu Thoát": 165
      },
      softPenalty: false
    }
  },
  branches: [
    {
      id: "luyen-khi",
      name: "Luyện Khí Chủ Tu",
      coreLabel: "Đạo Tâm Nhánh",
      maxCore: 80,
      desc: "Dẫn linh khí quy nguyên, chiêu thức sắc bén nhưng dễ bị quỷ khí xung kích kinh mạch.",
      baseAttrs: {
        khiHuyet: 100,
        canCot: 10,
        linhLuc: 14,
        triTue: 11,
        sucManh: 9,
        minhTam: 100,
        tocDo: 11,
        mayMan: 10
      }
    },
    {
      id: "luyen-the",
      name: "Luyện Thể Chủ Tu",
      coreLabel: "Huyết Cốt Lực",
      maxCore: 95,
      desc: "Rèn thân thể thành Kim Thân, tích Huyết Khí để công thủ; dị lực từ Phúc Sinh Thiên khó gột rửa.",
      baseAttrs: {
        khiHuyet: 120,
        canCot: 14,
        linhLuc: 9,
        triTue: 9,
        sucManh: 14,
        minhTam: 100,
        tocDo: 10,
        mayMan: 10
      }
    },
    {
      id: "quy-tu",
      name: "Quỷ Tu Chủ Tu",
      coreLabel: "Minh Hồn Lực",
      maxCore: 85,
      desc: "Từ Thần Bí Phục Tô đến Đạo Quỷ Dị Tiên, ngự linh dị của Phúc Sinh Thiên giữa ranh giới thật giả và nhân tính.",
      baseAttrs: {
        khiHuyet: 105,
        canCot: 11,
        linhLuc: 12,
        triTue: 12,
        sucManh: 11,
        minhTam: 95,
        tocDo: 12,
        mayMan: 10
      }
    },
    {
      id: "kiem-tu",
      name: "Kiếm Tu Chủ Tu",
      coreLabel: "Kiếm Ý",
      maxCore: 75,
      desc: "Lấy kiếm làm đạo, sát thương và tốc độ vượt trội nhưng khí huyết mỏng, thủ yếu.",
      baseAttrs: {
        khiHuyet: 90,
        canCot: 9,
        linhLuc: 12,
        triTue: 11,
        sucManh: 13,
        minhTam: 105,
        tocDo: 15,
        mayMan: 10
      }
    }
  ],

  rootQualities: [
    { rank: 1, name: "Hạ phẩm", xpMult: 0.85 },
    { rank: 2, name: "Trung phẩm", xpMult: 0.95 },
    { rank: 3, name: "Thượng phẩm", xpMult: 1.05 },
    { rank: 4, name: "Địa phẩm", xpMult: 1.18 },
    { rank: 5, name: "Linh phẩm", xpMult: 1.32 },
    { rank: 6, name: "Thiên phẩm", xpMult: 1.48 },
    { rank: 7, name: "Tiên phẩm", xpMult: 1.68 },
    { rank: 8, name: "Thần phẩm", xpMult: 1.9 },
    { rank: 9, name: "Thánh phẩm", xpMult: 2.2 }
  ],

  fiveElementsRoots: [
    "Hỏa Linh Căn",
    "Thủy Linh Căn",
    "Thổ Linh Căn",
    "Mộc Linh Căn",
    "Kim Linh Căn"
  ],

  mutantRoots: [
    "Lôi Linh Căn",
    "Nham Linh Căn",
    "Băng Linh Căn",
    "Ám Linh Căn",
    "Quang Linh Căn"
  ],

  specialRoots: [
    { name: "Quỷ Dị Linh Căn", ghostDelta: 12, mutDelta: 4 },
    { name: "Ô Nhiễm Linh Căn", ghostDelta: 6, mutDelta: 12 }
  ],

  normalTraits: [
    { id: "may-man", name: "May Mắn", special: false, desc: "Tăng vận khí khi gặp biến cố & đột phá." },
    { id: "thong-minh", name: "Thông Minh", special: false, desc: "Tăng khả năng phán đoán & lĩnh ngộ." },
    { id: "cuong-trang", name: "Cường Tráng", special: false, desc: "Thân thể kiên cố, chịu đòn tốt hơn." },
    { id: "dan-linh", name: "Dẫn Linh", special: false, desc: "Dễ cảm ứng linh khí khi tu luyện." }
  ],

  specialTraits: [
    { id: "thien-sinh-quy-di", name: "Thiên Sinh Quỷ Dị", special: true, desc: "Quỷ khí bẩm sinh, dễ đồng điệu với vật quỷ dị." },
    { id: "me-vong-tien-dai", name: "Mễ Võng Tiên Đài", special: true, desc: "Đạo đài hư võng ẩn hiện, ẩn chứa cơ duyên lẫn sát cơ." },
    { id: "tam-so-thien-tuong", name: "Tâm Tố Thiên Tượng", special: true, desc: "Tâm cảnh nối liền thiên tượng dị biến." },
    { id: "quy-bi-o-nhiem", name: "Quỷ Bí Ô Nhiễm", special: true, desc: "Mang dấu ấn quỷ bí ô nhiễm ngay từ khởi đầu." }
  ],

  attrLabels: {
    khiHuyet: "Khí Huyết",
    canCot: "Căn Cốt",
    linhLuc: "Linh Lực",
    triTue: "Trí Tuệ",
    sucManh: "Sức Mạnh",
    minhTam: "Minh Tâm",
    tocDo: "Tốc Độ",
    mayMan: "May Mắn"
  },

  namePresets: {
    surnames: [
      "Lâm", "Trần", "Lý", "Chu", "Diệp", "Tống", "Mộ", "Hàn",
      "Lục", "Tạ", "Thẩm", "Cố", "Vân", "Bạch", "Khương", "Đỗ"
    ],
    commonTitles: [
      "Vô Danh Đạo Nhân", "Thanh Phong Tán Nhân", "Vọng Nguyệt Khách",
      "Hành Giả Sương Mù", "Lữ Nhân Hư Võng", "Cô Đăng Đạo Tử",
      "U Minh Lữ Khách", "Thính Vũ Tiên Đồ"
    ],
    byBranch: {
      "luyen-khi": ["Ngự Phong", "Vấn Kiếm", "Minh Khí", "Hành Vân", "Linh Khuyết"],
      "luyen-the": ["Thiết Cốt", "Bất Hoại", "Trấn Nhạc", "Huyết Lô", "Kim Thân"],
      "quy-tu": ["Minh Hồn", "Ám Ảnh", "Dẫn Quỷ", "U Hồn", "Hoàng Tuyền"]
    },
    byRootKeyword: [
      { match: "Quỷ Dị", titles: ["Quỷ Dị Hành Giả", "Vong Hồn Chi Chủ", "Sát Ý Đạo Nhân"] },
      { match: "Ô Nhiễm", titles: ["Uế Khí Lữ Khách", "Tà Ảnh Đạo Đồ", "Trọc Khí Hành Giả"] },
      { match: "Hỏa", titles: ["Xích Diễm Đạo Nhân", "Hỏa Ảnh Tán Nhân"] },
      { match: "Thủy", titles: ["Hàn Thủy Khách", "Thương Hải Lữ Nhân"] },
      { match: "Thổ", titles: ["Hậu Thổ Đạo Tử", "Nham Tích Hành Giả"] },
      { match: "Mộc", titles: ["Thanh Mộc Tán Nhân", "Linh Thảo Khách"] },
      { match: "Kim", titles: ["Canh Kim Kiếm Khách", "Bạch Mang Đạo Nhân"] },
      { match: "Lôi", titles: ["Dẫn Lôi Khách", "Lôi Phạt Đạo Tử"] },
      { match: "Băng", titles: ["Hàn Băng Tán Nhân", "Vạn Cổ Băng Khách"] },
      { match: "Ám", titles: ["U Ám Hành Giả", "Hắc Vụ Lữ Nhân"] },
      { match: "Quang", titles: ["Minh Quang Đạo Nhân", "Hi Quang Lữ Khách"] }
    ]
  }
};
