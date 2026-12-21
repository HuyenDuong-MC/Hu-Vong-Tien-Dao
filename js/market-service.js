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

    async _ensureSyncedBeforeEscrow() {
      if (!this.isReady()) throw new Error("Hãy đăng nhập tài khoản Cloud trước.");
      if (CLOUD_SERVICE._pendingConflict) {
        throw new Error("Đang có xung đột Save — hãy vào mục Thiên Bảng → Tài Khoản xử lý trước.");
      }
      const syncRes = await CLOUD_SERVICE.syncNow({ reason: "market_escrow", force: true });
      if (syncRes && (syncRes.status === "CONFLICT" || syncRes.status === "ERROR")) {
        throw new Error(syncRes.message || "Không thể chốt bản lưu Cloud trước khi giao dịch.");
      }
    },

    _applyServerSave(res) {
      if (res && res.save_data && typeof res.revision === "number" && typeof CLOUD_SERVICE !== "undefined") {
        CLOUD_SERVICE._serverRevision = res.revision;
        CLOUD_SERVICE._dirty = false;
        CLOUD_SERVICE.applyCloudSave({
          save_data: res.save_data,
          revision: res.revision,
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
        this._overview = {
          listings: Array.isArray(data?.listings) ? data.listings : [],
          my_listings: Array.isArray(data?.my_listings) ? data.my_listings : [],
          offers_in: Array.isArray(data?.offers_in) ? data.offers_in : [],
          offers_out: Array.isArray(data?.offers_out) ? data.offers_out : [],
          mail: Array.isArray(data?.mail) ? data.mail : []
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
        await this._ensureSyncedBeforeEscrow();
        const val = ECONOMY_HELPERS.getItemValuation(itemId);
        const { data, error } = await CLOUD_SERVICE._client.rpc("market_list_item", {
          p_item_id: itemId,
          p_item_name: val.name,
          p_item_category: val.category,
          p_item_rarity: val.rarity,
          p_price: Math.floor(Number(price) || 0),
          p_min_price: val.minMarket,
          p_max_price: val.maxMarket
        });
        if (error) throw error;
        this._applyServerSave(data);
        log(`[Vạn Bảo Lâu] Đã đăng bán [${val.name}] giá ${price} Linh Thạch (phí sàn ${data.fee_paid} Linh Thạch).`);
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
        await this._ensureSyncedBeforeEscrow();
        const val = ECONOMY_HELPERS.getItemValuation(itemId);
        const { data, error } = await CLOUD_SERVICE._client.rpc("trade_create_offer", {
          p_recipient_dao_hao: String(recipientDaoHao || "").trim(),
          p_item_id: itemId,
          p_item_name: val.name,
          p_item_rarity: val.rarity,
          p_asking_price: Math.max(0, Math.floor(Number(askingPrice) || 0)),
          p_note: String(note || "").trim()
        });
        if (error) throw error;
        this._applyServerSave(data);
        log(`[Giao Dịch P2P] Đã gửi phiếu [${val.name}] tới ${data.recipient_dao_hao} (giá ${askingPrice || 0} Linh Thạch).`);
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
