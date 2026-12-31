const SAVE_EPOCH = "v3.1.3-hell-wipe";
const SAVE_EPOCH_KEY = "hvtd_save_epoch";
const BETA_SAVE_EPOCH = 2;
const BETA_SAVE_EPOCH_KEY = "hvtd_beta_save_epoch";
const BETA_SAVE_RESET_TOAST_MSG = "Đợt Beta mới đã mở — dữ liệu cũ đã được làm mới.";
const SAVE_STORAGE_KEY = "tu_tien_hu_vong_save_v1";
const SAVE_BACKUP_KEY = "tu_tien_hu_vong_save_v1_backup";
const SAVE_CORRUPT_KEY = "tu_tien_hu_vong_save_v1_corrupt";
const LOCAL_GAME_SAVE_KEYS = [
  SAVE_STORAGE_KEY,
  SAVE_BACKUP_KEY,
  SAVE_CORRUPT_KEY,
  "tu_tien_hu_vong_world_v1"
];

let _betaSaveResetNoticePending = false;
let _betaSaveResetToastBound = false;

function hasLegacyLocalGameSave() {
  if (typeof localStorage === "undefined") return false;
  try {
    for (let i = 0; i < LOCAL_GAME_SAVE_KEYS.length; i++) {
      if (localStorage.getItem(LOCAL_GAME_SAVE_KEYS[i]) != null) return true;
    }
    if (typeof localStorage.length === "number" && typeof localStorage.key === "function") {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && !k.startsWith("sb-") && k.startsWith("tu_tien_hu_vong_")) return true;
      }
    }
  } catch (_) {}
  return false;
}

function showBetaSaveResetToastNow() {
  if (!_betaSaveResetNoticePending) return false;
  _betaSaveResetNoticePending = false;
  if (typeof triggerGameFeedback === "function") {
    triggerGameFeedback("cloud", BETA_SAVE_RESET_TOAST_MSG);
    return true;
  }
  if (typeof document !== "undefined") {
    const toast = document.getElementById("nv-feedback-toast");
    if (toast) {
      toast.textContent = BETA_SAVE_RESET_TOAST_MSG;
      toast.classList.remove("is-visible");
      void toast.offsetWidth;
      toast.classList.add("is-visible");
      if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
        window.clearTimeout(toast.__betaResetTimer);
        toast.__betaResetTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
      }
      return true;
    }
  }
  return false;
}

function scheduleBetaSaveResetToast() {
  if (!_betaSaveResetNoticePending || typeof document === "undefined") return;
  if (document.readyState === "loading") {
    if (_betaSaveResetToastBound) return;
    _betaSaveResetToastBound = true;
    const onReady = () => {
      document.removeEventListener("DOMContentLoaded", onReady);
      _betaSaveResetToastBound = false;
      if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
        window.setTimeout(() => showBetaSaveResetToastNow(), 120);
      } else {
        showBetaSaveResetToastNow();
      }
    };
    document.addEventListener("DOMContentLoaded", onReady);
  } else if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
    window.setTimeout(() => showBetaSaveResetToastNow(), 120);
  }
}

function consumeBetaSaveResetNotice() {
  const pending = _betaSaveResetNoticePending;
  _betaSaveResetNoticePending = false;
  return pending ? BETA_SAVE_RESET_TOAST_MSG : "";
}

function wipeLocalGameSavesPreserveAuth(opts) {
  if (typeof localStorage === "undefined") return false;
  try {
    const hadOldSave = hasLegacyLocalGameSave();
    // Chỉ xóa các key lưu dữ liệu game cục bộ — TUYỆT ĐỐI giữ nguyên key bắt đầu bằng "sb-" của Supabase Auth
    LOCAL_GAME_SAVE_KEYS.forEach((key) => {
      if (typeof key === "string" && !key.startsWith("sb-")) {
        localStorage.removeItem(key);
      }
    });
    if (typeof localStorage.length === "number" && typeof localStorage.key === "function") {
      const extraKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && !k.startsWith("sb-") && k.startsWith("tu_tien_hu_vong_")) {
          extraKeys.push(k);
        }
      }
      extraKeys.forEach((k) => localStorage.removeItem(k));
    }
    localStorage.setItem(SAVE_EPOCH_KEY, SAVE_EPOCH);
    localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
    if (hadOldSave || (opts && opts.forceToast)) {
      _betaSaveResetNoticePending = true;
      scheduleBetaSaveResetToast();
    }
    return true;
  } catch (_) {
    return false;
  }
}

function enforceSaveEpochWipe() {
  if (typeof localStorage === "undefined") return false;
  try {
    const strMatch = localStorage.getItem(SAVE_EPOCH_KEY) === SAVE_EPOCH;
    const betaNum = Math.floor(Number(localStorage.getItem(BETA_SAVE_EPOCH_KEY)) || 0);
    if (strMatch && betaNum >= BETA_SAVE_EPOCH) return false;
    return wipeLocalGameSavesPreserveAuth();
  } catch (_) {
    return false;
  }
}

// Chạy ngay lúc khởi động (trước world-decay, loadGameState & Supabase sync) để tránh Save Ma sau wipe server
enforceSaveEpochWipe();

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createInitialState() {
  return {
    started: false,
    isDead: false,
    deathReason: "",
    characterName: "",
    activeTab: "stage",
    branchId: "luyen-khi",
    cultivationVersion: 2,
    cultivationEnergy: 10,
    cultivationEnergyAt: 0,
    stamina: 10,
    staminaAt: 0,
    statReqExemptItems: [],
    realmIndex: 0,
    xp: 0,
    hp: 100,
    maxHp: 100,
    sanity: 100,
    maxSanity: 100,
    ghostTaint: 0,
    mutTaint: 0,
    kiemKhi: 0,
    chanKhi: 0,
    chanKhiMaxBonus: 0,
    minhHon: 0,
    huyetKhi: 0,
    kimThanTurns: 0,
    kimThanReduction: 0,
    nguyenAnhChoice: null,
    kimDanGrade: null, // phẩm Kim Đan đã thành: null | default | nhan-dao | dia-dao | thien-dao | quy-di | me-vong
    thangCapSeen: [], // các đại cảnh (floor) đã chiếu cảnh thăng cấp — chỉ chiếu lần đầu
    thongHuyetDone: [], // các đại cảnh (floor) đã nhận thưởng minigame Thông Huyệt
    weather: null, // thời tiết hiện tại: { id, turnsLeft, changedAt, forcedByItem }
    loiMinigameCooldown: 0, // hồi chiêu minigame Hứng Lôi Dịch
    quickSlots: [null, null, null], // 3 ô dùng nhanh vật phẩm tiêu hao
    hudQuickSlots: [null, null, null, null, null, null, null], // HUD 2D: 0..2 skill/công pháp, 3 đánh thường (cố định), 4..6 đan dược/thực phẩm
    activeTitleId: null, // HUD 2D: đồng bộ từ equippedTitle
    dangGiaiCount: 0,
    dangGiaiFreeNext: false,
    dangGiaiActiveUntil: 0,
    dangGiaiCooldownUntil: 0,
    dangGiaiShield: 0,
    hienTeStance: 0,
    maskShards: 0,
    maskTickAt: 0,
    maskDamageReady: false,
    xuongSongPenalty: null,
    branchCore: 80,
    branchMaxCore: 80,
    breakthroughBonusHp: 0,
    breakthroughBonusCore: 0,
    freeAttrPoints: 5,
    allocatedAttrs: {
      khiHuyet: 0,
      canCot: 0,
      linhLuc: 0,
      triTue: 0,
      sucManh: 0,
      minhTam: 0,
      tocDo: 0,
      mayMan: 0
    },
    baseAttrsSnapshot: null,
    hasRolledRoot: false,
    hasRolledTrait: false,
    root: null,
    innateTrait: null,
    attrs: {
      khiHuyet: 100,
      canCot: 10,
      linhLuc: 14,
      triTue: 11,
      sucManh: 9,
      minhTam: 100,
      tocDo: 11,
      mayMan: 10
    },
    inventory: [],
    equipped: {
      weapon: null,
      artifact: null
    },
    zoneIndex: 0,
    pixelMapPos: null,
    pixelMapSafeHub: true,
    worldSeed: 0,
    outerPos: { cx: 0, cy: 0 },
    discoveredCoords: ["0,0"],
    clearedChunks: {},
    herbNodesHarvested: {},
    alchemyMeta: { xp: 0, level: 1, discoveredRecipes: {} },
    pillBatchMeta: {},
    stealthPillUntil: 0,
    activeSubZoneId: "",
    townState: {
      dayKey: "",
      dailyStockUsed: {},
      buybackUsed: 0,
      tavernRestUsed: 0,
      tavernMealUsed: 0,
      homeBedRestUsed: 0,
      visitedSubZones: [],
      housing: { ownedTier: 0, rentedTier: 0, rentedUntil: 0 },
      npcAffinity: {},
      activeQuests: [],
      completedDailyIds: []
    },
    professions: { learned: {}, primaryId: null, secondaryId: null, specializedId: null, specializedChangedAt: 0, starterProfessionId: "", starterClaimed: false, maxSlots: 2 },
    brewState: { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {}, masteryByRecipe: {}, boostDailyUsed: 0, boostDayKey: "", vipOrderClaimedKey: "" },
    brewBatchMeta: {},
    activeDrinkBuff: null,
    drunkState: { value: 0, level: 0, updatedAt: 0 },
    knownRules: {},
    ghostDomainTier: 0,
    activeDomain: null,
    domainCluesSeen: {},
    wildPois: {},
    wildDecayCycle: 0,
    wildHacTrieuActive: false,
    pendingShrineAmbush: null,
    sparringSanityCooldownUntil: 0,
    zoneStates: {},
    activeScenario: null,
    currentFoe: null,
    activeMinigame: null,
    leylineScoutBuff: null,
    leylineScoutDoneForEntry: false,
    stageTurn: 1,
    activeZoneMutation: null,
    activeZoneMutationSig: "none",
    hacTrieu: null,
    organDamage: null,
    organCollapsedFlags: null,
    nguQuy: null,
    exposedToSpiritOrGhost: false,
    lastActionWasGhostSm: false,
    ghostSmStreakTurns: 0,
    devouredTurnsLeft: 0,
    linhThach: 0,
    manuals: [],
    equippedManuals: {
      chuTu: null,
      khongHoa: null,
      phuTro: null
    },
    manualFragments: 0,
    equippedFurnace: null,
    furnaceDropCounts: {},
    alchemyStats: {
      craftedCount: 0,
      successCount: 0,
      explodeCount: 0,
      highGradeCount: 0,
      level: 1,
      exp: 0
    },
    garden: {
      unlockedPlots: 3,
      soilLevel: 1,
      plots: [null, null, null, null, null, null],
      harvestedTotal: 0,
      mutatedTotal: 0
    },
    linhDien: {
      level: 1,
      lastClockMs: 0,
      serverNowOffset: 0,
      plots: [0, 1, 2, 3, 4, 5].map((i) => ({
        unlocked: i < 3,
        seedId: null,
        plantedAt: 0,
        lastCalcAt: 0,
        elapsedMs: 0,
        targetMs: 0,
        wateredUntil: 0,
        dryMs: 0,
        mutChecked: false,
        state: "empty"
      }))
    },
    flames: [],
    activeFlame: null,
    pillFlameMarks: {},
    pendingFlameEncounter: null,
    mindMethods: [],
    activeMindMethod: null,
    mindMethodMastery: {},
    mindMethodInherited: {},
    mindMethodLastTick: 0,
    mindMethodFragments: {},
    mindMethodItems: {},
    difficultyMode: "hell",
    injuryUntil: 0,
    pillToxicity: 0,
    toxicityLastTick: 0,
    meridianInstability: 0,
    instabilityLastTick: 0,
    furnaceWear: {},
    activePillBuffs: [],
    save_epoch: SAVE_EPOCH,
    saveEpoch: BETA_SAVE_EPOCH,
    floorSpawnPity: {},
    equippedTitle: null,
    unlockedTitles: [],
    cloudMeta: {
      revision: 0,
      lastSyncAt: 0,
      userId: null,
      daoHao: ""
    },
    lockedButtonIds: [],
    logs: [
      "Chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng, sau đó bấm Nhập Đạo."
    ]
  };
}

