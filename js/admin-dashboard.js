/*
 * js/admin-dashboard.js — Thiên Cơ Các v2.0.0 (Data-Driven Visual Admin)
 * - Đọc trực tiếp GAME_DATA, CULTIVATION_DATA, ITEM_DATA, TITLES_CONFIG (0 hard-code ID)
 * - Toàn bộ chọn vật phẩm / trang bị / Giftcode dùng ô lọc + dropdown tên tiếng Việt
 * - Gộp sub-object an toàn (root, attrs, equipped, inventory) trước khi gọi admin_patch_save
 * - Giữ nguyên 100% RPC SECURITY DEFINER hiện có trên Supabase (không cần sửa SQL)
 */
(function () {
  "use strict";

  const KIM_DAN_MATS = [
    "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
    "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
    "mat-hu-vong-hach", "mat-me-vong-tinh"
  ];

  const TITLE_PALETTES = {
    jade:    { color: "#6ee7b7", bg: "rgba(16, 185, 129, 0.18)", border: "rgba(52, 211, 153, 0.52)", rarity: "common" },
    gold:    { color: "#fcd34d", bg: "rgba(245, 158, 11, 0.20)", border: "rgba(251, 191, 36, 0.62)", rarity: "rare" },
    crimson: { color: "#fca5a5", bg: "rgba(153, 27, 27, 0.34)", border: "rgba(248, 113, 113, 0.70)", rarity: "hidden" },
    ice:     { color: "#7dd3fc", bg: "rgba(14, 165, 233, 0.20)", border: "rgba(56, 189, 248, 0.60)", rarity: "branch" },
    violet:  { color: "#c4b5fd", bg: "rgba(124, 58, 237, 0.24)", border: "rgba(167, 139, 250, 0.62)", rarity: "event" },
    unique:  { color: "#fde68a", bg: "linear-gradient(90deg, rgba(180,83,9,0.46), rgba(245,158,11,0.34))", border: "rgba(252, 211, 77, 0.88)", rarity: "server_first" }
  };

  const GIFTCODE_PRESETS = {
    beta: {
      code: "HUVONGBETA",
      title: "Quà Khai Mở Beta Hư Võng",
      desc: "Chào mừng đạo hữu bước vào bản thử nghiệm Beta!",
      pts: 10,
      xp: 120,
      lt: 200,
      titleId: "",
      items: ["thanh-tam-dan", "ho-than-dan"]
    },
    maint: {
      code: "DENBUBAOTRI",
      title: "Thư Đền Bù Bảo Trì",
      desc: "Thành thật cáo lỗi vì gián đoạn máy chủ. Chúc đạo hữu tu hành thuận lợi.",
      pts: 5,
      xp: 0,
      lt: 300,
      titleId: "",
      items: ["thanh-tam-dan", "cau-loi-phu"]
    },
    market: {
      code: "THUONGHOI",
      title: "Quà Khai Trương Thương Hội & Vạn Bảo Lâu",
      desc: "Tặng vốn Linh Thạch và đan dược để đạo hữu trải nghiệm Thương Hội!",
      pts: 0,
      xp: 0,
      lt: 1000,
      titleId: "",
      items: ["vp-ho-mach-linh-dan", "vp-tay-tuy-dan"]
    },
    kimdan: {
      code: "KIMDANTEST",
      title: "Hộp Nguyên Liệu Kết Đan",
      desc: "Gói nguyên liệu hỗ trợ thử nghiệm 6 phẩm Kim Đan.",
      pts: 0,
      xp: 0,
      lt: 0,
      titleId: "",
      items: [...KIM_DAN_MATS]
    }
  };

  // =========================================================================
  // 1. CATALOG (Đọc trực tiếp dữ liệu từ game)
  // =========================================================================
  const Catalog = {
    items: [],
    itemMap: new Map(),
    weapons: [],
    artifacts: [],
    branches: [],
    roots: [],
    rootQualities: [],
    attrLabels: {},

    init() {
      const gd = typeof GAME_DATA !== "undefined" ? GAME_DATA : {};
      const idata = typeof ITEM_DATA !== "undefined" ? ITEM_DATA : { equipment: [], smAndItems: [] };

      this.branches = Array.isArray(gd.branches) ? gd.branches : [
        { id: "luyen-khi", name: "Luyện Khí Chủ Tu" },
        { id: "luyen-the", name: "Luyện Thể Chủ Tu" },
        { id: "quy-tu", name: "Quỷ Tu Chủ Tu" },
        { id: "kiem-tu", name: "Kiếm Tu Chủ Tu" }
      ];
      this.attrLabels = gd.attrLabels || {
        khiHuyet: "Khí Huyết", canCot: "Căn Cốt", linhLuc: "Linh Lực", triTue: "Trí Tuệ",
        sucManh: "Sức Mạnh", minhTam: "Minh Tâm", tocDo: "Tốc Độ", mayMan: "May Mắn"
      };
      this.rootQualities = Array.isArray(gd.rootQualities) ? gd.rootQualities : [];

      this.roots = [
        ...(gd.fiveElementsRoots || []).map((name) => ({ name, category: "Ngũ Hành" })),
        ...(gd.mutantRoots || []).map((name) => ({ name, category: "Biến Dị" })),
        ...(gd.specialRoots || []).map((r) => ({ name: r.name, category: "Đặc Biệt" }))
      ];

      this.items = [];
      this.itemMap.clear();
      this.weapons = [];
      this.artifacts = [];

      const rarityIdx = (r) => {
        if (typeof ITEM_RARITY_ORDER !== "undefined") {
          const i = ITEM_RARITY_ORDER.indexOf(String(r || ""));
          return i >= 0 ? i : 0;
        }
        return 0;
      };
      const rarityBand = (r) => {
        const i = rarityIdx(r);
        if (i <= 3) return "band-ground";
        if (i <= 6) return "band-spirit";
        return "band-celestial";
      };

      (idata.smAndItems || []).forEach((it) => {
        const cat = (it.isMaterial || it.id === "hoang-kim-quy-hap")
          ? "material"
          : (String(it.id).startsWith("sm-") || it.consumable === false ? "sm" : "consumable");
        const rec = {
          id: it.id,
          name: it.name || it.id,
          rarity: it.rarity || "Phàm",
          rarityIdx: rarityIdx(it.rarity),
          band: rarityBand(it.rarity),
          category: cat,
          slot: null,
          branchOnly: it.branchOnly || null,
          tag: it.tag || "",
          desc: it.desc || ""
        };
        this.items.push(rec);
        this.itemMap.set(rec.id, rec);
      });

      (idata.equipment || []).forEach((eq) => {
        const slot = eq.slot === "artifact" ? "artifact" : "weapon";
        const rec = {
          id: eq.id,
          name: eq.name || eq.id,
          rarity: eq.rarity || "Phàm",
          rarityIdx: rarityIdx(eq.rarity),
          band: rarityBand(eq.rarity),
          category: slot,
          slot,
          branchOnly: eq.branchOnly || null,
          tag: eq.tag || "",
          desc: eq.desc || ""
        };
        this.items.push(rec);
        this.itemMap.set(rec.id, rec);
        if (slot === "weapon") this.weapons.push(rec);
        else this.artifacts.push(rec);
      });

      const sorter = (a, b) => b.rarityIdx - a.rarityIdx || a.name.localeCompare(b.name, "vi");
      this.weapons.sort(sorter);
      this.artifacts.sort(sorter);
      this.items.sort((a, b) => {
        const order = { consumable: 0, material: 1, sm: 2, weapon: 3, artifact: 4 };
        return (order[a.category] ?? 9) - (order[b.category] ?? 9) || sorter(a, b);
      });
    },

    branchLabel(branchId) {
      const b = this.branches.find((x) => x.id === branchId);
      return b ? b.name.replace(" Chủ Tu", "") : (branchId || "Luyện Khí");
    },

    realmsOf(branchId) {
      if (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch) {
        return CULTIVATION_DATA.realmsByBranch[branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [];
      }
      return [];
    },

    realmLabel(branchId, realmIndex) {
      const idx = Math.max(0, Math.min(80, Math.floor(Number(realmIndex) || 0)));
      const list = this.realmsOf(branchId);
      const r = list[idx];
      return r ? `${r.name} (T${r.floor})` : `Bậc ${idx}`;
    },

    itemName(id) {
      const it = this.itemMap.get(id);
      return it ? it.name : `[ID lạ: ${id}]`;
    },

    itemOptionLabel(rec) {
      const catTag = { consumable: "Đan/Phù", material: "NL", sm: "SM", weapon: "Vũ Khí", artifact: "Pháp Bảo" }[rec.category] || "";
      const brTxt = rec.branchOnly ? ` • ${[].concat(rec.branchOnly).map((b) => this.branchLabel(b)).join("/")}` : "";
      return `[${rec.rarity}] ${rec.name} (${catTag}${brTxt})`;
    },

    filterItems(category, query) {
      const q = normText(query);
      return this.items.filter((it) => {
        if (category && category !== "all" && it.category !== category) return false;
        if (!q) return true;
        return normText(`${it.name} ${it.rarity} ${it.tag} ${it.id}`).includes(q);
      });
    },

    titleName(titleId) {
      const dbMatch = state.titles.find((t) => (t.id || t.title_id) === titleId);
      if (dbMatch && (dbMatch.name || dbMatch.label)) return dbMatch.name || dbMatch.label;
      if (typeof TITLES_CONFIG !== "undefined") {
        const def = TITLES_CONFIG.getById(titleId);
        if (def) return def.name;
      }
      return titleId;
    }
  };

  // =========================================================================
  // 2. STATE & HELPERS
  // =========================================================================
  const state = {
    sb: null,
    admin: null,
    activeTab: "players",
    playerFilter: "all",
    auditFilter: "all",
    players: [],
    selectedId: null,
    selectedDetail: null,
    detailReqSeq: 0,
    titles: [],
    codes: [],
    audits: [],
    // Working copies for Visual Editors
    editInventory: [],
    gcItems: ["thanh-tam-dan", "ho-than-dan"],
    mailItems: [],
    editingTitleId: null,
    idManuallyEdited: false,
    toastTimer: 0,
    // Cutscene Studio state
    csServerStatus: {},
    csLocalUrls: {},
    csPickingKey: null,
    csScanning: false
  };

  const CUTSCENE_ADMIN_CATALOG = [
    // Nhóm 1: Luyện Khí Hybrid Chính Đạo (T2–T9)
    { group: "lk", mode: "hybrid", key: "luyen-khi",        floor: 2, title: "Luyện Khí",  sub: "Thông Huyệt Nhập Đạo • Tap-Timing",             usesGrade: false },
    { group: "lk", mode: "hybrid", key: "truc-co",          floor: 3, title: "Trúc Cơ",    sub: "Ngưng Dịch Đúc Đài • Hold-Release (Dị Biến)",   usesGrade: false },
    { group: "lk", mode: "hybrid", key: "kim-dan",          floor: 4, title: "Kim Đan",    sub: "6 Phẩm • Hộ Đan Độ Kiếp (3 nhịp)",              usesGrade: true  },
    { group: "lk", mode: "hybrid", key: "nguyen-anh",       floor: 5, title: "Nguyên Anh", sub: "Phá Đan Khai Anh • Kế thừa 6 Phẩm Kim Đan",     usesGrade: true  },
    { group: "lk", mode: "hybrid", key: "hoa-than",         floor: 6, title: "Hóa Thần",   sub: "Nguyên Thần Xuất Khiếu • Hold-Release",         usesGrade: false },
    { group: "lk", mode: "hybrid", key: "luyen-hu",         floor: 7, title: "Luyện Hư",   sub: "Xé Hư Quy Nguyên • 3 nhịp Định Ấn",             usesGrade: false },
    { group: "lk", mode: "hybrid", key: "dai-thua",         floor: 8, title: "Đại Thừa",   sub: "Thiên Địa Cộng Hưởng • Hold-Release",           usesGrade: false },
    { group: "lk", mode: "hybrid", key: "do-kiep",          floor: 9, title: "Độ Kiếp",    sub: "Cửu Trọng Thiên Lôi & Quang Môn (4 nhịp)",      usesGrade: false },
    // Nhóm 2: Đạo Quỷ Hybrid (T6–T9)
    { group: "dq", mode: "hybrid", key: "dao-quy-hoa-than", floor: 6, title: "Hóa Thần • Quỷ Tướng Khai Nhãn",  sub: "Nhật Thực + Đồng Tử Chu Sa • Hold-Release",     daoQuy: true },
    { group: "dq", mode: "hybrid", key: "dao-quy-luyen-hu", floor: 7, title: "Luyện Hư • Hư Võng Thôn Phệ",     sub: "Glitch + Xúc Tu Hắc Mực + Vòng Giả Đỏ",         daoQuy: true },
    { group: "dq", mode: "hybrid", key: "dao-quy-dai-thua", floor: 8, title: "Đại Thừa • Phúc Sinh Chiếu Ảnh",  sub: "Huyết Nguyệt + Phù Chú Ngược • Hold-Release",   daoQuy: true },
    { group: "dq", mode: "hybrid", key: "dao-quy-do-kiep",  floor: 9, title: "Độ Kiếp • Nghịch Thiên Phá Kiếp", sub: "Sát Lôi 4 Nhịp + Mặt Nạ Đạo Quỷ",               daoQuy: true },
    // Nhóm 3: 3 nhánh còn lại (Legacy Gemini Canvas)
    { group: "other", mode: "legacy", key: "legacy-kiem-tu",   branchId: "kiem-tu",   title: "Kiếm Tu Chủ Tu",   sub: "Bản Canvas Gemini hiện tại — Kiếm quang trảm không" },
    { group: "other", mode: "legacy", key: "legacy-luyen-the", branchId: "luyen-the", title: "Luyện Thể Chủ Tu", sub: "Bản Canvas Gemini hiện tại — Tôi luyện kim thân" },
    { group: "other", mode: "legacy", key: "legacy-quy-tu",    branchId: "quy-tu",    title: "Quỷ Tu Chủ Tu",    sub: "Bản Canvas Gemini hiện tại — Quỷ hỏa xích hồn" }
  ];

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => (window.HV_UTILS && typeof window.HV_UTILS.escHtml === "function")
    ? window.HV_UTILS.escHtml(s)
    : String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const normText = (s) => String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  function sanitizeCssColor(val, fallback, allowGradient = false) {
    const s = String(val ?? "").trim();
    if (!s || s.length > 160) return fallback;
    if (/[;{}<>"'\\]|\/\*|url\s*\(|expression\s*\(|javascript\s*:|@import/i.test(s)) {
      return fallback;
    }
    const singleColorRe = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|[a-z]{3,24})$/i;
    if (singleColorRe.test(s)) return s;
    if (allowGradient && /^(?:linear|radial)-gradient\(\s*[0-9a-zA-Z#%.,()\s-]+\)$/i.test(s)) {
      const inner = s.slice(s.indexOf("(") + 1, -1);
      const fnMatches = inner.match(/[a-z-]+\s*\(/gi) || [];
      const allowedFns = new Set(["rgb(", "rgba(", "hsl(", "hsla("]);
      if (fnMatches.every((m) => allowedFns.has(m.replace(/\s+/g, "").toLowerCase()))) {
        return s;
      }
    }
    return fallback;
  }

  async function withButtonLock(btn, fn) {
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    try {
      return await fn();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function setSelectValuePreservingUnknown(selectEl, val, labelFormatter) {
    if (!selectEl) return;
    if (typeof selectEl.querySelectorAll === "function") {
      selectEl.querySelectorAll('option[data-dynamic-option="1"]').forEach((opt) => opt.remove());
    }
    const cleanVal = val == null ? "" : String(val);
    const opts = Array.from(selectEl.options || []);
    if (cleanVal && !opts.some((o) => o.value === cleanVal)) {
      const opt = document.createElement("option");
      opt.value = cleanVal;
      if (opt.dataset) opt.dataset.dynamicOption = "1";
      else if (typeof opt.setAttribute === "function") opt.setAttribute("data-dynamic-option", "1");
      opt.textContent = typeof labelFormatter === "function" ? labelFormatter(cleanVal) : `[Giữ nguyên ID: ${cleanVal}]`;
      selectEl.appendChild(opt);
    }
    selectEl.value = cleanVal;
  }

  function appendInventoryPreservingStacks(curInv, addedItems, uniqueOnlyIds = []) {
    const base = Array.isArray(curInv) ? [...curInv] : [];
    const uniqueSet = new Set(uniqueOnlyIds);
    const existing = new Set(base);
    (Array.isArray(addedItems) ? addedItems : []).forEach((id) => {
      if (typeof id !== "string" || !id) return;
      if (uniqueSet.has(id)) {
        if (!existing.has(id)) {
          base.push(id);
          existing.add(id);
        }
      } else {
        base.push(id);
      }
    });
    return base;
  }

  function toast(msg) {
    const el = $("#adm-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("is-show"), 2700);
  }

  function showLoginError(msg) {
    const el = $("#adm-login-error");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }

  async function rpc(name, params) {
    const { data, error } = await state.sb.rpc(name, params || {});
    if (error) throw new Error(error.message || `RPC ${name} failed`);
    return data;
  }

  function groupInventoryCounts(list) {
    const map = new Map();
    (Array.isArray(list) ? list : []).forEach((id) => {
      if (typeof id !== "string" || !id) return;
      map.set(id, (map.get(id) || 0) + 1);
    });
    return Array.from(map.entries()).map(([id, count]) => ({ id, count, meta: Catalog.itemMap.get(id) || null }));
  }

  function fillSelect(selectEl, optionsHtml, keepValue) {
    if (!selectEl) return;
    const prev = keepValue ? selectEl.value : null;
    selectEl.innerHTML = optionsHtml;
    if (prev !== null && Array.from(selectEl.options).some((o) => o.value === prev)) {
      selectEl.value = prev;
    }
  }

  // =========================================================================
  // 3. STATIC DROPDOWNS & ITEM PICKERS
  // =========================================================================
  function populateStaticPickers() {
    fillSelect(
      $("#ed-branch"),
      Catalog.branches.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join("")
    );

    fillSelect(
      $("#ed-root-name"),
      `<option value="">— Chưa quay Linh Căn —</option>` +
      Catalog.roots.map((r) => `<option value="${esc(r.name)}">${esc(r.name)} (${esc(r.category)})</option>`).join("")
    );

    fillSelect(
      $("#ed-root-rank"),
      Catalog.rootQualities.map((q) => `<option value="${q.rank}">${q.rank}. ${esc(q.name)} (Tu Vi ×${q.xpMult})</option>`).join("")
    );

    fillSelect(
      $("#ed-eq-weapon"),
      `<option value="">— Trống (Không đeo Vũ Khí) —</option>` +
      Catalog.weapons.map((w) => `<option value="${esc(w.id)}">${esc(Catalog.itemOptionLabel(w))}</option>`).join("")
    );

    fillSelect(
      $("#ed-eq-artifact"),
      `<option value="">— Trống (Không đeo Pháp Bảo) —</option>` +
      Catalog.artifacts.map((a) => `<option value="${esc(a.id)}">${esc(Catalog.itemOptionLabel(a))}</option>`).join("")
    );

    const attrsGrid = $("#ed-attrs-grid");
    if (attrsGrid) {
      const attrMax = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
      attrsGrid.innerHTML = Object.entries(Catalog.attrLabels).map(([k, label]) => `
        <label class="adm-field">
          <span>${esc(label)}</span>
          <input type="number" class="adm-input" data-ed-attr="${esc(k)}" min="0" max="${attrMax}" value="10" />
        </label>
      `).join("");
    }

    refreshItemPicker("#ed-item-cat", "#ed-item-search", "#ed-item-select");
    refreshItemPicker("#gc-item-cat", "#gc-item-search", "#gc-item-select");
    refreshItemPicker("#mail-item-cat", "#mail-item-search", "#mail-item-select");
    populateRealmSelect("luyen-khi", 0);
  }

  function populateRealmSelect(branchId, selectedIdx) {
    const realms = Catalog.realmsOf(branchId);
    const html = realms.map((r, i) =>
      `<option value="${i}">[T${r.floor}] ${esc(r.name)} — Cần ${r.xpReq} Tu Vi</option>`
    ).join("");
    fillSelect($("#ed-realm"), html, false);
    const clamped = Math.max(0, Math.min(Math.max(0, realms.length - 1), Math.floor(Number(selectedIdx) || 0)));
    if ($("#ed-realm")) $("#ed-realm").value = String(clamped);
  }

  function refreshItemPicker(catSel, searchSel, targetSel) {
    const cat = $(catSel)?.value || "all";
    const q = $(searchSel)?.value || "";
    const matched = Catalog.filterItems(cat, q);
    const html = matched.length
      ? matched.map((it) => `<option value="${esc(it.id)}">${esc(Catalog.itemOptionLabel(it))}</option>`).join("")
      : `<option value="">— Không tìm thấy vật phẩm khớp —</option>`;
    fillSelect($(targetSel), html, true);
  }

  // =========================================================================
  // 4. AUTH & DATA LOADERS
  // =========================================================================
  function initSupabase() {
    const cfg = window.HVTD_ADMIN_CONFIG || {};
    if (!window.supabase || !cfg.supabaseUrl || cfg.supabaseUrl.includes("YOUR_PROJECT_ID")) {
      showLoginError("Chưa cấu hình supabaseUrl & supabaseAnonKey trong js/admin-config.js.");
      return false;
    }
    state.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    return true;
  }

  async function verifyAdminSession() {
    const info = await rpc("admin_whoami");
    if (!info || !info.is_admin) {
      await state.sb.auth.signOut();
      state.admin = null;
      $("#adm-login-view").hidden = false;
      $("#adm-app-view").hidden = true;
      $("#btn-adm-self").hidden = true;
      $("#btn-adm-logout").hidden = true;
      $("#btn-adm-refresh").hidden = true;
      $("#adm-whoami-sub").textContent = "Chưa đăng nhập phiên quản trị";
      return false;
    }
    state.admin = info;
    $("#adm-login-view").hidden = true;
    $("#adm-app-view").hidden = false;
    $("#btn-adm-self").hidden = false;
    $("#btn-adm-logout").hidden = false;
    $("#btn-adm-refresh").hidden = false;
    $("#adm-whoami-sub").textContent = `${info.dao_hao || "Đạo Chủ"} • ${info.email || info.user_id}`;
    await Promise.all([loadPlayers(), loadTitleCatalog(), loadRedeemCodes(), loadAuditLogs()]);
    return true;
  }

  async function loadPlayers() {
    const q = ($("#adm-search-input") && $("#adm-search-input").value) || "";
    state.players = (await rpc("admin_search_players", { p_query: q, p_limit: 50 })) || [];
    renderPlayerList();
  }

  async function selectPlayer(userId, autoScroll) {
    state.selectedId = userId;
    const reqSeq = ++state.detailReqSeq;
    renderPlayerList();
    try {
      const detail = await rpc("admin_get_player_detail", { p_target_id: userId });
      if (state.selectedId !== userId || reqSeq !== state.detailReqSeq) return;
      state.selectedDetail = detail;
      $("#adm-title-target").value = userId;
      renderInspector();
      renderTargetTitles();
      if (autoScroll && window.innerWidth < 860) {
        $("#adm-inspector-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (e) {
      if (state.selectedId !== userId || reqSeq !== state.detailReqSeq) return;
      toast("Lỗi tải hồ sơ: " + e.message);
    }
  }

  async function loadTitleCatalog() {
    let dbTitles = [];
    const hasCompatibleTitleCols = (rows) =>
      Array.isArray(rows) &&
      (rows.length === 0 || rows.every((r) => r && typeof r === "object" && (r.id || r.title_id)));
    const hasVisualCols = (rows) =>
      Array.isArray(rows) &&
      rows.some((r) => r && typeof r === "object" && ("color" in r || "bg" in r || "border" in r || "is_manual_only" in r));

    let adminRows = null;
    try {
      const res = await rpc("admin_list_titles");
      if (hasCompatibleTitleCols(res)) adminRows = res;
    } catch (_) {
      adminRows = null;
    }

    if (adminRows && (adminRows.length === 0 || hasVisualCols(adminRows))) {
      dbTitles = adminRows;
    } else {
      let pubRows = [];
      try {
        const pub = await rpc("get_public_titles");
        if (Array.isArray(pub)) pubRows = pub;
      } catch (_) {
        pubRows = [];
      }
      if (adminRows && adminRows.length) {
        const pubMap = new Map(pubRows.map((r) => [r && (r.id || r.title_id), r]));
        dbTitles = adminRows.map((r) => {
          const key = r.id || r.title_id;
          return { ...(pubMap.get(key) || {}), ...r };
        });
      } else {
        dbTitles = pubRows;
      }
    }

    if (typeof TITLES_CONFIG !== "undefined" && typeof TITLES_CONFIG.mergeRemote === "function") {
      TITLES_CONFIG.mergeRemote(dbTitles, false);
    }

    const merged = new Map();
    const defaults = (typeof TITLES_CONFIG !== "undefined" && Array.isArray(TITLES_CONFIG.defaultList))
      ? TITLES_CONFIG.defaultList
      : ((typeof TITLES_CONFIG !== "undefined" && Array.isArray(TITLES_CONFIG.list)) ? TITLES_CONFIG.list : []);
    defaults.forEach((t) => merged.set(t.id, {
      id: t.id,
      name: t.name,
      rarity: t.rarity || "common",
      color: t.color || "#fcd34d",
      bg: t.bg || "rgba(245, 158, 11, 0.18)",
      border: t.border || "rgba(251, 191, 36, 0.55)",
      desc: t.desc || "",
      secret: Boolean(t.secret),
      is_manual_only: true,
      is_active: true,
      min_realm_score: 0,
      min_combat_power: 0,
      required_branch: "",
      requires_dao_gui: false,
      inDb: false
    }));

    dbTitles.forEach((t) => {
      const id = t.id || t.title_id;
      if (!id) return;
      const ex = merged.get(id) || {};
      merged.set(id, {
        id,
        name: t.name || t.label || ex.name || id,
        rarity: t.rarity || ex.rarity || "rare",
        color: t.color || ex.color || "#fcd34d",
        bg: t.bg || ex.bg || "rgba(245, 158, 11, 0.18)",
        border: t.border || ex.border || "rgba(251, 191, 36, 0.55)",
        desc: t.desc ?? t.description ?? ex.desc ?? "",
        secret: Boolean(t.secret ?? t.is_secret ?? ex.secret ?? false),
        is_manual_only: Boolean(t.is_manual_only ?? ex.is_manual_only ?? true),
        is_active: t.is_active !== false,
        min_realm_score: Number(t.min_realm_score ?? ex.min_realm_score ?? 0) || 0,
        min_combat_power: Number(t.min_combat_power ?? ex.min_combat_power ?? 0) || 0,
        required_branch: t.required_branch || ex.required_branch || "",
        requires_dao_gui: Boolean(t.requires_dao_gui ?? ex.requires_dao_gui ?? false),
        inDb: true
      });
    });

    state.titles = Array.from(merged.values());

    const opts = state.titles.map((t) => {
      const rar = (typeof TITLES_CONFIG !== "undefined" && TITLES_CONFIG.rarityLabels[t.rarity]) || t.rarity;
      const inactiveTag = t.is_active === false ? " [Đang ẩn]" : "";
      return `<option value="${esc(t.id)}">${rar ? `[${esc(rar)}] ` : ""}${esc(t.name)}${inactiveTag}</option>`;
    }).join("");

    fillSelect($("#adm-title-select"), `<option value="">— Chọn danh hiệu —</option>` + opts, true);
    fillSelect($("#gc-title-reward"), `<option value="">— Không tặng kèm danh hiệu —</option>` + opts, true);
    renderTitleCatalogList();
  }

  function slugifyTitleId(raw) {
    return String(raw || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 44);
  }

  function updateTitleLivePreview() {
    const badge = $("#td-preview-badge");
    if (!badge) return;
    const name = ($("#td-name")?.value || "").trim() || "Danh Hiệu Mới";
    const color = sanitizeCssColor($("#td-color")?.value, "#fcd34d", false);
    const bg = sanitizeCssColor($("#td-bg")?.value, "rgba(245, 158, 11, 0.18)", true);
    const border = sanitizeCssColor($("#td-border")?.value, "rgba(251, 191, 36, 0.55)", false);
    badge.textContent = `[${name}]`;
    badge.style.color = color;
    badge.style.background = bg;
    badge.style.borderColor = border;
  }

  function resetTitleDesignerForm() {
    state.editingTitleId = null;
    state.idManuallyEdited = false;
    $("#td-mode-pill").textContent = "Tạo mới";
    $("#td-id").readOnly = false;
    $("#td-name").value = "";
    $("#td-id").value = "";
    $("#td-desc").value = "";
    $("#td-rarity").value = "rare";
    $("#td-color").value = "#fcd34d";
    $("#td-color-pick").value = "#fcd34d";
    $("#td-bg").value = "rgba(245, 158, 11, 0.20)";
    $("#td-border").value = "rgba(251, 191, 36, 0.62)";
    $("#td-manual").checked = true;
    $("#td-secret").checked = false;
    $("#td-active").checked = true;
    setSelectValuePreservingUnknown($("#td-min-floor"), "0");
    $("#td-min-power").value = "0";
    $("#td-req-branch").value = "";
    $("#td-req-daogui").checked = false;
    $("#td-auto-rules").hidden = true;
    updateTitleLivePreview();
  }

  function loadTitleIntoDesigner(titleId) {
    const t = state.titles.find((x) => x.id === titleId);
    if (!t) return;
    state.editingTitleId = t.id;
    state.idManuallyEdited = true;
    $("#td-mode-pill").textContent = `Đang sửa: ${t.id}`;
    $("#td-id").value = t.id;
    $("#td-id").readOnly = true;
    $("#td-name").value = t.name || "";
    $("#td-desc").value = t.desc || "";
    $("#td-rarity").value = t.rarity || "rare";
    const hexColor = /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : "#fcd34d";
    $("#td-color").value = t.color || "#fcd34d";
    $("#td-color-pick").value = hexColor;
    $("#td-bg").value = t.bg || "rgba(245, 158, 11, 0.18)";
    $("#td-border").value = t.border || "rgba(251, 191, 36, 0.55)";
    $("#td-manual").checked = Boolean(t.is_manual_only);
    $("#td-secret").checked = Boolean(t.secret);
    $("#td-active").checked = t.is_active !== false;
    const rawScore = Math.floor(Number(t.min_realm_score) || 0);
    const floorVal = rawScore > 0 && rawScore < 99999 ? String(rawScore) : "0";
    setSelectValuePreservingUnknown($("#td-min-floor"), floorVal, (v) => `Mốc tùy chỉnh (${v})`);
    $("#td-min-power").value = t.min_combat_power < 99999999 ? String(t.min_combat_power || 0) : "0";
    $("#td-req-branch").value = t.required_branch || "";
    $("#td-req-daogui").checked = Boolean(t.requires_dao_gui);
    $("#td-auto-rules").hidden = $("#td-manual").checked;
    updateTitleLivePreview();
    $("#adm-title-designer-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderTitleCatalogList() {
    const box = $("#adm-title-catalog-list");
    const cntEl = $("#adm-title-catalog-count");
    if (cntEl) cntEl.textContent = String(state.titles.length);
    if (!box) return;

    const q = normText($("#adm-title-search")?.value || "");
    const list = state.titles.filter((t) => !q || normText(`${t.name} ${t.id} ${t.desc}`).includes(q));
    if (!list.length) {
      box.innerHTML = `<div class="adm-muted">Không có danh hiệu nào khớp từ khóa.</div>`;
      return;
    }

    box.innerHTML = list.map((t) => {
      const rarLabel = (typeof TITLES_CONFIG !== "undefined" && TITLES_CONFIG.rarityLabels[t.rarity]) || t.rarity;
      const safeColor = sanitizeCssColor(t.color, "#fcd34d", false);
      const safeBg = sanitizeCssColor(t.bg, "rgba(245, 158, 11, 0.18)", true);
      const safeBorder = sanitizeCssColor(t.border, "rgba(251, 191, 36, 0.55)", false);
      const pills = [
        `<span class="adm-pill">${esc(rarLabel)}</span>`,
        t.is_manual_only
          ? `<span class="adm-pill adm-pill-cyan">Thủ công / Giftcode</span>`
          : `<span class="adm-pill adm-pill-green">Tự mở khóa</span>`
      ];
      if (t.secret) pills.push(`<span class="adm-pill adm-pill-purple">Ẩn (Secret)</span>`);
      if (t.is_active === false) pills.push(`<span class="adm-pill adm-pill-red">Đang ẩn</span>`);
      return `
        <div class="adm-item" style="cursor:default">
          <div class="adm-item-top">
            <span class="adm-live-badge" style="color:${esc(safeColor)};background:${esc(safeBg)};border-color:${esc(safeBorder)}">[${esc(t.name)}]</span>
            <div>${pills.join(" ")}</div>
          </div>
          <div class="adm-item-sub">${esc(t.desc || "Chưa có mô tả.")}</div>
          <div class="adm-item-sub">Mã: <code>${esc(t.id)}</code>${t.inDb ? " • DB" : " • Mặc định (chưa lưu DB)"}</div>
          <div class="adm-row-wrap" style="margin-top:6px;margin-bottom:0">
            <button type="button" class="adm-btn adm-btn-sm adm-btn-gold" data-td-edit="${esc(t.id)}">✎ Sửa</button>
            <button type="button" class="adm-btn adm-btn-sm" data-td-pick="${esc(t.id)}">Chọn để Cấp</button>
            ${t.inDb ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-td-delete="${esc(t.id)}">Xóa / Ẩn</button>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  async function loadRedeemCodes() {
    state.codes = (await rpc("admin_list_redeem_codes")) || [];
    renderRedeemCodes();
  }

  async function loadAuditLogs() {
    state.audits = (await rpc("admin_get_audit_logs", { p_limit: 50 })) || [];
    renderAuditLogs();
  }

  // =========================================================================
  // 5. VISUAL SAVE EDITOR LOGIC (Safe Merge Builder)
  // =========================================================================
  function hydrateVisualEditor(sd) {
    const branchId = sd.branchId || "luyen-khi";
    $("#ed-branch").value = Catalog.branches.some((b) => b.id === branchId) ? branchId : "luyen-khi";
    populateRealmSelect($("#ed-branch").value, sd.realmIndex || 0);
    $("#ed-dead").value = sd.isDead ? "1" : "0";

    const rootName = sd.root?.name || "";
    $("#ed-root-name").value = Catalog.roots.some((r) => r.name === rootName) ? rootName : "";
    const rootRank = Number(sd.root?.rank) || 1;
    $("#ed-root-rank").value = String(Math.max(1, Math.min(9, rootRank)));

    $("#ed-kimdan").value = sd.kimDanGrade || "";
    $("#ed-nguyenanh").value = sd.nguyenAnhChoice || "";
    $("#ed-hp").value = String(Math.floor(Number(sd.hp ?? 100)));
    $("#ed-sanity").value = String(Math.floor(Number(sd.sanity ?? 100)));
    $("#ed-xp").value = String(Math.floor(Number(sd.xp ?? 0)));
    $("#ed-free-pts").value = String(Math.floor(Number(sd.freeAttrPoints ?? 0)));
    $("#ed-ghost").value = String(Math.floor(Number(sd.ghostTaint ?? 0)));
    $("#ed-mut").value = String(Math.floor(Number(sd.mutTaint ?? 0)));
    $("#ed-chankhi-bonus").value = String(Math.floor(Number(sd.chanKhiMaxBonus ?? 0)));
    $("#ed-linh-thach").value = String(Math.floor(Number(sd.linhThach ?? 0)));

    setSelectValuePreservingUnknown($("#ed-eq-weapon"), sd.equipped?.weapon || "");
    setSelectValuePreservingUnknown($("#ed-eq-artifact"), sd.equipped?.artifact || "");

    const attrs = sd.attrs || {};
    document.querySelectorAll("[data-ed-attr]").forEach((inp) => {
      const k = inp.dataset.edAttr;
      inp.value = String(Math.floor(Number(attrs[k] ?? (k === "khiHuyet" || k === "minhTam" ? 100 : 10))));
    });

    state.editInventory = Array.isArray(sd.inventory) ? [...sd.inventory] : [];
    renderEditInventoryChips();
  }

  function renderEditInventoryChips() {
    const box = $("#ed-inv-chips");
    const cntEl = $("#ed-inv-count");
    if (cntEl) cntEl.textContent = String(state.editInventory.length);
    if (!box) return;

    const filterQ = normText($("#ed-inv-filter")?.value || "");
    const groups = groupInventoryCounts(state.editInventory).filter((g) => {
      if (!filterQ) return true;
      const label = g.meta ? `${g.meta.name} ${g.meta.rarity} ${g.id}` : g.id;
      return normText(label).includes(filterQ);
    });

    if (!groups.length) {
      box.innerHTML = `<div class="adm-muted">${state.editInventory.length ? "Không có món nào khớp bộ lọc." : "Kho đồ đang trống."}</div>`;
      return;
    }

    box.innerHTML = groups.map((g) => {
      const cls = g.meta ? g.meta.band : "is-unknown";
      const name = g.meta ? g.meta.name : `[ID lạ: ${g.id}]`;
      return `
        <span class="adm-inv-chip ${cls}" title="${esc(g.id)}">
          <span>${esc(name)}</span>
          ${g.count > 1 ? `<span class="adm-inv-chip-qty">×${g.count}</span>` : ""}
          ${g.count > 1 ? `<button type="button" class="adm-chip-x" data-inv-dec="${esc(g.id)}" title="Bớt 1">−1</button>` : ""}
          <button type="button" class="adm-chip-x" data-inv-del="${esc(g.id)}" title="Xóa khỏi kho">✕</button>
        </span>
      `;
    }).join("");
  }

  function buildPatchFromVisualForm() {
    const curSd = (state.selectedDetail?.save?.save_data) || {};
    const branchId = $("#ed-branch").value || "luyen-khi";
    const realmIndex = Math.max(0, Math.min(80, Math.floor(Number($("#ed-realm").value) || 0)));
    const isDead = $("#ed-dead").value === "1";

    const rootName = $("#ed-root-name").value;
    const rootRank = Math.max(1, Math.min(9, Math.floor(Number($("#ed-root-rank").value) || 1)));
    let rootObj = null;
    if (rootName) {
      const rDef = Catalog.roots.find((r) => r.name === rootName);
      const qDef = Catalog.rootQualities.find((q) => q.rank === rootRank) || { name: "Hạ phẩm", xpMult: 0.85 };
      rootObj = {
        name: rootName,
        category: rDef ? rDef.category : "Ngũ Hành",
        quality: qDef.name,
        rank: rootRank,
        xpMult: qDef.xpMult
      };
    }

    const attrs = { ...(curSd.attrs || {}) };
    const attrMax = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
    document.querySelectorAll("[data-ed-attr]").forEach((inp) => {
      const k = inp.dataset.edAttr;
      attrs[k] = Math.max(0, Math.min(attrMax, Math.floor(Number(inp.value) || 0)));
    });

    const hp = Math.max(0, Math.floor(Number($("#ed-hp").value) || 0));
    const sanity = Math.max(0, Math.floor(Number($("#ed-sanity").value) || 0));
    const maxHp = Math.max(Number(curSd.maxHp || 100), attrs.khiHuyet || 100, hp);
    const maxSanity = Math.max(Number(curSd.maxSanity || 100), attrs.minhTam || 100, sanity);

    const equipped = {
      ...(curSd.equipped && typeof curSd.equipped === "object" ? curSd.equipped : {}),
      weapon: $("#ed-eq-weapon").value || null,
      artifact: $("#ed-eq-artifact").value || null
    };

    return {
      started: true,
      branchId,
      realmIndex,
      isDead,
      deathReason: isDead ? (curSd.deathReason || "Admin đánh dấu tọa hóa") : "",
      hasRolledRoot: Boolean(rootObj),
      root: rootObj,
      kimDanGrade: $("#ed-kimdan").value || null,
      nguyenAnhChoice: $("#ed-nguyenanh").value || null,
      hp: isDead ? 0 : hp,
      maxHp,
      sanity,
      maxSanity,
      xp: Math.max(0, Math.floor(Number($("#ed-xp").value) || 0)),
      freeAttrPoints: Math.max(0, Math.floor(Number($("#ed-free-pts").value) || 0)),
      ghostTaint: Math.max(0, Math.min(100, Math.floor(Number($("#ed-ghost").value) || 0))),
      mutTaint: Math.max(0, Math.min(100, Math.floor(Number($("#ed-mut").value) || 0))),
      chanKhiMaxBonus: Math.max(0, Math.floor(Number($("#ed-chankhi-bonus").value) || 0)),
      linhThach: Math.max(0, Math.floor(Number($("#ed-linh-thach").value) || 0)),
      attrs,
      equipped,
      inventory: [...state.editInventory]
    };
  }

  function applyTestScenarioToForm(key) {
    const curSd = (state.selectedDetail?.save?.save_data) || {};
    const curBranch = $("#ed-branch").value || curSd.branchId || "luyen-khi";

    if (key === "ready-lk") {
      $("#ed-branch").value = "luyen-khi";
      populateRealmSelect("luyen-khi", 8); // Phàm Thai Thượng Cửu Phẩm
      const r = Catalog.realmsOf("luyen-khi")[8];
      $("#ed-dead").value = "0";
      $("#ed-xp").value = String(r ? r.xpReq : 500);
      $("#ed-root-name").value = "Lôi Linh Căn";
      $("#ed-root-rank").value = "7";
      $("#ed-kimdan").value = "";
      $("#ed-nguyenanh").value = "";
      $("#ed-ghost").value = "0";
      $("#ed-mut").value = "0";
      toast("Đã nạp kịch bản: Sẵn Sàng Đột Phá Luyện Khí. Bấm Lưu để áp dụng!");
    } else if (key === "ready-kimdan") {
      $("#ed-branch").value = "luyen-khi";
      populateRealmSelect("luyen-khi", 26); // Trúc Cơ Thượng Cửu Phẩm
      const r = Catalog.realmsOf("luyen-khi")[26];
      $("#ed-dead").value = "0";
      $("#ed-xp").value = String(r ? r.xpReq : 1200);
      $("#ed-root-name").value = "Lôi Linh Căn";
      $("#ed-root-rank").value = "7"; // Tiên phẩm
      $("#ed-kimdan").value = "";
      $("#ed-free-pts").value = "60";
      const setAttr = (k, v) => { const el = $(`[data-ed-attr="${k}"]`); if (el) el.value = String(v); };
      setAttr("canCot", 80);
      setAttr("mayMan", 70);
      setAttr("khiHuyet", 260);
      $("#ed-hp").value = "260";
      $("#ed-sanity").value = "160";
      state.editInventory = appendInventoryPreservingStacks(
        state.editInventory,
        [...KIM_DAN_MATS, "cau-loi-phu", "thanh-tam-dan"],
        KIM_DAN_MATS
      );
      renderEditInventoryChips();
      toast("Đã nạp kịch bản: Sẵn Sàng Kết 6 Phẩm Kim Đan (đủ 8 NL + chỉ số). Bấm Lưu!");
    } else if (key === "daogui-na") {
      $("#ed-branch").value = "luyen-khi";
      populateRealmSelect("luyen-khi", 36); // Nguyên Anh Hạ Nhất Phẩm
      $("#ed-dead").value = "0";
      $("#ed-root-name").value = "Ô Nhiễm Linh Căn";
      $("#ed-root-rank").value = "7";
      $("#ed-kimdan").value = "me-vong";
      $("#ed-nguyenanh").value = "absorb";
      $("#ed-mut").value = "55";
      $("#ed-ghost").value = "35";
      setSelectValuePreservingUnknown($("#ed-eq-weapon"), "vk-tam-to-xuong-song-kiem");
      setSelectValuePreservingUnknown($("#ed-eq-artifact"), "pb-dai-thien-luc-dao-quy");
      state.editInventory = appendInventoryPreservingStacks(
        state.editInventory,
        [
          "pb-mat-na-dong-tien-tam-truc-loa",
          "vp-huyet-hoan", "vp-huyet-hoan",
          "dai-duong-tang-dan", "dai-duong-tang-dan", "thanh-tam-dan"
        ],
        ["pb-mat-na-dong-tien-tam-truc-loa"]
      );
      renderEditInventoryChips();
      toast("Đã nạp kịch bản: Đạo Quỷ Nguyên Anh (đủ 3 bảo vật + Huyết Thiềm Hoàn). Bấm Lưu!");
    } else if (key === "boss-t8") {
      populateRealmSelect(curBranch, 63); // Tầng 8 Hạ Nhất Phẩm
      $("#ed-dead").value = "0";
      const wPick = Catalog.weapons.find((w) => w.branchOnly === curBranch) || Catalog.weapons[0];
      const aPick = Catalog.artifacts.find((a) => a.branchOnly === curBranch) || Catalog.artifacts[0];
      if (wPick) setSelectValuePreservingUnknown($("#ed-eq-weapon"), wPick.id);
      if (aPick) setSelectValuePreservingUnknown($("#ed-eq-artifact"), aPick.id);
      document.querySelectorAll("[data-ed-attr]").forEach((inp) => {
        const k = inp.dataset.edAttr;
        inp.value = (k === "khiHuyet" || k === "minhTam") ? "450" : "180";
      });
      $("#ed-hp").value = "450";
      $("#ed-sanity").value = "450";
      $("#ed-free-pts").value = "100";
      state.editInventory = appendInventoryPreservingStacks(
        state.editInventory,
        ["vp-thien-tang-huyen-tinh", "vp-cuu-menh-huyet-ngoc", "ho-than-dan", "thanh-tam-dan", "cau-loi-phu"]
      );
      renderEditInventoryChips();
      toast("Đã nạp kịch bản: Full Đồ Tầng 8 Test Boss. Bấm Lưu!");
    }
  }

  // =========================================================================
  // 6. GIFTCODE VISUAL BUILDER
  // =========================================================================
  function renderGiftcodeItemChips() {
    const box = $("#gc-items-chips");
    if (!box) return;
    const groups = groupInventoryCounts(state.gcItems);
    if (!groups.length) {
      box.innerHTML = `<div class="adm-muted">Chưa chọn vật phẩm thưởng nào.</div>`;
    } else {
      box.innerHTML = groups.map((g) => {
        const cls = g.meta ? g.meta.band : "is-unknown";
        const name = g.meta ? g.meta.name : `[ID lạ: ${g.id}]`;
        return `
          <span class="adm-inv-chip ${cls}" title="${esc(g.id)}">
            <span>${esc(name)}</span>
            ${g.count > 1 ? `<span class="adm-inv-chip-qty">×${g.count}</span>` : ""}
            ${g.count > 1 ? `<button type="button" class="adm-chip-x" data-gc-dec="${esc(g.id)}">−1</button>` : ""}
            <button type="button" class="adm-chip-x" data-gc-del="${esc(g.id)}">✕</button>
          </span>
        `;
      }).join("");
    }
    syncGiftcodePayloadJson();
  }

  function renderMailItemChips() {
    const box = $("#mail-items-chips");
    if (!box) return;
    const groups = groupInventoryCounts(state.mailItems);
    if (!groups.length) {
      box.innerHTML = `<div class="adm-muted">Chưa đính kèm vật phẩm nào.</div>`;
      return;
    }
    box.innerHTML = groups.map((g) => {
      const cls = g.meta ? g.meta.band : "is-unknown";
      const name = g.meta ? g.meta.name : `[ID lạ: ${g.id}]`;
      return `<span class="adm-inv-chip ${cls}"><span>${esc(name)}</span>${g.count > 1 ? `<span class="adm-inv-chip-qty">×${g.count}</span>` : ""}<button type="button" class="adm-chip-x" data-mail-del="${esc(g.id)}">✕</button></span>`;
    }).join("");
  }

  function syncGiftcodePayloadJson() {
    const payload = {};
    const pts = Math.max(0, Math.floor(Number($("#gc-pts")?.value) || 0));
    const xp = Math.max(0, Math.floor(Number($("#gc-xp")?.value) || 0));
    const lt = Math.max(0, Math.floor(Number($("#gc-lt")?.value) || 0));
    const tid = ($("#gc-title-reward")?.value || "").trim();
    if (pts > 0) payload.freeAttrPoints = pts;
    if (xp > 0) payload.xp = xp;
    if (lt > 0) payload.linhThach = lt;
    if (state.gcItems.length > 0) payload.items = [...state.gcItems];
    if (tid) payload.titleId = tid;
    if ($("#gc-payload")) $("#gc-payload").value = JSON.stringify(payload, null, 2);
  }

  function formatRewardSummary(payload) {
    if (!payload || typeof payload !== "object") return "Không có quà";
    const parts = [];
    const ltVal = Math.floor(Number(payload.linhThach ?? payload.linh_thach) || 0);
    if (ltVal > 0) parts.push(`💠 +${ltVal.toLocaleString("vi-VN")} Linh Thạch`);
    if (Number(payload.freeAttrPoints) > 0) parts.push(`+${payload.freeAttrPoints} Điểm TT`);
    if (Number(payload.xp) > 0) parts.push(`+${payload.xp} Tu Vi`);
    if (payload.titleId) parts.push(`Danh hiệu [${Catalog.titleName(payload.titleId)}]`);
    if (Array.isArray(payload.items) && payload.items.length) {
      const grouped = groupInventoryCounts(payload.items);
      parts.push(grouped.map((g) => `${Catalog.itemName(g.id)}${g.count > 1 ? ` ×${g.count}` : ""}`).join(", "));
    }
    return parts.length ? parts.join(" • ") : "Không có quà";
  }

  // =========================================================================
  // 7. RENDERERS
  // =========================================================================
  function renderPlayerList() {
    const box = $("#adm-player-list");
    const filtered = state.players.filter((row) => {
      const p = row.profile || {};
      if (state.playerFilter === "test") return Boolean(p.exclude_from_leaderboard);
      if (state.playerFilter === "banned") return Boolean(p.is_banned);
      if (state.playerFilter === "admin") return p.role === "admin";
      return true;
    });
    $("#adm-player-count").textContent = `${filtered.length}/${state.players.length}`;
    if (!filtered.length) {
      box.innerHTML = `<div class="adm-muted">Không có tu sĩ nào khớp bộ lọc.</div>`;
      return;
    }
    box.innerHTML = filtered.map((row) => {
      const p = row.profile || {};
      const name = p.dao_hao || p.display_name || p.username || "Vô Danh";
      const badges = [];
      if (p.role === "admin") badges.push(`<span class="adm-pill adm-pill-gold">ADMIN</span>`);
      if (p.exclude_from_leaderboard) badges.push(`<span class="adm-pill adm-pill-cyan">MIỄN BXH</span>`);
      if (p.is_banned) badges.push(`<span class="adm-pill adm-pill-red">BANNED</span>`);
      const selCls = state.selectedId === p.id ? "is-selected" : "";
      const branchTxt = row.branch_id ? Catalog.branchLabel(row.branch_id) : "Chưa nhập đạo";
      const realmTxt = row.realm_index != null ? Catalog.realmLabel(row.branch_id, row.realm_index) : "—";
      return `
        <div class="adm-item ${selCls}" data-pick-player="${esc(p.id)}">
          <div class="adm-item-top">
            <span class="adm-item-name">${esc(name)}</span>
            <div>${badges.join(" ")}</div>
          </div>
          <div class="adm-item-sub">
            <b>${esc(branchTxt)}</b> • ${esc(realmTxt)} • Rev ${esc(row.save_revision)}
          </div>
          <div class="adm-item-sub">${esc(row.root_name || "Chưa linh căn")} • <code>${esc(String(p.id).slice(0, 8))}…</code></div>
        </div>
      `;
    }).join("");
  }

  function renderInspector() {
    const det = state.selectedDetail;
    if (!det || !det.profile) {
      $("#adm-inspector-empty").hidden = false;
      $("#adm-inspector-body").hidden = true;
      $("#adm-insp-rev").textContent = "Chưa chọn";
      return;
    }
    $("#adm-inspector-empty").hidden = true;
    $("#adm-inspector-body").hidden = false;

    const p = det.profile;
    const sv = det.save || {};
    const sd = sv.save_data || sv.state || {};
    const name = p.dao_hao || p.display_name || p.username || "Vô Danh";
    const alivePill = sd.isDead
      ? `<span class="adm-pill adm-pill-red">ĐÃ TỬ VONG</span>`
      : `<span class="adm-pill adm-pill-green">ĐANG SỐNG</span>`;

    $("#adm-insp-rev").textContent = `Rev ${sv.revision || 0}`;
    $("#adm-insp-meta").innerHTML = `
      <div class="adm-item-top">
        <span><strong>${esc(name)}</strong> • <code>${esc(p.id)}</code></span>
        ${alivePill}
      </div>
      <div>Nhánh: <b>${esc(Catalog.branchLabel(sd.branchId))}</b> • Cảnh giới: <b>${esc(Catalog.realmLabel(sd.branchId, sd.realmIndex))}</b></div>
      <div>Linh căn: <b>${esc(sd.root ? `${sd.root.name} (${sd.root.quality || ""})` : "Chưa có")}</b> • Kim Đan: <b>${esc(sd.kimDanGrade || "—")}</b></div>
      <div>HP: <b>${esc(sd.hp ?? 0)}/${esc(sd.maxHp ?? 100)}</b> • Minh Tâm: <b>${esc(sd.sanity ?? 0)}/${esc(sd.maxSanity ?? 100)}</b> • Tu Vi: <b>${esc(sd.xp ?? 0)}</b> • Điểm TT: <b>${esc(sd.freeAttrPoints ?? 0)}</b> • 💠 Linh Thạch: <b>${esc(sd.linhThach ?? 0)}</b></div>
      <div>Vũ Khí: <b>${esc(sd.equipped?.weapon ? Catalog.itemName(sd.equipped.weapon) : "Trống")}</b> • Pháp Bảo: <b>${esc(sd.equipped?.artifact ? Catalog.itemName(sd.equipped.artifact) : "Trống")}</b></div>
      <div>Quỷ Hóa: <b>${esc(sd.ghostTaint ?? 0)}</b> • Dị Hóa: <b>${esc(sd.mutTaint ?? 0)}</b> • Kho: <b>${Array.isArray(sd.inventory) ? sd.inventory.length : 0} món</b></div>
    `;

    const btnTest = $("#btn-toggle-test-mode");
    btnTest.textContent = p.exclude_from_leaderboard ? "Acc Test / Miễn BXH: ĐANG BẬT" : "Acc Test / Miễn BXH: TẮT";
    btnTest.className = p.exclude_from_leaderboard ? "adm-btn adm-btn-green" : "adm-btn";

    const btnBan = $("#btn-toggle-ban");
    const isSelfAdmin = Boolean(state.admin?.user_id && p.id === state.admin.user_id);
    btnBan.textContent = p.is_banned ? "Mở Khóa Tài Khoản (Unban)" : "Khóa Tài Khoản (Ban)";
    btnBan.className = p.is_banned ? "adm-btn adm-btn-green" : "adm-btn adm-btn-danger";
    btnBan.disabled = Boolean(!p.is_banned && isSelfAdmin);
    btnBan.title = (!p.is_banned && isSelfAdmin) ? "Không thể tự khóa tài khoản Admin đang đăng nhập" : "";
    $("#adm-ban-reason").value = p.ban_reason || "";

    hydrateVisualEditor(sd);
  }

  function renderTargetTitles() {
    const box = $("#adm-target-titles");
    const det = state.selectedDetail;
    if (!box || !det) return;
    const list = Array.isArray(det.titles) ? det.titles : [];
    box.innerHTML = `<div class="adm-section-title">Danh hiệu đang sở hữu (${list.length}) — bấm ✕ để thu hồi ngay</div>` +
      (list.length
        ? `<div class="adm-title-badge-row">${list.map((t) => {
            const tid = t.title_id || t.id;
            return `<span class="adm-title-chip" title="${esc(tid)}"><span>★ ${esc(Catalog.titleName(tid))}</span><button type="button" class="adm-chip-x" data-quick-revoke="${esc(tid)}">✕</button></span>`;
          }).join("")}</div>`
        : `<div class="adm-muted">Chưa có danh hiệu nào.</div>`);
  }

  function renderRedeemCodes() {
    const box = $("#adm-code-list");
    if (!state.codes.length) {
      box.innerHTML = `<div class="adm-muted">Chưa có Giftcode nào.</div>`;
      return;
    }
    box.innerHTML = state.codes.map((c) => {
      const status = c.is_active
        ? `<span class="adm-pill adm-pill-green">ĐANG MỞ</span>`
        : `<span class="adm-pill adm-pill-red">ĐÃ ĐÓNG</span>`;
      const exp = c.expires_at ? ` • Hết hạn: ${new Date(c.expires_at).toLocaleString("vi-VN")}` : " • Vĩnh viễn";
      return `
        <div class="adm-item" style="cursor:default">
          <div class="adm-item-top">
            <span class="adm-item-name"><code>${esc(c.code)}</code> — ${esc(c.title)}</span>
            ${status}
          </div>
          <div class="adm-item-sub">Đã nhận: <b>${c.used_count} / ${c.max_uses}</b>${esc(exp)}</div>
          <div class="adm-item-sub">Quà: <b>${esc(formatRewardSummary(c.reward_payload))}</b></div>
          <div class="adm-row-wrap" style="margin-top:8px;margin-bottom:0">
            <button type="button" class="adm-btn adm-btn-sm adm-btn-gold" data-copy-code="${esc(c.code)}">Copy Mã</button>
            <button type="button" class="adm-btn adm-btn-sm ${c.is_active ? "adm-btn-danger" : "adm-btn-green"}" data-toggle-code="${esc(c.code)}" data-next-active="${c.is_active ? "0" : "1"}">${c.is_active ? "Đóng Mã" : "Mở Lại"}</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderAuditLogs() {
    const box = $("#adm-audit-list");
    const filtered = state.audits.filter((a) => {
      const act = String(a.action || "").toLowerCase();
      if (state.auditFilter === "save") return act.includes("save");
      if (state.auditFilter === "account") return act.includes("ban") || act.includes("test");
      if (state.auditFilter === "title") return act.includes("title");
      if (state.auditFilter === "code") return act.includes("code") || act.includes("redeem");
      return true;
    });
    if (!filtered.length) {
      box.innerHTML = `<div class="adm-muted">Chưa có nhật kí quản trị thuộc mục này.</div>`;
      return;
    }
    box.innerHTML = filtered.map((a) => `
      <div class="adm-item" style="cursor:default">
        <div class="adm-item-top">
          <span class="adm-item-name">${esc(a.action)}</span>
          <span class="adm-pill">${new Date(a.created_at).toLocaleString("vi-VN")}</span>
        </div>
        <div class="adm-item-sub">Target: <code>${esc(a.target_user_id || "SYSTEM")}</code></div>
        <div class="adm-item-sub"><code>${esc(JSON.stringify(a.payload))}</code></div>
      </div>
    `).join("");
  }

  // =========================================================================
  // 8. SAVE PATCH EXECUTOR & EVENTS
  // =========================================================================
  async function commitSavePatch(patchObj, mode, successMsg) {
    const targetId = state.selectedId;
    if (!targetId) return toast("Chưa chọn người chơi.");
    try {
      const res = await rpc("admin_patch_save", {
        p_target_id: targetId,
        p_patch: patchObj,
        p_mode: mode || "merge"
      });
      toast(successMsg || `Đã cập nhật Save (Rev ${res.revision}).`);
      const tasks = [loadPlayers(), loadAuditLogs()];
      if (state.selectedId === targetId) tasks.unshift(selectPlayer(targetId, false));
      await Promise.all(tasks);
    } catch (e) {
      toast("Lỗi sửa Save: " + e.message);
    }
  }

  function bindEvents() {
    // Login
    $("#adm-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showLoginError("");
      if (!state.sb && !initSupabase()) return;
      const btn = $("#btn-adm-login");
      btn.disabled = true;
      try {
        const email = $("#adm-email").value.trim();
        const password = $("#adm-password").value;
        const { error } = await state.sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const ok = await verifyAdminSession();
        if (!ok) showLoginError("Tài khoản này không có quyền Admin (profiles.role !== 'admin').");
      } catch (err) {
        showLoginError(err.message || "Đăng nhập thất bại.");
      } finally {
        btn.disabled = false;
      }
    });

    $("#btn-adm-self").addEventListener("click", async () => {
      if (!state.admin?.user_id) return;
      // Switch to tab players & select self
      state.activeTab = "players";
      document.querySelectorAll(".adm-tab").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === "players"));
      document.querySelectorAll(".adm-pane").forEach((p) => p.classList.toggle("is-active", p.id === "tab-players"));
      await selectPlayer(state.admin.user_id, true);
      toast("Đã mở hồ sơ tài khoản của bạn.");
    });

    $("#btn-adm-logout").addEventListener("click", async () => {
      if (state.sb) await state.sb.auth.signOut();
      state.admin = null;
      location.reload();
    });

    $("#btn-adm-refresh").addEventListener("click", async () => {
      await Promise.all([loadPlayers(), loadTitleCatalog(), loadRedeemCodes(), loadAuditLogs()]);
      if (state.selectedId) await selectPlayer(state.selectedId, false);
      toast("Đã làm mới dữ liệu.");
    });

    // Tabs
    document.querySelectorAll(".adm-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll(".adm-tab").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll(".adm-pane").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${state.activeTab}`));
      });
    });

    // Player Search & Filter
    $("#btn-adm-search").addEventListener("click", () => loadPlayers());
    $("#adm-search-input").addEventListener("keydown", (e) => { if (e.key === "Enter") loadPlayers(); });
    $("#adm-player-filters").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-player-filter]");
      if (!chip) return;
      state.playerFilter = chip.dataset.playerFilter || "all";
      $("#adm-player-filters").querySelectorAll(".adm-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
      renderPlayerList();
    });
    $("#adm-player-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-pick-player]");
      if (item) selectPlayer(item.dataset.pickPlayer, true);
    });

    $("#btn-copy-uuid").addEventListener("click", () => {
      if (!state.selectedId) return;
      if (navigator.clipboard) navigator.clipboard.writeText(state.selectedId).catch(() => {});
      toast("Đã copy UUID người chơi.");
    });

    // Account Toggles
    $("#btn-toggle-test-mode").addEventListener("click", async (e) => {
      if (!state.selectedDetail) return;
      const btn = e.currentTarget;
      const targetId = state.selectedId;
      const next = !Boolean(state.selectedDetail.profile.exclude_from_leaderboard);
      await withButtonLock(btn, async () => {
        try {
          await rpc("admin_set_test_mode", { p_target_id: targetId, p_exclude: next });
          toast(next ? "Đã bật Miễn BXH & xóa khỏi Thiên Bảng." : "Đã tắt chế độ Miễn BXH.");
          const tasks = [loadPlayers(), loadAuditLogs()];
          if (state.selectedId === targetId) tasks.unshift(selectPlayer(targetId, false));
          await Promise.all(tasks);
        } catch (err) { toast("Lỗi: " + err.message); }
      });
    });

    $("#btn-toggle-ban").addEventListener("click", async (e) => {
      if (!state.selectedDetail) return;
      const btn = e.currentTarget;
      const targetId = state.selectedId;
      const nextBan = !Boolean(state.selectedDetail.profile.is_banned);
      if (nextBan && targetId === state.admin?.user_id) {
        return toast("Không thể tự khóa (Ban) tài khoản Admin đang đăng nhập!");
      }
      const reason = $("#adm-ban-reason").value.trim();
      if (nextBan && !confirm("Xác nhận khóa tài khoản này và xóa khỏi BXH?")) return;
      await withButtonLock(btn, async () => {
        try {
          await rpc("admin_toggle_ban", { p_target_id: targetId, p_banned: nextBan, p_reason: reason || null });
          toast(nextBan ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
          const tasks = [loadPlayers(), loadAuditLogs()];
          if (state.selectedId === targetId) tasks.unshift(selectPlayer(targetId, false));
          await Promise.all(tasks);
        } catch (err) { toast("Lỗi: " + err.message); }
      });
      if (state.selectedDetail?.profile) {
        btn.disabled = Boolean(!state.selectedDetail.profile.is_banned && state.selectedDetail.profile.id === state.admin?.user_id);
      }
    });

    // 1-Click Quick Apply Actions
    document.querySelectorAll("[data-quick-apply]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!state.selectedId) return toast("Chưa chọn người chơi.");
        const curSd = (state.selectedDetail?.save?.save_data) || {};
        const key = btn.dataset.quickApply;
        await withButtonLock(btn, async () => {
          if (key === "full-hp") {
            const maxHp = Math.max(100, Number(curSd.maxHp) || 100);
            const maxSan = Math.max(100, Number(curSd.maxSanity) || 100);
            await commitSavePatch({ isDead: false, deathReason: "", hp: maxHp, sanity: maxSan }, "merge", "Đã hồi sinh & hồi full HP/Minh Tâm.");
          } else if (key === "clear-taint") {
            await commitSavePatch({ ghostTaint: 0, mutTaint: 0 }, "merge", "Đã tẩy sạch Quỷ Hóa & Dị Hóa về 0.");
          } else if (key === "attr-50") {
            const nextPts = Math.floor(Number(curSd.freeAttrPoints || 0)) + 50;
            await commitSavePatch({ freeAttrPoints: nextPts }, "merge", `Đã cộng +50 điểm thuộc tính (tổng ${nextPts}).`);
          } else if (key === "lt-5000") {
            const nextLt = Math.floor(Number(curSd.linhThach || 0)) + 5000;
            await commitSavePatch({ linhThach: nextLt }, "merge", `Đã cộng +5.000 Linh Thạch (tổng ${nextLt}).`);
          } else if (key === "kimdan-mats") {
            const curInv = Array.isArray(curSd.inventory) ? curSd.inventory : [];
            const merged = appendInventoryPreservingStacks(curInv, KIM_DAN_MATS, KIM_DAN_MATS);
            await commitSavePatch({ inventory: merged }, "merge", "Đã thêm đủ 8 Nguyên Liệu Kim Đan vào kho.");
          } else if (key === "reset-cutscene") {
            await commitSavePatch({ thangCapSeen: [], thongHuyetDone: [] }, "merge", "Đã reset cờ Cutscene & Thông Huyệt.");
          }
        });
      });
    });

    // Test Scenarios (load into visual form)
    document.querySelectorAll("[data-scenario]").forEach((btn) => {
      btn.addEventListener("click", () => applyTestScenarioToForm(btn.dataset.scenario));
    });

    // Visual Form Controls
    $("#ed-branch").addEventListener("change", () => {
      populateRealmSelect($("#ed-branch").value, Number($("#ed-realm").value) || 0);
    });
    $("#btn-ed-full-xp").addEventListener("click", () => {
      const realms = Catalog.realmsOf($("#ed-branch").value);
      const idx = Math.max(0, Math.min(realms.length - 1, Math.floor(Number($("#ed-realm").value) || 0)));
      const r = realms[idx];
      if (r) {
        $("#ed-xp").value = String(r.xpReq);
        toast(`Đã điền đủ ${r.xpReq} Tu Vi cho ${r.name}.`);
      }
    });

    // Visual Inventory Picker (Tab 1)
    $("#ed-item-cat").addEventListener("change", () => refreshItemPicker("#ed-item-cat", "#ed-item-search", "#ed-item-select"));
    $("#ed-item-search").addEventListener("input", () => refreshItemPicker("#ed-item-cat", "#ed-item-search", "#ed-item-select"));
    $("#ed-inv-filter").addEventListener("input", () => renderEditInventoryChips());

    $("#btn-ed-item-add").addEventListener("click", () => {
      const id = $("#ed-item-select").value;
      if (!id) return toast("Chưa chọn vật phẩm.");
      const qty = Math.max(1, Math.min(99, Math.floor(Number($("#ed-item-qty").value) || 1)));
      for (let i = 0; i < qty; i++) state.editInventory.push(id);
      renderEditInventoryChips();
      toast(`Đã thêm ${Catalog.itemName(id)} ×${qty} vào kho (bấm Lưu để ghi Cloud).`);
    });

    $("#ed-inv-chips").addEventListener("click", (e) => {
      const decBtn = e.target.closest("[data-inv-dec]");
      if (decBtn) {
        const idx = state.editInventory.lastIndexOf(decBtn.dataset.invDec);
        if (idx >= 0) state.editInventory.splice(idx, 1);
        renderEditInventoryChips();
        return;
      }
      const delBtn = e.target.closest("[data-inv-del]");
      if (delBtn) {
        const target = delBtn.dataset.invDel;
        state.editInventory = state.editInventory.filter((id) => id !== target);
        renderEditInventoryChips();
      }
    });

    $("#btn-ed-inv-clean").addEventListener("click", () => {
      const before = state.editInventory.length;
      state.editInventory = state.editInventory.filter((id) => Catalog.itemMap.has(id));
      const removed = before - state.editInventory.length;
      renderEditInventoryChips();
      toast(removed > 0 ? `Đã dọn ${removed} vật phẩm lỗi không tồn tại.` : "Kho đồ sạch, không có ID lỗi.");
    });

    $("#btn-ed-inv-clear").addEventListener("click", () => {
      if (!state.editInventory.length) return;
      if (!confirm("Xóa sạch toàn bộ vật phẩm trong kho (nhớ bấm Lưu để xác nhận)?")) return;
      state.editInventory = [];
      renderEditInventoryChips();
      toast("Đã dọn trống kho trong Form (bấm Lưu để ghi Cloud).");
    });

    // Direct Mail Compensation Controls
    $("#mail-item-cat").addEventListener("change", () => refreshItemPicker("#mail-item-cat", "#mail-item-search", "#mail-item-select"));
    $("#mail-item-search").addEventListener("input", () => refreshItemPicker("#mail-item-cat", "#mail-item-search", "#mail-item-select"));
    $("#btn-mail-item-add").addEventListener("click", () => {
      const id = $("#mail-item-select").value;
      if (!id) return toast("Chưa chọn vật phẩm.");
      const qty = Math.max(1, Math.min(20, Math.floor(Number($("#mail-item-qty").value) || 1)));
      for (let i = 0; i < qty; i++) state.mailItems.push(id);
      renderMailItemChips();
    });
    $("#mail-items-chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mail-del]");
      if (!btn) return;
      state.mailItems = state.mailItems.filter((id) => id !== btn.dataset.mailDel);
      renderMailItemChips();
    });
    $("#btn-send-direct-mail").addEventListener("click", async () => {
      if (!state.selectedId) return toast("Chưa chọn người chơi.");
      const lt = Math.max(0, Math.floor(Number($("#mail-lt").value) || 0));
      if (lt === 0 && state.mailItems.length === 0) return toast("Cần đính kèm Linh Thạch hoặc ít nhất 1 vật phẩm.");
      const btn = $("#btn-send-direct-mail");
      btn.disabled = true;
      try {
        await rpc("admin_send_mail", {
          p_target_id: state.selectedId,
          p_title: $("#mail-title").value.trim(),
          p_body: $("#mail-body").value.trim(),
          p_linh_thach: lt,
          p_items: [...state.mailItems]
        });
        toast("Đã gửi quà vào Hòm Thư người chơi thành công!");
        state.mailItems = [];
        renderMailItemChips();
        await loadAuditLogs();
      } catch (err) {
        toast("Lỗi gửi Hòm Thư: " + err.message);
      } finally {
        btn.disabled = false;
      }
    });

    // Save Visual Form
    $("#btn-ed-save-visual").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      await withButtonLock(btn, async () => {
        const patch = buildPatchFromVisualForm();
        await commitSavePatch(patch, "merge", "Đã lưu toàn bộ chỉnh sửa nhân vật lên Cloud!");
      });
    });
    $("#btn-ed-reset-form").addEventListener("click", () => {
      if (!state.selectedDetail) return;
      hydrateVisualEditor(state.selectedDetail.save?.save_data || {});
      toast("Đã hoàn tác Form về bản Save hiện tại.");
    });

    // Advanced JSON Controls
    $("#btn-preview-visual-json").addEventListener("click", () => {
      $("#adm-save-patch").value = JSON.stringify(buildPatchFromVisualForm(), null, 2);
      toast("Đã xuất JSON từ Form trực quan.");
    });
    $("#btn-load-full-save").addEventListener("click", () => {
      if (!state.selectedDetail?.save) return toast("Người chơi chưa có Save.");
      $("#adm-save-patch").value = JSON.stringify(state.selectedDetail.save.save_data || {}, null, 2);
    });
    async function applyRawJson(mode, btn) {
      let parsed;
      try { parsed = JSON.parse($("#adm-save-patch").value); }
      catch (e) { return toast("JSON không hợp lệ: " + e.message); }
      if (mode === "replace" && !confirm("Ghi đè TOÀN BỘ Save của người chơi này?")) return;
      await withButtonLock(btn, async () => {
        await commitSavePatch(parsed, mode);
      });
    }
    $("#btn-apply-merge").addEventListener("click", (e) => applyRawJson("merge", e.currentTarget));
    $("#btn-apply-replace").addEventListener("click", (e) => applyRawJson("replace", e.currentTarget));

    // Titles Tab
    function getTargetTitleArgs() {
      const targetId = $("#adm-title-target").value.trim();
      const titleId = ($("#adm-title-custom").value.trim() || $("#adm-title-select").value.trim());
      return { targetId, titleId };
    }
    $("#btn-grant-title").addEventListener("click", async (e) => {
      const { targetId, titleId } = getTargetTitleArgs();
      if (!targetId || !titleId) return toast("Cần chọn người chơi và danh hiệu.");
      await withButtonLock(e.currentTarget, async () => {
        try {
          await rpc("admin_grant_title", { p_target_id: targetId, p_title_id: titleId, p_note: $("#adm-title-note").value.trim() });
          toast(`Đã cấp danh hiệu [${Catalog.titleName(titleId)}].`);
          if (state.selectedId === targetId) await selectPlayer(targetId, false);
          await loadAuditLogs();
        } catch (err) { toast("Lỗi cấp danh hiệu: " + err.message); }
      });
    });
    $("#btn-revoke-title").addEventListener("click", async (e) => {
      const { targetId, titleId } = getTargetTitleArgs();
      if (!targetId || !titleId) return toast("Cần chọn người chơi và danh hiệu.");
      await withButtonLock(e.currentTarget, async () => {
        try {
          await rpc("admin_revoke_title", { p_target_id: targetId, p_title_id: titleId });
          toast(`Đã thu hồi danh hiệu [${Catalog.titleName(titleId)}].`);
          if (state.selectedId === targetId) await selectPlayer(targetId, false);
          await loadAuditLogs();
        } catch (err) { toast("Lỗi thu hồi: " + err.message); }
      });
    });
    // 1-click revoke right on title chip
    $("#adm-target-titles").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-quick-revoke]");
      if (!btn || !state.selectedId) return;
      const targetId = state.selectedId;
      const tid = btn.dataset.quickRevoke;
      if (!confirm(`Thu hồi danh hiệu [${Catalog.titleName(tid)}]?`)) return;
      await withButtonLock(btn, async () => {
        try {
          await rpc("admin_revoke_title", { p_target_id: targetId, p_title_id: tid });
          toast(`Đã thu hồi [${Catalog.titleName(tid)}].`);
          if (state.selectedId === targetId) await selectPlayer(targetId, false);
          await loadAuditLogs();
        } catch (err) { toast("Lỗi thu hồi: " + err.message); }
      });
    });

    // Title Designer (Create / Edit / Delete)
    $("#td-name").addEventListener("input", () => {
      if (!state.editingTitleId && !state.idManuallyEdited) {
        $("#td-id").value = slugifyTitleId($("#td-name").value);
      }
      updateTitleLivePreview();
    });
    $("#td-id").addEventListener("input", () => { state.idManuallyEdited = true; });
    $("#td-color-pick").addEventListener("input", () => {
      $("#td-color").value = $("#td-color-pick").value;
      updateTitleLivePreview();
    });
    $("#td-color").addEventListener("input", () => {
      if (/^#[0-9a-f]{6}$/i.test($("#td-color").value.trim())) {
        $("#td-color-pick").value = $("#td-color").value.trim();
      }
      updateTitleLivePreview();
    });
    $("#td-bg").addEventListener("input", updateTitleLivePreview);
    $("#td-border").addEventListener("input", updateTitleLivePreview);
    $("#td-manual").addEventListener("change", () => {
      $("#td-auto-rules").hidden = $("#td-manual").checked;
    });

    $("#td-palette-presets").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-td-palette]");
      if (!btn) return;
      const pal = TITLE_PALETTES[btn.dataset.tdPalette];
      if (!pal) return;
      $("#td-color").value = pal.color;
      $("#td-color-pick").value = pal.color;
      $("#td-bg").value = pal.bg;
      $("#td-border").value = pal.border;
      $("#td-rarity").value = pal.rarity;
      updateTitleLivePreview();
    });

    $("#btn-td-reset").addEventListener("click", () => {
      resetTitleDesignerForm();
      toast("Đã đưa Form về chế độ tạo danh hiệu mới.");
    });

    $("#adm-title-designer-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const titleId = state.editingTitleId
        ? String(state.editingTitleId).trim()
        : slugifyTitleId($("#td-id").value || $("#td-name").value);
      const name = $("#td-name").value.trim();
      if (!titleId || !name) return toast("Cần nhập Tên và Mã danh hiệu.");
      const manualOnly = $("#td-manual").checked;
      const btn = $("#btn-td-save");
      await withButtonLock(btn, async () => {
        try {
          const res = await rpc("admin_upsert_title", {
            p_title_id: titleId,
            p_name: name,
            p_description: $("#td-desc").value.trim(),
            p_rarity: $("#td-rarity").value,
            p_color: $("#td-color").value.trim(),
            p_bg: $("#td-bg").value.trim(),
            p_border: $("#td-border").value.trim(),
            p_is_secret: $("#td-secret").checked,
            p_is_manual_only: manualOnly,
            p_is_active: $("#td-active").checked,
            p_min_realm_score: manualOnly ? 999999 : (Number($("#td-min-floor").value) || 0),
            p_min_combat_power: manualOnly ? 999999999 : (Number($("#td-min-power").value) || 0),
            p_required_branch: manualOnly ? null : ($("#td-req-branch").value || null),
            p_requires_dao_gui: manualOnly ? false : $("#td-req-daogui").checked
          });
          toast(`Đã lưu danh hiệu [${res.name || name}] (${res.id || titleId})!`);
          resetTitleDesignerForm();
          await Promise.all([loadTitleCatalog(), loadAuditLogs()]);
        } catch (err) {
          toast("Lỗi lưu danh hiệu: " + err.message);
        }
      });
    });

    $("#adm-title-search").addEventListener("input", () => renderTitleCatalogList());
    $("#btn-reload-titles").addEventListener("click", () => loadTitleCatalog());
    $("#adm-title-catalog-list").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-td-edit]");
      if (editBtn) {
        loadTitleIntoDesigner(editBtn.dataset.tdEdit);
        return;
      }
      const pickBtn = e.target.closest("[data-td-pick]");
      if (pickBtn) {
        const tid = pickBtn.dataset.tdPick;
        $("#adm-title-select").value = tid;
        $("#adm-title-custom").value = "";
        toast(`Đã chọn [${Catalog.titleName(tid)}] để cấp.`);
        return;
      }
      const delBtn = e.target.closest("[data-td-delete]");
      if (delBtn) {
        const tid = delBtn.dataset.tdDelete;
        if (!confirm(`Xóa / ẩn danh hiệu [${Catalog.titleName(tid)}]? (Nếu đã có người sở hữu sẽ chuyển sang Ẩn)`)) return;
        await withButtonLock(delBtn, async () => {
          try {
            const res = await rpc("admin_delete_title", { p_title_id: tid });
            toast(res.mode === "hidden" ? "Đã ẩn danh hiệu (do đã có người sở hữu)." : "Đã xóa danh hiệu khỏi hệ thống.");
            if (state.editingTitleId === tid) resetTitleDesignerForm();
            await Promise.all([loadTitleCatalog(), loadAuditLogs()]);
          } catch (err) {
            toast("Lỗi xóa/ẩn: " + err.message);
          }
        });
      }
    });

    // Giftcode Visual Builder
    $("#gc-item-cat").addEventListener("change", () => refreshItemPicker("#gc-item-cat", "#gc-item-search", "#gc-item-select"));
    $("#gc-item-search").addEventListener("input", () => refreshItemPicker("#gc-item-cat", "#gc-item-search", "#gc-item-select"));
    $("#gc-pts").addEventListener("input", syncGiftcodePayloadJson);
    $("#gc-xp").addEventListener("input", syncGiftcodePayloadJson);
    $("#gc-lt").addEventListener("input", syncGiftcodePayloadJson);
    $("#gc-title-reward").addEventListener("change", syncGiftcodePayloadJson);

    $("#btn-gc-item-add").addEventListener("click", () => {
      const id = $("#gc-item-select").value;
      if (!id) return toast("Chưa chọn vật phẩm thưởng.");
      const qty = Math.max(1, Math.min(50, Math.floor(Number($("#gc-item-qty").value) || 1)));
      for (let i = 0; i < qty; i++) state.gcItems.push(id);
      renderGiftcodeItemChips();
    });

    $("#gc-items-chips").addEventListener("click", (e) => {
      const decBtn = e.target.closest("[data-gc-dec]");
      if (decBtn) {
        const idx = state.gcItems.lastIndexOf(decBtn.dataset.gcDec);
        if (idx >= 0) state.gcItems.splice(idx, 1);
        renderGiftcodeItemChips();
        return;
      }
      const delBtn = e.target.closest("[data-gc-del]");
      if (delBtn) {
        state.gcItems = state.gcItems.filter((id) => id !== delBtn.dataset.gcDel);
        renderGiftcodeItemChips();
      }
    });

    document.querySelectorAll("[data-gc-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = GIFTCODE_PRESETS[btn.dataset.gcPreset];
        if (!p) return;
        $("#gc-code").value = p.code;
        $("#gc-title").value = p.title;
        $("#gc-desc").value = p.desc;
        $("#gc-pts").value = String(p.pts || 0);
        $("#gc-xp").value = String(p.xp || 0);
        $("#gc-lt").value = String(p.lt || 0);
        $("#gc-title-reward").value = p.titleId || "";
        state.gcItems = [...(p.items || [])];
        renderGiftcodeItemChips();
      });
    });

    $("#adm-code-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const normalizedCode = $("#gc-code").value.trim().toUpperCase();
      if (!normalizedCode) return toast("Vui lòng nhập mã Giftcode.");
      $("#gc-code").value = normalizedCode;
      let payload;
      try { payload = JSON.parse($("#gc-payload").value || "{}"); }
      catch (err) { return toast("Reward Payload JSON lỗi: " + err.message); }
      const expRaw = $("#gc-expires").value;
      const expiresAt = expRaw ? new Date(expRaw).toISOString() : null;
      const submitBtn = e.currentTarget.querySelector('button[type="submit"]');
      await withButtonLock(submitBtn, async () => {
        try {
          const res = await rpc("admin_create_redeem_code", {
            p_code: normalizedCode,
            p_title: $("#gc-title").value,
            p_description: $("#gc-desc").value,
            p_reward_payload: payload,
            p_max_uses: Number($("#gc-max").value) || 100,
            p_expires_at: expiresAt
          });
          toast(`Đã phát hành Giftcode: ${res.code}`);
          await Promise.all([loadRedeemCodes(), loadAuditLogs()]);
        } catch (err) { toast("Lỗi tạo Giftcode: " + err.message); }
      });
    });

    $("#adm-code-list").addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        const code = copyBtn.dataset.copyCode;
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
        toast(`Đã copy mã: ${code}`);
        return;
      }
      const togBtn = e.target.closest("[data-toggle-code]");
      if (togBtn) {
        await withButtonLock(togBtn, async () => {
          try {
            await rpc("admin_toggle_redeem_code", {
              p_code: togBtn.dataset.toggleCode,
              p_active: togBtn.dataset.nextActive === "1"
            });
            toast("Đã cập nhật trạng thái Giftcode.");
            await Promise.all([loadRedeemCodes(), loadAuditLogs()]);
          } catch (err) { toast("Lỗi: " + err.message); }
        });
      }
    });

    // Audit filters
    $("#adm-audit-filters").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-audit-filter]");
      if (!chip) return;
      state.auditFilter = chip.dataset.auditFilter || "all";
      $("#adm-audit-filters").querySelectorAll(".adm-chip").forEach((c) => c.classList.toggle("is-active", c === chip));
      renderAuditLogs();
    });

    $("#btn-reload-codes").addEventListener("click", () => loadRedeemCodes());
    $("#btn-reload-audit").addEventListener("click", () => loadAuditLogs());

    // Tab 5: Cutscene Studio events
    const csTab = $("#tab-cutscenes");
    if (csTab) {
      csTab.addEventListener("click", (e) => {
        const playBtn = e.target.closest("[data-cs-play]");
        if (playBtn) {
          playAdminCutscene(playBtn.dataset.csPlay);
          return;
        }
        const pickBtn = e.target.closest("[data-cs-pick]");
        if (pickBtn) {
          state.csPickingKey = pickBtn.dataset.csPick;
          const fileInp = $("#cs-local-file");
          if (fileInp) {
            fileInp.value = "";
            fileInp.click();
          }
          return;
        }
        const clrBtn = e.target.closest("[data-cs-clear-one]");
        if (clrBtn) {
          clearLocalCutsceneUrls(clrBtn.dataset.csClearOne);
        }
      });
    }

    $("#cs-local-file")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      const key = state.csPickingKey;
      state.csPickingKey = null;
      if (!file || !key) return;
      if (state.csLocalUrls[key]?.url) {
        try { URL.revokeObjectURL(state.csLocalUrls[key].url); } catch (_) {}
      }
      const blobUrl = URL.createObjectURL(file);
      state.csLocalUrls[key] = { url: blobUrl, fileName: file.name };
      renderCutsceneStudio();
      toast(`Đã gắn MP4 tạm [${file.name}] cho "${key}" — phát thử ngay!`);
      playAdminCutscene(key);
    });

    $("#btn-cs-scan")?.addEventListener("click", () => scanCutsceneServerAssets());
    $("#btn-cs-clear-local")?.addEventListener("click", () => clearLocalCutsceneUrls());

    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (typeof THANG_CAP_FX !== "undefined" && typeof THANG_CAP_FX.isPlaying === "function" && THANG_CAP_FX.isPlaying()) {
        THANG_CAP_FX.stop();
      }
      if (typeof THANG_CAP_HYBRID !== "undefined" && typeof THANG_CAP_HYBRID.stop === "function") {
        if (typeof THANG_CAP_HYBRID.isPlaying !== "function" || THANG_CAP_HYBRID.isPlaying()) {
          THANG_CAP_HYBRID.stop();
        }
      }
    });
    window.addEventListener("beforeunload", () => {
      Object.values(state.csLocalUrls).forEach((entry) => {
        if (entry && entry.url) { try { URL.revokeObjectURL(entry.url); } catch (_) {} }
      });
    });
  }

  // =========================================================================
  // 8. CUTSCENE STUDIO (TAB 5 — HYBRID & LEGACY PREVIEW + SERVER SCAN + LOCAL MP4)
  // =========================================================================
  function getHybridSceneCfg(key) {
    if (typeof THANG_CAP_HYBRID === "undefined" || !THANG_CAP_HYBRID.SCENES) return null;
    return THANG_CAP_HYBRID.SCENES[key] || null;
  }

  function populateCutscenePickers() {
    const sel = $("#cs-elem");
    if (!sel) return;
    const elems = (typeof THANG_CAP_HYBRID !== "undefined" && Array.isArray(THANG_CAP_HYBRID.ELEMENTS))
      ? THANG_CAP_HYBRID.ELEMENTS
      : [{ id: "nguyen-ban", name: "Nguyên Bản" }];
    sel.innerHTML = elems.map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("");
  }

  function buildCutsceneCardHtml(item) {
    const isHybrid = item.mode === "hybrid";
    const sc = isHybrid ? getHybridSceneCfg(item.key) : null;
    const st = state.csServerStatus[item.key] || null;
    const localObj = state.csLocalUrls[item.key] || null;
    const cls = item.daoQuy ? "is-dq" : (!isHybrid ? "is-legacy" : "");
    const floorTag = isHybrid ? `Tầng ${item.floor}` : "T2–T9";

    let badges = "";
    if (!isHybrid) {
      badges = `<span class="adm-cs-badge">Canvas Gemini</span>`;
    } else if (!sc) {
      badges = `<span class="adm-cs-badge is-fb">Chưa nạp module</span>`;
    } else {
      if (localObj) {
        badges += `<span class="adm-cs-badge is-local" title="${esc(localObj.fileName)}">📂 MP4 Tạm: ${esc(localObj.fileName.slice(0, 20))}</span>`;
      } else if (!sc.videoUrl) {
        badges += `<span class="adm-cs-badge is-fb">◐ Không dùng MP4</span>`;
      } else if (st && st.mp4 === true) {
        badges += `<span class="adm-cs-badge is-ok">✓ Có MP4 Server</span>`;
      } else if (st && st.mp4 === false) {
        badges += `<span class="adm-cs-badge is-fb">◐ Thiếu MP4 (Fallback)</span>`;
      } else {
        badges += `<span class="adm-cs-badge">Chưa quét MP4</span>`;
      }

      if (st && st.art === true) {
        badges += `<span class="adm-cs-badge is-ok">✓ Art 2K</span>`;
      } else if (st && st.art === false) {
        badges += `<span class="adm-cs-badge">✦ Nền Procedural</span>`;
      }
      if (item.usesGrade) {
        badges += `<span class="adm-cs-badge">★ 6 Phẩm</span>`;
      }
    }

    const pathLine = isHybrid && sc
      ? `<div class="adm-cs-path">${esc(sc.videoUrl || sc.fallbackArtUrl || "(Procedural Backdrop)")}</div>`
      : "";

    const localActions = isHybrid
      ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-cs-pick="${esc(item.key)}">📂 Thử MP4</button>` +
        (localObj ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger adm-btn-icon" data-cs-clear-one="${esc(item.key)}" title="Bỏ file MP4 tạm">✕</button>` : "")
      : "";

    return `
      <div class="adm-cs-card ${cls}">
        <div>
          <div class="adm-cs-head">
            <span class="adm-cs-floor">${floorTag}</span>
            <span class="adm-muted" style="font-size:0.72rem">${esc(item.key)}</span>
          </div>
          <div class="adm-cs-title">${esc(item.title)}</div>
          <div class="adm-cs-sub">${esc(item.sub)}</div>
          ${pathLine}
          <div class="adm-cs-badges">${badges}</div>
        </div>
        <div class="adm-cs-actions">
          <button type="button" class="adm-btn adm-btn-sm adm-btn-gold" data-cs-play="${esc(item.key)}">▶ Phát Cảnh</button>
          ${localActions}
        </div>
      </div>
    `;
  }

  function renderCutsceneStudio() {
    const gLk = $("#cs-grid-lk");
    const gDq = $("#cs-grid-dq");
    const gOt = $("#cs-grid-other");
    if (!gLk || !gDq || !gOt) return;
    gLk.innerHTML = CUTSCENE_ADMIN_CATALOG.filter((x) => x.group === "lk").map(buildCutsceneCardHtml).join("");
    gDq.innerHTML = CUTSCENE_ADMIN_CATALOG.filter((x) => x.group === "dq").map(buildCutsceneCardHtml).join("");
    gOt.innerHTML = CUTSCENE_ADMIN_CATALOG.filter((x) => x.group === "other").map(buildCutsceneCardHtml).join("");
  }

  async function probeAssetExists(url) {
    if (!url) return false;
    try {
      const res = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (!res.ok) return false;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      // Tránh trường hợp rewrite SPA trả về index.html 200 cho file không tồn tại
      if (ct.includes("text/html")) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  async function scanCutsceneServerAssets() {
    if (state.csScanning) return;
    state.csScanning = true;
    const btn = $("#btn-cs-scan");
    const sumEl = $("#cs-scan-summary");
    if (btn) btn.disabled = true;
    if (sumEl) sumEl.textContent = "Đang quét các file .mp4 và .webp trong assets/cutscenes/ ...";

    const hybridItems = CUTSCENE_ADMIN_CATALOG.filter((x) => x.mode === "hybrid");
    let mp4Ready = 0, mp4Total = 0, artReady = 0;

    await Promise.all(hybridItems.map(async (item) => {
      const sc = getHybridSceneCfg(item.key);
      if (!sc) return;
      const hasVideoCfg = Boolean(sc.videoUrl);
      if (hasVideoCfg) mp4Total += 1;
      const [mp4Ok, artOk] = await Promise.all([
        hasVideoCfg ? probeAssetExists(sc.videoUrl) : Promise.resolve(false),
        sc.fallbackArtUrl ? probeAssetExists(sc.fallbackArtUrl) : Promise.resolve(false)
      ]);
      if (mp4Ok) mp4Ready += 1;
      if (artOk) artReady += 1;
      state.csServerStatus[item.key] = { mp4: mp4Ok, art: artOk };
    }));

    state.csScanning = false;
    if (btn) btn.disabled = false;
    renderCutsceneStudio();
    const summaryText = `Kết quả quét server: ${mp4Ready}/${mp4Total} video MP4 sẵn sàng • ${artReady}/${hybridItems.length} ảnh Fallback 2K có sẵn.`;
    if (sumEl) sumEl.textContent = summaryText;
    toast(summaryText);
  }

  function clearLocalCutsceneUrls(singleKey) {
    if (singleKey) {
      const entry = state.csLocalUrls[singleKey];
      if (entry && entry.url) {
        try { URL.revokeObjectURL(entry.url); } catch (_) {}
      }
      delete state.csLocalUrls[singleKey];
      renderCutsceneStudio();
      return;
    }
    Object.keys(state.csLocalUrls).forEach((k) => {
      const entry = state.csLocalUrls[k];
      if (entry && entry.url) {
        try { URL.revokeObjectURL(entry.url); } catch (_) {}
      }
    });
    state.csLocalUrls = {};
    renderCutsceneStudio();
    toast("Đã dọn sạch các file MP4 thử nghiệm tạm.");
  }

  function playAdminCutscene(key) {
    const item = CUTSCENE_ADMIN_CATALOG.find((x) => x.key === key);
    if (!item) return;

    const elemId = $("#cs-elem")?.value || "nguyen-ban";
    const gradeId = $("#cs-grade")?.value || "default";
    const ghostTaint = Math.max(0, Math.min(100, Number($("#cs-ghost-taint")?.value) || 0));
    const mutTaint = Math.max(0, Math.min(100, Number($("#cs-mut-taint")?.value) || 0));
    const legacyFloor = Math.max(2, Math.min(9, Number($("#cs-legacy-floor")?.value) || 4));
    const audioOn = Boolean($("#cs-audio")?.checked);
    const liteOn = Boolean($("#cs-lite")?.checked);
    const forceFallback = Boolean($("#cs-force-fallback")?.checked);
    const cleanWatermark = Boolean($("#cs-clean-wm")?.checked);

    document.body.classList.toggle("hv-lite-ui", liteOn);
    if (typeof THANG_CAP_FX !== "undefined" && typeof THANG_CAP_FX.setAudio === "function") {
      THANG_CAP_FX.setAudio(audioOn);
    }

    if (item.mode === "hybrid") {
      if (typeof THANG_CAP_HYBRID === "undefined" || !THANG_CAP_HYBRID.hasScene(item.key)) {
        return toast(`Không tìm thấy scene Hybrid "${item.key}".`);
      }
      const sc = getHybridSceneCfg(item.key);
      const localObj = state.csLocalUrls[item.key];
      const videoUrlToUse = localObj ? localObj.url : (sc ? sc.videoUrl : null);

      THANG_CAP_HYBRID.play(item.key, {
        elementId: elemId,
        danGrade: item.usesGrade ? gradeId : "default",
        ghostTaint,
        mutTaint,
        videoUrl: videoUrlToUse,
        forceFallback: localObj ? false : forceFallback,
        cleanWatermark,
        audioEnabled: audioOn,
        previewOnly: true,
        tribulationCount: item.key === "kim-dan" && (gradeId === "thien-dao" || gradeId === "quy-di" || gradeId === "me-vong") ? 3 : 0,
        tribulationDmg: item.key === "kim-dan" && (gradeId === "thien-dao" || gradeId === "quy-di" || gradeId === "me-vong") ? 120 : 0
      });
      return;
    }

    // Legacy Gemini Canvas branch
    if (typeof THANG_CAP_FX === "undefined" || typeof THANG_CAP_FX.play !== "function") {
      return toast("Thiếu module js/thang-cap-fx.js.");
    }
    const floors = typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch
      ? (CULTIVATION_DATA.realmsByBranch[item.branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
      : [];
    const targetRealm = floors.find((r) => Number(r.floor) === legacyFloor);
    const prevRealm = floors.find((r) => Number(r.floor) === legacyFloor - 1);

    THANG_CAP_FX.play({
      branchId: item.branchId,
      daoQuy: false,
      floor: legacyFloor,
      danGrade: gradeId,
      name: targetRealm ? targetRealm.name : `${item.title} • Tầng ${legacyFloor}`,
      fromName: prevRealm ? prevRealm.name : `Tầng ${legacyFloor - 1}`,
      previewOnly: true
    });
  }

  async function boot() {
    Catalog.init();
    populateStaticPickers();
    populateCutscenePickers();
    renderCutsceneStudio();
    renderGiftcodeItemChips();
    renderMailItemChips();
    resetTitleDesignerForm();
    bindEvents();
    if (!initSupabase()) return;
    try {
      const { data } = await state.sb.auth.getSession();
      if (data && data.session) {
        await verifyAdminSession();
      }
    } catch (err) {
      showLoginError("Lỗi xác thực phiên quản trị: " + (err?.message || String(err)));
    }
  }

  document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
