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
  if (gameState.logs.length > 40) {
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
  addLog("Đã làm lại từ đầu — chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng để nhập đạo.");
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
}

function syncTaintThresholds() {
  gameState.ghostTaint = clamp(gameState.ghostTaint, 0, 100);
  gameState.mutTaint = clamp(gameState.mutTaint, 0, 100);
  gameState.hp = clamp(gameState.hp, 0, gameState.maxHp);
  gameState.sanity = clamp(gameState.sanity, 0, gameState.maxSanity);
  gameState.branchCore = clamp(gameState.branchCore, 0, gameState.branchMaxCore);

  if (gameState.isDead) {
    gameState.hp = 0;
    if (typeof saveGameState === "function") {
      saveGameState(gameState);
    }
    return;
  }

  if (gameState.ghostTaint >= 75 && gameState.sanity <= 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(
      gameState,
      "Quỷ Hóa 75–100 lấn át thần thức — phản phệ tất tử",
      addLog
    );
    return;
  }

  if (gameState.hp <= 0 || gameState.sanity <= 0) {
    const foeName = gameState.currentFoe && gameState.currentFoe.name ? ` (${gameState.currentFoe.name})` : "";
    const deathCause = gameState.hp <= 0
      ? `Khí huyết cạn kiệt${foeName} — thân đạo sụp đổ`
      : `Minh tâm suy sụp${foeName} — thần trí tan rã`;
    if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.triggerFatalOutcome === "function") {
      ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(gameState, deathCause, addLog);
      return;
    }
    gameState.hp = 0;
    gameState.isDead = true;
    gameState.deathReason = deathCause;
    gameState.currentFoe = null;
    gameState.activeScenario = null;
    addLog(`TỬ VONG: ${deathCause} — Đạo đồ đứt đoạn, hãy bấm Làm Lại Từ Đầu để hồi sinh.`);
    if (typeof saveGameState === "function") {
      saveGameState(gameState);
    }
    return;
  }

  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
}

function getAttrStepValue(key) {
  if (key === "khiHuyet") return 10;
  if (key === "minhTam") return 5;
  return 1;
}

function applyInnateTraitBonus(state, trait) {
  if (!state || !trait) return;
  if (trait.id === "thien-sinh-quy-di") {
    state.ghostTaint += 8;
    state.exposedToSpiritOrGhost = true;
  } else if (trait.id === "quy-bi-o-nhiem") {
    state.ghostTaint += 6;
    state.mutTaint += 8;
    state.exposedToSpiritOrGhost = true;
  } else if (trait.id === "may-man") {
    state.attrs.mayMan += 2;
  } else if (trait.id === "thong-minh") {
    state.attrs.triTue += 2;
  } else if (trait.id === "cuong-trang") {
    state.attrs.canCot += 2;
    state.attrs.khiHuyet += 10;
    state.maxHp += 10;
    state.hp = state.maxHp;
  } else if (trait.id === "dan-linh") {
    state.attrs.linhLuc += 2;
  }
}

function rebuildAttributesForCurrentBranch(branch) {
  const base = branch.baseAttrs || {};
  const allocated = gameState.allocatedAttrs || {};
  const nextAttrs = { ...base };

  Object.keys(nextAttrs).forEach((key) => {
    const extraPoints = Number(allocated[key] || 0);
    nextAttrs[key] = Number(nextAttrs[key] || 0) + extraPoints * getAttrStepValue(key);
  });

  gameState.attrs = nextAttrs;
  gameState.maxHp = Number(nextAttrs.khiHuyet || 100);
  gameState.hp = gameState.maxHp;
  gameState.maxSanity = Number(nextAttrs.minhTam || 100);
  gameState.sanity = gameState.maxSanity;

  if (gameState.hasRolledTrait && gameState.innateTrait) {
    applyInnateTraitBonus(gameState, gameState.innateTrait);
  }
}

