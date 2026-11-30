const __recentRandomCharNames = [];

function generateRandomCharacterName(state) {
  const presets = (typeof GAME_DATA !== "undefined" && GAME_DATA.namePresets) || {};
  const surnames = Array.isArray(presets.surnames) && presets.surnames.length > 0
    ? presets.surnames
    : ["Lâm", "Trần", "Lý", "Chu", "Diệp", "Tống"];
  const commonTitles = Array.isArray(presets.commonTitles) && presets.commonTitles.length > 0
    ? presets.commonTitles
    : ["Vô Danh Đạo Nhân", "Thanh Phong Tán Nhân", "Lữ Nhân Hư Võng"];

  const pool = [...commonTitles];
  const branchId = state && state.branchId;
  const branchTitles = presets.byBranch && presets.byBranch[branchId];
  if (Array.isArray(branchTitles)) {
    branchTitles.forEach((word) => {
      const sur = surnames[Math.floor(Math.random() * surnames.length)];
      pool.push(`${sur} ${word}`);
    });
  }

  const rootName = state && state.root && state.root.name ? String(state.root.name) : "";
  if (rootName && Array.isArray(presets.byRootKeyword)) {
    presets.byRootKeyword.forEach((entry) => {
      if (entry && entry.match && rootName.includes(entry.match) && Array.isArray(entry.titles)) {
        entry.titles.forEach((t) => pool.push(t));
      }
    });
  }

  const freshPool = pool.filter((name) => !__recentRandomCharNames.includes(name));
  const candidates = freshPool.length > 0 ? freshPool : pool;
  const picked = String(candidates[Math.floor(Math.random() * candidates.length)] || "Vô Danh Đạo Nhân").slice(0, 28);

  __recentRandomCharNames.unshift(picked);
  if (__recentRandomCharNames.length > 8) {
    __recentRandomCharNames.pop();
  }

  if (state && typeof state === "object") {
    state.characterName = picked;
  }
  return picked;
}

function bindRandomCharacterNameButton() {
  if (typeof document === "undefined") return;
  const randomNameBtn = document.getElementById("btn-random-char-name");
  const charNameInput = document.getElementById("input-char-name");
  if (randomNameBtn && charNameInput && !randomNameBtn.dataset.bound) {
    randomNameBtn.dataset.bound = "1";
    randomNameBtn.addEventListener("click", () => {
      const nextName = generateRandomCharacterName(typeof gameState !== "undefined" ? gameState : null);
      charNameInput.value = nextName;
      charNameInput.dispatchEvent(new Event("input", { bubbles: true }));
      charNameInput.focus();
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindRandomCharacterNameButton);
  } else {
    bindRandomCharacterNameButton();
  }
}
