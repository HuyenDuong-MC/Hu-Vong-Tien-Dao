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

function isGoldenCoreUnlocked(realm) {
  const realmName = String((realm && realm.name) || "").toLowerCase();
  if (realmName.includes("kim đan")) return true;
  if (typeof gameState.realmIndex === "number" && gameState.realmIndex >= 2) return true;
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

function getGhostStateLabel(val) {
  const num = Number(val || 0);
  if (typeof getGhostStatus === "function") {
    const st = getGhostStatus(num);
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
      debuffs: Array.isArray(st.debuffs) ? st.debuffs : st.note ? [st.note] : []
    };
  }
  if (num >= 90) {
    return {
      text: "Quỷ Xâm Thực 50/50",
      cls: "state-lethal",
      debuffs: ["50% Quỷ Dị Xâm Thực bạo tử • Mất 6 Minh Tâm/lượt • Nhận +40% sát thương"]
    };
  }
  if (num >= 75) {
    return {
      text: "Quỷ Khí Tràn Ngập",
      cls: "state-critical",
      debuffs: ["Mất 4 Minh Tâm/lượt • Đột phá +35% rủi ro • Nhận +25% sát thương"]
    };
  }
  if (num >= 45) {
    return {
      text: "Xung Kích",
      cls: "state-danger",
      debuffs: ["Mất 2 Minh Tâm/lượt • Đột phá +15% rủi ro • Nhận +15% sát thương"]
    };
  }
  if (num >= 20) {
    return {
      text: "Quỷ Khí Bén",
      cls: "state-warn",
      debuffs: ["Tu luyện -10% hiệu suất • Mất 1 Minh Tâm/lượt • 25% ảo giác"]
    };
  }
  return { text: "Tâm Ổn", cls: "state-calm", debuffs: [] };
}

function getMutStateLabel(val) {
  const num = Number(val || 0);
  if (typeof getMutStatus === "function") {
    const st = getMutStatus(num);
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
      debuffs: Array.isArray(st.debuffs) ? st.debuffs : st.note ? [st.note] : []
    };
  }
  if (num >= 90) {
    return {
      text: "Trọc Thể 50/50",
      cls: "state-lethal",
      debuffs: ["50% Ô Nhiễm Trọc Thể hóa quái mà chết • -50% hồi máu • +25% sát thương nhận"]
    };
  }
  if (num >= 75) {
    return {
      text: "Dị Hóa Sâu Sắc",
      cls: "state-critical",
      debuffs: ["-50% hồi máu • +25% sát thương nhận • Chảy máu 0.3s"]
    };
  }
  if (num >= 45) {
    return {
      text: "Biến Dị",
      cls: "state-danger",
      debuffs: ["-50% hồi máu • +25% sát thương nhận • Chảy máu 0.3s"]
    };
  }
  if (num >= 20) {
    return {
      text: "Hơi Biến",
      cls: "state-warn",
      debuffs: ["-25% hồi máu • +5% sát thương nhận"]
    };
  }
  return { text: "Thể Toàn", cls: "state-calm", debuffs: [] };
}

