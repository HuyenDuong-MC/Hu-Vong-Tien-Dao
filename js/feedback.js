(function () {
  const SOUND_STORAGE_KEY = "hvtd-sound-enabled-v1";
  const FEEDBACK_CLASSES = ["loot", "breakthrough", "encounter", "boss", "restart"];
  const SOUND_SEQUENCES = {
    toggle: [[560, 0.07], [760, 0.08]],
    loot: [[660, 0.08], [880, 0.12]],
    breakthrough: [[392, 0.1], [523, 0.12], [784, 0.18]],
    encounter: [[330, 0.1], [440, 0.1]],
    boss: [[220, 0.14], [294, 0.14], [370, 0.2]],
    restart: [[523, 0.08], [392, 0.1], [262, 0.16]]
  };
  let audioContext = null;
  let feedbackTimer = 0;
  let toastTimer = 0;

  function getAudioSync() {
    return window[Symbol.for("hvtd.audio-sync")];
  }

  function isSoundEnabled() {
    const audioSync = getAudioSync();
    if (audioSync) return audioSync.getEnabled();
    try {
      return localStorage.getItem(SOUND_STORAGE_KEY) === "true";
    } catch (error) {
      return false;
    }
  }

  function playToneSequence(type) {
    if (!isSoundEnabled() || !SOUND_SEQUENCES[type]) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      audioContext = audioContext || new AudioContextClass();
      const context = audioContext;
      const play = () => {
        const startAt = context.currentTime + 0.015;
        SOUND_SEQUENCES[type].forEach(([frequency, duration], index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const noteStart = startAt + index * 0.095;
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(frequency, noteStart);
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.exponentialRampToValueAtTime(0.075, noteStart + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(noteStart);
          oscillator.stop(noteStart + duration + 0.02);
        });
      };

      if (context.state === "suspended") {
        context.resume().then(play).catch(() => {});
      } else {
        play();
      }
    } catch (error) {
      audioContext = null;
    }
  }

  function showFeedbackToast(message) {
    if (!message) return;
    const toast = document.getElementById("nv-feedback-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("is-visible");
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  window.triggerGameFeedback = function (type, message) {
    if (!FEEDBACK_CLASSES.includes(type)) return;
    FEEDBACK_CLASSES.forEach((name) => document.body.classList.remove(`feedback-${name}`));
    window.clearTimeout(feedbackTimer);
    requestAnimationFrame(() => document.body.classList.add(`feedback-${type}`));
    feedbackTimer = window.setTimeout(() => document.body.classList.remove(`feedback-${type}`), 850);
    showFeedbackToast(message);
    playToneSequence(type);
  };

  function bindSoundToggle() {
    const toggle = document.getElementById("sound-toggle");
    const status = document.getElementById("sound-toggle-status");
    if (!toggle) return;

    toggle.checked = isSoundEnabled();
    if (status) status.textContent = toggle.checked ? "Đang bật" : "Đang tắt";
    window.addEventListener("hvtd:sound-change", (event) => {
      const enabled = Boolean(event.detail?.enabled);
      toggle.checked = enabled;
      if (status) status.textContent = enabled ? "Đang bật" : "Đang tắt";
      if (enabled && !event.detail?.previous) playToneSequence("toggle");
    });
    toggle.addEventListener("change", () => {
      const audioSync = getAudioSync();
      if (audioSync) {
        audioSync.setEnabled(toggle.checked);
      } else {
        try {
          localStorage.setItem(SOUND_STORAGE_KEY, String(toggle.checked));
        } catch (error) {
          toggle.checked = false;
        }
      }
      if (status) status.textContent = toggle.checked ? "Đang bật" : "Đang tắt";
      if (!audioSync && toggle.checked) playToneSequence("toggle");
    });
  }

  document.addEventListener("DOMContentLoaded", bindSoundToggle);
})();