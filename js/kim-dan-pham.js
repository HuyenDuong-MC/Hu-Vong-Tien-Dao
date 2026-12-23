/*
 * Phẩm Kim Đan (v1.8.16).
 * Khi đột phá Trúc Cơ ➜ Kim Đan (đại cảnh 3 ➜ 4, nhánh Luyện Khí), nếu đáp ứng ĐỦ điều kiện của một phẩm thì
 * thăng phẩm đó (và phải trải lôi kiếp, mất máu); không đủ thì chỉ là Kim Đan Chuẩn.
 * Ưu tiên khi đủ điều kiện nhiều phẩm: Mê Võng > Quỷ Dị > Thiên Đạo > Địa Đạo > Nhân Đạo.
 *
 * Sửa điều kiện ở KIM_DAN_PHAM bên dưới. Mức phẩm (rank): 1 Hạ, 2 Trung, 3 Thượng, 4 Địa, 5 Linh, 6 Thiên, 7 Tiên, 8 Thần, 9 Thánh.
 * Lôi kiếp: { n: số lần, pct: % khí huyết tối đa mất mỗi lần } hoặc { n, min, max } để mất ngẫu nhiên trong khoảng.
 */
const KIM_DAN_PHAM = {
  "me-vong": {
    name: "Mê Võng Kim Đan",
    mutTaintRange: [45, 60],                   // điểm Dị Hóa từ 45 đến 60
    rootName: "Ô Nhiễm Linh Căn", rootRankMin: 6, // Ô Nhiễm Linh Căn từ Thiên phẩm trở lên
    items: ["mat-hu-vong-hach", "mat-me-vong-tinh"],
    tribulation: [
      { label: "Hư kiếp", n: 5, pct: 3 },
      { label: "Lệch pha lôi", n: 2, pct: 9 },
      { label: "Võng kiếp cuối", n: 1, min: 14, max: 22 }
    ]
  },
  "quy-di": {
    name: "Quỷ Dị Kim Đan",
    ghostTaintRange: [45, 60],              // điểm Quỷ Hóa từ 45 đến 60
    rootName: "Quỷ Dị Linh Căn", rootRankMin: 6,   // Quỷ Dị Linh Căn từ Thiên phẩm trở lên
    items: ["mat-cuc-am-hon", "mat-tran-ma-thuy"],
    tribulation: [
      { label: "Kiếp lôi", n: 6, pct: 2 },
      { label: "Sát lôi", n: 2, pct: 10 },
      { label: "Sát lôi cuối", n: 1, pct: 15 }
    ]
  },
  "thien-dao": {
    name: "Thiên Đạo Kim Đan",
    attrs: { canCot: 70, mayMan: 60 },
    rootRankMin: 7,                         // linh căn Tiên phẩm trở lên
    items: ["mat-thien-chi-tinh", "mat-thien-loi-dich"],
    tribulation: [
      { label: "Lôi kiếp", n: 4, pct: 5 },
      { label: "Long kiếp", n: 1, min: 10, max: 35 }
    ]
  },
  "dia-dao": {
    name: "Địa Đạo Kim Đan",
    attrs: { canCot: 65, mayMan: 55, strictAbove: ["canCot"] },   // căn cốt "trên 65" (từ 66), may mắn từ 55
    rootRankMin: 3,                         // linh căn Thượng phẩm trở lên
    items: ["mat-dia-long-le"],
    tribulation: [{ label: "Lôi kiếp", n: 3, pct: 6 }]
  },
  "nhan-dao": {
    name: "Nhân Đạo Kim Đan",
    attrs: { canCot: 50, mayMan: 45 },
    rootRankMin: 2,                         // linh căn Trung phẩm trở lên
    items: ["mat-nhan-can-thao"],
    tribulation: []
  }
};
const KIM_DAN_PRIORITY = ["me-vong", "quy-di", "thien-dao", "dia-dao", "nhan-dao"];
// Lôi kiếp có thể giết người không? false = tối đa còn 1 khí huyết.
const KIM_DAN_KIEP_CAN_KILL = false;

