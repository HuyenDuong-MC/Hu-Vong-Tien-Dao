// Đoạn bổ sung cho js/ui.js: đồng bộ #input-char-name, #btn-random-char-name và truyền tên vào startGame()

// 1) Trong renderInitModal():
const nameInput = document.getElementById("input-char-name");
if (nameInput && document.activeElement !== nameInput) {
  nameInput.value = String(gameState.characterName || "");
}

// 2) Trong DOMContentLoaded:
const nameInputEl = document.getElementById("input-char-name");
if (nameInputEl && !nameInputEl.dataset.bound) {
  nameInputEl.dataset.bound = "1";
  nameInputEl.addEventListener("input", () => {
    gameState.characterName = String(nameInputEl.value || "").trim().slice(0, 28);
    if (typeof saveGameState === "function") saveGameState(gameState);
  });
}

const randomNameBtn = document.getElementById("btn-random-char-name");
if (randomNameBtn && !randomNameBtn.dataset.bound) {
  randomNameBtn.dataset.bound = "1";
  randomNameBtn.addEventListener("click", () => {
    const picked =
      typeof rollRandomCharacterName === "function"
        ? rollRandomCharacterName()
        : "Cố Hư Võng";
    gameState.characterName = picked;
    if (nameInputEl) nameInputEl.value = picked;
    if (typeof saveGameState === "function") saveGameState(gameState);
    render();
  });
}

// 3) Ở sự kiện click của #btn-start-game:
document.getElementById("btn-start-game")?.addEventListener("click", () => {
  const typedName = document.getElementById("input-char-name")?.value ?? gameState.characterName;
  startGame(typedName);
  render();
});
