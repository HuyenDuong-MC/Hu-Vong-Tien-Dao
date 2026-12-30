/*
 * js/tier-config.js — Nền Tảng Phẩm Chất Dùng Chung (v2.9.0)
 * Quy chuẩn thống nhất cho:
 *  - Đan Dược (14 bậc): Phàm → Siêu Thoát
 *  - Công Pháp (14 bậc): Hạ → Siêu Thoát
 *  - Linh Thảo (17 bậc): Phàm → Siêu Thoát
 *  - Trang Bị / Pháp Bảo / Lò Luyện Đan (14 bậc): Phàm → Siêu Thoát
 *  - floorDropCap (T1–T9): rơi tự nhiên tối đa tới Thánh; bậc Đế → Siêu Thoát khóa vào Boss ẩn / Kỳ Ngộ / Chế Đồ.
 */
(function (global) {
  "use strict";

  const TIER_DEFS = Object.freeze({
    "Phàm": {
      key: "pham", name: "Phàm", color: "#cbd5e1", bg: "rgba(71, 85, 105, 0.42)", border: "rgba(148, 163, 184, 0.55)",
      bandClass: "nv-rarity-band-ground", priceBase: 35, powerMult: 1.0, lockedSpecial: false
    },
    "Hạ": {
      key: "ha", name: "Hạ", color: "#dcfce7", bg: "rgba(21, 128, 61, 0.36)", border: "rgba(134, 239, 172, 0.62)",
      bandClass: "nv-rarity-band-ground", priceBase: 65, powerMult: 1.18, lockedSpecial: false
    },
    "Trung": {
      key: "trung", name: "Trung", color: "#bbf7d0", bg: "rgba(16, 185, 129, 0.32)", border: "rgba(74, 222, 128, 0.68)",
      bandClass: "nv-rarity-band-ground", priceBase: 115, powerMult: 1.38, lockedSpecial: false
    },
    "Thượng": {
      key: "thuong", name: "Thượng", color: "#99f6e4", bg: "rgba(13, 148, 136, 0.38)", border: "rgba(45, 212, 191, 0.72)",
      bandClass: "nv-rarity-band-ground", priceBase: 190, powerMult: 1.62, lockedSpecial: false
    },
    "Linh": {
      key: "linh", name: "Linh", color: "#bae6fd", bg: "rgba(3, 105, 161, 0.45)", border: "rgba(56, 189, 248, 0.75)",
      bandClass: "nv-rarity-band-spirit", priceBase: 320, powerMult: 1.92, lockedSpecial: false
    },
    "Địa": {
      key: "dia", name: "Địa", color: "#a5b4fc", bg: "rgba(67, 56, 202, 0.44)", border: "rgba(129, 140, 248, 0.75)",
      bandClass: "nv-rarity-band-spirit", priceBase: 560, powerMult: 2.28, lockedSpecial: false
    },
    "Huyền": {
      key: "huyen", name: "Huyền", color: "#cbd5e1", bg: "rgba(78, 70, 96, 0.46)", border: "rgba(156, 144, 184, 0.76)",
      bandClass: "nv-rarity-band-spirit", priceBase: 680, powerMult: 2.42, lockedSpecial: false
    },
    "Hoàng": {
      key: "hoang", name: "Hoàng", color: "#e5d4a1", bg: "rgba(120, 94, 46, 0.46)", border: "rgba(194, 162, 102, 0.78)",
      bandClass: "nv-rarity-band-spirit", priceBase: 820, powerMult: 2.56, lockedSpecial: false
    },
    "Thiên": {
      key: "thien", name: "Thiên", color: "#e9d5ff", bg: "rgba(126, 34, 206, 0.45)", border: "rgba(192, 132, 252, 0.78)",
      bandClass: "nv-rarity-band-spirit", priceBase: 980, powerMult: 2.72, lockedSpecial: false
    },
    "Tiên": {
      key: "tien", name: "Tiên", color: "#fde68a", bg: "rgba(161, 98, 7, 0.46)", border: "rgba(250, 204, 21, 0.78)",
      bandClass: "nv-rarity-band-celestial", priceBase: 1680, powerMult: 3.25, lockedSpecial: false
    },
    "Thánh": {
      key: "thanh", name: "Thánh", color: "#fed7aa", bg: "rgba(194, 65, 12, 0.48)", border: "rgba(251, 146, 60, 0.82)",
      bandClass: "nv-rarity-band-celestial", priceBase: 2800, powerMult: 3.9, lockedSpecial: false
    },
    "Thần": {
      key: "than", name: "Thần", color: "#fecaca", bg: "rgba(185, 28, 28, 0.48)", border: "rgba(248, 113, 113, 0.85)",
      bandClass: "nv-rarity-band-celestial", priceBase: 4600, powerMult: 4.65, lockedSpecial: false
    },
    "Đế": {
      key: "de", name: "Đế", color: "#fef08a", bg: "rgba(133, 77, 14, 0.62)", border: "rgba(253, 224, 71, 0.92)",
      bandClass: "nv-rarity-band-celestial", priceBase: 7600, powerMult: 5.55, lockedSpecial: true
    },
    "Tế Đạo": {
      key: "te-dao", name: "Tế Đạo", color: "#f5d0fe", bg: "rgba(134, 25, 143, 0.58)", border: "rgba(232, 121, 249, 0.9)",
      bandClass: "nv-rarity-band-celestial", priceBase: 12500, powerMult: 6.6, lockedSpecial: true
    },
    "Trường Sinh": {
      key: "truong-sinh", name: "Trường Sinh", color: "#a7f3d0", bg: "rgba(6, 95, 70, 0.62)", border: "rgba(52, 211, 153, 0.92)",
      bandClass: "nv-rarity-band-celestial", priceBase: 20000, powerMult: 7.85, lockedSpecial: true
    },
    "Bất Hủ": {
      key: "bat-hu", name: "Bất Hủ", color: "#fde68a", bg: "rgba(120, 53, 15, 0.68)", border: "rgba(251, 191, 36, 0.95)",
      bandClass: "nv-rarity-band-celestial", priceBase: 32000, powerMult: 9.2, lockedSpecial: true
    },
    "Trường Sinh Tiên Dược": {
      key: "truong-sinh-tien-duoc", name: "Trường Sinh Tiên Dược", color: "#6ee7b7", bg: "rgba(4, 120, 87, 0.62)", border: "rgba(110, 231, 183, 0.92)",
      bandClass: "nv-rarity-band-celestial", priceBase: 28000, powerMult: 8.8, lockedSpecial: true
    },
    "Bất Tử Tiên Dược": {
      key: "bat-tu-tien-duoc", name: "Bất Tử Tiên Dược", color: "#f9a8d4", bg: "rgba(157, 23, 77, 0.62)", border: "rgba(244, 114, 182, 0.92)",
      bandClass: "nv-rarity-band-celestial", priceBase: 42000, powerMult: 10.2, lockedSpecial: true
    },
    "Bất Hủ Thánh Dược": {
      key: "bat-hu-thanh-duoc", name: "Bất Hủ Thánh Dược", color: "#fde047", bg: "rgba(146, 64, 14, 0.68)", border: "rgba(253, 224, 71, 0.95)",
      bandClass: "nv-rarity-band-celestial", priceBase: 64000, powerMult: 11.8, lockedSpecial: true
    },
    "Siêu Thoát": {
      key: "sieu-thoat", name: "Siêu Thoát", color: "#fff7cc", bg: "linear-gradient(135deg, rgba(168,85,247,0.62), rgba(234,179,8,0.62))", border: "rgba(254, 240, 138, 0.96)",
      bandClass: "nv-rarity-band-celestial", priceBase: 98000, powerMult: 14.0, lockedSpecial: true
    }
  });

  // 14 bậc Đan Dược: Phàm → Siêu Thoát (Tiên < Thánh < Thần)
  const PILL_TIERS = Object.freeze([
    "Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên",
    "Tiên", "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh", "Siêu Thoát"
  ]);

  // 14 bậc Công Pháp: Hạ → Siêu Thoát (Tiên < Thánh < Thần)
  const MANUAL_TIERS = Object.freeze([
    "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên", "Tiên",
    "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh", "Bất Hủ", "Siêu Thoát"
  ]);

  // 17 bậc Linh Thảo: Phàm → Siêu Thoát (Tiên < Thánh < Thần)
  const HERB_TIERS = Object.freeze([
    "Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên",
    "Tiên", "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh",
    "Trường Sinh Tiên Dược", "Bất Tử Tiên Dược", "Bất Hủ Thánh Dược", "Siêu Thoát"
  ]);

  // Phẩm chất dùng cho Trang Bị / Lò Luyện Đan (14 bậc giống Đan Dược, tương thích hoàn toàn save cũ)
  const EQUIPMENT_TIERS = PILL_TIERS;

  // Giới hạn phẩm chất rơi tự nhiên theo Tầng (T1–T9).
  // Bậc Đế → Siêu Thoát bị khóa khỏi drop quái thường, chỉ mở qua Boss ẩn / Kỳ Ngộ / Chế Đồ / Ghép Tàn Quyển bậc cao.
  const FLOOR_DROP_CAP = Object.freeze({
    1: { normal: "Hạ",     elite: "Trung",  boss: "Trung",  safeManual: "Hạ" },
    2: { normal: "Trung",  elite: "Thượng", boss: "Thượng", safeManual: "Trung" },
    3: { normal: "Thượng", elite: "Linh",   boss: "Linh",   safeManual: "Thượng" },
    4: { normal: "Linh",   elite: "Địa",    boss: "Địa",    safeManual: "Linh" },
    5: { normal: "Địa",    elite: "Thiên",  boss: "Thiên",  safeManual: "Địa" },
    6: { normal: "Thiên",  elite: "Tiên",   boss: "Tiên",   safeManual: "Thiên" },
    7: { normal: "Tiên",   elite: "Thánh",  boss: "Thánh",  safeManual: "Tiên" },
    8: { normal: "Thánh",  elite: "Thần",   boss: "Thần",   safeManual: "Thánh" },
    9: { normal: "Thần",   elite: "Thần",   boss: "Thần",   safeManual: "Thần" }
  });

  // Quy tắc Lò Luyện Đan chuẩn bị cho Đợt 2 (Luyện Đan)
  const FURNACE_RULES = Object.freeze({
    shopMaxTier: "Thượng",
    shopRareTier: "Linh",
    shopRareChance: 0.04,
    limitedDropStartTier: "Thiên",
    maxPersonalDropsPerFurnace: 2
  });

  const SCALES = Object.freeze({
    pill: PILL_TIERS,
    manual: MANUAL_TIERS,
    herb: HERB_TIERS,
    equipment: EQUIPMENT_TIERS,
    furnace: EQUIPMENT_TIERS
  });

  function getScale(category = "pill") {
    return SCALES[category] || PILL_TIERS;
  }

  function normalizeTierName(nameOrKey) {
    const raw = String(nameOrKey || "").trim();
    if (!raw) return "Phàm";
    if (TIER_DEFS[raw]) return raw;
    const lower = raw.toLowerCase();
    for (const [tierName, def] of Object.entries(TIER_DEFS)) {
      if (def.key === lower || tierName.toLowerCase() === lower) return tierName;
    }
    const legacy = {
      "hoàng": "Hoàng",
      "hoàng phẩm": "Hoàng",
      "huyền": "Huyền",
      "huyền phẩm": "Huyền",
      "phàm phẩm": "Phàm",
      "hạ phẩm": "Hạ",
      "trung phẩm": "Trung",
      "thượng phẩm": "Thượng",
      "linh phẩm": "Linh"
    };
    return legacy[lower] || "Phàm";
  }

  function getTierDef(nameOrKey) {
    const norm = normalizeTierName(nameOrKey);
    return TIER_DEFS[norm] || TIER_DEFS["Phàm"];
  }

  function getTierIndex(category, nameOrKey) {
    const scale = getScale(category);
    const norm = normalizeTierName(nameOrKey);
    const idx = scale.indexOf(norm);
    return idx >= 0 ? idx : 0;
  }

  function getTierByIndex(category, index) {
    const scale = getScale(category);
    const safeIdx = Math.max(0, Math.min(scale.length - 1, Math.floor(Number(index) || 0)));
    return scale[safeIdx];
  }

  function getFloorCapEntry(floor) {
    const f = Math.max(1, Math.min(9, Math.floor(Number(floor) || 1)));
    return FLOOR_DROP_CAP[f] || FLOOR_DROP_CAP[1];
  }

  function getFloorDropCap(floor, category = "manual", foeKind = "normal") {
    const cap = getFloorCapEntry(floor);
    const kindStr = String(foeKind || "").toLowerCase();
    const tierName = (kindStr.includes("boss") || kindStr.includes("vượt cấp"))
      ? cap.boss
      : (kindStr.includes("tinh anh") || kindStr === "elite" ? cap.elite : cap.normal);
    const scale = getScale(category);
    const idx = scale.indexOf(tierName);
    if (idx >= 0) return { name: tierName, index: idx };
    // Fallback an toàn cho bậc không nằm trong scale (vd "Phàm" trên manual)
    return { name: scale[0], index: 0 };
  }

  function isSpecialOnlyTier(nameOrKey) {
    return Boolean(getTierDef(nameOrKey).lockedSpecial);
  }

  function escapeHtml(s) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(s);
    return String(s ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function getBadgeHtml(tierName, extraClass = "") {
    const def = getTierDef(tierName);
    const cls = `hv-tier-badge ${def.bandClass}${extraClass ? ` ${extraClass}` : ""}`;
    return `<span class="${cls}" style="color:${def.color};background:${def.bg};border:1px solid ${def.border};">${escapeHtml(def.name)}</span>`;
  }

  const TIER_CONFIG = Object.freeze({
    version: "9.10.1",
    defs: TIER_DEFS,
    SCALES,
    pill: PILL_TIERS,
    manual: MANUAL_TIERS,
    herb: HERB_TIERS,
    equipment: EQUIPMENT_TIERS,
    furnace: EQUIPMENT_TIERS,
    floorDropCap: FLOOR_DROP_CAP,
    furnaceRules: FURNACE_RULES,
    naturalMaxTier: "Thần",
    getScale,
    normalizeTierName,
    getTierDef,
    getTierIndex,
    getTierByIndex,
    getFloorCapEntry,
    getFloorDropCap,
    isSpecialOnlyTier,
    getBadgeHtml
  });

  global.TIER_CONFIG = TIER_CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
