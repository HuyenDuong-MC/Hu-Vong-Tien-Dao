const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
const SAVE_STORAGE_KEY = "hu_vong_tien_dao_save_v1";

function getInitialScenario() {
  if (typeof EVENT_DATA !== "undefined" && Array.isArray(EVENT_DATA.scenarios) && EVENT_DATA.scenarios.length > 0) {
    return EVENT_DATA.scenarios[0];
  }
  if (typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.scenarios) && GAME_DATA.scenarios.length > 0) {
    return GAME_DATA.scenarios[0];
  }
  return null;
}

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
    realmIndex: 0,
    zoneIndex: 0,

    hp: defaultBranch.baseAttrs.khiHuyet,
    maxHp: defaultBranch.baseAttrs.khiHuyet,
    sanity: defaultBranch.baseAttrs.minhTam,
    maxSanity: defaultBranch.baseAttrs.minhTam,
    ghostTaint: 0,
    mutTaint: 0,
    xp: 0,

    branchId: defaultBranch.id,
    branchCore: defaultBranch.maxCore,
    branchMaxCore: defaultBranch.maxCore,

    freeAttrPoints: 5,
    attrs: { ...defaultBranch.baseAttrs },

    hasRolledRoot: false,
    root: null,

    hasRolledTrait: false,
    innateTrait: null,

    inventory: [],

    exposedToSpiritOrGhost: false,
    ghostSmStreakTurns: 0,
    lastActionWasGhostSm: false,

    devouredTurnsLeft: 0,
    lockedButtonIds: [],

    currentFoe: null,
    activeScenario: getInitialScenario(),
    logs: [
      "Hư Võng chi Địa mở ra. Kho đồ mở đầu trống rỗng; hãy chọn Nhánh Chủ Tu, quay Linh Căn & Thiên Sinh Tính Trạng, cộng 5 điểm thuộc tính tự do."
    ]
  };
}

function saveGameState(state = gameState) {
  if (typeof localStorage === "undefined" || !state) return;
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Bỏ qua nếu bộ nhớ đầy hoặc bị chặn localStorage
  }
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
      attrs: { ...base.attrs, ...(parsed.attrs || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      lockedButtonIds: Array.isArray(parsed.lockedButtonIds) ? parsed.lockedButtonIds : [],
      logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs : base.logs
    };
  } catch (_) {
    return null;
  }
}

function clearSavedGameState() {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch (_) {
    // Bỏ qua nếu không truy cập được localStorage
  }
}

const gameState = loadGameState() || createInitialState();
