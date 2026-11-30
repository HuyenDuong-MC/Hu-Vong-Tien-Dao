const LOOT_DATA = {
  commonPool: [
    "vp-thanh-tam-phu",
    "vp-huyet-hoan",
    "vp-hoi-xuan-linh-tieu",
    "vp-tinh-tran-ngoc-lo",
    "vp-ho-tam-ngoc-bich",
    "vp-thien-lo-giai-doc-hoan",
    "vp-pha-giap-thu-loi-phu",
    "vp-cuu-menh-huyet-ngoc",
    "vp-thanh-minh-dan-lo",
    "vp-hon-dang-dan-dan",
    "thanh-tam-dan",
    "tran-ma-phu",
    "ho-than-dan"
  ],

  equipPools: {
    pham: [
      "vk-thanh-phong-dao",
      "pb-ngoc-gian-tran-tam"
    ],
    linh: [
      "vk-huyen-thiet-trong-chuy",
      "vk-thai-at-ngoc-kiem",
      "pb-cuu-tieu-linh-chau",
      "pb-kim-cang-bo-de-thap"
    ],
    huyen: [
      "vk-huyet-lan-kiem",
      "vk-minh-ha-cot-dao",
      "vk-vong-xuyen-trien-thuong",
      "pb-u-minh-phan",
      "pb-bach-cot-quy-ngoc",
      "pb-di-thai-hu-lo"
    ]
  }
};

function getLootConfig() {
  if (typeof LOOT_DATA !== "undefined" && LOOT_DATA) {
    return LOOT_DATA;
  }
  return {
    commonPool: ["vp-thanh-tam-phu", "vp-huyet-hoan", "thanh-tam-dan", "tran-ma-phu", "ho-than-dan"],
    equipPools: {
      pham: ["vk-thanh-phong-dao", "pb-ngoc-gian-tran-tam"],
      linh: ["vk-huyen-thiet-trong-chuy", "vk-thai-at-ngoc-kiem"],
      huyen: ["vk-huyet-lan-kiem", "pb-u-minh-phan"]
    }
  };
}

function getAllItemEntries() {
  const smList = typeof getSmAndItems === "function" ? getSmAndItems() : [];
  const eqList = typeof getEquipmentList === "function" ? getEquipmentList() : [];
  return [...smList, ...eqList];
}

function getItemNameById(itemId) {
  const found = getAllItemEntries().find((it) => it.id === itemId);
  return found ? found.name : itemId;
}

function isItemAlreadyOwned(itemId, state) {
  if (!itemId || !state) return false;
  if (Array.isArray(state.inventory) && state.inventory.includes(itemId)) return true;
  if (state.equipped && (state.equipped.weapon === itemId || state.equipped.artifact === itemId)) return true;
  return false;
}

function pickRandomFrom(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

function rollEquipmentDropId(foe, state) {
  const cfg = getLootConfig();
  const pools = cfg.equipPools || {};
  const kind = String((foe && foe.kind) || "");
  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
  const floor = Number(realm.floor || 1);

  let tierOrder = ["pham", "linh", "huyen"];
  if (kind.includes("Vượt Cấp") || kind === "Boss" || floor >= 4) {
    tierOrder = ["huyen", "linh", "pham"];
  } else if (floor >= 2) {
    tierOrder = ["linh", "pham", "huyen"];
  }

  for (const tier of tierOrder) {
    const candidates = (pools[tier] || []).filter((id) => {
      if (isItemAlreadyOwned(id, state)) return false;
      const eq = typeof getEquipmentById === "function" ? getEquipmentById(id) : null;
      if (!eq) return true;
      return typeof isItemAllowedForBranch === "function" ? isItemAllowedForBranch(eq, state) : true;
    });
    if (candidates.length > 0) {
      return pickRandomFrom(candidates);
    }
  }
  return null;
}

function rollLootFromFoe(foe, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || !foe) return null;
  if (!Array.isArray(state.inventory)) state.inventory = [];

  const cfg = getLootConfig();
  const kind = String(foe.kind || "");
  const isSpecialFoe = kind.includes("Vượt Cấp") || kind === "Boss";
  const equipDropChance = isSpecialFoe ? 0.55 : 0.22;

  if (Math.random() < equipDropChance) {
    const eqId = rollEquipmentDropId(foe, state);
    if (eqId) {
      state.inventory.push(eqId);
      const eqName = getItemNameById(eqId);
      if (logFn) {
        logFn(`Chiến lợi phẩm [${foe.name}]: nhặt được trang bị [${eqName}] vào Kho Đồ!`);
      }
      return eqId;
    }
  }

  const allowedPool = (Array.isArray(foe.lootPool) && foe.lootPool.length > 0 ? foe.lootPool : cfg.commonPool).filter((id) => {
    const entry = getAllItemEntries().find((x) => x.id === id);
    if (!entry) return true;
    if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(entry, state)) {
      return false;
    }
    if (String(id).startsWith("sm-") && isItemAlreadyOwned(id, state)) {
      return false;
    }
    return true;
  });

  const fallbackPool = (cfg.commonPool || []).filter((id) => !String(id).startsWith("sm-"));
  const chosenId = pickRandomFrom(allowedPool) || pickRandomFrom(fallbackPool);
  if (!chosenId) return null;

  state.inventory.push(chosenId);
  const itemName = getItemNameById(chosenId);
  if (logFn) {
    logFn(`Chiến lợi phẩm [${foe.name}]: thu được [${itemName}] vào Kho Đồ.`);
  }
  return chosenId;
}