function renderCorruptionDebuffBox(gState, mState, gVal, mVal) {
  const box = document.getElementById("corruption-debuff-panel");
  if (!box) return;

  const rows = [
    ...gState.debuffs.map((d) => ({
      kind: "ghost",
      tag: `Quỷ Hóa ${gVal}% • ${gState.text}`,
      text: d
    })),
    ...mState.debuffs.map((d) => ({
      kind: "mut",
      tag: `Dị Hóa ${mVal}% • ${mState.text}`,
      text: d
    }))
  ];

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

function renderInitModal() {
  const modal = document.getElementById("init-modal");
  if (!modal) return;
  modal.classList.toggle("is-open", !gameState.started);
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
  attrList.innerHTML = "";

  Object.keys(GAME_DATA.attrLabels).forEach((key) => {
    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `
      <span>${GAME_DATA.attrLabels[key]}: <strong>${gameState.attrs[key]}</strong></span>
      <span>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="-1">-</button>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="1">+</button>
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

function renderProfileTab() {
  const container = document.getElementById("profile-tab-content");
  if (!container) return;

  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : null;
  const branch = typeof getCurrentBranch === "function" ? getCurrentBranch() : null;

  const rootText = gameState.root
    ? `${gameState.root.name} (${gameState.root.quality} • ${gameState.root.category} • Tu Vi x${gameState.root.xpMult})`
    : "Chưa rõ";

  const traitText = gameState.innateTrait
    ? `${gameState.innateTrait.name}${gameState.innateTrait.desc ? ` — ${gameState.innateTrait.desc}` : ""}`
    : "Chưa rõ";

  const attrCards = Object.keys((GAME_DATA && GAME_DATA.attrLabels) || {})
    .map(
      (k) => `
      <div class="attr-pill">
        <span>${GAME_DATA.attrLabels[k]}</span>
        <strong>${gameState.attrs[k]}</strong>
      </div>
    `
    )
    .join("");

  container.innerHTML = `
    <div class="profile-stack">
      <section class="profile-card">
        <div class="section-label">Căn Cơ &amp; Bản Mệnh</div>
        <div class="profile-row-item">
          <span class="profile-row-label">Nhánh &amp; Cảnh Giới</span>
          <div><strong>${branch ? branch.name : "Chưa rõ"}</strong>${realm ? ` • ${realm.name} (Tầng ${realm.floor})` : ""}</div>
        </div>
        <div class="profile-row-item">
          <span class="profile-row-label">Linh Căn</span>
          <div><strong>${rootText}</strong></div>
        </div>
        <div class="profile-row-item">
          <span class="profile-row-label">Thiên Sinh Tính Trạng</span>
          <div><strong>${traitText}</strong></div>
        </div>
      </section>

      <section class="profile-card">
        <div class="section-label">Thuộc Tính Nhân Vật</div>
        <div class="attr-grid">${attrCards}</div>
      </section>

      <section class="profile-card">
        <div class="section-label">Tình Trạng Ô Nhiễm</div>
        <div class="event-desc" style="margin-bottom: 0;">
          Quỷ Hóa: <strong>${gameState.ghostTaint}</strong> / 100 • Dị Hóa: <strong>${gameState.mutTaint}</strong> / 100
        </div>
      </section>
    </div>
  `;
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
    .map((z, idx) => {
      const isCurrent = idx === gameState.zoneIndex;
      const canEnter =
        typeof canEnterMapZone === "function"
          ? canEnterMapZone(z, gameState)
          : (currentRealm.floor || 1) >= (z.minFloor || 1);
      const reqText = z.minFloor ? `Tầng ${z.minFloor}+` : "Tầng 1+";
      const dangerText = z.danger || z.dangerLabel || "Không rõ";

      return `
        <button
          type="button"
          class="map-zone-card ${isCurrent ? "is-current" : ""} ${!canEnter ? "is-locked" : ""}"
          data-map-zone="${z.id || idx}"
          ${!canEnter ? "disabled" : ""}
        >
          <div class="map-zone-top">
            <span>${z.name}</span>
            <span class="map-zone-sub">${reqText}</span>
          </div>
          <div class="map-zone-sub">${isCurrent ? "Đang ở đây • " : ""}Nguy hiểm: ${dangerText}</div>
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
          gameState.zoneIndex = idx;
          gameState.currentFoe = null;
          gameState.activeScenario = null;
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
      const disabled = !rec.canCraft || (gameState.devouredTurnsLeft || 0) > 0;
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
  renderInitModal();
  setActiveTab(activeTab);
  renderProfileTab();
  renderWorldMap();
  renderCraftingInInventoryTab();

  const realm = getCurrentRealm();
  const branch = getCurrentBranch();
  const zones = getUiZones();
  const branchRealms = getUiBranchRealms();
  const allItems = getUiSmAndItems();
  const zone = zones[gameState.zoneIndex] || zones[0] || { name: "Vọng Thê Biên Giới" };

  document.getElementById("realm-badge").textContent = `${realm.name} • Tầng ${realm.floor}`;
  const tuviRealmSub = document.getElementById("tuvi-realm-sub");
  if (tuviRealmSub) {
    tuviRealmSub.textContent = `(${realm.name} • Tầng ${realm.floor})`;
  }

  document.getElementById("hp-text").textContent = `${gameState.hp} / ${gameState.maxHp}`;
  document.getElementById("hp-bar").style.width = `${Math.max(0, Math.min(100, (gameState.hp / gameState.maxHp) * 100))}%`;

  document.getElementById("sanity-text").textContent = `${gameState.sanity} / ${gameState.maxSanity}`;
  document.getElementById("sanity-bar").style.width = `${Math.max(0, Math.min(100, (gameState.sanity / gameState.maxSanity) * 100))}%`;

  document.getElementById("xp-text").textContent = `${gameState.xp} / ${realm.xpReq}`;
  document.getElementById("xp-bar").style.width = `${Math.max(0, Math.min(100, (gameState.xp / realm.xpReq) * 100))}%`;

  const gVal = Number(gameState.ghostTaint || 0);
  const mVal = Number(gameState.mutTaint || 0);

  document.getElementById("ghost-taint-text").textContent = `${gVal} / 100`;
  document.getElementById("ghost-taint-bar").style.width = `${Math.max(0, Math.min(100, gVal))}%`;
  const gState = getGhostStateLabel(gVal);
  const gEl = document.getElementById("ghost-taint-state");
  if (gEl) {
    gEl.textContent = gState.text;
    gEl.className = `taint-state ${gState.cls}`;
  }

  document.getElementById("mut-taint-text").textContent = `${mVal} / 100`;
  document.getElementById("mut-taint-bar").style.width = `${Math.max(0, Math.min(100, mVal))}%`;
  const mState = getMutStateLabel(mVal);
  const mEl = document.getElementById("mut-taint-state");
  if (mEl) {
    mEl.textContent = mState.text;
    mEl.className = `taint-state ${mState.cls}`;
  }

  renderCorruptionDebuffBox(gState, mState, gVal, mVal);

  // Chủ tu hiển thị gọn kế bên chữ CHỈ SỐ NV
  document.getElementById("enemy-hp-text").textContent = `${gameState.branchCore} / ${gameState.branchMaxCore}`;
  document.getElementById("enemy-name").textContent = branch.name;
  document.getElementById("enemy-desc").textContent = branch.desc;
  document.getElementById("enemy-hp-bar").style.width = `${Math.max(0, Math.min(100, (gameState.branchCore / gameState.branchMaxCore) * 100))}%`;

  const branchBarWrap = document.getElementById("inline-branch-bar-wrap");
  if (branchBarWrap) {
    branchBarWrap.style.display = isGoldenCoreUnlocked(realm) ? "" : "none";
  }

  document.getElementById("zone-label").textContent = `Khu: ${zone.name}`;
  document.getElementById("encounter-badge").textContent = gameState.currentFoe
    ? `${gameState.currentFoe.kind}: ${gameState.currentFoe.name} (${gameState.currentFoe.hp} HP)`
    : gameState.activeScenario
      ? gameState.activeScenario.step === 0
        ? "Ngưỡng cửa vào ải"
        : `Biến cố • Bước ${gameState.activeScenario.step}`
      : "Chưa chạm trán";

  const eventPanel = document.getElementById("event-panel");
  const optList = document.getElementById("option-list");
  const titleEl = document.getElementById("event-title");
  const descEl = document.getElementById("event-desc");
  optList.innerHTML = "";

  const foeHud = document.getElementById("foe-hud");
  const foeHpText = document.getElementById("foe-hp-text");
  const foeHpBar = document.getElementById("foe-hp-bar");
  const foeHudLabel = document.getElementById("foe-hud-label");

  if (gameState.activeScenario) {
    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "none";
    titleEl.textContent = gameState.activeScenario.title;
    descEl.textContent = gameState.activeScenario.desc;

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

    titleEl.textContent = `Đụng Độ: ${foe.name}`;
    descEl.textContent = `Loại: ${foe.kind} • Công: ${foe.atk}. Hãy dùng Đánh Thường, Phá Tà, Dẫn Quỷ hoặc Vật Phẩm để ứng chiến.`;
  } else {
    if (eventPanel) eventPanel.style.display = "none";
    if (foeHud) foeHud.style.display = "none";
    titleEl.textContent = "";
    descEl.textContent = "";
  }

  const stageActionBox = document.getElementById("stage-action-bar");
  if (stageActionBox && typeof renderStageActionBar === "function") {
    renderStageActionBar(stageActionBox, gameState);
  }

  const btBtn = document.getElementById("btn-breakthrough");
  const canBreak = gameState.xp >= realm.xpReq && gameState.realmIndex < branchRealms.length - 1;
  btBtn.classList.toggle("is-locked", !canBreak);
  btBtn.classList.toggle("is-ready", canBreak);

  document.querySelectorAll(".controls .btn, #stage-action-bar .stage-action-btn").forEach((btn) => {
    if (btn.id === "btn-normal-atk" || btn.id === "btn-smite" || btn.id === "btn-ghost") {
      const noFoe = !gameState.currentFoe;
      const lockedByDevour = Boolean(gameState.isDead) || gameState.lockedButtonIds.includes(btn.id);
      btn.disabled = noFoe || lockedByDevour;
      btn.classList.toggle("is-locked", lockedByDevour);
      return;
    }
    const lockedByDevour = Boolean(gameState.isDead) || gameState.lockedButtonIds.includes(btn.id);
    btn.disabled = lockedByDevour;
    if (btn.id !== "btn-breakthrough") {
      btn.classList.toggle("is-locked", lockedByDevour);
    }
  });

  const smGrid = document.getElementById("sm-item-grid");
  smGrid.innerHTML = "";
  if (gameState.inventory.length === 0) {
    smGrid.innerHTML = `<div class="event-desc" style="grid-column: 1 / -1;">Kho đồ hiện trống. Hãy đi ải hoặc gặp cơ duyên để thu thập SM / Vật phẩm.</div>`;
  } else {
    gameState.inventory.forEach((itemId) => {
      const item = allItems.find((i) => i.id === itemId);
      if (!item) return;
      const unlocked = !gameState.isDead && item.canUse(gameState) && gameState.devouredTurnsLeft === 0;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn ${unlocked ? "" : "is-locked"}`;
      b.disabled = !unlocked;
      b.innerHTML = `<strong>${item.name}</strong><span>${item.tag} • ${item.condText}</span>`;
      b.addEventListener("click", () => {
        useSmOrItem(item.id);
        render();
      });
      smGrid.appendChild(b);
    });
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

function renderDeathRestartBanner() {
  const shell = document.querySelector(".game-shell");
  if (!shell) return;

  let banner = document.getElementById("nv-death-restart-banner");
  if (!gameState.isDead) {
    if (banner) banner.remove();
    return;
  }

  if (!banner) {
    banner = document.createElement("section");
    banner.id = "nv-death-restart-banner";
    banner.className = "event-panel";
    shell.prepend(banner);
  }

  const reasonText = gameState.deathReason || "Thân đạo sụp đổ giữa hư võng.";
  const recentLogs = Array.isArray(gameState.logs) ? gameState.logs.slice(0, 6) : [];
  banner.innerHTML = `
    <div class="event-title">[TỬ VONG] Đạo Tiêu Thân Tàn • Làm Lại Từ Đầu</div>
    <p class="event-desc"><strong>Nguyên nhân:</strong> ${reasonText}</p>
    <div class="option-list">
      <button id="btn-restart-perm" type="button" class="option-btn">Làm Lại Từ Đầu</button>
      <button id="btn-toggle-death-log" type="button" class="option-btn">Xem Lại Nhật Kí Tử Trận</button>
    </div>
    <div id="nv-death-log-box" class="event-desc" style="display: none; margin-top: 8px;">
      ${recentLogs.length ? recentLogs.map((l) => `<div>• ${l}</div>`).join("") : "Chưa có nhật kí gần nhất."}
    </div>
  `;

  const restartBtn = document.getElementById("btn-restart-perm");
  if (restartBtn && !restartBtn.dataset.bound) {
    restartBtn.dataset.bound = "1";
    restartBtn.addEventListener("click", () => {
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

function renderStageActionBar(containerEl, state) {
  if (!containerEl || !state) return;
  const lockedIds = Array.isArray(state.lockedButtonIds) ? state.lockedButtonIds : [];
  const hasFoe = Boolean(state.currentFoe);
  const dead = Boolean(state.isDead);

  containerEl.className = "stage-action-grid";
  containerEl.innerHTML = `
    <button id="btn-explore" type="button" class="stage-action-btn stage-action-primary" ${dead || lockedIds.includes("btn-explore") ? "disabled" : ""}>
      <span class="stage-action-name">Tiến Vào Ải</span>
      <span class="stage-action-sub">Khám phá khu • Gặp địch / biến cố</span>
    </button>
    <button id="btn-normal-atk" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-normal-atk") ? "disabled" : ""}>
      <span class="stage-action-name">Đánh Thường</span>
      <span class="stage-action-sub">Không ô nhiễm</span>
    </button>
    <button id="btn-smite" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-smite") ? "disabled" : ""}>
      <span class="stage-action-name">Phá Tà</span>
      <span class="stage-action-sub">-12 HP • Chuẩn</span>
    </button>
    <button id="btn-ghost" type="button" class="stage-action-btn" ${dead || !hasFoe || lockedIds.includes("btn-ghost") ? "disabled" : ""}>
      <span class="stage-action-name">Dẫn Quỷ</span>
      <span class="stage-action-sub">Mạnh • +Quỷ hóa</span>
    </button>
  `;

  const btnExplore = containerEl.querySelector("#btn-explore");
  const btnNormal = containerEl.querySelector("#btn-normal-atk");
  const btnSmite = containerEl.querySelector("#btn-smite");
  const btnGhost = containerEl.querySelector("#btn-ghost");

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
}
