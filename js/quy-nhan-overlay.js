/*
 * Quỷ Nhãn — lớp phủ toàn màn hình (v1.8.10).
 * - show(id):  gặp Quỷ Nhãn -> hiện toàn màn hình vài giây (chạm để bỏ qua), sau đó mờ xuống làm nền ám khí
 *              (không chặn thao tác, trộn kiểu "screen" nên chữ vẫn đọc được).
 * - hide():    tắt lớp phủ.
 * - playRevival(onDone): Phục Tô chạm 100% -> chiếu cảnh sống lại toàn màn hình (không thể thao tác),
 *              xong mới gọi onDone() (lúc đó game mới hiện log tử vong).
 * Cần QUY_NHAN_FX (js/quy-nhan-fx.js).
 */
const QUY_NHAN_OVERLAY = (function () {
  const INTRO_MS = 3200;
  const REVIVAL_MS = 5200;
  const REVIVAL_SKIPPABLE_AFTER_MS = 3200;
  const RESULT_MS = 3000;
  const RESULT_SKIPPABLE_AFTER_MS = 1500;
  const AMBIENT_OPACITY = 0.3;

  let root = null;
  let canvas = null;
  let currentId = null;
  let timers = [];
  let mode = "off"; // off | intro | ambient | result | revival

  function later(fn, ms) {
    const t = setTimeout(fn, ms);
    timers.push(t);
    return t;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function ensureDom() {
    if (root) return;
    root = document.createElement("div");
    root.id = "quy-nhan-overlay";
    root.style.cssText = [
      "position:fixed", "inset:0", "z-index:9000", "background:#030102",
      "opacity:0", "pointer-events:none", "transition:opacity .6s ease",
      "display:none"
    ].join(";");
    canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%;";
    root.appendChild(canvas);
    document.body.appendChild(root);
  }

  function startFx() {
    if (typeof QUY_NHAN_FX === "undefined") return false;
    QUY_NHAN_FX.start(canvas, { fullscreen: true });
    return true;
  }

  function setAmbient() {
    mode = "ambient";
    root.style.pointerEvents = "none";
    root.style.background = "transparent";
    root.style.mixBlendMode = "screen";
    root.style.opacity = String(AMBIENT_OPACITY);
  }

  const api = {
    show(id) {
      if (typeof document === "undefined") return;
      if (mode === "revival" || mode === "result") return;
      if (currentId === id && mode !== "off") return;
      ensureDom();
      clearTimers();
      currentId = id;
      root.style.display = "block";
      root.style.background = "#030102";
      root.style.mixBlendMode = "normal";
      root.style.pointerEvents = "auto";
      if (!startFx()) { api.hide(); return; }
      mode = "intro";
      requestAnimationFrame(() => { root.style.opacity = "1"; });
      const toAmbient = () => { if (mode === "intro") setAmbient(); };
      root.onpointerdown = toAmbient;
      later(toAmbient, INTRO_MS);
    },

    hide() {
      if (!root || mode === "revival" || mode === "result") return;
      clearTimers();
      currentId = null;
      mode = "off";
      root.onpointerdown = null;
      root.style.opacity = "0";
      root.style.pointerEvents = "none";
      later(() => {
        if (mode !== "off") return;
        root.style.display = "none";
        if (typeof QUY_NHAN_FX !== "undefined") QUY_NHAN_FX.stop();
      }, 700);
    },

    // Kết quả chọn quy luật: đoán sai (mắt phụ bung ra, vỡ) hoặc đoán đúng (mắt khép lại), ~3 giây rồi mới xử lý kết quả.
    playResult(correct, onDone) {
      if (typeof document === "undefined") { if (onDone) onDone(); return; }
      if (mode === "result" || mode === "revival") return;
      ensureDom();
      clearTimers();
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimers();
        mode = "off";
        currentId = null;
        root.onpointerdown = null;
        root.style.zIndex = "9000";
        root.style.pointerEvents = "none";
        if (typeof onDone === "function") onDone(); // game xử lý kết quả + render (render sẽ tự ẩn lớp phủ nếu hết cảnh)
        if (mode === "off") api.hide();
      };
      if (typeof QUY_NHAN_FX === "undefined") { finish(); return; }
      mode = "result";
      root.style.display = "block";
      root.style.zIndex = "20000";
      root.style.background = "#030102";
      root.style.mixBlendMode = "normal";
      root.style.pointerEvents = "auto";
      root.style.transition = "opacity .35s ease";
      if (!QUY_NHAN_FX.isRunning || !QUY_NHAN_FX.isRunning()) startFx();
      root.style.opacity = "1";
      QUY_NHAN_FX.setPhase(correct ? "correct" : "wrong");
      root.onpointerdown = null;
      later(() => { root.onpointerdown = finish; }, RESULT_SKIPPABLE_AFTER_MS);
      later(finish, RESULT_MS);
    },

    playRevival(onDone) {
      if (typeof document === "undefined") { if (onDone) onDone(); return; }
      ensureDom();
      clearTimers();
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimers();
        mode = "off";
        currentId = null;
        root.onpointerdown = null;
        if (typeof QUY_NHAN_FX !== "undefined") QUY_NHAN_FX.stop();
        root.style.display = "none";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        root.style.zIndex = "9000";
        if (typeof onDone === "function") onDone();
      };
      if (typeof QUY_NHAN_FX === "undefined") { finish(); return; }
      mode = "revival";
      root.style.display = "block";
      root.style.zIndex = "20000";
      root.style.background = "#030102";
      root.style.mixBlendMode = "normal";
      root.style.pointerEvents = "auto";
      root.style.transition = "opacity .35s ease";
      if (!QUY_NHAN_FX.isRunning || !QUY_NHAN_FX.isRunning()) startFx();
      root.style.opacity = "1";
      QUY_NHAN_FX.setPhase("revival");
      root.onpointerdown = null;
      later(() => { root.onpointerdown = finish; }, REVIVAL_SKIPPABLE_AFTER_MS);
      later(finish, REVIVAL_MS);
    },

    // Lô 9D: Chiếu đúng màn xuất hiện sẵn của Quỷ Nhãn, xong hoặc chạm bỏ qua thì dọn sạch overlay rồi mới gọi onDone()
    playIntro(id, onDone) {
      if (typeof document === "undefined") { if (typeof onDone === "function") onDone(); return; }
      if (mode === "revival" || mode === "result") { if (typeof onDone === "function") onDone(); return; }
      ensureDom();
      clearTimers();
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimers();
        mode = "off";
        currentId = null;
        root.onpointerdown = null;
        if (typeof QUY_NHAN_FX !== "undefined") QUY_NHAN_FX.stop();
        root.style.display = "none";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        root.style.zIndex = "9000";
        if (typeof onDone === "function") onDone();
      };
      if (typeof QUY_NHAN_FX === "undefined") { finish(); return; }
      currentId = id || "quy-nhan-domain";
      mode = "intro";
      root.style.display = "block";
      root.style.zIndex = "9000";
      root.style.background = "#030102";
      root.style.mixBlendMode = "normal";
      root.style.pointerEvents = "auto";
      if (!startFx()) { finish(); return; }
      requestAnimationFrame(() => { if (mode === "intro") root.style.opacity = "1"; });
      root.onpointerdown = finish;
      later(finish, INTRO_MS);
    },

    forceStop() {
      clearTimers();
      mode = "off";
      currentId = null;
      if (root) {
        root.onpointerdown = null;
        root.style.display = "none";
        root.style.opacity = "0";
        root.style.pointerEvents = "none";
        root.style.zIndex = "9000";
      }
      if (typeof QUY_NHAN_FX !== "undefined") QUY_NHAN_FX.stop();
    },

    get mode() { return mode; },
    get busy() { return mode === "result" || mode === "revival"; }
  };
  return api;
})();
