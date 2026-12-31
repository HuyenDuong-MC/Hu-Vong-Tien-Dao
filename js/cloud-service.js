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
  _dirtyVersion: 0,
  _syncing: false,
  _hydrating: false,
  _hydratedUid: null,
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
  _deathSyncing: false,
  _redeeming: false,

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

    const { data } = this._client.auth.onAuthStateChange((event, session) => {
      this._session = session || null;
      if (event === "TOKEN_REFRESHED") {
        return;
      }
      if (!this._session) {
        this._hydratedUid = null;
        window.setTimeout(() => {
          if (!this._session) {
            this._clearSessionCache();
            this._lastStatusMsg = "Chưa đăng nhập";
            this._emit();
          }
        }, 0);
        return;
      }
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        const nextUid = this._session.user?.id || null;
        if (nextUid && nextUid !== this._hydratedUid) {
          window.setTimeout(() => {
            if (this._session?.user?.id === nextUid && this._hydratedUid !== nextUid) {
              this.hydrateAccount().catch((err) => this._setError(err));
            }
          }, 0);
        }
      }
    });
    this._authSub = data?.subscription || null;

    this.loadTitleCatalog(false).catch(() => {});

    this._client.auth.getSession().then(({ data: sData }) => {
      const nextUid = sData?.session?.user?.id || null;
      if (sData?.session && nextUid && !this._session) {
        this._session = sData.session;
        if (this._hydratedUid !== nextUid) {
          this.hydrateAccount().catch((err) => this._setError(err));
        }
      }
    }).catch((err) => this._setError(err));

    const AUTO_SYNC_MS = 120000;
    const intervalMs = Math.min(AUTO_SYNC_MS, Number(SUPABASE_CONFIG.syncIntervalMs) || AUTO_SYNC_MS);
    this._syncTimer = window.setInterval(() => {
      if (!this._session || this._syncing) return;
      if (document.visibilityState !== "visible") return;
      if (typeof gameState !== "undefined" && gameState?.isDead) {
        if (!this._deathSynced && !this._deathSyncing) {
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
    if (this._debounceTimer) {
      if (typeof window !== "undefined" && typeof window.clearTimeout === "function") {
        window.clearTimeout(this._debounceTimer);
      } else {
        clearTimeout(this._debounceTimer);
      }
      this._debounceTimer = null;
    }
    this._profile = null;
    this._hydratedUid = null;
    this._serverRevision = 0;
    this._lastSyncedAt = 0;
    this._unlockedTitles = [];
    this._equippedTitle = null;
    this._pendingConflict = null;
    this._dirty = false;
    this._dirtyVersion += 1;
    this._deathSynced = false;
    this._deathSyncing = false;
    this._redeeming = false;
    this._lastError = "";
    this._lbCache.clear();
    this._firstsCache = { at: 0, data: [] };
    this._fallenCache = { at: 0, data: [] };
    if (typeof MARKET_SERVICE !== "undefined" && MARKET_SERVICE) {
      MARKET_SERVICE._overview = { listings: [], my_listings: [], offers_in: [], offers_out: [], mail: [] };
      MARKET_SERVICE._lastLoadedAt = 0;
      MARKET_SERVICE._lastError = "";
    }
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
    let cloned;
    try {
      cloned = JSON.parse(JSON.stringify(state || {}));
    } catch (_) {
      cloned = { ...(state || {}) };
      if (cloned.activeScenario && typeof cloned.activeScenario === "object") {
        cloned.activeScenario = { ...cloned.activeScenario };
      }
    }
    cloned.logs = Array.isArray(cloned.logs) ? cloned.logs.slice(0, 80) : [];
    if (typeof sanitizeClearedChunksMap === "function") {
      cloned.clearedChunks = sanitizeClearedChunksMap(cloned.clearedChunks, Date.now());
    }
    if (typeof sanitizeWildPoisMap === "function") {
      const cycle = typeof getWildDecayCycle === "function"
        ? getWildDecayCycle({ ...cloned })
        : Math.max(0, Math.floor(Number(cloned.wildDecayCycle) || 0));
      cloned.wildPois = sanitizeWildPoisMap(cloned.wildPois, cycle);
    }
    delete cloned._pendingWildMobClear;
    if (cloned.activeScenario && typeof cloned.activeScenario === "object") {
      delete cloned.activeScenario._fxPending;
    }
    const worldDecay = typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.getMeta === "function"
      ? WORLD_DECAY.getMeta()
      : (cloned.worldDecay || null);
    delete cloned.saveEpoch;
    return {
      ...cloned,
      save_epoch: typeof SAVE_EPOCH !== "undefined" ? SAVE_EPOCH : (cloned.save_epoch || ""),
      betaSaveEpoch: typeof BETA_SAVE_EPOCH !== "undefined" ? BETA_SAVE_EPOCH : (Math.floor(Number(state?.saveEpoch) || 0)),
      worldDecay,
      branch: String(cloned.branchId || "luyen-khi"),
      realmScore: this.computeRealmScore(state),
      combatPower: this.computeCombatPower(state),
      isDaoGui: this.detectIsDaoGui(state),
      equippedTitle: this._equippedTitle || cloned.equippedTitle || null
    };
  },

  async notifyDeathToCloud(reason = "Tọa hóa") {
    if (!this._client || !this._session?.user || this._deathSynced || this._deathSyncing) return;
    this._deathSyncing = true;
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
    } catch (err) {
      this._setError(err);
    } finally {
      this._deathSyncing = false;
    }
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
      this._dirtyVersion += 1;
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
    const prevMeta = gameState.cloudMeta && typeof gameState.cloudMeta === "object" ? gameState.cloudMeta : {};
    gameState.equippedTitle = this._equippedTitle || null;
    gameState.unlockedTitles = [...this._unlockedTitles];
    gameState.cloudMeta = {
      ...prevMeta,
      revision: this._serverRevision,
      lastSyncAt: this._lastSyncedAt,
      userId: this._session?.user?.id || null,
      daoHao: this._profile?.dao_hao || prevMeta.daoHao || ""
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
    this._session = null;
    this._clearSessionCache();
    this._lastStatusMsg = "Đã đăng xuất";
    this._emit();
  },

  async hydrateAccount() {
    if (!this._client || !this._session?.user) return;
    if (this._hydrating) return;
    const uid = this._session.user.id;
    if (!uid) return;
    this._hydrating = true;
    this._lastStatusMsg = "Đang tải dữ liệu Cloud...";
    this._lastError = "";
    this._emit();

    try {
      this.loadTitleCatalog(false).catch(() => {});

      const [profileRes, titlesRes, saveRes] = await Promise.all([
        this._client.from("profiles").select("dao_hao, is_banned").eq("id", uid).maybeSingle(),
        this._client.from("user_titles").select("title_id").eq("user_id", uid),
        this._client.from("player_saves").select("save_data, save_version, revision, last_sync_at").eq("user_id", uid).maybeSingle()
      ]);

      if (this._session?.user?.id !== uid) return;

      if (profileRes.error) throw profileRes.error;
      if (titlesRes.error) throw titlesRes.error;
      if (saveRes.error) throw saveRes.error;

      this._profile = profileRes.data || { dao_hao: "", is_banned: false };
      this._unlockedTitles = Array.isArray(titlesRes.data) ? titlesRes.data.map((r) => r.title_id) : [];

      const cloudSave = saveRes.data || null;
      const cloudRev = cloudSave ? Math.max(0, Number(cloudSave.revision) || 0) : 0;
      const cloudSyncAt = cloudSave?.last_sync_at ? Date.parse(cloudSave.last_sync_at) || 0 : 0;
      const cloudEq = cloudSave?.save_data?.equippedTitle || null;
      const nextEqTitle = cloudSave && cloudEq && this._unlockedTitles.includes(cloudEq) ? cloudEq : null;

      const adoptCloudMeta = () => {
        this._serverRevision = cloudRev;
        this._lastSyncedAt = cloudSyncAt;
        this._equippedTitle = nextEqTitle;
        if (cloudSave?.save_data?.worldDecay && typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.mergeMeta === "function") {
          WORLD_DECAY.mergeMeta(cloudSave.save_data.worldDecay);
        }
      };

      const localHasRun = this._canSyncCurrentState(gameState);
      const localIsDead = Boolean(gameState?.isDead);
      const cloudIsDead = Boolean(cloudSave?.save_data?.isDead);
      const localRev = Math.max(0, Number(gameState?.cloudMeta?.revision) || 0);
      const sameUser = gameState?.cloudMeta?.userId === uid;

      if (!cloudSave) {
        this._serverRevision = 0;
        this._lastSyncedAt = 0;
        this._equippedTitle = null;
        this._pendingConflict = null;
        const reqBeta = typeof BETA_SAVE_EPOCH !== "undefined" ? BETA_SAVE_EPOCH : 0;
        const localBeta = Math.floor(Number(gameState?.saveEpoch) || 0);
        const isValidNewBetaRun = localHasRun && (reqBeta <= 0 || localBeta >= reqBeta) && localRev === 0;
        const staleAfterServerWipe = !isValidNewBetaRun && ((reqBeta > 0 && localBeta < reqBeta) || (sameUser && localRev > 0));
        if (staleAfterServerWipe) {
          this._handleBlockedLocalOverwrite(
            typeof BETA_SAVE_RESET_TOAST_MSG !== "undefined"
              ? BETA_SAVE_RESET_TOAST_MSG
              : "Đợt Beta mới đã mở — dữ liệu cũ đã được làm mới.",
            null,
            false
          );
        } else if (localIsDead) {
          this._persistMetaToLocal();
          this.notifyDeathToCloud(gameState.deathReason || "Tọa hóa");
        } else if (localHasRun) {
          if (isValidNewBetaRun && typeof localStorage !== "undefined") {
            try {
              if (typeof SAVE_EPOCH_KEY !== "undefined" && typeof SAVE_EPOCH !== "undefined") {
                localStorage.setItem(SAVE_EPOCH_KEY, SAVE_EPOCH);
              }
              if (typeof BETA_SAVE_EPOCH_KEY !== "undefined" && typeof BETA_SAVE_EPOCH !== "undefined") {
                localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
              }
            } catch (_) {}
          }
          const check = this.validateLocalOverwriteAllowed(gameState, null, 0);
          if (!check.ok) {
            if (check.code === "REALM_JUMP_BLOCKED") {
              this._blockPushWithoutWipe(check.reason);
            } else {
              this._handleBlockedLocalOverwrite(check.reason, null, false);
            }
          } else {
            if (this._debounceTimer) {
              if (typeof window !== "undefined" && typeof window.clearTimeout === "function") {
                window.clearTimeout(this._debounceTimer);
              } else {
                clearTimeout(this._debounceTimer);
              }
              this._debounceTimer = null;
            }
            this._persistMetaToLocal();
            await this.syncNow({ reason: "initial", force: true });
            if (this._session?.user?.id !== uid) return;
          }
        } else {
          if (typeof createInitialState === "function" && (!gameState || typeof gameState !== "object")) {
            gameState = createInitialState();
          }
          if (gameState && typeof gameState === "object") {
            if (typeof BETA_SAVE_EPOCH !== "undefined") gameState.saveEpoch = BETA_SAVE_EPOCH;
            if (typeof SAVE_EPOCH !== "undefined") gameState.save_epoch = SAVE_EPOCH;
          }
          this._persistMetaToLocal();
          this._lastStatusMsg = "Sẵn sàng đồng bộ khi Nhập Đạo";
        }
      } else if (localIsDead) {
        if (!cloudIsDead && sameUser && cloudRev > localRev) {
          this.applyCloudSave(cloudSave);
          this._lastStatusMsg = "Đã khôi phục nhân vật từ Cloud";
        } else {
          adoptCloudMeta();
          this._pendingConflict = null;
          this._persistMetaToLocal();
          if (!cloudIsDead) {
            this.notifyDeathToCloud(gameState.deathReason || "Tọa hóa");
          } else {
            this._deathSynced = true;
            this._lastStatusMsg = "Đã tọa hóa — rời Thiên Bảng";
          }
        }
      } else if (cloudIsDead) {
        adoptCloudMeta();
        this._pendingConflict = null;
        if (localHasRun) {
          const check = this.validateLocalOverwriteAllowed(gameState, null, 0);
          if (!check.ok) {
            if (check.code === "REALM_JUMP_BLOCKED") {
              this._blockPushWithoutWipe(check.reason);
            } else {
              this._handleBlockedLocalOverwrite(check.reason, null, false);
            }
          } else {
            this._persistMetaToLocal();
            await this.syncNow({ reason: "new_run", force: true });
            if (this._session?.user?.id !== uid) return;
          }
        } else {
          this._persistMetaToLocal();
          this._lastStatusMsg = "Sẵn sàng đồng bộ khi Nhập Đạo";
        }
      } else if (!localHasRun) {
        this.applyCloudSave(cloudSave);
        this._lastStatusMsg = "Đã tải nhân vật từ Cloud";
      } else if (sameUser && localRev === cloudRev) {
        adoptCloudMeta();
        this._pendingConflict = null;
        const check = this.validateLocalOverwriteAllowed(gameState, cloudSave.save_data, cloudRev);
        if (!check.ok) {
          if (check.code === "REALM_JUMP_BLOCKED") {
            this._blockPushWithoutWipe(check.reason);
          } else {
            this._handleBlockedLocalOverwrite(check.reason, cloudSave, false);
          }
        } else {
          this._persistMetaToLocal();
          this._lastStatusMsg = "Đã đồng bộ với Cloud";
          if (this._dirty) this.syncNow({ reason: "login_dirty" });
        }
      } else {
        const check = this.validateLocalOverwriteAllowed(gameState, cloudSave.save_data, cloudRev);
        if (!check.ok) {
          if (check.code === "REALM_JUMP_BLOCKED") {
            this._pendingConflict = {
              serverRevision: cloudRev,
              serverSaveData: cloudSave.save_data,
              lastSyncAt: cloudSave.last_sync_at,
              canOverwriteLocal: false,
              overwriteBlockedReason: check.reason
            };
            this._blockPushWithoutWipe(check.reason);
          } else {
            this._handleBlockedLocalOverwrite(check.reason, cloudSave, false);
          }
        } else {
          this._pendingConflict = {
            serverRevision: cloudRev,
            serverSaveData: cloudSave.save_data,
            lastSyncAt: cloudSave.last_sync_at,
            canOverwriteLocal: true,
            overwriteBlockedReason: ""
          };
          this._lastStatusMsg = "Phát hiện xung đột save giữa máy này và Cloud";
        }
      }

      if (this._session?.user?.id === uid) {
        this._hydratedUid = uid;
        this._emit();
      }
    } finally {
      this._hydrating = false;
      const currentUid = this._session?.user?.id || null;
      if (currentUid && currentUid !== uid && currentUid !== this._hydratedUid) {
        if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
          window.setTimeout(() => {
            if (this._session?.user?.id === currentUid && this._hydratedUid !== currentUid) {
              this.hydrateAccount().catch((err) => this._setError(err));
            }
          }, 0);
        }
      }
    }
  },

  validateLocalOverwriteAllowed(state = gameState, cloudSaveData = null, cloudRevision = this._serverRevision) {
    const expectedEpoch = typeof SAVE_EPOCH !== "undefined" ? SAVE_EPOCH : "";
    const stateEpoch = typeof state?.save_epoch === "string" ? state.save_epoch.trim() : "";
    const expectedBeta = typeof BETA_SAVE_EPOCH !== "undefined" ? BETA_SAVE_EPOCH : 0;
    const stateBeta = Math.floor(Number(state?.saveEpoch) || 0);
    let storedEpoch = expectedEpoch;
    let storedBeta = expectedBeta;
    if (typeof localStorage !== "undefined") {
      try {
        if (typeof SAVE_EPOCH_KEY !== "undefined") storedEpoch = localStorage.getItem(SAVE_EPOCH_KEY);
        if (typeof BETA_SAVE_EPOCH_KEY !== "undefined") {
          storedBeta = Math.floor(Number(localStorage.getItem(BETA_SAVE_EPOCH_KEY)) || 0);
        }
      } catch (_) {
        storedEpoch = expectedEpoch;
        storedBeta = expectedBeta;
      }
    }
    // (a) Local save phải khớp SAVE_EPOCH & BETA_SAVE_EPOCH
    if (
      (expectedEpoch && (stateEpoch !== expectedEpoch || storedEpoch !== expectedEpoch)) ||
      (expectedBeta > 0 && (stateBeta < expectedBeta || storedBeta < expectedBeta))
    ) {
      return {
        ok: false,
        code: "EPOCH_MISMATCH",
        reason: "Bản lưu trên máy thuộc phiên bản cũ trước đợt Reset Save — không được ghi đè Cloud."
      };
    }
    // (b) Đúng user_id đang đăng nhập
    const activeUid = this._session?.user?.id || null;
    const localUid = state?.cloudMeta?.userId || null;
    if (activeUid && localUid && String(localUid) !== String(activeUid)) {
      return {
        ok: false,
        code: "USER_MISMATCH",
        reason: "Bản lưu cục bộ thuộc tài khoản khác — không được ghi đè Cloud."
      };
    }
    // (c) Chống nhảy cảnh giới bất thường so với Cloud đang trống / vừa reset
    const localRealmIdx = Math.max(0, Math.floor(Number(state?.realmIndex) || 0));
    const localFloor = this.getRealmFloor(state);
    const effectiveCloudRev = Number.isFinite(Number(cloudRevision)) ? Number(cloudRevision) : this._serverRevision;
    const cloudEmptyOrReset =
      !cloudSaveData ||
      effectiveCloudRev === 0 ||
      (!cloudSaveData.started && Math.floor(Number(cloudSaveData.realmIndex) || 0) === 0);
    if (cloudEmptyOrReset && (localRealmIdx > 2 || localFloor > 1)) {
      return {
        ok: false,
        code: "REALM_JUMP_BLOCKED",
        reason: `Cảnh giới máy cục bộ (Tầng ${localFloor}, mốc #${localRealmIdx + 1}) cao bất thường so với Cloud trống/vừa reset.`
      };
    }
    if (cloudSaveData && typeof cloudSaveData === "object") {
      const cloudRealmIdx = Math.max(0, Math.floor(Number(cloudSaveData.realmIndex) || 0));
      const cloudXp = Math.max(0, Number(cloudSaveData.xp) || 0);
      if (cloudRealmIdx === 0 && cloudXp === 0 && (localRealmIdx > 2 || localFloor > 1)) {
        return {
          ok: false,
          code: "REALM_JUMP_BLOCKED",
          reason: "Cảnh giới máy cục bộ vượt quá giới hạn an toàn so với Cloud vừa khởi tạo."
        };
      }
    }
    return { ok: true, code: "OK", reason: "" };
  },

  _handleBlockedLocalOverwrite(reason, cloudRow = null, shouldReload = false) {
    this._pendingConflict = null;
    this._dirty = false;
    // CHỈ xóa key save game cục bộ — tuyệt đối giữ nguyên key "sb-*" của Supabase Auth
    if (typeof wipeLocalGameSavesPreserveAuth === "function") {
      wipeLocalGameSavesPreserveAuth();
    } else if (typeof localStorage !== "undefined" && typeof SAVE_STORAGE_KEY !== "undefined") {
      try {
        [SAVE_STORAGE_KEY, SAVE_BACKUP_KEY, SAVE_CORRUPT_KEY, "tu_tien_hu_vong_world_v1"].forEach((k) => {
          if (k && !String(k).startsWith("sb-")) localStorage.removeItem(k);
        });
        if (typeof SAVE_EPOCH_KEY !== "undefined" && typeof SAVE_EPOCH !== "undefined") {
          localStorage.setItem(SAVE_EPOCH_KEY, SAVE_EPOCH);
        }
        if (typeof BETA_SAVE_EPOCH_KEY !== "undefined" && typeof BETA_SAVE_EPOCH !== "undefined") {
          localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
        }
      } catch (_) {}
    }

    if (cloudRow && cloudRow.save_data) {
      this.applyCloudSave(cloudRow);
    } else if (typeof createInitialState === "function" && typeof gameState !== "undefined" && gameState) {
      this._serverRevision = 0;
      this._lastSyncedAt = 0;
      this._equippedTitle = null;
      const fresh = createInitialState();
      fresh.cloudMeta = {
        revision: 0,
        lastSyncAt: 0,
        userId: this._session?.user?.id || null,
        daoHao: this._profile?.dao_hao || ""
      };
      Object.keys(gameState).forEach((k) => delete gameState[k]);
      Object.assign(gameState, fresh);
      this._suppressSaveHook = true;
      try {
        if (typeof saveGameState === "function") saveGameState(gameState);
      } finally {
        this._suppressSaveHook = false;
      }
      if (typeof render === "function") render();
    }

    const msg = reason || "Đã chặn ghi đè Cloud vì save cục bộ không hợp lệ — đã dọn dữ liệu cục bộ.";
    this._lastStatusMsg = msg;
    this._lastError = msg;
    this._notifyToast("cloud", msg);
    this._emit();

    if (shouldReload && typeof window !== "undefined" && window.location && typeof window.location.reload === "function") {
      window.setTimeout(() => window.location.reload(), 600);
    }
  },

  applyCloudSave(cloudRow) {
    if (!cloudRow || !cloudRow.save_data) return;
    const raw = cloudRow.save_data;
    if (raw.worldDecay && typeof WORLD_DECAY !== "undefined" && typeof WORLD_DECAY.mergeMeta === "function") {
      WORLD_DECAY.mergeMeta(raw.worldDecay);
    }
    const nextRev = Math.max(0, Number(cloudRow.revision ?? cloudRow.serverRevision) || 0);
    const nextSyncAt = cloudRow.last_sync_at || cloudRow.lastSyncAt
      ? Date.parse(cloudRow.last_sync_at || cloudRow.lastSyncAt) || Date.now()
      : Date.now();
    const eqTitle = raw.equippedTitle && this._unlockedTitles.includes(raw.equippedTitle) ? raw.equippedTitle : null;
    const prevCloudMeta =
      typeof gameState !== "undefined" && gameState?.cloudMeta && typeof gameState.cloudMeta === "object"
        ? gameState.cloudMeta
        : {};
    const rawCloudMeta = raw.cloudMeta && typeof raw.cloudMeta === "object" ? raw.cloudMeta : {};
    const baseCloudMeta = {
      ...prevCloudMeta,
      ...rawCloudMeta,
      revision: nextRev,
      lastSyncAt: nextSyncAt,
      userId: this._session?.user?.id || null,
      daoHao: this._profile?.dao_hao || rawCloudMeta.daoHao || raw.characterName || ""
    };

    const mergedRaw = {
      ...raw,
      save_epoch: typeof SAVE_EPOCH !== "undefined" ? SAVE_EPOCH : (raw.save_epoch || ""),
      saveEpoch: typeof BETA_SAVE_EPOCH !== "undefined" ? BETA_SAVE_EPOCH : (Math.floor(Number(raw.betaSaveEpoch ?? raw.saveEpoch) || 0)),
      equippedTitle: eqTitle,
      unlockedTitles: [...this._unlockedTitles],
      cloudMeta: baseCloudMeta
    };

    let next = mergedRaw;
    this._suppressSaveHook = true;
    try {
      let wroteLocal = false;
      if (typeof localStorage !== "undefined") {
        try {
          if (typeof SAVE_EPOCH_KEY !== "undefined" && typeof SAVE_EPOCH !== "undefined") {
            localStorage.setItem(SAVE_EPOCH_KEY, SAVE_EPOCH);
          }
          if (typeof BETA_SAVE_EPOCH_KEY !== "undefined" && typeof BETA_SAVE_EPOCH !== "undefined") {
            localStorage.setItem(BETA_SAVE_EPOCH_KEY, String(BETA_SAVE_EPOCH));
          }
          if (typeof SAVE_STORAGE_KEY !== "undefined") {
            localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(mergedRaw));
            wroteLocal = true;
          }
        } catch (_) {}
      }
      const fallbackBase = typeof createInitialState === "function" ? { ...createInitialState(), ...mergedRaw } : mergedRaw;
      const loaded = wroteLocal && typeof loadGameState === "function"
        ? loadGameState()
        : (typeof sanitizeLoadedState === "function"
            ? sanitizeLoadedState(mergedRaw)
            : (typeof applySafeStateFallbacks === "function" ? applySafeStateFallbacks(fallbackBase) : fallbackBase));
      next = {
        ...loaded,
        cloudMeta: {
          ...prevCloudMeta,
          ...rawCloudMeta,
          ...(loaded && typeof loaded.cloudMeta === "object" ? loaded.cloudMeta : {}),
          revision: nextRev,
          lastSyncAt: nextSyncAt,
          userId: this._session?.user?.id || null,
          daoHao: this._profile?.dao_hao || rawCloudMeta.daoHao || raw.characterName || ""
        }
      };
      if (typeof gameState !== "undefined" && gameState && typeof gameState === "object") {
        Object.keys(gameState).forEach((k) => delete gameState[k]);
        Object.assign(gameState, next);
      }
    } finally {
      this._suppressSaveHook = false;
    }

    const activeState = typeof gameState !== "undefined" && gameState ? gameState : next;
    this._serverRevision = nextRev;
    this._lastSyncedAt = nextSyncAt;
    this._equippedTitle = eqTitle;
    this._pendingConflict = null;
    this._dirty = false;
    this._lastStarted = Boolean(activeState.started);
    this._lastDead = Boolean(activeState.isDead);
    this._deathSynced = false;
    this._lastFloor = this.getRealmFloor(activeState);
    this._lastDaoGui = this.detectIsDaoGui(activeState);

    if (typeof syncCharNameInputs === "function") syncCharNameInputs(activeState.characterName || "");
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
      const conflict = this._pendingConflict;
      const check = this.validateLocalOverwriteAllowed(gameState, conflict.serverSaveData, conflict.serverRevision);
      if (!check.ok) {
        if (check.code === "REALM_JUMP_BLOCKED") {
          this._blockPushWithoutWipe(check.reason);
          return { status: check.code, blocked: true, message: check.reason };
        }
        const cloudRow = conflict.serverSaveData
          ? {
              save_data: conflict.serverSaveData,
              revision: conflict.serverRevision,
              last_sync_at: conflict.lastSyncAt
            }
          : null;
        this._handleBlockedLocalOverwrite(check.reason, cloudRow, false);
        return { status: check.code, blocked: true, message: check.reason };
      }
      const res = await this.syncNow({
        reason: "conflict_local",
        force: true,
        allowConflictOverride: true,
        expectedRevision: conflict.serverRevision
      });
      if (res && res.status === "OK") {
        this._pendingConflict = null;
        if (Number.isFinite(Number(res.revision))) {
          this._serverRevision = Math.max(0, Number(res.revision));
        }
        this._emit();
      }
      return res;
    }
  },

  _blockPushWithoutWipe(reason) {
    const msg = reason || "Đã chặn đồng bộ lên Cloud vì cảnh giới bất thường (bản lưu trên máy vẫn được giữ nguyên).";
    this._dirty = false;
    this._lastStatusMsg = msg;
    this._lastError = msg;
    this._notifyToast("cloud", msg);
    this._emit();
  },

  async syncNow({ reason = "manual", force = false, allowConflictOverride = false, expectedRevision = null } = {}) {
    if (!this._client || !this._session?.user) {
      return { status: "UNAUTHORIZED" };
    }
    if (this._pendingConflict && !allowConflictOverride) {
      return { status: "CONFLICT" };
    }
    if (!this._canSyncCurrentState(gameState)) {
      this._lastStatusMsg = "Chỉ đồng bộ khi nhân vật đang sống";
      this._emit();
      return { status: "SKIPPED" };
    }
    const overwriteCheck = this.validateLocalOverwriteAllowed(
      gameState,
      this._pendingConflict ? this._pendingConflict.serverSaveData : (this._serverRevision > 0 ? { started: true, realmIndex: 0, xp: 1 } : null),
      this._pendingConflict ? this._pendingConflict.serverRevision : this._serverRevision
    );
    if (!overwriteCheck.ok) {
      if (overwriteCheck.code === "REALM_JUMP_BLOCKED") {
        this._blockPushWithoutWipe(overwriteCheck.reason);
        return { status: overwriteCheck.code, blocked: true, message: overwriteCheck.reason };
      }
      const cloudRow = this._pendingConflict?.serverSaveData
        ? {
            save_data: this._pendingConflict.serverSaveData,
            revision: this._pendingConflict.serverRevision,
            last_sync_at: this._pendingConflict.lastSyncAt
          }
        : null;
      this._handleBlockedLocalOverwrite(overwriteCheck.reason, cloudRow, false);
      return { status: overwriteCheck.code, blocked: true, message: overwriteCheck.reason };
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

    if (this._debounceTimer) {
      if (typeof window !== "undefined" && typeof window.clearTimeout === "function") {
        window.clearTimeout(this._debounceTimer);
      } else {
        clearTimeout(this._debounceTimer);
      }
      this._debounceTimer = null;
    }
    this._syncing = true;
    this._lastSyncAttemptAt = now;
    this._lastError = "";
    this._lastStatusMsg = "Đang đồng bộ Cloud...";
    this._emit();

    const syncDirtyVersion = this._dirtyVersion;
    const reqExpectedRev =
      allowConflictOverride && this._pendingConflict
        ? Math.max(0, Number(expectedRevision ?? this._pendingConflict.serverRevision) || 0)
        : this._serverRevision;

    try {
      const payload = this.buildSyncPayload(gameState);
      const { data, error } = await this._client.rpc("sync_player_save", {
        p_save_data: payload,
        p_save_version: Number(SUPABASE_CONFIG.saveVersion) || 1,
        p_expected_revision: reqExpectedRev
      });
      if (error) throw error;

      const res = data || {};
      if (res.status === "EPOCH_MISMATCH") {
        const msg = "Save cục bộ đã hết hạn đợt Reset máy chủ (EPOCH_MISMATCH) — đang dọn dữ liệu cục bộ và tải lại...";
        this._handleBlockedLocalOverwrite(msg, null, true);
        return res;
      }
      if (res.status === "REALM_JUMP_BLOCKED") {
        const msg = "Đã chặn đồng bộ lên Cloud (REALM_JUMP_BLOCKED): cảnh giới cục bộ chênh lệch bất thường so với Cloud — bản lưu trên máy vẫn được giữ nguyên.";
        this._blockPushWithoutWipe(msg);
        return res;
      }
      if (res.status === "OK") {
        this._serverRevision = Math.max(0, Number(res.revision) || reqExpectedRev + 1);
        if (allowConflictOverride) {
          this._pendingConflict = null;
        }
        this._lastSyncedAt = res.synced_at ? Date.parse(res.synced_at) || Date.now() : Date.now();
        if (this._dirtyVersion === syncDirtyVersion && !(typeof gameState !== "undefined" && gameState?.isDead)) {
          this._dirty = false;
        }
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
        const conflictCheck = this.validateLocalOverwriteAllowed(gameState, res.server_save_data, res.server_revision);
        this._pendingConflict = {
          serverRevision: res.server_revision,
          serverSaveData: res.server_save_data,
          lastSyncAt: res.last_sync_at,
          canOverwriteLocal: conflictCheck.ok,
          overwriteBlockedReason: conflictCheck.ok ? "" : conflictCheck.reason
        };
        this._lastStatusMsg = conflictCheck.ok
          ? "Xung đột save giữa 2 thiết bị — hãy chọn bản giữ lại"
          : `Đã khóa ghi đè Cloud: ${conflictCheck.reason}`;
      } else if (res.status === "RATE_LIMITED") {
        const sec = Number(res.retry_after_sec) || 15;
        this._lastStatusMsg = `Thao tác nhanh quá, thử lại sau ${sec}s`;
        if (reason === "milestone") this._scheduleSyncSoon((sec + 1) * 1000);
      } else {
        this._lastStatusMsg = `Không thể đồng bộ (${res.status || "ERROR"})`;
      }
      return res;
    } catch (err) {
      const errMsg = String(err?.message || err || "");
      if (errMsg.includes("EPOCH_MISMATCH")) {
        this._handleBlockedLocalOverwrite(
          "Save cục bộ lệch phiên bản Reset (EPOCH_MISMATCH) — đang dọn và tải lại...",
          null,
          true
        );
        return { status: "EPOCH_MISMATCH", message: errMsg };
      }
      if (errMsg.includes("REALM_JUMP_BLOCKED")) {
        this._blockPushWithoutWipe(
          "Đã chặn đồng bộ lên Cloud (REALM_JUMP_BLOCKED): cảnh giới cục bộ chênh lệch bất thường — bản lưu trên máy vẫn được giữ nguyên."
        );
        return { status: "REALM_JUMP_BLOCKED", message: errMsg };
      }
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
    if (this._pendingConflict || this._syncing) {
      const msg = this._pendingConflict
        ? "Đang có xung đột Save — hãy xử lý xung đột trước khi đổi danh hiệu."
        : "Đang đồng bộ Cloud — vui lòng thử lại sau giây lát.";
      this._lastStatusMsg = msg;
      this._notifyToast("cloud", msg);
      this._emit();
      return { status: this._pendingConflict ? "CONFLICT" : "BUSY", message: msg };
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
    if (this._redeeming) {
      return { ok: false, error: "Đang xử lý mã Giftcode, vui lòng chờ..." };
    }
    if (this._pendingConflict) {
      return { ok: false, error: "Đang có xung đột Save — hãy xử lý xung đột trước khi nhận Giftcode." };
    }
    if (!this._canSyncCurrentState(gameState)) {
      return { ok: false, error: "Hãy Nhập Đạo (nhân vật đang sống) trước khi nhận quà." };
    }
    if (typeof HVTD_GIFTCODE === "undefined" || typeof HVTD_GIFTCODE.redeem !== "function") {
      return { ok: false, error: "Thiếu module js/giftcode-client.js." };
    }

    this._redeeming = true;
    try {
      const res = await HVTD_GIFTCODE.redeem(
        this._client,
        rawCode,
        gameState,
        typeof addLog === "function" ? addLog : null
      );
      if (!res.ok) return res;

      const payload = res.data?.reward_payload || {};
      if (!Array.isArray(res.summary)) res.summary = [];

      const rawLt = Number(payload.linhThach ?? payload.linh_thach);
      const ltGain = Number.isFinite(rawLt) && rawLt > 0 ? Math.floor(rawLt) : 0;
      const alreadyHasLt = Boolean(res.linhThachApplied || res._linhThachApplied);
      if (ltGain > 0 && !alreadyHasLt) {
        if (typeof ECONOMY_HELPERS !== "undefined" && typeof ECONOMY_HELPERS.addLinhThach === "function") {
          ECONOMY_HELPERS.addLinhThach(gameState, ltGain);
        } else {
          const curLt = Number(gameState.linhThach);
          gameState.linhThach = (Number.isFinite(curLt) && curLt > 0 ? Math.floor(curLt) : 0) + ltGain;
        }
        res.linhThachApplied = true;
        res._linhThachApplied = true;
        res.summary.push(`+${ltGain.toLocaleString("vi-VN")} Linh Thạch`);
        if (typeof addLog === "function") {
          addLog(`[Giftcode ${res.data.code}] Nhận thêm +${ltGain.toLocaleString("vi-VN")} Linh Thạch!`);
        }
        if (typeof saveGameState === "function") saveGameState(gameState);
      }

      const tid = typeof payload.titleId === "string" ? payload.titleId.trim() : "";
      if (tid) {
        this._unlockedTitles = Array.from(new Set([...this._unlockedTitles, tid]));
        this._persistMetaToLocal();
      } else if (typeof saveGameState === "function") {
        saveGameState(gameState);
      }
      this._dirty = true;
      this._dirtyVersion += 1;
      if (typeof COMBAT_SFX !== "undefined" && typeof COMBAT_SFX.play === "function") {
        COMBAT_SFX.play("victory");
      }
      this._notifyToast("loot", `Nhận Giftcode ${res.data.code}: ${res.summary.join(", ") || res.data.title}`);
      this._emit();
      if (typeof render === "function") render();
      const syncRes = await this.syncNow({ reason: "giftcode", force: true });
      if (syncRes && syncRes.status === "RATE_LIMITED") {
        const waitSec = Math.max(1, Math.ceil(Number(syncRes.retry_after_sec) || 15));
        const warnMsg = `Quà đã lưu trên máy — vui lòng chờ ~${waitSec}s để tự đồng bộ Cloud xong rồi hãy F5.`;
        res.syncWarning = warnMsg;
        this._lastStatusMsg = warnMsg;
        this._notifyToast("cloud", warnMsg);
        if (typeof addLog === "function") addLog(`[Cloud] ${warnMsg}`);
        this._scheduleSyncSoon((waitSec + 1) * 1000);
        this._emit();
      } else if (syncRes && syncRes.status === "BUSY") {
        const warnMsg = "Quà đã lưu trên máy — Cloud đang bận đồng bộ, vui lòng chờ đồng bộ xong rồi hãy F5.";
        res.syncWarning = warnMsg;
        this._notifyToast("cloud", warnMsg);
        this._scheduleSyncSoon(1500);
      }
      return res;
    } finally {
      this._redeeming = false;
    }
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
