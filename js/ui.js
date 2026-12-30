let activeTab = "stage";
let _nguyenAnhHubAutoOpened = false;
let activeLogFilter = "all";
let quickSlotPickerOpen = false;
let activeInventoryFilter = "all";
let craftingPanelCollapsed = false;

const INVENTORY_FILTERS = [
  { id: "all", label: "Tất cả" },
  { id: "usable", label: "Dùng ngay" },
  { id: "consumable", label: "Đan & Phù" },
  { id: "sm", label: "Thần Thông" },
  { id: "material", label: "Vật liệu" },
  { id: "equip", label: "Trang bị" }
];

function isLandscapeLayout() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(min-width: 780px), (orientation: landscape) and (min-width: 640px)").matches;
}

function classifyLogEntry(line) {
  const s = String(line || "");
  if (/Chiến lợi phẩm|Cơ duyên|Nhặt được|Thiên Lôi Dịch|Chế tạo thành công|thu được \[|Tàn Quyển|Ghép Bí Kíp|Lĩnh ngộ Công Pháp|Lĩnh ngộ Tâm Pháp|Luyện Đan Thành Công|ĐAN VƯỢT PHẨM|Đúc Lò Cực Ác Thành Công|Lò Luyện Đan|Dược Viên|ĐỘT BIẾN LINH DƯỢC|Linh Dược|Thu Phục Dị Hỏa|Kỳ Ngộ Dị Hỏa|Hỏa Chủng|Kế Thừa Tâm Pháp/.test(s)) return "log-loot";
  if (/Thiên Tượng|Lôi Vũ|Hứng Lôi Dịch|Huyết Vụ|Sương Xám|Cầu Lôi Phù|ĐAN LÔI/.test(s)) return "log-weather";
  if (/TỬ VONG|Phản phệ|Phản Phệ|NỔ LÒ|QUỶ DỊ THÔN PHỆ|HẮC TRIỀU|Suy Kiệt|Dị Biến Khu Vực|Sống Lại|Dư Hỏa Đan Dược|Dị Hỏa Thoát Khỏi|TẨU HỎA|ĐỘC PHÁT|HỤT PHÁ CHIÊU|Trọng Thương|Hao Mòn Lò|Uy Áp/.test(s)) return "log-danger";
  if (/Đánh trúng|Hạ gục|phản công|Chiêu thức|Đụng Độ|Gặp |Rút lui|CHẠM TRÁN|PHÁ CHIÊU|Phản Chấn|Hút Hồn|Thiêu Mạch|SÁT CHIÊU BOSS/.test(s)) return "log-combat";
  if (/Tu luyện|Đột phá|Tĩnh tâm|Dưỡng khí|Tu Vi|Kim Đan|vận chuyển Công Pháp|Đan Đạo Tinh Tiến|Tâm Pháp|Thông Thạo|Nhịp Đốn Ngộ|Cổng Đột Phá|Nhịp Điều Hỏa|Đa Trọng Lôi Kiếp|Bất Ổn Kinh Mạch|Hiệu lực:/.test(s)) return "log-cultivate";
  return "";
}

function matchesLogFilter(line, filter) {
  if (!filter || filter === "all") return true;
  const cls = classifyLogEntry(line);
  if (filter === "combat") return cls === "log-combat" || cls === "log-danger";
  if (filter === "cultivate") return cls === "log-cultivate" || cls === "log-weather";
  if (filter === "loot") return cls === "log-loot" || cls === "log-weather";
  return true;
}

const QUICK_USE_PRIORITY_AUTO = ["cau-loi-phu", "thanh-tam-dan", "vp-thanh-tam-phu", "vp-hoi-xuan-linh-tieu", "vp-cuu-menh-huyet-ngoc", "ho-than-dan", "tran-ma-phu", "vp-huyet-hoan", "tieu-duong-tang-dan"];

function isQuickSkillItem(item) {
  return Boolean(item && (String(item.id).startsWith("sm-") || item.consumable === false));
}

function evaluateQuickItemUsability(item, state, qty) {
  if (!item) return { usable: false, reason: "Trống" };
  if (!state) return { usable: false, reason: "Chưa sẵn" };
  if (state.isDead || Number(state.hp) <= 0) return { usable: false, reason: "Tử vong" };
  if (state.activeMinigame || state.activeTribulation) return { usable: false, reason: "Đang bận" };
  if ((state.devouredTurnsLeft || 0) > 0) return { usable: false, reason: "Bị nuốt" };
  if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, state)) {
    return { usable: false, reason: "Sai nhánh" };
  }
  if (!isQuickSkillItem(item) && Number(qty || 0) <= 0) return { usable: false, reason: "Hết" };
  if (isQuickSkillItem(item) && Number(qty || 0) <= 0) return { usable: false, reason: "Chưa có" };
  if (typeof item.canUse !== "function" || !item.canUse(state)) {
    return { usable: false, reason: item.condText || "Chưa đủ ĐK" };
  }
  return { usable: true, reason: "" };
}

function getQuickUseCandidates(state) {
  const allItems = getUiSmAndItems();
  const counts = Object.create(null);
  (state.inventory || []).forEach((id) => {
    counts[id] = (counts[id] || 0) + 1;
  });
  const seen = new Set();
  const list = [];
  Object.keys(counts).forEach((id) => {
    if (seen.has(id)) return;
    const item = allItems.find((x) => x.id === id);
    if (!item || item.isMaterial || typeof item.canUse !== "function") return;
    if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, state)) return;
    seen.add(id);
    list.push({ item, count: counts[id] });
  });
  return list;
}

