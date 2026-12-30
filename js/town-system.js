/*
 * js/town-system.js — Logic Khu Sau Trấn (Gói 4.1, ?v=9.13.0)
 * - Tuần tra 3 NPC theo deltaTime (chỉ lưu RAM, KHÔNG ghi tọa độ NPC vào save).
 * - Dược Phố xoay vòng theo dayKey, Y Quán (xả Đan Độc + ORGAN_SYSTEM.heal), Tửu Lâu (healPlayerHp + sanity),
 *   lối tắt Vạn Bảo Lâu & Thu Mua Rác (khóa chống lật giá < min_market_price), và Nhiệm Vụ Ngày.
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.TOWN_SYSTEM = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (global) {
  "use strict";

  // Runtime tuần tra NPC (thuần RAM, không bao giờ serialize vào save)
  var patrolRuntime = Object.create(null);

  function hashStr(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function getDayKey(nowMs) {
    var d = new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now());
    // Múi giờ Việt Nam (UTC+7) ổn định cho reset ngày
    var vn = new Date(d.getTime() + 7 * 3600 * 1000);
    var y = vn.getUTCFullYear();
    var m = String(vn.getUTCMonth() + 1).padStart(2, "0");
    var day = String(vn.getUTCDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function ensureTownState(state, nowMs) {
    if (!state || typeof state !== "object") {
      return { dayKey: getDayKey(nowMs), dailyStockUsed: {}, buybackUsed: 0, tavernRestUsed: 0, tavernMealUsed: 0, homeBedRestUsed: 0, visitedSubZones: [], housing: { ownedTier: 0, rentedTier: 0, rentedUntil: 0 }, npcAffinity: {}, activeQuests: [], completedDailyIds: [] };
    }
    var today = getDayKey(nowMs);
    if (!state.townState || typeof state.townState !== "object" || Array.isArray(state.townState)) {
      state.townState = { dayKey: today, dailyStockUsed: {}, buybackUsed: 0, tavernRestUsed: 0, tavernMealUsed: 0, homeBedRestUsed: 0, visitedSubZones: [], housing: { ownedTier: 0, rentedTier: 0, rentedUntil: 0 }, npcAffinity: {}, activeQuests: [], completedDailyIds: [] };
    }
    var ts = state.townState;
    if (ts.dayKey !== today) {
      ts.dayKey = today;
      ts.dailyStockUsed = {};
      ts.buybackUsed = 0;
      ts.tavernRestUsed = 0;
      ts.tavernMealUsed = 0;
      ts.homeBedRestUsed = 0;
      ts.completedDailyIds = [];
      ts.activeQuests = (Array.isArray(ts.activeQuests) ? ts.activeQuests : []).filter(function (q) {
        return q && q.dayKey === today;
      });
    }
    if (!ts.dailyStockUsed || typeof ts.dailyStockUsed !== "object" || Array.isArray(ts.dailyStockUsed)) ts.dailyStockUsed = {};
    if (!ts.npcAffinity || typeof ts.npcAffinity !== "object" || Array.isArray(ts.npcAffinity)) ts.npcAffinity = {};
    if (!Array.isArray(ts.activeQuests)) ts.activeQuests = [];
    if (!Array.isArray(ts.completedDailyIds)) ts.completedDailyIds = [];
    if (!Array.isArray(ts.visitedSubZones)) ts.visitedSubZones = [];
    if (!ts.housing || typeof ts.housing !== "object" || Array.isArray(ts.housing)) {
      ts.housing = { ownedTier: 0, rentedTier: 0, rentedUntil: 0 };
    }
    ts.buybackUsed = Math.max(0, Math.floor(Number(ts.buybackUsed || 0)));
    ts.tavernRestUsed = Math.max(0, Math.floor(Number(ts.tavernRestUsed || 0)));
    ts.tavernMealUsed = Math.max(0, Math.floor(Number(ts.tavernMealUsed || 0)));
    ts.homeBedRestUsed = Math.max(0, Math.floor(Number(ts.homeBedRestUsed || 0)));
    return ts;
  }

  function isAtHubCoord(state) {
    if (!state) return true;
    if (state.activeDomain && state.activeDomain.domainId) return false;
    if (state.outerPos && Number.isFinite(Number(state.outerPos.cx)) && Number.isFinite(Number(state.outerPos.cy))) {
      return Math.trunc(Number(state.outerPos.cx)) === 0 && Math.trunc(Number(state.outerPos.cy)) === 0;
    }
    return state.pixelMapSafeHub !== false;
  }

  function resolveActiveSubZoneId(state) {
    if (!state || !state.activeSubZoneId) return "";
    if (!isAtHubCoord(state)) return "";
    var td = global && global.TOWN_DATA;
    if (td && typeof td.isSubZoneId === "function" && td.isSubZoneId(state.activeSubZoneId)) {
      return String(state.activeSubZoneId);
    }
    return "";
  }

  // === 1. NPC TUẦN TRA (RAM ONLY) ===
  function ensurePatrolSlot(def) {
    if (!patrolRuntime[def.id]) {
      var wp0 = def.waypoints[0] || { nx: 0.5, ny: 0.5 };
      patrolRuntime[def.id] = {
        nx: wp0.nx,
        ny: wp0.ny,
        wpIdx: def.waypoints.length > 1 ? 1 : 0,
        pauseLeft: 0.6,
        facing: "down",
        pausedByPlayer: false
      };
    }
    return patrolRuntime[def.id];
  }

  function updateNpcPatrol(dt, zone, playerPos, dialogOpen) {
    if (!zone || !zone.isSubZone) return;
    var td = global && global.TOWN_DATA;
    if (!td || !Array.isArray(td.NPC_DEFS)) return;
    var stepDt = Math.min(0.05, Math.max(0, Number(dt) || 0));
    var ww = (zone.worldSize && zone.worldSize.w) || 1600;
    var wh = (zone.worldSize && zone.worldSize.h) || 900;
    var px = playerPos ? (Number(playerPos.x || 0) + 16) : -9999;
    var py = playerPos ? (Number(playerPos.y || 0) + 16) : -9999;

    for (var i = 0; i < td.NPC_DEFS.length; i++) {
      var def = td.NPC_DEFS[i];
      if (!def || def.zoneId !== zone.id) continue;
      var slot = ensurePatrolSlot(def);
      var distPlayer = Math.hypot(slot.nx * ww - px, slot.ny * wh - py);
      var stopR = Number(def.stopRadiusPx || 88);
      if (dialogOpen || distPlayer <= stopR) {
        slot.pausedByPlayer = true;
        continue;
      }
      slot.pausedByPlayer = false;
      if (stepDt <= 0 || !Array.isArray(def.waypoints) || def.waypoints.length < 2) continue;

      if (slot.pauseLeft > 0) {
        slot.pauseLeft = Math.max(0, slot.pauseLeft - stepDt);
        continue;
      }
      var target = def.waypoints[slot.wpIdx % def.waypoints.length];
      var dx = target.nx - slot.nx;
      var dy = target.ny - slot.ny;
      var dist = Math.hypot(dx, dy);
      var move = Number(def.speedNx || 0.032) * stepDt;
      if (dist <= move || dist < 0.002) {
        slot.nx = target.nx;
        slot.ny = target.ny;
        slot.wpIdx = (slot.wpIdx + 1) % def.waypoints.length;
        slot.pauseLeft = Number(def.pauseSec || 2.4);
      } else {
        slot.nx += (dx / dist) * move;
        slot.ny += (dy / dist) * move;
        if (Math.abs(dx) >= Math.abs(dy)) slot.facing = dx >= 0 ? "right" : "left";
        else slot.facing = dy >= 0 ? "down" : "up";
      }
    }
  }

  function getPatrolEntitiesForZone(zoneId) {
    var td = global && global.TOWN_DATA;
    if (!td || !Array.isArray(td.NPC_DEFS) || !zoneId) return [];
    var out = [];
    for (var i = 0; i < td.NPC_DEFS.length; i++) {
      var def = td.NPC_DEFS[i];
      if (!def || def.zoneId !== zoneId) continue;
      var slot = ensurePatrolSlot(def);
      out.push({
        id: "npc_patrol:" + def.id,
        kind: "town_patrol_npc",
        npcId: def.id,
        name: def.name,
        title: def.title,
        nx: slot.nx,
        ny: slot.ny,
        facing: slot.facing,
        pausedByPlayer: slot.pausedByPlayer,
        radius: Number(def.radius || 0.066),
        spriteUrl: def.spriteUrl,
        iconUrl: def.iconUrl,
        hint: "Chạm để trò chuyện với " + def.name
      });
    }
    return out;
  }

  // === 2. DƯỢC PHỐ (SHOP GIỚI HẠN NGÀY) ===
  function getApothecaryStock(state, nowMs) {
    var cfg = global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.APOTHECARY_SHOP;
    if (!cfg || !Array.isArray(cfg.pool)) return [];
    var ts = ensureTownState(state, nowMs);
    var seedBase = ts.dayKey + "|" + (cfg.npcId || "duoc-pho");
    var ranked = cfg.pool.map(function (entry) {
      return { entry: entry, h: hashStr(seedBase + "|" + entry.id) };
    });
    ranked.sort(function (a, b) { return a.h - b.h; });
    var count = Math.min(Number(cfg.dailySlots || 5), ranked.length);
    var eh = global && global.ECONOMY_HELPERS;

    var out = [];
    for (var i = 0; i < count; i++) {
      var e = ranked[i].entry;
      var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(e.id) : null;
      var bought = Math.max(0, Math.floor(Number(ts.dailyStockUsed[e.id] || 0)));
      var cap = Math.max(1, Math.floor(Number(e.dailyCap || 1)));
      var price = Number(e.price || (val ? val.basePrice : 50));
      if (val && Number.isFinite(val.minMarket) && Number.isFinite(val.maxMarket)) {
        price = Math.max(val.minMarket, Math.min(val.maxMarket, price));
      }
      out.push({
        id: e.id,
        name: val ? val.name : e.id,
        rarity: val ? val.rarity : "Phàm",
        desc: val ? val.desc : "",
        price: price,
        minMarket: val ? val.minMarket : price,
        maxMarket: val ? val.maxMarket : price,
        dailyCap: cap,
        bought: bought,
        remaining: Math.max(0, cap - bought)
      });
    }
    return out;
  }

  function buyApothecaryItem(state, itemId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var stock = getApothecaryStock(state, nowMs);
    var row = stock.find(function (x) { return x.id === itemId; });
    if (!row) return { ok: false, reason: "Món này hôm nay không bày bán tại Dược Phố." };
    if (row.remaining <= 0) {
      log("[Dược Phố] Đã hết hạn mức mua trong ngày cho [" + row.name + "].");
      return { ok: false, reason: "Đã đạt giới hạn mua hôm nay." };
    }
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < row.price) {
      log("[Dược Phố] Không đủ Linh Thạch (cần " + row.price + " Hạ).");
      return { ok: false, reason: "Không đủ Linh Thạch." };
    }
    var ts = ensureTownState(state, nowMs);
    state.linhThach = lt - row.price;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(row.id);
    ts.dailyStockUsed[row.id] = row.bought + 1;
    ts.npcAffinity["duoc-pho-y-quan"] = Math.min(100, Number(ts.npcAffinity["duoc-pho-y-quan"] || 0) + 1);
    log("[Dược Phố] Đã mua 1 × [" + row.name + "] (-" + row.price + " Linh Thạch).");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, itemId: row.id, price: row.price };
  }

  // === 3. THU MUA RÁC VẠN BẢO LÂU (KHÓA CHỐNG LẬT GIÁ < min_market_price) ===
  function getBuybackPrice(itemId) {
    var cfg = global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.BUYBACK_CONFIG;
    var eh = global && global.ECONOMY_HELPERS;
    var val = eh && typeof eh.getItemValuation === "function" ? eh.getItemValuation(itemId) : null;
    if (!val) return 0;
    var minMkt = Math.max(2, Math.floor(Number(val.minMarket || 10)));
    var ratio = (cfg && Number(cfg.maxRatioToMinMarket)) || 0.80;
    var strictCeiling = Math.max(1, Math.min(minMkt - 2, Math.floor(minMkt * ratio)));
    var raw = (cfg && cfg.hardOverrides && Object.prototype.hasOwnProperty.call(cfg.hardOverrides, itemId))
      ? Number(cfg.hardOverrides[itemId])
      : Math.floor(Number(val.sellPrice || strictCeiling));
    // Khóa cứng: luôn < min_market_price (và tối thiểu 1 Hạ)
    return Math.max(1, Math.min(raw, strictCeiling));
  }

  function getBuybackCandidates(state, nowMs) {
    var cfg = global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.BUYBACK_CONFIG;
    var eh = global && global.ECONOMY_HELPERS;
    if (!state || !eh) return [];
    ensureTownState(state, nowMs);
    var allowed = (cfg && Array.isArray(cfg.allowedRarities))
      ? cfg.allowedRarities
      : ((global.ECONOMY_CONFIG && global.ECONOMY_CONFIG.junkRarities) || ["Phàm", "Hạ"]);
    var counts = Object.create(null);
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    for (var i = 0; i < inv.length; i++) {
      var id = inv[i];
      if (!eh.isTradeable(id, state)) continue;
      var meta = eh.findItemMeta(id);
      if (!meta || allowed.indexOf(meta.rarity) === -1) continue;
      counts[id] = (counts[id] || 0) + 1;
    }
    return Object.keys(counts).map(function (id) {
      var val = eh.getItemValuation(id);
      return {
        id: id,
        name: val.name,
        rarity: val.rarity,
        count: counts[id],
        unitPrice: getBuybackPrice(id),
        minMarket: val.minMarket
      };
    });
  }

  function sellJunkItem(state, itemId, qtyArg, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    var cfg = global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.BUYBACK_CONFIG;
    var eh = global && global.ECONOMY_HELPERS;
    if (!state || state.isDead || !eh) return { ok: false, reason: "Không thể bán lúc này." };
    var ts = ensureTownState(state, nowMs);
    var cap = Math.max(1, Number((cfg && cfg.dailyCap) || 30));
    var remCap = Math.max(0, cap - ts.buybackUsed);
    if (remCap <= 0) {
      log("[Vạn Bảo Lâu] Đã đạt giới hạn thu mua rác hôm nay (" + cap + " món).");
      return { ok: false, reason: "Đã đạt giới hạn thu mua hôm nay." };
    }
    if (!eh.isTradeable(itemId, state)) {
      return { ok: false, reason: "Vật phẩm khóa hồn hoặc đang trang bị." };
    }
    var val = eh.getItemValuation(itemId);
    var allowed = (cfg && cfg.allowedRarities) || ["Phàm", "Hạ"];
    if (allowed.indexOf(val.rarity) === -1) {
      return { ok: false, reason: "Quầy thu mua rác chỉ nhận phẩm Phàm / Hạ." };
    }
    var inv = Array.isArray(state.inventory) ? state.inventory : [];
    var owned = inv.filter(function (x) { return x === itemId; }).length;
    var qty = Math.min(owned, remCap, Math.max(1, Math.floor(Number(qtyArg || 1))));
    if (qty <= 0) return { ok: false, reason: "Không có vật phẩm trong kho." };
    var unitPrice = getBuybackPrice(itemId);
    for (var k = 0; k < qty; k++) {
      var idx = inv.indexOf(itemId);
      if (idx >= 0) inv.splice(idx, 1);
    }
    var total = unitPrice * qty;
    state.linhThach = Math.max(0, Math.floor(Number(state.linhThach || 0))) + total;
    ts.buybackUsed += qty;
    log("[Vạn Bảo Lâu] Đã bán nhanh " + qty + " × [" + val.name + "] nhận +" + total + " Linh Thạch (" + unitPrice + "/món).");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, qty: qty, unitPrice: unitPrice, total: total };
  }

  // === 4. Y QUÁN & TỬU LÂU (DÙNG HOOK CÓ SẴN) ===
  function useClinicService(state, serviceId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    var list = (global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.CLINIC_SERVICES) || [];
    var svc = list.find(function (s) { return s.id === serviceId; });
    if (!svc || !state || state.isDead) return { ok: false, reason: "Dịch vụ không hợp lệ." };
    var ts = ensureTownState(state, nowMs);
    var used = Math.max(0, Math.floor(Number(ts.dailyStockUsed[svc.id] || 0)));
    if (used >= svc.dailyCap) {
      log("[Y Quán] Hôm nay đã dùng hết lượt [" + svc.name + "].");
      return { ok: false, reason: "Đã hết lượt trong ngày." };
    }
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < svc.costLt) {
      log("[Y Quán] Không đủ Linh Thạch (cần " + svc.costLt + " Hạ).");
      return { ok: false, reason: "Không đủ Linh Thạch." };
    }
    state.linhThach = lt - svc.costLt;
    ts.dailyStockUsed[svc.id] = used + 1;
    var notes = [];
    if (svc.toxicityReduce > 0) {
      var beforeTox = Number(state.pillToxicity || 0);
      var afterTox = Math.max(0, Math.min(120, Math.round((beforeTox - svc.toxicityReduce) * 10) / 10));
      state.pillToxicity = afterTox;
      notes.push("-" + Math.round(Math.max(0, beforeTox - afterTox)) + "% Đan Độc");
    }
    if (svc.organHeal > 0 && global && global.ORGAN_SYSTEM && typeof global.ORGAN_SYSTEM.heal === "function") {
      global.ORGAN_SYSTEM.heal(state, svc.organHeal, log);
      notes.push("+" + svc.organHeal + "% Ngũ Tạng");
    }
    if (svc.hpHealPct > 0) {
      var amt = Math.max(1, Math.round(Number(state.maxHp || 100) * svc.hpHealPct));
      if (global && typeof global.healPlayerHp === "function") global.healPlayerHp(amt, state);
      else state.hp = Math.min(Number(state.maxHp || 100), Number(state.hp || 0) + amt);
      notes.push("+" + amt + " HP");
    }
    log("[Y Quán] " + svc.name + " (-" + svc.costLt + " Hạ): " + (notes.join(", ") || "Đã điều tức") + ".");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, notes: notes };
  }

  function useTavernService(state, serviceId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    var list = (global && global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.TAVERN_SERVICES) || [];
    var svc = list.find(function (s) { return s.id === serviceId; });
    if (!svc || !state || state.isDead) return { ok: false, reason: "Dịch vụ không hợp lệ." };
    var ts = ensureTownState(state, nowMs);
    var used = Math.max(0, Math.floor(Number(ts.dailyStockUsed[svc.id] || 0)));
    if (used >= svc.dailyCap) {
      log("[Tửu Lâu] Hôm nay đã dùng hết lượt [" + svc.name + "].");
      return { ok: false, reason: "Đã hết lượt trong ngày." };
    }
    var lt = Math.max(0, Math.floor(Number(state.linhThach || 0)));
    if (lt < svc.costLt) {
      log("[Tửu Lâu] Không đủ Linh Thạch (cần " + svc.costLt + " Hạ).");
      return { ok: false, reason: "Không đủ Linh Thạch." };
    }
    state.linhThach = lt - svc.costLt;
    ts.dailyStockUsed[svc.id] = used + 1;
    ts.tavernRestUsed += 1;
    var notes = [];
    if (svc.hpHealPct > 0) {
      var amt = Math.max(1, Math.round(Number(state.maxHp || 100) * svc.hpHealPct));
      if (global && typeof global.healPlayerHp === "function") global.healPlayerHp(amt, state);
      else state.hp = Math.min(Number(state.maxHp || 100), Number(state.hp || 0) + amt);
      notes.push("+" + amt + " HP");
    }
    if (svc.sanityGain > 0) {
      var maxSan = Math.max(1, Number(state.maxSanity || 100));
      state.sanity = Math.min(maxSan, Math.round((Number(state.sanity || 0) + svc.sanityGain) * 10) / 10);
      notes.push("+" + svc.sanityGain + " Minh Tâm");
    }
    if (svc.toxicityReduce > 0) {
      var beforeTox = Number(state.pillToxicity || 0);
      state.pillToxicity = Math.max(0, Math.min(120, Math.round((beforeTox - svc.toxicityReduce) * 10) / 10));
      notes.push("-" + Math.round(Math.max(0, beforeTox - state.pillToxicity)) + "% Đan Độc");
    }
    log("[Tửu Lâu] " + svc.name + " (-" + svc.costLt + " Hạ): " + notes.join(", ") + ".");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, notes: notes };
  }

  function openVanBaoLauMarket(subTab) {
    var tab = subTab || "auction";
    if (global && global.MARKET_UI) {
      global.MARKET_UI._subTab = tab;
    }
    if (global && global.HUD2D_CONTROLLER && typeof global.HUD2D_CONTROLLER.openHubTab === "function") {
      global.HUD2D_CONTROLLER.openHubTab("market");
    }
    if (global && global.MARKET_UI && typeof global.MARKET_UI.onTabChange === "function") {
      global.MARKET_UI.onTabChange("market");
    }
    return true;
  }

  // === 5. NHIỆM VỤ NGÀY (BẢNG CÁO THỊ) ===
  function getDailyQuestTemplates(dayKey) {
    var cfg = global && global.TOWN_QUEST_CONFIG;
    if (!cfg || !Array.isArray(cfg.QUEST_TEMPLATES)) return [];
    var ranked = cfg.QUEST_TEMPLATES.map(function (q) {
      return { q: q, h: hashStr(dayKey + "|quest|" + q.id) };
    });
    ranked.sort(function (a, b) { return a.h - b.h; });
    var cnt = Math.min(Number(cfg.DAILY_QUEST_COUNT || 3), ranked.length);
    return ranked.slice(0, cnt).map(function (x) { return x.q; });
  }

  function recordWildClearForQuests(state, nowMs) {
    if (!state) return;
    var ts = ensureTownState(state, nowMs);
    for (var i = 0; i < ts.activeQuests.length; i++) {
      var aq = ts.activeQuests[i];
      if (aq && aq.kind === "hunt_wild") {
        aq.progress = Math.min(Number(aq.targetCount || 2), Number(aq.progress || 0) + 1);
      }
    }
  }

  function getDailyQuestBoard(state, nowMs) {
    var ts = ensureTownState(state, nowMs);
    var list = getDailyQuestTemplates(ts.dayKey);
    var inv = Array.isArray(state && state.inventory) ? state.inventory : [];
    return list.map(function (tpl) {
      var completed = ts.completedDailyIds.indexOf(tpl.id) !== -1;
      var active = ts.activeQuests.find(function (x) { return x && x.id === tpl.id; }) || null;
      var progress = 0;
      if (tpl.kind === "submit_item") {
        progress = inv.filter(function (id) { return id === tpl.itemId; }).length;
      } else if (active) {
        progress = Math.max(0, Math.floor(Number(active.progress || 0)));
      }
      var ready = Boolean(active && !completed && progress >= tpl.targetCount);
      return {
        template: tpl,
        completed: completed,
        accepted: Boolean(active),
        progress: Math.min(tpl.targetCount, progress),
        target: tpl.targetCount,
        ready: ready
      };
    });
  }

  function acceptDailyQuest(state, questId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var ts = ensureTownState(state, nowMs);
    if (ts.completedDailyIds.indexOf(questId) !== -1) return { ok: false, reason: "Đã hoàn thành hôm nay." };
    if (ts.activeQuests.some(function (q) { return q && q.id === questId; })) return { ok: false, reason: "Đã nhận nhiệm vụ này." };
    var tpls = getDailyQuestTemplates(ts.dayKey);
    var tpl = tpls.find(function (t) { return t.id === questId; });
    if (!tpl) return { ok: false, reason: "Không tìm thấy ủy thác hôm nay." };
    ts.activeQuests.push({
      id: tpl.id,
      kind: tpl.kind,
      targetCount: tpl.targetCount,
      progress: 0,
      dayKey: ts.dayKey
    });
    log("[Bảng Cáo Thị] Đã nhận ủy thác ngày: [" + tpl.title + "].");
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    return { ok: true };
  }

  function turnInDailyQuest(state, questId, logFn, nowMs) {
    var log = typeof logFn === "function" ? logFn : function () {};
    if (!state || state.isDead) return { ok: false, reason: "Trạng thái không hợp lệ." };
    var ts = ensureTownState(state, nowMs);
    var board = getDailyQuestBoard(state, nowMs);
    var row = board.find(function (r) { return r.template.id === questId; });
    if (!row || !row.accepted || row.completed || !row.ready) {
      return { ok: false, reason: "Chưa đủ điều kiện trả ủy thác." };
    }
    var tpl = row.template;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    if (tpl.kind === "submit_item") {
      for (var k = 0; k < tpl.targetCount; k++) {
        var idx = state.inventory.indexOf(tpl.itemId);
        if (idx < 0) return { ok: false, reason: "Thiếu vật phẩm nộp." };
        state.inventory.splice(idx, 1);
      }
    }
    state.linhThach = Math.max(0, Math.floor(Number(state.linhThach || 0))) + Number(tpl.rewardLt || 0);
    var rewards = Array.isArray(tpl.rewardItems) ? tpl.rewardItems : [];
    for (var ri = 0; ri < rewards.length; ri++) {
      state.inventory.push(rewards[ri]);
    }
    ts.activeQuests = ts.activeQuests.filter(function (q) { return q && q.id !== questId; });
    if (ts.completedDailyIds.indexOf(questId) === -1) ts.completedDailyIds.push(questId);
    log("[Bảng Cáo Thị] Hoàn thành [" + tpl.title + "] — nhận +" + tpl.rewardLt + " Linh Thạch" + (rewards.length ? " & " + rewards.length + " vật phẩm." : "."));
    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();
    return { ok: true, rewardLt: tpl.rewardLt, rewardItems: rewards };
  }

  return Object.freeze({
    version: "9.13.0",
    getDayKey: getDayKey,
    ensureTownState: ensureTownState,
    isAtHubCoord: isAtHubCoord,
    resolveActiveSubZoneId: resolveActiveSubZoneId,
    updateNpcPatrol: updateNpcPatrol,
    getPatrolEntitiesForZone: getPatrolEntitiesForZone,
    getApothecaryStock: getApothecaryStock,
    buyApothecaryItem: buyApothecaryItem,
    getBuybackPrice: getBuybackPrice,
    getBuybackCandidates: getBuybackCandidates,
    sellJunkItem: sellJunkItem,
    useClinicService: useClinicService,
    useTavernService: useTavernService,
    openVanBaoLauMarket: openVanBaoLauMarket,
    getDailyQuestBoard: getDailyQuestBoard,
    acceptDailyQuest: acceptDailyQuest,
    turnInDailyQuest: turnInDailyQuest,
    recordWildClearForQuests: recordWildClearForQuests
  });
});
