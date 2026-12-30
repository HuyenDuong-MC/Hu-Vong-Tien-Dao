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

function getHpRatio(state) {
  if (!state) return 1;
  const maxHp = Math.max(1, Number(state.maxHp) || 100);
  const hp = Math.max(0, Number(state.hp) || 0);
  return hp / maxHp;
}

function isHpAtMostPct(state, maxRatio) {
  if (!state) return false;
  return getHpRatio(state) <= Number(maxRatio) + 1e-9;
}

const ITEM_DATA = {
  equipment: [
    {
      id: "vk-huyet-lan-kiem",
      name: "Huyết Lân Phán Quyết Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Địa",
      tag: "Kiếm Khí • Dẫn Quỷ",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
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
      rarity: "Phàm",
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
      rarity: "Linh",
      tag: "Trọng Binh • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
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
      rarity: "Linh",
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
      rarity: "Trung",
      tag: "Quỷ Binh • Quỷ Tu",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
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
      rarity: "Địa",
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
      rarity: "Phàm",
      tag: "Pháp Bảo • Quỷ Hóa Cộng Sinh",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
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
      rarity: "Phàm",
      tag: "Pháp Bảo • Hộ Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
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
      rarity: "Linh",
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
      rarity: "Linh",
      tag: "Pháp Bảo • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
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
      rarity: "Hạ",
      tag: "Pháp Bảo • Quỷ Tu",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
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
      rarity: "Địa",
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
    },
    {
      id: "vk-lk-tu-khi-an",
      name: "Tụ Khí Ấn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Linh Ấn • Tụ Khí",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+3 Linh Lực, +2 Trí Tuệ, +5 Minh Tâm. Linh ấn gom khí vào kinh mạch, tăng 6% sát thương chiêu thức.",
      statBonus: { linhLuc: 3, triTue: 2, minhTam: 5 },
      dmgMultBonus: 0.06
    },
    {
      id: "vk-lk-ho-phap-linh-ban",
      name: "Hộ Pháp Linh Bàn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Hộ Pháp Bàn • Linh Bàn",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+4 Linh Lực, +2 Trí Tuệ, +10 Khí Huyết. Pháp bàn dựng hộ trận quanh thân, tăng 7% sát thương chiêu thức.",
      statBonus: { linhLuc: 4, triTue: 2, khiHuyet: 10 },
      dmgMultBonus: 0.07
    },
    {
      id: "vk-lk-thanh-van-linh-tran",
      name: "Thanh Vân Linh Trượng",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Hạ",
      tag: "Linh Trượng • Thanh Vân",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+5 Linh Lực, +3 Trí Tuệ, +2 Tốc Độ. Linh trượng dẫn khí thành kiếm quang, tăng 8% sát thương chiêu thức.",
      statBonus: { linhLuc: 5, triTue: 3, tocDo: 2 },
      dmgMultBonus: 0.08
    },
    {
      id: "vk-lk-huyen-am-ngoc-gian",
      name: "Huyền Âm Ngọc Giản",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Hạ",
      tag: "Ngọc Giản • Huyền Âm",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+6 Linh Lực, +4 Trí Tuệ, +10 Minh Tâm. Ngọc giản lưu pháp quyết dẫn khí, tăng 9% sát thương chiêu thức.",
      statBonus: { linhLuc: 6, triTue: 4, minhTam: 10 },
      dmgMultBonus: 0.09
    },
    {
      id: "vk-lk-duong-linh-ho-phap-ban",
      name: "Dương Linh Hộ Pháp Bàn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Trung",
      tag: "Hộ Pháp Bàn • Dương Linh",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+7 Linh Lực, +5 Trí Tuệ, +3 Căn Cốt. Dương trận hộ mạch tăng 11% sát thương và hồi +2 Minh Tâm khi tĩnh tâm.",
      statBonus: { linhLuc: 7, triTue: 5, canCot: 3 },
      dmgMultBonus: 0.11,
      sanityRegenBonus: 2
    },
    {
      id: "vk-lk-ngung-khieu-dan-lo",
      name: "Ngưng Khiếu Đan Lô",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thượng",
      tag: "Đan Lô • Ngưng Khiếu",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+8 Linh Lực, +6 Trí Tuệ, +15 Minh Tâm. Đan lô tụ linh thành hỏa kình, tăng 13% sát thương chiêu thức.",
      statBonus: { linhLuc: 8, triTue: 6, minhTam: 15 },
      dmgMultBonus: 0.13
    },
    {
      id: "vk-lk-xich-minh-linh-an",
      name: "Xích Minh Linh Ấn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thượng",
      tag: "Linh Ấn • Xích Minh",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+9 Linh Lực, +6 Trí Tuệ, +3 Tốc Độ. Xích ấn khóa mạch hộ thân, tăng 14% sát thương chiêu thức.",
      statBonus: { linhLuc: 9, triTue: 6, tocDo: 3 },
      dmgMultBonus: 0.14
    },
    {
      id: "vk-lk-thong-huyen-la-phap-ban",
      name: "Thông Huyền La Pháp Bàn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh",
      tag: "Hộ Pháp Bàn • Thông Huyền",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+10 Linh Lực, +7 Trí Tuệ, +2 May Mắn. La bàn mở linh khiếu, tăng 16% sát thương chiêu thức.",
      statBonus: { linhLuc: 10, triTue: 7, mayMan: 2 },
      dmgMultBonus: 0.16
    },
    {
      id: "vk-lk-thai-thanh-linh-tran",
      name: "Thái Thanh Linh Trượng",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh",
      tag: "Linh Trượng • Thái Thanh",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+11 Linh Lực, +8 Trí Tuệ, +20 Minh Tâm. Linh trượng dẫn linh khí thuần khiết, tăng 17% sát thương chiêu thức.",
      statBonus: { linhLuc: 11, triTue: 8, minhTam: 20 },
      dmgMultBonus: 0.17
    },
    {
      id: "vk-lk-cuu-mach-tu-khi-dinh",
      name: "Cửu Mạch Tụ Khí Đỉnh",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Địa",
      tag: "Đan Đỉnh • Cửu Mạch",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+12 Linh Lực, +8 Trí Tuệ, +4 Căn Cốt. Đan đỉnh hội tụ chín mạch linh khí, tăng 19% sát thương chiêu thức.",
      statBonus: { linhLuc: 12, triTue: 8, canCot: 4 },
      dmgMultBonus: 0.19
    },
    {
      id: "vk-lk-huyen-tieu-ho-phap-an",
      name: "Huyền Tiêu Hộ Pháp Ấn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thiên",
      tag: "Hộ Pháp Ấn • Huyền Tiêu",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+13 Linh Lực, +9 Trí Tuệ, +25 Minh Tâm. Thiên ấn hộ trì đạo tâm, tăng 21% sát thương và hồi +3 Minh Tâm khi tĩnh tâm.",
      statBonus: { linhLuc: 13, triTue: 9, minhTam: 25 },
      dmgMultBonus: 0.21,
      sanityRegenBonus: 3
    },
    {
      id: "vk-lk-van-tuong-linh-gian",
      name: "Vạn Tượng Linh Giản",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Tiên",
      tag: "Ngọc Giản • Vạn Tượng",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+13 Linh Lực, +10 Trí Tuệ, +4 Tốc Độ. Linh giản diễn hóa vạn pháp, tăng 24% sát thương chiêu thức.",
      statBonus: { linhLuc: 13, triTue: 10, tocDo: 4 },
      dmgMultBonus: 0.24
    },
    {
      id: "vk-lk-thuong-khung-dan-dinh",
      name: "Thương Khung Đan Đỉnh",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thánh",
      tag: "Đan Đỉnh • Thương Khung",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+14 Linh Lực, +11 Trí Tuệ, +30 Minh Tâm. Thánh đỉnh luyện hóa linh lực tinh thuần, tăng 26% sát thương chiêu thức.",
      statBonus: { linhLuc: 14, triTue: 11, minhTam: 30 },
      dmgMultBonus: 0.26
    },
    {
      id: "vk-lk-hon-nguyen-ho-phap-ban",
      name: "Hỗn Nguyên Hộ Pháp Bàn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thần",
      tag: "Hộ Pháp Bàn • Hỗn Nguyên",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+14 Linh Lực, +12 Trí Tuệ, +6 Căn Cốt, +4 May Mắn. Hỗn nguyên trận bàn khuếch đại linh lực, tăng 28% sát thương chiêu thức.",
      statBonus: { linhLuc: 14, triTue: 12, canCot: 6, mayMan: 4 },
      dmgMultBonus: 0.28
    },
    {
      id: "vk-lk-dao-thong-thien-linh-an",
      name: "Đạo Thông Thiên Linh Ấn",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Siêu Thoát",
      tag: "Linh Ấn • Đạo Thông Thiên",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+14 Linh Lực, +13 Trí Tuệ, +8 Căn Cốt, +35 Minh Tâm. Thiên ấn thông đạo tăng 30% sát thương và hồi +3 Minh Tâm khi tĩnh tâm.",
      statBonus: { linhLuc: 14, triTue: 13, canCot: 8, minhTam: 35 },
      dmgMultBonus: 0.30,
      sanityRegenBonus: 3
    },
    {
      id: "pb-lk-linh-tuc-ngoc-bai",
      name: "Linh Tức Ngọc Bài",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Phàm",
      tag: "Ngọc Bài • Linh Tức",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+10 Khí Huyết, +2 Linh Lực. Ngọc bài hộ mạch, giúp ổn định linh tức khi tu luyện.",
      statBonus: { khiHuyet: 10, linhLuc: 2 }
    },
    {
      id: "pb-lk-ho-mach-la-ban",
      name: "Hộ Mạch La Bàn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Hạ",
      tag: "La Bàn • Hộ Mạch",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+5 Minh Tâm, +3 Trí Tuệ. La bàn dẫn khí qua kinh mạch, giữ thần trí an định.",
      statBonus: { minhTam: 5, triTue: 3 }
    },
    {
      id: "pb-lk-tu-khi-chau",
      name: "Tụ Khí Châu",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Trung",
      tag: "Linh Châu • Tụ Khí",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+20 Khí Huyết, +4 Linh Lực. Linh châu tích tụ khí tức, bồi dưỡng căn cơ.",
      statBonus: { khiHuyet: 20, linhLuc: 4 }
    },
    {
      id: "pb-lk-tinh-tam-ngoc-thap",
      name: "Tịnh Tâm Ngọc Tháp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thượng",
      tag: "Ngọc Tháp • Tịnh Tâm",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+15 Minh Tâm, +5 Trí Tuệ. Ngọc tháp an thần, hồi +2 Minh Tâm khi tu luyện hoặc tĩnh tâm.",
      statBonus: { minhTam: 15, triTue: 5 },
      sanityRegenBonus: 2
    },
    {
      id: "pb-lk-huyen-mach-ho-phu",
      name: "Huyền Mạch Hộ Phù",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Linh",
      tag: "Hộ Phù • Huyền Mạch",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+30 Khí Huyết, +6 Căn Cốt. Hộ phù bảo vệ kinh mạch trước phản chấn linh lực.",
      statBonus: { khiHuyet: 30, canCot: 6 }
    },
    {
      id: "pb-lk-van-khi-linh-ngoc",
      name: "Vạn Khí Linh Ngọc",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Địa",
      tag: "Linh Ngọc • Vạn Khí",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+20 Minh Tâm, +7 Linh Lực, +3 May Mắn. Linh ngọc điều hòa khí cơ, tăng vận may khi tìm cơ duyên.",
      statBonus: { minhTam: 20, linhLuc: 7, mayMan: 3 }
    },
    {
      id: "pb-lk-thai-so-ngoc-huan",
      name: "Thái Sơ Ngọc Hoàn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Ngọc Hoàn • Thái Sơ",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+40 Khí Huyết, +8 Trí Tuệ. Ngọc hoàn bảo hộ đan điền và tăng khả năng lĩnh ngộ.",
      statBonus: { khiHuyet: 40, triTue: 8 }
    },
    {
      id: "pb-lk-dao-van-thien-khuong",
      name: "Đạo Vận Thiên Khương",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Tiên",
      tag: "Thiên Khương • Đạo Vận",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+25 Minh Tâm, +9 Linh Lực, +4 Trí Tuệ. Thiên khương cộng hưởng đạo vận, hồi +3 Minh Tâm khi tĩnh tâm.",
      statBonus: { minhTam: 25, linhLuc: 9, triTue: 4 },
      sanityRegenBonus: 3
    },
    {
      id: "pb-lk-hon-thien-linh-bi",
      name: "Hỗn Thiên Linh Bi",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thánh",
      tag: "Linh Bi • Hỗn Thiên",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+50 Khí Huyết, +10 Căn Cốt, +15 Minh Tâm. Linh bi trấn giữ khí hải trước sóng linh lực.",
      statBonus: { khiHuyet: 50, canCot: 10, minhTam: 15 }
    },
    {
      id: "pb-lk-thien-khung-linh-thuan",
      name: "Thiên Khung Linh Thuẫn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Siêu Thoát",
      tag: "Linh Thuẫn • Thiên Khung",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      desc: "+60 Khí Huyết, +12 Linh Lực, +30 Minh Tâm, +5 May Mắn. Linh thuẫn tối cao hộ trì thân tâm, hồi +3 Minh Tâm khi tĩnh tâm.",
      statBonus: { khiHuyet: 60, linhLuc: 12, minhTam: 30, mayMan: 5 },
      sanityRegenBonus: 3
    },
    {
      id: "vk-quy-thieu-menh-phien",
      name: "Thiếu Mệnh Chiêu Hồn Phiên",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Pháp Khí • Ngự Quỷ",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+3 Linh Lực, +2 Sức Mạnh, +5 Minh Tâm. Lá phiên đầu tiên buộc một tia linh dị vào hồn phách.",
      statBonus: { linhLuc: 3, sucManh: 2, minhTam: 5 },
      dmgMultBonus: 0.06
    },
    {
      id: "vk-quy-bat-hoang-cot-thuong",
      name: "Bát Hoang Bạch Cốt Thương",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Linh",
      tag: "Cốt Binh • Quỷ Tu",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+9 Sức Mạnh, +6 Linh Lực, +8 Minh Tâm. Cốt thương dẫn quỷ lực xuyên phá, đổi lại mỗi lần Dẫn Quỷ tăng thêm Quỷ Hóa.",
      statBonus: { sucManh: 9, linhLuc: 6, minhTam: 8 },
      dmgMultBonus: 0.18,
      ghostGainOnGhostAtk: 2
    },
    {
      id: "vk-quy-phuc-sinh-thien-phien",
      name: "Phúc Sinh Thiên Mệnh Phiên",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Siêu Thoát",
      tag: "Linh Dị • Đạo Quỷ Dị Tiên",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+14 Sức Mạnh, +13 Linh Lực, +20 Minh Tâm. Ranh giới thật giả nhòa đi, mỗi lần ngự quỷ khuếch đại sát thương.",
      statBonus: { sucManh: 14, linhLuc: 13, minhTam: 20 },
      dmgMultBonus: 0.3,
      dmgMultBonusWhenGhostAbove: { threshold: 45, bonus: 0.12 }
    },
    {
      id: "pb-quy-bat-am-dang",
      name: "Bát Âm Trấn Hồn Đăng",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Trung",
      tag: "Pháp Bảo • Trấn Hồn",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+10 Minh Tâm, +3 Linh Lực. Đèn cổ giữ một phần nhân tính giữa tiếng gọi của linh dị.",
      statBonus: { minhTam: 10, linhLuc: 3 },
      sanityRegenBonus: 2
    },
    {
      id: "pb-quy-minh-tam-thach",
      name: "Minh Tâm Hộ Hồn Thạch",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thượng",
      tag: "Pháp Bảo • Hộ Tâm",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+15 Minh Tâm, +4 Căn Cốt. Hộ thạch ghìm quỷ niệm, giảm áp lực tinh thần khi tu luyện.",
      statBonus: { minhTam: 15, canCot: 4 },
      sanityRegenBonus: 3
    },
    {
      id: "pb-quy-thien-thi-an",
      name: "Thiên Thi Cấm Hồn Ấn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Linh",
      tag: "Pháp Bảo • Cấm Hồn",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+5 Linh Lực, +5 Sức Mạnh, +12 Minh Tâm. Cấm ấn thuần hóa linh dị, tăng sức mạnh đòn đánh.",
      statBonus: { linhLuc: 5, sucManh: 5, minhTam: 12 },
      dmgMultBonus: 0.09
    },
    {
      id: "pb-quy-u-linh-khien",
      name: "U Linh Hộ Tâm Khiên",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Địa",
      tag: "Pháp Bảo • Hộ Thể",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+25 Khí Huyết, +6 Căn Cốt, +10 Minh Tâm. Khiên xương che chở thân thể khỏi phản phệ quỷ lực.",
      statBonus: { khiHuyet: 25, canCot: 6, minhTam: 10 }
    },
    {
      id: "pb-quy-phuc-sinh-linh-chuong",
      name: "Phúc Sinh Linh Chướng",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Pháp Bảo • Linh Dị",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+8 Linh Lực, +20 Minh Tâm, +15 Khí Huyết. Linh chướng mượn dị tượng hộ thân mà không rời khỏi nhân tâm.",
      statBonus: { linhLuc: 8, minhTam: 20, khiHuyet: 15 },
      dmgMultBonus: 0.12
    },
    {
      id: "pb-quy-hon-ha-chau",
      name: "Hồn Hà Luân Chuyển Châu",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Tiên",
      tag: "Pháp Bảo • Hồn Hà",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+10 Linh Lực, +25 Minh Tâm, +5 May Mắn. Linh châu điều hòa hồn phách giữa hai bờ thật và giả.",
      statBonus: { linhLuc: 10, minhTam: 25, mayMan: 5 },
      sanityRegenBonus: 4
    },
    {
      id: "pb-quy-di-tien-mat",
      name: "Đạo Quỷ Dị Tiên Diện",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thánh",
      tag: "Pháp Bảo • Đạo Quỷ Dị Tiên",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+12 Linh Lực, +8 Sức Mạnh, +30 Minh Tâm. Mặt nạ đổi lấy nhân tính để nhìn thấu ranh giới thật giả.",
      statBonus: { linhLuc: 12, sucManh: 8, minhTam: 30 },
      dmgMultBonus: 0.2
    },
    {
      id: "pb-quy-phuc-sinh-thien-an",
      name: "Phúc Sinh Thiên Linh Dị Ấn",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thần",
      tag: "Pháp Bảo • Phúc Sinh Thiên",
      branchOnly: "quy-tu",
      favoredBranch: "quy-tu",
      origin: "Phúc Sinh Thiên • Linh Dị",
      desc: "+15 Linh Lực, +40 Minh Tâm, +20 Khí Huyết. Cổ ấn áp chế linh dị mà vẫn giữ vững thần trí.",
      statBonus: { linhLuc: 15, minhTam: 40, khiHuyet: 20 },
      sanityRegenBonus: 5
    },
    {
      id: "vk-the-thiet-cot-quyen",
      name: "Thiết Cốt Phá Sơn Quyền",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Phàm",
      tag: "Quyền Khí • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+4 Sức Mạnh, +3 Căn Cốt, +10 Khí Huyết. Quyền kình rèn thân thể qua từng lần va chạm.",
      statBonus: { sucManh: 4, canCot: 3, khiHuyet: 10 },
      dmgMultBonus: 0.06
    },
    {
      id: "vk-the-huyet-ha-song-chuy",
      name: "Huyết Hà Song Chùy",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Trung",
      tag: "Trọng Binh • Luyện Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+7 Sức Mạnh, +5 Căn Cốt, +20 Khí Huyết. Song chùy nặng tay, hợp lối đánh áp sát và chịu đòn.",
      statBonus: { sucManh: 7, canCot: 5, khiHuyet: 20 },
      dmgMultBonus: 0.11
    },
    {
      id: "vk-the-bat-hoang-tran-ky",
      name: "Bát Hoang Trấn Thể Kích",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Thiên",
      tag: "Trọng Binh • Trấn Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+12 Sức Mạnh, +9 Căn Cốt, +35 Khí Huyết. Trường kích nặng phá trận, gia cố thân thể trước tà lực.",
      statBonus: { sucManh: 12, canCot: 9, khiHuyet: 35 },
      dmgMultBonus: 0.22
    },
    {
      id: "vk-the-kim-than-vo-cuc",
      name: "Kim Thân Vô Cực Trấn Sơn Chùy",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Siêu Thoát",
      tag: "Trọng Binh • Kim Thân",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+15 Sức Mạnh, +14 Căn Cốt, +60 Khí Huyết. Chùy trấn sơn dồn toàn lực vào một đòn công thủ hợp nhất.",
      statBonus: { sucManh: 15, canCot: 14, khiHuyet: 60 },
      dmgMultBonus: 0.3
    },
    {
      id: "pb-the-huyet-ngoc-ho",
      name: "Huyết Ngọc Hộ Tâm Bài",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Hạ",
      tag: "Pháp Bảo • Hộ Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+15 Khí Huyết, +3 Căn Cốt, +2 Sức Mạnh. Ngọc bài giữ khí huyết lưu thông sau va chạm.",
      statBonus: { khiHuyet: 15, canCot: 3, sucManh: 2 }
    },
    {
      id: "pb-the-bach-luyen-ho-tam",
      name: "Bách Luyện Hộ Tâm Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Trung",
      tag: "Pháp Bảo • Giáp Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+22 Khí Huyết, +5 Căn Cốt, +3 Sức Mạnh. Giáp luyện trăm lần chịu lực, bảo vệ xương cốt.",
      statBonus: { khiHuyet: 22, canCot: 5, sucManh: 3 }
    },
    {
      id: "pb-the-kim-thach-giap",
      name: "Kim Thạch Bất Hoại Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thượng",
      tag: "Pháp Bảo • Kim Thân",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+30 Khí Huyết, +7 Căn Cốt, +4 Sức Mạnh. Giáp kim thạch gia cố kinh mạch và đòn đánh cận thân.",
      statBonus: { khiHuyet: 30, canCot: 7, sucManh: 4 }
    },
    {
      id: "pb-the-van-can-thap",
      name: "Vạn Cân Trấn Mạch Tháp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Địa",
      tag: "Pháp Bảo • Trấn Mạch",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+38 Khí Huyết, +8 Căn Cốt, +5 Sức Mạnh. Trấn tháp giữ thân hình ổn định trước dị lực xâm nhập.",
      statBonus: { khiHuyet: 38, canCot: 8, sucManh: 5 }
    },
    {
      id: "pb-the-tran-vuc-thien-gia",
      name: "Trấn Vực Thiên Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Pháp Bảo • Hộ Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+48 Khí Huyết, +10 Căn Cốt, +6 Sức Mạnh. Thiên giáp chống đỡ đòn nặng trong vùng địa mạch dữ dội.",
      statBonus: { khiHuyet: 48, canCot: 10, sucManh: 6 }
    },
    {
      id: "pb-the-luyen-hu-cot-chau",
      name: "Luyện Hư Cốt Tủy Châu",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Tiên",
      tag: "Pháp Bảo • Cốt Tủy",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+55 Khí Huyết, +11 Căn Cốt, +7 Sức Mạnh. Cốt châu tôi luyện huyết nhục thành lớp hộ thể vững bền.",
      statBonus: { khiHuyet: 55, canCot: 11, sucManh: 7 }
    },
    {
      id: "pb-the-bat-hoai-thanh-giap",
      name: "Bất Hoại Thánh Thể Giáp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thánh",
      tag: "Pháp Bảo • Thánh Thể",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+65 Khí Huyết, +13 Căn Cốt, +8 Sức Mạnh. Thánh giáp giữ thân thể nguyên vẹn giữa quỷ dị xâm thực.",
      statBonus: { khiHuyet: 65, canCot: 13, sucManh: 8 }
    },
    {
      id: "pb-the-vo-cuc-than-thap",
      name: "Vô Cực Kim Thân Thần Tháp",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thần",
      tag: "Pháp Bảo • Kim Thân",
      branchOnly: "luyen-the",
      favoredBranch: "luyen-the",
      origin: "Phúc Sinh Thiên • Quỷ Dị",
      desc: "+75 Khí Huyết, +15 Căn Cốt, +10 Sức Mạnh. Thần tháp hộ thể, giữ vững nền tảng giữa dị hóa.",
      statBonus: { khiHuyet: 75, canCot: 15, sucManh: 10 }
    },
    {
      id: "pb-dai-thien-luc-dao-quy",
      name: "Đại Thiên Lục",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Tiên",
      tag: "Đạo Quỷ • Tà Điển Hiến Tế",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      requiresNguyenAnhAbsorb: true,
      acquire: "special",
      desc: `+${DAOGUI_CONFIG.gearStats.scripture.linhLuc} Linh Lực, +${DAOGUI_CONFIG.gearStats.scripture.triTue} Trí Tuệ. Tà điển Đạo Quỷ đổi khí huyết lấy uy năng dị thường.`,
      statBonus: { ...DAOGUI_CONFIG.gearStats.scripture }
    },
    {
      id: "pb-mat-na-dong-tien-tam-truc-loa",
      name: "Mặt Nạ Đồng Tiền & Tâm Trục Loa",
      slot: "artifact",
      slotLabel: "Pháp Bảo",
      rarity: "Thiên",
      tag: "Đạo Quỷ • Tâm Trục",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      requiresNguyenAnhAbsorb: true,
      acquire: "special",
      maxHpPctBonus: DAOGUI_CONFIG.mask.maxHpPct,
      maxSanityPctBonus: DAOGUI_CONFIG.mask.maxSanityPct,
      desc: `+${Math.round(DAOGUI_CONFIG.mask.maxHpPct * 100)}% Khí Huyết tối đa, +${Math.round(DAOGUI_CONFIG.mask.maxSanityPct * 100)}% Minh Tâm tối đa. Pháp bảo Đạo Quỷ khẽ rung theo nhịp dị hóa.`,
      statBonus: {}
    },
    {
      id: "vk-tam-to-xuong-song-kiem",
      name: "Tâm Tố Xương Sống Kiếm",
      slot: "weapon",
      slotLabel: "Vũ Khí",
      rarity: "Tiên",
      tag: "Đạo Quỷ • Kiếm Cốt",
      branchOnly: "luyen-khi",
      favoredBranch: "luyen-khi",
      requiresNguyenAnhAbsorb: true,
      acquire: "special",
      desc: `+${DAOGUI_CONFIG.gearStats.sword.sucManh} Sức Mạnh, +${DAOGUI_CONFIG.gearStats.sword.linhLuc} Linh Lực. Kiếm cốt Đạo Quỷ rút từ xương sống, khắc lời thề không thể hoàn nguyên.`,
      statBonus: { ...DAOGUI_CONFIG.gearStats.sword }
    }
  ],

  smAndItems: [
    {
      id: "mat-nhan-can-thao", name: "Nhân Căn Thảo", tag: "Linh Thảo • Kim Đan", rarity: "Địa",
      stackable: true, isMaterial: true, condText: "Cần để thăng Nhân Đạo Kim Đan", effect: {},
      desc: "Linh thảo hộ căn cơ, cần khi kết Nhân Đạo Kim Đan.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-dia-long-le", name: "Địa Long Lệ", tag: "Linh Dịch • Kim Đan", rarity: "Thiên",
      stackable: true, isMaterial: true, condText: "Cần để thăng Địa Đạo Kim Đan", effect: {},
      desc: "Giọt lệ của địa long, dẫn địa mạch vào đan.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-thien-chi-tinh", name: "Thiên Chi Tinh", tag: "Tinh Hoa • Kim Đan", rarity: "Thiên",
      stackable: true, isMaterial: true, condText: "Cần để thăng Thiên Đạo Kim Đan", effect: {},
      desc: "Tinh hoa rơi từ tầng trời, hộ đan trước thiên kiếp.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-thien-loi-dich", name: "Thiên Lôi Dịch", tag: "Linh Dịch • Kim Đan", rarity: "Thiên",
      stackable: true, isMaterial: true, condText: "Cần để thăng Thiên Đạo Kim Đan", effect: {},
      desc: "Dịch lôi ngưng tụ, giúp thân chịu được lôi kiếp.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-cuc-am-hon", name: "Cực Âm Hồn", tag: "Hồn Vật • Kim Đan", rarity: "Thiên",
      stackable: true, isMaterial: true, condText: "Cần để thăng Quỷ Dị Kim Đan", effect: {},
      desc: "Một sợi hồn cực âm, nuôi đan thành quỷ dị.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-tran-ma-thuy", name: "Trấn Ma Thủy", tag: "Linh Dịch • Kim Đan", rarity: "Địa",
      stackable: true, isMaterial: true, condText: "Cần để thăng Quỷ Dị Kim Đan", effect: {},
      desc: "Nước trấn ma, giữ lại lý trí khi đan hóa quỷ dị.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-hu-vong-hach", name: "Hư Võng Hạch", tag: "Dị Hạch • Kim Đan", rarity: "Thiên",
      stackable: true, isMaterial: true, condText: "Cần để thăng Mê Võng Kim Đan", effect: {},
      desc: "Hạch tâm vỡ ra từ khe nứt tầng không, rung lên dư ảnh lệch pha.", origin: "Cơ Duyên Hư Võng"
    },
    {
      id: "mat-me-vong-tinh", name: "Mê Võng Tinh", tag: "Tinh Thể • Kim Đan", rarity: "Địa",
      stackable: true, isMaterial: true, condText: "Cần để thăng Mê Võng Kim Đan", effect: {},
      desc: "Tinh thể hư ảnh kết tụ từ dị lực, định hình lõi Mê Võng Kim Đan.", origin: "Chế tạo / Hư Không"
    },
    {
      id: "seed-thanh-tam-thao", name: "Hạt Thanh Tâm Thảo", tag: "Hạt Giống • Phàm", rarity: "Phàm",
      stackable: true, isSeed: true, isMaterial: true, canUse: () => false,
      condText: "Gieo tại Linh Điền (15 phút)", effect: {},
      desc: "Hạt giống Thanh Tâm Thảo phẩm Phàm, thích hợp gieo trồng tại Linh Điền.", origin: "Thương Hội / Ải đầu"
    },
    {
      id: "seed-huyet-linh-chi", name: "Hạt Huyết Linh Chi", tag: "Hạt Giống • Linh", rarity: "Linh",
      stackable: true, isSeed: true, isMaterial: true, canUse: () => false,
      condText: "Gieo tại Linh Điền (1 giờ)", effect: {},
      desc: "Hạt giống Huyết Linh Chi phẩm Linh, tụ huyết khí mạnh khi tưới Linh Thủy.", origin: "Thương Hội / Ải đầu"
    },
    {
      id: "seed-quy-dien-hoa", name: "Hạt Quỷ Diện Hoa", tag: "Hạt Giống • Huyền", rarity: "Huyền",
      stackable: true, isSeed: true, isMaterial: true, canUse: () => false,
      condText: "Gieo tại Linh Điền (6 giờ)", effect: {},
      desc: "Hạt giống Quỷ Diện Hoa phẩm Huyền, dễ kích hoạt Dị Biến dưới nồng độ tà khí cao.", origin: "Rớt vùng Quỷ/Dị cao"
    },
    {
      id: "seed-nhan-can-thao", name: "Hạt Nhân Căn Thảo", tag: "Hạt Giống • Địa", rarity: "Địa",
      stackable: true, isSeed: true, isMaterial: true, canUse: () => false,
      condText: "Gieo tại Linh Điền (16 giờ)", effect: {},
      desc: "Hạt giống Nhân Căn Thảo phẩm Địa quý hiếm, chỉ rớt từ quái và ải sâu.", origin: "Chỉ rớt từ quái / ải"
    },
    {
      id: "herb-thanh-tam-thao", name: "Thanh Tâm Thảo", tag: "Linh Thảo • Phàm", rarity: "Phàm",
      stackable: true, isMaterial: true, canUse: () => false,
      condText: "Nguyên liệu luyện đan / chế phù", effect: {},
      desc: "Lá thảo thanh lương thu hoạch từ Linh Điền, dùng luyện Thanh Tâm Hộ Linh Đan hoặc đan dược thường.", origin: "Thu hoạch Linh Điền"
    },
    {
      id: "herb-huyet-linh-chi", name: "Huyết Linh Chi", tag: "Linh Thảo • Linh", rarity: "Linh",
      stackable: true, isMaterial: true, canUse: () => false,
      condText: "Nguyên liệu luyện đan / chế phù", effect: {},
      desc: "Linh chi sắc đỏ thẫm thu hoạch từ Linh Điền, bổ khí huyết và luyện chế đan phù.", origin: "Thu hoạch Linh Điền"
    },
    {
      id: "herb-quy-dien-hoa", name: "Quỷ Diện Hoa", tag: "Linh Thảo • Huyền", rarity: "Huyền",
      stackable: true, isMaterial: true, canUse: () => false,
      condText: "Nguyên liệu luyện đan / chế phù", effect: {},
      desc: "Đóa hoa mang hoa văn quỷ diện thu hoạch từ Linh Điền, chứa âm linh lực đậm đặc.", origin: "Thu hoạch Linh Điền"
    },
    {
      id: "mat-na-dong-tien-shard",
      name: "Mảnh Mặt Nạ Đồng Tiền",
      tag: "Vật Liệu • Đạo Quỷ",
      rarity: "Thiên",
      branchOnly: "luyen-khi",
      requiresNguyenAnhAbsorb: true,
      stackable: true,
      isMaterial: true,
      canUse: () => false,
      condText: "Tự hợp nhất khi đủ mảnh",
      desc: "Mảnh vỡ của một pháp bảo cổ, cần hai mảnh để hợp nhất.",
      effect: {}
    },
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
      branchOnly: "luyen-khi",
      requiresNguyenAnhAbsorb: true,
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      hpPctMax: 0.7,
      condText: "Chỉ Đạo Quỷ • Khí Huyết ≤ 70%",
      desc: "Hồi 34 Khí Huyết, nhưng +10 Quỷ Hóa và +8 Dị Hóa.",
      canUse: (s) => isHpAtMostPct(s, 0.7),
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
      id: "hoang-kim-quy-hap",
      name: "Hoàng Kim Quỷ Hạp",
      tag: "Vật Chứa • Ngự Quỷ",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Chỉ dùng khi thi triển quy luật chế ngự quỷ dị cấp C",
      desc: "Hộp chứa luyện bằng hoàng kim, dùng để giam quỷ dị đã bị chế ngự vào thân. Tiêu hao khi thi triển quy luật (thành công hay thất bại đều mất).",
      canUse: () => false,
      effect: {}
    },
    {
      id: "tieu-duong-tang-dan",
      name: "Tiểu Dưỡng Tạng Đan",
      tag: "Đan Dược • Điều Tạng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Điều dưỡng ngũ tạng, giảm 15 hư tổn ở cả 5 tạng (Tâm/Can/Tỳ/Phế/Thận).",
      canUse: () => true,
      effect: { organHeal: 15 }
    },
    {
      id: "dai-duong-tang-dan",
      name: "Đại Dưỡng Tạng Đan",
      tag: "Đan Dược • Điều Tạng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Đại bổ ngũ tạng, giảm 40 hư tổn ở cả 5 tạng (Tâm/Can/Tỳ/Phế/Thận).",
      canUse: () => true,
      effect: { organHeal: 40 }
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
      hpPctMax: 0.65,
      condText: "Khí Huyết ≤ 65%",
      desc: "Hồi +42 Khí Huyết, +14 Minh Tâm khi lâm nguy.",
      canUse: (s) => isHpAtMostPct(s, 0.65),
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
    },
    {
      id: "cau-loi-phu",
      name: "Cầu Lôi Phù",
      tag: "Phù Lục • Thiên Tượng",
      rarity: "Địa",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Kích hoạt thời tiết ⛈️ Lôi Vũ trong 6 lượt (giữ nguyên khi đổi khu, giúp ngưng tụ Thiên Lôi Dịch).",
      canUse: () => true,
      effect: { summonWeather: "loi-vu", weatherTurns: 6 }
    },
    {
      id: "vp-ho-mach-linh-dan",
      name: "VP: Hộ Mạch Linh Đan",
      tag: "Đan Dược • Hộ Mạch",
      rarity: "Huyền",
      origin: "Luyện Đan / Kỳ Ngộ Hư Võng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      hpPctMax: 0.8,
      condText: "Khí Huyết ≤ 80%",
      desc: "Hồi 28% Khí Huyết tối đa và chữa lành 15% Ngũ Tạng hư tổn.",
      canUse: (s) => isHpAtMostPct(s, 0.8),
      effect: { hpGainPct: 0.28, organHeal: 15 }
    },
    {
      id: "vp-huyen-giap-phu",
      name: "VP: Huyền Giáp Phù",
      tag: "Phù Lục • Hộ Thân",
      rarity: "Địa",
      origin: "Luyện Đan / Chợ Đen Âm Gian",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Ngưng tụ Huyền Giáp tạo Khiên hấp thụ 60 sát thương (cộng dồn, giữ trong trận).",
      canUse: () => true,
      effect: { shieldGain: 60 }
    },
    {
      id: "vp-cuong-huyet-dan",
      name: "VP: Cuồng Huyết Đan",
      tag: "Đan Dược • Bộc Phát",
      rarity: "Huyền",
      origin: "Tế Đàn Huyết Nhục / Lò Đan Phế Tích",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Đang chạm trán • Khí Huyết > 20%",
      desc: "Đánh đổi 15% Khí Huyết hiện tại để tăng +35% sát thương đòn kế tiếp, +6 Dị Hóa.",
      canUse: (s) => Boolean(s && s.currentFoe) && getHpRatio(s) > 0.2,
      effect: { hpLossPct: 0.15, nextAtkBonus: 0.35, mut: 6 }
    },
    {
      id: "vp-tinh-tam-huong",
      name: "VP: Tịnh Tâm Hương",
      tag: "Phụ Trợ • Thanh Tẩy",
      rarity: "Địa",
      origin: "Luyện Đan / Cổ Miếu Hư Võng",
      isGhostSm: false,
      consumable: true,
      requiresCondition: false,
      condText: "Dùng bất kỳ lúc nào",
      desc: "Đốt hương định thần: giảm -18 Quỷ Hóa, -12 Dị Hóa và hồi +15 Minh Tâm.",
      canUse: () => true,
      effect: { ghost: -18, mut: -12, sanityGain: 15 }
    },
    {
      id: "vp-tay-tuy-dan",
      name: "VP: Tẩy Tủy Đan",
      tag: "Đan Dược • Tẩy Điểm",
      rarity: "Huyền",
      origin: "Luyện Đan / Thiên Cơ Các",
      isGhostSm: false,
      consumable: true,
      requiresCondition: true,
      condText: "Đã cộng ít nhất 1 điểm thuộc tính",
      desc: "Rửa sạch kinh mạch, hoàn lại 100% điểm thuộc tính đã cộng về Điểm Tự Do để đổi lối build.",
      canUse: (s) => typeof ATTR_SYSTEM !== "undefined" ? ATTR_SYSTEM.getTotalAllocated(s) > 0 : true,
      effect: { resetAllocatedAttrs: true }
    },
    {
      id: "sm-kiem-khi-hoa-hong",
      name: "SM: Kiếm Ý Hóa Hình",
      tag: "Thần Thông • Kiếm Tu",
      rarity: "Thiên",
      origin: "Bia Đá Cổ Kiếm Ý / Boss T7+",
      branchOnly: "kiem-tu",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Kiếm Tu",
      desc: "Ngưng tụ kiếm ý hóa thành thực hình chém xuống, gây 38 sát thương gốc, +18% sát thương đòn kế (-6 Khí Huyết).",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 38, nextAtkBonus: 0.18, hpLoss: 6 }
    },
    {
      id: "sm-bat-hoai-chien-hong",
      name: "SM: Bất Hoại Chiến Hống",
      tag: "Thần Thông • Luyện Thể",
      rarity: "Thiên",
      origin: "Tầng 5+ • Huyết Chiến Luyện Thể",
      branchOnly: "luyen-the",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Thể",
      desc: "Gầm vang chấn nhiếp gây 30 sát thương gốc và tạo Khiên hấp thụ 45 sát thương.",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 30, shieldGain: 45 }
    },
    {
      id: "sm-linh-tran-bao-pha",
      name: "SM: Linh Trận Bạo Phá",
      tag: "Thần Thông • Luyện Khí",
      rarity: "Thiên",
      origin: "Tầng 5+ • Linh Mạch Phế Tích",
      branchOnly: "luyen-khi",
      isGhostSm: false,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Luyện Khí",
      desc: "Kích nổ cổ trận gây 42 sát thương gốc và hồi +10 Minh Tâm (-8 Khí Huyết).",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 42, sanityGain: 10, hpLoss: 8 }
    },
    {
      id: "sm-bach-quy-da-hanh-thien",
      name: "SM: Bách Quỷ Dạ Hành",
      tag: "Thần Thông • Quỷ Tu",
      rarity: "Thiên",
      origin: "Tầng 5+ • Chợ Đen Âm Gian",
      branchOnly: "quy-tu",
      isGhostSm: true,
      consumable: false,
      requiresCondition: true,
      condText: "Đang chạm trán • Quỷ Tu",
      desc: "Triệu hoán bách quỷ cắn xé gây 48 sát thương gốc (+8 Quỷ Hóa).",
      canUse: (s) => Boolean(s && s.currentFoe),
      effect: { dmg: 48, ghost: 8 }
    }
  ]
};

