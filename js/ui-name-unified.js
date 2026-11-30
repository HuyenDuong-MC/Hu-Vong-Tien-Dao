function syncCharNameInputs(value) {
  const clean = String(value ?? "");
  const ids = ["input-char-name", "input-char-name-profile"];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.value !== clean) {
      el.value = clean;
    }
  });
}

function applyCharNameFromInput(sourceEl) {
  if (typeof gameState === "undefined") return;
  const raw = sourceEl ? sourceEl.value : "";
  const cleaned = String(raw || "").trim().slice(0, 28);
  gameState.characterName = cleaned;
  syncCharNameInputs(cleaned);
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
  if (typeof render === "function") {
    render();
  }
}

function randomizeCharNameAndRender() {
  if (typeof gameState === "undefined") return;
  const nextName =
    typeof rollRandomCharacterName === "function"
      ? rollRandomCharacterName()
      : "Vô Danh Đạo Nhân";
  gameState.characterName = nextName;
  syncCharNameInputs(nextName);
  if (typeof saveGameState === "function") {
    saveGameState(gameState);
  }
  if (typeof render === "function") {
    render();
  }
}

function bindAndSyncCharNameUi() {
  if (typeof gameState === "undefined") return;
  const current = String(gameState.characterName || "");
  syncCharNameInputs(current);

  const pairs = [
    { inputId: "input-char-name-profile", randomBtnId: "btn-random-char-name-profile" },
    { inputId: "input-char-name", randomBtnId: "btn-random-char-name" }
  ];

  pairs.forEach(({ inputId, randomBtnId }) => {
    const inp = document.getElementById(inputId);
    if (inp && !inp.dataset.nvNameBound) {
      inp.dataset.nvNameBound = "1";
      inp.addEventListener("input", () => {
        gameState.characterName = String(inp.value || "").trim().slice(0, 28);
        syncCharNameInputs(inp.value);
        if (typeof saveGameState === "function") {
          saveGameState(gameState);
        }
      });
      inp.addEventListener("change", () => applyCharNameFromInput(inp));
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCharNameFromInput(inp);
        }
      });
    }

    const btn = document.getElementById(randomBtnId);
    if (btn && !btn.dataset.nvRandomBound) {
      btn.dataset.nvRandomBound = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        randomizeCharNameAndRender();
      });
    }
  });
}

function installRenderHookOnce() {
  if (window.__nvUnifiedNameRenderWrapped) return;
  if (typeof window.render !== "function") return;
  window.__nvUnifiedNameRenderWrapped = true;
  const origRender = window.render;
  window.render = function (...args) {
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
}

if (typeof window !== "undefined") {
  installRenderHookOnce();
  setTimeout(installRenderHookOnce, 80);
}
