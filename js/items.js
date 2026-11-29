const ITEM_DATA = {
  smAndItems: [
    {
      id: "sm-quy-trao",
      name: "SM: Quỷ Trảo Xé Hồn",
      tag: "Đạo Quỷ",
      branchOnly: "quy-tu",
      isGhostSm: true,
      requiresCondition: false,
      condText: "Không điều kiện • Nhánh Quỷ Tu",
      desc: "Gây sát thương, +12 Quỷ Hóa (dùng liên tục 2 lượt chạm 20% sẽ bùng phát mạnh & Dị Hóa).",
      canUse: () => true,
      effect: { dmg: 26, ghost: 12, mut: 0, sanityLoss: 8, hpLoss: 0 }
    },
    {
      id: "sm-am-ngam",
      name: "SM: Âm Ngâm Vọng Thê",
      tag: "Đạo Quỷ",
      branchOnly: "quy-tu",
      isGhostSm: true,
      requiresCondition: true,
      condText: "Quỷ Hóa >= 10 • Nhánh Quỷ Tu",
      desc: "Gây sát thương lớn, +14 Quỷ Hóa, hao 12 Minh Tâm.",
      canUse: (s) => s.ghostTaint >= 10,
      effect: { dmg: 34, ghost: 14, mut: 2, sanityLoss: 12, hpLoss: 4 }
    },
    {
      id: "vp-huyet-hoan",
      name: "VP: Huyết Thiềm Hoàn",
      tag: "Đạo Quỷ",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Cần Khí Huyết <= 70",
      desc: "Hồi 32 Khí Huyết, nhưng +10 Quỷ Hóa và +8 Dị Hóa.",
      canUse: (s) => s.hp <= 70,
      effect: { dmg: 0, hpGain: 32, ghost: 10, mut: 8, sanityLoss: 7, hpLoss: 0 }
    },
    {
      id: "vp-thanh-tam-phu",
      name: "VP: Thanh Tâm Phù",
      tag: "Thần Bí",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Không điều kiện",
      desc: "+18 Minh Tâm, -10 Quỷ Hóa, -6 Dị Hóa.",
      canUse: () => true,
      effect: { dmg: 0, sanityGain: 18, ghost: -10, mut: -6, sanityLoss: 0, hpLoss: 0 }
    },
    {
      id: "thanh-tam-dan",
      name: "Thanh Tâm Hộ Linh Đan",
      tag: "Đan Dược • Tịnh Hóa",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Tẩy bớt Quỷ Hóa (-15) & Dị Hóa (-12), hồi +20 Minh Tâm.",
      canUse: () => true,
      effect: { dmg: 0, sanityGain: 20, ghost: -15, mut: -12 }
    },
    {
      id: "tran-ma-phu",
      name: "Hư Võng Trấn Ma Phù",
      tag: "Phù Lục • Phá Tà",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Dùng khi đang chạm trán",
      desc: "Gây 38 sát thương chuẩn và hồi +15 Khí Huyết.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 38, hpGain: 15 }
    }
  ]
};

function isItemAllowedForBranch(item, state = typeof gameState !== "undefined" ? gameState : null) {
  if (!item || !item.branchOnly) return true;
  const allowed = Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly];
  return allowed.includes(state && state.branchId);
}
