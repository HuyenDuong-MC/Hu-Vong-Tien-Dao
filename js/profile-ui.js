function getProfileState() {
  return typeof gameState !== "undefined" ? gameState : null;
}

function getProfileEquippedTitleHtml(state) {
  const titleId = state?.equippedTitle || (typeof CLOUD_SERVICE !== "undefined" ? CLOUD_SERVICE._equippedTitle : null);
  if (!titleId || typeof TITLES_CONFIG === "undefined") return "";
  const def = TITLES_CONFIG.getById(titleId);
  if (!def) return "";
  return `<span class="hv-title-badge is-${escapeProfileText(def.rarity)} is-compact" style="color:${escapeProfileText(def.color)};background:${escapeProfileText(def.bg)};border-color:${escapeProfileText(def.border)};" title="${escapeProfileText(def.desc)}">[${escapeProfileText(def.name)}]</span>`;
}

function escapeProfileText(value) {
  if (typeof HV_UTILS !== "undefined" && typeof HV_UTILS.escHtml === "function") return HV_UTILS.escHtml(value);
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getProfileEquipmentList() {
  if (typeof getEquipmentList === "function") return getEquipmentList();
  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.equipment)) return ITEM_DATA.equipment;
  return [];
}

function getProfileEquipmentById(id) {
  if (!id) return null;
  if (typeof getEquipmentById === "function") return getEquipmentById(id);
  return getProfileEquipmentList().find((item) => item.id === id) || null;
}

let profileEquipmentDescriptionsExpanded = false;

function getProfileEquipmentCoreStats(item) {
  const labels = typeof GAME_DATA !== "undefined" && GAME_DATA.attrLabels ? GAME_DATA.attrLabels : {};
  return Object.entries(item?.statBonus || {})
    .filter(([, value]) => Number(value) !== 0)
    .map(([key, value]) => `${Number(value) > 0 ? "+" : ""}${value} ${labels[key] || key}`);
}

function getProfileEquipmentSummary(item) {
  const description = String(item?.desc || "").trim();
  const firstSentenceEnd = description.indexOf(". ");
  const effectText = description.startsWith("+")
    ? (firstSentenceEnd >= 0 ? description.slice(firstSentenceEnd + 2) : "")
    : description;
  return effectText.split(/[.!?](?:\s|$)/, 1)[0].trim() || item?.tag || "Thuộc tính cơ bản.";
}

function getDaoGuiProfileStatus(state) {
  const stanceLabel = state.hienTeStance === "triNhuan"
    ? "Trí Nhuận Ngũ Hành"
    : state.hienTeStance
      ? `Hiến ${state.hienTeStance}%`
      : "Tắt";
  const now = Date.now();
  const activeUntil = Number(state.dangGiaiActiveUntil || 0);
  const cooldownUntil = Number(state.dangGiaiCooldownUntil || 0);
  const windowLabel = activeUntil > now
    ? `Còn ${formatDaoGuiRemaining(activeUntil - now)}`
    : "Không hoạt động";
  const cooldownLabel = cooldownUntil > now
    ? formatDaoGuiRemaining(cooldownUntil - now)
    : "Sẵn sàng";
  return `
    <div class="daogui-profile-status">
      <span>Tư thế hiến tế: <strong>${stanceLabel}</strong></span>
      <span>Đăng Giai: <strong data-daogui-profile-window>${windowLabel}</strong></span>
      <span>Hồi chiêu: <strong data-daogui-profile-cooldown>${cooldownLabel}</strong><span data-daogui-profile-free>${state.dangGiaiFreeNext ? " • Lần kế miễn phí" : ""}</span></span>
    </div>
  `;
}

function getProfileEquipmentRoleTags(item, state) {
  const tags = [];
  const stats = item?.statBonus || {};
  if (item?.favoredBranch && item.favoredBranch === state?.branchId) tags.push({ label: "Hợp nhánh", kind: "offense" });
  if (Number(item?.dmgMultBonus || 0) > 0 || item?.dmgMultBonusWhenGhostAbove) tags.push({ label: "Phá tà", kind: "offense" });
  if (Number(stats.khiHuyet || 0) > 0 || Number(stats.canCot || 0) > 0) tags.push({ label: "Hộ thể", kind: "defense" });
  if (Number(item?.sanityRegenBonus || 0) > 0 || Number(stats.minhTam || 0) > 0) tags.push({ label: "Tĩnh tâm", kind: "recovery" });
  if (Number(stats.mayMan || 0) > 0 || Number(item?.lootChanceBonus || 0) > 0) tags.push({ label: "Rơi đồ", kind: "farming" });
  if (typeof getLuyenKhiChannelGainBonus === "function" && getLuyenKhiChannelGainBonus(item, state) > 0) tags.push({ label: "Dẫn khí", kind: "recovery" });
  return tags;
}

