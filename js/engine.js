function getEquippedCombatEffects(state = gameState) {
  const result = {
    dmgMultBonus: 0,
    ghostGainOnTurn: 0,
    ghostGainOnGhostAtk: 0,
    mutGainOnTurn: 0,
    sanityRegenBonus: 0,
    ghostTaintDiscount: 0,
    kiemKhiGain: 0,
    damageTakenBonus: 0
  };
  if (!state || !state.equipped || typeof getEquipmentById !== "function") {
    return result;
  }
  const ghostVal = Number(state.ghostTaint || 0);
  const eqList = [
    state.equipped.weapon ? getEquipmentById(state.equipped.weapon) : null,
    state.equipped.artifact ? getEquipmentById(state.equipped.artifact) : null
  ];
  eqList.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const requirementMult = typeof getEquipmentRequirementMultiplier === "function"
      ? getEquipmentRequirementMultiplier(item, state)
      : 1;
    result.dmgMultBonus += (Number(item.dmgMultBonus || 0) || 0) * requirementMult;
    if (
      item.dmgMultBonusWhenGhostAbove &&
      ghostVal >= Number(item.dmgMultBonusWhenGhostAbove.threshold || 0)
    ) {
      result.dmgMultBonus += (Number(item.dmgMultBonusWhenGhostAbove.bonus || 0) || 0) * requirementMult;
    }
    result.ghostGainOnTurn += (Number(item.ghostGainOnTurn || 0) || 0) * requirementMult;
    result.ghostGainOnGhostAtk += (Number(item.ghostGainOnGhostAtk || 0) || 0) * requirementMult;
    result.mutGainOnTurn += (Number(item.mutGainOnTurn || 0) || 0) * requirementMult;
    result.sanityRegenBonus += (Number(item.sanityRegenBonus || 0) || 0) * requirementMult;
    result.kiemKhiGain += (Number(item.kiemKhiGain || 0) || 0) * requirementMult;
    if (state.branchId === "quy-tu" && item.favoredBranch === "quy-tu") {
      result.ghostTaintDiscount += requirementMult;
    }
  });
  if (state.hienTeStance === DAOGUI_CONFIG.altarOffering.five.tier) result.damageTakenBonus = DAOGUI_CONFIG.altarOffering.five.damageTaken;
  if (state.hienTeStance === DAOGUI_CONFIG.altarOffering.fifteen.tier) result.damageTakenBonus = DAOGUI_CONFIG.altarOffering.fifteen.damageTaken;
  return result;
}

let monsterXpWeightMeanCache;

function getMonsterXpWeightMean() {
  if (monsterXpWeightMeanCache !== undefined) return monsterXpWeightMeanCache;
  const foes = typeof MONSTER_DATA !== "undefined" && Array.isArray(MONSTER_DATA.foes)
    ? MONSTER_DATA.foes
    : [];
  const eligibleFoes = foes.filter((foe) => !/Boss|Vượt/.test(String(foe.kind || "")));
  monsterXpWeightMeanCache = eligibleFoes.length
    ? eligibleFoes.reduce((total, foe) => total + Number(foe.xp || 0), 0) / eligibleFoes.length
    : 1;
  return monsterXpWeightMeanCache;
}

function getXpBonus(state = gameState, includeZoneBuffs = false) {
  let bonus = Number(state?.xpBonus || 0) + Number(state?.blessingXpBonus || 0) + Number(state?.titleXpBonus || 0);
  const titleBonus = Number(state?.title?.xpBonus || 0);
  bonus += titleBonus;
  if (state?.equipped && typeof getEquipmentById === "function") {
    [state.equipped.weapon, state.equipped.artifact].forEach((itemId) => {
      const item = getEquipmentById(itemId);
      const requirementMult = typeof getEquipmentRequirementMultiplier === "function"
        ? getEquipmentRequirementMultiplier(item, state)
        : 1;
      bonus += Number(item?.xpBonus || 0) * requirementMult;
    });
  }
  if (typeof ATTR_SYSTEM !== "undefined") {
    bonus += Number(ATTR_SYSTEM.getDerived(state).xpBonus || 0);
  }
  if (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.getActiveBonuses === "function") {
    bonus += Number(MANUALS_SYSTEM.getActiveBonuses(state).xpBonus || 0);
  }
  if (includeZoneBuffs) {
    const trait = typeof getZoneTrait === "function" ? getZoneTrait(state.zoneIndex, state) : null;
    bonus += Number(trait?.xpMult || 1) - 1;
    bonus += Number(state.leylineScoutBuff?.xpMultBonus || 0);
    if (typeof WEATHER_SYSTEM !== "undefined") {
      bonus += Number(WEATHER_SYSTEM.getEffects(state).xpMult || 1) - 1;
    }
  }
  return clamp(bonus, -0.95, 2.5);
}

function getLuyenKhiSignatureRules() {
  return (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.luyenKhiSignature) || {
    cultivateGain: 18,
    normalAttackGain: 12,
    maxBurstBonus: 0.35,
    weaponGainBonus: 4,
    artifactGainBonus: 6
  };
}

function resetBranchResources(state = gameState) {
  if (!state || typeof getBranchResourceConfig !== "function") return;
  Object.values(CULTIVATION_DATA.branchResources || {}).forEach((resource) => {
    if (resource && resource.stateKey) state[resource.stateKey] = 0;
  });
  state.kimThanTurns = 0;
  state.kimThanReduction = 0;
}

function getBranchReworkRules(key) {
  return CULTIVATION_DATA.branchRework[key] || {};
}

function getBranchTaintCleanseMultiplier(state = gameState) {
  return state?.branchId === "luyen-the"
    ? Number(getBranchReworkRules("huyetKhi").taintCleanseMultiplier ?? 0.7)
    : 1;
}

function gainBranchResource(branchId, amount, logFn = typeof addLog === "function" ? addLog : null) {
  const state = gameState;
  const config = getBranchResourceConfig(branchId);
  if (!state || state.branchId !== branchId || !config || !isBranchResourceUnlocked(state)) return 0;
  const max = Math.max(1, Number(config.max) || 100);
  const previous = clamp(Number(state[config.stateKey]) || 0, 0, max);
  const linhExtra = Number(amount) > 0 && typeof ATTR_SYSTEM !== "undefined"
    ? Number(ATTR_SYSTEM.getDerived(state).branchResBonus || 0)
    : 0;
  state[config.stateKey] = Math.min(max, previous + Math.max(0, (Number(amount) || 0) + linhExtra));
  const gained = state[config.stateKey] - previous;
  if (gained > 0 && logFn) logFn(`[${config.label}] Tích lũy +${gained} (${state[config.stateKey]}/${max}).`);
  return gained;
}

function addLuyenKhiFlow(baseGain, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || state.branchId !== "luyen-khi" || typeof isBranchResourceUnlocked !== "function" || !isBranchResourceUnlocked(state)) return 0;
  const rules = getLuyenKhiSignatureRules();
  const max = typeof getBranchResourceMax === "function" ? getBranchResourceMax(state, "luyen-khi") : Math.max(1, Number(getBranchResourceConfig("luyen-khi")?.max) || 100);
  const equippedBonus = ["weapon", "artifact"].reduce((total, slot) => {
    const item = state.equipped?.[slot] && typeof getEquipmentById === "function"
      ? getEquipmentById(state.equipped[slot])
      : null;
    return total + (typeof getLuyenKhiChannelGainBonus === "function" ? getLuyenKhiChannelGainBonus(item, state) : 0);
  }, 0);
  const previous = clamp(Number(state.chanKhi) || 0, 0, max);
  const activeMultiplier = isDangGiaiActive(state) ? DAOGUI_CONFIG.dangGiai.chanKhiMultiplier : 1;
  const linhExtra = Number(baseGain) > 0 && typeof ATTR_SYSTEM !== "undefined"
    ? Number(ATTR_SYSTEM.getDerived(state).branchResBonus || 0)
    : 0;
  const gain = Math.max(0, Number(baseGain) || 0) * activeMultiplier + equippedBonus + linhExtra;
  state.chanKhi = Math.min(max, previous + gain);
  const actualGain = state.chanKhi - previous;
  const resourceLabel = getBranchResourceConfig("luyen-khi")?.label || "Chân Khí";
  if (actualGain > 0 && logFn) logFn(`[${resourceLabel}] Lưu chuyển +${actualGain} (${state.chanKhi}/${max}).`);
  return actualGain;
}

function applyCultivationBranchResource(state = gameState) {
  if (!state || state.branchId !== "luyen-khi") return 0;
  return addLuyenKhiFlow(getLuyenKhiSignatureRules().cultivateGain, state);
}

function applyTurnEquipmentEffects(state = gameState, opts = {}) {
  if (!state || state.isDead || typeof getEquippedCombatEffects !== "function") return;
  const eqEff = getEquippedCombatEffects(state);
  const usedGhostAtk = Boolean(opts.usedGhostAtk);
  const usedAttackTurn = Boolean(opts.usedAttackTurn);
  const usedCultivateOrCalm = Boolean(opts.usedCultivateOrCalm);

  let ghostDelta = Number(eqEff.ghostGainOnTurn || 0);
  if (usedGhostAtk) {
    ghostDelta += Number(eqEff.ghostGainOnGhostAtk || 0);
  }
  if (ghostDelta !== 0) {
    if (ghostDelta > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.scaleTaintGain === "function") {
      ghostDelta = ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, ghostDelta);
    }
    const discount = ghostDelta > 0 ? Number(eqEff.ghostTaintDiscount || 0) : 0;
    const finalGhost = ghostDelta > 0 ? Math.max(1, ghostDelta - discount) : ghostDelta;
    state.ghostTaint = clamp(Number(state.ghostTaint || 0) + finalGhost, 0, 100);
  }

  if (usedAttackTurn && Number(eqEff.mutGainOnTurn || 0) !== 0) {
    let mutDelta = Number(eqEff.mutGainOnTurn || 0);
    if (mutDelta > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.scaleTaintGain === "function") {
      mutDelta = ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, mutDelta);
    }
    state.mutTaint = clamp(Number(state.mutTaint || 0) + mutDelta, 0, 100);
  }

  if (usedCultivateOrCalm && Number(eqEff.sanityRegenBonus || 0) !== 0) {
    const sanBonus = Number(eqEff.sanityRegenBonus || 0);
    state.sanity = clamp(Number(state.sanity || 0) + sanBonus, 0, Number(state.maxSanity || 100));
  }
}

function clampLegacyBreakthrough(state = gameState) {
  if (!state) return;
  const maxHpCap = 240;
  const maxCoreCap = 180;
  state.breakthroughBonusHp = clamp(Number(state.breakthroughBonusHp || 0), 0, maxHpCap);
  state.breakthroughBonusCore = clamp(Number(state.breakthroughBonusCore || 0), 0, maxCoreCap);
}

function getBranchRealms() {
  if (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch) {
    return (
      CULTIVATION_DATA.realmsByBranch[gameState.branchId] ||
      CULTIVATION_DATA.realmsByBranch["luyen-khi"] ||
      []
    );
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.realms) || [];
}

function getCultivationRules() {
  if (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.rules) {
    return CULTIVATION_DATA.rules;
  }
  return {
    baseCultivateXp: 12,
    hpRegenOnCultivate: 6,
    sanityRegenOnCultivate: 4,
    highFloorMin: 3,
    highFloorTaintChance: 0.25,
    highFloorGhostGain: 5,
    highFloorMutGain: 4,
    highFloorSanityLoss: 7,
    exposedBreakthroughExtraRisk: 0.2,
    failHpLoss: 20,
    failSanityLoss: 16,
    failGhostGain: 9,
    failMutGain: 8,
    successMaxHpGain: 20,
    successBranchCoreGain: 15
  };
}

function getMonsterPool(overleveled = false) {
  if (typeof MONSTER_DATA !== "undefined") {
    return overleveled ? (MONSTER_DATA.overleveledFoes || []) : (MONSTER_DATA.foes || []);
  }
  return overleveled ? (GAME_DATA.overleveledFoes || []) : (GAME_DATA.foes || []);
}

function getZones() {
  if (typeof getMapZones === "function") {
    const mapZones = getMapZones();
    if (Array.isArray(mapZones) && mapZones.length > 0) return mapZones;
  }
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.zones)) {
    return EVENT_DATA.zones;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.zones) || [];
}

function getScenarios() {
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.scenarios)) {
    return EVENT_DATA.scenarios;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.scenarios) || [];
}

function getSmAndItems() {
  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    return ITEM_DATA.smAndItems;
  }
  return (typeof GAME_DATA !== "undefined" && GAME_DATA.smAndItems) || [];
}

function getCurrentRealm() {
  const realms = getBranchRealms();
  return (
    realms[gameState.realmIndex] ||
    realms[0] || { name: "Phàm Thai", floor: 1, xpReq: 50, riskBase: 0.05 }
  );
}

function getCurrentBranch() {
  const branches = (typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || [];
  return (
    branches.find((b) => b.id === gameState.branchId) ||
    branches[0] || {
      id: "luyen-khi",
      name: "Luyện Khí Chủ Tu",
      coreLabel: "Đạo Tâm Nhánh",
      maxCore: 80,
      desc: "",
      baseAttrs: {
        khiHuyet: 100,
        canCot: 10,
        linhLuc: 14,
        triTue: 11,
        sucManh: 9,
        minhTam: 100,
        tocDo: 11,
        mayMan: 10
      }
    }
  );
}

function addLog(text) {
  if (!Array.isArray(gameState.logs)) gameState.logs = [];
  gameState.logs.unshift(text);
  if (gameState.logs.length > 80) {
    gameState.logs.pop();
  }
}

function resetGameToStart() {
  if (typeof createInitialState !== "function") return;
  if (typeof clearSavedGameState === "function") {
    clearSavedGameState();
  }
  const fresh = createInitialState();
  Object.keys(gameState).forEach((k) => delete gameState[k]);
  Object.assign(gameState, fresh);
  gameState.started = false;
  gameState.isDead = false;
  gameState.deathReason = "";
  gameState.activeScenario = null;
  gameState.currentFoe = null;
  gameState.activeMinigame = null;
  gameState.activeZoneMutation = null;
  gameState.activeZoneMutationSig = "none";
  gameState.leylineScoutBuff = null;
  gameState.leylineScoutDoneForEntry = false;
  gameState.kiemKhi = 0;
  resetBranchResources(gameState);
  gameState.lockedButtonIds = [];
  gameState.devouredTurnsLeft = 0;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;
  gameState.nguyenAnhChoice = null;
  gameState.secretRealm = null;
  gameState.activeTribulation = null;
  gameState.sparringSnapshot = null;
  gameState.linhThach = 0;
  gameState.npcShopState = null;
  gameState.tempShield = 0;
  gameState.nextAtkBonus = 0;
  addLog("Đã làm lại từ đầu — chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng để nhập đạo.");
  if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
    MUSIC_PLAYER.syncCombatBgm(gameState);
  }
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
}

function killPlayer(reason) {
  if (gameState.isDead) return;
  if (typeof SPARRING_SYSTEM !== "undefined" && SPARRING_SYSTEM.isActive(gameState)) {
    SPARRING_SYSTEM.finish("lose", gameState, addLog);
    return;
  }
  if (typeof resetDaoGuiCharacterState === "function") resetDaoGuiCharacterState(gameState);
  gameState.kiemKhi = 0;
  gameState.secretRealm = null;
  gameState.activeTribulation = null;
  gameState.linhThach = 0;
  gameState.npcShopState = null;
  resetBranchResources(gameState);
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.triggerFatalOutcome === "function") {
    ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(gameState, reason, addLog);
    if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
      MUSIC_PLAYER.syncCombatBgm(gameState);
    }
    return;
  }
  if (typeof WORLD_DECAY !== "undefined") WORLD_DECAY.onPlayerDeath(reason, addLog);
  gameState.hp = 0;
  gameState.isDead = true;
  gameState.deathReason = reason;
  gameState.currentFoe = null;
  gameState.activeScenario = null;
  gameState.activeMinigame = null;
  gameState.leylineScoutBuff = null;
  gameState.nguyenAnhChoice = null;
  if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
    MUSIC_PLAYER.syncCombatBgm(gameState);
  }
  addLog(`TỬ VONG: ${reason} — Đạo đồ đứt đoạn, hãy bấm Làm Lại Từ Đầu.`);
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
  if (typeof render === "function") {
    render();
  }
}

function healPlayerHp(amount, state = gameState) {
  if (!state || state.isDead) return 0;
  const curHp = Number(state.hp);
  if (!Number.isFinite(curHp) || curHp <= 0) return 0;
  const add = Math.max(0, Math.round(Number(amount) || 0));
  if (add <= 0) return 0;
  const maxHp = Math.max(1, Number(state.maxHp || 100));
  const nextHp = clamp(curHp + add, 0, maxHp);
  const actual = Math.max(0, nextHp - curHp);
  state.hp = nextHp;
  return actual;
}

function applyPlayerHpDamage(rawDmg, reason = "Khí huyết cạn kiệt — thân thể không chống đỡ nổi.", state = gameState) {
  if (!state || state.isDead) return true;
  let curHp = Number(state.hp);
  if (!Number.isFinite(curHp)) {
    if (typeof console !== "undefined") console.warn("[HP_SANITIZE] Invalid HP detected:", state.hp, reason);
    curHp = 0;
  }
  const dmg = Math.max(0, Math.round(Number(rawDmg) || 0));
  state.hp = Math.max(0, curHp - dmg);
  if (state.hp <= 0) {
    state.hp = 0;
    if (typeof SPARRING_SYSTEM !== "undefined" && SPARRING_SYSTEM.isActive(state)) {
      SPARRING_SYSTEM.finish("lose", state, addLog);
      return true;
    }
    killPlayer(reason);
    return true;
  }
  return false;
}

