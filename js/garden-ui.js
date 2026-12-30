/*
 * js/garden-ui.js — Giao Diện Dược Viên Trồng Trọt Linh Thảo (17 Bậc) trong Tab Kho Đồ (v2.11.0)
 * 1 delegated listener duy nhất trên #nv-garden-panel, dùng lexical gameState chuẩn trên trình duyệt.
 */
(function (global) {
  "use strict";

  const GARDEN_UI = {
    _collapsed: false,
    _selectedSeedByPlot: {},

    _esc(v) {
      if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
      return String(v ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    _badge(tierName) {
      if (typeof global.TIER_CONFIG !== "undefined") {
        return global.TIER_CONFIG.getBadgeHtml(tierName);
      }
      return `<span class="hv-tier-badge">${this._esc(tierName)}</span>`;
    },

    _fmtLt(amount) {
      if (typeof global.ECONOMY_HELPERS !== "undefined" && typeof global.ECONOMY_HELPERS.formatLinhThach === "function") {
        return global.ECONOMY_HELPERS.formatLinhThach(amount, { compact: true });
      }
      return `${amount} Hạ`;
    },

    _getState(fallback) {
      if (fallback) return fallback;
      if (typeof gameState !== "undefined" && gameState) return gameState;
      return global.gameState || null;
    },

    _bind(panel) {
      if (panel.dataset.gardenBound) return;
      panel.dataset.gardenBound = "1";

      panel.addEventListener("click", (ev) => {
        const logFn = typeof addLog === "function" ? addLog : (typeof global.addLog === "function" ? global.addLog : null);
        const renderAll = typeof render === "function" ? render : (typeof global.render === "function" ? global.render : null);
        const state = this._getState();
        if (!state || typeof global.GARDEN_SYSTEM === "undefined") return;

        if (ev.target.closest("[data-garden-toggle]")) {
          this._collapsed = !this._collapsed;
          this.render(state);
          return;
        }
        if (ev.target.closest("[data-garden-goto-linhdien]")) {
          if (global.HUD2D_CONTROLLER && typeof global.HUD2D_CONTROLLER.openHubTab === "function") {
            global.HUD2D_CONTROLLER.openHubTab("garden");
          }
          return;
        }
        if (ev.target.closest("[data-garden-harvest-all]")) {
          global.GARDEN_SYSTEM.harvestAll(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const harvBtn = ev.target.closest("[data-garden-harvest]");
        if (harvBtn && !harvBtn.disabled) {
          global.GARDEN_SYSTEM.harvestPlot(Number(harvBtn.dataset.gardenHarvest), state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
        }
      });
    },

    render(stateArg) {
      const state = this._getState(stateArg);
      const pane = document.getElementById("pane-dongphu") || document.getElementById("pane-inventory");
      if (!pane || !state || typeof global.GARDEN_SYSTEM === "undefined" || typeof global.HERB_DATA === "undefined") return;

      global.GARDEN_SYSTEM.normalizeState(state);
      const g = state.garden;
      const activePlots = [];
      let matureCount = 0;
      for (let i = 0; i < g.unlockedPlots; i++) {
        const p = g.plots[i];
        if (!p) continue;
        const isReady = p.progress >= p.maxTurns;
        if (isReady) matureCount += 1;
        activePlots.push({ idx: i, plot: p, isReady });
      }

      let panel = document.getElementById("nv-garden-panel");
      if (activePlots.length === 0) {
        if (panel) {
          panel.hidden = true;
          panel.innerHTML = "";
        }
        return;
      }

      if (!panel) {
        panel = document.createElement("section");
        panel.id = "nv-garden-panel";
        panel.className = "event-panel hv-garden-panel";
        const alchBox = document.getElementById("nv-alchemy-panel");
        const craftBox = document.getElementById("nv-crafting-panel");
        if (alchBox && alchBox.parentNode === pane) pane.insertBefore(panel, alchBox.nextSibling);
        else if (craftBox && craftBox.parentNode === pane) pane.insertBefore(panel, craftBox);
        else pane.append(panel);
      }
      panel.hidden = false;
      this._bind(panel);

      const disabledAll = Boolean(state.isDead);
      const plotsHtml = activePlots.map(({ idx, plot, isReady }) => {
        const seed = global.HERB_DATA.getSeedById(plot.seedId);
        const pct = Math.min(100, Math.round((plot.progress / Math.max(1, plot.maxTurns)) * 100));
        const iconId = isReady && seed && seed.herbId ? seed.herbId : plot.seedId;
        const iconHtml = (typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function")
          ? global.HV_ICON_REGISTRY.renderIcon(iconId, { size: 32, rarity: seed ? seed.tier : "Phàm", alt: seed ? seed.herbName : plot.seedId })
          : "🌿";
        return `
          <div class="hv-garden-plot ${isReady ? "is-mature" : "is-growing"}">
            <div class="hv-garden-plot-head">
              <span class="hv-icon-row">${iconHtml} <span class="hv-icon-row__body"><strong>${this._esc(seed ? seed.herbName : plot.seedId)}</strong> ${seed ? this._badge(seed.tier) : ""}</span></span>
              <span class="hv-garden-status">${isReady ? "✨ Đã Chín" : `${plot.progress}/${plot.maxTurns} lượt`}</span>
            </div>
            <div class="bar hv-garden-bar"><div class="fill ${isReady ? "xp" : "hp"}" style="width:${pct}%"></div></div>
            <div class="hv-garden-plot-actions">
              ${isReady
                ? `<button type="button" class="cloud-btn is-sm is-primary" data-garden-harvest="${idx}" ${disabledAll ? "disabled" : ""}>✨ Thu Hoạch</button>`
                : `<span class="hv-rar-tag">Đang lớn (${plot.progress}/${plot.maxTurns} lượt)</span>`
              }
            </div>
          </div>
        `;
      });

      panel.innerHTML = `
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">🌿 Vườn Thuốc cũ (chỉ thu hoạch nốt)${matureCount > 0 ? ` • ✨ ${matureCount} chín` : ""}</div>
          <button type="button" class="collapse-toggle-btn" data-garden-toggle="1" aria-expanded="${!this._collapsed}">${this._collapsed ? "Mở rộng" : "Thu gọn"}</button>
        </div>
        <div class="collapsible-body ${this._collapsed ? "is-collapsed" : ""}">
          <div class="hv-garden-frozen-banner">
            <span>Vườn Thuốc cũ đã đóng băng gieo mới. Hãy thu hoạch nốt rồi chuyển sang <strong>Linh Điền</strong> mới.</span>
            <button type="button" class="cloud-btn is-sm is-primary" data-garden-goto-linhdien="1">🌱 Sang Linh Điền</button>
          </div>
          <div class="hv-garden-toolbar">
            ${matureCount > 0 ? `<button type="button" class="cloud-btn is-sm is-primary" data-garden-harvest-all="1" ${disabledAll ? "disabled" : ""}>✨ Thu Hoạch Tất Cả (${matureCount})</button>` : ""}
          </div>
          <div class="hv-garden-grid">${plotsHtml.join("")}</div>
        </div>
      `;
    }
  };

  global.GARDEN_UI = GARDEN_UI;
})(typeof window !== "undefined" ? window : globalThis);
