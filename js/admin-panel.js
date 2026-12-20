/* ==========================================================================
   Hư Võng Tiên Đạo — Temporary Admin Test Panel (Xóa file này khi ra Beta)
   Kiến trúc 3 lớp độc lập: Config / Runtime State / Logic / UI
   Không thêm biến rác vào gameState, không sửa js/engine.js.
   ========================================================================== */
(function () {
  "use strict";

  // =========================================================================
  // 1. CONFIG (DATA-DRIVEN)
  // =========================================================================
  const ADMIN_CONFIG = {
    snapshotKey: "tu_tien_hu_vong_admin_snapshot_v1",
    tabs: [
      { id: "player", label: "Nhân Vật" },
      { id: "items", label: "Kho Đồ" },
      { id: "world", label: "Ải & Thế Giới" },
      { id: "fx", label: "Cutscene / FX" },
      { id: "save", label: "Save & Debug" }
    ],
    kimDanGrades: [
      { id: "", label: "Chưa kết đan (null)" },
      { id: "default", label: "Kim Đan Chuẩn" },
      { id: "nhan-dao", label: "Nhân Đạo Kim Đan" },
      { id: "dia-dao", label: "Địa Đạo Kim Đan" },
      { id: "thien-dao", label: "Thiên Đạo Kim Đan" },
      { id: "quy-di", label: "Quỷ Dị Kim Đan" },
      { id: "me-vong", label: "Mê Võng Kim Đan" }
    ],
    fxScenes: [
      { id: "luyen-khi", label: "Luyện Khí v7 (Thông Huyệt)", branch: "luyen-khi", floor: 2 },
      { id: "truc-co", label: "Trúc Cơ v7 (Ngưng Dịch Đúc Đài)", branch: "luyen-khi", floor: 3 },
      { id: "kd-default", label: "Kim Đan v7 • Chuẩn", branch: "luyen-khi", floor: 4, danGrade: "default" },
      { id: "kd-nhan", label: "Kim Đan v7 • Nhân Đạo", branch: "luyen-khi", floor: 4, danGrade: "nhan-dao" },
      { id: "kd-dia", label: "Kim Đan v7 • Địa Đạo", branch: "luyen-khi", floor: 4, danGrade: "dia-dao" },
      { id: "kd-thien", label: "Kim Đan v7 • Thiên Đạo", branch: "luyen-khi", floor: 4, danGrade: "thien-dao" },
      { id: "kd-quy", label: "Kim Đan v7 • Quỷ Dị", branch: "luyen-khi", floor: 4, danGrade: "quy-di" },
      { id: "kd-me-vong", label: "Kim Đan v7 • Mê Võng", branch: "luyen-khi", floor: 4, danGrade: "me-vong" },
      { id: "dao-quy", label: "Đạo Quỷ Dị Tiên", branch: "luyen-khi", floor: 7, daoQuy: true },
      { id: "quy-tu", label: "Quỷ Tu", branch: "quy-tu", floor: 3 },
      { id: "luyen-the", label: "Luyện Thể", branch: "luyen-the", floor: 3 },
      { id: "kiem-tu", label: "Kiếm Tu", branch: "kiem-tu", floor: 3 }
    ],
    presets: [
      {
        id: "kim-dan-thien-dao",
        label: "Kết Thiên Đạo Kim Đan",
        desc: "Trúc Cơ Thượng, XP 100%, Tiên phẩm Linh Căn, Căn Cốt 75, May Mắn 65 + đủ nguyên liệu."
      },
      {
        id: "kim-dan-me-vong",
        label: "Kết Mê Võng Kim Đan",
        desc: "Trúc Cơ Thượng, XP 100%, Ô Nhiễm Linh Căn Thiên phẩm, Dị Hóa 52 + Hư Võng Hạch & Mê Võng Tinh."
      },
      {
        id: "kim-dan-quy-di",
        label: "Kết Quỷ Dị Kim Đan",
        desc: "Trúc Cơ Thượng, XP 100%, Quỷ Dị Linh Căn Thiên phẩm, Quỷ Hóa 52 + Cực Âm Hồn & Trấn Ma Thủy."
      },
      {
        id: "dao-quy-dang-giai",
        label: "Đạo Quỷ + Đãng Giải",
        desc: "Tầng 7, Dị Biến 60%, full bộ Đạo Quỷ + 2 mảnh mặt nạ, HP 25% sẵn sàng test Đãng Giải."
      },
      {
        id: "quy-tu-ngu-quy",
        label: "Quỷ Tu + Ngự Quỷ + Hắc Triều",
        desc: "Quỷ Tu tầng 5, 3 Hoàng Kim Quỷ Hạp, giam sẵn 2 Quỷ Dị, bật Hắc Triều + gọi quái."
      },
      {
        id: "luyen-khi-v7",
        label: "Test Luyện Khí v7 + Thông Huyệt",
        desc: "Phàm Thai Thượng, XP 100%, reset cờ xem cutscene để bấm Đột Phá chạy ngay v7."
      }
    ]
  };

  // =========================================================================
  // 2. RUNTIME STATE (CHỈ TRÊN RAM — KHÔNG LƯU VÀO gameState)
  // =========================================================================
  const adminRuntime = {
    isOpen: false,
    activeTab: "player",
    godMode: false,
    infiniteAction: false,
    fpsDebug: false,
    itemSearch: "",
    itemType: "all",
    itemRarity: "all",
    autoSnapTaken: false,
    mounted: false,
    toastTimer: 0,
    guardInterval: 0,
    hooksInstalled: false,
    origSyncAndCheckDeath: null,
    origSyncTaintThresholds: null,
    origRefreshActionResources: null
  };

  // =========================================================================
  // 3. HELPERS & SAFE ACCESSORS
  // =========================================================================
  function getState() {
    return typeof gameState !== "undefined" ? gameState : null;
  }

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getRealmsFor(branchId) {
    if (typeof getBranchRealms === "function") return getBranchRealms(branchId) || [];
    if (typeof CULTIVATION_DATA !== "undefined" && CULTIVATION_DATA.realmsByBranch) {
      return CULTIVATION_DATA.realmsByBranch[branchId] || [];
    }
    return [];
  }

  function getAllCatalogItems() {
    const out = [];
    if (typeof ITEM_DATA !== "undefined") {
      if (Array.isArray(ITEM_DATA.equipment)) {
        ITEM_DATA.equipment.forEach((it) => {
          out.push({
            id: it.id,
            name: it.name,
            rarity: it.rarity || "Phàm",
            type: "equipment",
            sub: `${it.slotLabel || it.slot} • ${it.rarity || "Phàm"}${it.branchOnly ? ` • ${it.branchOnly}` : ""}`
          });
        });
      }
      if (Array.isArray(ITEM_DATA.smAndItems)) {
        ITEM_DATA.smAndItems.forEach((it) => {
          out.push({
            id: it.id,
            name: it.name,
            rarity: it.rarity || "Phàm",
            type: it.isMaterial ? "material" : "item",
            sub: `${it.tag || (it.isMaterial ? "Nguyên liệu" : "Vật phẩm")} • ${it.rarity || "Phàm"}`
          });
        });
      }
    }
    return out;
  }

  function getMonsterCatalog() {
    const list = [];
    if (typeof MONSTER_DATA !== "undefined" && Array.isArray(MONSTER_DATA.foes)) {
      MONSTER_DATA.foes.forEach((f) => list.push(f));
    }
    if (typeof DAOGUI_CONFIG !== "undefined" && DAOGUI_CONFIG.phuTangMonster) {
      list.push({
        id: DAOGUI_CONFIG.itemIds.monster || "phu-tang-quy",
        name: "Phụ Tạng Quỷ (Đạo Quỷ)",
        kind: "Quỷ Dị • Đạo Quỷ",
        minFloor: DAOGUI_CONFIG.phuTangFloor ? DAOGUI_CONFIG.phuTangFloor.min : 6,
        hp: DAOGUI_CONFIG.phuTangMonster.hp,
        atk: DAOGUI_CONFIG.phuTangMonster.atk,
        xp: DAOGUI_CONFIG.phuTangMonster.xp
      });
    }
    return list;
  }

  function enforceGodAndInf() {
    const st = getState();
    if (!st) return;
    if (adminRuntime.godMode) {
      st.isDead = false;
      st.deathReason = "";
      st.hp = Math.max(Number(st.hp || 0), Number(st.maxHp || 100));
      st.sanity = Math.max(Number(st.sanity || 0), Number(st.maxSanity || 100));
      if (Number(st.devouredTurnsLeft || 0) > 0) st.devouredTurnsLeft = 0;
    }
    if (adminRuntime.infiniteAction && typeof DAOGUI_CONFIG !== "undefined") {
      const cfg = DAOGUI_CONFIG.actionResources;
      st.cultivationEnergy = cfg && cfg.cultivation ? cfg.cultivation.max : 10;
      st.stamina = cfg && cfg.stamina ? cfg.stamina.max : 10;
      st.cultivationEnergyAt = Date.now();
      st.staminaAt = Date.now();
    }
  }

  function installRuntimeHooks() {
    if (adminRuntime.hooksInstalled) return;
    adminRuntime.hooksInstalled = true;

    if (typeof window.syncAndCheckDeath === "function") {
      adminRuntime.origSyncAndCheckDeath = window.syncAndCheckDeath;
      window.syncAndCheckDeath = function () {
        if (adminRuntime.godMode) {
          enforceGodAndInf();
          return false;
        }
        return adminRuntime.origSyncAndCheckDeath.apply(this, arguments);
      };
    }

    if (typeof window.syncTaintThresholds === "function") {
      adminRuntime.origSyncTaintThresholds = window.syncTaintThresholds;
      window.syncTaintThresholds = function () {
        const res = adminRuntime.origSyncTaintThresholds.apply(this, arguments);
        if (adminRuntime.godMode) enforceGodAndInf();
        return res;
      };
    }

    if (typeof window.refreshActionResources === "function") {
      adminRuntime.origRefreshActionResources = window.refreshActionResources;
      window.refreshActionResources = function () {
        const res = adminRuntime.origRefreshActionResources.apply(this, arguments);
        if (adminRuntime.infiniteAction) enforceGodAndInf();
        return res;
      };
    }
  }

  function syncGuardTimer() {
    const need = adminRuntime.godMode || adminRuntime.infiniteAction;
    if (need && !adminRuntime.guardInterval) {
      installRuntimeHooks();
      adminRuntime.guardInterval = window.setInterval(() => {
        if (!adminRuntime.godMode && !adminRuntime.infiniteAction) return;
        enforceGodAndInf();
      }, 600);
    } else if (!need && adminRuntime.guardInterval) {
      window.clearInterval(adminRuntime.guardInterval);
      adminRuntime.guardInterval = 0;
    }
  }

  // =========================================================================
  // 4. LOGIC LAYER (ADMIN_ACTIONS)
  // =========================================================================
  const ADMIN_ACTIONS = {
    commit(toastMsg, logMsg) {
      const st = getState();
      if (!st) return;
      if (adminRuntime.godMode || adminRuntime.infiniteAction) enforceGodAndInf();
      if (typeof ORGAN_SYSTEM !== "undefined" && ORGAN_SYSTEM.syncCollapseFlags) {
        ORGAN_SYSTEM.syncCollapseFlags(st);
      }
      if (typeof syncTaintThresholds === "function") {
        try { syncTaintThresholds(); } catch (_) {}
      }
      if (typeof WEATHER_SYSTEM !== "undefined" && WEATHER_SYSTEM.syncAmbient) {
        WEATHER_SYSTEM.syncAmbient(st);
      }
      if (logMsg && typeof addLog === "function") {
        addLog(`[ADMIN] ${logMsg}`);
      }
      if (typeof saveGameState === "function") saveGameState(st);
      if (typeof render === "function") render();
      if (toastMsg) ADMIN_UI.showToast(toastMsg);
      if (adminRuntime.isOpen) ADMIN_UI.renderBody();
    },

    ensureStarted() {
      const st = getState();
      if (!st) return;
      if (!st.started) {
        if (typeof startGame === "function") {
          startGame(st.characterName || "Test Đạo Nhân");
        } else {
          st.started = true;
        }
      }
    },

    // --- Sandbox Snapshot ---
    ensureAutoSnapshot() {
      if (adminRuntime.autoSnapTaken) return;
      adminRuntime.autoSnapTaken = true;
      if (typeof localStorage === "undefined" || typeof SAVE_STORAGE_KEY === "undefined") return;
      if (!localStorage.getItem(ADMIN_CONFIG.snapshotKey)) {
        const raw = localStorage.getItem(SAVE_STORAGE_KEY);
        if (raw) {
          try {
            localStorage.setItem(ADMIN_CONFIG.snapshotKey, raw);
          } catch (_) {}
        }
      }
    },

    saveSnapshot() {
      const st = getState();
      if (!st || typeof localStorage === "undefined") return;
      try {
        if (typeof saveGameState === "function") saveGameState(st);
        const raw = localStorage.getItem(SAVE_STORAGE_KEY) || JSON.stringify(st);
        localStorage.setItem(ADMIN_CONFIG.snapshotKey, raw);
        ADMIN_UI.showToast("Đã chụp Snapshot Save hiện tại.");
        ADMIN_UI.renderBody();
      } catch (e) {
        ADMIN_UI.showToast("Lỗi lưu Snapshot: " + e.message);
      }
    },

    restoreSnapshot() {
      if (typeof localStorage === "undefined" || typeof SAVE_STORAGE_KEY === "undefined") return;
      const snap = localStorage.getItem(ADMIN_CONFIG.snapshotKey);
      if (!snap) {
        ADMIN_UI.showToast("Chưa có Snapshot để khôi phục.");
        return;
      }
      try {
        JSON.parse(snap);
        localStorage.setItem(SAVE_STORAGE_KEY, snap);
        if (typeof loadGameState === "function" && typeof gameState !== "undefined") {
          const restored = loadGameState();
          Object.keys(gameState).forEach((k) => delete gameState[k]);
          Object.assign(gameState, restored);
        }
        ADMIN_ACTIONS.commit("Đã khôi phục Save gốc từ Snapshot.", "Khôi phục Sandbox Snapshot.");
      } catch (e) {
        ADMIN_UI.showToast("Snapshot bị lỗi JSON: " + e.message);
      }
    },

    hasSnapshot() {
      try {
        return Boolean(localStorage.getItem(ADMIN_CONFIG.snapshotKey));
      } catch (_) {
        return false;
      }
    },

    // --- Tab 1: Player ---
    setBranch(branchId) {
      const st = getState();
      if (!st || typeof GAME_DATA === "undefined") return;
      const branch = (GAME_DATA.branches || []).find((b) => b.id === branchId);
      if (!branch) return;
      ADMIN_ACTIONS.ensureStarted();
      st.branchId = branch.id;
      const realms = getRealmsFor(branch.id);
      st.realmIndex = Math.max(0, Math.min(st.realmIndex || 0, Math.max(0, realms.length - 1)));
      if (typeof resetBranchResources === "function") resetBranchResources(st);
      if (typeof rebuildAttributesForCurrentBranch === "function") rebuildAttributesForCurrentBranch(branch);
      ADMIN_ACTIONS.commit(`Đã đổi nhánh: ${branch.name}`, `Đổi nhánh -> ${branch.name}`);
    },

    setRealm(index) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      const realms = getRealmsFor(st.branchId);
      if (!realms.length) return;
      const idx = Math.max(0, Math.min(Number(index) || 0, realms.length - 1));
      st.realmIndex = idx;
      st.xp = 0;
      const realm = realms[idx];
      ADMIN_ACTIONS.commit(`Cảnh giới -> ${realm.name} (Tầng ${realm.floor})`, `Nhảy cảnh giới -> ${realm.name}`);
    },

    fillXp() {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      const realms = getRealmsFor(st.branchId);
      const cur = realms[st.realmIndex] || { xpReq: 100 };
      st.xp = Number(cur.xpReq || 100);
      ADMIN_ACTIONS.commit(`Đã bơm đầy Tu Vi (${st.xp}). Sẵn sàng Đột Phá!`);
    },

    fullRestore() {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      st.isDead = false;
      st.deathReason = "";
      st.hp = Number(st.maxHp || 100);
      st.sanity = Number(st.maxSanity || 100);
      st.branchCore = Number(st.branchMaxCore || 80);
      const cfg = typeof DAOGUI_CONFIG !== "undefined" ? DAOGUI_CONFIG.actionResources : null;
      st.cultivationEnergy = cfg && cfg.cultivation ? cfg.cultivation.max : 10;
      st.stamina = cfg && cfg.stamina ? cfg.stamina.max : 10;
      st.loiMinigameCooldown = 0;
      st.dangGiaiCooldownUntil = 0;
      st.devouredTurnsLeft = 0;
      st.lockedButtonIds = [];
      if (typeof ORGAN_SYSTEM !== "undefined" && ORGAN_SYSTEM.heal) {
        ORGAN_SYSTEM.heal(st, 100);
      }
      ADMIN_ACTIONS.commit("Đã hồi phục toàn bộ trạng thái & hồi chiêu.");
    },

    patchPlayerNumbers(patch) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      if (patch.ghostTaint != null) st.ghostTaint = Math.max(0, Math.min(100, Number(patch.ghostTaint) || 0));
      if (patch.mutTaint != null) st.mutTaint = Math.max(0, Math.min(100, Number(patch.mutTaint) || 0));
      if (patch.freeAttrPoints != null) st.freeAttrPoints = Math.max(0, Math.floor(Number(patch.freeAttrPoints) || 0));
      if (patch.kimDanGrade !== undefined) st.kimDanGrade = patch.kimDanGrade || null;
      if (patch.nguyenAnhChoice !== undefined) st.nguyenAnhChoice = patch.nguyenAnhChoice || null;
      ADMIN_ACTIONS.commit("Đã cập nhật thông số nhân vật.");
    },

    addAttrPoints(delta) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      st.freeAttrPoints = Math.max(0, Number(st.freeAttrPoints || 0) + delta);
      ADMIN_ACTIONS.commit(`Điểm thuộc tính tự do: ${st.freeAttrPoints}`);
    },

    maxAllAttrs(val) {
      const st = getState();
      if (!st || !st.attrs) return;
      ADMIN_ACTIONS.ensureStarted();
      const target = Math.max(10, Math.min(550, Number(val) || 100));
      Object.keys(st.attrs).forEach((k) => {
        st.attrs[k] = target;
      });
      st.maxHp = Math.max(st.maxHp || 100, target);
      st.hp = st.maxHp;
      st.maxSanity = Math.max(st.maxSanity || 100, target);
      st.sanity = st.maxSanity;
      if (typeof applyEquipmentStatsAndSync === "function") applyEquipmentStatsAndSync(st, false);
      ADMIN_ACTIONS.commit(`Đã đặt toàn bộ thuộc tính = ${target}`);
    },

    toggleGodMode() {
      adminRuntime.godMode = !adminRuntime.godMode;
      syncGuardTimer();
      if (adminRuntime.godMode) enforceGodAndInf();
      ADMIN_UI.updateFabState();
      ADMIN_ACTIONS.commit(`God Mode: ${adminRuntime.godMode ? "BẬT" : "TẮT"}`);
    },

    toggleInfiniteAction() {
      adminRuntime.infiniteAction = !adminRuntime.infiniteAction;
      syncGuardTimer();
      if (adminRuntime.infiniteAction) enforceGodAndInf();
      ADMIN_ACTIONS.commit(`Vô hạn Thể Lực / Linh Khí Tu: ${adminRuntime.infiniteAction ? "BẬT" : "TẮT"}`);
    },

    // --- Tab 2: Items ---
    giveItem(itemId, qty, autoEquip) {
      const st = getState();
      if (!st || !itemId) return;
      ADMIN_ACTIONS.ensureStarted();
      if (!Array.isArray(st.inventory)) st.inventory = [];
      const count = Math.max(1, Math.min(50, Number(qty) || 1));
      for (let i = 0; i < count; i++) {
        st.inventory.push(itemId);
      }
      if (autoEquip && typeof equipItem === "function") {
        if (!Array.isArray(st.statReqExemptItems)) st.statReqExemptItems = [];
        if (!st.statReqExemptItems.includes(itemId)) st.statReqExemptItems.push(itemId);
        equipItem(itemId, st);
      }
      const name = typeof getItemNameById === "function" ? getItemNameById(itemId) : itemId;
      ADMIN_ACTIONS.commit(`Đã cấp ${name} x${count}${autoEquip ? " (+Trang bị)" : ""}`);
    },

    giveDaoGuiPack() {
      const st = getState();
      if (!st || typeof DAOGUI_CONFIG === "undefined") return;
      ADMIN_ACTIONS.ensureStarted();
      if (!Array.isArray(st.inventory)) st.inventory = [];
      const ids = DAOGUI_CONFIG.itemIds;
      [ids.scripture, ids.mask, ids.sword, ids.shard, ids.shard].forEach((id) => {
        if (id) st.inventory.push(id);
      });
      ADMIN_ACTIONS.commit("Đã cấp full bộ Đạo Quỷ + 2 mảnh Mặt Nạ.");
    },

    giveKimDanMats() {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      if (!Array.isArray(st.inventory)) st.inventory = [];
      const mats =
        typeof KIM_DAN_MATERIAL_IDS !== "undefined" && Array.isArray(KIM_DAN_MATERIAL_IDS)
          ? KIM_DAN_MATERIAL_IDS
          : ["mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh", "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy", "mat-hu-vong-hach", "mat-me-vong-tinh"];
      mats.forEach((id) => st.inventory.push(id));
      ADMIN_ACTIONS.commit(`Đã cấp đủ ${mats.length} nguyên liệu Kim Đan.`);
    },

    // --- Tab 3: World, Map & Combat ---
    teleportZone(zoneIndex) {
      const st = getState();
      if (!st || typeof getMapZones !== "function") return;
      ADMIN_ACTIONS.ensureStarted();
      const zones = getMapZones();
      const idx = Math.max(0, Math.min(Number(zoneIndex) || 0, Math.max(0, zones.length - 1)));
      const zone = zones[idx];
      if (!zone) return;
      st.zoneIndex = idx;
      st.currentFoe = null;
      st.activeScenario = null;
      st.activeMinigame = null;
      if (typeof syncZoneMutationState === "function") syncZoneMutationState(st);
      if (typeof WEATHER_SYSTEM !== "undefined" && WEATHER_SYSTEM.onZoneChange) {
        WEATHER_SYSTEM.onZoneChange(st, zone);
      }
      ADMIN_ACTIONS.commit(`Dịch chuyển -> ${zone.name}`, `Dịch chuyển tới ${zone.name}`);
    },

    spawnMonster(foeId) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      const list = getMonsterCatalog();
      const pick = list.find((f) => f.id === foeId) || list[0];
      if (!pick) return;
      const realm = typeof getCurrentRealm === "function" ? getCurrentRealm() : { floor: 1 };
      const floor = Number(realm.floor || 1);
      const hpScale = 1 + (floor - 1) * 0.5;
      const atkScale = 1 + (floor - 1) * 0.2;
      const maxHp = Math.max(10, Math.round(Number(pick.hp || 100) * hpScale));
      const atk = Math.max(3, Math.round(Number(pick.atk || 15) * atkScale));
      st.currentFoe = {
        ...pick,
        maxHp,
        hp: maxHp,
        atk,
        xp: Math.max(5, Math.round(Number(pick.xp || 1) * 15 * floor))
      };
      st.activeScenario = null;
      if (typeof setActiveTab === "function") setActiveTab("stage");
      ADMIN_ACTIONS.commit(`Đã gọi ${pick.name} (HP ${maxHp} / ATK ${atk})`, `Gọi quái ${pick.name}`);
    },

    killCurrentFoe() {
      const st = getState();
      if (!st || !st.currentFoe) {
        ADMIN_UI.showToast("Hiện không có quái nào đang giao chiến.");
        return;
      }
      const name = st.currentFoe.name;
      if (typeof damageCurrentFoe === "function") {
        damageCurrentFoe(99999999);
        ADMIN_ACTIONS.commit(`Đã kết liễu ${name} (nhận đủ XP & Loot).`);
      } else {
        st.currentFoe = null;
        ADMIN_ACTIONS.commit(`Đã xóa ${name}.`);
      }
    },

    setWeather(weatherId, turns) {
      const st = getState();
      if (!st || typeof WEATHER_SYSTEM === "undefined") return;
      ADMIN_ACTIONS.ensureStarted();
      WEATHER_SYSTEM.setWeather(st, weatherId, Number(turns) || 8, typeof addLog === "function" ? addLog : null, "Admin");
      ADMIN_ACTIONS.commit(`Thời tiết -> ${weatherId}`);
    },

    triggerLoiMinigame() {
      const st = getState();
      if (!st || typeof LOI_MINIGAME === "undefined") {
        ADMIN_UI.showToast("Không tìm thấy LOI_MINIGAME.");
        return;
      }
      ADMIN_ACTIONS.ensureStarted();
      st.isDead = false;
      st.currentFoe = null;
      st.activeScenario = null;
      st.activeMinigame = null;
      if (typeof WEATHER_SYSTEM !== "undefined") {
        WEATHER_SYSTEM.setWeather(st, "loi-vu", 8, null, "Admin");
      }
      st.loiMinigameCooldown = 0;
      if (typeof setActiveTab === "function") setActiveTab("stage");
      ADMIN_UI.close();
      LOI_MINIGAME.start(st);
      if (typeof render === "function") render();
    },

    setWorldDecay(decayVal, deathsVal) {
      if (typeof WORLD_DECAY === "undefined") return;
      if (decayVal !== "" && decayVal != null && WORLD_DECAY.setDecay) {
        WORLD_DECAY.setDecay(Number(decayVal) || 0);
      }
      if (deathsVal !== "" && deathsVal != null && WORLD_DECAY.setDeaths) {
        WORLD_DECAY.setDeaths(Math.max(0, Math.floor(Number(deathsVal) || 0)));
      }
      ADMIN_ACTIONS.commit(`Thế giới mục rữa: ${WORLD_DECAY.getDecay()}%`);
    },

    toggleHacTrieu(on) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureStarted();
      st.hacTrieu = on ? { turnsLeft: 6, cooldown: 0 } : { turnsLeft: 0, cooldown: 0 };
      ADMIN_ACTIONS.commit(`Hắc Triều: ${on ? "BẬT (6 lượt)" : "TẮT"}`);
    },

    setOrganDamage(organId, val) {
      const st = getState();
      if (!st || typeof ORGAN_SYSTEM === "undefined") return;
      ADMIN_ACTIONS.ensureStarted();
      ORGAN_SYSTEM.ensure(st);
      st.organDamage[organId] = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      ORGAN_SYSTEM.syncCollapseFlags(st);
      ADMIN_ACTIONS.commit(`Tổn thương ${organId}: ${st.organDamage[organId]}%`);
    },

    healAllOrgans() {
      const st = getState();
      if (!st || typeof ORGAN_SYSTEM === "undefined") return;
      ORGAN_SYSTEM.heal(st, 100);
      ADMIN_ACTIONS.commit("Đã hồi phục toàn bộ Ngũ Tạng.");
    },

    addNguQuy(quyId) {
      const st = getState();
      if (!st || typeof NGU_QUY_SYSTEM === "undefined" || typeof QUY_DI_POOL === "undefined") return;
      ADMIN_ACTIONS.ensureStarted();
      NGU_QUY_SYSTEM.ensure(st);
      if (st.nguQuy.some((q) => q.id === quyId)) {
        ADMIN_UI.showToast("Quỷ Dị này đã có trong ô Ngự Quỷ.");
        return;
      }
      if (st.nguQuy.length >= NGU_QUY_CONFIG.maxSlots) {
        ADMIN_UI.showToast(`Đã đầy ${NGU_QUY_CONFIG.maxSlots} ô Ngự Quỷ.`);
        return;
      }
      st.nguQuy.push({ id: quyId, revival: 0 });
      ADMIN_ACTIONS.commit(`Đã giam Quỷ Dị: ${quyId}`);
    },

    setNguQuyRevival(quyId, val) {
      const st = getState();
      if (!st || !Array.isArray(st.nguQuy)) return;
      const entry = st.nguQuy.find((q) => q.id === quyId);
      if (!entry) return;
      entry.revival = Math.max(0, Math.min(99, Math.round(Number(val) || 0)));
      ADMIN_ACTIONS.commit(`Phục Tô [${quyId}] = ${entry.revival}%`);
    },

    clearNguQuy() {
      const st = getState();
      if (!st) return;
      st.nguQuy = [];
      ADMIN_ACTIONS.commit("Đã giải phóng toàn bộ ô Ngự Quỷ.");
    },

    // --- Tab 4: Cutscene & VFX ---
    playCutscene(sceneId) {
      const spec = ADMIN_CONFIG.fxScenes.find((s) => s.id === sceneId);
      if (!spec || typeof THANG_CAP_FX === "undefined") {
        ADMIN_UI.showToast("Không tìm thấy THANG_CAP_FX.");
        return;
      }
      const st = getState();
      ADMIN_UI.close();
      const hasDemoTrib = spec.floor === 4 && ["dia-dao", "thien-dao", "quy-di", "me-vong"].includes(spec.danGrade);
      THANG_CAP_FX.play({
        branchId: spec.branch,
        floor: spec.floor,
        danGrade: spec.danGrade,
        daoQuy: Boolean(spec.daoQuy),
        tribulationDmg: hasDemoTrib ? 45 : 0,
        name: spec.label,
        rootName: (st && st.root && st.root.name) || "Hỏa Linh Căn",
        ghostTaint: (st && Number(st.ghostTaint)) || 0,
        mutTaint: (st && Number(st.mutTaint)) || 0,
        onDone: () => {
          if (typeof render === "function") render();
        }
      });
    },

    toggleFpsDebug() {
      adminRuntime.fpsDebug = !adminRuntime.fpsDebug;
      if (typeof THANG_CAP_FX !== "undefined" && THANG_CAP_FX.debug) {
        THANG_CAP_FX.debug(adminRuntime.fpsDebug);
      }
      ADMIN_UI.showToast(`FX FPS Debug: ${adminRuntime.fpsDebug ? "BẬT" : "TẮT"}`);
      ADMIN_UI.renderBody();
    },

    testQuyNhan(mode) {
      if (typeof QUY_NHAN_OVERLAY === "undefined") {
        ADMIN_UI.showToast("Không tìm thấy QUY_NHAN_OVERLAY.");
        return;
      }
      ADMIN_UI.close();
      if (mode === "hide" && typeof QUY_NHAN_OVERLAY.hide === "function") {
        QUY_NHAN_OVERLAY.hide();
      } else if (mode === "revival" && typeof QUY_NHAN_OVERLAY.playRevival === "function") {
        QUY_NHAN_OVERLAY.playRevival(() => {
          if (typeof render === "function") render();
        });
      } else if (typeof QUY_NHAN_OVERLAY.show === "function") {
        QUY_NHAN_OVERLAY.show("quy-nhan");
      }
    },

    resetCutsceneFlags() {
      const st = getState();
      if (!st) return;
      st.thangCapSeen = [];
      st.thongHuyetDone = [];
      ADMIN_ACTIONS.commit("Đã xóa cờ thangCapSeen & thongHuyetDone.");
    },

    // --- Presets 1-chạm ---
    applyPreset(presetId) {
      const st = getState();
      if (!st) return;
      ADMIN_ACTIONS.ensureAutoSnapshot();
      ADMIN_ACTIONS.ensureStarted();
      if (!Array.isArray(st.inventory)) st.inventory = [];

      if (presetId === "kim-dan-thien-dao") {
        ADMIN_ACTIONS.setBranch("luyen-khi");
        const realms = getRealmsFor("luyen-khi");
        let idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name) && /Cửu Phẩm/i.test(r.name));
        if (idx < 0) idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name));
        if (idx < 0) idx = Math.min(8, realms.length - 1);
        st.realmIndex = idx;
        st.xp = Number(realms[idx] ? realms[idx].xpReq : 200);
        st.kimDanGrade = null;
        st.hasRolledRoot = true;
        st.root = { name: "Lôi Linh Căn", category: "Biến Dị", quality: "Tiên phẩm", rank: 7, xpMult: 1.68 };
        st.attrs.canCot = Math.max(Number(st.attrs.canCot || 0), 75);
        st.attrs.mayMan = Math.max(Number(st.attrs.mayMan || 0), 65);
        st.hp = st.maxHp;
        st.sanity = st.maxSanity;
        ["mat-thien-chi-tinh", "mat-thien-loi-dich"].forEach((id) => {
          if (!st.inventory.includes(id)) st.inventory.push(id);
        });
        st.thangCapSeen = (st.thangCapSeen || []).filter((f) => f !== 4);
        st.thongHuyetDone = (st.thongHuyetDone || []).filter((f) => f !== 4);
        if (typeof setActiveTab === "function") setActiveTab("cultivate");
        ADMIN_ACTIONS.commit("Preset sẵn sàng: Bấm Đột Phá để Kết Thiên Đạo Kim Đan!", "Áp dụng Preset Thiên Đạo Kim Đan");
        return;
      }

      if (presetId === "kim-dan-me-vong") {
        ADMIN_ACTIONS.setBranch("luyen-khi");
        const realms = getRealmsFor("luyen-khi");
        let idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name) && /Cửu Phẩm/i.test(r.name));
        if (idx < 0) idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name));
        if (idx < 0) idx = Math.min(26, realms.length - 1);
        st.realmIndex = idx;
        st.xp = Number(realms[idx] ? realms[idx].xpReq : 200);
        st.kimDanGrade = null;
        st.hasRolledRoot = true;
        st.root = { name: "Ô Nhiễm Linh Căn", category: "Đặc Biệt", quality: "Thiên phẩm", rank: 6, xpMult: 1.48 };
        st.mutTaint = 52;
        st.ghostTaint = 18;
        st.hp = st.maxHp;
        st.sanity = st.maxSanity;
        ["mat-hu-vong-hach", "mat-me-vong-tinh"].forEach((id) => {
          if (!st.inventory.includes(id)) st.inventory.push(id);
        });
        st.thangCapSeen = (st.thangCapSeen || []).filter((f) => f !== 4);
        st.thongHuyetDone = (st.thongHuyetDone || []).filter((f) => f !== 4);
        if (typeof setActiveTab === "function") setActiveTab("cultivate");
        ADMIN_ACTIONS.commit("Preset sẵn sàng: Bấm Đột Phá để Kết Mê Võng Kim Đan!", "Áp dụng Preset Mê Võng Kim Đan");
        return;
      }

      if (presetId === "kim-dan-quy-di") {
        ADMIN_ACTIONS.setBranch("luyen-khi");
        const realms = getRealmsFor("luyen-khi");
        let idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name) && /Cửu Phẩm/i.test(r.name));
        if (idx < 0) idx = realms.findIndex((r) => r.floor === 3 && /Thượng/i.test(r.name));
        if (idx < 0) idx = Math.min(26, realms.length - 1);
        st.realmIndex = idx;
        st.xp = Number(realms[idx] ? realms[idx].xpReq : 200);
        st.kimDanGrade = null;
        st.hasRolledRoot = true;
        st.root = { name: "Quỷ Dị Linh Căn", category: "Đặc Biệt", quality: "Thiên phẩm", rank: 6, xpMult: 1.48 };
        st.ghostTaint = 52;
        st.mutTaint = 18;
        st.hp = st.maxHp;
        st.sanity = st.maxSanity;
        ["mat-cuc-am-hon", "mat-tran-ma-thuy"].forEach((id) => {
          if (!st.inventory.includes(id)) st.inventory.push(id);
        });
        st.thangCapSeen = (st.thangCapSeen || []).filter((f) => f !== 4);
        st.thongHuyetDone = (st.thongHuyetDone || []).filter((f) => f !== 4);
        if (typeof setActiveTab === "function") setActiveTab("cultivate");
        ADMIN_ACTIONS.commit("Preset sẵn sàng: Bấm Đột Phá để Kết Quỷ Dị Kim Đan!", "Áp dụng Preset Quỷ Dị Kim Đan");
        return;
      }

      if (presetId === "dao-quy-dang-giai") {
        ADMIN_ACTIONS.setBranch("luyen-khi");
        const realms = getRealmsFor("luyen-khi");
        let idx = realms.findIndex((r) => r.floor === 7);
        if (idx < 0) idx = Math.min(18, realms.length - 1);
        st.realmIndex = idx;
        st.mutTaint = 60;
        st.ghostTaint = 40;
        st.dangGiaiCooldownUntil = 0;
        st.dangGiaiActiveUntil = 0;
        const ids = DAOGUI_CONFIG.itemIds;
        [ids.scripture, ids.mask, ids.sword, ids.shard, ids.shard].forEach((id) => {
          if (id) st.inventory.push(id);
        });
        st.hp = Math.max(10, Math.round(Number(st.maxHp || 100) * 0.25));
        st.sanity = Math.max(80, Number(st.maxSanity || 100));
        ADMIN_ACTIONS.spawnMonster(ids.monster || "phu-tang-quy");
        ADMIN_ACTIONS.commit("Preset Đạo Quỷ sẵn sàng test Đãng Giải & Tế Đàn!", "Áp dụng Preset Đạo Quỷ");
        return;
      }

      if (presetId === "quy-tu-ngu-quy") {
        ADMIN_ACTIONS.setBranch("quy-tu");
        const realms = getRealmsFor("quy-tu");
        let idx = realms.findIndex((r) => r.floor === 5);
        if (idx < 0) idx = Math.min(12, realms.length - 1);
        st.realmIndex = idx;
        for (let i = 0; i < 3; i++) st.inventory.push("hoang-kim-quy-hap");
        st.nguQuy = [
          { id: "bong-treo-co-nhan", revival: 15 },
          { id: "quy-nhan", revival: 20 }
        ];
        st.hacTrieu = { turnsLeft: 6, cooldown: 0 };
        ADMIN_ACTIONS.spawnMonster("suong-hon-vong-nhien");
        ADMIN_ACTIONS.commit("Preset Quỷ Tu + Ngự Quỷ + Hắc Triều đã sẵn sàng!", "Áp dụng Preset Quỷ Tu");
        return;
      }

      if (presetId === "luyen-khi-v7") {
        ADMIN_ACTIONS.setBranch("luyen-khi");
        const realms = getRealmsFor("luyen-khi");
        let idx = realms.findIndex((r) => r.floor === 1 && /Thượng/i.test(r.name));
        if (idx < 0) idx = Math.min(2, realms.length - 1);
        st.realmIndex = idx;
        st.xp = Number(realms[idx] ? realms[idx].xpReq : 65);
        st.thangCapSeen = [];
        st.thongHuyetDone = [];
        if (typeof setActiveTab === "function") setActiveTab("cultivate");
        ADMIN_ACTIONS.commit("Preset Luyện Khí v7 sẵn sàng: Bấm Đột Phá ngay!", "Áp dụng Preset Luyện Khí v7");
      }
    },

    // --- Tab 5: Export / Import JSON ---
    exportSaveJson() {
      const st = getState();
      if (!st) return "";
      try {
        return JSON.stringify(st, null, 2);
      } catch (_) {
        return "";
      }
    },

    importSaveJson(rawText) {
      if (!rawText || !rawText.trim()) {
        ADMIN_UI.showToast("Chuỗi JSON trống.");
        return;
      }
      try {
        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed !== "object") throw new Error("JSON không phải object");
        ADMIN_ACTIONS.ensureAutoSnapshot();
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(parsed));
        if (typeof loadGameState === "function" && typeof gameState !== "undefined") {
          const loaded = loadGameState();
          Object.keys(gameState).forEach((k) => delete gameState[k]);
          Object.assign(gameState, loaded);
        }
        ADMIN_ACTIONS.commit("Import Save JSON thành công!", "Import Save JSON từ Admin");
      } catch (e) {
        ADMIN_UI.showToast("JSON không hợp lệ: " + e.message);
      }
    }
  };

  // =========================================================================
  // 5. UI LAYER (LAZY-MOUNT DRAWER)
  // =========================================================================
  const ADMIN_UI = {
    fab: null,
    backdrop: null,
    tabsEl: null,
    bodyEl: null,
    toastEl: null,

    initTrigger() {
      // Nút nổi gọn (tạm cho dev test; xóa file khi ra Beta)
      const fab = document.createElement("button");
      fab.id = "hv-admin-fab";
      fab.type = "button";
      fab.title = "Mở Admin Test Panel (Ctrl+Shift+A)";
      fab.textContent = "⚙ ADMIN";
      fab.addEventListener("click", () => ADMIN_UI.toggle());
      document.body.appendChild(fab);
      ADMIN_UI.fab = fab;

      // Phím tắt Ctrl+Shift+A
      window.addEventListener("keydown", (e) => {
        if (e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) {
          e.preventDefault();
          ADMIN_UI.toggle();
        } else if (e.key === "Escape" && adminRuntime.isOpen) {
          ADMIN_UI.close();
        }
      });

      // Tự mở nếu URL có ?admin=1
      try {
        if (new URLSearchParams(window.location.search).get("admin") === "1") {
          ADMIN_UI.open();
        }
      } catch (_) {}
    },

    updateFabState() {
      if (!ADMIN_UI.fab) return;
      ADMIN_UI.fab.classList.toggle("has-god", adminRuntime.godMode);
      ADMIN_UI.fab.textContent = adminRuntime.godMode ? "⚙ ADMIN • GOD" : "⚙ ADMIN";
    },

    mountDom() {
      if (adminRuntime.mounted) return;
      adminRuntime.mounted = true;

      const backdrop = document.createElement("div");
      backdrop.id = "hv-admin-backdrop";
      backdrop.innerHTML = `
        <aside id="hv-admin-drawer" role="dialog" aria-label="Admin Test Panel">
          <div class="hva-header">
            <div class="hva-title">
              <span>⚙ Admin Test Panel</span>
              <span class="hva-badge">DEV ONLY</span>
            </div>
            <div class="hva-header-actions">
              <button type="button" class="hva-btn hva-btn-sm hva-btn-green" data-hva="quick-heal">Hồi Full</button>
              <button type="button" class="hva-btn hva-btn-sm" data-hva="close">Đóng ✕</button>
            </div>
          </div>
          <div class="hva-tabs" id="hva-tabs"></div>
          <div class="hva-body" id="hva-body"></div>
          <div class="hva-toast" id="hva-toast"></div>
        </aside>
      `;

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) ADMIN_UI.close();
      });

      backdrop.querySelector('[data-hva="close"]').addEventListener("click", () => ADMIN_UI.close());
      backdrop.querySelector('[data-hva="quick-heal"]').addEventListener("click", () => ADMIN_ACTIONS.fullRestore());

      document.body.appendChild(backdrop);
      ADMIN_UI.backdrop = backdrop;
      ADMIN_UI.tabsEl = backdrop.querySelector("#hva-tabs");
      ADMIN_UI.bodyEl = backdrop.querySelector("#hva-body");
      ADMIN_UI.toastEl = backdrop.querySelector("#hva-toast");

      // Event delegation duy nhất cho toàn bộ body (chống rò rỉ listener)
      ADMIN_UI.bodyEl.addEventListener("click", (e) => ADMIN_UI.handleBodyClick(e));
      ADMIN_UI.bodyEl.addEventListener("change", (e) => ADMIN_UI.handleBodyChange(e));
      ADMIN_UI.bodyEl.addEventListener("input", (e) => ADMIN_UI.handleBodyInput(e));
    },

    open() {
      ADMIN_ACTIONS.ensureAutoSnapshot();
      ADMIN_UI.mountDom();
      adminRuntime.isOpen = true;
      ADMIN_UI.backdrop.classList.add("is-open");
      ADMIN_UI.renderTabs();
      ADMIN_UI.renderBody();
    },

    close() {
      adminRuntime.isOpen = false;
      if (ADMIN_UI.backdrop) ADMIN_UI.backdrop.classList.remove("is-open");
    },

    toggle() {
      if (adminRuntime.isOpen) ADMIN_UI.close();
      else ADMIN_UI.open();
    },

    showToast(msg) {
      if (!ADMIN_UI.toastEl) return;
      ADMIN_UI.toastEl.textContent = msg;
      ADMIN_UI.toastEl.classList.add("is-show");
      window.clearTimeout(adminRuntime.toastTimer);
      adminRuntime.toastTimer = window.setTimeout(() => {
        if (ADMIN_UI.toastEl) ADMIN_UI.toastEl.classList.remove("is-show");
      }, 2600);
    },

    renderTabs() {
      if (!ADMIN_UI.tabsEl) return;
      ADMIN_UI.tabsEl.innerHTML = ADMIN_CONFIG.tabs
        .map(
          (t) =>
            `<button type="button" class="hva-tab ${adminRuntime.activeTab === t.id ? "is-active" : ""}" data-tab="${t.id}">${escHtml(t.label)}</button>`
        )
        .join("");
      ADMIN_UI.tabsEl.querySelectorAll(".hva-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          adminRuntime.activeTab = btn.dataset.tab;
          ADMIN_UI.renderTabs();
          ADMIN_UI.renderBody();
        });
      });
    },

    renderBody() {
      if (!ADMIN_UI.bodyEl) return;
      const tab = adminRuntime.activeTab;
      if (tab === "player") ADMIN_UI.bodyEl.innerHTML = ADMIN_UI.tplPlayer();
      else if (tab === "items") ADMIN_UI.bodyEl.innerHTML = ADMIN_UI.tplItems();
      else if (tab === "world") ADMIN_UI.bodyEl.innerHTML = ADMIN_UI.tplWorld();
      else if (tab === "fx") ADMIN_UI.bodyEl.innerHTML = ADMIN_UI.tplFx();
      else if (tab === "save") ADMIN_UI.bodyEl.innerHTML = ADMIN_UI.tplSave();
    },

    tplPlayer() {
      const st = getState() || {};
      const branches = (typeof GAME_DATA !== "undefined" && GAME_DATA.branches) || [];
      const realms = getRealmsFor(st.branchId || "luyen-khi");
      const branchOpts = branches
        .map((b) => `<option value="${escHtml(b.id)}" ${st.branchId === b.id ? "selected" : ""}>${escHtml(b.name)}</option>`)
        .join("");
      const realmOpts = realms
        .map((r, i) => `<option value="${i}" ${Number(st.realmIndex) === i ? "selected" : ""}>[${i}] T${r.floor} • ${escHtml(r.name)}</option>`)
        .join("");
      const kdOpts = ADMIN_CONFIG.kimDanGrades
        .map((g) => `<option value="${escHtml(g.id)}" ${(st.kimDanGrade || "") === g.id ? "selected" : ""}>${escHtml(g.label)}</option>`)
        .join("");
      const presetsHtml = ADMIN_CONFIG.presets
        .map(
          (p) => `
          <div class="hva-item-row">
            <div class="hva-item-meta">
              <div class="hva-item-name">${escHtml(p.label)}</div>
              <div class="hva-item-sub">${escHtml(p.desc)}</div>
            </div>
            <button type="button" class="hva-btn hva-btn-sm hva-btn-gold" data-act="preset" data-id="${escHtml(p.id)}">Chạy</button>
          </div>`
        )
        .join("");

      return `
        <div class="hva-card">
          <div class="hva-card-title">
            <span>Chế độ Test Nhanh</span>
            <span class="hva-pill">${st.started ? "Đang chơi" : "Chưa Nhập Đạo"}</span>
          </div>
          <div class="hva-grid-2">
            <button type="button" class="hva-btn ${adminRuntime.godMode ? "is-on" : ""}" data-act="toggle-god">
              God Mode: ${adminRuntime.godMode ? "BẬT" : "TẮT"}
            </button>
            <button type="button" class="hva-btn ${adminRuntime.infiniteAction ? "is-on" : ""}" data-act="toggle-inf">
              Vô hạn Thể Lực/Tu: ${adminRuntime.infiniteAction ? "BẬT" : "TẮT"}
            </button>
            <button type="button" class="hva-btn hva-btn-gold" data-act="fill-xp">Bơm 100% Tu Vi</button>
            <button type="button" class="hva-btn hva-btn-green" data-act="full-restore">Hồi Full + Gỡ Chết</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Nhánh Chủ Tu & Cảnh Giới</span></div>
          <div class="hva-row">
            <div class="hva-field">
              <label>Nhánh Chủ Tu</label>
              <select class="hva-select" data-change="branch">${branchOpts}</select>
            </div>
            <div class="hva-field">
              <label>Cảnh Giới (${realms.length} bậc)</label>
              <select class="hva-select" data-change="realm">${realmOpts}</select>
            </div>
          </div>
          <div class="hva-row">
            <div class="hva-field">
              <label>Phẩm Kim Đan</label>
              <select class="hva-select" id="hva-kd-grade">${kdOpts}</select>
            </div>
            <div class="hva-field">
              <label>Quỷ Hóa (0-100)</label>
              <input class="hva-input" id="hva-ghost" type="number" min="0" max="100" value="${Number(st.ghostTaint || 0)}" />
            </div>
            <div class="hva-field">
              <label>Dị Biến (0-100)</label>
              <input class="hva-input" id="hva-mut" type="number" min="0" max="100" value="${Number(st.mutTaint || 0)}" />
            </div>
          </div>
          <div class="hva-row">
            <button type="button" class="hva-btn hva-btn-gold" data-act="apply-player-nums">Áp dụng chỉ số</button>
            <button type="button" class="hva-btn" data-act="add-attr" data-val="20">+20 Điểm TT</button>
            <button type="button" class="hva-btn" data-act="add-attr" data-val="100">+100 Điểm TT</button>
            <button type="button" class="hva-btn hva-btn-purple" data-act="max-attrs" data-val="250">All Attr 250</button>
            <button type="button" class="hva-btn hva-btn-purple" data-act="max-attrs" data-val="550">All Cap 550</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Preset Kịch Bản 1-Chạm (Tự chụp Sandbox)</span></div>
          ${presetsHtml}
        </div>
      `;
    },

    tplItems() {
      const catalog = getAllCatalogItems();
      const q = adminRuntime.itemSearch.trim().toLowerCase();
      const rarities = ["all"].concat(
        typeof ITEM_RARITY_ORDER !== "undefined" ? ITEM_RARITY_ORDER : ["Phàm", "Hạ", "Trung", "Thượng", "Địa", "Thiên"]
      );

      const filtered = catalog.filter((it) => {
        if (adminRuntime.itemType !== "all" && it.type !== adminRuntime.itemType) return false;
        if (adminRuntime.itemRarity !== "all" && it.rarity !== adminRuntime.itemRarity) return false;
        if (q && !it.name.toLowerCase().includes(q) && !it.id.toLowerCase().includes(q)) return false;
        return true;
      });

      const rows = filtered
        .slice(0, 80)
        .map(
          (it) => `
          <div class="hva-item-row">
            <div class="hva-item-meta">
              <div class="hva-item-name">${escHtml(it.name)}</div>
              <div class="hva-item-sub">${escHtml(it.sub)} • <code>${escHtml(it.id)}</code></div>
            </div>
            <div class="hva-item-ops">
              <button type="button" class="hva-btn hva-btn-sm" data-act="give-item" data-id="${escHtml(it.id)}" data-qty="1">+1</button>
              ${
                it.type === "equipment"
                  ? `<button type="button" class="hva-btn hva-btn-sm hva-btn-gold" data-act="equip-item" data-id="${escHtml(it.id)}">Đeo</button>`
                  : `<button type="button" class="hva-btn hva-btn-sm hva-btn-gold" data-act="give-item" data-id="${escHtml(it.id)}" data-qty="5">+5</button>`
              }
            </div>
          </div>`
        )
        .join("");

      return `
        <div class="hva-card">
          <div class="hva-card-title"><span>Gói Cấp Nhanh</span></div>
          <div class="hva-grid-2">
            <button type="button" class="hva-btn hva-btn-purple" data-act="give-daogui">Full Bộ Đạo Quỷ + 2 Mảnh</button>
            <button type="button" class="hva-btn hva-btn-gold" data-act="give-kimdan">Đủ Nguyên Liệu Kim Đan</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title">
            <span>Danh Mục Vật Phẩm & Trang Bị</span>
            <span class="hva-pill">${filtered.length}/${catalog.length}</span>
          </div>
          <div class="hva-row">
            <input class="hva-input" id="hva-item-search" placeholder="Tìm theo tên hoặc id..." value="${escHtml(adminRuntime.itemSearch)}" />
          </div>
          <div class="hva-row">
            <select class="hva-select" data-change="item-type" style="flex:1">
              <option value="all" ${adminRuntime.itemType === "all" ? "selected" : ""}>Tất cả loại</option>
              <option value="equipment" ${adminRuntime.itemType === "equipment" ? "selected" : ""}>Trang bị</option>
              <option value="material" ${adminRuntime.itemType === "material" ? "selected" : ""}>Nguyên liệu</option>
              <option value="item" ${adminRuntime.itemType === "item" ? "selected" : ""}>Tiêu hao / SM</option>
            </select>
            <select class="hva-select" data-change="item-rarity" style="flex:1">
              ${rarities
                .map((r) => `<option value="${escHtml(r)}" ${adminRuntime.itemRarity === r ? "selected" : ""}>${r === "all" ? "Mọi phẩm chất" : escHtml(r)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="hva-list" id="hva-item-list">
            ${rows || `<div class="hva-item-sub">Không có vật phẩm khớp bộ lọc.</div>`}
          </div>
        </div>
      `;
    },

    tplWorld() {
      const st = getState() || {};
      const zones = typeof getMapZones === "function" ? getMapZones() : [];
      const monsters = getMonsterCatalog();
      const weathers = typeof WEATHER_DATA !== "undefined" ? Object.values(WEATHER_DATA) : [];
      const curW = st.weather && st.weather.id ? st.weather.id : "am-tram";
      const wdMeta = typeof WORLD_DECAY !== "undefined" ? WORLD_DECAY.getMeta() : { decay: 0, deaths: 0 };
      const hacActive = typeof WORLD_DECAY !== "undefined" && WORLD_DECAY.isHacTrieuActive(st);
      const organs = typeof ORGAN_IDS !== "undefined" ? ORGAN_IDS : [];
      const organVals = typeof ORGAN_SYSTEM !== "undefined" ? ORGAN_SYSTEM.getAll(st) : {};
      const sealed = typeof NGU_QUY_SYSTEM !== "undefined" ? NGU_QUY_SYSTEM.getSealed(st) : [];
      const quyPool = typeof QUY_DI_POOL !== "undefined" ? QUY_DI_POOL : [];

      return `
        <div class="hva-card">
          <div class="hva-card-title"><span>Bản Đồ & Chiến Đấu</span></div>
          <div class="hva-row">
            <div class="hva-field">
              <label>Dịch chuyển Khu Vực</label>
              <select class="hva-select" id="hva-zone-sel">
                ${zones.map((z, i) => `<option value="${i}" ${Number(st.zoneIndex) === i ? "selected" : ""}>T${z.minFloor || 1} • ${escHtml(z.name)}</option>`).join("")}
              </select>
            </div>
            <button type="button" class="hva-btn hva-btn-gold" data-act="tp-zone" style="align-self:flex-end">Đi tới</button>
          </div>
          <div class="hva-row">
            <div class="hva-field">
              <label>Gọi Quái / Boss</label>
              <select class="hva-select" id="hva-foe-sel">
                ${monsters.map((m) => `<option value="${escHtml(m.id)}">T${m.minFloor || 1} • ${escHtml(m.name)}</option>`).join("")}
              </select>
            </div>
            <button type="button" class="hva-btn hva-btn-purple" data-act="spawn-foe" style="align-self:flex-end">Gọi</button>
            <button type="button" class="hva-btn hva-btn-red" data-act="kill-foe" style="align-self:flex-end">1-Hit Kill</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Thời Tiết & Hứng Lôi Dịch</span></div>
          <div class="hva-row">
            ${weathers
              .map(
                (w) =>
                  `<button type="button" class="hva-btn hva-btn-sm ${curW === w.id ? "is-on" : ""}" data-act="set-weather" data-id="${escHtml(w.id)}">${escHtml(w.icon)} ${escHtml(w.name)}</button>`
              )
              .join("")}
          </div>
          <button type="button" class="hva-btn hva-btn-gold" data-act="trigger-loi">⚡ Bật ngay Minigame Hứng Lôi Dịch</button>
        </div>

        <div class="hva-card">
          <div class="hva-card-title">
            <span>Thế Giới Mục Rữa & Hắc Triều</span>
            <span class="hva-pill">${hacActive ? "Hắc Triều: ĐANG BẬT" : "Bình thường"}</span>
          </div>
          <div class="hva-row">
            <div class="hva-field">
              <label>Mục rữa (%)</label>
              <input class="hva-input" id="hva-wd-decay" type="number" min="0" max="100" value="${Number(wdMeta.decay || 0)}" />
            </div>
            <div class="hva-field">
              <label>Số lần chết</label>
              <input class="hva-input" id="hva-wd-deaths" type="number" min="0" value="${Number(wdMeta.deaths || 0)}" />
            </div>
            <button type="button" class="hva-btn hva-btn-gold" data-act="apply-wd" style="align-self:flex-end">Lưu</button>
          </div>
          <div class="hva-grid-2">
            <button type="button" class="hva-btn hva-btn-purple" data-act="hac-trieu" data-val="1">Bật Hắc Triều (6 lượt)</button>
            <button type="button" class="hva-btn" data-act="hac-trieu" data-val="0">Tắt Hắc Triều</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title">
            <span>Tổn Thương Ngũ Tạng</span>
            <button type="button" class="hva-btn hva-btn-sm hva-btn-green" data-act="heal-organs">Hồi hết</button>
          </div>
          <div class="hva-grid-3">
            ${organs
              .map((oid) => {
                const label = (typeof ORGAN_LABELS !== "undefined" && ORGAN_LABELS[oid]) || oid;
                const val = Number(organVals[oid] || 0);
                return `
                  <div class="hva-field">
                    <label>${escHtml(label)} (${val}%)</label>
                    <input class="hva-input" type="number" min="0" max="100" value="${val}" data-change="organ" data-id="${escHtml(oid)}" />
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title">
            <span>Ngự Quỷ (${sealed.length}/5)</span>
            <button type="button" class="hva-btn hva-btn-sm hva-btn-red" data-act="clear-nguquy">Xóa hết</button>
          </div>
          <div class="hva-row">
            <select class="hva-select" id="hva-quy-sel" style="flex:1">
              ${quyPool.map((q) => `<option value="${escHtml(q.id)}">[${escHtml(q.rank)}] ${escHtml(q.name)}</option>`).join("")}
            </select>
            <button type="button" class="hva-btn hva-btn-purple" data-act="add-nguquy">Giam ngay</button>
          </div>
          ${sealed
            .map(
              (s) => `
              <div class="hva-item-row">
                <div class="hva-item-meta">
                  <div class="hva-item-name">${escHtml(s.id)}</div>
                  <div class="hva-item-sub">Sống Lại (Phục Tô): ${s.revival}%</div>
                </div>
                <div class="hva-item-ops">
                  <button type="button" class="hva-btn hva-btn-sm" data-act="quy-rev" data-id="${escHtml(s.id)}" data-val="0">0%</button>
                  <button type="button" class="hva-btn hva-btn-sm hva-btn-red" data-act="quy-rev" data-id="${escHtml(s.id)}" data-val="85">85%</button>
                </div>
              </div>`
            )
            .join("")}
        </div>
      `;
    },

    tplFx() {
      return `
        <div class="hva-card">
          <div class="hva-card-title">
            <span>Test Cutscene Thăng Cấp (THANG_CAP_FX)</span>
            <button type="button" class="hva-btn hva-btn-sm ${adminRuntime.fpsDebug ? "is-on" : ""}" data-act="toggle-fps">FPS: ${adminRuntime.fpsDebug ? "BẬT" : "TẮT"}</button>
          </div>
          <div class="hva-grid-2">
            ${ADMIN_CONFIG.fxScenes
              .map(
                (s) =>
                  `<button type="button" class="hva-btn" data-act="play-fx" data-id="${escHtml(s.id)}">▶ ${escHtml(s.label)}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Overlay Quỷ Nhãn & Cờ Lần Đầu</span></div>
          <div class="hva-grid-3">
            <button type="button" class="hva-btn hva-btn-purple" data-act="test-quynhan" data-mode="show">👁 Hiện</button>
            <button type="button" class="hva-btn hva-btn-red" data-act="test-quynhan" data-mode="revival">👁 Phục Tô</button>
            <button type="button" class="hva-btn" data-act="test-quynhan" data-mode="hide">Ẩn nền</button>
          </div>
          <button type="button" class="hva-btn hva-btn-gold" data-act="reset-fx-flags">Reset cờ thangCapSeen & thongHuyetDone</button>
        </div>
      `;
    },

    tplSave() {
      const st = getState() || {};
      const hasSnap = ADMIN_ACTIONS.hasSnapshot();
      const summary = {
        started: st.started,
        isDead: st.isDead,
        branchId: st.branchId,
        realmIndex: st.realmIndex,
        xp: st.xp,
        hp: `${st.hp}/${st.maxHp}`,
        sanity: `${st.sanity}/${st.maxSanity}`,
        ghostTaint: st.ghostTaint,
        mutTaint: st.mutTaint,
        kimDanGrade: st.kimDanGrade,
        zoneIndex: st.zoneIndex,
        weather: st.weather ? st.weather.id : null,
        inventoryCount: Array.isArray(st.inventory) ? st.inventory.length : 0,
        equipped: st.equipped
      };

      return `
        <div class="hva-card">
          <div class="hva-card-title">
            <span>Sandbox Save (Đóng băng Save thật)</span>
            <span class="hva-pill">${hasSnap ? "Đã có Snapshot" : "Trống"}</span>
          </div>
          <div class="hva-grid-2">
            <button type="button" class="hva-btn hva-btn-gold" data-act="snap-save">📸 Chụp Snapshot</button>
            <button type="button" class="hva-btn hva-btn-green" data-act="snap-restore">↩ Trả về Save gốc</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Xuất / Nhập Save JSON</span></div>
          <textarea class="hva-textarea" id="hva-save-json" placeholder="Bấm Xuất JSON hoặc dán JSON Save vào đây..."></textarea>
          <div class="hva-grid-3">
            <button type="button" class="hva-btn" data-act="export-json">Xuất JSON</button>
            <button type="button" class="hva-btn hva-btn-gold" data-act="copy-json">Copy</button>
            <button type="button" class="hva-btn hva-btn-red" data-act="import-json">Nhập JSON</button>
          </div>
        </div>

        <div class="hva-card">
          <div class="hva-card-title"><span>Tóm Tắt gameState Hiện Tại</span></div>
          <pre class="hva-code">${escHtml(JSON.stringify(summary, null, 2))}</pre>
        </div>
      `;
    },

    handleBodyClick(e) {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;

      if (act === "toggle-god") ADMIN_ACTIONS.toggleGodMode();
      else if (act === "toggle-inf") ADMIN_ACTIONS.toggleInfiniteAction();
      else if (act === "fill-xp") ADMIN_ACTIONS.fillXp();
      else if (act === "full-restore") ADMIN_ACTIONS.fullRestore();
      else if (act === "apply-player-nums") {
        ADMIN_ACTIONS.patchPlayerNumbers({
          kimDanGrade: (ADMIN_UI.bodyEl.querySelector("#hva-kd-grade") || {}).value,
          ghostTaint: (ADMIN_UI.bodyEl.querySelector("#hva-ghost") || {}).value,
          mutTaint: (ADMIN_UI.bodyEl.querySelector("#hva-mut") || {}).value
        });
      } else if (act === "add-attr") ADMIN_ACTIONS.addAttrPoints(Number(btn.dataset.val) || 10);
      else if (act === "max-attrs") ADMIN_ACTIONS.maxAllAttrs(Number(btn.dataset.val) || 250);
      else if (act === "preset") ADMIN_ACTIONS.applyPreset(btn.dataset.id);
      else if (act === "give-item") ADMIN_ACTIONS.giveItem(btn.dataset.id, Number(btn.dataset.qty) || 1, false);
      else if (act === "equip-item") ADMIN_ACTIONS.giveItem(btn.dataset.id, 1, true);
      else if (act === "give-daogui") ADMIN_ACTIONS.giveDaoGuiPack();
      else if (act === "give-kimdan") ADMIN_ACTIONS.giveKimDanMats();
      else if (act === "tp-zone") {
        const sel = ADMIN_UI.bodyEl.querySelector("#hva-zone-sel");
        if (sel) ADMIN_ACTIONS.teleportZone(Number(sel.value));
      } else if (act === "spawn-foe") {
        const sel = ADMIN_UI.bodyEl.querySelector("#hva-foe-sel");
        if (sel) ADMIN_ACTIONS.spawnMonster(sel.value);
      } else if (act === "kill-foe") ADMIN_ACTIONS.killCurrentFoe();
      else if (act === "set-weather") ADMIN_ACTIONS.setWeather(btn.dataset.id, 8);
      else if (act === "trigger-loi") ADMIN_ACTIONS.triggerLoiMinigame();
      else if (act === "apply-wd") {
        const d = ADMIN_UI.bodyEl.querySelector("#hva-wd-decay");
        const k = ADMIN_UI.bodyEl.querySelector("#hva-wd-deaths");
        ADMIN_ACTIONS.setWorldDecay(d ? d.value : 0, k ? k.value : 0);
      } else if (act === "hac-trieu") ADMIN_ACTIONS.toggleHacTrieu(btn.dataset.val === "1");
      else if (act === "heal-organs") ADMIN_ACTIONS.healAllOrgans();
      else if (act === "add-nguquy") {
        const sel = ADMIN_UI.bodyEl.querySelector("#hva-quy-sel");
        if (sel) ADMIN_ACTIONS.addNguQuy(sel.value);
      } else if (act === "quy-rev") ADMIN_ACTIONS.setNguQuyRevival(btn.dataset.id, Number(btn.dataset.val));
      else if (act === "clear-nguquy") ADMIN_ACTIONS.clearNguQuy();
      else if (act === "play-fx") ADMIN_ACTIONS.playCutscene(btn.dataset.id);
      else if (act === "toggle-fps") ADMIN_ACTIONS.toggleFpsDebug();
      else if (act === "test-quynhan") ADMIN_ACTIONS.testQuyNhan(btn.dataset.mode);
      else if (act === "reset-fx-flags") ADMIN_ACTIONS.resetCutsceneFlags();
      else if (act === "snap-save") ADMIN_ACTIONS.saveSnapshot();
      else if (act === "snap-restore") ADMIN_ACTIONS.restoreSnapshot();
      else if (act === "export-json") {
        const ta = ADMIN_UI.bodyEl.querySelector("#hva-save-json");
        if (ta) ta.value = ADMIN_ACTIONS.exportSaveJson();
        ADMIN_UI.showToast("Đã xuất JSON Save.");
      } else if (act === "copy-json") {
        const ta = ADMIN_UI.bodyEl.querySelector("#hva-save-json");
        const txt = (ta && ta.value) || ADMIN_ACTIONS.exportSaveJson();
        if (ta && !ta.value) ta.value = txt;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => ADMIN_UI.showToast("Đã copy JSON vào clipboard."));
        } else {
          ADMIN_UI.showToast("Hãy chọn tay & copy từ ô JSON.");
        }
      } else if (act === "import-json") {
        const ta = ADMIN_UI.bodyEl.querySelector("#hva-save-json");
        ADMIN_ACTIONS.importSaveJson(ta ? ta.value : "");
      }
    },

    handleBodyChange(e) {
      const el = e.target;
      const ch = el && el.dataset ? el.dataset.change : "";
      if (ch === "branch") ADMIN_ACTIONS.setBranch(el.value);
      else if (ch === "realm") ADMIN_ACTIONS.setRealm(Number(el.value));
      else if (ch === "item-type") {
        adminRuntime.itemType = el.value;
        ADMIN_UI.renderBody();
      } else if (ch === "item-rarity") {
        adminRuntime.itemRarity = el.value;
        ADMIN_UI.renderBody();
      } else if (ch === "organ") {
        ADMIN_ACTIONS.setOrganDamage(el.dataset.id, Number(el.value));
      }
    },

    handleBodyInput(e) {
      if (e.target && e.target.id === "hva-item-search") {
        adminRuntime.itemSearch = e.target.value;
        const caret = e.target.selectionStart;
        ADMIN_UI.renderBody();
        const nextInput = ADMIN_UI.bodyEl.querySelector("#hva-item-search");
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(caret, caret); } catch (_) {}
        }
      }
    }
  };

  // Boot sau khi DOM sẵn sàng
  function boot() {
    ADMIN_UI.initTrigger();
    window.HV_ADMIN = {
      open: ADMIN_UI.open,
      close: ADMIN_UI.close,
      actions: ADMIN_ACTIONS
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