function syncTaintThresholds() {
  gameState.ghostTaint = clamp(gameState.ghostTaint, 0, 100);
  gameState.mutTaint = clamp(gameState.mutTaint, 0, 100);
  if (!Number.isFinite(Number(gameState.hp))) {
    if (typeof console !== "undefined") console.warn("[HP_SANITIZE] Non-finite HP in syncTaintThresholds:", gameState.hp);
    gameState.hp = 0;
  }
  gameState.hp = clamp(Number(gameState.hp), 0, Math.max(1, Number(gameState.maxHp || 100)));
  gameState.sanity = clamp(gameState.sanity, 0, gameState.maxSanity);
  gameState.branchCore = clamp(gameState.branchCore, 0, gameState.branchMaxCore);

  if (gameState.isDead) {
    gameState.hp = 0;
    resetBranchResources(gameState);
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const lethalRules = (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && ELDRITCH_RULES_SYSTEM.rules) || {};
  const mutLethalAt = lethalRules.mutLethalThreshold || 90;
  const ghostLethalAt = lethalRules.ghostLethalThreshold || 90;

  if (typeof SPARRING_SYSTEM !== "undefined" && SPARRING_SYSTEM.isActive(gameState)) {
    if (gameState.hp <= 0 || gameState.sanity <= 0 || gameState.mutTaint >= mutLethalAt || gameState.ghostTaint >= ghostLethalAt) {
      SPARRING_SYSTEM.finish("lose", gameState, addLog);
    }
    return;
  }

  if (gameState.mutTaint >= mutLethalAt) {
    killPlayer(`Dị Hóa chạm ${mutLethalAt} — thân thể sụp đổ hoàn toàn, hóa thành thứ không còn là người.`);
    return;
  }
  if (gameState.ghostTaint >= ghostLethalAt) {
    killPlayer(`Quỷ Hóa chạm ${ghostLethalAt} — Quỷ Dị Xâm Thực nuốt chửng toàn bộ thần trí.`);
    return;
  }

  if (gameState.ghostTaint >= 76 && gameState.sanity <= 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(
      gameState,
      "Quỷ Hóa 76–100 lấn át thần thức — phản phệ tất tử",
      addLog
    );
    return;
  }

  if (gameState.hp <= 0) {
    gameState.hp = 0;
    const deathMsg = gameState.currentFoe
      ? `Bị ${gameState.currentFoe.name} đánh gục — khí huyết cạn kiệt giữa Hư Võng chi Địa.`
      : "Khí huyết cạn kiệt — thân thể không chống đỡ nổi, ngươi ngã xuống giữa Hư Võng chi Địa.";
    killPlayer(deathMsg);
    return;
  }
  if (gameState.sanity <= 0) {
    killPlayer("Minh Tâm cạn kiệt — đạo tâm tan vỡ, thần trí chìm vào Hư Võng.");
    return;
  }

  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
}

function syncAndCheckDeath() {
  if (typeof syncTaintThresholds !== "function") return false;
  syncTaintThresholds();
  return Boolean(gameState.isDead);
}

function getAttrStepValue(key) {
  if (key === "khiHuyet") return 10;
  if (key === "minhTam") return 5;
  return 1;
}

function applyInnateTraitBonus(state, trait, opts = {}) {
  if (!state || !trait) return;
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  if (trait.id === "thien-sinh-quy-di") {
    if (opts.applyTaint !== false) state.ghostTaint += 8;
    state.exposedToSpiritOrGhost = true;
  } else if (trait.id === "quy-bi-o-nhiem") {
    if (opts.applyTaint !== false) {
      state.ghostTaint += 6;
      state.mutTaint += 8;
    }
    state.exposedToSpiritOrGhost = true;
  } else if (trait.id === "may-man") {
    state.attrs.mayMan = clamp(Number(state.attrs.mayMan || 0) + 2, 0, attrCap);
  } else if (trait.id === "thong-minh") {
    state.attrs.triTue = clamp(Number(state.attrs.triTue || 0) + 2, 0, attrCap);
  } else if (trait.id === "cuong-trang") {
    state.attrs.canCot = clamp(Number(state.attrs.canCot || 0) + 2, 0, attrCap);
    const previousHpAttr = Number(state.attrs.khiHuyet || 0);
    state.attrs.khiHuyet = clamp(previousHpAttr + 10, 0, attrCap);
    const prevScaled = typeof getSoftScaledAttr === "function" ? Math.round(getSoftScaledAttr(previousHpAttr)) : previousHpAttr;
    const nextScaled = typeof getSoftScaledAttr === "function" ? Math.round(getSoftScaledAttr(state.attrs.khiHuyet)) : state.attrs.khiHuyet;
    const hpGain = Math.max(0, nextScaled - prevScaled);
    state.maxHp += hpGain;
    if (!state.isDead && Number(state.hp) > 0) state.hp = Math.min(state.maxHp, state.hp + hpGain);
  } else if (trait.id === "dan-linh") {
    state.attrs.linhLuc = clamp(Number(state.attrs.linhLuc || 0) + 2, 0, attrCap);
  }
}

function rebuildAttributesForCurrentBranch(branch) {
  const base = branch.baseAttrs || {};
  gameState.baseAttrsSnapshot = { ...base };
  const allocated = gameState.allocatedAttrs || {};
  const nextAttrs = { ...base };

  Object.keys(nextAttrs).forEach((key) => {
    const extraPoints = Number(allocated[key] || 0);
    nextAttrs[key] = Number(nextAttrs[key] || 0) + extraPoints * getAttrStepValue(key);
  });

  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  Object.keys(nextAttrs).forEach((key) => {
    nextAttrs[key] = clamp(Number(nextAttrs[key] || 0), 0, attrCap);
  });

  gameState.attrs = nextAttrs;
  gameState.maxHp = typeof getSoftScaledAttr === "function"
    ? Math.round(getSoftScaledAttr(nextAttrs.khiHuyet || 100))
    : Number(nextAttrs.khiHuyet || 100);
  gameState.hp = gameState.maxHp;
  gameState.maxSanity = Number(nextAttrs.minhTam || 100);
  gameState.sanity = gameState.maxSanity;

  if (gameState.hasRolledTrait && gameState.innateTrait) {
    applyInnateTraitBonus(gameState, gameState.innateTrait, { applyTaint: false });
  }

  if (typeof applyEquipmentStatsAndSync === "function") {
    applyEquipmentStatsAndSync(gameState, false);
  }
}

function selectBranch(branchId) {
  const branches = (typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || [];
  const branch = branches.find((b) => b.id === branchId);
  if (!branch) return;

  if (typeof resetDaoGuiCharacterState === "function") resetDaoGuiCharacterState(gameState);
  resetBranchResources(gameState);
  gameState.branchId = branch.id;
  gameState.realmIndex = 0;
  gameState.nguyenAnhChoice = null;
  gameState.activeMinigame = null;
  gameState.breakthroughBonusHp = 0;
  gameState.breakthroughBonusCore = 0;
  gameState.branchMaxCore = branch.maxCore;
  gameState.branchCore = branch.maxCore;

  rebuildAttributesForCurrentBranch(branch);
  if (typeof sanitizeEquipmentForBranch === "function") {
    sanitizeEquipmentForBranch(gameState);
  }
  syncTaintThresholds();
}

function rollRootOnce() {
  if (gameState.hasRolledRoot) return gameState.root;
  gameState.hasRolledRoot = true;

  const qIdx = Math.floor(Math.random() * GAME_DATA.rootQualities.length);
  const quality = GAME_DATA.rootQualities[qIdx];

  const dice = Math.random();
  let category = "Ngũ Hành";
  let rootName = "";
  let ghostDelta = 0;
  let mutDelta = 0;

  if (dice < 0.16) {
    category = "Đặc Biệt";
    const sp = GAME_DATA.specialRoots[Math.floor(Math.random() * GAME_DATA.specialRoots.length)];
    rootName = sp.name;
    ghostDelta = sp.ghostDelta;
    mutDelta = sp.mutDelta;
    gameState.exposedToSpiritOrGhost = true;
  } else if (dice < 0.44) {
    category = "Biến Dị";
    rootName = GAME_DATA.mutantRoots[Math.floor(Math.random() * GAME_DATA.mutantRoots.length)];
  } else {
    category = "Ngũ Hành";
    rootName = GAME_DATA.fiveElementsRoots[Math.floor(Math.random() * GAME_DATA.fiveElementsRoots.length)];
  }

  gameState.root = {
    name: rootName,
    category,
    quality: quality.name,
    rank: quality.rank,
    xpMult: quality.xpMult
  };

  gameState.ghostTaint += ghostDelta;
  gameState.mutTaint += mutDelta;
  syncTaintThresholds();
  return gameState.root;
}

function rollInnateTraitOnce() {
  if (gameState.hasRolledTrait) return gameState.innateTrait;
  gameState.hasRolledTrait = true;

  const isSpecial = Math.random() < 0.35;
  const pool = isSpecial ? GAME_DATA.specialTraits : GAME_DATA.normalTraits;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  gameState.innateTrait = { ...picked };

  applyInnateTraitBonus(gameState, gameState.innateTrait);
  syncTaintThresholds();
  return gameState.innateTrait;
}

function adjustFreeAttr(key, delta) {
  if (key === "ghostTaint" || key === "mutTaint") return 0;
  if (!gameState.attrs || !(key in gameState.attrs)) return 0;

  if (!gameState.allocatedAttrs || typeof gameState.allocatedAttrs !== "object") {
    gameState.allocatedAttrs = {};
  }
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  const currentAlloc = Math.max(0, Math.floor(Number(gameState.allocatedAttrs[key] || 0)));
  const currentValue = Math.max(0, Number(gameState.attrs[key] || 0));
  const freePoints = Math.max(0, Math.floor(Number(gameState.freeAttrPoints || 0)));
  const step = getAttrStepValue(key);
  const isMaxAdd = delta === "MAX" || String(delta || "").toUpperCase() === "MAX";
  const isMaxSub = String(delta || "").toUpperCase() === "-MAX";
  const numericDelta = Number(delta);

  let pointsDelta = 0;

  if (isMaxAdd || (Number.isFinite(numericDelta) && numericDelta > 0)) {
    const requestedPts = isMaxAdd ? freePoints : Math.floor(numericDelta);
    const remainingStat = Math.max(0, attrCap - currentValue);
    const maxPointsByCap = step > 0 ? Math.ceil(remainingStat / step) : 0;
    const actualPts = Math.max(0, Math.min(requestedPts, freePoints, maxPointsByCap));
    if (actualPts <= 0) return 0;
    gameState.allocatedAttrs[key] = currentAlloc + actualPts;
    gameState.freeAttrPoints = freePoints - actualPts;
    pointsDelta = actualPts;
  } else if (isMaxSub || (Number.isFinite(numericDelta) && numericDelta < 0)) {
    const requestedRefund = isMaxSub ? currentAlloc : Math.floor(Math.abs(numericDelta));
    const actualRefund = Math.max(0, Math.min(requestedRefund, currentAlloc));
    if (actualRefund <= 0) return 0;
    gameState.allocatedAttrs[key] = currentAlloc - actualRefund;
    gameState.freeAttrPoints = freePoints + actualRefund;
    pointsDelta = -actualRefund;
  } else {
    return 0;
  }

  // Tính lại chỉ số và lưu cục bộ ĐÚNG 1 LẦN duy nhất sau khi cộng xong
  if (typeof applyEquipmentStatsAndSync === "function") {
    applyEquipmentStatsAndSync(gameState, true);
  } else {
    const nextVal = clamp(currentValue + pointsDelta * step, 0, attrCap);
    const change = nextVal - currentValue;
    gameState.attrs[key] = nextVal;
    if (key === "khiHuyet") {
      const prevScaled = typeof getSoftScaledAttr === "function" ? Math.round(getSoftScaledAttr(currentValue)) : currentValue;
      const nextScaled = typeof getSoftScaledAttr === "function" ? Math.round(getSoftScaledAttr(nextVal)) : nextVal;
      gameState.maxHp = Math.max(50, gameState.maxHp + (nextScaled - prevScaled));
    }
    if (key === "minhTam") gameState.maxSanity = Math.max(50, gameState.maxSanity + change);
  }

  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
  return pointsDelta;
}

function startGame(customName) {
  if (typeof customName === "string") {
    gameState.characterName = customName.trim().slice(0, 28);
  } else if (typeof document !== "undefined") {
    const nameInput = document.getElementById("input-char-name");
    if (nameInput) {
      gameState.characterName = String(nameInput.value || "").trim().slice(0, 28);
    }
  }

  if (!gameState.hasRolledRoot) rollRootOnce();
  if (!gameState.hasRolledTrait) rollInnateTraitOnce();
  gameState.started = true;
  gameState.isDead = false;
  gameState.deathReason = "";
  gameState.activeScenario = null;
  gameState.currentFoe = null;
  gameState.activeMinigame = null;
  gameState.leylineScoutBuff = null;
  gameState.leylineScoutDoneForEntry = false;
  gameState.stageTurn = 1;
  gameState.activeZoneMutation = null;
  gameState.activeZoneMutationSig = "none";

  if (typeof applyEquipmentStatsAndSync === "function") {
    applyEquipmentStatsAndSync(gameState, false);
  }

  const branch = getCurrentBranch();
  const displayName =
    typeof getDisplayCharacterName === "function"
      ? getDisplayCharacterName(gameState)
      : (gameState.characterName || "Vô Danh Đạo Nhân");

  addLog(
    `Nhập đạo (${displayName}): ${branch.name} | ${gameState.root.name} (${gameState.root.quality}) | Tính trạng: ${gameState.innateTrait.name}. Kho đồ hiện trống.`
  );
  syncTaintThresholds();
}

function triggerDevour(reason) {
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.triggerEldritchDevour(gameState, reason, addLog);
    return;
  }
  gameState.devouredTurnsLeft = 2;
  gameState.sanity -= 18;
  gameState.hp -= 14;
  const lockable = ["btn-ghost", "btn-smite", "btn-explore"];
  gameState.lockedButtonIds = [lockable[Math.floor(Math.random() * lockable.length)]];
}

function tickDevourTurn() {
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.tickEldritchTurn(gameState, addLog);
  } else if (gameState.devouredTurnsLeft > 0) {
    gameState.devouredTurnsLeft -= 1;
    if (gameState.devouredTurnsLeft === 0) {
      gameState.lockedButtonIds = [];
      addLog("Ảo giác tạm lắng, các nút hành động đã mở lại.");
    }
  }

  if (!gameState || !gameState.started || gameState.isDead || Number(gameState.hp) <= 0) return;
  if (typeof expireDangGiaiWindow === "function") expireDangGiaiWindow(gameState);
  if (isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.mask, gameState)) {
    gameState.mutTaint = clamp(Number(gameState.mutTaint || 0) - DAOGUI_CONFIG.mask.mutReductionPerTurn, 0, 100);
    gameState.maskDamageReady = true;
  }
  let actionHealPct = 0;
  if (gameState.hienTeStance === DAOGUI_CONFIG.altarOffering.fifteen.tier) actionHealPct = DAOGUI_CONFIG.altarOffering.fifteen.healPct;
  if (gameState.hienTeStance === "triNhuan") {
    actionHealPct = DAOGUI_CONFIG.altarOffering.triNhuan.healPct;
    const mutGain = ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, DAOGUI_CONFIG.altarOffering.triNhuan.mutGain);
    gameState.mutTaint = clamp(Number(gameState.mutTaint || 0) + mutGain, 0, 100);
  }
  if (actionHealPct > 0) {
    healPlayerHp(Math.round(Number(gameState.maxHp || 100) * actionHealPct), gameState);
  }
  if (Number(gameState.mutTaint || 0) < 45 || Number(gameState.hp || 0) <= 0) return;
  const bleed =
    (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && ELDRITCH_RULES_SYSTEM.rules.mutHighBleedHpLoss) || 1;
  if (applyPlayerHpDamage(bleed, "Chảy máu dị hóa liên tục (≥45) cạn kiệt khí huyết")) return;
}

function applyGhostSmStreak(baseGhostGain) {
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyEldritchAction(gameState, baseGhostGain, addLog);
    return;
  }
  gameState.exposedToSpiritOrGhost = true;
  const scaled =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.scaleTaintGain === "function"
      ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, baseGhostGain)
      : baseGhostGain;
  gameState.ghostTaint += scaled;
}

function getCombatRules() {
  return (
    (typeof MONSTER_DATA !== "undefined" && MONSTER_DATA.combat) || {
      retaliateMult: 1,
      mitigationPerCanCot: 0.35,
      minDamage: 4,
      hpScalePerFloor: 0.25,
      atkScalePerFloor: 0.08,
      playerDmgScalePerFloor: 0.3,
      smiteSelfCost: 11,
      smiteCostScalePerFloor: 0.25,
      overleveledMinFloor: 2,
      overleveledBaseChance: 0.04,
      overleveledPerLuck: 0.0015,
      flee: {
        baseChance: 0.35,
        perToc: 0.02,
        perLuck: 0.005,
        perFailBonus: 0.08,
        bossPenalty: 0.1,
        overleveledPenalty: 0.2,
        min: 0.2,
        max: 0.85,
        sanityCost: 5
      }
    }
  );
}

function getFloorScale(perFloor) {
  const floor = Number(getCurrentRealm().floor || 1);
  return 1 + (floor - 1) * perFloor;
}

function scalePlayerDamage(dmg) {
  const eqEff = getEquippedCombatEffects(gameState);
  let stanceBonus = 0;
  if (gameState.hienTeStance === DAOGUI_CONFIG.altarOffering.five.tier) stanceBonus = DAOGUI_CONFIG.altarOffering.five.damageBonus;
  if (gameState.hienTeStance === DAOGUI_CONFIG.altarOffering.fifteen.tier) stanceBonus = DAOGUI_CONFIG.altarOffering.fifteen.damageBonus;
  if (gameState.hienTeStance === "triNhuan") stanceBonus = DAOGUI_CONFIG.altarOffering.triNhuan.damageBonus;
  if (isDangGiaiActive(gameState)) stanceBonus += DAOGUI_CONFIG.dangGiai.damageBonus;
  if (gameState.maskDamageReady && isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.mask, gameState)) {
    stanceBonus += DAOGUI_CONFIG.mask.nextTurnDamageBonus;
    gameState.maskDamageReady = false;
  }
  if (Number(gameState.nextAtkBonus || 0) > 0) {
    stanceBonus += Number(gameState.nextAtkBonus || 0);
    gameState.nextAtkBonus = 0;
  }
  const srBonus = typeof SECRET_REALM !== "undefined" ? SECRET_REALM.getOutgoingDmgBonus(gameState) : 0;
  let mindDmgBonus = 0;
  if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function") {
    const ms = MIND_METHODS_SYSTEM.getActiveBonuses(gameState).stats;
    mindDmgBonus += Number(ms.atkPct || 0) / 100;
    mindDmgBonus += Number(ms.armorPiercePct || 0) / 200;
    const foeKind = String(gameState.currentFoe?.kind || "");
    if (Boolean(gameState.currentFoe?.isHiddenBoss) || foeKind === "Boss" || foeKind.includes("Boss Ẩn") || foeKind.includes("Vượt Cấp")) {
      mindDmgBonus += Number(ms.bossDmgPct || 0) / 100;
    }
    if (Number(ms.taintToAtkPct || 0) > 0) {
      const taintRatio = Math.min(1, Number(gameState.ghostTaint || 0) / 100);
      mindDmgBonus += (Number(ms.taintToAtkPct) / 100) * taintRatio;
    }
  }
  const eqMult = 1 + Number(eqEff.dmgMultBonus || 0) + stanceBonus + srBonus + mindDmgBonus;
  const organMult = typeof ORGAN_SYSTEM !== "undefined" ? ORGAN_SYSTEM.getCombatMultipliers(gameState).outgoing : 1;
  const weatherDmgMult = typeof WEATHER_SYSTEM !== "undefined" ? Number(WEATHER_SYSTEM.getEffects(gameState).dmgMult || 1) : 1;
  const diffAtkMult = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getEffectiveStats === "function")
    ? Number(DIFFICULTY_SYSTEM.getEffectiveStats(gameState).atkMult || 1)
    : 1;
  const supMult = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getSuppressionStatus === "function" && gameState.currentFoe)
    ? Number(DIFFICULTY_SYSTEM.getSuppressionStatus(gameState, gameState.currentFoe).dmgDealtMult || 1)
    : 1;
  return Math.max(1, Math.round(dmg * getFloorScale(getCombatRules().playerDmgScalePerFloor) * eqMult * organMult * weatherDmgMult * diffAtkMult * supMult));
}

