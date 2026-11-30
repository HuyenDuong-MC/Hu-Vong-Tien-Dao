/* ============================================================================
 * ui-name-unified.js
 * Gộp & khử trùng lặp từ gop-dat-ten-ngau-nhien.js, random-name-patch.js, ui-char-name-patch.js
 * ============================================================================ */
(function () {
  if (window.__nvUnifiedNameUiLoaded) return;
  window.__nvUnifiedNameUiLoaded = true;

  const RANDOM_NAME_PRESETS = {
    surnames: [
      "Lâm", "Trần", "Lý", "Chu", "Diệp", "Tống", "Mộ", "Hàn",
      "Lục", "Tạ", "Thẩm", "Cố", "Vân", "Bạch", "Khương", "Đỗ"
    ],
    commonTitles: [
      "Vô Danh Đạo Nhân", "Thanh Phong Tán Nhân", "Vọng Nguyệt Khách",
      "Hành Giả Sương Mù", "Lữ Nhân Hư Võng", "Cô Đăng Đạo Tử",
      "Mặc Y Tu Sĩ", "Vô Tâm Khách", "Đoạn Thủy Nhân", "Hàn Sơn Khách"
    ],
    mysticTitles: [
      "U Minh Hành Giả", "Dẫn Hồn Lữ Khách", "Hư Võng Thám Tử",
      "Quỷ Dạ Lữ Nhân", "Cổ Đạo Hành Giả", "Vong Xuyên Khách",
      "Minh Hà Tu Giả", "Linh Diễm Đạo Nhân"
    ],
    rareTitles: [
      "Cửu U Hành Giả", "Nghịch Mệnh Khách", "Táng Hồn Đạo Nhân",
      "Thiên Cơ Lữ Khách", "Huyền Âm Đạo Tử"
    ]
  };

  const recentNames = [];

  function pickNonRepeating(pool) {
    if (!Array.isArray(pool) || pool.length === 0) return "Vô Danh Đạo Nhân";
    const fresh = pool.filter((item) => !recentNames.includes(item));
    const source = fresh.length > 0 ? fresh : pool;
    const picked = source[Math.floor(Math.random() * source.length)];
    recentNames.unshift(picked);
    if (recentNames.length > 8) recentNames.pop();
    return picked;
  }

  function generateRandomCharacterName(state) {
    const targetState = state || (typeof gameState !== "undefined" ? gameState : null);
    const sur = RANDOM_NAME_PRESETS.surnames[Math.floor(Math.random() * RANDOM_NAME_PRESETS.surnames.length)];
    const roll = Math.random();
    let title = "";
    if (roll < 0.15) {
      title = pickNonRepeating(RANDOM_NAME_PRESETS.rareTitles);
    } else if (roll < 0.5) {
      title = pickNonRepeating(RANDOM_NAME_PRESETS.mysticTitles);
    } else {
      title = pickNonRepeating(RANDOM_NAME_PRESETS.commonTitles);
    }

    const formatted = `${sur} • ${title}`.slice(0, 28);
    if (targetState && typeof targetState === "object") {
      targetState.characterName = formatted;
    }
    return formatted;
  }

  function bindAndSyncCharNameUi() {
    if (typeof document === "undefined") return;
    const state = typeof gameState !== "undefined" ? gameState : null;
    const inputEl = document.getElementById("input-char-name");
    const randomBtn = document.getElementById("btn-random-char-name");
    const headerBox = document.getElementById("profile-header-box");

    if (inputEl && state && document.activeElement !== inputEl) {
      const currentVal = String(state.characterName || "");
      if (inputEl.value !== currentVal) {
        inputEl.value = currentVal;
      }
    }

    if (randomBtn && !randomBtn.dataset.nvUnifiedNameBound) {
      randomBtn.dataset.nvUnifiedNameBound = "1";
      randomBtn.addEventListener("click", () => {
        const picked = generateRandomCharacterName(state);
        if (inputEl) {
          inputEl.value = picked;
          inputEl.dispatchEvent(new Event("input", { bubbles: true }));
          inputEl.focus();
        }
        if (typeof saveGameState === "function" && state) {
          saveGameState(state);
        }
        if (typeof render === "function") {
          render();
        }
      });
    }

    if (headerBox && typeof activeTab !== "undefined") {
      headerBox.style.display = activeTab === "profile" ? "" : "none";
    }
  }

  window.generateRandomCharacterName = generateRandomCharacterName;
  window.rollRandomCharacterName = generateRandomCharacterName;

  if (typeof render === "function" && !window.__nvUnifiedNameRenderWrapped) {
    window.__nvUnifiedNameRenderWrapped = true;
    const origRender = render;
    render = function (...args) {
      const res = origRender.apply(this, args);
      bindAndSyncCharNameUi();
      return res;
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindAndSyncCharNameUi);
    } else {
      bindAndSyncCharNameUi();
    }
    setTimeout(bindAndSyncCharNameUi, 120);
  }
})();
