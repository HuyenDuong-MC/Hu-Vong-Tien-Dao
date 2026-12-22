/*
 * js/alchemy-ui.js — Giao Diện Đan Đài & Lò Luyện Đan (14 Bậc) trong Tab Kho Đồ (v2.10.0)
 * Dùng 1 delegated listener duy nhất trên #nv-alchemy-panel, không rò listener.
 */
(function (global) {
  "use strict";

  const ALCHEMY_UI = {
    _collapsed: false,
    _evilOpen: false,
    _capTrackerOpen: false,
    _selectedLine: "tuVi",
    _selectedTierIdx: 0,
    _selectedHerbId: "",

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

    _matName(id) {
      if (typeof global.getItemNameById === "function") return global.getItemNameById(id);
      return id;
    },

    _getState(fallback) {
      if (fallback) return fallback;
      if (typeof gameState !== "undefined" && gameState) return gameState;
      return global.gameState || null;
    },

    _bind(panel) {
      if (panel.dataset.alchemyBound) return;
      panel.dataset.alchemyBound = "1";
      panel.addEventListener("click", (ev) => {
        const logFn = typeof addLog === "function" ? addLog : (typeof global.addLog === "function" ? global.addLog : null);
        const renderAll = typeof render === "function" ? render : (typeof global.render === "function" ? global.render : null);
        const state = this._getState();
        if (!state || typeof global.ALCHEMY_SYSTEM === "undefined") return;

        if (ev.target.closest("[data-alch-toggle]")) {
          this._collapsed = !this._collapsed;
          this.render(state);
          return;
        }
        if (ev.target.closest("[data-alch-evil-toggle]")) {
          this._evilOpen = !this._evilOpen;
          this.render(state);
          return;
        }
        if (ev.target.closest("[data-alch-cap-toggle]")) {
          this._capTrackerOpen = !this._capTrackerOpen;
          this.render(state);
          return;
        }
        const lineBtn = ev.target.closest("[data-alch-line]");
        if (lineBtn) {
          this._selectedLine = lineBtn.dataset.alchLine || "tuVi";
          this.render(state);
          return;
        }
        const eqBtn = ev.target.closest("[data-alch-equip-furnace]");
        if (eqBtn && !eqBtn.disabled) {
          global.ALCHEMY_SYSTEM.equipFurnace(eqBtn.dataset.alchEquipFurnace, state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-alch-unequip-furnace]")) {
          global.ALCHEMY_SYSTEM.unequipFurnace(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const brewBtn = ev.target.closest("[data-alch-brew]");
        if (brewBtn && !brewBtn.disabled) {
          global.ALCHEMY_SYSTEM.brewPill(state, this._selectedLine, this._selectedTierIdx, logFn, this._selectedHerbId || null);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const evilBtn = ev.target.closest("[data-alch-evil-craft]");
        if (evilBtn && !evilBtn.disabled) {
          global.ALCHEMY_SYSTEM.craftEvilFurnace(evilBtn.dataset.alchEvilCraft, state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
        }
      });

      panel.addEventListener("change", (ev) => {
        const tierSel = ev.target.closest("#alch-tier-select");
        if (tierSel) {
          this._selectedTierIdx = Math.max(0, Math.min(13, Math.floor(Number(tierSel.value) || 0)));
          this.render(this._getState());
          return;
        }
        const herbSel = ev.target.closest("#alch-herb-select");
        if (herbSel) {
          this._selectedHerbId = String(herbSel.value || "");
          this.render(this._getState());
        }
      });
    },

    render(stateArg) {
      const state = this._getState(stateArg);
      const pane = document.getElementById("pane-dongphu") || document.getElementById("pane-inventory");
      if (!pane || !state || typeof global.ALCHEMY_SYSTEM === "undefined" || typeof global.ALCHEMY_DATA === "undefined") return;

      let panel = document.getElementById("nv-alchemy-panel");
      if (!panel) {
        panel = document.createElement("section");
        panel.id = "nv-alchemy-panel";
        panel.className = "event-panel hv-alchemy-panel";
        const craftBox = document.getElementById("nv-crafting-panel");
        if (craftBox && craftBox.parentNode === pane) pane.insertBefore(panel, craftBox);
        else pane.append(panel);
      }
      this._bind(panel);

      const r = global.ALCHEMY_SYSTEM.getReadiness(state);
      const st = state.alchemyStats;
      const expReq = global.ALCHEMY_SYSTEM.getAlchemyExpReq(st.level);
      if (r.maxCraftableTierIndex >= 0 && this._selectedTierIdx > r.maxCraftableTierIndex) {
        this._selectedTierIdx = r.maxCraftableTierIndex;
      }

      const ownedHerbs = (typeof global.GARDEN_SYSTEM !== "undefined" && typeof global.GARDEN_SYSTEM.getOwnedHerbs === "function")
        ? global.GARDEN_SYSTEM.getOwnedHerbs(state)
        : [];
      if (this._selectedHerbId && !ownedHerbs.some((x) => x.herb.id === this._selectedHerbId)) {
        this._selectedHerbId = "";
      }

      const preview = global.ALCHEMY_SYSTEM.getBrewPreview(state, this._selectedLine, this._selectedTierIdx, this._selectedHerbId || null);
      const tiers = global.ALCHEMY_DATA.tiers;

      // Lò đang đặt trên Đan Đài
      const furnaceHtml = r.furnace
        ? `
          <div class="hv-furnace-active">
            <div>
              <div>🏺 <strong>${this._esc(r.furnace.name)}</strong> ${this._badge(r.furnace.tier)}</div>
              <div class="hv-alch-sub">Tối đa bậc Đan: <strong>${this._esc(tiers[r.maxCraftableTierIndex])}</strong> (Lò: ${this._esc(tiers[r.furnace.maxPillTierIndex])} + Khống Hỏa: +${r.fireControl.alchemyTierBonus}) • +${Math.round(r.furnace.successBonus * 100)}% Thành Đan • -${Math.round(r.furnace.explodeReduce * 100)}% Nổ Lò</div>
            </div>
            <button type="button" class="nv-unequip-btn" data-alch-unequip-furnace="1" ${state.isDead ? "disabled" : ""}>Thu về Kho</button>
          </div>
        `
        : `<div class="hv-furnace-empty">🏺 Chưa đặt Lò Luyện Đan — mua ở <strong>Thương Hội NPC</strong> (Phàm → Thượng, tỷ lệ hiếm Linh Phẩm) hoặc săn Boss T4+.</div>`;

      const invFurnacesHtml = r.ownedFurnaces.length
        ? `
          <div class="hv-furnace-inv-list">
            ${r.ownedFurnaces.map(({ furnace, count }) => `
              <div class="hv-furnace-inv-row">
                <span>🏺 <strong>${this._esc(furnace.name)}</strong> ${this._badge(furnace.tier)} <b>×${count}</b></span>
                <button type="button" class="choice-chip" data-alch-equip-furnace="${this._esc(furnace.id)}" ${state.isDead ? "disabled" : ""}>Đặt lên Đài</button>
              </div>
            `).join("")}
          </div>
        `
        : "";

      const lineBtns = [
        { key: "tuVi", label: "✨ Tu Vi Đan" },
        { key: "hoMenh", label: "❤️ Hộ Mệnh Đan" },
        { key: "tinhHon", label: "🪷 Tịnh Hồn Đan" }
      ].map((ln) => `<button type="button" class="choice-chip ${this._selectedLine === ln.key ? "is-selected" : ""}" data-alch-line="${ln.key}">${ln.label}</button>`).join("");

      const tierOpts = tiers.map((tName, idx) => {
        const locked = r.maxCraftableTierIndex < idx;
        return `<option value="${idx}" ${this._selectedTierIdx === idx ? "selected" : ""}>Bậc ${idx + 1}: ${this._esc(tName)}${locked ? " (Chưa đủ Lò/Khống Hỏa)" : ""}</option>`;
      }).join("");

      const herbOpts = [`<option value="">Không dùng Linh Thảo (tốn đủ NL thường)</option>`]
        .concat(ownedHerbs.map(({ herb, count }) =>
          `<option value="${this._esc(herb.id)}" ${this._selectedHerbId === herb.id ? "selected" : ""}>🌿 ${this._esc(herb.name)} [${this._esc(herb.tier)}] (×${count})</option>`
        )).join("");

      const previewHtml = preview.pill ? `
        <div class="hv-alch-preview">
          <div class="hv-alch-preview-head">
            <span>Kết quả: <strong>${this._esc(preview.pill.name)}</strong> ${this._badge(preview.pill.tier)}</span>
            ${preview.upgradePill ? `<span class="hv-alch-up-hint">Vượt Phẩm → ${this._esc(preview.upgradePill.name)} (${this._esc(preview.upgradePill.tier)})</span>` : ""}
          </div>
          <div class="hv-alch-sub">${this._esc(preview.pill.desc)}</div>
          <div class="hv-alch-metrics">
            <span class="is-good">Thành Đan: <b>${Math.round(preview.successChance * 100)}%</b></span>
            <span class="is-gold">Vượt Phẩm: <b>${Math.round(preview.highGradeChance * 100)}%</b></span>
            <span class="is-bad">Nổ Lò: <b>${Math.round(preview.explodeChance * 100)}%</b></span>
          </div>
          <div class="hv-alch-cost">
            Chi phí: <b>${preview.availMats}/${preview.cost.matCount}</b> vật phẩm thường${preview.herb ? ` + 🌿 <b>1 ${this._esc(preview.herb.name)}</b>` : ""} • 💠 <b>${this._esc(this._fmtLt(preview.cost.linhThach))}</b>
          </div>
          ${!preview.canBrew && preview.blockReason ? `<div class="hv-alch-block">🔒 ${this._esc(preview.blockReason)}</div>` : ""}
          <button type="button" class="cloud-btn is-sm is-primary hv-alch-brew-btn" data-alch-brew="1" ${preview.canBrew ? "" : "disabled"}>🔥 Khởi Hỏa Luyện Đan</button>
        </div>
      ` : "";

      // Mục Đúc Lò Cực Ác
      const evilRecipes = global.ALCHEMY_SYSTEM.getEvilCraftRecipes(state);
      const evilListHtml = this._evilOpen
        ? `<div class="hv-evil-list">${evilRecipes.map((rec) => {
            const ec = rec.spec;
            const matsText = (ec.reqSpecialIds || []).map((id) => this._matName(id)).join(" + ");
            return `
              <div class="hv-evil-row">
                <div class="hv-evil-info">
                  <div>🩸 <strong>${this._esc(rec.furnace.name)}</strong> ${this._badge(rec.furnace.tier)} <small>(Tầng ${ec.minFloor}+)</small></div>
                  <div class="hv-alch-sub">Cần: ${rec.availNormal}/${ec.reqNormal} món thường + ${this._esc(matsText)} + 💠 ${this._esc(this._fmtLt(ec.linhThach))}</div>
                  <div class="hv-evil-cost">Phản phệ cực ác: -${Math.round(ec.hpCostPct * 100)}% HP • +${ec.ghostCost} Quỷ Hóa • +${ec.mutCost} Dị Hóa</div>
                </div>
                <button type="button" class="cloud-btn is-sm is-warn" data-alch-evil-craft="${this._esc(rec.furnace.id)}" ${rec.canCraft ? "" : "disabled"}>Đúc Lò</button>
              </div>
            `;
          }).join("")}</div>`
        : "";

      // Mục theo dõi giới hạn drop 2 lần Lò Thiên Phẩm+
      const limitedFurnaces = global.ALCHEMY_DATA.furnaces.filter((f) => f.isLimitedDrop);
      const capTrackerHtml = this._capTrackerOpen
        ? `<div class="hv-cap-grid">${limitedFurnaces.map((f) => {
            const cnt = global.ALCHEMY_SYSTEM.getFurnaceDropCount(f.id, state);
            const maxed = cnt >= global.ALCHEMY_SYSTEM.MAX_LIMITED_DROPS;
            return `<div class="hv-cap-cell ${maxed ? "is-maxed" : ""}">${this._badge(f.tier)} <span>${this._esc(f.name)}</span> <b>${cnt}/${global.ALCHEMY_SYSTEM.MAX_LIMITED_DROPS}</b></div>`;
          }).join("")}</div>`
        : "";

      panel.innerHTML = `
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">🔥 Lò Luyện Đan (14 Bậc) • Đan Sư Cấp ${st.level} (${st.exp}/${expReq})</div>
          <button type="button" class="collapse-toggle-btn" data-alch-toggle="1" aria-expanded="${!this._collapsed}">${this._collapsed ? "Mở rộng" : "Thu gọn"}</button>
        </div>
        <div class="collapsible-body ${this._collapsed ? "is-collapsed" : ""}">
          <div class="hv-fire-control-pill ${r.fireControl.unlocked ? "is-unlocked" : "is-locked"}" style="margin-top:8px;">
            <span>${r.fireControl.unlocked ? "🔥 Khống Hỏa Sẵn Sàng:" : "🔒 Khóa Luyện Đan (Chưa có Khống Hỏa):"}</span>
            <strong>${this._esc(r.fireControl.label)}</strong>
          </div>

          ${furnaceHtml}
          ${invFurnacesHtml}

          <div class="hv-alch-controls">
            <div class="hv-manual-filter-row">${lineBtns}</div>
            <label class="hv-alch-tier-row">
              <span>Bậc Đan mục tiêu:</span>
              <select id="alch-tier-select" class="hv-alch-select">${tierOpts}</select>
            </label>
            <label class="hv-alch-tier-row">
              <span>🌿 Linh Thảo Dẫn Dược:</span>
              <select id="alch-herb-select" class="hv-alch-select">${herbOpts}</select>
            </label>
          </div>

          ${previewHtml}

          <div class="hv-alch-subbar">
            <button type="button" class="collapse-toggle-btn" data-alch-evil-toggle="1">${this._evilOpen ? "Ẩn" : "Mở"} 🩸 Đúc Lò Cực Ác (Linh → Siêu Thoát)</button>
            <button type="button" class="collapse-toggle-btn" data-alch-cap-toggle="1">${this._capTrackerOpen ? "Ẩn" : "Xem"} 🏺 Giới Hạn Drop Thiên+ (tối đa 2 lần)</button>
          </div>
          ${evilListHtml}
          ${capTrackerHtml}
        </div>
      `;
    }
  };

  global.ALCHEMY_UI = ALCHEMY_UI;
})(typeof window !== "undefined" ? window : globalThis);