let gameState = createInitialState();

function refreshActionResources(state = gameState, now = Date.now()) {
  if (!state) return false;
  const configs = DAOGUI_CONFIG.actionResources;
  let changed = false;
  [
    { key: "cultivationEnergy", timeKey: "cultivationEnergyAt", config: configs.cultivation },
    { key: "stamina", timeKey: "staminaAt", config: configs.stamina }
  ].forEach(({ key, timeKey, config }) => {
    const max = Number(config.max);
    const interval = Number(config.rechargeMs);
    const initialValue = Number(state[key]);
    const count = clamp(Number.isFinite(initialValue) ? Math.floor(initialValue) : max, 0, max);
    const initialAt = Number(state[timeKey]);
    let rechargeAt = Number.isFinite(initialAt) ? Math.max(0, initialAt) : 0;
    let nextCount = count;

    if (count < max) {
      if (!rechargeAt || rechargeAt > now) rechargeAt = now;
      const restored = Math.floor((now - rechargeAt) / interval);
      if (restored > 0) {
        nextCount = Math.min(max, count + restored);
        rechargeAt = nextCount >= max ? 0 : rechargeAt + restored * interval;
      }
    } else {
      rechargeAt = 0;
    }

    if (state[key] !== nextCount || state[timeKey] !== rechargeAt) changed = true;
    state[key] = nextCount;
    state[timeKey] = rechargeAt;
  });
  return changed;
}

function getActionResourceWaitMs(key, state = gameState, now = Date.now()) {
  refreshActionResources(state, now);
  const config = DAOGUI_CONFIG.actionResources[key];
  const timeKey = key === "cultivation" ? "cultivationEnergyAt" : "staminaAt";
  const currentKey = key === "cultivation" ? "cultivationEnergy" : "stamina";
  if (!config || Number(state?.[currentKey] || 0) >= Number(config.max)) return 0;
  return Math.max(0, Number(state[timeKey] || 0) + Number(config.rechargeMs) - now);
}

function spendActionResource(key, state = gameState, now = Date.now()) {
  refreshActionResources(state, now);
  const config = DAOGUI_CONFIG.actionResources[key];
  const currentKey = key === "cultivation" ? "cultivationEnergy" : "stamina";
  const timeKey = key === "cultivation" ? "cultivationEnergyAt" : "staminaAt";
  if (!config || Number(state?.[currentKey] || 0) <= 0) return false;
  state[currentKey] -= 1;
  if (state[currentKey] < Number(config.max) && !Number(state[timeKey] || 0)) state[timeKey] = now;
  if (typeof saveGameState === "function") saveGameState(state);
  return true;
}

function saveGameState(state = gameState) {
  if (typeof localStorage === "undefined" || !state) return;
  try {
    state.save_epoch = state.save_epoch || SAVE_EPOCH;
    state.saveEpoch = BETA_SAVE_EPOCH;
    state.clearedChunks = sanitizeClearedChunksMap(state.clearedChunks, Date.now());
    state.herbNodesHarvested = pruneHarvestedHerbs(state.herbNodesHarvested, Date.now());
    state.alchemyMeta = sanitizeAlchemyMeta(state.alchemyMeta);
    state.pillBatchMeta = sanitizePillBatchMeta(state.pillBatchMeta);
    state.stealthPillUntil = Number.isFinite(Number(state.stealthPillUntil)) ? Math.max(0, Math.floor(Number(state.stealthPillUntil))) : 0;
    state.activeSubZoneId = sanitizeActiveSubZoneId(state.activeSubZoneId, state);
    state.townState = sanitizeTownState(state.townState);
    const curWildCycle = getWildDecayCycle(state);
    state.wildPois = sanitizeWildPoisMap(state.wildPois, curWildCycle);
    const compact = {
      ...state,
      save_epoch: state.save_epoch || SAVE_EPOCH,
      saveEpoch: BETA_SAVE_EPOCH,
      logs: Array.isArray(state.logs) ? state.logs.slice(0, 80) : []
    };
    delete compact._pendingWildMobClear;
    // Chống mất save ngoài ý muốn: nếu save đang lưu là ván đã bắt đầu mà sắp bị ghi đè bằng
    // ván trống (started=false), giữ lại bản cũ vào khóa backup trước khi ghi.
    // (Làm Lại chủ động đã xóa key trước nên không kích hoạt backup này.)
    if (!compact.started) {
      const prevRaw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (prevRaw) {
        try {
          if (JSON.parse(prevRaw).started === true) localStorage.setItem(SAVE_BACKUP_KEY, prevRaw);
        } catch (_) {}
      }
    }
    localStorage.setItem(SAVE_EPOCH_KEY, compact.save_epoch);
    localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(compact));
    if (typeof CLOUD_SERVICE !== "undefined" && typeof CLOUD_SERVICE.onLocalSave === "function") {
      CLOUD_SERVICE.onLocalSave(compact);
    }
  } catch (_) {}
}

const HUD_QUICK_SLOT_COUNT = 7;
const HUD_ATTACK_SLOT_INDEX = 3;

function normalizeQuickSlots(raw, legacy) {
  const pick = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const out = new Array(HUD_QUICK_SLOT_COUNT).fill(null);
  const src = Array.isArray(raw) ? raw : null;
  if (src) {
    for (let i = 0; i < HUD_QUICK_SLOT_COUNT; i++) out[i] = pick(src[i]);
  }
  if (Array.isArray(legacy) && (!src || (!out[4] && !out[5] && !out[6]))) {
    // Chỉ backfill từ quickSlots[0..2] khi chưa có hudQuickSlots hoặc cả 3 ô 4..6 đều trống (tránh hồi sinh đan đã gỡ).
    for (let i = 0; i < 3; i++) out[4 + i] = pick(legacy[i]);
  }
  out[HUD_ATTACK_SLOT_INDEX] = null; // ô 3 luôn là đánh thường, không gán vật phẩm
  return out;
}

function normalizeHudState(merged, parsed) {
  merged.hudQuickSlots = normalizeQuickSlots(parsed.hudQuickSlots, parsed.quickSlots);
  merged.quickSlots = [merged.hudQuickSlots[4], merged.hudQuickSlots[5], merged.hudQuickSlots[6]];
  merged.activeTitleId = typeof merged.equippedTitle === "string" && merged.equippedTitle ? merged.equippedTitle : null;
  return merged;
}

function safeStateNum(value, fallback = 0, min = -Infinity, max = Infinity) {
  if (value == null || value === "") return clamp(fallback, min, max);
  const n = Number(value);
  return Number.isFinite(n) ? clamp(n, min, max) : clamp(fallback, min, max);
}

const CLEARED_WILD_CAP = 250;
const CLEARED_MAX_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const HERB_HARVESTED_CAP = 200;
const HERB_HARVESTED_MAX_TTL_MS = 4 * 20 * 60 * 1000;
const PILL_BATCH_META_CAP = 20;

function sanitizeAlchemyMeta(raw) {
  const src = (raw && typeof raw === "object" && !Array.isArray(raw)) ? raw : {};
  const disc = {};
  if (src.discoveredRecipes && typeof src.discoveredRecipes === "object" && !Array.isArray(src.discoveredRecipes)) {
    Object.keys(src.discoveredRecipes).slice(0, 64).forEach((k) => {
      if (typeof k === "string" && k.trim() && k.length <= 64 && src.discoveredRecipes[k]) {
        disc[k.trim()] = true;
      }
    });
  }
  return {
    xp: Math.max(0, Math.floor(Number(src.xp) || 0)),
    level: Math.max(1, Math.min(20, Math.floor(Number(src.level) || 1))),
    discoveredRecipes: disc
  };
}

function sanitizePillBatchMeta(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const cap = (typeof ALCHEMY_V2_CONFIG !== "undefined" && ALCHEMY_V2_CONFIG.BREW_BEATS && ALCHEMY_V2_CONFIG.BREW_BEATS.batchMetaCapPerPill) || PILL_BATCH_META_CAP;
  Object.keys(raw).forEach((pillId) => {
    if (typeof pillId !== "string" || !pillId.trim() || pillId.length > 64) return;
    const arr = raw[pillId];
    if (!Array.isArray(arr) || !arr.length) return;
    const cleaned = [];
    for (let i = 0; i < arr.length; i++) {
      const rec = arr[i];
      if (!rec || typeof rec !== "object") continue;
      const grade = typeof rec.grade === "string" && rec.grade.trim() ? rec.grade.trim().slice(0, 20) : "trung";
      const purity = Number.isFinite(Number(rec.purity)) ? Math.max(0.1, Math.min(2.0, Number(rec.purity))) : 0.8;
      const toxMult = Number.isFinite(Number(rec.toxMult)) ? Math.max(0.25, Math.min(2.5, Number(rec.toxMult))) : 1;
      cleaned.push({ grade, purity: Math.round(purity * 100) / 100, toxMult: Math.round(toxMult * 100) / 100 });
    }
    if (cleaned.length) {
      out[pillId] = cleaned.slice(-cap);
    }
  });
  return out;
}

function sanitizeActiveSubZoneId(raw, stRef) {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s || s.length > 48) return "";
  if (stRef && stRef.activeDomain && stRef.activeDomain.domainId) return "";
  if (stRef && stRef.outerPos && Number.isFinite(Number(stRef.outerPos.cx)) && Number.isFinite(Number(stRef.outerPos.cy))) {
    if (Math.trunc(Number(stRef.outerPos.cx)) !== 0 || Math.trunc(Number(stRef.outerPos.cy)) !== 0) return "";
  }
  const valid = (typeof TOWN_DATA !== "undefined" && TOWN_DATA && typeof TOWN_DATA.isSubZoneId === "function")
    ? TOWN_DATA.isSubZoneId(s)
    : (s === "hau-tran" || s === "van-bao-lau-in" || s === "tuu-lau-in" || s === "nha-rieng-in" || s === "ham-ruou-in");
  return valid ? s : "";
}

