/*
 * js/profession-config.js — Cấu hình Data-Driven cho Khung Bách Nghệ (Gói 4.2, ?v=9.14.0)
 * 4 nghề: Đan Đạo (bảo lưu v9.12.1), Tửu Đạo (mở mới), Khí Đạo & Phù Đạo (chờ gói sau).
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.PROFESSION_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var PROFESSIONS = Object.freeze([
    Object.freeze({
      id: "alchemy",
      name: "Đan Đạo",
      status: "active",
      iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-dan-lo-dinh.webp",
      desc: "Luyện đan 3 khe & khống hỏa 3 nhịp tại đan lô.",
      starterEnabled: true,
      starterLabel: "Dược Đồng",
      starterNote: "Đặt Đan Đạo làm Chủ Nghệ • Tặng 1 Thanh Tâm Thảo.",
      starterAffinityRoots: Object.freeze(["Hỏa Linh Căn", "Mộc Linh Căn"]),
      starterKit: Object.freeze({ items: Object.freeze(["herb-thanh-tam-thao"]), freeRentDays: 0 })
    }),
    Object.freeze({
      id: "brewing",
      name: "Tửu Đạo",
      status: "active",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-linh-dich-ngoc.webp",
      desc: "Ủ linh tửu & dị tửu theo thời gian thực tại Hầm Rượu Nhà Riêng (không cộng Đan Độc).",
      starterEnabled: true,
      starterLabel: "Tửu Đồ",
      starterNote: "Mở sẵn Tửu Đạo (Chủ Nghệ) • Tặng 3 ngày Phòng Thuê + 1 Tửu Khúc Cổ + 1 Thanh Tâm Thảo.",
      starterAffinityRoots: Object.freeze(["Thủy Linh Căn", "Thổ Linh Căn", "Băng Linh Căn"]),
      starterKit: Object.freeze({ items: Object.freeze(["tuu-khuc-co", "herb-thanh-tam-thao"]), freeRentDays: 3 })
    }),
    Object.freeze({
      id: "forging",
      name: "Khí Đạo",
      status: "planned",
      iconUrl: "assets/ui/icons/items/archetypes/arch-wpn-kiem-linh.webp",
      desc: "Rèn & tôi luyện pháp khí tại Sạp Thiết Khí (sắp khai mở).",
      starterEnabled: false,
      starterLabel: "Thiết Tượng",
      starterNote: "Sắp khai mở tại Sạp Thiết Khí",
      starterAffinityRoots: Object.freeze(["Kim Linh Căn", "Hỏa Linh Căn", "Lôi Linh Căn"]),
      starterKit: Object.freeze({ items: Object.freeze([]), freeRentDays: 0 })
    }),
    Object.freeze({
      id: "talisman",
      name: "Phù Đạo",
      status: "planned",
      iconUrl: "assets/ui/icons/items/archetypes/arch-con-phu-luc.webp",
      desc: "Vẽ bùa chú & trận phù tại Ngõ Phù Sạp (sắp khai mở).",
      starterEnabled: false,
      starterLabel: "Phù Đồ",
      starterNote: "Sắp khai mở tại Ngõ Phù Sạp",
      starterAffinityRoots: Object.freeze(["Quang Linh Căn", "Ám Linh Căn", "Lôi Linh Căn"]),
      starterKit: Object.freeze({ items: Object.freeze([]), freeRentDays: 0 })
    })
  ]);

  var SPECIALIZE_COOLDOWN_MS = 24 * 3600 * 1000;
  var STARTER_NONE_LABEL = "Tán Tu";

  function getStarterLabel(profId) {
    if (!profId || profId === "none") return STARTER_NONE_LABEL;
    var found = PROFESSIONS.find(function (p) { return p.id === profId; });
    return found ? (found.starterLabel || found.name) : STARTER_NONE_LABEL;
  }

  // Giới hạn số ô nghề theo tầng cảnh giới (mặc định 2: 1 Chủ Nghệ + 1 Phụ Nghệ)
  function getMaxSlotsForFloor(floor) {
    var f = Math.max(1, Math.floor(Number(floor) || 1));
    if (f >= 6) return 4;
    if (f >= 4) return 3;
    return 2;
  }

  var BREWING_INITIATION = Object.freeze({
    costLt: 80,
    reqItemId: "herb-thanh-tam-thao",
    reqQty: 1,
    desc: "Nộp 80 Linh Thạch + 1 Thanh Tâm Thảo tại Chưởng Quầy Tửu Lâu để bái sư nhập môn Tửu Đạo."
  });

  return Object.freeze({
    version: "9.14.1",
    PROFESSIONS: PROFESSIONS,
    BREWING_INITIATION: BREWING_INITIATION,
    SPECIALIZE_COOLDOWN_MS: SPECIALIZE_COOLDOWN_MS,
    STARTER_NONE_LABEL: STARTER_NONE_LABEL,
    getStarterLabel: getStarterLabel,
    getMaxSlotsForFloor: getMaxSlotsForFloor
  });
});
