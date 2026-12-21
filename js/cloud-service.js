const CLOUD_SERVICE = {
  _client: null,
  _authSub: null,
  _syncTimer: null,
  _debounceTimer: null,
  _onVisibilityChange: null,
  _listeners: new Set(),

  _session: null,
  _profile: null,
  _serverRevision: 0,
  _unlockedTitles: [],
  _equippedTitle: null,
  _pendingConflict: null,

  _dirty: false,
  _syncing: false,
  _suppressSaveHook: false,
  _lastSyncAttemptAt: 0,
  _lastSyncedAt: 0,
  _lastStatusMsg: "Chưa đăng nhập",
  _lastError: "",
  _lastStarted: false,
  _lastFloor: 1,
  _lastDaoGui: false,
  _lastDead: false,
  _deathSynced: false,

  _lbCache: new Map(),
  _firstsCache: { at: 0, data: [] },
  _fallenCache: { at: 0, data: [] },
  _titlesLoadedAt: 0,

  isConfigured() {
    if (typeof SUPABASE_CONFIG === "undefined") return false;
    const url = String(SUPABASE_CONFIG.url || "").trim();
    const key = String(SUPABASE_CONFIG.publishableKey || "").trim();
    return Boolean(
      url &&
      key &&
      url.startsWith("https://") &&
      !url.includes("DAN_API_URL") &&
      !key.includes("DAN_PUBLISHABLE_KEY") &&
      typeof window !== "undefined" &&
      window.supabase &&
      typeof window.supabase.createClient === "function"
    );
  },

  init() {
    if (this._client) return;
    if (typeof gameState !== "undefined" && gameState) {
      this._lastStarted = Boolean(gameState.started);
      this._lastFloor = this.getRealmFloor(gameState);
      this._lastDaoGui = this.detectIsDaoGui(gameState);
      this._lastDead = Boolean(gameState.isDead);
      this._deathSynced = false;
      this._unlockedTitles = Array.isArray(gameState.unlockedTitles) ? [...gameState.unlockedTitles] : [];
      this._equippedTitle = gameState.equippedTitle || null;
      this._serverRevision = Math.max(0, Number(gameState.cloudMeta?.revision) || 0);
      this._lastSyncedAt = Math.max(0, Number(gameState.cloudMeta?.lastSyncAt) || 0);
    }

    if (!this.isConfigured()) {
      this._lastStatusMsg = "Chưa cấu hình URL / Publishable Key trong js/supabase-config.js";
      this._emit();
      return;
    }

    this._client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    });

    const { data } = this._client.auth.onAuthStateChange((_event, session) => {
      this._session = session || null;
      window.setTimeout(() => {
        if (this._session) {
          this.hydrateAccount().catch((err) => this._setError(err));
        } else {
          this._clearSessionCache();
          this._lastStatusMsg = "Chưa đăng nhập";
          this._emit();
        }
      }, 0);
    });
    this._authSub = data?.subscription || null;

    this.loadTitleCatalog(false).catch(() => {});

    this._client.auth.getSession().then(({ data: sData }) => {
      if (sData?.session && !this._session) {
        this._session = sData.session;
        this.hydrateAccount().catch((err) => this._setError(err));
      }
    }).catch((err) => this._setError(err));

    const AUTO_SYNC_MS = 120000;
    const intervalMs = Math.min(AUTO_SYNC_MS, Number(SUPABASE_CONFIG.syncIntervalMs) || AUTO_SYNC_MS);
    this._syncTimer = window.setInterval(() => {
      if (!this._session || this._syncing) return;
      if (document.visibilityState !== "visible") return;
      if (typeof gameState !== "undefined" && gameState?.isDead) {
        if (!this._deathSynced) {
          this.notifyDeathToCloud(gameState.deathReason || "Tọa hóa");
        }
        return;
      }
      if (this._dirty && this._canSyncCurrentState()) {
        this.syncNow({ reason: "auto" });
      }
    }, intervalMs);

    this._onVisibilityChange = () => {
      if (document.visibilityState === "hidden" && this._session && this._dirty && this._canSyncCurrentState()) {
        this.syncNow({ reason: "hidden" });
      }
    };
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  },

  destroy() {
    if (this._syncTimer) {
      window.clearInterval(this._syncTimer);
      this._syncTimer = null;
    }
    if (this._debounceTimer) {
      window.clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    if (this._authSub) {
      this._authSub.unsubscribe();
      this._authSub = null;
    }
    if (this._onVisibilityChange) {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
      this._onVisibilityChange = null;
    }
    this._listeners.clear();
  },

  subscribe(fn) {
    if (typeof fn !== "function") return () => {};
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  _emit() {
    this._listeners.forEach((fn) => {
      try { fn(this.getSnapshot()); } catch (_) {}
    });
  },

  _notifyToast(kind, msg) {
    if (typeof triggerGameFeedback === "function") {
      triggerGameFeedback(kind, msg);
      return;
    }
    const toast = document.getElementById("nv-feedback-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(toast.__cloudTimer);
    toast.__cloudTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  },

  _setError(err) {
    const raw = err?.message || String(err || "Lỗi kết nối Cloud");
    this._lastError = raw;
    this._lastStatusMsg = `Lỗi: ${raw}`;
    this._emit();
  },

  _clearSessionCache() {
    this._profile = null;
    this._pendingConflict = null;
    this._dirty = false;
    this._deathSynced = false;
    this._lastError = "";
  },

  getSnapshot() {
    return {
      configured: this.isConfigured(),
      loggedIn: Boolean(this._session?.user),
      email: this._session?.user?.email || "",
      userId: this._session?.user?.id || null,
      daoHao: this._profile?.dao_hao || gameState?.cloudMeta?.daoHao || gameState?.characterName || "",
      isBanned: Boolean(this._profile?.is_banned),
      revision: this._serverRevision,
      lastSyncedAt: this._lastSyncedAt,
      dirty: this._dirty,
      syncing: this._syncing,
      statusMsg: this._lastStatusMsg,
      error: this._lastError,
      unlockedTitles: [...this._unlockedTitles],
      equippedTitle: this._equippedTitle,
      pendingConflict: this._pendingConflict
    };
  },

  _canSyncCurrentState(state = gameState) {
    return Boolean(state && state.started === true && !state.isDead);
  },

  getRealmFloor(state = gameState) {
    const idx = Math.max(0, Math.min(80, Math.floor(Number(state?.realmIndex) || 0)));
    return Math.floor(idx / 9) + 1;
  },

  computeRealmScore(state = gameState) {
    const idx = Math.max(0, Math.min(80, Math.floor(Number(state?.realmIndex) || 0)));
    const floor = Math.floor(idx / 9) + 1;
    const tier = (idx % 9) + 1;
    return floor * 100 + tier;
  },

  computeCombatPower(state = gameState) {
    if (!state) return 0;
    const idx = Math.max(0, Math.min(80, Math.floor(Number(state.realmIndex) || 0)));
    const tier = idx + 1;
    const floor = Math.floor(idx / 9) + 1;
    const a = state.attrs || {};
    const statSum =
      (Number(a.canCot) || 0) * 10 +
      (Number(a.linhLuc) || 0) * 12 +
      (Number(a.triTue) || 0) * 10 +
      (Number(a.sucManh) || 0) * 12 +
      (Number(a.tocDo) || 0) * 10 +
      (Number(a.mayMan) || 0) * 6;
    const vitalSum = Math.round(
      (Number(state.maxHp) || 0) * 1.2 +
      (Number(state.maxSanity) || 0) * 0.8 +
      (Number(state.branchMaxCore) || 0) * 1.5
    );
    const gradeMap = {
      default: 150,
      "nhan-dao": 250,
      "dia-dao": 500,
      "thien-dao": 900,
      "quy-di": 1100,
      "me-vong": 1300
    };
    const gradeBonus = gradeMap[state.kimDanGrade] || 0;
    const equipBonus = (state.equipped?.weapon ? 150 : 0) + (state.equipped?.artifact ? 180 : 0);
    const realmBonus = tier * 120 + (floor - 1) * 350;
    const rawPower = realmBonus + statSum + vitalSum + gradeBonus + equipBonus;
    let derivedMult = 1;
    if (typeof ATTR_SYSTEM !== "undefined" && typeof ATTR_SYSTEM.getDerived === "function") {
      const d = ATTR_SYSTEM.getDerived(state);
      const critFactor = d.critChance * (d.critDmgMult - 1) * 0.45;
      const survivalFactor = d.armorPct * 0.35 + d.dodgeChance * 0.35 + d.taintResist * 0.12;
      const offenseFactor = d.comboChance * 0.28 + d.smDmgBonus * 0.14;
      derivedMult = 1 + Math.min(0.65, critFactor + survivalFactor + offenseFactor);
    }
    return Math.max(0, Math.min(999999999, Math.round(rawPower * derivedMult)));
  },

  detectIsDaoGui(state = gameState) {
    if (!state) return false;
    if (state.nguyenAnhChoice === "absorb") return true;
    if (state.kimDanGrade === "quy-di" || state.kimDanGrade === "me-vong") return true;
    if (state.innateTrait?.id === "tam-so-thien-tuong") return true;
    if (Number(state.dangGiaiCount || 0) > 0) return true;
    if (typeof DAOGUI_CONFIG !== "undefined" && DAOGUI_CONFIG.itemIds) {
      const ids = [DAOGUI_CONFIG.itemIds.scripture, DAOGUI_CONFIG.itemIds.mask, DAOGUI_CONFIG.itemIds.sword];
      const inv = Array.isArray(state.inventory) ? state.inventory : [];
      const eq = [state.equipped?.weapon, state.equipped?.artifact];
      if (ids.some((id) => id && (inv.includes(id) || eq.includes(id)))) return true;
    }
    return false;
  },

  buildSyncPayload(state = gameState) {
    const compact = {
      ...state,
      logs: Array.isArray(state.logs) ? state.logs.slice(0, 80) : []
    };
    const worldDecay = typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.getMeta === "function"
      ? WORLD_DECAY.getMeta()
      : (state.worldDecay || null);
    return {
      ...compact,
      worldDecay,
      branch: String(state.branchId || "luyen-khi"),
      realmScore: this.computeRealmScore(state),
      combatPower: this.computeCombatPower(state),
      isDaoGui: this.detectIsDaoGui(state),
      equippedTitle: this._equippedTitle || state.equippedTitle || null
    };
  },

  async notifyDeathToCloud(reason = "Tọa hóa") {
    if (!this._client || !this._session?.user || this._deathSynced) return;
    try {
      const { data, error } = await this._client.rpc("mark_player_dead_leaderboard", {
        p_reason: String(reason || "Tọa hóa")
      });
      if (error) throw error;
      if (data && typeof data.revision === "number" && data.revision > this._serverRevision) {
        this._serverRevision = data.revision;
      }
      this._deathSynced = true;
      this._dirty = false;
      this._lbCache.clear();
      this._persistMetaToLocal();
      this._lastStatusMsg = "Đã tọa hóa — rời Thiên Bảng";
      this._emit();
    } catch (_) {}
  },

  onLocalSave(savedState) {
    if (this._suppressSaveHook || !savedState) return;
    const started = Boolean(savedState.started);
    const isDead = Boolean(savedState.isDead);
    const floor = this.getRealmFloor(savedState);
    const isDaoGui = this.detectIsDaoGui(savedState);

    const justDied = !this._lastDead && isDead;
    const justStartedNewRun = !this._lastStarted && started && !isDead;
    const brokeMajorRealm = started && !isDead && floor > this._lastFloor;
    const gainedDaoGui = started && !isDead && !this._lastDaoGui && isDaoGui;

    if (!isDead) {
      this._deathSynced = false;
    }

    this._lastStarted = started;
    this._lastDead = isDead;
    this._lastFloor = floor;
    this._lastDaoGui = isDaoGui;

    if (justDied) {
      this.notifyDeathToCloud(savedState.deathReason || "Tọa hóa");
      return;
    }

    if (this._canSyncCurrentState(savedState)) {
      this._dirty = true;
      if (this._session && (justStartedNewRun || brokeMajorRealm || gainedDaoGui)) {
        this._scheduleSyncSoon(justStartedNewRun ? 1500 : 2500);
      }
    }
  },

  _scheduleSyncSoon(delayMs = 2000) {
    if (this._debounceTimer) window.clearTimeout(this._debounceTimer);
    this._debounceTimer = window.setTimeout(() => {
      this._debounceTimer = null;
      if (this._session && this._canSyncCurrentState()) {
        this.syncNow({ reason: "milestone" });
      }
    }, delayMs);
  },

  _persistMetaToLocal() {
    if (typeof gameState === "undefined" || !gameState) return;
    gameState.equippedTitle = this._equippedTitle || null;
    gameState.unlockedTitles = [...this._unlockedTitles];
    gameState.cloudMeta = {
      revision: this._serverRevision,
      lastSyncAt: this._lastSyncedAt,
      userId: this._session?.user?.id || null,
      daoHao: this._profile?.dao_hao || gameState.cloudMeta?.daoHao || ""
    };
    this._suppressSaveHook = true;
    try {
      if (typeof saveGameState === "function") saveGameState(gameState);
    } finally {
      this._suppressSaveHook = false;
    }
    if (typeof render === "function") render();
  },

  async signUp(email, password) {
    if (!this._client) return { ok: false, message: "Chưa cấu hình Supabase." };
    this._lastError = "";
    const { data, error } = await this._client.auth.signUp({
      email: String(email || "").trim(),
      password: String(password || "")
    });
    if (error) return { ok: false, message: error.message };
    if (!data?.session) {
      return { ok: true, message: "Đăng ký xong. Hãy xác nhận email rồi đăng nhập (hoặc tắt Confirm email trong Supabase)." };
    }
    return { ok: true, message: "Đăng ký & đăng nhập thành công!" };
  },

  async signIn(email, password) {
    if (!this._client) return { ok: false, message: "Chưa cấu hình Supabase." };
    this._lastError = "";
    const { error } = await this._client.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || "")
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Đăng nhập thành công!" };
  },

  async signOut() {
    if (!this._client) return;
    await this._client.auth.signOut();
    this._clearSessionCache();
    this._lastStatusMsg = "Đã đăng xuất";
    this._emit();
  },

  async hydrateAccount() {
    if (!this._client || !this._session?.user) return;
    const uid = this._session.user.id;
    this._lastStatusMsg = "Đang tải dữ liệu Cloud...";
    this._lastError = "";
    this._emit();

    this.loadTitleCatalog(false).catch(() => {});

    const [profileRes, titlesRes, saveRes] = await Promise.all([
      this._client.from("profiles").select("dao_hao, is_banned").eq("id", uid).maybeSingle(),
      this._client.from("user_titles").select("title_id").eq("user_id", uid),
      this._client.from("player_saves").select("save_data, save_version, revision, last_sync_at").eq("user_id", uid).maybeSingle()
    ]);

    if (profileRes.error) throw profileRes.error;
    if (titlesRes.error) throw titlesRes.error;
    if (saveRes.error) throw saveRes.error;

    this._profile = profileRes.data || { dao_hao: "", is_banned: false };
    this._unlockedTitles = Array.isArray(titlesRes.data) ? titlesRes.data.map((r) => r.title_id) : [];

    const cloudSave = saveRes.data || null;
    if (cloudSave) {
      this._serverRevision = Math.max(0, Number(cloudSave.revision) || 0);
      this._lastSyncedAt = cloudSave.last_sync_at ? Date.parse(cloudSave.last_sync_at) || 0 : 0;
      const cloudEq = cloudSave.save_data?.equippedTitle || null;
      this._equippedTitle = cloudEq && this._unlockedTitles.includes(cloudEq) ? cloudEq : null;
      if (cloudSave.save_data?.worldDecay && typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.mergeMeta === "function") {
        WORLD_DECAY.mergeMeta(cloudSave.save_data.worldDecay);
      }
    } else {
      this._serverRevision = 0;
      this._equippedTitle = null;
    }

    const localHasRun = this._canSyncCurrentState(gameState);
    const localIsDead = Boolean(gameState?.isDead);
    const cloudIsDead = Boolean(cloudSave?.save_data?.isDead);
    const localRev = Math.max(0, Number(gameState?.cloudMeta?.revision) || 0);
    const sameUser = gameState?.cloudMeta?.userId === uid;

    if (!cloudSave) {
      this._persistMetaToLocal();
      if (localIsDead) {
        this.notifyDeathToCloud(gameState.deathReason || "Tọa hóa");
      } else if (localHasRun) {
        await this.syncNow({ reason: "initial", force: true });
      } else {
        this._lastStatusMsg = "Sẵn sàng đồng bộ khi Nhập Đạo";
      }
    } else if (localIsDead) {
      if (!cloudIsDead && sameUser && this._serverRevision > localRev) {
        this.applyCloudSave(cloudSave);
        this._lastStatusMsg = "Đã khôi phục nhân vật từ Cloud";
      } else {
        this._persistMetaToLocal();
        if (!cloudIsDead) {
          this.notifyDeathToCloud(gameState.deathReason || "Tọa hóa");
        } else {
          this._deathSynced = true;
          this._lastStatusMsg = "Đã tọa hóa — rời Thiên Bảng";
        }
      }
    } else if (cloudIsDead) {
      this._persistMetaToLocal();
      if (localHasRun) {
        await this.syncNow({ reason: "new_run", force: true });
      } else {
        this._lastStatusMsg = "Sẵn sàng đồng bộ khi Nhập Đạo";
      }
    } else if (!localHasRun) {
      this.applyCloudSave(cloudSave);
      this._lastStatusMsg = "Đã tải nhân vật từ Cloud";
    } else if (sameUser && localRev === this._serverRevision) {
      this._persistMetaToLocal();
      this._lastStatusMsg = "Đã đồng bộ với Cloud";
      if (this._dirty) this.syncNow({ reason: "login_dirty" });
    } else {
      this._pendingConflict = {
        serverRevision: this._serverRevision,
        serverSaveData: cloudSave.save_data,
        lastSyncAt: cloudSave.last_sync_at
      };
      this._persistMetaToLocal();
      this._lastStatusMsg = "Phát hiện xung đột save giữa máy này và Cloud";
    }

    this._emit();
  },

  applyCloudSave(cloudRow) {
    if (!cloudRow || !cloudRow.save_data || typeof localStorage === "undefined") return;
    const raw = cloudRow.save_data;
    if (raw.worldDecay && typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.mergeMeta === "function") {
      WORLD_DECAY.mergeMeta(raw.worldDecay);
    }
    const nextRev = Math.max(0, Number(cloudRow.revision ?? cloudRow.serverRevision) || 0);
    const nextSyncAt = cloudRow.last_sync_at || cloudRow.lastSyncAt
      ? Date.parse(cloudRow.last_sync_at || cloudRow.lastSyncAt) || Date.now()
      : Date.now();
    const eqTitle = raw.equippedTitle && this._unlockedTitles.includes(raw.equippedTitle) ? raw.equippedTitle : null;

    const mergedRaw = {
      ...raw,
      equippedTitle: eqTitle,
      unlockedTitles: [...this._unlockedTitles],
      cloudMeta: {
        revision: nextRev,
        lastSyncAt: nextSyncAt,
        userId: this._session?.user?.id || null,
        daoHao: this._profile?.dao_hao || raw.characterName || ""
      }
    };

    this._suppressSaveHook = true;
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(mergedRaw));
      if (typeof loadGameState === "function") {
        gameState = loadGameState();
      }
    } finally {
      this._suppressSaveHook = false;
    }

    this._serverRevision = nextRev;
    this._lastSyncedAt = nextSyncAt;
    this._equippedTitle = eqTitle;
    this._pendingConflict = null;
    this._dirty = false;
    this._lastStarted = Boolean(gameState.started);
    this._lastDead = Boolean(gameState.isDead);
    this._deathSynced = false;
    this._lastFloor = this.getRealmFloor(gameState);
    this._lastDaoGui = this.detectIsDaoGui(gameState);

    if (typeof syncCharNameInputs === "function") syncCharNameInputs(gameState.characterName || "");
    if (typeof render === "function") render();
    this._emit();
  },

  async resolveConflict(choice) {
    if (!this._pendingConflict) return;
    if (choice === "cloud") {
      this.applyCloudSave({
        save_data: this._pendingConflict.serverSaveData,
        revision: this._pendingConflict.serverRevision,
        last_sync_at: this._pendingConflict.lastSyncAt
      });
      this._lastStatusMsg = "Đã giữ bản lưu từ Cloud";
      this._notifyToast("cloud", "Đã tải bản Cloud về máy.");
      this._emit();
      return;
    }
    if (choice === "local") {
      this._serverRevision = this._pendingConflict.serverRevision;
      this._pendingConflict = null;
      await this.syncNow({ reason: "conflict_local", force: true });
    }
  },

  async syncNow({ reason = "manual", force = false } = {}) {
    if (!this._client || !this._session?.user) {
      return { status: "UNAUTHORIZED" };
    }
    if (this._pendingConflict && !force) {
      return { status: "CONFLICT" };
    }
    if (!this._canSyncCurrentState(gameState)) {
      this._lastStatusMsg = "Chỉ đồng bộ khi nhân vật đang sống";
      this._emit();
      return { status: "SKIPPED" };
    }
    if (this._syncing) return { status: "BUSY" };

    const now = Date.now();
    const minRetry = Number(SUPABASE_CONFIG.minRetryMs) || 16000;
    if (!force && now - this._lastSyncAttemptAt < minRetry) {
      const waitSec = Math.ceil((minRetry - (now - this._lastSyncAttemptAt)) / 1000);
      this._lastStatusMsg = `Chờ ${waitSec}s để đồng bộ lại`;
      if (reason === "milestone") this._scheduleSyncSoon((waitSec + 1) * 1000);
      this._emit();
      return { status: "RATE_LIMITED", retry_after_sec: waitSec };
    }

    this._syncing = true;
    this._lastSyncAttemptAt = now;
    this._lastError = "";
    this._lastStatusMsg = "Đang đồng bộ Cloud...";
    this._emit();

    try {
      const payload = this.buildSyncPayload(gameState);
      const { data, error } = await this._client.rpc("sync_player_save", {
        p_save_data: payload,
        p_save_version: Number(SUPABASE_CONFIG.saveVersion) || 1,
        p_expected_revision: this._serverRevision
      });
      if (error) throw error;

      const res = data || {};
      if (res.status === "OK") {
        this._serverRevision = Math.max(0, Number(res.revision) || this._serverRevision + 1);
        this._lastSyncedAt = res.synced_at ? Date.parse(res.synced_at) || Date.now() : Date.now();
        this._dirty = false;
        this._lbCache.clear();
        this._firstsCache.at = 0;

        const newTitles = Array.isArray(res.unlocked_titles) ? res.unlocked_titles : [];
        const newFirsts = Array.isArray(res.server_firsts_claimed) ? res.server_firsts_claimed : [];
        if (newTitles.length > 0) {
          this._unlockedTitles = Array.from(new Set([...this._unlockedTitles, ...newTitles]));
          newTitles.forEach((tid) => {
            const def = typeof TITLES_CONFIG !== "undefined" ? TITLES_CONFIG.getById(tid) : null;
            const prefix = newFirsts.includes(tid) ? "★ ĐỘC BẢN TOÀN SERVER" : "Mở khóa Danh Hiệu";
            this._notifyToast("cloud", `${prefix}: ${def ? def.name : tid}`);
          });
        } else if (reason === "manual") {
          this._notifyToast("cloud", "Đã đồng bộ save lên Cloud.");
        }

        this._persistMetaToLocal();
        this._lastStatusMsg = "Đồng bộ thành công";
      } else if (res.status === "CONFLICT") {
        this._pendingConflict = {
          serverRevision: res.server_revision,
          serverSaveData: res.server_save_data,
          lastSyncAt: res.last_sync_at
        };
        this._lastStatusMsg = "Xung đột save giữa 2 thiết bị — hãy chọn bản giữ lại";
      } else if (res.status === "RATE_LIMITED") {
        const sec = Number(res.retry_after_sec) || 15;
        this._lastStatusMsg = `Thao tác nhanh quá, thử lại sau ${sec}s`;
        if (reason === "milestone") this._scheduleSyncSoon((sec + 1) * 1000);
      } else {
        this._lastStatusMsg = `Không thể đồng bộ (${res.status || "ERROR"})`;
      }
      return res;
    } catch (err) {
      this._setError(err);
      return { status: "ERROR", message: err?.message || String(err) };
    } finally {
      this._syncing = false;
      this._emit();
    }
  },

  async equipTitle(titleId) {
    if (!this._client || !this._session?.user) {
      return { status: "UNAUTHORIZED", message: "Cần đăng nhập Cloud để đeo danh hiệu." };
    }
    const cleanId = titleId ? String(titleId) : null;
    try {
      const { data, error } = await this._client.rpc("equip_title", { p_title_id: cleanId });
      if (error) throw error;
      if (data?.status === "OK") {
        this._equippedTitle = data.equipped_title_id || null;
        if (typeof data.revision === "number") {
          this._serverRevision = data.revision;
        }
        this._lbCache.clear();
        this._persistMetaToLocal();
        const def = cleanId && typeof TITLES_CONFIG !== "undefined" ? TITLES_CONFIG.getById(cleanId) : null;
        this._notifyToast("cloud", def ? `Đã trang bị: ${def.name}` : "Đã tháo danh hiệu.");
        this._emit();
      }
      return data || { status: "ERROR" };
    } catch (err) {
      this._setError(err);
      return { status: "ERROR", message: err?.message || String(err) };
    }
  },

  async setDaoHao(newName) {
    if (!this._client || !this._session?.user) {
      return { status: "UNAUTHORIZED", message: "Cần đăng nhập để đặt Đạo Hiệu Cloud." };
    }
    try {
      const { data, error } = await this._client.rpc("set_dao_hao", { p_new_name: String(newName || "") });
      if (error) throw error;
      if (data?.status === "OK") {
        this._profile = { ...(this._profile || {}), dao_hao: data.dao_hao };
        gameState.characterName = data.dao_hao;
        if (typeof syncCharNameInputs === "function") syncCharNameInputs(data.dao_hao);
        this._lbCache.clear();
        this._firstsCache.at = 0;
        this._persistMetaToLocal();
        this._notifyToast("cloud", `Đạo hiệu Cloud: ${data.dao_hao}`);
        this._emit();
      }
      return data || { status: "ERROR" };
    } catch (err) {
      this._setError(err);
      return { status: "ERROR", message: err?.message || String(err) };
    }
  },

  async redeemGiftcode(rawCode) {
    if (!this._client || !this._session?.user) {
      return { ok: false, error: "Cần đăng nhập Cloud để nhận Giftcode." };
    }
    if (!this._canSyncCurrentState(gameState)) {
      return { ok: false, error: "Hãy Nhập Đạo (nhân vật đang sống) trước khi nhận quà." };
    }
    if (typeof HVTD_GIFTCODE === "undefined" || typeof HVTD_GIFTCODE.redeem !== "function") {
      return { ok: false, error: "Thiếu module js/giftcode-client.js." };
    }
    const res = await HVTD_GIFTCODE.redeem(
      this._client,
      rawCode,
      gameState,
      typeof addLog === "function" ? addLog : null
    );
    if (!res.ok) return res;

    const payload = res.data?.reward_payload || {};
    if (!Array.isArray(res.summary)) res.summary = [];

    const ltGain = Math.max(0, Math.floor(Number(payload.linhThach ?? payload.linh_thach) || 0));
    const alreadyHasLt = Boolean(res._linhThachApplied) || res.summary.some((s) => /linh thạch/i.test(String(s)));
    if (ltGain > 0 && !alreadyHasLt) {
      if (typeof ECONOMY_HELPERS !== "undefined" && typeof ECONOMY_HELPERS.addLinhThach === "function") {
        ECONOMY_HELPERS.addLinhThach(gameState, ltGain);
      } else {
        gameState.linhThach = Math.max(0, Math.floor(Number(gameState.linhThach || 0))) + ltGain;
      }
      res._linhThachApplied = true;
      res.summary.push(`+${ltGain.toLocaleString("vi-VN")} Linh Thạch`);
      if (typeof addLog === "function") {
        addLog(`[Giftcode ${res.data.code}] Nhận thêm +${ltGain.toLocaleString("vi-VN")} Linh Thạch!`);
      }
      if (typeof saveGameState === "function") saveGameState(gameState);
    }

    const tid = payload.titleId;
    if (typeof tid === "string" && tid.trim()) {
      this._unlockedTitles = Array.from(new Set([...this._unlockedTitles, tid.trim()]));
      this._persistMetaToLocal();
    }
    this._dirty = true;
    if (typeof COMBAT_SFX !== "undefined" && typeof COMBAT_SFX.play === "function") {
      COMBAT_SFX.play("victory");
    }
    this._notifyToast("loot", `Nhận Giftcode ${res.data.code}: ${res.summary.join(", ") || res.data.title}`);
    this._emit();
    if (typeof render === "function") render();
    this._scheduleSyncSoon(800);
    return res;
  },

  async getLeaderboard({ sortBy = "realm_score", branch = null, limit = 50, force = false } = {}) {
    if (!this._client) return { top: [], me: null, error: "Chưa cấu hình Supabase." };
    const cacheKey = `${sortBy}:${branch || "all"}:${limit}`;
    const cached = this._lbCache.get(cacheKey);
    const ttl = Number(SUPABASE_CONFIG.leaderboardCacheMs) || 60000;
    if (!force && cached && Date.now() - cached.at < ttl) {
      return cached.data;
    }

    const { data, error } = await this._client.rpc("get_leaderboard", {
      p_sort_by: sortBy,
      p_branch_filter: branch || null,
      p_limit: limit
    });
    if (error) throw error;
    const payload = data || { top: [], me: null };
    this._lbCache.set(cacheKey, { at: Date.now(), data: payload });
    return payload;
  },

  async loadTitleCatalog(force = false) {
    if (!this._client || typeof TITLES_CONFIG === "undefined" || typeof TITLES_CONFIG.mergeRemote !== "function") return [];
    const ttl = Number(TITLES_CONFIG.CACHE_TTL_MS) || 600000;
    if (!force && this._titlesLoadedAt > 0 && Date.now() - this._titlesLoadedAt < ttl) {
      return TITLES_CONFIG.list;
    }
    try {
      let rows = null;
      const rpcRes = await this._client.rpc("get_public_titles");
      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        rows = rpcRes.data;
      } else {
        const tblRes = await this._client.from("title_rules").select("*");
        if (!tblRes.error && Array.isArray(tblRes.data)) rows = tblRes.data;
      }
      if (Array.isArray(rows)) {
        this._titlesLoadedAt = Date.now();
        TITLES_CONFIG.mergeRemote(rows, true);
        this._emit();
        if (typeof render === "function") render();
      }
    } catch (_) {}
    return TITLES_CONFIG.list;
  },

  async getServerFirsts(force = false) {
    if (!this._client) return [];
    const ttl = Number(SUPABASE_CONFIG.leaderboardCacheMs) || 60000;
    if (!force && this._firstsCache.at > 0 && Date.now() - this._firstsCache.at < ttl) {
      return this._firstsCache.data;
    }
    const { data, error } = await this._client
      .from("server_firsts")
      .select("milestone_id, dao_hao, branch, realm_score, achieved_at")
      .order("achieved_at", { ascending: true });
    if (error) throw error;
    this._firstsCache = { at: Date.now(), data: Array.isArray(data) ? data : [] };
    return this._firstsCache.data;
  },

  async getFallenLeaderboard(force = false, limit = 40) {
    if (!this._client) return [];
    const ttl = 120000;
    if (!force && this._fallenCache.at > 0 && Date.now() - this._fallenCache.at < ttl) {
      return this._fallenCache.data;
    }
    let rows = null;
    const rpcRes = await this._client.rpc("get_fallen_leaderboard", { p_limit: limit });
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      rows = rpcRes.data;
    } else {
      const tblRes = await this._client
        .from("fallen_leaderboard")
        .select("user_id, dao_hao, realm_index, branch_id, death_reason, died_at")
        .order("died_at", { ascending: false })
        .limit(limit);
      if (tblRes.error) throw tblRes.error;
      rows = Array.isArray(tblRes.data) ? tblRes.data : [];
    }
    this._fallenCache = { at: Date.now(), data: rows };
    return rows;
  }
};
