(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.OUTER_RING_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var RING_CONFIG = Object.freeze({
    radius: 6,
    chunkW: 1600,
    chunkH: 900,
    transitionMs: 200,
    safeCenterChebyshev: 1,
    chunkRespawnSec: 900,
    clearedTtlSec: 3600,
    linhDiRates: Object.freeze({
      default: 0.03,
      quyTu: 0.25
    }),
    biomeBlendRatio: 0.3
  });

  // 15 Điểm Mốc khớp đúng zoneId trong js/pixel-map-data.js, nằm trong [-6, 6] x [-6, 6]
  var LANDMARK_COORDS = Object.freeze([
    { cx: 0, cy: 0, zoneId: "hanh-tran-bien-gioi", name: "Hành Trấn Biên Giới", ring: 0, minFloor: 0, safeHub: true },
    // Vành 1 (d=2)
    { cx: 2, cy: 0, zoneId: "vong-the-bien-gioi", name: "Vọng Thê Biên Giới", ring: 1, minFloor: 1 },
    { cx: 0, cy: -2, zoneId: "hu-anh-tram-lam", name: "Hư Ảnh Trầm Lâm", ring: 1, minFloor: 1 },
    { cx: -2, cy: 0, zoneId: "u-minh-co-trach", name: "U Minh Cổ Trạch", ring: 1, minFloor: 1 },
    // Vành 2 (d=3)
    { cx: 3, cy: -2, zoneId: "suong-xam-co-thanh", name: "Sương Xám Cổ Thành", ring: 2, minFloor: 4 },
    { cx: -3, cy: 2, zoneId: "quy-khoc-co-tran", name: "Quỷ Khốc Cổ Trận", ring: 2, minFloor: 2 },
    { cx: 0, cy: 3, zoneId: "hoang-tuyen-do-khau", name: "Hoàng Tuyền Độ Khẩu", ring: 2, minFloor: 6 },
    { cx: -2, cy: -3, zoneId: "co-thien-di-tich", name: "Cổ Thiên Di Tích", ring: 2, minFloor: 4 },
    // Vành 3 (d=4..5)
    { cx: 4, cy: 2, zoneId: "huyet-nguyet-te-dan", name: "Huyết Nguyệt Tế Đàn", ring: 3, minFloor: 3 },
    { cx: -4, cy: -1, zoneId: "thi-son-huyet-hai", name: "Thi Sơn Huyết Hải", ring: 3, minFloor: 7 },
    { cx: -1, cy: 5, zoneId: "phuc-to-than-mieu", name: "Phục Tô Thần Miếu", ring: 3, minFloor: 8 },
    { cx: 3, cy: 4, zoneId: "vo-gian-hu-hai", name: "Vô Gián Hư Hải", ring: 3, minFloor: 5 },
    // Vành 4 (d=5..6)
    { cx: 5, cy: -4, zoneId: "vo-thuong-hu-dien", name: "Vô Thượng Hư Điện", ring: 4, minFloor: 9 },
    { cx: 0, cy: -6, zoneId: "hu-vong-hach-tam", name: "Hư Võng Hạch Tâm", ring: 4, minFloor: 3 },
    { cx: -6, cy: 4, zoneId: "thien-ngoai-tang-vuc", name: "Thiên Ngoại Táng Vực", ring: 4, minFloor: 7 }
  ]);

  var LANDMARK_BY_KEY = {};
  var LANDMARK_BY_ZONE = {};
  for (var i = 0; i < LANDMARK_COORDS.length; i++) {
    var lm = LANDMARK_COORDS[i];
    LANDMARK_BY_KEY[lm.cx + "," + lm.cy] = lm;
    LANDMARK_BY_ZONE[lm.zoneId] = lm;
  }

  function makeMob(id, name, assetPath, tint, scale, animMode) {
    return {
      id: id,
      name: name,
      assetPath: assetPath,
      fallbackAsset: "foe.png",
      hasCustomAsset: false,
      tint: tint || null,
      scale: scale || 1,
      animMode: animMode || "breathe"
    };
  }

  function makeLinhDi(id, name, assetPath, tint, scale, animMode) {
    return {
      id: id,
      name: name,
      assetPath: assetPath,
      fallbackAsset: "foe.png",
      hasCustomAsset: false,
      tint: tint || "#9b74bd",
      scale: scale || 1.08,
      animMode: animMode || "phase_flicker"
    };
  }

  // 14 hồ sơ địa mạo vòng ngoài (tái sử dụng bảng màu & sương từ pixel-map-data.js)
  var BIOME_PROFILES = {
    "vong-the-bien-gioi": {
      zoneId: "vong-the-bien-gioi",
      name: "Hoang Dã Vọng Thê",
      minFloor: 1,
      ambientTaintMod: 1.0,
      palette: { g0: "#1b2126", g1: "#242c33", p0: "#39424b", p1: "#2a323a", w0: "#101419", w1: "#434f5a", tr: "#1e2724", wa: "#162229", fo: "#90a2b0", ac: "#7fd1c9" },
      fog: { color: "172,190,198", alpha: 0.09 },
      propKinds: ["cracked_stele", "dead_tree", "ruined_lantern", "moss_rock"],
      mobPool: [
        makeMob("vt-tan-hon", "Tàn Hồn Biên Ải", "assets/sprites/mobs/vt-tan-hon.png", "#7b8f9c", 0.98, "breathe"),
        makeMob("vt-suong-lang", "Sương Lang Hoang", "assets/sprites/mobs/vt-suong-lang.png", "#687b88", 1.04, "prowl")
      ],
      linhDiPool: [
        makeLinhDi("ld-vong-the-o", "Ô Giấy Vọng Thê", "assets/sprites/linhdi/ld-vong-the-o.png", "#9b74bd", 1.06, "phase_flicker"),
        makeLinhDi("ld-bia-khoc", "Cổ Bia Lệ Mực", "assets/sprites/linhdi/ld-bia-khoc.png", "#8d67b0", 1.1, "phase_flicker")
      ]
    },
    "hu-anh-tram-lam": {
      zoneId: "hu-anh-tram-lam",
      name: "Rừng Mù Hư Ảnh",
      minFloor: 1,
      ambientTaintMod: 1.05,
      palette: { g0: "#17201b", g1: "#212c24", p0: "#2d3a30", p1: "#232e26", w0: "#0e1410", w1: "#364638", tr: "#15261b", wa: "#13201e", fo: "#7f998a", ac: "#9ee0a8" },
      fog: { color: "146,184,168", alpha: 0.10 },
      propKinds: ["dead_tree", "moss_rock", "mist_pool", "ruined_lantern"],
      mobPool: [
        makeMob("ha-moc-yeu", "Mộc Ảnh Lang Thang", "assets/sprites/mobs/ha-moc-yeu.png", "#5e806b", 1.02, "breathe"),
        makeMob("ha-tram-vu", "Trầm Lâm Dị Ảnh", "assets/sprites/mobs/ha-tram-vu.png", "#4d6b59", 0.96, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-du-co-thu", "Cổ Thụ Treo Chuông", "assets/sprites/linhdi/ld-du-co-thu.png", "#9b74bd", 1.1, "phase_flicker"),
        makeLinhDi("ld-lam-vu-nhan", "Bóng Người Trong Sương", "assets/sprites/linhdi/ld-lam-vu-nhan.png", "#8864a8", 1.04, "phase_flicker")
      ]
    },
    "u-minh-co-trach": {
      zoneId: "u-minh-co-trach",
      name: "Đầm Lầy U Minh",
      minFloor: 1,
      ambientTaintMod: 1.1,
      palette: { g0: "#171e20", g1: "#1f282a", p0: "#2f3b3b", p1: "#242f30", w0: "#0e1315", w1: "#3a4848", tr: "#1a2422", wa: "#101b1c", fo: "#7b9391", ac: "#67c9b0" },
      fog: { color: "142,178,176", alpha: 0.10 },
      propKinds: ["mist_pool", "cracked_stele", "ruined_lantern", "bone_pile"],
      mobPool: [
        makeMob("um-trach-thi", "Trạch Thi Ngâm Sương", "assets/sprites/mobs/um-trach-thi.png", "#5b7d7a", 1.04, "breathe"),
        makeMob("um-thuy-quy", "Thủy Ảnh U Trạch", "assets/sprites/mobs/um-thuy-quy.png", "#4f6f73", 0.98, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-den-long-co", "Đèn Lồng Trạch Cổ", "assets/sprites/linhdi/ld-den-long-co.png", "#9b74bd", 1.08, "phase_flicker"),
        makeLinhDi("ld-kieu-suong", "Kiệu Đỏ Bỏ Hoang", "assets/sprites/linhdi/ld-kieu-suong.png", "#a36bb5", 1.12, "phase_flicker")
      ]
    },
    "quy-khoc-co-tran": {
      zoneId: "quy-khoc-co-tran",
      name: "Bãi Trận Quỷ Khốc",
      minFloor: 2,
      ambientTaintMod: 1.2,
      palette: { g0: "#20171a", g1: "#2b1e23", p0: "#422b32", p1: "#302026", w0: "#140d10", w1: "#52353d", tr: "#28171c", wa: "#1f1116", fo: "#a57a83", ac: "#e05b70" },
      fog: { color: "168,148,154", alpha: 0.10 },
      propKinds: ["bone_pile", "cracked_stele", "ash_mound", "dead_tree"],
      mobPool: [
        makeMob("qk-co-binh", "Cổ Binh Gãy Kích", "assets/sprites/mobs/qk-co-binh.png", "#8c5763", 1.06, "prowl"),
        makeMob("qk-ai-hon", "Ai Hồn Trận Cũ", "assets/sprites/mobs/qk-ai-hon.png", "#7a4654", 1.0, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-trong-da", "Trống Da Không Người Đánh", "assets/sprites/linhdi/ld-trong-da.png", "#a874c4", 1.1, "phase_flicker"),
        makeLinhDi("ld-co-ky-rach", "Chiến Kỳ Khóc Đêm", "assets/sprites/linhdi/ld-co-ky-rach.png", "#9b74bd", 1.08, "phase_flicker")
      ]
    },
    "suong-xam-co-thanh": {
      zoneId: "suong-xam-co-thanh",
      name: "Ngoại Ô Sương Xám",
      minFloor: 4,
      ambientTaintMod: 1.15,
      palette: { g0: "#1c2024", g1: "#262c31", p0: "#3b4248", p1: "#2c3238", w0: "#111519", w1: "#475058", tr: "#1d2522", wa: "#151e24", fo: "#9aa5ae", ac: "#8ec7c2" },
      fog: { color: "168,176,184", alpha: 0.11 },
      propKinds: ["cracked_stele", "ruined_lantern", "ash_mound", "moss_rock"],
      mobPool: [
        makeMob("sx-tuan-da", "Tuần Dạ Vô Diện", "assets/sprites/mobs/sx-tuan-da.png", "#7d8891", 1.05, "prowl"),
        makeMob("sx-tro-anh", "Tro Ảnh Cổ Thành", "assets/sprites/mobs/sx-tro-anh.png", "#68737d", 1.0, "breathe")
      ],
      linhDiPool: [
        makeLinhDi("ld-dong-ho-dung", "Tháp Chuông Ngưng Chạy", "assets/sprites/linhdi/ld-dong-ho-dung.png", "#9b74bd", 1.12, "phase_flicker"),
        makeLinhDi("ld-cua-so-khong", "Khung Cửa Không Tường", "assets/sprites/linhdi/ld-cua-so-khong.png", "#8e6eb3", 1.06, "phase_flicker")
      ]
    },
    "co-thien-di-tich": {
      zoneId: "co-thien-di-tich",
      name: "Phế Tích Cổ Thiên",
      minFloor: 4,
      ambientTaintMod: 1.15,
      palette: { g0: "#1b1e22", g1: "#252a30", p0: "#3a4046", p1: "#2b3036", w0: "#111418", w1: "#4b525a", tr: "#1f2622", wa: "#141c24", fo: "#9ba6ac", ac: "#d8b97c" },
      fog: { color: "166,174,180", alpha: 0.10 },
      propKinds: ["cracked_stele", "moss_rock", "ash_mound", "void_rift"],
      mobPool: [
        makeMob("ct-thach-loi", "Thạch Lỗi Hư Ấn", "assets/sprites/mobs/ct-thach-loi.png", "#8c8168", 1.08, "breathe"),
        makeMob("ct-thu-ve", "Thủ Vệ Tàn Điện", "assets/sprites/mobs/ct-thu-ve.png", "#7a7462", 1.04, "prowl")
      ],
      linhDiPool: [
        makeLinhDi("ld-bia-khong-chu", "Bia Vô Tự Rỉ Mực", "assets/sprites/linhdi/ld-bia-khong-chu.png", "#a378c7", 1.1, "phase_flicker"),
        makeLinhDi("ld-guong-dong", "Kính Đồng Phản Ảnh Ngược", "assets/sprites/linhdi/ld-guong-dong.png", "#9b74bd", 1.06, "phase_flicker")
      ]
    },
    "huyet-nguyet-te-dan": {
      zoneId: "huyet-nguyet-te-dan",
      name: "Vùng Tế Huyết Nguyệt",
      minFloor: 3,
      ambientTaintMod: 1.25,
      palette: { g0: "#241619", g1: "#311c21", p0: "#4a2830", p1: "#361d24", w0: "#160c0f", w1: "#5d323b", tr: "#2b151a", wa: "#290f16", fo: "#c1707c", ac: "#ff5e6c" },
      fog: { color: "178,120,128", alpha: 0.11 },
      propKinds: ["blood_reed", "bone_pile", "cracked_stele", "ruined_lantern"],
      mobPool: [
        makeMob("hn-te-no", "Tế Nô Huyết Nguyệt", "assets/sprites/mobs/hn-te-no.png", "#a65460", 1.05, "prowl"),
        makeMob("hn-huyet-anh", "Huyết Ảnh Đàn Cổ", "assets/sprites/mobs/hn-huyet-anh.png", "#8f3f4c", 1.02, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-bat-huong-mau", "Lư Hương Rỉ Huyết", "assets/sprites/linhdi/ld-bat-huong-mau.png", "#b06eb8", 1.1, "phase_flicker"),
        makeLinhDi("ld-bong-te-tu", "Bóng Tế Tự Không Đầu", "assets/sprites/linhdi/ld-bong-te-tu.png", "#9b74bd", 1.12, "phase_flicker")
      ]
    },
    "hoang-tuyen-do-khau": {
      zoneId: "hoang-tuyen-do-khau",
      name: "Bờ Sông Hoàng Tuyền",
      minFloor: 6,
      ambientTaintMod: 1.3,
      palette: { g0: "#221f17", g1: "#2e291d", p0: "#433b28", p1: "#332c1f", w0: "#15120d", w1: "#544930", tr: "#282315", wa: "#3a2d15", fo: "#b8a472", ac: "#e6c36b" },
      fog: { color: "184,164,120", alpha: 0.11 },
      propKinds: ["mist_pool", "ruined_lantern", "bone_pile", "dead_tree"],
      mobPool: [
        makeMob("ht-do-phu", "Độ Phu Mù Sương", "assets/sprites/mobs/ht-do-phu.png", "#998553", 1.06, "float"),
        makeMob("ht-vong-khach", "Vong Khách Chờ Đò", "assets/sprites/mobs/ht-vong-khach.png", "#857348", 1.02, "breathe")
      ],
      linhDiPool: [
        makeLinhDi("ld-thuyen-giay", "Thuyền Giấy Chở Đèn", "assets/sprites/linhdi/ld-thuyen-giay.png", "#a276bf", 1.1, "phase_flicker"),
        makeLinhDi("ld-tien-am", "Đồng Tiền Âm Phủ Rơi Vãi", "assets/sprites/linhdi/ld-tien-am.png", "#9b74bd", 1.04, "phase_flicker")
      ]
    },
    "vo-gian-hu-hai": {
      zoneId: "vo-gian-hu-hai",
      name: "Biển Sương Vô Gián",
      minFloor: 5,
      ambientTaintMod: 1.35,
      palette: { g0: "#181a24", g1: "#202330", p0: "#31364a", p1: "#25293a", w0: "#0d0e16", w1: "#404660", tr: "#1a1e2e", wa: "#101424", fo: "#8790b8", ac: "#9d8cff" },
      fog: { color: "136,144,186", alpha: 0.12 },
      propKinds: ["void_rift", "mist_pool", "cracked_stele", "ash_mound"],
      mobPool: [
        makeMob("vg-hu-linh", "Hư Linh Trôi Dạt", "assets/sprites/mobs/vg-hu-linh.png", "#767ea6", 1.06, "float"),
        makeMob("vg-tram-anh", "Trầm Ảnh Vô Gián", "assets/sprites/mobs/vg-tram-anh.png", "#636a91", 1.08, "breathe")
      ],
      linhDiPool: [
        makeLinhDi("ld-vet-nut-hu", "Vết Nứt Hư Hải", "assets/sprites/linhdi/ld-vet-nut-hu.png", "#9f78cc", 1.12, "phase_flicker"),
        makeLinhDi("ld-tieng-vong", "Hồi Âm Không Nguồn", "assets/sprites/linhdi/ld-tieng-vong.png", "#9b74bd", 1.08, "phase_flicker")
      ]
    },
    "thi-son-huyet-hai": {
      zoneId: "thi-son-huyet-hai",
      name: "Đồi Cốt Thi Sơn",
      minFloor: 7,
      ambientTaintMod: 1.4,
      palette: { g0: "#251416", g1: "#331a1d", p0: "#4a2529", p1: "#371b1f", w0: "#170b0d", w1: "#5e2f34", tr: "#2b1215", wa: "#330d11", fo: "#bf6d73", ac: "#ff5454" },
      fog: { color: "184,108,116", alpha: 0.12 },
      propKinds: ["bone_pile", "blood_reed", "ash_mound", "cracked_stele"],
      mobPool: [
        makeMob("ts-cot-tuong", "Cốt Tướng Thi Sơn", "assets/sprites/mobs/ts-cot-tuong.png", "#a85258", 1.1, "prowl"),
        makeMob("ts-huyet-thi", "Huyết Thi Cuồng Bạo", "assets/sprites/mobs/ts-huyet-thi.png", "#944047", 1.06, "breathe")
      ],
      linhDiPool: [
        makeLinhDi("ld-quan-tai-mo", "Quan Tài Đinh Đỏ", "assets/sprites/linhdi/ld-quan-tai-mo.png", "#b06db8", 1.14, "phase_flicker"),
        makeLinhDi("ld-nui-xuong-tho", "Gò Cốt Tự Thở", "assets/sprites/linhdi/ld-nui-xuong-tho.png", "#9b74bd", 1.1, "phase_flicker")
      ]
    },
    "phuc-to-than-mieu": {
      zoneId: "phuc-to-than-mieu",
      name: "Ngoại Vi Thần Miếu",
      minFloor: 8,
      ambientTaintMod: 1.45,
      palette: { g0: "#1b211e", g1: "#242d29", p0: "#39433d", p1: "#2a322e", w0: "#101513", w1: "#47534c", tr: "#1b2620", wa: "#13201e", fo: "#8ea096", ac: "#84ccb6" },
      fog: { color: "148,170,158", alpha: 0.11 },
      propKinds: ["cracked_stele", "ruined_lantern", "moss_rock", "void_rift"],
      mobPool: [
        makeMob("pt-than-no", "Thần Nô Phục Tô", "assets/sprites/mobs/pt-than-no.png", "#6d8a7c", 1.1, "breathe"),
        makeMob("pt-tuong-nut", "Tượng Nứt Thần Miếu", "assets/sprites/mobs/pt-tuong-nut.png", "#5e786c", 1.12, "prowl")
      ],
      linhDiPool: [
        makeLinhDi("ld-tuong-nhay-mat", "Tượng Đá Chớp Mắt", "assets/sprites/linhdi/ld-tuong-nhay-mat.png", "#9b74bd", 1.14, "phase_flicker"),
        makeLinhDi("ld-kinh-van-nguoc", "Tràng Phiên Kinh Ngược", "assets/sprites/linhdi/ld-kinh-van-nguoc.png", "#a579c4", 1.08, "phase_flicker")
      ]
    },
    "hu-vong-hach-tam": {
      zoneId: "hu-vong-hach-tam",
      name: "Vành Đai Hạch Tâm",
      minFloor: 3,
      ambientTaintMod: 1.3,
      palette: { g0: "#1b2124", g1: "#252d31", p0: "#3a4348", p1: "#2c3439", w0: "#101518", w1: "#4a545a", tr: "#1c2624", wa: "#141f22", fo: "#91a3a8", ac: "#7ec8c0" },
      fog: { color: "148,172,180", alpha: 0.11 },
      propKinds: ["void_rift", "cracked_stele", "ash_mound", "mist_pool"],
      mobPool: [
        makeMob("hv-vong-ve", "Võng Vệ Hạch Tâm", "assets/sprites/mobs/hv-vong-ve.png", "#708a91", 1.08, "float"),
        makeMob("hv-ti-hon", "Ti Hồn Hư Võng", "assets/sprites/mobs/hv-ti-hon.png", "#5f7982", 1.04, "breathe")
      ],
      linhDiPool: [
        makeLinhDi("ld-to-vong-den", "Tơ Võng Mực Đen", "assets/sprites/linhdi/ld-to-vong-den.png", "#9b74bd", 1.12, "phase_flicker"),
        makeLinhDi("ld-hach-ngung", "Mảnh Hạch Rỉ Khí", "assets/sprites/linhdi/ld-hach-ngung.png", "#936bb8", 1.08, "phase_flicker")
      ]
    },
    "vo-thuong-hu-dien": {
      zoneId: "vo-thuong-hu-dien",
      name: "Thềm Đá Hư Điện",
      minFloor: 9,
      ambientTaintMod: 1.5,
      palette: { g0: "#1c2023", g1: "#272c30", p0: "#3d4347", p1: "#2e3338", w0: "#111417", w1: "#4e555b", tr: "#202624", wa: "#172026", fo: "#9ea8ae", ac: "#b8c6cc" },
      fog: { color: "162,172,178", alpha: 0.11 },
      propKinds: ["cracked_stele", "void_rift", "ruined_lantern", "ash_mound"],
      mobPool: [
        makeMob("vd-dien-ve", "Điện Vệ Vô Thượng", "assets/sprites/mobs/vd-dien-ve.png", "#88949c", 1.12, "prowl"),
        makeMob("vd-hu-kiem", "Hư Kiếm Tàn Ảnh", "assets/sprites/mobs/vd-hu-kiem.png", "#738088", 1.1, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-ngai-trong", "Ngai Đá Không Chủ", "assets/sprites/linhdi/ld-ngai-trong.png", "#a57bc7", 1.15, "phase_flicker"),
        makeLinhDi("ld-chuong-hu", "Chuông Hư Vô Âm", "assets/sprites/linhdi/ld-chuong-hu.png", "#9b74bd", 1.1, "phase_flicker")
      ]
    },
    "thien-ngoai-tang-vuc": {
      zoneId: "thien-ngoai-tang-vuc",
      name: "Bờ Vực Thiên Ngoại",
      minFloor: 7,
      ambientTaintMod: 1.5,
      palette: { g0: "#1c2123", g1: "#262d30", p0: "#3b4246", p1: "#2c3236", w0: "#111517", w1: "#4c5459", tr: "#1f2523", wa: "#162024", fo: "#9aa6aa", ac: "#b4c4c8" },
      fog: { color: "164,174,178", alpha: 0.11 },
      propKinds: ["void_rift", "bone_pile", "ash_mound", "cracked_stele"],
      mobPool: [
        makeMob("tn-tang-thu", "Táng Thủ Thiên Ngoại", "assets/sprites/mobs/tn-tang-thu.png", "#7f8d91", 1.12, "breathe"),
        makeMob("tn-di-khach", "Dị Khách Bờ Vực", "assets/sprites/mobs/tn-di-khach.png", "#6c7a80", 1.08, "float")
      ],
      linhDiPool: [
        makeLinhDi("ld-mo-thien-ngoai", "Mộ Bia Thiên Ngoại", "assets/sprites/linhdi/ld-mo-thien-ngoai.png", "#9b74bd", 1.14, "phase_flicker"),
        makeLinhDi("ld-tram-xe-hu", "Trạm Dừng Hư Vô", "assets/sprites/linhdi/ld-tram-xe-hu.png", "#a374c4", 1.12, "phase_flicker")
      ]
    }
  };

  function getLandmarkAt(cx, cy) {
    return LANDMARK_BY_KEY[Math.trunc(cx) + "," + Math.trunc(cy)] || null;
  }

  function getLandmarkByZoneId(zoneId) {
    return LANDMARK_BY_ZONE[String(zoneId || "")] || null;
  }

  function getBiomeProfile(zoneId) {
    return BIOME_PROFILES[String(zoneId || "")] || BIOME_PROFILES["vong-the-bien-gioi"];
  }

  return {
    RING_CONFIG: RING_CONFIG,
    LANDMARK_COORDS: LANDMARK_COORDS,
    LANDMARK_BY_KEY: LANDMARK_BY_KEY,
    LANDMARK_BY_ZONE: LANDMARK_BY_ZONE,
    BIOME_PROFILES: BIOME_PROFILES,
    getLandmarkAt: getLandmarkAt,
    getLandmarkByZoneId: getLandmarkByZoneId,
    getBiomeProfile: getBiomeProfile
  };
});
