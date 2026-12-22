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
        if (ev.target.closest("[data-garden-harvest-all]")) {
          global.GARDEN_SYSTEM.harvestAll(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-garden-unlock-plot]")) {
          global.GARDEN_SYSTEM.unlockNextPlot(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-garden-upgrade-soil]")) {
          global.GARDEN_SYSTEM.upgradeSoil(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const plantBtn = ev.target.closest("[data-garden-plant]");
        if (plantBtn && !plantBtn.disabled) {
          const plotIdx = Number(plantBtn.dataset.gardenPlant);
          const sel = panel.querySelector(`[data-garden-seed-sel="${plotIdx}"]`);
          const seedId = sel ? sel.value : (this._selectedSeedByPlot[plotIdx] || "");
          if (seedId) {
            global.GARDEN_SYSTEM.plantSeed(plotIdx, seedId, state, logFn);
            if (renderAll) renderAll();
            else this.render(state);
          }
          return;
        }
        const nurBtn = ev.target.closest("[data-garden-nurture]");
        if (nurBtn && !nurBtn.disabled) {
          global.GARDEN_SYSTEM.nurturePlot(Number(nurBtn.dataset.gardenNurture), state, logFn);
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

      panel.addEventListener("change", (ev) => {
        const sel = ev.target.closest("[data-garden-seed-sel]");
        if (sel) {
          const idx = Number(sel.dataset.gardenSeedSel);
          this._selectedSeedByPlot[idx] = sel.value || "";
        }
      });
    },

    render(stateArg) {
      const state = this._getState(stateArg);
      const pane = document.getElementById("pane-dongphu") || document.getElementById("pane-inventory");
      if (!pane || !state || typeof global.GARDEN_SYSTEM === "undefined" || typeof global.HERB_DATA === "undefined") return;

      let panel = document.getElementById("nv-garden-panel");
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
      this._bind(panel);

      global.GARDEN_SYSTEM.normalizeState(state);
      const g = state.garden;
      const soil = global.GARDEN_SYSTEM.getSoilDef(g.soilLevel);
      const nextSoil = global.GARDEN_SYSTEM.SOIL_TIERS[g.soilLevel] || null;
      const rootAff = global.GARDEN_SYSTEM.getRootGardenAffinity(state);
      const weather = global.GARDEN_SYSTEM.getWeatherGardenBonus(state);
      const seeds = global.GARDEN_SYSTEM.getOwnedSeeds(state);
      const curLt = typeof global.ECONOMY_HELPERS !== "undefined" ? global.ECONOMY_HELPERS.getLinhThach(state) : Number(state.linhThach || 0);
      const disabledAll = Boolean(state.isDead);

      let matureCount = 0;
      for (let i = 0; i < g.unlockedPlots; i++) {
        const p = g.plots[i];
        if (p && p.progress >= p.maxTurns) matureCount += 1;
      }

      const plotsHtml = [];
      for (let i = 0; i < g.unlockedPlots; i++) {
        const plot = g.plots[i];
        if (!plot) {
          const defaultSeedId = (this._selectedSeedByPlot[i] && seeds.some((x) => x.seed.id === this._selectedSeedByPlot[i]))
            ? this._selectedSeedByPlot[i]
            : (seeds[0]?.seed.id || "");
          this._selectedSeedByPlot[i] = defaultSeedId;
          const opts = seeds.length
            ? seeds.map(({ seed, count }) =>
                `<option value="${this._esc(seed.id)}" ${defaultSeedId === seed.id ? "selected" : ""}>🌱 ${this._esc(seed.herbName)} [${this._esc(seed.tier)}] ×${count} (${seed.growTurns}L)</option>`
              ).join("")
            : `<option value="">Chưa có Hạt Giống (mua ở Thương Hội NPC / đánh quái)</option>`;

          plotsHtml.push(`
            <div class="hv-garden-plot is-empty">
              <div class="hv-garden-plot-head">
                <strong>Ô Linh Điền #${i + 1}</strong>
                <span class="hv-garden-status">Đất trống</span>
              </div>
              <select class="hv-garden-seed-sel" data-garden-seed-sel="${i}" ${seeds.length ? "" : "disabled"}>${opts}</select>
              <button type="button" class="cloud-btn is-sm is-primary" data-garden-plant="${i}" ${disabledAll || !seeds.length ? "disabled" : ""}>🌱 Gieo Hạt</button>
            </div>
          `);
        } else {
          const seed = global.HERB_DATA.getSeedById(plot.seedId);
          const isReady = plot.progress >= plot.maxTurns;
          const pct = Math.min(100, Math.round((plot.progress / Math.max(1, plot.maxTurns)) * 100));
          const nurCost = global.GARDEN_SYSTEM.getNurtureCost(seed);
          const canNurture = !disabledAll && !isReady && !plot.nurtured && curLt >= nurCost;

          plotsHtml.push(`
            <div class="hv-garden-plot ${isReady ? "is-mature" : "is-growing"}">
              <div class="hv-garden-plot-head">
                <span>🌿 <strong>${this._esc(seed ? seed.herbName : plot.seedId)}</strong> ${seed ? this._badge(seed.tier) : ""}</span>
                <span class="hv-garden-status">${isReady ? "✨ Đã Chín" : `${plot.progress}/${plot.maxTurns} lượt`}</span>
              </div>
              <div class="bar hv-garden-bar"><div class="fill ${isReady ? "xp" : "hp"}" style="width:${pct}%"></div></div>
              <div class="hv-garden-plot-actions">
                ${isReady
                  ? `<button type="button" class="cloud-btn is-sm is-primary" data-garden-harvest="${i}" ${disabledAll ? "disabled" : ""}>✨ Thu Hoạch</button>`
                  : `<button type="button" class="cloud-btn is-sm" data-garden-nurture="${i}" ${canNurture ? "" : "disabled"}>${plot.nurtured ? "💧 Đã Tưới (+12% Đột Biến)" : `💧 Tưới Linh Thủy (💠 ${this._esc(this._fmtLt(nurCost))})`}</button>`
                }
              </div>
            </div>
          `);
        }
      }

      const nextPlotCost = g.unlockedPlots < global.GARDEN_SYSTEM.MAX_PLOTS
        ? global.GARDEN_SYSTEM.PLOT_UNLOCK_COSTS[g.unlockedPlots]
        : null;

      panel.innerHTML = `
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">🌿 Dược Viên Linh Thảo (17 Bậc) • ${this._esc(soil.name)} (${g.unlockedPlots}/${global.GARDEN_SYSTEM.MAX_PLOTS} ô)${matureCount > 0 ? ` • ✨ ${matureCount} chín` : ""}</div>
          <button type="button" class="collapse-toggle-btn" data-garden-toggle="1" aria-expanded="${!this._collapsed}">${this._collapsed ? "Mở rộng" : "Thu gọn"}</button>
        </div>
        <div class="collapsible-body ${this._collapsed ? "is-collapsed" : ""}">
          <div class="hv-garden-meta">
            <div>🌱 Đất: <strong>${this._esc(soil.name)}</strong> (Đột biến +${Math.round(soil.mutBonus * 100)}% • Sản lượng +${Math.round(soil.extraYieldChance * 100)}%) • Đã thu hoạch: <b>${g.harvestedTotal}</b> (Đột biến: <b>${g.mutatedTotal}</b>)</div>
            <div class="hv-alch-sub">${rootAff.hasBonus ? `✦ ${this._esc(rootAff.label)} • ` : ""}${this._esc(weather.note)} • Lớn tự động khi Tu Luyện / Đi Ải.</div>
          </div>

          <div class="hv-garden-toolbar">
            ${matureCount > 0 ? `<button type="button" class="cloud-btn is-sm is-primary" data-garden-harvest-all="1" ${disabledAll ? "disabled" : ""}>✨ Thu Hoạch Tất Cả (${matureCount})</button>` : ""}
            ${nextPlotCost !== null ? `<button type="button" class="cloud-btn is-sm" data-garden-unlock-plot="1" ${disabledAll || curLt < nextPlotCost ? "disabled" : ""}>➕ Mở Ô #${g.unlockedPlots + 1} (💠 ${this._esc(this._fmtLt(nextPlotCost))})</button>` : ""}
            ${nextSoil ? `<button type="button" class="cloud-btn is-sm" data-garden-upgrade-soil="1" ${disabledAll || curLt < nextSoil.cost ? "disabled" : ""}>⬆ Nâng Đất → ${this._esc(nextSoil.name)} (💠 ${this._esc(this._fmtLt(nextSoil.cost))})</button>` : `<span class="hv-rar-tag">Đất Tối Đa</span>`}
          </div>

          <div class="hv-garden-grid">${plotsHtml.join("")}</div>
        </div>
      `;
    }
  };

  global.GARDEN_UI = GARDEN_UI;
})(typeof window !== "undefined" ? window : globalThis);
