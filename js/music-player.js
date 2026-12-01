(function () {
  const TRACKS = [
    "Life's a struggle .mp3",
    "Life's a struggle _2.mp3",
    "Thành Tiên .mp3",
    "Thành Tiên _2.mp3",
    "Lan Đình Tự .mp3",
    "Lan Đình Tự _2.mp3",
    "Đan Dương Tử .mp3",
    "Đan Dương Tử _2.mp3",
    "Hộp bát âm .mp3",
    "Hộp bát âm _2.mp3"
  ];
  const SHUFFLE_STORAGE_KEY = "hvtd-music-shuffle-v1";
  const MUTE_STORAGE_KEY = "hvtd-music-muted-v1";
  const audio = new Audio();
  let trackIndex = 0;
  let isPlaying = false;
  let isShuffle = false;
  let isMuted = false;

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

  function updateControls(statusText) {
    const trackLabel = document.getElementById("music-track-label");
    const status = document.getElementById("music-player-status");
    const playButton = document.getElementById("music-play-toggle");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");

    if (trackLabel) trackLabel.textContent = `${trackIndex + 1}/${TRACKS.length} · ${TRACKS[trackIndex]}`;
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
    const nextButton = document.getElementById("music-next-track");
    const muteButton = document.getElementById("music-mute-toggle");
    const shuffleButton = document.getElementById("music-shuffle-toggle");
    if (!playButton || !nextButton || !muteButton || !shuffleButton) return;

    isShuffle = readPreference(SHUFFLE_STORAGE_KEY);
    isMuted = readPreference(MUTE_STORAGE_KEY);
    audio.muted = isMuted;
    audio.preload = "none";
    audio.addEventListener("error", showPlaybackFailure);
    audio.addEventListener("ended", () => switchTrack(true));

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
    muteButton.addEventListener("click", () => {
      isMuted = !isMuted;
      audio.muted = isMuted;
      savePreference(MUTE_STORAGE_KEY, isMuted);
      updateControls(isMuted ? "Đã tắt tiếng" : "Đã bật tiếng");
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