function getSmiteSelfCost() {
  const c = getCombatRules();
  return Math.max(1, Math.round(c.smiteSelfCost * getFloorScale(c.smiteCostScalePerFloor)));
}

function getKiemTuSmiteSelfCost() {
  return Number(getCurrentRealm().floor || 1) < 5 ? 2 : 0;
}

function applyIncomingDamageWithDaoGuiShield(rawDmg, sourceLabel = "Biến cố", logFn = typeof addLog === "function" ? addLog : null, category = "Đòn đánh") {
  if (typeof expireDangGiaiWindow === "function") expireDangGiaiWindow(gameState);
  if (typeof ORGAN_SYSTEM !== "undefined") rawDmg = Number(rawDmg || 0) * ORGAN_SYSTEM.getCombatMultipliers(gameState).incoming;
  if (typeof SECRET_REALM !== "undefined") rawDmg = Number(rawDmg || 0) * SECRET_REALM.getIncomingDmgMultiplier(gameState);
  const tempShield = Math.max(0, Number(gameState.tempShield || 0));
  const dgShield = Math.max(0, Number(gameState.dangGiaiShield || 0));
  const shield = tempShield + dgShield;
  if (shield <= 0) {
    const damage = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.applyIncomingDamage(gameState, rawDmg, sourceLabel, logFn, category)
      : Math.max(1, Math.round(Number(rawDmg || 0)));
    if (typeof ELDRITCH_RULES_SYSTEM === "undefined") gameState.hp = Math.max(0, Number(gameState.hp || 0) - damage);
    return { totalDamage: damage, hpDamage: damage, absorbed: 0 };
  }
  const hpBefore = Math.max(0, Number(gameState.hp || 0));
  const virtualState = { ...gameState, hp: hpBefore + shield, isDead: false };
  const damage = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
    ? ELDRITCH_RULES_SYSTEM.applyIncomingDamage(virtualState, rawDmg, sourceLabel, null, category)
    : Math.max(1, Math.round(Number(rawDmg || 0)));
  if (typeof ELDRITCH_RULES_SYSTEM === "undefined") virtualState.hp -= damage;
  const remaining = Math.max(0, Number(virtualState.hp || 0));
  gameState.hp = Math.min(hpBefore, remaining);
  const shieldLeft = Math.max(0, remaining - hpBefore);
  const shieldUsed = Math.max(0, shield - shieldLeft);
  const tempUsed = Math.min(tempShield, shieldUsed);
  gameState.tempShield = Math.max(0, tempShield - tempUsed);
  gameState.dangGiaiShield = Math.max(0, dgShield - Math.max(0, shieldUsed - tempUsed));
  const hpDamage = hpBefore - gameState.hp;
  const absorbed = Math.min(shield, Math.max(0, damage - hpDamage));
  if (logFn) {
    const maxHp = Math.max(1, Number(gameState.maxHp || 100));
    logFn(`[${category}] ${sourceLabel} gây ${damage} sát thương, khiên Đăng Giai đỡ ${absorbed} (còn ${gameState.hp}/${maxHp}).`);
  }
  return { totalDamage: damage, hpDamage, absorbed };
}

function safeApplyIncomingDamage(rawDmg, sourceLabel = "Biến cố") {
  const amt = Math.max(1, Math.round(Number(rawDmg || 0)));
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.applyIncomingDamage === "function") {
    return applyIncomingDamageWithDaoGuiShield(amt, sourceLabel, addLog).hpDamage;
  }
  return applyIncomingDamageWithDaoGuiShield(amt, sourceLabel, addLog).hpDamage;
}

function foeRetaliate() {
  const foe = gameState.currentFoe;
  if (!foe || foe.hp <= 0 || gameState.isDead) return 0;
  if (foe.skipNextRetaliation) {
    foe.skipNextRetaliation = false;
    addLog(`${foe.name} choáng váng, bỏ lỡ lần phản kích.`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("foe", "CHOÁNG", "stun");
    return 0;
  }

  // v3.1.3 Cơ chế 1 — Sát Chiêu Boss (khung đỏ 1.5s–2.0s cho người chơi bấm [PHÁ CHIÊU])
  if (
    typeof DIFFICULTY_SYSTEM !== "undefined" &&
    typeof DIFFICULTY_SYSTEM.startBossParry === "function" &&
    !DIFFICULTY_SYSTEM.getBossParryState().active
  ) {
    const tier = DIFFICULTY_SYSTEM.classifyFoeTier(foe);
    const pCfg = typeof DIFFICULTY_CONFIG !== "undefined" ? DIFFICULTY_CONFIG.BOSS_PARRY_SKILL : null;
    const trigChance = tier === "hiddenBoss" ? (pCfg?.triggerChanceHiddenBoss || 0.58) : (tier === "boss" ? (pCfg?.triggerChanceBoss || 0.42) : 0);
    if (trigChance > 0 && Math.random() < trigChance) {
      DIFFICULTY_SYSTEM.startBossParry(gameState, foe, {
        logFn: addLog,
        onUpdate: (ps) => {
          if (typeof DIFFICULTY_UI !== "undefined" && typeof DIFFICULTY_UI.updateParryDom === "function") {
            DIFFICULTY_UI.updateParryDom(ps);
          }
        },
        onFinish: () => {
          if (typeof syncTaintThresholds === "function") syncTaintThresholds();
          if (typeof render === "function") render();
        }
      });
      return 0;
    }
  }

  if (typeof ATTR_SYSTEM !== "undefined" && ATTR_SYSTEM.rollDodge(gameState)) {
    const derived = ATTR_SYSTEM.getDerived(gameState);
    let healTxt = "";
    if (derived.effects.dodgeHealPct > 0) {
      const maxHp = Math.max(1, Number(gameState.maxHp || 100));
      const dHeal = healPlayerHp(Math.max(2, Math.round(maxHp * derived.effects.dodgeHealPct)), gameState);
      if (dHeal > 0) {
        healTxt = ` (Thân Pháp Quỷ Mị hồi +${dHeal} HP)`;
        if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${dHeal} HP`, "heal");
      }
    }
    addLog(`[Né Tránh] Thân pháp vượt trội — né trọn đòn phản công của ${foe.name}!${healTxt}`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", "NÉ!", "dodge");
    return 0;
  }
  const c = getCombatRules();
  const canCotVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", gameState) : Number(gameState.attrs.canCot || 0);
  const zoneMutAtk = typeof getZoneMutation === "function" ? Number(getZoneMutation(gameState.zoneIndex, gameState)?.foeAtkMult || 1) : 1;
  const zoneTrait = typeof getZoneTrait === "function" ? getZoneTrait(gameState.zoneIndex, gameState) : null;
  const leylineImpact = zoneTrait?.leylineRank
    ? ` [${zoneTrait.leylineLabel}: công địch +${zoneTrait.leylinePressurePct}%]`
    : "";
  const offeringDamageTaken = Number(getEquippedCombatEffects(gameState).damageTakenBonus || 0);
  const manualBacklash = (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.getBacklashStatus === "function")
    ? MANUALS_SYSTEM.getBacklashStatus(gameState)
    : null;
  const backlashDamageTaken = manualBacklash && manualBacklash.active ? Number(manualBacklash.damageTakenBonus || 0) : 0;
  const lowHpAtkMult =
    foe.specialTrait && !foe.traitDispelled && foe.specialTrait.lowHpAtkBonus &&
    (Number(foe.hp || 0) / Math.max(1, Number(foe.maxHp || foe.hp || 1))) < Number(foe.specialTrait.lowHpThreshold || 0.4)
      ? (1 + Number(foe.specialTrait.lowHpAtkBonus))
      : 1;
  const diffEff = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getEffectiveStats === "function")
    ? DIFFICULTY_SYSTEM.getEffectiveStats(gameState)
    : null;
  const affixMods = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getAffixCombatMods === "function")
    ? DIFFICULTY_SYSTEM.getAffixCombatMods(foe)
    : { armorPenPct: 0, atkMult: 1, extraHitChance: 0 };
  const supStatus = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getSuppressionStatus === "function")
    ? DIFFICULTY_SYSTEM.getSuppressionStatus(gameState, foe)
    : { active: false, dmgTakenMult: 1 };

  const buffReducePct = Math.max(
    Number(gameState.dmgReduceHits || 0) > 0 ? Number(gameState.dmgReducePct || 0.3) : 0,
    Number(diffEff?.dmgReducePct || 0)
  );
  const playerBuffMult = Math.max(0.2, 1 - buffReducePct);
  const baseIncoming = Math.round(foe.atk * c.retaliateMult * zoneMutAtk * lowHpAtkMult * affixMods.atkMult * supStatus.dmgTakenMult * playerBuffMult);
  if (Number(gameState.dmgReduceHits || 0) > 0) {
    gameState.dmgReduceHits = Math.max(0, Number(gameState.dmgReduceHits) - 1);
    if (gameState.dmgReduceHits === 0) gameState.dmgReducePct = 0;
  }
  let mitigatedIncoming;
  if (typeof ATTR_SYSTEM !== "undefined") {
    const armorPct = Math.max(0, ATTR_SYSTEM.getDerived(gameState).armorPct * (1 - Number(affixMods.armorPenPct || 0)));
    mitigatedIncoming = Math.round(baseIncoming * (1 - armorPct));
  } else {
    mitigatedIncoming = baseIncoming - Math.round(canCotVal * c.mitigationPerCanCot);
  }
  const raw = Math.max(c.minDamage, Math.round(mitigatedIncoming * (1 + offeringDamageTaken + backlashDamageTaken)));

  let amp = "";
  if (backlashDamageTaken > 0) {
    amp += ` (Phản Phệ Vượt Cảnh +${Math.round(backlashDamageTaken * 100)}%)`;
  }
  if (supStatus.active) {
    amp += " (Uy Áp +45%)";
  }
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    const mult = ELDRITCH_RULES_SYSTEM.getIncomingDamageMultiplier(gameState);
    if (mult > 1) amp += ` (Dị Hóa khuếch đại +${Math.round((mult - 1) * 100)}%)`;
  }
  const incoming = applyIncomingDamageWithDaoGuiShield(raw, foe.name, null, "Đòn đánh");
  const dmg = incoming.totalDamage;
  const shieldAbsorbed = incoming.absorbed;
  if (!Number.isFinite(Number(gameState.hp))) {
    if (typeof console !== "undefined") console.warn("[HP_SANITIZE] Non-finite HP after foeRetaliate:", gameState.hp);
    gameState.hp = 0;
  }
  const curHp = Math.max(0, Number(gameState.hp));
  const maxHp = Math.max(1, Number(gameState.maxHp || 100));
  const shieldNote = shieldAbsorbed > 0 ? ` • Khiên đỡ ${shieldAbsorbed}` : "";
  addLog(`[Đòn đánh] ${foe.name} phản công${leylineImpact}, gây ${dmg} sát thương Khí Huyết (còn ${curHp}/${maxHp})${shieldNote}${amp}.`);
  if (typeof UI_FX !== "undefined") {
    const netHpLoss = Math.max(0, dmg - shieldAbsorbed);
    if (netHpLoss > 0) UI_FX.pop("player", `-${netHpLoss}`, "hurt");
    if (shieldAbsorbed > 0) UI_FX.pop("player", `Đỡ ${shieldAbsorbed}`, "shield");
    UI_FX.shake("player", dmg >= Math.round(maxHp * 0.18));
  }
  if (typeof FOE_ART !== "undefined" && typeof FOE_ART.triggerVfx === "function") {
    FOE_ART.triggerVfx("attack");
  }
  // Kiểm tra tử vong NGAY SAU đòn đánh (tránh mọi tick/hồi phục phía sau cứu sống giả)
  if (curHp <= 0) {
    gameState.hp = 0;
    if (syncAndCheckDeath()) return 0;
    killPlayer(`Bị ${foe.name} đánh gục — khí huyết cạn kiệt.`);
    return 0;
  }
  if (manualBacklash && manualBacklash.active && typeof MANUALS_SYSTEM.applyBacklashTurnTick === "function") {
    MANUALS_SYSTEM.applyBacklashTurnTick(gameState, addLog, "giao chiến");
    if (gameState.isDead || Number(gameState.hp) <= 0) {
      syncAndCheckDeath();
      return 0;
    }
  }
  if (dmg > 0 && gameState.branchId === "luyen-the") {
    gainBranchResource("luyen-the", getBranchReworkRules("huyetKhi").incomingHitGain);
    if (Number(gameState.kimThanTurns || 0) > 0) {
      gameState.kimThanTurns = Math.max(0, Number(gameState.kimThanTurns) - 1);
      if (gameState.kimThanTurns === 0) gameState.kimThanReduction = 0;
    }
  }
  // v3.1.3: Từ tố quái (Hút Hồn / Thiêu Mạch) + Độc Phát + Chướng Khí + giảm lượt activePillBuffs
  if (typeof DIFFICULTY_SYSTEM !== "undefined") {
    if (dmg > 0 && typeof DIFFICULTY_SYSTEM.applyAffixOnFoeHit === "function") {
      DIFFICULTY_SYSTEM.applyAffixOnFoeHit(foe, dmg, gameState, addLog);
    }
    if (typeof DIFFICULTY_SYSTEM.tickCombatStatusEffects === "function") {
      if (DIFFICULTY_SYSTEM.tickCombatStatusEffects(gameState, addLog, 1)) return 0;
    }
    if (typeof DIFFICULTY_SYSTEM.tickActivePillBuffs === "function") {
      DIFFICULTY_SYSTEM.tickActivePillBuffs(gameState, 1);
    }
  }
  if (gameState.isDead || Number(gameState.hp) <= 0) {
    syncAndCheckDeath();
    return 0;
  }
  // Đặc dị Boss v2.8 khi đánh trúng: Thực Hồn (-MT) / Huyết Vực (+Dị Hóa)
  if (dmg > 0 && foe.specialTrait && !foe.traitDispelled) {
    if (foe.specialTrait.sanityDrain) {
      const sLoss = Number(foe.specialTrait.sanityDrain);
      gameState.sanity = Math.max(0, Number(gameState.sanity || 0) - sLoss);
      addLog(`[Thực Hồn] ${foe.name} hút mất -${sLoss} Minh Tâm!`);
    }
    if (foe.specialTrait.mutOnHit) {
      const mGain = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, Number(foe.specialTrait.mutOnHit))
        : Number(foe.specialTrait.mutOnHit);
      gameState.mutTaint = clamp(Number(gameState.mutTaint || 0) + mGain, 0, 100);
      addLog(`[Huyết Vực] Huyết khí ăn mòn kinh mạch (+${mGain} Dị Hóa).`);
    }
  }
  if (Number(gameState.hp) <= 0 && syncAndCheckDeath()) return 0;
  return dmg;
}

function performFlee() {
  if (gameState.isDead) return;
  if (typeof expireDangGiaiWindow === "function") expireDangGiaiWindow(gameState);
  if (isDangGiaiActive(gameState)) {
    addLog("Thương Khương Đăng Giai đang khóa đường rút lui.");
    return;
  }
  const foe = gameState.currentFoe;
  if (!foe) {
    addLog("Không có gì để rút lui — chưa chạm trán quái nào.");
    return;
  }
  if (foe.isSparring && typeof SPARRING_SYSTEM !== "undefined") {
    SPARRING_SYSTEM.finish("flee", gameState, addLog);
    return;
  }
  clearDaoGuiTemporaryState(gameState);
  resetBranchResources(gameState);
  const f = getCombatRules().flee;
  const fails = Number(foe.fleeFails || 0);
  const tocVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("tocDo", gameState) : Number(gameState.attrs.tocDo || 0);
  const luckVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", gameState) : Number(gameState.attrs.mayMan || 0);
  let chance =
    f.baseChance +
    tocVal * f.perToc +
    luckVal * f.perLuck +
    fails * (f.perFailBonus || 0);
  if (String(foe.kind).includes("Vượt Cấp")) chance -= f.overleveledPenalty;
  else if (foe.kind === "Boss") chance -= f.bossPenalty;
  if (typeof WEATHER_SYSTEM !== "undefined") chance += Number(WEATHER_SYSTEM.getEffects(gameState).fleeMod || 0);
  chance = clamp(chance, f.min, f.max);
  const pct = Math.round(chance * 100);

  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  if (Math.random() < chance) {
    const sanReduce = typeof ATTR_SYSTEM !== "undefined" ? Number(ATTR_SYSTEM.getDerived(gameState).effects.sanityLossReduce || 0) : 0;
    const actualSanCost = Math.max(1, Math.round(f.sanityCost * (1 - sanReduce)));
    gameState.sanity -= actualSanCost;
    gameState.kiemKhi = 0;
    addLog(`Rút lui thành công khỏi ${foe.name} (${pct}%) — hoảng loạn mất ${actualSanCost} Minh Tâm.`);
    gameState.currentFoe = null;
    if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
      MUSIC_PLAYER.syncCombatBgm(gameState);
    }
    if (typeof COMBAT_STAGE !== "undefined" && typeof COMBAT_STAGE.onFleeSuccess === "function") {
      COMBAT_STAGE.onFleeSuccess();
    }
    if (foe.isSecretRealm && typeof SECRET_REALM !== "undefined" && typeof SECRET_REALM.retreat === "function") {
      SECRET_REALM.retreat(gameState, addLog, true);
    }
    if (typeof clearStageTurnBuffs === "function") {
      clearStageTurnBuffs(gameState, addLog, "rút lui thành công");
    }
  } else {
    foe.fleeFails = fails + 1;
    addLog(`Rút lui thất bại (${pct}%) — ${foe.name} chặn đường!`);
    foeRetaliate();
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  if (!gameState.isDead && typeof WEATHER_SYSTEM !== "undefined") {
    WEATHER_SYSTEM.tickTurn(gameState, addLog);
  }
  syncTaintThresholds();
}
function applyZoneVictoryTrait(defeatedFoe) {
  if (!defeatedFoe || gameState.isDead) return;
  const tr = typeof getZoneTrait === "function" ? getZoneTrait(gameState.zoneIndex, gameState) : null;
  if (!tr) return;

  const xpMult = Number(tr.xpMult || 1);
  const ghostGain =
    tr.ghostOnWin && typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, tr.ghostOnWin)
      : Number(tr.ghostOnWin || 0);
  const mutGain =
    tr.mutOnWin && typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, tr.mutOnWin)
      : Number(tr.mutOnWin || 0);

  if (ghostGain) {
    gameState.ghostTaint += ghostGain;
    gameState.exposedToSpiritOrGhost = true;
  }
  if (mutGain) {
    gameState.mutTaint += mutGain;
    gameState.exposedToSpiritOrGhost = true;
  }
  const leylineLog = tr.leylineRank
    ? ` [${tr.leylineLabel}: áp lực +${tr.leylinePressurePct}%, Tu Vi +${tr.leylineXpPct}%, loot +${tr.leylineLootPct}%, Quỷ/Dị Hóa x${100 + tr.leylineTaintPct}% +${tr.leylineTaintFlat}]`
    : "";
  addLog(
    `[Địa mạch ${tr.name}]${leylineLog} ${Math.abs(xpMult - 1) > 0.001 ? "Tu Vi đã tính theo bonus khu" : "Tu Vi nền"}${ghostGain ? `, +${ghostGain} Quỷ Hóa` : ""}${mutGain ? `, +${mutGain} Dị Hóa` : ""}.`
  );
  if (typeof WEATHER_SYSTEM !== "undefined") {
    const curW = WEATHER_SYSTEM.getCurrent(gameState);
    const wEff = curW.effects || {};
    if (wEff.sanityOnWin) {
      gameState.sanity += wEff.sanityOnWin;
      addLog(`[Thiên Tượng ${curW.icon} ${curW.name}] Lôi khí khuấy động thức hải (${wEff.sanityOnWin} Minh Tâm).`);
    }
    if (wEff.ghostOnWin) {
      const scaledWGhost = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, wEff.ghostOnWin)
        : wEff.ghostOnWin;
      gameState.ghostTaint += scaledWGhost;
      gameState.exposedToSpiritOrGhost = true;
      addLog(`[Thiên Tượng ${curW.icon} ${curW.name}] Sương máu thấm vào kinh mạch (+${scaledWGhost} Quỷ Hóa).`);
    }
    WEATHER_SYSTEM.tickTurn(gameState, addLog);
  }
}

function damageCurrentFoe(dmg, opts = {}) {
  if (!gameState.currentFoe || dmg <= 0) return;
  const allItems = getSmAndItems();
  const foe = gameState.currentFoe;
  if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getSuppressionStatus === "function") {
    const sup = DIFFICULTY_SYSTEM.getSuppressionStatus(gameState, foe);
    if (sup.active && sup.missChance > 0 && Math.random() < sup.missChance) {
      addLog(`[⚠ Uy Áp] ${foe.name} áp chế khí cơ — đòn tấn công bị trượt!`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("foe", "TRƯỢT!", "dodge");
      return;
    }
  }
  let finalDmg = Math.max(1, Math.round(dmg));
  if (Number(foe.defPct || 0) > 0) {
    finalDmg = Math.max(1, Math.round(finalDmg * (1 - Math.min(0.50, Number(foe.defPct)))));
  }
  let isCrit = false;
  if (opts.allowCrit !== false && typeof ATTR_SYSTEM !== "undefined") {
    const critRoll = ATTR_SYSTEM.rollCrit(gameState);
    if (critRoll.isCrit) {
      isCrit = true;
      finalDmg = Math.max(1, Math.round(finalDmg * critRoll.mult));
    }
  }
  // Đặc dị Boss v2.8: Hư Thuẫn (chặn 35% sát thương mỗi 3 lượt)
  if (foe.specialTrait && !foe.traitDispelled && foe.specialTrait.shieldEvery) {
    foe.traitHitCount = Number(foe.traitHitCount || 0) + 1;
    if (foe.traitHitCount % foe.specialTrait.shieldEvery === 0) {
      const red = Number(foe.specialTrait.shieldReducePct || 0.35);
      finalDmg = Math.max(1, Math.round(finalDmg * (1 - red)));
      addLog(`[Hư Thuẫn] ${foe.name} kích hoạt khiên hư không, giảm ${Math.round(red * 100)}% sát thương đòn này!`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("foe", "HƯ THUẪN!", "shield");
    }
  }
  foe.hp = Math.max(0, foe.hp - finalDmg);
  if (foe.hp > 0 && typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.applyAffixOnPlayerHit === "function") {
    DIFFICULTY_SYSTEM.applyAffixOnPlayerHit(foe, finalDmg, gameState, addLog);
    if (gameState.isDead || Number(gameState.hp) <= 0) {
      syncAndCheckDeath();
      return;
    }
  }
  // Đặc dị Boss v2.8: Nghịch Kính (Minh Tâm < 50% phản 15% sát thương)
  if (foe.hp > 0 && foe.specialTrait && !foe.traitDispelled && foe.specialTrait.reflectPct) {
    const sanRatio = Number(gameState.sanity || 0) / Math.max(1, Number(gameState.maxSanity || 100));
    if (sanRatio < Number(foe.specialTrait.reflectSanityBelow || 0.5)) {
      const refDmg = Math.max(2, Math.round(finalDmg * Number(foe.specialTrait.reflectPct)));
      addLog(`[Nghịch Kính] Minh Tâm bất ổn (<50%), ${foe.name} phản lại ${refDmg} sát thương!`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("player", `Phản -${refDmg}`, "hurt");
      if (applyPlayerHpDamage(refDmg, `Bị [Nghịch Kính] của ${foe.name} phản sát thương tử vong.`)) return;
    }
  }
  if (opts.isCombo) {
    addLog(`[Liên Kích]${isCrit ? " CHÍ MẠNG!" : ""} Bồi thêm 1 đòn vào ${foe.name}, gây ${finalDmg} sát thương!`);
  } else if (isCrit) {
    addLog(`[CHÍ MẠNG!] Đánh trúng tử huyệt ${foe.name}, gây ${finalDmg} sát thương!`);
  } else {
    addLog(`Đánh trúng ${foe.name}, gây ${finalDmg} sát thương.`);
  }
  if (typeof UI_FX !== "undefined") {
    const isHeavy = isCrit || finalDmg >= Math.round(Math.max(1, Number(foe.maxHp || foe.hp || 1)) * 0.25);
    const fxText = opts.isCombo ? `LIÊN KÍCH -${finalDmg}` : (isCrit ? `CHÍ MẠNG -${finalDmg}!` : `-${finalDmg}`);
    const fxKind = opts.isCombo ? "combo" : (isHeavy ? "crit" : "dmg");
    UI_FX.pop("foe", fxText, fxKind);
    UI_FX.shake("foe", isHeavy);
  }
  if (typeof FOE_ART !== "undefined" && typeof FOE_ART.triggerVfx === "function") {
    FOE_ART.triggerVfx(isCrit ? "crit" : "hit");
  }
  if (!gameState.isDead && Number(gameState.hp) > 0 && isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.sword, gameState)) {
    const hpRatio = Number(gameState.hp || 0) / Math.max(1, Number(gameState.maxHp || 100));
    const healPct = hpRatio < DAOGUI_CONFIG.sword.lowHpThreshold
      ? DAOGUI_CONFIG.sword.lowHpHealPct
      : DAOGUI_CONFIG.sword.healPct;
    const heal = healPlayerHp(Math.round(Number(gameState.maxHp || 100) * healPct), gameState);
    if (heal > 0 && typeof UI_FX !== "undefined") UI_FX.pop("player", `+${heal} HP`, "heal");
    if (foe.hp > 0 && Math.random() < DAOGUI_CONFIG.sword.mutationChance) foe.daoguiMutation = true;
    if (foe.hp > 0 && foe.daoguiMutation) {
      const mutationDamage = Math.max(1, Math.round(Number(foe.maxHp || foe.hp) * DAOGUI_CONFIG.sword.mutationDamagePct));
      foe.hp = Math.max(0, Number(foe.hp || 0) - mutationDamage);
      addLog(`Dị biến từ kiếm cốt rút ${mutationDamage} sinh lực của ${foe.name}.`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("foe", `-${mutationDamage}`, "taint");
    }
    if (foe.hp > 0 && Math.random() < DAOGUI_CONFIG.sword.stunChance) {
      foe.skipNextRetaliation = true;
      addLog(`${foe.name} bị kiếm cốt làm choáng, bỏ lỡ lần phản kích kế tiếp.`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("foe", "CHOÁNG!", "stun");
    }
  }
  if (gameState.currentFoe.hp <= 0) {
    const defeatedFoe = gameState.currentFoe;
    if (defeatedFoe.isSparring && typeof SPARRING_SYSTEM !== "undefined") {
      SPARRING_SYSTEM.finish("win", gameState, addLog);
      return;
    }
    const attrDerived = typeof ATTR_SYSTEM !== "undefined" ? ATTR_SYSTEM.getDerived(gameState) : null;
    const killXpExtra = attrDerived ? Number(attrDerived.effects.killXpBonus || 0) : 0;
    const rewardXp = Math.max(1, Math.round(Number(defeatedFoe.xp || 0) * (1 + getXpBonus(gameState, true) + killXpExtra)));
    gameState.xp += rewardXp;
    let ltNote = "";
    if (typeof ECONOMY_HELPERS !== "undefined") {
      const ltRoll = typeof ECONOMY_HELPERS.rollFoeLinhThachDrop === "function"
        ? ECONOMY_HELPERS.rollFoeLinhThachDrop(defeatedFoe, gameState)
        : { total: ECONOMY_HELPERS.getFoeLinhThachDrop(defeatedFoe, gameState), text: "" };
      ECONOMY_HELPERS.addLinhThach(gameState, ltRoll.total);
      const ltLabel = ltRoll.text || `${ltRoll.total} Hạ`;
      ltNote = ` & +${ltLabel} Linh Thạch`;
    }
    addLog(`Hạ gục ${defeatedFoe.name}, nhận +${rewardXp} Tu Vi${ltNote}!`);
    if (attrDerived && attrDerived.effects.winHealPct > 0 && !gameState.isDead && Number(gameState.hp) > 0) {
      const maxHp = Math.max(1, Number(gameState.maxHp || 100));
      const wHeal = healPlayerHp(Math.max(2, Math.round(maxHp * attrDerived.effects.winHealPct)), gameState);
      if (wHeal > 0) {
        addLog(`[Sinh Cơ Bất Tuyệt] Hồi phục +${wHeal} Khí Huyết sau khi thắng trận.`);
        if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${wHeal} HP`, "heal");
      }
    }
    if (typeof UI_FX !== "undefined" && typeof UI_FX.onFoeDefeated === "function") {
      UI_FX.onFoeDefeated(defeatedFoe, rewardXp);
    }

    if (typeof recordZoneVictory === "function") {
      recordZoneVictory(gameState.zoneIndex, gameState, addLog);
    }
    applyZoneVictoryTrait(defeatedFoe);
    gainBranchResource("quy-tu", getBranchReworkRules("minhHon").killGain);

    if (defeatedFoe.markDropChance && Math.random() < Number(defeatedFoe.markDropChance)) {
      gameState.inventory.push("mat-an-ky-vuc-chu");
      addLog(`★ Chiến lợi phẩm Thủ Vực: thu được [Mảnh Ấn Ký Vực Chủ] vào Kho Đồ!`);
    }
    if (typeof rollLootFromFoe === "function") {
      rollLootFromFoe(defeatedFoe, gameState, addLog);
      if (attrDerived && Math.random() < attrDerived.bonusLootChance) {
        addLog(`[Phúc Duyên May Mắn] Khí vận bộc phát — kích hoạt thêm 1 lượt rơi chiến lợi phẩm!`);
        rollLootFromFoe(defeatedFoe, gameState, addLog);
      }
    } else if (defeatedFoe.kind.includes("Vượt Cấp") && gameState.inventory.length < allItems.length) {
      const nextItem = allItems.find(
        (it) => isItemAllowedForBranch(it, gameState) && !gameState.inventory.includes(it.id)
      );
      if (nextItem) {
        gameState.inventory.push(nextItem.id);
        addLog(`Chiến lợi phẩm vượt cấp: thu được [${nextItem.name}] vào Kho Đồ!`);
      }
    }
    gameState.currentFoe = null;
    if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
      MUSIC_PLAYER.syncCombatBgm(gameState);
    }
    gameState.hienTeStance = 0;
    if (gameState.branchId === "kiem-tu") gameState.kiemKhi = 0;
    if (typeof clearStageTurnBuffs === "function") {
      clearStageTurnBuffs(gameState, addLog, "hạ gục mục tiêu");
    }
    if (typeof SECRET_REALM !== "undefined" && typeof SECRET_REALM.onFoeDefeated === "function") {
      SECRET_REALM.onFoeDefeated(defeatedFoe, rewardXp, gameState, addLog);
    }
  }
}

