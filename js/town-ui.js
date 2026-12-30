/*
 * js/town-ui.js — Giao Diện Thoại / Dược Phố / Y Quán / Vạn Bảo Lâu / Tửu Lâu / Bảng Cáo Thị (Gói 4.1, ?v=9.13.0)
 * - Bottom sheet trên 390x844, modal gọn trên 915x412.
 * - 1 delegated listener duy nhất, dọn sạch khi đóng/đổi khu, 0 shadowBlur / blur filter.
 */
(function (global) {
  "use strict";

  var TOWN_UI = {
    _root: null,
    _entity: null,
    _state: null,
    _logFn: null,
    _keyHandler: null,
    _rumorIdx: 0,
    _feedbackMsg: "",

    _esc(v) {
      if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
      return String(v == null ? "" : v)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    _badge(rarity) {
      if (global.TIER_CONFIG && typeof global.TIER_CONFIG.getBadgeHtml === "function") {
        return global.TIER_CONFIG.getBadgeHtml(rarity);
      }
      return '<span class="hv-tier-badge">' + this._esc(rarity || "Phàm") + "</span>";
    },

    _icon(id, rarity, alt) {
      if (global.HV_ICON_REGISTRY && typeof global.HV_ICON_REGISTRY.renderIcon === "function") {
        return global.HV_ICON_REGISTRY.renderIcon(id, { size: 32, rarity: rarity || "Phàm", alt: alt || id });
      }
      return "";
    },

    isOpen() {
      return Boolean(this._root && this._root.parentNode);
    },

    close() {
      if (this._keyHandler && typeof document !== "undefined") {
        document.removeEventListener("keydown", this._keyHandler);
      }
      this._keyHandler = null;
      if (this._root && this._root.parentNode) {
        this._root.parentNode.removeChild(this._root);
      }
      this._root = null;
      this._entity = null;
      this._feedbackMsg = "";
    },

    openForEntity(entity, state, logFn) {
      if (!entity || typeof document === "undefined") return false;
      this.close();
      this._entity = entity;
      this._state = state || (typeof gameState !== "undefined" ? gameState : global.gameState);
      this._logFn = typeof logFn === "function" ? logFn : (typeof addLog === "function" ? addLog : (global.addLog || function () {}));
      this._feedbackMsg = "";

      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") {
        global.PIXEL_MAP.clearKeys();
      }

      var overlay = document.createElement("div");
      overlay.id = "hv-town-modal";
      overlay.className = "hv-town-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", entity.name || "Hậu Trấn");

      var self = this;
      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay || ev.target.closest("[data-town-close]")) {
          self.close();
          return;
        }
        var st = self._state || (typeof gameState !== "undefined" ? gameState : global.gameState);
        var ts = global.TOWN_SYSTEM;
        if (!ts || !st) return;

        var buyBtn = ev.target.closest("[data-town-buy]");
        if (buyBtn && !buyBtn.disabled) {
          var resB = ts.buyApothecaryItem(st, buyBtn.dataset.townBuy, self._logFn);
          self._feedbackMsg = resB.ok ? "Đã mua thành công!" : (resB.reason || "Không thể mua.");
          self.render();
          return;
        }
        var clinicBtn = ev.target.closest("[data-town-clinic]");
        if (clinicBtn && !clinicBtn.disabled) {
          var resC = ts.useClinicService(st, clinicBtn.dataset.townClinic, self._logFn);
          self._feedbackMsg = resC.ok ? ("Đã trị liệu: " + (resC.notes || []).join(", ")) : (resC.reason || "Không thể trị liệu.");
          self.render();
          return;
        }
        var tavernBtn = ev.target.closest("[data-town-tavern]");
        if (tavernBtn && !tavernBtn.disabled) {
          var resT = ts.useTavernService(st, tavernBtn.dataset.townTavern, self._logFn);
          self._feedbackMsg = resT.ok ? ("Đã nghỉ ngơi: " + (resT.notes || []).join(", ")) : (resT.reason || "Không thể dùng dịch vụ.");
          self.render();
          return;
        }
        if (ev.target.closest("[data-town-rumor]")) {
          var rumors = (global.NPC_SHOP_CONFIG && global.NPC_SHOP_CONFIG.TAVERN_RUMORS) || [];
          if (rumors.length) {
            self._rumorIdx = (self._rumorIdx + 1) % rumors.length;
            self._feedbackMsg = "Tin đồn: " + rumors[self._rumorIdx];
          }
          self.render();
          return;
        }
        var mktBtn = ev.target.closest("[data-town-open-market]");
        if (mktBtn) {
          var subTab = mktBtn.dataset.townOpenMarket || "auction";
          self.close();
          ts.openVanBaoLauMarket(subTab);
          return;
        }
        var sellBtn = ev.target.closest("[data-town-sell]");
        if (sellBtn && !sellBtn.disabled) {
          var qty = Number(sellBtn.dataset.townQty || 1);
          var resS = ts.sellJunkItem(st, sellBtn.dataset.townSell, qty, self._logFn);
          self._feedbackMsg = resS.ok ? ("Đã bán " + resS.qty + " món, nhận +" + resS.total + " Linh Thạch.") : (resS.reason || "Không thể bán.");
          self.render();
          return;
        }
        var accBtn = ev.target.closest("[data-town-quest-accept]");
        if (accBtn && !accBtn.disabled) {
          var resA = ts.acceptDailyQuest(st, accBtn.dataset.townQuestAccept, self._logFn);
          self._feedbackMsg = resA.ok ? "Đã nhận ủy thác ngày!" : (resA.reason || "Không thể nhận.");
          self.render();
          return;
        }
        var turnBtn = ev.target.closest("[data-town-quest-turnin]");
        if (turnBtn && !turnBtn.disabled) {
          var resQ = ts.turnInDailyQuest(st, turnBtn.dataset.townQuestTurnin, self._logFn);
          self._feedbackMsg = resQ.ok ? ("Hoàn thành ủy thác! +" + resQ.rewardLt + " Linh Thạch.") : (resQ.reason || "Chưa đủ điều kiện.");
          self.render();
          return;
        }
      });

      this._keyHandler = function (ev) {
        if (ev.code === "Escape") self.close();
      };
      document.addEventListener("keydown", this._keyHandler);

      document.body.appendChild(overlay);
      this._root = overlay;
      this.render();
      return true;
    },

    _renderBody(entity, st) {
      var td = global.TOWN_DATA || {};
      var ts = global.TOWN_SYSTEM;
      var shopCfg = global.NPC_SHOP_CONFIG || {};
      var lt = Math.max(0, Math.floor(Number((st && st.linhThach) || 0)));

      if (entity.kind === "town_sign") {
        var sign = (td.SIGN_DEFS && td.SIGN_DEFS[entity.signId]) || { title: entity.name, badge: "Ghi Chú", body: entity.hint || "" };
        return '<div class="hv-town-sign-box"><span class="hv-town-chip">' + this._esc(sign.badge) + "</span><p>" + this._esc(sign.body) + "</p></div>";
      }

      if (entity.kind === "town_patrol_npc") {
        var pDef = (td.NPC_DEFS || []).find(function (n) { return n.id === entity.npcId; });
        var lines = (pDef && pDef.greetings) || ["Hậu Trấn hôm nay yên bình."];
        var dayIdx = Math.abs(Math.floor(Date.now() / 60000)) % lines.length;
        return '<div class="hv-town-dialog-quote">“' + this._esc(lines[dayIdx]) + "”</div>";
      }

      var npcId = entity.npcId || "";
      var cDef = (td.COUNTER_NPC_DEFS && td.COUNTER_NPC_DEFS[npcId]) || null;
      var intro = cDef ? '<div class="hv-town-dialog-quote">“' + this._esc(cDef.greeting) + "”</div>" : "";
      var balBar = '<div class="hv-town-bal">💠 Linh Thạch hiện có: <strong>' + lt.toLocaleString("vi-VN") + " Hạ</strong></div>";

      if (npcId === "duoc-pho-y-quan" && ts) {
        var stock = ts.getApothecaryStock(st);
        var townSt = ts.ensureTownState(st);
        var shopRows = stock.map(function (row) {
          var canBuy = row.remaining > 0 && lt >= row.price;
          return '<div class="hv-town-row">' +
            '<div class="hv-town-row-left">' + this._icon(row.id, row.rarity, row.name) +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(row.name) + "</strong> " + this._badge(row.rarity) + "</div>" +
            '<div class="hv-town-sub">Giá: <b>' + row.price + " Hạ</b> • Còn hôm nay: <b>" + row.remaining + "/" + row.dailyCap + "</b></div></div></div>" +
            '<button type="button" class="hv-town-btn is-primary" data-town-buy="' + this._esc(row.id) + '" ' + (canBuy ? "" : "disabled") + ">" + (row.remaining > 0 ? "Mua" : "Hết") + "</button>" +
            "</div>";
        }, this).join("");

        var clinicRows = (shopCfg.CLINIC_SERVICES || []).map(function (svc) {
          var used = Math.max(0, Math.floor(Number(townSt.dailyStockUsed[svc.id] || 0)));
          var rem = Math.max(0, svc.dailyCap - used);
          var canUse = rem > 0 && lt >= svc.costLt;
          return '<div class="hv-town-row">' +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(svc.name) + "</strong></div>" +
            '<div class="hv-town-sub">' + this._esc(svc.desc) + " • <b>" + svc.costLt + " Hạ</b> (" + rem + "/" + svc.dailyCap + ")</div></div>" +
            '<button type="button" class="hv-town-btn" data-town-clinic="' + this._esc(svc.id) + '" ' + (canUse ? "" : "disabled") + ">Trị Liệu</button>" +
            "</div>";
        }, this).join("");

        return intro + balBar +
          '<div class="hv-town-sec-title">🌿 Dược Phố Hôm Nay (Xoay vòng theo ngày)</div><div class="hv-town-list">' + shopRows + "</div>" +
          '<div class="hv-town-sec-title">🩺 Dịch Vụ Y Quán (Đan Độc: ' + Math.round(Number(st.pillToxicity || 0)) + '%)</div><div class="hv-town-list">' + clinicRows + "</div>";
      }

      if (npcId === "chuong-quay-vbl" && ts) {
        var cands = ts.getBuybackCandidates(st);
        var townStV = ts.ensureTownState(st);
        var capV = (shopCfg.BUYBACK_CONFIG && shopCfg.BUYBACK_CONFIG.dailyCap) || 30;
        var remV = Math.max(0, capV - townStV.buybackUsed);
        var quickLinks = '<div class="hv-town-btn-row">' +
          '<button type="button" class="hv-town-btn is-primary" data-town-open-market="auction">🏛️ Mở Sàn Vạn Bảo Lâu</button>' +
          '<button type="button" class="hv-town-btn" data-town-open-market="npc">⚖️ Thương Hội NPC</button>' +
          '<button type="button" class="hv-town-btn" data-town-open-market="p2p">✉️ P2P &amp; Thư</button>' +
          "</div>";
        var junkRows = cands.length
          ? cands.map(function (c) {
              var dis = remV <= 0 ? "disabled" : "";
              return '<div class="hv-town-row">' +
                '<div class="hv-town-row-left">' + this._icon(c.id, c.rarity, c.name) +
                '<div class="hv-town-row-info"><div><strong>' + this._esc(c.name) + "</strong> " + this._badge(c.rarity) + " <b>×" + c.count + "</b></div>" +
                '<div class="hv-town-sub">Thu mua: <b>' + c.unitPrice + " Hạ/món</b> (dưới sàn chợ " + c.minMarket + " Hạ)</div></div></div>" +
                '<div class="hv-town-btn-row">' +
                '<button type="button" class="hv-town-btn" data-town-sell="' + this._esc(c.id) + '" data-town-qty="1" ' + dis + ">Bán 1</button>" +
                (c.count > 1 ? '<button type="button" class="hv-town-btn" data-town-sell="' + this._esc(c.id) + '" data-town-qty="' + c.count + '" ' + dis + ">Hết</button>" : "") +
                "</div></div>";
            }, this).join("")
          : '<div class="hv-town-empty">Không có vật phẩm Phàm/Hạ giao dịch được trong Kho Đồ.</div>';
        return intro + balBar + quickLinks +
          '<div class="hv-town-sec-title">📦 Thu Mua Rác Phàm/Hạ (Còn ' + remV + "/" + capV + ' lượt hôm nay)</div><div class="hv-town-list">' + junkRows + "</div>";
      }

      if (npcId === "chuong-quay-tuu-lau" && ts) {
        var townStT = ts.ensureTownState(st);
        var srvRows = (shopCfg.TAVERN_SERVICES || []).map(function (svc) {
          var used = Math.max(0, Math.floor(Number(townStT.dailyStockUsed[svc.id] || 0)));
          var rem = Math.max(0, svc.dailyCap - used);
          var canUse = rem > 0 && lt >= svc.costLt;
          return '<div class="hv-town-row">' +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(svc.name) + "</strong></div>" +
            '<div class="hv-town-sub">' + this._esc(svc.desc) + " • <b>" + svc.costLt + " Hạ</b> (" + rem + "/" + svc.dailyCap + ")</div></div>" +
            '<button type="button" class="hv-town-btn is-primary" data-town-tavern="' + this._esc(svc.id) + '" ' + (canUse ? "" : "disabled") + ">Nghỉ</button>" +
            "</div>";
        }, this).join("");
        return intro + balBar +
          '<div class="hv-town-sec-title">🍵 Nghỉ Dưỡng Tửu Lâu (HP: ' + Math.round(Number(st.hp || 0)) + "/" + Math.round(Number(st.maxHp || 100)) + " • Minh Tâm: " + Math.round(Number(st.sanity || 0)) + '%)</div>' +
          '<div class="hv-town-list">' + srvRows + "</div>" +
          '<div class="hv-town-btn-row" style="margin-top:8px;"><button type="button" class="hv-town-btn" data-town-rumor="1">🕯️ Hỏi Tin Đồn Quanh Trấn</button></div>';
      }

      if (npcId === "bang-cao-thi" && ts) {
        var board = ts.getDailyQuestBoard(st);
        var qRows = board.map(function (r) {
          var t = r.template;
          var btnHtml = "";
          if (r.completed) {
            btnHtml = '<span class="hv-town-chip is-done">Đã Xong</span>';
          } else if (!r.accepted) {
            btnHtml = '<button type="button" class="hv-town-btn is-primary" data-town-quest-accept="' + this._esc(t.id) + '">Nhận</button>';
          } else if (r.ready) {
            btnHtml = '<button type="button" class="hv-town-btn is-primary" data-town-quest-turnin="' + this._esc(t.id) + '">Trả Thưởng</button>';
          } else {
            btnHtml = '<span class="hv-town-chip">' + r.progress + "/" + r.target + "</span>";
          }
          return '<div class="hv-town-row">' +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(t.title) + "</strong></div>" +
            '<div class="hv-town-sub">' + this._esc(t.desc) + " • Thưởng: <b>+" + t.rewardLt + " Hạ</b></div></div>" +
            btnHtml + "</div>";
        }, this).join("");
        return intro + '<div class="hv-town-sec-title">📜 Ủy Thác Hôm Nay</div><div class="hv-town-list">' + qRows + "</div>";
      }

      return intro || '<div class="hv-town-empty">Không có thông tin thêm.</div>';
    },

    render() {
      if (!this._root || !this._entity) return;
      var st = this._state || (typeof gameState !== "undefined" ? gameState : global.gameState);
      var td = global.TOWN_DATA || {};
      var ent = this._entity;
      var cDef = ent.npcId && td.COUNTER_NPC_DEFS ? td.COUNTER_NPC_DEFS[ent.npcId] : null;
      var pDef = ent.npcId && td.NPC_DEFS ? td.NPC_DEFS.find(function (n) { return n.id === ent.npcId; }) : null;
      var title = (cDef && cDef.name) || (pDef && pDef.name) || ent.name || "Hậu Trấn";
      var sub = (cDef && cDef.subtitle) || (pDef && pDef.title) || ent.hint || "";
      var fb = this._feedbackMsg ? '<div class="hv-town-feedback">' + this._esc(this._feedbackMsg) + "</div>" : "";

      this._root.innerHTML =
        '<div class="hv-town-sheet">' +
          '<div class="hv-town-head">' +
            '<div><div class="hv-town-title">' + this._esc(title) + '</div>' + (sub ? '<div class="hv-town-sub">' + this._esc(sub) + "</div>" : "") + "</div>" +
            '<button type="button" class="hv-town-close" data-town-close="1" aria-label="Đóng">✕</button>' +
          "</div>" +
          fb +
          '<div class="hv-town-body">' + this._renderBody(ent, st) + "</div>" +
        "</div>";
    }
  };

  global.TOWN_UI = TOWN_UI;
})(typeof window !== "undefined" ? window : globalThis);
