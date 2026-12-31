#!/usr/bin/env node
"use strict";

/**
 * tests/smoke.js — Bộ Smoke Test thuần Node (0 npm deps) cho Hư Võng Tiên Đạo v9.9.0.
 * Chạy: node tests/smoke.js
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  [FAIL] ${name}\n         ${err && err.stack ? err.stack.split("\n").slice(0, 4).join("\n         ") : err}`);
  }
}

function makeMockStorage() {
  const store = new Map();
  return {
    get length() { return store.size; },
    key(i) { return Array.from(store.keys())[i] ?? null; },
    getItem(k) { return store.has(String(k)) ? store.get(String(k)) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(String(k)); },
    clear() { store.clear(); },
    _keys() { return Array.from(store.keys()); }
  };
}

function createBrowserSandbox(customStorage) {
  const localStorage = customStorage || makeMockStorage();
  const sessionStorage = makeMockStorage();
  const noop = () => {};
  const makeEl = (tag) => ({
    tagName: String(tag || "DIV").toUpperCase(),
    id: "",
    className: "",
    style: {},
    dataset: {},
    hidden: false,
    textContent: "",
    innerHTML: "",
    children: [],
    classList: {
      _s: new Set(),
      add(...xs) { xs.forEach((x) => this._s.add(x)); },
      remove(...xs) { xs.forEach((x) => this._s.delete(x)); },
      toggle(x, f) { if (f === undefined) { if (this._s.has(x)) this._s.delete(x); else this._s.add(x); } else if (f) this._s.add(x); else this._s.delete(x); },
      contains(x) { return this._s.has(x); }
    },
    addEventListener: noop,
    removeEventListener: noop,
    setAttribute: noop,
    getAttribute: () => null,
    appendChild(c) { this.children.push(c); return c; },
    removeChild: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    getContext: () => null
  });

  const body = makeEl("body");
  const document = {
    hidden: false,
    body,
    head: makeEl("head"),
    documentElement: makeEl("html"),
    createElement: makeEl,
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
    removeEventListener: noop
  };

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    WeakMap,
    WeakSet,
    RegExp,
    Error,
    TypeError,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    localStorage,
    sessionStorage,
    document,
    navigator: { userAgent: "node-smoke" },
    location: { href: "http://localhost/", pathname: "/", search: "", hash: "", reload: noop },
    performance: { now: () => Date.now() },
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: noop,
    CustomEvent: function CustomEvent(t, d) { this.type = t; this.detail = d && d.detail; }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  const scriptsToLoad = [
    "js/hv-utils.js",
    "js/data.js",
    "js/tier-config.js",
    "js/asset-manifest.js",
    "js/flames-data.js",
    "js/mind-methods-catalog-160.js",
    "js/difficulty-config.js",
    "js/foe-art.js",
    "js/outer-ring-data.js",
    "js/outer-ring-gen.js",
    "js/state.js",
    "js/world-decay.js",
    "js/organ-damage.js",
    "js/ngu-quy.js",
    "js/mob-data.js",
    "js/linh-di-data.js",
    "js/linh-di-engine.js",
    "js/domain-map-data.js",
    "js/cultivation.js",
    "js/monsters.js",
    "js/events.js",
    "js/items.js",
    "js/alchemy-data.js",
    "js/herb-data.js",
    "js/eldritch.js",
    "js/eldritch-rules.js",
    "js/crafting.js",
    "js/content-pack-v23.js",
    "js/content-pack-v28.js",
    "js/mind-methods-system.js",
    "js/difficulty-system.js",
    "js/attr-system.js",
    "js/manuals-system.js",
    "js/economy-config.js",
    "js/garden-system.js",
    "js/flames-system.js",
    "js/alchemy-system.js",
    "js/shop-npc.js",
    "js/secret-realm.js",
    "js/tribulation.js",
    "js/sparring.js",
    "js/loot.js",
    "js/map.js",
    "js/wild-chunk-data.js",
    "js/pixel-map-data.js",
    "js/pixel-map-engine.js",
    "js/weather-engine.js",
    "js/linh-dien-data.js",
    "js/linh-dien-engine.js",
    "js/weather.js",
    "js/equipment-system.js",
    "js/kim-dan-pham.js",
    "js/engine.js",
    "js/titles-config.js",
    "js/supabase-config.js",
    "js/cloud-service.js"
  ];

  for (const rel of scriptsToLoad) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { ctx, sandbox, localStorage };
}

console.log("=== Hư Võng Tiên Đạo v9.9.0 — Smoke Test Suite ===\n");

// 1. Syntax check all js/*.js
test("1. node --check toàn bộ js/*.js", () => {
  const jsFiles = fs.readdirSync(path.join(ROOT, "js"))
    .filter((f) => f.endsWith(".js"))
    .sort();
  assert(jsFiles.length >= 50, `Expected >=50 js files, got ${jsFiles.length}`);
  for (const f of jsFiles) {
    execFileSync(process.execPath, ["--check", path.join(ROOT, "js", f)], { stdio: "pipe" });
  }
});

const env = createBrowserSandbox();
const { ctx, sandbox, localStorage } = env;

// 2. HV_UTILS.escHtml
test("2. HV_UTILS.escHtml escape đầy đủ ký tự HTML nguy hiểm", () => {
  assert(sandbox.HV_UTILS && typeof sandbox.HV_UTILS.escHtml === "function");
  const out = sandbox.HV_UTILS.escHtml(`<img src="x" onerror='alert(1)&'>`);
  assert.strictEqual(out, "&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&amp;&#39;&gt;");
  assert.strictEqual(sandbox.HV_UTILS.escHtml(null), "");
  assert.strictEqual(sandbox.HV_UTILS.escHtml(undefined), "");
});

// 3. createInitialState + sanitize + enforceSaveEpochWipe preserves sb-* + WILD_POIS_CAP === 169 + save_epoch RAM
test("3. State init/sanitize, WILD_POIS_CAP===169, save_epoch RAM & enforceSaveEpochWipe giữ khóa sb-*", () => {
  assert.strictEqual(vm.runInContext("WILD_POIS_CAP", ctx), 169);

  // Test enforceSaveEpochWipe preserves sb-* keys while clearing legacy game saves
  const stMock = makeMockStorage();
  stMock.setItem("sb-tdesnfsomscgynbglkwt-auth-token", JSON.stringify({ access_token: "keep-me" }));
  stMock.setItem("tu_tien_hu_vong_save_v1", JSON.stringify({ initialized: true, hp: 50 }));
  stMock.setItem("hvtd_save_epoch", "old-epoch-v0");
  const env2 = createBrowserSandbox(stMock);
  assert.strictEqual(stMock.getItem("sb-tdesnfsomscgynbglkwt-auth-token"), JSON.stringify({ access_token: "keep-me" }), "sb-* key MUST be preserved");
  assert.strictEqual(stMock.getItem("tu_tien_hu_vong_save_v1"), null, "legacy save should be wiped on epoch mismatch");
  assert.strictEqual(stMock.getItem("hvtd_save_epoch"), vm.runInContext("SAVE_EPOCH", env2.ctx));

  // Legacy save with matching hvtd_save_epoch but missing save_epoch field in JSON
  const epoch = vm.runInContext("SAVE_EPOCH", ctx);
  localStorage.setItem("hvtd_save_epoch", epoch);
  const base = vm.runInContext("createInitialState()", ctx);
  assert.strictEqual(base.sparringSanityCooldownUntil, 0);
  assert.strictEqual(base.pendingShrineAmbush, null);
  delete base.save_epoch;
  base.initialized = true;
  base.hp = 88;
  base.maxHp = 120;
  base.dangGiaiShield = 99999; // Should clamp after maxHp sanitization
  base.inventory = ["dan-tuvi-pham", null, 123, { bad: true }, "dan-ho-menh-pham"];
  base.wildPois = {};
  for (let i = 0; i < 154; i++) {
    const cx = (i % 13) - 6;
    const cy = Math.floor(i / 13) - 6;
    base.wildPois[`${cx},${cy}`] = { poiDone: true, lanternLitAt: 0, lanternCycle: 0 };
  }
  localStorage.setItem("tu_tien_hu_vong_save_v1", JSON.stringify(base));
  const loaded = vm.runInContext("loadGameState()", ctx);
  assert.strictEqual(loaded.save_epoch, epoch, "missing save_epoch must fall back to SAVE_EPOCH when epoch marker matches");
  assert.strictEqual(Object.keys(loaded.wildPois).length, 154, "all 154 poiDone entries must survive sanitizeWildPoisMap");
  assert(loaded.dangGiaiShield <= loaded.maxHp, `dangGiaiShield (${loaded.dangGiaiShield}) must be clamped <= maxHp (${loaded.maxHp})`);
  assert.deepStrictEqual(Array.from(loaded.inventory), ["dan-tuvi-pham", "dan-ho-menh-pham"], "corrupt inventory elements stripped, valid strings preserved");

  // saveGameState syncs save_epoch back onto RAM object
  const ramObj = vm.runInContext("createInitialState()", ctx);
  delete ramObj.save_epoch;
  ramObj.initialized = true;
  ctx._tmpRam = ramObj;
  vm.runInContext("saveGameState(_tmpRam)", ctx);
  assert.strictEqual(ramObj.save_epoch, epoch, "saveGameState must backfill state.save_epoch on RAM object");
});

// 4. Outer ring generator determinism, R=6, safeHub
test("4. outer-ring-gen/hash2D tất định, bán kính R=6, safeHub tại (0,0)", () => {
  const rd = sandbox.OUTER_RING_DATA;
  const rg = sandbox.OUTER_RING_GEN;
  assert(rd && rg, "OUTER_RING_DATA & OUTER_RING_GEN must exist");
  assert.strictEqual(rd.RING_CONFIG.radius, 6);
  assert.strictEqual(rg.isInBounds(6, -6), true);
  assert.strictEqual(rg.isInBounds(7, 0), false);
  const hubLm = rd.getLandmarkAt(0, 0);
  assert(hubLm && hubLm.zoneId === "hanh-tran-bien-gioi", "coord (0,0) must be hanh-tran-bien-gioi safeHub");

  const c1 = rg.generateChunk(123456, 2, -3, { playerFloor: 3 });
  const c2 = rg.generateChunk(123456, 2, -3, { playerFloor: 3 });
  assert.strictEqual(JSON.stringify(c1), JSON.stringify(c2), "generateChunk must be deterministic");
  assert.strictEqual(rg.hash2D(123456, 2, -3, "edge"), rg.hash2D(123456, 2, -3, "edge"));
  assert.strictEqual(sandbox.PIXEL_MAP_DATA.edgeHash(123456, 2, -3, "N"), sandbox.PIXEL_MAP_DATA.edgeHash(123456, 2, -3, "N"));
});

// 5. State transitions: stealth / shelter / lantern + mieu-do pendingShrineAmbush
test("5. State transition stealth / shelter / lantern & Miếu Đổ ambush persistence", () => {
  const eng = sandbox.PIXEL_MAP_ENGINE;
  const pmd = sandbox.PIXEL_MAP_DATA;
  assert(eng && pmd);
  const st = vm.runInContext("gameState = createInitialState(); gameState.initialized = true; gameState.linhThach = 100; gameState.sanity = 60; gameState;", ctx);

  // Pick a wild chunk deterministically
  const zone = pmd.getChunkZone(st.worldSeed || 123456, 2, 1);
  assert(zone && zone.isWildChunk === true, "non-landmark outer coord must return isWildChunk === true");

  // Shelter & stealth transitions under mieu-do / bui-lau
  const fakeZone = Object.assign({}, zone, {
    poiAnchors: [
      { id: "poi-mieu", slug: "mieu-do", nx: 0.5, ny: 0.5 },
      { id: "poi-den", slug: "den-dau", nx: 0.3, ny: 0.3 }
    ],
    props: [
      { id: "poi-mieu", slug: "mieu-do", nx: 0.5, ny: 0.5, scale: 1 },
      { id: "cover-bui", slug: "bui-lau", nx: 0.5, ny: 0.5, scale: 1 }
    ],
    worldSize: { w: 1000, h: 1000 }
  });
  const posAtCenter = { x: 500 - 16, y: 500 - 16 };
  const shelterRain = eng.isShelteredUnderShrine(fakeZone, posAtCenter, { id: "rain" });
  const shelterClear = eng.isShelteredUnderShrine(fakeZone, posAtCenter, { id: "overcast" });
  assert.strictEqual(shelterRain.sheltered, true, "standing under mieu-do in rain must shelter");
  assert.strictEqual(shelterClear.sheltered, false, "overcast weather must not trigger rain shelter");

  const stealthOn = eng.getWildStealthState(fakeZone, posAtCenter, { id: "fog" });
  assert.strictEqual(stealthOn.active, true, "standing inside bui-lau must activate stealth");

  // Lantern lighting
  ctx._fakeZone = fakeZone;
  const litRes = vm.runInContext("resolveWildPoiInteraction('den-dau', '2,1', _fakeZone, { hit: true })", ctx);
  assert.strictEqual(litRes.ok, true, "lighting den-dau with enough linhThach must succeed");
  assert.strictEqual(vm.runInContext("isWildLanternLit(gameState, '2,1')", ctx), true, "lantern must register as lit");
});

// 6. Stats, breakthrough 2-layer Mind Methods, computeBasicAttackPower
test("6. Chỉ số thuộc tính, Đột Phá 2 lớp Tâm Pháp & computeBasicAttackPower", () => {
  const st = vm.runInContext(`
    gameState = createInitialState();
    gameState.initialized = true;
    gameState.branchId = "luyen-khi";
    gameState.realmIndex = 1;
    gameState.xp = 99999;
    gameState;
  `, ctx);
  const atk = vm.runInContext("computeBasicAttackPower(gameState)", ctx);
  assert(Number.isFinite(atk) && atk > 0, `computeBasicAttackPower must return positive finite number, got ${atk}`);

  // 2-layer Mind Methods gate
  const mm = sandbox.MIND_METHODS_SYSTEM;
  assert(mm && typeof mm.checkBreakthroughGate === "function");
  const gateLocked = mm.checkBreakthroughGate(st, 2);
  assert(gateLocked && typeof gateLocked.ok === "boolean", "checkBreakthroughGate must return { ok: boolean }");
  assert.strictEqual(gateLocked.ok, false, "unlearned Mind Methods must block Layer 1 breakthrough gate");
});

// 7. Scope & P0/P1 regressions: ELDRITCH_RULES_SYSTEM._attrWrapped, NGU_QUY_SYSTEM, WEATHER_SYSTEM, LINH_DIEN, SPARRING, CLOUD_SERVICE, ORGAN_SYSTEM
test("7. Khôi phục ELDRITCH_RULES_SYSTEM._attrWrapped, scope NGU_QUY/WEATHER, LINH_DIEN, SPARRING, buildSyncPayload, ORGAN_SYSTEM", () => {
  // P0 #3: ELDRITCH_RULES_SYSTEM._attrWrapped === true
  const wrapped = vm.runInContext("Boolean(ELDRITCH_RULES_SYSTEM && ELDRITCH_RULES_SYSTEM.scaleTaintGain && ELDRITCH_RULES_SYSTEM.scaleTaintGain._attrWrapped)", ctx);
  assert.strictEqual(wrapped, true, "ELDRITCH_RULES_SYSTEM.scaleTaintGain._attrWrapped MUST be true");

  // P1 #12: GARDEN_SYSTEM reads lexical WEATHER_SYSTEM (even when state.weather is unset, falls back to WEATHER_SYSTEM.getCurrent)
  const wBonus = vm.runInContext(`
    gameState.weather = { id: "loi-vu", turnsLeft: 5, changedAt: Date.now(), forcedByItem: false };
    GARDEN_SYSTEM.getWeatherGardenBonus(gameState);
  `, ctx);
  assert.strictEqual(wBonus.extraTick, 1, "GARDEN_SYSTEM must see WEATHER_SYSTEM loi-vu (+1 extraTick)");
  // Also test without state.weather to prove lexical WEATHER_SYSTEM lookup works directly!
  const wLex = vm.runInContext(`
    (function () {
      const orig = WEATHER_SYSTEM.getCurrent;
      WEATHER_SYSTEM.getCurrent = () => ({ id: "loi-vu" });
      try {
        return GARDEN_SYSTEM.getWeatherGardenBonus({ weather: null });
      } finally {
        WEATHER_SYSTEM.getCurrent = orig;
      }
    })()
  `, ctx);
  assert.strictEqual(wLex.extraTick, 1, "GARDEN_SYSTEM must read lexical WEATHER_SYSTEM.getCurrent when state.weather is null");

  // P1 #6: PIXEL_MAP_ENGINE reaches lexical NGU_QUY_SYSTEM on ghost trigger
  const ghostHit = vm.runInContext(`
    (function () {
      let called = false;
      const orig = NGU_QUY_SYSTEM.maybeTriggerEncounter;
      NGU_QUY_SYSTEM.maybeTriggerEncounter = function () { called = true; return { triggered: true }; };
      try {
        gameState.started = true;
        gameState.branchId = "quy-tu";
        gameState.isDead = false;
        gameState.currentFoe = null;
        gameState.activeScenario = null;
        PIXEL_MAP_ENGINE.interact({ id: "g1", kind: "ghost", name: "Quỷ Ảnh" }, { id: "vong-the-bien-gioi", name: "Vọng Thê" }, gameState);
      } finally {
        NGU_QUY_SYSTEM.maybeTriggerEncounter = orig;
      }
      return called;
    })()
  `, ctx);
  assert.strictEqual(ghostHit, true, "PIXEL_MAP_ENGINE ghost trigger must reach lexical NGU_QUY_SYSTEM");

  // P1 #9: LINH_DIEN_ENGINE uses WORLD_DECAY.getDecay(), ECONOMY_HELPERS, syncTaintThresholds
  const ldOk = vm.runInContext(`
    (function () {
      const st = createInitialState();
      st.started = true;
      st.linhThach = 5000;
      LINH_DIEN_ENGINE.ensureLinhDien(st);
      const beforeLt = st.linhThach;
      const unlockRes = LINH_DIEN_ENGINE.unlockPlot(st, 3);
      return Boolean(unlockRes && unlockRes.ok && st.linhThach < beforeLt);
    })()
  `, ctx);
  assert.strictEqual(ldOk, true, "LINH_DIEN_ENGINE.unlockPlot must deduct via ECONOMY_HELPERS");

  // P0 #1 & P1 #7: Sparring blocks permanent-effect items (dan-tuvi-pham) & blocks self-spar
  const sparCheck = vm.runInContext(`
    (function () {
      gameState = createInitialState();
      gameState.started = true;
      gameState.cloudMeta = { userId: "u1" };
      gameState.inventory = ["dan-tuvi-pham"];
      gameState.xp = 10;
      const selfRes = SPARRING_SYSTEM.start({ user_id: "u1", dao_hao: "Me", branch: "luyen-khi", realm_score: 100, combat_power: 200 }, gameState);
      const okStart = SPARRING_SYSTEM.start({ user_id: "u2", dao_hao: "Rival", branch: "luyen-khi", realm_score: 100, combat_power: 200 }, gameState);
      useSmOrItem("dan-tuvi-pham");
      const xpAfter = gameState.xp;
      const invAfter = gameState.inventory.length;
      SPARRING_SYSTEM.finish("flee", gameState);
      return { selfBlocked: selfRes === false, started: okStart === true, xpUnchanged: xpAfter === 10, itemKept: invAfter === 1 };
    })()
  `, ctx);
  assert.strictEqual(sparCheck.selfBlocked, true, "self-sparring must be blocked");
  assert.strictEqual(sparCheck.started, true, "sparring against rival must start");
  assert.strictEqual(sparCheck.xpUnchanged, true, "dan-tuvi-pham must not grant XP in sparring");
  assert.strictEqual(sparCheck.itemKept, true, "dan-tuvi-pham must not be consumed in sparring");

  // P1 #8: CLOUD_SERVICE.buildSyncPayload does not mutate live gameState & strips transient fields
  const syncCheck = vm.runInContext(`
    (function () {
      const st = createInitialState();
      st.started = true;
      st._pendingWildMobClear = { coordKey: "1,1", mobId: "m1" };
      st.activeScenario = { id: "s1", _fxPending: true };
      const payload = CLOUD_SERVICE.buildSyncPayload(st);
      return {
        liveKeptPending: Boolean(st._pendingWildMobClear),
        liveKeptFx: Boolean(st.activeScenario && st.activeScenario._fxPending),
        payloadStrippedPending: !("_pendingWildMobClear" in payload),
        payloadStrippedFx: !(payload.activeScenario && "_fxPending" in payload.activeScenario)
      };
    })()
  `, ctx);
  assert.strictEqual(syncCheck.liveKeptPending, true, "buildSyncPayload must NOT mutate live _pendingWildMobClear");
  assert.strictEqual(syncCheck.liveKeptFx, true, "buildSyncPayload must NOT mutate live activeScenario._fxPending");
  assert.strictEqual(syncCheck.payloadStrippedPending, true, "payload must strip _pendingWildMobClear");
  assert.strictEqual(syncCheck.payloadStrippedFx, true, "payload must strip activeScenario._fxPending");

  // P0 #4: performLinhDiAction routes organDamageDelta through ORGAN_SYSTEM.addDamage
  const organCheck = vm.runInContext(`
    (function () {
      gameState = createInitialState();
      gameState.initialized = true;
      gameState.organDamage = { tam: 95, can: 0, ty: 0, phe: 95, than: 0 };
      gameState.organCollapsedFlags = {};
      ORGAN_SYSTEM.addDamage(gameState, { tam: 10, phe: 10 });
      return {
        collapsedTam: Boolean(gameState.organCollapsedFlags.tam),
        collapsedPhe: Boolean(gameState.organCollapsedFlags.phe),
        hasActive: ORGAN_SYSTEM.hasActiveCollapse(gameState)
      };
    })()
  `, ctx);
  assert.strictEqual(organCheck.collapsedTam, true);
  assert.strictEqual(organCheck.collapsedPhe, true);
  assert.strictEqual(organCheck.hasActive, true);
});

// 8. Asset paths check (pixel-map-data.js, wild-chunk-data.js, domain-map-data.js, asset-manifest.js, thang-cap-*.js .mp4)
test("8. Đường dẫn asset không gãy (gồm hanh-tran-bien-gioi/*.webp) & 0 file .mp4 thiếu", () => {
  const hub = sandbox.PIXEL_MAP_DATA.getZone(sandbox.PIXEL_MAP_DATA.SAFE_HUB_ID);
  assert(hub && hub.layers, "SAFE_HUB_ID zone must define layers");
  assert.strictEqual(hub.layers.ground, "assets/maps/hanh-tran-bien-gioi/ground.webp");
  assert.strictEqual(hub.layers.structures, "assets/maps/hanh-tran-bien-gioi/structures.webp");

  const assetRegex = /["'](assets\/[A-Za-z0-9_./-]+\.(?:webp|png|jpg|jpeg|svg|mp4|mp3|ogg|wav))["']/g;
  const filesToScan = [
    "js/pixel-map-data.js",
    "js/wild-chunk-data.js",
    "js/domain-map-data.js",
    "js/thang-cap-luyen-khi-high.js",
    "js/thang-cap-luyen-khi-v7.js"
  ];
  const missing = [];
  for (const rel of filesToScan) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const stripped = src.replace(/\/\/[^\n]*/g, "");
    let m;
    while ((m = assetRegex.exec(stripped)) !== null) {
      const assetRel = m[1];
      if (!fs.existsSync(path.join(ROOT, assetRel))) {
        missing.push(`${rel} -> ${assetRel}`);
      }
    }
  }
  const manifestFlames = sandbox.ASSET_MANIFEST && sandbox.ASSET_MANIFEST.GROUPS && sandbox.ASSET_MANIFEST.GROUPS.flames;
  if (manifestFlames) {
    for (const [k, entry] of Object.entries(manifestFlames)) {
      if (entry && entry.available !== false && entry.path && !fs.existsSync(path.join(ROOT, entry.path))) {
        missing.push(`asset-manifest.js (${k}) -> ${entry.path}`);
      }
    }
  }
  assert.deepStrictEqual(missing, [], `Missing assets found:\n${missing.join("\n")}`);
});

