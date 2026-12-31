/*
 * js/craft-brew-adapter.js — Adapter Ủ Rượu Thủ Công 2 Nhịp (Khuấy → Trám Bùn & Dán Phong → Chốt) (Gói 4.2b, ?v=9.15.0)
 * - Đăng ký qua CRAFT_STAGE.registerCraftAdapter("brew", adapter).
 * - Đọc toàn bộ thông số từ CRAFT_CONFIG.BREW (không hard-code).
 * - Fallback Canvas 2D sạch nếu bất kỳ ảnh WebP nào tải lỗi.
 */
(function (root, factory) {
  var exported = factory(root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.CRAFT_BREW_ADAPTER = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (global) {
  "use strict";

  var TWO_PI = Math.PI * 2;

  function getCfg() {
    return (global && global.CRAFT_CONFIG) || null;
  }

  function normAngle(a) {
    var x = a % TWO_PI;
    return x < 0 ? x + TWO_PI : x;
  }

  function angleDiff(a, b) {
    var d = Math.abs(normAngle(a) - normAngle(b));
    return d > Math.PI ? TWO_PI - d : d;
  }

  function resolveItemName(id) {
    if (!id) return "";
    if (global && global.BREWING_DATA && typeof global.BREWING_DATA.getItemById === "function") {
      var bi = global.BREWING_DATA.getItemById(id);
      if (bi && bi.name) return bi.name;
    }
    if (global && global.ALCHEMY_SYSTEM && typeof global.ALCHEMY_SYSTEM.resolveHerbDef === "function") {
      var hd = global.ALCHEMY_SYSTEM.resolveHerbDef(id);
      if (hd && hd.name) return hd.name;
    }
    return String(id);
  }

  function renderIconHtml(id, alt) {
    if (global && global.HV_ICON_REGISTRY && typeof global.HV_ICON_REGISTRY.renderIcon === "function") {
      return global.HV_ICON_REGISTRY.renderIcon(id, { size: 22, rarity: "Trung", alt: alt || id });
    }
    return "";
  }

  function evaluateCraftResult(stirScore, sealCoverage, recipe) {
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { STIR_MAX_POINTS: 60, SEAL_MAX_POINTS: 40, SEAL_MIN_COVERAGE: 0.75, SEAL_FULL_COVERAGE: 0.96, EXEMPT_TRUONG_NIEN_IDS: ["hu-tuu-chua"] };
    var sPts = Math.max(0, Math.min(brewCfg.STIR_MAX_POINTS, Math.round(Number(stirScore || 0))));
    var cov = Math.max(0, Math.min(1, Number(sealCoverage || 0)));
    var sealRatio = cov >= brewCfg.SEAL_FULL_COVERAGE
      ? 1
      : Math.max(0, Math.min(1, cov / Math.max(0.1, brewCfg.SEAL_FULL_COVERAGE)));
    var sealPts = Math.round(sealRatio * brewCfg.SEAL_MAX_POINTS);
    var total = Math.max(0, Math.min(100, sPts + sealPts));
    var tierDef = cfg ? cfg.resolveQualityTier(total) : { id: "normal", label: "Bình Thường", bonusAgeMs: 0, diBienResist: 0, color: "#cbd5e1", stampColor: "#8b5a2b", stampMark: "Thường" };
    var isExempt = Boolean(recipe && brewCfg.EXEMPT_TRUONG_NIEN_IDS.indexOf(recipe.outputId) !== -1);
    return {
      score: total,
      stirScore: sPts,
      sealScore: sealPts,
      sealCoverage: Math.round(cov * 100),
      tier: tierDef.id,
      label: tierDef.label,
      bonusAgeMs: isExempt ? 0 : tierDef.bonusAgeMs,
      diBienResist: isExempt ? 0 : tierDef.diBienResist,
      exemptTruongNien: isExempt,
      color: tierDef.color,
      stampColor: tierDef.stampColor,
      stampMark: tierDef.stampMark,
      mode: "manual"
    };
  }

  function computeLayout(w, h) {
    var minDim = Math.min(w, h);
    var vatR = Math.max(66, Math.min(124, Math.floor(minDim * 0.34)));
    return {
      cx: Math.round(w * 0.5),
      cy: Math.round(h * 0.52),
      vatR: vatR,
      innerR: vatR * 0.54,
      rimR: vatR * 0.76,
      ringR: vatR * 1.15
    };
  }

  function buildIngredientsHtml(recipe, esc) {
    if (!recipe) return "";
    var yName = resolveItemName(recipe.yeastId);
    var hName = resolveItemName(recipe.herbId);
    return '<div class="hv-craft-ing-row">' +
      '<span class="hv-craft-ing-chip">' + renderIconHtml(recipe.yeastId, yName) + "<span>" + esc(yName) + "</span></span>" +
      '<span class="hv-craft-ing-chip">' + renderIconHtml(recipe.herbId, hName) + "<span>" + esc(hName) + "</span></span>" +
      "</div>";
  }

  function renderDock(rt) {
    var st = rt.state;
    var esc = rt.helpers.escHtml;
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { STIR_BEATS: 3, SEAL_MIN_COVERAGE: 0.75 };
    var p = st.phase;

    var p1Cls = p === "stir" ? "is-active" : "is-done";
    var p2Cls = p === "seal" ? "is-active" : (p === "result" ? "is-done" : "");
    var p3Cls = p === "result" ? "is-active" : "";

    var phasesHtml =
      '<div class="hv-craft-phases">' +
        '<div class="hv-craft-pill ' + p1Cls + '">1. Khuấy</div>' +
        '<div class="hv-craft-pill ' + p2Cls + '">2. Trám</div>' +
        '<div class="hv-craft-pill ' + p3Cls + '">3. Đặt Vò</div>' +
      "</div>";

    var ingHtml = buildIngredientsHtml(st.recipe, esc);

    if (p === "stir") {
      var doneCount = st.beatsDone;
      var totalBeats = brewCfg.STIR_BEATS;
      var prompt = st.transitionTimer > 0
        ? "Men đã hòa quyện đều — chuẩn bị trám bùn miệng chum..."
        : ("Chạm bàn ủ, bấm <b>Khuấy</b> hoặc nhấn <b>Space</b> khi kim qua <b>vùng xanh</b> (" + doneCount + "/" + totalBeats + " nhịp).");
      var btnDisabled = st.transitionTimer > 0 ? "disabled" : "";
      rt.helpers.setDockHtml(
        phasesHtml +
        ingHtml +
        '<div class="hv-craft-prompt">' + prompt + "</div>" +
        '<div class="hv-craft-btn-row">' +
          '<button type="button" class="hv-craft-btn is-primary" data-craft-action="stir" ' + btnDisabled + '>🥄 Khuấy (' + doneCount + "/" + totalBeats + ")</button>" +
        "</div>"
      );
      return;
    }

    if (p === "seal") {
      var covPct = Math.round(st.sealCoverage * 100);
      var readyStamp = st.sealCoverage >= brewCfg.SEAL_MIN_COVERAGE;
      var promptSeal = readyStamp
        ? ("Miệng chum đã kín <b>" + covPct + "%</b>! Chạm vào giữa miệng chum hoặc bấm <b>Dán Phong</b> để chốt mẻ.")
        : ("Giữ &amp; kéo ngón tay quanh mép miệng chum để trám bùn kín (<b>" + covPct + "%</b> / tối thiểu 75%).");
      rt.helpers.setDockHtml(
        phasesHtml +
        ingHtml +
        '<div class="hv-craft-prompt">' + promptSeal + "</div>" +
        '<div class="hv-craft-btn-row">' +
          '<button type="button" class="hv-craft-btn ' + (readyStamp ? "is-seal" : "") + '" data-craft-action="stamp" ' + (readyStamp ? "" : "disabled") + ">" +
            (readyStamp ? "🏮 Dán Phong Chốt Mẻ" : ("Trám Bùn Kín Mép (" + covPct + "%)")) +
          "</button>" +
        "</div>"
      );
      return;
    }

    // phase === "result"
    var res = st.result;
    var bonusMin = Math.round(Number(res.bonusAgeMs || 0) / 60000);
    var resistPct = Math.round(Number(res.diBienResist || 0) * 100);
    var bonusLine = res.exemptTruongNien
      ? "Hủ Tửu Chua miễn Trường Niên (+0p, 0% kháng Dị Biến)."
      : ("Thưởng gắn vào vò: <b>+" + bonusMin + " phút</b> Trường Niên • Giảm rủi ro Dị Biến <b>-" + resistPct + "%</b>.");
    var masteryNote = res.tier === "perfect"
      ? '<div style="color:#fbbf24;font-size:11px;">✦ Đạt Hoàn Hảo: +1 tiến độ Quen Tay cho công thức này!</div>'
      : "";

    rt.helpers.setDockHtml(
      phasesHtml +
      '<div class="hv-craft-result-card">' +
        '<div class="hv-craft-result-top">' +
          '<span>Xếp hạng: <strong style="color:' + esc(res.color) + ';">' + esc(res.label) + "</strong></span>" +
          '<span class="hv-craft-score-badge" style="color:' + esc(res.color) + ';">' + res.score + "/100</span>" +
        "</div>" +
        '<div style="color:#d6cbb2;">' + bonusLine + "</div>" +
        masteryNote +
      "</div>" +
      '<div class="hv-craft-btn-row">' +
        '<button type="button" class="hv-craft-btn is-primary" data-craft-action="confirm">🍶 Đặt Vò</button>' +
      "</div>"
    );
  }

  function handleStirBeat(rt) {
    var st = rt.state;
    if (st.phase !== "stir" || st.transitionTimer > 0) return;
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { STIR_BEATS: 3, STIR_PERFECT_PTS: 20, STIR_GOOD_PTS: 14, STIR_MISS_PTS: 5 };
    var diff = st.difficulty;
    var dist = angleDiff(st.needleAngle, st.greenCenter);
    var lay = computeLayout(rt.viewW, rt.viewH);

    rt.helpers.playSfx("stir");
    st.swirlSpeed = Math.min(9.5, st.swirlSpeed + 3.6);
    st.spoonDip = 1.0;

    if (dist <= diff.perfectCenterRad * 0.5) {
      st.stirScore += brewCfg.STIR_PERFECT_PTS;
      rt.helpers.playSfx("green");
      rt.helpers.triggerJuice({ hitstop: true, shake: 5.5 });
      rt.helpers.spawnParticles(lay.cx, lay.cy, 14, { color: "#fbbf24", speedMin: 45, speedMax: 130, rMax: 5.5 });
      rt.helpers.addFloatingText("Tuyệt Hảo!", lay.cx, lay.cy - lay.vatR * 0.45, "#fbbf24");
    } else if (dist <= diff.greenArcRad * 0.5) {
      st.stirScore += brewCfg.STIR_GOOD_PTS;
      rt.helpers.playSfx("green");
      rt.helpers.triggerJuice({ hitstop: false, shake: 3.0 });
      rt.helpers.spawnParticles(lay.cx, lay.cy, 10, { color: "#6ee7b7", speedMin: 35, speedMax: 105, rMax: 4.5 });
      rt.helpers.addFloatingText("Chuẩn Nhịp!", lay.cx, lay.cy - lay.vatR * 0.45, "#6ee7b7");
    } else {
      st.stirScore += brewCfg.STIR_MISS_PTS;
      rt.helpers.playSfx("miss");
      rt.helpers.triggerJuice({ hitstop: false, shake: 2.0 });
      rt.helpers.spawnParticles(lay.cx, lay.cy, 6, { color: "#94a3b8", speedMin: 20, speedMax: 65, rMax: 3.5 });
      rt.helpers.addFloatingText("Lệch Nhịp", lay.cx, lay.cy - lay.vatR * 0.45, "#cbd5e1");
    }

    st.beatsDone += 1;
    st.needleDir *= -1;
    // Shift next green zone smoothly by ~110°–160°
    st.greenCenter = normAngle(st.greenCenter + 2.05 + (st.beatsDone * 0.42));

    if (st.beatsDone >= brewCfg.STIR_BEATS) {
      st.transitionTimer = 0.45;
    }
    renderDock(rt);
  }

  function smearAtPoint(rt, pt) {
    var st = rt.state;
    if (st.phase !== "seal") return;
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { SEAL_SEGMENTS: 36, SEAL_CORRIDOR_MIN_PX: 42, SEAL_CORRIDOR_RATIO: 0.30, SEAL_MIN_COVERAGE: 0.75 };
    var lay = computeLayout(rt.viewW, rt.viewH);
    var dx = pt.x - lay.cx;
    var dy = pt.y - lay.cy;
    var dist = Math.hypot(dx, dy);
    var corridorHalf = Math.max((brewCfg.SEAL_CORRIDOR_MIN_PX || 42) * 0.5, lay.vatR * (brewCfg.SEAL_CORRIDOR_RATIO || 0.30));

    if (Math.abs(dist - lay.rimR) > corridorHalf) return;

    var ang = normAngle(Math.atan2(dy, dx));
    st.clayCursorAng = ang;
    st.clayCursorActive = true;

    var segs = brewCfg.SEAL_SEGMENTS || 36;
    var segIdx = Math.floor((ang / TWO_PI) * segs) % segs;

    // Fill small arc including interpolated segments from previous drag angle so fast swipes never leave gaps
    var indices = [segIdx, (segIdx + 1) % segs, (segIdx + segs - 1) % segs];
    if (st.lastSealSeg != null) {
      var diff = segIdx - st.lastSealSeg;
      if (diff > segs / 2) diff -= segs;
      if (diff < -segs / 2) diff += segs;
      var steps = Math.min(8, Math.abs(diff));
      var stepDir = diff >= 0 ? 1 : -1;
      for (var s = 1; s < steps; s++) {
        indices.push((st.lastSealSeg + stepDir * s + segs) % segs);
      }
    }
    st.lastSealSeg = segIdx;

    var newlyFilled = 0;
    for (var i = 0; i < indices.length; i++) {
      var idx = indices[i];
      if (!st.sealedMask[idx]) {
        st.sealedMask[idx] = 1;
        newlyFilled += 1;
      }
    }

    if (newlyFilled > 0) {
      var filled = 0;
      for (var k = 0; k < segs; k++) filled += st.sealedMask[k];
      var prevReady = st.sealCoverage >= brewCfg.SEAL_MIN_COVERAGE;
      st.sealCoverage = filled / segs;
      rt.helpers.playSfx("clay");
      rt.helpers.spawnParticles(
        lay.cx + Math.cos(ang) * lay.rimR,
        lay.cy + Math.sin(ang) * lay.rimR,
        3,
        { color: "#9c6644", speedMin: 18, speedMax: 52, rMin: 2, rMax: 4, lifeMin: 0.25, lifeMax: 0.45 }
      );
      if (!prevReady && st.sealCoverage >= brewCfg.SEAL_MIN_COVERAGE) {
        rt.helpers.playSfx("green");
        rt.helpers.addFloatingText("Đủ Kín! Dán Phong!", lay.cx, lay.cy - lay.vatR * 0.45, "#fbbf24");
      }
      renderDock(rt);
    }
  }

  function handleStampSeal(rt) {
    var st = rt.state;
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { SEAL_MIN_COVERAGE: 0.75 };
    if (st.phase !== "seal" || st.sealCoverage < brewCfg.SEAL_MIN_COVERAGE) return;

    var lay = computeLayout(rt.viewW, rt.viewH);
    st.result = evaluateCraftResult(st.stirScore, st.sealCoverage, st.recipe);
    st.phase = "result";
    st.stampAnim = 0.01;

    rt.helpers.playSfx("stamp");
    rt.helpers.triggerJuice({ hitstop: true, shake: st.result.tier === "perfect" ? 7.5 : 4.5 });
    if (typeof rt.helpers.clearFloatingTexts === "function") rt.helpers.clearFloatingTexts();
    rt.helpers.spawnParticles(lay.cx, lay.cy, st.result.tier === "perfect" ? 22 : 12, {
      color: st.result.color,
      speedMin: 40,
      speedMax: 155,
      rMin: 2.5,
      rMax: 5.5,
      lifeMin: 0.45,
      lifeMax: 0.9
    });
    if (st.result.tier === "perfect") {
      rt.helpers.playSfx("perfect");
      rt.helpers.addFloatingText("HOÀN HẢO!", lay.cx, Math.max(26, lay.cy - lay.vatR * 0.95), "#fbbf24");
    } else {
      rt.helpers.addFloatingText(st.result.label + "!", lay.cx, Math.max(26, lay.cy - lay.vatR * 0.95), st.result.color);
    }
    renderDock(rt);
  }

  // === CANVAS RENDER HELPERS (0 shadowBlur, full Canvas 2D fallbacks) ===
  function drawBackground(rt, g, w, h, assets) {
    var bgImg = rt.helpers.getReadyImage(assets.benchBg);
    if (bgImg) {
      var iw = bgImg.naturalWidth;
      var ih = bgImg.naturalHeight;
      var scale = Math.max(w / iw, h / ih);
      var dw = iw * scale;
      var dh = ih * scale;
      g.drawImage(bgImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      g.fillStyle = "rgba(10, 9, 8, 0.24)";
      g.fillRect(0, 0, w, h);
    } else {
      // Dark wooden workbench Canvas 2D fallback
      var grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#1d1712");
      grd.addColorStop(0.5, "#281e16");
      grd.addColorStop(1, "#14100d");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(12, 9, 6, 0.45)";
      g.lineWidth = 2;
      for (var y = 24; y < h; y += 36) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
    }

    // Offscreen radial oil-lamp flicker (upper right)
    var lamp = rt.helpers.getLampGlowCanvas();
    if (lamp) {
      var cfg = getCfg();
      var spd = (cfg && cfg.STAGE && cfg.STAGE.LAMP_FLICKER_SPEED) || 3.1;
      var flicker = 0.78 + 0.14 * Math.sin(rt.time * spd) + 0.08 * Math.sin(rt.time * spd * 2.3);
      g.save();
      g.globalAlpha = flicker;
      var size = Math.max(w, h) * 0.85;
      g.drawImage(lamp, w - size * 0.55, -size * 0.35, size, size);
      g.restore();
    }
  }

  function drawVatAndLiquid(rt, g, lay, assets) {
    var st = rt.state;
    var diff = st.difficulty;

    // Soft grounding ellipse under vat
    g.fillStyle = "rgba(6, 5, 4, 0.52)";
    g.beginPath();
    g.ellipse(lay.cx, lay.cy + lay.vatR * 0.12, lay.vatR * 1.04, lay.vatR * 0.96, 0, 0, TWO_PI);
    g.fill();

    // Vat mouth sprite or Canvas 2D earthenware fallback
    var vatImg = rt.helpers.getReadyImage(assets.vatMouth);
    if (vatImg) {
      var s = lay.vatR * 2.15;
      g.drawImage(vatImg, lay.cx - s * 0.5, lay.cy - s * 0.5, s, s);
    } else {
      g.fillStyle = "#5c3926";
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.vatR, 0, TWO_PI);
      g.fill();
      g.strokeStyle = "#22140d";
      g.lineWidth = 4;
      g.stroke();
      g.fillStyle = "#8a5638";
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.vatR * 0.82, 0, TWO_PI);
      g.fill();
      g.fillStyle = "#16110e";
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.innerR * 1.06, 0, TWO_PI);
      g.fill();
    }

    // Swirling liquid surface inside vat mouth (visible during stir & seal before stamped)
    if (st.phase !== "result") {
      g.save();
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.innerR, 0, TWO_PI);
      g.clip();

      var lGrd = g.createRadialGradient(lay.cx, lay.cy, lay.innerR * 0.1, lay.cx, lay.cy, lay.innerR);
      lGrd.addColorStop(0, diff.liquidColorA);
      lGrd.addColorStop(0.7, diff.liquidColorB);
      lGrd.addColorStop(1, "#12100e");
      g.fillStyle = lGrd;
      g.fillRect(lay.cx - lay.innerR, lay.cy - lay.innerR, lay.innerR * 2, lay.innerR * 2);

      // Swirl ribbons rotating at st.swirlAngle
      g.strokeStyle = "rgba(246, 238, 218, 0.28)";
      g.lineWidth = 2.5;
      for (var arm = 0; arm < 3; arm++) {
        var baseA = st.swirlAngle + (arm * TWO_PI) / 3;
        g.beginPath();
        for (var t = 0; t <= 12; t++) {
          var frac = t / 12;
          var r = lay.innerR * (0.14 + frac * 0.78);
          var a = baseA + frac * 2.1;
          var px = lay.cx + Math.cos(a) * r;
          var py = lay.cy + Math.sin(a) * r;
          if (t === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
      }
      g.restore();
    }
  }

  function drawStirOverlay(rt, g, lay, assets) {
    var st = rt.state;
    var diff = st.difficulty;

    // Yeast spoon prop hovering/dipping near vat
    var spoonImg = rt.helpers.getReadyImage(assets.yeastSpoon);
    var dipOffset = Math.sin(st.spoonDip * Math.PI) * 14;
    var spAngle = st.swirlAngle * 0.35 - 0.65;
    var spX = lay.cx + Math.cos(spAngle) * (lay.innerR * 0.55 - dipOffset * 0.4);
    var spY = lay.cy + Math.sin(spAngle) * (lay.innerR * 0.55 - dipOffset * 0.4);
    if (spoonImg) {
      g.save();
      g.translate(spX, spY);
      g.rotate(spAngle * 0.25 + dipOffset * 0.015);
      var spSize = lay.vatR * 1.15;
      g.drawImage(spoonImg, -spSize * 0.32, -spSize * 0.68, spSize, spSize);
      g.restore();
    }

    // Outer timing ring track
    g.strokeStyle = "rgba(28, 24, 20, 0.82)";
    g.lineWidth = 14;
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.ringR, 0, TWO_PI);
    g.stroke();

    g.strokeStyle = "rgba(196, 164, 116, 0.25)";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.ringR, 0, TWO_PI);
    g.stroke();

    // Green zone arc
    g.strokeStyle = "#34d399";
    g.lineWidth = 11;
    g.lineCap = "round";
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.ringR, st.greenCenter - diff.greenArcRad * 0.5, st.greenCenter + diff.greenArcRad * 0.5);
    g.stroke();

    // Gold perfect center arc
    g.strokeStyle = "#fbbf24";
    g.lineWidth = 12;
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.ringR, st.greenCenter - diff.perfectCenterRad * 0.5, st.greenCenter + diff.perfectCenterRad * 0.5);
    g.stroke();
    g.lineCap = "butt";

    // Sweeping needle marker
    var nx = lay.cx + Math.cos(st.needleAngle) * lay.ringR;
    var ny = lay.cy + Math.sin(st.needleAngle) * lay.ringR;
    var inX = lay.cx + Math.cos(st.needleAngle) * (lay.ringR - 14);
    var inY = lay.cy + Math.sin(st.needleAngle) * (lay.ringR - 14);
    var outX = lay.cx + Math.cos(st.needleAngle) * (lay.ringR + 12);
    var outY = lay.cy + Math.sin(st.needleAngle) * (lay.ringR + 12);

    g.strokeStyle = "#14100d";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(inX, inY);
    g.lineTo(outX, outY);
    g.stroke();

    g.strokeStyle = "#fef3c7";
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(inX, inY);
    g.lineTo(outX, outY);
    g.stroke();

    g.fillStyle = "#fbbf24";
    g.beginPath();
    g.arc(nx, ny, 5, 0, TWO_PI);
    g.fill();
  }

  function drawSealOverlay(rt, g, lay, assets) {
    var st = rt.state;
    var cfg = getCfg();
    var brewCfg = cfg ? cfg.BREW : { SEAL_SEGMENTS: 36, SEAL_MIN_COVERAGE: 0.75 };
    var segs = brewCfg.SEAL_SEGMENTS || 36;
    var segArc = TWO_PI / segs;

    // Guide dashed ring around rim
    g.save();
    g.setLineDash([7, 6]);
    g.strokeStyle = "rgba(251, 191, 36, 0.55)";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.rimR, 0, TWO_PI);
    g.stroke();
    g.restore();

    // Filled moist terracotta clay segments
    g.lineCap = "round";
    for (var i = 0; i < segs; i++) {
      if (!st.sealedMask[i]) continue;
      var a0 = i * segArc;
      var a1 = a0 + segArc + 0.04;
      g.strokeStyle = "#3f2416";
      g.lineWidth = 17;
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.rimR, a0, a1);
      g.stroke();
      g.strokeStyle = "#9c623e";
      g.lineWidth = 12;
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.rimR, a0, a1);
      g.stroke();
    }
    g.lineCap = "butt";

    // Clay prop icon following smear cursor (or waiting at bottom-right)
    var clayImg = rt.helpers.getReadyImage(assets.claySeal);
    if (clayImg) {
      var propSize = lay.vatR * 0.78;
      var px = st.clayCursorActive ? (lay.cx + Math.cos(st.clayCursorAng) * (lay.rimR + 18)) : (lay.cx + lay.vatR * 0.92);
      var py = st.clayCursorActive ? (lay.cy + Math.sin(st.clayCursorAng) * (lay.rimR + 18)) : (lay.cy + lay.vatR * 0.65);
      g.drawImage(clayImg, px - propSize * 0.5, py - propSize * 0.5, propSize, propSize);
    }

    // Center "Dán Phong" target once >= 75% covered
    if (st.sealCoverage >= brewCfg.SEAL_MIN_COVERAGE) {
      var pulse = 1 + 0.06 * Math.sin(rt.time * 6.5);
      g.save();
      g.translate(lay.cx, lay.cy);
      g.scale(pulse, pulse);
      g.fillStyle = "rgba(127, 29, 29, 0.92)";
      g.beginPath();
      g.arc(0, 0, lay.innerR * 0.76, 0, TWO_PI);
      g.fill();
      g.strokeStyle = "#fbbf24";
      g.lineWidth = 3;
      g.stroke();

      g.fillStyle = "#fef3c7";
      g.font = "800 14px 'Noto Serif', Georgia, serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("DÁN PHONG", 0, -4);
      g.font = "600 11px 'Be Vietnam Pro', sans-serif";
      g.fillStyle = "#fde68a";
      g.fillText("Chạm để chốt", 0, 14);
      g.restore();
    } else {
      // Progress percentage readout in center
      g.fillStyle = "rgba(16, 13, 11, 0.68)";
      g.beginPath();
      g.arc(lay.cx, lay.cy, lay.innerR * 0.55, 0, TWO_PI);
      g.fill();
      g.fillStyle = "#f3e5c3";
      g.font = "800 18px 'Be Vietnam Pro', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(Math.round(st.sealCoverage * 100) + "%", lay.cx, lay.cy);
    }
  }

  function drawResultSealStamp(rt, g, lay) {
    var st = rt.state;
    var res = st.result;
    if (!res) return;

    // Crimson cloth covering vat mouth
    g.fillStyle = "#7c2626";
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.rimR * 0.92, 0, TWO_PI);
    g.fill();
    g.strokeStyle = "#3b1111";
    g.lineWidth = 4;
    g.stroke();

    // Hemp twine ring
    g.strokeStyle = "#c2a26b";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(lay.cx, lay.cy, lay.rimR * 0.80, 0, TWO_PI);
    g.stroke();

    // Yellow-ochre talisman strip across center
    g.save();
    g.translate(lay.cx, lay.cy);
    g.rotate(-0.18);
    g.fillStyle = "#d9b977";
    g.fillRect(-26, -lay.innerR * 1.15, 52, lay.innerR * 2.3);
    g.strokeStyle = "#6e4c1e";
    g.lineWidth = 2;
    g.strokeRect(-26, -lay.innerR * 1.15, 52, lay.innerR * 2.3);
    g.restore();

    // Crisp Canvas vector crimson seal stamp slamming down
    var t = Math.min(1, st.stampAnim);
    var scale = t < 1 ? (1.85 - 0.85 * t) : 1.0;
    var stampSize = Math.round(lay.innerR * 1.18);
    g.save();
    g.translate(lay.cx, lay.cy);
    g.rotate(-0.12);
    g.scale(scale, scale);
    g.globalAlpha = Math.min(1, t * 1.4);

    g.fillStyle = "rgba(18, 12, 10, 0.25)";
    g.fillRect(-stampSize * 0.5 + 3, -stampSize * 0.5 + 3, stampSize, stampSize);

    g.fillStyle = res.stampColor || "#9e1c1c";
    g.fillRect(-stampSize * 0.5, -stampSize * 0.5, stampSize, stampSize);
    g.strokeStyle = "#fef3c7";
    g.lineWidth = 3;
    g.strokeRect(-stampSize * 0.5 + 5, -stampSize * 0.5 + 5, stampSize - 10, stampSize - 10);

    g.fillStyle = "#fef3c7";
    g.font = "800 " + Math.round(stampSize * 0.34) + "px 'Noto Serif', Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(res.stampMark || "Tuyệt", 0, -6);

    g.font = "700 " + Math.round(stampSize * 0.19) + "px 'Be Vietnam Pro', sans-serif";
    g.fillText(res.score + "đ", 0, Math.round(stampSize * 0.25));
    g.restore();
  }

  var BREW_ADAPTER = {
    id: "brew",

    getAssets: function () {
      var cfg = getCfg();
      return (cfg && cfg.BREW && cfg.BREW.ASSETS) || {};
    },

    onInit: function (rt, ctx) {
      var cfg = getCfg();
      var brewCfg = cfg ? cfg.BREW : { SEAL_SEGMENTS: 36 };
      var rec = (ctx && ctx.recipe) || null;
      var recipeId = (rec && rec.id) || (ctx && ctx.recipeId) || "brew-thanh-phong";
      var diff = cfg ? cfg.getBrewDifficulty(recipeId) : { needleSpeedRad: 2.25, greenArcRad: 0.86, perfectCenterRad: 0.32, liquidColorA: "#8ec5b5", liquidColorB: "#3e6f63" };
      var segs = brewCfg.SEAL_SEGMENTS || 36;
      var mask = new Uint8Array(segs);

      rt.state = {
        phase: "stir", // "stir" | "seal" | "result"
        recipe: rec,
        recipeId: recipeId,
        vatIdx: ctx && ctx.vatIdx != null ? Number(ctx.vatIdx) : 0,
        difficulty: diff,
        needleAngle: -Math.PI * 0.5,
        needleDir: 1,
        greenCenter: 0.55,
        beatsDone: 0,
        stirScore: 0,
        swirlAngle: 0,
        swirlSpeed: 1.1,
        spoonDip: 0,
        transitionTimer: 0,
        sealedMask: mask,
        sealCoverage: 0,
        lastSealSeg: null,
        clayCursorAng: 0.4,
        clayCursorActive: false,
        stampAnim: 0,
        result: null
      };

      var title = "🍶 Ủ Rượu Thủ Công • Vò #" + (rt.state.vatIdx + 1);
      var sub = rec ? rec.name : recipeId;
      rt.helpers.setHeader(title, sub);
      renderDock(rt);
    },

    onUpdate: function (rt, dt) {
      var st = rt.state;
      st.swirlAngle = normAngle(st.swirlAngle + st.swirlSpeed * dt);
      if (st.swirlSpeed > 1.1) {
        st.swirlSpeed = Math.max(1.1, st.swirlSpeed - dt * 2.4);
      }
      if (st.spoonDip > 0) {
        st.spoonDip = Math.max(0, st.spoonDip - dt * 3.8);
      }

      if (st.phase === "stir") {
        if (st.transitionTimer > 0) {
          st.transitionTimer -= dt;
          if (st.transitionTimer <= 0) {
            st.phase = "seal";
            st.transitionTimer = 0;
            renderDock(rt);
          }
        } else {
          st.needleAngle = normAngle(st.needleAngle + st.needleDir * st.difficulty.needleSpeedRad * dt);
        }
      } else if (st.phase === "result") {
        if (st.stampAnim < 1) {
          st.stampAnim = Math.min(1, st.stampAnim + dt * 5.2);
        }
      }
    },

    onRender: function (rt, g, w, h) {
      var assets = this.getAssets();
      var lay = computeLayout(w, h);
      drawBackground(rt, g, w, h, assets);
      drawVatAndLiquid(rt, g, lay, assets);
      if (rt.state.phase === "stir") {
        drawStirOverlay(rt, g, lay, assets);
      } else if (rt.state.phase === "seal") {
        drawSealOverlay(rt, g, lay, assets);
      } else if (rt.state.phase === "result") {
        drawResultSealStamp(rt, g, lay);
      }
    },

    onPointerDown: function (rt, pt) {
      var st = rt.state;
      if (st.phase === "stir") {
        handleStirBeat(rt);
        return;
      }
      if (st.phase === "seal") {
        var cfg = getCfg();
        var brewCfg = cfg ? cfg.BREW : { SEAL_MIN_COVERAGE: 0.75, SEAL_STAMP_HIT_RADIUS_MIN_PX: 56 };
        var lay = computeLayout(rt.viewW, rt.viewH);
        var dist = Math.hypot(pt.x - lay.cx, pt.y - lay.cy);
        var hitR = Math.max(brewCfg.SEAL_STAMP_HIT_RADIUS_MIN_PX || 56, lay.innerR * 0.85);
        if (st.sealCoverage >= brewCfg.SEAL_MIN_COVERAGE && dist <= hitR) {
          handleStampSeal(rt);
          return;
        }
        st.lastSealSeg = null;
        smearAtPoint(rt, pt);
      }
    },

    onPointerMove: function (rt, pt) {
      if (rt.state.phase === "seal" && rt.pointerDown) {
        smearAtPoint(rt, pt);
      }
    },

    onPointerUp: function (rt) {
      if (rt.state) {
        rt.state.lastSealSeg = null;
      }
    },

    onAction: function (rt, action) {
      if (action === "stir") {
        handleStirBeat(rt);
      } else if (action === "stamp") {
        handleStampSeal(rt);
      } else if (action === "confirm" && rt.state.phase === "result" && rt.state.result) {
        rt.helpers.confirmResult(rt.state.result);
      }
    },

    onKeyAction: function (rt) {
      if (rt.state.phase === "stir") {
        handleStirBeat(rt);
      } else if (rt.state.phase === "seal") {
        handleStampSeal(rt);
      } else if (rt.state.phase === "result" && rt.state.result) {
        rt.helpers.confirmResult(rt.state.result);
      }
    },

    onDestroy: function () {
      // Nothing persistent to clean up; all runtime state lives on rt.state
    }
  };

  if (global && global.CRAFT_STAGE && typeof global.CRAFT_STAGE.registerCraftAdapter === "function") {
    global.CRAFT_STAGE.registerCraftAdapter("brew", BREW_ADAPTER);
  }

  return Object.freeze({
    version: "9.15.0",
    adapter: BREW_ADAPTER,
    evaluateCraftResult: evaluateCraftResult
  });
});