function offerDaoguiSwordIfEligible() {
  const hasSword = typeof isItemAlreadyOwned === "function" && isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.sword, gameState);
  const hpRatio = Number(gameState.hp || 0) / Math.max(1, Number(gameState.maxHp || 100));
  if (hasSword || Number(gameState.dangGiaiCount || 0) < DAOGUI_CONFIG.sword.offerActivation || hpRatio >= DAOGUI_CONFIG.sword.offerHpBelow) return false;
  gameState.activeScenario = {
    id: "daogui-xuong-song",
    kind: "daogui-sword-offer",
    step: 0,
    title: "Rút Xương Sống Rèn Kiếm",
    desc: `Nếu xác nhận, ngươi sẽ mất vĩnh viễn ${Math.round(DAOGUI_CONFIG.sword.permanentHpPenalty * 100)}% máu tối đa và ${Math.round(DAOGUI_CONFIG.sword.permanentSanityPenalty * 100)}% Minh Tâm tối đa; có thể bù bằng điểm thuộc tính. Tổn thất này tồn tại dù có tháo kiếm.`,
    options: [
      { label: "Rút xương sống rèn thành kiếm", action: "take" },
      { label: "Từ chối", action: "decline" }
    ]
  };
  return true;
}

function useDaoguiCombatAction(action) {
  if (gameState.isDead || !gameState.currentFoe || !isDaoGuiItemEquipped(DAOGUI_CONFIG.itemIds.scripture, gameState)) return false;
  const now = Date.now();
  if (action === "offering") {
    if (gameState.hienTeStance === "triNhuan" || gameState.hienTeStance === DAOGUI_CONFIG.altarOffering.fifteen.tier) {
      addLog("Đã hiến tối đa trong lần giao chiến này.");
      return false;
    }
    if (!gameState.hienTeStance) {
      const hpBefore = Number(gameState.hp || 0);
      const cost = Math.max(1, Math.round(hpBefore * DAOGUI_CONFIG.altarOffering.five.hpCostPct));
      gameState.currentFoe.daoguiOfferingBaseHp = hpBefore;
      gameState.hp = clamp(hpBefore - cost, 0, Number(gameState.maxHp || 100));
      gameState.hienTeStance = DAOGUI_CONFIG.altarOffering.five.tier;
      if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.addDamage(gameState, ORGAN_CONFIG.costs.offering, addLog);
      addLog(`Hiến tế ${DAOGUI_CONFIG.altarOffering.five.tier}% Khí Huyết hiện tại (${cost}) để tăng uy lực.`);
    } else {
      const baseHp = Number(gameState.currentFoe.daoguiOfferingBaseHp || gameState.hp || 0);
      const extraPct = DAOGUI_CONFIG.altarOffering.fifteen.hpCostPct - DAOGUI_CONFIG.altarOffering.five.hpCostPct;
      const cost = Math.max(1, Math.round(baseHp * extraPct));
      gameState.hp = clamp(Number(gameState.hp || 0) - cost, 0, Number(gameState.maxHp || 100));
      gameState.hienTeStance = DAOGUI_CONFIG.altarOffering.fifteen.tier;
      if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.addDamage(gameState, ORGAN_CONFIG.costs.offeringUpgrade, addLog);
      addLog(`Nâng tế lên ${DAOGUI_CONFIG.altarOffering.fifteen.tier}%, chỉ hiến thêm ${cost} Khí Huyết.`);
    }
  } else if (action === "tri-nhuan") {
    const hpRatio = Number(gameState.hp || 0) / Math.max(1, Number(gameState.maxHp || 100));
    if (hpRatio >= DAOGUI_CONFIG.altarOffering.triNhuan.hpThreshold || ![DAOGUI_CONFIG.altarOffering.five.tier, DAOGUI_CONFIG.altarOffering.fifteen.tier].includes(gameState.hienTeStance)) return false;
    if (typeof ORGAN_SYSTEM !== "undefined") {
      const gateMsg = ORGAN_SYSTEM.checkUnlockThreshold(gameState, ORGAN_CONFIG.unlockThresholds.triNhuan, "Trí Nhuận Ngũ Hành");
      if (gateMsg) { addLog(gateMsg); return false; }
    }
    const hpCost = Math.max(1, Math.round(Number(gameState.hp || 0) * DAOGUI_CONFIG.altarOffering.triNhuan.hpCostPct));
    const sanityCost = Math.round(Number(gameState.sanity || 0) * DAOGUI_CONFIG.altarOffering.triNhuan.sanityCostPct);
    gameState.hp = clamp(Number(gameState.hp || 0) - hpCost, 0, Number(gameState.maxHp || 100));
    gameState.sanity = clamp(Number(gameState.sanity || 0) - sanityCost, 0, Number(gameState.maxSanity || 100));
    gameState.hienTeStance = "triNhuan";
    if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.addDamage(gameState, ORGAN_CONFIG.costs.triNhuan, addLog);
    addLog(`Trí Nhuận Ngũ Hành đổi thêm ${hpCost} Khí Huyết và ${sanityCost} Minh Tâm lấy uy năng.`);
    if (syncAndCheckDeath()) return false;
  } else if (action === "dang-giai") {
    const hpRatio = Number(gameState.hp || 0) / Math.max(1, Number(gameState.maxHp || 100));
    if (
      hpRatio >= DAOGUI_CONFIG.dangGiai.hpBelow ||
      Number(gameState.mutTaint || 0) <= DAOGUI_CONFIG.dangGiai.minMutTaint ||
      Number(gameState.sanity || 0) < DAOGUI_CONFIG.dangGiai.minSanity ||
      now < Number(gameState.dangGiaiCooldownUntil || 0)
    ) return false;
    if (typeof ORGAN_SYSTEM !== "undefined") {
      const gateMsg = ORGAN_SYSTEM.checkUnlockThreshold(gameState, ORGAN_CONFIG.unlockThresholds.dangGiai, "Thương Khương Đăng Giai");
      if (gateMsg) { addLog(gateMsg); return false; }
    }
    if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.addDamage(gameState, ORGAN_CONFIG.costs.dangGiai, addLog);
    const isFree = Boolean(gameState.dangGiaiFreeNext);
    if (!isFree) gameState.sanity = clamp(Number(gameState.sanity || 0) - DAOGUI_CONFIG.dangGiai.sanityCost, 0, Number(gameState.maxSanity || 100));
    gameState.dangGiaiFreeNext = false;
    gameState.mutTaint = clamp(Number(gameState.mutTaint || 0) - DAOGUI_CONFIG.dangGiai.mutReduction, 0, 100);
    gameState.dangGiaiCount = Math.max(0, Number(gameState.dangGiaiCount || 0)) + 1;
    if (gameState.dangGiaiCount % DAOGUI_CONFIG.dangGiai.activationsPerFree === 0) gameState.dangGiaiFreeNext = true;
    gameState.dangGiaiActiveUntil = now + DAOGUI_CONFIG.dangGiai.durationMs;
    gameState.dangGiaiCooldownUntil = now + DAOGUI_CONFIG.dangGiai.cooldownMs;
    gameState.dangGiaiShield = Math.round(Number(gameState.maxHp || 100) * DAOGUI_CONFIG.dangGiai.shieldMaxHpPct);
    addLog(`Thương Khương Đăng Giai khai mở trong ${formatDaoGuiRemaining(DAOGUI_CONFIG.dangGiai.durationMs)}.${isFree ? " Lần dùng này miễn phí Minh Tâm." : ""}`);
    offerDaoguiSwordIfEligible();
    if (syncAndCheckDeath()) return false;
  } else {
    return false;
  }
  if (syncAndCheckDeath()) return false;
  if (typeof saveGameState === "function") saveGameState(gameState);
  if (typeof render === "function") render();
  return true;
}

