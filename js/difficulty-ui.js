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
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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

  function render(state) {
    const st = getStateSafe(state);
    const sys = getSys();
    const cfg = getCfg();
    if (!st || !sys || !cfg) return;

    const strip = ensureVitalStrip();
    if (!strip) return;

    const eff = sys.getEffectiveStats(st);
    const bm = sys.getBloodMoonStatus();
    const preset = sys.getPreset(st);
    const parry = sys.getBossParryState();

    // 1. Banner mảnh Huyết Nguyệt
    const bmHtml = bm.active
      ? `<div class="hv-blood-moon-banner is-active">🩸 <strong>HUYẾT NGUYỆT ĐANG LÊN</strong> (${fmtMinSec(bm.remainingMs)}) • Quái +50% Công, Ô Nhiễm tăng — Đổi lại <b>×2 Tàn Quyển &amp; Lõi Lò Hiếm</b>!</div>`
      : `<div class="hv-blood-moon-banner">🌙 Huyết Nguyệt kế tiếp sau ${fmtMinSec(bm.nextInMs)} (5p / 30p thực)</div>`;

    // 2. Khung đỏ Sát Chiêu Boss [PHÁ CHIÊU] hitbox lớn cho mobile
    let parryHtml = "";
    if (parry.active) {
      parryHtml = `
        <div class="hv-boss-parry-box">
          <div class="hv-boss-parry-head">
            <span>🚨 <strong>${esc(parry.foeName)}</strong> GỒNG SÁT CHIÊU!</span>
            <strong class="hv-boss-parry-timer">${parry.remaining.toFixed(1)}s</strong>
          </div>
          <div class="hv-boss-parry-track">
            <div class="hv-boss-parry-fill" style="width:${(parry.pct * 100).toFixed(1)}%"></div>
          </div>
          <button type="button" class="hv-boss-parry-btn" data-diff-act="boss-parry">
            ⚡ PHÁ CHIÊU NGAY (Chặn 80% • Phản 20% • Choáng 1 nhịp)
          </button>
        </div>
      `;
    }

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
          🩸 Trọng Thương (${fmtMinSec(eff.injuryRemainingMs)} · -30% chỉ số)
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
  }

  function updateParryDom(parryState) {
    const fill = document.querySelector("#hv-vital-status-bar .hv-boss-parry-fill");
    const timer = document.querySelector("#hv-vital-status-bar .hv-boss-parry-timer");
    if (fill && parryState) fill.style.width = `${(parryState.pct * 100).toFixed(1)}%`;
    if (timer && parryState) timer.textContent = `${parryState.remaining.toFixed(1)}s`;
  }

  function onTabChange(tabName) {
    const sys = getSys();
    if (!sys) return;
    if (tabName !== "stage") sys.cancelBossParry();
    if (tabName !== "dongphu" && tabName !== "inventory") sys.cancelAlchemyBeat();
    render();
  }

  global.DIFFICULTY_UI = {
    version: "3.1.3",
    render,
    updateParryDom,
    onTabChange
  };
})(typeof window !== "undefined" ? window : globalThis);
