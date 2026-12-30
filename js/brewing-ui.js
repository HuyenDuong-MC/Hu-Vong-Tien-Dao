/*
 * js/brewing-ui.js — Giao diện Hầm Rượu (6 Vò), Bách Nghệ (Professions) & Vào Nhanh (Gói 4.2, ?v=9.14.0)
 * - Dùng chung lớp modal/bottom-sheet .hv-town-overlay / .hv-town-sheet (0 blur filter, 0 shadowBlur).
 */
(function (global) {
  "use strict";

  var BREWING_UI = {
    _root: null,
    _mode: "vat", // "vat" | "professions" | "quicktravel"
    _vatIdx: 0,
    _deepAging: false,
    _state: null,
    _logFn: null,
    _keyHandler: null,
    _feedback: "",

    _esc(v) {
      if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(v);
      return String(v == null ? "" : v)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    },

    _badge(r) {
      if (global.TIER_CONFIG && typeof global.TIER_CONFIG.getBadgeHtml === "function") {
        return global.TIER_CONFIG.getBadgeHtml(r);
      }
      return '<span class="hv-tier-badge">' + this._esc(r || "Phàm") + "</span>";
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
      this._feedback = "";
    },

    _open(mode, opts, state, logFn) {
      if (typeof document === "undefined") return false;
      this.close();
      if (global.TOWN_UI && typeof global.TOWN_UI.close === "function") global.TOWN_UI.close();
      this._mode = mode;
      this._vatIdx = opts && opts.vatIdx != null ? Math.floor(Number(opts.vatIdx)) : 0;
      this._deepAging = false;
      this._state = state || (typeof gameState !== "undefined" ? gameState : global.gameState);
      this._logFn = typeof logFn === "function" ? logFn : (typeof addLog === "function" ? addLog : (global.addLog || function () {}));
      this._feedback = "";

      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") global.PIXEL_MAP.clearKeys();

      var overlay = document.createElement("div");
      overlay.id = "hv-brew-modal";
      overlay.className = "hv-town-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");

      var self = this;
      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay || ev.target.closest("[data-brew-close]")) {
          self.close();
          return;
        }
        var st = self._state || (typeof gameState !== "undefined" ? gameState : global.gameState);
        var bs = global.BREWING_SYSTEM;
        var ps = global.PROFESSION_SYSTEM;
        if (!st) return;

        var deepChk = ev.target.closest("[data-brew-deep-toggle]");
        if (deepChk) {
          self._deepAging = Boolean(deepChk.checked);
          self.render();
          return;
        }
        var startBtn = ev.target.closest("[data-brew-start]");
        if (startBtn && !startBtn.disabled && bs) {
          var resS = bs.startBrew(st, self._vatIdx, startBtn.dataset.brewStart, { deepAging: self._deepAging }, self._logFn);
          self._feedback = resS.ok ? "Đã đặt mẻ ủ vào Vò #" + (self._vatIdx + 1) + "!" : (resS.reason || "Không thể đặt mẻ.");
          self.render();
          return;
        }
        var colBtn = ev.target.closest("[data-brew-collect]");
        if (colBtn && !colBtn.disabled && bs) {
          var resC = bs.collectBrew(st, self._vatIdx, self._logFn);
          self._feedback = resC.ok ? ("Đã khui vò: thu " + resC.qty + " × " + resC.outId + "!") : (resC.reason || "Chưa chín.");
          self.render();
          return;
        }
        var specBtn = ev.target.closest("[data-prof-spec]");
        if (specBtn && !specBtn.disabled && ps) {
          var resP = ps.setSpecialized(st, specBtn.dataset.profSpec, self._logFn);
          self._feedback = resP.ok ? "Đã cập nhật Chuyên Tinh Bách Nghệ!" : (resP.reason || "Không thể đổi.");
          self.render();
          return;
        }
        var initBtn = ev.target.closest("[data-prof-init-brew]");
        if (initBtn && !initBtn.disabled && ps) {
          var resI = ps.initiateBrewing(st, self._logFn);
          self._feedback = resI.ok ? "Đã nhập môn Tửu Đạo!" : (resI.reason || "Chưa đủ điều kiện.");
          self.render();
          return;
        }
        var qtBtn = ev.target.closest("[data-qt-subzone]");
        if (qtBtn && !qtBtn.disabled) {
          var targetId = qtBtn.dataset.qtSubzone || "";
          if ((targetId === "nha-rieng-in" || targetId === "ham-ruou-in") && bs) {
            var chk = bs.canEnterHome(st);
            if (!chk.ok) {
              self._feedback = chk.reason;
              self.render();
              return;
            }
          }
          self.close();
          if (global.PIXEL_MAP && typeof global.PIXEL_MAP.enterTownSubZone === "function") {
            global.PIXEL_MAP.enterTownSubZone(targetId, null);
          }
        }
      });

      this._keyHandler = function (ev) { if (ev.code === "Escape") self.close(); };
      document.addEventListener("keydown", this._keyHandler);
      document.body.appendChild(overlay);
      this._root = overlay;
      this.render();
      return true;
    },

    openVat(vatIdx, state, logFn) {
      return this._open("vat", { vatIdx: vatIdx }, state, logFn);
    },

    openProfessions(state, logFn) {
      return this._open("professions", {}, state, logFn);
    },

    openQuickTravel(state, logFn) {
      return this._open("quicktravel", {}, state, logFn);
    },

    _renderVatBody(st) {
      var bs = global.BREWING_SYSTEM;
      var bd = global.BREWING_DATA;
      if (!bs || !bd) return "";
      var now = Date.now();
      var tier = bs.getEffectiveHousingTier(st, now);
      var unlocked = bs.getUnlockedVatCount(st, now);
      var bState = bs.ensureBrewState(st);
      var slot = bState.vatSlots[String(this._vatIdx)] || null;
      var hDef = global.HOUSING_CONFIG ? global.HOUSING_CONFIG.getTierDef(tier) : { name: "Khách Trọ", deepAging: false };
      var drunkVal = bs.getDrunkValue(st, now);
      var drinkBuff = bs.getActiveDrinkBuff(st, now);

      var statusBar = '<div class="hv-town-bal">🏠 Bậc nhà: <strong>' + this._esc(hDef.name) + "</strong> (" + unlocked + "/6 vò) • Tửu Đạo Lv.<b>" + bState.level + "</b> • Túy Ý: <b>" + drunkVal + "/100</b></div>";
      if (drinkBuff) {
        var leftM = Math.max(1, Math.ceil((drinkBuff.expiresAt - now) / 60000));
        statusBar += '<div class="hv-town-dialog-quote">🍶 Buff Rượu đang chạy: <strong>' + this._esc(drinkBuff.name) + "</strong> — " + this._esc(drinkBuff.summary) + " (còn " + leftM + "p)</div>";
      }

      if (slot && slot.recipeId) {
        var rec = bd.getRecipeById(slot.recipeId);
        var ready = now >= Number(slot.readyAt || 0);
        var leftMin = Math.max(0, Math.ceil((Number(slot.readyAt || 0) - now) / 60000));
        var spoiled = Boolean(slot.spoilAt && now > slot.spoilAt);
        return statusBar +
          '<div class="hv-town-row">' +
            '<div class="hv-town-row-left">' + this._icon(rec ? rec.outputId : "hu-tuu-chua", "Trung", rec ? rec.name : "Rượu") +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(rec ? rec.name : slot.recipeId) + "</strong>" + (slot.deepAging ? ' <span class="hv-town-chip">Trần Niên</span>' : "") + "</div>" +
            '<div class="hv-town-sub">' + (spoiled ? "⚠ Đã quá hạn — sẽ ra Hủ Tửu Chua." : (ready ? "✦ Đã ủ chín — sẵn sàng khui vò!" : ("⏳ Đang lên men (còn ~" + leftMin + " phút thực)."))) + "</div></div></div>" +
            '<button type="button" class="hv-town-btn is-primary" data-brew-collect="1" ' + (ready ? "" : "disabled") + ">" + (ready ? "Khui Vò" : "Đang Ủ") + "</button>" +
          "</div>";
      }

      if (this._vatIdx >= unlocked) {
        return statusBar + '<div class="hv-town-sign-box"><span class="hv-town-chip">🔒 Vò Đang Khóa</span><p>Vò #' + (this._vatIdx + 1) + " cần nâng bậc Nhà Riêng tại Chưởng Quầy Tửu Lâu (Phòng Thuê: 2 vò, Tiểu Xá: 3, Tiểu Viện: 4, Đại Trạch: 6).</p></div>";
      }

      if (!bState.learned) {
        return statusBar + '<div class="hv-town-sign-box"><span class="hv-town-chip">Chưa Nhập Môn</span><p>Cần bái sư Tửu Đạo tại Chưởng Quầy Tửu Lâu (80 Hạ + 1 Thanh Tâm Thảo) trước khi đặt mẻ ủ.</p></div>';
      }

      var inv = Array.isArray(st.inventory) ? st.inventory : [];
      var deepOpt = hDef.deepAging
        ? '<label class="hv-town-bal" style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" data-brew-deep-toggle="1" ' + (this._deepAging ? "checked" : "") + ' /> <span>Ủ Sâu <b>Trần Niên</b> (+20 phút, thu ×2 bình khi chín)</span></label>'
        : '<div class="hv-town-sub">Nâng lên Tiểu Viện (Bậc 3+) để mở Ủ Sâu Trần Niên.</div>';

      var recRows = bd.recipes.map(function (r) {
        var canUnlock = bs.isRecipeUnlocked(st, r);
        var hasY = inv.indexOf(r.yeastId) !== -1;
        var hasH = inv.indexOf(r.herbId) !== -1;
        var canStart = canUnlock && hasY && hasH;
        var outItem = bd.getItemById(r.outputId);
        return '<div class="hv-town-row">' +
          '<div class="hv-town-row-left">' + this._icon(r.outputId, outItem ? outItem.rarity : "Hạ", r.name) +
          '<div class="hv-town-row-info"><div><strong>' + this._esc(r.name) + "</strong> " + this._badge(outItem ? outItem.rarity : "Hạ") + "</div>" +
          '<div class="hv-town-sub">' + this._esc(r.desc) + "</div>" +
          '<div class="hv-town-sub">Men: ' + (hasY ? "✓" : "✗") + " • Thảo: " + (hasH ? "✓" : "✗") + (canUnlock ? "" : " • 🔒 Chưa mở") + "</div></div></div>" +
          '<button type="button" class="hv-town-btn is-primary" data-brew-start="' + this._esc(r.id) + '" ' + (canStart ? "" : "disabled") + ">Đặt Mẻ</button>" +
        "</div>";
      }, this).join("");

      return statusBar + deepOpt + '<div class="hv-town-sec-title">🍶 Chọn Công Thức Ủ Cho Vò #' + (this._vatIdx + 1) + '</div><div class="hv-town-list">' + recRows + "</div>";
    },

    _renderProfessionsBody(st) {
      var ps = global.PROFESSION_SYSTEM;
      if (!ps) return "";
      var sum = ps.getSummary(st);
      var head = '<div class="hv-town-bal">📜 Ô Nghề Bách Nghệ: <strong>' + sum.learnedCount + "/" + sum.maxSlots + "</strong> • Chuyên Tinh: <strong>" + this._esc(sum.specializedId ? (sum.specializedId === "brewing" ? "Tửu Đạo" : "Đan Đạo") : "Chưa chọn") + "</strong></div>";
      var rows = sum.items.map(function (it) {
        var d = it.def;
        var tags = [];
        if (it.isPrimary) tags.push("Chủ Nghệ");
        if (it.isSecondary) tags.push("Phụ Nghệ");
        if (it.isSpecialized) tags.push("★ Chuyên Tinh");
        if (d.status !== "active") tags.push("Chờ Mở");
        var actHtml = "";
        if (d.status !== "active") {
          actHtml = '<span class="hv-town-chip">Sắp Mở</span>';
        } else if (!it.learned && d.id === "brewing") {
          actHtml = '<button type="button" class="hv-town-btn is-primary" data-prof-init-brew="1">Nhập Môn (80 Hạ)</button>';
        } else if (it.learned && !it.isSpecialized) {
          actHtml = '<button type="button" class="hv-town-btn" data-prof-spec="' + this._esc(d.id) + '">Chọn Chuyên Tinh</button>';
        } else {
          actHtml = '<span class="hv-town-chip is-done">Đang Chuyên Tinh</span>';
        }
        return '<div class="hv-town-row">' +
          '<div class="hv-town-row-left"><img src="' + this._esc(d.iconUrl) + '" alt="" style="width:32px;height:32px;border-radius:6px;background:#1d2126;border:1px solid rgba(148,163,184,0.35);object-fit:contain;" />' +
          '<div class="hv-town-row-info"><div><strong>' + this._esc(d.name) + "</strong> " + (it.learned ? ('<span class="hv-town-chip is-done">Lv.' + it.level + "</span> ") : "") + (tags.length ? ('<span class="hv-town-chip">' + this._esc(tags.join(" • ")) + "</span>") : "") + "</div>" +
          '<div class="hv-town-sub">' + this._esc(d.desc) + "</div></div></div>" +
          actHtml + "</div>";
      }, this).join("");
      return head + '<div class="hv-town-list">' + rows + "</div>";
    },

    _renderQuickTravelBody(st) {
      var ts = global.TOWN_SYSTEM && global.TOWN_SYSTEM.ensureTownState(st);
      var visited = (ts && Array.isArray(ts.visitedSubZones)) ? ts.visitedSubZones : [];
      var list = [
        { id: "", name: "Hành Trấn Biên Giới (Cổng Thành)", always: true },
        { id: "hau-tran", name: "Hậu Trấn • Phố Cổ Phía Sau", always: true },
        { id: "van-bao-lau-in", name: "Vạn Bảo Lâu • Tầng Trệt", always: false },
        { id: "tuu-lau-in", name: "Tửu Lâu • Tầng Trệt", always: false },
        { id: "nha-rieng-in", name: "Nhà Riêng • Tư Gia", always: false },
        { id: "ham-ruou-in", name: "Hầm Rượu • Tầng Hầm", always: false }
      ].filter(function (x) { return x.always || visited.indexOf(x.id) !== -1; });
      var rows = list.map(function (x) {
        var cur = String((st && st.activeSubZoneId) || "") === x.id;
        return '<div class="hv-town-row"><div class="hv-town-row-info"><strong>' + this._esc(x.name) + "</strong></div>" +
          '<button type="button" class="hv-town-btn ' + (cur ? "" : "is-primary") + '" data-qt-subzone="' + this._esc(x.id) + '" ' + (cur ? "disabled" : "") + ">" + (cur ? "Đang Ở Đây" : "Đi Ngay") + "</button></div>";
      }, this).join("");
      return '<div class="hv-town-sub">Di chuyển nhanh giữa các phân khu đã từng ghé trong Hành Trấn (không cần bấm qua nhiều lớp cửa).</div><div class="hv-town-list">' + rows + "</div>";
    },

    render() {
      if (!this._root) return;
      var st = this._state || (typeof gameState !== "undefined" ? gameState : global.gameState);
      var title = this._mode === "professions" ? "📜 Bách Nghệ • Đan Đạo & Tửu Đạo"
        : (this._mode === "quicktravel" ? "⚡ Vào Nhanh Phân Khu Trấn" : ("🍶 Hầm Rượu • Vò #" + (this._vatIdx + 1)));
      var fb = this._feedback ? '<div class="hv-town-feedback">' + this._esc(this._feedback) + "</div>" : "";
      var body = this._mode === "professions" ? this._renderProfessionsBody(st)
        : (this._mode === "quicktravel" ? this._renderQuickTravelBody(st) : this._renderVatBody(st));

      this._root.innerHTML =
        '<div class="hv-town-sheet">' +
          '<div class="hv-town-head">' +
            '<div class="hv-town-title">' + this._esc(title) + "</div>" +
            '<button type="button" class="hv-town-close" data-brew-close="1" aria-label="Đóng">✕</button>' +
          "</div>" +
          fb +
          '<div class="hv-town-body">' + body + "</div>" +
        "</div>";
    }
  };

  global.BREWING_UI = BREWING_UI;
})(typeof window !== "undefined" ? window : globalThis);
