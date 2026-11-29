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

    // Mốc Quỷ Hóa (0-19, 20-44, 45-75, 76-89, 90-100)
    ghostMidDmgMult: 1.12,
    ghostMidHallucinationChance: 0.25,
    ghostHighDmgMult: 1.32,
    ghostHighHpCost: 4,
    ghostHighHallucinationChance: 0.55,
    ghostSevereHallucinationChance: 0.75,
    ghostSevereBacklashChance: 0.35,
    ghostLethalThreshold: 90,
    ghostLethalChance: 0.5,
    ghostLethalHallucinationChance: 0.85,

    // Mốc Dị Hóa (0-19, 20-44, 45-75, 76-89, 90-100)
    mutLowWarpChance: 0.2,
    mutMidHealMult: 0.75,
    mutMidIncomingDmgMult: 1.05,
    mutHighHealMult: 0.5,
    mutHighIncomingDmgMult: 1.25,
    mutHighBleedIntervalMs: 300,
    mutHighBleedHpLoss: 1,
    mutSevereExplodeChance: 0.35,
    mutLethalThreshold: 90,
    mutLethalChance: 0.5
  },

  getGhostStatus(ghostTaint) {
    const val = Number(ghostTaint || 0);
    const r = this.rules;

    if (val >= r.ghostLethalThreshold) {
      return {
        code: "lethal",
        badge: "Quỷ Xâm Thực 50/50",
        label: "Quỷ Dị Xâm Thực • 50% Tử Vong",
        debuffs: [
          "50% xác suất Quỷ Dị Xâm Thực bạo tử trực tiếp",
          "85% gặp ảo giác & ảo thính nặng (-14 Minh Tâm)",
          "Tăng mạnh sát thương chiêu thức, dễ mất kiểm soát đạo tâm"
        ]
      };
    }

    if (val >= 76) {
      return {
        code: "critical",
        badge: "Quỷ Khí Tràn Ngập",
        label: "Quỷ Khí Tràn Ngập • 35% Phản Phệ",
        debuffs: [
          "35% nguy cơ phản phệ nặng khi vận lực/hành động",
          "75% xuất hiện ảo giác dày đặc (-12 Minh Tâm)",
          "Tăng sát thương gây ra nhưng bào mòn thần thức nhanh"
        ]
      };
    }

    if (val >= 45) {
      return {
        code: "danger",
        badge: "Xung Kích",
        label: "Quỷ Lực Xung Kích • -4 HP/lượt",
        debuffs: [
          `Mất ${r.ghostHighHpCost} Khí Huyết mỗi lần hành động/vận chiêu`,
          "55% xuất hiện ảo giác (-7 đến -8 Minh Tâm)",
          "Tăng sát thương chiêu thức nhưng kinh mạch chịu áp lực cao"
        ]
      };
    }

    if (val >= 20) {
      return {
        code: "warn",
        badge: "Quỷ Khí Bén",
        label: "Quỷ Khí Bắt Đầu Bén • 25% Ảo Giác",
        debuffs: [
          "25% xuất hiện ảo giác khi tu luyện (-5 Minh Tâm)",
          "+12% sát thương kỹ năng quỷ • Dùng liên tiếp dễ bùng phát"
        ]
      };
    }

    return {
      code: "calm",
      badge: "Tâm Ổn",
      label: "Tạm Ổn • Ít Biến Động",
      debuffs: [
        "18% sao nhãng nhẹ khi tu luyện (-2 Minh Tâm, giảm nhẹ Tu Vi)"
      ]
    };
  },

  getMutStatus(mutTaint) {
    const val = Number(mutTaint || 0);
    const r = this.rules;

    if (val >= r.mutLethalThreshold) {
      return {
        code: "lethal",
        badge: "Trọc Thể 50/50",
        label: "Ô Nhiễm Trọc Thể • 50% Tử Vong",
        debuffs: [
          "50% xác suất Ô Nhiễm Trọc Thể ăn mòn nhục thân mà chết",
          "Hồi máu chỉ còn 50% • Nhận +25% sát thương",
          "Chảy máu mỗi 0.3s khi ở vùng biến dị (45–75)"
        ]
      };
    }

    if (val >= 76) {
      return {
        code: "critical",
        badge: "Dị Hóa Cực Hạn",
        label: "Dị Hóa Gần Giới Hạn • 35% Bạo Thể",
        debuffs: [
          "35% nguy cơ bạo thể biến dạng nặng nếu không hạ chỉ số",
          "Hồi máu chỉ còn 50% • Nhận +25% sát thương",
          "Dễ mất kiểm soát nhục thân, cần tĩnh tâm/giải ô nhiễm sớm"
        ]
      };
    }

    if (val >= 45) {
      return {
        code: "danger",
        badge: "Biến Dị",
        label: "Đa Cơ Quan Biến Dị • -50% Hồi Máu",
        debuffs: [
          "Giảm 50% hiệu quả hồi phục Khí Huyết",
          "Tăng +25% sát thương nhận vào",
          "Chảy máu mỗi 0.3s (-1 HP/nhịp) khi hoạt động"
        ]
      };
    }

    if (val >= 20) {
      return {
        code: "warn",
        badge: "Hơi Biến",
        label: "Cơ Quan Hơi Biến • -25% Hồi Máu",
        debuffs: [
          "Giảm 25% hiệu quả hồi phục Khí Huyết",
          "Tăng +5% sát thương nhận vào"
        ]
      };
    }

    return {
      code: "calm",
      badge: "Thể Toàn",
      label: "Khá Bình Thường",
      debuffs: [
        "20% cơ hội biến dạng vi tế rồi tự tan biến"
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
    state.hp = 0;
    state.isDead = true;
    state.deathReason = reason;
    state.currentFoe = null;
    state.activeScenario = null;
    if (logFn) {
      logFn(`TỬ VONG: ${reason} — Đạo đồ đứt đoạn, hãy bấm Làm Lại Từ Đầu để hồi sinh.`);
    }
    if (typeof saveGameState === "function") {
      saveGameState(state);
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
      state.started = false;
      state.isDead = false;
      state.deathReason = "";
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
          `QUỶ DỊ THÔN PHỆ (${reason})! -${r.devourSanityLoss} Minh Tâm, -${r.devourHpLoss} Khí Huyết, hao tổn -${r.devourXpLoss} Tu Vi.`
        );
      }
    } else if (logFn) {
      logFn(
        `QUỶ DỊ THÔN PHỆ (${reason})! -${r.devourSanityLoss} Minh Tâm, -${r.devourHpLoss} Khí Huyết, khóa tạm thời thao tác.`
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
    if (g >= 76) return isGhostSkill ? r.ghostHighDmgMult + 0.15 : r.ghostHighDmgMult;
    if (g >= 45) return isGhostSkill ? r.ghostHighDmgMult : 1.18;
    if (g >= 20) return isGhostSkill ? r.ghostMidDmgMult : 1.06;
    return 1;
  },

  getHealMultiplier(state) {
    const m = Number((state && state.mutTaint) || 0);
    const r = this.rules;
    if (m >= 45) return r.mutHighHealMult;
    if (m >= 20) return r.mutMidHealMult;
    return 1;
  },

  getIncomingDamageMultiplier(state) {
    const m = Number((state && state.mutTaint) || 0);
    const r = this.rules;
    if (m >= 45) return r.mutHighIncomingDmgMult;
    if (m >= 20) return r.mutMidIncomingDmgMult;
    return 1;
  },

  applyIncomingDamage(state, rawDmg, sourceLabel = "Sát thương", logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return 0;
    const mult = this.getIncomingDamageMultiplier(state);
    const finalDmg = Math.max(1, Math.round(Number(rawDmg || 0) * mult));
    state.hp = Number(state.hp || 0) - finalDmg;

    if (mult > 1 && logFn) {
      const pct = Math.round((mult - 1) * 100);
      logFn(`Dị Hóa khuếch đại +${pct}% sát thương nhận vào (${sourceLabel}): mất ${finalDmg} Khí Huyết.`);
    }
    return finalDmg;
  },

  applyCultivateTaintEffects(state, baseXpGain, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return baseXpGain;
    const g = Number(state.ghostTaint || 0);
    const m = Number(state.mutTaint || 0);
    const r = this.rules;
    let xpGain = baseXpGain;

    if (g < 20) {
      if (Math.random() < 0.18) {
        xpGain = Math.max(1, Math.round(xpGain * 0.9));
        state.sanity = Number(state.sanity || 0) - 2;
        if (logFn) logFn("Quỷ Hóa nhẹ (0–19): lâu lâu sao nhãng nhẹ, -2 Minh Tâm, Tu Vi giảm nhẹ.");
      }
    } else if (g < 45) {
      if (Math.random() < r.ghostMidHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 5;
        if (logFn) logFn("Ảo giác quỷ khí (20–44): bóng mờ lướt qua thức hải, -5 Minh Tâm.");
      }
    } else if (g <= 75) {
      state.hp = Number(state.hp || 0) - r.ghostHighHpCost;
      if (Math.random() < r.ghostHighHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 8;
        if (logFn) {
          logFn(
            `Quỷ Lực Xung Kích (45–75): -${r.ghostHighHpCost} Khí Huyết mỗi lần hành động, ảo giác xuất hiện thường xuyên (-8 Minh Tâm).`
          );
        }
      } else if (logFn) {
        logFn(`Quỷ Lực Xung Kích (45–75): hao tổn -${r.ghostHighHpCost} Khí Huyết do quỷ lực va chạm kinh mạch.`);
      }
    } else if (g < r.ghostLethalThreshold) {
      if (Math.random() < r.ghostSevereHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 12;
        if (logFn) logFn("Quỷ Khí Tràn Ngập (76–89): ảo giác & ảo thính dồn dập (-12 Minh Tâm).");
      }
      if (Math.random() < r.ghostSevereBacklashChance) {
        this.triggerFatalOutcome(state, "Quỷ Hóa 76–89 phản phệ nặng mà chết", logFn);
        return 0;
      }
    } else {
      if (Math.random() < r.ghostLethalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 14;
        if (logFn) logFn("Quỷ Dị Xâm Thực (≥90): thần trí rạn nứt dữ dội (-14 Minh Tâm)!");
      }
      if (Math.random() < r.ghostLethalChance) {
        this.triggerFatalOutcome(state, "Quỷ Dị Xâm Thực (≥90, xác suất 50/50) mà chết", logFn);
        return 0;
      }
    }

    if (m < 20 && Math.random() < r.mutLowWarpChance) {
      if (logFn) logFn("Dị Hóa vi diệu (0–19): vài khớp xương hơi biến dạng rồi lập tức tan biến.");
    }

    return xpGain;
  },

  applyPostActionTaintChecks(state, usedSkillOrAction = false, logFn = typeof addLog === "function" ? addLog : null) {
    if (!state || state.isDead) return;
    const g = Number(state.ghostTaint || 0);
    const m = Number(state.mutTaint || 0);
    const r = this.rules;

    if (usedSkillOrAction && g >= 45 && g <= 75) {
      state.hp = Number(state.hp || 0) - r.ghostHighHpCost;
      if (logFn) {
        logFn(`Quỷ Lực Xung Kích (45–75): trừ -${r.ghostHighHpCost} Khí Huyết sau khi vận chiêu/hành động.`);
      }
      if (Math.random() < r.ghostHighHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 7;
        if (logFn) logFn("Ảo giác quỷ đạo ập đến thường xuyên (-7 Minh Tâm).");
      }
    }

    if (g >= r.ghostLethalThreshold) {
      if (Math.random() < r.ghostLethalHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 14;
        if (logFn) logFn("Quỷ Dị Xâm Thực (≥90): ảo giác & ảo thính cực hạn (-14 Minh Tâm)!");
      }
      if (Math.random() < r.ghostLethalChance) {
        this.triggerFatalOutcome(state, "Quỷ Dị Xâm Thực (≥90, xác suất 50/50) mà chết", logFn);
        return;
      }
    } else if (g >= 76) {
      if (Math.random() < r.ghostSevereHallucinationChance) {
        state.sanity = Number(state.sanity || 0) - 12;
        if (logFn) logFn("Quỷ Khí Tràn Ngập (76–89): thần trí rạn nứt (-12 Minh Tâm)!");
      }
      if (Math.random() < r.ghostSevereBacklashChance) {
        this.triggerFatalOutcome(state, "Quỷ Hóa 76–89 phản phệ nặng mà chết", logFn);
        return;
      }
    }

    if (m >= r.mutLethalThreshold) {
      if (Math.random() < r.mutLethalChance) {
        this.triggerFatalOutcome(state, "Ô Nhiễm Trọc Thể (≥90, xác suất 50/50) mà chết", logFn);
        return;
      }
    } else if (m >= 76) {
      if (Math.random() < r.mutSevereExplodeChance) {
        this.triggerFatalOutcome(state, "Dị Hóa 76–89 biến dạng nặng — thân thể bạo thể mà chết", logFn);
        return;
      }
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
