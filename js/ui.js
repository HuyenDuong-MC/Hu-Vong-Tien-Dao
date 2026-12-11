let activeTab = "cultivate";

function getUiZones() {
  if (typeof getMapZones === "function") {
    const zones = getMapZones();
    if (Array.isArray(zones) && zones.length > 0) return zones;
  }
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.zones)) {
    return EVENT_DATA.zones;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.zones) || [];
}

function getUiScenarios() {
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.scenarios)) {
    return EVENT_DATA.scenarios;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.scenarios) || [];
}

function getUiSmAndItems() {
  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    return ITEM_DATA.smAndItems;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.smAndItems) || [];
}

function getUiBranchRealms() {
  if (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch) {
    return (
      CULTIVATION_DATA.realmsByBranch[gameState.branchId] ||
      CULTIVATION_DATA.realmsByBranch["luyen-khi"] ||
      []
    );
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.realms) || [];
}

function getUiRealmTitle(realm) {
  const name = String((realm && realm.name) || "");
  return gameState.branchId === "kiem-tu" ? name.split(" • ").slice(0, 2).join(" • ") : name;
}

function isGoldenCoreUnlocked(realm) {
  const realmName = String((realm && realm.name) || "").toLowerCase();
  if (realmName.includes("kim đan")) return true;
  if (typeof gameState.realmIndex === "number" && gameState.realmIndex >= 6) return true;
  return false;
}

function setActiveTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".module-pane").forEach((pane) => {
    pane.classList.toggle("is-open", pane.id === `pane-${tabName}`);
  });

  const headerBox = document.getElementById("profile-header-box");
  if (headerBox) {
    headerBox.style.display = tabName === "profile" ? "" : "none";
  }
}

function getGhostStateLabel(ghostTaint) {
  if (typeof getGhostStatus === "function") {
    const st = getGhostStatus(ghostTaint);
    const clsMap = {
      lethal: "state-lethal",
      critical: "state-critical",
      danger: "state-danger",
      warn: "state-warn",
      calm: "state-calm"
    };
    return {
      text: st.badge || st.label,
      cls: clsMap[st.code] || "state-calm",
      debuffs: Array.isArray(st.debuffs) ? st.debuffs : []
    };
  }
  return { text: "Tâm Ổn", cls: "state-calm", debuffs: [] };
}

function getMutStateLabel(mutTaint) {
  if (typeof getMutStatus === "function") {
    const st = getMutStatus(mutTaint);
    const clsMap = {
      lethal: "state-lethal",
      critical: "state-critical",
      danger: "state-danger",
      warn: "state-warn",
      calm: "state-calm"
    };
    return {
      text: st.badge || st.label,
      cls: clsMap[st.code] || "state-calm",
      debuffs: Array.isArray(st.debuffs) ? st.debuffs : []
    };
  }
  return { text: "Thể Toàn", cls: "state-calm", debuffs: [] };
}

function renderCorruptionDebuffBox(gState, mState, gVal, mVal) {
  const box = document.getElementById("corruption-debuff-panel");
  if (!box) return;

  const rows = [];
  if (gVal >= 20 && Array.isArray(gState.debuffs)) {
    gState.debuffs.forEach((d) => {
      rows.push({
        kind: "ghost",
        tag: `Quỷ Hóa ${gVal}% • ${gState.text}`,
        text: d
      });
    });
  }
  if (mVal >= 20 && Array.isArray(mState.debuffs)) {
    mState.debuffs.forEach((d) => {
      rows.push({
        kind: "mut",
        tag: `Dị Hóa ${mVal}% • ${mState.text}`,
        text: d
      });
    });
  }

  if (rows.length === 0) {
    box.innerHTML = `<div class="debuff-empty">Hiện chưa có debuff ô nhiễm đáng kể.</div>`;
    return;
  }

  box.innerHTML = `
    <div class="debuff-list">
      ${rows
        .map(
          (r) => `
        <div class="debuff-item debuff-${r.kind}">
          <span class="debuff-tag">${r.tag}</span>
          <span class="debuff-desc">${r.text}</span>
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

function renderActionResources() {
  if (typeof refreshActionResources === "function") refreshActionResources(gameState);
  const cultivation = Number(gameState.cultivationEnergy || 0);
  const stamina = Number(gameState.stamina || 0);
  const cultivationMax = Number(DAOGUI_CONFIG.actionResources.cultivation.max);
  const staminaMax = Number(DAOGUI_CONFIG.actionResources.stamina.max);
  const cultivationWait = typeof getActionResourceWaitMs === "function" ? getActionResourceWaitMs("cultivation") : 0;
  const staminaWait = typeof getActionResourceWaitMs === "function" ? getActionResourceWaitMs("stamina") : 0;
  const cultivationText = document.getElementById("cultivation-energy-text");
  const cultivationBar = document.getElementById("cultivation-energy-bar");
  const cultivationWaitText = document.getElementById("cultivation-energy-wait");
  const staminaText = document.getElementById("stamina-text");
  const staminaBar = document.getElementById("stamina-bar");
  const staminaWaitText = document.getElementById("stamina-wait");

  if (cultivationText) cultivationText.textContent = `${cultivation} / ${cultivationMax}`;
  if (cultivationBar) cultivationBar.style.width = `${(cultivation / cultivationMax) * 100}%`;
  if (cultivationWaitText) cultivationWaitText.textContent = cultivation >= cultivationMax ? "Đầy lượt" : `Hồi lượt sau ${formatDaoGuiRemaining(cultivationWait)}`;
  if (staminaText) staminaText.textContent = `${stamina} / ${staminaMax}`;
  if (staminaBar) staminaBar.style.width = `${(stamina / staminaMax) * 100}%`;
  if (staminaWaitText) staminaWaitText.textContent = stamina >= staminaMax ? "Đầy thể lực" : `Hồi 1 điểm sau ${formatDaoGuiRemaining(staminaWait)}`;

  const blocked = Boolean(gameState.isDead || gameState.activeMinigame || gameState.lockedButtonIds.includes("btn-cultivate"));
  const cultivateButton = document.getElementById("btn-cultivate");
  if (cultivateButton) {
    cultivateButton.disabled = blocked || cultivation <= 0;
    const hint = cultivateButton.querySelector("span");
    if (hint) hint.textContent = cultivation > 0 ? "+Tu vi • Hồi ít khí • Giữ tâm" : `Hết lượt • Hồi sau ${formatDaoGuiRemaining(cultivationWait)}`;
  }

  const recoveryBlocked = blocked || (!gameState.currentFoe && stamina <= 0);
  ["btn-calm", "btn-nourish"].forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.disabled = recoveryBlocked;
  });
}

