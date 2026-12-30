/*
 * js/housing-config.js — Cấu hình Data-Driven cho Nhà Cửa & Hầm Rượu (Gói 4.2, ?v=9.14.0)
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.HOUSING_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var TIERS = Object.freeze([
    Object.freeze({
      tier: 0,
      id: "khach-tro",
      name: "Khách Trọ",
      vats: 0,
      buyCostLt: 0,
      minFloor: 1,
      deepAging: false,
      brewTimeMult: 1.0,
      desc: "Chưa có chỗ ở cố định (0 vò ủ rượu)."
    }),
    Object.freeze({
      tier: 1,
      id: "phong-thue",
      name: "Phòng Thuê Tửu Lâu",
      vats: 2,
      buyCostLt: 0,
      minFloor: 1,
      deepAging: false,
      brewTimeMult: 1.0,
      rentOptions: Object.freeze([
        Object.freeze({ id: "rent-3d", days: 3, costLt: 60, label: "Thuê 3 ngày (60 Hạ)" }),
        Object.freeze({ id: "rent-7d", days: 7, costLt: 120, label: "Thuê 7 ngày (120 Hạ)" })
      ]),
      desc: "Mở Nhà Riêng & 2 vò ủ ở Hầm Rượu trong thời hạn thuê."
    }),
    Object.freeze({
      tier: 2,
      id: "tieu-xa",
      name: "Tiểu Xá",
      vats: 3,
      buyCostLt: 1200,
      minFloor: 1,
      deepAging: false,
      brewTimeMult: 1.0,
      desc: "Mua đứt nhà nhỏ ở Ngõ Tư Gia — vĩnh viễn mở 3 vò ủ."
    }),
    Object.freeze({
      tier: 3,
      id: "tieu-vien",
      name: "Tiểu Viện",
      vats: 4,
      buyCostLt: 4500,
      minFloor: 3, // Trúc Cơ+
      minRealmLabel: "Trúc Cơ (Tầng 3+)",
      deepAging: true,
      brewTimeMult: 0.95,
      desc: "Viện kín rêu phong (Trúc Cơ+) — 4 vò ủ & mở Ủ Sâu Trường Niên."
    }),
    Object.freeze({
      tier: 4,
      id: "dai-trach",
      name: "Đại Trạch",
      vats: 6,
      buyCostLt: 15000,
      minFloor: 4, // Kim Đan+
      minRealmLabel: "Kim Đan (Tầng 4+)",
      deepAging: true,
      brewTimeMult: 0.85,
      desc: "Phủ đệ cổ (Kim Đan+) — trọn 6 vò ủ, Ủ Sâu Trường Niên & giảm 15% thời gian ủ."
    })
  ]);

  var BED_REST = Object.freeze({
    id: "home-bed-rest",
    dailyCap: 2,
    hpHealPct: 0.65,
    sanityGain: 35,
    desc: "Nghỉ dưỡng miễn phí trên giường Nhà Riêng (+65% HP, +35 Minh Tâm, 2 lần/ngày)."
  });

  function getTierDef(tier) {
    var t = Math.max(0, Math.min(TIERS.length - 1, Math.floor(Number(tier) || 0)));
    return TIERS[t] || TIERS[0];
  }

  return Object.freeze({
    version: "9.14.0",
    TIERS: TIERS,
    BED_REST: BED_REST,
    getTierDef: getTierDef
  });
});
