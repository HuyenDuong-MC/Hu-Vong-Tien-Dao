/*
 * js/town-data.js — Dữ liệu Data-Driven cho Khu Sau Trấn (Gói 4.1, ?v=9.13.0)
 * Gồm: TOWN_SUBZONES (hau-tran, van-bao-lau-in, tuu-lau-in), NPC_DEFS (3 NPC tuần tra),
 * SIGN_DEFS (biển tạm sạp phụ) và thông số thoại/điểm tương tác.
 * KHÔNG đưa vào LAYERED_ZONE_CONFIGS (14 map) hay LANDMARK_COORDS (15 map R=6).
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

  // 3 Sub-zone an toàn nối sau Hành Trấn Biên Giới (đều safeHub:true, isSubZone:true, isWildChunk:false)
  var TOWN_SUBZONES = Object.freeze({
    "hau-tran": Object.freeze({
      id: "hau-tran",
      name: "Hậu Trấn • Phố Cổ Phía Sau",
      safeHub: true,
      isSubZone: true,
      isInterior: false,
      isLayered: true,
      isWildChunk: false,
      hasStructures: false,
      structuresAbove: false,
      chaosTier: 0,
      layoutVersion: 1,
      worldAspect: 16 / 9,
      worldSize: { w: 1600, h: 900 },
      layers: {
        ground: "assets/maps/hau-tran/ground.webp"
      },
      spawn: { nx: 0.72, ny: 0.77, facing: "up" },
      palette: BASE_PALETTE,
      colliders: [
        // Mép ngoài khung bản đồ
        { id: "ht-edge-n", kind: "wall", pts: [[0, 0], [1, 0], [1, 0.24], [0, 0.24]] },
        // Vạn Bảo Lâu (trên-trái)
        { id: "ht-vbl", kind: "wall", pts: [[0, 0.22], [0.37, 0.22], [0.37, 0.44], [0.14, 0.63], [0, 0.63]] },
        // Sạp Dược Phố + Sạp Thiết Khí (cạnh bắc giữa)
        { id: "ht-north-stalls", kind: "wall", pts: [[0.36, 0.22], [0.66, 0.22], [0.66, 0.30], [0.36, 0.30]] },
        // Tửu Lâu + hàng chum rượu (trên-phải)
        { id: "ht-tuu-lau", kind: "wall", pts: [[0.64, 0.22], [1, 0.22], [1, 0.61], [0.87, 0.61], [0.63, 0.47], [0.63, 0.30]] },
        // Mái nhà tiền cảnh góc dưới-trái
        { id: "ht-fg-sw", kind: "wall", pts: [[0, 0.72], [0.34, 0.90], [0.34, 1], [0, 1]] },
        // Mái nhà tiền cảnh góc dưới-phải
        { id: "ht-fg-se", kind: "wall", pts: [[0.82, 0.85], [1, 0.74], [1, 1], [0.82, 1]] },
        // Mép trái & phải
        { id: "ht-edge-w", kind: "wall", pts: [[0, 0.60], [0.04, 0.60], [0.04, 0.76], [0, 0.76]] },
        { id: "ht-edge-e", kind: "wall", pts: [[0.96, 0.58], [1, 0.58], [1, 0.78], [0.96, 0.78]] }
      ],
      entities: [
        {
          id: "portal_to_old_town",
          kind: "town_portal",
          name: "Về Hành Trấn Cũ",
          targetSubZoneId: "",
          returnPos: { nx: 0.31, ny: 0.33 },
          nx: 0.67, ny: 0.77, radius: 0.08,
          hint: "Trở lại quảng trường Hành Trấn Biên Giới"
        },
        {
          id: "portal_van_bao_lau",
          kind: "town_portal",
          name: "Vào Vạn Bảo Lâu",
          targetSubZoneId: "van-bao-lau-in",
          nx: 0.27, ny: 0.50, radius: 0.078,
          hint: "Bước vào đại sảnh Vạn Bảo Lâu (Chợ & Thu Mua)"
        },
        {
          id: "portal_tuu_lau",
          kind: "town_portal",
          name: "Vào Tửu Lâu",
          targetSubZoneId: "tuu-lau-in",
          nx: 0.75, ny: 0.55, radius: 0.078,
          hint: "Bước vào Tửu Lâu (Nghỉ ngơi, Tin đồn & Bảng Cáo Thị)"
        },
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
        },
        {
          id: "sign_quy_thi",
          kind: "town_sign",
          signId: "phu-sap-quy-thi",
          name: "Ngõ Tư Gia & Phù Sạp",
          nx: 0.14, ny: 0.69, radius: 0.068,
          iconUrl: "assets/ui/icons/items/archetypes/arch-con-phu-luc.webp",
          hint: "Lối về Nhà Riêng / Hầm Rượu & khu nghề phụ (Gói 4.2)"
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

    "van-bao-lau-in": Object.freeze({
      id: "van-bao-lau-in",
      name: "Vạn Bảo Lâu • Tầng Trệt",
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
      layers: {
        ground: "assets/maps/van-bao-lau-in/ground.webp"
      },
      spawn: { nx: 0.66, ny: 0.73, facing: "up" },
      palette: BASE_PALETTE,
      colliders: [
        // Tường trên-trái + Quầy cầm đồ có song sắt
        { id: "vbl-counter", kind: "wall", pts: [[0, 0], [0.51, 0], [0.51, 0.35], [0.22, 0.59], [0, 0.59]] },
        // Cầu thang đóng ván góc bắc
        { id: "vbl-stairs", kind: "wall", pts: [[0.50, 0], [0.64, 0], [0.64, 0.43], [0.50, 0.43]] },
        // Kệ trưng bày & tường trên-phải + Bàn giám định
        { id: "vbl-shelves", kind: "wall", pts: [[0.62, 0], [1, 0], [1, 0.68], [0.80, 0.68], [0.60, 0.53], [0.60, 0.42]] },
        // Tường cắt dưới-trái + thùng gỗ góc trái
        { id: "vbl-wall-sw", kind: "wall", pts: [[0, 0.57], [0.22, 0.57], [0.47, 0.90], [0.47, 1], [0, 1]] },
        // Tường cắt dưới-đáy (chừa cửa ra ở nx 0.65..0.78)
        { id: "vbl-wall-s", kind: "wall", pts: [[0.45, 0.90], [0.66, 0.87], [0.66, 1], [0.45, 1]] },
        // Tường cắt dưới-phải bên phải cửa ra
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
        },
        {
          id: "portal_vbl_exit",
          kind: "town_portal",
          name: "Ra Sân Hậu Trấn",
          targetSubZoneId: "hau-tran",
          returnPos: { nx: 0.32, ny: 0.56 },
          nx: 0.72, ny: 0.80, radius: 0.082,
          hint: "Bước ra trước cửa Vạn Bảo Lâu ở Hậu Trấn"
        }
      ],
      lights: [
        { x: 0.265, y: 0.37, r: 0.06, color: "95,245,220", alpha: 0.25, kind: "lantern" },
        { x: 0.345, y: 0.30, r: 0.06, color: "95,245,220", alpha: 0.24, kind: "lantern" },
        { x: 0.44, y: 0.23, r: 0.055, color: "95,245,220", alpha: 0.22, kind: "lantern" },
        { x: 0.31, y: 0.42, r: 0.045, color: "255,158,72", alpha: 0.20, kind: "brazier" }
      ]
    }),

    "tuu-lau-in": Object.freeze({
      id: "tuu-lau-in",
      name: "Tửu Lâu • Tầng Trệt",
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
      layers: {
        ground: "assets/maps/tuu-lau-in/ground.webp"
      },
      spawn: { nx: 0.33, ny: 0.73, facing: "up" },
      palette: BASE_PALETTE,
      colliders: [
        // Góc ủ rượu trên-trái + chum đất
        { id: "tl-brew-nook", kind: "wall", pts: [[0, 0], [0.49, 0], [0.49, 0.36], [0.22, 0.56], [0, 0.56]] },
        // Quầy tửu lâu trên-phải
        { id: "tl-counter", kind: "wall", pts: [[0.51, 0], [1, 0], [1, 0.58], [0.73, 0.60], [0.53, 0.47], [0.53, 0.32]] },
        // Bàn ghế góc trái
        { id: "tl-table-w", kind: "wall", pts: [[0, 0.54], [0.20, 0.54], [0.20, 0.70], [0, 0.70]] },
        // Bàn ghế góc phải
        { id: "tl-table-e", kind: "wall", pts: [[0.76, 0.56], [1, 0.56], [1, 0.86], [0.70, 0.86], [0.70, 0.68]] },
        // Tường cắt dưới-trái bên trái cửa ra
        { id: "tl-wall-sw", kind: "wall", pts: [[0, 0.68], [0.22, 0.76], [0.22, 1], [0, 1]] },
        // Tường cắt dưới-đáy bên phải cửa ra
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
          hint: "Nghỉ dưỡng hồi HP / Minh Tâm & hỏi tin đồn quanh trấn"
        },
        {
          id: "npc_bang_cao_thi",
          kind: "town_npc",
          npcId: "bang-cao-thi",
          name: "Bảng Cáo Thị",
          nx: 0.81, ny: 0.54, radius: 0.082,
          iconUrl: "assets/ui/icons/items/archetypes/arch-art-phu-gian-dien.webp",
          hint: "Nhận và trả nhiệm vụ ngày của Hành Trấn"
        },
        {
          id: "sign_u_linh_tuu",
          kind: "town_sign",
          signId: "goc-u-linh-tuu",
          name: "Kho Rượu Quán",
          nx: 0.30, ny: 0.50, radius: 0.075,
          iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-dich.webp",
          hint: "Nơi mua/bán rượu ủ sẵn & tửu phương (Gói 4.2)"
        },
        {
          id: "portal_tl_exit",
          kind: "town_portal",
          name: "Ra Sân Hậu Trấn",
          targetSubZoneId: "hau-tran",
          returnPos: { nx: 0.70, ny: 0.59 },
          nx: 0.28, ny: 0.79, radius: 0.082,
          hint: "Bước ra trước cửa Tửu Lâu ở Hậu Trấn"
        }
      ],
      lights: [
        { x: 0.34, y: 0.25, r: 0.06, color: "95,245,220", alpha: 0.25, kind: "lantern" },
        { x: 0.57, y: 0.30, r: 0.065, color: "255,158,72", alpha: 0.26, kind: "lantern" },
        { x: 0.68, y: 0.39, r: 0.065, color: "255,158,72", alpha: 0.26, kind: "lantern" },
        { x: 0.79, y: 0.35, r: 0.06, color: "255,158,72", alpha: 0.24, kind: "lantern" }
      ]
    })
  });

  // 3 NPC tuần tra sống động trong sân Hậu Trấn (KHÔNG lưu tọa độ vào save)
  var NPC_DEFS = Object.freeze([
    Object.freeze({
      id: "patrol-tuan-tra",
      zoneId: "hau-tran",
      name: "Tuần Tra Hành Trấn",
      title: "Hộ Vệ Cổng Sau",
      role: "guard",
      spriteUrl: "assets/sprites/entities/shop.png",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-giap-y.webp",
      speedNx: 0.036,
      pauseSec: 2.2,
      stopRadiusPx: 92,
      radius: 0.068,
      waypoints: [
        { nx: 0.48, ny: 0.46 },
        { nx: 0.62, ny: 0.62 },
        { nx: 0.46, ny: 0.74 },
        { nx: 0.36, ny: 0.58 }
      ],
      greetings: [
        "Đêm xuống sương vòng ngoài đặc quánh, đi săn xa nhớ thủ sẵn Tẩy Độc Thảo Hoàn.",
        "Hậu Trấn tuy yên ắng nhưng ngõ Quỷ Thị phía tây vẫn chưa được khai mở, chớ tự ý lách vào.",
        "Nghe nói dạo này ngoài R=6 hay mọc Huyền Băng Hoa sau cơn mưa — cẩn thận Hộ Dược Linh Dị."
      ]
    }),
    Object.freeze({
      id: "patrol-duoc-dong",
      zoneId: "hau-tran",
      name: "Dược Đồng Lão Trần",
      title: "Phụ Việc Dược Phố",
      role: "herbalist",
      spriteUrl: "assets/sprites/entities/shop.png",
      iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-thao.webp",
      speedNx: 0.032,
      pauseSec: 2.8,
      stopRadiusPx: 88,
      radius: 0.066,
      waypoints: [
        { nx: 0.42, ny: 0.48 },
        { nx: 0.54, ny: 0.45 },
        { nx: 0.42, ny: 0.58 }
      ],
      greetings: [
        "Mẻ Xích Dương Thảo mới phơi sáng nay đã lên kệ Dược Phố, mỗi ngày chỉ chia ít phần thôi.",
        "Luyện đan bị hụt nhịp ra Phế Đan Hỗn Tạp? Đừng vội vứt — mang vào Vạn Bảo Lâu bán rác hoặc gom 3 viên tái luyện Dị Đan!",
        "Nếu Đan Độc tích quá cao hay Ngũ Tạng bị thương, ghé Y Quán ngay sau lưng tôi để điều tức."
      ]
    }),
    Object.freeze({
      id: "patrol-lu-khach",
      zoneId: "hau-tran",
      name: "Lữ Khách Áo Xám",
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
        { nx: 0.54, ny: 0.78 },
        { nx: 0.68, ny: 0.72 }
      ],
      greetings: [
        "Bảng Cáo Thị trong Tửu Lâu ngày nào cũng treo thưởng Linh Thạch cho người nộp thảo và dọn quái vòng ngoài.",
        "Tàn Phương Dị Đan hái được ngoài hoang dã dùng lần đầu để học, nhặt dư thì mang vào Vạn Bảo Lâu ký gửi được giá lắm.",
        "Chủ Tửu Lâu đang ủ mẻ linh tửu mới ở góc chum tây-bắc, nghe đâu phải tới đợt sau mới mở bán."
      ]
    })
  ]);

  // Thông tin các biển chờ / công trình sắp mở
  var SIGN_DEFS = Object.freeze({
    "thiet-khi": Object.freeze({
      id: "thiet-khi",
      title: "Sạp Thiết Khí • Đang Thu Xếp",
      badge: "Sắp Khai Mở",
      iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-kiem-linh.webp",
      body: "Lò rèn và giá binh khí đang được thu xếp lại sau trận sương đục. Giai đoạn kế tiếp sẽ mở bán phôi binh khí giới hạn ngày và dịch vụ tôi luyện trang bị."
    }),
    "phu-sap-quy-thi": Object.freeze({
      id: "phu-sap-quy-thi",
      title: "Ngõ Tư Gia & Phù Sạp",
      badge: "Gói 4.2",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-phu-luc.webp",
      body: "Lối về Nhà Riêng / Hầm Rượu & khu nghề phụ — mở ở Gói 4.2."
    }),
    "goc-u-linh-tuu": Object.freeze({
      id: "goc-u-linh-tuu",
      title: "Kho Rượu Quán",
      badge: "Gói 4.2",
      iconUrl: "assets/ui/icons/items/archetypes/arch-mat-linh-dich.webp",
      body: "Nơi mua/bán rượu ủ sẵn & tửu phương — mở ở Gói 4.2. Tự ủ rượu tại Hầm Rượu Nhà Riêng."
    })
  });

  // Hồ sơ NPC đứng quầy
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
      subtitle: "Nghỉ dưỡng hồi HP / Minh Tâm • Nghe tin đồn",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp",
      greeting: "Mời đạo hữu ngồi tạm chén trà ấm cho tỉnh thần. Ngoài cổng thành sương gió dày lắm."
    }),
    "bang-cao-thi": Object.freeze({
      id: "bang-cao-thi",
      name: "Bảng Cáo Thị Hành Trấn",
      subtitle: "Ủy thác hàng ngày • Làm mới theo ngày",
      iconUrl: "assets/ui/icons/items/archetypes/arch-art-phu-gian-dien.webp",
      greeting: "Các việc vặt và ủy thác dọn quái quanh Hành Trấn được dán mới mỗi ngày."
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
    version: "9.13.0",
    TOWN_SUBZONES: TOWN_SUBZONES,
    SUBZONE_IDS: Object.freeze(Object.keys(TOWN_SUBZONES)),
    NPC_DEFS: NPC_DEFS,
    SIGN_DEFS: SIGN_DEFS,
    COUNTER_NPC_DEFS: COUNTER_NPC_DEFS,
    getSubZone: getSubZone,
    isSubZoneId: isSubZoneId
  });
});