function renderVitals() {
  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { name: "Phàm Thai", floor: 1, xpReq: 50 };
  const branch = typeof getCurrentBranch === "function" ? getCurrentBranch() : { name: "Luyện Khí Chủ Tu", desc: "" };
  const realmTitle = getUiRealmTitle(realm);

  const realmBadge = document.getElementById("realm-badge");
  if (realmBadge) realmBadge.textContent = `${realmTitle} • Tầng ${realm.floor}`;

  const tuviRealmSub = document.getElementById("tuvi-realm-sub");
  if (tuviRealmSub) tuviRealmSub.textContent = `(${realmTitle} • Tầng ${realm.floor})`;

  const hpText = document.getElementById("hp-text");
  const hpBar = document.getElementById("hp-bar");
  if (hpText) hpText.textContent = `${gameState.hp} / ${gameState.maxHp}`;
  if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, (gameState.hp / Math.max(1, gameState.maxHp)) * 100))}%`;

  const sanityText = document.getElementById("sanity-text");
  const sanityBar = document.getElementById("sanity-bar");
  if (sanityText) sanityText.textContent = `${gameState.sanity} / ${gameState.maxSanity}`;
  if (sanityBar) sanityBar.style.width = `${Math.max(0, Math.min(100, (gameState.sanity / Math.max(1, gameState.maxSanity)) * 100))}%`;

  const xpText = document.getElementById("xp-text");
  const xpBar = document.getElementById("xp-bar");
  const xpReq = Math.max(1, Number(realm.xpReq) || 1);
  const currentXp = Math.max(0, Number(gameState.xp) || 0);
  const shownXp = Math.min(currentXp, xpReq);
  const surplusXp = Math.max(0, currentXp - xpReq);
  if (xpText) xpText.textContent = `${shownXp} / ${xpReq}${surplusXp > 0 ? ` • Dư ${surplusXp} Tu Vi` : ""}`;
  if (xpBar) xpBar.style.width = `${(shownXp / xpReq) * 100}%`;

  const nguyenAnhBox = document.getElementById("nguyen-anh-choice-block");
  const nguyenAnhPending = !gameState.isDead && gameState.nguyenAnhChoice === "pending";
  if (nguyenAnhBox) {
    nguyenAnhBox.hidden = !nguyenAnhPending;
    nguyenAnhBox.replaceChildren();
    if (nguyenAnhPending) {
      const dialog = gameState.activeMinigame || createNguyenAnhChoiceDialog();
      const title = document.createElement("strong");
      title.className = "nguyen-anh-choice-title";
      title.textContent = dialog.title;
      const description = document.createElement("p");
      description.className = "nguyen-anh-choice-desc";
      description.textContent = dialog.desc;
      const choices = document.createElement("div");
      choices.className = "nguyen-anh-choice-actions";
      (dialog.choices || []).forEach((choice) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nguyen-anh-choice-btn";
        if (choice.locked) {
          button.disabled = true;
          button.classList.add("is-locked");
        }
        button.textContent = choice.label;
        button.addEventListener("click", () => {
          if (typeof chooseMinigameOption === "function") chooseMinigameOption(choice.id);
          render();
        });
        choices.appendChild(button);
      });
      nguyenAnhBox.append(title, description, choices);
    }
  }

  const gVal = Number(gameState.ghostTaint || 0);
  const mVal = Number(gameState.mutTaint || 0);

  const branchResource = typeof getBranchResourceSnapshot === "function"
    ? getBranchResourceSnapshot(gameState)
    : null;

  const gText = document.getElementById("ghost-taint-text");
  const gBar = document.getElementById("ghost-taint-bar");
  if (gText) gText.textContent = `${gVal} / 100`;
  if (gBar) gBar.style.width = `${Math.max(0, Math.min(100, gVal))}%`;

  const gState = getGhostStateLabel(gVal);
  const gEl = document.getElementById("ghost-taint-state");
  if (gEl) {
    gEl.textContent = gState.text;
    gEl.className = `taint-state ${gState.cls}`;
  }

  const mText = document.getElementById("mut-taint-text");
  const mBar = document.getElementById("mut-taint-bar");
  if (mText) mText.textContent = `${mVal} / 100`;
  if (mBar) mBar.style.width = `${Math.max(0, Math.min(100, mVal))}%`;

  const mState = getMutStateLabel(mVal);
  const mEl = document.getElementById("mut-taint-state");
  if (mEl) {
    mEl.textContent = mState.text;
    mEl.className = `taint-state ${mState.cls}`;
  }

  renderCorruptionDebuffBox(gState, mState, gVal, mVal);

  const enemyHpText = document.getElementById("enemy-hp-text");
  const enemyName = document.getElementById("enemy-name");
  if (enemyName) enemyName.textContent = branch.coreLabel || "Đạo Tâm Nhánh";
  if (enemyHpText) {
    enemyHpText.textContent = `${gameState.branchCore} / ${gameState.branchMaxCore}`;
    enemyHpText.style.display = "";
  }

  const branchBarWrap = document.getElementById("inline-branch-bar-wrap");
  const resourceBlock = document.getElementById("branch-resource-block");
  const resourceUnlocked = Boolean(branchResource && branchResource.unlocked);
  if (branchBarWrap) {
    branchBarWrap.style.display = resourceUnlocked ? "" : "none";
  }
  if (resourceBlock) {
    resourceBlock.replaceChildren();
    if (resourceUnlocked) {
      const row = document.createElement("div");
      row.className = "stat-row branch-resource-row";
      const label = document.createElement("span");
      label.textContent = branchResource.label;
      const value = document.createElement("strong");
      value.textContent = `${branchResource.value} / ${branchResource.max}`;
      row.append(label, value);

      const bar = document.createElement("div");
      bar.className = "bar branch-resource-bar";
      const fill = document.createElement("div");
      fill.className = "fill branch-resource";
      fill.style.width = `${branchResource.percent}%`;
      fill.style.backgroundColor = branchResource.color;
      bar.appendChild(fill);

      const hint = document.createElement("div");
      hint.className = "branch-resource-hint";
      hint.textContent = branchResource.hint || branchResource.actionHint || "";
      resourceBlock.append(row, bar, hint);
    }
  }
}

function renderInitModal() {
  const modal = document.getElementById("init-modal");
  if (!modal) return;
  modal.classList.toggle("is-open", !gameState.started && !gameState.isDead);
  if (gameState.started) return;

  const branchBox = document.getElementById("branch-choices");
  branchBox.innerHTML = "";
  GAME_DATA.branches.forEach((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `choice-chip ${gameState.branchId === b.id ? "is-selected" : ""}`;
    btn.innerHTML = `<strong>${b.name}</strong><br><small>${b.coreLabel}: ${b.maxCore}</small>`;
    btn.addEventListener("click", () => {
      selectBranch(b.id);
      render();
    });
    branchBox.appendChild(btn);
  });

  const rollBtn = document.getElementById("btn-roll-root");
  const rootPreview = document.getElementById("root-preview");
  if (gameState.hasRolledRoot && gameState.root) {
    rootPreview.textContent = `${gameState.root.name} • ${gameState.root.quality} (${gameState.root.category}) — Tu Vi x${gameState.root.xpMult}`;
    rollBtn.disabled = true;
    rollBtn.textContent = "Đã Quay Linh Căn";
  } else {
    rootPreview.textContent = "Chưa quay Linh Căn (5 Ngũ Hành, 5 Biến Dị, 2 Đặc Biệt • 9 Phẩm Chất).";
    rollBtn.disabled = false;
    rollBtn.textContent = "Quay Linh Căn";
  }

  let traitBtn = document.getElementById("btn-roll-trait");
  let traitPreview = document.getElementById("trait-preview");
  if (!traitPreview) {
    const block = document.createElement("div");
    block.className = "sub-section";
    block.innerHTML = `
      <div class="section-label">2b. Thiên Sinh Tính Trạng</div>
      <div id="trait-preview" class="event-desc"></div>
      <button id="btn-roll-trait" type="button" class="option-btn">Quay Thiên Sinh Tính Trạng</button>
    `;
    rootPreview.parentElement.after(block);
    traitBtn = document.getElementById("btn-roll-trait");
    traitPreview = document.getElementById("trait-preview");
  }

  if (traitBtn && !traitBtn.dataset.bound) {
    traitBtn.dataset.bound = "1";
    traitBtn.addEventListener("click", () => {
      rollInnateTraitOnce();
      render();
    });
  }

  if (gameState.hasRolledTrait && gameState.innateTrait) {
    traitPreview.textContent = `${gameState.innateTrait.name} (${gameState.innateTrait.special ? "Đặc Biệt" : "Thường"}) — ${gameState.innateTrait.desc}`;
    if (traitBtn) {
      traitBtn.disabled = true;
      traitBtn.textContent = "Đã Quay Tính Trạng";
    }
  } else {
    traitPreview.textContent = "4 Tính trạng thường + 4 Đặc biệt (Thiên Sinh Quỷ Dị, Mễ Võng Tiên Đài, Tâm Tố Thiên Tượng, Quỷ Bí Ô Nhiễm).";
    if (traitBtn) {
      traitBtn.disabled = false;
      traitBtn.textContent = "Quay Thiên Sinh Tính Trạng";
    }
  }

  document.getElementById("attr-points").textContent = String(gameState.freeAttrPoints);
  const attrList = document.getElementById("attr-list");
  attrList.className = "option-list nv-grid-2col attr-grid";
  attrList.setAttribute("data-attr-grid", "1");
  attrList.innerHTML = "";

  Object.keys(GAME_DATA.attrLabels).forEach((key) => {
    const row = document.createElement("div");
    row.className = "stat-row nv-attr-cell";
    const canSpend = Number(gameState.freeAttrPoints || 0) > 0 && Number(gameState.attrs[key] || 0) < 550;
    row.innerHTML = `
      <span>${GAME_DATA.attrLabels[key]}: <strong>${gameState.attrs[key]}</strong></span>
      <span>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="-1">-</button>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="1" ${canSpend ? "" : "disabled"}>+</button>
      </span>
    `;
    attrList.appendChild(row);
  });

  attrList.querySelectorAll("button[data-attr]").forEach((b) => {
    b.addEventListener("click", () => {
      adjustFreeAttr(b.dataset.attr, Number(b.dataset.d));
      render();
    });
  });
}

function renderWorldMap() {
  const zoneList = document.getElementById("map-zone-list");
  if (!zoneList) return;

  const zones = getUiZones();
  if (!Array.isArray(zones) || zones.length === 0) {
    zoneList.innerHTML = `<div class="event-desc">Chưa có dữ liệu bản đồ.</div>`;
    return;
  }

  const currentRealm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
  zoneList.innerHTML = zones
    .map((z, originalIndex) => ({ z, originalIndex }))
    .sort((a, b) => Number(a.z.minFloor || 1) - Number(b.z.minFloor || 1) || a.originalIndex - b.originalIndex)
    .map(({ z, originalIndex }) => {
      const isCurrent = originalIndex === gameState.zoneIndex;
      const canEnter =
        typeof canEnterMapZone === "function"
          ? canEnterMapZone(z, gameState)
          : (currentRealm.floor || 1) >= (z.minFloor || 1);
      const reqText = z.minFloor ? `Tầng ${z.minFloor}+` : "Tầng 1+";
      const dangerText = z.danger || z.dangerLabel || "Không rõ";
      const tr = typeof getZoneTrait === "function" ? getZoneTrait(z, gameState) : null;
      const statusText = isCurrent ? "Đang chọn" : canEnter ? "Đang mở" : "Cảnh giới cao";
      const statusClass = isCurrent ? "is-current" : canEnter ? "is-open" : "is-locked";

      return `
        <button
          type="button"
          class="map-zone-card ${isCurrent ? "is-current" : ""} ${!canEnter ? "is-locked" : ""}"
          data-map-zone="${z.id || originalIndex}"
          ${!canEnter ? "disabled" : ""}
        >
          <div class="map-zone-top">
            <span class="map-zone-name">${z.name}</span>
            <span class="map-zone-status ${statusClass}">${statusText}</span>
          </div>
          <div class="map-zone-sub">${reqText} • Nguy hiểm: ${dangerText}${tr?.seal && tr.seal.rank > 0 ? ` • ${tr.seal.title}` : ""}</div>
          <div class="map-zone-sub">Nguồn: ${z.origin || z.name}</div>
          ${tr ? `<div class="map-zone-sub">Địa mạch: <strong>${tr.name}</strong> — ${tr.summary}</div>` : ""}
          ${tr?.leylineRank ? `<div class="map-zone-sub map-zone-scaling"><strong>${tr.leylineLabel}:</strong> áp lực +${tr.leylinePressurePct}% • Tu Vi +${tr.leylineXpPct}% • rơi đồ +${tr.leylineLootPct}% • Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}</div>` : ""}
          ${isCurrent && tr?.mutation?.active ? `<div class="map-zone-sub" style="color:#f472b6;"><strong>Dị Biến:</strong> ${tr.mutation.name} — ${tr.mutation.summary}</div>` : ""}
        </button>
      `;
    })
    .join("");

  zoneList.querySelectorAll("button[data-map-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const zoneKey = btn.dataset.mapZone;
      if (typeof travelToMapZone === "function") {
        travelToMapZone(zoneKey, gameState, typeof addLog === "function" ? addLog : null);
      } else {
        const idx = zones.findIndex((z, i) => String(z.id || i) === zoneKey);
        if (idx >= 0) {
          if (typeof resetBranchResources === "function") resetBranchResources(gameState);
          gameState.zoneIndex = idx;
          gameState.currentFoe = null;
          gameState.activeScenario = null;
          gameState.activeMinigame = null;
        }
      }
      render();
    });
  });
}

function renderCraftingInInventoryTab() {
  const pane = document.getElementById("pane-inventory");
  if (!pane || typeof getCraftingRecipes !== "function" || typeof craftItem !== "function") return;

  let craftBox = document.getElementById("nv-crafting-panel");
  if (!craftBox) {
    craftBox = document.createElement("section");
    craftBox.id = "nv-crafting-panel";
    craftBox.className = "event-panel";
    pane.append(craftBox);
  }

  const recipes = getCraftingRecipes(gameState);
  if (!Array.isArray(recipes) || recipes.length === 0) {
    craftBox.innerHTML = `<div class="section-label">Chế Đồ / Luyện Đan</div><div class="event-desc">Chưa có công thức chế tạo.</div>`;
    return;
  }

  const listHtml = recipes
    .map((rec) => {
      const disabled = !rec.canCraft || (gameState.devouredTurnsLeft || 0) > 0 || Boolean(gameState.isDead);
      return `
        <button
          type="button"
          class="option-btn ${disabled ? "is-locked" : ""}"
          data-craft-id="${rec.id}"
          ${disabled ? "disabled" : ""}
        >
          <strong>${rec.name}</strong> (Cần ${rec.requiresAnyCount} món trong kho)
          <br><small>${rec.desc}</small>
        </button>
      `;
    })
    .join("");

  craftBox.innerHTML = `
    <div class="section-label">Chế Đồ / Luyện Đan</div>
    <div class="option-list" id="crafting-recipe-list">${listHtml}</div>
  `;

  craftBox.querySelectorAll("button[data-craft-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      craftItem(btn.dataset.craftId, gameState, typeof addLog === "function" ? addLog : null);
      render();
    });
  });
}

function render() {
  if (typeof sanitizeEquipmentForBranch === "function") sanitizeEquipmentForBranch(gameState);
  if (
    !gameState.isDead &&
    gameState.nguyenAnhChoice === "pending" &&
    (!gameState.activeMinigame || gameState.activeMinigame.kind !== "nguyen_anh_choice") &&
    typeof createNguyenAnhChoiceDialog === "function"
  ) {
    gameState.activeMinigame = createNguyenAnhChoiceDialog();
  }
  if (!gameState.isDead && gameState.nguyenAnhChoice === "pending") {
    activeTab = "profile";
  }
  renderInitModal();
  setActiveTab(activeTab);
  if (typeof renderProfileTab === "function") {
    renderProfileTab();
  }
  renderWorldMap();
  renderCraftingInInventoryTab();
  renderVitals();
  if (typeof WORLD_DECAY !== "undefined") WORLD_DECAY.render(gameState);
  if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.render(gameState);
  if (typeof NGU_QUY_SYSTEM !== "undefined") NGU_QUY_SYSTEM.render(gameState);

  const currentXp = Math.max(0, Number(gameState.xp) || 0);
  const realm = getCurrentRealm();
  const zones = getUiZones();
  const branchRealms = getUiBranchRealms();
  const allItems = getUiSmAndItems();
  const zone = zones[gameState.zoneIndex] || zones[0] || { name: "Vọng Thê Biên Giới" };
  const tr = typeof getZoneTrait === "function" ? getZoneTrait(zone, gameState) : null;
  const turnInfo = typeof getActiveTurnBuffSummary === "function" ? getActiveTurnBuffSummary(gameState) : null;

  const zoneLabel = document.getElementById("zone-label");
  if (zoneLabel) {
    const mutTag = tr?.mutation?.active ? ` [${tr.mutation.name}]` : "";
    const baseZoneText = tr ? `Khu: ${zone.name} • ${tr.name}${mutTag}` : `Khu: ${zone.name}`;
    const leylineText = tr?.leylineRank
      ? ` • ${tr.leylineLabel}: áp lực +${tr.leylinePressurePct}%, Tu Vi +${tr.leylineXpPct}%, loot +${tr.leylineLootPct}%, Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}`
      : "";
    zoneLabel.textContent = `${baseZoneText}${leylineText}${turnInfo ? ` • ${turnInfo.label}` : ""}`;
  }

  const encounterBadge = document.getElementById("encounter-badge");
  if (encounterBadge) {
    encounterBadge.textContent = gameState.activeMinigame && gameState.nguyenAnhChoice !== "pending"
      ? gameState.activeMinigame.title || "Minigame"
      : gameState.currentFoe
        ? `${gameState.currentFoe.kind}: ${gameState.currentFoe.name} (${gameState.currentFoe.hp} HP)`
        : gameState.activeScenario
          ? gameState.activeScenario.step === 0
            ? "Ngưỡng cửa vào ải"
            : `Biến cố • Bước ${gameState.activeScenario.step}`
          : "Chưa chạm trán";
  }

  const eventPanel = document.getElementById("event-panel");
  const optList = document.getElementById("option-list");
  const titleEl = document.getElementById("event-title");
  const descEl = document.getElementById("event-desc");
  if (optList) optList.innerHTML = "";

  function renderQuyDiEncounterFx(scenario) {
    const fxCanvas = document.getElementById("quy-nhan-fx-canvas");
    if (!fxCanvas) return;
    const def = scenario && scenario.kind === "quy-di-rule-choice" && typeof getQuyDiDef === "function"
      ? getQuyDiDef(scenario.quyDiId)
      : null;
    if (def && def.hasFx && typeof QUY_NHAN_FX !== "undefined") {
      if (fxCanvas.dataset.fxScenarioId !== scenario.id) {
        fxCanvas.hidden = false;
        fxCanvas.dataset.fxScenarioId = scenario.id;
        QUY_NHAN_FX.start(fxCanvas);
      }
    } else if (typeof QUY_NHAN_FX !== "undefined") {
      if (fxCanvas.dataset.fxScenarioId) {
        delete fxCanvas.dataset.fxScenarioId;
        QUY_NHAN_FX.stop();
      }
      fxCanvas.hidden = true;
    }
  }
  if (!gameState.activeScenario) renderQuyDiEncounterFx(null);

  const foeHud = document.getElementById("foe-hud");
  const foeHpText = document.getElementById("foe-hp-text");
  const foeHpBar = document.getElementById("foe-hp-bar");
  const foeHudLabel = document.getElementById("foe-hud-label");

  if (gameState.activeMinigame && gameState.nguyenAnhChoice !== "pending") {
    const mg = gameState.activeMinigame;
    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "none";
    if (titleEl) titleEl.textContent = mg.title;
    if (descEl) descEl.textContent = mg.desc;

    (mg.choices || []).forEach((ch) => {
      const ob = document.createElement("button");
      ob.type = "button";
      ob.className = ch.locked ? "option-btn is-locked" : "option-btn";
      ob.disabled = Boolean(ch.locked);
      ob.innerHTML = `<strong>${ch.label}</strong><br><small>${ch.hint}</small>`;
      ob.addEventListener("click", () => {
        if (typeof chooseMinigameOption === "function") {
          chooseMinigameOption(ch.id);
        }
        render();
      });
      optList.appendChild(ob);
    });
  } else if (gameState.nguyenAnhChoice !== "pending" && gameState.activeScenario) {
    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "none";
    if (titleEl) titleEl.textContent = gameState.activeScenario.title;
    if (descEl) descEl.textContent = gameState.activeScenario.desc;
    renderQuyDiEncounterFx(gameState.activeScenario);

    (gameState.activeScenario.options || []).forEach((opt, idx) => {
      const ob = document.createElement("button");
      ob.type = "button";
      ob.className = "option-btn";
      ob.textContent = opt.label;
      ob.addEventListener("click", () => {
        chooseScenarioOption(idx);
        render();
      });
      optList.appendChild(ob);
    });
  } else if (gameState.currentFoe) {
    const foe = gameState.currentFoe;
    const foeMaxHp = Math.max(1, Number(foe.maxHp || foe.hp || 1));
    const foeCurHp = Math.max(0, Number(foe.hp || 0));
    const foePct = Math.max(0, Math.min(100, (foeCurHp / foeMaxHp) * 100));

    if (!foe.maxHp) foe.maxHp = foeMaxHp;

    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "";
    if (foeHudLabel) foeHudLabel.textContent = `${foe.kind || "Yêu Tà"} • ${foe.name}`;
    if (foeHpText) foeHpText.textContent = `${foeCurHp} / ${foeMaxHp}`;
    if (foeHpBar) foeHpBar.style.width = `${foePct}%`;

    if (titleEl) titleEl.textContent = `Đụng Độ: ${foe.name}`;
    if (descEl) {
      descEl.replaceChildren();
      descEl.append(`Loại: ${foe.kind} • `);
      const originTag = document.createElement("span");
      originTag.className = "item-origin-tag";
      originTag.textContent = `Nguồn: ${foe.origin || zone.origin || zone.name}`;
      const branchResource = typeof getBranchResourceSnapshot === "function" ? getBranchResourceSnapshot(gameState) : null;
      const smiteLabel = branchResource?.unlocked ? branchResource.actionLabel : "Phá Tà";
      descEl.append(originTag, ` • Công: ${foe.atk}. Hãy dùng Đánh Thường, ${smiteLabel}, Dẫn Quỷ, Vật Phẩm hoặc Rút Lui để ứng chiến.`);
    }
  } else {
    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "none";
    if (titleEl) titleEl.textContent = `Khu Vực: ${zone.name} (Lượt ải #${Number(gameState.stageTurn || 1)})`;
    if (descEl) {
      const leylineText = tr?.leylineRank
        ? `${tr.leylineLabel} đang vận hành: áp lực chiến đấu +${tr.leylinePressurePct}%, Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}, Tu Vi +${tr.leylineXpPct}%, rơi đồ +${tr.leylineLootPct}%. `
        : "";
      descEl.textContent = `${leylineText}${turnInfo && turnInfo.hasBuff
        ? `${turnInfo.label}. Bấm "Tiến Vào Ải" để thăm dò địa mạch hoặc khám phá.`
        : `Chưa chạm trán. Bấm "Tiến Vào Ải" để thăm dò địa mạch và bắt đầu lượt ải.`}`;
    }
  }

  const stageActionBox = document.getElementById("stage-action-bar");
  if (stageActionBox && typeof renderStageActionBar === "function") {
    renderStageActionBar(stageActionBox, gameState);
  }

  const btBtn = document.getElementById("btn-breakthrough");
  if (btBtn) {
    const canBreak = gameState.xp >= realm.xpReq && gameState.realmIndex < branchRealms.length - 1;
    const blockedByMinigame = Boolean(gameState.activeMinigame);
    const blocked = Boolean(gameState.isDead) || blockedByMinigame || gameState.lockedButtonIds.includes("btn-breakthrough");
    btBtn.disabled = !canBreak || blocked;
    btBtn.classList.toggle("is-locked", !canBreak || blocked);
    btBtn.classList.toggle("is-ready", canBreak && !blocked);
    const hint = btBtn.querySelector("span");
    if (hint) {
      hint.textContent = canBreak
        ? blocked
          ? "Đột phá đang tạm khóa"
          : "Tu Vi đã đủ • Bấm để đột phá"
        : gameState.realmIndex >= branchRealms.length - 1
          ? "Đã đạt cảnh giới tối đa"
          : `Cần ${Math.max(0, realm.xpReq - currentXp)} Tu Vi • Có rủi ro`;
    }
  }

  const blockedByMinigame = Boolean(gameState.activeMinigame);
  document.querySelectorAll(".controls .btn, #stage-action-bar .stage-action-btn").forEach((btn) => {
    if (btn.id === "btn-breakthrough") return;
    if (btn.id === "btn-normal-atk" || btn.id === "btn-smite" || btn.id === "btn-ghost" || btn.id === "btn-flee") {
      const noFoe = !gameState.currentFoe;
      const lockedByDevour = Boolean(gameState.isDead) || blockedByMinigame || gameState.lockedButtonIds.includes(btn.id);
      btn.disabled = noFoe || lockedByDevour;
      btn.classList.toggle("is-locked", lockedByDevour);
      return;
    }
    const lockedByDevour = Boolean(gameState.isDead) || blockedByMinigame || gameState.lockedButtonIds.includes(btn.id);
    btn.disabled = lockedByDevour;
    if (btn.id !== "btn-breakthrough") {
      btn.classList.toggle("is-locked", lockedByDevour);
    }
  });
  renderActionResources();

  const smGrid = document.getElementById("sm-item-grid");
  if (smGrid) {
    smGrid.innerHTML = "";
    if (gameState.inventory.length === 0) {
      smGrid.innerHTML = `<div class="event-desc" style="grid-column: 1 / -1;">Kho đồ hiện trống. Hãy đi ải hoặc gặp cơ duyên để thu thập SM / Vật phẩm.</div>`;
    } else {
      gameState.inventory.forEach((itemId) => {
        const item = allItems.find((i) => i.id === itemId);
        if (!item) return;
        const allowedBranch = typeof isItemAllowedForBranch === "function" ? isItemAllowedForBranch(item, gameState) : true;
        const branchRestrictions = item.branchOnly ? (Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly]) : [];
        const wrongBranch = branchRestrictions.length > 0 && !branchRestrictions.includes(gameState.branchId);
        const needsAbsorb = item.requiresNguyenAnhAbsorb === true && gameState.branchId === "luyen-khi" && gameState.nguyenAnhChoice !== "absorb";
        const unlocked =
          !gameState.isDead &&
          !blockedByMinigame &&
          allowedBranch &&
          item.canUse(gameState) &&
          gameState.devouredTurnsLeft === 0;
        const b = document.createElement("button");
        b.type = "button";
        b.className = `btn ${unlocked ? "" : "is-locked"}`;
        b.disabled = !unlocked;
        const branchNote = allowedBranch ? "" : wrongBranch ? " • Không hợp nhánh" : needsAbsorb ? " • Cần hấp thu SM của Dị Hóa ở Nguyên Anh" : " • Không khả dụng";
        const stackCount = item.stackable ? ` • Số lượng: ${Number(gameState.maskShards || 0)}` : "";
        const rarityClass = typeof getItemRarityBandClass === "function"
          ? getItemRarityBandClass(item.rarity)
          : "nv-rarity-band-ground";
        const capNotice = item.rarity === "Siêu Thoát" ? `<strong class="rarity-cap-notice">Phẩm chất cao nhất</strong>` : "";
        b.innerHTML = `<strong>${item.name}</strong><span class="item-rarity-badge ${rarityClass}">${item.rarity || "Phàm"}</span>${capNotice}<span>${item.tag} • ${item.condText}${stackCount}${branchNote}</span><small class="item-origin-tag">Nguồn: ${item.origin || "Cơ Duyên Hư Võng"}</small>`;
        b.addEventListener("click", () => {
          useSmOrItem(item.id);
          render();
        });
        smGrid.appendChild(b);
      });
    }
  }

  const logHtml = (gameState.logs || [])
    .map((line) => `<div class="log-item">${line}</div>`)
    .join("");

  const logBox = document.getElementById("log-box");
  if (logBox) {
    logBox.innerHTML = logHtml;
  }
  document.querySelectorAll('[data-mirror-log="1"]').forEach((box) => {
    box.innerHTML = logHtml;
  });

  if (typeof renderDeathRestartBanner === "function") {
    renderDeathRestartBanner();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof sanitizeEquipmentForBranch === "function") {
    sanitizeEquipmentForBranch(gameState);
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(btn.dataset.tab);
      render();
    });
  });

  document.getElementById("btn-roll-root")?.addEventListener("click", () => {
    rollRootOnce();
    render();
  });

  document.getElementById("btn-roll-trait")?.addEventListener("click", () => {
    rollInnateTraitOnce();
    render();
  });

  document.getElementById("btn-start-game")?.addEventListener("click", () => {
    startGame();
    render();
  });

  document.getElementById("btn-cultivate")?.addEventListener("click", () => {
    performCultivate();
    render();
  });

  document.getElementById("btn-breakthrough")?.addEventListener("click", () => {
    performBreakthrough();
    render();
  });

  document.getElementById("btn-calm")?.addEventListener("click", () => {
    performCalm();
    render();
  });

  const toggleMapBtn = document.getElementById("btn-toggle-map");
  const mapBody = document.getElementById("map-zone-collapsible-body");
  if (toggleMapBtn && mapBody && !toggleMapBtn.dataset.bound) {
    toggleMapBtn.dataset.bound = "1";
    toggleMapBtn.addEventListener("click", () => {
      const collapsed = mapBody.classList.toggle("is-collapsed");
      toggleMapBtn.textContent = collapsed ? "Mở rộng" : "Thu gọn";
      toggleMapBtn.setAttribute("aria-expanded", String(!collapsed));
    });
  }

  document.querySelectorAll(".log-drawer-toggle").forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => {
      const key = btn.dataset.logDrawer;
      const body = document.getElementById(`log-drawer-${key}`);
      if (!body) return;
      const collapsed = body.classList.toggle("is-collapsed");
      btn.textContent = collapsed ? "Mở rộng" : "Thu gọn";
      btn.setAttribute("aria-expanded", String(!collapsed));
    });
  });

  document.getElementById("btn-nourish")?.addEventListener("click", () => {
    if (typeof performNourish === "function") {
      performNourish();
      render();
    }
  });

  render();
});

