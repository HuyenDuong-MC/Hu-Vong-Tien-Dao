const KIEM_TU_CORE_HP_PCT = 0.01;

function sanitizeEquipmentForBranch(state = gameState) {
  if (!state || !state.equipped || typeof isItemAllowedForBranch !== "function") return false;
  if (!Array.isArray(state.inventory)) state.inventory = [];

  const returnedItems = [];
  ["weapon", "artifact"].forEach((slot) => {
    const itemId = state.equipped[slot];
    if (!itemId) return;
    const item = typeof getEquipmentById === "function" ? getEquipmentById(itemId) : null;
    if (!item || isItemAllowedForBranch(item, state)) return;
    state.equipped[slot] = null;
    if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
    returnedItems.push(item.name || itemId);
  });

  if (returnedItems.length === 0) return false;
  applyEquipmentStatsAndSync(state, true);
  if (typeof addLog === "function") {
    addLog(`Đã chuyển trang bị không hợp nhánh về Kho Đồ: ${returnedItems.join(", ")}.`);
  }
  if (typeof saveGameState === "function") saveGameState(state);
  return true;
}

function getDisplayCharacterName(state = gameState) {
  const raw = String((state && state.characterName) || "").trim();
  return raw || "Vô Danh Đạo Nhân";
}

function setCharacterName(name, state = gameState) {
  if (!state) return "";
  const cleaned = String(name || "").trim().slice(0, 28);
  state.characterName = cleaned;
  if (typeof saveGameState === "function") saveGameState(state);
  return getDisplayCharacterName(state);
}

function getEquippedItems(state = gameState) {
  if (!state || !state.equipped || typeof getEquipmentById !== "function") {
    return { weapon: null, artifact: null };
  }
  return {
    weapon: state.equipped.weapon ? getEquipmentById(state.equipped.weapon) : null,
    artifact: state.equipped.artifact ? getEquipmentById(state.equipped.artifact) : null
  };
}

function canEquipItem(item, state = gameState) {
  if (!item) return { ok: false, reason: "Không tìm thấy trang bị." };
  if (!state || state.isDead) return { ok: false, reason: "Không khả dụng." };
  if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, state)) {
    return { ok: false, reason: "Không đúng Nhánh Chủ Tu." };
  }
  return { ok: true, reason: "" };
}

function getEffectiveAttr(key, state = gameState) {
  if (!state) return 0;
  const attrVal = clamp(Number((state.attrs && state.attrs[key]) || 0), 0, 550);
  if (key === "khiHuyet") {
    return Math.max(50, attrVal || Number(state.maxHp || 100));
  }
  if (key === "minhTam") {
    return Math.max(50, attrVal || Number(state.maxSanity || 100));
  }
  return attrVal;
}

function applyEquipmentStatsAndSync(state = gameState, keepHpRatio = true) {
  if (!state || !state.attrs) return;
  const branch =
    typeof getCurrentBranch === "function"
      ? getCurrentBranch()
      : { baseAttrs: state.baseAttrsSnapshot || {}, maxCore: 80 };
  const base =
    state.baseAttrsSnapshot && Object.keys(state.baseAttrsSnapshot).length
      ? state.baseAttrsSnapshot
      : branch.baseAttrs || {};
  const allocated = state.allocatedAttrs || {};

  const prevMaxHp = Math.max(1, Number(state.maxHp || 100));
  const prevMaxSanity = Math.max(1, Number(state.maxSanity || 100));
  const hpRatio = clamp(Number(state.hp ?? prevMaxHp) / prevMaxHp, 0, 1);
  const sanRatio = clamp(Number(state.sanity ?? prevMaxSanity) / prevMaxSanity, 0, 1);

  const nextAttrs = { ...base };
  Object.keys(nextAttrs).forEach((key) => {
    const extraPoints = Number(allocated[key] || 0);
    const step =
      typeof getAttrStepValue === "function"
        ? getAttrStepValue(key)
        : key === "khiHuyet"
        ? 10
        : key === "minhTam"
        ? 5
        : 1;
    nextAttrs[key] = Number(nextAttrs[key] || 0) + extraPoints * step;
  });

  if (state.hasRolledTrait && state.innateTrait) {
    const t = state.innateTrait;
    if (t.id === "may-man") nextAttrs.mayMan += 2;
    else if (t.id === "thong-minh") nextAttrs.triTue += 2;
    else if (t.id === "cuong-trang") {
      nextAttrs.canCot += 2;
      nextAttrs.khiHuyet += 10;
    } else if (t.id === "dan-linh") nextAttrs.linhLuc += 2;
  }

  const eq = getEquippedItems(state);
  [eq.weapon, eq.artifact].forEach((item) => {
    if (!item || !item.statBonus) return;
    Object.keys(item.statBonus).forEach((k) => {
      if (k in nextAttrs) {
        nextAttrs[k] = Number(nextAttrs[k] || 0) + Number(item.statBonus[k] || 0);
      }
    });
  });

  Object.keys(nextAttrs).forEach((key) => {
    nextAttrs[key] = clamp(Number(nextAttrs[key] || 0), 0, 550);
  });

  const btHp = Math.max(0, Math.min(240, Number(state.breakthroughBonusHp || 0)));
  const btCore = Math.max(0, Math.min(180, Number(state.breakthroughBonusCore || 0)));
  const baseCore = Math.max(10, Number((branch && branch.maxCore) || state.branchMaxCore || 80));

  const baseComputedMaxHp = Math.max(50, Number(nextAttrs.khiHuyet || 100) + btHp);
  const coreRatio = Math.max(
    0,
    Math.min(1, Number(state.branchCore || 0) / Math.max(1, Number(state.branchMaxCore || 0)))
  );
  const kiemTuCoreHpBonus = state.branchId === "kiem-tu"
    ? Math.round(baseComputedMaxHp * KIEM_TU_CORE_HP_PCT * coreRatio)
    : 0;
  const computedMaxHp = baseComputedMaxHp + kiemTuCoreHpBonus;
  const safeFloorHp = keepHpRatio ? Math.min(prevMaxHp, computedMaxHp) : computedMaxHp;

  state.attrs = nextAttrs;
  state.maxHp = Math.max(computedMaxHp, safeFloorHp);
  state.maxSanity = Math.max(50, Number(nextAttrs.minhTam || 100));
  state.branchMaxCore = baseCore + btCore;
  state.branchCore = clamp(Number(state.branchCore ?? state.branchMaxCore), 0, state.branchMaxCore);

  if (keepHpRatio) {
    state.hp = clamp(Math.round(hpRatio * state.maxHp), 0, state.maxHp);
    state.sanity = clamp(Math.round(sanRatio * state.maxSanity), 0, state.maxSanity);
  } else {
    state.hp = state.maxHp;
    state.sanity = state.maxSanity;
  }
}

