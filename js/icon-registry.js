/* js/icon-registry.js — Kho ánh xạ icon thủy mặc v9.10.0 (thuần dữ liệu + helper render)
 * Phủ đủ 454 mục: 160 Tâm Pháp + 156 js/items.js + 138 mục mở rộng (công pháp, đan, lò, hạt, thảo, v28).
 * Ưu tiên phân giải: exactItemId -> prefix/group -> fallback (không dựa mù vào category SQL).
 */
(function (global) {
  "use strict";

  const BASE_MIND = "assets/ui/icons/mind/";
  const BASE_ARCH = "assets/ui/icons/items/archetypes/";
  const BASE_SM = "assets/ui/icons/items/sm/";

  const branchAlias = Object.freeze({
    "the-tu": "luyen-the",
    "luyen-the": "luyen-the",
    "luyen-khi": "luyen-khi",
    "quy-tu": "quy-tu",
    "kiem-tu": "kiem-tu"
  });

  // Ấn chữ Hán–Việt 1 chữ cho 10 bậc Tâm Pháp (1–5 dùng -1.webp, 6–10 dùng -2.webp)
  const mindGradeSeals = Object.freeze({
    ha: { rank: 1, seal: "下", rarity: "Hạ" },
    trung: { rank: 2, seal: "中", rarity: "Trung" },
    thuong: { rank: 3, seal: "上", rarity: "Thượng" },
    linh: { rank: 4, seal: "靈", rarity: "Linh" },
    dia: { rank: 5, seal: "地", rarity: "Địa" },
    huyen: { rank: 6, seal: "玄", rarity: "Huyền" },
    hoang: { rank: 7, seal: "黃", rarity: "Hoàng" },
    thien: { rank: 8, seal: "天", rarity: "Thiên" },
    tien: { rank: 9, seal: "仙", rarity: "Tiên" },
    thanh: { rank: 10, seal: "聖", rarity: "Thánh" }
  });

  const MIND_SEAL_BY_RANK = Object.freeze([
    "", "下", "中", "上", "靈", "地", "玄", "黃", "天", "仙", "聖"
  ]);

  // Viền thủy mặc trầm cho đủ 19 nhãn phẩm chất (tuyệt đối không neon)
  const tierFrameMap = Object.freeze({
    "Phàm": { cls: "hv-tier-pham", border: "#4d5258", bg: "#17191b", seal: "#8b8f94" },
    "Hạ": { cls: "hv-tier-ha", border: "#5a6066", bg: "#171a1c", seal: "#9aa0a6" },
    "Trung": { cls: "hv-tier-trung", border: "#4a6357", bg: "#161b19", seal: "#88a898" },
    "Thượng": { cls: "hv-tier-thuong", border: "#567063", bg: "#161c19", seal: "#9dbbae" },
    "Linh": { cls: "hv-tier-linh", border: "#3d6152", bg: "#151d1a", seal: "#7fa896" },
    "Địa": { cls: "hv-tier-dia", border: "#786240", bg: "#1b1915", seal: "#b69c6d" },
    "Huyền": { cls: "hv-tier-huyen", border: "#665c4a", bg: "#1a1816", seal: "#a89c84" },
    "Hoàng": { cls: "hv-tier-hoang", border: "#8c744e", bg: "#1d1a14", seal: "#c7ae7e" },
    "Thiên": { cls: "hv-tier-thien", border: "#8f3a32", bg: "#1d1615", seal: "#c97b72" },
    "Tiên": { cls: "hv-tier-tien", border: "#9a8560", bg: "#1d1b16", seal: "#d4c198" },
    "Trường Sinh": { cls: "hv-tier-truong-sinh", border: "#4e7060", bg: "#151c19", seal: "#98bfac" },
    "Thánh": { cls: "hv-tier-thanh", border: "#9c483d", bg: "#1e1615", seal: "#d18b80" },
    "Đế": { cls: "hv-tier-de", border: "#9e7c44", bg: "#1e1a13", seal: "#d9b97e" },
    "Thần": { cls: "hv-tier-than", border: "#962b23", bg: "#1e1414", seal: "#d47d74" },
    "Tế Đạo": { cls: "hv-tier-te-dao", border: "#7a221d", bg: "#1d1313", seal: "#c46c64" },
    "Siêu Thoát": { cls: "hv-tier-sieu-thoat", border: "#b5a68a", bg: "#1b1916", seal: "#dfd3bb" },
    "Bất Tử Tiên Dược": { cls: "hv-tier-bat-tu-duoc", border: "#8f3a32", bg: "#1d1514", seal: "#cfa08e" },
    "Trường Sinh Tiên Dược": { cls: "hv-tier-truong-sinh-duoc", border: "#527866", bg: "#151d19", seal: "#9cc4b0" },
    "Bất Hủ Thánh Dược": { cls: "hv-tier-bat-hu-duoc", border: "#a38348", bg: "#1e1a13", seal: "#dec186" }
  });

  // Helper gom nhanh danh sách ID -> 1 archetype để dễ bảo trì
  function buildExactMap() {
    const map = Object.create(null);
    const assign = (relPath, ids) => {
      for (let i = 0; i < ids.length; i++) {
        map[ids[i]] = relPath;
      }
    };

    // --- 12 Kỹ Năng / Thần Thông (sm-*) ---
    assign(BASE_SM + "sm-quy-trao.webp", ["sm-quy-trao"]);
    assign(BASE_SM + "sm-am-ngam.webp", ["sm-am-ngam"]);
    assign(BASE_SM + "sm-nguc-loi-kiem-quyet.webp", ["sm-nguc-loi-kiem-quyet"]);
    assign(BASE_SM + "sm-thanh-tieu-phong-trao.webp", ["sm-thanh-tieu-phong-trao"]);
    assign(BASE_SM + "sm-ba-the-thiet-quyen.webp", ["sm-ba-the-thiet-quyen"]);
    assign(BASE_SM + "sm-huyet-sat-tran-nhuc.webp", ["sm-huyet-sat-tran-nhuc"]);
    assign(BASE_SM + "sm-bach-quy-da-hanh.webp", ["sm-bach-quy-da-hanh"]);
    assign(BASE_SM + "sm-u-hon-thuc-phach.webp", ["sm-u-hon-thuc-phach"]);
    assign(BASE_SM + "sm-kiem-khi-hoa-hong.webp", ["sm-kiem-khi-hoa-hong"]);
    assign(BASE_SM + "sm-bat-hoai-chien-hong.webp", ["sm-bat-hoai-chien-hong"]);
    assign(BASE_SM + "sm-linh-tran-bao-pha.webp", ["sm-linh-tran-bao-pha"]);
    assign(BASE_SM + "sm-bach-quy-da-hanh-thien.webp", ["sm-bach-quy-da-hanh-thien"]);

    // --- 8 Phôi Vũ Khí (48 weapon trong js/items.js) ---
    assign(BASE_ARCH + "arch-wpn-kiem-linh.webp", [
      "vk-thai-at-ngoc-kiem", "vk-kiem-thanh-phong-linh", "vk-kiem-han-suong-pha-van",
      "vk-kiem-vong-nguyet-doan-hon", "vk-kiem-thien-dao-vo-song", "vk-kiem-tich-suong-phong",
      "vk-kiem-luu-van-thiet", "vk-kiem-thanh-minh-ngoc", "vk-kiem-truc-anh-hoai-phong",
      "vk-kiem-tam-lang-nhap-hai", "vk-kiem-xich-tieu-tram-ma", "vk-kiem-cuu-tieu-ngung-suong",
      "vk-kiem-thai-hu-trao-phong", "vk-kiem-vinh-hang-chao-nhat"
    ]);
    assign(BASE_ARCH + "arch-wpn-kiem-ta-trong.webp", [
      "vk-huyet-lan-kiem", "vk-vo-gian-tram-nguyet", "vk-kiem-liet-diem-trong",
      "vk-kiem-u-minh-phan-khai", "vk-tam-to-xuong-song-kiem"
    ]);
    assign(BASE_ARCH + "arch-wpn-dao.webp", [
      "vk-thanh-phong-dao", "vk-minh-ha-cot-dao", "vk-huyet-nguyet-tang-hon"
    ]);
    assign(BASE_ARCH + "arch-wpn-thuong-kich.webp", [
      "vk-vong-xuyen-trien-thuong", "vk-tang-vuc-bach-thiet", "vk-thien-ngoai-than-khuyet",
      "vk-quy-bat-hoang-cot-thuong", "vk-the-bat-hoang-tran-ky"
    ]);
    assign(BASE_ARCH + "arch-wpn-chuy-quyen.webp", [
      "vk-huyen-thiet-trong-chuy", "vk-the-thiet-cot-quyen",
      "vk-the-huyet-ha-song-chuy", "vk-the-kim-than-vo-cuc"
    ]);
    assign(BASE_ARCH + "arch-wpn-truong-phien.webp", [
      "vk-lk-thanh-van-linh-tran", "vk-lk-thai-thanh-linh-tran",
      "vk-quy-thieu-menh-phien", "vk-quy-phuc-sinh-thien-phien"
    ]);
    assign(BASE_ARCH + "arch-wpn-an-ban-gian.webp", [
      "vk-lk-tu-khi-an", "vk-lk-ho-phap-linh-ban", "vk-lk-huyen-am-ngoc-gian",
      "vk-lk-duong-linh-ho-phap-ban", "vk-lk-xich-minh-linh-an", "vk-lk-thong-huyen-la-phap-ban",
      "vk-lk-huyen-tieu-ho-phap-an", "vk-lk-van-tuong-linh-gian", "vk-lk-hon-nguyen-ho-phap-ban",
      "vk-lk-dao-thong-thien-linh-an"
    ]);
    assign(BASE_ARCH + "arch-wpn-dan-lo-dinh.webp", [
      "vk-lk-ngung-khieu-dan-lo", "vk-lk-cuu-mach-tu-khi-dinh", "vk-lk-thuong-khung-dan-dinh"
    ]);

    // --- 7 Phôi Pháp Bảo (48 artifact trong js/items.js) ---
    assign(BASE_ARCH + "arch-art-giap-y.webp", [
      "pb-kiem-y-thanh-phong", "pb-giap-han-thiet-ho-tam", "pb-giap-liet-diem-kiem",
      "pb-giap-thien-kiem-chien", "pb-giap-kiem-thanh-tran-vuc", "pb-the-bach-luyen-ho-tam",
      "pb-the-kim-thach-giap", "pb-the-tran-vuc-thien-gia", "pb-the-bat-hoai-thanh-giap"
    ]);
    assign(BASE_ARCH + "arch-art-khien-chuong.webp", [
      "pb-sieu-thoat-hu-nguyen-luan", "pb-lk-thien-khung-linh-thuan",
      "pb-quy-u-linh-khien", "pb-quy-phuc-sinh-linh-chuong"
    ]);
    assign(BASE_ARCH + "arch-art-thap-bi-lo.webp", [
      "pb-kim-cang-bo-de-thap", "pb-di-thai-hu-lo", "pb-lk-tinh-tam-ngoc-thap",
      "pb-lk-hon-thien-linh-bi", "pb-quy-bat-am-dang", "pb-the-van-can-thap",
      "pb-the-vo-cuc-than-thap"
    ]);
    assign(BASE_ARCH + "arch-art-chau-ngoc-boi.webp", [
      "pb-cuu-tieu-linh-chau", "pb-bach-cot-quy-ngoc", "pb-co-thien-tang-tinh-chau",
      "pb-kiem-boi-tu-linh", "pb-boi-pha-van-huyen-ngoc", "pb-hoan-doan-nguyet",
      "pb-quan-tien-kiem-ngoc", "pb-lk-linh-tuc-ngoc-bai", "pb-lk-tu-khi-chau",
      "pb-lk-van-khi-linh-ngoc", "pb-lk-thai-so-ngoc-huan", "pb-quy-minh-tam-thach",
      "pb-quy-hon-ha-chau", "pb-the-huyet-ngoc-ho", "pb-the-luyen-hu-cot-chau"
    ]);
    assign(BASE_ARCH + "arch-art-an-la-ban.webp", [
      "pb-tang-vuc-thanh-cot-an", "pb-an-kiem-de-chi-ton", "pb-lk-ho-mach-la-ban",
      "pb-lk-dao-van-thien-khuong", "pb-quy-thien-thi-an", "pb-quy-phuc-sinh-thien-an"
    ]);
    assign(BASE_ARCH + "arch-art-phu-gian-dien.webp", [
      "pb-u-minh-phan", "pb-ngoc-gian-tran-tam", "pb-thien-khuyet-ho-tam",
      "pb-lk-huyen-mach-ho-phu", "pb-dai-thien-luc-dao-quy"
    ]);
    assign(BASE_ARCH + "arch-art-mat-na.webp", [
      "pb-quy-di-tien-mat", "pb-mat-na-dong-tien-tam-truc-loa"
    ]);

    // --- 6 Phôi Tiêu Hao (32 consumable trong js/items.js + 5 v28) ---
    assign(BASE_ARCH + "arch-con-hop-di-vat.webp", [
      "hoang-kim-quy-hap"
    ]);
    assign(BASE_ARCH + "arch-con-dan-duong.webp", [
      "tieu-duong-tang-dan", "dai-duong-tang-dan", "vp-huyen-cot-hoan-dan",
      "vp-kim-than-ho-mach-cao", "vp-nhuc-than-ban-nhuoc-dan", "vp-hoi-xuan-linh-tieu",
      "vp-thien-lo-giai-doc-hoan", "vp-ho-mach-linh-dan", "vp-tay-tuy-dan",
      "vp-hon-dang-dan-dan",
      "vp-cuu-chuyen-ho-dao-dan"
    ]);
    assign(BASE_ARCH + "arch-con-dan-tinh-tam.webp", [
      "ho-than-dan", "thanh-tam-dan", "vp-dao-tam-thanh-tuy",
      "vp-quy-am-tinh-hon-dan", "vp-tinh-tam-huong",
      "vp-thanh-hu-tinh-tang-dan", "vp-dinh-than-quy-nguyen-huong"
    ]);
    assign(BASE_ARCH + "arch-con-dan-huyet-ta.webp", [
      "vp-huyet-hoan", "vp-minh-hon-ngung-thach", "vp-cuong-huyet-dan"
    ]);
    assign(BASE_ARCH + "arch-con-linh-dich-ngoc.webp", [
      "vp-tu-linh-ngoc-dich", "vp-tinh-tran-ngoc-lo", "vp-ho-tam-ngoc-bich",
      "vp-cuu-menh-huyet-ngoc", "vp-thanh-minh-dan-lo", "vp-thien-tang-huyen-tinh",
      "vp-tinh-the-linh-lo"
    ]);
    assign(BASE_ARCH + "arch-con-phu-luc.webp", [
      "vp-thanh-tam-phu", "tran-ma-phu", "vp-loi-dan-pha-cam-phu",
      "vp-hoang-tuyen-chieu-linh-phu", "vp-pha-giap-thu-loi-phu", "cau-loi-phu",
      "vp-huyen-giap-phu",
      "vp-pha-hu-loi-sat-phu"
    ]);

    // --- 4 Phôi Nguyên Liệu (16 isMaterial trong js/items.js + mat-an-ky-vuc-chu) ---
    assign(BASE_ARCH + "arch-mat-hat-giong.webp", [
      "seed-thanh-tam-thao", "seed-huyet-linh-chi",
      "seed-quy-dien-hoa", "seed-nhan-can-thao"
    ]);
    assign(BASE_ARCH + "arch-mat-linh-thao.webp", [
      "mat-nhan-can-thao", "herb-thanh-tam-thao",
      "herb-huyet-linh-chi", "herb-quy-dien-hoa"
    ]);
    assign(BASE_ARCH + "arch-mat-linh-dich.webp", [
      "mat-dia-long-le", "mat-thien-loi-dich", "mat-tran-ma-thuy"
    ]);
    assign(BASE_ARCH + "arch-mat-tinh-hon-manh.webp", [
      "mat-thien-chi-tinh", "mat-cuc-am-hon", "mat-hu-vong-hach",
      "mat-me-vong-tinh", "mat-na-dong-tien-shard",
      "mat-an-ky-vuc-chu"
    ]);

    return Object.freeze(map);
  }

  const exactItemId = buildExactMap();

  function escHtml(val) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") {
      return global.HV_UTILS.escHtml(val);
    }
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeBranch(branch) {
    const k = String(branch || "").trim().toLowerCase();
    return branchAlias[k] || "luyen-khi";
  }

  function resolveMindMethod(id, meta) {
    const s = String(id || "");
    const m = s.match(/^tp-([a-z]+)-(luyen-khi|the-tu|luyen-the|quy-tu|kiem-tu)-(\d+)$/i);
    let rank = Number(meta?.rank || meta?.gradeRank || 0);
    let gradeKey = "";
    let branchRaw = meta?.branch || meta?.branchId || "";

    if (m) {
      gradeKey = m[1].toLowerCase();
      branchRaw = branchRaw || m[2].toLowerCase();
      const info = mindGradeSeals[gradeKey];
      if (!rank && info) rank = info.rank;
    }

    const branch = normalizeBranch(branchRaw);
    const tierVariant = rank >= 6 ? 2 : 1;
    const seal = (gradeKey && mindGradeSeals[gradeKey]?.seal) || MIND_SEAL_BY_RANK[rank] || "";
    const rarity = meta?.rarity || meta?.gradeName || (gradeKey && mindGradeSeals[gradeKey]?.rarity) || "Hạ";

    return {
      src: `${BASE_MIND}mm-${branch}-${tierVariant}.webp`,
      kind: "mind",
      seal,
      rarity,
      isSm: false
    };
  }

  function resolveIcon(id, meta) {
    const rawId = String(id || "").trim();
    const opts = meta && typeof meta === "object" ? meta : {};
    const isSm = rawId.startsWith("sm-");

    // 1. Ưu tiên exactItemId
    if (rawId && Object.prototype.hasOwnProperty.call(exactItemId, rawId)) {
      return {
        src: exactItemId[rawId],
        kind: isSm ? "sm" : "item",
        seal: opts.seal || "",
        rarity: opts.rarity || opts.tierName || "Phàm",
        isSm
      };
    }

    // 2. Tâm Pháp (160 mục tp-{gradeKey}-{branch}-{1..4})
    if (rawId.startsWith("tp-") || opts.kind === "mind") {
      return resolveMindMethod(rawId, opts);
    }

    // 3. Prefix / group cho 138 mục mở rộng & vật phẩm động
    if (rawId.startsWith("cp-chutu-")) {
      return { src: BASE_MIND + "mm-luyen-khi-2.webp", kind: "manual", seal: opts.seal || "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("cp-khonghoa-")) {
      return { src: BASE_ARCH + "arch-wpn-dan-lo-dinh.webp", kind: "manual", seal: opts.seal || "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("cp-phutro-")) {
      return { src: BASE_ARCH + "arch-art-phu-gian-dien.webp", kind: "manual", seal: opts.seal || "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("dan-homenh-")) {
      return { src: BASE_ARCH + "arch-con-dan-duong.webp", kind: "pill", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("dan-tinhhon-")) {
      return { src: BASE_ARCH + "arch-con-dan-tinh-tam.webp", kind: "pill", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("dan-tuvi-") || rawId.startsWith("dan-tulinh-")) {
      return { src: BASE_ARCH + "arch-con-linh-dich-ngoc.webp", kind: "pill", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("lo-luyen-dan-")) {
      return { src: BASE_ARCH + "arch-wpn-dan-lo-dinh.webp", kind: "furnace", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("hat-") || rawId.startsWith("seed-")) {
      return { src: BASE_ARCH + "arch-mat-hat-giong.webp", kind: "seed", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("thao-") || rawId.startsWith("herb-")) {
      return { src: BASE_ARCH + "arch-mat-linh-thao.webp", kind: "herb", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("vk-")) {
      return { src: BASE_ARCH + "arch-wpn-kiem-linh.webp", kind: "item", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("pb-")) {
      return { src: BASE_ARCH + "arch-art-chau-ngoc-boi.webp", kind: "item", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("vp-")) {
      return { src: BASE_ARCH + "arch-con-dan-duong.webp", kind: "item", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (rawId.startsWith("mat-")) {
      return { src: BASE_ARCH + "arch-mat-tinh-hon-manh.webp", kind: "item", seal: "", rarity: opts.rarity || "Phàm", isSm: false };
    }
    if (isSm) {
      return { src: BASE_SM + "sm-quy-trao.webp", kind: "sm", seal: "", rarity: opts.rarity || "Phàm", isSm: true };
    }

    // 4. Fallback an toàn
    return {
      src: BASE_ARCH + "arch-con-linh-dich-ngoc.webp",
      kind: "fallback",
      seal: "",
      rarity: opts.rarity || "Phàm",
      isSm: false
    };
  }

  function resolveTierFrame(rarity) {
    const key = String(rarity || "").trim();
    return tierFrameMap[key] || tierFrameMap["Phàm"];
  }

  function renderIcon(id, meta) {
    const opts = meta && typeof meta === "object" ? meta : {};
    const info = resolveIcon(id, opts);
    const frame = resolveTierFrame(opts.rarity || opts.tierName || info.rarity);
    const size = Math.max(20, Math.min(96, Number(opts.size) || 40));
    const showSeal = opts.showSeal !== false && Boolean(info.seal);
    const extraCls = opts.className ? " " + String(opts.className).trim() : "";
    const smCls = info.isSm ? " hv-icon--sm" : "";
    const bgStyle = info.isSm ? "#161819" : frame.bg;
    const alt = opts.alt || opts.name || id || "";

    const sealHtml = showSeal
      ? `<span class="hv-icon__seal" style="color:${escHtml(frame.seal)}">${escHtml(info.seal)}</span>`
      : "";

    return (
      `<span class="hv-icon ${escHtml(frame.cls)}${smCls}${extraCls}" ` +
      `style="width:${size}px;height:${size}px;border-color:${escHtml(frame.border)};background:${escHtml(bgStyle)}" ` +
      `data-icon-id="${escHtml(id || "")}">` +
      `<img class="hv-icon__img" src="${escHtml(info.src)}" alt="${escHtml(alt)}" width="${size}" height="${size}" loading="lazy" decoding="async" />` +
      `${sealHtml}</span>`
    );
  }

  function getAllAssetPaths() {
    const set = new Set();
    Object.values(exactItemId).forEach((p) => set.add(p));
    ["luyen-khi", "luyen-the", "quy-tu", "kiem-tu"].forEach((b) => {
      set.add(`${BASE_MIND}mm-${b}-1.webp`);
      set.add(`${BASE_MIND}mm-${b}-2.webp`);
    });
    return Array.from(set).sort();
  }

  const HV_ICON_REGISTRY = Object.freeze({
    version: "9.10.0",
    branchAlias,
    mindGradeSeals,
    tierFrameMap,
    exactItemId,
    normalizeBranch,
    resolveIcon,
    resolveTierFrame,
    renderIcon,
    getAllAssetPaths
  });

  global.HV_ICON_REGISTRY = HV_ICON_REGISTRY;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = HV_ICON_REGISTRY;
  }
})(typeof window !== "undefined" ? window : globalThis);
