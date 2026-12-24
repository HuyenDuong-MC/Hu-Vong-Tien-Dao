/* HUD 2D — Controller (State + Logic). Không đụng DOM trực tiếp: giao cho HUD2D_UI.
 * Trạng thái runtime (overlayOpen, tab, cooldown, reveal) KHÔNG lưu vào gameState/DB.
 * Mọi bộ đếm theo deltaTime (giây) do vòng lặp pixel-map truyền vào flush(snap, dt). */
(function (global) {
  "use strict";
  var SLOT_COUNT = 7;
  var ATTACK_SLOT = 3;
  var TABS = [
    { id: "profile", label: "Hồ Sơ" },
    { id: "status", label: "Trạng Thái" },
    { id: "slots", label: "Ô Nhanh" }
  ];
  var SLOT_CD = { attack: 0.6, skill: 1.2, consumable: 1.5 };
  var MARK_REVEAL_SEC = 0.5;

  // Cờ runtime cho engine/renderer đọc (không persist).
  var runtime = (global.HUD2D_RUNTIME = global.HUD2D_RUNTIME || { hudOverlayOpen: false });
  var S = {
    attached: false,
    tab: "profile",
    cd: new Array(SLOT_COUNT).fill(0),
    cdMax: new Array(SLOT_COUNT).fill(1),
    marks: [], // [{ id, label, tone, reveal 0..1 }]
    snap: null,
    listeners: []
  };

  function listen(t, ev, fn, o) {
    if (!t || !t.addEventListener) return;
    t.addEventListener(ev, fn, o);
    S.listeners.push([t, ev, fn, o]);
  }
  function clearListeners() {
    S.listeners.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); });
    S.listeners = [];
  }
  function st() { return typeof gameState !== "undefined" ? gameState : global.gameState || null; }
  function num(v, d) { var n = Number(v); return Number.isFinite(n) ? n : d; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function sanitize(snap) {
    snap = snap || {};
    return {
      hp: Math.max(0, num(snap.hp, 0)),
      maxHp: Math.max(1, num(snap.maxHp, 100)),
      mind: clamp(num(snap.mind, 0), 0, 100),
      decayRatio: clamp(num(snap.decayRatio, 0), 0, 1),
      ghostTaint: clamp(num(snap.ghostTaint, 0), 0, 100),
      mutTaint: clamp(num(snap.mutTaint, 0), 0, 100),
      compassDeg: ((num(snap.compassDeg, 0) % 360) + 360) % 360,
      weatherList: Array.isArray(snap.weatherList) ? snap.weatherList.slice(0, 4) : [],
      charName: String(snap.charName || "")
    };
  }

  // Dấu Ấn Tức Thì: suy ra từ snapshot, mỗi dấu hiện dần theo dt.
  function computeMarks(s) {
    var m = [];
    if (s.hp / s.maxHp < 0.3) m.push({ id: "low-hp", label: "Trọng thương", tone: "bad" });
    if (s.mind < 25) m.push({ id: "low-mind", label: "Tâm trí rối loạn", tone: "bad" });
    if (s.ghostTaint >= 50) m.push({ id: "ghost", label: "Quỷ hóa " + Math.floor(s.ghostTaint) + "%", tone: "dark" });
    if (s.mutTaint >= 50) m.push({ id: "mut", label: "Dị hóa " + Math.floor(s.mutTaint) + "%", tone: "dark" });
    if (s.decayRatio > 0) m.push({ id: "decay", label: "Hắc Triều", tone: "dark" });
    s.weatherList.forEach(function (w) {
      var id = w && w.id ? String(w.id) : "";
      if (id) m.push({ id: "w-" + id, label: "Thời tiết: " + id, tone: "info" });
    });
    return m;
  }
  function syncMarks(list, dt) {
    var prev = {};
    S.marks.forEach(function (x) { prev[x.id] = x; });
    S.marks = list.map(function (x) {
      var old = prev[x.id];
      x.reveal = clamp((old ? old.reveal : 0) + dt / MARK_REVEAL_SEC, 0, 1);
      return x;
    });
  }

  function slotView(i) {
    var g = st(), id = null, label = "", qty = null;
    if (i === ATTACK_SLOT) {
      label = "Đánh Thường";
    } else {
      id = g && Array.isArray(g.hudQuickSlots) ? g.hudQuickSlots[i] : null;
      if (id) {
        var items = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : [];
        var it = items.find(function (x) { return x.id === id; });
        label = it ? it.name : id;
        if (!String(id).startsWith("sm-")) {
          qty = (g.inventory || []).filter(function (x) { return x === id; }).length;
        }
      }
    }
    var cdMax = S.cdMax[i] || 1;
    return {
      idx: i, kind: i === ATTACK_SLOT ? "attack" : i < 3 ? "skill" : "consumable",
      label: label, qty: qty, empty: i !== ATTACK_SLOT && !id || qty === 0,
      cd: S.cd[i], cdRatio: S.cd[i] > 0 ? clamp(S.cd[i] / cdMax, 0, 1) : 0, key: String(i + 1)
    };
  }

  function buildView() {
    var slots = [];
    for (var i = 0; i < SLOT_COUNT; i++) slots.push(slotView(i));
    var g = st();
    return {
      snap: S.snap, marks: S.marks, slots: slots, tab: S.tab, tabs: TABS,
      overlayOpen: runtime.hudOverlayOpen,
      titleId: g ? g.equippedTitle || g.activeTitleId || null : null
    };
  }
  function render() {
    if (S.attached && global.HUD2D_UI) global.HUD2D_UI.update(buildView());
  }

  function onUseSlot(idx) {
    idx = Math.floor(num(idx, -1));
    if (idx < 0 || idx >= SLOT_COUNT || S.cd[idx] > 0 || runtime.hudOverlayOpen) return false;
    var g = st();
    if (!g) return false;
    var cd = SLOT_CD[idx === ATTACK_SLOT ? "attack" : idx < 3 ? "skill" : "consumable"];
    if (idx === ATTACK_SLOT) {
      if (typeof performNormalAttack !== "function") return false;
      performNormalAttack();
    } else {
      var id = Array.isArray(g.hudQuickSlots) ? g.hudQuickSlots[idx] : null;
      if (!id || typeof useSmOrItem !== "function") return false;
      useSmOrItem(id);
    }
    S.cd[idx] = cd;
    S.cdMax[idx] = cd;
    render();
    return true;
  }

  function setTab(id) {
    if (!TABS.some(function (t) { return t.id === id; })) return;
    S.tab = id;
    render();
  }
  function setOverlay(open) {
    open = Boolean(open);
    if (runtime.hudOverlayOpen === open) return;
    runtime.hudOverlayOpen = open;
    if (open) S.tab = "profile"; // mặc định tab profile
    render();
  }
  function toggleOverlay() { setOverlay(!runtime.hudOverlayOpen); }

  // Gán ô: chỉ cho phép 0..2 và 4..6; lưu vào gameState.hudQuickSlots.
  function assignSlot(idx, itemId) {
    var g = st();
    if (!g || idx === ATTACK_SLOT || idx < 0 || idx >= SLOT_COUNT) return false;
    if (!Array.isArray(g.hudQuickSlots) || g.hudQuickSlots.length !== SLOT_COUNT) {
      g.hudQuickSlots = new Array(SLOT_COUNT).fill(null);
    }
    g.hudQuickSlots[idx] = itemId || null;
    if (typeof saveGameState === "function") saveGameState(g);
    render();
    return true;
  }

  // Vòng lặp game gọi mỗi frame với snapshot thật + dt (giây).
  function flush(snap, dt) {
    if (!S.attached) return;
    if (S.root && !S.root.isConnected) { detach(); return; }
    dt = clamp(num(dt, 0), 0, 0.05);
    S.snap = sanitize(snap);
    for (var i = 0; i < SLOT_COUNT; i++) if (S.cd[i] > 0) S.cd[i] = Math.max(0, S.cd[i] - dt);
    syncMarks(computeMarks(S.snap), dt);
    render();
  }

  function isTyping(ev) {
    var t = ev.target;
    return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");
  }

  function attach() {
    var PM = global.PIXEL_MAP, UI = global.HUD2D_UI;
    var wrap = PM && PM.getWrap ? PM.getWrap() : null;
    if (!wrap || !UI) return false;
    if (S.attached) detach();
    var host = wrap.querySelector(".hv-pm-stage");
    if (!host) return false;
    S.root = UI.mount(host, {
      onUseSlot: onUseSlot,
      onTab: setTab,
      onToggleOverlay: toggleOverlay,
      onCloseOverlay: function () { setOverlay(false); },
      onAssign: assignSlot
    });
    S.attached = true;
    S.tab = "profile";
    PM.setLegacyDPadHidden(true);
    listen(global, "keydown", function (ev) {
      if (isTyping(ev) || ev.repeat) return;
      if (ev.code === "KeyP") { toggleOverlay(); ev.preventDefault(); }
      else if (ev.code === "Escape" && runtime.hudOverlayOpen) setOverlay(false);
      else if (/^Digit[1-7]$/.test(ev.code)) onUseSlot(Number(ev.code.slice(5)) - 1);
    });
    // Đổi tab game -> đóng overlay (không giữ khóa input).
    document.querySelectorAll(".tab-btn").forEach(function (b) {
      listen(b, "click", function () { setOverlay(false); });
    });
    listen(global, "pagehide", detach);
    render();
    return true;
  }

  function detach() {
    clearListeners();
    runtime.hudOverlayOpen = false;
    if (global.HUD2D_UI) global.HUD2D_UI.destroy();
    if (global.PIXEL_MAP && global.PIXEL_MAP.setLegacyDPadHidden) global.PIXEL_MAP.setLegacyDPadHidden(false);
    S.attached = false;
    S.root = null;
    S.marks = [];
  }

  global.HUD2D_CONTROLLER = {
    attach: attach, detach: detach, flush: flush, onUseSlot: onUseSlot,
    setTab: setTab, setOverlay: setOverlay, toggleOverlay: toggleOverlay, assignSlot: assignSlot,
    isAttached: function () { return S.attached; }
  };
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attach, { once: true });
    else attach();
  }
})(typeof window !== "undefined" ? window : globalThis);
