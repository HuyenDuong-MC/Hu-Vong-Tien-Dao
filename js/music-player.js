(function () {
  const TRACKS = [
    "Hộp Bát Âm .mp3",
    "Đan Dương Tử .mp3",
    "Lan Đình Tự .mp3",
    "Thành Tiên .mp3",
    "Life's a struggle .mp3"
  ];
  const SHUFFLE_STORAGE_KEY = "hvtd-music-shuffle-v1";
  const MUTE_STORAGE_KEY = "hvtd-music-muted-v1";
  const PANEL_STORAGE_KEY = "hvtd-music-panel-open-v1";
  const audio = new Audio();
  let trackIndex = 0;
  let isPlaying = false;
  let isShuffle = false;
  let isMuted = false;
  let isPanelOpen = false;
  let isBound = false;

  function getAudioSync() {
    return window[Symbol.for("hvtd.audio-sync")];
  }

  function readPreference(key) {
    try {
      return localStorage.getItem(key) === "true";
    } catch (error) {
      return false;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (error) {
      // Playback controls remain usable when storage is unavailable.
    }
  }

  function getTrackUrl(filename) {
    const encodedFilename = encodeURIComponent(filename).replace(/[!'()*]/g, (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    );
    const base = (typeof document !== "undefined" && document.baseURI) ? document.baseURI : "http://localhost/";
    return new URL(`assets/audio/${encodedFilename}`, base).href;
  }

  function getTrackLabel(filename) {
    return filename.trim().replace(/\.mp3$/i, "").trim();
  }

  function setPanelOpen(open, persist = true) {
    const controls = document.getElementById("music-player-controls");
    const panelToggle = document.getElementById("music-panel-toggle");
    const root = document.querySelector(".music-player");
    isPanelOpen = Boolean(open);
    if (controls) controls.hidden = !isPanelOpen;
    if (root) root.classList.toggle("is-expanded", isPanelOpen);
    if (panelToggle) {
      panelToggle.setAttribute("aria-expanded", String(isPanelOpen));
      panelToggle.textContent = isPanelOpen ? "▴" : "▾";
      panelToggle.setAttribute("aria-label", isPanelOpen ? "Thu gọn Hộp Bát Thanh" : "Mở Hộp Bát Thanh");
      panelToggle.classList.toggle("is-active", isPanelOpen);
    }
    if (persist) savePreference(PANEL_STORAGE_KEY, isPanelOpen);
  }

  function updateControls(statusText) {
    const root = document.querySelector(".music-player");
    const trackLabel = document.getElementById("music-track-label");
    const popoverTrack = document.getElementById("music-popover-track");
    const trackPicker = document.getElementById("music-track-picker");
    const status = document.getElementById("music-player-status");
    const playButton = document.getElementById("music-play-toggle");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");

    const trackText = `${trackIndex + 1}/${TRACKS.length} · ${getTrackLabel(TRACKS[trackIndex])}`;
    if (trackLabel) {
      trackLabel.textContent = trackText;
      trackLabel.title = trackText;
    }
    if (popoverTrack) {
      popoverTrack.textContent = trackText;
      popoverTrack.title = trackText;
    }
    if (trackPicker && trackPicker.value !== String(trackIndex)) trackPicker.value = String(trackIndex);
    if (status && statusText) status.textContent = statusText;
    if (root) root.classList.toggle("is-playing", isPlaying && !isMuted);
    if (playButton) {
      playButton.textContent = isPlaying ? "⏸" : "▶";
      playButton.setAttribute("aria-pressed", String(isPlaying));
      playButton.setAttribute("aria-label", isPlaying ? "Tạm dừng nhạc" : "Phát nhạc");
      playButton.title = isPlaying ? "Tạm dừng" : "Phát";
      playButton.classList.toggle("is-playing", isPlaying);
    }
    if (muteButton) {
      muteButton.textContent = isMuted ? "🔊 Bật" : "🔇 Tắt";
      muteButton.setAttribute("aria-pressed", String(isMuted));
      muteButton.setAttribute("aria-label", isMuted ? "Bật tiếng" : "Tắt tiếng");
      muteButton.classList.toggle("is-active", isMuted);
    }
    if (shuffleButton) {
      shuffleButton.setAttribute("aria-pressed", String(isShuffle));
      shuffleButton.classList.toggle("is-active", isShuffle);
    }
  }

  function showPlaybackFailure() {
    isPlaying = false;
    updateControls("Chưa tải được tệp; hãy thêm MP3 vào assets/audio/.");
  }

  function playCurrentTrack() {
    try {
      const targetUrl = getTrackUrl(TRACKS[trackIndex]);
      const srcChanged = audio.src !== targetUrl;
      if (srcChanged) {
        audio.src = targetUrl;
      }
      audio.muted = isMuted;
      if (srcChanged) {
        audio.load();
      }
      const playback = audio.play();
      if (playback && typeof playback.then === "function") {
        playback.then(() => {
          isPlaying = true;
          updateControls("Đang phát");
        }).catch(showPlaybackFailure);
      } else {
        isPlaying = true;
        updateControls("Đang phát");
      }
    } catch (error) {
      showPlaybackFailure();
    }
  }

  function getAdjacentTrackIndex(direction) {
    if (isShuffle) {
      if (TRACKS.length < 2) return trackIndex;
      let nextIndex = trackIndex;
      while (nextIndex === trackIndex) {
        nextIndex = Math.floor(Math.random() * TRACKS.length);
      }
      return nextIndex;
    }
    return (trackIndex + direction + TRACKS.length) % TRACKS.length;
  }

  function switchTrack(shouldPlay, direction = 1) {
    trackIndex = getAdjacentTrackIndex(direction);
    const label = direction < 0 ? "bài trước" : "bài tiếp theo";
    updateControls(shouldPlay ? `Đang tải ${label}...` : `Đã chọn ${label}`);
    if (shouldPlay) playCurrentTrack();
  }

  let cutsceneDepth = 0;
  let resumeAfterCutscene = false;
  let cutsceneTrackIndex = null;

  function handleCutsceneAudioEvent(active) {
    if (active) {
      cutsceneDepth += 1;
      if (cutsceneDepth === 1) {
        resumeAfterCutscene = Boolean(isPlaying && !audio.paused);
        cutsceneTrackIndex = trackIndex;
        if (resumeAfterCutscene) audio.pause();
      }
      return;
    }
    cutsceneDepth = Math.max(0, cutsceneDepth - 1);
    if (cutsceneDepth === 0 && resumeAfterCutscene) {
      const prevTrackIdx = cutsceneTrackIndex;
      resumeAfterCutscene = false;
      cutsceneTrackIndex = null;
      if (isPlaying && !isMuted) {
        const targetUrl = getTrackUrl(TRACKS[trackIndex]);
        const trackUnchanged = prevTrackIdx === trackIndex || (audio.src && audio.src === targetUrl);
        if (trackUnchanged) {
          const playback = audio.play();
          if (playback && typeof playback.catch === "function") playback.catch(() => {});
        } else {
          playCurrentTrack();
        }
      }
    } else if (cutsceneDepth === 0) {
      cutsceneTrackIndex = null;
    }
  }

  function bindMusicPlayer() {
    if (isBound) return;
    const root = document.querySelector(".music-player");
    const playButton = document.getElementById("music-play-toggle");
    const panelToggle = document.getElementById("music-panel-toggle");
    const nextButton = document.getElementById("music-next-track");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");
    const trackPicker = document.getElementById("music-track-picker");
    const controls = document.getElementById("music-player-controls");
    if (!root || !playButton || !panelToggle || !nextButton || !muteButton || !shuffleButton || !trackPicker || !controls) return;
    isBound = true;

    trackPicker.innerHTML = "";
    TRACKS.forEach((filename, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = getTrackLabel(filename);
      trackPicker.appendChild(option);
    });
    isShuffle = readPreference(SHUFFLE_STORAGE_KEY);
    const audioSync = getAudioSync();
    isMuted = audioSync ? !audioSync.getEnabled() : readPreference(MUTE_STORAGE_KEY);
    audio.muted = isMuted;
    audio.preload = "none";
    audio.addEventListener("error", showPlaybackFailure);
    audio.addEventListener("ended", () => {
      if (bossBgmState.activeKey !== null) {
        try {
          audio.currentTime = 0;
        } catch (_) {}
        playCurrentTrack();
        return;
      }
      switchTrack(true, 1);
    });

    window.addEventListener("hvtd:sound-change", (event) => {
      isMuted = !Boolean(event.detail?.enabled);
      audio.muted = isMuted;
      updateControls(isMuted ? "Đã tắt tiếng" : "Đã bật tiếng");
    });
    window.addEventListener("hvtd:cutscene-audio", (event) => {
      handleCutsceneAudioEvent(Boolean(event.detail?.active));
    });

    // Event delegation duy nhất trên .music-player tránh nhân bản listener
    root.addEventListener("click", (event) => {
      const target = event.target?.closest?.("button");
      if (!target || !root.contains(target)) return;
      if (target.id === "music-panel-toggle") {
        setPanelOpen(!isPanelOpen, true);
        return;
      }
      if (target.id === "music-play-toggle") {
        if (isPlaying && !audio.paused) {
          audio.pause();
          isPlaying = false;
          updateControls("Đã tạm dừng");
          return;
        }
        playCurrentTrack();
        return;
      }
      if (target.id === "music-prev-track") {
        switchTrack(true, -1);
        return;
      }
      if (target.id === "music-next-track") {
        switchTrack(true, 1);
        return;
      }
      if (target.id === "music-mute-toggle") {
        const nextEnabled = isMuted;
        const sync = getAudioSync();
        if (sync) {
          sync.setEnabled(nextEnabled);
        } else {
          isMuted = !nextEnabled;
          audio.muted = isMuted;
          savePreference(MUTE_STORAGE_KEY, isMuted);
          updateControls(isMuted ? "Đã tắt tiếng" : "Đã bật tiếng");
        }
        return;
      }
      if (target.id === "music-shuffle-toggle") {
        isShuffle = !isShuffle;
        savePreference(SHUFFLE_STORAGE_KEY, isShuffle);
        updateControls(isShuffle ? "Đã bật phát ngẫu nhiên" : "Đã tắt phát ngẫu nhiên");
      }
    });

    trackPicker.addEventListener("change", () => {
      const selectedIndex = Number(trackPicker.value);
      if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= TRACKS.length) return;
      trackIndex = selectedIndex;
      playCurrentTrack();
    });

    // Đóng popover khi bấm ra ngoài hoặc nhấn Escape
    document.addEventListener("click", (event) => {
      if (!isPanelOpen) return;
      if (!root.contains(event.target)) {
        setPanelOpen(false, true);
      }
    });
    document.addEventListener("keydown", (event) => {
      if (isPanelOpen && event.key === "Escape") {
        setPanelOpen(false, true);
      }
    });

    // Thu gọn mặc định trên màn hẹp/mobile; giữ UI state riêng không lưu vào save_data
    const isNarrow = typeof window !== "undefined" && window.innerWidth <= 900;
    const initialOpen = isNarrow ? false : readPreference(PANEL_STORAGE_KEY);
    setPanelOpen(initialOpen, false);
    updateControls("Chạm Phát để bắt đầu");
  }

  // =========================================================================
  // NHẠC CHIẾN ĐẤU RIÊNG CHO BOSS & BOSS ẨN (UI/Audio state riêng, không lưu vào save_data)
  // =========================================================================
  const bossBgmState = {
    activeKey: null,
    activeFoeUid: null,
    prevTrackIndex: null,
    prevWasPlaying: false
  };

  function findTrackIndexByFilename(targetFilename) {
    if (!targetFilename) return -1;
    const norm = String(targetFilename).trim().toLowerCase();
    for (let i = 0; i < TRACKS.length; i++) {
      if (String(TRACKS[i]).trim().toLowerCase() === norm) return i;
    }
    const baseTarget = getTrackLabel(targetFilename).toLowerCase();
    for (let i = 0; i < TRACKS.length; i++) {
      if (getTrackLabel(TRACKS[i]).toLowerCase() === baseTarget) return i;
    }
    return -1;
  }

  function resolveBossBgmLocal(foe) {
    if (typeof window.resolveBossBgm === "function") return window.resolveBossBgm(foe);
    if (!foe || typeof foe !== "object") return null;
    const id = String(foe.id || "").trim();
    const kind = String(foe.kind || "").trim();
    if (Boolean(foe.isHiddenBoss) || kind === "Boss Ẩn" || kind.includes("Boss Ẩn") || /-hboss-/i.test(id)) {
      return { key: "hiddenBoss", title: "Life's a Struggle", filename: "Life's a struggle .mp3" };
    }
    if (kind === "Boss" || /-boss-/i.test(id)) {
      return { key: "boss", title: "Hộp Bát Âm", filename: "Hộp Bát Âm .mp3" };
    }
    return null;
  }

  function syncCombatBgm(state) {
    const hpAlive = state && state.hp !== undefined ? Number(state.hp) > 0 : true;
    const inActiveCombat = Boolean(state && !state.isDead && hpAlive && state.currentFoe);
    const target = inActiveCombat ? resolveBossBgmLocal(state.currentFoe) : null;

    if (target) {
      const foeUid = `${String(state.currentFoe.id || state.currentFoe.name || "")}|${target.key}`;
      // Chỉ đổi nhạc 1 lần khi vào trận gặp Boss / Boss Ẩn (không reset mỗi lượt đánh)
      if (bossBgmState.activeKey === target.key && bossBgmState.activeFoeUid === foeUid) {
        return { changed: false, mode: target.key, trackIndex };
      }
      const targetIdx = findTrackIndexByFilename(target.filename);
      if (targetIdx < 0) {
        if (typeof console !== "undefined") console.warn("[MUSIC_PLAYER] Missing Boss BGM track:", target.filename);
        return { changed: false, mode: null, trackIndex, missing: target.filename };
      }

      if (bossBgmState.activeKey === null) {
        bossBgmState.prevTrackIndex = trackIndex;
        bossBgmState.prevWasPlaying = Boolean(isPlaying && !audio.paused);
      }
      bossBgmState.activeKey = target.key;
      bossBgmState.activeFoeUid = foeUid;
      trackIndex = targetIdx;

      // Tôn trọng trạng thái tắt tiếng hoặc đang tạm dừng — không tự ép bật âm thanh
      if (!isMuted && bossBgmState.prevWasPlaying) {
        updateControls(target.key === "hiddenBoss" ? `☠ Nhạc Boss Ẩn: ${target.title}` : `★ Nhạc Boss: ${target.title}`);
        playCurrentTrack();
      } else {
        updateControls(
          isMuted
            ? `${target.title} (đang tắt tiếng)`
            : `${target.title} (chạm ▶ để phát)`
        );
      }
      return { changed: true, mode: target.key, trackIndex, played: !isMuted && bossBgmState.prevWasPlaying };
    }

    // Rời trận (thắng, rút lui, đổi khu, tọa hóa) -> trả về bài trước trận
    if (bossBgmState.activeKey !== null) {
      const restoreIdx =
        Number.isInteger(bossBgmState.prevTrackIndex) &&
        bossBgmState.prevTrackIndex >= 0 &&
        bossBgmState.prevTrackIndex < TRACKS.length
          ? bossBgmState.prevTrackIndex
          : 0;
      const shouldResume = Boolean(bossBgmState.prevWasPlaying && !isMuted && isPlaying);
      bossBgmState.activeKey = null;
      bossBgmState.activeFoeUid = null;
      bossBgmState.prevTrackIndex = null;
      bossBgmState.prevWasPlaying = false;

      trackIndex = restoreIdx;
      if (shouldResume) {
        updateControls("Trở lại nhạc nền");
        playCurrentTrack();
      } else {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch (_) {}
        isPlaying = false;
        updateControls("Đã tạm dừng");
      }
      return { changed: true, mode: "restored", trackIndex, resumed: shouldResume };
    }

    return { changed: false, mode: null, trackIndex };
  }

  window.MUSIC_PLAYER = {
    syncCombatBgm,
    resolveBossBgm: resolveBossBgmLocal,
    findTrackIndexByFilename,
    getTrackList: () => [...TRACKS],
    getState: () => ({
      trackIndex,
      trackFilename: TRACKS[trackIndex],
      isPlaying,
      isMuted,
      isShuffle,
      isPanelOpen,
      cutsceneDepth,
      bossBgm: { ...bossBgmState }
    }),
    _setPlaybackStateForTest: ({ playing, muted, index } = {}) => {
      if (typeof index === "number" && index >= 0 && index < TRACKS.length) trackIndex = index;
      if (typeof muted === "boolean") {
        isMuted = muted;
        audio.muted = muted;
      }
      if (typeof playing === "boolean") isPlaying = playing;
    }
  };

  document.addEventListener("DOMContentLoaded", bindMusicPlayer);
})();
