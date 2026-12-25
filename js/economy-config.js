/*
 * js/economy-config.js — Cấu Hình Kinh Tế, Linh Thạch & Khung Giá (v2.6.0)
 * Data-Driven: toàn bộ giá gốc theo Phẩm Chất, thuế sàn, biên độ giá, danh sách Soulbound & quầy NPC.
 */
(function (global) {
  "use strict";

  const ECONOMY_CONFIG = Object.freeze({
    currencyName: "Linh Thạch",
    currencyIcon: "💠",
    minOnlineFloor: 2,
    listingFeePct: 0.02,
    marketTaxPct: 0.10,
    npcSellRatio: 0.45,
    priceBandMinMult: 0.40,
    priceBandMaxMult: 3.50,
    npcRotateInterval: 5,
    npcRotatingSlots: 4,
    npcRefreshBaseCost: 25,
    npcRefreshPerFloor: 15,
    blackMarketMinDecay: 30,
    blackMarketWeathers: ["loi-vu", "huyet-nguyet", "am-suong"],
    blackMarketTaintCost: { ghost: 10, mut: 8 },
    linhThachTiers: {
      HA: 1,
      TRUNG: 100,
      THUONG: 10000,
      labels: {
        ha: "Hạ Phẩm",
        trung: "Trung Phẩm",
        thuong: "Thượng Phẩm"
      }
    },
    rarityBasePrices: {
      "Phàm": 35,
      "Hạ": 65,
      "Trung": 115,
      "Thượng": 190,
      "Hoàng": 310,
      "Linh": 320,
      "Huyền": 480,
      "Địa": 560,
      "Thiên": 980,
      "Tiên": 1680,
      "Thần": 2800,
      "Thánh": 4600,
      "Đế": 7600,
      "Tế Đạo": 12500,
      "Trường Sinh": 20000,
      "Bất Hủ": 32000,
      "Trường Sinh Tiên Dược": 28000,
      "Bất Tử Tiên Dược": 42000,
      "Bất Hủ Thánh Dược": 64000,
      "Siêu Thoát": 98000
    },
    categoryPriceMult: {
      consumable: 1.0,
      pill: 1.15,
      herb: 1.25,
      seed: 0.72,
      material: 1.35,
      weapon: 1.45,
      artifact: 1.55,
      manual: 1.65,
      furnace: 1.85
    },
    soulboundIds: [
      "pb-dai-thien-luc-dao-quy",
      "pb-mat-na-dong-tien-tam-truc-loa",
      "vk-tam-to-xuong-song-kiem",
      "vp-huyet-hoan",
      "hoang-kim-quy-hap"
    ],
    fixedNpcShop: [
      { id: "thanh-tam-dan", price: 55 },
      { id: "ho-than-dan", price: 65 },
      { id: "seed-thanh-tam-thao", price: 25 },
      { id: "seed-huyet-linh-chi", price: 75 },
      { id: "vp-ho-mach-linh-dan", price: 150 },
      { id: "vp-huyen-giap-phu", price: 165 },
      { id: "vp-tinh-tam-huong", price: 185 },
      { id: "vp-tay-tuy-dan", price: 420 }
    ],
    blackMarketPool: [
      { id: "vp-cuong-huyet-dan", price: 240 },
      { id: "vp-cuu-menh-huyet-ngoc", price: 420 },
      { id: "cau-loi-phu", price: 320 },
      { id: "mat-nhan-can-thao", price: 360 },
      { id: "mat-dia-long-le", price: 360 },
      { id: "mat-thien-chi-tinh", price: 380 },
      { id: "mat-thien-loi-dich", price: 420 },
      { id: "mat-cuc-am-hon", price: 420 },
      { id: "mat-tran-ma-thuy", price: 420 },
      { id: "mat-hu-vong-hach", price: 460 },
      { id: "mat-me-vong-tinh", price: 460 }
    ],
    junkRarities: ["Phàm", "Hạ"]
  });

  function findItemMeta(itemId) {
    if (!itemId) return null;
    if (typeof global.MANUALS_SYSTEM !== "undefined" && typeof global.MANUALS_SYSTEM.getManualById === "function") {
      const m = global.MANUALS_SYSTEM.getManualById(itemId);
      if (m) {
        return {
          id: m.id,
          name: m.name,
          rarity: m.tier || "Hạ",
          category: "manual",
          desc: m.desc || "",
          isMaterial: false,
          branchOnly: null
        };
      }
    }
    if (typeof ITEM_DATA === "undefined") return null;
    const eq = (ITEM_DATA.equipment || []).find((x) => x.id === itemId);
    if (eq) {
      return {
        id: eq.id,
        name: eq.name || eq.id,
        rarity: eq.rarity || "Phàm",
        category: eq.slot === "artifact" ? "artifact" : "weapon",
        desc: eq.desc || "",
        isMaterial: false,
        branchOnly: eq.branchOnly || null
      };
    }
    const sm = (ITEM_DATA.smAndItems || []).find((x) => x.id === itemId);
    if (sm) {
      if (sm.isFurnace) {
        return {
          id: sm.id,
          name: sm.name || sm.id,
          rarity: sm.rarity || "Phàm",
          category: "furnace",
          desc: sm.desc || "",
          isMaterial: false,
          branchOnly: null
        };
      }
      if (sm.isHerb) {
        return {
          id: sm.id,
          name: sm.name || sm.id,
          rarity: sm.rarity || "Phàm",
          category: "herb",
          desc: sm.desc || "",
          isMaterial: true,
          branchOnly: null
        };
      }
      if (sm.isSeed) {
        return {
          id: sm.id,
          name: sm.name || sm.id,
          rarity: sm.rarity || "Phàm",
          category: "seed",
          desc: sm.desc || "",
          isMaterial: true,
          branchOnly: null
        };
      }
      if (sm.isPill) {
        return {
          id: sm.id,
          name: sm.name || sm.id,
          rarity: sm.rarity || "Phàm",
          category: "pill",
          desc: sm.desc || "",
          isMaterial: false,
          branchOnly: null
        };
      }
      const isSm = String(sm.id).startsWith("sm-") || sm.consumable === false;
      const isMat = Boolean(sm.isMaterial || sm.id === "hoang-kim-quy-hap");
      return {
        id: sm.id,
        name: sm.name || sm.id,
        rarity: sm.rarity || "Phàm",
        category: isSm ? "sm" : (isMat ? "material" : "consumable"),
        desc: sm.desc || "",
        isMaterial: isMat,
        branchOnly: sm.branchOnly || null
      };
    }
    return null;
  }

  function isSoulbound(itemId) {
    if (!itemId) return true;
    if (String(itemId).startsWith("sm-")) return true;
    return ECONOMY_CONFIG.soulboundIds.includes(itemId);
  }

  function isEquipped(itemId, state) {
    if (!itemId || !state) return false;
    if (state.equippedFurnace === itemId) return true;
    return Boolean(state.equipped && (state.equipped.weapon === itemId || state.equipped.artifact === itemId));
  }

  function isTradeable(itemId, state) {
    if (!itemId || isSoulbound(itemId)) return false;
    if (isEquipped(itemId, state)) return false;
    const meta = findItemMeta(itemId);
    if (!meta || meta.category === "sm") return false;
    return true;
  }

  function getItemValuation(itemId) {
    const meta = findItemMeta(itemId);
    const rarity = meta ? meta.rarity : "Phàm";
    const category = meta ? meta.category : "consumable";
    const tierPrice = typeof global.TIER_CONFIG !== "undefined"
      ? Number(global.TIER_CONFIG.getTierDef(rarity)?.priceBase || 0)
      : 0;
    const baseRar = ECONOMY_CONFIG.rarityBasePrices[rarity] || tierPrice || 35;
    const catMult = ECONOMY_CONFIG.categoryPriceMult[category] || 1.0;
    const fixed = ECONOMY_CONFIG.fixedNpcShop.find((x) => x.id === itemId);
    const basePrice = fixed ? fixed.price : Math.round(baseRar * catMult);
    const sellPrice = Math.max(8, Math.round(basePrice * ECONOMY_CONFIG.npcSellRatio));
    const minMarket = Math.max(10, Math.round(basePrice * ECONOMY_CONFIG.priceBandMinMult));
    const maxMarket = Math.max(minMarket + 20, Math.round(basePrice * ECONOMY_CONFIG.priceBandMaxMult));
    return {
      id: itemId,
      name: meta ? meta.name : itemId,
      rarity,
      category,
      desc: meta ? meta.desc : "",
      basePrice,
      sellPrice,
      minMarket,
      maxMarket
    };
  }

  function splitLinhThach(totalHa) {
    const raw = Number(totalHa);
    const total = Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
    const THUONG = ECONOMY_CONFIG.linhThachTiers.THUONG;
    const TRUNG = ECONOMY_CONFIG.linhThachTiers.TRUNG;
    const thuong = Math.floor(total / THUONG);
    const rem = total % THUONG;
    const trung = Math.floor(rem / TRUNG);
    const ha = rem % TRUNG;
    return { thuong, trung, ha, total };
  }

  function formatLinhThach(totalHa, opts = {}) {
    const compact = Boolean(opts.compact);
    const sep = opts.sep || " • ";
    const { thuong, trung, ha, total } = splitLinhThach(totalHa);
    if (total <= 0) return compact ? "0 Hạ" : "0 Hạ Phẩm";
    const parts = [];
    if (thuong > 0) parts.push(`${thuong.toLocaleString("vi-VN")} ${compact ? "Thượng" : "Thượng Phẩm"}`);
    if (trung > 0) parts.push(`${trung.toLocaleString("vi-VN")} ${compact ? "Trung" : "Trung Phẩm"}`);
    if (ha > 0 || parts.length === 0) parts.push(`${ha.toLocaleString("vi-VN")} ${compact ? "Hạ" : "Hạ Phẩm"}`);
    return parts.join(sep);
  }

  function formatLinhThachHtml(totalHa, opts = {}) {
    const compact = opts.compact !== false;
    const { thuong, trung, ha, total } = splitLinhThach(totalHa);
    const titleAttr = `Tổng quy đổi: ${total.toLocaleString("vi-VN")} Hạ Phẩm (1 Trung = 100 Hạ • 1 Thượng = 10.000 Hạ)`;
    if (total <= 0) {
      return `<span class="hv-lt-group" title="${titleAttr}"><span class="hv-lt-chip is-ha">0 ${compact ? "Hạ" : "Hạ Phẩm"}</span></span>`;
    }
    const chips = [];
    if (thuong > 0) chips.push(`<span class="hv-lt-chip is-thuong">${thuong.toLocaleString("vi-VN")} ${compact ? "Thượng" : "Thượng Phẩm"}</span>`);
    if (trung > 0) chips.push(`<span class="hv-lt-chip is-trung">${trung.toLocaleString("vi-VN")} ${compact ? "Trung" : "Trung Phẩm"}</span>`);
    if (ha > 0 || chips.length === 0) chips.push(`<span class="hv-lt-chip is-ha">${ha.toLocaleString("vi-VN")} ${compact ? "Hạ" : "Hạ Phẩm"}</span>`);
    return `<span class="hv-lt-group" title="${titleAttr}">${chips.join("")}</span>`;
  }

  function rollFoeLinhThachDrop(foe, state) {
    const floor = typeof global.getCurrentRealm === "function"
      ? Math.max(1, Math.min(9, Math.floor(Number(global.getCurrentRealm().floor || 1))))
      : 1;
    const kind = String(foe?.kind || "");
    const isOver = kind.includes("Vượt Cấp");
    const isBoss = kind === "Boss" || isOver;
    const isElite = kind === "Tinh Anh";
    const kindMult = isOver ? 2.45 : (kind === "Boss" ? 2.15 : (isElite ? 1.55 : (foe?.isQuyDi ? 1.3 : 1.0)));

    const luckVal = typeof global.getEffectiveAttr === "function"
      ? global.getEffectiveAttr("mayMan", state)
      : Number(state?.attrs?.mayMan || 10);
    const luckMult = 1 + Math.min(0.45, luckVal * 0.002);
    const variance = 0.85 + Math.random() * 0.30;

    let thuong = 0;
    let trung = 0;
    let ha = 0;

    if (floor <= 3) {
      // T1–T3: chỉ rơi Hạ Phẩm
      const baseHa = 10 + (floor - 1) * 14;
      ha = Math.max(6, Math.min(98, Math.round(baseHa * kindMult * luckMult * variance)));
    } else if (floor <= 6) {
      // T4–T6: Hạ Phẩm + Trung Phẩm
      const baseHa = 22 + (floor - 4) * 18;
      ha = Math.max(10, Math.min(95, Math.round(baseHa * (0.9 + Math.random() * 0.35))));
      const trungChance = Math.min(1, (0.35 + (floor - 4) * 0.22) * (isBoss ? 2.6 : (isElite ? 1.7 : 1.0)) * (1 + Math.min(0.25, luckVal * 0.001)));
      if (Math.random() < trungChance) {
        const baseTrung = 1 + (floor - 4) * 1.1;
        trung = Math.max(1, Math.round(baseTrung * kindMult * luckMult * variance));
      }
    } else {
      // T7–T9: Trung Phẩm chủ đạo + tỷ lệ nhỏ Thượng Phẩm
      const baseTrung = 4 + (floor - 7) * 5;
      trung = Math.max(2, Math.round(baseTrung * kindMult * luckMult * variance));
      const thuongBaseChance = floor === 7 ? 0.03 : (floor === 8 ? 0.06 : 0.10);
      const thuongChance = Math.min(0.45, thuongBaseChance * (isBoss ? 2.5 : (isElite ? 1.65 : 1.0)) * (1 + Math.min(0.35, luckVal * 0.0015)));
      if (Math.random() < thuongChance) {
        thuong = (floor === 9 && isBoss && Math.random() < 0.28) ? 2 : 1;
      }
    }

    const total = thuong * ECONOMY_CONFIG.linhThachTiers.THUONG
      + trung * ECONOMY_CONFIG.linhThachTiers.TRUNG
      + ha;
    return {
      total,
      thuong,
      trung,
      ha,
      text: formatLinhThach(total, { compact: true })
    };
  }

  function getFoeLinhThachDrop(foe, state) {
    return rollFoeLinhThachDrop(foe, state).total;
  }

  function getSecretRealmLinhThach(modeId, floor) {
    const f = Math.max(2, Math.min(9, Number(floor || 2)));
    const modeMult = modeId === "tham-uyen-5" ? 1.75 : 1.0;
    if (f <= 3) return Math.round((55 + f * 12) * modeMult);
    if (f <= 6) return Math.round((180 + (f - 3) * 140) * modeMult);
    return Math.round((950 + (f - 6) * 850) * modeMult);
  }

  function getLinhThach(state) {
    const raw = Number(state?.linhThach);
    return Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
  }

  function addLinhThach(state, delta) {
    if (!state) return 0;
    const cur = getLinhThach(state);
    const parsedDelta = Number(delta);
    if (!Number.isFinite(parsedDelta)) {
      state.linhThach = cur;
      return cur;
    }
    const next = Math.max(0, cur + Math.round(parsedDelta));
    state.linhThach = next;
    return next;
  }

  global.ECONOMY_CONFIG = ECONOMY_CONFIG;
  global.ECONOMY_HELPERS = {
    findItemMeta,
    isSoulbound,
    isEquipped,
    isTradeable,
    getItemValuation,
    splitLinhThach,
    formatLinhThach,
    formatLinhThachHtml,
    rollFoeLinhThachDrop,
    getFoeLinhThachDrop,
    getSecretRealmLinhThach,
    getLinhThach,
    addLinhThach
  };
})(typeof window !== "undefined" ? window : globalThis);
