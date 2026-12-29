/*
 * Hư Võng Tiên Đạo — v1.8 Đợt 3 (lõi): Ngự Quỷ — cơ chế riêng của nhánh Quỷ Tu.
 * Tham khảo tinh thần "Thần Bí Phục Tô" (Khủng Bố Sống Lại): tìm quy luật của quỷ dị để
 * chế ngự, giam vào người, vận dụng SM của nó để chiến đấu (chủ động, có giá phải trả).
 *
 * - Chỉ quỷ dị cấp C (Hạn Chế) mới chế ngự được — đúng theo bảng cấp độ trong nguyên tác.
 *   Cấp B trở lên không thể thu dung, chỉ có thể né hoặc chịu trận.
 * - Tối đa 5 ô Ngự Quỷ (gameState.nguQuy).
 * - Mỗi quỷ giam có thanh Sống Lại (Phục Tô) 0-100%, CHỈ TĂNG không giảm.
 * - Tử Cơ: giam càng nhiều quỷ thì mỗi lần dùng SM, thanh Sống Lại của quỷ đó tăng càng chậm
 *   (cân bằng lẫn nhau). Giam 1 quỷ mà liên tục dùng là tự sát, giống nguyên tác.
 * - Quỷ nào Sống Lại chạm 100% → chết thẳng, không có đường lui.
 * - Quỷ dị không chế ngự được (B/A/S) khi đi ải: 50% né được, 50% buộc chạm trán.
 *
 * Chỉnh cân bằng ở NGU_QUY_CONFIG. Nội dung quỷ dị ở QUY_DI_POOL (dễ bổ sung thêm sau).
 */
const NGU_QUY_CONFIG = {
  maxSlots: 5,
  encounterChance: 0.22, // cơ hội gặp quỷ dị thay vì bước vào ải bình thường (chỉ nhánh Quỷ Tu)
  dodgeChanceIfUntamable: 0.5,
  revivalGainPerUse: 18, // mức tăng Sống Lại cơ bản mỗi lần dùng SM, trước khi chia Tử Cơ
  revivalMinGainFloor: 3, // dù giam bao nhiêu quỷ, mỗi lần dùng vẫn tăng tối thiểu ngần này
  sealItemId: "hoang-kim-quy-hap",
  sealCostHp: 0.05, // % Khí Huyết hiện tại tiêu hao khi thi triển đúng quy luật (chọn đúng)
  // Chọn SAI hành động với quỷ dị cấp C: quy luật thật KHÔNG hiện trước, người chơi phải tự
  // đoán qua mô tả mơ hồ. Đoán sai bị phạt nặng rồi rơi vào đánh tay đôi bình thường (không
  // còn cơ hội giam trong lần chạm trán này). Quy luật thật mới hiện ra SAU khi đã chọn, và
  // KHÔNG được ghi nhớ cho lần gặp sau — mỗi lần chạm trán vẫn phải tự đoán lại từ đầu.
  wrongChoicePenalty: { hpPct: 0.15, sanityLoss: 12 },
  skillCostHp: 0.04, // % Khí Huyết hiện tại tiêu hao mỗi lần dùng SM quỷ giam
  skillCostGhost: 6 // Quỷ Hóa cộng thêm mỗi lần dùng SM quỷ giam
};

