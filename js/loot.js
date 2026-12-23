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
    "ho-than-dan",
    "tieu-duong-tang-dan",
    "dai-duong-tang-dan",
    "hoang-kim-quy-hap"
  ],

  equipPools: {
    pham: [
      "vk-thanh-phong-dao",
      "pb-ngoc-gian-tran-tam",
      "vk-lk-tu-khi-an",
      "vk-lk-ho-phap-linh-ban",
      "pb-lk-linh-tuc-ngoc-bai",
      "vk-kiem-thanh-phong-linh",
      "vk-kiem-tich-suong-phong",
      "vk-quy-thieu-menh-phien",
      "pb-u-minh-phan",
      "vk-the-thiet-cot-quyen",
      "pb-kiem-y-thanh-phong"
    ],
    ha: ["vk-tang-vuc-bach-thiet", "pb-kiem-boi-tu-linh", "vk-kiem-luu-van-thiet", "vk-kiem-thanh-minh-ngoc", "vk-lk-thanh-van-linh-tran", "vk-lk-huyen-am-ngoc-gian", "pb-lk-ho-mach-la-ban", "pb-bach-cot-quy-ngoc", "pb-the-huyet-ngoc-ho"],
    trung: ["pb-thien-khuyet-ho-tam", "pb-giap-han-thiet-ho-tam", "vk-kiem-han-suong-pha-van", "vk-lk-duong-linh-ho-phap-ban", "pb-lk-tu-khi-chau", "vk-minh-ha-cot-dao", "pb-quy-bat-am-dang", "pb-the-bach-luyen-ho-tam", "vk-the-huyet-ha-song-chuy"],
    thuong: ["vk-huyet-nguyet-tang-hon", "pb-boi-pha-van-huyen-ngoc", "vk-kiem-truc-anh-hoai-phong", "vk-kiem-tam-lang-nhap-hai", "vk-lk-ngung-khieu-dan-lo", "vk-lk-xich-minh-linh-an", "pb-lk-tinh-tam-ngoc-thap", "pb-quy-minh-tam-thach", "pb-the-kim-thach-giap"],
    linh: [
      "vk-huyen-thiet-trong-chuy",
      "vk-thai-at-ngoc-kiem",
      "pb-cuu-tieu-linh-chau",
      "pb-kim-cang-bo-de-thap",
      "pb-giap-liet-diem-kiem",
      "vk-kiem-liet-diem-trong",
      "vk-kiem-xich-tieu-tram-ma",
      "vk-quy-bat-hoang-cot-thuong",
      "pb-quy-thien-thi-an",
      "vk-lk-thong-huyen-la-phap-ban",
      "vk-lk-thai-thanh-linh-tran",
      "pb-lk-huyen-mach-ho-phu"
    ],
    dia: [
      "vk-huyet-lan-kiem",
      "vk-vong-xuyen-trien-thuong",
      "pb-di-thai-hu-lo",
      "pb-quy-u-linh-khien",
      "pb-the-van-can-thap",
      "vk-kiem-u-minh-phan-khai",
      "pb-hoan-doan-nguyet",
      "vk-lk-cuu-mach-tu-khi-dinh",
      "pb-lk-van-khi-linh-ngoc"
    ],
    thien: ["pb-co-thien-tang-tinh-chau", "pb-giap-thien-kiem-chien", "vk-kiem-vong-nguyet-doan-hon", "vk-the-bat-hoang-tran-ky", "pb-quy-phuc-sinh-linh-chuong", "pb-the-tran-vuc-thien-gia", "vk-lk-huyen-tieu-ho-phap-an", "pb-lk-thai-so-ngoc-huan"],
    tien: ["vk-vo-gian-tram-nguyet", "pb-quan-tien-kiem-ngoc", "vk-kiem-cuu-tieu-ngung-suong", "pb-quy-hon-ha-chau", "pb-the-luyen-hu-cot-chau", "vk-lk-van-tuong-linh-gian", "pb-lk-dao-van-thien-khuong"],
    thanh: ["pb-tang-vuc-thanh-cot-an", "pb-giap-kiem-thanh-tran-vuc", "vk-kiem-thai-hu-trao-phong", "pb-quy-di-tien-mat", "pb-the-bat-hoai-thanh-giap", "vk-lk-thuong-khung-dan-dinh", "pb-lk-hon-thien-linh-bi"],
    than: ["vk-thien-ngoai-than-khuyet", "pb-an-kiem-de-chi-ton", "vk-kiem-vinh-hang-chao-nhat", "pb-quy-phuc-sinh-thien-an", "pb-the-vo-cuc-than-thap", "vk-lk-hon-nguyen-ho-phap-ban"],
    "sieu-thoat": ["pb-sieu-thoat-hu-nguyen-luan", "vk-kiem-thien-dao-vo-song", "vk-quy-phuc-sinh-thien-phien", "vk-the-kim-than-vo-cuc", "vk-lk-dao-thong-thien-linh-an", "pb-lk-thien-khung-linh-thuan"]
  }
};

