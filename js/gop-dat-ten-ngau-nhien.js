/* ============================================================================
 * Hư Võng Tiên Đạo - Patch Đặt Tên Ngẫu Nhiên (Gộp từ data.js + engine.js + ui.js)
 * ============================================================================ */

const RANDOM_NAME_PRESETS = {
  surnames: [
    "Lâm", "Trần", "Lý", "Chu", "Diệp", "Tống", "Mộ", "Hàn",
    "Lục", "Tạ", "Thẩm", "Cố", "Vân", "Bạch", "Khương", "Đỗ"
  ],
  commonTitles: [
    "Vô Danh Đạo Nhân", "Thanh Phong Tán Nhân", "Vọng Nguyệt Khách",
    "Hành Giả Sương Mù", "Lữ Nhân Hư Võng", "Cô Đăng Đạo Tử",
    "U Minh Lữ Khách", "Thính Vũ Tiên Đồ"
  ],
  byBranch: {
    "luyen-khi": ["Ngự Phong", "Vấn Kiếm", "Minh Khí", "Hành Vân", "Linh Khuyết"],
    "luyen-the": ["Thiết Cốt", "Bất Hoại", "Trấn Nhạc", "Huyết Lô", "Kim Thân"],
    "quy-tu": ["Minh Hồn", "Ám Ảnh", "Dẫn Quỷ", "U Hồn", "Hoàng Tuyền"]
  },
  byRootKeyword: [
    { match: "Quỷ Dị", titles: ["Quỷ Dị Hành Giả", "Vong Hồn Chi Chủ", "Sát Ý Đạo Nhân"] },
    { match: "Ô Nhiễm", titles: ["Uế Khí Lữ Khách", "Tà Ảnh Đạo Đồ", "Trọc Khí Hành Giả"] },
    { match: "Hỏa", titles: ["Xích Diễm Đạo Nhân", "Hỏa Ảnh Tán Nhân"] },
    { match: "Thủy", titles: ["Hàn Thủy Khách", "Thương Hải Lữ Nhân"] },
    { match: "Thổ", titles: ["Hậu Thổ Đạo Tử", "Nham Tích Hành Giả"] },
    { match: "Mộc", titles: ["Thanh Mộc Tán Nhân", "Linh Thảo Khách"] },
    { match: "Kim", titles: ["Canh Kim Kiếm Khách", "Bạch Mang Đạo Nhân"] },
    { match: "Lôi", titles: ["Dẫn Lôi Khách", "Lôi Phạt Đạo Tử"] },
    { match: "Băng", titles: ["Hàn Băng Tán Nhân", "Vạn Cổ Băng Khách"] },
    { match: "Ám", titles: ["U Ám Hành Giả", "Hắc Vụ Lữ Nhân"] },
    { match: "Quang", titles: ["Minh Quang Đạo Nhân", "Hi Quang Lữ Khách"] }
  ]
};

if (typeof GAME_DATA !== "undefined" && !GAME_DATA.namePresets) {
  GAME_DATA.namePresets = RANDOM_NAME_PRESETS;
}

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