function sanitizeTownState(raw) {
  const base = {
    dayKey: "",
    dailyStockUsed: {},
    buybackUsed: 0,
    tavernRestUsed: 0,
    tavernMealUsed: 0,
    homeBedRestUsed: 0,
    visitedSubZones: [],
    housing: { ownedTier: 0, rentedTier: 0, rentedUntil: 0 },
    npcAffinity: {},
    activeQuests: [],
    completedDailyIds: []
  };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  base.dayKey = typeof raw.dayKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.dayKey.trim()) ? raw.dayKey.trim() : "";
  base.buybackUsed = Number.isFinite(Number(raw.buybackUsed)) ? Math.max(0, Math.min(200, Math.floor(Number(raw.buybackUsed)))) : 0;
  base.tavernRestUsed = Number.isFinite(Number(raw.tavernRestUsed)) ? Math.max(0, Math.min(50, Math.floor(Number(raw.tavernRestUsed)))) : 0;
  base.tavernMealUsed = Number.isFinite(Number(raw.tavernMealUsed)) ? Math.max(0, Math.min(50, Math.floor(Number(raw.tavernMealUsed)))) : 0;
  base.homeBedRestUsed = Number.isFinite(Number(raw.homeBedRestUsed)) ? Math.max(0, Math.min(50, Math.floor(Number(raw.homeBedRestUsed)))) : 0;
  if (Array.isArray(raw.visitedSubZones)) {
    const seenSub = new Set();
    raw.visitedSubZones.slice(0, 16).forEach((id) => {
      if (typeof id !== "string" || !id.trim()) return;
      const k = id.trim().slice(0, 48);
      if (!seenSub.has(k)) { seenSub.add(k); base.visitedSubZones.push(k); }
    });
  }
  if (raw.housing && typeof raw.housing === "object" && !Array.isArray(raw.housing)) {
    base.housing = {
      ownedTier: Math.max(0, Math.min(4, Math.floor(Number(raw.housing.ownedTier || 0)))),
      rentedTier: Math.max(0, Math.min(1, Math.floor(Number(raw.housing.rentedTier || 0)))),
      rentedUntil: Number.isFinite(Number(raw.housing.rentedUntil)) && Number(raw.housing.rentedUntil) > 0
        ? Math.floor(Number(raw.housing.rentedUntil))
        : 0
    };
  }
  if (raw.dailyStockUsed && typeof raw.dailyStockUsed === "object" && !Array.isArray(raw.dailyStockUsed)) {
    Object.keys(raw.dailyStockUsed).slice(0, 40).forEach((k) => {
      if (typeof k !== "string" || !k.trim() || k.length > 64) return;
      const v = Math.floor(Number(raw.dailyStockUsed[k] || 0));
      if (v > 0) base.dailyStockUsed[k.trim()] = Math.min(99, v);
    });
  }
  if (raw.npcAffinity && typeof raw.npcAffinity === "object" && !Array.isArray(raw.npcAffinity)) {
    Object.keys(raw.npcAffinity).slice(0, 20).forEach((k) => {
      if (typeof k !== "string" || !k.trim() || k.length > 48) return;
      const v = Math.floor(Number(raw.npcAffinity[k] || 0));
      if (v > 0) base.npcAffinity[k.trim()] = Math.min(100, v);
    });
  }
  if (Array.isArray(raw.activeQuests)) {
    raw.activeQuests.slice(0, 10).forEach((q) => {
      if (!q || typeof q !== "object" || typeof q.id !== "string" || !q.id.trim()) return;
      base.activeQuests.push({
        id: q.id.trim().slice(0, 48),
        kind: typeof q.kind === "string" ? q.kind.trim().slice(0, 24) : "submit_item",
        targetCount: Math.max(1, Math.min(99, Math.floor(Number(q.targetCount || 1)))),
        progress: Math.max(0, Math.min(99, Math.floor(Number(q.progress || 0)))),
        dayKey: typeof q.dayKey === "string" ? q.dayKey.trim().slice(0, 12) : base.dayKey
      });
    });
  }
  if (Array.isArray(raw.completedDailyIds)) {
    const seen = new Set();
    raw.completedDailyIds.slice(0, 20).forEach((id) => {
      if (typeof id !== "string" || !id.trim()) return;
      const k = id.trim().slice(0, 48);
      if (!seen.has(k)) { seen.add(k); base.completedDailyIds.push(k); }
    });
  }
  return base;
}

function sanitizeProfessions(raw) {
  const base = { learned: {}, primaryId: null, secondaryId: null, specializedId: null, specializedChangedAt: 0, starterProfessionId: "", starterClaimed: false, maxSlots: 2 };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const validIds = { alchemy: true, brewing: true, forging: true, talisman: true };
  if (raw.learned && typeof raw.learned === "object" && !Array.isArray(raw.learned)) {
    Object.keys(raw.learned).forEach((k) => {
      if (validIds[k] && raw.learned[k]) base.learned[k] = true;
    });
  }
  if (typeof raw.primaryId === "string" && validIds[raw.primaryId] && base.learned[raw.primaryId]) base.primaryId = raw.primaryId;
  if (typeof raw.secondaryId === "string" && validIds[raw.secondaryId] && base.learned[raw.secondaryId]) base.secondaryId = raw.secondaryId;
  if (typeof raw.specializedId === "string" && validIds[raw.specializedId] && base.learned[raw.specializedId]) base.specializedId = raw.specializedId;
  const scAt = Number(raw.specializedChangedAt || 0);
  base.specializedChangedAt = Number.isFinite(scAt) && scAt > 0 ? Math.floor(scAt) : 0;
  const spId = typeof raw.starterProfessionId === "string" ? raw.starterProfessionId.trim() : "";
  base.starterProfessionId = (spId === "none" || validIds[spId]) ? spId : "";
  base.starterClaimed = Boolean(raw.starterClaimed);
  base.maxSlots = Math.max(2, Math.min(4, Math.floor(Number(raw.maxSlots || 2))));
  return base;
}

function sanitizeBrewState(raw) {
  const base = { learned: false, level: 1, xp: 0, vatSlots: {}, discoveredBrews: {}, masteryByRecipe: {}, boostDailyUsed: 0, boostDayKey: "", vipOrderClaimedKey: "" };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  base.learned = Boolean(raw.learned);
  base.level = Math.max(1, Math.min(20, Math.floor(Number(raw.level || 1))));
  base.xp = Math.max(0, Math.min(9999999, Math.floor(Number(raw.xp || 0))));
  base.boostDailyUsed = Math.max(0, Math.min(50, Math.floor(Number(raw.boostDailyUsed || 0))));
  base.boostDayKey = typeof raw.boostDayKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.boostDayKey.trim()) ? raw.boostDayKey.trim() : "";
  base.vipOrderClaimedKey = typeof raw.vipOrderClaimedKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.vipOrderClaimedKey.trim()) ? raw.vipOrderClaimedKey.trim() : "";
  const validTiers = { "": true, pham: true, linh: true, chi: true, my: true, dia: true, huyen: true, hoang: true, thien: true, tien: true };
  const validCraftQ = { normal: true, good: true, perfect: true };
  if (raw.vatSlots && typeof raw.vatSlots === "object" && !Array.isArray(raw.vatSlots)) {
    Object.keys(raw.vatSlots).slice(0, 8).forEach((k) => {
      const idx = Math.floor(Number(k));
      if (!Number.isFinite(idx) || idx < 0 || idx > 5) return;
      const v = raw.vatSlots[k];
      if (!v || typeof v !== "object" || typeof v.recipeId !== "string" || !v.recipeId.trim()) return;
      const dct = typeof v.decayCheckedTier === "string" ? v.decayCheckedTier.trim() : "";
      const cq = typeof v.craftQuality === "string" && validCraftQ[v.craftQuality.trim()] ? v.craftQuality.trim() : null;
      const cScore = Number.isFinite(Number(v.craftScore)) ? Math.max(0, Math.min(100, Math.round(Number(v.craftScore)))) : 0;
      const cResist = Number.isFinite(Number(v.craftDiBienResist)) ? Math.max(0, Math.min(0.30, Number(v.craftDiBienResist))) : 0;
      base.vatSlots[String(idx)] = {
        recipeId: v.recipeId.trim().slice(0, 48),
        startedAt: Number.isFinite(Number(v.startedAt)) && Number(v.startedAt) > 0 ? Math.floor(Number(v.startedAt)) : 0,
        readyAt: Number.isFinite(Number(v.readyAt)) && Number(v.readyAt) > 0 ? Math.floor(Number(v.readyAt)) : 0,
        spoilAt: Number.isFinite(Number(v.spoilAt)) && Number(v.spoilAt) > 0 ? Math.floor(Number(v.spoilAt)) : 0,
        deepAging: Boolean(v.deepAging),
        boostedAt: Number.isFinite(Number(v.boostedAt)) && Number(v.boostedAt) > 0 ? Math.floor(Number(v.boostedAt)) : 0,
        boostCountToday: Math.max(0, Math.min(10, Math.floor(Number(v.boostCountToday || 0)))),
        bonusAgeMs: Number.isFinite(Number(v.bonusAgeMs)) && Number(v.bonusAgeMs) > 0 ? Math.min(168 * 3600 * 1000, Math.floor(Number(v.bonusAgeMs))) : 0,
        diBien: Boolean(v.diBien),
        decayCheckedTier: validTiers[dct] ? dct : "",
        craftQuality: cq,
        craftScore: cScore,
        craftDiBienResist: cResist
      };
    });
  }
  if (raw.discoveredBrews && typeof raw.discoveredBrews === "object" && !Array.isArray(raw.discoveredBrews)) {
    Object.keys(raw.discoveredBrews).slice(0, 32).forEach((k) => {
      if (typeof k === "string" && k.trim() && k.length <= 48 && raw.discoveredBrews[k]) {
        base.discoveredBrews[k.trim()] = true;
      }
    });
  }
  if (raw.masteryByRecipe && typeof raw.masteryByRecipe === "object" && !Array.isArray(raw.masteryByRecipe)) {
    Object.keys(raw.masteryByRecipe).slice(0, 32).forEach((k) => {
      if (typeof k === "string" && k.trim() && k.length <= 48) {
        const cnt = Math.floor(Number(raw.masteryByRecipe[k] || 0));
        if (Number.isFinite(cnt) && cnt > 0) {
          base.masteryByRecipe[k.trim()] = Math.min(999, cnt);
        }
      }
    });
  }
  return base;
}

function sanitizeBrewBatchMeta(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const validTiers = { pham: true, linh: true, chi: true, my: true, dia: true, huyen: true, hoang: true, thien: true, tien: true };
  Object.keys(raw).slice(0, 32).forEach((itemId) => {
    if (typeof itemId !== "string" || !itemId.trim() || itemId.length > 64) return;
    const arr = raw[itemId];
    if (!Array.isArray(arr) || !arr.length) return;
    const cleaned = [];
    for (let i = 0; i < arr.length; i++) {
      const rec = arr[i];
      if (!rec || typeof rec !== "object") continue;
      const t = typeof rec.t === "string" && validTiers[rec.t.trim()] ? rec.t.trim() : "pham";
      const p = Math.max(0, Math.min(3, Math.floor(Number(rec.p || 0))));
      const d = Boolean(rec.d);
      const ageH = Math.max(0, Math.min(168, Math.round(Number(rec.ageH || 0) * 10) / 10));
      cleaned.push({ t, p, d, ageH });
    }
    if (cleaned.length) out[itemId.trim()] = cleaned.slice(-20);
  });
  return out;
}

function sanitizeActiveDrinkBuff(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const expiresAt = Number(raw.expiresAt || 0);
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) return null;
  const did = typeof raw.id === "string" && raw.id.trim()
    ? raw.id.trim().slice(0, 48)
    : (typeof raw.drinkId === "string" ? raw.drinkId.trim().slice(0, 48) : "");
  return {
    id: did,
    drinkId: did,
    name: typeof raw.name === "string" ? raw.name.trim().slice(0, 64) : "Linh Tửu",
    atkPct: clamp(Number(raw.atkPct || 0), -0.5, 0.5),
    defPct: clamp(Number(raw.defPct || 0), -0.5, 0.5),
    dodgeBonusPct: clamp(Number(raw.dodgeBonusPct || 0), 0, 0.5),
    critBonusPct: clamp(Number(raw.critBonusPct || 0), 0, 0.5),
    moveSpeedPct: clamp(Number(raw.moveSpeedPct || 0), 0, 0.5),
    qiRatePct: clamp(Number(raw.qiRatePct || 0), 0, 0.5),
    sanitySavePct: clamp(Number(raw.sanitySavePct || 0), 0, 0.5),
    summary: typeof raw.summary === "string" ? raw.summary.trim().slice(0, 120) : "",
    expiresAt: Math.floor(expiresAt)
  };
}

