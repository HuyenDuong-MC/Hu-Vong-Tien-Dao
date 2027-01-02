/*
 * js/herb-spawn-system.js — Sinh Linh Thảo Tất Định trên 14 Map 2D & Vòng Ngoài R=6 + Cơ chế Hái (v9.11.0)
 * - Không spawn trong SAFE_HUB_MAP (hanh-tran-bien-gioi) hay bí cảnh đặc biệt.
 * - Dùng OUTER_RING_GEN.hash2D làm nguồn tất định theo (worldSeed, zoneOrCoordKey, respawnSlot).
 * - Không mutate cache layout tĩnh của PIXEL_MAP_DATA; nối động qua PIXEL_MAP_ENGINE.getVisibleEntities.
 */
(function (root, factory) {
  var cfg = null;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { cfg = require("./herb-spawn-config.js"); } catch (_) {}
  }
  if (!cfg && root && root.HERB_SPAWN_CONFIG) {
    cfg = root.HERB_SPAWN_CONFIG;
  }
  var exported = factory(cfg, root);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.HERB_SPAWN_SYSTEM = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (CFG_ARG, global) {
  "use strict";

  function getCfg() {
    if (CFG_ARG) return CFG_ARG;
    if (global && global.HERB_SPAWN_CONFIG) {
      CFG_ARG = global.HERB_SPAWN_CONFIG;
      return CFG_ARG;
    }
    throw new Error("HERB_SPAWN_CONFIG is required before HERB_SPAWN_SYSTEM");
  }

  function hash2D(seed, cx, cy, salt) {
    if (global && global.OUTER_RING_GEN && typeof global.OUTER_RING_GEN.hash2D === "function") {
      return global.OUTER_RING_GEN.hash2D(seed, cx, cy, salt);
    }
    var s = String(seed == null ? 0 : seed) + "|" + String(Math.trunc(cx)) + "|" + String(Math.trunc(cy)) + "|" + String(salt == null ? "" : salt);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function hashStrInt(str) {
    var s = String(str || "");
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h % 997) + 11;
  }

  function getRespawnSlot(nowMs) {
    var cfg = getCfg();
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    return Math.floor(Math.max(0, now) / cfg.respawnWindowMs);
  }

  function pruneHarvestedHerbs(rawMap, nowMs) {
    var cfg = getCfg();
    var out = {};
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var maxExp = Math.floor(now + cfg.respawnWindowMs * 4);
    var entries = [];
    var keys = Object.keys(rawMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (typeof k !== "string" || k.length === 0 || k.length > 96) continue;
      var exp = Number(rawMap[k]);
      if (Number.isFinite(exp) && exp > now) {
        entries.push([k, Math.min(Math.floor(exp), maxExp)]);
      }
    }
    var cap = cfg.harvestedCap || 200;
    if (entries.length > cap) {
      // Giữ các key còn hạn lâu nhất, loại bỏ key sắp hết hạn/cũ nhất
      entries.sort(function (a, b) { return b[1] - a[1]; });
      entries = entries.slice(0, cap);
    }
    for (var j = 0; j < entries.length; j++) {
      out[entries[j][0]] = entries[j][1];
    }
    return out;
  }

  function isNodeHarvested(state, nodeKey, nowMs) {
    if (!state || !state.herbNodesHarvested || typeof state.herbNodesHarvested !== "object") return false;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var exp = Number(state.herbNodesHarvested[nodeKey] || 0);
    return Number.isFinite(exp) && exp > now;
  }

  function readWorldDecay(state) {
    try {
      if (global && global.WORLD_DECAY && typeof global.WORLD_DECAY.getDecay === "function") {
        var v = Number(global.WORLD_DECAY.getDecay());
        if (Number.isFinite(v)) return Math.max(0, Math.min(100, v));
      }
    } catch (_) {}
    var sv = Number(state && state.worldDecay);
    return Number.isFinite(sv) ? Math.max(0, Math.min(100, sv)) : 0;
  }

  function readCurrentWeather(state, coordKey, biomeId, nowMs) {
    try {
      if (global && global.PIXEL_MAP && typeof global.PIXEL_MAP.getCurrentWeather === "function") {
        var cw = global.PIXEL_MAP.getCurrentWeather();
        if (cw && cw.id) return cw;
      }
      if (global && global.WEATHER_ENGINE && typeof global.WEATHER_ENGINE.resolveFromState === "function") {
        return global.WEATHER_ENGINE.resolveFromState(state, coordKey, biomeId, nowMs);
      }
    } catch (_) {}
    return null;
  }

  function isRainOrStorm(weather) {
    if (!weather) return false;
    var cfg = getCfg();
    var id = String(weather.id || weather.kind || "").toLowerCase();
    for (var i = 0; i < cfg.rainWeatherIds.length; i++) {
      if (id.indexOf(cfg.rainWeatherIds[i]) !== -1) return true;
    }
    return Boolean(weather.isTideBleed);
  }

  function pointInPoly(nx, ny, pts) {
    if (!Array.isArray(pts) || pts.length < 3) return false;
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1];
      var xj = pts[j][0], yj = pts[j][1];
      var intersect = ((yi > ny) !== (yj > ny)) && (nx < (xj - xi) * (ny - yi) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function isBlockedByColliders(zone, nx, ny) {
    if (zone && global && global.MAP_COLLISION_DATA && typeof global.MAP_COLLISION_DATA.hasActiveGrid === "function" && global.MAP_COLLISION_DATA.hasActiveGrid(zone.id)) {
      var ww = (zone.worldSize && zone.worldSize.w) || 1600;
      var wh = (zone.worldSize && zone.worldSize.h) || 900;
      var px = nx * ww;
      var py = ny * wh;
      var pts = [[px, py], [px - 12, py], [px + 12, py], [px, py - 10], [px, py + 10]];
      for (var p = 0; p < pts.length; p++) {
        var code = global.MAP_COLLISION_DATA.getCellAtWorld(zone.id, pts[p][0], pts[p][1]);
        if (code !== 0 && code !== 3) return true;
      }
      return false;
    }
    var cols = (zone && Array.isArray(zone.colliders)) ? zone.colliders : [];
    var pad = 0.025;
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (!c) continue;
      if (Array.isArray(c.pts)) {
        if (pointInPoly(nx, ny, c.pts) || pointInPoly(nx + pad, ny, c.pts) || pointInPoly(nx - pad, ny, c.pts) || pointInPoly(nx, ny + pad, c.pts) || pointInPoly(nx, ny - pad, c.pts)) {
          return true;
        }
      } else if (c.x != null && c.y != null && c.w != null && c.h != null) {
        if (nx >= c.x - pad && nx <= c.x + c.w + pad && ny >= c.y - pad && ny <= c.y + c.h + pad) {
          return true;
        }
      }
    }
    return false;
  }

  function lookupHerbMeta(herbId) {
    if (global && global.HERB_DATA && typeof global.HERB_DATA.getHerbById === "function") {
      var h = global.HERB_DATA.getHerbById(herbId);
      if (h) return h;
    }
    var itemDataRef = (typeof ITEM_DATA !== "undefined" ? ITEM_DATA : (global && global.ITEM_DATA));
    if (itemDataRef && Array.isArray(itemDataRef.smAndItems)) {
      for (var i = 0; i < itemDataRef.smAndItems.length; i++) {
        if (itemDataRef.smAndItems[i] && itemDataRef.smAndItems[i].id === herbId) {
          return itemDataRef.smAndItems[i];
        }
      }
    }
    return null;
  }

  function pickWeighted(items, roll01) {
    var total = 0;
    for (var i = 0; i < items.length; i++) total += Math.max(0, Number(items[i].w || 0));
    if (total <= 0) return items[0] ? items[0].v : null;
    var r = Math.max(0, Math.min(0.999999, roll01)) * total;
    var acc = 0;
    for (var j = 0; j < items.length; j++) {
      acc += Math.max(0, Number(items[j].w || 0));
      if (r < acc) return items[j].v;
    }
    return items[items.length - 1].v;
  }

  function resolveZoneContext(zone) {
    var safeHubId = (global && global.PIXEL_MAP_DATA && global.PIXEL_MAP_DATA.SAFE_HUB_ID) || "hanh-tran-bien-gioi";
    if (!zone || zone.safeHub || zone.id === safeHubId || zone.isSpecialDomain) {
      return null;
    }
    // Chunk hoang dã R=6
    if (zone.isWildChunk && zone.chunkData) {
      var ch = zone.chunkData;
      if (ch.isLandmark) return null;
      return {
        zoneOrCoordKey: String(ch.key || zone.id),
        cx: Math.trunc(Number(ch.cx || 0)),
        cy: Math.trunc(Number(ch.cy || 0)),
        chebyshev: Math.max(0, Math.trunc(Number(ch.chebyshev || Math.max(Math.abs(ch.cx || 0), Math.abs(ch.cy || 0))))),
        biomeId: String(ch.biomeId || zone.biomeId || "default"),
        secondaryBiomeId: ch.secondaryBiomeId || null,
        blendWeight: Number(ch.blendWeight || 0),
        isWild: true
      };
    }
    // 14 khu vực LAYERED_ZONE_CONFIGS
    var layeredCfgs = global && global.PIXEL_MAP_DATA && global.PIXEL_MAP_DATA.LAYERED_ZONE_CONFIGS;
    if (layeredCfgs && !Object.prototype.hasOwnProperty.call(layeredCfgs, zone.id)) {
      return null;
    }
    var lm = null;
    if (global && global.OUTER_RING_DATA && Array.isArray(global.OUTER_RING_DATA.LANDMARK_COORDS)) {
      for (var i = 0; i < global.OUTER_RING_DATA.LANDMARK_COORDS.length; i++) {
        if (global.OUTER_RING_DATA.LANDMARK_COORDS[i].zoneId === zone.id) {
          lm = global.OUTER_RING_DATA.LANDMARK_COORDS[i];
          break;
        }
      }
    }
    var cx = lm ? Math.trunc(Number(lm.cx)) : hashStrInt(zone.id);
    var cy = lm ? Math.trunc(Number(lm.cy)) : hashStrInt("y:" + zone.id);
    var cheb = lm ? Math.max(Math.abs(cx), Math.abs(cy)) : Math.max(1, Math.min(6, Number(zone.chaosTier || 1)));
    return {
      zoneOrCoordKey: String(zone.id),
      cx: cx,
      cy: cy,
      chebyshev: cheb,
      biomeId: String(zone.id || "default"),
      secondaryBiomeId: null,
      blendWeight: 0,
      isWild: false
    };
  }

  function computeTraitWeights(ctx, decay, rainy) {
    var cfg = getCfg();
    var pMap = cfg.biomeTraitWeights[ctx.biomeId] || cfg.biomeTraitWeights["default"];
    var sMap = (ctx.secondaryBiomeId && cfg.biomeTraitWeights[ctx.secondaryBiomeId]) ? cfg.biomeTraitWeights[ctx.secondaryBiomeId] : null;
    var bw = sMap ? Math.max(0, Math.min(0.5, ctx.blendWeight)) : 0;
    var traits = ["hàn", "ôn", "âm-sát", "độc"];
    var out = [];
    for (var i = 0; i < traits.length; i++) {
      var t = traits[i];
      var w = (pMap[t] || 0.25) * (1 - bw) + (sMap ? (sMap[t] || 0.25) * bw : 0);
      if (decay >= 40 && (t === "độc" || t === "âm-sát")) {
        w *= 1 + Math.min(0.75, (decay - 30) / 100);
      }
      if (rainy && t === "hàn") {
        w *= 1.28;
      }
      out.push({ v: t, w: w });
    }
    return out;
  }

  function pickHerbForTrait(trait, ctx, decay, rainy, roll01) {
    var cfg = getCfg();
    var pool = cfg.herbPoolsByTrait[trait] || cfg.herbPoolsByTrait["ôn"];
    var dist = ctx.chebyshev;
    var weighted = [];
    for (var i = 0; i < pool.length; i++) {
      var entry = pool[i];
      var isHigh = cfg.rareRarities.indexOf(entry.rarity) !== -1;
      if (dist <= 1 && entry.minDist > 1) continue;
      if (dist < entry.minDist && !(decay >= 75 && entry.minDist <= dist + 1)) continue;
      var w = entry.weight;
      if (isHigh) {
        if (dist > 1) w *= 1 + Math.min(0.8, (dist - 1) * 0.16);
        if (decay >= 50) w *= 1 + Math.min(0.5, (decay - 40) / 120);
        if (rainy) w *= 1.18;
      }
      weighted.push({ v: entry, w: w });
    }
    if (!weighted.length) {
      weighted.push({ v: pool[0], w: 1 });
    }
    return pickWeighted(weighted, roll01);
  }

  function generateNodesForZone(zone, state, nowMs) {
    var ctx = resolveZoneContext(zone);
    if (!ctx) return [];
    var cfg = getCfg();
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var slot = getRespawnSlot(now);
    var expireAtMs = (slot + 1) * cfg.respawnWindowMs;
    var worldSeed = (state && Number.isFinite(Number(state.worldSeed)) && Number(state.worldSeed) > 0)
      ? Math.trunc(Number(state.worldSeed))
      : 1;

    var decay = readWorldDecay(state);
    var weather = readCurrentWeather(state, ctx.zoneOrCoordKey, ctx.biomeId, now);
    var rainy = isRainOrStorm(weather);
    var traitWeights = computeTraitWeights(ctx, decay, rainy);

    var saltPrefix = "herb|" + ctx.zoneOrCoordKey + "|" + slot + "|";
    var span = Math.max(0, cfg.maxNodesPerMap - cfg.minNodesPerMap);
    var count = cfg.minNodesPerMap + Math.floor(hash2D(worldSeed, ctx.cx, ctx.cy, saltPrefix + "cnt") * (span + 1));
    if (ctx.isWild && state) {
      var lKey = "lantern:" + ctx.cx + "," + ctx.cy;
      var lLit = Boolean(
        (typeof global.isWildLanternLit === "function" && global.isWildLanternLit(state, ctx.cx + "," + ctx.cy)) ||
        (state.clearedChunks && global.OUTER_RING_GEN && typeof global.OUTER_RING_GEN.isClearedEntry === "function" && global.OUTER_RING_GEN.isClearedEntry(state.clearedChunks, lKey, now))
      );
      if (lLit) count = Math.min(cfg.maxNodesPerMap + 1, count + 1);
    }

    var spawnNx = (zone.spawn && zone.spawn.nx != null) ? Number(zone.spawn.nx) : 0.5;
    var spawnNy = (zone.spawn && zone.spawn.ny != null) ? Number(zone.spawn.ny) : 0.5;
    var mobPts = [];
    if (zone.chunkData && Array.isArray(zone.chunkData.mobSpawns)) {
      for (var mi = 0; mi < zone.chunkData.mobSpawns.length; mi++) {
        var ms = zone.chunkData.mobSpawns[mi];
        if (ms && ms.nx != null && ms.ny != null) mobPts.push({ nx: Number(ms.nx), ny: Number(ms.ny) });
      }
    }
    if (Array.isArray(zone.entities)) {
      for (var ei = 0; ei < zone.entities.length; ei++) {
        var ent = zone.entities[ei];
        if (ent && (ent.kind === "wild_mob" || ent.kind === "foe") && ent.nx != null && ent.ny != null) {
          mobPts.push({ nx: Number(ent.nx), ny: Number(ent.ny) });
        }
      }
    }
    var mobAvoidR = 0.085;
    var nodes = [];

    for (var i = 0; i < count; i++) {
      var chosenNx = null;
      var chosenNy = null;
      var fallbackNx = null;
      var fallbackNy = null;
      for (var attempt = 0; attempt < 32; attempt++) {
        var nx = 0.10 + hash2D(worldSeed, ctx.cx, ctx.cy, saltPrefix + "x|" + i + "|" + attempt) * 0.80;
        var ny = 0.16 + hash2D(worldSeed, ctx.cx, ctx.cy, saltPrefix + "y|" + i + "|" + attempt) * 0.70;
        if (Math.hypot(nx - spawnNx, ny - spawnNy) < cfg.spawnAvoidRadiusNorm) continue;
        if (isBlockedByColliders(zone, nx, ny)) continue;
        var tooClose = false;
        for (var k = 0; k < nodes.length; k++) {
          if (Math.hypot(nx - nodes[k].nx, ny - nodes[k].ny) < cfg.minNodeSpacingNorm) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        if (fallbackNx == null) {
          fallbackNx = Number(nx.toFixed(4));
          fallbackNy = Number(ny.toFixed(4));
        }
        var nearMob = false;
        for (var mp = 0; mp < mobPts.length; mp++) {
          if (Math.hypot(nx - mobPts[mp].nx, ny - mobPts[mp].ny) < mobAvoidR) {
            nearMob = true;
            break;
          }
        }
        if (nearMob) continue;
        chosenNx = Number(nx.toFixed(4));
        chosenNy = Number(ny.toFixed(4));
        break;
      }
      if (chosenNx == null) {
        chosenNx = fallbackNx;
        chosenNy = fallbackNy;
      }
      if (chosenNx == null) continue;

      var trait = pickWeighted(traitWeights, hash2D(worldSeed, ctx.cx, ctx.cy, saltPrefix + "tr|" + i));
      var picked = pickHerbForTrait(trait, ctx, decay, rainy, hash2D(worldSeed, ctx.cx, ctx.cy, saltPrefix + "hb|" + i));
      if (!picked) continue;
      var meta = lookupHerbMeta(picked.id);
      var displayName = (meta && meta.name) ? meta.name : picked.id;
      var rarity = (meta && meta.rarity) ? meta.rarity : picked.rarity;
      var nodeKey = "hn:" + ctx.zoneOrCoordKey + ":" + slot + ":" + i;

      nodes.push({
        id: nodeKey,
        nodeKey: nodeKey,
        kind: "herb_node",
        herbId: picked.id,
        name: displayName,
        rarity: rarity,
        trait: trait,
        chebyshev: ctx.chebyshev,
        biomeId: ctx.biomeId,
        nx: chosenNx,
        ny: chosenNy,
        radius: 0.036,
        expireAtMs: expireAtMs,
        hint: "Hái " + displayName + " (" + rarity + " • " + trait + ")"
      });
    }
    return nodes;
  }

  function getActiveNodesForZone(zone, state, nowMs) {
    var all = generateNodesForZone(zone, state, nowMs);
    if (!all.length) return all;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    return all.filter(function (n) { return !isNodeHarvested(state, n.nodeKey, now); });
  }

  function computeWorldHitRadius(scale) {
    var cfg = getCfg();
    var sc = (Number.isFinite(Number(scale)) && Number(scale) > 0) ? Number(scale) : 1;
    return Math.max(cfg.baseHitRadiusWorld, cfg.minHitRadiusCssPx / sc);
  }

  function rollSeedDrop(ctx, rainy, rngFn) {
    var cfg = getCfg();
    var rand = typeof rngFn === "function" ? rngFn : Math.random;
    var gate = cfg.seedDropGate.baseChance
      + (ctx.chebyshev > 1 ? cfg.seedDropGate.outerRingBonus : 0)
      + (rainy ? cfg.seedDropGate.rainBonus : 0);
    if (rand() >= gate) return null;

    var qtyItems = [
      { v: 1, w: cfg.seedQtyWeights[1] },
      { v: 2, w: cfg.seedQtyWeights[2] },
      { v: 3, w: cfg.seedQtyWeights[3] }
    ];
    var qty = pickWeighted(qtyItems, rand());
    var ids = cfg.linhDienSeedIds;
    var seedWeights = ctx.chebyshev <= 1
      ? [{ v: ids[0], w: 0.62 }, { v: ids[1], w: 0.28 }, { v: ids[2], w: 0.07 }, { v: ids[3], w: 0.03 }]
      : [{ v: ids[0], w: 0.28 }, { v: ids[1], w: 0.32 }, { v: ids[2], w: 0.24 }, { v: ids[3], w: 0.16 }];
    var seedId = pickWeighted(seedWeights, rand());
    return { seedId: seedId, qty: qty };
  }

  function harvestNode(node, zone, state, logFn, opts) {
    if (!node || !state || state.isDead || Number(state.hp) <= 0) return { ok: false, reason: "invalid" };
    var now = (opts && Number.isFinite(Number(opts.nowMs))) ? Number(opts.nowMs) : Date.now();
    var rand = (opts && typeof opts.rng === "function") ? opts.rng : Math.random;
    var log = typeof logFn === "function" ? logFn : function () {};

    if (isNodeHarvested(state, node.nodeKey, now)) {
      return { ok: false, reason: "already_harvested" };
    }

    if (!state.herbNodesHarvested || typeof state.herbNodesHarvested !== "object" || Array.isArray(state.herbNodesHarvested)) {
      state.herbNodesHarvested = {};
    }
    state.herbNodesHarvested[node.nodeKey] = node.expireAtMs || (now + getCfg().respawnWindowMs);
    state.herbNodesHarvested = pruneHarvestedHerbs(state.herbNodesHarvested, now);

    if (!Array.isArray(state.inventory)) state.inventory = [];
    state.inventory.push(node.herbId);

    var cfg = getCfg();
    var ctx = { chebyshev: Number(node.chebyshev || 0), biomeId: node.biomeId || "default" };
    var decay = readWorldDecay(state);
    var weather = readCurrentWeather(state, (zone && zone.id) || "", ctx.biomeId, now);
    var rainy = isRainOrStorm(weather);

    var notes = ["+1 " + node.name + " [" + node.rarity + "]"];

    // 1. Rớt phụ hạt giống 4 cây Linh Điền
    var seedDrop = rollSeedDrop(ctx, rainy, rand);
    if (seedDrop && seedDrop.seedId && seedDrop.qty > 0) {
      for (var s = 0; s < seedDrop.qty; s++) state.inventory.push(seedDrop.seedId);
      var seedMeta = lookupHerbMeta(seedDrop.seedId);
      notes.push("+" + seedDrop.qty + " " + (seedMeta ? seedMeta.name : seedDrop.seedId));
    }

    // 2. Rủi ro ô nhiễm khi worldDecay cao
    if (decay >= cfg.decayRisk.minDecayForTaint) {
      var high = decay >= cfg.decayRisk.highDecayThreshold;
      var gAdd = high ? cfg.decayRisk.highGhostGain : cfg.decayRisk.ghostGain;
      var mAdd = high ? cfg.decayRisk.highMutGain : cfg.decayRisk.mutGain;
      if (node.trait === "âm-sát") {
        state.ghostTaint = Number(state.ghostTaint || 0) + gAdd;
        notes.push("+" + gAdd + " Quỷ Hóa (khí âm)");
      } else {
        state.mutTaint = Number(state.mutTaint || 0) + mAdd;
        notes.push("+" + mAdd + " Dị Hóa (Suy Tàn)");
      }
    }

    log("[Hái Thảo] Thu hoạch thành công: " + notes.join(" • ") + ".");

    // 3. Rủi ro Hộ Dược Linh Dị ở nút hiếm (Linh/Địa+)
    var guardianTriggered = false;
    var guardianMode = "none";
    if (cfg.rareRarities.indexOf(node.rarity) !== -1 && rand() < cfg.rareGuardianChance) {
      guardianTriggered = true;
      if (!state.activeScenario && !state.currentFoe && global && typeof global.createStageEntryScenario === "function") {
        var zones = typeof global.getMapZones === "function" ? global.getMapZones() : [];
        var baseZone = zones.find(function (zm) { return zm && zm.id === ctx.biomeId; })
          || (typeof global.getCurrentMapZone === "function" ? global.getCurrentMapZone(state) : null)
          || { id: ctx.biomeId, name: (zone && zone.name) || "Vùng Hoang", minFloor: (zone && zone.minFloor) || 1, foePower: 1 };
        var tierMod = Number((1 + Math.max(0, ctx.chebyshev - 1) * 0.22).toFixed(2));
        var scaledZone = Object.assign({}, baseZone, {
          name: "Hộ Dược Linh Dị • " + (baseZone.name || node.name),
          foePower: Number(((baseZone.foePower || 1) * tierMod).toFixed(2))
        });
        state.activeScenario = global.createStageEntryScenario(scaledZone);
        guardianMode = "combat_scenario";
        log("[Hộ Dược Linh Dị] Kinh động linh dị canh giữ [" + node.name + "] — chuẩn bị ứng chiến!");
      } else {
        state.ghostTaint = Number(state.ghostTaint || 0) + 3;
        state.mutTaint = Number(state.mutTaint || 0) + 3;
        guardianMode = "taint_warning";
        log("[Hộ Dược Linh Dị] Tàn khí canh giữ [" + node.name + "] phản phệ (+3 Quỷ Hóa, +3 Dị Hóa)!");
      }
    }

    // 4. Rơi cuộn Tàn Phương Dị Đan (node Địa/Huyền+ hoặc khi chạm Hộ Dược Linh Dị)
    // Ưu tiên công thức chưa học và chưa có cuộn trong kho; người chơi dùng cuộn để học hoặc giao dịch bản dư.
    var droppedScroll = null;
    var v2Cfg = global && global.ALCHEMY_V2_CONFIG;
    if (v2Cfg && Array.isArray(v2Cfg.HIDDEN_RECIPES) && v2Cfg.HIDDEN_RECIPE_DROP) {
      var dropCfg = v2Cfg.HIDDEN_RECIPE_DROP;
      var eligible = dropCfg.eligibleRarities.indexOf(node.rarity) !== -1 || guardianTriggered;
      if (eligible) {
        if (!state.alchemyMeta || typeof state.alchemyMeta !== "object") {
          state.alchemyMeta = { xp: 0, level: 1, discoveredRecipes: {} };
        }
        if (!state.alchemyMeta.discoveredRecipes || typeof state.alchemyMeta.discoveredRecipes !== "object") {
          state.alchemyMeta.discoveredRecipes = {};
        }
        var lockedPool = v2Cfg.HIDDEN_RECIPES.filter(function (rec) {
          return rec && rec.id && !state.alchemyMeta.discoveredRecipes[rec.id];
        });
        var freshPool = lockedPool.filter(function (rec) {
          return state.inventory.indexOf(rec.id) === -1;
        });
        var candidatePool = freshPool.length > 0 ? freshPool : lockedPool;
        if (candidatePool.length > 0) {
          var dropChance = Number(dropCfg.baseChance || 0.16) + (guardianTriggered ? Number(dropCfg.guardianBonus || 0.12) : 0);
          if (rand() < dropChance) {
            var pickedRec = candidatePool[Math.floor(rand() * candidatePool.length)];
            state.inventory.push(pickedRec.id);
            droppedScroll = pickedRec;
            log("[Tàn Phương Dị Đan] Nhặt được cuộn cổ phương [" + pickedRec.name + "] — dùng trong Kho Đồ để lĩnh hội hoặc giao dịch!");
          }
        }
      }
    }

    if (global && typeof global.saveGameState === "function") global.saveGameState(state);
    if (global && typeof global.render === "function") global.render();

    return {
      ok: true,
      herbId: node.herbId,
      seedDrop: seedDrop,
      guardianTriggered: guardianTriggered,
      guardianMode: guardianMode,
      droppedScroll: droppedScroll ? droppedScroll.id : null,
      discoveredRecipe: null
    };
  }

  return Object.freeze({
    version: "9.11.0",
    getRespawnSlot: getRespawnSlot,
    pruneHarvestedHerbs: pruneHarvestedHerbs,
    isNodeHarvested: isNodeHarvested,
    generateNodesForZone: generateNodesForZone,
    getActiveNodesForZone: getActiveNodesForZone,
    computeWorldHitRadius: computeWorldHitRadius,
    harvestNode: harvestNode
  });
});
