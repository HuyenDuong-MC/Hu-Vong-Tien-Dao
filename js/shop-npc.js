/*
 * js/shop-npc.js — Thương Hội NPC, Quầy Luân Phiên & Quầy Cấm Hắc Triều (v2.6.0)
 * Hoạt động mượt cả Offline lẫn Online; mọi trạng thái lưu gọn trong gameState.npcShopState (có fallback).
 */
(function (global) {
  "use strict";

  function getFloor() {
    return typeof global.getCurrentRealm === "function" ? Math.max(1, Number(global.getCurrentRealm().floor || 1)) : 1;
  }

  function getRarityIndex(r) {
    if (typeof ITEM_RARITY_ORDER !== "undefined") {
      const i = ITEM_RARITY_ORDER.indexOf(String(r || ""));
      return i >= 0 ? i : 0;
    }
    return 0;
  }

  function pickRotatingPool(state) {
    const floor = getFloor();
    const maxRarIdx = Math.min(8, floor + 1);
    const minRarIdx = Math.max(0, floor - 3);
    const candidates = [];

    if (typeof ITEM_DATA !== "undefined") {
      (ITEM_DATA.equipment || []).forEach((eq) => {
        if (ECONOMY_HELPERS.isSoulbound(eq.id)) return;
        const rIdx = getRarityIndex(eq.rarity);
        if (rIdx >= minRarIdx && rIdx <= maxRarIdx) {
          if (!eq.branchOnly || [].concat(eq.branchOnly).includes(state.branchId)) {
            candidates.push(eq.id);
          }
        }
      });
      (ITEM_DATA.smAndItems || []).forEach((it) => {
        if (ECONOMY_HELPERS.isSoulbound(it.id)) return;
        if (String(it.id).startsWith("sm-") || it.consumable === false) return;
        const rIdx = getRarityIndex(it.rarity);
        if (rIdx >= minRarIdx && rIdx <= maxRarIdx) {
          candidates.push(it.id);
        }
      });
    }

    const uniq = Array.from(new Set(candidates));
    for (let i = uniq.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
    }
    return uniq.slice(0, ECONOMY_CONFIG.npcRotatingSlots);
  }

  function isBlackMarketOpen(state) {
    const decay = typeof WORLD_DECAY !== "undefined" ? Number(WORLD_DECAY.getDecay() || 0) : 0;
    if (decay >= ECONOMY_CONFIG.blackMarketMinDecay) return true;
    const weatherId = state?.weather?.id || (typeof WEATHER_SYSTEM !== "undefined" && WEATHER_SYSTEM.getCurrent?.(state)?.id) || "";
    return ECONOMY_CONFIG.blackMarketWeathers.includes(weatherId);
  }

  function rollBlackMarketItem() {
    const pool = ECONOMY_CONFIG.blackMarketPool;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function ensureShopState(state) {
    if (!state) return null;
    if (!state.npcShopState || !Array.isArray(state.npcShopState.rotatingIds) || state.npcShopState.rotatingIds.length === 0) {
      const bm = rollBlackMarketItem();
      state.npcShopState = {
        turnsUntilRefresh: ECONOMY_CONFIG.npcRotateInterval,
        rotatingIds: pickRotatingPool(state),
        boughtRotatingIdx: [],
        blackMarketId: bm.id,
        blackMarketPrice: bm.price,
        blackMarketBought: false
      };
    }
    return state.npcShopState;
  }

  function refreshStock(state) {
    const bm = rollBlackMarketItem();
    state.npcShopState = {
      turnsUntilRefresh: ECONOMY_CONFIG.npcRotateInterval,
      rotatingIds: pickRotatingPool(state),
      boughtRotatingIdx: [],
      blackMarketId: bm.id,
      blackMarketPrice: bm.price,
      blackMarketBought: false
    };
    return state.npcShopState;
  }

  const NPC_SHOP = {
    ensureShopState,
    isBlackMarketOpen,

    getRefreshCost() {
      return ECONOMY_CONFIG.npcRefreshBaseCost + (getFloor() - 1) * ECONOMY_CONFIG.npcRefreshPerFloor;
    },

    onExploreTick(state, logFn) {
      if (!state || state.isDead || !state.started) return;
      const shop = ensureShopState(state);
      shop.turnsUntilRefresh = Math.max(0, Number(shop.turnsUntilRefresh || 1) - 1);
      if (shop.turnsUntilRefresh <= 0) {
        refreshStock(state);
        if (typeof logFn === "function") {
          logFn("[Thương Hội NPC] Hàng luân phiên đã cập nhật đợt mới!");
        }
      }
    },

    manualRefresh(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return false;
      const cost = this.getRefreshCost();
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (cur < cost) {
        log(`[Thương Hội] Cần ${cost} Linh Thạch để làm mới quầy (hiện có ${cur}).`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -cost);
      refreshStock(state);
      log(`[Thương Hội] Tốn ${cost} Linh Thạch làm mới Quầy Luân Phiên!`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyFixed(itemId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return false;
      const entry = ECONOMY_CONFIG.fixedNpcShop.find((x) => x.id === itemId);
      if (!entry) return false;
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (cur < entry.price) {
        log(`[Thương Hội] Không đủ ${entry.price} Linh Thạch để mua.`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -entry.price);
      state.inventory.push(entry.id);
      const val = ECONOMY_HELPERS.getItemValuation(entry.id);
      log(`[Thương Hội] Mua [${val.name}] với giá ${entry.price} Linh Thạch.`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyRotating(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return false;
      const shop = ensureShopState(state);
      const idx = Number(slotIdx);
      const itemId = shop.rotatingIds[idx];
      if (!itemId) return false;
      if ((shop.boughtRotatingIdx || []).includes(idx)) {
        log("[Thương Hội] Món hàng luân phiên này đã bán hết — chờ đợt mới hoặc Làm mới.");
        return false;
      }
      const val = ECONOMY_HELPERS.getItemValuation(itemId);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (cur < val.basePrice) {
        log(`[Thương Hội] Cần ${val.basePrice} Linh Thạch để mua [${val.name}].`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -val.basePrice);
      state.inventory.push(itemId);
      shop.boughtRotatingIdx = [...(shop.boughtRotatingIdx || []), idx];
      log(`[Thương Hội] Mua hàng luân phiên [${val.name}] giá ${val.basePrice} Linh Thạch!`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyBlackMarket(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return false;
      if (!isBlackMarketOpen(state)) {
        log("[Quầy Cấm] Chỉ mở khi Suy Tàn Thế Giới ≥ 30% hoặc trong thời tiết đặc biệt.");
        return false;
      }
      const shop = ensureShopState(state);
      if (shop.blackMarketBought || !shop.blackMarketId) {
        log("[Quầy Cấm] Hàng cấm đợt này đã bán hết.");
        return false;
      }
      const price = Number(shop.blackMarketPrice || 300);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (cur < price) {
        log(`[Quầy Cấm] Không đủ ${price} Linh Thạch.`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -price);
      state.inventory.push(shop.blackMarketId);
      shop.blackMarketBought = true;

      const gAdd = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, ECONOMY_CONFIG.blackMarketTaintCost.ghost)
        : ECONOMY_CONFIG.blackMarketTaintCost.ghost;
      const mAdd = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, ECONOMY_CONFIG.blackMarketTaintCost.mut)
        : ECONOMY_CONFIG.blackMarketTaintCost.mut;
      state.ghostTaint = Math.min(100, Number(state.ghostTaint || 0) + gAdd);
      state.mutTaint = Math.min(100, Number(state.mutTaint || 0) + mAdd);

      const val = ECONOMY_HELPERS.getItemValuation(shop.blackMarketId);
      log(`[Quầy Cấm Hắc Triều] Mua [${val.name}] giá ${price} Linh Thạch (+${gAdd} Quỷ Hóa, +${mAdd} Dị Hóa)!`);
      if (typeof global.syncTaintThresholds === "function") global.syncTaintThresholds();
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    sellItem(itemId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return false;
      if (!ECONOMY_HELPERS.isTradeable(itemId, state)) {
        log("[Thương Hội] Vật phẩm này đang đeo hoặc bị khóa linh hồn, không thể thanh lý.");
        return false;
      }
      const invIdx = (state.inventory || []).indexOf(itemId);
      if (invIdx < 0) return false;
      const val = ECONOMY_HELPERS.getItemValuation(itemId);
      state.inventory.splice(invIdx, 1);
      ECONOMY_HELPERS.addLinhThach(state, val.sellPrice);
      log(`[Thương Hội] Thanh lý [${val.name}] thu về +${val.sellPrice} Linh Thạch.`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    sellJunkBatch(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || !state.started) return 0;
      const inv = Array.isArray(state.inventory) ? state.inventory : [];
      const kept = [];
      let count = 0;
      let totalGain = 0;

      inv.forEach((id) => {
        const meta = ECONOMY_HELPERS.findItemMeta(id);
        const canJunk =
          meta &&
          !meta.isMaterial &&
          ECONOMY_CONFIG.junkRarities.includes(meta.rarity) &&
          ECONOMY_HELPERS.isTradeable(id, state);
        if (canJunk) {
          count += 1;
          totalGain += ECONOMY_HELPERS.getItemValuation(id).sellPrice;
        } else {
          kept.push(id);
        }
      });

      if (count === 0) {
        log("[Thương Hội] Không có vật phẩm Phàm/Hạ thừa nào để bán nhanh.");
        return 0;
      }
      state.inventory = kept;
      ECONOMY_HELPERS.addLinhThach(state, totalGain);
      log(`[Thương Hội] Bán nhanh ${count} món Phàm/Hạ thu về +${totalGain} Linh Thạch!`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return count;
    }
  };

  global.NPC_SHOP = NPC_SHOP;
})(typeof window !== "undefined" ? window : globalThis);