function performCultivate() {
  if (gameState.isDead || Number(gameState.hp) <= 0) return;
  if (!spendActionResource("cultivation")) {
    addLog(`Đã hết lượt tu luyện • Hồi lượt sau ${formatDaoGuiRemaining(getActionResourceWaitMs("cultivation"))}.`);
    return;
  }
  const realm = getCurrentRealm();
  const rules = getCultivationRules();
  const mult = gameState.root ? gameState.root.xpMult : 1;
  const balance = GAME_DATA.balance;
  const healMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1;

  const weatherCultMult = typeof WEATHER_SYSTEM !== "undefined" ? Number(WEATHER_SYSTEM.getEffects(gameState).cultivateMult || 1) : 1;
  const diffQiMult = (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.getEffectiveStats === "function")
    ? Number(DIFFICULTY_SYSTEM.getEffectiveStats(gameState).qiMult || 1)
    : 1;
  let gain = Math.round(
    balance.tuLuyenKillEquivalent * balance.baseKillXp *
      Math.pow(balance.killXpGrowthPerFloor, Number(realm.floor || 1) - 1) *
      mult * (1 + getXpBonus(gameState)) * weatherCultMult * diffQiMult
  );
  const hpGain = Math.max(1, Math.round(rules.hpRegenOnCultivate * healMult));

  healPlayerHp(hpGain, gameState);
  gameState.sanity += rules.sanityRegenOnCultivate;
  applyCultivationBranchResource(gameState);
  applyTurnEquipmentEffects(gameState, { usedCultivateOrCalm: true });
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    gain = ELDRITCH_RULES_SYSTEM.applyCultivateTaintEffects(gameState, gain, addLog);
  }

  const tr = typeof getZoneTrait === "function" ? getZoneTrait(gameState.zoneIndex, gameState) : null;
  if (!gameState.isDead && tr && Number(tr.hallucinationExtraChance || 0) > 0) {
    if (Math.random() < Number(tr.hallucinationExtraChance)) {
      gameState.sanity -= 4;
      addLog(`[Địa mạch ${tr.name}] Dị tượng quấy nhiễu thức hải (-4 Minh Tâm).`);
    }
  }

  gameState.xp += gain;
  addLog(`Tu luyện tích lũy +${gain} Tu Vi, hồi +${hpGain} Khí Huyết, +${rules.sanityRegenOnCultivate} Minh Tâm.`);
  if (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.applyBacklashTurnTick === "function") {
    MANUALS_SYSTEM.applyBacklashTurnTick(gameState, addLog, "tu luyện");
    if (gameState.isDead || Number(gameState.hp) <= 0) {
      syncAndCheckDeath();
      return;
    }
  }
  if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.syncMeditationProgress === "function") {
    MIND_METHODS_SYSTEM.syncMeditationProgress(gameState, Date.now(), addLog, true);
  }
  if (typeof DIFFICULTY_SYSTEM !== "undefined") {
    if (typeof DIFFICULTY_SYSTEM.onCultivateInstability === "function") {
      DIFFICULTY_SYSTEM.onCultivateInstability(gameState, addLog);
      if (gameState.isDead || Number(gameState.hp) <= 0) {
        syncAndCheckDeath();
        return;
      }
    }
    if (typeof DIFFICULTY_SYSTEM.tickActivePillBuffs === "function") {
      DIFFICULTY_SYSTEM.tickActivePillBuffs(gameState, 1);
    }
  }
  if (typeof GARDEN_SYSTEM !== "undefined" && typeof GARDEN_SYSTEM.onWorldTurnTick === "function") {
    GARDEN_SYSTEM.onWorldTurnTick(gameState, addLog);
  }
  if (typeof WEATHER_SYSTEM !== "undefined") WEATHER_SYSTEM.tickTurn(gameState, addLog);

  if (
    !gameState.isDead &&
    realm.floor >= rules.highFloorMin &&
    gameState.exposedToSpiritOrGhost &&
    Math.random() < rules.highFloorTaintChance
  ) {
    const gGain =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rules.highFloorGhostGain)
        : rules.highFloorGhostGain;
    const mGain =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rules.highFloorMutGain)
        : rules.highFloorMutGain;
    gameState.ghostTaint += gGain;
    gameState.mutTaint += mGain;
    gameState.sanity -= rules.highFloorSanityLoss;
    addLog(
      `Dư chấn linh/quỷ dị dội lên khi tu luyện ở cảnh giới cao (+${gGain} Quỷ Hóa, +${mGain} Dị Hóa, -${rules.highFloorSanityLoss} Minh Tâm).`
    );
  }

  if (syncAndCheckDeath()) return;
  foeRetaliate();
  if (gameState.isDead || Number(gameState.hp) <= 0) return;
  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  syncTaintThresholds();
}
function performNourish() {
  if (gameState.isDead || Number(gameState.hp) <= 0) return;
  if (!gameState.currentFoe && !spendActionResource("stamina")) {
    addLog(`Đã hết Thể Lực • Hồi 1 điểm sau ${formatDaoGuiRemaining(getActionResourceWaitMs("stamina"))}.`);
    return;
  }
  const foeHealMult = typeof CONTENT_PACK_V28 !== "undefined" ? CONTENT_PACK_V28.getFoeHealMultiplier(gameState) : 1;
  const healMult =
    (typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1) * foeHealMult;
  const canCotVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", gameState) : Number(gameState.attrs.canCot || 0);
  const scaledCanCot = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(canCotVal) : canCotVal;
  const rawHeal = 18 + Math.round(scaledCanCot * 0.6);
  const attrHealMult = typeof ATTR_SYSTEM !== "undefined" ? (1 + ATTR_SYSTEM.getDerived(gameState).healBonus) : 1;
  const healHp = Math.max(2, Math.round(rawHeal * healMult * attrHealMult));

  healPlayerHp(healHp, gameState);
  gameState.branchCore += 5;
  if (gameState.branchId === "kiem-tu" && typeof applyEquipmentStatsAndSync === "function") {
    applyEquipmentStatsAndSync(gameState, true);
  }
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  if (healMult < 1) {
    addLog(`Dưỡng khí điều tức: hiệu quả hồi phục giảm do Dị Hóa, hồi +${healHp} Khí Huyết.`);
  } else {
    addLog(`Dưỡng khí điều tức: hồi +${healHp} Khí Huyết, ổn định căn cơ.`);
  }

  if (syncAndCheckDeath()) return;
  foeRetaliate();
  if (gameState.isDead || Number(gameState.hp) <= 0) return;
  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  syncTaintThresholds();
}

function performBreakthrough(bypassTribulation = false) {
  if (gameState.isDead) return;
  if (gameState.activeTribulation && !bypassTribulation) return;
  const realms = getBranchRealms();
  const realm = getCurrentRealm();
  const rules = getCultivationRules();

  if (gameState.realmIndex >= realms.length - 1) {
    addLog("Đã đạt cảnh giới tối đa hiện tại.");
    return;
  }

  // Lớp #1 (Điều kiện đầu tiên): Tâm Pháp cùng nhánh đạt bậc yêu cầu & Viên Mãn (>= 80%)
  if (!bypassTribulation && typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.checkBreakthroughGate === "function") {
    const gate = MIND_METHODS_SYSTEM.checkBreakthroughGate(gameState, gameState.realmIndex, realm);
    if (!gate.ok) {
      addLog(`[Cổng Đột Phá • Điều kiện #1] ${gate.reason}`);
      return;
    }
  }

  // Lớp #2: Điều kiện Tu Vi & Độ Kiếp hiện hành
  if (gameState.xp < realm.xpReq) {
    addLog("Chưa đủ Tu Vi để bấm xác nhận đột phá.");
    return;
  }

  const upcomingRealm = realms[gameState.realmIndex + 1];
  if (
    !bypassTribulation &&
    typeof TRIBULATION_SYSTEM !== "undefined" &&
    TRIBULATION_SYSTEM.shouldTrigger(gameState, realm, upcomingRealm)
  ) {
    TRIBULATION_SYSTEM.start(gameState, realm, upcomingRealm, addLog);
    return;
  }

  let failChance = bypassTribulation ? 0 : realm.riskBase;
  if (!bypassTribulation && realm.floor >= rules.highFloorMin && gameState.exposedToSpiritOrGhost) {
    failChance += rules.exposedBreakthroughExtraRisk;
  }
  if (!bypassTribulation && failChance > 0 && typeof ATTR_SYSTEM !== "undefined") {
    failChance = Math.max(0.01, failChance * (1 - ATTR_SYSTEM.getDerived(gameState).breakthroughRiskReduction));
  }

  gameState.xp -= realm.xpReq;

  if (Math.random() < failChance) {
    const gFail =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rules.failGhostGain)
        : rules.failGhostGain;
    const mFail =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rules.failMutGain)
        : rules.failMutGain;
    const mindBacklashReduce =
      typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function"
        ? Math.min(0.6, Number(MIND_METHODS_SYSTEM.getActiveBonuses(gameState).stats.backlashReducePct || 0) / 100)
        : 0;
    const failHp = Math.max(1, Math.round(rules.failHpLoss * (1 - mindBacklashReduce)));
    const failSan = Math.max(1, Math.round(rules.failSanityLoss * (1 - mindBacklashReduce)));
    gameState.hp -= failHp;
    gameState.sanity -= failSan;
    gameState.ghostTaint += gFail;
    gameState.mutTaint += mFail;
    addLog(`[Phản phệ] ĐỘT PHÁ THẤT BẠI! Nguồn linh/quỷ dị xung kích gây ô nhiễm (+${gFail} Quỷ, +${mFail} Dị) & phản phệ nặng.`);
  } else {
    gameState.realmIndex += 1;
    const nextRealm = getCurrentRealm();
    if (
      gameState.branchId === "luyen-khi" &&
      realm.floor === 4 &&
      nextRealm.floor === 5 &&
      gameState.nguyenAnhChoice == null
    ) {
      gameState.nguyenAnhChoice = "pending";
      gameState.activeMinigame = createNguyenAnhChoiceDialog();
      addLog("Bước vào Nguyên Anh Hạ: trước mặt mở ra ngã rẽ hấp thu Dị Hóa.");
    }
    const awardedAttrPoints = nextRealm.floor > realm.floor ? 15 : 10;
    gameState.freeAttrPoints = Number(gameState.freeAttrPoints || 0) + awardedAttrPoints;
    gameState.breakthroughBonusHp = Number(gameState.breakthroughBonusHp || 0) + rules.successMaxHpGain;
    gameState.breakthroughBonusCore = Number(gameState.breakthroughBonusCore || 0) + rules.successBranchCoreGain;
    if (typeof applyEquipmentStatsAndSync === "function") {
      applyEquipmentStatsAndSync(gameState, false);
      if (gameState.branchId === "kiem-tu") {
        gameState.branchCore = gameState.branchMaxCore;
        applyEquipmentStatsAndSync(gameState, true);
      }
    } else {
      gameState.maxHp += rules.successMaxHpGain;
      gameState.hp = gameState.maxHp;
      gameState.branchMaxCore += rules.successBranchCoreGain;
      gameState.branchCore = gameState.branchMaxCore;
    }
    addLog(`Đột phá thành công! Tiến vào ${nextRealm.name} • Tầng ${nextRealm.floor}, nhận +${awardedAttrPoints} điểm thuộc tính.`);
    const willPlayMajorCutscene =
      nextRealm.floor > realm.floor &&
      typeof THANG_CAP_FX !== "undefined" &&
      (!Array.isArray(gameState.thangCapSeen) || !gameState.thangCapSeen.includes(nextRealm.floor));
    if (!willPlayMajorCutscene && typeof triggerGameFeedback === "function") {
      triggerGameFeedback("breakthrough", `Đột phá thành công • ${nextRealm.name} • Tầng ${nextRealm.floor} • +${awardedAttrPoints} điểm`);
    }
    // Trúc Cơ ➜ Kim Đan (nhánh Luyện Khí): xét phẩm Kim Đan; đủ điều kiện thì trải lôi kiếp (js/kim-dan-pham.js).
    let kimDanGrade = "default";
    let tribInfo = { totalHits: 0, totalDmg: 0 };
    if (gameState.branchId === "luyen-khi" && realm.floor === 3 && nextRealm.floor === 4 && typeof resolveKimDanGrade === "function") {
      kimDanGrade = resolveKimDanGrade(gameState, nextRealm);
      gameState.kimDanGrade = kimDanGrade;
      if (kimDanGrade === "default") addLog("Kim Đan thành, chưa đủ điều kiện thăng phẩm: Kim Đan Chuẩn.");
      else tribInfo = applyKimDanTribulation(gameState, kimDanGrade, addLog) || tribInfo;
    }
    // Lên ĐẠI CẢNH mới LẦN ĐẦU: chiếu cảnh thăng cấp toàn màn hình theo nhánh
    // (Luyện Khí đã hấp thu Dị Hóa = bản Đạo Quỷ). Mỗi đại cảnh chỉ chiếu một lần.
    if (nextRealm.floor > realm.floor && typeof THANG_CAP_FX !== "undefined") {
      if (!Array.isArray(gameState.thangCapSeen)) gameState.thangCapSeen = [];
      if (!gameState.thangCapSeen.includes(nextRealm.floor)) {
        gameState.thangCapSeen.push(nextRealm.floor);
        const lkSig = typeof getLuyenKhiSignatureRules === "function" ? getLuyenKhiSignatureRules() : {};
        const isTrucCoFloor = gameState.branchId === "luyen-khi" && nextRealm.floor === 3;
        const isKimDanFloor = gameState.branchId === "luyen-khi" && nextRealm.floor === 4;
        const isLkHighFloor = gameState.branchId === "luyen-khi" && nextRealm.floor >= 5;
        const LK_HIGH_REWARDS = {
          5: { max: 6,  core: 6,  perfCore: 10, label: "Phá Đan Khai Anh" },
          6: { max: 8,  core: 8,  perfCore: 12, label: "Hóa Thần Xuất Khiếu" },
          7: { max: 10, core: 10, perfCore: 15, label: "Luyện Hư Định Ấn" },
          8: { max: 12, core: 12, perfCore: 18, label: "Đại Thừa Cộng Hưởng" },
          9: { max: 15, core: 15, perfCore: 24, label: "Độ Kiếp Phi Thăng" }
        };
        const highRw = LK_HIGH_REWARDS[nextRealm.floor] || null;
        const rewardMaxBonus = highRw
          ? highRw.max
          : Math.max(1, Number(isKimDanFloor ? lkSig.kimDanMaxBonus : (isTrucCoFloor ? lkSig.trucCoMaxBonus : lkSig.thongHuyetMaxBonus)) || 5);
        const rewardInstantGain = (!isTrucCoFloor && !isKimDanFloor && !isLkHighFloor) ? Math.max(0, Number(lkSig.thongHuyetInstantGain) || 5) : 0;
        const rewardCoreBonus = highRw
          ? highRw.core
          : (isKimDanFloor ? Math.max(0, Number(lkSig.kimDanCoreBonus) || 5) : (isTrucCoFloor ? Math.max(0, Number(lkSig.trucCoCoreBonus) || 5) : 0));
        const rewardPerfectCoreBonus = highRw
          ? highRw.perfCore
          : (isKimDanFloor ? Math.max(rewardCoreBonus, Number(lkSig.kimDanPerfectCoreBonus) || 8) : rewardCoreBonus);
        const rewardHealPct = isKimDanFloor ? (Number(lkSig.kimDanTribulationHealPct) || 0.40) : 0;
        const rewardPerfectHealPct = isKimDanFloor ? (Number(lkSig.kimDanPerfectHealPct) || 0.55) : 0;
        const passGrade = nextRealm.floor === 4 ? kimDanGrade : (gameState.kimDanGrade || "default");
        THANG_CAP_FX.play({
          branchId: gameState.branchId,
          daoQuy: gameState.branchId === "luyen-khi" && gameState.nguyenAnhChoice === "absorb",
          rootName: gameState.root?.name || "",
          ghostTaint: Number(gameState.ghostTaint) || 0,
          mutTaint: Number(gameState.mutTaint) || 0,
          tribulationCount: tribInfo.totalHits || 0,
          tribulationDmg: tribInfo.totalDmg || 0,
          name: nextRealm.name,
          fromName: realm.name,
          floor: nextRealm.floor,
          danGrade: passGrade,
          rewardMaxBonus,
          rewardCoreBonus,
          rewardPerfectCoreBonus,
          rewardHealPct,
          rewardPerfectHealPct,
          onMinigameResult: (ok, info) => {
            if (!ok || gameState.branchId !== "luyen-khi") return;
            if (!Array.isArray(gameState.thongHuyetDone)) gameState.thongHuyetDone = [];
            if (gameState.thongHuyetDone.includes(nextRealm.floor)) return;
            gameState.thongHuyetDone.push(nextRealm.floor);
            gameState.chanKhiMaxBonus = Math.max(0, Math.floor(Number(gameState.chanKhiMaxBonus) || 0)) + rewardMaxBonus;
            const newCap = typeof getBranchResourceMax === "function" ? getBranchResourceMax(gameState, "luyen-khi") : (100 + gameState.chanKhiMaxBonus);
            if (rewardInstantGain > 0) {
              gameState.chanKhi = clamp((Number(gameState.chanKhi) || 0) + rewardInstantGain, 0, newCap);
            }
            if (isKimDanFloor) {
              const isPerf = Boolean(info?.perfect);
              if (tribInfo.totalDmg > 0 && !gameState.isDead && Number(gameState.hp) > 0) {
                const healAmt = healPlayerHp(Math.max(1, Math.round(tribInfo.totalDmg * (isPerf ? rewardPerfectHealPct : rewardHealPct))), gameState);
                const tag = info?.danGrade === "me-vong"
                  ? "Hộ Đan Mê Võng"
                  : (info?.danGrade === "quy-di" ? "Hộ Đan Quỷ Dị" : (isPerf ? "Viên Mãn Hộ Đan" : "Hộ Đan Độ Kiếp"));
                addLog(`[${tag}] Chắn vững ${info?.hits || 2}/${info?.total || 3} đợt thiên lôi — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & hồi +${healAmt} Khí Huyết lôi kiếp.`);
              } else {
                const cBonus = isPerf ? rewardPerfectCoreBonus : rewardCoreBonus;
                gameState.branchMaxCore = Math.max(1, Number(gameState.branchMaxCore) || 80) + cBonus;
                gameState.branchCore = clamp((Number(gameState.branchCore) || 0) + cBonus, 0, gameState.branchMaxCore);
                addLog(`[${isPerf ? "Viên Mãn Hộ Đan" : "Hộ Đan Thành Công"}] Bảo toàn linh đan (${info?.hits || 2}/${info?.total || 3}) — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${cBonus} Đạo Tâm Nhánh.`);
              }
            } else if (isLkHighFloor && highRw) {
              const isPerf = Boolean(info?.perfect);
              const cBonus = isPerf ? rewardPerfectCoreBonus : rewardCoreBonus;
              if (cBonus > 0) {
                gameState.branchMaxCore = Math.max(1, Number(gameState.branchMaxCore) || 80) + cBonus;
                gameState.branchCore = clamp((Number(gameState.branchCore) || 0) + cBonus, 0, gameState.branchMaxCore);
              }
              const dqTag = gameState.nguyenAnhChoice === "absorb" && nextRealm.floor >= 6 ? " • Đạo Quỷ" : "";
              addLog(`[${highRw.label}${dqTag}] Đột phá ${isPerf ? "viên mãn" : "thành công"} — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${cBonus} Đạo Tâm Nhánh.`);
            } else {
              if (rewardCoreBonus > 0) {
                gameState.branchMaxCore = Math.max(1, Number(gameState.branchMaxCore) || 80) + rewardCoreBonus;
                gameState.branchCore = clamp((Number(gameState.branchCore) || 0) + rewardCoreBonus, 0, gameState.branchMaxCore);
              }
              if (isTrucCoFloor) {
                if (info?.eldritch === "o-nhiem" || info?.eldritch === "taint-mut") {
                  addLog(`[Đạo Đài Dị Biến] Dị lực rạn nứt khắc sâu vào Đạo Đài Trúc Cơ — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardCoreBonus} Đạo Tâm Nhánh. Tiền căn Đạo Quỷ đã lộ.`);
                } else if (info?.eldritch) {
                  addLog(`[Đạo Đài Dị Biến] Quỷ khí u minh quấn quanh Đạo Đài Trúc Cơ — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardCoreBonus} Đạo Tâm Nhánh. Đạo cơ đã nhiễm dị lực.`);
                } else {
                  addLog(`[Ngưng Dịch Đúc Đài] Linh khí hóa dịch, Đạo Đài vững vàng — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardCoreBonus} Đạo Tâm Nhánh.`);
                }
              } else if (info?.eldritch === "quy-di") {
                addLog(`[Thông Huyệt Quỷ Dị] 17 huyệt đạo rung lên quỷ hỏa u minh — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardInstantGain} Chân Khí.`);
              } else if (info?.eldritch === "o-nhiem") {
                addLog(`[Thông Huyệt Ô Nhiễm] Huyết khí ô uế cưỡng ép xung khai kinh mạch — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardInstantGain} Chân Khí.`);
              } else {
                addLog(`[Thông Huyệt Nhập Đạo] Kinh mạch quán thông tại Đan Điền — +${rewardMaxBonus} Max Chân Khí (giới hạn ${newCap}) & +${rewardInstantGain} Chân Khí.`);
              }
            }
            if (typeof saveGameState === "function") saveGameState(gameState);
            if (typeof render === "function") render();
          },
          onDone: () => { if (typeof render === "function") render(); }
        });
      }
    }
  }

  if (gameState.nguyenAnhChoice === "pending") {
    syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }
  if (syncAndCheckDeath()) return;
  foeRetaliate();
  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function performGhostAttack() {
  if (gameState.isDead) return;
  if (!gameState.currentFoe) {
    addLog("Chưa có mục tiêu để Dẫn Quỷ.");
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const strVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("sucManh", gameState) : Number(gameState.attrs.sucManh || 0);
  const linhVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("linhLuc", gameState) : Number(gameState.attrs.linhLuc || 0);
  const sStr = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(strVal) : strVal;
  const sLinh = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(linhVal) : linhVal;
  const baseDmg = 20 + Math.round(sStr * 0.8 + sLinh * 0.5);
  const ghostMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, true)
      : 1;
  const dmg = scalePlayerDamage(Math.round(baseDmg * ghostMult));

  damageCurrentFoe(dmg);
  applyGhostSmStreak(11);
  applyTurnEquipmentEffects(gameState, { usedGhostAtk: true, usedAttackTurn: true });
  if (syncAndCheckDeath()) return;
  foeRetaliate();

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function performCalm() {
  if (gameState.isDead) return;
  if (!gameState.currentFoe && !spendActionResource("stamina")) {
    addLog(`Đã hết Thể Lực • Hồi 1 điểm sau ${formatDaoGuiRemaining(getActionResourceWaitMs("stamina"))}.`);
    return;
  }
  const attrDerived = typeof ATTR_SYSTEM !== "undefined" ? ATTR_SYSTEM.getDerived(gameState) : null;
  const cleanseMult = getBranchTaintCleanseMultiplier(gameState) * (attrDerived ? (1 + attrDerived.cleanseBonus) : 1);
  const ghostCleanse = Math.round(10 * cleanseMult);
  const mutCleanse = Math.round(8 * cleanseMult);
  gameState.ghostTaint -= ghostCleanse;
  gameState.mutTaint -= mutCleanse;
  gameState.sanity += 12;
  gameState.branchCore += 8;
  if (gameState.branchId === "kiem-tu" && typeof applyEquipmentStatsAndSync === "function") {
    applyEquipmentStatsAndSync(gameState, true);
  }
  let calmXpNote = "";
  if (attrDerived && attrDerived.effects.calmXpRatio > 0) {
    const realm = getCurrentRealm();
    const bal = GAME_DATA.balance;
    const baseCult = bal.tuLuyenKillEquivalent * bal.baseKillXp * Math.pow(bal.killXpGrowthPerFloor, Number(realm.floor || 1) - 1);
    const bonusXp = Math.max(4, Math.round(baseCult * attrDerived.effects.calmXpRatio));
    gameState.xp += bonusXp;
    calmXpNote = ` • Ngộ Tính +${bonusXp} Tu Vi`;
  }
  applyTurnEquipmentEffects(gameState, { usedCultivateOrCalm: true });
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;
  addLog(`Tĩnh tâm điều tức: -${ghostCleanse} Quỷ Hóa, -${mutCleanse} Dị Hóa, +12 Minh Tâm.${calmXpNote}`);
  if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.reduceInstabilityOnCalm === "function") {
    DIFFICULTY_SYSTEM.reduceInstabilityOnCalm(gameState, addLog);
  }
  if (syncAndCheckDeath()) return;
  foeRetaliate();
  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  syncTaintThresholds();
}

