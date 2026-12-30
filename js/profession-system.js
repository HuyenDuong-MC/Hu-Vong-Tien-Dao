/*
 * js/profession-system.js — Quản lý Khung Bách Nghệ (Gói 4.2, ?v=9.14.0)
 * - Bảo lưu hoàn toàn Đan Đạo (alchemyMeta) từ v9.12.1, KHÔNG khóa ngược Khống Hỏa hay Lò Đan.
 * - Quản lý nhập môn Tửu Đạo, maxSlots theo cảnh giới và 1 Chuyên Tinh (specializedId).
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.PROFESSION_SYSTEM = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (global) {
  "use strict";

  function getPlayerFloor(state) {
    if (!state) return 1;
    if (typeof global.getCurrentRealm === "function") {
      try {
        var r = global.getCurrentRealm(state);
        if (r && Number.isFinite(Number(r.floor))) return Math.max(1, Math.floor(Number(r.floor)));
      } catch (_) {}
    }
    var idx = Math.max(0, Math.floor(Number(state.realmIndex || 0)));
    return Math.min(9, Math.floor(idx / 3) + 1);
  }

  function ensureProfessions(state) {
    var cfg = global && global.PROFESSION_CONFIG;
    var floor = getPlayerFloor(state);
    var maxSlots = cfg && typeof cfg.getMaxSlotsForFloor === "function" ? cfg.getMaxSlotsForFloor(floor) : 2;
    if (!state || typeof state !== "object") {
      return {
        maxSlots: maxSlots,
        primaryId: "alchemy",
        secondaryId: "",
        specializedId: "",
        learned: { alchemy: true, brewing: false, forging: false, talisman: false }
      };
    }
    if (!state.professions || typeof state.professions !== "object" || Array.isArray(state.professions)) {
      state.professions = {
        maxSlots: maxSlots,
        primaryId: "alchemy",
        secondaryId: "",
        specializedId: "",
        learned: { alchemy: true, brewing: false, forging: false, talisman: false }
      };
    }
    var p = state.professions;
    p.maxSlots = maxSlots;
    if (!p.learned || typeof p.learned !== "object") p.learned = {};
    // Bảo lưu Đan Đạo v9.12.1: luôn đồng bộ learned.alchemy = true (không bao giờ khóa ngược)
    p.learned.alchemy = true;
    p.learned.brewing = Boolean(p.learned.brewing || (state.brewState && state.brewState.learned));
    p.learned.forging = Boolean(p.learned.forging);
    p.learned.talisman = Boolean(p.learned.talisman);
    if (!p.primaryId) p.primaryId = "alchemy";
    if (typeof p.secondaryId !== "string") p.secondaryId = "";
    if (typeof p.specializedId !== "string") p.specializedId = "";
    return p;
  }

  function getProfessionProgress(state, profId) {
    var p = ensureProfessions(state);
    if (profId === "alchemy") {
      var am = (state && state.alchemyMeta) || { level: 1, xp: 0 };
      return {
        learned: true,
        level: Math.max(1, Math.floor(Number(am.level || 1))),
        xp: Math.max(0, Math.floor(Number(am.xp || 0)))
      };
    }
    if (profId === "brewing") {
      var bs = (state && state.brewState) || { level: 1, xp: 0 };
      return {
        learned: Boolean(p.learned.brewing),
        level: Math.max(1, Math.floor(Number(bs.level || 1))),
        xp: Math.max(0, Math.floor(Number(bs.xp || 0)))
      };
    }
    return { learned: Boolean(p.learned[profId]), level: 1, xp: 0 };
  }

  function getSummary(state) {
    var cfg = global && global.PROFESSION_CONFIG;
    var list = (cfg && cfg.PROFESSIONS) || [];
    var p = ensureProfessions(state);
    var learnedCount = Object.keys(p.learned).filter(function (k) { return p.learned[k]; }).length;
    return {
      maxSlots: p.maxSlots,
      learnedCount: learnedCount,
      primaryId: p.primaryId,
      secondaryId: p.secondaryId,
      specializedId: p.specializedId,
      items: list.map(function (def) {
        var prog = getProfessionProgress(state, def.id);
        return {
          def: def,
          learned: prog.learned,
          level: prog.level,
          xp: prog.xp,
          isPrimary: p.primaryId === def.id,
          isSecondary: p.secondaryId === def.id,
          isSpecialized: p.specializedId === def.id
        };
      })
    };
  }

  function initiateBrewing(state, logFn) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var p = ensureProfessions(state);
    if (p.learned.brewing) return { ok: false, reason: "Đã nhập môn Tửu Đạo rồi." };
    var learnedCount = Object.keys(p.learned).filter(function (k) { return p.learned[k]; }).length;
    if (learnedCount >= p.maxSlots) {
      return { ok: false, reason: "Đã kín " + p.maxSlots + " ô nghề của cảnh giới hiện tại." };
    }
    var req = (global && global.PROFESSION_CONFIG && global.PROFESSION_CONFIG.BREWING_INITIATION) || { costLt: 80, reqItemId: "herb-thanh-tam-thao", reqQty: 1 };
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < req.costLt) return { ok: false, reason: "Thiếu Linh Thạch (cần " + req.costLt + " Hạ)." };
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var idx = inv.indexOf(req.reqItemId);
    if (idx < 0) return { ok: false, reason: "Cần 1 Thanh Tâm Thảo làm lễ bái sư." };
    inv.splice(idx, 1);
    state.linhThach = lt - req.costLt;
    p.learned.brewing = true;
    if (!p.secondaryId && p.primaryId !== "brewing") p.secondaryId = "brewing";
    if (!state.brewState || typeof state.brewState !== "object") {
      state.brewState = { learned: true, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {} };
    } else {
      state.brewState.learned = true;
    }
    log("[Bách Nghệ • Tửu Đạo] Đã bái sư nhập môn Tửu Đạo (-" + req.costLt + " Hạ, -1 Thanh Tâm Thảo)!");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true };
  }

  function setSpecialized(state, profId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state) return { ok: false, reason: "Không có trạng thái." };
    var p = ensureProfessions(state);
    if (!p.learned[profId]) return { ok: false, reason: "Chưa học nghề này." };
    if (p.specializedId === profId) return { ok: true, unchanged: true };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var cdMs = (global && global.PROFESSION_CONFIG && Number(global.PROFESSION_CONFIG.SPECIALIZE_COOLDOWN_MS)) || (24 * 3600 * 1000);
    if (p.specializedId && Number(p.specializedChangedAt || 0) > 0 && (now - Number(p.specializedChangedAt)) < cdMs) {
      var leftH = Math.max(1, Math.ceil((cdMs - (now - Number(p.specializedChangedAt))) / 3600000));
      return { ok: false, reason: "Đổi Chuyên Tinh đang hồi chiêu (còn ~" + leftH + " giờ thực)." };
    }
    p.specializedId = profId;
    p.specializedChangedAt = now;
    log("[Bách Nghệ] Đã chọn Chuyên Tinh: " + (profId === "brewing" ? "Tửu Đạo" : "Đan Đạo") + " (hồi chiêu đổi 24h).");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    return { ok: true };
  }

  function applyStarterProfession(state, profId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || typeof state !== "object") return { ok: false, reason: "Trạng thái không hợp lệ." };
    var p = ensureProfessions(state);
    if (p.starterClaimed) return { ok: false, reason: "Đã chọn nghề khởi đầu trước đó." };
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var cfg = global && global.PROFESSION_CONFIG;
    var rawId = String(profId || "none").trim();
    if (!rawId || rawId === "none") {
      p.starterProfessionId = "none";
      p.starterClaimed = true;
      p.maxSlots = Math.max(2, Number(p.maxSlots || 2));
      log("[Xuất Thân] Bước vào tiên lộ với thân phận Tán Tu (có thể tự bái sư sau).");
      return { ok: true, starterProfessionId: "none", starterLabel: (cfg && cfg.STARTER_NONE_LABEL) || "Tán Tu" };
    }
    var list = (cfg && Array.isArray(cfg.PROFESSIONS)) ? cfg.PROFESSIONS : [];
    var def = list.find(function (x) { return x && x.id === rawId; });
    if (!def) return { ok: false, reason: "Nghề khởi đầu không tồn tại." };
    if (!def.starterEnabled) return { ok: false, reason: def.starterNote || "Nghề này chưa khai mở." };

    p.learned[rawId] = true;
    p.primaryId = rawId;
    p.starterProfessionId = rawId;
    p.starterClaimed = true;
    p.maxSlots = Math.max(2, Number(p.maxSlots || 2));

    if (rawId === "brewing") {
      if (!state.brewState || typeof state.brewState !== "object") {
        state.brewState = { learned: true, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {}, boostDailyUsed: 0, boostDayKey: "", vipOrderClaimedKey: "" };
      } else {
        state.brewState.learned = true;
      }
    }

    var kit = def.starterKit || { items: [], freeRentDays: 0 };
    if (!Array.isArray(state.inventory)) state.inventory = [];
    if (Array.isArray(kit.items)) {
      kit.items.forEach(function (itemId) {
        if (itemId && typeof itemId === "string") state.inventory.push(itemId);
      });
    }
    var freeDays = Math.max(0, Math.floor(Number(kit.freeRentDays || 0)));
    var grantedRent = false;
    if (freeDays > 0) {
      if (!state.townState || typeof state.townState !== "object") {
        state.townState = { dayKey: "", dailyStockUsed: {}, buybackUsed: 0, tavernRestUsed: 0, tavernMealUsed: 0, homeBedRestUsed: 0, visitedSubZones: [], housing: { ownedTier: 0, rentedTier: 0, rentedUntil: 0 }, npcAffinity: {}, activeQuests: [], completedDailyIds: [] };
      }
      if (!state.townState.housing || typeof state.townState.housing !== "object") {
        state.townState.housing = { ownedTier: 0, rentedTier: 0, rentedUntil: 0 };
      }
      var h = state.townState.housing;
      if (Number(h.ownedTier || 0) === 0 && Number(h.rentedUntil || 0) <= now) {
        h.rentedTier = 1;
        h.rentedUntil = now + freeDays * 24 * 3600 * 1000;
        grantedRent = true;
      }
    }
    var label = def.starterLabel || def.name;
    log("[Xuất Thân • " + label + "] Chọn [" + def.name + "] làm Chủ Nghệ!" + (grantedRent ? " Tặng " + freeDays + " ngày Phòng Thuê Tửu Lâu." : ""));
    return { ok: true, starterProfessionId: rawId, starterLabel: label, grantedRent: grantedRent };
  }

  function getOriginLabel(state) {
    var p = state && state.professions;
    var cfg = global && global.PROFESSION_CONFIG;
    if (cfg && typeof cfg.getStarterLabel === "function") {
      return cfg.getStarterLabel(p && p.starterProfessionId);
    }
    return "Tán Tu";
  }

  function isUnlocked(state, profId) {
    if (!state || !profId) return false;
    var p = ensureProfessions(state);
    return Boolean(p.learned && p.learned[profId]);
  }

  return Object.freeze({
    version: "9.14.1",
    getPlayerFloor: getPlayerFloor,
    ensureProfessions: ensureProfessions,
    isUnlocked: isUnlocked,
    getProfessionProgress: getProfessionProgress,
    getSummary: getSummary,
    initiateBrewing: initiateBrewing,
    setSpecialized: setSpecialized,
    applyStarterProfession: applyStarterProfession,
    getOriginLabel: getOriginLabel
  });
});
