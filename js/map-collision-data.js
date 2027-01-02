/**
 * js/map-collision-data.js — Dữ Liệu Lưới Va Chạm 80×45 (Godot-Ready, Data-Driven)
 * Tách hoàn toàn khỏi logic di chuyển và render.
 * Hệ tọa độ thế giới: 1600×900 | Lưới: 80 cột × 45 hàng | Ô: 20×20 px.
 * Mã ô:
 *   0 = Đi tự do / cầu gỗ
 *   1 = Vật cản cứng (tường, nhà, miếu, đá)
 *   2 = Sông / nước (chặn đi bộ; cho qua nếu opts.canTraverseWater === true)
 *   3 = Địa hình xấu / làm chậm (bùn, nước nông, gạch vỡ; tốc độ ~0.65×)
 *   4 = Cửa / vùng chuyển map
 */
(function (global) {
  "use strict";

  var GRID_COLS = 80;
  var GRID_ROWS = 45;
  var TILE_SIZE = 20;
  var WORLD_W = 1600;
  var WORLD_H = 900;
  var CELL_COUNT = GRID_COLS * GRID_ROWS;

  var CELL_CODES = Object.freeze({
    WALKABLE: 0,
    SOLID: 1,
    WATER: 2,
    SLOW: 3,
    PORTAL: 4
  });

  var LEGEND = Object.freeze({
    0: "walkable",
    1: "solid",
    2: "water",
    3: "slow",
    4: "portal"
  });

  var MAP_IDS = Object.freeze([
    "hanh-tran-bien-gioi",
    "vong-the-bien-gioi",
    "hu-anh-tram-lam",
    "u-minh-co-trach",
    "suong-xam-co-thanh",
    "quy-khoc-co-tran",
    "hoang-tuyen-do-khau",
    "co-thien-di-tich",
    "huyet-nguyet-te-dan",
    "thi-son-huyet-hai",
    "phuc-to-than-mieu",
    "vo-gian-hu-hai",
    "vo-thuong-hu-dien",
    "hu-vong-hach-tam",
    "thien-ngoai-tang-vuc"
  ]);

  function makeEmptyEntry() {
    return {
      authored: false,
      cols: GRID_COLS,
      rows: GRID_ROWS,
      tileSize: TILE_SIZE,
      spawn: null,
      portals: [],
      rle: null
    };
  }

  var maps = {};
  for (var i = 0; i < MAP_IDS.length; i++) {
    maps[MAP_IDS[i]] = makeEmptyEntry();
  }

  // Cache giải mã lưới authored & bộ nhớ override tạm (dùng cho Brush / Đi thử / Test)
  var decodedCache = Object.create(null);
  var tempOverrides = Object.create(null);

  function clampCode(v) {
    var n = Number(v) | 0;
    return n < 0 ? 0 : (n > 4 ? 0 : n);
  }

  function createEmptyGrid(fillCode) {
    var g = new Uint8Array(CELL_COUNT);
    var fc = clampCode(fillCode || 0);
    if (fc !== 0) g.fill(fc);
    return g;
  }

  function encodeGrid(grid) {
    if (!grid || typeof grid.length !== "number" || grid.length === 0) return "";
    var len = Math.min(CELL_COUNT, grid.length);
    var parts = [];
    var cur = clampCode(grid[0]);
    var run = 1;
    for (var idx = 1; idx < len; idx++) {
      var val = clampCode(grid[idx]);
      if (val === cur) {
        run++;
      } else {
        parts.push(cur + "x" + run);
        cur = val;
        run = 1;
      }
    }
    parts.push(cur + "x" + run);
    if (len < CELL_COUNT) {
      parts.push("0x" + (CELL_COUNT - len));
    }
    return parts.join(",");
  }

  function decodeGrid(rle, cols, rows) {
    var c = Math.max(1, Number(cols) || GRID_COLS);
    var r = Math.max(1, Number(rows) || GRID_ROWS);
    var total = c * r;
    var out = new Uint8Array(total);
    if (typeof rle !== "string" || !rle.trim()) return out;
    var tokens = rle.split(",");
    var ptr = 0;
    for (var t = 0; t < tokens.length && ptr < total; t++) {
      var tok = tokens[t].trim();
      if (!tok) continue;
      var sep = tok.indexOf("x");
      var code, count;
      if (sep === -1) {
        code = clampCode(tok);
        count = 1;
      } else {
        code = clampCode(tok.slice(0, sep));
        count = Math.max(0, parseInt(tok.slice(sep + 1), 10) || 0);
      }
      var end = Math.min(total, ptr + count);
      for (var k = ptr; k < end; k++) out[k] = code;
      ptr = end;
    }
    return out;
  }

  function hasAuthoredGrid(mapId) {
    var entry = mapId && maps[mapId];
    return Boolean(entry && entry.authored === true && typeof entry.rle === "string" && entry.rle.length > 0);
  }

  function hasTempOverride(mapId) {
    return Boolean(mapId && tempOverrides[mapId] && tempOverrides[mapId].grid);
  }

  function hasActiveGrid(mapId) {
    return hasTempOverride(mapId) || hasAuthoredGrid(mapId);
  }

  function getActiveGrid(mapId) {
    if (!mapId) return null;
    if (tempOverrides[mapId] && tempOverrides[mapId].grid) {
      return tempOverrides[mapId].grid;
    }
    if (!hasAuthoredGrid(mapId)) return null;
    var entry = maps[mapId];
    var cached = decodedCache[mapId];
    if (!cached || cached.rle !== entry.rle) {
      cached = {
        rle: entry.rle,
        grid: decodeGrid(entry.rle, entry.cols || GRID_COLS, entry.rows || GRID_ROWS)
      };
      decodedCache[mapId] = cached;
    }
    return cached.grid;
  }

  function getMapMeta(mapId) {
    var base = (mapId && maps[mapId]) || null;
    var ov = (mapId && tempOverrides[mapId]) || null;
    if (!base && !ov) return null;
    return {
      authored: Boolean(base && base.authored),
      isTempOverride: Boolean(ov && ov.grid),
      cols: (base && base.cols) || GRID_COLS,
      rows: (base && base.rows) || GRID_ROWS,
      tileSize: (base && base.tileSize) || TILE_SIZE,
      spawn: (ov && ov.spawn !== undefined) ? ov.spawn : (base ? base.spawn : null),
      portals: (ov && Array.isArray(ov.portals)) ? ov.portals : (base && Array.isArray(base.portals) ? base.portals : [])
    };
  }

  function setTempOverrideGrid(mapId, grid, metaOpt) {
    if (!mapId) return false;
    if (!grid) {
      delete tempOverrides[mapId];
      return true;
    }
    var arr = new Uint8Array(CELL_COUNT);
    var len = Math.min(CELL_COUNT, grid.length || 0);
    for (var k = 0; k < len; k++) arr[k] = clampCode(grid[k]);
    var prev = tempOverrides[mapId] || {};
    var meta = metaOpt && typeof metaOpt === "object" ? metaOpt : {};
    tempOverrides[mapId] = {
      grid: arr,
      spawn: meta.spawn !== undefined ? meta.spawn : prev.spawn,
      portals: Array.isArray(meta.portals) ? meta.portals : prev.portals
    };
    return true;
  }

  function clearTempOverrideGrid(mapId) {
    if (mapId) {
      delete tempOverrides[mapId];
    } else {
      tempOverrides = Object.create(null);
    }
  }

  function getCell(mapId, col, row) {
    var grid = getActiveGrid(mapId);
    if (!grid) return null;
    var c = Math.floor(Number(col));
    var r = Math.floor(Number(row));
    if (!Number.isFinite(c) || !Number.isFinite(r)) return CELL_CODES.SOLID;
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return CELL_CODES.SOLID;
    return grid[r * GRID_COLS + c];
  }

  function worldToCell(px, py) {
    var col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(Number(px || 0) / TILE_SIZE)));
    var row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(Number(py || 0) / TILE_SIZE)));
    return { col: col, row: row };
  }

  function cellToWorldCenter(col, row) {
    var c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(Number(col || 0))));
    var r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(Number(row || 0))));
    var x = c * TILE_SIZE + TILE_SIZE * 0.5;
    var y = r * TILE_SIZE + TILE_SIZE * 0.5;
    return { col: c, row: r, x: x, y: y, nx: x / WORLD_W, ny: y / WORLD_H };
  }

  function getCellAtWorld(mapId, px, py) {
    var grid = getActiveGrid(mapId);
    if (!grid) return null;
    var pos = worldToCell(px, py);
    return grid[pos.row * GRID_COLS + pos.col];
  }

  function findNearestWalkable(mapId, px, py) {
    var grid = getActiveGrid(mapId);
    var start = worldToCell(px, py);
    if (!grid) {
      return cellToWorldCenter(start.col, start.row);
    }
    var startIdx = start.row * GRID_COLS + start.col;
    if (grid[startIdx] === CELL_CODES.WALKABLE) {
      return cellToWorldCenter(start.col, start.row);
    }

    var visited = new Uint8Array(CELL_COUNT);
    var queueCol = new Int16Array(CELL_COUNT);
    var queueRow = new Int16Array(CELL_COUNT);
    var head = 0;
    var tail = 0;

    visited[startIdx] = 1;
    queueCol[tail] = start.col;
    queueRow[tail] = start.row;
    tail++;

    var dCol = [1, -1, 0, 0];
    var dRow = [0, 0, 1, -1];
    var fallbackSlow = null;

    while (head < tail) {
      var cc = queueCol[head];
      var cr = queueRow[head];
      head++;
      var code = grid[cr * GRID_COLS + cc];
      if (code === CELL_CODES.WALKABLE) {
        return cellToWorldCenter(cc, cr);
      }
      if (!fallbackSlow && (code === CELL_CODES.SLOW || code === CELL_CODES.PORTAL)) {
        fallbackSlow = cellToWorldCenter(cc, cr);
      }
      for (var d = 0; d < 4; d++) {
        var nc = cc + dCol[d];
        var nr = cr + dRow[d];
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        var nIdx = nr * GRID_COLS + nc;
        if (visited[nIdx]) continue;
        visited[nIdx] = 1;
        queueCol[tail] = nc;
        queueRow[tail] = nr;
        tail++;
      }
    }

    return fallbackSlow || cellToWorldCenter(start.col, start.row);
  }

  function exportMapJson(mapId, gridOpt, metaOpt) {
    var entry = (mapId && maps[mapId]) || makeEmptyEntry();
    var ov = (mapId && tempOverrides[mapId]) || null;
    var grid = gridOpt || (ov && ov.grid) || (hasAuthoredGrid(mapId) ? getActiveGrid(mapId) : createEmptyGrid(0));
    var meta = metaOpt && typeof metaOpt === "object" ? metaOpt : {};
    var spawn = meta.spawn !== undefined ? meta.spawn : (ov && ov.spawn !== undefined ? ov.spawn : entry.spawn);
    var portals = Array.isArray(meta.portals) ? meta.portals : (ov && Array.isArray(ov.portals) ? ov.portals : (entry.portals || []));
    var authored = meta.authored !== undefined ? Boolean(meta.authored) : Boolean(gridOpt || (ov && ov.grid) || entry.authored);
    return {
      version: 1,
      mapId: String(mapId || ""),
      authored: authored,
      cols: GRID_COLS,
      rows: GRID_ROWS,
      tileSize: TILE_SIZE,
      worldWidth: WORLD_W,
      worldHeight: WORLD_H,
      legend: LEGEND,
      spawn: spawn || null,
      portals: portals,
      rle: encodeGrid(grid)
    };
  }

  function exportAllJson(overridesOpt) {
    var ovMap = overridesOpt && typeof overridesOpt === "object" ? overridesOpt : null;
    var outMaps = {};
    for (var i = 0; i < MAP_IDS.length; i++) {
      var id = MAP_IDS[i];
      var custom = ovMap && ovMap[id] ? ovMap[id] : null;
      if (custom && custom.grid) {
        outMaps[id] = exportMapJson(id, custom.grid, custom);
      } else {
        outMaps[id] = exportMapJson(id);
      }
    }
    return {
      version: 1,
      cols: GRID_COLS,
      rows: GRID_ROWS,
      tileSize: TILE_SIZE,
      worldWidth: WORLD_W,
      worldHeight: WORLD_H,
      legend: LEGEND,
      maps: outMaps
    };
  }

  global.MAP_COLLISION_DATA = {
    GRID_COLS: GRID_COLS,
    GRID_ROWS: GRID_ROWS,
    TILE_SIZE: TILE_SIZE,
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    CELL_COUNT: CELL_COUNT,
    CELL_CODES: CELL_CODES,
    LEGEND: LEGEND,
    MAP_IDS: MAP_IDS,
    maps: maps,
    createEmptyGrid: createEmptyGrid,
    encodeGrid: encodeGrid,
    decodeGrid: decodeGrid,
    worldToCell: worldToCell,
    cellToWorldCenter: cellToWorldCenter,
    hasAuthoredGrid: hasAuthoredGrid,
    hasTempOverride: hasTempOverride,
    hasActiveGrid: hasActiveGrid,
    getActiveGrid: getActiveGrid,
    getMapMeta: getMapMeta,
    getCell: getCell,
    getCellAtWorld: getCellAtWorld,
    setTempOverrideGrid: setTempOverrideGrid,
    clearTempOverrideGrid: clearTempOverrideGrid,
    findNearestWalkable: findNearestWalkable,
    exportMapJson: exportMapJson,
    exportAllJson: exportAllJson
  };
})(typeof window !== "undefined" ? window : globalThis);
