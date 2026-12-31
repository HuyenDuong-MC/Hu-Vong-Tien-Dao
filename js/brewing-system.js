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
      return { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {}, masteryByRecipe: {} };
    }
    if (!state.brewState || typeof state.brewState !== "object" || Array.isArray(state.brewState)) {
      state.brewState = { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {}, masteryByRecipe: {} };
    }
    var bs = state.brewState;
    bs.learned = Boolean(bs.learned || (state.professions && state.professions.learned && state.professions.learned.brewing));
    bs.level = Math.max(1, Math.min(20, Math.floor(Number(bs.level || 1))));
    bs.xp = Math.max(0, Math.floor(Number(bs.xp || 0)));
    if (!bs.vatSlots || typeof bs.vatSlots !== "object" || Array.isArray(bs.vatSlots)) bs.vatSlots = {};
    if (!bs.discoveredBrews || typeof bs.discoveredBrews !== "object" || Array.isArray(bs.discoveredBrews)) bs.discoveredBrews = {};
    if (!bs.masteryByRecipe || typeof bs.masteryByRecipe !== "object" || Array.isArray(bs.masteryByRecipe)) bs.masteryByRecipe = {};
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

  function getCraftConfig() {
    return (global && global.CRAFT_CONFIG) || null;
  }

  function getMasteryThreshold() {
    var cc = getCraftConfig();
    return (cc && cc.BREW && Number(cc.BREW.MASTERY_PERFECT_THRESHOLD)) || 3;
  }

  function getRecipeMastery(state, recipeId) {
    var bs = ensureBrewState(state);
    var key = String(recipeId || "").trim();
    if (!key) return 0;
    return Math.max(0, Math.floor(Number(bs.masteryByRecipe[key] || 0)));
  }

  function canQuickMasteryBrew(state, recipeId) {
    return getRecipeMastery(state, recipeId) >= getMasteryThreshold();
  }

  function isTruongNienExempt(recipeOrId) {
    var cc = getCraftConfig();
    var list = (cc && cc.BREW && Array.isArray(cc.BREW.EXEMPT_TRUONG_NIEN_IDS)) ? cc.BREW.EXEMPT_TRUONG_NIEN_IDS : ["hu-tuu-chua"];
    if (!recipeOrId) return false;
    if (typeof recipeOrId === "string") return list.indexOf(recipeOrId) !== -1;
    return list.indexOf(recipeOrId.outputId) !== -1 || list.indexOf(recipeOrId.id) !== -1;
  }

  function computeEffectiveDiBienChance(baseChance, resist) {
    var cc = getCraftConfig();
    var maxResist = (cc && cc.BREW && Number(cc.BREW.MAX_DIBIEN_RESIST)) || 0.30;
    var r = Math.max(0, Math.min(maxResist, Number(resist || 0)));
    var b = Math.max(0, Math.min(1, Number(baseChance || 0)));
    return Math.max(0, Math.min(1, Number((b * (1 - r)).toFixed(4))));
  }

  function normalizeCraftResult(raw, rec) {
    if (!raw || typeof raw !== "object") return null;
    var cc = getCraftConfig();
    var maxBonusMs = (cc && cc.BREW && Number(cc.BREW.MAX_BONUS_AGE_MS)) || (30 * 60 * 1000);
    var maxResist = (cc && cc.BREW && Number(cc.BREW.MAX_DIBIEN_RESIST)) || 0.30;
    var score = Math.max(0, Math.min(100, Math.round(Number(raw.score || 0))));
    var tierDef = null;
    if (raw.tier && cc && typeof cc.getQualityTierById === "function") {
      tierDef = cc.getQualityTierById(raw.tier);
    } else if (cc && typeof cc.resolveQualityTier === "function") {
      tierDef = cc.resolveQualityTier(score);
    }
    var tierId = (tierDef && tierDef.id) || (raw.tier === "perfect" || raw.tier === "good" || raw.tier === "normal" ? raw.tier : "normal");
    var bonusMs = raw.bonusAgeMs != null ? Number(raw.bonusAgeMs) : (tierDef ? Number(tierDef.bonusAgeMs || 0) : 0);
    var resist = raw.diBienResist != null ? Number(raw.diBienResist) : (tierDef ? Number(tierDef.diBienResist || 0) : 0);
    bonusMs = Math.max(0, Math.min(maxBonusMs, Math.floor(Number.isFinite(bonusMs) ? bonusMs : 0)));
    resist = Math.max(0, Math.min(maxResist, Number.isFinite(resist) ? resist : 0));
    if (isTruongNienExempt(rec)) {
      bonusMs = 0;
      resist = 0;
    }
    return {
      tier: tierId,
      label: (tierDef && tierDef.label) || String(raw.label || tierId),
      score: score,
      bonusAgeMs: bonusMs,
      diBienResist: Number(resist.toFixed(4)),
      mode: String(raw.mode || "manual")
    };
  }

  function validateStartBrew(state, slotIdx, recipeId, nowMs) {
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
    if (global && global.ALCHEMY_SYSTEM && typeof global.ALCHEMY_SYSTEM.resolveHerbDef === "function") {
      if (!global.ALCHEMY_SYSTEM.resolveHerbDef(rec.herbId)) return { ok: false, reason: "Thảo dược công thức không hợp lệ." };
    }
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    if (inv.indexOf(rec.yeastId) < 0) return { ok: false, reason: "Thiếu men [" + rec.yeastId + "]." };
    if (inv.indexOf(rec.herbId) < 0) return { ok: false, reason: "Thiếu linh thảo [" + rec.herbId + "]." };
    return { ok: true, reason: "", recipe: rec, tier: tier, slotIdx: idx, key: key, now: now };
  }

  function startBrew(state, slotIdx, recipeId, opts, logFn, nowMs, craftResultArg) {
    var log = typeof logFn === "function" ? logFn : function () {};
    opts = opts || {};
    var chk = validateStartBrew(state, slotIdx, recipeId, nowMs);
    if (!chk.ok) return { ok: false, reason: chk.reason };

    var bs = ensureBrewState(state);
    var rec = chk.recipe;
    var tier = chk.tier;
    var idx = chk.slotIdx;
    var key = chk.key;
    var now = chk.now;

    var rawCraft = craftResultArg || opts.craftResult || null;
    if (opts.mode === "quick_mastery") {
      if (!canQuickMasteryBrew(state, rec.id)) {
        return { ok: false, reason: "Cần đạt " + getMasteryThreshold() + "/" + getMasteryThreshold() + " Hoàn Hảo công thức này để mở Ủ Nhanh Thuần Thục." };
      }
      var cc = getCraftConfig();
      rawCraft = (cc && typeof cc.buildQuickMasteryResult === "function")
        ? cc.buildQuickMasteryResult()
        : { tier: "good", label: "Thuận Tay", score: 75, bonusAgeMs: 15 * 60 * 1000, diBienResist: 0.15, mode: "quick_mastery" };
    }
    var craft = normalizeCraftResult(rawCraft, rec);

    // Trừ nguyên liệu (chỉ xảy ra sau khi mọi điều kiện & chế tác đã chốt)
    var inv = state.inventory;
    var yIdx = inv.indexOf(rec.yeastId);
    if (yIdx >= 0) inv.splice(yIdx, 1);
    var hIdx2 = inv.indexOf(rec.herbId);
    if (hIdx2 >= 0) inv.splice(hIdx2, 1);

    var hDef = global && global.HOUSING_CONFIG ? global.HOUSING_CONFIG.getTierDef(tier) : { deepAging: false, brewTimeMult: 1.0 };
    var deepAging = Boolean(opts.deepAging && hDef.deepAging);
    var baseDur = Math.round(rec.durationMs * Number(hDef.brewTimeMult || 1.0));
    var readyAt = now + baseDur + (deepAging ? DEEP_AGING_EXTRA_MS : 0);
    // Ủ Sâu Trường Niên (Tiểu Viện+) không bị quá hạn spoil để tích tuổi đến 168h
    var spoilAt = deepAging ? 0 : (readyAt + rec.overfermentMs);

    var bonusAgeMs = craft ? Math.min(168 * 3600 * 1000, craft.bonusAgeMs) : 0;
    bs.vatSlots[key] = {
      recipeId: rec.id,
      startedAt: now,
      readyAt: readyAt,
      spoilAt: spoilAt,
      deepAging: deepAging,
      boostedAt: 0,
      boostCountToday: 0,
      bonusAgeMs: bonusAgeMs,
      diBien: false,
      decayCheckedTier: "",
      craftQuality: craft ? craft.tier : null,
      craftScore: craft ? craft.score : 0,
      craftDiBienResist: craft ? craft.diBienResist : 0
    };

    if (craft && craft.tier === "perfect" && craft.mode !== "quick_mastery") {
      bs.masteryByRecipe[rec.id] = Math.min(999, getRecipeMastery(state, rec.id) + 1);
    }

    var craftTag = craft
      ? (" [" + craft.label + (bonusAgeMs > 0 ? (" +" + Math.round(bonusAgeMs / 60000) + "p") : "") + "]")
      : "";
    log("[Hầm Rượu] Đặt mẻ [" + rec.name + "]" + (deepAging ? " (Ủ Sâu Trường Niên)" : "") + craftTag + " vào Vò #" + (idx + 1) + "!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, slot: bs.vatSlots[key], craft: craft, mastery: getRecipeMastery(state, rec.id) };
  }

  // === TRƯỜNG NIÊN (DATE.NOW()) & RỦI RO WORLD_DECAY ===
  function getMaxAllowedRealmInfo(state, nowMs) {
    var bd = global && global.BREWING_DATA;
    var tiers = (bd && bd.BREW_REALM_TIERS) || [];
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var hTier = getEffectiveHousingTier(state, now);
    var bs = ensureBrewState(state);
    var isSpec = Boolean(state && state.professions && state.professions.specializedId === "brewing");
    var maxOrder = 0;
    var capReason = "";
    for (var i = 1; i < tiers.length; i++) {
      var t = tiers[i];
      if (hTier < t.minHousingTier) {
        capReason = "Chạm trần nhà (cần bậc " + t.minHousingTier + " để lên " + t.label + ")";
        break;
      }
      if (bs.level < t.minBrewLevel) {
        capReason = "Chạm trần Tửu Đạo (cần Lv." + t.minBrewLevel + " để lên " + t.label + ")";
        break;
      }
      if (t.requireSpecialized && !isSpec) {
        capReason = "Cần Chuyên Tinh Tửu Đạo để đột phá " + t.label;
        break;
      }
      maxOrder = t.order;
    }
    return { maxOrder: maxOrder, capReason: capReason, housingTier: hTier, brewLevel: bs.level, isSpecialized: isSpec };
  }

  function evaluateVatQuality(state, slot, nowMs) {
    var bd = global && global.BREWING_DATA;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    if (!slot || !slot.recipeId || !bd || !Array.isArray(bd.BREW_REALM_TIERS)) {
      return { t: "pham", p: 0, d: false, ageH: 0, step: 0, label: "Phàm Tửu", progressPct: 0, nextTarget: null, capReason: "" };
    }
    var readyAt = Number(slot.readyAt || 0);
    if (now < readyAt) {
      return { t: "pham", p: 0, d: Boolean(slot.diBien), ageH: 0, step: 0, label: "Đang lên men", progressPct: 0, nextTarget: null, capReason: "" };
    }
    var recDef = bd && typeof bd.getRecipeById === "function" ? bd.getRecipeById(slot.recipeId) : null;
    if (isTruongNienExempt(slot.recipeId) || isTruongNienExempt(recDef)) {
      return { t: "pham", p: 0, d: false, ageH: 0, step: 0, order: 0, label: "Phàm Tửu (Miễn Trường Niên)", progressPct: 0, nextTarget: null, capReason: "Hủ Tửu Chua miễn Trường Niên" };
    }
    var rawAgeMs = Math.max(0, now - readyAt) + Math.max(0, Number(slot.bonusAgeMs || 0));
    var maxH = Number(bd.MAX_AGE_HOURS || 168);
    var ageH = Math.min(maxH, Math.round((rawAgeMs / 3600000) * 100) / 100);
    var capInfo = getMaxAllowedRealmInfo(state, now);
    var tiers = bd.BREW_REALM_TIERS;

    var bestT = "pham";
    var bestP = 0;
    var bestOrder = 0;
    var prevHours = 0;
    var nextTarget = null;
    var hitCapReason = "";

    for (var ti = 1; ti < tiers.length; ti++) {
      var td = tiers[ti];
      if (td.order > capInfo.maxOrder) {
        if (!hitCapReason) hitCapReason = capInfo.capReason;
        break;
      }
      for (var pi = 0; pi < 4; pi++) {
        var reqH = Number(td.hours[pi]);
        if (ageH >= reqH) {
          bestT = td.id;
          bestP = pi;
          bestOrder = td.order;
          prevHours = reqH;
        } else if (!nextTarget) {
          nextTarget = {
            t: td.id,
            p: pi,
            label: bd.formatQualityLabel(td.id, pi, false),
            targetHours: reqH,
            remainingMs: Math.max(0, Math.round((reqH - ageH) * 3600000))
          };
        }
      }
    }

    // Kiểm rủi ro worldDecay read-only (1 lần mỗi đại bậc dia..tien nếu hầm chưa đạt Đại Trạch)
    if (bestOrder >= 4 && !slot.diBien && slot.decayCheckedTier !== bestT) {
      slot.decayCheckedTier = bestT;
      var decayVal = (global && global.WORLD_DECAY && typeof global.WORLD_DECAY.getDecay === "function")
        ? Number(global.WORLD_DECAY.getDecay() || 0)
        : Number((state && state.worldDecay) || 0);
      if (decayVal >= 55 && capInfo.housingTier < 4) {
        var resist = Math.max(0, Math.min(0.30, Number(slot.craftDiBienResist || 0)));
        var effChance = computeEffectiveDiBienChance(1.0, resist);
        if (effChance >= 1.0 || Math.random() < effChance) {
          slot.diBien = true;
        }
      }
    }

    var progressPct = 100;
    if (nextTarget) {
      var span = Math.max(0.1, nextTarget.targetHours - prevHours);
      progressPct = Math.max(0, Math.min(99, Math.round(((ageH - prevHours) / span) * 100)));
    }
    var step = bd.getStepForTierSub(bestT, bestP);
    return {
      t: bestT,
      p: bestP,
      d: Boolean(slot.diBien),
      ageH: Math.round(ageH * 10) / 10,
      step: step,
      order: bestOrder,
      label: bd.formatQualityLabel(bestT, bestP, Boolean(slot.diBien)),
      progressPct: progressPct,
      nextTarget: nextTarget,
      capReason: nextTarget ? "" : hitCapReason
    };
  }

  function makeBatchKey(rec) {
    if (!rec || typeof rec !== "object") return "pham|0|0";
    var t = String(rec.t || "pham");
    var p = Math.max(0, Math.min(3, Math.floor(Number(rec.p || 0))));
    var d = rec.d ? 1 : 0;
    return t + "|" + p + "|" + d;
  }

  function parseBatchKey(key) {
    var parts = String(key || "pham|0|0").split("|");
    return {
      t: parts[0] || "pham",
      p: Math.max(0, Math.min(3, Math.floor(Number(parts[1] || 0)))),
      d: parts[2] === "1"
    };
  }

  function pushBrewBatchMeta(state, itemId, rec) {
    if (!state || !itemId || itemId === "hu-tuu-chua") return;
    if (!state.brewBatchMeta || typeof state.brewBatchMeta !== "object") state.brewBatchMeta = {};
    if (!Array.isArray(state.brewBatchMeta[itemId])) state.brewBatchMeta[itemId] = [];
    state.brewBatchMeta[itemId].push({
      t: String((rec && rec.t) || "pham"),
      p: Math.max(0, Math.min(3, Math.floor(Number((rec && rec.p) || 0)))),
      d: Boolean(rec && rec.d),
      ageH: Math.max(0, Math.min(168, Math.round(Number((rec && rec.ageH) || 0) * 10) / 10))
    });
    if (state.brewBatchMeta[itemId].length > 20) {
      state.brewBatchMeta[itemId] = state.brewBatchMeta[itemId].slice(-20);
    }
  }

  function getBrewBatchGroups(state, itemId) {
    var inv = Array.isArray(state && state.inventory) ? state.inventory : [];
    var totalCount = 0;
    for (var i = 0; i < inv.length; i++) {
      if (inv[i] === itemId) totalCount += 1;
    }
    if (totalCount <= 0) return [];
    var bd = global && global.BREWING_DATA;
    var metaArr = (state && state.brewBatchMeta && Array.isArray(state.brewBatchMeta[itemId]))
      ? state.brewBatchMeta[itemId]
      : [];
    var map = Object.create(null);
    var tagged = Math.min(totalCount, metaArr.length);
    for (var j = 0; j < tagged; j++) {
      var rec = metaArr[j];
      var bk = makeBatchKey(rec);
      if (!map[bk]) {
        map[bk] = {
          batchKey: bk,
          t: rec.t || "pham",
          p: Number(rec.p || 0),
          d: Boolean(rec.d),
          ageH: Number(rec.ageH || 0),
          count: 0,
          label: bd ? bd.formatQualityLabel(rec.t, rec.p, rec.d) : bk,
          order: bd ? bd.getRealmTierDef(rec.t).order : 0,
          step: bd ? bd.getStepForTierSub(rec.t, rec.p) : 0
        };
      }
      map[bk].count += 1;
    }
    var untagged = totalCount - tagged;
    if (untagged > 0) {
      var defKey = "pham|0|0";
      if (!map[defKey]) {
        map[defKey] = {
          batchKey: defKey,
          t: "pham",
          p: 0,
          d: false,
          ageH: 0,
          count: 0,
          label: bd ? bd.formatQualityLabel("pham", 0, false) : "Phàm Tửu",
          order: 0,
          step: 0
        };
      }
      map[defKey].count += untagged;
    }
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      if (b.step !== a.step) return b.step - a.step;
      if (b.d !== a.d) return b.d ? 1 : -1;
      return b.count - a.count;
    });
  }

  function popBrewBatchRecord(state, itemId, batchKey) {
    if (!state || !itemId || !state.brewBatchMeta || !Array.isArray(state.brewBatchMeta[itemId])) {
      return batchKey ? parseBatchKey(batchKey) : { t: "pham", p: 0, d: false, ageH: 0 };
    }
    var arr = state.brewBatchMeta[itemId];
    if (batchKey) {
      for (var i = 0; i < arr.length; i++) {
        if (makeBatchKey(arr[i]) === batchKey) {
          var hit = arr.splice(i, 1)[0];
          if (arr.length === 0) delete state.brewBatchMeta[itemId];
          return hit;
        }
      }
      return parseBatchKey(batchKey);
    }
    var first = arr.shift() || { t: "pham", p: 0, d: false, ageH: 0 };
    if (arr.length === 0) delete state.brewBatchMeta[itemId];
    return first;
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
    var qual = spoiled ? { t: "pham", p: 0, d: false, ageH: 0, label: "Phàm Tửu" } : evaluateVatQuality(state, slot, now);

    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(outId);
    var bonusQty = (!spoiled && slot.deepAging) ? 1 : 0;
    if (bonusQty > 0) state.inventory.push(outId);

    // Chốt cứng phẩm cấp vào brewBatchMeta (miễn hu-tuu-chua; không tự lên tuổi trong túi)
    if (!spoiled && outId !== "hu-tuu-chua") {
      for (var q = 0; q < 1 + bonusQty; q++) {
        pushBrewBatchMeta(state, outId, qual);
      }
    }

    delete bs.vatSlots[key];
    var xpAdd = spoiled ? 5 : Number((rec && rec.xpGain) || 15) + Math.floor(Number(qual.step || 0) * 1.5);
    bs.xp += xpAdd;
    var reqXp = 40 + (bs.level - 1) * 35;
    while (bs.level < 20 && bs.xp >= reqXp) {
      bs.xp -= reqXp;
      bs.level += 1;
      reqXp = 40 + (bs.level - 1) * 35;
    }
    log("[Hầm Rượu] Khui Vò #" + (Number(key) + 1) + ": thu " + (1 + bonusQty) + " × [" + outId + "]" + (spoiled ? " (quá hạn!)" : " [" + qual.label + "]") + " • +" + xpAdd + " XP Tửu Đạo.");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, outId: outId, qty: 1 + bonusQty, spoiled: spoiled, deepAging: Boolean(slot.deepAging), quality: qual };
  }

  // === THÚC Ủ TẠI BẾP CHƯNG CẤT ===
  function syncBoostDay(state, nowMs) {
    var bs = ensureBrewState(state);
    var today = (global && global.TOWN_SYSTEM && typeof global.TOWN_SYSTEM.getDayKey === "function")
      ? global.TOWN_SYSTEM.getDayKey(nowMs)
      : new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now()).toISOString().slice(0, 10);
    if (bs.boostDayKey !== today) {
      bs.boostDayKey = today;
      bs.boostDailyUsed = 0;
      Object.keys(bs.vatSlots || {}).forEach(function (k) {
        if (bs.vatSlots[k]) bs.vatSlots[k].boostCountToday = 0;
      });
    }
    return bs;
  }

  function boostVat(state, slotIdx, costOptId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var bd = global && global.BREWING_DATA;
    var cfg = (bd && bd.BOOST_CONFIG) || { dailyCapTotal: 3, dailyCapPerVat: 1, minBonusHours: 0.5, maxBonusHours: 6, costOptions: [] };
    var bs = syncBoostDay(state, now);
    if (bs.boostDailyUsed >= cfg.dailyCapTotal) {
      return { ok: false, reason: "Đã dùng hết " + cfg.dailyCapTotal + " lượt Thúc Ủ hôm nay." };
    }
    var key = String(Math.floor(Number(slotIdx)));
    var slot = bs.vatSlots[key];
    if (!slot || !slot.recipeId) return { ok: false, reason: "Vò #" + (Number(key) + 1) + " đang trống." };
    if (slot.spoilAt && now > slot.spoilAt) return { ok: false, reason: "Vò đã quá hạn, hãy khui bỏ trước." };
    if (Number(slot.boostCountToday || 0) >= cfg.dailyCapPerVat) {
      return { ok: false, reason: "Vò #" + (Number(key) + 1) + " đã được Thúc Ủ hôm nay (tối đa 1 lần/vò/ngày)." };
    }
    var opt = (cfg.costOptions || []).find(function (o) { return o.id === costOptId; }) || (cfg.costOptions && cfg.costOptions[0]);
    if (!opt) return { ok: false, reason: "Tùy chọn Thúc Ủ không hợp lệ." };

    if (opt.costLt > 0) {
      var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
      if (lt < opt.costLt) return { ok: false, reason: "Thiếu Linh Thạch (cần " + opt.costLt + " Hạ)." };
      state.linhThach = lt - opt.costLt;
    } else if (opt.itemId) {
      var inv = Array.isArray(state.inventory) ? state.inventory : [];
      var idx = inv.indexOf(opt.itemId);
      if (idx < 0) return { ok: false, reason: "Thiếu nguyên liệu [" + opt.label + "]." };
      inv.splice(idx, 1);
    }

    var bonusH = 0;
    if (now < Number(slot.readyAt || 0)) {
      var remMs = Math.max(0, Number(slot.readyAt) - now);
      var cutMs = Math.round(remMs * Number(opt.ratio || 0.25));
      slot.readyAt = Math.max(now, Number(slot.readyAt) - cutMs);
      bonusH = Math.round((cutMs / 3600000) * 100) / 100;
    } else {
      var qBefore = evaluateVatQuality(state, slot, now);
      var stepSpanH = qBefore.nextTarget ? Math.max(cfg.minBonusHours, (qBefore.nextTarget.remainingMs / 3600000)) : cfg.minBonusHours;
      bonusH = Math.min(cfg.maxBonusHours, Math.max(cfg.minBonusHours, Math.round(stepSpanH * Number(opt.ratio || 0.25) * 10) / 10));
      slot.bonusAgeMs = Math.min(168 * 3600 * 1000, Math.max(0, Number(slot.bonusAgeMs || 0)) + Math.round(bonusH * 3600000));
    }
    slot.boostedAt = now;
    slot.boostCountToday = Number(slot.boostCountToday || 0) + 1;
    bs.boostDailyUsed += 1;

    var qAfter = evaluateVatQuality(state, slot, now);
    log("[Bếp Chưng Cất] Thúc Ủ Vò #" + (Number(key) + 1) + " bằng " + opt.label + " (+" + bonusH + "h) → " + qAfter.label + ".");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, bonusH: bonusH, quality: qAfter, boostDailyUsed: bs.boostDailyUsed, dailyCapTotal: cfg.dailyCapTotal };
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

  function consumeDrink(itemOrState, stateOrItemId, logFn, nowMs, batchKey) {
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
    var bd = global && global.BREWING_DATA;
    var batchRec = (item.id !== "hu-tuu-chua") ? popBrewBatchRecord(state, item.id, batchKey) : { t: "pham", p: 0, d: false, ageH: 0 };
    var mults = bd && typeof bd.getQualityMultipliers === "function"
      ? bd.getQualityMultipliers(batchRec.t, batchRec.p, batchRec.d)
      : { step: 0, buffMult: 1, durationMult: 1, drunkMult: 1 };
    var qLabel = bd && typeof bd.formatQualityLabel === "function"
      ? bd.formatQualityLabel(batchRec.t, batchRec.p, batchRec.d)
      : "Phàm Tửu";

    var db = item.drinkBuff || null;
    if (db) {
      var curDrunk = getDrunkValue(state, now);
      var drunkAdd = Number(db.drunkAdd || 10) * mults.drunkMult * (batchRec.d ? 1.25 : 1);
      var nextDrunk = Math.min(100, Math.round((curDrunk + drunkAdd) * 10) / 10);
      state.drunkState = { value: nextDrunk, level: nextDrunk, updatedAt: now };
      if (batchRec.d) {
        state.sanity = Math.max(0, Math.round((Number(state.sanity || 0) - 5) * 10) / 10);
      }
      // 1 khe duy nhất: uống chai mới ghi đè chai cũ, KHÔNG chạm pillToxicity
      state.activeDrinkBuff = {
        id: item.id,
        drinkId: item.id,
        name: (db.name || item.name) + (batchRec.t !== "pham" || batchRec.d ? (" (" + qLabel + ")") : ""),
        expiresAt: now + Math.round(Number(db.durationMs || 15 * 60 * 1000) * mults.durationMult),
        atkPct: Number((Number(db.atkPct || 0) * mults.buffMult).toFixed(3)),
        defPct: Number((Number(db.defPct || 0) * mults.buffMult).toFixed(3)),
        dodgeBonusPct: Number((Number(db.dodgeBonusPct || 0) * mults.buffMult).toFixed(3)),
        critBonusPct: Number((Number(db.critBonusPct || 0) * mults.buffMult).toFixed(3)),
        moveSpeedPct: Number((Number(db.moveSpeedPct || 0) * mults.buffMult).toFixed(3)),
        qiRatePct: Number((Number(db.qiRatePct || 0) * mults.buffMult).toFixed(3)),
        sanitySavePct: Number((Number(db.sanitySavePct || 0) * mults.buffMult).toFixed(3)),
        summary: (db.summary || "") + (mults.step > 0 || batchRec.d ? (" • " + qLabel + " ×" + mults.buffMult) : "")
      };
      log("[Linh Tửu] Uống [" + item.name + "] (" + qLabel + ") → ×" + mults.buffMult + " • Túy Ý: " + nextDrunk + "/100 (0 Đan Độc).");
    }
    return { ok: true, drinkId: item.id, quality: batchRec, mults: mults };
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
    if (!unlocked) return { unlocked: false, status: "locked", vat: null, quality: null };
    if (!vat || !vat.recipeId) return { unlocked: true, status: "empty", vat: null, quality: null };
    if (vat.spoilAt > 0 && now >= vat.spoilAt) return { unlocked: true, status: "spoiled", vat: vat, quality: null };
    if (now >= vat.readyAt) return { unlocked: true, status: "ready", vat: vat, quality: evaluateVatQuality(state, vat, now) };
    return { unlocked: true, status: "fermenting", vat: vat, quality: null };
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
    return Math.max(1, Math.min(minM - 1, Math.floor(minM * 0.78)));
  }

  function getWineSellCandidates(state) {
    var inv = Array.isArray(state && state.inventory) ? state.inventory : [];
    var bd = global && global.BREWING_DATA;
    var eh = global && global.ECONOMY_HELPERS;
    if (!bd || typeof bd.getItemById !== "function") return [];
    var seen = Object.create(null);
    var out = [];
    inv.forEach(function (id) {
      if (seen[id]) return;
      var it = bd.getItemById(id);
      if (!it || !it.isDrink) return;
      seen[id] = true;
      var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(id) : null;
      var groups = getBrewBatchGroups(state, id);
      groups.forEach(function (g) {
        out.push({
          id: id,
          batchKey: g.batchKey,
          qualityLabel: g.label,
          t: g.t,
          p: g.p,
          d: g.d,
          name: it.name,
          rarity: it.rarity || "Phàm",
          count: g.count,
          unitPrice: getWineBuybackPrice(id),
          minMarket: val ? val.minMarket : 0
        });
      });
    });
    return out;
  }

  function sellWineToTavern(state, itemId, qtyOrOpts, maybeLogFn) {
    var qty = 1;
    var batchKey = "";
    var log = function () {};
    if (typeof qtyOrOpts === "function") {
      log = qtyOrOpts;
    } else if (qtyOrOpts && typeof qtyOrOpts === "object") {
      qty = Math.max(1, Math.floor(Number(qtyOrOpts.qty || 1)));
      batchKey = String(qtyOrOpts.batchKey || "");
      if (typeof maybeLogFn === "function") log = maybeLogFn;
    } else {
      qty = Math.max(1, Math.floor(Number(qtyOrOpts || 1)));
      if (typeof maybeLogFn === "function") log = maybeLogFn;
    }
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var bItem = global && global.BREWING_DATA && global.BREWING_DATA.getItemById(itemId);
    if (!bItem) return { ok: false, reason: "Kho Rượu Quán chỉ thu mua rượu & men." };
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var groups = getBrewBatchGroups(state, itemId);
    var avail = batchKey
      ? (groups.find(function (g) { return g.batchKey === batchKey; }) || { count: 0 }).count
      : inv.filter(function (x) { return x === itemId; }).length;
    var toSell = Math.min(qty, avail);
    if (toSell <= 0) return { ok: false, reason: "Không có chai phù hợp trong Kho Đồ." };

    var sold = 0;
    for (var i = 0; i < toSell; i++) {
      var idx = inv.indexOf(itemId);
      if (idx < 0) break;
      inv.splice(idx, 1);
      if (itemId !== "hu-tuu-chua") popBrewBatchRecord(state, itemId, batchKey);
      sold += 1;
    }
    var unitPrice = getWineBuybackPrice(itemId);
    var total = unitPrice * sold;
    state.linhThach = Math.max(0, Math.floor(Number(state.linhThach || 0))) + total;
    log("[Kho Rượu Quán] Đã bán " + sold + " × [" + bItem.name + "] nhận +" + total + " Hạ.");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, qty: sold, price: unitPrice, total: total };
  }

  // === ĐƠN THU MUA KHÁCH QUÝ (1 ĐƠN TẤT ĐỊNH / NGÀY) ===
  function _hashSeed(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  function getDailyVipOrder(state, nowMs) {
    var bd = global && global.BREWING_DATA;
    var cfg = (bd && bd.VIP_ORDER_CONFIG) || { dailyCap: 1, affinityGain: 5, eligibleItemIds: ["thanh-phong-me-tuu"], rewardMultByTierOrder: [1, 1.35], rareRumors: [] };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var dayKey = (global && global.TOWN_SYSTEM && typeof global.TOWN_SYSTEM.getDayKey === "function")
      ? global.TOWN_SYSTEM.getDayKey(now)
      : new Date(now).toISOString().slice(0, 10);
    var h = _hashSeed(dayKey + "vip-brew");
    var itemIds = cfg.eligibleItemIds || ["thanh-phong-me-tuu"];
    var itemId = itemIds[h % itemIds.length];
    var itemDef = bd ? bd.getItemById(itemId) : null;
    var capInfo = getMaxAllowedRealmInfo(state, now);
    var targetOrder = Math.max(1, Math.min(Math.max(1, capInfo.maxOrder), 1 + (h % Math.max(1, capInfo.maxOrder))));
    var tierDef = (bd && bd.BREW_REALM_TIERS && bd.BREW_REALM_TIERS[targetOrder]) || { id: "linh", label: "Linh Tửu", order: 1 };
    var eh = global && global.ECONOMY_HELPERS;
    var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(itemId) : { basePrice: 65, minMarket: 26 };
    var mult = Number((cfg.rewardMultByTierOrder && cfg.rewardMultByTierOrder[targetOrder]) || 1.5);
    var normalBp = getWineBuybackPrice(itemId);
    var rewardLt = Math.max(normalBp + 25, Math.round(Number(val.basePrice || 65) * mult));
    var bs = ensureBrewState(state);
    var claimed = bs.vipOrderClaimedKey === dayKey;
    var eligibleBatches = getBrewBatchGroups(state, itemId).filter(function (g) { return g.order >= targetOrder; });
    return {
      dayKey: dayKey,
      itemId: itemId,
      itemName: itemDef ? itemDef.name : itemId,
      itemRarity: itemDef ? itemDef.rarity : "Hạ",
      minTierId: tierDef.id,
      minTierOrder: targetOrder,
      minTierLabel: tierDef.label,
      rewardLt: rewardLt,
      affinityGain: Number(cfg.affinityGain || 5),
      claimed: claimed,
      eligibleBatches: eligibleBatches
    };
  }

  function fulfillVipOrder(state, batchKey, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var order = getDailyVipOrder(state, now);
    if (order.claimed) return { ok: false, reason: "Đơn Khách Quý hôm nay đã hoàn thành (1 đơn/ngày)." };
    var chosen = order.eligibleBatches.find(function (g) { return g.batchKey === batchKey; });
    if (!chosen) {
      return { ok: false, reason: "Cần chọn đúng 1 bình [" + order.itemName + "] đạt từ " + order.minTierLabel + " trở lên." };
    }
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var idx = inv.indexOf(order.itemId);
    if (idx < 0) return { ok: false, reason: "Không tìm thấy chai rượu trong Kho Đồ." };
    inv.splice(idx, 1);
    popBrewBatchRecord(state, order.itemId, batchKey);

    var bs = ensureBrewState(state);
    bs.vipOrderClaimedKey = order.dayKey;
    state.linhThach = Math.max(0, Math.floor(Number(state.linhThach || 0))) + order.rewardLt;
    var ts = global && global.TOWN_SYSTEM ? global.TOWN_SYSTEM.ensureTownState(state, now) : null;
    if (ts) {
      ts.npcAffinity["chuong-quay-tuu-lau"] = Math.min(100, Math.floor(Number(ts.npcAffinity["chuong-quay-tuu-lau"] || 0)) + order.affinityGain);
    }
    var bd = global && global.BREWING_DATA;
    var rumors = (bd && bd.VIP_ORDER_CONFIG && bd.VIP_ORDER_CONFIG.rareRumors) || [];
    var rumor = rumors.length ? rumors[_hashSeed(order.dayKey + "rumor") % rumors.length] : "";
    log("[Đơn Khách Quý] Giao [" + order.itemName + " • " + chosen.label + "] → +" + order.rewardLt + " Hạ, +" + order.affinityGain + " Thân Mật!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, rewardLt: order.rewardLt, affinityGain: order.affinityGain, rumor: rumor };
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
    version: "9.15.0",
    ensureBrewState: ensureBrewState,
    ensureHousing: ensureHousing,
    getEffectiveHousingTier: getEffectiveHousingTier,
    getHousingStatus: getHousingStatus,
    getVatSlotStatus: getVatSlotStatus,
    getMaxAllowedRealmInfo: getMaxAllowedRealmInfo,
    evaluateVatQuality: evaluateVatQuality,
    makeBatchKey: makeBatchKey,
    parseBatchKey: parseBatchKey,
    pushBrewBatchMeta: pushBrewBatchMeta,
    getBrewBatchGroups: getBrewBatchGroups,
    popBrewBatchRecord: popBrewBatchRecord,
    boostVat: boostVat,
    syncBoostDay: syncBoostDay,
    hasActiveVats: hasActiveVats,
    canEnterHome: canEnterHome,
    getUnlockedVatCount: getUnlockedVatCount,
    rentRoom: rentRoom,
    rentTavernRoom: rentRoom,
    buyHouse: buyHouse,
    buyHouseTier: buyHouse,
    useHomeBedRest: useHomeBedRest,
    isRecipeUnlocked: isRecipeUnlocked,
    validateStartBrew: validateStartBrew,
    getRecipeMastery: getRecipeMastery,
    canQuickMasteryBrew: canQuickMasteryBrew,
    normalizeCraftResult: normalizeCraftResult,
    computeEffectiveDiBienChance: computeEffectiveDiBienChance,
    isTruongNienExempt: isTruongNienExempt,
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
    getDailyVipOrder: getDailyVipOrder,
    fulfillVipOrder: fulfillVipOrder,
    getDynamicDecayRumor: getDynamicDecayRumor,
    getDynamicTavernRumor: getDynamicDecayRumor
  });
});
