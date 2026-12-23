/*
 * js/alchemy-system.js — Lõi Hệ Thống Luyện Đan (v2.10.0)
 * - Bắt buộc Khống Hỏa (Hỏa Linh Căn hoặc Công Pháp Khống Hỏa) + Lò Luyện Đan đang trang bị
 * - Luyện Đan 14 bậc (Phàm → Siêu Thoát) theo 3 dòng (Tu Vi, Hộ Mệnh, Tịnh Hồn)
 * - Cơ chế Đan Vượt Phẩm (+1 bậc), Nổ Lò (Phản Hỏa), Kinh nghiệm Đan Sư
 * - Drop Lò từ Boss cao tầng với giới hạn TỐI ĐA 2 LẦN mỗi mẫu Lò từ Thiên Phẩm trở lên
 * - Tự chế Lò cao cấp (Linh → Siêu Thoát) bằng Nguyên Liệu Cực Ác
 */
(function (global) {
  "use strict";

  const SHOP_RARE_LINH_CHANCE = (typeof global.TIER_CONFIG !== "undefined" && global.TIER_CONFIG.furnaceRules?.shopRareChance) || 0.04;
  const LIMITED_DROP_START_IDX = 6; // Thiên Phẩm trở lên
  const MAX_LIMITED_DROPS = (typeof global.TIER_CONFIG !== "undefined" && global.TIER_CONFIG.furnaceRules?.maxPersonalDropsPerFurnace) || 2;

  const _alFin=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
  function clampNum(v,lo,hi){const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):lo;}

  function getFloor(state) {
    if (typeof global.getCurrentRealm === "function") {
      return Math.max(1, Math.min(9, Math.floor(Number(global.getCurrentRealm()?.floor || 1))));
    }
    return Math.max(1, Math.min(9, Math.floor(Number(state?.realmIndex || 0) / 9) + 1));
  }

  function fmtLt(amount) {
    if (typeof global.ECONOMY_HELPERS !== "undefined" && typeof global.ECONOMY_HELPERS.formatLinhThach === "function") {
      return global.ECONOMY_HELPERS.formatLinhThach(amount, { compact: true });
    }
    return `${amount} Hạ`;
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    if (typeof state.equippedFurnace !== "string" || !state.equippedFurnace.trim()) {
      state.equippedFurnace = null;
    } else if (typeof global.ALCHEMY_DATA !== "undefined" && !global.ALCHEMY_DATA.getFurnaceById(state.equippedFurnace)) {
      state.equippedFurnace = null;
    }
    if (!state.furnaceDropCounts || typeof state.furnaceDropCounts !== "object") {
      state.furnaceDropCounts = {};
    }
    const st = (state.alchemyStats && typeof state.alchemyStats === "object") ? state.alchemyStats : {};
    state.alchemyStats = {
      craftedCount: Math.max(0, Math.floor(Number(st.craftedCount) || 0)),
      successCount: Math.max(0, Math.floor(Number(st.successCount) || 0)),
      explodeCount: Math.max(0, Math.floor(Number(st.explodeCount) || 0)),
      highGradeCount: Math.max(0, Math.floor(Number(st.highGradeCount) || 0)),
      level: clampNum(Math.floor(Number(st.level) || 1), 1, 10),
      exp: Math.max(0, Math.floor(Number(st.exp) || 0))
    };
    return state;
  }

  function getAlchemyExpReq(level) {
    return 40 + (Math.max(1, Number(level || 1)) - 1) * 35;
  }

  function gainAlchemyExp(state, amount, logFn) {
    normalizeState(state);
    const st = state.alchemyStats;
    st.exp += Math.max(0, Math.floor(Number(amount) || 0));
    while (st.level < 10 && st.exp >= getAlchemyExpReq(st.level)) {
      st.exp -= getAlchemyExpReq(st.level);
      st.level += 1;
      if (typeof logFn === "function") {
        logFn(`★ [Đan Đạo Tinh Tiến] Đẳng cấp Luyện Đan Sư tăng lên Cấp ${st.level} (+1.5% Thành Đan, +0.8% Vượt Phẩm)!`);
      }
    }
  }

  function getOwnedFurnacesInInventory(state) {
    if (!state || !Array.isArray(state.inventory) || typeof global.ALCHEMY_DATA === "undefined") return [];
    const counts = new Map();
    state.inventory.forEach((id) => {
      const f = global.ALCHEMY_DATA.getFurnaceById(id);
      if (f) counts.set(id, (counts.get(id) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([id, count]) => ({ furnace: global.ALCHEMY_DATA.getFurnaceById(id), count }))
      .sort((a, b) => b.furnace.tierIndex - a.furnace.tierIndex);
  }

  let lastEquipError = "";

  function getCultivationDataSafe() {
    if (typeof CULTIVATION_DATA !== "undefined") return CULTIVATION_DATA;
    return global.CULTIVATION_DATA || null;
  }

  function getFloorForState(state) {
    if (state && typeof state.realmIndex === "number") {
      const cd = getCultivationDataSafe();
      const list = cd?.realmsByBranch?.[state.branchId || "luyen-khi"] || cd?.realmsByBranch?.["luyen-khi"] || [];
      if (list.length) {
        const idx = clampNum(Math.floor(state.realmIndex), 0, list.length - 1);
        return clampNum(Math.floor(Number(list[idx]?.floor || 1)), 1, 9);
      }
      return clampNum(Math.floor(state.realmIndex / 9) + 1, 1, 9);
    }
    return getFloor(state);
  }

  // v3.1.2: Đọc data-driven tên đại cảnh giới theo nhánh + tầng (chống nhầm Bất Hủ Thể Tu T9 với phẩm Lò)
  function getRealmNameForFloor(branchId, floor) {
    const fl = Math.max(1, Math.floor(Number(floor) || 1));
    if (fl > 9) return `Vượt Tầng 9 • Phá Giới (Tầng ${fl}+)`;
    const cd = getCultivationDataSafe();
    const list = cd?.realmsByBranch?.[branchId || "luyen-khi"] || cd?.realmsByBranch?.["luyen-khi"] || [];
    const match = list.find((r) => Number(r.floor) === fl);
    const major = match ? String(match.name || "").split(" • ")[0].trim() : `Tầng ${fl}`;
    return `${major} (Tầng ${fl})`;
  }

  function getFurnaceCapInfo(state) {
    const floor = getFloorForState(state);
    const branchId = state?.branchId || "luyen-khi";
    const cfg = global.ALCHEMY_DATA?.furnaceGradeCapConfig;
    const tiers = global.ALCHEMY_DATA?.tiers || [];
    const maxFurnaceGrade = cfg && cfg.floorToMaxTierIndex
      ? clampNum(Number(cfg.floorToMaxTierIndex[floor] ?? 3), 0, Math.max(0, tiers.length - 1))
      : Math.min(11, floor + 2);
    const maxGradeNumber = maxFurnaceGrade + 1;
    const maxGradeName = tiers[maxFurnaceGrade] || "Thượng";
    const currentRealmName = getRealmNameForFloor(branchId, floor);
    return {
      floor,
      branchId,
      currentRealmName,
      maxFurnaceGrade,
      maxGradeNumber,
      maxGradeName
    };
  }

  function getFurnaceUnlockInfo(furnaceOrTierIdx, state) {
    const tiers = global.ALCHEMY_DATA?.tiers || [];
    const rawIdx = typeof furnaceOrTierIdx === "object" && furnaceOrTierIdx !== null
      ? Number(furnaceOrTierIdx.tierIndex ?? 0)
      : Number(furnaceOrTierIdx ?? 0);
    const tierIndex = clampNum(Math.floor(rawIdx), 0, Math.max(0, tiers.length - 1));
    const gradeNumber = tierIndex + 1;
    const tierName = tiers[tierIndex] || "Phàm";
    const cfg = global.ALCHEMY_DATA?.furnaceGradeCapConfig;
    const unlockFloor = cfg && Array.isArray(cfg.tierUnlockFloor)
      ? Number(cfg.tierUnlockFloor[tierIndex] ?? 1)
      : Math.max(1, tierIndex - 2);
    const capInfo = getFurnaceCapInfo(state);
    const unlockRealmName = getRealmNameForFloor(capInfo.branchId, unlockFloor);
    const overCap = tierIndex > capInfo.maxFurnaceGrade;
    const lockReason = overCap
      ? `Vượt trần phẩm Lò! Cảnh giới ${capInfo.currentRealmName} chỉ mở trần tối đa Phẩm ${capInfo.maxGradeName} (Bậc ${capInfo.maxGradeNumber}). Lò Phẩm ${tierName} (Bậc ${gradeNumber}) yêu cầu ${unlockRealmName}.`
      : "";
    return {
      tierIndex,
      gradeNumber,
      tierName,
      unlockFloor,
      unlockRealmName,
      overCap,
      lockReason,
      capInfo
    };
  }

  function showFurnaceToast(message) {
    if (!message) return;
    if (typeof global.triggerGameFeedback === "function") {
      global.triggerGameFeedback("boss", message);
      return;
    }
    if (typeof document !== "undefined") {
      const toast = document.getElementById("nv-feedback-toast");
      if (toast) {
        toast.textContent = message;
        toast.classList.add("is-visible");
      }
    }
  }

  function equipFurnace(furnaceId, state, logFn) {
    lastEquipError = "";
    if (!state || state.isDead || Number(state.hp) <= 0 || typeof global.ALCHEMY_DATA === "undefined") return false;
    normalizeState(state);
    const furnace = global.ALCHEMY_DATA.getFurnaceById(furnaceId);
    if (!furnace) return false;
    if (!Array.isArray(state.inventory)) state.inventory = [];
    const idx = state.inventory.indexOf(furnaceId);
    if (idx < 0) return false;

    const unlock = getFurnaceUnlockInfo(furnace, state);
    if (unlock.overCap) {
      lastEquipError = unlock.lockReason;
      showFurnaceToast(unlock.lockReason);
      if (typeof logFn === "function") {
        logFn(`🔒 [Trần Phẩm Lò] ${unlock.lockReason}`);
      }
      return false;
    }

    state.inventory.splice(idx, 1);
    if (state.equippedFurnace) {
      state.inventory.push(state.equippedFurnace);
    }
    state.equippedFurnace = furnaceId;
    if (typeof logFn === "function") {
      logFn(`[Lò Luyện Đan] Đã đặt [${furnace.name} • Phẩm ${furnace.tier} · Bậc ${furnace.tierIndex + 1}] lên Đan Đài (tối đa bậc ${global.ALCHEMY_DATA.tiers[furnace.maxPillTierIndex]}).`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function unequipFurnace(state, logFn) {
    if (!state || state.isDead || Number(state.hp) <= 0 || typeof global.ALCHEMY_DATA === "undefined") return false;
    normalizeState(state);
    if (!state.equippedFurnace) return false;
    const prev = global.ALCHEMY_DATA.getFurnaceById(state.equippedFurnace);
    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(state.equippedFurnace);
    state.equippedFurnace = null;
    if (typeof logFn === "function" && prev) {
      logFn(`[Lò Luyện Đan] Đã thu hồi [${prev.name} • ${prev.tier}] về Kho Đồ (có thể trao đổi trên Chợ/P2P).`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function getReadiness(state) {
    normalizeState(state);
    const fireControl = (typeof global.MANUALS_SYSTEM !== "undefined" && typeof global.MANUALS_SYSTEM.getFireControlStatus === "function")
      ? global.MANUALS_SYSTEM.getFireControlStatus(state)
      : { unlocked: false, alchemyTierBonus: 0, furnaceStabilityBonus: 0, label: "Chưa mở Khống Hỏa" };
    const furnace = (typeof global.ALCHEMY_DATA !== "undefined" && state?.equippedFurnace)
      ? global.ALCHEMY_DATA.getFurnaceById(state.equippedFurnace)
      : null;
    const ownedFurnaces = getOwnedFurnacesInInventory(state);
    const activeFlame = (typeof global.FLAMES_SYSTEM !== "undefined" && typeof global.FLAMES_SYSTEM.getActiveFlame === "function")
      ? global.FLAMES_SYSTEM.getActiveFlame(state)
      : null;
    const ownedFlames = (typeof global.FLAMES_SYSTEM !== "undefined" && typeof global.FLAMES_SYSTEM.getOwnedFlames === "function")
      ? global.FLAMES_SYSTEM.getOwnedFlames(state)
      : [];
    const maxCraftableTierIndex = furnace
      ? Math.min(13, furnace.maxPillTierIndex + Number(fireControl.alchemyTierBonus || 0))
      : -1;
    const ready=Boolean(state&&!state.isDead&&!(Number(state.hp)<=0)&&fireControl.unlocked&&furnace);
    return {
      ready,
      fireControl,
      furnace,
      ownedFurnaces,
      activeFlame,
      ownedFlames,
      maxCraftableTierIndex
    };
  }

  function getBrewCost(tierIdx) {
    const idx = clampNum(Math.floor(Number(tierIdx) || 0), 0, 13);
    const matCount = idx <= 1 ? 1 : (idx <= 4 ? 2 : (idx <= 7 ? 3 : (idx <= 10 ? 4 : 5)));
    const ltTable = [20, 40, 75, 130, 220, 380, 680, 1200, 2100, 3600, 6200, 10500, 17500, 28000];
    return {
      matCount,
      linhThach: ltTable[idx] || 20
    };
  }

  function resolveSelectedHerb(state, herbId) {
    if (!herbId || !state || !Array.isArray(state.inventory) || typeof global.HERB_DATA === "undefined") return null;
    if (!state.inventory.includes(herbId)) return null;
    return global.HERB_DATA.getHerbById(herbId);
  }

  function getBrewPreview(state, lineKey, targetTierIdx, selectedHerbId = null) {
    const r = getReadiness(state);
    const idx = clampNum(Math.floor(Number(targetTierIdx) || 0), 0, 13);
    const baseCost = getBrewCost(idx);
    const herb = typeof selectedHerbId === "string" ? resolveSelectedHerb(state, selectedHerbId) : null;
    const cost = {
      matCount: herb ? Math.max(0, baseCost.matCount - 1) : baseCost.matCount,
      linhThach: baseCost.linhThach,
      herbId: herb ? herb.id : null
    };
    const pill = typeof global.ALCHEMY_DATA !== "undefined"
      ? global.ALCHEMY_DATA.getPillByLineAndTier(lineKey, idx)
      : null;
    const upgradePill = (idx < 13 && typeof global.ALCHEMY_DATA !== "undefined")
      ? global.ALCHEMY_DATA.getPillByLineAndTier(lineKey, idx + 1)
      : null;

    const availMats = typeof global.getCraftableInventoryIndices === "function"
      ? global.getCraftableInventoryIndices(state).length
      : 0;
    const curLt = typeof global.ECONOMY_HELPERS !== "undefined"
      ? global.ECONOMY_HELPERS.getLinhThach(state)
      : Number(state?.linhThach || 0);

    const lvl = Number(state?.alchemyStats?.level || 1);
    const triTue = typeof global.getEffectiveAttr === "function"
      ? global.getEffectiveAttr("triTue", state)
      : Number(state?.attrs?.triTue || 10);
    const luck = typeof global.getEffectiveAttr === "function"
      ? global.getEffectiveAttr("mayMan", state)
      : Number(state?.attrs?.mayMan || 10);

    const triBonus = Math.min(0.12, triTue * 0.0008);
    const luckBonus = Math.min(0.10, luck * 0.0006);
    const furnaceSucc = Number(r.furnace?.successBonus || 0);
    const furnaceExpRed = Number(r.furnace?.explodeReduce || 0);
    const furnaceHigh = Number(r.furnace?.highGradeChance || 0);
    const fireStab = Number(r.fireControl?.furnaceStabilityBonus || 0);

    let herbSucc = 0;
    let herbHigh = 0;
    let herbExpRed = 0;
    if (herb && herb.alchemyBonus) {
      const overTier = Math.max(0, herb.tierIndex - idx);
      const underScale = herb.tierIndex >= idx ? 1 : Math.max(0.45, 1 - (idx - herb.tierIndex) * 0.12);
      herbSucc = Number(herb.alchemyBonus.successBonus || 0) * underScale + Math.min(0.12, overTier * 0.02);
      herbHigh = Number(herb.alchemyBonus.highGradeBonus || 0) * underScale + Math.min(0.10, overTier * 0.015);
      herbExpRed = Number(herb.alchemyBonus.explodeReduce || 0) * underScale;
    }

    // v3.1.0: Dị Hỏa & Hỏa Chủng gắn vào Lò Luyện Đan
    const activeFlame = r.activeFlame || null;
    const flameQualityBonus = Number(activeFlame?.qualityBonus || 0);
    const flameBurnReduce = Number(activeFlame?.burnRiskReduction || 0);
    const tribulationMult = Math.max(1, Number(activeFlame?.tribulationMult || 1));
    const taintCost = activeFlame && activeFlame.taintCost
      ? { ghost: Number(activeFlame.taintCost.ghost || 0), mut: Number(activeFlame.taintCost.mut || 0) }
      : null;

    const wearPct = (r.furnace && typeof global.DIFFICULTY_SYSTEM !== "undefined" && typeof global.DIFFICULTY_SYSTEM.getFurnaceWear === "function")
      ? global.DIFFICULTY_SYSTEM.getFurnaceWear(state, r.furnace.id)
      : 0;
    const wearSuccPenalty = (r.furnace && typeof global.DIFFICULTY_SYSTEM !== "undefined" && typeof global.DIFFICULTY_SYSTEM.getFurnaceWearSuccessPenalty === "function")
      ? global.DIFFICULTY_SYSTEM.getFurnaceWearSuccessPenalty(state, r.furnace.id)
      : 0;

    const baseSuccess = Math.max(0.24, 0.78 - idx * 0.042);
    const successChance = clampNum(
      baseSuccess + furnaceSucc + (lvl - 1) * 0.015 + triBonus + herbSucc + flameQualityBonus * 0.45 - wearSuccPenalty,
      0.12,
      0.98
    );

    const baseExplode = Math.min(0.42, 0.07 + idx * 0.024);
    const explodeChance = clampNum(
      baseExplode - furnaceExpRed - fireStab - herbExpRed - flameBurnReduce + wearSuccPenalty * 0.5,
      0.01,
      0.55
    );

    const highGradeChance = idx < 13
      ? clampNum(furnaceHigh + (lvl - 1) * 0.008 + luckBonus + herbHigh + flameQualityBonus, 0.02, 0.85)
      : 0;

    // Lực & xác suất Đan Lôi (xuất hiện ở Đan Thiên Phẩm+ hoặc khi Hỏa Chủng có tribulationMult > 1)
    let danLoiChance = 0;
    if (idx >= 6) {
      danLoiChance = clampNum((0.30 + (idx - 6) * 0.08) * tribulationMult, 0.15, 0.92);
    } else if (tribulationMult > 1) {
      danLoiChance = clampNum((tribulationMult - 1) * 1.2, 0.08, 0.45);
    }

    const withinCap = r.furnace ? idx <= r.maxCraftableTierIndex : false;
    const hasMats = availMats >= cost.matCount;
    const hasLt = curLt >= cost.linhThach;
    const canBrew = Boolean(r.ready && withinCap && hasMats && hasLt && pill);
    const needsFireBeat = Boolean(idx >= 5 && typeof global.DIFFICULTY_SYSTEM !== "undefined");

    let blockReason = "";
    if (!state || state.isDead || Number(state.hp) <= 0) blockReason = "Nhân vật đã tử vong";
    else if (!r.fireControl.unlocked) blockReason = "Cần Hỏa Linh Căn hoặc Công Pháp Khống Hỏa";
    else if (!r.furnace) blockReason = "Chưa đặt Lò Luyện Đan lên Đan Đài";
    else if (!withinCap) blockReason = `Vượt khả năng lò & Khống Hỏa (tối đa ${global.ALCHEMY_DATA?.tiers?.[r.maxCraftableTierIndex]})`;
    else if (!hasMats) blockReason = `Thiếu nguyên liệu thường (${availMats}/${cost.matCount})`;
    else if (!hasLt) blockReason = `Cần ${fmtLt(cost.linhThach)} dẫn hỏa`;

    return {
      canBrew,
      blockReason,
      pill,
      upgradePill,
      herb,
      activeFlame,
      tribulationMult,
      danLoiChance,
      taintCost,
      wearPct,
      wearSuccPenalty,
      needsFireBeat,
      targetTierIdx: idx,
      cost,
      availMats,
      curLt,
      successChance,
      explodeChance,
      highGradeChance
    };
  }

  function brewPill(state, lineKey, targetTierIdx, logFn, selectedHerbId = null, beatResult = null) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || state.isDead || Number(state.hp) <= 0) return { ok: false, outcome: "blocked" };
    normalizeState(state);

    const prev = getBrewPreview(state, lineKey, targetTierIdx, selectedHerbId);
    if (!prev.canBrew) {
      log(`[Luyện Đan] Không thể khai lò: ${prev.blockReason}.`);
      return { ok: false, outcome: "blocked", reason: prev.blockReason };
    }

    // Tiêu hao Linh Thảo dẫn dược (nếu chọn)
    if(!Array.isArray(state.inventory))state.inventory=[];
    const hIdx=prev.herb?state.inventory.indexOf(prev.herb.id):-1;
    if(prev.herb&&hIdx<0)return{ok:false,outcome:"blocked",reason:"Thiếu linh thảo"};
    const _allC=typeof global.getCraftableInventoryIndices==="function"?global.getCraftableInventoryIndices(state):[];
    const _cIdxs=_allC.filter(i=>i!==hIdx);
    if(_cIdxs.length<prev.cost.matCount)return{ok:false,outcome:"blocked",reason:"Thiếu nguyên liệu thường"};
    const _rm=_cIdxs.slice(0,prev.cost.matCount);if(hIdx>=0)_rm.push(hIdx);
    _rm.sort((x,y)=>y-x).forEach(i=>state.inventory.splice(i,1));
    if(typeof global.ECONOMY_HELPERS!=="undefined")global.ECONOMY_HELPERS.addLinhThach(state,-prev.cost.linhThach);
    else state.linhThach=Math.max(0,_alFin(state.linhThach,0)-prev.cost.linhThach);
    state.alchemyStats.craftedCount += 1;

    const herbNote = prev.herb ? ` (phối [${prev.herb.name} • ${prev.herb.tier}])` : "";
    const flameNote = prev.activeFlame ? ` [🔥 ${prev.activeFlame.name}]` : "";
    const effHighGrade = clampNum(prev.highGradeChance + _alFin(beatResult?.highGradeBonus,0), 0.02, 0.92);
    const effExplode = clampNum(prev.explodeChance + _alFin(beatResult?.explodeBonus,0), 0.01, 0.72);

    // Roll kết quả
    const roll = Math.random();
    if (roll < prev.successChance) {
      // Thành Đan!
      let outPill = prev.pill;
      let isHighGrade = false;
      if (prev.upgradePill && Math.random() < effHighGrade) {
        outPill = prev.upgradePill;
        isHighGrade = true;
        state.alchemyStats.highGradeCount += 1;
      }
      state.inventory.push(outPill.id);
      state.alchemyStats.successCount += 1;
      if(beatResult?.hit&&outPill&&typeof outPill==="object"){const _tm=_alFin(beatResult.toxicityMult,0.5);outPill={...outPill,_beatToxicityMult:_tm>0?_tm:0.5};}

      // Ghi dấu taintCost từ Hỏa Chủng lên đan thành phẩm
      let flameMark = null;
      if (prev.activeFlame && typeof global.FLAMES_SYSTEM !== "undefined" && typeof global.FLAMES_SYSTEM.markBrewedPill === "function") {
        flameMark = global.FLAMES_SYSTEM.markBrewedPill(outPill.id, prev.activeFlame, state);
      }

      // Kiểm tra Đan Lôi (lực giật nhân theo tribulationMult của Hỏa Chủng)
      let danLoi = null;
      if (prev.danLoiChance > 0 && Math.random() < prev.danLoiChance) {
        const maxHp=Math.max(50,_alFin(state.maxHp,100));
        const canCot = typeof global.getEffectiveAttr === "function"
          ? global.getEffectiveAttr("canCot", state)
          : Number(state?.attrs?.canCot || 10);
        const resist = Math.min(0.45, _alFin(canCot,0)*0.0025);
        const rawDmg = maxHp * (0.04 + Math.max(0,_alFin(outPill.tierIndex,0)-4) * 0.009) * prev.tribulationMult;
        const dmg = Math.max(4, Math.round(rawDmg * (1 - resist)));
        state.hp=Math.max(1,_alFin(state.hp,1)-_alFin(dmg,0));
        const bonusExp = Math.round(6 * prev.tribulationMult);
        gainAlchemyExp(state, bonusExp, log);
        danLoi = { dmg, tribulationMult: prev.tribulationMult, bonusExp };
        log(`⚡ [ĐAN LÔI ×${prev.tribulationMult.toFixed(2)}] Trời giáng lôi kiếp xuống Đan Đài khi thành đan [${outPill.name}] — chịu -${dmg} Khí Huyết (+${bonusExp} EXP Đan Đạo)!`);
      }

      gainAlchemyExp(state, 10 + prev.targetTierIdx * 8 + (isHighGrade ? 10 : 0) + (prev.herb ? 4 : 0), log);

      const markParts = [];
      if (flameMark?.ghost > 0) markParts.push(`+${flameMark.ghost} Quỷ Hóa`);
      if (flameMark?.mut > 0) markParts.push(`+${flameMark.mut} Dị Hóa`);
      const markNote = markParts.length ? ` • Đan vương hỏa độc (${markParts.join(", ")} khi dùng)` : "";

      const tag = isHighGrade ? "★ [ĐAN VƯỢT PHẨM!]" : "[Luyện Đan Thành Công]";
      log(`${tag} Lò tỏa đan hương${herbNote}${flameNote} — luyện thành [${outPill.name}] (${outPill.tier}) vào Kho Đồ!${markNote}`);
      if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
      if (typeof global.triggerGameFeedback === "function") {
        global.triggerGameFeedback("loot", `${isHighGrade ? "Vượt Phẩm! " : ""}+[${outPill.name}]`);
      }
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return { ok: true, outcome: isHighGrade ? "high-grade" : "success", pill: outPill, flameMark, danLoi };
    }

    // Thất bại -> kiểm tra nổ lò (Phản Hỏa + Hao Mòn Lò bậc Địa+)
    const expRoll = Math.random();
    if (expRoll < effExplode) {
      state.alchemyStats.explodeCount += 1;
      const maxHp=Math.max(50,_alFin(state.maxHp,100));
      const dmg = Math.max(5, Math.round(maxHp * (0.06 + prev.targetTierIdx * 0.008)));
      state.hp=Math.max(1,_alFin(state.hp,1)-_alFin(dmg,0));
      const mutAdd = Math.min(10, 2 + Math.floor(prev.targetTierIdx / 2));
      state.mutTaint=clampNum(_alFin(state.mutTaint,0)+mutAdd,0,100);
      if (
        prev.targetTierIdx >= 5 &&
        state.equippedFurnace &&
        typeof global.DIFFICULTY_SYSTEM !== "undefined" &&
        typeof global.DIFFICULTY_SYSTEM.addFurnaceWear === "function"
      ) {
        const wearAdd = global.DIFFICULTY_CONFIG?.ALCHEMY_HARDCORE?.furnaceWear?.explodeWearAdd || 22;
        global.DIFFICULTY_SYSTEM.addFurnaceWear(state, state.equippedFurnace, wearAdd, log);
      }
      gainAlchemyExp(state, 4, log);
      log(`[NỔ LÒ • PHẢN HỎA] Hỏa hầu mất kiểm soát khi luyện [${prev.pill.name}] — -${dmg} Khí Huyết, +${mutAdd} Dị Hóa!`);
      if (typeof global.syncTaintThresholds === "function") global.syncTaintThresholds();
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return { ok: false, outcome: "explode", dmg, mutAdd };
    }

    // Thất bại nhẹ (cháy đan, không nổ lò)
    gainAlchemyExp(state, 5, log);
    log(`[Luyện Đan Thất Bại] Dược tính tiêu tán khi luyện [${prev.pill.name}] — lò vẫn an toàn.`);
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return { ok: false, outcome: "fail" };
  }

  function pickShopFurnaces(state, count = 2) {
    if (typeof global.ALCHEMY_DATA === "undefined") return [];
    const floor = getFloor(state);
    const maxShopIdx = Math.min(3, Math.max(1, floor - 1)); // Phàm (0) → Thượng (3)
    const basePool=(Array.isArray(global.ALCHEMY_DATA.furnaces)?global.ALCHEMY_DATA.furnaces:[]).filter(f=>f.tierIndex<=maxShopIdx);
    const picked = [];

    // Tỷ lệ rất nhỏ (4%) xuất hiện Lò Linh Phẩm ở Thương Hội NPC
    if (Math.random() < SHOP_RARE_LINH_CHANCE) {
      const linhFurnace = global.ALCHEMY_DATA.furnaces[4];
      if (linhFurnace) picked.push(linhFurnace.id);
    }

    const shuffled = [...basePool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    for (const f of shuffled) {
      if (picked.length >= count) break;
      if (!picked.includes(f.id)) picked.push(f.id);
    }
    return picked;
  }

  function getFurnaceDropCount(furnaceId, state) {
    if (!state || !state.furnaceDropCounts) return 0;
    return Math.max(0, Math.floor(Number(state.furnaceDropCounts[furnaceId]) || 0));
  }

  function canDropFurnace(furnace, state) {
    if (!furnace) return false;
    if (!furnace.isLimitedDrop) return true;
    return getFurnaceDropCount(furnace.id, state) < MAX_LIMITED_DROPS;
  }

  function rollFurnaceDropFromFoe(foe, state, logFn) {
    if(!foe||!state||state.isDead||Number(state.hp)<=0||typeof global.ALCHEMY_DATA==="undefined")return null;
    normalizeState(state);

    const floor = getFloor(state);
    if (floor < 4) return null; // Lò cấp cao chỉ drop ở khu trung-cao tầng (T4+)

    const kind = String(foe.kind || "");
    const isOver = kind.includes("Vượt Cấp");
    const isBoss = kind === "Boss" || isOver;
    const isElite = kind === "Tinh Anh";
    if (!isBoss && !(isElite && floor >= 6)) return null;

    const luckBonus = typeof global.getLuckDropBonus === "function" ? global.getLuckDropBonus(state) : 0;
    const baseChance = isOver ? 0.24 : (isBoss ? 0.16 : 0.045);
    const chance = Math.min(0.45, baseChance * (1 + luckBonus));
    if (Math.random() >= chance) return null;

    // Xác định dải bậc Lò theo tầng
    let minIdx = 4; // Linh
    let maxIdx = 4;
    if (floor === 4) { minIdx = 4; maxIdx = 4; }
    else if (floor === 5) { minIdx = 4; maxIdx = 5; } // Linh..Địa
    else if (floor === 6) { minIdx = 5; maxIdx = 6; } // Địa..Thiên
    else if (floor === 7) { minIdx = 6; maxIdx = 7; } // Thiên..Tiên
    else if (floor === 8) { minIdx = 7; maxIdx = 9; } // Tiên..Thánh
    else {
      minIdx = 8; // Thần..Thánh
      maxIdx = 9;
      // Boss ẩn / Vượt Cấp T9 có cơ hội nhỏ chạm Đế → Siêu Thoát
      if ((isOver || foe.isHiddenBoss) && Math.random() < 0.22) {
        const r = Math.random();
        if (r < 0.06) { minIdx = 13; maxIdx = 13; }
        else if (r < 0.18) { minIdx = 12; maxIdx = 12; }
        else if (r < 0.42) { minIdx = 11; maxIdx = 11; }
        else { minIdx = 10; maxIdx = 10; }
      }
    }

    const candidates = global.ALCHEMY_DATA.furnaces.filter(
      (f) => f.tierIndex >= minIdx && f.tierIndex <= maxIdx && canDropFurnace(f, state)
    );
    if (!candidates.length) return null;

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(picked.id);

    let limitNote = "";
    if (picked.isLimitedDrop) {
      const nextCnt = getFurnaceDropCount(picked.id, state) + 1;
      state.furnaceDropCounts[picked.id] = nextCnt;
      limitNote = ` (Giới hạn drop Thiên+: ${nextCnt}/${MAX_LIMITED_DROPS} — có thể giao dịch P2P / Vạn Bảo Lâu!)`;
    }

    if (typeof logFn === "function") {
      logFn(`★ [Chiến Lợi Phẩm Boss] Thu được Lò Luyện Đan [${picked.name}] (${picked.tier}) vào Kho Đồ!${limitNote}`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return picked;
  }

  function getEvilCraftRecipes(state) {
    if (typeof global.ALCHEMY_DATA === "undefined") return [];
    normalizeState(state);
    const floor = getFloor(state);
    const inv = Array.isArray(state?.inventory) ? state.inventory : [];
    const availNormal = typeof global.getCraftableInventoryIndices === "function"
      ? global.getCraftableInventoryIndices(state).length
      : 0;
    const curLt = typeof global.ECONOMY_HELPERS !== "undefined"
      ? global.ECONOMY_HELPERS.getLinhThach(state)
      : Number(state?.linhThach || 0);

    return global.ALCHEMY_DATA.furnaces
      .filter((f) => Boolean(f.evilCraft))
      .map((f) => {
        const ec = f.evilCraft;
        const _need={};(ec.reqSpecialIds||[]).forEach(id=>_need[id]=(_need[id]||0)+1);const missingSpecial=Object.keys(_need).filter(id=>inv.filter(x=>x===id).length<_need[id]);
        const okFloor = floor >= ec.minFloor;
        const okNormal = availNormal >= ec.reqNormal;
        const okLt=Number.isFinite(curLt)&&Number.isFinite(Number(ec.linhThach))&&curLt>=Number(ec.linhThach);
        const canCraft=Boolean(state&&!state.isDead&&!(Number(state.hp)<=0)&&okFloor&&okNormal&&okLt&&missingSpecial.length===0);
        return {
          furnace: f,
          spec: ec,
          okFloor,
          okNormal,
          okLt,
          availNormal,
          missingSpecial,
          canCraft
        };
      });
  }

  function craftEvilFurnace(furnaceId, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || state.isDead || Number(state.hp) <= 0) return false;
    const entry = getEvilCraftRecipes(state).find((x) => x.furnace.id === furnaceId);
    if (!entry) return false;
    if (!entry.canCraft) {
      log(`[Đúc Lò Cực Ác] Chưa đủ điều kiện đúc [${entry.furnace.name} • ${entry.furnace.tier}].`);
      return false;
    }

    const ec = entry.spec;
    if(!Array.isArray(state.inventory))return false;
    const _rmSet=new Set();
    for(const id of(ec.reqSpecialIds||[])){const i=state.inventory.findIndex((x,k)=>x===id&&!_rmSet.has(k));if(i<0){log("[Đúc Lò Cực Ác] Thiếu nguyên liệu hiếm.");return false;}_rmSet.add(i);}
    const _nIdxs=(typeof global.getCraftableInventoryIndices==="function"?global.getCraftableInventoryIndices(state):[]).filter(i=>!_rmSet.has(i));
    if(_nIdxs.length<ec.reqNormal){log("[Đúc Lò Cực Ác] Thiếu nguyên liệu thường.");return false;}
    _nIdxs.slice(0,ec.reqNormal).forEach(i=>_rmSet.add(i));
    Array.from(_rmSet).sort((x,y)=>y-x).forEach(i=>state.inventory.splice(i,1));
    if(typeof global.ECONOMY_HELPERS!=="undefined")global.ECONOMY_HELPERS.addLinhThach(state,-ec.linhThach);
    else state.linhThach=Math.max(0,_alFin(state.linhThach,0)-Number(ec.linhThach||0));

    // Phản phệ cực ác (Quỷ Hóa + Dị Hóa + Khí Huyết)
    const maxHp=Math.max(50,_alFin(state.maxHp,100));
    const hpLoss = Math.max(10, Math.round(maxHp * _alFin(ec.hpCostPct,0.15)));
    state.hp=Math.max(1,_alFin(state.hp,1)-_alFin(hpLoss,0));
    state.ghostTaint=clampNum(_alFin(state.ghostTaint,0)+_alFin(ec.ghostCost,15),0,100);
    state.mutTaint=clampNum(_alFin(state.mutTaint,0)+_alFin(ec.mutCost,15),0,100);

    state.inventory.push(entry.furnace.id);
    log(`🩸 [Đúc Lò Cực Ác Thành Công] Hiến tế ác vật đúc thành [${entry.furnace.name}] (${entry.furnace.tier})! (-${hpLoss} HP, +${ec.ghostCost} Quỷ Hóa, +${ec.mutCost} Dị Hóa)`);
    if (typeof global.syncTaintThresholds === "function") global.syncTaintThresholds();
    if (typeof global.triggerGameFeedback === "function") {
      global.triggerGameFeedback("loot", `Đúc thành [${entry.furnace.name}]!`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  // v3.1.2: Drop nguyên liệu chế Lò đọc 100% từ ALCHEMY_DATA.furnaceMaterialDropConfig (không hard-code)
  function rollFurnaceMaterialDropFromFoe(foe, state, logFn) {
    if(!foe||!state||state.isDead||Number(state.hp)<=0||typeof global.ALCHEMY_DATA==="undefined")return [];
    const cfg = global.ALCHEMY_DATA.furnaceMaterialDropConfig;
    if (!cfg || !cfg.materials) return [];

    const kind = String(foe.kind || "");
    const isHiddenBoss = Boolean(foe.isHiddenBoss) || kind.includes("Boss Ẩn") || kind.includes("Vượt Cấp");
    const isBoss = !isHiddenBoss && kind === "Boss";
    const isElite = !isHiddenBoss && !isBoss && kind === "Tinh Anh";
    const foeTier = isHiddenBoss ? "hiddenBoss" : isBoss ? "boss" : isElite ? "elite" : "normal";
    const floor = Math.max(1, Math.min(9, Math.floor(_alFin(foe.floor||getFloorForState(state),1))));

    const groupPriority = { rare: 0, mid: 1, basic: 2 };
    const candidates = Object.values(cfg.materials)
      .filter((m) => floor >= Number(m.minFloor || 1) && Number(m.dropRates?.[foeTier] || 0) > 0)
      .sort((a, b) => (groupPriority[a.group] ?? 9) - (groupPriority[b.group] ?? 9));

    if (!candidates.length) return [];
    if (!Array.isArray(state.inventory)) state.inventory = [];

    // Xáo trộn nhẹ trong cùng nhóm để không dồn mãi vào 1 ID đầu danh sách
    const byGroup = { rare: [], mid: [], basic: [] };
    candidates.forEach((m) => {
      if (byGroup[m.group]) byGroup[m.group].push(m);
    });
    const ordered = [];
    ["rare", "mid", "basic"].forEach((g) => {
      const arr = byGroup[g];
      if (!arr.length) return;
      const start = Math.floor(Math.random() * arr.length);
      for (let i = 0; i < arr.length; i++) ordered.push(arr[(start + i) % arr.length]);
    });

    const maxDrops = isHiddenBoss ? 2 : 1;
    const dropped = [];
    const itemDataRef = typeof ITEM_DATA !== "undefined" ? ITEM_DATA : global.ITEM_DATA;
    const resolveName = (id) => {
      const found = itemDataRef?.smAndItems?.find((x) => x && x.id === id);
      return found ? found.name : id;
    };

    for (let i = 0; i < ordered.length && dropped.length < maxDrops; i++) {
      const m = ordered[i];
      const chance = Number(m.dropRates[foeTier] || 0);
      if (chance > 0 && Math.random() < chance) {
        state.inventory.push(m.id);
        dropped.push(m.id);
        const grpLabel = cfg.groups?.[m.group]?.label || m.group;
        if (typeof logFn === "function") {
          logFn(`★ [Nguyên Liệu Đúc Lò] Hạ [${foe.name}] thu được [${resolveName(m.id)}] (${grpLabel}) vào Kho Đồ!`);
        }
      }
    }

    if (dropped.length > 0 && typeof global.saveGameState === "function") {
      global.saveGameState(state);
    }
    return dropped;
  }

  const ALCHEMY_SYSTEM = Object.freeze({
    version: "3.1.2",
    SHOP_RARE_LINH_CHANCE,
    LIMITED_DROP_START_IDX,
    MAX_LIMITED_DROPS,
    normalizeState,
    getAlchemyExpReq,
    getOwnedFurnacesInInventory,
    getRealmNameForFloor,
    getFurnaceCapInfo,
    getFurnaceUnlockInfo,
    getLastEquipError: () => lastEquipError,
    equipFurnace,
    unequipFurnace,
    getReadiness,
    getBrewCost,
    getBrewPreview,
    brewPill,
    pickShopFurnaces,
    getFurnaceDropCount,
    canDropFurnace,
    rollFurnaceDropFromFoe,
    rollFurnaceMaterialDropFromFoe,
    getEvilCraftRecipes,
    craftEvilFurnace
  });

  global.ALCHEMY_SYSTEM = ALCHEMY_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
