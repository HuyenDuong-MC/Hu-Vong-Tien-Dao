/*
 * Hư Võng Tiên Đạo — v1.8 Đợt 2: Hệ Thống Hư Tổn Nội Tạng.
 *
 * Mỗi lần vận dụng Đại Thiên Lục (Hiến Tế / Trí Nhuận Ngũ Hành / Thương Khương Đăng Giải)
 * làm hao tổn 1-2 trong 5 tạng (Tâm, Can, Tỳ, Phế, Thận), 0-100 mỗi tạng.
 * Tạng hao tổn quá cao (>= ORGAN_CONFIG.gateAt) sẽ CHẶN không cho dùng tiếp hành động
 * liên quan, cho tới khi dùng đan dược điều dưỡng để hạ xuống.
 * Tạng nào chạm 100% ("Suy Kiệt") thì gây debuff toàn thân cho tới khi hạ dưới ngưỡng hồi phục.
 *
 * Hư tổn KHÔNG tự hồi theo thời gian — reset về 0 khi chết / Làm Lại Từ Đầu (thân xác mới).
 * Chỉnh cân bằng ở ORGAN_CONFIG.
 */
const ORGAN_IDS = ["tam", "can", "ty", "phe", "than"];
const ORGAN_LABELS = { tam: "Tâm", can: "Can", ty: "Tỳ", phe: "Phế", than: "Thận" };

const ORGAN_CONFIG = {
  gateAt: 90, // không còn dùng để chặn Đại Thiên Lục nữa, giữ lại cho mục đích khác nếu cần
  collapseAt: 100,
  recoverBelow: 80,
  // Ngưỡng MỞ KHÓA: trung bình 5 tạng phải ĐẠT TỐI THIỂU ngần này mới được dùng — không
  // phải bị chặn khi quá cao như gateAt. Càng hư tổn (rách nát) càng "đủ tư cách" thi triển
  // thần thông sâu hơn, đúng tinh thần "hy sinh thân thể đổi lấy sức mạnh" của nguyên tác.
  unlockThresholds: {
    triNhuan: 50,
    dangGiai: 80
  },
  debuff: {
    outgoingDmgPct: 0.15,
    incomingDmgPct: 0.15
  },
  costs: {
    offering: { ty: 4 },
    offeringUpgrade: { ty: 5, than: 3 },
    triNhuan: { tam: 6, than: 6 },
    dangGiai: { can: 7, phe: 5 }
  }
};

function createInitialOrganDamage() {
  const o = {};
  ORGAN_IDS.forEach((id) => (o[id] = 0));
  return o;
}