// 9. Zero risky emojis & zero backdrop-filter: blur
test("9. Không còn glyph lỗi Android (⛩/🪷/🪨/🪦/🪞/🥷/🩸) & 0 backdrop-filter: blur", () => {
  const riskyRe = /(?:⛩|🪷|🪨|🪦|🪞|🥷|🩸)/u;
  const blurRe = /backdrop-filter\s*:\s*blur/i;
  const files = [
    "index.html",
    "admin.html",
    ...fs.readdirSync(ROOT).filter((f) => f.endsWith(".css")),
    ...fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).map((f) => `js/${f}`)
  ];
  const badGlyphs = [];
  const badBlur = [];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    if (riskyRe.test(src)) badGlyphs.push(rel);
    if (blurRe.test(src)) badBlur.push(rel);
  }
  assert.deepStrictEqual(badGlyphs, [], `Risky glyphs found in: ${badGlyphs.join(", ")}`);
  assert.deepStrictEqual(badBlur, [], `backdrop-filter: blur found in: ${badBlur.join(", ")}`);
});

// 10. Không còn ID trùng trong js/items.js & 100% file trong HV_ICON_REGISTRY tồn tại trên đĩa
test("10. Không trùng ID trong js/items.js & 100% asset trong HV_ICON_REGISTRY tồn tại trên đĩa", () => {
  const itemSrc = fs.readFileSync(path.join(ROOT, "js/items.js"), "utf8");
  const seen = new Map();
  const dupes = [];
  const lines = itemSrc.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*id:\s*["']([^"']+)["']/);
    if (m) {
      const id = m[1];
      if (seen.has(id)) dupes.push(`${id} (L${seen.get(id)} & L${i + 1})`);
      else seen.set(id, i + 1);
    }
  }
  assert.deepStrictEqual(dupes, [], `Duplicate IDs in js/items.js: ${dupes.join(", ")}`);
  assert(seen.has("sm-bach-quy-da-hanh"), "Missing sm-bach-quy-da-hanh (Phàm)");
  assert(seen.has("sm-bach-quy-da-hanh-thien"), "Missing sm-bach-quy-da-hanh-thien (Thiên)");

  const iconReg = require(path.join(ROOT, "js/icon-registry.js"));
  assert.strictEqual(iconReg.branchAlias["the-tu"], "luyen-the", "branchAlias must map the-tu -> luyen-the");
  const assetPaths = iconReg.getAllAssetPaths();
  assert(assetPaths.length === 45, `Expected 45 unique icon assets, got ${assetPaths.length}`);
  const missingIcons = assetPaths.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
  assert.deepStrictEqual(missingIcons, [], `Missing HV_ICON_REGISTRY files: ${missingIcons.join(", ")}`);

  const smHtml = iconReg.renderIcon("sm-bach-quy-da-hanh-thien", { rarity: "Thiên", size: 38 });
  assert(smHtml.includes("hv-icon--sm") && smHtml.includes("#161819"), "sm-* icons must wrap in dark #161819 surface");
  assert.strictEqual(iconReg.tierFrameMap, undefined, "HV_ICON_REGISTRY must not carry duplicate tierFrameMap");
  const iconRegSrc = fs.readFileSync(path.join(ROOT, "js/icon-registry.js"), "utf8");
  assert(!/\btierFrameMap\b/.test(iconRegSrc), "js/icon-registry.js must not declare tierFrameMap");
});

