/**
 * js/difficulty-ui.js — Lớp UI cho Độ Khó 5 Trụ Cột & 3 Cơ Chế Kỹ Năng (v3.1.3)
 * - Thanh Trạng Thái Sinh Tử gọn (Trọng Thương / Đan Độc / Bất Ổn / Chướng Khí / Buff Đan / Chế độ Độ Khó)
 * - Banner mảnh Huyết Nguyệt
 * - Badge Từ Tố + [Uy Áp] trên thanh máu quái
 * - Khung đỏ [PHÁ CHIÊU] hitbox lớn cho mobile
 * - Nhịp Điều Hỏa & Sửa Lò trong tab Luyện Đan
 * Tương thích màn ngang v3.0.0 & mobile dọc, không đè bottom nav 7 nút, 1 delegated listener & dọn sạch RAF khi đổi tab.
 */
(function (global) {
  "use strict";

  function getSys() {
    if (typeof DIFFICULTY_SYSTEM !== "undefined") return DIFFICULTY_SYSTEM;
    return global.DIFFICULTY_SYSTEM || null;
  }

  function getCfg() {
    if (typeof DIFFICULTY_CONFIG !== "undefined") return DIFFICULTY_CONFIG;
    return global.DIFFICULTY_CONFIG || null;
  }

  function getStateSafe(explicit) {
    if (explicit) return explicit;
    if (typeof gameState !== "undefined" && gameState) return gameState;
    return global.gameState || null;
  }

  function getLogFn() {
    if (typeof addLog === "function") return addLog;
    return typeof global.addLog === "function" ? global.addLog : null;
  }

  function triggerRender() {
    if (typeof render === "function") render();
    else if (typeof global.render === "function") global.render();
  }

  function esc(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtMinSec(ms) {
    const s = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}p${r < 10 ? "0" : ""}${r}s` : `${r}s`;
  }

  function ensureVitalStrip() {
    const scroll = document.querySelector(".hv-center-scroll");
    if (!scroll) return null;
    let strip = document.getElementById("hv-vital-status-bar");
    if (!strip) {
      strip = document.createElement("section");
      strip.id = "hv-vital-status-bar";
      strip.className = "hv-vital-bar";
      strip.setAttribute("aria-label", "Trạng Thái Sinh Tử & Huyết Nguyệt");
      scroll.insertBefore(strip, scroll.firstChild);
    }
    if (!strip.dataset.diffBound) {
      strip.dataset.diffBound = "1";
      strip.addEventListener("pointerdown", (ev) => {
        const btn = ev.target.closest('[data-diff-act="boss-parry"]');
        if (!btn) return;
        const sys = getSys();
        const st = getStateSafe();
        const logFn = getLogFn();
        if (!sys || !st) return;
        lastParryPtrMs = typeof performance !== "undefined" ? performance.now() : Date.now();
        ev.preventDefault();
        ev.stopPropagation();
        sys.attemptBossParry(st, logFn);
        triggerRender();
      });
      strip.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-diff-act]");
        if (!btn) return;
        const sys = getSys();
        const st = getStateSafe();
        const logFn = getLogFn();
        if (!sys || !st) return;
        const act = btn.dataset.diffAct;
        if (act === "set-mode") {
          sys.setDifficultyMode(btn.dataset.mode, st, logFn);
          triggerRender();
        } else if (act === "heal-injury") {
          sys.healInjuryWithLinhThach(st, logFn);
          triggerRender();
        } else if (act === "boss-parry") {
          const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
          if (nowTs - lastParryPtrMs < 400) return;
          sys.attemptBossParry(st, logFn);
          triggerRender();
        }
      });
    }
    return strip;
  }

  function renderFoeBadges(state, sys, cfg) {
    const foeHud = document.getElementById("foe-hud");
    if (!foeHud) return;
    let box = document.getElementById("hv-foe-diff-badges");
    if (!box) {
      box = document.createElement("div");
      box.id = "hv-foe-diff-badges";
      box.className = "hv-foe-diff-badges";
      foeHud.appendChild(box);
    }
    const foe = state?.currentFoe;
    if (!foe || Number(foe.hp || 0) <= 0) {
      box.innerHTML = "";
      box.hidden = true;
      return;
    }

    const chips = [];
    const sup = sys.getSuppressionStatus(state, foe);
    if (sup.active) {
      chips.push(`<span class="hv-foe-badge is-suppress" title="-35% ST gây ra, +45% ST nhận vào, -20% chính xác">⚠ Uy Áp (${esc(sup.reasons.join(" · "))})</span>`);
    }
    if (Number(foe.adaptiveBonusPct || 0) > 0) {
      chips.push(`<span class="hv-foe-badge is-adapt">📈 Thích Ứng +${foe.adaptiveBonusPct}%</span>`);
    }
    if (Array.isArray(foe.affixes) && foe.affixes.length) {
      foe.affixes.forEach((aid) => {
        const af = cfg.MONSTER_AFFIXES[aid];
        if (!af) return;
        const cls = foe.affixesDispelled ? "is-dispelled" : "is-affix";
        chips.push(`<span class="hv-foe-badge ${cls}" title="${esc(af.desc)}">${esc(af.badge)}${foe.affixesDispelled ? " (Tê liệt)" : ""}</span>`);
      });
    }
    box.hidden = chips.length === 0;
    box.innerHTML = chips.join("");
  }

  let inRender = false;
  let restoringStageTab = false;
  let lastParryPtrMs = 0;

  function buildBossParryHtml(parry) {
    return `
        <div class="hv-boss-parry-box">
          <div class="hv-boss-parry-head">
            <span>◈ <strong>${esc(parry.foeName)}</strong> GỒNG SÁT CHIÊU</span>
            <strong class="hv-boss-parry-timer">${parry.remaining.toFixed(1)}s</strong>
          </div>
          <div class="hv-boss-parry-track">
            <div class="hv-boss-parry-fill" style="width:${(parry.pct * 100).toFixed(1)}%"></div>
          </div>
          <button type="button" class="hv-boss-parry-btn" data-diff-act="boss-parry">
            [PHÁ CHIÊU] Chặn 80% · Phản 20% · Choáng 1 nhịp
          </button>
        </div>
      `;
  }

  function isCombatStageOpen() {
    return Boolean(
      typeof COMBAT_STAGE !== "undefined" &&
      typeof COMBAT_STAGE.isOpen === "function" &&
      COMBAT_STAGE.isOpen()
    );
  }

  function ensureStageParryOverlay() {
    if (typeof document === "undefined" || !document.body) return null;
    let overlay = document.getElementById("hv-stage-parry-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "hv-stage-parry-overlay";
      overlay.hidden = true;
      overlay.style.cssText = [
        "position:fixed",
        "top:max(12px, env(safe-area-inset-top))",
        "left:50%",
        "transform:translateX(-50%)",
        "width:min(94vw, 560px)",
        "z-index:72",
        "pointer-events:auto",
        "box-sizing:border-box",
        "display:none"
      ].join(";");
      document.body.appendChild(overlay);
    }
    if (!overlay.dataset.diffBound) {
      overlay.dataset.diffBound = "1";
      overlay.addEventListener("pointerdown", (ev) => {
        const btn = ev.target.closest('[data-diff-act="boss-parry"]');
        if (!btn) return;
        const sys = getSys();
        const st = getStateSafe();
        const logFn = getLogFn();
        if (!sys || !st) return;
        lastParryPtrMs = typeof performance !== "undefined" ? performance.now() : Date.now();
        ev.preventDefault();
        ev.stopPropagation();
        sys.attemptBossParry(st, logFn);
        triggerRender();
      });
      overlay.addEventListener("click", (ev) => {
        const btn = ev.target.closest('[data-diff-act="boss-parry"]');
        if (!btn) return;
        const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
        if (nowTs - lastParryPtrMs < 400) return;
        const sys = getSys();
        const st = getStateSafe();
        const logFn = getLogFn();
        if (!sys || !st) return;
        sys.attemptBossParry(st, logFn);
        triggerRender();
      });
    }
    return overlay;
  }

  function syncStageParryOverlay(state) {
    if (typeof document === "undefined") return;
    const st = getStateSafe(state);
    const sys = getSys();
    const parry = sys && typeof sys.getBossParryState === "function" ? sys.getBossParryState() : null;
    const parryValid = Boolean(parry?.active && st && st.currentFoe && !st.isDead && Number(st.hp) > 0);
    const stageOpen = isCombatStageOpen();
    const overlay = document.getElementById("hv-stage-parry-overlay") || (parryValid && stageOpen ? ensureStageParryOverlay() : null);

    if (overlay) {
      if (parryValid && stageOpen) {
        overlay.hidden = false;
        overlay.style.display = "block";
        const foeTag = String(parry.foeName || "");
        if (!overlay.querySelector(".hv-boss-parry-box") || overlay.dataset.parryFoe !== foeTag) {
          overlay.dataset.parryFoe = foeTag;
          overlay.innerHTML = buildBossParryHtml(parry);
        } else {
          const fill = overlay.querySelector(".hv-boss-parry-fill");
          const timer = overlay.querySelector(".hv-boss-parry-timer");
          if (fill) fill.style.width = `${(parry.pct * 100).toFixed(1)}%`;
          if (timer) timer.textContent = `${parry.remaining.toFixed(1)}s`;
        }
      } else {
        overlay.hidden = true;
        overlay.style.display = "none";
        overlay.dataset.parryFoe = "";
        if (overlay.innerHTML) overlay.innerHTML = "";
      }
    }

    if (!inRender && parryValid && !stageOpen) {
      const strip = document.getElementById("hv-vital-status-bar");
      if (strip && !strip.querySelector(".hv-boss-parry-box")) {
        render(st);
      }
    }
  }

  function render(state) {
    const st = getStateSafe(state);
    const sys = getSys();
    const cfg = getCfg();
    if (!st || !sys || !cfg) return;

    inRender = true;
    try {
      const strip = ensureVitalStrip();
      if (!strip) {
        syncStageParryOverlay(st);
        return;
      }

      const eff = sys.getEffectiveStats(st);
      const bm = sys.getBloodMoonStatus();
      const preset = sys.getPreset(st);
      const parry = sys.getBossParryState();
      const stageOpen = isCombatStageOpen();
      const parryValid = Boolean(parry?.active && st.currentFoe && !st.isDead && Number(st.hp) > 0);

      // 1. Banner mảnh Huyết Nguyệt
      const bmHtml = bm.active
        ? `<div class="hv-blood-moon-banner is-active">◆ <strong>HUYẾT NGUYỆT ĐANG LÊN</strong> (${fmtMinSec(bm.remainingMs)}) • Quái +50% Công, Ô Nhiễm tăng — Đổi lại <b>×2 Tàn Quyển &amp; Lõi Lò Hiếm</b>!</div>`
        : `<div class="hv-blood-moon-banner">🌙 Huyết Nguyệt kế tiếp sau ${fmtMinSec(bm.nextInMs)} (5p / 30p thực)</div>`;

      // 2. Khung đỏ Sát Chiêu Boss [PHÁ CHIÊU] hitbox lớn cho mobile (chỉ gắn trong strip khi Võ Đài không mở)
      const parryHtml = parryValid && !stageOpen ? buildBossParryHtml(parry) : "";

      // 3. Thanh Trạng Thái Sinh Tử gọn (1 hàng chip wrap đẹp cả ngang & mobile dọc)
      const chips = [];
      // Chế độ độ khó
      const modeBtns = Object.values(cfg.PRESETS).map((p) =>
        `<button type="button" class="hv-diff-mode-btn ${preset.id === p.id ? "is-active" : ""}" data-diff-act="set-mode" data-mode="${p.id}">${esc(p.shortName)}</button>`
      ).join("");

      // Trọng Thương Ngũ Tạng
      if (eff.injured) {
        const healCost = sys.getHealInjuryCost(st);
        chips.push(`
          <span class="hv-vital-chip is-danger">
            ◆ Trọng Thương (${fmtMinSec(eff.injuryRemainingMs)} · -30% chỉ số)
            <button type="button" class="hv-vital-mini-btn" data-diff-act="heal-injury">Chữa (${healCost} Hạ)</button>
          </span>
        `);
      }

      // Đan Độc
      const tox = Math.round(Number(st.pillToxicity || 0));
      if (tox > 0) {
        const toxCls = tox >= 100 ? "is-danger" : tox >= 70 ? "is-warn" : "is-info";
        const toxLabel = tox >= 100 ? "ĐỘC PHÁT!" : tox >= 70 ? "Nhờn Dược -60%" : "Đan Độc";
        chips.push(`<span class="hv-vital-chip ${toxCls}">☠ ${toxLabel}: ${tox}%</span>`);
      }

      // Bất Ổn Kinh Mạch
      const ins = Math.round(Number(st.meridianInstability || 0));
      if (ins > 0) {
        const insCls = ins >= 70 ? "is-danger" : ins >= 40 ? "is-warn" : "is-info";
        chips.push(`<span class="hv-vital-chip ${insCls}">⚡ Kinh Mạch: ${ins}%${ins >= 70 ? " (-35% Tu)" : ""}</span>`);
      }

      // Chướng Khí Tầng T3+
      if (eff.hazardStatus?.active && eff.hazardStatus.hazard) {
        const h = eff.hazardStatus.hazard;
        const hCls = eff.hazardStatus.resisted ? "is-good" : "is-warn";
        chips.push(`<span class="hv-vital-chip ${hCls}" title="${esc(h.desc)}">${h.icon} ${esc(h.name)}${eff.hazardStatus.resisted ? ` (Đã kháng · ${esc(eff.hazardStatus.resistSource)})` : ""}</span>`);
      }

      // Buff Đan đang hoạt động
      (st.activePillBuffs || []).forEach((b) => {
        const turnTxt = b.remainingTurns != null ? ` (${b.remainingTurns}L)` : "";
        chips.push(`<span class="hv-vital-chip is-good">✨ ${esc(b.name)}${turnTxt}</span>`);
      });

      strip.innerHTML = `
        <div class="hv-vital-top-row">
          <span class="hv-vital-title">⚔ Sinh Tử · ${esc(preset.name)}</span>
          <div class="hv-diff-mode-group">${modeBtns}</div>
        </div>
        ${bmHtml}
        ${parryHtml}
        <div class="hv-vital-chips">
          ${chips.length ? chips.join("") : `<span class="hv-vital-chip is-calm">🌿 Thân tâm ổn định (Đan Độc 0% · Kinh Mạch 0%)</span>`}
        </div>
      `;

      renderFoeBadges(st, sys, cfg);
      syncStageParryOverlay(st);
    } finally {
      inRender = false;
    }
  }

  function updateParryDom(parryState) {
    if (typeof document === "undefined") return;
    if (parryState?.active && isCombatStageOpen()) {
      syncStageParryOverlay(getStateSafe());
    }
    if (!parryState) return;
    const widthVal = `${(parryState.pct * 100).toFixed(1)}%`;
    const timeTxt = `${parryState.remaining.toFixed(1)}s`;
    document.querySelectorAll("#hv-vital-status-bar .hv-boss-parry-fill, #hv-stage-parry-overlay .hv-boss-parry-fill").forEach((fill) => {
      fill.style.width = widthVal;
    });
    document.querySelectorAll("#hv-vital-status-bar .hv-boss-parry-timer, #hv-stage-parry-overlay .hv-boss-parry-timer").forEach((timer) => {
      timer.textContent = timeTxt;
    });
  }

  function onTabChange(tabName) {
    if (tabName !== "stage" && typeof LOI_MINIGAME !== "undefined" && typeof LOI_MINIGAME.cancel === "function") {
      LOI_MINIGAME.cancel();
    }
    const sys = getSys();
    if (!sys) return;
    const st = getStateSafe();
    const parry = typeof sys.getBossParryState === "function" ? sys.getBossParryState() : null;
    if (tabName !== "stage") {
      if (parry?.active && st?.currentFoe && !st.isDead && Number(st.hp) > 0) {
        if (!restoringStageTab) {
          restoringStageTab = true;
          try {
            const setTabFn = typeof setActiveTab === "function" ? setActiveTab : global.setActiveTab;
            if (typeof setTabFn === "function") {
              setTabFn("stage");
            } else if (typeof document !== "undefined") {
              document.querySelectorAll(".tab-btn").forEach((btn) => {
                btn.classList.toggle("is-active", btn.dataset.tab === "stage");
              });
              document.querySelectorAll(".module-pane").forEach((pane) => {
                pane.classList.toggle("is-open", pane.id === "pane-stage");
              });
            }
            const feedbackFn = typeof triggerGameFeedback === "function" ? triggerGameFeedback : global.triggerGameFeedback;
            if (typeof feedbackFn === "function") {
              feedbackFn("boss", "⚡ Đang trong cửa sổ Phá Chiêu Boss — hãy bấm [PHÁ CHIÊU] trước!");
            }
          } finally {
            restoringStageTab = false;
          }
        }
        render(st);
        return;
      }
      if (parry?.active) {
        sys.cancelBossParry();
      }
    }
    if (tabName !== "dongphu" && tabName !== "inventory") sys.cancelAlchemyBeat();
    render(st);
  }

  global.DIFFICULTY_UI = {
    version: "3.1.7",
    render,
    updateParryDom,
    syncStageParryOverlay,
    onTabChange
  };
})(typeof window !== "undefined" ? window : globalThis);
