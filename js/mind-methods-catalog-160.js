/**
 * js/mind-methods-catalog-160.js — Kho 160 Tâm Pháp (v3.1.1)
 * Lớp DATA thuần: 10 bậc phẩm cấp × 4 nhánh gốc × 4 hướng chỉ số.
 * Không chứa logic game — mọi tính toán nằm ở js/mind-methods-system.js.
 * ID: tp-{gradeKey}-{branch}-{1..4}
 */
(function (global) {
  "use strict";

  const MIND_GRADES = [
    { rank: 1, key: "ha", name: "Hạ", cap: 60 },
    { rank: 2, key: "trung", name: "Trung", cap: 80 },
    { rank: 3, key: "thuong", name: "Thượng", cap: 100 },
    { rank: 4, key: "linh", name: "Linh", cap: 120 },
    { rank: 5, key: "dia", name: "Địa", cap: 145 },
    { rank: 6, key: "huyen", name: "Huyền", cap: 170 },
    { rank: 7, key: "hoang", name: "Hoàng", cap: 200 },
    { rank: 8, key: "thien", name: "Thiên", cap: 235 },
    { rank: 9, key: "tien", name: "Tiên", cap: 275 },
    { rank: 10, key: "thanh", name: "Thánh", cap: 320 }
  ];

  const MIND_BRANCHES = [
    { id: "luyen-khi", name: "Luyện Khí", gameBranchId: "luyen-khi" },
    { id: "the-tu", name: "Thể Tu", gameBranchId: "luyen-the" },
    { id: "quy-tu", name: "Quỷ Tu", gameBranchId: "quy-tu" },
    { id: "kiem-tu", name: "Kiếm Tu", gameBranchId: "kiem-tu" }
  ];

  const BRANCH_STYLES = {
    "luyen-khi": [
      { key: "tu-khi", name: "Tụ Khí", stats: { qiRatePct: 8, hpPct: 2 } },
      { key: "ho-mach", name: "Hộ Mạch", stats: { hpPct: 9, defPct: 6 } },
      { key: "thuan-nguyen", name: "Thuần Nguyên", stats: { taintResistPct: 6, toxicityReducePct: 5 } },
      { key: "pha-canh", name: "Phá Cảnh", stats: { breakthroughBonusPct: 4, tribulationReducePct: 5 } }
    ],
    "the-tu": [
      { key: "luyen-cot", name: "Luyện Cốt", stats: { hpPct: 11, defPct: 8 } },
      { key: "cuong-luc", name: "Cường Lực", stats: { atkPct: 10, armorPiercePct: 4 } },
      { key: "huyet-khi", name: "Huyết Khí", stats: { hpRegenPct: 4, lifestealPct: 3 } },
      { key: "nhuc-than", name: "Nhục Thân", stats: { tribulationReducePct: 7, backlashReducePct: 6 } }
    ],
    "quy-tu": [
      { key: "am-sat", name: "Ám Sát", stats: { atkPct: 9, lifestealPct: 2 } },
      { key: "duong-quy", name: "Dưỡng Quỷ", stats: { hpPct: 7, defPct: 5 } },
      { key: "nhiep-phach", name: "Nhiếp Phách", stats: { critPct: 4, critDmgPct: 8 } },
      { key: "nghich-quy", name: "Nghịch Quỷ", stats: { taintToAtkPct: 5, ghostGainMod: -2 } }
    ],
    "kiem-tu": [
      { key: "ngu-kiem", name: "Ngự Kiếm", stats: { atkPct: 9, qiRatePct: 3 } },
      { key: "pha-giap", name: "Phá Giáp", stats: { armorPiercePct: 6, bossDmgPct: 5 } },
      { key: "toc-kiem", name: "Tốc Kiếm", stats: { critPct: 5, dodgePct: 3 } },
      { key: "kiem-tam", name: "Kiếm Tâm", stats: { tribulationReducePct: 6, backlashReducePct: 5 } }
    ]
  };

  const STAT_LABELS = {
    qiRatePct: "Tốc độ Tu Vi",
    hpPct: "Khí Huyết",
    defPct: "Phòng Ngự",
    atkPct: "Công Lực",
    armorPiercePct: "Xuyên Giáp",
    taintResistPct: "Kháng Ô Nhiễm",
    toxicityReducePct: "Giảm Đan Độc",
    breakthroughBonusPct: "Giảm rủi ro Đột Phá",
    tribulationReducePct: "Giảm sát thương Kiếp",
    backlashReducePct: "Giảm Phản Phệ",
    hpRegenPct: "Hồi Khí Huyết",
    lifestealPct: "Hút Huyết",
    critPct: "Bạo Kích",
    critDmgPct: "Bạo Thương",
    taintToAtkPct: "Quỷ Hóa → Công",
    ghostGainMod: "Quỷ Hóa nhận",
    bossDmgPct: "Sát thương Boss",
    dodgePct: "Né Tránh"
  };

  // Tên chính xác 160 bộ — mỗi nhánh 10 bậc × 4 bộ (thứ tự 1..4 ứng BRANCH_STYLES 0..3)
  const NAMES = {
    "luyen-khi": [
      ["Dẫn Khí Sơ Quyết", "Thô Mạch Hộ Thân Công", "Tĩnh Tức Thanh Khí Lục", "Khai Khiếu Dẫn Nguyên Pháp"],
      ["Tụ Khí Chu Thiên Quyết", "Cố Bổn Bồi Nguyên Công", "Bình Tức Trừ Trọc Lục", "Thông Mạch Phá Quan Pháp"],
      ["Ngưng Khí Hóa Dịch Quyết", "Thiết Bích Hộ Nguyên Công", "Thanh Tâm Tẩy Tủy Lục", "Trùng Quan Dẫn Khí Pháp"],
      ["Linh Tức Quy Hải Quyết", "Linh Mạch Cố Nguyên Công", "Linh Tuyền Tịnh Độc Lục", "Linh Khí Phá Cảnh Pháp"],
      ["Địa Mạch Tụ Nguyên Quyết", "Hậu Thổ Hộ Thể Công", "Địa Tuyền Tẩy Phách Lục", "Địa Khí Trùng Tiêu Pháp"],
      ["Huyền Nguyên Dẫn Khí Quyết", "Huyền Cương Trấn Mạch Công", "Huyền Thanh Khứ Tà Lục", "Huyền Quang Phá Kiếp Pháp"],
      ["Hoàng Khí Quy Tông Quyết", "Hoàng Cực Hộ Nguyên Công", "Hoàng Chung Tịnh Hồn Lục", "Hoàng Đạo Khai Cảnh Pháp"],
      ["Thiên Tức Vô Lượng Quyết", "Thiên Cương Bất Phá Công", "Thiên Thanh Trừ Nghiệp Lục", "Thiên Môn Đột Phá Pháp"],
      ["Tiên Nguyên Hạo Hãn Quyết", "Tiên Thể Hộ Mạch Công", "Tiên Lộ Tẩy Trần Lục", "Tiên Đồ Dẫn Kiếp Pháp"],
      ["Thánh Tức Hỗn Nguyên Quyết", "Thánh Khu Bất Diệt Công", "Thánh Tâm Vô Cấu Lục", "Hư Võng Quy Nguyên Pháp"]
    ],
    "the-tu": [
      ["Thô Cốt Đoán Thể Quyết", "Man Lực Phá Thạch Công", "Tụ Huyết Dưỡng Mạch Lục", "Đồng Bì Kháng Kích Pháp"],
      ["Thiết Cốt Luyện Hình Quyết", "Bôn Lôi Quyền Kình Công", "Huyết Khí Chu Thiên Lục", "Ngạnh Khu Ngự Thương Pháp"],
      ["Ngân Cân Đoán Tủy Quyết", "Hổ Bào Phá Giáp Công", "Xích Huyết Hồi Nguyên Lục", "Kim Thân Sơ Ngưng Pháp"],
      ["Linh Cốt Tẩy Tủy Quyết", "Linh Lực Toái Nhạc Công", "Linh Huyết Dưỡng Thể Lục", "Linh Khu Ngự Lôi Pháp"],
      ["Địa Mạch Đoán Cốt Quyết", "Địa Sát Phá Cương Công", "Địa Huyết Bất Kiệt Lục", "Địa Thân Trấn Kiếp Pháp"],
      ["Huyền Cốt Bất Hoại Quyết", "Huyền Lực Đảo Hải Công", "Huyền Huyết Tái Sinh Lục", "Huyền Thể Kháng Thiên Pháp"],
      ["Hoàng Kim Luyện Cốt Quyết", "Hoàng Cực Phá Thiên Công", "Hoàng Huyết Bất Diệt Lục", "Hoàng Thân Độ Kiếp Pháp"],
      ["Thiên Cốt Bất Hủ Quyết", "Thiên Lực Khai Sơn Công", "Thiên Huyết Trường Sinh Lục", "Thiên Thể Ngự Kiếp Pháp"],
      ["Tiên Cốt Kim Thân Quyết", "Tiên Lực Phá Hư Công", "Tiên Huyết Bất Tử Lục", "Tiên Khu Chứng Đạo Pháp"],
      ["Thánh Cốt Hỗn Nguyên Quyết", "Thánh Lực Khai Thiên Công", "Thánh Huyết Vô Tận Lục", "Hư Võng Bất Diệt Pháp"]
    ],
    "quy-tu": [
      ["Âm Phong Hấp Phách Quyết", "Hủ Cốt Dưỡng Quỷ Công", "Quỷ Trảo Tỏa Hồn Lục", "Dẫn Âm Nhập Mạch Pháp"],
      ["U Ảnh Đột Sát Quyết", "Bạch Cốt Hộ Thân Công", "Lệ Quỷ Nhiếp Tâm Lục", "Huyết Sát Dưỡng Âm Pháp"],
      ["Minh Sát Đoạt Mệnh Quyết", "Thi Khí Ngưng Giáp Công", "Quỷ Khóc Toái Hồn Lục", "Quỷ Hóa Khai Mạch Pháp"],
      ["Linh Quỷ Phệ Hồn Quyết", "U Linh Hộ Phách Công", "Linh Âm Đoạt Khiếu Lục", "Linh Sát Hóa Quỷ Pháp"],
      ["Địa Phủ Trảm Hồn Quyết", "Địa Thi Bất Hoại Công", "Địa Ngục Tỏa Phách Lục", "Địa Âm Nghịch Quỷ Pháp"],
      ["Huyền Âm Diệt Phách Quyết", "Huyền Quỷ Hộ Mệnh Công", "Huyền Minh Nhiếp Thần Lục", "Huyền Sát Dung Quỷ Pháp"],
      ["Hoàng Tuyền Đoạt Hồn Quyết", "Hoàng Tuyền Cốt Giáp Công", "Hoàng Minh Trấn Phách Lục", "Hoàng Quỷ Phản Phệ Pháp"],
      ["Thiên Quỷ Sát Đạo Quyết", "Thiên Thi Bất Diệt Công", "Thiên U Phá Hồn Lục", "Thiên Sát Hóa Ma Pháp"],
      ["Tiên Quỷ Vô Ảnh Quyết", "Minh Vực Hộ Hồn Công", "Cửu U Đoạt Tiên Lục", "Tiên Âm Nghịch Đạo Pháp"],
      ["Thánh Quỷ Khai Minh Quyết", "Vạn Quỷ Quy Tàng Công", "Thánh U Diệt Thần Lục", "Hư Võng Nhiếp Hồn Pháp"]
    ],
    "kiem-tu": [
      ["Hàn Thiết Sơ Kiếm Quyết", "Phách Thạch Phá Giáp Công", "Tật Phong Tốc Kiếm Lục", "Tĩnh Tâm Ngự Kiếm Pháp"],
      ["Thanh Sương Ngự Kiếm Quyết", "Đoạn Kim Xuyên Giáp Công", "Lưu Ảnh Trảm Phong Lục", "Dưỡng Kiếm Hộ Tâm Pháp"],
      ["Vân Tiêu Hồi Kiếm Quyết", "Xích Lân Đoạn Nhạc Công", "Lôi Ảnh Tật Nhận Lục", "Kiếm Ý Trấn Niệm Pháp"],
      ["Linh Phong Ngự Kiếm Quyết", "Linh Mang Phá Hư Công", "Linh Quang Tốc Trảm Lục", "Linh Kiếm Trấn Tâm Pháp"],
      ["Địa Sát Quy Kiếm Quyết", "Địa Liệt Phá Cương Công", "Địa Ảnh Tuyệt Kiếm Lục", "Địa Kiếm Định Hồn Pháp"],
      ["Huyền Minh Kiếm Hồn Quyết", "Huyền Thiết Trảm Cương Công", "Huyền Quang Vô Ngân Lục", "Huyền Kiếm Trấn Kiếp Pháp"],
      ["Hoàng Cực Ngự Kiếm Quyết", "Hoàng Kim Đoạn Hải Công", "Hoàng Phong Tuyệt Ảnh Lục", "Hoàng Kiếm Hộ Đạo Pháp"],
      ["Thiên Uy Trảm Nghiệp Quyết", "Thiên Lôi Phá Giới Công", "Thiên Quang Nhất Kiếm Lục", "Thiên Kiếm Trảm Kiếp Pháp"],
      ["Tiên Đồ Vô Tướng Kiếm", "Thái Hư Đoạn Nhân Công", "Tiên Mang Truy Ảnh Lục", "Tiên Kiếm Chứng Đạo Pháp"],
      ["Thánh Vực Khai Thiên Kiếm", "Vạn Đạo Phá Cương Công", "Thánh Quang Vô Cực Lục", "Hư Võng Vạn Kiếm Pháp"]
    ]
  };

  function scaleFor(rank) {
    return 1 + (rank - 1) * 0.35;
  }

  function scaleStats(baseStats, rank) {
    const s = scaleFor(rank);
    const out = {};
    Object.keys(baseStats).forEach((k) => {
      out[k] = Math.round(Number(baseStats[k]) * s * 10) / 10;
    });
    return out;
  }

  const LIST = [];
  MIND_BRANCHES.forEach((branch) => {
    MIND_GRADES.forEach((grade) => {
      const row = NAMES[branch.id][grade.rank - 1];
      row.forEach((name, i) => {
        const style = BRANCH_STYLES[branch.id][i];
        LIST.push(Object.freeze({
          id: `tp-${grade.key}-${branch.id}-${i + 1}`,
          name,
          role: "chu-tu",
          branch: branch.id,
          branchName: branch.name,
          gradeKey: grade.key,
          gradeName: grade.name,
          gradeRank: grade.rank,
          cap: grade.cap,
          slot: i + 1,
          styleKey: style.key,
          styleName: style.name,
          baseStats: Object.freeze({ ...style.stats }),
          stats: Object.freeze(scaleStats(style.stats, grade.rank))
        }));
      });
    });
  });

  const BY_ID = {};
  LIST.forEach((m) => { BY_ID[m.id] = m; });

  const MIND_METHODS_CATALOG = {
    version: "3.1.1",
    MIND_GRADES,
    MIND_BRANCHES,
    BRANCH_STYLES,
    STAT_LABELS,
    list: LIST,
    scaleFor,
    getById(id) { return BY_ID[id] || null; },
    getGrade(rankOrKey) {
      return MIND_GRADES.find((g) => g.rank === Number(rankOrKey) || g.key === rankOrKey) || null;
    },
    getBranch(id) { return MIND_BRANCHES.find((b) => b.id === id) || null; },
    getByBranch(branch) { return LIST.filter((m) => m.branch === branch); },
    getByBranchAndGrade(branch, rank) {
      return LIST.filter((m) => m.branch === branch && m.gradeRank === Number(rank));
    }
  };

  global.MIND_METHODS_CATALOG = MIND_METHODS_CATALOG;
})(typeof window !== "undefined" ? window : globalThis);
