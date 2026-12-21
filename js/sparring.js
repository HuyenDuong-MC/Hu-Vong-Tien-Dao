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

  function takeSnapshot(state) {
    return {
      hp: Number(state.hp || 1),
      maxHp: Number(state.maxHp || 100),
      sanity: Number(state.sanity || 0),
      maxSanity: Number(state.maxSanity || 100),
      tempShield: Number(state.tempShield || 0),
      dangGiaiShield: Number(state.dangGiaiShield || 0),
      ghostTaint: Number(state.ghostTaint || 0),
      mutTaint: Number(state.mutTaint || 0),
      nextAtkBonus: Number(state.nextAtkBonus || 0),
      branchCore: Number(state.branchCore || 0),
      kiemKhi: Number(state.kiemKhi || 0),
      chanKhi: Number(state.chanKhi || 0),
      minhHon: Number(state.minhHon || 0),
      huyetKhi: Number(state.huyetKhi || 0),
      exposedToSpiritOrGhost: Boolean(state.exposedToSpiritOrGhost)
    };
  }

  function restoreSnapshot(state) {
    const snap = state?.sparringSnapshot;
    if (!snap) return;
    state.hp = clampNum(snap.hp, 1, Math.max(1, Number(state.maxHp || snap.maxHp || 100)));
    state.sanity = clampNum(snap.sanity, 0, Math.max(1, Number(state.maxSanity || snap.maxSanity || 100)));
    state.tempShield = Math.max(0, Number(snap.tempShield || 0));
    state.dangGiaiShield = Math.max(0, Number(snap.dangGiaiShield || 0));
    state.ghostTaint = clampNum(snap.ghostTaint, 0, 100);
    state.mutTaint = clampNum(snap.mutTaint, 0, 100);
    state.nextAtkBonus = Number(snap.nextAtkBonus || 0);
    state.branchCore = Number(snap.branchCore || 0);
    state.kiemKhi = Number(snap.kiemKhi || 0);
    state.chanKhi = Number(snap.chanKhi || 0);
    state.minhHon = Number(snap.minhHon || 0);
    state.huyetKhi = Number(snap.huyetKhi || 0);
    state.exposedToSpiritOrGhost = Boolean(snap.exposedToSpiritOrGhost);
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
      if (!state.started || state.isDead) {
        log("Cần nhập đạo và đang còn sống mới có thể Luận Đạo Hư Ảnh.");
        return false;
      }
      if (state.currentFoe || state.activeScenario || state.activeMinigame || state.activeTribulation || state.secretRealm) {
        log("Hãy hoàn tất trận đánh hoặc sự kiện hiện tại trước khi tỷ thí Hư Ảnh.");
        return false;
      }

      const daoHao = String(row.dao_hao || "Vô Danh Đạo Nhân").trim();
      const branch = String(row.branch || "luyen-khi");
      const power = Math.max(200, Number(row.combat_power || 1000));
      const floor = Math.max(1, Math.floor((Number(row.realm_score || 101)) / 100));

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
      if (!state) return false;
      const foe = state.currentFoe;
      const targetName = foe?.sparringDaoHao || foe?.name || "Hư Ảnh";

      restoreSnapshot(state);
      state.currentFoe = null;
      state.hienTeStance = 0;
      state.isDead = false;

      const maxSan = Math.max(1, Number(state.maxSanity || 100));
      if (outcome === "win") {
        const gain = SPARRING_CONFIG.winSanityGain;
        state.sanity = clampNum(Number(state.sanity || 0) + gain, 0, maxSan);
        log(`[Luận Đạo Hư Ảnh] Chiến thắng Hư Ảnh của ${targetName}! Khôi phục nguyên trạng & đạo tâm sáng tỏ (+${gain} Minh Tâm).`);
        if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("victory");
        if (typeof global.UI_FX !== "undefined" && typeof global.UI_FX.onFoeDefeated === "function") {
          global.UI_FX.onFoeDefeated(foe || { name: targetName }, 0);
        }
      } else if (outcome === "lose") {
        const gain = SPARRING_CONFIG.loseSanityGain;
        state.sanity = clampNum(Number(state.sanity || 0) + gain, 0, maxSan);
        log(`[Luận Đạo Hư Ảnh] Thất bại trước Hư Ảnh của ${targetName} — không tổn thương chân thân, khôi phục nguyên trạng & lĩnh ngộ thêm +${gain} Minh Tâm.`);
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