function selectBranch(branchId) {
  const branches = (typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || [];
  const branch = branches.find((b) => b.id === branchId);
  if (!branch) return;

  const specialRoot =
    gameState.hasRolledRoot && gameState.root && Array.isArray(GAME_DATA.specialRoots)
      ? GAME_DATA.specialRoots.find((r) => r.name === gameState.root.name)
      : null;

  gameState.branchId = branch.id;
  gameState.realmIndex = 0;
  gameState.branchMaxCore = branch.maxCore;
  gameState.branchCore = branch.maxCore;
  gameState.ghostTaint = specialRoot ? specialRoot.ghostDelta || 0 : 0;
  gameState.mutTaint = specialRoot ? specialRoot.mutDelta || 0 : 0;

  rebuildAttributesForCurrentBranch(branch);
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
  if (key === "ghostTaint" || key === "mutTaint") return;
  if (!(key in gameState.attrs)) return;

  if (!gameState.allocatedAttrs || typeof gameState.allocatedAttrs !== "object") {
    gameState.allocatedAttrs = {};
  }
  const currentAlloc = Number(gameState.allocatedAttrs[key] || 0);
  const step = getAttrStepValue(key);

  if (delta > 0 && gameState.freeAttrPoints > 0) {
    gameState.allocatedAttrs[key] = currentAlloc + 1;
    gameState.attrs[key] += step;
    gameState.freeAttrPoints -= 1;
    if (key === "khiHuyet") {
      gameState.maxHp += step;
      gameState.hp += step;
    } else if (key === "minhTam") {
      gameState.maxSanity += step;
      gameState.sanity += step;
    }
  } else if (delta < 0 && currentAlloc > 0) {
    gameState.allocatedAttrs[key] = currentAlloc - 1;
    gameState.attrs[key] -= step;
    gameState.freeAttrPoints += 1;
    if (key === "khiHuyet") {
      gameState.maxHp = Math.max(50, gameState.maxHp - step);
      gameState.hp = Math.min(gameState.hp, gameState.maxHp);
    } else if (key === "minhTam") {
      gameState.maxSanity = Math.max(50, gameState.maxSanity - step);
      gameState.sanity = Math.min(gameState.sanity, gameState.maxSanity);
    }
  }
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
}

function startGame() {
  if (!gameState.hasRolledRoot) rollRootOnce();
  if (!gameState.hasRolledTrait) rollInnateTraitOnce();
  gameState.started = true;
  gameState.isDead = false;
  gameState.deathReason = "";
  gameState.activeScenario = null;
  gameState.currentFoe = null;
  const branch = getCurrentBranch();
  addLog(
    `Nhập đạo: ${branch.name} | ${gameState.root.name} (${gameState.root.quality}) | Tính trạng: ${gameState.innateTrait.name}. Kho đồ hiện trống.`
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
    return;
  }
  if (gameState.devouredTurnsLeft > 0) {
    gameState.devouredTurnsLeft -= 1;
    if (gameState.devouredTurnsLeft === 0) {
      gameState.lockedButtonIds = [];
      addLog("Ảo giác tạm lắng, các nút hành động đã mở lại.");
    }
  }
}

function applyGhostSmStreak(baseGhostGain) {
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyEldritchAction(gameState, baseGhostGain, addLog);
    return;
  }
  gameState.exposedToSpiritOrGhost = true;
  gameState.ghostTaint += baseGhostGain;
}

function resolveFoeCounterAttack() {
  if (gameState.isDead || !gameState.currentFoe) return;
  const foeName = gameState.currentFoe.name || "Yêu Tà";
  const mit = Math.round((gameState.attrs?.canCot || 0) * 0.35);
  const foeDmg = Math.max(4, Number(gameState.currentFoe.atk || 10) - mit);
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    const dealt = ELDRITCH_RULES_SYSTEM.applyIncomingDamage(gameState, foeDmg, foeName, addLog, "Đòn đánh");
    const curHp = Math.max(0, Number(gameState.hp || 0));
    const maxHp = Math.max(1, Number(gameState.maxHp || 100));
    addLog(`[Đòn đánh] ${foeName} đánh trả, gây ${dealt} sát thương Khí Huyết (còn ${curHp}/${maxHp}).`);
  } else {
    gameState.hp -= foeDmg;
    const curHp = Math.max(0, Number(gameState.hp || 0));
    const maxHp = Math.max(1, Number(gameState.maxHp || 100));
    addLog(`[Đòn đánh] ${foeName} đánh trả, gây ${foeDmg} sát thương Khí Huyết (còn ${curHp}/${maxHp}).`);
  }
}

