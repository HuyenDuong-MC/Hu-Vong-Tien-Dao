(function () {
  const AUDIO_SYNC_SYMBOL = Symbol.for("hvtd.audio-sync");
  const SHARED_STORAGE_KEY = "hvtd-audio-enabled-v1";
  const LEGACY_SOUND_STORAGE_KEY = "hvtd-sound-enabled-v1";
  const LEGACY_MUTE_STORAGE_KEY = "hvtd-music-muted-v1";
  const SOUND_CHANGE_EVENT = "hvtd:sound-change";

  if (window[AUDIO_SYNC_SYMBOL]) return;

  let soundEnabled;

  function writePreferences(enabled) {
    try {
      localStorage.setItem(SHARED_STORAGE_KEY, String(enabled));
      localStorage.setItem(LEGACY_SOUND_STORAGE_KEY, String(enabled));
      localStorage.setItem(LEGACY_MUTE_STORAGE_KEY, String(!enabled));
    } catch (error) {
      // Audio controls remain usable when storage is unavailable.
    }
  }

  function getEnabled() {
    if (typeof soundEnabled === "boolean") return soundEnabled;

    try {
      const storedSharedState = localStorage.getItem(SHARED_STORAGE_KEY);
      if (storedSharedState !== null) {
        soundEnabled = storedSharedState === "true";
      } else {
        const legacySoundState = localStorage.getItem(LEGACY_SOUND_STORAGE_KEY);
        const legacyMutedState = localStorage.getItem(LEGACY_MUTE_STORAGE_KEY);
        soundEnabled = legacySoundState !== null
          ? legacySoundState === "true"
          : legacyMutedState !== "true";
      }
    } catch (error) {
      soundEnabled = true;
    }

    writePreferences(soundEnabled);
    return soundEnabled;
  }

  function setEnabled(enabled) {
    const nextState = Boolean(enabled);
    const previousState = getEnabled();
    soundEnabled = nextState;
    writePreferences(nextState);
    if (previousState === nextState) return;

    window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, {
      detail: { enabled: nextState, previous: previousState }
    }));
  }

  Object.defineProperty(window, AUDIO_SYNC_SYMBOL, {
    value: Object.freeze({ getEnabled, setEnabled }),
    configurable: false,
    enumerable: false,
    writable: false
  });
})();
