/**
 * js/mind-methods-ui.js — Lớp UI cho 160 Tâm Pháp, Thông Thạo 5 Mốc,
 * Cổng Đột Phá 2 Lớp & Nhịp Đốn Ngộ (v3.1.1)
 * Mount gọn trong #pane-cultivate, tương thích màn ngang v3.0.0 và mobile dọc.
 * Dùng 1 delegated click listener duy nhất & dọn RAF/callback khi đổi tab.
 */
(function (global) {
  "use strict";

  const uiState = {
    branchFilter: null,   // null -> tự bám theo nhánh đang tu
    gradeFilter: null,    // null -> tự bám theo bậc yêu cầu của Cổng Đột Phá
    ownedOnly: false,
    catalogOpen: false
  };

  function getCatalog() {
    if (typeof MIND_METHODS_CATALOG !== "undefined") return MIND_METHODS_CATALOG;
    return global.MIND_METHODS_CATALOG || null;
  }

  function getSys() {
    if (typeof MIND_METHODS_SYSTEM !== "undefined") return MIND_METHODS_SYSTEM;
    return global.MIND_METHODS_SYSTEM || null;
  }

  function getStateSafe(explicit) {
    if (explicit) return explicit;
    if (typeof gameState !== "undefined" && gameState) return gameState;
    return global.gameState || null;
  }

  function getLogFn() {
    if (typeof addLog === "function") return addLog;
    return typeof global.addLog === "function" ? global.addLog : null;
  }

  function triggerMainRender() {
    if (typeof render === "function") render();
    else if (typeof global.render === "function") global.render();
  }

  function esc(str) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function formatStatsLine(stats, mult = 1, statLabels = {}) {
    const parts = [];
    Object.keys(stats || {}).forEach((k) => {
      const raw = Number(stats[k] || 0) * mult;
      if (!raw) return;
      const val = Math.round(raw * 10) / 10;
      const label = statLabels[k] || k;
      const sign = val > 0 ? "+" : "";
      const suffix = k === "ghostGainMod" ? "" : "%";
      parts.push(`${label} ${sign}${val}${suffix}`);
    });
    return parts.join(" • ") || "—";
  }

  function ensureHost() {
    const pane = document.getElementById("pane-cultivate");
    if (!pane) return null;
    let panel = document.getElementById("nv-mind-methods-panel");
    if (!panel) {
      panel = document.createElement("section");
      panel.id = "nv-mind-methods-panel";
      panel.className = "sub-section hv-mind-panel";
      panel.setAttribute("aria-label", "Tâm Pháp và Cổng Đột Phá");
      const resources = pane.querySelector(".action-resources");
      if (resources && resources.nextSibling) {
        pane.insertBefore(panel, resources.nextSibling);
      } else {
        pane.appendChild(panel);
      }
    }
    bindDelegatedEvents(panel);
    return panel;
  }

  function updateEnlightenmentDom(mg) {
    const panel = document.getElementById("nv-mind-methods-panel");
    if (!panel) return;
    const cursor = panel.querySelector(".hv-mind-enlight-cursor");
    const timer = panel.querySelector(".hv-mind-enlight-timer");
    if (cursor && mg) {
      cursor.style.left = `${(mg.cursor * 100).toFixed(2)}%`;
    }
    if (timer && mg) {
      timer.textContent = `${mg.remaining.toFixed(1)}s`;
    }
  }

  function bindDelegatedEvents(panel) {
    if (!panel || panel.dataset.mindBound === "1") return;
    panel.dataset.mindBound = "1";

    panel.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-mind-action]");
      if (!target) return;
      const sys = getSys();
      const st = getStateSafe();
      if (!sys || !st) return;
      const logFn = getLogFn();
      const action = target.dataset.mindAction;

      if (action === "toggle-catalog") {
        uiState.catalogOpen = !uiState.catalogOpen;
        render(st);
        return;
      }
      if (action === "filter-branch") {
        uiState.branchFilter = target.dataset.branch || null;
        render(st);
        return;
      }
      if (action === "filter-grade") {
        uiState.gradeFilter = Number(target.dataset.grade) || 1;
        render(st);
        return;
      }
      if (action === "toggle-owned") {
        uiState.ownedOnly = !uiState.ownedOnly;
        render(st);
        return;
      }
      if (action === "claim-starter") {
        sys.claimStarterMindMethod(st, logFn);
        triggerMainRender();
        return;
      }
      if (action === "equip") {
        const id = target.dataset.methodId;
        if (id) sys.equipMindMethod(id, st, logFn);
        triggerMainRender();
        return;
      }
      if (action === "unequip") {
        sys.unequipMindMethod(st, logFn);
        triggerMainRender();
        return;
      }
      if (action === "combine-frags") {
        const grade = Number(target.dataset.grade || 1);
        sys.combineFragments(grade, st, logFn);
        triggerMainRender();
        return;
      }
      if (action === "item-learn" || action === "item-absorb" || action === "item-keep") {
        const id = target.dataset.methodId;
        const mode = action === "item-learn" ? "learn" : action === "item-absorb" ? "absorb" : "keep";
        if (id && typeof sys.useMindMethodItem === "function") {
          sys.useMindMethodItem(id, mode, st, logFn);
        }
        triggerMainRender();
        return;
      }
      if (action === "start-enlight") {
        sys.setEnlightenmentCallbacks(updateEnlightenmentDom, () => triggerMainRender());
        sys.startEnlightenment(st, { source: "bottleneck", logFn });
        render(st);
        return;
      }
      if (action === "hit-enlight") {
        sys.attemptEnlightenmentBeat(st, logFn);
        triggerMainRender();
      }
    });
  }

  function renderStageBar(pct, stageName, mastery, cap) {
    const safePct = Math.max(0, Math.min(100, Number(pct || 0)));
    return `
      <div class="hv-mind-bar-wrap">
        <div class="hv-mind-bar-head">
          <span>Mốc: <strong>${esc(stageName)}</strong></span>
          <span>${mastery}/${cap} (${safePct}%)</span>
        </div>
        <div class="hv-mind-bar-track">
          <div class="hv-mind-bar-fill ${safePct >= 80 ? "is-unlocked" : ""}" style="width:${safePct}%"></div>
          <i class="hv-mind-tick" style="left:25%" title="Tiểu Thành 25%"></i>
          <i class="hv-mind-tick" style="left:55%" title="Đại Thành 55%"></i>
          <i class="hv-mind-tick is-gate" style="left:80%" title="Viên Mãn 80% • Cổng Đột Phá"></i>
        </div>
      </div>
    `;
  }

  function render(state) {
    const st = getStateSafe(state);
    const cat = getCatalog();
    const sys = getSys();
    if (!st || !cat || !sys) return;

    const panel = ensureHost();
    if (!panel) return;

    // Tính lười bế quan khi render tab Tu Luyện (không setInterval)
    sys.syncMeditationProgress(st, Date.now(), null, false);

    const myBranch = sys.getMindBranchForGameBranch(st.branchId);
    const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { name: "Phàm Cảnh", floor: 1, xpReq: 100 };
    const gate = sys.checkBreakthroughGate(st, st.realmIndex, realm);
    const active = sys.getActiveBonuses(st);
    const mg = sys.getEnlightenmentState();

    if (mg.active) {
      sys.setEnlightenmentCallbacks(updateEnlightenmentDom, () => triggerMainRender());
    }

    if (!uiState.branchFilter) uiState.branchFilter = myBranch;
    if (!uiState.gradeFilter) uiState.gradeFilter = gate.requiredGrade;

    const ownedInMyBranch = st.mindMethods.filter((id) => cat.getById(id)?.branch === myBranch);
    const xpCur = Math.floor(Number(st.xp || 0));
    const xpReq = Math.max(1, Number(realm.xpReq || 100));
    const xpOk = xpCur >= xpReq;

    // Phần 1: Cổng Đột Phá 2 lớp
    const gateHtml = `
      <div class="hv-mind-gate ${gate.ok ? "is-pass" : "is-lock"}">
        <div class="hv-mind-gate-title">
          <span>Cổng Đột Phá • ${esc(gate.gateLabel)}</span>
          <span class="hv-mind-badge ${gate.ok ? "is-pass" : "is-lock"}">${gate.ok ? "Mở Lớp #1" : "Khóa Lớp #1"}</span>
        </div>
        <div class="hv-mind-cond">
          <strong>1. Tâm Pháp (${esc(gate.mindBranchName)} • ${esc(gate.requiredGradeName)}+ Viên Mãn 80%):</strong>
          <span>${esc(gate.reason)}</span>
          ${renderStageBar(
            gate.progressPct,
            gate.best ? gate.best.stage.name : "Chưa có",
            gate.best ? gate.best.mastery : 0,
            gate.best ? gate.best.cap : (cat.getGrade(gate.requiredGrade)?.cap || 60)
          )}
        </div>
        <div class="hv-mind-cond hv-mind-cond-layer2">
          <strong>2. Tu Vi &amp; Độ Kiếp:</strong>
          <span class="${xpOk ? "is-pass" : ""}">${xpCur} / ${xpReq} Tu Vi ${xpOk ? "✓" : "(chưa đủ)"}</span>
        </div>
      </div>
    `;

    // Phần 2: Tâm Pháp đang vận chuyển + nút Nhận Nhập Môn nếu chưa có
    const renderMindIcon = (m, size) => (
      typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
        ? global.HV_ICON_REGISTRY.renderIcon(m.id, {
            size,
            rarity: m.gradeName,
            rank: m.gradeRank,
            branch: m.branch,
            alt: m.name
          })
        : ""
    );
    const renderGradeBadge = (gradeName) => (
      typeof global.TIER_CONFIG !== "undefined" && typeof global.TIER_CONFIG.getBadgeHtml === "function"
        ? global.TIER_CONFIG.getBadgeHtml(gradeName)
        : `<span class="hv-mind-tag">${esc(gradeName)}</span>`
    );

    const activeHtml = active.activeMethod
      ? `
        <div class="hv-mind-active">
          <div class="hv-mind-active-head">
            <div class="hv-icon-row">
              ${renderMindIcon(active.activeMethod, 42)}
              <div class="hv-icon-row__body">
                <strong>${esc(active.activeMethod.name)}</strong>
                <div class="hv-mind-card-meta">${renderGradeBadge(active.activeMethod.gradeName)} <span>• ${esc(active.activeMethod.styleName)}</span></div>
              </div>
            </div>
            <button type="button" class="hv-mind-btn-sm" data-mind-action="unequip">Tháo</button>
          </div>
          <div class="hv-mind-stats">Hiệu lực ${Math.round(active.stage.effectMult * 100)}% (${esc(active.stage.name)}): ${esc(formatStatsLine(active.stats, 1, cat.STAT_LABELS))}</div>
          ${renderStageBar(active.pct, active.stage.name, active.mastery, active.cap)}
        </div>
      `
      : `
        <div class="hv-mind-active is-empty">
          <span>Chưa vận chuyển Tâm Pháp chủ tu.</span>
          ${ownedInMyBranch.length === 0
            ? `<button type="button" class="hv-mind-btn-primary" data-mind-action="claim-starter">Nhận Tâm Pháp Nhập Môn (Hạ)</button>`
            : `<span class="hv-mind-muted">Mở kho 160 Tâm Pháp bên dưới để trang bị.</span>`}
        </div>
      `;

    // Phần 3: Nhịp Đốn Ngộ (khi đang chạy hoặc cận Viên Mãn 75-79%)
    let enlightHtml = "";
    const inBottleneck = Boolean(active.activeMethod && active.ratio >= 0.75 && active.ratio < 0.80);
    if (mg.active) {
      enlightHtml = `
        <div class="hv-mind-enlight is-live">
          <div class="hv-mind-enlight-head">
            <strong>⚡ Nhịp Đốn Ngộ • ${esc(mg.methodName)}</strong>
            <span class="hv-mind-enlight-timer">${mg.remaining.toFixed(1)}s</span>
          </div>
          <div class="hv-mind-enlight-track">
            <div class="hv-mind-enlight-zone" style="left:${mg.zoneStart * 100}%;width:${(mg.zoneEnd - mg.zoneStart) * 100}%"></div>
            <div class="hv-mind-enlight-cursor" style="left:${(mg.cursor * 100).toFixed(2)}%"></div>
          </div>
          <button type="button" class="hv-mind-btn-enlight" data-mind-action="hit-enlight">
            CHẠM NGAY KHI VÀO VÙNG SÁNG (×2.5 / Phá Viên Mãn)
          </button>
        </div>
      `;
    } else if (inBottleneck) {
      const cdSec = Math.ceil(mg.cooldownRemainingMs / 1000);
      enlightHtml = `
        <div class="hv-mind-enlight">
          <span>Bình cảnh cận Viên Mãn (${active.pct}%): có thể kích hoạt Nhịp Đốn Ngộ 3 giây để phá nút thắt!</span>
          <button type="button" class="hv-mind-btn-primary" data-mind-action="start-enlight" ${cdSec > 0 ? "disabled" : ""}>
            ${cdSec > 0 ? `Hồi chiêu (${cdSec}s)` : "⚡ Khai Mở Nhịp Đốn Ngộ"}
          </button>
        </div>
      `;
    }

    // Phần 4: Tàn Quyển chống kẹt RNG (chỉ hiện các bậc đang có mảnh)
    const fragRanks = Object.keys(st.mindMethodFragments || {})
      .map((k) => Number(k))
      .filter((r) => r >= 1 && r <= 10 && Number(st.mindMethodFragments[String(r)] || 0) > 0)
      .sort((a, b) => a - b);
    const fragsHtml = fragRanks.length
      ? `
        <div class="hv-mind-frags">
          <div class="hv-mind-sublabel">Tàn Quyển Tâm Pháp (Ghép 3 cùng bậc → chắc chắn ra nhánh ${esc(gate.mindBranchName)}):</div>
          <div class="hv-mind-frag-list">
            ${fragRanks.map((r) => {
              const g = cat.getGrade(r);
              const cnt = Number(st.mindMethodFragments[String(r)] || 0);
              const ready = cnt >= 3;
              return `
                <button type="button" class="hv-mind-frag-btn ${ready ? "is-ready" : ""}" data-mind-action="combine-frags" data-grade="${r}" ${ready ? "" : "disabled"}>
                  ${esc(g.name)}: ${cnt}/3 ${ready ? "• Ghép" : ""}
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `
      : "";

    // Phần 5: Bộ lọc & Kho 160 Tâm Pháp (thu gọn gọn gàng cho mobile/ngang)
    let catalogHtml = "";
    if (uiState.catalogOpen) {
      const branchChips = cat.MIND_BRANCHES.map((b) => `
        <button type="button" class="hv-mind-chip ${uiState.branchFilter === b.id ? "is-active" : ""}" data-mind-action="filter-branch" data-branch="${b.id}">
          ${esc(b.name)}${b.id === myBranch ? " ★" : ""}
        </button>
      `).join("");

      const gradeChips = cat.MIND_GRADES.map((g) => `
        <button type="button" class="hv-mind-chip ${uiState.gradeFilter === g.rank ? "is-active" : ""}" data-mind-action="filter-grade" data-grade="${g.rank}">
          ${esc(g.name)}
        </button>
      `).join("");

      const list = cat.getByBranchAndGrade(uiState.branchFilter, uiState.gradeFilter).filter((m) =>
        uiState.ownedOnly ? st.mindMethods.includes(m.id) : true
      );

      const hasLowerMasteredByBranch = {};
      const cards = list.length
        ? list.map((m) => {
            const p = sys.getMethodProgress(st, m.id);
            const compatible = m.branch === myBranch;
            const inheritedAlready = Boolean(st.mindMethodInherited?.[m.id]);
            const cacheKey = `${m.branch}:${m.gradeRank}`;
            if (!(cacheKey in hasLowerMasteredByBranch)) {
              hasLowerMasteredByBranch[cacheKey] = st.mindMethods.some((oid) => {
                const o = cat.getById(oid);
                return o && o.branch === m.branch && o.gradeRank < m.gradeRank && (sys.getMastery(st, oid) / o.cap) >= 0.80;
              });
            }
            const canInherit = p.owned && compatible && !inheritedAlready && hasLowerMasteredByBranch[cacheKey];
            const actionBtn = !p.owned
              ? `<span class="hv-mind-muted">Chưa sở hữu</span>`
              : p.active
              ? `<button type="button" class="hv-mind-btn-sm" data-mind-action="unequip">Đang vận</button>`
              : compatible
              ? `<button type="button" class="hv-mind-btn-primary" data-mind-action="equip" data-method-id="${m.id}">Vận chuyển</button>`
              : `<span class="hv-mind-muted">Khác nhánh</span>`;

            return `
              <article class="hv-mind-card ${p.owned ? "is-owned" : "is-unowned"} ${p.active ? "is-active" : ""}">
                <div class="hv-mind-card-top">
                  <div class="hv-icon-row">
                    ${renderMindIcon(m, 40)}
                    <div class="hv-icon-row__body">
                      <strong>${esc(m.name)}</strong>
                      <div class="hv-mind-card-meta">${renderGradeBadge(m.gradeName)} • ${esc(m.branchName)} • ${esc(m.styleName)}</div>
                    </div>
                  </div>
                  ${actionBtn}
                </div>
                <div class="hv-mind-stats">${esc(formatStatsLine(m.stats, p.owned ? p.stage.effectMult : 1, cat.STAT_LABELS))}</div>
                ${inheritedAlready ? `<div class="hv-mind-inherit-tag">Đã kế thừa +15% cùng nhánh</div>` : canInherit ? `<div class="hv-mind-inherit-tag is-ready">Sẵn sàng kế thừa +${Math.floor(m.cap * 0.15)} Thông Thạo khi trang bị</div>` : ""}
                ${p.owned ? renderStageBar(p.pct, p.stage.name, p.mastery, p.cap) : `<div class="hv-mind-cap-note">Cap thông thạo: ${m.cap} (Viên Mãn: ${Math.ceil(m.cap * 0.8)})</div>`}
              </article>
            `;
          }).join("")
        : `<div class="hv-mind-empty">Không có Tâm Pháp phù hợp bộ lọc hiện tại.</div>`;

      catalogHtml = `
        <div class="hv-mind-catalog">
          <div class="hv-mind-filter-row">${branchChips}</div>
          <div class="hv-mind-filter-row hv-mind-grade-row">${gradeChips}</div>
          <div class="hv-mind-filter-tools">
            <button type="button" class="hv-mind-chip ${uiState.ownedOnly ? "is-active" : ""}" data-mind-action="toggle-owned">
              ${uiState.ownedOnly ? "✓ Chỉ bộ đã có" : "Hiện tất cả (4 bộ/bậc)"}
            </button>
            <span class="hv-mind-muted">Đã sở hữu: ${st.mindMethods.length}/160</span>
          </div>
          <div class="hv-mind-grid">${cards}</div>
        </div>
      `;
    }

    // Phần 4b: Túi Bí Kíp Tâm Pháp (mindMethodItems) — chưa có thì [Học], đã có thì [Hấp thụ +Thông Thạo] hoặc [Giữ lại bán Chợ]
    const bagIds = Object.keys(st.mindMethodItems || {}).filter(
      (id) => Number(st.mindMethodItems[id] || 0) > 0 && Boolean(cat.getById(id))
    );
    const bagHtml = bagIds.length
      ? `
        <div class="hv-mind-bag">
          <div class="hv-mind-sublabel">Túi Bí Kíp Tâm Pháp (${bagIds.reduce((s, id) => s + Number(st.mindMethodItems[id] || 0), 0)} quyển):</div>
          <div class="hv-mind-bag-list">
            ${bagIds.map((id) => {
              const m = cat.getById(id);
              const cnt = Number(st.mindMethodItems[id] || 0);
              const owned = st.mindMethods.includes(id);
              const btns = owned
                ? `<button type="button" class="hv-mind-btn-primary" data-mind-action="item-absorb" data-method-id="${m.id}">Hấp thụ +Thông Thạo</button>
                   <button type="button" class="hv-mind-btn-sm" data-mind-action="item-keep" data-method-id="${m.id}">Giữ lại bán Chợ</button>`
                : `<button type="button" class="hv-mind-btn-primary" data-mind-action="item-learn" data-method-id="${m.id}">Học Bí Kíp</button>
                   <button type="button" class="hv-mind-btn-sm" data-mind-action="item-keep" data-method-id="${m.id}">Giữ lại bán Chợ</button>`;
              return `
                <div class="hv-mind-bag-row">
                  <div class="hv-mind-bag-info hv-icon-row">
                    ${renderMindIcon(m, 34)}
                    <div class="hv-icon-row__body">
                      <strong>${esc(m.name)} ×${cnt}</strong>
                      <div class="hv-mind-card-meta">${renderGradeBadge(m.gradeName)} • ${esc(m.branchName)} • ${owned ? "Đã sở hữu" : "Chưa học"}</div>
                    </div>
                  </div>
                  <div class="hv-mind-bag-actions">${btns}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `
      : "";

    panel.innerHTML = `
      <div class="hv-mind-header">
        <div class="section-label" style="margin-bottom:0;">TÂM PHÁP (160 BỘ) &amp; THÔNG THẠO</div>
        <button type="button" class="collapse-toggle-btn" data-mind-action="toggle-catalog">
          ${uiState.catalogOpen ? "Thu gọn kho" : `Mở kho (${st.mindMethods.length}/160)`}
        </button>
      </div>
      ${gateHtml}
      ${activeHtml}
      ${enlightHtml}
      ${bagHtml}
      ${fragsHtml}
      ${catalogHtml}
    `;
  }

  function onTabChange(tabName) {
    if (tabName !== "cultivate") {
      const sys = getSys();
      if (sys && typeof sys.cancelEnlightenment === "function") {
        sys.cancelEnlightenment();
      }
    } else {
      render();
    }
  }

  global.MIND_METHODS_UI = {
    version: "3.1.1",
    render,
    onTabChange
  };
})(typeof window !== "undefined" ? window : globalThis);