function getQuickSlotCandidates(state, kind) {
  const list = getQuickUseCandidates(state);
  if (kind === "skill") return list.filter((c) => isQuickSkillItem(c.item));
  if (kind === "consumable") return list.filter((c) => !isQuickSkillItem(c.item));
  return list;
}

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
  activeTab = "stage";
  const stagePane = document.getElementById("pane-stage");
  if (stagePane) stagePane.classList.add("is-open");

  if (typeof CLOUD_UI !== "undefined" && typeof CLOUD_UI.onTabChange === "function") {
    CLOUD_UI.onTabChange(tabName);
  }
  if (typeof MARKET_UI !== "undefined" && typeof MARKET_UI.onTabChange === "function") {
    MARKET_UI.onTabChange(tabName);
  }
  if (typeof MIND_METHODS_UI !== "undefined" && typeof MIND_METHODS_UI.onTabChange === "function") {
    MIND_METHODS_UI.onTabChange(tabName);
  }
  if (typeof DIFFICULTY_UI !== "undefined" && typeof DIFFICULTY_UI.onTabChange === "function") {
    DIFFICULTY_UI.onTabChange(tabName);
  }
  if (typeof gameState !== "undefined" && typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.sync === "function") {
    PIXEL_MAP.sync(gameState);
  }
  if (typeof document !== "undefined" && document.body) {
    const hudOn = Boolean(typeof HUD2D_CONTROLLER !== "undefined" && HUD2D_CONTROLLER.isAttached && HUD2D_CONTROLLER.isAttached());
    document.body.classList.toggle("hv-fullscreen-map", hudOn);
    if (tabName && tabName !== "stage" && hudOn && typeof HUD2D_CONTROLLER.openHubTab === "function") {
      HUD2D_CONTROLLER.openHubTab(tabName);
    }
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
  if (tuviRealmSub) tuviRealmSub.textContent = `${realmTitle} • Tầng ${realm.floor}`;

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
  if (xpText) xpText.textContent = `${shownXp} / ${xpReq}${surplusXp > 0 ? ` (+${surplusXp})` : ""}`;
  if (xpBar) xpBar.style.width = `${(shownXp / xpReq) * 100}%`;

  const ltValEl = document.getElementById("linh-thach-val");
  if (ltValEl && typeof ECONOMY_HELPERS !== "undefined") {
    const lt = ECONOMY_HELPERS.getLinhThach(gameState);
    if (typeof ECONOMY_HELPERS.formatLinhThachHtml === "function") {
      ltValEl.innerHTML = ECONOMY_HELPERS.formatLinhThachHtml(lt, { compact: true });
    } else {
      ltValEl.textContent = `${lt.toLocaleString("vi-VN")} Hạ`;
    }
  }

  const blSideEl = document.getElementById("manual-backlash-sidebar");
  if (blSideEl && typeof MANUALS_SYSTEM !== "undefined") {
    const bl = MANUALS_SYSTEM.getBacklashStatus(gameState);
    blSideEl.hidden = !bl.active;
    if (bl.active) {
      blSideEl.textContent = `⚠ Phản Phệ Vượt Cảnh (+${bl.maxExcess} bậc): +${Math.round(bl.damageTakenBonus * 100)}% ST nhận, +${bl.mutGainPerTurn} Dị Hóa/lượt`;
    }
  }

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

  // 2c. Chọn Nghề Khởi Đầu (1 lần duy nhất khi tạo nhân vật mới — không hiện lại cho save cũ)
  let starterBox = document.getElementById("starter-prof-choices");
  if (!starterBox && traitPreview && traitPreview.parentElement) {
    const sBlock = document.createElement("div");
    sBlock.className = "sub-section";
    sBlock.innerHTML = `
      <div class="section-label">2c. Chọn Nghề Khởi Đầu (1 lần — có thể học thêm nghề thứ 2 sau)</div>
      <div id="starter-prof-choices" class="choice-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;"></div>
    `;
    traitPreview.parentElement.after(sBlock);
    starterBox = document.getElementById("starter-prof-choices");
  }
  if (starterBox && typeof PROFESSION_CONFIG !== "undefined" && Array.isArray(PROFESSION_CONFIG.PROFESSIONS)) {
    const selId = typeof gameState._pendingStarterProfId === "string" ? gameState._pendingStarterProfId : "none";
    const rootNameNow = gameState.root && gameState.root.name ? String(gameState.root.name) : "";
    starterBox.innerHTML = "";
    PROFESSION_CONFIG.PROFESSIONS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isCompat = Boolean(rootNameNow && Array.isArray(p.starterAffinityRoots) && p.starterAffinityRoots.includes(rootNameNow));
      const isSel = selId === p.id;
      btn.className = `choice-chip ${isSel ? "is-selected" : ""}`;
      btn.disabled = !p.starterEnabled;
      btn.style.textAlign = "left";
      btn.style.padding = "6px 8px";
      if (!p.starterEnabled) btn.style.opacity = "0.58";
      const compatBadge = isCompat ? ' <span style="color:#5ff5dc;font-size:10px;border:1px solid rgba(95,245,220,0.45);border-radius:4px;padding:0 4px;">Tương hợp</span>' : "";
      const lockBadge = !p.starterEnabled ? ' <span style="color:#94a3b8;font-size:10px;">🔒</span>' : "";
      btn.innerHTML = `<strong>${p.name} • ${p.starterLabel || ""}</strong>${compatBadge}${lockBadge}<br><small style="color:#b8c1c9;line-height:1.25;display:inline-block;">${p.starterNote || ""}</small>`;
      if (p.starterEnabled) {
        btn.addEventListener("click", () => {
          gameState._pendingStarterProfId = p.id;
          render();
        });
      }
      starterBox.appendChild(btn);
    });
    const noneBtn = document.createElement("button");
    noneBtn.type = "button";
    noneBtn.className = `choice-chip ${selId === "none" ? "is-selected" : ""}`;
    noneBtn.style.gridColumn = "1 / -1";
    noneBtn.style.padding = "6px 8px";
    noneBtn.innerHTML = `<strong>Chưa chọn (Tán Tu)</strong> — <small>Tự do khám phá, sau này tự vào Hành Trấn bái sư</small>`;
    noneBtn.addEventListener("click", () => {
      gameState._pendingStarterProfId = "none";
      render();
    });
    starterBox.appendChild(noneBtn);
  }

  document.getElementById("attr-points").textContent = String(gameState.freeAttrPoints);
  const attrList = document.getElementById("attr-list");
  attrList.className = "option-list nv-grid-2col attr-grid";
  attrList.setAttribute("data-attr-grid", "1");

  const attrSteps = typeof ATTR_ALLOC_STEPS !== "undefined" ? ATTR_ALLOC_STEPS : [1, 10, 100, "MAX"];
  const activeStep = typeof getAttrAllocStep === "function" ? getAttrAllocStep() : 1;
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  const softStart =
    (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.softCapStart)) ||
    (typeof ATTR_SOFT_CAP_START !== "undefined" ? ATTR_SOFT_CAP_START : 550);
  const freePts = Math.max(0, Math.floor(Number(gameState.freeAttrPoints || 0)));

  let stepBar = document.getElementById("setup-attr-step-bar");
  if (!stepBar && attrList.parentNode) {
    stepBar = document.createElement("div");
    stepBar.id = "setup-attr-step-bar";
    stepBar.className = "hv-attr-step-bar is-setup";
    stepBar.setAttribute("role", "group");
    stepBar.setAttribute("aria-label", "Bước cộng thuộc tính");
    attrList.parentNode.insertBefore(stepBar, attrList);
    stepBar.addEventListener("click", (event) => {
      const btn = event.target?.closest?.("button[data-attr-step]");
      if (!btn) return;
      if (typeof setAttrAllocStep === "function") setAttrAllocStep(btn.dataset.attrStep);
      render();
    });
  }
  if (stepBar) {
    stepBar.innerHTML = attrSteps.map((st) => {
      const label = st === "MAX" ? "Max" : `x${st}`;
      const active = String(activeStep) === String(st);
      return `<button type="button" class="choice-chip hv-attr-step-chip${active ? " is-active" : ""}" data-attr-step="${st}" aria-pressed="${active ? "true" : "false"}">${label}</button>`;
    }).join("");
  }

  attrList.innerHTML = "";
  Object.keys(GAME_DATA.attrLabels).forEach((key) => {
    const row = document.createElement("div");
    const curVal = Number(gameState.attrs[key] || 0);
    const isSoftCapped = curVal > softStart;
    row.className = `stat-row nv-attr-cell${isSoftCapped ? " is-softcapped" : ""}`;
    const preview = typeof computeAttrAllocPreview === "function"
      ? computeAttrAllocPreview(key, gameState, activeStep)
      : {
          pointsToSpend: Math.min(activeStep === "MAX" ? freePts : Number(activeStep) || 1, freePts, Math.max(0, attrCap - curVal)),
          statDelta: Math.min(activeStep === "MAX" ? freePts : Number(activeStep) || 1, freePts, Math.max(0, attrCap - curVal))
        };
    const canSpend = freePts > 0 && curVal < attrCap && preview.pointsToSpend > 0;
    const allocCount = Math.max(0, Math.floor(Number(gameState.allocatedAttrs?.[key] || 0)));
    const softTag = isSoftCapped
      ? ` <span class="hv-softcap-tag" title="Vượt mốc mềm ${softStart} (phần vượt hiệu suất 40%)">550+</span>`
      : "";
    const addLabel = !canSpend || activeStep === 1 ? "+" : `+${preview.pointsToSpend}`;
    const addTip = canSpend
      ? `Cộng +${preview.statDelta} ${GAME_DATA.attrLabels[key]} (tốn ${preview.pointsToSpend} điểm)`
      : (curVal >= attrCap ? `Đã chạm trần ${attrCap}` : "Hết điểm thuộc tính");
    const subArg = activeStep === "MAX" ? "-MAX" : String(-Number(activeStep || 1));
    row.innerHTML = `
      <span>${GAME_DATA.attrLabels[key]}: <strong>${curVal}</strong>${softTag}</span>
      <span>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="${subArg}" title="Hoàn điểm ${GAME_DATA.attrLabels[key]}" ${allocCount > 0 ? "" : "disabled"}>-</button>
        <button type="button" class="choice-chip attr-step-btn" data-attr="${key}" data-d="${activeStep}" title="${addTip}" ${canSpend ? "" : "disabled"}>${addLabel}</button>
      </span>
    `;
    attrList.appendChild(row);
  });

  if (!attrList.dataset.attrDelegated) {
    attrList.dataset.attrDelegated = "1";
    attrList.addEventListener("click", (event) => {
      const b = event.target?.closest?.("button[data-attr]");
      if (!b || b.disabled) return;
      const rawDelta = b.dataset.d;
      const arg = rawDelta === "MAX" || rawDelta === "-MAX" ? rawDelta : Number(rawDelta);
      adjustFreeAttr(b.dataset.attr, arg);
      render();
    });
  }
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
  const safeHubId = (typeof PIXEL_MAP_DATA !== "undefined" && PIXEL_MAP_DATA.SAFE_HUB_ID) || "hanh-tran-bien-gioi";
  const inSafeHub = Boolean(
    typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.isInSafeHub === "function"
      ? PIXEL_MAP.isInSafeHub()
      : (gameState.pixelMapSafeHub === true || (gameState.pixelMapPos && gameState.pixelMapPos.zoneId === safeHubId))
  );

  const safeHubCardHtml = `
    <button
      type="button"
      class="map-zone-card map-zone-card-safehub ${inSafeHub ? "is-current" : ""}"
      data-map-safehub="${safeHubId}"
    >
      <div class="map-zone-top">
        <span class="map-zone-name"><span class="hv-map-ico" aria-hidden="true">◈</span><span>Hành Trấn Biên Giới (An Toàn)</span></span>
        <span class="map-zone-status ${inSafeHub ? "is-current" : "is-open"}">${inSafeHub ? "Đang ở trấn" : "Khu an toàn"}</span>
      </div>
      <div class="map-zone-sub">An toàn tuyệt đối • Không chạm trán yêu tà • Quảng trường &amp; Cổng Thành</div>
    </button>
  `;

  const combatZonesHtml = zones
    .map((z, originalIndex) => ({ z, originalIndex }))
    .sort((a, b) => Number(a.z.minFloor || 1) - Number(b.z.minFloor || 1) || a.originalIndex - b.originalIndex)
    .map(({ z, originalIndex }) => {
      const isCurrent = !inSafeHub && originalIndex === gameState.zoneIndex;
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

  zoneList.innerHTML = safeHubCardHtml + combatZonesHtml;

  const closeDrawerAfterTravel = () => {
    if (typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.closeMapDrawer === "function") {
      PIXEL_MAP.closeMapDrawer();
      return;
    }
    const mapBodyEl = document.getElementById("map-zone-collapsible-body");
    if (mapBodyEl) mapBodyEl.classList.add("is-collapsed");
    const toggleBtn = document.getElementById("btn-toggle-map");
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.textContent = "Mở rộng";
    }
    if (document.body) document.body.classList.remove("hv-map-drawer-open");
  };

  const safeHubBtn = zoneList.querySelector("button[data-map-safehub]");
  if (safeHubBtn) {
    safeHubBtn.addEventListener("click", () => {
      const blocked =
        gameState.isDead ||
        Number(gameState.hp) <= 0 ||
        Boolean(gameState.inCombat || (gameState.currentFoe && Number(gameState.currentFoe.hp || 0) > 0)) ||
        Boolean(gameState.activeMinigame) ||
        Number(gameState.devouredTurnsLeft || 0) > 0;
      if (blocked) {
        if (typeof addLog === "function") addLog("[Bản Đồ] Đang trong trạng thái khóa, không thể quay về Hành Trấn Biên Giới.");
        return;
      }
      if (typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.enterSafeHub === "function") {
        PIXEL_MAP.enterSafeHub(gameState);
      }
      closeDrawerAfterTravel();
      if (typeof addLog === "function") addLog("Bản đồ: đã quay về Hành Trấn Biên Giới (An Toàn).");
      render();
    });
  }

  zoneList.querySelectorAll("button[data-map-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const zoneKey = btn.dataset.mapZone;
      let moved = false;
      if (typeof travelToMapZone === "function") {
        moved = Boolean(travelToMapZone(zoneKey, gameState, typeof addLog === "function" ? addLog : null));
      } else {
        const idx = zones.findIndex((z, i) => String(z.id || i) === zoneKey);
        if (idx >= 0) {
          if (typeof resetBranchResources === "function") resetBranchResources(gameState);
          gameState.zoneIndex = idx;
          gameState.currentFoe = null;
          gameState.activeScenario = null;
          gameState.activeMinigame = null;
          moved = true;
        }
      }
      if (moved) {
        if (typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.setZone === "function") {
          PIXEL_MAP.setZone(zoneKey);
        }
        closeDrawerAfterTravel();
      }
      render();
    });
  });
}

function escapeUiHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInventoryItemCategory(item, isEquip) {
  if (isEquip) return "equip";
  if (item.isMaterial || item.id === "hoang-kim-quy-hap") return "material";
  if (String(item.id).startsWith("sm-") || item.consumable === false) return "sm";
  return "consumable";
}

function togglePinQuickSlot(itemId) {
  if (!itemId || typeof gameState === "undefined") return;
  if (!Array.isArray(gameState.quickSlots) || gameState.quickSlots.length !== 3) {
    gameState.quickSlots = [null, null, null];
  }
  const existingIdx = gameState.quickSlots.indexOf(itemId);
  if (existingIdx >= 0) {
    gameState.quickSlots[existingIdx] = null;
    if (Array.isArray(gameState.hudQuickSlots)) gameState.hudQuickSlots[4 + existingIdx] = null;
    if (typeof saveGameState === "function") saveGameState(gameState);
    if (typeof triggerGameFeedback === "function") triggerGameFeedback("loot", `Đã gỡ khỏi Ô dùng nhanh #${existingIdx + 1}`);
    return;
  }
  let targetIdx = gameState.quickSlots.findIndex((s) => !s);
  if (targetIdx < 0) targetIdx = 2;
  gameState.quickSlots[targetIdx] = itemId;
  if (Array.isArray(gameState.hudQuickSlots)) gameState.hudQuickSlots[4 + targetIdx] = itemId;
  if (typeof saveGameState === "function") saveGameState(gameState);
  if (typeof triggerGameFeedback === "function") triggerGameFeedback("loot", `Đã ghim vào Ô dùng nhanh #${targetIdx + 1}`);
}

