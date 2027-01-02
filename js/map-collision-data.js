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

  // Lưới va chạm 80×45 chính thức (v3) cho Hành Trấn Biên Giới — vẽ theo chân tiếp đất
  maps["hanh-tran-bien-gioi"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: { nx: 0.51, ny: 0.61, facing: "up" },
    portals: [
      {
        id: "city_gate",
        col: 52,
        row: 18,
        nx: 0.655,
        ny: 0.41,
        radiusPx: 48,
        action: "zone_list"
      }
    ],
    rle: "0x4,1x76,0x6,1x74,0x9,1x71,0x13,1x67,0x14,1x66,0x16,1x64,0x21,1x59,0x21,1x59,0x21,1x59,0x25,1x55,0x28,1x52,0x28,1x52,0x28,1x52,0x35,1x45,0x14,1x3,0x18,1x45,0x14,1x6,0x21,1x39,0x17,1x7,0x19,1x37,0x21,1x4,0x10,1x2,0x9,1x1,0x4,1x29,0x21,1x4,0x9,1x2,0x1,1x3,0x3,1x2,0x5,4x5,0x1,1x24,0x20,1x3,0x10,1x2,0x4,1x3,0x1,1x2,0x11,1x24,0x20,1x1,0x37,1x23,0x55,1x2,0x2,1x24,0x52,1x2,0x4,1x25,0x49,1x4,0x4,1x25,0x49,1x4,0x5,1x13,0x3,1x9,0x15,1x5,0x27,1x3,0x7,1x11,0x6,1x9,0x7,1x10,0x33,1x2,0x3,1x10,0x9,1x6,0x1,1x16,0x31,1x4,0x9,1x4,0x11,1x4,0x1,1x16,0x30,1x3,0x10,1x5,2x2,0x20,1x5,0x2,1x3,0x41,1x7,2x6,0x27,1x1,0x38,1x8,2x13,0x20,1x1,0x36,1x10,2x20,0x12,1x1,0x36,1x11,0x1,2x28,0x1,1x2,0x11,1x1,0x23,1x13,0x5,2x23,0x1,1x1,0x9,1x1,0x3,1x1,0x12,1x4,0x6,1x14,0x10,2x18,1x1,0x9,1x1,0x5,1x3,0x4,1x9,0x4,1x16,0x17,2x10,0x10,1x1,0x7,1x5,0x1,1x9,0x3,1x17,0x35,1x2,2x2,0x12,1x29,0x34,1x2,2x7,0x8,1x5,0x1,1x23,0x22,1x1,0x10,1x2,2x11,0x14,1x20,0x35,2x15,0x11,1x19,0x37,2x16,0x8,1x19,0x39,2x17,0x5,1x19,0x41,2x18,0x2,1x19,0x43,2x19,1x18"
  };


  // Lô 1 chính thức (4 map: Vọng Thê, Hư Ảnh, U Minh, Sương Xám)
  maps["vong-the-bien-gioi"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.76, "ny": 0.65, "facing": "up"},
    portals: [{"id": "portal-main", "col": 42, "row": 38, "nx": 0.53, "ny": 0.85, "radiusPx": 48, "action": "zone_list"}],
    rle: "1x381,0x5,1x75,0x5,1x75,0x5,1x75,0x5,1x68,0x12,1x68,0x12,1x68,0x12,1x68,0x12,1x68,0x12,1x21,0x3,1x50,0x6,1x21,0x3,1x10,0x6,1x35,0x6,1x20,0x19,1x35,0x6,1x20,0x25,1x29,0x6,1x20,0x25,1x30,0x6,1x18,0x17,1x3,0x6,1x30,0x6,1x23,0x1,1x5,0x6,1x3,0x6,1x31,0x5,1x29,0x6,1x3,0x6,1x30,0x6,1x30,0x5,1x4,0x9,1x21,0x10,1x33,0x3,1x4,0x9,1x18,0x12,1x36,0x14,1x15,0x14,1x40,0x12,1x8,0x20,1x45,0x35,1x48,0x33,1x48,0x19,1x4,0x9,1x51,0x16,1x4,0x9,1x64,0x16,1x65,0x14,1x68,0x12,1x67,0x13,1x65,0x11,1x66,0x12,1x66,0x12,1x32,0x28,1x5,0x13,1x28,0x31,1x5,0x2,4x3,0x8,1x28,0x34,1x5,0x2,4x3,0x6,1x30,0x34,1x5,0x2,4x3,0x4,1x32,0x46,1x34,0x14,1x8,0x22,1x36,0x14,1x66,0x5,1x155"
  };

  maps["hu-anh-tram-lam"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.51, "ny": 0.57, "facing": "up"},
    portals: [{"id": "portal-main", "col": 56, "row": 17, "nx": 0.7, "ny": 0.39, "radiusPx": 48, "action": "zone_list"}],
    rle: "1x986,0x5,1x11,2x8,0x15,1x41,0x5,1x12,2x7,0x15,1x41,0x5,1x12,2x7,0x15,1x29,0x17,1x12,2x7,0x15,1x29,0x30,2x6,0x2,1x1,0x1,4x3,0x8,1x29,0x30,2x6,0x2,1x1,0x1,4x3,1x1,0x7,1x29,0x30,2x6,0x2,1x1,0x1,4x3,1x1,0x7,1x25,0x35,2x3,0x17,1x25,0x60,1x20,0x60,1x20,0x16,1x7,0x29,2x10,1x18,0x16,1x7,0x21,2x18,1x18,0x16,1x7,0x21,2x18,1x18,0x16,1x7,0x20,2x19,1x16,2x4,0x24,3x4,0x14,2x18,1x16,2x13,0x15,3x4,0x14,2x18,1x16,2x18,0x30,2x16,1x16,2x18,0x44,1x18,2x17,0x45,1x18,2x17,0x45,1x24,0x2,2x9,0x45,1x24,0x56,1x24,0x56,1x24,0x17,2x17,0x22,1x20,0x21,2x18,0x21,1x20,0x21,2x18,0x21,1x20,0x21,2x18,0x21,1x20,0x21,2x18,0x21,1x20,0x21,2x18,0x21,1x41,2x18,1x271"
  };

  maps["u-minh-co-trach"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.38, "ny": 0.68, "facing": "up"},
    portals: [{"id": "portal-main", "col": 44, "row": 25, "nx": 0.56, "ny": 0.57, "radiusPx": 48, "action": "zone_list"}],
    rle: "1x240,2x20,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x23,1x28,2x11,1x18,2x3,0x3,2x17,1x28,2x11,1x18,2x3,0x10,2x10,1x28,2x11,1x18,2x3,0x10,1x6,2x4,1x28,2x5,0x6,1x18,2x3,0x10,1x6,2x23,0x28,2x4,1x9,0x10,1x6,2x23,0x28,2x4,1x9,0x10,1x6,2x23,0x28,2x4,1x9,0x10,1x6,2x26,0x26,2x3,1x9,0x15,2x31,0x15,2x10,1x9,0x15,2x31,0x15,2x10,1x9,0x15,2x34,0x12,2x10,1x9,0x24,2x9,1x8,2x8,0x16,2x6,1x9,0x29,2x4,1x8,2x4,0x14,2x21,0x29,2x4,1x8,2x1,0x11,2x27,0x33,1x8,0x2,4x3,0x7,2x28,0x9,2x14,0x9,1x8,0x2,4x3,0x7,2x29,0x5,2x11,1x8,0x17,4x3,0x1,2x35,0x8,2x8,1x8,0x20,2x36,0x11,2x5,1x8,0x20,2x36,0x16,1x8,0x11,1x8,0x1,2x36,0x16,1x8,0x11,1x8,0x2,2x37,0x14,1x8,0x11,1x8,0x2,2x41,0x29,1x8,0x9,2x38,0x25,1x8,0x12,2x37,0x23,1x8,0x19,2x30,0x30,2x3,0x21,2x27,0x22,2x15,0x16,2x27,0x9,2x28,0x16,2x64,0x3,3x6,0x7,2x64,0x3,3x6,0x7,2x72,0x8,2x332"
  };

  maps["suong-xam-co-thanh"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.54, "ny": 0.58, "facing": "up"},
    portals: [{"id": "portal-main", "col": 40, "row": 36, "nx": 0.5, "ny": 0.8, "radiusPx": 48, "action": "zone_list"}],
    rle: "1x987,0x6,1x74,0x6,1x70,0x11,1x69,0x11,1x69,0x18,1x62,0x18,1x72,0x8,1x72,0x8,1x12,0x15,1x45,0x8,1x12,0x15,1x45,0x8,1x12,0x15,1x12,0x20,1x13,0x8,1x12,0x15,1x12,0x20,1x13,0x67,1x13,0x24,1x18,0x25,1x13,0x24,1x19,0x4,1x9,0x11,1x13,0x24,1x20,0x3,1x9,0x11,1x13,0x24,1x21,0x2,1x9,0x11,1x13,0x24,1x32,0x45,3x7,1x28,0x45,3x7,1x28,0x45,3x7,1x28,0x45,3x7,1x28,0x45,3x7,1x28,0x24,1x5,0x4,1x5,0x15,1x27,0x24,1x5,4x4,1x47,0x24,1x5,4x4,1x76,4x4,1x76,0x4,1x76,0x4,1x76,0x4,1x76,0x4,1x76,0x4,1x76,0x4,1x76,0x4,1x38"
  };



  // Lô 2 chính thức (5 map: Quỷ Khốc, Hoàng Tuyền, Cổ Thiên, Huyết Nguyệt, Thi Sơn)

  maps["quy-khoc-co-tran"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.5, "ny": 0.52, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 20, "row": 34, "nx": 0.25625, "ny": 0.766667, "radiusPx": 48, "cols": [19, 21], "rows": [33, 35], "action": "zone_list"}],
    rle: "1x726,0x9,1x71,0x9,1x20,0x3,1x8,0x2,1x10,0x8,1x20,0x9,1x14,0x2,1x4,0x3,1x9,0x1,1x4,0x2,1x3,0x9,1x21,0x9,1x10,0x5,1x4,0x4,1x8,0x1,1x4,0x14,1x21,0x9,1x8,0x15,1x8,0x19,1x22,0x9,1x6,0x17,1x7,0x18,1x24,0x9,1x5,0x18,1x7,0x14,1x29,0x8,1x4,0x19,1x6,0x15,1x29,0x7,1x4,0x41,1x30,0x50,1x32,0x48,1x34,0x37,1x8,0x1,1x33,0x5,3x6,0x27,1x8,0x1,1x33,0x4,3x8,0x26,1x8,0x1,1x33,0x4,3x8,0x26,1x8,0x1,1x35,0x5,3x2,0x29,1x8,0x1,1x35,0x45,1x35,0x46,1x30,0x50,1x30,0x49,1x31,0x49,1x32,0x28,3x5,0x14,1x33,0x27,3x7,0x12,1x34,0x27,3x7,0x10,1x35,0x1,1x3,4x3,0x22,3x5,0x10,1x36,0x1,1x3,4x3,0x12,1x4,0x15,1x3,0x1,1x38,0x1,1x3,4x3,0x4,1x3,0x5,1x4,0x15,1x42,0x1,1x3,0x3,1x10,0x2,1x4,0x13,1x44,0x7,1x19,0x1,1x47,0x13,1x66,0x14,1x66,0x14,1x65,0x15,1x64,0x16,1x63,0x16,1x139"
  };

  maps["hoang-tuyen-do-khau"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.34, "ny": 0.68, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 10, "row": 36, "nx": 0.13125, "ny": 0.811111, "radiusPx": 48, "cols": [9, 11], "rows": [35, 37], "action": "zone_list"}],
    rle: "2x57,1x23,2x57,1x23,2x57,1x23,2x57,1x23,2x57,1x23,2x57,1x23,2x57,1x23,2x35,0x2,2x20,1x23,2x34,0x5,2x18,1x15,0x1,1x7,2x34,0x7,2x16,1x12,0x5,1x6,2x35,0x8,2x14,1x9,0x8,1x6,2x37,0x8,2x12,1x6,0x12,1x5,2x39,0x8,2x9,1x6,0x12,1x6,2x41,0x8,2x5,1x6,0x12,1x8,2x10,0x2,2x31,0x8,2x1,1x7,0x10,1x11,2x9,0x5,2x31,0x22,1x13,2x9,0x7,2x27,0x23,1x14,2x10,0x8,2x23,0x24,1x15,2x12,0x8,2x18,0x27,1x15,2x14,0x7,2x15,0x29,1x15,2x16,0x7,2x11,0x31,1x15,2x18,0x7,2x7,0x6,1x5,0x22,1x15,2x19,0x8,2x3,0x3,1x10,0x23,1x14,2x21,0x12,1x11,0x14,3x5,0x3,1x14,2x23,0x10,1x11,0x14,3x11,1x11,2x23,0x10,1x11,0x14,3x11,1x11,2x21,0x12,1x17,0x8,3x10,1x12,2x20,0x14,1x16,0x12,1x1,3x5,1x12,2x18,0x18,1x14,0x11,1x19,2x16,0x22,1x2,0x2,1x8,0x10,2x2,1x18,2x14,0x28,1x8,0x9,2x10,1x11,2x13,0x44,2x19,1x4,2x11,0x43,2x25,1x1,2x4,1x5,0x42,2x28,1x9,0x40,2x31,1x10,4x3,0x33,2x34,1x10,4x3,0x27,2x40,1x6,0x1,1x3,4x3,1x3,0x17,1x4,2x43,1x6,0x1,1x3,0x3,1x3,0x9,1x11,2x44,1x5,0x8,1x3,0x7,1x13,2x44,1x5,0x8,1x3,0x3,1x16,2x45,1x4,0x9,1x22,2x45,1x4,0x8,1x23,2x45,1x3,0x6,1x25,2x46,1x34,2x46,1x1"
  };

  maps["co-thien-di-tich"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.5, "ny": 0.47, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 12, "row": 34, "nx": 0.15625, "ny": 0.766667, "radiusPx": 48, "cols": [11, 13], "rows": [33, 35], "action": "zone_list"}],
    rle: "1x933,0x7,1x72,0x8,1x71,0x9,1x70,0x9,1x70,0x8,1x54,0x25,1x52,0x23,1x1,0x2,1x53,0x25,1x54,0x27,1x52,0x29,1x51,0x29,1x52,0x27,1x54,0x26,1x55,0x24,1x52,0x4,1x1,0x22,1x52,0x8,1x17,0x5,1x49,0x8,1x19,0x5,1x46,0x9,1x20,0x6,1x44,0x9,1x22,0x6,1x41,0x10,1x24,0x6,1x38,0x11,1x26,0x16,1x26,0x10,1x29,0x15,1x23,4x3,0x7,1x33,0x13,1x24,4x3,0x4,1x37,0x12,1x24,4x3,1x74,0x1,1x2,0x3,1x74,0x6,1x73,0x7,1x73,0x8,1x72,0x7,1x72,0x8,1x72,0x8,1x71,0x8,1x147"
  };

  maps["huyet-nguyet-te-dan"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.51, "ny": 0.58, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 21, "row": 34, "nx": 0.26875, "ny": 0.766667, "radiusPx": 48, "cols": [20, 22], "rows": [33, 35], "action": "zone_list"}],
    rle: "1x892,0x11,1x69,0x11,1x68,0x12,1x34,0x6,1x28,0x13,1x32,0x7,1x32,0x9,1x31,0x8,1x36,0x5,1x30,0x8,1x38,0x5,1x7,0x17,1x4,0x8,1x40,0x5,1x2,0x5,1x2,0x1,1x3,0x7,1x5,0x9,1x42,0x11,1x2,0x1,1x3,0x7,1x3,0x10,1x44,0x13,1x3,0x7,1x3,0x9,1x44,0x38,1x41,0x4,1x3,0x33,1x39,0x5,1x3,0x29,1x3,0x2,1x37,0x6,1x3,0x29,1x3,0x4,1x35,0x38,1x3,0x4,1x34,0x46,1x34,0x6,1x3,0x37,1x34,0x6,1x3,0x37,1x35,0x5,1x3,0x29,1x3,0x4,1x36,0x37,1x3,0x4,1x37,0x34,1x5,0x3,1x35,0x37,1x2,0x5,1x35,0x1,1x3,4x3,0x37,1x36,0x1,1x3,4x3,0x8,1x2,0x1,1x3,0x9,1x3,0x9,1x38,0x1,1x3,4x3,1x3,0x5,1x2,0x1,1x3,0x3,3x5,0x1,1x3,0x7,1x40,0x1,1x3,0x3,1x5,0x6,1x3,0x3,3x5,0x1,1x3,0x5,1x42,0x7,1x9,0x18,1x41,0x12,1x68,0x12,1x67,0x12,1x68,0x12,1x67,0x13,1x66,0x13,1x139"
  };

  maps["thi-son-huyet-hai"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.49, "ny": 0.56, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 16, "row": 36, "nx": 0.20625, "ny": 0.811111, "radiusPx": 48, "cols": [15, 17], "rows": [35, 37], "action": "zone_list"}],
    rle: "1x79,2x1,1x79,2x1,1x79,2x1,1x79,2x1,1x79,2x1,1x79,2x1,1x56,2x3,1x20,2x1,1x52,2x9,1x18,2x1,1x48,2x16,1x15,2x1,1x22,2x4,1x9,2x30,0x8,2x7,1x18,2x7,0x1,1x9,0x9,2x20,0x9,2x32,0x19,2x19,0x10,2x10,0x12,2x8,0x21,2x18,0x11,2x10,0x12,2x6,0x23,2x17,0x11,2x11,0x12,2x4,0x8,2x33,0x10,2x13,0x14,2x1,0x7,2x33,0x9,2x16,0x20,2x32,0x7,2x1,0x2,2x18,0x19,2x31,0x9,2x32,0x10,2x26,0x10,2x36,0x10,2x9,0x9,2x5,0x9,2x41,0x9,2x3,0x24,2x46,0x31,2x51,0x28,2x54,0x27,2x54,0x27,2x53,0x27,2x53,0x27,2x54,0x25,2x56,0x23,2x58,0x22,2x56,0x26,2x52,0x8,2x2,0x9,2x3,0x7,2x49,0x8,2x18,0x5,2x20,1x5,2x22,0x8,2x22,0x2,2x10,1x16,2x21,0x7,2x31,1x21,2x13,1x3,4x3,0x7,2x33,1x21,2x8,0x5,1x3,4x3,0x5,1x6,2x29,1x21,2x8,0x5,1x3,4x3,1x3,0x1,2x1,1x6,2x28,1x22,2x8,0x5,1x3,0x3,1x3,0x1,2x1,1x6,2x28,1x22,2x8,0x11,1x3,0x1,2x1,1x6,2x28,1x22,2x7,0x12,1x3,2x2,1x6,2x28,1x22,2x7,0x15,2x2,1x6,2x28,1x22,2x7,0x15,2x35,1x23,2x7,0x15,2x35,1x23,2x57,1x23,2x1"
  };



  // Lô 3 chính thức (5 map cuối: Phục Tô, Vô Gián, Vô Thượng, Hư Võng, Thiên Ngoại — đủ 15/15 map)

  maps["phuc-to-than-mieu"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.5, "ny": 0.6, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 40, "row": 37, "nx": 0.50625, "ny": 0.833333, "radiusPx": 48, "cols": [39, 41], "rows": [36, 38], "action": "zone_list"}],
    rle: "1x1556,0x9,1x71,0x9,1x57,0x7,1x6,0x10,1x2,0x12,1x42,0x8,1x6,0x10,1x6,0x4,3x4,1x41,0x2,3x5,0x2,1x4,0x14,1x4,0x4,3x4,1x2,0x2,1x31,0x5,1x1,0x1,3x7,0x27,3x4,1x2,0x5,1x28,0x8,3x5,0x39,1x27,0x54,1x26,0x54,1x29,0x48,1x33,0x47,1x32,0x49,1x30,0x6,3x4,0x33,3x5,0x3,1x29,0x3,1x2,3x6,0x31,3x7,0x2,1x28,0x4,1x2,0x1,3x4,0x33,3x5,0x4,1x26,0x5,1x2,0x47,1x50,0x6,1x13,0x7,1x54,0x2,4x3,0x1,1x13,0x7,1x54,0x2,4x3,0x1,1x13,0x7,1x54,0x2,4x3,0x1,1x13,0x7,1x54,0x6,1x13,0x7,1x54,0x6,1x13,0x7,1x54,0x6,1x13,0x7,1x53,0x8,1x12,0x7,1x53,0x8,1x12,0x7,1x53,0x8,1x12,0x7,1x17"
  };

  maps["vo-gian-hu-hai"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.5, "ny": 0.52, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 15, "row": 35, "nx": 0.19375, "ny": 0.788889, "radiusPx": 48, "cols": [14, 16], "rows": [34, 36], "action": "zone_list"}],
    rle: "2x320,1x1,2x21,1x13,2x45,1x4,2x18,1x13,2x25,1x12,2x8,1x6,2x16,1x13,2x25,1x12,2x8,1x8,2x14,1x13,2x25,1x12,2x8,1x11,2x11,1x13,2x26,1x11,2x8,1x13,2x9,1x13,2x26,1x11,2x8,1x15,2x7,1x13,2x26,1x11,2x8,1x18,2x4,1x13,2x23,0x3,1x11,2x9,1x18,2x3,1x13,2x18,0x9,1x10,2x12,1x14,2x36,0x9,1x9,2x14,1x11,2x36,0x11,1x8,2x17,1x8,2x6,0x1,2x27,0x14,2x26,1x5,2x6,0x5,2x23,0x10,2x34,1x1,2x7,0x7,2x6,0x10,2x3,0x8,2x22,1x1,2x24,0x31,2x21,1x4,2x27,0x26,2x21,1x6,2x30,0x22,2x19,1x9,2x30,0x22,2x17,1x11,2x29,0x1,1x2,0x21,2x13,1x14,2x29,0x1,1x2,0x21,2x12,1x15,2x30,0x22,2x14,1x14,2x30,0x22,2x15,1x13,2x30,0x21,2x16,1x13,2x29,0x22,2x17,1x10,2x29,0x7,2x2,0x10,2x1,0x6,2x16,1x6,2x30,0x8,2x15,0x6,2x16,1x2,2x31,0x8,2x19,0x5,2x46,0x8,2x22,0x6,2x44,0x6,2x25,0x8,2x41,0x5,2x28,0x6,2x3,1x11,2x17,0x1,1x3,4x3,0x8,2x25,0x8,2x4,1x11,2x12,0x6,1x3,4x3,0x8,2x23,0x7,2x1,0x1,2x5,1x11,2x12,0x6,1x3,4x3,1x3,0x5,2x23,0x5,2x9,1x11,2x12,0x6,1x3,0x3,1x3,0x4,2x24,0x2,2x12,1x11,2x12,0x12,1x3,0x4,2x38,1x11,2x12,0x12,1x3,0x4,2x38,1x11,2x11,0x20,2x38,1x11,2x11,0x19,2x39,1x11,2x11,0x16,2x42,1x11,2x11,0x13,2x143"
  };

  maps["vo-thuong-hu-dien"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.5, "ny": 0.64, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 40, "row": 38, "nx": 0.50625, "ny": 0.855556, "radiusPx": 48, "cols": [39, 41], "rows": [37, 39], "action": "zone_list"}],
    rle: "1x1309,0x4,1x2,0x11,1x2,0x3,1x58,0x4,1x2,0x11,1x2,0x3,1x58,0x22,1x47,0x8,1x10,0x8,1x10,0x7,1x37,0x8,1x10,0x8,1x10,0x7,1x34,0x11,1x10,0x8,1x10,0x11,1x30,0x18,1x3,0x9,1x3,0x17,1x30,0x18,1x3,0x9,1x3,0x17,1x30,0x50,1x30,0x9,3x5,0x21,3x5,0x10,1x32,0x6,3x7,0x19,3x7,0x6,1x34,0x9,3x3,0x23,3x3,0x9,1x33,0x47,1x33,0x47,1x33,0x47,1x33,0x3,1x2,0x38,1x2,0x2,1x32,0x4,1x2,0x38,1x2,0x3,1x31,0x4,1x2,0x38,1x2,0x3,1x31,0x4,1x2,0x38,1x2,0x3,1x53,0x6,1x74,0x6,1x74,0x2,4x3,0x1,1x74,0x2,4x3,0x1,1x74,0x2,4x3,0x1,1x74,0x6,1x74,0x6,1x73,0x8,1x72,0x8,1x72,0x8,1x36"
  };

  maps["hu-vong-hach-tam"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.35, "ny": 0.64, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 16, "row": 35, "nx": 0.20625, "ny": 0.788889, "radiusPx": 48, "cols": [15, 17], "rows": [34, 36], "action": "zone_list"}],
    rle: "1x855,0x9,1x70,0x10,1x49,0x11,1x4,0x1,1x4,0x11,1x46,0x33,1x42,0x36,1x42,0x37,1x41,0x39,1x41,0x41,1x39,0x42,1x34,0x18,1x9,0x20,1x35,0x14,1x13,0x18,1x35,0x12,1x17,0x17,1x31,0x15,1x17,0x17,1x30,0x16,1x17,0x18,1x30,0x15,1x17,0x16,1x32,0x16,1x15,0x17,1x32,0x18,1x11,0x19,1x32,0x22,1x3,0x23,1x33,0x47,1x33,0x47,1x34,0x45,1x36,0x43,1x35,0x2,1x2,0x39,1x33,0x1,1x3,0x41,1x35,0x1,1x1,4x3,0x6,1x1,0x3,1x3,0x20,1x4,0x1,1x37,0x2,4x3,0x4,1x9,0x1,1x4,0x15,1x42,0x2,4x3,0x4,1x14,0x13,1x44,0x9,1x71,0x9,1x66,0x14,1x66,0x14,1x65,0x14,1x65,0x15,1x64,0x15,1x140"
  };

  maps["thien-ngoai-tang-vuc"] = {
    authored: true,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    spawn: {"nx": 0.52, "ny": 0.52, "facing": "up"},
    portals: [{"id": "portal-main", "label": "Cổng Trận Pháp", "col": 17, "row": 36, "nx": 0.21875, "ny": 0.811111, "radiusPx": 48, "cols": [16, 18], "rows": [35, 37], "action": "zone_list"}],
    rle: "1x897,0x8,1x72,0x8,1x32,0x8,1x32,0x9,1x31,0x11,1x29,0x10,1x30,0x11,1x34,0x7,1x26,0x13,1x36,0x7,1x22,0x8,1x45,0x7,1x18,0x8,1x49,0x10,1x10,0x9,1x51,0x28,1x52,0x29,1x50,0x1,1x3,0x15,3x4,0x7,1x50,0x1,1x3,0x15,3x4,0x7,1x50,0x1,1x3,0x3,3x4,0x20,1x53,0x3,3x4,0x19,1x52,0x27,1x54,0x22,1x58,0x18,1x3,0x1,1x56,0x13,1x3,0x4,1x3,0x1,1x54,0x8,1x70,0x8,1x70,0x8,1x71,0x7,1x64,0x14,1x66,0x1,1x3,0x8,1x68,0x1,1x3,4x3,0x5,1x68,0x1,1x3,4x3,1x3,0x2,1x68,0x1,1x3,4x3,1x3,0x2,1x68,0x7,1x3,0x2,1x61,0x14,1x3,0x2,1x61,0x19,1x61,0x19,1x60,0x18,1x62,0x13,1x143"
  };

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

  var MAX_RUNTIME_GRIDS = 8;
  var runtimeGrids = Object.create(null);
  var runtimeMeta = Object.create(null);
  var runtimeOrder = [];

  function touchRuntimeOrder(mapId) {
    var idx = runtimeOrder.indexOf(mapId);
    if (idx !== -1) runtimeOrder.splice(idx, 1);
    runtimeOrder.push(mapId);
    while (runtimeOrder.length > MAX_RUNTIME_GRIDS) {
      var oldest = runtimeOrder.shift();
      delete runtimeGrids[oldest];
      delete runtimeMeta[oldest];
    }
  }

  function hasAuthoredGrid(mapId) {
    var entry = mapId && maps[mapId];
    return Boolean(entry && entry.authored === true && typeof entry.rle === "string" && entry.rle.length > 0);
  }

  function hasTempOverride(mapId) {
    return Boolean(mapId && tempOverrides[mapId] && tempOverrides[mapId].grid);
  }

  function hasRuntimeGrid(mapId) {
    return Boolean(mapId && runtimeGrids[mapId]);
  }

  function hasActiveGrid(mapId) {
    return hasTempOverride(mapId) || hasAuthoredGrid(mapId) || hasRuntimeGrid(mapId);
  }

  function getActiveGrid(mapId) {
    if (!mapId) return null;
    if (tempOverrides[mapId] && tempOverrides[mapId].grid) {
      return tempOverrides[mapId].grid;
    }
    if (hasAuthoredGrid(mapId)) {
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
    if (runtimeGrids[mapId]) {
      return runtimeGrids[mapId];
    }
    return null;
  }

  function getMapMeta(mapId) {
    var base = (mapId && maps[mapId]) || null;
    var ov = (mapId && tempOverrides[mapId]) || null;
    var rtM = (mapId && runtimeMeta[mapId]) || null;
    if (!base && !ov && !rtM) return null;
    var isRt = Boolean(!ov && !(base && base.authored) && runtimeGrids[mapId]);
    return {
      authored: Boolean(base && base.authored),
      isTempOverride: Boolean(ov && ov.grid),
      isRuntimeGrid: isRt,
      cols: (base && base.cols) || GRID_COLS,
      rows: (base && base.rows) || GRID_ROWS,
      tileSize: (base && base.tileSize) || TILE_SIZE,
      spawn: (ov && ov.spawn !== undefined) ? ov.spawn : (base && base.authored ? base.spawn : (rtM && rtM.spawn !== undefined ? rtM.spawn : (base ? base.spawn : null))),
      portals: (ov && Array.isArray(ov.portals)) ? ov.portals : (base && base.authored && Array.isArray(base.portals) ? base.portals : (rtM && Array.isArray(rtM.portals) ? rtM.portals : (base && Array.isArray(base.portals) ? base.portals : [])))
    };
  }

  function setRuntimeGrid(mapId, gridUint8, metaOpt) {
    if (!mapId) return false;
    if (!gridUint8) {
      clearRuntimeGrid(mapId);
      return true;
    }
    var arr = new Uint8Array(CELL_COUNT);
    var len = Math.min(CELL_COUNT, gridUint8.length || 0);
    for (var k = 0; k < len; k++) arr[k] = clampCode(gridUint8[k]);
    var meta = metaOpt && typeof metaOpt === "object" ? metaOpt : {};
    runtimeGrids[mapId] = arr;
    runtimeMeta[mapId] = {
      spawn: meta.spawn !== undefined ? meta.spawn : null,
      portals: Array.isArray(meta.portals) ? meta.portals : []
    };
    touchRuntimeOrder(mapId);
    return true;
  }

  function clearRuntimeGrid(mapId) {
    if (!mapId) return;
    delete runtimeGrids[mapId];
    delete runtimeMeta[mapId];
    var idx = runtimeOrder.indexOf(mapId);
    if (idx !== -1) runtimeOrder.splice(idx, 1);
  }

  function clearAllRuntimeGrids() {
    runtimeGrids = Object.create(null);
    runtimeMeta = Object.create(null);
    runtimeOrder = [];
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
    hasRuntimeGrid: hasRuntimeGrid,
    hasActiveGrid: hasActiveGrid,
    getActiveGrid: getActiveGrid,
    getMapMeta: getMapMeta,
    getCell: getCell,
    getCellAtWorld: getCellAtWorld,
    MAX_RUNTIME_GRIDS: MAX_RUNTIME_GRIDS,
    setRuntimeGrid: setRuntimeGrid,
    clearRuntimeGrid: clearRuntimeGrid,
    clearAllRuntimeGrids: clearAllRuntimeGrids,
    setTempOverrideGrid: setTempOverrideGrid,
    clearTempOverrideGrid: clearTempOverrideGrid,
    findNearestWalkable: findNearestWalkable,
    exportMapJson: exportMapJson,
    exportAllJson: exportAllJson
  };
})(typeof window !== "undefined" ? window : globalThis);