function getProfileBranchName(state) {
  const branchId = (state && state.branchId) || "luyen-khi";
  if (typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.branches)) {
    const found = GAME_DATA.branches.find((b) => b.id === branchId);
    if (found) return found.name;
  }
  const map = {
    "luyen-khi": "Luyện Khí Chủ Tu",
    "luyen-the": "Luyện Thể Chủ Tu",
    "quy-tu": "Quỷ Tu Chủ Tu",
    "kiem-tu": "Kiếm Tu Chủ Tu"
  };
  return map[branchId] || "Luyện Khí Chủ Tu";
}

function renderProfileHeaderBox(state) {
  const box = document.getElementById("profile-header-box");
  if (!box || !state) return;

  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { name: "Phàm Thai", floor: 1 };
  const branchName = getProfileBranchName(state);
  const realmTitle = state.branchId === "kiem-tu"
    ? String(realm.name || "").split(" • ").slice(0, 2).join(" • ")
    : realm.name;
  const kdGradeMap = {
    "me-vong": "Mê Võng Kim Đan",
    "quy-di": "Quỷ Dị Kim Đan",
    "thien-dao": "Thiên Đạo Kim Đan",
    "dia-dao": "Địa Đạo Kim Đan",
    "nhan-dao": "Nhân Đạo Kim Đan",
    "default": "Kim Đan Chuẩn"
  };
  const kdTag = state.branchId === "luyen-khi" && state.kimDanGrade ? ` • ★ ${kdGradeMap[state.kimDanGrade] || "Kim Đan"}` : "";
  const realmSubtitle = state.branchId === "kiem-tu"
    ? realmTitle
    : `${branchName} • ${realm.name} (Tầng ${realm.floor})${kdTag}`;
  const rootName = state.root ? `${state.root.name} • ${state.root.quality}` : "Chưa quay";
  const traitName = state.innateTrait ? state.innateTrait.name : "Chưa quay";
  const displayName = typeof getDisplayCharacterName === "function"
    ? getDisplayCharacterName(state)
    : (state.characterName || "Vô Danh Đạo Nhân");
  const safeDisplayName = escapeProfileText(displayName);

  const originLabel = (typeof PROFESSION_SYSTEM !== "undefined" && typeof PROFESSION_SYSTEM.getOriginLabel === "function")
    ? PROFESSION_SYSTEM.getOriginLabel(state)
    : "Tán Tu";

  box.innerHTML = `
    <div class="profile-hero-card">
      <div class="profile-hero-top">
        <div>
          <div class="profile-hero-title">Đạo Hiệu: ${getProfileEquippedTitleHtml(state)}${safeDisplayName}</div>
          <div class="profile-hero-sub">${realmSubtitle}</div>
        </div>
        <span class="profile-pill${state.isDead ? " is-dead" : ""}">${state.isDead ? "Đã Tử Trận" : "Đang Tu Hành"}</span>
      </div>
      <div class="profile-meta-grid">
        <div><span>Linh Căn:</span> <strong>${rootName}</strong></div>
        <div><span>Tính Trạng:</span> <strong>${traitName}</strong></div>
        <div><span>Xuất thân:</span> <strong>${escapeProfileText(originLabel)}</strong></div>
      </div>
    </div>
  `;
}

