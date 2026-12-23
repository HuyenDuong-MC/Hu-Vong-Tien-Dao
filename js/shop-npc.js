/*
 * js/shop-npc.js — Thương Hội NPC, Quầy Luân Phiên & Quầy Cấm Hắc Triều (v2.6.0)
 * Hoạt động mượt cả Offline lẫn Online; mọi trạng thái lưu gọn trong gameState.npcShopState (có fallback).
 */
(function (global) {
  "use strict";

  const _pIdx=v=>v==null||v===""||typeof v==="boolean"||!Number.isInteger(Number(v))?-1:Number(v);
  function getFloor() {
    return typeof global.getCurrentRealm === "function" ? Math.max(1, Number(global.getCurrentRealm()?.floor || 1)) : 1;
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
    return Array.isArray(pool)&&pool.length?pool[Math.floor(Math.random()*pool.length)]:{id:null,price:300};
  }

  function fmtLt(amount) {
    if (typeof ECONOMY_HELPERS !== "undefined" && typeof ECONOMY_HELPERS.formatLinhThach === "function") {
      return ECONOMY_HELPERS.formatLinhThach(amount, { compact: true });
    }
    return `${amount} Linh Thạch`;
  }

  function pickManualPool(state) {
    if (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.pickShopManuals === "function") {
      return MANUALS_SYSTEM.pickShopManuals(state, 2);
    }
    return [];
  }

  function pickFurnacePool(state) {
    if (typeof ALCHEMY_SYSTEM !== "undefined" && typeof ALCHEMY_SYSTEM.pickShopFurnaces === "function") {
      return ALCHEMY_SYSTEM.pickShopFurnaces(state, 2);
    }
    return [];
  }

  function pickSeedPool(state) {
    if (typeof GARDEN_SYSTEM !== "undefined" && typeof GARDEN_SYSTEM.pickShopSeeds === "function") {
      return GARDEN_SYSTEM.pickShopSeeds(state, 2);
    }
    return [];
  }

  function pickMindMethodPool(state) {
    if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.pickShopMindMethods === "function") {
      return MIND_METHODS_SYSTEM.pickShopMindMethods(state);
    }
    return [];
  }

  function ensureShopState(state) {
    if (!state) return null;
    if (!state.npcShopState || typeof state.npcShopState!=="object" || !Array.isArray(state.npcShopState.rotatingIds) || state.npcShopState.rotatingIds.length === 0) {
      const bm = rollBlackMarketItem();
      state.npcShopState = {
        turnsUntilRefresh: ECONOMY_CONFIG.npcRotateInterval,
        rotatingIds: pickRotatingPool(state),
        boughtRotatingIdx: [],
        rotatingManualIds: pickManualPool(state),
        boughtManualIdx: [],
        rotatingMindMethodIds: pickMindMethodPool(state),
        boughtMindMethodIdx: [],
        rotatingFurnaceIds: pickFurnacePool(state),
        boughtFurnaceIdx: [],
        rotatingSeedIds: pickSeedPool(state),
        boughtSeedIdx: [],
        blackMarketId: bm?.id||null,
        blackMarketPrice: Number(bm?.price)>0?Number(bm.price):300,
        blackMarketBought: false
      };
    } else {
      if (!Array.isArray(state.npcShopState.rotatingManualIds) || state.npcShopState.rotatingManualIds.length === 0) {
        state.npcShopState.rotatingManualIds = pickManualPool(state);
        state.npcShopState.boughtManualIdx = [];
      }
      if (!Array.isArray(state.npcShopState.rotatingMindMethodIds) || state.npcShopState.rotatingMindMethodIds.length === 0) {
        state.npcShopState.rotatingMindMethodIds = pickMindMethodPool(state);
        state.npcShopState.boughtMindMethodIdx = [];
      }
      if (!Array.isArray(state.npcShopState.rotatingFurnaceIds) || state.npcShopState.rotatingFurnaceIds.length === 0) {
        state.npcShopState.rotatingFurnaceIds = pickFurnacePool(state);
        state.npcShopState.boughtFurnaceIdx = [];
      }
      if (!Array.isArray(state.npcShopState.rotatingSeedIds) || state.npcShopState.rotatingSeedIds.length === 0) {
        state.npcShopState.rotatingSeedIds = pickSeedPool(state);
        state.npcShopState.boughtSeedIdx = [];
      }
    }
    ["boughtRotatingIdx","boughtManualIdx","boughtMindMethodIdx","boughtFurnaceIdx","boughtSeedIdx"].forEach(k=>{if(!Array.isArray(state.npcShopState[k]))state.npcShopState[k]=[];});
    return state.npcShopState;
  }

  function refreshStock(state) {
    const bm = rollBlackMarketItem();
    state.npcShopState = {
      turnsUntilRefresh: ECONOMY_CONFIG.npcRotateInterval,
      rotatingIds: pickRotatingPool(state),
      boughtRotatingIdx: [],
      rotatingManualIds: pickManualPool(state),
      boughtManualIdx: [],
      rotatingMindMethodIds: pickMindMethodPool(state),
      boughtMindMethodIdx: [],
      rotatingFurnaceIds: pickFurnacePool(state),
      boughtFurnaceIdx: [],
      rotatingSeedIds: pickSeedPool(state),
      boughtSeedIdx: [],
      blackMarketId: bm?.id||null,
      blackMarketPrice: Number(bm?.price)>0?Number(bm.price):300,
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
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return;
      if (typeof GARDEN_SYSTEM !== "undefined" && typeof GARDEN_SYSTEM.onWorldTurnTick === "function") {
        GARDEN_SYSTEM.onWorldTurnTick(state, logFn);
      }
      if (typeof FLAMES_SYSTEM !== "undefined" && typeof FLAMES_SYSTEM.rollFlameDiscoveryOnExplore === "function") {
        FLAMES_SYSTEM.rollFlameDiscoveryOnExplore(state, logFn);
      }
      const shop = ensureShopState(state);
      shop.turnsUntilRefresh = Math.max(0, Number(shop.turnsUntilRefresh || 1) - 1);
      if (shop.turnsUntilRefresh <= 0) {
        refreshStock(state);
        if (typeof logFn === "function") {
          logFn("[Thương Hội NPC] Hàng luân phiên, Bí Tịch, Lò Luyện Đan & Hạt Giống đã cập nhật đợt mới!");
        }
      }
    },

    manualRefresh(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return false;
      const cost = this.getRefreshCost();
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(cur) || cur < cost) {
        log(`[Thương Hội] Cần ${fmtLt(cost)} để làm mới quầy (hiện có ${fmtLt(cur)}).`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -cost);
      refreshStock(state);
      log(`[Thương Hội] Tốn ${fmtLt(cost)} làm mới Quầy Luân Phiên & Bí Tịch Công Pháp!`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyFixed(itemId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return false;
      const entry = ECONOMY_CONFIG.fixedNpcShop.find((x) => x.id === itemId);
      if (!entry) return false;
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(entry.price)) || Number(entry.price) <= 0 || !Number.isFinite(cur) || cur < Number(entry.price)) {
        log(`[Thương Hội] Không đủ ${fmtLt(entry.price)} để mua.`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -entry.price);
      state.inventory.push(entry.id);
      const val = ECONOMY_HELPERS.getItemValuation(entry.id);
      log(`[Thương Hội] Mua [${val.name}] với giá ${fmtLt(entry.price)}.`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyRotating(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return false;
      const shop = ensureShopState(state);
      const idx = _pIdx(slotIdx); if (idx < 0) return false;
      const itemId = shop.rotatingIds[idx];
      if (!itemId) return false;
      if ((shop.boughtRotatingIdx || []).includes(idx)) {
        log("[Thương Hội] Món hàng luân phiên này đã bán hết — chờ đợt mới hoặc Làm mới.");
        return false;
      }
      const val = ECONOMY_HELPERS.getItemValuation(itemId);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(val?.basePrice)) || Number(val.basePrice) <= 0 || !Number.isFinite(cur) || cur < Number(val.basePrice)) {
        log(`[Thương Hội] Cần ${fmtLt(val.basePrice)} để mua [${val.name}].`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -val.basePrice);
      state.inventory.push(itemId);
      shop.boughtRotatingIdx = [...(shop.boughtRotatingIdx || []), idx];
      log(`[Thương Hội] Mua hàng luân phiên [${val.name}] giá ${fmtLt(val.basePrice)}!`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyManual(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started || typeof MANUALS_SYSTEM === "undefined") return false;
      const shop = ensureShopState(state);
      const idx = _pIdx(slotIdx); if (idx < 0) return false;
      const manualId = (shop.rotatingManualIds || [])[idx];
      if (!manualId) return false;
      if ((shop.boughtManualIdx || []).includes(idx)) {
        log("[Thương Hội] Bí tịch này đã được mua — chờ đợt mới hoặc bấm Làm mới.");
        return false;
      }
      const manual = MANUALS_SYSTEM.getManualById(manualId);
      if (!manual) return false;
      MANUALS_SYSTEM.normalizeState(state);
      if (state.manuals.includes(manualId)) {
        log(`[Thương Hội] Bạn đã lĩnh ngộ [${manual.name} • ${manual.tier}] rồi.`);
        return false;
      }
      const price = MANUALS_SYSTEM.getManualPrice(manualId);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isFinite(cur) || cur < Number(price)) {
        log(`[Thương Hội] Cần ${fmtLt(price)} để mua bí tịch [${manual.name}].`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -price);
      if(MANUALS_SYSTEM.learnManual(manualId,state,log,`Thương Hội NPC (-${fmtLt(price)})`)===false){ECONOMY_HELPERS.addLinhThach(state,price);return false;}shop.boughtManualIdx=[...(shop.boughtManualIdx||[]),idx];
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyMindMethod(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started || typeof MIND_METHODS_SYSTEM === "undefined" || typeof MIND_METHODS_CATALOG === "undefined") {
        return false;
      }
      const shop = ensureShopState(state);
      const idx = _pIdx(slotIdx); if (idx < 0) return false;
      const methodId = (shop.rotatingMindMethodIds || [])[idx];
      if (!methodId) return false;
      if ((shop.boughtMindMethodIdx || []).includes(idx)) {
        log("[Thương Hội] Bí Kíp Tâm Pháp này đã bán hết — chờ đợt mới hoặc Làm mới.");
        return false;
      }
      const method = MIND_METHODS_CATALOG.getById(methodId);
      if (!method) return false;
      if (MIND_METHODS_SYSTEM.MIND_SHOP_RULES && method.gradeRank > MIND_METHODS_SYSTEM.MIND_SHOP_RULES.maxNpcGradeRank) {
        log("[Thương Hội] Tâm Pháp bậc Huyền → Thánh không bán tại Shop NPC.");
        return false;
      }
      const price = MIND_METHODS_SYSTEM.getMindMethodShopPrice(methodId, { isStarterSlot: idx === 0 && method.gradeRank === 1 });
      if (price == null) return false;
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isFinite(cur) || cur < Number(price)) {
        log(`[Thương Hội] Cần ${fmtLt(price)} để mua Bí Kíp [${method.name} • ${method.gradeName}].`);
        return false;
      }
      ECONOMY_HELPERS.addLinhThach(state, -price);
      if(MIND_METHODS_SYSTEM.addMindMethodItem(methodId,1,state,log,`Thương Hội NPC (-${fmtLt(price)})`)===false){ECONOMY_HELPERS.addLinhThach(state,price);return false;}shop.boughtMindMethodIdx=[...(shop.boughtMindMethodIdx||[]),idx];
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyFurnace(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started || typeof ALCHEMY_DATA === "undefined") return false;
      const shop = ensureShopState(state);
      const idx = _pIdx(slotIdx); if (idx < 0) return false;
      const furnaceId = (shop.rotatingFurnaceIds || [])[idx];
      if (!furnaceId) return false;
      if ((shop.boughtFurnaceIdx || []).includes(idx)) {
        log("[Thương Hội] Lò Luyện Đan này đã bán hết — chờ đợt mới hoặc Làm mới.");
        return false;
      }
      const furnace = ALCHEMY_DATA.getFurnaceById(furnaceId);
      if (!furnace) return false;
      const val = ECONOMY_HELPERS.getItemValuation(furnaceId);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(val?.basePrice)) || Number(val.basePrice) <= 0 || !Number.isFinite(cur) || cur < Number(val.basePrice)) {
        log(`[Thương Hội] Cần ${fmtLt(val.basePrice)} để mua [${furnace.name}].`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -val.basePrice);
      state.inventory.push(furnaceId);
      shop.boughtFurnaceIdx = [...(shop.boughtFurnaceIdx || []), idx];
      log(`[Thương Hội] Mua Lò Luyện Đan [${furnace.name} • ${furnace.tier}] giá ${fmtLt(val.basePrice)} — đã cất vào Kho Đồ (đặt lên Đan Đài tại tab Động Phủ)!`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    // v3.1.2: Shop NPC chỉ bán nguyên liệu Đúc Lò nhóm Sơ cấp (basic); cấm bán nhóm Hiếm / Lõi Lò cao cấp
    buyFurnaceMaterial(matId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started || typeof ALCHEMY_DATA === "undefined") return false;
      const info = typeof ALCHEMY_DATA.getFurnaceMaterialInfo === "function"
        ? ALCHEMY_DATA.getFurnaceMaterialInfo(matId)
        : null;
      if (!info || info.group !== "basic" || !info.shopAvailable || !(Number(info.shopPrice)>0)) {
        log("[Thương Hội] Nguyên liệu Lò bậc trung/hiếm không bán tại Shop NPC — hãy săn Tinh Anh hoặc Boss!");
        return false;
      }
      const price = Math.max(1, Math.floor(Number(info.shopPrice)));
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isFinite(cur) || cur < Number(price)) {
        log(`[Thương Hội] Cần ${fmtLt(price)} để mua nguyên liệu chế Lò.`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -price);
      state.inventory.push(matId);
      const val = ECONOMY_HELPERS.getItemValuation(matId);
      log(`[Thương Hội] Mua [${val.name}] (Nguyên liệu Đúc Lò Sơ cấp) giá ${fmtLt(price)} vào Kho Đồ!`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buySeed(slotIdx, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started || typeof HERB_DATA === "undefined") return false;
      const shop = ensureShopState(state);
      const idx = _pIdx(slotIdx); if (idx < 0) return false;
      const seedId = (shop.rotatingSeedIds || [])[idx];
      if (!seedId) return false;
      if ((shop.boughtSeedIdx || []).includes(idx)) {
        log("[Thương Hội] Hạt giống này đã bán hết — chờ đợt mới hoặc Làm mới.");
        return false;
      }
      const seed = HERB_DATA.getSeedById(seedId);
      if (!seed) return false;
      const val = ECONOMY_HELPERS.getItemValuation(seedId);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(val?.basePrice)) || Number(val.basePrice) <= 0 || !Number.isFinite(cur) || cur < Number(val.basePrice)) {
        log(`[Thương Hội] Cần ${fmtLt(val.basePrice)} để mua [${seed.name}].`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -val.basePrice);
      state.inventory.push(seedId);
      shop.boughtSeedIdx = [...(shop.boughtSeedIdx || []), idx];
      log(`[Thương Hội] Mua [${seed.name} • ${seed.tier}] giá ${fmtLt(val.basePrice)} — gieo trồng tại Dược Viên (tab Động Phủ)!`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    buyBlackMarket(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return false;
      if (!isBlackMarketOpen(state)) {
        log("[Quầy Cấm] Chỉ mở khi Suy Tàn Thế Giới ≥ 30% hoặc trong thời tiết đặc biệt.");
        return false;
      }
      const shop = ensureShopState(state);
      if (shop.blackMarketBought || !shop.blackMarketId) {
        log("[Quầy Cấm] Hàng cấm đợt này đã bán hết.");
        return false;
      }
      const _bmDef=(ECONOMY_CONFIG.blackMarketPool||[]).find(x=>x&&x.id===shop.blackMarketId),price=Number(_bmDef?.price)>0?Number(_bmDef.price):(Number(shop.blackMarketPrice)>0?Number(shop.blackMarketPrice):300);
      const cur = ECONOMY_HELPERS.getLinhThach(state);
      if (!Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isFinite(cur) || cur < Number(price)) {
        log(`[Quầy Cấm] Không đủ ${fmtLt(price)}.`);
        return false;
      }
      if (!Array.isArray(state.inventory)) state.inventory = [];
      ECONOMY_HELPERS.addLinhThach(state, -price);
      state.inventory.push(shop.blackMarketId);
      shop.blackMarketBought = true;

      const gAdd = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, ECONOMY_CONFIG.blackMarketTaintCost.ghost)
        : ECONOMY_CONFIG.blackMarketTaintCost.ghost;
      const mAdd = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, ECONOMY_CONFIG.blackMarketTaintCost.mut)
        : ECONOMY_CONFIG.blackMarketTaintCost.mut;
      state.ghostTaint=Math.max(0,Math.min(100,(Number(state.ghostTaint)||0)+(Number(gAdd)||0)));
      state.mutTaint=Math.max(0,Math.min(100,(Number(state.mutTaint)||0)+(Number(mAdd)||0)));

      const val = ECONOMY_HELPERS.getItemValuation(shop.blackMarketId);
      log(`[Quầy Cấm Hắc Triều] Mua [${val.name}] giá ${fmtLt(price)} (+${gAdd} Quỷ Hóa, +${mAdd} Dị Hóa)!`);
      if (typeof global.syncTaintThresholds === "function") global.syncTaintThresholds();
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    sellItem(itemId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return false;
      if (!ECONOMY_HELPERS.isTradeable(itemId, state)) {
        log("[Thương Hội] Vật phẩm này đang đeo hoặc bị khóa linh hồn, không thể thanh lý.");
        return false;
      }
      if(!itemId||typeof itemId!=="string"||!Array.isArray(state.inventory))return false;const invIdx=state.inventory.indexOf(itemId);
      if (invIdx < 0) return false;
      const val=ECONOMY_HELPERS.getItemValuation(itemId),_sp=Number(val?.sellPrice);if(!Number.isFinite(_sp)||_sp<0)return false;state.inventory.splice(invIdx,1);ECONOMY_HELPERS.addLinhThach(state,_sp);
      log(`[Thương Hội] Thanh lý [${val.name}] thu về +${fmtLt(val.sellPrice)}.`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    sellJunkBatch(state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || state.isDead || Number(state.hp) <= 0 || !state.started) return 0;
      const inv = Array.isArray(state.inventory) ? state.inventory : [];
      const kept = [];
      let count = 0;
      let totalGain = 0;

      inv.forEach((id) => {
        const meta = ECONOMY_HELPERS.findItemMeta(id);
        const canJunk =
          meta &&
          !meta.isMaterial && !meta.isFurnace && !meta.isQuest && !String(id).startsWith("sm-") && id!=="mat-an-ky-vuc-chu" &&
          ECONOMY_CONFIG.junkRarities.includes(meta.rarity) &&
          ECONOMY_HELPERS.isTradeable(id, state);
        const _jp=canJunk?Number(ECONOMY_HELPERS.getItemValuation(id)?.sellPrice):NaN;if(canJunk&&Number.isFinite(_jp)&&_jp>=0){count+=1;totalGain+=_jp;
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
      log(`[Thương Hội] Bán nhanh ${count} món Phàm/Hạ thu về +${fmtLt(totalGain)}!`);
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return count;
    }
  };

  global.NPC_SHOP = NPC_SHOP;
})(typeof window !== "undefined" ? window : globalThis);
