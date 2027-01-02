(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.WILD_CHUNK_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // 4 cụm tile nền mặt đất — gắn 4 tile WebP 256×256 thật (giữ baseHex fallback nếu tải lỗi)
  var GROUND_CLUSTERS = Object.freeze({
    ash_earth: Object.freeze({
      id: "ash_earth",
      label: "Đất Tro Lạnh",
      hasCustomGroundTile: true,
      tileUrl: "assets/ground/ash-earth.webp",
      baseHex: "#1b2126",
      grainHex: "#273038",
      pathHex: "#363f47",
      pathEdgeHex: "#262e35",
      waterHex: "#15232b",
      waterBankHex: "#26363e",
      mudHex: "#202728",
      gravelHex: "#313940"
    }),
    moss_marsh: Object.freeze({
      id: "moss_marsh",
      label: "Đầm Rêu U Trạch",
      hasCustomGroundTile: true,
      tileUrl: "assets/ground/moss-marsh.webp",
      baseHex: "#17201c",
      grainHex: "#222f28",
      pathHex: "#2e3b33",
      pathEdgeHex: "#202b25",
      waterHex: "#101e20",
      waterBankHex: "#213634",
      mudHex: "#1c2620",
      gravelHex: "#2b3630"
    }),
    ruin_brick: Object.freeze({
      id: "ruin_brick",
      label: "Gạch Đổ Cổ Tích",
      hasCustomGroundTile: true,
      tileUrl: "assets/ground/ruin-brick.webp",
      baseHex: "#1c1f24",
      grainHex: "#292e36",
      pathHex: "#3b414a",
      pathEdgeHex: "#2a2f37",
      waterHex: "#161e28",
      waterBankHex: "#283340",
      mudHex: "#242529",
      gravelHex: "#383e46"
    }),
    blood_grove: Object.freeze({
      id: "blood_grove",
      label: "Đất Huyết Tro",
      hasCustomGroundTile: true,
      tileUrl: "assets/ground/blood-grove.webp",
      baseHex: "#221619",
      grainHex: "#301d22",
      pathHex: "#442931",
      pathEdgeHex: "#2e1c22",
      waterHex: "#190b0f",
      waterBankHex: "#261519",
      mudHex: "#211316",
      gravelHex: "#3d242a"
    })
  });

  // Ánh xạ đúng 14 biome ID thực tế từ js/outer-ring-data.js sang 4 cụm nền
  // Đã hạ trọng số công trình lớn & tường gãy trong bảng spawn chung để không tràn qua slot prop phụ
  var BIOME_MAP = Object.freeze({
    "vong-the-bien-gioi": Object.freeze({
      id: "vong-the-bien-gioi",
      name: "Hoang Dã Vọng Thê",
      clusterId: "ash_earth",
      tintHex: "#202830",
      fogWeight: 0.45,
      riverWeight: 0.48,
      mudWeight: 0.35,
      propWeights: Object.freeze({ "bia-nut": 2.4, "cay-kho": 3.5, "den-dau": 1.4, "da-reu": 3.2, "go-da": 2, "bui-lau": 3.5, "cong-lang-nat": 0.3 })
    }),
    "hu-anh-tram-lam": Object.freeze({
      id: "hu-anh-tram-lam",
      name: "Rừng Mù Hư Ảnh",
      clusterId: "moss_marsh",
      tintHex: "#192620",
      fogWeight: 0.72,
      riverWeight: 0.62,
      mudWeight: 0.58,
      propWeights: Object.freeze({ "cay-kho": 4.2, "da-reu": 3.2, "bui-lau": 4.2, "den-dau": 1.3, "go-da": 2, "mieu-do": 0.25 })
    }),
    "u-minh-co-trach": Object.freeze({
      id: "u-minh-co-trach",
      name: "Đầm Lầy U Minh",
      clusterId: "moss_marsh",
      tintHex: "#162426",
      fogWeight: 0.75,
      riverWeight: 0.78,
      mudWeight: 0.80,
      propWeights: Object.freeze({ "bui-lau": 5, "bia-nut": 1.8, "den-dau": 1.3, "cay-kho": 3.5, "da-reu": 2.5, "choi-gac-do": 0.25 })
    }),
    "quy-khoc-co-tran": Object.freeze({
      id: "quy-khoc-co-tran",
      name: "Bãi Trận Quỷ Khốc",
      clusterId: "blood_grove",
      tintHex: "#2a191e",
      fogWeight: 0.55,
      riverWeight: 0.36,
      mudWeight: 0.42,
      propWeights: Object.freeze({ "tuong-gay": 0.9, "bia-nut": 2.5, "cay-kho": 3.5, "choi-gac-do": 0.35, "go-da": 2.2, "bui-lau": 2.8, "da-reu": 2 })
    }),
    "suong-xam-co-thanh": Object.freeze({
      id: "suong-xam-co-thanh",
      name: "Ngoại Ô Sương Xám",
      clusterId: "ruin_brick",
      tintHex: "#21262c",
      fogWeight: 0.78,
      riverWeight: 0.34,
      mudWeight: 0.30,
      propWeights: Object.freeze({ "tuong-gay": 1.1, "cong-lang-nat": 0.45, "den-dau": 1.4, "bia-nut": 2.2, "choi-gac-do": 0.45, "da-reu": 3.2, "cay-kho": 2.4, "bui-lau": 2.2 })
    }),
    "co-thien-di-tich": Object.freeze({
      id: "co-thien-di-tich",
      name: "Phế Tích Cổ Thiên",
      clusterId: "ruin_brick",
      tintHex: "#23262c",
      fogWeight: 0.52,
      riverWeight: 0.32,
      mudWeight: 0.28,
      propWeights: Object.freeze({ "mieu-do": 0.5, "tuong-gay": 1.0, "bia-nut": 2.5, "go-da": 2.8, "da-reu": 3.0, "cay-kho": 2.2, "cong-lang-nat": 0.35 })
    }),
    "huyet-nguyet-te-dan": Object.freeze({
      id: "huyet-nguyet-te-dan",
      name: "Vùng Tế Huyết Nguyệt",
      clusterId: "blood_grove",
      tintHex: "#31181e",
      fogWeight: 0.62,
      riverWeight: 0.44,
      mudWeight: 0.52,
      propWeights: Object.freeze({ "bui-lau": 4.2, "mieu-do": 0.35, "bia-nut": 2.5, "den-dau": 1.4, "cay-kho": 2.8, "go-da": 2.2 })
    }),
    "hoang-tuyen-do-khau": Object.freeze({
      id: "hoang-tuyen-do-khau",
      name: "Bờ Sông Hoàng Tuyền",
      clusterId: "moss_marsh",
      tintHex: "#292418",
      fogWeight: 0.70,
      riverWeight: 0.84,
      mudWeight: 0.68,
      propWeights: Object.freeze({ "den-dau": 1.4, "bui-lau": 4.5, "cay-kho": 3.4, "bia-nut": 2.0, "choi-gac-do": 0.3, "da-reu": 2.6 })
    }),
    "vo-gian-hu-hai": Object.freeze({
      id: "vo-gian-hu-hai",
      name: "Biển Sương Vô Gián",
      clusterId: "ash_earth",
      tintHex: "#1c2030",
      fogWeight: 0.82,
      riverWeight: 0.56,
      mudWeight: 0.46,
      propWeights: Object.freeze({ "go-da": 3.6, "bia-nut": 2.4, "cay-kho": 2.8, "bui-lau": 2.8, "da-reu": 2.4, "den-dau": 1.4 })
    }),
    "thi-son-huyet-hai": Object.freeze({
      id: "thi-son-huyet-hai",
      name: "Đồi Cốt Thi Sơn",
      clusterId: "blood_grove",
      tintHex: "#321619",
      fogWeight: 0.64,
      riverWeight: 0.50,
      mudWeight: 0.58,
      propWeights: Object.freeze({ "go-da": 3.8, "cay-kho": 3.4, "bia-nut": 2.4, "tuong-gay": 0.75, "bui-lau": 3.2 })
    }),
    "phuc-to-than-mieu": Object.freeze({
      id: "phuc-to-than-mieu",
      name: "Ngoại Vi Thần Miếu",
      clusterId: "ruin_brick",
      tintHex: "#1f2823",
      fogWeight: 0.60,
      riverWeight: 0.38,
      mudWeight: 0.34,
      propWeights: Object.freeze({ "mieu-do": 0.5, "cong-lang-nat": 0.4, "den-dau": 1.4, "bia-nut": 2.4, "da-reu": 3.2, "cay-kho": 2.4, "bui-lau": 2.2, "tuong-gay": 0.9 })
    }),
    "hu-vong-hach-tam": Object.freeze({
      id: "hu-vong-hach-tam",
      name: "Vành Đai Hạch Tâm",
      clusterId: "ash_earth",
      tintHex: "#1e272b",
      fogWeight: 0.68,
      riverWeight: 0.46,
      mudWeight: 0.40,
      propWeights: Object.freeze({ "go-da": 3.2, "bia-nut": 2.4, "tuong-gay": 0.8, "choi-gac-do": 0.35, "den-dau": 1.4, "cay-kho": 2.8, "da-reu": 2.6 })
    }),
    "vo-thuong-hu-dien": Object.freeze({
      id: "vo-thuong-hu-dien",
      name: "Thềm Đá Hư Điện",
      clusterId: "ruin_brick",
      tintHex: "#24292e",
      fogWeight: 0.58,
      riverWeight: 0.30,
      mudWeight: 0.24,
      propWeights: Object.freeze({ "tuong-gay": 1.0, "mieu-do": 0.45, "cong-lang-nat": 0.4, "go-da": 3.0, "da-reu": 3.0, "bia-nut": 2.2, "den-dau": 1.4 })
    }),
    "thien-ngoai-tang-vuc": Object.freeze({
      id: "thien-ngoai-tang-vuc",
      name: "Bờ Vực Thiên Ngoại",
      clusterId: "ash_earth",
      tintHex: "#20272a",
      fogWeight: 0.66,
      riverWeight: 0.42,
      mudWeight: 0.38,
      propWeights: Object.freeze({ "go-da": 4.2, "bia-nut": 2.4, "cay-kho": 3.2, "da-reu": 2.4, "choi-gac-do": 0.35, "tuong-gay": 0.75 })
    })
  });

  // 4 vành đai theo d = max(|x|, |y|)
  var RING_TIERS = Object.freeze({
    0: Object.freeze({ id: "safe_hub", label: "Hành Trấn", maxProps: 0, maxRidges: 0, riverMult: 0, fogMult: 0 }),
    1: Object.freeze({ id: "outer_edge", label: "Vành Biên Thoáng", maxProps: 7, maxRidges: 1, riverMult: 0.65, fogMult: 0.6 }),
    2: Object.freeze({ id: "domain_belt", label: "Vành Cận Bí Cảnh", maxProps: 10, maxRidges: 2, riverMult: 0.95, fogMult: 0.95 }),
    3: Object.freeze({ id: "domain_belt", label: "Vành Cận Bí Cảnh", maxProps: 11, maxRidges: 2, riverMult: 1.0, fogMult: 1.0 }),
    4: Object.freeze({ id: "deep_wild", label: "Hoang Dã Sâu", maxProps: 13, maxRidges: 3, riverMult: 1.15, fogMult: 1.15 }),
    5: Object.freeze({ id: "deep_wild", label: "Hoang Dã Sâu", maxProps: 14, maxRidges: 3, riverMult: 1.2, fogMult: 1.2 }),
    6: Object.freeze({ id: "deep_wild", label: "Hoang Dã Sâu", maxProps: 14, maxRidges: 3, riverMult: 1.25, fogMult: 1.25 })
  });

  // Quy tắc vệt rò rỉ quanh 3 cổng Bí Cảnh (d = 2..3 lân cận)
  var BLEED_SOURCES = Object.freeze([
    Object.freeze({
      domainId: "bach-cot-thu",
      bleedTag: "bach_cot_bleed",
      cx: 2,
      cy: -2,
      radius: 1,
      boostProps: Object.freeze(["cay-kho", "bia-nut"])
    }),
    Object.freeze({
      domainId: "truong-hoc-so-3",
      bleedTag: "truong_hoc_bleed",
      cx: -2,
      cy: 2,
      radius: 1,
      boostProps: Object.freeze(["tuong-gay"])
    }),
    Object.freeze({
      domainId: "trung-tam-thuong-mai",
      bleedTag: "thuong_mai_bleed",
      cx: 2,
      cy: 2,
      radius: 1,
      boostProps: Object.freeze(["tuong-gay", "den-dau"])
    })
  ]);

  // 4 khuôn bố cục (Chunk Archetypes)
  var ARCHETYPES = Object.freeze([
    Object.freeze({ id: "crossroad", label: "Ngã Tư Lối Mòn", centerClear: 0.14, featurePool: Object.freeze(["cong-lang-nat", "den-dau", "bia-nut"]) }),
    Object.freeze({ id: "shrine_stele", label: "Gò Miếu – Bia Hoang", centerClear: 0.12, featurePool: Object.freeze(["mieu-do", "bia-nut", "den-dau"]) }),
    Object.freeze({ id: "ruined_wall", label: "Tàn Tích Tường Đổ / Chòi Gác", centerClear: 0.12, featurePool: Object.freeze(["choi-gac-do", "tuong-gay", "cong-lang-nat"]) }),
    Object.freeze({ id: "open_mist", label: "Trảng Sương Mở", centerClear: 0.16, featurePool: Object.freeze(["bui-lau", "cay-kho", "da-reu"]) })
  ]);

  // Trần mật độ công trình/kiến trúc trên Khu Hoang Dã (data-driven cho buildWildChunkLayout)
  var STRUCTURE_LIMITS = Object.freeze({
    majorIds: Object.freeze(["choi-gac-do", "cong-lang-nat", "mieu-do"]),
    wallId: "tuong-gay",
    maxPerMajorType: 1,
    majorChanceByCluster: Object.freeze({
      ash_earth: 0.35,
      moss_marsh: 0.30,
      blood_grove: 0.30,
      ruin_brick: 0.60
    }),
    maxMajorByCluster: Object.freeze({
      ash_earth: 1,
      moss_marsh: 1,
      blood_grove: 1,
      ruin_brick: 2
    }),
    rareSecondMajorChanceByCluster: Object.freeze({
      ash_earth: 0,
      moss_marsh: 0,
      blood_grove: 0,
      ruin_brick: 0.15
    }),
    archetypeLimits: Object.freeze({
      open_mist: Object.freeze({ maxMajor: 0, maxWall: 1, allow: Object.freeze([]) }),
      crossroad: Object.freeze({ maxMajor: 1, maxWall: 1, allow: Object.freeze(["cong-lang-nat"]) }),
      shrine_stele: Object.freeze({ maxMajor: 1, maxWall: 1, allow: Object.freeze(["mieu-do"]) }),
      ruined_wall: Object.freeze({ maxMajor: 1, maxWall: 2, allow: Object.freeze(["choi-gac-do", "cong-lang-nat"]) })
    }),
    minorCaps: Object.freeze({
      "den-dau": 1,
      "bia-nut": 2
    }),
    minorCapsByArchetype: Object.freeze({
      crossroad: Object.freeze({ "den-dau": 2 })
    }),
    minStructureSpacingPx: 240
  });

  // 12 prop (7 cũ + 5 sprite mới) + footprint collider chuẩn hóa theo worldSize (1600×900)
  // cong-lang-nat có 2 collider riêng ở 2 chân trụ trái–phải, chừa trống hoàn toàn vòm giữa!
  // cau-go-muc, da-nhay, bui-lau có colliders: [] (đi qua tự do).
  var PROP_DEFS = Object.freeze({
    "cau-go-muc": Object.freeze({
      slug: "cau-go-muc",
      url: "assets/props/cau-go-muc.webp",
      hasCustomAsset: true,
      layer: "ground_crossing",
      h: 98,
      anchorX: 0.5,
      anchorY: 0.5,
      shRx: 0,
      shRy: 0,
      colliders: Object.freeze([])
    }),
    "da-nhay": Object.freeze({
      slug: "da-nhay",
      url: "assets/props/da-nhay.webp",
      hasCustomAsset: true,
      layer: "ground_crossing",
      h: 70,
      anchorX: 0.5,
      anchorY: 0.5,
      shRx: 0,
      shRy: 0,
      colliders: Object.freeze([])
    }),
    "go-da": Object.freeze({
      slug: "go-da",
      url: "assets/props/go-da.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 112,
      anchorX: 0.5,
      anchorY: 0.93,
      shRx: 52,
      shRy: 14,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.018, hw: 0.048, hh: 0.024 })
      ])
    }),
    "choi-gac-do": Object.freeze({
      slug: "choi-gac-do",
      url: "assets/props/choi-gac-do.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 164,
      anchorX: 0.5,
      anchorY: 0.95,
      shRx: 42,
      shRy: 12,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.014, hw: 0.030, hh: 0.020 })
      ])
    }),
    "cong-lang-nat": Object.freeze({
      slug: "cong-lang-nat",
      url: "assets/props/cong-lang-nat.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 158,
      anchorX: 0.5,
      anchorY: 0.94,
      shRx: 56,
      shRy: 12,
      // 2 trụ trái & phải riêng biệt; khoảng giữa [-0.020 .. +0.020] (~64px) trống hoàn toàn cho nhân vật đi xuyên qua
      colliders: Object.freeze([
        Object.freeze({ dx: -0.039, dy: -0.010, hw: 0.018, hh: 0.020, part: "pillar_left" }),
        Object.freeze({ dx: 0.039, dy: -0.010, hw: 0.018, hh: 0.020, part: "pillar_right" })
      ])
    }),
    "cay-kho": Object.freeze({
      slug: "cay-kho",
      url: "assets/props/cay-kho.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 118,
      anchorX: 0.5,
      anchorY: 0.94,
      shRx: 26,
      shRy: 8,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.008, hw: 0.014, hh: 0.012 })
      ])
    }),
    "da-reu": Object.freeze({
      slug: "da-reu",
      url: "assets/props/da-reu.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 76,
      anchorX: 0.5,
      anchorY: 0.93,
      shRx: 28,
      shRy: 9,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.010, hw: 0.020, hh: 0.014 })
      ])
    }),
    "bia-nut": Object.freeze({
      slug: "bia-nut",
      url: "assets/props/bia-nut.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 96,
      anchorX: 0.5,
      anchorY: 0.94,
      shRx: 22,
      shRy: 7,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.008, hw: 0.015, hh: 0.012 })
      ])
    }),
    "den-dau": Object.freeze({
      slug: "den-dau",
      url: "assets/props/den-dau.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 90,
      anchorX: 0.5,
      anchorY: 0.95,
      shRx: 16,
      shRy: 6,
      halo: true,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.008, hw: 0.011, hh: 0.011 })
      ])
    }),
    "mieu-do": Object.freeze({
      slug: "mieu-do",
      url: "assets/props/mieu-do.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 126,
      anchorX: 0.5,
      anchorY: 0.93,
      shRx: 38,
      shRy: 12,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.014, hw: 0.030, hh: 0.019 })
      ])
    }),
    "tuong-gay": Object.freeze({
      slug: "tuong-gay",
      url: "assets/props/tuong-gay.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 84,
      anchorX: 0.5,
      anchorY: 0.94,
      shRx: 44,
      shRy: 10,
      colliders: Object.freeze([
        Object.freeze({ dx: 0, dy: -0.010, hw: 0.034, hh: 0.015 })
      ])
    }),
    "bui-lau": Object.freeze({
      slug: "bui-lau",
      url: "assets/props/bui-lau.webp",
      hasCustomAsset: true,
      layer: "standing",
      h: 74,
      anchorX: 0.5,
      anchorY: 0.92,
      shRx: 24,
      shRy: 7,
      sway: true,
      colliders: Object.freeze([])
    })
  });

  // 12 Template map hoang (4 cluster x 3 bố cục) — hasArt: false cho tới Đợt 2W.2 khi có .webp thật
  var WILD_TEMPLATES = Object.freeze([
    Object.freeze({ id: "ash-crossroad", cluster: "ash_earth", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ash-crossroad/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.34, ny: 0.32 }, { kind: "bia-nut", nx: 0.68, ny: 0.66 }]) }),
    Object.freeze({ id: "ash-watchcamp", cluster: "ash_earth", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ash-watchcamp/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.28, ny: 0.64 }, { kind: "bia-nut", nx: 0.72, ny: 0.30 }]) }),
    Object.freeze({ id: "ash-drybed", cluster: "ash_earth", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ash-drybed/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.64, ny: 0.34 }, { kind: "bia-nut", nx: 0.32, ny: 0.68 }]) }),
    Object.freeze({ id: "marsh-boardwalk", cluster: "moss_marsh", ringMin: 1, ringMax: 6, groundPath: "assets/wild/marsh-boardwalk/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.36, ny: 0.34 }, { kind: "bia-nut", nx: 0.66, ny: 0.64 }]) }),
    Object.freeze({ id: "marsh-shrine", cluster: "moss_marsh", ringMin: 1, ringMax: 6, groundPath: "assets/wild/marsh-shrine/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.30, ny: 0.36 }, { kind: "bia-nut", nx: 0.70, ny: 0.66 }]) }),
    Object.freeze({ id: "marsh-stepping", cluster: "moss_marsh", ringMin: 1, ringMax: 6, groundPath: "assets/wild/marsh-stepping/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.62, ny: 0.32 }, { kind: "bia-nut", nx: 0.34, ny: 0.66 }]) }),
    Object.freeze({ id: "ruin-alley", cluster: "ruin_brick", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ruin-alley/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.34, ny: 0.30 }, { kind: "bia-nut", nx: 0.66, ny: 0.68 }]) }),
    Object.freeze({ id: "ruin-plaza", cluster: "ruin_brick", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ruin-plaza/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.28, ny: 0.62 }, { kind: "bia-nut", nx: 0.72, ny: 0.34 }]) }),
    Object.freeze({ id: "ruin-archive", cluster: "ruin_brick", ringMin: 1, ringMax: 6, groundPath: "assets/wild/ruin-archive/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.64, ny: 0.30 }, { kind: "bia-nut", nx: 0.32, ny: 0.66 }]) }),
    Object.freeze({ id: "blood-clearing", cluster: "blood_grove", ringMin: 1, ringMax: 6, groundPath: "assets/wild/blood-clearing/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.34, ny: 0.34 }, { kind: "bia-nut", nx: 0.66, ny: 0.66 }]) }),
    Object.freeze({ id: "blood-ravine", cluster: "blood_grove", ringMin: 1, ringMax: 6, groundPath: "assets/wild/blood-ravine/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.30, ny: 0.64 }, { kind: "bia-nut", nx: 0.68, ny: 0.32 }]) }),
    Object.freeze({ id: "blood-altar", cluster: "blood_grove", ringMin: 1, ringMax: 6, groundPath: "assets/wild/blood-altar/ground.webp", hasArt: false, rle: null, portals: Object.freeze([]), poiSlots: Object.freeze([{ kind: "den-dau", nx: 0.64, ny: 0.34 }, { kind: "bia-nut", nx: 0.32, ny: 0.66 }]) })
  ]);

  var WILD_TEMPLATE_BY_ID = Object.freeze((function () {
    var m = {};
    for (var i = 0; i < WILD_TEMPLATES.length; i++) m[WILD_TEMPLATES[i].id] = WILD_TEMPLATES[i];
    return m;
  })());

  // Cấu hình Data-Driven cho Đèn Dầu Dẫn Lối & Khắc Bia Nứt (scale theo chebyshev / ringTier)
  var STELE_EVENTS = Object.freeze({
    ttlSec: 1200,
    lanternTtlSec: 1200,
    minSafeRatio: 0.15,
    lanternMindHealByRing: Object.freeze({ 1: 6, 2: 7, 3: 8, 4: 9, 5: 10, 6: 10 }),
    carveCostPctByRing: Object.freeze({ 1: 0.08, 2: 0.09, 3: 0.10, 4: 0.10, 5: 0.11, 6: 0.12 }),
    traceRewardByRing: Object.freeze({
      1: Object.freeze({ ltMin: 8, ltMax: 14, xpMult: 3 }),
      2: Object.freeze({ ltMin: 12, ltMax: 20, xpMult: 4 }),
      3: Object.freeze({ ltMin: 16, ltMax: 28, xpMult: 5 }),
      4: Object.freeze({ ltMin: 22, ltMax: 36, xpMult: 6 }),
      5: Object.freeze({ ltMin: 28, ltMax: 46, xpMult: 7 }),
      6: Object.freeze({ ltMin: 36, ltMax: 60, xpMult: 8 })
    }),
    carveMaterialPoolByRing: Object.freeze({
      1: Object.freeze(["thao-pham", "phu-duoc-bach-suong-diep", "phu-duoc-xich-duong-thao"]),
      2: Object.freeze(["thao-trung", "phu-duoc-co-mo-thao", "phu-duoc-xich-doc-dang"]),
      3: Object.freeze(["thao-thuong", "phu-duoc-muc-nhan-qua", "phu-duoc-hoa-cot-sam"]),
      4: Object.freeze(["thao-linh", "phu-duoc-han-tuy-lien", "herb-huyet-linh-chi"]),
      5: Object.freeze(["thao-dia", "phu-duoc-huyen-bang-hoa", "phu-duoc-hon-anh-chi"]),
      6: Object.freeze(["thao-thien", "phu-duoc-tich-tan-huong", "herb-quy-dien-hoa"])
    }),
    eliteFoeNames: Object.freeze([
      "Bia Hồn Cổ Sát",
      "Khắc Văn Dị Ảnh",
      "Thủ Bia U Linh",
      "Huyết Ấn Tàn Phách"
    ])
  });

  function _wildHash01(seed, cx, cy, salt) {
    var g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : null);
    if (g && g.OUTER_RING_GEN && typeof g.OUTER_RING_GEN.hash2D === "function") {
      return g.OUTER_RING_GEN.hash2D(seed, cx, cy, salt);
    }
    var s = String(Math.trunc(Number(seed) || 1)) + "|" + String(Math.trunc(Number(cx) || 0)) + "|" + String(Math.trunc(Number(cy) || 0)) + "|" + String(salt || "");
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function selectWildTemplate(worldSeed, cx, cy, cluster, ringTier) {
    var clId = (typeof cluster === "string") ? cluster : (cluster && cluster.id ? cluster.id : "ash_earth");
    var ring = Math.max(1, Math.min(6, Math.max(Math.abs(Math.trunc(Number(cx) || 0)), Math.abs(Math.trunc(Number(cy) || 0)))));
    if (ringTier && Number.isFinite(Number(ringTier.ring))) ring = Math.trunc(Number(ringTier.ring));
    var pool = [];
    for (var i = 0; i < WILD_TEMPLATES.length; i++) {
      var tpl = WILD_TEMPLATES[i];
      if (tpl.cluster === clId && ring >= tpl.ringMin && ring <= tpl.ringMax) {
        pool.push(tpl);
      }
    }
    if (!pool.length) {
      for (var j = 0; j < WILD_TEMPLATES.length; j++) {
        if (WILD_TEMPLATES[j].cluster === clId) pool.push(WILD_TEMPLATES[j]);
      }
    }
    if (!pool.length) pool.push(WILD_TEMPLATES[0]);
    var idx = Math.floor(_wildHash01(worldSeed, cx, cy, "wildTplPick") * pool.length) % pool.length;
    var chosen = pool[idx] || WILD_TEMPLATES[0];
    var flipX = _wildHash01(worldSeed, cx, cy, "wildTplFlipX") >= 0.5;
    return {
      templateId: chosen.id,
      flipX: flipX,
      hasArt: Boolean(chosen.hasArt),
      groundPath: chosen.groundPath,
      template: chosen
    };
  }

  function mirrorGridX(grid80x45, colsOpt, rowsOpt) {
    var cols = Number(colsOpt) || 80;
    var rows = Number(rowsOpt) || 45;
    var out = new Uint8Array(cols * rows);
    if (!grid80x45 || !grid80x45.length) return out;
    for (var r = 0; r < rows; r++) {
      var rowOff = r * cols;
      for (var c = 0; c < cols; c++) {
        out[rowOff + (cols - 1 - c)] = grid80x45[rowOff + c] || 0;
      }
    }
    return out;
  }

  function _distPtSeg2(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    if (l2 <= 1e-9) return Math.hypot(px - ax, py - ay);
    var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function _ptInPoly(nx, ny, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1];
      var xj = pts[j][0], yj = pts[j][1];
      var inter = ((yi > ny) !== (yj > ny)) && (nx < (xj - xi) * (ny - yi) / ((yj - yi) || 1e-9) + xi);
      if (inter) inside = !inside;
    }
    return inside;
  }

  function rasterizeWildChunkToGrid(zone) {
    var COLS = 80, ROWS = 45;
    var g = new Uint8Array(COLS * ROWS);
    if (!zone) return g;

    var tzs = Array.isArray(zone.terrainZones) ? zone.terrainZones : [];
    var crossings = Array.isArray(zone.crossings) ? zone.crossings : [];
    var colliders = Array.isArray(zone.colliders) ? zone.colliders : [];
    var exitEdges = zone.exitEdges || { N: true, S: true, W: true, E: true };
    var pathEdges = zone.pathEdges || {};

    // 1) Sông (2), nước nông & bùn (3)
    for (var r = 0; r < ROWS; r++) {
      var ny = (r + 0.5) / ROWS;
      for (var c = 0; c < COLS; c++) {
        var nx = (c + 0.5) / COLS;
        var code = 0;
        for (var zi = 0; zi < tzs.length; zi++) {
          var tz = tzs[zi];
          if (!tz) continue;
          if (tz.kind === "river" && Array.isArray(tz.pts) && tz.pts.length >= 2) {
            var halfW = (Number(tz.width) || 0.068) * 0.52;
            for (var s = 0; s < tz.pts.length - 1; s++) {
              if (_distPtSeg2(nx, ny, tz.pts[s][0], tz.pts[s][1], tz.pts[s + 1][0], tz.pts[s + 1][1]) <= halfW) {
                code = 2;
                break;
              }
            }
            if (code === 2) break;
          } else if ((tz.kind === "shallow_water" || tz.kind === "mud") && code === 0) {
            var rx = Math.max(0.01, Number(tz.rx) || 0.06);
            var ry = Math.max(0.01, Number(tz.ry) || 0.045);
            if (Math.hypot((nx - tz.cx) / rx, (ny - tz.cy) / ry) <= 1.0) {
              code = 3;
            }
          }
        }
        g[r * COLS + c] = code;
      }
    }

    // 2) Ghi đè cầu gỗ mục & đá nhảy về 0 (đi qua tự do)
    for (var ci = 0; ci < crossings.length; ci++) {
      var cr = crossings[ci];
      if (!cr) continue;
      var crx = Math.max(0.04, Number(cr.rx) || 0.065) * 1.08;
      var cry = Math.max(0.035, Number(cr.ry) || 0.05) * 1.08;
      var c0 = Math.max(0, Math.floor((cr.nx - crx) * COLS));
      var c1 = Math.min(COLS - 1, Math.ceil((cr.nx + crx) * COLS));
      var r0 = Math.max(0, Math.floor((cr.ny - cry) * ROWS));
      var r1 = Math.min(ROWS - 1, Math.ceil((cr.ny + cry) * ROWS));
      for (var rr = r0; rr <= r1; rr++) {
        for (var cc = c0; cc <= c1; cc++) {
          var cxn = (cc + 0.5) / COLS, cyn = (rr + 0.5) / ROWS;
          if (Math.hypot((cxn - cr.nx) / crx, (cyn - cr.ny) / cry) <= 1.05) {
            g[rr * COLS + cc] = 0;
          }
        }
      }
    }

    // 3) Chân đế props / colliders -> 1 (cứng; cong-lang-nat tách 2 trụ nên vòm giữa vẫn 0)
    for (var ki = 0; ki < colliders.length; ki++) {
      var col = colliders[ki];
      if (!col) continue;
      if (Array.isArray(col.pts) && col.pts.length >= 3) {
        var minX = 1, maxX = 0, minY = 1, maxY = 0;
        for (var pi = 0; pi < col.pts.length; pi++) {
          if (col.pts[pi][0] < minX) minX = col.pts[pi][0];
          if (col.pts[pi][0] > maxX) maxX = col.pts[pi][0];
          if (col.pts[pi][1] < minY) minY = col.pts[pi][1];
          if (col.pts[pi][1] > maxY) maxY = col.pts[pi][1];
        }
        var kc0 = Math.max(0, Math.floor(minX * COLS));
        var kc1 = Math.min(COLS - 1, Math.ceil(maxX * COLS));
        var kr0 = Math.max(0, Math.floor(minY * ROWS));
        var kr1 = Math.min(ROWS - 1, Math.ceil(maxY * ROWS));
        for (var kr = kr0; kr <= kr1; kr++) {
          for (var kc = kc0; kc <= kc1; kc++) {
            if (_ptInPoly((kc + 0.5) / COLS, (kr + 0.5) / ROWS, col.pts)) {
              g[kr * COLS + kc] = 1;
            }
          }
        }
      } else if (col.x != null && col.y != null && col.w != null && col.h != null) {
        var bc0 = Math.max(0, Math.floor(col.x * COLS));
        var bc1 = Math.min(COLS - 1, Math.ceil((col.x + col.w) * COLS));
        var br0 = Math.max(0, Math.floor(col.y * ROWS));
        var br1 = Math.min(ROWS - 1, Math.ceil((col.y + col.h) * ROWS));
        for (var br = br0; br <= br1; br++) {
          for (var bc = bc0; bc <= bc1; bc++) {
            g[br * COLS + bc] = 1;
          }
        }
      }
    }

    // 4) Khóa biên đóng (exitEdges[dir] === false) và đảm bảo dải cửa >= 6 ô cho biên mở
    if (!exitEdges.N) { for (var cn = 0; cn < COLS; cn++) g[cn] = 1; }
    if (!exitEdges.S) { for (var cs = 0; cs < COLS; cs++) g[(ROWS - 1) * COLS + cs] = 1; }
    if (!exitEdges.W) { for (var rw = 0; rw < ROWS; rw++) g[rw * COLS] = 1; }
    if (!exitEdges.E) { for (var re = 0; re < ROWS; re++) g[re * COLS + (COLS - 1)] = 1; }

    var openGates = [];
    var carveGate = function (dir, tVal) {
      var t = Number.isFinite(Number(tVal)) ? Number(tVal) : 0.5;
      if (dir === "N" || dir === "S") {
        var centerC = Math.max(4, Math.min(COLS - 5, Math.floor(t * COLS)));
        var rStart = dir === "N" ? 0 : ROWS - 2;
        var rEnd = dir === "N" ? 1 : ROWS - 1;
        for (var rr2 = rStart; rr2 <= rEnd; rr2++) {
          for (var cc2 = centerC - 3; cc2 <= centerC + 3; cc2++) {
            if (cc2 >= 1 && cc2 <= COLS - 2) g[rr2 * COLS + cc2] = 0;
          }
        }
        openGates.push({ dir: dir, col: centerC, row: dir === "N" ? 1 : ROWS - 2 });
      } else {
        var centerR = Math.max(4, Math.min(ROWS - 5, Math.floor(t * ROWS)));
        var cStart = dir === "W" ? 0 : COLS - 2;
        var cEnd = dir === "W" ? 1 : COLS - 1;
        for (var rr3 = centerR - 3; rr3 <= centerR + 3; rr3++) {
          for (var cc3 = cStart; cc3 <= cEnd; cc3++) {
            if (rr3 >= 1 && rr3 <= ROWS - 2) g[rr3 * COLS + cc3] = 0;
          }
        }
        openGates.push({ dir: dir, col: dir === "W" ? 1 : COLS - 2, row: centerR });
      }
    };
    if (exitEdges.N) carveGate("N", pathEdges.N);
    if (exitEdges.S) carveGate("S", pathEdges.S);
    if (exitEdges.W) carveGate("W", pathEdges.W);
    if (exitEdges.E) carveGate("E", pathEdges.E);

    // 5) Bảo đảm spawn an toàn & chạy BFS kiểm thông từ spawn tới mọi cửa biên mở
    var sp = zone.spawn || { nx: 0.5, ny: 0.5 };
    var sc = Math.max(2, Math.min(COLS - 3, Math.floor((Number(sp.nx) || 0.5) * COLS)));
    var sr = Math.max(2, Math.min(ROWS - 3, Math.floor((Number(sp.ny) || 0.5) * ROWS)));
    for (var dsr = -1; dsr <= 1; dsr++) {
      for (var dsc = -1; dsc <= 1; dsc++) {
        if (g[(sr + dsr) * COLS + (sc + dsc)] === 1 || g[(sr + dsr) * COLS + (sc + dsc)] === 2) {
          g[(sr + dsr) * COLS + (sc + dsc)] = 0;
        }
      }
    }

    var canStand = function (cc, rr) {
      if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) return false;
      var v = g[rr * COLS + cc];
      return v === 0 || v === 3 || v === 4;
    };
    var runBfs = function () {
      var vis = new Uint8Array(COLS * ROWS);
      var qc = new Int16Array(COLS * ROWS);
      var qr = new Int16Array(COLS * ROWS);
      var head = 0, tail = 0;
      vis[sr * COLS + sc] = 1;
      qc[tail] = sc; qr[tail] = sr; tail++;
      var dc4 = [1, -1, 0, 0], dr4 = [0, 0, 1, -1];
      while (head < tail) {
        var cc = qc[head], rr = qr[head]; head++;
        for (var d = 0; d < 4; d++) {
          var nc = cc + dc4[d], nr = rr + dr4[d];
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          var ni = nr * COLS + nc;
          if (!vis[ni] && canStand(nc, nr)) {
            vis[ni] = 1;
            qc[tail] = nc; qr[tail] = nr; tail++;
          }
        }
      }
      return vis;
    };

    var vis = runBfs();
    for (var gi = 0; gi < openGates.length; gi++) {
      var gt = openGates[gi];
      if (!vis[gt.row * COLS + gt.col]) {
        // Mở hành lang 0 rộng 3 ô thẳng từ spawn tới cửa biên bị kẹt
        var steps = Math.max(Math.abs(gt.col - sc), Math.abs(gt.row - sr), 1);
        for (var stp = 0; stp <= steps; stp++) {
          var fc = Math.round(sc + (gt.col - sc) * (stp / steps));
          var fr = Math.round(sr + (gt.row - sr) * (stp / steps));
          for (var dr2 = -1; dr2 <= 1; dr2++) {
            for (var dc2 = -1; dc2 <= 1; dc2++) {
              var nc2 = fc + dc2, nr2 = fr + dr2;
              if (nc2 >= 1 && nc2 <= COLS - 2 && nr2 >= 1 && nr2 <= ROWS - 2) {
                g[nr2 * COLS + nc2] = 0;
              }
            }
          }
        }
        vis = runBfs();
      }
    }

    return g;
  }

  function getBiomeConfig(biomeId) {
    var k = String(biomeId || "");
    return Object.prototype.hasOwnProperty.call(BIOME_MAP, k)
      ? BIOME_MAP[k]
      : BIOME_MAP["vong-the-bien-gioi"];
  }

  function getClusterForBiome(biomeId) {
    var b = getBiomeConfig(biomeId);
    return GROUND_CLUSTERS[b.clusterId] || GROUND_CLUSTERS.ash_earth;
  }

  function getRingTier(cx, cy) {
    var d = Math.max(Math.abs(Math.trunc(Number(cx) || 0)), Math.abs(Math.trunc(Number(cy) || 0)));
    if (d <= 0) return RING_TIERS[0];
    if (d >= 6) return RING_TIERS[6];
    return RING_TIERS[d] || RING_TIERS[1];
  }

  function getBleedForCoord(cx, cy) {
    var x = Math.trunc(Number(cx) || 0);
    var y = Math.trunc(Number(cy) || 0);
    var d = Math.max(Math.abs(x), Math.abs(y));
    if (d < 2 || d > 3) return null;
    for (var i = 0; i < BLEED_SOURCES.length; i++) {
      var s = BLEED_SOURCES[i];
      if (Math.max(Math.abs(x - s.cx), Math.abs(y - s.cy)) <= s.radius) {
        return s;
      }
    }
    return null;
  }

  return Object.freeze({
    EDGE_MARGIN: 0.12,
    GROUND_CLUSTERS: GROUND_CLUSTERS,
    BIOME_MAP: BIOME_MAP,
    RING_TIERS: RING_TIERS,
    BLEED_SOURCES: BLEED_SOURCES,
    ARCHETYPES: ARCHETYPES,
    STRUCTURE_LIMITS: STRUCTURE_LIMITS,
    PROP_DEFS: PROP_DEFS,
    WILD_TEMPLATES: WILD_TEMPLATES,
    WILD_TEMPLATE_BY_ID: WILD_TEMPLATE_BY_ID,
    STELE_EVENTS: STELE_EVENTS,
    selectWildTemplate: selectWildTemplate,
    mirrorGridX: mirrorGridX,
    rasterizeWildChunkToGrid: rasterizeWildChunkToGrid,
    getBiomeConfig: getBiomeConfig,
    getClusterForBiome: getClusterForBiome,
    getRingTier: getRingTier,
    getBleedForCoord: getBleedForCoord
  });
});
