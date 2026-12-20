const TITLES_CONFIG = {
  rarityLabels: {
    common: "Phàm",
    rare: "Hiếm",
    branch: "Tông Phái",
    hidden: "Ẩn",
    server_first: "Độc Bản"
  },
  list: [
    {
      id: "so_nhap_tien_do",
      name: "Sơ Nhập Tiên Đồ",
      rarity: "common",
      color: "#cbd5e1",
      bg: "rgba(148, 163, 184, 0.16)",
      border: "rgba(148, 163, 184, 0.4)",
      desc: "Bước chân vào Tiên Đạo (Cảnh 1)."
    },
    {
      id: "truc_co_dao_co",
      name: "Trúc Cơ Đạo Cơ",
      rarity: "common",
      color: "#6ee7b7",
      bg: "rgba(16, 185, 129, 0.16)",
      border: "rgba(52, 211, 153, 0.45)",
      desc: "Vượt ngưỡng Cảnh 2 (Luyện Khí / Khai Mạch / Vọng Hồn / Nhị Chuyển)."
    },
    {
      id: "kim_dan_dai_dao",
      name: "Kim Đan Đại Đạo",
      rarity: "rare",
      color: "#fcd34d",
      bg: "rgba(245, 158, 11, 0.18)",
      border: "rgba(251, 191, 36, 0.55)",
      desc: "Chạm mốc Cảnh 3 (Trúc Cơ / Ngưng Huyết / Dẫn Quỷ / Tam Chuyển)."
    },
    {
      id: "kiem_tam_thong_minh",
      name: "Kiếm Tâm Thông Minh",
      rarity: "branch",
      color: "#7dd3fc",
      bg: "rgba(14, 165, 233, 0.18)",
      border: "rgba(56, 189, 248, 0.55)",
      desc: "Kiếm Tu đạt Cảnh 3 và Lực chiến ≥ 2.500."
    },
    {
      id: "kim_than_bat_hoai",
      name: "Kim Thân Bất Hoại",
      rarity: "branch",
      color: "#fdba74",
      bg: "rgba(249, 115, 22, 0.18)",
      border: "rgba(251, 146, 60, 0.55)",
      desc: "Luyện Thể đạt Cảnh 3 và Lực chiến ≥ 2.500."
    },
    {
      id: "u_minh_ngu_quy",
      name: "U Minh Ngự Quỷ",
      rarity: "branch",
      color: "#c4b5fd",
      bg: "rgba(139, 92, 246, 0.2)",
      border: "rgba(167, 139, 250, 0.55)",
      desc: "Quỷ Tu đạt Cảnh 3 và Lực chiến ≥ 2.500."
    },
    {
      id: "van_khi_quy_nguyen",
      name: "Vạn Khí Quy Nguyên",
      rarity: "branch",
      color: "#5eead4",
      bg: "rgba(20, 184, 166, 0.18)",
      border: "rgba(45, 212, 191, 0.55)",
      desc: "Luyện Khí đạt Cảnh 3 và Lực chiến ≥ 2.500."
    },
    {
      id: "tam_to_vong_nga",
      name: "Tâm Tố Vong Ngã",
      rarity: "hidden",
      color: "#f9a8d4",
      bg: "rgba(190, 24, 93, 0.22)",
      border: "rgba(244, 114, 182, 0.65)",
      desc: "Mang dấu ấn Đạo Quỷ (Nguyên Anh Dị Hóa, Kim Đan Quỷ Dị/Mễ Võng hoặc bảo vật Đạo Quỷ)."
    },
    {
      id: "sf_de_nhat_kim_dan",
      name: "Đệ Nhất Kim Đan",
      rarity: "server_first",
      color: "#fde68a",
      bg: "linear-gradient(90deg, rgba(180,83,9,0.42), rgba(245,158,11,0.34))",
      border: "rgba(252, 211, 77, 0.85)",
      desc: "Độc bản — Người đầu tiên toàn server đạt Cảnh 3."
    },
    {
      id: "sf_kiem_ton_khai_son",
      name: "Kiếm Tôn Khai Sơn",
      rarity: "server_first",
      color: "#e0f2fe",
      bg: "linear-gradient(90deg, rgba(3,105,161,0.45), rgba(186,230,253,0.28))",
      border: "rgba(125, 211, 252, 0.9)",
      desc: "Độc bản — Kiếm Tu đầu tiên toàn server đạt Kiếm Thánh (Cảnh 8)."
    }
  ],

  getById(titleId) {
    if (!titleId || typeof titleId !== "string") return null;
    return this.list.find((t) => t.id === titleId) || null;
  },

  createBadgeEl(titleId, compact = false) {
    const def = this.getById(titleId);
    if (!def) return null;
    const span = document.createElement("span");
    span.className = `hv-title-badge is-${def.rarity}${compact ? " is-compact" : ""}`;
    span.textContent = `[${def.name}]`;
    span.title = def.desc;
    span.style.color = def.color;
    span.style.background = def.bg;
    span.style.borderColor = def.border;
    return span;
  }
};
