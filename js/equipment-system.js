const KIEM_TU_CORE_HP_PCT = 0.01;

function isDaoGuiItemEquipped(itemId, state = gameState) {
  return Boolean(state?.equipped && (state.equipped.weapon === itemId || state.equipped.artifact === itemId));
}

function isDangGiaiActive(state = gameState, now = Date.now()) {
  return Boolean(state && Number(state.dangGiaiActiveUntil || 0) > now);
}

function clearDaoGuiTemporaryState(state = gameState) {
  if (!state) return;
  state.hienTeStance = 0;
  state.dangGiaiActiveUntil = 0;
  state.dangGiaiShield = 0;
  state.maskDamageReady = false;
}

function resetDaoGuiCharacterState(state = gameState) {
  if (!state) return;
  clearDaoGuiTemporaryState(state);
  state.dangGiaiCount = 0;
  state.dangGiaiFreeNext = false;
  state.dangGiaiCooldownUntil = 0;
  state.maskShards = 0;
  state.maskTickAt = 0;
  state.xuongSongPenalty = null;
  if (Array.isArray(state.inventory)) {
    state.inventory = state.inventory.filter((id) => id !== DAOGUI_CONFIG.itemIds.shard);
  }
}

function expireDangGiaiWindow(state = gameState, now = Date.now()) {
  if (!state || !Number(state.dangGiaiActiveUntil || 0) || Number(state.dangGiaiActiveUntil) > now) return false;
  state.dangGiaiActiveUntil = 0;
  state.dangGiaiShield = 0;
  if (typeof saveGameState === "function") saveGameState(state);
  return true;
}

function formatDaoGuiRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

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

function getUngearedCharacterAttr(key, state = gameState) {
  if (!state) return 0;
  const branch = (GAME_DATA.branches || []).find((entry) => entry.id === state.branchId);
  const base = state.baseAttrsSnapshot && Object.keys(state.baseAttrsSnapshot).length
    ? state.baseAttrsSnapshot
    : branch?.baseAttrs || {};
  const step = typeof getAttrStepValue === "function" ? getAttrStepValue(key) : 1;
  let value = Number(base[key] || 0) + Number(state.allocatedAttrs?.[key] || 0) * step;
  if (state.hasRolledTrait && state.innateTrait) {
    if (key === "mayMan" && state.innateTrait.id === "may-man") value += 2;
    if (key === "triTue" && state.innateTrait.id === "thong-minh") value += 2;
    if (key === "canCot" && state.innateTrait.id === "cuong-trang") value += 2;
    if (key === "khiHuyet" && state.innateTrait.id === "cuong-trang") value += 10;
    if (key === "linhLuc" && state.innateTrait.id === "dan-linh") value += 2;
  }
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  return clamp(value, 0, attrCap);
}

function getEquipmentRequirementMultiplier(item, state = gameState) {
  if (Array.isArray(state?.statReqExemptItems) && state.statReqExemptItems.includes(item?.id)) return 1;
  if (!item || GAME_DATA.balance.equipmentRequirements.softPenalty !== true) return 1;
  const missing = Object.entries(item.statReq || {}).reduce((sum, [key, required]) => {
    return sum + Math.max(0, Number(required) - getUngearedCharacterAttr(key, state));
  }, 0);
  return clamp(1 - missing * 0.1, 0, 1);
}

function canEquipItem(item, state = gameState) {
  if (!item) return { ok: false, reason: "Không tìm thấy trang bị." };
  if (!state || state.isDead) return { ok: false, reason: "Không khả dụng." };
  if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, state)) {
    return { ok: false, reason: "Không đúng Nhánh Chủ Tu." };
  }
  const isExempt = Array.isArray(state.statReqExemptItems) && state.statReqExemptItems.includes(item.id);
  if (!isExempt && GAME_DATA.balance.equipmentRequirements.softPenalty !== true) {
    for (const [key, required] of Object.entries(item.statReq || {})) {
      const current = getUngearedCharacterAttr(key, state);
      if (current < Number(required)) {
        const label = GAME_DATA.attrLabels[key] || key;
        return { ok: false, reason: `Cần ${label} ${required}, bạn có ${Math.floor(current)}` };
      }
    }
  }
  return { ok: true, reason: "" };
}