function sanitizeDrunkState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { value: 0, level: 0, updatedAt: 0 };
  const lv = Math.max(0, Math.min(100, Math.round(Number(raw.value != null ? raw.value : raw.level || 0) * 10) / 10));
  return {
    value: lv,
    level: lv,
    updatedAt: Number.isFinite(Number(raw.updatedAt)) && Number(raw.updatedAt) > 0 ? Math.floor(Number(raw.updatedAt)) : 0
  };
}

function pruneHarvestedHerbs(rawMap, nowMs = Date.now()) {
  if (typeof HERB_SPAWN_SYSTEM !== "undefined" && typeof HERB_SPAWN_SYSTEM.pruneHarvestedHerbs === "function") {
    return HERB_SPAWN_SYSTEM.pruneHarvestedHerbs(rawMap, nowMs);
  }
  const out = {};
  if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const maxExp = Math.floor(now + HERB_HARVESTED_MAX_TTL_MS);
  let entries = [];
  Object.keys(rawMap).forEach((k) => {
    if (typeof k !== "string" || k.length === 0 || k.length > 96) return;
    const exp = Number(rawMap[k]);
    if (Number.isFinite(exp) && exp > now) {
      entries.push([k, Math.min(Math.floor(exp), maxExp)]);
    }
  });
  if (entries.length > HERB_HARVESTED_CAP) {
    entries.sort((a, b) => b[1] - a[1]);
    entries = entries.slice(0, HERB_HARVESTED_CAP);
  }
  entries.forEach(([k, v]) => { out[k] = v; });
  return out;
}

function sanitizeClearedChunksMap(rawCleared, nowMs = Date.now()) {
  if (typeof OUTER_RING_GEN !== "undefined" && typeof OUTER_RING_GEN.pruneClearedChunks === "function") {
    return OUTER_RING_GEN.pruneClearedChunks(rawCleared, nowMs);
  }
  const out = {};
  if (!rawCleared || typeof rawCleared !== "object" || Array.isArray(rawCleared)) return out;
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const maxExp = Math.floor(now + CLEARED_MAX_TTL_MS);
  const wildEntries = [];
  Object.keys(rawCleared).forEach((k) => {
    if (typeof k !== "string" || k.length === 0 || k.length > 64) return;
    const val = rawCleared[k];
    if (k.startsWith("domain_portal:") || k.startsWith("domain_coord:")) {
      if (val === true) {
        out[k] = true;
      } else {
        const exp = Number(val);
        if (Number.isFinite(exp) && exp > now) out[k] = Math.floor(exp);
      }
      return;
    }
    if (val === true) {
      wildEntries.push({ key: k, value: true, rank: 0 });
    } else {
      const exp = Number(val);
      if (Number.isFinite(exp) && exp > now) {
        const clampedExp = Math.min(Math.floor(exp), maxExp);
        wildEntries.push({ key: k, value: clampedExp, rank: clampedExp });
      }
    }
  });
  if (wildEntries.length > CLEARED_WILD_CAP) {
    wildEntries.sort((a, b) => (b.rank !== a.rank ? b.rank - a.rank : (a.key < b.key ? -1 : 1)));
    wildEntries.length = CLEARED_WILD_CAP;
  }
  wildEntries.forEach((it) => { out[it.key] = it.value; });
  return out;
}

const WILD_POIS_CAP = 169;

function getWildDecayCycle(state = gameState) {
  const st = state && typeof state === "object" ? state : null;
  let cycle = st && Number.isFinite(Number(st.wildDecayCycle))
    ? Math.max(0, Math.floor(Number(st.wildDecayCycle)))
    : 0;
  let hacTrieuActive = Boolean(st && st.hacTrieu && Number(st.hacTrieu.turnsLeft) > 0);
  try {
    if (typeof WORLD_DECAY !== "undefined" && WORLD_DECAY) {
      if (typeof WORLD_DECAY.getCycle === "function") {
        const extCycle = Math.floor(Number(WORLD_DECAY.getCycle()));
        if (Number.isFinite(extCycle) && extCycle >= 0) cycle = Math.max(cycle, extCycle);
      }
      const meta = typeof WORLD_DECAY.getMeta === "function" ? WORLD_DECAY.getMeta() : null;
      if (meta && Number.isFinite(Number(meta.deaths)) && Number(meta.deaths) > 0) {
        cycle = Math.max(cycle, Math.floor(Number(meta.deaths)));
      }
      if (typeof WORLD_DECAY.isHacTrieuActive === "function") {
        hacTrieuActive = Boolean(WORLD_DECAY.isHacTrieuActive(st));
      }
    }
  } catch (_) {}
  if (st) {
    if (hacTrieuActive && !st.wildHacTrieuActive) {
      cycle += 1;
      st.wildHacTrieuActive = true;
    } else if (!hacTrieuActive && st.wildHacTrieuActive) {
      st.wildHacTrieuActive = false;
    }
    st.wildDecayCycle = cycle;
  }
  return cycle;
}

function isWildLanternLit(state, coordKey, currentCycle) {
  if (!state || typeof state !== "object" || typeof coordKey !== "string") return false;
  const wp = state.wildPois;
  if (!wp || typeof wp !== "object" || Array.isArray(wp)) return false;
  const entry = wp[coordKey];
  if (!entry || typeof entry !== "object" || entry.litCycle == null || entry.litCycle === "") return false;
  const lit = Math.floor(Number(entry.litCycle));
  if (!Number.isFinite(lit) || lit < 0) return false;
  const cycle = Number.isFinite(Number(currentCycle)) ? Math.max(0, Math.floor(Number(currentCycle))) : getWildDecayCycle(state);
  return lit === cycle;
}

function sanitizeWildPoisMap(rawWildPois, currentCycle = 0) {
  const out = {};
  if (!rawWildPois || typeof rawWildPois !== "object" || Array.isArray(rawWildPois)) return out;
  const curCycle = Number.isFinite(Number(currentCycle)) ? Math.max(0, Math.floor(Number(currentCycle))) : 0;
  const entries = [];
  Object.keys(rawWildPois).forEach((k) => {
    if (typeof k !== "string") return;
    const key = k.trim();
    if (!key || key.length > 16 || !/^-?\d+,-?\d+$/.test(key)) return;
    const raw = rawWildPois[k];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
    const rec = {};
    if (raw.poiDone === true) rec.poiDone = true;
    if (raw.litCycle != null && raw.litCycle !== "" && Number.isFinite(Number(raw.litCycle))) {
      const lc = Math.floor(Number(raw.litCycle));
      if (lc >= 0) rec.litCycle = lc;
    }
    if (!rec.poiDone && rec.litCycle === undefined) return;
    const upd = Number(raw.updatedAt);
    rec.updatedAt = Number.isFinite(upd) && upd > 0 ? Math.floor(upd) : 0;
    const activeLit = rec.litCycle !== undefined && rec.litCycle === curCycle;
    entries.push({ key, rec, activeLit, updatedAt: rec.updatedAt });
  });
  if (entries.length > WILD_POIS_CAP) {
    entries.sort((a, b) => {
      const aDone = a.rec.poiDone === true;
      const bDone = b.rec.poiDone === true;
      if (aDone !== bDone) return aDone ? -1 : 1;
      if (a.activeLit !== b.activeLit) return a.activeLit ? -1 : 1;
      if (b.updatedAt !== a.updatedAt) return b.updatedAt - a.updatedAt;
      return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0);
    });
    entries.length = WILD_POIS_CAP;
  }
  entries.forEach((it) => { out[it.key] = it.rec; });
  return out;
}

