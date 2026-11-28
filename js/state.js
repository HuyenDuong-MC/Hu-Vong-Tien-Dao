const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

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

const gameState = createInitialState();