function getEffectiveAttr(key, state = gameState) {
  if (!state) return 0;
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  const attrVal = clamp(Number((state.attrs && state.attrs[key]) || 0), 0, attrCap);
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

  const _toFin=(v,d)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d,prevMaxHp=Math.max(1,_toFin(state.maxHp,100));
  const prevMaxSanity=Math.max(1,_toFin(state.maxSanity,100)),_pHp=_toFin(state.hp,prevMaxHp),_alive=!state.isDead&&_pHp>0;
  const hpRatio=clamp(_pHp/prevMaxHp,0,1);
  const sanRatio=clamp(_toFin(state.sanity,prevMaxSanity)/prevMaxSanity,0,1);

  const nextAttrs = { ...base };
  Object.keys(nextAttrs).forEach((key) => {
    const extraPoints=_toFin(allocated[key],0);
    const step =
      typeof getAttrStepValue === "function"
        ? getAttrStepValue(key)
        : key === "khiHuyet"
        ? 10
        : key === "minhTam"
        ? 5
        : 1;
    nextAttrs[key]=_toFin(nextAttrs[key],0)+extraPoints*step;
  });

  if (state.hasRolledTrait && state.innateTrait) {
    const t = state.innateTrait;
    if (t.id === "may-man") nextAttrs.mayMan=_toFin(nextAttrs.mayMan,0)+2;
    else if (t.id === "thong-minh") nextAttrs.triTue=_toFin(nextAttrs.triTue,0)+2;
    else if (t.id === "cuong-trang") {
      nextAttrs.canCot=_toFin(nextAttrs.canCot,0)+2;
      nextAttrs.khiHuyet=_toFin(nextAttrs.khiHuyet,0)+10;
    } else if (t.id === "dan-linh") nextAttrs.linhLuc=_toFin(nextAttrs.linhLuc,0)+2;
  }

  const eq = getEquippedItems(state);
  [eq.weapon, eq.artifact].forEach((item) => {
    if (!item || !item.statBonus) return;
    const requirementMult=_toFin(getEquipmentRequirementMultiplier(item,state),1);
    Object.keys(item.statBonus).forEach((k) => {
      if (k in nextAttrs) {
        nextAttrs[k] = _toFin(nextAttrs[k],0)+_toFin(item.statBonus[k],0)*requirementMult;
      }
    });
  });

  if (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.getActiveBonuses === "function") {
    const manualBonus = MANUALS_SYSTEM.getActiveBonuses(state).statBonus || {};
    Object.keys(manualBonus).forEach((k) => {
      if (k in nextAttrs) {
        nextAttrs[k] = _toFin(nextAttrs[k],0)+_toFin(manualBonus[k],0);
      }
    });
  }

  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  Object.keys(nextAttrs).forEach((key) => {
    nextAttrs[key] = clamp(Number(nextAttrs[key] || 0), 0, attrCap);
  });

  const btHp = Math.max(0, Math.min(240, _toFin(state.breakthroughBonusHp,0)));
  const btCore = Math.max(0, Math.min(180, _toFin(state.breakthroughBonusCore,0)));
  const baseCore=Math.max(10,_toFin((branch&&branch.maxCore)||state.branchMaxCore,80)),_nMC=Math.max(1,baseCore+btCore),_cC=_toFin(state.branchCore,_nMC);

  const scaledHpAttr = typeof getSoftScaledAttr === "function"
    ? Math.round(_toFin(getSoftScaledAttr(_toFin(nextAttrs.khiHuyet,100)),100))
    : _toFin(nextAttrs.khiHuyet,100);
  const baseComputedMaxHp = Math.max(50, scaledHpAttr + btHp);
  const coreRatio = Math.max(
    0,
    Math.min(1, _cC/_nMC)
  );
  const kiemTuCoreHpBonus = state.branchId === "kiem-tu"
    ? Math.round(baseComputedMaxHp*(typeof KIEM_TU_CORE_HP_PCT!=="undefined"?_toFin(KIEM_TU_CORE_HP_PCT,0):0)*coreRatio)
    : 0;
  const mindHpPctBonus =
    typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function"
      ? _toFin(MIND_METHODS_SYSTEM.getActiveBonuses(state)?.stats?.hpPct,0) / 100
      : 0;
  const maxHpPctBonus = [eq.weapon, eq.artifact].reduce(
    (sum, item) => sum + _toFin(item?.maxHpPctBonus,0)*_toFin(getEquipmentRequirementMultiplier(item,state),1),
    0
  ) + mindHpPctBonus;
  const hpPenalty=clamp(_toFin(state.xuongSongPenalty?.hpPct,0),0,1);
  const _rMH=Math.round((baseComputedMaxHp+kiemTuCoreHpBonus)*(1+maxHpPctBonus)*(1-hpPenalty)),computedMaxHp=Math.max(1,Number.isFinite(_rMH)?_rMH:prevMaxHp);
  const safeFloorHp = keepHpRatio ? Math.min(prevMaxHp, computedMaxHp) : computedMaxHp;
  const maxSanityPctBonus = [eq.weapon, eq.artifact].reduce(
    (sum, item) => sum + _toFin(item?.maxSanityPctBonus,0)*_toFin(getEquipmentRequirementMultiplier(item,state),1),
    0
  );
  const sanityPenalty=clamp(_toFin(state.xuongSongPenalty?.msPct,0),0,1);
  const _rMS=Math.round(_toFin(nextAttrs.minhTam,100)*(1+maxSanityPctBonus)*(1-sanityPenalty)),computedMaxSanity=Math.max(1,Number.isFinite(_rMS)?_rMS:prevMaxSanity);

  state.attrs = nextAttrs;
  state.maxHp = Math.max(computedMaxHp, safeFloorHp);
  state.maxSanity = computedMaxSanity;
  state.branchMaxCore=_nMC;
  state.branchCore=clamp(_cC,0,_nMC);

  if (keepHpRatio) {
    state.hp = clamp(Math.round(hpRatio*state.maxHp),_alive?1:0,state.maxHp);
    state.sanity = clamp(Math.round(sanRatio * state.maxSanity), 0, state.maxSanity);
  } else {
    state.hp = state.maxHp;
    state.sanity = state.maxSanity;
  }
}

