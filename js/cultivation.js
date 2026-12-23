const CULTIVATION_DATA = {
  subRanks: ["Hạ", "Trung", "Thượng"],
  nineGrades: [
    "Nhất Phẩm",
    "Nhị Phẩm",
    "Tam Phẩm",
    "Tứ Phẩm",
    "Ngũ Phẩm",
    "Lục Phẩm",
    "Thất Phẩm",
    "Bát Phẩm",
    "Cửu Phẩm"
  ],

  realmsByBranch: {
    "luyen-khi": [
      { name: "Phàm Thai • Hạ", floor: 1, xpReq: 45, riskBase: 0.04 },
      { name: "Phàm Thai • Trung", floor: 1, xpReq: 55, riskBase: 0.05 },
      { name: "Phàm Thai • Thượng", floor: 1, xpReq: 65, riskBase: 0.06 },
      { name: "Luyện Khí • Hạ", floor: 2, xpReq: 85, riskBase: 0.1 },
      { name: "Luyện Khí • Trung", floor: 2, xpReq: 100, riskBase: 0.12 },
      { name: "Luyện Khí • Thượng", floor: 2, xpReq: 120, riskBase: 0.15 },
      { name: "Trúc Cơ • Hạ", floor: 3, xpReq: 145, riskBase: 0.18 },
      { name: "Trúc Cơ • Trung", floor: 3, xpReq: 170, riskBase: 0.21 },
      { name: "Trúc Cơ • Thượng", floor: 3, xpReq: 200, riskBase: 0.24 },
      { name: "Kim Đan • Hạ", floor: 4, xpReq: 235, riskBase: 0.27 },
      { name: "Kim Đan • Trung", floor: 4, xpReq: 270, riskBase: 0.3 },
      { name: "Kim Đan • Thượng", floor: 4, xpReq: 310, riskBase: 0.34 },
      { name: "Nguyên Anh • Hạ", floor: 5, xpReq: 355, riskBase: 0.37 },
      { name: "Nguyên Anh • Trung", floor: 5, xpReq: 405, riskBase: 0.4 },
      { name: "Nguyên Anh • Thượng", floor: 5, xpReq: 460, riskBase: 0.44 },
      { name: "Hóa Thần • Hạ", floor: 6, xpReq: 520, riskBase: 0.47 },
      { name: "Hóa Thần • Trung", floor: 6, xpReq: 585, riskBase: 0.5 },
      { name: "Hóa Thần • Thượng", floor: 6, xpReq: 655, riskBase: 0.54 },
      { name: "Luyện Hư • Hạ", floor: 7, xpReq: 730, riskBase: 0.57 },
      { name: "Luyện Hư • Trung", floor: 7, xpReq: 810, riskBase: 0.6 },
      { name: "Luyện Hư • Thượng", floor: 7, xpReq: 895, riskBase: 0.64 },
      { name: "Đại Thừa • Hạ", floor: 8, xpReq: 985, riskBase: 0.67 },
      { name: "Đại Thừa • Trung", floor: 8, xpReq: 1080, riskBase: 0.7 },
      { name: "Đại Thừa • Thượng", floor: 8, xpReq: 1180, riskBase: 0.73 },
      { name: "Độ Kiếp • Hạ", floor: 9, xpReq: 1290, riskBase: 0.76 },
      { name: "Độ Kiếp • Trung", floor: 9, xpReq: 1410, riskBase: 0.79 },
      { name: "Độ Kiếp • Thượng", floor: 9, xpReq: 1550, riskBase: 0.82 }
    ],

    "luyen-the": [
      { name: "Phàm Thai • Hạ", floor: 1, xpReq: 50, riskBase: 0.04 },
      { name: "Phàm Thai • Trung", floor: 1, xpReq: 60, riskBase: 0.05 },
      { name: "Phàm Thai • Thượng", floor: 1, xpReq: 72, riskBase: 0.07 },
      { name: "Khai Mạch • Hạ", floor: 2, xpReq: 95, riskBase: 0.11 },
      { name: "Khai Mạch • Trung", floor: 2, xpReq: 112, riskBase: 0.13 },
      { name: "Khai Mạch • Thượng", floor: 2, xpReq: 132, riskBase: 0.16 },
      { name: "Ngưng Huyết • Hạ", floor: 3, xpReq: 158, riskBase: 0.19 },
      { name: "Ngưng Huyết • Trung", floor: 3, xpReq: 185, riskBase: 0.22 },
      { name: "Ngưng Huyết • Thượng", floor: 3, xpReq: 215, riskBase: 0.25 },
      { name: "Nghịch Huyết • Hạ", floor: 4, xpReq: 250, riskBase: 0.28 },
      { name: "Nghịch Huyết • Trung", floor: 4, xpReq: 288, riskBase: 0.31 },
      { name: "Nghịch Huyết • Thượng", floor: 4, xpReq: 330, riskBase: 0.35 },
      { name: "Luyện Tạng • Hạ", floor: 5, xpReq: 375, riskBase: 0.38 },
      { name: "Luyện Tạng • Trung", floor: 5, xpReq: 425, riskBase: 0.41 },
      { name: "Luyện Tạng • Thượng", floor: 5, xpReq: 480, riskBase: 0.45 },
      { name: "Ngưng Kình • Hạ", floor: 6, xpReq: 540, riskBase: 0.48 },
      { name: "Ngưng Kình • Trung", floor: 6, xpReq: 605, riskBase: 0.51 },
      { name: "Ngưng Kình • Thượng", floor: 6, xpReq: 675, riskBase: 0.55 },
      { name: "Đồ Long • Hạ", floor: 7, xpReq: 750, riskBase: 0.58 },
      { name: "Đồ Long • Trung", floor: 7, xpReq: 830, riskBase: 0.61 },
      { name: "Đồ Long • Thượng", floor: 7, xpReq: 915, riskBase: 0.65 },
      { name: "Linh Thể • Hạ", floor: 8, xpReq: 1005, riskBase: 0.68 },
      { name: "Linh Thể • Trung", floor: 8, xpReq: 1100, riskBase: 0.71 },
      { name: "Linh Thể • Thượng", floor: 8, xpReq: 1205, riskBase: 0.74 },
      { name: "Bất Hủ • Hạ", floor: 9, xpReq: 1320, riskBase: 0.77 },
      { name: "Bất Hủ • Trung", floor: 9, xpReq: 1445, riskBase: 0.8 },
      { name: "Bất Hủ • Thượng", floor: 9, xpReq: 1580, riskBase: 0.84 }
    ],

    "quy-tu": [
      { name: "Phàm Thai • Hạ", floor: 1, xpReq: 45, riskBase: 0.05 },
      { name: "Phàm Thai • Trung", floor: 1, xpReq: 55, riskBase: 0.06 },
      { name: "Phàm Thai • Thượng", floor: 1, xpReq: 68, riskBase: 0.08 },
      { name: "Vọng Hồn • Hạ", floor: 2, xpReq: 90, riskBase: 0.12 },
      { name: "Vọng Hồn • Trung", floor: 2, xpReq: 108, riskBase: 0.14 },
      { name: "Vọng Hồn • Thượng", floor: 2, xpReq: 128, riskBase: 0.17 },
      { name: "Dẫn Quỷ • Hạ", floor: 3, xpReq: 152, riskBase: 0.2 },
      { name: "Dẫn Quỷ • Trung", floor: 3, xpReq: 178, riskBase: 0.23 },
      { name: "Dẫn Quỷ • Thượng", floor: 3, xpReq: 208, riskBase: 0.26 },
      { name: "Hóa Sát • Hạ", floor: 4, xpReq: 242, riskBase: 0.29 },
      { name: "Hóa Sát • Trung", floor: 4, xpReq: 280, riskBase: 0.32 },
      { name: "Hóa Sát • Thượng", floor: 4, xpReq: 322, riskBase: 0.36 },
      { name: "Minh Tướng • Hạ", floor: 5, xpReq: 368, riskBase: 0.39 },
      { name: "Minh Tướng • Trung", floor: 5, xpReq: 418, riskBase: 0.42 },
      { name: "Minh Tướng • Thượng", floor: 5, xpReq: 472, riskBase: 0.46 },
      { name: "U Minh • Hạ", floor: 6, xpReq: 530, riskBase: 0.49 },
      { name: "U Minh • Trung", floor: 6, xpReq: 592, riskBase: 0.52 },
      { name: "U Minh • Thượng", floor: 6, xpReq: 660, riskBase: 0.56 },
      { name: "Quỷ Vương • Hạ", floor: 7, xpReq: 735, riskBase: 0.59 },
      { name: "Quỷ Vương • Trung", floor: 7, xpReq: 815, riskBase: 0.62 },
      { name: "Quỷ Vương • Thượng", floor: 7, xpReq: 900, riskBase: 0.66 },
      { name: "U Đô • Hạ", floor: 8, xpReq: 990, riskBase: 0.69 },
      { name: "U Đô • Trung", floor: 8, xpReq: 1085, riskBase: 0.72 },
      { name: "U Đô • Thượng", floor: 8, xpReq: 1185, riskBase: 0.75 },
      { name: "Vô Gian • Hạ", floor: 9, xpReq: 1295, riskBase: 0.78 },
      { name: "Vô Gian • Trung", floor: 9, xpReq: 1415, riskBase: 0.81 },
      { name: "Vô Gian • Thượng", floor: 9, xpReq: 1550, riskBase: 0.85 }
    ],

    "kiem-tu": [
      { name: "Nhất Chuyển • Hạ", floor: 1, xpReq: 45, riskBase: 0.04 },
      { name: "Nhất Chuyển • Trung", floor: 1, xpReq: 55, riskBase: 0.05 },
      { name: "Nhất Chuyển • Thượng", floor: 1, xpReq: 65, riskBase: 0.06 },
      { name: "Nhị Chuyển • Hạ", floor: 2, xpReq: 85, riskBase: 0.1 },
      { name: "Nhị Chuyển • Trung", floor: 2, xpReq: 100, riskBase: 0.12 },
      { name: "Nhị Chuyển • Thượng", floor: 2, xpReq: 120, riskBase: 0.15 },
      { name: "Tam Chuyển • Hạ", floor: 3, xpReq: 145, riskBase: 0.18 },
      { name: "Tam Chuyển • Trung", floor: 3, xpReq: 170, riskBase: 0.21 },
      { name: "Tam Chuyển • Thượng", floor: 3, xpReq: 200, riskBase: 0.24 },
      { name: "Tứ Chuyển • Hạ", floor: 4, xpReq: 235, riskBase: 0.27 },
      { name: "Tứ Chuyển • Trung", floor: 4, xpReq: 270, riskBase: 0.3 },
      { name: "Tứ Chuyển • Thượng", floor: 4, xpReq: 310, riskBase: 0.34 },
      { name: "Ngũ Chuyển • Hạ", floor: 5, xpReq: 355, riskBase: 0.37 },
      { name: "Ngũ Chuyển • Trung", floor: 5, xpReq: 405, riskBase: 0.4 },
      { name: "Ngũ Chuyển • Thượng", floor: 5, xpReq: 460, riskBase: 0.44 },
      { name: "Lục Chuyển • Hạ", floor: 6, xpReq: 520, riskBase: 0.47 },
      { name: "Lục Chuyển • Trung", floor: 6, xpReq: 585, riskBase: 0.5 },
      { name: "Lục Chuyển • Thượng", floor: 6, xpReq: 655, riskBase: 0.54 },
      { name: "Kiếm Tiên • Hạ", floor: 7, xpReq: 730, riskBase: 0.57 },
      { name: "Kiếm Tiên • Trung", floor: 7, xpReq: 810, riskBase: 0.6 },
      { name: "Kiếm Tiên • Thượng", floor: 7, xpReq: 895, riskBase: 0.64 },
      { name: "Kiếm Thánh • Hạ", floor: 8, xpReq: 985, riskBase: 0.67 },
      { name: "Kiếm Thánh • Trung", floor: 8, xpReq: 1080, riskBase: 0.7 },
      { name: "Kiếm Thánh • Thượng", floor: 8, xpReq: 1180, riskBase: 0.73 },
      { name: "Kiếm Đế • Hạ", floor: 9, xpReq: 1290, riskBase: 0.76 },
      { name: "Kiếm Đế • Trung", floor: 9, xpReq: 1410, riskBase: 0.79 },
      { name: "Kiếm Đế • Thượng", floor: 9, xpReq: 1550, riskBase: 0.82 }
    ]
  },

  rules: {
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
  },

  branchResources: {
    "kiem-tu": {
      stateKey: "kiemKhi",
      label: "Kiếm Khí",
      max: 100,
      unlockFloor: 2,
      color: "#38bdf8",
      actionLabel: "Xuất Kiếm",
      actionHint: "Tiêu hao toàn bộ Kiếm Khí"
    },
    "luyen-khi": {
      stateKey: "chanKhi",
      label: "Chân Khí",
      max: 100,
      unlockFloor: 2,
      color: "#facc15",
      hint: "Tích lũy khi tu luyện hoặc đánh thường; Phá Tà tiêu hao để bộc phát.",
      actionLabel: "Phá Tà",
      actionHint: "Tiêu hao Chân Khí • Bộc phát tối đa +35%"
    },
    "quy-tu": {
      stateKey: "minhHon",
      label: "Minh Hồn",
      max: 100,
      unlockFloor: 2,
      color: "#a855f7",
      hint: "Tích lũy khi đánh thường và hạ địch; Ngự Quỷ tiêu hao toàn bộ.",
      actionLabel: "Ngự Quỷ",
      actionHint: "Tiêu hao toàn bộ Minh Hồn • Sát thương mạnh, tăng Quỷ Hóa"
    },
    "luyen-the": {
      stateKey: "huyetKhi",
      label: "Huyết Khí",
      max: 100,
      unlockFloor: 2,
      color: "#c084fc",
      hint: "Tích lũy khi đánh thường và chịu đòn; Kim Thân tiêu hao toàn bộ.",
      actionLabel: "Kim Thân",
      actionHint: "Tiêu hao toàn bộ Huyết Khí • Tốn Khí Huyết như Phá Tà thường"
    }
  },

  branchRework: {
    minhHon: {
      normalAttackGain: 10,
      killGain: 20,
      maxDamageBonus: 0.5,
      taintGainMin: 2,
      taintGainMax: 6,
      minhTamCost: 8,
      taintGainMultiplier: 1
    },
    huyetKhi: {
      normalAttackGain: 8,
      incomingHitGain: 12,
      maxDamageBonus: 0.45,
      maxIncomingReduction: 0.35,
      buffTurns: 2,
      incomingTaintReduction: 0.5,
      taintCleanseMultiplier: 0.7,
      taintGainMultiplier: 1
    },
    nguyenAnh: {
      lowerThreshold: 45,
      middleThreshold: 60,
      upperThreshold: 75,
      lowerOdds: 0.2,
      middleOdds: 0.5,
      upperOdds: 0.9
    }
  },

  luyenKhiSignature: {
    cultivateGain: 18,
    normalAttackGain: 12,
    maxBurstBonus: 0.35,
    weaponGainBonus: 4,
    artifactGainBonus: 6,
    thongHuyetMaxBonus: 5,
    thongHuyetInstantGain: 5,
    trucCoMaxBonus: 5,
    trucCoCoreBonus: 5,
    trucCoTaintThreshold: 30,
    kimDanMaxBonus: 5,
    kimDanCoreBonus: 5,
    kimDanPerfectCoreBonus: 8,
    kimDanTribulationHealPct: 0.40,
    kimDanPerfectHealPct: 0.55
  }
};

