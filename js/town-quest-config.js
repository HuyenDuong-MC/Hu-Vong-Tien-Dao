/*
 * js/town-quest-config.js — Mẫu Nhiệm Vụ Ngày Bảng Cáo Thị Hành Trấn (Gói 4.1, ?v=9.13.0)
 * Làm mới tất định theo dayKey, thưởng Linh Thạch + nguyên liệu lẻ (100% ID thật).
 */
(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.TOWN_QUEST_CONFIG = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var DAILY_QUEST_COUNT = 3;

  var QUEST_TEMPLATES = Object.freeze([
    Object.freeze({
      id: "dq-hunt-r6",
      title: "Tuần Tiễu Vòng Ngoài",
      kind: "hunt_wild",
      targetCount: 2,
      desc: "Hạ 2 quái hoặc dọn 2 điểm hoang dã ngoài R=6 (tính từ khi nhận ủy thác).",
      rewardLt: 95,
      rewardItems: Object.freeze(["tieu-duong-tang-dan"])
    }),
    Object.freeze({
      id: "dq-submit-herb-ha",
      title: "Thu Gom Thảo Dược Sơ Cấp",
      kind: "submit_item",
      itemId: "phu-duoc-xich-duong-thao",
      targetCount: 1,
      desc: "Nộp 1 Xích Dương Thảo hái ngoài bản đồ cho Dược Phố Hành Trấn.",
      rewardLt: 115,
      rewardItems: Object.freeze(["seed-thanh-tam-thao"])
    }),
    Object.freeze({
      id: "dq-submit-herb-han",
      title: "Chưng Cất Sương Lạnh",
      kind: "submit_item",
      itemId: "phu-duoc-bach-suong-diep",
      targetCount: 1,
      desc: "Nộp 1 Bạch Sương Diệp để Tửu Lâu làm mát hầm ủ.",
      rewardLt: 115,
      rewardItems: Object.freeze(["thanh-tam-dan"])
    }),
    Object.freeze({
      id: "dq-submit-pill-detox",
      title: "Bổ Sung Tẩy Độc Cho Tuần Tra",
      kind: "submit_item",
      itemId: "dan-thanh-doc-ha",
      targetCount: 1,
      desc: "Nộp 1 Tẩy Độc Thảo Hoàn cho đội tuần tra cổng thành.",
      rewardLt: 120,
      rewardItems: Object.freeze(["phu-duoc-co-mo-thao"])
    }),
    Object.freeze({
      id: "dq-submit-waste-pill",
      title: "Thu Hồi Phế Đan Thử Nghiệm",
      kind: "submit_item",
      itemId: "dan-phe-tap-duoc",
      targetCount: 2,
      desc: "Nộp 2 Phế Đan Hỗn Tạp cho Y Quán nghiên cứu giải độc.",
      rewardLt: 65,
      rewardItems: Object.freeze(["ho-than-dan"])
    })
  ]);

  return Object.freeze({
    version: "9.13.0",
    DAILY_QUEST_COUNT: DAILY_QUEST_COUNT,
    QUEST_TEMPLATES: QUEST_TEMPLATES
  });
});
