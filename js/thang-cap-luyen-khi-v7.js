/*
 * thang-cap-luyen-khi-v7.js — Cảnh Đột Phá Luyện Khí v7 Hybrid (Video + WebGL)
 * Dành cho Hư Võng Tiên Đạo:
 * - 12 Linh Căn thật của game (5 Ngũ Hành, 5 Biến Dị, 2 Đặc Biệt) + Nguyên Bản fallback
 * - Xóa logo góc phải dưới real-time bằng Shader, khóa màu chữ vàng kim
 * - Minigame Thông Huyệt Nhập Đạo (+5 Max Chân Khí) + biến thể Quỷ Dị / Ô Nhiễm
 * - Đồng bộ âm thanh với hvtd.audio-sync & tạm hạ nhạc nền qua hvtd:cutscene-audio
 * - Tự động fallback về ảnh HD v6.2 sau 1.5s nếu mạng chậm hoặc trình duyệt chặn video
 */
(function (global) {
  "use strict";

  const AUDIO_SYNC_SYMBOL = Symbol.for("hvtd.audio-sync");
  const SOUND_CHANGE_EVENT = "hvtd:sound-change";
  const CUTSCENE_AUDIO_EVENT = "hvtd:cutscene-audio";

  // =========================================================================
  // 1. DATA-DRIVEN CONFIG (12 REAL LINH CAN + LANDMARKS + TIMING)
  // =========================================================================
  const CONFIG = {
    videoDur: 10.0,
    climaxT: 6.65,
    huyetStart: 2.15,
    huyetEnd: 5.10,
    huyetSweetMin: 3.70,
    huyetSweetMax: 4.65,
    videoTimeoutMs: 1500,
    skipAllowT: 8.20,
    camPullStart: 6.35,
    camPullEnd: 7.05,
    rewardMaxBonus: 5,
    artBottomFallback: 0.264
  };

  // 17 pixel-verified acupoints in pre-climax video framing: [x, y_top, tier(0..3)]
  const ACUPOINTS_VID = [
    [0.500, 0.188, 0], // Bach Hoi
    [0.500, 0.225, 0], // An Duong
    [0.261, 0.468, 0], // Lao Cung L
    [0.743, 0.468, 0], // Lao Cung R
    [0.258, 0.508, 0], // Dau Goi L
    [0.742, 0.508, 0], // Dau Goi R

    [0.500, 0.298, 1], // Thien Dot
    [0.374, 0.327, 1], // Vai L
    [0.625, 0.326, 1], // Vai R
    [0.336, 0.528, 1], // Ong Chan L
    [0.664, 0.528, 1], // Ong Chan R

    [0.500, 0.355, 2], // Dan Trung
    [0.346, 0.378, 2], // Khuyu L
    [0.654, 0.379, 2], // Khuyu R
    [0.500, 0.510, 2], // Hoi Am

    [0.322, 0.423, 3], // Cang Tay L
    [0.678, 0.423, 3]  // Cang Tay R
  ];

  // Exact 12 Linh Can of Hu Vong Tien Dao + Nguyen Ban fallback
  // mode: 0=nguyen-ban, 1=kim, 2=moc, 3=thuy, 4=hoa, 5=tho,
  //       6=nham, 7=loi, 8=bang, 9=am, 10=o-nhiem, 11=quy-di, 12=quang
  const ELEMENTS = [
    { id: "nguyen-ban", mode: 0,  name: "Nguyên Bản",        keywords: ["nguyen ban"],              sec: [0.34, 0.84, 1.00], pri: [1.00, 0.82, 0.38], tintAmt: 0.00, warmShift: 0.00, eldritch: null },
    // 5 Ngu Hanh
    { id: "hoa",        mode: 4,  name: "Hỏa Linh Căn",      keywords: ["hỏa", "hoa"],              sec: [1.00, 0.34, 0.16], pri: [1.00, 0.76, 0.26], tintAmt: 0.95, warmShift: 0.22, eldritch: null },
    { id: "thuy",       mode: 3,  name: "Thủy Linh Căn",     keywords: ["thủy", "thuy"],            sec: [0.18, 0.72, 1.00], pri: [0.74, 0.94, 1.00], tintAmt: 0.55, warmShift: 0.08, eldritch: null },
    { id: "tho",        mode: 5,  name: "Thổ Linh Căn",      keywords: ["thổ", "tho"],              sec: [0.94, 0.64, 0.20], pri: [1.00, 0.85, 0.44], tintAmt: 0.88, warmShift: 0.12, eldritch: null },
    { id: "moc",        mode: 2,  name: "Mộc Linh Căn",      keywords: ["mộc", "moc"],              sec: [0.18, 0.92, 0.58], pri: [0.76, 0.98, 0.48], tintAmt: 0.92, warmShift: 0.18, eldritch: null },
    { id: "kim",        mode: 1,  name: "Kim Linh Căn",      keywords: ["kim"],                     sec: [1.00, 0.90, 0.48], pri: [1.00, 0.84, 0.36], tintAmt: 0.86, warmShift: 0.10, eldritch: null },
    // 5 Bien Di
    { id: "loi",        mode: 7,  name: "Lôi Linh Căn",      keywords: ["lôi", "loi"],              sec: [0.68, 0.44, 1.00], pri: [0.92, 0.84, 1.00], tintAmt: 0.94, warmShift: 0.16, eldritch: null },
    { id: "nham",       mode: 6,  name: "Nham Linh Căn",     keywords: ["nham"],                    sec: [0.95, 0.42, 0.12], pri: [1.00, 0.64, 0.22], tintAmt: 0.92, warmShift: 0.24, eldritch: null },
    { id: "bang",       mode: 8,  name: "Băng Linh Căn",     keywords: ["băng", "bang"],            sec: [0.66, 0.93, 1.00], pri: [0.88, 0.97, 1.00], tintAmt: 0.72, warmShift: 0.14, eldritch: null },
    { id: "am",         mode: 9,  name: "Ám Linh Căn",       keywords: ["ám", "am"],                sec: [0.46, 0.26, 0.86], pri: [0.66, 0.54, 0.94], tintAmt: 0.92, warmShift: 0.24, eldritch: null },
    { id: "quang",      mode: 12, name: "Quang Linh Căn",    keywords: ["quang"],                   sec: [1.00, 0.96, 0.78], pri: [1.00, 0.92, 0.58], tintAmt: 0.84, warmShift: 0.14, eldritch: null },
    // 2 Dac Biet (co bien the Thong Huyet Quy Di / O Nhiem)
    { id: "quy-di",     mode: 11, name: "Quỷ Dị Linh Căn",   keywords: ["quỷ dị", "quy di", "quy-di"], sec: [0.74, 0.24, 1.00], pri: [0.34, 0.96, 0.80], tintAmt: 0.95, warmShift: 0.28, eldritch: "quy-di",  eldritchCol: [0.68, 0.16, 0.98] },
    { id: "o-nhiem",    mode: 10, name: "Ô Nhiễm Linh Căn",  keywords: ["ô nhiễm", "o nhiem", "o-nhiem"], sec: [0.96, 0.14, 0.20], pri: [0.64, 0.86, 0.26], tintAmt: 0.96, warmShift: 0.30, eldritch: "o-nhiem", eldritchCol: [0.92, 0.10, 0.18] }
  ];

  function resolveElement(elementId, rootName) {
    if (elementId) {
      const exact = ELEMENTS.find((e) => e.id === elementId);
      if (exact) return exact;
    }
    const raw = String(rootName || "").trim().toLowerCase();
    if (!raw) return ELEMENTS[0];
    for (let i = 1; i < ELEMENTS.length; i++) {
      const el = ELEMENTS[i];
      if (el.keywords.some((kw) => raw.includes(kw))) return el;
    }
    return ELEMENTS[0];
  }

  function isGlobalAudioEnabled() {
    const sync = global[AUDIO_SYNC_SYMBOL];
    return sync && typeof sync.getEnabled === "function" ? Boolean(sync.getEnabled()) : true;
  }

  function notifyCutsceneAudio(active) {
    try {
      global.dispatchEvent(new CustomEvent(CUTSCENE_AUDIO_EVENT, { detail: { active: Boolean(active) } }));
    } catch (_) {}
  }

  // =========================================================================
  // 2. AUDIO ENGINE (12-Element WebAudio Accents + Eldritch Thong Huyet SFX)
  // =========================================================================
  class HybridSoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.master = null;
      this.noiseBuf = null;
      this.suctionGain = null;
      this.suctionFilter = null;
      this.subOsc = null;
      this.subGain = null;
      this.started = false;
    }
    ensure() {
      if (!this.sfxEnabled) return false;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.72;
        this.master.connect(this.ctx.destination);
        this._buildBeds();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return true;
    }
    _buildBeds() {
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.042 * w) / 1.042;
        d[i] = last * 3.1;
      }
      this.noiseBuf = buf;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      this.suctionFilter = this.ctx.createBiquadFilter();
      this.suctionFilter.type = "bandpass";
      this.suctionFilter.frequency.value = 160;
      this.suctionFilter.Q.value = 2.0;

      this.suctionGain = this.ctx.createGain();
      this.suctionGain.gain.value = 0.0001;

      src.connect(this.suctionFilter);
      this.suctionFilter.connect(this.suctionGain);
      this.suctionGain.connect(this.master);
      src.start();

      this.subOsc = this.ctx.createOscillator();
      this.subOsc.type = "sine";
      this.subOsc.frequency.value = 44;
      this.subGain = this.ctx.createGain();
      this.subGain.gain.value = 0.0001;
      this.subOsc.connect(this.subGain);
      this.subGain.connect(this.master);
      this.subOsc.start();
      this.started = true;
    }
    updateFallbackBed(tSec, active) {
      if (!this.started || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (!active || !this.sfxEnabled) {
        this.suctionGain.gain.setTargetAtTime(0.0001, now, 0.05);
        this.subGain.gain.setTargetAtTime(0.0001, now, 0.05);
        return;
      }
      let sVol = 0.0001, freq = 150, subV = 0.0001, subF = 42;
      if (tSec < 6.45) {
        const p = Math.min(1, tSec / 6.35);
        sVol = 0.03 + Math.pow(p, 1.7) * 0.20;
        freq = 135 + Math.pow(p, 2.2) * 680;
        subV = 0.025 + Math.pow(p, 2.0) * 0.21;
        subF = 40 + p * 24;
      } else if (tSec < 6.64) {
        sVol = 0.002; subV = 0.002;
      } else {
        sVol = 0.018; freq = 210; subV = 0.012;
      }
      this.suctionGain.gain.setTargetAtTime(sVol, now, 0.04);
      this.suctionFilter.frequency.setTargetAtTime(freq, now, 0.04);
      this.subGain.gain.setTargetAtTime(subV, now, 0.04);
      this.subOsc.frequency.setTargetAtTime(subF, now, 0.04);
    }
    playThongHuyet(eldritchKind) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      // Base jade chime (Khanh Ngoc)
      const notes = eldritchKind
        ? [[293.66, 0.14, 1.5], [311.13, 0.10, 1.3], [440.0, 0.06, 1.0]] // eerie minor-second resonance
        : [[329.63, 0.16, 1.4], [493.88, 0.09, 1.1], [659.25, 0.05, 0.85]];
      notes.forEach(([f, a, dec], i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.055);
        if (eldritchKind) osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + i * 0.055 + dec);
        g.gain.setValueAtTime(0.0003, now + i * 0.055);
        g.gain.linearRampToValueAtTime(a, now + i * 0.055 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0003, now + i * 0.055 + dec);
        osc.connect(g); g.connect(this.master);
        osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + dec + 0.08);
      });
      // Eldritch deep sub-pulse + spectral whisper
      if (eldritchKind) {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = eldritchKind === "o-nhiem" ? "sawtooth" : "triangle";
        sub.frequency.setValueAtTime(74, now);
        sub.frequency.exponentialRampToValueAtTime(36, now + 0.72);
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 180;
        sg.gain.setValueAtTime(0.001, now);
        sg.gain.linearRampToValueAtTime(0.24, now + 0.025);
        sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.82);
        sub.connect(lp); lp.connect(sg); sg.connect(this.master);
        sub.start(now); sub.stop(now + 0.88);
      }
    }
    playClimaxAccent(elemMode, includeBell) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      if (includeBell) {
        const sub = this.ctx.createOscillator();
        const subG = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(102, now);
        sub.frequency.exponentialRampToValueAtTime(26, now + 0.62);
        subG.gain.setValueAtTime(0.001, now);
        subG.gain.linearRampToValueAtTime(0.55, now + 0.016);
        subG.gain.exponentialRampToValueAtTime(0.0008, now + 1.6);
        sub.connect(subG); subG.connect(this.master);
        sub.start(now); sub.stop(now + 1.65);

        const base = 110.0;
        [[1.0, 0.25, 4.2], [1.003, 0.18, 3.9], [1.998, 0.12, 3.0], [2.756, 0.065, 2.3]].forEach(([r, a, dec]) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(base * r, now);
          g.gain.setValueAtTime(0.0004, now);
          g.gain.linearRampToValueAtTime(a, now + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0003, now + dec);
          o.connect(g); g.connect(this.master);
          o.start(now); o.stop(now + dec + 0.1);
        });
      }
      if (!this.noiseBuf) return;
      const noiseBurst = (f0, f1, q, amp, dur, delay = 0) => {
        const s = this.ctx.createBufferSource();
        s.buffer = this.noiseBuf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = "bandpass"; flt.Q.value = q;
        flt.frequency.setValueAtTime(f0, now + delay);
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + delay + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(amp, now + delay + Math.min(0.03, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0004, now + delay + dur);
        s.connect(flt); flt.connect(g); g.connect(this.master);
        s.start(now + delay); s.stop(now + delay + dur + 0.05);
      };
      const tone = (f0, f1, type, amp, dur, delay = 0) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, now + delay);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, now + delay + dur);
        g.gain.setValueAtTime(0.0003, now + delay);
        g.gain.linearRampToValueAtTime(amp, now + delay + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0003, now + delay + dur);
        o.connect(g); g.connect(this.master);
        o.start(now + delay); o.stop(now + delay + dur + 0.05);
      };

      if (elemMode === 7) [0.00, 0.07, 0.15, 0.25].forEach((d, k) => noiseBurst(2400 + k * 420, 720, 3.6, 0.15, 0.09, d));
      else if (elemMode === 4) noiseBurst(420, 130, 1.1, 0.20, 0.95, 0.01);
      else if (elemMode === 6) { tone(62, 30, "triangle", 0.22, 0.85, 0.01); noiseBurst(340, 110, 1.3, 0.20, 0.90, 0.02); }
      else if (elemMode === 8) [1480, 2110, 2790].forEach((f, k) => tone(f, f * 0.985, "sine", 0.05, 0.65, 0.02 + k * 0.05));
      else if (elemMode === 9) { noiseBurst(620, 190, 4.8, 0.16, 0.95, 0.01); tone(164.8, 146.8, "sine", 0.06, 1.2, 0.02); }
      else if (elemMode === 12) { tone(880, 880, "sine", 0.065, 1.6, 0.01); tone(1318.5, 1318.5, "sine", 0.04, 1.3, 0.03); }
      else if (elemMode === 3) noiseBurst(680, 190, 2.8, 0.16, 0.85, 0.02);
      else if (elemMode === 2) { noiseBurst(880, 380, 3.0, 0.11, 0.65, 0.02); tone(392, 392, "sine", 0.055, 0.85, 0.04); }
      else if (elemMode === 5) { tone(68, 34, "triangle", 0.20, 0.72, 0.01); noiseBurst(220, 80, 1.4, 0.16, 0.72, 0.02); }
      else if (elemMode === 1) { tone(659.25, 659.25, "sine", 0.068, 1.5, 0.01); tone(1318.5, 1318.5, "sine", 0.03, 1.1, 0.01); }
      else if (elemMode === 10) { tone(82, 46, "sawtooth", 0.06, 0.60, 0.02); noiseBurst(260, 110, 1.8, 0.15, 0.70, 0.03); }
      else if (elemMode === 11) { noiseBurst(520, 840, 5.5, 0.13, 1.0, 0.02); tone(233.08, 221.0, "sine", 0.055, 1.3, 0.03); }
    }
    dispose() {
      try {
        if (this.ctx && this.ctx.state !== "closed") this.ctx.close();
      } catch (_) {}
      this.ctx = null;
      this.started = false;
    }
  }

  // =========================================================================
  // 3. WEBGL SHADERS (Hybrid Video + 12 Real Elements + Eldritch Pulse)
  // =========================================================================
  const QUAD_VS = `
    attribute vec2 aPos;
    attribute vec2 aUv;
    varying vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const HYBRID_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform float uIsVideo;
    uniform float uArtBottom;
    uniform float uCleanWm;
    uniform float uRunTime;
    uniform vec2  uShake;
    uniform vec2  uDantian;
    uniform vec2  uBagua;
    uniform float uShockR;
    uniform float uShockAmt;
    uniform float uBaguaWaveR;
    uniform float uBaguaWaveAmt;
    uniform float uHuyetFlash;
    uniform float uEldritchFlash;
    uniform vec3  uEldritchCol;
    uniform vec3  uSecCol;
    uniform vec3  uPriCol;
    uniform float uTintAmt;
    uniform float uWarmShift;
    uniform float uMode;
    uniform float uTitleSafe;

    vec3 sampleSrc(vec2 suv) {
      if (uIsVideo > 0.5) return texture2D(uTex, clamp(suv, 0.001, 0.999)).rgb;
      if (suv.y < uArtBottom || suv.y > 1.0 || suv.x < 0.0 || suv.x > 1.0) return vec3(0.0235, 0.0588, 0.0941);
      vec2 auv = vec2(suv.x, (suv.y - uArtBottom) / max(0.001, 1.0 - uArtBottom));
      return texture2D(uTex, clamp(auv, 0.0005, 0.9995)).rgb;
    }

    vec3 softShoulder(vec3 c) {
      return c / (1.0 + max(c - 0.88, 0.0) * 0.52);
    }

    void main() {
      vec2 aspect = vec2(9.0 / 16.0, 1.0);
      vec2 uv = vUv + uShake;

      // Subtle eldritch horizontal jitter during Quy Di / O Nhiem Thong Huyet flash
      if (uEldritchFlash > 0.01) {
        float scan = sin(vUv.y * 95.0 + uRunTime * 38.0);
        uv.x += scan * 0.0042 * uEldritchFlash;
      }

      float bodyLock = smoothstep(0.18, 0.10, length((uv - vec2(0.50, uDantian.y + 0.14)) * vec2(0.5625, 0.65)));
      vec2 dVec = (uv - uDantian) * aspect;
      float dist = length(dVec);
      vec2 dir = dist > 0.0001 ? dVec / dist : vec2(0.0);

      float ringDist = dist - uShockR;
      float shockWave = exp(-ringDist * ringDist * 420.0) * uShockAmt;
      vec2 sampleUv = uv - (dir * shockWave * 0.015 * (1.0 - bodyLock * 0.92)) / aspect;

      vec3 col = sampleSrc(sampleUv);

      // Subtle chromatic split on eldritch Thong Huyet pulse
      if (uEldritchFlash > 0.01) {
        float ca = 0.007 * uEldritchFlash;
        col.r = mix(col.r, sampleSrc(sampleUv + vec2(ca, 0.0)).r, 0.65);
        col.b = mix(col.b, sampleSrc(sampleUv - vec2(ca, 0.0)).b, 0.65);
      }

      // Real-time bottom-right watermark erase
      if (uIsVideo > 0.5 && uCleanWm > 0.5) {
        float wmMask = smoothstep(0.765, 0.835, sampleUv.x) * smoothstep(0.145, 0.095, sampleUv.y);
        if (wmMask > 0.001) {
          vec2 mUv = vec2(clamp(1.0 - sampleUv.x, 0.02, 0.23), clamp(sampleUv.y, 0.01, 0.14));
          vec3 cleanBg = (sampleSrc(mUv) + sampleSrc(mUv + vec2(0.015, 0.012))) * 0.5;
          col = mix(col, cleanBg, wmMask);
        }
      }

      float titleGuard = uTitleSafe * smoothstep(0.255, 0.195, vUv.y);
      float cyanMask = smoothstep(0.035, 0.20, col.b - col.r * 1.02) * smoothstep(0.14, 0.44, col.b);
      float goldMask = smoothstep(0.08, 0.28, col.r - col.b * 1.15) * smoothstep(0.26, 0.60, col.r);

      if (uTintAmt > 0.01) {
        float cLum = dot(col, vec3(0.22, 0.58, 0.20));
        vec3 shifted = uSecCol * (cLum * 1.32);
        col = mix(col, shifted, cyanMask * uTintAmt * (1.0 - titleGuard * 0.85));

        if (uWarmShift > 0.01) {
          float outerAura = smoothstep(0.07, 0.28, dist) * (1.0 - titleGuard) * smoothstep(0.18, 0.55, goldMask);
          vec3 blendedWarm = mix(col, uPriCol * (dot(col, vec3(0.35, 0.48, 0.17)) * 1.15), uWarmShift * 0.55);
          col = mix(col, blendedWarm, outerAura);
        }
      }

      if (uHuyetFlash > 0.01) {
        vec3 pulseCol = uEldritchFlash > 0.01 ? uEldritchCol : mix(uPriCol, vec3(1.0, 0.96, 0.82), 0.4);
        col += pulseCol * goldMask * uHuyetFlash * 0.58 * (1.0 - titleGuard);
      }

      // Eldritch vignette rim pulse (Quy Di / O Nhiem Thong Huyet)
      if (uEldritchFlash > 0.01) {
        float edge = smoothstep(0.22, 0.72, length((vUv - vec2(0.5, 0.5)) * vec2(0.9, 1.0)));
        col = mix(col, col * 0.48 + uEldritchCol * 0.36, edge * uEldritchFlash * 0.75);
      }

      vec2 baguaP = (uv - uBagua) / vec2(0.455, 0.125);
      float baguaR = length(baguaP);
      float baguaAng = atan(baguaP.y, baguaP.x);

      float bWaveD = baguaR - uBaguaWaveR;
      float bWave = exp(-bWaveD * bWaveD * 44.0) * uBaguaWaveAmt * smoothstep(1.25, 0.92, baguaR);
      col += mix(uSecCol, uPriCol, 0.40) * bWave * 0.78 * (1.0 - titleGuard * 0.65);

      float baguaDisk = smoothstep(1.06, 0.50, baguaR) * smoothstep(0.16, 0.45, baguaR) * (1.0 - bodyLock) * (1.0 - titleGuard);
      if (abs(uMode - 4.0) < 0.5 || abs(uMode - 6.0) < 0.5) {
        col += vec3(1.0, 0.34, 0.10) * baguaDisk * 0.14;
      } else if (abs(uMode - 8.0) < 0.5) {
        col += vec3(0.55, 0.88, 1.0) * baguaDisk * (0.11 + 0.04 * sin(baguaAng * 6.0 + uRunTime));
      } else if (abs(uMode - 9.0) < 0.5) {
        col = mix(col, col * 0.68 + vec3(0.26, 0.12, 0.48) * 0.22, baguaDisk * 0.75);
      } else if (abs(uMode - 10.0) < 0.5) {
        col += vec3(0.80, 0.08, 0.14) * baguaDisk * 0.15;
      } else if (abs(uMode - 11.0) < 0.5) {
        col += vec3(0.54, 0.18, 0.88) * baguaDisk * 0.14;
      } else if (abs(uMode - 12.0) < 0.5) {
        col += vec3(1.0, 0.95, 0.72) * baguaDisk * 0.13;
      }

      col += mix(uSecCol, vec3(1.0, 0.97, 0.86), 0.32) * shockWave * 0.85;
      gl_FragColor = vec4(softShoulder(max(col, 0.0)), 1.0);
    }
  `;

  const PART_VS = `
    attribute vec2  aPos;
    attribute vec2  aVel;
    attribute float aLen;
    attribute float aWid;
    attribute float aAlpha;
    attribute float aKind;
    attribute float aShape;
    attribute vec2  aCorner;

    uniform vec2 uShake;

    varying vec2  vCorner;
    varying float vAlpha;
    varying float vKind;
    varying float vShape;

    void main() {
      vec2 aspect = vec2(9.0 / 16.0, 1.0);
      float vLen = length(aVel);
      vec2 dir = vLen > 0.0001 ? aVel / vLen : vec2(0.0, 1.0);
      vec2 perp = vec2(-dir.y, dir.x);
      vec2 base = aPos - uShake;
      vec2 offset = (dir * (aCorner.x * aLen) + perp * (aCorner.y * aWid)) / aspect;
      gl_Position = vec4((base + offset) * 2.0 - 1.0, 0.0, 1.0);
      vCorner = aCorner; vAlpha = aAlpha; vKind = aKind; vShape = aShape;
    }
  `;

  const PART_FS = `
    precision mediump float;
    varying vec2  vCorner;
    varying float vAlpha;
    varying float vKind;
    varying float vShape;
    uniform vec3  uSecCol;
    uniform vec3  uPriCol;

    void main() {
      if (vAlpha < 0.004) discard;
      vec2 c = vCorner;
      float r = length(c);
      float intensity = 0.0;
      float hotCore = 0.0;

      if (vShape < 0.5) {
        float taper = smoothstep(-1.0, 0.35, c.x) * smoothstep(1.0, 0.45, c.x);
        float core = exp(-c.y * c.y * 9.5);
        intensity = taper * core; hotCore = core * taper * 0.52;
      } else if (vShape < 1.5) {
        float ang = atan(c.y, c.x);
        float hex = abs(cos(ang * 3.0));
        float spokes = smoothstep(0.18, 0.02, abs(sin(ang * 3.0)) * r) * smoothstep(1.0, 0.15, r);
        float rim = smoothstep(0.76, 0.52, r / (0.72 + 0.28 * hex));
        float center = exp(-r * r * 14.0);
        intensity = clamp(spokes * 0.85 + rim * 0.55 + center * 0.8, 0.0, 1.0) * smoothstep(1.0, 0.82, r);
        hotCore = center * 0.85;
      } else if (vShape < 2.5) {
        intensity = exp(-r * r * 5.2) * smoothstep(1.0, 0.55, r);
        hotCore = exp(-r * r * 14.0) * 0.82;
      } else if (vShape < 3.5) {
        float endFade = smoothstep(1.0, 0.72, abs(c.x));
        intensity = exp(-abs(c.y) * 5.5) * endFade;
        hotCore = exp(-abs(c.y) * 14.0) * endFade * 0.92;
      } else if (vShape < 4.5) {
        float taper = smoothstep(-1.0, 0.1, c.x) * smoothstep(1.0, 0.15, c.x);
        float curve = c.y - (1.0 - c.x * c.x) * 0.22;
        intensity = taper * exp(-curve * curve * 22.0);
        hotCore = taper * exp(-curve * curve * 48.0) * 0.88;
      } else if (vShape < 5.5) {
        float diamond = abs(c.x) * 0.85 + abs(c.y) * 1.15;
        float body = smoothstep(0.95, 0.42, diamond);
        float vein = exp(-abs(c.y) * 12.0) * smoothstep(0.85, 0.1, abs(c.x));
        intensity = body * 0.82 + vein * 0.35; hotCore = vein * 0.55;
      } else {
        float starH = exp(-abs(c.y) * 9.5) * exp(-abs(c.x) * 2.8);
        float starV = exp(-abs(c.x) * 9.5) * exp(-abs(c.y) * 2.8);
        float dotC  = exp(-r * r * 12.0);
        intensity = clamp(dotC * 1.15 + (starH + starV) * 0.85, 0.0, 1.35) * smoothstep(1.0, 0.75, r);
        hotCore = clamp(dotC * 0.95, 0.0, 1.0);
      }

      intensity *= vAlpha;
      if (intensity < 0.005) discard;
      vec3 baseCol = mix(uPriCol, uSecCol, vKind);
      vec3 col = mix(baseCol, vec3(1.0, 0.98, 0.92), hotCore) * intensity;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const TITLE_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTitle;
    uniform float uAlpha;
    uniform float uScale;
    uniform float uSheen;
    uniform float uGlow;

    void main() {
      if (uAlpha <= 0.002) discard;
      float vMin = 0.058, vMax = 0.262;
      vec2 center = vec2(0.5, (vMin + vMax) * 0.5);
      vec2 suv = (vUv - center) / uScale + center;
      if (suv.y < vMin || suv.y > vMax || suv.x < 0.0 || suv.x > 1.0) discard;
      vec2 tuv = vec2(suv.x, (suv.y - vMin) / (vMax - vMin));
      vec3 col = texture2D(uTitle, tuv).rgb;
      float diag = tuv.x * 1.15 - tuv.y * 0.28;
      float sheen = exp(-pow((diag - uSheen) * 7.5, 2.0));
      float lum = dot(col, vec3(0.3, 0.55, 0.15));
      col += vec3(1.0, 0.92, 0.65) * sheen * smoothstep(0.08, 0.45, lum) * 0.72;
      gl_FragColor = vec4(col * (1.0 + uGlow * 0.50) * uAlpha, 1.0);
    }
  `;

  // =========================================================================
  // 4. GPU PARTICLE SYSTEM (12 REAL ELEMENTS + 17 ACUPOINTS + CLIMAX BURST)
  // =========================================================================
  function createParticleSystem(gl) {
    const N_ELEMENT = 112, N_ACUSTARS = 17, N_MERIDIAN = 34, N_BURST = 104;
    const N_TOTAL = N_ELEMENT + N_ACUSTARS + N_MERIDIAN + N_BURST;
    const FLOATS_PER_V = 11;
    const verts = new Float32Array(N_TOTAL * 6 * FLOATS_PER_V);
    const buf = gl.createBuffer();
    const CORNERS = [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];

    let seed = 20261219;
    const rng = () => {
      let t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const elemData = Array.from({ length: N_ELEMENT }, () => ({
      seed: rng(), ang: rng() * Math.PI * 2, rad: 0.30 + rng() * 0.72,
      spd: 0.16 + rng() * 0.42, size: 0.65 + rng() * 1.05, phase: rng(), kind: rng() < 0.80 ? 1.0 : 0.0
    }));
    const merData = Array.from({ length: N_MERIDIAN }, (_, i) => {
      const pt = ACUPOINTS_VID[i % ACUPOINTS_VID.length];
      return { sx: pt[0], syTop: pt[1], phase: rng(), speed: 0.6 + rng() * 0.5, bend: (rng() - 0.5) * 0.03 };
    });
    const burstData = Array.from({ length: N_BURST }, () => ({
      ang: rng() * Math.PI * 2, spd: 0.18 + Math.pow(rng(), 0.72) * 0.66,
      drag: 1.55 + rng() * 1.35, rise: 0.025 + rng() * 0.07,
      wobble: (rng() - 0.5) * 3.0, kind: rng() < 0.65 ? 1.0 : 0.0,
      size: 0.65 + rng() * 1.15, life: 1.15 + rng() * 1.85
    }));

    function writeQuad(idx, px, py, vx, vy, len, wid, alpha, kind, shape) {
      let o = idx * 6 * FLOATS_PER_V;
      for (let c = 0; c < 6; c++) {
        verts[o++] = px; verts[o++] = py; verts[o++] = vx; verts[o++] = vy;
        verts[o++] = len; verts[o++] = wid; verts[o++] = alpha; verts[o++] = kind;
        verts[o++] = shape; verts[o++] = CORNERS[c][0]; verts[o++] = CORNERS[c][1];
      }
    }

    function shield(px, py, dyShift) {
      const dh = Math.hypot((px - 0.50) * 0.5625, py - (0.765 + dyShift));
      const dc = Math.hypot((px - 0.50) * 0.5625, py - (0.650 + dyShift));
      const sh = Math.max(0, Math.min(1, (dh - 0.075) / 0.085));
      const sc = 0.22 + 0.78 * Math.max(0, Math.min(1, (dc - 0.055) / 0.080));
      return sh * sc;
    }

    function update(tSec, runSec, huyetAge, elemMode, isEldritch, dantianUv, baguaUv, dyShift, isVideo) {
      const aspectX = 9.0 / 16.0;
      const dxC = dantianUv.x, dyC = dantianUv.y;
      const bCx = baguaUv.x, bCy = baguaUv.y, bRx = 0.44, bRy = 0.122;
      const ramp = Math.min(1.0, tSec / 2.4);
      const climaxBoost = tSec >= CONFIG.climaxT ? Math.exp(-(tSec - CONFIG.climaxT) * 1.15) * 0.65 : 0.0;
      const elemEnv = 0.35 + ramp * 0.50 + climaxBoost;
      const titleClip = (py) => (tSec >= CONFIG.climaxT - 0.1 ? Math.max(0, Math.min(1, (py - 0.23) / 0.06)) : 1.0);
      let idx = 0;

      // 1. 12-Element Materiality Layer
      if (elemMode === 7) {
        // LÔI: 18 multi-segment jagged electric arcs around Bagua & Dantian
        const nBolts = 18, segs = 6, tick = Math.floor(runSec * 16.0);
        for (let b = 0; b < nBolts; b++) {
          const hb = Math.sin(b * 91.7 + tick * 37.3) * 43758.5453;
          const fb = hb - Math.floor(hb);
          const active = fb > (tSec >= CONFIG.climaxT && tSec < CONFIG.climaxT + 1.2 ? 0.20 : 0.46);
          const onRim = b < 12;
          const baseA = (b / (onRim ? 12 : 6)) * Math.PI * 2 + runSec * (onRim ? 0.55 : -1.35) + fb * 0.6;
          let x0, y0, x1, y1;
          if (onRim) {
            const r0 = 0.72 + fb * 0.25, span = 0.42 + fb * 0.34;
            x0 = bCx + Math.cos(baseA) * bRx * r0; y0 = bCy + Math.sin(baseA) * bRy * r0;
            x1 = bCx + Math.cos(baseA + span) * bRx * (r0 + 0.06); y1 = bCy + Math.sin(baseA + span) * bRy * (r0 + 0.06);
          } else {
            const rS = 0.19 + fb * 0.14, rE = 0.04;
            x0 = dxC + (Math.cos(baseA) * rS) / aspectX; y0 = dyC + Math.sin(baseA) * rS;
            x1 = dxC + (Math.cos(baseA + 0.52) * rE) / aspectX; y1 = dyC + Math.sin(baseA + 0.52) * rE;
          }
          let px0 = x0, py0 = y0;
          for (let s = 1; s <= segs; s++) {
            const f = s / segs;
            let nx = x0 + (x1 - x0) * f, ny = y0 + (y1 - y0) * f;
            if (s < segs) {
              const jh = Math.sin((b * 13 + s * 7 + tick * 19) * 12.9898) * 43758.5453;
              nx += (jh - Math.floor(jh) - 0.5) * 0.030;
              ny += (Math.sin(jh * 3.1) * 0.5) * 0.022;
            }
            const mx = (px0 + nx) * 0.5, my = (py0 + ny) * 0.5;
            const dxS = (nx - px0) * aspectX, dyS = (ny - py0);
            const a = active ? (0.82 * shield(mx, my, dyShift) * titleClip(my) * elemEnv * (0.65 + 0.35 * Math.sin(f * Math.PI))) : 0.0;
            writeQuad(idx++, mx, my, dxS, dyS, Math.hypot(dxS, dyS) * 0.58, 0.0038, a, 1.0, 3.0);
            px0 = nx; py0 = ny;
          }
        }
        while (idx < N_ELEMENT) writeQuad(idx++, 0, 0, 0, 1, 0, 0, 0, 1, 3);
      } else {
        for (let i = 0; i < N_ELEMENT; i++) {
          const e = elemData[i];
          let px = 0.5, py = 0.5, vx = 0, vy = 1, len = 0.01, wid = 0.01, alpha = 0, shape = 2.0, kind = e.kind;
          if (elemMode === 4) {
            // HỎA: Rising glowing flame embers from Bagua
            const u = (e.phase + runSec * (0.28 + e.spd * 0.50)) % 1.0;
            const bA = e.ang + Math.sin(runSec * 1.4 + i) * 0.25;
            px = bCx + Math.cos(bA) * bRx * e.rad + Math.sin(runSec * 2.8 + i) * 0.015;
            py = bCy + Math.sin(bA) * bRy * e.rad + u * 0.34;
            vx = Math.cos(runSec * 2.8 + i) * 0.15; vy = 1.0;
            len = 0.0068 * e.size; wid = 0.0044 * e.size; shape = 2.0; kind = e.seed < 0.72 ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.85 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 6) {
            // NHAM: Levitating volcanic rock shards + molten magma embers
            const u = (e.phase + runSec * (0.14 + e.spd * 0.22)) % 1.0;
            px = bCx + Math.cos(e.ang) * bRx * (0.34 + e.rad * 0.70);
            py = bCy + Math.sin(e.ang) * bRy * (0.34 + e.rad * 0.70) + u * 0.24;
            const rot = runSec * 0.9 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            const isRock = (i % 2 === 0);
            len = (isRock ? 0.0085 : 0.0062) * e.size; wid = (isRock ? 0.0064 : 0.0042) * e.size;
            shape = isRock ? 5.0 : 2.0; kind = isRock ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.84 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 8) {
            // BĂNG: 6-point crystalline frost flakes
            const u = (e.phase + runSec * (0.10 + e.spd * 0.16)) % 1.0;
            const bA = e.ang + runSec * (0.18 + e.seed * 0.14);
            px = bCx + Math.cos(bA) * bRx * (0.45 + e.rad * 0.62);
            py = bCy + Math.sin(bA) * bRy * (0.45 + e.rad * 0.62) + u * 0.24;
            const sp = runSec * (1.2 + e.seed) + i; vx = Math.cos(sp); vy = Math.sin(sp);
            len = 0.010 * e.size; wid = 0.010 * e.size; shape = 1.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.80 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 9) {
            // ÁM: Slicing dark-violet shadow crescents + shadow wisps orbiting outer aura
            const u = (e.phase + runSec * (0.36 + e.spd * 0.48)) % 1.0;
            const ang = e.ang - runSec * (1.5 + e.spd) + u * 1.2;
            const r = 0.16 + e.rad * 0.26;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r * 0.88;
            vx = Math.sin(ang); vy = -Math.cos(ang) * 0.88;
            len = 0.025 * e.size; wid = 0.0052 * e.size; shape = 4.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.74 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 12) {
            // QUANG: Radiant 4-point holy star motes & converging light needles
            const u = (e.phase + runSec * (0.24 + e.spd * 0.34)) % 1.0;
            const r = (0.34 - u * 0.24) * (0.75 + e.rad * 0.45);
            const ang = e.ang + Math.sin(e.seed * 6.0) * 0.14;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.cos(ang); vy = -Math.sin(ang);
            const isStar = (i % 2 === 0);
            len = (isStar ? 0.012 : 0.024) * e.size; wid = (isStar ? 0.012 : 0.0022) * e.size;
            shape = isStar ? 6.0 : 4.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 2) {
            // MỘC: Emerald spirit leaves spiraling upward
            const u = (e.phase + runSec * (0.16 + e.spd * 0.22)) % 1.0;
            const bA = e.ang + runSec * 0.42;
            px = bCx + Math.cos(bA) * bRx * (0.4 + e.rad * 0.65) + Math.sin(runSec * 2.0 + i) * 0.018;
            py = bCy + Math.sin(bA) * bRy * (0.4 + e.rad * 0.65) + u * 0.30;
            const rot = runSec * 1.6 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            len = 0.010 * e.size; wid = 0.0048 * e.size; shape = 5.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.80 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 3) {
            // THỦY: Fluid luminous water droplets gliding inward
            const u = (e.phase + runSec * (0.24 + e.spd * 0.32)) % 1.0;
            const r = 0.05 + (1.0 - u) * (0.20 + e.rad * 0.20);
            const ang = e.ang + u * 2.4 + Math.sin(u * 6.28) * 0.22;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.sin(ang); vy = Math.cos(ang);
            len = 0.0074 * e.size; wid = 0.0054 * e.size; shape = 2.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.76 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 5) {
            // THỔ: Heavy amber earthen dust & crystal shards levitating from Bagua
            const u = (e.phase + runSec * (0.12 + e.spd * 0.16)) % 1.0;
            px = bCx + Math.cos(e.ang) * bRx * (0.35 + e.rad * 0.68);
            py = bCy + Math.sin(e.ang) * bRy * (0.35 + e.rad * 0.68) + u * 0.20;
            const rot = runSec * 0.7 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            len = 0.0072 * e.size; wid = 0.0060 * e.size; shape = 5.0; kind = e.seed < 0.65 ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 1) {
            // KIM: Sharp metallic gold needles & 4-point metallic glints
            const u = (e.phase + runSec * (0.26 + e.spd * 0.35)) % 1.0;
            const r = 0.08 + (1.0 - u) * (0.16 + e.rad * 0.20);
            const ang = e.ang + runSec * 0.55;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.cos(ang); vy = -Math.sin(ang);
            const gl = (i % 3 === 0);
            len = (gl ? 0.011 : 0.022) * e.size; wid = (gl ? 0.011 : 0.0022) * e.size;
            shape = gl ? 6.0 : 4.0; kind = 0.0;
            alpha = Math.sin(u * Math.PI) * 0.78 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 10) {
            // Ô NHIỄM: Crimson-bile taint wisps & swirling blood-mist from Bagua
            const u = (e.phase + runSec * (0.22 + e.spd * 0.30)) % 1.0;
            const bA = e.ang - runSec * 0.65;
            px = bCx + Math.cos(bA) * bRx * (0.32 + e.rad * 0.68);
            py = bCy + Math.sin(bA) * bRy * (0.32 + e.rad * 0.68) + u * 0.28;
            vx = -Math.sin(bA); vy = 0.85;
            len = 0.011 * e.size; wid = 0.0068 * e.size; shape = 2.0; kind = (i % 4 === 0) ? 0.0 : 1.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          } else if (elemMode === 11) {
            // QUỶ DỊ: Floating violet/jade spectral ghost flames hovering around Daoist
            if (i < 28) {
              const ang = e.ang + runSec * (0.45 + e.seed * 0.35);
              const rx = 0.24 + e.rad * 0.18, ry = 0.16 + e.rad * 0.12;
              px = dxC + (Math.cos(ang) * rx) / aspectX;
              py = dyC + Math.sin(ang) * ry + Math.sin(runSec * 2.2 + i) * 0.02;
              len = 0.0125 * e.size; wid = 0.0095 * e.size; shape = 2.0; kind = (i % 2 === 0) ? 1.0 : 0.0;
              alpha = (0.55 + 0.35 * Math.sin(runSec * 3.5 + i)) * shield(px, py, dyShift) * titleClip(py) * elemEnv;
            } else {
              const u = (e.phase + runSec * (0.18 + e.spd * 0.24)) % 1.0;
              px = bCx + Math.cos(e.ang) * bRx * e.rad; py = bCy + Math.sin(e.ang) * bRy * e.rad + u * 0.28;
              vx = Math.sin(runSec * 2.0 + i) * 0.2; vy = 1.0;
              len = 0.008 * e.size; wid = 0.005 * e.size; shape = 2.0; kind = 1.0;
              alpha = Math.sin(u * Math.PI) * 0.58 * shield(px, py, dyShift) * titleClip(py) * elemEnv;
            }
          } else {
            // NGUYÊN BẢN
            const u = (e.phase + runSec * (0.14 + e.spd * 0.18)) % 1.0;
            const bA = e.ang + runSec * 0.22;
            px = bCx + Math.cos(bA) * bRx * (0.35 + e.rad * 0.70);
            py = bCy + Math.sin(bA) * bRy * (0.35 + e.rad * 0.70) + u * 0.28;
            len = 0.0062 * e.size; wid = 0.0062 * e.size;
            shape = (i % 4 === 0) ? 6.0 : 2.0; kind = (i % 2 === 0) ? 0.0 : 1.0;
            alpha = Math.sin(u * Math.PI) * (isVideo ? 0.26 : 0.55) * shield(px, py, dyShift) * titleClip(py) * elemEnv;
          }
          writeQuad(idx++, px, py, vx, vy, len, wid, alpha, kind, shape);
        }
      }

      // 2. 17-Acupoint 4-Tier Sequential Star Flares on Thong Huyet Success
      const starKind = isEldritch ? 1.0 : 0.0;
      for (let i = 0; i < N_ACUSTARS; i++) {
        const pt = ACUPOINTS_VID[i];
        const td = pt[2] * 0.11;
        let a = 0.0, r = 0.012;
        if (huyetAge >= td && huyetAge < td + 1.05) {
          const lt = (huyetAge - td) / 1.05;
          const env = Math.pow(Math.sin(lt * Math.PI), 0.72);
          a = env * (isEldritch ? 1.40 : 1.25); r = 0.014 + env * 0.025;
        } else if (tSec >= CONFIG.climaxT && tSec < CONFIG.climaxT + 1.0) {
          a = Math.sin((tSec - CONFIG.climaxT) * Math.PI) * 0.50;
        }
        writeQuad(idx++, pt[0], (1.0 - pt[1]) + dyShift, 0.0, 1.0, r, r, a, starKind, 6.0);
      }

      // 3. Meridian Pulses racing inward on Thong Huyet Hit (and fallback mode)
      const hMer = (huyetAge >= 0 && huyetAge < 1.6) ? Math.sin(Math.min(1, huyetAge / 1.6) * Math.PI) * 1.15 : (isVideo ? 0.0 : 0.35);
      for (let i = 0; i < N_MERIDIAN; i++) {
        const m = merData[i];
        if (hMer < 0.01) { writeQuad(idx++, 0,0,0,1,0,0,0,0,0); continue; }
        const u = (m.phase + runSec * m.speed) % 1.0;
        const ez = u * u * (2.0 - u);
        const sy = (1.0 - m.syTop) + dyShift;
        const vx0 = dxC - m.sx, vy0 = dyC - sy;
        const arch = Math.sin(ez * Math.PI) * m.bend;
        writeQuad(idx++, m.sx + vx0 * ez - vy0 * arch, sy + vy0 * ez + vx0 * arch, vx0 * aspectX, vy0, 0.016, 0.0022, Math.sin(u * Math.PI) * hMer, starKind, 0.0);
      }

      // 4. Element-Colored Climax Burst Sparks
      const dtB = tSec - CONFIG.climaxT;
      for (let i = 0; i < N_BURST; i++) {
        const b = burstData[i];
        if (dtB <= 0 || (elemMode === 0 && isVideo && dtB > 1.4)) {
          writeQuad(idx++, 0, 0, 0, 1, 0, 0, 0, b.kind, 0.0);
        } else if (dtB < b.life) {
          const d = (b.spd / b.drag) * (1.0 - Math.exp(-b.drag * dtB));
          const cs = b.spd * Math.exp(-b.drag * dtB);
          const ang = b.ang + Math.sin(dtB * 2.4 + i) * 0.07 * b.wobble;
          const px = dxC + (Math.cos(ang) * d) / aspectX;
          const py = dyC + Math.sin(ang) * d + b.rise * dtB;
          const lf = 1.0 - dtB / b.life;
          const vScale = (elemMode === 0 && isVideo) ? 0.35 : 0.88;
          const a = Math.pow(lf, 1.35) * vScale * shield(px, py, dyShift) * titleClip(py);
          writeQuad(idx++, px, py, Math.cos(ang) * cs, Math.sin(ang) * cs + b.rise, (0.006 + cs * 0.068) * b.size, 0.0019 * b.size * (0.5 + lf * 0.5), a, b.kind, 0.0);
        } else {
          writeQuad(idx++, 0, 0, 0, 1, 0, 0, 0, b.kind, 0.0);
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
    }

    return { buf, N_TOTAL, FLOATS_PER_V, update };
  }

  // =========================================================================
  // 5. PUBLIC PLAYBACK CONTROLLER (Portrait + Landscape safe, 100% cleanup)
  // =========================================================================
  let activeHandle = null;

  function play(opts) {
    if (activeHandle) activeHandle.close();

    const cfg = Object.assign({
      elementId: null,
      rootName: "",
      videoUrl: "assets/cutscenes/luyen-khi-v7.mp4",
      fallbackArtUrl: "assets/cutscenes/luyen-khi-fallback-art.webp",
      fallbackTitleUrl: "assets/cutscenes/luyen-khi-fallback-title.webp",
      cleanWatermark: true,
      rewardMaxBonus: CONFIG.rewardMaxBonus,
      onThongHuyet: null,
      onDone: null
    }, opts || {});

    const elem = resolveElement(cfg.elementId, cfg.rootName);
    let audioEnabled = isGlobalAudioEnabled();
    const sound = new HybridSoundEngine();
    sound.sfxEnabled = audioEnabled;
    notifyCutsceneAudio(true);

    // Build responsive portrait/landscape fullscreen stage
    const root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;z-index:99999;background:#040810;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;";
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;width:min(100vw,calc(100dvh * 9 / 16));height:min(100dvh,calc(100vw * 16 / 9));max-width:100vw;max-height:100dvh;background:#060f18;overflow:hidden;cursor:pointer;";
    const glCanvas = document.createElement("canvas");
    const ovCanvas = document.createElement("canvas");
    glCanvas.style.cssText = ovCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
    ovCanvas.style.pointerEvents = "none";

    const toast = document.createElement("div");
    const toastBorder = elem.eldritch === "o-nhiem" ? "rgba(239,68,68,0.82)" : (elem.eldritch === "quy-di" ? "rgba(192,132,252,0.82)" : "rgba(246,207,107,0.72)");
    toast.style.cssText = `position:fixed;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%) scale(0.95);width:max-content;max-width:min(92vw,420px);padding:6px 14px;border-radius:999px;background:rgba(14,16,26,0.92);border:1px solid ${toastBorder};color:#fff4c8;font:700 clamp(10.5px,2.8vmin,12.5px)/1.3 sans-serif;text-align:center;white-space:normal;opacity:0;transition:opacity .22s,transform .22s;pointer-events:none;z-index:20;`;

    const hint = document.createElement("div");
    hint.style.cssText = "position:fixed;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:min(92vw,380px);padding:6px 14px;border-radius:999px;background:rgba(6,13,24,0.84);border:1px solid rgba(87,214,255,0.55);color:#e6f7ff;font:600 clamp(10.5px,2.7vmin,12px)/1.25 sans-serif;text-align:center;white-space:normal;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20;";
    hint.textContent = "✦ Chạm đúng nhịp vòng thu vào Đan Điền ✦";

    const contHint = document.createElement("div");
    contHint.style.cssText = "position:fixed;padding:5px 12px;border-radius:999px;background:rgba(6,12,22,0.82);border:1px solid rgba(246,207,107,0.38);color:rgba(246,207,107,0.92);font:600 11px/1.15 sans-serif;letter-spacing:0.4px;white-space:nowrap;opacity:0;transition:opacity .4s;pointer-events:none;z-index:20;";
    contHint.textContent = "Chạm màn hình để tiếp tục";

    wrap.append(glCanvas, ovCanvas);
    root.append(wrap, toast, hint, contHint);
    document.body.appendChild(root);

    const gl = glCanvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    const ovCtx = ovCanvas.getContext("2d");
    if (!gl) {
      root.remove();
      notifyCutsceneAudio(false);
      if (typeof cfg.onDone === "function") cfg.onDone();
      return null;
    }

    const compile = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
    const mkProg = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; };
    const U = (p, arr) => Object.fromEntries(arr.map((n) => [n, gl.getUniformLocation(p, n)]));

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,0,0, 1,-1,1,0, -1,1,0,1, 1,1,1,1]), gl.STATIC_DRAW);

    const progHybrid = mkProg(QUAD_VS, HYBRID_FS);
    const progPart   = mkProg(PART_VS, PART_FS);
    const progTitle  = mkProg(QUAD_VS, TITLE_FS);

    const uH = U(progHybrid, ["uTex","uIsVideo","uArtBottom","uCleanWm","uRunTime","uShake","uDantian","uBagua","uShockR","uShockAmt","uBaguaWaveR","uBaguaWaveAmt","uHuyetFlash","uEldritchFlash","uEldritchCol","uSecCol","uPriCol","uTintAmt","uWarmShift","uMode","uTitleSafe"]);
    const uP = U(progPart, ["uShake","uSecCol","uPriCol"]);
    const uT = U(progTitle, ["uTitle","uAlpha","uScale","uSheen","uGlow"]);

    function mkTex() {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6,15,24,255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    }
    const texVideo = mkTex();
    const texArt   = mkTex();
    const texTitle = mkTex();

    [[texArt, cfg.fallbackArtUrl], [texTitle, cfg.fallbackTitleUrl]].forEach(([tx, url]) => {
      if (!url) return;
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        if (!alive) return;
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      };
      im.src = url;
    });

    // Video loader with strict 1.5s timeout -> seamless fallback to HD v6.2 art
    let useVideo = false;
    let fallbackLocked = false;
    const video = document.createElement("video");
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.muted = !audioEnabled;
    video.src = cfg.videoUrl;

    const loadTimer = setTimeout(() => {
      if (!useVideo) {
        fallbackLocked = true;
        try { video.pause(); } catch (_) {}
      }
    }, CONFIG.videoTimeoutMs);

    const onVideoLoaded = () => {
      if (!alive || fallbackLocked) return;
      clearTimeout(loadTimer);
      const p = video.play();
      if (p && typeof p.then === "function") {
        p.then(() => { useVideo = true; }).catch(() => {
          video.muted = true;
          video.play().then(() => { useVideo = true; }).catch(() => { fallbackLocked = true; useVideo = false; });
        });
      } else {
        useVideo = true;
      }
    };
    const onVideoError = () => {
      clearTimeout(loadTimer);
      fallbackLocked = true;
      useVideo = false;
    };
    video.addEventListener("loadeddata", onVideoLoaded);
    video.addEventListener("error", onVideoError);

    const parts = createParticleSystem(gl);

    let alive = true, rafId = 0, t = 0, runTime = 0, climaxDone = false;
    let huyetDone = false, huyetOk = false, huyetT = -10, huyetFlash = 0, eldritchFlash = 0;
    let toastTimer = null;

    const onSoundChange = (ev) => {
      audioEnabled = Boolean(ev.detail && ev.detail.enabled);
      sound.sfxEnabled = audioEnabled;
      video.muted = !audioEnabled;
    };
    global.addEventListener(SOUND_CHANGE_EVENT, onSoundChange);

    function resize() {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(r.width * dpr));
      const h = Math.max(2, Math.round(r.height * dpr));
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = ovCanvas.width = w;
        glCanvas.height = ovCanvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const isLandscape = global.innerWidth > global.innerHeight * 1.1;
      if (isLandscape) {
        contHint.style.left = "auto";
        contHint.style.right = "max(14px, env(safe-area-inset-right))";
        contHint.style.bottom = "max(12px, env(safe-area-inset-bottom))";
        contHint.style.transform = "none";
      } else {
        contHint.style.right = "auto";
        contHint.style.left = "50%";
        contHint.style.bottom = "max(6px, env(safe-area-inset-bottom))";
        contHint.style.transform = "translateX(-50%)";
      }
    }
    global.addEventListener("resize", resize);
    resize();

    function destroy(invokeDone) {
      if (!alive) return;
      alive = false;
      clearTimeout(loadTimer);
      clearTimeout(toastTimer);
      cancelAnimationFrame(rafId);
      global.removeEventListener("resize", resize);
      global.removeEventListener(SOUND_CHANGE_EVENT, onSoundChange);
      video.removeEventListener("loadeddata", onVideoLoaded);
      video.removeEventListener("error", onVideoError);
      try { video.pause(); video.removeAttribute("src"); video.load(); } catch (_) {}
      sound.updateFallbackBed(0, false);
      sound.dispose();
      root.remove();
      if (activeHandle && activeHandle._root === root) activeHandle = null;
      notifyCutsceneAudio(false);
      if (invokeDone && typeof cfg.onDone === "function") cfg.onDone();
    }

    root.addEventListener("pointerdown", () => {
      sound.ensure();
      if (useVideo && audioEnabled && video.muted) {
        video.muted = false;
        video.play().catch(() => {});
      }
      if (!huyetDone && t >= CONFIG.huyetStart && t <= CONFIG.huyetEnd) {
        huyetDone = true;
        huyetOk = (t >= CONFIG.huyetSweetMin && t <= CONFIG.huyetSweetMax);
        huyetFlash = huyetOk ? 1.0 : 0.25;
        if (huyetOk) {
          huyetT = runTime;
          if (elem.eldritch) eldritchFlash = 1.0;
          sound.playThongHuyet(elem.eldritch);
          const bonusTxt = `+${cfg.rewardMaxBonus} Max Chân Khí`;
          if (elem.eldritch === "quy-di") {
            toast.innerHTML = `✦ THÔNG HUYỆT QUỶ DỊ • <b style="color:#d8b4fe">${bonusTxt}</b> ✦`;
          } else if (elem.eldritch === "o-nhiem") {
            toast.innerHTML = `✦ THÔNG HUYỆT Ô NHIỄM • <b style="color:#fca5a5">${bonusTxt}</b> ✦`;
          } else {
            toast.innerHTML = `✦ THÔNG HUYỆT NHẬP ĐẠO • <b style="color:#57d6ff">${bonusTxt}</b> ✦`;
          }
        } else {
          toast.textContent = "Lệch nhịp Đan Điền";
        }
        toast.style.opacity = "1";
        toast.style.transform = "translateX(-50%) scale(1)";
        toastTimer = setTimeout(() => { toast.style.opacity = "0"; }, 2300);
        if (typeof cfg.onThongHuyet === "function") {
          cfg.onThongHuyet(huyetOk, { elementId: elem.id, elementName: elem.name, eldritch: elem.eldritch });
        }
      } else if (t >= CONFIG.skipAllowT) {
        destroy(true);
      }
    });

    const bindQuad = (p) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      const a0 = gl.getAttribLocation(p, "aPos");
      const a1 = gl.getAttribLocation(p, "aUv");
      gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 2, gl.FLOAT, false, 16, 8);
    };
    const clamp01 = (v) => (v < 0 ? 0 : (v > 1 ? 1 : v));
    const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const eldritchCol = elem.eldritchCol || [0.68, 0.16, 0.98];
    let lastTs = performance.now();

    function loop(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      runTime += dt;

      if (useVideo && video.readyState >= 2) {
        t = video.currentTime;
        gl.bindTexture(gl.TEXTURE_2D, texVideo);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      } else {
        t = Math.min(CONFIG.videoDur, t + dt);
      }

      const videoHasSound = useVideo && !video.muted && !video.paused;
      sound.updateFallbackBed(t, !videoHasSound);

      if (!climaxDone && t >= CONFIG.climaxT) {
        climaxDone = true;
        sound.playClimaxAccent(elem.mode, !videoHasSound);
      }
      huyetFlash = Math.max(0, huyetFlash - dt * 1.3);
      eldritchFlash = Math.max(0, eldritchFlash - dt * 1.1);
      contHint.style.opacity = t >= CONFIG.skipAllowT ? "1" : "0";

      const camPull = useVideo ? smooth(CONFIG.camPullStart, CONFIG.camPullEnd, t) : 1.0;
      const dyShift = useVideo ? (camPull * 0.020) : 0.020;
      const dantianUv = { x: 0.502, y: (useVideo ? 0.550 : 0.5707) + (useVideo ? camPull * 0.020 : 0.0) };
      const baguaUv   = { x: 0.500, y: (useVideo ? 0.265 : 0.415)  + (useVideo ? camPull * 0.098 : 0.0) };
      const huyetAge  = huyetOk ? (runTime - huyetT) : -1.0;

      let shockR = 0, shockAmt = 0, bWaveR = 0, bWaveAmt = 0, sx = 0, sy = 0;
      if (t >= CONFIG.climaxT && t <= CONFIG.climaxT + 1.05) {
        const p = (t - CONFIG.climaxT) / 1.05;
        shockR = Math.pow(p, 0.72) * 1.22; shockAmt = Math.pow(1 - p, 1.45);
        const pb = Math.min(1, (t - CONFIG.climaxT) / 0.78);
        bWaveR = Math.pow(pb, 0.78) * 1.25; bWaveAmt = Math.pow(1 - pb, 1.3);
      }
      if (huyetAge >= 0 && huyetAge < 0.42) {
        const amp = elem.eldritch ? 0.0075 : 0.0045;
        const hk = Math.exp(-huyetAge * 9.5) * amp;
        sx = Math.sin(huyetAge * 130) * hk; sy = Math.cos(huyetAge * 102) * hk;
      }

      gl.clearColor(0.024, 0.059, 0.094, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // DRAW CALL 1: Live Video / Fallback Art + Watermark Erase + 12 Linh Can + Eldritch Pulse
      gl.disable(gl.BLEND);
      gl.useProgram(progHybrid); bindQuad(progHybrid);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, useVideo ? texVideo : texArt);
      gl.uniform1i(uH.uTex, 0);
      gl.uniform1f(uH.uIsVideo, useVideo ? 1.0 : 0.0);
      gl.uniform1f(uH.uArtBottom, useVideo ? 0.0 : CONFIG.artBottomFallback);
      gl.uniform1f(uH.uCleanWm, cfg.cleanWatermark ? 1.0 : 0.0);
      gl.uniform1f(uH.uRunTime, runTime);
      gl.uniform2f(uH.uShake, sx, sy);
      gl.uniform2f(uH.uDantian, dantianUv.x, dantianUv.y);
      gl.uniform2f(uH.uBagua, baguaUv.x, baguaUv.y);
      gl.uniform1f(uH.uShockR, shockR);
      gl.uniform1f(uH.uShockAmt, shockAmt);
      gl.uniform1f(uH.uBaguaWaveR, bWaveR);
      gl.uniform1f(uH.uBaguaWaveAmt, bWaveAmt);
      gl.uniform1f(uH.uHuyetFlash, huyetFlash);
      gl.uniform1f(uH.uEldritchFlash, eldritchFlash);
      gl.uniform3fv(uH.uEldritchCol, eldritchCol);
      gl.uniform3fv(uH.uSecCol, elem.sec);
      gl.uniform3fv(uH.uPriCol, elem.pri);
      gl.uniform1f(uH.uTintAmt, elem.tintAmt);
      gl.uniform1f(uH.uWarmShift, elem.warmShift);
      gl.uniform1f(uH.uMode, elem.mode);
      gl.uniform1f(uH.uTitleSafe, smooth(CONFIG.climaxT - 0.1, CONFIG.climaxT + 0.25, t));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // DRAW CALL 2: 12-Element Materiality + 17 Acupoint Flares + Burst
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      parts.update(t, runTime, huyetAge, elem.mode, Boolean(elem.eldritch), dantianUv, baguaUv, dyShift, useVideo);
      gl.useProgram(progPart);
      gl.bindBuffer(gl.ARRAY_BUFFER, parts.buf);
      const stride = parts.FLOATS_PER_V * 4;
      [["aPos",2,0],["aVel",2,2],["aLen",1,4],["aWid",1,5],["aAlpha",1,6],["aKind",1,7],["aShape",1,8],["aCorner",2,9]].forEach(([n,sz,off]) => {
        const l = gl.getAttribLocation(progPart, n);
        if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, stride, off * 4); }
      });
      gl.uniform2f(uP.uShake, sx, sy);
      gl.uniform3fv(uP.uSecCol, elem.sec);
      gl.uniform3fv(uP.uPriCol, elem.pri);
      gl.drawArrays(gl.TRIANGLES, 0, parts.N_TOTAL * 6);
      ["aPos","aVel","aLen","aWid","aAlpha","aKind","aShape","aCorner"].forEach((n) => {
        const l = gl.getAttribLocation(progPart, n);
        if (l >= 0) gl.disableVertexAttribArray(l);
      });

      // DRAW CALL 3 (Fallback only): HD Title Plaque
      if (!useVideo && t >= CONFIG.climaxT) {
        const d = t - CONFIG.climaxT;
        gl.useProgram(progTitle); bindQuad(progTitle);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texTitle);
        gl.uniform1i(uT.uTitle, 0);
        gl.uniform1f(uT.uAlpha, smooth(0, 0.25, d));
        gl.uniform1f(uT.uScale, 1 + 0.10 * Math.exp(-d * 7.0));
        gl.uniform1f(uT.uSheen, -0.35 + ((d * 0.55) % 2.4));
        gl.uniform1f(uT.uGlow, Math.exp(-d * 3.0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 2D Overlay: Converging Thong Huyet timing ring around tracked Dantian
      const w = ovCanvas.width, h = ovCanvas.height;
      ovCtx.clearRect(0, 0, w, h);
      const active = !huyetDone && t >= CONFIG.huyetStart && t <= CONFIG.huyetEnd;
      hint.style.opacity = active ? "1" : "0";
      if (active) {
        const cx = w * dantianUv.x, cy = h * (1.0 - dantianUv.y);
        const pr = (t - CONFIG.huyetStart) / (CONFIG.huyetEnd - CONFIG.huyetStart);
        const sw = t >= CONFIG.huyetSweetMin && t <= CONFIG.huyetSweetMax;
        ovCtx.save();
        ovCtx.beginPath(); ovCtx.arc(cx, cy, w * 0.125, 0, Math.PI * 2);
        ovCtx.strokeStyle = sw ? "rgba(255,234,138,0.95)" : "rgba(246,207,107,0.38)";
        ovCtx.lineWidth = Math.max(2, w * 0.0042); ovCtx.setLineDash([w * 0.018, w * 0.012]); ovCtx.stroke(); ovCtx.setLineDash([]);
        ovCtx.beginPath(); ovCtx.arc(cx, cy, Math.max(w * 0.03, w * (0.34 * (1 - pr) + 0.045 * pr)), 0, Math.PI * 2);
        ovCtx.strokeStyle = sw ? "#fff4be" : (elem.eldritch === "o-nhiem" ? "rgba(248,113,113,0.92)" : (elem.eldritch === "quy-di" ? "rgba(216,180,254,0.92)" : "rgba(87,214,255,0.90)"));
        ovCtx.lineWidth = Math.max(2.5, w * (sw ? 0.0078 : 0.0052));
        ovCtx.shadowColor = sw ? "#ffd86b" : "#57d6ff"; ovCtx.shadowBlur = sw ? 20 : 12;
        ovCtx.stroke();
        ovCtx.restore();
      }
    }

    rafId = requestAnimationFrame(loop);
    activeHandle = { _root: root, close: () => destroy(false) };
    return activeHandle;
  }

  function stop() { if (activeHandle) activeHandle.close(); }
  function isPlaying() { return Boolean(activeHandle); }

  global.LUYEN_KHI_V7 = { play, stop, isPlaying, resolveElement, ELEMENTS, CONFIG };
})(typeof window !== "undefined" ? window : globalThis);
