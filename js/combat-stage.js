/*
 * js/combat-stage.js — Võ Đài Chiến Đấu Toàn Màn Hình & Hệ Thống UI-FX (v2.1.0)
 * Kiến trúc 3 lớp tách biệt (Config/State — FX Logic deltaTime — DOM Render)
 * - Không sửa cấu trúc gameState (an toàn 100% file save cũ & Supabase)
 * - Object pool 10 số bay chạy deltaTime RAF (tự dừng khi không còn hạt)
 * - Viền ám khí ô nhiễm (Quỷ Hóa / Dị Hóa / Hắc Triều), tự tắt ở Lite Mode
 * - Tự đóng mượt sau victoryHoldMs khi kết liễu để người chơi thấy đòn cuối + Tu Vi
 * - Nút Cứu Mạng 1 chạm khi HP < 35% + Ngăn kéo Túi Chiến Đấu ngay trong trận
 */
(function (global) {
  "use strict";

  const COMBAT_UI_CONFIG = Object.freeze({
    poolSize: 10,
    floatDurationSec: 0.88,
    floatRisePx: 46,
    victoryHoldMs: 480,
    emergencyHpRatio: 0.35,
    maxBattleLogs: 3,
    vignetteThresholds: {
      ghostMid: 45,
      ghostHigh: 75,
      mutMid: 45,
      mutHigh: 75
    },
    rescuePriorityIds: [
      "vp-ho-mach-linh-dan",
      "vp-cuu-menh-huyet-ngoc",
      "vp-thien-tang-huyen-tinh",
      "vp-huyen-cot-hoan-dan",
      "vp-huyet-hoan",
      "vp-hoi-xuan-linh-tieu",
      "vp-nhuc-than-ban-nhuoc-dan",
      "vp-kim-than-ho-mach-cao",
      "vp-thien-lo-giai-doc-hoan",
      "vp-thanh-minh-dan-lo",
      "vp-hon-dang-dan-dan",
      "ho-than-dan",
      "vp-tu-linh-ngoc-dich"
    ]
  });

  function isLiteMode() {
    return Boolean(
      (typeof UI_V2 !== "undefined" && typeof UI_V2.isLiteMode === "function" && UI_V2.isLiteMode()) ||
      (typeof document !== "undefined" && document.body && document.body.classList.contains("hv-lite-ui"))
    );
  }

  function escHtml(v) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
    return String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // =========================================================================
  // PHẦN 1: UI_FX (Số bay deltaTime + Rung khung + Viền ám khí Ô Nhiễm)
  // =========================================================================
  const fxState = {
    layerEl: null,
    vignetteEl: null,
    pool: [],
    rafId: 0,
    lastTs: 0,
    jitterToggle: 0,
    shakeTimers: new WeakMap()
  };

  function ensureFxDom() {
    if (typeof document === "undefined" || !document.body) return false;
    if (!fxState.vignetteEl) {
      const vig = document.createElement("div");
      vig.id = "hv-corruption-vignette";
      vig.setAttribute("aria-hidden", "true");
      document.body.appendChild(vig);
      fxState.vignetteEl = vig;
    }
    if (!fxState.layerEl) {
      const layer = document.createElement("div");
      layer.id = "hv-fx-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
      fxState.layerEl = layer;
      fxState.pool = [];
      for (let i = 0; i < COMBAT_UI_CONFIG.poolSize; i++) {
        const el = document.createElement("div");
        el.className = "hv-float-txt";
        layer.appendChild(el);
        fxState.pool.push({
          el,
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          elapsed: 0,
          dur: COMBAT_UI_CONFIG.floatDurationSec
        });
      }
    }
    return true;
  }

  function resolveAnchorRect(target) {
    if (typeof document === "undefined") return null;
    const stage = document.getElementById("hv-combat-stage");
    const stageOpen = Boolean(stage && !stage.hidden);
    let el = null;
    if (target === "foe") {
      el = stageOpen ? document.getElementById("cs-foe-card") || document.getElementById("cs-foe-hp-bar") : document.getElementById("foe-hud");
    } else if (target === "player") {
      el = stageOpen ? document.getElementById("cs-player-card") || document.getElementById("cs-player-hp-bar") : document.getElementById("hp-bar");
    } else if (target === "xp") {
      el = stageOpen ? document.getElementById("cs-foe-card") : document.getElementById("xp-bar");
    }
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return null;
    return rect;
  }

  function stepFloatPool(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - (fxState.lastTs || now)) / 1000));
    fxState.lastTs = now;
    let activeCount = 0;
    const rise = 18;

    for (let i = 0; i < fxState.pool.length; i++) {
      const item = fxState.pool[i];
      if (!item.active) continue;
      item.elapsed += dt;
      const p = item.elapsed / item.dur;
      if (p >= 1) {
        item.active = false;
        item.el.style.display = "none";
        continue;
      }
      activeCount += 1;
      const easeOut = 1 - (1 - p) * (1 - p);
      const curX = item.x + item.vx * easeOut;
      const curY = Math.max(item.minY || 44, item.y - rise * easeOut);
      const alpha = p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35);
      const scale = p < 0.16 ? (0.86 + (p / 0.16) * 0.22) : (1.08 - Math.min(0.1, (p - 0.16) * 0.24));
      item.el.style.opacity = alpha.toFixed(3);
      item.el.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(2)})`;
    }

    if (activeCount > 0) {
      fxState.rafId = requestAnimationFrame(stepFloatPool);
    } else {
      fxState.rafId = 0;
    }
  }

  const UI_FX = {
    pop(target, text, kind = "dmg") {
      if (text && typeof COMBAT_SFX !== "undefined" && typeof COMBAT_SFX.play === "function") {
        COMBAT_SFX.play(kind);
      }
      if (!text || isLiteMode() || !ensureFxDom()) return;
      const rect = resolveAnchorRect(target);
      if (!rect) return;

      let slot = fxState.pool.find((p) => !p.active);
      if (!slot) {
        // Tái sử dụng hạt cũ nhất nếu đầy pool
        slot = fxState.pool.reduce((oldest, cur) => (cur.elapsed > oldest.elapsed ? cur : oldest), fxState.pool[0]);
      }
      if (!slot) return;

      fxState.jitterToggle = (fxState.jitterToggle + 1) % 5;
      const offsetTable = [0, -24, 24, -12, 12];
      const ox = offsetTable[fxState.jitterToggle];
      const oy = (fxState.jitterToggle % 2 === 0 ? -2 : 0);

      slot.active = true;
      slot.elapsed = 0;
      slot.dur = kind === "xp" ? COMBAT_UI_CONFIG.floatDurationSec * 1.15 : COMBAT_UI_CONFIG.floatDurationSec;
      slot.x = rect.left + rect.width * 0.5 + ox;
      const topbar = typeof document !== "undefined" ? document.querySelector("#hv-combat-stage .cs-topbar") : null;
      const topFloor = topbar && !topbar.hidden ? Math.ceil(topbar.getBoundingClientRect().bottom) : 0;
      const minFloorY = Math.max(rect.top + 26, topFloor + 26);
      const minStartY = minFloorY + 18;
      const hpBarId = target === "foe" ? "cs-foe-hp-bar" : (target === "player" ? "cs-player-hp-bar" : "");
      const hpBarEl = (hpBarId && typeof document !== "undefined") ? document.getElementById(hpBarId) : null;
      const hpRect = (hpBarEl && hpBarEl.getBoundingClientRect && hpBarEl.getBoundingClientRect().height > 0)
        ? hpBarEl.getBoundingClientRect()
        : null;
      const idealY = hpRect
        ? (hpRect.top + hpRect.height * 0.55 + oy)
        : (rect.top + Math.min(rect.height - 10, Math.max(76, rect.height * 0.72)) + oy);
      const maxSafeY = Math.max(minStartY, Math.floor(rect.bottom - 6));
      slot.minY = minFloorY;
      slot.y = Math.min(maxSafeY, Math.max(minStartY, idealY));
      slot.vx = ox * 0.20;

      slot.el.className = `hv-float-txt kind-${kind}`;
      slot.el.textContent = String(text);
      slot.el.style.display = "block";
      slot.el.style.opacity = "1";
      slot.el.style.transform = `translate3d(${slot.x.toFixed(1)}px, ${slot.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(0.9)`;

      if (!fxState.rafId) {
        fxState.lastTs = performance.now();
        fxState.rafId = requestAnimationFrame(stepFloatPool);
      }
    },

    clear() {
      if (fxState.rafId) {
        cancelAnimationFrame(fxState.rafId);
        fxState.rafId = 0;
      }
      fxState.lastTs = 0;
      for (let i = 0; i < fxState.pool.length; i++) {
        const item = fxState.pool[i];
        item.active = false;
        item.elapsed = 0;
        if (item.el) item.el.style.display = "none";
      }
    },

    shake(target, heavy = false) {
      if (isLiteMode() || typeof document === "undefined") return;
      const stage = document.getElementById("hv-combat-stage");
      const stageOpen = Boolean(stage && !stage.hidden);
      let el = null;
      if (target === "foe") {
        el = stageOpen ? document.getElementById("cs-foe-card") : document.getElementById("event-panel");
      } else if (target === "player") {
        el = stageOpen ? document.getElementById("cs-player-card") : document.querySelector(".hv-col-left .stats-panel");
      }
      if (!el) return;
      const cls = heavy ? "cs-shake-heavy" : "cs-shake-hit";
      el.classList.remove("cs-shake-hit", "cs-shake-heavy");
      void el.offsetWidth;
      el.classList.add(cls);
      const prevTimer = fxState.shakeTimers.get(el);
      if (prevTimer) clearTimeout(prevTimer);
      fxState.shakeTimers.set(el, setTimeout(() => {
        el.classList.remove("cs-shake-hit", "cs-shake-heavy");
      }, heavy ? 340 : 260));
    },

    syncVignette(state) {
      if (!ensureFxDom() || !fxState.vignetteEl) return;
      const el = fxState.vignetteEl;
      if (!state || !state.started || state.isDead || isLiteMode()) {
        el.className = "";
        return;
      }
      const g = Number(state.ghostTaint || 0);
      const m = Number(state.mutTaint || 0);
      const t = COMBAT_UI_CONFIG.vignetteThresholds;
      const hacTrieu = typeof WORLD_DECAY !== "undefined" && WORLD_DECAY.isHacTrieuActive(state);
      const ghostOn = g >= t.ghostMid;
      const mutOn = m >= t.mutMid;

      if (!ghostOn && !mutOn && !hacTrieu) {
        el.className = "";
        return;
      }
      const modeCls = hacTrieu
        ? "is-hactrieu"
        : (ghostOn && mutOn ? "is-both" : (ghostOn ? "is-ghost" : "is-mut"));
      const levelCls = (g >= t.ghostHigh || m >= t.mutHigh || hacTrieu) ? "is-high" : "is-mid";
      el.className = `${modeCls} ${levelCls}`;
    },

    onFoeDefeated(foe, rewardXp) {
      if (typeof COMBAT_SFX !== "undefined" && typeof COMBAT_SFX.play === "function") {
        COMBAT_SFX.play("victory");
      }
      COMBAT_STAGE.onFoeDefeated(foe, rewardXp);
      if (rewardXp > 0) {
        this.pop("xp", `+${rewardXp} Tu Vi`, "xp");
      }
    }
  };

  // =========================================================================
  // PHẦN 2: COMBAT_STAGE (Võ Đài Chiến Đấu Toàn Màn Hình)
  // =========================================================================
  const stageState = {
    rootEl: null,
    reopenEl: null,
    lastFoeRef: null,
    lastFoeSnap: null,
    minimized: false,
    bagOpen: false,
    victoryHoldUntil: 0,
    victoryTimer: 0,
    victoryXp: 0,
    fledThisTurn: false
  };

  function ensureStageDom() {
    if (typeof document === "undefined" || !document.body) return false;
    if (!stageState.reopenEl) {
      const btn = document.createElement("button");
      btn.id = "hv-combat-reopen";
      btn.type = "button";
      btn.hidden = true;
      btn.addEventListener("click", () => {
        stageState.minimized = false;
        if (typeof gameState !== "undefined") COMBAT_STAGE.sync(gameState);
      });
      document.body.appendChild(btn);
      stageState.reopenEl = btn;
    }

    if (!stageState.rootEl) {
      const root = document.createElement("section");
      root.id = "hv-combat-stage";
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-label", "Võ đài chiến đấu");
      root.hidden = true;
      root.innerHTML = `
        <div class="cs-shell">
          <header class="cs-topbar">
            <div class="cs-top-meta" id="cs-top-meta"></div>
            <div class="cs-top-actions">
              <button type="button" class="cs-top-btn" data-cs-cmd="toggle-bag">🎒 Túi Chiến Đấu</button>
              <button type="button" class="cs-top-btn" data-cs-cmd="minimize">Thu nhỏ ▾</button>
            </div>
          </header>

          <div class="cs-arena">
            <div class="cs-versus">
              <article id="cs-player-card" class="cs-fighter">
                <div class="cs-fighter-head">
                  <div class="cs-fighter-titles">
                    <div class="cs-role-tag">BẢN THÂN</div>
                    <h2 id="cs-player-name" class="cs-fighter-name">Đạo Hữu</h2>
                    <div id="cs-player-sub" class="cs-fighter-sub"></div>
                  </div>
                  <span id="cs-player-badge" class="cs-tier-badge">Đang giao chiến</span>
                </div>

                <div class="cs-hp-wrap">
                  <div class="cs-hp-head">
                    <span>Khí Huyết</span>
                    <button id="cs-rescue-btn" type="button" class="cs-rescue-btn" data-cs-use="" hidden></button>
                  </div>
                  <div id="cs-player-hp-bar" class="cs-hp-bar">
                    <div id="cs-player-hp-fill" class="cs-hp-fill is-player" style="width:100%"></div>
                    <span id="cs-player-hp-text" class="cs-hp-overlay">100 / 100</span>
                  </div>
                </div>

                <div class="cs-sub-bars" id="cs-player-subbars"></div>
                <div class="cs-status-chips" id="cs-player-chips"></div>
              </article>

              <article id="cs-foe-card" class="cs-fighter">
                <div class="cs-fighter-head">
                  <div id="cs-foe-portrait-frame" class="foe-portrait-frame is-stage foe-tier-normal" data-foe-id="">
                    <img id="cs-foe-portrait-img" class="foe-portrait-img" src="assets/foes/default-foe.webp" alt="Chân dung địch" decoding="async" width="512" height="512" />
                  </div>
                  <div class="cs-fighter-titles">
                    <div class="cs-role-tag">ĐỐI THỦ</div>
                    <h2 id="cs-foe-name" class="cs-fighter-name">Yêu Tà</h2>
                    <div id="cs-foe-sub" class="cs-fighter-sub"></div>
                  </div>
                  <span id="cs-foe-badge" class="cs-tier-badge">Yêu Tà</span>
                </div>

                <div class="cs-hp-wrap">
                  <div class="cs-hp-head">
                    <span>Sinh Lực Địch</span>
                    <span id="cs-foe-victory-strip" class="cs-victory-strip" hidden></span>
                    <strong id="cs-foe-atk">Công: 0</strong>
                  </div>
                  <div id="cs-foe-hp-bar" class="cs-hp-bar">
                    <div id="cs-foe-hp-fill" class="cs-hp-fill is-foe" style="width:100%"></div>
                    <span id="cs-foe-hp-text" class="cs-hp-overlay">0 / 0</span>
                  </div>
                </div>

                <div class="cs-status-chips" id="cs-foe-chips"></div>
              </article>
            </div>

            <div id="cs-mob-telegraph" class="cs-mob-telegraph" hidden>
              <div class="cs-tg-head">
                <span id="cs-tg-label" class="cs-tg-label">⚡ Báo Đòn</span>
                <span id="cs-tg-hint" class="cs-tg-hint">Bấm trúng vùng sáng để Phá Chiêu</span>
              </div>
              <div class="cs-tg-row">
                <div class="cs-tg-track">
                  <div id="cs-tg-window" class="cs-tg-window"></div>
                  <div id="cs-tg-cursor" class="cs-tg-cursor"></div>
                </div>
                <button type="button" id="cs-tg-btn" class="cs-tg-btn" data-cs-telegraph-parry="1">Phá Chiêu / Né</button>
              </div>
            </div>

            <div id="cs-linhdi-ledger" class="cs-linhdi-ledger" hidden></div>

            <div class="cs-feed-wrap">
              <div id="cs-feed" class="cs-feed" aria-live="polite"></div>
            </div>
          </div>

          <footer class="cs-dock">
            <div id="cs-quick-row" class="cs-quick-row"></div>
            <div id="cs-actions" class="cs-actions"></div>
          </footer>

          <div id="cs-bag-drawer" hidden>
            <div class="cs-bag-head">
              <div class="section-label" style="margin:0;">Túi Chiến Đấu (Đan • Phù • Thần Thông)</div>
              <button type="button" class="cs-top-btn" data-cs-cmd="close-bag">Đóng ✕</button>
            </div>
            <div id="cs-bag-grid" class="cs-bag-grid"></div>
          </div>
        </div>
      `;

      // Single Event Delegation cho toàn bộ võ đài
      root.addEventListener("click", (ev) => {
        const cmdBtn = ev.target.closest("button[data-cs-cmd]");
        if (cmdBtn) {
          const cmd = cmdBtn.dataset.csCmd;
          if (cmd === "minimize") {
            stageState.minimized = true;
            stageState.bagOpen = false;
            if (typeof gameState !== "undefined") COMBAT_STAGE.sync(gameState);
          } else if (cmd === "toggle-bag") {
            stageState.bagOpen = !stageState.bagOpen;
            if (typeof gameState !== "undefined") COMBAT_STAGE.sync(gameState);
          } else if (cmd === "close-bag") {
            stageState.bagOpen = false;
            if (typeof gameState !== "undefined") COMBAT_STAGE.sync(gameState);
          }
          return;
        }

        const useBtn = ev.target.closest("button[data-cs-use]");
        if (useBtn && !useBtn.disabled && useBtn.dataset.csUse) {
          stageState.bagOpen = false;
          if (typeof useSmOrItem === "function") useSmOrItem(useBtn.dataset.csUse);
          if (typeof render === "function") render();
          return;
        }

        const actBtn = ev.target.closest("button[data-cs-action]");
        if (actBtn && !actBtn.disabled) {
          const act = actBtn.dataset.csAction;
          if (act === "normal" && typeof performNormalAttack === "function") {
            performNormalAttack();
            if (typeof render === "function") render();
          } else if (act === "smite" && typeof performSmite === "function") {
            performSmite();
            if (typeof render === "function") render();
          } else if (act === "ghost" && typeof performGhostAttack === "function") {
            performGhostAttack();
            if (typeof render === "function") render();
          } else if (act === "flee" && typeof performFlee === "function") {
            performFlee();
            if (typeof render === "function") render();
          }
          return;
        }

        const dgBtn = ev.target.closest("button[data-cs-daogui]");
        if (dgBtn && !dgBtn.disabled && typeof useDaoguiCombatAction === "function") {
          useDaoguiCombatAction(dgBtn.dataset.csDaogui);
          return;
        }

        const tgBtn = ev.target.closest("button[data-cs-telegraph-parry]");
        if (tgBtn && !tgBtn.disabled) {
          COMBAT_STAGE.triggerMobTelegraphParry();
          return;
        }

        const ldBtn = ev.target.closest("button[data-cs-linhdi]");
        if (ldBtn && !ldBtn.disabled && typeof performLinhDiAction === "function") {
          performLinhDiAction(ldBtn.dataset.csLinhdi);
          return;
        }

        const nqBtn = ev.target.closest("button[data-cs-nguquy]");
        if (nqBtn && !nqBtn.disabled && typeof performUseNguQuySkill === "function") {
          performUseNguQuySkill(nqBtn.dataset.csNguquy);
        }
      });

      document.body.appendChild(root);
      stageState.rootEl = root;
    }
    return true;
  }

  function findEmergencyHealCandidate(state) {
    if (!state || state.isDead || Number(state.hp) <= 0 || Number(state.devouredTurnsLeft || 0) > 0) return null;
    const hpRatio = Number(state.hp || 0) / Math.max(1, Number(state.maxHp || 100));
    if (hpRatio >= COMBAT_UI_CONFIG.emergencyHpRatio) return null;
    const inv = Array.isArray(state.inventory) ? state.inventory : [];
    if (!inv.length) return null;
    const allItems = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : (typeof getSmAndItems === "function" ? getSmAndItems() : []);
    const itemMap = new Map(allItems.map((it) => [it.id, it]));
    const countOf = (id) => inv.filter((x) => x === id).length;

    const checkItem = (it) => {
      if (!it || it.isMaterial || it.consumable === false) return false;
      if (!it.effect || !(Number(it.effect.hpGain) > 0 || Number(it.effect.hpGainPct) > 0)) return false;
      if (typeof isItemAllowedForBranch === "function" && !isItemAllowedForBranch(it, state)) return false;
      if (typeof it.canUse !== "function" || !it.canUse(state)) return false;
      return true;
    };

    for (const id of COMBAT_UI_CONFIG.rescuePriorityIds) {
      const cnt = countOf(id);
      if (cnt <= 0) continue;
      const it = itemMap.get(id);
      if (checkItem(it)) return { item: it, count: cnt };
    }
    // Fallback: tìm bất kỳ đan hồi HP nào còn lại trong kho
    const seen = new Set();
    for (const id of inv) {
      if (seen.has(id)) continue;
      seen.add(id);
      const it = itemMap.get(id);
      if (checkItem(it)) return { item: it, count: countOf(id) };
    }
    return null;
  }

  function resolveQuickSlotsForCombat(state) {
    const allItems = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : [];
    const inv = Array.isArray(state.inventory) ? state.inventory : [];
    const countOf = (id) => inv.filter((x) => x === id).length;
    const candidates = typeof getQuickUseCandidates === "function" ? getQuickUseCandidates(state) : [];
    const candidateIds = new Set(candidates.map((c) => c.item.id));
    const pinnedSlots = Array.isArray(state.quickSlots) && state.quickSlots.length === 3 ? state.quickSlots : [null, null, null];
    const priorityAuto = [
      "vp-cuu-menh-huyet-ngoc", "vp-hoi-xuan-linh-tieu", "thanh-tam-dan",
      "vp-thanh-tam-phu", "ho-than-dan", "tran-ma-phu", "vp-huyet-hoan", "tieu-duong-tang-dan"
    ];
    const usedIds = new Set(pinnedSlots.filter((id) => id && countOf(id) > 0));
    return [0, 1, 2].map((idx) => {
      const pinned = pinnedSlots[idx];
      if (pinned && allItems.some((x) => x.id === pinned)) {
        const item = allItems.find((x) => x.id === pinned);
        return { item, count: countOf(pinned) };
      }
      const autoId = priorityAuto.find((pid) => candidateIds.has(pid) && countOf(pid) > 0 && !usedIds.has(pid))
        || (candidates.find((c) => !usedIds.has(c.item.id))?.item.id || null);
      if (autoId) {
        usedIds.add(autoId);
        return { item: allItems.find((x) => x.id === autoId) || null, count: countOf(autoId) };
      }
      return { item: null, count: 0 };
    });
  }

  function renderBagDrawer(state) {
    const drawer = document.getElementById("cs-bag-drawer");
    const grid = document.getElementById("cs-bag-grid");
    const bagToggle = stageState.rootEl?.querySelector('button[data-cs-cmd="toggle-bag"]');
    if (bagToggle) bagToggle.classList.toggle("is-active", stageState.bagOpen);
    if (!drawer || !grid) return;

    drawer.hidden = !stageState.bagOpen;
    if (!stageState.bagOpen) return;

    const allItems = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : [];
    const smMap = new Map(allItems.map((it) => [it.id, it]));
    const counts = new Map();
    (state.inventory || []).forEach((id) => {
      const it = smMap.get(id);
      if (!it || it.isMaterial || id === "hoang-kim-quy-hap") return;
      counts.set(id, (counts.get(id) || 0) + 1);
    });

    const list = Array.from(counts.entries()).map(([id, count]) => {
      const item = smMap.get(id);
      const allowedBranch = typeof isItemAllowedForBranch === "function" ? isItemAllowedForBranch(item, state) : true;
      const canUseOk = typeof item.canUse === "function" ? Boolean(item.canUse(state)) : false;
      const usable = !state.isDead && Number(state.hp) > 0 && allowedBranch && canUseOk && Number(state.devouredTurnsLeft || 0) === 0;
      return { item, count, usable, allowedBranch };
    }).sort((a, b) => Number(b.usable) - Number(a.usable));

    if (!list.length) {
      grid.innerHTML = `<div class="event-desc" style="grid-column:1/-1;">Không có đan dược, phù lục hay Thần Thông nào trong kho.</div>`;
      return;
    }

    grid.innerHTML = list.map(({ item, count, usable, allowedBranch }) => {
      const shortName = item.name.replace(/^(VP|SM):\s*/i, "");
      const lockTxt = !allowedBranch
        ? (item.requiresNguyenAnhAbsorb ? "Chỉ Đạo Quỷ" : "Không hợp nhánh")
        : (!usable ? (item.condText || "Đang khóa") : "");
      return `
        <button type="button" class="cs-bag-item" data-cs-use="${escHtml(item.id)}" ${usable ? "" : "disabled"}>
          <div class="cs-bag-item-top">
            <span>${escHtml(shortName)}</span>
            ${count > 1 ? `<span class="cs-quick-qty">×${count}</span>` : ""}
          </div>
          <div class="cs-bag-item-desc">${escHtml(item.desc || item.tag || "")}</div>
          ${lockTxt ? `<div class="inv-lock-reason">🔒 ${escHtml(lockTxt)}</div>` : ""}
        </button>
      `;
    }).join("");
  }

  function renderStageContent(state, foeObj, isVictoryHold) {
    // 1. Header meta
    const metaEl = document.getElementById("cs-top-meta");
    if (metaEl) {
      const zone = typeof getCurrentMapZone === "function" ? getCurrentMapZone(state) : { name: "Hư Võng" };
      const weather = typeof WEATHER_SYSTEM !== "undefined" ? WEATHER_SYSTEM.getCurrent(state) : null;
      const hacTrieu = typeof WORLD_DECAY !== "undefined" && WORLD_DECAY.isHacTrieuActive(state);
      const pills = foeObj.isSparring
        ? [`<span class="cs-pill">⚔ Luận Đạo Hư Ảnh • Không Tử Vong</span>`]
        : (foeObj.isSecretRealm && state.secretRealm
          ? [`<span class="cs-pill is-danger">🌌 ${escHtml(state.secretRealm.modeName)} • Ải ${state.secretRealm.stage}/${state.secretRealm.totalStages}</span>`]
          : [`<span class="cs-pill">🧭 ${escHtml(zone.name)}</span>`]);
      if (weather) pills.push(`<span class="cs-pill">${escHtml(weather.icon)} ${escHtml(weather.name)} (${weather.turnsLeft})</span>`);
      if (hacTrieu) pills.push(`<span class="cs-pill is-danger">⚠ Hắc Triều</span>`);
      if (state.activeZoneMutation?.name) pills.push(`<span class="cs-pill is-danger">${escHtml(state.activeZoneMutation.name)}</span>`);
      metaEl.innerHTML = pills.join("");
    }

    // 2. Thẻ Địch
    const foeCard = document.getElementById("cs-foe-card");
    const foeName = document.getElementById("cs-foe-name");
    const foeSub = document.getElementById("cs-foe-sub");
    const foeBadge = document.getElementById("cs-foe-badge");
    const foeVictoryStrip = document.getElementById("cs-foe-victory-strip");
    const foeAtk = document.getElementById("cs-foe-atk");
    const foeHpFill = document.getElementById("cs-foe-hp-fill");
    const foeHpText = document.getElementById("cs-foe-hp-text");
    const foeChips = document.getElementById("cs-foe-chips");

    const fMax = Math.max(1, Number(foeObj.maxHp || foeObj.hp || 1));
    const fCur = isVictoryHold ? 0 : Math.max(0, Number(foeObj.hp || 0));
    const fPct = Math.max(0, Math.min(100, (fCur / fMax) * 100));
    const kind = String(foeObj.kind || "Yêu Tà");
    const isOver = kind.includes("Vượt Cấp");
    const isHiddenBoss = Boolean(foeObj.isHiddenBoss || kind.includes("Boss Ẩn"));
    const isBoss = Boolean(isHiddenBoss || /Boss/.test(kind));
    const isQuyDi = Boolean(foeObj.isQuyDi || kind.includes("Quỷ Dị"));

    if (foeCard) {
      foeCard.className = "cs-fighter" +
        (isVictoryHold ? " is-defeated" : (isOver ? " cs-tier-overleveled" : isBoss ? " cs-tier-boss" : isQuyDi ? " cs-tier-quydi" : ""));
    }
    const csFrame = document.getElementById("cs-foe-portrait-frame");
    const csImg = document.getElementById("cs-foe-portrait-img");
    if (csFrame && csImg && typeof FOE_ART !== "undefined" && typeof FOE_ART.syncPortrait === "function") {
      FOE_ART.syncPortrait(csFrame, csImg, null, foeObj);
    }
    if (foeName) foeName.textContent = foeObj.name || "Yêu Tà";
    if (foeSub) foeSub.textContent = `${kind} • Nguồn: ${foeObj.origin || "Hư Võng Chi Địa"}`;
    if (foeBadge) {
      foeBadge.hidden = Boolean(isVictoryHold);
      foeBadge.className = "cs-tier-badge" + (isOver ? " is-overleveled" : isBoss ? " is-boss" : isQuyDi ? " is-quydi" : "");
      foeBadge.textContent = isOver ? "VƯỢT CẤP" : isHiddenBoss ? "☠ BOSS ẨN" : isBoss ? "★ BOSS" : isQuyDi ? "QUỶ DỊ" : "ĐỊCH THỦ";
    }
    if (foeVictoryStrip) {
      foeVictoryStrip.hidden = !isVictoryHold;
      foeVictoryStrip.textContent = isVictoryHold ? `✦ ĐÃ HẠ GỤC${stageState.victoryXp ? ` (+${stageState.victoryXp} TV)` : ""}` : "";
    }
    if (foeAtk) {
      foeAtk.hidden = Boolean(isVictoryHold);
      foeAtk.textContent = `Công: ${Number(foeObj.atk || 0)}`;
    }
    if (foeHpFill) foeHpFill.style.width = `${fPct.toFixed(1)}%`;
    if (foeHpText) foeHpText.textContent = `${fCur} / ${fMax} (${Math.round(fPct)}%)`;
    if (foeChips) {
      const chips = [];
      if (foeObj.specialTrait) {
        chips.push(foeObj.traitDispelled
          ? `<span class="cs-chip">✦ Đặc Dị Đã Phá</span>`
          : `<span class="cs-chip is-danger">${foeObj.specialTrait.label}</span>`);
      }
      if (foeObj.skipNextRetaliation) chips.push(`<span class="cs-chip is-warn">⚡ Choáng (mất lượt phản kích)</span>`);
      if (foeObj.daoguiMutation) chips.push(`<span class="cs-chip is-danger">◆ Dị Biến Kiếm Cốt (-3%/lượt)</span>`);
      if (Number(foeObj.fleeFails || 0) > 0) chips.push(`<span class="cs-chip">Chặn đường ×${foeObj.fleeFails}</span>`);
      foeChips.innerHTML = chips.join("");
    }

    // 3. Thẻ Bản Thân
    const pCard = document.getElementById("cs-player-card");
    const pName = document.getElementById("cs-player-name");
    const pSub = document.getElementById("cs-player-sub");
    const pBadge = document.getElementById("cs-player-badge");
    const pHpFill = document.getElementById("cs-player-hp-fill");
    const pHpText = document.getElementById("cs-player-hp-text");
    const pSubbars = document.getElementById("cs-player-subbars");
    const pChips = document.getElementById("cs-player-chips");
    const rescueBtn = document.getElementById("cs-rescue-btn");

    const pMaxHp = Math.max(1, Number(state.maxHp || 100));
    const pCurHp = Math.max(0, Number(state.hp || 0));
    const pHpPct = Math.max(0, Math.min(100, (pCurHp / pMaxHp) * 100));
    const isLowHp = (pCurHp / pMaxHp) < COMBAT_UI_CONFIG.emergencyHpRatio;
    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { name: "Phàm Thai", floor: 1 };
    const dispName = typeof getDisplayCharacterName === "function" ? getDisplayCharacterName(state) : (state.characterName || "Vô Danh Đạo Nhân");
    const realmShort = typeof getUiRealmTitle === "function" ? getUiRealmTitle(realm) : realm.name;

    if (pCard) pCard.classList.toggle("is-critical", isLowHp);
    if (pName) pName.textContent = dispName;
    if (pSub) pSub.textContent = `${realmShort} • Tầng ${realm.floor}`;
    if (pBadge) {
      pBadge.className = `cs-tier-badge${isLowHp ? " is-overleveled" : ""}`;
      pBadge.textContent = isLowHp ? "⚠ NGUY KỊCH" : "Đang giao chiến";
    }
    if (pHpFill) {
      pHpFill.style.width = `${pHpPct.toFixed(1)}%`;
      pHpFill.classList.toggle("is-low", isLowHp);
    }
    if (pHpText) {
      const shieldVal = Math.round(Number(state.dangGiaiShield || 0) + Number(state.tempShield || 0));
      pHpText.textContent = `${pCurHp} / ${pMaxHp} (${Math.round(pHpPct)}%)${shieldVal > 0 ? ` • Khiên +${shieldVal}` : ""}`;
    }

    if (rescueBtn) {
      const rescue = !isVictoryHold ? findEmergencyHealCandidate(state) : null;
      if (rescue) {
        const sName = rescue.item.name.replace(/^(VP|SM):\s*/i, "");
        rescueBtn.hidden = false;
        rescueBtn.dataset.csUse = rescue.item.id;
        rescueBtn.textContent = `◆ Cứu: ${sName} (×${rescue.count})`;
      } else {
        rescueBtn.hidden = true;
        rescueBtn.dataset.csUse = "";
      }
    }

    if (pSubbars) {
      const pMaxSan = Math.max(1, Number(state.maxSanity || 100));
      const pCurSan = Math.max(0, Number(state.sanity || 0));
      const pSanPct = Math.max(0, Math.min(100, (pCurSan / pMaxSan) * 100));
      const br = typeof getBranchResourceSnapshot === "function" ? getBranchResourceSnapshot(state) : null;
      const gVal = Math.max(0, Math.min(100, Number(state.ghostTaint || 0)));
      const mVal = Math.max(0, Math.min(100, Number(state.mutTaint || 0)));

      let html = `
        <div class="cs-meter">
          <div class="cs-meter-row"><span>Minh Tâm</span><strong>${pCurSan}/${pMaxSan}</strong></div>
          <div class="cs-meter-bar"><div class="cs-meter-fill fill sanity" style="width:${pSanPct.toFixed(1)}%"></div></div>
        </div>
      `;
      if (br && br.unlocked) {
        html += `
          <div class="cs-meter">
            <div class="cs-meter-row"><span>${escHtml(br.label)}</span><strong>${br.value}/${br.max}</strong></div>
            <div class="cs-meter-bar"><div class="cs-meter-fill" style="width:${br.percent.toFixed(1)}%;background:${escHtml(br.color)}"></div></div>
          </div>
        `;
      } else {
        const coreMax = Math.max(1, Number(state.branchMaxCore || 80));
        const coreCur = Math.max(0, Number(state.branchCore || 0));
        const corePct = Math.max(0, Math.min(100, (coreCur / coreMax) * 100));
        html += `
          <div class="cs-meter">
            <div class="cs-meter-row"><span>Đạo Tâm</span><strong>${coreCur}/${coreMax}</strong></div>
            <div class="cs-meter-bar"><div class="cs-meter-fill fill dao-tam" style="width:${corePct.toFixed(1)}%"></div></div>
          </div>
        `;
      }
      html += `
        <div class="cs-meter">
          <div class="cs-meter-row"><span>Quỷ Hóa</span><strong>${gVal}/100</strong></div>
          <div class="cs-meter-bar"><div class="cs-meter-fill fill ghost-taint" style="width:${gVal}%"></div></div>
        </div>
        <div class="cs-meter">
          <div class="cs-meter-row"><span>Dị Hóa</span><strong>${mVal}/100</strong></div>
          <div class="cs-meter-bar"><div class="cs-meter-fill fill mut-taint" style="width:${mVal}%"></div></div>
        </div>
      `;
      pSubbars.innerHTML = html;
    }

    if (pChips) {
      const chips = [];
      if (typeof isDangGiaiActive === "function" && isDangGiaiActive(state)) {
        const rem = typeof formatDaoGuiRemaining === "function" ? formatDaoGuiRemaining(state.dangGiaiActiveUntil - Date.now()) : "";
        chips.push(`<span class="cs-chip is-danger" data-cs-dg-chip="1">◈ Đăng Giai ${rem}</span>`);
      }
      if (Number(state.tempShield || 0) > 0) {
        chips.push(`<span class="cs-chip is-buff">🛡 Khiên +${Math.round(state.tempShield)}</span>`);
      }
      if (Number(state.nextAtkBonus || 0) > 0) {
        chips.push(`<span class="cs-chip is-warn">◈ Đòn kế +${Math.round(state.nextAtkBonus * 100)}% Công</span>`);
      }
      if (Number(state.kimThanTurns || 0) > 0) {
        chips.push(`<span class="cs-chip is-buff">🛡 Kim Thân (${state.kimThanTurns} lượt)</span>`);
      }
      if (state.hienTeStance) {
        const stTxt = state.hienTeStance === "triNhuan" ? "Trí Nhuận Ngũ Hành" : `Hiến Tế ${state.hienTeStance}%`;
        chips.push(`<span class="cs-chip is-warn">◆ ${stTxt}</span>`);
      }
      if (Number(state.devouredTurnsLeft || 0) > 0) {
        chips.push(`<span class="cs-chip is-danger">⚠ Thôn Phệ (${state.devouredTurnsLeft} lượt)</span>`);
      }
      pChips.innerHTML = chips.join("");
    }

    // 4. Dải Nhật Kí Trận (tách riêng theo từng trận, không lẫn log trận cũ hay nhắc tân thủ)
    const feedEl = document.getElementById("cs-feed");
    if (feedEl) {
      let logs = [];
      if (Array.isArray(state.logs) && state.logs.length) {
        const anchor = stageState.logSnapshotHead;
        const cutIdx = anchor != null ? state.logs.indexOf(anchor) : -1;
        const fresh = cutIdx === -1 ? state.logs : state.logs.slice(0, cutIdx);
        logs = fresh
          .filter((l) => typeof l === "string" && !l.includes("Chọn Nhánh Chủ Tu"))
          .slice(0, COMBAT_UI_CONFIG.maxBattleLogs);
      }
      feedEl.innerHTML = logs.length
        ? logs.map((line) => {
            const cls = typeof classifyLogEntry === "function" ? classifyLogEntry(line) : "";
            return `<div class="cs-feed-line ${cls}">${line}</div>`;
          }).join("")
        : `<div class="cs-feed-line">Chạm trán ${escHtml(foeObj.name || "Yêu Tà")} — hãy chọn chiêu thức!</div>`;
    }

    // 5. Thanh 3 Ô Dùng Nhanh
    const quickRow = document.getElementById("cs-quick-row");
    if (quickRow) {
      const slots = resolveQuickSlotsForCombat(state);
      const blocked = Boolean(isVictoryHold || state.isDead || Number(state.hp) <= 0 || Number(state.devouredTurnsLeft || 0) > 0);
      quickRow.innerHTML = slots.map((slot, idx) => {
        if (!slot.item) {
          return `<button type="button" class="cs-quick-btn" disabled><span class="cs-quick-name">Ô ${idx + 1}: Trống</span></button>`;
        }
        const allowed = typeof isItemAllowedForBranch !== "function" || isItemAllowedForBranch(slot.item, state);
        const usable = !blocked && slot.count > 0 && allowed && typeof slot.item.canUse === "function" && slot.item.canUse(state);
        const shortName = slot.item.name.replace(/^(VP|SM):\s*/i, "");
        return `
          <button type="button" class="cs-quick-btn" data-cs-use="${escHtml(slot.item.id)}" ${usable ? "" : "disabled"} title="${escHtml(slot.item.desc || shortName)}">
            <span class="cs-quick-name">⚡ ${escHtml(shortName)}</span>
            <span class="cs-quick-qty">×${slot.count}</span>
          </button>
        `;
      }).join("");
    }

    // 6. Bảng Nút Thao Tác Chiến Đấu
    const actionsEl = document.getElementById("cs-actions");
    if (actionsEl) {
      const lockedIds = Array.isArray(state.lockedButtonIds) ? state.lockedButtonIds : [];
      const dead = Boolean(isVictoryHold || state.isDead || Number(state.hp) <= 0);
      const isKiemTu = state.branchId === "kiem-tu";
      const kiemTuSelfCost = isKiemTu && typeof getKiemTuSmiteSelfCost === "function" ? getKiemTuSmiteSelfCost() : 0;
      const br = typeof getBranchResourceSnapshot === "function" ? getBranchResourceSnapshot(state) : null;
      const brUnlocked = Boolean(br && br.unlocked);
      const smiteLabel = brUnlocked ? `${br.actionLabel || "Phá Tà"} (${br.value})` : "Phá Tà";
      const smiteSub = brUnlocked && isKiemTu
        ? (kiemTuSelfCost > 0 ? `Xả Kiếm Khí • -${kiemTuSelfCost} HP` : "Xả toàn bộ Kiếm Khí")
        : (brUnlocked ? (br.actionHint || "Xả tài nguyên nhánh") : "Tốn HP • Chuẩn");
      const fleeBlocked = typeof isDangGiaiActive === "function" && isDangGiaiActive(state);
      const scriptureId = typeof DAOGUI_CONFIG !== "undefined" ? DAOGUI_CONFIG?.itemIds?.scripture : null;
      const showDaoGui = !isVictoryHold && Boolean(scriptureId) && typeof isDaoGuiItemEquipped === "function" && isDaoGuiItemEquipped(scriptureId, state);
      const isQuyTu = state.branchId === "quy-tu";
      const sealedQuy = !isVictoryHold && isQuyTu && typeof NGU_QUY_SYSTEM !== "undefined" ? NGU_QUY_SYSTEM.getSealed(state) : [];

      let specialHtml = "";
      if (showDaoGui && typeof getDaoGuiCombatButtonState === "function") {
        const off = getDaoGuiCombatButtonState(state, "offering");
        const tri = getDaoGuiCombatButtonState(state, "tri-nhuan");
        const dg = getDaoGuiCombatButtonState(state, "dang-giai");
        specialHtml += `
          <div class="cs-special-row">
            <button type="button" class="cs-act-btn is-special" data-cs-daogui="offering" ${off.disabled || dead ? "disabled" : ""}>
              <span class="cs-act-title">${escHtml(off.label)}</span>
              <span class="cs-act-sub">${escHtml(off.hint)}</span>
            </button>
            <button type="button" class="cs-act-btn is-special" data-cs-daogui="tri-nhuan" ${tri.disabled || dead ? "disabled" : ""}>
              <span class="cs-act-title">${escHtml(tri.label)}</span>
              <span class="cs-act-sub">${escHtml(tri.hint)}</span>
            </button>
            <button type="button" class="cs-act-btn is-special" data-cs-daogui="dang-giai" ${dg.disabled || dead ? "disabled" : ""}>
              <span class="cs-act-title">${escHtml(dg.label)}</span>
              <span class="cs-act-sub">${escHtml(dg.hint)}</span>
            </button>
          </div>
        `;
      }
      if (sealedQuy.length > 0) {
        specialHtml += `
          <div class="cs-special-row">
            ${sealedQuy.map((e) => `
              <button type="button" class="cs-act-btn is-special" data-cs-nguquy="${escHtml(e.id)}" ${dead ? "disabled" : ""}>
                <span class="cs-act-title">SM: ${escHtml(e.def.name)}</span>
                <span class="cs-act-sub">Sống Lại ${e.revival}% • +Quỷ Hóa</span>
              </button>
            `).join("")}
          </div>
        `;
      }

      actionsEl.innerHTML = `
        <button type="button" class="cs-act-btn is-primary" data-cs-action="normal" ${dead || lockedIds.includes("btn-normal-atk") ? "disabled" : ""}>
          <span class="cs-act-title">⚔ Đánh Thường</span>
          <span class="cs-act-sub">Không ô nhiễm</span>
        </button>
        <button type="button" class="cs-act-btn is-smite" data-cs-action="smite" ${dead || lockedIds.includes("btn-smite") ? "disabled" : ""}>
          <span class="cs-act-title">✦ ${escHtml(smiteLabel)}</span>
          <span class="cs-act-sub">${escHtml(smiteSub)}</span>
        </button>
        <button type="button" class="cs-act-btn is-ghost" data-cs-action="ghost" ${dead || lockedIds.includes("btn-ghost") ? "disabled" : ""}>
          <span class="cs-act-title">❖ Dẫn Quỷ</span>
          <span class="cs-act-sub">Mạnh • +Quỷ Hóa</span>
        </button>
        <button type="button" class="cs-act-btn" data-cs-action="flee" ${dead || fleeBlocked || lockedIds.includes("btn-flee") ? "disabled" : ""}>
          <span class="cs-act-title">↩ Rút Lui</span>
          <span class="cs-act-sub">${fleeBlocked ? "Đăng Giai khóa" : "Thoát địch"}</span>
        </button>
        ${specialHtml}
      `;
    }

    renderBagDrawer(state);
  }

  function clearVictoryHold() {
    if (stageState.victoryTimer) {
      clearTimeout(stageState.victoryTimer);
      stageState.victoryTimer = 0;
    }
    stageState.victoryHoldUntil = 0;
    stageState.victoryXp = 0;
  }

  function syncStageParryOverlaySafe(state) {
    if (typeof DIFFICULTY_UI !== "undefined" && typeof DIFFICULTY_UI.syncStageParryOverlay === "function") {
      DIFFICULTY_UI.syncStageParryOverlay(state);
    }
  }

  const mobTgState = {
    active: false,
    foe: null,
    progress: 0,
    chargeSec: 1.8,
    windowStart: 0.62,
    windowEnd: 0.88,
    label: "Đòn Nặng",
    rafId: 0,
    lastTs: 0,
    onResolve: null,
    visBound: false
  };

  function onTelegraphVisChange() {
    if (document.hidden) {
      mobTgState.lastTs = 0;
    } else if (mobTgState.active) {
      mobTgState.lastTs = performance.now();
    }
  }

  function updateMobTelegraphDom() {
    const box = document.getElementById("cs-mob-telegraph");
    if (!box) return;
    box.hidden = !mobTgState.active;
    if (!mobTgState.active) {
      box.classList.remove("is-window");
      return;
    }
    const lbl = document.getElementById("cs-tg-label");
    const win = document.getElementById("cs-tg-window");
    const cur = document.getElementById("cs-tg-cursor");
    const btn = document.getElementById("cs-tg-btn");
    if (lbl) lbl.textContent = "⚡ " + mobTgState.label;
    if (win) {
      win.style.left = (mobTgState.windowStart * 100).toFixed(1) + "%";
      win.style.width = ((mobTgState.windowEnd - mobTgState.windowStart) * 100).toFixed(1) + "%";
    }
    if (cur) cur.style.left = Math.min(100, Math.max(0, mobTgState.progress * 100)).toFixed(1) + "%";
    const inWin = mobTgState.progress >= mobTgState.windowStart && mobTgState.progress <= mobTgState.windowEnd;
    box.classList.toggle("is-window", inWin);
    if (btn) btn.classList.toggle("is-window", inWin);
  }

  function cancelMobTelegraph() {
    if (mobTgState.rafId) {
      cancelAnimationFrame(mobTgState.rafId);
      mobTgState.rafId = 0;
    }
    mobTgState.active = false;
    mobTgState.foe = null;
    mobTgState.onResolve = null;
    mobTgState.progress = 0;
    mobTgState.lastTs = 0;
    updateMobTelegraphDom();
  }

  function finishMobTelegraph(parried) {
    const cb = mobTgState.onResolve;
    const prog = mobTgState.progress;
    cancelMobTelegraph();
    if (typeof cb === "function") cb({ parried: Boolean(parried), progress: prog });
  }

  function stepMobTelegraph(now) {
    if (!mobTgState.active) return;
    if (typeof document !== "undefined" && document.hidden) {
      mobTgState.lastTs = 0;
      mobTgState.rafId = requestAnimationFrame(stepMobTelegraph);
      return;
    }
    const dt = mobTgState.lastTs > 0 ? Math.min(0.05, Math.max(0, (now - mobTgState.lastTs) / 1000)) : 0;
    mobTgState.lastTs = now;
    mobTgState.progress += dt / Math.max(0.4, mobTgState.chargeSec);
    if (mobTgState.progress >= 1) {
      finishMobTelegraph(false);
      return;
    }
    updateMobTelegraphDom();
    mobTgState.rafId = requestAnimationFrame(stepMobTelegraph);
  }

  function renderLinhDiStage(state, enc) {
    const root = stageState.rootEl;
    if (!root || !enc) return;
    root.classList.add("is-linh-di");
    const tgEl = document.getElementById("cs-mob-telegraph");
    if (tgEl) tgEl.hidden = true;
    const foeHpBar = document.getElementById("cs-foe-hp-bar");
    const foeHpHead = foeHpBar && foeHpBar.previousElementSibling;
    const foeAtk = document.getElementById("cs-foe-atk");
    const foeHpFill = document.getElementById("cs-foe-hp-fill");
    const foeHpText = document.getElementById("cs-foe-hp-text");
    const foeName = document.getElementById("cs-foe-name");
    const foeSub = document.getElementById("cs-foe-sub");
    const foeBadge = document.getElementById("cs-foe-badge");
    const foeCard = document.getElementById("cs-foe-card");
    const foeChips = document.getElementById("cs-foe-chips");
    const foeVictoryStrip = document.getElementById("cs-foe-victory-strip");
    const metaEl = document.getElementById("cs-top-meta");

    const supPct = Math.max(0, Math.min(100, Math.round((enc.suppression / Math.max(1, enc.suppressTarget || 100)) * 100)));
    if (metaEl) {
      metaEl.innerHTML = `<span class="cs-pill is-linhdi">◈ CHẠM TRÁN LINH DỊ</span><span class="cs-pill">Lượt ${enc.turn}</span>` +
        (enc.isQuyTu ? `<span class="cs-pill is-linhdi">Nhánh Quỷ Tu</span>` : `<span class="cs-pill">Khảo sát / Phong Ấn</span>`);
    }
    if (foeCard) foeCard.className = "cs-fighter cs-tier-quydi is-linhdi-card";
    const csFrame = document.getElementById("cs-foe-portrait-frame");
    const csImg = document.getElementById("cs-foe-portrait-img");
    if (csFrame && csImg && typeof FOE_ART !== "undefined" && typeof FOE_ART.syncPortrait === "function") {
      FOE_ART.syncPortrait(csFrame, csImg, null, { id: enc.linhDiId, name: enc.name, isQuyDi: true });
    }
    if (foeName) foeName.textContent = enc.name || "Lệ Quỷ";
    if (foeSub) foeSub.textContent = enc.loreLine || "Hiện tượng Linh Dị Vòng Ngoài";
    if (foeBadge) {
      foeBadge.hidden = false;
      foeBadge.className = "cs-tier-badge is-quydi";
      foeBadge.textContent = "LINH DỊ";
    }
    if (foeVictoryStrip) foeVictoryStrip.hidden = true;
    if (foeAtk) foeAtk.hidden = true;
    if (foeHpHead && foeHpHead.firstElementChild) foeHpHead.firstElementChild.textContent = "Áp Chế Quy Luật";
    if (foeHpFill) {
      foeHpFill.className = "cs-hp-fill is-linhdi";
      foeHpFill.style.width = supPct + "%";
    }
    if (foeHpText) foeHpText.textContent = `Áp Chế ${supPct}% (${enc.suppression}/${enc.suppressTarget})`;
    if (foeChips) {
      const chips = [];
      if (enc.ruleType === "motion_sense") {
        chips.push(enc.guardReady
          ? `<span class="cs-chip is-buff">👁 Đứng im — Quỷ Nhãn tạm mù</span>`
          : `<span class="cs-chip is-warn">👁 Con mắt đỏ đang dò chuyển động!</span>`);
      } else if (enc.ruleType === "knock_three") {
        chips.push(enc.knockActive
          ? `<span class="cs-chip is-warn">🚪 Cốc... cốc... cốc! (Đừng đáp lời)</span>`
          : `<span class="cs-chip is-buff">🕯 Tiếng gõ tạm lắng</span>`);
      } else if (enc.ruleType === "shadow_no_repeat") {
        if (enc.darkPhaseActive) chips.push(`<span class="cs-chip is-warn">🌑 Pha tối — tránh chồng bóng!</span>`);
        if (enc.lastAction) {
          const ldActNames = { probeRule: "Quan Sát", guardWait: "Hạ Khí", sealTemp: "Phong Ấn", retreat: "Rút Lui", resistGhost: "Đối Kháng", containGhost: "Giam Giữ" };
          chips.push(`<span class="cs-chip is-warn">✂ Lượt trước: ${escHtml(ldActNames[enc.lastAction] || enc.lastAction)}</span>`);
        }
      }
      if (enc.guardReady && enc.ruleType !== "motion_sense") chips.push(`<span class="cs-chip is-buff">✦ Đã Hạ Khí</span>`);
      if (enc.tempMaxHpClip > 0) chips.push(`<span class="cs-chip is-warn">Xén maxHP tạm -${enc.tempMaxHpClip}</span>`);
      foeChips.innerHTML = chips.join("");
    }

    // Cập nhật thẻ bản thân (khí huyết, minh tâm, quỷ/dị hóa)
    const pName = document.getElementById("cs-player-name");
    const pSub = document.getElementById("cs-player-sub");
    const pHpFill = document.getElementById("cs-player-hp-fill");
    const pHpText = document.getElementById("cs-player-hp-text");
    const pSubbars = document.getElementById("cs-player-subbars");
    const pMax = Math.max(1, Number(state.maxHp || 100) - Number(enc.tempMaxHpClip || 0));
    const pCur = Math.max(0, Math.min(pMax, Math.ceil(Number(state.hp || 0))));
    const pPct = Math.max(0, Math.min(100, (pCur / pMax) * 100));
    if (pName) pName.textContent = typeof getDisplayCharacterName === "function" ? getDisplayCharacterName(state) : (state.characterName || "Đạo Hữu");
    if (pSub) pSub.textContent = enc.isQuyTu ? "Quỷ Tu Chủ Tu" : "Tu Sĩ Vòng Ngoài";
    if (pHpFill) pHpFill.style.width = pPct.toFixed(1) + "%";
    if (pHpText) pHpText.textContent = `${pCur} / ${pMax}`;
    if (pSubbars) {
      const sMax = Math.max(1, Number(state.maxSanity || 100));
      const sCur = Math.max(0, Math.floor(Number(state.sanity || 0)));
      const sPct = Math.max(0, Math.min(100, (sCur / sMax) * 100));
      const gVal = Math.max(0, Math.min(100, Math.round(Number(state.ghostTaint || 0))));
      const mVal = Math.max(0, Math.min(100, Math.round(Number(state.mutTaint || 0))));
      pSubbars.innerHTML = `
        <div class="cs-meter"><div class="cs-meter-row"><span>Minh Tâm</span><strong>${sCur}/${sMax}</strong></div><div class="cs-meter-bar"><div class="cs-meter-fill fill sanity" style="width:${sPct.toFixed(1)}%"></div></div></div>
        <div class="cs-meter"><div class="cs-meter-row"><span>Quỷ Hóa</span><strong>${gVal}/100</strong></div><div class="cs-meter-bar"><div class="cs-meter-fill fill ghost-taint" style="width:${gVal}%"></div></div></div>
        <div class="cs-meter"><div class="cs-meter-row"><span>Dị Hóa</span><strong>${mVal}/100</strong></div><div class="cs-meter-bar"><div class="cs-meter-fill fill mut-taint" style="width:${mVal}%"></div></div></div>
      `;
    }

    // Sổ Ghi Quy Luật
    const ledger = document.getElementById("cs-linhdi-ledger");
    if (ledger) {
      ledger.hidden = false;
      const def = enc.def;
      const unlocked = (def && Array.isArray(def.clueSteps)) ? def.clueSteps.slice(0, enc.knownStep) : [];
      const cluesHtml = unlocked.length
        ? unlocked.map((c, idx) => `<div class="cs-ld-clue"><b>Manh mối ${idx + 1}:</b> ${escHtml(c)}</div>`).join("")
        : `<div class="cs-ld-clue is-unknown">Chưa rõ quy luật — bấm <b>Quan Sát</b> để dò tìm dấu vết.</div>`;
      ledger.innerHTML = `<div class="cs-ld-head"><span>📖 SỔ GHI QUY LUẬT • ${escHtml(enc.name)}</span><span>${unlocked.length}/${(def && def.clueSteps && def.clueSteps.length) || 2}</span></div>${cluesHtml}`;
    }

    // Nút hành động Linh Dị (khóa Đối Kháng & Giam Giữ cho đúng nhánh quy-tu)
    const actionsEl = document.getElementById("cs-actions");
    if (actionsEl) {
      const isQt = typeof OUTER_RING_GEN !== "undefined" && typeof OUTER_RING_GEN.isQuyTuPath === "function"
        ? OUTER_RING_GEN.isQuyTuPath(state)
        : Boolean(state && state.branchId === "quy-tu");
      const sealItem = typeof LINH_DI_ENGINE !== "undefined" && typeof LINH_DI_ENGINE.findAvailableSealItem === "function"
        ? LINH_DI_ENGINE.findAvailableSealItem(enc.def, state) : null;
      const sealNames = { "tran-ma-phu": "Trấn Ma Phù", "vp-thanh-tam-phu": "Thanh Tâm Phù" };
      const sc = (enc.def && enc.def.sealCost) || {};
      const sealSub = sealItem ? `Dùng 1 ${sealNames[sealItem] || sealItem}` : `${sc.fallbackSanity || 12} Minh Tâm + ${sc.fallbackLinhThach || 25} LT`;
      const probeCost = (enc.def && enc.def.backlashCost && enc.def.backlashCost.sanityPerProbe) || 6;
      let btns = `
        <button type="button" class="cs-act-btn is-linhdi-probe" data-cs-linhdi="probeRule">
          <span class="cs-act-title">👁 Quan Sát</span>
          <span class="cs-act-sub">-${probeCost} Minh Tâm • Mở quy luật</span>
        </button>
        <button type="button" class="cs-act-btn is-linhdi-guard" data-cs-linhdi="guardWait">
          <span class="cs-act-title">🛡 Thủ / Hạ Khí</span>
          <span class="cs-act-sub">Hóa giải nhịp quy luật</span>
        </button>
        <button type="button" class="cs-act-btn is-linhdi-seal" data-cs-linhdi="sealTemp">
          <span class="cs-act-title">封印 Phong Ấn Tạm</span>
          <span class="cs-act-sub">${escHtml(sealSub)}</span>
        </button>
        <button type="button" class="cs-act-btn" data-cs-linhdi="retreat">
          <span class="cs-act-title">↩ Rút Lui</span>
          <span class="cs-act-sub">Khớp luật = thoát êm</span>
        </button>
      `;
      if (isQt) {
        const canContain = enc.suppression >= (enc.suppressTarget || 100);
        const gtResist = (enc.def && enc.def.backlashCost && enc.def.backlashCost.ghostTaintPerResist) || 8;
        btns += `
          <button type="button" class="cs-act-btn is-ghost" data-cs-linhdi="resistGhost">
            <span class="cs-act-title">❖ Đối Kháng</span>
            <span class="cs-act-sub">+Áp Chế • +${gtResist} Quỷ Hóa</span>
          </button>
          <button type="button" class="cs-act-btn is-linhdi-contain" data-cs-linhdi="containGhost" ${canContain ? "" : "disabled"}>
            <span class="cs-act-title">⛓ Giam Giữ</span>
            <span class="cs-act-sub">${canContain ? "Thu vào Ngự Quỷ" : `Cần Áp Chế ${enc.suppressTarget || 100}%`}</span>
          </button>
        `;
      }
      actionsEl.innerHTML = btns;
    }

    const feedEl = document.getElementById("cs-feed");
    if (feedEl) {
      const feedLines = Array.isArray(stageState.battleFeed) && stageState.battleFeed.length
        ? stageState.battleFeed.slice(0, COMBAT_UI_CONFIG.maxBattleLogs)
        : [`◈ [Linh Dị] Đối diện «${enc.name}» — ${enc.loreLine || ""}`];
      feedEl.innerHTML = feedLines.map((l) => `<div class="cs-feed-line">${escHtml(l)}</div>`).join("");
    }
  }

  // Lô 9F: Phản hồi va chạm / Game Feel tính theo deltaTime (clamp dt khi visibilitychange)
  const feelState = {
    rafId: 0,
    lastTs: 0,
    elapsed: 0,
    duration: 0,
    kind: "",
    reduced: false,
    visBound: false
  };
  const FEEL_CLASSES = ["cs-feel-parry", "cs-feel-backlash", "cs-feel-contain"];
  const FEEL_DURATIONS = { parry: 0.18, backlash: 0.26, contain: 0.32 };

  function getFeelTarget() {
    if (!stageState.rootEl) return null;
    return stageState.rootEl.querySelector(".cs-shell") || stageState.rootEl;
  }

  function onFeelVisChange() {
    if (feelState.rafId) {
      feelState.lastTs = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    }
  }

  function clearCombatFeel() {
    if (feelState.rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(feelState.rafId);
    }
    feelState.rafId = 0;
    feelState.lastTs = 0;
    feelState.elapsed = 0;
    feelState.duration = 0;
    feelState.kind = "";
    const targets = [stageState.rootEl, getFeelTarget()].filter(Boolean);
    for (let i = 0; i < targets.length; i++) {
      const el = targets[i];
      el.classList.remove(...FEEL_CLASSES);
      el.style.transform = "";
      el.style.removeProperty("--cs-feel-alpha");
    }
  }

  function stepCombatFeel(now) {
    if (!feelState.kind || feelState.duration <= 0) {
      clearCombatFeel();
      return;
    }
    const target = getFeelTarget();
    if (!target || !stageState.rootEl || stageState.rootEl.hidden) {
      clearCombatFeel();
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now - feelState.lastTs) / 1000));
    feelState.lastTs = now;
    feelState.elapsed += dt;
    const p = Math.min(1, feelState.elapsed / feelState.duration);
    const alpha = p < 0.18 ? (p / 0.18) : Math.max(0, 1 - (p - 0.18) / 0.82);
    target.style.setProperty("--cs-feel-alpha", alpha.toFixed(3));

    if (!feelState.reduced) {
      const damp = 1 - p;
      if (feelState.kind === "parry") {
        const tx = Math.sin(p * Math.PI * 5) * 4.5 * damp;
        target.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
      } else if (feelState.kind === "backlash") {
        const tx = Math.sin(p * Math.PI * 7) * 7.5 * damp;
        const ty = Math.cos(p * Math.PI * 5) * 2.5 * damp;
        target.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      } else {
        target.style.transform = "";
      }
    } else {
      target.style.transform = "";
    }

    if (p >= 1) {
      clearCombatFeel();
      return;
    }
    feelState.rafId = requestAnimationFrame(stepCombatFeel);
  }

  function triggerCombatFeel(kind) {
    if (!FEEL_DURATIONS[kind]) return false;
    clearCombatFeel();
    if (!stageState.rootEl || stageState.rootEl.hidden) return false;
    const target = getFeelTarget();
    if (!target) return false;

    const reduced = Boolean(
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    feelState.kind = kind;
    feelState.duration = FEEL_DURATIONS[kind];
    feelState.elapsed = 0;
    feelState.reduced = reduced;
    feelState.lastTs = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();

    const cls = `cs-feel-${kind}`;
    target.classList.add(cls);
    stageState.rootEl.classList.add(cls);
    target.style.setProperty("--cs-feel-alpha", "1");

    // Hook SFX hiện có (Web Audio synth, 0 file âm thanh mới)
    if (typeof COMBAT_SFX !== "undefined" && typeof COMBAT_SFX.play === "function") {
      const sfxMap = { parry: "dodge", backlash: "hurt", contain: "victory" };
      if (sfxMap[kind]) COMBAT_SFX.play(sfxMap[kind]);
    }

    if (!feelState.visBound && typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onFeelVisChange);
      feelState.visBound = true;
    }
    if (typeof requestAnimationFrame === "function") {
      feelState.rafId = requestAnimationFrame(stepCombatFeel);
    }
    return true;
  }

  const COMBAT_STAGE = {
    config: COMBAT_UI_CONFIG,

    clearPopups() {
      UI_FX.clear();
    },

    resetBattleFeed(initialLine) {
      stageState.battleFeed = initialLine ? [String(initialLine)] : [];
    },

    pushBattleFeed(line) {
      if (!line) return;
      if (!Array.isArray(stageState.battleFeed)) stageState.battleFeed = [];
      stageState.battleFeed.unshift(String(line));
      if (stageState.battleFeed.length > 6) stageState.battleFeed.length = 6;
    },

    startMobTelegraph(foe, opts) {
      if (!foe || !foe.telegraph) return false;
      cancelMobTelegraph();
      if (!mobTgState.visBound && typeof document !== "undefined") {
        document.addEventListener("visibilitychange", onTelegraphVisChange);
        mobTgState.visBound = true;
      }
      const tg = foe.telegraph;
      mobTgState.active = true;
      mobTgState.foe = foe;
      mobTgState.progress = 0;
      mobTgState.chargeSec = Math.max(0.6, Number(tg.chargeSec) || 1.8);
      mobTgState.windowStart = Math.max(0.1, Math.min(0.85, Number(tg.windowStart) || 0.62));
      mobTgState.windowEnd = Math.max(mobTgState.windowStart + 0.1, Math.min(0.98, Number(tg.windowEnd) || 0.88));
      mobTgState.label = tg.label || "Đòn Nặng";
      mobTgState.onResolve = (opts && typeof opts.onResolve === "function") ? opts.onResolve : null;
      mobTgState.lastTs = typeof performance !== "undefined" ? performance.now() : Date.now();
      updateMobTelegraphDom();
      if (typeof requestAnimationFrame === "function") {
        mobTgState.rafId = requestAnimationFrame(stepMobTelegraph);
      }
      return true;
    },

    triggerMobTelegraphParry() {
      if (!mobTgState.active) return false;
      const inWin = mobTgState.progress >= mobTgState.windowStart && mobTgState.progress <= mobTgState.windowEnd;
      finishMobTelegraph(inWin);
      return inWin;
    },

    cancelMobTelegraph: cancelMobTelegraph,
    triggerCombatFeel: triggerCombatFeel,
    clearCombatFeel: clearCombatFeel,
    isMobTelegraphActive() { return Boolean(mobTgState.active); },
    getMobTelegraphState() {
      return {
        active: mobTgState.active,
        progress: mobTgState.progress,
        windowStart: mobTgState.windowStart,
        windowEnd: mobTgState.windowEnd,
        label: mobTgState.label
      };
    },

    onFoeDefeated(foe, rewardXp) {
      cancelMobTelegraph();
      if (!foe || stageState.minimized) return;
      clearVictoryHold();
      stageState.lastFoeSnap = { ...foe, hp: 0 };
      stageState.victoryXp = Math.max(0, Number(rewardXp) || 0);
      stageState.victoryHoldUntil = Date.now() + COMBAT_UI_CONFIG.victoryHoldMs;
      stageState.victoryTimer = setTimeout(() => {
        stageState.victoryTimer = 0;
        stageState.victoryHoldUntil = 0;
        if (typeof gameState !== "undefined") COMBAT_STAGE.sync(gameState);
      }, COMBAT_UI_CONFIG.victoryHoldMs + 20);
    },

    onFleeSuccess() {
      cancelMobTelegraph();
      clearCombatFeel();
      UI_FX.clear();
      stageState.fledThisTurn = true;
      clearVictoryHold();
    },

    isOpen() {
      return Boolean(stageState.rootEl && !stageState.rootEl.hidden);
    },

    sync(state) {
      const s = state || (typeof gameState !== "undefined" ? gameState : null);
      if (!s) return;
      UI_FX.syncVignette(s);
      if (!ensureStageDom()) return;

      const root = stageState.rootEl;
      const reopen = stageState.reopenEl;

      // Tử vong hoặc chưa bắt đầu: đóng lập tức để không che màn Tử Vong / Nhập Đạo
      if (!s.started || s.isDead || Number(s.hp) <= 0) {
        cancelMobTelegraph();
        clearCombatFeel();
        UI_FX.clear();
        clearVictoryHold();
        stageState.lastFoeRef = null;
        stageState.lastLinhDiRef = null;
        stageState.lastFoeSnap = null;
        stageState.battleFeed = [];
        stageState.logSnapshotHead = null;
        stageState.minimized = false;
        stageState.bagOpen = false;
        stageState.fledThisTurn = false;
        root.classList.remove("is-linh-di");
        root.hidden = true;
        reopen.hidden = true;
        syncStageParryOverlaySafe(s);
        return;
      }

      // Lô 9C: Chế độ chạm trán Linh Dị (encounterType: "linh-di")
      const activeLd = typeof getActiveLinhDiEncounter === "function" ? getActiveLinhDiEncounter() : null;
      if (activeLd && !activeLd.finished) {
        if (activeLd.nodeId !== stageState.lastLinhDiRef) {
          clearCombatFeel();
          UI_FX.clear();
          stageState.minimized = false;
          stageState.bagOpen = false;
          stageState.lastLinhDiRef = activeLd.nodeId;
        }
        cancelMobTelegraph();
        if (stageState.minimized) {
          clearCombatFeel();
          UI_FX.clear();
          root.classList.remove("is-linh-di");
          root.hidden = true;
          reopen.textContent = `◈ ${activeLd.name || "Linh Dị"} • Mở lại`;
          reopen.hidden = false;
          syncStageParryOverlaySafe(s);
          return;
        }
        reopen.hidden = true;
        root.hidden = false;
        renderLinhDiStage(s, activeLd);
        syncStageParryOverlaySafe(s);
        return;
      }
      stageState.lastLinhDiRef = null;
      root.classList.remove("is-linh-di");
      const ledgerEl = document.getElementById("cs-linhdi-ledger");
      if (ledgerEl) ledgerEl.hidden = true;
      const foeHpFillReset = document.getElementById("cs-foe-hp-fill");
      if (foeHpFillReset) foeHpFillReset.className = "cs-hp-fill is-foe";
      const foeHpBarEl = document.getElementById("cs-foe-hp-bar");
      if (foeHpBarEl && foeHpBarEl.previousElementSibling && foeHpBarEl.previousElementSibling.firstElementChild) {
        foeHpBarEl.previousElementSibling.firstElementChild.textContent = "Sinh Lực Địch";
      }

      // Đang có biến cố / minigame xen ngang giữa trận (vd: Rút Xương Sống Rèn Kiếm): tạm ẩn lớp phủ
      if (s.activeScenario || s.activeMinigame || s.activeTribulation) {
        cancelMobTelegraph();
        clearCombatFeel();
        UI_FX.clear();
        root.hidden = true;
        reopen.hidden = true;
        syncStageParryOverlaySafe(s);
        return;
      }

      // Đang giao chiến
      if (s.currentFoe) {
        if (s.currentFoe !== stageState.lastFoeRef) {
          cancelMobTelegraph();
          clearCombatFeel();
          UI_FX.clear();
          clearVictoryHold();
          stageState.lastFoeRef = s.currentFoe;
          stageState.battleFeed = [];
          stageState.logSnapshotHead = Array.isArray(s.logs) && s.logs.length ? s.logs[0] : null;
          stageState.minimized = false;
          stageState.bagOpen = false;
          stageState.fledThisTurn = false;
        }
        stageState.lastFoeSnap = { ...s.currentFoe };

        if (stageState.minimized) {
          cancelMobTelegraph();
          clearCombatFeel();
          UI_FX.clear();
          root.hidden = true;
          const fMax = Math.max(1, Number(s.currentFoe.maxHp || s.currentFoe.hp || 1));
          const fPct = Math.round((Math.max(0, Number(s.currentFoe.hp || 0)) / fMax) * 100);
          reopen.textContent = `⚔ ${s.currentFoe.name} (${fPct}%) • Toàn màn hình`;
          reopen.hidden = false;
          syncStageParryOverlaySafe(s);
          return;
        }

        reopen.hidden = true;
        root.hidden = false;
        renderStageContent(s, s.currentFoe, false);
        updateMobTelegraphDom();
        syncStageParryOverlaySafe(s);
        return;
      }

      // Vừa hạ gục địch: giữ võ đài thêm ~480ms để người chơi kịp nhìn HP về 0 + Tu Vi bay lên
      if (!stageState.fledThisTurn && stageState.victoryHoldUntil > Date.now() && stageState.lastFoeSnap) {
        reopen.hidden = true;
        root.hidden = false;
        renderStageContent(s, stageState.lastFoeSnap, true);
        syncStageParryOverlaySafe(s);
        return;
      }

      // Hết trận
      cancelMobTelegraph();
      clearCombatFeel();
      UI_FX.clear();
      clearVictoryHold();
      stageState.lastFoeRef = null;
      stageState.lastLinhDiRef = null;
      stageState.lastFoeSnap = null;
      stageState.battleFeed = [];
      stageState.logSnapshotHead = null;
      stageState.minimized = false;
      stageState.bagOpen = false;
      stageState.fledThisTurn = false;
      root.hidden = true;
      reopen.hidden = true;
      syncStageParryOverlaySafe(s);
    },

    tickTimers(state) {
      const s = state || (typeof gameState !== "undefined" ? gameState : null);
      if (!s || !this.isOpen() || !s.currentFoe) return;
      const now = Date.now();
      const dead = Boolean(s.isDead || Number(s.hp) <= 0);
      const fleeBtn = stageState.rootEl?.querySelector('button[data-cs-action="flee"]');
      if (fleeBtn) {
        const fleeBlocked = typeof isDangGiaiActive === "function" && isDangGiaiActive(s, now);
        fleeBtn.disabled = fleeBlocked || dead || (Array.isArray(s.lockedButtonIds) && s.lockedButtonIds.includes("btn-flee"));
        const sub = fleeBtn.querySelector(".cs-act-sub");
        if (sub) sub.textContent = fleeBlocked ? "Đăng Giai khóa" : "Thoát địch";
      }
      const dgChip = stageState.rootEl?.querySelector("[data-cs-dg-chip]");
      if (dgChip && typeof isDangGiaiActive === "function") {
        if (isDangGiaiActive(s, now)) {
          const rem = typeof formatDaoGuiRemaining === "function" ? formatDaoGuiRemaining(s.dangGiaiActiveUntil - now) : "";
          dgChip.textContent = `◈ Đăng Giai ${rem}`;
        } else {
          dgChip.remove();
        }
      }
      if (typeof getDaoGuiCombatButtonState === "function") {
        ["offering", "tri-nhuan", "dang-giai"].forEach((act) => {
          const btn = stageState.rootEl?.querySelector(`button[data-cs-daogui="${act}"]`);
          if (!btn) return;
          const st = getDaoGuiCombatButtonState(s, act, now);
          btn.disabled = st.disabled || dead;
          const t = btn.querySelector(".cs-act-title");
          const sub = btn.querySelector(".cs-act-sub");
          if (t) t.textContent = st.label;
          if (sub) sub.textContent = st.hint;
        });
      }
    },

    destroy() {
      cancelMobTelegraph();
      clearCombatFeel();
      UI_FX.clear();
      if (mobTgState.visBound && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onTelegraphVisChange);
        mobTgState.visBound = false;
      }
      if (feelState.visBound && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onFeelVisChange);
        feelState.visBound = false;
      }
      clearVictoryHold();
      stageState.lastFoeRef = null;
      stageState.lastLinhDiRef = null;
      stageState.lastFoeSnap = null;
      stageState.battleFeed = [];
      stageState.logSnapshotHead = null;
      stageState.minimized = false;
      stageState.bagOpen = false;
      if (stageState.rootEl) { stageState.rootEl.remove(); stageState.rootEl = null; }
      if (stageState.reopenEl) { stageState.reopenEl.remove(); stageState.reopenEl = null; }
      if (fxState.layerEl) { fxState.layerEl.remove(); fxState.layerEl = null; }
      if (fxState.vignetteEl) { fxState.vignetteEl.remove(); fxState.vignetteEl = null; }
      syncStageParryOverlaySafe(null);
    }
  };

  global.UI_FX = UI_FX;
  global.COMBAT_STAGE = COMBAT_STAGE;
  global.triggerCombatFeel = triggerCombatFeel;
  global.clearCombatFeel = clearCombatFeel;
})(typeof window !== "undefined" ? window : globalThis);