function getLootConfig() {
  if (typeof LOOT_DATA !== "undefined" && LOOT_DATA) {
    return LOOT_DATA;
  }
  return {
    commonPool: ["vp-thanh-tam-phu", "vp-huyet-hoan", "thanh-tam-dan", "tran-ma-phu", "ho-than-dan"],
    equipPools: {
      pham: ["vk-thanh-phong-dao", "pb-ngoc-gian-tran-tam", "vk-lk-tu-khi-an", "vk-lk-ho-phap-linh-ban", "pb-lk-linh-tuc-ngoc-bai", "vk-kiem-thanh-phong-linh", "vk-kiem-tich-suong-phong", "vk-quy-thieu-menh-phien", "pb-u-minh-phan", "vk-the-thiet-cot-quyen", "pb-kiem-y-thanh-phong"],
      ha: ["vk-tang-vuc-bach-thiet", "pb-kiem-boi-tu-linh", "vk-kiem-luu-van-thiet", "vk-kiem-thanh-minh-ngoc", "vk-lk-thanh-van-linh-tran", "vk-lk-huyen-am-ngoc-gian", "pb-lk-ho-mach-la-ban", "pb-bach-cot-quy-ngoc", "pb-the-huyet-ngoc-ho"],
      trung: ["pb-thien-khuyet-ho-tam", "pb-giap-han-thiet-ho-tam", "vk-kiem-han-suong-pha-van", "vk-lk-duong-linh-ho-phap-ban", "pb-lk-tu-khi-chau", "vk-minh-ha-cot-dao", "pb-quy-bat-am-dang", "pb-the-bach-luyen-ho-tam", "vk-the-huyet-ha-song-chuy"],
      thuong: ["vk-huyet-nguyet-tang-hon", "pb-boi-pha-van-huyen-ngoc", "vk-kiem-truc-anh-hoai-phong", "vk-kiem-tam-lang-nhap-hai", "vk-lk-ngung-khieu-dan-lo", "vk-lk-xich-minh-linh-an", "pb-lk-tinh-tam-ngoc-thap", "pb-quy-minh-tam-thach", "pb-the-kim-thach-giap"],
      linh: ["vk-huyen-thiet-trong-chuy", "vk-thai-at-ngoc-kiem", "pb-giap-liet-diem-kiem", "vk-kiem-liet-diem-trong", "vk-kiem-xich-tieu-tram-ma", "vk-quy-bat-hoang-cot-thuong", "pb-quy-thien-thi-an", "vk-lk-thong-huyen-la-phap-ban", "vk-lk-thai-thanh-linh-tran", "pb-lk-huyen-mach-ho-phu"],
      dia: ["vk-huyet-lan-kiem", "vk-kiem-u-minh-phan-khai", "pb-hoan-doan-nguyet", "pb-quy-u-linh-khien", "pb-the-van-can-thap", "vk-lk-cuu-mach-tu-khi-dinh", "pb-lk-van-khi-linh-ngoc"],
      thien: ["pb-co-thien-tang-tinh-chau", "pb-giap-thien-kiem-chien", "vk-kiem-vong-nguyet-doan-hon", "vk-the-bat-hoang-tran-ky", "pb-quy-phuc-sinh-linh-chuong", "pb-the-tran-vuc-thien-gia", "vk-lk-huyen-tieu-ho-phap-an", "pb-lk-thai-so-ngoc-huan"],
      tien: ["vk-vo-gian-tram-nguyet", "pb-quan-tien-kiem-ngoc", "vk-kiem-cuu-tieu-ngung-suong", "pb-quy-hon-ha-chau", "pb-the-luyen-hu-cot-chau", "vk-lk-van-tuong-linh-gian", "pb-lk-dao-van-thien-khuong"],
      thanh: ["pb-tang-vuc-thanh-cot-an", "pb-giap-kiem-thanh-tran-vuc", "vk-kiem-thai-hu-trao-phong", "pb-quy-di-tien-mat", "pb-the-bat-hoai-thanh-giap", "vk-lk-thuong-khung-dan-dinh", "pb-lk-hon-thien-linh-bi"],
      than: ["vk-thien-ngoai-than-khuyet", "pb-an-kiem-de-chi-ton", "vk-kiem-vinh-hang-chao-nhat", "pb-quy-phuc-sinh-thien-an", "pb-the-vo-cuc-than-thap", "vk-lk-hon-nguyen-ho-phap-ban"],
      "sieu-thoat": ["pb-sieu-thoat-hu-nguyen-luan", "vk-kiem-thien-dao-vo-song", "vk-quy-phuc-sinh-thien-phien", "vk-the-kim-than-vo-cuc", "vk-lk-dao-thong-thien-linh-an", "pb-lk-thien-khung-linh-thuan"]
    }
  };
}