// 11. Đồng bộ độ hiếm TIER_CONFIG (SCALES 14/14/17, Thánh < Thần), economy-config & quy-dien-hoa
test("11. TIER_CONFIG (14/14/17, Thánh < Thần), economy-config tăng nghiêm ngặt, quy-dien-hoa giữ Huyền", () => {
  const tc = sandbox.TIER_CONFIG;
  assert(tc && tc.SCALES, "TIER_CONFIG.SCALES must exist");
  assert.strictEqual(tc.SCALES.pill.length, 14, "pill scale must stay 14");
  assert.strictEqual(tc.SCALES.manual.length, 14, "manual scale must stay 14");
  assert.strictEqual(tc.SCALES.herb.length, 17, "herb scale must stay 17");
  for (const k of ["pill", "manual", "herb"]) {
    const arr = tc.SCALES[k];
    assert(arr.indexOf("Thánh") > -1 && arr.indexOf("Thần") > -1, `${k} must include Thánh & Thần`);
    assert(arr.indexOf("Thánh") < arr.indexOf("Thần"), `${k}: Thánh must precede Thần`);
  }
  assert.strictEqual(tc.normalizeTierName("huyền"), "Huyền");
  assert.strictEqual(tc.normalizeTierName("hoàng"), "Hoàng");

  const lex = vm.runInContext("({ ITEM_DATA: typeof ITEM_DATA !== 'undefined' ? ITEM_DATA : null, ITEM_RARITY_ORDER: typeof ITEM_RARITY_ORDER !== 'undefined' ? ITEM_RARITY_ORDER : null })", sandbox);
  const smItems = (lex.ITEM_DATA && lex.ITEM_DATA.smAndItems) || [];
  const seedQdh = smItems.find((x) => x.id === "seed-quy-dien-hoa");
  const herbQdh = smItems.find((x) => x.id === "herb-quy-dien-hoa");
  assert(seedQdh && seedQdh.rarity === "Huyền", `seed-quy-dien-hoa expected Huyền, got ${seedQdh?.rarity}`);
  assert(herbQdh && herbQdh.rarity === "Huyền", `herb-quy-dien-hoa expected Huyền, got ${herbQdh?.rarity}`);

  const order = lex.ITEM_RARITY_ORDER;
  assert(Array.isArray(order), "ITEM_RARITY_ORDER must exist");
  assert(order.indexOf("Thánh") < order.indexOf("Thần"), "ITEM_RARITY_ORDER: Thánh < Thần");
  for (const special of ["Trường Sinh Tiên Dược", "Bất Tử Tiên Dược", "Bất Hủ Thánh Dược"]) {
    assert(order.includes(special), `ITEM_RARITY_ORDER missing ${special}`);
  }

  const bp = sandbox.ECONOMY_CONFIG.rarityBasePrices;
  assert(bp["Địa"] < bp["Huyền"] && bp["Huyền"] < bp["Hoàng"] && bp["Hoàng"] < bp["Thiên"], "Địa < Huyền < Hoàng < Thiên price order broken");
  assert(bp["Tiên"] < bp["Thánh"] && bp["Thánh"] < bp["Thần"] && bp["Thần"] < bp["Đế"], "Tiên < Thánh < Thần < Đế price order broken");

  // Không còn chéo tên Thánh <-> Thần trên 4 hệ array-indexed (18 ID)
  const checkCrossed = [
    ...sandbox.ALCHEMY_DATA.furnaces.filter((x) => x.tierIndex === 8 || x.tierIndex === 9),
    ...sandbox.ALCHEMY_DATA.pills.filter((x) => x.tierIndex === 8 || x.tierIndex === 9),
    ...sandbox.HERB_DATA.herbs.filter((x) => x.tierIndex === 8 || x.tierIndex === 9),
    ...sandbox.HERB_DATA.seeds.filter((x) => x.tierIndex === 8 || x.tierIndex === 9),
    ...sandbox.MANUALS_SYSTEM.getAllManuals().filter((x) => x.tierIndex === 7 || x.tierIndex === 8)
  ];
  assert.strictEqual(checkCrossed.length, 18, `Expected 18 Thánh/Thần entries across 4 systems, got ${checkCrossed.length}`);
  for (const entry of checkCrossed) {
    const tier = entry.tier || entry.rarity;
    if (tier === "Thánh") {
      assert(!/Thần/u.test(entry.name), `Thánh entry ${entry.id} has crossed name: ${entry.name}`);
    } else if (tier === "Thần") {
      assert(!/Thánh/u.test(entry.name), `Thần entry ${entry.id} has crossed name: ${entry.name}`);
    }
  }
});

// 12. Gói 3.1: +22 ID mới, herb-spawn-system tất định, SAFE_HUB = 0, pruneHarvestedHerbs, seedQtyWeights = 1.0, khóa Khống Hỏa
test("12. Gói 3.1: +22 ID mới hợp lệ, herb-spawn tất định, SAFE_HUB=0, pruneHarvestedHerbs<=200, seedQtyWeights=1.0, giữ khóa Khống Hỏa", () => {
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/herb-spawn-config.js"), "utf8"), sandbox, { filename: "js/herb-spawn-config.js" });
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/herb-spawn-system.js"), "utf8"), sandbox, { filename: "js/herb-spawn-system.js" });
  const herbCfg = sandbox.HERB_SPAWN_CONFIG;
  const herbSys = sandbox.HERB_SPAWN_SYSTEM;

  // 10 AUX_HERBS + 12 SPECIAL_PILLS = 22 ID mới không trùng, rarity hợp lệ trong TIER_CONFIG
  const auxHerbs = sandbox.HERB_DATA.auxHerbs || [];
  const specialPills = sandbox.ALCHEMY_DATA.specialPills || [];
  assert.strictEqual(auxHerbs.length, 10, `Expected 10 AUX_HERBS, got ${auxHerbs.length}`);
  assert.strictEqual(specialPills.length, 12, `Expected 12 SPECIAL_PILLS, got ${specialPills.length}`);
  assert.strictEqual(sandbox.HERB_DATA.herbs.length, 17, "HERB_DATA.herbs must stay 17");
  assert.strictEqual(sandbox.ALCHEMY_DATA.pills.length, 42, "ALCHEMY_DATA.pills must stay 3x14 = 42");

  const iconReg = require(path.join(ROOT, "js/icon-registry.js"));
  const newIds = [...auxHerbs, ...specialPills].map((x) => x.id);
  assert.strictEqual(new Set(newIds).size, 22, "22 new IDs must be unique");
  for (const item of [...auxHerbs, ...specialPills]) {
    const td = sandbox.TIER_CONFIG.getTierDef(item.rarity);
    assert(td && td.name === item.rarity, `Invalid rarity ${item.rarity} on ${item.id}`);
    const icon = iconReg.resolveIcon(item.id, { rarity: item.rarity });
    assert(icon && icon.src && fs.existsSync(path.join(ROOT, icon.src)), `Missing icon for ${item.id}`);
  }

  // seedQtyWeights tổng = 1.0 (±0.001)
  const wSum = Object.values(herbCfg.seedQtyWeights).reduce((a, b) => a + Number(b), 0);
  assert(Math.abs(wSum - 1.0) <= 0.001, `seedQtyWeights sum expected 1.0, got ${wSum}`);

  // SAFE_HUB_MAP = 0 node; zone thường & wild chunk tất định 3..6 node
  const hubZone = sandbox.PIXEL_MAP_DATA.SAFE_HUB_MAP;
  const st = vm.runInContext("createInitialState()", sandbox);
  st.worldSeed = 424242;
  const fixedNow = 1700000000000;
  assert.strictEqual(herbSys.generateNodesForZone(hubZone, st, fixedNow).length, 0, "SAFE_HUB_MAP must spawn 0 herb nodes");

  const zoneA = sandbox.PIXEL_MAP_DATA.getZone("hu-anh-tram-lam");
  const run1 = herbSys.generateNodesForZone(zoneA, st, fixedNow);
  const run2 = herbSys.generateNodesForZone(zoneA, st, fixedNow);
  assert(run1.length >= 3 && run1.length <= 6, `Expected 3..6 herb nodes, got ${run1.length}`);
  assert.deepStrictEqual(run1, run2, "Herb node generation must be deterministic");

  // pruneHarvestedHerbs lọc hết hạn + trần cứng 200
  const raw = { "expired-1": fixedNow - 1000, "expired-2": fixedNow };
  for (let i = 0; i < 230; i++) raw[`node-${i}`] = fixedNow + 10000 + i * 100;
  const pruned = herbSys.pruneHarvestedHerbs(raw, fixedNow);
  assert.strictEqual(Object.keys(pruned).length, 200, "pruneHarvestedHerbs must cap at 200");
  assert(!("expired-1" in pruned) && !("expired-2" in pruned), "pruneHarvestedHerbs must strip expired keys");
  assert(!("node-0" in pruned) && ("node-229" in pruned), "pruneHarvestedHerbs must evict earliest-expiring keys");

  // Khóa Khống Hỏa trong manuals-system.js giữ nguyên
  const fc = sandbox.MANUALS_SYSTEM.getFireControlStatus({ root: { name: "Thủy Linh Căn" }, manuals: [], equippedManuals: {} });
  assert.strictEqual(fc.unlocked, false, "Fire control lock must remain intact");
});

