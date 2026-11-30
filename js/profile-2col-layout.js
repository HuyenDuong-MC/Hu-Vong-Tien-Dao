(function () {
  if (window.__nvForce2ColLayoutV4) return;
  window.__nvForce2ColLayoutV4 = true;

  function norm(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function ensureGridStyle() {
    if (document.getElementById("nv-force-2col-style")) return;
    const style = document.createElement("style");
    style.id = "nv-force-2col-style";
    style.textContent = `
      .nv-grid-2col {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 6px !important;
        align-items: stretch !important;
      }
      .nv-equip-grid-2col {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 6px !important;
        align-items: stretch !important;
        margin-top: 6px !important;
        margin-bottom: 6px !important;
      }
      .nv-attr-cell {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px !important;
        padding: 6px 8px !important;
        border-radius: 9px !important;
        background: rgba(255, 255, 255, 0.03) !important;
        border: 1px solid rgba(148, 163, 184, 0.14) !important;
        min-width: 0 !important;
        font-size: 0.84rem !important;
      }
      .nv-equip-card {
        position: relative !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        gap: 4px !important;
        padding: 8px !important;
        border-radius: 10px !important;
        background: rgba(255, 255, 255, 0.04) !important;
        border: 1px solid rgba(148, 163, 184, 0.18) !important;
        min-width: 0 !important;
      }
      .nv-equip-header-row {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
        flex-wrap: nowrap !important;
      }
      .nv-equip-badges {
        display: inline-flex !important;
        align-items: center !important;
        gap: 3px !important;
        flex-wrap: wrap !important;
        min-width: 0 !important;
      }
      .nv-equip-corner-badge {
        display: inline-flex !important;
        align-items: center !important;
        padding: 1px 5px !important;
        border-radius: 5px !important;
        font-size: 0.62rem !important;
        font-weight: 700 !important;
        line-height: 1.15 !important;
        white-space: nowrap !important;
      }
      .nv-badge-kind-weapon {
        color: #fde68a !important;
        background: rgba(245, 158, 11, 0.16) !important;
        border: 1px solid rgba(251, 191, 36, 0.35) !important;
      }
      .nv-badge-kind-artifact {
        color: #c4b5fd !important;
        background: rgba(139, 92, 246, 0.16) !important;
        border: 1px solid rgba(167, 139, 250, 0.35) !important;
      }
      .nv-badge-rarity {
        color: #bae6fd !important;
        background: rgba(14, 165, 233, 0.15) !important;
        border: 1px solid rgba(56, 189, 248, 0.32) !important;
      }
      .nv-unequip-btn {
        flex-shrink: 0 !important;
        padding: 1px 6px !important;
        border-radius: 6px !important;
        font-size: 0.64rem !important;
        font-weight: 700 !important;
        line-height: 1.15 !important;
        white-space: nowrap !important;
        color: #fecaca !important;
        background: rgba(239, 68, 68, 0.16) !important;
        border: 1px solid rgba(248, 113, 113, 0.38) !important;
        cursor: pointer !important;
      }
      .nv-equip-bonus-wrap {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 3px !important;
        margin-top: 1px !important;
      }
      .nv-equip-bonus-pill {
        display: inline-flex !important;
        align-items: center !important;
        padding: 1px 5px !important;
        border-radius: 6px !important;
        font-size: 0.65rem !important;
        font-weight: 700 !important;
        line-height: 1.2 !important;
        color: #a7f3d0 !important;
        background: rgba(16, 185, 129, 0.15) !important;
        border: 1px solid rgba(52, 211, 153, 0.32) !important;
      }
      @media (max-width: 340px) {
        .nv-grid-2col,
        .nv-equip-grid-2col {
          grid-template-columns: 1fr !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function findAttrContainer() {
    const attrKeys = ["KHI HUYET", "CAN COT", "LINH LUC", "TRI TUE", "SUC MANH", "MINH TAM", "TOC DO", "MAY MAN"];
    const candidates = Array.from(document.querySelectorAll("div, ul, section"));
    return (
      candidates.find((el) => {
        if (el.classList.contains("nv-equip-grid-2col")) return false;
        const kids = Array.from(el.children);
        if (kids.length < 4) return false;
        const hits = kids.filter((k) => {
          const t = norm(k.textContent);
          return attrKeys.some((ak) => t.startsWith(ak) || t.includes(ak + " "));
        });
        return hits.length >= 4;
      }) || null
    );
  }

  function findOrCreateEquipGrid() {
    const existing = document.querySelector(".nv-equip-grid-2col");
    if (existing && existing.children.length >= 2) return existing;

    const profilePane = document.getElementById("pane-profile") || document.body;
    const allEls = Array.from(profilePane.querySelectorAll("div, section, article, li"));

    const isLeafSlotCard = (el) => {
      if (el.closest(".nv-equip-grid-2col")) return false;
      const t = norm(el.textContent);
      const hasSlotWord = t.includes("VU KHI") || t.includes("PHAP BAO");
      if (!hasSlotWord) return false;
      if (t.includes("KHO TRANG BI") || t.includes("CAN CO & TINH TRANG") || t.includes("TRANG BI DANG DUNG") || t.length > 220) {
        return false;
      }
      const nestedSlotCards = Array.from(el.querySelectorAll("div, section, article, li")).filter((sub) => {
        const st = norm(sub.textContent);
        return (st.includes("VU KHI") || st.includes("PHAP BAO")) && st.length <= 220;
      });
      return nestedSlotCards.length === 0;
    };

    const slotCards = allEls.filter(isLeafSlotCard);
    const weaponCard = slotCards.find((c) => norm(c.textContent).includes("VU KHI"));
    const artifactCard = slotCards.find((c) => norm(c.textContent).includes("PHAP BAO") && c !== weaponCard);

    if (weaponCard && artifactCard && weaponCard.parentElement) {
      const grid = document.createElement("div");
      grid.className = "nv-equip-grid-2col";
      weaponCard.parentElement.insertBefore(grid, weaponCard);
      grid.appendChild(weaponCard);
      grid.appendChild(artifactCard);
      return grid;
    }

    return null;
  }

  function getSlotKindLabel(slotKey, eqObj, rawText) {
    const k = String((eqObj && (eqObj.slot || eqObj.type || eqObj.kind)) || slotKey || "").toLowerCase();
    if (k.includes("artifact") || k.includes("phap") || norm(rawText).includes("PHAP BAO")) {
      return { text: "Pháp Bảo", cls: "nv-badge-kind-artifact" };
    }
    return { text: "Vũ Khí", cls: "nv-badge-kind-weapon" };
  }

  function getRarityLabel(eqObj) {
    if (!eqObj || typeof eqObj !== "object") return "";
    const raw = eqObj.rarity || eqObj.quality || eqObj.rank || eqObj.grade || eqObj.tier || "";
    return String(raw || "").trim();
  }

  function buildBonusPills(eqObj) {
    if (!eqObj || typeof eqObj !== "object") return [];
    const labels = (typeof GAME_DATA !== "undefined" && GAME_DATA.attrLabels) || {
      khiHuyet: "HP",
      canCot: "Căn Cốt",
      linhLuc: "Linh Lực",
      triTue: "Trí Tuệ",
      sucManh: "Sức Mạnh",
      minhTam: "Minh Tâm",
      tocDo: "Tốc Độ",
      mayMan: "May Mắn"
    };
    const out = [];
    [eqObj.stats, eqObj.statBonus, eqObj.bonuses, eqObj.attrs].forEach((src) => {
      if (!src || typeof src !== "object") return;
      Object.keys(src).forEach((k) => {
        const n = Number(src[k]);
        if (!Number.isFinite(n) || n === 0) return;
        const shortLabel = k === "khiHuyet" ? "HP" : labels[k] || k;
        out.push(`${n > 0 ? "+" : ""}${n} ${shortLabel}`);
      });
    });
    return out;
  }

  function triggerUnequip(slotKey, eqId, eqObj) {
    const state = typeof gameState !== "undefined" ? gameState : null;
    if (!state) return;

    if (typeof unequipSlot === "function") {
      unequipSlot(slotKey);
      return;
    }

    if (typeof EQUIPMENT_SYSTEM !== "undefined" && EQUIPMENT_SYSTEM && typeof EQUIPMENT_SYSTEM.unequipSlot === "function") {
      EQUIPMENT_SYSTEM.unequipSlot(slotKey);
      return;
    }

    if (state.equipped && slotKey && state.equipped[slotKey]) {
      const removedId = state.equipped[slotKey];
      state.equipped[slotKey] = null;
      if (Array.isArray(state.inventory) && removedId) {
        state.inventory.push(removedId);
      }
      if (typeof addLog === "function") {
        addLog(`Đã tháo trang bị: ${(eqObj && eqObj.name) || removedId}.`);
      }
    }
  }

  function applyProfileTwoColNow() {
    ensureGridStyle();

    const attrBox = findAttrContainer();
    if (attrBox) {
      attrBox.classList.add("nv-grid-2col");
      Array.from(attrBox.children).forEach((child) => child.classList.add("nv-attr-cell"));
    }

    const equipBox = findOrCreateEquipGrid();
    if (equipBox) {
      equipBox.classList.add("nv-equip-grid-2col");
      const state = typeof gameState !== "undefined" ? gameState : null;
      const slotKeys = ["weapon", "artifact"];
      const eqIds = state && state.equipped ? slotKeys.map((k) => state.equipped[k] || null) : [null, null];
      const list =
        typeof getEquipmentList === "function"
          ? getEquipmentList()
          : (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.equipment) && ITEM_DATA.equipment) || [];

      Array.from(equipBox.children).forEach((card, idx) => {
        card.classList.add("nv-equip-card");
        card.querySelectorAll(".nv-equip-bonus-wrap, .nv-unequip-btn, .nv-equip-header-row").forEach((el) =>
          el.remove()
        );

        const rawText = card.textContent || "";
        const txt = norm(rawText);
        const isEmpty = txt.includes("TRONG") || txt.includes("CHUA TRANG BI");

        const slotKey = txt.includes("PHAP BAO") ? "artifact" : slotKeys[idx] || "weapon";
        const eqId = state && state.equipped ? state.equipped[slotKey] || null : eqIds[idx] || null;
        const eqObj =
          !isEmpty &&
          ((eqId && typeof getEquipmentById === "function" && getEquipmentById(eqId)) ||
            (eqId && list.find((it) => it && it.id === eqId)) ||
            list.find((it) => it && it.name && txt.includes(norm(it.name))) ||
            null);

        const kindInfo = getSlotKindLabel(slotKey, eqObj, rawText);
        const rarityText = getRarityLabel(eqObj);

        const headerRow = document.createElement("div");
        headerRow.className = "nv-equip-header-row";

        const badgesWrap = document.createElement("div");
        badgesWrap.className = "nv-equip-badges";

        const kindBadge = document.createElement("span");
        kindBadge.className = `nv-equip-corner-badge ${kindInfo.cls}`;
        kindBadge.textContent = kindInfo.text;
        badgesWrap.appendChild(kindBadge);

        if (rarityText) {
          const rarityBadge = document.createElement("span");
          rarityBadge.className = "nv-equip-corner-badge nv-badge-rarity";
          rarityBadge.textContent = rarityText;
          badgesWrap.appendChild(rarityBadge);
        }

        headerRow.appendChild(badgesWrap);

        if (!isEmpty && (eqId || eqObj)) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "nv-unequip-btn";
          btn.textContent = "Tháo";
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            triggerUnequip(slotKey, eqId, eqObj);
            if (typeof render === "function") render();
            setTimeout(runLayoutSync, 20);
          });
          headerRow.appendChild(btn);
        }

        card.prepend(headerRow);

        const pills = buildBonusPills(eqObj);
        if (pills.length > 0) {
          const wrap = document.createElement("div");
          wrap.className = "nv-equip-bonus-wrap";
          wrap.innerHTML = pills.map((p) => `<span class="nv-equip-bonus-pill">${p}</span>`).join("");
          card.appendChild(wrap);
        }
      });
    }
  }

  let __nvDeathLogExpanded = true;

  function normPlain(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function findDeathLogToggleAndPanel() {
    const allEls = Array.from(document.querySelectorAll("button, div, a, span"));
    const toggleBtn =
      allEls.find((el) => {
        const t = normPlain(el.textContent);
        if (!t.includes("NHAT KI TU TRAN")) return false;
        const isClickable =
          el.tagName === "BUTTON" ||
          typeof el.onclick === "function" ||
          el.getAttribute("role") === "button" ||
          el.classList.contains("btn") ||
          t.length <= 45;
        return isClickable;
      }) || null;

    if (!toggleBtn) return { toggleBtn: null, panel: null };

    let panel = null;
    let cur = toggleBtn.nextElementSibling;
    while (cur) {
      const t = normPlain(cur.textContent);
      if (t.includes("TU VONG") || t.includes("SAT THUONG") || t.includes("RUT LUI") || cur.children.length >= 2) {
        panel = cur;
        break;
      }
      cur = cur.nextElementSibling;
    }

    if (!panel && toggleBtn.parentElement) {
      const parentKids = Array.from(toggleBtn.parentElement.children);
      const idx = parentKids.indexOf(toggleBtn);
      if (idx >= 0 && parentKids[idx + 1]) {
        panel = parentKids[idx + 1];
      }
    }

    return { toggleBtn, panel };
  }

  function applyDeathLogState() {
    const { toggleBtn, panel } = findDeathLogToggleAndPanel();
    if (!toggleBtn) return;

    toggleBtn.textContent = __nvDeathLogExpanded
      ? "Ẩn Nhật Kí Tử Trận"
      : "Xem Lại Nhật Kí Tử Trận";

    if (panel) {
      panel.style.setProperty("display", __nvDeathLogExpanded ? "" : "none", "important");
    }
  }

  function syncDeathLogVisibility() {
    const { toggleBtn } = findDeathLogToggleAndPanel();
    if (!toggleBtn) return;

    if (!toggleBtn.dataset.nvDeathBound) {
      toggleBtn.dataset.nvDeathBound = "1";
      toggleBtn.addEventListener(
        "click",
        (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") {
            ev.stopImmediatePropagation();
          }
          __nvDeathLogExpanded = !__nvDeathLogExpanded;
          applyDeathLogState();
        },
        true
      );
    }

    applyDeathLogState();
  }

  let syncTimer = null;
  function runLayoutSync() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      applyProfileTwoColNow();
      syncDeathLogVisibility();
    }, 30);
  }

  if (typeof render === "function" && !window.__nvForce2ColWrappedV4) {
    window.__nvForce2ColWrappedV4 = true;
    const origRender = render;
    render = function (...args) {
      const r = origRender.apply(this, args);
      runLayoutSync();
      return r;
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", runLayoutSync);
    } else {
      runLayoutSync();
    }

    if (typeof MutationObserver !== "undefined") {
      const observer = new MutationObserver(() => {
        runLayoutSync();
      });
      const targetRoot = document.getElementById("pane-profile") || document.body;
      if (targetRoot) {
        observer.observe(targetRoot, { childList: true, subtree: true });
      }
    }
  }
})();
