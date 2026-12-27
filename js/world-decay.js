/*
 * Hư Võng Tiên Đạo — v1.8 Đợt 1: Suy Tàn Thế Giới, Ô Nhiễm Thế Giới, Hắc Triều.
 *
 * - Suy Tàn (0–100%) lưu RIÊNG khỏi save của ván chơi, nên không bị xóa khi chết / Làm Lại.
 *   Mỗi lần chết làm thế giới suy tàn thêm.
 * - Ô Nhiễm Thế Giới: Suy Tàn càng cao thì quái càng mạnh, và mỗi lượt đi ải có thể
 *   bị nhiễm thêm Quỷ Hóa / Dị Hóa.
 * - Hắc Triều: biến cố định kỳ trong ván chơi (lưu trong gameState.hacTrieu),
 *   quái mạnh hơn, Minh Tâm bị bào mòn, ô nhiễm dễ bám hơn.
 *
 * Chỉnh cân bằng ở WORLD_DECAY_CONFIG.
 * Khi Suy Tàn chạm 100%, chỉ ghi cờ meta.reachedFull — cơ hội cứu rỗi để làm ở đợt sau.
 */
const WORLD_DECAY_STORAGE_KEY = "tu_tien_hu_vong_world_v1";

const WORLD_DECAY_CONFIG = {
  deathGain: 5,
  foeStatPctAtMax: 0.3,
  tiers: [
    { min: 0, name: "Nhân Gian Còn Vững", cls: "state-calm" },
    { min: 20, name: "Linh Khí Lung Lay", cls: "state-warn" },
    { min: 40, name: "Thiên Đạo Suy Yếu", cls: "state-warn" },
    { min: 60, name: "Hư Võng Xâm Thực", cls: "state-danger" },
    { min: 80, name: "Thế Giới Tàn Lụi", cls: "state-critical" },
    { min: 100, name: "Tận Thế Cận Kề", cls: "state-lethal" }
  ],
  ambient: {
    startAt: 20,
    chanceAtMax: 0.4,
    taintGain: 1
  },
  hacTrieu: {
    startAt: 20,
    baseChance: 0.02,
    chancePerDecay: 0.0012,
    durationTurns: 6,
    cooldownTurns: 10,
    foeHpMult: 1.15,
    foeAtkMult: 1.2,
    sanityDrain: 2,
    extraAmbientChance: 0.25
  }
};

let worldDecayMeta = { decay: 0, deaths: 0, reachedFull: false };

function worldDecayClamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function readStoredWorldDecayMeta() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(WORLD_DECAY_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return null;
    return {
      decay: worldDecayClamp(Number(p.decay) || 0, 0, 100),
      deaths: Math.max(0, Math.floor(Number(p.deaths) || 0)),
      reachedFull: p.reachedFull === true
    };
  } catch (_) {
    return null;
  }
}

function saveWorldDecayMeta() {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(WORLD_DECAY_STORAGE_KEY, JSON.stringify(worldDecayMeta));
  } catch (_) {}
}

function mergeWorldDecayMeta(incoming, saveAfter = false) {
  if (!incoming || typeof incoming !== "object") return false;
  const inDecay = worldDecayClamp(Number(incoming.decay) || 0, 0, 100);
  const inDeaths = Math.max(0, Math.floor(Number(incoming.deaths) || 0));
  const nextDecay = Math.max(worldDecayMeta.decay, inDecay);
  const nextDeaths = Math.max(worldDecayMeta.deaths, inDeaths);
  const nextFull = Boolean(worldDecayMeta.reachedFull || incoming.reachedFull === true || nextDecay >= 100);
  const changed =
    nextDecay !== worldDecayMeta.decay ||
    nextDeaths !== worldDecayMeta.deaths ||
    nextFull !== worldDecayMeta.reachedFull;
  worldDecayMeta = { decay: nextDecay, deaths: nextDeaths, reachedFull: nextFull };
  if (changed && saveAfter) saveWorldDecayMeta();
  return changed;
}

function loadWorldDecayMeta() {
  const stored = readStoredWorldDecayMeta();
  if (stored) mergeWorldDecayMeta(stored, false);
}

