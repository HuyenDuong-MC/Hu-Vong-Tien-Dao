/*
 * js/brewing-system.js — Logic Nhà Cửa, Ủ Linh Tửu (Date.now()), Túy Ý & Giao Thương Tửu Lâu (Gói 4.2, ?v=9.14.0)
 * - Tách hẳn Đan Đạo: uống rượu dùng activeDrinkBuff riêng (1 khe) + drunkState (0..100), KHÔNG cộng pillToxicity.
 * - Hết hạn thuê nhà KHÔNG xóa vò rượu đang ủ (vẫn cho vào khui/rút), chỉ khóa đặt mẻ mới.
 * - Khóa chống lật giá: mọi giá thu mua rượu/men/món mới BẮT BUỘC < min_market_price.
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.BREWING_SYSTEM = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (global) {
  "use strict";

  var DRUNK_DECAY_PER_MIN = 1.0; // Tự tiêu 1 Túy Ý / phút thực
  var DEEP_AGING_EXTRA_MS = 20 * 60 * 1000; // Ủ Sâu thêm 20 phút thực -> +45% thời lượng buff (tối đa +50%)

  function ensureBrewState(state) {
    if (!state || typeof state !== "object") {
      return { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {} };
    }
    if (!state.brewState || typeof state.brewState !== "object" || Array.isArray(state.brewState)) {
      state.brewState = { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {} };
    }
    var bs = state.brewState;
    bs.learned = Boolean(bs.learned || (state.professions && state.professions.learned && state.professions.learned.brewing));
    bs.level = Math.max(1, Math.min(20, Math.floor(Number(bs.level || 1))));
    bs.xp = Math.max(0, Math.floor(Number(bs.xp || 0)));
    if (!bs.vatSlots || typeof bs.vatSlots !== "object" || Array.isArray(bs.vatSlots)) bs.vatSlots = {};
    if (!bs.discoveredBrews || typeof bs.discoveredBrews !== "object" || Array.isArray(bs.discoveredBrews)) bs.discoveredBrews = {};
    return bs;
  }

  function ensureHousing(state) {
    var ts = (global && global.TOWN_SYSTEM && typeof global.TOWN_SYSTEM.ensureTownState === "function")
      ? global.TOWN_SYSTEM.ensureTownState(state)
      : (state && state.townState ? state.townState : {});
    if (!ts.housing || typeof ts.housing !== "object" || Array.isArray(ts.housing)) {
      ts.housing = { ownedTier: 0, rentedTier: 0, rentedUntil: 0 };
    }
    ts.housing.ownedTier = Math.max(0, Math.min(4, Math.floor(Number(ts.housing.ownedTier || 0))));
    ts.housing.rentedTier = Math.max(0, Math.min(1, Math.floor(Number(ts.housing.rentedTier || 0))));
    ts.housing.rentedUntil = Math.max(0, Math.floor(Number(ts.housing.rentedUntil || 0)));
    return ts.housing;
  }

  function getEffectiveHousingTier(state, nowMs) {
    var h = ensureHousing(state);
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    if (h.ownedTier >= 2) return h.ownedTier;
    if (h.rentedTier >= 1 && h.rentedUntil > now) return 1;
    return 0;
  }

  function hasActiveVats(state) {
    var bs = ensureBrewState(state);
    return Object.keys(bs.vatSlots).some(function (k) {
      return bs.vatSlots[k] && bs.vatSlots[k].recipeId;
    });
  }

  function canEnterHome(state, nowMs) {
    if (getEffectiveHousingTier(state, nowMs) >= 1) return { ok: true, reason: "" };
    if (hasActiveVats(state)) return { ok: true, expiredRentHarvestOnly: true, reason: "Hết hạn thuê — chỉ vào khui vò đã ủ / rút đồ." };
    return { ok: false, reason: "Cần thuê Phòng Tửu Lâu (60 Hạ/3 ngày) hoặc mua Tiểu Xá để vào Nhà Riêng." };
  }

  function getUnlockedVatCount(state, nowMs) {
    var tier = getEffectiveHousingTier(state, nowMs);
    var cfg = global && global.HOUSING_CONFIG;
    return cfg && typeof cfg.getTierDef === "function" ? cfg.getTierDef(tier).vats : (tier === 0 ? 0 : 2);
  }

  function rentRoom(state, rentOptId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var cfg = global && global.HOUSING_CONFIG;
    var t1 = cfg && cfg.getTierDef(1);
    var opt = t1 && Array.isArray(t1.rentOptions)
      ? t1.rentOptions.find(function (o) { return o.id === rentOptId || Number(o.days) === Number(rentOptId); })
      : null;
    if (!opt) return { ok: false, reason: "Gói thuê không hợp lệ." };
    var h = ensureHousing(state);
    if (h.ownedTier >= 2) return { ok: false, reason: "Đã sở hữu nhà riêng, không cần thuê phòng." };
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < opt.costLt) return { ok: false, reason: "Thiếu Linh Thạch (cần " + opt.costLt + " Hạ)." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    state.linhThach = lt - opt.costLt;
    h.rentedTier = 1;
    h.rentedUntil = Math.max(now, h.rentedUntil) + opt.days * 24 * 3600 * 1000;
    log("[Tửu Lâu • Thuê Phòng] Đã thuê Phòng Tửu Lâu +" + opt.days + " ngày (-" + opt.costLt + " Hạ). Mở Nhà Riêng & 2 vò ủ!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, rentedUntil: h.rentedUntil, days: opt.days, costLt: opt.costLt };
  }

  function buyHouse(state, targetTier, logFn) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var cfg = global && global.HOUSING_CONFIG;
    var def = cfg && cfg.getTierDef(targetTier);
    if (!def || def.tier < 2) return { ok: false, reason: "Bậc nhà không hợp lệ." };
    var h = ensureHousing(state);
    if (h.ownedTier >= def.tier) return { ok: false, reason: "Đã sở hữu bậc nhà này hoặc cao hơn." };
    var floor = (global && global.PROFESSION_SYSTEM && typeof global.PROFESSION_SYSTEM.getPlayerFloor === "function")
      ? global.PROFESSION_SYSTEM.getPlayerFloor(state) : 1;
    if (floor < Number(def.minFloor || 1)) {
      return { ok: false, reason: "Cần đạt " + (def.minRealmLabel || ("Tầng " + def.minFloor + "+")) + "." };
    }
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < def.buyCostLt) return { ok: false, reason: "Thiếu Linh Thạch (cần " + def.buyCostLt + " Hạ)." };
    state.linhThach = lt - def.buyCostLt;
    h.ownedTier = def.tier;
    log("[Tư Gia] Đã mua đứt [" + def.name + "] (-" + def.buyCostLt + " Hạ) — mở " + def.vats + " vò ủ rượu!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, ownedTier: def.tier, tierName: def.name };
  }

  function useHomeBedRest(state, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    if (getEffectiveHousingTier(state, nowMs) < 1) return { ok: false, reason: "Cần gia hạn thuê hoặc sở hữu nhà để nghỉ trên giường." };
    var cfg = (global && global.HOUSING_CONFIG && global.HOUSING_CONFIG.BED_REST) || { id: "home-bed-rest", dailyCap: 2, hpHealPct: 0.65, sanityGain: 35 };
    var ts = global.TOWN_SYSTEM.ensureTownState(state, nowMs);
    var used = Math.max(0, Math.floor(Number(ts.dailyStockUsed[cfg.id] || 0)));
    if (used >= cfg.dailyCap) return { ok: false, reason: "Hôm nay đã nghỉ tối đa " + cfg.dailyCap + " lần tại Nhà Riêng." };
    ts.dailyStockUsed[cfg.id] = used + 1;
    ts.homeBedRestUsed = used + 1;
    var amt = Math.max(1, Math.round(Number(state.maxHp || 100) * cfg.hpHealPct));
    if (global && typeof global.healPlayerHp === "function") global.healPlayerHp(amt, state);
    else state.hp = Math.min(Number(state.maxHp || 100), Number(state.hp || 0) + amt);
    var maxSan = Math.max(1, Number(state.maxSanity || 100));
    state.sanity = Math.min(maxSan, Math.round((Number(state.sanity || 0) + cfg.sanityGain) * 10) / 10);
    log("[Nhà Riêng] Nghỉ ngơi hồi +" + amt + " HP & +" + cfg.sanityGain + " Minh Tâm (" + (used + 1) + "/" + cfg.dailyCap + ").");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, hpGain: amt, sanityGain: cfg.sanityGain, used: used + 1, dailyCap: cfg.dailyCap };
  }

  // === Ủ LINH TỬU (DATE.NOW()) ===
  function isRecipeUnlocked(state, recipe) {
    if (!recipe) return false;
    var bs = ensureBrewState(state);
    if (recipe.minBrewLevel && bs.level < recipe.minBrewLevel) return false;
    if (recipe.unlockedByDefault) return true;
    return Boolean(bs.discoveredBrews[recipe.id]);
  }

  function startBrew(state, slotIdx, recipeId, opts, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    opts = opts || {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var tier = getEffectiveHousingTier(state, now);
    var unlockedVats = getUnlockedVatCount(state, now);
    var idx = Math.floor(Number(slotIdx));
    if (tier < 1 || idx < 0 || idx >= unlockedVats) {
      return { ok: false, reason: "Vò #" + (idx + 1) + " đang khóa (cần gia hạn thuê hoặc nâng bậc Nhà Riêng)." };
    }
    var bs = ensureBrewState(state);
    if (!bs.learned) return { ok: false, reason: "Chưa nhập môn Tửu Đạo (bái sư tại Chưởng Quầy Tửu Lâu)." };
    var key = String(idx);
    if (bs.vatSlots[key] && bs.vatSlots[key].recipeId) return { ok: false, reason: "Vò #" + (idx + 1) + " đang có mẻ rượu." };
    var rec = global && global.BREWING_DATA && global.BREWING_DATA.getRecipeById(recipeId);
    if (!rec) return { ok: false, reason: "Không tìm thấy công thức ủ rượu." };
    if (!isRecipeUnlocked(state, rec)) return { ok: false, reason: "Chưa mở khóa công thức [" + rec.name + "]." };
    // Đối chiếu herbId qua ALCHEMY_SYSTEM.resolveHerbDef
    if (global && global.ALCHEMY_SYSTEM && typeof global.ALCHEMY_SYSTEM.resolveHerbDef === "function") {
      if (!global.ALCHEMY_SYSTEM.resolveHerbDef(rec.herbId)) return { ok: false, reason: "Thảo dược công thức không hợp lệ." };
    }
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var yIdx = inv.indexOf(rec.yeastId);
    if (yIdx < 0) return { ok: false, reason: "Thiếu men [" + rec.yeastId + "]." };
    var hIdx = inv.indexOf(rec.herbId);
    if (hIdx < 0) return { ok: false, reason: "Thiếu linh thảo [" + rec.herbId + "]." };
    // Trừ nguyên liệu
    inv.splice(yIdx, 1);
    var hIdx2 = inv.indexOf(rec.herbId);
    if (hIdx2 >= 0) inv.splice(hIdx2, 1);

    var hDef = global && global.HOUSING_CONFIG ? global.HOUSING_CONFIG.getTierDef(tier) : { deepAging: false, brewTimeMult: 1.0 };
    var deepAging = Boolean(opts.deepAging && hDef.deepAging);
    var baseDur = Math.round(rec.durationMs * Number(hDef.brewTimeMult || 1.0));
    var readyAt = now + baseDur + (deepAging ? DEEP_AGING_EXTRA_MS : 0);
    var spoilAt = readyAt + (deepAging ? rec.overfermentMs * 2 : rec.overfermentMs);

    bs.vatSlots[key] = {
      recipeId: rec.id,
      startedAt: now,
      readyAt: readyAt,
      spoilAt: spoilAt,
      deepAging: deepAging
    };
    log("[Hầm Rượu] Đặt mẻ [" + rec.name + "]" + (deepAging ? " (Ủ Sâu Trần Niên)" : "") + " vào Vò #" + (idx + 1) + "!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, slot: bs.vatSlots[key] };
  }

  function collectBrew(state, slotIdx, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var bs = ensureBrewState(state);
    var key = String(Math.floor(Number(slotIdx)));
    var slot = bs.vatSlots[key];
    if (!slot || !slot.recipeId) return { ok: false, reason: "Vò trống." };
    if (now < Number(slot.readyAt || 0)) {
      var leftMin = Math.ceil((slot.readyAt - now) / 60000);
      return { ok: false, reason: "Rượu chưa chín (còn ~" + leftMin + " phút)." };
    }
    var rec = global && global.BREWING_DATA && global.BREWING_DATA.getRecipeById(slot.recipeId);
    var spoiled = Boolean(slot.spoilAt && now > slot.spoilAt);
    var outId = spoiled ? "hu-tuu-chua" : (rec ? rec.outputId : "hu-tuu-chua");
    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(outId);
    // Nếu Ủ Sâu Trần Niên mà không hỏng -> tặng thêm 1 bình (hoặc ghi dấu buff kéo dài)
    var bonusQty = (!spoiled && slot.deepAging) ? 1 : 0;
    if (bonusQty > 0) state.inventory.push(outId);
    delete bs.vatSlots[key];
    var xpAdd = spoiled ? 5 : Number((rec && rec.xpGain) || 15);
    bs.xp += xpAdd;
    var reqXp = 40 + (bs.level - 1) * 35;
    while (bs.level < 20 && bs.xp >= reqXp) {
      bs.xp -= reqXp;
      bs.level += 1;
      reqXp = 40 + (bs.level - 1) * 35;
    }
    log("[Hầm Rượu] Khui Vò #" + (Number(key) + 1) + ": thu " + (1 + bonusQty) + " × [" + outId + "]" + (spoiled ? " (quá hạn!)" : (slot.deepAging ? " (Trần Niên!)" : "")) + " • +" + xpAdd + " XP Tửu Đạo.");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, outId: outId, qty: 1 + bonusQty, spoiled: spoiled, deepAging: Boolean(slot.deepAging) };
  }

  // === TÚY Ý & ACTIVE DRINK BUFF (KHÔNG CỘNG ĐAN ĐỘC) ===
  function getDrunkValue(state, nowMs) {
    if (!state || !state.drunkState) return 0;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var val = Math.max(0, Math.min(100, Number(state.drunkState.value || 0)));
    var upd = Number(state.drunkState.updatedAt || now);
    var elapsedMin = Math.max(0, (now - upd) / 60000);
    return Math.max(0, Math.round((val - elapsedMin * DRUNK_DECAY_PER_MIN) * 10) / 10);
  }

  function getActiveDrinkBuff(state, nowMs) {
    if (!state || !state.activeDrinkBuff || typeof state.activeDrinkBuff !== "object") return null;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    if (Number(state.activeDrinkBuff.expiresAt || 0) <= now) return null;
    return state.activeDrinkBuff;
  }

  function consumeDrink(itemOrState, stateOrItemId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    var item = null;
    var state = null;
    if (itemOrState && typeof itemOrState === "object" && typeof stateOrItemId === "string") {
      state = itemOrState;
      item = global && global.BREWING_DATA && typeof global.BREWING_DATA.getItemById === "function"
        ? global.BREWING_DATA.getItemById(stateOrItemId)
        : null;
    } else {
      item = itemOrState;
      state = stateOrItemId;
    }
    if (!item || !state) return { ok: false, reason: "Vật phẩm không hợp lệ." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var db = item.drinkBuff || null;
    if (db) {
      var curDrunk = getDrunkValue(state, now);
      var nextDrunk = Math.min(100, Math.round((curDrunk + Number(db.drunkAdd || 10)) * 10) / 10);
      state.drunkState = { value: nextDrunk, level: nextDrunk, updatedAt: now };
      // 1 khe duy nhất: uống chai mới ghi đè chai cũ, KHÔNG chạm pillToxicity
      state.activeDrinkBuff = {
        id: item.id,
        drinkId: item.id,
        name: db.name || item.name,
        expiresAt: now + Number(db.durationMs || 15 * 60 * 1000),
        atkPct: Number(db.atkPct || 0),
        defPct: Number(db.defPct || 0),
        dodgeBonusPct: Number(db.dodgeBonusPct || 0),
        critBonusPct: Number(db.critBonusPct || 0),
        moveSpeedPct: Number(db.moveSpeedPct || 0),
        qiRatePct: Number(db.qiRatePct || 0),
        sanitySavePct: Number(db.sanitySavePct || 0),
        summary: db.summary || ""
      };
      log("[Linh Tửu] Uống [" + item.name + "] → " + (db.summary || db.name) + " • Túy Ý: " + nextDrunk + "/100 (không tăng Đan Độc).");
    }
    return { ok: true, drinkId: item.id };
  }

  function getHousingStatus(state, nowMs) {
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var h = ensureHousing(state);
    var effTier = getEffectiveHousingTier(state, now);
    var tDef = (global && global.HOUSING_CONFIG && typeof global.HOUSING_CONFIG.getTierDef === "function")
      ? global.HOUSING_CONFIG.getTierDef(effTier)
      : { tier: effTier, name: "Khách Trọ", vats: 0 };
    return {
      effectiveTier: effTier,
      ownedTier: Math.max(0, Math.floor(Number(h.ownedTier || 0))),
      rentedTier: Math.max(0, Math.floor(Number(h.rentedTier || 0))),
      rentedUntil: Math.max(0, Math.floor(Number(h.rentedUntil || 0))),
      rentActive: Number(h.ownedTier || 0) === 0 && Number(h.rentedUntil || 0) > now,
      tierName: tDef.name || "Khách Trọ",
      vatSlots: Number(tDef.vats || 0)
    };
  }

  function getVatSlotStatus(state, slotIdx, nowMs) {
    var idx = Math.max(0, Math.min(5, Math.floor(Number(slotIdx || 0))));
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var unlockedCount = getUnlockedVatCount(state, now);
    var bs = ensureBrewState(state);
    var vat = (bs.vatSlots && bs.vatSlots[String(idx)]) || null;
    var unlocked = idx < unlockedCount || Boolean(vat && vat.recipeId);
    if (!unlocked) return { unlocked: false, status: "locked", vat: null };
    if (!vat || !vat.recipeId) return { unlocked: true, status: "empty", vat: null };
    if (vat.spoilAt > 0 && now >= vat.spoilAt) return { unlocked: true, status: "spoiled", vat: vat };
    if (now >= vat.readyAt) return { unlocked: true, status: "ready", vat: vat };
    return { unlocked: true, status: "fermenting", vat: vat };
  }

  // === GIAO THƯƠNG KHO RƯỢU QUÁN (TỬU LÂU) ===
  function getTavernWineShop(state, nowMs) {
    var list = (global && global.BREWING_DATA && global.BREWING_DATA.tavernWineShop) || [];
    var ts = global.TOWN_SYSTEM.ensureTownState(state, nowMs);
    var eh = global && global.ECONOMY_HELPERS;
    return list.map(function (entry) {
      var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(entry.id) : null;
      var key = "wine_shop:" + entry.id;
      var bought = Math.max(0, Math.floor(Number(ts.dailyStockUsed[key] || 0)));
      var price = Number(entry.price || (val ? val.basePrice : 40));
      if (val && Number.isFinite(val.minMarket) && Number.isFinite(val.maxMarket)) {
        price = Math.max(val.minMarket, Math.min(val.maxMarket, price));
      }
      return {
        id: entry.id,
        name: val ? val.name : entry.id,
        rarity: val ? val.rarity : "Phàm",
        price: price,
        minMarket: val ? val.minMarket : price,
        maxMarket: val ? val.maxMarket : price,
        dailyCap: entry.dailyCap,
        remaining: Math.max(0, entry.dailyCap - bought)
      };
    });
  }

  function buyTavernWineItem(state, itemId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var shop = getTavernWineShop(state, nowMs);
    var row = shop.find(function (x) { return x.id === itemId; });
    if (!row) return { ok: false, reason: "Không bán món này tại Kho Rượu Quán." };
    if (row.remaining <= 0) return { ok: false, reason: "Hết hạn mức mua hôm nay." };
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < row.price) return { ok: false, reason: "Không đủ Linh Thạch." };
    var ts = global.TOWN_SYSTEM.ensureTownState(state, nowMs);
    state.linhThach = lt - row.price;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(row.id);
    ts.dailyStockUsed["wine_shop:" + row.id] = (row.dailyCap - row.remaining) + 1;
    log("[Kho Rượu Quán] Đã mua 1 × [" + row.name + "] (-" + row.price + " Hạ).");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true };
  }

  // Khóa chống lật giá: giá thu mua rượu/men/món ăn LUÔN < min_market_price
  function getWineBuybackPrice(itemId) {
    var eh = global && global.ECONOMY_HELPERS;
    var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(itemId) : null;
    if (!val) return 0;
    var minM = Math.max(2, Math.floor(Number(val.minMarket || 10)));
    return Math.max(1, Math.min(minM - 2, Math.floor(minM * 0.78)));
  }

  function getWineSellCandidates(state) {
    var inv = Array.isArray(state && state.inventory) ? state.inventory : [];
    var bd = global && global.BREWING_DATA;
    var eh = global && global.ECONOMY_HELPERS;
    if (!bd || typeof bd.getItemById !== "function") return [];
    var counts = Object.create(null);
    inv.forEach(function (id) {
      var it = bd.getItemById(id);
      if (it && it.isDrink) counts[id] = (counts[id] || 0) + 1;
    });
    return Object.keys(counts).map(function (id) {
      var it = bd.getItemById(id);
      var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(id) : null;
      return {
        id: id,
        name: it.name,
        rarity: it.rarity || "Phàm",
        count: counts[id],
        unitPrice: getWineBuybackPrice(id),
        minMarket: val ? val.minMarket : 0
      };
    });
  }

  function sellWineToTavern(state, itemId, qtyOrLogFn, maybeLogFn) {
    var qty = 1;
    var log = function () {};
    if (typeof qtyOrLogFn === "function") {
      log = qtyOrLogFn;
    } else {
      qty = Math.max(1, Math.floor(Number(qtyOrLogFn || 1)));
      if (typeof maybeLogFn === "function") log = maybeLogFn;
    }
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var bItem = global && global.BREWING_DATA && global.BREWING_DATA.getItemById(itemId);
    if (!bItem) return { ok: false, reason: "Kho Rượu Quán chỉ thu mua rượu & men." };
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var sold = 0;
    for (var i = 0; i < qty; i++) {
      var idx = inv.indexOf(itemId);
      if (idx < 0) break;
      inv.splice(idx, 1);
      sold += 1;
    }
    if (sold <= 0) return { ok: false, reason: "Không có trong Kho Đồ." };
    var unitPrice = getWineBuybackPrice(itemId);
    var total = unitPrice * sold;
    state.linhThach = Math.max(0, Math.floor(Number(state.linhThach || 0))) + total;
    log("[Kho Rượu Quán] Đã bán " + sold + " × [" + bItem.name + "] nhận +" + total + " Hạ.");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, qty: sold, price: unitPrice, total: total };
  }

  function getDynamicDecayRumor(state) {
    var decay = (global && global.WORLD_DECAY && typeof global.WORLD_DECAY.getDecay === "function")
      ? global.WORLD_DECAY.getDecay()
      : Number((state && state.worldDecay) || 0);
    if (decay >= 60) {
      return "Suy Tàn đã chạm " + Math.round(decay) + "%! Ngoài vòng R=6 phía Bắc–Tây (U Minh Cổ Trạch / Quỷ Khốc Cổ Trấn) rộ lên Quỷ Diện Hoa & Hồn Ảnh Chi, nhưng Hộ Dược Linh Dị cũng cực kỳ hung hãn.";
    }
    if (decay >= 30) {
      return "Suy Tàn đang ở mức " + Math.round(decay) + "%. Vùng Vọng Thê Biên Giới & Hư Ảnh Trầm Lâm gần đây sau mưa thường mọc Bạch Sương Diệp và Xích Dương Thảo.";
    }
    return "Suy Tàn còn nhẹ (" + Math.round(decay) + "%). Quanh vành đai gần (d ≤ 2) dễ hái Thanh Tâm Thảo và Xích Dương Thảo về ủ mẻ Thanh Phong Mễ Tửu đầu tay.";
  }

  return Object.freeze({
    version: "9.14.0",
    ensureBrewState: ensureBrewState,
    ensureHousing: ensureHousing,
    getEffectiveHousingTier: getEffectiveHousingTier,
    getHousingStatus: getHousingStatus,
    getVatSlotStatus: getVatSlotStatus,
    hasActiveVats: hasActiveVats,
    canEnterHome: canEnterHome,
    getUnlockedVatCount: getUnlockedVatCount,
    rentRoom: rentRoom,
    rentTavernRoom: rentRoom,
    buyHouse: buyHouse,
    buyHouseTier: buyHouse,
    useHomeBedRest: useHomeBedRest,
    isRecipeUnlocked: isRecipeUnlocked,
    startBrew: startBrew,
    collectBrew: collectBrew,
    getDrunkValue: getDrunkValue,
    getActiveDrinkBuff: getActiveDrinkBuff,
    consumeDrink: consumeDrink,
    getTavernWineShop: getTavernWineShop,
    getTavernWineStock: getTavernWineShop,
    buyTavernWineItem: buyTavernWineItem,
    getWineBuybackPrice: getWineBuybackPrice,
    getWineSellCandidates: getWineSellCandidates,
    sellWineToTavern: sellWineToTavern,
    getDynamicDecayRumor: getDynamicDecayRumor,
    getDynamicTavernRumor: getDynamicDecayRumor
  });
});
