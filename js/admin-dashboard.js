/*
 * js/admin-dashboard.js — Logic & UI cho Thiên Cơ Các (Supabase Backend-Verified Admin)
 * Không chứa service_role key; mọi hành động gọi RPC SECURITY DEFINER trên PostgreSQL.
 */
(function () {
  "use strict";

  const QUICK_PATCHES = {
    "full-hp": { isDead: false, deathReason: "", hp: 999, sanity: 999 },
    "attr-50": { freeAttrPoints: 50 },
    "kimdan-mats": {
      inventory: [
        "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
        "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
        "mat-hu-vong-hach", "mat-me-vong-tinh"
      ]
    },
    "reset-cutscene": { thangCapSeen: [], thongHuyetDone: [] },
    "clear-taint": { ghostTaint: 0, mutTaint: 0 }
  };

  const GIFTCODE_PRESETS = {
    beta: {
      code: "HUVONGBETA",
      title: "Quà Khai Mở Beta Hư Võng",
      desc: "Chào mừng đạo hữu bước vào bản thử nghiệm Beta!",
      payload: { freeAttrPoints: 10, xp: 120, items: ["thanh-tam-dan", "ho-than-dan"] }
    },
    maint: {
      code: "DENBUBAOTRI",
      title: "Thư Đền Bù Bảo Trì",
      desc: "Thành thật cáo lỗi vì gián đoạn máy chủ. Chúc đạo hữu tu hành thuận lợi.",
      payload: { freeAttrPoints: 5, items: ["thanh-tam-dan", "cau-loi-phu"] }
    },
    kimdan: {
      code: "KIMDANTEST",
      title: "Hộp Nguyên Liệu Kết Đan",
      desc: "Gói nguyên liệu hỗ trợ thử nghiệm 6 phẩm Kim Đan.",
      payload: {
        items: [
          "mat-nhan-can-thao", "mat-dia-long-le", "mat-thien-chi-tinh",
          "mat-thien-loi-dich", "mat-cuc-am-hon", "mat-tran-ma-thuy",
          "mat-hu-vong-hach", "mat-me-vong-tinh"
        ]
      }
    }
  };

  // --- STATE ---
  const state = {
    sb: null,
    admin: null,
    activeTab: "players",
    players: [],
    selectedId: null,
    selectedDetail: null,
    titles: [],
    codes: [],
    audits: [],
    toastTimer: 0
  };

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function toast(msg) {
    const el = $("#adm-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => el.classList.remove("is-show"), 2600);
  }

  function showLoginError(msg) {
    const el = $("#adm-login-error");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }

  async function rpc(name, params) {
    const { data, error } = await state.sb.rpc(name, params || {});
    if (error) throw new Error(error.message || `RPC ${name} failed`);
    return data;
  }

  // --- AUTH & BOOT ---
  function initSupabase() {
    const cfg = window.HVTD_ADMIN_CONFIG || {};
    if (!window.supabase || !cfg.supabaseUrl || cfg.supabaseUrl.includes("YOUR_PROJECT_ID")) {
      showLoginError("Chưa cấu hình supabaseUrl & supabaseAnonKey trong js/admin-config.js.");
      return false;
    }
    state.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    return true;
  }

  async function verifyAdminSession() {
    const info = await rpc("admin_whoami");
    if (!info || !info.is_admin) {
      await state.sb.auth.signOut();
      state.admin = null;
      $("#adm-login-view").hidden = false;
      $("#adm-app-view").hidden = true;
      $("#btn-adm-logout").hidden = true;
      $("#btn-adm-refresh").hidden = true;
      $("#adm-whoami-sub").textContent = "Chưa đăng nhập phiên quản trị";
      return false;
    }
    state.admin = info;
    $("#adm-login-view").hidden = true;
    $("#adm-app-view").hidden = false;
    $("#btn-adm-logout").hidden = false;
    $("#btn-adm-refresh").hidden = false;
    $("#adm-whoami-sub").textContent = `${info.dao_hao || "Đạo Chủ"} • ${info.email || info.user_id}`;
    await Promise.all([loadPlayers(), loadTitleCatalog(), loadRedeemCodes(), loadAuditLogs()]);
    return true;
  }

  // --- DATA LOADERS ---
  async function loadPlayers() {
    const q = ($("#adm-search-input") && $("#adm-search-input").value) || "";
    state.players = (await rpc("admin_search_players", { p_query: q, p_limit: 40 })) || [];
    renderPlayerList();
  }

  async function selectPlayer(userId) {
    state.selectedId = userId;
    renderPlayerList();
    try {
      state.selectedDetail = await rpc("admin_get_player_detail", { p_target_id: userId });
      $("#adm-title-target").value = userId;
      renderInspector();
      renderTargetTitles();
    } catch (e) {
      toast("Lỗi tải hồ sơ: " + e.message);
    }
  }

  async function loadTitleCatalog() {
    try {
      state.titles = (await rpc("admin_list_titles")) || [];
    } catch (_) {
      state.titles = [];
    }
    const sel = $("#adm-title-select");
    if (!sel) return;
    if (!state.titles.length) {
      sel.innerHTML = `<option value="">-- Nhập tay ở ô bên cạnh --</option>`;
      return;
    }
    sel.innerHTML = `<option value="">-- Chọn danh hiệu --</option>` + state.titles.map((t) => {
      const id = t.id || t.title_id || "";
      const name = t.name || t.label || id;
      return `<option value="${esc(id)}">${esc(name)} (${esc(id)})</option>`;
    }).join("");
  }

  async function loadRedeemCodes() {
    state.codes = (await rpc("admin_list_redeem_codes")) || [];
    renderRedeemCodes();
  }

  async function loadAuditLogs() {
    state.audits = (await rpc("admin_get_audit_logs", { p_limit: 50 })) || [];
    renderAuditLogs();
  }

  // --- RENDERERS ---
  function renderPlayerList() {
    const box = $("#adm-player-list");
    $("#adm-player-count").textContent = String(state.players.length);
    if (!state.players.length) {
      box.innerHTML = `<div class="adm-muted">Không tìm thấy người chơi nào.</div>`;
      return;
    }
    box.innerHTML = state.players.map((row) => {
      const p = row.profile || {};
      const name = p.dao_hao || p.display_name || p.username || "Vô Danh";
      const badges = [];
      if (p.role === "admin") badges.push(`<span class="adm-pill adm-pill-gold">ADMIN</span>`);
      if (p.exclude_from_leaderboard) badges.push(`<span class="adm-pill adm-pill-cyan">MIỄN BXH</span>`);
      if (p.is_banned) badges.push(`<span class="adm-pill adm-pill-red">BANNED</span>`);
      const selCls = state.selectedId === p.id ? "is-selected" : "";
      return `
        <div class="adm-item ${selCls}" data-pick-player="${esc(p.id)}">
          <div class="adm-item-top">
            <span class="adm-item-name">${esc(name)}</span>
            <div>${badges.join(" ")}</div>
          </div>
          <div class="adm-item-sub">
            Nhánh: <b>${esc(row.branch_id || "—")}</b> • Bậc: ${esc(row.realm_index ?? "—")} • ${esc(row.root_name || "Chưa linh căn")} • Rev ${esc(row.save_revision)}
          </div>
          <div class="adm-item-sub"><code>${esc(p.id)}</code></div>
        </div>
      `;
    }).join("");
  }

  function renderInspector() {
    const det = state.selectedDetail;
    if (!det || !det.profile) {
      $("#adm-inspector-empty").hidden = false;
      $("#adm-inspector-body").hidden = true;
      $("#adm-insp-rev").textContent = "Chưa chọn";
      return;
    }
    $("#adm-inspector-empty").hidden = true;
    $("#adm-inspector-body").hidden = false;

    const p = det.profile;
    const sv = det.save || {};
    const sd = sv.save_data || sv.state || {};
    const name = p.dao_hao || p.display_name || p.username || "Vô Danh";
    $("#adm-insp-rev").textContent = `Rev ${sv.revision || 0}`;

    $("#adm-insp-meta").innerHTML = `
      <div><strong>${esc(name)}</strong> • <code>${esc(p.id)}</code></div>
      <div>Role: <b>${esc(p.role || "player")}</b> • Ban: <b>${p.is_banned ? "CÓ (" + esc(p.ban_reason || "") + ")" : "Không"}</b> • Miễn BXH: <b>${p.exclude_from_leaderboard ? "BẬT" : "Tắt"}</b></div>
      <div>Nhánh: <b>${esc(sd.branchId || "—")}</b> • Bậc: <b>${esc(sd.realmIndex ?? "—")}</b> • Linh Căn: <b>${esc(sd.root && sd.root.name || "—")}</b> • Kim Đan: <b>${esc(sd.kimDanGrade || "—")}</b></div>
      <div>Quỷ Hóa: <b>${esc(sd.ghostTaint ?? 0)}</b> • Dị Hóa: <b>${esc(sd.mutTaint ?? 0)}</b> • Max Chân Khí Bonus: <b>+${esc(sd.chanKhiMaxBonus ?? 0)}</b> • Kho Đồ: <b>${Array.isArray(sd.inventory) ? sd.inventory.length : 0} món</b></div>
    `;

    const btnTest = $("#btn-toggle-test-mode");
    btnTest.textContent = p.exclude_from_leaderboard ? "Acc Test / Miễn BXH: ĐANG BẬT" : "Acc Test / Miễn BXH: TẮT";
    btnTest.className = p.exclude_from_leaderboard ? "adm-btn adm-btn-green" : "adm-btn";

    const btnBan = $("#btn-toggle-ban");
    btnBan.textContent = p.is_banned ? "Mở Khóa Tài Khoản (Unban)" : "Khóa Tài Khoản (Ban)";
    btnBan.className = p.is_banned ? "adm-btn adm-btn-green" : "adm-btn adm-btn-danger";
    $("#adm-ban-reason").value = p.ban_reason || "";
  }

  function renderTargetTitles() {
    const box = $("#adm-target-titles");
    const det = state.selectedDetail;
    if (!box || !det) return;
    const list = Array.isArray(det.titles) ? det.titles : [];
    box.innerHTML = `<div class="adm-section-title">Danh hiệu đang sở hữu (${list.length})</div>` +
      (list.length
        ? `<div class="adm-row-wrap">${list.map((t) => `<span class="adm-pill adm-pill-gold">${esc(t.title_id || t.id)}</span>`).join("")}</div>`
        : `<div class="adm-muted">Chưa có danh hiệu nào.</div>`);
  }

  function renderRedeemCodes() {
    const box = $("#adm-code-list");
    if (!state.codes.length) {
      box.innerHTML = `<div class="adm-muted">Chưa có Giftcode nào.</div>`;
      return;
    }
    box.innerHTML = state.codes.map((c) => {
      const status = c.is_active
        ? `<span class="adm-pill adm-pill-green">ĐANG MỞ</span>`
        : `<span class="adm-pill adm-pill-red">ĐÃ ĐÓNG</span>`;
      const exp = c.expires_at ? ` • Hết hạn: ${new Date(c.expires_at).toLocaleString("vi-VN")}` : " • Vĩnh viễn";
      return `
        <div class="adm-item">
          <div class="adm-item-top">
            <span class="adm-item-name"><code>${esc(c.code)}</code> — ${esc(c.title)}</span>
            ${status}
          </div>
          <div class="adm-item-sub">Đã nhận: <b>${c.used_count} / ${c.max_uses}</b>${esc(exp)}</div>
          <div class="adm-item-sub"><code>${esc(JSON.stringify(c.reward_payload))}</code></div>
          <div class="adm-row-wrap" style="margin-top:8px;margin-bottom:0">
            <button type="button" class="adm-btn adm-btn-sm adm-btn-gold" data-copy-code="${esc(c.code)}">Copy Mã</button>
            <button type="button" class="adm-btn adm-btn-sm ${c.is_active ? "adm-btn-danger" : "adm-btn-green"}" data-toggle-code="${esc(c.code)}" data-next-active="${c.is_active ? "0" : "1"}">${c.is_active ? "Đóng Mã" : "Mở Lại"}</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderAuditLogs() {
    const box = $("#adm-audit-list");
    if (!state.audits.length) {
      box.innerHTML = `<div class="adm-muted">Chưa có nhật kí quản trị nào.</div>`;
      return;
    }
    box.innerHTML = state.audits.map((a) => `
      <div class="adm-item" style="cursor:default">
        <div class="adm-item-top">
          <span class="adm-item-name">${esc(a.action)}</span>
          <span class="adm-pill">${new Date(a.created_at).toLocaleString("vi-VN")}</span>
        </div>
        <div class="adm-item-sub">Target: <code>${esc(a.target_user_id || "SYSTEM")}</code></div>
        <div class="adm-item-sub"><code>${esc(JSON.stringify(a.payload))}</code></div>
      </div>
    `).join("");
  }

  // --- EVENT BINDING ---
  function bindEvents() {
    // Login
    $("#adm-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      showLoginError("");
      if (!state.sb && !initSupabase()) return;
      const btn = $("#btn-adm-login");
      btn.disabled = true;
      try {
        const email = $("#adm-email").value.trim();
        const password = $("#adm-password").value;
        const { error } = await state.sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const ok = await verifyAdminSession();
        if (!ok) showLoginError("Tài khoản này không có quyền Admin (profiles.role !== 'admin').");
      } catch (err) {
        showLoginError(err.message || "Đăng nhập thất bại.");
      } finally {
        btn.disabled = false;
      }
    });

    $("#btn-adm-logout").addEventListener("click", async () => {
      if (state.sb) await state.sb.auth.signOut();
      state.admin = null;
      location.reload();
    });

    $("#btn-adm-refresh").addEventListener("click", async () => {
      await Promise.all([loadPlayers(), loadRedeemCodes(), loadAuditLogs()]);
      if (state.selectedId) await selectPlayer(state.selectedId);
      toast("Đã làm mới dữ liệu.");
    });

    // Tabs
    document.querySelectorAll(".adm-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll(".adm-tab").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll(".adm-pane").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${state.activeTab}`));
      });
    });

    // Search players
    $("#btn-adm-search").addEventListener("click", () => loadPlayers());
    $("#adm-search-input").addEventListener("keydown", (e) => { if (e.key === "Enter") loadPlayers(); });
    $("#adm-player-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-pick-player]");
      if (item) selectPlayer(item.dataset.pickPlayer);
    });

    // Toggle Test Mode (Miễn BXH)
    $("#btn-toggle-test-mode").addEventListener("click", async () => {
      if (!state.selectedDetail) return;
      const next = !Boolean(state.selectedDetail.profile.exclude_from_leaderboard);
      try {
        await rpc("admin_set_test_mode", { p_target_id: state.selectedId, p_exclude: next });
        toast(next ? "Đã bật Miễn BXH & xóa khỏi Thiên Bảng." : "Đã tắt chế độ Miễn BXH.");
        await Promise.all([selectPlayer(state.selectedId), loadPlayers(), loadAuditLogs()]);
      } catch (e) { toast("Lỗi: " + e.message); }
    });

    // Toggle Ban
    $("#btn-toggle-ban").addEventListener("click", async () => {
      if (!state.selectedDetail) return;
      const nextBan = !Boolean(state.selectedDetail.profile.is_banned);
      const reason = $("#adm-ban-reason").value.trim();
      if (nextBan && !confirm("Xác nhận khóa tài khoản này và xóa khỏi BXH?")) return;
      try {
        await rpc("admin_toggle_ban", { p_target_id: state.selectedId, p_banned: nextBan, p_reason: reason || null });
        toast(nextBan ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
        await Promise.all([selectPlayer(state.selectedId), loadPlayers(), loadAuditLogs()]);
      } catch (e) { toast("Lỗi: " + e.message); }
    });

    // Quick Save Patches
    document.querySelectorAll("[data-quick-patch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.quickPatch;
        const patchObj = QUICK_PATCHES[key];
        if (!patchObj) return;
        // For inventory quick patch, merge with existing inventory if loaded
        if (key === "kimdan-mats" && state.selectedDetail && state.selectedDetail.save) {
          const curInv = Array.isArray((state.selectedDetail.save.save_data || {}).inventory)
            ? state.selectedDetail.save.save_data.inventory
            : [];
          const mergedInv = Array.from(new Set(curInv.concat(patchObj.inventory)));
          $("#adm-save-patch").value = JSON.stringify({ inventory: mergedInv }, null, 2);
        } else {
          $("#adm-save-patch").value = JSON.stringify(patchObj, null, 2);
        }
        toast("Đã nạp mẫu Patch vào ô JSON. Bấm Áp Dụng Merge để lưu.");
      });
    });

    $("#btn-load-full-save").addEventListener("click", () => {
      if (!state.selectedDetail || !state.selectedDetail.save) return toast("Người chơi chưa có Save.");
      $("#adm-save-patch").value = JSON.stringify(state.selectedDetail.save.save_data || {}, null, 2);
    });

    async function applySavePatch(mode) {
      if (!state.selectedId) return toast("Chưa chọn người chơi.");
      let parsed;
      try { parsed = JSON.parse($("#adm-save-patch").value); }
      catch (e) { return toast("JSON không hợp lệ: " + e.message); }
      if (mode === "replace" && !confirm("Ghi đè TOÀN BỘ Save của người chơi này?")) return;
      try {
        const res = await rpc("admin_patch_save", { p_target_id: state.selectedId, p_patch: parsed, p_mode: mode });
        toast(`Đã cập nhật Save (Rev ${res.revision}).`);
        await Promise.all([selectPlayer(state.selectedId), loadPlayers(), loadAuditLogs()]);
      } catch (e) { toast("Lỗi sửa Save: " + e.message); }
    }
    $("#btn-apply-merge").addEventListener("click", () => applySavePatch("merge"));
    $("#btn-apply-replace").addEventListener("click", () => applySavePatch("replace"));

    // Titles
    function getTargetTitleArgs() {
      const targetId = $("#adm-title-target").value.trim();
      const titleId = ($("#adm-title-custom").value.trim() || $("#adm-title-select").value.trim());
      return { targetId, titleId };
    }
    $("#btn-grant-title").addEventListener("click", async () => {
      const { targetId, titleId } = getTargetTitleArgs();
      if (!targetId || !titleId) return toast("Cần nhập UUID người chơi và chọn/nhập title_id.");
      try {
        await rpc("admin_grant_title", { p_target_id: targetId, p_title_id: titleId, p_note: $("#adm-title-note").value.trim() });
        toast(`Đã cấp danh hiệu [${titleId}].`);
        if (state.selectedId === targetId) await selectPlayer(targetId);
        await loadAuditLogs();
      } catch (e) { toast("Lỗi cấp danh hiệu: " + e.message); }
    });
    $("#btn-revoke-title").addEventListener("click", async () => {
      const { targetId, titleId } = getTargetTitleArgs();
      if (!targetId || !titleId) return toast("Cần nhập UUID người chơi và chọn/nhập title_id.");
      try {
        await rpc("admin_revoke_title", { p_target_id: targetId, p_title_id: titleId });
        toast(`Đã thu hồi danh hiệu [${titleId}].`);
        if (state.selectedId === targetId) await selectPlayer(targetId);
        await loadAuditLogs();
      } catch (e) { toast("Lỗi thu hồi: " + e.message); }
    });

    // Giftcode presets & create
    document.querySelectorAll("[data-gc-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = GIFTCODE_PRESETS[btn.dataset.gcPreset];
        if (!p) return;
        $("#gc-code").value = p.code;
        $("#gc-title").value = p.title;
        $("#gc-desc").value = p.desc;
        $("#gc-payload").value = JSON.stringify(p.payload, null, 2);
      });
    });

    $("#adm-code-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      let payload;
      try { payload = JSON.parse($("#gc-payload").value || "{}"); }
      catch (err) { return toast("Reward Payload JSON lỗi: " + err.message); }
      const expRaw = $("#gc-expires").value;
      const expiresAt = expRaw ? new Date(expRaw).toISOString() : null;
      try {
        const res = await rpc("admin_create_redeem_code", {
          p_code: $("#gc-code").value,
          p_title: $("#gc-title").value,
          p_description: $("#gc-desc").value,
          p_reward_payload: payload,
          p_max_uses: Number($("#gc-max").value) || 100,
          p_expires_at: expiresAt
        });
        toast(`Đã phát hành Giftcode: ${res.code}`);
        await Promise.all([loadRedeemCodes(), loadAuditLogs()]);
      } catch (err) { toast("Lỗi tạo Giftcode: " + err.message); }
    });

    $("#adm-code-list").addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        const code = copyBtn.dataset.copyCode;
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
        toast(`Đã copy mã: ${code}`);
        return;
      }
      const togBtn = e.target.closest("[data-toggle-code]");
      if (togBtn) {
        try {
          await rpc("admin_toggle_redeem_code", {
            p_code: togBtn.dataset.toggleCode,
            p_active: togBtn.dataset.nextActive === "1"
          });
          toast("Đã cập nhật trạng thái Giftcode.");
          await Promise.all([loadRedeemCodes(), loadAuditLogs()]);
        } catch (err) { toast("Lỗi: " + err.message); }
      }
    });

    $("#btn-reload-codes").addEventListener("click", () => loadRedeemCodes());
    $("#btn-reload-audit").addEventListener("click", () => loadAuditLogs());
  }

  async function boot() {
    bindEvents();
    if (!initSupabase()) return;
    const { data } = await state.sb.auth.getSession();
    if (data && data.session) {
      await verifyAdminSession();
    }
  }

  document.addEventListener("DOMContentLoaded", boot, { once: true });
})();
