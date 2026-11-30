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
    {
      id: "suong-hon-vong-nhien",
      name: "Sương Hồn Vong Nhiên",
      kind: "Vong Hồn • Sương Mù",
      minFloor: 1,
      maxFloor: 3,
      zones: ["vong-the-bien-gioi", "hu-anh-tram-lam", "u-minh-co-trach"],
      hp: 85,
      atk: 16,
      xp: 32,
      lootPool: ["vp-thanh-tam-phu", "vp-hoi-xuan-linh-tieu", "thanh-tam-dan"]
    },
    {
      id: "co-moc-di-thuc",
      name: "Cổ Mộc Dị Thức",
      kind: "Dị Thú • Rừng Cổ",
      minFloor: 1,
      maxFloor: 4,
      zones: ["hu-anh-tram-lam", "u-minh-co-trach", "co-thien-di-tich"],
      hp: 105,
      atk: 20,
      xp: 40,
      lootPool: ["vp-huyet-hoan", "vp-thien-lo-giai-doc-hoan", "tran-ma-phu"]
    },
    {
      id: "u-trach-quy-anh",
      name: "U Trạch Quỷ Ảnh",
      kind: "Quỷ Ảnh • Đầm Lầy",
      minFloor: 2,
      maxFloor: 5,
      zones: ["u-minh-co-trach", "quy-khoc-co-tran", "hoang-tuyen-do-khau"],
      hp: 135,
      atk: 25,
      xp: 52,
      lootPool: ["vp-tinh-tran-ngoc-lo", "vp-ho-tam-ngoc-bich", "ho-than-dan"]
    },
    {
      id: "quy-khoc-am-sat",
      name: "Quỷ Khốc Âm Sát",
      kind: "Âm Sát • Cổ Trận",
      minFloor: 2,
      maxFloor: 6,
      zones: ["quy-khoc-co-tran", "huyet-nguyet-te-dan", "thi-son-huyet-hai"],
      hp: 165,
      atk: 30,
      xp: 66,
      lootPool: ["vp-pha-giap-thu-loi-phu", "vp-quy-am-tinh-hon-dan", "sm-quy-trao"]
    },
    {
      id: "huyet-te-di-tu",
      name: "Huyết Tế Dị Tu",
      kind: "Sa Đọa Tu Sĩ • Tế Đàn",
      minFloor: 3,
      maxFloor: 7,
      zones: ["huyet-nguyet-te-dan", "suong-xam-co-thanh", "thi-son-huyet-hai"],
      hp: 195,
      atk: 36,
      xp: 82,
      lootPool: ["vp-cuu-menh-huyet-ngoc", "vp-nhuc-than-ban-nhuoc-dan", "sm-am-ngam"]
    },
    {
      id: "hu-vong-thu-ho-ve",
      name: "Hư Võng Thủ Hộ Vệ",
      kind: "Boss",
      minFloor: 4,
      maxFloor: 9,
      zones: ["hu-vong-hach-tam", "vo-gian-hu-hai", "phuc-to-than-mieu", "vo-thuong-hu-dien"],
      hp: 280,
      atk: 46,
      xp: 125,
      lootPool: ["ho-than-dan", "vp-hoang-tuyen-chieu-linh-phu", "sm-bach-quy-da-hanh"]
    },
    {
      id: "tang-vuc-bach-thi",
      name: "Táng Vực Bạch Thi",
      kind: "Táng Thi • Thiên Ngoại",
      minFloor: 7,
      maxFloor: 9,
      zones: ["thien-ngoai-tang-vuc"],
      origin: "Thiên Ngoại Táng Vực",
      hp: 360,
      atk: 68,
      xp: 176,
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-thanh-minh-dan-lo", "vp-hon-dang-dan-dan"]
    },
    {
      id: "thien-khuyet-tran-linh",
      name: "Thiên Khuyết Trấn Linh",
      kind: "Cấm Vệ • Cổ Thiên",
      minFloor: 7,
      maxFloor: 9,
      zones: ["thien-ngoai-tang-vuc"],
      origin: "Thiên Ngoại Táng Vực",
      hp: 420,
      atk: 74,
      xp: 205,
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-cuu-menh-huyet-ngoc", "tran-ma-phu"]
    },
    {
      id: "thien-tang-vuc-chu",
      name: "Thiên Táng Vực Chủ",
      kind: "Boss",
      minFloor: 8,
      maxFloor: 9,
      zones: ["thien-ngoai-tang-vuc"],
      origin: "Thiên Ngoại Táng Vực",
      hp: 760,
      atk: 108,
      xp: 420,
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-hon-dang-dan-dan", "sm-bach-quy-da-hanh"]
    }
  ],

  overleveledFoes: [
    {
      id: "co-mon-di-ma",
      name: "Cổ Môn Dị Ma (Vượt Cấp)",
      kind: "Dị Ma • Vượt Cấp",
      minFloor: 2,
      zones: ["quy-khoc-co-tran", "co-thien-di-tich", "suong-xam-co-thanh", "thien-ngoai-tang-vuc"],
      hp: 260,
      atk: 52,
      xp: 110,
      lootPool: ["thanh-tam-dan", "ho-than-dan", "vp-hoang-tuyen-chieu-linh-phu"]
    },
    {
      id: "hu-vong-kiep-chu",
      name: "Hư Võng Kiếp Chủ (Vượt Cấp)",
      kind: "Kiếp Chủ • Vượt Cấp",
      minFloor: 3,
      zones: ["hu-vong-hach-tam", "vo-gian-hu-hai", "phuc-to-than-mieu", "vo-thuong-hu-dien", "thien-ngoai-tang-vuc"],
      hp: 340,
      atk: 64,
      xp: 150,
      lootPool: ["ho-than-dan", "vp-nhuc-than-ban-nhuoc-dan", "sm-bach-quy-da-hanh"]
    }
  ]
};
