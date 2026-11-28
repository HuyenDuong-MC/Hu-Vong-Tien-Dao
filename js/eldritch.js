const ELDRITCH_DATA = {
  ghostThresholds: [
    {
      min: 75,
      code: "critical",
      label: "Quỷ Khí Tràn Ngập • Suýt Mất Ngã",
      note: "Quỷ khí lấn át thần trí, rất dễ mất kiểm soát hoặc bị phản phệ."
    },
    {
      min: 45,
      code: "danger",
      label: "Quỷ Lực Xung Kích • Tâm Thần Dao Động",
      note: "Quỷ lực va chạm kinh mạch, đạo tâm chịu áp lực lớn."
    },
    {
      min: 20,
      code: "warn",
      label: "Quỷ Khí Bắt Đầu Bén • Cần Cẩn Trọng",
      note: "Quỷ khí đã bám vào thần hồn, dùng chiêu quỷ đạo liên tục sẽ cộng dồn mạnh."
    },
    {
      min: 0,
      code: "calm",
      label: "Tạm Ổn • Quỷ khí chưa bén",
      note: "Quỷ khí chưa gây ảnh hưởng đáng kể."
    }
  ],

  mutThresholds: [
    {
      min: 75,
      code: "critical",
      label: "Dị Hóa Sâu Sắc • Khó Hồi Phục",
      note: "Huyết nhục biến dị nặng, khó tịnh hóa trong ngắn hạn."
    },
    {
      min: 45,
      code: "danger",
      label: "Cốt Nhục Biến Dị • Dị Tướng Hiện Rõ",
      note: "Cơ thể xuất hiện dị tướng rõ rệt."
    },
    {
      min: 20,
      code: "warn",
      label: "Huyết Nhục Hơi Biến • Chú Ý Ô Nhiễm",
      note: "Bắt đầu có dấu hiệu dị hóa cục bộ."
    },
    {
      min: 0,
      code: "calm",
      label: "Chưa Biến Dạng • Huyết nhục nguyên vẹn",
      note: "Thân thể vẫn giữ nguyên trạng."
    }
  ],

  lockableButtonPool: ["btn-ghost", "btn-smite", "btn-explore"]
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
