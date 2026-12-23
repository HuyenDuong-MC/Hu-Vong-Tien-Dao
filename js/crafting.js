const CRAFTING_RECIPES = [
  {
    id: "cau-loi-phu",
    name: "Cầu Lôi Phù",
    desc: "Tiêu hao 2 vật phẩm thường để vẽ bùa dẫn lôi: kích hoạt thời tiết [⛈️ Lôi Vũ] trong 6 lượt (giữ nguyên khi đổi khu, giúp ngưng tụ Thiên Lôi Dịch).",
    requiresAnyCount: 2,
    outputItemId: "cau-loi-phu",
    outputItem: {
      id: "cau-loi-phu",
      name: "Cầu Lôi Phù",
      tag: "Phù Lục • Thiên Tượng",
      condText: "Dùng bất kỳ lúc nào",
      isGhostSm: false,
      consumable: true,
      canUse: () => true,
      effect: {
        summonWeather: "loi-vu",
        weatherTurns: 6
      }
    }
  },
  {
    id: "tran-ma-thuy",
    name: "Trấn Ma Thủy",
    desc: "Tiêu hao 3 vật phẩm thường trong kho để chế Trấn Ma Thủy, vật cần cho Quỷ Dị Kim Đan (không tiêu hao trang bị, không dùng các vật phẩm Kim Đan).",
    requiresAnyCount: 3,
    outputItemId: "mat-tran-ma-thuy",
    outputItem: {
      id: "mat-tran-ma-thuy",
      name: "Trấn Ma Thủy",
      tag: "Linh Dịch • Kim Đan",
      rarity: "Địa",
      stackable: true,
      isMaterial: true,
      condText: "Cần để thăng Quỷ Dị Kim Đan",
      effect: {},
      desc: "Nước trấn ma, giữ lại lý trí khi đan hóa quỷ dị.",
      origin: "Chế tạo"
    }
  },
  {
    id: "me-vong-tinh",
    name: "Mê Võng Tinh",
    desc: "Tiêu hao 3 vật phẩm thường trong kho để ngưng luyện Mê Võng Tinh, vật cần cho Mê Võng Kim Đan (không tiêu hao trang bị hay vật phẩm Kim Đan).",
    requiresAnyCount: 3,
    outputItemId: "mat-me-vong-tinh",
    outputItem: {
      id: "mat-me-vong-tinh",
      name: "Mê Võng Tinh",
      tag: "Tinh Thể • Kim Đan",
      rarity: "Địa",
      stackable: true,
      isMaterial: true,
      condText: "Cần để thăng Mê Võng Kim Đan",
      effect: {},
      desc: "Tinh thể hư ảnh kết tụ từ dị lực, định hình lõi Mê Võng Kim Đan.",
      origin: "Chế tạo"
    }
  },
  {
    id: "thanh-tam-dan",
    name: "Thanh Tâm Hộ Linh Đan",
    desc: "Luyện từ 2 vật phẩm/đan phù thường trong kho để tẩy bớt Quỷ Hóa (-15) & Dị Hóa (-12), hồi +20 Minh Tâm (không tiêu hao trang bị).",
    requiresAnyCount: 2,
    outputItemId: "thanh-tam-dan",
    outputItem: {
      id: "thanh-tam-dan",
      name: "Thanh Tâm Hộ Linh Đan",
      tag: "Đan Dược • Tịnh Hóa",
      condText: "Dùng bất kỳ lúc nào",
      isGhostSm: false,
      consumable: true,
      canUse: () => true,
      effect: {
        sanityGain: 20,
        ghost: -15,
        mut: -12
      }
    }
  },
  {
    id: "tran-ma-phu",
    name: "Hư Võng Trấn Ma Phù",
    desc: "Tiêu hao 1 vật phẩm thường trong kho để tạo bùa sát thương chuẩn 42 và hồi +15 Khí Huyết (không tiêu hao trang bị).",
    requiresAnyCount: 1,
    outputItemId: "tran-ma-phu",
    outputItem: {
      id: "tran-ma-phu",
      name: "Hư Võng Trấn Ma Phù",
      tag: "Phù Lục • Phá Tà",
      condText: "Dùng khi đang chạm trán",
      isGhostSm: false,
      consumable: true,
      canUse: (state) => Boolean(state && state.currentFoe),
      effect: {
        dmg: 42,
        hpGain: 15
      }
    }
  },
  {
    id: "ho-than-dan",
    name: "Hộ Thần Trấn U Đan",
    desc: "Luyện từ 2 vật phẩm thường để giảm -18 Quỷ Hóa, -14 Dị Hóa, hồi +24 Minh Tâm & +14 Khí Huyết.",
    requiresAnyCount: 2,
    outputItemId: "ho-than-dan",
    outputItem: {
      id: "ho-than-dan",
      name: "Hộ Thần Trấn U Đan",
      tag: "Đan Dược • Trấn Hồn",
      condText: "Dùng bất kỳ lúc nào",
      isGhostSm: false,
      consumable: true,
      canUse: () => true,
      effect: {
        hpGain: 14,
        sanityGain: 24,
        ghost: -18,
        mut: -14
      }
    }
  }
];

