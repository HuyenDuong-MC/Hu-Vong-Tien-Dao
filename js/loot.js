const LOOT_SYSTEM = {
  baseChance: {
    normal: 0.35,
    elite: 0.58,
    overleveled: 0.85
  },
  luckBonusPerPoint: 0.005,
  maxLuckBonus: 0.2,
  pools: {
    normal: ["vp-thanh-tam-phu", "sm-quy-trao", "tran-ma-phu"],
    elite: ["vp-huyet-hoan", "sm-am-ngam", "tran-ma-phu"],
    overleveled: ["thanh-tam-dan", "sm-am-ngam", "vp-huyet-hoan"]
  }
};

function getLootTier(foe) {
  const kind = String(foe?.kind || "");
  if (kind.includes("Vượt Cấp")) return "overleveled";
  if (/boss|đầu lĩnh|tu sĩ|tinh anh/i.test(kind)) return "elite";
  return "normal";
}

function getAllAvailableLootItems() {
  if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
    return ITEM_DATA.smAndItems;
  }
  if (typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.smAndItems)) {
    return GAME_DATA.smAndItems;
  }
  return [];
}

function rollLootFromFoe(foe, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  if (!foe || !state) return null;

  const allItems = getAllAvailableLootItems().filter(
    (it) => typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(it, state)
  );
  if (allItems.length === 0) return null;

  const tier = getLootTier(foe);
  const baseChance = LOOT_SYSTEM.baseChance[tier] ?? LOOT_SYSTEM.baseChance.normal;
  const zoneTrait = typeof getZoneTrait === "function" ? getZoneTrait(state.zoneIndex, state) : null;
  const lootMult = Number(zoneTrait?.lootChanceMult || 1);
  const turnLootBonus = Number(state.leylineScoutBuff?.lootMultBonus || 0);

  const luck = Number(state.attrs?.mayMan || 10);
  const luckBonus = Math.min(LOOT_SYSTEM.maxLuckBonus, Math.max(0, luck * LOOT_SYSTEM.luckBonusPerPoint));
  const finalChance = Math.min(1, Math.max(0, (baseChance + luckBonus) * lootMult + turnLootBonus));

  if (Math.random() > finalChance) {
    return null;
  }

  const customIds = Array.isArray(foe.lootPool) && foe.lootPool.length > 0 ? foe.lootPool : null;
  const targetIds = customIds || LOOT_SYSTEM.pools[tier] || LOOT_SYSTEM.pools.normal;

  const matched = allItems.filter((item) => targetIds.includes(item.id));
  const pool = matched.length > 0 ? matched : allItems;
  const dropped = pool[Math.floor(Math.random() * pool.length)];

  if (!dropped) return null;

  if (!Array.isArray(state.inventory)) {
    state.inventory = [];
  }
  state.inventory.push(dropped.id);

  if (logFn) {
    logFn(`Chiến lợi phẩm: ${foe.name} rơi ra [${dropped.name}] — đã thêm vào Kho Đồ.`);
  }

  return dropped;
}
