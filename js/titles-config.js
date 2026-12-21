const TITLES_CONFIG = {
  CACHE_KEY: "hvtd_titles_catalog_v1",
  CACHE_TTL_MS: 600000,
  rarityLabels: {
    common: "Phàm",
    rare: "Hiếm",
    branch: "Tông Phái",
    event: "Sự Kiện",
    hidden: "Ẩn",
    server_first: "Độc Bản"
  },
  defaultList: [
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
      desc: "Đạt Cảnh 3 (Trúc Cơ / Ngưng Huyết / Dẫn Quỷ / Tam Chuyển)."
    },
    {
      id: "kim_dan_dai_dao",
      name: "Kim Đan Đại Đạo",
      rarity: "rare",
      color: "#fcd34d",
      bg: "rgba(245, 158, 11, 0.18)",
      border: "rgba(251, 191, 36, 0.55)",
      desc: "Đạt Cảnh 4 (Kim Đan / Nghịch Huyết / Hóa Sát / Tứ Chuyển)."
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
      desc: "Độc bản — Người đầu tiên toàn server đạt Kim Đan (Cảnh 4)."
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
  list: [],
  _allMap: new Map(),

  _normalize(raw, fallback) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || raw.title_id || "").trim();
    if (!id) return null;
    const fb = fallback || {};
    return {
      id,
      name: String(raw.name || raw.label || fb.name || id).trim(),
      rarity: String(raw.rarity || fb.rarity || "rare").trim(),
      color: String(raw.color || fb.color || "#fcd34d").trim(),
      bg: String(raw.bg || fb.bg || "rgba(245, 158, 11, 0.18)").trim(),
      border: String(raw.border || fb.border || "rgba(251, 191, 36, 0.55)").trim(),
      desc: String(raw.desc ?? raw.description ?? fb.desc ?? "").trim(),
      secret: Boolean(raw.secret ?? raw.is_secret ?? fb.secret ?? false),
      isManualOnly: Boolean(raw.is_manual_only ?? raw.isManualOnly ?? fb.isManualOnly ?? false),
      active: raw.is_active !== false && raw.active !== false
    };
  },

  mergeRemote(rows, persist = true) {
    const map = new Map();
    this.defaultList.forEach((d) => {
      const norm = this._normalize(d, null);
      if (norm) map.set(norm.id, norm);
    });
    if (Array.isArray(rows)) {
      rows.forEach((r) => {
        const key = String(r?.id || r?.title_id || "").trim();
        if (!key) return;
        const norm = this._normalize(r, map.get(key));
        if (norm) map.set(norm.id, norm);
      });
    }
    this._allMap = map;
    this.list = Array.from(map.values()).filter((t) => t.active !== false);

    if (persist && Array.isArray(rows) && typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(this.CACHE_KEY, JSON.stringify({ at: Date.now(), rows }));
      } catch (_) {}
    }
    return this.list;
  },

  loadCached() {
    this.mergeRemote([], false);
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(this.CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length) {
        this.mergeRemote(parsed.rows, false);
      }
    } catch (_) {}
  },

  getById(titleId) {
    if (!titleId || typeof titleId !== "string") return null;
    return this._allMap.get(titleId) || this.list.find((t) => t.id === titleId) || null;
  },

  getVisibleList(ownedIds) {
    const owned = new Set(Array.isArray(ownedIds) ? ownedIds : []);
    const out = [];
    this._allMap.forEach((t) => {
      const isOwned = owned.has(t.id);
      if (isOwned) {
        out.push(t);
      } else if (t.active !== false && !t.secret) {
        out.push(t);
      }
    });
    return out;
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

TITLES_CONFIG.loadCached();