function damageCurrentFoe(dmg) {
  if (!gameState.currentFoe || dmg <= 0) return;
  const allItems = getSmAndItems();
  gameState.currentFoe.hp = Math.max(0, gameState.currentFoe.hp - dmg);
  addLog(`Đánh trúng ${gameState.currentFoe.name}, gây ${dmg} sát thương.`);
  if (gameState.currentFoe.hp <= 0) {
    const defeatedFoe = gameState.currentFoe;
    const rewardXp = defeatedFoe.xp;
    gameState.xp += rewardXp;
    addLog(`Hạ gục ${defeatedFoe.name}, nhận +${rewardXp} Tu Vi!`);

    if (typeof rollLootFromFoe === "function") {
      rollLootFromFoe(defeatedFoe, gameState, addLog);
    } else if (defeatedFoe.kind.includes("Vượt Cấp") && gameState.inventory.length < allItems.length) {
      const nextItem = allItems.find((it) => !gameState.inventory.includes(it.id));
      if (nextItem) {
        gameState.inventory.push(nextItem.id);
        addLog(`Chiến lợi phẩm vượt cấp: thu được [${nextItem.name}] vào Kho Đồ!`);
      }
    }
    gameState.currentFoe = null;
  }
}

function performCultivate() {
  if (gameState.isDead) return;
  const realm = getCurrentRealm();
  const rules = getCultivationRules();
  const mult = gameState.root ? gameState.root.xpMult : 1;
  const healMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1;

  let gain = Math.round(
    (rules.baseCultivateXp + gameState.attrs.linhLuc * 0.5 + gameState.attrs.triTue * 0.4) * mult
  );
  const hpGain = Math.max(1, Math.round(rules.hpRegenOnCultivate * healMult));

  gameState.hp += hpGain;
  gameState.sanity += rules.sanityRegenOnCultivate;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    gain = ELDRITCH_RULES_SYSTEM.applyCultivateTaintEffects(gameState, gain, addLog);
  }

  gameState.xp += gain;
  addLog(`Tu luyện tích lũy +${gain} Tu Vi, hồi +${hpGain} Khí Huyết, +${rules.sanityRegenOnCultivate} Minh Tâm.`);

  if (
    !gameState.isDead &&
    realm.floor >= rules.highFloorMin &&
    gameState.exposedToSpiritOrGhost &&
    Math.random() < rules.highFloorTaintChance
  ) {
    gameState.ghostTaint += rules.highFloorGhostGain;
    gameState.mutTaint += rules.highFloorMutGain;
    gameState.sanity -= rules.highFloorSanityLoss;
    addLog(
      `Dư chấn linh/quỷ dị dội lên khi tu luyện ở cảnh giới cao (+${rules.highFloorGhostGain} Quỷ Hóa, +${rules.highFloorMutGain} Dị Hóa, -${rules.highFloorSanityLoss} Minh Tâm).`
    );
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  syncTaintThresholds();
}

