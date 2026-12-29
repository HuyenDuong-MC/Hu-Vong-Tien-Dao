(function (root, factory) {
  var exported = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.MOB_DATA = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  // Hồ sơ quái thường & tinh anh theo biome khớp BIOME_PROFILES trong js/outer-ring-data.js
  // 0 ảnh mới ở Lô 9C: dùng tạm foe.png + hasCustomAsset: false (không gây 404)
  var MOB_PROFILES = Object.freeze([
    {
      id: "mob-suong-lang",
      name: "Sương Lang Hoang Dã",
      biomeIds: ["vong-the-bien-gioi", "hu-anh-tram-lam", "suong-xam-co-thanh"],
      statsScale: { hp: 1.0, atk: 1.0, xp: 1.0 },
      telegraph: { label: "Cào Xé Sương Mù", chargeSec: 1.85, windowStart: 0.62, windowEnd: 0.88, dmgMult: 1.65, staggerTurns: 1 },
      drops: ["linh-thach-vun", "vp-huyet-hoan"],
      assetPath: "assets/sprites/mobs/mob-suong-lang.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#7b8f9c"
    },
    {
      id: "mob-trach-thi",
      name: "Trạch Thi Ngâm Sương",
      biomeIds: ["u-minh-co-trach", "hoang-tuyen-do-khau"],
      statsScale: { hp: 1.12, atk: 0.96, xp: 1.08 },
      telegraph: { label: "Trảo Độc Đầm Lầy", chargeSec: 2.0, windowStart: 0.65, windowEnd: 0.90, dmgMult: 1.72, staggerTurns: 1 },
      drops: ["linh-thach-vun", "vp-thanh-tam-phu"],
      assetPath: "assets/sprites/mobs/mob-trach-thi.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#5b7d7a"
    },
    {
      id: "mob-co-binh",
      name: "Cổ Binh Gãy Kích",
      biomeIds: ["quy-khoc-co-tran", "co-thien-di-tich"],
      statsScale: { hp: 1.15, atk: 1.1, xp: 1.15 },
      telegraph: { label: "Kích Trảm Tàn Trận", chargeSec: 1.75, windowStart: 0.60, windowEnd: 0.86, dmgMult: 1.8, staggerTurns: 1 },
      drops: ["linh-thach-vun", "tran-ma-phu"],
      assetPath: "assets/sprites/mobs/mob-co-binh.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#8c5763"
    },
    {
      id: "mob-huyet-te",
      name: "Huyết Thi Tế Đàn",
      biomeIds: ["huyet-nguyet-te-dan", "thi-son-huyet-hai"],
      statsScale: { hp: 1.22, atk: 1.18, xp: 1.25 },
      telegraph: { label: "Huyết Triều Xung Kích", chargeSec: 1.65, windowStart: 0.58, windowEnd: 0.84, dmgMult: 1.88, staggerTurns: 1 },
      drops: ["linh-thach-vun", "vp-huyet-hoan", "tran-ma-phu"],
      assetPath: "assets/sprites/mobs/mob-huyet-te.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#a65460"
    },
    {
      id: "mob-hu-ve",
      name: "Hư Vệ Trầm Uyên",
      biomeIds: ["vo-gian-hu-hai", "phuc-to-than-mieu", "hu-vong-hach-tam", "vo-thuong-hu-dien", "thien-ngoai-tang-vuc"],
      statsScale: { hp: 1.28, atk: 1.22, xp: 1.32 },
      telegraph: { label: "Hư Không Trảm", chargeSec: 1.6, windowStart: 0.60, windowEnd: 0.85, dmgMult: 1.95, staggerTurns: 2 },
      drops: ["linh-thach-vun", "tran-ma-phu", "vp-thanh-tam-phu"],
      assetPath: "assets/sprites/mobs/mob-hu-ve.png",
      hasCustomAsset: false,
      fallbackAsset: "foe.png",
      tint: "#767ea6"
    }
  ]);

  function getMobProfileForBiome(biomeId, tierMod, worldDecay) {
    var bid = String(biomeId || "vong-the-bien-gioi");
    var tm = Number.isFinite(Number(tierMod)) && Number(tierMod) > 0 ? Number(tierMod) : 1;
    var decay = Number.isFinite(Number(worldDecay)) ? Math.max(0, Math.min(100, Number(worldDecay))) : 0;
    var isHacTrieu = decay >= 100;
    var matches = MOB_PROFILES.filter(function (m) {
      return Array.isArray(m.biomeIds) && m.biomeIds.indexOf(bid) !== -1;
    });
    var base = matches.length ? matches[0] : MOB_PROFILES[0];
    var decayPowerMult = 1 + (decay / 100) * 0.18 + (isHacTrieu ? 0.12 : 0);
    var dropRateBonus = Number(((decay / 100) * 0.15 + (isHacTrieu ? 0.15 : 0)).toFixed(2));
    var chargeScale = isHacTrieu ? 0.9 : 1;
    return {
      id: base.id,
      name: base.name,
      biomeId: bid,
      statsScale: {
        hp: Number((base.statsScale.hp * tm * decayPowerMult).toFixed(3)),
        atk: Number((base.statsScale.atk * tm * decayPowerMult).toFixed(3)),
        xp: Number((base.statsScale.xp * tm * (1 + dropRateBonus)).toFixed(3))
      },
      telegraph: {
        label: base.telegraph.label,
        chargeSec: Number((base.telegraph.chargeSec * chargeScale).toFixed(2)),
        windowStart: base.telegraph.windowStart,
        windowEnd: base.telegraph.windowEnd,
        dmgMult: Number((base.telegraph.dmgMult + (isHacTrieu ? 0.12 : 0)).toFixed(2)),
        staggerTurns: base.telegraph.staggerTurns
      },
      drops: base.drops.slice(),
      dropRateBonus: dropRateBonus,
      isHacTrieu: isHacTrieu,
      assetPath: base.assetPath,
      hasCustomAsset: false,
      fallbackAsset: base.fallbackAsset || "foe.png",
      tint: base.tint
    };
  }

  function getMobProfileById(id) {
    var key = String(id || "");
    for (var i = 0; i < MOB_PROFILES.length; i++) {
      if (MOB_PROFILES[i].id === key) return MOB_PROFILES[i];
    }
    return MOB_PROFILES[0];
  }

  return {
    MOB_PROFILES: MOB_PROFILES,
    getMobProfileForBiome: getMobProfileForBiome,
    getMobProfileById: getMobProfileById
  };
});