function renderInventoryPanel(blockedByMinigame) {
  const smGrid = document.getElementById("sm-item-grid");
  if (!smGrid || typeof gameState === "undefined") return;

  const container = smGrid.parentElement;
  if (container) {
    const labelEl = container.querySelector(".section-label");
    const totalCount = Array.isArray(gameState.inventory) ? gameState.inventory.length : 0;
    if (labelEl) {
      labelEl.textContent = `Kho Đồ (${totalCount} vật phẩm)`;
    }
    let toolbar = document.getElementById("inv-toolbar");
    if (!toolbar) {
      toolbar = document.createElement("div");
      toolbar.id = "inv-toolbar";
      toolbar.className = "inv-toolbar";
      smGrid.before(toolbar);
      toolbar.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-inv-filter]");
        if (!btn) return;
        activeInventoryFilter = btn.dataset.invFilter || "all";
        render();
      });
    }
  }

  if (!smGrid.dataset.invBound) {
    smGrid.dataset.invBound = "1";
    smGrid.addEventListener("click", (ev) => {
      const pinBtn = ev.target.closest("button[data-inv-pin]");
      if (pinBtn) {
        togglePinQuickSlot(pinBtn.dataset.invPin);
        render();
        return;
      }
      const equipBtn = ev.target.closest("button[data-inv-equip]");
      if (equipBtn && !equipBtn.disabled) {
        if (typeof equipItem === "function") {
          equipItem(equipBtn.dataset.invEquip, gameState, typeof addLog === "function" ? addLog : null);
        }
        render();
        return;
      }
      const useBtn = ev.target.closest("button[data-inv-use]");
      if (useBtn && !useBtn.disabled) {
        const useId = useBtn.dataset.invUse;
        const isDrinkItem = typeof BREWING_DATA !== "undefined" && Boolean(BREWING_DATA.getItemById(useId)?.isDrink);
        if (isDrinkItem && typeof BREWING_SYSTEM !== "undefined" && typeof BREWING_UI !== "undefined" && typeof BREWING_UI.openDrinkPicker === "function") {
          const grps = BREWING_SYSTEM.getBrewBatchGroups(gameState, useId);
          if (grps.length > 1 || (grps.length === 1 && (grps[0].t !== "pham" || grps[0].d))) {
            BREWING_UI.openDrinkPicker(useId, gameState, typeof addLog === "function" ? addLog : null);
            return;
          }
        }
        if (typeof useSmOrItem === "function") useSmOrItem(useId);
        render();
      }
    });
  }

  const allSmItems = getUiSmAndItems();
  const allEquipItems = typeof getEquipmentList === "function" ? getEquipmentList() : [];
  const smMap = new Map(allSmItems.map((it) => [it.id, it]));
  const eqMap = new Map(allEquipItems.map((it) => [it.id, it]));

  const grouped = new Map();
  (gameState.inventory || []).forEach((itemId) => {
    const smItem = smMap.get(itemId);
    const eqItem = smItem ? null : eqMap.get(itemId);
    const item = smItem || eqItem;
    if (!item) return;
    if (!grouped.has(itemId)) {
      grouped.set(itemId, { id: itemId, item, isEquip: Boolean(eqItem), count: 0 });
    }
    grouped.get(itemId).count += 1;
  });

  const branchNameOf = (id) => {
    const b = ((typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || []).find((x) => x.id === id);
    return b ? b.name.replace(" Chủ Tu", "") : id;
  };
  const rarityRankOf = (r) => {
    if (typeof ITEM_RARITY_ORDER !== "undefined") {
      const idx = ITEM_RARITY_ORDER.indexOf(String(r || ""));
      return idx >= 0 ? idx : 0;
    }
    return 0;
  };
  const quickSlots = Array.isArray(gameState.quickSlots) ? gameState.quickSlots : [];
  const curHpPct = Math.round((Math.max(0, Number(gameState.hp || 0)) / Math.max(1, Number(gameState.maxHp || 100))) * 100);

  const entries = Array.from(grouped.values()).map((entry) => {
    const { item, isEquip } = entry;
    const category = getInventoryItemCategory(item, isEquip);
    const isShard = typeof DAOGUI_CONFIG !== "undefined" && item.id === DAOGUI_CONFIG.itemIds.shard;
    const displayCount = isShard ? Math.max(entry.count, Number(gameState.maskShards || 0)) : entry.count;
    const allowedBranch = typeof isItemAllowedForBranch === "function" ? isItemAllowedForBranch(item, gameState) : true;
    const branchRestrictions = item.branchOnly ? (Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly]) : [];
    const wrongBranch = branchRestrictions.length > 0 && !branchRestrictions.includes(gameState.branchId);
    const needsDaoGui = item.requiresNguyenAnhAbsorb === true;

    let unlocked = false;
    let lockReason = "";

    if (isEquip) {
      const eqCheck = typeof canEquipItem === "function" ? canEquipItem(item, gameState) : { ok: true, reason: "" };
      unlocked = !gameState.isDead && !blockedByMinigame && allowedBranch && eqCheck.ok;
      if (!unlocked) {
        if (gameState.isDead) lockReason = "Nhân vật đã tử vong";
        else if (blockedByMinigame) lockReason = "Hoàn tất minigame trước";
        else if (!allowedBranch) {
          lockReason = needsDaoGui
            ? "Chỉ Đạo Quỷ (Hấp thu Dị Hóa ở Nguyên Anh)"
            : wrongBranch
              ? `Chỉ nhánh ${branchRestrictions.map(branchNameOf).join(" / ")}`
              : "Không hợp nhánh hiện tại";
        } else {
          lockReason = eqCheck.reason || "Chưa đủ chỉ số trang bị";
        }
      }
    } else {
      const canUseOk = typeof item.canUse === "function" ? Boolean(item.canUse(gameState)) : false;
      unlocked =
        !gameState.isDead &&
        !blockedByMinigame &&
        allowedBranch &&
        canUseOk &&
        Number(gameState.devouredTurnsLeft || 0) === 0;
      if (!unlocked) {
        if (gameState.isDead) lockReason = "Nhân vật đã tử vong";
        else if (blockedByMinigame) lockReason = "Hoàn tất minigame trước";
        else if (Number(gameState.devouredTurnsLeft || 0) > 0) lockReason = `Bị Quỷ Dị Thôn Phệ (còn ${gameState.devouredTurnsLeft} lượt)`;
        else if (!allowedBranch) {
          lockReason = needsDaoGui
            ? "Chỉ Đạo Quỷ (Hấp thu Dị Hóa ở Nguyên Anh)"
            : wrongBranch
              ? `Chỉ nhánh ${branchRestrictions.map(branchNameOf).join(" / ")}`
              : "Không hợp nhánh hiện tại";
        } else if (category === "material") {
          lockReason = item.condText || "Vật liệu chế tạo / đột phá";
        } else if (!canUseOk) {
          if (typeof item.hpPctMax === "number") {
            lockReason = `Cần Khí Huyết ≤ ${Math.round(item.hpPctMax * 100)}% (hiện ${curHpPct}%)`;
          } else {
            lockReason = item.condText || "Chưa đủ điều kiện sử dụng";
          }
        }
      }
    }

    const canPin = !isEquip && category === "consumable" && allowedBranch && !item.isMaterial && typeof item.canUse === "function";
    const pinnedIdx = canPin ? quickSlots.indexOf(item.id) : -1;
    const sortGroup = unlocked ? (isEquip ? 1 : 0) : (category === "material" ? 4 : isEquip ? 3 : 2);

    return {
      ...entry,
      category,
      displayCount,
      unlocked,
      lockReason,
      canPin,
      pinnedIdx,
      sortGroup,
      rarityRank: rarityRankOf(item.rarity)
    };
  });

  entries.sort((a, b) =>
    a.sortGroup - b.sortGroup ||
    b.rarityRank - a.rarityRank ||
    String(a.item.name || "").localeCompare(String(b.item.name || ""), "vi")
  );

  const countByFilter = {
    all: entries.length,
    usable: entries.filter((e) => e.unlocked).length,
    consumable: entries.filter((e) => e.category === "consumable").length,
    sm: entries.filter((e) => e.category === "sm").length,
    material: entries.filter((e) => e.category === "material").length,
    equip: entries.filter((e) => e.category === "equip").length
  };

  const toolbar = document.getElementById("inv-toolbar");
  if (toolbar) {
    toolbar.innerHTML = INVENTORY_FILTERS.map((f) => {
      const cnt = countByFilter[f.id] || 0;
      const active = activeInventoryFilter === f.id ? "is-active" : "";
      return `<button type="button" class="inv-filter-btn ${active}" data-inv-filter="${f.id}">${f.label} <span class="inv-filter-cnt">${cnt}</span></button>`;
    }).join("");
  }

  const visibleEntries = entries.filter((e) => {
    if (activeInventoryFilter === "all") return true;
    if (activeInventoryFilter === "usable") return e.unlocked;
    return e.category === activeInventoryFilter;
  });

  if (entries.length === 0) {
    smGrid.innerHTML = `<div class="event-desc" style="grid-column: 1 / -1;">Kho đồ hiện trống. Hãy đi ải hoặc gặp cơ duyên để thu thập vật phẩm.</div>`;
    return;
  }

  if (visibleEntries.length === 0) {
    smGrid.innerHTML = `<div class="event-desc" style="grid-column: 1 / -1;">Không có vật phẩm nào trong mục này.</div>`;
    return;
  }

  smGrid.innerHTML = visibleEntries.map((e) => {
    const { item, isEquip, displayCount, unlocked, lockReason, canPin, pinnedIdx, category } = e;
    const rarityClass = typeof getItemRarityBandClass === "function"
      ? getItemRarityBandClass(item.rarity)
      : "nv-rarity-band-ground";
    const qtyBadge = displayCount > 1 || (typeof DAOGUI_CONFIG !== "undefined" && item.id === DAOGUI_CONFIG.itemIds.shard)
      ? `<span class="inv-qty-badge">×${displayCount}</span>`
      : "";
    const capNotice = item.rarity === "Siêu Thoát" ? `<strong class="rarity-cap-notice">Phẩm chất cao nhất</strong>` : "";
    const slotTag = isEquip ? `${item.slotLabel || "Trang bị"} • ` : "";
    const descHtml = item.desc ? `<div class="inv-desc">${escapeUiHtml(item.desc)}</div>` : "";
    const lockHtml = !unlocked && lockReason
      ? `<div class="inv-lock-reason">${category === "material" ? "• " : "🔒 "}${escapeUiHtml(lockReason)}</div>`
      : "";
    const actionLabel = isEquip
      ? (unlocked ? "Trang bị" : "Chưa thể đeo")
      : category === "material"
        ? "Vật liệu"
        : (unlocked ? "Dùng ngay" : "Đang khóa");
    const actionAttr = isEquip
      ? `data-inv-equip="${escapeUiHtml(item.id)}"`
      : `data-inv-use="${escapeUiHtml(item.id)}"`;
    const pinHtml = canPin
      ? `<button type="button" class="inv-pin-btn ${pinnedIdx >= 0 ? "is-pinned" : ""}" data-inv-pin="${escapeUiHtml(item.id)}" title="Ghim lên thanh Dùng Nhanh">${pinnedIdx >= 0 ? `⚡ Ô ${pinnedIdx + 1}` : "⚡ Ghim"}</button>`
      : "";

    const iconHtml = (typeof HV_ICON_REGISTRY !== "undefined" && typeof HV_ICON_REGISTRY.renderIcon === "function")
      ? HV_ICON_REGISTRY.renderIcon(item.id, { size: 38, rarity: item.rarity || "Phàm", alt: item.name })
      : "";

    return `
      <article class="inv-card ${unlocked ? "is-ready" : "is-locked"}">
        <div class="inv-card-head hv-icon-row">
          ${iconHtml}
          <div class="hv-icon-row__body">
            <strong class="inv-card-name">${escapeUiHtml(item.name)}</strong>
          </div>
          ${qtyBadge}
        </div>
        <div class="inv-card-meta">
          <span class="item-rarity-badge ${rarityClass}">${escapeUiHtml(item.rarity || "Phàm")}</span>
          ${capNotice}
          <span class="inv-card-tag">${escapeUiHtml(slotTag + (item.tag || ""))}</span>
        </div>
        ${descHtml}
        <small class="item-origin-tag">Nguồn: ${escapeUiHtml(item.origin || "Cơ Duyên Hư Võng")}</small>
        ${lockHtml}
        <div class="inv-card-actions">
          <button type="button" class="inv-action-btn ${unlocked ? "is-ready" : ""}" ${actionAttr} ${unlocked ? "" : "disabled"}>${actionLabel}</button>
          ${pinHtml}
        </div>
      </article>
    `;
  }).join("");
}

