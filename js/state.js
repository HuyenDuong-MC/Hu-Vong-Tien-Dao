const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
const SAVE_STORAGE_KEY = "hu_vong_tien_dao_save_v1";

function createInitialState() {
  const branches = (typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || [];
  const defaultBranch = branches[0] || {
    id: "luyen-khi",
    maxCore: 80,
    baseAttrs: {
      khiHuyet: 100,
      canCot: 10,
      linhLuc: 14,
      triTue: 11,
      sucManh: 9,
      minhTam: 100,
      tocDo: 11,
      mayMan: 10
    }
  };

  return {
    started: false,
    isDead: false,
    deathReason: "",
    characterName: "",

    realmIndex: 0,
    zoneIndex: 0,
    zoneConquests: {},
    activeZoneMutation: null,
    activeZoneMutationSig: "none",
    leylineScoutBuff: null,
    leylineScoutDoneForEntry: false,
    stageTurn: 1,

    hp: defaultBranch.baseAttrs.khiHuyet,
    maxHp: defaultBranch.baseAttrs.khiHuyet,
    sanity: defaultBranch.baseAttrs.minhTam,
    maxSanity: defaultBranch.baseAttrs.minhTam,
    ghostTaint: 0,
    mutTaint: 0,
    xp: 0,

    breakthroughBonusHp: 0,
    breakthroughBonusCore: 0,

    branchId: defaultBranch.id,
    branchCore: defaultBranch.maxCore,
    branchMaxCore: defaultBranch.maxCore,

    freeAttrPoints: 5,
    allocatedAttrs: {},
    baseAttrsSnapshot: { ...defaultBranch.baseAttrs },
    attrs: { ...defaultBranch.baseAttrs },

    hasRolledRoot: false,
    root: null,

    hasRolledTrait: false,
    innateTrait: null,

    equipped: {
      weapon: null,
      artifact: null
    },
    inventory: ["vk-thanh-phong-dao", "pb-ngoc-gian-tran-tam"],

    exposedToSpiritOrGhost: false,
    ghostSmStreakTurns: 0,
    lastActionWasGhostSm: false,

    devouredTurnsLeft: 0,
    lockedButtonIds: [],

    currentFoe: null,
    activeScenario: null,
    activeMinigame: null,
    logs: [
      "Hư Võng chi Địa mở ra. Đã chuẩn bị trang bị khởi đầu trong Kho Đồ; hãy đặt tên, chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng, cộng 5 điểm thuộc tính tự do."
    ]
  };
}

function saveGameState(state = gameState) {
  if (typeof localStorage === "undefined" || !state) return;
  try {
    const compact = {
      ...state,
      logs: Array.isArray(state.logs) ? state.logs.slice(0, 30) : []
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(compact));
  } catch (_) {}
}

function loadGameState() {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      characterName: typeof parsed.characterName === "string" ? parsed.characterName : "",
      breakthroughBonusHp: Number(parsed.breakthroughBonusHp || 0),
      breakthroughBonusCore: Number(parsed.breakthroughBonusCore || 0),
      attrs: { ...base.attrs, ...(parsed.attrs || {}) },
      baseAttrsSnapshot: { ...base.baseAttrsSnapshot, ...(parsed.baseAttrsSnapshot || {}) },
      allocatedAttrs: { ...(parsed.allocatedAttrs || {}) },
      equipped: {
        weapon: parsed.equipped?.weapon || null,
        artifact: parsed.equipped?.artifact || null
      },
      zoneConquests: { ...(parsed.zoneConquests || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory.slice(0, 60) : [],
      lockedButtonIds: Array.isArray(parsed.lockedButtonIds) ? parsed.lockedButtonIds : [],
      logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs.slice(0, 30) : base.logs
    };
  } catch (_) {
    return null;
  }
}

function clearSavedGameState() {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch (_) {}
}

const gameState = loadGameState() || createInitialState();
