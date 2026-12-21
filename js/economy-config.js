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
    rarityBasePrices: {
      "Phàm": 35,
      "Hạ": 65,
      "Trung": 115,
      "Thượng": 190,
      "Hoàng": 310,
      "Huyền": 480,
      "Địa": 760,
      "Thiên": 1250,
      "Thần": 2200,
      "Siêu Thoát": 3800
    },
    categoryPriceMult: {
      consumable: 1.0,
      material: 1.35,
      weapon: 1.45,
      artifact: 1.55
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
    if (!itemId || typeof ITEM_DATA === "undefined") return null;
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
    if (!itemId || !state || !state.equipped) return false;
    return state.equipped.weapon === itemId || state.equipped.artifact === itemId;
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
    const baseRar = ECONOMY_CONFIG.rarityBasePrices[rarity] || 35;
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

  function getFoeLinhThachDrop(foe, state) {
    const floor = typeof global.getCurrentRealm === "function" ? Math.max(1, Number(global.getCurrentRealm().floor || 1)) : 1;
    const kind = String(foe?.kind || "");
    const kindMult = kind.includes("Vượt Cấp")
      ? 2.4
      : (kind === "Boss" ? 2.1 : (kind === "Tinh Anh" ? 1.55 : (foe?.isQuyDi ? 1.35 : 1.0)));
    const luckVal = typeof global.getEffectiveAttr === "function"
      ? global.getEffectiveAttr("mayMan", state)
      : Number(state?.attrs?.mayMan || 10);
    const luckMult = 1 + Math.min(0.45, luckVal * 0.002);
    const base = 10 + (floor - 1) * 14 + Math.round(Math.pow(floor, 1.55) * 3.5);
    const variance = 0.85 + Math.random() * 0.3;
    return Math.max(5, Math.round(base * kindMult * luckMult * variance));
  }

  function getSecretRealmLinhThach(modeId, floor) {
    const f = Math.max(2, Number(floor || 2));
    const modeMult = modeId === "tham-uyen-5" ? 1.75 : 1.0;
    return Math.round((75 + f * 48) * modeMult);
  }

  function getLinhThach(state) {
    return Math.max(0, Math.floor(Number(state?.linhThach || 0)));
  }

  function addLinhThach(state, delta) {
    if (!state) return 0;
    const next = Math.max(0, getLinhThach(state) + Math.round(Number(delta || 0)));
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
    getFoeLinhThachDrop,
    getSecretRealmLinhThach,
    getLinhThach,
    addLinhThach
  };
})(typeof window !== "undefined" ? window : globalThis);
