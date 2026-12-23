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
    return new URL(`assets/audio/${encodedFilename}`, document.baseURI).href;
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
      audio.src = getTrackUrl(TRACKS[trackIndex]);
      audio.muted = isMuted;
      audio.load();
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
    audio.addEventListener("ended", () => switchTrack(true, 1));

    let resumeAfterCutscene = false;
    window.addEventListener("hvtd:sound-change", (event) => {
      isMuted = !Boolean(event.detail?.enabled);
      audio.muted = isMuted;
      updateControls(isMuted ? "Đã tắt tiếng" : "Đã bật tiếng");
    });
    window.addEventListener("hvtd:cutscene-audio", (event) => {
      const active = Boolean(event.detail?.active);
      if (active) {
        resumeAfterCutscene = isPlaying && !audio.paused;
        if (resumeAfterCutscene) audio.pause();
      } else if (resumeAfterCutscene) {
        resumeAfterCutscene = false;
        if (isPlaying && !isMuted) audio.play().catch(() => {});
      }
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

  document.addEventListener("DOMContentLoaded", bindMusicPlayer);
})();
