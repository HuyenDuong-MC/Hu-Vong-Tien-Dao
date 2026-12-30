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
      let lastFlamePtrMs = 0;
      let lastBeatPtrMs = 0;
      const nowMs = () => (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());

      panel.addEventListener("pointerdown", (ev) => {
        const logFn = typeof addLog === "function" ? addLog : (typeof global.addLog === "function" ? global.addLog : null);
        const renderAll = typeof render === "function" ? render : (typeof global.render === "function" ? global.render : null);
        const state = this._getState();
        if (!state || typeof global.ALCHEMY_SYSTEM === "undefined") return;

        const flameBeatBtn = ev.target.closest("[data-flame-beat]");
        if (flameBeatBtn && !flameBeatBtn.disabled && typeof global.FLAMES_SYSTEM !== "undefined") {
          lastFlamePtrMs = nowMs();
          ev.preventDefault();
          ev.stopPropagation();
          global.FLAMES_SYSTEM.attemptBeat(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const alchBeatBtn = ev.target.closest("[data-alch-beat-hit]");
        if (alchBeatBtn && !alchBeatBtn.disabled && typeof global.DIFFICULTY_SYSTEM !== "undefined") {
          lastBeatPtrMs = nowMs();
          ev.preventDefault();
          ev.stopPropagation();
          global.DIFFICULTY_SYSTEM.attemptAlchemyBeat(state, logFn);
        }
      });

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
        const eqFlameBtn = ev.target.closest("[data-alch-equip-flame]");
        if (eqFlameBtn && !eqFlameBtn.disabled && typeof global.FLAMES_SYSTEM !== "undefined") {
          global.FLAMES_SYSTEM.equipFlame(eqFlameBtn.dataset.alchEquipFlame, state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-alch-unequip-flame]") && typeof global.FLAMES_SYSTEM !== "undefined") {
          global.FLAMES_SYSTEM.unequipFlame(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const startMgBtn = ev.target.closest("[data-flame-start-mg]");
        if (startMgBtn && !startMgBtn.disabled && typeof global.FLAMES_SYSTEM !== "undefined") {
          global.FLAMES_SYSTEM.startMinigame(startMgBtn.dataset.flameStartMg || null, state, logFn);
          this.render(state);
          if (typeof requestAnimationFrame === "function") {
            requestAnimationFrame(() => {
              const box = panel.querySelector(".hv-flame-mg-box");
              if (box && typeof box.scrollIntoView === "function") box.scrollIntoView({ behavior: "smooth", block: "center" });
            });
          }
          return;
        }
        if (ev.target.closest("[data-flame-beat]") && typeof global.FLAMES_SYSTEM !== "undefined") {
          if (nowMs() - lastFlamePtrMs < 400) return;
          global.FLAMES_SYSTEM.attemptBeat(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-flame-cancel]") && typeof global.FLAMES_SYSTEM !== "undefined") {
          global.FLAMES_SYSTEM.cancelMinigame(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-flame-dismiss]") && typeof global.FLAMES_SYSTEM !== "undefined") {
          global.FLAMES_SYSTEM.dismissEncounter(state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        const repairBtn = ev.target.closest("[data-alch-repair]");
        if (repairBtn && !repairBtn.disabled && typeof global.DIFFICULTY_SYSTEM !== "undefined") {
          global.DIFFICULTY_SYSTEM.repairFurnace(repairBtn.dataset.alchRepair, state, logFn);
          if (renderAll) renderAll();
          else this.render(state);
          return;
        }
        if (ev.target.closest("[data-alch-beat-hit]") && typeof global.DIFFICULTY_SYSTEM !== "undefined") {
          if (nowMs() - lastBeatPtrMs < 400) return;
          global.DIFFICULTY_SYSTEM.attemptAlchemyBeat(state, logFn);
          return;
        }
        const brewBtn = ev.target.closest("[data-alch-brew]");
        if (brewBtn && !brewBtn.disabled) {
          if (
            this._selectedTierIdx >= 5 &&
            typeof global.DIFFICULTY_SYSTEM !== "undefined" &&
            typeof global.DIFFICULTY_SYSTEM.startAlchemyBeat === "function" &&
            !global.DIFFICULTY_SYSTEM.getAlchemyBeatState().active
          ) {
            const lineK = this._selectedLine;
            const tierI = this._selectedTierIdx;
            const herbI = this._selectedHerbId || null;
            global.DIFFICULTY_SYSTEM.startAlchemyBeat(state, {
              lineKey: lineK,
              tierIdx: tierI,
              herbId: herbI,
              logFn,
              onUpdate: (bs) => {
                const cur = document.querySelector("#nv-alchemy-panel .hv-alch-beat-cursor");
                const tmr = document.querySelector("#nv-alchemy-panel .hv-alch-beat-timer");
                if (cur && bs) cur.style.left = `${(bs.cursor * 100).toFixed(1)}%`;
                if (tmr && bs) tmr.textContent = `${bs.remaining.toFixed(1)}s`;
              },
              onFinish: (beatRes) => {
                global.ALCHEMY_SYSTEM.brewPill(state, lineK, tierI, logFn, herbI, beatRes);
                if (renderAll) renderAll();
                else this.render(state);
              }
            });
            this.render(state);
            if (typeof requestAnimationFrame === "function") {
              requestAnimationFrame(() => {
                const box = panel.querySelector(".hv-alch-beat-box");
                if (box && typeof box.scrollIntoView === "function") box.scrollIntoView({ behavior: "smooth", block: "center" });
              });
            }
            return;
          }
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

    _flameIcon(flameId, size = 28) {
      if (typeof global.ASSET_MANIFEST !== "undefined" && typeof global.ASSET_MANIFEST.renderIconHtml === "function") {
        return global.ASSET_MANIFEST.renderIconHtml("flames", flameId, { size });
      }
      return `<span class="hv-asset-thumb" style="width:${size}px;height:${size}px;">🔥</span>`;
    },

    _fmtFlameStats(flame) {
      if (!flame) return "";
      const parts = [];
      if (flame.qualityBonus > 0) parts.push(`+${Math.round(flame.qualityBonus * 100)}% Đan Văn/Chất Lượng`);
      if (flame.burnRiskReduction > 0) parts.push(`-${Math.round(flame.burnRiskReduction * 100)}% Nổ Lò`);
      if (flame.tribulationMult > 1) parts.push(`+${Math.round((flame.tribulationMult - 1) * 100)}% lực Đan Lôi`);
      const tc = [];
      if (flame.taintCost?.ghost > 0) tc.push(`+${flame.taintCost.ghost} Quỷ Hóa`);
      if (flame.taintCost?.mut > 0) tc.push(`+${flame.taintCost.mut} Dị Hóa`);
      if (tc.length) parts.push(`Đan uống ${tc.join(" & ")}`);
      return parts.join(" • ");
    },

    _renderFlamesBlock(state, r) {
      if (typeof global.FLAMES_SYSTEM === "undefined" || typeof global.FLAMES_DATA === "undefined") return "";
      const mg = global.FLAMES_SYSTEM.getMinigameState();
      const pending = state.pendingFlameEncounter || null;
      const pendingFlame = pending ? global.FLAMES_DATA.getById(pending.flameId) : null;

      let encounterHtml = "";
      if (mg && mg.active) {
        const sweetLeft = (mg.sweetStart * 100).toFixed(2);
        const sweetW = (mg.sweetWidth * 100).toFixed(2);
        const curLeft = (mg.pos * 100).toFixed(2);
        encounterHtml = `
          <div class="hv-flame-mg-box">
            <div class="hv-flame-mg-head">
              <div class="hv-flame-title-row">
                ${this._flameIcon(mg.flameId, 30)}
                <div>
                  <div><strong>◈ Đang Chịu Nhiệt Thu Phục: ${this._esc(mg.flameName)}</strong> ${this._badge(mg.flameTier)}</div>
                  <div class="hv-alch-sub">Nhịp chuẩn: <b>${mg.hits}/${mg.beatsRequired}</b> • Hụt nhịp: <b style="color:#c27874;">${mg.misses}/${mg.maxMisses}</b> (hụt sẽ trừ HP &amp; tổn thương Ngũ Tạng)</div>
                </div>
              </div>
            </div>
            <div class="hv-flame-mg-track" aria-label="Thanh chịu nhiệt Dị Hỏa">
              <div id="hv-flame-mg-sweet" class="hv-flame-mg-sweet" style="left:${sweetLeft}%;width:${sweetW}%;"></div>
              <div id="hv-flame-mg-cursor" class="hv-flame-mg-cursor" style="left:${curLeft}%;"></div>
            </div>
            <div class="hv-alch-sub" style="margin-top:6px;">${this._esc(mg.lastMsg)}</div>
            <div class="hv-flame-mg-actions">
              <button type="button" class="cloud-btn is-sm is-primary" data-flame-beat="1" ${state.isDead ? "disabled" : ""}>◈ Áp Chế Nhịp Hỏa</button>
              <button type="button" class="collapse-toggle-btn" data-flame-cancel="1">Tạm Dừng</button>
            </div>
          </div>
        `;
      } else if (pendingFlame) {
        encounterHtml = `
          <div class="hv-flame-encounter">
            <div class="hv-flame-title-row">
              ${this._flameIcon(pendingFlame.id, 32)}
              <div>
                <div><strong>🔥 Kỳ Ngộ Dị Hỏa: ${this._esc(pendingFlame.name)}</strong> ${this._badge(pendingFlame.tier)}</div>
                <div class="hv-alch-sub">Nguồn: ${this._esc(pending.source || pendingFlame.source)} • ${this._esc(this._fmtFlameStats(pendingFlame))}</div>
              </div>
            </div>
            <div class="hv-flame-mg-actions">
              <button type="button" class="cloud-btn is-sm is-primary" data-flame-start-mg="${this._esc(pendingFlame.id)}" ${state.isDead ? "disabled" : ""}>🔥 Chịu Nhiệt Thu Phục</button>
              <button type="button" class="collapse-toggle-btn" data-flame-dismiss="1">Bỏ Qua</button>
            </div>
          </div>
        `;
      }

      const activeFlameHtml = r.activeFlame
        ? `
          <div class="hv-flame-active">
            <div class="hv-flame-title-row">
              ${this._flameIcon(r.activeFlame.id, 30)}
              <div>
                <div>🔥 Hỏa Chủng đang gắn: <strong>${this._esc(r.activeFlame.name)}</strong> ${this._badge(r.activeFlame.tier)}</div>
                <div class="hv-alch-sub">${this._esc(this._fmtFlameStats(r.activeFlame))}</div>
              </div>
            </div>
            <button type="button" class="nv-unequip-btn" data-alch-unequip-flame="1" ${state.isDead ? "disabled" : ""}>Tháo Hỏa Chủng</button>
          </div>
        `
        : `<div class="hv-flame-empty">🔥 Chưa gắn Hỏa Chủng (Lò dùng phàm hỏa) — thu phục Dị Hỏa qua Boss / Kỳ Ngộ Tầng 5+.</div>`;

      const unequippedFlames = (r.ownedFlames || []).filter((f) => !r.activeFlame || f.id !== r.activeFlame.id);
      const ownedListHtml = unequippedFlames.length
        ? `
          <div class="hv-flame-list">
            ${unequippedFlames.map((f) => `
              <div class="hv-flame-row">
                <div class="hv-flame-title-row">
                  ${this._flameIcon(f.id, 24)}
                  <div>
                    <div><strong>${this._esc(f.name)}</strong> ${this._badge(f.tier)}</div>
                    <div class="hv-alch-sub">${this._esc(this._fmtFlameStats(f))}</div>
                  </div>
                </div>
                <button type="button" class="choice-chip" data-alch-equip-flame="${this._esc(f.id)}" ${state.isDead ? "disabled" : ""}>Gắn vào Lò</button>
              </div>
            `).join("")}
          </div>
        `
        : "";

      return `
        <div class="hv-flame-section">
          ${encounterHtml}
          ${activeFlameHtml}
          ${ownedListHtml}
        </div>
      `;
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
      const capInfo = typeof global.ALCHEMY_SYSTEM.getFurnaceCapInfo === "function"
        ? global.ALCHEMY_SYSTEM.getFurnaceCapInfo(state)
        : null;
      const unlockOf = (f) => (typeof global.ALCHEMY_SYSTEM.getFurnaceUnlockInfo === "function"
        ? global.ALCHEMY_SYSTEM.getFurnaceUnlockInfo(f, state)
        : { tierIndex: f.tierIndex, gradeNumber: f.tierIndex + 1, tierName: f.tier, unlockRealmName: "Tầng 1", overCap: false, lockReason: "" });

      // Dòng Trần Phẩm Lò hiện tại ở đầu giao diện Lò Luyện Đan
      const capBannerHtml = capInfo
        ? `
          <div class="hv-furnace-cap-banner">
            <span>🏛️ Trần Lò hiện tại: <strong>Phẩm ${this._esc(capInfo.maxGradeName)} (Bậc ${capInfo.maxGradeNumber})</strong></span>
            <small>Cảnh giới: ${this._esc(capInfo.currentRealmName)}</small>
          </div>
        `
        : "";

      // Lò đang đặt trên Đan Đài
      const activeUnlock = r.furnace ? unlockOf(r.furnace) : null;
      const activeWear = (r.furnace && typeof global.DIFFICULTY_SYSTEM !== "undefined" && typeof global.DIFFICULTY_SYSTEM.getFurnaceWear === "function")
        ? global.DIFFICULTY_SYSTEM.getFurnaceWear(state, r.furnace.id)
        : 0;
      const repairCost = (r.furnace && activeWear > 0 && typeof global.DIFFICULTY_SYSTEM !== "undefined")
        ? global.DIFFICULTY_SYSTEM.getFurnaceRepairCost(r.furnace.id)
        : null;
      const renderAlchIcon = (id, meta) => (
        typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
          ? global.HV_ICON_REGISTRY.renderIcon(id, meta)
          : ""
      );
      const furnaceHtml = r.furnace
        ? `
          <div class="hv-furnace-active hv-furnace-card ${activeUnlock.overCap ? "is-over-cap" : ""}">
            ${activeUnlock.overCap ? `<span class="hv-furnace-lock-badge" title="${this._esc(activeUnlock.lockReason)}">🔒</span>` : ""}
            <div class="hv-icon-row">
              ${renderAlchIcon(r.furnace.id, { size: 40, rarity: r.furnace.tier, alt: r.furnace.name })}
              <div class="hv-icon-row__body">
                <div><strong>${this._esc(r.furnace.name)}</strong> ${this._badge(r.furnace.tier)} <span class="hv-furnace-grade-tag">Phẩm ${this._esc(r.furnace.tier)} · Bậc ${activeUnlock.gradeNumber}</span>${activeWear > 0 ? ` <span class="hv-rar-tag" style="color:#fca5a5;border-color:#ef4444;">Nứt ${activeWear}%</span>` : ""}</div>
                <div class="hv-furnace-req ${activeUnlock.overCap ? "is-over-cap" : ""}">Yêu cầu: ${this._esc(activeUnlock.unlockRealmName)}${activeUnlock.overCap ? " (Vượt trần hiện tại)" : ""}</div>
                <div class="hv-alch-sub">Tối đa bậc Đan: <strong>Phẩm ${this._esc(tiers[r.maxCraftableTierIndex])} · Bậc ${r.maxCraftableTierIndex + 1}</strong> (Lò: ${this._esc(tiers[r.furnace.maxPillTierIndex])} + Khống Hỏa: +${r.fireControl.alchemyTierBonus}) • +${Math.round(r.furnace.successBonus * 100)}% Thành Đan • -${Math.round(r.furnace.explodeReduce * 100)}% Nổ Lò</div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${activeWear > 0 && repairCost ? `<button type="button" class="choice-chip" data-alch-repair="${this._esc(r.furnace.id)}" ${state.isDead ? "disabled" : ""}>🔧 Sửa Lò (${repairCost.normalMats} NL + ${repairCost.linhThach} Hạ)</button>` : ""}
              <button type="button" class="nv-unequip-btn" data-alch-unequip-furnace="1" ${state.isDead ? "disabled" : ""}>Thu về Kho</button>
            </div>
          </div>
        `
        : `<div class="hv-furnace-empty">🏺 Chưa đặt Lò Luyện Đan — mua ở <strong>Thương Hội NPC</strong> (Phàm → Thượng, tỷ lệ hiếm Linh Phẩm) hoặc săn Boss T4+.</div>`;

      const invFurnacesHtml = r.ownedFurnaces.length
        ? `
          <div class="hv-furnace-inv-list">
            ${r.ownedFurnaces.map(({ furnace, count }) => {
              const u = unlockOf(furnace);
              return `
                <div class="hv-furnace-inv-row hv-furnace-card ${u.overCap ? "is-over-cap" : ""}">
                  ${u.overCap ? `<span class="hv-furnace-lock-badge" title="${this._esc(u.lockReason)}">🔒</span>` : ""}
                  <div class="hv-furnace-inv-meta hv-icon-row">
                    ${renderAlchIcon(furnace.id, { size: 36, rarity: furnace.tier, alt: furnace.name })}
                    <div class="hv-icon-row__body">
                      <div><strong>${this._esc(furnace.name)}</strong> ${this._badge(furnace.tier)} <span class="hv-furnace-grade-tag">Phẩm ${this._esc(furnace.tier)} · Bậc ${u.gradeNumber}</span> <b>×${count}</b></div>
                      <div class="hv-furnace-req ${u.overCap ? "is-over-cap" : ""}">Yêu cầu: ${this._esc(u.unlockRealmName)}${u.overCap ? " • Vượt trần" : ""}</div>
                    </div>
                  </div>
                  <button type="button" class="choice-chip ${u.overCap ? "is-over-cap-btn" : ""}" data-alch-equip-furnace="${this._esc(furnace.id)}" ${state.isDead ? "disabled" : ""}>${u.overCap ? "🔒 Đặt lên Đài" : "Đặt lên Đài"}</button>
                </div>
              `;
            }).join("")}
          </div>
        `
        : "";

      const flamesHtml = this._renderFlamesBlock(state, r);

      const lineBtns = [
        { key: "tuVi", label: "✨ Tu Vi Đan" },
        { key: "hoMenh", label: "❤️ Hộ Mệnh Đan" },
        { key: "tinhHon", label: "✦ Tịnh Hồn Đan" }
      ].map((ln) => `<button type="button" class="choice-chip ${this._selectedLine === ln.key ? "is-selected" : ""}" data-alch-line="${ln.key}">${ln.label}</button>`).join("");

      const tierOpts = tiers.map((tName, idx) => {
        const locked = r.maxCraftableTierIndex < idx;
        return `<option value="${idx}" ${this._selectedTierIdx === idx ? "selected" : ""}>Phẩm ${this._esc(tName)} · Bậc ${idx + 1}${locked ? " (Chưa đủ Lò/Khống Hỏa)" : ""}</option>`;
      }).join("");

      const herbOpts = [`<option value="">Không dùng Linh Thảo (tốn đủ NL thường)</option>`]
        .concat(ownedHerbs.map(({ herb, count }) =>
          `<option value="${this._esc(herb.id)}" ${this._selectedHerbId === herb.id ? "selected" : ""}>🌿 ${this._esc(herb.name)} [${this._esc(herb.tier)}] (×${count})</option>`
        )).join("");

      const flameTaintParts = [];
      if (preview.taintCost?.ghost > 0) flameTaintParts.push(`+${preview.taintCost.ghost} Quỷ Hóa`);
      if (preview.taintCost?.mut > 0) flameTaintParts.push(`+${preview.taintCost.mut} Dị Hóa`);

      const beatSt = (typeof global.DIFFICULTY_SYSTEM !== "undefined" && typeof global.DIFFICULTY_SYSTEM.getAlchemyBeatState === "function")
        ? global.DIFFICULTY_SYSTEM.getAlchemyBeatState()
        : { active: false };
      const beatHtml = beatSt.active
        ? `
          <div class="hv-alch-beat-box">
            <div class="hv-alch-beat-head">
              <strong>◈ NHỊP ĐIỀU HỎA (Địa+): Canh vùng ổn định!</strong>
              <span class="hv-alch-beat-timer">${beatSt.remaining.toFixed(1)}s</span>
            </div>
            <div class="hv-alch-beat-track">
              <div class="hv-alch-beat-zone" style="left:${beatSt.zoneStart * 100}%;width:${(beatSt.zoneEnd - beatSt.zoneStart) * 100}%"></div>
              <div class="hv-alch-beat-cursor" style="left:${(beatSt.cursor * 100).toFixed(1)}%"></div>
            </div>
            <button type="button" class="hv-alch-beat-btn" data-alch-beat-hit="1">◈ ĐIỀU HỎA NGAY (-50% Đan Độc · +15% Đan Văn)</button>
          </div>
        `
        : "";

      const previewHtml = preview.pill ? `
        <div class="hv-alch-preview">
          <div class="hv-alch-preview-head hv-icon-row">
            ${renderAlchIcon(preview.pill.id, { size: 38, rarity: preview.pill.tier, alt: preview.pill.name })}
            <div class="hv-icon-row__body">
              <span>Kết quả: <strong>${this._esc(preview.pill.name)}</strong> ${this._badge(preview.pill.tier)} <span class="hv-furnace-grade-tag">Phẩm ${this._esc(preview.pill.tier)} · Bậc ${preview.pill.tierIndex + 1}</span></span>
              ${preview.upgradePill ? `<span class="hv-alch-up-hint">Vượt Phẩm → ${this._esc(preview.upgradePill.name)} (Phẩm ${this._esc(preview.upgradePill.tier)} · Bậc ${preview.upgradePill.tierIndex + 1})</span>` : ""}
            </div>
          </div>
          <div class="hv-alch-sub">${this._esc(preview.pill.desc)}</div>
          <div class="hv-alch-metrics">
            <span class="is-good">Thành Đan: <b>${Math.round(preview.successChance * 100)}%</b></span>
            <span class="is-gold">Đan Văn / Vượt Phẩm: <b>${Math.round(preview.highGradeChance * 100)}%</b></span>
            <span class="is-bad">Nổ Lò: <b>${Math.round(preview.explodeChance * 100)}%</b></span>
            ${preview.danLoiChance > 0 ? `<span class="is-lightning">⚡ Đan Lôi: <b>${Math.round(preview.danLoiChance * 100)}% (×${preview.tribulationMult.toFixed(2)})</b></span>` : ""}
          </div>
          ${preview.activeFlame ? `<div class="hv-alch-flame-note">🔥 Dẫn hỏa: <strong>${this._esc(preview.activeFlame.name)}</strong>${flameTaintParts.length ? ` • Đan uống sẽ vương <b>${this._esc(flameTaintParts.join(" & "))}</b>` : ""}</div>` : ""}
          <div class="hv-alch-cost">
            Chi phí: <b>${preview.availMats}/${preview.cost.matCount}</b> vật phẩm thường${preview.herb ? ` + 🌿 <b>1 ${this._esc(preview.herb.name)}</b>` : ""} • 💠 <b>${this._esc(this._fmtLt(preview.cost.linhThach))}</b>
          </div>
          ${!preview.canBrew && preview.blockReason ? `<div class="hv-alch-block">🔒 ${this._esc(preview.blockReason)}</div>` : ""}
          ${beatHtml || `<button type="button" class="cloud-btn is-sm is-primary hv-alch-brew-btn" data-alch-brew="1" ${preview.canBrew ? "" : "disabled"}>🔥 ${preview.needsFireBeat ? "Khởi Hỏa + Điều Hỏa (Địa+)" : "Khởi Hỏa Luyện Đan"}</button>`}
        </div>
      ` : "";

      // Mục Đúc Lò Cực Ác (kèm Phẩm · Bậc, Yêu cầu cảnh giới & sourceHint dưới từng nguyên liệu)
      const invArr = Array.isArray(state.inventory) ? state.inventory : [];
      const evilRecipes = global.ALCHEMY_SYSTEM.getEvilCraftRecipes(state);
      const evilListHtml = this._evilOpen
        ? `<div class="hv-evil-list">${evilRecipes.map((rec) => {
            const ec = rec.spec;
            const u = unlockOf(rec.furnace);
            const matItemsHtml = (ec.reqSpecialIds || []).map((id) => {
              const hasIt = invArr.includes(id);
              const matInfo = typeof global.ALCHEMY_DATA.getFurnaceMaterialInfo === "function"
                ? global.ALCHEMY_DATA.getFurnaceMaterialInfo(id)
                : null;
              const hint = matInfo?.sourceHint || "";
              return `
                <div class="hv-evil-mat-item ${hasIt ? "is-have" : "is-miss"}">
                  <div class="hv-evil-mat-name">${hasIt ? "✓" : "•"} <strong>${this._esc(this._matName(id))}</strong> (${hasIt ? "1/1" : "0/1"})</div>
                  ${hint ? `<div class="hv-evil-mat-hint">Nguồn: ${this._esc(hint)}</div>` : ""}
                </div>
              `;
            }).join("");
            return `
              <div class="hv-evil-row hv-furnace-card ${u.overCap ? "is-over-cap" : ""}">
                ${u.overCap ? `<span class="hv-furnace-lock-badge" title="${this._esc(u.lockReason)}">🔒</span>` : ""}
                <div class="hv-evil-info">
                  <div>◆ <strong>${this._esc(rec.furnace.name)}</strong> ${this._badge(rec.furnace.tier)} <span class="hv-furnace-grade-tag">Phẩm ${this._esc(rec.furnace.tier)} · Bậc ${u.gradeNumber}</span></div>
                  <div class="hv-furnace-req ${u.overCap ? "is-over-cap" : ""}">Yêu cầu trang bị: ${this._esc(u.unlockRealmName)} • Chế từ Tầng ${ec.minFloor}+</div>
                  <div class="hv-alch-sub">Cần: ${rec.availNormal}/${ec.reqNormal} món thường + 💠 ${this._esc(this._fmtLt(ec.linhThach))}</div>
                  <div class="hv-evil-mat-list">${matItemsHtml}</div>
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
            return `<div class="hv-cap-cell ${maxed ? "is-maxed" : ""}">${this._badge(f.tier)} <span>${this._esc(f.name)} (Bậc ${f.tierIndex + 1})</span> <b>${cnt}/${global.ALCHEMY_SYSTEM.MAX_LIMITED_DROPS}</b></div>`;
          }).join("")}</div>`
        : "";

      panel.innerHTML = `
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">🔥 Lò Luyện Đan (14 Bậc) • Đan Sư Cấp ${st.level} (${st.exp}/${expReq})</div>
          <button type="button" class="collapse-toggle-btn" data-alch-toggle="1" aria-expanded="${!this._collapsed}">${this._collapsed ? "Mở rộng" : "Thu gọn"}</button>
        </div>
        <div class="collapsible-body ${this._collapsed ? "is-collapsed" : ""}">
          ${capBannerHtml}
          <div class="hv-fire-control-pill ${r.fireControl.unlocked ? "is-unlocked" : "is-locked"}" style="margin-top:6px;">
            <span>${r.fireControl.unlocked ? "🔥 Khống Hỏa Sẵn Sàng:" : "🔒 Khóa Luyện Đan (Chưa có Khống Hỏa):"}</span>
            <strong>${this._esc(r.fireControl.label)}</strong>
          </div>

          ${furnaceHtml}
          ${invFurnacesHtml}
          ${flamesHtml}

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
            <button type="button" class="collapse-toggle-btn" data-alch-evil-toggle="1">${this._evilOpen ? "Ẩn" : "Mở"} ◆ Đúc Lò Cực Ác (Linh → Siêu Thoát)</button>
            <button type="button" class="collapse-toggle-btn" data-alch-cap-toggle="1">${this._capTrackerOpen ? "Ẩn" : "Xem"} 🏺 Giới Hạn Drop Thiên+ (tối đa 2 lần)</button>
          </div>
          ${evilListHtml}
          ${capTrackerHtml}
        </div>
      `;

      // Gắn lại DOM con trỏ minigame chịu nhiệt nếu đang hoạt động
      if (typeof global.FLAMES_SYSTEM !== "undefined" && typeof global.FLAMES_SYSTEM.attachDom === "function") {
        const curEl = panel.querySelector("#hv-flame-mg-cursor");
        const swEl = panel.querySelector("#hv-flame-mg-sweet");
        global.FLAMES_SYSTEM.attachDom(curEl, swEl);
      }
    }
  };

  global.ALCHEMY_UI = ALCHEMY_UI;
})(typeof window !== "undefined" ? window : globalThis);