const LOOT_RARITY_KEYS = ["pham", "ha", "trung", "thuong", "linh", "dia", "thien", "tien", "thanh", "than", "sieu-thoat"];

function getAllItemEntries() {
  const smList = typeof getSmAndItems === "function" ? getSmAndItems() : [];
  const eqList = typeof getEquipmentList === "function" ? getEquipmentList() : [];
  return [...smList, ...eqList];
}

function getItemNameById(itemId) {
  const found = getAllItemEntries().find((it) => it.id === itemId);
  return found ? found.name : itemId;
}

function formatLootItemMetadata(item) {
  if (!item) return "";
  const _esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])),rarity=String(item.rarity||"").trim();
  const rarityClass = typeof getItemRarityBandClass === "function"
    ? getItemRarityBandClass(rarity)
    : "nv-rarity-band-ground";
  const rarityBadge = rarity
    ? `<span class="loot-rarity-badge ${rarityClass}">${_esc(rarity)}</span>`
    : "";
  const originTag = item.origin ? `<span class="item-origin-tag">Nguồn: ${_esc(item.origin)}</span>` : "";
  const capNotice = rarity === "Siêu Thoát"
    ? `<strong class="rarity-cap-notice">Đã đạt phẩm chất cao nhất.</strong>`
    : "";
  return ` ${rarityBadge} ${originTag} ${capNotice}`;
}

function isItemAlreadyOwned(itemId, state) {
  if (!itemId || !state) return false;
  if (Array.isArray(state.inventory) && state.inventory.includes(itemId)) return true;
  if (state.equipped && typeof state.equipped==="object" && Object.values(state.equipped).includes(itemId)) return true;
  return false;
}