function kdAttr(state, key) {
  if (typeof getEffectiveAttr === "function") return Number(getEffectiveAttr(key, state)) || 0;
  return Number(state && state.attrs && state.attrs[key]) || 0;
}
function kdCountItem(state, id) {
  return state && Array.isArray(state.inventory) ? state.inventory.filter((x) => x === id).length : 0;
}
function kdItemName(id) {
  const all = typeof ITEM_DATA !== "undefined" && ITEM_DATA.smAndItems ? ITEM_DATA.smAndItems : [];
  const it = all.find((x) => x.id === id);
  return it ? it.name : id;
}

// Báo cáo điều kiện từng phẩm (dùng để hiển thị sau này): [{label, ok}]
function getKimDanRequirements(state, gradeId) {
  const spec = KIM_DAN_PHAM[gradeId], out = [];
  if (!spec || !state) return out;
  if (spec.attrs) {
    ["canCot", "mayMan"].forEach((k) => {
      if (spec.attrs[k] == null) return;
      const need = spec.attrs[k], strict = (spec.attrs.strictAbove || []).includes(k), have = kdAttr(state, k);
      out.push({ label: `${k === "canCot" ? "Căn Cốt" : "May Mắn"} ${strict ? "trên" : "từ"} ${need} (hiện ${have})`, ok: strict ? have > need : have >= need });
    });
  }
  if (spec.ghostTaintRange) {
    const t = Number.isFinite(Number(state.ghostTaint)) ? Number(state.ghostTaint) : 0;
    out.push({ label: `Quỷ Hóa từ ${spec.ghostTaintRange[0]} đến ${spec.ghostTaintRange[1]} (hiện ${t})`, ok: t >= spec.ghostTaintRange[0] && t <= spec.ghostTaintRange[1] });
  }
  if (spec.mutTaintRange) {
    const m = Number.isFinite(Number(state.mutTaint)) ? Number(state.mutTaint) : 0;
    out.push({ label: `Dị Hóa từ ${spec.mutTaintRange[0]} đến ${spec.mutTaintRange[1]} (hiện ${m})`, ok: m >= spec.mutTaintRange[0] && m <= spec.mutTaintRange[1] });
  }
  if (spec.rootRankMin) {
    const rk = state.root ? Number(state.root.rank) || 0 : 0;
    const nameOk = !spec.rootName || (state.root && state.root.name === spec.rootName);
    const tier = (typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.rootQualities) ? GAME_DATA.rootQualities : []).find((q) => q.rank === spec.rootRankMin);
    out.push({ label: `${spec.rootName || "Linh căn"} từ ${tier ? tier.name : "rank " + spec.rootRankMin} trở lên`, ok: nameOk && rk >= spec.rootRankMin });
  }
  (spec.items || []).forEach((id) => out.push({ label: `Sở hữu ${kdItemName(id)}`, ok: kdCountItem(state, id) >= 1 }));
  return out;
}
function meetsKimDanGrade(state, gradeId) {
  const req = getKimDanRequirements(state, gradeId);
  return req.length > 0 && req.every((r) => r.ok);
}

// Quyết định phẩm khi đột phá lên Kim Đan. Không đủ điều kiện nào = "default" (Kim Đan Chuẩn).
function resolveKimDanGrade(state, realm) {
  if (!state || state.branchId !== "luyen-khi") return "default";
  for (const g of KIM_DAN_PRIORITY) if (meetsKimDanGrade(state, g)) return g;
  return "default";
}