const ITEM_RARITY_ORDER = [
  "Phàm", "Hạ", "Trung", "Thượng", "Linh", "Địa", "Huyền", "Hoàng", "Thiên",
  "Tiên", "Thánh", "Thần", "Đế", "Tế Đạo", "Trường Sinh", "Bất Hủ",
  "Trường Sinh Tiên Dược", "Bất Tử Tiên Dược", "Bất Hủ Thánh Dược", "Siêu Thoát"
];
const ITEM_RARITY_BAND_CLASSES = [
  "nv-rarity-band-ground",
  "nv-rarity-band-spirit",
  "nv-rarity-band-celestial"
];

function getItemRarityBandClass(rarity) {
  if (typeof TIER_CONFIG !== "undefined" && typeof TIER_CONFIG.getTierDef === "function") {
    return TIER_CONFIG.getTierDef(rarity).bandClass || ITEM_RARITY_BAND_CLASSES[0];
  }
  const index = ITEM_RARITY_ORDER.indexOf(String(rarity || ""));
  if (index < 0) return ITEM_RARITY_BAND_CLASSES[0];
  if (index <= 3) return ITEM_RARITY_BAND_CLASSES[0];
  if (index <= 8) return ITEM_RARITY_BAND_CLASSES[1];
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
  "Huyền Phẩm": "Huyền",
  "Hoàng Phẩm": "Hoàng"
};