function equipItem(itemId, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.isDead || Number(state.hp) <= 0 || typeof getEquipmentById !== "function") return false;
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
  const _mId=typeof DAOGUI_CONFIG!=="undefined"&&DAOGUI_CONFIG?.itemIds?DAOGUI_CONFIG.itemIds.mask:null;if(_mId){if(item.id===_mId&&oldEquippedId!==_mId&&!(Number(state.maskTickAt)>0))state.maskTickAt=Date.now();else if(oldEquippedId===_mId&&item.id!==_mId)state.maskTickAt=0;}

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
  if (!validState || validState.isDead || Number(validState.hp) <= 0 || !validState.equipped) return false;

  const key = slot === "artifact" ? "artifact" : "weapon";
  const equippedId = validState.equipped[key];
  if (!equippedId) return false;

  const item = typeof getEquipmentById === "function" ? getEquipmentById(equippedId) : null;
  validState.equipped[key] = null;
  if (!Array.isArray(validState.inventory)) validState.inventory = [];
  validState.inventory.push(equippedId);
  const _dgMask=typeof DAOGUI_CONFIG!=="undefined"&&DAOGUI_CONFIG?.itemIds?.mask;if(_dgMask&&equippedId===_dgMask) validState.maskTickAt = 0;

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

if (typeof document !== "undefined") {
  let maskRegenTimerId = null;
  const startMaskRegenClock = () => {
    if (typeof DAOGUI_CONFIG!=="undefined"&&DAOGUI_CONFIG?.itemIds?.mask&&gameState&&isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.mask)) {
      gameState.maskTickAt = Date.now();
    }
  };
  const tickMaskRegen = () => {
    if (document.hidden || document.visibilityState !== "visible" || !gameState || gameState.isDead || Number(gameState.hp) <= 0) return;
    if (typeof DAOGUI_CONFIG==="undefined"||!DAOGUI_CONFIG?.itemIds?.mask||!isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.mask)) return;
    const now = Date.now();
    if (!Number(gameState.maskTickAt || 0)) gameState.maskTickAt = now;
    if (!Number.isFinite(Number(DAOGUI_CONFIG.mask?.sanityRegenIntervalMs))||now-Number(gameState.maskTickAt)<Number(DAOGUI_CONFIG.mask.sanityRegenIntervalMs)) return;
    gameState.sanity = clamp((Number(gameState.sanity)||0)+(Number(DAOGUI_CONFIG.mask?.sanityPerTick)||0),0,Math.max(1,Number(gameState.maxSanity)||100));
    gameState.maskTickAt = now;
    if (typeof saveGameState === "function") saveGameState(gameState);
    if (typeof render === "function") render();
  };
  const stopMaskRegenTimer = () => {
    if (maskRegenTimerId != null && typeof window !== "undefined") {
      window.clearInterval(maskRegenTimerId);
      maskRegenTimerId = null;
    }
  };
  const startMaskRegenTimer = () => {
    if (maskRegenTimerId != null || document.hidden || typeof window === "undefined") return;
    maskRegenTimerId = window.setInterval(tickMaskRegen, 1000);
  };
  const onMaskVisibilityChange = () => {
    if (document.hidden) {
      stopMaskRegenTimer();
    } else if (document.visibilityState === "visible") {
      startMaskRegenClock();
      startMaskRegenTimer();
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startMaskRegenClock, { once: true });
  else startMaskRegenClock();
  document.addEventListener("visibilitychange", onMaskVisibilityChange);
  startMaskRegenTimer();
  if (typeof window !== "undefined" && window.EQUIPMENT_SYSTEM) {
    window.EQUIPMENT_SYSTEM.stopMaskRegenTimer = stopMaskRegenTimer;
    window.EQUIPMENT_SYSTEM.destroy = () => {
      stopMaskRegenTimer();
      document.removeEventListener("visibilitychange", onMaskVisibilityChange);
    };
  }
}
