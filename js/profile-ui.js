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

  const rows = Object.keys(attrLabels).map((key) => {
    const baseVal = Number((state.attrs && state.attrs[key]) || 0);
    const totalVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr(key, state) : baseVal;
    const bonus = Math.max(0, totalVal - baseVal);
    const bonusText = bonus > 0 ? ` <small class="stat-bonus">(+${bonus})</small>` : "";
    const canSpend = !state.isDead && Number(state.freeAttrPoints || 0) > 0 && totalVal < 550;
    return `
      <div class="profile-stat-row profile-attr-row">
        <span>${attrLabels[key]}</span>
        <strong>${totalVal}${bonusText}</strong>
        <button type="button" class="choice-chip profile-attr-add" data-profile-attr="${key}" aria-label="Tăng ${attrLabels[key]}" title="Tăng ${attrLabels[key]}" ${canSpend ? "" : "disabled"}>+</button>
      </div>
    `;
  });
  const branchResource = typeof getBranchResourceSnapshot === "function"
    ? getBranchResourceSnapshot(state)
    : null;

  box.innerHTML = `
    <div class="section-label">Chỉ Số Thuộc Tính</div>
    <div class="profile-attr-points">Điểm thuộc tính: <strong>${Number(state.freeAttrPoints || 0)}</strong></div>
    <div class="profile-stat-grid">${rows.join("")}</div>
    ${branchResource?.unlocked ? `<div class="branch-resource-profile"><div class="stat-row"><span>${branchResource.label}</span><strong>${branchResource.value} / ${branchResource.max}</strong></div><div class="bar branch-resource-bar"><div class="fill branch-resource" style="width:${branchResource.percent}%;background-color:${branchResource.color}"></div></div></div>` : ""}
  `;

  box.querySelectorAll("button[data-profile-attr]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof adjustFreeAttr === "function") {
        adjustFreeAttr(button.dataset.profileAttr, 1);
      }
      if (typeof render === "function") render();
      else renderProfileTab();
    });
  });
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
        <div class="equip-name">${eqObj.name}</div>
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
            return `
              <article class="equip-item-row ${isEquipped ? "is-equipped" : ""}">
                <div class="equip-item-main">
                  <div><strong>${item.name}</strong> <small>(${item.slotLabel})</small></div>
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
        <section id="profile-foundation-box" class="profile-card"></section>
        <section id="profile-corruption-box" class="profile-card"></section>
      </div>
    `;
  }

  renderProfileHeaderBox(state);
  renderProfileStatsBox(state);
  renderProfileKimDanBox(state);
  renderProfileEquipmentBox(state);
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