function getNguyenAnhAbsorbChance(mutTaint) {
  const config = CULTIVATION_DATA.branchRework.nguyenAnh;
  const value = Number.isFinite(Number(mutTaint)) ? Math.max(0, Number(mutTaint)) : 0;
  if (value < config.lowerThreshold) return 0;
  if (value < config.middleThreshold) {
    return config.lowerOdds + ((value - config.lowerThreshold) / (config.middleThreshold - config.lowerThreshold)) * (config.middleOdds - config.lowerOdds);
  }
  if (value < config.upperThreshold) {
    return config.middleOdds + ((value - config.middleThreshold) / (config.upperThreshold - config.middleThreshold)) * (config.upperOdds - config.middleOdds);
  }
  return config.upperOdds;
}

function getBranchResourceConfig(branchId) {
  const id = typeof branchId === "string" ? branchId : branchId && branchId.branchId;
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(CULTIVATION_DATA.branchResources, id) ? CULTIVATION_DATA.branchResources[id] : null;
}

function isBranchResourceUnlocked(state) {
  if (!state) return false;
  const config = getBranchResourceConfig(state.branchId);
  if (!config) return false;
  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : null;
  return Math.max(1, Number.isFinite(Number(realm?.floor)) ? Number(realm.floor) : 1) >= Math.max(1, Number.isFinite(Number(config.unlockFloor)) ? Number(config.unlockFloor) : 2);
}

