(function (root, factory) {
  var ldData = null;
  var ringGen = null;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { ldData = require("./linh-di-data.js"); } catch (_) {}
    try { ringGen = require("./outer-ring-gen.js"); } catch (_) {}
  }
  if (!ldData && root && root.LINH_DI_DATA) ldData = root.LINH_DI_DATA;
  if (!ringGen && root && root.OUTER_RING_GEN) ringGen = root.OUTER_RING_GEN;
  var exported = factory(ldData, ringGen);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.LINH_DI_ENGINE = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (LD_DATA, RING_GEN) {
  "use strict";

  function getLdData() {
    if (LD_DATA) return LD_DATA;
    if (typeof globalThis !== "undefined" && globalThis.LINH_DI_DATA) {
      LD_DATA = globalThis.LINH_DI_DATA;
      return LD_DATA;
    }
    throw new Error("LINH_DI_DATA is required before LINH_DI_ENGINE");
  }

  function isQuyTu(state) {
    var gen = RING_GEN || (typeof globalThis !== "undefined" ? globalThis.OUTER_RING_GEN : null);
    if (gen && typeof gen.isQuyTuPath === "function") return gen.isQuyTuPath(state);
    return Boolean(state && typeof state === "object" && state.branchId === "quy-tu");
  }

  function num(v, d) {
    var n = Number(v);
    return Number.isFinite(n) ? n : d;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function findAvailableSealItem(def, state) {
    var inv = Array.isArray(state && state.inventory) ? state.inventory : [];
    var ids = (def && def.sealCost && Array.isArray(def.sealCost.itemIds)) ? def.sealCost.itemIds : [];
    for (var i = 0; i < ids.length; i++) {
      if (inv.indexOf(ids[i]) !== -1) return ids[i];
    }
    return null;
  }

  function createLinhDiEncounter(opts) {
    opts = opts || {};
    var data = getLdData();
    var state = opts.state || {};
    var chunk = opts.chunk || null;
    var biomeId = opts.biomeId || (chunk && chunk.biomeId) || "";
    var def = data.resolveLinhDiForNode(opts.linhDiId || opts.node || "", biomeId);
    var savedStep = state.knownRules && typeof state.knownRules === "object" ? num(state.knownRules[def.id], 0) : 0;
    var knownStep = Math.max(0, Math.min(def.clueSteps.length, Math.floor(num(opts.knownStep, savedStep))));
    var isQt = isQuyTu(state);
    return {
      encounterType: "linh-di",
      id: def.id,
      linkedDomainId: def.linkedDomainId || null,
      nodeId: (opts.node && opts.node.id) || (chunk && chunk.linhDiCandidate && chunk.linhDiCandidate.id) || ("linhdi-" + def.id),
      chunkKey: (opts.node && opts.node.chunkKey) || (chunk && chunk.key) || null,
      name: def.name,
      ruleType: def.ruleType,
      loreLine: def.loreLine,
      def: def,
      turn: 1,
      knownStep: knownStep,
      suppression: 0,
      suppressTarget: (def.containmentReq && def.containmentReq.suppressTarget) || 100,
      lastAction: null,
      guardReady: false,
      knockActive: def.ruleType === "knock_three",
      darkPhaseActive: false,
      tempMaxHpClip: 0,
      isQuyTu: isQt,
      finished: false,
      outcome: "ongoing"
    };
  }

  function cloneEnc(enc) {
    return {
      encounterType: enc.encounterType,
      id: enc.id,
      linkedDomainId: enc.linkedDomainId,
      nodeId: enc.nodeId,
      chunkKey: enc.chunkKey,
      name: enc.name,
      ruleType: enc.ruleType,
      loreLine: enc.loreLine,
      def: enc.def,
      turn: enc.turn,
      knownStep: enc.knownStep,
      suppression: enc.suppression,
      suppressTarget: enc.suppressTarget,
      lastAction: enc.lastAction,
      guardReady: enc.guardReady,
      knockActive: enc.knockActive,
      darkPhaseActive: enc.darkPhaseActive,
      tempMaxHpClip: enc.tempMaxHpClip,
      isQuyTu: enc.isQuyTu,
      finished: enc.finished,
      outcome: enc.outcome
    };
  }

  function stepLinhDiAction(enc, action, state, rng) {
    if (!enc || enc.finished) {
      return { encounter: enc, stateDelta: {}, logs: [], outcome: (enc && enc.outcome) || "ended", shouldClearChunk: false };
    }
    var st = state || {};
    var next = cloneEnc(enc);
    var def = next.def || getLdData().getLinhDiById(next.id);
    var cost = def.backlashCost || {};
    var isQt = isQuyTu(st);
    next.isQuyTu = isQt;
    var rollFn = typeof rng === "function" ? rng : Math.random;
    var delta = {
      hpDelta: 0,
      sanityDelta: 0,
      ghostTaintDelta: 0,
      mutTaintDelta: 0,
      linhThachDelta: 0,
      organDamageDelta: null,
      consumeItemId: null,
      knownRuleStep: null,
      containNguQuyEntry: null,
      tempMaxHpClipDelta: 0
    };
    var logs = [];
    var outcome = "ongoing";
    var shouldClearChunk = false;

    // Khóa chặt Đối Kháng / Giam Giữ theo đúng nhánh chủ tu quy-tu (TUYỆT ĐỐI KHÔNG suy từ ghostTaint)
    if ((action === "resistGhost" || action === "containGhost") && !isQt) {
      logs.push("[Linh Dị] Chỉ nhánh Quỷ Tu mới có thể Đối Kháng hoặc Giam Giữ Lệ Quỷ!");
      return { encounter: next, stateDelta: delta, logs: logs, outcome: "blocked", shouldClearChunk: false };
    }

    // Kiểm trước điều kiện tài nguyên / ngưỡng áp chế để hành động không hợp lệ bị chặn sạch, không gây phản phệ hay trừ âm
    var preSealItem = null;
    if (action === "sealTemp") {
      preSealItem = findAvailableSealItem(def, st);
      if (!preSealItem) {
        var preSc = def.sealCost || {};
        var preNeedSan = num(preSc.fallbackSanity, 12);
        var preNeedLt = num(preSc.fallbackLinhThach, 25);
        if (num(st.sanity, 0) < preNeedSan || num(st.linhThach, 0) < preNeedLt) {
          logs.push("[Phong Ấn Tạm] Cần 1 Trấn Ma/Thanh Tâm Phù hoặc " + preNeedSan + " Minh Tâm + " + preNeedLt + " Linh Thạch.");
          return { encounter: next, stateDelta: delta, logs: logs, outcome: "insufficient_resource", shouldClearChunk: false };
        }
      }
    } else if (action === "containGhost") {
      var preReqTarget = next.suppressTarget || 100;
      if (next.suppression < preReqTarget) {
        logs.push("[Giam Giữ] Cần đạt Áp Chế " + preReqTarget + "% trước khi Giam Giữ (hiện " + next.suppression + "%).");
        return { encounter: next, stateDelta: delta, logs: logs, outcome: "not_ready", shouldClearChunk: false };
      }
      var preSlots = Array.isArray(st.nguQuy) ? st.nguQuy : [];
      var preOwned = preSlots.some(function (e) { return e && e.id === def.id; });
      if (!preOwned && preSlots.length >= 5) {
        logs.push("[Giam Giữ] Đã đầy 5 ô Ngự Quỷ, không thể chứa thêm Lệ Quỷ mới!");
        return { encounter: next, stateDelta: delta, logs: logs, outcome: "slots_full", shouldClearChunk: false };
      }
    }

    // Luật riêng Vô Đầu Quỷ Ảnh (shadow_no_repeat): lặp cùng hành động liên tiếp hoặc đánh mù trong pha tối
    var shadowBlindAttack = next.ruleType === "shadow_no_repeat" && next.darkPhaseActive && !next.guardReady && (action === "resistGhost" || action === "sealTemp");
    var shadowRepeat = next.ruleType === "shadow_no_repeat" && next.lastAction && next.lastAction === action && action !== "retreat";
    if (shadowRepeat || shadowBlindAttack) {
      var clipPct = num(cost.repeatMaxHpClipPct, 0.12);
      var clipAmt = Math.max(8, Math.round(Math.max(50, num(st.maxHp, 100)) * clipPct));
      var shGhost = num(cost.shadowGhostGain, 7);
      next.tempMaxHpClip += clipAmt;
      delta.tempMaxHpClipDelta = clipAmt;
      delta.hpDelta -= Math.round(clipAmt * 0.5);
      delta.ghostTaintDelta += shGhost;
      logs.push(
        shadowRepeat
          ? "[Vô Đầu Quỷ Ảnh] Lặp lại hành động 2 lượt liên tiếp! Bóng cụt cổ chồng lên gáy — xén -" + clipAmt + " Khí Huyết tối đa tạm thời, +" + shGhost + " Quỷ Hóa."
          : "[Vô Đầu Quỷ Ảnh] Hành động mù trong pha tối! Bóng cụt cổ áp sát — xén -" + clipAmt + " Khí Huyết tối đa tạm thời, +" + shGhost + " Quỷ Hóa."
      );
    }

    if (action === "probeRule") {
      var sanCost = num(cost.sanityPerProbe, 6);
      delta.sanityDelta -= sanCost;
      if (next.knownStep < def.clueSteps.length) {
        next.knownStep += 1;
        delta.knownRuleStep = { id: def.id, step: next.knownStep };
        logs.push("◈ [Quan Sát] Đã ghi nhận manh mối " + next.knownStep + "/" + def.clueSteps.length + " (-" + sanCost + " Minh Tâm).");
      } else {
        next.suppression = clamp(next.suppression + 15, 0, next.suppressTarget);
        logs.push("◈ [Quan Sát] Đã nắm rõ quy luật của " + def.name + " (+15% Áp Chế).");
      }
    } else if (action === "guardWait") {
      next.guardReady = true;
      if (next.ruleType === "knock_three" && next.knockActive) {
        next.knockActive = false;
        next.suppression = clamp(next.suppression + 20, 0, next.suppressTarget);
        logs.push("✦ [Hạ Khí] Ngươi giữ im lặng, lánh khỏi nguồn tiếng gõ 3 nhịp — âm khí lắng xuống (+20% Áp Chế).");
      } else if (next.ruleType === "motion_sense") {
        next.suppression = clamp(next.suppression + 20, 0, next.suppressTarget);
        logs.push("✦ [Đứng Im / Hạ Khí] Ngươi đứng im tuyệt đối — Quỷ Nhãn mất dấu chuyển động (+20% Áp Chế).");
      } else if (next.ruleType === "shadow_no_repeat") {
        next.darkPhaseActive = false;
        next.suppression = clamp(next.suppression + 20, 0, next.suppressTarget);
        logs.push("✦ [Giữ Sáng Tách Bóng] Ngươi giữ sáng, tách bóng khỏi Vô Đầu Quỷ Ảnh (+20% Áp Chế).");
      } else {
        next.suppression = clamp(next.suppression + 15, 0, next.suppressTarget);
        logs.push("✦ [Thủ / Hạ Khí] Hóa giải nhịp quy luật của " + def.name + " (+15% Áp Chế).");
      }
    } else if (action === "retreat") {
      // Rút lui LUÔN khả dụng cho cả 4 nhánh và KHÔNG BAO GIỜ ghi clearedChunks
      var safeExit = false;
      if (next.ruleType === "motion_sense") {
        safeExit = Boolean(next.guardReady && next.knownStep >= 1);
      } else if (next.ruleType === "knock_three") {
        safeExit = Boolean(next.guardReady || !next.knockActive);
      } else if (next.ruleType === "shadow_no_repeat") {
        safeExit = Boolean(next.lastAction !== "retreat" && (next.guardReady || (!next.darkPhaseActive && next.knownStep >= 1)));
      }
      if (safeExit) {
        logs.push("↩ [Rút Lui An Toàn] Nương theo quy luật của " + def.name + ", ngươi rút khỏi vùng Linh Dị không hề hấn.");
        outcome = "retreated_safe";
      } else {
        var bSan = num(cost.blindRetreatSanity, 16);
        var bHp = Math.max(10, Math.round(Math.max(50, num(st.maxHp, 100)) * num(cost.blindRetreatHpPct, 0.15)));
        delta.sanityDelta -= bSan;
        delta.hpDelta -= bHp;
        if (next.ruleType === "knock_three") {
          var kOrg = num(cost.knockOrganDmg, 8);
          delta.organDamageDelta = { tam: kOrg, phe: kOrg };
        }
        logs.push("⚠ [Rút Lui Mù] Vi phạm quy luật của " + def.name + "! Mất -" + bHp + " Khí Huyết và -" + bSan + " Minh Tâm.");
        outcome = "retreated_penalized";
      }
      next.finished = true;
      next.outcome = outcome;
      shouldClearChunk = false;
    } else if (action === "sealTemp") {
      if (next.ruleType === "knock_three" && next.knockActive && !next.guardReady) {
        var kSan = num(cost.knockSanityLoss, 16);
        var kHp = Math.max(8, Math.round(num(st.maxHp, 100) * num(cost.knockHpPct, 0.12)));
        var kOrgSeal = num(cost.knockOrganDmg, 8);
        delta.sanityDelta -= kSan;
        delta.hpDelta -= kHp;
        delta.organDamageDelta = { tam: kOrgSeal, phe: kOrgSeal };
        logs.push("⚠ [Tiếng Gõ 3 Nhịp Phản Phệ] Ra tay vội lúc tiếng gõ đang vang! -" + kHp + " Khí Huyết, -" + kSan + " Minh Tâm, tổn hại Tâm/Phế!");
      } else {
        var itemId = findAvailableSealItem(def, st);
        var sc = def.sealCost || {};
        if (itemId) {
          delta.consumeItemId = itemId;
          logs.push("✦ [Phong Ấn Tạm] Dùng 1 [" + itemId + "] trấn áp tạm " + def.name + "!");
          next.finished = true;
          outcome = "sealed";
          next.outcome = outcome;
          shouldClearChunk = true;
        } else {
          var needSan = num(sc.fallbackSanity, 12);
          var needLt = num(sc.fallbackLinhThach, 25);
          var curSan = num(st.sanity, 0);
          var curLt = num(st.linhThach, 0);
          if (curSan >= needSan && curLt >= needLt) {
            delta.sanityDelta -= needSan;
            delta.linhThachDelta -= needLt;
            logs.push("✦ [Phong Ấn Tạm] Tiêu hao " + needSan + " Minh Tâm & " + needLt + " Linh Thạch để phong ấn tạm " + def.name + "!");
            next.finished = true;
            outcome = "sealed";
            next.outcome = outcome;
            shouldClearChunk = true;
          } else {
            logs.push("[Phong Ấn Tạm] Cần 1 Trấn Ma/Thanh Tâm Phù hoặc " + needSan + " Minh Tâm + " + needLt + " Linh Thạch.");
            return { encounter: next, stateDelta: delta, logs: logs, outcome: "insufficient_resource", shouldClearChunk: false };
          }
        }
      }
    } else if (action === "resistGhost") {
      var gtCost = num(cost.ghostTaintPerResist, 8);
      delta.ghostTaintDelta += gtCost;
      if (next.ruleType === "knock_three" && next.knockActive && !next.guardReady) {
        var krSan = num(cost.knockSanityLoss, 16);
        var krHp = Math.max(8, Math.round(num(st.maxHp, 100) * num(cost.knockHpPct, 0.12)));
        var krOrg = num(cost.knockOrganDmg, 8);
        delta.sanityDelta -= krSan;
        delta.hpDelta -= krHp;
        delta.organDamageDelta = { tam: krOrg, phe: krOrg };
        logs.push("⚠ [Quỷ Gõ Cửa Phản Phệ] Đối kháng vội lúc 3 tiếng gõ đang bật! -" + krHp + " Khí Huyết, -" + krSan + " Minh Tâm, +" + gtCost + " Quỷ Hóa, tổn hại Tâm/Phế.");
      } else {
        var supGain = 35 + (next.knownStep >= 2 ? 15 : 0) + (next.guardReady ? 10 : 0);
        next.suppression = clamp(next.suppression + supGain, 0, next.suppressTarget);
        if (rollFn() < 0.25) {
          var backHp = Math.max(5, Math.round(num(st.maxHp, 100) * 0.06));
          delta.hpDelta -= backHp;
          logs.push("❖ [Đối Kháng] Áp chế +" + supGain + "% (" + next.suppression + "/" + next.suppressTarget + "), +" + gtCost + " Quỷ Hóa, chịu phản phệ -" + backHp + " Khí Huyết.");
        } else {
          logs.push("❖ [Đối Kháng] Dùng Quỷ Lực áp chế " + def.name + " +" + supGain + "% (" + next.suppression + "/" + next.suppressTarget + "), +" + gtCost + " Quỷ Hóa.");
        }
      }
    } else if (action === "containGhost") {
      var reqTarget = next.suppressTarget || 100;
      if (next.suppression < reqTarget) {
        logs.push("[Giam Giữ] Cần đạt Áp Chế " + reqTarget + "% trước khi Giam Giữ (hiện " + next.suppression + "%).");
        return { encounter: next, stateDelta: delta, logs: logs, outcome: "not_ready", shouldClearChunk: false };
      }
      var curSlots = Array.isArray(st.nguQuy) ? st.nguQuy : [];
      var alreadyOwned = curSlots.some(function (e) { return e && e.id === def.id; });
      if (!alreadyOwned && curSlots.length >= 5) {
        logs.push("[Giam Giữ] Đã đầy 5 ô Ngự Quỷ, không thể chứa thêm Lệ Quỷ mới!");
        return { encounter: next, stateDelta: delta, logs: logs, outcome: "slots_full", shouldClearChunk: false };
      }
      var containGt = num(cost.ghostTaintOnContain, 12);
      delta.ghostTaintDelta += containGt;
      if (!alreadyOwned) {
        var initRev = (def.containmentReq && Number.isFinite(Number(def.containmentReq.initialRevival)))
          ? Math.max(0, Math.min(100, Math.round(Number(def.containmentReq.initialRevival))))
          : 0;
        delta.containNguQuyEntry = { id: def.id, revival: initRev };
      }
      if (next.knownStep < def.clueSteps.length) {
        next.knownStep = def.clueSteps.length;
        delta.knownRuleStep = { id: def.id, step: next.knownStep };
      }
      next.finished = true;
      outcome = "contained";
      next.outcome = outcome;
      shouldClearChunk = true;
      logs.push("★ [Giam Giữ Thành Công] Đã thu dung «" + def.name + "» vào Ngự Quỷ (+" + containGt + " Quỷ Hóa)!");
    }

    // Chuyển lượt nếu trận chưa kết thúc
    if (!next.finished) {
      next.lastAction = action;
      next.turn += 1;
      if (action !== "guardWait") {
        next.guardReady = false;
        if (next.ruleType === "knock_three") {
          next.knockActive = (next.turn % 2 === 1);
        } else if (next.ruleType === "shadow_no_repeat") {
          next.darkPhaseActive = (next.turn % 2 === 0);
        }
      }
    }

    return {
      encounter: next,
      stateDelta: delta,
      logs: logs,
      outcome: outcome,
      shouldClearChunk: shouldClearChunk
    };
  }

  return {
    createLinhDiEncounter: createLinhDiEncounter,
    stepLinhDiAction: stepLinhDiAction,
    findAvailableSealItem: findAvailableSealItem
  };
});
