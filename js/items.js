const RANDOM_CULTIVATOR_NAMES = [
  "Vô Danh Đạo Nhân",
  "Lục Huyền U",
  "Trần Vong Khế",
  "Tạ Cửu Âm",
  "Cố Hư Võng",
  "Đoàn Thiềm Ảnh",
  "Bùi Quỷ Mệnh",
  "Hứa Diễn Tà",
  "Kỷ Minh Sương",
  "Mạc Cổ Tích",
  "Thẩm Vong Xuyên",
  "Vân Diễm Hồn"
];

function rollRandomCharacterName() {
  return RANDOM_CULTIVATOR_NAMES[Math.floor(Math.random() * RANDOM_CULTIVATOR_NAMES.length)];
}

const ITEM_DATA = {
  equipment: [
    {
      id: "vk-huyet-lan-kiem",
      name: "Huyết Lân Phán Quyết Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Huyền Phẩm",
      tag: "Kiếm Khí • Dẫn Quỷ",
      branchOnly: null,
      favoredBranch: "quy-tu",
      desc: "+4 Sức Mạnh, +2 Linh Lực. Đòn đánh & Dẫn Quỷ tăng 12% sát thương; Dẫn Quỷ +3 Quỷ Hóa.",
      statBonus: { sucManh: 4, linhLuc: 2 },
      dmgMultBonus: 0.12,
      ghostGainOnGhostAtk: 3,
      mutGainOnTurn: 0,
      sanityRegenBonus: 0
    },
    {
      id: "vk-thanh-phong-dao",
      name: "Thanh Phong Trấn Ma Đao",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm Phẩm",
      tag: "Đao Pháp • Tịnh Tâm",
      branchOnly: null,
      favoredBranch: "luyen-khi",
      desc: "+3 Sức Mạnh, +3 Tốc Độ, +2 Trí Tuệ. Tăng 8% sát thương đòn thường/phá tà, +2 Minh Tâm khi tu luyện/tĩnh tâm.",
      statBonus: { sucManh: 3, tocDo: 3, triTue: 2 },
      dmgMultBonus: 0.08,
      ghostGainOnGhostAtk: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 2
    },
    {
      id: "vk-huyen-thiet-trong-chuy",
      name: "Huyền Thiết Trấn Nhục Chùy",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh Phẩm",
      tag: "Trọng Binh • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      desc: "+6 Sức Mạnh, +4 Căn Cốt, +15 Khí Huyết tối đa. Tăng 14% sát thương đánh thường.",
      statBonus: { sucManh: 6, canCot: 4, khiHuyet: 15 },
      dmgMultBonus: 0.14,
      ghostGainOnGhostAtk: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 0
    },
    {
      id: "vk-thai-at-ngoc-kiem",
      name: "Thái Ất Dẫn Linh Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh Phẩm",
      tag: "Tiên Kiếm • Luyện Khí",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+5 Linh Lực, +3 Trí Tuệ, +2 Tốc Độ. Tăng 13% sát thương kỹ năng & phá tà.",
      statBonus: { linhLuc: 5, triTue: 3, tocDo: 2 },
      dmgMultBonus: 0.13,
      ghostGainOnGhostAtk: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 2
    },
    {
      id: "vk-minh-ha-cot-dao",
      name: "Minh Hà Tế Hồn Đao",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Huyền Phẩm",
      tag: "Quỷ Binh • Quỷ Tu",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      desc: "+5 Sức Mạnh, +4 Linh Lực. Tăng 16% sát thương Dẫn Quỷ nhưng +4 Quỷ Hóa khi Dẫn Quỷ.",
      statBonus: { sucManh: 5, linhLuc: 4 },
      dmgMultBonus: 0.16,
      ghostGainOnGhostAtk: 4,
      mutGainOnTurn: 0,
      sanityRegenBonus: 0
    },
    {
      id: "vk-vong-xuyen-trien-thuong",
      name: "Vong Xuyên Đoạt Mệnh Thương",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Huyền Phẩm",
      tag: "Trường Thương • Phá Trận",
      branchOnly: null,
      favoredBranch: null,
      desc: "+4 Sức Mạnh, +4 Tốc Độ. Tăng 10% sát thương tấn công, +1 Dị Hóa mỗi lượt đánh.",
      statBonus: { sucManh: 4, tocDo: 4 },
      dmgMultBonus: 0.1,
      ghostGainOnGhostAtk: 0,
      mutGainOnTurn: 1,
      sanityRegenBonus: 0
    },
    {
      id: "pb-u-minh-phan",
      name: "U Minh Dẫn Hồn Phiên",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Huyền Phẩm",
      tag: "Pháp Bảo • Quỷ Hóa Cộng Sinh",
      branchOnly: null,
      favoredBranch: "quy-tu",
      desc: "+4 Linh Lực, +15 Minh Tâm tối đa. Quỷ Hóa ≥ 20 tăng 10% sát thương; +2 Quỷ Hóa mỗi lượt hành động.",
      statBonus: { linhLuc: 4, minhTam: 15 },
      dmgMultBonusWhenGhostAbove: { threshold: 20, bonus: 0.1 },
      ghostGainOnTurn: 2,
      mutGainOnTurn: 0,
      sanityRegenBonus: 0
    },
    {
      id: "pb-ngoc-gian-tran-tam",
      name: "Trấn Hồn Cổ Ngọc Giản",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Phàm Phẩm",
      tag: "Pháp Bảo • Hộ Thể",
      branchOnly: null,
      favoredBranch: "luyen-the",
      desc: "+25 Khí Huyết tối đa, +3 Căn Cốt, +2 May Mắn. +3 Minh Tâm khi tu luyện/tĩnh tâm.",
      statBonus: { khiHuyet: 25, canCot: 3, mayMan: 2 },
      dmgMultBonus: 0.04,
      ghostGainOnTurn: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 3
    },
    {
      id: "pb-cuu-tieu-linh-chau",
      name: "Cửu Tiêu Tụ Linh Châu",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Linh Phẩm",
      tag: "Pháp Bảo • Luyện Khí",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+5 Linh Lực, +4 Trí Tuệ, +10 Minh Tâm tối đa. Tăng 9% sát thương & +2 Minh Tâm khi tĩnh tâm.",
      statBonus: { linhLuc: 5, triTue: 4, minhTam: 10 },
      dmgMultBonus: 0.09,
      ghostGainOnTurn: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 2
    },
    {
      id: "pb-kim-cang-bo-de-thap",
      name: "Kim Cang Bồ Đề Tháp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Linh Phẩm",
      tag: "Pháp Bảo • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      desc: "+35 Khí Huyết tối đa, +5 Căn Cốt, +15 Minh Tâm tối đa. Giảm áp lực tâm thần khi tịnh tâm.",
      statBonus: { khiHuyet: 35, canCot: 5, minhTam: 15 },
      dmgMultBonus: 0.06,
      ghostGainOnTurn: 0,
      mutGainOnTurn: 0,
      sanityRegenBonus: 4
    },
    {
      id: "pb-bach-cot-quy-ngoc",
      name: "Bạch Cốt U Quỷ Ngọc",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Huyền Phẩm",
      tag: "Pháp Bảo • Quỷ Tu",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      desc: "+4 Linh Lực, +3 Sức Mạnh, +10 Minh Tâm tối đa. Quỷ Hóa ≥ 25 tăng 14% sát thương; +2 Quỷ Hóa/lượt.",
      statBonus: { linhLuc: 4, sucManh: 3, minhTam: 10 },
      dmgMultBonusWhenGhostAbove: { threshold: 25, bonus: 0.14 },
      ghostGainOnTurn: 2,
      mutGainOnTurn: 0,
      sanityRegenBonus: 0
    },
    {
      id: "pb-di-thai-hu-lo",
      name: "Dị Thai Hư Võng Lô",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Huyền Phẩm",
      tag: "Pháp Bảo • Dị Hóa Cộng Sinh",
      branchOnly: null,
      favoredBranch: null,
      desc: "+20 Khí Huyết tối đa, +3 Linh Lực, +3 May Mắn. Tăng 11% sát thương nhưng +2 Dị Hóa mỗi lượt đánh.",
      statBonus: { khiHuyet: 20, linhLuc: 3, mayMan: 3 },
      dmgMultBonus: 0.11,
      ghostGainOnTurn: 0,
      mutGainOnTurn: 2,
      sanityRegenBonus: 0
    },
    {
      id: "vk-tang-vuc-bach-thiet",
      name: "Táng Vực Bạch Thiết Kích",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Hạ",
      tag: "Cổ Kích • Thiên Ngoại",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+8 Sức Mạnh, +12 May Mắn. Vũ khí tiên phong của đội khai quật Táng Vực.",
      statBonus: { sucManh: 8, mayMan: 12 },
      dmgMultBonus: 0.1,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "pb-thien-khuyet-ho-tam",
      name: "Thiên Khuyết Hộ Tâm Phù",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Trung",
      tag: "Hộ Tâm • Cổ Thiên",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+18 Khí Huyết tối đa, +12 Minh Tâm tối đa.",
      statBonus: { khiHuyet: 18, minhTam: 12 },
      sanityRegenBonus: 3,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "vk-huyet-nguyet-tang-hon",
      name: "Huyết Nguyệt Táng Hồn Đao",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thượng",
      tag: "Táng Hồn • Huyết Nguyệt",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+14 Sức Mạnh, +10 Tốc Độ. Đòn đánh tăng 16% sát thương.",
      statBonus: { sucManh: 14, tocDo: 10 },
      dmgMultBonus: 0.16,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "pb-co-thien-tang-tinh-chau",
      name: "Cổ Thiên Táng Tinh Châu",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Táng Tinh • Cổ Thiên",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+24 Linh Lực, +18 May Mắn. Tĩnh tâm hồi thêm 6 Minh Tâm.",
      statBonus: { linhLuc: 24, mayMan: 18 },
      sanityRegenBonus: 6,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "vk-vo-gian-tram-nguyet",
      name: "Vô Gián Trảm Nguyệt Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Tiên",
      tag: "Trảm Nguyệt • Vô Gián",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+28 Linh Lực, +22 Sức Mạnh. Đòn đánh tăng 22% sát thương.",
      statBonus: { linhLuc: 28, sucManh: 22 },
      dmgMultBonus: 0.22,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "pb-tang-vuc-thanh-cot-an",
      name: "Táng Vực Thánh Cốt Ấn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thánh",
      tag: "Thánh Cốt • Táng Vực",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+35 Căn Cốt, +28 Khí Huyết tối đa.",
      statBonus: { canCot: 35, khiHuyet: 28 },
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "vk-thien-ngoai-than-khuyet",
      name: "Thiên Ngoại Thần Khuyết Thương",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thần",
      tag: "Thần Khuyết • Thiên Ngoại",
      origin: "Thiên Ngoại Táng Vực",
      desc: "+42 Sức Mạnh, +36 May Mắn. Đòn đánh tăng 30% sát thương.",
      statBonus: { sucManh: 42, mayMan: 36 },
      dmgMultBonus: 0.3,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "pb-sieu-thoat-hu-nguyen-luan",
      name: "Siêu Thoát Hư Nguyên Luân",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Siêu Thoát",
      tag: "Hư Nguyên • Siêu Thoát",
      origin: "Thiên Ngoại Táng Vực • Boss Thiên Táng Vực Chủ",
      desc: "+55 May Mắn, +45 Linh Lực. Phẩm chất tối cao, không có bậc cao hơn.",
      statBonus: { mayMan: 55, linhLuc: 45 },
      dmgMultBonus: 0.35,
      favoredBranch: null,
      branchOnly: null
    },
    {
      id: "vk-kiem-thanh-phong-linh",
      name: "Thanh Phong Linh Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Kiếm Khí • Thanh Phong",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+3 Sức Mạnh, +3 Tốc Độ, +1 Linh Lực. Tăng 6% sát thương, +1 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 3, tocDo: 3, linhLuc: 1 },
      dmgMultBonus: 0.06,
      kiemKhiGain: 1
    },
    {
      id: "vk-kiem-han-suong-pha-van",
      name: "Hàn Sương Phá Vân Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Trung",
      tag: "Kiếm Khí • Hàn Sương",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+6 Sức Mạnh, +6 Tốc Độ, +2 Trí Tuệ. Tăng 11% sát thương, +2 Kiếm Khí mỗi Đánh Thường, +2 Minh Tâm khi tu luyện/tĩnh tâm.",
      statBonus: { sucManh: 6, tocDo: 6, triTue: 2 },
      dmgMultBonus: 0.11,
      sanityRegenBonus: 2,
      kiemKhiGain: 2
    },
    {
      id: "vk-kiem-liet-diem-trong",
      name: "Liệt Diễm Trọng Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh",
      tag: "Kiếm Khí • Liệt Diễm",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+9 Sức Mạnh, +5 Căn Cốt, +4 Linh Lực. Tăng 16% sát thương, +3 Kiếm Khí mỗi Đánh Thường và +1 Dị Hóa mỗi lượt đánh.",
      statBonus: { sucManh: 9, canCot: 5, linhLuc: 4 },
      dmgMultBonus: 0.16,
      mutGainOnTurn: 1,
      kiemKhiGain: 3
    },
    {
      id: "vk-kiem-vong-nguyet-doan-hon",
      name: "Vọng Nguyệt Đoạn Hồn Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thiên",
      tag: "Kiếm Khí • Vọng Nguyệt",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+12 Sức Mạnh, +10 Tốc Độ, +8 Linh Lực. Tăng 21% sát thương, +4 Kiếm Khí mỗi Đánh Thường, +3 Minh Tâm khi tu luyện/tĩnh tâm.",
      statBonus: { sucManh: 12, tocDo: 10, linhLuc: 8 },
      dmgMultBonus: 0.21,
      sanityRegenBonus: 3,
      kiemKhiGain: 4
    },
    {
      id: "vk-kiem-thien-dao-vo-song",
      name: "Thiên Đạo Vô Song Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Siêu Thoát",
      tag: "Kiếm Khí • Thiên Đạo",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+14 Sức Mạnh, +14 Tốc Độ, +10 Linh Lực, +6 Trí Tuệ. Tăng 30% sát thương, +6 Kiếm Khí mỗi Đánh Thường, +3 Minh Tâm khi tu luyện/tĩnh tâm.",
      statBonus: { sucManh: 14, tocDo: 14, linhLuc: 10, triTue: 6 },
      dmgMultBonus: 0.3,
      sanityRegenBonus: 3,
      kiemKhiGain: 6
    },
    {
      id: "vk-kiem-tich-suong-phong",
      name: "Tích Sương Phong Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Kiếm Khí • Tích Sương",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+2 Sức Mạnh, +4 Tốc Độ, +5 Minh Tâm. Tăng 7% sát thương, +1 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 2, tocDo: 4, minhTam: 5 },
      dmgMultBonus: 0.07,
      kiemKhiGain: 1
    },
    {
      id: "vk-kiem-luu-van-thiet",
      name: "Lưu Vân Thiết Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Hạ",
      tag: "Kiếm Khí • Lưu Vân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+5 Sức Mạnh, +4 Tốc Độ, +2 Căn Cốt. Tăng 8% sát thương, +2 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 5, tocDo: 4, canCot: 2 },
      dmgMultBonus: 0.08,
      kiemKhiGain: 2
    },
    {
      id: "vk-kiem-thanh-minh-ngoc",
      name: "Thanh Minh Ngọc Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Hạ",
      tag: "Kiếm Khí • Thanh Minh",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+4 Sức Mạnh, +5 Tốc Độ, +10 Minh Tâm. Tăng 9% sát thương, +2 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 4, tocDo: 5, minhTam: 10 },
      dmgMultBonus: 0.09,
      kiemKhiGain: 2
    },
    {
      id: "vk-kiem-truc-anh-hoai-phong",
      name: "Trúc Ảnh Hoài Phong Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thượng",
      tag: "Kiếm Khí • Trúc Ảnh",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+7 Sức Mạnh, +7 Tốc Độ, +3 Linh Lực. Tăng 13% sát thương, +3 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 7, tocDo: 7, linhLuc: 3 },
      dmgMultBonus: 0.13,
      kiemKhiGain: 3
    },
    {
      id: "vk-kiem-tam-lang-nhap-hai",
      name: "Tam Lãng Nhập Hải Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thượng",
      tag: "Kiếm Khí • Tam Lãng",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+8 Sức Mạnh, +6 Tốc Độ, +15 Minh Tâm. Tăng 14% sát thương, +3 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 8, tocDo: 6, minhTam: 15 },
      dmgMultBonus: 0.14,
      kiemKhiGain: 3
    },
    {
      id: "vk-kiem-xich-tieu-tram-ma",
      name: "Xích Tiêu Trảm Ma Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh",
      tag: "Kiếm Khí • Xích Tiêu",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+10 Sức Mạnh, +8 Tốc Độ, +2 May Mắn. Tăng 17% sát thương, +4 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 10, tocDo: 8, mayMan: 2 },
      dmgMultBonus: 0.17,
      kiemKhiGain: 4
    },
    {
      id: "vk-kiem-u-minh-phan-khai",
      name: "U Minh Phán Khai Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Địa",
      tag: "Kiếm Khí • U Minh",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+11 Sức Mạnh, +9 Tốc Độ, +20 Minh Tâm. Tăng 19% sát thương, +4 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 11, tocDo: 9, minhTam: 20 },
      dmgMultBonus: 0.19,
      kiemKhiGain: 4
    },
    {
      id: "vk-kiem-cuu-tieu-ngung-suong",
      name: "Cửu Tiêu Ngưng Sương Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Tiên",
      tag: "Kiếm Khí • Cửu Tiêu",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+12 Sức Mạnh, +12 Tốc Độ, +4 Trí Tuệ. Tăng 24% sát thương, +5 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 12, tocDo: 12, triTue: 4 },
      dmgMultBonus: 0.24,
      kiemKhiGain: 5
    },
    {
      id: "vk-kiem-thai-hu-trao-phong",
      name: "Thái Hư Trạo Phong Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thánh",
      tag: "Kiếm Khí • Thái Hư",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+13 Sức Mạnh, +12 Tốc Độ, +25 Minh Tâm. Tăng 26% sát thương, +5 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 13, tocDo: 12, minhTam: 25 },
      dmgMultBonus: 0.26,
      kiemKhiGain: 5
    },
    {
      id: "vk-kiem-vinh-hang-chao-nhat",
      name: "Vĩnh Hằng Chiêu Nhật Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thần",
      tag: "Kiếm Khí • Chiêu Nhật",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+14 Sức Mạnh, +13 Tốc Độ, +9 Linh Lực. Tăng 28% sát thương, +6 Kiếm Khí mỗi Đánh Thường.",
      statBonus: { sucManh: 14, tocDo: 13, linhLuc: 9 },
      dmgMultBonus: 0.28,
      kiemKhiGain: 6
    },
    {
      id: "pb-kiem-y-thanh-phong",
      name: "Thanh Phong Kiếm Y",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Phàm",
      tag: "Giáp • Kiếm Tu Hộ Thân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+10 Khí Huyết tối đa, +2 Căn Cốt. Kiếm y nhẹ giúp hộ thể mà không cản trở thân pháp.",
      statBonus: { khiHuyet: 10, canCot: 2 }
    },
    {
      id: "pb-kiem-boi-tu-linh",
      name: "Tụ Linh Kiếm Bội",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Hạ",
      tag: "Phụ Kiện • Kiếm Tu Dẫn Khí",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+3 Tốc Độ, +5 Minh Tâm. Ngọc bội dẫn khí giúp kiếm tu giữ nhịp vận kiếm.",
      statBonus: { tocDo: 3, minhTam: 5 }
    },
    {
      id: "pb-giap-han-thiet-ho-tam",
      name: "Hàn Thiết Hộ Tâm Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Trung",
      tag: "Giáp • Kiếm Tu Hộ Thân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+20 Khí Huyết tối đa, +4 Căn Cốt. Giáp hàn thiết che chở tâm mạch khi áp sát giao phong.",
      statBonus: { khiHuyet: 20, canCot: 4 }
    },
    {
      id: "pb-boi-pha-van-huyen-ngoc",
      name: "Phá Vân Huyền Ngọc Bội",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thượng",
      tag: "Phụ Kiện • Kiếm Tu Dẫn Khí",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+5 Tốc Độ, +3 Trí Tuệ, +10 Minh Tâm. Ngọc bội tăng khả năng điều tức và hồi +2 Minh Tâm khi tĩnh tâm.",
      statBonus: { tocDo: 5, triTue: 3, minhTam: 10 },
      sanityRegenBonus: 2
    },
    {
      id: "pb-giap-liet-diem-kiem",
      name: "Liệt Diễm Kiếm Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Linh",
      tag: "Giáp • Kiếm Tu Hộ Thân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+30 Khí Huyết tối đa, +7 Căn Cốt, +2 Sức Mạnh. Kiếm giáp giữ vững thế công khi giao chiến cận thân.",
      statBonus: { khiHuyet: 30, canCot: 7, sucManh: 2 }
    },
    {
      id: "pb-hoan-doan-nguyet",
      name: "Đoạn Nguyệt Kiếm Hoàn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Địa",
      tag: "Phụ Kiện • Kiếm Tu Dẫn Khí",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+8 Tốc Độ, +4 May Mắn, +15 Minh Tâm. Kiếm hoàn trợ thân pháp và giữ thần trí sáng suốt.",
      statBonus: { tocDo: 8, mayMan: 4, minhTam: 15 }
    },
    {
      id: "pb-giap-thien-kiem-chien",
      name: "Thiên Kiếm Chiến Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Giáp • Kiếm Tu Hộ Thân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+40 Khí Huyết tối đa, +9 Căn Cốt, +10 Minh Tâm. Chiến giáp bảo vệ kinh mạch trong những trận chiến dài.",
      statBonus: { khiHuyet: 40, canCot: 9, minhTam: 10 }
    },
    {
      id: "pb-quan-tien-kiem-ngoc",
      name: "Tiên Kiếm Ngọc Quan",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Tiên",
      tag: "Phụ Kiện • Kiếm Tu Dẫn Khí",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+8 Trí Tuệ, +6 Linh Lực, +20 Minh Tâm. Ngọc quan tăng khả năng dẫn khí và hồi +3 Minh Tâm khi tĩnh tâm.",
      statBonus: { triTue: 8, linhLuc: 6, minhTam: 20 },
      sanityRegenBonus: 3
    },
    {
      id: "pb-giap-kiem-thanh-tran-vuc",
      name: "Kiếm Thánh Trấn Vực Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thánh",
      tag: "Giáp • Kiếm Tu Hộ Thân",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+55 Khí Huyết tối đa, +12 Căn Cốt, +25 Minh Tâm. Thánh giáp giữ vững căn cơ trước kiếm áp cường địch.",
      statBonus: { khiHuyet: 55, canCot: 12, minhTam: 25 }
    },
    {
      id: "pb-an-kiem-de-chi-ton",
      name: "Kiếm Đế Chí Tôn Ấn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thần",
      tag: "Phụ Kiện • Kiếm Tu Dẫn Khí",
      branchOnly: "kiem-tu",
      favoredBranch: "kiem-tu",
      desc: "+12 Tốc Độ, +8 May Mắn, +6 Sức Mạnh, +35 Minh Tâm. Đế ấn gia trì thân pháp và ý chí của kiếm tu.",
      statBonus: { tocDo: 12, mayMan: 8, sucManh: 6, minhTam: 35 }
    }
  ],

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
      effect: { dmg: 28, ghost: 12, mut: 0, sanityLoss: 9, hpLoss: 0 }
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
      effect: { dmg: 38, ghost: 14, mut: 2, sanityLoss: 13, hpLoss: 5 }
    },
    {
      id: "vp-huyet-hoan",
      name: "VP: Huyết Thiềm Hoàn",
      tag: "Đạo Quỷ",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Cần Khí Huyết <= 70",
      desc: "Hồi 34 Khí Huyết, nhưng +10 Quỷ Hóa và +8 Dị Hóa.",
      canUse: (s) => s.hp <= 70,
      effect: { dmg: 0, hpGain: 34, ghost: 10, mut: 8, sanityLoss: 8, hpLoss: 0 }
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
      id: "ho-than-dan",
      name: "Hộ Thần Trấn U Đan",
      tag: "Đan Dược • Trấn Hồn",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Giảm -18 Quỷ Hóa, -14 Dị Hóa, hồi +24 Minh Tâm & +14 Khí Huyết.",
      canUse: () => true,
      effect: {
        hpGain: 14,
        sanityGain: 24,
        ghost: -18,
        mut: -14
      }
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
      branchOnly: null,
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Dùng khi đang chạm trán",
      desc: "Gây 42 sát thương chuẩn và hồi +15 Khí Huyết.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 42, hpGain: 15 }
    },
    {
      id: "sm-nguc-loi-kiem-quyet",
      name: "SM: Ngự Lôi Kiếm Quyết",
      tag: "Luyện Khí • Lôi Kiếm",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Khí",
      desc: "Dẫn lôi kiếm đánh thẳng vào địch (36 sát thương), tiêu hao 6 Minh Tâm.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 36, sanityLoss: 6 }
    },
    {
      id: "sm-thanh-tieu-phong-trao",
      name: "SM: Thanh Tiêu Phong Trảo",
      tag: "Luyện Khí • Phong Linh",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Khí",
      desc: "Gây 32 sát thương linh lực, hồi nhẹ +6 Minh Tâm.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 32, sanityGain: 6 }
    },
    {
      id: "vp-tu-linh-ngoc-dich",
      name: "VP: Tụ Linh Ngọc Dịch",
      tag: "Luyện Khí • Linh Dịch",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Luyện Khí",
      desc: "Hồi +22 Minh Tâm, +14 Khí Huyết, giảm -6 Quỷ Hóa.",
      canUse: () => true,
      effect: { sanityGain: 22, hpGain: 14, ghost: -6 }
    },
    {
      id: "vp-loi-dan-pha-cam-phu",
      name: "VP: Lôi Đan Phá Cấm Phù",
      tag: "Luyện Khí • Lôi Phù",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Khí",
      desc: "Gây 48 sát thương lôi pháp chuẩn vào mục tiêu hiện tại.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 48, sanityLoss: 5 }
    },
    {
      id: "vp-dao-tam-thanh-tuy",
      name: "VP: Đạo Tâm Thanh Tủy Hoàn",
      tag: "Luyện Khí • Tịnh Tâm",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Luyện Khí",
      desc: "Hồi +26 Minh Tâm, tẩy -12 Quỷ Hóa & -8 Dị Hóa.",
      canUse: () => true,
      effect: { sanityGain: 26, ghost: -12, mut: -8 }
    },
    {
      id: "sm-ba-the-thiet-quyen",
      name: "SM: Bá Thể Thiết Quyền",
      tag: "Luyện Thể • Quyền Pháp",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Thể",
      desc: "Quyền kình chấn nát địch (37 sát thương), hao 8 Khí Huyết.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 37, hpLoss: 8 }
    },
    {
      id: "sm-huyet-sat-tran-nhuc",
      name: "SM: Huyết Sát Trấn Nhục Công",
      tag: "Luyện Thể • Huyết Kình",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Thể",
      desc: "Gây 44 sát thương nặng, +6 Dị Hóa, hao 10 Khí Huyết.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 44, hpLoss: 10, mut: 6 }
    },
    {
      id: "vp-huyen-cot-hoan-dan",
      name: "VP: Huyền Cốt Hoàn Nguyên Đan",
      tag: "Luyện Thể • Hồi Huyết",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Luyện Thể",
      desc: "Hồi +38 Khí Huyết, giảm -8 Dị Hóa.",
      canUse: () => true,
      effect: { hpGain: 38, mut: -8 }
    },
    {
      id: "vp-kim-than-ho-mach-cao",
      name: "VP: Kim Thân Hộ Mạch Cao",
      tag: "Luyện Thể • Dưỡng Thể",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Luyện Thể",
      desc: "Hồi +28 Khí Huyết, +12 Minh Tâm, tẩy -14 Dị Hóa.",
      canUse: () => true,
      effect: { hpGain: 28, sanityGain: 12, mut: -14 }
    },
    {
      id: "vp-nhuc-than-ban-nhuoc-dan",
      name: "VP: Nhục Thân Bát Nhã Đan",
      tag: "Luyện Thể • Tịnh Hóa",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Luyện Thể",
      desc: "Hồi +30 Khí Huyết, tẩy -12 Quỷ Hóa & -14 Dị Hóa.",
      canUse: () => true,
      effect: { hpGain: 30, ghost: -12, mut: -14 }
    },
    {
      id: "sm-bach-quy-da-hanh",
      name: "SM: Bách Quỷ Dạ Hành Chú",
      tag: "Quỷ Tu • Quỷ Đạo",
      branchOnly: "quy-tu",
      isGhostSm: true,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Quỷ Tu",
      desc: "Triệu quỷ tập sát (42 sát thương), +15 Quỷ Hóa, hao 11 Minh Tâm.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 42, ghost: 15, sanityLoss: 11 }
    },
    {
      id: "sm-u-hon-thuc-phach",
      name: "SM: U Hồn Thực Phách Thuật",
      tag: "Quỷ Tu • Quỷ Đạo",
      branchOnly: "quy-tu",
      isGhostSm: true,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Quỷ Tu",
      desc: "Gây 35 sát thương & hồi +14 Khí Huyết, +11 Quỷ Hóa, hao 9 Minh Tâm.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 35, hpGain: 14, ghost: 11, sanityLoss: 9 }
    },
    {
      id: "vp-minh-hon-ngung-thach",
      name: "VP: Minh Hồn Ngưng Thạch",
      tag: "Quỷ Tu • Tế Quỷ",
      branchOnly: "quy-tu",
      isGhostSm: true,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Quỷ Tu",
      desc: "Hồi +24 Minh Tâm, +10 Quỷ Hóa, +4 Dị Hóa.",
      canUse: () => true,
      effect: { sanityGain: 24, ghost: 10, mut: 4 }
    },
    {
      id: "vp-quy-am-tinh-hon-dan",
      name: "VP: Quỷ Âm Tĩnh Hồn Đan",
      tag: "Quỷ Tu • Áp Chế",
      branchOnly: "quy-tu",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào • Quỷ Tu",
      desc: "Áp chế Quỷ Hóa (-16), hồi +20 Minh Tâm.",
      canUse: () => true,
      effect: { ghost: -16, sanityGain: 20 }
    },
    {
      id: "vp-hoang-tuyen-chieu-linh-phu",
      name: "VP: Hoàng Tuyền Chiêu Linh Phù",
      tag: "Quỷ Tu • Quỷ Phù",
      branchOnly: "quy-tu",
      isGhostSm: true,
      consumable: true,
      requiresCondition: true,
      condText: "Đang chạm trán • Quỷ Tu",
      desc: "Gây 52 sát thương âm quỷ, +16 Quỷ Hóa, hao 12 Minh Tâm.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 52, ghost: 16, sanityLoss: 12 }
    },
    {
      id: "vp-hoi-xuan-linh-tieu",
      name: "VP: Hồi Xuân Linh Tiêu",
      tag: "Phụ Trợ • Hồi Phục",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi +30 Khí Huyết, +10 Minh Tâm.",
      canUse: () => true,
      effect: { hpGain: 30, sanityGain: 10 }
    },
    {
      id: "vp-tinh-tran-ngoc-lo",
      name: "VP: Tịnh Trần Ngọc Lộ",
      tag: "Phụ Trợ • Khử Ô Nhiễm",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Tẩy -14 Quỷ Hóa & -14 Dị Hóa, hồi +15 Minh Tâm.",
      canUse: () => true,
      effect: { ghost: -14, mut: -14, sanityGain: 15 }
    },
    {
      id: "vp-ho-tam-ngoc-bich",
      name: "VP: Hộ Tâm Ngọc Bích",
      tag: "Phụ Trợ • An Thần",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi +25 Minh Tâm, giảm -8 Quỷ Hóa.",
      canUse: () => true,
      effect: { sanityGain: 25, ghost: -8 }
    },
    {
      id: "vp-thien-lo-giai-doc-hoan",
      name: "VP: Thiên Lộ Giải Độc Hoàn",
      tag: "Phụ Trợ • Giải Dị",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Giảm -16 Dị Hóa, hồi +20 Khí Huyết.",
      canUse: () => true,
      effect: { mut: -16, hpGain: 20 }
    },
    {
      id: "vp-pha-giap-thu-loi-phu",
      name: "VP: Phá Giáp Thư Lôi Phù",
      tag: "Phụ Trợ • Công Kích",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Dùng khi đang chạm trán",
      desc: "Gây 40 sát thương lên kẻ địch đang giao chiến.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 40 }
    },
    {
      id: "vp-cuu-menh-huyet-ngoc",
      name: "VP: Cửu Mệnh Huyết Ngọc",
      tag: "Phụ Trợ • Cứu Nguy",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Cần Khí Huyết <= 65",
      desc: "Hồi +42 Khí Huyết, +14 Minh Tâm khi lâm nguy.",
      canUse: (s) => s.hp <= 65,
      effect: { hpGain: 42, sanityGain: 14 }
    },
    {
      id: "vp-thanh-minh-dan-lo",
      name: "VP: Thanh Minh Đan Lộ",
      tag: "Phụ Trợ • Thanh Lọc",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Giảm -10 Quỷ Hóa & -10 Dị Hóa, hồi +18 Khí Huyết & +12 Minh Tâm.",
      canUse: () => true,
      effect: { ghost: -10, mut: -10, hpGain: 18, sanityGain: 12 }
    },
    {
      id: "vp-hon-dang-dan-dan",
      name: "VP: Hồn Đăng Dẫn Đan",
      tag: "Phụ Trợ • Dẫn Đạo",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi +22 Minh Tâm & +16 Khí Huyết, giảm -6 Dị Hóa.",
      canUse: () => true,
      effect: { sanityGain: 22, hpGain: 16, mut: -6 }
    },
    {
      id: "vp-thien-tang-huyen-tinh",
      name: "VP: Thiên Táng Huyền Tinh",
      tag: "Cổ Vật • Táng Vực",
      rarity: "Thần",
      origin: "Thiên Ngoại Táng Vực • Boss Thiên Táng Vực Chủ",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Hồi +70 Khí Huyết, +60 Minh Tâm; giảm -14 Quỷ Hóa và -14 Dị Hóa.",
      canUse: () => true,
      effect: { hpGain: 70, sanityGain: 60, ghost: -14, mut: -14 }
    }
  ]
};

