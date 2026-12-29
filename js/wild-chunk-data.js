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
    getBiomeConfig: getBiomeConfig,
    getClusterForBiome: getClusterForBiome,
    getRingTier: getRingTier,
    getBleedForCoord: getBleedForCoord
  });
});
