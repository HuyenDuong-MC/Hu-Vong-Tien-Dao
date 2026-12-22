/*
 * js/tribulation.js — Tâm Ma Độ Kiếp Khi Đột Phá Đại Cảnh (Tầng 4 → 9) (v2.4.0)
 * Kiến trúc Data-Driven + Overlay Độc Lập (z-index: 68)
 * - Kích hoạt 3 lượt Trấn Áp Tâm Ma khi vượt sang Đại Cảnh từ Tầng 4 trở lên
 * - Đạt 100% sớm hoặc hết lượt 3 ≥ 60%: vượt kiếp thành công (+3 Điểm TT thưởng) & đột phá chuẩn (không bị RNG xịt oan)
 * - Thất bại: mất 20% Tu Vi yêu cầu & trọng thương 28% HP (chỉ tử vong nếu HP về 0)
 * - Trạng thái lưu gọn trong gameState.activeTribulation (an toàn F5 & save cũ)
 */
(function (global) {
  "use strict";

  const TRIBULATION_CONFIG = Object.freeze({
    minTargetFloor: 4,
    maxTurns: 3,
    passGoal: 100,
    survivePassThreshold: 60,
    bonusAttrPoints: 3,
    failXpLossRatio: 0.2,
    failHpLossPct: 0.28,
    helperItems: [
      "vp-tinh-tam-huong",
      "thanh-tam-dan",
      "vp-thanh-tam-phu",
      "vp-ho-mach-linh-dan",
      "ho-than-dan",
      "vp-cuu-menh-huyet-ngoc",
      "vp-thien-tang-huyen-tinh",
      "vp-thanh-minh-dan-lo"
    ],
    prompts: [
      "Tâm Ma hóa thành hình bóng cố nhân, thì thầm phủ nhận toàn bộ đạo lộ của ngươi.",
      "Huyết khí nghịch lưu, ảo ảnh Hư Võng kéo thần thức rơi vào vực sâu vô tận.",
      "Thiên uy và chấp niệm va chạm dữ dội trong thức hải — chỉ còn một hơi thở quyết định sinh tử đạo cơ!"
    ]
  });

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clampNum(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function getItemNameById(id) {
    if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
      const found = ITEM_DATA.smAndItems.find((x) => x.id === id);
      if (found) return found.name.replace(/^(VP|SM):\s*/i, "");
    }
    return id;
  }

  function findHelperItemInInventory(state) {
    const inv = Array.isArray(state?.inventory) ? state.inventory : [];
    for (const id of TRIBULATION_CONFIG.helperItems) {
      if (inv.includes(id)) return id;
    }
    return null;
  }

  function computeBaseStability(state) {
    const san = Number(state.sanity || 0);
    const canCot = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", state) : Number(state.attrs?.canCot || 10);
    const taint = Number(state.ghostTaint || 0) + Number(state.mutTaint || 0);
    const raw = 42 + Math.round((san - 50) * 0.22) + Math.round(canCot * 0.08) - Math.round(taint * 0.14);
    return clampNum(raw, 22, 62);
  }

  function ensureOverlayDom() {
    if (typeof document === "undefined" || !document.body) return null;
    let el = document.getElementById("hv-tribulation-overlay");
    if (!el) {
      el = document.createElement("section");
      el.id = "hv-tribulation-overlay";
      el.className = "hv-trib-overlay";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.hidden = true;
      el.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-trib-act]");
        if (!btn || btn.disabled) return;
        TRIBULATION_SYSTEM.choose(btn.dataset.tribAct, gameState, typeof addLog === "function" ? addLog : null);
        if (typeof render === "function") render();
      });
      document.body.appendChild(el);
    }
    return el;
  }

  const TRIBULATION_SYSTEM = {
    config: TRIBULATION_CONFIG,

    shouldTrigger(state, curRealm, nextRealm) {
      if (!state || !curRealm || !nextRealm) return false;
      const curFloor = Number(curRealm.floor || 1);
      const nextFloor = Number(nextRealm.floor || 1);
      return nextFloor > curFloor && nextFloor >= TRIBULATION_CONFIG.minTargetFloor;
    },

    start(state, curRealm, nextRealm, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const initStab = computeBaseStability(state);
      state.activeTribulation = {
        fromName: curRealm.name || `Tầng ${curRealm.floor}`,
        toName: nextRealm.name || `Tầng ${nextRealm.floor}`,
        targetFloor: Number(nextRealm.floor || 4),
        xpReq: Math.max(1, Number(curRealm.xpReq || 100)),
        turn: 1,
        maxTurns: TRIBULATION_CONFIG.maxTurns,
        stability: initStab,
        logs: [`Tâm Ma trỗi dậy khi phá quan tiến vào ${nextRealm.name} (Tầng ${nextRealm.floor}) — Đạo Tâm khởi đầu ${initStab}%.`]
      };
      log(`[Tâm Ma Độ Kiếp] Phá quan lên Tầng ${nextRealm.floor}: bước vào 3 lượt Trấn Áp Tâm Ma!`);
      if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("tribulation");
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    choose(actionId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const tb = state?.activeTribulation;
      if (!tb || state.isDead) return false;

      const maxHp = Math.max(1, Number(state.maxHp || 100));
      const canCot = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", state) : Number(state.attrs?.canCot || 10);
      const san = Number(state.sanity || 0);
      const taint = Number(state.ghostTaint || 0) + Number(state.mutTaint || 0);
      let line = "";

      if (actionId === "guard") {
        const gain = clampNum(Math.round(22 + san * 0.1 + canCot * 0.05 - taint * 0.04), 16, 36);
        state.sanity = Math.max(0, san - 6);
        tb.stability = clampNum(tb.stability + gain, 0, 100);
        line = `Lượt ${tb.turn}: Thủ Tâm Định Thần (-6 Minh Tâm) → Trấn Áp +${gain}% (đạt ${tb.stability}%).`;
      } else if (actionId === "item") {
        const helperId = findHelperItemInInventory(state);
        if (!helperId) return false;
        const idx = state.inventory.indexOf(helperId);
        if (idx >= 0) state.inventory.splice(idx, 1);
        const heal = Math.round(maxHp * 0.15);
        state.hp = Math.min(maxHp, Number(state.hp || 0) + heal);
        state.ghostTaint = Math.max(0, Number(state.ghostTaint || 0) - 10);
        state.mutTaint = Math.max(0, Number(state.mutTaint || 0) - 10);
        tb.stability = clampNum(tb.stability + 42, 0, 100);
        line = `Lượt ${tb.turn}: Dùng [${getItemNameById(helperId)}] (+${heal} HP, -10 Ô Nhiễm) → Trấn Áp +42% (đạt ${tb.stability}%).`;
      } else if (actionId === "force") {
        const chance = clampNum(0.76 - taint * 0.0028 + canCot * 0.001, 0.35, 0.86);
        if (Math.random() < chance) {
          const gain = Math.round(46 + Math.random() * 12);
          tb.stability = clampNum(tb.stability + gain, 0, 100);
          line = `Lượt ${tb.turn}: Cưỡng Ép Xung Quan thành công! Trấn Áp +${gain}% (đạt ${tb.stability}%).`;
        } else {
          const mindTribReduce =
            typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function"
              ? Math.min(0.6, Number(MIND_METHODS_SYSTEM.getActiveBonuses(state).stats.tribulationReducePct || 0) / 100)
              : 0;
          const dmg = Math.max(6, Math.round(maxHp * 0.14 * (1 - mindTribReduce)));
          state.hp = Math.max(1, Number(state.hp || 1) - dmg);
          state.ghostTaint = Math.min(100, Number(state.ghostTaint || 0) + 8);
          state.mutTaint = Math.min(100, Number(state.mutTaint || 0) + 6);
          tb.stability = clampNum(tb.stability + 15, 0, 100);
          line = `Lượt ${tb.turn}: Cưỡng ép bị Tâm Ma phản phệ (-${dmg} HP, +8 Quỷ, +6 Dị), Trấn Áp chỉ +15% (${tb.stability}%).`;
        }
      } else {
        return false;
      }

      tb.logs = [line, ...(tb.logs || [])].slice(0, 5);
      log(`[Tâm Ma Độ Kiếp] ${line}`);

      const passedEarly = tb.stability >= TRIBULATION_CONFIG.passGoal;
      const finishedTurns = tb.turn >= tb.maxTurns;

      if (passedEarly || (finishedTurns && tb.stability >= TRIBULATION_CONFIG.survivePassThreshold)) {
        state.activeTribulation = null;
        state.freeAttrPoints = Number(state.freeAttrPoints || 0) + TRIBULATION_CONFIG.bonusAttrPoints;
        log(`[Tâm Ma Độ Kiếp] VƯỢT KIẾP THÀNH CÔNG (${tb.stability}%)! Thưởng +${TRIBULATION_CONFIG.bonusAttrPoints} Điểm Thuộc Tính, tiến hành phá quan lên Tầng ${tb.targetFloor}!`);
        if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("victory");
        if (typeof performBreakthrough === "function") {
          performBreakthrough(true);
        }
        return true;
      }

      if (finishedTurns) {
        const xpLoss = Math.max(1, Math.round(Number(tb.xpReq || 100) * TRIBULATION_CONFIG.failXpLossRatio));
        const hpDmg = Math.max(12, Math.round(maxHp * TRIBULATION_CONFIG.failHpLossPct));
        state.activeTribulation = null;
        state.xp = Math.max(0, Number(state.xp || 0) - xpLoss);
        state.hp = Math.max(0, Number(state.hp || 0) - hpDmg);
        state.ghostTaint = Math.min(100, Number(state.ghostTaint || 0) + 10);
        state.mutTaint = Math.min(100, Number(state.mutTaint || 0) + 8);
        log(`[Tâm Ma Độ Kiếp] Độ kiếp thất bại (${tb.stability}% < ${TRIBULATION_CONFIG.survivePassThreshold}%): trọng thương -${hpDmg} HP, tiêu tán ${xpLoss} Tu Vi (20%), +10 Quỷ Hóa, +8 Dị Hóa.`);
        if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("hurt");
        if (state.hp <= 0 && typeof killPlayer === "function") {
          killPlayer("Tâm Ma phản phệ đến cạn sinh cơ khi độ kiếp đại cảnh");
        } else if (typeof syncTaintThresholds === "function") {
          syncTaintThresholds();
        }
        if (typeof saveGameState === "function") saveGameState(state);
        return true;
      }

      tb.turn += 1;
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    render(state) {
      const overlay = ensureOverlayDom();
      if (!overlay) return;
      const tb = state?.activeTribulation;
      if (!tb || !state.started || state.isDead) {
        overlay.hidden = true;
        return;
      }

      const helperId = findHelperItemInInventory(state);
      const promptText = TRIBULATION_CONFIG.prompts[Math.min(TRIBULATION_CONFIG.prompts.length - 1, Math.max(0, tb.turn - 1))];
      const taintTotal = Number(state.ghostTaint || 0) + Number(state.mutTaint || 0);
      const canCot = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", state) : Number(state.attrs?.canCot || 10);
      const forcePct = Math.round(clampNum(0.76 - taintTotal * 0.0028 + canCot * 0.001, 0.35, 0.86) * 100);

      overlay.hidden = false;
      overlay.innerHTML = `
        <div class="hv-trib-card">
          <div class="hv-trib-head">
            <span class="hv-trib-kicker">⚡ TÂM MA ĐỘ KIẾP • LƯỢT ${tb.turn}/${tb.maxTurns}</span>
            <h2 class="hv-trib-title">${escHtml(tb.fromName)} ➔ ${escHtml(tb.toName)}</h2>
            <p class="hv-trib-prompt">${escHtml(promptText)}</p>
          </div>

          <div class="hv-trib-meter-wrap">
            <div class="stat-row">
              <span>Trấn Áp Tâm Ma (Đạt 100% hoặc hết lượt 3 ≥ ${TRIBULATION_CONFIG.survivePassThreshold}%)</span>
              <strong>${tb.stability}%</strong>
            </div>
            <div class="cs-hp-bar">
              <div class="cs-hp-fill" style="width:${tb.stability}%;background:linear-gradient(90deg,#a16207,#eab308,#fef08a)"></div>
              <span class="cs-hp-overlay">${tb.stability}% / 100%</span>
            </div>
            <div class="hv-trib-stats">
              <span>Khí Huyết: <b>${Math.round(state.hp || 0)}/${Math.round(state.maxHp || 100)}</b></span>
              <span>Minh Tâm: <b>${Math.round(state.sanity || 0)}</b></span>
              <span>Tổng Ô Nhiễm: <b>${taintTotal}</b></span>
            </div>
          </div>

          <div class="option-list">
            <button type="button" class="option-btn" data-trib-act="guard">
              <strong>🛡 Thủ Tâm Định Thần (An Toàn)</strong>
              <br><small>Tốn 6 Minh Tâm • Tăng chắc +16~36% Trấn Áp dựa theo Minh Tâm &amp; Căn Cốt.</small>
            </button>
            <button type="button" class="option-btn ${helperId ? "" : "is-locked"}" data-trib-act="item" ${helperId ? "" : "disabled"}>
              <strong>✨ Dùng Đan / Phù Trợ Kiếp ${helperId ? `(${escHtml(getItemNameById(helperId))})` : "(Không có trong kho)"}</strong>
              <br><small>${helperId ? "Tiêu 1 món • +42% Trấn Áp chắc chắn, hồi 15% HP & giảm -10 Ô Nhiễm." : "Cần Thanh Tâm Đan / Tịnh Tâm Hương / Hộ Thân Đan / Hộ Mạch Linh Đan."}</small>
            </button>
            <button type="button" class="option-btn" data-trib-act="force">
              <strong>🔥 Cưỡng Ép Xung Quan (Tỷ lệ ${forcePct}%)</strong>
              <br><small>Thành công +46~58% Trấn Áp • Thất bại phản phệ -14% HP, +8 Quỷ Hóa, +6 Dị Hóa.</small>
            </button>
          </div>

          <div class="hv-trib-logs">
            ${(tb.logs || []).map((l) => `<div>• ${escHtml(l)}</div>`).join("")}
          </div>
        </div>
      `;
    }
  };

  global.TRIBULATION_SYSTEM = TRIBULATION_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