function organClamp(v) {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function sanitizeOrganDamage(raw) {
  const base = createInitialOrganDamage();
  if (!raw || typeof raw !== "object") return base;
  ORGAN_IDS.forEach((id) => {
    const v = Number(raw[id]);
    base[id] = Number.isFinite(v) ? organClamp(v) : 0;
  });
  return base;
}

const ORGAN_SYSTEM = {
  config: ORGAN_CONFIG,

  ensure(state) {
    if (!state.organDamage || typeof state.organDamage !== "object") {
      state.organDamage = createInitialOrganDamage();
    }
    return state.organDamage;
  },

  get(state, organId) {
    return organClamp(Number(this.ensure(state)[organId]) || 0);
  },

  getAll(state) {
    const o = this.ensure(state);
    const out = {};
    ORGAN_IDS.forEach((id) => (out[id] = organClamp(o[id])));
    return out;
  },

  isCollapsed(state, organId) {
    return this.get(state, organId) >= ORGAN_CONFIG.collapseAt;
  },

  // Có tạng nào trong danh sách đã quá ngưỡng chặn không (dùng để gate hành động).
  isGated(state, organIds) {
    return organIds.some((id) => this.get(state, id) >= ORGAN_CONFIG.gateAt);
  },

  // Bất kỳ tạng nào đang ở trạng thái Suy Kiệt (>=100, chưa hồi dưới ngưỡng recoverBelow)?
  hasActiveCollapse(state) {
    const o = this.ensure(state);
    return ORGAN_IDS.some((id) => organClamp(o[id]) >= ORGAN_CONFIG.recoverBelow && (state.organCollapsedFlags || {})[id]);
  },

  // Gọi sau mỗi lần cộng dồn tổn thương để cập nhật cờ "đang suy kiệt" (dùng hysteresis:
  // vào suy kiệt ở 100, chỉ thoát khi hạ xuống dưới recoverBelow).
  syncCollapseFlags(state) {
    const o = this.ensure(state);
    if (!state.organCollapsedFlags || typeof state.organCollapsedFlags !== "object") {
      state.organCollapsedFlags = {};
    }
    ORGAN_IDS.forEach((id) => {
      const v = organClamp(o[id]);
      if (v >= ORGAN_CONFIG.collapseAt) state.organCollapsedFlags[id] = true;
      else if (v < ORGAN_CONFIG.recoverBelow) state.organCollapsedFlags[id] = false;
    });
  },

  addDamage(state, costs, logFn) {
    const o = this.ensure(state);
    const changed = [];
    Object.keys(costs || {}).forEach((id) => {
      if (!ORGAN_IDS.includes(id)) return;
      const before = organClamp(o[id]);
      const after = organClamp(before + Number(costs[id] || 0));
      o[id] = after;
      if (after !== before) changed.push(`${ORGAN_LABELS[id]} ${before}→${after}`);
    });
    this.syncCollapseFlags(state);
    if (changed.length && logFn) {
      logFn(`Ngũ Tạng hao tổn: ${changed.join(", ")}.`);
    }
    if (ORGAN_IDS.some((id) => this.isCollapsed(state, id)) && logFn) {
      const collapsed = ORGAN_IDS.filter((id) => this.isCollapsed(state, id)).map((id) => ORGAN_LABELS[id]);
      logFn(`[${collapsed.join(", ")}] đã Suy Kiệt (100%) — toàn thân suy nhược cho tới khi dùng đan dược điều dưỡng.`);
    }
  },

  // Dùng trước khi cho phép 1 hành động Đại Thiên Lục: trả về lý do chặn hoặc null nếu được phép.
  // (Giữ lại để dùng cho việc khác nếu cần — Trí Nhuận/Đăng Giai không còn dùng hàm này nữa.)
  checkGate(state, organIds) {
    const blocking = organIds.filter((id) => this.get(state, id) >= ORGAN_CONFIG.gateAt);
    if (blocking.length === 0) return null;
    const detail = blocking.map((id) => `${ORGAN_LABELS[id]} ${this.get(state, id)}/100`).join(", ");
    return `Ngũ Tạng đã hao tổn quá mức (${detail}) — cần đan dược điều dưỡng trước khi tiếp tục vận dụng Đại Thiên Lục.`;
  },

  getAverage(state) {
    const o = this.getAll(state);
    const sum = ORGAN_IDS.reduce((s, id) => s + o[id], 0);
    return Math.round((sum / ORGAN_IDS.length) * 10) / 10;
  },

  // Ngưỡng MỞ KHÓA: trung bình 5 tạng phải đạt TỐI THIỂU minAvg mới được dùng hành động.
  // Trả về lý do chặn hoặc null nếu đủ điều kiện.
  checkUnlockThreshold(state, minAvg, actionLabel) {
    const avg = this.getAverage(state);
    if (avg >= minAvg) return null;
    return `${actionLabel} cần thân thể đã hao tổn trung bình ít nhất ${minAvg}% (hiện tại ${avg}%) mới đủ "tư cách" thi triển — hãy để ngũ tạng tổn thương thêm trước khi dùng.`;
  },

  heal(state, amount, logFn, organIds = ORGAN_IDS) {
    const o = this.ensure(state);
    const changed = [];
    organIds.forEach((id) => {
      if (!ORGAN_IDS.includes(id)) return;
      const before = organClamp(o[id]);
      const after = organClamp(before - Math.abs(Number(amount) || 0));
      o[id] = after;
      if (after !== before) changed.push(`${ORGAN_LABELS[id]} ${before}→${after}`);
    });
    this.syncCollapseFlags(state);
    if (changed.length && logFn) {
      logFn(`Đan dược điều dưỡng ngũ tạng: ${changed.join(", ")}.`);
    }
  },

  // Hệ số sát thương ra/vào do tạng Suy Kiệt gây ra (dùng trong scalePlayerDamage và
  // applyIncomingDamageWithDaoGuiShield).
  getCombatMultipliers(state) {
    const collapsedCount = ORGAN_IDS.filter((id) => this.isCollapsed(state, id)).length;
    if (collapsedCount === 0) return { outgoing: 1, incoming: 1 };
    return {
      outgoing: Math.max(0.3, 1 - ORGAN_CONFIG.debuff.outgoingDmgPct * collapsedCount),
      incoming: 1 + ORGAN_CONFIG.debuff.incomingDmgPct * collapsedCount
    };
  },

  render(state) {
    if (typeof document === "undefined") return;
    // Ngũ Tạng Hư Tổn là cơ chế CHUNG cho mọi nhánh — luôn hiện, không gate theo trang bị
    // hay branchId. Đại Thiên Lục chỉ là MỘT nguồn gây hư tổn (độc quyền Đạo Quỷ) và dùng
    // tạng làm điều kiện kích hoạt cuối của riêng nó, không phải điều kiện của cả hệ thống.
    const box = document.getElementById("organ-damage-panel");
    if (!box) return;
    const o = this.getAll(state);
    box.innerHTML = ORGAN_IDS.map((id) => {
      const v = o[id];
      const collapsed = this.isCollapsed(state, id);
      return `
        <div class="organ-row${collapsed ? " organ-collapsed" : ""}">
          <span class="organ-name">${ORGAN_LABELS[id]}</span>
          <div class="bar organ-bar-wrap"><div class="fill organ-fill" style="width:${v}%"></div></div>
          <strong class="organ-val">${v}/100</strong>
        </div>
      `;
    }).join("");
  }
};
