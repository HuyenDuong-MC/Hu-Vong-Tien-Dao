(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.DOMAIN_MAP_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // 3 Bí Cảnh Đặc Biệt (Lô 9D) — tọa độ chuẩn hóa 0..1 (tỉ lệ 16:9), sẵn sàng lồng nền WebP sau này.
  // Tọa độ cổng Vòng Ngoài (R=6): nằm ngoài vùng đệm d <= 1 và KHÔNG trùng bất kỳ Điểm Mốc nào trong 15 map có sẵn.
  var SPECIAL_DOMAIN_MAPS = Object.freeze({
    "bach-cot-thu": {
      id: "bach-cot-thu",
      name: "Bạch Cốt Thụ",
      subtitle: "Bí Cảnh Linh Dị • Gốc Cây Xương Trắng",
      linkedGhostId: "quy-nhan",
      portalCoord: { cx: 2, cy: -2 },
      portalKey: "2,-2",
      portalName: "Khe Nứt Bạch Cốt Thụ",
      portalWarning: "Sương đen đặc quánh mùi máu cũ — phía trước hiện lên tán cây xương trắng treo ngược bóng người.",
      assetBasePath: "assets/domains/bach-cot-thu_base.webp",
      hasCustomAsset: true,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      spawn: { nx: 0.50, ny: 0.80, facing: "up" },
      fallbackPalette: {
        bg: "#07080a",
        floor0: "#1c1f22",
        floor1: "#25292d",
        grout: "#101215",
        bone0: "#cfc7b8",
        bone1: "#9d9484",
        boneShadow: "#4a453e",
        blood: "#4a0c12",
        crimson: "#d92638",
        rust: "#703a28",
        fog: "120,130,140",
        accent: "#b84b5c"
      },
      fog: { color: "110,118,128", alpha: 0.14 },
      loreDesc:
        "Giữa khoảng sân đá nứt trồi lên một cây bạch cốt trắng bệch, trên cành treo lơ lửng những lớp da người và xác khô rách nát. Giữa thân cây, một bóng đen cao khoảng 4m bị treo ngược đầu chúc xuống đất, ngực bị một cây đinh quan tài sắt rỉ sét to bằng cánh tay găm xuyên qua, từng giọt máu đen tí tách nhỏ xuống nền đá.",
      colliders: [
        // Ôm chặt gốc thân & cụm rễ dày chính giữa (giữ thoáng hoàn toàn 2 cánh trái/phải và sân trước)
        { id: "bct-trunk-core", kind: "wall", pts: [[0.40, 0.04], [0.60, 0.04], [0.61, 0.48], [0.57, 0.58], [0.43, 0.58], [0.39, 0.48]] },
        { id: "bct-north-void", kind: "wall", pts: [[0, 0], [1, 0], [1, 0.28], [0, 0.28]] },
        { id: "bct-west-edge", kind: "wall", pts: [[0, 0.28], [0.05, 0.28], [0.05, 1], [0, 1]] },
        { id: "bct-east-edge", kind: "wall", pts: [[0.95, 0.28], [1, 0.28], [1, 1], [0.95, 1]] },
        { id: "bct-south-left", kind: "wall", pts: [[0.05, 0.89], [0.43, 0.89], [0.43, 1], [0.05, 1]] },
        { id: "bct-south-right", kind: "wall", pts: [[0.57, 0.89], [0.95, 0.89], [0.95, 1], [0.57, 1]] }
      ],
      exitZones: [
        { id: "exit-bach-cot-thu", name: "Khe Nứt Lối Ra", nx: 0.50, ny: 0.93, radius: 0.068, hint: "Rời khỏi Bạch Cốt Thụ về Vòng Ngoài" }
      ],
      entityTrigger: {
        id: "ent-bach-cot-thu-quy-nhan",
        kind: "domain_entity",
        ghostId: "quy-nhan",
        name: "Bóng Đen Treo Ngược • Quỷ Nhãn",
        nx: 0.50,
        ny: 0.65,
        radius: 0.085,
        interactionRadius: 0.085,
        hint: "Tiếp cận chân gốc Bạch Cốt Thụ — đối diện Quỷ Nhãn"
      },
      clueMarks: [
        {
          id: "clue-bct-blood",
          label: "Vũng Máu Đen & Đinh Quan Tài",
          nx: 0.32,
          ny: 0.69,
          radius: 0.055,
          text: "Máu đen nhỏ giọt tí tách từ cây đinh quan tài sắt rỉ sét găm xuyên ngực bóng đen cao 4m treo ngược trên thân cây bạch cốt."
        },
        {
          id: "clue-bct-gaze",
          label: "Dấu Cào Dưới Rễ Xương",
          nx: 0.68,
          ny: 0.69,
          radius: 0.055,
          text: "Dòng chữ cào vội trên phiến đá: «Con mắt đỏ dò xét theo CHUYỂN ĐỘNG — đứng im tuyệt đối thì nó mù, cử động dù chỉ một chút sẽ bị khóa ngay.»"
        }
      ],
      lightZones: [],
      shadowZones: []
    },

    "truong-hoc-so-3": {
      id: "truong-hoc-so-3",
      name: "Trường Học Số 3",
      subtitle: "Bí Cảnh Linh Dị • Hành Lang Tầng Bỏ Hoang",
      linkedGhostId: "quy-go-cua",
      portalCoord: { cx: -2, cy: 2 },
      portalKey: "-2,2",
      portalName: "Cổng Sắt Trường Học Số 3",
      portalWarning: "Tiếng gõ cửa khô khốc vọng ra sau lớp sương úa vàng — hành lang lớp học không một bóng người.",
      assetBasePath: "assets/domains/truong-hoc-so-3_base.webp",
      hasCustomAsset: true,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      spawn: { nx: 0.60, ny: 0.70, facing: "up" },
      fallbackPalette: {
        bg: "#0b0b0a",
        wall0: "#5d5744",
        wall1: "#3e3c31",
        floor0: "#474740",
        floor1: "#595547",
        grout: "#262622",
        doorWood: "#4f4637",
        redDoor: "#5f1d21",
        redDoorFrame: "#3b1114",
        deskWood: "#5c4028",
        chalk: "#e5e3d8",
        puddle: "#293335",
        fog: "148,142,118",
        accent: "#9b74bd"
      },
      fog: { color: "145,138,116", alpha: 0.11 },
      loreDesc:
        "Hành lang lớp học cũ phủ đầy vữa bong tróc và bàn ghế đổ ngổn ngang dọc hai bên tường. Ở giữa tường Bắc, cánh cửa gỗ đỏ khép hờ mở vào khoảng tối sâu hun hút; dưới nền gạch còn hằn rõ vạch phấn trắng «ĐỪNG MỞ».",
      colliders: [
        // Tường Bắc dãy cửa lớp (khớp đúng mép chân tường ảnh WebP)
        { id: "th3-north-wall", kind: "wall", pts: [[0, 0], [1, 0], [1, 0.335], [0, 0.335]] },
        // Dãy bàn rìa Tây ôm sát mép bàn ghế đổ
        { id: "th3-west-desks", kind: "wall", pts: [[0, 0.335], [0.125, 0.335], [0.125, 0.84], [0, 0.84]] },
        // Dãy bàn rìa Nam
        { id: "th3-south-desks", kind: "wall", pts: [[0, 0.83], [0.61, 0.83], [0.61, 1], [0, 1]] },
        // Dãy bàn rìa Đông
        { id: "th3-east-desks", kind: "wall", pts: [[0.84, 0.335], [1, 0.335], [1, 0.665], [0.84, 0.665]] },
        // Lan can cầu thang Đông Nam
        { id: "th3-stair-rail", kind: "wall", pts: [[0.75, 0.665], [1, 0.665], [1, 0.76], [0.75, 0.76]] }
      ],
      exitZones: [
        { id: "exit-truong-hoc-so-3", name: "Cầu Thang Tối Đông Nam", nx: 0.84, ny: 0.88, radius: 0.072, hint: "Xuống cầu thang tối rời Trường Học Số 3" }
      ],
      entityTrigger: {
        id: "ent-truong-hoc-quy-go-cua",
        kind: "domain_entity",
        ghostId: "quy-go-cua",
        name: "Cánh Cửa Đỏ Khép Hờ • Quỷ Gõ Cửa",
        nx: 0.565,
        ny: 0.39,
        radius: 0.068,
        interactionRadius: 0.072,
        hint: "Tiếp cận cánh cửa gỗ đỏ — đối diện Quỷ Gõ Cửa"
      },
      clueMarks: [
        {
          id: "clue-th3-chalk",
          label: "Vạch Phấn «ĐỪNG MỞ»",
          nx: 0.40,
          ny: 0.44,
          radius: 0.055,
          text: "Dòng phấn trắng nguệch ngoạc trước khe cửa đỏ: «ĐỪNG MỞ» — ai đáp lời lúc tiếng gõ vang lên sẽ bị âm khí xé nát Tâm/Phế."
        },
        {
          id: "clue-th3-knock",
          label: "Dấu Vết 3 Tiếng Gõ Khô",
          nx: 0.25,
          ny: 0.58,
          radius: 0.055,
          text: "Trên mặt bàn gỗ còn khắc ba vết móng sâu hoắm: «Cốc... cốc... cốc...» — khi 3 nhịp gõ đang vang, hãy im lặng Hạ Khí chờ tiếng gõ lắng xuống."
        }
      ],
      lightZones: [],
      shadowZones: []
    },

    "trung-tam-thuong-mai": {
      id: "trung-tam-thuong-mai",
      name: "Trung Tâm Thương Mại",
      subtitle: "Bí Cảnh Linh Dị • Sảnh Tối Đèn Tuýp Lạnh",
      linkedGhostId: "vo-dau-quy-anh",
      portalCoord: { cx: 2, cy: 2 },
      portalKey: "2,2",
      portalName: "Cửa Cuốn Trung Tâm Thương Mại",
      portalWarning: "Ánh đèn tuýp xanh lạnh nhấp nháy sau khe cửa cuốn rỉ sét — những ma-nơ-canh không đầu đứng lặng hai bên sảnh.",
      assetBasePath: "assets/domains/trung-tam-thuong-mai_base.webp",
      hasCustomAsset: true,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      spawn: { nx: 0.50, ny: 0.72, facing: "up" },
      fallbackPalette: {
        bg: "#090b0e",
        wall0: "#2b3036",
        wall1: "#1a1e23",
        shutter: "#35393e",
        rust: "#5e3627",
        floor0: "#353b40",
        floor1: "#454e55",
        grout: "#1e2226",
        lightCool: "152,216,232",
        shadowDeep: "6,8,12",
        talisman: "#c29c4b",
        glass: "#6e8b99",
        mannequin: "#b7b3a8",
        fog: "110,132,146",
        accent: "#8e6eb3"
      },
      fog: { color: "105,126,142", alpha: 0.12 },
      loreDesc:
        "Sảnh thương mại bỏ hoang lạnh ngắt: thang cuốn rỉ sét đổ sập góc Tây Bắc, quầy kính vỡ vụn góc Đông Bắc, các cửa cuốn dán đầy bùa giấy vàng ngả màu. Hai dãy đèn tuýp lạnh bên tường Tây–Đông chỉ soi sáng được hai dải rìa, bỏ mặc trung tâm sảnh chìm trong bóng tối sâu.",
      colliders: [
        // Tường cửa cuốn Bắc
        { id: "tttm-north-shutters", kind: "wall", pts: [[0, 0], [1, 0], [1, 0.245], [0, 0.245]] },
        // Thang cuốn hỏng Tây Bắc (ôm sát khối thang cuốn thật)
        { id: "tttm-escalator-nw", kind: "wall", pts: [[0.10, 0.03], [0.335, 0.03], [0.335, 0.415], [0.10, 0.415]] },
        // Quầy kính vỡ Đông Bắc (ôm sát tủ kính vỡ thật)
        { id: "tttm-glass-ne", kind: "wall", pts: [[0.685, 0.21], [0.865, 0.21], [0.865, 0.405], [0.685, 0.405]] },
        // Vách cửa cuốn & hàng ma-nơ-canh cụt đầu rìa Tây
        { id: "tttm-west-mannequins", kind: "wall", pts: [[0, 0.245], [0.155, 0.245], [0.155, 0.82], [0, 0.82]] },
        // Vách cửa cuốn & hàng ma-nơ-canh cụt đầu rìa Đông
        { id: "tttm-east-mannequins", kind: "wall", pts: [[0.845, 0.245], [1, 0.245], [1, 0.82], [0.845, 0.82]] },
        // Tường Nam chừa khe cửa cuốn kéo hé ở giữa
        { id: "tttm-south-left", kind: "wall", pts: [[0, 0.81], [0.42, 0.81], [0.42, 1], [0, 1]] },
        { id: "tttm-south-right", kind: "wall", pts: [[0.58, 0.81], [1, 0.81], [1, 1], [0.58, 1]] }
      ],
      exitZones: [
        { id: "exit-trung-tam-thuong-mai", name: "Khe Cửa Cuốn Kéo Hé", nx: 0.50, ny: 0.90, radius: 0.068, hint: "Chui qua khe cửa cuốn rời Trung Tâm Thương Mại" }
      ],
      entityTrigger: {
        id: "ent-tttm-vo-dau-quy-anh",
        kind: "domain_entity",
        ghostId: "vo-dau-quy-anh",
        name: "Ranh Sáng–Tối • Vô Đầu Quỷ Ảnh",
        nx: 0.50,
        ny: 0.52,
        radius: 0.072,
        interactionRadius: 0.076,
        hint: "Tiến vào giao ranh sáng–tối giữa sảnh — đối diện Vô Đầu Quỷ Ảnh"
      },
      clueMarks: [
        {
          id: "clue-tttm-mannequin",
          label: "Ma-nơ-canh Cụt Cổ Dưới Đèn Tuýp",
          nx: 0.22,
          ny: 0.55,
          radius: 0.055,
          text: "Những ma-nơ-canh cụt cổ đứng sát vệt sáng đèn tuýp lạnh — bóng dưới chân chúng bị tách rời khỏi vũng tối giữa sảnh."
        },
        {
          id: "clue-tttm-talisman",
          label: "Mảnh Bùa Vàng & Mảnh Kính Vỡ",
          nx: 0.74,
          ny: 0.52,
          radius: 0.055,
          text: "Bùa giấy trên cửa cuốn ghi: «Đừng lặp lại bước cũ trong bóng tối — giữ ánh sáng tách bóng khỏi gáy trước khi bị nó chồng khít.»"
        }
      ],
      lightZones: [
        { id: "light-west-tube", nx: 0.19, ny: 0.48, rx: 0.15, ry: 0.24, label: "Vệt Đèn Tuýp Tây" },
        { id: "light-east-tube", nx: 0.81, ny: 0.48, rx: 0.15, ry: 0.24, label: "Vệt Đèn Tuýp Đông" }
      ],
      shadowZones: [
        { id: "shadow-center-atrium", nx: 0.50, ny: 0.50, rx: 0.23, ry: 0.25, label: "Vũng Tối Sâu Giữa Sảnh" }
      ]
    }
  });

  var DOMAIN_BY_PORTAL = {};
  var DOMAIN_IDS = Object.keys(SPECIAL_DOMAIN_MAPS);
  for (var i = 0; i < DOMAIN_IDS.length; i++) {
    var d = SPECIAL_DOMAIN_MAPS[DOMAIN_IDS[i]];
    DOMAIN_BY_PORTAL[d.portalKey] = d;
  }

  function getDomainMapById(id) {
    var key = String(id || "").trim();
    return SPECIAL_DOMAIN_MAPS[key] || null;
  }

  function getDomainPortalAt(coordOrCx, cyOpt) {
    var key = "";
    if (typeof coordOrCx === "string") {
      key = coordOrCx.trim();
    } else if (coordOrCx && typeof coordOrCx === "object") {
      key = Math.trunc(Number(coordOrCx.cx)) + "," + Math.trunc(Number(coordOrCx.cy));
    } else if (Number.isFinite(Number(coordOrCx)) && Number.isFinite(Number(cyOpt))) {
      key = Math.trunc(Number(coordOrCx)) + "," + Math.trunc(Number(cyOpt));
    }
    return DOMAIN_BY_PORTAL[key] || null;
  }

  function listSpecialDomains() {
    return DOMAIN_IDS.map(function (id) { return SPECIAL_DOMAIN_MAPS[id]; });
  }

  function buildDomainZoneConfig(domainId) {
    var d = getDomainMapById(domainId);
    if (!d) return null;
    var ents = [];
    if (d.entityTrigger) {
      ents.push(Object.assign({}, d.entityTrigger, { domainId: d.id }));
    }
    if (Array.isArray(d.clueMarks)) {
      for (var c = 0; c < d.clueMarks.length; c++) {
        var cm = d.clueMarks[c];
        ents.push({
          id: cm.id,
          kind: "domain_clue",
          domainId: d.id,
          name: cm.label,
          text: cm.text,
          nx: cm.nx,
          ny: cm.ny,
          radius: cm.radius || 0.055,
          hint: "Khảo sát manh mối: " + cm.label
        });
      }
    }
    if (Array.isArray(d.exitZones)) {
      for (var e = 0; e < d.exitZones.length; e++) {
        var ex = d.exitZones[e];
        ents.push({
          id: ex.id,
          kind: "domain_exit",
          domainId: d.id,
          name: ex.name,
          nx: ex.nx,
          ny: ex.ny,
          radius: ex.radius || 0.068,
          hint: ex.hint || "Rời khỏi Bí Cảnh"
        });
      }
    }
    return {
      id: "domain:" + d.id,
      domainId: d.id,
      name: d.name,
      subtitle: d.subtitle,
      isLayered: true,
      isSpecialDomain: true,
      isWildChunk: false,
      structuresAbove: false,
      layoutVersion: 1,
      worldAspect: d.worldAspect || (16 / 9),
      worldSize: { w: d.worldSize.w, h: d.worldSize.h },
      spawn: Object.assign({}, d.spawn),
      palette: {
        g0: d.fallbackPalette.floor0 || "#1c1f22",
        g1: d.fallbackPalette.floor1 || "#25292d",
        p0: d.fallbackPalette.floor1 || "#2f353b",
        p1: d.fallbackPalette.floor0 || "#1f2428",
        w0: d.fallbackPalette.bg || "#090b0e",
        w1: d.fallbackPalette.wall0 || "#3a3f46",
        tr: d.fallbackPalette.wall1 || "#1d2226",
        wa: d.fallbackPalette.puddle || "#131c20",
        fo: d.fallbackPalette.accent || "#9b74bd",
        ac: d.fallbackPalette.accent || "#9b74bd"
      },
      fog: d.fog || { color: "120,128,136", alpha: 0.12 },
      colliders: d.colliders.slice(),
      entities: ents,
      lights: [],
      outerCoord: { cx: d.portalCoord.cx, cy: d.portalCoord.cy },
      exitEdges: null,
      domainData: d
    };
  }

  function getDomainPortalStatus(domainId, clearedChunks, nowMs) {
    var id = String(domainId || "").trim();
    var map = clearedChunks && typeof clearedChunks === "object" ? clearedChunks : null;
    var val = (id && map) ? map["domain_portal:" + id] : null;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var sealed = val === true || (Number.isFinite(Number(val)) && Number(val) > now);
    return {
      domainId: id,
      sealed: sealed,
      tagLabel: sealed ? "Đã Phong Ấn — Vào xem cảnh" : "Bí Cảnh — Chưa Phong Ấn",
      actionLabel: sealed ? "Vào xem cảnh" : "Bước vào Bí Cảnh"
    };
  }

  return {
    SPECIAL_DOMAIN_MAPS: SPECIAL_DOMAIN_MAPS,
    DOMAIN_IDS: DOMAIN_IDS,
    getDomainMapById: getDomainMapById,
    getDomainPortalAt: getDomainPortalAt,
    listSpecialDomains: listSpecialDomains,
    buildDomainZoneConfig: buildDomainZoneConfig,
    getDomainPortalStatus: getDomainPortalStatus
  };
});