function renderProfileStatsBox(state) {
  const box = document.getElementById("profile-stats-box");
  if (!box || !state) return;

  const attrLabels =
    typeof GAME_DATA !== "undefined" && GAME_DATA.attrLabels
      ? GAME_DATA.attrLabels
      : {
          khiHuyet: "Khí Huyết",
          canCot: "Căn Cốt",
          linhLuc: "Linh Lực",
          triTue: "Trí Tuệ",
          sucManh: "Sức Mạnh",
          minhTam: "Minh Tâm",
          tocDo: "Tốc Độ",
          mayMan: "May Mắn"
        };

  const attrSteps = typeof ATTR_ALLOC_STEPS !== "undefined" ? ATTR_ALLOC_STEPS : [1, 10, 100, "MAX"];
  const activeStep = typeof getAttrAllocStep === "function" ? getAttrAllocStep() : 1;
  const softStart =
    (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.softCapStart)) ||
    (typeof ATTR_SOFT_CAP_START !== "undefined" ? ATTR_SOFT_CAP_START : 550);
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  const freePts = Math.max(0, Math.floor(Number(state.freeAttrPoints || 0)));

  const rows = Object.keys(attrLabels).map((key) => {
    const baseVal = Number((state.attrs && state.attrs[key]) || 0);
    const totalVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr(key, state) : baseVal;
    const bonus = Math.max(0, totalVal - baseVal);
    const bonusText = bonus > 0 ? ` <small class="stat-bonus">(+${bonus})</small>` : "";
    const preview = typeof computeAttrAllocPreview === "function"
      ? computeAttrAllocPreview(key, state, activeStep)
      : {
          pointsToSpend: Math.min(activeStep === "MAX" ? freePts : Number(activeStep) || 1, freePts, Math.max(0, attrCap - totalVal)),
          statDelta: Math.min(activeStep === "MAX" ? freePts : Number(activeStep) || 1, freePts, Math.max(0, attrCap - totalVal)),
          isSoftCapped: totalVal > softStart
        };
    const canSpend = !state.isDead && freePts > 0 && totalVal < attrCap && preview.pointsToSpend > 0;
    const isSoftCapped = totalVal > softStart;
    const softTag = isSoftCapped
      ? ` <span class="hv-softcap-tag" title="Vượt mốc mềm ${softStart} (phần vượt hiệu suất 40%)">550+</span>`
      : "";
    const btnText = !canSpend || activeStep === 1
      ? "+"
      : (activeStep === "MAX" ? `+${preview.pointsToSpend}` : `+${preview.pointsToSpend}`);
    const tipText = canSpend
      ? `Tăng ${attrLabels[key]} +${preview.statDelta} (tốn ${preview.pointsToSpend} điểm)`
      : (totalVal >= attrCap ? `${attrLabels[key]} đã đạt trần ${attrCap}` : "Hết điểm thuộc tính");
    return `
      <div class="profile-stat-row profile-attr-row${isSoftCapped ? " is-softcapped" : ""}">
        <span>${attrLabels[key]}${softTag}</span>
        <strong>${totalVal}${bonusText}</strong>
        <button type="button" class="choice-chip profile-attr-add" data-profile-attr="${key}" aria-label="${tipText}" title="${tipText}" ${canSpend ? "" : "disabled"}>${btnText}</button>
      </div>
    `;
  });
  const branchResource = typeof getBranchResourceSnapshot === "function"
    ? getBranchResourceSnapshot(state)
    : null;
  const stepBtns = attrSteps.map((st) => {
    const label = st === "MAX" ? "Max" : `x${st}`;
    const active = String(activeStep) === String(st);
    return `<button type="button" class="choice-chip hv-attr-step-chip${active ? " is-active" : ""}" data-attr-step="${st}" aria-pressed="${active ? "true" : "false"}">${label}</button>`;
  }).join("");

  box.innerHTML = `
    <div class="section-label">Chỉ Số Thuộc Tính</div>
    <div class="profile-attr-toolbar">
      <div class="profile-attr-points">Điểm thuộc tính: <strong>${freePts}</strong></div>
      <div class="hv-attr-step-bar" role="group" aria-label="Bước cộng thuộc tính">${stepBtns}</div>
    </div>
    <div class="profile-stat-grid">${rows.join("")}</div>
    ${branchResource?.unlocked ? `<div class="branch-resource-profile"><div class="stat-row"><span>${branchResource.label}</span><strong>${branchResource.value} / ${branchResource.max}</strong></div><div class="bar branch-resource-bar"><div class="fill branch-resource" style="width:${branchResource.percent}%;background-color:${branchResource.color}"></div></div></div>` : ""}
  `;

  if (!box.dataset.attrDelegated) {
    box.dataset.attrDelegated = "1";
    box.addEventListener("click", (event) => {
      const stepBtn = event.target?.closest?.("button[data-attr-step]");
      if (stepBtn) {
        if (typeof setAttrAllocStep === "function") setAttrAllocStep(stepBtn.dataset.attrStep);
        if (typeof render === "function") render();
        else renderProfileTab();
        return;
      }
      const addBtn = event.target?.closest?.("button[data-profile-attr]");
      if (addBtn && !addBtn.disabled) {
        const curStep = typeof getAttrAllocStep === "function" ? getAttrAllocStep() : 1;
        if (typeof adjustFreeAttr === "function") {
          adjustFreeAttr(addBtn.dataset.profileAttr, curStep);
        }
        if (typeof render === "function") render();
        else renderProfileTab();
      }
    });
  }
}

