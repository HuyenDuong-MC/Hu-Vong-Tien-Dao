/*
 * js/flames-system.js — Hệ Thống Dị Hỏa & Hỏa Chủng (v3.1.0)
 * - Thu phục Dị Hỏa qua Kỳ Ngộ / Boss T5+ bằng minigame chịu nhiệt ngắn theo deltaTime
 *   (hụt nhịp trừ Khí Huyết & tổn thương Ngũ Tạng qua ORGAN_SYSTEM.addDamage)
 * - Gắn / tháo Hỏa Chủng vào Lò Luyện Đan
 * - Ghi dấu taintCost lên đan thành phẩm & kích hoạt khi uống đan (không phá cấu trúc inventory string[])
 */
(function (global) {
  "use strict";

  function getFlamesData() {
    if (typeof FLAMES_DATA !== "undefined") return FLAMES_DATA;
    return global.FLAMES_DATA || null;
  }

  function getOrganSystem() {
    if (typeof ORGAN_SYSTEM !== "undefined") return ORGAN_SYSTEM;
    return global.ORGAN_SYSTEM || null;
  }

  function getEldritchRules() {
    if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") return ELDRITCH_RULES_SYSTEM;
    return global.ELDRITCH_RULES_SYSTEM || null;
  }

  function getFloor(state) {
    if (typeof getCurrentRealm === "function") {
      return Math.max(1, Math.min(9, Math.floor(Number(getCurrentRealm()?.floor || 1))));
    }
    if (typeof global.getCurrentRealm === "function") {
      return Math.max(1, Math.min(9, Math.floor(Number(global.getCurrentRealm()?.floor || 1))));
    }
    return Math.max(1, Math.min(9, Math.floor((Number.isFinite(Number(state?.realmIndex))?Number(state.realmIndex):0)/9)+1));
  }

  function saveStateSafe(state) {
    if (typeof saveGameState === "function") saveGameState(state);
    else if (typeof global.saveGameState === "function") global.saveGameState(state);
  }

  function syncTaintSafe() {
    if (typeof syncTaintThresholds === "function") syncTaintThresholds();
    else if (typeof global.syncTaintThresholds === "function") global.syncTaintThresholds();
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    const data = getFlamesData();
    if (!Array.isArray(state.flames)) {
      state.flames = [];
    } else {
      state.flames = Array.from(
        new Set(
          state.flames.filter((id) => typeof id === "string" && id.trim() && (!data || Boolean(data.getById(id))))
        )
      );
    }
    if (
      typeof state.activeFlame !== "string" ||
      !state.flames.includes(state.activeFlame) ||
      (data && !data.getById(state.activeFlame))
    ) {
      state.activeFlame = null;
    }
    if (!state.pillFlameMarks || typeof state.pillFlameMarks !== "object" || Array.isArray(state.pillFlameMarks)) {
      state.pillFlameMarks = {};
    }
    const enc = state.pendingFlameEncounter;
    if (
      !enc ||
      typeof enc !== "object" ||
      typeof enc.flameId !== "string" ||
      state.flames.includes(enc.flameId) ||
      (data && !data.getById(enc.flameId))
    ) {
      state.pendingFlameEncounter = null;
    }
    return state;
  }

  function getActiveFlame(state) {
    normalizeState(state);
    const data = getFlamesData();
    if (!data || !state?.activeFlame) return null;
    return data.getById(state.activeFlame);
  }

  function getOwnedFlames(state) {
    normalizeState(state);
    const data = getFlamesData();
    if (!data || !state) return [];
    return state.flames
      .map((id) => data.getById(id))
      .filter(Boolean)
      .sort((a, b) => b.tierIndex - a.tierIndex);
  }

  function equipFlame(flameId, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return false;
    normalizeState(state);
    const data = getFlamesData();
    const flame = data ? data.getById(flameId) : null;
    if (!flame || !state.flames.includes(flame.id)) return false;

    state.activeFlame = flame.id;
    log(`🔥 [Hỏa Chủng] Đã dẫn [${flame.name} • ${flame.tier}] vào Đan Lô (+${Math.round(flame.qualityBonus * 100)}% Đan Văn/Chất Lượng, -${Math.round(flame.burnRiskReduction * 100)}% Nổ Lò).`);
    saveStateSafe(state);
    return true;
  }

  function unequipFlame(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return false;
    normalizeState(state);
    if (!state.activeFlame) return false;
    const data = getFlamesData();
    const prev = data ? data.getById(state.activeFlame) : null;
    state.activeFlame = null;
    if (prev) {
      log(`🔥 [Hỏa Chủng] Đã thu hồi [${prev.name}] về Đan Điền, Lò trở về phàm hỏa.`);
    }
    saveStateSafe(state);
    return true;
  }

  function pickUnownedFlameForFloor(floor, state) {
    const data = getFlamesData();
    if (!data) return null;
    const eligible = data.getEligibleByFloor(floor).filter((f) => !(state.flames || []).includes(f.id));
    if (!eligible.length) return null;
    // Ưu tiên nhẹ Dị Hỏa gần tầng hiện tại
    const weighted = [];
    eligible.forEach((f) => {
      const w = f.minFloor === floor ? 3 : (f.minFloor >= floor - 1 ? 2 : 1);
      for (let i = 0; i < w; i++) weighted.push(f);
    });
    return weighted[Math.floor(Math.random() * weighted.length)] || eligible[0];
  }

  function triggerFlameEncounter(flameId, sourceLabel, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return null;
    normalizeState(state);
    const data = getFlamesData();
    const flame = data ? data.getById(flameId) : null;
    if (!flame || state.flames.includes(flame.id)) return null;
    state.pendingFlameEncounter = {
      flameId: flame.id,
      source: String(sourceLabel || flame.source || "Kỳ Ngộ Dị Hỏa")
    };
    log(`🔥 [Kỳ Ngộ Dị Hỏa] Phát hiện tàn hỏa [${flame.name} • ${flame.tier}] từ ${state.pendingFlameEncounter.source}! Vào tab Động Phủ → Lò Luyện Đan để chịu nhiệt thu phục Hỏa Chủng!`);
    if (typeof global.triggerGameFeedback === "function") {
      global.triggerGameFeedback("loot", `🔥 Phát hiện Dị Hỏa: ${flame.name}!`);
    }
    saveStateSafe(state);
    return flame;
  }

  function rollFlameEncounterFromFoe(foe, state, logFn) {
    if (!foe || !state || (state.isDead || Number(state.hp) <= 0)) return null;
    normalizeState(state);
    if (state.pendingFlameEncounter) return null;

    const floor = getFloor(state);
    if (floor < 5) return null; // Dị Hỏa chỉ xuất hiện từ Tầng 5+

    const kind = String(foe.kind || "");
    const isOver = kind.includes("Vượt Cấp");
    const isBoss = kind === "Boss" || isOver;
    const isElite = kind === "Tinh Anh";
    if (!isBoss && !(isElite && floor >= 6)) return null;

    const luckBonus = typeof global.getLuckDropBonus === "function" ? global.getLuckDropBonus(state) : 0;
    const baseChance = isOver ? 0.28 : (isBoss ? 0.18 : 0.06);
    const chance = Math.min(0.45, baseChance * (1 + luckBonus));
    if (Math.random() >= chance) return null;

    const picked = pickUnownedFlameForFloor(floor, state);
    if (!picked) return null;
    return triggerFlameEncounter(picked.id, `Boss [${foe.name || "Cổ Thú"}] (Tầng ${floor})`, state, logFn);
  }

  function rollFlameDiscoveryOnExplore(state, logFn) {
    if (!state || (state.isDead || Number(state.hp) <= 0) || !state.started) return null;
    normalizeState(state);
    if (state.pendingFlameEncounter) return null;

    const floor = getFloor(state);
    if (floor < 5) return null;

    let chance = 0.025 + Math.min(0.02, (floor - 5) * 0.004);
    const weatherId = state.weather?.id || "";
    if (weatherId === "loi-vu" || weatherId === "huyet-nguyet") chance += 0.015;
    if (Math.random() >= chance) return null;

    const picked = pickUnownedFlameForFloor(floor, state);
    if (!picked) return null;
    return triggerFlameEncounter(picked.id, `Kỳ Ngộ Tầng ${floor}`, state, logFn);
  }

  // ===== MINIGAME CHỊU NHIỆT (deltaTime-driven) =====
  let mg = null;
  let domCursorEl = null;
  let domSweetEl = null;

  function stopRaf() {
    if (mg && mg.rafId != null && typeof global.cancelAnimationFrame === "function") {
      global.cancelAnimationFrame(mg.rafId);
      mg.rafId = null;
    }
  }

  function syncDomCursor() {
    if (!mg) return;
    if (domCursorEl) {
      domCursorEl.style.left = `${(mg.pos * 100).toFixed(2)}%`;
    }
    if (domSweetEl) {
      domSweetEl.style.left = `${(mg.sweetStart * 100).toFixed(2)}%`;
      domSweetEl.style.width = `${(mg.sweetWidth * 100).toFixed(2)}%`;
    }
  }

  function stepSimulation(dtSec) {
    if (!mg || !mg.active || mg.finished) return null;
    const dt = Math.min(0.05, Math.max(0, Number(dtSec) || 0));
    if (dt <= 0) return mg;

    mg.elapsed += dt;
    let nextPos = mg.pos + mg.dir * mg.speed * dt;
    if (nextPos >= 1) {
      nextPos = 1 - (nextPos - 1);
      mg.dir = -1;
    } else if (nextPos <= 0) {
      nextPos = Math.abs(nextPos);
      mg.dir = 1;
    }
    mg.pos = Math.max(0, Math.min(1, nextPos));
    syncDomCursor();
    return mg;
  }

  function rafTick(nowMs) {
    if (!mg || !mg.active || mg.finished) {
      stopRaf();
      return;
    }
    if (mg.lastFrameMs > 0) {
      const dtSec = Math.min(0.05, Math.max(0, (nowMs - mg.lastFrameMs) / 1000));
      stepSimulation(dtSec);
    }
    mg.lastFrameMs = nowMs;
    if (typeof global.requestAnimationFrame === "function") {
      mg.rafId = global.requestAnimationFrame(rafTick);
    }
  }

  function startMinigame(flameId, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return null;
    normalizeState(state);
    const data = getFlamesData();
    const targetId = flameId || state.pendingFlameEncounter?.flameId;
    const flame = data ? data.getById(targetId) : null;
    if(!flame||!state.pendingFlameEncounter||state.pendingFlameEncounter.flameId!==flame.id||state.flames.includes(flame.id))return null;

    stopRaf();
    const cfg = flame.heatMinigame || {
      beatsRequired: 3,
      maxMisses: 3,
      speed: 0.85,
      sweetWidth: 0.20,
      missHpPct: 0.08,
      missOrgans: { tam: 5 }
    };
    const sweetWidth = Math.max(0.12, Math.min(0.35, Number(cfg.sweetWidth) || 0.2));
    const sweetStart = Math.max(0.15, Math.min(0.85 - sweetWidth, 0.5 - sweetWidth / 2));

    mg = {
      active: true,
      finished: false,
      outcome: null,
      flameId: flame.id,
      flameName: flame.name,
      flameTier: flame.tier,
      pos: 0.08,
      dir: 1,
      speed:Number(cfg.speed)>0&&Number.isFinite(Number(cfg.speed))?Number(cfg.speed):0.85,
      sweetStart,
      sweetWidth,
      hits: 0,
      beatsRequired: Math.max(1, Math.floor(Number(cfg.beatsRequired) || 3)),
      misses: 0,
      maxMisses: Math.max(1, Math.floor(Number(cfg.maxMisses) || 3)),
      missHpPct: Number(cfg.missHpPct) || 0.08,
      missOrgans: cfg.missOrgans || { tam: 5 },
      elapsed: 0,
      lastFrameMs: 0,
      rafId: null,
      lastMsg: "Canh kim hỏa rơi đúng vùng Hỏa Mạch rồi bấm Áp Chế!"
    };

    log(`🔥 [Thu Phục Dị Hỏa] Khởi động nghi thức chịu nhiệt áp chế [${flame.name} • ${flame.tier}] (${mg.beatsRequired} nhịp chuẩn, sai quá ${mg.maxMisses} lần Dị Hỏa sẽ bỏ trốn).`);
    if (typeof global.requestAnimationFrame === "function") {
      mg.rafId = global.requestAnimationFrame(rafTick);
    }
    return mg;
  }

  function attemptBeat(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!mg || !mg.active || mg.finished || !state || (state.isDead || Number(state.hp) <= 0)) {
      return { ok: false, outcome: "inactive" };
    }
    normalizeState(state);
    const data = getFlamesData();
    const flame = data ? data.getById(mg.flameId) : null;
    if(!flame||!state.pendingFlameEncounter||state.pendingFlameEncounter.flameId!==flame.id){stopRaf();mg.active=false;mg.finished=true;return{ok:false,outcome:"invalid"};}

    const inSweet = mg.pos >= mg.sweetStart && mg.pos <= (mg.sweetStart + mg.sweetWidth);
    if (inSweet) {
      mg.hits += 1;
      mg.lastMsg = `✓ Chuẩn nhịp (${mg.hits}/${mg.beatsRequired})! Hỏa mạch dịu xuống.`;
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");

      if (mg.hits >= mg.beatsRequired) {
        mg.finished = true;
        mg.active = false;
        mg.outcome = "captured";
        stopRaf();
        if (!state.flames.includes(flame.id)) {
          state.flames.push(flame.id);
        }
        const autoEquipped = !state.activeFlame;
        if (autoEquipped) {
          state.activeFlame = flame.id;
        }
        state.pendingFlameEncounter = null;
        log(`★ [Thu Phục Dị Hỏa Thành Công] Ngươi chịu qua hỏa độc, thu phục [${flame.name} • ${flame.tier}] thành Hỏa Chủng${autoEquipped ? " và tự động dẫn vào Đan Lô" : ""}!`);
        if (typeof global.triggerGameFeedback === "function") {
          global.triggerGameFeedback("loot", `🔥 Thu phục: ${flame.name}!`);
        }
        saveStateSafe(state);
        return { ok: true, hit: true, outcome: "captured", flame, autoEquipped };
      }

      // Dịch vùng ngọt ngẫu nhiên nhẹ cho nhịp kế tiếp
      const minS = 0.14;
      const maxS = Math.max(minS, 0.86 - mg.sweetWidth);
      mg.sweetStart = minS + Math.random() * (maxS - minS);
      syncDomCursor();
      return { ok: true, hit: true, outcome: "hit", hits: mg.hits, beatsRequired: mg.beatsRequired };
    }

    // Hụt nhịp -> phản phệ trừ HP & tổn thương Ngũ Tạng
    mg.misses += 1;
    const maxHp=Math.max(50,Number.isFinite(Number(state.maxHp))?Number(state.maxHp):100);
    const hpLoss=Math.max(5,Math.round(maxHp*(Number.isFinite(Number(mg.missHpPct))?Number(mg.missHpPct):0.08)));
    state.hp=Math.max(1,(Number.isFinite(Number(state.hp))?Number(state.hp):1)-hpLoss);

    const organSys = getOrganSystem();
    let organRes = null;
    if (organSys && typeof organSys.addDamage === "function") {
      organRes = organSys.addDamage(state, mg.missOrgans, log);
    }
    const organSummary = Object.entries(mg.missOrgans || {})
      .map(([k, v]) => `${k.toUpperCase()} +${v}`)
      .join(", ");

    mg.lastMsg = `✗ Hụt nhịp (${mg.misses}/${mg.maxMisses})! Phản hỏa thiêu đốt -${hpLoss} HP (${organSummary || "tổn Ngũ Tạng"}).`;
    log(`🔥 [Phản Phệ Dị Hỏa] Áp chế [${flame.name}] hụt nhịp — -${hpLoss} Khí Huyết, hỏa độc đốt Ngũ Tạng (${organSummary})!`);
    if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("hit");

    if (mg.misses >= mg.maxMisses) {
      mg.finished = true;
      mg.active = false;
      mg.outcome = "escaped";
      stopRaf();
      state.pendingFlameEncounter = null;
      log(`💨 [Dị Hỏa Thoát Khỏi] Không chịu nổi nhiệt độ [${flame.name}], tàn hỏa xuyên không bỏ trốn!`);
    }

    syncTaintSafe();
    saveStateSafe(state);
    return {
      ok: true,
      hit: false,
      outcome: mg.finished ? "escaped" : "miss",
      hpLoss,
      organRes,
      misses: mg.misses,
      maxMisses: mg.maxMisses
    };
  }

  function cancelMinigame(state, logFn) {
    stopRaf();
    if (mg) {
      mg.active = false;
      mg.finished = true;
      mg.outcome = "cancelled";
      if (typeof logFn === "function") {
        logFn(`🔥 [Thu Phục Dị Hỏa] Tạm dừng áp chế [${mg.flameName}] để dưỡng thương (vẫn giữ Kỳ Ngộ).`);
      }
    }
    domCursorEl = null;
    domSweetEl = null;
    if (state) saveStateSafe(state);
    return true;
  }

  function dismissEncounter(state, logFn) {
    stopRaf();
    mg = null;
    domCursorEl = null;
    domSweetEl = null;
    if (!state) return false;
    normalizeState(state);
    if (state.pendingFlameEncounter) {
      const data = getFlamesData();
      const f = data ? data.getById(state.pendingFlameEncounter.flameId) : null;
      state.pendingFlameEncounter = null;
      if (typeof logFn === "function" && f) {
        logFn(`[Kỳ Ngộ Dị Hỏa] Đã bỏ qua tàn hỏa [${f.name}].`);
      }
      saveStateSafe(state);
      return true;
    }
    return false;
  }

  function attachDom(cursorEl, sweetEl) {
    domCursorEl = cursorEl || null;
    domSweetEl = sweetEl || null;
    syncDomCursor();
  }

  function getMinigameState() {
    return mg;
  }

  // ===== GHI DẤU & KÍCH HOẠT TAINT COST TRÊN ĐAN THÀNH PHẨM =====
  function markBrewedPill(pillId, flame, state) {
    if(typeof pillId!=="string"||!pillId||!flame||!state)return null;
    normalizeState(state);
    const ghost = Math.max(0, Math.floor(Number(flame.taintCost?.ghost) || 0));
    const mut = Math.max(0, Math.floor(Number(flame.taintCost?.mut) || 0));
    if (ghost <= 0 && mut <= 0) return null;
    if (!Array.isArray(state.pillFlameMarks[pillId])) {
      state.pillFlameMarks[pillId] = [];
    }
    const mark = {
      flameId: flame.id,
      flameName: flame.name,
      ghost,
      mut
    };
    state.pillFlameMarks[pillId].push(mark);
    return mark;
  }

  function getPillMarkCount(pillId, state) {
    if (!pillId || !state || !state.pillFlameMarks) return 0;
    const list = state.pillFlameMarks[pillId];
    return Array.isArray(list) ? list.length : 0;
  }

  function consumePillFlameMark(pillId, state, logFn) {
    if (!pillId || !state || !state.pillFlameMarks) return null;
    const list = state.pillFlameMarks[pillId];
    if (!Array.isArray(list) || list.length === 0) return null;

    const mark=list.shift();
    if(!mark||typeof mark!=="object")return null;
    const _finT=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
    if (list.length === 0) {
      delete state.pillFlameMarks[pillId];
    }
    const rules = getEldritchRules();
    const gAdd = mark.ghost > 0
      ? _finT(rules && typeof rules.scaleTaintGain === "function" ? rules.scaleTaintGain(state, mark.ghost) : mark.ghost)
      : 0;
    const mAdd = mark.mut > 0
      ? _finT(rules && typeof rules.scaleTaintGain === "function" ? rules.scaleTaintGain(state, mark.mut) : mark.mut)
      : 0;

    if (gAdd > 0) state.ghostTaint = Math.min(100, Math.max(0, Number(state.ghostTaint || 0)) + gAdd);
    if (mAdd > 0) state.mutTaint = Math.min(100, Math.max(0, Number(state.mutTaint || 0)) + mAdd);

    const parts = [];
    if (gAdd > 0) parts.push(`+${gAdd} Quỷ Hóa`);
    if (mAdd > 0) parts.push(`+${mAdd} Dị Hóa`);
    if (parts.length && typeof logFn === "function") {
      logFn(`🔥 [Dư Hỏa Đan Dược • ${mark.flameName}] Dược lực mang theo hỏa độc: ${parts.join(", ")}!`);
    }
    syncTaintSafe();
    return { flameId: mark.flameId, flameName: mark.flameName, ghostAdded: gAdd, mutAdded: mAdd };
  }

  const FLAMES_SYSTEM = Object.freeze({
    version: "3.1.0",
    normalizeState,
    getActiveFlame,
    getOwnedFlames,
    equipFlame,
    unequipFlame,
    triggerFlameEncounter,
    rollFlameEncounterFromFoe,
    rollFlameDiscoveryOnExplore,
    startMinigame,
    stepSimulation,
    attemptBeat,
    cancelMinigame,
    dismissEncounter,
    attachDom,
    getMinigameState,
    markBrewedPill,
    getPillMarkCount,
    consumePillFlameMark
  });

  global.FLAMES_SYSTEM = FLAMES_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
