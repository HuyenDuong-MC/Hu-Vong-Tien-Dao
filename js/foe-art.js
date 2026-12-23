/**
 * js/foe-art.js — Cấu Hình Chân Dung Quái (assets/foes) & Nhạc Chiến Đấu Boss / Boss Ẩn
 * 100% Data-Driven — KHÔNG lưu đường dẫn ảnh hoặc trạng thái nhạc vào gameState / save_data.
 */
(function (global) {
  "use strict";

  const FOE_ART_CONFIG = Object.freeze({
    basePath: "assets/foes/",
    ext: ".webp",
    fallback: "assets/foes/default-foe.webp",
    // Khớp đủ 28 ID trong assets/foes/manifest.json
    map: Object.freeze({
      "suong-hon-vong-nhien": "suong-hon-vong-nhien.webp",
      "co-moc-di-thuc": "co-moc-di-thuc.webp",
      "u-trach-quy-anh": "u-trach-quy-anh.webp",
      "quy-khoc-am-sat": "quy-khoc-am-sat.webp",
      "huyet-te-di-tu": "huyet-te-di-tu.webp",
      "hu-vong-thu-ho-ve": "hu-vong-thu-ho-ve.webp",
      "tang-vuc-bach-thi": "tang-vuc-bach-thi.webp",
      "thien-khuyet-tran-linh": "thien-khuyet-tran-linh.webp",
      "thien-tang-vuc-chu": "thien-tang-vuc-chu.webp",
      "bien-gioi-hu-ky": "bien-gioi-hu-ky.webp",
      "tram-lam-co-thu-yeu": "tram-lam-co-thu-yeu.webp",
      "hach-tam-hu-ve": "hach-tam-hu-ve.webp",
      "u-minh-trach-chu": "u-minh-trach-chu.webp",
      "co-tran-tran-quan": "co-tran-tran-quan.webp",
      "huyet-nguyet-te-linh": "huyet-nguyet-te-linh.webp",
      "co-thien-cam-ve": "co-thien-cam-ve.webp",
      "co-thanh-suong-ve": "co-thanh-suong-ve.webp",
      "hoang-tuyen-do-thi": "hoang-tuyen-do-thi.webp",
      "phu-tang-quy": "phu-tang-quy.webp",
      "thi-son-huyet-tuong": "thi-son-huyet-tuong.webp",
      "co-mon-di-ma": "co-mon-di-ma.webp",
      "hu-vong-kiep-chu": "hu-vong-kiep-chu.webp",
      "foe-hu-hai-thuc-hon": "foe-hu-hai-thuc-hon.webp",
      "foe-vo-gian-hai-chu": "foe-vo-gian-hai-chu.webp",
      "foe-hoang-tuyen-phan-quan": "foe-hoang-tuyen-phan-quan.webp",
      "foe-thi-son-huyet-ma-vuong": "foe-thi-son-huyet-ma-vuong.webp",
      "foe-phuc-to-co-than-anh": "foe-phuc-to-co-than-anh.webp",
      "foe-vo-thuong-hu-dien-su": "foe-vo-thuong-hu-dien-su.webp"
    }),
    tierFrame: Object.freeze({
      normal: Object.freeze({
        key: "normal",
        className: "foe-tier-normal",
        label: "Yêu Tà"
      }),
      elite: Object.freeze({
        key: "elite",
        className: "foe-tier-elite",
        label: "Tinh Anh"
      }),
      boss: Object.freeze({
        key: "boss",
        className: "foe-tier-boss",
        label: "★ BOSS"
      }),
      hiddenBoss: Object.freeze({
        key: "hiddenBoss",
        className: "foe-tier-hidden-boss",
        label: "☠ BOSS ẨN"
      }),
      overleveled: Object.freeze({
        key: "overleveled",
        className: "foe-tier-overleveled",
        label: "⚡ VƯỢT CẤP"
      })
    })
  });

  // Cấu hình Data-Driven nhạc chiến đấu riêng cho Boss & Boss Ẩn (khớp đúng tên file trong assets/audio/)
  const BOSS_BGM_CONFIG = Object.freeze({
    hiddenBoss: Object.freeze({
      key: "hiddenBoss",
      title: "Life's a Struggle",
      filename: "Life's a struggle .mp3",
      path: "assets/audio/Life's a struggle .mp3"
    }),
    boss: Object.freeze({
      key: "boss",
      title: "Hộp Bát Âm",
      filename: "Hộp Bát Âm .mp3",
      path: "assets/audio/Hộp Bát Âm .mp3"
    })
  });

  const DYNAMIC_VARIANT_SUFFIX_RE = /-(elite|boss|hboss)-t\d+$/i;
  const ALL_TIER_CLASSES = Object.values(FOE_ART_CONFIG.tierFrame).map((t) => t.className);
  const VFX_CLASSES = ["vfx-hit", "vfx-crit", "vfx-attack", "vfx-boss-enter"];
  const vfxTimers = new WeakMap();

  function resolveFoeTier(foe) {
    if (!foe || typeof foe !== "object") return "normal";
    const id = String(foe.id || "").trim();
    const kind = String(foe.kind || "").trim();
    if (Boolean(foe.isHiddenBoss) || kind === "Boss Ẩn" || kind.includes("Boss Ẩn") || /-hboss-/i.test(id)) {
      return "hiddenBoss";
    }
    if (kind.includes("Vượt Cấp")) {
      return "overleveled";
    }
    if (kind === "Boss" || /-boss-/i.test(id)) {
      return "boss";
    }
    if (kind === "Tinh Anh" || /-elite-/i.test(id)) {
      return "elite";
    }
    return "normal";
  }

  function resolveFoeArt(foe) {
    const tier = resolveFoeTier(foe);
    const frame = FOE_ART_CONFIG.tierFrame[tier] || FOE_ART_CONFIG.tierFrame.normal;
    const alt = String(foe?.name || "Yêu Tà");
    const fallback = FOE_ART_CONFIG.fallback;

    if (!foe || typeof foe !== "object") {
      return { src: fallback, fallback, tier, frame, resolvedKey: null, alt };
    }

    const rawId = String(foe.id || "").trim();
    const explicitBase = String(foe.baseId || "").trim();
    const strippedId = rawId.replace(DYNAMIC_VARIANT_SUFFIX_RE, "");

    const candidates = [rawId, explicitBase, strippedId].filter(Boolean);
    for (let i = 0; i < candidates.length; i++) {
      const key = candidates[i];
      const file = FOE_ART_CONFIG.map[key];
      if (file) {
        return {
          src: `${FOE_ART_CONFIG.basePath}${file}`,
          fallback,
          tier,
          frame,
          resolvedKey: key,
          alt
        };
      }
    }

    return { src: fallback, fallback, tier, frame, resolvedKey: null, alt };
  }

  // Phân loại nhạc Boss (ưu tiên hiddenBoss > boss; trả về null cho quái thường / tinh anh / ngoài trận)
  function resolveBossBgm(foe) {
    if (!foe || typeof foe !== "object") return null;
    const id = String(foe.id || "").trim();
    const kind = String(foe.kind || "").trim();
    if (Boolean(foe.isHiddenBoss) || kind === "Boss Ẩn" || kind.includes("Boss Ẩn") || /-hboss-/i.test(id)) {
      return BOSS_BGM_CONFIG.hiddenBoss;
    }
    if (kind === "Boss" || /-boss-/i.test(id)) {
      return BOSS_BGM_CONFIG.boss;
    }
    return null;
  }

  function syncFoePortrait(frameEl, imgEl, tierEl, foe) {
    if (!frameEl || !imgEl) return null;
    const art = resolveFoeArt(foe);
    const foeKey = String(foe?.id || foe?.name || "");

    // Cập nhật class khung bậc
    ALL_TIER_CLASSES.forEach((cls) => frameEl.classList.remove(cls));
    frameEl.classList.add(art.frame.className);
    if (tierEl) {
      tierEl.textContent = art.frame.label;
      tierEl.className = `foe-portrait-tier ${art.frame.className}`;
    }

    // Chỉ gán onerror 1 lần duy nhất
    if (!imgEl.dataset.foeArtErrorBound) {
      imgEl.dataset.foeArtErrorBound = "1";
      imgEl.addEventListener("error", () => {
        if (imgEl.dataset.fallbackApplied === "1") return;
        imgEl.dataset.fallbackApplied = "1";
        imgEl.src = FOE_ART_CONFIG.fallback;
      });
    }

    // Chỉ cập nhật img.src khi foe.id đổi (chống nháy ảnh mỗi lượt đánh)
    if (frameEl.dataset.foeId !== foeKey || !imgEl.getAttribute("src")) {
      frameEl.dataset.foeId = foeKey;
      imgEl.dataset.fallbackApplied = "0";
      imgEl.alt = art.alt;
      imgEl.src = art.src;
    }
    return art;
  }

  function triggerFoePortraitVfx(type) {
    if (typeof document === "undefined") return;
    const cls =
      type === "crit" ? "vfx-crit" :
      type === "attack" ? "vfx-attack" :
      type === "boss-enter" ? "vfx-boss-enter" :
      "vfx-hit";
    const durMs = type === "boss-enter" ? 720 : (type === "crit" ? 420 : 340);
    const frames = document.querySelectorAll(".foe-portrait-frame");
    frames.forEach((el) => {
      if (!el || el.offsetParent === null) return;
      const prevTimer = vfxTimers.get(el);
      if (prevTimer) window.clearTimeout(prevTimer);
      VFX_CLASSES.forEach((c) => el.classList.remove(c));
      void el.offsetWidth;
      el.classList.add(cls);
      const t = window.setTimeout(() => {
        el.classList.remove(cls);
        vfxTimers.delete(el);
      }, durMs);
      vfxTimers.set(el, t);
    });
  }

  global.FOE_ART_CONFIG = FOE_ART_CONFIG;
  global.BOSS_BGM_CONFIG = BOSS_BGM_CONFIG;
  global.resolveFoeTier = resolveFoeTier;
  global.resolveFoeArt = resolveFoeArt;
  global.resolveBossBgm = resolveBossBgm;
  global.FOE_ART = {
    config: FOE_ART_CONFIG,
    bossBgmConfig: BOSS_BGM_CONFIG,
    resolveTier: resolveFoeTier,
    resolveArt: resolveFoeArt,
    resolveBossBgm,
    syncPortrait: syncFoePortrait,
    triggerVfx: triggerFoePortraitVfx
  };
})(typeof window !== "undefined" ? window : globalThis);
