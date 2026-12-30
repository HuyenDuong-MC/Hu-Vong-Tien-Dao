/*
 * js/garden-system.js — Hệ Thống Trồng Trọt Linh Dược (Dược Viên 17 Bậc) (v2.11.0)
 * - 3 → 6 ô Linh Điền, 5 cấp Đất Linh Điền (Phàm Thổ → Hỗn Độn Thổ)
 * - Tự sinh trưởng theo lượt Tu Luyện / Đi Ải, cộng hưởng Mộc/Thủy Linh Căn & Thời Tiết
 * - Tưới Linh Thủy tăng tốc + tăng tỷ lệ Đột Biến Phẩm Chất (+1 bậc lên tới Siêu Thoát)
 * - Thu hoạch ra Linh Thảo 17 bậc + tỷ lệ giữ lại Hạt Giống cùng bậc (kể cả bậc đột biến)
 */
(function (global) {
  "use strict";

  const MAX_PLOTS = 6;
  const BASE_PLOTS = 3;
  const PLOT_UNLOCK_COSTS = Object.freeze([0, 0, 0, 200, 800, 2500]); // ô 4, 5, 6 (quy đổi Hạ Phẩm)

  const SOIL_TIERS = Object.freeze([
    { level: 1, name: "Phàm Thổ",    cost: 0,     extraTickChance: 0.0,  guaranteedExtraTick: 0, mutBonus: 0.00, extraYieldChance: 0.00 },
    { level: 2, name: "Linh Thổ",    cost: 350,   extraTickChance: 0.25, guaranteedExtraTick: 0, mutBonus: 0.06, extraYieldChance: 0.14 },
    { level: 3, name: "Tiên Thổ",    cost: 1500,  extraTickChance: 0.50, guaranteedExtraTick: 0, mutBonus: 0.12, extraYieldChance: 0.26 },
    { level: 4, name: "Thánh Thổ",   cost: 6000,  extraTickChance: 0.0,  guaranteedExtraTick: 1, mutBonus: 0.18, extraYieldChance: 0.40 },
    { level: 5, name: "Hỗn Độn Thổ", cost: 22000, extraTickChance: 0.50, guaranteedExtraTick: 1, mutBonus: 0.26, extraYieldChance: 0.55 }
  ]);

  function clampNum(v,lo,hi){const n=Number(v);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):lo;}
  const _pPlot=v=>v==null||v===""||typeof v==="boolean"||!Number.isInteger(Number(v))?-1:Number(v);

  function getFloor(state) {
    if (typeof global.getCurrentRealm === "function") {
      return Math.max(1, Math.min(9, Math.floor(Number(global.getCurrentRealm()?.floor || 1))));
    }
    return Math.max(1, Math.min(9, Math.floor(Number(state?.realmIndex || 0) / 9) + 1));
  }

  function fmtLt(amount) {
    if (typeof global.ECONOMY_HELPERS !== "undefined" && typeof global.ECONOMY_HELPERS.formatLinhThach === "function") {
      return global.ECONOMY_HELPERS.formatLinhThach(amount, { compact: true });
    }
    return `${amount} Hạ`;
  }

  function createDefaultGarden() {
    return {
      unlockedPlots: BASE_PLOTS,
      soilLevel: 1,
      plots: [null, null, null, null, null, null],
      harvestedTotal: 0,
      mutatedTotal: 0
    };
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    const raw = (state.garden && typeof state.garden === "object") ? state.garden : {};
    const unlockedPlots = clampNum(Math.floor(Number(raw.unlockedPlots) || BASE_PLOTS), BASE_PLOTS, MAX_PLOTS);
    const soilLevel = clampNum(Math.floor(Number(raw.soilLevel) || 1), 1, SOIL_TIERS.length);
    const plots = [];
    for (let i = 0; i < MAX_PLOTS; i++) {
      const p = Array.isArray(raw.plots) ? raw.plots[i] : null;
      if (p && typeof p === "object" && typeof p.seedId === "string" && p.seedId) {
        const seed = typeof global.HERB_DATA !== "undefined" ? global.HERB_DATA.getSeedById(p.seedId) : null;
        if (seed || typeof global.HERB_DATA === "undefined") {
          const maxTurns = Math.max(1, Math.floor(Number(p.maxTurns) || (seed ? seed.growTurns : 4)));
          plots.push({
            seedId: p.seedId,
            progress: clampNum(Math.floor(Number(p.progress) || 0), 0, maxTurns),
            maxTurns,
            nurtured: Boolean(p.nurtured)
          });
        } else {
          plots.push(null);
        }
      } else {
        plots.push(null);
      }
    }
    state.garden = {
      unlockedPlots,
      soilLevel,
      plots,
      harvestedTotal: Math.max(0, Math.floor(Number(raw.harvestedTotal) || 0)),
      mutatedTotal: Math.max(0, Math.floor(Number(raw.mutatedTotal) || 0))
    };
    return state;
  }

  function getSoilDef(level) {
    return SOIL_TIERS[clampNum(Math.floor(Number(level) || 1), 1, SOIL_TIERS.length) - 1] || SOIL_TIERS[0];
  }

  function getRootGardenAffinity(state) {
    const rName = String(state?.root?.name || "");
    if (/mộc/i.test(rName)) {
      return { hasBonus: true, label: "Mộc Linh Căn (+10% Đột Biến • +18% Sản Lượng)", mutBonus: 0.10, extraYieldBonus: 0.18 };
    }
    if (/thủy/i.test(rName)) {
      return { hasBonus: true, label: "Thủy Linh Căn (+8% Đột Biến • +15% Sản Lượng)", mutBonus: 0.08, extraYieldBonus: 0.15 };
    }
    return { hasBonus: false, label: "Linh Căn thường (Mộc/Thủy Linh Căn được tăng phúc Dược Viên)", mutBonus: 0, extraYieldBonus: 0 };
  }

  function getWeatherGardenBonus(state) {
    const wSys = typeof WEATHER_SYSTEM !== "undefined" ? WEATHER_SYSTEM : global.WEATHER_SYSTEM;
    const wId = state?.weather?.id || wSys?.getCurrent?.(state)?.id || "";
    if (wId === "loi-vu") {
      return { extraTick: 1, mutBonus: 0.05, note: "⛈️ Lôi Vũ: +1 tốc độ sinh trưởng, +5% Đột Biến" };
    }
    if (wId === "huyet-nguyet" || wId === "huyet-vu") {
      return { extraTick: 0, mutBonus: 0.08, note: "◆ Dị Tượng Huyết Khí: +8% Đột Biến phẩm chất thảo dược" };
    }
    if (wId === "suong-xam" || wId === "am-suong") {
      return { extraTick: 0, mutBonus: 0.03, note: "🌫️ Sương Âm: dưỡng ẩm nhẹ (+3% Đột Biến)" };
    }
    return { extraTick: 0, mutBonus: 0, note: "Thời tiết ổn định" };
  }

  function getOwnedSeeds(state) {
    if (!state || !Array.isArray(state.inventory) || typeof global.HERB_DATA === "undefined") return [];
    const counts = new Map();
    state.inventory.forEach((id) => {
      const s = global.HERB_DATA.getSeedById(id);
      if (s) counts.set(id, (counts.get(id) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([id, count]) => ({ seed: global.HERB_DATA.getSeedById(id), count }))
      .sort((a, b) => b.seed.tierIndex - a.seed.tierIndex);
  }

  function getOwnedHerbs(state) {
    if (!state || !Array.isArray(state.inventory)) return [];
    const resolve = (id) => {
      if (typeof global.ALCHEMY_SYSTEM !== "undefined" && typeof global.ALCHEMY_SYSTEM.resolveHerbDef === "function") {
        return global.ALCHEMY_SYSTEM.resolveHerbDef(id);
      }
      if (typeof global.HERB_DATA !== "undefined" && typeof global.HERB_DATA.getHerbById === "function") {
        const h = global.HERB_DATA.getHerbById(id);
        if (h) return h;
      }
      if (typeof global.ALCHEMY_V2_CONFIG !== "undefined" && global.ALCHEMY_V2_CONFIG.LINH_DIEN_HERB_META) {
        return global.ALCHEMY_V2_CONFIG.LINH_DIEN_HERB_META[id] || null;
      }
      return null;
    };
    const counts = new Map();
    const resolved = new Map();
    state.inventory.forEach((id) => {
      const h = resolve(id);
      if (h) {
        counts.set(id, (counts.get(id) || 0) + 1);
        if (!resolved.has(id)) resolved.set(id, h);
      }
    });
    return Array.from(counts.entries())
      .map(([id, count]) => ({ herb: resolved.get(id), count }))
      .sort((a, b) => Number(b.herb?.tierIndex || 0) - Number(a.herb?.tierIndex || 0));
  }

  function getNurtureCost(seed) {
    const idx = Math.max(0, Number.isFinite(Number(seed?.tierIndex)) ? Number(seed.tierIndex) : 0);
    return 15 + idx * 20;
  }

  function plantSeed(plotIdx, seedId, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0) || typeof global.HERB_DATA === "undefined") return false;
    normalizeState(state);
    const idx = _pPlot(plotIdx);
    if (idx < 0 || idx >= state.garden.unlockedPlots) return false;
    if (state.garden.plots[idx]) {
      log(`[Dược Viên] Ô đất số ${idx + 1} đang trồng linh dược rồi.`);
      return false;
    }
    const seed = global.HERB_DATA.getSeedById(seedId);
    if (!seed) return false;
    if(!Array.isArray(state.inventory))return false;const invIdx=state.inventory.indexOf(seedId);
    if (invIdx < 0) {
      log(`[Dược Viên] Không có [${seed.name}] trong Kho Đồ.`);
      return false;
    }

    state.inventory.splice(invIdx, 1);
    state.garden.plots[idx] = {
      seedId: seed.id,
      progress: 0,
      maxTurns: seed.growTurns,
      nurtured: false
    };
    log(`[Dược Viên] Gieo [${seed.name} • ${seed.tier}] vào Ô ${idx + 1} (${seed.growTurns} lượt chín).`);
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function nurturePlot(plotIdx, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0) || typeof global.HERB_DATA === "undefined") return false;
    normalizeState(state);
    const idx = _pPlot(plotIdx);
    if(idx<0||idx>=state.garden.unlockedPlots)return false;
    const plot = state.garden.plots[idx];
    if (!plot) return false;
    if (plot.progress >= plot.maxTurns) {
      log(`[Dược Viên] Ô ${idx + 1} đã chín — hãy Thu Hoạch ngay!`);
      return false;
    }
    if (plot.nurtured) {
      log(`[Dược Viên] Ô ${idx + 1} đã được tưới Linh Thủy vụ này rồi.`);
      return false;
    }
    const seed = global.HERB_DATA.getSeedById(plot.seedId);
    const cost = getNurtureCost(seed);
    const curLt = typeof global.ECONOMY_HELPERS !== "undefined" ? global.ECONOMY_HELPERS.getLinhThach(state) : Number(state.linhThach || 0);
    if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(curLt) || curLt < cost) {
      log(`[Dược Viên] Cần ${fmtLt(cost)} để tưới Linh Thủy thúc lớn Ô ${idx + 1}.`);
      return false;
    }
    if(typeof global.ECONOMY_HELPERS!=="undefined")global.ECONOMY_HELPERS.addLinhThach(state,-cost);else state.linhThach=Math.max(0,curLt-cost);
    plot.nurtured = true;
    plot.progress = Math.min(plot.maxTurns, plot.progress + 2);
    log(`[Dược Viên] Tưới Linh Thủy Ô ${idx + 1} (-${fmtLt(cost)}): +2 tiến độ sinh trưởng (${plot.progress}/${plot.maxTurns}) & +12% tỷ lệ Đột Biến!`);
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function onWorldTurnTick(state, logFn) {
    if (!state || (state.isDead || Number(state.hp) <= 0) || !state.started) return 0;
    normalizeState(state);
    const soil = getSoilDef(state.garden.soilLevel);
    const weather = getWeatherGardenBonus(state);
    let newlyMatured = 0;

    for (let i = 0; i < state.garden.unlockedPlots; i++) {
      const plot = state.garden.plots[i];
      if (!plot || plot.progress >= plot.maxTurns) continue;
      let gain = 1 + soil.guaranteedExtraTick + weather.extraTick;
      if (soil.extraTickChance > 0 && Math.random() < soil.extraTickChance) gain += 1;
      plot.progress = Math.min(plot.maxTurns, plot.progress + gain);
      if (plot.progress >= plot.maxTurns) newlyMatured += 1;
    }

    if (newlyMatured > 0 && typeof logFn === "function") {
      logFn(`🌿 [Vườn Thuốc] Có ${newlyMatured} ô Linh Thảo vừa chín rộ — ghé tab Động Phủ → Vườn Thuốc để thu hoạch!`);
    }
    return newlyMatured;
  }

  function harvestPlot(plotIdx, state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0) || typeof global.HERB_DATA === "undefined") return null;
    normalizeState(state);
    const idx = _pPlot(plotIdx);
    if(idx<0||idx>=state.garden.unlockedPlots)return null;
    const plot = state.garden.plots[idx];
    if (!plot || plot.progress < plot.maxTurns) return null;

    const seed = global.HERB_DATA.getSeedById(plot.seedId);
    if (!seed) {
      state.garden.plots[idx] = null;
      return null;
    }

    const soil = getSoilDef(state.garden.soilLevel);
    const rootAff = getRootGardenAffinity(state);
    const weather = getWeatherGardenBonus(state);
    const luckBonus = typeof global.getLuckDropBonus === "function" ? global.getLuckDropBonus(state) : 0;

    const mutChance = clampNum(
      0.06 + soil.mutBonus + rootAff.mutBonus + weather.mutBonus + (plot.nurtured ? 0.12 : 0) + luckBonus * 0.25,
      0.05,
      0.58
    );
    const didMutate = seed.tierIndex < global.HERB_DATA.herbs.length - 1 && Math.random() < mutChance;
    const finalTierIdx = didMutate ? seed.tierIndex + 1 : seed.tierIndex;
    const outHerb = global.HERB_DATA.getHerbByTierIndex(finalTierIdx); if (!outHerb) return null;
    const outSeed = global.HERB_DATA.getSeedByTierIndex(finalTierIdx);

    const extraYieldChance = clampNum(0.15 + soil.extraYieldChance + rootAff.extraYieldBonus + luckBonus * 0.4, 0.1, 0.9);
    const qty = Math.random() < extraYieldChance ? 2 : 1;

    if (!Array.isArray(state.inventory)) state.inventory = [];
    for (let k = 0; k < qty; k++) state.inventory.push(outHerb.id);

    const seedReturnChance = clampNum(0.48 + luckBonus * 0.5 + (plot.nurtured ? 0.10 : 0), 0.35, 0.78);
    const gotSeed = Boolean(outSeed && Math.random() < seedReturnChance);
    if (gotSeed) state.inventory.push(outSeed.id);

    state.garden.plots[idx] = null;
    state.garden.harvestedTotal += qty;
    if (didMutate) state.garden.mutatedTotal += 1;

    const mutTag = didMutate ? "★ [ĐỘT BIẾN LINH DƯỢC!] " : "";
    const seedNote = gotSeed ? ` + 1 [${outSeed.name}]` : "";
    log(`${mutTag}[Dược Viên] Thu hoạch Ô ${idx + 1}: +${qty} [${outHerb.name} • ${outHerb.tier}]${seedNote}!`);
    if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("heal");
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return { herb: outHerb, qty, didMutate, seed: gotSeed ? outSeed : null };
  }

  function harvestAll(state, logFn) {
    if (!state || (state.isDead || Number(state.hp) <= 0)) return 0;
    normalizeState(state);
    let count = 0;
    for (let i = 0; i < state.garden.unlockedPlots; i++) {
      const p = state.garden.plots[i];
      if (p && p.progress >= p.maxTurns) {
        if (harvestPlot(i, state, logFn)) count += 1;
      }
    }
    return count;
  }

  function unlockNextPlot(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return false;
    normalizeState(state);
    const cur = state.garden.unlockedPlots;
    if (cur >= MAX_PLOTS) return false;
    const cost = PLOT_UNLOCK_COSTS[cur] || 500;
    const curLt = typeof global.ECONOMY_HELPERS !== "undefined" ? global.ECONOMY_HELPERS.getLinhThach(state) : Number(state.linhThach || 0);
    if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(curLt) || curLt < cost) {
      log(`[Dược Viên] Cần ${fmtLt(cost)} để khai khẩn Ô Linh Điền số ${cur + 1}.`);
      return false;
    }
    if(typeof global.ECONOMY_HELPERS!=="undefined")global.ECONOMY_HELPERS.addLinhThach(state,-cost);else state.linhThach=Math.max(0,curLt-cost);
    state.garden.unlockedPlots = cur + 1;
    log(`[Dược Viên] Khai khẩn thành công Ô Linh Điền số ${cur + 1} (-${fmtLt(cost)})!`);
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function upgradeSoil(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state || (state.isDead || Number(state.hp) <= 0)) return false;
    normalizeState(state);
    const nextIdx = state.garden.soilLevel; // level is 1-based -> index of next tier
    const nextSoil = SOIL_TIERS[nextIdx];
    if (!nextSoil) return false;
    const curLt = typeof global.ECONOMY_HELPERS !== "undefined" ? global.ECONOMY_HELPERS.getLinhThach(state) : Number(state.linhThach || 0);
    if(!Number.isFinite(Number(nextSoil.cost))||Number(nextSoil.cost)<0||!Number.isFinite(curLt)||curLt<Number(nextSoil.cost)){
      log(`[Dược Viên] Cần ${fmtLt(nextSoil.cost)} để nâng cấp đất lên [${nextSoil.name}].`);
      return false;
    }
    if(typeof global.ECONOMY_HELPERS!=="undefined")global.ECONOMY_HELPERS.addLinhThach(state,-nextSoil.cost);else state.linhThach=Math.max(0,curLt-Number(nextSoil.cost));
    state.garden.soilLevel = nextSoil.level;
    log(`★ [Dược Viên] Nâng cấp Linh Điền thành [${nextSoil.name}] (-${fmtLt(nextSoil.cost)}) — tăng tốc sinh trưởng, sản lượng & đột biến!`);
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return true;
  }

  function pickShopSeeds(state, count = 2) {
    if (typeof global.HERB_DATA === "undefined") return [];
    const floor = getFloor(state);
    // Shop NPC bán Hạt Giống từ Phàm → Linh theo tầng (idx 0..4)
    const maxIdx = Math.min(4, Math.max(1, floor <= 2 ? 2 : (floor <= 4 ? 3 : 4)));
    const pool = global.HERB_DATA.seeds.filter((s) => s.tierIndex <= maxIdx);
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count).map((s) => s.id);
  }

  function rollHerbOrSeedDropFromFoe(foe, state, logFn) {
    if (!foe || !state || (state.isDead || Number(state.hp) <= 0) || typeof global.HERB_DATA === "undefined") return null;
    normalizeState(state);

    const floor = getFloor(state);
    const kind = String(foe.kind || "");
    const isOver = kind.includes("Vượt Cấp");
    const isBoss = kind === "Boss" || isOver;
    const isElite = kind === "Tinh Anh";
    const luckBonus = typeof global.getLuckDropBonus === "function" ? global.getLuckDropBonus(state) : 0;

    const baseChance = isBoss ? 0.36 : (isElite ? 0.22 : 0.13);
    const chance = Math.min(0.75, baseChance * (1 + luckBonus));
    if (Math.random() >= chance) return null;

    // Tôn trọng floorDropCap của TIER_CONFIG (T1–T9 rơi tự nhiên tối đa tới Thánh = idx 9)
    const cap = typeof global.TIER_CONFIG !== "undefined"
      ? global.TIER_CONFIG.getFloorDropCap(floor, "herb", kind)
      : { index: Math.min(9, floor) };
    let maxIdx = Math.max(0, Math.min(9, Number.isFinite(Number(cap?.index)) ? Number(cap.index) : Math.min(9, floor)));

    // Ngoại lệ Boss ẩn / Vượt Cấp T9 có cơ hội nhỏ rơi hạt/thảo Đế → Trường Sinh (idx 10..12)
    if (floor >= 9 && (isOver || foe.isHiddenBoss) && Math.random() < 0.14) {
      maxIdx = Math.random() < 0.30 ? 12 : (Math.random() < 0.55 ? 11 : 10);
    }

    const minIdx = Math.max(0, maxIdx - (isBoss ? 1 : 2));
    const tierIdx = minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1));

    // 55% rơi Hạt Giống (để trồng Dược Viên), 45% rơi trực tiếp Linh Thảo
    const dropSeed = Math.random() < 0.55;
    const picked = dropSeed
      ? global.HERB_DATA.getSeedByTierIndex(tierIdx)
      : global.HERB_DATA.getHerbByTierIndex(tierIdx);
    if (!picked) return null;

    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(picked.id);
    if (typeof logFn === "function") {
      const icon = dropSeed ? "🌱" : "🌿";
      logFn(`${icon} [Linh Dược] Thu được [${picked.name} • ${picked.tier}] từ ${foe.name}!`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return picked;
  }

  const GARDEN_SYSTEM = Object.freeze({
    version: "2.11.0",
    MAX_PLOTS,
    BASE_PLOTS,
    PLOT_UNLOCK_COSTS,
    SOIL_TIERS,
    createDefaultGarden,
    normalizeState,
    getSoilDef,
    getRootGardenAffinity,
    getWeatherGardenBonus,
    getOwnedSeeds,
    getOwnedHerbs,
    getNurtureCost,
    plantSeed,
    nurturePlot,
    onWorldTurnTick,
    harvestPlot,
    harvestAll,
    unlockNextPlot,
    upgradeSoil,
    pickShopSeeds,
    rollHerbOrSeedDropFromFoe
  });

  global.GARDEN_SYSTEM = GARDEN_SYSTEM;
})(typeof window !== "undefined" ? window : globalThis);
