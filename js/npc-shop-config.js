/*
 * js/npc-shop-config.js — Cấu hình Data-Driven cho Dược Phố, Y Quán, Tửu Lâu & Thu Mua Rác (Gói 4.1, ?v=9.13.0)
 * - 100% ID vật phẩm thật khớp js/items.js + 320 dòng public.item_catalog (KHÔNG bán tan-phuong-*).
 * - Khóa chống lật giá: mọi giá thu mua rác BẮT BUỘC < min_market_price (dan-phe-tap-duoc <= 14 < 16).
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.NPC_SHOP_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // Hàng Dược Phố xoay vòng tất định theo hash(dayKey + "duoc-pho")
  // Giá bán nằm gọn trong [min_market_price..max_market_price], KHÔNG bán tan-phuong-*
  var APOTHECARY_SHOP = Object.freeze({
    npcId: "duoc-pho-y-quan",
    dailySlots: 5,
    pool: Object.freeze([
      Object.freeze({ id: "tieu-duong-tang-dan", price: 35, dailyCap: 4 }),
      Object.freeze({ id: "thanh-tam-dan", price: 55, dailyCap: 3 }),
      Object.freeze({ id: "ho-than-dan", price: 65, dailyCap: 3 }),
      Object.freeze({ id: "dan-thanh-doc-ha", price: 75, dailyCap: 3 }),
      Object.freeze({ id: "phu-duoc-xich-duong-thao", price: 85, dailyCap: 3 }),
      Object.freeze({ id: "phu-duoc-bach-suong-diep", price: 85, dailyCap: 3 }),
      Object.freeze({ id: "phu-duoc-co-mo-thao", price: 145, dailyCap: 2 }),
      Object.freeze({ id: "dan-pha-canh-truc-co", price: 140, dailyCap: 1 }),
      Object.freeze({ id: "seed-thanh-tam-thao", price: 25, dailyCap: 4 }),
      Object.freeze({ id: "herb-thanh-tam-thao", price: 48, dailyCap: 3 })
    ])
  });

  // Dịch vụ Y Quán (dùng healPlayerHp, clamp pillToxicity [0..120], ORGAN_SYSTEM.heal)
  var CLINIC_SERVICES = Object.freeze([
    Object.freeze({
      id: "clinic-detox",
      name: "Châm Cứu Xả Đan Độc",
      costLt: 45,
      dailyCap: 3,
      toxicityReduce: 35,
      desc: "Châm cứu dẫn khí, xả thẳng -35 điểm Đan Độc (về tối thiểu 0%)."
    }),
    Object.freeze({
      id: "clinic-organ",
      name: "Điều Tức Dưỡng Ngũ Tạng",
      costLt: 85,
      dailyCap: 2,
      organHeal: 22,
      hpHealPct: 0.25,
      desc: "Bồi bổ tạng phủ (+22% Ngũ Tạng & hồi 25% HP tối đa)."
    })
  ]);

  // Dịch vụ Tửu Lâu (hồi HP + Minh Tâm, giới hạn theo ngày)
  var TAVERN_SERVICES = Object.freeze([
    Object.freeze({
      id: "tavern-tea",
      name: "Trà Tĩnh Thần (Nghỉ Nhanh)",
      costLt: 25,
      dailyCap: 4,
      hpHealPct: 0.45,
      sanityGain: 28,
      desc: "Hồi 45% HP tối đa và +28 Minh Tâm."
    }),
    Object.freeze({
      id: "tavern-room",
      name: "Phòng Trọ Hậu Trấn (Nghỉ Sâu)",
      costLt: 60,
      dailyCap: 2,
      hpHealPct: 1.0,
      sanityGain: 60,
      toxicityReduce: 12,
      desc: "Hồi đầy 100% HP, +60 Minh Tâm và dịu -12 điểm Đan Độc."
    })
  ]);

  var TAVERN_RUMORS = Object.freeze([
    "Đêm mưa ở R=6 thường lộ thêm Hàn Thảo; nếu gặp Hộ Dược Linh Dị mà thắng, có cơ hội nhặt cuộn Tàn Phương Dị Đan.",
    "Luyện Đan v2 phối Hàn + Ôn dễ nổi sóng Nghịch Dược — kẹp thêm Trấn Ma Thủy ở Khe 3 sẽ hòa dịu mà vẫn giữ tỷ lệ Đan Văn.",
    "Đồ phẩm Phàm/Hạ chật kho có thể thanh lý nhanh tại Chưởng Quầy Vạn Bảo Lâu, còn đồ Linh trở lên nên ký gửi lên sàn.",
    "Phế Đan Hỗn Tạp tuy bán rác chỉ được 12 Linh Thạch, nhưng gom 3 viên + 1 Phụ Dược Âm Sát/Độc có thể tái luyện ra Dị Đan."
  ]);

  // Khóa chống lật giá cho Thu Mua Rác tại Vạn Bảo Lâu
  // Mọi giá thu mua BẮT BUỘC strictly < min_market_price (và <= min_market_price - 2)
  var BUYBACK_CONFIG = Object.freeze({
    dailyCap: 30,
    allowedRarities: Object.freeze(["Phàm", "Hạ"]),
    maxRatioToMinMarket: 0.80,
    hardOverrides: Object.freeze({
      "dan-phe-tap-duoc": 12 // min_market_price = 16 -> khóa cứng 12 (<= 14 < 16)
    })
  });

  return Object.freeze({
    version: "9.13.0",
    APOTHECARY_SHOP: APOTHECARY_SHOP,
    CLINIC_SERVICES: CLINIC_SERVICES,
    TAVERN_SERVICES: TAVERN_SERVICES,
    TAVERN_RUMORS: TAVERN_RUMORS,
    BUYBACK_CONFIG: BUYBACK_CONFIG
  });
});
