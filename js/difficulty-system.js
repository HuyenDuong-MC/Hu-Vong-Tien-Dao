/**
 * js/difficulty-system.js — Logic Độ Khó 5 Trụ Cột, Adaptive Soft-Scaling,
 * 3 Cơ Chế Kỹ Năng (deltaTime) & Xử Lý Đan Dược Chuẩn Hóa (v3.1.3)
 * - Zero setInterval: mọi xả độc/bất ổn/huyết nguyệt/trọng thương tính lười bằng timestamp.
 * - Mọi pha phản xạ dùng deltaTime (RAF clamp <= 0.05s) + dọn sạch listener/RAF khi xong hoặc rời màn.
 */
(function (global) {
  "use strict";

  function getCfg() {
    if (typeof DIFFICULTY_CONFIG !== "undefined") return DIFFICULTY_CONFIG;
    return global.DIFFICULTY_CONFIG || null;
  }

  function getStateSafe(explicit) {
    if (explicit) return explicit;
    if (typeof gameState !== "undefined" && gameState) return gameState;
    return global.gameState || null;
  }

  function getSaveFn() {
    if (typeof saveGameState === "function") return saveGameState;
    return typeof global.saveGameState === "function" ? global.saveGameState : null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function getFloorSafe(state) {
    const st = state || getStateSafe();
    const cd = typeof CULTIVATION_DATA !== "undefined" ? CULTIVATION_DATA : global.CULTIVATION_DATA;
    const list = cd?.realmsByBranch?.[st?.branchId || "luyen-khi"] || cd?.realmsByBranch?.["luyen-khi"] || [];
    if (list.length) {
      const idx = clamp(Math.floor(Number(st?.realmIndex || 0)), 0, list.length - 1);
      return clamp(Math.floor(Number(list[idx]?.floor || 1)), 1, 9);
    }
    return clamp(Math.floor(Number(st?.realmIndex || 0) / 9) + 1, 1, 9);
  }

  function getPreset(state) {
    const cfg = getCfg();
    const mode = state?.difficultyMode || cfg?.ACTIVE_DIFFICULTY || "hell";
    return cfg ? cfg.getPreset(mode) : { id: "hell", name: "Địa Ngục", statMult: 1, defeatXpLossRatio: 0.12, tribulationFailDemoteChance: 0, tribulationFailWearAdd: 6, wearChanceMult: 1, instabilityMult: 1, toxicityMult: 1 };
  }

  function canHealHp(state) {
    if (!state || state.isDead) return false;
    const hp = Number(state.hp);
    return Number.isFinite(hp) && hp > 0;
  }

  // Trừ HP chuẩn hóa — KHÔNG dùng Math.max(1,...), kiểm tra tử vong ngay lập tức
  function applyFatalHpDamage(state, rawDmg, reason, logFn) {
    if (!state || state.isDead) return true;
    let curHp = Number(state.hp);
    if (!Number.isFinite(curHp)) {
      if (typeof console !== "undefined") console.warn("[DIFFICULTY_SYSTEM] Invalid HP detected:", state.hp, reason);
      curHp = 0;
    }
    const dmg = Math.max(0, Math.round(Number(rawDmg) || 0));
    state.hp = Math.max(0, curHp - dmg);
    if (state.hp <= 0) {
      state.hp = 0;
      const killFn = typeof killPlayer === "function" ? killPlayer : global.killPlayer;
      if (typeof killFn === "function" && (!global.gameState || state === global.gameState)) {
        killFn(reason || "Khí huyết cạn kiệt — thân thể ngã xuống giữa Hư Võng chi Địa.");
      } else {
        cleanupAll();
        if (typeof LOI_MINIGAME !== "undefined" && typeof LOI_MINIGAME.cancel === "function") {
          LOI_MINIGAME.cancel();
        }
        state.isDead = true;
        state.deathReason = reason || "Khí huyết cạn kiệt — thân thể ngã xuống giữa Hư Võng chi Địa.";
        state.currentFoe = null;
        state.activeTribulation = null;
        if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
          MUSIC_PLAYER.syncCombatBgm(state);
        }
        if (typeof logFn === "function") logFn(`TỬ VONG: ${state.deathReason}`);
        const saveFn = getSaveFn();
        if (saveFn) saveFn(state);
      }
      return true;
    }
    return false;
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    const cfg = getCfg();
    const validModes = cfg ? Object.keys(cfg.PRESETS) : ["normal", "hell", "abyss"];
    state.difficultyMode = validModes.includes(state.difficultyMode)
      ? state.difficultyMode
      : (cfg?.ACTIVE_DIFFICULTY || "hell");

    const inj = Number(state.injuryUntil);
    state.injuryUntil = Number.isFinite(inj) && inj > 0 ? Math.floor(inj) : 0;

    state.pillToxicity = clamp(Math.round((Number(state.pillToxicity) || 0) * 10) / 10, 0, 120);
    const toxT = Number(state.toxicityLastTick);
    state.toxicityLastTick = Number.isFinite(toxT) && toxT >= 0 ? Math.floor(toxT) : 0;

    state.meridianInstability = clamp(Math.round((Number(state.meridianInstability) || 0) * 10) / 10, 0, 100);
    const insT = Number(state.instabilityLastTick);
    state.instabilityLastTick = Number.isFinite(insT) && insT >= 0 ? Math.floor(insT) : 0;

    const rawWear = state.furnaceWear && typeof state.furnaceWear === "object" ? state.furnaceWear : {};
    const cleanWear = {};
    Object.keys(rawWear).forEach((fid) => {
      if (!fid || typeof fid !== "string") return;
      const w = clamp(Math.floor(Number(rawWear[fid]) || 0), 0, 100);
      if (w > 0) cleanWear[fid] = w;
    });
    state.furnaceWear = cleanWear;

    const rawBuffs = Array.isArray(state.activePillBuffs) ? state.activePillBuffs : [];
    state.activePillBuffs = rawBuffs
      .filter((b) => b && typeof b === "object" && typeof b.id === "string" && b.id.trim())
      .map((b) => ({
        id: b.id.trim(),
        name: String(b.name || b.id),
        atkPct: Number(b.atkPct || 0),
        defPct: Number(b.defPct || 0),
        hpPct: Number(b.hpPct || 0),
        qiRatePct: Number(b.qiRatePct || 0),
        breakthroughBonusPct: Number(b.breakthroughBonusPct || 0),
        dmgReducePct: Number(b.dmgReducePct || 0),
        hazardResist: Boolean(b.hazardResist),
        remainingTurns: b.remainingTurns != null ? Math.max(0, Math.floor(Number(b.remainingTurns) || 0)) : null,
        expiresAt: b.expiresAt != null ? Math.max(0, Math.floor(Number(b.expiresAt) || 0)) : 0
      }))
      .filter((b) => (b.remainingTurns == null || b.remainingTurns > 0) && (b.expiresAt === 0 || b.expiresAt > 0));

    return state;
  }

  function setDifficultyMode(mode, state, logFn) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg || !cfg.PRESETS[mode]) return false;
    normalizeState(st);
    st.difficultyMode = mode;
    if (typeof logFn === "function") {
      logFn(`[Độ Khó] Đã chuyển chế độ sang [${cfg.PRESETS[mode].name}].`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return true;
  }

  // =========================================================================
  // HUYẾT NGUYỆT (tính lười bằng phép chia dư Date.now(), 5 phút / 30 phút thực)
  // =========================================================================
  function getBloodMoonStatus(nowMs = Date.now()) {
    const cfg = getCfg()?.BLOOD_MOON || { cycleMs: 1800000, activeMs: 300000, foeAtkMult: 1.5, taintMult: 1.35, rareDropMult: 2 };
    const now = Math.max(0, Math.floor(Number(nowMs) || Date.now()));
    const pos = now % cfg.cycleMs;
    const active = pos < cfg.activeMs;
    return {
      active,
      remainingMs: active ? cfg.activeMs - pos : 0,
      nextInMs: active ? 0 : cfg.cycleMs - pos,
      foeAtkMult: active ? cfg.foeAtkMult : 1,
      taintMult: active ? cfg.taintMult : 1,
      rareDropMult: active ? cfg.rareDropMult : 1
    };
  }

  // =========================================================================
  // TÍNH LƯỜI TIMESTAMP: Trọng Thương, Đan Độc, Bất Ổn Kinh Mạch, Buff Đan
  // =========================================================================
  function syncLazyTimers(state, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg) return st;
    normalizeState(st);
    const now = Math.floor(Number(nowMs) || Date.now());

    // 1. Trọng Thương hết hạn
    if (st.injuryUntil > 0 && now >= st.injuryUntil) {
      st.injuryUntil = 0;
    }

    // 2. Xả Đan Độc theo timestamp (Tâm Pháp giải độc tăng tốc xả)
    const toxCfg = cfg.ALCHEMY_HARDCORE;
    const mindStats = (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function")
      ? MIND_METHODS_SYSTEM.getActiveBonuses(st).stats
      : null;
    const mindToxSpeedMult = 1 + Number(mindStats?.toxicityReducePct || 0) / 100;
    if (st.pillToxicity > 0) {
      if (st.toxicityLastTick > 0 && now > st.toxicityLastTick) {
        const intervals = Math.floor((now - st.toxicityLastTick) / toxCfg.decayIntervalMs);
        if (intervals > 0) {
          const decay = intervals * toxCfg.decayPerInterval * mindToxSpeedMult;
          st.pillToxicity = Math.max(0, Math.round((st.pillToxicity - decay) * 10) / 10);
          st.toxicityLastTick += intervals * toxCfg.decayIntervalMs;
        }
      } else {
        st.toxicityLastTick = now;
      }
    } else {
      st.toxicityLastTick = now;
    }

    // 3. Xả Bất Ổn Kinh Mạch theo timestamp
    const insCfg = cfg.CULTIVATION_INSTABILITY;
    if (st.meridianInstability > 0) {
      if (st.instabilityLastTick > 0 && now > st.instabilityLastTick) {
        const intervals = Math.floor((now - st.instabilityLastTick) / insCfg.decayIntervalMs);
        if (intervals > 0) {
          st.meridianInstability = Math.max(0, Math.round((st.meridianInstability - intervals * insCfg.decayPerInterval) * 10) / 10);
          st.instabilityLastTick += intervals * insCfg.decayIntervalMs;
        }
      } else {
        st.instabilityLastTick = now;
      }
    } else {
      st.instabilityLastTick = now;
    }

    // 4. Lọc hết hạn Buff Đan (theo expiresAt hoặc remainingTurns)
    st.activePillBuffs = st.activePillBuffs.filter((b) => {
      if (b.expiresAt > 0 && now >= b.expiresAt) return false;
      if (b.remainingTurns != null && b.remainingTurns <= 0) return false;
      return true;
    });

    return st;
  }

  function getFloorHazardStatus(state, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg) return { active: false, resisted: false, hazard: null };
    const floor = getFloorSafe(st);
    const hazard = cfg.FLOOR_HAZARDS[floor] || null;
    if (!hazard) return { active: false, resisted: false, hazard: null };

    const now = Math.floor(Number(nowMs) || Date.now());
    const buffResist = (st.activePillBuffs || []).some(
      (b) => b.hazardResist && (b.expiresAt === 0 || b.expiresAt > now) && (b.remainingTurns == null || b.remainingTurns > 0)
    );
    const mindStats = (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function")
      ? MIND_METHODS_SYSTEM.getActiveBonuses(st).stats
      : null;
    const mindResist = Boolean(mindStats && Number(mindStats[hazard.resistKey] || 0) >= 8);
    const resisted = buffResist || mindResist;

    return { active: true, resisted, hazard, resistSource: buffResist ? "Đan Hộ Thân" : (mindResist ? "Tâm Pháp" : "") };
  }

  // Tổng hợp chỉ số hiệu lực (Trọng Thương + Buff Đan activePillBuffs + Chướng Khí + Bất Ổn)
  function getEffectiveStats(state, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    const now = Math.floor(Number(nowMs) || Date.now());
    if (!st || !cfg) {
      return {
        injured: false, injuryRemainingMs: 0, injuryPenalty: 0,
        pillBuffs: { atkPct: 0, defPct: 0, hpPct: 0, qiRatePct: 0, breakthroughBonusPct: 0, dmgReducePct: 0, hazardResist: false },
        hazardStatus: { active: false, resisted: false, hazard: null },
        qiSlowPenalty: 0, atkMult: 1, defBonusPct: 0, hpMult: 1, qiMult: 1, breakthroughBonusPct: 0, dmgReducePct: 0
      };
    }

    syncLazyTimers(st, now);

    const injured = st.injuryUntil > now;
    const injuryRemainingMs = injured ? st.injuryUntil - now : 0;
    const injuryPenalty = injured ? cfg.COMBAT_PENALTIES.injuryStatPenalty : 0;

    const pillBuffs = {
      atkPct: 0,
      defPct: 0,
      hpPct: 0,
      qiRatePct: 0,
      breakthroughBonusPct: 0,
      dmgReducePct: 0,
      hazardResist: false
    };
    (st.activePillBuffs || []).forEach((b) => {
      pillBuffs.atkPct += Number(b.atkPct || 0);
      pillBuffs.defPct += Number(b.defPct || 0);
      pillBuffs.hpPct += Number(b.hpPct || 0);
      pillBuffs.qiRatePct += Number(b.qiRatePct || 0);
      pillBuffs.breakthroughBonusPct += Number(b.breakthroughBonusPct || 0);
      pillBuffs.dmgReducePct = Math.max(pillBuffs.dmgReducePct, Number(b.dmgReducePct || 0));
      if (b.hazardResist) pillBuffs.hazardResist = true;
    });

    const hazardStatus = getFloorHazardStatus(st, now);
    const hazAtkPen = hazardStatus.active && !hazardStatus.resisted ? Number(hazardStatus.hazard.atkPenaltyPct || 0) : 0;
    const hazDefPen = hazardStatus.active && !hazardStatus.resisted ? Number(hazardStatus.hazard.defPenaltyPct || 0) : 0;
    const hazDodgePen = hazardStatus.active && !hazardStatus.resisted ? Number(hazardStatus.hazard.dodgePenalty || 0) : 0;

    const qiSlowPenalty = st.meridianInstability >= cfg.CULTIVATION_INSTABILITY.slowThreshold
      ? cfg.CULTIVATION_INSTABILITY.slowQiPenalty
      : 0;

    const atkMult = Math.max(0.35, (1 + pillBuffs.atkPct - hazAtkPen) * (1 - injuryPenalty));
    const defBonusPct = pillBuffs.defPct - hazDefPen - injuryPenalty * 0.5;
    const hpMult = Math.max(0.50, (1 + pillBuffs.hpPct) * (1 - injuryPenalty));
    const qiMult = Math.max(0.30, (1 + pillBuffs.qiRatePct) * (1 - qiSlowPenalty) * (1 - injuryPenalty * 0.5));

    return {
      injured,
      injuryRemainingMs,
      injuryPenalty,
      pillBuffs,
      hazardStatus,
      hazDodgePen,
      qiSlowPenalty,
      atkMult,
      defBonusPct,
      hpMult,
      qiMult,
      breakthroughBonusPct: pillBuffs.breakthroughBonusPct,
      dmgReducePct: pillBuffs.dmgReducePct
    };
  }

  function tickActivePillBuffs(state, count = 1) {
    const st = state || getStateSafe();
    if (!st || !Array.isArray(st.activePillBuffs) || !st.activePillBuffs.length) return;
    const dec = Math.max(1, Math.floor(Number(count) || 1));
    st.activePillBuffs.forEach((b) => {
      if (b.remainingTurns != null) {
        b.remainingTurns = Math.max(0, b.remainingTurns - dec);
      }
    });
    st.activePillBuffs = st.activePillBuffs.filter((b) => b.remainingTurns == null || b.remainingTurns > 0);
  }

  // =========================================================================
  // TRỤ CỘT 1: ADAPTIVE SOFT-SCALING + 5 TỪ TỐ QUÁI + UY ÁP + TRỌNG THƯƠNG
  // =========================================================================
  function computePlayerCombatPower(state) {
    const st = state || getStateSafe();
    if (!st) return 140;
    const maxHp = Math.max(50, Number(st.maxHp || 100));
    const str = Number(st.attrs?.sucManh || 10);
    const body = Number(st.attrs?.canCot || 10);
    const linh = Number(st.attrs?.linhLuc || 10);
    const floor = getFloorSafe(st);
    const mindStats = (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function")
      ? MIND_METHODS_SYSTEM.getActiveBonuses(st).stats
      : null;
    const mindAtkMult = 1 + Number(mindStats?.atkPct || 0) / 100;
    const mindDefMult = 1 + Number(mindStats?.defPct || 0) / 100;
    const softStart = (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.softCapStart)) || 550;
    const defSoftSlope = (typeof ATTR_SYSTEM !== "undefined" && Number.isFinite(Number(ATTR_SYSTEM?.config?.defPowerSoftSlope)))
      ? Number(ATTR_SYSTEM.config.defPowerSoftSlope)
      : 0.002;
    const atkPower = (14 + str * 0.75 + body * 0.35 + linh * 0.45) * (1 + (floor - 1) * 0.30) * mindAtkMult;
    const defPower = (1 + Math.min(softStart, body) * 0.008 + Math.max(0, body - softStart) * defSoftSlope) * mindDefMult;
    return Math.round((maxHp * 0.55 + atkPower * 2.4) * defPower);
  }

  function classifyFoeTier(foe) {
    const kind = String(foe?.kind || "");
    if (Boolean(foe?.isHiddenBoss) || kind.includes("Boss Ẩn") || kind.includes("Vượt Cấp")) return "hiddenBoss";
    if (kind === "Boss") return "boss";
    if (kind === "Tinh Anh") return "elite";
    return "normal";
  }

  function pickRandomAffixes(count) {
    const cfg = getCfg();
    if (!cfg || count <= 0) return [];
    const pool = Object.values(cfg.MONSTER_AFFIXES);
    const chosen = [];
    const used = new Set();
    let guard = 0;
    while (chosen.length < count && used.size < pool.length && guard < 30) {
      guard += 1;
      const p = pool[Math.floor(Math.random() * pool.length)];
      if (!used.has(p.id)) {
        used.add(p.id);
        chosen.push(p.id);
      }
    }
    return chosen;
  }

  function scaleFoeForDifficulty(foe, state, nowMs = Date.now()) {
    const cfg = getCfg();
    const st = state || getStateSafe();
    if (!foe || !cfg || !st) return foe;

    const preset = getPreset(st);
    const floor = clamp(Math.floor(Number(foe.floor || getFloorSafe(st) || 1)), 1, 9);
    const tierKey = classifyFoeTier(foe);
    const tierSpec = cfg.STAT_CURVE.tiers[tierKey] || cfg.STAT_CURVE.tiers.normal;
    const curveHp = Number(cfg.STAT_CURVE.floorHpMult[floor - 1] || 1);
    const curveAtk = Number(cfg.STAT_CURVE.floorAtkMult[floor - 1] || 1);
    const floorDefPct = Number(cfg.STAT_CURVE.floorDefPct[floor - 1] || 0);

    // Adaptive Soft-Scaling (chỉ tăng khi vượt chuẩn tầng, có hệ số mềm + trần theo tầng)
    const baseline = Number(cfg.ADAPTIVE_SCALING.baselinePowerByFloor[floor - 1] || 140);
    const playerPower = computePlayerCombatPower(st);
    const excessRatio = Math.max(0, playerPower / Math.max(1, baseline) - 1);
    const softCoeff = Number(cfg.ADAPTIVE_SCALING.softCoeff[tierKey] || 0.20);
    const maxCap = Number(cfg.ADAPTIVE_SCALING.maxBonusByFloor[floor - 1] || 0.25);
    const adaptiveBonus = Math.min(maxCap, excessRatio * softCoeff);

    const bm = getBloodMoonStatus(nowMs);
    const hpFactor = preset.statMult * curveHp * tierSpec.hpMult * (1 + adaptiveBonus);
    const atkFactor = preset.statMult * curveAtk * tierSpec.atkMult * (1 + adaptiveBonus * 0.85) * bm.foeAtkMult;

    foe.floor = floor;
    foe.difficultyTier = tierKey;
    foe.adaptiveBonusPct = Math.round(adaptiveBonus * 100);
    foe.maxHp = Math.max(12, Math.round(Number(foe.maxHp || foe.hp || 30) * hpFactor));
    foe.hp = foe.maxHp;
    foe.atk = Math.max(4, Math.round(Number(foe.atk || 6) * atkFactor));
    foe.defPct = clamp(floorDefPct + (tierKey === "boss" ? 0.05 : tierKey === "hiddenBoss" ? 0.08 : 0), 0, 0.48);
    if (!Array.isArray(foe.affixes) || foe.affixes.length === 0) {
      foe.affixes = pickRandomAffixes(tierSpec.affixCount);
    }
    foe.affixesDispelled = false;
    foe.burnTicks = 0;
    return foe;
  }

  // Uy Áp: đánh vượt tầng HOẶC thiếu Tâm Pháp chuẩn bậc của tầng hiện tại
  function getSuppressionStatus(state, foe) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg || !foe) {
      return { active: false, reasons: [], dmgDealtMult: 1, dmgTakenMult: 1, missChance: 0 };
    }
    const playerFloor = getFloorSafe(st);
    const foeFloor = Math.max(1, Math.floor(Number(foe.floor || playerFloor)));
    const isOverleveled = foeFloor > playerFloor || String(foe.kind || "").includes("Vượt Cấp");

    let missingMindGrade = false;
    if (playerFloor >= 2 && typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_CATALOG !== "undefined") {
      const gate = MIND_METHODS_SYSTEM.getGateForRealm(st.realmIndex || 0, { floor: playerFloor });
      const myBranch = MIND_METHODS_SYSTEM.getMindBranchForGameBranch(st.branchId);
      const hasMatchingGrade = (st.mindMethods || []).some((id) => {
        const m = MIND_METHODS_CATALOG.getById(id);
        return m && m.branch === myBranch && m.gradeRank >= gate.requiredGrade;
      });
      if (!hasMatchingGrade) missingMindGrade = true;
    }

    const reasons = [];
    if (isOverleveled) reasons.push("Vượt tầng");
    if (missingMindGrade) reasons.push("Thiếu Tâm Pháp chuẩn bậc");
    const active = reasons.length > 0;
    return {
      active,
      reasons,
      dmgDealtMult: active ? (1 - cfg.SUPPRESSION_RULES.dmgDealtPenalty) : 1,
      dmgTakenMult: active ? (1 + cfg.SUPPRESSION_RULES.dmgTakenIncrease) : 1,
      missChance: active ? cfg.SUPPRESSION_RULES.missChance : 0
    };
  }

  function applyAffixOnPlayerHit(foe, dealtDmg, state, logFn) {
    const cfg = getCfg();
    if (!foe || !state || !cfg || state.isDead || foe.affixesDispelled || !Array.isArray(foe.affixes) || dealtDmg <= 0) return 0;
    if (foe.affixes.includes("phan-chan")) {
      const af = cfg.MONSTER_AFFIXES["phan-chan"];
      const ratio = af.reflectMin + Math.random() * (af.reflectMax - af.reflectMin);
      const reflectDmg = Math.max(1, Math.round(dealtDmg * ratio));
      if (typeof logFn === "function") {
        logFn(`[🛡 Phản Chấn] ${foe.name} phản lại ${reflectDmg} sát thương (${Math.round(ratio * 100)}%)!`);
      }
      applyFatalHpDamage(state, reflectDmg, `Bị [Phản Chấn] của ${foe.name} đánh nát khí huyết.`, logFn);
      return reflectDmg;
    }
    return 0;
  }

  function getAffixCombatMods(foe) {
    const cfg = getCfg();
    const out = { armorPenPct: 0, atkMult: 1, extraHitChance: 0, hasLifesteal: false, hasBurn: false };
    if (!foe || !cfg || foe.affixesDispelled || !Array.isArray(foe.affixes)) return out;
    if (foe.affixes.includes("pha-giap")) {
      out.armorPenPct = cfg.MONSTER_AFFIXES["pha-giap"].armorPenPct;
    }
    if (foe.affixes.includes("cuong-no")) {
      const af = cfg.MONSTER_AFFIXES["cuong-no"];
      const hpRatio = Number(foe.hp || 0) / Math.max(1, Number(foe.maxHp || 1));
      if (hpRatio <= af.hpThreshold) {
        out.atkMult = 1 + af.atkBonus;
        out.extraHitChance = af.extraHitChance;
      }
    }
    out.hasLifesteal = foe.affixes.includes("hut-hon");
    out.hasBurn = foe.affixes.includes("thieu-mach");
    return out;
  }

  function applyAffixOnFoeHit(foe, dmgDealt, state, logFn) {
    const cfg = getCfg();
    if (!foe || !state || !cfg || state.isDead || foe.affixesDispelled || !Array.isArray(foe.affixes) || dmgDealt <= 0) return;
    if (foe.affixes.includes("hut-hon")) {
      const af = cfg.MONSTER_AFFIXES["hut-hon"];
      const heal = Math.max(2, Math.round(dmgDealt * af.lifesteal));
      foe.hp = Math.min(Number(foe.maxHp || foe.hp), Number(foe.hp || 0) + heal);
      state.ghostTaint = clamp(Number(state.ghostTaint || 0) + af.ghostAdd, 0, 100);
      state.mutTaint = clamp(Number(state.mutTaint || 0) + af.mutAdd, 0, 100);
      if (typeof logFn === "function") {
        logFn(`[🩸 Hút Hồn] ${foe.name} hồi +${heal} HP, thấm +${af.ghostAdd} Quỷ & +${af.mutAdd} Dị Hóa!`);
      }
    }
    if (foe.affixes.includes("thieu-mach")) {
      const af = cfg.MONSTER_AFFIXES["thieu-mach"];
      state.burnTicks = Math.max(Number(state.burnTicks || 0), af.dotTicks);
      if (typeof logFn === "function") {
        logFn(`[🔥 Thiêu Mạch] Kinh mạch bốc cháy (${Math.round(af.dotMaxHpPct * 100)}% HP/nhịp trong ${af.dotTicks} nhịp)!`);
      }
    }
  }

  function tickCombatStatusEffects(state, logFn, dtSec = 1) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg || st.isDead) return true;
    const maxHp = Math.max(50, Number(st.maxHp || 100));

    // Thiêu Mạch DoT
    if (Number(st.burnTicks || 0) > 0) {
      const dot = Math.max(2, Math.round(maxHp * cfg.MONSTER_AFFIXES["thieu-mach"].dotMaxHpPct));
      st.burnTicks = Math.max(0, Number(st.burnTicks) - 1);
      if (typeof logFn === "function") {
        logFn(`[🔥 Thiêu Mạch] Cháy kinh mạch -${dot} HP (còn ${st.burnTicks} nhịp).`);
      }
      if (applyFatalHpDamage(st, dot, "Thiêu Mạch đốt cạn khí huyết mà chết.", logFn)) return true;
    }

    // Độc Phát khi Đan Độc >= 100% (rút máu theo deltaTime khi vào trận + giảm Đạo Tâm)
    if (Number(st.pillToxicity || 0) >= cfg.ALCHEMY_HARDCORE.outbreakThreshold) {
      const sec = Math.max(0.5, Number(dtSec) || 1);
      const loss = Math.max(3, Math.round(maxHp * cfg.ALCHEMY_HARDCORE.outbreakHpPctPerSec * sec));
      const sanLoss = cfg.ALCHEMY_HARDCORE.outbreakSanityLoss;
      st.sanity = Math.max(0, Number(st.sanity || 0) - sanLoss);
      if (typeof logFn === "function") {
        logFn(`☠ [Độc Phát] Đan Độc ${Math.round(st.pillToxicity)}% bùng phát: -${loss} HP, -${sanLoss} Minh Tâm!`);
      }
      if (applyFatalHpDamage(st, loss, "Đan Độc bùng phát ăn mòn cạn khí huyết.", logFn)) return true;
    }

    // Chướng Khí Tầng T3+
    const haz = getFloorHazardStatus(st);
    if (haz.active && !haz.resisted && haz.hazard) {
      const h = haz.hazard;
      if (h.hpDotPct) {
        const dot = Math.max(2, Math.round(maxHp * h.hpDotPct));
        if (typeof logFn === "function") logFn(`[${h.icon} ${h.name}] Chướng khí ăn mòn -${dot} HP.`);
        if (applyFatalHpDamage(st, dot, `Chướng khí [${h.name}] ăn mòn cạn khí huyết.`, logFn)) return true;
      }
      if (h.taintPerTurn) {
        st.ghostTaint = clamp(Number(st.ghostTaint || 0) + h.taintPerTurn, 0, 100);
      }
      if (h.toxAdd) {
        st.pillToxicity = clamp(Number(st.pillToxicity || 0) + h.toxAdd, 0, 120);
      }
      if (h.sanityDrain) {
        st.sanity = Math.max(0, Number(st.sanity || 0) - h.sanityDrain);
      }
      if (h.instabAdd) {
        st.meridianInstability = clamp(Number(st.meridianInstability || 0) + h.instabAdd, 0, 100);
      }
    }
    return Boolean(st.isDead);
  }

  // Phạt thua trận — KHÔNG tự hồi 25% HP khi đã về 0 HP (chống bug bất tử giả)
  function applyDefeatPenalty(state, reason, logFn, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg) return null;
    normalizeState(st);
    const preset = getPreset(st);
    const now = Math.floor(Number(nowMs) || Date.now());

    st.injuryUntil = now + cfg.COMBAT_PENALTIES.injuryDurationMs;
    const curXp = Math.max(0, Math.floor(Number(st.xp || 0)));
    const xpLost = Math.floor(curXp * preset.defeatXpLossRatio);
    st.xp = Math.max(0, curXp - xpLost);
    st.burnTicks = 0;

    if (st.isDead || !Number.isFinite(Number(st.hp)) || Number(st.hp) <= 0) {
      applyFatalHpDamage(st, 0, reason || "Thất bại trong giao chiến — khí huyết cạn kiệt.", logFn);
      return { injuryUntil: st.injuryUntil, xpLost, killed: true };
    }

    st.currentFoe = null;
    cancelBossParry();
    if (typeof MUSIC_PLAYER !== "undefined" && typeof MUSIC_PLAYER.syncCombatBgm === "function") {
      MUSIC_PLAYER.syncCombatBgm(st);
    }
    if (typeof logFn === "function") {
      logFn(`🩸 [Thất Bại • ${preset.name}] Trọng Thương Ngũ Tạng 3 phút (-30% toàn chỉ số), tổn thất -${xpLost} Tu Vi (${Math.round(preset.defeatXpLossRatio * 100)}%)!`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return { injuryUntil: st.injuryUntil, xpLost, killed: false };
  }

  function getHealInjuryCost(state) {
    const cfg = getCfg()?.COMBAT_PENALTIES || { healInjuryLinhThachBase: 120, healInjuryLinhThachPerFloor: 60 };
    const fl = getFloorSafe(state);
    return cfg.healInjuryLinhThachBase + (fl - 1) * cfg.healInjuryLinhThachPerFloor;
  }

  function healInjuryWithLinhThach(state, logFn, nowMs = Date.now()) {
    const st = state || getStateSafe();
    if (!st || st.isDead) return false;
    normalizeState(st);
    const now = Math.floor(Number(nowMs) || Date.now());
    if (st.injuryUntil <= now) return false;
    const cost = getHealInjuryCost(st);
    const curLt = typeof ECONOMY_HELPERS !== "undefined" ? ECONOMY_HELPERS.getLinhThach(st) : Number(st.linhThach || 0);
    if (curLt < cost) {
      if (typeof logFn === "function") logFn(`[Chữa Trọng Thương] Cần ${cost} Linh Thạch Hạ để điều trị.`);
      return false;
    }
    if (typeof ECONOMY_HELPERS !== "undefined") ECONOMY_HELPERS.addLinhThach(st, -cost);
    else st.linhThach = Math.max(0, Math.floor(Number(st.linhThach || 0)) - cost);
    st.injuryUntil = 0;
    if (typeof logFn === "function") logFn(`✨ [Chữa Trọng Thương] Tốn ${cost} Linh Thạch Hạ hóa giải hoàn toàn Trọng Thương Ngũ Tạng!`);
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return true;
  }

  // =========================================================================
  // TRỤ CỘT 2: BẤT ỔN KINH MẠCH (TẨU HỎA NHẬP MA)
  // =========================================================================
  function onCultivateInstability(state, logFn, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.CULTIVATION_INSTABILITY;
    if (!st || !cfg || st.isDead) return { gained: 0, exploded: false };
    syncLazyTimers(st, nowMs);
    const preset = getPreset(st);

    let gain = 0;
    const taint = Math.max(Number(st.ghostTaint || 0), Number(st.mutTaint || 0));
    if (taint >= cfg.highTaintThreshold) {
      gain += Math.round(cfg.gainOnHighTaint * preset.instabilityMult);
    }

    // Ép tu Tâm Pháp vượt bậc tầng hiện tại
    if (st.activeMindMethod && typeof MIND_METHODS_CATALOG !== "undefined") {
      const m = MIND_METHODS_CATALOG.getById(st.activeMindMethod);
      const floor = getFloorSafe(st);
      if (m && m.gradeRank > floor + 1) {
        gain += Math.round(cfg.gainOnOverGradeMindMethod * preset.instabilityMult);
      }
    }

    if (gain <= 0) return { gained: 0, exploded: false, current: st.meridianInstability };

    st.meridianInstability = clamp(Math.round(st.meridianInstability + gain), 0, 100);
    st.instabilityLastTick = Math.floor(Number(nowMs) || Date.now());

    if (st.meridianInstability >= cfg.explodeThreshold) {
      const maxHp = Math.max(50, Number(st.maxHp || 100));
      const hpLoss = Math.max(10, Math.round(maxHp * cfg.explodeHpLossPct));
      const xpLoss = Math.floor(Math.max(0, Number(st.xp || 0)) * cfg.explodeXpLossPct);
      st.xp = Math.max(0, Number(st.xp || 0) - xpLoss);
      st.meridianInstability = cfg.resetAfterExplode;
      if (typeof logFn === "function") {
        logFn(`💥 [TẨU HỎA NHẬP MA] Kinh mạch vỡ loạn! Mất -${hpLoss} HP, -${xpLoss} Tu Vi dư (Bất Ổn hạ về ${cfg.resetAfterExplode}%).`);
      }
      applyFatalHpDamage(st, hpLoss, "Tẩu Hỏa Nhập Ma — kinh mạch nổ tung cạn kiệt khí huyết.", logFn);
      return { gained: gain, exploded: true, hpLoss, xpLoss, current: st.meridianInstability };
    }

    if (st.meridianInstability >= cfg.slowThreshold && typeof logFn === "function") {
      logFn(`⚠ [Bất Ổn Kinh Mạch ${st.meridianInstability}%] Tốc độ tu luyện giảm -35% — hãy Tĩnh Tâm hoặc uống Thanh Tâm Đan!`);
    }
    return { gained: gain, exploded: false, current: st.meridianInstability };
  }

  function reduceInstabilityOnCalm(state, logFn, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.CULTIVATION_INSTABILITY;
    if (!st || !cfg) return 0;
    syncLazyTimers(st, nowMs);
    const before = st.meridianInstability;
    if (before <= 0) return 0;
    st.meridianInstability = Math.max(0, Math.round(before - cfg.calmReduce));
    const delta = before - st.meridianInstability;
    if (delta > 0 && typeof logFn === "function") {
      logFn(`[Tĩnh Tâm] Ổn định kinh mạch -${delta}% Bất Ổn (còn ${st.meridianInstability}%).`);
    }
    return delta;
  }

  // =========================================================================
  // TRỤ CỘT 3 & VÁ 100% ĐAN DƯỢC: ĐAN ĐỘC + NHỜN DƯỢC + BUFF ĐAN + HAO MÒN LÒ
  // =========================================================================
  function getPillToxicityGain(item, state) {
    const cfg = getCfg()?.ALCHEMY_HARDCORE;
    if (!cfg || !item) return 0;
    const patch = getCfg().getPillPatch(item.id);
    if (patch && patch.toxicityImmune) return 0;
    const isPillLike = Boolean(item.isPill || /Đan|Hoàn|Cao|Lộ/i.test(String(item.name || "") + " " + String(item.tag || "")));
    if (!isPillLike) return 0;

    const preset = getPreset(state);
    const tierIdx = Number(item.tierIndex != null ? item.tierIndex : (item.rarity === "Thiên" || item.rarity === "Địa" ? 5 : 2));
    const range = tierIdx <= cfg.lowMaxTierIdx ? cfg.lowToxicityRange : cfg.highToxicityRange;
    const base = Math.round((range[0] + range[1]) / 2);
    const beatMult = Number(item._beatToxicityMult || 1);
    return Math.max(2, Math.round(base * preset.toxicityMult * beatMult));
  }

  // Gọi trong useSmOrItem: trả về hệ số Nhờn Dược (1.0 hoặc 0.4), áp dụng patch đan (cureInjury/toxicity/instability/activePillBuffs), và cộng Đan Độc
  function applyPillConsumption(item, state, logFn, nowMs = Date.now()) {
    const st = state || getStateSafe();
    const cfg = getCfg();
    if (!st || !cfg || !item || st.isDead || Number(st.hp) <= 0) return { effMult: 1, toleranceActive: false, notes: [], toxicityAdded: 0 };
    syncLazyTimers(st, nowMs);

    const patch = cfg.getPillPatch(item.id);
    const toxCfg = cfg.ALCHEMY_HARDCORE;
    const isDetox = Boolean(patch && patch.toxicityImmune);
    const toleranceActive = !isDetox && st.pillToxicity >= toxCfg.toleranceThreshold;
    const effMult = toleranceActive ? toxCfg.toleranceEffectMult : 1;
    const notes = [];
    const now = Math.floor(Number(nowMs) || Date.now());

    // 1. Giải Trọng Thương Ngũ Tạng
    if (patch?.cureInjury && st.injuryUntil > now) {
      st.injuryUntil = 0;
      notes.push("Hóa giải Trọng Thương Ngũ Tạng");
    }

    // 2. Hồi % HP phụ trợ cho các đan cũ chỉ hồi phẳng nhỏ (chặn cứng khi đã chết hoặc HP <= 0)
    if (patch?.hpGainPctExtra && canHealHp(st)) {
      const maxHp = Math.max(50, Number(st.maxHp || 100));
      const extraHp = Math.max(1, Math.round(maxHp * patch.hpGainPctExtra * effMult));
      st.hp = Math.min(maxHp, Number(st.hp || 0) + extraHp);
      notes.push(`+${extraHp} HP bổ trợ`);
    }

    // 3. Xả Đan Độc
    if (patch?.toxicityReduce && st.pillToxicity > 0) {
      const before = st.pillToxicity;
      st.pillToxicity = Math.max(0, Math.round((before - patch.toxicityReduce) * 10) / 10);
      notes.push(`-${Math.round(before - st.pillToxicity)}% Đan Độc`);
    }

    // 4. Giảm Bất Ổn Kinh Mạch
    if (patch?.instabilityReduce && st.meridianInstability > 0) {
      const before = st.meridianInstability;
      st.meridianInstability = Math.max(0, Math.round(before - patch.instabilityReduce));
      notes.push(`-${before - st.meridianInstability}% Bất Ổn Kinh Mạch`);
    }

    // 5. Gắn Buff vào state.activePillBuffs (được đọc bởi getEffectiveStats & combat/cultivate/breakthrough)
    if (patch?.buff) {
      const b = patch.buff;
      const entry = {
        id: b.id,
        name: b.name,
        atkPct: b.atkPct ? Math.round(b.atkPct * effMult * 100) / 100 : 0,
        defPct: b.defPct ? Math.round(b.defPct * effMult * 100) / 100 : 0,
        hpPct: b.hpPct ? Math.round(b.hpPct * effMult * 100) / 100 : 0,
        qiRatePct: b.qiRatePct ? Math.round(b.qiRatePct * effMult * 100) / 100 : 0,
        breakthroughBonusPct: b.breakthroughBonusPct ? Math.round(b.breakthroughBonusPct * effMult * 100) / 100 : 0,
        dmgReducePct: b.dmgReducePct ? Math.round(b.dmgReducePct * effMult * 100) / 100 : 0,
        hazardResist: Boolean(b.hazardResist),
        remainingTurns: b.remainingTurns != null ? b.remainingTurns : null,
        expiresAt: b.durationMs ? now + b.durationMs : 0
      };
      st.activePillBuffs = (st.activePillBuffs || []).filter((x) => x.id !== entry.id);
      st.activePillBuffs.push(entry);
      const buffParts = [];
      if (entry.atkPct) buffParts.push(`+${Math.round(entry.atkPct * 100)}% Công`);
      if (entry.defPct) buffParts.push(`+${Math.round(entry.defPct * 100)}% Thủ`);
      if (entry.dmgReducePct) buffParts.push(`-${Math.round(entry.dmgReducePct * 100)}% ST nhận`);
      if (entry.qiRatePct) buffParts.push(`+${Math.round(entry.qiRatePct * 100)}% Tốc Tu`);
      if (entry.breakthroughBonusPct) buffParts.push(`+${Math.round(entry.breakthroughBonusPct * 100)}% Đột Phá`);
      if (entry.hazardResist) buffParts.push("Kháng Chướng Khí");
      notes.push(`Buff [${entry.name}: ${buffParts.join(", ")} · ${entry.remainingTurns || 0} lượt]`);
    }

    // 6. Tích lũy Đan Độc (trừ đan giải độc)
    const toxGain = getPillToxicityGain(item, st);
    if (toxGain > 0) {
      st.pillToxicity = clamp(Math.round((st.pillToxicity + toxGain) * 10) / 10, 0, 120);
      st.toxicityLastTick = now;
      notes.push(`+${toxGain}% Đan Độc (${Math.round(st.pillToxicity)}%)`);
    }
    if (toleranceActive) {
      notes.push("⚠ Nhờn Dược (-60% hiệu lực)");
    }

    return { effMult, toleranceActive, notes, toxicityAdded: toxGain };
  }

  // Hao Mòn Lò (furnaceWear) & Sửa Lò
  function getFurnaceWear(state, furnaceId) {
    if (!state || !furnaceId) return 0;
    return clamp(Math.floor(Number(state.furnaceWear?.[furnaceId] || 0)), 0, 100);
  }

  function getFurnaceWearSuccessPenalty(state, furnaceId) {
    const cfg = getCfg()?.ALCHEMY_HARDCORE?.furnaceWear;
    if (!cfg || !state || !furnaceId) return 0;
    const wear = getFurnaceWear(state, furnaceId);
    return Math.min(0.40, (wear / 10) * cfg.successPenaltyPer10Wear);
  }

  function addFurnaceWear(state, furnaceId, rawAdd, logFn) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.ALCHEMY_HARDCORE?.furnaceWear;
    if (!st || !cfg || !furnaceId) return 0;
    normalizeState(st);
    const furnace = typeof ALCHEMY_DATA !== "undefined" ? ALCHEMY_DATA.getFurnaceById(furnaceId) : null;
    if (furnace && furnace.tierIndex < cfg.minTierIdx) return 0;

    const preset = getPreset(st);
    const add = Math.max(1, Math.round(Number(rawAdd || 0) * preset.wearChanceMult));
    const next = clamp(getFurnaceWear(st, furnaceId) + add, 0, cfg.maxWear);
    st.furnaceWear[furnaceId] = next;
    if (typeof logFn === "function") {
      logFn(`⚠ [Hao Mòn Lò] Độ nứt [${furnace?.name || furnaceId}] tăng +${add}% → ${next}% (-${Math.round(getFurnaceWearSuccessPenalty(st, furnaceId) * 100)}% thành đan).`);
    }
    return next;
  }

  function getFurnaceRepairCost(furnaceId) {
    const cfg = getCfg()?.ALCHEMY_HARDCORE?.furnaceWear || { repairLtBase: 160, repairLtPerTier: 110, repairNormalMats: 2 };
    const f = typeof ALCHEMY_DATA !== "undefined" ? ALCHEMY_DATA.getFurnaceById(furnaceId) : null;
    const tierIdx = Math.max(0, Number(f?.tierIndex || 0));
    return {
      linhThach: cfg.repairLtBase + tierIdx * cfg.repairLtPerTier,
      normalMats: cfg.repairNormalMats
    };
  }

  function repairFurnace(furnaceId, state, logFn) {
    const st = state || getStateSafe();
    if (!st || st.isDead || !furnaceId) return false;
    normalizeState(st);
    const wear = getFurnaceWear(st, furnaceId);
    if (wear <= 0) return false;
    const cost = getFurnaceRepairCost(furnaceId);
    const curLt = typeof ECONOMY_HELPERS !== "undefined" ? ECONOMY_HELPERS.getLinhThach(st) : Number(st.linhThach || 0);
    const matIdxs = typeof global.getCraftableInventoryIndices === "function"
      ? global.getCraftableInventoryIndices(st)
      : [];
    if (curLt < cost.linhThach || matIdxs.length < cost.normalMats) {
      if (typeof logFn === "function") {
        logFn(`[Sửa Lò] Cần ${cost.normalMats} nguyên liệu thường & ${cost.linhThach} Linh Thạch Hạ để hàn gắn Lò.`);
      }
      return false;
    }
    const rm = matIdxs.slice(0, cost.normalMats).sort((a, b) => b - a);
    for (const idx of rm) st.inventory.splice(idx, 1);
    if (typeof ECONOMY_HELPERS !== "undefined") ECONOMY_HELPERS.addLinhThach(st, -cost.linhThach);
    else st.linhThach = Math.max(0, Math.floor(Number(st.linhThach || 0)) - cost.linhThach);
    delete st.furnaceWear[furnaceId];
    if (typeof logFn === "function") {
      logFn(`🔧 [Sửa Lò Thành Công] Đã hàn gắn độ nứt Lò về 0% (tốn ${cost.normalMats} NL & ${cost.linhThach} Hạ).`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return true;
  }

  // =========================================================================
  // CƠ CHẾ KỸ NĂNG 1 — SÁT CHIÊU BOSS (PHÁ CHIÊU 1.5s–2.0s, deltaTime)
  // =========================================================================
  const bossParryRt = {
    active: false,
    runToken: 0,
    foeName: "",
    incomingDmg: 0,
    duration: 1.75,
    elapsed: 0,
    rafId: null,
    lastMs: 0,
    stateRef: null,
    logFnRef: null,
    onUpdate: null,
    onFinish: null
  };

  function stopBossParryLoop() {
    bossParryRt.runToken += 1;
    if (bossParryRt.rafId != null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(bossParryRt.rafId);
    }
    bossParryRt.rafId = null;
    bossParryRt.lastMs = 0;
  }

  function startBossParry(state, foe, opts = {}) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.BOSS_PARRY_SKILL;
    if (!st || !foe || !cfg || st.isDead || Number(st.hp) <= 0 || bossParryRt.active) return { ok: false };
    stopBossParryLoop();
    const token = ++bossParryRt.runToken;
    const dur = opts.duration || (cfg.windowMinSec + Math.random() * (cfg.windowMaxSec - cfg.windowMinSec));
    const maxHp = Math.max(50, Number(st.maxHp || 100));
    bossParryRt.active = true;
    bossParryRt.foeName = foe.name || "Boss";
    bossParryRt.incomingDmg = Math.max(15, Math.round(maxHp * cfg.missMaxHpPct));
    bossParryRt.duration = dur;
    bossParryRt.elapsed = 0;
    bossParryRt.stateRef = st;
    bossParryRt.logFnRef = typeof opts.logFn === "function" ? opts.logFn : null;
    bossParryRt.onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : null;
    bossParryRt.onFinish = typeof opts.onFinish === "function" ? opts.onFinish : null;

    if (typeof bossParryRt.logFnRef === "function") {
      bossParryRt.logFnRef(`🚨 [SÁT CHIÊU BOSS] ${foe.name} đang gồng tuyệt kỹ (${dur.toFixed(1)}s) — Bấm [PHÁ CHIÊU] ngay!`);
    }

    if (!opts.manualStep && typeof requestAnimationFrame === "function") {
      bossParryRt.lastMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      const loop = (ts) => {
        if (!bossParryRt.active || bossParryRt.runToken !== token) return;
        const rawDt = (ts - bossParryRt.lastMs) / 1000;
        const dt = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
        bossParryRt.lastMs = ts;
        stepBossParry(dt);
        if (bossParryRt.runToken !== token) return;
        if (typeof bossParryRt.onUpdate === "function") bossParryRt.onUpdate(getBossParryState());
        if (bossParryRt.active && bossParryRt.runToken === token) bossParryRt.rafId = requestAnimationFrame(loop);
      };
      bossParryRt.rafId = requestAnimationFrame(loop);
    }
    return { ok: true, state: getBossParryState() };
  }

  function stepBossParry(dtSec, nowMs = Date.now()) {
    if (!bossParryRt.active) return getBossParryState();
    const st = bossParryRt.stateRef || getStateSafe();
    if (!st || !st.currentFoe || st.isDead || Number(st.hp) <= 0) {
      cancelBossParry();
      return getBossParryState();
    }
    const rawDt = Number(dtSec);
    const dt = Number.isFinite(rawDt) ? Math.max(0, rawDt) : 0;
    bossParryRt.elapsed += dt;
    if (bossParryRt.elapsed >= bossParryRt.duration) {
      resolveBossParryMiss(nowMs);
    }
    return getBossParryState();
  }

  function resolveBossParryMiss(nowMs = Date.now()) {
    const st = bossParryRt.stateRef || getStateSafe();
    const log = bossParryRt.logFnRef;
    const cfg = getCfg()?.BOSS_PARRY_SKILL;
    const dmg = bossParryRt.incomingDmg;
    const foeName = bossParryRt.foeName;
    const onFinish = bossParryRt.onFinish;
    stopBossParryLoop();
    bossParryRt.active = false;
    bossParryRt.stateRef = null;
    bossParryRt.logFnRef = null;
    bossParryRt.onUpdate = null;
    bossParryRt.onFinish = null;

    if (!st?.currentFoe || st.isDead || Number(st.hp) <= 0) {
      const cancelledRes = { ok: false, parried: false, cancelled: true, dmgTaken: 0, injured: false, killed: Boolean(st?.isDead) };
      if (typeof onFinish === "function") onFinish(cancelledRes);
      return cancelledRes;
    }

    if (cfg?.missAppliesInjury) {
      st.injuryUntil = Math.floor(Number(nowMs) || Date.now()) + (getCfg()?.COMBAT_PENALTIES?.injuryDurationMs || 180000);
    }
    if (typeof log === "function") {
      log(`💥 [HỤT PHÁ CHIÊU] Trúng trọn sát chiêu của ${foeName}: -${dmg} HP (65% HP tối đa) + Trọng Thương Ngũ Tạng!`);
    }
    const killed = applyFatalHpDamage(st, dmg, `Hụt Phá Chiêu — bị sát chiêu của ${foeName} đánh tử vong.`, log);
    if (!killed) {
      const saveFn = getSaveFn();
      if (saveFn) saveFn(st);
    }
    const res = { ok: true, parried: false, dmgTaken: dmg, injured: true, killed: Boolean(st?.isDead) };
    if (typeof onFinish === "function") onFinish(res);
    return res;
  }

  function attemptBossParry(state, logFn) {
    if (!bossParryRt.active) return { ok: false, parried: false };
    const st = state || bossParryRt.stateRef || getStateSafe();
    const log = typeof logFn === "function" ? logFn : bossParryRt.logFnRef;
    const cfg = getCfg()?.BOSS_PARRY_SKILL;
    const incoming = bossParryRt.incomingDmg;
    const foeName = bossParryRt.foeName;
    const onFinish = bossParryRt.onFinish;
    stopBossParryLoop();
    bossParryRt.active = false;
    bossParryRt.stateRef = null;
    bossParryRt.logFnRef = null;
    bossParryRt.onUpdate = null;
    bossParryRt.onFinish = null;

    if (!st?.currentFoe || st.isDead || Number(st.hp) <= 0) {
      const cancelledRes = { ok: false, parried: false, cancelled: true, dmgTaken: 0, injured: false, killed: Boolean(st?.isDead) };
      if (typeof onFinish === "function") onFinish(cancelledRes);
      return cancelledRes;
    }

    const blockedDmg = Math.round(incoming * (cfg?.parryBlockPct || 0.80));
    const takenDmg = Math.max(1, incoming - blockedDmg);
    const reflectDmg = Math.max(5, Math.round(incoming * (cfg?.parryReflectPct || 0.20)));

    if (st.currentFoe && Number(st.currentFoe.hp || 0) > 0) {
      st.currentFoe.hp = Math.max(1, Number(st.currentFoe.hp) - reflectDmg);
      st.currentFoe.skipNextRetaliation = true;
    }
    if (typeof log === "function") {
      log(`⚡ [PHÁ CHIÊU CHUẨN!] Chặn 80% sát chiêu ${foeName} (chỉ nhận ${takenDmg} HP), phản ${reflectDmg} sát thương + CHOÁNG Boss 1 nhịp!`);
    }
    const killed = applyFatalHpDamage(st, takenDmg, `Chấn thương khi đỡ sát chiêu của ${foeName} khiến khí huyết cạn kiệt.`, log);
    if (!killed) {
      const saveFn = getSaveFn();
      if (saveFn) saveFn(st);
    }
    const res = { ok: true, parried: true, blockedDmg, takenDmg, reflectDmg, stunned: true, killed: Boolean(st?.isDead) };
    if (typeof onFinish === "function") onFinish(res);
    return res;
  }

  function cancelBossParry() {
    stopBossParryLoop();
    bossParryRt.active = false;
    bossParryRt.stateRef = null;
    bossParryRt.logFnRef = null;
    bossParryRt.onUpdate = null;
    bossParryRt.onFinish = null;
  }

  function getBossParryState() {
    return {
      active: bossParryRt.active,
      foeName: bossParryRt.foeName,
      incomingDmg: bossParryRt.incomingDmg,
      duration: bossParryRt.duration,
      elapsed: bossParryRt.elapsed,
      remaining: Math.max(0, bossParryRt.duration - bossParryRt.elapsed),
      pct: bossParryRt.duration > 0 ? clamp((bossParryRt.duration - bossParryRt.elapsed) / bossParryRt.duration, 0, 1) : 0
    };
  }

  // =========================================================================
  // CƠ CHẾ KỸ NĂNG 2 — NHỊP ĐIỀU HỎA (LUYỆN ĐAN BẬC ĐỊA+, deltaTime)
  // =========================================================================
  const alchBeatRt = {
    active: false,
    runToken: 0,
    lineKey: "tuVi",
    tierIdx: 5,
    herbId: null,
    duration: 2.6,
    elapsed: 0,
    cursor: 0.08,
    dir: 1,
    zoneStart: 0.36,
    zoneEnd: 0.64,
    rafId: null,
    lastMs: 0,
    stateRef: null,
    logFnRef: null,
    onUpdate: null,
    onFinish: null
  };

  function stopAlchemyBeatLoop() {
    alchBeatRt.runToken += 1;
    if (alchBeatRt.rafId != null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(alchBeatRt.rafId);
    }
    alchBeatRt.rafId = null;
    alchBeatRt.lastMs = 0;
  }

  function startAlchemyBeat(state, opts = {}) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.ALCHEMY_HARDCORE?.fireControlBeat;
    if (!st || !cfg || st.isDead || Number(st.hp) <= 0 || alchBeatRt.active) return { ok: false };
    stopAlchemyBeatLoop();
    const token = ++alchBeatRt.runToken;
    alchBeatRt.active = true;
    alchBeatRt.lineKey = opts.lineKey || "tuVi";
    alchBeatRt.tierIdx = Number(opts.tierIdx || 5);
    alchBeatRt.herbId = opts.herbId || null;
    alchBeatRt.duration = cfg.durationSec;
    alchBeatRt.elapsed = 0;
    alchBeatRt.cursor = 0.08;
    alchBeatRt.dir = 1;
    alchBeatRt.zoneStart = cfg.zoneStart;
    alchBeatRt.zoneEnd = cfg.zoneEnd;
    alchBeatRt.stateRef = st;
    alchBeatRt.logFnRef = typeof opts.logFn === "function" ? opts.logFn : null;
    alchBeatRt.onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : null;
    alchBeatRt.onFinish = typeof opts.onFinish === "function" ? opts.onFinish : null;

    if (!opts.manualStep && typeof requestAnimationFrame === "function") {
      alchBeatRt.lastMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      const loop = (ts) => {
        if (!alchBeatRt.active || alchBeatRt.runToken !== token) return;
        const rawDt = (ts - alchBeatRt.lastMs) / 1000;
        const dt = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
        alchBeatRt.lastMs = ts;
        stepAlchemyBeat(dt);
        if (alchBeatRt.runToken !== token) return;
        if (typeof alchBeatRt.onUpdate === "function") alchBeatRt.onUpdate(getAlchemyBeatState());
        if (alchBeatRt.active && alchBeatRt.runToken === token) alchBeatRt.rafId = requestAnimationFrame(loop);
      };
      alchBeatRt.rafId = requestAnimationFrame(loop);
    }
    return { ok: true, state: getAlchemyBeatState() };
  }

  function stepAlchemyBeat(dtSec) {
    if (!alchBeatRt.active) return getAlchemyBeatState();
    const cfg = getCfg()?.ALCHEMY_HARDCORE?.fireControlBeat;
    const rawDt = Number(dtSec);
    const dt = Number.isFinite(rawDt) ? clamp(rawDt, 0, 10) : 0;
    alchBeatRt.elapsed += dt;
    const speedRaw = Number(cfg?.cursorSpeed);
    const speed = Number.isFinite(speedRaw) && speedRaw > 0 ? speedRaw : 0.96;
    const cur = Number.isFinite(alchBeatRt.cursor) ? clamp(alchBeatRt.cursor, 0, 1) : 0.08;
    const phase0 = alchBeatRt.dir < 0 ? (2 - cur) : cur;
    const phase = (((phase0 + speed * dt) % 2) + 2) % 2;
    if (phase <= 1) {
      alchBeatRt.cursor = phase;
      alchBeatRt.dir = phase >= 1 ? -1 : 1;
    } else {
      alchBeatRt.cursor = 2 - phase;
      alchBeatRt.dir = -1;
    }
    if (alchBeatRt.elapsed >= alchBeatRt.duration) {
      attemptAlchemyBeat(alchBeatRt.stateRef, alchBeatRt.logFnRef, true);
    }
    return getAlchemyBeatState();
  }

  function attemptAlchemyBeat(state, logFn, forcedMiss = false) {
    if (!alchBeatRt.active) return { ok: false, hit: false };
    const st = state || alchBeatRt.stateRef || getStateSafe();
    const log = typeof logFn === "function" ? logFn : alchBeatRt.logFnRef;
    const cfg = getCfg()?.ALCHEMY_HARDCORE;
    const fc = cfg?.fireControlBeat;
    const inZone = !forcedMiss && alchBeatRt.cursor >= alchBeatRt.zoneStart && alchBeatRt.cursor <= alchBeatRt.zoneEnd;
    const payload = {
      lineKey: alchBeatRt.lineKey,
      tierIdx: alchBeatRt.tierIdx,
      herbId: alchBeatRt.herbId
    };
    const onFinish = alchBeatRt.onFinish;
    stopAlchemyBeatLoop();
    alchBeatRt.active = false;
    alchBeatRt.stateRef = null;
    alchBeatRt.logFnRef = null;
    alchBeatRt.onUpdate = null;
    alchBeatRt.onFinish = null;

    let result;
    if (inZone) {
      result = {
        ok: true,
        hit: true,
        toxicityMult: fc?.hitToxicityMult || 0.50,
        highGradeBonus: fc?.hitHighGradeBonus || 0.15,
        explodeBonus: 0,
        wearAdd: 0,
        ...payload
      };
      if (typeof log === "function") {
        log("🔥 [Nhịp Điều Hỏa CHUẨN] Ổn định hỏa hầu: -50% Đan Độc viên đan & +15% tỉ lệ Đan Văn!");
      }
    } else {
      const wearAdd = cfg?.furnaceWear?.missBeatWearAdd || 14;
      if (st?.equippedFurnace) {
        addFurnaceWear(st, st.equippedFurnace, wearAdd, log);
      }
      result = {
        ok: true,
        hit: false,
        toxicityMult: 1,
        highGradeBonus: 0,
        explodeBonus: fc?.missExplodeBonus || 0.18,
        wearAdd,
        ...payload
      };
      if (typeof log === "function") {
        log("⚠ [Nhịp Điều Hỏa TRƯỢT] Lò rung lệch nhịp: +18% nguy cơ Nổ Lò & tăng hao mòn Lò!");
      }
    }

    if (typeof onFinish === "function") onFinish(result);
    return result;
  }

  function cancelAlchemyBeat() {
    stopAlchemyBeatLoop();
    alchBeatRt.active = false;
    alchBeatRt.stateRef = null;
    alchBeatRt.logFnRef = null;
    alchBeatRt.onUpdate = null;
    alchBeatRt.onFinish = null;
  }

  function getAlchemyBeatState() {
    return {
      active: alchBeatRt.active,
      lineKey: alchBeatRt.lineKey,
      tierIdx: alchBeatRt.tierIdx,
      herbId: alchBeatRt.herbId,
      duration: alchBeatRt.duration,
      elapsed: alchBeatRt.elapsed,
      remaining: Math.max(0, alchBeatRt.duration - alchBeatRt.elapsed),
      cursor: alchBeatRt.cursor,
      zoneStart: alchBeatRt.zoneStart,
      zoneEnd: alchBeatRt.zoneEnd
    };
  }

  // =========================================================================
  // CƠ CHẾ KỸ NĂNG 3 — ĐA TRỌNG LÔI KIẾP (3–9 ĐẠO LÔI) + 3 THẾ THỦ
  // =========================================================================
  const tribWaveRt = {
    active: false,
    runToken: 0,
    duration: 6.0,
    elapsed: 0,
    rafId: null,
    lastMs: 0,
    onUpdate: null,
    onTimeout: null
  };

  function getTribulationWaveCount(targetFloor) {
    const map = getCfg()?.TRIBULATION_MULTI_WAVE?.wavesByFloor || { 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 9 };
    const fl = clamp(Math.floor(Number(targetFloor) || 4), 4, 9);
    return Number(map[fl] || 3);
  }

  function stopTribulationWaveLoop() {
    tribWaveRt.runToken += 1;
    if (tribWaveRt.rafId != null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(tribWaveRt.rafId);
    }
    tribWaveRt.rafId = null;
    tribWaveRt.lastMs = 0;
  }

  function startTribulationWaveTimer(opts = {}) {
    stopTribulationWaveLoop();
    const token = ++tribWaveRt.runToken;
    tribWaveRt.active = true;
    tribWaveRt.duration = Number(opts.duration || getCfg()?.TRIBULATION_MULTI_WAVE?.waveDurationSec || 6.0);
    tribWaveRt.elapsed = 0;
    tribWaveRt.onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : null;
    tribWaveRt.onTimeout = typeof opts.onTimeout === "function" ? opts.onTimeout : null;

    if (!opts.manualStep && typeof requestAnimationFrame === "function") {
      tribWaveRt.lastMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      const loop = (ts) => {
        if (!tribWaveRt.active || tribWaveRt.runToken !== token) return;
        const rawDt = (ts - tribWaveRt.lastMs) / 1000;
        const dt = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0, rawDt)) : 0;
        tribWaveRt.lastMs = ts;
        stepTribulationWaveTimer(dt);
        if (tribWaveRt.runToken !== token) return;
        if (typeof tribWaveRt.onUpdate === "function") tribWaveRt.onUpdate(getTribulationWaveState());
        if (tribWaveRt.active && tribWaveRt.runToken === token) tribWaveRt.rafId = requestAnimationFrame(loop);
      };
      tribWaveRt.rafId = requestAnimationFrame(loop);
    }
    return getTribulationWaveState();
  }

  function stepTribulationWaveTimer(dtSec) {
    if (!tribWaveRt.active) return getTribulationWaveState();
    const rawDt = Number(dtSec);
    const dt = Number.isFinite(rawDt) ? Math.max(0, rawDt) : 0;
    tribWaveRt.elapsed += dt;
    if (tribWaveRt.elapsed >= tribWaveRt.duration) {
      const cb = tribWaveRt.onTimeout;
      stopTribulationWaveLoop();
      tribWaveRt.active = false;
      tribWaveRt.onUpdate = null;
      tribWaveRt.onTimeout = null;
      if (typeof cb === "function") cb();
    }
    return getTribulationWaveState();
  }

  function cancelTribulationWaveTimer() {
    stopTribulationWaveLoop();
    tribWaveRt.active = false;
    tribWaveRt.onUpdate = null;
    tribWaveRt.onTimeout = null;
  }

  function getTribulationWaveState() {
    return {
      active: tribWaveRt.active,
      duration: tribWaveRt.duration,
      elapsed: tribWaveRt.elapsed,
      remaining: Math.max(0, tribWaveRt.duration - tribWaveRt.elapsed)
    };
  }

  function resolveTribulationStance(stanceId, state, logFn) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.TRIBULATION_MULTI_WAVE;
    const spec = cfg?.stances?.[stanceId];
    if (!st || !spec) return null;

    const favored = spec.favoredBranches.includes(st.branchId);
    const maxHp = Math.max(50, Number(st.maxHp || 100));
    const mindStats = (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.getActiveBonuses === "function")
      ? MIND_METHODS_SYSTEM.getActiveBonuses(st).stats
      : null;
    const mindReduce = Math.min(0.50, Number(mindStats?.tribulationReducePct || 0) / 100);
    const passChance = clamp(spec.basePassChance + (favored ? spec.favoredPassBonus : 0), 0.35, 0.96);

    let hpDmg = Math.max(4, Math.round(maxHp * spec.baseHpLossPct * (1 - mindReduce)));
    let extraNote = "";

    if (stanceId === "nganh-khang") {
      if (favored) hpDmg = Math.max(3, Math.round(hpDmg * (1 - (spec.favoredDmgReduce || 0.40))));
      extraNote = favored ? " (Thể Tu cường hóa giảm 40% lôi thương)" : "";
    } else if (stanceId === "hoa-khi") {
      if (st.activeMindMethod && st.mindMethodMastery?.[st.activeMindMethod] > 0) {
        const deduct = Math.min(spec.masteryCost || 2, st.mindMethodMastery[st.activeMindMethod]);
        st.mindMethodMastery[st.activeMindMethod] -= deduct;
        extraNote = ` (tiêu ${deduct} Thông Thạo triệt tiêu lôi lực)`;
      } else {
        st.branchCore = Math.max(0, Number(st.branchCore || 0) - (spec.coreCost || 14));
        extraNote = ` (tiêu ${spec.coreCost || 14} Linh Khí)`;
      }
      if (favored) hpDmg = Math.max(2, Math.round(hpDmg * 0.65));
    } else if (stanceId === "nghich-kiep") {
      st.ghostTaint = clamp(Number(st.ghostTaint || 0) + (spec.ghostAdd || 8), 0, 100);
      st.mutTaint = clamp(Number(st.mutTaint || 0) + (spec.mutAdd || 6), 0, 100);
      extraNote = ` (+${spec.ghostAdd} Quỷ, +${spec.mutAdd} Dị Hóa)`;
    }

    const passedWave = Math.random() < passChance;
    if (!passedWave) {
      hpDmg = Math.round(hpDmg * 1.65);
    }
    const summary = `${spec.icon} [${spec.name}${favored ? " ★" : ""}] ${passedWave ? "chống đỡ thành công" : "chịu lôi xung kích"} (-${hpDmg} HP${extraNote})`;
    if (typeof logFn === "function") logFn(`[Đa Trọng Lôi Kiếp] ${summary}`);
    const killed = applyFatalHpDamage(st, hpDmg, "Lôi kiếp oanh kích — khí huyết cạn kiệt giữa Đa Trọng Lôi Kiếp.", logFn);

    const stabilityGain = passedWave ? Math.round(100 / Math.max(3, getTribulationWaveCount(st.activeTribulation?.targetFloor || 4)) + 8) : 6;
    return { passedWave, hpDmg, stabilityGain, favored, summary, killed };
  }

  // =========================================================================
  // TỶ LỆ GẶP QUÁI / BOSS T1–T2 (DATA-DRIVEN: FLOOR_SPAWN_RATES + ĐỆM + PITY)
  // =========================================================================
  function getFloorPityBucket(state, floor) {
    if (!state || typeof state !== "object") return { fights: 0, sinceBoss: 0, sinceHiddenBoss: 0 };
    if (!state.floorSpawnPity || typeof state.floorSpawnPity !== "object") state.floorSpawnPity = {};
    const key = String(Math.floor(Number(floor) || 1));
    if (!state.floorSpawnPity[key] || typeof state.floorSpawnPity[key] !== "object") {
      state.floorSpawnPity[key] = { fights: 0, sinceBoss: 0, sinceHiddenBoss: 0 };
    }
    const b = state.floorSpawnPity[key];
    b.fights = Math.max(0, Math.floor(Number(b.fights) || 0));
    b.sinceBoss = Math.max(0, Math.floor(Number(b.sinceBoss) || 0));
    b.sinceHiddenBoss = Math.max(0, Math.floor(Number(b.sinceHiddenBoss) || 0));
    return b;
  }

  function rollFloorFoeTier(floor, state, rngFn) {
    const cfg = getCfg();
    const fl = Math.floor(Number(floor) || 1);
    const rates = cfg && typeof cfg.getFloorSpawnRates === "function" ? cfg.getFloorSpawnRates(fl) : null;
    if (!rates) return null; // Giữ nguyên cấu hình T3+

    const st = state || getStateSafe();
    const pity = getFloorPityBucket(st, fl);
    const rand = typeof rngFn === "function" ? rngFn : Math.random;

    pity.fights += 1;
    pity.sinceBoss += 1;
    pity.sinceHiddenBoss += 1;

    // Giai đoạn đệm tân thủ (vd: T1 2 trận đầu chưa ra Boss Thường & Boss Ẩn)
    if (pity.fights <= Number(rates.bossGraceFights || 0)) {
      const nonBossTotal = Math.max(0.0001, Number(rates.normal || 0) + Number(rates.elite || 0));
      const eliteCut = Number(rates.elite || 0) / nonBossTotal;
      const tier = rand() < eliteCut ? "elite" : "normal";
      return { tier, source: "grace", floor: fl, pity: { ...pity } };
    }

    // Bảo hiểm pity Boss Ẩn trước, sau đó pity Boss Thường
    if (rates.pityHiddenBoss > 0 && pity.sinceHiddenBoss >= rates.pityHiddenBoss) {
      pity.sinceHiddenBoss = 0;
      return { tier: "hiddenBoss", source: "pity_hidden_boss", floor: fl, pity: { ...pity } };
    }
    if (rates.pityBoss > 0 && pity.sinceBoss >= rates.pityBoss) {
      pity.sinceBoss = 0;
      return { tier: "boss", source: "pity_boss", floor: fl, pity: { ...pity } };
    }

    const r = rand();
    const hbCut = Number(rates.hiddenBoss || 0);
    const bossCut = hbCut + Number(rates.boss || 0);
    const eliteCut = bossCut + Number(rates.elite || 0);

    let tier = "normal";
    if (r < hbCut) {
      tier = "hiddenBoss";
      pity.sinceHiddenBoss = 0;
    } else if (r < bossCut) {
      tier = "boss";
      pity.sinceBoss = 0;
    } else if (r < eliteCut) {
      tier = "elite";
    }
    return { tier, source: "roll", floor: fl, pity: { ...pity } };
  }

  function applyFloorTierVariant(baseFoe, tierKey, floor, rngFn) {
    if (!baseFoe) return null;
    const fl = Math.floor(Number(floor) || 1);
    if (!tierKey || tierKey === "normal") return { ...baseFoe, floor: fl };
    const cfg = getCfg();
    const rates = cfg && typeof cfg.getFloorSpawnRates === "function" ? cfg.getFloorSpawnRates(fl) : null;
    const v = rates?.tierVariants?.[tierKey];
    if (!v) return { ...baseFoe, floor: fl };

    const rand = typeof rngFn === "function" ? rngFn : Math.random;
    const baseXp = Number(baseFoe.xp || 0.7);
    if (tierKey === "elite") {
      return {
        ...baseFoe,
        id: `${baseFoe.id}-elite-t${fl}`,
        name: `${baseFoe.name} (${v.suffix || "Tinh Anh"})`,
        kind: v.kind || "Tinh Anh",
        floor: fl,
        xp: Number((baseXp * Number(v.xpMult || 1.35)).toFixed(2))
      };
    }
    const nameList = Array.isArray(v.names) && v.names.length > 0 ? v.names : [baseFoe.name];
    const pickedName = nameList[Math.floor(rand() * nameList.length)] || baseFoe.name;
    return {
      ...baseFoe,
      id: `${baseFoe.id}-${tierKey === "hiddenBoss" ? "hboss" : "boss"}-t${fl}`,
      name: pickedName,
      kind: v.kind || (tierKey === "hiddenBoss" ? "Boss Ẩn" : "Boss"),
      isHiddenBoss: Boolean(v.isHiddenBoss || tierKey === "hiddenBoss"),
      floor: fl,
      xp: Number((baseXp * Number(v.xpMult || (tierKey === "hiddenBoss" ? 2.3 : 1.8))).toFixed(2))
    };
  }

  function applyTribulationFailurePenalty(state, logFn) {
    const st = state || getStateSafe();
    const cfg = getCfg()?.TRIBULATION_MULTI_WAVE;
    if (!st || !cfg) return null;
    normalizeState(st);
    const preset = getPreset(st);

    // Trừ 15% Thông Thạo Tâm Pháp đang dùng
    let masteryLost = 0;
    if (st.activeMindMethod && st.mindMethodMastery?.[st.activeMindMethod] > 0) {
      const cur = Number(st.mindMethodMastery[st.activeMindMethod] || 0);
      masteryLost = Math.max(1, Math.round(cur * cfg.failMasteryLossPct));
      st.mindMethodMastery[st.activeMindMethod] = Math.max(0, cur - masteryLost);
    }

    // Tăng mạnh Quỷ/Dị Hóa
    st.ghostTaint = clamp(Number(st.ghostTaint || 0) + cfg.failGhostAdd, 0, 100);
    st.mutTaint = clamp(Number(st.mutTaint || 0) + cfg.failMutAdd, 0, 100);

    // Chế độ Vô Gian (abyss): 35% tụt 1 tiểu cảnh giới + tăng nứt Lò
    let demoted = false;
    if (preset.tribulationFailDemoteChance > 0 && Number(st.realmIndex || 0) > 0 && Math.random() < preset.tribulationFailDemoteChance) {
      st.realmIndex = Math.max(0, Number(st.realmIndex) - 1);
      demoted = true;
    }
    let wearAdded = 0;
    if (preset.tribulationFailWearAdd > 0 && st.equippedFurnace) {
      addFurnaceWear(st, st.equippedFurnace, preset.tribulationFailWearAdd, logFn);
      wearAdded = preset.tribulationFailWearAdd;
    }

    if (typeof logFn === "function") {
      const extra = demoted ? " • TỤT 1 TIỂU CẢNH GIỚI!" : "";
      logFn(`⚡ [Độ Kiếp Thất Bại • ${preset.name}] -${masteryLost} Thông Thạo Tâm Pháp, +${cfg.failGhostAdd} Quỷ Hóa, +${cfg.failMutAdd} Dị Hóa${extra}`);
    }
    return { masteryLost, demoted, wearAdded };
  }

  // Dọn sạch toàn bộ RAF & callback của cả 3 cơ chế kỹ năng (khi chuyển tab/tử vong/reset)
  function cleanupAll() {
    cancelBossParry();
    cancelAlchemyBeat();
    cancelTribulationWaveTimer();
  }

  function hasActiveSkillListeners() {
    return Boolean(
      bossParryRt.active || bossParryRt.rafId != null || bossParryRt.onUpdate || bossParryRt.onFinish ||
      alchBeatRt.active || alchBeatRt.rafId != null || alchBeatRt.onUpdate || alchBeatRt.onFinish ||
      tribWaveRt.active || tribWaveRt.rafId != null || tribWaveRt.onUpdate || tribWaveRt.onTimeout
    );
  }

  global.DIFFICULTY_SYSTEM = {
    version: "3.1.3",
    normalizeState,
    canHealHp,
    applyFatalHpDamage,
    getPreset,
    setDifficultyMode,
    getBloodMoonStatus,
    syncLazyTimers,
    getFloorHazardStatus,
    getEffectiveStats,
    tickActivePillBuffs,
    computePlayerCombatPower,
    classifyFoeTier,
    rollFloorFoeTier,
    applyFloorTierVariant,
    scaleFoeForDifficulty,
    getSuppressionStatus,
    applyAffixOnPlayerHit,
    getAffixCombatMods,
    applyAffixOnFoeHit,
    tickCombatStatusEffects,
    applyDefeatPenalty,
    getHealInjuryCost,
    healInjuryWithLinhThach,
    onCultivateInstability,
    reduceInstabilityOnCalm,
    getPillToxicityGain,
    applyPillConsumption,
    getFurnaceWear,
    getFurnaceWearSuccessPenalty,
    addFurnaceWear,
    getFurnaceRepairCost,
    repairFurnace,
    // Cơ chế 1: Phá Chiêu Boss
    startBossParry,
    stepBossParry,
    attemptBossParry,
    cancelBossParry,
    getBossParryState,
    // Cơ chế 2: Nhịp Điều Hỏa
    startAlchemyBeat,
    stepAlchemyBeat,
    attemptAlchemyBeat,
    cancelAlchemyBeat,
    getAlchemyBeatState,
    // Cơ chế 3: Đa Trọng Lôi Kiếp + 3 Thế Thủ
    getTribulationWaveCount,
    startTribulationWaveTimer,
    stepTribulationWaveTimer,
    cancelTribulationWaveTimer,
    getTribulationWaveState,
    resolveTribulationStance,
    applyTribulationFailurePenalty,
    cleanupAll,
    hasActiveSkillListeners
  };
})(typeof window !== "undefined" ? window : globalThis);
