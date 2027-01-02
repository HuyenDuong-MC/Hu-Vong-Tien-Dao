(function () {
  if (window.__nvForce2ColLayoutV8) return;
  window.__nvForce2ColLayoutV8 = true;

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
        gap: 5px !important;
        padding: 5px 7px !important;
        border-radius: 9px !important;
        background: rgba(255, 255, 255, 0.03) !important;
        border: 1px solid rgba(148, 163, 184, 0.14) !important;
        min-width: 0 !important;
        font-size: 0.78rem !important;
        overflow: hidden !important;
      }
      .nv-attr-cell > span {
        min-width: 0 !important;
        line-height: 1.2 !important;
        overflow-wrap: break-word !important;
      }
      .nv-attr-cell > strong {
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }
      #attr-list .nv-attr-cell {
        flex-direction: column !important;
        align-items: stretch !important;
        justify-content: flex-start !important;
        gap: 6px !important;
        overflow: visible !important;
      }
      #attr-list .nv-attr-cell > span:first-child {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: baseline !important;
        gap: 2px 4px !important;
        width: 100% !important;
      }
      #attr-list .nv-attr-cell > span:last-child {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        width: 100% !important;
      }
      #attr-list .nv-attr-cell > span:last-child .attr-step-btn {
        flex: 1 1 0 !important;
        min-width: 34px !important;
        min-height: 34px !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 4px 6px !important;
        margin: 0 !important;
      }
      @media (orientation: landscape) {
        #attr-list .nv-attr-cell {
          flex-direction: row !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 6px !important;
          overflow: visible !important;
        }
        #attr-list .nv-attr-cell > span:first-child {
          flex: 1 1 auto !important;
          width: auto !important;
          min-width: 0 !important;
        }
        #attr-list .nv-attr-cell > span:last-child {
          flex: 0 0 auto !important;
          width: auto !important;
          gap: 4px !important;
        }
        #attr-list .nv-attr-cell > span:last-child .attr-step-btn {
          flex: 0 0 auto !important;
          min-width: 34px !important;
          min-height: 34px !important;
        }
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
        cursor: pointer !important;
        transition: border-color 0.15s ease, background 0.15s ease !important;
      }
      .nv-equip-card:hover,
      .nv-equip-card.is-picker-open {
        border-color: rgba(56, 189, 248, 0.55) !important;
        background: rgba(56, 189, 248, 0.07) !important;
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
      .nv-badge-origin {
        color: #f1f5f9 !important;
        background: rgba(71, 85, 105, 0.62) !important;
        border: 1px solid rgba(203, 213, 225, 0.5) !important;
        max-width: 100% !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
        line-height: 1.25 !important;
        flex-basis: 100% !important;
      }
      .item-rarity-badge,
      .loot-rarity-badge {
        display: inline-flex !important;
        align-items: center !important;
        padding: 1px 5px !important;
        border: 1px solid transparent !important;
        border-radius: 5px !important;
        font-size: 0.68rem !important;
        font-weight: 700 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
      }
      .item-origin-tag {
        display: inline-flex !important;
        align-items: flex-start !important;
        max-width: 100% !important;
        padding: 2px 6px !important;
        border: 1px solid rgba(203, 213, 225, 0.34) !important;
        border-radius: 5px !important;
        color: #e2e8f0 !important;
        background: rgba(71, 85, 105, 0.38) !important;
        font-size: 0.72rem !important;
        line-height: 1.3 !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
      }
      .rarity-cap-notice {
        display: inline-flex !important;
        align-items: center !important;
        max-width: 100% !important;
        margin-top: 2px !important;
        padding: 2px 6px !important;
        border: 1px solid rgba(253, 230, 138, 0.62) !important;
        border-radius: 5px !important;
        color: #fff7cc !important;
        background: rgba(133, 77, 14, 0.5) !important;
        font-size: 0.7rem !important;
        font-weight: 700 !important;
        line-height: 1.25 !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
      }
      .nv-rarity-band-ground {
        color: #dcfce7 !important;
        background: rgba(21, 128, 61, 0.4) !important;
        border-color: rgba(134, 239, 172, 0.72) !important;
      }
      .nv-rarity-band-spirit {
        color: #e0f2fe !important;
        background: rgba(3, 105, 161, 0.48) !important;
        border-color: rgba(125, 211, 252, 0.76) !important;
      }
      .nv-rarity-band-celestial {
        color: #fff7cc !important;
        background: rgba(146, 64, 14, 0.5) !important;
        border-color: rgba(253, 224, 71, 0.8) !important;
      }
      .nv-slot-pick-meta,
      .equip-item-meta {
        display: flex !important;
        align-items: center !important;
        flex-wrap: wrap !important;
        gap: 4px !important;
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
      .nv-slot-picker-box {
        grid-column: 1 / -1 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        padding: 8px !important;
        border-radius: 10px !important;
        background: rgba(15, 23, 42, 0.96) !important;
        border: 1px solid rgba(56, 189, 248, 0.45) !important;
      }
      .nv-slot-picker-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        font-size: 0.72rem !important;
        font-weight: 700 !important;
        color: #e2e8f0 !important;
      }
      .nv-slot-picker-close {
        flex-shrink: 0 !important;
        padding: 2px 7px !important;
        border-radius: 6px !important;
        font-size: 0.66rem !important;
        color: #cbd5e1 !important;
        background: rgba(148, 163, 184, 0.18) !important;
        border: 1px solid rgba(148, 163, 184, 0.32) !important;
        cursor: pointer !important;
      }
      .nv-slot-picker-list {
        display: flex !important;
        flex-direction: column !important;
        gap: 5px !important;
      }
      .nv-slot-pick-row {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        padding: 7px 9px !important;
        border-radius: 8px !important;
        background: rgba(255, 255, 255, 0.05) !important;
        border: 1px solid rgba(148, 163, 184, 0.22) !important;
        min-width: 0 !important;
      }
      .nv-slot-pick-row:hover {
        border-color: rgba(52, 211, 153, 0.52) !important;
        background: rgba(16, 185, 129, 0.1) !important;
      }
      .nv-slot-pick-info {
        display: flex !important;
        flex-direction: column !important;
        gap: 2px !important;
        min-width: 0 !important;
        flex: 1 1 auto !important;
      }
      .nv-slot-pick-name {
        font-size: 0.76rem !important;
        font-weight: 700 !important;
        line-height: 1.25 !important;
        color: #f8fafc !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
      }
      .nv-slot-pick-stats {
        font-size: 0.68rem !important;
        line-height: 1.25 !important;
        color: #a7f3d0 !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
      }
      .nv-slot-pick-action {
        flex-shrink: 0 !important;
        min-width: 0 !important;
        max-width: 110px !important;
        padding: 4px 8px !important;
        border-radius: 6px !important;
        font-size: 0.68rem !important;
        font-weight: 700 !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
        color: #ecfdf5 !important;
        background: rgba(16, 185, 129, 0.24) !important;
        border: 1px solid rgba(52, 211, 153, 0.48) !important;
        cursor: pointer !important;
      }
      .nv-slot-pick-action:hover {
        background: rgba(16, 185, 129, 0.38) !important;
      }
      .nv-slot-picker-empty {
        font-size: 0.72rem !important;
        color: #94a3b8 !important;
        padding: 2px 0 !important;
      }
      .nv-hide-dup-unequip {
        display: none !important;
      }
      @media (max-width: 340px) {
        .nv-equip-grid-2col {
          grid-template-columns: 1fr !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  let activePickerSlot = null;

  function hideDuplicateLegacyUnequipButtons() {
    const profilePane = document.getElementById("pane-profile");
    if (!profilePane) return;
    const btns = Array.from(profilePane.querySelectorAll("button"));
    btns.forEach((btn) => {
      if (btn.classList.contains("nv-unequip-btn") || btn.closest(".nv-slot-picker-box")) return;
      const t = norm(btn.textContent);
      if (t === "THAO VU KHI" || t === "THAO PHAP BAO") {
        btn.classList.add("nv-hide-dup-unequip");
      }
    });
  }

  function findAttrContainer() {
    return (
      document.querySelector("#profile-stats-box .profile-stat-grid") ||
      document.querySelector("#pane-profile .profile-stat-grid") ||
      document.querySelector("#attr-list") ||
      null
    );
  }

  function findOrCreateEquipGrid() {
    const existing = document.querySelector(".nv-equip-grid-2col");
    if (existing) {
      const cardKids = Array.from(existing.children).filter((c) => !c.classList.contains("nv-slot-picker-box"));
      if (cardKids.length >= 2) return existing;
    }

    const profileSlots = document.querySelector("#profile-equipment-box .equip-slots-grid");
    if (profileSlots) {
      profileSlots.classList.add("nv-equip-grid-2col");
      return profileSlots;
    }

    const profilePane = document.getElementById("pane-profile");
    if (!profilePane) return null;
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
    if (slotKey === "artifact" || k.includes("artifact") || k.includes("phap") || norm(rawText).includes("PHAP BAO")) {
      return { text: "Pháp Bảo", cls: "nv-badge-kind-artifact" };
    }
    return { text: "Vũ Khí", cls: "nv-badge-kind-weapon" };
  }

  function getRarityLabel(eqObj) {
    if (!eqObj || typeof eqObj !== "object") return "";
    const raw = eqObj.rarity || eqObj.quality || eqObj.rank || eqObj.grade || eqObj.tier || eqObj.tag || "";
    return String(raw || "").trim();
  }

  function getRarityBandClass(rarity) {
    return typeof getItemRarityBandClass === "function"
      ? getItemRarityBandClass(rarity)
      : "nv-rarity-band-ground";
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
    if (typeof getLuyenKhiChannelGainBonus === "function") {
      const state = typeof gameState !== "undefined" ? gameState : null;
      const channelBonus = getLuyenKhiChannelGainBonus(eqObj, state);
      const resource = typeof getBranchResourceSnapshot === "function" ? getBranchResourceSnapshot(state) : null;
      if (channelBonus > 0 && resource?.unlocked) out.push(`+${channelBonus} ${resource.label}/lần tích`);
    }
    return out;
  }

  function getMatchingInventoryEquips(slotKey, eqList) {
    const state = typeof gameState !== "undefined" ? gameState : null;
    if (!state) return [];

    const invRaw = Array.isArray(state.inventory)
      ? state.inventory
      : Array.isArray(state.bag)
        ? state.bag
        : [];

    const currentEquippedId = state.equipped && state.equipped[slotKey] ? state.equipped[slotKey] : null;
    const isWantedSlot = (eqObj) => {
      if (!eqObj) return false;
      const rawSlot = String(eqObj.slot || eqObj.type || eqObj.kind || eqObj.category || "").toLowerCase();
      if (slotKey === "artifact") {
        return rawSlot.includes("artifact") || rawSlot.includes("phap") || rawSlot.includes("bao");
      }
      return rawSlot.includes("weapon") || rawSlot.includes("vu") || rawSlot.includes("khi") || !rawSlot;
    };

    const items = [];
    invRaw.forEach((entry) => {
      const id = typeof entry === "string" ? entry : entry && (entry.id || entry.itemId || entry.eqId);
      if (!id || id === currentEquippedId) return;
      const eqObj =
        (typeof getEquipmentById === "function" && getEquipmentById(id)) ||
        eqList.find((it) => it && it.id === id) ||
        (typeof entry === "object" && entry && entry.name ? entry : null);
      if (eqObj && isWantedSlot(eqObj)) {
        items.push({ id, eqObj });
      }
    });
    return items;
  }

  function triggerEquipItem(slotKey, eqId, eqObj) {
    const state = typeof gameState !== "undefined" ? gameState : null;
    if (!state || !eqId) return;
    if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(eqObj, state)) {
      if (typeof addLog === "function") addLog(`[${eqObj.name || eqId}] Không hợp nhánh hiện tại.`);
      return;
    }

    if (typeof equipItem === "function") {
      equipItem(eqId, state, typeof addLog === "function" ? addLog : null);
      activePickerSlot = null;
      return;
    }

    if (typeof EQUIPMENT_SYSTEM !== "undefined" && EQUIPMENT_SYSTEM) {
      for (const m of ["equipItem", "equip", "equipSlot", "wear"]) {
        if (typeof EQUIPMENT_SYSTEM[m] === "function") {
          EQUIPMENT_SYSTEM[m](eqId, state);
          activePickerSlot = null;
          return;
        }
      }
    }

    if (!state.equipped) state.equipped = {};
    if (!Array.isArray(state.inventory)) state.inventory = [];
    const prevId = state.equipped[slotKey];
    const idx = state.inventory.indexOf(eqId);
    if (idx >= 0) state.inventory.splice(idx, 1);
    if (prevId) state.inventory.push(prevId);
    state.equipped[slotKey] = eqId;
    if (typeof addLog === "function") {
      addLog(`Đã trang bị: ${(eqObj && eqObj.name) || eqId}.`);
    }
    activePickerSlot = null;
  }

  function triggerUnequip(slotKey, eqId, eqObj) {
    const state = typeof gameState !== "undefined" ? gameState : null;
    if (!state) return;

    if (typeof unequipSlot === "function") {
      unequipSlot(slotKey, state, typeof addLog === "function" ? addLog : null);
      return;
    }

    if (typeof EQUIPMENT_SYSTEM !== "undefined" && EQUIPMENT_SYSTEM && typeof EQUIPMENT_SYSTEM.unequipSlot === "function") {
      EQUIPMENT_SYSTEM.unequipSlot(slotKey, state);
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

  function renderSlotPicker(equipBox, slotKey, eqList) {
    equipBox.querySelectorAll(".nv-slot-picker-box").forEach((el) => el.remove());
    if (!slotKey) return;

    const candidates = getMatchingInventoryEquips(slotKey, eqList);
    const slotTitle = slotKey === "artifact" ? "Pháp Bảo" : "Vũ Khí";

    const picker = document.createElement("div");
    picker.className = "nv-slot-picker-box";
    picker.addEventListener("click", (ev) => ev.stopPropagation());

    const head = document.createElement("div");
    head.className = "nv-slot-picker-head";
    head.innerHTML = `<span>Chọn ${slotTitle} trong kho để trang bị</span>`;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "nv-slot-picker-close";
    closeBtn.textContent = "Đóng";
    closeBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      activePickerSlot = null;
      runLayoutSync();
    });
    head.appendChild(closeBtn);
    picker.appendChild(head);

    const listWrap = document.createElement("div");
    listWrap.className = "nv-slot-picker-list";

    if (candidates.length === 0) {
      const emptyMsg = document.createElement("div");
      emptyMsg.className = "nv-slot-picker-empty";
      emptyMsg.textContent = `Không còn ${slotTitle.toLowerCase()} nào khác trong kho đồ.`;
      listWrap.appendChild(emptyMsg);
    } else {
      candidates.forEach(({ id, eqObj }) => {
        const row = document.createElement("div");
        row.className = "nv-slot-pick-row";

        const info = document.createElement("div");
        info.className = "nv-slot-pick-info";

        const pills = buildBonusPills(eqObj);
        const rarity = getRarityLabel(eqObj);
        const nameWithRarity = eqObj.name || id;
        const statsLine = pills.join(" • ") || (eqObj.desc || eqObj.summary || "Trang bị");

        const nameEl = document.createElement("div");
        nameEl.className = "nv-slot-pick-name";
        nameEl.textContent = nameWithRarity;

        const metaEl = document.createElement("div");
        metaEl.className = "nv-slot-pick-meta";
        if (rarity) {
          const rarityBadge = document.createElement("span");
          rarityBadge.className = `item-rarity-badge ${getRarityBandClass(rarity)}`;
          rarityBadge.textContent = rarity;
          metaEl.appendChild(rarityBadge);
          if (rarity === "Siêu Thoát") {
            const capNotice = document.createElement("span");
            capNotice.className = "rarity-cap-notice";
            capNotice.textContent = "Phẩm chất cao nhất";
            metaEl.appendChild(capNotice);
          }
        }
        if (eqObj.origin) {
          const originEl = document.createElement("span");
          originEl.className = "item-origin-tag";
          originEl.textContent = `Nguồn: ${eqObj.origin}`;
          metaEl.appendChild(originEl);
        }

        const statsEl = document.createElement("div");
        statsEl.className = "nv-slot-pick-stats";
        statsEl.textContent = statsLine;

        info.appendChild(nameEl);
        info.appendChild(metaEl);
        info.appendChild(statsEl);

        const actionBtn = document.createElement("button");
        actionBtn.type = "button";
        actionBtn.className = "nv-slot-pick-action";
        const branchOk = typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(eqObj, gameState);
        const branchRestrictions = eqObj.branchOnly ? (Array.isArray(eqObj.branchOnly) ? eqObj.branchOnly : [eqObj.branchOnly]) : [];
        const wrongBranch = branchRestrictions.length > 0 && !branchRestrictions.includes(gameState.branchId);
        const needsAbsorb = eqObj.requiresNguyenAnhAbsorb === true && gameState.branchId === "luyen-khi" && gameState.nguyenAnhChoice !== "absorb";
        actionBtn.disabled = !branchOk;
        actionBtn.textContent = branchOk ? "Trang Bị" : wrongBranch ? "Không hợp nhánh" : needsAbsorb ? "Cần hấp thu SM của Dị Hóa ở Nguyên Anh" : "Không khả dụng";
        if (branchOk) {
          actionBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            triggerEquipItem(slotKey, id, eqObj);
            if (typeof render === "function") render();
            setTimeout(runLayoutSync, 20);
          });
        }

        row.appendChild(info);
        row.appendChild(actionBtn);
        listWrap.appendChild(row);
      });
    }

    picker.appendChild(listWrap);
    equipBox.appendChild(picker);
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

      const cardNodes = Array.from(equipBox.children).filter((el) => !el.classList.contains("nv-slot-picker-box"));

      cardNodes.forEach((card, idx) => {
        card.classList.add("nv-equip-card");
        card.querySelectorAll(".nv-equip-bonus-wrap, .nv-unequip-btn, .nv-equip-header-row, .nv-rarity-cap-notice").forEach((el) =>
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

        card.classList.toggle("is-picker-open", activePickerSlot === slotKey);

        if (!card.dataset.nvSlotClickBound) {
          card.dataset.nvSlotClickBound = "1";
          card.addEventListener("click", (ev) => {
            if (ev.target && ev.target.closest && ev.target.closest(".nv-unequip-btn, .nv-slot-picker-box")) return;
            const currentSlot = card.dataset.nvSlotKey || slotKey;
            activePickerSlot = activePickerSlot === currentSlot ? null : currentSlot;
            runLayoutSync();
          });
        }
        card.dataset.nvSlotKey = slotKey;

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
          rarityBadge.className = `nv-equip-corner-badge nv-badge-rarity ${getRarityBandClass(rarityText)}`;
          rarityBadge.textContent = rarityText;
          badgesWrap.appendChild(rarityBadge);
          if (rarityText === "Siêu Thoát") {
            const capNotice = document.createElement("span");
            capNotice.className = "nv-equip-corner-badge rarity-cap-notice";
            capNotice.textContent = "Phẩm chất cao nhất";
            badgesWrap.appendChild(capNotice);
          }
        }

        if (eqObj && eqObj.origin) {
          const originBadge = document.createElement("span");
          originBadge.className = "nv-equip-corner-badge nv-badge-origin";
          originBadge.textContent = `Nguồn: ${eqObj.origin}`;
          badgesWrap.appendChild(originBadge);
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

        if (rarityText === "Siêu Thoát") {
          const capNotice = document.createElement("div");
          capNotice.className = "nv-rarity-cap-notice rarity-cap-notice";
          capNotice.textContent = "Đã đạt phẩm chất cao nhất: Siêu Thoát.";
          card.appendChild(capNotice);
        }

        const pills = buildBonusPills(eqObj);
        if (pills.length > 0) {
          const wrap = document.createElement("div");
          wrap.className = "nv-equip-bonus-wrap";
          wrap.innerHTML = pills.map((p) => `<span class="nv-equip-bonus-pill">${p}</span>`).join("");
          card.appendChild(wrap);
        }
      });

      if (activePickerSlot) {
        renderSlotPicker(equipBox, activePickerSlot, list);
      } else {
        equipBox.querySelectorAll(".nv-slot-picker-box").forEach((el) => el.remove());
      }
    }

    hideDuplicateLegacyUnequipButtons();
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
    const exactToggleBtn = document.getElementById("btn-toggle-death-log");
    if (exactToggleBtn) {
      return {
        toggleBtn: exactToggleBtn,
        panel: document.getElementById("nv-death-log-box")
      };
    }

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
      toggleBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        __nvDeathLogExpanded = !__nvDeathLogExpanded;
        applyDeathLogState();
      });
    }

    applyDeathLogState();
  }

  let syncTimer = null;
  let isSyncing = false;
  let profileObserver = null;
  let observedRoot = null;

  function performSyncSafely() {
    if (isSyncing) return;
    isSyncing = true;
    if (profileObserver) profileObserver.disconnect();
    try {
      applyProfileTwoColNow();
      syncDeathLogVisibility();
    } finally {
      if (profileObserver && observedRoot) {
        profileObserver.observe(observedRoot, { childList: true, subtree: true });
      }
      isSyncing = false;
    }
  }

  function runLayoutSync() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(performSyncSafely, 30);
  }

  if (typeof render === "function" && !window.__nvForce2ColWrappedV8) {
    window.__nvForce2ColWrappedV8 = true;
    const origRender = render;
    render = function (...args) {
      const r = origRender.apply(this, args);
      performSyncSafely();
      return r;
    };
  }

  if (typeof document !== "undefined") {
    const startObserver = () => {
      runLayoutSync();
      if (typeof MutationObserver !== "undefined" && !profileObserver) {
        observedRoot = document.getElementById("pane-profile");
        if (observedRoot) {
          profileObserver = new MutationObserver(() => {
            if (!isSyncing) runLayoutSync();
          });
          profileObserver.observe(observedRoot, { childList: true, subtree: true });
        }
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startObserver);
    } else {
      startObserver();
    }
  }
})();
