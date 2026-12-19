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
  const audio = new Audio();
  let trackIndex = 0;
  let isPlaying = false;
  let isShuffle = false;
  let isMuted = false;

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

  function updateControls(statusText) {
    const trackLabel = document.getElementById("music-track-label");
    const trackPicker = document.getElementById("music-track-picker");
    const status = document.getElementById("music-player-status");
    const playButton = document.getElementById("music-play-toggle");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");

    if (trackLabel) trackLabel.textContent = `${trackIndex + 1}/${TRACKS.length} · ${getTrackLabel(TRACKS[trackIndex])}`;
    if (trackPicker && trackPicker.value !== String(trackIndex)) trackPicker.value = String(trackIndex);
    if (status && statusText) status.textContent = statusText;
    if (playButton) {
      playButton.textContent = isPlaying ? "Tạm dừng" : "Phát";
      playButton.setAttribute("aria-pressed", String(isPlaying));
    }
    if (muteButton) {
      muteButton.textContent = isMuted ? "Bật tiếng" : "Tắt tiếng";
      muteButton.setAttribute("aria-pressed", String(isMuted));
    }
    if (shuffleButton) {
      shuffleButton.setAttribute("aria-pressed", String(isShuffle));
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

  function getNextTrackIndex() {
    if (!isShuffle) return (trackIndex + 1) % TRACKS.length;
    if (TRACKS.length < 2) return trackIndex;
    let nextIndex = trackIndex;
    while (nextIndex === trackIndex) {
      nextIndex = Math.floor(Math.random() * TRACKS.length);
    }
    return nextIndex;
  }

  function switchTrack(shouldPlay) {
    trackIndex = getNextTrackIndex();
    updateControls(shouldPlay ? "Đang tải bài tiếp theo..." : "Đã chọn bài tiếp theo");
    if (shouldPlay) playCurrentTrack();
  }

  function bindMusicPlayer() {
    const playButton = document.getElementById("music-play-toggle");
    const panelToggle = document.getElementById("music-panel-toggle");
    const nextButton = document.getElementById("music-next-track");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");
    const trackPicker = document.getElementById("music-track-picker");
    const controls = document.getElementById("music-player-controls");
    if (!playButton || !panelToggle || !nextButton || !muteButton || !shuffleButton || !trackPicker || !controls) return;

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
    audio.addEventListener("ended", () => switchTrack(true));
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

    panelToggle.addEventListener("click", () => {
      const expanded = controls.hidden;
      controls.hidden = !expanded;
      panelToggle.setAttribute("aria-expanded", String(expanded));
      panelToggle.textContent = expanded ? "Thu gọn" : "Mở rộng";
      panelToggle.setAttribute("aria-label", expanded ? "Thu gọn Hộp Bát Thanh" : "Mở Hộp Bát Thanh");
    });
    playButton.addEventListener("click", () => {
      if (isPlaying && !audio.paused) {
        audio.pause();
        isPlaying = false;
        updateControls("Đã tạm dừng");
        return;
      }
      playCurrentTrack();
    });
    nextButton.addEventListener("click", () => switchTrack(true));
    trackPicker.addEventListener("change", () => {
      const selectedIndex = Number(trackPicker.value);
      if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= TRACKS.length) return;
      trackIndex = selectedIndex;
      playCurrentTrack();
    });
    muteButton.addEventListener("click", () => {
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
    });
    shuffleButton.addEventListener("click", () => {
      isShuffle = !isShuffle;
      savePreference(SHUFFLE_STORAGE_KEY, isShuffle);
      shuffleButton.classList.toggle("is-active", isShuffle);
      updateControls(isShuffle ? "Đã bật phát ngẫu nhiên" : "Đã tắt phát ngẫu nhiên");
    });

    shuffleButton.classList.toggle("is-active", isShuffle);
    updateControls("Chạm Phát để bắt đầu");
  }

  document.addEventListener("DOMContentLoaded", bindMusicPlayer);
})();
