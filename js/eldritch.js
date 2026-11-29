const ELDRITCH_DATA = {
  ghostThresholds: [
    {
      min: 90,
      code: "lethal",
      badge: "Quỷ Xâm Thực 50/50",
      label: "Quỷ Dị Xâm Thực • 50% Tử Vong",
      note: "50% Quỷ Dị Xâm Thực bạo tử • Mất 6 Minh Tâm/lượt • Nhận +40% sát thương",
      debuffs: [
        "50% xác suất Quỷ Dị Xâm Thực bạo tử trực tiếp",
        "Mất 6 Minh Tâm mỗi lượt • Nhận +40% sát thương",
        "Ảo giác & ảo thính nặng (-14 Minh Tâm khi kích hoạt)",
      ],
      lethalChance: 0.5,
      deathReason: "Bị Quỷ Dị Xâm Thực nuốt chửng thần trí mà chết.",
    },
    {
      min: 75,
      code: "critical",
      badge: "Quỷ Khí Tràn Ngập",
      label: "Quỷ Khí Tràn Ngập • Suýt Mất Ngã",
      note: "Mất 4 Minh Tâm/lượt • Đột phá +35% rủi ro • Nhận +25% sát thương",
      debuffs: [
        "Mất 4 Minh Tâm mỗi lượt • Đột phá +35% rủi ro",
        "Nhận +25% sát thương • Ảo giác dày đặc (-12 Minh Tâm)",
      ],
      lethalChance: 0,
    },
    {
      min: 45,
      code: "danger",
      badge: "Xung Kích",
      label: "Quỷ Lực Xung Kích • Tâm Thần Dao Động",
      note: "Mất 2 Minh Tâm/lượt • Đột phá +15% rủi ro • Nhận +15% sát thương",
      debuffs: [
        "Mất 2 Minh Tâm mỗi lượt • Đột phá +15% rủi ro",
        "Nhận +15% sát thương • Tu luyện -20% hiệu suất",
      ],
      lethalChance: 0,
    },
    {
      min: 20,
      code: "warn",
      badge: "Quỷ Khí Bén",
      label: "Quỷ Khí Bắt Đầu Bén • Cần Cẩn Trọng",
      note: "Tu luyện -10% hiệu suất • Mất 1 Minh Tâm/lượt • 25% ảo giác",
      debuffs: [
        "Tu luyện -10% hiệu suất • Mất 1 Minh Tâm/lượt",
        "25% xuất hiện ảo giác (-5 Minh Tâm) • Cộng dồn mạnh khi dùng SM quỷ liên tục",
      ],
      lethalChance: 0,
    },
    {
      min: 0,
      code: "calm",
      badge: "Tâm Ổn",
      label: "Tạm Ổn • Quỷ khí chưa bén",
      note: "Chưa có debuff đáng kể.",
      debuffs: [],
      lethalChance: 0,
    },
  ],

  mutThresholds: [
    {
      min: 90,
      code: "lethal",
      badge: "Trọc Thể 50/50",
      label: "Ô Nhiễm Trọc Thể • 50% Tử Vong",
      note: "50% Ô Nhiễm Trọc Thể hóa quái mà chết • -50% hồi máu • +25% sát thương nhận",
      debuffs: [
        "50% xác suất Ô Nhiễm Trọc Thể ăn mòn nhục thân mà chết",
        "Giảm 50% hồi máu • Nhận +25% sát thương",
        "Chảy máu mỗi 0.3s • Khó tịnh hóa trong ngắn hạn",
      ],
      lethalChance: 0.5,
      deathReason: "Bị Ô Nhiễm Trọc Thể làm biến chất hoàn toàn mà chết.",
    },
    {
      min: 75,
      code: "critical",
      badge: "Dị Hóa Sâu Sắc",
      label: "Dị Hóa Sâu Sắc • Khó Hồi Phục",
      note: "-50% hồi máu • +25% sát thương nhận • Chảy máu 0.3s",
      debuffs: [
        "Giảm 50% hiệu quả hồi máu • Nhận +25% sát thương",
        "Chảy máu mỗi 0.3s • Huyết nhục biến dị nặng",
      ],
      lethalChance: 0,
    },
    {
      min: 45,
      code: "danger",
      badge: "Biến Dị",
      label: "Cốt Nhục Biến Dị • Dị Tướng Hiện Rõ",
      note: "-50% hồi máu • +25% sát thương nhận • Chảy máu 0.3s",
      debuffs: [
        "Giảm 50% hiệu quả hồi máu • Nhận +25% sát thương",
        "Chảy máu nhẹ mỗi 0.3s • Dị tướng hiện rõ",
      ],
      lethalChance: 0,
    },
    {
      min: 20,
      code: "warn",
      badge: "Hơi Biến",
      label: "Huyết Nhục Hơi Biến • Chú Ý Ô Nhiễm",
      note: "-25% hồi máu • +5% sát thương nhận",
      debuffs: [
        "Giảm 25% hiệu quả hồi máu • Nhận +5% sát thương",
        "Bắt đầu có dấu hiệu dị hóa cục bộ",
      ],
      lethalChance: 0,
    },
    {
      min: 0,
      code: "calm",
      badge: "Thể Toàn",
      label: "Chưa Biến Dạng • Huyết nhục nguyên vẹn",
      note: "Thân thể vẫn giữ nguyên trạng.",
      debuffs: [],
      lethalChance: 0,
    },
  ],

  lockableButtonPool: ["btn-ghost", "btn-smite", "btn-explore"],
};

function getGhostStatus(ghostTaint) {
  const val = Number(ghostTaint || 0);
  return (
    ELDRITCH_DATA.ghostThresholds.find((t) => val >= t.min) ||
    ELDRITCH_DATA.ghostThresholds[ELDRITCH_DATA.ghostThresholds.length - 1]
  );
}

function getMutStatus(mutTaint) {
  const val = Number(mutTaint || 0);
  return (
    ELDRITCH_DATA.mutThresholds.find((t) => val >= t.min) ||
    ELDRITCH_DATA.mutThresholds[ELDRITCH_DATA.mutThresholds.length - 1]
  );
}