function performNourish() {
  if (gameState.isDead) return;
  const healMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1;
  const rawHeal = 18 + Math.round(gameState.attrs.canCot * 0.6);
  const healHp = Math.max(2, Math.round(rawHeal * healMult));

  gameState.hp += healHp;
  gameState.branchCore += 5;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  if (healMult < 1) {
    addLog(`Dưỡng khí điều tức: hiệu quả hồi phục giảm do Dị Hóa, hồi +${healHp} Khí Huyết.`);
  } else {
    addLog(`Dưỡng khí điều tức: hồi +${healHp} Khí Huyết, ổn định căn cơ.`);
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  syncTaintThresholds();
}

function performBreakthrough() {
  if (gameState.isDead) return;
  const realms = getBranchRealms();
  const realm = getCurrentRealm();
  const rules = getCultivationRules();

  if (gameState.xp < realm.xpReq) {
    addLog("Chưa đủ Tu Vi để bấm xác nhận đột phá.");
    return;
  }
  if (gameState.realmIndex >= realms.length - 1) {
    addLog("Đã đạt cảnh giới tối đa hiện tại.");
    return;
  }

  let failChance = realm.riskBase;
  if (realm.floor >= rules.highFloorMin && gameState.exposedToSpiritOrGhost) {
    failChance += rules.exposedBreakthroughExtraRisk;
  }

  gameState.xp -= realm.xpReq;

  if (Math.random() < failChance) {
    gameState.hp -= rules.failHpLoss;
    gameState.sanity -= rules.failSanityLoss;
    gameState.ghostTaint += rules.failGhostGain;
    gameState.mutTaint += rules.failMutGain;
    addLog("[Phản phệ] ĐỘT PHÁ THẤT BẠI! Nguồn linh/quỷ dị xung kích gây ô nhiễm & phản phệ nặng.");
  } else {
    gameState.realmIndex += 1;
    const nextRealm = getCurrentRealm();
    gameState.maxHp += rules.successMaxHpGain;
    gameState.hp = gameState.maxHp;
    gameState.branchMaxCore += rules.successBranchCoreGain;
    gameState.branchCore = gameState.branchMaxCore;
    addLog(`Đột phá thành công! Tiến vào ${nextRealm.name} • Tầng ${nextRealm.floor}.`);
  }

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

  const baseDmg = 20 + Math.round(gameState.attrs.sucManh * 0.8 + gameState.attrs.linhLuc * 0.5);
  const ghostMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, true)
      : 1;
  const dmg = Math.round(baseDmg * ghostMult);

  damageCurrentFoe(dmg);
  applyGhostSmStreak(11);

  if (!gameState.isDead && gameState.currentFoe) {
    resolveFoeCounterAttack();
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function performCalm() {
  if (gameState.isDead) return;
  gameState.ghostTaint -= 10;
  gameState.mutTaint -= 8;
  gameState.sanity += 12;
  gameState.branchCore += 8;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;
  addLog("Tĩnh tâm điều tức: -10 Quỷ Hóa, -8 Dị Hóa, +12 Minh Tâm.");
  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  syncTaintThresholds();
}

function performSmite() {
  if (gameState.isDead) return;
  if (!gameState.currentFoe) {
    addLog("Chưa có mục tiêu để Phá Tà.");
    if (typeof saveGameState === "function") saveGameState(gameState);
    return;
  }

  const baseDmg = 24 + Math.round(gameState.attrs.linhLuc * 0.9);
  const ghostMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, false)
      : 1;
  const dmg = Math.round(baseDmg * ghostMult);

  gameState.hp -= 12;
  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;
  damageCurrentFoe(dmg);
  addLog(`[Tự tổn / Chiêu thức] Phá Tà tiêu hao 12 Khí Huyết, giáng ${dmg} sát thương chuẩn.`);

  if (!gameState.isDead && gameState.currentFoe) {
    resolveFoeCounterAttack();
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, true, addLog);
  }
  syncTaintThresholds();
}

