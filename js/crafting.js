const CRAFTING_RECIPES = [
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
  if (itemId === DAOGUI_CONFIG.itemIds.shard) return true;
  if (state && state.equipped && (state.equipped.weapon === itemId || state.equipped.artifact === itemId)) {
    return true;
  }
  if (typeof getEquipmentById === "function" && getEquipmentById(itemId)) {
    return true;
  }
  return false;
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
  if (!state) return false;
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;

  const craftableIndices = getCraftableInventoryIndices(state);
  if (craftableIndices.length < recipe.requiresAnyCount) {
    if (logFn) {
      logFn(
        `Chưa đủ nguyên liệu thường để chế [${recipe.name}] (cần ${recipe.requiresAnyCount} món thường, trang bị được bảo vệ không bị tiêu hao).`
      );
    }
    return false;
  }

  const toRemove = craftableIndices.slice(0, recipe.requiresAnyCount).sort((a, b) => b - a);
  const consumed = [];
  for (const idx of toRemove) {
    const [removed] = state.inventory.splice(idx, 1);
    if (removed) consumed.push(removed);
  }
  state.inventory.push(recipe.outputItemId);

  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    const exists = ITEM_DATA.smAndItems.some((item) => item.id === recipe.outputItem.id);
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