function performSmite() {
  if (gameState.isDead) return;
  if (!gameState.currentFoe) {
    const resourceUnlocked = typeof isBranchResourceUnlocked === "function" && isBranchResourceUnlocked(gameState);
    const actionName = resourceUnlocked ? getBranchResourceConfig(gameState.branchId)?.actionLabel || "Phá Tà" : "Phá Tà";
    addLog(`Chưa có mục tiêu để ${actionName}.`);
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const linhVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("linhLuc", gameState) : Number(gameState.attrs.linhLuc || 0);
  const sLinh = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(linhVal) : linhVal;
  const baseDmg = 24 + Math.round(sLinh * 0.9);
  const ghostMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, false)
      : 1;
  const resourceUnlocked = typeof isBranchResourceUnlocked === "function" && isBranchResourceUnlocked(gameState);
  const isKiemTu = gameState.branchId === "kiem-tu" && resourceUnlocked;
  const isLuyenKhi = gameState.branchId === "luyen-khi" && resourceUnlocked;
  const isQuyTu = gameState.branchId === "quy-tu" && resourceUnlocked;
  const isLuyenThe = gameState.branchId === "luyen-the" && resourceUnlocked;
  const kiemKhiConsumed = isKiemTu ? clamp(Number(gameState.kiemKhi) || 0, 0, Number(getBranchResourceConfig("kiem-tu")?.max) || 100) : 0;
  const chanKhiRules = getLuyenKhiSignatureRules();
  const chanKhiBaseMax = Math.max(1, Number(getBranchResourceConfig("luyen-khi")?.max) || 100);
  const chanKhiMax = typeof getBranchResourceMax === "function" ? getBranchResourceMax(gameState, "luyen-khi") : chanKhiBaseMax;
  const chanKhiConsumed = isLuyenKhi ? clamp(Number(gameState.chanKhi) || 0, 0, chanKhiMax) : 0;
  const minhHonRules = getBranchReworkRules("minhHon");
  const minhHonMax = Number(getBranchResourceConfig("quy-tu")?.max) || 100;
  const minhHonConsumed = isQuyTu ? clamp(Number(gameState.minhHon) || 0, 0, minhHonMax) : 0;
  const huyetKhiRules = getBranchReworkRules("huyetKhi");
  const huyetKhiMax = Number(getBranchResourceConfig("luyen-the")?.max) || 100;
  const huyetKhiConsumed = isLuyenThe ? clamp(Number(gameState.huyetKhi) || 0, 0, huyetKhiMax) : 0;
  const kiemKhiMultiplier = 1 + 1.5 * (kiemKhiConsumed / 100);
  const chanKhiMultiplier = 1 + (Number(chanKhiRules.maxBurstBonus) || 0.35) * (chanKhiConsumed / chanKhiBaseMax);
  const minhHonRatio = minhHonConsumed / minhHonMax;
  const minhHonMultiplier = 1 + Number(minhHonRules.maxDamageBonus ?? 0.5) * minhHonRatio;
  const huyetKhiRatio = huyetKhiConsumed / huyetKhiMax;
  const huyetKhiMultiplier = 1 + Number(huyetKhiRules.maxDamageBonus ?? 0.45) * huyetKhiRatio;
  const normalSmiteDmg = scalePlayerDamage(Math.round(baseDmg * ghostMult));
  const kiemKhiScaledDmg = isKiemTu ? Math.round(normalSmiteDmg * kiemKhiMultiplier) : normalSmiteDmg;
  const kiemYRatio = isKiemTu
    ? Math.max(0, Math.min(1, Number(gameState.branchCore || 0) / Math.max(1, Number(gameState.branchMaxCore || 0))))
    : 0;
  const dmg = isKiemTu
    ? Math.round(kiemKhiScaledDmg * (1 + 0.15 * kiemYRatio))
    : isLuyenKhi
      ? Math.round(normalSmiteDmg * chanKhiMultiplier)
      : isQuyTu
        ? Math.round(normalSmiteDmg * minhHonMultiplier)
        : isLuyenThe
          ? Math.round(normalSmiteDmg * huyetKhiMultiplier)
          : normalSmiteDmg;
  const selfCost = isKiemTu ? getKiemTuSmiteSelfCost() : getSmiteSelfCost();
  let minhHonTaintGain = 0;

  if (isKiemTu) {
    gameState.kiemKhi = 0;
    gameState.branchCore = Math.max(0, Number(gameState.branchCore || 0) - 10);
    if (typeof applyEquipmentStatsAndSync === "function") {
      applyEquipmentStatsAndSync(gameState, true);
    }
  }
  if (isLuyenKhi) gameState.chanKhi = 0;
  if (isQuyTu) {
    gameState.minhHon = 0;
    const rawTaint = Number(minhHonRules.taintGainMin ?? 2) +
      (Number(minhHonRules.taintGainMax ?? 6) - Number(minhHonRules.taintGainMin ?? 2)) * minhHonRatio;
    minhHonTaintGain = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rawTaint)
      : Math.round(rawTaint);
    gameState.ghostTaint = clamp(Number(gameState.ghostTaint || 0) + minhHonTaintGain, 0, 100);
    gameState.sanity -= Number(minhHonRules.minhTamCost ?? 8);
    gameState.exposedToSpiritOrGhost = true;
  }
  if (isLuyenThe) {
    gameState.huyetKhi = 0;
    gameState.kimThanTurns = Number(huyetKhiRules.buffTurns ?? 2);
    gameState.kimThanReduction = Number(huyetKhiRules.maxIncomingReduction ?? 0.35) * huyetKhiRatio;
  }
  if (selfCost > 0) gameState.hp -= selfCost;
  if (syncAndCheckDeath()) return;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;
  damageCurrentFoe(dmg);
  applyTurnEquipmentEffects(gameState, { usedAttackTurn: true });
  const actionName = resourceUnlocked
    ? getBranchResourceConfig(gameState.branchId)?.actionLabel || "Phá Tà"
    : "Phá Tà";
  const kiemKhiNote = isKiemTu ? `, tiêu hao ${kiemKhiConsumed} Kiếm Khí` : "";
  const selfCostNote = selfCost > 0 ? `tiêu hao ${selfCost} Khí Huyết, ` : "";
  if (isKiemTu) {
    addLog(`[Chiêu thức] ${actionName} ${selfCostNote}${kiemKhiNote.slice(2)}, giáng ${dmg} sát thương chuẩn.`);
  } else {
    const burstNote = isLuyenKhi
      ? `, tiêu hao ${chanKhiConsumed} Chân Khí (bộc phát +${Math.round((chanKhiMultiplier - 1) * 100)}%)`
      : isQuyTu
        ? `, tiêu hao ${minhHonConsumed} Minh Hồn, +${minhHonTaintGain} Quỷ Hóa, -${Number(minhHonRules.minhTamCost ?? 8)} Minh Tâm`
        : isLuyenThe
          ? `, tiêu hao ${huyetKhiConsumed} Huyết Khí, Kim Thân Kháng Tà ${Number(huyetKhiRules.buffTurns ?? 2)} lượt`
          : "";
    addLog(`[Tự tổ / Chiêu thức] ${actionName} tiêu hao ${selfCost} Khí Huyết${burstNote}, giáng ${dmg} sát thương chuẩn.`);
  }
  foeRetaliate();

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function useSmOrItem(itemId) {
  if (gameState.isDead || Number(gameState.hp) <= 0) return;
  if (!gameState.inventory.includes(itemId)) {
    addLog("Vật phẩm/SM này hiện không có trong Kho Đồ.");
    return;
  }

  const allItems = getSmAndItems();
  const item = allItems.find((i) => i.id === itemId);
  if (!item) return;

  if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(item, gameState)) {
    if (item.requiresNguyenAnhAbsorb === true) {
      addLog(`[${item.name}] chỉ Đạo Quỷ (Luyện Khí đã hấp thu Dị Hóa ở Nguyên Anh) mới vận dụng được.`);
      return;
    }
    const need = [].concat(item.branchOnly).map((id) => {
      const b = ((typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || []).find((x) => x.id === id);
      return b ? b.name : id;
    });
    addLog(`[${item.name}] chỉ dành cho nhánh ${need.join(" / ")}, ngươi không thể vận dụng.`);
    return;
  }

  if (typeof item.canUse !== "function" || !item.canUse(gameState)) {
    addLog(`Không thể dùng trực tiếp [${item.name}] (${item.condText || "Vật liệu"}).`);
    return;
  }

  const isConsumable =
    typeof item.consumable === "boolean" ? item.consumable : !String(item.id).startsWith("sm-");
  const isSparringNow = Boolean(gameState.currentFoe?.isSparring);
  if (isConsumable && !isSparringNow) {
    const invIdx = gameState.inventory.indexOf(itemId);
    if (invIdx >= 0) gameState.inventory.splice(invIdx, 1);
  } else if (isConsumable && isSparringNow) {
    addLog(`[Hư Ảnh] Thử nghiệm [${item.name}] — không tiêu hao vật phẩm thật.`);
  }

  gameState.exposedToSpiritOrGhost = true;
  const eff = item.effect || {};
  const cleanseMult = getBranchTaintCleanseMultiplier(gameState);

  // v3.1.3: Áp dụng kiểm toán Đan Dược (Nhờn Dược, giải Trọng Thương, xả Đan Độc/Bất Ổn, gắn activePillBuffs)
  const pillMeta = (isConsumable && typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.applyPillConsumption === "function")
    ? DIFFICULTY_SYSTEM.applyPillConsumption(item, gameState, addLog)
    : { effMult: 1, toleranceActive: false, notes: [], toxicityAdded: 0 };
  const pillMult = Number(pillMeta.effMult || 1);
  const appliedParts = [];

  const attrDerivedUse = typeof ATTR_SYSTEM !== "undefined" ? ATTR_SYSTEM.getDerived(gameState) : null;
  if (eff.resetAllocatedAttrs && typeof ATTR_SYSTEM !== "undefined") {
    ATTR_SYSTEM.resetAllocatedAttrs(gameState, addLog);
    appliedParts.push("Hoàn 100% điểm thuộc tính");
  }
  if (eff.xpGain) {
    const xpAdd = Math.max(1, Math.round(Number(eff.xpGain) * pillMult));
    gameState.xp = Number(gameState.xp || 0) + xpAdd;
    appliedParts.push(`+${xpAdd} Tu Vi`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${xpAdd} Tu Vi`, "heal");
  }
  if (eff.freeAttrPoints) {
    const ptsAdd = Math.max(1, Math.floor(Number(eff.freeAttrPoints)));
    gameState.freeAttrPoints = Number(gameState.freeAttrPoints || 0) + ptsAdd;
    appliedParts.push(`+${ptsAdd} Điểm TT`);
    addLog(`[Đạo Quả Đan Dược] Nhận thêm +${ptsAdd} Điểm Thuộc Tính tự do!`);
  }
  if (eff.dmg) {
    const smMult = attrDerivedUse ? attrDerivedUse.smDmgMult : 1;
    const dealt = scalePlayerDamage(Math.round(eff.dmg * smMult));
    damageCurrentFoe(dealt);
    appliedParts.push(`${dealt} ST`);
    if (attrDerivedUse && attrDerivedUse.effects.smSanityGain > 0) {
      gameState.sanity += attrDerivedUse.effects.smSanityGain;
      if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${attrDerivedUse.effects.smSanityGain} MT`, "shield");
    }
  }
  if (eff.hpGain || eff.hpGainPct) {
    const foeHealMult = typeof CONTENT_PACK_V28 !== "undefined" ? CONTENT_PACK_V28.getFoeHealMultiplier(gameState) : 1;
    const healMult =
      (typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1) * foeHealMult;
    const attrHealMult = attrDerivedUse ? (1 + attrDerivedUse.healBonus) : 1;
    const pctHeal = eff.hpGainPct ? Math.round(Math.max(1, Number(gameState.maxHp || 100)) * Number(eff.hpGainPct)) : 0;
    const rawHealAmt = Math.max(1, Math.round((Number(eff.hpGain || 0) + pctHeal) * healMult * attrHealMult * pillMult));
    const actualHeal = healPlayerHp(rawHealAmt, gameState);
    if (actualHeal > 0) {
      appliedParts.push(`+${actualHeal} HP`);
      if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${actualHeal} HP`, "heal");
    }
  }
  if (eff.sanityGain) {
    const sanAdd = Math.max(1, Math.round(Number(eff.sanityGain) * pillMult));
    gameState.sanity += sanAdd;
    appliedParts.push(`+${sanAdd} Minh Tâm`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${sanAdd} MT`, "shield");
  }
  if (eff.hpLoss) {
    if (applyPlayerHpDamage(eff.hpLoss, `Phản phệ khi dùng [${item.name}] cạn kiệt khí huyết.`)) return;
  }
  if (eff.hpLossPct) {
    const pctLoss = Math.max(1, Math.round(Math.max(0, Number(gameState.hp || 0)) * Number(eff.hpLossPct)));
    appliedParts.push(`-${pctLoss} HP`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", `-${pctLoss}`, "hurt");
    if (applyPlayerHpDamage(pctLoss, `Huyết tế khi dùng [${item.name}] cạn kiệt khí huyết.`)) return;
  }
  if (eff.shieldGain) {
    const rawGain = Math.max(1, Math.round(Number(eff.shieldGain) * pillMult));
    const added = typeof ATTR_SYSTEM !== "undefined" && typeof ATTR_SYSTEM.addTempShield === "function"
      ? ATTR_SYSTEM.addTempShield(gameState, rawGain)
      : ((gameState.tempShield = Math.max(0, Number(gameState.tempShield || 0)) + rawGain), rawGain);
    appliedParts.push(`+${added} Khiên`);
    if (typeof UI_FX !== "undefined") {
      UI_FX.pop("player", added > 0 ? `Khiên +${added}` : "Khiên Đầy", "shield");
    }
  }
  if (eff.nextAtkBonus && !(pillMeta.notes || []).some((n) => n.includes("Cuồng Huyết"))) {
    const atkAdd = Math.round(Number(eff.nextAtkBonus) * pillMult * 100) / 100;
    gameState.nextAtkBonus = Number(gameState.nextAtkBonus || 0) + atkAdd;
    appliedParts.push(`+${Math.round(atkAdd * 100)}% Công đòn kế`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", `+${Math.round(atkAdd * 100)}% Công`, "crit");
  }
  if (eff.sanityLoss) gameState.sanity -= eff.sanityLoss;
  if (eff.organHeal && typeof ORGAN_SYSTEM !== "undefined") {
    const orgAmt = Math.max(1, Math.round(Number(eff.organHeal) * pillMult));
    ORGAN_SYSTEM.heal(gameState, orgAmt, addLog);
    appliedParts.push(`Ngũ Tạng +${orgAmt}%`);
  }
  if (eff.dispelFoeTrait && gameState.currentFoe) {
    if (gameState.currentFoe.specialTrait) {
      gameState.currentFoe.traitDispelled = true;
      addLog(`[Phá Dị] Lôi phù đánh tan đặc dị [${gameState.currentFoe.specialTrait.label}] của ${gameState.currentFoe.name}!`);
    }
    if (Array.isArray(gameState.currentFoe.affixes) && gameState.currentFoe.affixes.length > 0) {
      gameState.currentFoe.affixesDispelled = true;
      appliedParts.push("Tê liệt Từ Tố địch");
      addLog(`[Phá Dị] Lôi phù vô hiệu hóa toàn bộ Từ Tố của ${gameState.currentFoe.name}!`);
    }
    if (typeof UI_FX !== "undefined") UI_FX.pop("foe", "PHÁ DỊ!", "crit");
  }
  if (eff.dmgReduceHits && eff.dmgReducePct && !(pillMeta.notes || []).some((n) => n.includes("Cửu Chuyển"))) {
    gameState.dmgReducePct = Math.max(Number(gameState.dmgReducePct || 0), Number(eff.dmgReducePct));
    gameState.dmgReduceHits = Number(gameState.dmgReduceHits || 0) + Number(eff.dmgReduceHits);
    appliedParts.push(`-${Math.round(Number(eff.dmgReducePct) * 100)}% ST nhận`);
    if (typeof UI_FX !== "undefined") UI_FX.pop("player", `Hộ Đạo -${Math.round(Number(eff.dmgReducePct) * 100)}%`, "shield");
  }
  if (eff.worldDecayReduce && typeof WORLD_DECAY !== "undefined") {
    const beforeD = WORLD_DECAY.getDecay();
    const afterD = Math.max(0, Math.round((beforeD - Number(eff.worldDecayReduce)) * 10) / 10);
    WORLD_DECAY.setDecay(afterD);
    appliedParts.push(`Suy Tàn -${Math.round((beforeD - afterD) * 10) / 10}%`);
    addLog(`[Tịnh Thế] Thanh tẩy Suy Tàn Thế Giới: ${beforeD}% → ${afterD}%.`);
  }
  if (eff.summonWeather && typeof WEATHER_SYSTEM !== "undefined") {
    WEATHER_SYSTEM.setWeather(gameState, eff.summonWeather, eff.weatherTurns || 6, addLog, item.name);
    appliedParts.push(`Triệu hồi ${eff.summonWeather}`);
  }
  if (eff.mut) {
    const rawMut = eff.mut < 0 ? Math.round(eff.mut * cleanseMult * pillMult) : eff.mut;
    const scaledMut =
      rawMut > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rawMut)
        : rawMut;
    gameState.mutTaint += scaledMut;
    appliedParts.push(`${scaledMut > 0 ? "+" : ""}${scaledMut} Dị Hóa`);
  }

  if (item.isGhostSm) {
    applyGhostSmStreak(eff.ghost || 10);
  } else {
    const rawGhost = (eff.ghost || 0) < 0 ? Math.round(eff.ghost * cleanseMult * pillMult) : eff.ghost || 0;
    const gDelta =
      rawGhost > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, rawGhost)
        : rawGhost;
    if (gDelta !== 0) {
      gameState.ghostTaint += gDelta;
      appliedParts.push(`${gDelta > 0 ? "+" : ""}${gDelta} Quỷ Hóa`);
    }
    gameState.lastActionWasGhostSm = false;
    gameState.ghostSmStreakTurns = 0;
  }

  if (isConsumable && !isSparringNow && typeof FLAMES_SYSTEM !== "undefined" && typeof FLAMES_SYSTEM.consumePillFlameMark === "function") {
    FLAMES_SYSTEM.consumePillFlameMark(itemId, gameState, addLog);
  }

  const allSummary = [...appliedParts, ...(pillMeta.notes || [])].filter(Boolean);
  const effectSummaryStr = allSummary.length ? ` → Hiệu lực: ${allSummary.join(" • ")}` : "";
  addLog(`Sử dụng [${item.name}]${effectSummaryStr}${isConsumable ? " (đã tiêu hao)" : ""}.`);
  if (isConsumable && allSummary.length && typeof triggerGameFeedback === "function") {
    triggerGameFeedback("loot", `${item.name}: ${allSummary.slice(0, 3).join(" • ")}`);
  }
  if (syncAndCheckDeath()) return;
  foeRetaliate();

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function performNormalAttack() {
  if (gameState.isDead) return;
  if (!gameState.currentFoe) {
    addLog("Chưa có mục tiêu để Đánh Thường.");
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const str = typeof getEffectiveAttr === "function" ? getEffectiveAttr("sucManh", gameState) : Number(gameState.attrs?.sucManh || 0);
  const body = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", gameState) : Number(gameState.attrs?.canCot || 0);
  const sStr = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(str) : str;
  const sBody = typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(body) : body;
  const baseDmg = 14 + Math.round(sStr * 0.75 + sBody * 0.35);
  const outMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, false)
      : 1;
  const dmg = scalePlayerDamage(Math.max(5, Math.round(baseDmg * outMult)));

  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  damageCurrentFoe(dmg);
  if (!gameState.isDead && gameState.currentFoe && Number(gameState.currentFoe.hp || 0) > 0 && typeof ATTR_SYSTEM !== "undefined") {
    const combo = ATTR_SYSTEM.rollCombo(gameState);
    if (combo.triggered) {
      const comboDmg = Math.max(3, Math.round(dmg * combo.ratio));
      damageCurrentFoe(comboDmg, { isCombo: true, allowCrit: true });
    }
  }
  if (gameState.branchId === "quy-tu") {
    gainBranchResource("quy-tu", getBranchReworkRules("minhHon").normalAttackGain);
  } else if (gameState.branchId === "luyen-the") {
    gainBranchResource("luyen-the", getBranchReworkRules("huyetKhi").normalAttackGain);
  }
  addLuyenKhiFlow(getLuyenKhiSignatureRules().normalAttackGain, gameState);
  if (gameState.branchId === "kiem-tu" && typeof isBranchResourceUnlocked === "function" && isBranchResourceUnlocked(gameState) && gameState.currentFoe && Number(gameState.currentFoe.hp || 0) > 0) {
    const kiemKhiMax = Number(getBranchResourceConfig("kiem-tu")?.max) || 100;
    const previousKiemKhi = clamp(Number(gameState.kiemKhi) || 0, 0, kiemKhiMax);
    const linhResExtra = typeof ATTR_SYSTEM !== "undefined" ? Number(ATTR_SYSTEM.getDerived(gameState).branchResBonus || 0) : 0;
    const kiemKhiGain = 12 + getEquippedCombatEffects(gameState).kiemKhiGain + linhResExtra;
    gameState.kiemKhi = Math.min(kiemKhiMax, previousKiemKhi + kiemKhiGain);
    const gained = gameState.kiemKhi - previousKiemKhi;
    if (gained > 0) addLog(`Đánh Thường tích lũy +${gained} Kiếm Khí (${gameState.kiemKhi}/100).`);
  }
  applyTurnEquipmentEffects(gameState, { usedAttackTurn: true });
  if (syncAndCheckDeath()) return;
  foeRetaliate();

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  syncTaintThresholds();
}