function getBranchResourceMax(state, branchId) {
  const targetBranch = typeof branchId === "string" ? branchId : (state && state.branchId);
  const config = getBranchResourceConfig(targetBranch);
  const baseMax = Math.max(1, Number.isFinite(Number(config?.max)) ? Number(config.max) : 100);
  if (targetBranch === "luyen-khi" && state) {
    return baseMax + (Number.isFinite(Number(state.chanKhiMaxBonus)) ? Math.max(0, Math.floor(Number(state.chanKhiMaxBonus))) : 0);
  }
  return baseMax;
}

function getBranchResourceSnapshot(state) {
  if (!state) return null;
  const config = getBranchResourceConfig(state.branchId);
  if (!config) return null;
  const max = getBranchResourceMax(state, state.branchId);
  const value = Number.isFinite(Number(state[config.stateKey])) ? Math.max(0, Math.min(max, Math.floor(Number(state[config.stateKey])))) : 0;
  return { ...config, value, max, percent: max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0, unlocked: isBranchResourceUnlocked(state), color: config.color || "#38bdf8" };
}

function expandCultivationGrades(realms) {
  const gradesPerSubRank = CULTIVATION_DATA.nineGrades.length / CULTIVATION_DATA.subRanks.length;
  const expanded = [];

  realms.forEach((realm, index) => {
    const subRankIndex = index % CULTIVATION_DATA.subRanks.length;
    const subRank = CULTIVATION_DATA.subRanks[subRankIndex];
    const realmName = realm.name.split(" • ")[0];
    const grades = CULTIVATION_DATA.nineGrades.slice(
      subRankIndex * gradesPerSubRank,
      (subRankIndex + 1) * gradesPerSubRank
    );

    grades.forEach((grade, gradeOffset) => {
      const nextRealm = realms[index + 1];
      const isMajorBreakthrough =
        subRankIndex === CULTIVATION_DATA.subRanks.length - 1 &&
        gradeOffset === gradesPerSubRank - 1 &&
        (!nextRealm || nextRealm.floor > realm.floor);
      const fightTarget = GAME_DATA.balance.xpFightTargets.find(
        (target) => realm.floor >= target.minFloor && realm.floor <= target.maxFloor
      );
      const fightCount = fightTarget ? (isMajorBreakthrough ? fightTarget.major : fightTarget.minor) : 30;
      const xpReq = Math.round(
        fightCount * GAME_DATA.balance.baseKillXp *
          Math.pow(GAME_DATA.balance.killXpGrowthPerFloor, realm.floor - 1)
      );
      expanded.push({
        ...realm,
        name: `${realmName} • ${subRank} • ${grade}`,
        xpReq,
        subRank,
        grade,
        gradeIndex: subRankIndex * gradesPerSubRank + gradeOffset + 1
      });
    });
  });

  return expanded;
}

Object.keys(CULTIVATION_DATA.realmsByBranch).forEach((branchId) => {
  CULTIVATION_DATA.realmsByBranch[branchId] = expandCultivationGrades(
    CULTIVATION_DATA.realmsByBranch[branchId]
  );
});
