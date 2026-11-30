const MONSTER_DATA = {
  combat: {
    retaliateMult: 1.25,
    mitigationPerCanCot: 0.25,
    minDamage: 12,
    hpScalePerFloor: 0.36,
    atkScalePerFloor: 0.16,
    playerDmgScalePerFloor: 0.24,
    smiteSelfCost: 14,
    smiteCostScalePerFloor: 0.28,
    overleveledMinFloor: 2,
    overleveledBaseChance: 0.05,
    overleveledPerLuck: 0.0015,
    flee: {
      baseChance: 0.3,
      perToc: 0.018,
      perLuck: 0.004,
      perFailBonus: 0.07,
      bossPenalty: 0.14,
      overleveledPenalty: 0.24,
      min: 0.15,
      max: 0.8,
      sanityCost: 7
    }
  },

  foes: [
    // Tier 1: Floors 1-3
    {
      id: "vong-nhan-thuc-hai",
      name: "Vong Nhân Thức Hải",
      kind: "Yêu Tà",
      minFloor: 1,
      maxFloor: 4,
      zones: ["vong-the-bien-gioi", "u-minh-co-trach"],
      hp: 86,
      atk: 22,
      xp: 24,
      lootPool: ["vp-thanh-tam-phu", "vp-hoi-xuan-linh-tieu", "sm-quy-trao"]
    },
    {
      id: "am-thi-tri-cot",
      name: "Ám Thi Trì Cốt",
      kind: "Quỷ Vật",
      minFloor: 1,
      maxFloor: 5,
      zones: ["u-minh-co-trach", "hu-anh-tram-lam"],
      hp: 98,
      atk: 25,
      xp: 28,
      lootPool: ["vp-huyet-hoan", "vp-tinh-tran-ngoc-lo", "vp-ho-tam-ngoc-bich"]
    },
    {
      id: "hu-vong-do-linh",
      name: "Hư Võng Đồ Linh",
      kind: "Yêu Tà",
      minFloor: 2,
      maxFloor: 6,
      zones: ["vong-the-bien-gioi", "co-thien-di-tich"],
      hp: 118,
      atk: 28,
      xp: 34,
      lootPool: ["tran-ma-phu", "vp-pha-giap-thu-loi-phu", "sm-nguc-loi-kiem-quyet"]
    },
    {
      id: "di-thu-huyet-khai",
      name: "Dị Thú Huyết Khải",
      kind: "Dị Thú",
      minFloor: 2,
      maxFloor: 6,
      zones: ["hu-anh-tram-lam", "u-minh-co-trach"],
      hp: 132,
      atk: 30,
      xp: 38,
      lootPool: ["vp-huyen-cot-hoan-dan", "sm-ba-the-thiet-quyen", "vp-thien-lo-giai-doc-hoan"]
    },
    {
      id: "minh-sa-quan-su",
      name: "Minh Sa Quán Sứ",
      kind: "Tu Sĩ",
      minFloor: 3,
      maxFloor: 7,
      zones: ["co-thien-di-tich", "vong-the-bien-gioi", "quy-khoc-co-tran"],
      hp: 155,
      atk: 34,
      xp: 45,
      lootPool: ["thanh-tam-dan", "vp-cuu-menh-huyet-ngoc", "sm-u-hon-thuc-phach"]
    },

    // Tier 2: Floors 4-6
    {
      id: "di-hon-tuc-ky",
      name: "Dị Hồn Túc Kỵ",
      kind: "Quỷ Vật",
      minFloor: 4,
      maxFloor: 8,
      zones: ["u-minh-co-trach", "hu-anh-tram-lam", "hu-vong-hach-tam"],
      hp: 185,
      atk: 38,
      xp: 56,
      lootPool: ["sm-am-ngam", "vp-tinh-tran-ngoc-lo", "ho-than-dan"]
    },
    {
      id: "thuc-hai-do-tuong",
      name: "Thức Hải Đồ Tướng",
      kind: "Tinh Anh",
      minFloor: 4,
      maxFloor: 8,
      zones: ["co-thien-di-tich", "vong-the-bien-gioi", "suong-xam-co-thanh"],
      hp: 215,
      atk: 42,
      xp: 66,
      lootPool: ["tran-ma-phu", "vp-loi-dan-pha-cam-phu", "vp-thanh-minh-dan-lo"]
    },
    {
      id: "truc-am-quy-su",
      name: "Trúc Âm Quỷ Sư",
      kind: "Tu Sĩ",
      minFloor: 5,
      maxFloor: 9,
      zones: ["u-minh-co-trach", "co-thien-di-tich", "huyet-nguyet-te-dan"],
      hp: 245,
      atk: 46,
      xp: 78,
      lootPool: ["sm-bach-quy-da-hanh", "vp-quy-am-tinh-hon-dan", "ho-than-dan"]
    },
    {
      id: "di-bien-cu-manh",
      name: "Dị Biến Cự Mãng",
      kind: "Dị Thú",
      minFloor: 5,
      maxFloor: 9,
      zones: ["hu-anh-tram-lam", "vong-the-bien-gioi", "vo-gian-hu-hai"],
      hp: 270,
      atk: 49,
      xp: 86,
      lootPool: ["vp-kim-than-ho-mach-cao", "sm-huyet-sat-tran-nhuc", "vp-cuu-menh-huyet-ngoc"]
    },
    {
      id: "hoang-tuyen-su-gia",
      name: "Hoàng Tuyền Sứ Giả",
      kind: "Tinh Anh",
      minFloor: 6,
      maxFloor: 9,
      zones: ["co-thien-di-tich", "u-minh-co-trach", "hoang-tuyen-do-khau"],
      hp: 300,
      atk: 54,
      xp: 98,
      lootPool: ["vp-hoang-tuyen-chieu-linh-phu", "thanh-tam-dan", "vp-hon-dang-dan-dan"]
    },

    // Tier 3: Deep Floors 7-9 synced with MAP_SYSTEM zones
    {
      id: "u-minh-co-than-thu",
      name: "U Minh Cổ Thần Thú",
      kind: "Dị Thú",
      minFloor: 6,
      maxFloor: 9,
      zones: ["hu-anh-tram-lam", "co-thien-di-tich", "u-minh-co-trach", "thi-son-huyet-hai"],
      hp: 340,
      atk: 59,
      xp: 115,
      lootPool: ["vp-nhuc-than-ban-nhuoc-dan", "ho-than-dan", "vp-cuu-menh-huyet-ngoc"]
    },
    {
      id: "vong-xuyen-quy-vuong",
      name: "Vong Xuyên Quỷ Vương",
      kind: "Boss",
      minFloor: 7,
      maxFloor: 9,
      zones: ["u-minh-co-trach", "hoang-tuyen-do-khau", "quy-khoc-co-tran"],
      hp: 390,
      atk: 65,
      xp: 135,
      lootPool: ["sm-bach-quy-da-hanh", "vp-hoang-tuyen-chieu-linh-phu", "thanh-tam-dan"]
    },
    {
      id: "hu-vong-di-hoang",
      name: "Hư Võng Dị Hoàng",
      kind: "Boss",
      minFloor: 7,
      maxFloor: 9,
      zones: ["hu-vong-hach-tam", "vo-gian-hu-hai", "vo-thuong-hu-dien"],
      hp: 420,
      atk: 68,
      xp: 148,
      lootPool: ["ho-than-dan", "vp-thanh-minh-dan-lo", "vp-hon-dang-dan-dan"]
    },
    {
      id: "co-than-tan-hon",
      name: "Cổ Thần Tàn Hồn",
      kind: "Boss",
      minFloor: 7,
      maxFloor: 9,
      zones: ["phuc-to-than-mieu", "vo-thuong-hu-dien", "co-thien-di-tich", "thi-son-huyet-hai"],
      hp: 460,
      atk: 74,
      xp: 168,
      lootPool: ["thanh-tam-dan", "ho-than-dan", "vp-cuu-menh-huyet-ngoc"]
    },
    {
      id: "thien-di-ho-dao-linh",
      name: "Thiên Dị Hộ Đạo Linh",
      kind: "Tinh Anh",
      minFloor: 7,
      maxFloor: 9,
      zones: ["phuc-to-than-mieu", "vo-thuong-hu-dien", "suong-xam-co-thanh", "huyet-nguyet-te-dan"],
      hp: 365,
      atk: 62,
      xp: 126,
      lootPool: ["vp-loi-dan-pha-cam-phu", "vp-nhuc-than-ban-nhuoc-dan", "vp-quy-am-tinh-hon-dan"]
    },
    {
      id: "minh-kiep-thuc-hon-quan",
      name: "Minh Kiếp Thực Hồn Quân",
      kind: "Quỷ Vật",
      minFloor: 7,
      maxFloor: 9,
      zones: ["thi-son-huyet-hai", "hoang-tuyen-do-khau", "huyet-nguyet-te-dan", "suong-xam-co-thanh"],
      hp: 350,
      atk: 60,
      xp: 120,
      lootPool: ["sm-u-hon-thuc-phach", "vp-tinh-tran-ngoc-lo", "vp-ho-tam-ngoc-bich"]
    }
  ],

  overleveledFoes: [
    {
      id: "co-mon-di-ma",
      name: "Cổ Môn Dị Ma (Vượt Cấp)",
      kind: "Dị Ma • Vượt Cấp",
      minFloor: 2,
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
      hp: 340,
      atk: 64,
      xp: 150,
      lootPool: ["ho-than-dan", "vp-nhuc-than-ban-nhuoc-dan", "sm-bach-quy-da-hanh"]
    }
  ]
};