function useSmOrItem(itemId) {
  if (gameState.isDead) return;
  const invIdx = gameState.inventory.indexOf(itemId);
  if (invIdx === -1) {
    addLog("Vật phẩm/SM này hiện không có trong Kho Đồ.");
    return;
  }

  const allItems = getSmAndItems();
  const item = allItems.find((i) => i.id === itemId);
  if (!item) return;

  if (!item.canUse(gameState)) {
    addLog(`Chưa đủ điều kiện dùng [${item.name}] (${item.condText}).`);
    return;
  }

  gameState.inventory.splice(invIdx, 1);
  gameState.exposedToSpiritOrGhost = true;
  const eff = item.effect || {};

  if (eff.dmg) damageCurrentFoe(eff.dmg);
  if (eff.hpGain) {
    const healMult =
      typeof ELDRITCH_RULES_SYSTEM !== "undefined" ? ELDRITCH_RULES_SYSTEM.getHealMultiplier(gameState) : 1;
    gameState.hp += Math.max(1, Math.round(eff.hpGain * healMult));
  }
  if (eff.sanityGain) gameState.sanity += eff.sanityGain;
  if (eff.hpLoss) gameState.hp -= eff.hpLoss;
  if (eff.sanityLoss) gameState.sanity -= eff.sanityLoss;
  if (eff.mut) gameState.mutTaint += eff.mut;

  if (item.isGhostSm) {
    applyGhostSmStreak(eff.ghost || 10);
  } else {
    gameState.ghostTaint += eff.ghost || 0;
    gameState.lastActionWasGhostSm = false;
    gameState.ghostSmStreakTurns = 0;
  }

  addLog(`Sử dụng [${item.name}].`);

  if (!gameState.isDead && gameState.currentFoe) {
    resolveFoeCounterAttack();
  }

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

  const str = Number(gameState.attrs?.sucManh || 0);
  const body = Number(gameState.attrs?.canCot || 0);
  const baseDmg = 14 + Math.round(str * 0.75 + body * 0.35);
  const outMult =
    typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM.getOutGoingDamageMult(gameState, false)
      : 1;
  const dmg = Math.max(5, Math.round(baseDmg * outMult));

  gameState.lastActionWasGhostSm = false;
  gameState.ghostSmStreakTurns = 0;

  damageCurrentFoe(dmg);

  if (!gameState.isDead && gameState.currentFoe) {
    resolveFoeCounterAttack();
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  syncTaintThresholds();
}

function spawnFoeForCurrentRealm(forceOverleveled = false) {
  const realm = getCurrentRealm();
  const isOverleveled = forceOverleveled || Math.random() < 0.08 + gameState.attrs.mayMan * 0.002;

  if (isOverleveled) {
    const pool = getMonsterPool(true);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      gameState.currentFoe = {
        ...pick,
        maxHp: pick.hp
      };
      addLog(`PHÚ QUÝ HIỂM TRUNG CẦU! Chạm trán ${pick.name} vượt cấp — phần thưởng cực lớn nhưng sát khí ngập trời!`);
      return true;
    }
  }

  const pool = getMonsterPool(false);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (!pick) return false;

  const scale = 1 + (realm.floor - 1) * 0.25;
  gameState.currentFoe = {
    ...pick,
    maxHp: Math.round(pick.hp * scale),
    hp: Math.round(pick.hp * scale),
    atk: Math.round(pick.atk * scale),
    xp: Math.round(pick.xp * scale)
  };
  addLog(`Gặp ${pick.kind}: ${gameState.currentFoe.name} (${gameState.currentFoe.hp} HP).`);
  return true;
}

function createStageEntryScenario(zone) {
  return {
    id: `entry-${zone.id || "zone"}`,
    step: 0,
    title: `Bước Chân Vào ${zone.name}`,
    desc: "Sương mù hư võng cuộn trào trước mặt. Ngươi chọn thẳng tiến sâu vào ải hay dừng lại nhìn quanh dò xét?",
    options: [
      { label: "Đi tiếp", type: "advance", nextStep: 1 },
      { label: "Nhìn quanh", type: "scout", nextStep: 1 }
    ]
  };
}

function exploreStage() {
  if (gameState.isDead) return;
  const zones = getZones();
  const idx = Math.max(0, Math.min(zones.length - 1, Number(gameState.zoneIndex || 0)));
  gameState.zoneIndex = idx;
  const zone = zones[idx] || { id: "vong-the-bien-gioi", name: "Vọng Thê Biên Giới", minFloor: 1 };

  if (typeof canEnterMapZone === "function" && !canEnterMapZone(zone, gameState)) {
    const floor = typeof getCurrentRealm === "function" ? getCurrentRealm().floor : 1;
    addLog(`Khu vực ${zone.name} yêu cầu Tầng ${zone.minFloor} (hiện tại Tầng ${floor}).`);
    return;
  }

  if (gameState.currentFoe) {
    addLog(`Đang giao chiến với ${gameState.currentFoe.name} — hãy hạ gục trước khi đi tiếp.`);
    tickDevourTurn();
    syncTaintThresholds();
    return;
  }

  if (gameState.activeScenario) {
    addLog(`Đang ở bước "${gameState.activeScenario.title}" — hãy chọn một phương án trước.`);
    tickDevourTurn();
    syncTaintThresholds();
    return;
  }

  gameState.activeScenario = createStageEntryScenario(zone);
  addLog(`Tiến vào khu vực ${zone.name} — đứng trước hai lựa chọn: Đi tiếp hoặc Nhìn quanh.`);

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
  }
  syncTaintThresholds();
}