function spawnFoeForCurrentRealm(forceOverleveled = false) {
  const realm = getCurrentRealm();
  const floor = Number(realm.floor || 1);
  const zone = (typeof getCurrentMapZone === "function" && getCurrentMapZone(gameState)) || {};
  const combat = getCombatRules();
  const hasFloorSpawnTable =
    typeof DIFFICULTY_CONFIG !== "undefined" &&
    typeof DIFFICULTY_CONFIG.getFloorSpawnRates === "function" &&
    Boolean(DIFFICULTY_CONFIG.getFloorSpawnRates(floor));
  const minOverFloor = Number(combat.overleveledMinFloor || 2);
  const luckVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", gameState) : Number(gameState.attrs?.mayMan || 10);
  const overChanceCap =
    (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.overChanceCap)) || 0.35;
  const overChance =
    !hasFloorSpawnTable && floor >= minOverFloor
      ? Math.min(
          overChanceCap,
          Number(combat.overleveledBaseChance || 0.04) +
            luckVal * Number(combat.overleveledPerLuck || 0.0015)
        )
      : 0;
  const isOverleveled = (forceOverleveled && floor >= minOverFloor) || (!hasFloorSpawnTable && Math.random() < overChance);
  const buildScaledFoe = (pick) => {
    const branch = getCurrentBranch();
    const baseAttrs = gameState.baseAttrsSnapshot && Object.keys(gameState.baseAttrsSnapshot).length
      ? gameState.baseAttrsSnapshot
      : branch.baseAttrs || {};
    const getBaseAttr = (key) => {
      let value = Number(baseAttrs[key] || 0) +
        Number(gameState.allocatedAttrs?.[key] || 0) *
          (typeof getAttrStepValue === "function" ? getAttrStepValue(key) : 1);
      if (gameState.hasRolledTrait && gameState.innateTrait) {
        if (key === "canCot" && gameState.innateTrait.id === "cuong-trang") value += 2;
        if (key === "khiHuyet" && gameState.innateTrait.id === "cuong-trang") value += 10;
      }
      return value;
    };
    const baseDamage = 14 + Math.round(getBaseAttr("sucManh") * 0.75 + getBaseAttr("canCot") * 0.35);
    const baseHp = Math.max(50, getBaseAttr("khiHuyet"));
    const adjustment = combat.dynamicAdjustment || {};
    const expectedDamage = Number(adjustment.expectedDamage?.[floor - 1] || adjustment.expectedDamage?.at(-1) || 459);
    const expectedHp = Number(adjustment.expectedHpBase || 203) + Number(adjustment.expectedHpPerFloor || 177) * (floor - 1);
    const softClamp = typeof ATTR_SYSTEM !== "undefined" ? ATTR_SYSTEM.config.dynamicAdjustClamp : { min: 0.92, max: 1.08 };
    const foeMult = adjustment.enabled
      ? clamp(
          Math.sqrt((baseDamage * baseHp) / Math.max(1, expectedDamage * expectedHp)),
          softClamp.min,
          softClamp.max
        )
      : 1;
    const power = Number(zone.foePower || 1);
    const worldMult = typeof WORLD_DECAY !== "undefined" ? WORLD_DECAY.getFoeMultipliers(gameState) : { hp: 1, atk: 1 };
    const hpScale = (1 + (floor - 1) * Number(combat.hpScalePerFloor || 0.5)) * power * foeMult * worldMult.hp;
    const atkScale = (1 + (floor - 1) * Number(combat.atkScalePerFloor || 0.2)) * power * foeMult * worldMult.atk;
    const growth = Math.pow(GAME_DATA.balance.killXpGrowthPerFloor, floor - 1);
    const built = {
      ...pick,
      floor: isOverleveled ? Math.min(9, floor + 1) : floor,
      origin: pick.origin || zone.origin || zone.name || "Hư Võng Chi Địa",
      maxHp: Math.max(10, Math.round(pick.hp * hpScale)),
      hp: Math.max(10, Math.round(pick.hp * hpScale)),
      atk: Math.max(3, Math.round(pick.atk * atkScale)),
      xp: Math.max(1, Math.round((pick.xp / getMonsterXpWeightMean()) * GAME_DATA.balance.baseKillXp * growth))
    };
    if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.scaleFoeForDifficulty === "function") {
      return DIFFICULTY_SYSTEM.scaleFoeForDifficulty(built, gameState);
    }
    return built;
  };

  if (isOverleveled) {
    const overPool = getMonsterPool(true).filter((f) => {
      const minF = Number(f.minFloor || 1);
      const inZone = !Array.isArray(f.zones) || f.zones.length === 0 || !zone.id || f.zones.includes(zone.id);
      return minF <= floor && inZone;
    });
    const fallbackOverPool = overPool.length > 0 ? overPool : getMonsterPool(true).filter((f) => Number(f.minFloor || 1) <= floor);
    const pick = fallbackOverPool[Math.floor(Math.random() * fallbackOverPool.length)];
    if (pick) {
      gameState.currentFoe = buildScaledFoe(pick);
      gameState.hienTeStance = 0;
      addLog(`PHÚ QUÝ HIỂM TRUNG CẦU! Chạm trán ${pick.name} vượt cấp • Nguồn: ${gameState.currentFoe.origin} — phần thưởng lớn nhưng sát khí ngập trời!`);
      if (typeof ATTR_SYSTEM !== "undefined") ATTR_SYSTEM.onBattleStart(gameState, addLog);
      if (typeof triggerGameFeedback === "function") {
        triggerGameFeedback("boss", `Chạm trán vượt cấp: ${pick.name}`);
      }
      if (typeof FOE_ART !== "undefined" && typeof FOE_ART.triggerVfx === "function") {
        FOE_ART.triggerVfx("boss-enter");
      }
      if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
        MUSIC_PLAYER.syncCombatBgm(gameState);
      }
      return true;
    }
  }

  const allFoes = getMonsterPool(false);
  const zoneMatches = allFoes.filter((f) => {
    const minF = Number(f.minFloor || 1);
    const maxF = Number(f.maxFloor || 99);
    const inZone = !Array.isArray(f.zones) || f.zones.length === 0 || !zone.id || f.zones.includes(zone.id);
    return inZone && floor >= minF && floor <= maxF;
  });
  const floorMatches =
    zoneMatches.length > 0
      ? zoneMatches
      : allFoes.filter((f) => floor >= Number(f.minFloor || 1) && floor <= Number(f.maxFloor || 99));
  const pool = floorMatches.length > 0 ? floorMatches : allFoes;
  const basePick = pool[Math.floor(Math.random() * pool.length)];
  if (!basePick) return false;

  let pick = basePick;
  if (
    hasFloorSpawnTable &&
    typeof DIFFICULTY_SYSTEM !== "undefined" &&
    typeof DIFFICULTY_SYSTEM.rollFloorFoeTier === "function" &&
    typeof DIFFICULTY_SYSTEM.applyFloorTierVariant === "function"
  ) {
    const rolled = DIFFICULTY_SYSTEM.rollFloorFoeTier(floor, gameState);
    if (rolled && rolled.tier) {
      pick = DIFFICULTY_SYSTEM.applyFloorTierVariant(basePick, rolled.tier, floor) || basePick;
    }
  }

  gameState.currentFoe = buildScaledFoe(pick);
  gameState.hienTeStance = 0;
  addLog(`Gặp ${gameState.currentFoe.kind}: ${gameState.currentFoe.name} • Nguồn: ${gameState.currentFoe.origin} (${gameState.currentFoe.hp} HP).`);
  if (typeof ATTR_SYSTEM !== "undefined") ATTR_SYSTEM.onBattleStart(gameState, addLog);
  const foeKind = String(gameState.currentFoe.kind || "");
  const isBoss =
    Boolean(gameState.currentFoe.isHiddenBoss) ||
    foeKind === "Boss" ||
    foeKind.includes("Boss Ẩn") ||
    foeKind.includes("Vượt Cấp");
  if (typeof triggerGameFeedback === "function") {
    triggerGameFeedback(isBoss ? "boss" : "encounter", `Gặp ${gameState.currentFoe.kind}: ${gameState.currentFoe.name}`);
  }
  if (isBoss && typeof FOE_ART !== "undefined" && typeof FOE_ART.triggerVfx === "function") {
    FOE_ART.triggerVfx("boss-enter");
  }
  if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
    MUSIC_PLAYER.syncCombatBgm(gameState);
  }
  return true;
}

function createStageEntryScenario(zone) {
  const introText =
    (typeof EVENT_DATA !== "undefined" && EVENT_DATA.zoneIntros && EVENT_DATA.zoneIntros[zone.id]) ||
    "Sương mù hư võng cuộn trào trước mặt. Ngươi chọn thẳng tiến sâu vào ải hay dừng lại nhìn quanh dò xét?";
  const tr = typeof getZoneTrait === "function" ? getZoneTrait(zone, gameState) : null;
  const traitNote = tr ? ` [Địa mạch: ${tr.name} — ${tr.summary}]` : "";

  return {
    id: `entry-${zone.id || "zone"}`,
    step: 0,
    title: `Bước Chân Vào ${zone.name}`,
    desc: `${introText}${traitNote}`,
    options: [
      { label: "Đi tiếp", type: "advance", nextStep: 1 },
      { label: "Nhìn quanh", type: "scout", nextStep: 1 }
    ]
  };
}

