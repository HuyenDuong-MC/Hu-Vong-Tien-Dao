/*
 * js/sparring.js — Tỷ Thí Hư Ảnh Thiên Bảng (v2.5.1)
 * - Bấm vào bất kỳ đạo hữu nào trên Thiên Bảng để tạo Hư Ảnh mô phỏng theo Nhánh, Cảnh Giới & Lực Chiến
 * - Chạy thẳng trên Võ Đài Toàn Màn Hình (COMBAT_STAGE), KHÔNG Permadeath, KHÔNG mất đan, KHÔNG rơi đồ/XP cày vô hạn
 * - Kết thúc (Thắng / Thua / Rút lui): khôi phục nguyên trạng HP, Minh Tâm, Ô Nhiễm, Tài Nguyên Nhánh
 *   + Thắng: +10 Minh Tâm | Thua: +5 Minh Tâm
 */
(function (global) {
  "use strict";

  const SPARRING_CONFIG = Object.freeze({
    winSanityGain: 10,
    loseSanityGain: 5,
    sanityCooldownMs: 10 * 60 * 1000,
    hpPerPower: 0.082,
    atkPerPower: 0.0095,
    hpBase: 70,
    atkBase: 10,
    minHp: 75,
    maxHp: 32000,
    minAtk: 10,
    maxAtk: 1500
  });

  function clampNum(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function branchLabel(branchId) {
    const list = (typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.branches)) ? GAME_DATA.branches : [];
    const found = list.find((b) => b.id === branchId);
    return found ? found.name.replace(" Chủ Tu", "") : (branchId || "Luyện Khí");
  }

  function realmScoreLabel(score, branchId) {
    const s = Math.floor(Number(score) || 0);
    if (s < 101) return "Phàm Thai (T1)";
    const floor = Math.floor(s / 100);
    const tier = s % 100;
    const idx = (floor - 1) * 9 + (tier - 1);
    const realms = typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch
      ? (CULTIVATION_DATA.realmsByBranch[branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
      : [];
    const r = realms[idx];
    if (r && r.name) {
      const shortName = String(r.name).split(" • ").slice(0, 2).join(" • ");
      return `${shortName} (T${floor})`;
    }
    return `Tầng ${floor}`;
  }

  function toFinite(val, fallback) {
    if (val === null || val === undefined || val === "") return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function takeSnapshot(state) {
    const extraCombat = {};
    Object.keys(state || {}).forEach((k) => {
      if (k === "burnTicks" || k.startsWith("dmgReduce")) extraCombat[k] = state[k];
    });
    const buffsCopy = Array.isArray(state?.activePillBuffs)
      ? state.activePillBuffs.map((b) => (b && typeof b === "object" ? { ...b } : b))
      : [];
    return {
      hp: toFinite(state.hp, 1),
      maxHp: Math.max(1, toFinite(state.maxHp, 100)),
      sanity: Math.max(0, toFinite(state.sanity, 0)),
      maxSanity: Math.max(1, toFinite(state.maxSanity, 100)),
      xp: Math.max(0, toFinite(state.xp, 0)),
      freeAttrPoints: Math.max(0, Math.floor(toFinite(state.freeAttrPoints, 0))),
      pillToxicity: clampNum(toFinite(state.pillToxicity, 0), 0, 120),
      meridianInstability: clampNum(toFinite(state.meridianInstability, 0), 0, 100),
      activePillBuffs: buffsCopy,
      tempShield: Math.max(0, toFinite(state.tempShield, 0)),
      dangGiaiShield: Math.max(0, toFinite(state.dangGiaiShield, 0)),
      ghostTaint: clampNum(toFinite(state.ghostTaint, 0), 0, 100),
      mutTaint: clampNum(toFinite(state.mutTaint, 0), 0, 100),
      nextAtkBonus: Math.max(0, toFinite(state.nextAtkBonus, 0)),
      branchCore: Math.max(0, toFinite(state.branchCore, 0)),
      branchMaxCore: Math.max(0, toFinite(state.branchMaxCore, 0)),
      kiemKhi: Math.max(0, toFinite(state.kiemKhi, 0)),
      chanKhi: Math.max(0, toFinite(state.chanKhi, 0)),
      minhHon: Math.max(0, toFinite(state.minhHon, 0)),
      huyetKhi: Math.max(0, toFinite(state.huyetKhi, 0)),
      exposedToSpiritOrGhost: Boolean(state.exposedToSpiritOrGhost),
      extraCombat
    };
  }

  function restoreSnapshot(state) {
    const s = state?.sparringSnapshot;
    if (!s) return;
    const mHp = Math.max(1, toFinite(state.maxHp, toFinite(s.maxHp, 100)));
    const mSan = Math.max(1, toFinite(state.maxSanity, toFinite(s.maxSanity, 100)));
    const mCore = Math.max(0, toFinite(state.branchMaxCore, toFinite(s.branchMaxCore, 0)));
    state.hp = clampNum(toFinite(s.hp, 1), 1, mHp);
    state.isDead = false;
    state.sanity = clampNum(toFinite(s.sanity, 0), 0, mSan);
    if (s.xp !== undefined) state.xp = Math.max(0, toFinite(s.xp, toFinite(state.xp, 0)));
    if (s.freeAttrPoints !== undefined) state.freeAttrPoints = Math.max(0, Math.floor(toFinite(s.freeAttrPoints, toFinite(state.freeAttrPoints, 0))));
    if (s.pillToxicity !== undefined) state.pillToxicity = clampNum(toFinite(s.pillToxicity, 0), 0, 120);
    if (s.meridianInstability !== undefined) state.meridianInstability = clampNum(toFinite(s.meridianInstability, 0), 0, 100);
    if (Array.isArray(s.activePillBuffs)) {
      state.activePillBuffs = s.activePillBuffs.map((b) => (b && typeof b === "object" ? { ...b } : b));
    }
    state.tempShield = Math.max(0, toFinite(s.tempShield, 0));
    state.dangGiaiShield = Math.max(0, toFinite(s.dangGiaiShield, 0));
    state.ghostTaint = clampNum(toFinite(s.ghostTaint, 0), 0, 100);
    state.mutTaint = clampNum(toFinite(s.mutTaint, 0), 0, 100);
    state.nextAtkBonus = Math.max(0, toFinite(s.nextAtkBonus, 0));
    const core = Math.max(0, toFinite(s.branchCore, 0));
    state.branchCore = mCore > 0 ? clampNum(core, 0, mCore) : core;
    state.kiemKhi = Math.max(0, toFinite(s.kiemKhi, 0));
    state.chanKhi = Math.max(0, toFinite(s.chanKhi, 0));
    state.minhHon = Math.max(0, toFinite(s.minhHon, 0));
    state.huyetKhi = Math.max(0, toFinite(s.huyetKhi, 0));
    state.exposedToSpiritOrGhost = Boolean(s.exposedToSpiritOrGhost);
    const ex = s.extraCombat && typeof s.extraCombat === "object" ? s.extraCombat : {};
    Object.keys(state).forEach((k) => {
      if ((k === "burnTicks" || k.startsWith("dmgReduce")) && !Object.prototype.hasOwnProperty.call(ex, k)) state[k] = 0;
    });
    Object.keys(ex).forEach((k) => { state[k] = ex[k]; });
    state.sparringSnapshot = null;
  }

  const SPARRING_SYSTEM = {
    config: SPARRING_CONFIG,

    isActive(state) {
      return Boolean(state && (state.currentFoe?.isSparring || state.sparringSnapshot));
    },

    start(row, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!row || !state) return false;
      if (!state.started || state.isDead || Number(state.hp) <= 0) {
        log("Cần nhập đạo và đang còn sống mới có thể Luận Đạo Hư Ảnh.");
        return false;
      }
      if (state.currentFoe || state.activeScenario || state.activeMinigame || state.activeTribulation || state.secretRealm) {
        log("Hãy hoàn tất trận đánh hoặc sự kiện hiện tại trước khi tỷ thí Hư Ảnh.");
        return false;
      }
      const myUid = (typeof CLOUD_SERVICE !== "undefined" && CLOUD_SERVICE?._session?.user?.id)
        || global.CLOUD_SERVICE?._session?.user?.id
        || state.cloudMeta?.userId
        || null;
      if (myUid && row.user_id && String(row.user_id) === String(myUid)) {
        log("[Luận Đạo Hư Ảnh] Không thể tự tỷ thí Hư Ảnh của chính mình.");
        return false;
      }

      const daoHao = String(row.dao_hao || "Vô Danh Đạo Nhân").trim();
      const branch = String(row.branch || "luyen-khi");
      const power = Math.max(200, toFinite(row.combat_power, 1000));
      const floor = Math.max(1, Math.floor(toFinite(row.realm_score, 101) / 100));

      // Đặc trưng nhẹ theo nhánh của Hư Ảnh
      const hpBranchMult = branch === "luyen-the" ? 1.18 : (branch === "kiem-tu" ? 0.90 : 1.0);
      const atkBranchMult = branch === "kiem-tu" ? 1.16 : (branch === "quy-tu" ? 1.10 : (branch === "luyen-the" ? 0.92 : 1.0));

      const foeHp = clampNum(
        Math.round((SPARRING_CONFIG.hpBase + power * SPARRING_CONFIG.hpPerPower + floor * 38) * hpBranchMult),
        SPARRING_CONFIG.minHp,
        SPARRING_CONFIG.maxHp
      );
      const foeAtk = clampNum(
        Math.round((SPARRING_CONFIG.atkBase + power * SPARRING_CONFIG.atkPerPower + floor * 4.5) * atkBranchMult),
        SPARRING_CONFIG.minAtk,
        SPARRING_CONFIG.maxAtk
      );

      if (state.sparringSnapshot) restoreSnapshot(state);
      state.sparringSnapshot = takeSnapshot(state);
      state.hienTeStance = 0;
      state.currentFoe = {
        id: `sparring-${row.user_id || daoHao}`,
        name: `[Hư Ảnh] ${daoHao}`,
        kind: "Hư Ảnh",
        origin: `Luận Đạo • ${branchLabel(branch)} • ${realmScoreLabel(row.realm_score, branch)} • ${power.toLocaleString("vi-VN")} LC`,
        maxHp: foeHp,
        hp: foeHp,
        atk: foeAtk,
        xp: 0,
        isSparring: true,
        sparringDaoHao: daoHao,
        sparringPower: power
      };

      log(`[Luận Đạo Hư Ảnh] Triệu hoán Hư Ảnh của ${daoHao} (${foeHp} HP • ${foeAtk} Công) — trận giao lưu KHÔNG tử vong & KHÔNG tiêu hao đan!`);
      if (typeof global.ATTR_SYSTEM !== "undefined") {
        global.ATTR_SYSTEM.onBattleStart(state, log);
      }
      if (typeof global.triggerGameFeedback === "function") {
        global.triggerGameFeedback("encounter", `Luận đạo Hư Ảnh: ${daoHao}`);
      }
      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    },

    finish(outcome, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (!state || !this.isActive(state)) return false;
      const foe = state.currentFoe;
      const targetName = foe?.sparringDaoHao || foe?.name || "Hư Ảnh";

      restoreSnapshot(state);
      state.currentFoe = null;
      state.hienTeStance = 0;
      state.isDead = false;

      const maxSan = Math.max(1, toFinite(state.maxSanity, 100));
      const nowMs = Date.now();
      const cdUntil = Math.max(0, Math.floor(toFinite(state.sparringSanityCooldownUntil, 0)));
      const canGainSanity = nowMs >= cdUntil;
      const remMin = Math.max(1, Math.ceil((cdUntil - nowMs) / 60000));

      if (outcome === "win") {
        if (canGainSanity) {
          const gain = SPARRING_CONFIG.winSanityGain;
          state.sanity = clampNum(toFinite(state.sanity, 0) + gain, 0, maxSan);
          state.sparringSanityCooldownUntil = nowMs + SPARRING_CONFIG.sanityCooldownMs;
          log(`[Luận Đạo Hư Ảnh] Chiến thắng Hư Ảnh của ${targetName}! Khôi phục nguyên trạng & đạo tâm sáng tỏ (+${gain} Minh Tâm).`);
        } else {
          log(`[Luận Đạo Hư Ảnh] Chiến thắng Hư Ảnh của ${targetName}! Khôi phục nguyên trạng (đang hồi chiêu nhận Minh Tâm — còn ~${remMin} phút).`);
        }
        if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("victory");
        if (typeof global.UI_FX !== "undefined" && typeof global.UI_FX.onFoeDefeated === "function") {
          global.UI_FX.onFoeDefeated(foe || { name: targetName }, 0);
        }
      } else if (outcome === "lose") {
        if (canGainSanity) {
          const gain = SPARRING_CONFIG.loseSanityGain;
          state.sanity = clampNum(toFinite(state.sanity, 0) + gain, 0, maxSan);
          state.sparringSanityCooldownUntil = nowMs + SPARRING_CONFIG.sanityCooldownMs;
          log(`[Luận Đạo Hư Ảnh] Thất bại trước Hư Ảnh của ${targetName} — không tổn thương chân thân, khôi phục nguyên trạng & lĩnh ngộ thêm +${gain} Minh Tâm.`);
        } else {
          log(`[Luận Đạo Hư Ảnh] Thất bại trước Hư Ảnh của ${targetName} — khôi phục nguyên trạng (đang hồi chiêu nhận Minh Tâm — còn ~${remMin} phút).`);
        }
        if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("hurt");
        if (typeof global.COMBAT_STAGE !== "undefined" && typeof global.COMBAT_STAGE.onFleeSuccess === "function") {
          global.COMBAT_STAGE.onFleeSuccess();
        }
      } else {
        log(`[Luận Đạo Hư Ảnh] Đã thu hồi Hư Ảnh của ${targetName}, khôi phục nguyên trạng.`);
        if (typeof global.COMBAT_STAGE !== "undefined" && typeof global.COMBAT_STAGE.onFleeSuccess === "function") {
          global.COMBAT_STAGE.onFleeSuccess();
        }
      }

      if (typeof global.saveGameState === "function") global.saveGameState(state);
      return true;
    }
  };

  global.SPARRING_SYSTEM = SPARRING_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
