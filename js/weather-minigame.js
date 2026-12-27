/*
 * Minigame Hứng Lôi Dịch — Thanh Nhịp Ngang (v1.8.22).
 * - Chỉ kích hoạt khi thời tiết hiện tại là ⛈️ Lôi Vũ, không đang trong trận đánh hay sự kiện khác.
 * - Có hồi chiêu 3 lượt (gameState.loiMinigameCooldown) để giữ cân bằng.
 * - Trúng vùng tụ lôi: nhận Tu Vi + tài nguyên nhánh; nếu Luyện Khí tầng 2-3 chưa có Thiên Lôi Dịch
 *   thì ngưng tụ trực tiếp [Thiên Lôi Dịch] (100% ở tầng 3 / Hư Võng Hạch Tâm; 45% + May Mắn ở tầng 2).
 * - Hụt nhịp: giật lôi nhẹ (-5% máu tối đa, tối thiểu còn 1 HP, không gây chết oan) & -3 Minh Tâm.
 */
const LOI_MINIGAME = (() => {
  const COOLDOWN_TURNS = 3;
  let active = false;
  let panelOpen = false;
  let lastCatchPtrMs = 0;
  let rafId = 0;
  let startTime = 0;
  let speedCyclesPerSec = 0.72; // ~1.38s/chu kỳ -> vùng ~18-24% tương đương ~0.35-0.45s
  let sweetStart = 0.40;
  let sweetWidth = 0.19;
  let cursorPos = 0;
  let cursorEl = null;
  let trackEl = null;
  let trackWidth = 0;

  function isAudioAllowed() {
    const sync = typeof window !== "undefined" ? window[Symbol.for("hvtd.audio-sync")] : null;
    if (sync && typeof sync.getEnabled === "function") return sync.getEnabled();
    return true;
  }

  let sharedAudioCtx = null;

  function getSharedAudioCtx() {
    if (typeof window === "undefined") return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
        sharedAudioCtx = new AC();
      }
      if (sharedAudioCtx.state === "suspended" && typeof sharedAudioCtx.resume === "function") {
        const p = sharedAudioCtx.resume();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      return sharedAudioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(freq, dur, type, vol) {
    if (!isAudioAllowed() || typeof window === "undefined") return;
    try {
      const ac = getSharedAudioCtx();
      if (!ac) return;
      const t0 = ac.currentTime + 0.01;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (_) {}
  }

  function canOffer(state) {
    if (!state || !state.started || state.isDead || Number(state.hp) <= 0) return false;
    if (state.currentFoe || state.activeScenario || state.activeMinigame || state.activeTribulation) return false;
    if (state.nguyenAnhChoice === "pending") return false;
    if (typeof WEATHER_SYSTEM === "undefined" || typeof WEATHER_SYSTEM.getCurrent !== "function") return false;
    const cur = WEATHER_SYSTEM.getCurrent(state);
    return Boolean(cur && cur.id === "loi-vu");
  }

  function getCooldown(state) {
    return Math.max(0, Math.floor(Number(state && state.loiMinigameCooldown) || 0));
  }

  function stopLoop() {
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
    cursorEl = null;
    trackEl = null;
    trackWidth = 0;
  }

  function step(now) {
    if (!active) return;
    if (typeof gameState !== "undefined" && !canOffer(gameState)) {
      cancel();
      return;
    }
    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(step);
    }
    const rawElapsed = (Number(now) - startTime) / 1000;
    const elapsedSec = Number.isFinite(rawElapsed) ? Math.max(0, rawElapsed) : 0;
    // Ping-pong mượt từ 0 -> 1 -> 0 (dùng transform để tránh layout thrash)
    const raw = (elapsedSec * speedCyclesPerSec * 2) % 2;
    cursorPos = raw <= 1 ? raw : 2 - raw;
    if (cursorEl) {
      if (!trackWidth && trackEl) trackWidth = trackEl.clientWidth || 0;
      if (trackWidth > 0) {
        cursorEl.style.transform = `translateX(${(cursorPos * trackWidth).toFixed(1)}px)`;
      } else {
        cursorEl.style.transform = "translateX(0px)";
      }
    }
  }

  function start(state) {
    if (!canOffer(state) || getCooldown(state) > 0 || active) return false;
    const luck = typeof getEffectiveAttr === "function" ? getEffectiveAttr("mayMan", state) : Number(state.attrs?.mayMan || 10);
    const luckNormCap = (typeof ATTR_SYSTEM !== "undefined" && Number(ATTR_SYSTEM?.config?.luckNormCap)) || 550;
    const clampedLuck = Math.max(0, Math.min(luckNormCap, Number(luck) || 0));
    const luckBonus = Math.min(0.06, (clampedLuck / luckNormCap) * 0.06);
    sweetWidth = Number((0.18 + luckBonus).toFixed(3));
    sweetStart = Number((0.18 + Math.random() * (0.64 - sweetWidth)).toFixed(3));
    speedCyclesPerSec = 0.68 + Math.random() * 0.14;
    cursorPos = 0;
    active = true;
    panelOpen = true;
    startTime = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
    if (typeof render === "function") render();
    return true;
  }

  function openPanel(state) {
    if (!canOffer(state)) return false;
    panelOpen = true;
    if (typeof render === "function") render();
    return true;
  }

  function closePanel() {
    const wasOpen = panelOpen || active;
    panelOpen = false;
    if (active) {
      active = false;
      stopLoop();
    }
    if (wasOpen && typeof render === "function") render();
  }

  function cancel() {
    if (!active && !panelOpen) return;
    active = false;
    panelOpen = false;
    stopLoop();
    if (typeof render === "function") render();
  }

  function resolveCatch(state, logFn) {
    if (!active || !state) return null;
    if (!canOffer(state)) {
      cancel();
      return null;
    }
    const pos = cursorPos;
    active = false;
    panelOpen = false;
    stopLoop();

    const hit = pos >= sweetStart && pos <= sweetStart + sweetWidth;
    state.loiMinigameCooldown = COOLDOWN_TURNS;

    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
    const floor = Math.max(1, Number(realm.floor || 1));
    const zone = typeof getCurrentMapZone === "function" ? getCurrentMapZone(state) : null;
    const say = typeof logFn === "function" ? logFn : (typeof addLog === "function" ? addLog : () => {});

    if (hit) {
      playTone(740, 0.14, "triangle", 0.08);
      playTone(1110, 0.24, "sine", 0.07);
      const baseXp = Math.round(18 * Math.pow(1.42, floor - 1));
      state.xp = Number(state.xp || 0) + baseXp;
      state.sanity = Math.min(Number(state.maxSanity || 100), Number(state.sanity || 0) + 6);
      if (state.branchId === "luyen-khi" && typeof addLuyenKhiFlow === "function") {
        addLuyenKhiFlow(14, state, null);
      } else if (typeof gainBranchResource === "function") {
        gainBranchResource(state.branchId, 12, null);
      }

      const needsLoiDich =
        state.branchId === "luyen-khi" &&
        state.kimDanGrade == null &&
        floor >= 2 &&
        floor <= 3 &&
        !(Array.isArray(state.inventory) && state.inventory.includes("mat-thien-loi-dich"));

      let gotLoiDich = false;
      if (needsLoiDich) {
        const guaranteed = floor === 3 || (zone && zone.id === "hu-vong-hach-tam");
        const chance = guaranteed
          ? 1
          : (typeof getLuckAdjustedDropChance === "function" ? getLuckAdjustedDropChance(0.45, state, 1) : 0.45);
        if (Math.random() < chance) {
          if (!Array.isArray(state.inventory)) state.inventory = [];
          state.inventory.push("mat-thien-loi-dich");
          gotLoiDich = true;
        }
      }

      if (gotLoiDich) {
        const entry = typeof getAllItemEntries === "function" ? getAllItemEntries().find((x) => x.id === "mat-thien-loi-dich") : null;
        const meta = typeof formatLootItemMetadata === "function" ? formatLootItemMetadata(entry) : "";
        say(`⚡ [Hứng Lôi Dịch] Đón chuẩn tia thiên lôi! Ngưng tụ thành [Thiên Lôi Dịch]${meta} vào Kho Đồ (+${baseXp} Tu Vi, +6 Minh Tâm).`);
        if (typeof triggerGameFeedback === "function") {
          triggerGameFeedback("loot", "⚡ Ngưng tụ thành công: Thiên Lôi Dịch!");
        }
      } else {
        say(`⚡ [Hứng Lôi Dịch] Đón chuẩn nhịp thiên lôi! Hấp thu lôi khí nhận +${baseXp} Tu Vi, +6 Minh Tâm.`);
        if (typeof triggerGameFeedback === "function") {
          triggerGameFeedback("breakthrough", `⚡ Hấp thu Thiên Lôi (+${baseXp} Tu Vi)`);
        }
      }
    } else {
      playTone(130, 0.28, "sawtooth", 0.06);
      const maxHp = Math.max(1, Number(state.maxHp || 100));
      const dmg = Math.max(1, Math.round(maxHp * 0.05));
      state.hp = Math.max(1, Number(state.hp || 1) - dmg);
      state.sanity = Math.max(1, Number(state.sanity || 1) - 3);
      say(`⛈️ [Hứng Lôi Dịch] Hụt nhịp lôi đình! Bị lôi quang phản chấn (-${dmg} Khí Huyết, -3 Minh Tâm).`);
    }

    if (typeof WEATHER_SYSTEM !== "undefined") WEATHER_SYSTEM.tickTurn(state, say);
    if (typeof syncTaintThresholds === "function") syncTaintThresholds();
    if (typeof saveGameState === "function") saveGameState(state);
    if (typeof render === "function") render();
    return hit;
  }

  function renderInto(hostEl, state) {
    if (!hostEl) return;
    if (!canOffer(state)) {
      if (active || panelOpen) {
        active = false;
        panelOpen = false;
        stopLoop();
      }
      hostEl.innerHTML = "";
      hostEl.hidden = true;
      return;
    }

    hostEl.hidden = false;
    const cd = getCooldown(state);

    if (!active) {
      stopLoop();
      const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
      const floor = Number(realm.floor || 1);
      const hasLoiDich = Array.isArray(state.inventory) && state.inventory.includes("mat-thien-loi-dich");
      const bonusNote = state.branchId === "luyen-khi" && state.kimDanGrade == null && floor >= 2 && floor <= 3 && !hasLoiDich
        ? (floor === 3 ? "Chạm trúng vùng sáng để ngưng tụ [Thiên Lôi Dịch]!" : "Cơ hội ngưng tụ [Thiên Lôi Dịch] + Tu Vi")
        : "Chạm trúng vùng sáng để hấp thu Lôi Khí (+Tu Vi & Minh Tâm)";

      hostEl.innerHTML = `
        <div class="loi-minigame-banner">
          <div class="loi-minigame-banner-text">
            <strong>◈ Cơ Duyên Lôi Vũ: Đón Tia Thiên Lôi</strong>
            <small>${cd > 0 ? `Lôi khí đang tích tụ lại — sẵn sàng sau ${cd} lượt.` : bonusNote}</small>
          </div>
          <button type="button" class="loi-minigame-start-btn" data-loi-start="1" ${cd > 0 ? "disabled" : ""}>
            ${cd > 0 ? `Chờ ${cd} lượt` : "Đón Thiên Lôi"}
          </button>
        </div>
      `;
      const btn = hostEl.querySelector('[data-loi-start="1"]');
      if (btn) btn.addEventListener("click", () => start(state));
      return;
    }

    const existingCard = hostEl.querySelector(".loi-minigame-card");
    if (!existingCard || !hostEl.querySelector("#loi-mg-track") || !hostEl.querySelector("#loi-mg-cursor")) {
      hostEl.innerHTML = `
        <div class="loi-minigame-card">
          <div class="loi-minigame-title">
            <span>◈ HỨNG LÔI DỊCH — CHẠM ĐÚNG VÙNG NGỌC</span>
            <small>Space / Chạm nút</small>
          </div>
          <div class="loi-track-wrap" id="loi-mg-track">
            <div class="loi-sweet-zone" style="left:${(sweetStart * 100).toFixed(1)}%;width:${(sweetWidth * 100).toFixed(1)}%;"></div>
            <div class="loi-cursor" id="loi-mg-cursor" style="transform:translateX(0px);"></div>
          </div>
          <div class="loi-minigame-actions">
            <button type="button" class="loi-catch-btn" data-loi-catch="1">HỨNG LÔI NGAY</button>
            <button type="button" class="loi-cancel-btn" data-loi-cancel="1">Thôi</button>
          </div>
        </div>
      `;
      const catchBtn = hostEl.querySelector('[data-loi-catch="1"]');
      const cancelBtn = hostEl.querySelector('[data-loi-cancel="1"]');
      if (catchBtn) {
        const triggerCatch = (e) => {
          const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
          if (e.type === "pointerdown") {
            lastCatchPtrMs = nowTs;
            e.preventDefault();
            e.stopPropagation();
            resolveCatch(state);
          } else if (e.type === "click") {
            if (nowTs - lastCatchPtrMs < 400) return;
            resolveCatch(state);
          }
        };
        catchBtn.addEventListener("pointerdown", triggerCatch);
        catchBtn.addEventListener("click", triggerCatch);
      }
      if (cancelBtn) cancelBtn.addEventListener("click", () => cancel());
    } else {
      const sw = existingCard.querySelector(".loi-sweet-zone");
      if (sw) {
        sw.style.left = `${(sweetStart * 100).toFixed(1)}%`;
        sw.style.width = `${(sweetWidth * 100).toFixed(1)}%`;
      }
    }

    trackEl = hostEl.querySelector("#loi-mg-track");
    trackWidth = trackEl ? (trackEl.clientWidth || 0) : 0;
    cursorEl = hostEl.querySelector("#loi-mg-cursor");
    if (cursorEl && trackWidth > 0) {
      cursorEl.style.transform = `translateX(${(cursorPos * trackWidth).toFixed(1)}px)`;
    }

    if (!rafId && typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(step);
    }
  }

  function hookWeatherCancel() {
    if (typeof WEATHER_SYSTEM === "undefined" || !WEATHER_SYSTEM || WEATHER_SYSTEM._loiCancelHooked) return;
    WEATHER_SYSTEM._loiCancelHooked = true;
    const readId = (state) => {
      if (typeof WEATHER_SYSTEM.getCurrent !== "function") return null;
      const cur = WEATHER_SYSTEM.getCurrent(state);
      return cur ? cur.id : null;
    };
    if (typeof WEATHER_SYSTEM.setWeather === "function") {
      const origSet = WEATHER_SYSTEM.setWeather.bind(WEATHER_SYSTEM);
      WEATHER_SYSTEM.setWeather = function (state, weatherId, turns, logFn) {
        const res = origSet(state, weatherId, turns, logFn);
        if (active || panelOpen) cancel();
        return res;
      };
    }
    if (typeof WEATHER_SYSTEM.tickTurn === "function") {
      const origTick = WEATHER_SYSTEM.tickTurn.bind(WEATHER_SYSTEM);
      WEATHER_SYSTEM.tickTurn = function (state, logFn) {
        const prevId = readId(state);
        const res = origTick(state, logFn);
        const nextId = readId(state);
        if ((active || panelOpen) && (nextId !== prevId || nextId !== "loi-vu")) cancel();
        return res;
      };
    }
    if (typeof WEATHER_SYSTEM.onZoneChange === "function") {
      const origZone = WEATHER_SYSTEM.onZoneChange.bind(WEATHER_SYSTEM);
      WEATHER_SYSTEM.onZoneChange = function (state, zone, logFn) {
        const prevId = readId(state);
        const res = origZone(state, zone, logFn);
        const nextId = readId(state);
        if ((active || panelOpen) && (nextId !== prevId || nextId !== "loi-vu")) cancel();
        return res;
      };
    }
  }
  hookWeatherCancel();

  if (typeof window !== "undefined") {
    window.addEventListener("resize", () => {
      if (trackEl) trackWidth = trackEl.clientWidth || 0;
    });
    window.addEventListener("keydown", (e) => {
      if (!active) return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (typeof gameState !== "undefined") resolveCatch(gameState);
      } else if (e.code === "Escape") {
        cancel();
      }
    });
  }

  return {
    isActive: () => active,
    isPanelOpen: () => panelOpen || active,
    canOffer,
    getCooldown,
    openPanel,
    closePanel,
    start: (state) => {
      hookWeatherCancel();
      return start(state);
    },
    cancel,
    resolveCatch,
    renderInto,
    hookWeatherCancel
  };
})();
if (typeof window !== "undefined") window.LOI_MINIGAME = LOI_MINIGAME;
