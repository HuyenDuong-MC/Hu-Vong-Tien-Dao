/*
 * js/ui-rework-v3.js — Bộ Điều Khiển Rework UI (Lô 6C: Single-Shell Hub)
 * - Giữ sub-tab gọn cho Động Phủ (Lò Luyện Đan | Vườn Cũ khi còn cây | Chế Đồ)
 * - Giữ mức Ambient Corruption theo Quỷ/Dị Hóa
 */
(function (global) {
  "use strict";

  const UI_REWORK_V3 = {
    _dongPhuSubTab: "alchemy",   // alchemy | garden | craft

    _getState() {
      if (typeof gameState !== "undefined" && gameState) return gameState;
      return global.gameState || null;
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

    sync(stateArg) {
      const state = stateArg || this._getState();
      this._syncAmbientCorruption(state);
      this._syncDongPhuSubTabs(state);
    }
  };

  global.UI_REWORK_V3 = UI_REWORK_V3;

  if (typeof document !== "undefined") {
    const boot = () => UI_REWORK_V3.sync();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else setTimeout(boot, 0);
  }
})(typeof window !== "undefined" ? window : globalThis);
