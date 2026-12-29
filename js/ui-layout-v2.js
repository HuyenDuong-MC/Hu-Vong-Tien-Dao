/*
 * js/ui-layout-v2.js — Bộ Điều Khiển Giao Diện Đợt 1 (v2.0.1)
 * - Chấm thông báo động trên 6 Tab (Đột phá / Điểm thuộc tính / Xung đột Cloud)
 * - Ngăn thu gọn khối phụ cột trái (Suy Tàn / Ngũ Tạng / Ngự Quỷ / Debuff) có tự báo động
 * - Phân cấp khung địch (#foe-hud: Thường / Boss / Vượt Cấp / Quỷ Dị)
 * - Dải 9 Ấn Chương Cảnh Giới trong Tab Hồ Sơ (cached signature chống re-render thừa)
 * - Nút Chế Độ Nhẹ Máy (Lite Mode) đồng bộ localStorage
 */
(function (global) {
  "use strict";

  const UI_V2_CONFIG = Object.freeze({
    liteStorageKey: "hvtd_ui_fx_lite_v1",
    leftDrawerKey: "hvtd_left_extra_collapsed_v1",
    kimDanShortNames: {
      "me-vong": "Mê Võng",
      "quy-di": "Quỷ Dị",
      "thien-dao": "Thiên Đạo",
      "dia-dao": "Địa Đạo",
      "nhan-dao": "Nhân Đạo",
      "default": "Chuẩn"
    }
  });

  const uiState = {
    initialized: false,
    liteMode: false,
    leftExtraCollapsed: null,
    lastRoadmapSig: ""
  };

  function readStorage(key) {
    try {
      return typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function escHtml(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // --- 1. Lite Mode ---
  function applyLiteMode(enabled, syncWeather) {
    uiState.liteMode = Boolean(enabled);
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("hv-lite-ui", uiState.liteMode);
    }
    const btn = typeof document !== "undefined" ? document.getElementById("btn-lite-mode") : null;
    if (btn) {
      btn.classList.toggle("is-active", uiState.liteMode);
      btn.setAttribute("aria-pressed", String(uiState.liteMode));
      btn.textContent = uiState.liteMode ? "🌿" : "✦";
      btn.title = uiState.liteMode
        ? "Chế độ nhẹ máy: ĐANG BẬT (chạm để bật lại hiệu ứng)"
        : "Chế độ nhẹ máy (tắt hiệu ứng động & hạt thời tiết)";
    }
    if (syncWeather && typeof WEATHER_SYSTEM !== "undefined" && typeof gameState !== "undefined") {
      if (uiState.liteMode && WEATHER_SYSTEM.isFxEnabled()) {
        WEATHER_SYSTEM.toggleFx(gameState);
      } else if (!uiState.liteMode && !WEATHER_SYSTEM.isFxEnabled()) {
        WEATHER_SYSTEM.toggleFx(gameState);
      }
    }
  }

  function initLiteMode() {
    const saved = readStorage(UI_V2_CONFIG.liteStorageKey);
    uiState.liteMode = saved === "1";
    applyLiteMode(uiState.liteMode, false);

    const btn = document.getElementById("btn-lite-mode");
    if (btn && !btn.dataset.v2Bound) {
      btn.dataset.v2Bound = "1";
      btn.addEventListener("click", () => {
        const next = !uiState.liteMode;
        writeStorage(UI_V2_CONFIG.liteStorageKey, next ? "1" : "0");
        applyLiteMode(next, true);
        if (typeof triggerGameFeedback === "function") {
          triggerGameFeedback("loot", next ? "Đã bật Chế độ nhẹ máy" : "Đã bật lại hiệu ứng giao diện");
        }
      });
    }
  }

  // --- 2. Ngăn Thu Gọn Khối Phụ Cột Trái ---
  function ensureLeftExtraDrawer() {
    if (typeof document === "undefined") return;
    if (document.getElementById("hv-left-extra-wrap")) return;

    const panel = document.querySelector(".hv-col-left .stats-panel");
    const ids = ["world-decay-block", "organ-damage-block", "ngu-quy-block", "corruption-debuff-panel"];
    const nodes = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!panel || nodes.length === 0) return;

    const saved = readStorage(UI_V2_CONFIG.leftDrawerKey);
    if (saved === "1" || saved === "0") {
      uiState.leftExtraCollapsed = saved === "1";
    } else {
      const compactViewport =
        (typeof window !== "undefined") && (window.innerHeight <= 540 || window.innerWidth <= 699);
      uiState.leftExtraCollapsed = compactViewport;
    }

    const wrap = document.createElement("div");
    wrap.id = "hv-left-extra-wrap";
    wrap.className = "hv-left-extra-wrap";

    const bar = document.createElement("button");
    bar.id = "hv-left-extra-bar";
    bar.type = "button";
    bar.className = "hv-left-extra-bar";
    bar.innerHTML = `<span id="hv-left-extra-summary" class="hv-left-extra-summary">Thế Giới • Ngũ Tạng • Debuff</span><span id="hv-left-extra-chevron" class="hv-left-extra-chevron"></span>`;

    const body = document.createElement("div");
    body.id = "hv-left-extra-body";
    body.className = "hv-left-extra-body";

    nodes[0].before(wrap);
    nodes.forEach((n) => body.appendChild(n));
    wrap.append(bar, body);

    bar.addEventListener("click", () => {
      uiState.leftExtraCollapsed = !uiState.leftExtraCollapsed;
      writeStorage(UI_V2_CONFIG.leftDrawerKey, uiState.leftExtraCollapsed ? "1" : "0");
      applyLeftDrawerVisibility();
    });

    applyLeftDrawerVisibility();
  }

  function applyLeftDrawerVisibility() {
    const body = document.getElementById("hv-left-extra-body");
    const bar = document.getElementById("hv-left-extra-bar");
    const chev = document.getElementById("hv-left-extra-chevron");
    const collapsed = Boolean(uiState.leftExtraCollapsed);
    if (body) body.classList.toggle("is-collapsed", collapsed);
    if (bar) bar.setAttribute("aria-expanded", String(!collapsed));
    if (chev) chev.textContent = collapsed ? "Mở ▾" : "Thu ▴";
  }

  function syncLeftExtraSummary(state) {
    ensureLeftExtraDrawer();
    const summaryEl = document.getElementById("hv-left-extra-summary");
    const bar = document.getElementById("hv-left-extra-bar");
    if (!summaryEl || !bar || !state) return;

    const decay = typeof WORLD_DECAY !== "undefined" ? WORLD_DECAY.getDecay() : 0;
    const hacTrieu = typeof WORLD_DECAY !== "undefined" && WORLD_DECAY.isHacTrieuActive(state);
    const organAvg = typeof ORGAN_SYSTEM !== "undefined" ? ORGAN_SYSTEM.getAverage(state) : 0;
    const hasCollapse = typeof ORGAN_SYSTEM !== "undefined" && ORGAN_SYSTEM.hasActiveCollapse(state);
    const gVal = Number(state.ghostTaint || 0);
    const mVal = Number(state.mutTaint || 0);
    const hasDebuff = gVal >= 20 || mVal >= 20;

    const parts = [`Suy Tàn ${decay}%`];
    if (hacTrieu) parts.push("⚠ HẮC TRIỀU");
    if (hasCollapse) parts.push("⚠ Tạng Suy Kiệt");
    else if (organAvg > 0) parts.push(`Tạng ${organAvg}%`);
    if (state.branchId === "quy-tu" && typeof NGU_QUY_SYSTEM !== "undefined") {
      const cnt = NGU_QUY_SYSTEM.getSealed(state).length;
      parts.push(`Quỷ ${cnt}/${NGU_QUY_CONFIG.maxSlots}`);
    }
    if (hasDebuff) parts.push("Có Debuff");

    summaryEl.textContent = parts.join(" • ");
    bar.classList.toggle("is-alert", Boolean(hacTrieu || hasCollapse || gVal >= 45 || mVal >= 45));
    applyLeftDrawerVisibility();
  }

  // --- 3. Chấm Thông Báo Động Trên Tab ---
  function syncTabBadges(state) {
    if (!state || typeof document === "undefined") return;
    const setBadge = (tabName, kind) => {
      const btn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
      if (!btn) return;
      if (kind) btn.setAttribute("data-badge", kind);
      else btn.removeAttribute("data-badge");
    };

    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : null;
    const realms = typeof getUiBranchRealms === "function" ? getUiBranchRealms() : [];
    const canBreak = Boolean(
      !state.isDead &&
      state.started &&
      realm &&
      Number(state.xp || 0) >= Number(realm.xpReq || Infinity) &&
      Number(state.realmIndex || 0) < realms.length - 1
    );
    setBadge("cultivate", canBreak ? "gold" : "");

    const hasProfileAlert = Boolean(
      !state.isDead &&
      state.started &&
      (Number(state.freeAttrPoints || 0) > 0 || state.nguyenAnhChoice === "pending")
    );
    setBadge("profile", hasProfileAlert ? (state.nguyenAnhChoice === "pending" ? "crimson" : "cyan") : "");

    const snap = typeof CLOUD_SERVICE !== "undefined" && typeof CLOUD_SERVICE.getSnapshot === "function"
      ? CLOUD_SERVICE.getSnapshot()
      : null;
    setBadge("cloud", snap && snap.pendingConflict ? "crimson" : "");

    const hasMarketAlert = Boolean(
      typeof MARKET_SERVICE !== "undefined" &&
      (MARKET_SERVICE.getUnclaimedMailCount() > 0 || MARKET_SERVICE.getPendingOffersInCount() > 0)
    );
    setBadge("market", hasMarketAlert ? "gold" : "");
  }

  // --- 4. Phân Cấp Khung Địch (#foe-hud) ---
  function syncFoeTierClass(state) {
    const foeHud = document.getElementById("foe-hud");
    if (!foeHud) return;
    foeHud.classList.remove("foe-tier-normal", "foe-tier-boss", "foe-tier-overleveled", "foe-tier-quydi");
    const foe = state && state.currentFoe;
    if (!foe) return;

    const kind = String(foe.kind || "");
    if (kind.includes("Vượt Cấp")) foeHud.classList.add("foe-tier-overleveled");
    else if (kind === "Boss") foeHud.classList.add("foe-tier-boss");
    else if (foe.isQuyDi || kind.includes("Quỷ Dị")) foeHud.classList.add("foe-tier-quydi");
    else foeHud.classList.add("foe-tier-normal");
  }

  // --- 5. Dải 9 Ấn Chương Cảnh Giới (Tab Hồ Sơ) ---
  function getBranchMajorFloors(branchId) {
    const list = (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch)
      ? (CULTIVATION_DATA.realmsByBranch[branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
      : [];
    const seen = new Map();
    list.forEach((r) => {
      const fl = Number(r.floor || 1);
      if (!seen.has(fl)) {
        const majorName = String(r.name || "").split(" • ")[0].trim() || `Tầng ${fl}`;
        seen.set(fl, { floor: fl, name: majorName });
      }
    });
    return Array.from(seen.values()).sort((a, b) => a.floor - b.floor);
  }

  function renderRealmRoadmap(state) {
    if (!state || typeof document === "undefined") return;
    const stack = document.querySelector("#profile-tab-content .profile-stack");
    if (!stack) return;

    let box = document.getElementById("profile-roadmap-box");
    if (!box) {
      box = document.createElement("section");
      box.id = "profile-roadmap-box";
      box.className = "profile-card";
      stack.prepend(box);
    }

    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1, subRank: "Hạ", grade: "" };
    const curFloor = Math.max(1, Number(realm.floor || 1));
    const subLabel = [realm.subRank, realm.grade].filter(Boolean).join(" • ") || `Tầng ${curFloor}`;
    const isAdminUser = Boolean(
      typeof CLOUD_SERVICE !== "undefined" &&
      CLOUD_SERVICE._profile &&
      CLOUD_SERVICE._profile.role === "admin"
    );
    const sig = `${state.branchId}|${curFloor}|${subLabel}|${state.kimDanGrade || ""}|${state.nguyenAnhChoice || ""}|${isAdminUser ? 1 : 0}`;
    if (sig === uiState.lastRoadmapSig && box.childElementCount > 0) return;
    uiState.lastRoadmapSig = sig;

    const floors = getBranchMajorFloors(state.branchId);
    if (!floors.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;

    const nodesHtml = floors.map((f) => {
      const statusCls = f.floor < curFloor ? "is-done" : (f.floor === curFloor ? "is-current" : "is-locked");
      const sealTxt = f.floor < curFloor ? "✓" : String(f.floor);
      const subTxt = f.floor === curFloor ? subLabel : (f.floor < curFloor ? "Đã viên mãn" : `Tầng ${f.floor}`);

      let tagHtml = "";
      if (state.branchId === "luyen-khi" && f.floor === 4 && state.kimDanGrade) {
        const kdShort = UI_V2_CONFIG.kimDanShortNames[state.kimDanGrade] || state.kimDanGrade;
        const isDark = state.kimDanGrade === "quy-di" || state.kimDanGrade === "me-vong";
        tagHtml = `<span class="realm-node-tag ${isDark ? "is-daogui" : ""}">★ ${escHtml(kdShort)}</span>`;
      } else if (state.branchId === "luyen-khi" && f.floor === 5 && state.nguyenAnhChoice) {
        if (state.nguyenAnhChoice === "absorb") {
          tagHtml = `<span class="realm-node-tag is-daogui">Đạo Quỷ</span>`;
        } else if (state.nguyenAnhChoice === "continue") {
          tagHtml = `<span class="realm-node-tag">Chính Đạo</span>`;
        } else if (state.nguyenAnhChoice === "pending") {
          tagHtml = `<span class="realm-node-tag is-daogui">Ngã Rẽ!</span>`;
        }
      }

      const canReplay = state.branchId === "luyen-khi" && f.floor >= 2 && f.floor <= curFloor;
      return `
        <div class="realm-node ${statusCls} ${canReplay ? "is-replayable" : ""}" data-floor="${f.floor}" ${canReplay ? 'data-replay-floor="' + f.floor + '" title="Chạm để xem lại cảnh thăng cấp"' : ""}>
          <span class="realm-node-seal">${sealTxt}</span>
          <span class="realm-node-name">${escHtml(f.name)}</span>
          <span class="realm-node-sub">${escHtml(subTxt)}</span>
          ${tagHtml}
          ${canReplay ? '<span class="realm-node-replay">▶ Xem lại</span>' : ""}
        </div>
      `;
    }).join("");

    const adminPreviewBtn = isAdminUser
      ? `<button type="button" class="collapse-toggle-btn" data-open-lk-preview="1">🎬 Test 12 Cảnh LK</button>`
      : "";

    box.innerHTML = `
      <div class="collapsible-header-row" style="margin-bottom:6px">
        <div class="section-label" style="margin-bottom:0">Lộ Trình Cửu Trọng Cảnh Giới (${curFloor}/9)</div>
        ${adminPreviewBtn}
      </div>
      <div class="realm-roadmap-track" role="list">${nodesHtml}</div>
    `;

    if (!box.dataset.replayBound) {
      box.dataset.replayBound = "1";
      box.addEventListener("click", (ev) => {
        const prevBtn = ev.target.closest("[data-open-lk-preview]");
        if (prevBtn) {
          if (typeof LUYEN_KHI_CUTSCENE_PREVIEW !== "undefined") {
            LUYEN_KHI_CUTSCENE_PREVIEW.openModal();
          }
          return;
        }
        const node = ev.target.closest("[data-replay-floor]");
        if (!node || typeof gameState === "undefined") return;
        const fl = Number(node.dataset.replayFloor || 2);
        const playReplay = () => {
          if (typeof THANG_CAP_FX === "undefined" || typeof THANG_CAP_FX.play !== "function") return;
          THANG_CAP_FX.play({
            branchId: gameState.branchId,
            daoQuy: gameState.branchId === "luyen-khi" && gameState.nguyenAnhChoice === "absorb",
            rootName: gameState.root?.name || "",
            ghostTaint: Number(gameState.ghostTaint) || 0,
            mutTaint: Number(gameState.mutTaint) || 0,
            floor: fl,
            danGrade: gameState.kimDanGrade || "default",
            previewOnly: true
          });
        };
        if (typeof THANG_CAP_FX !== "undefined" && typeof THANG_CAP_FX.play === "function") {
          playReplay();
        } else if (typeof loadFxScriptsOnce === "function" && typeof HV_FX_SCRIPTS !== "undefined" && HV_FX_SCRIPTS.THANG_CAP) {
          loadFxScriptsOnce(HV_FX_SCRIPTS.THANG_CAP).then(playReplay).catch(() => {});
        }
      });
    }
  }

  function sync(state) {
    const s = state || (typeof gameState !== "undefined" ? gameState : null);
    if (!s) return;
    if (!uiState.initialized) init();
    syncLeftExtraSummary(s);
    syncTabBadges(s);
    syncFoeTierClass(s);
    renderRealmRoadmap(s);
  }

  function init() {
    if (uiState.initialized || typeof document === "undefined") return;
    uiState.initialized = true;
    initLiteMode();
    ensureLeftExtraDrawer();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        init();
        if (typeof gameState !== "undefined") sync(gameState);
      }, { once: true });
    } else {
      init();
    }
  }

  global.UI_V2 = {
    config: UI_V2_CONFIG,
    init,
    sync,
    isLiteMode: () => uiState.liteMode
  };
})(typeof window !== "undefined" ? window : globalThis);
