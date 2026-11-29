const CRAFTING_RECIPES = [
  {
    id: "thanh-tam-dan",
    name: "Thanh Tâm Hộ Linh Đan",
    desc: "Luyện từ 2 vật phẩm/SM có sẵn để tẩy bớt Quỷ Hóa (-15) & Dị Hóa (-12), hồi +20 Minh Tâm.",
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
    desc: "Tiêu hao 1 vật phẩm trong kho để tạo bùa sát thương chuẩn 38 và hồi +15 Khí Huyết.",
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
        dmg: 38,
        hpGain: 15
      }
    }
  }
];

function getCraftingRecipes(state = typeof gameState !== "undefined" ? gameState : null) {
  const invCount = Array.isArray(state?.inventory) ? state.inventory.length : 0;
  return CRAFTING_RECIPES.map((rec) => ({
    ...rec,
    canCraft: invCount >= rec.requiresAnyCount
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

  if (!Array.isArray(state.inventory) || state.inventory.length < recipe.requiresAnyCount) {
    if (logFn) {
      logFn(
        `Chưa đủ nguyên liệu để chế [${recipe.name}] (cần ${recipe.requiresAnyCount} món trong kho).`
      );
    }
    return false;
  }

  const consumed = state.inventory.splice(0, recipe.requiresAnyCount);
  state.inventory.push(recipe.outputItemId);

  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    const exists = ITEM_DATA.smAndItems.some((item) => item.id === recipe.outputItem.id);
    if (!exists) {
      ITEM_DATA.smAndItems.push(recipe.outputItem);
    }
  }

  if (logFn) {
    logFn(
      `Chế tạo thành công [${recipe.name}] (tiêu hao ${consumed.length} món) — đã thêm vào Kho Đồ.`
    );
  }
  return true;
}
