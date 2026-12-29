/*
 * js/secret-realm.js — Bí Cảnh / Dị Vực Liên Hoàn + Ban Phước Roguelike (v2.4.0)
 * Kiến trúc Data-Driven:
 *  - Cấu hình toàn bộ ở SECRET_REALM_CONFIG (mở từ Tầng 2, chuỗi 3 ải / 5 ải)
 *  - Không tự hồi máu/Minh Tâm giữa các ải; chạy trận trực tiếp trên Võ Đài COMBAT_STAGE
 *  - Giữa mỗi ải: chọn 1 trong 3 Ban Phước tạm thời (chỉ hiệu lực trong Bí Cảnh đó)
 *  - Vượt hết chuỗi: mở Rương Bí Cảnh chọn 1 trong 3 phần thưởng hiếm + 100% Kho Tu Vi
 *  - Rút lui giữa chừng: giữ 30% Kho Tu Vi đã tích lũy
 */
(function (global) {
  "use strict";

  const _sf=(v,d)=>v!=null&&v!==""&&Number.isFinite(Number(v))?Number(v):d;
  const SECRET_REALM_CONFIG = Object.freeze({
    minFloor: 2,
    retreatXpKeepRatio: 0.3,
    maxDmgReduction: 0.45,
    modes: [
      {
        id: "di-vuc-3",
        name: "Dị Vực 3 Ải",
        stages: 3,
        hpMults: [1.05, 1.22, 1.44],
        atkMults: [1.0, 1.12, 1.25],
        vaultMult: 0.8,
        attrReward: 2,
        desc: "Chuỗi 3 trận liên hoàn không tự hồi HP • Rương Đan/NL Hiếm"
      },
      {
        id: "tham-uyen-5",
        name: "Thâm Uyên 5 Ải",
        stages: 5,
        hpMults: [1.1, 1.24, 1.4, 1.58, 1.82],
        atkMults: [1.02, 1.14, 1.26, 1.38, 1.52],
        vaultMult: 1.05,
        attrReward: 4,
        desc: "Chuỗi 5 trận cực hạn (Ải cuối là Boss Dị Vực) • Rương Thần Phẩm"
      }
    ],
    buffs: [
      {
        id: "sat-y",
        name: "Sát Ý Bùng Nổ",
        desc: "+20% sát thương gây ra trong toàn bộ Bí Cảnh hiện tại.",
        apply: (sr) => { sr.dmgBonus = Math.max(0, _sf(sr.dmgBonus, 0)) + 0.2; }
      },
      {
        id: "ho-the",
        name: "Hộ Thể Linh Quang",
        desc: "Nhận ngay Khiên +70 và giảm 15% sát thương nhận trong Bí Cảnh.",
        apply: (sr, state) => {
          if (typeof ATTR_SYSTEM !== "undefined" && typeof ATTR_SYSTEM.addTempShield === "function") {
            ATTR_SYSTEM.addTempShield(state, 70);
          } else {
            state.tempShield = Math.max(0, _sf(state.tempShield, 0)) + 70;
          }
          sr.dmgReduction = Math.min(0.45, Math.max(0, _sf(sr.dmgReduction, 0)) + 0.15);
        }
      },
      {
        id: "hoi-nguyen",
        name: "Hồi Nguyên Linh Mạch",
        desc: "Hồi ngay 25% Khí Huyết tối đa và +18 Minh Tâm.",
        apply: (_sr, state) => {
          const maxHp = Math.max(1, Number(state.maxHp || 100));
          const maxSan = Math.max(1, Number(state.maxSanity || 100));
          state.hp = Math.min(maxHp, _sf(state.hp, 0) + Math.round(maxHp * 0.25));
          state.sanity = Math.min(maxSan, _sf(state.sanity, 0) + 18);
        }
      },
      {
        id: "thanh-tay",
        name: "Thanh Tẩy Đạo Tâm",
        desc: "Giảm -18 Quỷ Hóa, -14 Dị Hóa và +12% sát thương trong Bí Cảnh.",
        apply: (sr, state) => {
          state.ghostTaint = Math.min(100, Math.max(0, _sf(state.ghostTaint, 0) - 18));
          state.mutTaint = Math.min(100, Math.max(0, _sf(state.mutTaint, 0) - 14));
          sr.dmgBonus = Math.max(0, _sf(sr.dmgBonus, 0)) + 0.12;
        }
      },
      {
        id: "hap-tinh",
        name: "Hấp Tinh Thôn Nguyệt",
        desc: "Hồi 12% Khí Huyết tối đa sau mỗi ải thắng tiếp theo trong Bí Cảnh.",
        apply: (sr) => { sr.healOnWinPct = Math.min(1, Math.max(0, _sf(sr.healOnWinPct, 0)) + 0.12); }
      },
      {
        id: "tran-hon",
        name: "Trấn Hồn Ngũ Tạng",
        desc: "Chữa lành 25% Ngũ Tạng hư tổn và hồi +25 Minh Tâm.",
        apply: (_sr, state, log) => {
          if (typeof ORGAN_SYSTEM !== "undefined") ORGAN_SYSTEM.heal(state, 25, log);
          const maxSan = Math.max(1, Number(state.maxSanity || 100));
          state.sanity = Math.min(maxSan, _sf(state.sanity, 0) + 25);
        }
      }
    ],
    rarePills: [
      "vp-ho-mach-linh-dan",
      "vp-huyen-giap-phu",
      "vp-cuong-huyet-dan",
      "vp-cuu-menh-huyet-ngoc",
      "vp-tinh-tam-huong",
      "vp-thien-tang-huyen-tinh"
    ],
    kimDanMats: [
      "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
      "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
      "mat-hu-vong-hach", "mat-me-vong-tinh"
    ],
    branchSms: {
      "kiem-tu": "sm-kiem-khi-hoa-hong",
      "luyen-the": "sm-bat-hoai-chien-hong",
      "luyen-khi": "sm-linh-tran-bao-pha",
      "quy-tu": "sm-bach-quy-da-hanh"
    }
  });

  const panelUiState = {
    collapsed: false
  };

  function escHtml(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function pickOne(arr) {
    return Array.isArray(arr)&&arr.length?arr[Math.floor(Math.random()*arr.length)]:null;
  }

  function shuffleCopy(arr) {
    const copy = Array.isArray(arr) ? [...arr] : [];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getItemNameById(id) {
    if (typeof ITEM_DATA !== "undefined" && Array.isArray(ITEM_DATA.smAndItems)) {
      const found = ITEM_DATA.smAndItems.find((x) => x.id === id);
      if (found) return found.name;
    }
    return id;
  }

  function getMode(modeId) {
    return SECRET_REALM_CONFIG.modes.find((m) => m.id === modeId) || SECRET_REALM_CONFIG.modes[0];
  }

  function spawnStageFoe(state, logFn) {
    const log = typeof logFn === "function" ? logFn : () => {};
    const sr = state.secretRealm;
    if (!sr) return false;
    const mode = getMode(sr.modeId);
    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 2 };
    const floor = Math.max(2, Math.floor(_sf(realm?.floor, 2)));
    const isFinal = sr.stage >= sr.totalStages;
    const allFoes = typeof getMonsterPool === "function"
      ? getMonsterPool(false)
      : ((typeof MONSTER_DATA !== "undefined" && MONSTER_DATA.foes) || []);

    const floorPool = allFoes.filter((f) => floor >= Number(f.minFloor || 1) && floor <= Number(f.maxFloor || 99));
    const basePool = floorPool.length ? floorPool : allFoes;
    const bossPool = basePool.filter((f) => f.kind === "Boss" || f.isQuyDi);
    const pick = isFinal && bossPool.length ? pickOne(bossPool) : pickOne(basePool);
    if (!pick) return false;

    const combat = typeof getCombatRules === "function" ? getCombatRules() : {};
    const worldMult = typeof WORLD_DECAY !== "undefined" ? WORLD_DECAY.getFoeMultipliers(state) : { hp: 1, atk: 1 };
    const stageIdx = Math.max(0, Math.min(mode.hpMults.length - 1, sr.stage - 1));
    const hpScale=(1+(floor-1)*_sf(combat?.hpScalePerFloor,0.25))*_sf(mode.hpMults[stageIdx],1)*_sf(worldMult?.hp,1);
    const atkScale=(1+(floor-1)*_sf(combat?.atkScalePerFloor,0.08))*_sf(mode.atkMults[stageIdx],1)*_sf(worldMult?.atk,1);
    const meanXp = typeof getMonsterXpWeightMean === "function" ? getMonsterXpWeightMean() : 45;
    const baseKillXp = (typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.baseKillXp) || 24;
    const growth = Math.pow((typeof GAME_DATA !== "undefined" && GAME_DATA.balance?.killXpGrowthPerFloor) || 1.38, floor - 1);

    const foeMaxHp=Math.max(40,Math.round(_sf(pick.hp,80)*hpScale)||40);
    const foeAtk=Math.max(6,Math.round(_sf(pick.atk,14)*atkScale)||6);
    const foeXp = Math.max(15, Math.round((Number(pick.xp || 40) / Math.max(1, meanXp)) * baseKillXp * growth * (isFinal ? 1.35 : 1.05)));

    state.currentFoe = {
      ...pick,
      name: isFinal ? `[Thủ Lĩnh Dị Vực] ${pick.name}` : `[Ải ${sr.stage}/${sr.totalStages}] ${pick.name}`,
      kind: isFinal ? "Boss" : (pick.kind || "Quỷ Dị"),
      origin: `${sr.modeName} • Ải ${sr.stage}/${sr.totalStages}`,
      maxHp: foeMaxHp,
      hp: foeMaxHp,
      atk: foeAtk,
      xp: foeXp,
      isSecretRealm: true,
      secretRealmStage: sr.stage,
      secretRealmTotal: sr.totalStages
    };
    state.hienTeStance = 0;
    log(`[${sr.modeName}] Tiến vào Ải ${sr.stage}/${sr.totalStages} — chạm trán ${state.currentFoe.name}!`);
    if (typeof ATTR_SYSTEM !== "undefined") ATTR_SYSTEM.onBattleStart(state, log);
    if (typeof triggerGameFeedback === "function") {
      triggerGameFeedback(isFinal ? "boss" : "encounter", `Bí Cảnh Ải ${sr.stage}/${sr.totalStages}: ${pick.name}`);
    }
    return true;
  }

  function buildChestChoices(state, sr) {
    const mode = getMode(sr.modeId);
    sr.vaultXp=Math.max(0,Math.round(_sf(sr.vaultXp,0)));
    const pills = shuffleCopy(SECRET_REALM_CONFIG.rarePills).slice(0, 2);
    const branchSm = SECRET_REALM_CONFIG.branchSms[state.branchId];
    const hasBranchSm = !branchSm || (Array.isArray(state.inventory) && state.inventory.includes(branchSm));
    const treasureItems = !hasBranchSm
      ? [branchSm, pickOne(SECRET_REALM_CONFIG.kimDanMats)]
      : shuffleCopy(SECRET_REALM_CONFIG.kimDanMats).slice(0, 2);

    return [
      {
        id: "chest-pills",
        label: "Rương Linh Đan Dị Vực",
        desc: `Nhận [${getItemNameById(pills[0])}] + [${getItemNameById(pills[1])}] & +${sr.vaultXp} Tu Vi kho.`,
        items: pills,
        attrPoints: 0,
        xpBonusMult: 1
      },
      {
        id: "chest-treasure",
        label: !hasBranchSm ? "Rương Thần Thông & Linh Vật" : "Rương Nguyên Liệu Kim Đan",
        desc: `Nhận [${getItemNameById(treasureItems[0])}] + [${getItemNameById(treasureItems[1])}] & +${sr.vaultXp} Tu Vi kho.`,
        items: treasureItems,
        attrPoints: 0,
        xpBonusMult: 1
      },
      {
        id: "chest-legacy",
        label: "Truyền Thừa Cổ Tu",
        desc: `Nhận vĩnh viễn +${mode.attrReward} Điểm Thuộc Tính & +${Math.round(sr.vaultXp * 1.25)} Tu Vi kho.`,
        items: [],
        attrPoints: mode.attrReward,
        xpBonusMult: 1.25
      }
    ];
  }

  const SECRET_REALM = {
    config: SECRET_REALM_CONFIG,

    isActive(state) {
      return Boolean(state && state.secretRealm);
    },

    getOutgoingDmgBonus(state) {
      if (!state || !state.secretRealm || !state.currentFoe?.isSecretRealm) return 0;
      return Math.max(0,_sf(state.secretRealm.dmgBonus,0));
    },

    getIncomingDmgMultiplier(state) {
      if (!state || !state.secretRealm || !state.currentFoe?.isSecretRealm) return 1;
      const red = Math.max(0,Math.min(SECRET_REALM_CONFIG.maxDmgReduction,_sf(state.secretRealm.dmgReduction,0)));
      return 1 - red;
    },

    start(modeId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if(!state||state.isDead||Number(state.hp)<=0||!state.started)return false;
      const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm()?.floor || 1) : 1;
      if (floor < SECRET_REALM_CONFIG.minFloor) {
        log(`Bí Cảnh Liên Hoàn mở khóa từ Tầng ${SECRET_REALM_CONFIG.minFloor} trở lên (hiện Tầng ${floor}).`);
        return false;
      }
      if (state.currentFoe || state.activeScenario || state.activeMinigame || state.activeTribulation) {
        log("Hãy hoàn tất trận đánh hoặc sự kiện hiện tại trước khi bước vào Bí Cảnh.");
        return false;
      }
      if (state.secretRealm) {
        log("Ngươi đang ở trong Bí Cảnh — hãy tiếp tục hoặc rút lui trước.");
        return false;
      }
      const mode = getMode(modeId);
      state.secretRealm = {
        modeId: mode.id,
        modeName: mode.name,
        totalStages: mode.stages,
        stage: 1,
        phase: "fighting",
        vaultXp: 0,
        dmgBonus: 0,
        dmgReduction: 0,
        healOnWinPct: 0,
        buffNames: [],
        pendingBuffs: [],
        pendingChest: []
      };
      panelUiState.collapsed = false;
      if(!spawnStageFoe(state,log)){state.secretRealm=null;return false;}
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    onFoeDefeated(defeatedFoe, rewardXp, state, logFn) {
      if(!defeatedFoe?.isSecretRealm||!state||!state.secretRealm||state.isDead||Number(state.hp)<=0||state.secretRealm.phase!=="fighting")return false;
      const log = typeof logFn === "function" ? logFn : () => {};
      const sr = state.secretRealm;
      const mode = getMode(sr.modeId);
      const addedVault=Math.max(12,Math.round(_sf(rewardXp,0)*_sf(mode.vaultMult,1)));
      sr.vaultXp=Math.max(0,_sf(sr.vaultXp,0))+addedVault;

      if(_sf(sr.healOnWinPct,0)>0){
        const maxHp=Math.max(1,_sf(state.maxHp,100));
        const heal=Math.max(1,Math.round(maxHp*Math.min(1,_sf(sr.healOnWinPct,0))));
        state.hp=Math.min(maxHp,_sf(state.hp,0)+heal);
        log(`[Hấp Tinh Thôn Nguyệt] Hồi +${heal} Khí Huyết sau khi vượt ải.`);
      }

      if (sr.stage < sr.totalStages) {
        sr.phase = "buff_pick";
        sr.pendingBuffs = shuffleCopy(SECRET_REALM_CONFIG.buffs).slice(0, 3).map((b) => b.id);
        log(`[${sr.modeName}] Vượt Ải ${sr.stage}/${sr.totalStages}! Kho thưởng tích lũy ${sr.vaultXp} Tu Vi — hãy chọn 1 Ban Phước.`);
      } else {
        sr.phase = "chest_pick";
        sr.pendingChest = buildChestChoices(state, sr);
        log(`[${sr.modeName}] CHINH PHỤC TOÀN BỘ ${sr.totalStages} ẢI! Mở Rương Bí Cảnh chọn 1 trong 3 bảo thưởng.`);
        if (typeof triggerGameFeedback === "function") {
          triggerGameFeedback("breakthrough", `Chinh phục ${sr.modeName}!`);
        }
      }
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    pickBuff(buffId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const sr = state?.secretRealm;
      if(!sr||sr.phase!=="buff_pick"||state.isDead||Number(state.hp)<=0||state.currentFoe||!Array.isArray(sr.pendingBuffs)||!sr.pendingBuffs.includes(buffId))return false;
      const def = SECRET_REALM_CONFIG.buffs.find((b) => b.id === buffId);
      if (!def) return false;
      def.apply(sr, state, log);
      sr.buffNames = Array.isArray(sr.buffNames) ? [...sr.buffNames, def.name] : [def.name];
      sr.pendingBuffs = [];
      sr.stage += 1;
      sr.phase = "fighting";
      log(`[Ban Phước Bí Cảnh] Nhận [${def.name}] — bước vào Ải ${sr.stage}/${sr.totalStages}!`);
      if(!spawnStageFoe(state,log)){sr.stage=Math.max(1,sr.stage-1);sr.phase="buff_pick";}
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    pickChest(choiceId, state, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const sr = state?.secretRealm;
      if(!sr||sr.phase!=="chest_pick"||state.isDead||Number(state.hp)<=0)return false;
      const choice = (sr.pendingChest || []).find((c) => c.id === choiceId);
      if (!choice) return false;
      state.secretRealm=null;const xpGain=Math.max(0,Math.round(_sf(sr.vaultXp,0)*_sf(choice.xpBonusMult,1)));state.xp=_sf(state.xp,0)+xpGain;const _ap=Math.max(0,Math.floor(_sf(choice.attrPoints,0)));if(_ap>0)state.freeAttrPoints=Math.max(0,Math.floor(_sf(state.freeAttrPoints,0)))+_ap;if(Array.isArray(choice.items)&&choice.items.length){if(!Array.isArray(state.inventory))state.inventory=[];choice.items.forEach(id=>{if(id)state.inventory.push(id);});}
      let ltBonusTxt = "";
      if (typeof ECONOMY_HELPERS !== "undefined") {
        const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm()?.floor || 2) : 2;
        const ltGain=Math.max(0,Math.floor(_sf(ECONOMY_HELPERS.getSecretRealmLinhThach(sr.modeId,floor),0)));if(ltGain>0)ECONOMY_HELPERS.addLinhThach(state,ltGain);
        const ltFmt = typeof ECONOMY_HELPERS.formatLinhThach === "function"
          ? ECONOMY_HELPERS.formatLinhThach(ltGain, { compact: true })
          : `${ltGain} Linh Thạch`;
        ltBonusTxt = `, +${ltFmt} Linh Thạch`;
      }
      log(`[Rương Bí Cảnh] Mở [${choice.label}]: +${xpGain} Tu Vi${ltBonusTxt}${choice.attrPoints ? `, +${choice.attrPoints} Điểm TT` : ""}${choice.items?.length ? `, nhận ${choice.items.map(getItemNameById).join(" & ")}` : ""}!`);
      if (typeof triggerGameFeedback === "function") triggerGameFeedback("loot", `Đã nhận ${choice.label}`);
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    retreat(state, logFn, fromFlee = false) {
      const log = typeof logFn === "function" ? logFn : () => {};
      const sr = state?.secretRealm;
      if (!sr) return false;
      const keptXp=Math.max(0,Math.round(_sf(sr.vaultXp,0)*SECRET_REALM_CONFIG.retreatXpKeepRatio));state.secretRealm=null;if(!fromFlee&&state.currentFoe?.isSecretRealm)state.currentFoe=null;if(keptXp>0)state.xp=_sf(state.xp,0)+keptXp;
      log(`[${sr.modeName}] ${fromFlee ? "Rút lui khỏi trận" : "Rời khỏi Bí Cảnh"} tại Ải ${sr.stage}/${sr.totalStages} — bảo toàn 30% Kho Tu Vi (+${keptXp} Tu Vi).`);
      if (typeof saveGameState === "function") saveGameState(state);
      return true;
    },

    render(state) {
      if (typeof document === "undefined" || !state) return;
      const paneStage = document.getElementById("pane-stage");
      if (!paneStage) return;

      let panel = document.getElementById("hv-secret-realm-panel");
      if (!panel) {
        panel = document.createElement("section");
        panel.id = "hv-secret-realm-panel";
        panel.className = "event-panel hv-sr-panel";
        const mapPanel = document.getElementById("world-map-panel");
        if (mapPanel) mapPanel.after(panel);
        else paneStage.prepend(panel);

        panel.addEventListener("click", (ev) => {
          if (typeof gameState === "undefined") return;
          const toggleBtn = ev.target.closest("button[data-sr-toggle]");
          if (toggleBtn) {
            panelUiState.collapsed = !panelUiState.collapsed;
            SECRET_REALM.render(gameState);
            return;
          }
          const startBtn = ev.target.closest("button[data-sr-start]");
          if (startBtn && !startBtn.disabled) {
            SECRET_REALM.start(startBtn.dataset.srStart, gameState, typeof addLog === "function" ? addLog : null);
            if (typeof render === "function") render();
            return;
          }
          const buffBtn = ev.target.closest("button[data-sr-buff]");
          if (buffBtn && !buffBtn.disabled) {
            SECRET_REALM.pickBuff(buffBtn.dataset.srBuff, gameState, typeof addLog === "function" ? addLog : null);
            if (typeof render === "function") render();
            return;
          }
          const chestBtn = ev.target.closest("button[data-sr-chest]");
          if (chestBtn && !chestBtn.disabled) {
            SECRET_REALM.pickChest(chestBtn.dataset.srChest, gameState, typeof addLog === "function" ? addLog : null);
            if (typeof render === "function") render();
            return;
          }
          const retreatBtn = ev.target.closest("button[data-sr-retreat]");
          if (retreatBtn && !retreatBtn.disabled) {
            SECRET_REALM.retreat(gameState, typeof addLog === "function" ? addLog : null, false);
            if (typeof render === "function") render();
          }
        });
      }

      const floor = typeof getCurrentRealm === "function" ? Number(getCurrentRealm()?.floor || 1) : 1;
      const sr = state.secretRealm;

      if (sr) {
        const buffsHtml = Array.isArray(sr.buffNames) && sr.buffNames.length
          ? `<div class="hv-sr-buffs">${sr.buffNames.map((n) => `<span class="hv-sr-chip">✦ ${escHtml(n)}</span>`).join("")}</div>`
          : "";

        let bodyHtml = "";
        if (sr.phase === "buff_pick") {
          const choices = (sr.pendingBuffs || [])
            .map((id) => SECRET_REALM_CONFIG.buffs.find((b) => b.id === id))
            .filter(Boolean);
          bodyHtml = `
            <p class="event-desc">Vượt Ải ${sr.stage}/${sr.totalStages} thành công (không tự hồi HP). Chọn <strong>1 trong 3 Ban Phước</strong> để tiến vào Ải ${sr.stage + 1}:</p>
            <div class="option-list">
              ${choices.map((b) => `
                <button type="button" class="option-btn hv-sr-choice" data-sr-buff="${escHtml(b.id)}">
                  <strong>✦ ${escHtml(b.name)}</strong><br><small>${escHtml(b.desc)}</small>
                </button>
              `).join("")}
            </div>
            <div style="margin-top:8px">
              <button type="button" class="btn" data-sr-retreat="1">Rút lui sớm (giữ 30% Kho Tu Vi: +${Math.round((sr.vaultXp || 0) * 0.3)} TV)</button>
            </div>
          `;
        } else if (sr.phase === "chest_pick") {
          const chests = sr.pendingChest || [];
          bodyHtml = `
            <p class="event-desc"><strong>CHINH PHỤC ${escHtml(String(sr.modeName || "Bí Cảnh").toUpperCase())}!</strong> Chọn <strong>1 trong 3 Rương Bảo Thưởng</strong>:</p>
            <div class="option-list">
              ${chests.map((c) => `
                <button type="button" class="option-btn hv-sr-choice is-chest" data-sr-chest="${escHtml(c.id)}">
                  <strong>★ ${escHtml(c.label)}</strong><br><small>${escHtml(c.desc)}</small>
                </button>
              `).join("")}
            </div>
          `;
        } else {
          bodyHtml = `<p class="event-desc">Đang giao chiến tại Ải ${sr.stage}/${sr.totalStages} • Kho Tu Vi tích lũy: <strong>${sr.vaultXp || 0}</strong>.</p>`;
        }

        panel.innerHTML = `
          <div class="collapsible-header-row">
            <div class="section-label" style="margin-bottom:0;">🌌 ${escHtml(sr.modeName)} • Ải ${sr.stage}/${sr.totalStages} • Kho +${sr.vaultXp || 0} TV</div>
          </div>
          ${buffsHtml}
          ${bodyHtml}
        `;
        return;
      }

      const lockedByFloor = floor < SECRET_REALM_CONFIG.minFloor;
      const busy = Boolean(state.isDead || !state.started || state.currentFoe || state.activeScenario || state.activeMinigame || state.activeTribulation);

      panel.innerHTML = `
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">🌌 Bí Cảnh / Dị Vực Liên Hoàn ${lockedByFloor ? `(Mở từ Tầng ${SECRET_REALM_CONFIG.minFloor})` : ""}</div>
          <button type="button" class="collapse-toggle-btn" data-sr-toggle="1" aria-expanded="${!panelUiState.collapsed}">${panelUiState.collapsed ? "Mở rộng" : "Thu gọn"}</button>
        </div>
        <div class="collapsible-body ${panelUiState.collapsed ? "is-collapsed" : ""}">
          <p class="event-desc" style="margin:6px 0 8px;">Liên chiến không tự hồi máu giữa các ải, chọn Ban Phước Roguelike sau mỗi trận thắng để đoạt Rương Hiếm.</p>
          <div class="hv-sr-mode-grid">
            ${SECRET_REALM_CONFIG.modes.map((m) => `
              <button type="button" class="option-btn" data-sr-start="${escHtml(m.id)}" ${lockedByFloor || busy ? "disabled" : ""}>
                <strong>${escHtml(m.name)}</strong><br><small>${escHtml(m.desc)}</small>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }
  };

  global.SECRET_REALM = SECRET_REALM;
})(typeof window !== "undefined" ? window : globalThis);