// 13. Gói 3.2 Alchemy v2: resolveHerbDef, chặn trùng khe phụ, TRAIT_MATRIX, QUICK_BREW cap, pillBatchMeta, tái luyện, 5 đan mở khóa, giữ khóa Khống Hỏa & Lò
test("13. Gói 3.2 Alchemy v2: resolveHerbDef, chặn trùng khe, trait matrix, quick cap, pillBatchMeta, tái luyện & 5 đan mở khóa", () => {
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/alchemy-v2-config.js"), "utf8"), sandbox, { filename: "js/alchemy-v2-config.js" });
  const alch = sandbox.ALCHEMY_SYSTEM;
  const v2Cfg = sandbox.ALCHEMY_V2_CONFIG;

  // 1) resolveHerbDef tra đủ HERB_DATA + 10 AUX_HERBS + 4 cây Linh Điền
  assert(alch.resolveHerbDef("thao-pham"), "resolveHerbDef must find HERB_DATA");
  assert(alch.resolveHerbDef("phu-duoc-hoa-cot-sam"), "resolveHerbDef must find AUX_HERBS");
  for (const ldId of ["herb-thanh-tam-thao", "herb-huyet-linh-chi", "herb-quy-dien-hoa", "mat-nhan-can-thao"]) {
    assert(alch.resolveHerbDef(ldId), `resolveHerbDef missing Linh Điền herb ${ldId}`);
  }

  // 2) Chặn chọn trùng vượt tồn kho ở 2 khe Phụ Dược
  const st = vm.runInContext("createInitialState()", sandbox);
  st.started = true;
  st.root = { name: "Hỏa Linh Căn" };
  st.equippedFurnace = "lo-luyen-dan-pham";
  st.linhThach = 5000;
  st.inventory = ["thao-pham", "phu-duoc-xich-duong-thao"];
  const dupBad = alch.validateV2Slots(st, { mainHerbId: "thao-pham", auxHerbIds: ["phu-duoc-xich-duong-thao", "phu-duoc-xich-duong-thao"] });
  assert.strictEqual(dupBad.ok, false, "Must reject duplicate aux herb exceeding inventory count");
  st.inventory.push("phu-duoc-xich-duong-thao");
  const dupOk = alch.validateV2Slots(st, { mainHerbId: "thao-pham", auxHerbIds: ["phu-duoc-xich-duong-thao", "phu-duoc-xich-duong-thao"] });
  assert.strictEqual(dupOk.ok, true, "Must allow duplicate aux herb when inventory count >= 2");

  // 3) TRAIT_MATRIX thay đổi biên nhiệt thực tế; QUICK_BREW khóa trần Trung / Thượng
  st.inventory = ["phu-duoc-xich-duong-thao", "phu-duoc-hoa-cot-sam", "phu-duoc-bach-suong-diep"];
  const planHarmony = alch.getV2BrewPlan(st, "tuVi", 0, { mainHerbId: "phu-duoc-xich-duong-thao", auxHerbIds: ["phu-duoc-hoa-cot-sam"] });
  const planClash = alch.getV2BrewPlan(st, "tuVi", 0, { mainHerbId: "phu-duoc-xich-duong-thao", auxHerbIds: ["phu-duoc-bach-suong-diep"] });
  assert.strictEqual(planHarmony.traitEval.status, "harmony");
  assert.strictEqual(planClash.traitEval.status, "clash");
  assert(planHarmony.phases[0].zoneWidth > planClash.phases[0].zoneWidth, "Harmony zoneWidth must exceed Clash zoneWidth");

  st.alchemyMeta = { xp: 0, level: 1, discoveredRecipes: {} };
  const qLow = alch.executeV2QuickBrew(st, "tuVi", 0, { mainHerbId: "phu-duoc-xich-duong-thao" }, () => {}, { rng: () => 0.99 });
  assert.strictEqual(qLow.ok, true);
  assert.strictEqual(qLow.gradeId, "trung", "QUICK_BREW at lv1 must cap at trung");

  st.alchemyMeta.level = 5;
  st.inventory.push("phu-duoc-xich-duong-thao");
  const qHigh = alch.executeV2QuickBrew(st, "tuVi", 0, { mainHerbId: "phu-duoc-xich-duong-thao" }, () => {}, { rng: () => 0.99 });
  assert.strictEqual(qHigh.ok, true);
  assert.strictEqual(qHigh.gradeId, "thuong", "QUICK_BREW at lv5 must cap at thuong");

  // 4) pillBatchMeta cap <= 20/ID, không bị rút khi sparring/canUse từ chối, áp dụng khi uống thật, fallback save cũ
  for (let i = 0; i < 25; i++) alch.pushPillBatchMeta(st, "dan-tuvi-pham", { grade: "Cực", purity: 1.12, toxMult: 0.55 });
  assert.strictEqual(st.pillBatchMeta["dan-tuvi-pham"].length, 20, "pillBatchMeta must cap at 20 per pillId");

  const sparBatchCheck = vm.runInContext(`(function(){
    gameState = createInitialState();
    gameState.started = true;
    gameState.inventory = ["dan-tuvi-pham"];
    gameState.pillBatchMeta = { "dan-tuvi-pham": [{ grade: "Đan Văn", purity: 1.28, toxMult: 0.40 }] };
    gameState.currentFoe = { name: "Hư Ảnh", isSparring: true, hp: 50, maxHp: 50 };
    useSmOrItem("dan-tuvi-pham");
    const keptInSpar = gameState.pillBatchMeta["dan-tuvi-pham"] && gameState.pillBatchMeta["dan-tuvi-pham"].length === 1;
    gameState.currentFoe = null;
    useSmOrItem("dan-tuvi-pham");
    const poppedAfterUse = !gameState.pillBatchMeta["dan-tuvi-pham"];
    // Fallback save cũ không có pillBatchMeta
    gameState.inventory = ["dan-thanh-doc-ha"];
    delete gameState.pillBatchMeta;
    useSmOrItem("dan-thanh-doc-ha");
    const legacyOk = !gameState.inventory.includes("dan-thanh-doc-ha");
    return { keptInSpar, poppedAfterUse, legacyOk };
  })()`, sandbox);
  assert.strictEqual(sparBatchCheck.keptInSpar, true, "pillBatchMeta must NOT be popped when blocked by sparring");
  assert.strictEqual(sparBatchCheck.poppedAfterUse, true, "pillBatchMeta must be popped on valid useSmOrItem");
  assert.strictEqual(sparBatchCheck.legacyOk, true, "Old save without pillBatchMeta must drink cleanly");

  // 5) Tái luyện 3 x dan-phe-tap-duoc + 1 x Phụ Dược (âm-sát) -> dan-di-am-sat-quy
  st.inventory = ["dan-phe-tap-duoc", "dan-phe-tap-duoc", "dan-phe-tap-duoc", "phu-duoc-co-mo-thao"];
  const recRes = alch.recycleWastePills("recycle-am-sat-quy", st, () => {});
  assert.strictEqual(recRes.ok, true, "Recycling 3 waste pills + âm-sát aux herb must succeed");
  assert(st.inventory.includes("dan-di-am-sat-quy"), "Recycled pill dan-di-am-sat-quy must be added to inventory");

  // 6) Đủ 5 đan SPECIAL_PILLS đã alchemyV2Pending: false & có hiệu ứng thật
  const fiveIds = ["dan-pha-canh-truc-co", "dan-pha-canh-kim-dan", "dan-pha-canh-nguyen-anh", "dan-di-tang-khi", "dan-di-doc-bien"];
  for (const pid of fiveIds) {
    const pObj = sandbox.ALCHEMY_DATA.getSpecialPillById(pid);
    assert(pObj && pObj.alchemyV2Pending === false, `${pid} must have alchemyV2Pending === false`);
    assert(v2Cfg.SPECIAL_PILL_EFFECTS[pid], `${pid} missing SPECIAL_PILL_EFFECTS entry`);
  }
  const spUseCheck = vm.runInContext(`(function(){
    gameState = createInitialState();
    gameState.started = true;
    gameState.hp = 100; gameState.maxHp = 100; gameState.sanity = 80;
    gameState.inventory = ["dan-pha-canh-truc-co", "dan-di-tang-khi", "dan-di-doc-bien"];
    useSmOrItem("dan-pha-canh-truc-co");
    useSmOrItem("dan-di-tang-khi");
    useSmOrItem("dan-di-doc-bien");
    return {
      hasBtBuff: (gameState.activePillBuffs || []).some(b => b.breakthroughBonusPct >= 0.12),
      hasStealth: Number(gameState.stealthPillUntil || 0) > Date.now(),
      hasDocBienBuff: (gameState.activePillBuffs || []).some(b => b.atkPct >= 0.22)
    };
  })()`, sandbox);
  assert.strictEqual(spUseCheck.hasBtBuff, true, "dan-pha-canh-truc-co must grant breakthroughBonusPct buff");
  assert.strictEqual(spUseCheck.hasStealth, true, "dan-di-tang-khi must activate stealthPillUntil");
  assert.strictEqual(spUseCheck.hasDocBienBuff, true, "dan-di-doc-bien must grant Nghịch Cốt atkPct buff");

  // 7) Khóa Khống Hỏa & khóa Lò Đan giữ nguyên
  const noFireSt = vm.runInContext("createInitialState()", sandbox);
  noFireSt.root = { name: "Mộc Linh Căn" };
  noFireSt.equippedFurnace = "lo-luyen-dan-pham";
  noFireSt.inventory = ["thao-pham"];
  noFireSt.linhThach = 500;
  assert.strictEqual(alch.getV2BrewPlan(noFireSt, "tuVi", 0, { mainHerbId: "thao-pham" }).canBrew, false, "Must stay locked without fire control");
  const noFurnSt = vm.runInContext("createInitialState()", sandbox);
  noFurnSt.root = { name: "Hỏa Linh Căn" };
  noFurnSt.equippedFurnace = null;
  noFurnSt.inventory = ["thao-pham"];
  noFurnSt.linhThach = 500;
  assert.strictEqual(alch.getV2BrewPlan(noFurnSt, "tuVi", 0, { mainHerbId: "thao-pham" }).canBrew, false, "Must stay locked without equipped furnace");
});

test("14) Alchemy v2.1: 4 cuộn Tàn Phương giao dịch được & wiring remainingTurns + breakthroughBonusPct/defBonusPct", () => {
  const scrollIds = [
    "tan-phuong-bang-tam-giai-doc",
    "tan-phuong-ngu-tang-bo-khi",
    "tan-phuong-tang-khi-an-tuc",
    "tan-phuong-tinh-gioi-ho-dao"
  ];
  assert(Array.isArray(sandbox.ALCHEMY_DATA.recipeScrolls) && sandbox.ALCHEMY_DATA.recipeScrolls.length === 4, "Must have 4 recipe scrolls");
  let iconReg = sandbox.HV_ICON_REGISTRY;
  if (!iconReg) {
    const icCtx = { window: {}, globalThis: {} };
    icCtx.window = icCtx;
    icCtx.globalThis = icCtx;
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js/icon-registry.js"), "utf8"), icCtx);
    iconReg = icCtx.HV_ICON_REGISTRY;
  }
  for (const sid of scrollIds) {
    const sc = sandbox.ALCHEMY_DATA.getRecipeScrollById(sid);
    assert(sc && sc.isRecipeScroll === true, `Missing recipe scroll ${sid}`);
    assert.strictEqual(sandbox.ECONOMY_HELPERS.isTradeable(sid, {}), true, `${sid} must be tradeable`);
    assert.strictEqual(sandbox.ECONOMY_HELPERS.isSoulbound(sid), false, `${sid} must not be soulbound`);
    const ic = iconReg.resolveIcon(sid, { rarity: sc.rarity });
    assert(ic && ic.src && fs.existsSync(path.join(ROOT, ic.src)), `Icon missing for ${sid}: ${ic && ic.src}`);
  }

  // harvestNode rơi cuộn vào inventory (KHÔNG tự bật discoveredRecipes)
  const dropSt = vm.runInContext("createInitialState()", sandbox);
  dropSt.inventory = [];
  dropSt.alchemyMeta = { xp: 0, level: 1, discoveredRecipes: {} };
  const fakeNode = { nodeKey: "z:test:1", herbId: "phu-duoc-huyen-bang-hoa", name: "Huyền Băng Hoa", rarity: "Địa", trait: "hàn", chebyshev: 3, biomeId: "han-suong-coc", expireAtMs: Date.now() + 60000 };
  const hRes = sandbox.HERB_SPAWN_SYSTEM.harvestNode(fakeNode, { id: "han-suong-coc", name: "Hàn Sương Cốc" }, dropSt, () => {}, { rng: () => 0.01 });
  assert(hRes.droppedScroll && scrollIds.includes(hRes.droppedScroll), "harvestNode must drop a tan-phuong-* scroll");
  assert(dropSt.inventory.includes(hRes.droppedScroll), "Dropped scroll must be added to inventory");
  assert.strictEqual(Boolean(dropSt.alchemyMeta.discoveredRecipes[hRes.droppedScroll]), false, "Drop must NOT auto-learn recipe");

  // useSmOrItem: học lần đầu tiêu 1 cuộn & mở khóa, không chạm pillBatchMeta; lần 2 chặn tiêu hao
  const scrollCheck = vm.runInContext(`(function(){
    gameState = createInitialState();
    gameState.started = true;
    gameState.hp = 100; gameState.maxHp = 100;
    gameState.inventory = ["tan-phuong-bang-tam-giai-doc", "tan-phuong-bang-tam-giai-doc"];
    gameState.pillBatchMeta = { "dan-tuvi-pham": [{ grade: "Cực", purity: 1.12, toxMult: 0.55 }] };
    useSmOrItem("tan-phuong-bang-tam-giai-doc");
    const learnedFirst = Boolean(gameState.alchemyMeta && gameState.alchemyMeta.discoveredRecipes["tan-phuong-bang-tam-giai-doc"]);
    const leftAfterFirst = gameState.inventory.filter(x => x === "tan-phuong-bang-tam-giai-doc").length;
    const batchUntouched = Boolean(gameState.pillBatchMeta["dan-tuvi-pham"] && gameState.pillBatchMeta["dan-tuvi-pham"].length === 1);
    useSmOrItem("tan-phuong-bang-tam-giai-doc");
    const leftAfterSecond = gameState.inventory.filter(x => x === "tan-phuong-bang-tam-giai-doc").length;
    return { learnedFirst, leftAfterFirst, batchUntouched, leftAfterSecond };
  })()`, sandbox);
  assert.strictEqual(scrollCheck.learnedFirst, true, "First scroll use must unlock discoveredRecipes");
  assert.strictEqual(scrollCheck.leftAfterFirst, 1, "First scroll use must consume exactly 1 scroll");
  assert.strictEqual(scrollCheck.batchUntouched, true, "Scroll use must NOT touch pillBatchMeta");
  assert.strictEqual(scrollCheck.leftAfterSecond, 1, "Duplicate scroll use must block consumption");

  // Wiring 5 đan: remainingTurns (không dùng turnsLeft), breakthroughBonusPct & defBonusPct
  const wireCheck = vm.runInContext(`(function(){
    gameState = createInitialState();
    gameState.started = true;
    gameState.hp = 100; gameState.maxHp = 100; gameState.sanity = 80;
    gameState.inventory = ["dan-pha-canh-truc-co", "dan-di-doc-bien"];
    useSmOrItem("dan-pha-canh-truc-co");
    useSmOrItem("dan-di-doc-bien");
    const allHaveRem = (gameState.activePillBuffs || []).every(b => Number(b.remainingTurns) > 0 && b.turnsLeft === undefined);
    const eff = DIFFICULTY_SYSTEM.getEffectiveStats(gameState);
    return { allHaveRem, bt: eff.breakthroughBonusPct, def: eff.defBonusPct, atk: eff.atkMult };
  })()`, sandbox);
  assert.strictEqual(wireCheck.allHaveRem, true, "activePillBuffs must use remainingTurns (not turnsLeft)");
  assert(wireCheck.bt >= 0.12, `Expected breakthroughBonusPct >= 0.12, got ${wireCheck.bt}`);
  assert(wireCheck.def >= 0.14, `Expected defBonusPct >= 0.14, got ${wireCheck.def}`);
  assert(wireCheck.atk >= 1.2, `Expected atkMult >= 1.2, got ${wireCheck.atk}`);

  const engineSrc = fs.readFileSync(path.join(ROOT, "js/engine.js"), "utf8");
  assert(engineSrc.includes("breakthroughBonusPct"), "js/engine.js must wire breakthroughBonusPct into breakthrough");
  assert(engineSrc.includes("defBonusPct"), "js/engine.js must wire defBonusPct into foeRetaliate");
});