// Trải lôi kiếp của phẩm: trừ % khí huyết tối đa theo từng lần, ghi nhật ký, tiêu hao vật phẩm yêu cầu.
function applyKimDanTribulation(state, gradeId, log) {
  const spec = KIM_DAN_PHAM[gradeId];
  if (!state || state.isDead || !spec) return { totalHits: 0, totalDmg: 0 };
  const say = typeof log === "function" ? log : () => {};
  const maxHp = Math.max(1, Number.isFinite(Number(state.maxHp)) ? Number(state.maxHp) : 100);
  const total = spec.tribulation.reduce((a, s) => a + s.n, 0);
  let idx = 0;
  let totalDmg = 0;
  (spec.items || []).forEach((id) => {
    if (!Array.isArray(state.inventory)) return;
    const at = state.inventory.indexOf(id);
    if (at >= 0) state.inventory.splice(at, 1);
  });
  if ((spec.items || []).length) say(`[Kim Đan] Dùng hết ${spec.items.map(kdItemName).join(", ")} để hộ đan.`);
  spec.tribulation.forEach((step) => {
    for (let i = 0; i < step.n; i++) {
      idx += 1;
      const rawPct=step.pct!=null?step.pct:step.min+Math.floor(Math.random()*(step.max-step.min+1)),pct=Number.isFinite(Number(rawPct))?Math.max(0,Number(rawPct)):0;
      const dmg = Math.max(1, Math.round(maxHp * pct / 100));
      const beforeHp = Number.isFinite(Number(state.hp)) ? Math.max(0, Number(state.hp)) : maxHp;
      state.hp = KIM_DAN_KIEP_CAN_KILL ? Math.max(0, beforeHp - dmg) : Math.max(1, beforeHp - dmg);
      totalDmg += Math.max(0, beforeHp - state.hp);
      say(`[Kiếp ${idx}/${total}] ${step.label} giáng xuống, mất ${pct}% khí huyết (-${dmg}).`);
    }
  });
  say(`Kim Đan thành, thăng phẩm: ${spec.name}.`);
  return { totalHits: total, totalDmg };
}


// ---------------------------------------------------------------------------
// Nguồn có được vật phẩm Kim Đan (v1.8.20)
// Chỉ rơi cho nhánh Luyện Khí khi CHƯA lên Kim Đan, và mỗi món chỉ cần 1 (đã có thì không rơi thêm).
// Chỉ dùng quái người chơi gặp được ở đại cảnh 1 đến 3 (trước khi lên Kim Đan). Tỉ lệ gốc, được May Mắn cộng thêm.
// Trấn Ma Thủy: chế tạo (xem crafting.js, công thức "tran-ma-thuy").
// ---------------------------------------------------------------------------
const KIM_DAN_MATERIAL_IDS = [
  "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
  "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
  "mat-hu-vong-hach", "mat-me-vong-tinh"
];
const KIM_DAN_MATERIAL_DROPS = {
  "co-moc-di-thuc": [{ id: "mat-nhan-can-thao", chance: 0.10 }],                 // Dị Thú • Rừng Cổ: linh thảo (×1.5 khi Sương Xám)
  "hach-tam-hu-ve": [                                                              // Cấm Vệ • Hạch Tâm (tầng 3): giữ báu vật
    { id: "mat-dia-long-le", chance: 0.15 },
    { id: "mat-thien-chi-tinh", chance: 0.10 },
    { id: "mat-hu-vong-hach", chance: 0.08 }                                       // Hư Võng Hạch (×2 lúc Hư Không Tĩnh Mịch)
  ],
  "huyet-te-di-tu": [                                                              // Sa Đọa Tu Sĩ • Tế Đàn
    { id: "mat-thien-chi-tinh", chance: 0.03 },
    { id: "mat-hu-vong-hach", chance: 0.07 }
  ],
  "u-trach-quy-anh": [{ id: "mat-cuc-am-hon", chance: 0.06 }],                    // Quỷ Ảnh • Đầm Lầy (×2 khi Huyết Vụ)
  "quy-khoc-am-sat": [{ id: "mat-cuc-am-hon", chance: 0.05 }]                     // Âm Sát • Cổ Trận (×2 khi Huyết Vụ)
};

function getKimDanWeatherDropMult(itemId, weatherId) {
  if (weatherId === "huyet-vu" && itemId === "mat-cuc-am-hon") return 2;
  if (weatherId === "suong-xam" && itemId === "mat-nhan-can-thao") return 1.5;
  if (weatherId === "hu-khong" && itemId === "mat-hu-vong-hach") return 2;
  if (weatherId === "hu-khong" && (itemId === "mat-thien-chi-tinh" || itemId === "mat-dia-long-le")) return 1.5;
  return 1;
}