function chooseScenarioOption(optionIndex) {
  if (gameState.isDead) return;
  const scenarios = getScenarios();
  const scenario = gameState.activeScenario;
  if (!scenario) return;
  const opt = scenario.options[optionIndex];
  if (!opt) return;

  if (scenario.step === 0) {
    if (opt.type === "scout") {
      const scoutRoll =
        Math.random() + (gameState.attrs.triTue + gameState.attrs.linhLuc + gameState.attrs.mayMan) * 0.01;
      gameState.xp += 8;
      if (scoutRoll >= 0.72) {
        addLog("Nhìn quanh kỹ lưỡng, ngươi phát hiện dư linh tích tụ (+8 Tu Vi) và nắm bắt trước động tĩnh.");
        gameState.activeScenario = null;
      } else if (scoutRoll >= 0.42) {
        const step1List = scenarios.filter((s) => s.step === 1);
        const pool = step1List.length > 0 ? step1List : scenarios;
        gameState.activeScenario = pool[Math.floor(Math.random() * pool.length)] || null;
        addLog("Nhìn quanh dò xét sương mù (+8 Tu Vi), ngươi lần ra manh mối một biến cố phía trước.");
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
        const step1List = scenarios.filter((s) => s.step === 1);
        const pool = step1List.length > 0 ? step1List : scenarios;
        gameState.activeScenario = pool[Math.floor(Math.random() * pool.length)] || null;
        addLog("Đi tiếp vào sâu, một biến cố bất ngờ ập tới trước mặt.");
      }
    }

    tickDevourTurn();
    if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
      ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, false, addLog);
    }
    syncTaintThresholds();
    return;
  }

  const logicScore =
    gameState.attrs.triTue + gameState.attrs.linhLuc + gameState.attrs.tocDo + gameState.attrs.mayMan;
  const roll = Math.random() + logicScore * 0.008;

  if (opt.type === "eldritch") {
    gameState.exposedToSpiritOrGhost = true;
    gameState.ghostTaint += 12;
    gameState.mutTaint += 10;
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
        gameState.hp = 0;
        gameState.isDead = true;
        gameState.deathReason = `Thất bại thảm khốc tại "${opt.label}" — cái chết bất thình lình giáng xuống`;
        addLog(`TỬ VONG: Lựa chọn "${opt.label}" thất bại thảm khốc — cái chết bất thình lình giáng xuống!`);
      }
    } else {
      const bonusXp = opt.type === "eldritch" ? 65 : 45;
      gameState.xp += bonusXp;
      gameState.sanity += 8;
      addLog(`Vượt qua ngã rẽ sinh tử "${opt.label}", đoạt phần thưởng +${bonusXp} Tu Vi!`);
    }
    gameState.activeScenario = null;
  } else {
    if (roll < 0.35) {
      const rawLoss = 16;
      if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
        ELDRITCH_RULES_SYSTEM.applyIncomingDamage(gameState, rawLoss, "Biến cố", addLog);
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
  }

  tickDevourTurn();
  if (!gameState.isDead && typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
    ELDRITCH_RULES_SYSTEM.applyPostActionTaintChecks(gameState, opt.type === "eldritch", addLog);
  }
  syncTaintThresholds();
}

// Chảy máu mỗi 0.3s khi Dị Hóa nằm trong khoảng 45..75 và game đã bắt đầu
if (typeof window !== "undefined") {
  if (window.__mutBleedIntervalId) {
    clearInterval(window.__mutBleedIntervalId);
  }
  window.__mutBleedIntervalId = setInterval(() => {
    if (typeof gameState === "undefined" || !gameState.started || gameState.isDead) return;
    if (gameState.mutTaint >= 45 && gameState.mutTaint <= 75 && gameState.hp > 0) {
      const bleed =
        (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && ELDRITCH_RULES_SYSTEM.rules.mutHighBleedHpLoss) || 1;
      const prevHp = gameState.hp;
      gameState.hp = Math.max(0, gameState.hp - bleed);
      if (gameState.hp <= 0) {
        if (typeof ELDRITCH_RULES_SYSTEM !== "undefined") {
          ELDRITCH_RULES_SYSTEM.triggerFatalOutcome(
            gameState,
            "Chảy máu dị hóa liên tục (45–75) cạn kiệt khí huyết",
            addLog
          );
        }
      } else if (typeof saveGameState === "function") {
        saveGameState(gameState);
      }
      if (gameState.hp !== prevHp && typeof render === "function") {
        render();
      }
    }
  }, 300);
}
