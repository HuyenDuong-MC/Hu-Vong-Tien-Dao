(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.LINH_DI_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (root) {
  "use strict";

  function findExistingNguQuyEntry(id, targetRoot) {
    var r = targetRoot || root;
    var nq = (typeof NGU_QUY_SYSTEM !== "undefined" && NGU_QUY_SYSTEM) || (r && r.NGU_QUY_SYSTEM);
    if (!nq || !Array.isArray(nq.pool)) return null;
    for (var i = 0; i < nq.pool.length; i++) {
      if (nq.pool[i] && nq.pool[i].id === id) return nq.pool[i];
    }
    return null;
  }

  var existingQuyNhan = findExistingNguQuyEntry("quy-nhan", root);
  var quyNhanRuleText = (existingQuyNhan && existingQuyNhan.quyLuat)
    || "Nó dò xét theo CHUYỂN ĐỘNG, không phải ánh nhìn — đứng im tuyệt đối thì nó mù, còn cử động dù chỉ một chút cũng bị phát hiện ngay.";
  var quyNhanHintText = (existingQuyNhan && existingQuyNhan.vagueHint)
    || "Một con mắt đỏ hiện ra giữa không trung, tròng mắt rung lên theo từng nhịp tim của ngươi. Ngươi càng cử động, nó càng mở to.";

  // 3 Lệ Quỷ Thần Bí Phục Tô đợt 1 (0 ảnh mới: dùng tạm foe.png + hasCustomAsset: false)
  // Quỷ Nhãn gắn trực tiếp vào entry sẵn có trong js/ngu-quy.js (preserveExistingRules: true, KHÔNG nhân đôi trong NGU_QUY_SYSTEM.pool)
  var LINH_DI_DEFS = Object.freeze([
    {
      id: "quy-nhan",
      name: (existingQuyNhan && existingQuyNhan.name) || "Quỷ Nhãn",
      linkedDomainId: "bach-cot-thu",
      preserveExistingRules: true,
      hasFx: Boolean(existingQuyNhan ? existingQuyNhan.hasFx : true),
      biomeIds: ["vong-the-bien-gioi", "hu-anh-tram-lam", "co-thien-di-tich", "hu-vong-hach-tam", "phuc-to-than-mieu"],
      ruleType: "motion_sense",
      triggerRule: "Cử động vội hoặc rút lui mù khi con mắt đỏ đang khóa nhìn -> bị ánh mắt xuyên thấu phạt nặng Minh Tâm và Khí Huyết.",
      safeExitRule: "Quan Sát mở manh mối, chọn Thủ / Hạ Khí (đứng im tuyệt đối) rồi Rút Lui an toàn.",
      containmentReq: { suppressTarget: 100, minQuyTuBranch: true, preferItemId: "hoang-kim-quy-hap", initialRevival: 0 },
      backlashCost: { ghostTaintPerResist: 8, ghostTaintOnContain: 12, sanityPerProbe: 6, blindRetreatSanity: 16, blindRetreatHpPct: 0.15 },
      sealCost: { itemIds: ["tran-ma-phu", "vp-thanh-tam-phu"], fallbackSanity: 12, fallbackLinhThach: 25 },
      clueSteps: [
        quyNhanHintText,
        "Quy luật thật: " + quyNhanRuleText
      ],
      loreLine: "«Một con mắt đỏ lơ lửng giữa không trung — ngươi càng cử động, nó càng mở to.»",
      nguQuyProfile: null,
      assetPath: "assets/sprites/linhdi/quy-nhan.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#b84b5c"
    },
    {
      id: "quy-go-cua",
      name: "Quỷ Gõ Cửa",
      linkedDomainId: "truong-hoc-so-3",
      preserveExistingRules: false,
      biomeIds: ["u-minh-co-trach", "suong-xam-co-thanh", "hoang-tuyen-do-khau", "huyet-nguyet-te-dan"],
      ruleType: "knock_three",
      triggerRule: "Đáp lời, đánh vội hay phong ấn khi tín hiệu 3 tiếng gõ cửa đang bật -> phạt nặng Minh Tâm, áp lực âm khí và tổn hại Tâm/Phế.",
      safeExitRule: "Quan Sát mở manh mối, chọn Thủ / Hạ Khí (im lặng lánh nguồn âm) hóa giải nhịp gõ rồi Rút Lui an toàn.",
      containmentReq: { suppressTarget: 100, minQuyTuBranch: true, preferItemId: "hoang-kim-quy-hap", initialRevival: 14 },
      backlashCost: { ghostTaintPerResist: 9, ghostTaintOnContain: 14, sanityPerProbe: 7, knockSanityLoss: 16, knockHpPct: 0.12, knockOrganDmg: 8, blindRetreatSanity: 18, blindRetreatHpPct: 0.16 },
      sealCost: { itemIds: ["tran-ma-phu", "vp-thanh-tam-phu"], fallbackSanity: 14, fallbackLinhThach: 30 },
      clueSteps: [
        "Dòng phấn trắng nguệch ngoạc trước cửa lớp: «ĐỪNG MỞ» — ngoài hành lang vang lên 3 tiếng gõ khô khốc.",
        "Quy luật thật: Khi nhịp gõ 3 tiếng đang vang, tuyệt đối KHÔNG đáp lời hay đánh vội — hãy Thủ / Hạ Khí (im lặng, lánh nguồn âm) rồi mới rút lui hoặc phong ấn."
      ],
      loreLine: "«Cốc... cốc... cốc... Đừng mở cửa khi 3 tiếng gõ ngoài hành lang chưa dứt.»",
      nguQuyProfile: {
        id: "quy-go-cua",
        name: "Quỷ Gõ Cửa",
        rank: "C",
        tamable: true,
        quyLuat: "Im lặng, hạ khí lánh nguồn âm khi 3 tiếng gõ cửa vang lên để tránh đòn âm khí và tổn thương Tâm/Phế.",
        smDesc: "Tam Khấu Đoạt Hồn: giáng 3 nhịp gõ âm ty khóa đứng địch thủ (mỗi lần dùng đẩy mạnh Quỷ Hóa).",
        smDmgMult: 2.05,
        smExtra: "stun"
      },
      assetPath: "assets/sprites/linhdi/quy-go-cua.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#9b74bd"
    },
    {
      id: "vo-dau-quy-anh",
      name: "Vô Đầu Quỷ Ảnh",
      linkedDomainId: "trung-tam-thuong-mai",
      preserveExistingRules: false,
      biomeIds: ["quy-khoc-co-tran", "vo-gian-hu-hai", "thi-son-huyet-hai", "vo-thuong-hu-dien", "thien-ngoai-tang-vuc"],
      ruleType: "shadow_no_repeat",
      triggerRule: "Lặp cùng 1 hành động 2 lượt liên tiếp hoặc tấn công mù trong pha tối -> bị xén maxHp tạm trong trận + tăng Quỷ Hóa.",
      safeExitRule: "Đổi hành động khác lượt trước hoặc Thủ / Hạ Khí (giữ sáng tách bóng) rồi Rút Lui an toàn.",
      containmentReq: { suppressTarget: 100, minQuyTuBranch: true, preferItemId: "hoang-kim-quy-hap", initialRevival: 15 },
      backlashCost: { ghostTaintPerResist: 8, ghostTaintOnContain: 13, sanityPerProbe: 6, repeatMaxHpClipPct: 0.12, shadowGhostGain: 7, blindRetreatSanity: 15, blindRetreatHpPct: 0.15 },
      sealCost: { itemIds: ["tran-ma-phu", "vp-thanh-tam-phu"], fallbackSanity: 13, fallbackLinhThach: 28 },
      clueSteps: [
        "Một cái bóng cụt cổ trượt dọc hành lang tối, lặng lẽ áp sát tìm cách chồng khít lên bóng lưng ngươi.",
        "Quy luật thật: Tránh chồng bóng lộ gáy trong tối — đổi hành động khác lượt trước hoặc Thủ / Hạ Khí (giữ sáng tách bóng) để không bị xén Khí Huyết tối đa tạm thời."
      ],
      loreLine: "«Đừng để cái bóng cụt cổ trùng khít lên bóng lưng ngươi giữa bóng tối.»",
      nguQuyProfile: {
        id: "vo-dau-quy-anh",
        name: "Vô Đầu Quỷ Ảnh",
        rank: "C",
        tamable: true,
        quyLuat: "Đổi hành động khác lượt trước và giữ sáng tách bóng trong pha tối để không bị xén maxHp tạm.",
        smDesc: "Vô Đầu Nhiếp Ảnh: mượn bóng cụt cổ trói bóng địch thủ giáng đòn âm lạnh xuyên phòng.",
        smDmgMult: 2.1
      },
      assetPath: "assets/sprites/linhdi/vo-dau-quy-anh.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#8e6eb3"
    }
  ]);

  var LINH_DI_BY_ID = {};
  for (var i = 0; i < LINH_DI_DEFS.length; i++) {
    LINH_DI_BY_ID[LINH_DI_DEFS[i].id] = LINH_DI_DEFS[i];
  }

  function getLinhDiById(id) {
    return LINH_DI_BY_ID[String(id || "")] || null;
  }

  function resolveLinhDiForNode(nodeOrId, biomeId) {
    var rawId = typeof nodeOrId === "string" ? nodeOrId : (nodeOrId && (nodeOrId.linhDiId || nodeOrId.id));
    if (rawId && LINH_DI_BY_ID[rawId]) return LINH_DI_BY_ID[rawId];
    var bid = String(biomeId || (nodeOrId && nodeOrId.biomeId) || "");
    if (bid) {
      for (var k = 0; k < LINH_DI_DEFS.length; k++) {
        if (LINH_DI_DEFS[k].biomeIds.indexOf(bid) !== -1) return LINH_DI_DEFS[k];
      }
    }
    var s = String(rawId || bid || "quy-nhan");
    var sum = 0;
    for (var j = 0; j < s.length; j++) sum += s.charCodeAt(j);
    return LINH_DI_DEFS[sum % LINH_DI_DEFS.length];
  }

  // Chỉ đăng ký quy-go-cua & vo-dau-quy-anh vào NGU_QUY_SYSTEM.pool (TUYỆT ĐỐI KHÔNG nhân đôi quy-nhan sẵn có)
  function registerIntoNguQuyPool(targetRoot) {
    var r = targetRoot || root;
    var nq = (typeof NGU_QUY_SYSTEM !== "undefined" && NGU_QUY_SYSTEM) || (r && r.NGU_QUY_SYSTEM);
    if (!nq || !Array.isArray(nq.pool)) return 0;
    var added = 0;
    for (var m = 0; m < LINH_DI_DEFS.length; m++) {
      var def = LINH_DI_DEFS[m];
      if (def.preserveExistingRules || !def.nguQuyProfile) continue;
      var prof = def.nguQuyProfile;
      var exists = nq.pool.some(function (q) { return q && q.id === prof.id; });
      if (!exists) {
        nq.pool.push(prof);
        added++;
      }
    }
    return added;
  }

  registerIntoNguQuyPool(root);

  return {
    LINH_DI_DEFS: LINH_DI_DEFS,
    LINH_DI_BY_ID: LINH_DI_BY_ID,
    getLinhDiById: getLinhDiById,
    resolveLinhDiForNode: resolveLinhDiForNode,
    registerIntoNguQuyPool: registerIntoNguQuyPool
  };
});