function normalizeOuterRingState(state, parsed) {
  if (!state || typeof state !== "object") return state;
  const ringData = typeof OUTER_RING_DATA !== "undefined" ? OUTER_RING_DATA : null;
  const ringGen = typeof OUTER_RING_GEN !== "undefined" ? OUTER_RING_GEN : null;
  const radius = (ringData && ringData.RING_CONFIG && ringData.RING_CONFIG.radius) || 6;
  const parsedSeed = parsed && parsed.worldSeed != null ? Number(parsed.worldSeed) : NaN;
  const stateSeed = Number(state.worldSeed);
  const rawSeed = (Number.isFinite(parsedSeed) && parsedSeed >= 1) ? parsedSeed : stateSeed;
  if (Number.isFinite(rawSeed) && rawSeed >= 1) {
    state.worldSeed = Math.floor(rawSeed);
  } else {
    const src = (state.cloudMeta && state.cloudMeta.userId)
      || (typeof state.characterName === "string" && state.characterName.trim())
      || (state.cultivationEnergyAt ? String(state.cultivationEnergyAt) : "")
      || (state.staminaAt ? String(state.staminaAt) : "")
      || ("hvtd-seed-" + String(state.branchId || "luyen-khi") + "-" + Math.max(0, Math.floor(Number(state.realmIndex) || 0)));
    if (ringGen && typeof ringGen.deriveWorldSeed === "function") {
      state.worldSeed = ringGen.deriveWorldSeed(src);
    } else {
      let h = 2166136261 >>> 0;
      const s = String(src);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      state.worldSeed = (h % 2147483000) + 1;
    }
  }
  const rawPos = (parsed && parsed.outerPos && typeof parsed.outerPos === "object")
    ? parsed.outerPos
    : (state.outerPos && typeof state.outerPos === "object" ? state.outerPos : null);
  let cx = 0, cy = 0;
  if (rawPos && Number.isFinite(Number(rawPos.cx)) && Number.isFinite(Number(rawPos.cy))) {
    cx = clamp(Math.trunc(Number(rawPos.cx)), -radius, radius);
    cy = clamp(Math.trunc(Number(rawPos.cy)), -radius, radius);
  } else if (state.pixelMapSafeHub === false && state.pixelMapPos && typeof state.pixelMapPos.zoneId === "string" && ringData && typeof ringData.getLandmarkByZoneId === "function") {
    const lm = ringData.getLandmarkByZoneId(state.pixelMapPos.zoneId);
    if (lm) { cx = lm.cx; cy = lm.cy; }
  }
  state.outerPos = { cx, cy };

  const discSet = new Set(["0,0", cx + "," + cy]);
  const rawDisc = Array.isArray(parsed && parsed.discoveredCoords)
    ? parsed.discoveredCoords
    : (Array.isArray(state.discoveredCoords) ? state.discoveredCoords : []);
  for (let i = 0; i < rawDisc.length; i++) {
    const k = rawDisc[i];
    if (typeof k === "string" && /^-?\d+,-?\d+$/.test(k.trim())) {
      const parts = k.trim().split(",");
      const dx = Math.trunc(Number(parts[0])), dy = Math.trunc(Number(parts[1]));
      if (Math.abs(dx) <= radius && Math.abs(dy) <= radius) discSet.add(dx + "," + dy);
    }
  }
  // Ánh xạ tọa độ Điểm Mốc tương ứng với các zoneId cũ người chơi đã từng tới
  if (ringData && typeof ringData.getLandmarkByZoneId === "function") {
    const legacyZones = [];
    if (state.zoneStates && typeof state.zoneStates === "object") {
      Object.keys(state.zoneStates).forEach((zid) => legacyZones.push(zid));
    }
    if (state.pixelMapPos && typeof state.pixelMapPos.zoneId === "string") {
      legacyZones.push(state.pixelMapPos.zoneId);
    }
    for (let i = 0; i < legacyZones.length; i++) {
      const lm = ringData.getLandmarkByZoneId(legacyZones[i]);
      if (lm) discSet.add(lm.cx + "," + lm.cy);
    }
  }
  state.discoveredCoords = Array.from(discSet);

  const rawCleared = (parsed && parsed.clearedChunks && typeof parsed.clearedChunks === "object" && !Array.isArray(parsed.clearedChunks))
    ? parsed.clearedChunks
    : (state.clearedChunks && typeof state.clearedChunks === "object" && !Array.isArray(state.clearedChunks) ? state.clearedChunks : {});
  state.clearedChunks = sanitizeClearedChunksMap(rawCleared, Date.now());
  const rawHarvested = (parsed && parsed.herbNodesHarvested && typeof parsed.herbNodesHarvested === "object" && !Array.isArray(parsed.herbNodesHarvested))
    ? parsed.herbNodesHarvested
    : (state.herbNodesHarvested && typeof state.herbNodesHarvested === "object" && !Array.isArray(state.herbNodesHarvested) ? state.herbNodesHarvested : {});
  state.herbNodesHarvested = pruneHarvestedHerbs(rawHarvested, Date.now());
  state.alchemyMeta = sanitizeAlchemyMeta(parsed && parsed.alchemyMeta ? parsed.alchemyMeta : state.alchemyMeta);
  state.pillBatchMeta = sanitizePillBatchMeta(parsed && parsed.pillBatchMeta ? parsed.pillBatchMeta : state.pillBatchMeta);
  state.stealthPillUntil = Number.isFinite(Number(parsed && parsed.stealthPillUntil != null ? parsed.stealthPillUntil : state.stealthPillUntil))
    ? Math.max(0, Math.floor(Number(parsed && parsed.stealthPillUntil != null ? parsed.stealthPillUntil : state.stealthPillUntil)))
    : 0;
  state.activeSubZoneId = sanitizeActiveSubZoneId(parsed && parsed.activeSubZoneId != null ? parsed.activeSubZoneId : state.activeSubZoneId, state);
  state.townState = sanitizeTownState(parsed && parsed.townState ? parsed.townState : state.townState);
  state.professions = sanitizeProfessions(parsed && parsed.professions ? parsed.professions : state.professions);
  state.brewState = sanitizeBrewState(parsed && parsed.brewState ? parsed.brewState : state.brewState);
  state.brewBatchMeta = sanitizeBrewBatchMeta(parsed && parsed.brewBatchMeta ? parsed.brewBatchMeta : state.brewBatchMeta);
  state.activeDrinkBuff = sanitizeActiveDrinkBuff(parsed && parsed.activeDrinkBuff != null ? parsed.activeDrinkBuff : state.activeDrinkBuff);
  state.drunkState = sanitizeDrunkState(parsed && parsed.drunkState ? parsed.drunkState : state.drunkState);
  const rawKnown = (parsed && parsed.knownRules && typeof parsed.knownRules === "object" && !Array.isArray(parsed.knownRules))
    ? parsed.knownRules
    : (state.knownRules && typeof state.knownRules === "object" && !Array.isArray(state.knownRules) ? state.knownRules : {});
  const validRuleIds = (typeof LINH_DI_DATA !== "undefined" && LINH_DI_DATA && LINH_DI_DATA.LINH_DI_BY_ID)
    ? LINH_DI_DATA.LINH_DI_BY_ID
    : { "quy-nhan": true, "quy-go-cua": true, "vo-dau-quy-anh": true };
  const cleanedRules = {};
  Object.keys(rawKnown).forEach((k) => {
    if (typeof k !== "string" || !k.trim() || k.length > 64) return;
    const key = k.trim();
    if (!Object.prototype.hasOwnProperty.call(validRuleIds, key)) return;
    const v = rawKnown[k];
    if (Array.isArray(v)) {
      cleanedRules[key] = Math.max(0, Math.min(10, v.length));
    } else if (Number.isFinite(Number(v))) {
      cleanedRules[key] = Math.max(0, Math.min(10, Math.floor(Number(v))));
    }
  });
  state.knownRules = cleanedRules;

  const rawTier = parsed && parsed.ghostDomainTier != null ? parsed.ghostDomainTier : state.ghostDomainTier;
  state.ghostDomainTier = Math.floor(safeStateNum(rawTier, 0, 0, 9));

  const validDomains = (typeof DOMAIN_MAP_DATA !== "undefined" && DOMAIN_MAP_DATA && DOMAIN_MAP_DATA.SPECIAL_DOMAIN_MAPS)
    ? DOMAIN_MAP_DATA.SPECIAL_DOMAIN_MAPS
    : { "bach-cot-thu": true, "truong-hoc-so-3": true, "trung-tam-thuong-mai": true };
  const rawDom = (parsed && parsed.activeDomain && typeof parsed.activeDomain === "object" && !Array.isArray(parsed.activeDomain))
    ? parsed.activeDomain
    : (state.activeDomain && typeof state.activeDomain === "object" && !Array.isArray(state.activeDomain) ? state.activeDomain : null);
  if (rawDom && typeof rawDom.domainId === "string" && Object.prototype.hasOwnProperty.call(validDomains, rawDom.domainId.trim())) {
    const rc = rawDom.returnCoord && typeof rawDom.returnCoord === "object" ? rawDom.returnCoord : null;
    if (rc && Number.isFinite(Number(rc.cx)) && Number.isFinite(Number(rc.cy))) {
      state.activeDomain = {
        domainId: rawDom.domainId.trim(),
        returnCoord: {
          cx: clamp(Math.trunc(Number(rc.cx)), -radius, radius),
          cy: clamp(Math.trunc(Number(rc.cy)), -radius, radius)
        },
        enteredAt: Number.isFinite(Number(rawDom.enteredAt)) && Number(rawDom.enteredAt) > 0
          ? Math.floor(Number(rawDom.enteredAt))
          : Date.now()
      };
    } else {
      state.activeDomain = null;
    }
  } else {
    state.activeDomain = null;
  }

  const rawClues = (parsed && parsed.domainCluesSeen && typeof parsed.domainCluesSeen === "object" && !Array.isArray(parsed.domainCluesSeen))
    ? parsed.domainCluesSeen
    : (state.domainCluesSeen && typeof state.domainCluesSeen === "object" && !Array.isArray(state.domainCluesSeen) ? state.domainCluesSeen : {});
  const cleanedClues = {};
  Object.keys(rawClues).forEach((dk) => {
    if (typeof dk !== "string" || !Object.prototype.hasOwnProperty.call(validDomains, dk.trim())) return;
    const arr = Array.isArray(rawClues[dk]) ? rawClues[dk] : [];
    const seen = Array.from(new Set(arr.filter((cid) => typeof cid === "string" && cid.trim()).map((cid) => cid.trim().slice(0, 64))));
    if (seen.length) cleanedClues[dk.trim()] = seen;
  });
  state.domainCluesSeen = cleanedClues;

  const rawWildCycle = parsed && parsed.wildDecayCycle != null ? parsed.wildDecayCycle : state.wildDecayCycle;
  state.wildDecayCycle = Math.floor(safeStateNum(rawWildCycle, 0, 0, 999999));
  state.wildHacTrieuActive = Boolean((parsed && parsed.wildHacTrieuActive === true) || state.wildHacTrieuActive === true);
  const curWildCycle = getWildDecayCycle(state);
  const rawWildPois = (parsed && parsed.wildPois && typeof parsed.wildPois === "object" && !Array.isArray(parsed.wildPois))
    ? parsed.wildPois
    : (state.wildPois && typeof state.wildPois === "object" && !Array.isArray(state.wildPois) ? state.wildPois : {});
  state.wildPois = sanitizeWildPoisMap(rawWildPois, curWildCycle);
  return state;
}

