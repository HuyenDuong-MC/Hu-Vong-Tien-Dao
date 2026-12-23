/*
 * js/content-pack-v28.js — Gói Nội Dung Mở Rộng Đợt B (v2.8.0)
 * Kiến trúc Data-Driven:
 *  1. 6 Quái & Boss Thủ Vực (Tầng 5–9) có đặc dị chiến đấu (specialTrait) + rơi Ấn Ký Vực Chủ
 *  2. 6 Vật phẩm mới (5 Đan/Phù T5–T9 + Mảnh Ấn Ký Vực Chủ) tự đăng ký vào ITEM_DATA.smAndItems
 *  3. 5 Công thức Chế Đồ & Luyện Đan cao cấp (T5–T9) nối vào hệ thống Crafting
 *  4. 8 Kỳ Ngộ Hắc Ám (T5–T9) kèm lựa chọn ẩn đổi 3 Ấn Ký Vực Chủ tại Thương Nhân Hư Võng
 */
(function (global) {
  "use strict";

  const MARK_ITEM_ID = "mat-an-ky-vuc-chu";
  const HIGH_MATS = [
    "mat-thien-chi-tinh", "mat-thien-loi-dich", "mat-cuc-am-hon",
    "mat-tran-ma-thuy", "mat-hu-vong-hach", "mat-me-vong-tinh"
  ];

  // =========================================================================
  // 1. 6 VẬT PHẨM MỚI (5 ĐAN/PHÙ T5–T9 + MẢNH ẤN KÝ VỰC CHỦ)
  // =========================================================================
  const EXTRA_ITEMS_V28 = [
    {
      id: MARK_ITEM_ID,
      name: "Mảnh Ấn Ký Vực Chủ",
      tag: "Nguyên Liệu • Ấn Ký",
      rarity: "Thiên",
      stackable: true,
      isMaterial: true,
      consumable: false,
      origin: "Boss Thủ Vực (T5–T9)",
      sourceHint: "Boss Thường T7+ (32%) · Boss Ẩn / Thủ Vực (85%) · Không bán NPC",
      condText: "Gom 3 mảnh đổi thưởng ẩn ở Thương Nhân Hư Võng",
      desc: "Tàn ấn ngưng tụ từ huyết khí Boss Thủ Vực. Gom đủ 3 mảnh có thể trao đổi bảo vật ẩn hoặc dùng tự chế Lò Luyện Đan cao cấp.",
      effect: {}
    },
    {
      id: "vp-thanh-hu-tinh-tang-dan",
      name: "VP: Thanh Hư Tịnh Tạng Đan",
      tag: "Đan Dược • Tịnh Tạng",
      rarity: "Thiên",
      origin: "Luyện Đan T5+ / Kỳ Ngộ Hư Võng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi 35% Khí Huyết tối đa, chữa lành 35% Ngũ Tạng hư tổn và giảm -10 Dị Hóa.",
      canUse: () => true,
      effect: { hpGainPct: 0.35, organHeal: 35, mut: -10 }
    },
    {
      id: "vp-dinh-than-quy-nguyen-huong",
      name: "VP: Định Thần Quy Nguyên Hương",
      tag: "Phụ Trợ • Định Thần",
      rarity: "Thiên",
      origin: "Chế Đồ T5+ / Kỳ Ngộ Hư Võng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi +40 Minh Tâm và giảm -14 Quỷ Hóa.",
      canUse: () => true,
      effect: { sanityGain: 40, ghost: -14 }
    },
    {
      id: "vp-pha-hu-loi-sat-phu",
      name: "VP: Phá Hư Lôi Sát Phù",
      tag: "Phù Lục • Phá Dị",
      rarity: "Thiên",
      origin: "Chế Đồ T5+ / Boss Thủ Vực",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Dùng khi đang chạm trán",
      desc: "Giáng lôi gây 95 sát thương chuẩn và XÓA SẠCH Khiên/Đặc Dị của Boss trong trận hiện tại.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 95, dispelFoeTrait: true }
    },
    {
      id: "vp-cuu-chuyen-ho-dao-dan",
      name: "VP: Cửu Chuyển Hộ Đạo Đan",
      tag: "Đan Dược • Hộ Đạo",
      rarity: "Tiên",
      origin: "Luyện Đan T7+ / Thương Nhân Hư Võng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi 55% Khí Huyết tối đa và giảm 30% sát thương nhận vào trong 2 đòn phản kích kế tiếp.",
      canUse: () => true,
      effect: { hpGainPct: 0.55, dmgReducePct: 0.30, dmgReduceHits: 2 }
    },
    {
      id: "vp-tinh-the-linh-lo",
      name: "VP: Tịnh Thế Linh Lộ",
      tag: "Thánh Dược • Tịnh Thế",
      rarity: "Tiên",
      origin: "Luyện Đan T8+ / Kỳ Ngộ Vô Thượng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Thanh tẩy -12% Suy Tàn Thế Giới hiện tại và hồi +25 Minh Tâm.",
      canUse: () => true,
      effect: { worldDecayReduce: 12, sanityGain: 25 }
    }
  ];

  // =========================================================================
  // 2. 6 QUÁI & BOSS THỦ VỰC (TẦNG 5–9) — CHUẨN HỆ SỐ XP
  // =========================================================================
  const EXTRA_FOES_V28 = [
    {
      id: "foe-hu-hai-thuc-hon",
      name: "Hư Hải Thực Hồn",
      kind: "Tinh Anh",
      isQuyDi: true,
      minFloor: 5,
      maxFloor: 7,
      zones: ["vo-gian-hu-hai"],
      hp: 320,
      atk: 58,
      xp: 1.55,
      origin: "Vô Gián Hư Hải • Tầng 5+",
      specialTrait: { id: "soul-drain", label: "👻 Thực Hồn (-5 MT/đòn)", sanityDrain: 5 },
      lootPool: ["vp-dinh-than-quy-nguyen-huong", "vp-ho-mach-linh-dan", "vp-tinh-tam-huong"]
    },
    {
      id: "foe-vo-gian-hai-chu",
      name: "Vô Gián Hải Chủ",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 5,
      maxFloor: 8,
      zones: ["vo-gian-hu-hai"],
      hp: 420,
      atk: 66,
      xp: 1.90,
      origin: "Vô Gián Hư Hải • Thủ Vực",
      markDropChance: 0.45,
      specialTrait: { id: "heavy-water", label: "🌊 Trọng Thủy (-25% Hồi HP)", healReducePct: 0.25 },
      lootPool: ["vp-thanh-hu-tinh-tang-dan", "vp-pha-hu-loi-sat-phu", "vp-huyen-giap-phu"]
    },
    {
      id: "foe-hoang-tuyen-phan-quan",
      name: "Hoàng Tuyền Phán Quan",
      kind: "Tinh Anh",
      isQuyDi: true,
      minFloor: 6,
      maxFloor: 9,
      zones: ["hoang-tuyen-do-khau"],
      hp: 395,
      atk: 72,
      xp: 1.65,
      origin: "Hoàng Tuyền Độ Khẩu • Tầng 6+",
      specialTrait: { id: "death-brush", label: "✒ Sinh Tử Bút (<40% HP +20% Công)", lowHpThreshold: 0.40, lowHpAtkBonus: 0.20 },
      lootPool: ["vp-dinh-than-quy-nguyen-huong", "vp-hoang-tuyen-chieu-linh-phu", "vp-hon-dang-dan-dan"]
    },
    {
      id: "foe-thi-son-huyet-ma-vuong",
      name: "Thi Sơn Huyết Ma Vương",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 7,
      maxFloor: 9,
      zones: ["thi-son-huyet-hai"],
      hp: 510,
      atk: 86,
      xp: 2.05,
      origin: "Thi Sơn Huyết Hải • Thủ Vực",
      markDropChance: 0.45,
      specialTrait: { id: "blood-domain", label: "🩸 Huyết Vực (-40% Hồi HP • +3 Dị Hóa)", healReducePct: 0.40, mutOnHit: 3 },
      lootPool: ["vp-cuu-chuyen-ho-dao-dan", "vp-pha-hu-loi-sat-phu", "vp-cuu-menh-huyet-ngoc"]
    },
    {
      id: "foe-phuc-to-co-than-anh",
      name: "Phục Tô Cổ Thần Ảnh",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 8,
      maxFloor: 9,
      zones: ["phuc-to-than-mieu"],
      hp: 560,
      atk: 92,
      xp: 2.15,
      origin: "Phục Tô Thần Miếu • Thủ Vực",
      markDropChance: 0.45,
      specialTrait: { id: "mirror-curse", label: "🪞 Nghịch Kính (MT < 50% phản 15% ST)", reflectSanityBelow: 0.50, reflectPct: 0.15 },
      lootPool: ["vp-thanh-hu-tinh-tang-dan", "vp-tinh-the-linh-lo", "vp-pha-hu-loi-sat-phu"]
    },
    {
      id: "foe-vo-thuong-hu-dien-su",
      name: "Vô Thượng Hư Điện Sứ",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 9,
      maxFloor: 9,
      zones: ["vo-thuong-hu-dien"],
      hp: 640,
      atk: 102,
      xp: 2.35,
      origin: "Vô Thượng Hư Điện • Thủ Vực",
      markDropChance: 0.50,
      specialTrait: { id: "void-aegis", label: "🛡 Hư Thuẫn (Mỗi 3 lượt chặn 35% ST)", shieldEvery: 3, shieldReducePct: 0.35 },
      lootPool: ["vp-cuu-chuyen-ho-dao-dan", "vp-tinh-the-linh-lo", "vp-pha-hu-loi-sat-phu"]
    }
  ];

  // =========================================================================
  // 3. 5 CÔNG THỨC CHẾ ĐỒ & LUYỆN ĐAN CAO CẤP (T5–T9)
  // =========================================================================
  const EXTRA_RECIPES_V28 = [
    {
      id: "craft-thanh-hu-tinh-tang-dan",
      name: "Luyện: Thanh Hư Tịnh Tạng Đan",
      desc: "Hồi 35% HP tối đa + chữa 35% Ngũ Tạng + giảm -10 Dị Hóa.",
      requiresAnyCount: 3,
      outputItemId: "vp-thanh-hu-tinh-tang-dan"
    },
    {
      id: "craft-dinh-than-quy-nguyen-huong",
      name: "Chế: Định Thần Quy Nguyên Hương",
      desc: "Hồi +40 Minh Tâm và giảm -14 Quỷ Hóa.",
      requiresAnyCount: 3,
      outputItemId: "vp-dinh-than-quy-nguyen-huong"
    },
    {
      id: "craft-pha-hu-loi-sat-phu",
      name: "Chế: Phá Hư Lôi Sát Phù",
      desc: "Gây 95 sát thương chuẩn & XÓA SẠCH Khiên/Đặc Dị của Boss trong trận.",
      requiresAnyCount: 4,
      outputItemId: "vp-pha-hu-loi-sat-phu"
    },
    {
      id: "craft-cuu-chuyen-ho-dao-dan",
      name: "Luyện: Cửu Chuyển Hộ Đạo Đan",
      desc: "Hồi 55% HP tối đa + giảm 30% sát thương nhận trong 2 đòn phản kích kế.",
      requiresAnyCount: 4,
      outputItemId: "vp-cuu-chuyen-ho-dao-dan"
    },
    {
      id: "craft-tinh-the-linh-lo",
      name: "Luyện: Tịnh Thế Linh Lộ",
      desc: "Giảm -12% Suy Tàn Thế Giới hiện tại + hồi +25 Minh Tâm.",
      requiresAnyCount: 5,
      outputItemId: "vp-tinh-the-linh-lo"
    }
  ];

  // =========================================================================
  // 4. 8 KỲ NGỘ HẮC ÁM (TẦNG 5–9)
  // =========================================================================
  const DARK_ENCOUNTERS_V28 = [
    {
      id: "de28-do-hoang-tuyen",
      title: "[Kỳ Ngộ T6+] Đò Không Người Hoàng Tuyền",
      desc: "Con đò gỗ mục trôi ngược dòng sương đen, mũi thuyền treo chiếc đèn lồng giấy không lửa nhưng tỏa ánh sáng lạnh.",
      minFloor: 6,
      options: [
        { id: "pay-item", label: "Nộp 1 món thường qua sông đổi Nguyên Liệu Hiếm & Tu Vi" },
        { id: "pay-ghost", label: "Nhận +10 Quỷ Hóa đổi Nguyên Liệu Hiếm" },
        { id: "retreat", label: "Lùi khỏi bến đò (+10 Minh Tâm)" }
      ]
    },
    {
      id: "de28-bia-cong-duc",
      title: "[Kỳ Ngộ T5+] Bia Công Đức Nứt Vỡ",
      desc: "Tấm bia đá cổ khắc đạo văn trấn áp tà khí đang nứt toác, bên trong lõi bia lấp lánh một viên linh hạch.",
      minFloor: 5,
      options: [
        { id: "repair", label: "Tiêu 15% Khí Huyết tu sửa bia (-8% Suy Tàn Thế Giới, +15 Minh Tâm)" },
        { id: "pry", label: "Cạy lấy linh hạch (+Tu Vi lớn, +12 Quỷ Hóa)" }
      ]
    },
    {
      id: "de28-co-quan-chin-khoa",
      title: "[Kỳ Ngộ T6+] Cổ Quan Chín Khóa",
      desc: "Chiếc quan tài đồng xanh bị quấn chín vòng xích phù, khe hở rỉ ra mùi đan hương lẫn tử khí.",
      minFloor: 6,
      options: [
        { id: "open", label: "Phá khóa mở quan (theo May Mắn: nhận Đan/Phù T5+, xịt mất HP & tổn Ngũ Tạng)" },
        { id: "seal", label: "Gia cố ấn phong (+12 Minh Tâm, +Tu Vi nhẹ)" }
      ]
    },
    {
      id: "de28-lo-duc-tan-tich",
      title: "[Kỳ Ngộ T5+] Lò Đúc Tàn Tích",
      desc: "Lò luyện khí cổ vẫn còn dư hỏa màu lam, có thể nung chảy phế phẩm thành linh phù hoặc rèn sát khí.",
      minFloor: 5,
      options: [
        { id: "forge-talisman", label: "Đốt 2 món thường rèn ngay [Phá Hư Lôi Sát Phù]" },
        { id: "temper-buff", label: "Dẫn dư hỏa vào binh khí (+30% sát thương đòn kế & +Tu Vi)" },
        { id: "leave", label: "Rời khỏi phế tích (+8 Minh Tâm)" }
      ]
    },
    {
      id: "de28-huyet-hai-tram-luan",
      title: "[Kỳ Ngộ T7+] Huyết Hải Trầm Luân",
      desc: "Hồ huyết tinh sôi sùng sục giữa bãi chiến trường cổ, ẩn chứa tinh hoa luyện thể cực hạn.",
      minFloor: 7,
      options: [
        { id: "soak", label: "Ngâm mình rèn thể (tổn nhẹ Ngũ Tạng, +Tu Vi lớn; Căn Cốt ≥ 35 thưởng +1 Điểm TT)" },
        { id: "meditate", label: "Ngồi bên bờ hấp thu sát ý (+10 Minh Tâm, +Tu Vi vừa)" }
      ]
    },
    {
      id: "de28-than-mieu-khong-tuong",
      title: "[Kỳ Ngộ T8+] Thần Miếu Không Tượng",
      desc: "Ngôi miếu đá trống rỗng không tượng thờ, nhưng bệ thờ vẫn vang lên tiếng thì thầm mời gọi hiến tế.",
      minFloor: 8,
      options: [
        { id: "worship", label: "Bái tế (+10 Dị Hóa → nhận +Tu Vi lớn & 1 Đan T5+)" },
        { id: "smash", label: "Đập nát bệ thờ (-10 Dị Hóa, +15 Minh Tâm)" }
      ]
    },
    {
      id: "de28-vet-nut-vo-thuong",
      title: "[Kỳ Ngộ T9] Vết Nứt Vô Thượng",
      desc: "Một khe nứt không gian treo lơ lửng giữa hư không, bên trong ánh lên đạo vận thượng cổ.",
      minFloor: 9,
      options: [
        { id: "probe", label: "Dò xét khe nứt (Minh Tâm ≥ 70: nhận Tịnh Thế Linh Lộ + Tu Vi lớn; thấp hơn bị phản chấn)" },
        { id: "watch", label: "Quan sát từ xa (+Tu Vi vừa, +12 Minh Tâm)" }
      ]
    },
    {
      id: "de28-thuong-nhan-hu-vong",
      title: "[Kỳ Ngộ T5+] Thương Nhân Hư Võng",
      desc: "Bóng người khoác áo choàng đen dẫn theo chiếc hòm đồng khóa xích, chỉ trao đổi những thứ hiếm có.",
      minFloor: 5,
      options: [
        { id: "trade-organ", label: "Đổi 2 món thường lấy [Thanh Hư Tịnh Tạng Đan]" },
        { id: "trade-cleanse", label: "Đổi 2 món thường lấy [Định Thần Quy Nguyên Hương]" },
        { id: "trade-marks", label: "★ [Ẩn] Đổi 3 Mảnh Ấn Ký Vực Chủ → Cửu Chuyển Hộ Đạo Đan + Tịnh Thế Linh Lộ + 1 Điểm TT" },
        { id: "leave", label: "Từ chối giao dịch (+8 Minh Tâm)" }
      ]
    }
  ];

  let lastV28EncId = "";

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function scaledXp(state, mult) {
    const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm().floor || 1) : 1;
    const base = (typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.baseKillXp) || 24;
    const growth = (typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.killXpGrowthPerFloor) || 1.38;
    return Math.max(20, Math.round(base * Math.pow(growth, Math.max(0, floor - 1)) * (mult || 1)));
  }

  function addTaintSafe(state, gDelta, mDelta) {
    const scale = (v) =>
      v > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, v)
        : v;
    if (gDelta) state.ghostTaint = Math.max(0, Math.min(100, Number(state.ghostTaint || 0) + scale(gDelta)));
    if (mDelta) state.mutTaint = Math.max(0, Math.min(100, Number(state.mutTaint || 0) + scale(mDelta)));
  }

  function consumeCommonItems(state, count) {
    if (typeof global.getCraftableInventoryIndices !== "function") return false;
    const idxs = global.getCraftableInventoryIndices(state);
    if (idxs.length < count) return false;
    idxs.slice(0, count).sort((a, b) => b - a).forEach((i) => state.inventory.splice(i, 1));
    return true;
  }

  function pickDarkEncounterV28(state) {
    const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm().floor || 1) : 1;
    if (floor < 5) return null;
    const eligible = DARK_ENCOUNTERS_V28.filter((e) => floor >= (e.minFloor || 5));
    if (!eligible.length) return null;
    const pool = eligible.length > 1 ? eligible.filter((e) => e.id !== lastV28EncId) : eligible;
    const picked = pickOne(pool);
    lastV28EncId = picked.id;
    const marksCount = Array.isArray(state?.inventory)
      ? state.inventory.filter((id) => id === MARK_ITEM_ID).length
      : 0;
    const opts = picked.options
      .filter((o) => o.id !== "trade-marks" || marksCount >= 3)
      .map((o) => ({ label: o.label, action: o.id, v28Action: o.id }));
    return {
      id: picked.id,
      kind: "dark-encounter-v28",
      title: picked.title,
      desc: picked.desc,
      options: opts
    };
  }

  function resolveDarkEncounterV28(scenario, opt, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    const act = opt && (opt.v28Action || opt.action);
    const maxHp = Math.max(1, Number(state.maxHp || 100));
    const maxSan = Math.max(1, Number(state.maxSanity || 100));
    const luck = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", state) : Number(state.attrs?.mayMan || 0);
    if(!Array.isArray(state.inventory))state.inventory=[];const _num=(v,x)=>Number.isFinite(Number(v))?Number(v):x,sSan=_num(state.sanity,0),sMax=_num(maxSan,0)>0?Number(maxSan):Math.max(100,sSan),canCot=_num(typeof getEffectiveAttr==="function"?getEffectiveAttr("canCot",state):state.attrs?.canCot,0);
    const id = scenario && scenario.id;

    if (id === "de28-do-hoang-tuyen") {
      if (act === "pay-item") {
        if (consumeCommonItems(state, 1)) {
          const mat = pickOne(HIGH_MATS);
          const xp = _num(scaledXp(state, 1.1), 0); if (mat) state.inventory.push(mat); state.xp = _num(state.xp, 0) + xp;
          log(`[Đò Hoàng Tuyền] Nộp 1 món thường qua sông: nhận [${mat}] & +${xp} Tu Vi.`);
        } else {
          state.sanity = Math.min(sMax, sSan + 6);
          log("[Đò Hoàng Tuyền] Không có món thường để nộp, ngươi đành quay lại (+6 Minh Tâm).");
        }
      } else if (act === "pay-ghost") {
        addTaintSafe(state, 10, 0);
        const mat = pickOne(HIGH_MATS);
        if (mat) state.inventory.push(mat);
        log(`[Đò Hoàng Tuyền] Mượn âm khí qua sông (+10 Quỷ Hóa), nhận [${mat}].`);
      } else {
        state.sanity = Math.min(sMax, sSan + 10);
        log("[Đò Hoàng Tuyền] Giữ tâm bất động, lùi khỏi bến đò (+10 Minh Tâm).");
      }
    } else if (id === "de28-bia-cong-duc") {
      if (act === "repair") {
        const loss = Math.max(10, Math.round(maxHp * 0.15));
        state.hp = Math.max(1, Number(state.hp || 1) - loss);
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 15);
        if (typeof WORLD_DECAY !== "undefined") {
          WORLD_DECAY.setDecay(Math.max(0, WORLD_DECAY.getDecay() - 8));
        }
        log(`[Bia Công Đức] Dùng ${loss} Khí Huyết tu sửa bia: giảm -8% Suy Tàn Thế Giới, +15 Minh Tâm.`);
      } else {
        const xp = scaledXp(state, 1.45);
        state.xp += xp;
        addTaintSafe(state, 12, 0);
        log(`[Bia Công Đức] Cạy lấy linh hạch: +${xp} Tu Vi, +12 Quỷ Hóa.`);
      }
    } else if (id === "de28-co-quan-chin-khoa") {
      if (act === "open") {
        const chance = Math.min(0.86, 0.50 + luck * 0.008);
        if (Math.random() < chance) {
          const reward = pickOne(["vp-thanh-hu-tinh-tang-dan", "vp-dinh-than-quy-nguyen-huong", "vp-pha-hu-loi-sat-phu", "vp-cuu-chuyen-ho-dao-dan"]);
          state.inventory.push(reward);
          log(`[Cổ Quan Chín Khóa] Mở quan thành công! Thu được [${reward}].`);
        } else {
          const loss = Math.max(16, Math.round(maxHp * 0.18));
          state.hp = Math.max(1, Number(state.hp || 1) - loss);
          if (typeof ORGAN_SYSTEM !== "undefined") {
            ORGAN_SYSTEM.addDamage(state, { phe: 6, can: 5 }, log);
          }
          log(`[Cổ Quan Chín Khóa] Tử khí bùng phát! Mất ${loss} Khí Huyết và tổn thương Ngũ Tạng.`);
        }
      } else {
        const xp = scaledXp(state, 0.65);
        state.xp += xp;
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 12);
        log(`[Cổ Quan Chín Khóa] Gia cố ấn phong: +12 Minh Tâm, +${xp} Tu Vi.`);
      }
    } else if (id === "de28-lo-duc-tan-tich") {
      if (act === "forge-talisman") {
        if (consumeCommonItems(state, 2)) {
          state.inventory.push("vp-pha-hu-loi-sat-phu");
          log("[Lò Đúc Tàn Tích] Nung chảy 2 món thường, rèn thành công [VP: Phá Hư Lôi Sát Phù]!");
        } else {
          log("[Lò Đúc Tàn Tích] Không đủ 2 món thường trong kho để rèn phù.");
        }
      } else if (act === "temper-buff") {
        const xp = scaledXp(state, 0.9);
        state.xp += xp;
        state.nextAtkBonus = Number(state.nextAtkBonus || 0) + 0.30;
        log(`[Lò Đúc Tàn Tích] Dẫn dư hỏa vào binh khí: +30% sát thương đòn kế & +${xp} Tu Vi.`);
      } else {
        state.sanity = Math.min(sMax, sSan + 8);
        log("[Lò Đúc Tàn Tích] Rời khỏi phế tích an toàn (+8 Minh Tâm).");
      }
    } else if (id === "de28-huyet-hai-tram-luan") {
      if (act === "soak") {
        const xp = scaledXp(state, 1.55);
        state.xp += xp;
        if (typeof ORGAN_SYSTEM !== "undefined") {
          ORGAN_SYSTEM.addDamage(state, { ty: 5, than: 5 }, log);
        }
        let extra = "";
        if (canCot >= 35) {
          state.freeAttrPoints = Number(state.freeAttrPoints || 0) + 1;
          extra = " & Căn Cốt hùng hậu thưởng +1 Điểm Thuộc Tính!";
        }
        log(`[Huyết Hải Trầm Luân] Rèn thể trong huyết hồ: +${xp} Tu Vi${extra}`);
      } else {
        const xp = scaledXp(state, 0.85);
        state.xp += xp;
        state.sanity = Math.min(sMax, sSan + 10);
        log(`[Huyết Hải Trầm Luân] Tĩnh tọa bên bờ: +${xp} Tu Vi, +10 Minh Tâm.`);
      }
    } else if (id === "de28-than-mieu-khong-tuong") {
      if (act === "worship") {
        addTaintSafe(state, 0, 10);
        const xp = scaledXp(state, 1.5);
        const reward = pickOne(["vp-thanh-hu-tinh-tang-dan", "vp-dinh-than-quy-nguyen-huong", "vp-pha-hu-loi-sat-phu"]);
        state.xp += xp;
        state.inventory.push(reward);
        log(`[Thần Miếu Không Tượng] Bái tế nhận +10 Dị Hóa, đổi lấy +${xp} Tu Vi & [${reward}].`);
      } else {
        addTaintSafe(state, 0, -10);
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 15);
        log("[Thần Miếu Không Tượng] Đập nát bệ thờ tà dị: -10 Dị Hóa, +15 Minh Tâm.");
      }
    } else if (id === "de28-vet-nut-vo-thuong") {
      if (act === "probe") {
        if (Number(state.sanity || 0) >= 70) {
          const xp = scaledXp(state, 1.75);
          state.xp += xp;
          state.inventory.push("vp-tinh-the-linh-lo");
          log(`[Vết Nứt Vô Thượng] Thức hải vững vàng dò xét thành công: +${xp} Tu Vi & [VP: Tịnh Thế Linh Lộ]!`);
        } else {
          const loss = Math.max(20, Math.round(maxHp * 0.22));
          state.hp = Math.max(1, Number(state.hp || 1) - loss);
          state.sanity = Math.max(0, Number(state.sanity || 0) - 12);
          log(`[Vết Nứt Vô Thượng] Minh Tâm chưa đủ 70, bị hư không phản chấn (-${loss} HP, -12 Minh Tâm)!`);
        }
      } else {
        const xp = scaledXp(state, 0.9);
        state.xp += xp;
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 12);
        log(`[Vết Nứt Vô Thượng] Quan sát đạo vận từ xa: +${xp} Tu Vi, +12 Minh Tâm.`);
      }
    } else if (id === "de28-thuong-nhan-hu-vong") {
      if (act === "trade-organ") {
        if (consumeCommonItems(state, 2)) {
          state.inventory.push("vp-thanh-hu-tinh-tang-dan");
          log("[Thương Nhân Hư Võng] Đổi 2 món thường lấy [VP: Thanh Hư Tịnh Tạng Đan].");
        } else {
          log("[Thương Nhân Hư Võng] Không đủ 2 món thường trong kho.");
        }
      } else if (act === "trade-cleanse") {
        if (consumeCommonItems(state, 2)) {
          state.inventory.push("vp-dinh-than-quy-nguyen-huong");
          log("[Thương Nhân Hư Võng] Đổi 2 món thường lấy [VP: Định Thần Quy Nguyên Hương].");
        } else {
          log("[Thương Nhân Hư Võng] Không đủ 2 món thường trong kho.");
        }
      } else if (act === "trade-marks") {
        if (!Array.isArray(state.inventory)) state.inventory = [];
        const markCnt = state.inventory.filter((x) => x === MARK_ITEM_ID).length;
        if (markCnt >= 3) {
          let removed = 0;
          for (let i = state.inventory.length - 1; i >= 0 && removed < 3; i--) {
            if (state.inventory[i] === MARK_ITEM_ID) { state.inventory.splice(i, 1); removed++; }
          }
          state.inventory.push("vp-cuu-chuyen-ho-dao-dan", "vp-tinh-the-linh-lo");
          state.freeAttrPoints = (Number.isFinite(Number(state.freeAttrPoints)) ? Number(state.freeAttrPoints) : 0) + 1;
          log("[Thương Nhân Hư Võng] ★ Giao dịch Ấn Ký Vực Chủ thành công: nhận [Cửu Chuyển Hộ Đạo Đan], [Tịnh Thế Linh Lộ] & +1 Điểm Thuộc Tính!");
        } else {
          log("[Thương Nhân Hư Võng] Cần đủ 3 Mảnh Ấn Ký Vực Chủ để đổi thưởng ẩn.");
        }
      } else {
        state.sanity = Math.min(sMax, sSan + 8);
        log("[Thương Nhân Hư Võng] Bỏ qua sạp hàng bí ẩn (+8 Minh Tâm).");
      }
    }
  }

  // =========================================================================
  // 5. ĐĂNG KÝ DỮ LIỆU VÀO ITEM_DATA, MONSTER_DATA & CRAFTING
  // =========================================================================
  function registerItems() {
    if (typeof ITEM_DATA === "undefined" || !Array.isArray(ITEM_DATA.smAndItems)) return;
    const ids = new Set(ITEM_DATA.smAndItems.map((it) => it && it.id));
    EXTRA_ITEMS_V28.forEach((it) => {
      if (!ids.has(it.id)) ITEM_DATA.smAndItems.push(it);
    });
  }

  function registerMonsters() {
    if (typeof MONSTER_DATA === "undefined" || !Array.isArray(MONSTER_DATA.foes)) return;
    const existing = new Set(MONSTER_DATA.foes.map((f) => String(f.id || f.name || "")));
    EXTRA_FOES_V28.forEach((foe) => {
      if (!existing.has(foe.id)) MONSTER_DATA.foes.push({ ...foe });
    });
  }

  function registerCrafting() {
    if (typeof global.getCraftingRecipes === "function" && !global.getCraftingRecipes._v28Wrapped) {
      const origGet = global.getCraftingRecipes;
      const wrappedGet = function (state) {
        const base = origGet(state) || [];
        const avail = typeof global.getCraftableInventoryIndices === "function"
          ? global.getCraftableInventoryIndices(state).length
          : 0;
        const extras = EXTRA_RECIPES_V28.map((r) => ({ ...r, canCraft: avail >= r.requiresAnyCount }));
        return [...base, ...extras];
      };
      wrappedGet._v28Wrapped = true;
      global.getCraftingRecipes = wrappedGet;
    }

    if (typeof global.craftItem === "function" && !global.craftItem._v28Wrapped) {
      const origCraft = global.craftItem;
      const wrappedCraft = function (recipeId, state, logFn) {
        const rec = EXTRA_RECIPES_V28.find((r) => r.id === recipeId);
        if (!rec) return origCraft(recipeId, state, logFn);
        const log = typeof logFn === "function" ? logFn : () => {};
        if (!state || state.isDead) return false;
        if (!consumeCommonItems(state, rec.requiresAnyCount)) {
          log(`Chưa đủ nguyên liệu thường để chế [${rec.name}] (cần ${rec.requiresAnyCount} món).`);
          return false;
        }
        state.inventory.push(rec.outputItemId);
        log(`Luyện chế thành công [${rec.name}] (tiêu hao ${rec.requiresAnyCount} món thường)!`);
        if (typeof global.saveGameState === "function") global.saveGameState(state);
        return true;
      };
      wrappedCraft._v28Wrapped = true;
      global.craftItem = wrappedCraft;
    }
  }

  // Helper cho engine.js: tính hệ số giảm hồi máu do Đặc Dị Boss
  function getFoeHealMultiplier(state) {
    const foe = state && state.currentFoe;
    if (!foe || foe.traitDispelled || !foe.specialTrait) return 1;
    const red = Number(foe.specialTrait.healReducePct || 0);
    return red > 0 ? Math.max(0.2, 1 - red) : 1;
  }

  registerItems();
  registerMonsters();
  registerCrafting();

  global.CONTENT_PACK_V28 = {
    version: "2.8.0",
    MARK_ITEM_ID,
    items: EXTRA_ITEMS_V28,
    foes: EXTRA_FOES_V28,
    recipes: EXTRA_RECIPES_V28,
    darkEncounters: DARK_ENCOUNTERS_V28,
    pickDarkEncounter: pickDarkEncounterV28,
    resolveDarkEncounter: resolveDarkEncounterV28,
    getFoeHealMultiplier
  };
})(typeof window !== "undefined" ? window : globalThis);
