const ELDRITCH_RULES_SYSTEM = {
  rules: {
    streakMultiplier: 1.35,
    streakSurgeGhostThreshold: 20,
    ghostBranchSurge: { ghost: 10, mut: 8 },
    normalBranchSurge: { ghost: 7, mut: 5 },
    baseSanityLossPerStreak: 6,
    extraSanityLossPerTurn: 3,
    nonGhostDevourGhostLimit: 85,
    nonGhostDevourSanityLimit: 20,
    devourTurns: 2,
    devourHpLoss: 14,
    devourSanityLoss: 18,
    devourXpLossChance: 0.45,
    devourXpLoss: 12,
    lockableButtons: ["btn-ghost", "btn-smite", "btn-explore"],

    ghostWarnMin: 20,
    ghostDangerMin: 45,
    ghostCriticalMin: 75,
    ghostLethalMin: 90,
    ghostLethalThreshold: 90,

    ghostLowDisturbChance: 0.18,
    ghostLowSanityLoss: 2,
    ghostLowXpMult: 0.9,

    ghostWarnDmgMult: 1.12,
    ghostWarnHallucinationChance: 0.25,
    ghostWarnSanityLoss: 5,

    ghostDangerDmgMult: 1.25,
    ghostDangerHpCost: 4,
    ghostDangerSanityLossPerTurn: 2,
    ghostDangerIncomingMult: 1.15,
    ghostDangerHallucinationChance: 0.55,
    ghostDangerHallucinationSanityLoss: 6,

    ghostCriticalDmgMult: 1.35,
    ghostCriticalSanityLossPerTurn: 5,
    ghostCriticalIncomingMult: 1.3,
    ghostCriticalHallucinationChance: 0.65,
    ghostCriticalHallucinationSanityLoss: 7,
    ghostCriticalBacklashChance: 0,

    ghostLethalDmgMult: 1.4,
    ghostLethalSanityLossPerTurn: 6,
    ghostLethalIncomingMult: 1.4,
    ghostLethalHallucinationChance: 0.85,
    ghostLethalHallucinationSanityLoss: 10,
    ghostLethalChance: 1,

    mutWarnMin: 20,
    mutDangerMin: 45,
    mutCriticalMin: 75,
    mutLethalMin: 90,
    mutLethalThreshold: 90,

    mutLowWarpChance: 0.2,
    mutWarnHealMult: 0.75,
    mutWarnIncomingDmgMult: 1.05,
    mutDangerHealMult: 0.5,
    mutDangerIncomingDmgMult: 1.25,
    mutHighBleedHpLoss: 1,

    mutCriticalHealMult: 0.45,
    mutCriticalIncomingDmgMult: 1.25,
    mutSevereExplodeChance: 0,

    mutLethalHealMult: 0.4,
    mutLethalIncomingDmgMult: 1.3,
    mutLethalChance: 1
  },

  getTaintGainMult(state) {
    const raw = Number(state?.leylineScoutBuff?.taintGainMult ?? 1);
    const scoutMultiplier = Number.isFinite(raw) && raw > 0 ? raw : 1;
    const branchMultiplier = state?.branchId === "kiem-tu"
      ? 0.8
      : state?.branchId === "quy-tu"
        ? Number(CULTIVATION_DATA.branchRework.minhHon.taintGainMultiplier ?? 1)
        : state?.branchId === "luyen-the"
          ? Number(CULTIVATION_DATA.branchRework.huyetKhi.taintGainMultiplier ?? 1)
          : 1;
    const kimThanMultiplier = state?.branchId === "luyen-the" && Number(state?.kimThanTurns || 0) > 0
      ? 1 - Number(CULTIVATION_DATA.branchRework.huyetKhi.incomingTaintReduction ?? 0.5)
      : 1;
    return scoutMultiplier * branchMultiplier * kimThanMultiplier;
  },

  scaleTaintGain(state, delta) {
    const num = Number(delta || 0);
    if (num <= 0) return num;
    return Math.max(1, Math.round(num * this.getTaintGainMult(state)));
  },

  getGhostStatus(ghostTaint) {
    const val = Number(ghostTaint || 0);
    const r = this.rules;

    if (val >= r.ghostLethalMin) {
      return {
        code: "lethal",
        badge: "Quỷ Xâm Thực • Tử Lộ",
        label: `Quỷ Dị Xâm Thực • Ngưỡng Tử Vong (≥${r.ghostLethalMin})`,
        debuffs: [
          `Chạm ngưỡng ${r.ghostLethalMin} sẽ kích hoạt tử vong không cứu vãn`,
          `Mất ${r.ghostLethalSanityLossPerTurn} Minh Tâm/lượt + +${Math.round((r.ghostLethalDmgMult - 1) * 100)}% sát thương gây ra`,
          `Nhận +${Math.round((r.ghostLethalIncomingMult - 1) * 100)}% sát thương & 85% ảo giác nặng (-${r.ghostLethalHallucinationSanityLoss} Minh Tâm)`
        ]
      };
    }

    if (val >= r.ghostCriticalMin) {
      return {
        code: "critical",
        badge: "Quỷ Khí Tràn Ngập",
        label: `Quỷ Khí Tràn Ngập (${r.ghostCriticalMin}–${r.ghostLethalMin - 1})`,
        debuffs: [
          `Mất ${r.ghostCriticalSanityLossPerTurn} Minh Tâm/lượt • +${Math.round((r.ghostCriticalDmgMult - 1) * 100)}% sát thương gây ra`,
          `Nhận +${Math.round((r.ghostCriticalIncomingMult - 1) * 100)}% sát thương • Chưa chết đột tử trước ngưỡng ${r.ghostLethalMin}`,
          `${Math.round(r.ghostCriticalHallucinationChance * 100)}% ảo giác (-${r.ghostCriticalHallucinationSanityLoss} Minh Tâm)`
        ]
      };
    }

    if (val >= r.ghostDangerMin) {
      return {
        code: "danger",
        badge: "Xung Kích",
        label: `Quỷ Lực Xung Kích (${r.ghostDangerMin}–${r.ghostCriticalMin - 1})`,
        debuffs: [
          `Mất ${r.ghostDangerSanityLossPerTurn} Minh Tâm/lượt • -${r.ghostDangerHpCost} Khí Huyết khi vận chiêu/hành động`,
          `+${Math.round((r.ghostDangerDmgMult - 1) * 100)}% sát thương gây ra • Nhận +${Math.round((r.ghostDangerIncomingMult - 1) * 100)}% sát thương`,
          `55% ảo giác (-${r.ghostDangerHallucinationSanityLoss} Minh Tâm)`
        ]
      };
    }

    if (val >= r.ghostWarnMin) {
      return {
        code: "warn",
        badge: "Quỷ Khí Bén",
        label: `Quỷ Khí Bắt Đầu Bén (${r.ghostWarnMin}–${r.ghostDangerMin - 1})`,
        debuffs: [
          `+${Math.round((r.ghostWarnDmgMult - 1) * 100)}% sát thương kỹ năng quỷ`,
          `25% ảo giác khi tu luyện (-${r.ghostWarnSanityLoss} Minh Tâm) • Dùng SM quỷ liên tiếp dễ bùng phát`
        ]
      };
    }

    return {
      code: "calm",
      badge: "Tâm Ổn",
      label: "Tạm Ổn (0–19)",
      debuffs: [
        `${Math.round(r.ghostLowDisturbChance * 100)}% sao nhãng nhẹ khi tu luyện (-${r.ghostLowSanityLoss} Minh Tâm, Tu Vi x${r.ghostLowXpMult})`
      ]
    };
  },

  getMutStatus(mutTaint) {
    const val = Number(mutTaint || 0);
    const r = this.rules;

    if (val >= r.mutLethalMin) {
      return {
        code: "lethal",
        badge: "Trọc Thể • Tử Lộ",
        label: `Ô Nhiễm Trọc Thể • Ngưỡng Tử Vong (≥${r.mutLethalMin})`,
        debuffs: [
          `Chạm ngưỡng ${r.mutLethalMin} sẽ kích hoạt tử vong, thân thể sụp đổ hoàn toàn`,
          `Hồi máu chỉ còn ${Math.round(r.mutLethalHealMult * 100)}% • Nhận +${Math.round((r.mutLethalIncomingDmgMult - 1) * 100)}% sát thương`,
          `Chảy máu mỗi lượt (-${r.mutHighBleedHpLoss} HP) từ Dị Hóa 45 trở lên`
        ]
      };
    }

    if (val >= r.mutCriticalMin) {
      return {
        code: "critical",
        badge: "Dị Hóa Cực Hạn",
        label: `Dị Hóa Cực Hạn (${r.mutCriticalMin}–${r.mutLethalMin - 1})`,
        debuffs: [
          `Hồi máu chỉ còn ${Math.round(r.mutCriticalHealMult * 100)}% • Nhận +${Math.round((r.mutCriticalIncomingDmgMult - 1) * 100)}% sát thương`,
          `Chảy máu mỗi lượt (-${r.mutHighBleedHpLoss} HP) vẫn hoạt động`
        ]
      };
    }

    if (val >= r.mutDangerMin) {
      return {
        code: "danger",
        badge: "Biến Dị",
        label: `Đa Cơ Quan Biến Dị (${r.mutDangerMin}–${r.mutCriticalMin - 1})`,
        debuffs: [
          `Hồi máu chỉ còn ${Math.round(r.mutDangerHealMult * 100)}% • Nhận +${Math.round((r.mutDangerIncomingDmgMult - 1) * 100)}% sát thương`,
          `Chảy máu mỗi lượt (-${r.mutHighBleedHpLoss} HP)`
        ]
      };
    }

    if (val >= r.mutWarnMin) {
      return {
        code: "warn",
        badge: "Hơi Biến",
        label: `Cơ Quan Hơi Biến (${r.mutWarnMin}–${r.mutDangerMin - 1})`,
        debuffs: [
          `Hồi máu chỉ còn ${Math.round(r.mutWarnHealMult * 100)}% • Nhận +${Math.round((r.mutWarnIncomingDmgMult - 1) * 100)}% sát thương`
        ]
      };
    }

    return {
      code: "calm",
      badge: "Thể Toàn",
      label: "Khá Bình Thường (0–19)",
      debuffs: [
        `${Math.round(r.mutLowWarpChance * 100)}% cơ hội biến dạng vi tế rồi tự tan biến`
      ]
    };
  },

  resetGhostStreak(state) {
    if (!state) return;
    state.lastActionWasGhostSm = false;
    state.ghostSmStreakTurns = 0;
  },

  triggerFatalOutcome(state, reason, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    if (typeof WORLD_DECAY !== "undefined") WORLD_DECAY.onPlayerDeath(reason, logFn);
    if (typeof resetDaoGuiCharacterState === "function") resetDaoGuiCharacterState(state);
    state.hp = 0;
    state.kiemKhi = 0;
    if (typeof resetBranchResources === "function") resetBranchResources(state);
    state.isDead = true;
    state.deathReason = reason;
    state.currentFoe = null;
    state.activeScenario = null;
    state.activeMinigame = null;
    state.nguyenAnhChoice = null;
    state.leylineScoutBuff = null;
    if (logFn) {
      logFn(`TỬ VONG: ${reason} — Đạo đồ đứt đoạn, hãy bấm Làm Lại Từ Đầu.`);
    }
    if (typeof saveGameState === "function") {
      saveGameState(state);
    }
    if (typeof render === "function") {
      render();
    }
  },

  restartFromScratch(state, logFn = typeof addLog === "function" ? addLog : null) {
    if (typeof clearSavedGameState === "function") {
      clearSavedGameState();
    }
    if (typeof resetGameToStart === "function") {
      resetGameToStart();
      return;
    }
    if (state && typeof createInitialState === "function") {
      const fresh = createInitialState();
      Object.keys(state).forEach((k) => delete state[k]);
      Object.assign(state, fresh);
      state.kiemKhi = 0;
      if (typeof resetBranchResources === "function") resetBranchResources(state);
      state.started = false;
      state.isDead = false;
      state.deathReason = "";
      state.activeMinigame = null;
      if (logFn) {
        logFn("Đã làm lại từ đầu — chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng để nhập đạo.");
      }
      if (typeof saveGameState === "function") {
        saveGameState(state);
      }
    }
  },

  triggerEldritchDevour(state, reason, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    const r = this.rules;

    state.devouredTurnsLeft = r.devourTurns;
    state.sanity = Number(state.sanity || 0) - r.devourSanityLoss;
    state.hp = Number(state.hp || 0) - r.devourHpLoss;

    if (Math.random() < r.devourXpLossChance) {
      state.xp = Math.max(0, Number(state.xp || 0) - r.devourXpLoss);
      if (logFn) {
        logFn(
          `[Ô nhiễm / Phản phệ] QUỶ DỊ THÔN PHỆ (${reason})! -${r.devourSanityLoss} Minh Tâm, -${r.devourHpLoss} Khí Huyết, hao tổn -${r.devourXpLoss} Tu Vi.`
        );
      }
    } else if (logFn) {
      logFn(
        `[Ô nhiễm / Phản phệ] QUỶ DỊ THÔN PHỆ (${reason})! -${r.devourSanityLoss} Minh Tâm, -${r.devourHpLoss} Khí Huyết, khóa tạm thời thao tác.`
      );
    }

    const pool = r.lockableButtons;
    state.lockedButtonIds = [pool[Math.floor(Math.random() * pool.length)]];
  },

  applyEldritchAction(state, baseGhostGain, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    const r = this.rules;

    state.exposedToSpiritOrGhost = true;
    state.ghostSmStreakTurns = state.lastActionWasGhostSm
      ? Number(state.ghostSmStreakTurns || 0) + 1
      : 1;
    state.lastActionWasGhostSm = true;

    let ghostGain = Number(baseGhostGain || 0);
    let mutGain = 0;

    if (state.ghostSmStreakTurns >= 2) {
      ghostGain = Math.round(ghostGain * r.streakMultiplier);
      if (Number(state.ghostTaint || 0) + ghostGain >= r.streakSurgeGhostThreshold) {
        const surge = state.branchId === "quy-tu" ? r.ghostBranchSurge : r.normalBranchSurge;
        ghostGain += surge.ghost;
        mutGain += surge.mut;
        if (logFn) {
          logFn("Quy tắc quỷ dị bùng phát: dùng SM quỷ dị liên tiếp chạm ngưỡng — Quỷ Hóa & Dị Hóa tăng vọt!");
        }
      }
    }

    ghostGain = this.scaleTaintGain(state, ghostGain);
    mutGain = this.scaleTaintGain(state, mutGain);

    state.ghostTaint = Math.max(0, Math.min(100, Number(state.ghostTaint || 0) + ghostGain));
    state.mutTaint = Math.max(0, Math.min(100, Number(state.mutTaint || 0) + mutGain));
    state.sanity =
      Number(state.sanity || 0) -
      (r.baseSanityLossPerStreak + state.ghostSmStreakTurns * r.extraSanityLossPerTurn);

    if (
      state.branchId !== "quy-tu" &&
      (Number(state.ghostTaint || 0) >= r.nonGhostDevourGhostLimit ||
        Number(state.sanity || 0) <= r.nonGhostDevourSanityLimit)
    ) {
      this.triggerEldritchDevour(state, "Vượt ngưỡng chịu đựng quỷ dị", logFn);
    }
  },

  getOutGoingDamageMult(state, isGhostSkill = false) {
    const g = Number((state && state.ghostTaint) || 0);
    const r = this.rules;
    if (g >= r.ghostLethalMin) return isGhostSkill ? r.ghostLethalDmgMult + 0.1 : r.ghostLethalDmgMult;
    if (g >= r.ghostCriticalMin) return isGhostSkill ? r.ghostCriticalDmgMult + 0.1 : r.ghostCriticalDmgMult;
    if (g >= r.ghostDangerMin) return isGhostSkill ? r.ghostDangerDmgMult + 0.07 : r.ghostDangerDmgMult;
    if (g >= r.ghostWarnMin) return isGhostSkill ? r.ghostWarnDmgMult : 1.06;
    return 1;
  },

  getHealMultiplier(state) {
    const m = Number((state && state.mutTaint) || 0);
    const r = this.rules;
    if (m >= r.mutLethalMin) return r.mutLethalHealMult;
    if (m >= r.mutCriticalMin) return r.mutCriticalHealMult;
    if (m >= r.mutDangerMin) return r.mutDangerHealMult;
    if (m >= r.mutWarnMin) return r.mutWarnHealMult;
    return 1;
  },

  getIncomingDamageMultiplier(state) {
    const m = Number((state && state.mutTaint) || 0);
    const g = Number((state && state.ghostTaint) || 0);
    const r = this.rules;

    let mutMult = 1;
    if (m >= r.mutLethalMin) mutMult = r.mutLethalIncomingDmgMult;
    else if (m >= r.mutCriticalMin) mutMult = r.mutCriticalIncomingDmgMult;
    else if (m >= r.mutDangerMin) mutMult = r.mutDangerIncomingDmgMult;
    else if (m >= r.mutWarnMin) mutMult = r.mutWarnIncomingDmgMult;

    let ghostMult = 1;
    if (g >= r.ghostLethalMin) ghostMult = r.ghostLethalIncomingMult;
    else if (g >= r.ghostCriticalMin) ghostMult = r.ghostCriticalIncomingMult;
    else if (g >= r.ghostDangerMin) ghostMult = r.ghostDangerIncomingMult;

    const kimThanReduction = state?.branchId === "luyen-the" && Number(state?.kimThanTurns || 0) > 0
      ? Number(state.kimThanReduction || 0)
      : 0;
    return Math.max(0.01, Math.max(mutMult, ghostMult) * (1 - kimThanReduction));
  },

  applyIncomingDamage(state, rawDmg, sourceLabel = "Sát thương", logFn = typeof addLog === "function" ? addLog : null, category = "Đòn đánh") {
    if (!state || state.isDead) return 0;
    const mult = this.getIncomingDamageMultiplier(state);
    const finalDmg = Math.max(1, Math.round(Number(rawDmg || 0) * mult));
    state.hp = Number(state.hp || 0) - finalDmg;
    const nextHp = Math.max(0, Number(state.hp || 0));
    const maxHp = Math.max(1, Number(state.maxHp || 100));
    const tag = mult > 1 ? "Ô nhiễm / Phản phệ" : category;

    if (logFn) {
      if (mult > 1) {
        const pct = Math.round((mult - 1) * 100);
        logFn(`[${tag}] Ô nhiễm khuếch đại +${pct}% sát thương nhận vào (${sourceLabel}): mất ${finalDmg} Khí Huyết (còn ${nextHp}/${maxHp}).`);
      } else {
        logFn(`[${tag}] ${sourceLabel} gây ${finalDmg} sát thương Khí Huyết (còn ${nextHp}/${maxHp}).`);
      }
    }
    return finalDmg;
  },

  applyCultivateTaintEffects(state, baseXpGain, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return baseXpGain;
    const g = Number(state.ghostTaint || 0);
    const m = Number(state.mutTaint || 0);
    const r = this.rules;
    let xpGain = baseXpGain;

    if (g < r.ghostWarnMin) {
      if (Math.random() < r.ghostLowDisturbChance) {
        xpGain = Math.max(1, Math.round(xpGain * r.ghostLowXpMult));
        state.sanity = Number(state.sanity || 0) - r.ghostLowSanityLoss;
        if (logFn) {
          logFn(
            `Quỷ Hóa nhẹ (0–19): sao nhãng nhẹ, -${r.ghostLowSanityLoss} Minh Tâm, Tu Vi x${r.ghostLowXpMult}.`
          );
        }
      }
    } else if (g < r.ghostDangerMin) {
      if (Math.random() < r.ghostWarnHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostWarnSanityLoss;
        if (logFn) {
          logFn(`Ảo giác quỷ khí (20–44): bóng mờ lướt qua thức hải, -${r.ghostWarnSanityLoss} Minh Tâm.`);
        }
      }
    } else if (g < r.ghostCriticalMin) {
      state.hp = Number(state.hp || 0) - r.ghostDangerHpCost;
      if (Math.random() < r.ghostDangerHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostDangerHallucinationSanityLoss;
        if (logFn) {
          logFn(
            `[Ô nhiễm / Phản phệ] Quỷ Lực Xung Kích (45–74): -${r.ghostDangerHpCost} Khí Huyết & ảo giác -${r.ghostDangerHallucinationSanityLoss} Minh Tâm.`
          );
        }
      } else if (logFn) {
        logFn(`[Ô nhiễm / Phản phệ] Quỷ Lực Xung Kích (45–74): hao tổn -${r.ghostDangerHpCost} Khí Huyết khi tu luyện.`);
      }
    } else if (g < r.ghostLethalMin) {
      if (Math.random() < r.ghostCriticalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostCriticalHallucinationSanityLoss;
        if (logFn) {
          logFn(
            `Quỷ Khí Tràn Ngập (75–89): ảo giác & ảo thính dồn dập (-${r.ghostCriticalHallucinationSanityLoss} Minh Tâm).`
          );
        }
      }
      if (r.ghostCriticalBacklashChance > 0 && Math.random() < r.ghostCriticalBacklashChance) {
        this.triggerFatalOutcome(state, "Quỷ Hóa 75–89 phản phệ nặng mà chết", logFn);
        return 0;
      }
    } else {
      if (Math.random() < r.ghostLethalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostLethalHallucinationSanityLoss;
        if (logFn) {
          logFn(
            `Quỷ Dị Xâm Thực (≥90): thần trí rạn nứt dữ dội (-${r.ghostLethalHallucinationSanityLoss} Minh Tâm)!`
          );
        }
      }
      this.triggerFatalOutcome(state, "Quỷ Dị Xâm Thực chạm ngưỡng 90 mà chết", logFn);
      return 0;
    }

    if (m < r.mutWarnMin && Math.random() < r.mutLowWarpChance) {
      if (logFn) logFn("Dị Hóa vi diệu (0–19): vài khớp xương hơi biến dạng rồi lập tức tan biến.");
    }

    return xpGain;
  },

  applyPostActionTaintChecks(state, usedSkillOrAction = false, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    const g = Number(state.ghostTaint || 0);
    const m = Number(state.mutTaint || 0);
    const r = this.rules;

    if (g >= r.ghostLethalMin) {
      state.sanity = Number(state.sanity || 0) - r.ghostLethalSanityLossPerTurn;
      if (logFn) logFn(`Quỷ Dị Xâm Thực (≥90): mất -${r.ghostLethalSanityLossPerTurn} Minh Tâm/lượt.`);
    } else if (g >= r.ghostCriticalMin) {
      state.sanity = Number(state.sanity || 0) - r.ghostCriticalSanityLossPerTurn;
      if (logFn) logFn(`Quỷ Khí Tràn Ngập (75–89): mất -${r.ghostCriticalSanityLossPerTurn} Minh Tâm/lượt.`);
    } else if (g >= r.ghostDangerMin) {
      state.sanity = Number(state.sanity || 0) - r.ghostDangerSanityLossPerTurn;
      if (logFn) logFn(`Quỷ Lực Xung Kích (45–74): mất -${r.ghostDangerSanityLossPerTurn} Minh Tâm/lượt.`);
    }

    if (usedSkillOrAction && g >= r.ghostDangerMin && g < r.ghostCriticalMin) {
      state.hp = Number(state.hp || 0) - r.ghostDangerHpCost;
      if (logFn) {
        logFn(`[Ô nhiễm / Phản phệ] Quỷ Lực Xung Kích (45–74): trừ -${r.ghostDangerHpCost} Khí Huyết sau khi vận chiêu/hành động.`);
      }
      if (Math.random() < r.ghostDangerHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostDangerHallucinationSanityLoss;
        if (logFn) {
          logFn(`Ảo giác quỷ đạo ập đến (-${r.ghostDangerHallucinationSanityLoss} Minh Tâm).`);
        }
      }
    }

    if (g >= r.ghostLethalMin) {
      if (Math.random() < r.ghostLethalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostLethalHallucinationSanityLoss;
        if (logFn) {
          logFn(
            `Quỷ Dị Xâm Thực (≥90): ảo giác & ảo thính cực hạn (-${r.ghostLethalHallucinationSanityLoss} Minh Tâm)!`
          );
        }
      }
      this.triggerFatalOutcome(state, "Quỷ Dị Xâm Thực chạm ngưỡng 90 mà chết", logFn);
      return;
    }

    if (g >= r.ghostCriticalMin) {
      if (Math.random() < r.ghostCriticalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - r.ghostCriticalHallucinationSanityLoss;
        if (logFn) {
          logFn(
            `Quỷ Khí Tràn Ngập (75–89): thần trí rạn nứt (-${r.ghostCriticalHallucinationSanityLoss} Minh Tâm)!`
          );
        }
      }
      if (r.ghostCriticalBacklashChance > 0 && Math.random() < r.ghostCriticalBacklashChance) {
        this.triggerFatalOutcome(state, "Quỷ Hóa 75–89 phản phệ nặng mà chết", logFn);
        return;
      }
    }

    if (m >= r.mutLethalMin) {
      this.triggerFatalOutcome(state, "Ô Nhiễm Trọc Thể chạm ngưỡng 90 mà chết", logFn);
      return;
    }
    if (m >= r.mutCriticalMin && r.mutSevereExplodeChance > 0 && Math.random() < r.mutSevereExplodeChance) {
      this.triggerFatalOutcome(state, "Dị Hóa 75–89 biến dạng nặng — thân thể bạo thể mà chết", logFn);
    }
  },

  tickEldritchTurn(state, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    if (Number(state.devouredTurnsLeft || 0) > 0) {
      state.devouredTurnsLeft -= 1;
      if (state.devouredTurnsLeft <= 0) {
        state.devouredTurnsLeft = 0;
        state.lockedButtonIds = [];
        if (logFn) {
          logFn("Quỷ dị lắng xuống, các thao tác đã mở khóa.");
        }
      }
    }
  }
};
