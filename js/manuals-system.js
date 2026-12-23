/*
 * js/manuals-system.js — Hệ Thống Công Pháp 14 Bậc + Khống Hỏa + Tàn Quyển + Phản Phệ Vượt Cảnh (v2.9.0)
 * 3 nhóm: Chủ Tu (chuTu) • Khống Hỏa (khongHoa) • Phụ Trợ (phuTro)
 * 14 bậc chuẩn từ TIER_CONFIG.manual: Hạ → Siêu Thoát
 */
(function (global) {
  "use strict";

  const MANUAL_TIERS = (typeof global.TIER_CONFIG !== "undefined" && Array.isArray(global.TIER_CONFIG.manual))
    ? global.TIER_CONFIG.manual
    : [
        "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên", "Tiên",
        "Thần", "Thánh", "Đế", "Tế Đạo", "Trường Sinh", "Bất Hủ", "Siêu Thoát"
      ];

  const _mf=(v,d=0)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
  const FRAGMENTS_REQUIRED = 3;
  const FRAGMENT_MIN_FLOOR = 6;
  const BACKLASH_SAFE_OFFSET = 2; // Trang bị vượt quá 2 bậc so với tầng hiện tại sẽ kích hoạt Phản Phệ

  const SLOT_META = Object.freeze({
    chuTu: {
      slot: "chuTu",
      group: "chu-tu",
      label: "Chủ Tu",
      icon: "📘",
      roleDesc: "Tăng % Tu Vi & chỉ số căn bản"
    },
    khongHoa: {
      slot: "khongHoa",
      group: "khong-hoa",
      label: "Khống Hỏa",
      icon: "🔥",
      roleDesc: "Mở khóa Lò Luyện Đan • +Bậc Đan • Giảm nổ lò"
    },
    phuTro: {
      slot: "phuTro",
      group: "phu-tro",
      label: "Phụ Trợ",
      icon: "🌀",
      roleDesc: "Tăng Né Tránh • Bạo Kích • Giảm Ô Nhiễm"
    }
  });

  // 14 Chủ Tu (Hạ → Siêu Thoát)
  const CHU_TU_SPECS = [
    ["Dẫn Khí Nhập Môn Quyết", 0.06, { linhLuc: 2, canCot: 1 }, "Hô hấp thổ nạp sơ khai, khai thông kinh mạch cơ bản."],
    ["Thanh Phong Dưỡng Nguyên Công", 0.10, { linhLuc: 4, tocDo: 2 }, "Mượn gió thanh dẫn linh khí, tăng tốc tích lũy tu vi."],
    ["Huyền Linh Tụ Khí Kinh", 0.14, { linhLuc: 6, triTue: 3, khiHuyet: 15 }, "Tụ khí quy đan điền, vững căn cơ tu hành."],
    ["Ngũ Hành Thông Mạch Điển", 0.19, { linhLuc: 9, canCot: 5, sucManh: 4 }, "Điều hòa ngũ hành linh mạch, tăng toàn diện nội lực."],
    ["Hậu Thổ Trấn Nguyên Quyết", 0.25, { canCot: 10, khiHuyet: 35, linhLuc: 10 }, "Lấy địa mạch làm nền, hộ thể kiên cố khi bế quan."],
    ["Cửu Tiêu Ngự Lôi Tâm Pháp", 0.32, { linhLuc: 15, sucManh: 10, tocDo: 6 }, "Dẫn thiên lôi tôi luyện chân khí, công phá dữ dội."],
    ["Thái Thanh Tiên Khí Lục", 0.40, { linhLuc: 22, triTue: 12, minhTam: 20 }, "Tiên khí mờ ảo, tẩy rửa tạp chất trong thức hải."],
    ["Thái Cổ Thần Ma Diễn Đạo Kinh", 0.49, { sucManh: 24, canCot: 20, linhLuc: 24, khiHuyet: 60 }, "Diễn hóa thần ma chi lực, khí huyết cuồn cuộn như biển."],
    ["Vạn Pháp Quy Tông Thánh Điển", 0.58, { linhLuc: 32, triTue: 22, canCot: 22, sucManh: 22 }, "Thánh điển dung hợp bách gia, lĩnh ngộ vượt bậc."],
    ["Hư Võng Thiên Đế Kinh", 0.68, { linhLuc: 40, sucManh: 32, canCot: 30, khiHuyet: 90 }, "Đế kinh cổ xưa trấn áp một phương tinh vực."],
    ["Tế Đạo Quy Khư Chú", 0.78, { linhLuc: 50, triTue: 36, minhTam: 40, sucManh: 36 }, "Lấy hư vô tế đạo, xoay chuyển quy tắc linh khí."],
    ["Trường Sinh Bất Lão Tiên Quyết", 0.86, { khiHuyet: 130, canCot: 45, linhLuc: 52, minhTam: 45 }, "Sinh cơ miên man bất tuyệt, trường tồn cùng nhật nguyệt."],
    ["Bất Hủ Đạo Nguyên Chân Kinh", 0.94, { linhLuc: 64, sucManh: 50, canCot: 50, triTue: 46 }, "Đạo nguyên bất diệt, dù thiên địa sụp đổ vẫn bất hủ."],
    ["Siêu Thoát Hư Võng Đại Đạo Kinh", 1.05, { linhLuc: 78, sucManh: 62, canCot: 60, triTue: 58, khiHuyet: 180 }, "Vượt thoát khỏi lưới Hư Võng, tự lập một phương đại đạo."]
  ];

  // 14 Khống Hỏa (Hạ → Siêu Thoát) — Mở khóa Lò Luyện Đan cho người không có Hỏa Linh Căn
  const KHONG_HOA_SPECS = [
    ["Phàm Hỏa Dẫn Đan Quyết", 0, 0.06, "Thuật khống hỏa cơ bản giúp người không có Hỏa Linh Căn nhóm lửa luyện đan."],
    ["Xích Thán Khống Viêm Thuật", 0, 0.10, "Điều tiết hỏa hầu ổn định, hạn chế cháy dược tính."],
    ["Tam Muội Dẫn Hỏa Lục", 1, 0.14, "Ngưng tụ tam muội hỏa khí, bắt đầu nâng phẩm chất đan dược."],
    ["Linh Diễm Đan Tâm Quyết", 1, 0.18, "Lấy linh lực hóa hỏa ti, cảm ứng chính xác độ chín trong lò."],
    ["Địa Tâm Dung Nham Quyết", 2, 0.22, "Dẫn địa hỏa trầm ổn, giảm mạnh nguy cơ phản hỏa nổ lò."],
    ["Thiên Cương Ly Hỏa Kinh", 2, 0.27, "Ly hỏa tinh thuần rèn luyện linh thảo cao phẩm không hao tổn."],
    ["Cửu Chuyển Tiên Hỏa Điển", 3, 0.32, "Cửu chuyển khống hỏa pháp môn, khai mở đan văn tiên phẩm."],
    ["Chu Tước Thần Viêm Quyết", 3, 0.37, "Mượn ý cảnh thần điểu Chu Tước, tịnh hóa tạp chất đan lò."],
    ["Thánh Hỏa Luyện Thiên Lục", 4, 0.42, "Thánh hỏa dung luyện vạn vật, thành đan dễ xuất hiện dị tượng."],
    ["Phần Thiên Đế Viêm Kinh", 4, 0.47, "Đế viêm ngự lò, áp chế mọi cuồng bạo của tiên thảo cực phẩm."],
    ["Tế Hỏa Phần Đạo Chú", 5, 0.51, "Lấy đạo hỏa tế luyện đan tâm, hóa giải phản phệ luyện đan."],
    ["Trường Sinh Đan Hỏa Quyết", 5, 0.55, "Ngọn lửa ôn nhuận trường sinh, giữ trọn dược lực bất tử thảo."],
    ["Bất Hủ Minh Diễm Chân Kinh", 6, 0.58, "Minh diễm trường tồn bất diệt, luyện hóa thánh dược không sứt mẻ."],
    ["Hỗn Độn Siêu Thoát Luyện Đan Đạo", 7, 0.62, "Vô hỏa thắng hữu hỏa, một niệm thành đan siêu thoát phàm trần."]
  ];

  // 14 Phụ Trợ (Hạ → Siêu Thoát) — Né tránh, Bạo kích, Giảm ô nhiễm
  const PHU_TRO_SPECS = [
    ["Lăng Ba Toái Bộ", 0.02, 0.02, 0.04, "Thân pháp gọn nhẹ giúp né đòn và giữ tâm tĩnh tại."],
    ["Thanh Tâm Phá Chướng Quyết", 0.03, 0.03, 0.06, "Ổn định thần hồn, hạn chế quỷ khí xâm nhập kinh mạch."],
    ["Ảo Ảnh Trục Nguyệt Bộ", 0.04, 0.04, 0.08, "Bước chân hư thực khó lường, dễ tìm kẽ hở chí mạng."],
    ["Linh Mục Phá Vọng Thuật", 0.06, 0.06, 0.10, "Nhìn thấu hư ảnh dị biến, tăng bạo kích và kháng tà."],
    ["Độn Địa Tàng Hình Kinh", 0.07, 0.07, 0.13, "Ẩn giấu khí tức trước quỷ dị, né tránh đòn hiểm."],
    ["Thiên Cương Hộ Tâm Ấn", 0.09, 0.09, 0.16, "Kết ấn hộ tâm ngăn dị hóa, phản đòn sắc bén."],
    ["Súc Địa Thành Thốn Tiên Bộ", 0.11, 0.11, 0.19, "Một bước vượt trăm trượng, thân pháp bậc tiên nhân."],
    ["Thần Thức Trảm Tà Bí Thuật", 0.13, 0.13, 0.22, "Thần thức sắc như đao, đánh thẳng yếu huyệt yêu tà."],
    ["Bất Động Minh Vương Thánh Ấn", 0.15, 0.15, 0.25, "Tâm như bàn thạch giữa Hắc Triều, vạn tà khó xâm."],
    ["Hư Không Đế Bộ", 0.17, 0.17, 0.28, "Đạp nát hư không né kiếp nạn, ra tay tất trúng tử huyệt."],
    ["Tế Đạo Tịnh Thế Bí Lục", 0.19, 0.19, 0.31, "Tẩy trừ ô nhiễm căn nguyên, xoay chuyển họa thành phúc."],
    ["Trường Sinh Du Thần Pháp", 0.21, 0.21, 0.34, "Thần du thái hư, tránh né sát kiếp như trở bàn tay."],
    ["Bất Hủ Kim Thần Hộ Đạo Ấn", 0.23, 0.23, 0.37, "Thần hồn bất hủ miễn nhiễm phần lớn ăn mòn của Phúc Sinh Thiên."],
    ["Siêu Thoát Vô Tướng Thân Pháp", 0.25, 0.26, 0.42, "Vô hình vô tướng, vượt ngoài nhân quả và ô nhiễm thế gian."]
  ];

  function buildCatalog() {
    const list = [];
    MANUAL_TIERS.forEach((tierName, tierIndex) => {
      const tierDef = typeof global.TIER_CONFIG !== "undefined"
        ? global.TIER_CONFIG.getTierDef(tierName)
        : { key: `t${tierIndex}`, lockedSpecial: tierIndex >= 9 };
      const tierKey = tierDef.key || `t${tierIndex}`;
      const isSpecial = tierIndex >= 9; // Đế → Siêu Thoát
      const sourceHint = tierIndex <= 3
        ? "Quái T1–T4 • Thương Hội NPC"
        : (tierIndex <= 8
          ? "Quái/Boss T4–T9 • Ghép Tàn Quyển"
          : "Boss Ẩn • Kỳ Ngộ • Ghép Tàn Quyển T8–T9 • Chế Đồ");

      const ct = CHU_TU_SPECS[tierIndex];
      list.push({
        id: `cp-chutu-${tierKey}`,
        name: ct[0],
        group: "chu-tu",
        slot: "chuTu",
        tier: tierName,
        tierIndex,
        xpBonus: ct[1],
        statBonus: ct[2],
        desc: ct[3],
        isSpecialOnly: isSpecial,
        sourceHint
      });

      const kh = KHONG_HOA_SPECS[tierIndex];
      list.push({
        id: `cp-khonghoa-${tierKey}`,
        name: kh[0],
        group: "khong-hoa",
        slot: "khongHoa",
        tier: tierName,
        tierIndex,
        unlocksAlchemy: true,
        alchemyTierBonus: kh[1],
        furnaceStabilityBonus: kh[2],
        desc: kh[3],
        isSpecialOnly: isSpecial,
        sourceHint
      });

      const pt = PHU_TRO_SPECS[tierIndex];
      list.push({
        id: `cp-phutro-${tierKey}`,
        name: pt[0],
        group: "phu-tro",
        slot: "phuTro",
        tier: tierName,
        tierIndex,
        dodgeBonus: pt[1],
        critBonus: pt[2],
        taintResistPct: pt[3],
        desc: pt[4],
        isSpecialOnly: isSpecial,
        sourceHint
      });
    });
    return list;
  }

  const MANUAL_CATALOG = buildCatalog();
  const MANUAL_MAP = new Map(MANUAL_CATALOG.map((m) => [m.id, m]));

  function getManualById(id) {
    return id ? (MANUAL_MAP.get(String(id)) || null) : null;
  }

  function getAllManuals() {
    return MANUAL_CATALOG;
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    if (!Array.isArray(state.manuals)) {
      state.manuals = [];
    } else {
      state.manuals = Array.from(new Set(state.manuals.filter((id) => MANUAL_MAP.has(id))));
    }
    const eq = (state.equippedManuals && typeof state.equippedManuals === "object" && !Array.isArray(state.equippedManuals))
      ? state.equippedManuals
      : {};
    state.equippedManuals = {
      chuTu: (eq.chuTu && state.manuals.includes(eq.chuTu) && getManualById(eq.chuTu)?.slot === "chuTu") ? eq.chuTu : null,
      khongHoa: (eq.khongHoa && state.manuals.includes(eq.khongHoa) && getManualById(eq.khongHoa)?.slot === "khongHoa") ? eq.khongHoa : null,
      phuTro: (eq.phuTro && state.manuals.includes(eq.phuTro) && getManualById(eq.phuTro)?.slot === "phuTro") ? eq.phuTro : null
    };
    state.manualFragments = Math.max(0, Math.floor(_mf(state.manualFragments, 0)));
    if (!state.furnaceDropCounts || typeof state.furnaceDropCounts !== "object" || Array.isArray(state.furnaceDropCounts)) {
      state.furnaceDropCounts = {};
    }
    return state;
  }

  function getCurrentFloor(state) {
    if (typeof global.getCurrentRealm === "function") {
      return Math.max(1, Math.min(9, Math.floor(_mf(global.getCurrentRealm()?.floor, 1))));
    }
    const idx = Math.max(0, Math.floor(_mf(state?.realmIndex, 0)));
    return Math.max(1, Math.min(9, Math.floor(idx / 9) + 1));
  }

  function getSafeManualTierIndex(floor) {
    // T1: Hạ(0) .. T9: Thánh(8); được phép vượt tới +2 bậc không bị phản phệ
    return Math.max(0, Math.min(8, Math.floor(_mf(floor, 1)) - 1));
  }

  function getEquippedManualObjects(state) {
    normalizeState(state);
    return {
      chuTu: getManualById(state.equippedManuals.chuTu),
      khongHoa: getManualById(state.equippedManuals.khongHoa),
      phuTro: getManualById(state.equippedManuals.phuTro)
    };
  }

  function getFireControlStatus(state) {
    const eq = state ? getEquippedManualObjects(state) : { khongHoa: null };
    const rootName = String(state?.root?.name || "");
    const hasFireRoot = /hỏa/i.test(rootName);
    const manual = eq.khongHoa;
    const unlocked = hasFireRoot || Boolean(manual);
    const source = hasFireRoot && manual
      ? "both"
      : (hasFireRoot ? "root" : (manual ? "manual" : "none"));
    const alchemyTierBonus = (hasFireRoot ? 1 : 0) + _mf(manual?.alchemyTierBonus, 0);
    const furnaceStabilityBonus = Math.min(0.85, (hasFireRoot ? 0.10 : 0) + _mf(manual?.furnaceStabilityBonus, 0));

    let label = "Chưa mở Khống Hỏa (cần Hỏa Linh Căn hoặc Công Pháp Khống Hỏa)";
    if (source === "both") {
      label = `Hỏa Linh Căn + [${manual.name}] (+${alchemyTierBonus} bậc Đan • -${Math.round(furnaceStabilityBonus * 100)}% nổ lò)`;
    } else if (source === "root") {
      label = `Hỏa Linh Căn bẩm sinh (+${alchemyTierBonus} bậc Đan • -${Math.round(furnaceStabilityBonus * 100)}% nổ lò)`;
    } else if (source === "manual") {
      label = `Thuật Khống Hỏa [${manual.name}] (+${alchemyTierBonus} bậc Đan • -${Math.round(furnaceStabilityBonus * 100)}% nổ lò)`;
    }
    return {
      unlocked,
      source,
      hasFireRoot,
      manual,
      alchemyTierBonus,
      furnaceStabilityBonus,
      label
    };
  }

  function getBacklashStatus(state) {
    if (!state) {
      return { active: false, maxExcess: 0, damageTakenBonus: 0, mutGainPerTurn: 0, offending: [], safeMaxTierName: "Thượng" };
    }
    const floor = getCurrentFloor(state);
    const safeBase = getSafeManualTierIndex(floor);
    const safeMaxIdx = Math.min(MANUAL_TIERS.length - 1, safeBase + BACKLASH_SAFE_OFFSET);
    const eq = getEquippedManualObjects(state);
    const offending = [];
    let maxExcess = 0;

    [eq.chuTu, eq.khongHoa, eq.phuTro].forEach((m) => {
      if (!m) return;
      const excess = m.tierIndex - safeMaxIdx;
      if (excess > 0) {
        offending.push({ manual: m, excess });
        if (excess > maxExcess) maxExcess = excess;
      }
    });

    const active = maxExcess > 0;
    const damageTakenBonus = active ? Math.min(0.36, maxExcess * 0.06) : 0;
    const mutGainPerTurn = active ? Math.min(4, maxExcess) : 0;
    return {
      active,
      floor,
      safeMaxIdx,
      safeMaxTierName: MANUAL_TIERS[safeMaxIdx] || "Thánh",
      maxExcess,
      damageTakenBonus,
      mutGainPerTurn,
      offending,
      label: active
        ? `Phản Phệ Vượt Cảnh (+${maxExcess} bậc quá ngưỡng ${MANUAL_TIERS[safeMaxIdx]}): +${Math.round(damageTakenBonus * 100)}% sát thương nhận, +${mutGainPerTurn} Dị Hóa/lượt`
        : ""
    };
  }

  function getActiveBonuses(state) {
    if (!state) {
      return {
        xpBonus: 0,
        statBonus: {},
        dodgeBonus: 0,
        critBonus: 0,
        taintResistPct: 0,
        alchemyTierBonus: 0,
        furnaceStabilityBonus: 0,
        fireControl: getFireControlStatus(null),
        backlash: getBacklashStatus(null)
      };
    }
    const eq = getEquippedManualObjects(state);
    const fireControl = getFireControlStatus(state);
    const backlash = getBacklashStatus(state);

    return {
      xpBonus: Number(eq.chuTu?.xpBonus || 0),
      statBonus: eq.chuTu?.statBonus ? { ...eq.chuTu.statBonus } : {},
      dodgeBonus: Number(eq.phuTro?.dodgeBonus || 0),
      critBonus: Number(eq.phuTro?.critBonus || 0),
      taintResistPct: Number(eq.phuTro?.taintResistPct || 0),
      alchemyTierBonus: fireControl.alchemyTierBonus,
      furnaceStabilityBonus: fireControl.furnaceStabilityBonus,
      fireControl,
      backlash
    };
  }

  function applyBacklashTurnTick(state, logFn, contextLabel = "vận công") {
    if (!state || state.isDead || Number(state.hp) <= 0) return 0;
    const bl = getBacklashStatus(state);
    if (!bl.active || bl.mutGainPerTurn <= 0) return 0;
    state.mutTaint = Math.min(100, Math.max(0, _mf(state.mutTaint, 0) + bl.mutGainPerTurn));
    if (typeof logFn === "function") {
      const names = bl.offending.map((x) => `[${x.manual.name} • ${x.manual.tier}]`).join(", ");
      logFn(`[Phản Phệ Vượt Cảnh] Cưỡng ép ${contextLabel} với ${names} vượt ngưỡng Tầng ${bl.floor} (+${bl.mutGainPerTurn} Dị Hóa).`);
    }
    return bl.mutGainPerTurn;
  }

  function formatManualEffectSummary(manual) {
    if (!manual) return "";
    if (manual.group === "chu-tu") {
      const gd = typeof GAME_DATA !== "undefined" ? GAME_DATA : global.GAME_DATA;
      const labels = (gd && gd.attrLabels) || {};
      const stats = Object.entries(manual.statBonus || {})
        .map(([k, v]) => `+${v} ${labels[k] || k}`)
        .join(", ");
      return `+${Math.round((manual.xpBonus || 0) * 100)}% Tu Vi${stats ? ` • ${stats}` : ""}`;
    }
    if (manual.group === "khong-hoa") {
      return `Mở Khống Hỏa • +${manual.alchemyTierBonus || 0} bậc Đan • -${Math.round((manual.furnaceStabilityBonus || 0) * 100)}% nổ lò`;
    }
    return `+${Math.round((manual.dodgeBonus || 0) * 100)}% Né • +${Math.round((manual.critBonus || 0) * 100)}% Bạo • -${Math.round((manual.taintResistPct || 0) * 100)}% Ô Nhiễm`;
  }

  function getManualPrice(manualId) {
    const m = getManualById(manualId);
    if (!m) return 100;
    if (typeof global.ECONOMY_HELPERS !== "undefined" && typeof global.ECONOMY_HELPERS.getItemValuation === "function") {
      const _vp = _mf(global.ECONOMY_HELPERS.getItemValuation(manualId)?.basePrice, 0); if (_vp > 0) return _vp;
    }
    const base = typeof global.TIER_CONFIG !== "undefined" ? _mf(global.TIER_CONFIG.getTierDef(m.tier)?.priceBase, 65) : 65;
    return Math.round(base * 1.65);
  }

  function learnManual(manualId, state, logFn, sourceLabel = "Cơ duyên") {
    if (!state || state.isDead || Number(state.hp) <= 0 || !manualId) return { ok: false, duplicate: false };
    normalizeState(state);
    const manual = getManualById(manualId);
    if (!manual) return { ok: false, duplicate: false };

    if (state.manuals.includes(manualId)) {
      const floor = getCurrentFloor(state);
      if (floor >= FRAGMENT_MIN_FLOOR) {
        state.manualFragments += 1;
        if (typeof logFn === "function") {
          logFn(`[${sourceLabel}] Đã lĩnh ngộ [${manual.name} • ${manual.tier}], dư ý hóa thành +1 Mảnh Tàn Quyển Công Pháp (${state.manualFragments}/${FRAGMENTS_REQUIRED}).`);
        }
      } else if (typeof global.ECONOMY_HELPERS !== "undefined") {
        const bonusLt = Math.max(15, Math.round(getManualPrice(manualId) * 0.35));
        global.ECONOMY_HELPERS.addLinhThach(state, bonusLt);
        if (typeof logFn === "function") {
          logFn(`[${sourceLabel}] Đã có [${manual.name} • ${manual.tier}] — chuyển nhượng bản sao thu về +${global.ECONOMY_HELPERS.formatLinhThach(bonusLt, { compact: true })}.`);
        }
      }
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return { ok: true, duplicate: true, manual };
    }

    state.manuals.push(manualId);

    // Tự động trang bị nếu ô tương ứng đang trống và không vượt ngưỡng phản phệ
    const slotKey = manual.slot;
    const floor = getCurrentFloor(state);
    const safeMaxIdx = getSafeManualTierIndex(floor) + BACKLASH_SAFE_OFFSET;
    let autoEquipped = false;
    if (!state.equippedManuals[slotKey] && manual.tierIndex <= safeMaxIdx) {
      state.equippedManuals[slotKey] = manualId;
      autoEquipped = true;
      if (typeof global.applyEquipmentStatsAndSync === "function") {
        global.applyEquipmentStatsAndSync(state, true);
      }
    }

    if (typeof logFn === "function") {
      const slotMeta = SLOT_META[slotKey];
      const autoNote = autoEquipped ? ` (đã tự trang bị vào ô ${slotMeta.label})` : " (xem & trang bị ở tab Hồ Sơ)";
      logFn(`[${sourceLabel}] Lĩnh ngộ Công Pháp [${manual.name}] (${manual.tier} • ${slotMeta.label}): ${formatManualEffectSummary(manual)}${autoNote}!`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return { ok: true, duplicate: false, autoEquipped, manual };
  }

  function equipManual(manualId, state, logFn) {
    if (!state || state.isDead || Number(state.hp) <= 0) return false;
    normalizeState(state);
    const manual = getManualById(manualId);
    if (!manual || !state.manuals.includes(manualId)) return false;

    state.equippedManuals[manual.slot] = manualId;
    if (typeof global.applyEquipmentStatsAndSync === "function") {
      global.applyEquipmentStatsAndSync(state, true);
    }
    const bl = getBacklashStatus(state);
    if (typeof logFn === "function") {
      const slotLabel = SLOT_META[manual.slot]?.label || manual.slot;
      const warn = bl.active ? ` ⚠ CẢNH BÁO: ${bl.label}!` : "";
      logFn(`Đã vận chuyển Công Pháp ${slotLabel}: [${manual.name} • ${manual.tier}] (${formatManualEffectSummary(manual)}).${warn}`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function unequipManual(slotKey, state, logFn) {
    if (!state || state.isDead || Number(state.hp) <= 0) return false;
    normalizeState(state);
    if (typeof slotKey !== "string" || !Object.prototype.hasOwnProperty.call(state.equippedManuals, slotKey) || !state.equippedManuals[slotKey]) return false;
    const prev = getManualById(state.equippedManuals[slotKey]);
    state.equippedManuals[slotKey] = null;
    if (typeof global.applyEquipmentStatsAndSync === "function") {
      global.applyEquipmentStatsAndSync(state, true);
    }
    if (typeof logFn === "function" && prev) {
      logFn(`Đã thu hồi Công Pháp [${prev.name} • ${prev.tier}] khỏi ô ${SLOT_META[slotKey]?.label || slotKey}.`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function pickShopManuals(state, count = 2) {
    if (!state) return [];
    const lim = Math.min(12, Math.max(1, Math.floor(_mf(count, 2))));
    normalizeState(state);
    const floor = getCurrentFloor(state);
    // Shop NPC ưu tiên Hạ → Linh (index 0..3)
    const maxTierIdx = Math.min(3, Math.max(1, floor <= 2 ? 1 : (floor <= 4 ? 2 : 3)));
    const pool = MANUAL_CATALOG.filter((m) => m.tierIndex >= 0 && m.tierIndex <= maxTierIdx);
    const picked = [];

    // Nếu người chơi chưa có Khống Hỏa (không có Hỏa Linh Căn và chưa có Công Pháp Khống Hỏa), ưu tiên bày bán 1 quyển Khống Hỏa!
    const fc = getFireControlStatus(state);
    const hasAnyFireManual = state.manuals.some((id) => getManualById(id)?.group === "khong-hoa");
    if (!fc.unlocked && !hasAnyFireManual) {
      const firePool = pool.filter((m) => m.group === "khong-hoa");
      if (firePool.length > 0) {
        picked.push(firePool[Math.floor(Math.random() * firePool.length)].id);
      }
    }

    const rest = pool.filter((m) => !picked.includes(m.id));
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    for (const m of rest) {
      if (picked.length >= lim) break;
      picked.push(m.id);
    }
    return picked;
  }

  function rollManualDropFromFoe(foe, state, logFn) {
    if (!foe || !state || state.isDead || Number(state.hp) <= 0) return null;
    normalizeState(state);

    const floor = getCurrentFloor(state);
    const kind = String(foe.kind || "");
    const isOver = kind.includes("Vượt Cấp");
    const isBoss = kind === "Boss" || isOver;
    const isElite = kind === "Tinh Anh";
    const luckBonus = typeof global.getLuckDropBonus === "function" ? Math.max(0, _mf(global.getLuckDropBonus(state), 0)) : 0;

    let result = null;

    // 1. Tàn Quyển Công Pháp (rớt từ quái/Boss T6+)
    if (floor >= FRAGMENT_MIN_FLOOR) {
      const baseFragChance = isBoss ? 0.48 : (isElite ? 0.26 : 0.14);
      const fragChance = Math.min(0.85, baseFragChance * (1 + luckBonus));
      if (Math.random() < fragChance) {
        const gain = (isBoss && floor >= 8 && Math.random() < 0.30) ? 2 : 1;
        state.manualFragments += gain;
        if (typeof logFn === "function") {
          const readyNote = state.manualFragments >= FRAGMENTS_REQUIRED
            ? " — Đủ mảnh để Ghép Bí Kíp ở tab Hồ Sơ!"
            : "";
          logFn(`★ [Tàn Quyển Công Pháp] Thu thập +${gain} Mảnh Tàn Quyển (${state.manualFragments}/${FRAGMENTS_REQUIRED})${readyNote}`);
        }
        if (typeof global.saveGameState === "function") global.saveGameState(state);
        result = { type: "fragment", count: gain };
      }
    }

    // 2. Drop nguyên quyển Công Pháp theo floorDropCap (T1–T9 tự nhiên tối đa tới Thánh; Đế+ khóa vào Boss ẩn / T9 Vượt Cấp)
    const baseDropChance = isBoss ? 0.34 : (isElite ? 0.18 : 0.085);
    const dropChance = Math.min(0.75, baseDropChance * (1 + luckBonus));
    if (Math.random() < dropChance) {
      const cap = typeof global.TIER_CONFIG !== "undefined"
        ? global.TIER_CONFIG.getFloorDropCap(floor, "manual", kind)
        : { index: Math.min(8, floor - 1 + (isBoss ? 1 : 0)) };
      let maxIdx = Math.max(0, Math.min(8, Math.floor(_mf(cap?.index, Math.min(8, floor - 1 + (isBoss ? 1 : 0)))))); // Khóa rơi tự nhiên tối đa tới Thánh (index 8)

      // Ngoại lệ duy nhất: Boss ẩn hoặc Vượt Cấp tại T9 có tỷ lệ nhỏ chạm bậc Đế (index 9)
      if (floor >= 9 && (isOver || foe.isHiddenBoss) && Math.random() < 0.08) {
        maxIdx = 9;
      }

      const minIdx = Math.max(0, maxIdx - (isBoss ? 1 : 2));
      const targetIdx = minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1));

      // Ưu tiên nhẹ nhóm Khống Hỏa nếu người chơi chưa mở Khống Hỏa
      const fc = getFireControlStatus(state);
      let candidates = MANUAL_CATALOG.filter((m) => m.tierIndex === targetIdx);
      if (!fc.unlocked && Math.random() < 0.48) {
        const fireCands = candidates.filter((m) => m.group === "khong-hoa");
        if (fireCands.length) candidates = fireCands;
      }
      // Ưu tiên quyển chưa sở hữu
      const unowned = candidates.filter((m) => !state.manuals.includes(m.id));
      const pool = unowned.length ? unowned : candidates;
      if (pool.length) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        learnManual(picked.id, state, logFn, `Chiến lợi phẩm ${foe.name}`);
        result = { type: "manual", manual: picked };
      }
    }

    return result;
  }

  function combineFragments(state, logFn) {
    if (!state || state.isDead || Number(state.hp) <= 0) return { ok: false, reason: "Không thể ghép lúc này." };
    normalizeState(state);
    if (state.manualFragments < FRAGMENTS_REQUIRED) {
      const msg = `Cần đủ ${FRAGMENTS_REQUIRED} Mảnh Tàn Quyển Công Pháp để ghép (hiện có ${state.manualFragments}).`;
      if (typeof logFn === "function") logFn(`[Ghép Bí Kíp] ${msg}`);
      return { ok: false, reason: msg };
    }

    state.manualFragments -= FRAGMENTS_REQUIRED;
    const floor = getCurrentFloor(state);
    const safeBase = getSafeManualTierIndex(floor);

    // Ghép đủ 3 mảnh ra Công Pháp bậc cao hơn tầng hiện tại (+1 đến +2 bậc; ở T9 có cơ hội chạm Đế → Siêu Thoát)
    let targetIdx;
    if (floor >= 9) {
      const r = Math.random();
      if (r < 0.04) targetIdx = 13;      // Siêu Thoát (4%)
      else if (r < 0.14) targetIdx = 12; // Bất Hủ (10%)
      else if (r < 0.34) targetIdx = 11; // Trường Sinh (20%)
      else if (r < 0.65) targetIdx = 10; // Tế Đạo (31%)
      else targetIdx = 9;                // Đế (35%)
    } else if (floor === 8) {
      targetIdx = Math.random() < 0.55 ? 9 : 8; // Đế hoặc Thánh
    } else {
      const boost = Math.random() < 0.35 ? 2 : 1;
      targetIdx = Math.min(MANUAL_TIERS.length - 1, safeBase + boost);
    }

    const tierCands = MANUAL_CATALOG.filter((m) => m.tierIndex === targetIdx);
    const unowned = tierCands.filter((m) => !state.manuals.includes(m.id));
    const pool = unowned.length ? unowned : tierCands;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (!picked) {
      state.manualFragments += FRAGMENTS_REQUIRED;
      return { ok: false, reason: "Không tìm thấy bí kíp phù hợp." };
    }

    if (state.manuals.includes(picked.id)) {
      // Đã có hết bậc này -> hoàn 1 mảnh + thưởng Tu Vi lĩnh ngộ
      state.manualFragments += 1;
      const xpBonus = Math.round(120 * Math.pow(1.4, floor - 1));
      state.xp = Math.max(0, _mf(state.xp, 0)) + xpBonus;
      if (typeof logFn === "function") {
        logFn(`[Ghép Bí Kíp] Chắp nối tàn quyển trùng [${picked.name} • ${picked.tier}] — lĩnh ngộ ngược +${xpBonus} Tu Vi và hoàn lại 1 Mảnh Tàn Quyển!`);
      }
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return { ok: true, duplicate: true, manual: picked };
    }

    learnManual(picked.id, state, logFn, "Ghép Tàn Quyển Thành Công");
    if (typeof global.triggerGameFeedback === "function") {
      global.triggerGameFeedback("loot", `Ghép được [${picked.name} • ${picked.tier}]!`);
    }
    return { ok: true, duplicate: false, manual: picked };
  }

  const MANUALS_SYSTEM = Object.freeze({
    version: "2.9.0",
    tiers: MANUAL_TIERS,
    slotMeta: SLOT_META,
    FRAGMENTS_REQUIRED,
    FRAGMENT_MIN_FLOOR,
    BACKLASH_SAFE_OFFSET,
    getAllManuals,
    getManualById,
    getManualPrice,
    normalizeState,
    getCurrentFloor,
    getSafeManualTierIndex,
    getEquippedManualObjects,
    getFireControlStatus,
    getBacklashStatus,
    getActiveBonuses,
    applyBacklashTurnTick,
    formatManualEffectSummary,
    learnManual,
    equipManual,
    unequipManual,
    pickShopManuals,
    rollManualDropFromFoe,
    combineFragments
  });

  global.MANUALS_SYSTEM = MANUALS_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