test("15) Gói 4.1 Khu Sau Trấn: 3 sub-zones safeHub, activeSubZoneId ngoài (0,0), anti-flip buyback, dailyCap & townState sanitize", () => {
  // Load town modules into sandbox if not already loaded
  for (const rel of ["js/town-data.js", "js/npc-shop-config.js", "js/town-quest-config.js", "js/town-system.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const td = sandbox.TOWN_DATA;
  const ts = sandbox.TOWN_SYSTEM;
  const shopCfg = sandbox.NPC_SHOP_CONFIG;
  const eh = sandbox.ECONOMY_HELPERS;

  // 1) Sub-zones tồn tại, safeHub:true, isSubZone:true, isWildChunk:false, 0 herb spawn, không ảnh hưởng 14 LAYERED_ZONE_CONFIGS & 15 LANDMARK_COORDS
  assert(td.SUBZONE_IDS.length >= 3 && td.SUBZONE_IDS.includes("hau-tran") && td.SUBZONE_IDS.includes("van-bao-lau-in") && td.SUBZONE_IDS.includes("tuu-lau-in"), "Must define core town sub-zones");
  assert.strictEqual(Object.keys(sandbox.PIXEL_MAP_DATA.LAYERED_ZONE_CONFIGS).length, 14, "Must keep 14 LAYERED_ZONE_CONFIGS");
  assert.strictEqual(sandbox.OUTER_RING_DATA.LANDMARK_COORDS.length, 15, "Must keep 15 LANDMARK_COORDS");
  for (const id of td.SUBZONE_IDS) {
    const z = td.getSubZone(id);
    assert(z && z.safeHub === true && z.isSubZone === true && z.isWildChunk === false, `Invalid flags on sub-zone ${id}`);
    assert(z.layers && z.layers.ground && fs.existsSync(path.join(ROOT, z.layers.ground)), `Missing ground asset for ${id}`);
    const herbs = sandbox.HERB_SPAWN_SYSTEM.getActiveNodesForZone(z, vm.runInContext("createInitialState()", sandbox), Date.now());
    assert.strictEqual(herbs.length, 0, `Sub-zone ${id} must spawn 0 herb nodes`);
  }

  // 2) activeSubZoneId tự vô hiệu khi rời (0,0) & không đụng worldSeed/clearedChunks
  const st = vm.runInContext("createInitialState()", sandbox);
  st.worldSeed = 424242;
  st.clearedChunks = { "1,0": Date.now() + 60000 };
  st.outerPos = { cx: 0, cy: 0 };
  st.activeSubZoneId = "hau-tran";
  assert.strictEqual(ts.resolveActiveSubZoneId(st), "hau-tran", "activeSubZoneId must work at (0,0)");
  st.outerPos = { cx: 1, cy: 0 };
  assert.strictEqual(ts.resolveActiveSubZoneId(st), "", "activeSubZoneId must deactivate outside (0,0)");
  assert.strictEqual(sandbox.sanitizeActiveSubZoneId("hau-tran", st), "", "sanitizeActiveSubZoneId must clear outside (0,0)");
  assert.strictEqual(st.worldSeed, 424242);
  assert(st.clearedChunks["1,0"] > 0);

  // 3) Khóa chống lật giá: dan-phe-tap-duoc <= 14 < min_market_price (16) & mọi đồ thu mua < min_market_price
  const pheBuyback = ts.getBuybackPrice("dan-phe-tap-duoc");
  const pheVal = eh.getItemValuation("dan-phe-tap-duoc");
  assert(pheBuyback <= 14 && pheBuyback < pheVal.minMarket, `dan-phe-tap-duoc buyback (${pheBuyback}) must be <=14 and < minMarket (${pheVal.minMarket})`);
  const smAndItemsList = vm.runInContext("ITEM_DATA.smAndItems", sandbox);
  for (const it of smAndItemsList) {
    if (!it || !it.id || !eh.isTradeable(it.id, {})) continue;
    const v = eh.getItemValuation(it.id);
    if (!shopCfg.BUYBACK_CONFIG.allowedRarities.includes(v.rarity)) continue;
    const bp = ts.getBuybackPrice(it.id);
    assert(bp > 0 && bp < v.minMarket, `Buyback price for ${it.id} (${bp}) must be strictly < minMarket (${v.minMarket})`);
  }

  // 4) Dược Phố không bán tan-phuong-*, giá trong biên, dailyCap chặn mua vượt mức
  const shopSt = vm.runInContext("createInitialState()", sandbox);
  shopSt.linhThach = 50000;
  const stock = ts.getApothecaryStock(shopSt);
  assert(stock.length >= 3, "Apothecary must have daily stock");
  for (const row of stock) {
    assert(!row.id.startsWith("tan-phuong-"), "Apothecary must NEVER sell tan-phuong-*");
    assert(row.price >= row.minMarket && row.price <= row.maxMarket, `Shop price for ${row.id} (${row.price}) must be within [${row.minMarket}..${row.maxMarket}]`);
  }
  const firstItem = stock[0];
  for (let i = 0; i < firstItem.dailyCap; i++) {
    assert.strictEqual(ts.buyApothecaryItem(shopSt, firstItem.id, () => {}).ok, true);
  }
  assert.strictEqual(ts.buyApothecaryItem(shopSt, firstItem.id, () => {}).ok, false, "dailyCap must block purchase beyond limit");

  // 5) townState sanitize sạch & KHÔNG lưu tọa độ NPC tuần tra vào save
  const dirty = sandbox.sanitizeTownState({ dayKey: "bad-date", buybackUsed: 999, npcCoords: { x: 1, y: 2 }, activeQuests: [{ id: "dq-1", progress: 5, targetCount: 2 }] });
  assert.strictEqual(dirty.dayKey, "");
  assert.strictEqual(dirty.buybackUsed, 200);
  assert.strictEqual(dirty.npcCoords, undefined, "Must NOT persist NPC patrol coordinates in townState");
});

// 16. Gói 4.2 (?v=9.14.0): portals[], Nhà Riêng & Hầm Rượu, Bách Nghệ bảo lưu Đan Đạo, Ủ Linh Tửu, activeDrinkBuff 0 Đan Độc & anti-flip
test("16. Gói 4.2 (?v=9.14.0): portals[], Nhà Riêng/Hầm Rượu, Bách Nghệ, Ủ Linh Tửu, 0 Đan Độc & anti-flip 10 món mới", () => {
  for (const rel of ["js/housing-config.js", "js/profession-config.js", "js/profession-system.js", "js/brewing-data.js", "js/brewing-system.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const td = sandbox.TOWN_DATA;
  const ps = sandbox.PROFESSION_SYSTEM;
  const bs = sandbox.BREWING_SYSTEM;
  const bd = sandbox.BREWING_DATA;
  const eh = sandbox.ECONOMY_HELPERS;

  // 1) Đủ 5 sub-zone, portals[] chuẩn hóa, nha-rieng-in & ham-ruou-in có isInterior:true + ảnh .webp tồn tại + 6 vò rượu
  assert.strictEqual(td.SUBZONE_IDS.length, 5, "Must define exactly 5 town sub-zones");
  const zHome = td.getSubZone("nha-rieng-in");
  const zCellar = td.getSubZone("ham-ruou-in");
  assert(zHome && zHome.isInterior === true && Array.isArray(zHome.portals) && zHome.portals.length >= 2);
  assert(zCellar && zCellar.isInterior === true && Array.isArray(zCellar.portals) && zCellar.portals.length >= 1);
  const vats = zCellar.entities.filter(e => e.kind === "brew_vat");
  assert.strictEqual(vats.length, 6, "ham-ruou-in must have exactly 6 brew_vat entities");

  // 2) Bách Nghệ bảo lưu Đan Đạo v9.12.1 + Bái sư Tửu Đạo (80 Hạ + 1 Thanh Tâm Thảo)
  const st = vm.runInContext("createInitialState()", sandbox);
  st.linhThach = 5000;
  st.realmIndex = 8; // Kim Đan floor 2
  st.inventory = ["herb-thanh-tam-thao", "tuu-khuc-co", "tuu-khuc-co", "herb-thanh-tam-thao", "phu-duoc-xich-duong-thao"];
  st.alchemyMeta = { xp: 120, level: 3, discoveredRecipes: {} };
  assert.strictEqual(ps.isUnlocked(st, "alchemy"), true, "Đan Đạo must remain unlocked when alchemyMeta has progress");
  assert.strictEqual(ps.isUnlocked(st, "brewing"), false, "Tửu Đạo starts locked before initiation");
  const initRes = ps.initiateBrewing(st, () => {});
  assert.strictEqual(initRes.ok, true, "Brewing initiation must succeed with 80 Hạ + 1 Thanh Tâm Thảo");
  assert.strictEqual(ps.isUnlocked(st, "brewing"), true);

  // 3) Khóa cổng Nhà Riêng -> Thuê phòng -> Ủ rượu theo Date.now() -> Hết hạn thuê vẫn cho vào rút vò nhưng chặn đặt mẻ mới
  const t0 = 1700000000000;
  assert.strictEqual(bs.canEnterHome(st, t0).ok, false, "Cannot enter home without rent or ownership");
  const rentRes = bs.rentRoom(st, 3, () => {}, t0);
  assert.strictEqual(rentRes.ok, true);
  assert.strictEqual(bs.canEnterHome(st, t0).ok, true);
  const startRes = bs.startBrew(st, 0, "brew-thanh-phong", { deepAging: false }, () => {}, t0);
  assert.strictEqual(startRes.ok, true, "Must start brew in slot 0");
  // Giả lập hết hạn thuê sau 4 ngày nhưng vò đang ủ -> vẫn cho vào khui (và ra Hủ Tửu Chua nếu quá hạn spoilAt)
  const tExpired = t0 + 4 * 24 * 3600 * 1000;
  assert.strictEqual(bs.canEnterHome(st, tExpired).ok, true, "Expired rent must still allow entering to collect active vats");
  const startBlocked = bs.startBrew(st, 1, "brew-thanh-phong", {}, () => {}, tExpired);
  assert.strictEqual(startBlocked.ok, false, "Expired rent must block starting new brew");
  const collectSpoiled = bs.collectBrew(st, 0, () => {}, tExpired);
  assert.strictEqual(collectSpoiled.ok, true);
  assert.strictEqual(collectSpoiled.spoiled, true, "Over-fermented vat must spoil into hu-tuu-chua");
  assert(st.inventory.includes("hu-tuu-chua"));

  // 4) Uống rượu: activeDrinkBuff ghi đè 1 khe, 0 pillToxicity, không chạm pillBatchMeta
  st.pillToxicity = 12;
  st.pillBatchMeta = { "dan-tuvi-pham": [{ grade: "Cực", purity: 1.1, toxMult: 0.6 }] };
  const item1 = bd.getItemById("thanh-phong-me-tuu");
  const item2 = bd.getItemById("xich-hoa-thiet-tuu");
  assert.strictEqual(bs.consumeDrink(item1, st, () => {}, t0).ok, true);
  assert.strictEqual(bs.getActiveDrinkBuff(st, t0 + 1000).id, "thanh-phong-me-tuu");
  assert.strictEqual(bs.consumeDrink(item2, st, () => {}, t0 + 2000).ok, true);
  assert.strictEqual(bs.getActiveDrinkBuff(st, t0 + 3000).id, "xich-hoa-thiet-tuu", "New drink must overwrite previous activeDrinkBuff");
  assert.strictEqual(st.pillToxicity, 12, "Drinking wine must NEVER increase pillToxicity");
  assert.strictEqual(st.pillBatchMeta["dan-tuvi-pham"].length, 1, "Drinking wine must NEVER touch pillBatchMeta");

  // 5) Đủ 10 món mới đăng ký vào ITEM_DATA + anti-flip buyback < minMarket
  assert.strictEqual(bd.items.length, 10, "Must define exactly 10 new brewing/tavern items");
  for (const it of bd.items) {
    const val = eh.getItemValuation(it.id);
    const bp = bs.getWineBuybackPrice(it.id);
    assert(val && val.minMarket > 0, `Missing valuation for ${it.id}`);
    assert(bp > 0 && bp < val.minMarket, `Wine buyback for ${it.id} (${bp}) must be strictly < minMarket (${val.minMarket})`);
  }
});

// 17. Gói 4.2.1 (?v=9.14.1): Trường Niên 1h..168h, worldDecay Dị Biến, Thúc Ủ dailyCap, batchKey, Đơn Khách Quý, Cooldown 24h & Nghề Khởi Đầu
test("17. Gói 4.2.1 (?v=9.14.1): Trường Niên, Dị Biến, Thúc Ủ, batchKey, Đơn Khách Quý, Cooldown 24h & Nghề Khởi Đầu", () => {
  const bd = sandbox.BREWING_DATA;
  const bs = sandbox.BREWING_SYSTEM;
  const ps = sandbox.PROFESSION_SYSTEM;
  const pc = sandbox.PROFESSION_CONFIG;
  const eh = sandbox.ECONOMY_HELPERS;

  // 1) Đủ pham + 8 đại bậc × 4 tiểu phẩm (1h..168h) & hệ số tuyến tính 1.00x -> 2.28x
  assert.strictEqual(bd.BREW_REALM_TIERS.length, 9, "Must have pham + 8 realm tiers");
  assert.strictEqual(bd.BREW_SUB_GRADES.length, 4, "Must have 4 sub-grades");
  assert.strictEqual(bd.getQualityMultipliers("pham", 0, false).buffMult, 1.0);
  assert.strictEqual(bd.getQualityMultipliers("tien", 3, false).buffMult, 2.28);
  assert.strictEqual(bd.getQualityMultipliers("tien", 3, false).drunkMult, 0.6);

  // 2) Trần mở khóa theo nhà / brewing.level / Chuyên Tinh + worldDecay gắn diBien mà không mất vò
  const st = vm.runInContext("createInitialState()", sandbox);
  const t0 = 1700000000000;
  st.linhThach = 20000;
  st.realmIndex = 12;
  st.professions = { learned: { alchemy: true, brewing: true }, primaryId: "alchemy", secondaryId: "brewing", specializedId: null, specializedChangedAt: 0, starterProfessionId: "", starterClaimed: false, maxSlots: 2 };
  st.brewState = { learned: true, level: 2, xp: 0, vatSlots: {}, discoveredBrews: {}, boostDailyUsed: 0, boostDayKey: "", vipOrderClaimedKey: "" };
  st.townState.housing = { ownedTier: 3, rentedTier: 0, rentedUntil: 0 };
  st.worldDecay = 70; // read-only high decay
  st.inventory = ["tuu-khuc-co", "herb-thanh-tam-thao", "tuu-khuc-co", "phu-duoc-xich-duong-thao"];
  // Chặn Đặt Mẻ khi thiếu Tửu Phương Xích Hỏa
  assert.strictEqual(bs.startBrew(st, 0, "brew-xich-hoa", { deepAging: true }, () => {}, t0).ok, false, "Must block brew-xich-hoa without scroll");
  assert.strictEqual(bs.startBrew(st, 0, "brew-thanh-phong", { deepAging: true }, () => {}, t0).ok, true);
  const slot0 = st.brewState.vatSlots["0"];
  const qAt30h = bs.evaluateVatQuality(st, slot0, slot0.readyAt + 30 * 3600000);
  assert.strictEqual(qAt30h.t, "dia", "At 30h with Tiểu Viện + Lv2 must reach Địa Tửu");
  assert.strictEqual(qAt30h.d, true, "High worldDecay at Địa Tửu in <Đại Trạch must trigger diBien without losing vat");
  assert(st.brewState.vatSlots["0"], "Vat must NOT be deleted on diBien");
  // Trần Tiểu Viện + Lv2 chặn ở Địa (không lên Huyền)
  const qAt60h = bs.evaluateVatQuality(st, slot0, slot0.readyAt + 60 * 3600000);
  assert.strictEqual(qAt60h.t, "dia", "Lv2 must cap at Địa Tửu");

  // 3) Thúc Ủ chặn vượt dailyCap (1/vò/ngày)
  assert.strictEqual(bs.boostVat(st, 0, "boost-lt", () => {}, slot0.readyAt + 2 * 3600000).ok, true);
  assert.strictEqual(bs.boostVat(st, 0, "boost-lt", () => {}, slot0.readyAt + 2 * 3600000).ok, false, "Must block 2nd boost on same vat same day");

  // 4) Khui vò chốt cứng brewBatchMeta (cap <= 20, không lên tuổi trong túi) + chọn rõ batchKey
  const col = bs.collectBrew(st, 0, () => {}, slot0.readyAt + 30 * 3600000);
  assert.strictEqual(col.ok, true);
  assert(st.brewBatchMeta["thanh-phong-me-tuu"].length >= 1);
  // Thêm 1 bình Phàm thường để có 2 nhóm batchKey khác nhau
  st.inventory.push("thanh-phong-me-tuu");
  const groups = bs.getBrewBatchGroups(st, "thanh-phong-me-tuu");
  assert(groups.length >= 2, "Must separate Phàm and Địa/Dị Biến into distinct batchKey groups");
  const diaBatchKey = groups.find(g => g.t === "dia").batchKey;
  const sellRes = bs.sellWineToTavern(st, "thanh-phong-me-tuu", { qty: 1, batchKey: diaBatchKey }, () => {});
  assert.strictEqual(sellRes.ok, true);
  assert(sellRes.price < eh.getItemValuation("thanh-phong-me-tuu").minMarket, "Normal buyback must stay < minMarket");

  // 5) Đơn Khách Quý dailyCap=1 & từ chối chai thiếu phẩm
  const vip = bs.getDailyVipOrder(st, t0);
  assert.strictEqual(bs.fulfillVipOrder(st, "pham|0|0", () => {}, t0).ok, false, "VIP order must reject below minTier");
  st.inventory.push(vip.itemId);
  bs.pushBrewBatchMeta(st, vip.itemId, { t: vip.minTierId, p: 0, d: false, ageH: 24 });
  const vipOk = bs.fulfillVipOrder(st, vip.minTierId + "|0|0", () => {}, t0);
  assert.strictEqual(vipOk.ok, true, "VIP order must accept matching batchKey >= minTier");
  assert.strictEqual(bs.fulfillVipOrder(st, vip.minTierId + "|0|0", () => {}, t0).ok, false, "VIP order must enforce dailyCap=1");

  // 6) Cooldown đổi Chuyên Tinh 24h
  assert.strictEqual(ps.setSpecialized(st, "brewing", () => {}, t0).ok, true);
  assert.strictEqual(ps.setSpecialized(st, "alchemy", () => {}, t0 + 3600000).ok, false, "Must enforce 24h cooldown on switching specialization");
  assert.strictEqual(ps.setSpecialized(st, "alchemy", () => {}, t0 + 25 * 3600000).ok, true, "Must allow switching specialization after 24h");

  // 7) Chọn Nghề Khởi Đầu: idempotent, khóa forging/talisman, tặng 3 ngày Phòng Thuê cho Tửu Đạo, gói giá trị thấp, giữ maxSlots=2
  const stNew = vm.runInContext("createInitialState()", sandbox);
  assert.strictEqual(ps.applyStarterProfession(stNew, "forging", () => {}, t0).ok, false, "Must block forging starter");
  assert.strictEqual(ps.applyStarterProfession(stNew, "talisman", () => {}, t0).ok, false, "Must block talisman starter");
  const stRes = ps.applyStarterProfession(stNew, "brewing", () => {}, t0);
  assert.strictEqual(stRes.ok, true);
  assert.strictEqual(stRes.grantedRent, true, "Must grant 3-day free rent to brewing starter without house");
  assert.strictEqual(stNew.professions.maxSlots, 2, "Must keep maxSlots = 2");
  assert.strictEqual(ps.getOriginLabel(stNew), "Tửu Đồ");
  assert.strictEqual(ps.applyStarterProfession(stNew, "alchemy", () => {}, t0).ok, false, "applyStarterProfession must be idempotent (1 time only)");
  for (const pDef of pc.PROFESSIONS) {
    for (const kitId of (pDef.starterKit && pDef.starterKit.items) || []) {
      assert(!kitId.startsWith("tan-phuong-") && !kitId.startsWith("tuu-phuong-"), "Starter kit must NEVER grant scroll items");
    }
  }
});

test("16) Khu Sau Trấn: Bảng Cáo Thị tới được, Ngõ Tư Gia có thông báo, NPC tuần tra bắt click được", () => {
  for (const rel of ["js/town-data.js", "js/pixel-map-engine.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const td = sandbox.TOWN_DATA;
  const eng = sandbox.PIXEL_MAP_ENGINE;
  const HIT = eng.HITBOX;
  // BFS (bước 8px) từ spawn: có tới được vùng kích hoạt (bán kính entity) hay không
  function reachable(zoneId, ent) {
    const z = td.getSubZone(zoneId);
    const W = z.worldSize.w, H = z.worldSize.h, STEP = 8;
    const sx = Math.round(z.spawn.nx * W - (HIT.ox + HIT.w * 0.5));
    const sy = Math.round(z.spawn.ny * H - (HIT.oy + HIT.h * 0.5));
    const lim = ent.radius * Math.min(W, H);
    const cx = ent.nx * W, cy = ent.ny * H;
    const seen = new Set([sx + "," + sy]);
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (Math.hypot(x + 16 - cx, y + 16 - cy) <= lim) return true;
      for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
        const nx = x + dx, ny = y + dy, k = nx + "," + ny;
        if (seen.has(k) || !eng.canOccupy(z, nx, ny)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return false;
  }
  // Lỗi 1: Bảng Cáo Thị
  const tl = td.getSubZone("tuu-lau-in");
  const board = tl.entities.find((e) => e.npcId === "bang-cao-thi");
  assert(board, "Bảng Cáo Thị must exist in tuu-lau-in");
  assert(board.radius * Math.min(tl.worldSize.w, tl.worldSize.h) >= 28, "Bảng Cáo Thị hitbox must be >= 28 world px");
  assert(!eng.pointInPoly(board.nx, board.ny, tl.colliders[0].pts) && !tl.colliders.some((c) => eng.pointInPoly(board.nx, board.ny, c.pts)), "Bảng Cáo Thị centre must not sit inside a collider");
  assert.strictEqual(reachable("tuu-lau-in", board), true, "Bảng Cáo Thị must be reachable from spawn");
  assert(td.COUNTER_NPC_DEFS["bang-cao-thi"], "Bảng Cáo Thị must have a dialog def");
  // Lỗi 2: Ngõ Tư Gia
  const ht = td.getSubZone("hau-tran");
  const gate = ht.entities.find((e) => e.id === "portal_nha_rieng");
  assert(gate && gate.kind === "town_portal" && gate.targetSubZoneId === "nha-rieng-in", "portal_nha_rieng must target nha-rieng-in");
  assert(!ht.entities.some((e) => e.kind === "town_sign" && Math.hypot(e.nx - gate.nx, e.ny - gate.ny) < 0.12), "No legacy station near Ngõ Tư Gia");
  assert.strictEqual(reachable("hau-tran", gate), true, "Ngõ Tư Gia portal must be reachable from spawn");
  const engSrc = fs.readFileSync(path.join(ROOT, "js/pixel-map-engine.js"), "utf8");
  const rdrSrc = fs.readFileSync(path.join(ROOT, "js/pixel-map-renderer.js"), "utf8");
  assert(engSrc.includes("Chưa thuê/mua nhà") && engSrc.includes("showTownNotice"), "Locked home portal must show a visible notice");
  assert(rdrSrc.includes("function showTownNotice") && rdrSrc.includes("data-town-notice-go"), "Renderer must provide notice with quick-travel button");
  // Lỗi 3: NPC tuần tra
  assert.strictEqual(td.NPC_DEFS.length, 3, "Must keep 3 patrol NPCs");
  const portalsHt = td.getSubZone("hau-tran").entities.filter((e) => e.kind === "town_portal");
  for (const def of td.NPC_DEFS) {
    assert(Array.isArray(def.greetings) && def.greetings.length > 0, `${def.id} must have dialog lines`);
    for (const wp of def.waypoints) {
      assert(!ht.colliders.some((c) => eng.pointInPoly(wp.nx, wp.ny, c.pts)), `${def.id} waypoint inside collider`);
      for (const pt of portalsHt) {
        assert(Math.hypot((wp.nx - pt.nx) * 1600, (wp.ny - pt.ny) * 900) > pt.radius * 900, `${def.id} waypoint overlaps portal ${pt.id}`);
      }
    }
  }
  assert.strictEqual(typeof eng.getEntityPriorityBias, "function");
  assert(eng.getEntityPriorityBias({ kind: "town_patrol_npc" }) > eng.getEntityPriorityBias({ kind: "town_portal" }), "Patrol NPC must outrank portal when hit areas overlap");
  const uiSrc = fs.readFileSync(path.join(ROOT, "js/town-ui.js"), "utf8");
  assert(uiSrc.includes("town_patrol_npc"), "town-ui must render patrol NPC dialog");
});

// 19. Gói 4.2b (?v=9.15.0): Bàn thao tác tay craft-stage + Adapter Ủ Rượu + Quen Tay + Clamp + Miễn hu-tuu-chua + Save cũ
test("19. Gói 4.2b (?v=9.15.0): craft-config, adapter brew, tương thích startBrew, miễn hu-tuu-chua, kẹp trần, Quen Tay 3/3, save cũ & hủy không mất đồ", () => {
  for (const rel of ["js/craft-config.js", "js/craft-stage.js", "js/craft-brew-adapter.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), sandbox, { filename: rel });
  }
  const cc = sandbox.CRAFT_CONFIG;
  const cs = sandbox.CRAFT_STAGE;
  const cba = sandbox.CRAFT_BREW_ADAPTER;
  const bs = sandbox.BREWING_SYSTEM;

  // 1) Kiểm craft-config & đăng ký adapter "brew"
  assert(cc && cc.BREW && cc.BREW.STIR_BEATS === 3, "CRAFT_CONFIG.BREW.STIR_BEATS must be 3");
  assert.strictEqual(cc.BREW.MASTERY_PERFECT_THRESHOLD, 3, "MASTERY_PERFECT_THRESHOLD must be 3");
  assert.strictEqual(cc.resolveQualityTier(40).id, "normal");
  assert.strictEqual(cc.resolveQualityTier(70).id, "good");
  assert.strictEqual(cc.resolveQualityTier(92).id, "perfect");
  assert.strictEqual(cc.getQualityTierById("good").bonusAgeMs, 15 * 60 * 1000);
  assert.strictEqual(cc.getQualityTierById("perfect").bonusAgeMs, 30 * 60 * 1000);
  assert.strictEqual(cc.getQualityTierById("perfect").diBienResist, 0.30);
  assert(cs.getCraftAdapter("brew"), "Adapter 'brew' must be registered in CRAFT_STAGE");
  assert(cba && typeof cba.evaluateCraftResult === "function");

  // 2) Tương thích ngược startBrew không truyền craftResult
  const st = vm.runInContext("createInitialState()", sandbox);
  const t0 = 1700000000000;
  st.professions = { learned: { alchemy: true, brewing: true }, primaryId: "alchemy", secondaryId: "brewing", specializedId: "brewing", specializedChangedAt: 0, starterProfessionId: "", starterClaimed: false, maxSlots: 2 };
  st.brewState = { learned: true, level: 5, xp: 0, vatSlots: {}, discoveredBrews: {}, masteryByRecipe: {}, boostDailyUsed: 0, boostDayKey: "", vipOrderClaimedKey: "" };
  st.townState.housing = { ownedTier: 3, rentedTier: 0, rentedUntil: 0 };
  st.inventory = [
    "tuu-khuc-co", "herb-thanh-tam-thao",
    "tuu-khuc-co", "herb-thanh-tam-thao",
    "tuu-khuc-co", "herb-thanh-tam-thao",
    "tuu-khuc-co", "herb-thanh-tam-thao",
    "tuu-khuc-co", "herb-thanh-tam-thao"
  ];
  const legacyRes = bs.startBrew(st, 0, "brew-thanh-phong", { deepAging: true }, () => {}, t0);
  assert.strictEqual(legacyRes.ok, true, "Legacy startBrew without craftResult must succeed");
  assert.strictEqual(legacyRes.slot.craftQuality, null);
  assert.strictEqual(legacyRes.slot.craftScore, 0);
  assert.strictEqual(legacyRes.slot.craftDiBienResist, 0);
  assert.strictEqual(legacyRes.slot.bonusAgeMs, 0);

  // 3) Chặn hu-tuu-chua nhận bonus Trường Niên & kẹp trần bonusAgeMs / diBienResist
  const exemptNorm = bs.normalizeCraftResult({ tier: "perfect", score: 100, bonusAgeMs: 99999999, diBienResist: 0.99 }, { id: "hu-tuu-chua", outputId: "hu-tuu-chua" });
  assert.strictEqual(exemptNorm.bonusAgeMs, 0, "hu-tuu-chua must receive 0 bonusAgeMs");
  assert.strictEqual(exemptNorm.diBienResist, 0, "hu-tuu-chua must receive 0 diBienResist");
  const evalExempt = bs.evaluateVatQuality(st, { recipeId: "hu-tuu-chua", readyAt: t0, bonusAgeMs: 30 * 60 * 1000 }, t0 + 10 * 3600000);
  assert.strictEqual(evalExempt.t, "pham", "hu-tuu-chua must stay pham and never gain Truong Nien");

  const clampedNorm = bs.normalizeCraftResult({ tier: "perfect", score: 150, bonusAgeMs: 999 * 60 * 1000, diBienResist: 0.95 }, { id: "brew-thanh-phong", outputId: "thanh-phong-me-tuu" });
  assert.strictEqual(clampedNorm.bonusAgeMs, 30 * 60 * 1000, "bonusAgeMs must clamp at 30m");
  assert.strictEqual(clampedNorm.diBienResist, 0.30, "diBienResist must clamp at 0.30");
  assert.strictEqual(bs.computeEffectiveDiBienChance(1.0, 0.30), 0.7, "30% diBienResist must reduce 1.0 -> 0.70");
  assert.strictEqual(bs.computeEffectiveDiBienChance(0.5, 0.30), 0.35, "30% diBienResist must reduce 0.50 -> 0.35");

  // 4) Hủy giữa chừng không trừ nguyên liệu
  const invBeforeCancel = st.inventory.slice();
  const preChk = bs.validateStartBrew(st, 1, "brew-thanh-phong", t0);
  assert.strictEqual(preChk.ok, true, "validateStartBrew must pass without deducting");
  assert.deepStrictEqual(st.inventory, invBeforeCancel, "Cancelling before confirm must NEVER deduct inventory");
  assert(!st.brewState.vatSlots["1"], "Cancelling must NEVER create a vatSlot");

  // 5) Mở khóa Quen Tay tại 3 lần Hoàn Hảo & Ủ Nhanh Thuần Thục (+15m, 0.15 resist)
  assert.strictEqual(bs.startBrew(st, 1, "brew-thanh-phong", { mode: "quick_mastery" }, () => {}, t0).ok, false, "quick_mastery must be blocked before 3 Perfect");
  const perfectCraft = cba.evaluateCraftResult(60, 1.0, { id: "brew-thanh-phong", outputId: "thanh-phong-me-tuu" });
  assert.strictEqual(perfectCraft.tier, "perfect");
  for (let i = 1; i <= 3; i++) {
    const r = bs.startBrew(st, i, "brew-thanh-phong", { deepAging: true }, () => {}, t0, perfectCraft);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.slot.craftQuality, "perfect");
    assert.strictEqual(r.slot.bonusAgeMs, 30 * 60 * 1000);
    assert.strictEqual(r.slot.craftDiBienResist, 0.30);
  }
  assert.strictEqual(bs.getRecipeMastery(st, "brew-thanh-phong"), 3, "Mastery must reach 3 after 3 Perfect manual brews");
  assert.strictEqual(bs.canQuickMasteryBrew(st, "brew-thanh-phong"), true);

  // Giải phóng vò #1 để test Ủ Nhanh Thuần Thục
  delete st.brewState.vatSlots["1"];
  const qmRes = bs.startBrew(st, 1, "brew-thanh-phong", { deepAging: true, mode: "quick_mastery" }, () => {}, t0);
  assert.strictEqual(qmRes.ok, true, "quick_mastery must succeed at mastery >= 3");
  assert.strictEqual(qmRes.slot.craftQuality, "good");
  assert.strictEqual(qmRes.slot.bonusAgeMs, 15 * 60 * 1000);
  assert.strictEqual(qmRes.slot.craftDiBienResist, 0.15);

  // 6) Fallback save cũ thiếu masteryByRecipe / craftQuality / craftScore / craftDiBienResist
  const oldSaveSanitized = sandbox.sanitizeBrewState({
    learned: true,
    level: 2,
    xp: 10,
    vatSlots: { "0": { recipeId: "brew-thanh-phong", startedAt: t0, readyAt: t0 + 900000, spoilAt: 0, deepAging: true } },
    discoveredBrews: {}
  });
  assert.strictEqual(JSON.stringify(oldSaveSanitized.masteryByRecipe), "{}", "Old save missing masteryByRecipe must fallback to {}");
  assert.strictEqual(oldSaveSanitized.vatSlots["0"].craftQuality, null);
  assert.strictEqual(oldSaveSanitized.vatSlots["0"].craftScore, 0);
  assert.strictEqual(oldSaveSanitized.vatSlots["0"].craftDiBienResist, 0);
});

test("20. Tab Hồ Sơ (?v=9.15.1): save cũ thiếu trường không crash, nút Đột Phá mờ/sáng kèm lý do, cộng điểm trừ đúng freeAttrPoints & tăng chỉ số", () => {
  if (!sandbox.HUD2D_UI) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, "js/hud-2d-ui.js"), "utf8"), ctx, { filename: "js/hud-2d-ui.js" });
  }
  if (!sandbox.HUD2D_CONTROLLER) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, "js/hud-2d-controller.js"), "utf8"), ctx, { filename: "js/hud-2d-controller.js" });
  }
  const ctrl = sandbox.HUD2D_CONTROLLER;
  assert(ctrl && typeof ctrl.buildHubMeta === "function", "HUD2D_CONTROLLER.buildHubMeta must exist");

  // 1) Save cũ tối giản thiếu nhiều trường phụ -> không crash
  const legacySave = { branchId: "luyen-khi", realmIndex: 0, xp: 10, hp: 80, maxHp: 100 };
  const legacyMeta = ctrl.buildHubMeta(legacySave);
  assert(legacyMeta && legacyMeta.breakthrough, "buildHubMeta must return breakthrough info on legacy save");
  assert.strictEqual(legacyMeta.breakthrough.canBreak, false, "Legacy save with low xp cannot break through");
  assert(legacyMeta.breakthrough.reason && legacyMeta.breakthrough.reason.length > 0, "Locked breakthrough must include reason");
  assert.strictEqual(legacyMeta.freeAttrPoints, 0);
  assert(Array.isArray(legacyMeta.allocAttrs) && legacyMeta.allocAttrs.length === 8, "Must expose 8 allocatable attrs");

  // 2) Đột phá: thiếu điều kiện -> mờ + lý do; đủ Tâm Pháp + Tu Vi -> sáng
  const st = vm.runInContext(`
    gameState = createInitialState();
    gameState.initialized = true;
    gameState.started = true;
    gameState.branchId = "luyen-khi";
    gameState.realmIndex = 0;
    gameState.xp = 5;
    gameState.freeAttrPoints = 7;
    gameState;
  `, ctx);
  const lockedMeta = ctrl.buildHubMeta(st);
  assert.strictEqual(lockedMeta.breakthrough.canBreak, false, "Insufficient XP/mind-method must keep breakthrough locked");
  assert(lockedMeta.breakthrough.reason.length > 0, "Locked state must provide clear reason");
  assert.strictEqual(lockedMeta.hasBadge, true, "Profile badge must be active when freeAttrPoints > 0");

  // Cấp đủ Tâm Pháp bậc 1 Viên Mãn (80%+) và đủ Tu Vi
  const readyMeta = vm.runInContext(`
    const cat = MIND_METHODS_CATALOG;
    const firstLk = cat.list.find((m) => m.branch === "luyen-khi" && m.gradeRank >= 1);
    if (!gameState.mindMethods.includes(firstLk.id)) gameState.mindMethods.push(firstLk.id);
    gameState.mindMethodMastery[firstLk.id] = firstLk.cap;
    gameState.xp = Math.max(999, Number(getCurrentRealm().xpReq || 50) + 10);
    HUD2D_CONTROLLER.buildHubMeta(gameState);
  `, ctx);
  assert.strictEqual(readyMeta.breakthrough.canBreak, true, "Met Mind Method gate + XP must unlock breakthrough");

  // 3) Cộng điểm (+1 và +5) trừ đúng freeAttrPoints & tăng đúng chỉ số + chỉ số dẫn xuất
  const beforeSucManh = Number(st.attrs.sucManh);
  const beforeAtk = vm.runInContext("computeBasicAttackPower(gameState)", ctx);
  const spent1 = ctrl.onProfileAddAttr("sucManh", 1);
  assert.strictEqual(spent1, 1, "+1 must spend 1 freeAttrPoint");
  assert.strictEqual(st.freeAttrPoints, 6, "freeAttrPoints must decrement 7 -> 6");
  assert(Number(st.attrs.sucManh) > beforeSucManh, "sucManh must increase after +1");

  const spent5 = ctrl.onProfileAddAttr("sucManh", 5);
  assert.strictEqual(spent5, 5, "+5 must spend 5 freeAttrPoints");
  assert.strictEqual(st.freeAttrPoints, 1, "freeAttrPoints must decrement 6 -> 1");
  const afterAtk = vm.runInContext("computeBasicAttackPower(gameState)", ctx);
  assert(afterAtk > beforeAtk, `Derived ATK must increase after allocating sucManh (${beforeAtk} -> ${afterAtk})`);
});

