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
      const targetFloor = Number(nextRealm.floor || 4);
      const maxWaves = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getTribulationWaveCount === "function")
        ? DIFFICULTY_SYSTEM.getTribulationWaveCount(targetFloor)
        : TRIBULATION_CONFIG.maxTurns;
      state.activeTribulation = {
        fromName: curRealm.name || `Tầng ${curRealm.floor}`,
        toName: nextRealm.name || `Tầng ${targetFloor}`,
        targetFloor,
        xpReq: Math.max(1, Number(curRealm.xpReq || 100)),
        turn: 1,
        maxTurns: maxWaves,
        stability: initStab,
        logs: [`Đa Trọng Lôi Kiếp (${maxWaves} đạo lôi) trỗi dậy khi phá quan tiến vào ${nextRealm.name} (Tầng ${targetFloor}) — Đạo Tâm khởi đầu ${initStab}%.`]
      };
      if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.startTribulationWaveTimer === "function") {
        DIFFICULTY_SYSTEM.startTribulationWaveTimer({
          onUpdate: (wt) => {
            const bar = document.querySelector("#hv-tribulation-overlay .hv-trib-wave-timer");
            if (bar && wt) bar.textContent = `⏱ ${wt.remaining.toFixed(1)}s`;
          },
          onTimeout: () => {
            if (state.activeTribulation && !state.isDead) {
              TRIBULATION_SYSTEM.choose("nganh-khang", state, log);
              if (typeof render === "function") render();
            }
          }
        });
      }
      log(`[Đa Trọng Lôi Kiếp] Phá quan lên Tầng ${targetFloor}: bước vào ${maxWaves} đạo lôi kiếp!`);
      if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("tribulation");
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    choose(actionId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const tb = state?.activeTribulation;
      if (!tb || state.isDead) return false;
      if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.cancelTribulationWaveTimer === "function") {
        DIFFICULTY_SYSTEM.cancelTribulationWaveTimer();
      }

      const maxHp = Math.max(1, Number(state.maxHp || 100));
      const canCot = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", state) : Number(state.attrs?.canCot || 10);
      const san = Number(state.sanity || 0);
      const taint = Number(state.ghostTaint || 0) + Number(state.mutTaint || 0);
      let line = "";

      if (actionId === "nganh-khang" || actionId === "hoa-khi" || actionId === "nghich-kiep") {
        if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.resolveTribulationStance === "function") {
          const res = DIFFICULTY_SYSTEM.resolveTribulationStance(actionId, state, null);
          if (!res) return false;
          tb.stability = clampNum(tb.stability + res.stabilityGain, 0, 100);
          line = `Đạo lôi ${tb.turn}/${tb.maxTurns}: ${res.summary} → Trấn Áp +${res.stabilityGain}% (${tb.stability}%).`;
          if (state.isDead || !Number.isFinite(Number(state.hp)) || Number(state.hp) <= 0) {
            state.hp = 0;
            state.activeTribulation = null;
            if (!state.isDead && typeof killPlayer === "function") {
              killPlayer("Lôi kiếp oanh kích — thân thể tan vỡ giữa Đa Trọng Lôi Kiếp.");
            }
            return true;
          }
        } else {
          return false;
        }
      } else if (actionId === "guard") {
        const gain = clampNum(Math.round(22 + san * 0.1 + canCot * 0.05 - taint * 0.04), 16, 36);
        state.sanity = Math.max(0, san - 6);
        tb.stability = clampNum(tb.stability + gain, 0, 100);
        line = `Đạo lôi ${tb.turn}: Thủ Tâm Định Thần (-6 Minh Tâm) → Trấn Áp +${gain}% (đạt ${tb.stability}%).`;
      } else if (actionId === "item") {
        if (state.isDead || Number(state.hp) <= 0) return false;
        const helperId = findHelperItemInInventory(state);
        if (!helperId) return false;
        const idx = state.inventory.indexOf(helperId);
        if (idx >= 0) state.inventory.splice(idx, 1);
        const heal = Math.round(maxHp * 0.15);
        state.hp = Math.min(maxHp, Number(state.hp || 0) + heal);
        state.ghostTaint = Math.max(0, Number(state.ghostTaint || 0) - 10);
        state.mutTaint = Math.max(0, Number(state.mutTaint || 0) - 10);
        tb.stability = clampNum(tb.stability + 42, 0, 100);
        line = `Đạo lôi ${tb.turn}: Dùng [${getItemNameById(helperId)}] (+${heal} HP, -10 Ô Nhiễm) → Trấn Áp +42% (đạt ${tb.stability}%).`;
      } else if (actionId === "force") {
        const chance = clampNum(0.76 - taint * 0.0028 + canCot * 0.001, 0.35, 0.86);
        if (Math.random() < chance) {
          const gain = Math.round(46 + Math.random() * 12);
          tb.stability = clampNum(tb.stability + gain, 0, 100);
          line = `Đạo lôi ${tb.turn}: Cưỡng Ép Xung Quan thành công! Trấn Áp +${gain}% (đạt ${tb.stability}%).`;
        } else {
          const mindTribReduce =
            typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function"
              ? Math.min(0.6, Number(MIND_METHODS_SYSTEM.getActiveBonuses(state).stats.tribulationReducePct || 0) / 100)
              : 0;
          const dmg = Math.max(6, Math.round(maxHp * 0.14 * (1 - mindTribReduce)));
          const curHp = Number.isFinite(Number(state.hp)) ? Number(state.hp) : 0;
          state.hp = Math.max(0, curHp - dmg);
          state.ghostTaint = Math.min(100, Number(state.ghostTaint || 0) + 8);
          state.mutTaint = Math.min(100, Number(state.mutTaint || 0) + 6);
          tb.stability = clampNum(tb.stability + 15, 0, 100);
          line = `Đạo lôi ${tb.turn}: Cưỡng ép bị Tâm Ma phản phệ (-${dmg} HP, +8 Quỷ, +6 Dị), Trấn Áp chỉ +15% (${tb.stability}%).`;
          if (state.hp <= 0) {
            state.hp = 0;
            state.activeTribulation = null;
            log(`[Đa Trọng Lôi Kiếp] ${line}`);
            if (typeof killPlayer === "function") killPlayer("Cưỡng ép xung quan bị Tâm Ma phản phệ cạn kiệt khí huyết.");
            else state.isDead = true;
            return true;
          }
        }
      } else {
        return false;
      }

      tb.logs = [line, ...(tb.logs || [])].slice(0, 5);
      log(`[Đa Trọng Lôi Kiếp] ${line}`);

      const passedEarly = tb.stability >= TRIBULATION_CONFIG.passGoal;
      const finishedTurns = tb.turn >= tb.maxTurns;

      if (passedEarly || (finishedTurns && tb.stability >= TRIBULATION_CONFIG.survivePassThreshold)) {
        state.activeTribulation = null;
        state.freeAttrPoints = Number(state.freeAttrPoints || 0) + TRIBULATION_CONFIG.bonusAttrPoints;
        log(`[Đa Trọng Lôi Kiếp] VƯỢT KIẾP THÀNH CÔNG (${tb.stability}%)! Thưởng +${TRIBULATION_CONFIG.bonusAttrPoints} Điểm Thuộc Tính, tiến hành phá quan lên Tầng ${tb.targetFloor}!`);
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
        const curHp = Number.isFinite(Number(state.hp)) ? Number(state.hp) : 0;
        state.hp = Math.max(0, curHp - hpDmg);
        if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.applyTribulationFailurePenalty === "function") {
          DIFFICULTY_SYSTEM.applyTribulationFailurePenalty(state, log);
        } else {
          state.ghostTaint = Math.min(100, Number(state.ghostTaint || 0) + 10);
          state.mutTaint = Math.min(100, Number(state.mutTaint || 0) + 8);
        }
        log(`[Đa Trọng Lôi Kiếp] Độ kiếp thất bại (${tb.stability}% < ${TRIBULATION_CONFIG.survivePassThreshold}%): trọng thương -${hpDmg} HP, tiêu tán ${xpLoss} Tu Vi.`);
        if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("hurt");
        if (state.hp <= 0) {
          state.hp = 0;
          if (typeof killPlayer === "function") killPlayer("Độ kiếp thất bại — lôi kiếp đánh nát khí huyết.");
          else state.isDead = true;
          return true;
        }
        if (typeof syncTaintThresholds === "function") syncTaintThresholds();
        if (typeof saveGameState === "function") saveGameState(state);
        return true;
      }

      tb.turn += 1;
      if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.startTribulationWaveTimer === "function") {
        DIFFICULTY_SYSTEM.startTribulationWaveTimer({
          onUpdate: (wt) => {
            const bar = document.querySelector("#hv-tribulation-overlay .hv-trib-wave-timer");
            if (bar && wt) bar.textContent = `⏱ ${wt.remaining.toFixed(1)}s`;
          },
          onTimeout: () => {
            if (state.activeTribulation && !state.isDead) {
              TRIBULATION_SYSTEM.choose("nganh-khang", state, log);
              if (typeof render === "function") render();
            }
          }
        });
      }
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    render(state) {
      const overlay = ensureOverlayDom();
      if (!overlay) return;
      const tb = state?.activeTribulation;
      if (!tb || !state.started || state.isDead) {
        overlay.hidden = true;
        if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.cancelTribulationWaveTimer === "function") {
          DIFFICULTY_SYSTEM.cancelTribulationWaveTimer();
        }
        return;
      }

      const helperId = findHelperItemInInventory(state);
      const promptText = TRIBULATION_CONFIG.prompts[Math.min(TRIBULATION_CONFIG.prompts.length - 1, Math.max(0, (tb.turn - 1) % TRIBULATION_CONFIG.prompts.length))];
      const taintTotal = Number(state.ghostTaint || 0) + Number(state.mutTaint || 0);
      const wt = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getTribulationWaveState === "function")
        ? DIFFICULTY_SYSTEM.getTribulationWaveState()
        : { remaining: 6.0 };
      const bId = state.branchId || "luyen-khi";

      overlay.hidden = false;
      overlay.innerHTML = `
        <div class="hv-trib-card">
          <div class="hv-trib-head">
            <span class="hv-trib-kicker">⚡ ĐA TRỌNG LÔI KIẾP • ĐẠO LÔI ${tb.turn}/${tb.maxTurns} <strong class="hv-trib-wave-timer">⏱ ${Number(wt.remaining || 0).toFixed(1)}s</strong></span>
            <h2 class="hv-trib-title">${escHtml(tb.fromName)} ➔ ${escHtml(tb.toName)}</h2>
            <p class="hv-trib-prompt">${escHtml(promptText)}</p>
          </div>

          <div class="hv-trib-meter-wrap">
            <div class="stat-row">
              <span>Trấn Áp Thiên Lôi (Đạt 100% hoặc hết ${tb.maxTurns} đạo ≥ ${TRIBULATION_CONFIG.survivePassThreshold}%)</span>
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

          <div class="option-list hv-trib-stances">
            <button type="button" class="option-btn ${bId === "luyen-the" ? "is-favored" : ""}" data-trib-act="nganh-khang">
              <strong>🛡 Ngạnh Kháng ${bId === "luyen-the" ? "(Lợi Thể Tu ★)" : ""}</strong>
              <br><small>Lấy HP/Thủ đỡ thẳng đạo lôi — Thể Tu giảm 40% lôi thương &amp; +18% tỉ lệ qua.</small>
            </button>
            <button type="button" class="option-btn ${(bId === "luyen-khi" || bId === "kiem-tu") ? "is-favored" : ""}" data-trib-act="hoa-khi">
              <strong>🌀 Hóa Khí ${(bId === "luyen-khi" || bId === "kiem-tu") ? "(Lợi Luyện Khí / Kiếm Tu ★)" : ""}</strong>
              <br><small>Tiêu Linh Khí / 2 điểm Thông Thạo triệt tiêu lôi lực — giảm mạnh sát thương HP.</small>
            </button>
            <button type="button" class="option-btn ${bId === "quy-tu" ? "is-favored" : ""}" data-trib-act="nghich-kiep">
              <strong>🩸 Nghịch Kiếp ${bId === "quy-tu" ? "(Lợi Quỷ Tu ★)" : ""}</strong>
              <br><small>Chủ động nhận +8 Quỷ / +6 Dị Hóa để tăng mạnh tỉ lệ vượt đạo lôi (+35% ổn định).</small>
            </button>
            <button type="button" class="option-btn ${helperId ? "" : "is-locked"}" data-trib-act="item" ${helperId ? "" : "disabled"}>
              <strong>✨ Dùng Đan / Phù Trợ Kiếp ${helperId ? `(${escHtml(getItemNameById(helperId))})` : "(Không có)"}</strong>
              <br><small>${helperId ? "Tiêu 1 món • +42% Trấn Áp chắc chắn, hồi 15% HP & giảm -10 Ô Nhiễm." : "Cần Thanh Tâm Đan / Tịnh Tâm Hương / Hộ Thân Đan / Hộ Mạch Linh Đan."}</small>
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