// Nội dung khởi điểm — dễ thêm quỷ dị mới bằng cách nối thêm phần tử vào mảng này.
const QUY_DI_POOL = [
  {
    id: "bong-treo-co-nhan",
    name: "Bóng Treo Cổ Nhân",
    rank: "C",
    tamable: true,
    // Mô tả MƠ HỒ hiện ra lúc chạm trán — KHÔNG nói thẳng quy luật.
    vagueHint: "Một bóng đen đung đưa ngoài khóe mắt ngươi — nhưng mỗi lần ngươi quay phắt lại, nơi đó đã trống không.",
    choices: [
      { id: "stare", label: "Nhìn thẳng vào bóng đen", correct: true },
      { id: "avoid", label: "Né tránh, không nhìn về phía đó", correct: false },
      { id: "attack", label: "Lập tức xông vào tấn công", correct: false }
    ],
    // Quy luật THẬT — chỉ hiện ra SAU khi người chơi đã chọn, dùng để giải thích kết quả.
    quyLuat: "Nó chỉ xuất hiện khi ngươi không nhìn thẳng vào nó — hễ nhìn chằm chằm là nó cứng đờ, mất sức kháng cự.",
    smDesc: "Treo Thừng Đoạt Khí: siết một đòn chí mạng bằng chính sợi dây oan nghiệt của nó.",
    smDmgMult: 2.2
  },
  {
    id: "quy-nhan",
    name: "Quỷ Nhãn",
    rank: "C",
    tamable: true,
    hasFx: true, // có hiệu ứng hình ảnh riêng (quy-nhan-fx.js), xem renderQuyDiEncounterFx trong ui.js
    vagueHint: "Một con mắt đỏ hiện ra giữa không trung, tròng mắt rung lên theo từng nhịp tim của ngươi. Ngươi càng cử động, nó càng mở to.",
    choices: [
      { id: "freeze", label: "Đứng im tuyệt đối", correct: true },
      { id: "stare", label: "Nhìn thẳng vào nó", correct: false },
      { id: "dodge", label: "Né sang một bên", correct: false }
    ],
    quyLuat: "Nó dò xét theo CHUYỂN ĐỘNG, không phải ánh nhìn — đứng im tuyệt đối thì nó mù, còn cử động dù chỉ một chút cũng bị phát hiện ngay.",
    smDesc: "Quỷ Nhãn Khóa Vong: ánh mắt xuyên thấu định thân địch nhân trong chốc lát rồi giáng đòn chí mạng.",
    smDmgMult: 2.0
  },
  {
    id: "guong-mat-khong-mieng",
    name: "Gương Mặt Không Miệng",
    rank: "C",
    tamable: true,
    vagueHint: "Nó đứng yên bất động, khuôn mặt nhẵn mịn không một đường nét, như đang chờ đợi điều gì đó từ ngươi.",
    choices: [
      { id: "shout", label: "Hét thật lớn vào mặt nó", correct: true },
      { id: "silent", label: "Im lặng lùi lại", correct: false },
      { id: "whisper", label: "Thì thầm hỏi nó là ai", correct: false }
    ],
    quyLuat: "Nó câm lặng vĩnh viễn — hét lớn một tiếng vào mặt nó sẽ khiến nó hoảng loạn, lộ sơ hở.",
    smDesc: "Vô Thanh Giam Phược: khóa chặt địch nhân trong im lặng, giảm hẳn phản kháng.",
    smDmgMult: 1.6,
    smExtra: "stun"
  },
  {
    id: "quy-sai-doi-den",
    name: "Quỷ Sai Đợi Đèn",
    rank: "B",
    tamable: false,
    quyLuat: "Nó chỉ xuất hiện nơi không có ánh sáng — đứng yên bất động, đợi đèn tắt hẳn mới ra tay; cử động trong bóng tối là tự tìm cái chết.",
    penaltyDesc: "Phá luật (cử động) khiến Quỷ Sai ra tay ngay lập tức."
  },
  {
    id: "hac-giap-tuan-da",
    name: "Hắc Giáp Tuần Dạ",
    rank: "A",
    tamable: false,
    quyLuat: "Tuần binh canh gác biên giới âm dương — không phải kẻ thù phải tiêu diệt, chỉ có thể tránh né.",
    penaltyDesc: "Nếu không thể né, buộc phải giao chiến ngang cấp cực nguy hiểm."
  }
];

function createInitialNguQuy() {
  return [];
}

function sanitizeNguQuy(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e) => e && typeof e === "object" && QUY_DI_POOL.some((q) => q.id === e.id))
    .slice(0, NGU_QUY_CONFIG.maxSlots)
    .map((e) => ({ id: e.id, revival:Number.isFinite(Number(e.revival))?Math.max(0,Math.min(100,Math.round(Number(e.revival)))):0 }));
}

function getQuyDiDef(id) {
  return QUY_DI_POOL.find((q) => q.id === id) || null;
}

