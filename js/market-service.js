/*
 * js/market-service.js — Cầu Nối Chợ Online (Vạn Bảo Lâu), Phiếu P2P & Hòm Thư (v2.6.0)
 * - Bắt buộc chốt revision Cloud trước mọi thao tác ký gửi (chống nhân bản đồ / xung đột Save)
 * - Áp dụng ngay { save_data, revision } server trả về qua CLOUD_SERVICE.applyCloudSave()
 */
(function (global) {
  "use strict";

  const MARKET_SERVICE = {
    _overview: { listings: [], my_listings: [], offers_in: [], offers_out: [], mail: [] },
    _loading: false,
    _busy: false,
    _lastError: "",
    _lastLoadedAt: 0,

    isReady() {
      return Boolean(
        typeof CLOUD_SERVICE !== "undefined" &&
        CLOUD_SERVICE._client &&
        CLOUD_SERVICE._session?.user
      );
    },

    getUnclaimedMailCount() {
      return Array.isArray(this._overview.mail) ? this._overview.mail.length : 0;
    },

    getPendingOffersInCount() {
      return Array.isArray(this._overview.offers_in) ? this._overview.offers_in.length : 0;
    },

    _getLiveState() {
      if (typeof gameState !== "undefined" && gameState) return gameState;
      return global.gameState || null;
    },

    _parseIntegerPrice(raw) {
      if (typeof raw === "boolean" || raw === null || raw === undefined) return NaN;
      if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed) return NaN;
        const n = Number(trimmed);
        return Number.isInteger(n) ? n : NaN;
      }
      const n = Number(raw);
      return Number.isInteger(n) ? n : NaN;
    },

    _assertRpcOk(data, fallbackMsg) {
      if (!data || data.ok === false) {
        throw new Error(data?.error || data?.message || fallbackMsg);
      }
    },

    async _ensureSyncedBeforeEscrow() {
      if (!this.isReady()) throw new Error("Hãy đăng nhập tài khoản Cloud trước.");
      const st = this._getLiveState();
      if (!st || !st.started) {
        throw new Error("Hãy Nhập Đạo trước khi giao dịch Vạn Bảo Lâu.");
      }
      if (st.isDead) {
        throw new Error("Nhân vật đã tọa hóa — không thể giao dịch ký gửi.");
      }
      if (CLOUD_SERVICE._pendingConflict) {
        throw new Error("Đang có xung đột Save — hãy vào mục Thiên Bảng → Tài Khoản xử lý trước.");
      }
      const syncRes = await CLOUD_SERVICE.syncNow({ reason: "market_escrow", force: true });
      const okSynced = Boolean(syncRes && syncRes.status === "OK");
      const serverRev = Number(CLOUD_SERVICE._serverRevision);
      const hasCloudBaseline =
        Number.isFinite(serverRev) &&
        serverRev >= 0 &&
        (serverRev > 0 || Number(CLOUD_SERVICE._lastSyncedAt) > 0);
      const okSkipped = Boolean(
        syncRes &&
        syncRes.status === "SKIPPED" &&
        !CLOUD_SERVICE._dirty &&
        !CLOUD_SERVICE._pendingConflict &&
        hasCloudBaseline
      );
      if (!okSynced && !okSkipped) {
        throw new Error(syncRes?.message || `Không thể chốt bản lưu Cloud trước khi giao dịch (${syncRes?.status || "ERROR"}).`);
      }
    },

    _applyServerSave(res) {
      if (!res || !res.save_data || res.revision === null || res.revision === undefined || res.revision === "") return;
      const rev = Number(res?.revision);
      if (Number.isFinite(rev) && rev >= 0 && typeof CLOUD_SERVICE !== "undefined") {
        CLOUD_SERVICE._serverRevision = rev;
        CLOUD_SERVICE._dirty = false;
        CLOUD_SERVICE.applyCloudSave({
          save_data: res.save_data,
          revision: rev,
          last_sync_at: new Date().toISOString()
        });
      }
    },

    async loadOverview({ category = "all", rarity = "all", sort = "newest", force = false } = {}) {
      if (!this.isReady()) return this._overview;
      if (!force && this._loading) return this._overview;
      this._loading = true;
      this._lastError = "";
      try {
        const { data, error } = await CLOUD_SERVICE._client.rpc("market_get_overview", {
          p_category: category,
          p_rarity: rarity,
          p_sort: sort,
          p_limit: 40
        });
        if (error) throw error;
        this._assertRpcOk(data, "Không tải được dữ liệu Vạn Bảo Lâu.");
        this._overview = {
          listings: Array.isArray(data.listings) ? data.listings : [],
          my_listings: Array.isArray(data.my_listings) ? data.my_listings : [],
          offers_in: Array.isArray(data.offers_in) ? data.offers_in : [],
          offers_out: Array.isArray(data.offers_out) ? data.offers_out : [],
          mail: Array.isArray(data.mail) ? data.mail : []
        };
        this._lastLoadedAt = Date.now();
      } catch (err) {
        this._lastError = err?.message || "Không tải được dữ liệu Vạn Bảo Lâu.";
      } finally {
        this._loading = false;
      }
      return this._overview;
    },

    async listItem(itemId, price, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        const st = this._getLiveState();
        if (!itemId || !ECONOMY_HELPERS.isTradeable(itemId, st)) {
          throw new Error("Vật phẩm này đang trang bị hoặc không được phép giao dịch.");
        }
        const val = ECONOMY_HELPERS.getItemValuation(itemId);
        const parsedPrice = this._parseIntegerPrice(price);
        if (!Number.isInteger(parsedPrice) || parsedPrice < val.minMarket || parsedPrice > val.maxMarket) {
          throw new Error(`Giá đăng bán phải là số nguyên trong khung ${val.minMarket} – ${val.maxMarket} Linh Thạch.`);
        }
        await this._ensureSyncedBeforeEscrow();
        const liveState = this._getLiveState();
        if (!ECONOMY_HELPERS.isTradeable(itemId, liveState)) {
          throw new Error("Vật phẩm này đang trang bị hoặc không được phép giao dịch.");
        }
        const { data, error } = await CLOUD_SERVICE._client.rpc("market_list_item", {
          p_item_id: itemId,
          p_item_name: val.name,
          p_item_category: val.category,
          p_item_rarity: val.rarity,
          p_price: parsedPrice,
          p_min_price: val.minMarket,
          p_max_price: val.maxMarket
        });
        if (error) throw error;
        this._assertRpcOk(data, "Đăng bán thất bại.");
        this._applyServerSave(data);
        log(`[Vạn Bảo Lâu] Đã đăng bán [${val.name}] giá ${parsedPrice} Linh Thạch (phí sàn ${data.fee_paid} Linh Thạch).`);
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Đăng bán thất bại.";
        log(`[Vạn Bảo Lâu] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    },

    async buyListing(listingId, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        await this._ensureSyncedBeforeEscrow();
        const { data, error } = await CLOUD_SERVICE._client.rpc("market_buy_listing", {
          p_listing_id: listingId
        });
        if (error) throw error;
        this._assertRpcOk(data, "Mua hàng thất bại.");
        this._applyServerSave(data);
        log(`[Vạn Bảo Lâu] Mua thành công [${data.item_name}] giá ${data.price} Linh Thạch — vật phẩm đã chuyển vào Hòm Thư!`);
        if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("victory");
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Mua hàng thất bại.";
        log(`[Vạn Bảo Lâu] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    },

    async cancelListing(listingId, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        const { data, error } = await CLOUD_SERVICE._client.rpc("market_cancel_listing", {
          p_listing_id: listingId
        });
        if (error) throw error;
        this._assertRpcOk(data, "Hủy đăng thất bại.");
        log(`[Vạn Bảo Lâu] Đã hủy đăng [${data.item_name}] — vật phẩm đã hoàn về Hòm Thư.`);
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Hủy đăng thất bại.";
        log(`[Vạn Bảo Lâu] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    },

    async createOffer({ recipientDaoHao, itemId, askingPrice, note }, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        const cleanRecipient = String(recipientDaoHao || "").trim();
        if (!cleanRecipient) {
          throw new Error("Vui lòng nhập chính xác Đạo Hiệu người nhận.");
        }
        const st = this._getLiveState();
        if (!itemId || !ECONOMY_HELPERS.isTradeable(itemId, st)) {
          throw new Error("Vật phẩm này đang trang bị hoặc không được phép giao dịch.");
        }
        const parsedPrice = this._parseIntegerPrice(askingPrice);
        if (!Number.isInteger(parsedPrice) || parsedPrice < 0 || parsedPrice > 50000000) {
          throw new Error("Giá yêu cầu phải là số nguyên từ 0 đến 50.000.000 Linh Thạch.");
        }
        await this._ensureSyncedBeforeEscrow();
        const liveState = this._getLiveState();
        if (!ECONOMY_HELPERS.isTradeable(itemId, liveState)) {
          throw new Error("Vật phẩm này đang trang bị hoặc không được phép giao dịch.");
        }
        const val = ECONOMY_HELPERS.getItemValuation(itemId);
        const { data, error } = await CLOUD_SERVICE._client.rpc("trade_create_offer", {
          p_recipient_dao_hao: cleanRecipient,
          p_item_id: itemId,
          p_item_name: val.name,
          p_item_rarity: val.rarity,
          p_asking_price: parsedPrice,
          p_note: String(note || "").trim()
        });
        if (error) throw error;
        this._assertRpcOk(data, "Gửi phiếu giao dịch thất bại.");
        this._applyServerSave(data);
        log(`[Giao Dịch P2P] Đã gửi phiếu [${val.name}] tới ${data.recipient_dao_hao} (giá ${parsedPrice} Linh Thạch).`);
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Gửi phiếu giao dịch thất bại.";
        log(`[Giao Dịch P2P] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    },

    async respondOffer(offerId, action, logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        if (action === "accept") await this._ensureSyncedBeforeEscrow();
        const { data, error } = await CLOUD_SERVICE._client.rpc("trade_respond_offer", {
          p_offer_id: offerId,
          p_action: action
        });
        if (error) throw error;
        this._assertRpcOk(data, "Xử lý phiếu thất bại.");
        if (data?.save_data) this._applyServerSave(data);
        const msgMap = {
          accepted: "Đã chấp nhận phiếu — vật phẩm đã chuyển vào Hòm Thư!",
          declined: "Đã từ chối phiếu giao dịch.",
          cancelled: "Đã hủy phiếu — vật phẩm đã hoàn về Hòm Thư."
        };
        log(`[Giao Dịch P2P] ${msgMap[data?.action] || "Đã xử lý phiếu."}`);
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Xử lý phiếu thất bại.";
        log(`[Giao Dịch P2P] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    },

    async claimAllMail(logFn) {
      const log = typeof logFn === "function" ? logFn : () => {};
      if (this._busy) return false;
      this._busy = true;
      this._lastError = "";
      try {
        await this._ensureSyncedBeforeEscrow();
        const { data, error } = await CLOUD_SERVICE._client.rpc("mail_claim_all");
        if (error) throw error;
        this._assertRpcOk(data, "Nhận Hòm Thư thất bại.");
        if (data?.save_data) this._applyServerSave(data);
        if (Number(data?.claimed_count || 0) > 0) {
          log(`[Hòm Thư] Đã nhận ${data.claimed_count} thư: +${data.total_linh_thach} Linh Thạch & +${data.total_items} vật phẩm!`);
          if (typeof global.COMBAT_SFX !== "undefined") global.COMBAT_SFX.play("victory");
        } else {
          log("[Hòm Thư] Không có thư chờ nhận.");
        }
        await this.loadOverview({ force: true });
        return true;
      } catch (err) {
        this._lastError = err?.message || "Nhận Hòm Thư thất bại.";
        log(`[Hòm Thư] ${this._lastError}`);
        return false;
      } finally {
        this._busy = false;
      }
    }
  };

  global.MARKET_SERVICE = MARKET_SERVICE;
})(typeof window !== "undefined" ? window : globalThis);