test("21. Chuyển động mượt (?v=9.15.2): axis-separated slide, kẹp dt<=0.05s, ổn định hướng mặt & BETA_SAVE_EPOCH=2 + reset revision khi DB rỗng", () => {
  const eng = sandbox.PIXEL_MAP_ENGINE;
  assert(eng && eng.MOVE_CONFIG && eng.MOVE_CONFIG.MAX_DT === 0.05, "MOVE_CONFIG.MAX_DT must be 0.05");

  // 1) Axis-separated slide: collider chặn trục X nhưng mở trục Y -> trượt êm dọc cạnh, không xuyên tường
  const wallZone = {
    id: "test-slide-zone",
    isLayered: true,
    worldSize: { w: 400, h: 400 },
    spawn: { nx: 0.25, ny: 0.5, facing: "right" },
    colliders: [{ id: "wall-r", pts: [[0.5, 0.0], [0.65, 0.0], [0.65, 1.0], [0.5, 1.0]] }],
    entities: []
  };
  const pSlide = { zoneId: wallZone.id, x: 174, y: 180, facing: "right" };
  assert.strictEqual(eng.canOccupy(wallZone, pSlide.x, pSlide.y), true, "Start pos must be valid");
  const slideRes = eng.moveWithSlide(wallZone, pSlide, 30, 14);
  assert.strictEqual(eng.canOccupy(wallZone, pSlide.x, pSlide.y), true, "Slide must NEVER tunnel into collider");
  assert.strictEqual(slideRes.blockedX, true, "X axis must detect wall collision");
  assert(slideRes.dy > 10, `Y axis must slide freely along wall (got dy=${slideRes.dy})`);
  assert(pSlide.x + eng.HITBOX.ox + eng.HITBOX.w * 0.5 + 8 <= 200.5, "Must not penetrate wall X boundary");

  // 2) Kẹp dt <= 0.05s khi spike lớn (dt = 2.5s) & ổn định hướng mặt gần trục dọc
  const spikeSt = vm.runInContext("createInitialState()", ctx);
  spikeSt.started = true;
  spikeSt.hp = 100;
  const rtSpike = { zone: wallZone, pos: { zoneId: wallZone.id, x: 80, y: 180, facing: "up" }, velX: 0, velY: 0, speedRatio: 0, trail: [] };
  const startX = rtSpike.pos.x;
  eng.step(rtSpike, spikeSt, 2.5, { dx: 1, dy: 0 }, () => {});
  const movedX = rtSpike.pos.x - startX;
  assert(movedX > 0 && movedX <= eng.MOVE_CONFIG.LAYERED_SPEED * 0.05 + 0.5, `Spike dt=2.5s must clamp to dt<=0.05s (movedX=${movedX})`);

  const facePos = { facing: "up" };
  eng.updateFacingStable(facePos, 25, -180);
  assert.strictEqual(facePos.facing, "up", "Small horizontal wobble near vertical must not flip facing left/right");

  // 3) BETA_SAVE_EPOCH = 2: dọn save cũ (thiếu saveEpoch hoặc saveEpoch < 2), giữ sb-*, reset revision = 0 & khởi tạo sạch khi DB rỗng
  assert.strictEqual(vm.runInContext("BETA_SAVE_EPOCH", ctx), 2, "BETA_SAVE_EPOCH must equal 2");
  const stMock = makeMockStorage();
  const curEpochStr = vm.runInContext("SAVE_EPOCH", ctx);
  stMock.setItem("sb-test-auth-token", JSON.stringify({ access_token: "keep-auth" }));
  stMock.setItem("hvtd_save_epoch", curEpochStr);
  stMock.setItem("hvtd_beta_save_epoch", "1");
  stMock.setItem("tu_tien_hu_vong_save_v1", JSON.stringify({ started: true, realmIndex: 12, save_epoch: curEpochStr, saveEpoch: 1, cloudMeta: { revision: 9, userId: "u-1" } }));
  stMock.setItem("tu_tien_hu_vong_world_v1", JSON.stringify({ decay: 55 }));
  const envBeta = createBrowserSandbox(stMock);
  assert.strictEqual(stMock.getItem("sb-test-auth-token"), JSON.stringify({ access_token: "keep-auth" }), "Must preserve Supabase sb-* token");
  assert.strictEqual(stMock.getItem("tu_tien_hu_vong_save_v1"), null, "Old beta save must be wiped on boot");
  assert.strictEqual(stMock.getItem("tu_tien_hu_vong_world_v1"), null, "Old world decay cache must be wiped on boot");
  assert.strictEqual(stMock.getItem("hvtd_beta_save_epoch"), "2", "hvtd_beta_save_epoch must update to 2");
  assert(vm.runInContext("consumeBetaSaveResetNotice()", envBeta.ctx).length > 0, "Must queue 1 short toast notice when old save was wiped");

  // Save cũ chèn lại với saveEpoch thiếu -> loadGameState tự dọn & dựng state mới với revision = 0
  stMock.setItem("tu_tien_hu_vong_save_v1", JSON.stringify({ started: true, realmIndex: 8, save_epoch: curEpochStr, cloudMeta: { revision: 5 } }));
  const reloaded = vm.runInContext("loadGameState()", envBeta.ctx);
  assert.strictEqual(reloaded.started, false, "Outdated save without saveEpoch must reset to fresh initial state");
  assert.strictEqual(reloaded.saveEpoch, 2, "Fresh state must stamp saveEpoch = 2");
  assert.strictEqual(reloaded.cloudMeta.revision, 0, "Fresh state must reset cloudMeta.revision = 0");

  // 4) Cloud guard & reset revision = 0 khi DB rỗng / save cũ
  const cs = envBeta.ctx.CLOUD_SERVICE || vm.runInContext("CLOUD_SERVICE", envBeta.ctx);
  cs._session = { user: { id: "u-beta-1", email: "tester@example.com" } };
  cs._profile = { dao_hao: "Tester", is_banned: false };
  cs._serverRevision = 7;
  vm.runInContext(`
    gameState = createInitialState();
    gameState.started = true;
    gameState.realmIndex = 5;
    gameState.saveEpoch = 1;
    gameState.cloudMeta = { revision: 7, userId: "u-beta-1", daoHao: "Tester", lastSyncAt: 1000 };
  `, envBeta.ctx);
  const ovChk = cs.validateLocalOverwriteAllowed(vm.runInContext("gameState", envBeta.ctx), null, 0);
  assert.strictEqual(ovChk.ok, false, "Outdated saveEpoch=1 must be blocked from overwriting empty DB");
  assert.strictEqual(ovChk.code, "EPOCH_MISMATCH");
  cs._handleBlockedLocalOverwrite("Beta reset", null, false);
  assert.strictEqual(cs._serverRevision, 0, "_serverRevision must reset to 0 on empty DB reset");
  assert.strictEqual(vm.runInContext("gameState.started", envBeta.ctx), false, "gameState must reset to fresh initial state");
  assert.strictEqual(vm.runInContext("gameState.cloudMeta.revision", envBeta.ctx), 0, "gameState.cloudMeta.revision must reset to 0");
  assert.strictEqual(vm.runInContext("gameState.saveEpoch", envBeta.ctx), 2, "gameState.saveEpoch must be 2");
  assert.strictEqual(stMock.getItem("sb-test-auth-token"), JSON.stringify({ access_token: "keep-auth" }), "Cloud wipe must preserve sb-* token");
  const payload = cs.buildSyncPayload(vm.runInContext("gameState", envBeta.ctx));
  assert.strictEqual(payload.save_epoch, curEpochStr, "buildSyncPayload must keep string save_epoch for SQL sync_player_save");
  assert.strictEqual(payload.betaSaveEpoch, 2, "buildSyncPayload must stamp betaSaveEpoch = 2");
  assert.strictEqual(payload.saveEpoch, undefined, "buildSyncPayload must NOT send numeric saveEpoch (would shadow save_epoch in SQL COALESCE)");
});