const NGU_QUY_SYSTEM = {
  config: NGU_QUY_CONFIG,
  pool: QUY_DI_POOL,

  ensure(state) {
    if (!Array.isArray(state.nguQuy)) state.nguQuy = [];
    return state.nguQuy;
  },

  getSealed(state) {
    return this.ensure(state).map((e) => ({ ...e, def: getQuyDiDef(e.id) })).filter((e) => e.def);
  },

  hasFreeSlot(state) {
    return this.ensure(state).length < NGU_QUY_CONFIG.maxSlots;
  },

  isTamableFoe(foe) {
    return Boolean(foe && foe.isQuyDi && foe.quyDiDef && foe.quyDiDef.tamable);
  },

  // Gọi khi engine quyết định có nên tung ra 1 cuộc chạm trán quỷ dị thay vì quái thường.
  makeFoeFromDef(def) {
    const baseHp = 60 + 20 * (def.rank === "A" ? 4 : def.rank === "B" ? 2 : 1);
    const baseAtk = 10 + 6 * (def.rank === "A" ? 4 : def.rank === "B" ? 2 : 1);
    return {
      name: def.name,
      kind: "Quỷ Dị",
      origin: "Ngự Quỷ",
      hp: baseHp,
      maxHp: baseHp,
      atk: baseAtk,
      xp: baseHp,
      isQuyDi: true,
      quyDiDef: def
    };
  },

  maybeTriggerEncounter(state, logFn) {
    if(!state||state.isDead||Number(state.hp)<=0||state.branchId!=="quy-tu"||state.currentFoe||state.activeScenario||state.activeMinigame||state.activeTribulation||state.secretRealm)return false;
    if (Math.random() >= NGU_QUY_CONFIG.encounterChance) return false;
    const def = QUY_DI_POOL[Math.floor(Math.random() * QUY_DI_POOL.length)];
    if (!def) return false;

    if (!def.tamable) {
      if (Math.random() < NGU_QUY_CONFIG.dodgeChanceIfUntamable) {
        if (logFn) logFn(`Ngươi cảm nhận được [${def.name}] (cấp ${def.rank}) gần đó nhưng kịp lẩn tránh — ${def.quyLuat}`);
        return false;
      }
      if (logFn) logFn(`CHẠM TRÁN [${def.name}] (cấp ${def.rank}, KHÔNG THỂ CHẾ NGỰ)! ${def.quyLuat}`);
      state.hienTeStance = 0;
      state.currentFoe = this.makeFoeFromDef(def);
      return true;
    }

    // Quỷ dị cấp C: KHÔNG vào combat ngay — đưa ra 1 tình huống buộc người chơi tự đoán quy
    // luật qua mô tả mơ hồ, chưa biết trước đáp án.
    state.activeScenario = {
      id: `quy-di-${def.id}-${Date.now()}`,
      kind: "quy-di-rule-choice",
      quyDiId: def.id,
      title: `Chạm Trán: ${def.name} (cấp ${def.rank})`,
      desc: def.vagueHint,
      options: (def.choices || []).map((c) => ({ label: c.label, action: c.id, correct: c.correct }))
    };
    if (logFn) logFn(`Ngươi chạm trán [${def.name}] — một thứ gì đó không đúng với lẽ thường...`);
    return true;
  },

  // Thi triển quy luật để chế ngự quỷ dị cấp C đang giao chiến.
  // Xử lý kết quả sau khi người chơi chọn 1 hành động trong tình huống quỷ dị cấp C.
  // correct=true: đã đoán đúng quy luật. correct=false: đoán sai, bị phạt rồi rơi vào combat.
  resolveRuleChoice(state,def,correct,logFn){
    if(!state||state.isDead||Number(state.hp)<=0||!def)return{tamed:false};
    if (logFn) logFn(`Quy luật thật: ${def.quyLuat}`);

    if (!correct) {
      const hpLoss = Math.max(1, Math.round((Number.isFinite(Number(state.hp))?Number(state.hp):0) * NGU_QUY_CONFIG.wrongChoicePenalty.hpPct));
      state.hp = Math.max(0, (Number.isFinite(Number(state.hp))?Number(state.hp):0) - hpLoss);
      state.sanity = Math.max(0, (Number.isFinite(Number(state.sanity))?Number(state.sanity):0) - NGU_QUY_CONFIG.wrongChoicePenalty.sanityLoss);
      if (logFn) logFn(`Ngươi đoán sai! [${def.name}] phản kích — mất ${hpLoss} Khí Huyết và ${NGU_QUY_CONFIG.wrongChoicePenalty.sanityLoss} Minh Tâm. Giờ phải đánh tay đôi.`);
      state.hienTeStance = 0;
      state.currentFoe = this.makeFoeFromDef(def);
      return { tamed: false };
    }

    if (!this.hasFreeSlot(state)) {
      if (logFn) logFn(`Ngươi đoán đúng quy luật, nhưng đã giam đủ ${NGU_QUY_CONFIG.maxSlots}/${NGU_QUY_CONFIG.maxSlots} quỷ — hết chỗ chứa. [${def.name}] nhân cơ hội biến mất.`);
      return { tamed: false, noSlot: true };
    }
    const idx = Array.isArray(state.inventory) ? state.inventory.indexOf(NGU_QUY_CONFIG.sealItemId) : -1;
    if (idx === -1) {
      if (logFn) logFn(`Ngươi đoán đúng quy luật, nhưng thiếu Hoàng Kim Quỷ Hạp để giam. [${def.name}] nhân cơ hội biến mất.`);
      return { tamed: false, noItem: true };
    }

    const hpCost = Math.max(1, Math.round((Number.isFinite(Number(state.hp))?Number(state.hp):0) * NGU_QUY_CONFIG.sealCostHp));
    state.hp = Math.max(0, (Number.isFinite(Number(state.hp))?Number(state.hp):0) - hpCost);
    state.inventory.splice(idx, 1);
    this.ensure(state).push({ id: def.id, revival: 0 });
    if (logFn) logFn(`Chính xác! Ngươi khai thác đúng quy luật, [${def.name}] mất hết sức kháng cự và bị giam vào người (${this.ensure(state).length}/${NGU_QUY_CONFIG.maxSlots} ô Ngự Quỷ). Tốn ${hpCost} Khí Huyết.`);
    return { tamed: true };
  },

  // Dùng SM của 1 quỷ đang giam (nút chủ động trong combat).
  useSkill(state, quyDiId, applyDamageFn, logFn) {
    if(!state||state.isDead||Number(state.hp)<=0)return false;
    const sealedList=this.ensure(state);
    const sealed = sealedList.find((e) => e.id === quyDiId);
    const def = getQuyDiDef(quyDiId);
    if (!sealed || !def) {
      if (logFn) logFn("Không có quỷ này trong người.");
      return false;
    }
    if (!state.currentFoe) {
      if (logFn) logFn("Không có địch để vận dụng SM quỷ.");
      return false;
    }
    const hpCost = Math.max(1, Math.round((Number.isFinite(Number(state.hp))?Number(state.hp):0) * NGU_QUY_CONFIG.skillCostHp));
    state.hp = Math.max(0, (Number.isFinite(Number(state.hp))?Number(state.hp):0) - hpCost);
    state.ghostTaint=Math.max(0,Math.min(100,(Number(state.ghostTaint)||0)+NGU_QUY_CONFIG.skillCostGhost));

    const tuCoCount = sealedList.length;
    const gain = Math.max(
      NGU_QUY_CONFIG.revivalMinGainFloor,
      Math.round(NGU_QUY_CONFIG.revivalGainPerUse / tuCoCount)
    );
    sealed.revival=Math.max(0,Math.min(100,Math.round((Number.isFinite(Number(sealed.revival))?Number(sealed.revival):0)+gain)));

    const dmg = typeof applyDamageFn === "function" ? applyDamageFn(def.smDmgMult) : 0;
    if (logFn) {
      logFn(`Vận dụng SM [${def.name}]: ${def.smDesc} — gây ${dmg} sát thương. Sống Lại +${gain}% (nay ${sealed.revival}%, Tử Cơ ${tuCoCount} quỷ).`);
    }

    if (sealed.revival >= 100) {
      if (logFn) logFn(`[${def.name}] ĐÃ SỐNG LẠI HOÀN TOÀN bên trong cơ thể ngươi — không gì cứu được nữa.`);
      return { fatal: true };
    }
    return { fatal: false, dmg };
  },

  render(state) {
    if (typeof document === "undefined") return;
    const block = document.getElementById("ngu-quy-block");
    if(!state)return;
    const isQuyTu=state.branchId==="quy-tu";
    if (block) block.hidden = !isQuyTu;
    if (!isQuyTu) return;
    const box = document.getElementById("ngu-quy-panel");
    if (!box) return;
    const sealed = this.getSealed(state);
    if (sealed.length === 0) {
      box.innerHTML = `<div class="ngu-quy-empty">Chưa giam quỷ nào (0/${NGU_QUY_CONFIG.maxSlots}). Thi triển đúng quy luật của 1 quỷ dị cấp C để giam nó vào người.</div>`;
      return;
    }
    box.innerHTML = `<div class="ngu-quy-count">${sealed.length}/${NGU_QUY_CONFIG.maxSlots} ô Ngự Quỷ • Tử Cơ: giam càng nhiều quỷ thì Sống Lại của mỗi con tăng càng chậm</div>` +
      sealed.map((e) => {
        const _rv=Number.isFinite(Number(e.revival))?Math.max(0,Math.min(100,Math.round(Number(e.revival)))):0;
        const danger=_rv>=80;
        const rankCls = `ngu-quy-rank-${(e.def.rank || "C").toLowerCase()}`;
        return `
        <div class="ngu-quy-card${danger ? " ngu-quy-danger" : ""}">
          <div class="ngu-quy-card-head">
            <span class="ngu-quy-name">${e.def.name}</span>
            <span class="ngu-quy-rank ${rankCls}">Cấp ${e.def.rank || "C"}</span>
          </div>
          <div class="ngu-quy-quyluat">Quy luật: ${e.def.quyLuat || ""}</div>
          ${e.def.smDesc ? `<div class="ngu-quy-sm">SM: ${e.def.smDesc}</div>` : ""}
          <div class="ngu-quy-revival-row">
            <span>Sống Lại</span>
            <div class="bar ngu-quy-bar-wrap"><div class="fill ngu-quy-fill" style="width:${_rv}%"></div></div>
            <strong class="ngu-quy-val">${_rv}%</strong>
          </div>
          ${danger ? `<div class="ngu-quy-warn">Sắp sống lại hoàn toàn — hạn chế dùng SM của quỷ này!</div>` : ""}
        </div>
      `;
      }).join("");
  }
};