function renderCraftingInInventoryTab() {
  const pane = document.getElementById("pane-dongphu") || document.getElementById("pane-inventory");
  if (!pane) return;
  if (typeof ALCHEMY_UI !== "undefined" && typeof ALCHEMY_UI.render === "function") {
    ALCHEMY_UI.render(gameState);
  }
  if (typeof GARDEN_UI !== "undefined" && typeof GARDEN_UI.render === "function") {
    GARDEN_UI.render(gameState);
  }
  if (typeof getCraftingRecipes !== "function" || typeof craftItem !== "function") return;

  let craftBox = document.getElementById("nv-crafting-panel");
  if (!craftBox) {
    craftBox = document.createElement("section");
    craftBox.id = "nv-crafting-panel";
    craftBox.className = "event-panel";
    pane.append(craftBox);
  }
  if (!craftBox.dataset.craftBound) {
    craftBox.dataset.craftBound = "1";
    craftBox.addEventListener("click", (ev) => {
      const toggleBtn = ev.target.closest("button[data-craft-toggle]");
      if (toggleBtn) {
        craftingPanelCollapsed = !craftingPanelCollapsed;
        renderCraftingInInventoryTab();
        return;
      }
      const btn = ev.target.closest("button[data-craft-id]");
      if (btn && !btn.disabled) {
        craftItem(btn.dataset.craftId, gameState, typeof addLog === "function" ? addLog : null);
        render();
      }
    });
  }

  const recipes = getCraftingRecipes(gameState);
  const availMats = typeof getCraftableInventoryIndices === "function"
    ? getCraftableInventoryIndices(gameState).length
    : 0;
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
          <strong>${rec.name}</strong> <small class="craft-req-pill">(${availMats}/${rec.requiresAnyCount} món thường)</small>
          <br><small>${rec.desc}</small>
        </button>
      `;
    })
    .join("");

  craftBox.innerHTML = `
    <div class="collapsible-header-row">
      <div class="section-label" style="margin-bottom: 0;">Chế Đồ / Luyện Đan • NL thường: ${availMats}</div>
      <button type="button" class="collapse-toggle-btn" data-craft-toggle="1" aria-expanded="${!craftingPanelCollapsed}">${craftingPanelCollapsed ? "Mở rộng" : "Thu gọn"}</button>
    </div>
    <div class="collapsible-body ${craftingPanelCollapsed ? "is-collapsed" : ""}">
      <div class="option-list" id="crafting-recipe-list">${listHtml}</div>
    </div>
  `;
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
    activeTab = "stage";
  } else {
    _nguyenAnhHubAutoOpened = false;
  }
  renderInitModal();
  setActiveTab(activeTab);
  renderWorldMap();
  if (typeof PIXEL_MAP !== "undefined" && typeof PIXEL_MAP.sync === "function") PIXEL_MAP.sync(gameState);
  renderCraftingInInventoryTab();
  renderVitals();
  if (!gameState.isDead && gameState.nguyenAnhChoice === "pending" && !_nguyenAnhHubAutoOpened && typeof HUD2D_CONTROLLER !== "undefined" && typeof HUD2D_CONTROLLER.openHubTab === "function") {
    _nguyenAnhHubAutoOpened = true;
    HUD2D_CONTROLLER.openHubTab("profile");
  }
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

  const topChar = document.getElementById("topbar-char-summary");
  if (topChar) {
    const dispName = typeof getDisplayCharacterName === "function" ? getDisplayCharacterName(gameState) : (gameState.characterName || "Vô Danh Đạo Nhân");
    const rTitle = getUiRealmTitle(realm);
    const kdNames = { "quy-di": "Quỷ Dị KĐ", "thien-dao": "Thiên Đạo KĐ", "dia-dao": "Địa Đạo KĐ", "nhan-dao": "Nhân Đạo KĐ", "default": "Kim Đan Chuẩn" };
    const kdTxt = gameState.branchId === "luyen-khi" && gameState.kimDanGrade ? ` • ★ ${kdNames[gameState.kimDanGrade] || "Kim Đan"}` : "";
    const activeTitleId = gameState.equippedTitle || (typeof CLOUD_SERVICE !== "undefined" ? CLOUD_SERVICE._equippedTitle : null);
    const eqBadge = typeof TITLES_CONFIG !== "undefined"
      ? TITLES_CONFIG.createBadgeEl(activeTitleId, true)
      : null;
    topChar.replaceChildren();
    if (eqBadge) topChar.appendChild(eqBadge);
    topChar.appendChild(document.createTextNode(`${dispName} • ${rTitle} (T${realm.floor})${kdTxt}`));

    // Hiển thị danh hiệu luôn ở cột trái CHỈ SỐ NV (vì màn ngang nhỏ ẩn .hv-topbar-sub)
    const statsPanel = document.querySelector(".hv-col-left .stats-panel");
    const statsTopRow = statsPanel ? statsPanel.querySelector(".stats-top-row") : null;
    if (statsPanel && statsTopRow) {
      let leftBar = document.getElementById("hv-left-title-bar");
      if (!leftBar) {
        leftBar = document.createElement("div");
        leftBar.id = "hv-left-title-bar";
        leftBar.className = "hv-left-title-bar";
        statsTopRow.insertAdjacentElement("afterend", leftBar);
      }
      const leftBadge = typeof TITLES_CONFIG !== "undefined"
        ? TITLES_CONFIG.createBadgeEl(activeTitleId, true)
        : null;
      leftBar.replaceChildren();
      if (leftBadge) {
        leftBar.hidden = false;
        leftBar.appendChild(leftBadge);
        const nameEl = document.createElement("span");
        nameEl.className = "hv-left-title-name";
        nameEl.textContent = dispName;
        leftBar.appendChild(nameEl);
      } else {
        leftBar.hidden = true;
      }
    }
  }
  const topZone = document.getElementById("topbar-zone-pill");
  if (topZone) {
    topZone.textContent = `🧭 ${zone.name}`;
  }

  const zoneLabel = document.getElementById("zone-label");
  if (zoneLabel) {
    const mutTag = tr?.mutation?.active ? ` [${tr.mutation.name}]` : "";
    const baseZoneText = tr ? `Khu: ${zone.name} • ${tr.name}${mutTag}` : `Khu: ${zone.name}`;
    const leylineText = tr?.leylineRank
      ? ` • ${tr.leylineLabel}: áp lực +${tr.leylinePressurePct}%, Tu Vi +${tr.leylineXpPct}%, loot +${tr.leylineLootPct}%, Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}`
      : "";
    zoneLabel.textContent = `${baseZoneText}${leylineText}${turnInfo ? ` • ${turnInfo.label}` : ""}`;
  }

  if (typeof WEATHER_SYSTEM !== "undefined") {
    const curWeather = WEATHER_SYSTEM.getCurrent(gameState);
    const wBadge = document.getElementById("weather-badge");
    const wDetail = document.getElementById("weather-detail-bar");
    if (wBadge) {
      wBadge.textContent = `${curWeather.icon} ${curWeather.name} (${curWeather.turnsLeft})`;
      wBadge.className = `weather-badge is-${curWeather.id}`;
      wBadge.title = `${curWeather.name}: ${curWeather.summary} ${curWeather.dropHint}`;
      if (!wBadge.dataset.weatherBound) {
        wBadge.dataset.weatherBound = "1";
        wBadge.addEventListener("click", () => {
          if (wDetail) wDetail.hidden = !wDetail.hidden;
        });
      }
    }
    if (wDetail) {
      const fxOn = WEATHER_SYSTEM.isFxEnabled();
      wDetail.innerHTML =
        `<div class="weather-detail-row">` +
          `<span><strong>${curWeather.icon} ${curWeather.name}</strong> (còn ${curWeather.turnsLeft} lượt${curWeather.forcedByItem ? " • Cầu Lôi Phù" : ""}) — ${curWeather.summary}</span>` +
          `<button type="button" class="weather-fx-btn" data-action="toggle-weather-fx">Hiệu ứng: ${fxOn ? "Bật" : "Tắt"}</button>` +
        `</div>` +
        `<div class="weather-drop-hint">Cơ duyên Kim Đan: ${curWeather.dropHint}</div>`;
      const fxBtn = wDetail.querySelector('[data-action="toggle-weather-fx"]');
      if (fxBtn) {
        fxBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          WEATHER_SYSTEM.toggleFx(gameState);
          if (typeof render === "function") render();
        });
      }
    }
    WEATHER_SYSTEM.syncAmbient(gameState);
  }

  const _loiOpenEarly = Boolean(
    typeof LOI_MINIGAME !== "undefined" &&
    ((typeof LOI_MINIGAME.isActive === "function" && LOI_MINIGAME.isActive()) ||
      (typeof LOI_MINIGAME.isPanelOpen === "function" && LOI_MINIGAME.isPanelOpen()))
  );

  const encounterBadge = document.getElementById("encounter-badge");
  if (encounterBadge) {
    if (gameState.activeMinigame && gameState.nguyenAnhChoice !== "pending") {
      encounterBadge.style.display = "";
      encounterBadge.textContent = gameState.activeMinigame.title || "Minigame";
    } else if (gameState.currentFoe) {
      encounterBadge.style.display = "";
      encounterBadge.textContent = `${gameState.currentFoe.kind}: ${gameState.currentFoe.name} (${gameState.currentFoe.hp} HP)`;
    } else if (gameState.activeScenario) {
      encounterBadge.style.display = "";
      encounterBadge.textContent = gameState.activeScenario.step === 0
        ? "Ngưỡng cửa vào ải"
        : `Biến cố • Bước ${gameState.activeScenario.step}`;
    } else if (_loiOpenEarly) {
      encounterBadge.textContent = "";
      encounterBadge.style.display = "none";
    } else {
      encounterBadge.style.display = "";
      encounterBadge.textContent = "Chưa chạm trán";
    }
  }

  const eventPanel = document.getElementById("event-panel");
  const optList = document.getElementById("option-list");
  const titleEl = document.getElementById("event-title");
  const descEl = document.getElementById("event-desc");
  if (optList) optList.innerHTML = "";

  function renderQuyDiEncounterFx(scenario) {
    // Quỷ Nhãn: hiệu ứng TOÀN MÀN HÌNH (js/quy-nhan-overlay.js). Canvas nhỏ cũ trong khung sự kiện luôn ẩn.
    const fxCanvas = document.getElementById("quy-nhan-fx-canvas");
    if (fxCanvas) fxCanvas.hidden = true;
    const def = scenario && scenario.kind === "quy-di-rule-choice" && typeof getQuyDiDef === "function"
      ? getQuyDiDef(scenario.quyDiId)
      : null;
    if (def && def.hasFx) {
      if (typeof QUY_NHAN_OVERLAY !== "undefined") {
        QUY_NHAN_OVERLAY.show(scenario.id);
      } else if (typeof loadFxScriptsOnce === "function" && typeof HV_FX_SCRIPTS !== "undefined" && HV_FX_SCRIPTS.QUY_NHAN) {
        const expectedId = scenario.id;
        loadFxScriptsOnce(HV_FX_SCRIPTS.QUY_NHAN)
          .then(() => {
            if (typeof QUY_NHAN_OVERLAY !== "undefined" && gameState && gameState.activeScenario && gameState.activeScenario.id === expectedId) {
              QUY_NHAN_OVERLAY.show(expectedId);
            }
          })
          .catch(() => {});
      }
    } else if (typeof QUY_NHAN_OVERLAY !== "undefined") {
      QUY_NHAN_OVERLAY.hide();
    }
  }
  if (!gameState.activeScenario) renderQuyDiEncounterFx(null);

  const foeHud = document.getElementById("foe-hud");
  const foeHpText = document.getElementById("foe-hp-text");
  const foeHpBar = document.getElementById("foe-hp-bar");
  const foeHudLabel = document.getElementById("foe-hud-label");

  const _mg = gameState.activeMinigame && typeof gameState.activeMinigame === "object" ? gameState.activeMinigame : null;
  const _mgType = _mg ? String(_mg.kind || _mg.type || _mg.id || "") : "";
  const _isNguyenAnhMg = _mgType === "nguyen_anh_choice" || _mgType === "nguyen-anh-choice";
  if (_mg && !_isNguyenAnhMg && gameState.nguyenAnhChoice !== "pending") {
    const mg = _mg;
    if (eventPanel) eventPanel.style.display = "";
    if (foeHud) foeHud.style.display = "none";
    if (titleEl) {
      titleEl.textContent = "";
      titleEl.style.display = "none";
    }
    if (descEl) {
      descEl.style.display = "";
      descEl.textContent = mg.desc;
    }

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
    if (titleEl) {
      titleEl.style.display = "";
      titleEl.textContent = gameState.activeScenario.title;
    }
    if (descEl) {
      descEl.style.display = "";
      descEl.textContent = gameState.activeScenario.desc;
    }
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
    const foeFrame = document.getElementById("foe-portrait-frame");
    const foeImg = document.getElementById("foe-portrait-img");
    const foeTier = document.getElementById("foe-portrait-tier");
    if (foeFrame && foeImg && typeof FOE_ART !== "undefined" && typeof FOE_ART.syncPortrait === "function") {
      FOE_ART.syncPortrait(foeFrame, foeImg, foeTier, foe);
    }
    const traitTag = foe.specialTrait && !foe.traitDispelled ? ` [${foe.specialTrait.label}]` : "";
    if (foeHudLabel) foeHudLabel.textContent = `${foe.kind || "Yêu Tà"} • ${foe.name}${traitTag}`;
    if (foeHpText) foeHpText.textContent = `${foeCurHp} / ${foeMaxHp}`;
    if (foeHpBar) foeHpBar.style.width = `${foePct}%`;

    if (titleEl) {
      titleEl.style.display = "";
      titleEl.textContent = `Đụng Độ: ${foe.name}`;
    }
    if (descEl) {
      descEl.style.display = "";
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
    if (_loiOpenEarly) {
      if (titleEl) {
        titleEl.textContent = "";
        titleEl.style.display = "none";
      }
      if (descEl) {
        descEl.textContent = "";
        descEl.style.display = "none";
      }
    } else {
      if (titleEl) {
        titleEl.style.display = "";
        titleEl.textContent = `Khu Vực: ${zone.name} (Lượt ải #${Number(gameState.stageTurn || 1)})`;
      }
      if (descEl) {
        descEl.style.display = "";
        const leylineText = tr?.leylineRank
          ? `${tr.leylineLabel} đang vận hành: áp lực chiến đấu +${tr.leylinePressurePct}%, Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}, Tu Vi +${tr.leylineXpPct}%, rơi đồ +${tr.leylineLootPct}%. `
          : "";
        descEl.textContent = `${leylineText}${turnInfo && turnInfo.hasBuff
          ? `${turnInfo.label}. Bấm "Tiến Vào Ải" để thăm dò địa mạch hoặc khám phá.`
          : `Chưa chạm trán. Bấm "Tiến Vào Ải" để thăm dò địa mạch và bắt đầu lượt ải.`}`;
      }
    }
  }

  if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
    MUSIC_PLAYER.syncCombatBgm(gameState);
  }

  const loiHost = document.getElementById("loi-minigame-host");
  if (loiHost && typeof LOI_MINIGAME !== "undefined") {
    LOI_MINIGAME.renderInto(loiHost, gameState);
  }
  if (typeof document !== "undefined" && document.body) {
    const mgObj = gameState.activeMinigame && typeof gameState.activeMinigame === "object" ? gameState.activeMinigame : null;
    const mgType = mgObj ? String(mgObj.kind || mgObj.type || mgObj.id || "") : "";
    const isNguyenAnhMg = mgType === "nguyen_anh_choice" || mgType === "nguyen-anh-choice";
    const hasRegularMinigame = Boolean(mgObj && !isNguyenAnhMg && gameState.nguyenAnhChoice !== "pending");
    const loiPanelOpen = Boolean(
      typeof LOI_MINIGAME !== "undefined" &&
      ((typeof LOI_MINIGAME.isActive === "function" && LOI_MINIGAME.isActive()) ||
        (typeof LOI_MINIGAME.isPanelOpen === "function" && LOI_MINIGAME.isPanelOpen()))
    );
    const hasEvent = Boolean(
      (gameState.currentFoe && Number(gameState.currentFoe.hp || 0) > 0) ||
      gameState.activeScenario || hasRegularMinigame || gameState.activeTribulation || loiPanelOpen
    );
    const hasMinigame = Boolean(hasRegularMinigame || loiPanelOpen);
    document.body.classList.toggle("hv-event-drawer-open", hasEvent);
    document.body.classList.toggle("hv-minigame-open", hasMinigame);
    const closeEvBtn = document.getElementById("hv-drawer-close-event");
    if (closeEvBtn) {
      const lockClose = Boolean(
        hasRegularMinigame &&
        (mgType === "mutation_suppression" || mgType === "mutation-suppression" || mgType === "tranh_hon" || mgType === "tran-hon-pha-cam")
      );
      closeEvBtn.hidden = lockClose;
      closeEvBtn.disabled = lockClose;
    }
  }

  const stageActionBox = document.getElementById("stage-action-bar");
  if (stageActionBox && typeof renderStageActionBar === "function") {
    renderStageActionBar(stageActionBox, gameState);
  }

  const btBtn = document.getElementById("btn-breakthrough");
  if (btBtn) {
    const atMax = gameState.realmIndex >= branchRealms.length - 1;
    const mindGate = (!atMax && typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.checkBreakthroughGate === "function")
      ? MIND_METHODS_SYSTEM.checkBreakthroughGate(gameState, gameState.realmIndex, realm)
      : { ok: true, progressPct: 100, requiredGradeName: "Hạ" };
    const hasXp = gameState.xp >= realm.xpReq;
    const canBreak = !atMax && mindGate.ok && hasXp;
    const blockedByMinigame = Boolean(gameState.activeMinigame);
    const blocked = Boolean(gameState.isDead) || blockedByMinigame || gameState.lockedButtonIds.includes("btn-breakthrough");
    btBtn.disabled = !canBreak || blocked;
    btBtn.classList.toggle("is-locked", !canBreak || blocked);
    btBtn.classList.toggle("is-ready", canBreak && !blocked);
    const hint = btBtn.querySelector("span");
    if (hint) {
      hint.textContent = atMax
        ? "Đã đạt cảnh giới tối đa"
        : !mindGate.ok
          ? `Khóa #1: Cần Tâm Pháp ${mindGate.requiredGradeName}+ Viên Mãn (${mindGate.progressPct}%/80%)`
          : !hasXp
            ? `Cần ${Math.max(0, realm.xpReq - currentXp)} Tu Vi • Có rủi ro`
            : blocked
              ? "Đột phá đang tạm khóa"
              : "Đủ Tâm Pháp & Tu Vi • Bấm để đột phá";
    }
  }

  if (typeof MIND_METHODS_UI !== "undefined" && typeof MIND_METHODS_UI.render === "function") {
    MIND_METHODS_UI.render(gameState);
  }
  if (typeof DIFFICULTY_UI !== "undefined" && typeof DIFFICULTY_UI.render === "function") {
    DIFFICULTY_UI.render(gameState);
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

  renderInventoryPanel(blockedByMinigame);

  const allLogs = Array.isArray(gameState.logs) ? gameState.logs : [];
  const logHtml = allLogs
    .map((line) => {
      const cls = classifyLogEntry(line);
      return `<div class="log-item${cls ? " " + cls : ""}">${line}</div>`;
    })
    .join("");

  const logBox = document.getElementById("log-box");
  if (logBox) {
    logBox.innerHTML = logHtml;
  }
  document.querySelectorAll('[data-mirror-log="1"]').forEach((box) => {
    box.innerHTML = logHtml;
  });

  const liveLogBox = document.getElementById("live-log-box");
  if (liveLogBox) {
    const filtered = allLogs.filter((line) => matchesLogFilter(line, activeLogFilter));
    liveLogBox.innerHTML = filtered.length
      ? filtered.map((line) => {
          const cls = classifyLogEntry(line);
          return `<div class="log-item${cls ? " " + cls : ""}">${line}</div>`;
        }).join("")
      : `<div class="log-item">Chưa có nhật kí thuộc mục này.</div>`;
  }

  if (typeof renderDeathRestartBanner === "function") {
    renderDeathRestartBanner();
  }
  if (typeof UI_V2 !== "undefined" && typeof UI_V2.sync === "function") {
    UI_V2.sync(gameState);
  }
  if (typeof ATTR_SYSTEM !== "undefined" && typeof ATTR_SYSTEM.renderProfileBox === "function") {
    ATTR_SYSTEM.renderProfileBox(gameState);
  }
  if (typeof MARKET_UI !== "undefined" && typeof MARKET_UI.render === "function") {
    MARKET_UI.render();
  }
  if (typeof SECRET_REALM !== "undefined" && typeof SECRET_REALM.render === "function") {
    SECRET_REALM.render(gameState);
  }
  if (typeof TRIBULATION_SYSTEM !== "undefined" && typeof TRIBULATION_SYSTEM.render === "function") {
    TRIBULATION_SYSTEM.render(gameState);
  }
  if (typeof COMBAT_STAGE !== "undefined" && typeof COMBAT_STAGE.sync === "function") {
    COMBAT_STAGE.sync(gameState);
  }
  if (typeof UI_REWORK_V3 !== "undefined" && typeof UI_REWORK_V3.sync === "function") {
    UI_REWORK_V3.sync(gameState);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.body) document.body.classList.add("hv-single-shell");
  if (typeof sanitizeEquipmentForBranch === "function") {
    sanitizeEquipmentForBranch(gameState);
  }
  if (typeof resumePendingShrineAmbush === "function") {
    resumePendingShrineAmbush();
  }

  document.getElementById("btn-roll-root")?.addEventListener("click", () => {
    rollRootOnce();
    render();
  });

  document.getElementById("btn-roll-trait")?.addEventListener("click", () => {
    rollInnateTraitOnce();
    render();
  });

  document.getElementById("btn-start-game")?.addEventListener("click", () => {
    if (typeof HUD2D_CONTROLLER !== "undefined" && typeof HUD2D_CONTROLLER.toggleFullscreen === "function") {
      HUD2D_CONTROLLER.toggleFullscreen(true);
    }
    startGame();
    setActiveTab("stage");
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

  document.querySelectorAll("#live-log-filters .log-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeLogFilter = btn.dataset.logFilter || "all";
      document.querySelectorAll("#live-log-filters .log-filter-btn").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      render();
    });
  });

  render();
});