if (typeof window !== "undefined") {
  window.setInterval(() => {
    const changed = refreshActionResources(gameState);
    if (changed && typeof saveGameState === "function") saveGameState(gameState);
    renderActionResources();
  }, 1000);
}

function renderDeathRestartBanner() {
  let banner = document.getElementById("nv-death-restart-banner");
  if (!gameState.isDead) {
    if (banner) banner.remove();
    return;
  }

  if (!banner) {
    banner = document.createElement("section");
    banner.id = "nv-death-restart-banner";
    banner.className = "event-panel nv-death-restart-banner";
    banner.setAttribute("role", "alertdialog");
    banner.setAttribute("aria-modal", "true");
    document.body.appendChild(banner);
  } else {
    banner.classList.add("nv-death-restart-banner");
  }

  const reasonText = gameState.deathReason || "Thân đạo sụp đổ giữa hư võng.";
  const recentLogs = Array.isArray(gameState.logs) ? gameState.logs.slice(0, 6) : [];
  banner.innerHTML = `
    <div class="nv-death-restart-card">
      <div class="event-title">[TỬ VONG] Đạo Tiêu Thân Tàn • Làm Lại Từ Đầu</div>
      <p class="event-desc"><strong>Nguyên nhân:</strong> ${reasonText}</p>
      <div class="option-list">
        <button id="btn-restart-perm" type="button" class="option-btn">Làm Lại Từ Đầu</button>
        <button id="btn-toggle-death-log" type="button" class="option-btn">Xem Lại Nhật Kí Tử Trận</button>
      </div>
      <div id="nv-death-log-box" class="event-desc" style="display: none; margin-top: 8px;">
        ${recentLogs.length ? recentLogs.map((l) => `<div>• ${l}</div>`).join("") : "Chưa có nhật kí gần nhất."}
      </div>
    </div>
  `;

  const restartBtn = document.getElementById("btn-restart-perm");
  if (restartBtn && !restartBtn.dataset.bound) {
    restartBtn.dataset.bound = "1";
    restartBtn.addEventListener("click", () => {
      if (restartBtn.disabled || restartBtn.dataset.pending === "1") return;
      restartBtn.disabled = true;
      restartBtn.dataset.pending = "1";
      if (typeof triggerGameFeedback === "function") {
        triggerGameFeedback("restart", "Đã khởi động lại hành trình");
      }
      if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.restartFromScratch === "function") {
        ELDRITCH_RULES_SYSTEM.restartFromScratch(gameState, typeof addLog === "function" ? addLog : null);
      } else if (typeof resetGameToStart === "function") {
        resetGameToStart();
      }
      render();
    });
  }

  const logToggleBtn = document.getElementById("btn-toggle-death-log");
  if (logToggleBtn && !logToggleBtn.dataset.bound) {
    logToggleBtn.dataset.bound = "1";
    logToggleBtn.addEventListener("click", () => {
      const box = document.getElementById("nv-death-log-box");
      if (!box) return;
      const isHidden = box.style.display === "none";
      box.style.display = isHidden ? "" : "none";
      logToggleBtn.textContent = isHidden ? "Ẩn Nhật Kí Tử Trận" : "Xem Lại Nhật Kí Tử Trận";
    });
  }
}