function renderProfileEquipmentBox(state) {
  const box = document.getElementById("profile-equipment-box");
  if (!box || !state) return;

  if (!state.equipped || typeof state.equipped !== "object") {
    state.equipped = { weapon: null, artifact: null };
  }

  const allEquip = getProfileEquipmentList();
  const invIds = Array.isArray(state.inventory) ? state.inventory : [];
  const equippedIds = [state.equipped.weapon, state.equipped.artifact].filter(Boolean);
  const ownedIds = Array.from(new Set([...invIds, ...equippedIds]));

  const weapon = getProfileEquipmentById(state.equipped.weapon);
  const artifact = getProfileEquipmentById(state.equipped.artifact);

  const renderSlotCard = (slotKey, slotLabel, eqObj) => {
    if (!eqObj) {
      return `
        <div class="equip-slot-card is-empty">
          <div class="equip-slot-head">
            <span>${slotLabel}</span>
            <small>Trống</small>
          </div>
          <div class="equip-empty-text">Chưa trang bị ${slotLabel.toLowerCase()}.</div>
        </div>
      `;
    }
    return `
      <div class="equip-slot-card">
        <div class="equip-slot-head">
          <span>${slotLabel}</span>
          <span class="equip-tag">${eqObj.tag || ""}</span>
        </div>
        <div class="equip-name hv-icon-row">
          ${typeof HV_ICON_REGISTRY !== "undefined" && typeof HV_ICON_REGISTRY.renderIcon === "function" ? HV_ICON_REGISTRY.renderIcon(eqObj.id, { size: 34, rarity: eqObj.rarity, alt: eqObj.name }) : ""}
          <span class="hv-icon-row__body">${eqObj.name}</span>
        </div>
        <button type="button" class="option-btn equip-action-btn" data-unequip-slot="${slotKey}">
          Tháo ${slotLabel}
        </button>
      </div>
    `;
  };

  const availableItems = allEquip.filter((item) => ownedIds.includes(item.id));
  const listHtml =
    availableItems.length === 0
      ? `<div class="event-desc">Chưa sở hữu trang bị nào trong kho đồ.</div>`
      : availableItems
          .map((item) => {
            const isEquipped = state.equipped[item.slot] === item.id;
            const allowedForBranch = typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(item, state);
            const equipCheck = typeof canEquipItem === "function" ? canEquipItem(item, state) : { ok: true, reason: "" };
            const canEquip = equipCheck.ok;
            const branchOk = allowedForBranch && canEquip;
            const branchRestrictions = item.branchOnly ? (Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly]) : [];
            const wrongBranch = branchRestrictions.length > 0 && !branchRestrictions.includes(state.branchId);
            const needsAbsorb = item.requiresNguyenAnhAbsorb === true && state.branchId === "luyen-khi" && state.nguyenAnhChoice !== "absorb";
            const lockedLabel = wrongBranch
              ? "Không hợp nhánh"
              : needsAbsorb
                ? "Cần hấp thu SM của Dị Hóa ở Nguyên Anh"
                : !canEquip
                  ? equipCheck.reason
                  : "Không khả dụng";
            const rarityClass = typeof getItemRarityBandClass === "function"
              ? getItemRarityBandClass(item.rarity)
              : "nv-rarity-band-ground";
            const coreStats = getProfileEquipmentCoreStats(item);
            const roleTags = getProfileEquipmentRoleTags(item, state);
            const itemIconHtml = typeof HV_ICON_REGISTRY !== "undefined" && typeof HV_ICON_REGISTRY.renderIcon === "function"
              ? HV_ICON_REGISTRY.renderIcon(item.id, { size: 38, rarity: item.rarity, alt: item.name })
              : "";
            return `
              <article class="equip-item-row ${isEquipped ? "is-equipped" : ""}">
                <div class="equip-item-main">
                  <div class="hv-icon-row">
                    ${itemIconHtml}
                    <div class="hv-icon-row__body"><strong>${item.name}</strong> <small>(${item.slotLabel})</small></div>
                  </div>
                  <div class="equip-item-meta"><span class="item-rarity-badge ${rarityClass}">${item.rarity}</span>${item.rarity === "Siêu Thoát" ? `<strong class="rarity-cap-notice">Phẩm chất cao nhất</strong>` : ""}<span class="item-origin-tag">Nguồn: ${item.origin || "Cổ Khí Các Hư Võng"}</span></div>
                  ${coreStats.length ? `<div class="equip-item-stats">${coreStats.map((stat) => `<span>${stat}</span>`).join("")}</div>` : ""}
                  <div class="equip-item-summary" title="${getProfileEquipmentSummary(item)}">${getProfileEquipmentSummary(item)}</div>
                  ${item.id === DAOGUI_CONFIG.itemIds.scripture ? getDaoGuiProfileStatus(state) : ""}
                  ${roleTags.length ? `<div class="equip-item-tags">${roleTags.map((tag) => `<span class="equip-role-tag is-${tag.kind}">${tag.label}</span>`).join("")}</div>` : ""}
                  ${profileEquipmentDescriptionsExpanded ? `<div class="equip-item-full-desc">${item.desc || ""}</div>` : ""}
                </div>
                <button
                  type="button"
                  class="choice-chip equip-toggle-btn"
                  data-equip-id="${item.id}"
                  title="${!branchOk ? escapeProfileText(lockedLabel) : "Trang bị"}"
                  ${isEquipped || !branchOk ? "disabled" : ""}
                >
                  ${isEquipped ? "Đang Dùng" : branchOk ? "Trang Bị" : lockedLabel}
                </button>
              </article>
            `;
          })
          .join("");

  box.innerHTML = `
    <div class="section-label">Trang Bị Đang Dùng</div>
    <div class="equip-slots-grid">
      ${renderSlotCard("weapon", "Vũ Khí", weapon)}
      ${renderSlotCard("artifact", "Pháp Bảo", artifact)}
    </div>
    <div class="equip-inventory-heading">
      <div class="section-label" style="margin-top: 10px;">Kho Trang Bị</div>
      ${availableItems.length ? `<button type="button" class="equip-desc-toggle" aria-expanded="${profileEquipmentDescriptionsExpanded}">${profileEquipmentDescriptionsExpanded ? "Thu gọn mô tả" : "Mở mô tả"}</button>` : ""}
    </div>
    <div class="equip-inventory-list">${listHtml}</div>
  `;

  const descToggle = box.querySelector(".equip-desc-toggle");
  if (descToggle) {
    descToggle.addEventListener("click", () => {
      profileEquipmentDescriptionsExpanded = !profileEquipmentDescriptionsExpanded;
      if (typeof render === "function") render();
      else renderProfileEquipmentBox(state);
    });
  }

  box.querySelectorAll("button[data-equip-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = getProfileEquipmentById(btn.dataset.equipId);
      if (!item) return;
      if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, state)) {
        if (typeof addLog === "function") addLog(`[${item.name}] Không hợp nhánh hiện tại.`);
        return;
      }
      if (typeof equipItem === "function") {
        equipItem(btn.dataset.equipId, state, typeof addLog === "function" ? addLog : null);
      }
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  });

  box.querySelectorAll("button[data-unequip-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (typeof unequipSlot === "function") {
        unequipSlot(btn.dataset.unequipSlot, state, typeof addLog === "function" ? addLog : null);
      }
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  });
}