[...ITEM_DATA.equipment, ...ITEM_DATA.smAndItems].forEach((item) => {
  item.rarity = LEGACY_ITEM_RARITIES[item.rarity] || (ITEM_RARITY_ORDER.includes(item.rarity) ? item.rarity : "Phàm");
  item.origin = inferItemOrigin(item);
});

ITEM_DATA.equipment.forEach((item) => {
  const bonuses = Object.entries(item.statBonus || {})
    .map(([key, value]) => [key, Number(value)])
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);
  const requirement = Number(GAME_DATA.balance.equipmentRequirements.baseByRarity[item.rarity] || 12);
  item.statReq = {};
  if (bonuses[0]) item.statReq[bonuses[0][0]] = requirement;
  if (bonuses[1] && bonuses[1][1] >= bonuses[0][1] * 0.6) {
    item.statReq[bonuses[1][0]] = Math.round(requirement * 0.6);
  }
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
  const ghostTagged = Boolean(item.isGhostSm) || /Đạo Quỷ|Dị Hóa/.test(String(item.tag || ""));
  if (
    item.requiresNguyenAnhAbsorb === true &&
    branchId === "luyen-khi" &&
    state?.nguyenAnhChoice !== "absorb"
  ) return false;
  if (
    branchId === "luyen-khi" &&
    item.consumable === true &&
    ghostTagged &&
    state?.nguyenAnhChoice !== "absorb"
  ) return false;
  const absorbedEldritchForLuyenKhi = branchId === "luyen-khi" &&
    state?.nguyenAnhChoice === "absorb" && (ghostTagged || item.requiresNguyenAnhAbsorb === true);
  if (hasBranchRestriction && !allowed.includes(branchId) && !absorbedEldritchForLuyenKhi) return false;
  if (
    branchId === "kiem-tu" &&
    (item.slot === "weapon" || item.slot === "artifact")
  ) {
    return allowed.includes("kiem-tu");
  }
  return true;
}

function getLuyenKhiChannelGainBonus(item, state = typeof gameState !== "undefined" ? gameState : null) {
  if (!item || !state || state.branchId !== "luyen-khi") return 0;
  const allowed = Array.isArray(item.branchOnly) ? item.branchOnly : [item.branchOnly];
  if (!allowed.includes("luyen-khi")) return 0;
  const signature = typeof CULTIVATION_DATA !== "undefined" ? CULTIVATION_DATA.luyenKhiSignature : null;
  if (item.slot === "artifact") return Number(signature?.artifactGainBonus || 6);
  if (item.slot === "weapon") return Number(signature?.weaponGainBonus || 4);
  return 0;
}
