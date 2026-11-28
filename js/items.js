const ITEM_DATA = {
  smAndItems: [
    {
      id: "sm-quy-trao",
      name: "SM: Quỷ Trảo Xé Hồn",
      tag: "Đạo Quỷ",
      isGhostSm: true,
      requiresCondition: false,
      condText: "Không điều kiện",
      desc: "Gây sát thương, +12 Quỷ Hóa (dùng liên tục 2 lượt chạm 20% sẽ bùng phát mạnh & Dị Hóa).",
      canUse: () => true,
      effect: { dmg: 26, ghost: 12, mut: 0, sanityLoss: 8, hpLoss: 0 }
    },
    {
      id: "sm-am-ngam",
      name: "SM: Âm Ngâm Vọng Thê",
      tag: "Đạo Quỷ",
      isGhostSm: true,
      requiresCondition: true,
      condText: "Cần Quỷ Hóa >= 10",
      desc: "Gây sát thương lớn, +14 Quỷ Hóa, hao 12 Minh Tâm.",
      canUse: (s) => s.ghostTaint >= 10,
      effect: { dmg: 34, ghost: 14, mut: 2, sanityLoss: 12, hpLoss: 4 }
    },
    {
      id: "vp-huyet-hoan",
      name: "VP: Huyết Thiềm Hoàn",
      tag: "Đạo Quỷ",
      isGhostSm: false,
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
      requiresCondition: false,
      condText: "Không điều kiện",
      desc: "+18 Minh Tâm, -10 Quỷ Hóa, -6 Dị Hóa.",
      canUse: () => true,
      effect: { dmg: 0, sanityGain: 18, ghost: -10, mut: -6, sanityLoss: 0, hpLoss: 0 }
    }
  ]
};
