/*
 * js/market-ui.js — Giao Diện Tab Thương Hội (NPC + Vạn Bảo Lâu + P2P & Hòm Thư) (v2.6.0)
 * 1 event delegation duy nhất trên #market-tab-root, không rò listener.
 */
(function (global) {
  "use strict";

  const MARKET_UI = {
    _subTab: "npc",
    _catFilter: "all",
    _rarityFilter: "all",
    _sortBy: "newest",
    _selectedSellItemId: "",
    _selectedP2pItemId: "",
    _gcMsg: "",
    _gcBusy: false,
    _boundRoot: null,

    _esc(v) {
      if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
      return String(v ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    onTabChange(tabName) {
      if (tabName === "market") {
        this.render();
        if (typeof MARKET_SERVICE !== "undefined" && MARKET_SERVICE.isReady()) {
          MARKET_SERVICE.loadOverview({
            category: this._catFilter,
            rarity: this._rarityFilter,
            sort: this._sortBy,
            force: false
          }).then(() => this.render());
        }
      }
    },

    _getTradeableInventoryOptions(state) {
      const counts = new Map();
      (Array.isArray(state?.inventory) ? state.inventory : []).forEach((id) => {
        if (!ECONOMY_HELPERS.isTradeable(id, state)) return;
        counts.set(id, (counts.get(id) || 0) + 1);
      });
      return Array.from(counts.entries()).map(([id, count]) => ({
        ...ECONOMY_HELPERS.getItemValuation(id),
        count
      }));
    },

    _renderHeader(state) {
      const lt = ECONOMY_HELPERS.getLinhThach(state);
      const ltHtml = typeof ECONOMY_HELPERS.formatLinhThachHtml === "function"
        ? ECONOMY_HELPERS.formatLinhThachHtml(lt, { compact: false })
        : `<strong>${lt.toLocaleString("vi-VN")}</strong> Linh Thạch`;
      const mailCnt = typeof MARKET_SERVICE !== "undefined" ? MARKET_SERVICE.getUnclaimedMailCount() : 0;
      const inCnt = typeof MARKET_SERVICE !== "undefined" ? MARKET_SERVICE.getPendingOffersInCount() : 0;
      const p2pBadge = mailCnt + inCnt;

      return `
        <div class="hv-mkt-banner">
          <div>
            <div class="hv-mkt-kicker">THƯƠNG HỘI • VẠN BẢO LÂU</div>
            <div class="hv-mkt-bal">💠 ${ltHtml}</div>
            <div class="hv-mkt-sub-rate">1 Trung = 100 Hạ • 1 Thượng = 10.000 Hạ (Tổng: ${lt.toLocaleString("vi-VN")} Hạ)</div>
          </div>
          <div class="hv-mkt-note">Tử vong mất sạch Linh Thạch mang theo • Hòm Thư giữ nguyên</div>
        </div>
        <div class="cloud-subtabs" role="tablist">
          <button type="button" class="cloud-subtab ${this._subTab === "npc" ? "is-active" : ""}" data-mkt-tab="npc">Thương Hội NPC</button>
          <button type="button" class="cloud-subtab ${this._subTab === "auction" ? "is-active" : ""}" data-mkt-tab="auction">Vạn Bảo Lâu</button>
          <button type="button" class="cloud-subtab ${this._subTab === "p2p" ? "is-active" : ""}" data-mkt-tab="p2p">P2P &amp; Thư${p2pBadge > 0 ? ` (${p2pBadge})` : ""}</button>
        </div>
      `;
    },

    _fmtPrice(p) {
      return typeof ECONOMY_HELPERS.formatLinhThach === "function"
        ? ECONOMY_HELPERS.formatLinhThach(p, { compact: true })
        : String(p);
    },

    _rarBadge(tier) {
      if (typeof global.TIER_CONFIG !== "undefined" && typeof global.TIER_CONFIG.getBadgeHtml === "function") {
        return global.TIER_CONFIG.getBadgeHtml(tier);
      }
      return `<span class="hv-rar-tag">${this._esc(tier)}</span>`;
    },

    _renderNpcPane(state) {
      const shop = NPC_SHOP.ensureShopState(state);
      const lt = ECONOMY_HELPERS.getLinhThach(state);
      const disabledAll = !state.started || state.isDead;
      const refreshCost = NPC_SHOP.getRefreshCost();
      const bmOpen = NPC_SHOP.isBlackMarketOpen(state);

      const renderNpcIcon = (id, rarity, alt) => (
        typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
          ? global.HV_ICON_REGISTRY.renderIcon(id, { size: 36, rarity: rarity || "Phàm", alt: alt || id })
          : ""
      );

      const fixedHtml = ECONOMY_CONFIG.fixedNpcShop.map((entry) => {
        const val = ECONOMY_HELPERS.getItemValuation(entry.id);
        const canBuy = !disabledAll && lt >= entry.price;
        return `
          <div class="hv-shop-row">
            <div class="hv-shop-info hv-icon-row">
              ${renderNpcIcon(entry.id, val.rarity, val.name)}
              <div class="hv-icon-row__body">
                <div class="hv-shop-name">${this._esc(val.name)} ${this._rarBadge(val.rarity)}</div>
                <div class="hv-shop-desc">${this._esc(val.desc)}</div>
              </div>
            </div>
            <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-fixed="${this._esc(entry.id)}" ${canBuy ? "" : "disabled"}>💠 ${this._esc(this._fmtPrice(entry.price))}</button>
          </div>
        `;
      }).join("");

      const rotHtml = (shop.rotatingIds || []).map((id, idx) => {
        const val = ECONOMY_HELPERS.getItemValuation(id);
        const soldOut = (shop.boughtRotatingIdx || []).includes(idx);
        const canBuy = !disabledAll && !soldOut && lt >= val.basePrice;
        return `
          <div class="hv-shop-row ${soldOut ? "is-sold" : ""}">
            <div class="hv-shop-info hv-icon-row">
              ${renderNpcIcon(id, val.rarity, val.name)}
              <div class="hv-icon-row__body">
                <div class="hv-shop-name">${this._esc(val.name)} ${this._rarBadge(val.rarity)}</div>
                <div class="hv-shop-desc">${this._esc(val.desc)}</div>
              </div>
            </div>
            <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-rot="${idx}" ${canBuy ? "" : "disabled"}>${soldOut ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(val.basePrice))}`}</button>
          </div>
        `;
      }).join("");

      let manualShopHtml = "";
      if (typeof MANUALS_SYSTEM !== "undefined") {
        MANUALS_SYSTEM.normalizeState(state);
        const rows = (shop.rotatingManualIds || []).map((manualId, idx) => {
          const m = MANUALS_SYSTEM.getManualById(manualId);
          if (!m) return "";
          const price = MANUALS_SYSTEM.getManualPrice(manualId);
          const owned = (state.manuals || []).includes(manualId);
          const soldOut = (shop.boughtManualIdx || []).includes(idx) || owned;
          const canBuy = !disabledAll && !soldOut && lt >= price;
          const slotMeta = MANUALS_SYSTEM.slotMeta[m.slot] || { icon: "📜", label: m.group };
          const badge = this._rarBadge(m.tier);
          return `
            <div class="hv-shop-row ${soldOut ? "is-sold" : ""}">
              <div class="hv-shop-info hv-icon-row">
                ${renderNpcIcon(m.id, m.tier, m.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(m.name)} ${badge} <span class="hv-rar-tag">${this._esc(slotMeta.label)}</span></div>
                  <div class="hv-shop-desc">${this._esc(MANUALS_SYSTEM.formatManualEffectSummary(m))} • ${this._esc(m.desc)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-manual="${idx}" ${canBuy ? "" : "disabled"}>${owned ? "Đã học" : (soldOut ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(price))}`)}</button>
            </div>
          `;
        }).filter(Boolean).join("");
        if (rows) {
          manualShopHtml = `
            <section class="event-panel cloud-card">
              <div class="section-label">📜 Bí Tịch Công Pháp (Ưu tiên Hạ → Linh • Có Thuật Khống Hỏa)</div>
              <div class="hv-shop-list">${rows}</div>
            </section>
          `;
        }
      }

      if (typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_CATALOG !== "undefined") {
        MIND_METHODS_SYSTEM.normalizeState(state);
        const mindRows = (shop.rotatingMindMethodIds || []).map((methodId, idx) => {
          const m = MIND_METHODS_CATALOG.getById(methodId);
          if (!m || m.gradeRank > MIND_METHODS_SYSTEM.MIND_SHOP_RULES.maxNpcGradeRank) return "";
          const isStarter = idx === 0 && m.gradeRank === 1;
          const price = MIND_METHODS_SYSTEM.getMindMethodShopPrice(methodId, { isStarterSlot: isStarter });
          if (price == null) return "";
          const owned = (state.mindMethods || []).includes(methodId);
          const bagCnt = Number(state.mindMethodItems?.[methodId] || 0);
          const soldOut = (shop.boughtMindMethodIdx || []).includes(idx);
          const canBuy = !disabledAll && !soldOut && lt >= price;
          const softTag = isStarter ? `<span class="hv-rar-tag" style="color:#6ee7b7;border-color:#34d399;">Giá mềm • Đúng nhánh</span>` : "";
          const statusNote = owned ? `Đã học${bagCnt > 0 ? ` • Túi ×${bagCnt}` : ""} (mua thêm để Hấp thụ / bán Chợ)` : (bagCnt > 0 ? `Đang có trong Túi Bí Kíp ×${bagCnt}` : "Vào Túi Bí Kíp để Học");
          const mIcon = typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
            ? global.HV_ICON_REGISTRY.renderIcon(m.id, { size: 36, rarity: m.gradeName, rank: m.gradeRank, branch: m.branch, alt: m.name })
            : "";
          return `
            <div class="hv-shop-row ${soldOut ? "is-sold" : ""}">
              <div class="hv-shop-info hv-icon-row">
                ${mIcon}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(m.name)} ${this._rarBadge(m.gradeName)} <span class="hv-rar-tag">${this._esc(m.branchName)}</span> ${softTag}</div>
                  <div class="hv-shop-desc">Chủ Tu • ${this._esc(m.styleName)} • Cap ${m.cap} • ${this._esc(statusNote)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-mind="${idx}" ${canBuy ? "" : "disabled"}>${soldOut ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(price))}`}</button>
            </div>
          `;
        }).filter(Boolean).join("");
        if (mindRows) {
          manualShopHtml += `
            <section class="event-panel cloud-card">
              <div class="section-label">📘 Quầy Tâm Pháp Chủ Tu (Hạ → Địa theo Tầng • Huyền–Thánh chỉ rớt Tinh Anh/Boss)</div>
              <div class="hv-shop-list">${mindRows}</div>
            </section>
          `;
        }
      }

      const renderMktIcon = (id, rarity, alt) => (
        typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
          ? global.HV_ICON_REGISTRY.renderIcon(id, { size: 36, rarity: rarity || "Phàm", alt: alt || id })
          : ""
      );

      let furnaceShopHtml = "";
      if (typeof ALCHEMY_DATA !== "undefined") {
        const fRows = (shop.rotatingFurnaceIds || []).map((fId, idx) => {
          const f = ALCHEMY_DATA.getFurnaceById(fId);
          if (!f) return "";
          const val = ECONOMY_HELPERS.getItemValuation(fId);
          const soldOut = (shop.boughtFurnaceIdx || []).includes(idx);
          const canBuy = !disabledAll && !soldOut && lt >= val.basePrice;
          const badge = typeof TIER_CONFIG !== "undefined"
            ? TIER_CONFIG.getBadgeHtml(f.tier)
            : `<span class="hv-rar-tag">${this._esc(f.tier)}</span>`;
          const rareNote = f.shopRare ? ` <span class="hv-rar-tag" style="color:#bae6fd;border-color:#38bdf8;">Hiếm 4%!</span>` : "";
          const u = (typeof ALCHEMY_SYSTEM !== "undefined" && typeof ALCHEMY_SYSTEM.getFurnaceUnlockInfo === "function")
            ? ALCHEMY_SYSTEM.getFurnaceUnlockInfo(f, state)
            : { gradeNumber: f.tierIndex + 1, unlockRealmName: "Tầng 1", overCap: false, lockReason: "" };
          return `
            <div class="hv-shop-row hv-furnace-card ${soldOut ? "is-sold" : ""} ${u.overCap ? "is-over-cap" : ""}">
              ${u.overCap ? `<span class="hv-furnace-lock-badge" title="${this._esc(u.lockReason)}">🔒</span>` : ""}
              <div class="hv-shop-info hv-icon-row">
                ${renderMktIcon(f.id, f.tier, f.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(f.name)} ${badge} <span class="hv-furnace-grade-tag">Phẩm ${this._esc(f.tier)} · Bậc ${u.gradeNumber}</span>${rareNote}</div>
                  <div class="hv-furnace-req ${u.overCap ? "is-over-cap" : ""}">Yêu cầu: ${this._esc(u.unlockRealmName)}${u.overCap ? " • Vượt trần hiện tại" : ""}</div>
                  <div class="hv-shop-desc">${this._esc(f.desc)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-furnace="${idx}" ${canBuy ? "" : "disabled"}>${soldOut ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(val.basePrice))}`}</button>
            </div>
          `;
        }).filter(Boolean).join("");
        const basicMats = typeof ALCHEMY_DATA.getShopBasicFurnaceMaterials === "function"
          ? ALCHEMY_DATA.getShopBasicFurnaceMaterials()
          : [];
        const basicMatRows = basicMats.map((m) => {
          const val = ECONOMY_HELPERS.getItemValuation(m.id);
          const price = Number(m.shopPrice || val.basePrice || 300);
          const canBuy = !disabledAll && lt >= price;
          return `
            <div class="hv-shop-row">
              <div class="hv-shop-info hv-icon-row">
                ${renderMktIcon(m.id, val.rarity, val.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(val.name)} <span class="hv-rar-tag">Sơ cấp · Đúc Lò</span></div>
                  <div class="hv-shop-desc">Nguồn: ${this._esc(m.sourceHint)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-furnace-mat="${this._esc(m.id)}" ${canBuy ? "" : "disabled"}>💠 ${this._esc(this._fmtPrice(price))}</button>
            </div>
          `;
        }).join("");
        if (fRows || basicMatRows) {
          furnaceShopHtml = `
            <section class="event-panel cloud-card">
              <div class="section-label">🏺 Quầy Lò Luyện Đan (Phàm → Thượng • Tỷ lệ nhỏ xuất hiện Linh Phẩm)</div>
              <div class="hv-shop-list">${fRows}</div>
              ${basicMatRows ? `<div class="section-label" style="margin-top:10px;">❖ Nguyên Liệu Đúc Lò Sơ Cấp (Lõi hiếm chỉ rớt Boss)</div><div class="hv-shop-list">${basicMatRows}</div>` : ""}
            </section>
          `;
        }
      }

      let seedShopHtml = "";
      if (typeof HERB_DATA !== "undefined") {
        const sRows = (shop.rotatingSeedIds || []).map((sId, idx) => {
          const s = HERB_DATA.getSeedById(sId);
          if (!s) return "";
          const val = ECONOMY_HELPERS.getItemValuation(sId);
          const soldOut = (shop.boughtSeedIdx || []).includes(idx);
          const canBuy = !disabledAll && !soldOut && lt >= val.basePrice;
          const badge = typeof TIER_CONFIG !== "undefined"
            ? TIER_CONFIG.getBadgeHtml(s.tier)
            : `<span class="hv-rar-tag">${this._esc(s.tier)}</span>`;
          return `
            <div class="hv-shop-row ${soldOut ? "is-sold" : ""}">
              <div class="hv-shop-info hv-icon-row">
                ${renderMktIcon(s.id, s.tier, s.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(s.name)} ${badge}</div>
                  <div class="hv-shop-desc">${this._esc(s.desc)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-primary" data-npc-buy-seed="${idx}" ${canBuy ? "" : "disabled"}>${soldOut ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(val.basePrice))}`}</button>
            </div>
          `;
        }).filter(Boolean).join("");
        if (sRows) {
          seedShopHtml = `
            <section class="event-panel cloud-card">
              <div class="section-label">🌱 Quầy Hạt Giống Linh Thảo (Trồng tại Dược Viên)</div>
              <div class="hv-shop-list">${sRows}</div>
            </section>
          `;
        }
      }

      let bmHtml = "";
      if (bmOpen && shop.blackMarketId) {
        const val = ECONOMY_HELPERS.getItemValuation(shop.blackMarketId);
        const canBuy = !disabledAll && !shop.blackMarketBought && lt >= Number(shop.blackMarketPrice || 300);
        bmHtml = `
          <section class="event-panel cloud-card hv-bm-card">
            <div class="section-label">◆ Quầy Cấm Chợ Đen Hắc Triều (Đang Mở!)</div>
            <p class="cloud-muted" style="margin:4px 0 8px;">Mở khi Suy Tàn ≥ 30% hoặc gặp thời tiết dị tượng • Mua hàng cấm cộng +${ECONOMY_CONFIG.blackMarketTaintCost.ghost} Quỷ Hóa &amp; +${ECONOMY_CONFIG.blackMarketTaintCost.mut} Dị Hóa.</p>
            <div class="hv-shop-row ${shop.blackMarketBought ? "is-sold" : ""}">
              <div class="hv-shop-info hv-icon-row">
                ${renderMktIcon(shop.blackMarketId, val.rarity, val.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(val.name)} ${this._rarBadge(val.rarity)}</div>
                  <div class="hv-shop-desc">${this._esc(val.desc)}</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-warn" data-npc-buy-bm="1" ${canBuy ? "" : "disabled"}>${shop.blackMarketBought ? "Đã mua" : `💠 ${this._esc(this._fmtPrice(shop.blackMarketPrice))}`}</button>
            </div>
          </section>
        `;
      } else {
        bmHtml = `
          <section class="event-panel cloud-card">
            <div class="section-label" style="margin-bottom:4px;">◆ Quầy Cấm Chợ Đen (Đang Đóng)</div>
            <div class="cloud-muted">Sẽ tự mở khi Suy Tàn Thế Giới ≥ 30% hoặc trong thời tiết Lôi Vũ / Huyết Nguyệt / Âm Sương.</div>
          </section>
        `;
      }

      const sellList = this._getTradeableInventoryOptions(state);
      const sellHtml = sellList.length
        ? sellList.map((it) => `
            <div class="hv-shop-row">
              <div class="hv-shop-info hv-icon-row">
                ${renderMktIcon(it.id, it.rarity, it.name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(it.name)} <b>×${it.count}</b> ${this._rarBadge(it.rarity)}</div>
                  <div class="hv-shop-desc">Giá thu mua NPC: +${this._esc(this._fmtPrice(it.sellPrice))} / món</div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm" data-npc-sell="${this._esc(it.id)}" ${disabledAll ? "disabled" : ""}>Bán 1 (+${this._esc(this._fmtPrice(it.sellPrice))})</button>
            </div>
          `).join("")
        : `<div class="cloud-muted">Không có vật phẩm thừa nào có thể thanh lý.</div>`;

      const sec = this._npcSection || "all";
      const navBtns = [
        { id: "all",      label: "Tất cả" },
        { id: "goods",    label: "🧪 Đan & Luân Phiên" },
        { id: "manuals",  label: "📜 Công Pháp" },
        { id: "furnaces", label: "🏺 Lò Đan" },
        { id: "seeds",    label: "🌱 Hạt Giống" },
        { id: "sell",     label: `💰 Thanh Lý (${sellList.length})` }
      ].map((b) => `<button type="button" class="hv-v3-subtab ${sec === b.id ? "is-active" : ""}" data-npc-sec="${b.id}">${b.label}</button>`).join("");

      const show = (id) => sec === "all" || sec === id;

      return `
        <div class="hv-v3-subtabs" role="tablist">${navBtns}</div>

        ${show("goods") ? `
        <section class="event-panel cloud-card">
          <div class="section-label">Quầy Đan Dược Cố Định</div>
          <div class="hv-shop-list">${fixedHtml}</div>
        </section>` : ""}

        ${show("manuals") ? manualShopHtml : ""}

        ${show("furnaces") ? furnaceShopHtml : ""}

        ${show("seeds") ? seedShopHtml : ""}

        ${show("goods") ? `
        <section class="event-panel cloud-card">
          <div class="collapsible-header-row">
            <div class="section-label" style="margin-bottom:0;">Quầy Luân Phiên (Đổi sau ${shop.turnsUntilRefresh} lượt ải)</div>
            <button type="button" class="cloud-btn is-sm" data-npc-refresh="1" ${disabledAll || lt < refreshCost ? "disabled" : ""}>↻ Làm mới (💠 ${this._esc(this._fmtPrice(refreshCost))})</button>
          </div>
          <div class="hv-shop-list" style="margin-top:8px">${rotHtml}</div>
        </section>
        ${bmHtml}` : ""}

        ${show("sell") ? `
        <section class="event-panel cloud-card">
          <div class="collapsible-header-row">
            <div class="section-label" style="margin-bottom:0;">Thanh Lý Kho Đồ (${sellList.length} loại)</div>
            <button type="button" class="cloud-btn is-sm is-warn" data-npc-sell-junk="1" ${disabledAll ? "disabled" : ""}>Bán nhanh Phàm/Hạ</button>
          </div>
          <div class="hv-shop-list" style="margin-top:8px;max-height:240px;overflow-y:auto">${sellHtml}</div>
        </section>` : ""}
      `;
    },

    _renderOnlineGate(state) {
      if (typeof MARKET_SERVICE === "undefined" || !MARKET_SERVICE.isReady()) {
        return `
          <section class="event-panel cloud-card">
            <div class="section-label">Yêu Cầu Đăng Nhập Cloud</div>
            <p class="cloud-muted">Vạn Bảo Lâu &amp; Giao Dịch P2P sử dụng ký gửi chống nhân bản trên server. Hãy vào tab <strong>Thiên Bảng → Tài Khoản</strong> để đăng nhập.</p>
          </section>
        `;
      }
      const floor = typeof global.getCurrentRealm === "function" ? Number(global.getCurrentRealm().floor || 1) : 1;
      if (floor < ECONOMY_CONFIG.minOnlineFloor) {
        return `
          <section class="event-panel cloud-card">
            <div class="section-label">Mở Khóa Từ Tầng ${ECONOMY_CONFIG.minOnlineFloor}</div>
            <p class="cloud-muted">Để chống tài khoản phụ cày phá chợ, Vạn Bảo Lâu &amp; P2P chỉ mở khi nhân vật đạt <strong>Tầng ${ECONOMY_CONFIG.minOnlineFloor}</strong> trở lên (hiện tại Tầng ${floor}). Bạn vẫn có thể rút Hòm Thư nếu có thư đền bù từ Admin.</p>
          </section>
        `;
      }
      return null;
    },

    _renderAuctionPane(state) {
      const gate = this._renderOnlineGate(state);
      if (gate) return gate;

      const ov = MARKET_SERVICE._overview;
      const myUid = CLOUD_SERVICE._session?.user?.id || "";
      const busy = MARKET_SERVICE._busy;
      const canAct = Boolean(state?.started && !state?.isDead);
      const errHtml = MARKET_SERVICE._lastError ? `<div class="cloud-error" style="margin-bottom:8px">${this._esc(MARKET_SERVICE._lastError)}</div>` : "";

      const sellOpts = this._getTradeableInventoryOptions(state);
      if (!sellOpts.some((x) => x.id === this._selectedSellItemId)) {
        this._selectedSellItemId = sellOpts[0]?.id || "";
      }
      const selVal = this._selectedSellItemId ? ECONOMY_HELPERS.getItemValuation(this._selectedSellItemId) : null;

      const renderVblIcon = (id, rarity, alt) => (
        typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
          ? global.HV_ICON_REGISTRY.renderIcon(id, { size: 36, rarity: rarity || "Phàm", alt: alt || id })
          : ""
      );

      const listHtml = MARKET_SERVICE._loading
        ? `<div class="cloud-muted">Đang tải gian hàng Vạn Bảo Lâu...</div>`
        : ov.listings.length === 0
          ? `<div class="cloud-muted">Chưa có vật phẩm nào đang rao bán khớp bộ lọc.</div>`
          : ov.listings.map((row) => {
              const isMine = row.seller_id === myUid;
              return `
                <div class="hv-shop-row">
                  <div class="hv-shop-info hv-icon-row">
                    ${renderVblIcon(row.item_id, row.item_rarity, row.item_name)}
                    <div class="hv-icon-row__body">
                      <div class="hv-shop-name">${this._esc(row.item_name)} ${this._rarBadge(row.item_rarity)}</div>
                      <div class="hv-shop-desc">Người bán: <b>${this._esc(row.seller_dao_hao)}</b></div>
                    </div>
                  </div>
                  ${isMine
                    ? `<button type="button" class="cloud-btn is-sm is-warn" data-mkt-cancel="${this._esc(row.id)}" ${busy ? "disabled" : ""}>Hủy (💠 ${row.price})</button>`
                    : `<button type="button" class="cloud-btn is-sm is-primary" data-mkt-buy="${this._esc(row.id)}" ${busy || !canAct ? "disabled" : ""}>Mua 💠 ${row.price}</button>`}
                </div>
              `;
            }).join("");

      const myHtml = ov.my_listings.length
        ? ov.my_listings.map((row) => `
            <div class="hv-shop-row">
              <div class="hv-shop-info hv-icon-row">
                ${renderVblIcon(row.item_id, row.item_rarity, row.item_name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(row.item_name)} ${this._rarBadge(row.item_rarity)}</div>
                  <div class="hv-shop-desc">Đang rao: <b>💠 ${row.price}</b></div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-warn" data-mkt-cancel="${this._esc(row.id)}" ${busy ? "disabled" : ""}>Rút về Thư</button>
            </div>
          `).join("")
        : `<div class="cloud-muted">Bạn chưa đăng bán vật phẩm nào.</div>`;

      return `
        ${errHtml}
        <section class="event-panel cloud-card">
          <div class="collapsible-header-row">
            <div class="section-label" style="margin-bottom:0;">Sàn Vạn Bảo Lâu (${ov.listings.length})</div>
            <button type="button" class="cloud-btn is-sm" data-mkt-reload="1" ${busy ? "disabled" : ""}>↻ Làm mới</button>
          </div>
          <div class="hv-mkt-filters">
            <select id="mkt-filter-cat" class="hv-mkt-input">
              <option value="all" ${this._catFilter === "all" ? "selected" : ""}>Mọi nhóm</option>
              <option value="consumable" ${this._catFilter === "consumable" ? "selected" : ""}>Đan &amp; Phù</option>
              <option value="material" ${this._catFilter === "material" ? "selected" : ""}>Nguyên Liệu</option>
              <option value="weapon" ${this._catFilter === "weapon" ? "selected" : ""}>Vũ Khí</option>
              <option value="artifact" ${this._catFilter === "artifact" ? "selected" : ""}>Pháp Bảo</option>
            </select>
            <select id="mkt-filter-sort" class="hv-mkt-input">
              <option value="newest" ${this._sortBy === "newest" ? "selected" : ""}>Mới nhất</option>
              <option value="price_asc" ${this._sortBy === "price_asc" ? "selected" : ""}>Giá thấp → cao</option>
              <option value="price_desc" ${this._sortBy === "price_desc" ? "selected" : ""}>Giá cao → thấp</option>
            </select>
          </div>
          <div class="hv-shop-list" style="max-height:280px;overflow-y:auto">${listHtml}</div>
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">Đăng Bán Lên Sàn (Phí 2% • Thuế bán 10% • Hạn 48h)</div>
          ${sellOpts.length ? `
            <div class="hv-mkt-form">
              <select id="mkt-sell-item" class="hv-mkt-input">
                ${sellOpts.map((it) => `<option value="${this._esc(it.id)}" ${it.id === this._selectedSellItemId ? "selected" : ""}>[${this._esc(it.rarity)}] ${this._esc(it.name)} (×${it.count})</option>`).join("")}
              </select>
              <div class="hv-mkt-row">
                <input type="number" id="mkt-sell-price" class="hv-mkt-input" step="1" min="${selVal.minMarket}" max="${selVal.maxMarket}" value="${selVal.basePrice}" placeholder="Giá Linh Thạch" />
                <button type="button" class="cloud-btn is-primary" data-mkt-list-submit="1" ${busy || !canAct ? "disabled" : ""}>Đăng Bán</button>
              </div>
              <div class="cloud-muted">Khung giá cho phép: <b>${selVal.minMarket} – ${selVal.maxMarket}</b> Linh Thạch (gợi ý ${selVal.basePrice}).</div>
            </div>
          ` : `<div class="cloud-muted">Không có vật phẩm nào trong kho đủ điều kiện đăng bán (đồ đang đeo &amp; SM bị khóa).</div>`}
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">Gian Hàng Của Tôi (${ov.my_listings.length}/5)</div>
          <div class="hv-shop-list">${myHtml}</div>
        </section>
      `;
    },

    _renderP2pMailPane(state) {
      if (typeof MARKET_SERVICE === "undefined" || !MARKET_SERVICE.isReady()) {
        return this._renderOnlineGate(state);
      }

      const ov = MARKET_SERVICE._overview;
      const busy = MARKET_SERVICE._busy;
      const canAct = Boolean(state?.started && !state?.isDead);
      const errHtml = MARKET_SERVICE._lastError ? `<div class="cloud-error" style="margin-bottom:8px">${this._esc(MARKET_SERVICE._lastError)}</div>` : "";
      const floor = typeof global.getCurrentRealm === "function" ? Number(global.getCurrentRealm().floor || 1) : 1;
      const canP2p = floor >= ECONOMY_CONFIG.minOnlineFloor && canAct;

      const mailHtml = ov.mail.length
        ? ov.mail.map((m) => {
            const itemsTxt = Array.isArray(m.items) && m.items.length
              ? m.items.map((id) => ECONOMY_HELPERS.getItemValuation(id).name).join(", ")
              : "";
            return `
              <div class="hv-shop-row">
                <div class="hv-shop-info">
                  <div class="hv-shop-name">✉ ${this._esc(m.title)}</div>
                  <div class="hv-shop-desc">${this._esc(m.body)}</div>
                  <div class="hv-shop-desc"><b>${m.linh_thach > 0 ? `💠 +${m.linh_thach} Linh Thạch` : ""}${m.linh_thach > 0 && itemsTxt ? " • " : ""}${this._esc(itemsTxt)}</b></div>
                </div>
              </div>
            `;
          }).join("")
        : `<div class="cloud-muted">Hòm Thư đang trống.</div>`;

      const renderP2pIcon = (id, rarity, alt) => (
        typeof global.HV_ICON_REGISTRY !== "undefined" && typeof global.HV_ICON_REGISTRY.renderIcon === "function"
          ? global.HV_ICON_REGISTRY.renderIcon(id, { size: 34, rarity: rarity || "Phàm", alt: alt || id })
          : ""
      );

      const inHtml = ov.offers_in.length
        ? ov.offers_in.map((o) => `
            <div class="hv-shop-row">
              <div class="hv-shop-info hv-icon-row">
                ${renderP2pIcon(o.item_id, o.item_rarity, o.item_name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(o.item_name)} ${this._rarBadge(o.item_rarity)}</div>
                  <div class="hv-shop-desc">Từ <b>${this._esc(o.sender_dao_hao)}</b> • Giá: <b>${o.asking_price > 0 ? `💠 ${o.asking_price}` : "Tặng miễn phí"}</b>${o.note ? ` • "${this._esc(o.note)}"` : ""}</div>
                </div>
              </div>
              <div class="hv-mkt-row" style="flex-shrink:0">
                <button type="button" class="cloud-btn is-sm is-primary" data-p2p-act="accept" data-p2p-id="${this._esc(o.id)}" ${busy || !canP2p ? "disabled" : ""}>Nhận</button>
                <button type="button" class="cloud-btn is-sm is-warn" data-p2p-act="decline" data-p2p-id="${this._esc(o.id)}" ${busy ? "disabled" : ""}>Từ chối</button>
              </div>
            </div>
          `).join("")
        : `<div class="cloud-muted">Không có phiếu giao dịch nào gửi tới bạn.</div>`;

      const outHtml = ov.offers_out.length
        ? ov.offers_out.map((o) => `
            <div class="hv-shop-row">
              <div class="hv-shop-info hv-icon-row">
                ${renderP2pIcon(o.item_id, o.item_rarity, o.item_name)}
                <div class="hv-icon-row__body">
                  <div class="hv-shop-name">${this._esc(o.item_name)} → <b>${this._esc(o.recipient_dao_hao)}</b></div>
                  <div class="hv-shop-desc">Giá yêu cầu: <b>${o.asking_price > 0 ? `💠 ${o.asking_price}` : "Tặng"}</b></div>
                </div>
              </div>
              <button type="button" class="cloud-btn is-sm is-warn" data-p2p-act="cancel" data-p2p-id="${this._esc(o.id)}" ${busy ? "disabled" : ""}>Hủy phiếu</button>
            </div>
          `).join("")
        : `<div class="cloud-muted">Chưa gửi phiếu giao dịch nào.</div>`;

      const sellOpts = this._getTradeableInventoryOptions(state);
      if (!sellOpts.some((x) => x.id === this._selectedP2pItemId)) {
        this._selectedP2pItemId = sellOpts[0]?.id || "";
      }

      return `
        ${errHtml}
        <section class="event-panel cloud-card">
          <div class="collapsible-header-row">
            <div class="section-label" style="margin-bottom:0;">✉ Hòm Thư Ký Gửi (${ov.mail.length})</div>
            <div class="hv-mkt-row">
              <button type="button" class="cloud-btn is-sm" data-mkt-reload="1" ${busy ? "disabled" : ""}>↻</button>
              <button type="button" class="cloud-btn is-sm is-primary" data-mail-claim="1" ${busy || !ov.mail.length || !canAct ? "disabled" : ""}>Nhận Tất Cả</button>
            </div>
          </div>
          <div class="hv-shop-list" style="margin-top:8px;max-height:210px;overflow-y:auto">${mailHtml}</div>
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">🎁 Nhập Giftcode / Mã Linh Thạch Nhanh</div>
          <div class="hv-mkt-row" style="margin-top:6px">
            <input type="text" id="mkt-gc-input" class="hv-mkt-input" maxlength="32" placeholder="Nhập mã (vd: THUONGHOI)" style="text-transform:uppercase" ${this._gcBusy || !canAct ? "disabled" : ""} />
            <button type="button" class="cloud-btn is-primary" data-mkt-gc-redeem="1" ${this._gcBusy || !canAct ? "disabled" : ""}>${this._gcBusy ? "..." : "Nhận Quà"}</button>
          </div>
          ${this._gcMsg ? `<div class="cloud-muted" style="margin-top:6px">${this._esc(this._gcMsg)}</div>` : ""}
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">Phiếu Giao Dịch Đến (${ov.offers_in.length})</div>
          <div class="hv-shop-list">${inHtml}</div>
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">Gửi Phiếu Giao Dịch 1-1 (P2P • Mở từ Tầng 2 • Thuế 10% nếu thu tiền)</div>
          ${canP2p && sellOpts.length ? `
            <div class="hv-mkt-form">
              <input type="text" id="p2p-recipient" class="hv-mkt-input" maxlength="28" placeholder="Nhập chính xác Đạo Hiệu người nhận..." />
              <select id="p2p-item" class="hv-mkt-input">
                ${sellOpts.map((it) => `<option value="${this._esc(it.id)}" ${it.id === this._selectedP2pItemId ? "selected" : ""}>[${this._esc(it.rarity)}] ${this._esc(it.name)} (×${it.count})</option>`).join("")}
              </select>
              <div class="hv-mkt-row">
                <input type="number" id="p2p-price" class="hv-mkt-input" step="1" min="0" max="50000000" value="0" placeholder="Giá Linh Thạch (0 = tặng)" />
                <input type="text" id="p2p-note" class="hv-mkt-input" maxlength="80" placeholder="Lời nhắn ngắn..." />
              </div>
              <button type="button" class="cloud-btn is-primary" data-p2p-send="1" ${busy ? "disabled" : ""}>✦ Gửi Phiếu Giao Dịch</button>
            </div>
          ` : `<div class="cloud-muted">${!canP2p ? "Cần đạt Tầng 2 và nhân vật đang sống để gửi phiếu P2P." : "Kho không có vật phẩm nào được phép giao dịch."}</div>`}
        </section>

        <section class="event-panel cloud-card">
          <div class="section-label">Phiếu Đã Gửi (${ov.offers_out.length}/5)</div>
          <div class="hv-shop-list">${outHtml}</div>
        </section>
      `;
    },

    async _handleQuickGiftcode(root) {
      if (this._gcBusy || typeof CLOUD_SERVICE === "undefined" || typeof CLOUD_SERVICE.redeemGiftcode !== "function" || CLOUD_SERVICE._redeeming) return;
      const inp = root.querySelector("#mkt-gc-input");
      const code = (inp?.value || "").trim();
      if (!code) {
        this._gcMsg = "Hãy nhập mã Giftcode trước.";
        this.render(true);
        return;
      }
      this._gcBusy = true;
      this._gcMsg = "Đang kiểm tra mã...";
      this.render(true);
      try {
        const res = await CLOUD_SERVICE.redeemGiftcode(code);
        if (res && res.ok) {
          const baseMsg = `Đã nhận [${res.data.code}]: ${(res.summary || []).join(", ") || res.data.title}.`;
          this._gcMsg = res.syncWarning ? `${baseMsg} ${res.syncWarning}` : baseMsg;
        } else {
          this._gcMsg = res?.error || "Mã không hợp lệ hoặc đã hết lượt.";
        }
      } catch (err) {
        this._gcMsg = err?.message || "Lỗi đổi Giftcode.";
      } finally {
        this._gcBusy = false;
        this.render(true);
      }
    },

    _bindDelegatedEvents(root) {
      if (this._boundRoot === root) return;
      this._boundRoot = root;

      root.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && ev.target && ev.target.id === "mkt-gc-input") {
          ev.preventDefault();
          this._handleQuickGiftcode(root);
        }
      });

      root.addEventListener("change", (ev) => {
        if (ev.target.id === "mkt-filter-cat") {
          this._catFilter = ev.target.value || "all";
          MARKET_SERVICE.loadOverview({ category: this._catFilter, rarity: this._rarityFilter, sort: this._sortBy, force: true }).then(() => this.render(true));
        } else if (ev.target.id === "mkt-filter-sort") {
          this._sortBy = ev.target.value || "newest";
          MARKET_SERVICE.loadOverview({ category: this._catFilter, rarity: this._rarityFilter, sort: this._sortBy, force: true }).then(() => this.render(true));
        } else if (ev.target.id === "mkt-sell-item") {
          this._selectedSellItemId = ev.target.value || "";
          this.render(true);
        } else if (ev.target.id === "p2p-item") {
          this._selectedP2pItemId = ev.target.value || "";
        }
      });

      root.addEventListener("click", async (ev) => {
        const logFn = typeof addLog === "function" ? addLog : null;
        const tabBtn = ev.target.closest("[data-mkt-tab]");
        if (tabBtn) {
          this._subTab = tabBtn.dataset.mktTab || "npc";
          this.render(true);
          if (this._subTab !== "npc" && MARKET_SERVICE.isReady()) {
            await MARKET_SERVICE.loadOverview({ category: this._catFilter, rarity: this._rarityFilter, sort: this._sortBy, force: false });
            this.render();
          }
          return;
        }

        const fixedBtn = ev.target.closest("[data-npc-buy-fixed]");
        if (fixedBtn && !fixedBtn.disabled) {
          NPC_SHOP.buyFixed(fixedBtn.dataset.npcBuyFixed, gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const rotBtn = ev.target.closest("[data-npc-buy-rot]");
        if (rotBtn && !rotBtn.disabled) {
          NPC_SHOP.buyRotating(Number(rotBtn.dataset.npcBuyRot), gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const npcSecBtn = ev.target.closest("[data-npc-sec]");
        if (npcSecBtn) {
          this._npcSection = npcSecBtn.dataset.npcSec || "all";
          this.render(true);
          return;
        }

        const manBtn = ev.target.closest("[data-npc-buy-manual]");
        if (manBtn && !manBtn.disabled) {
          NPC_SHOP.buyManual(Number(manBtn.dataset.npcBuyManual), gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const mindBtn = ev.target.closest("[data-npc-buy-mind]");
        if (mindBtn && !mindBtn.disabled) {
          NPC_SHOP.buyMindMethod(Number(mindBtn.dataset.npcBuyMind), gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const furBtn = ev.target.closest("[data-npc-buy-furnace]");
        if (furBtn && !furBtn.disabled) {
          NPC_SHOP.buyFurnace(Number(furBtn.dataset.npcBuyFurnace), gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const furMatBtn = ev.target.closest("[data-npc-buy-furnace-mat]");
        if (furMatBtn && !furMatBtn.disabled) {
          NPC_SHOP.buyFurnaceMaterial(furMatBtn.dataset.npcBuyFurnaceMat, gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const seedBtn = ev.target.closest("[data-npc-buy-seed]");
        if (seedBtn && !seedBtn.disabled) {
          NPC_SHOP.buySeed(Number(seedBtn.dataset.npcBuySeed), gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const bmBtn = ev.target.closest("[data-npc-buy-bm]");
        if (bmBtn && !bmBtn.disabled) {
          NPC_SHOP.buyBlackMarket(gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const refBtn = ev.target.closest("[data-npc-refresh]");
        if (refBtn && !refBtn.disabled) {
          NPC_SHOP.manualRefresh(gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const sellBtn = ev.target.closest("[data-npc-sell]");
        if (sellBtn && !sellBtn.disabled) {
          NPC_SHOP.sellItem(sellBtn.dataset.npcSell, gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const junkBtn = ev.target.closest("[data-npc-sell-junk]");
        if (junkBtn && !junkBtn.disabled) {
          NPC_SHOP.sellJunkBatch(gameState, logFn);
          if (typeof render === "function") render();
          return;
        }

        const reloadBtn = ev.target.closest("[data-mkt-reload]");
        if (reloadBtn && !reloadBtn.disabled) {
          reloadBtn.disabled = true;
          try {
            await MARKET_SERVICE.loadOverview({ category: this._catFilter, rarity: this._rarityFilter, sort: this._sortBy, force: true });
          } finally {
            reloadBtn.disabled = false;
            this.render(true);
          }
          return;
        }

        const listSubmit = ev.target.closest("[data-mkt-list-submit]");
        if (listSubmit && !listSubmit.disabled) {
          const itemId = root.querySelector("#mkt-sell-item")?.value;
          const priceEl = root.querySelector("#mkt-sell-price");
          const rawPrice = priceEl?.validity?.badInput ? NaN : priceEl?.value;
          if (!itemId) return;
          if (typeof BREWING_SYSTEM !== "undefined" && typeof gameState !== "undefined" && typeof BREWING_SYSTEM.getBrewBatchGroups === "function") {
            const bGrps = BREWING_SYSTEM.getBrewBatchGroups(gameState, itemId);
            if (bGrps.some((g) => g.t !== "pham" || g.d)) {
              logFn("[Vạn Bảo Lâu] ⚠ Chợ P2P hiện chưa mang theo phẩm cấp Trường Niên / Dị Biến — người mua sẽ nhận phẩm nền.");
            }
          }
          listSubmit.disabled = true;
          try {
            await MARKET_SERVICE.listItem(itemId, rawPrice, logFn);
          } finally {
            listSubmit.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
          return;
        }

        const buyBtn = ev.target.closest("[data-mkt-buy]");
        if (buyBtn && !buyBtn.disabled) {
          buyBtn.disabled = true;
          try {
            await MARKET_SERVICE.buyListing(buyBtn.dataset.mktBuy, logFn);
          } finally {
            buyBtn.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
          return;
        }

        const cancelBtn = ev.target.closest("[data-mkt-cancel]");
        if (cancelBtn && !cancelBtn.disabled) {
          cancelBtn.disabled = true;
          try {
            await MARKET_SERVICE.cancelListing(cancelBtn.dataset.mktCancel, logFn);
          } finally {
            cancelBtn.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
          return;
        }

        const mailBtn = ev.target.closest("[data-mail-claim]");
        if (mailBtn && !mailBtn.disabled) {
          mailBtn.disabled = true;
          try {
            await MARKET_SERVICE.claimAllMail(logFn);
          } finally {
            mailBtn.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
          return;
        }

        const p2pSend = ev.target.closest("[data-p2p-send]");
        if (p2pSend && !p2pSend.disabled) {
          const recipientDaoHao = root.querySelector("#p2p-recipient")?.value || "";
          const itemId = root.querySelector("#p2p-item")?.value || "";
          const priceEl = root.querySelector("#p2p-price");
          const askingPrice = priceEl?.validity?.badInput ? NaN : priceEl?.value;
          const note = root.querySelector("#p2p-note")?.value || "";
          if (!recipientDaoHao.trim() || !itemId) return;
          p2pSend.disabled = true;
          try {
            await MARKET_SERVICE.createOffer({ recipientDaoHao, itemId, askingPrice, note }, logFn);
          } finally {
            p2pSend.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
          return;
        }

        const gcBtn = ev.target.closest("[data-mkt-gc-redeem]");
        if (gcBtn && !gcBtn.disabled) {
          gcBtn.disabled = true;
          try {
            await this._handleQuickGiftcode(root);
          } finally {
            gcBtn.disabled = false;
          }
          return;
        }

        const p2pAct = ev.target.closest("[data-p2p-act]");
        if (p2pAct && !p2pAct.disabled) {
          p2pAct.disabled = true;
          try {
            await MARKET_SERVICE.respondOffer(p2pAct.dataset.p2pId, p2pAct.dataset.p2pAct, logFn);
          } finally {
            p2pAct.disabled = false;
            if (typeof render === "function") render();
            else this.render(true);
          }
        }
      });
    },

    render(force = false) {
      const pane = document.getElementById("pane-market");
      const root = document.getElementById("market-tab-root");
      if (!root || typeof gameState === "undefined") return;
      this._bindDelegatedEvents(root);
      if (pane && !pane.classList.contains("is-open")) return;

      const activeEl = typeof document !== "undefined" ? document.activeElement : null;
      const activeTag = activeEl && activeEl.tagName ? activeEl.tagName.toUpperCase() : "";
      if (!force && activeEl && root.contains(activeEl) && (activeTag === "INPUT" || activeTag === "TEXTAREA")) {
        return;
      }

      let body = "";
      if (this._subTab === "npc") body = this._renderNpcPane(gameState);
      else if (this._subTab === "auction") body = this._renderAuctionPane(gameState);
      else body = this._renderP2pMailPane(gameState);

      root.innerHTML = `<div class="cloud-shell">${this._renderHeader(gameState)}${body}</div>`;
    }
  };

  global.MARKET_UI = MARKET_UI;
})(typeof window !== "undefined" ? window : globalThis);
