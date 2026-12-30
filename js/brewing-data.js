/*
 * js/brewing-data.js — Dữ liệu Ủ Linh Tửu, 10 Item mới & Công thức Tửu Đạo (Gói 4.2, ?v=9.14.0)
 * - 10 item mới (2 Men, 4 Linh Tửu, 1 Hủ Tửu Chua, 2 Cuộn Tửu Phương, 1 Khô Thịt Linh Thú)
 *   tự đăng ký vào ITEM_DATA.smAndItems (is_tradeable: true, is_soulbound: false).
 * - 100% herbId trong công thức là ID thật trong repo (resolve qua ALCHEMY_SYSTEM.resolveHerbDef).
 */
(function (global) {
  "use strict";

  var BREWING_ITEMS = [
    // 2 Men rượu (material)
    {
      id: "tuu-khuc-co",
      name: "Tửu Khúc Cổ",
      rarity: "Phàm",
      tag: "Tửu Đạo • Men Rượu",
      isMaterial: true,
      isYeast: true,
      consumable: false,
      stackable: true,
      condText: "Nguyên liệu ủ rượu tại Hầm Rượu",
      canUse: function () { return false; },
      effect: {},
      desc: "Men rượu truyền thống ủ từ gạo lứt và cỏ khô, dùng cho các mẻ linh tửu bậc Phàm–Trung."
    },
    {
      id: "han-mo-khuc",
      name: "Hàn Mộ Khúc",
      rarity: "Trung",
      tag: "Tửu Đạo • Men Âm Hàn",
      isMaterial: true,
      isYeast: true,
      consumable: false,
      stackable: true,
      condText: "Nguyên liệu ủ rượu bậc Linh–Địa",
      canUse: function () { return false; },
      effect: {},
      desc: "Bánh men ủ trong hầm đá ẩm lạnh, thích hợp lên men linh thảo tính hàn và âm sát."
    },
    // 4 Linh tửu / Dị tửu (consumable, isDrink: true -> dùng activeDrinkBuff, KHÔNG cộng pillToxicity)
    {
      id: "thanh-phong-me-tuu",
      name: "Thanh Phong Mễ Tửu",
      rarity: "Hạ",
      tag: "Linh Tửu • Thân Pháp",
      isDrink: true,
      consumable: true,
      stackable: true,
      condText: "Uống nhận buff Linh Tửu (không cộng Đan Độc)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { hpGain: 20, sanityGain: 12 },
      drinkBuff: {
        name: "Thanh Phong Túy",
        durationMs: 20 * 60 * 1000,
        drunkAdd: 18,
        dodgeBonusPct: 0.10,
        moveSpeedPct: 0.08,
        summary: "+10% Né Tránh, +8% Tốc Độ (20p)"
      },
      desc: "Rượu gạo thanh dịu ủ cùng Thanh Tâm Thảo. +20 HP, +12 Minh Tâm & buff Thanh Phong Túy (+10% Né Tránh, +8% Tốc Độ, +18 Túy Ý)."
    },
    {
      id: "xich-hoa-thiet-tuu",
      name: "Xích Hỏa Thiết Tửu",
      rarity: "Trung",
      tag: "Linh Tửu • Chiến Ý",
      isDrink: true,
      consumable: true,
      stackable: true,
      condText: "Uống nhận buff Linh Tửu (không cộng Đan Độc)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { hpGain: 30 },
      drinkBuff: {
        name: "Xích Hỏa Túy",
        durationMs: 25 * 60 * 1000,
        drunkAdd: 25,
        atkPct: 0.14,
        critBonusPct: 0.08,
        summary: "+14% Công, +8% Bạo Kích (25p)"
      },
      desc: "Rượu nồng cay ủ từ Xích Dương Thảo. +30 HP & buff Xích Hỏa Túy (+14% Công, +8% Bạo Kích, +25 Túy Ý)."
    },
    {
      id: "thanh-tam-vong-uu-tuu",
      name: "Thanh Tâm Vong Ưu Tửu",
      rarity: "Linh",
      tag: "Linh Tửu • Tĩnh Thần",
      isDrink: true,
      consumable: true,
      stackable: true,
      condText: "Uống nhận buff Linh Tửu (không cộng Đan Độc)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { sanityGain: 35, ghost: -10 },
      drinkBuff: {
        name: "Vong Ưu Túy",
        durationMs: 30 * 60 * 1000,
        drunkAdd: 22,
        qiRatePct: 0.20,
        sanitySavePct: 0.20,
        summary: "+20% Tốc Độ Tụ Khí, -20% hao Minh Tâm (30p)"
      },
      desc: "Linh tửu trong vắt ủ từ Huyết Linh Chi. +35 Minh Tâm, -10 Quỷ Hóa & buff Vong Ưu Túy (+20% Tụ Khí, +22 Túy Ý)."
    },
    {
      id: "quy-dien-me-hon-tuu",
      name: "Quỷ Diện Mê Hồn Tửu",
      rarity: "Địa",
      tag: "Dị Tửu • Mê Hồn",
      isDrink: true,
      consumable: true,
      stackable: true,
      condText: "Uống nhận buff Dị Tửu (không cộng Đan Độc)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { shieldGain: 55, ghost: 8 },
      drinkBuff: {
        name: "Quỷ Diện Túy",
        durationMs: 35 * 60 * 1000,
        drunkAdd: 35,
        atkPct: 0.22,
        defPct: 0.12,
        summary: "+22% Công, +12% Thủ (35p)"
      },
      desc: "Dị tửu sương lục ủ từ Quỷ Diện Hoa & Hàn Mộ Khúc. +55 Khiên, +8 Quỷ Hóa & buff Quỷ Diện Túy (+22% Công, +12% Thủ, +35 Túy Ý)."
    },
    // 1 Rượu hỏng / phụ phẩm
    {
      id: "hu-tuu-chua",
      name: "Hủ Tửu Chua",
      rarity: "Phàm",
      tag: "Tửu Đạo • Phế Phẩm",
      isDrink: true,
      consumable: true,
      stackable: true,
      condText: "Rượu ủ quá hạn (bán lại được ở Tửu Lâu)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { sanityLoss: 5 },
      drinkBuff: {
        name: "Men Chua",
        durationMs: 5 * 60 * 1000,
        drunkAdd: 12,
        atkPct: -0.05,
        summary: "-5% Công (5p, rượu hỏng)"
      },
      desc: "Mẻ rượu bị quá hạn hoặc lên men hỏng, vị chua gắt. Có thể thanh lý giá rẻ tại Tửu Lâu."
    },
    // 2 Cuộn Tửu Phương giao dịch được
    {
      id: "tuu-phuong-xich-hoa",
      name: "Tửu Phương: Xích Hỏa Thiết Tửu",
      rarity: "Trung",
      tag: "Tửu Phương • Cổ Phương",
      isBrewScroll: true,
      brewRecipeId: "brew-xich-hoa",
      consumable: true,
      stackable: true,
      condText: "Dùng để lĩnh hội Tửu Phương (bản dư giao dịch được)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: {},
      desc: "Ghi chép tỷ lệ ủ Xích Dương Thảo với Tửu Khúc Cổ. Dùng để mở công thức Xích Hỏa Thiết Tửu trong Hầm Rượu."
    },
    {
      id: "tuu-phuong-quy-dien",
      name: "Tửu Phương: Quỷ Diện Mê Hồn Tửu",
      rarity: "Địa",
      tag: "Tửu Phương • Cổ Phương",
      isBrewScroll: true,
      brewRecipeId: "brew-quy-dien",
      consumable: true,
      stackable: true,
      condText: "Dùng để lĩnh hội Tửu Phương (bản dư giao dịch được)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: {},
      desc: "Bí phương âm hàn ủ Quỷ Diện Hoa với Hàn Mộ Khúc. Dùng để mở công thức Quỷ Diện Mê Hồn Tửu trong Hầm Rượu."
    },
    // 1 Món nhậu / đồ ăn mang đi
    {
      id: "kho-thit-linh-thu",
      name: "Khô Thịt Linh Thú",
      rarity: "Phàm",
      tag: "Ẩm Thực • Tửu Lâu",
      isFood: true,
      consumable: true,
      stackable: true,
      condText: "Ăn hồi HP & Minh Tâm (không cộng Đan Độc)",
      canUse: function (st) { return Boolean(st && !st.isDead); },
      effect: { hpGain: 35, sanityGain: 10 },
      desc: "Thịt linh thú tẩm muối tiêu hun khói tại Tửu Lâu. Hồi +35 HP & +10 Minh Tâm, không gây Đan Độc."
    }
  ];

  // 4 Công thức Ủ Linh Tửu (15–45 phút thực tế để dễ test Beta 2)
  var BREW_RECIPES = Object.freeze([
    Object.freeze({
      id: "brew-thanh-phong",
      name: "Thanh Phong Mễ Tửu",
      outputId: "thanh-phong-me-tuu",
      yeastId: "tuu-khuc-co",
      herbId: "herb-thanh-tam-thao",
      durationMs: 15 * 60 * 1000,
      overfermentMs: 24 * 60 * 60 * 1000,
      xpGain: 18,
      unlockedByDefault: true,
      desc: "1 Tửu Khúc Cổ + 1 Thanh Tâm Thảo (15 phút thực)."
    }),
    Object.freeze({
      id: "brew-xich-hoa",
      name: "Xích Hỏa Thiết Tửu",
      outputId: "xich-hoa-thiet-tuu",
      yeastId: "tuu-khuc-co",
      herbId: "phu-duoc-xich-duong-thao",
      durationMs: 25 * 60 * 1000,
      overfermentMs: 24 * 60 * 60 * 1000,
      xpGain: 28,
      unlockedByDefault: false,
      scrollId: "tuu-phuong-xich-hoa",
      desc: "1 Tửu Khúc Cổ + 1 Xích Dương Thảo (25 phút thực, cần Tửu Phương)."
    }),
    Object.freeze({
      id: "brew-vong-uu",
      name: "Thanh Tâm Vong Ưu Tửu",
      outputId: "thanh-tam-vong-uu-tuu",
      yeastId: "han-mo-khuc",
      herbId: "herb-huyet-linh-chi",
      durationMs: 35 * 60 * 1000,
      overfermentMs: 36 * 60 * 60 * 1000,
      xpGain: 42,
      unlockedByDefault: true,
      minBrewLevel: 2,
      desc: "1 Hàn Mộ Khúc + 1 Huyết Linh Chi (35 phút thực, Tửu Đạo Lv.2+)."
    }),
    Object.freeze({
      id: "brew-quy-dien",
      name: "Quỷ Diện Mê Hồn Tửu",
      outputId: "quy-dien-me-hon-tuu",
      yeastId: "han-mo-khuc",
      herbId: "herb-quy-dien-hoa",
      durationMs: 45 * 60 * 1000,
      overfermentMs: 48 * 60 * 60 * 1000,
      xpGain: 60,
      unlockedByDefault: false,
      scrollId: "tuu-phuong-quy-dien",
      minBrewLevel: 3,
      desc: "1 Hàn Mộ Khúc + 1 Quỷ Diện Hoa (45 phút thực, Tửu Đạo Lv.3+ & cần Tửu Phương)."
    })
  ]);

  // Gian hàng Kho Rượu Quán (Tửu Lâu) — xoay vòng/dailyCap, giá trong [min..max]
  var TAVERN_WINE_SHOP = Object.freeze([
    Object.freeze({ id: "tuu-khuc-co", price: 32, dailyCap: 5 }),
    Object.freeze({ id: "han-mo-khuc", price: 120, dailyCap: 3 }),
    Object.freeze({ id: "kho-thit-linh-thu", price: 30, dailyCap: 5 }),
    Object.freeze({ id: "thanh-phong-me-tuu", price: 68, dailyCap: 3 }),
    Object.freeze({ id: "tuu-phuong-xich-hoa", price: 125, dailyCap: 1 }),
    Object.freeze({ id: "tuu-phuong-quy-dien", price: 540, dailyCap: 1 })
  ]);

  // === HỆ PHẨM CẤP RƯỢU TRƯỜNG NIÊN (v9.14.1) ===
  // pham nền + 8 đại bậc × 4 tiểu phẩm (step = 1..32, tối đa 168h = 7 ngày thực)
  var BREW_SUB_GRADES = Object.freeze(["Chuẩn", "Hạ", "Trung", "Thượng"]);
  var MAX_AGE_HOURS = 168;

  var BREW_REALM_TIERS = Object.freeze([
    Object.freeze({ id: "pham", label: "Phàm Tửu", shortLabel: "Phàm", order: 0, minHousingTier: 0, minBrewLevel: 1, requireSpecialized: false, hours: Object.freeze([0, 0, 0, 0]), stepOffset: 0 }),
    Object.freeze({ id: "linh", label: "Linh Tửu", shortLabel: "Linh", order: 1, minHousingTier: 1, minBrewLevel: 1, requireSpecialized: false, hours: Object.freeze([1, 1.5, 2, 3]), stepOffset: 1 }),
    Object.freeze({ id: "chi", label: "Chí Tửu", shortLabel: "Chí", order: 2, minHousingTier: 2, minBrewLevel: 1, requireSpecialized: false, hours: Object.freeze([4, 5.5, 7, 9]), stepOffset: 5 }),
    Object.freeze({ id: "my", label: "Mỹ Tửu", shortLabel: "Mỹ", order: 3, minHousingTier: 3, minBrewLevel: 1, requireSpecialized: false, hours: Object.freeze([12, 15, 18, 21]), stepOffset: 9 }),
    Object.freeze({ id: "dia", label: "Địa Tửu", shortLabel: "Địa", order: 4, minHousingTier: 3, minBrewLevel: 2, requireSpecialized: false, hours: Object.freeze([24, 30, 36, 42]), stepOffset: 13 }),
    Object.freeze({ id: "huyen", label: "Huyền Tửu", shortLabel: "Huyền", order: 5, minHousingTier: 3, minBrewLevel: 4, requireSpecialized: false, hours: Object.freeze([48, 54, 60, 66]), stepOffset: 17 }),
    Object.freeze({ id: "hoang", label: "Hoàng Tửu", shortLabel: "Hoàng", order: 6, minHousingTier: 4, minBrewLevel: 4, requireSpecialized: false, hours: Object.freeze([72, 78, 84, 90]), stepOffset: 21 }),
    Object.freeze({ id: "thien", label: "Thiên Tửu", shortLabel: "Thiên", order: 7, minHousingTier: 4, minBrewLevel: 5, requireSpecialized: false, hours: Object.freeze([96, 104, 112, 120]), stepOffset: 25 }),
    Object.freeze({ id: "tien", label: "Tiên Tửu", shortLabel: "Tiên", order: 8, minHousingTier: 4, minBrewLevel: 5, requireSpecialized: true, hours: Object.freeze([132, 144, 156, 168]), stepOffset: 29 })
  ]);

  var REALM_TIER_BY_ID = Object.create(null);
  BREW_REALM_TIERS.forEach(function (t) { REALM_TIER_BY_ID[t.id] = t; });

  function getRealmTierDef(tierId) {
    return REALM_TIER_BY_ID[String(tierId || "pham")] || BREW_REALM_TIERS[0];
  }

  function getStepForTierSub(tierId, subIdx) {
    var def = getRealmTierDef(tierId);
    if (!def || def.id === "pham") return 0;
    var p = Math.max(0, Math.min(3, Math.floor(Number(subIdx || 0))));
    return def.stepOffset + p;
  }

  function getQualityMultipliers(tierId, subIdx, diBien) {
    var step = getStepForTierSub(tierId, subIdx);
    var baseBuff = 1 + step * 0.04;
    var buffMult = Number((baseBuff * (diBien ? 1.2 : 1)).toFixed(2));
    var durationMult = Number((1 + step * (1.0 / 32)).toFixed(2));
    var drunkMult = Number(Math.max(0.6, 1 - step * (0.4 / 32)).toFixed(2));
    return { step: step, buffMult: buffMult, durationMult: durationMult, drunkMult: drunkMult };
  }

  function formatQualityLabel(tierId, subIdx, diBien) {
    var def = getRealmTierDef(tierId);
    if (!def || def.id === "pham") {
      return diBien ? "Phàm Tửu · Dị Biến" : "Phàm Tửu";
    }
    var p = Math.max(0, Math.min(3, Math.floor(Number(subIdx || 0))));
    var sub = BREW_SUB_GRADES[p] || "Chuẩn";
    return def.label + " · " + sub + (diBien ? " [Dị Biến]" : "");
  }

  // Cấu hình Thúc Ủ tại Bếp Chưng Cất (ham-ruou-in)
  var BOOST_CONFIG = Object.freeze({
    dailyCapTotal: 3,
    dailyCapPerVat: 1,
    stepJumpRatio: 0.25,
    minBonusHours: 0.5,
    maxBonusHours: 6,
    costOptions: Object.freeze([
      Object.freeze({ id: "boost-lt", label: "35 Linh Thạch", costLt: 35, itemId: null, ratio: 0.22 }),
      Object.freeze({ id: "boost-khuc-co", label: "1 Tửu Khúc Cổ", costLt: 0, itemId: "tuu-khuc-co", ratio: 0.25 }),
      Object.freeze({ id: "boost-han-mo", label: "1 Hàn Mộ Khúc", costLt: 0, itemId: "han-mo-khuc", ratio: 0.35 })
    ])
  });

  // Cấu hình Đơn Thu Mua Khách Quý (tuu-lau-in, 1 đơn tất định / dayKey)
  var VIP_ORDER_CONFIG = Object.freeze({
    dailyCap: 1,
    affinityGain: 5,
    eligibleItemIds: Object.freeze(["thanh-phong-me-tuu", "xich-hoa-thiet-tuu", "thanh-tam-vong-uu-tuu", "quy-dien-me-hon-tuu"]),
    rewardMultByTierOrder: Object.freeze([1.0, 1.35, 1.65, 2.0, 2.4, 2.8, 3.2, 3.7, 4.3]),
    rareRumors: Object.freeze([
      "Khách quý ghé tai thì thầm: Ở vòng ngoài d ≥ 4 hướng Tây Bắc khi Sương Đục nổi lên, Hồn Ảnh Chi thường mọc sát bia nứt và ít bị Linh Dị để mắt.",
      "Khách quý tiết lộ: Khi Suy Tàn vượt 50%, Quỷ Diện Hoa ở U Minh Cổ Trạch nở rộ — mang theo Tàng Khí Ẩn Tức Đan sẽ tránh được Hộ Dược Linh Dị.",
      "Khách quý dặn nhỏ: Hầm Rượu bậc Tiểu Viện trở lên ủ qua mốc Địa Tửu khi Suy Tàn cao dễ sinh Dị Biến — uy lực tăng 20% nhưng nên thủ sẵn Thanh Tâm Đan."
    ])
  });

  // Đăng ký tự động 10 item mới vào ITEM_DATA.smAndItems
  var itemDataRef = typeof ITEM_DATA !== "undefined" ? ITEM_DATA : global.ITEM_DATA;
  if (itemDataRef && Array.isArray(itemDataRef.smAndItems)) {
    var existing = new Set(itemDataRef.smAndItems.map(function (x) { return x && x.id; }));
    BREWING_ITEMS.forEach(function (it) {
      if (!existing.has(it.id)) {
        itemDataRef.smAndItems.push(it);
        existing.add(it.id);
      }
    });
  }

  var ITEM_MAP = new Map(BREWING_ITEMS.map(function (x) { return [x.id, x]; }));
  var RECIPE_MAP = new Map(BREW_RECIPES.map(function (x) { return [x.id, x]; }));

  global.BREWING_DATA = Object.freeze({
    version: "9.14.1",
    items: BREWING_ITEMS,
    recipes: BREW_RECIPES,
    tavernWineShop: TAVERN_WINE_SHOP,
    BREW_REALM_TIERS: BREW_REALM_TIERS,
    BREW_SUB_GRADES: BREW_SUB_GRADES,
    MAX_AGE_HOURS: MAX_AGE_HOURS,
    BOOST_CONFIG: BOOST_CONFIG,
    VIP_ORDER_CONFIG: VIP_ORDER_CONFIG,
    getRealmTierDef: getRealmTierDef,
    getStepForTierSub: getStepForTierSub,
    getQualityMultipliers: getQualityMultipliers,
    formatQualityLabel: formatQualityLabel,
    getItemById: function (id) { return id ? ITEM_MAP.get(String(id)) || null : null; },
    getRecipeById: function (id) { return id ? RECIPE_MAP.get(String(id)) || null : null; }
  });
})(typeof window !== "undefined" ? window : globalThis);
