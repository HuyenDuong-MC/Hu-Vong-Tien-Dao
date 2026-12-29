const CLOUD_UI = {
  _subTab: "leaderboard",
  _sortBy: "realm_score",
  _branchFilter: "",
  _lbData: { top: [], me: null },
  _firsts: [],
  _loadingLb: false,
  _lbError: "",
  _fallen: [],
  _loadingFallen: false,
  _fallenError: "",
  _authMsg: "",
  _nameMsg: "",
  _giftcodeMsg: "",
  _redeemingGiftcode: false,
  _lbReqId: 0,
  _fallenReqId: 0,
  _unsub: null,
  _initialized: false,

  init() {
    if (this._initialized) return;
    this._initialized = true;
    if (typeof CLOUD_SERVICE !== "undefined") {
      this._unsub = CLOUD_SERVICE.subscribe(() => {
        if (this._isPaneVisible()) this.render();
      });
    }
    this.render();
  },

  destroy() {
    if (this._unsub) {
      this._unsub();
      this._unsub = null;
    }
    this._initialized = false;
  },

  _isPaneVisible() {
    const pane = document.getElementById("pane-cloud");
    return Boolean(pane && pane.classList.contains("is-open"));
  },

  onTabChange(tabName) {
    if (tabName === "cloud") {
      this.render();
      if (this._subTab === "leaderboard") {
        this.refreshLeaderboard(false);
      } else if (this._subTab === "fallen") {
        this.refreshFallen(false);
      }
    }
  },

  _esc(val) {
    if (typeof HV_UTILS !== "undefined" && typeof HV_UTILS.escHtml === "function") return HV_UTILS.escHtml(val);
    return String(val ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  },

  _sanitizeCssColor(val, fallback, allowGradient = false) {
    const s = String(val ?? "").trim();
    if (!s || s.length > 160) return fallback;
    if (/[;{}<>"'\\]|\/\*|url\s*\(|expression\s*\(|javascript\s*:|@import/i.test(s)) {
      return fallback;
    }
    const singleColorRe = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)|[a-z]{3,24})$/i;
    if (singleColorRe.test(s)) return s;
    if (allowGradient && /^(?:linear|radial)-gradient\(\s*[0-9a-zA-Z#%.,()\s-]+\)$/i.test(s)) {
      const inner = s.slice(s.indexOf("(") + 1, -1);
      const fnMatches = inner.match(/[a-z-]+\s*\(/gi) || [];
      const allowedFns = new Set(["rgb(", "rgba(", "hsl(", "hsla("]);
      if (fnMatches.every((m) => allowedFns.has(m.replace(/\s+/g, "").toLowerCase()))) {
        return s;
      }
    }
    return fallback;
  },

  _branchName(branchId) {
    const found = typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.branches)
      ? GAME_DATA.branches.find((b) => b.id === branchId)
      : null;
    return found ? found.name.replace(" Chủ Tu", "") : (branchId || "Luyện Khí");
  },

  _formatRealmScore(score, branchId) {
    const s = Math.floor(Number(score) || 0);
    if (s < 101) return "Phàm Thai";
    const floor = Math.floor(s / 100);
    const tier = s % 100;
    const idx = (floor - 1) * 9 + (tier - 1);
    const realms = typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch
      ? (CULTIVATION_DATA.realmsByBranch[branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
      : [];
    const r = realms[idx];
    if (r && r.name) {
      const shortName = String(r.name).split(" • ").slice(0, 2).join(" • ");
      return `${shortName} (T${floor})`;
    }
    return `Cảnh ${floor} • Tầng ${tier}`;
  },

  _formatTime(ts) {
    if (!ts) return "Chưa từng";
    const d = typeof ts === "number" ? new Date(ts) : new Date(ts);
    if (Number.isNaN(d.getTime())) return "Không rõ";
    return d.toLocaleString("vi-VN", { hour12: false });
  },

  async refreshLeaderboard(force = false) {
    if (typeof CLOUD_SERVICE === "undefined" || !CLOUD_SERVICE.isConfigured()) return;
    const reqId = ++this._lbReqId;
    this._loadingLb = true;
    this._lbError = "";
    this.render();
    try {
      const [lb, firsts] = await Promise.all([
        CLOUD_SERVICE.getLeaderboard({
          sortBy: this._sortBy,
          branch: this._branchFilter || null,
          limit: 50,
          force
        }),
        CLOUD_SERVICE.getServerFirsts(force)
      ]);
      if (reqId !== this._lbReqId) return;
      this._lbData = lb || { top: [], me: null };
      this._firsts = Array.isArray(firsts) ? firsts : [];
    } catch (err) {
      if (reqId !== this._lbReqId) return;
      this._lbError = err?.message || "Không tải được Bảng Xếp Hạng";
    } finally {
      if (reqId === this._lbReqId) {
        this._loadingLb = false;
        this.render();
      }
    }
  },

  _formatRealmIndex(realmIndex, branchId) {
    const idx = Math.max(0, Math.floor(Number(realmIndex) || 0));
    const realms = typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch
      ? (CULTIVATION_DATA.realmsByBranch[branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
      : [];
    const r = realms[idx];
    if (r && r.name) {
      const shortName = String(r.name).split(" • ").slice(0, 2).join(" • ");
      return `${shortName} (T${r.floor})`;
    }
    return `Cảnh bậc ${idx + 1}`;
  },

  async refreshFallen(force = false) {
    if (typeof CLOUD_SERVICE === "undefined" || !CLOUD_SERVICE.isConfigured()) return;
    const reqId = ++this._fallenReqId;
    this._loadingFallen = true;
    this._fallenError = "";
    this.render();
    try {
      const rows = await CLOUD_SERVICE.getFallenLeaderboard(force, 40);
      if (reqId !== this._fallenReqId) return;
      this._fallen = Array.isArray(rows) ? rows : [];
    } catch (err) {
      if (reqId !== this._fallenReqId) return;
      this._fallenError = err?.message || "Không tải được Bia Mộ Thiên Bảng";
    } finally {
      if (reqId === this._fallenReqId) {
        this._loadingFallen = false;
        this.render();
      }
    }
  },

  _renderBadgeHtml(titleId, compact = true) {
    if (!titleId || typeof TITLES_CONFIG === "undefined") return "";
    const def = TITLES_CONFIG.getById(titleId);
    if (!def) return "";
    const rarityCls = /^[a-z0-9_-]+$/i.test(String(def.rarity || "")) ? def.rarity : "common";
    const safeColor = this._sanitizeCssColor(def.color, "#fcd34d", false);
    const safeBg = this._sanitizeCssColor(def.bg, "rgba(245, 158, 11, 0.18)", true);
    const safeBorder = this._sanitizeCssColor(def.border, "rgba(251, 191, 36, 0.55)", false);
    return `<span class="hv-title-badge is-${this._esc(rarityCls)}${compact ? " is-compact" : ""}" style="color:${this._esc(safeColor)};background:${this._esc(safeBg)};border-color:${this._esc(safeBorder)};" title="${this._esc(def.desc)}">[${this._esc(def.name)}]</span>`;
  },

  render() {
    const root = document.getElementById("cloud-tab-root");
    if (!root || typeof CLOUD_SERVICE === "undefined") return;
    const snap = CLOUD_SERVICE.getSnapshot();

    const conflictHtml = snap.pendingConflict
      ? `
        <div class="cloud-conflict-box">
          <div class="cloud-conflict-title">Phát hiện xung đột bản lưu giữa 2 thiết bị</div>
          <p class="cloud-muted">
            Bản Cloud (Revision #${this._esc(snap.pendingConflict.serverRevision)} • ${this._esc(this._formatTime(snap.pendingConflict.lastSyncAt))})
            khác với tiến độ trên máy này. Hãy chọn bản muốn giữ lại:
          </p>
          ${snap.pendingConflict.canOverwriteLocal === false && snap.pendingConflict.overwriteBlockedReason
            ? `<p class="cloud-muted" style="color:#fca5a5;">🔒 Đã khóa ghi đè Cloud: ${this._esc(snap.pendingConflict.overwriteBlockedReason)}</p>`
            : ""}
          <div class="cloud-btn-row">
            <button type="button" class="cloud-btn is-primary" data-cloud-conflict="cloud">Tải bản Cloud về máy</button>
            ${snap.pendingConflict.canOverwriteLocal !== false
              ? `<button type="button" class="cloud-btn is-warn" data-cloud-conflict="local">Ghi đè bằng bản Máy này</button>`
              : ""}
          </div>
        </div>
      `
      : "";

    let bodyHtml = "";
    if (!snap.configured) {
      bodyHtml = `
        <section class="event-panel cloud-card">
          <div class="section-label">Chưa cấu hình Supabase</div>
          <p class="event-desc">Hãy mở file <code>js/supabase-config.js</code> và dán đúng <strong>API URL</strong> cùng <strong>Publishable Key</strong> (<code>sb_publishable_...</code>) rồi tải lại trang.</p>
        </section>
      `;
    } else if (this._subTab === "leaderboard") {
      bodyHtml = this._renderLeaderboardPane(snap);
    } else if (this._subTab === "fallen") {
      bodyHtml = this._renderFallenPane(snap);
    } else if (this._subTab === "titles") {
      bodyHtml = this._renderTitlesPane(snap);
    } else {
      bodyHtml = this._renderAccountPane(snap);
    }

    root.innerHTML = `
      <div class="cloud-shell">
        <div class="cloud-subtabs is-4col" role="tablist">
          <button type="button" class="cloud-subtab ${this._subTab === "leaderboard" ? "is-active" : ""}" data-cloud-tab="leaderboard">Thiên Bảng</button>
          <button type="button" class="cloud-subtab ${this._subTab === "fallen" ? "is-active" : ""}" data-cloud-tab="fallen">Bia Mộ</button>
          <button type="button" class="cloud-subtab ${this._subTab === "titles" ? "is-active" : ""}" data-cloud-tab="titles">Danh Hiệu (${snap.unlockedTitles.length})</button>
          <button type="button" class="cloud-subtab ${this._subTab === "account" ? "is-active" : ""}" data-cloud-tab="account">${snap.loggedIn ? "Tài Khoản" : "Đăng Nhập"}</button>
        </div>
        ${conflictHtml}
        ${bodyHtml}
      </div>
    `;

    this._bindEvents(root, snap);
  },

  _renderLeaderboardPane(snap) {
    const branchOpts = [
      { id: "", name: "Tất cả nhánh" },
      ...(typeof GAME_DATA !== "undefined" && Array.isArray(GAME_DATA.branches)
        ? GAME_DATA.branches.map((b) => ({ id: b.id, name: b.name.replace(" Chủ Tu", "") }))
        : [])
    ];

    const topRows = Array.isArray(this._lbData.top) ? this._lbData.top : [];
    const me = this._lbData.me;

    const firstsHtml = this._firsts.length > 0
      ? this._firsts.map((f) => `
          <div class="cloud-first-item">
            <div class="cloud-first-left">
              ${this._renderBadgeHtml(f.milestone_id, true)}
              <strong>${this._esc(f.dao_hao)}</strong>
            </div>
            <span class="cloud-muted">${this._esc(this._branchName(f.branch))} • ${this._esc(this._formatRealmScore(f.realm_score, f.branch))}</span>
          </div>
        `).join("")
      : `<div class="cloud-muted">Chưa có đạo hữu nào khắc tên lên Bia Lưu Danh.</div>`;

    const rowsHtml = this._loadingLb
      ? `<div class="cloud-muted">Đang thỉnh Thiên Bảng...</div>`
      : this._lbError
        ? `<div class="cloud-error">${this._esc(this._lbError)}</div>`
        : topRows.length === 0
          ? `<div class="cloud-muted">Chưa có dữ liệu bảng xếp hạng. Hãy đăng nhập và đồng bộ nhân vật!</div>`
          : topRows.map((r, idx) => {
              const isMe = snap.userId && r.user_id === snap.userId;
              const rankCls = r.rank <= 3 ? `is-top-${r.rank}` : "";
              const sparLabel = isMe ? "Bản Thân" : "⚔ Tỷ Thí";
              return `
                <div class="cloud-lb-row ${isMe ? "is-me" : ""}">
                  <div class="cloud-lb-rank ${rankCls}">#${this._esc(r.rank)}</div>
                  <div class="cloud-lb-main">
                    <div class="cloud-lb-name-line">
                      ${this._renderBadgeHtml(r.equipped_title_id, true)}
                      <span class="cloud-lb-name">${this._esc(r.dao_hao)}</span>
                    </div>
                    <div class="cloud-lb-sub">${this._esc(this._branchName(r.branch))} • ${this._esc(this._formatRealmScore(r.realm_score, r.branch))}</div>
                  </div>
                  <div class="cloud-lb-right">
                    <div class="cloud-lb-score">${Number(r.combat_power || 0).toLocaleString("vi-VN")}<small>Lực chiến</small></div>
                    <button type="button" class="hv-spar-btn" data-cloud-spar="${idx}" ${isMe ? 'disabled title="Không thể tự tỷ thí chính mình"' : 'title="Tỷ thí Hư Ảnh (không tử vong, không tốn đan)"'}>${sparLabel}</button>
                  </div>
                </div>
              `;
            }).join("");

    const meHtml = me
      ? `
        <div class="cloud-me-card">
          <span>Hạng hiện tại của bạn: <strong>#${this._esc(me.rank)}</strong></span>
          <span>${this._esc(this._formatRealmScore(me.realm_score, me.branch))} • <strong>${Number(me.combat_power || 0).toLocaleString("vi-VN")}</strong> LC</span>
        </div>
      `
      : snap.loggedIn
        ? `<div class="cloud-me-card cloud-muted">Bạn chưa có mặt trên Thiên Bảng (cần đồng bộ nhân vật đang sống).</div>`
        : "";

    return `
      <section class="event-panel cloud-card">
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">Bia Lưu Danh Toàn Server</div>
          <button type="button" class="cloud-btn is-sm" data-cloud-refresh="1">Làm mới</button>
        </div>
        <div class="cloud-firsts-list">${firstsHtml}</div>
      </section>

      <section class="event-panel cloud-card">
        <div class="cloud-filter-bar">
          <div class="cloud-sort-group">
            <button type="button" class="cloud-chip ${this._sortBy === "realm_score" ? "is-active" : ""}" data-cloud-sort="realm_score">Cảnh Giới</button>
            <button type="button" class="cloud-chip ${this._sortBy === "combat_power" ? "is-active" : ""}" data-cloud-sort="combat_power">Lực Chiến</button>
          </div>
          <select class="cloud-select" data-cloud-branch="1" aria-label="Lọc theo nhánh tu luyện">
            ${branchOpts.map((b) => `<option value="${this._esc(b.id)}" ${this._branchFilter === b.id ? "selected" : ""}>${this._esc(b.name)}</option>`).join("")}
          </select>
        </div>
        ${meHtml}
        <div class="cloud-lb-list">${rowsHtml}</div>
      </section>
    `;
  },

  _renderFallenPane(snap) {
    const listHtml = this._loadingFallen
      ? `<div class="cloud-muted">Đang khấn đọc Bia Mộ Cổ...</div>`
      : this._fallenError
        ? `<div class="cloud-error">${this._esc(this._fallenError)}</div>`
        : this._fallen.length === 0
          ? `<div class="cloud-muted">Chưa có đạo hữu nào khắc tên trên Bia Mộ.</div>`
          : this._fallen.map((row, idx) => {
              const isMe = snap.userId && row.user_id === snap.userId;
              return `
                <article class="hv-fallen-card ${isMe ? "is-me" : ""}">
                  <div class="hv-fallen-head">
                    <span class="hv-fallen-name">❖ ${this._esc(row.dao_hao || "Vô Danh Đạo Nhân")}</span>
                    <span class="hv-fallen-realm">${this._esc(this._branchName(row.branch_id))} • ${this._esc(this._formatRealmIndex(row.realm_index, row.branch_id))}</span>
                  </div>
                  <div class="hv-fallen-reason">Tử nhân: ${this._esc(row.death_reason || "Tọa hóa giữa hư võng")}</div>
                  <div class="hv-fallen-time">#${idx + 1} • Tọa hóa lúc ${this._esc(this._formatTime(row.died_at))}</div>
                </article>
              `;
            }).join("");

    return `
      <section class="event-panel cloud-card">
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">Bia Mộ Thiên Bảng (Tu Sĩ Đã Tọa Hóa)</div>
          <button type="button" class="cloud-btn is-sm" data-fallen-refresh="1">Làm mới</button>
        </div>
        <p class="cloud-muted" style="margin:6px 0 10px;">Lưu danh những tu sĩ đã ngã xuống trên con đường cầu đạo (Permadeath) cùng nguyên nhân tử trận cuối cùng.</p>
        <div class="hv-fallen-list">${listHtml}</div>
      </section>
    `;
  },

  _renderTitlesPane(snap) {
    const allTitles = typeof TITLES_CONFIG !== "undefined"
      ? (typeof TITLES_CONFIG.getVisibleList === "function" ? TITLES_CONFIG.getVisibleList(snap.unlockedTitles) : TITLES_CONFIG.list)
      : [];
    const unlockedSet = new Set(snap.unlockedTitles || []);
    const equipLocked = Boolean(snap.pendingConflict || snap.syncing);

    const cards = allTitles.map((t) => {
      const owned = unlockedSet.has(t.id);
      const equipped = snap.equippedTitle === t.id;
      const rarityName = TITLES_CONFIG.rarityLabels[t.rarity] || t.rarity;
      const btnHtml = !snap.loggedIn
        ? `<span class="cloud-muted">Đăng nhập để đeo</span>`
        : !owned
          ? `<span class="cloud-muted">Chưa mở khóa</span>`
          : equipped
            ? `<button type="button" class="cloud-btn is-sm" data-cloud-equip="" ${equipLocked ? "disabled" : ""}>Tháo</button>`
            : `<button type="button" class="cloud-btn is-sm is-primary" data-cloud-equip="${this._esc(t.id)}" ${equipLocked ? "disabled" : ""}>Trang bị</button>`;

      return `
        <div class="cloud-title-card ${owned ? "is-owned" : "is-locked"} ${equipped ? "is-equipped" : ""}">
          <div class="cloud-title-top">
            ${this._renderBadgeHtml(t.id, false)}
            <span class="cloud-muted">${this._esc(rarityName)}</span>
          </div>
          <div class="cloud-title-desc">${this._esc(t.desc)}</div>
          <div class="cloud-title-foot">${btnHtml}</div>
        </div>
      `;
    }).join("");

    return `
      <section class="event-panel cloud-card">
        <div class="collapsible-header-row">
          <div class="section-label" style="margin-bottom:0;">Kho Danh Hiệu Trang Trí</div>
          ${snap.equippedTitle ? `<button type="button" class="cloud-btn is-sm" data-cloud-equip="" ${equipLocked ? "disabled" : ""}>Tháo đang đeo</button>` : ""}
        </div>
        <p class="cloud-muted" style="margin:6px 0 10px;">Danh hiệu gắn vĩnh viễn theo tài khoản (tử vong làm lại không mất) và xét tự động phía server mỗi lần đồng bộ.</p>
        <div class="cloud-titles-grid">${cards}</div>
      </section>
    `;
  },

  _renderAccountPane(snap) {
    if (!snap.loggedIn) {
      return `
        <section class="event-panel cloud-card">
          <div class="section-label">Tài Khoản Cloud (Supabase)</div>
          <p class="cloud-muted" style="margin-bottom:10px;">Đăng nhập để lưu tiến độ đa thiết bị, lên Thiên Bảng và giữ vĩnh viễn danh hiệu đã mở khóa.</p>
          <div class="cloud-form">
            <input id="cloud-input-email" type="email" class="cloud-input" placeholder="Email đăng nhập" autocomplete="email" />
            <input id="cloud-input-pass" type="password" class="cloud-input" placeholder="Mật khẩu (tối thiểu 6 ký tự)" autocomplete="current-password" />
            <div class="cloud-btn-row">
              <button type="button" class="cloud-btn is-primary" data-cloud-auth="signin">Đăng Nhập</button>
              <button type="button" class="cloud-btn" data-cloud-auth="signup">Đăng Ký Mới</button>
            </div>
            <div id="cloud-auth-msg" class="cloud-muted">${this._esc(this._authMsg || snap.error || snap.statusMsg)}</div>
          </div>
        </section>
      `;
    }

    const power = CLOUD_SERVICE.computeCombatPower(gameState);
    const rScore = CLOUD_SERVICE.computeRealmScore(gameState);
    const canSyncNow = Boolean(gameState?.started && !gameState?.isDead);
    const redeemDisabled = !canSyncNow || Boolean(snap.pendingConflict) || this._redeemingGiftcode || Boolean(CLOUD_SERVICE._redeeming);

    return `
      <section class="event-panel cloud-card">
        <div class="section-label">Trạng Thái Đồng Bộ</div>
        <div class="cloud-kv-list">
          <div class="cloud-kv"><span>Email</span><strong>${this._esc(snap.email)}</strong></div>
          <div class="cloud-kv"><span>Đạo Hiệu Cloud</span><strong>${this._esc(snap.daoHao || "Chưa đặt")}</strong></div>
          <div class="cloud-kv"><span>Chỉ số hiện tại</span><strong>${this._esc(this._formatRealmScore(rScore, gameState.branchId))} • ${power.toLocaleString("vi-VN")} LC</strong></div>
          <div class="cloud-kv"><span>Phiên bản lưu</span><strong>Rev #${this._esc(snap.revision)} ${snap.dirty ? "• Có thay đổi chưa đẩy" : ""}</strong></div>
          <div class="cloud-kv"><span>Đồng bộ cuối</span><strong>${this._esc(this._formatTime(snap.lastSyncedAt))}</strong></div>
          <div class="cloud-kv"><span>Trạng thái</span><strong>${this._esc(snap.statusMsg)}</strong></div>
        </div>
        ${snap.isBanned ? `<div class="cloud-error" style="margin-top:8px;">Tài khoản đang bị ẩn khỏi Bảng Xếp Hạng do vượt ngưỡng kiểm duyệt.</div>` : ""}
        <div class="cloud-btn-row" style="margin-top:10px;">
          <button type="button" class="cloud-btn is-primary" data-cloud-sync="1" ${snap.syncing || !canSyncNow ? "disabled" : ""}>${snap.syncing ? "Đang đồng bộ..." : "Đồng Bộ Ngay"}</button>
          <button type="button" class="cloud-btn" data-cloud-signout="1">Đăng Xuất</button>
        </div>
      </section>

      <section class="event-panel cloud-card">
        <div class="section-label">Đổi Đạo Hiệu Trên Thiên Bảng (2–28 ký tự)</div>
        <div class="cloud-btn-row">
          <input id="cloud-input-daohao" type="text" maxlength="28" class="cloud-input" value="${this._esc(snap.daoHao || gameState.characterName || "")}" placeholder="Nhập đạo hiệu duy nhất toàn server" style="flex:1;" />
          <button type="button" class="cloud-btn is-primary" data-cloud-save-name="1">Lưu Tên</button>
        </div>
        <div id="cloud-name-msg" class="cloud-muted" style="margin-top:6px;">${this._esc(this._nameMsg)}</div>
      </section>

      <section class="event-panel cloud-card">
        <div class="section-label">Nhập Giftcode / Thư Đền Bù</div>
        <div class="cloud-btn-row">
          <input id="cloud-input-giftcode" type="text" maxlength="32" class="cloud-input" placeholder="Nhập mã (vd: HUVONGBETA)" style="flex:1;text-transform:uppercase;" ${redeemDisabled ? "disabled" : ""} />
          <button type="button" class="cloud-btn is-primary" data-cloud-redeem="1" ${redeemDisabled ? "disabled" : ""}>${this._redeemingGiftcode || CLOUD_SERVICE._redeeming ? "Đang nhận..." : "Nhận Quà"}</button>
        </div>
        <div id="cloud-giftcode-msg" class="cloud-muted" style="margin-top:6px;">${this._esc(this._giftcodeMsg)}</div>
      </section>
    `;
  },

  _bindEvents(root, _snap) {
    root.querySelectorAll("[data-cloud-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._subTab = btn.dataset.cloudTab || "leaderboard";
        this.render();
        if (this._subTab === "leaderboard") this.refreshLeaderboard(false);
        else if (this._subTab === "fallen") this.refreshFallen(false);
      });
    });

    root.querySelectorAll("[data-cloud-conflict]").forEach((btn) => {
      btn.addEventListener("click", () => {
        CLOUD_SERVICE.resolveConflict(btn.dataset.cloudConflict);
      });
    });

    root.querySelector("[data-cloud-refresh]")?.addEventListener("click", () => {
      if (typeof CLOUD_SERVICE.loadTitleCatalog === "function") CLOUD_SERVICE.loadTitleCatalog(true);
      this.refreshLeaderboard(true);
    });

    root.querySelector("[data-fallen-refresh]")?.addEventListener("click", () => {
      this.refreshFallen(true);
    });

    root.querySelectorAll("[data-cloud-spar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.cloudSpar);
        const row = Array.isArray(this._lbData?.top) ? this._lbData.top[idx] : null;
        if (!row || typeof SPARRING_SYSTEM === "undefined") return;
        const ok = SPARRING_SYSTEM.start(row, gameState, typeof addLog === "function" ? addLog : null);
        if (ok && typeof render === "function") render();
      });
    });

    root.querySelectorAll("[data-cloud-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._sortBy = btn.dataset.cloudSort || "realm_score";
        this.refreshLeaderboard(false);
      });
    });

    root.querySelector("[data-cloud-branch]")?.addEventListener("change", (ev) => {
      this._branchFilter = ev.target.value || "";
      this.refreshLeaderboard(false);
    });

    root.querySelectorAll("[data-cloud-equip]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        const tid = btn.dataset.cloudEquip || null;
        btn.disabled = true;
        try {
          await CLOUD_SERVICE.equipTitle(tid);
        } finally {
          btn.disabled = false;
        }
      });
    });

    root.querySelectorAll("[data-cloud-auth]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const email = root.querySelector("#cloud-input-email")?.value || "";
        const pass = root.querySelector("#cloud-input-pass")?.value || "";
        const msgEl = root.querySelector("#cloud-auth-msg");
        if (!email || pass.length < 6) {
          this._authMsg = "Nhập đúng email và mật khẩu tối thiểu 6 ký tự.";
          if (msgEl) msgEl.textContent = this._authMsg;
          return;
        }
        btn.disabled = true;
        this._authMsg = "Đang xử lý...";
        if (msgEl) msgEl.textContent = this._authMsg;
        try {
          const mode = btn.dataset.cloudAuth;
          const res = mode === "signup"
            ? await CLOUD_SERVICE.signUp(email, pass)
            : await CLOUD_SERVICE.signIn(email, pass);
          this._authMsg = res.message || "";
          const liveMsgEl = document.getElementById("cloud-auth-msg");
          if (liveMsgEl) liveMsgEl.textContent = this._authMsg;
        } finally {
          btn.disabled = false;
        }
      });
    });

    root.querySelector("[data-cloud-sync]")?.addEventListener("click", async () => {
      await CLOUD_SERVICE.syncNow({ reason: "manual" });
    });

    root.querySelector("[data-cloud-signout]")?.addEventListener("click", async () => {
      this._authMsg = "";
      this._nameMsg = "";
      this._giftcodeMsg = "";
      await CLOUD_SERVICE.signOut();
    });

    root.querySelector("[data-cloud-save-name]")?.addEventListener("click", async (ev) => {
      const inp = root.querySelector("#cloud-input-daohao");
      const btn = ev.currentTarget;
      if (btn.disabled) return;
      btn.disabled = true;
      this._nameMsg = "Đang cập nhật...";
      const msgEl = root.querySelector("#cloud-name-msg");
      if (msgEl) msgEl.textContent = this._nameMsg;
      try {
        const res = await CLOUD_SERVICE.setDaoHao(inp?.value || "");
        const mapMsg = {
          OK: "Đã cập nhật Đạo Hiệu toàn server!",
          INVALID_LENGTH: "Tên phải từ 2 đến 28 ký tự.",
          INVALID_CHARS: "Tên không được chứa ký tự đặc biệt < > \" ' ` ;",
          NAME_TAKEN: "Đạo hiệu này đã có người dùng."
        };
        this._nameMsg = mapMsg[res.status] || res.message || "Không đổi được tên.";
      } finally {
        btn.disabled = false;
        this.render();
      }
    });

    const handleRedeem = async () => {
      if (this._redeemingGiftcode || CLOUD_SERVICE._redeeming) return;
      const inp = root.querySelector("#cloud-input-giftcode");
      const btn = root.querySelector("[data-cloud-redeem]");
      if (!inp || !btn || btn.disabled) return;
      if (CLOUD_SERVICE._pendingConflict) {
        this._giftcodeMsg = "Đang có xung đột Save — hãy xử lý xung đột trước khi nhận Giftcode.";
        this.render();
        return;
      }
      const code = inp.value;
      this._redeemingGiftcode = true;
      btn.disabled = true;
      this._giftcodeMsg = "Đang kiểm tra mã...";
      const msgEl = root.querySelector("#cloud-giftcode-msg");
      if (msgEl) msgEl.textContent = this._giftcodeMsg;
      try {
        const res = await CLOUD_SERVICE.redeemGiftcode(code);
        if (res.ok) {
          inp.value = "";
          const baseMsg = `Đã nhận [${res.data.code}]: ${res.summary.join(", ") || res.data.title}.`;
          this._giftcodeMsg = res.syncWarning ? `${baseMsg} ${res.syncWarning}` : baseMsg;
        } else {
          this._giftcodeMsg = res.error || "Không thể nhận mã.";
        }
      } finally {
        this._redeemingGiftcode = false;
        this.render();
      }
    };
    root.querySelector("[data-cloud-redeem]")?.addEventListener("click", handleRedeem);
    root.querySelector("#cloud-input-giftcode")?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        handleRedeem();
      }
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (typeof CLOUD_SERVICE !== "undefined") CLOUD_SERVICE.init();
  CLOUD_UI.init();
});