function getDaoGuiCombatButtonState(state, action, now = Date.now()) {
  const hpRatio = Number(state.hp || 0) / Math.max(1, Number(state.maxHp || 100));
  const fiveTier = DAOGUI_CONFIG.altarOffering.five.tier;
  const fifteenTier = DAOGUI_CONFIG.altarOffering.fifteen.tier;
  if (action === "offering") {
    if (state.hienTeStance === fifteenTier || state.hienTeStance === "triNhuan") return { disabled: true, label: "Hiến Tế", hint: "Đã hiến tối đa" };
    if (state.hienTeStance === fiveTier) return { disabled: false, label: `Hiến Tế • ${fiveTier}%`, hint: `Nâng lên ${fifteenTier}% • Trả phần chênh` };
    return { disabled: false, label: "Hiến Tế", hint: `Hiến ${fiveTier}% máu hiện tại` };
  }
  if (action === "tri-nhuan") {
    if (state.hienTeStance === "triNhuan") return { disabled: true, label: "Trí Nhuận Ngũ Hành", hint: "Đã dùng trong trận" };
    if (hpRatio >= DAOGUI_CONFIG.altarOffering.triNhuan.hpThreshold) return { disabled: true, label: "Trí Nhuận Ngũ Hành", hint: `Máu chưa dưới ${Math.round(DAOGUI_CONFIG.altarOffering.triNhuan.hpThreshold * 100)}%` };
    if (![fiveTier, fifteenTier].includes(state.hienTeStance)) return { disabled: true, label: "Trí Nhuận Ngũ Hành", hint: "Cần Hiến Tế trước" };
    if (typeof ORGAN_SYSTEM !== "undefined") {
      const avg = ORGAN_SYSTEM.getAverage(state);
      const need = ORGAN_CONFIG.unlockThresholds.triNhuan;
      if (avg < need) return { disabled: true, label: "Trí Nhuận Ngũ Hành", hint: `Cần Ngũ Tạng Hư Tổn TB ≥${need}% (hiện ${avg}%)` };
    }
    return { disabled: false, label: "Trí Nhuận Ngũ Hành", hint: "Đổi máu, Minh Tâm và ngũ tạng lấy uy năng" };
  }
  if (action === "dang-giai") {
    if (isDangGiaiActive(state, now)) {
      return { disabled: true, label: `Đăng Giai • ${formatDaoGuiRemaining(state.dangGiaiActiveUntil - now)}`, hint: "Đang trong thời gian hiệu lực" };
    }
    if (Number(state.dangGiaiCooldownUntil || 0) > now) {
      return { disabled: true, label: `Đăng Giai • ${formatDaoGuiRemaining(state.dangGiaiCooldownUntil - now)}`, hint: "Đang hồi chiêu" };
    }
    if (hpRatio >= DAOGUI_CONFIG.dangGiai.hpBelow) return { disabled: true, label: "Thương Khương Đăng Giai", hint: `Máu chưa dưới ${Math.round(DAOGUI_CONFIG.dangGiai.hpBelow * 100)}%` };
    if (Number(state.mutTaint || 0) <= DAOGUI_CONFIG.dangGiai.minMutTaint) return { disabled: true, label: "Thương Khương Đăng Giai", hint: `Dị Hóa phải trên ${DAOGUI_CONFIG.dangGiai.minMutTaint}` };
    if (Number(state.sanity || 0) < DAOGUI_CONFIG.dangGiai.minSanity) return { disabled: true, label: "Thương Khương Đăng Giai", hint: `Minh Tâm chưa đủ ${DAOGUI_CONFIG.dangGiai.minSanity}` };
    if (typeof ORGAN_SYSTEM !== "undefined") {
      const avg = ORGAN_SYSTEM.getAverage(state);
      const need = ORGAN_CONFIG.unlockThresholds.dangGiai;
      if (avg < need) return { disabled: true, label: "Thương Khương Đăng Giai", hint: `Cần Ngũ Tạng Hư Tổn TB ≥${need}% (hiện ${avg}%)` };
    }
    return { disabled: false, label: "Thương Khương Đăng Giai", hint: state.dangGiaiFreeNext ? "Lần kế tiếp miễn phí (vẫn tốn ngũ tạng)" : "Tốn 50 Minh Tâm + ngũ tạng" };
  }
  return { disabled: true, label: "", hint: "" };
}

