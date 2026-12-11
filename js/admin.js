/*
 * Hư Võng Tiên Đạo — Admin Test Tool.
 * Chỉ dùng nội bộ khi test, KHÔNG public. Đọc/ghi thẳng vào gameState (cùng localStorage
 * key với game thật qua state.js) và storage riêng của Suy Tàn Thế Giới (world-decay.js).
 * Không nạp ui.js nên không gọi render() của game thật — tool này tự vẽ form riêng.
 */
const AdminTool = (() => {
  function log(msg) {
    const el = document.getElementById("log");
    if (!el) return;
    const time = new Date().toLocaleTimeString("vi-VN");
    el.textContent = `[${time}] ${msg}\n` + el.textContent;
  }

  function fillBranchSelect() {
    const sel = document.getElementById("f-branch");
    if (!sel || typeof GAME_DATA === "undefined") return;
    sel.innerHTML = (GAME_DATA.branches || [])
      .map((b) => `<option value="${b.id}">${b.id} — ${b.name || ""}</option>`)
      .join("");
  }

  function fillItemSelect() {
    const sel = document.getElementById("f-item-add");
    if (!sel || typeof ITEM_DATA === "undefined") return;
    const all = [
      ...(ITEM_DATA.equipment || []).map((i) => ({ id: i.id, name: i.name, tag: "Trang bị" })),
      ...(ITEM_DATA.sm || []).map((i) => ({ id: i.id, name: i.name, tag: i.tag || "SM/Đan" }))
    ];
    sel.innerHTML = all.map((i) => `<option value="${i.id}">${i.name} (${i.id})</option>`).join("");
  }

  function fillNguQuySelect() {
    const sel = document.getElementById("f-nguquy-add");
    if (!sel || typeof QUY_DI_POOL === "undefined") return;
    sel.innerHTML = QUY_DI_POOL.filter((d) => d.tamable)
      .map((d) => `<option value="${d.id}">${d.name} (cấp ${d.rank})</option>`)
      .join("");
  }

  function renderOrganSliders() {
    const box = document.getElementById("organ-sliders");
    if (!box || typeof ORGAN_IDS === "undefined") return;
    box.innerHTML = ORGAN_IDS.map((id) => `
      <div class="row" style="flex-direction:column; align-items:stretch;">
        <label style="width:auto;">${ORGAN_LABELS[id]}</label>
        <div style="display:flex; align-items:center; gap:8px;">
          <input type="range" min="0" max="100" id="organ-${id}" oninput="AdminTool.onOrganInput('${id}')">
          <span class="val" id="organ-${id}-v">0</span>
        </div>
      </div>
    `).join("");
  }

  function syncFormFromState() {
    const s = gameState;
    document.getElementById("f-branch").value = s.branchId || "";
    document.getElementById("f-nguyenAnh").value = s.nguyenAnhChoice || "";
    document.getElementById("f-hp").value = Math.round(Number(s.hp || 0));
    document.getElementById("f-maxhp").value = Math.round(Number(s.maxHp || 0));
    document.getElementById("f-sanity").value = Math.round(Number(s.sanity || 0));
    document.getElementById("f-maxsanity").value = Math.round(Number(s.maxSanity || 0));
    document.getElementById("f-ghost").value = Number(s.ghostTaint || 0);
    document.getElementById("f-ghost-v").textContent = Number(s.ghostTaint || 0);
    document.getElementById("f-mut").value = Number(s.mutTaint || 0);
    document.getElementById("f-mut-v").textContent = Number(s.mutTaint || 0);

    const decay = WORLD_DECAY.getMeta();
    document.getElementById("f-decay").value = decay.decay;
    document.getElementById("f-decay-v").textContent = decay.decay + "%";
    document.getElementById("f-deaths").value = decay.deaths;

    const organ = ORGAN_SYSTEM.getAll(s);
    ORGAN_IDS.forEach((id) => {
      const slider = document.getElementById(`organ-${id}`);
      const label = document.getElementById(`organ-${id}-v`);
      if (slider) slider.value = organ[id];
      if (label) label.textContent = organ[id] + "%";
    });

    const sealed = NGU_QUY_SYSTEM.getSealed(s);
    document.getElementById("nguquy-count").textContent = `${sealed.length}/${NGU_QUY_CONFIG.maxSlots}`;
    const listEl = document.getElementById("nguquy-sealed-list");
    listEl.innerHTML = sealed.length === 0
      ? '<div style="color:#6b7280; font-size:0.8rem;">Chưa giam quỷ nào.</div>'
      : sealed.map((e, idx) => `
          <div class="row">
            <label style="width:auto; min-width:140px;">${e.def.name}</label>
            <input type="range" min="0" max="100" value="${e.revival}" oninput="AdminTool.onRevivalInput(${idx}, this.value)">
            <span class="val">${e.revival}%</span>
            <button class="danger" onclick="AdminTool.removeSealed(${idx})">Thả</button>
          </div>
        `).join("");

    const inv = Array.isArray(s.inventory) ? s.inventory : [];
    const counts = {};
    inv.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const invEl = document.getElementById("inventory-pills");
    invEl.innerHTML = Object.keys(counts).length === 0
      ? '<span style="color:#6b7280; font-size:0.8rem;">Trống.</span>'
      : Object.entries(counts).map(([id, n]) => `
          <span class="pill">${id} ×${n} <button onclick="AdminTool.removeItem('${id}')">x</button></span>
        `).join("");
  }

  function readFormIntoState() {
    const s = gameState;
    s.branchId = document.getElementById("f-branch").value;
    s.nguyenAnhChoice = document.getElementById("f-nguyenAnh").value || null;
    s.hp = Number(document.getElementById("f-hp").value) || 0;
    s.maxHp = Number(document.getElementById("f-maxhp").value) || 1;
    s.sanity = Number(document.getElementById("f-sanity").value) || 0;
    s.maxSanity = Number(document.getElementById("f-maxsanity").value) || 1;
    s.ghostTaint = Number(document.getElementById("f-ghost").value) || 0;
    s.mutTaint = Number(document.getElementById("f-mut").value) || 0;
  }

  return {
    init() {
      fillBranchSelect();
      fillItemSelect();
      fillNguQuySelect();
      renderOrganSliders();
      this.reloadFromSave();

      document.getElementById("f-ghost").addEventListener("input", (e) => {
        document.getElementById("f-ghost-v").textContent = e.target.value;
      });
      document.getElementById("f-mut").addEventListener("input", (e) => {
        document.getElementById("f-mut-v").textContent = e.target.value;
      });
      document.getElementById("f-decay").addEventListener("input", (e) => {
        document.getElementById("f-decay-v").textContent = e.target.value + "%";
      });
    },

    reloadFromSave() {
      gameState = loadGameState();
      syncFormFromState();
      log("Đã nạp lại từ save hiện tại.");
    },

    commit() {
      readFormIntoState();
      ORGAN_IDS.forEach((id) => {
        const v = Number(document.getElementById(`organ-${id}`).value) || 0;
        ORGAN_SYSTEM.ensure(gameState)[id] = v;
      });
      ORGAN_SYSTEM.syncCollapseFlags(gameState);
      saveGameState(gameState);
      const d = Number(document.getElementById("f-decay").value) || 0;
      const deaths = Number(document.getElementById("f-deaths").value) || 0;
      WORLD_DECAY.setDecay(d);
      WORLD_DECAY.setDeaths(deaths);
      syncFormFromState();
      log("Đã lưu xuống save. Mở lại trang game thật và tải lại để thấy thay đổi.");
    },

    onOrganInput(id) {
      document.getElementById(`organ-${id}-v`).textContent = document.getElementById(`organ-${id}`).value + "%";
    },

    onRevivalInput(idx, value) {
      const sealed = NGU_QUY_SYSTEM.ensure(gameState);
      if (sealed[idx]) sealed[idx].revival = Number(value) || 0;
      saveGameState(gameState);
      syncFormFromState();
    },

    removeSealed(idx) {
      const sealed = NGU_QUY_SYSTEM.ensure(gameState);
      const removed = sealed.splice(idx, 1);
      saveGameState(gameState);
      syncFormFromState();
      log(`Đã thả quỷ: ${removed[0] ? removed[0].id : "?"}.`);
    },

    forceSeal() {
      const id = document.getElementById("f-nguquy-add").value;
      if (!id) return;
      const sealed = NGU_QUY_SYSTEM.ensure(gameState);
      if (sealed.length >= NGU_QUY_CONFIG.maxSlots) {
        log("Hết ô Ngự Quỷ (5/5), không giam thêm được.");
        return;
      }
      sealed.push({ id, revival: 0 });
      saveGameState(gameState);
      syncFormFromState();
      log(`Đã giam ngay (bỏ qua luật): ${id}.`);
    },

    addItem() {
      const id = document.getElementById("f-item-add").value;
      if (!id) return;
      if (!Array.isArray(gameState.inventory)) gameState.inventory = [];
      gameState.inventory.push(id);
      saveGameState(gameState);
      syncFormFromState();
      log(`Đã thêm vật phẩm: ${id}.`);
    },

    removeItem(id) {
      const idx = (gameState.inventory || []).indexOf(id);
      if (idx !== -1) gameState.inventory.splice(idx, 1);
      saveGameState(gameState);
      syncFormFromState();
      log(`Đã bớt 1 vật phẩm: ${id}.`);
    },

    applyWorldDecayNow() {
      const d = Number(document.getElementById("f-decay").value) || 0;
      WORLD_DECAY.setDecay(d);
      log(`Đã áp Suy Tàn Thế Giới = ${d}% (lưu riêng, không cần bấm Lưu Xuống Save).`);
    },

    exportSave() {
      const blob = {
        save: JSON.parse(localStorage.getItem(SAVE_STORAGE_KEY) || "null"),
        world: JSON.parse(localStorage.getItem(WORLD_DECAY_STORAGE_KEY) || "null")
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(blob, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `hu-vong-tien-dao-save-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      log("Đã xuất file save.");
    },

    importSave(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const blob = JSON.parse(reader.result);
          if (blob.save) localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(blob.save));
          if (blob.world) localStorage.setItem(WORLD_DECAY_STORAGE_KEY, JSON.stringify(blob.world));
          this.reloadFromSave();
          log(`Đã nạp file save: ${file.name}.`);
        } catch (e) {
          log("Lỗi đọc file: " + e.message);
        }
      };
      reader.readAsText(file);
    },

    resetSave() {
      if (!confirm("Xóa toàn bộ save hiện tại (không ảnh hưởng Suy Tàn Thế Giới)? Không hoàn tác được.")) return;
      localStorage.removeItem(SAVE_STORAGE_KEY);
      this.reloadFromSave();
      log("Đã xóa save — nhân vật sẽ bắt đầu lại từ đầu ở trang game thật.");
    }
  };
})();

document.addEventListener("DOMContentLoaded", () => AdminTool.init());