let _actionResourceTimerId = null;
function tickActionResourceTimer() {
  if (typeof document !== "undefined" && document.hidden) return;
  const changed = refreshActionResources(gameState);
  if (changed && typeof saveGameState === "function") saveGameState(gameState);
  renderActionResources();
}
function stopActionResourceTimer() {
  if (_actionResourceTimerId != null && typeof window !== "undefined") {
    window.clearInterval(_actionResourceTimerId);
    _actionResourceTimerId = null;
  }
}
function startActionResourceTimer() {
  if (_actionResourceTimerId != null || typeof window === "undefined") return;
  if (typeof document !== "undefined" && document.hidden) return;
  _actionResourceTimerId = window.setInterval(tickActionResourceTimer, 1000);
}
if (typeof window !== "undefined") {
  const _onActionResourceVisibility = () => {
    if (document.hidden) stopActionResourceTimer();
    else {
      tickActionResourceTimer();
      startActionResourceTimer();
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", _onActionResourceVisibility);
  }
  startActionResourceTimer();
  window.stopActionResourceTimer = stopActionResourceTimer;
  window.destroyActionResourceTimer = () => {
    stopActionResourceTimer();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", _onActionResourceVisibility);
    }
  };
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
      setActiveTab("stage");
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
  if (typeof COMBAT_STAGE !== "undefined" && typeof COMBAT_STAGE.tickTimers === "function") {
    COMBAT_STAGE.tickTimers(state);
  }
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

let _daoguiCombatTimerId = null;
function tickDaoGuiCombatTimer() {
  if (typeof document !== "undefined" && document.hidden) return;
  updateDaoGuiCombatButtonTimers();
}
function stopDaoGuiCombatTimer() {
  if (_daoguiCombatTimerId != null && typeof window !== "undefined") {
    window.clearInterval(_daoguiCombatTimerId);
    _daoguiCombatTimerId = null;
  }
}
function startDaoGuiCombatTimer() {
  if (_daoguiCombatTimerId != null || typeof window === "undefined") return;
  if (typeof document !== "undefined" && document.hidden) return;
  _daoguiCombatTimerId = window.setInterval(tickDaoGuiCombatTimer, 1000);
}
if (typeof window !== "undefined") {
  const _onDaoGuiCombatVisibility = () => {
    if (document.hidden) stopDaoGuiCombatTimer();
    else {
      tickDaoGuiCombatTimer();
      startDaoGuiCombatTimer();
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", _onDaoGuiCombatVisibility);
  }
  startDaoGuiCombatTimer();
  window.stopDaoGuiCombatTimer = stopDaoGuiCombatTimer;
  window.destroyDaoGuiCombatTimer = () => {
    stopDaoGuiCombatTimer();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", _onDaoGuiCombatVisibility);
    }
  };
  window.addEventListener("pagehide", () => {
    if (typeof window.destroyActionResourceTimer === "function") window.destroyActionResourceTimer();
    if (typeof window.destroyDaoGuiCombatTimer === "function") window.destroyDaoGuiCombatTimer();
  }, { once: true });
}
