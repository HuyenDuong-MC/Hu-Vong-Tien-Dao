/* HUD 2D — Controller (State + Logic). Không đụng DOM trực tiếp: giao cho HUD2D_UI.
 * Trạng thái runtime (overlayOpen, tab, cooldown, reveal) KHÔNG lưu vào gameState/DB.
 * Mọi bộ đếm theo deltaTime (giây) do vòng lặp pixel-map truyền vào flush(snap, dt). */
(function (global) {
  "use strict";
  var SLOT_COUNT = 7;
  var ATTACK_SLOT = 3;
  var TABS = [
    { id: "profile", label: "Hồ Sơ" },
    { id: "cultivate", label: "Tu Luyện" },
    { id: "dongphu", label: "Động Phủ" },
    { id: "garden", label: "Linh Điền" },
    { id: "inventory", label: "Kho Đồ" },
    { id: "market", label: "Thương Hội" },
    { id: "cloud", label: "Thiên Bảng" },
    { id: "log", label: "Nhật Ký" },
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
    compassOpen: false,
    cd: new Array(SLOT_COUNT).fill(0),
    cdMax: new Array(SLOT_COUNT).fill(1),
    marks: [], // [{ id, label, tone, reveal 0..1 }]
    snap: null,
    listeners: [],
    ldTimer: null,
    ldSelectedSeed: "thanh-tam-thao",
    ldNotice: "",
    compassCacheKey: "",
    compassCacheVal: null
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
    var oc = snap.outerCoord && typeof snap.outerCoord === "object"
      ? { cx: Math.trunc(num(snap.outerCoord.cx, 0)), cy: Math.trunc(num(snap.outerCoord.cy, 0)) }
      : { cx: 0, cy: 0 };
    return {
      hp: Math.max(0, num(snap.hp, 0)),
      maxHp: Math.max(1, num(snap.maxHp, 100)),
      mind: clamp(num(snap.mind, 0), 0, 100),
      decayRatio: clamp(num(snap.decayRatio, 0), 0, 1),
      ghostTaint: clamp(num(snap.ghostTaint, 0), 0, 100),
      mutTaint: clamp(num(snap.mutTaint, 0), 0, 100),
      compassDeg: ((num(snap.compassDeg, 0) % 360) + 360) % 360,
      weatherList: Array.isArray(snap.weatherList) ? snap.weatherList.slice(0, 4) : [],
      charName: String(snap.charName || ""),
      outerCoord: oc,
      zoneName: String(snap.zoneName || "")
    };
  }

  var WEATHER_LABELS = {
    "am-tram": "Âm Trầm",
    "loi-vu": "Lôi Vũ",
    "huyet-vu": "Huyết Vụ",
    "suong-xam": "Sương Xám",
    "hu-khong": "Hư Không Tĩnh Mịch"
  };

  function resolveWeatherLabel(w) {
    if (!w) return "";
    var id = String(w.rawId || w.id || "").trim();
    var g = st();
    var name = "";
    var turns = Number(w.turnsLeft || 0);
    if (typeof WEATHER_SYSTEM !== "undefined" && typeof WEATHER_SYSTEM.getCurrent === "function" && g) {
      try {
        var cur = WEATHER_SYSTEM.getCurrent(g);
        if (cur && (!id || cur.id === id)) {
          if (cur.name && !/^[a-z]+-[a-z-]+$/.test(cur.name)) name = String(cur.name);
          if (!turns && Number(cur.turnsLeft) > 0) turns = Number(cur.turnsLeft);
        }
      } catch (_) {}
    }
    if (!name && w.name && !/^[a-z]+-[a-z-]+$/.test(String(w.name).trim())) {
      name = String(w.name).trim();
    }
    if (!name && id && WEATHER_LABELS[id]) name = WEATHER_LABELS[id];
    if (!name && typeof WEATHER_DATA !== "undefined" && id && WEATHER_DATA[id] && WEATHER_DATA[id].name) {
      name = String(WEATHER_DATA[id].name);
    }
    if (!name) name = "Thiên Tượng";
    return turns > 0 ? name + " (" + turns + " lượt)" : name;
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
      var id = w && (w.rawId || w.id) ? String(w.rawId || w.id) : "";
      if (id) m.push({ id: "w-" + id, label: "Thời tiết: " + resolveWeatherLabel(w), tone: "info" });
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

  var JUMP_TABS = [
    { id: "cultivate", label: "Tu Luyện" },
    { id: "profile", label: "Hồ Sơ" },
    { id: "dongphu", label: "Động Phủ" },
    { id: "inventory", label: "Kho Đồ" },
    { id: "market", label: "Thương Hội" },
    { id: "cloud", label: "Thiên Bảng" }
  ];

  function slotView(i) {
    var g = st(), id = null, label = "", qty = null, usable = true, reason = "";
    var kind = i === ATTACK_SLOT ? "attack" : i < 3 ? "skill" : "consumable";
    if (i === ATTACK_SLOT) {
      label = "Đánh Thường";
      if (g && (g.isDead || Number(g.hp) <= 0)) { usable = false; reason = "Tử vong"; }
    } else {
      id = g ? (i >= 4 ? (Array.isArray(g.quickSlots) ? g.quickSlots[i - 4] : null) : (Array.isArray(g.hudQuickSlots) ? g.hudQuickSlots[i] : null)) : null;
      if (id) {
        var items = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : [];
        var it = items.find(function (x) { return x.id === id; });
        label = it ? it.name.replace(/^(VP|SM):\s*/i, "") : id;
        var invCount = (g.inventory || []).filter(function (x) { return x === id; }).length;
        if (kind === "consumable") qty = invCount;
        if (typeof evaluateQuickItemUsability === "function") {
          var ev = evaluateQuickItemUsability(it, g, invCount);
          usable = ev.usable;
          reason = ev.reason;
        } else {
          usable = invCount > 0;
          reason = usable ? "" : "Hết";
        }
      } else {
        usable = false;
      }
    }
    var cdMax = S.cdMax[i] || 1;
    var empty = i !== ATTACK_SLOT && !id;
    return {
      idx: i, kind: kind, id: id,
      label: label, qty: qty, empty: empty, usable: usable, reason: reason,
      disabled: empty || !usable,
      cd: S.cd[i], cdRatio: S.cd[i] > 0 ? clamp(S.cd[i] / cdMax, 0, 1) : 0, key: String(i + 1)
    };
  }

  function listCandidates(kind) {
    var g = st();
    if (!g) return [];
    if (typeof getQuickSlotCandidates === "function") {
      return getQuickSlotCandidates(g, kind).map(function (c) {
        return { id: c.item.id, name: c.item.name.replace(/^(VP|SM):\s*/i, ""), count: c.count };
      });
    }
    return [];
  }

  var HUB_TABS = [
    { id: "profile", label: "Hồ Sơ", ico: "◈", kind: "hub", group: 1 },
    { id: "cultivate", label: "Tu Luyện", ico: "🧘", iconImg: "assets/ui/icons/ic-cultivate.png", kind: "hub", group: 1 },
    { id: "dongphu", label: "Động Phủ", ico: "⛰", iconImg: "assets/ui/icons/ic-dongphu.png", kind: "hub", group: 1 },
    { id: "garden", label: "Linh Điền", ico: "🌱", iconImg: "assets/ui/icons/ic-herb.png", kind: "hub", group: 1 },
    { id: "inventory", label: "Kho Đồ", ico: "🎒", iconImg: "assets/ui/icons/ic-inventory.png", kind: "hub", group: 1 },
    { id: "market", label: "Thương Hội", ico: "⚖", kind: "hub", group: 1 },
    { id: "cloud", label: "Thiên Bảng", ico: "🗿", kind: "hub", group: 1 },
    { id: "log", label: "Nhật Ký", ico: "▤", kind: "hub", group: 2 },
    { id: "status", label: "Trạng Thái", ico: "☯", kind: "hub", group: 2 },
    { id: "slots", label: "Ô Nhanh", ico: "✦", kind: "hub", group: 2 }
  ];

  function buildLinhDienView(g) {
    var E = global.LINH_DIEN_ENGINE, C = global.LINH_DIEN_CONFIG, A = global.LINH_DIEN_ASSETS, SL = global.HERB_SEED_LIST || [];
    if (!E || !C || !A || !g) return null;
    var nowMs = E.getLinhDienNow(g);
    var ld = E.syncPlots(g, nowMs);
    var inv = Array.isArray(g.inventory) ? g.inventory : [];
    var countOf = function (id) {
      var n = 0;
      for (var i = 0; i < inv.length; i++) if (inv[i] === id) n++;
      return n;
    };
    var seedList = SL.map(function (s) {
      return {
        id: s.id, name: s.name, tierLabel: s.tierLabel, icon: s.icon,
        count: countOf(s.seedItemId), durationText: E.formatRemaining(s.growthMs),
        selected: s.id === S.ldSelectedSeed
      };
    });
    var plots = ld.plots.map(function (p, i) {
      var seed = p.seedId && global.HERB_SEEDS ? global.HERB_SEEDS[p.seedId] : null;
      var isWet = p.state === "growing" && (p.wateredUntil || 0) > nowMs;
      var plotImg = !p.unlocked ? A.plotLocked
        : p.state === "mutated" ? A.plotCorrupted
        : isWet ? A.plotWet : A.plotDry;
      var ratio = p.targetMs > 0 ? clamp(p.elapsedMs / p.targetMs, 0, 1) : 0;
      var plantImg = "";
      if (p.unlocked && seed) {
        if (p.state === "growing") plantImg = ratio < 0.5 ? A.stageSprout : A.stageYoung;
        else if (p.state === "ready") plantImg = seed.icon;
        else if (p.state === "withered") plantImg = A.stageWithered;
        else if (p.state === "mutated") plantImg = A.stageMutated;
      }
      var remMs = p.state === "growing" ? E.getEstimatedRemainingMs(p, nowMs) : 0;
      var stateLabel = !p.unlocked ? "Chưa mở"
        : p.state === "empty" ? "Đất trống"
        : p.state === "ready" ? "Đã chín"
        : p.state === "mutated" ? "Dị Biến"
        : p.state === "withered" ? "Héo úa"
        : (isWet ? "Đang lớn (Ẩm)" : "Đang lớn (Khô)");
      return {
        idx: i, unlocked: p.unlocked, state: p.state, isWet: isWet,
        seedId: p.seedId, seedName: seed ? seed.name : "",
        plotImg: plotImg, plantImg: plantImg,
        pct: Math.round(ratio * 100),
        remText: p.state === "growing" ? E.formatRemaining(remMs) : "",
        stateLabel: stateLabel,
        unlockCost: C.unlockCosts[i] || 0
      };
    });
    return {
      linhThach: Math.max(0, Math.floor(num(g.linhThach, 0))),
      purifyCount: countOf(C.purifyItemId),
      waterCost: C.waterCostLinhThach,
      selectedSeed: S.ldSelectedSeed,
      notice: S.ldNotice,
      hasBadge: E.hasAttentionBadge(g),
      seeds: seedList,
      plots: plots
    };
  }

  function resolveCharName(g) {
    if (!g) return "Vô Danh Đạo Nhân";
    var daoHao = String(
      (g.cloudMeta && g.cloudMeta.daoHao) ||
      g.daoHao ||
      (typeof CLOUD_SERVICE !== "undefined" && CLOUD_SERVICE._profile && CLOUD_SERVICE._profile.dao_hao) ||
      ""
    ).trim();
    if (daoHao) return daoHao;
    if (typeof getDisplayCharacterName === "function") return getDisplayCharacterName(g);
    return String(g.characterName || g.charName || "").trim() || "Vô Danh Đạo Nhân";
  }

  function resolveTitleLabel(g) {
    var tid = (g && (g.equippedTitle || g.activeTitleId)) || (typeof CLOUD_SERVICE !== "undefined" ? CLOUD_SERVICE._equippedTitle : null);
    if (!tid) return "";
    if (typeof TITLES_CONFIG !== "undefined" && typeof TITLES_CONFIG.getById === "function") {
      var def = TITLES_CONFIG.getById(tid);
      if (def && (def.shortName || def.name)) return def.shortName || def.name;
    }
    return String(tid);
  }

  function resolveWeatherList(g) {
    if (!g) return [];
    if (typeof WEATHER_SYSTEM !== "undefined" && typeof WEATHER_SYSTEM.getCurrent === "function") {
      try {
        var cw = WEATHER_SYSTEM.getCurrent(g);
        if (cw && cw.id) return [{ id: cw.id, rawId: cw.id, name: cw.name || cw.id, turnsLeft: Number(cw.turnsLeft) || 0 }];
      } catch (_) {}
    }
    if (g.weather && g.weather.id) {
      var wid = String(g.weather.id);
      return [{ id: wid, rawId: wid, name: g.weather.name || wid, turnsLeft: Number(g.weather.turnsLeft) || 0 }];
    }
    return Array.isArray(g.activeWeathers) ? g.activeWeathers : [];
  }

  function fallbackSnap(g) {
    if (!g) return sanitize({});
    var maxSan = Math.max(1, num(g.maxSanity, 100));
    var san = num(g.sanity, maxSan);
    var mindPct = clamp((san / maxSan) * 100, 0, 100);
    return sanitize({
      hp: num(g.hp, num(g.maxHp, 100)),
      maxHp: Math.max(1, num(g.maxHp, 100)),
      mind: mindPct,
      decayRatio: clamp(num(g.worldDecay, 0) / 100, 0, 1),
      ghostTaint: num(g.ghostTaint, 0),
      mutTaint: num(g.mutTaint, 0),
      compassDeg: 0,
      weatherList: resolveWeatherList(g),
      charName: resolveCharName(g)
    });
  }

  function computeBreakthroughInfo(g, realmObj, xp, xpReq) {
    var realms = typeof getBranchRealms === "function"
      ? getBranchRealms()
      : (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch && g
        ? (CULTIVATION_DATA.realmsByBranch[g.branchId] || CULTIVATION_DATA.realmsByBranch["luyen-khi"] || [])
        : []);
    var realmIdx = Math.max(0, Math.floor(num(g && g.realmIndex, 0)));
    var atMax = realms.length > 0 ? realmIdx >= realms.length - 1 : false;
    var xpPct = xpReq > 0 ? Math.max(0, Math.min(100, Math.round((xp / xpReq) * 100))) : 0;
    var isDead = Boolean(g && (g.isDead || num(g.hp, 1) <= 0));
    var lockedBtns = g && Array.isArray(g.lockedButtonIds) ? g.lockedButtonIds : [];
    var mindGate = (!atMax && g && typeof MIND_METHODS_SYSTEM !== "undefined" && typeof MIND_METHODS_SYSTEM.checkBreakthroughGate === "function")
      ? MIND_METHODS_SYSTEM.checkBreakthroughGate(g, realmIdx, realmObj)
      : { ok: true, progressPct: 100, requiredGradeName: "Hạ", reason: "" };
    var hasXp = xp >= xpReq;
    var blockedReason = "";
    if (isDead) blockedReason = "Đạo hữu đã tử trận, không thể đột phá";
    else if (g && g.nguyenAnhChoice === "pending") blockedReason = "Cần hoàn tất lựa chọn Nguyên Anh trước khi đột phá";
    else if (g && g.activeTribulation) blockedReason = "Đang trong Thiên Kiếp, không thể bấm đột phá";
    else if (g && g.activeMinigame) blockedReason = "Đang trong sự kiện đặc biệt, hãy hoàn tất trước";
    else if (lockedBtns.indexOf("btn-breakthrough") !== -1) blockedReason = "Đột phá đang tạm khóa bởi trạng thái cản";

    var blocked = Boolean(blockedReason);
    var canBreak = Boolean(g && !atMax && mindGate.ok && hasXp && !blocked);
    var reason = "";
    if (atMax) {
      reason = "Đã đạt cảnh giới tối đa hiện tại";
    } else if (blockedReason) {
      reason = blockedReason;
    } else if (!mindGate.ok) {
      reason = "Cần Tâm Pháp " + (mindGate.requiredGradeName || "Hạ") + "+ Viên Mãn (" + Math.floor(num(mindGate.progressPct, 0)) + "%/80%)";
    } else if (!hasXp) {
      var missingXp = Math.max(1, Math.ceil(xpReq - xp));
      reason = "Còn thiếu " + missingXp + " Tu Vi (" + Math.floor(xp) + "/" + Math.ceil(xpReq) + ")";
    } else {
      reason = "Đủ điều kiện • Bấm Đột Phá ngay";
    }
    return {
      xp: Math.floor(xp),
      xpReq: Math.ceil(xpReq),
      xpPct: xpPct,
      atMax: atMax,
      canBreak: canBreak,
      blocked: blocked,
      reason: reason
    };
  }

  function buildHubMeta(g) {
    var realmName = "Phàm Thai", xp = 0, xpReq = 50, realmObj = null;
    if (g) {
      xp = Math.max(0, num(g.xp, 0));
      if (typeof getCurrentRealm === "function") {
        realmObj = getCurrentRealm(g);
        if (realmObj) {
          realmName = typeof getUiRealmTitle === "function" ? getUiRealmTitle(realmObj) : (realmObj.name || realmName);
          xpReq = Math.max(1, num(realmObj.xpReq || realmObj.xpRequired || realmObj.reqXp || realmObj.needXp, 50));
        }
      }
    }
    var breakthrough = computeBreakthroughInfo(g, realmObj, xp, xpReq);
    var isDead = Boolean(g && (g.isDead || num(g.hp, 1) <= 0));
    var derived = g && typeof ATTR_SYSTEM !== "undefined" && typeof ATTR_SYSTEM.getDerived === "function"
      ? ATTR_SYSTEM.getDerived(g) : null;
    var a = (g && g.attrs && typeof g.attrs === "object") ? g.attrs : {};
    var raw = (derived && derived.raw) || a;
    var effSucManh = num(raw.sucManh, num(a.sucManh, 9));
    var effCanCot = num(raw.canCot, num(a.canCot, 10));
    var baseAtk = typeof computeBasicAttackPower === "function"
      ? computeBasicAttackPower(g)
      : (14 + Math.round(effSucManh * 0.75 + effCanCot * 0.35));
    var critPct = Math.round(num(derived && derived.critChance, 0.05) * 100);
    var armorPct = Math.round(num(derived && derived.armorPct, 0) * 100);
    var dodgePct = Math.round(num(derived && derived.dodgeChance, 0) * 100);
    var freeAttrPoints = Math.max(0, Math.floor(num(g && g.freeAttrPoints, 0)));
    var attrCap = typeof getAttrMaxCap === "function" ? getAttrMaxCap() : 1500;
    var attrLabels = (typeof GAME_DATA !== "undefined" && GAME_DATA.attrLabels) || {
      khiHuyet: "Khí Huyết",
      canCot: "Căn Cốt",
      linhLuc: "Linh Lực",
      triTue: "Trí Tuệ",
      sucManh: "Sức Mạnh",
      minhTam: "Minh Tâm",
      tocDo: "Tốc Độ",
      mayMan: "May Mắn"
    };
    var allocAttrs = Object.keys(attrLabels).map(function (key) {
      var baseVal = Math.max(0, Math.floor(num(a[key], 0)));
      var val = (g && typeof getEffectiveAttr === "function")
        ? Math.round(num(getEffectiveAttr(key, g), baseVal))
        : Math.round(num(raw[key], baseVal));
      var bonus = Math.max(0, val - baseVal);
      var p1 = (g && typeof computeAttrAllocPreview === "function")
        ? computeAttrAllocPreview(key, g, 1)
        : { pointsToSpend: (freeAttrPoints > 0 && baseVal < attrCap) ? 1 : 0, statDelta: 1 };
      var p5 = (g && typeof computeAttrAllocPreview === "function")
        ? computeAttrAllocPreview(key, g, 5)
        : { pointsToSpend: (freeAttrPoints >= 5 && baseVal < attrCap) ? 5 : 0, statDelta: 5 };
      return {
        key: key,
        label: attrLabels[key],
        val: val,
        baseVal: baseVal,
        bonus: bonus,
        canAdd1: !isDead && freeAttrPoints > 0 && p1.pointsToSpend > 0,
        canAdd5: !isDead && freeAttrPoints >= 5 && p5.pointsToSpend >= 5,
        delta1: p1.statDelta || 1,
        delta5: p5.statDelta || 5
      };
    });
    var branchRes = (g && typeof getBranchResourceSnapshot === "function") ? getBranchResourceSnapshot(g) : null;
    var derivedSummary = [
      { label: "HP", val: Math.ceil(num(g && g.hp, 0)) + "/" + Math.ceil(num(g && g.maxHp, 100)) },
      { label: "ATK", val: String(baseAtk) },
      { label: "Giáp", val: armorPct + "%" },
      { label: "Bạo", val: critPct + "%" },
      { label: "Né", val: dodgePct + "%" }
    ];
    if (branchRes && branchRes.unlocked) {
      derivedSummary.push({ label: branchRes.label || "Khí", val: Math.floor(num(branchRes.value, 0)) + "/" + Math.ceil(num(branchRes.max, 0)) });
    }
    var rootText = (g && g.root && g.root.name)
      ? (g.root.name + (g.root.quality ? " (" + g.root.quality + ")" : ""))
      : "Chưa khai linh căn";
    var traitText = (g && g.innateTrait && g.innateTrait.name) ? g.innateTrait.name : "Chưa có";
    var manualsText = "Chưa trang bị";
    if (g && typeof MANUALS_SYSTEM !== "undefined" && typeof MANUALS_SYSTEM.getEquippedManualObjects === "function") {
      try {
        var eqM = MANUALS_SYSTEM.getEquippedManualObjects(g) || {};
        var mNames = ["chuTu", "khongHoa", "phuTro"].map(function (sk) { return eqM[sk] && eqM[sk].name; }).filter(Boolean);
        if (mNames.length) manualsText = mNames.join(" • ");
      } catch (_) {}
    }
    var organAvg = (g && typeof ORGAN_SYSTEM !== "undefined" && typeof ORGAN_SYSTEM.getAverage === "function")
      ? Math.round(num(ORGAN_SYSTEM.getAverage(g), 0))
      : 0;
    var hasCollapse = Boolean(g && typeof ORGAN_SYSTEM !== "undefined" && typeof ORGAN_SYSTEM.hasActiveCollapse === "function" && ORGAN_SYSTEM.hasActiveCollapse(g));
    var pillTox = Math.max(0, Math.round(num(g && g.pillToxicity, 0)));
    var injuryText = (hasCollapse ? "⚠ Ngũ tạng suy kiệt" : (organAvg > 0 ? "Tổn thương tạng " + organAvg + "%" : "Tạng phủ ổn định")) +
      " • Đan độc: " + pillTox + "%";

    var statsLeft = [
      { iconImg: "assets/ui/icons/stat-hp.png", label: "Sinh Lực", val: Math.ceil(num(g && g.maxHp, 100)) },
      { iconImg: "assets/ui/icons/stat-atk.png", label: "Công Kích", val: baseAtk },
      { iconImg: "assets/ui/icons/stat-talisman.png", label: "Tốc Độ", val: Math.round(num(raw.tocDo, num(a.tocDo, 11))) },
      { iconImg: "assets/ui/icons/stat-qi.png", label: "Bạo Kích", val: critPct + "%" }
    ];
    var statsRight = [
      { iconImg: "assets/ui/icons/stat-fire.png", label: "Căn Cốt", val: Math.round(effCanCot) },
      { iconImg: "assets/ui/icons/stat-water.png", label: "Trí Tuệ", val: Math.round(num(raw.triTue, num(a.triTue, 11))) },
      { iconImg: "assets/ui/icons/stat-cloud.png", label: "Định Lực", val: Math.round(num(raw.minhTam, num(a.minhTam, 100))) },
      { iconImg: "assets/ui/icons/stat-def.png", label: "May Mắn", val: Math.round(num(raw.mayMan, num(a.mayMan, 10))) }
    ];
    var eq = (g && g.equipped) || {};
    var allItems = typeof getUiSmAndItems === "function" ? getUiSmAndItems() : [];
    var eqObjOf = function (id) {
      if (!id) return null;
      return typeof getEquipmentById === "function" ? getEquipmentById(id) : null;
    };
    var eqName = function (id, fb) {
      if (!id) return fb;
      var eqObj = eqObjOf(id);
      if (eqObj && eqObj.name) return eqObj.name.replace(/^(VP|SM|TB):\s*/i, "");
      var it = allItems.find(function (x) { return x.id === id; });
      return it ? it.name.replace(/^(VP|SM|TB):\s*/i, "") : fb;
    };
    var eqIconOf = function (id, fallbackImg) {
      var eqObj = eqObjOf(id);
      return (eqObj && eqObj.iconImg) ? eqObj.iconImg : fallbackImg;
    };
    var shortLabel = function (s) {
      var clean = String(s || "").trim();
      return clean.length > 10 ? clean.slice(0, 9) + "…" : clean;
    };
    var headId = eq.head || eq.subWeapon || eq.ring;
    var talId = eq.talisman || eq.manual;
    var bootId = eq.boots || eq.relic;
    var equipped6 = [
      { side: "left", iconImg: eqIconOf(headId, "assets/ui/icons/eq-head.png"), label: shortLabel(eqName(headId, "Trâm Cài")), fullTitle: eqName(headId, "Trâm Cài"), filled: Boolean(headId) },
      { side: "left", iconImg: eqIconOf(eq.armor, "assets/ui/icons/eq-robe.png"), label: shortLabel(eqName(eq.armor, "Đạo Bào")), fullTitle: eqName(eq.armor, "Đạo Bào"), filled: Boolean(eq.armor) },
      { side: "left", iconImg: eqIconOf(eq.weapon, "assets/ui/icons/eq-weapon.png"), label: shortLabel(eqName(eq.weapon, "Vũ Khí")), fullTitle: eqName(eq.weapon, "Vũ Khí"), filled: Boolean(eq.weapon) },
      { side: "right", iconImg: eqIconOf(eq.artifact, "assets/ui/icons/eq-pendant.png"), label: shortLabel(eqName(eq.artifact, "Pháp Bảo")), fullTitle: eqName(eq.artifact, "Pháp Bảo"), filled: Boolean(eq.artifact) },
      { side: "right", iconImg: eqIconOf(talId, "assets/ui/icons/eq-talisman.png"), label: shortLabel(eqName(talId, "Phù / Bí")), fullTitle: eqName(talId, "Phù / Bí"), filled: Boolean(talId) },
      { side: "right", iconImg: eqIconOf(bootId, "assets/ui/icons/eq-boots.png"), label: shortLabel(eqName(bootId, "Hài / Ấn")), fullTitle: eqName(bootId, "Hài / Ấn"), filled: Boolean(bootId) }
    ];
    var hasBadge = Boolean(!isDead && (freeAttrPoints > 0 || breakthrough.canBreak || (g && g.nguyenAnhChoice === "pending")));
    return {
      realmName: realmName,
      xp: xp,
      xpReq: xpReq,
      breakthrough: breakthrough,
      freeAttrPoints: freeAttrPoints,
      allocAttrs: allocAttrs,
      derivedSummary: derivedSummary,
      secondaryInfo: {
        rootText: rootText,
        traitText: traitText,
        manualsText: manualsText,
        injuryText: injuryText
      },
      hasBadge: hasBadge,
      statsLeft: statsLeft,
      statsRight: statsRight,
      equipped6: equipped6
    };
  }

  function buildCompassView(g) {
    if (!S.compassOpen) return null;
    var rd = global.OUTER_RING_DATA, rg = global.OUTER_RING_GEN;
    if (!rd || !rg || !g) return null;
    var radius = (rd.RING_CONFIG && rd.RING_CONFIG.radius) || 6;
    var seed = Number(g.worldSeed) || 1;
    var cur = (global.PIXEL_MAP && typeof global.PIXEL_MAP.getOuterCoord === "function" ? global.PIXEL_MAP.getOuterCoord() : null)
      || g.outerPos || { cx: 0, cy: 0 };
    var curCx = Math.trunc(num(cur.cx, 0)), curCy = Math.trunc(num(cur.cy, 0));
    var discArr = Array.isArray(g.discoveredCoords) ? g.discoveredCoords : ["0,0"];
    var isQt = typeof rg.isQuyTuPath === "function" ? rg.isQuyTuPath(g) : Boolean(g.branchId === "quy-tu");
    var nowMs = Date.now();
    var cc = g.clearedChunks && typeof g.clearedChunks === "object" ? g.clearedChunks : null;
    var clearedSig = "";
    if (cc) {
      var activeCleared = [];
      var cKeys = Object.keys(cc);
      for (var ci = 0; ci < cKeys.length; ci++) {
        var ck = cKeys[ci];
        var exp = Number(cc[ck]);
        if (Number.isFinite(exp) && exp > nowMs) activeCleared.push(ck + ":" + exp);
      }
      activeCleared.sort();
      clearedSig = activeCleared.join(",");
    }
    var cacheKey = seed + "|" + curCx + "," + curCy + "|" + (isQt ? 1 : 0) + "|" + discArr.length + "|" + discArr.join(";") + "|" + clearedSig;
    if (cacheKey === S.compassCacheKey && S.compassCacheVal) return S.compassCacheVal;

    var disc = new Set(discArr);
    disc.add("0,0");
    disc.add(curCx + "," + curCy);
    var cells = [];
    var landmarks = [];
    for (var cy = -radius; cy <= radius; cy++) {
      for (var cx = -radius; cx <= radius; cx++) {
        var key = cx + "," + cy;
        var lm = rd.getLandmarkAt(cx, cy);
        var isDisc = disc.has(key);
        var isCur = cx === curCx && cy === curCy;
        var isOrigin = cx === 0 && cy === 0;
        var inDetect = isDisc || Math.max(Math.abs(cx - curCx), Math.abs(cy - curCy)) <= 2;
        var hasLinhDi = false;
        if (!lm && inDetect) {
          var ch = rg.generateChunk(seed, cx, cy);
          if (ch && rg.getVisibleLinhDiNodes(ch, isQt, g.clearedChunks, nowMs).length > 0) {
            hasLinhDi = true;
          }
        }
        cells.push({
          cx: cx, cy: cy, key: key,
          isOrigin: isOrigin,
          isCurrent: isCur,
          isDiscovered: isDisc,
          isLandmark: Boolean(lm),
          landmarkName: lm ? lm.name : "",
          minFloor: lm ? (lm.minFloor || 0) : 0,
          canTravel: Boolean(lm && isDisc && !isCur),
          hasLinhDi: hasLinhDi
        });
        if (lm && isDisc) {
          landmarks.push({ cx: cx, cy: cy, name: lm.name, minFloor: lm.minFloor || 0, isCurrent: isCur });
        }
      }
    }
    var view = {
      radius: radius,
      size: radius * 2 + 1,
      curCx: curCx,
      curCy: curCy,
      isQuyTu: isQt,
      cells: cells,
      landmarks: landmarks
    };
    S.compassCacheKey = cacheKey;
    S.compassCacheVal = view;
    return view;
  }

  function buildView() {
    var slots = [];
    for (var i = 0; i < SLOT_COUNT; i++) slots.push(slotView(i));
    var g = st();
    var loiOffer = Boolean(global.LOI_MINIGAME && typeof global.LOI_MINIGAME.canOffer === "function" && global.LOI_MINIGAME.canOffer(g));
    var loiCooldown = loiOffer && typeof global.LOI_MINIGAME.getCooldown === "function" ? global.LOI_MINIGAME.getCooldown(g) : 0;
    return {
      snap: S.snap || fallbackSnap(g), marks: S.marks, slots: slots, tab: S.tab, tabs: TABS,
      loiOffer: loiOffer,
      loiCooldown: loiCooldown,
      hubTabs: HUB_TABS,
      jumpTabs: JUMP_TABS,
      hubMeta: buildHubMeta(g),
      linhDien: buildLinhDienView(g),
      skillOptions: listCandidates("skill"),
      consumableOptions: listCandidates("consumable"),
      overlayOpen: runtime.hudOverlayOpen,
      compassOpen: S.compassOpen,
      compassView: buildCompassView(g),
      isFullscreen: isFullscreen(),
      fsSupported: isFullscreenSupported(),
      titleId: resolveTitleLabel(g) || null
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
    var sv = slotView(idx);
    if (sv.disabled) return false;
    var cd = SLOT_CD[idx === ATTACK_SLOT ? "attack" : idx < 3 ? "skill" : "consumable"];
    if (idx === ATTACK_SLOT) {
      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.triggerAttackAnim === "function") global.PIXEL_MAP.triggerAttackAnim();
      if (typeof performNormalAttack === "function") performNormalAttack();
    } else {
      var id = idx >= 4 ? (Array.isArray(g.quickSlots) ? g.quickSlots[idx - 4] : null) : (Array.isArray(g.hudQuickSlots) ? g.hudQuickSlots[idx] : null);
      if (!id || typeof useSmOrItem !== "function") return false;
      useSmOrItem(id);
    }
    S.cd[idx] = cd;
    S.cdMax[idx] = cd;
    render();
    return true;
  }

  function stopLinhDienTimer() {
    if (S.ldTimer) {
      clearInterval(S.ldTimer);
      S.ldTimer = null;
    }
  }
  function manageLinhDienTimer() {
    var vis = typeof document === "undefined" || document.visibilityState === "visible";
    var shouldRun = S.attached && runtime.hudOverlayOpen && S.tab === "garden" && vis;
    if (shouldRun && !S.ldTimer) {
      S.ldTimer = setInterval(function () {
        if (!S.attached || !runtime.hudOverlayOpen || S.tab !== "garden" || (typeof document !== "undefined" && document.visibilityState !== "visible")) {
          stopLinhDienTimer();
          return;
        }
        var g = st();
        if (g && global.LINH_DIEN_ENGINE) global.LINH_DIEN_ENGINE.syncPlots(g);
        render();
      }, 1000);
    } else if (!shouldRun && S.ldTimer) {
      stopLinhDienTimer();
    }
  }

  function runLdAction(fn) {
    var g = st();
    if (!g || !global.LINH_DIEN_ENGINE) return { ok: false, msg: "Linh Điền chưa sẵn sàng." };
    var res = fn(g, global.LINH_DIEN_ENGINE);
    S.ldNotice = res && res.msg ? res.msg : "";
    render();
    if (typeof global.render === "function") {
      try { global.render(); } catch (_) {}
    }
    return res;
  }

  function notifyEmbeddedTab(id) {
    if (typeof CLOUD_UI !== "undefined" && typeof CLOUD_UI.onTabChange === "function") CLOUD_UI.onTabChange(id);
    if (typeof MARKET_UI !== "undefined" && typeof MARKET_UI.onTabChange === "function") MARKET_UI.onTabChange(id);
    if (typeof MIND_METHODS_UI !== "undefined" && typeof MIND_METHODS_UI.onTabChange === "function") MIND_METHODS_UI.onTabChange(id);
    if (typeof DIFFICULTY_UI !== "undefined" && typeof DIFFICULTY_UI.onTabChange === "function") DIFFICULTY_UI.onTabChange(id);
  }

  function syncStatusAddons() {
    var g = st();
    if (!g) return;
    if (typeof NGU_QUY_SYSTEM !== "undefined" && typeof NGU_QUY_SYSTEM.render === "function") {
      NGU_QUY_SYSTEM.render(g);
    }
    if (typeof ORGAN_SYSTEM !== "undefined" && typeof ORGAN_SYSTEM.render === "function") {
      ORGAN_SYSTEM.render(g);
    }
    if (typeof document !== "undefined") {
      var nqBlock = document.getElementById("ngu-quy-block");
      var nqHint = document.getElementById("hv-nguquy-locked-hint");
      if (nqHint) nqHint.hidden = !(nqBlock && nqBlock.hidden);
    }
  }

  function cancelDongPhuMinigames() {
    var g = st();
    if (typeof DIFFICULTY_SYSTEM !== "undefined" && typeof DIFFICULTY_SYSTEM.cancelAlchemyBeat === "function") {
      DIFFICULTY_SYSTEM.cancelAlchemyBeat();
    }
    if (typeof FLAMES_SYSTEM !== "undefined" && typeof FLAMES_SYSTEM.cancelMinigame === "function") {
      var fmg = typeof FLAMES_SYSTEM.getMinigameState === "function" ? FLAMES_SYSTEM.getMinigameState() : null;
      if (fmg && fmg.active) {
        FLAMES_SYSTEM.cancelMinigame(g, typeof global.addLog === "function" ? global.addLog : null);
      }
    }
  }

  function openLoiMinigame() {
    var g = st();
    if (!g || !global.LOI_MINIGAME || typeof global.LOI_MINIGAME.canOffer !== "function" || !global.LOI_MINIGAME.canOffer(g)) {
      showMapGuardToast("Hiện không thể mở Hứng Lôi Dịch.");
      return false;
    }
    if (runtime.hudOverlayOpen) setOverlay(false);
    if (typeof global.LOI_MINIGAME.openPanel === "function") {
      return global.LOI_MINIGAME.openPanel(g);
    }
    return false;
  }

  function setTab(id) {
    if (!TABS.some(function (t) { return t.id === id; })) return;
    var prevTab = S.tab;
    if (prevTab === "dongphu" && id !== "dongphu") {
      cancelDongPhuMinigames();
    }
    S.tab = id;
    if (id === "garden") {
      var g = st();
      if (g && global.LINH_DIEN_ENGINE) global.LINH_DIEN_ENGINE.syncPlots(g);
    }
    manageLinhDienTimer();
    render();
    if (id === "status") syncStatusAddons();
    notifyEmbeddedTab(id);
  }

  function setOverlay(open) {
    open = Boolean(open);
    if (runtime.hudOverlayOpen === open) return;
    runtime.hudOverlayOpen = open;
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("hv-hub-open", open);
    }
    var actBtn = typeof document !== "undefined" ? document.getElementById("hv-pm-act") : null;
    if (actBtn && open) {
      actBtn.hidden = true;
      actBtn.disabled = true;
    }
    if (open) {
      S.tab = "profile"; // mặc định tab profile
      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") global.PIXEL_MAP.clearKeys();
    } else {
      cancelDongPhuMinigames();
      S.ldNotice = "";
    }
    manageLinhDienTimer();
    render();
  }
  function toggleOverlay() { setOverlay(!runtime.hudOverlayOpen); }

  function openHubTab(tabId) {
    if (!S.attached) return false;
    var target = TABS.some(function (t) { return t.id === tabId; }) ? tabId : "profile";
    S.tab = target;
    if (!runtime.hudOverlayOpen) {
      runtime.hudOverlayOpen = true;
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.add("hv-hub-open");
      }
      var actBtn = typeof document !== "undefined" ? document.getElementById("hv-pm-act") : null;
      if (actBtn) {
        actBtn.hidden = true;
        actBtn.disabled = true;
      }
      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") global.PIXEL_MAP.clearKeys();
    }
    if (target === "garden") {
      var g = st();
      if (g && global.LINH_DIEN_ENGINE) global.LINH_DIEN_ENGINE.syncPlots(g);
    }
    manageLinhDienTimer();
    render();
    if (target === "status") syncStatusAddons();
    notifyEmbeddedTab(target);
    return true;
  }

  function jumpTab(tabId) {
    if (!tabId) return false;
    return openHubTab(tabId);
  }

  // Gán ô: chỉ cho phép 0..2 và 4..6; lưu vào gameState.hudQuickSlots và đồng bộ quickSlots[0..2].
  function assignSlot(idx, itemId) {
    var g = st();
    idx = Math.floor(num(idx, -1));
    if (!g || idx === ATTACK_SLOT || idx < 0 || idx >= SLOT_COUNT) return false;
    if (!Array.isArray(g.hudQuickSlots) || g.hudQuickSlots.length !== SLOT_COUNT) {
      g.hudQuickSlots = new Array(SLOT_COUNT).fill(null);
    }
    var val = itemId || null;
    g.hudQuickSlots[idx] = val;
    if (idx >= 4) {
      if (!Array.isArray(g.quickSlots) || g.quickSlots.length !== 3) g.quickSlots = [null, null, null];
      g.quickSlots[idx - 4] = val;
    }
    if (typeof saveGameState === "function") saveGameState(g);
    render();
    return true;
  }

  // Chủ động bấm "Gợi ý tự điền ô trống": chỉ điền ô 4..6 đang null, không ghi đè ô đã chọn.
  function autofillEmptyConsumables() {
    var g = st();
    if (!g) return false;
    if (!Array.isArray(g.hudQuickSlots) || g.hudQuickSlots.length !== SLOT_COUNT) {
      g.hudQuickSlots = new Array(SLOT_COUNT).fill(null);
    }
    if (!Array.isArray(g.quickSlots) || g.quickSlots.length !== 3) g.quickSlots = [null, null, null];
    var opts = listCandidates("consumable");
    var prio = typeof QUICK_USE_PRIORITY_AUTO !== "undefined" && Array.isArray(QUICK_USE_PRIORITY_AUTO) ? QUICK_USE_PRIORITY_AUTO : [];
    var used = new Set(g.quickSlots.filter(Boolean));
    var changed = false;
    for (var k = 0; k < 3; k++) {
      if (g.quickSlots[k]) continue;
      var pick = prio.find(function (pid) { return !used.has(pid) && opts.some(function (o) { return o.id === pid; }); })
        || (opts.find(function (o) { return !used.has(o.id); }) || {}).id || null;
      if (pick) {
        g.quickSlots[k] = pick;
        g.hudQuickSlots[4 + k] = pick;
        used.add(pick);
        changed = true;
      }
    }
    if (changed) {
      if (typeof saveGameState === "function") saveGameState(g);
      render();
    }
    return changed;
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

  var mapToastTimer = null;
  function showMapGuardToast(msg) {
    if (!msg || typeof document === "undefined") return;
    var toast = document.getElementById("nv-feedback-toast");
    if (toast) {
      toast.textContent = msg;
      toast.classList.remove("is-visible");
      void toast.offsetWidth;
      toast.classList.add("is-visible");
      if (mapToastTimer) clearTimeout(mapToastTimer);
      mapToastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 2400);
    }
    if (typeof addLog === "function") addLog("[Bản Đồ] " + msg);
  }

  function getMapOpenGuardReason(g) {
    if (!g) return "";
    if (g.isDead || Number(g.hp) <= 0) return "Đã tử vong, không thể mở bản đồ.";
    if (g.inCombat || (g.currentFoe && Number(g.currentFoe.hp || 0) > 0)) return "Đang giao chiến, không thể mở bản đồ!";
    if (g.activeMinigame) return "Đang làm minigame, không thể mở bản đồ!";
    if (Number(g.devouredTurnsLeft || 0) > 0) return "Đang bị Quỷ Dị Thôn Phệ (" + g.devouredTurnsLeft + " lượt), không thể mở bản đồ!";
    return "";
  }

  function toggleMapDrawer() {
    if (typeof document === "undefined") return false;
    var mapBody = document.getElementById("map-zone-collapsible-body");
    if (!mapBody) return false;
    var isOpen = !mapBody.classList.contains("is-collapsed");
    if (isOpen) {
      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.closeMapDrawer === "function") {
        global.PIXEL_MAP.closeMapDrawer();
      } else {
        mapBody.classList.add("is-collapsed");
        var tbClose = document.getElementById("btn-toggle-map");
        if (tbClose) { tbClose.setAttribute("aria-expanded", "false"); tbClose.textContent = "Mở rộng"; }
        if (document.body) document.body.classList.remove("hv-map-drawer-open");
      }
      return true;
    }
    var reason = getMapOpenGuardReason(st());
    if (reason) {
      showMapGuardToast(reason);
      return false;
    }
    if (runtime.hudOverlayOpen) setOverlay(false);
    if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") global.PIXEL_MAP.clearKeys();
    if (typeof global.renderWorldMap === "function") {
      try { global.renderWorldMap(); } catch (_) {}
    }
    mapBody.classList.remove("is-collapsed");
    var tbOpen = document.getElementById("btn-toggle-map");
    if (tbOpen) { tbOpen.setAttribute("aria-expanded", "true"); tbOpen.textContent = "Thu gọn"; }
    if (global.PIXEL_MAP && typeof global.PIXEL_MAP.syncMapDrawerState === "function") {
      global.PIXEL_MAP.syncMapDrawerState();
    } else if (document.body) {
      document.body.classList.add("hv-map-drawer-open");
    }
    return true;
  }

  function isFullscreenSupported() {
    if (typeof document === "undefined") return false;
    var el = document.documentElement;
    return Boolean(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      (el && (typeof el.requestFullscreen === "function" || typeof el.webkitRequestFullscreen === "function"))
    );
  }

  function isFullscreen() {
    if (typeof document === "undefined") return false;
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function toggleFullscreen(enterOnly) {
    if (typeof document === "undefined") return false;
    try {
      var fs = isFullscreen();
      if (enterOnly && fs) return true;
      if (!fs) {
        var el = document.documentElement;
        if (el && typeof el.requestFullscreen === "function") {
          var p = el.requestFullscreen({ navigationUI: "hide" });
          if (p && typeof p.catch === "function") p.catch(function () {});
          return true;
        }
        if (el && typeof el.webkitRequestFullscreen === "function") {
          el.webkitRequestFullscreen();
          return true;
        }
      } else if (!enterOnly) {
        if (typeof document.exitFullscreen === "function") {
          var p2 = document.exitFullscreen();
          if (p2 && typeof p2.catch === "function") p2.catch(function () {});
          return true;
        }
        if (typeof document.webkitExitFullscreen === "function") {
          document.webkitExitFullscreen();
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function onFullscreenChange() {
    render();
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(function () {
        if (global.PIXEL_MAP && typeof global.PIXEL_MAP.handleResize === "function") {
          global.PIXEL_MAP.handleResize();
        }
      });
    }
  }

  function setCompassOpen(open) {
    open = Boolean(open);
    if (S.compassOpen === open) return open;
    if (open) {
      var reason = getMapOpenGuardReason(st());
      if (reason) {
        showMapGuardToast(reason);
        return false;
      }
      if (runtime.hudOverlayOpen) setOverlay(false);
      if (global.PIXEL_MAP && typeof global.PIXEL_MAP.clearKeys === "function") global.PIXEL_MAP.clearKeys();
    }
    S.compassOpen = open;
    runtime.compassOpen = open;
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("hv-compass-open", open);
    }
    render();
    return open;
  }

  function toggleCompassGrid() {
    return setCompassOpen(!S.compassOpen);
  }

  function compassTravel(cx, cy) {
    var g = st();
    var reason = getMapOpenGuardReason(g);
    if (reason) {
      showMapGuardToast(reason);
      return false;
    }
    var rd = global.OUTER_RING_DATA;
    var lm = rd && typeof rd.getLandmarkAt === "function" ? rd.getLandmarkAt(cx, cy) : null;
    if (!lm) return false;
    var disc = Array.isArray(g && g.discoveredCoords) ? g.discoveredCoords : ["0,0"];
    var key = Math.trunc(cx) + "," + Math.trunc(cy);
    if (key !== "0,0" && disc.indexOf(key) === -1) return false;
    setCompassOpen(false);
    if (global.PIXEL_MAP && typeof global.PIXEL_MAP.travelToCoord === "function") {
      var ok = global.PIXEL_MAP.travelToCoord(lm.cx, lm.cy, { instant: true });
      if (ok && typeof addLog === "function") addLog("[La Bàn] Dịch chuyển nhanh tới " + lm.name + " [" + lm.cx + ", " + lm.cy + "].");
      return ok;
    }
    return false;
  }

  function onProfileBreakthrough() {
    var g = st();
    if (!g || typeof performBreakthrough !== "function") return false;
    performBreakthrough();
    S.snap = fallbackSnap(st());
    render();
    if (typeof global.render === "function") {
      try { global.render(); } catch (_) {}
    }
    return true;
  }

  function onProfileAddAttr(key, delta) {
    var g = st();
    if (!g || !key || typeof adjustFreeAttr !== "function") return 0;
    var step = Math.max(1, Math.floor(num(delta, 1)));
    var spent = adjustFreeAttr(key, step);
    S.snap = fallbackSnap(st());
    render();
    if (typeof global.render === "function") {
      try { global.render(); } catch (_) {}
    }
    return spent;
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
      onToggleMap: toggleCompassGrid,
      onCloseCompass: function () { setCompassOpen(false); },
      onCompassTravel: compassTravel,
      onOpenZoneList: function () { setCompassOpen(false); toggleMapDrawer(); },
      onToggleFullscreen: function () { toggleFullscreen(false); },
      onOpenLoiMinigame: openLoiMinigame,
      onAssign: assignSlot,
      onAutofill: autofillEmptyConsumables,
      onJumpTab: jumpTab,
      onProfileBreakthrough: onProfileBreakthrough,
      onProfileAddAttr: onProfileAddAttr,
      onLdSelectSeed: function (seedId) { if (seedId) { S.ldSelectedSeed = seedId; render(); } },
      onLdUnlock: function (idx) { return runLdAction(function (g, E) { return E.unlockPlot(g, idx); }); },
      onLdPlant: function (idx, seedId) { return runLdAction(function (g, E) { return E.plantSeed(g, idx, seedId || S.ldSelectedSeed); }); },
      onLdWater: function (idx) { return runLdAction(function (g, E) { return E.waterPlot(g, idx); }); },
      onLdPurify: function (idx) { return runLdAction(function (g, E) { return E.purifyPlot(g, idx); }); },
      onLdHarvest: function (idx) { return runLdAction(function (g, E) { return E.harvestPlot(g, idx); }); }
    });
    S.attached = true;
    S.tab = "profile";
    syncStatusAddons();
    PM.setLegacyDPadHidden(true);
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.add("hv-single-shell", "hv-fullscreen-map");
    }
    listen(global, "keydown", function (ev) {
      if (isTyping(ev) || ev.repeat) return;
      if (ev.code === "KeyP") { toggleOverlay(); ev.preventDefault(); }
      else if (ev.code === "Escape" && S.compassOpen) setCompassOpen(false);
      else if (ev.code === "Escape" && runtime.hudOverlayOpen) setOverlay(false);
      else if (/^Digit[1-7]$/.test(ev.code)) onUseSlot(Number(ev.code.slice(5)) - 1);
    });
    listen(document, "fullscreenchange", onFullscreenChange);
    listen(document, "webkitfullscreenchange", onFullscreenChange);
    listen(global, "resize", onFullscreenChange);
    listen(document, "visibilitychange", function () {
      if (document.visibilityState === "visible") {
        var g = st();
        if (g && global.LINH_DIEN_ENGINE) global.LINH_DIEN_ENGINE.syncPlots(g);
        render();
      }
      manageLinhDienTimer();
    });
    listen(global, "pagehide", detach);
    render();
    return true;
  }

  function detach() {
    stopLinhDienTimer();
    if (mapToastTimer) { clearTimeout(mapToastTimer); mapToastTimer = null; }
    clearListeners();
    runtime.hudOverlayOpen = false;
    runtime.compassOpen = false;
    S.compassOpen = false;
    S.compassCacheKey = "";
    S.compassCacheVal = null;
    if (global.PIXEL_MAP && typeof global.PIXEL_MAP.disconnectMapDrawerObserver === "function") {
      global.PIXEL_MAP.disconnectMapDrawerObserver();
    }
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.remove("hv-fullscreen-map", "hv-hub-open", "hv-map-drawer-open", "hv-compass-open");
    }
    if (global.HUD2D_UI) global.HUD2D_UI.destroy();
    if (global.PIXEL_MAP && global.PIXEL_MAP.setLegacyDPadHidden) global.PIXEL_MAP.setLegacyDPadHidden(false);
    S.attached = false;
    S.root = null;
    S.marks = [];
  }

  global.HUD2D_CONTROLLER = {
    attach: attach, detach: detach, flush: flush, onUseSlot: onUseSlot,
    setTab: setTab, setOverlay: setOverlay, toggleOverlay: toggleOverlay, toggleMapDrawer: toggleMapDrawer,
    setCompassOpen: setCompassOpen, toggleCompassGrid: toggleCompassGrid, compassTravel: compassTravel,
    isCompassOpen: function () { return Boolean(S.compassOpen); },
    toggleFullscreen: toggleFullscreen, isFullscreen: isFullscreen,
    openHubTab: openHubTab, assignSlot: assignSlot, autofillEmptyConsumables: autofillEmptyConsumables, jumpTab: jumpTab,
    buildHubMeta: buildHubMeta,
    onProfileBreakthrough: onProfileBreakthrough,
    onProfileAddAttr: onProfileAddAttr,
    isAttached: function () { return S.attached; },
    isLinhDienTimerActive: function () { return Boolean(S.ldTimer); }
  };
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attach, { once: true });
    else attach();
  }
})(typeof window !== "undefined" ? window : globalThis);