function updateDaoGuiCombatButtonTimers() {
  const state = typeof gameState !== "undefined" ? gameState : null;
  if (!state) return;
  if (typeof expireDangGiaiWindow === "function") expireDangGiaiWindow(state);
  const now = Date.now();
  const profileWindow = document.querySelector("[data-daogui-profile-window]");
  const profileCooldown = document.querySelector("[data-daogui-profile-cooldown]");
  const profileFree = document.querySelector("[data-daogui-profile-free]");
  if (profileWindow) profileWindow.textContent = Number(state.dangGiaiActiveUntil || 0) > now
    ? `Còn ${formatDaoGuiRemaining(state.dangGiaiActiveUntil - now)}`
    : "Không hoạt động";
  if (profileCooldown) profileCooldown.textContent = Number(state.dangGiaiCooldownUntil || 0) > now
    ? formatDaoGuiRemaining(state.dangGiaiCooldownUntil - now)
    : "Sẵn sàng";
  if (profileFree) profileFree.textContent = state.dangGiaiFreeNext ? " • Lần kế miễn phí" : "";
  const fleeButton = document.getElementById("btn-flee");
  if (fleeButton && state.currentFoe) {
    const fleeBlocked = isDangGiaiActive(state, now);
    fleeButton.disabled = fleeBlocked || state.isDead || state.activeMinigame || state.lockedButtonIds.includes("btn-flee");
    const fleeHint = fleeButton.querySelector(".stage-action-sub");
    if (fleeHint) fleeHint.textContent = fleeBlocked ? "Đăng Giai khóa rút lui" : "Thoát địch • Có rủi ro";
  }
  ["offering", "tri-nhuan", "dang-giai"].forEach((action) => {
    const button = document.querySelector(`[data-daogui-action="${action}"]`);
    if (!button) return;
    const status = getDaoGuiCombatButtonState(state, action);
    button.disabled = status.disabled;
    const label = button.querySelector(".stage-action-name");
    const hint = button.querySelector(".stage-action-sub");
    if (label) label.textContent = status.label;
    if (hint) hint.textContent = status.hint;
  });
}

