/*
 * js/alchemy-data.js — Danh Mục Lò Luyện Đan (14 Bậc) & Đan Dược (14 Bậc × 3 Dòng) (v2.10.0)
 * Tự động đăng ký vào ITEM_DATA.smAndItems để tương thích Kho Đồ, Dùng Nhanh, Vạn Bảo Lâu & P2P.
 */
(function (global) {
  "use strict";

  const PILL_TIERS = (typeof global.TIER_CONFIG !== "undefined" && Array.isArray(global.TIER_CONFIG.pill))
    ? global.TIER_CONFIG.pill
    : [
        "Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên",
        "Tiên", "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh", "Siêu Thoát"
      ];

  // 14 Lò Luyện Đan (Phàm → Siêu Thoát)
  // Phàm → Thượng: mua ở Thương Hội NPC (tỷ lệ nhỏ 4% ra Linh)
  // Linh → Địa: Cơ duyên / Boss tầng trung-cao / Tự chế cực ác
  // Thiên → Siêu Thoát: Cơ duyên / Boss cao tầng (TỐI ĐA DROP 2 LẦN MỖI LÒ) / Tự chế nguyên liệu cực ác
  const FURNACE_SPECS = [
    ["Thổ Đỉnh Luyện Đan", 1, 0.04, 0.03, 0.02, "Lò đất nung thô sơ của dược đồng, luyện được đan bậc thấp."],
    ["Thanh Đồng Đan Lô", 2, 0.08, 0.06, 0.04, "Đỉnh đồng xanh dẫn nhiệt đều, phổ biến ở phường thị tu tiên."],
    ["Xích Thiết Huyền Đỉnh", 3, 0.12, 0.09, 0.06, "Đúc từ xích thiết tinh luyện, chịu được hỏa hầu trung cấp."],
    ["Bạch Ngọc Tụ Linh Lô", 4, 0.16, 0.12, 0.08, "Thân lò khắc trận tụ linh, cực phẩm trong hàng lò thương hội."],
    ["Thanh Mộc Linh Viêm Đỉnh", 5, 0.20, 0.15, 0.10, "Linh đỉnh hiếm thấy, ẩn chứa mộc linh sinh cơ giúp dưỡng đan."],
    ["Địa Tâm Huyền Thiết Lô", 6, 0.24, 0.18, 0.13, "Rèn từ địa tâm thiết, áp chế cuồng bạo của đan dược cao phẩm."],
    ["Thiên Cương Cửu Long Đỉnh", 7, 0.28, 0.22, 0.16, "Cửu long cuốn đỉnh, thiên phẩm hi hữu — mỗi đời chỉ hiện tối đa 2 lần."],
    ["Thái Ất Tiên Khí Đan Lô", 8, 0.32, 0.25, 0.19, "Tiên đỉnh nhiễm đạo vận, mở nắp tỏa tường quang thành đan."],
    ["Càn Khôn Thánh Đan Lô", 9, 0.36, 0.28, 0.22, "Thánh khí cổ xưa có thể dung luyện cả linh khí thiên địa."],
    ["Chu Tước Thần Hỏa Đỉnh", 10, 0.40, 0.31, 0.25, "Ẩn chứa tàn hồn thần hỏa Chu Tước, tịnh hóa đan độc tự nhiên."],
    ["Hư Võng Thiên Đế Đỉnh", 11, 0.44, 0.34, 0.28, "Đế đỉnh trấn áp tà dị, luyện được cả đan dược chạm ngưỡng Đế."],
    ["Tế Đạo Huyết Hồn Lô", 12, 0.48, 0.37, 0.31, "Tế đạo thần đỉnh, mượn quy tắc hư vô nghịch chuyển đan kiếp."],
    ["Trường Sinh Tạo Hóa Đỉnh", 13, 0.52, 0.40, 0.35, "Ẩn chứa tạo hóa trường sinh, giữ trọn dược tính tiên dược cổ đại."],
    ["Siêu Thoát Hỗn Nguyên Đỉnh", 13, 0.58, 0.45, 0.40, "Đỉnh tối thượng vượt khỏi Hư Võng, một lò thành đan siêu thoát."]
  ];

  // Nguyên liệu cực ác để Tự Chế Lò (từ Linh phẩm trở lên)
  const EVIL_FURNACE_MATS = [
    null, null, null, null,
    { minFloor: 4, reqNormal: 4, reqSpecialIds: ["mat-nhan-can-thao"], linhThach: 450, ghostCost: 14, mutCost: 12, hpCostPct: 0.12 },
    { minFloor: 5, reqNormal: 5, reqSpecialIds: ["mat-dia-long-le"], linhThach: 900, ghostCost: 18, mutCost: 16, hpCostPct: 0.15 },
    { minFloor: 6, reqNormal: 6, reqSpecialIds: ["mat-tran-ma-thuy", "mat-cuc-am-hon"], linhThach: 1800, ghostCost: 22, mutCost: 20, hpCostPct: 0.18 },
    { minFloor: 7, reqNormal: 7, reqSpecialIds: ["mat-thien-chi-tinh", "mat-thien-loi-dich"], linhThach: 3400, ghostCost: 26, mutCost: 24, hpCostPct: 0.22 },
    { minFloor: 7, reqNormal: 8, reqSpecialIds: ["mat-hu-vong-hach", "mat-me-vong-tinh"], linhThach: 6000, ghostCost: 30, mutCost: 28, hpCostPct: 0.25 },
    { minFloor: 8, reqNormal: 9, reqSpecialIds: ["mat-hu-vong-hach", "mat-cuc-am-hon", "mat-an-ky-vuc-chu"], linhThach: 10500, ghostCost: 35, mutCost: 32, hpCostPct: 0.28 },
    { minFloor: 8, reqNormal: 10, reqSpecialIds: ["mat-hu-vong-hach", "mat-thien-loi-dich", "mat-an-ky-vuc-chu"], linhThach: 18000, ghostCost: 40, mutCost: 38, hpCostPct: 0.32 },
    { minFloor: 9, reqNormal: 11, reqSpecialIds: ["mat-hu-vong-hach", "mat-me-vong-tinh", "mat-an-ky-vuc-chu"], linhThach: 30000, ghostCost: 45, mutCost: 42, hpCostPct: 0.35 },
    { minFloor: 9, reqNormal: 12, reqSpecialIds: ["mat-hu-vong-hach", "mat-thien-chi-tinh", "mat-an-ky-vuc-chu"], linhThach: 50000, ghostCost: 50, mutCost: 46, hpCostPct: 0.38 },
    { minFloor: 9, reqNormal: 14, reqSpecialIds: ["mat-hu-vong-hach", "mat-me-vong-tinh", "mat-thien-loi-dich", "mat-an-ky-vuc-chu"], linhThach: 85000, ghostCost: 58, mutCost: 55, hpCostPct: 0.42 }
  ];

  // v3.1.2: Bảng cấu hình Data-Driven nguồn rơi & Shop NPC cho toàn bộ nguyên liệu Đúc Lò
  // Nhóm basic (Sơ cấp): Quái Thường 12–18% + Shop NPC
  // Nhóm mid (Trung cấp): Tinh Anh 20–28% + Boss Thường 40%
  // Nhóm rare (Hiếm / Lõi Lò cao cấp): CHỈ Boss Thường 25–35% + Boss Ẩn 70–90%, KHÔNG bán Shop NPC
  const FURNACE_MATERIAL_DROP_CONFIG = Object.freeze({
    groups: Object.freeze({
      basic: Object.freeze({ id: "basic", label: "Sơ cấp", shopAllowed: true }),
      mid:   Object.freeze({ id: "mid",   label: "Trung cấp", shopAllowed: false }),
      rare:  Object.freeze({ id: "rare",  label: "Hiếm / Lõi Lò cao cấp", shopAllowed: false })
    }),
    materials: Object.freeze({
      "mat-nhan-can-thao": Object.freeze({
        id: "mat-nhan-can-thao",
        group: "basic",
        minFloor: 3,
        shopAvailable: true,
        shopPrice: 280,
        dropRates: Object.freeze({ normal: 0.16, elite: 0.18, boss: 0.22, hiddenBoss: 0.25 }),
        sourceHint: "Quái Thường T3+ (16%) · Thương Hội NPC"
      }),
      "mat-dia-long-le": Object.freeze({
        id: "mat-dia-long-le",
        group: "basic",
        minFloor: 4,
        shopAvailable: true,
        shopPrice: 340,
        dropRates: Object.freeze({ normal: 0.14, elite: 0.18, boss: 0.22, hiddenBoss: 0.25 }),
        sourceHint: "Quái Thường T4+ (14%) · Thương Hội NPC"
      }),
      "mat-tran-ma-thuy": Object.freeze({
        id: "mat-tran-ma-thuy",
        group: "mid",
        minFloor: 5,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0.24, boss: 0.40, hiddenBoss: 0.45 }),
        sourceHint: "Tinh Anh T5+ (24%) · Boss Thường (40%) · Chế Đồ"
      }),
      "mat-cuc-am-hon": Object.freeze({
        id: "mat-cuc-am-hon",
        group: "mid",
        minFloor: 5,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0.22, boss: 0.40, hiddenBoss: 0.45 }),
        sourceHint: "Tinh Anh T5+ (22%) · Boss Thường (40%)"
      }),
      "mat-thien-chi-tinh": Object.freeze({
        id: "mat-thien-chi-tinh",
        group: "mid",
        minFloor: 6,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0.26, boss: 0.40, hiddenBoss: 0.45 }),
        sourceHint: "Tinh Anh T6+ (26%) · Boss Thường (40%)"
      }),
      "mat-thien-loi-dich": Object.freeze({
        id: "mat-thien-loi-dich",
        group: "mid",
        minFloor: 6,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0.22, boss: 0.40, hiddenBoss: 0.45 }),
        sourceHint: "Tinh Anh T6+ (22%) · Boss Thường (40%) · Lôi Vũ"
      }),
      "mat-hu-vong-hach": Object.freeze({
        id: "mat-hu-vong-hach",
        group: "rare",
        minFloor: 7,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0, boss: 0.30, hiddenBoss: 0.80 }),
        sourceHint: "Boss Thường T7+ (30%) · Boss Ẩn (80%) · Không bán NPC"
      }),
      "mat-me-vong-tinh": Object.freeze({
        id: "mat-me-vong-tinh",
        group: "rare",
        minFloor: 7,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0, boss: 0.28, hiddenBoss: 0.75 }),
        sourceHint: "Boss Thường T7+ (28%) · Boss Ẩn (75%) · Không bán NPC"
      }),
      "mat-an-ky-vuc-chu": Object.freeze({
        id: "mat-an-ky-vuc-chu",
        group: "rare",
        minFloor: 7,
        shopAvailable: false,
        shopPrice: null,
        dropRates: Object.freeze({ normal: 0, elite: 0, boss: 0.32, hiddenBoss: 0.85 }),
        sourceHint: "Boss Thường T7+ (32%) · Boss Ẩn / Thủ Vực (85%) · Không bán NPC"
      })
    })
  });

  // v3.1.2: Bảng trần phẩm cấp Lò theo Tầng (chống nhầm tên cảnh giới Bất Hủ T9 Thể Tu với phẩm Lò cao hơn)
  // T9 (vd: Bất Hủ nhánh Thể Tu) mở trần tối đa Phẩm Tế Đạo (tierIndex 11, Bậc 12)
  const FURNACE_GRADE_CAP_CONFIG = Object.freeze({
    floorToMaxTierIndex: Object.freeze({
      1: 3,  // Tầng 1 -> tối đa Thượng (Bậc 4)
      2: 4,  // Tầng 2 -> tối đa Linh (Bậc 5)
      3: 5,  // Tầng 3 -> tối đa Địa (Bậc 6)
      4: 6,  // Tầng 4 -> tối đa Thiên (Bậc 7)
      5: 7,  // Tầng 5 -> tối đa Tiên (Bậc 8)
      6: 8,  // Tầng 6 -> tối đa Thánh (Bậc 9)
      7: 9,  // Tầng 7 -> tối đa Thần (Bậc 10)
      8: 10, // Tầng 8 -> tối đa Đế (Bậc 11)
      9: 11  // Tầng 9 (vd: Bất Hủ Thể Tu) -> tối đa Tế Đạo (Bậc 12)
    }),
    tierUnlockFloor: Object.freeze([
      1, 1, 1, 1, // Phàm(1), Hạ(2), Trung(3), Thượng(4)
      2,          // Linh(5)
      3,          // Địa(6)
      4,          // Thiên(7)
      5,          // Tiên(8)
      6,          // Thánh(9)
      7,          // Thần(10)
      8,          // Đế(11)
      9,          // Tế Đạo(12)
      10,         // Trường Sinh(13) — vượt trần T9 hiện hành
      10          // Siêu Thoát(14) — vượt trần T9 hiện hành
    ])
  });

  // 3 Dòng Đan Dược × 14 Bậc = 42 Đan Dược chuẩn
  const PILL_LINES = Object.freeze({
    tuVi: {
      id: "tu-vi",
      name: "Tu Vi Đan",
      icon: "✨",
      tag: "Đan Dược • Tăng Tu Vi",
      names: [
        "Tụ Khí Phàm Đan", "Ngưng Linh Hạ Đan", "Thanh Nguyên Trung Đan", "Bồi Nguyên Thượng Đan",
        "Hóa Linh Linh Đan", "Địa Mạch Tụ Nguyên Đan", "Thiên Nguyên Phá Cảnh Đan", "Thái Ất Tiên Nguyên Đan",
        "Thánh Nguyên Vô Cực Đan", "Thần Cương Ngộ Đạo Đan", "Thiên Đế Đạo Quả Đan", "Tế Đạo Quy Nguyên Đan",
        "Trường Sinh Bất Lão Đan", "Siêu Thoát Hỗn Độn Đan"
      ],
      xpValues: [38, 72, 130, 230, 410, 720, 1250, 2200, 3800, 6500, 11000, 18500, 30000, 52000],
      attrPointsAt: { 9: 1, 10: 1, 11: 2, 12: 2, 13: 3 }
    },
    hoMenh: {
      id: "ho-menh",
      name: "Hộ Mệnh Đan",
      icon: "❤️",
      tag: "Đan Dược • Hồi Huyết Hộ Thể",
      names: [
        "Chỉ Huyết Phàm Hoàn", "Hoạt Huyết Hạ Đan", "Sinh Cơ Trung Đan", "Cửu Hoa Thượng Đan",
        "Hồi Xuân Linh Đan", "Địa Long Tục Cốt Đan", "Thiên Tâm Hộ Mệnh Đan", "Tiên Lộ Hoàn Hồn Đan",
        "Thánh Thể Tái Tạo Đan", "Thần Huyết Bất Hoại Đan", "Đế Huyết Hồi Sinh Đan", "Tế Đạo Niết Bàn Đan",
        "Trường Sinh Tạo Hóa Đan", "Siêu Thoát Bất Tử Đan"
      ],
      hpGain: [26, 42, 68, 105, 160, 230, 320, 430, 560, 720, 920, 1150, 1450, 1900],
      hpPct: [0.06, 0.08, 0.10, 0.13, 0.16, 0.20, 0.24, 0.28, 0.33, 0.38, 0.45, 0.52, 0.62, 0.80],
      shield: [0, 0, 12, 22, 36, 55, 80, 115, 155, 210, 280, 360, 480, 680]
    },
    tinhHon: {
      id: "tinh-hon",
      name: "Tịnh Hồn Đan",
      icon: "✦",
      tag: "Đan Dược • Tẩy Ô Nhiễm",
      names: [
        "An Thần Phàm Hoàn", "Thanh Tâm Hạ Đan", "Tịnh Ý Trung Đan", "Định Hồn Thượng Đan",
        "Băng Tâm Linh Đan", "Địa Tịnh Trấn Sát Đan", "Thiên Thanh Phá Vọng Đan", "Tiên Tâm Tẩy Trần Đan",
        "Thánh Quang Tịnh Thế Đan", "Thần Thức Trấn Ma Đan", "Đế Ấn Khu Tà Đan", "Tế Đạo Tịnh Nguyên Đan",
        "Trường Sinh Minh Kính Đan", "Siêu Thoát Vô Cấu Đan"
      ],
      sanity: [14, 20, 28, 38, 50, 64, 80, 98, 120, 145, 175, 210, 260, 340],
      cleanseGhost: [10, 14, 18, 23, 28, 34, 40, 47, 55, 64, 74, 84, 92, 100],
      cleanseMut: [8, 11, 15, 19, 24, 29, 35, 42, 50, 58, 68, 78, 88, 100],
      decayReduce: [0, 0, 0, 0, 0, 0, 1, 1.5, 2, 3, 4, 5, 7, 10]
    }
  });

  function tierKeyOf(tierName, idx) {
    if (typeof global.TIER_CONFIG !== "undefined") {
      return global.TIER_CONFIG.getTierDef(tierName).key || `t${idx}`;
    }
    return `t${idx}`;
  }

  function buildFurnaces() {
    return PILL_TIERS.map((tierName, idx) => {
      const spec = FURNACE_SPECS[idx];
      const key = tierKeyOf(tierName, idx);
      const id = `lo-luyen-dan-${key}`;
      const isLimitedDrop = idx >= 6; // Thiên phẩm trở lên chỉ drop tối đa 2 lần
      const shopAvailable = idx <= 3; // Phàm → Thượng mua ở chợ (Linh có tỷ lệ rất nhỏ 4%)
      const shopRare = idx === 4;
      const origin = shopAvailable
        ? "Thương Hội NPC"
        : (shopRare
          ? "Thương Hội (cực hiếm) / Boss T4+ / Đúc Lò"
          : (idx === 5
            ? "Boss T5+ / Cơ Duyên / Đúc Lò Cực Ác"
            : "Boss Cao Tầng (Tối đa 2 lần) / Cơ Duyên / Đúc Lò Cực Ác"));

      return {
        id,
        name: spec[0],
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: "Pháp Bảo • Lò Luyện Đan",
        isFurnace: true,
        isMaterial: false,
        consumable: false,
        stackable: true,
        canUse: () => false,
        condText: "Trang bị tại bảng Lò Luyện Đan (tab Động Phủ)",
        maxPillTierIndex: spec[1],
        successBonus: spec[2],
        explodeReduce: spec[3],
        highGradeChance: spec[4],
        desc: `${spec[5]} Luyện tối đa bậc [${PILL_TIERS[spec[1]]}] • +${Math.round(spec[2] * 100)}% thành đan • -${Math.round(spec[3] * 100)}% nổ lò.`,
        shortLore: spec[5],
        isLimitedDrop,
        maxPersonalDrops: isLimitedDrop ? 2 : null,
        shopAvailable,
        shopRare,
        evilCraft: EVIL_FURNACE_MATS[idx] || null,
        origin
      };
    });
  }

  function buildPills() {
    const list = [];
    PILL_TIERS.forEach((tierName, idx) => {
      const key = tierKeyOf(tierName, idx);

      // 1. Tu Vi Đan
      const tv = PILL_LINES.tuVi;
      const xpVal = tv.xpValues[idx];
      const attrPts = tv.attrPointsAt[idx] || 0;
      list.push({
        id: `dan-tuvi-${key}`,
        name: tv.names[idx],
        line: "tuVi",
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: tv.tag,
        isPill: true,
        consumable: true,
        stackable: true,
        condText: "Dùng bất kỳ lúc nào",
        canUse: (state) => Boolean(state && !state.isDead),
        effect: {
          xpGain: xpVal,
          freeAttrPoints: attrPts
        },
        desc: `Hấp thu tinh hoa linh dược: +${xpVal.toLocaleString("vi-VN")} Tu Vi${attrPts > 0 ? `, +${attrPts} Điểm Thuộc Tính` : ""}.`,
        origin: "Lò Luyện Đan"
      });

      // 2. Hộ Mệnh Đan
      const hm = PILL_LINES.hoMenh;
      const hpG = hm.hpGain[idx];
      const hpP = hm.hpPct[idx];
      const shG = hm.shield[idx];
      const orgHeal = idx >= 4 ? Math.min(40, 6 + (idx - 4) * 4) : 0;
      list.push({
        id: `dan-homenh-${key}`,
        name: hm.names[idx],
        line: "hoMenh",
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: hm.tag,
        isPill: true,
        consumable: true,
        stackable: true,
        condText: "Dùng bất kỳ lúc nào",
        canUse: (state) => Boolean(state && !state.isDead),
        effect: {
          hpGain: hpG,
          hpGainPct: hpP,
          shieldGain: shG,
          organHeal: orgHeal
        },
        desc: `Hồi +${hpG} & +${Math.round(hpP * 100)}% Khí Huyết${shG > 0 ? `, tạo Khiên +${shG}` : ""}${orgHeal > 0 ? `, chữa Ngũ Tạng (${orgHeal})` : ""}.`,
        origin: "Lò Luyện Đan"
      });

      // 3. Tịnh Hồn Đan
      const th = PILL_LINES.tinhHon;
      const sanG = th.sanity[idx];
      const gClean = th.cleanseGhost[idx];
      const mClean = th.cleanseMut[idx];
      const decRed = th.decayReduce[idx];
      list.push({
        id: `dan-tinhhon-${key}`,
        name: th.names[idx],
        line: "tinhHon",
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: th.tag,
        isPill: true,
        consumable: true,
        stackable: true,
        condText: "Dùng bất kỳ lúc nào",
        canUse: (state) => Boolean(state && !state.isDead),
        effect: {
          sanityGain: sanG,
          ghost: -gClean,
          mut: -mClean,
          worldDecayReduce: decRed
        },
        desc: `Hồi +${sanG} Minh Tâm, tẩy -${gClean} Quỷ Hóa & -${mClean} Dị Hóa${decRed > 0 ? `, giảm -${decRed}% Suy Tàn Thế Giới` : ""}.`,
        origin: "Lò Luyện Đan"
      });
    });
    return list;
  }

  // 12 Đan Đặc Dụng / Dị Đan (Gói 3.1 — mảng riêng, KHÔNG chèn vào PILL_LINES 3×14)
  const SPECIAL_PILL_SPECS = [
    {
      id: "dan-phe-tap-duoc",
      name: "Phế Đan Hỗn Tạp",
      rarity: "Phàm",
      tag: "Dị Đan • Phế Phẩm",
      effect: { hpGain: 12, sanityLoss: 6, ghost: 4, mut: 4 },
      alchemyV2Pending: false,
      desc: "Viên đan xám xịt kết tụ tạp chất sau mẻ luyện lỗi. Hồi +12 HP nhưng -6 Minh Tâm, +4 Quỷ Hóa & +4 Dị Hóa."
    },
    {
      id: "dan-thanh-doc-ha",
      name: "Tẩy Độc Thảo Hoàn",
      rarity: "Hạ",
      tag: "Đan Đặc Dụng • Giải Độc",
      effect: { sanityGain: 16, mut: -14, ghost: -8 },
      alchemyV2Pending: false,
      desc: "Đan thảo mộc tính hàn nhẹ. Hồi +16 Minh Tâm, tẩy -14 Dị Hóa & -8 Quỷ Hóa."
    },
    {
      id: "dan-thanh-doc-linh",
      name: "Băng Tâm Giải Độc Đan",
      rarity: "Linh",
      tag: "Đan Đặc Dụng • Giải Độc",
      effect: { sanityGain: 42, mut: -32, ghost: -20, organHeal: 8 },
      alchemyV2Pending: false,
      desc: "Đan linh phẩm tinh luyện từ hàn thảo. Hồi +42 Minh Tâm, tẩy -32 Dị Hóa, -20 Quỷ Hóa & dưỡng Ngũ Tạng +8%."
    },
    {
      id: "dan-pha-canh-truc-co",
      name: "Trúc Cơ Phá Chướng Đan",
      rarity: "Trung",
      tag: "Đan Đặc Dụng • Phá Cảnh",
      effect: { xpGain: 180, sanityGain: 18 },
      alchemyV2Pending: false,
      desc: "Đan trợ cảnh Trúc Cơ: +180 Tu Vi, +18 Minh Tâm & +12% tỷ lệ Đột Phá trong 3 lượt."
    },
    {
      id: "dan-pha-canh-kim-dan",
      name: "Ngưng Đan Phá Cảnh Đan",
      rarity: "Linh",
      tag: "Đan Đặc Dụng • Phá Cảnh",
      effect: { xpGain: 520, sanityGain: 32 },
      alchemyV2Pending: false,
      desc: "Đan trợ cảnh Kim Đan: +520 Tu Vi, +32 Minh Tâm & +18% tỷ lệ Đột Phá trong 4 lượt."
    },
    {
      id: "dan-pha-canh-nguyen-anh",
      name: "Toái Đan Hóa Anh Đan",
      rarity: "Địa",
      tag: "Đan Đặc Dụng • Phá Cảnh",
      effect: { xpGain: 980, sanityGain: 48, dmgReducePct: 0.15, dmgReduceHits: 2 },
      alchemyV2Pending: false,
      desc: "Đan trợ cảnh Nguyên Anh: +980 Tu Vi, +48 Minh Tâm, giảm 15% ST nhận (2 đòn) & +25% tỷ lệ Đột Phá trong 5 lượt."
    },
    {
      id: "dan-di-bao-nguyen",
      name: "Bạo Nguyên Huyết Đan",
      rarity: "Thượng",
      tag: "Dị Đan • Bạo Phát",
      effect: { nextAtkBonus: 0.45, hpLossPct: 0.12, mut: 8 },
      alchemyV2Pending: false,
      desc: "Đốt 12% HP hiện tại & +8 Dị Hóa để tăng +45% sát thương đòn đánh kế tiếp."
    },
    {
      id: "dan-di-tang-khi",
      name: "Tàng Khí Ẩn Tức Đan",
      rarity: "Trung",
      tag: "Dị Đan • Ẩn Tức",
      effect: { shieldGain: 45, sanityGain: 20 },
      alchemyV2Pending: false,
      desc: "Thu liễm khí tức: +45 Khiên tạm, +20 Minh Tâm & kích hoạt Ẩn Tức trên bản đồ 90s (+25% lách quái)."
    },
    {
      id: "dan-di-am-sat-quy",
      name: "Âm Sát Quỷ Hoàn",
      rarity: "Linh",
      tag: "Dị Đan • Âm Sát",
      effect: { nextAtkBonus: 0.55, shieldGain: 60, ghost: 14, sanityLoss: 10 },
      alchemyV2Pending: false,
      desc: "Ngưng tụ âm sát: +55% Công đòn kế & +60 Khiên, nhưng +14 Quỷ Hóa & -10 Minh Tâm."
    },
    {
      id: "dan-di-ho-tang",
      name: "Ngũ Tạng Bổ Khí Cao",
      rarity: "Thượng",
      tag: "Đan Đặc Dụng • Hộ Tạng",
      effect: { organHeal: 24, hpGain: 110, sanityGain: 18 },
      alchemyV2Pending: false,
      desc: "Cao dược ôn nhuận dưỡng tạng phủ: hồi Ngũ Tạng +24%, +110 HP & +18 Minh Tâm."
    },
    {
      id: "dan-di-tu-tinh-thien",
      name: "Tịnh Giới Hộ Đạo Đan",
      rarity: "Thiên",
      tag: "Đan Đặc Dụng • Tịnh Thế",
      effect: { sanityGain: 90, ghost: -38, mut: -32, worldDecayReduce: 1.5, dmgReducePct: 0.25, dmgReduceHits: 3 },
      alchemyV2Pending: false,
      desc: "Thiên phẩm tịnh giới: +90 Minh Tâm, tẩy -38 Quỷ Hóa & -32 Dị Hóa, giảm -1.5% Suy Tàn, hộ đạo -25% ST (3 đòn)."
    },
    {
      id: "dan-di-doc-bien",
      name: "Độc Biến Nghịch Cốt Đan",
      rarity: "Địa",
      tag: "Dị Đan • Độc Biến",
      effect: { nextAtkBonus: 0.65, hpGainPct: 0.18, mut: 18, sanityLoss: 14 },
      alchemyV2Pending: false,
      desc: "Lấy độc kích cốt: +65% Công đòn kế, hồi 18% HP tối đa & buff Nghịch Cốt 5 lượt (+22%..36% Công theo Dị Hóa, +14% Thủ), đổi lại +18 Dị Hóa & -14 Minh Tâm."
    }
  ];

  const SPECIAL_PILLS = SPECIAL_PILL_SPECS.map((sp) => {
    const tierIdx = Math.max(0, PILL_TIERS.indexOf(sp.rarity));
    return {
      id: sp.id,
      name: sp.name,
      line: "special",
      tier: sp.rarity,
      rarity: sp.rarity,
      tierIndex: tierIdx,
      tag: sp.tag,
      isPill: true,
      isSpecialPill: true,
      alchemyV2Pending: Boolean(sp.alchemyV2Pending),
      consumable: true,
      stackable: true,
      condText: "Dùng bất kỳ lúc nào",
      canUse: (state) => Boolean(state && !state.isDead),
      effect: Object.assign({}, sp.effect),
      desc: sp.desc,
      origin: "Lò Luyện Đan • Đan Đặc Dụng / Dị Đan"
    };
  });

  // 4 Cuộn Tàn Phương Dị Đan giao dịch được (khớp 100% ID của ALCHEMY_V2_CONFIG.HIDDEN_RECIPES)
  const RECIPE_SCROLL_SPECS = [
    {
      id: "tan-phuong-bang-tam-giai-doc",
      name: "Tàn Phương: Băng Tâm Giải Độc Đan",
      rarity: "Linh",
      outputPillId: "dan-thanh-doc-linh",
      desc: "Cuộn cổ phương ghi chép bí quyết phối Chủ Dược [Trung+] + Phụ Dược [hàn] luyện Băng Tâm Giải Độc Đan. Dùng để lĩnh hội trên Đan Đài v2; bản dư giao dịch được."
    },
    {
      id: "tan-phuong-ngu-tang-bo-khi",
      name: "Tàn Phương: Ngũ Tạng Bổ Khí Cao",
      rarity: "Thượng",
      outputPillId: "dan-di-ho-tang",
      desc: "Cuộn cổ phương ghi chép bí quyết phối Chủ Dược [Trung+] + Phụ Dược [ôn] luyện Ngũ Tạng Bổ Khí Cao. Dùng để lĩnh hội trên Đan Đài v2; bản dư giao dịch được."
    },
    {
      id: "tan-phuong-tang-khi-an-tuc",
      name: "Tàn Phương: Tàng Khí Ẩn Tức Đan",
      rarity: "Trung",
      outputPillId: "dan-di-tang-khi",
      desc: "Cuộn cổ phương ghi chép bí quyết phối Chủ Dược [Hạ+] + Phụ Dược [âm-sát] luyện Tàng Khí Ẩn Tức Đan. Dùng để lĩnh hội trên Đan Đài v2; bản dư giao dịch được."
    },
    {
      id: "tan-phuong-tinh-gioi-ho-dao",
      name: "Tàn Phương: Tịnh Giới Hộ Đạo Đan",
      rarity: "Thiên",
      outputPillId: "dan-di-tu-tinh-thien",
      desc: "Cuộn cổ phương thiên phẩm phối Chủ Dược [Địa+] + 2 Phụ Dược [hàn + âm-sát] + Dẫn Tễ luyện Tịnh Giới Hộ Đạo Đan. Dùng để lĩnh hội trên Đan Đài v2; bản dư giao dịch được."
    }
  ];

  const RECIPE_SCROLLS = RECIPE_SCROLL_SPECS.map((sc) => ({
    id: sc.id,
    recipeId: sc.id,
    outputPillId: sc.outputPillId,
    name: sc.name,
    rarity: sc.rarity,
    tier: sc.rarity,
    tag: "Tàn Phương • Cổ Phương Đan Đạo",
    isRecipeScroll: true,
    consumable: true,
    stackable: true,
    is_tradeable: true,
    is_soulbound: false,
    condText: "Dùng để lĩnh hội Cổ Phương (bản dư giao dịch được)",
    canUse: (state) => Boolean(state && !state.isDead),
    effect: {},
    desc: sc.desc,
    origin: "Hái Linh Thảo Địa+ / Hộ Dược Linh Dị"
  }));

  const FURNACES = buildFurnaces();
  const PILLS = buildPills();
  const FURNACE_MAP = new Map(FURNACES.map((f) => [f.id, f]));
  const PILL_MAP = new Map([...PILLS, ...SPECIAL_PILLS].map((p) => [p.id, p]));
  const RECIPE_SCROLL_MAP = new Map(RECIPE_SCROLLS.map((s) => [s.id, s]));

  // Tự động đăng ký vào ITEM_DATA.smAndItems để Kho Đồ, Dùng Nhanh, Thương Hội & Vạn Bảo Lâu nhận diện ngay
  const itemDataRef = typeof ITEM_DATA !== "undefined" ? ITEM_DATA : global.ITEM_DATA;
  if (itemDataRef && Array.isArray(itemDataRef.smAndItems)) {
    const existing = new Set(itemDataRef.smAndItems.map((x) => x && x.id));
    // v3.1.2: Gắn trường sourceHint cho mọi nguyên liệu chế Lò đang có trong ITEM_DATA
    itemDataRef.smAndItems.forEach((entry) => {
      if (!entry || !entry.id) return;
      const cfg = FURNACE_MATERIAL_DROP_CONFIG.materials[entry.id];
      if (cfg && !entry.sourceHint) {
        entry.sourceHint = cfg.sourceHint;
      }
    });
    [...FURNACES, ...PILLS, ...SPECIAL_PILLS, ...RECIPE_SCROLLS].forEach((entry) => {
      if (!existing.has(entry.id)) {
        itemDataRef.smAndItems.push(entry);
        existing.add(entry.id);
      }
    });
  }

  const ALCHEMY_DATA = Object.freeze({
    version: "3.1.3",
    tiers: PILL_TIERS,
    pillLines: PILL_LINES,
    furnaces: FURNACES,
    pills: PILLS,
    specialPills: SPECIAL_PILLS,
    recipeScrolls: RECIPE_SCROLLS,
    furnaceMaterialDropConfig: FURNACE_MATERIAL_DROP_CONFIG,
    furnaceGradeCapConfig: FURNACE_GRADE_CAP_CONFIG,
    getFurnaceMaterialInfo: (id) => (id ? FURNACE_MATERIAL_DROP_CONFIG.materials[String(id)] || null : null),
    getShopBasicFurnaceMaterials: () =>
      Object.values(FURNACE_MATERIAL_DROP_CONFIG.materials).filter(
        (m) => m.group === "basic" && m.shopAvailable === true && Number(m.shopPrice) > 0
      ),
    getFurnaceById: (id) => (id ? FURNACE_MAP.get(String(id)) || null : null),
    getPillById: (id) => (id ? PILL_MAP.get(String(id)) || null : null),
    getSpecialPillById: (id) => (id ? SPECIAL_PILLS.find((p) => p.id === String(id)) || null : null),
    getRecipeScrollById: (id) => (id ? RECIPE_SCROLL_MAP.get(String(id)) || null : null),
    getPillByLineAndTier: (lineKey, tierIdx) => {
      const safeIdx = Math.max(0, Math.min(PILL_TIERS.length - 1, Math.floor(Number(tierIdx) || 0)));
      const key = tierKeyOf(PILL_TIERS[safeIdx], safeIdx);
      const prefix = lineKey === "hoMenh" ? "dan-homenh" : (lineKey === "tinhHon" ? "dan-tinhhon" : "dan-tuvi");
      return PILL_MAP.get(`${prefix}-${key}`) || null;
    }
  });

  global.ALCHEMY_DATA = ALCHEMY_DATA;
})(typeof window !== "undefined" ? window : globalThis);
