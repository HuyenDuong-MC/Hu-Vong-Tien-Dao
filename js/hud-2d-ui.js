/* HUD 2D — UI (Render thuần). Nhận view-model từ controller, không giữ state nghiệp vụ.
 * Một listener ủy quyền duy nhất trên root => đổi tab không rò listener; destroy() gỡ sạch. */
(function (global) {
  "use strict";
  var EMBEDDED_PANE_IDS = ["cultivate", "dongphu", "inventory", "market", "cloud", "log"];
  var ui = { root: null, els: {}, api: null, listeners: [], reparented: [], lastTab: null, lastSig: "", lastSlotTabSig: "", lastProfileSig: "", lastWeatherSig: "" };

  function esc(s) {
    if (global.HV_UTILS && typeof global.HV_UTILS.escHtml === "function") return global.HV_UTILS.escHtml(s);
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function listen(t, ev, fn, o) {
    t.addEventListener(ev, fn, o);
    ui.listeners.push([t, ev, fn, o]);
  }
  function pct(v, max) { return Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1) + "%"; }

  var UI_SPR = {
    avatar: "assets/ui/ink/hud-avatar-ink.png",
    banner: "assets/ui/ink/banner-crimson.png",
    compass: "assets/ui/ink/compass-ink.png",
    yinyang: "assets/ui/ink/yinyang-bagua.png",
    brushCircle: "assets/ui/ink/btn-brush-circle.png",
    bag: "assets/ui/ink/btn-bag.png",
    hpIco: "assets/ui/ink/icons/ic-flame-hp.png",
    mindIco: "assets/ui/ink/icons/ic-mind-seal.png",
    wStorm: "assets/ui/ink/icons/ic-weather-storm.png",
    wWind: "assets/ui/ink/icons/ic-weather-wind.png",
    wMoon: "assets/ui/ink/icons/ic-weather-bloodmoon.png",
    sword: "assets/ui/ink/icons/ic-skill-sword.png",
    skills: [
      "assets/ui/ink/icons/ic-skill-talisman.png",
      "assets/ui/ink/icons/ic-skill-dragon.png",
      "assets/ui/ink/icons/ic-skill-sword.png"
    ],
    items: [
      "assets/ui/icons/ic-pill.png",
      "assets/ui/icons/ic-gourd.png",
      "assets/ui/icons/ic-herb.png"
    ]
  };

  function weatherIconSrc(w, idx) {
    var s = String((w && (w.name || w.id)) || "").toLowerCase();
    if (/huyết|nguyệt|trăng|hắc|triều|đêm/.test(s)) return UI_SPR.wMoon;
    if (/gió|phong|sương|mù|lạnh/.test(s)) return UI_SPR.wWind;
    if (/mưa|bão|sấm|lôi|sét/.test(s)) return UI_SPR.wStorm;
    return [UI_SPR.wStorm, UI_SPR.wWind, UI_SPR.wMoon][idx % 3];
  }

  function slotIconSrc(s) {
    if (s.kind === "attack") return UI_SPR.sword;
    if (s.empty) return "";
    var txt = String((s.label || "") + " " + (s.id || "")).toLowerCase();
    if (s.kind === "skill") {
      if (/phù|bùa|ấn|chú/.test(txt)) return UI_SPR.skills[0];
      if (/long|rồng|quỷ|hồn|âm|ma|hỏa|lửa/.test(txt)) return UI_SPR.skills[1];
      if (/kiếm|đao|trảm|chém/.test(txt)) return UI_SPR.skills[2];
      return UI_SPR.skills[s.idx % 3];
    }
    if (/hồ lô|bình|rượu|tửu|nước/.test(txt)) return UI_SPR.items[1];
    if (/thảo|cỏ|lá|dược|linh chi/.test(txt)) return UI_SPR.items[2];
    if (/đan|hoàn|viên/.test(txt)) return UI_SPR.items[0];
    return UI_SPR.items[(s.idx - 4 + 3) % 3];
  }

  // Nửa trái hổ phách = Dị Hóa (mutTaint), nửa phải tím âm trầm = Quỷ Hóa (ghostTaint)
  function taintRingSvg(ghostPct, mutPct, cls) {
    var mFrac = Math.max(0, Math.min(100, mutPct)) / 100;
    var gFrac = Math.max(0, Math.min(100, ghostPct)) / 100;
    var halfLen = 89.54; // pi * 28.5
    var mDash = (mFrac * halfLen).toFixed(1);
    var gDash = (gFrac * halfLen).toFixed(1);
    return '<svg viewBox="0 0 64 64" class="' + cls + '" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="28.5" fill="none" stroke="rgba(203,198,186,0.22)" stroke-width="3.6"/>' +
      '<path class="hv-taint-arc-di" d="M32 3.5 A28.5 28.5 0 0 0 32 60.5" fill="none" stroke="var(--hv-di-hi, #cf9c46)" stroke-width="4.5" stroke-linecap="butt" stroke-dasharray="' + mDash + ' ' + halfLen + '"/>' +
      '<path class="hv-taint-arc-quy" d="M32 3.5 A28.5 28.5 0 0 1 32 60.5" fill="none" stroke="var(--hv-quy-hi, #9b74bd)" stroke-width="4.5" stroke-linecap="butt" stroke-dasharray="' + gDash + ' ' + halfLen + '"/>' +
      '<line x1="32" y1="0.8" x2="32" y2="5.6" stroke="rgba(0,0,0,0.72)" stroke-width="1.3"/>' +
      '<line x1="32" y1="58.4" x2="32" y2="63.2" stroke="rgba(0,0,0,0.72)" stroke-width="1.3"/>' +
      "</svg>";
  }

  function fsIconSvg(isFs) {
    if (isFs) {
      return '<svg viewBox="0 0 24 24" class="hv-fs-svg" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" class="hv-fs-svg" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function mount(host, api) {
    destroy();
    ui.api = api;
    var root = document.createElement("div");
    root.className = "hv-hud2d";
    root.innerHTML =
      '<div class="hv-hud-tl">' +
        '<div class="hv-hud-avatar" aria-hidden="true"><img src="' + UI_SPR.avatar + '" class="hv-ava-img" alt="" draggable="false"></div>' +
        '<div class="hv-hud-vitals">' +
          '<div class="hv-hud-banner">' +
            '<span class="hv-hud-name" data-el="name"></span>' +
          "</div>" +
          '<div class="hv-hud-bars">' +
            '<div class="hv-hud-bar-row"><img src="' + UI_SPR.hpIco + '" class="hv-bar-ico" alt="" draggable="false"><div class="hv-hud-bar is-hp"><i data-el="hp"></i><span data-el="hpTxt"></span></div></div>' +
            '<div class="hv-hud-bar-row"><img src="' + UI_SPR.mindIco + '" class="hv-bar-ico" alt="" draggable="false"><div class="hv-hud-bar is-mind"><i data-el="mind"></i><span data-el="mindTxt"></span></div></div>' +
          "</div>" +
          '<div class="hv-hud-wicons" data-el="weather"></div>' +
        "</div>" +
        '<button type="button" class="hv-hud-compass-btn" data-act="map" aria-label="Mở bản đồ" title="Mở bản đồ khu vực">' +
          '<img src="' + UI_SPR.compass + '" class="hv-compass-img" data-el="compass" alt="" draggable="false">' +
        "</button>" +
      "</div>" +
      '<div class="hv-hud-coord-pill" data-el="coordPill" title="Tọa độ Vòng Ngoài">[0, 0] • Hành Trấn Biên Giới</div>' +
      '<button type="button" class="hv-hud-fs-btn" data-act="fullscreen" data-el="mapFsBtn" aria-label="Toàn màn hình" aria-pressed="false" title="Toàn màn hình">' + fsIconSvg(false) + "</button>" +
      '<div class="hv-hud-bl">' +
        '<div class="hv-hud-yy" data-el="yy" title="Dị Hóa / Quỷ Hóa">' +
          '<img src="' + UI_SPR.yinyang + '" class="hv-yy-img" alt="" draggable="false">' +
          '<span class="hv-yy-ring" data-el="yyArc">' + taintRingSvg(0, 0, "hv-yy-svg") + "</span>" +
        "</div>" +
        '<div class="hv-hud-decay">' +
          '<div class="hv-hud-decay-bar"><i data-el="decayFill"></i><span data-el="decayTxt">Suy Tàn 0%</span></div>' +
        "</div>" +
      "</div>" +
      '<div class="hv-hud-br">' +
        '<div class="hv-hud-slots" data-el="slots"></div>' +
        '<button type="button" class="hv-hud-menu hv-hud-bag" data-act="toggle" aria-label="Mở Giao Diện Tổng">' +
          '<img src="' + UI_SPR.bag + '" class="hv-bag-img" alt="" draggable="false">' +
          '<span class="hv-hud-bag-dot" data-el="bagDot" hidden></span>' +
        "</button>" +
      "</div>" +
      '<div class="hv-compass-overlay" data-el="compassModal" hidden></div>' +
      '<div class="hv-hud-overlay" data-el="overlay" hidden>' +
        '<div class="hv-hub-frame">' +
          '<div class="hv-hub-head">' +
            '<span class="hv-hub-head-title" data-el="hubBanner"><span class="hv-hub-title-text" data-el="hubTitle">HỒ SƠ ĐẠO HỮU</span></span>' +
            '<div class="hv-hub-head-actions">' +
              '<button type="button" class="hv-hub-fs-btn" data-act="fullscreen" data-el="hubFsBtn" aria-label="Toàn màn hình" aria-pressed="false" title="Toàn màn hình">' + fsIconSvg(false) + "</button>" +
              '<button type="button" class="hv-hud-close" data-act="close" aria-label="Đóng về bản đồ">✕</button>' +
            "</div>" +
          "</div>" +
          '<div class="hv-hub-shell">' +
            '<nav class="hv-hub-rail" role="tablist" data-el="tabs"></nav>' +
            '<div class="hv-hub-main">' +
              '<div class="hv-hub-nguyenanh-slot" data-el="nguyenAnhSlot" hidden></div>' +
              '<div class="hv-hud-body" data-el="body">' +
                '<div class="hv-hud-body-main" data-el="bodyMain"></div>' +
                '<div class="hv-hub-status-addons" data-el="statusAddons" hidden></div>' +
              '</div>' +
              '<div class="hv-hub-embedded-panes" data-el="embedded" hidden></div>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";
    host.appendChild(root);
    ui.root = root;
    ui.els = {};
    root.querySelectorAll("[data-el]").forEach(function (el) { ui.els[el.dataset.el] = el; });
    reparentEmbeddedPanes();
    listen(root, "click", onClick);
    listen(root, "change", onChange);
    listen(root, "pointerdown", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(".hv-hud-compass-btn, .hv-hud-fs-btn, .hv-hud-wico.is-loi-btn, .hv-compass-overlay") : null;
      if (btn && ui.root && ui.root.contains(btn)) ev.stopPropagation();
    });
    // Preload Hub backgrounds để mở Hub Tổng không bị trễ trên mạng 4G
    if (typeof Image !== "undefined") {
      ["assets/ui/hub-alcove.png", "assets/ui/hub-scroll-card.png", "assets/ui/slot-item.png"].forEach(function (src) {
        var im = new Image(); im.src = src;
      });
    }
    ui.lastTab = null;
    ui.lastSig = "";
    ui.lastSlotTabSig = "";
    ui.lastProfileSig = "";
    ui.lastWeatherSig = null;
    ui.lastGardenSig = "";
    ui.lastCompassSig = "";
    return root;
  }

  function onClick(ev) {
    var t = ev.target.closest && ev.target.closest("[data-act]");
    if (!t || !ui.root.contains(t) || !ui.api) return;
    var act = t.dataset.act;
    if (act === "map") {
      ev.stopPropagation();
      if (ui.api.onToggleMap) ui.api.onToggleMap();
    }
    else if (act === "compass-close") {
      ev.stopPropagation();
      if (ui.api.onCloseCompass) ui.api.onCloseCompass();
    }
    else if (act === "compass-travel") {
      ev.stopPropagation();
      if (ui.api.onCompassTravel) ui.api.onCompassTravel(Number(t.dataset.cx), Number(t.dataset.cy));
    }
    else if (act === "open-zone-list") {
      ev.stopPropagation();
      if (ui.api.onOpenZoneList) ui.api.onOpenZoneList();
    }
    else if (act === "fullscreen") {
      ev.stopPropagation();
      if (ui.api.onToggleFullscreen) ui.api.onToggleFullscreen();
    }
    else if (act === "open-loi-minigame") {
      ev.stopPropagation();
      if (ui.api.onOpenLoiMinigame) ui.api.onOpenLoiMinigame();
    }
    else if (act === "slot") ui.api.onUseSlot(Number(t.dataset.idx));
    else if (act === "tab") ui.api.onTab(t.dataset.tab);
    else if (act === "toggle") ui.api.onToggleOverlay();
    else if (act === "close") ui.api.onCloseOverlay();
    else if (act === "clear-slot" && ui.api.onAssign) ui.api.onAssign(Number(t.dataset.idx), null);
    else if (act === "autofill" && ui.api.onAutofill) ui.api.onAutofill();
    else if (act === "jump-tab" && ui.api.onJumpTab) ui.api.onJumpTab(t.dataset.tab);
    else if (act === "profile-breakthrough" && ui.api.onProfileBreakthrough) {
      if (!t.disabled) ui.api.onProfileBreakthrough();
    }
    else if (act === "profile-add-attr" && ui.api.onProfileAddAttr) {
      if (!t.disabled) ui.api.onProfileAddAttr(t.dataset.attr, Number(t.dataset.delta || 1));
    }
    else if (act === "ld-seed" && ui.api.onLdSelectSeed) ui.api.onLdSelectSeed(t.dataset.seed);
    else if (act === "ld-unlock" && ui.api.onLdUnlock) ui.api.onLdUnlock(Number(t.dataset.idx));
    else if (act === "ld-plant" && ui.api.onLdPlant) ui.api.onLdPlant(Number(t.dataset.idx), t.dataset.seed);
    else if (act === "ld-water" && ui.api.onLdWater) ui.api.onLdWater(Number(t.dataset.idx));
    else if (act === "ld-purify" && ui.api.onLdPurify) ui.api.onLdPurify(Number(t.dataset.idx));
    else if (act === "ld-harvest" && ui.api.onLdHarvest) ui.api.onLdHarvest(Number(t.dataset.idx));
  }

  function onChange(ev) {
    var t = ev.target;
    if (!t || !ui.root.contains(t) || !ui.api) return;
    if (t.dataset && t.dataset.act === "assign" && ui.api.onAssign) {
      ui.api.onAssign(Number(t.dataset.idx), t.value || null);
    }
  }

  function renderSlots(v) {
    var sig = v.slots.map(function (s) { return s.label + "|" + s.qty + "|" + s.disabled + "|" + s.reason; }).join(";");
    if (sig !== ui.lastSig) {
      ui.lastSig = sig;
      ui.els.slots.innerHTML = v.slots.map(function (s) {
        var subReason = !s.empty && s.disabled && s.reason ? '<span class="hv-slot-reason">' + esc(s.reason) + "</span>" : "";
        var icoSrc = slotIconSrc(s);
        var icoHtml = icoSrc
          ? '<img src="' + icoSrc + '" class="hv-slot-ico' + (s.kind === "attack" ? " is-atk-ico" : "") + '" alt="" draggable="false">'
          : (s.kind === "skill" ? '<span class="hv-slot-empty-ico" aria-hidden="true">✦</span>' : "");
        var displayName = s.kind === "attack" ? "Đánh" : (s.empty ? "" : s.label);
        var keyHtml = s.kind === "skill" ? '<span class="hv-slot-key">' + s.key + "</span>" : "";
        return '<button type="button" class="hv-slot is-' + s.kind + " is-pos-" + s.idx + (s.empty ? " is-empty" : "") + (s.disabled && !s.empty ? " is-locked" : "") +
          '" data-act="slot" data-idx="' + s.idx + '" ' + (s.disabled ? "disabled" : "") + (s.reason ? ' title="' + esc(s.reason) + '"' : "") + ">" +
          keyHtml +
          icoHtml +
          (displayName ? '<span class="hv-slot-name">' + esc(displayName) + "</span>" : "") +
          subReason +
          (s.qty != null ? '<span class="hv-slot-qty">×' + s.qty + "</span>" : "") +
          '<span class="hv-slot-cd"></span></button>';
      }).join("");
    }
    var btns = ui.els.slots.children;
    for (var i = 0; i < btns.length; i++) {
      var cd = btns[i].lastChild;
      if (cd) cd.style.transform = "scaleY(" + v.slots[i].cdRatio.toFixed(3) + ")";
    }
  }

  function renderTop(v) {
    var s = v.snap;
    if (!s) return;
    ui.els.name.textContent = s.charName || "Đạo Hữu";
    ui.els.hp.style.width = pct(s.hp, s.maxHp);
    ui.els.hpTxt.textContent = Math.ceil(s.hp) + "/" + Math.ceil(s.maxHp);
    ui.els.mind.style.width = pct(s.mind, 100);
    if (ui.els.mindTxt) ui.els.mindTxt.textContent = "Minh Tâm " + Math.floor(s.mind) + "%";
    ui.els.compass.style.transform = "rotate(" + s.compassDeg.toFixed(0) + "deg)";

    var wList = Array.isArray(s.weatherList) ? s.weatherList.slice(0, 3) : [];
    var loiOffer = Boolean(v.loiOffer);
    var loiCd = Math.max(0, Number(v.loiCooldown || 0));
    var wSig = wList.map(function (w) { return w ? ((w.rawId || w.id || "") + ":" + (w.name || "") + ":" + (w.turnsLeft || 0)) : ""; }).join("|") + "|loi:" + (loiOffer ? "1" : "0") + ":" + loiCd;
    if (wSig !== ui.lastWeatherSig) {
      ui.lastWeatherSig = wSig;
      var wSlots = [
        { key: "storm", src: UI_SPR.wStorm, match: /loi-vu|mưa|bão|sấm|lôi|sét/, idleTitle: "Lôi Vũ (chưa kích hoạt)" },
        { key: "wind", src: UI_SPR.wWind, match: /suong-xam|am-tram|gió|phong|sương|mù|lạnh|âm|ẩm/, idleTitle: "Sương / Gió (chưa kích hoạt)" },
        { key: "moon", src: UI_SPR.wMoon, match: /huyet-vu|hu-khong|huyết|nguyệt|trăng|hắc|triều|đêm|hư không/, idleTitle: "Huyết Vụ / Hư Không (chưa kích hoạt)" }
      ];
      var iconsHtml = wSlots.map(function (slot) {
        var hit = wList.find(function (w) {
          var txt = String((w && ((w.rawId || "") + " " + (w.id || "") + " " + (w.name || ""))) || "").toLowerCase();
          return slot.match.test(txt);
        });
        if (hit) {
          var turns = hit.turnsLeft ? " (" + hit.turnsLeft + " lượt)" : "";
          var wLabel = (hit.name || hit.id || "Thời tiết") + turns;
          if (slot.key === "storm" && loiOffer) {
            var btnTitle = loiCd > 0 ? wLabel + " — Hứng Lôi Dịch hồi chiêu " + loiCd + " lượt" : wLabel + " — Chạm mở Hứng Lôi Dịch";
            return '<button type="button" class="hv-hud-wico is-on is-loi-btn" data-act="open-loi-minigame" aria-label="' + esc(btnTitle) + '" title="' + esc(btnTitle) + '"><img src="' + slot.src + '" alt="" draggable="false"></button>';
          }
          return '<span class="hv-hud-wico is-on" title="' + esc(wLabel) + '"><img src="' + slot.src + '" alt="" draggable="false"></span>';
        }
        return '<span class="hv-hud-wico is-idle" title="' + esc(slot.idleTitle) + '"><img src="' + slot.src + '" alt="" draggable="false"></span>';
      }).join("");
      ui.els.weather.innerHTML = iconsHtml;
    }

    var gt = Math.floor(s.ghostTaint || 0);
    var mt = Math.floor(s.mutTaint || 0);
    if (ui.els.yy) {
      var yyTitle = "Dị Hóa " + mt + "% · Quỷ Hóa " + gt + "%";
      if (ui.els.yy.title !== yyTitle) {
        ui.els.yy.title = yyTitle;
        if (ui.els.yyArc) ui.els.yyArc.innerHTML = taintRingSvg(gt, mt, "hv-yy-svg");
      }
    }
    if (ui.els.decayFill) ui.els.decayFill.style.width = pct(s.decayRatio || 0, 1);
    if (ui.els.decayTxt) ui.els.decayTxt.textContent = "Suy Tàn " + Math.round((s.decayRatio || 0) * 100) + "%";
    var fsState = Boolean(v.isFullscreen);
    var fsShow = v.fsSupported !== false;
    var fsPressed = String(fsState);
    if (ui.els.mapFsBtn) {
      ui.els.mapFsBtn.hidden = !fsShow;
      if (ui.els.mapFsBtn.getAttribute("aria-pressed") !== fsPressed) {
        ui.els.mapFsBtn.innerHTML = fsIconSvg(fsState);
        ui.els.mapFsBtn.setAttribute("aria-pressed", fsPressed);
      }
    }
    if (ui.els.hubFsBtn) {
      ui.els.hubFsBtn.hidden = !fsShow;
      if (ui.els.hubFsBtn.getAttribute("aria-pressed") !== fsPressed) {
        ui.els.hubFsBtn.innerHTML = fsIconSvg(fsState);
        ui.els.hubFsBtn.setAttribute("aria-pressed", fsPressed);
      }
    }

    if (ui.els.coordPill) {
      var oc = s.outerCoord || { cx: 0, cy: 0 };
      var coordTxt = "[" + oc.cx + ", " + oc.cy + "]" + (s.zoneName ? " • " + s.zoneName : "");
      if (ui.els.coordPill.textContent !== coordTxt) ui.els.coordPill.textContent = coordTxt;
    }

    if (ui.els.bagDot) {
      var showBagDot = Boolean((v.hubMeta && v.hubMeta.hasBadge) || (v.linhDien && v.linhDien.hasBadge));
      ui.els.bagDot.hidden = !showBagDot;
    }

    ui.root.classList.toggle("is-tainted", s.ghostTaint >= 50 || s.mutTaint >= 50);
    ui.root.style.setProperty("--hud-decay", String(s.decayRatio));
  }

  function marksHtml(v) {
    var loiHtml = v.loiOffer
      ? '<div class="hv-loi-offer-row"><button type="button" class="hv-loi-offer-btn" data-act="open-loi-minigame">' +
        (v.loiCooldown > 0 ? "Hứng Lôi Dịch (Chờ " + Math.floor(v.loiCooldown) + " lượt)" : "Hứng Lôi Dịch — Đón Thiên Lôi") +
        "</button></div>"
      : "";
    if (!v.marks.length) {
      return loiHtml || '<div class="hv-hud-empty">Chưa có dấu ấn tức thì.</div>';
    }
    return '<ul class="hv-hud-marks">' + v.marks.map(function (m) {
      return '<li class="is-' + esc(m.tone) + '" style="opacity:' + m.reveal.toFixed(2) + '">' + esc(m.label) + "</li>";
    }).join("") + "</ul>" + loiHtml;
  }

  function hubRailHtml(v) {
    var list = Array.isArray(v.hubTabs) ? v.hubTabs : [];
    var g1 = list.filter(function (t) { return t.group === 1; });
    var g2 = list.filter(function (t) { return t.group !== 1; });
    var renderBtn = function (t) {
      var isHub = t.kind === "hub";
      var active = isHub && t.id === v.tab;
      var act = isHub ? "tab" : "jump-tab";
      var target = isHub ? t.id : (t.target || t.id);
      var icoHtml = t.iconImg
        ? '<img src="' + esc(t.iconImg) + '" class="hv-hub-tab-img" alt="" draggable="false">'
        : '<span class="hv-hub-tab-ico">' + esc(t.ico || "•") + "</span>";
      var hasGardenDot = t.id === "garden" && v.linhDien && v.linhDien.hasBadge;
      var hasProfileDot = t.id === "profile" && v.hubMeta && v.hubMeta.hasBadge;
      var hasDot = Boolean(hasGardenDot || hasProfileDot);
      var dotLabel = hasProfileDot ? "Có điểm cộng hoặc đủ điều kiện Đột Phá" : "Có ô sẵn sàng";
      return '<button type="button" role="tab" class="hv-hub-tab' + (active ? " is-active" : "") +
        '" aria-selected="' + active + '" data-act="' + act + '" data-tab="' + esc(target) + '">' +
        icoHtml +
        '<span class="hv-hub-tab-lbl">' + esc(t.label) + "</span>" +
        (hasDot ? '<span class="hv-hub-dot' + (hasProfileDot ? " is-profile" : "") + '" aria-label="' + esc(dotLabel) + '"></span>' : "") + "</button>";
    };
    return g1.map(renderBtn).join("") +
      (g2.length ? '<div class="hv-hub-sep" aria-hidden="true"></div>' + g2.map(renderBtn).join("") : "");
  }

  function hubProfileHtml(v) {
    var s = v.snap || {};
    var m = v.hubMeta || { realmName: "Phàm Thai", xp: 0, xpReq: 45, statsLeft: [], statsRight: [], equipped6: [] };
    var bt = m.breakthrough || {
      xp: Math.floor(m.xp || 0),
      xpReq: Math.max(1, Math.ceil(m.xpReq || 50)),
      xpPct: Math.max(0, Math.min(100, Math.round(((m.xp || 0) / Math.max(1, m.xpReq || 50)) * 100))),
      canBreak: false,
      reason: "Chưa đủ Tu Vi để đột phá"
    };
    var freePts = Math.max(0, Math.floor(Number(m.freeAttrPoints || 0)));
    var allocAttrs = Array.isArray(m.allocAttrs) ? m.allocAttrs : [];
    var derivedSummary = Array.isArray(m.derivedSummary) ? m.derivedSummary : [];
    var secInfo = m.secondaryInfo || {
      rootText: "Chưa khai linh căn",
      traitText: "Chưa có",
      manualsText: "Chưa trang bị",
      injuryText: "Tạng phủ ổn định • Đan độc: 0%"
    };
    var leftEq = (m.equipped6 || []).filter(function (e) { return e.side === "left"; });
    var rightEq = (m.equipped6 || []).filter(function (e) { return e.side === "right"; });
    var eqSlotHtml = function (e) {
      var ico = e.iconImg
        ? '<img src="' + esc(e.iconImg) + '" class="hv-hub-eq-img" alt="" draggable="false">'
        : '<span class="hv-hub-eq-ico">' + esc(e.ico || "") + "</span>";
      return '<div class="hv-hub-eq' + (e.filled ? " is-filled" : " is-empty") + '" title="' + esc(e.fullTitle || e.label) + '">' +
        ico +
        '<span class="hv-hub-eq-lbl">' + esc(e.label) + "</span></div>";
    };
    var quick6 = [0, 1, 2, 4, 5, 6].map(function (idx) {
      var sl = v.slots[idx];
      if (!sl) return "";
      var qIco = slotIconSrc(sl);
      var qKeyHtml = sl.kind === "skill" ? '<span class="hv-hub-qkey">' + sl.key + "</span>" : '<span class="hv-hub-qkey">•</span>';
      return '<button type="button" class="hv-hub-qslot is-' + sl.kind + (sl.empty ? " is-empty" : "") +
        '" data-act="tab" data-tab="slots" title="Chỉnh ô ' + sl.key + '">' +
        qKeyHtml +
        (qIco ? '<img src="' + qIco + '" class="hv-hub-qico" alt="" draggable="false">' : "") +
        '<span class="hv-hub-qname">' + esc(sl.label || "Trống") + "</span></button>";
    }).join("");

    var gt = Math.floor(s.ghostTaint || 0);
    var mt = Math.floor(s.mutTaint || 0);
    var decayPct = Math.round((s.decayRatio || 0) * 100);
    var titleTag = v.titleId ? '<span class="hv-hub-titletag">[' + esc(v.titleId) + "]</span> " : "";
    var originLabel = (global.PROFESSION_SYSTEM && typeof global.PROFESSION_SYSTEM.getOriginLabel === "function" && typeof gameState !== "undefined")
      ? global.PROFESSION_SYSTEM.getOriginLabel(gameState)
      : "Tán Tu";

    var derivedHtml = derivedSummary.map(function (d) {
      return '<span class="hv-prof-chip"><span>' + esc(d.label) + '</span><b>' + esc(d.val) + "</b></span>";
    }).join("");

    var allocRowsHtml = allocAttrs.map(function (row) {
      var bonusHtml = row.bonus > 0 ? ' <small class="hv-prof-bonus">(+' + row.bonus + ")</small>" : "";
      var btn5Html = freePts >= 5
        ? '<button type="button" class="hv-prof-add-btn is-five" data-act="profile-add-attr" data-attr="' + esc(row.key) + '" data-delta="5"' +
          (row.canAdd5 ? "" : " disabled") + ' aria-label="Cộng 5 điểm ' + esc(row.label) + '">+5</button>'
        : "";
      return '<div class="hv-prof-attr-row" data-attr-row="' + esc(row.key) + '">' +
        '<span class="hv-prof-attr-name">' + esc(row.label) + "</span>" +
        '<strong class="hv-prof-attr-val" data-attr-val="' + esc(row.key) + '">' + row.val + bonusHtml + "</strong>" +
        '<div class="hv-prof-attr-btns">' +
          '<button type="button" class="hv-prof-add-btn" data-act="profile-add-attr" data-attr="' + esc(row.key) + '" data-delta="1"' +
          (row.canAdd1 ? "" : " disabled") + ' aria-label="Cộng 1 điểm ' + esc(row.label) + '">+</button>' +
          btn5Html +
        "</div>" +
      "</div>";
    }).join("");

    return '<div class="hv-prof-wrap">' +
      '<div class="hv-prof-primary">' +
        '<section class="hv-prof-card hv-prof-realm-card" aria-label="Cảnh giới và Đột phá">' +
          '<div class="hv-prof-head-row">' +
            '<div class="hv-prof-head-info">' +
              '<h4 class="hv-prof-charname">' + titleTag + esc(s.charName || "Đạo Hữu") + "</h4>" +
              '<div class="hv-prof-realm-name" data-el="profileRealm">' + esc(m.realmName) + ' <span class="hv-prof-origin">• ' + esc(originLabel) + "</span></div>" +
            "</div>" +
          "</div>" +
          '<div class="hv-prof-xp-block">' +
            '<div class="hv-prof-xp-meta"><span>Tiến độ Tu Vi</span><strong data-el="profileXpText">' + bt.xp + " / " + bt.xpReq + " (" + bt.xpPct + "%)</strong></div>" +
            '<div class="hv-prof-xp-track" role="progressbar" aria-valuenow="' + bt.xpPct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + bt.xpPct + '%"></i></div>' +
          "</div>" +
          '<div class="hv-prof-bt-row">' +
            '<button type="button" class="hv-prof-bt-btn' + (bt.canBreak ? " is-ready" : " is-locked") + '" data-act="profile-breakthrough" data-el="profileBreakthroughBtn"' +
              (bt.canBreak ? "" : " disabled") + '>Đột Phá</button>' +
            '<div class="hv-prof-bt-reason' + (bt.canBreak ? " is-ready" : "") + '" data-el="profileBreakthroughReason">' + esc(bt.reason) + "</div>" +
          "</div>" +
        "</section>" +
        '<section class="hv-prof-card hv-prof-stats-card" aria-label="Chỉ số và cộng điểm">' +
          '<div class="hv-prof-stats-head">' +
            '<span class="hv-prof-sec-title">Chỉ Số &amp; Cộng Điểm</span>' +
            '<span class="hv-prof-free-pts' + (freePts > 0 ? " has-points" : "") + '" data-el="profileFreePts">Điểm chưa cộng: <strong>' + freePts + "</strong></span>" +
          "</div>" +
          (derivedHtml ? '<div class="hv-prof-derived-strip" data-el="profileDerived">' + derivedHtml + "</div>" : "") +
          '<div class="hv-prof-attr-grid">' + allocRowsHtml + "</div>" +
        "</section>" +
      "</div>" +
      '<div class="hv-prof-secondary">' +
        '<section class="hv-prof-card hv-prof-info-card" aria-label="Thông tin phụ">' +
          '<div class="hv-prof-sec-title">Căn Cơ · Công Pháp · Thương Tích</div>' +
          '<div class="hv-prof-ro-list">' +
            '<div class="hv-prof-ro-item"><span>Linh Căn</span><strong>' + esc(secInfo.rootText) + "</strong></div>" +
            '<div class="hv-prof-ro-item"><span>Tính Trạng</span><strong>' + esc(secInfo.traitText) + "</strong></div>" +
            '<div class="hv-prof-ro-item"><span>Công Pháp</span><strong>' + esc(secInfo.manualsText) + "</strong></div>" +
            '<div class="hv-prof-ro-item"><span>Thương Tích &amp; Đan Độc</span><strong>' + esc(secInfo.injuryText) + "</strong></div>" +
            '<div class="hv-prof-ro-item"><span>Minh Tâm / Suy Tàn</span><strong>' + Math.floor(s.mind || 0) + "% • Suy Tàn " + decayPct + "%</strong></div>" +
          "</div>" +
        "</section>" +
        '<div class="hv-prof-extras">' +
          '<div class="hv-hub-charcol">' +
            '<div class="hv-hub-eqcol">' + leftEq.map(eqSlotHtml).join("") + "</div>" +
            '<div class="hv-hub-arch-wrap">' +
              '<div class="hv-hub-arch"><img src="assets/sprites/player/idle.png" class="hv-hub-char-img" alt="" draggable="false"></div>' +
              '<div class="hv-hub-arch-cap">' + esc(m.realmName) + "</div>" +
            "</div>" +
            '<div class="hv-hub-eqcol">' + rightEq.map(eqSlotHtml).join("") + "</div>" +
          "</div>" +
          '<div class="hv-hub-sidecol">' +
            '<div class="hv-hub-bagua">' +
              '<div class="hv-hub-bagua-ring"><img src="' + UI_SPR.yinyang + '" class="hv-yy-img" alt="" draggable="false">' + taintRingSvg(gt, mt, "hv-bagua-svg") + "</div>" +
              '<div class="hv-hub-bagua-lbl"><span>Dị Hóa <b class="is-di">' + mt + '%</b></span><span>Quỷ Hóa <b class="is-quy">' + gt + "%</b></span></div>" +
            "</div>" +
            '<div class="hv-hub-qbox">' +
              '<div class="hv-hub-qhead"><span>Ô Nhanh (6)</span><button type="button" class="hv-hub-qedit" data-act="tab" data-tab="slots">Gán</button></div>' +
              '<div class="hv-hub-qgrid">' + quick6 + "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +
    "</div>";
  }

  function hubLinhDienHtml(v) {
    var ld = v.linhDien;
    if (!ld) return '<div class="hv-hud-empty">Linh Điền chưa sẵn sàng.</div>';
    var seedBar = ld.seeds.map(function (sd) {
      return '<button type="button" class="hv-ld-seed' + (sd.selected ? " is-sel" : "") + (sd.count <= 0 ? " is-zero" : "") +
        '" data-act="ld-seed" data-seed="' + esc(sd.id) + '" title="' + esc(sd.name) + ' (' + esc(sd.tierLabel) + ' · ' + esc(sd.durationText) + ')">' +
        '<img src="' + esc(sd.icon) + '" class="hv-ld-seed-ico" alt="" draggable="false">' +
        '<span class="hv-ld-seed-name">' + esc(sd.name) + "</span>" +
        '<span class="hv-ld-seed-cnt">×' + sd.count + "</span></button>";
    }).join("");
    var selSeed = ld.seeds.find(function (x) { return x.selected; }) || ld.seeds[0];
    var plotCards = ld.plots.map(function (p) {
      var actHtml = "";
      if (!p.unlocked) {
        actHtml = '<button type="button" class="hv-ld-btn is-unlock" data-act="ld-unlock" data-idx="' + p.idx + '">Mở (' + p.unlockCost + " LT)</button>";
      } else if (p.state === "empty") {
        var canPlant = selSeed && selSeed.count > 0;
        actHtml = '<button type="button" class="hv-ld-btn is-plant" data-act="ld-plant" data-idx="' + p.idx + '" data-seed="' + esc(selSeed ? selSeed.id : "") + '"' +
          (canPlant ? "" : " disabled") + ">Gieo</button>";
      } else if (p.state === "growing") {
        actHtml = '<button type="button" class="hv-ld-btn is-water" data-act="ld-water" data-idx="' + p.idx + '"' +
          (p.isWet ? " disabled" : "") + ">" + (p.isWet ? "Đang Ẩm" : "Tưới (" + ld.waterCost + " LT)") + "</button>";
      } else if (p.state === "ready") {
        actHtml = '<button type="button" class="hv-ld-btn is-harvest" data-act="ld-harvest" data-idx="' + p.idx + '">Thu Hoạch</button>';
      } else if (p.state === "mutated") {
        actHtml = '<button type="button" class="hv-ld-btn is-purify" data-act="ld-purify" data-idx="' + p.idx + '"' +
          (ld.purifyCount > 0 ? "" : " disabled") + '>Tẩy (1 TMT)</button>' +
          '<button type="button" class="hv-ld-btn is-mut" data-act="ld-harvest" data-idx="' + p.idx + '">Thu Dị Biến</button>';
      } else if (p.state === "withered") {
        actHtml = '<button type="button" class="hv-ld-btn is-clean" data-act="ld-harvest" data-idx="' + p.idx + '">Dọn Ô</button>';
      }
      var metaLine = p.state === "growing"
        ? '<div class="hv-ld-pbar"><i style="width:' + p.pct + '%"></i><span>' + p.pct + "% · " + esc(p.remText) + "</span></div>"
        : '<div class="hv-ld-state is-' + esc(p.unlocked ? p.state : "locked") + '">' + esc(p.seedName ? p.seedName + " · " + p.stateLabel : p.stateLabel) + "</div>";
      return '<div class="hv-ld-plot hv-ld-card is-' + esc(p.unlocked ? p.state : "locked") + (p.isWet ? " is-wet" : "") + '">' +
        '<div class="hv-ld-stage">' +
          '<span class="hv-ld-idx">#' + (p.idx + 1) + "</span>" +
          '<img src="' + esc(p.plotImg) + '" class="hv-ld-base" alt="" draggable="false">' +
          (p.plantImg ? '<img src="' + esc(p.plantImg) + '" class="hv-ld-plant" alt="" draggable="false">' : "") +
        "</div>" +
        metaLine +
        '<div class="hv-ld-actions">' + actHtml + "</div>" +
      "</div>";
    }).join("");

    return '<div class="hv-ld-wrap">' +
      '<div class="hv-ld-top">' +
        '<div class="hv-ld-res"><span>💠 Linh Thạch: <b>' + ld.linhThach + '</b></span><span>🧪 Trấn Ma Thủy: <b>' + ld.purifyCount + "</b></span></div>" +
        (ld.notice ? '<div class="hv-ld-notice">' + esc(ld.notice) + "</div>" : "") +
      "</div>" +
      '<div class="hv-ld-seedbar">' + seedBar + "</div>" +
      '<div class="hv-ld-grid">' + plotCards + "</div>" +
    "</div>";
  }

  function bodyHtml(v) {
    var s = v.snap || {};
    if (v.tab === "profile") return hubProfileHtml(v);
    if (v.tab === "garden") return hubLinhDienHtml(v);
    if (v.tab === "status") {
      var cards = [
        { k: "Sinh Lực", v: Math.ceil(s.hp || 0) + "/" + Math.ceil(s.maxHp || 0), tone: "is-red" },
        { k: "Minh Tâm", v: Math.floor(s.mind || 0) + "%", tone: "is-jade" },
        { k: "Quỷ Hóa", v: Math.floor(s.ghostTaint || 0) + "%", tone: "is-quy" },
        { k: "Dị Hóa", v: Math.floor(s.mutTaint || 0) + "%", tone: "is-di" },
        { k: "Hắc Triều / Suy Tàn", v: Math.round((s.decayRatio || 0) * 100) + "%", tone: "is-muted" }
      ];
      return '<div class="hv-hud-sec hv-status-wrap">' +
        '<div class="hv-status-grid">' +
          cards.map(function (c) {
            return '<div class="hv-status-card ' + c.tone + '"><span class="hv-status-k">' + c.k + '</span><strong class="hv-status-v">' + c.v + "</strong></div>";
          }).join("") +
        "</div>" +
        '<div class="hv-status-marks-card"><h5>Dấu Ấn Tức Thời</h5><div data-el="marks">' + marksHtml(v) + "</div></div>" +
      "</div>";
    }
    var rows = v.slots.map(function (x) {
      if (x.kind === "attack") {
        return '<li class="hv-hud-slotrow"><b>[' + x.key + ']</b> <span>Đánh Thường (cố định)</span></li>';
      }
      var opts = x.kind === "skill" ? (v.skillOptions || []) : (v.consumableOptions || []);
      var curId = x.id || "";
      var hasCur = !curId || opts.some(function (o) { return o.id === curId; });
      var optHtml = '<option value="">— Trống —</option>' +
        (!hasCur ? '<option value="' + esc(curId) + '" selected>' + esc(x.label || curId) + " (×0)</option>" : "") +
        opts.map(function (o) {
          return '<option value="' + esc(o.id) + '"' + (o.id === curId ? " selected" : "") + ">" + esc(o.name) + " (×" + o.count + ")</option>";
        }).join("");
      var roleTag = x.kind === "skill" ? "Skill" : "Đan";
      return '<li class="hv-hud-slotrow"><b>[' + x.key + '] ' + roleTag + '</b>' +
        '<select class="hv-hud-select" data-act="assign" data-idx="' + x.idx + '">' + optHtml + "</select>" +
        '<button type="button" class="hv-hud-clear" data-act="clear-slot" data-idx="' + x.idx + '"' + (!curId ? " disabled" : "") + ' aria-label="Gỡ ô">✕</button></li>';
    }).join("");
    return '<div class="hv-hud-sec"><div class="hv-hud-slothead"><span>Gán 7 Ô Nhanh</span>' +
      '<button type="button" class="hv-hud-autofill" data-act="autofill">✦ Gợi ý tự điền ô trống</button></div>' +
      '<ul class="hv-hud-slotlist">' + rows + "</ul></div>";
  }

  function reparentEmbeddedPanes() {
    if (typeof document === "undefined" || !ui.els.embedded) return;
    ui.reparented = [];
    EMBEDDED_PANE_IDS.forEach(function (id) {
      var node = document.getElementById("pane-" + id);
      if (!node || !node.parentNode) return;
      ui.reparented.push({ node: node, parent: node.parentNode, nextSibling: node.nextSibling });
      node.classList.remove("is-hub-active");
      ui.els.embedded.appendChild(node);
    });
    var naBlock = document.getElementById("nguyen-anh-choice-block");
    if (naBlock && naBlock.parentNode && ui.els.nguyenAnhSlot) {
      ui.reparented.push({ node: naBlock, parent: naBlock.parentNode, nextSibling: naBlock.nextSibling });
      ui.els.nguyenAnhSlot.appendChild(naBlock);
    }
    if (ui.els.statusAddons) {
      ["hv-addon-nguquy", "hv-addon-organ", "hv-addon-audio"].forEach(function (aid) {
        var card = document.getElementById(aid);
        if (!card || !card.parentNode) return;
        ui.reparented.push({ node: card, parent: card.parentNode, nextSibling: card.nextSibling });
        ui.els.statusAddons.appendChild(card);
      });
    }
  }

  function restoreReparented() {
    if (!Array.isArray(ui.reparented) || !ui.reparented.length) return;
    ui.reparented.forEach(function (rec) {
      if (!rec || !rec.node || !rec.parent) return;
      rec.node.classList.remove("is-hub-active", "is-open");
      try {
        if (rec.nextSibling && rec.nextSibling.parentNode === rec.parent) {
          rec.parent.insertBefore(rec.node, rec.nextSibling);
        } else {
          rec.parent.appendChild(rec.node);
        }
      } catch (_) {}
    });
    ui.reparented = [];
  }

  function renderOverlay(v) {
    ui.els.overlay.hidden = !v.overlayOpen;
    ui.root.classList.toggle("is-overlay", v.overlayOpen);
    if (!v.overlayOpen) { ui.lastTab = null; ui.lastSlotTabSig = ""; ui.lastProfileSig = ""; ui.lastGardenSig = ""; return; }
    var isEmbedded = EMBEDDED_PANE_IDS.indexOf(v.tab) !== -1;
    var s = v.snap || {};
    var m = v.hubMeta || {};
    var ld = v.linhDien;
    var slotTabSig = v.tab === "slots"
      ? (v.slots.map(function (x) { return x.id || ""; }).join(",") + "|" + (v.skillOptions || []).length + "|" + (v.consumableOptions || []).length)
      : "";
    var bt = m.breakthrough || {};
    var sec = m.secondaryInfo || {};
    var profileSig = v.tab === "profile"
      ? [
          s.charName || "", v.titleId || "",
          Math.ceil(s.hp || 0), Math.ceil(s.maxHp || 0), Math.floor(s.mind || 0),
          Math.floor(s.ghostTaint || 0), Math.floor(s.mutTaint || 0), Math.round((s.decayRatio || 0) * 100),
          m.realmName, Math.floor(m.xp || 0), Math.ceil(m.xpReq || 0),
          bt.xpPct || 0, bt.canBreak ? 1 : 0, bt.reason || "",
          Math.floor(m.freeAttrPoints || 0),
          (m.allocAttrs || []).map(function (r) { return r.key + ":" + r.val + ":" + r.bonus + ":" + (r.canAdd1 ? 1 : 0) + (r.canAdd5 ? 1 : 0); }).join(","),
          (m.derivedSummary || []).map(function (d) { return d.label + ":" + d.val; }).join(","),
          sec.rootText || "", sec.traitText || "", sec.manualsText || "", sec.injuryText || "",
          m.hasBadge ? 1 : 0,
          (m.equipped6 || []).map(function (e) { return e.label; }).join(","),
          v.slots.map(function (x) { return x.id || ""; }).join(","),
          ld && ld.hasBadge ? 1 : 0
        ].join("|")
      : "";
    var gardenSig = v.tab === "garden" && ld
      ? [ld.linhThach, ld.purifyCount, ld.selectedSeed, ld.notice, ld.seeds.map(function (x) { return x.count; }).join(","), ld.plots.map(function (p) { return p.unlocked + ":" + p.state + ":" + p.pct + ":" + p.remText + ":" + p.isWet; }).join(";")].join("|")
      : "";

    if (ui.els.embedded) {
      ui.els.embedded.hidden = !isEmbedded;
      EMBEDDED_PANE_IDS.forEach(function (id) {
        var pane = document.getElementById("pane-" + id);
        var active = isEmbedded && id === v.tab;
        if (pane) {
          pane.classList.toggle("is-hub-active", active);
          pane.classList.toggle("is-open", active);
        }
      });
    }
    if (ui.els.body) ui.els.body.hidden = isEmbedded;
    if (ui.els.statusAddons) {
      ui.els.statusAddons.hidden = v.tab !== "status";
      if (v.tab === "status") {
        var nqBlock = document.getElementById("ngu-quy-block");
        var nqHint = document.getElementById("hv-nguquy-locked-hint");
        if (nqHint) nqHint.hidden = !(nqBlock && nqBlock.hidden);
      }
    }
    if (ui.els.nguyenAnhSlot) {
      var naBlock = document.getElementById("nguyen-anh-choice-block");
      ui.els.nguyenAnhSlot.hidden = !(v.tab === "profile" && naBlock && !naBlock.hidden);
    }

    var titles = {
      profile: "HỒ SƠ ĐẠO HỮU",
      cultivate: "TU LUYỆN & ĐỘT PHÁ",
      dongphu: "ĐỘNG PHỦ & LUYỆN ĐAN",
      garden: "LINH ĐIỀN",
      inventory: "KHO ĐỒ & TRANG BỊ",
      market: "THƯƠNG HỘI NPC",
      cloud: "THIÊN BẢNG & LƯU MÂY",
      log: "NHẬT KÝ TU HÀNH",
      status: "TRẠNG THÁI & DẤU ẤN",
      slots: "GÁN Ô NHANH"
    };
    if (ui.els.hubBanner) ui.els.hubBanner.hidden = false;
    if (ui.els.hubTitle) ui.els.hubTitle.textContent = titles[v.tab] || "GIAO DIỆN TỔNG";

    var bodyTarget = ui.els.bodyMain || ui.els.body;
    var tabChanged = ui.lastTab !== v.tab;
    if (tabChanged || (v.tab === "slots" && slotTabSig !== ui.lastSlotTabSig) || (v.tab === "profile" && profileSig !== ui.lastProfileSig) || (v.tab === "garden" && gardenSig !== ui.lastGardenSig)) {
      ui.lastTab = v.tab;
      ui.lastSlotTabSig = slotTabSig;
      ui.lastProfileSig = profileSig;
      ui.lastGardenSig = gardenSig;
      ui.els.tabs.innerHTML = hubRailHtml(v);
      if (!isEmbedded && bodyTarget) bodyTarget.innerHTML = bodyHtml(v);
      if (tabChanged && !isEmbedded && ui.els.body) ui.els.body.scrollTop = 0;
      if (tabChanged && isEmbedded && ui.els.embedded) ui.els.embedded.scrollTop = 0;
    } else if (v.tab === "status" && bodyTarget) {
      var mk = bodyTarget.querySelector('[data-el="marks"]');
      if (mk) mk.innerHTML = marksHtml(v);
    }
  }

  function renderCompass(v) {
    var el = ui.els.compassModal;
    if (!el) return;
    var open = Boolean(v.compassOpen && v.compassView);
    el.hidden = !open;
    if (!open) { ui.lastCompassSig = ""; return; }
    var cv = v.compassView;
    var sig = cv.curCx + "," + cv.curCy + "|" + (cv.isQuyTu ? 1 : 0) + "|" + cv.landmarks.map(function (l) { return l.cx + "," + l.cy; }).join(";") + "|" + cv.cells.filter(function (c) { return c.hasLinhDi; }).map(function (c) { return c.key; }).join(",");
    if (sig === ui.lastCompassSig) return;
    ui.lastCompassSig = sig;
    var cellsHtml = cv.cells.map(function (c) {
      var cls = "hv-cp-cell";
      if (c.isOrigin) cls += " is-origin";
      if (c.isCurrent) cls += " is-current";
      if (c.isDiscovered) cls += " is-disc";
      if (c.isLandmark && c.isDiscovered) cls += " is-lm";
      if (c.hasLinhDi) cls += " is-ld";
      var ttl = "[" + c.cx + ", " + c.cy + "]" + (c.isLandmark && c.isDiscovered ? " • " + c.landmarkName : "") + (c.hasLinhDi ? " • Linh Dị" : "");
      var inner = c.isCurrent ? '<i class="hv-cp-cur"></i>' : (c.isLandmark && c.isDiscovered ? '<i class="hv-cp-lm"></i>' : "");
      if (c.hasLinhDi) inner += '<i class="hv-cp-ld"></i>';
      if (c.canTravel) {
        return '<button type="button" class="' + cls + ' is-tp" data-act="compass-travel" data-cx="' + c.cx + '" data-cy="' + c.cy + '" title="Dịch chuyển: ' + esc(ttl) + '" aria-label="Dịch chuyển tới ' + esc(c.landmarkName) + '">' + inner + "</button>";
      }
      return '<span class="' + cls + '" title="' + esc(ttl) + '">' + inner + "</span>";
    }).join("");
    var lmHtml = cv.landmarks.map(function (l) {
      if (l.isCurrent) {
        return '<span class="hv-cp-lm-chip is-here">' + esc(l.name) + ' <small>[' + l.cx + "," + l.cy + "]</small></span>";
      }
      return '<button type="button" class="hv-cp-lm-chip" data-act="compass-travel" data-cx="' + l.cx + '" data-cy="' + l.cy + '">◈ ' + esc(l.name) + ' <small>[' + l.cx + "," + l.cy + "]</small></button>";
    }).join("");
    el.innerHTML =
      '<div class="hv-compass-card" role="dialog" aria-label="La Bàn Vòng Ngoài">' +
        '<div class="hv-compass-head">' +
          '<div class="hv-compass-title"><strong>LA BÀN VÒNG NGOÀI</strong><span>[' + cv.curCx + ", " + cv.curCy + "] · Bán kính " + cv.radius + "</span></div>" +
          '<div class="hv-compass-head-acts">' +
            '<button type="button" class="hv-cp-list-btn" data-act="open-zone-list">Danh sách Ải</button>' +
            '<button type="button" class="hv-cp-close-btn" data-act="compass-close" aria-label="Đóng La Bàn">✕</button>' +
          "</div>" +
        "</div>" +
        '<div class="hv-compass-body">' +
          '<div class="hv-compass-grid" style="--cp-n:' + cv.size + '">' + cellsHtml + "</div>" +
          '<div class="hv-compass-side">' +
            '<div class="hv-cp-legend">' +
              '<span><i class="hv-cp-dot is-cur"></i>Vị trí</span>' +
              '<span><i class="hv-cp-dot is-orig"></i>Hành Trấn (0,0)</span>' +
              '<span><i class="hv-cp-dot is-lm"></i>Điểm Mốc</span>' +
              '<span><i class="hv-cp-dot is-ld"></i>Linh Dị' + (cv.isQuyTu ? " (Quỷ Tu)" : "") + "</span>" +
            "</div>" +
            '<div class="hv-cp-lm-title">Điểm Mốc đã khám phá (chạm dịch chuyển)</div>' +
            '<div class="hv-cp-lm-list">' + lmHtml + "</div>" +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function update(v) {
    if (!ui.root || !v) return;
    renderTop(v);
    renderSlots(v);
    renderCompass(v);
    renderOverlay(v);
  }

  function destroy() {
    restoreReparented();
    ui.listeners.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); });
    ui.listeners = [];
    if (ui.root && ui.root.parentNode) ui.root.parentNode.removeChild(ui.root);
    ui.root = null;
    ui.els = {};
    ui.api = null;
  }

  global.HUD2D_UI = { mount: mount, update: update, destroy: destroy };
})(typeof window !== "undefined" ? window : globalThis);
