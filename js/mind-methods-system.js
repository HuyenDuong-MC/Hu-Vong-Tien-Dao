/**
 * js/mind-methods-system.js — Logic Thông Thạo Tâm Pháp, Cổng Đột Phá 2 Lớp,
 * Nhịp Đốn Ngộ (deltaTime) & Kế Thừa 15% cùng nhánh (v3.1.1)
 * Tách biệt hoàn toàn lớp Logic khỏi Data (mind-methods-catalog-160.js) & UI (mind-methods-ui.js).
 */
(function (global) {
  "use strict";

  const MASTERY_STAGES = [
    { id: "so-nhap", name: "Sơ Nhập", minPct: 0, maxPct: 24, minRatio: 0, effectMult: 0.40, unlocksBreakthrough: false },
    { id: "tieu-thanh", name: "Tiểu Thành", minPct: 25, maxPct: 54, minRatio: 0.25, effectMult: 0.65, unlocksBreakthrough: false },
    { id: "dai-thanh", name: "Đại Thành", minPct: 55, maxPct: 79, minRatio: 0.55, effectMult: 0.85, unlocksBreakthrough: false },
    { id: "vien-man", name: "Viên Mãn", minPct: 80, maxPct: 99, minRatio: 0.80, effectMult: 1.00, unlocksBreakthrough: true },
    {
      id: "dang-phong",
      name: "Đăng Phong",
      minPct: 100,
      maxPct: 100,
      minRatio: 1.00,
      effectMult: 1.10,
      unlocksBreakthrough: true,
      extraTribulationReducePct: 5,
      extraBacklashReducePct: 5
    }
  ];

  // Quy tắc tích lũy thông thạo hoàn toàn Data-Driven
  const MASTERY_GAIN_RULES = {
    combat: {
      normal: 3,
      elite: 6,
      boss: 12,
      // Suy giảm theo chênh lệch (gradeRank - foeFloor) để chặn farm quái tầng thấp cày max Thánh Phẩm
      floorDecay: [
        { maxDiff: 1, mult: 1.0 },
        { maxDiff: 2, mult: 0.65 },
        { maxDiff: 3, mult: 0.35 },
        { maxDiff: 4, mult: 0.15 },
        { maxDiff: 99, mult: 0.05 }
      ]
    },
    meditation: {
      intervalMs: 60000,       // Mỗi 60s bế quan tích điểm (tính lười, không setInterval)
      pointsPerInterval: 2,
      maxCatchupIntervals: 120,
      cultivateActionBonus: 3
    },
    duplicate: {
      capRatio: 0.18,
      minGain: 8
    },
    fragments: {
      required: 3
    },
    inheritance: {
      ratio: 0.15,
      minSourceRatio: 0.80
    },
    enlightenment: {
      durationSec: 3.0,
      cursorSpeed: 0.92,
      zoneStart: 0.38,
      zoneEnd: 0.62,
      hitMult: 2.5,
      bottleneckMinRatio: 0.75,
      bottleneckMaxRatio: 0.80,
      bossTriggerChance: 0.45,
      bottleneckTriggerChance: 0.55,
      missCooldownMs: 15000
    }
  };

  // Quy tắc rơi Tâm Pháp & Tàn Quyển (Data-Driven)
  // Quái Thường 0% | Tinh Anh 6%/22% | Boss Thường 25% (15% +1 bậc)/55% | Boss Ẩn 85% (40% +1 bậc)/100% (1–2 mảnh)
  const MIND_DROP_RULES = {
    normal:     { bookChance: 0,    fragmentChance: 0,    overGradeChance: 0,    fragmentRange: [0, 0] },
    elite:      { bookChance: 0.06, fragmentChance: 0.22, overGradeChance: 0,    fragmentRange: [1, 1] },
    boss:       { bookChance: 0.25, fragmentChance: 0.55, overGradeChance: 0.15, fragmentRange: [1, 1] },
    hiddenBoss: { bookChance: 0.85, fragmentChance: 1.00, overGradeChance: 0.40, fragmentRange: [1, 2] },
    sameBranchWeight: 0.55
  };

  // Quy tắc Shop NPC: khóa trần Hạ (1) -> Địa (5) mở theo tầng; luôn có 1 bộ Hạ đúng nhánh giá mềm; Huyền (6) -> Thánh (10) KHÔNG bán NPC
  const MIND_SHOP_RULES = {
    maxNpcGradeRank: 5,
    floorMaxGrade: { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 5, 7: 5, 8: 5, 9: 5 },
    rotatingCount: 3,
    starterHaDiscountMult: 0.65,
    basePricesByGrade: { 1: 60, 2: 180, 3: 480, 4: 1200, 5: 2800 }
  };

  // Bảng Cổng Đột Phá: ánh xạ từng cảnh giới (81 tiểu cảnh trải từ Tầng 1–9) sang phẩm Tâm Pháp yêu cầu (1..10)
  const REALM_MIND_GATES = [
    { minIndex: 0, maxIndex: 8, floor: 1, requiredGrade: 1, label: "Tầng 1 • Hạ Phẩm" },
    { minIndex: 9, maxIndex: 17, floor: 2, requiredGrade: 2, label: "Tầng 2 • Trung Phẩm" },
    { minIndex: 18, maxIndex: 26, floor: 3, requiredGrade: 3, label: "Tầng 3 • Thượng Phẩm" },
    { minIndex: 27, maxIndex: 35, floor: 4, requiredGrade: 4, label: "Tầng 4 • Linh Phẩm" },
    { minIndex: 36, maxIndex: 44, floor: 5, requiredGrade: 5, label: "Tầng 5 • Địa Phẩm" },
    { minIndex: 45, maxIndex: 53, floor: 6, requiredGrade: 6, label: "Tầng 6 • Huyền Phẩm" },
    { minIndex: 54, maxIndex: 62, floor: 7, requiredGrade: 7, label: "Tầng 7 • Hoàng Phẩm" },
    { minIndex: 63, maxIndex: 71, floor: 8, requiredGrade: 8, label: "Tầng 8 • Thiên Phẩm" },
    { minIndex: 72, maxIndex: 77, floor: 9, requiredGrade: 9, label: "Tầng 9 (Hạ–Trung) • Tiên Phẩm" },
    { minIndex: 78, maxIndex: 80, floor: 9, requiredGrade: 10, label: "Tầng 9 (Thượng Đỉnh) • Thánh Phẩm" }
  ];

  // Runtime state cho minigame Nhịp Đốn Ngộ (không lưu vào save)
  const enlightenmentRuntime = {
    active: false,
    methodId: null,
    methodName: "",
    baseGain: 0,
    isBottleneck: false,
    duration: MASTERY_GAIN_RULES.enlightenment.durationSec,
    elapsed: 0,
    cursor: 0.08,
    dir: 1,
    zoneStart: MASTERY_GAIN_RULES.enlightenment.zoneStart,
    zoneEnd: MASTERY_GAIN_RULES.enlightenment.zoneEnd,
    cooldownUntil: 0,
    lastResult: null,
    rafId: null,
    lastFrameMs: 0,
    onUpdate: null,
    onFinish: null,
    stateRef: null,
    logFnRef: null
  };

  const _mmf=(v,d=0)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
  function getCatalog() {
    if (typeof MIND_METHODS_CATALOG !== "undefined") return MIND_METHODS_CATALOG;
    return global.MIND_METHODS_CATALOG || null;
  }

  function getGameStateFallback() {
    if (typeof gameState !== "undefined" && gameState) return gameState;
    return global.gameState || null;
  }

  function getSaveFn() {
    if (typeof saveGameState === "function") return saveGameState;
    return typeof global.saveGameState === "function" ? global.saveGameState : null;
  }

  function getSyncStatsFn() {
    if (typeof applyEquipmentStatsAndSync === "function") return applyEquipmentStatsAndSync;
    return typeof global.applyEquipmentStatsAndSync === "function" ? global.applyEquipmentStatsAndSync : null;
  }

  function getCurrentRealmSafe(state) {
    const st = state || getGameStateFallback();
    if (!state || state === getGameStateFallback()) {
      const _r = typeof getCurrentRealm === "function" ? getCurrentRealm() : (typeof global.getCurrentRealm === "function" ? global.getCurrentRealm() : null);
      if (_r) return _r;
    }
    const cd = typeof CULTIVATION_DATA !== "undefined" ? CULTIVATION_DATA : global.CULTIVATION_DATA;
    const rb = cd?.realmsByBranch;
    const branchId = st?.branchId || "luyen-khi";
    const list = (rb && typeof rb === "object" && Object.prototype.hasOwnProperty.call(rb, branchId) ? rb[branchId] : rb?.["luyen-khi"]) || [];
    const idx = list.length ? Math.max(0, Math.min(list.length - 1, Math.floor(_mmf(st?.realmIndex, 0)))) : 0;
    return list[idx] || { name: "Phàm Cảnh", floor: 1, xpReq: 100 };
  }

  function getMindBranchForGameBranch(branchId) {
    if (branchId === "luyen-the" || branchId === "the-tu") return "the-tu";
    if (branchId === "quy-tu") return "quy-tu";
    if (branchId === "kiem-tu") return "kiem-tu";
    return "luyen-khi";
  }

  function normalizeState(state) {
    if (!state || typeof state !== "object") return state;
    const cat = getCatalog();
    const validId=(id)=>typeof id==="string"&&id.trim()&&id!=="__proto__"&&id!=="constructor"&&id!=="prototype"&&(!cat||Boolean(cat.getById(id)));

    const list = Array.isArray(state.mindMethods)
      ? Array.from(new Set(state.mindMethods.filter(validId)))
      : [];
    state.mindMethods = list;

    state.activeMindMethod =
      typeof state.activeMindMethod === "string" && list.includes(state.activeMindMethod)
        ? state.activeMindMethod
        : null;

    const rawMastery = state.mindMethodMastery && typeof state.mindMethodMastery === "object" && !Array.isArray(state.mindMethodMastery)
      ? state.mindMethodMastery
      : {};
    const cleanMastery = {};
    Object.keys(rawMastery).forEach((id) => {
      if (!validId(id)) return;
      const m = cat ? cat.getById(id) : null;
      const cap = m && Number.isFinite(Number(m.cap)) && Number(m.cap) > 0 ? Number(m.cap) : 9999;
      const val = Math.max(0, Math.min(cap, Math.floor(_mmf(rawMastery[id], 0))));
      if (val > 0 || list.includes(id)) cleanMastery[id] = val;
    });
    state.mindMethodMastery = cleanMastery;

    const rawInh = state.mindMethodInherited && typeof state.mindMethodInherited === "object" && !Array.isArray(state.mindMethodInherited)
      ? state.mindMethodInherited
      : {};
    const cleanInh = {};
    Object.keys(rawInh).forEach((id) => {
      if (validId(id) && rawInh[id]) cleanInh[id] = true;
    });
    state.mindMethodInherited = cleanInh;

    const tick = Number(state.mindMethodLastTick);
    state.mindMethodLastTick = Number.isFinite(tick) && tick >= 0 ? Math.floor(tick) : 0;

    const rawFrags = state.mindMethodFragments && typeof state.mindMethodFragments === "object" && !Array.isArray(state.mindMethodFragments)
      ? state.mindMethodFragments
      : {};
    const cleanFrags = {};
    Object.keys(rawFrags).forEach((k) => {
      const rank = /^\d+$/.test(k) ? Number(k) : -1;
      const cnt = Math.max(0, Math.floor(_mmf(rawFrags[k], 0)));
      if (rank >= 1 && rank <= 10 && cnt > 0) cleanFrags[String(rank)] = cnt;
    });
    state.mindMethodFragments = cleanFrags;

    const rawItems = state.mindMethodItems && typeof state.mindMethodItems === "object" && !Array.isArray(state.mindMethodItems)
      ? state.mindMethodItems
      : {};
    const cleanItems = {};
    Object.keys(rawItems).forEach((id) => {
      if (!validId(id)) return;
      const cnt = Math.max(0, Math.floor(_mmf(rawItems[id], 0)));
      if (cnt > 0) cleanItems[id] = cnt;
    });
    state.mindMethodItems = cleanItems;

    return state;
  }

  function getMastery(state, methodId) {
    if (!state || !methodId) return 0;
    const cat = getCatalog();
    const m = cat ? cat.getById(methodId) : null;
    const raw = state.mindMethodMastery && Object.prototype.hasOwnProperty.call(state.mindMethodMastery, methodId) ? Math.max(0, Math.floor(_mmf(state.mindMethodMastery[methodId], 0))) : 0;
    return m ? Math.min(m.cap, raw) : raw;
  }

  function getMasteryStage(mastery, cap) {
    const safeCap = Math.max(1, _mmf(cap, 1));
    const safeVal = Math.max(0, Math.min(safeCap, _mmf(mastery, 0)));
    const ratio = safeVal / safeCap;
    if (safeVal >= safeCap) return MASTERY_STAGES[4]; // Đăng Phong 100%
    if (ratio >= 0.80) return MASTERY_STAGES[3];      // Viên Mãn 80–99%
    if (ratio >= 0.55) return MASTERY_STAGES[2];      // Đại Thành 55–79%
    if (ratio >= 0.25) return MASTERY_STAGES[1];      // Tiểu Thành 25–54%
    return MASTERY_STAGES[0];                         // Sơ Nhập 0–24%
  }

  function getMethodProgress(state, methodId) {
    const cat = getCatalog();
    const method = cat ? cat.getById(methodId) : null;
    if (!method) return null;
    const mastery = getMastery(state, methodId);
    const safeCap = Math.max(1, _mmf(method.cap, 1));
    const ratio = Math.min(1, Math.max(0, mastery / safeCap));
    const pct = mastery >= method.cap ? 100 : Math.min(99, Math.floor(ratio * 100));
    const stage = getMasteryStage(mastery, method.cap);
    return {
      method,
      owned: Boolean(state?.mindMethods?.includes(methodId)),
      active: state?.activeMindMethod === methodId,
      mastery,
      cap: method.cap,
      ratio,
      pct,
      stage,
      vienManTarget: Math.ceil(method.cap * 0.80)
    };
  }

  function getActiveBonuses(state) {
    const empty = {
      activeMethod: null,
      mastery: 0,
      cap: 0,
      ratio: 0,
      pct: 0,
      stage: MASTERY_STAGES[0],
      stats: {
        qiRatePct: 0,
        hpPct: 0,
        defPct: 0,
        atkPct: 0,
        armorPiercePct: 0,
        taintResistPct: 0,
        toxicityReducePct: 0,
        breakthroughBonusPct: 0,
        tribulationReducePct: 0,
        backlashReducePct: 0,
        hpRegenPct: 0,
        lifestealPct: 0,
        critPct: 0,
        critDmgPct: 0,
        taintToAtkPct: 0,
        ghostGainMod: 0,
        bossDmgPct: 0,
        dodgePct: 0
      }
    };
    if (!state || !state.activeMindMethod) return empty;
    const prog = getMethodProgress(state, state.activeMindMethod);
    if (!prog || !prog.owned) return empty;

    const stats = { ...empty.stats };
    const mult = prog.stage.effectMult;
    Object.keys(prog.method.stats || {}).forEach((k) => {
      if (Object.prototype.hasOwnProperty.call(stats, k)) {
        stats[k] = Math.round(_mmf(prog.method.stats[k], 0) * mult * 10) / 10;
      }
    });
    if (prog.stage.id === "dang-phong") {
      stats.tribulationReducePct += Number(prog.stage.extraTribulationReducePct || 0);
      stats.backlashReducePct += Number(prog.stage.extraBacklashReducePct || 0);
    }

    return {
      activeMethod: prog.method,
      mastery: prog.mastery,
      cap: prog.cap,
      ratio: prog.ratio,
      pct: prog.pct,
      stage: prog.stage,
      stats
    };
  }

  function getGateForRealm(realmIndex, realmObj) {
    const idx = Math.max(0, Math.floor(_mmf(realmIndex, 0)));
    const found = REALM_MIND_GATES.find((g) => idx >= g.minIndex && idx <= g.maxIndex);
    if (found) return found;
    const fl = Math.max(1, Math.min(9, Math.floor(_mmf(realmObj?.floor, 1))));
    return REALM_MIND_GATES.find((g) => g.floor === fl) || REALM_MIND_GATES[0];
  }

  // Kiểm tra Điều kiện #1 (Lớp #1) cho Cổng Đột Phá
  function checkBreakthroughGate(state, realmIndexOverride, realmObjOverride) {
    const st = state || getGameStateFallback();
    if (!st) {
      return { ok: false, requiredGrade: 1, requiredGradeName: "Hạ", mindBranch: "luyen-khi", best: null, progressPct: 0, reason: "Chưa có dữ liệu tu sĩ." };
    }
    normalizeState(st);
    const cat = getCatalog();
    const realmIndex = realmIndexOverride != null ? _mmf(realmIndexOverride, _mmf(st.realmIndex, 0)) : _mmf(st.realmIndex, 0);
    const realm = realmObjOverride || getCurrentRealmSafe(st);
    const gate = getGateForRealm(realmIndex, realm);
    const requiredGrade = gate.requiredGrade;
    const gradeObj = cat ? cat.getGrade(requiredGrade) : { rank: requiredGrade, name: `Bậc ${requiredGrade}`, cap: 60 };
    const mindBranch = getMindBranchForGameBranch(st.branchId);
    const branchObj = cat ? cat.getBranch(mindBranch) : { id: mindBranch, name: mindBranch };

    const candidates = st.mindMethods
      .map((id) => getMethodProgress(st, id))
      .filter((p) => p && p.method.branch === mindBranch && p.method.gradeRank >= requiredGrade);

    candidates.sort((a, b) => {
      if (b.ratio !== a.ratio) return b.ratio - a.ratio;
      if (a.active !== b.active) return a.active ? -1 : 1;
      return b.method.gradeRank - a.method.gradeRank;
    });

    const best = candidates[0] || null;
    const ok = Boolean(best && best.stage.unlocksBreakthrough);
    const progressPct = best ? best.pct : 0;
    const reason = ok
      ? `Đạt Điều kiện #1: [${best.method.name} • ${best.method.gradeName}] ${best.stage.name} (${best.mastery}/${best.cap}).`
      : best
      ? `Cần Tâm Pháp ${branchObj.name} từ bậc ${gradeObj.name} trở lên đạt Viên Mãn (80%). Hiện tại [${best.method.name}]: ${best.mastery}/${best.cap} (${best.pct}% • ${best.stage.name}).`
      : `Chưa sở hữu Tâm Pháp nhánh ${branchObj.name} từ bậc ${gradeObj.name} (cần đạt Viên Mãn 80% trước khi Đột Phá).`;

    return {
      ok,
      requiredGrade,
      requiredGradeName: gradeObj.name,
      gateLabel: gate.label,
      mindBranch,
      mindBranchName: branchObj.name,
      best,
      progressPct,
      reason
    };
  }

  function addMastery(state, methodId, rawAmount, logFn, contextLabel = "") {
    if (!state || !methodId) return { added: 0, before: 0, after: 0, stageChanged: false };
    normalizeState(state);
    const cat = getCatalog();
    const method = cat ? cat.getById(methodId) : null;
    if (!method || !state.mindMethods.includes(methodId)) {
      return { added: 0, before: 0, after: 0, stageChanged: false };
    }
    const amount = Math.max(0, Math.floor(_mmf(rawAmount, 0)));
    const before = getMastery(state, methodId);
    const prevStage = getMasteryStage(before, method.cap);
    const after = Math.min(Math.max(1, _mmf(method.cap, 1)), before + amount);
    const added = after - before;
    state.mindMethodMastery[methodId] = after;
    const nextStage = getMasteryStage(after, method.cap);
    const stageChanged = nextStage.id !== prevStage.id;

    if (added > 0 && typeof logFn === "function" && stageChanged) {
      const gateMsg = nextStage.id === "vien-man" ? " — Đã mở Điều kiện #1 Đột Phá!" : "";
      logFn(`★ [Thông Thạo Tâm Pháp] [${method.name}] thăng lên mốc ${nextStage.name} (${after}/${method.cap})${gateMsg}`);
    } else if (added > 0 && typeof logFn === "function" && contextLabel) {
      logFn(`[Tâm Pháp] ${contextLabel}: [${method.name}] +${added} Thông Thạo (${after}/${method.cap}).`);
    }

    if (stageChanged) {
      const syncFn = getSyncStatsFn();
      if (syncFn) syncFn(state, true);
    }
    return { added, before, after, stageChanged, prevStage, nextStage, method };
  }

  // Học Tâm Pháp mới hoặc tự hấp thụ bản trùng thành điểm Thông Thạo
  function learnMindMethod(methodId, state, logFn, sourceLabel = "Cơ duyên") {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat || !methodId) return { ok: false, duplicate: false };
    normalizeState(st);
    const method = cat.getById(methodId);
    if (!method) return { ok: false, duplicate: false };

    if (st.mindMethods.includes(methodId)) {
      const dupGain = Math.max(
        MASTERY_GAIN_RULES.duplicate.minGain,
        Math.round(method.cap * MASTERY_GAIN_RULES.duplicate.capRatio)
      );
      const res = addMastery(st, methodId, dupGain, logFn);
      if (typeof logFn === "function") {
        logFn(`[${sourceLabel}] Hấp thụ bản trùng [${method.name} • ${method.gradeName}] → +${res.added} Thông Thạo (${res.after}/${method.cap}).`);
      }
      const saveFn = getSaveFn();
      if (saveFn) saveFn(st);
      return { ok: true, duplicate: true, method, added: res.added, mastery: res.after };
    }

    st.mindMethods.push(methodId);
    if (st.mindMethodMastery[methodId] == null) st.mindMethodMastery[methodId] = 0;

    let autoEquipped = false;
    const myBranch = getMindBranchForGameBranch(st.branchId);
    if (!st.activeMindMethod && method.branch === myBranch) {
      autoEquipped = Boolean(equipMindMethod(methodId, st, logFn)?.ok);
    }

    if (typeof logFn === "function") {
      logFn(`★ [${sourceLabel}] Lĩnh ngộ Tâm Pháp [${method.name} • ${method.gradeName} • ${method.branchName}]${autoEquipped ? " (tự động vận chuyển)" : ""}.`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return { ok: true, duplicate: false, autoEquipped, method };
  }

  // Nâng cấp 2: Trang bị Tâm Pháp + Kế thừa 15% cùng nhánh (đúng 1 lần/bộ)
  function equipMindMethod(methodId, state, logFn) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || st.isDead || Number(st.hp) <= 0 || !cat || !methodId) return { ok: false, inherited: false, bonus: 0 };
    normalizeState(st);
    const method = cat.getById(methodId);
    if (!method || !st.mindMethods.includes(methodId)) {
      return { ok: false, inherited: false, bonus: 0, reason: "Chưa sở hữu Tâm Pháp này." };
    }

    const myBranch = getMindBranchForGameBranch(st.branchId);
    if (method.branch !== myBranch) {
      const msg = `Tâm Pháp [${method.name}] thuộc nhánh ${method.branchName}, không tương thích nhánh hiện tại.`;
      if (typeof logFn === "function") logFn(`[Tâm Pháp] ${msg}`);
      return { ok: false, inherited: false, bonus: 0, reason: msg };
    }

    st.activeMindMethod = methodId;
    if (!st.mindMethodLastTick) st.mindMethodLastTick = Date.now();

    let inherited = false;
    let bonus = 0;
    if (!st.mindMethodInherited[methodId]) {
      const hasLowerMastered = st.mindMethods.some((otherId) => {
        if (otherId === methodId) return false;
        const other = cat.getById(otherId);
        if (!other || other.branch !== method.branch || other.gradeRank >= method.gradeRank) return false;
        const otherMastery = getMastery(st, otherId);
        return _mmf(other.cap, 0) > 0 && otherMastery / other.cap >= MASTERY_GAIN_RULES.inheritance.minSourceRatio;
      });

      if (hasLowerMastered) {
        bonus = Math.floor(method.cap * MASTERY_GAIN_RULES.inheritance.ratio);
        st.mindMethodInherited[methodId] = true;
        if (bonus > 0) {
          addMastery(st, methodId, bonus, logFn);
          inherited = true;
          if (typeof logFn === "function") {
            logFn(`★ [Kế Thừa Tâm Pháp] Cùng nhánh ${method.branchName} đã có bộ bậc thấp Viên Mãn → [${method.name}] nhận khởi điểm +${bonus} Thông Thạo (15% cap, chỉ kế thừa 1 lần).`);
          }
        }
      }
    }

    const syncFn = getSyncStatsFn();
    if (syncFn) syncFn(st, true);
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return { ok: true, inherited, bonus, method };
  }

  function unequipMindMethod(state, logFn) {
    const st = state || getGameStateFallback();
    if (!st || st.isDead || Number(st.hp) <= 0) return false;
    normalizeState(st);
    if (!st.activeMindMethod) return false;
    st.activeMindMethod = null;
    const syncFn = getSyncStatsFn();
    if (syncFn) syncFn(st, true);
    if (typeof logFn === "function") logFn("[Tâm Pháp] Đã tạm ngưng vận chuyển Tâm Pháp chủ tu.");
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return true;
  }

  // Nhận bộ nhập môn Hạ Phẩm nếu chưa có Tâm Pháp nào cùng nhánh
  function claimStarterMindMethod(state, logFn) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat) return { ok: false };
    normalizeState(st);
    const myBranch = getMindBranchForGameBranch(st.branchId);
    const alreadyHas = st.mindMethods.some((id) => cat.getById(id)?.branch === myBranch);
    if (alreadyHas) return { ok: false, reason: "Đã sở hữu Tâm Pháp cùng nhánh." };
    const starter = cat.getByBranchAndGrade(myBranch, 1)[0];
    if (!starter) return { ok: false };
    return learnMindMethod(starter.id, st, logFn, "Nhập Môn Tâm Pháp");
  }

  // Suy giảm thông thạo khi đánh quái tầng thấp hơn phẩm Tâm Pháp
  function getFloorDecayMultiplier(gradeRank, foeFloor) {
    const diff = _mmf(gradeRank, 1) - _mmf(foeFloor, 1);
    const table = MASTERY_GAIN_RULES.combat.floorDecay;
    for (let i = 0; i < table.length; i++) {
      if (diff <= table[i].maxDiff) return table[i].mult;
    }
    return 0.05;
  }

  function pickWeightedDropBranch(myBranch) {
    const all = ["luyen-khi", "the-tu", "quy-tu", "kiem-tu"];
    if (Math.random() < MIND_DROP_RULES.sameBranchWeight) return myBranch;
    const others = all.filter((b) => b !== myBranch);
    return others[Math.floor(Math.random() * others.length)];
  }

  // Túi Bí Kíp Tâm Pháp (mindMethodItems): lưu sách rơi/mua để người chơi tự chọn Học / Hấp thụ / Giữ bán Chợ
  function addMindMethodItem(methodId, qty = 1, state, logFn, sourceLabel = "Cơ duyên") {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    const count = Math.max(1, Math.floor(_mmf(qty, 1)));
    if (!st || !cat || !methodId) return { ok: false };
    normalizeState(st);
    const method = cat.getById(methodId);
    if (!method) return { ok: false };

    st.mindMethodItems[methodId] = Math.max(0, Math.floor(_mmf(st.mindMethodItems[methodId], 0))) + count;
    const owned = st.mindMethods.includes(methodId);
    if (typeof logFn === "function") {
      const hint = owned
        ? "Đã sở hữu — chọn [Hấp thụ +Thông Thạo] hoặc [Giữ lại bán Chợ] ở Túi Bí Kíp."
        : "Đã cất vào Túi Bí Kíp — mở tab Tu Luyện để [Học].";
      logFn(`★ [${sourceLabel}] Nhận Bí Kíp [${method.name} • ${method.gradeName} • ${method.branchName}] ×${count}. ${hint}`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return { ok: true, method, owned, bagCount: st.mindMethodItems[methodId] };
  }

  function useMindMethodItem(methodId, mode, state, logFn) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || st.isDead || Number(st.hp) <= 0 || !cat || !methodId) return { ok: false, reason: "Dữ liệu không hợp lệ." };
    normalizeState(st);
    const method = cat.getById(methodId);
    const have = Math.max(0, Math.floor(_mmf(st.mindMethodItems[methodId], 0)));
    if (!method || have <= 0) return { ok: false, reason: "Không có Bí Kíp này trong túi." };

    const owned = st.mindMethods.includes(methodId);
    if (mode === "keep") {
      if (typeof logFn === "function") {
        logFn(`[Túi Bí Kíp] Đã giữ lại [${method.name} • ${method.gradeName}] ×${have} để giao dịch / bán Chợ.`);
      }
      return { ok: true, mode: "keep", method, remaining: have };
    }

    if (mode === "learn") {
      if (owned) return { ok: false, reason: "Đã học Tâm Pháp này, hãy chọn Hấp thụ hoặc Giữ lại bán Chợ." };
      st.mindMethodItems[methodId] = have - 1;
      if (st.mindMethodItems[methodId] <= 0) delete st.mindMethodItems[methodId];
      const res = learnMindMethod(methodId, st, logFn, "Học từ Túi Bí Kíp");
      if (!res?.ok) { st.mindMethodItems[methodId] = have; return { ok: false, reason: "Không thể học Bí Kíp lúc này.", learnResult: res }; }
      return { ok: true, mode: "learn", method, remaining: Math.max(0, Math.floor(_mmf(st.mindMethodItems[methodId], 0))), learnResult: res };
    }

    if (mode === "absorb") {
      if (!owned) return { ok: false, reason: "Chưa học Tâm Pháp này — cần [Học] trước khi hấp thụ bản trùng." };
      st.mindMethodItems[methodId] = have - 1;
      if (st.mindMethodItems[methodId] <= 0) delete st.mindMethodItems[methodId];
      const dupGain = Math.max(
        MASTERY_GAIN_RULES.duplicate.minGain,
        Math.round(method.cap * MASTERY_GAIN_RULES.duplicate.capRatio)
      );
      const res = addMastery(st, methodId, dupGain, logFn);
      if (typeof logFn === "function") {
        logFn(`[Hấp Thụ Bí Kíp] Hấp thụ bản trùng [${method.name} • ${method.gradeName}] → +${res.added} Thông Thạo (${res.after}/${method.cap}).`);
      }
      const saveFn = getSaveFn();
      if (saveFn) saveFn(st);
      return { ok: true, mode: "absorb", method, added: res.added, mastery: res.after, remaining: Number(st.mindMethodItems[methodId] || 0) };
    }

    return { ok: false, reason: "Thao tác không hợp lệ." };
  }

  // Shop NPC: khóa trần Hạ (1) -> Địa (5) mở theo tầng; luôn có 1 bộ Hạ đúng nhánh giá mềm; Huyền (6) -> Thánh (10) KHÔNG bán NPC
  function getShopMaxGradeForFloor(floor) {
    const fl = Math.max(1, Math.min(9, Math.floor(_mmf(floor, 1))));
    const mapped = _mmf(MIND_SHOP_RULES.floorMaxGrade[fl], 1);
    return Math.max(1, Math.min(MIND_SHOP_RULES.maxNpcGradeRank, mapped));
  }

  function getMindMethodShopPrice(methodId, opts = {}) {
    const cat = getCatalog();
    const method = cat ? cat.getById(methodId) : null;
    if (!method || method.gradeRank > MIND_SHOP_RULES.maxNpcGradeRank) return null;
    const base = _mmf(MIND_SHOP_RULES.basePricesByGrade[method.gradeRank], 60);
    if (opts.isStarterSlot && method.gradeRank === 1) {
      return Math.max(1, Math.round(base * MIND_SHOP_RULES.starterHaDiscountMult));
    }
    return base;
  }

  function pickShopMindMethods(state, count = MIND_SHOP_RULES.rotatingCount) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat) return [];
    normalizeState(st);

    const total = Math.min(12, Math.max(1, Math.floor(_mmf(count, MIND_SHOP_RULES.rotatingCount))));
    const realm = getCurrentRealmSafe(st);
    const maxGrade = getShopMaxGradeForFloor(realm.floor);
    const myBranch = getMindBranchForGameBranch(st.branchId);
    const picked = [];

    // Slot 0: luôn đảm bảo có 1 bộ Hạ (1) đúng nhánh đang tu với giá mềm
    const haMyBranch = cat.getByBranchAndGrade(myBranch, 1);
    const haUnowned = haMyBranch.filter((m) => !st.mindMethods.includes(m.id));
    const slot0Pool = haUnowned.length ? haUnowned : haMyBranch;
    if (slot0Pool.length) {
      picked.push(slot0Pool[Math.floor(Math.random() * slot0Pool.length)].id);
    }

    // Các suất xoay vòng tiếp theo: bậc 1..maxGrade (tối đa Địa = 5, TUYỆT ĐỐI không vượt trần 5)
    const eligible = (Array.isArray(cat.list) ? cat.list : []).filter(
      (m) => m.gradeRank >= 1 && m.gradeRank <= maxGrade && m.gradeRank <= MIND_SHOP_RULES.maxNpcGradeRank
    );
    let guard = 0;
    while (picked.length < total && guard < 40) {
      guard += 1;
      const wantBranch = pickWeightedDropBranch(myBranch);
      const wantGrade = maxGrade > 1 && Math.random() < 0.72
        ? Math.max(2, Math.min(maxGrade, maxGrade - (Math.random() < 0.4 ? 1 : 0)))
        : 1 + Math.floor(Math.random() * maxGrade);
      let pool = eligible.filter(
        (m) => m.branch === wantBranch && m.gradeRank === wantGrade && !picked.includes(m.id)
      );
      if (!pool.length) {
        pool = eligible.filter((m) => !picked.includes(m.id));
      }
      if (!pool.length) break;
      picked.push(pool[Math.floor(Math.random() * pool.length)].id);
    }

    return picked;
  }

  // Thực chiến: hạ quái / Tinh Anh / Boss Thường / Boss Ẩn → Thông Thạo + Drop theo MIND_DROP_RULES + Nhịp Đốn Ngộ
  function onFoeKilled(foe, state, logFn) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !foe || !cat || st.isDead || Number(st.hp) <= 0) return null;
    normalizeState(st);

    const kind = String(foe.kind || "");
    const isHiddenBoss = Boolean(foe.isHiddenBoss) || kind.includes("Boss Ẩn") || kind.includes("Vượt Cấp");
    const isBoss = !isHiddenBoss && kind === "Boss";
    const isElite = !isHiddenBoss && !isBoss && kind === "Tinh Anh";
    const dropTier = isHiddenBoss ? "hiddenBoss" : isBoss ? "boss" : isElite ? "elite" : "normal";
    const dropRule = MIND_DROP_RULES[dropTier];

    const realm = getCurrentRealmSafe(st);
    const foeFloor = Math.max(1, Math.min(10, Math.floor(_mmf(foe.floor || realm?.floor, 1))));

    let masteryGain = 0;
    let enlightenmentTriggered = false;

    // 1. Tích lũy thông thạo cho Tâm Pháp đang vận chuyển (có suy giảm theo tầng)
    if (st.activeMindMethod) {
      const active = cat.getById(st.activeMindMethod);
      if (active) {
        const base = (isBoss || isHiddenBoss)
          ? MASTERY_GAIN_RULES.combat.boss
          : isElite
          ? MASTERY_GAIN_RULES.combat.elite
          : MASTERY_GAIN_RULES.combat.normal;
        const mult = getFloorDecayMultiplier(active.gradeRank, foeFloor);
        const diff = active.gradeRank - foeFloor;
        const raw = base * mult;
        const pts = diff <= 3 ? Math.max(1, Math.round(raw)) : Math.floor(raw);
        if (pts > 0) {
          const res = addMastery(st, active.id, pts, logFn);
          masteryGain = res.added;
        }
        // Kiểm tra kích hoạt Nhịp Đốn Ngộ
        const prog = getMethodProgress(st, active.id);
        if (prog && prog.mastery < prog.cap) {
          const inBottleneck =
            prog.ratio >= MASTERY_GAIN_RULES.enlightenment.bottleneckMinRatio &&
            prog.ratio < MASTERY_GAIN_RULES.enlightenment.bottleneckMaxRatio;
          if ((isBoss || isHiddenBoss) && Math.random() < MASTERY_GAIN_RULES.enlightenment.bossTriggerChance) {
            enlightenmentTriggered = Boolean(startEnlightenment(st, { source: "boss", logFn }).ok);
          } else if (inBottleneck && Math.random() < MASTERY_GAIN_RULES.enlightenment.bottleneckTriggerChance) {
            enlightenmentTriggered = Boolean(startEnlightenment(st, { source: "bottleneck", logFn }).ok);
          }
        }
      }
    }

    // 2. Drop Tàn Quyển Tâm Pháp theo MIND_DROP_RULES (Quái Thường = 0%)
    const baseGrade = Math.max(1, Math.min(10, foeFloor));
    let droppedFragmentGrade = 0;
    let droppedFragmentCount = 0;
    if (dropRule.fragmentChance > 0 && Math.random() < dropRule.fragmentChance) {
      const [minF, maxF] = dropRule.fragmentRange || [1, 1];
      const count = minF + Math.floor(Math.random() * (maxF - minF + 1));
      const fragGrade = dropRule.overGradeChance > 0 && Math.random() < dropRule.overGradeChance
        ? Math.min(10, baseGrade + 1)
        : baseGrade;
      const k = String(fragGrade);
      st.mindMethodFragments[k] = Math.max(0, Math.floor(_mmf(st.mindMethodFragments[k], 0))) + count;
      droppedFragmentGrade = fragGrade;
      droppedFragmentCount = count;
      const gObj = cat.getGrade(fragGrade);
      if (typeof logFn === "function") {
        const req = MASTERY_GAIN_RULES.fragments.required;
        const cur = st.mindMethodFragments[k];
        logFn(`★ [Tàn Quyển Tâm Pháp] Thu thập +${count} Tàn Quyển bậc ${gObj.name} (${cur}/${req}).`);
      }
    }

    // 3. Drop Bí Kíp Tâm Pháp vào túi mindMethodItems (Quái Thường = 0%, trọng số 55% đúng nhánh)
    let droppedMethod = null;
    if (dropRule.bookChance > 0 && Math.random() < dropRule.bookChance) {
      const overUp = dropRule.overGradeChance > 0 && Math.random() < dropRule.overGradeChance;
      const bookGrade = overUp ? Math.min(10, baseGrade + 1) : baseGrade;
      const myBranch = getMindBranchForGameBranch(st.branchId);
      const chosenBranch = pickWeightedDropBranch(myBranch);
      const pool = cat.getByBranchAndGrade(chosenBranch, bookGrade);
      if (pool.length) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        addMindMethodItem(picked.id, 1, st, logFn, `Chiến lợi phẩm ${foe.name}`);
        droppedMethod = picked;
      }
    }

    const saveFn = getSaveFn();
    if (saveFn && (masteryGain > 0 || droppedFragmentCount > 0)) saveFn(st);
    return {
      dropTier,
      masteryGain,
      enlightenmentTriggered,
      droppedFragmentGrade,
      droppedFragmentCount,
      droppedMethod
    };
  }

  // Vận công / bế quan tính lười theo chênh lệch thời gian (KHÔNG dùng setInterval)
  function syncMeditationProgress(state, nowMs = Date.now(), logFn = null, actionBonus = false) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat || st.isDead || Number(st.hp) <= 0) return { gained: 0, intervals: 0 };
    normalizeState(st);

    const now = Math.max(0, Math.floor(_mmf(nowMs, Date.now())));
    if (!st.activeMindMethod) {
      st.mindMethodLastTick = now;
      return { gained: 0, intervals: 0 };
    }

    let totalGain = 0;
    let intervals = 0;
    if (st.mindMethodLastTick > 0 && now > st.mindMethodLastTick) {
      const elapsed = now - st.mindMethodLastTick;
      const stepMs = MASTERY_GAIN_RULES.meditation.intervalMs;
      intervals = Math.min(
        MASTERY_GAIN_RULES.meditation.maxCatchupIntervals,
        Math.floor(elapsed / stepMs)
      );
      if (intervals > 0) {
        totalGain += intervals * MASTERY_GAIN_RULES.meditation.pointsPerInterval;
        st.mindMethodLastTick += intervals * stepMs;
      }
    } else {
      st.mindMethodLastTick = now;
    }

    if (actionBonus) {
      totalGain += MASTERY_GAIN_RULES.meditation.cultivateActionBonus;
    }

    let added = 0;
    if (totalGain > 0) {
      const res = addMastery(st, st.activeMindMethod, totalGain, logFn);
      added = res.added;
    }

    // Nếu chạm cận Viên Mãn (75–79%) khi vận công -> có xác suất mở Nhịp Đốn Ngộ
    if (actionBonus) {
      const prog = getMethodProgress(st, st.activeMindMethod);
      if (
        prog &&
        prog.ratio >= MASTERY_GAIN_RULES.enlightenment.bottleneckMinRatio &&
        prog.ratio < MASTERY_GAIN_RULES.enlightenment.bottleneckMaxRatio &&
        Math.random() < MASTERY_GAIN_RULES.enlightenment.bottleneckTriggerChance
      ) {
        startEnlightenment(st, { source: "bottleneck", logFn });
      }
    }

    return { gained: added, intervals };
  }

  // Chống kẹt RNG: ghép 3 Tàn Quyển cùng bậc -> cam kết Tâm Pháp đúng nhánh ở bậc đó
  function combineFragments(gradeRank, state, logFn) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat || st.isDead || Number(st.hp) <= 0) return { ok: false, reason: "Không thể ghép lúc này." };
    normalizeState(st);

    const rank = gradeRank == null || gradeRank === "" || typeof gradeRank === "boolean" || !Number.isInteger(Number(gradeRank)) ? -1 : Number(gradeRank);
    const grade = cat.getGrade(rank);
    if (!grade) return { ok: false, reason: "Bậc Tâm Pháp không hợp lệ." };

    const req = MASTERY_GAIN_RULES.fragments.required;
    const key = String(rank);
    const have = Math.max(0, Math.floor(_mmf(st.mindMethodFragments[key], 0)));
    if (have < req) {
      const msg = `Cần đủ ${req} Tàn Quyển bậc ${grade.name} (hiện có ${have}).`;
      if (typeof logFn === "function") logFn(`[Ghép Tàn Quyển] ${msg}`);
      return { ok: false, reason: msg };
    }

    const myBranch = getMindBranchForGameBranch(st.branchId);
    const candidates = cat.getByBranchAndGrade(myBranch, rank);
    if (!candidates.length) return { ok: false, reason: "Không tìm thấy Tâm Pháp phù hợp." };

    st.mindMethodFragments[key] = have - req;
    if (st.mindMethodFragments[key] <= 0) delete st.mindMethodFragments[key];

    const unowned = candidates.filter((m) => !st.mindMethods.includes(m.id));
    if (unowned.length > 0) {
      const picked = unowned[Math.floor(Math.random() * unowned.length)];
      const res = learnMindMethod(picked.id, st, logFn, `Ghép ${req} Tàn Quyển ${grade.name}`);
      if (!res?.ok) { st.mindMethodFragments[key] = have; return { ok: false, reason: "Không thể học Tâm Pháp lúc này.", learnResult: res }; }
      return { ok: true, convertedToMastery: false, method: picked, learnResult: res };
    }

    // Đã sở hữu đủ 4 bộ bậc đó -> quy đổi điểm thông thạo cho bộ cùng bậc chưa max (ưu tiên active)
    const activeMatch = candidates.find((m) => m.id === st.activeMindMethod && getMastery(st, m.id) < m.cap);
    const target =
      activeMatch ||
      candidates.slice().sort((a, b) => getMastery(st, a.id) - getMastery(st, b.id))[0];
    const pts = Math.max(MASTERY_GAIN_RULES.duplicate.minGain, Math.round(target.cap * 0.22));
    const res = addMastery(st, target.id, pts, logFn);
    if (typeof logFn === "function") {
      logFn(`[Ghép Tàn Quyển ${grade.name}] Đã đủ cả 4 bộ cùng nhánh → quy đổi +${res.added} Thông Thạo cho [${target.name}] (${res.after}/${target.cap}).`);
    }
    const saveFn = getSaveFn();
    if (saveFn) saveFn(st);
    return { ok: true, convertedToMastery: true, method: target, added: res.added, mastery: res.after };
  }

  // =========================================================================
  // NÂNG CẤP 1 — NHỊP ĐỐN NGỘ (Phá bình cảnh, 3 giây tính hoàn toàn bằng dt)
  // =========================================================================
  function stopEnlightenmentLoop() {
    if (enlightenmentRuntime.rafId != null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(enlightenmentRuntime.rafId);
    }
    enlightenmentRuntime.rafId = null;
    enlightenmentRuntime.lastFrameMs = 0;
  }

  function startEnlightenment(state, opts = {}) {
    const st = state || getGameStateFallback();
    const cat = getCatalog();
    if (!st || !cat || st.isDead || Number(st.hp) <= 0) return { ok: false, reason: "Không thể kích hoạt Đốn Ngộ." };
    normalizeState(st);

    const now = _mmf(opts.nowMs, Date.now());
    if (enlightenmentRuntime.active) return { ok: false, reason: "Đang trong Nhịp Đốn Ngộ." };
    if (!opts.force && now < enlightenmentRuntime.cooldownUntil) {
      return { ok: false, reason: "Đang hồi chiêu Nhịp Đốn Ngộ.", cooldownMs: enlightenmentRuntime.cooldownUntil - now };
    }

    const methodId = opts.methodId || st.activeMindMethod;
    const prog = getMethodProgress(st, methodId);
    if (!prog || !prog.owned) return { ok: false, reason: "Chưa vận chuyển Tâm Pháp." };
    if (prog.mastery >= prog.cap) return { ok: false, reason: "Tâm Pháp đã đạt Đăng Phong." };

    const cfg = MASTERY_GAIN_RULES.enlightenment;
    const isBottleneck =
      prog.ratio >= cfg.bottleneckMinRatio && prog.ratio < cfg.bottleneckMaxRatio;

    stopEnlightenmentLoop();
    enlightenmentRuntime.active = true;
    enlightenmentRuntime.methodId = prog.method.id;
    enlightenmentRuntime.methodName = prog.method.name;
    enlightenmentRuntime.baseGain = Math.max(6, Math.round(prog.cap * 0.08));
    enlightenmentRuntime.isBottleneck = isBottleneck;
    enlightenmentRuntime.duration = cfg.durationSec;
    enlightenmentRuntime.elapsed = 0;
    enlightenmentRuntime.cursor = 0.08;
    enlightenmentRuntime.dir = 1;
    enlightenmentRuntime.zoneStart = cfg.zoneStart;
    enlightenmentRuntime.zoneEnd = cfg.zoneEnd;
    enlightenmentRuntime.lastResult = null;
    enlightenmentRuntime.stateRef = st;
    enlightenmentRuntime.logFnRef = typeof opts.logFn === "function" ? opts.logFn : null;

    if (typeof enlightenmentRuntime.logFnRef === "function") {
      enlightenmentRuntime.logFnRef(
        `⚡ [Nhịp Đốn Ngộ] Linh quang chợt lóe với [${prog.method.name}]! Canh đúng vùng sáng trong 3 giây để phá bình cảnh!`
      );
    }

    if (!opts.manualStep && typeof requestAnimationFrame === "function") {
      enlightenmentRuntime.lastFrameMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      const loop = (ts) => {
        if (!enlightenmentRuntime.active) return;
        const dt = Math.min(0.05, Math.max(0, _mmf((ts - enlightenmentRuntime.lastFrameMs) / 1000, 0)));
        enlightenmentRuntime.lastFrameMs = ts;
        stepSimulation(dt);
        if (typeof enlightenmentRuntime.onUpdate === "function") {
          enlightenmentRuntime.onUpdate(getEnlightenmentState());
        }
        if (enlightenmentRuntime.active) {
          enlightenmentRuntime.rafId = requestAnimationFrame(loop);
        }
      };
      enlightenmentRuntime.rafId = requestAnimationFrame(loop);
    }

    return { ok: true, state: getEnlightenmentState() };
  }

  // Hàm bước mô phỏng thuần theo deltaTime (giây) — dễ kiểm thử trong Node không cần DOM/RAF
  function stepSimulation(dtSec, nowMs = Date.now()) {
    if (!enlightenmentRuntime.active) return getEnlightenmentState();
    const dt = Math.min(enlightenmentRuntime.duration + 0.1, Math.max(0, _mmf(dtSec, 0)));
    const speed = MASTERY_GAIN_RULES.enlightenment.cursorSpeed;

    enlightenmentRuntime.elapsed += dt;
    let nextPos = enlightenmentRuntime.cursor + enlightenmentRuntime.dir * speed * dt;
    while (nextPos > 1 || nextPos < 0) {
      if (nextPos > 1) {
        nextPos = 2 - nextPos;
        enlightenmentRuntime.dir = -1;
      } else if (nextPos < 0) {
        nextPos = -nextPos;
        enlightenmentRuntime.dir = 1;
      }
    }
    enlightenmentRuntime.cursor = nextPos;

    if (enlightenmentRuntime.elapsed >= enlightenmentRuntime.duration) {
      finishEnlightenmentMiss(nowMs, "Hết nhịp 3 giây");
    }
    return getEnlightenmentState();
  }

  function finishEnlightenmentMiss(nowMs = Date.now(), reason = "Hụt nhịp") {
    const logFn = enlightenmentRuntime.logFnRef;
    const methodName = enlightenmentRuntime.methodName;
    stopEnlightenmentLoop();
    enlightenmentRuntime.active = false;
    enlightenmentRuntime.cooldownUntil = _mmf(nowMs, Date.now()) + MASTERY_GAIN_RULES.enlightenment.missCooldownMs;
    enlightenmentRuntime.lastResult = {
      hit: false,
      gained: 0,
      reason,
      cooldownMs: MASTERY_GAIN_RULES.enlightenment.missCooldownMs
    };
    if (typeof logFn === "function") {
      logFn(`[Nhịp Đốn Ngộ] ${reason} với [${methodName}] — hồi chiêu ngắn ${Math.round(MASTERY_GAIN_RULES.enlightenment.missCooldownMs / 1000)}s, tiến độ thông thạo giữ nguyên.`);
    }
    if (typeof enlightenmentRuntime.onFinish === "function") {
      enlightenmentRuntime.onFinish(enlightenmentRuntime.lastResult);
    }
    return enlightenmentRuntime.lastResult;
  }

  function attemptEnlightenmentBeat(state, logFn, nowMs = Date.now()) {
    if (!enlightenmentRuntime.active) return { ok: false, hit: false, reason: "Không có Nhịp Đốn Ngộ đang mở." };
    const st = state || enlightenmentRuntime.stateRef || getGameStateFallback();
    if (!st || st.isDead || Number(st.hp) <= 0) { cancelEnlightenment(); return { ok: false, hit: false, reason: "Không thể Đốn Ngộ lúc này." }; }
    const log = typeof logFn === "function" ? logFn : enlightenmentRuntime.logFnRef;
    const pos = enlightenmentRuntime.cursor;
    const inZone = pos >= enlightenmentRuntime.zoneStart && pos <= enlightenmentRuntime.zoneEnd;

    if (!inZone) {
      const miss = finishEnlightenmentMiss(nowMs, "Chạm trượt vùng sáng");
      return { ok: true, ...miss };
    }

    const methodId = enlightenmentRuntime.methodId;
    const prog = getMethodProgress(st, methodId);
    if (!prog || !prog.owned) { cancelEnlightenment(); return { ok: false, hit: false, reason: "Tâm Pháp không còn hợp lệ." }; }
    const boosted = Math.round(enlightenmentRuntime.baseGain * MASTERY_GAIN_RULES.enlightenment.hitMult);
    let targetGain = boosted;
    let brokeBottleneck = false;
    if (prog && enlightenmentRuntime.isBottleneck && prog.mastery < prog.vienManTarget) {
      const needed = prog.vienManTarget - prog.mastery;
      if (needed > targetGain) targetGain = needed;
      brokeBottleneck = true;
    }

    const res = addMastery(st, methodId, targetGain, log);
    stopEnlightenmentLoop();
    enlightenmentRuntime.active = false;
    enlightenmentRuntime.lastResult = {
      hit: true,
      gained: res.added,
      brokeBottleneck,
      after: res.after,
      stage: res.nextStage
    };
    if (typeof log === "function") {
      const extra = brokeBottleneck ? " — Phá thẳng nút thắt lên mốc Viên Mãn!" : " (x2.5 Thông Thạo)!";
      log(`★ [Nhịp Đốn Ngộ THÀNH CÔNG] [${enlightenmentRuntime.methodName}] +${res.added} Thông Thạo${extra}`);
    }
    const saveFn = getSaveFn();
    if (saveFn && st) saveFn(st);
    if (typeof enlightenmentRuntime.onFinish === "function") {
      enlightenmentRuntime.onFinish(enlightenmentRuntime.lastResult);
    }
    return { ok: true, ...enlightenmentRuntime.lastResult };
  }

  function cancelEnlightenment() {
    stopEnlightenmentLoop();
    enlightenmentRuntime.active = false;
    enlightenmentRuntime.onUpdate = null;
    enlightenmentRuntime.onFinish = null;
    enlightenmentRuntime.stateRef = null;
    enlightenmentRuntime.logFnRef = null;
  }

  function setEnlightenmentCallbacks(onUpdate, onFinish) {
    enlightenmentRuntime.onUpdate = typeof onUpdate === "function" ? onUpdate : null;
    enlightenmentRuntime.onFinish = typeof onFinish === "function" ? onFinish : null;
  }

  function getEnlightenmentState(nowMs = Date.now()) {
    return {
      active: enlightenmentRuntime.active,
      methodId: enlightenmentRuntime.methodId,
      methodName: enlightenmentRuntime.methodName,
      isBottleneck: enlightenmentRuntime.isBottleneck,
      duration: enlightenmentRuntime.duration,
      elapsed: enlightenmentRuntime.elapsed,
      remaining: Math.max(0, enlightenmentRuntime.duration - enlightenmentRuntime.elapsed),
      cursor: enlightenmentRuntime.cursor,
      zoneStart: enlightenmentRuntime.zoneStart,
      zoneEnd: enlightenmentRuntime.zoneEnd,
      cooldownRemainingMs: Math.max(0, enlightenmentRuntime.cooldownUntil - _mmf(nowMs, Date.now())),
      lastResult: enlightenmentRuntime.lastResult
    };
  }

  global.MIND_METHODS_SYSTEM = {
    version: "3.1.1",
    MASTERY_STAGES,
    MASTERY_GAIN_RULES,
    MIND_DROP_RULES,
    MIND_SHOP_RULES,
    REALM_MIND_GATES,
    getMindBranchForGameBranch,
    normalizeState,
    getMastery,
    getMasteryStage,
    getMethodProgress,
    getActiveBonuses,
    getGateForRealm,
    checkBreakthroughGate,
    addMastery,
    learnMindMethod,
    equipMindMethod,
    unequipMindMethod,
    claimStarterMindMethod,
    addMindMethodItem,
    useMindMethodItem,
    getShopMaxGradeForFloor,
    getMindMethodShopPrice,
    pickShopMindMethods,
    getFloorDecayMultiplier,
    onFoeKilled,
    syncMeditationProgress,
    combineFragments,
    startEnlightenment,
    stepSimulation,
    attemptEnlightenmentBeat,
    cancelEnlightenment,
    setEnlightenmentCallbacks,
    getEnlightenmentState
  };
})(typeof window !== "undefined" ? window : globalThis);
