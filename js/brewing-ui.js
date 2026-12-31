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
        var manualBtn = ev.target.closest("[data-brew-manual]");
        if (manualBtn && !manualBtn.disabled && bs) {
          var recIdM = manualBtn.dataset.brewManual;
          var chkM = typeof bs.validateStartBrew === "function"
            ? bs.validateStartBrew(st, self._vatIdx, recIdM)
            : { ok: true, recipe: global.BREWING_DATA && global.BREWING_DATA.getRecipeById(recIdM) };
          if (!chkM.ok) {
            self._feedback = chkM.reason || "Chưa đủ điều kiện mở bàn ủ.";
            self.render();
            return;
          }
          if (global.CRAFT_STAGE && typeof global.CRAFT_STAGE.openCraftStage === "function") {
            var vIdxSnap = self._vatIdx;
            var deepSnap = self._deepAging;
            var resOpen = global.CRAFT_STAGE.openCraftStage("brew", {
              vatIdx: vIdxSnap,
              recipe: chkM.recipe,
              deepAging: deepSnap,
              onConfirm: function (craftResult) {
                var resPut = bs.startBrew(st, vIdxSnap, recIdM, { deepAging: deepSnap }, self._logFn, Date.now(), craftResult);
                self._feedback = resPut.ok
                  ? ("Đã đặt mẻ thủ công [" + (craftResult ? craftResult.label : "Bình Thường") + "] vào Vò #" + (vIdxSnap + 1) + "!")
                  : (resPut.reason || "Không thể đặt mẻ.");
                if (self.isOpen()) self.render();
              },
              onCancel: function () {
                self._feedback = "Đã hủy thao tác ủ — kho nguyên liệu giữ nguyên.";
                if (self.isOpen()) self.render();
              }
            });
            if (!resOpen || !resOpen.ok) {
              self._feedback = (resOpen && resOpen.reason) || "Không thể mở bàn thao tác.";
              self.render();
            }
          } else {
            self._feedback = "Bàn thao tác thủ công chưa sẵn sàng.";
            self.render();
          }
          return;
        }
        var qmBtn = ev.target.closest("[data-brew-quick-mastery]");
        if (qmBtn && !qmBtn.disabled && bs) {
          var resQM = bs.startBrew(st, self._vatIdx, qmBtn.dataset.brewQuickMastery, { deepAging: self._deepAging, mode: "quick_mastery" }, self._logFn);
          self._feedback = resQM.ok
            ? "Đã Ủ Nhanh Thuần Thục (Thuận Tay • +15p Trường Niên) vào Vò #" + (self._vatIdx + 1) + "!"
            : (resQM.reason || "Chưa mở khóa Ủ Nhanh Thuần Thục.");
          self.render();
          return;
        }
        var startBtn = ev.target.closest("[data-brew-start]");
        if (startBtn && !startBtn.disabled && bs) {
          var resS = bs.startBrew(st, self._vatIdx, startBtn.dataset.brewStart, { deepAging: self._deepAging }, self._logFn);
          self._feedback = resS.ok ? "Đã đặt mẻ ủ nhanh vào Vò #" + (self._vatIdx + 1) + "!" : (resS.reason || "Không thể đặt mẻ.");
          self.render();
          return;
        }
        var colBtn = ev.target.closest("[data-brew-collect]");
        if (colBtn && !colBtn.disabled && bs) {
          var resC = bs.collectBrew(st, self._vatIdx, self._logFn);
          self._feedback = resC.ok ? ("Đã khui vò: thu " + resC.qty + " × " + resC.outId + (resC.quality ? " [" + resC.quality.label + "]" : "") + "!") : (resC.reason || "Chưa chín.");
          self.render();
          return;
        }
        var openBoostBtn = ev.target.closest("[data-brew-open-boost]");
        if (openBoostBtn) {
          self._mode = "boost";
          self._feedback = "";
          self.render();
          return;
        }
        var boostDoBtn = ev.target.closest("[data-brew-boost-slot]");
        if (boostDoBtn && !boostDoBtn.disabled && bs) {
          var bSlot = Number(boostDoBtn.dataset.brewBoostSlot || 0);
          var bOpt = boostDoBtn.dataset.brewBoostOpt || "boost-lt";
          var resBoost = bs.boostVat(st, bSlot, bOpt, self._logFn);
          self._feedback = resBoost.ok ? ("Đã Thúc Ủ Vò #" + (bSlot + 1) + " (+" + resBoost.bonusH + "h) → " + resBoost.quality.label) : (resBoost.reason || "Không thể Thúc Ủ.");
          self.render();
          return;
        }
        var drinkPickBtn = ev.target.closest("[data-brew-drink-pick]");
        if (drinkPickBtn && !drinkPickBtn.disabled) {
          var dId = drinkPickBtn.dataset.brewDrinkPick || self._pickerItemId;
          var bKey = drinkPickBtn.dataset.brewBatchKey || "";
          if (typeof global.useSmOrItem === "function") {
            global.useSmOrItem(dId, { batchKey: bKey });
            self._feedback = "Đã uống 1 bình (" + bKey + ")!";
          } else if (bs) {
            var it = global.BREWING_DATA && global.BREWING_DATA.getItemById(dId);
            var invIdx = Array.isArray(st.inventory) ? st.inventory.indexOf(dId) : -1;
            if (invIdx >= 0 && it) {
              st.inventory.splice(invIdx, 1);
              bs.consumeDrink(it, st, self._logFn, Date.now(), bKey);
              self._feedback = "Đã uống 1 bình!";
            }
          }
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

    openBoost(state, logFn) {
      return this._open("boost", {}, state, logFn);
    },

    openDrinkPicker(itemId, state, logFn) {
      this._pickerItemId = String(itemId || "");
      return this._open("drinkpicker", {}, state, logFn);
    },

    openProfessions(state, logFn) {
      return this._open("professions", {}, state, logFn);
    },

    openQuickTravel(state, logFn) {
      return this._open("quicktravel", {}, state, logFn);
    },

    _fmtRemMs(ms) {
      var m = Math.max(1, Math.ceil(Number(ms || 0) / 60000));
      if (m < 60) return m + " phút";
      var h = Math.floor(m / 60);
      var rm = m % 60;
      return rm > 0 ? (h + "h " + rm + "p") : (h + "h");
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
        var qual = (!spoiled && ready) ? bs.evaluateVatQuality(st, slot, now) : null;
        var progHtml = "";
        if (qual) {
          var nextTxt = qual.nextTarget
            ? ("Tiếp theo: <b>" + this._esc(qual.nextTarget.label) + "</b> (còn ~" + this._fmtRemMs(qual.nextTarget.remainingMs) + ")")
            : (qual.capReason ? ("🔒 " + this._esc(qual.capReason)) : "✦ Đã đạt đỉnh Trường Niên 168h!");
          progHtml = '<div style="margin-top:6px;">' +
            '<div class="hv-town-sub">Phẩm hiện tại: <strong>' + this._esc(qual.label) + "</strong> (ủ " + qual.ageH + "h)</div>" +
            '<div style="height:6px;background:rgba(148,163,184,0.18);border-radius:4px;overflow:hidden;margin:4px 0;"><div style="height:100%;width:' + qual.progressPct + '%;background:' + (qual.d ? "#e58b73" : "#5ff5dc") + ';"></div></div>' +
            '<div class="hv-town-sub">' + nextTxt + "</div></div>";
        }
        var craftChip = "";
        if (slot.craftQuality) {
          var cc = global.CRAFT_CONFIG;
          var tDef = cc && typeof cc.getQualityTierById === "function" ? cc.getQualityTierById(slot.craftQuality) : null;
          var cLbl = tDef ? tDef.label : slot.craftQuality;
          var cCol = tDef ? tDef.color : "#6ee7b7";
          var rPct = Math.round(Number(slot.craftDiBienResist || 0) * 100);
          craftChip = ' <span class="hv-town-chip" style="border-color:' + cCol + ';color:' + cCol + ';">' + this._esc(cLbl) + (rPct > 0 ? (" • -" + rPct + "% Dị Biến") : "") + "</span>";
        }
        return statusBar +
          '<div class="hv-town-row">' +
            '<div class="hv-town-row-left">' + this._icon(rec ? rec.outputId : "hu-tuu-chua", "Trung", rec ? rec.name : "Rượu") +
            '<div class="hv-town-row-info"><div><strong>' + this._esc(rec ? rec.name : slot.recipeId) + "</strong>" +
            (slot.deepAging ? ' <span class="hv-town-chip">Trường Niên</span>' : "") +
            craftChip +
            (slot.diBien ? ' <span class="hv-town-chip" style="border-color:#e58b73;color:#f6b8a6;">Dị Biến</span>' : "") + "</div>" +
            '<div class="hv-town-sub">' + (spoiled ? "⚠ Đã quá hạn — sẽ ra Hủ Tửu Chua (miễn Trường Niên)." : (ready ? "✦ Đã ủ chín — có thể khui ngay hoặc để tiếp tích Trường Niên." : ("⏳ Đang lên men (còn ~" + leftMin + " phút thực)."))) + "</div>" +
            progHtml + "</div></div>" +
            '<div class="hv-town-btn-row" style="flex-direction:column;gap:4px;">' +
            '<button type="button" class="hv-town-btn is-primary" data-brew-collect="1" ' + (ready ? "" : "disabled") + ">" + (ready ? "Khui Vò" : "Đang Ủ") + "</button>" +
            (!spoiled ? '<button type="button" class="hv-town-btn" data-brew-open-boost="1" style="font-size:11px;">🔥 Thúc Ủ</button>' : "") +
            "</div></div>";
      }

      if (this._vatIdx >= unlocked) {
        return statusBar + '<div class="hv-town-sign-box"><span class="hv-town-chip">🔒 Vò Đang Khóa</span><p>Vò #' + (this._vatIdx + 1) + " cần nâng bậc Nhà Riêng tại Chưởng Quầy Tửu Lâu (Phòng Thuê: 2 vò, Tiểu Xá: 3, Tiểu Viện: 4, Đại Trạch: 6).</p></div>";
      }

      if (!bState.learned) {
        return statusBar + '<div class="hv-town-sign-box"><span class="hv-town-chip">Chưa Nhập Môn</span><p>Cần bái sư Tửu Đạo tại Chưởng Quầy Tửu Lâu (80 Hạ + 1 Thanh Tâm Thảo) trước khi đặt mẻ ủ.</p></div>';
      }

      var inv = Array.isArray(st.inventory) ? st.inventory : [];
      var deepOpt = hDef.deepAging
        ? '<label class="hv-town-bal" style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px 10px;border-radius:8px;border:1px solid ' + (this._deepAging ? "rgba(110,231,183,0.55);background:rgba(16,185,129,0.12);" : "rgba(148,163,184,0.28);background:rgba(255,255,255,0.03);") + '"><input type="checkbox" data-brew-deep-toggle="1" style="width:18px;height:18px;flex-shrink:0;accent-color:#6ee7b7;cursor:pointer;" ' + (this._deepAging ? "checked" : "") + ' /> <span>Ủ Sâu <b>Trường Niên</b> (+20 phút, thu ×2 bình &amp; mở khóa ủ lâu đến 168h)</span></label>'
        : '<div class="hv-town-sub">Nâng lên Tiểu Viện (Bậc 3+) để mở Ủ Sâu Trường Niên.</div>';

      var masteryReq = (global.CRAFT_CONFIG && global.CRAFT_CONFIG.BREW && Number(global.CRAFT_CONFIG.BREW.MASTERY_PERFECT_THRESHOLD)) || 3;
      var recRows = bd.recipes.map(function (r) {
        var canUnlock = bs.isRecipeUnlocked(st, r);
        var hasY = inv.indexOf(r.yeastId) !== -1;
        var hasH = inv.indexOf(r.herbId) !== -1;
        var hasScroll = r.unlockedByDefault ? true : Boolean(bState.discoveredBrews && bState.discoveredBrews[r.id]);
        var canStart = canUnlock && hasY && hasH;
        var mastery = typeof bs.getRecipeMastery === "function" ? bs.getRecipeMastery(st, r.id) : 0;
        var masteryReady = mastery >= masteryReq;
        var outItem = bd.getItemById(r.outputId);
        var scrollTag = r.scrollId ? (" • Phương: " + (hasScroll ? "✓" : "×")) : "";
        var masteryBadge = '<span class="hv-town-chip ' + (masteryReady ? "is-done" : "") + '" data-brew-mastery-badge="' + this._esc(r.id) + '">' +
          (masteryReady ? "★ " : "") + "Quen Tay " + mastery + "/" + masteryReq + "</span>";
        var qmLabel = masteryReady ? "⚡ Ủ Nhanh Thuần Thục (+15p)" : ("Thuần Thục (" + mastery + "/" + masteryReq + ")");
        return '<div class="hv-town-row" style="flex-direction:column;align-items:stretch;gap:8px;">' +
          '<div class="hv-town-row-left">' + this._icon(r.outputId, outItem ? outItem.rarity : "Hạ", r.name) +
          '<div class="hv-town-row-info"><div><strong>' + this._esc(r.name) + "</strong> " + this._badge(outItem ? outItem.rarity : "Hạ") + " " + masteryBadge + "</div>" +
          '<div class="hv-town-sub">' + this._esc(r.desc) + "</div>" +
          '<div class="hv-town-sub">Men: ' + (hasY ? "✓" : "×") + " • Thảo: " + (hasH ? "✓" : "×") + scrollTag + (canUnlock ? "" : " • 🔒 Chưa mở") + "</div></div></div>" +
          '<div class="hv-town-btn-row" style="flex-wrap:wrap;gap:6px;">' +
            '<button type="button" class="hv-town-btn is-primary" style="flex:1 1 100%;min-height:44px;" data-brew-manual="' + this._esc(r.id) + '" ' + (canStart ? "" : "disabled") + ">🥄 Đặt Mẻ Thủ Công</button>" +
            '<button type="button" class="hv-town-btn" style="flex:1 1 140px;min-height:44px;font-size:12px;' + (masteryReady ? "border-color:#6ee7b7;color:#a7f3d0;" : "opacity:0.6;") + '" data-brew-quick-mastery="' + this._esc(r.id) + '" ' + (canStart && masteryReady ? "" : "disabled") + ">" + this._esc(qmLabel) + "</button>" +
            '<button type="button" class="hv-town-btn" style="flex:1 1 115px;min-height:44px;font-size:12px;" data-brew-start="' + this._esc(r.id) + '" ' + (canStart ? "" : "disabled") + ">Đặt Mẻ Nhanh (+0)</button>" +
          "</div>" +
        "</div>";
      }, this).join("");

      return statusBar + deepOpt + '<div class="hv-town-sec-title">🍶 Chọn Công Thức Ủ Cho Vò #' + (this._vatIdx + 1) + '</div><div class="hv-town-sub" style="margin:0 0 6px;">Thủ công đạt <b>Hoàn Hảo</b>: +30p Trường Niên, -30% Dị Biến &amp; tích Quen Tay (Hủ Tửu Chua miễn Trường Niên).</div><div class="hv-town-list">' + recRows + "</div>";
    },

    _renderBoostBody(st) {
      var bs = global.BREWING_SYSTEM;
      var bd = global.BREWING_DATA;
      if (!bs || !bd) return "";
      var now = Date.now();
      var cfg = bd.BOOST_CONFIG || { dailyCapTotal: 3, dailyCapPerVat: 1, costOptions: [] };
      var bState = bs.syncBoostDay(st, now);
      var remTotal = Math.max(0, cfg.dailyCapTotal - bState.boostDailyUsed);
      var lt = Math.max(0, Math.floor(Number(st.linhThach || 0)));
      var inv = Array.isArray(st.inventory) ? st.inventory : [];
      var head = '<div class="hv-town-bal">🔥 Lượt Thúc Ủ hôm nay: <strong>' + remTotal + "/" + cfg.dailyCapTotal + "</strong> (tối đa 1 lần/vò/ngày) • Linh Thạch: <b>" + lt.toLocaleString("vi-VN") + " Hạ</b></div>" +
        '<div class="hv-town-sub" style="margin:0 0 6px;">Vò đang lên men: rút ngắn thời gian chín • Vò đã chín: cộng tuổi Trường Niên (tối đa +' + (cfg.maxBonusHours || 6) + "h/lần).</div>";
      var activeKeys = Object.keys(bState.vatSlots || {}).filter(function (k) { return bState.vatSlots[k] && bState.vatSlots[k].recipeId; });
      if (!activeKeys.length) {
        return head + '<div class="hv-town-empty">Chưa có vò rượu nào đang ủ trong hầm để Thúc Ủ.</div>';
      }
      var rows = activeKeys.map(function (k) {
        var idx = Number(k);
        var slot = bState.vatSlots[k];
        var rec = bd.getRecipeById(slot.recipeId);
        var isFermenting = now < Number(slot.readyAt || 0);
        var qual = bs.evaluateVatQuality(st, slot, now);
        var vatDone = Number(slot.boostCountToday || 0) >= cfg.dailyCapPerVat;
        var btns = (cfg.costOptions || []).map(function (opt) {
          var canPay = opt.costLt > 0 ? (lt >= opt.costLt) : (opt.itemId ? inv.indexOf(opt.itemId) >= 0 : true);
          var dis = (remTotal <= 0 || vatDone || !canPay) ? "disabled" : "";
          var deltaTxt = "";
          if (isFermenting) {
            var remMs = Math.max(0, Number(slot.readyAt) - now);
            var cutMin = Math.max(1, Math.round((remMs * Number(opt.ratio || 0.25)) / 60000));
            deltaTxt = " (-" + cutMin + "p)";
          } else {
            var minH = Number(cfg.minBonusHours || 0.5);
            var maxH = Number(cfg.maxBonusHours || 6);
            var stepSpanH = qual.nextTarget ? Math.max(minH, (qual.nextTarget.remainingMs / 3600000)) : minH;
            var bonusH = Math.min(maxH, Math.max(minH, Math.round(stepSpanH * Number(opt.ratio || 0.25) * 10) / 10));
            deltaTxt = " (+" + bonusH + "h)";
          }
          return '<button type="button" class="hv-town-btn" style="font-size:11px;padding:4px 7px;" data-brew-boost-slot="' + idx + '" data-brew-boost-opt="' + this._esc(opt.id) + '" ' + dis + ">" + this._esc(opt.label + deltaTxt) + "</button>";
        }, this).join("");
        var subState = isFermenting
          ? ("Đang lên men (còn ~" + Math.max(1, Math.ceil((Number(slot.readyAt) - now) / 60000)) + "p)")
          : (this._esc(qual.label) + " (" + qual.ageH + "h)");
        return '<div class="hv-town-row" style="flex-direction:column;align-items:stretch;gap:6px;">' +
          '<div class="hv-town-row-left">' + this._icon(rec ? rec.outputId : "thanh-phong-me-tuu", "Trung", rec ? rec.name : "Vò") +
          '<div class="hv-town-row-info"><div><strong>Vò #' + (idx + 1) + " • " + this._esc(rec ? rec.name : slot.recipeId) + "</strong></div>" +
          '<div class="hv-town-sub">Hiện tại: <b>' + subState + "</b>" + (vatDone ? " • Đã thúc hôm nay" : "") + "</div></div></div>" +
          '<div class="hv-town-btn-row">' + btns + "</div></div>";
      }, this).join("");
      return head + '<div class="hv-town-list">' + rows + "</div>";
    },

    _renderDrinkPickerBody(st) {
      var bs = global.BREWING_SYSTEM;
      var bd = global.BREWING_DATA;
      if (!bs || !bd) return "";
      var itemId = this._pickerItemId || "";
      var item = bd.getItemById(itemId);
      var groups = bs.getBrewBatchGroups(st, itemId);
      if (!groups.length) return '<div class="hv-town-empty">Không còn bình rượu này trong Kho Đồ.</div>';
      var rows = groups.map(function (g) {
        var m = bd.getQualityMultipliers(g.t, g.p, g.d);
        var effDrunk = Number((m.drunkMult * (g.d ? 1.25 : 1)).toFixed(2));
        var warnHtml = g.d ? ' <span style="color:#f6b8a6;font-weight:600;">• ⚠ -5 Minh Tâm</span>' : "";
        return '<div class="hv-town-row">' +
          '<div class="hv-town-row-left">' + this._icon(itemId, item ? item.rarity : "Hạ", item ? item.name : itemId) +
          '<div class="hv-town-row-info"><div><strong>' + this._esc(g.label) + "</strong> <b>×" + g.count + "</b></div>" +
          '<div class="hv-town-sub">Hiệu lực ×' + m.buffMult + " • Thời lượng ×" + m.durationMult + " • Say ×" + effDrunk + warnHtml + "</div></div></div>" +
          '<button type="button" class="hv-town-btn is-primary" data-brew-drink-pick="' + this._esc(itemId) + '" data-brew-batch-key="' + this._esc(g.batchKey) + '">Uống 1</button></div>';
      }, this).join("");
      return '<div class="hv-town-sub">Chọn rõ phẩm cấp bình <strong>' + this._esc(item ? item.name : itemId) + '</strong> muốn uống (0 cộng Đan Độc):</div><div class="hv-town-list">' + rows + "</div>";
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
        : (this._mode === "quicktravel" ? "⚡ Vào Nhanh Phân Khu Trấn"
          : (this._mode === "boost" ? "🔥 Bếp Chưng Cất • Thúc Ủ Trường Niên"
            : (this._mode === "drinkpicker" ? "🍶 Chọn Phẩm Rượu Để Uống"
              : ("🍶 Hầm Rượu • Vò #" + (this._vatIdx + 1)))));
      var fb = this._feedback ? '<div class="hv-town-feedback">' + this._esc(this._feedback) + "</div>" : "";
      var body = this._mode === "professions" ? this._renderProfessionsBody(st)
        : (this._mode === "quicktravel" ? this._renderQuickTravelBody(st)
          : (this._mode === "boost" ? this._renderBoostBody(st)
            : (this._mode === "drinkpicker" ? this._renderDrinkPickerBody(st)
              : this._renderVatBody(st))));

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