function renderProfileFoundationBox(state) {
  const box = document.getElementById("profile-foundation-box");
  if (!box || !state) return;

  const displayName = typeof getDisplayCharacterName === "function"
    ? getDisplayCharacterName(state)
    : (state.characterName || "Vô Danh Đạo Nhân");
  const safeDisplayName = escapeProfileText(displayName);
  const branchName = getProfileBranchName(state);

  const rootText = state.root
    ? `<strong>${state.root.name}</strong> (${state.root.quality} • ${state.root.category}) — Hệ số tu vi <strong>x${state.root.xpMult}</strong>`
    : "Chưa quay Linh Căn.";

  const traitText = state.innateTrait
    ? `<strong>${state.innateTrait.name}</strong> (${state.innateTrait.special ? "Đặc Biệt" : "Thường"}) — ${state.innateTrait.desc}`
    : "Chưa quay Thiên Sinh Tính Trạng.";

  box.innerHTML = `
    <div class="section-label">Căn Cơ &amp; Tính Trạng</div>
    <div class="profile-foundation-card">
      <div class="profile-foundation-line"><span>Đạo Hiệu:</span> <div>${getProfileEquippedTitleHtml(state)}<strong>${safeDisplayName}</strong> • ${branchName}</div></div>
      <div class="profile-foundation-line"><span>Linh Căn:</span> <div>${rootText}</div></div>
      <div class="profile-foundation-line"><span>Tính Trạng:</span> <div>${traitText}</div></div>
    </div>
  `;
}

let activeProfileManualFilter = "all";

