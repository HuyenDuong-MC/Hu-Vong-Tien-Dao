/*
 * js/ui-rework-v3.js — Bộ Điều Khiển Rework UI v3.0 (Thủy Mặc Quỷ Dị)
 * - Sub-tab gọn cho Kho & Động Phủ (Túi Đồ | Lò Đan | Dược Viên | Chế Đồ)
 * - Sub-tab gọn cho Hồ Sơ (Tổng Quan | Công Pháp | Căn Cơ & Kim Đan)
 * - Gộp Quỷ Hóa | Dị Hóa song song 2 cột tiết kiệm chiều cao (PC & Mobile Ngang)
 * - Mobile Portrait Mini HUD cố định 2 dòng + mở rộng bảng Chỉ Số 1 chạm
 * - Hiệu ứng Ambient Corruption (Sương Huyết theo Quỷ/Dị Hóa, tôn trọng Lite Mode)
 * - Biểu tượng & nhãn gọn cho Thanh Tab 1 hàng (PC / Mobile Ngang) & Bottom Nav (Mobile Dọc)
 */
(function (global) {
  "use strict";

  const TAB_META = Object.freeze({
    cultivate: { ico: "☯", full: "Tu Luyện",   short: "Tu" },
    profile:   { ico: "❖", full: "Hồ Sơ",      short: "Hồ Sơ" },
    stage:     { ico: "⚔", full: "Vượt Ải",    short: "Vượt Ải" },
    dongphu:   { ico: "⛰", full: "Động Phủ",   short: "Phủ" },
    inventory: { ico: "🎒", full: "Kho Đồ",    short: "Kho" },
    market:    { ico: "⚖", full: "Thương Hội", short: "Chợ" },
    log:       { ico: "📜", full: "Nhật Kí",    short: "Sổ" },
    cloud:     { ico: "✦", full: "Thiên Bảng", short: "Bảng" }
  });

  const UI_REWORK_V3 = {
    _dongPhuSubTab: "alchemy",   // alchemy | garden | craft
    _profileSubTab: "overview",  // overview | manuals | foundation
    _mobileStatsExpanded: false,
    _lastNonLogTab: "cultivate",
    _initialized: false,

    _getState() {
      if (typeof gameState !== "undefined" && gameState) return gameState;
      return global.gameState || null;
    },

    _esc(v) {
      return String(v ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },

    _enhanceMainTabs() {
      document.querySelectorAll(".section-tabs .tab-btn[data-tab]").forEach((btn) => {
        if (btn.dataset.v3Enhanced) return;
        const key = btn.dataset.tab;
        const meta = TAB_META[key];
        if (!meta) return;
        btn.dataset.v3Enhanced = "1";
        btn.innerHTML = `<span class="hv-tab-ico" aria-hidden="true">${meta.ico}</span><span class="hv-tab-txt">${meta.full}</span><span class="hv-tab-short">${meta.short}</span>`;
      });
    },

    _wrapTaintPair() {
      if (document.querySelector(".hv-v3-taint-pair")) return;
      const gBar = document.getElementById("ghost-taint-bar");
      const mBar = document.getElementById("mut-taint-bar");
      const gBlock = gBar ? gBar.closest(".stat-block") : null;
      const mBlock = mBar ? mBar.closest(".stat-block") : null;
      if (!gBlock || !mBlock || gBlock.parentNode !== mBlock.parentNode) return;
      const pair = document.createElement("div");
      pair.className = "hv-v3-taint-pair";
      gBlock.parentNode.insertBefore(pair, gBlock);
      pair.append(gBlock, mBlock);
    },

    _ensureMobileHud() {
      const workspace = document.querySelector(".hv-workspace");
      if (!workspace) return null;
      let hud = document.getElementById("hv-v3-mobile-hud");
      if (!hud) {
        hud = document.createElement("section");
        hud.id = "hv-v3-mobile-hud";
        hud.className = "hv-v3-mobile-hud";
        hud.setAttribute("aria-label", "Tóm tắt chỉ số nhanh");
        workspace.parentNode.insertBefore(hud, workspace);
        hud.addEventListener("click", (ev) => {
          if (ev.target.closest("[data-v3-toggle-stats]")) {
            this._mobileStatsExpanded = !this._mobileStatsExpanded;
            this._syncMobileHud(this._getState());
            return;
          }
          if (ev.target.closest("[data-v3-toggle-log]")) {
            const curTab = typeof activeTab !== "undefined" ? activeTab : "cultivate";
            const setTab = typeof setActiveTab === "function" ? setActiveTab : global.setActiveTab;
            if (typeof setTab === "function") {
              if (curTab === "log") {
                setTab(this._lastNonLogTab || "cultivate");
              } else {
                this._lastNonLogTab = curTab;
                setTab("log");
              }
              this._syncMobileHud(this._getState());
            }
          }
        });
      }
      return hud;
    },

    _syncMobileHud(state) {
      const hud = this._ensureMobileHud();
      if (!hud || !state) return;

      document.body.classList.toggle("hv-v3-mobile-stats-open", this._mobileStatsExpanded);

      const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { name: "Phàm Thai", floor: 1, xpReq: 100 };
      const shortRealm = String(realm.name || "Phàm Thai").split(" • ")[0];
      const hp = Math.max(0, Math.floor(Number(state.hp || 0)));
      const maxHp = Math.max(1, Math.floor(Number(state.maxHp || 100)));
      const san = Math.max(0, Math.floor(Number(state.sanity || 0)));
      const maxSan = Math.max(1, Math.floor(Number(state.maxSanity || 100)));
      const xp = Math.max(0, Math.floor(Number(state.xp || 0)));
      const xpReq = Math.max(1, Math.floor(Number(realm.xpReq || 100)));
      const gVal = Math.max(0, Math.floor(Number(state.ghostTaint || 0)));
      const mVal = Math.max(0, Math.floor(Number(state.mutTaint || 0)));
      const lt = typeof ECONOMY_HELPERS !== "undefined" ? ECONOMY_HELPERS.getLinhThach(state) : Number(state.linhThach || 0);
      const ltTxt = typeof ECONOMY_HELPERS !== "undefined" && typeof ECONOMY_HELPERS.formatLinhThach === "function"
        ? ECONOMY_HELPERS.formatLinhThach(lt, { compact: true })
        : `${lt} Hạ`;
      const warnTaint = gVal >= 40 || mVal >= 40;
      const inLog = typeof activeTab !== "undefined" && activeTab === "log";

      hud.innerHTML = `
        <div class="hv-mhud-row1">
          <span class="hv-mhud-realm">${this._esc(shortRealm)} • T${Number(realm.floor || 1)}</span>
          <span class="hv-mhud-stat is-hp">❤ ${hp}/${maxHp}</span>
          <span class="hv-mhud-stat is-san">🧠 ${san}/${maxSan}</span>
          <span class="hv-mhud-stat ${warnTaint ? "is-danger" : "is-taint"}">☠ ${gVal}/${mVal}</span>
          <div class="hv-mhud-btns">
            <button type="button" class="hv-mhud-toggle ${inLog ? "is-active" : ""}" data-v3-toggle-log="1" title="Mở/Đóng Nhật Kí">📜</button>
            <button type="button" class="hv-mhud-toggle" data-v3-toggle-stats="1" aria-expanded="${this._mobileStatsExpanded}">
              ${this._mobileStatsExpanded ? "Ẩn ▴" : "Chỉ số ▾"}
            </button>
          </div>
        </div>
        <div class="hv-mhud-row2">
          <span class="hv-mhud-xp">☯ Tu Vi: <b>${Math.min(xp, xpReq)}/${xpReq}</b>${xp > xpReq ? ` (+${xp - xpReq})` : ""}</span>
          <span class="hv-mhud-lt">💠 ${this._esc(ltTxt)}</span>
        </div>
      `;
    },

    _syncDongPhuSubTabs(state) {
      const pane = document.getElementById("pane-dongphu");
      if (!pane) return;

      let bar = document.getElementById("hv-v3-dp-subtabs");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "hv-v3-dp-subtabs";
        bar.className = "hv-v3-subtabs";
        bar.setAttribute("role", "tablist");
        pane.prepend(bar);
        bar.addEventListener("click", (ev) => {
          const btn = ev.target.closest("[data-v3-dp-tab]");
          if (!btn) return;
          this._dongPhuSubTab = btn.dataset.v3DpTab || "alchemy";
          this._syncDongPhuSubTabs(this._getState());
        });
      }

      // Đếm cây đang trồng & cây chín trong Vườn Thuốc cũ (đóng băng mềm)
      let matureCount = 0;
      let hasLegacyPlant = false;
      if (state && state.garden && Array.isArray(state.garden.plots)) {
        const lim = Number(state.garden.unlockedPlots || 3);
        for (let i = 0; i < lim; i++) {
          const p = state.garden.plots[i];
          if (!p) continue;
          hasLegacyPlant = true;
          if (p.progress >= p.maxTurns) matureCount += 1;
        }
      }

      const dpMainTab = document.querySelector('.section-tabs .tab-btn[data-tab="dongphu"]');
      if (dpMainTab) {
        dpMainTab.classList.toggle("has-v3-mature", matureCount > 0);
      }

      if (!hasLegacyPlant && this._dongPhuSubTab === "garden") {
        this._dongPhuSubTab = "alchemy";
      }

      const tabs = [
        { id: "alchemy", label: "🔥 Lò Luyện Đan" },
        ...(hasLegacyPlant ? [{ id: "garden", label: `🌿 Vườn Cũ${matureCount > 0 ? ` • ✨${matureCount}` : ""}`, alert: matureCount > 0 }] : []),
        { id: "craft",   label: "⚒ Chế Đồ" }
      ];

      bar.innerHTML = tabs.map((t) =>
        `<button type="button" class="hv-v3-subtab ${this._dongPhuSubTab === t.id ? "is-active" : ""} ${t.alert ? "has-alert" : ""}" data-v3-dp-tab="${t.id}">${t.label}</button>`
      ).join("");

      const alchPanel = document.getElementById("nv-alchemy-panel");
      const gardenPanel = document.getElementById("nv-garden-panel");
      const craftPanel = document.getElementById("nv-crafting-panel");

      if (alchPanel) alchPanel.classList.toggle("is-v3-hidden", this._dongPhuSubTab !== "alchemy");
      if (gardenPanel) gardenPanel.classList.toggle("is-v3-hidden", !hasLegacyPlant || this._dongPhuSubTab !== "garden");
      if (craftPanel) craftPanel.classList.toggle("is-v3-hidden", this._dongPhuSubTab !== "craft");
    },

    _syncProfileSubTabs(state) {
      const pane = document.getElementById("pane-profile");
      if (!pane) return;

      let bar = document.getElementById("hv-v3-profile-subtabs");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "hv-v3-profile-subtabs";
        bar.className = "hv-v3-subtabs";
        bar.setAttribute("role", "tablist");
        pane.prepend(bar);
        bar.addEventListener("click", (ev) => {
          const btn = ev.target.closest("[data-v3-prof-tab]");
          if (!btn) return;
          this._profileSubTab = btn.dataset.v3ProfTab || "overview";
          this._syncProfileSubTabs(this._getState());
        });
      }

      const blActive = typeof MANUALS_SYSTEM !== "undefined" && state && MANUALS_SYSTEM.getBacklashStatus(state).active;
      const canFrag = state && Number(state.manualFragments || 0) >= 3;
      const freePts = Number(state?.freeAttrPoints || 0);
      const manualBadge = blActive ? " ⚠" : (canFrag ? " ✨" : "");

      const tabs = [
        { id: "overview",   label: `⚔ Tổng Quan${freePts > 0 ? ` (+${freePts})` : ""}`, alert: freePts > 0 },
        { id: "manuals",    label: `📜 Công Pháp${manualBadge}`, alert: Boolean(blActive || canFrag), danger: Boolean(blActive) },
        { id: "foundation", label: "✦ Căn Cơ & Kim Đan" }
      ];

      bar.innerHTML = tabs.map((t) =>
        `<button type="button" class="hv-v3-subtab ${this._profileSubTab === t.id ? "is-active" : ""} ${t.danger ? "has-danger" : (t.alert ? "has-alert" : "")}" data-v3-prof-tab="${t.id}">${t.label}</button>`
      ).join("");

      const statsBox = document.getElementById("profile-stats-box");
      const derivedBox = document.getElementById("profile-derived-attrs-box");
      const eqBox = document.getElementById("profile-equipment-box");
      const manualsBox = document.getElementById("profile-manuals-box");
      const kimdanBox = document.getElementById("profile-kimdan-box");
      const foundBox = document.getElementById("profile-foundation-box");
      const corrBox = document.getElementById("profile-corruption-box");
      const roadmap = document.getElementById("profile-roadmap-box") || document.getElementById("hv-realm-roadmap");

      const tab = this._profileSubTab;
      if (statsBox) statsBox.classList.toggle("is-v3-hidden", tab !== "overview");
      if (derivedBox) derivedBox.classList.toggle("is-v3-hidden", tab !== "overview");
      if (eqBox) eqBox.classList.toggle("is-v3-hidden", tab !== "overview");
      if (manualsBox) manualsBox.classList.toggle("is-v3-hidden", tab !== "manuals");
      if (kimdanBox) kimdanBox.classList.toggle("is-v3-hidden", tab !== "foundation");
      if (foundBox) foundBox.classList.toggle("is-v3-hidden", tab !== "foundation");
      if (corrBox) corrBox.classList.toggle("is-v3-hidden", tab !== "foundation");
      if (roadmap) roadmap.classList.toggle("is-v3-hidden", tab !== "foundation");
    },

    _syncAmbientCorruption(state) {
      if (!document.body || !state) return;
      const peak = Math.max(Number(state.ghostTaint || 0), Number(state.mutTaint || 0));
      const lvl = peak >= 70 ? "2" : (peak >= 40 ? "1" : "0");
      if (document.body.dataset.corruptionLevel !== lvl) {
        document.body.dataset.corruptionLevel = lvl;
      }
    },

    setDongPhuSubTab(id) {
      this._dongPhuSubTab = id || "alchemy";
      this._syncDongPhuSubTabs(this._getState());
    },

    setProfileSubTab(id) {
      this._profileSubTab = id || "overview";
      this._syncProfileSubTabs(this._getState());
    },

    sync(stateArg) {
      const state = stateArg || this._getState();
      if (!this._initialized) {
        this._initialized = true;
        this._enhanceMainTabs();
        this._wrapTaintPair();
      }
      this._syncAmbientCorruption(state);
      this._syncMobileHud(state);
      this._syncDongPhuSubTabs(state);
      this._syncProfileSubTabs(state);
    }
  };

  global.UI_REWORK_V3 = UI_REWORK_V3;

  if (typeof document !== "undefined") {
    const boot = () => UI_REWORK_V3.sync();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else setTimeout(boot, 0);
  }
})(typeof window !== "undefined" ? window : globalThis);
