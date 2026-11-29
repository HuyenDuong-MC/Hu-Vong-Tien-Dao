const ELDRITCH_DATA = {
  ghostThresholds: [
    {
      min: 90,
      code: "lethal",
      badge: "Quỷ Xâm Thực • Tử Lộ",
      label: "Quỷ Dị Xâm Thực • Ngưỡng Tử Vong (≥90)",
      note: "Chạm ngưỡng 90 gây tử vong • Mất 6 Minh Tâm/lượt • Nhận +40% sát thương",
      debuffs: [
        "Đạt ngưỡng 90 sẽ kích hoạt tử vong, không còn cơ hội cứu vãn",
        "Mất 6 Minh Tâm mỗi lượt • Nhận +40% sát thương",
        "Ảo giác & ảo thính nặng (-10 Minh Tâm khi kích hoạt)"
      ],
      lethalChance: 1,
      deathReason: "Bị Quỷ Dị Xâm Thực nuốt chửng thần trí mà chết."
    },
    {
      min: 75,
      code: "critical",
      badge: "Quỷ Khí Tràn Ngập",
      label: "Quỷ Khí Tràn Ngập • Sát Ngưỡng Tử",
      note: "Mất 5 Minh Tâm/lượt • +35% sát thương gây ra • Nhận +30% sát thương",
      debuffs: [
        "Mất 5 Minh Tâm mỗi lượt • +35% sát thương gây ra",
        "Nhận +30% sát thương • 65% ảo giác (-7 Minh Tâm)"
      ],
      lethalChance: 0
    },
    {
      min: 45,
      code: "danger",
      badge: "Xung Kích",
      label: "Quỷ Lực Xung Kích • Tâm Thần Dao Động",
      note: "Mất 2 Minh Tâm/lượt • -4 HP khi vận chiêu • Nhận +15% sát thương",
      debuffs: [
        "Mất 2 Minh Tâm mỗi lượt • -4 Khí Huyết khi vận chiêu/hành động",
        "+25% sát thương gây ra • Nhận +15% sát thương • 55% ảo giác (-6 Minh Tâm)"
      ],
      lethalChance: 0
    },
    {
      min: 20,
      code: "warn",
      badge: "Quỷ Khí Bén",
      label: "Quỷ Khí Bắt Đầu Bén • Cần Cẩn Trọng",
      note: "+12% sát thương kỹ năng quỷ • 25% ảo giác (-5 Minh Tâm)",
      debuffs: [
        "+12% sát thương kỹ năng quỷ • +6% sát thương thường",
        "25% ảo giác khi tu luyện (-5 Minh Tâm) • Dùng SM quỷ liên tiếp dễ bùng phát"
      ],
      lethalChance: 0
    },
    {
      min: 0,
      code: "calm",
      badge: "Tâm Ổn",
      label: "Tạm Ổn • Quỷ khí chưa bén",
      note: "Chưa có debuff nặng.",
      debuffs: ["18% sao nhãng nhẹ khi tu luyện (-2 Minh Tâm, Tu Vi x0.9)"],
      lethalChance: 0
    }
  ],

  mutThresholds: [
    {
      min: 90,
      code: "lethal",
      badge: "Trọc Thể • Tử Lộ",
      label: "Ô Nhiễm Trọc Thể • Ngưỡng Tử Vong (≥90)",
      note: "Chạm ngưỡng 90 gây tử vong • Hồi máu 40%",
      debuffs: [
        "Đạt ngưỡng 90 sẽ kích hoạt tử vong, nhục thân sụp đổ hoàn toàn",
        "Hồi máu chỉ còn 40% • Nhận +30% sát thương",
        "Chảy máu liên tục mỗi 0.3s từ Dị Hóa 45 trở lên"
      ],
      lethalChance: 1,
      deathReason: "Bị Ô Nhiễm Trọc Thể làm biến chất hoàn toàn mà chết."
    },
    {
      min: 75,
      code: "critical",
      badge: "Dị Hóa Cực Hạn",
      label: "Dị Hóa Cực Hạn • Khó Hồi Phục",
      note: "Hồi máu 45% • Nhận +25% sát thương • Chảy máu 0.3s vẫn duy trì",
      debuffs: [
        "Hồi máu chỉ còn 45% • Nhận +25% sát thương",
        "Huyết nhục biến dị nặng, vẫn chảy máu mỗi 0.3s trước ngưỡng 90"
      ],
      lethalChance: 0
    },
    {
      min: 45,
      code: "danger",
      badge: "Biến Dị",
      label: "Đa Cơ Quan Biến Dị • Chảy Máu 0.3s",
      note: "Hồi máu 50% • Nhận +25% sát thương • Chảy máu mỗi 0.3s",
      debuffs: [
        "Hồi máu chỉ còn 50% • Nhận +25% sát thương",
        "Chảy máu mỗi 0.3s (-1 HP) khi Dị Hóa từ 45 trở lên"
      ],
      lethalChance: 0
    },
    {
      min: 20,
      code: "warn",
      badge: "Hơi Biến",
      label: "Cơ Quan Hơi Biến • Chú Ý Ô Nhiễm",
      note: "Hồi máu 75% • Nhận +5% sát thương",
      debuffs: [
        "Hồi máu chỉ còn 75% • Nhận +5% sát thương"
      ],
      lethalChance: 0
    },
    {
      min: 0,
      code: "calm",
      badge: "Thể Toàn",
      label: "Khá Bình Thường • Huyết nhục nguyên vẹn",
      note: "20% biến dạng vi tế rồi tự tan biến.",
      debuffs: ["20% cơ hội biến dạng vi tế rồi tự tan biến"],
      lethalChance: 0
    }
  ],

  lockableButtonPool: ["btn-ghost", "btn-smite", "btn-explore"]
};

function getGhostStatus(ghostTaint) {
  const val = Number(ghostTaint || 0);
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.getGhostStatus === "function") {
    return ELDRITCH_RULES_SYSTEM.getGhostStatus(val);
  }
  return (
    ELDRITCH_DATA.ghostThresholds.find((t) => val >= t.min) ||
    ELDRITCH_DATA.ghostThresholds[ELDRITCH_DATA.ghostThresholds.length - 1]
  );
}

function getMutStatus(mutTaint) {
  const val = Number(mutTaint || 0);
  if (typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.getMutStatus === "function") {
    return ELDRITCH_RULES_SYSTEM.getMutStatus(val);
  }
  return (
    ELDRITCH_DATA.mutThresholds.find((t) => val >= t.min) ||
    ELDRITCH_DATA.mutThresholds[ELDRITCH_DATA.mutThresholds.length - 1]
  );
}