// Gọi từ rollLootFromFoe: mỗi vật phẩm một lần tung độc lập, có cộng hưởng Thời Tiết (v1.8.21).
function rollKimDanMaterials(foe, state, logFn) {
  if (!foe || !state || state.isDead || Number(state.hp) <= 0 || state.branchId !== "luyen-khi" || state.kimDanGrade != null) return [];
  if (!Array.isArray(state.inventory)) state.inventory = [];

  const weather = typeof WEATHER_SYSTEM !== "undefined" ? WEATHER_SYSTEM.getCurrent?.(state) : null;
  const weatherId = weather ? weather.id : "am-tram";
  const got = [];

  const grantMaterial = (itemId, customMsg) => {
    state.inventory.push(itemId);
    got.push(itemId);
    const entry = typeof getAllItemEntries === "function" ? getAllItemEntries().find((x) => x.id === itemId) : null;
    const name = kdItemName(itemId);
    if (typeof logFn === "function") {
      const meta = typeof formatLootItemMetadata === "function" ? formatLootItemMetadata(entry) : "";
      logFn(customMsg ? `${customMsg}${meta} vào Kho Đồ.` : `Cơ duyên [${foe.name}]: thu được [${name}]${meta} vào Kho Đồ.`);
    }
    if (typeof triggerGameFeedback === "function") {
      triggerGameFeedback("loot", `Nhặt được: ${name}${entry && entry.rarity ? " • " + entry.rarity : ""}`);
    }
  };

  // 1. Nguồn rơi thường theo quái (có cộng hưởng thời tiết)
  const table = Object.prototype.hasOwnProperty.call(KIM_DAN_MATERIAL_DROPS, foe.id) ? KIM_DAN_MATERIAL_DROPS[foe.id] : null;
  if (table) {
    table.forEach((d) => {
      if (kdCountItem(state, d.id) >= 1) return;
      const weatherMult = getKimDanWeatherDropMult(d.id, weatherId);
      const baseChance = Math.min(0.95, d.chance * weatherMult);
      const chance = typeof getLuckAdjustedDropChance === "function" ? getLuckAdjustedDropChance(baseChance, state, 1) : baseChance;
      if (Math.random() >= chance) return;
      grantMaterial(d.id);
    });
  }

  // 2. Thiên Lôi Dịch: CHỈ ngưng tụ/rơi khi đang có thời tiết Lôi Vũ (v1.8.21)
  if (weatherId === "loi-vu" && kdCountItem(state, "mat-thien-loi-dich") < 1) {
    const realmFloor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm()?.floor || 1) : 1;
    let loiBase = 0;
    if (foe.id === "hach-tam-hu-ve") {
      loiBase = 0.22; // Hạch Tâm Hư Vệ giữa Lôi Vũ: 22%
    } else if (realmFloor >= 2 && realmFloor <= 3) {
      loiBase = 0.06; // Quái tầng 2-3 bất kỳ giữa Lôi Vũ: 6%
    }
    if (loiBase > 0) {
      const chance = typeof getLuckAdjustedDropChance === "function" ? getLuckAdjustedDropChance(loiBase, state, 1) : loiBase;
      if (Math.random() < chance) {
        grantMaterial("mat-thien-loi-dich", `⛈️ Giữa cơn Lôi Vũ [${foe.name}], tinh túy thiên lôi ngưng tụ thành [${kdItemName("mat-thien-loi-dich")}]`);
      }
    }
  }

  // 3. Mê Võng Tinh: kết tụ thêm khi Hư Không Tĩnh Mịch ở tầng 2-3 (song song chế tạo)
  if (weatherId === "hu-khong" && kdCountItem(state, "mat-me-vong-tinh") < 1) {
    const realmFloor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm()?.floor || 1) : 1;
    if (realmFloor >= 2 && realmFloor <= 3) {
      const chance = typeof getLuckAdjustedDropChance === "function" ? getLuckAdjustedDropChance(0.05, state, 1) : 0.05;
      if (Math.random() < chance) {
        grantMaterial("mat-me-vong-tinh", `🌌 Giữa Hư Không Tĩnh Mịch [${foe.name}], dị ảnh ngưng kết thành [${kdItemName("mat-me-vong-tinh")}]`);
      }
    }
  }

  return got;
}