function getHacTrieuState(state) {
  const h = state && state.hacTrieu;
  return {
    turnsLeft: Math.max(0, Math.floor(Number(h && h.turnsLeft) || 0)),
    cooldown: Math.max(0, Math.floor(Number(h && h.cooldown) || 0))
  };
}

const WORLD_DECAY = {
  config: WORLD_DECAY_CONFIG,

  getDecay() {
    return Math.round(worldDecayMeta.decay * 10) / 10;
  },

  getMeta() {
    loadWorldDecayMeta();
    return { ...worldDecayMeta };
  },

  mergeMeta(incoming) {
    loadWorldDecayMeta();
    const changed = mergeWorldDecayMeta(incoming, true);
    if (changed && typeof gameState !== "undefined") {
      this.render(gameState);
    }
    return changed;
  },

  getTier(decay = worldDecayMeta.decay) {
    const tiers = WORLD_DECAY_CONFIG.tiers;
    let picked = tiers[0];
    tiers.forEach((t) => {
      if (decay >= t.min) picked = t;
    });
    return picked;
  },

  // Chỉ dùng cho công cụ admin test — sửa số lần chết hiển thị (không ảnh hưởng gì khác).
  setDeaths(value) {
    worldDecayMeta.deaths = Math.max(0, Math.floor(Number(value) || 0));
    saveWorldDecayMeta();
  },

  // Dùng để thử nghiệm trong console: WORLD_DECAY.setDecay(50)
  setDecay(value) {
    worldDecayMeta.decay = worldDecayClamp(Number(value) || 0, 0, 100);
    if (worldDecayMeta.decay >= 100) worldDecayMeta.reachedFull = true;
    saveWorldDecayMeta();
    if (typeof render === "function") render();
  },

  isHacTrieuActive(state) {
    return getHacTrieuState(state).turnsLeft > 0;
  },

  getFoeMultipliers(state) {
    const worldPct = (worldDecayMeta.decay / 100) * WORLD_DECAY_CONFIG.foeStatPctAtMax;
    let hp = 1 + worldPct;
    let atk = 1 + worldPct;
    if (this.isHacTrieuActive(state)) {
      hp *= WORLD_DECAY_CONFIG.hacTrieu.foeHpMult;
      atk *= WORLD_DECAY_CONFIG.hacTrieu.foeAtkMult;
    }
    return { hp, atk };
  },

  getAmbientChance(state) {
    const cfg = WORLD_DECAY_CONFIG.ambient;
    const d = worldDecayMeta.decay;
    let chance = 0;
    if (d >= cfg.startAt) {
      chance = ((d - cfg.startAt) / (100 - cfg.startAt)) * cfg.chanceAtMax;
    }
    if (this.isHacTrieuActive(state)) chance += WORLD_DECAY_CONFIG.hacTrieu.extraAmbientChance;
    return worldDecayClamp(chance, 0, 0.95);
  },

  getHacTrieuStartChance() {
    const cfg = WORLD_DECAY_CONFIG.hacTrieu;
    const d = worldDecayMeta.decay;
    if (d < cfg.startAt) return 0;
    return worldDecayClamp(cfg.baseChance + d * cfg.chancePerDecay, 0, 0.5);
  },

  onPlayerDeath(reason, logFn) {
    loadWorldDecayMeta();
    const gain = WORLD_DECAY_CONFIG.deathGain;
    worldDecayMeta.deaths += 1;
    worldDecayMeta.decay = worldDecayClamp(worldDecayMeta.decay + gain, 0, 100);
    const tier = this.getTier();
    if (logFn) {
      logFn(`Thế giới suy tàn thêm ${gain}% sau cái chết của ngươi — nay ${this.getDecay()}% (${tier.name}).`);
    }
    if (worldDecayMeta.decay >= 100 && !worldDecayMeta.reachedFull) {
      worldDecayMeta.reachedFull = true;
      if (logFn) logFn("Suy Tàn đã chạm 100% — Hư Võng nuốt trọn nhân gian.");
    }
    saveWorldDecayMeta();
  },

  // Gọi 1 lần mỗi khi bước vào lượt đi ải mới (cuối exploreStage).
  onExploreTick(state, logFn) {
    if (!state || state.isDead) return;
    const cfg = WORLD_DECAY_CONFIG.hacTrieu;
    const h = getHacTrieuState(state);

    if (h.turnsLeft > 0) {
      h.turnsLeft -= 1;
      const before = Number(state.sanity) || 0;
      const after = Math.max(Math.min(1, before), before - cfg.sanityDrain);
      if (after < before) {
        state.sanity = after;
        if (logFn) logFn(`Hắc Triều bào mòn thần trí: Minh Tâm -${before - after}.`);
      }
      if (h.turnsLeft === 0) {
        h.cooldown = cfg.cooldownTurns;
        if (logFn) logFn("Hắc Triều rút đi, Hư Võng tạm yên.");
      }
    } else if (h.cooldown > 0) {
      h.cooldown -= 1;
    } else if (Math.random() < this.getHacTrieuStartChance()) {
      h.turnsLeft = cfg.durationTurns;
      if (logFn) logFn(`HẮC TRIỀU DÂNG LÊN! Trong ${cfg.durationTurns} lượt tới quái mạnh hơn, thần trí bị bào mòn và ô nhiễm dễ bám vào người.`);
    }
    state.hacTrieu = h;

    const chance = this.getAmbientChance(state);
    if (chance > 0 && Math.random() < chance) {
      const gain = WORLD_DECAY_CONFIG.ambient.taintGain;
      if (Math.random() < 0.5) {
        state.ghostTaint = (Number(state.ghostTaint) || 0) + gain;
        if (logFn) logFn(`Ô nhiễm thế giới thấm vào người: Quỷ Hóa +${gain}.`);
      } else {
        state.mutTaint = (Number(state.mutTaint) || 0) + gain;
        if (logFn) logFn(`Ô nhiễm thế giới thấm vào người: Dị Hóa +${gain}.`);
      }
    }
  },

  render(state) {
    if (typeof document === "undefined") return;
    const textEl = document.getElementById("world-decay-text");
    const barEl = document.getElementById("world-decay-bar");
    const stateEl = document.getElementById("world-decay-state");
    const bannerEl = document.getElementById("hac-trieu-banner");
    const decay = this.getDecay();
    const tier = this.getTier();
    if (textEl) textEl.textContent = `${decay}%`;
    if (barEl) barEl.style.width = `${worldDecayClamp(decay, 0, 100)}%`;
    if (stateEl) {
      stateEl.textContent = `${tier.name} • đã chết ${worldDecayMeta.deaths} lần`;
      stateEl.className = `taint-state ${tier.cls}`;
    }
    if (bannerEl) {
      const h = getHacTrieuState(state);
      if (h.turnsLeft > 0 && !(state && state.isDead)) {
        bannerEl.hidden = false;
        bannerEl.textContent = `HẮC TRIỀU đang dâng — còn ${h.turnsLeft} lượt`;
      } else {
        bannerEl.hidden = true;
      }
    }
  }
};

loadWorldDecayMeta();

if (typeof window !== "undefined") {
  const syncWorldDecayAcrossTabs = () => {
    const stored = readStoredWorldDecayMeta();
    if (stored && mergeWorldDecayMeta(stored, false) && typeof gameState !== "undefined") {
      WORLD_DECAY.render(gameState);
    }
  };
  const onWorldDecayStorage = (ev) => {
    if (ev.key === WORLD_DECAY_STORAGE_KEY) syncWorldDecayAcrossTabs();
  };
  const onWorldDecayPageshow = () => {
    syncWorldDecayAcrossTabs();
  };
  const onWorldDecayVisibilityChange = () => {
    if (document.visibilityState === "visible") syncWorldDecayAcrossTabs();
  };
  window.addEventListener("storage", onWorldDecayStorage);
  window.addEventListener("pageshow", onWorldDecayPageshow);
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onWorldDecayVisibilityChange);
  }
  WORLD_DECAY.destroy = () => {
    window.removeEventListener("storage", onWorldDecayStorage);
    window.removeEventListener("pageshow", onWorldDecayPageshow);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onWorldDecayVisibilityChange);
    }
  };
}