function triggerTranhHonMinigame(reasonLabel = "Biến cố hư võng") {
  if (gameState.isDead) return false;
  const mg = typeof EVENT_DATA !== "undefined" && EVENT_DATA.minigame;
  if (!mg || !Array.isArray(mg.choices)) return false;
  gameState.activeMinigame = {
    id: mg.id,
    title: mg.title,
    desc: `${mg.desc} (${reasonLabel})`,
    choices: mg.choices
  };
  addLog(`Kích hoạt [${mg.title}] — hãy chọn 1 trong 3 cửa trước khi hành động tiếp.`);
  return true;
}

function createNguyenAnhChoiceDialog() {
  const chance = getNguyenAnhAbsorbChance(gameState.mutTaint);
  const chancePct = Number((chance * 100).toFixed(2)).toString();
  const locked = chance <= 0;
  return {
    id: "nguyen-anh-choice",
    kind: "nguyen_anh_choice",
    title: "Ngã Rẽ Nguyên Anh",
    desc: `Dị Hóa hiện tại: ${Number(gameState.mutTaint || 0)}. Cơ hội hấp thu thành công: ${chancePct}%. Thất bại đồng nghĩa banh xác làm lại từ đầu.${locked ? " ⚠ Dị Hóa chưa đủ: hấp thu lúc này là chết chắc, nên không thể thử." : ""}`,
    choices: [
      { id: "nguyen-anh-continue", label: "Tu tiếp", hint: "Tiếp tục con đường Luyện Khí, không thay đổi gì." },
      {
        id: "nguyen-anh-absorb",
        label: locked ? "Thử hấp thu SM của Dị Hóa (khóa: tỉ lệ 0%)" : "Thử hấp thu SM của Dị Hóa",
        hint: locked ? "Cần Dị Hóa đạt ngưỡng tối thiểu mới có cơ hội." : "Tỷ lệ thành công theo Dị Hóa hiện tại; thất bại sẽ tử vong.",
        locked
      }
    ]
  };
}

function chooseMinigameOption(choiceId) {
  if (gameState.isDead || !gameState.activeMinigame) return;
  if (gameState.nguyenAnhChoice === "pending" && gameState.activeMinigame.kind === "nguyen_anh_choice") {
    if (choiceId === "nguyen-anh-continue") {
      gameState.nguyenAnhChoice = "continue";
      gameState.activeMinigame = null;
      addLog("Nguyên Anh đã định: tiếp tục tu luyện, không hấp thu Dị Hóa.");
    } else if (choiceId === "nguyen-anh-absorb") {
      const chance = getNguyenAnhAbsorbChance(gameState.mutTaint);
      if (chance <= 0) {
        addLog("Dị Hóa chưa đủ để hấp thu — tỉ lệ 0%, không thể thử.");
        return;
      }
      const roll = Math.random();
      if (roll < chance) {
        gameState.nguyenAnhChoice = "absorb";
        gameState.activeMinigame = null;
        addLog(`Hấp thu Dị Hóa thành công (${Number((chance * 100).toFixed(2))}%) — từ nay có thể vận dụng Đạo Quỷ.`);
      } else {
        killPlayer("Hấp thu SM của Dị Hóa thất bại tại ngã rẽ Nguyên Anh — banh xác, làm lại từ đầu.");
        return;
      }
    } else {
      return;
    }
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }
  if (
    (gameState.activeMinigame.kind === "leyline_scout" || gameState.activeMinigame.kind === "mutation_suppression") &&
    typeof resolveMapMinigameChoice === "function"
  ) {
    resolveMapMinigameChoice(choiceId, gameState, addLog);
    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, choiceId === "extract-essence" || choiceId === "resonance-risk", addLog);
    }
    syncTaintThresholds();
    return;
  }
  gameState.activeMinigame = null;

  if (choiceId === "guard-mind") {
    gameState.sanity += 12;
    gameState.ghostTaint -= 5;
    gameState.xp += 12;
    gameState.lastActionWasGhostSm = false;
    gameState.ghostSmStreakTurns = 0;
    addLog("[Minigame Trấn Hồn] Giữ tâm định thần: +12 Minh Tâm, -5 Quỷ Hóa, +12 Tu Vi.");
  } else if (choiceId === "borrow-ghost") {
    const gGain =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, 10)
        : 10;
    const mGain =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, 6)
        : 6;
    gameState.xp += 32;
    gameState.ghostTaint += gGain;
    gameState.mutTaint += mGain;
    gameState.sanity -= 8;
    gameState.exposedToSpiritOrGhost = true;
    addLog(`[Minigame Phá Cấm] Mượn quỷ lực cưỡng phá: +32 Tu Vi, +${gGain} Quỷ Hóa, +${mGain} Dị Hóa, -8 Minh Tâm.`);
    if (typeof rollLootFromFoe === "function" && Math.random() < 0.55) {
      rollLootFromFoe({ name: "Cấm Chế Cổ Điện", kind: "Tu Sĩ" }, gameState, addLog);
    }
  } else {
    gameState.xp += 6;
    gameState.sanity -= 4;
    gameState.lastActionWasGhostSm = false;
    gameState.ghostSmStreakTurns = 0;
    addLog("[Minigame Rút Lui] Rút thần bảo toàn: +6 Tu Vi, -4 Minh Tâm, tránh tăng ô nhiễm.");
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, choiceId === "borrow-ghost", addLog);
  }
  syncTaintThresholds();
}

function exploreStage() {
  if (gameState.isDead) return;
  const zones = getZones();
  const previousZoneIndex = Number(gameState.zoneIndex || 0);
  const idx = Math.max(0, Math.min(zones.length - 1, Number(gameState.zoneIndex || 0)));
  gameState.zoneIndex = idx;
  if (idx !== previousZoneIndex) {
    resetBranchResources(gameState);
    clearDaoGuiTemporaryState(gameState);
  }
  const zone = zones[idx] || { id: "vong-the-bien-gioi", name: "Vọng Thê Biên Giới", minFloor: 1 };

  if (typeof canEnterMapZone === "function" && !canEnterMapZone(zone, gameState)) {
    const floor = typeof getCurrentRealm === "function" ? getCurrentRealm().floor : 1;
    addLog(`Khu vực ${zone.name} yêu cầu Tầng ${zone.minFloor} (hiện tại Tầng ${floor}).`);
    return;
  }

  if (gameState.activeMinigame) {
    addLog("Đang ở lượt [Trấn Hồn / Phá Cấm Tức Thời] — hãy chọn 1 trong 3 phương án trước.");
    return;
  }

  if (gameState.currentFoe) {
    addLog(`Đang giao chiến với ${gameState.currentFoe.name} — hãy hạ gục trước khi đi tiếp.`);
    syncTaintThresholds();
    return;
  }

  if (gameState.activeScenario) {
    addLog(`Đang ở bước "${gameState.activeScenario.title}" — hãy chọn một phương án trước.`);
    syncTaintThresholds();
    return;
  }

  const floor = Number(getCurrentRealm().floor || 1);
  const canFindDaoguiScripture =
    gameState.branchId === "luyen-khi" &&
    gameState.nguyenAnhChoice === "absorb" &&
    floor >= DAOGUI_CONFIG.altar.minFloor &&
    Number(gameState.mutTaint || 0) > DAOGUI_CONFIG.altar.minMutTaint &&
    !isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.scripture, gameState);
  if (typeof NGU_QUY_SYSTEM !== "undefined" && NGU_QUY_SYSTEM.maybeTriggerEncounter(gameState, addLog)) {
    syncTaintThresholds();
    return;
  } else if (canFindDaoguiScripture && Math.random() < DAOGUI_CONFIG.altar.chance) {
    gameState.activeScenario = createDaoguiAltarScenario();
    addLog("Phát hiện Tế Đàn Huyết Nhục cùng một tà điển cổ.");
  } else if (!gameState.leylineScoutDoneForEntry && typeof createLeylineScoutMinigame === "function") {
    gameState.activeMinigame = createLeylineScoutMinigame(zone, gameState);
    addLog(`[Thăm Dò Địa Mạch] Mở màn tại ${zone.name} — chọn 1 trong 3 hướng trước khi tiến vào ải.`);
  } else {
    gameState.activeScenario = createStageEntryScenario(zone);
    addLog(`Tiến vào khu vực ${zone.name} — đứng trước hai lựa chọn: Đi tiếp hoặc Nhìn quanh.`);
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  if (!gameState.isDead && typeof syncZoneMutationState === "function") {
    syncZoneMutationState(gameState, addLog);
  }
  if (!gameState.isDead && typeof WORLD_DECAY !== "undefined") {
    WORLD_DECAY.onExploreTick(gameState, addLog);
  }
  if (!gameState.isDead && typeof WEATHER_SYSTEM !== "undefined") {
    WEATHER_SYSTEM.tickTurn(gameState, addLog);
  }
  if (!gameState.isDead && typeof NPC_SHOP !== "undefined" && typeof NPC_SHOP.onExploreTick === "function") {
    NPC_SHOP.onExploreTick(gameState, addLog);
  }
  syncTaintThresholds();
}

function chooseScenarioOption(optionIndex) {
  if (gameState.isDead) return;
  if (gameState.nguyenAnhChoice === "pending") return;
  const scenarios = getScenarios();
  const scenario = gameState.activeScenario;
  if (!scenario) return;
  const opt = scenario.options[optionIndex];
  if (!opt) return;

  if (scenario.kind === "dark-encounter-v28" && typeof CONTENT_PACK_V28 !== "undefined") {
    CONTENT_PACK_V28.resolveDarkEncounter(scenario, opt, gameState, addLog);
    gameState.activeScenario = null;
    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
    }
    syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  if (scenario.kind === "dark-encounter" && typeof CONTENT_PACK_V23 !== "undefined") {
    CONTENT_PACK_V23.resolveDarkEncounter(scenario, opt, gameState, addLog);
    gameState.activeScenario = null;
    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
    }
    syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  if (scenario.kind === "daogui-altar") {
    const scripture = getEquipmentById(DAOGUI_CONFIG.itemIds.scripture);
    if (
      opt.action === "take" &&
      isItemAllowedForBranch(scripture, gameState) &&
      !isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.scripture, gameState)
    ) {
      gameState.inventory.push(DAOGUI_CONFIG.itemIds.scripture);
      addLog("Đã nhặt tà điển từ Tế Đàn Huyết Nhục.");
    } else {
      addLog("Ngươi bỏ qua tế đàn, không chạm vào tà điển.");
    }
    gameState.activeScenario = null;
    tickDevourTurn();
    syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  if (scenario.kind === "quy-di-rule-choice") {
    const def = typeof getQuyDiDef === "function" ? getQuyDiDef(scenario.quyDiId) : null;
    const resolveRule = () => {
      gameState.activeScenario = null;
      if (def && typeof NGU_QUY_SYSTEM !== "undefined") {
        NGU_QUY_SYSTEM.resolveRuleChoice(gameState, def, Boolean(opt.correct), addLog);
      }
      syncTaintThresholds();
      if (typeof saveGameState === "function") saveGameState(gameState);
    };
    // Quỷ có hiệu ứng riêng: chiếu cảnh đoán sai / đoán đúng ~3 giây (chặn thao tác) rồi mới xử lý kết quả.
    if (def && def.hasFx && typeof QUY_NHAN_OVERLAY !== "undefined" && typeof QUY_NHAN_OVERLAY.playResult === "function") {
      if (QUY_NHAN_OVERLAY.busy) return;
      QUY_NHAN_OVERLAY.playResult(Boolean(opt.correct), () => {
        if (gameState.isDead || gameState.activeScenario !== scenario) return;
        resolveRule();
        if (typeof render === "function") render();
      });
      return;
    }
    resolveRule();
    return;
  }

  if (scenario.kind === "daogui-sword-offer") {
    if (opt.action === "take" && !isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.sword, gameState)) {
      gameState.xuongSongPenalty = {
        hpPct: DAOGUI_CONFIG.sword.permanentHpPenalty,
        msPct: DAOGUI_CONFIG.sword.permanentSanityPenalty
      };
      gameState.inventory.push(DAOGUI_CONFIG.itemIds.sword);
      if (typeof applyEquipmentStatsAndSync === "function") applyEquipmentStatsAndSync(gameState, true);
      addLog(`Đã rút xương sống rèn kiếm; mất vĩnh viễn ${Math.round(DAOGUI_CONFIG.sword.permanentHpPenalty * 100)}% máu tối đa và ${Math.round(DAOGUI_CONFIG.sword.permanentSanityPenalty * 100)}% Minh Tâm tối đa, có thể bù bằng điểm thuộc tính.`);
    } else {
      addLog("Ngươi từ chối rút xương sống, giữ nguyên căn cơ.");
    }
    gameState.activeScenario = null;
    syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const triVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("triTue", gameState) : Number(gameState.attrs.triTue || 0);
  const linhVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("linhLuc", gameState) : Number(gameState.attrs.linhLuc || 0);
  const tocVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("tocDo", gameState) : Number(gameState.attrs.tocDo || 0);
  const luckVal = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", gameState) : Number(gameState.attrs.mayMan || 0);

  if (scenario.step === 0) {
    if (opt.type === "scout") {
      const scoutRoll = Math.random() + (triVal + linhVal + luckVal) * 0.01;
      gameState.xp += 8;
      if (scoutRoll >= 0.72) {
        addLog("Nhìn quanh kỹ lưỡng, ngươi phát hiện dư linh tích tụ (+8 Tu Vi) và nắm bắt trước động tĩnh.");
        gameState.activeScenario = null;
        if (typeof clearStageTurnBuffs === "function") {
          clearStageTurnBuffs(gameState, addLog, "hoàn tất dò xét lượt ải");
        }
      } else if (scoutRoll >= 0.42) {
        const darkPick = Math.random() < 0.55
          ? ((typeof CONTENT_PACK_V28 !== "undefined" && Math.random() < 0.55 && CONTENT_PACK_V28.pickDarkEncounter(gameState)) ||
             (typeof CONTENT_PACK_V23 !== "undefined" ? CONTENT_PACK_V23.pickDarkEncounter(gameState) : null))
          : null;
        if (darkPick) {
          gameState.activeScenario = darkPick;
          addLog(`Nhìn quanh dò xét sương mù (+8 Tu Vi), ngươi bắt gặp ${darkPick.title}.`);
        } else {
          const step1List = scenarios.filter((s) => s.step === 1);
          const pool = step1List.length > 0 ? step1List : scenarios;
          gameState.activeScenario = pool[Math.floor(Math.random() * pool.length)] || null;
          addLog("Nhìn quanh dò xét sương mù (+8 Tu Vi), ngươi lần ra manh mối một biến cố phía trước.");
        }
      } else {
        addLog("Nhìn quanh chưa kịp thu mình thì sát khí đã áp sát (+8 Tu Vi)!");
        gameState.activeScenario = null;
        spawnFoeForCurrentRealm(false);
      }
    } else {
      if (Math.random() < 0.55 || scenarios.length === 0) {
        gameState.activeScenario = null;
        addLog("Quyết đoán đi tiếp tiến sâu vào vùng sương...");
        spawnFoeForCurrentRealm(false);
      } else {
        const darkPick = Math.random() < 0.5
          ? ((typeof CONTENT_PACK_V28 !== "undefined" && Math.random() < 0.55 && CONTENT_PACK_V28.pickDarkEncounter(gameState)) ||
             (typeof CONTENT_PACK_V23 !== "undefined" ? CONTENT_PACK_V23.pickDarkEncounter(gameState) : null))
          : null;
        if (darkPick) {
          gameState.activeScenario = darkPick;
          addLog(`Đi tiếp vào sâu, trước mặt hiện ra ${darkPick.title}!`);
        } else {
          const step1List = scenarios.filter((s) => s.step === 1);
          const pool = step1List.length > 0 ? step1List : scenarios;
          gameState.activeScenario = pool[Math.floor(Math.random() * pool.length)] || null;
          addLog("Đi tiếp vào sâu, một biến cố bất ngờ ập tới trước mặt.");
        }
      }
    }

    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
    }
    syncTaintThresholds();
    return;
  }

  if (opt.type === "fight" && !opt.isFinale && spawnFoeForCurrentRealm(false)) {
    gameState.activeScenario = null;
    addLog(`"${opt.label}" — trận chiến nổ ra, không thể tránh!`);
    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
    }
    syncTaintThresholds();
    return;
  }

  const logicScore = triVal + linhVal + tocVal + luckVal;
  const roll = Math.random() + logicScore * 0.008;

  if (opt.type === "eldritch") {
    const gOpt =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, 12)
        : 12;
    const mOpt =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(gameState, 10)
        : 10;
    gameState.exposedToSpiritOrGhost = true;
    gameState.ghostTaint += gOpt;
    gameState.mutTaint += mOpt;
    gameState.sanity -= 10;
  }

  if (opt.isFinale) {
    if (roll < 0.42) {
      if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
        ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(
          gameState,
          `Thất bại thảm khốc tại "${opt.label}" — cái chết bất thình lình giáng xuống`,
          addLog
        );
      } else {
        killPlayer(`Lựa chọn "${opt.label}" thất bại thảm khốc — cái chết bất thình lình giáng xuống!`);
      }
    } else {
      const bonusXp = opt.type === "eldritch" ? 65 : 45;
      gameState.xp += bonusXp;
      gameState.sanity += 8;
      addLog(`Vượt qua ngã rẽ sinh tử "${opt.label}", đoạt phần thưởng +${bonusXp} Tu Vi!`);
    }
    gameState.activeScenario = null;
    if (!gameState.isDead && !gameState.currentFoe && !gameState.activeMinigame && typeof clearStageTurnBuffs === "function") {
      clearStageTurnBuffs(gameState, addLog, "kết thúc ngã rẽ lượt ải");
    }
  } else {
    if (roll < 0.35) {
      const rawLoss = 16;
      if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
        safeApplyIncomingDamage(rawLoss, `Biến cố ${opt.label}`);
      } else {
        gameState.hp -= rawLoss;
      }
      gameState.sanity -= 10;
      addLog(`"${opt.label}" gặp biến cố hóc búa: mất Khí Huyết, -10 Minh Tâm.`);
    } else {
      gameState.xp += 14;
      addLog(`"${opt.label}" suôn sẻ hơn dự kiến (+14 Tu Vi), tiến sâu hơn.`);
    }

    const nextScenario = scenarios.find((s) => s.step === opt.nextStep) || null;
    gameState.activeScenario = nextScenario;

    if (!gameState.isDead && (opt.nextStep === 3 || Number(gameState.sanity || 0) <= 35)) {
      triggerTranhHonMinigame(`Ngã rẽ "${opt.label}"`);
    } else if (
      !gameState.isDead &&
      !gameState.activeScenario &&
      !gameState.currentFoe &&
      !gameState.activeMinigame &&
      typeof clearStageTurnBuffs === "function"
    ) {
      clearStageTurnBuffs(gameState, addLog, "hoàn tất lượt ải");
    }
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, opt.type === "eldritch", addLog);
  }
  syncTaintThresholds();
}
