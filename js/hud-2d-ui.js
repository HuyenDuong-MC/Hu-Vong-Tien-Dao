/* HUD 2D — UI (Render thuần). Nhận view-model từ controller, không giữ state nghiệp vụ.
 * Một listener ủy quyền duy nhất trên root => đổi tab không rò listener; destroy() gỡ sạch. */
(function (global) {
  "use strict";
  var ui = { root: null, els: {}, api: null, listeners: [], lastTab: null, lastSig: "" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function listen(t, ev, fn, o) {
    t.addEventListener(ev, fn, o);
    ui.listeners.push([t, ev, fn, o]);
  }
  function pct(v, max) { return Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1) + "%"; }

  function mount(host, api) {
    destroy();
    ui.api = api;
    var root = document.createElement("div");
    root.className = "hv-hud2d";
    root.innerHTML =
      '<div class="hv-hud-top">' +
        '<div class="hv-hud-name" data-el="name"></div>' +
        '<div class="hv-hud-bars">' +
          '<div class="hv-hud-bar is-hp"><i data-el="hp"></i><span data-el="hpTxt"></span></div>' +
          '<div class="hv-hud-bar is-mind"><i data-el="mind"></i></div>' +
        "</div>" +
        '<div class="hv-hud-compass" data-el="compass" aria-label="La bàn">▲</div>' +
        '<div class="hv-hud-weather" data-el="weather"></div>' +
        '<button type="button" class="hv-hud-menu" data-act="toggle" aria-label="Mở hồ sơ">☰</button>' +
      "</div>" +
      '<div class="hv-hud-slots" data-el="slots"></div>' +
      '<div class="hv-hud-overlay" data-el="overlay" hidden>' +
        '<div class="hv-hud-tabs" role="tablist" data-el="tabs"></div>' +
        '<div class="hv-hud-body" data-el="body"></div>' +
        '<button type="button" class="hv-hud-close" data-act="close" aria-label="Đóng">✕</button>' +
      "</div>";
    host.appendChild(root);
    ui.root = root;
    ui.els = {};
    root.querySelectorAll("[data-el]").forEach(function (el) { ui.els[el.dataset.el] = el; });
    listen(root, "click", onClick);
    ui.lastTab = null;
    ui.lastSig = "";
    return root;
  }

  function onClick(ev) {
    var t = ev.target.closest && ev.target.closest("[data-act]");
    if (!t || !ui.root.contains(t) || !ui.api) return;
    var act = t.dataset.act;
    if (act === "slot") ui.api.onUseSlot(Number(t.dataset.idx));
    else if (act === "tab") ui.api.onTab(t.dataset.tab);
    else if (act === "toggle") ui.api.onToggleOverlay();
    else if (act === "close") ui.api.onCloseOverlay();
  }

  function renderSlots(v) {
    var sig = v.slots.map(function (s) { return s.label + "|" + s.qty + "|" + s.empty; }).join(";");
    if (sig !== ui.lastSig) {
      ui.lastSig = sig;
      ui.els.slots.innerHTML = v.slots.map(function (s) {
        return '<button type="button" class="hv-slot is-' + s.kind + (s.empty ? " is-empty" : "") +
          '" data-act="slot" data-idx="' + s.idx + '" ' + (s.empty ? "disabled" : "") + ">" +
          '<span class="hv-slot-key">' + s.key + "</span>" +
          '<span class="hv-slot-name">' + esc(s.label || "—") + "</span>" +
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
    ui.els.name.textContent = s.charName;
    ui.els.hp.style.width = pct(s.hp, s.maxHp);
    ui.els.hpTxt.textContent = Math.ceil(s.hp) + "/" + Math.ceil(s.maxHp);
    ui.els.mind.style.width = pct(s.mind, 100);
    ui.els.compass.style.transform = "rotate(" + s.compassDeg.toFixed(0) + "deg)";
    ui.els.weather.textContent = s.weatherList.map(function (w) { return w && w.id ? w.id : ""; }).join(" · ");
    ui.root.classList.toggle("is-tainted", s.ghostTaint >= 50 || s.mutTaint >= 50);
    ui.root.style.setProperty("--hud-decay", String(s.decayRatio));
  }

  function marksHtml(v) {
    if (!v.marks.length) return '<div class="hv-hud-empty">Chưa có dấu ấn nào.</div>';
    return '<ul class="hv-hud-marks">' + v.marks.map(function (m) {
      return '<li class="is-' + esc(m.tone) + '" style="opacity:' + m.reveal.toFixed(2) + '">' + esc(m.label) + "</li>";
    }).join("") + "</ul>";
  }

  function bodyHtml(v) {
    var s = v.snap || {};
    if (v.tab === "profile") {
      return '<div class="hv-hud-sec"><h4>' + esc(s.charName || "Đạo hữu") + "</h4>" +
        (v.titleId ? '<div class="hv-hud-title">Đạo hiệu: ' + esc(v.titleId) + "</div>" : "") +
        '<h5>Dấu Ấn Tức Thì</h5><div data-el="marks">' + marksHtml(v) + "</div></div>";
    }
    if (v.tab === "status") {
      return '<div class="hv-hud-sec"><dl class="hv-hud-dl">' +
        "<dt>Sinh lực</dt><dd>" + Math.ceil(s.hp || 0) + "/" + Math.ceil(s.maxHp || 0) + "</dd>" +
        "<dt>Tâm trí</dt><dd>" + Math.floor(s.mind || 0) + "</dd>" +
        "<dt>Quỷ hóa</dt><dd>" + Math.floor(s.ghostTaint || 0) + "%</dd>" +
        "<dt>Dị hóa</dt><dd>" + Math.floor(s.mutTaint || 0) + "%</dd>" +
        "<dt>Hắc Triều</dt><dd>" + ((s.decayRatio || 0) > 0 ? "Đang diễn ra" : "Yên") + "</dd></dl></div>";
    }
    return '<div class="hv-hud-sec"><ol class="hv-hud-slotlist">' + v.slots.map(function (x) {
      var role = x.kind === "attack" ? "Đánh thường (cố định)" : x.kind === "skill" ? "Skill / công pháp" : "Đan dược / thực phẩm";
      return "<li><b>" + x.key + "</b> " + esc(role) + ": " + esc(x.label || "trống") + "</li>";
    }).join("") + "</ol></div>";
  }

  function renderOverlay(v) {
    ui.els.overlay.hidden = !v.overlayOpen;
    ui.root.classList.toggle("is-overlay", v.overlayOpen);
    if (!v.overlayOpen) { ui.lastTab = null; return; }
    if (ui.lastTab !== v.tab) {
      ui.lastTab = v.tab;
      // Thanh tab thuần chữ, không badge ngữ cảnh.
      ui.els.tabs.innerHTML = v.tabs.map(function (t) {
        return '<button type="button" role="tab" class="hv-hud-tab' + (t.id === v.tab ? " is-active" : "") +
          '" aria-selected="' + (t.id === v.tab) + '" data-act="tab" data-tab="' + t.id + '">' + esc(t.label) + "</button>";
      }).join("");
      ui.els.body.innerHTML = bodyHtml(v);
    } else if (v.tab === "profile") {
      var m = ui.els.body.querySelector('[data-el="marks"]');
      if (m) m.innerHTML = marksHtml(v);
    } else if (v.tab === "status") {
      ui.els.body.innerHTML = bodyHtml(v);
    }
  }

  function update(v) {
    if (!ui.root || !v) return;
    renderTop(v);
    renderSlots(v);
    renderOverlay(v);
  }

  function destroy() {
    ui.listeners.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); });
    ui.listeners = [];
    if (ui.root && ui.root.parentNode) ui.root.parentNode.removeChild(ui.root);
    ui.root = null;
    ui.els = {};
    ui.api = null;
  }

  global.HUD2D_UI = { mount: mount, update: update, destroy: destroy };
})(typeof window !== "undefined" ? window : globalThis);
