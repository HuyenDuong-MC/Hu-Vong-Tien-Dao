/*
 * js/content-pack-v23.js — Gói Nội Dung Mở Rộng Đợt A (v2.3.0)
 * Data-Driven:
 *  1. 6 Quái & Boss Dị Biến (Tầng 4–9) nạp tự động vào MONSTER_DATA.foes
 *  2. 10 Kỳ Ngộ & Biến Cố Hắc Ám (kind: "dark-encounter") tương tác Ngũ Tạng / Suy Tàn / Đạo Quỷ
 *  3. 3 Công thức Luyện Đan mới nối mượt vào hệ thống Chế Đồ hiện có
 */
(function (global) {
  "use strict";

  const KIM_DAN_MATS = [
    "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
    "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
    "mat-hu-vong-hach", "mat-me-vong-tinh"
  ];

  // =========================================================================
  // 1. QUÁI & BOSS DỊ BIẾN TẦNG 4–9 (Base stats hiệu chỉnh theo hệ số hpScale/atkScale của engine)
  // =========================================================================
  const EXTRA_FOES = [
    {
      id: "foe-huyet-lien-thi-ma",
      name: "Huyết Liên Thi Ma",
      kind: "Quỷ Dị",
      isQuyDi: true,
      minFloor: 4,
      maxFloor: 6,
      hp: 155,
      atk: 26,
      xp: 1.30,
      zones: ["huyet-nguyet-te-dan", "suong-xam-co-thanh", "co-thien-di-tich"],
      origin: "Huyết Trì Phế Tích • Tầng 4+",
      lootPool: ["vp-cuu-menh-huyet-ngoc", "vp-huyet-hoan", "vp-ho-mach-linh-dan"]
    },
    {
      id: "foe-vo-dien-phap-tuong",
      name: "Vô Diện Pháp Tướng",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 5,
      maxFloor: 7,
      hp: 245,
      atk: 34,
      xp: 1.75,
      zones: ["co-thien-di-tich", "suong-xam-co-thanh", "vo-gian-hu-hai"],
      origin: "Cổ Điện Không Mặt • Tầng 5+",
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-thanh-minh-dan-lo", "vp-huyen-giap-phu", "sm-linh-tran-bao-pha"]
    },
    {
      id: "foe-thon-hon-co-trung",
      name: "Thôn Hồn Cổ Trùng",
      kind: "Quỷ Dị",
      isQuyDi: true,
      minFloor: 6,
      maxFloor: 8,
      hp: 215,
      atk: 38,
      xp: 1.45,
      zones: ["hoang-tuyen-do-khau", "u-minh-co-trach", "vo-gian-hu-hai"],
      origin: "U Minh Trùng Cốc • Tầng 6+",
      lootPool: ["vp-hon-dang-dan-dan", "tran-ma-phu", "vp-tinh-tam-huong", "sm-bach-quy-da-hanh"]
    },
    {
      id: "foe-xich-huyet-kiem-no",
      name: "Xích Huyết Kiếm Nô",
      kind: "Tinh Anh",
      isQuyDi: false,
      minFloor: 7,
      maxFloor: 9,
      hp: 270,
      atk: 44,
      xp: 1.60,
      zones: ["thi-son-huyet-hai", "thien-ngoai-tang-vuc"],
      origin: "Kiếm Trũng Huyết Sát • Tầng 7+",
      lootPool: ["vp-hoi-xuan-linh-tieu", "vp-cuong-huyet-dan", "sm-kiem-khi-hoa-hong", "sm-bat-hoai-chien-hong"]
    },
    {
      id: "foe-hu-vong-chi-dong",
      name: "Hư Võng Chi Đồng (Phân Thân)",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 8,
      maxFloor: 9,
      hp: 360,
      atk: 54,
      xp: 2.00,
      zones: ["phuc-to-than-mieu", "vo-thuong-hu-dien", "hu-vong-hach-tam"],
      origin: "Vực Sâu Hư Võng • Tầng 8+",
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-tinh-tam-huong", "mat-hu-vong-hach", "mat-me-vong-tinh"]
    },
    {
      id: "foe-thien-kiep-doa-tien",
      name: "Thiên Kiếp Đọa Tiên",
      kind: "Boss",
      isQuyDi: true,
      minFloor: 9,
      maxFloor: 9,
      hp: 460,
      atk: 66,
      xp: 2.25,
      zones: ["vo-thuong-hu-dien", "thien-ngoai-tang-vuc"],
      origin: "Cửu Trọng Thiên Kiếp • Tầng 9",
      lootPool: ["vp-thien-tang-huyen-tinh", "vp-cuu-menh-huyet-ngoc", "vp-cuong-huyet-dan", "cau-loi-phu"]
    }
  ];

  // =========================================================================
  // 2. 10 KỲ NGỘ & BIẾN CỐ HẮC ÁM (Data-Driven)
  // =========================================================================
  const DARK_ENCOUNTERS = [
    {
      id: "de-cho-den-am-gian",
      title: "[Kỳ Ngộ] Chợ Đen Âm Gian",
      desc: "Giữa sương mù hiện ra một sạp hàng không có bóng người, chủ sạp đeo mặt nạ giấy chìa ra bình đan dược và túi nguyên liệu cổ.",
      minFloor: 1,
      options: [
        { id: "blood", label: "Hiến 20% Khí Huyết đổi Đan Hiếm (Hộ Mạch / Huyền Giáp / Cửu Mệnh)" },
        { id: "ghost", label: "Nhận +12 Quỷ Hóa đổi 1 Nguyên Liệu Kim Đan ngẫu nhiên" },
        { id: "leave", label: "Lặng lẽ rời đi (+10 Minh Tâm)" }
      ]
    },
    {
      id: "de-te-dan-huyet-nhuc",
      title: "[Kỳ Ngộ] Tế Đàn Huyết Nhục",
      desc: "Một tế đàn đá thấm máu tươi còn ấm, trên mặt khắc phù văn dẫn sát khí vào binh khí.",
      minFloor: 2,
      options: [
        { id: "sacrifice", label: "Hiến tế 1 món thường trong kho → +35% sát thương đòn kế & +Tu Vi" },
        { id: "absorb", label: "Hấp thu huyết sát trực tiếp → +Tu Vi lớn, +12 Dị Hóa (rủi ro mất HP)" },
        { id: "destroy", label: "Đập nát tế đàn (+12 Minh Tâm, giảm -6 Quỷ Hóa)" }
      ]
    },
    {
      id: "de-tan-hon-tien-boi",
      title: "[Kỳ Ngộ] Tàn Hồn Tiền Bối",
      desc: "Một luồng tàn niệm cổ xưa lơ lửng bên hài cốt tọa hóa, muốn truyền thụ tâm đắc trước khi tiêu tán.",
      minFloor: 1,
      options: [
        { id: "accept", label: "Tiếp nhận truyền công (Minh Tâm ≥ 60: +Tu Vi & +1 Điểm TT; thấp hơn dễ bị đoạt xá nhẹ)" },
        { id: "bow", label: "Chắp tay bái biệt, giữ vững đạo tâm (+15 Minh Tâm, +Tu Vi nhẹ)" }
      ]
    },
    {
      id: "de-dao-huu-trong-thuong",
      title: "[Kỳ Ngộ] Đạo Hữu Trọng Thương",
      desc: "Một tu sĩ lạ mặt gục bên vách đá, hơi thở thoi thóp, tay vẫn nắm chặt túi trữ vật.",
      minFloor: 1,
      options: [
        { id: "save", label: "Cứu chữa (tốn 1 đan hồi máu bất kỳ trong kho → nhận Tu Vi lớn + Đan/Phù hiếm)" },
        { id: "rob", label: "Cướp túi trữ vật (nhận ngay 1 vật phẩm hiếm + Tu Vi, +15 Quỷ Hóa)" },
        { id: "ignore", label: "Không xen vào nhân quả (+8 Minh Tâm)" }
      ]
    },
    {
      id: "de-linh-tuyen-o-nhiem",
      title: "[Kỳ Ngộ] Linh Tuyền Bị Ô Nhiễm",
      desc: "Dòng suối linh khí trong vắt nhưng dưới đáy thoảng mùi huyết tinh kỳ dị.",
      minFloor: 1,
      options: [
        { id: "drink", label: "Uống trực tiếp (Hồi 45% Khí Huyết + chữa 20% Ngũ Tạng, +14 Dị Hóa)" },
        { id: "purify", label: "Thanh lọc bằng linh lực (Luyện Khí hoặc Minh Tâm ≥ 65: hồi 35% HP, không ô nhiễm)" },
        { id: "skip", label: "Bỏ qua, tiếp tục hành trình (+6 Minh Tâm)" }
      ]
    },
    {
      id: "de-bia-da-co-kiem-y",
      title: "[Kỳ Ngộ] Bia Đá Cổ Kiếm Ý",
      desc: "Tấm bia đá bị chém đứt đôi vẫn tỏa ra kiếm ý sắc lạnh như cắt vào thần thức.",
      minFloor: 2,
      options: [
        { id: "comprehend", label: "Lĩnh ngộ kiếm ý (Kiếm Tu: đầy Kiếm Khí + Tu Vi + cơ hội nhận SM Kiếm Ý Hóa Hình; nhánh khác có rủi ro bị thương)" },
        { id: "observe", label: "Đứng xa quan sát (+Tu Vi nhẹ, +8 Minh Tâm)" }
      ]
    },
    {
      id: "de-suong-mu-hac-trieu",
      title: "[Kỳ Ngộ] Sương Mù Hắc Triều",
      desc: "Màn sương đen đặc quánh cuộn trào từ vết nứt thế giới, bên trong lấp lánh bảo quang yếu ớt.",
      minFloor: 1,
      minDecay: 20,
      options: [
        { id: "plunge", label: "Xông thẳng nhặt bảo vật (nhận Đan hiếm / NL Kim Đan, +14 Quỷ Hóa & mất nhẹ HP)" },
        { id: "evade", label: "Nín thở luồn lách né sương (-12 Minh Tâm, an toàn nhận +Tu Vi)" }
      ]
    },
    {
      id: "de-dong-phu-dao-quy",
      title: "[Kỳ Ngộ] Động Phủ Đạo Quỷ",
      desc: "Cửa đá phủ đầy phù chú ngược, sát khí dị hóa đặc quánh đẩy lùi mọi tu sĩ chính đạo.",
      minFloor: 3,
      options: [
        { id: "enter", label: "Mở rương ẩn (Đạo Quỷ: nhận trọn 2 món hiếm + Tu Vi không mất máu; nhánh khác phải chịu bẫy ô nhiễm)" },
        { id: "seal", label: "Dán phù trấn áp bên ngoài (+14 Minh Tâm, giảm -8 Dị Hóa)" }
      ]
    },
    {
      id: "de-lo-dan-phe-tich",
      title: "[Kỳ Ngộ] Lò Đan Phế Tích",
      desc: "Một lò luyện đan bằng đồng xanh còn âm ỉ tàn hỏa giữa đống đổ nát, bên trong tỏa mùi dược hương.",
      minFloor: 1,
      options: [
        { id: "open", label: "Khai lò lấy đan (tỷ lệ theo May Mắn: nhận 1–2 viên đan chiến thuật hoặc nổ lò mất HP)" },
        { id: "salvage", label: "Chỉ thu gom tàn dược bên ngoài (an toàn nhận 1 Tịnh Tâm Hương hoặc Thanh Tâm Đan)" }
      ]
    },
    {
      id: "de-tieng-goi-hu-vong",
      title: "[Kỳ Ngộ] Tiếng Gọi Từ Hư Võng",
      desc: "Một giọng nói thì thầm vang thẳng trong thức hải, hứa hẹn mở khóa tiềm năng nhục thân đổi lấy một phần tỉnh táo.",
      minFloor: 2,
      options: [
        { id: "answer", label: "Đáp lại tiếng gọi (-25 Minh Tâm, +10 Quỷ Hóa → nhận vĩnh viễn +2 Điểm Thuộc Tính)" },
        { id: "resist", label: "Khóa chặt thức hải, giữ vững đạo tâm (+25 Minh Tâm, giảm -10 Quỷ Hóa)" }
      ]
    }
  ];

  // =========================================================================
  // 3. 3 CÔNG THỨC LUYỆN ĐAN MỚI
  // =========================================================================
  const EXTRA_RECIPES = [
    {
      id: "craft-ho-mach-linh-dan",
      name: "Luyện: Hộ Mạch Linh Đan",
      desc: "Hồi 28% HP tối đa + chữa 15% Ngũ Tạng (dùng khi HP ≤ 80%).",
      requiresAnyCount: 2,
      outputItemId: "vp-ho-mach-linh-dan"
    },
    {
      id: "craft-huyen-giap-phu",
      name: "Chế: Huyền Giáp Phù",
      desc: "Tạo Khiên hấp thụ 60 sát thương trong trận.",
      requiresAnyCount: 2,
      outputItemId: "vp-huyen-giap-phu"
    },
    {
      id: "craft-tinh-tam-huong",
      name: "Chế: Tịnh Tâm Hương",
      desc: "Giảm -18 Quỷ Hóa, -12 Dị Hóa và hồi +15 Minh Tâm.",
      requiresAnyCount: 3,
      outputItemId: "vp-tinh-tam-huong"
    }
  ];

  let lastDarkEncounterId = "";

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function scaledXpReward(state, mult) {
    const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm().floor || 1) : 1;
    const base = (typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.baseKillXp) || 24;
    const growth = (typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.killXpGrowthPerFloor) || 1.38;
    return Math.max(12, Math.round(base * Math.pow(growth, Math.max(0, floor - 1)) * (mult || 1)));
  }

  function isPlayerDaoGui(state) {
    return Boolean(
      state &&
      ((state.branchId === "luyen-khi" && state.nguyenAnhChoice === "absorb") ||
        state.kimDanGrade === "quy-di" ||
        state.kimDanGrade === "me-vong")
    );
  }

  function addTaintSafe(state, ghostDelta, mutDelta) {
    const scalePos = (v) =>
      v > 0 && typeof ELDRITCH_RULES_SYSTEM !== "undefined" && typeof ELDRITCH_RULES_SYSTEM.scaleTaintGain === "function"
        ? ELDRITCH_RULES_SYSTEM.scaleTaintGain(state, v)
        : v;
    if (ghostDelta) state.ghostTaint = Math.max(0, Math.min(100, Number(state.ghostTaint || 0) + scalePos(ghostDelta)));
    if (mutDelta) state.mutTaint = Math.max(0, Math.min(100, Number(state.mutTaint || 0) + scalePos(mutDelta)));
  }

  function pickDarkEncounter(state) {
    if (!state) return null;
    const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm().floor || 1) : 1;
    const decay = typeof WORLD_DECAY !== "undefined" ? Number(WORLD_DECAY.getDecay() || 0) : 0;
    const eligible = DARK_ENCOUNTERS.filter((e) => {
      if (e.minFloor && floor < e.minFloor) return false;
      if (e.minDecay && decay < e.minDecay) return false;
      return true;
    });
    if (!eligible.length) return null;
    const nonRepeat = eligible.filter((e) => e.id !== lastDarkEncounterId);
    const pool = nonRepeat.length ? nonRepeat : eligible;
    const picked = pickOne(pool);
    lastDarkEncounterId = picked.id;
    return {
      kind: "dark-encounter",
      encounterId: picked.id,
      title: picked.title,
      desc: picked.desc,
      options: picked.options.map((o) => ({ ...o }))
    };
  }

  function resolveDarkEncounter(scenario, opt, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    const maxHp = Math.max(1, Number(state.maxHp || 100));
    const maxSan = Math.max(1, Number(state.maxSanity || 100));
    const luck = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", state) : Number(state.attrs?.mayMan || 10);
    const encId = scenario.encounterId;
    const act = opt.id;

    if (encId === "de-cho-den-am-gian") {
      if (act === "blood") {
        const cost = Math.max(8, Math.round(maxHp * 0.2));
        state.hp = Math.max(1, Number(state.hp || 1) - cost);
        const reward = pickOne(["vp-ho-mach-linh-dan", "vp-huyen-giap-phu", "vp-cuu-menh-huyet-ngoc", "vp-cuong-huyet-dan"]);
        state.inventory.push(reward);
        log(`[Chợ Đen Âm Gian] Trả ${cost} Khí Huyết, đổi được [${reward}] vào Kho Đồ.`);
      } else if (act === "ghost") {
        addTaintSafe(state, 12, 0);
        const mat = pickOne(KIM_DAN_MATS);
        state.inventory.push(mat);
        log(`[Chợ Đen Âm Gian] +12 Quỷ Hóa, đổi lấy nguyên liệu Kim Đan [${mat}].`);
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 10);
        log("[Chợ Đen Âm Gian] Ngươi giữ khoảng cách rời đi (+10 Minh Tâm).");
      }
    } else if (encId === "de-te-dan-huyet-nhuc") {
      if (act === "sacrifice") {
        const indices = typeof getCraftableInventoryIndices === "function" ? getCraftableInventoryIndices(state) : [];
        if (indices.length > 0) {
          const removedId = state.inventory.splice(indices[0], 1)[0];
          const xp = scaledXpReward(state, 1.0);
          state.xp += xp;
          state.nextAtkBonus = Number(state.nextAtkBonus || 0) + 0.35;
          addTaintSafe(state, 0, 5);
          log(`[Tế Đàn Huyết Nhục] Hiến tế [${removedId}] → +${xp} Tu Vi, +35% sát thương đòn kế (+5 Dị Hóa).`);
        } else {
          log("[Tế Đàn Huyết Nhục] Trong kho không có vật phẩm thường để hiến tế — tế đàn lặng lẽ tắt lịm.");
        }
      } else if (act === "absorb") {
        const xp = scaledXpReward(state, 1.45);
        state.xp += xp;
        addTaintSafe(state, 0, 12);
        if (Math.random() < 0.45) {
          const loss = Math.max(10, Math.round(maxHp * 0.14));
          state.hp = Math.max(1, Number(state.hp || 1) - loss);
          log(`[Tế Đàn Huyết Nhục] Hấp thu huyết sát nhận +${xp} Tu Vi (+12 Dị Hóa), nhưng phản phệ mất ${loss} Khí Huyết!`);
        } else {
          log(`[Tế Đàn Huyết Nhục] Hấp thu huyết sát thành công: +${xp} Tu Vi (+12 Dị Hóa).`);
        }
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 12);
        addTaintSafe(state, -6, 0);
        log("[Tế Đàn Huyết Nhục] Đập nát tế đàn: +12 Minh Tâm, -6 Quỷ Hóa.");
      }
    } else if (encId === "de-tan-hon-tien-boi") {
      if (act === "accept") {
        if (Number(state.sanity || 0) >= 60) {
          const xp = scaledXpReward(state, 1.3);
          state.xp += xp;
          state.freeAttrPoints = Number(state.freeAttrPoints || 0) + 1;
          log(`[Tàn Hồn Tiền Bối] Đạo tâm vững vàng — tiếp nhận truyền công: +${xp} Tu Vi & +1 Điểm Thuộc Tính!`);
        } else {
          state.sanity = Math.max(0, Number(state.sanity || 0) - 14);
          addTaintSafe(state, 10, 0);
          log("[Tàn Hồn Tiền Bối] Minh Tâm quá thấp (< 60), bị tàn hồn phản phệ đoạt xá nhẹ: -14 Minh Tâm, +10 Quỷ Hóa!");
        }
      } else {
        const xp = scaledXpReward(state, 0.5);
        state.xp += xp;
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 15);
        log(`[Tàn Hồn Tiền Bối] Bái biệt tiền bối: +15 Minh Tâm, +${xp} Tu Vi.`);
      }
    } else if (encId === "de-dao-huu-trong-thuong") {
      if (act === "save") {
        const healIds = ["vp-ho-mach-linh-dan", "vp-hoi-xuan-linh-tieu", "vp-cuu-menh-huyet-ngoc", "ho-than-dan", "vp-nhuc-than-ban-nhuoc-dan"];
        const idx = (state.inventory || []).findIndex((id) => healIds.includes(id));
        if (idx >= 0) {
          const used = state.inventory.splice(idx, 1)[0];
          const xp = scaledXpReward(state, 1.5);
          state.xp += xp;
          const gift = pickOne(["vp-huyen-giap-phu", "vp-tinh-tam-huong", "cau-loi-phu", "vp-cuu-menh-huyet-ngoc"]);
          state.inventory.push(gift);
          log(`[Đạo Hữu Trọng Thương] Dùng [${used}] cứu người — đạo hữu cảm tạ tặng +${xp} Tu Vi & [${gift}]!`);
        } else {
          const xp = scaledXpReward(state, 0.45);
          state.xp += xp;
          log(`[Đạo Hữu Trọng Thương] Không có đan hồi máu trong kho, ngươi chỉ kịp băng bó sơ lược (+${xp} Tu Vi).`);
        }
      } else if (act === "rob") {
        addTaintSafe(state, 15, 0);
        const xp = scaledXpReward(state, 0.85);
        state.xp += xp;
        const loot = pickOne(["vp-cuong-huyet-dan", "vp-huyen-giap-phu", "vp-ho-mach-linh-dan", ...KIM_DAN_MATS]);
        state.inventory.push(loot);
        log(`[Đạo Hữu Trọng Thương] Cướp túi trữ vật: nhận [${loot}], +${xp} Tu Vi (+15 Quỷ Hóa).`);
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 8);
        log("[Đạo Hữu Trọng Thương] Không dính nhân quả, lặng lẽ rời đi (+8 Minh Tâm).");
      }
    } else if (encId === "de-linh-tuyen-o-nhiem") {
      if (act === "drink") {
        const heal = Math.round(maxHp * 0.45);
        state.hp = Math.min(maxHp, Number(state.hp || 0) + heal);
        if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.heal(state, 20, log);
        addTaintSafe(state, 0, 14);
        log(`[Linh Tuyền Ô Nhiễm] Hồi +${heal} Khí Huyết & chữa 20% Ngũ Tạng, nhưng +14 Dị Hóa.`);
      } else if (act === "purify") {
        if (state.branchId === "luyen-khi" || Number(state.sanity || 0) >= 65) {
          const heal = Math.round(maxHp * 0.35);
          state.hp = Math.min(maxHp, Number(state.hp || 0) + heal);
          log(`[Linh Tuyền Ô Nhiễm] Thanh lọc thành công — hồi +${heal} Khí Huyết mà không dính ô nhiễm!`);
        } else {
          const heal = Math.round(maxHp * 0.18);
          state.hp = Math.min(maxHp, Number(state.hp || 0) + heal);
          addTaintSafe(state, 0, 8);
          log(`[Linh Tuyền Ô Nhiễm] Thanh lọc nửa chừng: hồi +${heal} Khí Huyết, vẫn nhiễm +8 Dị Hóa.`);
        }
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 6);
        log("[Linh Tuyền Ô Nhiễm] Cẩn trọng bỏ qua (+6 Minh Tâm).");
      }
    } else if (encId === "de-bia-da-co-kiem-y") {
      if (act === "comprehend") {
        if (state.branchId === "kiem-tu") {
          const xp = scaledXpReward(state, 1.4);
          state.xp += xp;
          state.kiemKhi = Math.max(Number(state.kiemKhi || 0), 100);
          let extra = "";
          if (!state.inventory.includes("sm-kiem-khi-hoa-hong") && Math.random() < 0.35) {
            state.inventory.push("sm-kiem-khi-hoa-hong");
            extra = " và lĩnh ngộ [SM: Kiếm Ý Hóa Hình]!";
          }
          log(`[Bia Đá Cổ Kiếm Ý] Kiếm tâm cộng hưởng: đầy Kiếm Khí, +${xp} Tu Vi${extra}`);
        } else if (Math.random() < 0.55) {
          const xp = scaledXpReward(state, 1.0);
          state.xp += xp;
          log(`[Bia Đá Cổ Kiếm Ý] Chịu đựng áp lực kiếm ý, lĩnh ngộ +${xp} Tu Vi.`);
        } else {
          const dmg = Math.max(12, Math.round(maxHp * 0.16));
          state.hp = Math.max(1, Number(state.hp || 1) - dmg);
          log(`[Bia Đá Cổ Kiếm Ý] Kiếm ý phản phệ chém rách kinh mạch: mất ${dmg} Khí Huyết!`);
        }
      } else {
        const xp = scaledXpReward(state, 0.45);
        state.xp += xp;
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 8);
        log(`[Bia Đá Cổ Kiếm Ý] Đứng xa cảm nhận: +${xp} Tu Vi, +8 Minh Tâm.`);
      }
    } else if (encId === "de-suong-mu-hac-trieu") {
      if (act === "plunge") {
        addTaintSafe(state, 14, 0);
        const dmg = Math.max(8, Math.round(maxHp * 0.1));
        state.hp = Math.max(1, Number(state.hp || 1) - dmg);
        const reward = pickOne(["vp-cuong-huyet-dan", "vp-huyen-giap-phu", "vp-tinh-tam-huong", ...KIM_DAN_MATS]);
        state.inventory.push(reward);
        log(`[Sương Mù Hắc Triều] Xông sương đoạt được [${reward}], mất ${dmg} HP & +14 Quỷ Hóa!`);
      } else {
        state.sanity = Math.max(0, Number(state.sanity || 0) - 12);
        const xp = scaledXpReward(state, 0.85);
        state.xp += xp;
        log(`[Sương Mù Hắc Triều] Nín thở né sương an toàn: -12 Minh Tâm, +${xp} Tu Vi.`);
      }
    } else if (encId === "de-dong-phu-dao-quy") {
      if (act === "enter") {
        if (isPlayerDaoGui(state)) {
          const xp = scaledXpReward(state, 1.5);
          state.xp += xp;
          const r1 = pickOne(["vp-huyet-hoan", "vp-cuong-huyet-dan"]);
          const r2 = pickOne(["vp-huyen-giap-phu", "vp-ho-mach-linh-dan"]);
          state.inventory.push(r1, r2);
          log(`[Động Phủ Đạo Quỷ] Dấu ấn Đạo Quỷ mở thẳng mật khố: +${xp} Tu Vi, nhận [${r1}] & [${r2}]!`);
        } else {
          const dmg = Math.max(14, Math.round(maxHp * 0.18));
          state.hp = Math.max(1, Number(state.hp || 1) - dmg);
          addTaintSafe(state, 8, 12);
          const reward = pickOne(["vp-tinh-tam-huong", "vp-ho-mach-linh-dan", "vp-cuong-huyet-dan"]);
          state.inventory.push(reward);
          log(`[Động Phủ Đạo Quỷ] Dính bẫy dị hóa (-${dmg} HP, +8 Quỷ Hóa, +12 Dị Hóa), nhưng đoạt được [${reward}].`);
        }
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 14);
        addTaintSafe(state, 0, -8);
        log("[Động Phủ Đạo Quỷ] Trấn áp cửa động: +14 Minh Tâm, -8 Dị Hóa.");
      }
    } else if (encId === "de-lo-dan-phe-tich") {
      if (act === "open") {
        const chance = Math.min(0.88, 0.52 + luck * 0.008);
        if (Math.random() < chance) {
          const p1 = pickOne(["vp-ho-mach-linh-dan", "vp-huyen-giap-phu", "vp-cuong-huyet-dan", "vp-tinh-tam-huong"]);
          state.inventory.push(p1);
          let extra = "";
          if (Math.random() < 0.35) {
            const p2 = pickOne(["vp-ho-mach-linh-dan", "vp-tinh-tam-huong", "thanh-tam-dan"]);
            state.inventory.push(p2);
            extra = ` & [${p2}]`;
          }
          log(`[Lò Đan Phế Tích] Khai lò thành công! Thu được [${p1}]${extra}.`);
        } else {
          const dmg = Math.max(12, Math.round(maxHp * 0.15));
          state.hp = Math.max(1, Number(state.hp || 1) - dmg);
          log(`[Lò Đan Phế Tích] Tàn hỏa bùng nổ! Nổ lò mất ${dmg} Khí Huyết.`);
        }
      } else {
        const safeItem = Math.random() < 0.5 ? "vp-tinh-tam-huong" : "thanh-tam-dan";
        state.inventory.push(safeItem);
        log(`[Lò Đan Phế Tích] Thu gom tàn dược an toàn, nhận [${safeItem}].`);
      }
    } else if (encId === "de-tieng-goi-hu-vong") {
      if (act === "answer") {
        state.sanity = Math.max(0, Number(state.sanity || 0) - 25);
        addTaintSafe(state, 10, 0);
        state.freeAttrPoints = Number(state.freeAttrPoints || 0) + 2;
        log("[Tiếng Gọi Từ Hư Võng] Đáp lại tiếng gọi: -25 Minh Tâm, +10 Quỷ Hóa → nhận vĩnh viễn +2 Điểm Thuộc Tính!");
      } else {
        state.sanity = Math.min(maxSan, Number(state.sanity || 0) + 25);
        addTaintSafe(state, -10, 0);
        log("[Tiếng Gọi Từ Hư Võng] Khóa chặt thức hải: +25 Minh Tâm, giảm -10 Quỷ Hóa.");
      }
    }
  }

  // =========================================================================
  // 4. ĐĂNG KÝ DỮ LIỆU VÀO MONSTER_DATA & WRAPPING CRAFTING
  // =========================================================================
  function getWrappedPacksSet() {
    if (!(global.__craftingWrappedPacks instanceof Set)) {
      global.__craftingWrappedPacks = new Set();
    }
    return global.__craftingWrappedPacks;
  }

  function registerMonsters() {
    if (typeof MONSTER_DATA === "undefined" || !Array.isArray(MONSTER_DATA.foes)) return 0;
    const existingIds = new Set(MONSTER_DATA.foes.map((f) => String(f?.id || "").trim()).filter(Boolean));
    const existingNames = new Set(MONSTER_DATA.foes.map((f) => String(f?.name || "").trim()).filter(Boolean));
    let added = 0;
    EXTRA_FOES.forEach((foe) => {
      const idKey = String(foe.id || "").trim();
      const nameKey = String(foe.name || "").trim();
      if ((idKey && existingIds.has(idKey)) || (nameKey && existingNames.has(nameKey))) return;
      MONSTER_DATA.foes.push({
        ...foe,
        zones: Array.isArray(foe.zones) ? [...foe.zones] : undefined,
        lootPool: Array.isArray(foe.lootPool) ? [...foe.lootPool] : []
      });
      if (idKey) existingIds.add(idKey);
      if (nameKey) existingNames.add(nameKey);
      added += 1;
    });
    return added;
  }

  function registerCraftingRecipes() {
    const wrappedPacks = getWrappedPacksSet();

    if (typeof global.getCraftingRecipes === "function" && !wrappedPacks.has("v23:getCraftingRecipes") && !global.getCraftingRecipes._v23Wrapped) {
      const origGet = global.getCraftingRecipes;
      const wrappedGet = function (state) {
        const base = origGet(state) || [];
        const existingIds = new Set(base.map((r) => String(r?.id || "")));
        const avail = typeof global.getCraftableInventoryIndices === "function"
          ? global.getCraftableInventoryIndices(state).length
          : 0;
        const extras = EXTRA_RECIPES
          .filter((r) => !existingIds.has(r.id))
          .map((r) => ({
            ...r,
            canCraft: avail >= r.requiresAnyCount
          }));
        return [...base, ...extras];
      };
      wrappedGet._v23Wrapped = true;
      wrappedPacks.add("v23:getCraftingRecipes");
      global.getCraftingRecipes = wrappedGet;
    }

    if (typeof global.craftItem === "function" && !wrappedPacks.has("v23:craftItem") && !global.craftItem._v23Wrapped) {
      const origCraft = global.craftItem;
      const wrappedCraft = function (recipeId, state, logFn) {
        const rec = EXTRA_RECIPES.find((r) => r.id === recipeId);
        if (!rec) return origCraft(recipeId, state, logFn);
        const log = typeof logFn === "function" ? logFn : () => {};
        if (!state || state.isDead || Number(state.hp) <= 0) return false;
        const indices = typeof global.getCraftableInventoryIndices === "function"
          ? global.getCraftableInventoryIndices(state)
          : [];
        if (indices.length < rec.requiresAnyCount) {
          log(`Chưa đủ nguyên liệu thường để chế [${rec.name}] (cần ${rec.requiresAnyCount} món).`);
          return false;
        }
        const toRemove = indices.slice(0, rec.requiresAnyCount).sort((a, b) => b - a);
        toRemove.forEach((idx) => state.inventory.splice(idx, 1));
        state.inventory.push(rec.outputItemId);
        log(`Luyện chế thành công [${rec.name}] (tiêu hao ${rec.requiresAnyCount} món thường)!`);
        if (typeof global.saveGameState === "function") global.saveGameState(state);
        return true;
      };
      wrappedCraft._v23Wrapped = true;
      wrappedPacks.add("v23:craftItem");
      global.craftItem = wrappedCraft;
    }
  }

  function registerAll() {
    const monstersAdded = registerMonsters();
    registerCraftingRecipes();
    return { monstersAdded, registered: true };
  }

  registerAll();

  global.CONTENT_PACK_V23 = {
    version: "2.3.2",
    foes: EXTRA_FOES,
    darkEncounters: DARK_ENCOUNTERS,
    recipes: EXTRA_RECIPES,
    registerAll,
    registerMonsters,
    registerCraftingRecipes,
    pickDarkEncounter,
    resolveDarkEncounter
  };
})(typeof window !== "undefined" ? window : globalThis);
