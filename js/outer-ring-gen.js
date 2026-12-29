(function (root, factory) {
  var data = null;
  if (typeof module !== "undefined" && module.exports && typeof require === "function") {
    try { data = require("./outer-ring-data.js"); } catch (_) {}
  }
  if (!data && root && root.OUTER_RING_DATA) {
    data = root.OUTER_RING_DATA;
  }
  var exported = factory(data);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (root && typeof root === "object") {
    root.OUTER_RING_GEN = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function (DATA) {
  "use strict";

  function getData() {
    if (DATA) return DATA;
    if (typeof globalThis !== "undefined" && globalThis.OUTER_RING_DATA) {
      DATA = globalThis.OUTER_RING_DATA;
      return DATA;
    }
    throw new Error("OUTER_RING_DATA is required before OUTER_RING_GEN");
  }

  // Hash 32-bit tất định (FNV-1a + Murmur3 fmix32) -> [0, 1)
  function hashU32(seed, cx, cy, salt) {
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
    return h >>> 0;
  }

  function hash2D(seed, cx, cy, salt) {
    return hashU32(seed, cx, cy, salt) / 4294967296;
  }

  // Đọc đúng nhánh chủ tu (state.branchId === "quy-tu"); TUYỆT ĐỐI KHÔNG suy từ ghostTaint
  function isQuyTuPath(state) {
    return Boolean(state && typeof state === "object" && state.branchId === "quy-tu");
  }

  function isInBounds(cx, cy, radius) {
    var r = radius != null ? radius : getData().RING_CONFIG.radius;
    var x = Math.trunc(cx), y = Math.trunc(cy);
    return Math.abs(x) <= r && Math.abs(y) <= r;
  }

  function makeExitEdges(cx, cy, radius) {
    return {
      N: cy > -radius,
      S: cy < radius,
      W: cx > -radius,
      E: cx < radius
    };
  }

  // 4 góc phần tư an toàn cho chướng ngại vật (chừa hẳn hành lang chữ thập giữa tâm và 4 cổng N/S/E/W)
  var SAFE_QUADRANTS = [
    { xMin: 0.14, xMax: 0.34, yMin: 0.14, yMax: 0.32 }, // NW
    { xMin: 0.66, xMax: 0.86, yMin: 0.14, yMax: 0.32 }, // NE
    { xMin: 0.14, xMax: 0.34, yMin: 0.68, yMax: 0.86 }, // SW
    { xMin: 0.66, xMax: 0.86, yMin: 0.68, yMax: 0.86 }  // SE
  ];

  function buildColliderPoly(cxN, cyN, rx, ry, seed, cx, cy, idx) {
    var pts = [];
    var sides = 6;
    for (var k = 0; k < sides; k++) {
      var ang = (Math.PI * 2 * k) / sides + hash2D(seed, cx, cy, "ca" + idx + "_" + k) * 0.35;
      var radScale = 0.78 + hash2D(seed, cx, cy, "cr" + idx + "_" + k) * 0.22;
      var px = Math.max(0.06, Math.min(0.94, cxN + Math.cos(ang) * rx * radScale));
      var py = Math.max(0.06, Math.min(0.94, cyN + Math.sin(ang) * ry * radScale));
      pts.push([Number(px.toFixed(4)), Number(py.toFixed(4))]);
    }
    return pts;
  }

  function resolveBiomesForCoord(cx, cy) {
    var d = getData();
    var outerLandmarks = d.LANDMARK_COORDS.filter(function (lm) { return !lm.safeHub; });
    var ranked = outerLandmarks.map(function (lm) {
      var dist = Math.hypot(cx - lm.cx, cy - lm.cy);
      return { lm: lm, dist: dist };
    });
    ranked.sort(function (a, b) {
      if (a.dist !== b.dist) return a.dist - b.dist;
      return a.lm.zoneId < b.lm.zoneId ? -1 : 1;
    });
    var primary = ranked[0];
    var secondary = ranked[1] || null;
    var blendRatio = d.RING_CONFIG.biomeBlendRatio || 0.3;
    var secondaryBiomeId = null;
    var blendWeight = 0;
    if (secondary && primary.dist > 0) {
      var ratioDiff = (secondary.dist - primary.dist) / Math.max(1, secondary.dist);
      if (ratioDiff <= blendRatio) {
        secondaryBiomeId = secondary.lm.zoneId;
        blendWeight = Number((blendRatio * (1 - ratioDiff / blendRatio)).toFixed(3));
      }
    }
    return {
      biomeId: primary.lm.zoneId,
      secondaryBiomeId: secondaryBiomeId,
      blendWeight: blendWeight,
      nearestLandmark: primary.lm
    };
  }

  function generateChunk(worldSeed, cx, cy, opts) {
    var d = getData();
    var cfg = d.RING_CONFIG;
    var radius = (opts && Number.isFinite(Number(opts.radius))) ? Math.trunc(Number(opts.radius)) : cfg.radius;
    var x = Math.trunc(Number(cx));
    var y = Math.trunc(Number(cy));
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > radius || Math.abs(y) > radius) {
      return null;
    }

    var key = x + "," + y;
    var chebyshev = Math.max(Math.abs(x), Math.abs(y));
    var exitEdges = makeExitEdges(x, y, radius);

    var lm = d.getLandmarkAt(x, y);
    if (lm) {
      return {
        key: key,
        cx: x,
        cy: y,
        chebyshev: chebyshev,
        isLandmark: true,
        safeHub: Boolean(lm.safeHub),
        zoneId: lm.zoneId,
        name: lm.name,
        minFloor: lm.minFloor || 0,
        exitEdges: exitEdges
      };
    }

    var biomeInfo = resolveBiomesForCoord(x, y);
    var biome = d.getBiomeProfile(biomeInfo.biomeId);
    var secBiome = biomeInfo.secondaryBiomeId ? d.getBiomeProfile(biomeInfo.secondaryBiomeId) : null;

    // 1. Sinh colliders trong 4 góc phần tư an toàn (tuyệt đối không chặn tâm & 4 cổng biên N/S/E/W)
    var colliders = [];
    for (var q = 0; q < SAFE_QUADRANTS.length; q++) {
      var rSkip = hash2D(worldSeed, x, y, "colSkip_" + q);
      if (q === 3 && rSkip < 0.35) continue; // 3-4 chướng ngại vật mỗi ô
      var quad = SAFE_QUADRANTS[q];
      var colX = quad.xMin + hash2D(worldSeed, x, y, "colX_" + q) * (quad.xMax - quad.xMin);
      var colY = quad.yMin + hash2D(worldSeed, x, y, "colY_" + q) * (quad.yMax - quad.yMin);
      var rx = 0.045 + hash2D(worldSeed, x, y, "colRx_" + q) * 0.03;
      var ry = 0.045 + hash2D(worldSeed, x, y, "colRy_" + q) * 0.03;
      var colKind = hash2D(worldSeed, x, y, "colKind_" + q) < 0.32 ? "water" : "wall";
      colliders.push({
        id: "wc-" + key + "-" + q,
        kind: colKind,
        pts: buildColliderPoly(colX, colY, rx, ry, worldSeed, x, y, q)
      });
    }

    // 2. Sinh props thị giác mực/sương
    var propCount = 12 + Math.floor(hash2D(worldSeed, x, y, "propCount") * 7);
    var propKinds = (biome.propKinds && biome.propKinds.length) ? biome.propKinds : ["dead_tree", "moss_rock"];
    var secPropKinds = (secBiome && secBiome.propKinds && secBiome.propKinds.length) ? secBiome.propKinds : propKinds;
    var props = [];
    for (var p = 0; p < propCount; p++) {
      var useSec = secBiome && hash2D(worldSeed, x, y, "propSec_" + p) < biomeInfo.blendWeight;
      var pool = useSec ? secPropKinds : propKinds;
      var kind = pool[Math.floor(hash2D(worldSeed, x, y, "propKind_" + p) * pool.length)];
      var pnx = 0.06 + hash2D(worldSeed, x, y, "propX_" + p) * 0.88;
      var pny = 0.08 + hash2D(worldSeed, x, y, "propY_" + p) * 0.84;
      // Tránh che kín tâm spawn
      if (Math.abs(pnx - 0.5) < 0.07 && Math.abs(pny - 0.5) < 0.07) {
        pnx = pnx < 0.5 ? 0.38 : 0.62;
      }
      props.push({
        id: "wp-" + key + "-" + p,
        kind: kind,
        nx: Number(pnx.toFixed(4)),
        ny: Number(pny.toFixed(4)),
        scale: Number((0.75 + hash2D(worldSeed, x, y, "propS_" + p) * 0.65).toFixed(2)),
        fromSecondary: Boolean(useSec)
      });
    }

    // 3. Sinh mobSpawns (2–4 bãi quái tuần tra, tierMod tăng theo chebyshev)
    var mobCount = 2 + Math.floor(hash2D(worldSeed, x, y, "mobCount") * 3); // 2..4
    var mobPool = (biome.mobPool && biome.mobPool.length) ? biome.mobPool : [];
    var tierMod = Number((1 + Math.max(0, chebyshev - 1) * 0.22).toFixed(2));
    var mobAnchors = [
      { nx: 0.32, ny: 0.44 },
      { nx: 0.68, ny: 0.44 },
      { nx: 0.34, ny: 0.62 },
      { nx: 0.66, ny: 0.62 }
    ];
    var mobSpawns = [];
    for (var m = 0; m < mobCount; m++) {
      var anchor = mobAnchors[m % mobAnchors.length];
      var mnx = Number((anchor.nx + (hash2D(worldSeed, x, y, "mobDx_" + m) - 0.5) * 0.1).toFixed(4));
      var mny = Number((anchor.ny + (hash2D(worldSeed, x, y, "mobDy_" + m) - 0.5) * 0.1).toFixed(4));
      var p2x = Number(Math.max(0.18, Math.min(0.82, mnx + (hash2D(worldSeed, x, y, "patX_" + m) - 0.5) * 0.12)).toFixed(4));
      var p2y = Number(Math.max(0.22, Math.min(0.78, mny + (hash2D(worldSeed, x, y, "patY_" + m) - 0.5) * 0.12)).toFixed(4));
      var entry = mobPool.length
        ? mobPool[Math.floor(hash2D(worldSeed, x, y, "mobPick_" + m) * mobPool.length)]
        : { id: "wild-foe", name: "Dị Ảnh Hoang Dã", assetPath: "", fallbackAsset: "foe.png", hasCustomAsset: false, tint: "#7b8f9c", scale: 1, animMode: "breathe" };
      mobSpawns.push({
        id: "mob-" + key + "-" + m,
        kind: "wild_mob",
        chunkKey: key,
        mobId: entry.id,
        name: entry.name,
        assetPath: entry.assetPath,
        fallbackAsset: entry.fallbackAsset || "foe.png",
        hasCustomAsset: Boolean(entry.hasCustomAsset),
        tint: entry.tint || null,
        scale: entry.scale || 1,
        animMode: entry.animMode || "breathe",
        nx: mnx,
        ny: mny,
        radius: 0.056,
        patrolPts: [[mnx, mny], [p2x, p2y]],
        tierMod: tierMod,
        hint: "Quái hoang (Bậc ×" + tierMod.toFixed(2) + ") — chạm để giao chiến"
      });
    }

    // 4. Optional minor POI (45% cơ hội)
    var pois = [];
    if (hash2D(worldSeed, x, y, "poiRoll") < 0.45) {
      var poiTypes = [
        { kind: "hidden", name: "Tàn Bia Hoang Dã", hint: "Dò dấu tích cổ nhận cơ duyên" },
        { kind: "hidden", name: "Mạch Linh Vỡ Vụn", hint: "Hấp thu dư khí trên đất hoang" }
      ];
      var pt = poiTypes[Math.floor(hash2D(worldSeed, x, y, "poiType") * poiTypes.length)];
      pois.push({
        id: "poi-" + key + "-0",
        kind: pt.kind,
        name: pt.name,
        nx: Number((0.46 + (hash2D(worldSeed, x, y, "poiX") - 0.5) * 0.18).toFixed(4)),
        ny: Number((0.30 + (hash2D(worldSeed, x, y, "poiY") - 0.5) * 0.1).toFixed(4)),
        radius: 0.052,
        hint: pt.hint
      });
    }

    // 5. Roll linhDiCandidate tất định (0 trong vùng đệm safeCenterChebyshev)
    var linhDiRoll = hash2D(worldSeed, x, y, "linhDi");
    var linhDiCandidate = null;
    if (chebyshev > cfg.safeCenterChebyshev) {
      var defRate = cfg.linhDiRates.default;
      var qtRate = cfg.linhDiRates.quyTu;
      var visibility = linhDiRoll < defRate ? "all" : (linhDiRoll < qtRate ? "quyTuOnly" : "none");
      if (visibility !== "none") {
        var ldPool = (biome.linhDiPool && biome.linhDiPool.length) ? biome.linhDiPool : [];
        var ldEntry = ldPool.length
          ? ldPool[Math.floor(hash2D(worldSeed, x, y, "ldPick") * ldPool.length)]
          : { id: "ld-generic", name: "Dị Tượng Linh Dị", assetPath: "", fallbackAsset: "foe.png", hasCustomAsset: false, tint: "#9b74bd", scale: 1.08, animMode: "phase_flicker" };
        var lnx = Number((0.5 + (hash2D(worldSeed, x, y, "ldX") < 0.5 ? -0.14 : 0.14) + (hash2D(worldSeed, x, y, "ldDx") - 0.5) * 0.06).toFixed(4));
        var lny = Number((0.5 + (hash2D(worldSeed, x, y, "ldY") < 0.5 ? -0.12 : 0.12) + (hash2D(worldSeed, x, y, "ldDy") - 0.5) * 0.06).toFixed(4));
        linhDiCandidate = {
          id: "linhdi-" + key,
          kind: "linh_di",
          chunkKey: key,
          linhDiId: ldEntry.id,
          name: ldEntry.name,
          visibility: visibility,
          roll: linhDiRoll,
          assetPath: ldEntry.assetPath,
          fallbackAsset: ldEntry.fallbackAsset || "foe.png",
          hasCustomAsset: Boolean(ldEntry.hasCustomAsset),
          tint: ldEntry.tint || "#9b74bd",
          scale: ldEntry.scale || 1.08,
          animMode: ldEntry.animMode || "phase_flicker",
          nx: lnx,
          ny: lny,
          radius: 0.064,
          tierMod: tierMod,
          hint: "Hiện tượng Linh Dị — chạm để khảo sát"
        };
      }
    }

    return {
      key: key,
      cx: x,
      cy: y,
      chebyshev: chebyshev,
      isLandmark: false,
      biomeId: biomeInfo.biomeId,
      secondaryBiomeId: biomeInfo.secondaryBiomeId,
      blendWeight: biomeInfo.blendWeight,
      name: biome.name,
      minFloor: biome.minFloor || 1,
      ambientTaintMod: biome.ambientTaintMod || 1,
      palette: biome.palette,
      secondaryPalette: secBiome ? secBiome.palette : null,
      fog: biome.fog,
      worldSize: { w: cfg.chunkW, h: cfg.chunkH },
      exitEdges: exitEdges,
      props: props,
      colliders: colliders,
      mobSpawns: mobSpawns,
      pois: pois,
      linhDiRoll: linhDiRoll,
      linhDiCandidate: linhDiCandidate
    };
  }

  var CLEARED_WILD_CAP = 250;
  var CLEARED_MAX_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  function isExemptClearedKey(key) {
    return typeof key === "string" && (key.indexOf("domain_portal:") === 0 || key.indexOf("domain_coord:") === 0);
  }

  function isClearedEntry(clearedChunks, entryKey, nowMs) {
    if (!clearedChunks || typeof clearedChunks !== "object") return false;
    var val = clearedChunks[entryKey];
    if (val === true) return true;
    var exp = Number(val);
    if (!Number.isFinite(exp) || exp <= 0) return false;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    return exp > now;
  }

  function getVisibleLinhDiNodes(chunk, isQuyTu, clearedChunks, nowMs) {
    if (!chunk || chunk.isLandmark || !chunk.linhDiCandidate) return [];
    var node = chunk.linhDiCandidate;
    if (isClearedEntry(clearedChunks, node.id, nowMs) || isClearedEntry(clearedChunks, chunk.key + ":linhdi", nowMs)) {
      return [];
    }
    if (node.visibility === "all") return [node];
    if (node.visibility === "quyTuOnly" && Boolean(isQuyTu)) return [node];
    return [];
  }

  function pruneClearedChunks(clearedChunks, nowMs) {
    var out = {};
    if (!clearedChunks || typeof clearedChunks !== "object" || Array.isArray(clearedChunks)) return out;
    var now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    var maxExp = now + CLEARED_MAX_TTL_MS;
    var keys = Object.keys(clearedChunks);
    var wildEntries = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (typeof k !== "string" || k.length === 0 || k.length > 64) continue;
      var val = clearedChunks[k];
      if (isExemptClearedKey(k)) {
        if (val === true) {
          out[k] = true;
        } else {
          var eExp = Number(val);
          if (Number.isFinite(eExp) && eExp > now) out[k] = Math.floor(eExp);
        }
        continue;
      }
      if (val === true) {
        wildEntries.push({ key: k, value: true, rank: 0 });
      } else {
        var exp = Number(val);
        if (Number.isFinite(exp) && exp > now) {
          var clampedExp = Math.min(Math.floor(exp), Math.floor(maxExp));
          wildEntries.push({ key: k, value: clampedExp, rank: clampedExp });
        }
      }
    }
    if (wildEntries.length > CLEARED_WILD_CAP) {
      wildEntries.sort(function (a, b) {
        if (b.rank !== a.rank) return b.rank - a.rank;
        return a.key < b.key ? -1 : 1;
      });
      wildEntries = wildEntries.slice(0, CLEARED_WILD_CAP);
    }
    for (var j = 0; j < wildEntries.length; j++) {
      out[wildEntries[j].key] = wildEntries[j].value;
    }
    return out;
  }

  function deriveWorldSeed(seedSource) {
    var s = String(seedSource || "hvtd-default-seed");
    var h = hashU32(s, 0, 0, "worldSeed");
    return (h % 2147483000) + 1;
  }

  return {
    hash2D: hash2D,
    hashU32: hashU32,
    isQuyTuPath: isQuyTuPath,
    isInBounds: isInBounds,
    generateChunk: generateChunk,
    getVisibleLinhDiNodes: getVisibleLinhDiNodes,
    isClearedEntry: isClearedEntry,
    pruneClearedChunks: pruneClearedChunks,
    deriveWorldSeed: deriveWorldSeed
  };
});
