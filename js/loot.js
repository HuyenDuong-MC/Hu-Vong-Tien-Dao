const LOOT_SYSTEM = {
  baseChance: {
    normal: 0.35,
    elite: 0.58,
    overleveled: 0.85
  },
  equipDropChance: 0.32,
  luckBonusPerPoint: 0.005,
  maxLuckBonus: 0.2,
  pools: {
    normal: ["vp-thanh-tam-phu", "sm-quy-trao", "tran-ma-phu"],
    elite: ["vp-huyet-hoan", "sm-am-ngam", "tran-ma-phu"],
    overleveled: ["thanh-tam-dan", "sm-am-ngam", "vp-huyet-hoan"]
  },
  equipPools: {
    normal: ["vk-thanh-phong-dao", "pb-ngoc-gian-tran-tam"],
    elite: ["vk-huyet-lan-kiem", "pb-u-minh-phan"],
    overleveled: ["vk-huyet-lan-kiem", "pb-u-minh-phan", "pb-ngoc-gian-tran-tam"]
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

function rollEquipmentLootFromFoe(foe, tier, state, logFn) {
  if (typeof getEquipmentList !== "function") return null;
  const eqList = getEquipmentList().filter(
    (eq) => typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(eq, state)
  );
  if (eqList.length === 0) return null;

  const chance = tier === "overleveled" ? 0.55 : tier === "elite" ? 0.42 : LOOT_SYSTEM.equipDropChance;
  if (Math.random() > chance) return null;

  const targetIds = LOOT_SYSTEM.equipPools[tier] || LOOT_SYSTEM.equipPools.normal;
  const matched = eqList.filter((eq) => targetIds.includes(eq.id));
  const pool = matched.length > 0 ? matched : eqList;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (!picked) return null;

  if (!Array.isArray(state.inventory)) state.inventory = [];
  const equippedIds = [state.equipped?.weapon, state.equipped?.artifact].filter(Boolean);
  if (!state.inventory.includes(picked.id) && !equippedIds.includes(picked.id)) {
    state.inventory.push(picked.id);
    if (logFn) {
      logFn(`Chiến lợi phẩm [${picked.slotLabel}]: ${foe.name} rơi ra [${picked.name}] — vào Kho Đồ / Trang Bị.`);
    }
    return picked;
  }
  return null;
}

function rollLootFromFoe(foe, state = gameState, logFn = typeof addLog === "function" ? addLog : null) {
  if (!foe || !state) return null;

  const tier = getLootTier(foe);
  rollEquipmentLootFromFoe(foe, tier, state, logFn);

  const allItems = getAllAvailableLootItems().filter(
    (it) => typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(it, state)
  );
  if (allItems.length === 0) return null;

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