function computeBasicAttackPower(state, opts) {
  const o = opts && typeof opts === "object" ? opts : null;
  const useSoft = !(o && o.raw === true);
  const str = o && Number.isFinite(Number(o.sucManh))
    ? Number(o.sucManh)
    : (typeof getEffectiveAttr === "function" ? getEffectiveAttr("sucManh", state) : Number(state?.attrs?.sucManh || 0));
  const body = o && Number.isFinite(Number(o.canCot))
    ? Number(o.canCot)
    : (typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", state) : Number(state?.attrs?.canCot || 0));
  const sStr = useSoft && typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(str) : str;
  const sBody = useSoft && typeof getSoftScaledAttr === "function" ? getSoftScaledAttr(body) : body;
  return Math.max(1, 14 + Math.round(sStr * 0.75 + sBody * 0.35));
}

function applySafeStateFallbacks(state) {
  if (!state || typeof state !== "object") return state;
  if (typeof WEATHER_SYSTEM !== "undefined" && typeof WEATHER_SYSTEM.normalize === "function") {
    WEATHER_SYSTEM.normalize(state);
  } else if (!state.weather || typeof state.weather !== "object") {
    state.weather = { id: "am-tram", turnsLeft: 7, changedAt: Date.now(), forcedByItem: false };
  }
  state.organDamage = typeof sanitizeOrganDamage === "function"
    ? sanitizeOrganDamage(state.organDamage)
    : (state.organDamage && typeof state.organDamage === "object" && !Array.isArray(state.organDamage)
      ? state.organDamage
      : { tam: 0, can: 0, ty: 0, phe: 0, than: 0 });
  state.organCollapsedFlags = state.organCollapsedFlags && typeof state.organCollapsedFlags === "object" && !Array.isArray(state.organCollapsedFlags)
    ? state.organCollapsedFlags
    : {};
  state.nguQuy = typeof sanitizeNguQuy === "function"
    ? sanitizeNguQuy(state.nguQuy)
    : (Array.isArray(state.nguQuy) ? state.nguQuy : []);
  if (typeof LINH_DIEN_ENGINE !== "undefined" && typeof LINH_DIEN_ENGINE.normalizeLinhDienState === "function") {
    state.linhDien = LINH_DIEN_ENGINE.normalizeLinhDienState(state.linhDien);
  }
  const rawSparCd = Number(state.sparringSanityCooldownUntil);
  state.sparringSanityCooldownUntil = Number.isFinite(rawSparCd) && rawSparCd > 0 ? Math.floor(rawSparCd) : 0;
  const rawShrine = state.pendingShrineAmbush;
  state.pendingShrineAmbush = rawShrine && typeof rawShrine === "object" && !Array.isArray(rawShrine) && typeof rawShrine.coordKey === "string" && /^-?\d+,-?\d+$/.test(rawShrine.coordKey.trim())
    ? {
        id: typeof rawShrine.id === "string" && rawShrine.id.trim() ? rawShrine.id.trim().slice(0, 96) : `wild_shrine_mob:${rawShrine.coordKey.trim()}`,
        name: typeof rawShrine.name === "string" && rawShrine.name.trim() ? rawShrine.name.trim().slice(0, 64) : "Oán Thi Miếu Hoang",
        coordKey: rawShrine.coordKey.trim(),
        tierMod: clamp(Number(rawShrine.tierMod) || 1, 0.8, 1.6),
        createdAt: Number.isFinite(Number(rawShrine.createdAt)) && Number(rawShrine.createdAt) > 0 ? Math.floor(Number(rawShrine.createdAt)) : Date.now()
      }
    : null;
  normalizeOuterRingState(state, null);
  if (typeof clampLegacyBreakthrough === "function") {
    clampLegacyBreakthrough(state);
  }
  return state;
}

function sanitizeLoadedState(parsed) {
  const base = createInitialState();
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return applySafeStateFallbacks(base);
  }

  const merged = {
    ...base,
    ...parsed,
    attrs: {
      ...base.attrs,
      ...(parsed.attrs && typeof parsed.attrs === "object" ? parsed.attrs : {})
    },
    allocatedAttrs: {
      ...base.allocatedAttrs,
      ...(parsed.allocatedAttrs && typeof parsed.allocatedAttrs === "object" ? parsed.allocatedAttrs : {})
    },
    equipped: {
      ...base.equipped,
      ...(parsed.equipped && typeof parsed.equipped === "object" ? parsed.equipped : {})
    },
    zoneStates: parsed.zoneStates && typeof parsed.zoneStates === "object" ? parsed.zoneStates : {},
    inventory: Array.isArray(parsed.inventory)
      ? parsed.inventory.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim())
      : [],
    lockedButtonIds: Array.isArray(parsed.lockedButtonIds) ? parsed.lockedButtonIds : [],
    logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs.slice(0, 80) : base.logs
  };
  delete merged._pendingWildMobClear;
  if (merged.activeScenario && typeof merged.activeScenario === "object") {
    delete merged.activeScenario._fxPending;
  }

  merged.statReqExemptItems = Array.isArray(parsed.statReqExemptItems)
    ? parsed.statReqExemptItems.filter((id) => typeof id === "string")
    : Object.values(merged.equipped).filter(Boolean);

  merged.kiemKhi = clamp(Math.floor(Number(merged.kiemKhi) || 0), 0, 100);
  merged.chanKhiMaxBonus = Math.max(0, Math.floor(Number(merged.chanKhiMaxBonus) || 0));
  const chanKhiCap = 100 + merged.chanKhiMaxBonus;
  merged.chanKhi = clamp(Math.floor(Number(merged.chanKhi) || 0), 0, chanKhiCap);
  merged.minhHon = clamp(Math.floor(Number(merged.minhHon) || 0), 0, 100);
  merged.huyetKhi = clamp(Math.floor(Number(merged.huyetKhi) || 0), 0, 100);
  merged.kimThanTurns = clamp(Math.floor(Number(merged.kimThanTurns) || 0), 0, 2);
  merged.kimThanReduction = clamp(Number(merged.kimThanReduction) || 0, 0, 0.35);
  if (!Array.isArray(merged.thangCapSeen)) merged.thangCapSeen = [];
  if (!Array.isArray(merged.thongHuyetDone)) merged.thongHuyetDone = [];
  if (typeof WEATHER_SYSTEM !== "undefined" && typeof WEATHER_SYSTEM.normalize === "function") {
    WEATHER_SYSTEM.normalize(merged);
  } else if (!merged.weather || typeof merged.weather !== "object") {
    merged.weather = { id: "am-tram", turnsLeft: 7, changedAt: Date.now(), forcedByItem: false };
  }
  merged.loiMinigameCooldown = Math.max(0, Math.floor(Number(merged.loiMinigameCooldown) || 0));
  merged.quickSlots = Array.isArray(parsed.quickSlots) ? [0, 1, 2].map((i) => typeof parsed.quickSlots[i] === "string" ? parsed.quickSlots[i] : null) : [null, null, null];
  if (![null, "default", "nhan-dao", "dia-dao", "thien-dao", "quy-di", "me-vong"].includes(merged.kimDanGrade)) {
    merged.kimDanGrade = null;
  }
  if (![null, "pending", "continue", "absorb"].includes(merged.nguyenAnhChoice)) {
    merged.nguyenAnhChoice = null;
  }
  const dangGiaiCount = Number(merged.dangGiaiCount);
  const activeUntil = Number(merged.dangGiaiActiveUntil);
  const cooldownUntil = Number(merged.dangGiaiCooldownUntil);
  merged.dangGiaiCount = Number.isFinite(dangGiaiCount) ? Math.max(0, Math.floor(dangGiaiCount)) : 0;
  merged.dangGiaiFreeNext = merged.dangGiaiFreeNext === true;
  merged.dangGiaiActiveUntil = Number.isFinite(activeUntil) ? Math.max(0, activeUntil) : 0;
  merged.dangGiaiCooldownUntil = Number.isFinite(cooldownUntil) ? Math.max(0, cooldownUntil) : 0;
  merged.hienTeStance = [0, DAOGUI_CONFIG.altarOffering.five.tier, DAOGUI_CONFIG.altarOffering.fifteen.tier, "triNhuan"].includes(merged.hienTeStance) ? merged.hienTeStance : 0;
  merged.maskShards = clamp(Math.floor(Number(merged.maskShards) || 0), 0, DAOGUI_CONFIG.shards.required - 1);
  const maskTickAt = Number(merged.maskTickAt);
  merged.maskTickAt = Number.isFinite(maskTickAt) ? Math.max(0, maskTickAt) : 0;
  merged.maskDamageReady = merged.maskDamageReady === true;
  const penalty = merged.xuongSongPenalty;
  merged.xuongSongPenalty = penalty && typeof penalty === "object"
    ? {
        hpPct: clamp(Number(penalty.hpPct) || 0, 0, 1),
        msPct: clamp(Number(penalty.msPct) || 0, 0, 1)
      }
    : null;

  if (Number(parsed.cultivationVersion || 1) < 2) {
    const previousIndex = clamp(Math.floor(Number(merged.realmIndex) || 0), 0, 26);
    merged.realmIndex = Math.floor(previousIndex / 3) * 9 + (previousIndex % 3) * 3;
    merged.cultivationVersion = 2;
  }
  merged.realmIndex = clamp(Math.floor(Number(merged.realmIndex) || 0), 0, 80);
  const _pmp = merged.pixelMapPos;
  merged.pixelMapPos = _pmp && typeof _pmp === "object" && !Array.isArray(_pmp) && typeof _pmp.zoneId === "string" && _pmp.zoneId.trim() && typeof _pmp.x === "number" && Number.isFinite(_pmp.x) && typeof _pmp.y === "number" && Number.isFinite(_pmp.y)
    ? { zoneId: _pmp.zoneId.trim(), x: Math.max(0, Math.round(_pmp.x)), y: Math.max(0, Math.round(_pmp.y)), facing: ["up","down","left","right"].includes(_pmp.facing) ? _pmp.facing : "up", ...(Number.isFinite(Number(_pmp.layoutVersion)) ? { layoutVersion: Math.max(1, Math.floor(Number(_pmp.layoutVersion))) } : {}) }
    : null;
  const _safeHubId = (typeof PIXEL_MAP_DATA !== "undefined" && PIXEL_MAP_DATA.SAFE_HUB_ID) || "hanh-tran-bien-gioi";
  merged.pixelMapSafeHub = typeof parsed.pixelMapSafeHub === "boolean"
    ? parsed.pixelMapSafeHub
    : (!merged.pixelMapPos || merged.pixelMapPos.zoneId === _safeHubId);
  normalizeOuterRingState(merged, parsed);
  if (
    merged.nguyenAnhChoice == null &&
    merged.branchId === "luyen-khi" &&
    Math.floor(merged.realmIndex / 9) + 1 >= 5
  ) {
    merged.nguyenAnhChoice = "continue";
  }
  merged.freeAttrPoints = Math.max(0, Math.floor(Number(merged.freeAttrPoints) || 0));
  const attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
  Object.keys(base.attrs).forEach((key) => {
    const attrValue = Number(merged.attrs[key]);
    const allocatedValue = Number(merged.allocatedAttrs[key]);
    merged.attrs[key] = clamp(Number.isFinite(attrValue) ? attrValue : base.attrs[key], 0, attrCap);
    merged.allocatedAttrs[key] = Math.max(0, Math.floor(Number.isFinite(allocatedValue) ? allocatedValue : 0));
  });

  if (typeof clampLegacyBreakthrough === "function") {
    clampLegacyBreakthrough(merged);
  }

  merged.ghostTaint = safeStateNum(merged.ghostTaint, 0, 0, 100);
  merged.mutTaint = safeStateNum(merged.mutTaint, 0, 0, 100);
  merged.maxHp = safeStateNum(merged.maxHp, 100, 50, 1e9);
  merged.dangGiaiShield = clamp(Number(merged.dangGiaiShield) || 0, 0, Number(merged.maxHp || 100) * DAOGUI_CONFIG.dangGiai.shieldMaxHpPct);
  merged.hp = safeStateNum(merged.hp, merged.maxHp, 0, merged.maxHp);
  merged.maxSanity = safeStateNum(merged.maxSanity, 100, 50, 1e9);
  merged.sanity = safeStateNum(merged.sanity, merged.maxSanity, 0, merged.maxSanity);
  merged.branchMaxCore = safeStateNum(merged.branchMaxCore, 80, 10, 1e9);
  merged.branchCore = safeStateNum(merged.branchCore, merged.branchMaxCore, 0, merged.branchMaxCore);
  merged.xp = safeStateNum(merged.xp, 0, 0, 1e12);
  merged.organDamage = typeof sanitizeOrganDamage === "function"
    ? sanitizeOrganDamage(merged.organDamage)
    : (merged.organDamage && typeof merged.organDamage === "object" && !Array.isArray(merged.organDamage)
      ? merged.organDamage
      : { tam: 0, can: 0, ty: 0, phe: 0, than: 0 });
  merged.organCollapsedFlags = merged.organCollapsedFlags && typeof merged.organCollapsedFlags === "object" ? merged.organCollapsedFlags : {};
  if (typeof LINH_DI_DATA !== "undefined" && typeof LINH_DI_DATA.registerIntoNguQuyPool === "function") {
    LINH_DI_DATA.registerIntoNguQuyPool();
  }
  merged.nguQuy = typeof sanitizeNguQuy === "function" ? sanitizeNguQuy(merged.nguQuy) : (Array.isArray(merged.nguQuy) ? merged.nguQuy : []);
  merged.equippedTitle = typeof parsed.equippedTitle === "string" && parsed.equippedTitle.trim()
    ? parsed.equippedTitle.trim()
    : null;
  normalizeHudState(merged, parsed);
  merged.unlockedTitles = Array.isArray(parsed.unlockedTitles)
    ? Array.from(new Set(parsed.unlockedTitles.filter((id) => typeof id === "string" && id.trim())))
    : [];
  const cm = parsed.cloudMeta && typeof parsed.cloudMeta === "object" ? parsed.cloudMeta : {};
  merged.cloudMeta = {
    revision: Math.max(0, Math.floor(Number(cm.revision) || 0)),
    lastSyncAt: Math.max(0, Number(cm.lastSyncAt) || 0),
    userId: typeof cm.userId === "string" && cm.userId ? cm.userId : null,
    daoHao: typeof cm.daoHao === "string" ? cm.daoHao.trim().slice(0, 28) : ""
  };

  merged.linhThach = Math.max(0, Math.floor(Number(merged.linhThach) || 0));
  merged.manuals = Array.isArray(parsed.manuals)
    ? Array.from(new Set(parsed.manuals.filter((id) => typeof id === "string" && id.trim())))
    : [];
  const eqMan = parsed.equippedManuals && typeof parsed.equippedManuals === "object" ? parsed.equippedManuals : {};
  merged.equippedManuals = {
    chuTu: typeof eqMan.chuTu === "string" && merged.manuals.includes(eqMan.chuTu) ? eqMan.chuTu : null,
    khongHoa: typeof eqMan.khongHoa === "string" && merged.manuals.includes(eqMan.khongHoa) ? eqMan.khongHoa : null,
    phuTro: typeof eqMan.phuTro === "string" && merged.manuals.includes(eqMan.phuTro) ? eqMan.phuTro : null
  };
  merged.manualFragments = Math.max(0, Math.floor(Number(parsed.manualFragments) || 0));
  merged.equippedFurnace = typeof parsed.equippedFurnace === "string" && parsed.equippedFurnace.trim()
    ? parsed.equippedFurnace.trim()
    : null;
  merged.furnaceDropCounts = parsed.furnaceDropCounts && typeof parsed.furnaceDropCounts === "object" ? parsed.furnaceDropCounts : {};
  const alch = parsed.alchemyStats && typeof parsed.alchemyStats === "object" ? parsed.alchemyStats : {};
  merged.alchemyStats = {
    craftedCount: Math.max(0, Math.floor(Number(alch.craftedCount) || 0)),
    successCount: Math.max(0, Math.floor(Number(alch.successCount) || 0)),
    explodeCount: Math.max(0, Math.floor(Number(alch.explodeCount) || 0)),
    highGradeCount: Math.max(0, Math.floor(Number(alch.highGradeCount) || 0)),
    level: clamp(Math.floor(Number(alch.level) || 1), 1, 10),
    exp: Math.max(0, Math.floor(Number(alch.exp) || 0))
  };
  const gRaw = parsed.garden && typeof parsed.garden === "object" ? parsed.garden : {};
  const gPlots = [0, 1, 2, 3, 4, 5].map((i) => {
    const p = Array.isArray(gRaw.plots) ? gRaw.plots[i] : null;
    if (p && typeof p === "object" && typeof p.seedId === "string" && p.seedId) {
      const mt = Math.max(1, Math.floor(Number(p.maxTurns) || 4));
      return {
        seedId: p.seedId,
        progress: clamp(Math.floor(Number(p.progress) || 0), 0, mt),
        maxTurns: mt,
        nurtured: Boolean(p.nurtured)
      };
    }
    return null;
  });
  merged.garden = {
    unlockedPlots: clamp(Math.floor(Number(gRaw.unlockedPlots) || 3), 3, 6),
    soilLevel: clamp(Math.floor(Number(gRaw.soilLevel) || 1), 1, 5),
    plots: gPlots,
    harvestedTotal: Math.max(0, Math.floor(Number(gRaw.harvestedTotal) || 0)),
    mutatedTotal: Math.max(0, Math.floor(Number(gRaw.mutatedTotal) || 0))
  };

  if (typeof LINH_DIEN_ENGINE !== "undefined" && typeof LINH_DIEN_ENGINE.normalizeLinhDienState === "function") {
    merged.linhDien = LINH_DIEN_ENGINE.normalizeLinhDienState(parsed.linhDien);
  } else {
    const ldRaw = parsed.linhDien && typeof parsed.linhDien === "object" ? parsed.linhDien : {};
    const ldSrc = Array.isArray(ldRaw.plots) ? ldRaw.plots : [];
    const ldValidStates = { empty: 1, growing: 1, ready: 1, mutated: 1, withered: 1 };
    const ldPlots = [0, 1, 2, 3, 4, 5].map((i) => {
      const sp = ldSrc[i];
      const unlocked = i < 3 ? true : Boolean(sp && sp.unlocked);
      if (!sp || typeof sp !== "object") {
        return { unlocked, seedId: null, plantedAt: 0, lastCalcAt: 0, elapsedMs: 0, targetMs: 0, wateredUntil: 0, dryMs: 0, mutChecked: false, state: "empty" };
      }
      const seedId = typeof sp.seedId === "string" && sp.seedId.trim() ? sp.seedId.trim() : null;
      let stName = typeof sp.state === "string" && ldValidStates[sp.state] ? sp.state : "empty";
      if (!unlocked || !seedId) stName = "empty";
      const targetMs = stName === "empty" ? 0 : clamp(Math.floor(Number(sp.targetMs) || 900000), 1000, 126000000);
      return {
        unlocked,
        seedId: stName === "empty" ? null : seedId,
        plantedAt: stName === "empty" ? 0 : Math.max(0, Math.floor(Number(sp.plantedAt) || 0)),
        lastCalcAt: stName === "empty" ? 0 : Math.max(0, Math.floor(Number(sp.lastCalcAt) || 0)),
        elapsedMs: stName === "empty" ? 0 : clamp(Number(sp.elapsedMs) || 0, 0, targetMs),
        targetMs,
        wateredUntil: stName === "empty" ? 0 : Math.max(0, Math.floor(Number(sp.wateredUntil) || 0)),
        dryMs: stName === "empty" ? 0 : Math.max(0, Number(sp.dryMs) || 0),
        mutChecked: stName === "empty" ? false : Boolean(sp.mutChecked),
        state: stName
      };
    });
    merged.linhDien = {
      level: Math.max(1, Math.floor(Number(ldRaw.level) || 1)),
      lastClockMs: Math.max(0, Math.floor(Number(ldRaw.lastClockMs) || 0)),
      serverNowOffset: Math.floor(Number(ldRaw.serverNowOffset) || 0),
      plots: ldPlots
    };
  }

  // v3.1.0: Chuẩn hóa dữ liệu Dị Hỏa & Hỏa Chủng (fallback mặc định cho save cũ)
  merged.flames = Array.isArray(parsed.flames)
    ? Array.from(new Set(parsed.flames.filter((id) => typeof id === "string" && id.trim())))
    : [];
  merged.activeFlame =
    typeof parsed.activeFlame === "string" && merged.flames.includes(parsed.activeFlame)
      ? parsed.activeFlame
      : null;
  const rawMarks = parsed.pillFlameMarks && typeof parsed.pillFlameMarks === "object" ? parsed.pillFlameMarks : {};
  const cleanMarks = {};
  Object.keys(rawMarks).forEach((pillId) => {
    if (!pillId || !Array.isArray(rawMarks[pillId])) return;
    const entries = rawMarks[pillId]
      .filter((m) => m && typeof m === "object")
      .map((m) => ({
        flameId: typeof m.flameId === "string" ? m.flameId : "",
        flameName: typeof m.flameName === "string" ? m.flameName : "Dị Hỏa",
        ghost: Math.max(0, Math.floor(Number(m.ghost) || 0)),
        mut: Math.max(0, Math.floor(Number(m.mut) || 0))
      }))
      .filter((m) => m.ghost > 0 || m.mut > 0);
    if (entries.length) cleanMarks[pillId] = entries;
  });
  merged.pillFlameMarks = cleanMarks;
  const rawEnc = parsed.pendingFlameEncounter && typeof parsed.pendingFlameEncounter === "object"
    ? parsed.pendingFlameEncounter
    : null;
  merged.pendingFlameEncounter =
    rawEnc && typeof rawEnc.flameId === "string" && rawEnc.flameId.trim() && !merged.flames.includes(rawEnc.flameId)
      ? {
          flameId: rawEnc.flameId.trim(),
          source: typeof rawEnc.source === "string" ? rawEnc.source : "Kỳ Ngộ Dị Hỏa"
        }
      : null;

  // v3.1.1: Chuẩn hóa dữ liệu 160 Tâm Pháp & Thông Thạo (fallback mặc định cho save cũ, giữ nguyên manuals/equippedManuals)
  const mindCat = typeof MIND_METHODS_CATALOG !== "undefined" ? MIND_METHODS_CATALOG : null;
  const isValidMindId = (id) => typeof id === "string" && id.trim() && (!mindCat || Boolean(mindCat.getById(id)));
  merged.mindMethods = Array.isArray(parsed.mindMethods)
    ? Array.from(new Set(parsed.mindMethods.filter(isValidMindId)))
    : [];
  merged.activeMindMethod =
    typeof parsed.activeMindMethod === "string" && merged.mindMethods.includes(parsed.activeMindMethod)
      ? parsed.activeMindMethod
      : null;
  const rawMindMastery = parsed.mindMethodMastery && typeof parsed.mindMethodMastery === "object"
    ? parsed.mindMethodMastery
    : {};
  const cleanMindMastery = {};
  Object.keys(rawMindMastery).forEach((id) => {
    if (!isValidMindId(id)) return;
    const cap = mindCat ? mindCat.getById(id).cap : 9999;
    const val = Math.max(0, Math.min(cap, Math.floor(Number(rawMindMastery[id]) || 0)));
    if (val > 0 || merged.mindMethods.includes(id)) cleanMindMastery[id] = val;
  });
  merged.mindMethodMastery = cleanMindMastery;
  const rawMindInherited = parsed.mindMethodInherited && typeof parsed.mindMethodInherited === "object"
    ? parsed.mindMethodInherited
    : {};
  const cleanMindInherited = {};
  Object.keys(rawMindInherited).forEach((id) => {
    if (isValidMindId(id) && rawMindInherited[id]) cleanMindInherited[id] = true;
  });
  merged.mindMethodInherited = cleanMindInherited;
  const rawMindTick = Number(parsed.mindMethodLastTick);
  merged.mindMethodLastTick = Number.isFinite(rawMindTick) && rawMindTick >= 0 ? Math.floor(rawMindTick) : 0;
  const rawMindFrags = parsed.mindMethodFragments && typeof parsed.mindMethodFragments === "object"
    ? parsed.mindMethodFragments
    : {};
  const cleanMindFrags = {};
  Object.keys(rawMindFrags).forEach((k) => {
    const rank = Math.floor(Number(k));
    const cnt = Math.max(0, Math.floor(Number(rawMindFrags[k]) || 0));
    if (rank >= 1 && rank <= 10 && cnt > 0) cleanMindFrags[String(rank)] = cnt;
  });
  merged.mindMethodFragments = cleanMindFrags;
  const rawMindItems = parsed.mindMethodItems && typeof parsed.mindMethodItems === "object"
    ? parsed.mindMethodItems
    : {};
  const cleanMindItems = {};
  Object.keys(rawMindItems).forEach((id) => {
    if (!isValidMindId(id)) return;
    const cnt = Math.max(0, Math.floor(Number(rawMindItems[id]) || 0));
    if (cnt > 0) cleanMindItems[id] = cnt;
  });
  merged.mindMethodItems = cleanMindItems;

  // v3.1.3: Chuẩn hóa dữ liệu Độ Khó 5 trụ cột & Buff Đan (fallback mặc định cho save cũ, giữ revision sync)
  const diffCfg = typeof DIFFICULTY_CONFIG !== "undefined" ? DIFFICULTY_CONFIG : null;
  const validDiffModes = diffCfg ? Object.keys(diffCfg.PRESETS) : ["normal", "hell", "abyss"];
  merged.difficultyMode = validDiffModes.includes(parsed.difficultyMode)
    ? parsed.difficultyMode
    : (diffCfg?.ACTIVE_DIFFICULTY || "hell");
  const rawInj = Number(parsed.injuryUntil);
  merged.injuryUntil = Number.isFinite(rawInj) && rawInj > 0 ? Math.floor(rawInj) : 0;
  merged.pillToxicity = clamp(Math.round((Number(parsed.pillToxicity) || 0) * 10) / 10, 0, 120);
  const rawToxTick = Number(parsed.toxicityLastTick);
  merged.toxicityLastTick = Number.isFinite(rawToxTick) && rawToxTick >= 0 ? Math.floor(rawToxTick) : 0;
  merged.meridianInstability = clamp(Math.round((Number(parsed.meridianInstability) || 0) * 10) / 10, 0, 100);
  const rawInsTick = Number(parsed.instabilityLastTick);
  merged.instabilityLastTick = Number.isFinite(rawInsTick) && rawInsTick >= 0 ? Math.floor(rawInsTick) : 0;
  const rawWear = parsed.furnaceWear && typeof parsed.furnaceWear === "object" ? parsed.furnaceWear : {};
  const cleanWear = {};
  Object.keys(rawWear).forEach((fid) => {
    if (!fid || typeof fid !== "string") return;
    const w = clamp(Math.floor(Number(rawWear[fid]) || 0), 0, 100);
    if (w > 0) cleanWear[fid] = w;
  });
  merged.furnaceWear = cleanWear;
  const rawBuffs = Array.isArray(parsed.activePillBuffs) ? parsed.activePillBuffs : [];
  merged.activePillBuffs = rawBuffs
    .filter((b) => b && typeof b === "object" && typeof b.id === "string" && b.id.trim())
    .map((b) => ({
      id: b.id.trim(),
      name: String(b.name || b.id),
      atkPct: Number(b.atkPct || 0),
      defPct: Number(b.defPct || 0),
      hpPct: Number(b.hpPct || 0),
      qiRatePct: Number(b.qiRatePct || 0),
      breakthroughBonusPct: Number(b.breakthroughBonusPct || 0),
      dmgReducePct: Number(b.dmgReducePct || 0),
      hazardResist: Boolean(b.hazardResist),
      remainingTurns: b.remainingTurns != null ? Math.max(0, Math.floor(Number(b.remainingTurns) || 0)) : null,
      expiresAt: b.expiresAt != null ? Math.max(0, Math.floor(Number(b.expiresAt) || 0)) : 0
    }))
    .filter((b) => b.remainingTurns == null || b.remainingTurns > 0);

  let storedEpochNow = "";
  try {
    storedEpochNow = typeof localStorage !== "undefined" ? (localStorage.getItem(SAVE_EPOCH_KEY) || "") : "";
  } catch (_) {}
  merged.save_epoch = typeof parsed.save_epoch === "string" && parsed.save_epoch.trim()
    ? parsed.save_epoch.trim()
    : (storedEpochNow === SAVE_EPOCH ? SAVE_EPOCH : "");
  const parsedBetaEpoch = Math.floor(Number(parsed.saveEpoch) || 0);
  merged.saveEpoch = parsedBetaEpoch > 0 ? parsedBetaEpoch : 0;

  const rawSparCd = Number(parsed.sparringSanityCooldownUntil);
  merged.sparringSanityCooldownUntil = Number.isFinite(rawSparCd) && rawSparCd > 0 ? Math.floor(rawSparCd) : 0;
  const rawShrineAmbush = parsed.pendingShrineAmbush;
  merged.pendingShrineAmbush = rawShrineAmbush && typeof rawShrineAmbush === "object" && !Array.isArray(rawShrineAmbush) && typeof rawShrineAmbush.coordKey === "string" && /^-?\d+,-?\d+$/.test(rawShrineAmbush.coordKey.trim())
    ? {
        id: typeof rawShrineAmbush.id === "string" && rawShrineAmbush.id.trim() ? rawShrineAmbush.id.trim().slice(0, 96) : `wild_shrine_mob:${rawShrineAmbush.coordKey.trim()}`,
        name: typeof rawShrineAmbush.name === "string" && rawShrineAmbush.name.trim() ? rawShrineAmbush.name.trim().slice(0, 64) : "Oán Thi Miếu Hoang",
        coordKey: rawShrineAmbush.coordKey.trim(),
        tierMod: clamp(Number(rawShrineAmbush.tierMod) || 1, 0.8, 1.6),
        createdAt: Number.isFinite(Number(rawShrineAmbush.createdAt)) && Number(rawShrineAmbush.createdAt) > 0 ? Math.floor(Number(rawShrineAmbush.createdAt)) : Date.now()
      }
    : null;

  const rawPity = parsed.floorSpawnPity && typeof parsed.floorSpawnPity === "object" ? parsed.floorSpawnPity : {};
  const cleanPity = {};
  Object.keys(rawPity).forEach((fk) => {
    const entry = rawPity[fk];
    if (!entry || typeof entry !== "object") return;
    cleanPity[String(fk)] = {
      fights: Math.max(0, Math.floor(Number(entry.fights) || 0)),
      sinceBoss: Math.max(0, Math.floor(Number(entry.sinceBoss) || 0)),
      sinceHiddenBoss: Math.max(0, Math.floor(Number(entry.sinceHiddenBoss) || 0))
    };
  });
  merged.floorSpawnPity = cleanPity;

  if (merged.isDead) {
    merged.hp = 0;
    merged.activeMinigame = null;
  } else if (merged.activeMinigame != null) {
    const mg = merged.activeMinigame;
    if (!mg || typeof mg !== "object" || Array.isArray(mg)) {
      merged.activeMinigame = null;
    } else {
      const mgType = String(mg.kind || mg.type || mg.id || "");
      if (mgType === "nguyen_anh_choice" || mgType === "nguyen-anh-choice") {
        if (merged.nguyenAnhChoice !== "pending") merged.activeMinigame = null;
      } else {
        const hasValidChoices = Array.isArray(mg.choices) && mg.choices.some(
          (c) => c && typeof c === "object" && typeof c.id === "string" && c.id.trim() && typeof c.label === "string" && c.label.trim()
        );
        if (!hasValidChoices) merged.activeMinigame = null;
      }
    }
  }
  refreshActionResources(merged);
  return merged;
}

