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
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const _tbF=(v,d)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
  function clampNum(v,lo,hi){const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):lo;}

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
    const san=_tbF(state.sanity,0);
    const canCot=_tbF(typeof getEffectiveAttr==="function"?getEffectiveAttr("canCot",state):state.attrs?.canCot,10);
    const taint=_tbF(state.ghostTaint,0)+_tbF(state.mutTaint,0);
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
        if (!btn || btn.disabled || typeof gameState === "undefined") return;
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
      if(!state||state.isDead||Number(state.hp)<=0||!curRealm||!nextRealm||state.activeTribulation)return false;
      const initStab=computeBaseStability(state);
      const targetFloor=Math.max(1,Math.floor(_tbF(nextRealm.floor,4)));
      const maxWaves = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getTribulationWaveCount === "function")
        ? DIFFICULTY_SYSTEM.getTribulationWaveCount(targetFloor)
        : TRIBULATION_CONFIG.maxTurns;
      if(typeof DIFFICULTY_SYSTEM!=="undefined"&&typeof DIFFICULTY_SYSTEM.cancelTribulationWaveTimer==="function")DIFFICULTY_SYSTEM.cancelTribulationWaveTimer();
      state.activeTribulation = {
        fromName: curRealm.name || `Tầng ${curRealm.floor}`,
        toName: nextRealm.name || `Tầng ${targetFloor}`,
        targetFloor,
        xpReq: Math.max(1, Number(curRealm.xpReq || 100)),
        turn: 1,
        maxTurns: Math.max(1, Math.floor(_tbF(maxWaves, TRIBULATION_CONFIG.maxTurns))),
        stability: initStab,
        logs: [`Đa Trọng Lôi Kiếp (${maxWaves} đạo lôi) trỗi dậy khi phá quan tiến vào ${nextRealm.name} (Tầng ${targetFloor}) — Đạo Tâm khởi đầu ${initStab}%.`]
      };
      if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.startTribulationWaveTimer === "function") {
        DIFFICULTY_SYSTEM.startTribulationWaveTimer({
          onUpdate: (wt) => {
            const bar = document.querySelector("#hv-tribulation-overlay .hv-trib-wave-timer");
            if (bar && wt) bar.textContent = `[${_tbF(wt.remaining,0).toFixed(1)}s]`;
          },
          onTimeout: () => {
            if (state.activeTribulation && !state.isDead && !(Number(state.hp) <= 0)) {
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
      if(!tb||state.isDead||Number(state.hp)<=0)return false;
      if(actionId==="item"&&(!Array.isArray(state.inventory)||!findHelperItemInInventory(state)))return false;
      if(!["nganh-khang","hoa-khi","nghich-kiep","guard","item","force"].includes(actionId))return false;
      tb.turn=Math.max(1,Math.floor(_tbF(tb.turn,1)));tb.maxTurns=Math.max(1,Math.floor(_tbF(tb.maxTurns,TRIBULATION_CONFIG.maxTurns)));tb.stability=clampNum(_tbF(tb.stability,0),0,100);
      if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.cancelTribulationWaveTimer === "function") {
        DIFFICULTY_SYSTEM.cancelTribulationWaveTimer();
      }

      const maxHp=Math.max(1,_tbF(state.maxHp,100));
      const canCot=_tbF(typeof getEffectiveAttr==="function"?getEffectiveAttr("canCot",state):state.attrs?.canCot,10);
      const san=_tbF(state.sanity,0);
      const taint=_tbF(state.ghostTaint,0)+_tbF(state.mutTaint,0);
      let line = "";

      if (actionId === "nganh-khang" || actionId === "hoa-khi" || actionId === "nghich-kiep") {
        if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.resolveTribulationStance === "function") {
          const res = DIFFICULTY_SYSTEM.resolveTribulationStance(actionId, state, null);
          if (!res) return false;
          tb.stability = clampNum(tb.stability + _tbF(res.stabilityGain, 0), 0, 100);
          line = `Đạo lôi ${tb.turn}/${tb.maxTurns}: ${res.summary} → Trấn Áp +${res.stabilityGain}% (${tb.stability}%).`;
          if (state.isDead || !Number.isFinite(Number(state.hp)) || Number(state.hp) <= 0) {
            state.hp = 0;
            state.activeTribulation = null;
            if(!state.isDead){if(typeof killPlayer==="function")killPlayer("Lôi kiếp oanh kích — thân thể tan vỡ giữa Đa Trọng Lôi Kiếp.");else state.isDead=true;}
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
        if (idx < 0) return false;
        state.inventory.splice(idx, 1);
        const heal = Math.round(maxHp * 0.15);
        state.hp = Math.min(maxHp, _tbF(state.hp, 0) + heal);
        state.ghostTaint = clampNum(_tbF(state.ghostTaint, 0) - 10, 0, 100);
        state.mutTaint = clampNum(_tbF(state.mutTaint, 0) - 10, 0, 100);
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
              ? clampNum(_tbF(MIND_METHODS_SYSTEM.getActiveBonuses(state)?.stats?.tribulationReducePct,0)/100,0,0.6)
              : 0;
          const dmg = Math.max(6, Math.round(maxHp * 0.14 * (1 - mindTribReduce)));
          const curHp = Number.isFinite(Number(state.hp)) ? Number(state.hp) : 0;
          state.hp = Math.max(0, curHp - dmg);
          state.ghostTaint = clampNum(_tbF(state.ghostTaint, 0) + 8, 0, 100);
          state.mutTaint = clampNum(_tbF(state.mutTaint, 0) + 6, 0, 100);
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
        state.freeAttrPoints = Math.max(0, Math.floor(_tbF(state.freeAttrPoints, 0))) + TRIBULATION_CONFIG.bonusAttrPoints;
        log(`[Đa Trọng Lôi Kiếp] VƯỢT KIẾP THÀNH CÔNG (${tb.stability}%)! Thưởng +${TRIBULATION_CONFIG.bonusAttrPoints} Điểm Thuộc Tính, tiến hành phá quan lên Tầng ${tb.targetFloor}!`);
        if (typeof COMBAT_SFX !== "undefined") COMBAT_SFX.play("victory");
        if(typeof performBreakthrough==="function")performBreakthrough(true);else if(typeof saveGameState==="function")saveGameState(state);
        return true;
      }

      if (finishedTurns) {
        const xpLoss = Math.max(1, Math.round(Number(tb.xpReq || 100) * TRIBULATION_CONFIG.failXpLossRatio));
        const hpDmg = Math.max(12, Math.round(maxHp * TRIBULATION_CONFIG.failHpLossPct));
        state.activeTribulation = null;
        state.xp = Math.max(0, _tbF(state.xp, 0) - xpLoss);
        const curHp = Number.isFinite(Number(state.hp)) ? Number(state.hp) : 0;
        state.hp = Math.max(0, curHp - hpDmg);
        if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.applyTribulationFailurePenalty === "function") {
          DIFFICULTY_SYSTEM.applyTribulationFailurePenalty(state, log);
        } else {
          state.ghostTaint = clampNum(_tbF(state.ghostTaint, 0) + 10, 0, 100);
          state.mutTaint = clampNum(_tbF(state.mutTaint, 0) + 8, 0, 100);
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
            if (bar && wt) bar.textContent = `[${_tbF(wt.remaining,0).toFixed(1)}s]`;
          },
          onTimeout: () => {
            if (state.activeTribulation && !state.isDead && !(Number(state.hp) <= 0)) {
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
      const taintTotal = Math.round(_tbF(state.ghostTaint, 0) + _tbF(state.mutTaint, 0));
      const wt = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getTribulationWaveState === "function")
        ? DIFFICULTY_SYSTEM.getTribulationWaveState()
        : { remaining: 6.0 };
      const bId = state.branchId || "luyen-khi";

      overlay.hidden = false;
      overlay.innerHTML = `
        <div class="hv-trib-card">
          <div class="hv-trib-head">
            <span class="hv-trib-kicker">◈ ĐA TRỌNG LÔI KIẾP • ĐẠO LÔI ${tb.turn}/${tb.maxTurns} <strong class="hv-trib-wave-timer">[${_tbF(wt?.remaining,0).toFixed(1)}s]</strong></span>
            <h2 class="hv-trib-title">${escHtml(tb.fromName)} → ${escHtml(tb.toName)}</h2>
            <p class="hv-trib-prompt">${escHtml(promptText)}</p>
          </div>

          <div class="hv-trib-meter-wrap">
            <div class="stat-row">
              <span>Trấn Áp Thiên Lôi (Đạt 100% hoặc hết ${tb.maxTurns} đạo ≥ ${TRIBULATION_CONFIG.survivePassThreshold}%)</span>
              <strong>${tb.stability}%</strong>
            </div>
            <div class="cs-hp-bar">
              <div class="cs-hp-fill" style="width:${tb.stability}%;background:linear-gradient(90deg,#3d6f69,#5b9e96)"></div>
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
              <strong>◈ Ngạnh Kháng ${bId === "luyen-the" ? "(Lợi Thể Tu ★)" : ""}</strong>
              <br><small><span class="hv-trib-desc-full">Lấy HP/Thủ đỡ thẳng đạo lôi — Thể Tu giảm 40% lôi thương &amp; +18% tỉ lệ qua.</span><span class="hv-trib-desc-short">Đỡ thẳng • -40% Thể Tu, +18% qua</span></small>
            </button>
            <button type="button" class="option-btn ${(bId === "luyen-khi" || bId === "kiem-tu") ? "is-favored" : ""}" data-trib-act="hoa-khi">
              <strong>❖ Hóa Khí ${(bId === "luyen-khi" || bId === "kiem-tu") ? "(Lợi Luyện Khí / Kiếm Tu ★)" : ""}</strong>
              <br><small><span class="hv-trib-desc-full">Tiêu Linh Khí / 2 điểm Thông Thạo triệt tiêu lôi lực — giảm mạnh sát thương HP.</span><span class="hv-trib-desc-short">Triệt lôi • -2 Thông Thạo, giảm HP</span></small>
            </button>
            <button type="button" class="option-btn ${bId === "quy-tu" ? "is-favored" : ""}" data-trib-act="nghich-kiep">
              <strong>✧ Nghịch Kiếp ${bId === "quy-tu" ? "(Lợi Quỷ Tu ★)" : ""}</strong>
              <br><small><span class="hv-trib-desc-full">Chủ động nhận +8 Quỷ / +6 Dị Hóa để tăng mạnh tỉ lệ vượt đạo lôi (+35% ổn định).</span><span class="hv-trib-desc-short">+8 Quỷ / +6 Dị • +35% ổn định</span></small>
            </button>
            <button type="button" class="option-btn ${helperId ? "" : "is-locked"}" data-trib-act="item" ${helperId ? "" : "disabled"}>
              <strong>✦ Dùng Đan / Phù Trợ Kiếp ${helperId ? `(${escHtml(getItemNameById(helperId))})` : "(Không có)"}</strong>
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