const ITEM_RARITY_ORDER = ["Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Thiên", "Tiên", "Thánh", "Thần", "Siêu Thoát"];
const ITEM_RARITY_BAND_CLASSES = [
  "nv-rarity-band-ground",
  "nv-rarity-band-spirit",
  "nv-rarity-band-celestial"
];

function getItemRarityBandClass(rarity) {
  const index = ITEM_RARITY_ORDER.indexOf(String(rarity || ""));
  if (index < 0) return ITEM_RARITY_BAND_CLASSES[0];
  if (index <= 3) return ITEM_RARITY_BAND_CLASSES[0];
  if (index <= 6) return ITEM_RARITY_BAND_CLASSES[1];
  return ITEM_RARITY_BAND_CLASSES[2];
}

function inferItemOrigin(item) {
  if (item.origin) return item.origin;
  const group = String(item.tag || "").split(" • ")[0];
  if (item.slot) {
    const branchNames = {
      "luyen-khi": "Lò rèn Luyện Khí",
      "luyen-the": "Tông môn Luyện Thể",
      "quy-tu": "Cấm địa Quỷ Tu",
      "kiem-tu": "Kiếm Trủng Kiếm Tu"
    };
    return branchNames[item.favoredBranch] || "Cổ Khí Các Hư Võng";
  }
  const originByGroup = {
    "Đạo Quỷ": "Quỷ Tu Hư Võng",
    "Thần Bí": "Di Tích Hư Võng",
    "Đan Dược": "Đan Sư Du Phương",
    "Phù Lục": "Phù Sư Hư Võng",
    "Luyện Khí": "Lò Luyện Khí Hư Võng",
    "Luyện Thể": "Tông Môn Luyện Thể",
    "Quỷ Tu": "Cấm Địa Quỷ Tu",
    "Phụ Trợ": "Dược Sư Du Phương",
    "Cổ Vật": "Thiên Ngoại Táng Vực"
  };
  return originByGroup[group] || "Cơ Duyên Hư Võng";
}