async function runAsyncTests() {
  async function asyncTest(name, fn) {
    try {
      await fn();
      passed++;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      failed++;
      console.error(`  [FAIL] ${name}\n         ${err && err.stack ? err.stack.split("\n").slice(0, 4).join("\n         ") : err}`);
    }
  }

  await asyncTest("22. Hotfix (?v=9.15.3): DB rỗng + Nhập Đạo (saveEpoch=2) + hydrateAccount chạy muộn không bị văng/reload; save cũ epoch=1 vẫn bị reset", async () => {
    const stMock = makeMockStorage();
    const curEpochStr = vm.runInContext("SAVE_EPOCH", ctx);
    stMock.setItem("sb-test-auth-token", JSON.stringify({ access_token: "keep-auth-22" }));
    const env = createBrowserSandbox(stMock);
    const cs = env.ctx.CLOUD_SERVICE || vm.runInContext("CLOUD_SERVICE", env.ctx);

    let reloadCalled = false;
    env.ctx.window.location = { reload: () => { reloadCalled = true; } };

    const rpcPayloads = [];
    const mockClient = {
      from(tbl) {
        const q = {
          select: () => q,
          eq: () => q,
          order: () => q,
          limit: () => q,
          maybeSingle: async () => {
            if (tbl === "profiles") return { data: { dao_hao: "Fear", is_banned: false }, error: null };
            if (tbl === "player_saves") return { data: null, error: null };
            return { data: null, error: null };
          },
          then: (resolve) => resolve({ data: [], error: null })
        };
        return q;
      },
      async rpc(name, args) {
        if (name === "sync_player_save") {
          const d = (args && args.p_save_data) || {};
          rpcPayloads.push(d);
          // Mô phỏng chính xác COALESCE(p_save_data->>'saveEpoch', p_save_data->>'save_epoch') trong SQL live
          const clientEpoch = String(
            d.saveEpoch !== undefined && d.saveEpoch !== null && String(d.saveEpoch).trim() !== ""
              ? d.saveEpoch
              : (d.save_epoch || "")
          ).trim();
          if (clientEpoch !== curEpochStr) {
            return { data: { status: "EPOCH_MISMATCH", required_save_epoch: curEpochStr }, error: null };
          }
          return { data: { status: "OK", revision: (args.p_expected_revision || 0) + 1, synced_at: new Date().toISOString() }, error: null };
        }
        return { data: [], error: null };
      }
    };

    cs._client = mockClient;
    cs._session = { user: { id: "u-fear-22", email: "fear@test.local" } };

    // A) Người chơi bấm Nhập Đạo trước khi hydrateAccount trả về (!cloudSave)
    vm.runInContext('startGame("Fear")', env.ctx);
    assert.strictEqual(vm.runInContext("gameState.started", env.ctx), true, "startGame must set started=true");
    assert.strictEqual(vm.runInContext("gameState.saveEpoch", env.ctx), 2, "startGame must stamp saveEpoch=2");
    assert.strictEqual(vm.runInContext("gameState.cloudMeta.revision", env.ctx), 0, "startGame must reset cloudMeta.revision=0");
    assert.strictEqual(stMock.getItem("hvtd_beta_save_epoch"), "2", "startGame must write hvtd_beta_save_epoch=2");

    // Mô phỏng hydrateAccount chạy muộn / chạy lại sau khi đã Nhập Đạo
    await cs.hydrateAccount();
    assert.strictEqual(vm.runInContext("gameState.started", env.ctx), true, "Late hydrateAccount with !cloudSave must NOT wipe/kick fresh v2 character");
    assert.strictEqual(vm.runInContext("gameState.saveEpoch", env.ctx), 2, "saveEpoch must remain 2");
    assert.strictEqual(reloadCalled, false, "Must NOT trigger location.reload()");
    assert(rpcPayloads.length >= 1, "Initial sync_player_save must have been called");
    assert.strictEqual(rpcPayloads[0].saveEpoch, undefined, "Cloud payload must NOT include numeric saveEpoch");
    assert.strictEqual(rpcPayloads[0].save_epoch, curEpochStr, "Cloud payload must include valid SAVE_EPOCH");
    assert.strictEqual(rpcPayloads[0].betaSaveEpoch, 2, "Cloud payload must include betaSaveEpoch=2");
    assert.strictEqual(cs._serverRevision, 1, "Cloud sync must succeed and bump revision to 1");

    // B) Save cũ epoch=1 khi DB rỗng vẫn phải bị reset sạch, giữ sb-*
    cs._hydratedUid = null;
    cs._serverRevision = 0;
    vm.runInContext(`
      gameState = createInitialState();
      gameState.started = true;
      gameState.saveEpoch = 1;
      gameState.realmIndex = 4;
      gameState.cloudMeta = { revision: 3, userId: "u-fear-22", daoHao: "Fear", lastSyncAt: 100 };
    `, env.ctx);
    await cs.hydrateAccount();
    assert.strictEqual(vm.runInContext("gameState.started", env.ctx), false, "Legacy epoch=1 save must still be reset when DB is empty");
    assert.strictEqual(vm.runInContext("gameState.saveEpoch", env.ctx), 2, "Reset state must stamp saveEpoch=2");
    assert.strictEqual(vm.runInContext("gameState.cloudMeta.revision", env.ctx), 0, "Reset state must reset revision=0");
    assert.strictEqual(stMock.getItem("sb-test-auth-token"), JSON.stringify({ access_token: "keep-auth-22" }), "Must preserve sb-* auth token");
  });

  console.log(`\nKết quả: ${passed} PASS / ${failed} FAIL`);
  process.exit(failed > 0 ? 1 : 0);
}

runAsyncTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