function loadGameState() {
  const base = createInitialState();
  if (typeof localStorage === "undefined") return applySafeStateFallbacks(base);
  if (enforceSaveEpochWipe()) return applySafeStateFallbacks(base);
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return applySafeStateFallbacks(base);
    const parsed = JSON.parse(raw);
    const parsedBetaEpoch = Math.floor(Number(parsed && parsed.saveEpoch) || 0);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsedBetaEpoch < BETA_SAVE_EPOCH) {
      wipeLocalGameSavesPreserveAuth({ forceToast: true });
      return applySafeStateFallbacks(createInitialState());
    }
    return sanitizeLoadedState(parsed);
  } catch (err) {
    // Không âm thầm reset: giữ bản save lỗi lại để cứu, rồi báo ra console.
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) localStorage.setItem(SAVE_CORRUPT_KEY, raw);
    } catch (_) {}
    if (typeof console !== "undefined") console.error("[loadGameState] save lỗi, đã giữ bản gốc ở", SAVE_CORRUPT_KEY, err);
    return applySafeStateFallbacks(base);
  }
}

function importGameSaveJson(rawInput, currentUserId = null) {
  let parsed = rawInput;
  if (typeof rawInput === "string") {
    try {
      parsed = JSON.parse(rawInput);
    } catch (_) {
      return { ok: false, code: "INVALID_JSON", message: "JSON save không hợp lệ." };
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, code: "INVALID_JSON", message: "Dữ liệu save không đúng định dạng." };
  }
  const epoch = typeof parsed.save_epoch === "string" ? parsed.save_epoch.trim() : "";
  const betaEpoch = Math.floor(Number(parsed.saveEpoch) || 0);
  if (!epoch || epoch !== SAVE_EPOCH || betaEpoch < BETA_SAVE_EPOCH) {
    return {
      ok: false,
      code: "EPOCH_MISMATCH",
      message: `Không thể nhập save: thiếu hoặc sai phiên bản SAVE_EPOCH / BETA_SAVE_EPOCH (yêu cầu ${SAVE_EPOCH}, epoch >= ${BETA_SAVE_EPOCH}).`
    };
  }
  const activeUid = currentUserId || (typeof CLOUD_SERVICE !== "undefined" ? CLOUD_SERVICE._session?.user?.id : null) || null;
  const saveUid = parsed.cloudMeta?.userId || parsed.user_id || null;
  if (activeUid && saveUid && String(saveUid) !== String(activeUid)) {
    return {
      ok: false,
      code: "USER_MISMATCH",
      message: "Không thể nhập save của tài khoản khác."
    };
  }
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(SAVE_EPOCH_KEY, SAVE_EPOCH);
      localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ ...parsed, save_epoch: SAVE_EPOCH, saveEpoch: BETA_SAVE_EPOCH }));
    } catch (_) {
      return { ok: false, code: "STORAGE_ERROR", message: "Không thể ghi save vào bộ nhớ cục bộ." };
    }
  }
  const loaded = loadGameState();
  if (typeof gameState !== "undefined" && gameState) {
    Object.keys(gameState).forEach((k) => delete gameState[k]);
    Object.assign(gameState, loaded);
  }
  return { ok: true, state: loaded };
}