function renderStageActionBar(containerEl, state) {
  if (!containerEl || !state) return;
  const lockedIds = Array.isArray(state.lockedButtonIds) ? state.lockedButtonIds : [];
  const hasFoe = Boolean(state.currentFoe);
  const dead = Boolean(state.isDead) || Boolean(state.activeMinigame);
  const isKiemTu = state.branchId === "kiem-tu";
  const kiemTuSelfCost = isKiemTu ? getKiemTuSmiteSelfCost() : 0;
  const branchResource = typeof getBranchResourceSnapshot === "function"
    ? getBranchResourceSnapshot(state)
    : null;
  const resourceUnlocked = Boolean(branchResource && branchResource.unlocked);
  const smiteLabel = branchResource
    ? resourceUnlocked
      ? `${branchResource.actionLabel || (isKiemTu ? "Xuất Kiếm" : "Phá Tà")} (${branchResource.label} ${branchResource.value})`
      : "Phá Tà"
    : "Phá Tà";
  const smiteSub = resourceUnlocked && isKiemTu
    ? kiemTuSelfCost > 0
      ? `Tiêu hao toàn bộ • Tốn ${kiemTuSelfCost} HP`
      : branchResource?.actionHint || "Tiêu hao toàn bộ Kiếm Khí"
    : resourceUnlocked && branchResource
      ? branchResource.actionHint || "Tiêu hao tài nguyên nhánh"
      : "Tốn HP • Chuẩn";
  const showDaoGuiActions = hasFoe && isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.scripture, state);
  const isQuyTu = state.branchId === "quy-tu";
  const sealedQuyList = isQuyTu && typeof NGU_QUY_SYSTEM !== "undefined" ? NGU_QUY_SYSTEM.getSealed(state) : [];
  const daoguiOffering = getDaoGuiCombatButtonState(state, "offering");
  const daoguiTriNhuan = getDaoGuiCombatButtonState(state, "tri-nhuan");
  const daoguiDangGiai = getDaoGuiCombatButtonState(state, "dang-giai");

  containerEl.className = "stage-action-grid";
  containerEl.innerHTML = `
    <button id="btn-explore" type="button" class="stage-action-btn stage-action-primary" ${dead || lockedIds.includes("btn-explore") ? "disabled" : ""}>
      <span class="stage-action-name">Tiến Vào Ải</span>
      <span class="stage-action-sub">Khám phá khu • Địch / biến cố</span>
    </button>
    <button id="btn-normal-atk" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-normal-atk") ? "disabled" : ""}>
      <span class="stage-action-name">Đánh Thường</span>
      <span class="stage-action-sub">Không ô nhiễm</span>
    </button>
    <button id="btn-smite" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-smite") ? "disabled" : ""}>
      <span class="stage-action-name">${smiteLabel}</span>
      <span class="stage-action-sub">${smiteSub}</span>
    </button>
    <button id="btn-ghost" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-ghost") ? "disabled" : ""}>
      <span class="stage-action-name">Dẫn Quỷ</span>
      <span class="stage-action-sub">Mạnh • +Quỷ hóa</span>
    </button>
    <button id="btn-flee" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-flee") ? "disabled" : ""}>
      <span class="stage-action-name">Rút Lui</span>
      <span class="stage-action-sub">Thoát địch • Có rủi ro</span>
    </button>
    ${showDaoGuiActions ? `<div class="daogui-action-row">
      <button type="button" class="stage-action-btn daogui-action-btn" data-daogui-action="offering" ${daoguiOffering.disabled || dead ? "disabled" : ""}><span class="stage-action-name">${daoguiOffering.label}</span><span class="stage-action-sub">${daoguiOffering.hint}</span></button>
      <button type="button" class="stage-action-btn daogui-action-btn" data-daogui-action="tri-nhuan" ${daoguiTriNhuan.disabled || dead ? "disabled" : ""}><span class="stage-action-name">${daoguiTriNhuan.label}</span><span class="stage-action-sub">${daoguiTriNhuan.hint}</span></button>
      <button type="button" class="stage-action-btn daogui-action-btn" data-daogui-action="dang-giai" ${daoguiDangGiai.disabled || dead ? "disabled" : ""}><span class="stage-action-name">${daoguiDangGiai.label}</span><span class="stage-action-sub">${daoguiDangGiai.hint}</span></button>
    </div>` : ""}
    ${isQuyTu && hasFoe && sealedQuyList.length > 0 ? `<div class="daogui-action-row">
      ${sealedQuyList.map((e) => `<button type="button" class="stage-action-btn nguquy-action-btn" data-nguquy-skill="${e.id}" ${dead ? "disabled" : ""}><span class="stage-action-name">SM: ${e.def.name}</span><span class="stage-action-sub">Sống Lại ${e.revival}% • +Quỷ Hóa, tốn HP</span></button>`).join("")}
    </div>` : ""}
  `;

  const btnExplore = containerEl.querySelector("#btn-explore");
  const btnNormal = containerEl.querySelector("#btn-normal-atk");
  const btnSmite = containerEl.querySelector("#btn-smite");
  const btnGhost = containerEl.querySelector("#btn-ghost");
  const btnFlee = containerEl.querySelector("#btn-flee");

  if (btnExplore && typeof exploreStage === "function") {
    btnExplore.addEventListener("click", () => {
      exploreStage();
      if (typeof render === "function") render();
    });
  }
  if (btnNormal && typeof performNormalAttack === "function") {
    btnNormal.addEventListener("click", () => {
      performNormalAttack();
      if (typeof render === "function") render();
    });
  }
  if (btnSmite && typeof performSmite === "function") {
    btnSmite.addEventListener("click", () => {
      performSmite();
      if (typeof render === "function") render();
    });
  }
  if (btnGhost && typeof performGhostAttack === "function") {
    btnGhost.addEventListener("click", () => {
      performGhostAttack();
      if (typeof render === "function") render();
    });
  }
  if (btnFlee && typeof performFlee === "function") {
    btnFlee.addEventListener("click", () => {
      performFlee();
      if (typeof render === "function") render();
    });
  }
  containerEl.querySelectorAll("button[data-daogui-action]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof useDaoguiCombatAction === "function") useDaoguiCombatAction(button.dataset.daoguiAction);
    });
  });
  containerEl.querySelectorAll("button[data-nguquy-skill]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof performUseNguQuySkill === "function") performUseNguQuySkill(button.dataset.nguquySkill);
    });
  });
}

if (typeof window !== "undefined") window.setInterval(updateDaoGuiCombatButtonTimers, 1000);
