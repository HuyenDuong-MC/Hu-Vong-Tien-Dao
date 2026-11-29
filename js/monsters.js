const MONSTER_DATA = {
  combat: {
    retaliateMult: 1,
    mitigationPerCanCot: 0.35,
    minDamage: 4,
    hpScalePerFloor: 0.25,
    atkScalePerFloor: 0.08,
    playerDmgScalePerFloor: 0.3,
    smiteSelfCost: 11,
    smiteCostScalePerFloor: 0.25,
    overleveledMinFloor: 2,
    overleveledBaseChance: 0.04,
    overleveledPerLuck: 0.0015,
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
    { name: "Thi Khôi Vô Mục", kind: "Quái", minFloor: 1, maxFloor: 3, zones: ["vong-the-bien-gioi", "u-minh-co-trach"], hp: 50, atk: 10, xp: 24, taintGhost: 6, taintMut: 5 },
    { name: "Oan Hồn Dẫn Lộ", kind: "Quái", minFloor: 1, maxFloor: 3, zones: ["vong-the-bien-gioi", "hu-anh-tram-lam"], hp: 46, atk: 9, xp: 22, taintGhost: 8, taintMut: 2 },
    { name: "Lệ Quỷ Giữ Mộ", kind: "Quái", minFloor: 1, maxFloor: 3, zones: ["u-minh-co-trach", "quy-khoc-co-tran"], hp: 62, atk: 12, xp: 30, taintGhost: 10, taintMut: 3 },
    { name: "Cốt Thú Vô Thanh", kind: "Quái", minFloor: 1, maxFloor: 3, zones: ["u-minh-co-trach", "hu-anh-tram-lam"], hp: 58, atk: 11, xp: 28, taintGhost: 4, taintMut: 7 },
    { name: "Huyết Miên Ẩn Sĩ", kind: "Quái", minFloor: 1, maxFloor: 4, zones: ["hu-anh-tram-lam", "huyet-nguyet-te-dan"], hp: 52, atk: 11, xp: 26, taintGhost: 6, taintMut: 6 },
    { name: "Quỷ Ảnh Vô Thường", kind: "Quái", minFloor: 1, maxFloor: 4, zones: ["hu-anh-tram-lam", "suong-xam-co-thanh"], hp: 56, atk: 12, xp: 28, taintGhost: 8, taintMut: 4 },
    { name: "Thư Sinh Đoạt Hồn", kind: "Tu Sĩ", minFloor: 1, maxFloor: 4, zones: ["vong-the-bien-gioi", "co-thien-di-tich"], hp: 66, atk: 13, xp: 34, taintGhost: 10, taintMut: 2 },

    { name: "Tro Tàn Quỷ Ảnh", kind: "Quái", minFloor: 2, maxFloor: 5, zones: ["quy-khoc-co-tran", "suong-xam-co-thanh"], hp: 64, atk: 13, xp: 32, taintGhost: 9, taintMut: 4 },
    { name: "Dị Thai Lục Nhãn", kind: "Quái", minFloor: 2, maxFloor: 5, zones: ["hu-vong-hach-tam", "huyet-nguyet-te-dan"], hp: 72, atk: 14, xp: 38, taintGhost: 5, taintMut: 10 },
    { name: "Hủ Khôi Lệ Sĩ", kind: "Quái", minFloor: 2, maxFloor: 5, zones: ["u-minh-co-trach", "thi-son-huyet-hai"], hp: 75, atk: 14, xp: 36, taintGhost: 5, taintMut: 9 },
    { name: "Tà Tu Tẩu Hỏa", kind: "Tu Sĩ", minFloor: 2, maxFloor: 6, zones: ["quy-khoc-co-tran", "huyet-nguyet-te-dan"], hp: 78, atk: 15, xp: 44, taintGhost: 8, taintMut: 6 },
    { name: "Linh Thú Hóa Dị", kind: "Quái", minFloor: 2, maxFloor: 6, zones: ["hu-vong-hach-tam", "vo-gian-hu-hai"], hp: 74, atk: 14, xp: 38, taintGhost: 3, taintMut: 11 },
    { name: "Hắc Sát Tu Sĩ", kind: "Tu Sĩ", minFloor: 2, maxFloor: 6, zones: ["co-thien-di-tich", "suong-xam-co-thanh"], hp: 82, atk: 15, xp: 46, taintGhost: 7, taintMut: 5 },
    { name: "Tà Đạo Khôi Lỗi Sư", kind: "Tu Sĩ", minFloor: 3, maxFloor: 7, zones: ["suong-xam-co-thanh", "hoang-tuyen-do-khau"], hp: 88, atk: 16, xp: 52, taintGhost: 10, taintMut: 8 },
    { name: "Hư Đan Tán Nhân", kind: "Tu Sĩ", minFloor: 3, maxFloor: 8, zones: ["vo-gian-hu-hai", "co-thien-di-tich"], hp: 86, atk: 17, xp: 54, taintGhost: 6, taintMut: 9 },

    { name: "Vô Diện Cổ Boss", kind: "Boss", minFloor: 3, maxFloor: 6, zones: ["quy-khoc-co-tran", "hu-vong-hach-tam"], hp: 115, atk: 18, xp: 80, taintGhost: 12, taintMut: 10 },
    { name: "U Minh Phán Quan", kind: "Boss", minFloor: 4, maxFloor: 7, zones: ["hoang-tuyen-do-khau", "vo-gian-hu-hai"], hp: 125, atk: 19, xp: 92, taintGhost: 15, taintMut: 7 },
    { name: "Thương Khung Dị Chủ", kind: "Boss", minFloor: 5, maxFloor: 8, zones: ["thi-son-huyet-hai", "phuc-to-than-mieu"], hp: 135, atk: 20, xp: 105, taintGhost: 9, taintMut: 15 },
    { name: "Cổ Thần Tàn Hồn", kind: "Boss", minFloor: 6, maxFloor: 99, zones: ["phuc-to-than-mieu", "vo-thuong-hu-dien"], hp: 145, atk: 21, xp: 120, taintGhost: 14, taintMut: 14 }
  ],

  overleveledFoes: [
    {
      name: "Trấn Ngục Cổ Ma (Vượt Cấp)",
      kind: "Boss Vượt Cấp",
      minFloor: 2,
      hp: 165,
      atk: 23,
      xp: 150,
      taintGhost: 15,
      taintMut: 13
    },
    {
      name: "Hư Võng Đạo Chủ (Vượt Cấp)",
      kind: "Tu Sĩ Vượt Cấp",
      minFloor: 2,
      hp: 145,
      atk: 21,
      xp: 130,
      taintGhost: 12,
      taintMut: 12
    },
    {
      name: "Cửu U Ma Tôn (Vượt Cấp)",
      kind: "Boss Vượt Cấp",
      minFloor: 3,
      hp: 185,
      atk: 25,
      xp: 180,
      taintGhost: 17,
      taintMut: 13
    }
  ]
};