function renderProfileManualsBox(state) {
  const box = document.getElementById("profile-manuals-box");
  if (!box || !state || typeof MANUALS_SYSTEM === "undefined") return;

  MANUALS_SYSTEM.normalizeState(state);
  const eq = MANUALS_SYSTEM.getEquippedManualObjects(state);
  const bonuses = MANUALS_SYSTEM.getActiveBonuses(state);
  const fc = bonuses.fireControl;
  const bl = bonuses.backlash;
  const fragCount = Number(state.manualFragments || 0);
  const fragReq = MANUALS_SYSTEM.FRAGMENTS_REQUIRED;
  const canCombine = !state.isDead && fragCount >= fragReq;
  const floor = MANUALS_SYSTEM.getCurrentFloor(state);
  const safeMaxIdx = MANUALS_SYSTEM.getSafeManualTierIndex(floor) + MANUALS_SYSTEM.BACKLASH_SAFE_OFFSET;

  const badgeOf = (tier) => (typeof TIER_CONFIG !== "undefined"
    ? TIER_CONFIG.getBadgeHtml(tier)
    : `<span class="hv-tier-badge">${escapeProfileText(tier)}</span>`);

  const slotOrder = ["chuTu", "khongHoa", "phuTro"];
  const slotsHtml = slotOrder.map((slotKey) => {
    const meta = MANUALS_SYSTEM.slotMeta[slotKey];
    const m = eq[slotKey];
    if (!m) {
      return `
        <div class="hv-manual-slot is-empty">
          <div class="hv-manual-slot-head">
            <span>${meta.icon} <strong>${escapeProfileText(meta.label)}</strong></span>
            <span class="hv-manual-slot-empty">Trống</span>
          </div>
          <div class="hv-manual-slot-desc">${escapeProfileText(meta.roleDesc)}</div>
        </div>
      `;
    }
    const overDiff = Math.max(0, m.tierIndex - safeMaxIdx);
    return `
      <div class="hv-manual-slot ${overDiff > 0 ? "is-backlash" : "is-equipped"}">
        <div class="hv-manual-slot-head">
          <span>${meta.icon} <strong>${escapeProfileText(m.name)}</strong> ${badgeOf(m.tier)}</span>
          <button type="button" class="nv-unequip-btn" data-manual-unequip="${slotKey}" ${state.isDead ? "disabled" : ""}>Gỡ</button>
        </div>
        <div class="hv-manual-slot-eff">${escapeProfileText(MANUALS_SYSTEM.formatManualEffectSummary(m))}</div>
        ${overDiff > 0 ? `<div class="hv-manual-over-tag">⚠ Vượt cảnh +${overDiff} bậc (gây Phản Phệ)</div>` : ""}
      </div>
    `;
  }).join("");

  const ownedManuals = (state.manuals || [])
    .map((id) => MANUALS_SYSTEM.getManualById(id))
    .filter(Boolean)
    .sort((a, b) => b.tierIndex - a.tierIndex || a.name.localeCompare(b.name, "vi"));

  const filtered = activeProfileManualFilter === "all"
    ? ownedManuals
    : ownedManuals.filter((m) => m.group === activeProfileManualFilter);

  const filterChips = [
    { id: "all", label: `Tất cả (${ownedManuals.length})` },
    { id: "chu-tu", label: "📘 Chủ Tu" },
    { id: "khong-hoa", label: "🔥 Khống Hỏa" },
    { id: "phu-tro", label: "🌀 Phụ Trợ" }
  ].map((f) => `<button type="button" class="choice-chip ${activeProfileManualFilter === f.id ? "is-selected" : ""}" data-manual-filter="${f.id}">${f.label}</button>`).join("");

  const listHtml = filtered.length
    ? filtered.map((m) => {
        const isEquipped = state.equippedManuals[m.slot] === m.id;
        const meta = MANUALS_SYSTEM.slotMeta[m.slot];
        const overDiff = Math.max(0, m.tierIndex - safeMaxIdx);
        return `
          <div class="hv-manual-row ${isEquipped ? "is-active" : ""}">
            <div class="hv-manual-row-info">
              <div class="hv-manual-row-title">${meta.icon} <strong>${escapeProfileText(m.name)}</strong> ${badgeOf(m.tier)} <span class="hv-rar-tag">${escapeProfileText(meta.label)}</span></div>
              <div class="hv-manual-row-eff">${escapeProfileText(MANUALS_SYSTEM.formatManualEffectSummary(m))}</div>
              <div class="hv-manual-row-desc">${escapeProfileText(m.desc)}${overDiff > 0 ? ` • <span style="color:#fca5a5;">⚠ Vượt ngưỡng T${floor} (+${overDiff} bậc)</span>` : ""}</div>
            </div>
            <button type="button" class="choice-chip ${isEquipped ? "is-selected" : ""}" data-manual-equip="${escapeProfileText(m.id)}" ${state.isDead || isEquipped ? "disabled" : ""}>${isEquipped ? "Đang Dùng" : "Trang Bị"}</button>
          </div>
        `;
      }).join("")
    : `<div class="event-desc" style="margin:6px 0 0;">Chưa có bí tịch Công Pháp nào trong mục này — đánh quái/Boss hoặc ghé <strong>Thương Hội NPC</strong> để tìm mua (có bán Thuật Khống Hỏa).</div>`;

  box.innerHTML = `
    <div class="section-label">Công Pháp (14 Bậc) &amp; Khống Hỏa</div>
    <div class="hv-fire-control-pill ${fc.unlocked ? "is-unlocked" : "is-locked"}">
      <span>${fc.unlocked ? "🔥 Đã Mở Khống Hỏa (Sẵn sàng Lò Luyện Đan):" : "🔒 Chưa Mở Khống Hỏa:"}</span>
      <strong>${escapeProfileText(fc.label)}</strong>
    </div>
    ${bl.active ? `<div class="hv-backlash-banner">⚠ ${escapeProfileText(bl.label)}</div>` : `<div class="hv-manual-safe-note">Ngưỡng an toàn Tầng ${floor}: tối đa <strong>${escapeProfileText(bl.safeMaxTierName)}</strong> (vượt quá 2 bậc sẽ kích hoạt Phản Phệ Vượt Cảnh).</div>`}

    <div class="hv-manual-slots-grid">${slotsHtml}</div>

    <div class="hv-fragments-box">
      <div class="hv-fragments-info">
        <strong>🧩 Tàn Quyển Công Pháp: ${fragCount} / ${fragReq} mảnh</strong>
        <span>Rớt từ quái/Boss Tầng 6+ • Ghép đủ 3 mảnh nhận Công Pháp bậc cao hơn tầng hiện tại</span>
      </div>
      <button type="button" class="cloud-btn is-sm is-primary" data-manual-combine="1" ${canCombine ? "" : "disabled"}>Ghép Bí Kíp (${fragCount}/${fragReq})</button>
    </div>

    <div class="hv-manual-filter-row">${filterChips}</div>
    <div class="hv-manual-list">${listHtml}</div>
  `;

  box.querySelectorAll("[data-manual-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeProfileManualFilter = btn.dataset.manualFilter || "all";
      renderProfileManualsBox(state);
    });
  });

  box.querySelectorAll("[data-manual-equip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const logFn = typeof addLog === "function" ? addLog : null;
      MANUALS_SYSTEM.equipManual(btn.dataset.manualEquip, state, logFn);
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  });

  box.querySelectorAll("[data-manual-unequip]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const logFn = typeof addLog === "function" ? addLog : null;
      MANUALS_SYSTEM.unequipManual(btn.dataset.manualUnequip, state, logFn);
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  });

  const combineBtn = box.querySelector("[data-manual-combine]");
  if (combineBtn) {
    combineBtn.addEventListener("click", () => {
      const logFn = typeof addLog === "function" ? addLog : null;
      MANUALS_SYSTEM.combineFragments(state, logFn);
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  }
}

function renderProfileTab() {
  const state = getProfileState();
  if (!state) return;

  const host = document.getElementById("profile-tab-content");
  if (host && !document.getElementById("profile-stats-box")) {
    host.innerHTML = `
      <div class="profile-stack">
        <section id="profile-stats-box" class="profile-card"></section>
        <section id="profile-kimdan-box" class="profile-card" hidden></section>
        <section id="profile-equipment-box" class="profile-card"></section>
        <section id="profile-manuals-box" class="profile-card"></section>
        <section id="profile-foundation-box" class="profile-card"></section>
        <section id="profile-corruption-box" class="profile-card"></section>
      </div>
    `;
  } else if (host && !document.getElementById("profile-manuals-box")) {
    const eqBox = document.getElementById("profile-equipment-box");
    const manSec = document.createElement("section");
    manSec.id = "profile-manuals-box";
    manSec.className = "profile-card";
    if (eqBox && eqBox.parentNode) eqBox.parentNode.insertBefore(manSec, eqBox.nextSibling);
    else host.appendChild(manSec);
  }

  renderProfileHeaderBox(state);
  renderProfileStatsBox(state);
  renderProfileKimDanBox(state);
  renderProfileEquipmentBox(state);
  renderProfileManualsBox(state);
  renderProfileFoundationBox(state);

  const corrBox = document.getElementById("profile-corruption-box");
  if (corrBox) {
    const gVal = Number(state.ghostTaint || 0);
    const mVal = Number(state.mutTaint || 0);
    const gBadge = typeof getGhostStatus === "function" ? getGhostStatus(gVal).badge : "";
    const mBadge = typeof getMutStatus === "function" ? getMutStatus(mVal).badge : "";
    corrBox.innerHTML = `
      <div class="section-label">Tình Trạng Ô Nhiễm</div>
      <div class="event-desc" style="margin-bottom: 0;">
        Quỷ Hóa: <strong>${gVal}</strong> / 100${gBadge ? ` (${gBadge})` : ""} • Dị Hóa: <strong>${mVal}</strong> / 100${mBadge ? ` (${mBadge})` : ""}
      </div>
    `;
  }
}


function renderProfileKimDanBox(state) {
  const box = document.getElementById("profile-kimdan-box");
  if (!box || !state) return;
  const isLuyenKhi = state.branchId === "luyen-khi";
  if (!isLuyenKhi || typeof KIM_DAN_PHAM === "undefined" || typeof getKimDanRequirements !== "function") {
    box.hidden = true;
    return;
  }
  box.hidden = false;

  const gradeNames = {
    "me-vong": "Mê Võng Kim Đan",
    "quy-di": "Quỷ Dị Kim Đan",
    "thien-dao": "Thiên Đạo Kim Đan",
    "dia-dao": "Địa Đạo Kim Đan",
    "nhan-dao": "Nhân Đạo Kim Đan",
    "default": "Kim Đan Chuẩn"
  };
  const dropHints = {
    "me-vong": "Hư Võng Hạch (Hạch Tâm Hư Vệ / Huyết Tế Dị Tu • ×2 lúc Hư Không Tĩnh Mịch) + Mê Võng Tinh (Chế tạo / Hư Không tầng 2–3).",
    "quy-di": "Cực Âm Hồn (U Trạch Quỷ Ảnh / Quỷ Khốc Âm Sát • ×2 lúc Huyết Vụ) + Trấn Ma Thủy (Chế tạo).",
    "thien-dao": "Thiên Chi Tinh (Hạch Tâm Hư Vệ / Huyết Tế Dị Tu) + Thiên Lôi Dịch (chỉ ngưng tụ lúc ⛈️ Lôi Vũ hoặc minigame Hứng Lôi Dịch).",
    "dia-dao": "Địa Long Lệ (Hạch Tâm Hư Vệ tầng 3 • ×1.5 lúc Hư Không Tĩnh Mịch).",
    "nhan-dao": "Nhân Căn Thảo (Cổ Mộc Dị Thức tầng 1–3 • ×1.5 lúc Sương Xám)."
  };

  const achieved = state.kimDanGrade;
  const achievedBanner = achieved
    ? `<div class="kimdan-grade-banner"><span>Phẩm Kim Đan đã thành:</span><strong>★ ${gradeNames[achieved] || achieved}</strong></div>`
    : `<div class="kimdan-grade-banner"><span>Ưu tiên khi đột phá Trúc Cơ ➜ Kim Đan:</span><strong>Mê Võng &gt; Quỷ Dị &gt; Thiên Đạo &gt; Địa Đạo &gt; Nhân Đạo</strong></div>`;

  const priority = typeof KIM_DAN_PRIORITY !== "undefined" ? KIM_DAN_PRIORITY : ["me-vong", "quy-di", "thien-dao", "dia-dao", "nhan-dao"];
  const cardsHtml = priority.map((gid) => {
    const spec = KIM_DAN_PHAM[gid];
    if (!spec) return "";
    const reqs = getKimDanRequirements(state, gid);
    const qualified = typeof meetsKimDanGrade === "function" ? meetsKimDanGrade(state, gid) : reqs.every((r) => r.ok);
    const kiepCount = (spec.tribulation || []).reduce((s, x) => s + Number(x.n || 0), 0);
    return `
      <article class="kimdan-card ${qualified ? "is-qualified" : ""}">
        <div class="kimdan-card-head">
          <span>${spec.name}</span>
          <span class="kimdan-status-pill">${achieved === gid ? "Đã Thành" : qualified ? "Đủ Điều Kiện" : (kiepCount ? `${kiepCount} Kiếp` : "Không Kiếp")}</span>
        </div>
        <ul class="kimdan-req-list">
          ${reqs.map((r) => `<li class="kimdan-req-item ${r.ok ? "is-ok" : "is-miss"}">${r.ok ? "✓" : "✗"} ${escapeProfileText(r.label)}</li>`).join("")}
        </ul>
        <div class="kimdan-hint">${dropHints[gid] || ""}</div>
      </article>
    `;
  }).join("");

  box.innerHTML = `
    <div class="section-label">Điều Kiện &amp; Phẩm Kim Đan</div>
    ${achievedBanner}
    <div class="kimdan-grid">${cardsHtml}</div>
  `;
}