const LEGACY_ITEM_RARITIES = {
  "Phàm Phẩm": "Phàm",
  "Linh Phẩm": "Linh",
  "Huyền Phẩm": "Địa"
};

[...ITEM_DATA.equipment, ...ITEM_DATA.smAndItems].forEach((item) => {
  item.rarity = LEGACY_ITEM_RARITIES[item.rarity] || (ITEM_RARITY_ORDER.includes(item.rarity) ? item.rarity : "Phàm");
  item.origin = inferItemOrigin(item);
});

function getEquipmentList() {
  return Array.isArray(ITEM_DATA.equipment) ? ITEM_DATA.equipment : [];
}

function getEquipmentById(equipId) {
  return getEquipmentList().find((eq) => eq.id === equipId) || null;
}

function isItemAllowedForBranch(item, state = typeof gameState !== "undefined" ? gameState : null) {
  if (!item) return true;
  const allowed = item.branchOnly
    ? (Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly])
    : [];
  const hasBranchRestriction = Boolean(item.branchOnly);
  const branchId = state && state.branchId;
  if (hasBranchRestriction && !allowed.includes(branchId)) return false;
  if (
    branchId === "kiem-tu" &&
    (item.slot === "weapon" || item.slot === "artifact")
  ) {
    return allowed.includes("kiem-tu");
  }
  return true;
}