function isProtectedFromCrafting(itemId, state) {
  if (!itemId) return true;
  const id = String(itemId);
  const dg = typeof DAOGUI_CONFIG !== "undefined" && DAOGUI_CONFIG?.itemIds ? DAOGUI_CONFIG.itemIds : null;
  if (id === "mat-an-ky-vuc-chu") return true;
  if (dg && (id === dg.shard || id === dg.mask)) return true;
  if (typeof KIM_DAN_MATERIAL_IDS !== "undefined" && Array.isArray(KIM_DAN_MATERIAL_IDS) && KIM_DAN_MATERIAL_IDS.includes(id)) return true;
  if (id.startsWith("sm-") || /(?:^|-)(?:dan|hoan|linh-lo)(?:-|$)/i.test(id)) return true;
  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    const it = ITEM_DATA.smAndItems.find((x) => x && x.id === id);
    if (it) {
      const pKind = ["pill", "dan", "furnace", "material", "herb", "quest"].includes(it.kind);
      const pName = /(?:^|\s|\[)(?:đan|hoàn)(?:$|\s|\]|\)|:)/i.test(String(it.name || ""));
      if (it.isMaterial || it.isFurnace || it.isPill || it.isDan || it.isHerb || it.isQuest || it.isUnique || it.protectFromCraft || pKind || pName) return true;
    }
  }
  if (state?.equipped && typeof state.equipped === "object" && Object.values(state.equipped).includes(id)) return true;
  if (state?.equippedFurnace === id) return true;
  return typeof getEquipmentById === "function" && Boolean(getEquipmentById(id));
}

function getCraftableInventoryIndices(state) {
  if (!state || !Array.isArray(state.inventory)) return [];
  const idxs = [];
  for (let i = 0; i < state.inventory.length; i++) {
    if (!isProtectedFromCrafting(state.inventory[i], state)) {
      idxs.push(i);
    }
  }
  return idxs;
}

function getCraftingRecipes(state = typeof gameState !== "undefined" ? gameState : null) {
  const craftableIndices = getCraftableInventoryIndices(state);
  const availCount = craftableIndices.length;
  return CRAFTING_RECIPES.map((rec) => ({
    ...rec,
    canCraft: availCount >= rec.requiresAnyCount
  }));
}

function craftItem(
  recipeId,
  state = typeof gameState !== "undefined" ? gameState : null,
  logFn = typeof addLog === "function" ? addLog : null
) {
  if (!state || state.isDead || Number(state.hp) <= 0 || !Array.isArray(state.inventory)) return false;
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  const req = Number(recipe.requiresAnyCount);
  if (!Number.isInteger(req) || req < 0 || !recipe.outputItemId) return false;

  const craftableIndices = getCraftableInventoryIndices(state);
  if (craftableIndices.length < req) {
    if (logFn) {
      logFn(
        `Chưa đủ nguyên liệu thường để chế [${recipe.name}] (cần ${recipe.requiresAnyCount} món thường, trang bị được bảo vệ không bị tiêu hao).`
      );
    }
    return false;
  }

  const toRemove = craftableIndices.slice(0, req).sort((a, b) => b - a);
  if (toRemove.length < req) return false;
  const consumed = [];
  for (const idx of toRemove) {
    const [removed] = state.inventory.splice(idx, 1);
    if (removed) consumed.push(removed);
  }
  state.inventory.push(recipe.outputItemId);

  if (recipe.outputItem && typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    const exists = ITEM_DATA.smAndItems.some((item) => item && item.id === recipe.outputItem.id);
    if (!exists) {
      ITEM_DATA.smAndItems.push(recipe.outputItem);
    }
  }

  if (logFn) {
    logFn(
      `Chế tạo thành công [${recipe.name}] (tiêu hao ${consumed.length} vật phẩm thường) — đã thêm vào Kho Đồ.`
    );
  }
  if (typeof saveGameState === "function") {
    saveGameState(state);
  }
  return true;
}