function equipItem(itemId, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.isDead || typeof getEquipmentById !== "function") return false;
  const item = getEquipmentById(itemId);
  if (!item) return false;

  const check = canEquipItem(item, state);
  if (!check.ok) {
    if (logFn) logFn(`[${item.name}] ${check.reason}`);
    return false;
  }

  if (!Array.isArray(state.inventory)) state.inventory = [];
  const invIdx = state.inventory.indexOf(itemId);
  if (invIdx < 0) {
    if (logFn) logFn(`Không tìm thấy [${item.name}] trong Kho Đồ.`);
    return false;
  }

  if (!state.equipped) state.equipped = { weapon: null, artifact: null };
  const slot = item.slot === "artifact" ? "artifact" : "weapon";
  const oldEquippedId = state.equipped[slot];

  state.inventory.splice(invIdx, 1);
  if (oldEquippedId) {
    state.inventory.push(oldEquippedId);
  }
  state.equipped[slot] = item.id;

  applyEquipmentStatsAndSync(state, true);
  const synNote = item.favoredBranch === state.branchId ? " (Cộng hưởng nhánh chủ tu!)" : "";
  const rarityNote = item.rarity ? ` • ${item.rarity}` : "";
  const originNote = item.origin ? ` • Nguồn: ${item.origin}` : "";
  if (logFn) logFn(`Đã trang bị [${item.slotLabel}] ${item.name}${rarityNote}${originNote}${synNote}.`);
  if (typeof syncTaintThresholds === "function") syncTaintThresholds();
  if (typeof saveGameState === "function") saveGameState(state);
  return true;
}

const equipItemFromInventory = equipItem;

function unequipSlot(slot, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  const validState = state && typeof state === "object" && state.equipped ? state : gameState;
  const validLogFn = typeof logFn === "function" ? logFn : (typeof addLog === "function" ? addLog : null);
  if (!validState || validState.isDead || !validState.equipped) return false;

  const key = slot === "artifact" ? "artifact" : "weapon";
  const equippedId = validState.equipped[key];
  if (!equippedId) return false;

  const item = typeof getEquipmentById === "function" ? getEquipmentById(equippedId) : null;
  validState.equipped[key] = null;
  if (!Array.isArray(validState.inventory)) validState.inventory = [];
  validState.inventory.push(equippedId);

  applyEquipmentStatsAndSync(validState, true);
  const rarityNote = item && item.rarity ? ` • ${item.rarity}` : "";
  const originNote = item && item.origin ? ` • Nguồn: ${item.origin}` : "";
  if (validLogFn) validLogFn(`Đã tháo [${item ? item.name : equippedId}]${rarityNote}${originNote}, cất vào Kho Đồ.`);
  if (typeof syncTaintThresholds === "function") syncTaintThresholds();
  if (typeof saveGameState === "function") saveGameState(validState);
  return true;
}

if (typeof window !== "undefined") {
  window.EQUIPMENT_SYSTEM = {
    getEquippedItems,
    canEquipItem,
    getEffectiveAttr,
    applyEquipmentStatsAndSync,
    sanitizeEquipmentForBranch,
    equip: equipItem,
    equipItem,
    unequip: unequipSlot,
    unequipSlot
  };
}
