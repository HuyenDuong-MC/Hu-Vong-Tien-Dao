const MONSTER_DATA = {
  combat: {
    retaliateMult: 1,
    mitigationPerCanCot: 0.35,
    minDamage: 4,
    hpScalePerFloor: 0.3,
    atkScalePerFloor: 0.1,
    playerDmgScalePerFloor: 0.3,
    smiteSelfCost: 12,
    smiteCostScalePerFloor: 0.3,
    flee: {
      baseChance: 0.35,
      perToc: 0.02,
      perLuck: 0.005,
      perFailBonus: 0.08,
      bossPenalty: 0.1,
      overleveledPenalty: 0.2,
      min: 0.2,
      max: 0.85,
      sanityCost: 5
    }
  },

  foes: [
    { name: "Thi Khôi Vô Mục", kind: "Quái", hp: 55, atk: 12, xp: 24, taintGhost: 6, taintMut: 5 },
    { name: "Lệ Quỷ Giữ Mộ", kind: "Quái", hp: 70, atk: 15, xp: 32, taintGhost: 11, taintMut: 3 },
    { name: "Oan Hồn Dẫn Lộ", kind: "Quái", hp: 48, atk: 11, xp: 20, taintGhost: 9, taintMut: 2 },
    { name: "Cốt Thú Vô Thanh", kind: "Quái", hp: 64, atk: 14, xp: 28, taintGhost: 4, taintMut: 8 },
    { name: "Huyết Miên Ẩn Sĩ", kind: "Quái", hp: 52, atk: 13, xp: 25, taintGhost: 7, taintMut: 7 },
    { name: "Dị Thai Lục Nhãn", kind: "Quái", hp: 78, atk: 16, xp: 36, taintGhost: 5, taintMut: 12 },
    { name: "Tro Tàn Quỷ Ảnh", kind: "Quái", hp: 60, atk: 14, xp: 27, taintGhost: 10, taintMut: 4 },
    { name: "Quỷ Ảnh Vô Thường", kind: "Quái", hp: 62, atk: 14, xp: 27, taintGhost: 8, taintMut: 4 },
    { name: "Thư Sinh Đoạt Hồn", kind: "Quái", hp: 58, atk: 13, xp: 26, taintGhost: 12, taintMut: 2 },
    { name: "Hủ Khôi Lệ Sĩ", kind: "Quái", hp: 82, atk: 17, xp: 35, taintGhost: 5, taintMut: 11 },
    { name: "Tà Tu Tẩu Hỏa", kind: "Quái", hp: 70, atk: 16, xp: 33, taintGhost: 9, taintMut: 7 },
    { name: "Linh Thú Hóa Dị", kind: "Quái", hp: 76, atk: 15, xp: 34, taintGhost: 3, taintMut: 13 },

    { name: "Hắc Sát Tu Sĩ", kind: "Tu Sĩ", hp: 85, atk: 18, xp: 45, taintGhost: 8, taintMut: 6 },
    { name: "Tà Đạo Khôi Lỗi Sư", kind: "Tu Sĩ", hp: 92, atk: 19, xp: 50, taintGhost: 12, taintMut: 9 },
    { name: "Hư Đan Tán Nhân", kind: "Tu Sĩ", hp: 88, atk: 20, xp: 52, taintGhost: 6, taintMut: 10 },

    { name: "Vô Diện Cổ Boss", kind: "Boss", hp: 140, atk: 24, xp: 85, taintGhost: 15, taintMut: 14 },
    { name: "U Minh Phán Quan", kind: "Boss", hp: 155, atk: 26, xp: 95, taintGhost: 20, taintMut: 8 },
    { name: "Thương Khung Dị Chủ", kind: "Boss", hp: 165, atk: 27, xp: 105, taintGhost: 10, taintMut: 20 },
    { name: "Cổ Thần Tàn Hồn", kind: "Boss", hp: 180, atk: 29, xp: 120, taintGhost: 18, taintMut: 18 }
  ],

  overleveledFoes: [
    {
      name: "Trấn Ngục Cổ Ma (Vượt Cấp)",
      kind: "Boss Vượt Cấp",
      hp: 220,
      atk: 34,
      xp: 160,
      taintGhost: 20,
      taintMut: 18
    },
    {
      name: "Hư Võng Đạo Chủ (Vượt Cấp)",
      kind: "Tu Sĩ Vượt Cấp",
      hp: 190,
      atk: 30,
      xp: 140,
      taintGhost: 16,
      taintMut: 16
    },
    {
      name: "Cửu U Ma Tôn (Vượt Cấp)",
      kind: "Boss Vượt Cấp",
      hp: 250,
      atk: 38,
      xp: 190,
      taintGhost: 24,
      taintMut: 16
    }
  ]
};
