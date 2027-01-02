/**
 * js/map-collision-editor.js — Công Cụ Brush Tô Lưới Va Chạm 80×45 (?editCollision=1)
 * Chỉ lazy-load khi URL có ?editCollision=1. Tối ưu màn ngang (844×390, 915×412, 1280×720).
 * Dọn sạch toàn bộ listener, style inject và tempOverride khi đóng.
 */
(function (global) {
  "use strict";

  var DRAFT_KEY = "hvtd_collision_draft_v1";
  var MAX_HISTORY = 40;
  var STYLE_ID = "hv-ce-style";
  var ROOT_ID = "hv-ce-root";

  var MAP_LABELS = {
    "hanh-tran-bien-gioi": "Hành Trấn Biên Giới",
    "vong-the-bien-gioi": "Vọng Thê Biên Giới",
    "hu-anh-tram-lam": "Hư Ảnh Trầm Lâm",
    "u-minh-co-trach": "U Minh Cổ Trạch",
    "suong-xam-co-thanh": "Sương Xám Cổ Thành",
    "quy-khoc-co-tran": "Quỷ Khốc Cổ Trận",
    "hoang-tuyen-do-khau": "Hoàng Tuyền Độ Khẩu",
    "co-thien-di-tich": "Cổ Thiên Di Tích",
    "huyet-nguyet-te-dan": "Huyết Nguyệt Tế Đàn",
    "thi-son-huyet-hai": "Thi Sơn Huyết Hải",
    "phuc-to-than-mieu": "Phục Tô Thần Miếu",
    "vo-gian-hu-hai": "Vô Gián Hư Hải",
    "vo-thuong-hu-dien": "Vô Thượng Hư Điện",
    "hu-vong-hach-tam": "Hư Võng Hạch Tâm",
    "thien-ngoai-tang-vuc": "Thiên Ngoại Táng Vực"
  };

  var CODE_META = [
    { code: 0, label: "0 Đi", color: "#94a3b8" },
    { code: 1, label: "1 Cứng", color: "#ef4444" },
    { code: 2, label: "2 Nước", color: "#38bdf8" },
    { code: 3, label: "3 Chậm", color: "#d97706" },
    { code: 4, label: "4 Cửa", color: "#a855f7" }
  ];

  var TOOL_META = [
    { id: "brush", label: "Bút" },
    { id: "rect", label: "Chữ nhật" },
    { id: "bucket", label: "Đổ vùng" },
    { id: "eyedropper", label: "Hút màu" },
    { id: "spawn", label: "Đặt Spawn" },
    { id: "pan", label: "Pan" }
  ];

  var S = {
    mounted: false,
    root: null,
    fileInput: null,
    listeners: [],
    mapId: "hanh-tran-bien-gioi",
    code: 1,
    tool: "brush",
    brushSize: 1,
    zoom: 1,
    camX: 0,
    camY: 0,
    alpha: 0.45,
    showGrid: true,
    playtest: false,
    collapsed: false,
    dockSide: "right",
    activeTab: "paint",
    drafts: {},      // { [mapId]: { grid: Uint8Array, spawn: {nx,ny,facing}|null, portals: [] } }
    undoStack: {},   // { [mapId]: Uint8Array[] }
    redoStack: {},   // { [mapId]: Uint8Array[] }
    drag: null,
    statusText: "Sẵn sàng tô lưới 80×45"
  };

  function mcd() { return global.MAP_COLLISION_DATA; }
  function pm() { return global.PIXEL_MAP; }
  function eng() { return global.PIXEL_MAP_ENGINE; }

  function listen(el, ev, fn, opt) {
    if (!el || !el.addEventListener) return;
    el.addEventListener(ev, fn, opt);
    S.listeners.push([el, ev, fn, opt]);
  }

  function clearListeners() {
    for (var i = 0; i < S.listeners.length; i++) {
      var item = S.listeners[i];
      if (item[0] && item[0].removeEventListener) {
        item[0].removeEventListener(item[1], item[2], item[3]);
      }
    }
    S.listeners = [];
  }

  function cloneGrid(g) {
    var out = new Uint8Array(mcd().CELL_COUNT);
    if (g && g.length) out.set(g.subarray ? g.subarray(0, out.length) : g.slice(0, out.length));
    return out;
  }

  function ensureDraft(mapId) {
    if (!S.drafts[mapId]) {
      var base = mcd().getActiveGrid(mapId);
      var meta = mcd().getMapMeta(mapId);
      S.drafts[mapId] = {
        grid: base ? cloneGrid(base) : mcd().createEmptyGrid(0),
        spawn: meta && meta.spawn ? Object.assign({}, meta.spawn) : null,
        portals: meta && Array.isArray(meta.portals) ? meta.portals.slice() : []
      };
    }
    if (!S.undoStack[mapId]) S.undoStack[mapId] = [];
    if (!S.redoStack[mapId]) S.redoStack[mapId] = [];
    return S.drafts[mapId];
  }

  function pushUndo(mapId) {
    var d = ensureDraft(mapId);
    var st = S.undoStack[mapId];
    st.push(cloneGrid(d.grid));
    if (st.length > MAX_HISTORY) st.shift();
    S.redoStack[mapId] = [];
  }

  function loadDraftsFromStorage() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.maps) return;
      Object.keys(parsed.maps).forEach(function (id) {
        var entry = parsed.maps[id];
        if (entry && typeof entry.rle === "string") {
          S.drafts[id] = {
            grid: mcd().decodeGrid(entry.rle, mcd().GRID_COLS, mcd().GRID_ROWS),
            spawn: entry.spawn || null,
            portals: Array.isArray(entry.portals) ? entry.portals : []
          };
        }
      });
    } catch (_) {}
  }

  function saveDraftsToStorage() {
    try {
      if (!global.localStorage) return;
      var out = { version: 1, savedAt: Date.now(), maps: {} };
      Object.keys(S.drafts).forEach(function (id) {
        var d = S.drafts[id];
        out.maps[id] = {
          rle: mcd().encodeGrid(d.grid),
          spawn: d.spawn || null,
          portals: d.portals || []
        };
      });
      global.localStorage.setItem(DRAFT_KEY, JSON.stringify(out));
    } catch (_) {}
  }

  function syncRendererOverlay(rectPreview) {
    var d = ensureDraft(S.mapId);
    mcd().setTempOverrideGrid(S.mapId, d.grid, { spawn: d.spawn, portals: d.portals });
    if (pm() && typeof pm().setEditorView === "function") {
      pm().setEditorView({
        active: true,
        playtest: S.playtest,
        zoom: S.playtest ? 1 : S.zoom,
        camX: S.camX,
        camY: S.camY
      });
    }
    if (pm() && typeof pm().setCollisionOverlay === "function") {
      pm().setCollisionOverlay({
        visible: S.showGrid,
        alpha: S.playtest ? Math.min(0.28, S.alpha) : S.alpha,
        grid: d.grid,
        spawn: d.spawn,
        rectPreview: rectPreview || null
      });
    }
  }

  function paintCellBrush(grid, col, row, code, size) {
    var cols = mcd().GRID_COLS, rows = mcd().GRID_ROWS;
    var half = Math.floor(size / 2);
    var changed = false;
    for (var dr = -half; dr <= half; dr++) {
      var rr = row + dr;
      if (rr < 0 || rr >= rows) continue;
      for (var dc = -half; dc <= half; dc++) {
        var cc = col + dc;
        if (cc < 0 || cc >= cols) continue;
        var idx = rr * cols + cc;
        if (grid[idx] !== code) {
          grid[idx] = code;
          changed = true;
        }
      }
    }
    return changed;
  }

  function paintRect(c0, r0, c1, r1, codeOpt) {
    var d = ensureDraft(S.mapId);
    var cols = mcd().GRID_COLS, rows = mcd().GRID_ROWS;
    var code = codeOpt !== undefined ? codeOpt : S.code;
    var minC = Math.max(0, Math.min(cols - 1, Math.min(c0, c1)));
    var maxC = Math.max(0, Math.min(cols - 1, Math.max(c0, c1)));
    var minR = Math.max(0, Math.min(rows - 1, Math.min(r0, r1)));
    var maxR = Math.max(0, Math.min(rows - 1, Math.max(r0, r1)));
    pushUndo(S.mapId);
    for (var r = minR; r <= maxR; r++) {
      var off = r * cols;
      for (var c = minC; c <= maxC; c++) {
        d.grid[off + c] = code;
      }
    }
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã tô chữ nhật (" + (maxC - minC + 1) + "×" + (maxR - minR + 1) + ") mã " + code);
    renderUi();
    return true;
  }

  function floodFill(col, row, targetCode) {
    var d = ensureDraft(S.mapId);
    var cols = mcd().GRID_COLS, rows = mcd().GRID_ROWS;
    if (col < 0 || col >= cols || row < 0 || row >= rows) return false;
    var startIdx = row * cols + col;
    var orig = d.grid[startIdx];
    if (orig === targetCode) return false;
    pushUndo(S.mapId);
    var q = new Int16Array(mcd().CELL_COUNT * 2);
    var head = 0, tail = 0;
    q[tail++] = col;
    q[tail++] = row;
    d.grid[startIdx] = targetCode;
    var dirs = [1, 0, -1, 0, 0, 1, 0, -1];
    while (head < tail) {
      var cc = q[head++], cr = q[head++];
      for (var k = 0; k < 8; k += 2) {
        var nc = cc + dirs[k], nr = cr + dirs[k + 1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        var ni = nr * cols + nc;
        if (d.grid[ni] !== orig) continue;
        d.grid[ni] = targetCode;
        q[tail++] = nc;
        q[tail++] = nr;
      }
    }
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã đổ vùng mã " + targetCode);
    renderUi();
    return true;
  }

  function seedFromPolygons() {
    var rt = pm() && typeof pm().getRuntime === "function" ? pm().getRuntime() : null;
    var z = rt && rt.zone;
    if (!z || !eng() || typeof eng().pointInPoly !== "function") {
      setStatus("Không tìm thấy zone hiện tại để seed.");
      renderUi();
      return false;
    }
    var d = ensureDraft(S.mapId);
    pushUndo(S.mapId);
    var cols = mcd().GRID_COLS, rows = mcd().GRID_ROWS, ts = mcd().TILE_SIZE;
    var ww = mcd().WORLD_W, wh = mcd().WORLD_H;
    var colsArr = Array.isArray(z.colliders) ? z.colliders : [];
    var bridge = Array.isArray(z.walkableBridge) ? z.walkableBridge : null;
    var grid = d.grid;
    var solidCount = 0, waterCount = 0;

    for (var r = 0; r < rows; r++) {
      var ny = (r * ts + ts * 0.5) / wh;
      var rowOff = r * cols;
      for (var c = 0; c < cols; c++) {
        var nx = (c * ts + ts * 0.5) / ww;
        if (bridge && eng().pointInPoly(nx, ny, bridge)) {
          grid[rowOff + c] = 0;
          continue;
        }
        var hit = 0;
        for (var ci = 0; ci < colsArr.length; ci++) {
          var colObj = colsArr[ci];
          if (colObj && colObj.pts && eng().pointInPoly(nx, ny, colObj.pts)) {
            hit = colObj.kind === "water" ? 2 : 1;
            break;
          }
        }
        grid[rowOff + c] = hit;
        if (hit === 1) solidCount++;
        else if (hit === 2) waterCount++;
      }
    }
    if (z.spawn && Number.isFinite(Number(z.spawn.nx)) && Number.isFinite(Number(z.spawn.ny))) {
      d.spawn = { nx: Number(z.spawn.nx), ny: Number(z.spawn.ny), facing: z.spawn.facing || "up" };
    }
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã seed: " + solidCount + " cứng, " + waterCount + " nước.");
    renderUi();
    return true;
  }

  function undo() {
    var st = S.undoStack[S.mapId];
    if (!st || !st.length) return false;
    var d = ensureDraft(S.mapId);
    S.redoStack[S.mapId].push(cloneGrid(d.grid));
    d.grid = st.pop();
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã Undo (" + st.length + " bước còn lại)");
    renderUi();
    return true;
  }

  function redo() {
    var st = S.redoStack[S.mapId];
    if (!st || !st.length) return false;
    var d = ensureDraft(S.mapId);
    S.undoStack[S.mapId].push(cloneGrid(d.grid));
    d.grid = st.pop();
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã Redo (" + st.length + " bước còn lại)");
    renderUi();
    return true;
  }

  function clearCurrentMap(skipConfirm) {
    if (!skipConfirm && typeof global.confirm === "function") {
      if (!global.confirm("Xóa trắng toàn bộ lưới map " + (MAP_LABELS[S.mapId] || S.mapId) + "?")) return false;
    }
    var d = ensureDraft(S.mapId);
    pushUndo(S.mapId);
    d.grid.fill(0);
    saveDraftsToStorage();
    syncRendererOverlay();
    setStatus("Đã xóa trắng map " + S.mapId);
    renderUi();
    return true;
  }

  function setZoom(z) {
    S.zoom = Math.max(1, Math.min(4, Number(z) || 1));
    if (S.zoom <= 1) { S.camX = 0; S.camY = 0; }
    syncRendererOverlay();
    setStatus("Zoom " + S.zoom + "×");
    renderUi();
  }

  function selectMap(mapId) {
    if (!mapId || mcd().MAP_IDS.indexOf(mapId) === -1) return false;
    S.mapId = mapId;
    S.zoom = 1;
    S.camX = 0;
    S.camY = 0;
    ensureDraft(mapId);
    if (pm() && typeof pm().setZone === "function") {
      pm().setZone(mapId);
    }
    syncRendererOverlay();
    setStatus("Đang mở: " + (MAP_LABELS[mapId] || mapId));
    renderUi();
    return true;
  }

  function togglePlaytest(forceVal) {
    S.playtest = typeof forceVal === "boolean" ? forceVal : !S.playtest;
    var d = ensureDraft(S.mapId);
    mcd().setTempOverrideGrid(S.mapId, d.grid, { spawn: d.spawn, portals: d.portals });
    if (S.playtest) {
      // Đảm bảo nhân vật đứng ở ô hợp lệ khi vào Đi thử
      var rt = pm() && typeof pm().getRuntime === "function" ? pm().getRuntime() : null;
      if (rt && rt.zone && rt.pos && eng() && typeof eng().canOccupy === "function") {
        if (!eng().canOccupy(rt.zone, rt.pos.x, rt.pos.y)) {
          var sp = eng().getSpawnPos(rt.zone);
          rt.pos.x = sp.x;
          rt.pos.y = sp.y;
        }
      }
      setStatus("Chế độ Đi thử — Dùng WASD / Joystick / Chạm để test va chạm");
    } else {
      setStatus("Quay lại chế độ tô lưới 80×45");
    }
    syncRendererOverlay();
    renderUi();
    return S.playtest;
  }

  function exportCurrentJson() {
    var d = ensureDraft(S.mapId);
    return mcd().exportMapJson(S.mapId, d.grid, { spawn: d.spawn, portals: d.portals, authored: true });
  }

  function exportAllJson() {
    return mcd().exportAllJson(S.drafts);
  }

  function triggerDownload(filename, obj) {
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (_) {}
  }

  function importJson(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (obj.maps && typeof obj.maps === "object") {
      var count = 0;
      Object.keys(obj.maps).forEach(function (id) {
        var e = obj.maps[id];
        if (e && typeof e.rle === "string" && mcd().MAP_IDS.indexOf(id) !== -1) {
          S.drafts[id] = {
            grid: mcd().decodeGrid(e.rle, e.cols || mcd().GRID_COLS, e.rows || mcd().GRID_ROWS),
            spawn: e.spawn || null,
            portals: Array.isArray(e.portals) ? e.portals : []
          };
          count++;
        }
      });
      saveDraftsToStorage();
      syncRendererOverlay();
      setStatus("Đã nhập " + count + " map từ JSON.");
      renderUi();
      return count > 0;
    }
    if (typeof obj.rle === "string") {
      var targetId = (obj.mapId && mcd().MAP_IDS.indexOf(obj.mapId) !== -1) ? obj.mapId : S.mapId;
      pushUndo(targetId);
      S.drafts[targetId] = {
        grid: mcd().decodeGrid(obj.rle, obj.cols || mcd().GRID_COLS, obj.rows || mcd().GRID_ROWS),
        spawn: obj.spawn || null,
        portals: Array.isArray(obj.portals) ? obj.portals : []
      };
      S.mapId = targetId;
      S.zoom = 1;
      S.camX = 0;
      S.camY = 0;
      if (pm() && typeof pm().setZone === "function") {
        pm().setZone(targetId);
      }
      saveDraftsToStorage();
      syncRendererOverlay();
      setStatus("Đã nhập JSON cho map " + (MAP_LABELS[targetId] || targetId));
      renderUi();
      return true;
    }
    return false;
  }

  function toggleDock(sideOpt) {
    S.dockSide = (sideOpt === "left" || sideOpt === "right")
      ? sideOpt
      : (S.dockSide === "right" ? "left" : "right");
    if (S.root) {
      S.root.classList.toggle("is-dock-left", S.dockSide === "left");
    }
    setStatus(S.dockSide === "left" ? "Đã neo panel sang trái" : "Đã neo panel sang phải");
    renderUi();
    return S.dockSide;
  }

  function setTab(tabId) {
    S.activeTab = tabId === "file" ? "file" : "paint";
    renderUi();
    return S.activeTab;
  }

  function setStatus(txt) {
    S.statusText = String(txt || "");
  }

  function getCellFromPointer(ev) {
    if (!pm() || typeof pm().screenToWorld !== "function") return null;
    var wpt = pm().screenToWorld(ev.clientX, ev.clientY);
    if (!wpt) return null;
    var cell = mcd().worldToCell(wpt.x, wpt.y);
    return { col: cell.col, row: cell.row, wx: wpt.x, wy: wpt.y };
  }

  function onCanvasPointerDown(ev) {
    if (!S.mounted || S.playtest) return;
    var rt = pm() && typeof pm().getRuntime === "function" ? pm().getRuntime() : null;
    if (!rt || ev.target !== rt.canvas) return;
    ev.preventDefault();
    ev.stopPropagation();

    var usePan = S.tool === "pan" || ev.button === 2 || ev.button === 1;
    if (usePan) {
      S.drag = { mode: "pan", pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, startCamX: S.camX, startCamY: S.camY };
      return;
    }

    var hit = getCellFromPointer(ev);
    if (!hit) return;
    var d = ensureDraft(S.mapId);

    if (S.tool === "eyedropper") {
      S.code = d.grid[hit.row * mcd().GRID_COLS + hit.col];
      S.tool = "brush";
      setStatus("Đã hút mã " + S.code);
      renderUi();
      return;
    }
    if (S.tool === "bucket") {
      floodFill(hit.col, hit.row, S.code);
      return;
    }
    if (S.tool === "spawn") {
      var center = mcd().cellToWorldCenter(hit.col, hit.row);
      d.spawn = { nx: center.nx, ny: center.ny, facing: "up" };
      saveDraftsToStorage();
      syncRendererOverlay();
      setStatus("Đặt Spawn tại ô [" + hit.col + ", " + hit.row + "]");
      renderUi();
      return;
    }
    if (S.tool === "rect") {
      S.drag = { mode: "rect", pointerId: ev.pointerId, c0: hit.col, r0: hit.row, c1: hit.col, r1: hit.row };
      syncRendererOverlay({ c0: hit.col, r0: hit.row, c1: hit.col, r1: hit.row });
      return;
    }

    // Brush
    pushUndo(S.mapId);
    paintCellBrush(d.grid, hit.col, hit.row, S.code, S.brushSize);
    S.drag = { mode: "brush", pointerId: ev.pointerId, lastCol: hit.col, lastRow: hit.row };
    syncRendererOverlay();
  }

  function onCanvasPointerMove(ev) {
    if (!S.mounted || !S.drag || ev.pointerId !== S.drag.pointerId) return;
    ev.preventDefault();
    if (S.drag.mode === "pan") {
      var rt = pm() && typeof pm().getRuntime === "function" ? pm().getRuntime() : null;
      var scale = (rt && rt.lastTransform && rt.lastTransform.scale) || 1;
      var dpr = Math.min(2, Math.max(1, global.devicePixelRatio || 1));
      var cssScale = scale / dpr;
      S.camX = S.drag.startCamX - (ev.clientX - S.drag.startX) / Math.max(0.1, cssScale);
      S.camY = S.drag.startCamY - (ev.clientY - S.drag.startY) / Math.max(0.1, cssScale);
      syncRendererOverlay();
      return;
    }
    var hit = getCellFromPointer(ev);
    if (!hit) return;
    if (S.drag.mode === "rect") {
      S.drag.c1 = hit.col;
      S.drag.r1 = hit.row;
      syncRendererOverlay({ c0: S.drag.c0, r0: S.drag.r0, c1: hit.col, r1: hit.row });
      return;
    }
    if (S.drag.mode === "brush") {
      if (hit.col === S.drag.lastCol && hit.row === S.drag.lastRow) return;
      S.drag.lastCol = hit.col;
      S.drag.lastRow = hit.row;
      var d = ensureDraft(S.mapId);
      if (paintCellBrush(d.grid, hit.col, hit.row, S.code, S.brushSize)) {
        syncRendererOverlay();
      }
    }
  }

  function onCanvasPointerUp(ev) {
    if (!S.mounted || !S.drag || ev.pointerId !== S.drag.pointerId) return;
    var drag = S.drag;
    S.drag = null;
    if (drag.mode === "rect") {
      paintRect(drag.c0, drag.r0, drag.c1, drag.r1, S.code);
    } else if (drag.mode === "brush") {
      saveDraftsToStorage();
      syncRendererOverlay();
      renderUi();
    }
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "#" + ROOT_ID + "{position:fixed;top:6px;right:6px;left:auto;z-index:9950;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#f1f5f9;pointer-events:auto;}",
      "#" + ROOT_ID + ".is-dock-left{left:6px;right:auto;}",
      "#" + ROOT_ID + " *{box-sizing:border-box;}",
      ".hv-ce-panel{width:248px;max-height:calc(100dvh - 12px);background:rgba(13,16,24,0.98);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1.5px solid #475569;border-radius:10px;padding:7px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 28px rgba(0,0,0,0.82);}",
      ".hv-ce-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:0.72rem;font-weight:800;color:#fde68a;}",
      ".hv-ce-head-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0;}",
      ".hv-ce-head-acts{display:flex;align-items:center;gap:4px;flex:0 0 auto;}",
      ".hv-ce-tabs{display:none;flex:0 0 auto;gap:4px;}",
      ".hv-ce-body{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;}",
      ".hv-ce-sec{display:flex;flex-direction:column;gap:5px;}",
      ".hv-ce-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;}",
      ".hv-ce-select{width:100%;min-height:36px;background:#1e293b;color:#f8fafc;border:1px solid #64748b;border-radius:6px;padding:4px 6px;font-size:0.72rem;font-weight:700;}",
      ".hv-ce-btn{min-height:36px;min-width:34px;padding:4px 7px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;font-size:0.68rem;font-weight:700;cursor:pointer;touch-action:manipulation;flex:1 1 auto;text-align:center;}",
      ".hv-ce-btn.is-active{border-color:#fde047;background:#334155;color:#ffffff;box-shadow:inset 0 0 0 1px rgba(253,224,71,0.55);}",
      ".hv-ce-btn.is-primary{border-color:#38bdf8;background:#0c4a6e;color:#e0f2fe;}",
      ".hv-ce-btn.is-green{border-color:#4ade80;background:#14532d;color:#dcfce7;}",
      ".hv-ce-btn.is-danger{border-color:#f87171;background:#7f1d1d;color:#fee2e2;}",
      ".hv-ce-dot{display:inline-block;width:8px;height:8px;border-radius:999px;margin-right:3px;vertical-align:middle;}",
      ".hv-ce-lbl{font-size:0.64rem;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:0.3px;}",
      ".hv-ce-range{flex:1;min-width:80px;accent-color:#38bdf8;}",
      ".hv-ce-status{flex:0 0 auto;font-size:0.65rem;color:#cbd5e1;background:rgba(30,41,59,0.85);padding:4px 6px;border-radius:6px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".hv-ce-playbar{display:flex;align-items:center;gap:5px;background:rgba(13,16,24,0.96);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:1.5px solid #4ade80;border-radius:999px;padding:4px 8px;box-shadow:0 4px 16px rgba(0,0,0,0.75);}",
      ".hv-ce-playbar .hv-ce-btn{min-height:36px;border-radius:999px;padding:4px 10px;}",
      "@media (max-height:440px){",
        ".hv-ce-panel{width:258px;padding:5px;gap:3px;}",
        ".hv-ce-tabs{display:flex;}",
        ".hv-ce-body{gap:3px;}",
        ".hv-ce-sec{gap:3px;}",
        ".hv-ce-row{gap:3px;}",
        ".hv-ce-row-inline{flex-wrap:nowrap;}",
        ".hv-ce-btn{min-height:30px;min-width:30px;padding:2px 5px;font-size:0.64rem;}",
        ".hv-ce-select{min-height:30px;padding:2px 6px;font-size:0.68rem;}",
        ".hv-ce-status{padding:3px 6px;font-size:0.62rem;}",
        ".hv-ce-panel[data-tab='paint'] .hv-ce-sec-file{display:none;}",
        ".hv-ce-panel[data-tab='file'] .hv-ce-sec-paint{display:none;}",
      "}"
    ].join("");
    document.head.appendChild(st);
  }

  function escAttr(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderUi() {
    if (!S.root) return;
    S.root.classList.toggle("is-dock-left", S.dockSide === "left");
    if (S.playtest) {
      S.root.innerHTML =
        '<div class="hv-ce-playbar">' +
          '<button type="button" class="hv-ce-btn is-primary" data-ce-act="playtest">← Quay lại tô</button>' +
          '<button type="button" class="hv-ce-btn" data-ce-act="toggle-grid">' + (S.showGrid ? "Ẩn lưới" : "Hiện lưới") + "</button>" +
          '<button type="button" class="hv-ce-btn" data-ce-act="toggle-dock" title="Đổi bên neo">⇆</button>' +
          '<button type="button" class="hv-ce-btn is-danger" data-ce-act="close">Đóng</button>' +
        "</div>";
      return;
    }

    var mapOpts = mcd().MAP_IDS.map(function (id) {
      return '<option value="' + id + '"' + (id === S.mapId ? " selected" : "") + ">" + (MAP_LABELS[id] || id) + "</option>";
    }).join("");

    var codeBtns = CODE_META.map(function (cm) {
      return '<button type="button" class="hv-ce-btn' + (S.code === cm.code ? " is-active" : "") + '" data-ce-act="code" data-val="' + cm.code + '">' +
        '<span class="hv-ce-dot" style="background:' + cm.color + '"></span>' + cm.label + "</button>";
    }).join("");

    var toolBtns = TOOL_META.map(function (tm) {
      return '<button type="button" class="hv-ce-btn' + (S.tool === tm.id ? " is-active" : "") + '" data-ce-act="tool" data-val="' + tm.id + '">' + tm.label + "</button>";
    }).join("");

    var sizeBtns = [1, 3, 5].map(function (sz) {
      return '<button type="button" class="hv-ce-btn' + (S.brushSize === sz ? " is-active" : "") + '" data-ce-act="size" data-val="' + sz + '">' + sz + "×" + sz + "</button>";
    }).join("");

    var zoomBtns = [1, 2, 4].map(function (zm) {
      return '<button type="button" class="hv-ce-btn' + (S.zoom === zm ? " is-active" : "") + '" data-ce-act="zoom" data-val="' + zm + '">' + zm + "×" + "</button>";
    }).join("");

    var undoLen = (S.undoStack[S.mapId] || []).length;
    var redoLen = (S.redoStack[S.mapId] || []).length;

    S.root.innerHTML =
      '<div class="hv-ce-panel" data-tab="' + S.activeTab + '">' +
        '<div class="hv-ce-head">' +
          '<span class="hv-ce-head-title">🖌 Brush 80×45</span>' +
          '<div class="hv-ce-head-acts">' +
            '<button type="button" class="hv-ce-btn" style="flex:0 0 auto;padding:2px 7px;" data-ce-act="toggle-dock" title="Đổi bên neo Trái/Phải">⇆</button>' +
            '<button type="button" class="hv-ce-btn is-green" style="flex:0 0 auto;padding:2px 8px;" data-ce-act="playtest">▶ Đi thử</button>' +
            '<button type="button" class="hv-ce-btn is-danger" style="flex:0 0 auto;padding:2px 8px;" data-ce-act="close" aria-label="Đóng Editor">✕</button>' +
          "</div>" +
        "</div>" +
        '<div class="hv-ce-tabs" role="tablist">' +
          '<button type="button" class="hv-ce-btn' + (S.activeTab === "paint" ? " is-active" : "") + '" data-ce-act="tab" data-val="paint">Tô</button>' +
          '<button type="button" class="hv-ce-btn' + (S.activeTab === "file" ? " is-active" : "") + '" data-ce-act="tab" data-val="file">Tệp</button>' +
        "</div>" +
        '<div class="hv-ce-body">' +
          '<div class="hv-ce-sec hv-ce-sec-paint">' +
            '<select class="hv-ce-select" data-ce-act="map">' + mapOpts + "</select>" +
            '<div class="hv-ce-row">' + codeBtns + "</div>" +
            '<div class="hv-ce-row">' + toolBtns + "</div>" +
            '<div class="hv-ce-row hv-ce-row-inline">' +
              '<span class="hv-ce-lbl" style="flex:0 0 32px;">Cọ:</span>' + sizeBtns +
            "</div>" +
            '<div class="hv-ce-row hv-ce-row-inline">' +
              '<span class="hv-ce-lbl" style="flex:0 0 32px;">Zoom:</span>' + zoomBtns +
            "</div>" +
            '<div class="hv-ce-row hv-ce-row-inline">' +
              '<button type="button" class="hv-ce-btn" data-ce-act="undo"' + (undoLen ? "" : " disabled") + '>↶ Undo (' + undoLen + ")</button>" +
              '<button type="button" class="hv-ce-btn" data-ce-act="redo"' + (redoLen ? "" : " disabled") + '>↷ Redo (' + redoLen + ")</button>" +
            "</div>" +
          "</div>" +
          '<div class="hv-ce-sec hv-ce-sec-file">' +
            '<div class="hv-ce-row">' +
              '<button type="button" class="hv-ce-btn" data-ce-act="toggle-grid">' + (S.showGrid ? "Lưới: Bật" : "Lưới: Tắt") + "</button>" +
              '<input type="range" class="hv-ce-range" min="10" max="80" value="' + Math.round(S.alpha * 100) + '" data-ce-act="alpha" aria-label="Độ mờ lưới">' +
            "</div>" +
            '<div class="hv-ce-row">' +
              '<button type="button" class="hv-ce-btn is-primary" data-ce-act="seed">Seed từ polygon cũ</button>' +
              '<button type="button" class="hv-ce-btn is-danger" style="flex:0 0 auto;" data-ce-act="clear">Xóa</button>' +
            "</div>" +
            '<div class="hv-ce-row">' +
              '<button type="button" class="hv-ce-btn" data-ce-act="export-one">Xuất map</button>' +
              '<button type="button" class="hv-ce-btn" data-ce-act="export-all">Xuất 15 map</button>' +
              '<button type="button" class="hv-ce-btn" data-ce-act="import">Nhập JSON</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="hv-ce-status" title="' + escAttr(S.statusText) + '">' + escAttr(S.statusText) + "</div>" +
      "</div>";
  }

  function onRootClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("[data-ce-act]") : null;
    if (!btn) return;
    var act = btn.getAttribute("data-ce-act");
    if (act === "map" || act === "alpha") return;
    ev.stopPropagation();
    if (act === "code") {
      S.code = Number(btn.getAttribute("data-val")) | 0;
      if (S.code === 4) {
        setStatus("Mã 4 cần gắn đích trong mảng portals JSON để tự dịch chuyển.");
      }
      renderUi();
    }
    else if (act === "tool") { S.tool = btn.getAttribute("data-val") || "brush"; renderUi(); }
    else if (act === "size") { S.brushSize = Number(btn.getAttribute("data-val")) || 1; renderUi(); }
    else if (act === "zoom") { setZoom(Number(btn.getAttribute("data-val")) || 1); }
    else if (act === "tab") { setTab(btn.getAttribute("data-val") || "paint"); }
    else if (act === "toggle-dock") { toggleDock(); }
    else if (act === "undo") { undo(); }
    else if (act === "redo") { redo(); }
    else if (act === "clear") { clearCurrentMap(false); }
    else if (act === "toggle-grid") { S.showGrid = !S.showGrid; syncRendererOverlay(); renderUi(); }
    else if (act === "seed") { seedFromPolygons(); }
    else if (act === "playtest") { togglePlaytest(); }
    else if (act === "export-one") {
      var data1 = exportCurrentJson();
      triggerDownload("collision-" + S.mapId + ".json", data1);
      setStatus("Đã xuất collision-" + S.mapId + ".json (" + data1.rle.length + " ký tự RLE)");
      renderUi();
    }
    else if (act === "export-all") {
      var dataAll = exportAllJson();
      triggerDownload("collision-all-15-maps.json", dataAll);
      setStatus("Đã xuất JSON cho cả 15 map.");
      renderUi();
    }
    else if (act === "import" && S.fileInput) {
      S.fileInput.value = "";
      S.fileInput.click();
    }
    else if (act === "close") {
      destroy();
    }
  }

  function onRootChange(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var act = el.getAttribute("data-ce-act");
    if (act === "map") {
      selectMap(el.value);
    } else if (act === "alpha") {
      S.alpha = Math.max(0.1, Math.min(0.85, Number(el.value) / 100));
      syncRendererOverlay();
    }
  }

  function mount() {
    if (S.mounted) return true;
    if (!mcd() || !pm() || typeof document === "undefined") return false;
    injectStyle();
    loadDraftsFromStorage();

    var rt = typeof pm().getRuntime === "function" ? pm().getRuntime() : null;
    if (rt && rt.zone && mcd().MAP_IDS.indexOf(rt.zone.id) !== -1) {
      S.mapId = rt.zone.id;
    } else {
      S.mapId = "hanh-tran-bien-gioi";
    }
    ensureDraft(S.mapId);

    var root = document.createElement("div");
    root.id = ROOT_ID;
    document.body.appendChild(root);
    S.root = root;

    var fi = document.createElement("input");
    fi.type = "file";
    fi.accept = ".json,application/json";
    fi.style.display = "none";
    document.body.appendChild(fi);
    S.fileInput = fi;

    listen(root, "click", onRootClick);
    listen(root, "change", onRootChange);
    listen(root, "input", onRootChange);
    listen(root, "pointerdown", function (ev) { ev.stopPropagation(); });
    listen(fi, "change", function () {
      var f = fi.files && fi.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          importJson(JSON.parse(String(rd.result || "{}")));
        } catch (_) {
          setStatus("Lỗi đọc file JSON.");
          renderUi();
        }
      };
      rd.readAsText(f);
    });

    listen(window, "pointerdown", onCanvasPointerDown, true);
    listen(window, "pointermove", onCanvasPointerMove, true);
    listen(window, "pointerup", onCanvasPointerUp, true);
    listen(window, "pointercancel", onCanvasPointerUp, true);
    listen(window, "keydown", function (ev) {
      if (!S.mounted || S.playtest) return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") {
        ev.preventDefault();
        if (ev.shiftKey) redo(); else undo();
      }
    });

    S.mounted = true;
    S.playtest = false;
    syncRendererOverlay();
    renderUi();
    return true;
  }

  function destroy() {
    clearListeners();
    S.drag = null;
    S.mounted = false;
    S.playtest = false;
    if (S.root && S.root.parentNode) S.root.parentNode.removeChild(S.root);
    S.root = null;
    if (S.fileInput && S.fileInput.parentNode) S.fileInput.parentNode.removeChild(S.fileInput);
    S.fileInput = null;
    var stEl = document.getElementById(STYLE_ID);
    if (stEl && stEl.parentNode) stEl.parentNode.removeChild(stEl);
    if (mcd()) mcd().clearTempOverrideGrid();
    if (pm() && typeof pm().setEditorView === "function") pm().setEditorView(null);
    if (pm() && typeof pm().setCollisionOverlay === "function") pm().setCollisionOverlay(null);
    return true;
  }

  global.MAP_COLLISION_EDITOR = {
    mount: mount,
    destroy: destroy,
    selectMap: selectMap,
    seedFromPolygons: seedFromPolygons,
    paintRect: paintRect,
    floodFill: floodFill,
    undo: undo,
    redo: redo,
    clearCurrentMap: clearCurrentMap,
    setZoom: setZoom,
    toggleDock: toggleDock,
    setTab: setTab,
    togglePlaytest: togglePlaytest,
    exportCurrentJson: exportCurrentJson,
    exportAllJson: exportAllJson,
    importJson: importJson,
    getState: function () {
      return {
        mounted: S.mounted,
        mapId: S.mapId,
        code: S.code,
        tool: S.tool,
        brushSize: S.brushSize,
        zoom: S.zoom,
        alpha: S.alpha,
        showGrid: S.showGrid,
        playtest: S.playtest,
        dockSide: S.dockSide,
        activeTab: S.activeTab,
        listenerCount: S.listeners.length,
        undoDepth: (S.undoStack[S.mapId] || []).length,
        redoDepth: (S.redoStack[S.mapId] || []).length
      };
    }
  };

  // Tự mount ngay sau khi được lazy-load bởi ?editCollision=1
  if (typeof window !== "undefined" && window.location && /(?:^|[?&])editCollision=1(?:&|$)/.test(String(window.location.search || ""))) {
    mount();
  }
})(typeof window !== "undefined" ? window : globalThis);