function pickRandomFrom(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

function getLuckDropBonus(state) {
  if (!state) return 0;
  const rawLuck = typeof getEffectiveAttr === "function"
    ? getEffectiveAttr("mayMan", state)
    : Number(state.attrs && state.attrs.mayMan) || 0;
  const normCap=Math.max(1,(typeof ATTR_SYSTEM!=="undefined"&&Number(ATTR_SYSTEM?.config?.luckNormCap))||550);
  const luck = Math.max(0, Math.min(normCap, Number(rawLuck) || 0));
  return Math.min(0.25, (luck / normCap) * 0.25);
}

function getLuckAdjustedDropChance(baseChance, state, zoneMultiplier = 1) {
  const chance = Math.max(0, Math.min(1, Number(baseChance) || 0));
  const zoneAdjustedChance = Math.max(0, Math.min(1, chance * Math.max(1, Number(zoneMultiplier) || 1)));
  return Math.max(0, Math.min(1, zoneAdjustedChance * (1 + getLuckDropBonus(state))));
}

function rollEquipmentDropId(foe, state, luckBonus = getLuckDropBonus(state)) {
  const cfg = getLootConfig();
  const pools = cfg.equipPools || {};
  const kind = String((foe && foe.kind) || "");
  const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
  const floor = Number(realm?.floor) || 1;
  const isSpecialFoe = Boolean(foe?.isHiddenBoss) || kind.includes("Vượt Cấp") || kind.includes("Boss Ẩn") || kind === "Boss";
  const baseRarityIndex = Math.max(0, Math.min(LOOT_RARITY_KEYS.length - 1, Math.floor(floor) - 1 + (isSpecialFoe ? 1 : 0)));

  const candidatesByTier = {};
  for (const tier of LOOT_RARITY_KEYS) {
    candidatesByTier[tier] = (pools[tier] || []).filter((id) => {
      if (isItemAlreadyOwned(id, state)) return false;
      const eq = typeof getEquipmentById === "function" ? getEquipmentById(id) : null;
      if (!eq) return true;
      if (eq.acquire === "special") return false;
      return typeof isItemAllowedForBranch === "function" ? isItemAllowedForBranch(eq, state) : true;
    });
  }

  let selectedBaseIndex = baseRarityIndex;
  while (selectedBaseIndex > 0 && candidatesByTier[LOOT_RARITY_KEYS[selectedBaseIndex]].length === 0) {
    selectedBaseIndex -= 1;
  }
  const baseTier = LOOT_RARITY_KEYS[selectedBaseIndex];
  if (candidatesByTier[baseTier].length === 0) return null;

  const betterTier = LOOT_RARITY_KEYS[selectedBaseIndex + 1];
  const canUpgrade = betterTier && candidatesByTier[betterTier] && candidatesByTier[betterTier].length > 0;
  const selectedTier = canUpgrade && Math.random() < luckBonus ? betterTier : baseTier;
  return pickRandomFrom(candidatesByTier[selectedTier]);
}

function rollLootFromFoe(foe, state = typeof gameState !== "undefined" ? gameState : null, logFn = typeof addLog === "function" ? addLog : null) {
  if (!state || !foe || state.isDead || Number(state.hp) <= 0) return null;
  if (!Array.isArray(state.inventory)) state.inventory = [];

  if (typeof rollKimDanMaterials === "function") rollKimDanMaterials(foe, state, logFn); // vật phẩm thăng phẩm Kim Đan (kim-dan-pham.js)
  if (typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.rollManualDropFromFoe === "function") {
    MANUALS_SYSTEM.rollManualDropFromFoe(foe, state, logFn);
  }
  if (typeof ALCHEMY_SYSTEM !== "undefined" && typeof ALCHEMY_SYSTEM.rollFurnaceDropFromFoe === "function") {
    ALCHEMY_SYSTEM.rollFurnaceDropFromFoe(foe, state, logFn);
  }
  if (typeof ALCHEMY_SYSTEM !== "undefined" && typeof ALCHEMY_SYSTEM.rollFurnaceMaterialDropFromFoe === "function") {
    ALCHEMY_SYSTEM.rollFurnaceMaterialDropFromFoe(foe, state, logFn);
  }
  if (typeof GARDEN_SYSTEM !== "undefined" && typeof GARDEN_SYSTEM.rollHerbOrSeedDropFromFoe === "function") {
    GARDEN_SYSTEM.rollHerbOrSeedDropFromFoe(foe, state, logFn);
  }
  if (typeof FLAMES_SYSTEM !== "undefined" && typeof FLAMES_SYSTEM.rollFlameEncounterFromFoe === "function") {
    FLAMES_SYSTEM.rollFlameEncounterFromFoe(foe, state, logFn);
  }
  if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.onFoeKilled === "function") {
    MIND_METHODS_SYSTEM.onFoeKilled(foe, state, logFn);
  }
  // v3.1.3: Huyết Nguyệt x2 lượt rơi Tàn Quyển Tâm Pháp & Nguyên liệu Lò hiếm
  if (
    typeof DIFFICULTY_SYSTEM !== "undefined" &&
    typeof DIFFICULTY_SYSTEM.getBloodMoonStatus === "function" &&
    DIFFICULTY_SYSTEM.getBloodMoonStatus().active
  ) {
    if (typeof ALCHEMY_SYSTEM !== "undefined" && typeof ALCHEMY_SYSTEM.rollFurnaceMaterialDropFromFoe === "function") {
      ALCHEMY_SYSTEM.rollFurnaceMaterialDropFromFoe(foe, state, logFn);
    }
    if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.onFoeKilled === "function") {
      MIND_METHODS_SYSTEM.onFoeKilled(foe, state, logFn);
    }
  }

  if (
    typeof DAOGUI_CONFIG!=="undefined"&&DAOGUI_CONFIG?.itemIds&&DAOGUI_CONFIG?.shards&&foe.id===DAOGUI_CONFIG.itemIds.monster&&
    !isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.mask, state) &&
    Math.random() < DAOGUI_CONFIG.shards.dropChance
  ) {
    state.maskShards = Math.min(DAOGUI_CONFIG.shards.required, (Number.isFinite(Number(state.maskShards))?Number(state.maskShards):0)+1);
    if (state.maskShards >= DAOGUI_CONFIG.shards.required) {
      state.maskShards = 0;
      state.inventory = state.inventory.filter((id) => id !== DAOGUI_CONFIG.itemIds.shard);
      if (!isItemAlreadyOwned(DAOGUI_CONFIG.itemIds.mask, state)) {
        state.inventory.push(DAOGUI_CONFIG.itemIds.mask);
      }
      if (logFn) logFn("Hai mảnh mặt nạ tự hợp nhất thành một pháp bảo, đã cất vào Kho Đồ.");
      if (typeof saveGameState === "function") saveGameState(state);
      return DAOGUI_CONFIG.itemIds.mask;
    }
    if (!state.inventory.includes(DAOGUI_CONFIG.itemIds.shard)) state.inventory.push(DAOGUI_CONFIG.itemIds.shard);
    if (logFn) logFn("Nhặt được 1 Mảnh Mặt Nạ Đồng Tiền.");
    if (typeof saveGameState === "function") saveGameState(state);
    return DAOGUI_CONFIG.itemIds.shard;
  }

  const cfg = getLootConfig();
  const kind = String(foe.kind || "");
  const isSpecialFoe = Boolean(foe?.isHiddenBoss) || kind.includes("Vượt Cấp") || kind.includes("Boss Ẩn") || kind === "Boss";
  const zoneTrait = typeof getZoneTrait === "function" ? getZoneTrait(state.zoneIndex, state) : null;
  const zoneLootMultiplier = Math.max(1, Number(zoneTrait?.lootChanceMult) || 1);
  const scoutLootBonus = Math.max(0, Number(state.leylineScoutBuff?.lootMultBonus) || 0);
  const weatherLootBonus = typeof WEATHER_SYSTEM !== "undefined" ? Math.max(0, Number(WEATHER_SYSTEM.getEffects?.(state)?.lootMult || 1) - 1) : 0;
  const lootMultiplier = zoneLootMultiplier + scoutLootBonus + weatherLootBonus;
  const equipDropChance = getLuckAdjustedDropChance(isSpecialFoe ? 0.55 : 0.22, state, lootMultiplier);
  const luckBonus = getLuckDropBonus(state);
  const leylineLootLog = zoneTrait?.leylineRank
    ? ` [${zoneTrait.leylineLabel}: rơi đồ +${zoneTrait.leylineLootPct}%]`
    : "";

  if (Math.random() < equipDropChance) {
    const eqId = rollEquipmentDropId(foe, state, luckBonus);
    if (eqId) {
      state.inventory.push(eqId);
      const equipment = typeof getEquipmentById === "function" ? getEquipmentById(eqId) : null;
      const eqName = getItemNameById(eqId);
      if (logFn) {
        logFn(`Chiến lợi phẩm [${foe.name}]${leylineLootLog}: nhặt được trang bị [${eqName}]${formatLootItemMetadata(equipment)} vào Kho Đồ!`);
      }
      if (typeof triggerGameFeedback === "function") {
        triggerGameFeedback("loot", `Nhặt được: ${eqName}${equipment?.rarity ? ` • ${equipment.rarity}` : ""}`);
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
  const item = getAllItemEntries().find((entry) => entry.id === chosenId);
  if (logFn) {
    logFn(`Chiến lợi phẩm [${foe.name}]${leylineLootLog}: thu được [${itemName}]${formatLootItemMetadata(item)} vào Kho Đồ.`);
  }
  if (typeof triggerGameFeedback === "function") {
    triggerGameFeedback("loot", `Nhặt được: ${itemName}${item?.rarity ? ` • ${item.rarity}` : ""}`);
  }
  return chosenId;
}
