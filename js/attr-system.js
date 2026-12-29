/*
 * js/attr-system.js — Hệ Thống Quy Đổi 8 Chỉ Số Thực Chiến & Mốc Cộng Hưởng (v2.5.0)
 * Kiến trúc Data-Driven, an toàn 100% file save cũ (không thêm/đổi khóa trong gameState.attrs):
 *  - Công thức tiệm cận x / (x + K) * Cap chống vỡ cân bằng ở tầng cao (T7–T9)
 *  - 8 Mốc Cộng Hưởng (3 bậc mỗi chỉ số) hiển thị trực tiếp tại Tab Hồ Sơ
 *  - Hỗ trợ Tẩy Tủy Đan (vp-tay-tuy-dan) & công thức luyện chế trong Kho Đồ
 */
(function (global) {
  "use strict";

  const ATTR_BALANCE_CONFIG = Object.freeze({
    maxAttrCap: typeof ATTR_MAX_CAP !== "undefined" ? ATTR_MAX_CAP : 1500,
    luckNormCap: 550,
    overChanceCap: 0.35,
    softCapStart: 550,
    softCapSlope: 0.4,
    defPowerSoftSlope: 0.002,
    critDmgMultCap: 3.2,
    healBonusCap: 0.85,
    xpBonusCap: 1.50,
    khiHuyet: { healBase: 100, healK: 220, healCap: 0.25 },
    canCot:   { armorK: 140, armorCap: 0.55 },
    sucManh:  { critDmgBase: 1.50, critDmgK: 180, critDmgAddCap: 0.85 },
    linhLuc:  { smK: 160, smCap: 1.40, resStep: 65, resCap: 6 },
    triTue:   { xpK: 180, xpCap: 0.60, riskK: 200, riskCap: 0.45 },
    minhTam:  { base: 80, resistK: 220, resistCap: 0.35, cleanseK: 200, cleanseCap: 0.45 },
    tocDo:    { dodgeK: 170, dodgeCap: 0.32, comboK: 190, comboCap: 0.25, comboDmgRatio: 0.45 },
    mayMan:   { critBase: 0.05, critK: 160, critAddCap: 0.40, lootK: 200, lootCap: 0.30 },
    dynamicAdjustClamp: { min: 0.92, max: 1.08 },
    tempShieldMaxHpMult: 1.5,
    milestones: [
      {
        key: "khiHuyet",
        attrName: "Khí Huyết",
        title: "Sinh Cơ Bất Tuyệt",
        thresholds: [200, 350, 500],
        values: [0.03, 0.05, 0.08],
        effectKey: "winHealPct",
        formatDesc: (v) => `Thắng trận tự hồi +${Math.round(v * 100)}% Max HP`
      },
      {
        key: "canCot",
        attrName: "Căn Cốt",
        title: "Kim Cương Hộ Thể",
        thresholds: [80, 180, 320],
        values: [0.06, 0.10, 0.15],
        effectKey: "battleStartShieldPct",
        formatDesc: (v) => `Vào trận tự tạo Khiên ${Math.round(v * 100)}% Max HP`
      },
      {
        key: "sucManh",
        attrName: "Sức Mạnh",
        title: "Phá Giáp Lực Đạo",
        thresholds: [80, 180, 320],
        values: [0.10, 0.20, 0.35],
        effectKey: "critDmgBonus",
        formatDesc: (v) => `Chí Mạng gây thêm +${Math.round(v * 100)}% sát thương`
      },
      {
        key: "linhLuc",
        attrName: "Linh Lực",
        title: "Linh Mạch Cộng Hưởng",
        thresholds: [80, 180, 320],
        values: [4, 8, 14],
        effectKey: "smSanityGain",
        formatDesc: (v) => `Dùng SM công kích hồi +${v} Minh Tâm`
      },
      {
        key: "triTue",
        attrName: "Trí Tuệ",
        title: "Ngộ Tính Thông Minh",
        thresholds: [80, 180, 320],
        values: [0.20, 0.35, 0.55],
        effectKey: "calmXpRatio",
        formatDesc: (v) => `Tĩnh Tâm nhận thêm ${Math.round(v * 100)}% Tu Vi luyện công`
      },
      {
        key: "minhTam",
        attrName: "Minh Tâm",
        title: "Bất Động Đạo Tâm",
        thresholds: [150, 260, 400],
        values: [0.25, 0.40, 0.55],
        effectKey: "sanityLossReduce",
        formatDesc: (v) => `Giảm ${Math.round(v * 100)}% hao tổn Minh Tâm khi rút lui`
      },
      {
        key: "tocDo",
        attrName: "Tốc Độ",
        title: "Thân Pháp Quỷ Mị",
        thresholds: [80, 180, 320],
        values: [0.03, 0.05, 0.08],
        effectKey: "dodgeHealPct",
        formatDesc: (v) => `Né Tránh thành công hồi +${Math.round(v * 100)}% Max HP`
      },
      {
        key: "mayMan",
        attrName: "May Mắn",
        title: "Thiên Đạo Quyến Cố",
        thresholds: [80, 180, 320],
        values: [0.10, 0.20, 0.30],
        effectKey: "killXpBonus",
        formatDesc: (v) => `Hạ địch thưởng thêm +${Math.round(v * 100)}% Tu Vi`
      }
    ],
    tayTuyRecipe: {
      id: "craft-tay-tuy-dan",
      name: "Luyện: Tẩy Tủy Đan",
      desc: "Hoàn lại 100% điểm thuộc tính đã cộng vào Điểm Tự Do để đổi lối build.",
      requiresAnyCount: 3,
      outputItemId: "vp-tay-tuy-dan"
    }
  });

  let lastProfileBoxSig = "";

  function escHtml(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const _af=(v,d=0)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
  function asym(val,k,cap){const x=Math.max(0,_af(val));if(x<=0||!Number.isFinite(k)||k<=0||!Number.isFinite(cap)||cap<=0)return 0;return(x/(x+k))*cap;}

  function readAttr(state, key) {
    if (!state) return 0;
    if (typeof global.getEffectiveAttr === "function") {
      return Math.max(0, _af(global.getEffectiveAttr(key, state)));
    }
    return Math.max(0, _af(state.attrs?.[key]));
  }

  function getTotalAllocated(state) {
    if (!state || !state.allocatedAttrs || typeof state.allocatedAttrs !== "object" || Array.isArray(state.allocatedAttrs)) return 0;
    return Object.values(state.allocatedAttrs).reduce((sum, v) => sum + Math.max(0, Math.floor(_af(v))), 0);
  }

  function getDerived(state) {
    const cfg = ATTR_BALANCE_CONFIG;
    const kh = readAttr(state, "khiHuyet");
    const cc = readAttr(state, "canCot");
    const sm = readAttr(state, "sucManh");
    const ll = readAttr(state, "linhLuc");
    const tt = readAttr(state, "triTue");
    const mt = readAttr(state, "minhTam");
    const td = readAttr(state, "tocDo");
    const mm = readAttr(state, "mayMan");

    const rawAttrs = { khiHuyet: kh, canCot: cc, sucManh: sm, linhLuc: ll, triTue: tt, minhTam: mt, tocDo: td, mayMan: mm };

    const effects = {
      winHealPct: 0,
      battleStartShieldPct: 0,
      critDmgBonus: 0,
      smSanityGain: 0,
      calmXpRatio: 0,
      sanityLossReduce: 0,
      dodgeHealPct: 0,
      killXpBonus: 0
    };

    const milestones = cfg.milestones.map((m) => {
      const cur = rawAttrs[m.key] || 0;
      let tier = 0;
      for (let i = 0; i < m.thresholds.length; i++) {
        if (cur >= m.thresholds[i]) tier = i + 1;
      }
      const val = tier > 0 ? m.values[tier - 1] : 0;
      const nextThreshold = tier < m.thresholds.length ? m.thresholds[tier] : null;
      if (tier > 0) effects[m.effectKey] = val;
      return {
        ...m,
        current: cur,
        tier,
        activeValue: val,
        nextThreshold,
        activeDesc: tier > 0 ? m.formatDesc(val) : m.formatDesc(m.values[0])
      };
    });

    const mindStats = (typeof global.MIND_METHODS_SYSTEM !== "undefined" && typeof global.MIND_METHODS_SYSTEM.getActiveBonuses === "function")
      ? global.MIND_METHODS_SYSTEM.getActiveBonuses(state)?.stats
      : null;
    const diffEff = (typeof global.DIFFICULTY_SYSTEM !== "undefined" && typeof global.DIFFICULTY_SYSTEM.getEffectiveStats === "function")
      ? global.DIFFICULTY_SYSTEM.getEffectiveStats(state)
      : null;

    const healBonus = Math.min(cfg.healBonusCap, asym(Math.max(0, kh - cfg.khiHuyet.healBase), cfg.khiHuyet.healK, cfg.khiHuyet.healCap) + _af(mindStats?.hpRegenPct ) / 100);
    const armorPct = Math.max(0, Math.min(0.78, asym(cc, cfg.canCot.armorK, cfg.canCot.armorCap) + _af(mindStats?.defPct ) / 200 + _af(diffEff?.defBonusPct )));
    const critDmgMult = Math.min(cfg.critDmgMultCap, cfg.sucManh.critDmgBase + asym(sm, cfg.sucManh.critDmgK, cfg.sucManh.critDmgAddCap) + effects.critDmgBonus + _af(mindStats?.critDmgPct ) / 100);
    const smDmgBonus = asym(ll, cfg.linhLuc.smK, cfg.linhLuc.smCap);
    const branchResBonus = Math.min(cfg.linhLuc.resCap, Math.floor(ll / cfg.linhLuc.resStep));
    const xpBonus = Math.min(cfg.xpBonusCap, asym(tt, cfg.triTue.xpK, cfg.triTue.xpCap) + _af(mindStats?.qiRatePct ) / 100 + _af(diffEff?.pillBuffs?.qiRatePct ));
    const breakthroughRiskReduction = Math.min(0.75, asym(tt, cfg.triTue.riskK, cfg.triTue.riskCap) + _af(mindStats?.breakthroughBonusPct ) / 100 + _af(diffEff?.breakthroughBonusPct ));
    const manualBonuses = (typeof global.MANUALS_SYSTEM !== "undefined" && typeof global.MANUALS_SYSTEM.getActiveBonuses === "function")
      ? global.MANUALS_SYSTEM.getActiveBonuses(state)
      : null;
    const taintResist = Math.min(0.75, asym(Math.max(0, mt - cfg.minhTam.base), cfg.minhTam.resistK, cfg.minhTam.resistCap) + _af(manualBonuses?.taintResistPct ) + _af(mindStats?.taintResistPct ) / 100);
    const cleanseBonus = asym(Math.max(0, mt - cfg.minhTam.base), cfg.minhTam.cleanseK, cfg.minhTam.cleanseCap);
    const dodgeChance = Math.max(0, Math.min(0.65, asym(td, cfg.tocDo.dodgeK, cfg.tocDo.dodgeCap) + _af(manualBonuses?.dodgeBonus ) + _af(mindStats?.dodgePct ) / 100 - _af(diffEff?.hazDodgePen )));
    const comboChance = asym(td, cfg.tocDo.comboK, cfg.tocDo.comboCap);
    const critChance = Math.min(0.85, cfg.mayMan.critBase + asym(mm, cfg.mayMan.critK, cfg.mayMan.critAddCap) + _af(manualBonuses?.critBonus ) + _af(mindStats?.critPct ) / 100);
    const bonusLootChance = asym(mm, cfg.mayMan.lootK, cfg.mayMan.lootCap);

    return {
      raw: rawAttrs,
      healBonus,
      armorPct,
      critChance,
      critDmgMult,
      smDmgBonus,
      smDmgMult: 1 + smDmgBonus,
      branchResBonus,
      xpBonus,
      breakthroughRiskReduction,
      taintResist,
      cleanseBonus,
      dodgeChance,
      comboChance,
      comboDmgRatio: cfg.tocDo.comboDmgRatio,
      bonusLootChance,
      milestones,
      effects
    };
  }

  function rollCrit(state) {
    const d = getDerived(state);
    const isCrit = Math.random() < d.critChance;
    return { isCrit, mult: isCrit ? d.critDmgMult : 1 };
  }

  function rollDodge(state) {
    const d = getDerived(state);
    return Math.random() < d.dodgeChance;
  }

  function rollCombo(state) {
    const d = getDerived(state);
    return { triggered: Math.random() < d.comboChance, ratio: d.comboDmgRatio };
  }

  function getTempShieldCap(state) {
    const maxHp = Math.max(50, _af(state?.maxHp, 100));
    return Math.round(maxHp * (ATTR_BALANCE_CONFIG.tempShieldMaxHpMult || 1.5));
  }

  function addTempShield(state, amount) {
    if (!state) return 0;
    const add = Math.max(0, Math.round(_af(amount)));
    const cur = Math.max(0, _af(state.tempShield));
    const cap = getTempShieldCap(state);
    const next = Math.min(cap, cur + add);
    state.tempShield = next;
    return Math.max(0, next - cur);
  }

  function estimateAttackPower(state) {
    const d = getDerived(state);
    const soft = typeof global.getSoftScaledAttr === "function"
      ? global.getSoftScaledAttr
      : (v) => (v <= 550 ? v : 550 + (v - 550) * 0.4);
    const str = soft(d.raw.sucManh);
    const body = soft(d.raw.canCot);
    const linh = soft(d.raw.linhLuc);
    const floor = typeof global.getCurrentRealm === "function" ? Math.max(1, Number(global.getCurrentRealm()?.floor || 1)) : 1;
    const floorScale = 1 + (floor - 1) * 0.3;
    const eqBonus = typeof global.getEquippedCombatEffects === "function"
      ? Number(global.getEquippedCombatEffects(state).dmgMultBonus || 0)
      : 0;
    const normalBase = 14 + Math.round(str * 0.75 + body * 0.35);
    const smiteBase = 24 + Math.round(linh * 0.9);
    const normalEst = Math.max(1, Math.round(normalBase * floorScale * (1 + eqBonus)));
    const smiteEst = Math.max(1, Math.round(smiteBase * floorScale * (1 + eqBonus)));
    const critMultExpected = 1 + d.critChance * (d.critDmgMult - 1);
    const comboMultExpected = 1 + d.comboChance * d.comboDmgRatio;
    const avgNormal = Math.max(1, Math.round(normalEst * critMultExpected * comboMultExpected));
    return { normalEst, smiteEst, avgNormal, shieldCap: getTempShieldCap(state) };
  }

  function onBattleStart(state, logFn) {
    if (!state || state.isDead || Number(state.hp) <= 0 || !state.currentFoe) return;
    const d = getDerived(state);
    const shieldPct = Number(d.effects.battleStartShieldPct || 0);
    if (shieldPct <= 0) return;
    const maxHp = Math.max(1, _af(state.maxHp, 100));
    const gain = Math.min(getTempShieldCap(state), Math.max(10, Math.round(maxHp * shieldPct)));
    const cur = Math.max(0, _af(state.tempShield));
    if (cur < gain) {
      state.tempShield = gain;
      if (typeof logFn === "function") {
        logFn(`[Kim Cương Hộ Thể] Căn Cốt cộng hưởng tạo Khiên khởi đầu +${gain} (${Math.round(shieldPct * 100)}% Max HP).`);
      }
      if (typeof global.UI_FX !== "undefined") {
        global.UI_FX.pop("player", `Khiên +${gain}`, "shield");
      }
    }
  }

  function resetAllocatedAttrs(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    if (!state) return 0;
    const total = getTotalAllocated(state);
    if (total <= 0) {
      log("Ngươi chưa phân bổ điểm thuộc tính nào để tẩy tủy.");
      return 0;
    }

    const oldAlloc = { ...(state.allocatedAttrs || {}) };
    state.allocatedAttrs = {};
    state.freeAttrPoints = Math.max(0, Math.floor(_af(state.freeAttrPoints))) + total;

    if (typeof global.applyEquipmentStatsAndSync === "function") {
      global.applyEquipmentStatsAndSync(state, true);
    } else {
      const stepFn = typeof global.getAttrStepValue === "function"
        ? global.getAttrStepValue
        : (k) => (k === "khiHuyet" ? 10 : k === "minhTam" ? 5 : 1);
      Object.entries(oldAlloc).forEach(([k, pts]) => {
        const p = Math.max(0, Math.floor(Number(pts) || 0));
        if (!p || !state.attrs || !(k in state.attrs)) return;
        const delta = p * stepFn(k);
        state.attrs[k] = Math.max(0, Number(state.attrs[k] || 0) - delta);
        if (k === "khiHuyet") state.maxHp = Math.max(50, Number(state.maxHp || 100) - delta);
        if (k === "minhTam") state.maxSanity = Math.max(50, Number(state.maxSanity || 100) - delta);
      });
    }

    if (state.isDead || !Number.isFinite(Number(state.hp)) || Number(state.hp) <= 0) {
      state.hp = 0;
    } else {
      state.hp = Math.min(Math.max(1, Number(state.maxHp || 100)), Number(state.hp));
    }
    state.sanity = Math.min(Math.max(1, _af(state.maxSanity, 100)), Math.max(0, _af(state.sanity)));

    log(`[Tẩy Tủy Đan] Rửa sạch kinh mạch! Đã hoàn lại +${total} Điểm Thuộc Tính tự do (hiện có ${state.freeAttrPoints} điểm).`);
    if (typeof global.triggerGameFeedback === "function") {
      global.triggerGameFeedback("breakthrough", `Tẩy Tủy thành công: +${total} điểm thuộc tính`);
    }
    if (typeof global.saveGameState === "function") global.saveGameState(state);
    return total;
  }

  // Wrap ELDRITCH_RULES_SYSTEM.scaleTaintGain để Minh Tâm kháng Ô Nhiễm toàn game
  function wrapTaintResistance() {
    const eldritchRules = typeof ELDRITCH_RULES_SYSTEM !== "undefined"
      ? ELDRITCH_RULES_SYSTEM
      : global.ELDRITCH_RULES_SYSTEM;
    if (
      !eldritchRules ||
      typeof eldritchRules.scaleTaintGain !== "function" ||
      eldritchRules.scaleTaintGain._attrWrapped
    ) {
      return;
    }
    const origScale = eldritchRules.scaleTaintGain.bind(eldritchRules);
    const wrapped = function (state, baseAmount) {
      const scaled = origScale(state, baseAmount);
      if (!Number.isFinite(scaled) || scaled <= 0 || !state) return Number.isFinite(scaled) ? scaled : 0;
      const resist = getDerived(state).taintResist;
      if (resist <= 0) return scaled;
      return Math.max(1, Math.round(scaled * (1 - resist)));
    };
    wrapped._attrWrapped = true;
    eldritchRules.scaleTaintGain = wrapped;
  }

  // Wrap Crafting để nối công thức Tẩy Tủy Đan (chaining an toàn sau content-pack-v23.js)
  function registerTayTuyRecipe() {
    const rec = ATTR_BALANCE_CONFIG.tayTuyRecipe;
    if (typeof global.getCraftingRecipes === "function" && !global.getCraftingRecipes._v25Wrapped) {
      const origGet = global.getCraftingRecipes;
      const wrappedGet = function (state) {
        const rawB = origGet(state); const base = Array.isArray(rawB) ? rawB : [];
        if (base.some((r) => r.id === rec.id)) return base;
        const avail = typeof global.getCraftableInventoryIndices === "function"
          ? global.getCraftableInventoryIndices(state).length
          : 0;
        return [...base, { ...rec, canCraft: avail >= rec.requiresAnyCount }];
      };
      wrappedGet._v25Wrapped = true;
      global.getCraftingRecipes = wrappedGet;
    }

    if (typeof global.craftItem === "function" && !global.craftItem._v25Wrapped) {
      const origCraft = global.craftItem;
      const wrappedCraft = function (recipeId, state, logFn) {
        if (recipeId !== rec.id) return origCraft(recipeId, state, logFn);
        const log = typeof logFn === "function" ? logFn : () => {};
        if (!state || state.isDead || Number(state.hp) <= 0 || !Array.isArray(state.inventory)) return false;
        const indices = typeof global.getCraftableInventoryIndices === "function"
          ? global.getCraftableInventoryIndices(state)
          : [];
        if (indices.length < rec.requiresAnyCount) {
          log(`Chưa đủ nguyên liệu thường để luyện [${rec.name}] (cần ${rec.requiresAnyCount} món).`);
          return false;
        }
        const toRemove = indices.slice(0, rec.requiresAnyCount).sort((a, b) => b - a); if (toRemove.length < rec.requiresAnyCount) return false;
        toRemove.forEach((idx) => state.inventory.splice(idx, 1));
        state.inventory.push(rec.outputItemId);
        log(`Luyện chế thành công [${rec.name}] (tiêu hao ${rec.requiresAnyCount} món thường)!`);
        if (typeof global.saveGameState === "function") global.saveGameState(state);
        return true;
      };
      wrappedCraft._v25Wrapped = true;
      global.craftItem = wrappedCraft;
    }
  }

  // Render khối "Chỉ Số Thực Chiến Quy Đổi & Mốc Cộng Hưởng" trong Tab Hồ Sơ
  function renderProfileBox(state) {
    if (typeof document === "undefined" || !state) return;
    const stack = document.querySelector("#profile-tab-content .profile-stack");
    if (!stack) return;

    let box = document.getElementById("profile-derived-attrs-box");
    if (!box) {
      box = document.createElement("section");
      box.id = "profile-derived-attrs-box";
      box.className = "profile-card hv-derived-card";
      const statsBox = document.getElementById("profile-stats-box");
      if (statsBox) statsBox.after(box);
      else stack.appendChild(box);
    }

    const d = getDerived(state);
    const est = estimateAttackPower(state);
    const sig = `${Object.values(d.raw).join("|")}|${est.normalEst}|${est.smiteEst}|${est.shieldCap}`;
    if (sig === lastProfileBoxSig && box.childElementCount > 0) return;
    lastProfileBoxSig = sig;

    const pct = (v) => `${(v * 100).toFixed(1).replace(/\.0$/, "")}%`;
    const rows = [
      { label: "🛡 Giáp Căn Cốt", val: `-${pct(d.armorPct)}`, hint: "Giảm sát thương nhận" },
      { label: "⚡ Chí Mạng (May Mắn)", val: `${pct(d.critChance)} (×${d.critDmgMult.toFixed(2)})`, hint: "Sức Mạnh tăng Crit DMG" },
      { label: "💨 Né Tránh (Tốc Độ)", val: pct(d.dodgeChance), hint: "Né hoàn toàn đòn địch" },
      { label: "⚔ Liên Kích (Tốc Độ)", val: pct(d.comboChance), hint: "Đánh bồi 45% sát thương" },
      { label: "✨ Khuếch Đại SM (Linh Lực)", val: `+${pct(d.smDmgBonus)}`, hint: `+${d.branchResBonus} tài nguyên nhánh/lượt` },
      { label: "📖 Thưởng Tu Vi (Trí Tuệ)", val: `+${pct(d.xpBonus)}`, hint: `Giảm ${pct(d.breakthroughRiskReduction)} xịt đột phá` },
      { label: "🧘 Kháng Ô Nhiễm (Minh Tâm)", val: pct(d.taintResist), hint: `Tĩnh Tâm +${pct(d.cleanseBonus)}` },
      { label: "💚 Hồi Phục & Rơi Đồ", val: `+${pct(d.healBonus)} / +${pct(d.bonusLootChance)}`, hint: "Khí Huyết / May Mắn" }
    ];

    const activeCount = d.milestones.filter((m) => m.tier > 0).length;
    const msHtml = d.milestones.map((m) => {
      const badge = m.tier > 0 ? `Bậc ${m.tier}` : `Cần ${m.thresholds[0]}`;
      const nextNote = m.tier > 0 && m.nextThreshold ? ` • Tiếp: ${m.nextThreshold}` : "";
      return `
        <div class="hv-ms-item ${m.tier > 0 ? "is-active" : ""}">
          <div class="hv-ms-head">
            <strong>${escHtml(m.title)}</strong>
            <span class="hv-ms-tier">${escHtml(m.attrName)} ${m.current} • ${escHtml(badge)}${escHtml(nextNote)}</span>
          </div>
          <div class="hv-ms-desc">${escHtml(m.activeDesc)}</div>
        </div>
      `;
    }).join("");

    box.innerHTML = `
      <div class="section-label">Chỉ Số Thực Chiến Quy Đổi &amp; Mốc Cộng Hưởng (${activeCount}/8)</div>
      <div class="hv-est-atk-bar">
        <span>⚔ Đánh Thường: <b>~${est.normalEst}</b> (TB +Crit/Liên: <b>~${est.avgNormal}</b>)</span>
        <span>✦ Phá Tà: <b>~${est.smiteEst}</b> • Trần Khiên: <b>${est.shieldCap}</b></span>
      </div>
      <div class="hv-derived-grid">
        ${rows.map((r) => `
          <div class="hv-derived-cell">
            <div class="hv-derived-top">
              <span>${r.label}</span>
              <strong>${r.val}</strong>
            </div>
            <small>${r.hint}</small>
          </div>
        `).join("")}
      </div>
      <details class="hv-ms-details" ${activeCount > 0 ? "open" : ""}>
        <summary>Mốc Cộng Hưởng Chỉ Số (${activeCount}/8 đang kích hoạt)</summary>
        <div class="hv-ms-list">${msHtml}</div>
      </details>
    `;
  }

  wrapTaintResistance();
  registerTayTuyRecipe();

  global.ATTR_SYSTEM = {
    config: ATTR_BALANCE_CONFIG,
    getDerived,
    getTotalAllocated,
    getTempShieldCap,
    addTempShield,
    estimateAttackPower,
    rollCrit,
    rollDodge,
    rollCombo,
    onBattleStart,
    resetAllocatedAttrs,
    renderProfileBox
  };
})(typeof window !== "undefined" ? window : globalThis);