function clearSavedGameState() {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch (_) {}
}

function bootstrapGameState() {
  const loaded = loadGameState();
  if (gameState && typeof gameState === "object") {
    Object.keys(gameState).forEach((k) => delete gameState[k]);
    Object.assign(gameState, loaded);
  } else {
    gameState = loaded;
  }
  return gameState;
}

const HV_FX_SCRIPTS = {
  QUY_NHAN: [
    "js/quy-nhan-fx.js?v=1.8.20",
    "js/quy-nhan-overlay.js?v=9.3.0"
  ],
  THANG_CAP: [
    "js/thang-cap-fx.js?v=2.7.0",
    "js/thang-cap-hybrid-core.js?v=9.9.0",
    "js/thang-cap-luyen-khi-v7.js?v=9.9.0",
    "js/thang-cap-luyen-khi-high.js?v=9.9.0",
    "js/thang-cap-scenes-gemini.js?v=1.8.20"
  ]
};

const _hvFxLoaded = new Set();
const _hvFxInFlight = new Map();

function _loadSingleFxScript(src, timeoutMs) {
  if (_hvFxLoaded.has(src)) return Promise.resolve();
  if (_hvFxInFlight.has(src)) return _hvFxInFlight.get(src);
  if (typeof document === "undefined") {
    return Promise.reject(new Error("Document unavailable for FX script: " + src));
  }
  const waitMs = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : 4500;
  const p = new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    let settled = false;
    const cleanupAndReject = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (el.parentNode) el.parentNode.removeChild(el);
      _hvFxInFlight.delete(src);
      reject(err);
    };
    const timer = setTimeout(() => {
      cleanupAndReject(new Error("FX script load timeout: " + src));
    }, waitMs);
    el.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      _hvFxInFlight.delete(src);
      _hvFxLoaded.add(src);
      resolve();
    };
    el.onerror = () => {
      cleanupAndReject(new Error("FX script load error: " + src));
    };
    (document.body || document.head || document.documentElement).appendChild(el);
  });
  _hvFxInFlight.set(src, p);
  return p;
}

function loadFxScriptsOnce(list, timeoutMs = 4500) {
  const urls = Array.isArray(list) ? list.filter((u) => typeof u === "string" && u) : (typeof list === "string" && list ? [list] : []);
  let chain = Promise.resolve();
  for (const src of urls) {
    chain = chain.then(() => _loadSingleFxScript(src, timeoutMs));
  }
  return chain;
}

if (typeof window !== "undefined") {
  window.bootstrapGameState = bootstrapGameState;
  window.sanitizeLoadedState = sanitizeLoadedState;
  window.HV_FX_SCRIPTS = HV_FX_SCRIPTS;
  window.loadFxScriptsOnce = loadFxScriptsOnce;
  window.WILD_POIS_CAP = WILD_POIS_CAP;
  window.getWildDecayCycle = getWildDecayCycle;
  window.isWildLanternLit = isWildLanternLit;
  window.sanitizeWildPoisMap = sanitizeWildPoisMap;
}

