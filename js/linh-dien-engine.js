/* Linh Điền (Thời Gian Thực) — Engine thuần logic (State-Logic-Render tách biệt, Lô 4) */
(function (global) {
  "use strict";

  var VALID_STATES = { empty: 1, growing: 1, ready: 1, mutated: 1, withered: 1 };

  function cfg() { return global.LINH_DIEN_CONFIG; }
  function seeds() { return global.HERB_SEEDS || {}; }
  function num(v, d) { var n = Number(v); return Number.isFinite(n) ? n : d; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function createEmptyPlot(unlocked) {
    return {
      unlocked: Boolean(unlocked),
      seedId: null,
      plantedAt: 0,
      lastCalcAt: 0,
      elapsedMs: 0,
      targetMs: 0,
      wateredUntil: 0,
      dryMs: 0,
      mutChecked: false,
      state: "empty"
    };
  }

  function createDefaultLinhDienState() {
    var c = cfg() || { plotCount: 6, initialUnlocked: 3 };
    var plots = [];
    for (var i = 0; i < c.plotCount; i++) plots.push(createEmptyPlot(i < c.initialUnlocked));
    return { level: 1, lastClockMs: 0, serverNowOffset: 0, plots: plots };
  }

  function normalizeLinhDienState(raw) {
    var c = cfg() || { plotCount: 6, initialUnlocked: 3, maxGrowthMs: 126000000 };
    var def = createDefaultLinhDienState();
    if (!raw || typeof raw !== "object") return def;
    var out = {
      level: Math.max(1, Math.floor(num(raw.level, 1))),
      lastClockMs: Math.max(0, Math.floor(num(raw.lastClockMs, 0))),
      serverNowOffset: Math.floor(num(raw.serverNowOffset, 0)),
      plots: []
    };
    var srcPlots = Array.isArray(raw.plots) ? raw.plots : [];
    var seedMap = seeds();
    for (var i = 0; i < c.plotCount; i++) {
      var sp = srcPlots[i];
      var unlocked = i < c.initialUnlocked ? true : Boolean(sp && sp.unlocked);
      if (!sp || typeof sp !== "object") {
        out.plots.push(createEmptyPlot(unlocked));
        continue;
      }
      var seedId = typeof sp.seedId === "string" && seedMap[sp.seedId] ? sp.seedId : null;
      var stName = typeof sp.state === "string" && VALID_STATES[sp.state] ? sp.state : "empty";
      if (!unlocked || !seedId) stName = "empty";
      var targetMs = seedId
        ? Math.min(c.maxGrowthMs, Math.max(1000, Math.floor(num(sp.targetMs, seedMap[seedId].growthMs))))
        : 0;
      out.plots.push({
        unlocked: unlocked,
        seedId: stName === "empty" ? null : seedId,
        plantedAt: stName === "empty" ? 0 : Math.max(0, Math.floor(num(sp.plantedAt, 0))),
        lastCalcAt: stName === "empty" ? 0 : Math.max(0, Math.floor(num(sp.lastCalcAt, 0))),
        elapsedMs: stName === "empty" ? 0 : clamp(num(sp.elapsedMs, 0), 0, targetMs || c.maxGrowthMs),
        targetMs: stName === "empty" ? 0 : targetMs,
        wateredUntil: stName === "empty" ? 0 : Math.max(0, Math.floor(num(sp.wateredUntil, 0))),
        dryMs: stName === "empty" ? 0 : Math.max(0, num(sp.dryMs, 0)),
        mutChecked: stName === "empty" ? false : Boolean(sp.mutChecked),
        state: stName
      });
    }
    return out;
  }

  function ensureLinhDien(state) {
    if (!state || typeof state !== "object") return createDefaultLinhDienState();
    if (!state.linhDien || !Array.isArray(state.linhDien.plots) || state.linhDien.plots.length !== (cfg() ? cfg().plotCount : 6)) {
      state.linhDien = normalizeLinhDienState(state.linhDien);
    }
    return state.linhDien;
  }

  function getLinhDienNow(state, overrideNowMs) {
    if (overrideNowMs != null && Number.isFinite(Number(overrideNowMs))) {
      return Math.floor(Number(overrideNowMs));
    }
    var ld = ensureLinhDien(state);
    return Math.floor(Date.now() + num(ld.serverNowOffset, 0));
  }

  function syncServerTimeOffset(state, serverMs) {
    if (!state || !Number.isFinite(Number(serverMs)) || Number(serverMs) <= 0) return 0;
    var ld = ensureLinhDien(state);
    ld.serverNowOffset = Math.floor(Number(serverMs) - Date.now());
    return ld.serverNowOffset;
  }

  function getEconomyHelpers() {
    if (typeof ECONOMY_HELPERS !== "undefined" && ECONOMY_HELPERS) return ECONOMY_HELPERS;
    return global.ECONOMY_HELPERS || null;
  }

  function getLinhThachSafe(state) {
    var eh = getEconomyHelpers();
    if (eh && typeof eh.getLinhThach === "function") return eh.getLinhThach(state);
    return Math.max(0, Math.floor(num(state && state.linhThach, 0)));
  }

  function spendLinhThachSafe(state, cost) {
    var eh = getEconomyHelpers();
    if (eh && typeof eh.addLinhThach === "function") {
      return eh.addLinhThach(state, -cost);
    }
    var cur = Math.max(0, Math.floor(num(state && state.linhThach, 0)));
    state.linhThach = Math.max(0, cur - Math.round(num(cost, 0)));
    return state.linhThach;
  }

  function isTaintTriggered(state) {
    var c = cfg();
    if (!state || !c || !c.taintThresholds) return false;
    var th = c.taintThresholds;
    var wd = typeof WORLD_DECAY !== "undefined" ? WORLD_DECAY : global.WORLD_DECAY;
    var curDecay = (wd && typeof wd.getDecay === "function")
      ? num(wd.getDecay(), num(state.worldDecay, 0))
      : num(state.worldDecay, 0);
    return num(state.ghostTaint, 0) >= th.ghostTaint ||
      num(state.mutTaint, 0) >= th.mutTaint ||
      curDecay >= th.worldDecay;
  }

  function checkActionGuard(state) {
    if (!state) return { ok: false, msg: "Chưa có dữ liệu nhân vật." };
    if (state.isDead || num(state.hp, 1) <= 0) return { ok: false, msg: "Đã tử vong, không thể thao tác Linh Điền." };
    if (state.activeMinigame) return { ok: false, msg: "Đang trong minigame, tạm khóa Linh Điền." };
    if (num(state.devouredTurnsLeft, 0) > 0) return { ok: false, msg: "Đang bị cắn nuốt, không thể thao tác Linh Điền." };
    return { ok: true };
  }

  function countItem(state, itemId) {
    if (!state || !Array.isArray(state.inventory) || !itemId) return 0;
    var c = 0;
    for (var i = 0; i < state.inventory.length; i++) if (state.inventory[i] === itemId) c++;
    return c;
  }

  function consumeItem(state, itemId, qty) {
    qty = Math.max(1, Math.floor(num(qty, 1)));
    if (countItem(state, itemId) < qty) return false;
    var left = qty;
    for (var i = state.inventory.length - 1; i >= 0 && left > 0; i--) {
      if (state.inventory[i] === itemId) {
        state.inventory.splice(i, 1);
        left--;
      }
    }
    return true;
  }

  function addItem(state, itemId, qty) {
    if (!state || !itemId) return;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    qty = Math.max(1, Math.floor(num(qty, 1)));
    for (var i = 0; i < qty; i++) state.inventory.push(itemId);
  }

  function persist(state) {
    if (typeof global.saveGameState === "function") {
      try { global.saveGameState(state); } catch (_) {}
    }
  }

  function syncPlots(state, overrideNowMs, rngFn) {
    var ld = ensureLinhDien(state);
    var c = cfg();
    var seedMap = seeds();
    var nowMs = getLinhDienNow(state, overrideNowMs);
    var clockRolledBack = ld.lastClockMs > 0 && nowMs < ld.lastClockMs;
    var rng = typeof rngFn === "function" ? rngFn : Math.random;
    var changed = false;

    for (var i = 0; i < ld.plots.length; i++) {
      var p = ld.plots[i];
      if (!p || !p.unlocked || p.state !== "growing" || !p.seedId) continue;
      var seed = seedMap[p.seedId];
      if (!seed) {
        ld.plots[i] = createEmptyPlot(true);
        changed = true;
        continue;
      }
      var lastCalc = p.lastCalcAt > 0 ? p.lastCalcAt : (p.plantedAt || nowMs);
      var dtMs = clockRolledBack ? 0 : Math.max(0, nowMs - lastCalc);
      if (dtMs > 0) {
        var wetEnd = Math.min(nowMs, Math.max(lastCalc, p.wateredUntil || 0));
        var wetMs = Math.max(0, wetEnd - lastCalc);
        var dryElapsedMs = Math.max(0, dtMs - wetMs);
        p.elapsedMs += wetMs * c.wetSpeedMultiplier + dryElapsedMs;
        p.dryMs += dryElapsedMs;

        if (p.elapsedMs >= p.targetMs) {
          p.elapsedMs = p.targetMs;
          p.state = "ready";
        } else {
          if (!p.mutChecked && p.dryMs >= p.targetMs * c.mutCheckDryRatio && isTaintTriggered(state)) {
            p.mutChecked = true;
            if (rng() < num(seed.mutChance, 0.35)) {
              p.state = "mutated";
            }
          }
          if (p.state === "growing" && p.dryMs >= Math.max(p.targetMs * c.witherDryRatio, c.witherMinDryMs)) {
            p.state = "withered";
          }
        }
        p.lastCalcAt = nowMs;
        changed = true;
      } else if (!clockRolledBack && p.lastCalcAt === 0) {
        p.lastCalcAt = nowMs;
      }
    }

    if (!clockRolledBack && nowMs > ld.lastClockMs) {
      ld.lastClockMs = nowMs;
    }
    if (changed) persist(state);
    return ld;
  }

  function unlockPlot(state, idx, overrideNowMs) {
    var g = checkActionGuard(state);
    if (!g.ok) return g;
    var ld = syncPlots(state, overrideNowMs);
    var c = cfg();
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= ld.plots.length) return { ok: false, msg: "Ô đất không hợp lệ." };
    var p = ld.plots[idx];
    if (p.unlocked) return { ok: false, msg: "Ô đất đã được khai khẩn." };
    var cost = Math.max(0, num(c.unlockCosts[idx], 300));
    var curLt = getLinhThachSafe(state);
    if (curLt < cost) return { ok: false, msg: "Cần " + cost + " Linh Thạch để mở ô đất này." };
    spendLinhThachSafe(state, cost);
    p.unlocked = true;
    p.state = "empty";
    persist(state);
    return { ok: true, msg: "Đã khai khẩn ô Linh Điền #" + (idx + 1) + " (-" + cost + " Linh Thạch).", cost: cost };
  }

  function plantSeed(state, idx, seedId, overrideNowMs) {
    var g = checkActionGuard(state);
    if (!g.ok) return g;
    var ld = syncPlots(state, overrideNowMs);
    var c = cfg();
    var seed = seeds()[seedId];
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= ld.plots.length) return { ok: false, msg: "Ô đất không hợp lệ." };
    if (!seed) return { ok: false, msg: "Không tìm thấy hạt giống." };
    var p = ld.plots[idx];
    if (!p.unlocked) return { ok: false, msg: "Ô đất chưa mở khóa." };
    if (p.state !== "empty") return { ok: false, msg: "Ô đất đang có cây." };
    if (!consumeItem(state, seed.seedItemId, 1)) return { ok: false, msg: "Trong kho không có hạt " + seed.name + "." };
    var nowMs = getLinhDienNow(state, overrideNowMs);
    var targetMs = Math.min(c.maxGrowthMs, Math.max(1000, seed.growthMs));
    p.seedId = seed.id;
    p.plantedAt = nowMs;
    p.lastCalcAt = nowMs;
    p.elapsedMs = 0;
    p.targetMs = targetMs;
    p.wateredUntil = 0;
    p.dryMs = 0;
    p.mutChecked = false;
    p.state = "growing";
    ld.lastClockMs = Math.max(ld.lastClockMs, nowMs);
    persist(state);
    return { ok: true, msg: "Đã gieo " + seed.name + " vào ô #" + (idx + 1) + "." };
  }

  function waterPlot(state, idx, overrideNowMs) {
    var g = checkActionGuard(state);
    if (!g.ok) return g;
    var ld = syncPlots(state, overrideNowMs);
    var c = cfg();
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= ld.plots.length) return { ok: false, msg: "Ô đất không hợp lệ." };
    var p = ld.plots[idx];
    if (!p.unlocked || p.state !== "growing" || !p.seedId) return { ok: false, msg: "Chỉ tưới được ô đang sinh trưởng." };
    var nowMs = getLinhDienNow(state, overrideNowMs);
    if (p.wateredUntil > nowMs) return { ok: false, msg: "Ô đất vẫn đang ẩm Linh Thủy." };
    var cost = Math.max(0, num(c.waterCostLinhThach, 5));
    var curLt = getLinhThachSafe(state);
    if (curLt < cost) return { ok: false, msg: "Cần " + cost + " Linh Thạch để dẫn Linh Thủy tưới ô." };
    spendLinhThachSafe(state, cost);
    var dur = clamp(Math.round(p.targetMs * c.waterDurationRatio), c.waterDurationMinMs, c.waterDurationMaxMs);
    p.wateredUntil = nowMs + dur;
    p.lastCalcAt = nowMs;
    ld.lastClockMs = Math.max(ld.lastClockMs, nowMs);
    persist(state);
    return { ok: true, msg: "Đã tưới Linh Thủy ô #" + (idx + 1) + " (-" + cost + " LT, ẩm " + formatRemaining(dur) + ").", cost: cost, durationMs: dur };
  }

  function purifyPlot(state, idx, overrideNowMs) {
    var g = checkActionGuard(state);
    if (!g.ok) return g;
    var ld = syncPlots(state, overrideNowMs);
    var c = cfg();
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= ld.plots.length) return { ok: false, msg: "Ô đất không hợp lệ." };
    var p = ld.plots[idx];
    if (!p.unlocked || p.state !== "mutated" || !p.seedId) return { ok: false, msg: "Ô đất không ở trạng thái Dị Biến." };
    if (!consumeItem(state, c.purifyItemId, 1)) return { ok: false, msg: "Cần 1 Trấn Ma Thủy để tẩy tịnh ô Dị Biến." };
    p.state = "ready";
    p.elapsedMs = p.targetMs;
    persist(state);
    return { ok: true, msg: "Đã dùng 1 Trấn Ma Thủy tẩy tịnh ô #" + (idx + 1) + " về trạng thái chín sạch." };
  }

  function harvestPlot(state, idx, overrideNowMs, rngFn) {
    var g = checkActionGuard(state);
    if (!g.ok) return g;
    var ld = syncPlots(state, overrideNowMs);
    var c = cfg();
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= ld.plots.length) return { ok: false, msg: "Ô đất không hợp lệ." };
    var p = ld.plots[idx];
    if (!p.unlocked) return { ok: false, msg: "Ô đất chưa mở khóa." };
    if (p.state !== "ready" && p.state !== "mutated" && p.state !== "withered") {
      return { ok: false, msg: "Ô đất chưa thể thu hoạch hay dọn dẹp." };
    }
    var prevState = p.state;
    var seed = seeds()[p.seedId];
    // Chống double-harvest: xóa trạng thái ô trước khi cộng vật phẩm
    ld.plots[idx] = createEmptyPlot(true);

    if (prevState === "withered" || !seed) {
      persist(state);
      return { ok: true, state: "withered", qty: 0, msg: "Đã dọn sạch thảo dược héo úa tại ô #" + (idx + 1) + "." };
    }

    var rng = typeof rngFn === "function" ? rngFn : Math.random;
    var minY = Math.max(1, num(seed.yield && seed.yield[0], 1));
    var maxY = Math.max(minY, num(seed.yield && seed.yield[1], minY));
    var baseQty = minY + Math.floor(rng() * (maxY - minY + 1));
    var qty = prevState === "mutated" ? Math.ceil(baseQty * num(c.mutatedYieldMult, 1.5)) : baseQty;
    addItem(state, seed.harvestItemId, qty);

    var taintMsg = "";
    if (prevState === "mutated") {
      var gain = num(c.mutatedHarvestTaintGain, 6);
      if (num(state.mutTaint, 0) > num(state.ghostTaint, 0)) {
        state.mutTaint = clamp(num(state.mutTaint, 0) + gain, 0, 100);
        taintMsg = " (+Dị Hóa " + gain + "%)";
      } else {
        state.ghostTaint = clamp(num(state.ghostTaint, 0) + gain, 0, 100);
        taintMsg = " (+Quỷ Hóa " + gain + "%)";
      }
      var syncTaintFn = typeof syncTaintThresholds === "function" ? syncTaintThresholds : global.syncTaintThresholds;
      if (typeof syncTaintFn === "function") {
        try { syncTaintFn(); } catch (_) {}
      }
    }
    persist(state);
    return {
      ok: true,
      state: prevState,
      itemId: seed.harvestItemId,
      qty: qty,
      msg: "Thu hoạch " + seed.name + " ×" + qty + taintMsg + "."
    };
  }

  function getEstimatedRemainingMs(plot, nowMs) {
    if (!plot || plot.state !== "growing" || !plot.targetMs) return 0;
    var c = cfg();
    var remainEff = Math.max(0, plot.targetMs - plot.elapsedMs);
    if (remainEff <= 0) return 0;
    var wetLeft = Math.max(0, (plot.wateredUntil || 0) - nowMs);
    var wetEff = wetLeft * c.wetSpeedMultiplier;
    if (remainEff <= wetEff) return Math.ceil(remainEff / c.wetSpeedMultiplier);
    return Math.ceil(wetLeft + (remainEff - wetEff));
  }

  function formatRemaining(ms) {
    ms = Math.max(0, Math.ceil(num(ms, 0)));
    if (ms <= 0) return "0p";
    var totalSec = Math.ceil(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (h > 0) return h + "g " + (m < 10 ? "0" + m : m) + "p";
    if (m > 0) return m + "p " + (s < 10 ? "0" + s : s) + "s";
    return s + "s";
  }

  function hasAttentionBadge(state) {
    if (!state || !state.linhDien || !Array.isArray(state.linhDien.plots)) return false;
    return state.linhDien.plots.some(function (p) { return p && (p.state === "ready" || p.state === "mutated"); });
  }

  global.LINH_DIEN_ENGINE = {
    createEmptyPlot: createEmptyPlot,
    createDefaultLinhDienState: createDefaultLinhDienState,
    normalizeLinhDienState: normalizeLinhDienState,
    ensureLinhDien: ensureLinhDien,
    getLinhDienNow: getLinhDienNow,
    syncServerTimeOffset: syncServerTimeOffset,
    syncPlots: syncPlots,
    unlockPlot: unlockPlot,
    plantSeed: plantSeed,
    waterPlot: waterPlot,
    purifyPlot: purifyPlot,
    harvestPlot: harvestPlot,
    getEstimatedRemainingMs: getEstimatedRemainingMs,
    formatRemaining: formatRemaining,
    hasAttentionBadge: hasAttentionBadge
  };
})(typeof window !== "undefined" ? window : globalThis);
