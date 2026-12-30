/*
 * js/herb-data.js — Danh Mục Linh Thảo & Hạt Giống 17 Bậc (v2.11.0)
 * 17 bậc chuẩn từ TIER_CONFIG.herb:
 * Phàm → Hạ → Trung → Thượng → Linh → Địa → Thiên → Tiên → Thánh → Thần → Đế → Tế Đạo → Trường Sinh
 * → Trường Sinh Tiên Dược → Bất Tử Tiên Dược → Bất Hủ Thánh Dược → Siêu Thoát
 * Tự động đăng ký vào ITEM_DATA.smAndItems (dùng lexical ITEM_DATA fallback).
 */
(function (global) {
  "use strict";

  const HERB_TIERS = (typeof global.TIER_CONFIG !== "undefined" && Array.isArray(global.TIER_CONFIG.herb))
    ? global.TIER_CONFIG.herb
    : [
        "Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên",
        "Tiên", "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh",
        "Trường Sinh Tiên Dược", "Bất Tử Tiên Dược", "Bất Hủ Thánh Dược", "Siêu Thoát"
      ];

  // [Tên Linh Thảo, growTurns, successBonus, highGradeBonus, explodeReduce, lore]
  const HERB_SPECS = [
    ["Thanh Khí Thảo", 3, 0.06, 0.04, 0.03, "Cỏ linh mọc hoang ven núi, chứa chút thanh khí dẫn đan."],
    ["Tụ Linh Chi", 4, 0.08, 0.05, 0.04, "Nấm linh chi nhỏ hấp thu sương sớm, dễ phối vào đan hạ phẩm."],
    ["Huyền Nguyệt Diệp", 4, 0.10, 0.06, 0.05, "Lá xanh ánh bạc hấp thu nguyệt hoa, giúp ổn định hỏa hầu."],
    ["Bạch Ngọc Tham", 5, 0.12, 0.08, 0.06, "Nhân sâm trắng như ngọc, dược tính ôn hòa dồi dào."],
    ["Tử Linh Chu Quả", 6, 0.14, 0.09, 0.07, "Trái đỏ tím kết tụ linh khí trăm năm, quý hiếm nơi linh mạch."],
    ["Địa Mạch Kim Liên", 7, 0.16, 0.11, 0.08, "Sen vàng mọc nơi giao hội địa mạch, tăng mạnh tỷ lệ thành đan."],
    ["Cửu Tiêu Thiên Lộ Hoa", 8, 0.18, 0.13, 0.09, "Hoa đón sương chín tầng trời, mở lối luyện đan thiên phẩm."],
    ["Thái Thanh Tiên Quả", 9, 0.20, 0.15, 0.10, "Tiên quả tỏa hương thanh tịnh, tẩy sạch tạp chất trong lò."],
    ["Bàn Đào Thánh Căn", 10, 0.22, 0.17, 0.11, "Rễ thánh thụ vạn năm, một tấc đủ nâng phẩm chất cả lò đan."],
    ["Chu Tước Thần Viêm Thảo", 11, 0.24, 0.19, 0.12, "Thần thảo cháy lửa đỏ thẫm, đồng điệu tuyệt đối với đan hỏa."],
    ["Hư Võng Đế Tâm Liên", 12, 0.27, 0.21, 0.13, "Đế liên nở giữa khe nứt Hư Võng, dược lực chấn động đan đỉnh."],
    ["Tế Đạo Quy Khư Hoa", 13, 0.30, 0.23, 0.14, "Đóa hoa mang đạo văn tế đạo, chỉ xuất hiện nơi đại kiếp."],
    ["Trường Sinh Cổ Đằng", 14, 0.33, 0.25, 0.15, "Dây leo cổ sinh trưởng vạn kỷ, ẩn chứa sinh cơ trường sinh."],
    ["Cửu Chuyển Trường Sinh Tiên Liên", 15, 0.36, 0.28, 0.17, "Tiên dược trường sinh cửu chuyển, luyện đan dễ sinh dị tượng."],
    ["Thái Cổ Bất Tử Phượng Huyết Thảo", 16, 0.40, 0.31, 0.19, "Bất tử tiên dược thấm máu phượng cổ, nghịch thiên cải mệnh."],
    ["Vạn Kiếp Bất Hủ Thánh Linh Quả", 17, 0.44, 0.35, 0.21, "Bất hủ thánh dược vượt qua vạn kiếp không héo tàn."],
    ["Hỗn Độn Siêu Thoát Đạo Hoa", 18, 0.50, 0.40, 0.25, "Đạo hoa khai nở từ hỗn độn sơ khai — chí bảo tối cao của Đan Đạo."]
  ];

  function tierKeyOf(tierName, idx) {
    if (typeof global.TIER_CONFIG !== "undefined") {
      return global.TIER_CONFIG.getTierDef(tierName).key || `h${idx}`;
    }
    return `h${idx}`;
  }

  function buildCatalog() {
    const herbs = [];
    const seeds = [];

    HERB_TIERS.forEach((tierName, idx) => {
      const spec = HERB_SPECS[idx] || HERB_SPECS[0];
      const key = tierKeyOf(tierName, idx);
      const herbId = `thao-${key}`;
      const seedId = `hat-${key}`;
      const isSpecial = idx >= 10; // Đế → Siêu Thoát
      const origin = idx <= 3
        ? "Dược Viên • Quái T1–T4"
        : (idx <= 9
          ? "Dược Viên • Quái/Boss T4–T9"
          : "Đột Biến Dược Viên • Boss Ẩn • Kỳ Ngộ");

      herbs.push({
        id: herbId,
        seedId,
        name: spec[0],
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: "Linh Thảo • Dẫn Dược",
        isHerb: true,
        isMaterial: true,
        consumable: false,
        stackable: true,
        canUse: () => false,
        condText: "Dùng làm Linh Thảo Dẫn Dược tại Lò Luyện Đan (tab Động Phủ)",
        alchemyBonus: {
          successBonus: spec[2],
          highGradeBonus: spec[3],
          explodeReduce: spec[4]
        },
        desc: `${spec[5]} Khi luyện đan: +${Math.round(spec[2] * 100)}% Thành Đan, +${Math.round(spec[3] * 100)}% Vượt Phẩm, -${Math.round(spec[4] * 100)}% Nổ Lò (giảm 1 NL thường).`,
        shortLore: spec[5],
        isSpecialOnly: isSpecial,
        origin
      });

      seeds.push({
        id: seedId,
        herbId,
        name: `Hạt ${spec[0]}`,
        herbName: spec[0],
        tier: tierName,
        rarity: tierName,
        tierIndex: idx,
        tag: "Hạt Giống • Dược Viên",
        isSeed: true,
        isMaterial: true,
        consumable: false,
        stackable: true,
        canUse: () => false,
        condText: "Gieo trồng tại Dược Viên Linh Thảo (tab Động Phủ)",
        growTurns: spec[1],
        desc: `Gieo tại Dược Viên (${spec[1]} lượt chín) để thu hoạch [${spec[0]} • ${tierName}], có cơ hội đột biến lên bậc cao hơn.`,
        isSpecialOnly: isSpecial,
        origin: idx <= 4 ? "Thương Hội NPC • Quái/Dược Viên" : origin
      });
    });

    return { herbs, seeds };
  }

  // 10 Linh Thảo Phụ Dược (Gói 3.1 — mảng phụ riêng, KHÔNG chèn vào HERB_TIERS 17 bậc)
  const AUX_HERB_SPECS = [
    ["phu-duoc-xich-duong-thao", "Xích Dương Thảo", "Hạ", "ôn", 0.08, 0.05, 0.04, "Thảo dược tính ôn mọc nơi đất khô nứt, giữ hỏa thế ổn định khi khai lò."],
    ["phu-duoc-hoa-cot-sam", "Hỏa Cốt Sâm", "Linh", "ôn", 0.14, 0.09, 0.07, "Củ sâm sắc đỏ khô như cốt thiêu, chứa dương hỏa trầm lắng."],
    ["phu-duoc-bach-suong-diep", "Bạch Sương Diệp", "Hạ", "hàn", 0.08, 0.05, 0.05, "Lá phủ sương bạc thấm khí lạnh, giúp dịu hỏa độc trong lò đan."],
    ["phu-duoc-han-tuy-lien", "Hàn Tủy Liên", "Linh", "hàn", 0.14, 0.10, 0.08, "Đóa sen lạnh kết sương tủy, chuyên dẫn dược cho đan giải độc và tịnh tâm."],
    ["phu-duoc-huyen-bang-hoa", "Huyền Băng Hoa", "Địa", "hàn", 0.18, 0.13, 0.10, "Hoa băng kết tinh nơi hàn khí sâu, áp chế cuồng bạo của đan dược cao phẩm."],
    ["phu-duoc-co-mo-thao", "Cổ Mộ Thảo", "Trung", "âm-sát", 0.11, 0.07, 0.05, "Cỏ mọc quanh bia mộ cũ, mang âm khí u trầm dùng luyện dị đan."],
    ["phu-duoc-hon-anh-chi", "Hồn Ảnh Chi", "Địa", "âm-sát", 0.17, 0.13, 0.08, "Linh chi đen bóng chập chờn tàn ảnh, chỉ tụ sinh nơi âm sát nặng."],
    ["phu-duoc-xich-doc-dang", "Xích Độc Đằng", "Trung", "độc", 0.11, 0.08, 0.04, "Dây leo nhựa đỏ sẫm có độc tính nhẹ, dùng phối phương lấy độc trị độc."],
    ["phu-duoc-muc-nhan-qua", "Mục Nhãn Quả", "Thượng", "độc", 0.13, 0.09, 0.06, "Quả rừng sẫm màu như con ngươi mục, dược tính kịch liệt khó thuần."],
    ["phu-duoc-tich-tan-huong", "Tích Tàn Hương Thảo", "Thiên", "âm-sát", 0.20, 0.15, 0.10, "Cỏ hương tàn sót lại từ cổ miếu đổ nát, mùi trầm lắng định hồn trước đại kiếp."]
  ];

  const AUX_HERBS = AUX_HERB_SPECS.map((s) => {
    const tierIdx = Math.max(0, HERB_TIERS.indexOf(s[2]));
    return {
      id: s[0],
      name: s[1],
      tier: s[2],
      rarity: s[2],
      tierIndex: tierIdx,
      trait: s[3],
      isAuxHerb: true,
      isHerb: true,
      isMaterial: true,
      consumable: false,
      stackable: true,
      canUse: () => false,
      condText: "Phụ Dược Luyện Đan • Hái ngoài bản đồ",
      tag: `Phụ Dược • ${s[3]}`,
      alchemyBonus: {
        successBonus: s[4],
        highGradeBonus: s[5],
        explodeReduce: s[6]
      },
      desc: `${s[7]} Tính dược: ${s[3]}. Khi luyện đan: +${Math.round(s[4] * 100)}% Thành Đan, +${Math.round(s[5] * 100)}% Vượt Phẩm, -${Math.round(s[6] * 100)}% Nổ Lò.`,
      shortLore: s[7],
      origin: "Hái Linh Thảo trên Bản Đồ 2D / Vòng Ngoài"
    };
  });

  const { herbs: HERBS, seeds: SEEDS } = buildCatalog();
  const HERB_MAP = new Map([...HERBS, ...AUX_HERBS].map((h) => [h.id, h]));
  const SEED_MAP = new Map(SEEDS.map((s) => [s.id, s]));

  // Tự động đăng ký vào ITEM_DATA.smAndItems (hỗ trợ cả lexical ITEM_DATA lẫn global.ITEM_DATA)
  const itemDataRef = typeof ITEM_DATA !== "undefined" ? ITEM_DATA : global.ITEM_DATA;
  if (itemDataRef && Array.isArray(itemDataRef.smAndItems)) {
    const existing = new Set(itemDataRef.smAndItems.map((x) => x && x.id));
    [...HERBS, ...AUX_HERBS, ...SEEDS].forEach((entry) => {
      if (!existing.has(entry.id)) {
        itemDataRef.smAndItems.push(entry);
        existing.add(entry.id);
      }
    });
  }

  const HERB_DATA = Object.freeze({
    version: "2.12.0",
    tiers: HERB_TIERS,
    herbs: HERBS,
    auxHerbs: AUX_HERBS,
    seeds: SEEDS,
    getHerbById: (id) => (id ? HERB_MAP.get(String(id)) || null : null),
    getAuxHerbById: (id) => (id ? AUX_HERBS.find((h) => h.id === String(id)) || null : null),
    getSeedById: (id) => (id ? SEED_MAP.get(String(id)) || null : null),
    getHerbByTierIndex: (idx) => HERBS[Math.max(0, Math.min(HERBS.length - 1, Math.floor(Number(idx) || 0)))] || null,
    getSeedByTierIndex: (idx) => SEEDS[Math.max(0, Math.min(SEEDS.length - 1, Math.floor(Number(idx) || 0)))] || null
  });

  global.HERB_DATA = HERB_DATA;
})(typeof window !== "undefined" ? window : globalThis);
