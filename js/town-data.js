/*
 * js/town-data.js — Dữ liệu Data-Driven cho Khu Sau Trấn & Tư Gia / Hầm Rượu (Gói 4.2, ?v=9.14.0)
 * - Chuẩn hóa hệ cửa portals[] dùng chung cho cả 5 sub-zone:
 *   hau-tran, van-bao-lau-in, tuu-lau-in, nha-rieng-in, ham-ruou-in.
 * - KHÔNG đưa vào LAYERED_ZONE_CONFIGS (14 map) hay LANDMARK_COORDS (15 map R=6).
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.TOWN_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var BASE_PALETTE = Object.freeze({
    g0: "#1c2228", g1: "#262e36", p0: "#353e47", p1: "#283038",
    w0: "#11161b", w1: "#3c4650", tr: "#1b2520", wa: "#131e24",
    fo: "#8b9baa", ac: "#7fd1c9"
  });

  // Helper chuyển portals[] -> entities kind:"town_portal" để pixel-map-engine dùng chung 1 cơ chế
  function withPortals(cfg) {
    var portals = Array.isArray(cfg.portals) ? cfg.portals : [];
    var portalEnts = portals.map(function (p) {
      return {
        id: p.id,
        kind: "town_portal",
        name: p.label,
        targetSubZoneId: p.targetSubZone || "",
        returnPos: p.spawn || null,
        lock: p.lock || null,
        quickTravel: p.quickTravel !== false,
        nx: p.nx,
        ny: p.ny,
        radius: Number(p.radius || 0.078),
        hint: p.hint || ("Chuyển tới " + p.label)
      };
    });
    cfg.entities = portalEnts.concat(Array.isArray(cfg.entities) ? cfg.entities : []);
    return Object.freeze(cfg);
  }

  var TOWN_SUBZONES = Object.freeze({
    "hau-tran": withPortals({
      id: "hau-tran",
      name: "Hậu Trấn • Phố Cổ Phía Sau",
      shortName: "Hậu Trấn",
      safeHub: true,
      isSubZone: true,
      isInterior: false,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 2,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: { ground: "assets/maps/hau-tran/ground.webp" },
      spawn: { nx: 0.67, ny: 0.72, facing: "up" },
      palette: BASE_PALETTE,
      portals: [
        {
          id: "portal_to_old_town",
          nx: 0.67, ny: 0.77, radius: 0.08,
          label: "Về Hành Trấn Cũ",
          targetSubZone: "",
          spawn: { nx: 0.31, ny: 0.33, facing: "down" },
          lock: null,
          quickTravel: true,
          hint: "Trở lại quảng trường Hành Trấn Biên Giới"
        },
        {
          id: "portal_van_bao_lau",
          nx: 0.27, ny: 0.50, radius: 0.078,
          label: "Vào Vạn Bảo Lâu",
          targetSubZone: "van-bao-lau-in",
          spawn: { nx: 0.66, ny: 0.73, facing: "up" },
          lock: null,
          quickTravel: true,
          hint: "Bước vào đại sảnh Vạn Bảo Lâu (Chợ & Thu Mua)"
        },
        {
          id: "portal_tuu_lau",
          nx: 0.75, ny: 0.55, radius: 0.078,
          label: "Vào Tửu Lâu",
          targetSubZone: "tuu-lau-in",
          spawn: { nx: 0.33, ny: 0.73, facing: "up" },
          lock: null,
          quickTravel: true,
          hint: "Bước vào Tửu Lâu (Thuê phòng, Bái sư Tửu Đạo, Kho Rượu & Cáo Thị)"
        },
        {
          id: "portal_nha_rieng",
          nx: 0.17, ny: 0.70, radius: 0.08,
          label: "Ngõ Tư Gia & Phù Sạp",
          targetSubZone: "nha-rieng-in",
          spawn: { nx: 0.68, ny: 0.74, facing: "up" },
          lock: "home",
          quickTravel: true,
          hint: "Lối về Nhà Riêng & Hầm Rượu (cần thuê Phòng Tửu Lâu hoặc mua Tiểu Xá)"
        }
      ],
      colliders: [
        { id: "ht-edge-n", kind: "wall", pts: [[0, 0], [1, 0], [1, 0.24], [0, 0.24]] },
        { id: "ht-vbl", kind: "wall", pts: [[0, 0.22], [0.37, 0.22], [0.37, 0.44], [0.14, 0.61], [0, 0.61]] },
        { id: "ht-north-stalls", kind: "wall", pts: [[0.36, 0.22], [0.66, 0.22], [0.66, 0.30], [0.36, 0.30]] },
        { id: "ht-tuu-lau", kind: "wall", pts: [[0.64, 0.22], [1, 0.22], [1, 0.61], [0.87, 0.61], [0.63, 0.47], [0.63, 0.30]] },
        { id: "ht-fg-sw", kind: "wall", pts: [[0, 0.72], [0.34, 0.90], [0.34, 1], [0, 1]] },
        { id: "ht-fg-se", kind: "wall", pts: [[0.82, 0.85], [1, 0.74], [1, 1], [0.82, 1]] },
        { id: "ht-edge-w", kind: "wall", pts: [[0, 0.60], [0.04, 0.60], [0.04, 0.76], [0, 0.76]] },
        { id: "ht-edge-e", kind: "wall", pts: [[0.96, 0.58], [1, 0.58], [1, 0.78], [0.96, 0.78]] }
      ],
      entities: [
        {
          id: "npc_duoc_pho",
          kind: "town_npc",
          npcId: "duoc-pho-y-quan",
          name: "Dược Phố & Y Quán",
          nx: 0.43, ny: 0.34, radius: 0.078,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-dan-duong.webp",
          hint: "Mua thảo dược giới hạn ngày & chữa trị nội tạng / xả Đan Độc"
        },
        {
          id: "sign_thiet_khi",
          kind: "town_sign",
          signId: "thiet-khi",
          name: "Sạp Thiết Khí",
          nx: 0.58, ny: 0.34, radius: 0.07,
          iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-kiem-linh.webp",
          hint: "Sạp rèn đang thu xếp hàng hóa"
        }
      ],
      lights: [
        { x: 0.13, y: 0.30, r: 0.055, color: "95,245,220", alpha: 0.24, kind: "lantern" },
        { x: 0.34, y: 0.31, r: 0.052, color: "95,245,220", alpha: 0.22, kind: "lantern" },
        { x: 0.675, y: 0.14, r: 0.055, color: "255,158,72", alpha: 0.24, kind: "lantern" },
        { x: 0.77, y: 0.44, r: 0.065, color: "255,158,72", alpha: 0.20, kind: "brazier" },
        { x: 0.455, y: 0.28, r: 0.045, color: "255,158,72", alpha: 0.18, kind: "brazier" }
      ]
    }),

    "van-bao-lau-in": withPortals({
      id: "van-bao-lau-in",
      name: "Vạn Bảo Lâu • Tầng Trệt",
      shortName: "Vạn Bảo Lâu",
      safeHub: true,
      isSubZone: true,
      isInterior: true,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 2,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: { ground: "assets/maps/van-bao-lau-in/ground.webp" },
      spawn: { nx: 0.66, ny: 0.73, facing: "up" },
      palette: BASE_PALETTE,
      portals: [
        {
          id: "portal_vbl_exit",
          nx: 0.72, ny: 0.80, radius: 0.082,
          label: "Ra Sân Hậu Trấn",
          targetSubZone: "hau-tran",
          spawn: { nx: 0.32, ny: 0.56, facing: "down" },
          lock: null,
          quickTravel: false,
          hint: "Bước ra trước cửa Vạn Bảo Lâu ở Hậu Trấn"
        }
      ],
      colliders: [
        { id: "vbl-counter", kind: "wall", pts: [[0, 0], [0.51, 0], [0.51, 0.35], [0.22, 0.59], [0, 0.59]] },
        { id: "vbl-stairs", kind: "wall", pts: [[0.50, 0], [0.64, 0], [0.64, 0.43], [0.50, 0.43]] },
        { id: "vbl-shelves", kind: "wall", pts: [[0.62, 0], [1, 0], [1, 0.68], [0.80, 0.68], [0.60, 0.53], [0.60, 0.42]] },
        { id: "vbl-wall-sw", kind: "wall", pts: [[0, 0.57], [0.22, 0.57], [0.47, 0.90], [0.47, 1], [0, 1]] },
        { id: "vbl-wall-s", kind: "wall", pts: [[0.45, 0.90], [0.66, 0.87], [0.66, 1], [0.45, 1]] },
        { id: "vbl-wall-se", kind: "wall", pts: [[0.79, 0.67], [1, 0.67], [1, 1], [0.76, 1], [0.76, 0.82]] }
      ],
      entities: [
        {
          id: "npc_chuong_quay_vbl",
          kind: "town_npc",
          npcId: "chuong-quay-vbl",
          name: "Chưởng Quầy Vạn Bảo Lâu",
          nx: 0.37, ny: 0.48, radius: 0.088,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-hop-di-vat.webp",
          hint: "Mở Vạn Bảo Lâu / Thương Hội / P2P & Thu Mua Rác"
        },
        {
          id: "npc_giam_dinh_su",
          kind: "town_npc",
          npcId: "giam-dinh-su",
          name: "Bàn Giám Định Cổ Vật",
          nx: 0.65, ny: 0.57, radius: 0.08,
          iconUrl: "assets/ui/icons/items/archetypes/arch-art-an-la-ban.webp",
          hint: "Nghe giám định sư chỉ dẫn về phẩm chất & giá thị trường"
        }
      ],
      lights: [
        { x: 0.265, y: 0.37, r: 0.06, color: "95,245,220", alpha: 0.25, kind: "lantern" },
        { x: 0.345, y: 0.30, r: 0.06, color: "95,245,220", alpha: 0.24, kind: "lantern" },
        { x: 0.44, y: 0.23, r: 0.055, color: "95,245,220", alpha: 0.22, kind: "lantern" },
        { x: 0.31, y: 0.42, r: 0.045, color: "255,158,72", alpha: 0.20, kind: "brazier" }
      ]
    }),

    "tuu-lau-in": withPortals({
      id: "tuu-lau-in",
      name: "Tửu Lâu • Tầng Trệt",
      shortName: "Tửu Lâu",
      safeHub: true,
      isSubZone: true,
      isInterior: true,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 2,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: { ground: "assets/maps/tuu-lau-in/ground.webp" },
      spawn: { nx: 0.33, ny: 0.73, facing: "up" },
      palette: BASE_PALETTE,
      portals: [
        {
          id: "portal_tl_exit",
          nx: 0.28, ny: 0.79, radius: 0.082,
          label: "Ra Sân Hậu Trấn",
          targetSubZone: "hau-tran",
          spawn: { nx: 0.70, ny: 0.59, facing: "down" },
          lock: null,
          quickTravel: false,
          hint: "Bước ra trước cửa Tửu Lâu ở Hậu Trấn"
        }
      ],
      colliders: [
        { id: "tl-brew-nook", kind: "wall", pts: [[0, 0], [0.49, 0], [0.49, 0.36], [0.22, 0.56], [0, 0.56]] },
        { id: "tl-counter", kind: "wall", pts: [[0.51, 0], [1, 0], [1, 0.58], [0.73, 0.60], [0.53, 0.47], [0.53, 0.32]] },
        { id: "tl-table-w", kind: "wall", pts: [[0, 0.54], [0.20, 0.54], [0.20, 0.70], [0, 0.70]] },
        // v9.14.2: thu hẹp bàn gỗ phía đông (trước đây phủ x>=0.70,y>=0.56 chặn kín lối tới Bảng Cáo Thị)
        { id: "tl-table-e", kind: "wall", pts: [[0.86, 0.72], [1, 0.72], [1, 0.86], [0.86, 0.86]] },
        { id: "tl-wall-sw", kind: "wall", pts: [[0, 0.68], [0.22, 0.76], [0.22, 1], [0, 1]] },
        { id: "tl-wall-se", kind: "wall", pts: [[0.35, 0.84], [0.72, 0.84], [0.72, 1], [0.35, 1]] }
      ],
      entities: [
        {
          id: "npc_chuong_quay_tuu_lau",
          kind: "town_npc",
          npcId: "chuong-quay-tuu-lau",
          name: "Chưởng Quầy Tửu Lâu",
          nx: 0.61, ny: 0.55, radius: 0.088,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp",
          hint: "Thuê phòng / Mua nhà, Bái sư Tửu Đạo, Nghỉ dưỡng & Dò tin đồn"
        },
        {
          id: "npc_bang_cao_thi",
          kind: "town_npc",
          npcId: "bang-cao-thi",
          name: "Bảng Cáo Thị",
          nx: 0.81, ny: 0.65, radius: 0.09, // v9.14.2: tâm tương tác dời ra mặt sàn thoáng trước bảng (radius*900 = 81px >= 28)
          iconUrl: "assets/ui/icons/items/archetypes/arch-art-phu-gian-dien.webp",
          hint: "Nhận và trả nhiệm vụ ngày của Hành Trấn"
        },
        {
          id: "npc_kho_ruou_quan",
          kind: "town_npc",
          npcId: "kho-ruou-quan",
          name: "Kho Rượu Quán",
          nx: 0.30, ny: 0.50, radius: 0.08,
          iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-dich.webp",
          hint: "Mua men, rượu ủ sẵn, Tửu Phương, Khô Thịt & bán lại rượu"
        }
      ],
      lights: [
        { x: 0.34, y: 0.25, r: 0.06, color: "95,245,220", alpha: 0.25, kind: "lantern" },
        { x: 0.57, y: 0.30, r: 0.065, color: "255,158,72", alpha: 0.26, kind: "lantern" },
        { x: 0.68, y: 0.39, r: 0.065, color: "255,158,72", alpha: 0.26, kind: "lantern" },
        { x: 0.79, y: 0.35, r: 0.06, color: "255,158,72", alpha: 0.24, kind: "lantern" }
      ]
    }),

    // === GÓI 4.2: NHÀ RIÊNG (TƯ GIA) ===
    "nha-rieng-in": withPortals({
      id: "nha-rieng-in",
      name: "Nhà Riêng • Tư Gia",
      shortName: "Nhà Riêng",
      safeHub: true,
      isSubZone: true,
      isInterior: true,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 1,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: { ground: "assets/maps/nha-rieng-in/ground.webp" },
      spawn: { nx: 0.67, ny: 0.73, facing: "up" },
      palette: BASE_PALETTE,
      portals: [
        {
          id: "portal_down_cellar",
          nx: 0.56, ny: 0.45, radius: 0.078,
          label: "Xuống Hầm Rượu",
          targetSubZone: "ham-ruou-in",
          spawn: { nx: 0.72, ny: 0.68, facing: "left" },
          lock: null,
          quickTravel: true,
          hint: "Bước xuống cầu thang đá vào Hầm Rượu riêng"
        },
        {
          id: "portal_home_exit",
          nx: 0.72, ny: 0.80, radius: 0.082,
          label: "Ra Hậu Trấn",
          targetSubZone: "hau-tran",
          spawn: { nx: 0.20, ny: 0.67, facing: "right" },
          lock: null,
          quickTravel: false,
          hint: "Ra lại ngõ Tư Gia ở Hậu Trấn"
        }
      ],
      colliders: [
        // Giường ngủ + bàn trà góc trên-trái
        { id: "nr-bed-table", kind: "wall", pts: [[0, 0], [0.43, 0], [0.43, 0.46], [0.24, 0.62], [0, 0.62]] },
        // Vách ngăn & cột gỗ bên trái hốc cửa sập (chừa lối đi rộng vào cửa sập ở nx 0.50..0.63)
        { id: "nr-pillar", kind: "wall", pts: [[0.42, 0], [0.50, 0], [0.50, 0.49], [0.46, 0.51], [0.42, 0.47]] },
        // Mép bắc sau cửa sập
        { id: "nr-trap-back", kind: "wall", pts: [[0.50, 0], [0.64, 0], [0.64, 0.37], [0.50, 0.37]] },
        // Rương sắt + giá cuộn sách góc trên-phải
        { id: "nr-chest-shelf", kind: "wall", pts: [[0.64, 0], [1, 0], [1, 0.65], [0.80, 0.65], [0.64, 0.48]] },
        // Tường cắt dưới-trái
        { id: "nr-wall-sw", kind: "wall", pts: [[0, 0.60], [0.16, 0.60], [0.48, 0.90], [0.48, 1], [0, 1]] },
        // Tường đáy bên trái cửa ra
        { id: "nr-wall-s", kind: "wall", pts: [[0.46, 0.88], [0.67, 0.86], [0.67, 1], [0.46, 1]] },
        // Tường đáy bên phải cửa ra
        { id: "nr-wall-se", kind: "wall", pts: [[0.79, 0.65], [1, 0.65], [1, 1], [0.76, 1], [0.76, 0.82]] }
      ],
      entities: [
        {
          id: "station_home_bed",
          kind: "town_npc",
          npcId: "home-bed",
          name: "Giường Nghỉ",
          nx: 0.35, ny: 0.52, radius: 0.08,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-dan-tinh-tam.webp",
          hint: "Nghỉ dưỡng miễn phí hồi HP & Minh Tâm (2 lần/ngày)"
        },
        {
          id: "station_home_chest",
          kind: "town_npc",
          npcId: "home-chest",
          name: "Rương & Bách Nghệ",
          nx: 0.68, ny: 0.52, radius: 0.08,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-hop-di-vat.webp",
          hint: "Mở nhanh Kho Đồ / Động Phủ & bảng Bách Nghệ"
        }
      ],
      lights: [
        { x: 0.24, y: 0.44, r: 0.065, color: "255,158,72", alpha: 0.28, kind: "brazier" },
        { x: 0.615, y: 0.23, r: 0.06, color: "95,245,220", alpha: 0.25, kind: "lantern" }
      ]
    }),

    // === GÓI 4.2: HẦM RƯỢU RIÊNG (6 CHUM Ủ LINH TỬU) ===
    "ham-ruou-in": withPortals({
      id: "ham-ruou-in",
      name: "Hầm Rượu • Tầng Hầm",
      shortName: "Hầm Rượu",
      safeHub: true,
      isSubZone: true,
      isInterior: true,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 1,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: { ground: "assets/maps/ham-ruou-in/ground.webp" },
      spawn: { nx: 0.68, ny: 0.66, facing: "left" },
      palette: BASE_PALETTE,
      portals: [
        {
          id: "portal_up_home",
          nx: 0.76, ny: 0.67, radius: 0.08,
          label: "Lên Nhà Riêng",
          targetSubZone: "nha-rieng-in",
          spawn: { nx: 0.56, ny: 0.52, facing: "down" },
          lock: null,
          quickTravel: false,
          hint: "Bước lên cầu thang đá trở lại Nhà Riêng"
        }
      ],
      colliders: [
        // Bệ gỗ 6 chum rượu + bếp gạch chưng cất dọc tường trái-bắc
        { id: "hr-vats-hearth", kind: "wall", pts: [[0, 0], [0.55, 0], [0.55, 0.34], [0.22, 0.58], [0.10, 0.66], [0, 0.66]] },
        // Kệ bình gốm tường trên-phải
        { id: "hr-racks", kind: "wall", pts: [[0.54, 0], [0.76, 0], [0.76, 0.50], [0.64, 0.48], [0.54, 0.36]] },
        // Cầu thang gỗ-đá & tay vịn góc Đông-Nam (chừa chân bậc thang ở nx 0.71..0.80, ny 0.62..0.72)
        { id: "hr-stairs-rail", kind: "wall", pts: [[0.76, 0], [1, 0], [1, 0.70], [0.83, 0.68], [0.76, 0.52]] },
        // Tường cắt dưới-trái
        { id: "hr-wall-sw", kind: "wall", pts: [[0, 0.64], [0.14, 0.64], [0.49, 0.92], [0.49, 1], [0, 1]] },
        // Tường cắt dưới-phải
        { id: "hr-wall-se", kind: "wall", pts: [[0.48, 0.91], [0.82, 0.72], [1, 0.70], [1, 1], [0.48, 1]] }
      ],
      entities: [
        // 6 chum đất niêm vải đỏ (vatSlot 0..5) từ trái sang phải bám sát ảnh thực tế
        { id: "vat_0", kind: "brew_vat", vatIdx: 0, name: "Vò #1", nx: 0.25, ny: 0.53, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #1" },
        { id: "vat_1", kind: "brew_vat", vatIdx: 1, name: "Vò #2", nx: 0.30, ny: 0.49, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #2" },
        { id: "vat_2", kind: "brew_vat", vatIdx: 2, name: "Vò #3", nx: 0.35, ny: 0.45, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #3" },
        { id: "vat_3", kind: "brew_vat", vatIdx: 3, name: "Vò #4", nx: 0.40, ny: 0.41, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #4" },
        { id: "vat_4", kind: "brew_vat", vatIdx: 4, name: "Vò #5", nx: 0.45, ny: 0.37, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #5" },
        { id: "vat_5", kind: "brew_vat", vatIdx: 5, name: "Vò #6", nx: 0.50, ny: 0.33, radius: 0.055, iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp", hint: "Chạm để ủ hoặc khui Vò #6" },
        {
          id: "station_bep_chung_cat",
          kind: "town_npc",
          npcId: "bep-chung-cat",
          name: "Bếp Chưng Cất",
          nx: 0.17, ny: 0.61, radius: 0.068,
          iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-dan-lo-dinh.webp",
          hint: "Thúc Ủ Trường Niên bằng Linh Thạch hoặc Men Rượu"
        }
      ],
      lights: [
        { x: 0.225, y: 0.35, r: 0.06, color: "95,245,220", alpha: 0.26, kind: "lantern" },
        { x: 0.405, y: 0.20, r: 0.06, color: "95,245,220", alpha: 0.26, kind: "lantern" },
        { x: 0.155, y: 0.61, r: 0.055, color: "255,158,72", alpha: 0.26, kind: "brazier" },
        { x: 0.77, y: 0.40, r: 0.055, color: "255,158,72", alpha: 0.24, kind: "brazier" }
      ]
    })
  });

  // 3 NPC tuần tra sống động trong sân Hậu Trấn (rút gọn nhãn & giãn waypoints đỡ chồng chữ)
  var NPC_DEFS = Object.freeze([
    Object.freeze({
      id: "patrol-tuan-tra",
      zoneId: "hau-tran",
      name: "Tuần Tra",
      title: "Hộ Vệ Cổng Sau",
      role: "guard",
      spriteUrl: "assets/sprites/entities/shop.png",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-giap-y.webp",
      speedNx: 0.036,
      pauseSec: 2.2,
      stopRadiusPx: 92,
      radius: 0.068,
      waypoints: [
        { nx: 0.56, ny: 0.46 },
        { nx: 0.64, ny: 0.62 },
        { nx: 0.48, ny: 0.74 },
        { nx: 0.38, ny: 0.62 }
      ],
      greetings: [
        "Đêm xuống sương vòng ngoài đặc quánh, đi săn xa nhớ thủ sẵn Tẩy Độc Thảo Hoàn.",
        "Ngõ Tư Gia phía tây nay đã mở — thuê phòng ở Tửu Lâu hoặc mua Tiểu Xá là vào được Nhà Riêng & Hầm Rượu.",
        "Nghe nói dạo này ngoài R=6 hay mọc Huyền Băng Hoa sau cơn mưa — cẩn thận Hộ Dược Linh Dị."
      ]
    }),
    Object.freeze({
      id: "patrol-duoc-dong",
      zoneId: "hau-tran",
      name: "Dược Đồng",
      title: "Phụ Việc Dược Phố",
      role: "herbalist",
      spriteUrl: "assets/sprites/entities/shop.png",
      iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-thao.webp",
      speedNx: 0.032,
      pauseSec: 2.8,
      stopRadiusPx: 88,
      radius: 0.066,
      waypoints: [
        { nx: 0.37, ny: 0.47 },
        { nx: 0.46, ny: 0.42 },
        { nx: 0.34, ny: 0.57 }
      ],
      greetings: [
        "Mẻ Xích Dương Thảo mới phơi sáng nay đã lên kệ Dược Phố, mỗi ngày chỉ chia ít phần thôi.",
        "Rượu linh thảo ủ ở Hầm Rượu dùng buff riêng, không cộng Đan Độc — rất hợp kẹp cùng đan dược!",
        "Nếu Đan Độc tích quá cao hay Ngũ Tạng bị thương, ghé Y Quán ngay sau lưng tôi để điều tức."
      ]
    }),
    Object.freeze({
      id: "patrol-lu-khach",
      zoneId: "hau-tran",
      name: "Lữ Khách",
      title: "Kẻ Săn Tin Vòng Ngoài",
      role: "wanderer",
      spriteUrl: "assets/sprites/entities/shop.png",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-mat-na.webp",
      speedNx: 0.030,
      pauseSec: 3.1,
      stopRadiusPx: 88,
      radius: 0.066,
      waypoints: [
        { nx: 0.64, ny: 0.66 },
        { nx: 0.56, ny: 0.76 },
        { nx: 0.72, ny: 0.68 }
      ],
      greetings: [
        "Bảng Cáo Thị trong Tửu Lâu ngày nào cũng treo thưởng Linh Thạch cho người nộp thảo và dọn quái vòng ngoài.",
        "Tàn Phương Dị Đan và Tửu Phương nhặt dư đều ký gửi lên Vạn Bảo Lâu được giá lắm.",
        "Muốn bái sư Tửu Đạo? Ghé Chưởng Quầy Tửu Lâu mang theo 80 Hạ và 1 Thanh Tâm Thảo."
      ]
    })
  ]);

  var SIGN_DEFS = Object.freeze({
    "thiet-khi": Object.freeze({
      id: "thiet-khi",
      title: "Sạp Thiết Khí • Đang Thu Xếp",
      badge: "Khí Đạo • Chờ Mở",
      iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-kiem-linh.webp",
      body: "Lò rèn và giá binh khí đang được thu xếp lại sau trận sương đục. Giai đoạn kế tiếp sẽ mở Khí Đạo và dịch vụ tôi luyện trang bị."
    }),
    "bep-chung-cat": Object.freeze({
      id: "bep-chung-cat",
      title: "Bếp Chưng Cất Rượu",
      badge: "Mở Rộng Sau",
      iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-dan-lo-dinh.webp",
      body: "Nồi đồng và bếp gạch dùng để chưng cất nâng phẩm rượu sau khi ủ chín. Tính năng Chưng Cất / Nâng Phẩm sẽ khai mở ở đợt cập nhật sau."
    })
  });

  var COUNTER_NPC_DEFS = Object.freeze({
    "duoc-pho-y-quan": Object.freeze({
      id: "duoc-pho-y-quan",
      name: "Lão Y Sư • Dược Phố & Y Quán",
      subtitle: "Bán thảo dược giới hạn ngày • Xả Đan Độc • Dưỡng Ngũ Tạng",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-dan-duong.webp",
      greeting: "Khí huyết rối loạn hay Đan Độc ứ trệ? Xem qua giỏ thảo hôm nay hoặc để lão bắt mạch điều tức."
    }),
    "chuong-quay-vbl": Object.freeze({
      id: "chuong-quay-vbl",
      name: "Chưởng Quầy Vạn Bảo Lâu",
      subtitle: "Cổng Chợ P2P / Đấu Giá • Thu Mua Rác Phàm/Hạ",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-hop-di-vat.webp",
      greeting: "Vạn Bảo Lâu công bình minh bạch — muốn ký gửi bảo vật lên sàn hay thanh lý nhanh đồ vụn Phàm/Hạ?"
    }),
    "giam-dinh-su": Object.freeze({
      id: "giam-dinh-su",
      name: "Giám Định Sư Cổ Vật",
      subtitle: "Bàn Giám Định • Chỉ dẫn giao dịch & Đan Văn",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-an-la-ban.webp",
      greeting: "Đồ ký gửi trên Vạn Bảo Lâu luôn bị khóa trong biên giá chuẩn. Đan luyện đạt Đan Văn chỉ giữ bonus nội tại cho chính chủ, giao dịch sang tay sẽ về toxMult = 1."
    }),
    "chuong-quay-tuu-lau": Object.freeze({
      id: "chuong-quay-tuu-lau",
      name: "Chưởng Quầy Tửu Lâu",
      subtitle: "Thuê Phòng / Mua Nhà • Bái Sư Tửu Đạo • Nghỉ Dưỡng & Tin Đồn",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp",
      greeting: "Mời đạo hữu ngồi tạm chén trà ấm. Cần thuê phòng, mua nhà ở Ngõ Tư Gia hay bái sư học nghề Ủ Rượu cứ hỏi lão."
    }),
    "kho-ruou-quan": Object.freeze({
      id: "kho-ruou-quan",
      name: "Kho Rượu Quán • Tửu Lâu",
      subtitle: "Mua Men / Rượu ủ sẵn / Tửu Phương / Đồ nhậu • Thu mua rượu",
      iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-dich.webp",
      greeting: "Rượu ủ sẵn, Tửu Khúc, Khô Thịt Linh Thú và cổ phương đều bày ở đây. Muốn tự ủ mẻ riêng thì xuống Hầm Rượu Nhà Riêng nhé!"
    }),
    "bang-cao-thi": Object.freeze({
      id: "bang-cao-thi",
      name: "Bảng Cáo Thị Hành Trấn",
      subtitle: "Ủy thác hàng ngày • Làm mới theo ngày",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-phu-gian-dien.webp",
      greeting: "Các việc vặt và ủy thác dọn quái quanh Hành Trấn được dán mới mỗi ngày."
    }),
    "home-bed": Object.freeze({
      id: "home-bed",
      name: "Giường Nghỉ • Nhà Riêng",
      subtitle: "Hồi HP & Minh Tâm miễn phí (2 lần/ngày)",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-dan-tinh-tam.webp",
      greeting: "Chăn vải thô tuy cũ nhưng ấm áp, tách biệt khỏi màn sương âm ngoài phố."
    }),
    "home-chest": Object.freeze({
      id: "home-chest",
      name: "Rương Đồ & Bách Nghệ",
      subtitle: "Lối tắt Kho Đồ / Động Phủ & Bảng Bách Nghệ",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-hop-di-vat.webp",
      greeting: "Sắp xếp hành trang hoặc xem tiến độ các nghề Đan Đạo, Tửu Đạo."
    })
  });

  function getSubZone(id) {
    if (!id) return null;
    return Object.prototype.hasOwnProperty.call(TOWN_SUBZONES, id) ? TOWN_SUBZONES[id] : null;
  }

  function isSubZoneId(id) {
    return Boolean(getSubZone(id));
  }

  return Object.freeze({
    version: "9.14.2",
    TOWN_SUBZONES: TOWN_SUBZONES,
    SUBZONE_IDS: Object.freeze(Object.keys(TOWN_SUBZONES)),
    NPC_DEFS: NPC_DEFS,
    SIGN_DEFS: SIGN_DEFS,
    COUNTER_NPC_DEFS: COUNTER_NPC_DEFS,
    getSubZone: getSubZone,
    isSubZoneId: isSubZoneId
  });
});