// --- Wrapper hành động combat (gọi từ UI) ---

function performUseNguQuySkill(quyDiId) {
  if(typeof gameState==="undefined"||gameState.isDead||Number(gameState.hp)<=0||!gameState.currentFoe)return;
  const result = NGU_QUY_SYSTEM.useSkill(
    gameState,
    quyDiId,
    (mult) => {
      const str = typeof getEffectiveAttr === "function" ? getEffectiveAttr("sucManh", gameState) : Number(gameState.attrs?.sucManh || 0);
      const body = typeof getEffectiveAttr === "function" ? getEffectiveAttr("canCot", gameState) : Number(gameState.attrs?.canCot || 0);
      const baseDmg = typeof computeBasicAttackPower === "function" ? computeBasicAttackPower(gameState) : (14 + Math.round(str * 0.75 + body * 0.35));
      const _rawD=Math.max(5,Math.round((Number.isFinite(baseDmg)?baseDmg:14)*(Number.isFinite(Number(mult))?Number(mult):1))),dmg=typeof scalePlayerDamage==="function"?scalePlayerDamage(_rawD):_rawD;
      if(typeof damageCurrentFoe==="function")damageCurrentFoe(dmg);
      return dmg;
    },
    addLog
  );
  if (!result) {
    if (typeof render === "function") render();
    return;
  }
  if (result.fatal) {
    let deathFinished = false;
    const finishDeath = () => {
      if (deathFinished) return;
      deathFinished = true;
      if (typeof killPlayer === "function") killPlayer("Quỷ giam sống lại hoàn toàn");
      if (typeof render === "function") render();
    };
    // Phục Tô chạm 100%: lazy-load và chiếu cảnh sống lại toàn màn hình rồi mới hiện log tử vong; lỗi mạng/timeout bỏ qua nhẹ nhàng.
    const fatalDef = typeof getQuyDiDef === "function" ? getQuyDiDef(quyDiId) : null;
    if (fatalDef && fatalDef.hasFx) {
      if (typeof QUY_NHAN_OVERLAY !== "undefined" && typeof QUY_NHAN_OVERLAY.playRevival === "function") {
        QUY_NHAN_OVERLAY.playRevival(finishDeath);
      } else if (typeof loadFxScriptsOnce === "function" && typeof HV_FX_SCRIPTS !== "undefined" && HV_FX_SCRIPTS.QUY_NHAN) {
        loadFxScriptsOnce(HV_FX_SCRIPTS.QUY_NHAN)
          .then(() => {
            if (typeof QUY_NHAN_OVERLAY !== "undefined" && typeof QUY_NHAN_OVERLAY.playRevival === "function") {
              QUY_NHAN_OVERLAY.playRevival(finishDeath);
            } else {
              finishDeath();
            }
          })
          .catch(() => { finishDeath(); });
      } else {
        finishDeath();
      }
    } else {
      finishDeath();
    }
    return;
  }
  if (typeof syncAndCheckDeath === "function" && syncAndCheckDeath()) return;
  if (gameState.currentFoe && typeof foeRetaliate === "function") foeRetaliate();
  if (typeof syncTaintThresholds === "function") syncTaintThresholds();
  if (typeof render === "function") render();
}
