/*
 * thang-cap-hybrid-core.js — Lõi Cutscene Đột Phá Hybrid v1.9.6 (Video + WebGL + Minigame)
 * Kiến trúc Data-Driven 3 lớp độc lập (Config/State — Logic/Minigame — WebGL+Audio Render)
 * Dùng chung cho Luyện Khí (Tầng 2), Trúc Cơ (Tầng 3), Kim Đan 6 Phẩm (Tầng 4) & các cảnh sau.
 * - Tương thích 12 Linh Căn thật + Nguyên Bản fallback
 * - Xóa logo góc phải dưới real-time bằng Shader, hỗ trợ tiêu đề ánh kim động theo phẩm
 * - 3 cơ chế minigame: "tap-timing" (Thông Huyệt), "hold-release" (Ngưng Dịch Đúc Đài),
 *   "multi-parry" (Hộ Đan Độ Kiếp — 3 đợt chặn lôi + vòng bóng mờ lệch pha cho Mê Võng)
 * - Shader đặc dị theo phẩm: Nhật Thực & Gân Huyết (Quỷ Dị), Lệch Pha RGB & Dư Ảnh (Mê Võng),
 *   Thiên Quang & Tam Trọng Long Lôi (Thiên Đạo), Địa Mạch Chấn Động (Địa Đạo)
 * - Đồng bộ hvtd.audio-sync & tạm dừng nhạc nền qua hvtd:cutscene-audio
 */
(function (global) {
  "use strict";

  const AUDIO_SYNC_SYMBOL = Symbol.for("hvtd.audio-sync");
  const SOUND_CHANGE_EVENT = "hvtd:sound-change";
  const CUTSCENE_AUDIO_EVENT = "hvtd:cutscene-audio";

  // =========================================================================
  // 1. 12 LINH CĂN THẬT CỦA GAME (DATA-DRIVEN)
  // =========================================================================
  const ELEMENTS = [
    { id: "nguyen-ban", mode: 0,  name: "Nguyên Bản",       keywords: ["nguyen ban"],                   sec: [0.34, 0.84, 1.00], pri: [1.00, 0.82, 0.38], tintAmt: 0.00, warmShift: 0.00, eldritch: null },
    // 5 Ngũ Hành
    { id: "hoa",        mode: 4,  name: "Hỏa Linh Căn",     keywords: ["hỏa", "hoa"],                   sec: [1.00, 0.34, 0.16], pri: [1.00, 0.76, 0.26], tintAmt: 0.95, warmShift: 0.22, eldritch: null },
    { id: "thuy",       mode: 3,  name: "Thủy Linh Căn",    keywords: ["thủy", "thuy"],                 sec: [0.18, 0.72, 1.00], pri: [0.74, 0.94, 1.00], tintAmt: 0.55, warmShift: 0.08, eldritch: null },
    { id: "tho",        mode: 5,  name: "Thổ Linh Căn",     keywords: ["thổ", "tho"],                   sec: [0.94, 0.64, 0.20], pri: [1.00, 0.85, 0.44], tintAmt: 0.88, warmShift: 0.12, eldritch: null },
    { id: "moc",        mode: 2,  name: "Mộc Linh Căn",     keywords: ["mộc", "moc"],                   sec: [0.18, 0.92, 0.58], pri: [0.76, 0.98, 0.48], tintAmt: 0.92, warmShift: 0.18, eldritch: null },
    { id: "kim",        mode: 1,  name: "Kim Linh Căn",     keywords: ["kim"],                          sec: [1.00, 0.90, 0.48], pri: [1.00, 0.84, 0.36], tintAmt: 0.86, warmShift: 0.10, eldritch: null },
    // 5 Biến Dị
    { id: "loi",        mode: 7,  name: "Lôi Linh Căn",     keywords: ["lôi", "loi"],                   sec: [0.68, 0.44, 1.00], pri: [0.92, 0.84, 1.00], tintAmt: 0.94, warmShift: 0.16, eldritch: null },
    { id: "nham",       mode: 6,  name: "Nham Linh Căn",    keywords: ["nham"],                         sec: [0.95, 0.42, 0.12], pri: [1.00, 0.64, 0.22], tintAmt: 0.92, warmShift: 0.24, eldritch: null },
    { id: "bang",       mode: 8,  name: "Băng Linh Căn",    keywords: ["băng", "bang"],                 sec: [0.66, 0.93, 1.00], pri: [0.88, 0.97, 1.00], tintAmt: 0.72, warmShift: 0.14, eldritch: null },
    { id: "am",         mode: 9,  name: "Ám Linh Căn",      keywords: ["ám", "am"],                     sec: [0.46, 0.26, 0.86], pri: [0.66, 0.54, 0.94], tintAmt: 0.92, warmShift: 0.24, eldritch: null },
    { id: "quang",      mode: 12, name: "Quang Linh Căn",   keywords: ["quang"],                        sec: [1.00, 0.96, 0.78], pri: [1.00, 0.92, 0.58], tintAmt: 0.84, warmShift: 0.14, eldritch: null },
    // 2 Đặc Biệt
    { id: "quy-di",     mode: 11, name: "Quỷ Dị Linh Căn",  keywords: ["quỷ dị", "quy di", "quy-di"],   sec: [0.74, 0.24, 1.00], pri: [0.34, 0.96, 0.80], tintAmt: 0.95, warmShift: 0.28, eldritch: "quy-di",  eldritchCol: [0.68, 0.16, 0.98] },
    { id: "o-nhiem",    mode: 10, name: "Ô Nhiễm Linh Căn", keywords: ["ô nhiễm", "o nhiem", "o-nhiem"], sec: [0.96, 0.14, 0.20], pri: [0.64, 0.86, 0.26], tintAmt: 0.96, warmShift: 0.30, eldritch: "o-nhiem", eldritchCol: [0.92, 0.10, 0.18] }
  ];

  const SCENES = Object.create(null);

  function registerScene(id, config) {
    if (!id || !config) return;
    SCENES[id] = config;
  }

  function hasScene(id) {
    return Boolean(SCENES[id]);
  }

  function resolveElement(elementId, rootName) {
    if (elementId) {
      const exact = ELEMENTS.find((e) => e.id === elementId);
      if (exact) return exact;
    }
    const raw = String(rootName || "").trim().toLowerCase();
    if (!raw) return ELEMENTS[0];
    for (let i = 1; i < ELEMENTS.length; i++) {
      if (ELEMENTS[i].keywords.some((kw) => raw.includes(kw))) return ELEMENTS[i];
    }
    return ELEMENTS[0];
  }

  function resolveEldritchState(elem, opts, sceneCfg, gradeCfg) {
    if (gradeCfg && gradeCfg.forceEldritch) {
      return {
        kind: gradeCfg.forceEldritch,
        source: "grade",
        col: gradeCfg.eldritchCol || (gradeCfg.forceEldritch === "me-vong" ? [0.96, 0.25, 0.37] : [0.86, 0.10, 0.20])
      };
    }
    if (elem.eldritch) {
      return {
        kind: elem.eldritch,
        source: "root",
        col: elem.eldritchCol || (elem.eldritch === "o-nhiem" ? [0.92, 0.10, 0.18] : [0.68, 0.16, 0.98])
      };
    }
    if (sceneCfg.taintVariant) {
      const thr = Math.max(1, Number(sceneCfg.taintThreshold) || 30);
      const gt = Math.max(0, Number(opts.ghostTaint) || 0);
      const mt = Math.max(0, Number(opts.mutTaint) || 0);
      if (mt >= thr || gt >= thr) {
        const isMut = mt >= gt;
        return {
          kind: isMut ? "taint-mut" : "taint-ghost",
          source: "taint",
          col: isMut ? [0.92, 0.10, 0.18] : [0.68, 0.16, 0.98]
        };
      }
    }
    return { kind: null, source: null, col: [0.68, 0.16, 0.98] };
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
  // 2. AUDIO ENGINE (12-Element Accents + Bell + Hold Hum + Multi-Parry Thunder)
  // =========================================================================
  class HybridSoundEngine {
    constructor(bellBaseHz) {
      this.bellBaseHz = Number(bellBaseHz) || 110.0;
      this.ctx = null;
      this.sfxEnabled = true;
      this.master = null;
      this.noiseBuf = null;
      this.suctionGain = null;
      this.suctionFilter = null;
      this.subOsc = null;
      this.subGain = null;
      this.chargeOsc = null;
      this.chargeGain = null;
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

      this.chargeOsc = this.ctx.createOscillator();
      this.chargeOsc.type = "triangle";
      this.chargeOsc.frequency.value = 84;
      const chargeLp = this.ctx.createBiquadFilter();
      chargeLp.type = "lowpass";
      chargeLp.frequency.value = 340;
      this.chargeGain = this.ctx.createGain();
      this.chargeGain.gain.value = 0.0001;
      this.chargeOsc.connect(chargeLp);
      chargeLp.connect(this.chargeGain);
      this.chargeGain.connect(this.master);
      this.chargeOsc.start();

      this.started = true;
    }
    updateFallbackBed(tSec, climaxT, active, glitchPhase) {
      if (!this.started || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (!active || !this.sfxEnabled) {
        this.suctionGain.gain.setTargetAtTime(0.0001, now, 0.05);
        this.subGain.gain.setTargetAtTime(0.0001, now, 0.05);
        return;
      }
      let sVol = 0.0001, freq = 150, subV = 0.0001, subF = 42;
      if (tSec < climaxT - 0.18) {
        const p = Math.min(1, tSec / Math.max(0.5, climaxT - 0.25));
        sVol = 0.03 + Math.pow(p, 1.7) * 0.20;
        freq = 135 + Math.pow(p, 2.2) * 680;
        subV = 0.025 + Math.pow(p, 2.0) * 0.21;
        subF = 38 + p * 26;
      } else if (tSec < climaxT) {
        sVol = 0.002; subV = 0.002;
      } else {
        sVol = 0.018; freq = 210; subV = 0.012;
      }
      if (glitchPhase) {
        subF += Math.sin(tSec * 19.0) * 7.5;
        freq += Math.cos(tSec * 23.0) * 90.0;
      }
      this.suctionGain.gain.setTargetAtTime(sVol, now, 0.04);
      this.suctionFilter.frequency.setTargetAtTime(Math.max(80, freq), now, 0.04);
      this.subGain.gain.setTargetAtTime(subV, now, 0.04);
      this.subOsc.frequency.setTargetAtTime(Math.max(26, subF), now, 0.04);
    }
    updateChargeHum(pressure, holding) {
      if (!this.started || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (!holding || !this.sfxEnabled) {
        this.chargeGain.gain.setTargetAtTime(0.0001, now, 0.035);
        return;
      }
      const f = 76 + pressure * 195;
      const v = 0.04 + Math.min(1, pressure) * 0.16;
      this.chargeOsc.frequency.setTargetAtTime(f, now, 0.03);
      this.chargeGain.gain.setTargetAtTime(v, now, 0.03);
    }
    playParryHit(combo, isGlitch, isEclipse) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const baseF = 330 + (combo - 1) * 110;
      const o1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      o1.type = isGlitch ? "triangle" : "sine";
      o1.frequency.setValueAtTime(baseF, now);
      o1.frequency.exponentialRampToValueAtTime(isGlitch ? baseF * 1.18 : baseF * 1.02, now + 0.18);
      g1.gain.setValueAtTime(0.0005, now);
      g1.gain.linearRampToValueAtTime(0.20, now + 0.012);
      g1.gain.exponentialRampToValueAtTime(0.0004, now + 0.72);
      o1.connect(g1); g1.connect(this.master);
      o1.start(now); o1.stop(now + 0.78);

      // Metallic shield ring overtone
      const o2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      o2.type = "sine";
      o2.frequency.setValueAtTime(baseF * (isEclipse ? 1.414 : 1.5), now);
      g2.gain.setValueAtTime(0.0004, now);
      g2.gain.linearRampToValueAtTime(0.11, now + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0004, now + 0.55);
      o2.connect(g2); g2.connect(this.master);
      o2.start(now); o2.stop(now + 0.6);

      // Thunder crack deflected
      if (this.noiseBuf) {
        const s = this.ctx.createBufferSource();
        s.buffer = this.noiseBuf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = "bandpass"; flt.Q.value = 3.2;
        flt.frequency.setValueAtTime(1800, now);
        flt.frequency.exponentialRampToValueAtTime(520, now + 0.18);
        const gn = this.ctx.createGain();
        gn.gain.setValueAtTime(0.0005, now);
        gn.gain.linearRampToValueAtTime(0.16, now + 0.01);
        gn.gain.exponentialRampToValueAtTime(0.0004, now + 0.22);
        s.connect(flt); flt.connect(gn); gn.connect(this.master);
        s.start(now); s.stop(now + 0.25);
      }
    }
    playParryMiss() {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(48, now + 0.28);
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 340;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.20, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.32);
      o.connect(lp); lp.connect(g); g.connect(this.master);
      o.start(now); o.stop(now + 0.35);
    }
    playMinigameSuccess(isHeavySeal, eldritchKind) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const notes = eldritchKind
        ? [[293.66, 0.15, 1.5], [311.13, 0.11, 1.3], [440.0, 0.06, 1.0]]
        : (isHeavySeal
          ? [[220.0, 0.18, 1.6], [329.63, 0.13, 1.35], [440.0, 0.09, 1.15], [659.25, 0.05, 0.9]]
          : [[329.63, 0.16, 1.4], [493.88, 0.09, 1.1], [659.25, 0.05, 0.85]]);

      notes.forEach(([f, a, dec], i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        if (eldritchKind) osc.frequency.exponentialRampToValueAtTime(f * 0.93, now + i * 0.05 + dec);
        g.gain.setValueAtTime(0.0003, now + i * 0.05);
        g.gain.linearRampToValueAtTime(a, now + i * 0.05 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0003, now + i * 0.05 + dec);
        osc.connect(g); g.connect(this.master);
        osc.start(now + i * 0.05); osc.stop(now + i * 0.05 + dec + 0.08);
      });

      if (isHeavySeal) {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(88, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        sg.gain.setValueAtTime(0.001, now);
        sg.gain.linearRampToValueAtTime(0.45, now + 0.014);
        sg.gain.exponentialRampToValueAtTime(0.0006, now + 0.95);
        sub.connect(sg); sg.connect(this.master);
        sub.start(now); sub.stop(now + 1.0);
      }

      if (eldritchKind) {
        const sub = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sub.type = (eldritchKind === "o-nhiem" || eldritchKind === "taint-mut" || eldritchKind === "me-vong") ? "sawtooth" : "triangle";
        sub.frequency.setValueAtTime(74, now);
        sub.frequency.exponentialRampToValueAtTime(34, now + 0.78);
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 180;
        sg.gain.setValueAtTime(0.001, now);
        sg.gain.linearRampToValueAtTime(0.26, now + 0.025);
        sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.86);
        sub.connect(lp); lp.connect(sg); sg.connect(this.master);
        sub.start(now); sub.stop(now + 0.9);
      }
    }
    playMinigameFail(overpressure) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = overpressure ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(overpressure ? 165 : 196, now);
      o.frequency.exponentialRampToValueAtTime(overpressure ? 48 : 110, now + 0.38);
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = overpressure ? 420 : 280;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(overpressure ? 0.24 : 0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
      o.connect(lp); lp.connect(g); g.connect(this.master);
      o.start(now); o.stop(now + 0.45);
    }
    playClimaxAccent(elemMode, includeBell, gradeSpecial) {
      if (!this.ensure()) return;
      const now = this.ctx.currentTime;
      if (includeBell) {
        const sub = this.ctx.createOscillator();
        const subG = this.ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(98, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 0.72);
        subG.gain.setValueAtTime(0.001, now);
        subG.gain.linearRampToValueAtTime(0.58, now + 0.016);
        subG.gain.exponentialRampToValueAtTime(0.0008, now + 1.75);
        sub.connect(subG); subG.connect(this.master);
        sub.start(now); sub.stop(now + 1.8);

        const base = this.bellBaseHz;
        const ratios = gradeSpecial === "glitch"
          ? [[1.0, 0.24, 4.0], [1.045, 0.18, 3.6], [1.96, 0.13, 2.9], [2.83, 0.07, 2.2]]
          : [[1.0, 0.26, 4.4], [1.003, 0.18, 4.0], [1.998, 0.13, 3.1], [2.756, 0.068, 2.4]];
        ratios.forEach(([r, a, dec]) => {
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

      // Grade-special climax thunder/void accents
      if (gradeSpecial === "thien-dao") {
        [0.00, 0.09, 0.20].forEach((d, k) => noiseBurst(2600 + k * 450, 560, 3.2, 0.20, 0.14, d));
      } else if (gradeSpecial === "eclipse") {
        tone(68, 30, "sawtooth", 0.11, 1.2, 0.01);
        noiseBurst(280, 95, 1.5, 0.20, 1.1, 0.02);
      } else if (gradeSpecial === "glitch") {
        [0.00, 0.08, 0.16].forEach((d, k) => tone(420 + k * 190, 180, "sawtooth", 0.06, 0.16, d));
        noiseBurst(1400, 320, 5.2, 0.16, 0.85, 0.02);
      }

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
  // 3. WEBGL SHADERS (Shared across Luyện Khí, Trúc Cơ, Kim Đan 6 Phẩm)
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
    uniform float uZoom;
    uniform vec2  uShake;
    uniform vec2  uDantian;
    uniform vec2  uBagua;
    uniform float uShockR;
    uniform float uShockAmt;
    uniform float uBaguaWaveR;
    uniform float uBaguaWaveAmt;
    uniform float uPillarAmt;
    uniform float uChargeAmt;
    uniform float uHuyetFlash;
    uniform float uEldritchFlash;
    uniform vec3  uEldritchCol;
    uniform float uEclipseAmt;
    uniform float uGlitchAmt;
    uniform float uVoidRiftAmt;
    uniform float uBloodMoonAmt;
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
      vec2 uv = (vUv - uDantian) / uZoom + uDantian + uShake;

      // Luyện Hư / Hư Võng space-warp swirl (active when uVoidRiftAmt > 0)
      if (uVoidRiftAmt > 0.01) {
        vec2 rv = (uv - uDantian) * aspect;
        float rd = length(rv);
        float twist = exp(-rd * rd * 16.0) * 0.65 * uVoidRiftAmt * sin(uRunTime * 1.8 - rd * 12.0);
        float cs = cos(twist), sn = sin(twist);
        vec2 rot = vec2(rv.x * cs - rv.y * sn, rv.x * sn + rv.y * cs);
        uv = uDantian + rot / aspect;
      }

      // Mê Võng horizontal slice tear glitch (active when uGlitchAmt > 0)
      if (uGlitchAmt > 0.01) {
        float band = floor(vUv.y * 28.0);
        float tick = floor(uRunTime * 11.0);
        float rnd = fract(sin(band * 91.7 + tick * 37.3) * 43758.5453);
        float tear = step(0.84, rnd) * (rnd - 0.92) * 0.16 * uGlitchAmt;
        uv.x += tear;
      }

      if (uEldritchFlash > 0.01) {
        float scan = sin(vUv.y * 95.0 + uRunTime * 38.0);
        uv.x += scan * 0.0046 * uEldritchFlash;
      }

      float bodyLock = smoothstep(0.18, 0.10, length((uv - vec2(0.50, uDantian.y + 0.14)) * vec2(0.5625, 0.65)));
      vec2 dVec = (uv - uDantian) * aspect;
      float dist = length(dVec);
      vec2 dir = dist > 0.0001 ? dVec / dist : vec2(0.0);

      float ringDist = dist - uShockR;
      float shockWave = exp(-ringDist * ringDist * 400.0) * uShockAmt;
      vec2 sampleUv = uv - (dir * shockWave * 0.016 * (1.0 - bodyLock * 0.92)) / aspect;

      vec3 col = sampleSrc(sampleUv);

      // Mê Võng RGB phase-split & dual phantom afterimage core
      if (uGlitchAmt > 0.01) {
        float split = (0.0045 + 0.0035 * sin(uRunTime * 9.0)) * uGlitchAmt;
        vec3 colR = sampleSrc(sampleUv + vec2(split, 0.0));
        vec3 colB = sampleSrc(sampleUv - vec2(split, 0.0));
        col.r = mix(col.r, colR.r * 1.12, 0.72 * uGlitchAmt);
        col.b = mix(col.b, colB.b * 1.15, 0.72 * uGlitchAmt);

        // Two phase-shifted ghost cores oscillating left & right of real core
        float offX = (0.068 + 0.018 * sin(uRunTime * 5.2)) * uGlitchAmt;
        float offY = 0.012 * cos(uRunTime * 4.1) * uGlitchAmt;
        float dGhostL = length((uv - (uDantian + vec2(-offX, offY))) * aspect);
        float dGhostR = length((uv - (uDantian + vec2( offX, -offY))) * aspect);
        float orbL = exp(-dGhostL * dGhostL * 520.0) * 0.75 + exp(-pow((dGhostL - 0.055) * 32.0, 2.0)) * 0.45;
        float orbR = exp(-dGhostR * dGhostR * 520.0) * 0.75 + exp(-pow((dGhostR - 0.055) * 32.0, 2.0)) * 0.45;
        col += vec3(0.13, 0.83, 0.93) * orbL * uGlitchAmt * 0.85; // Cyan phantom
        col += vec3(0.96, 0.25, 0.37) * orbR * uGlitchAmt * 0.85; // Rose-red phantom

        // Subtle scanlines
        float sl = 0.92 + 0.08 * sin(vUv.y * 340.0 + uRunTime * 18.0);
        col *= mix(1.0, sl, uGlitchAmt);
      }

      if (uEldritchFlash > 0.01) {
        float ca = 0.008 * uEldritchFlash;
        col.r = mix(col.r, sampleSrc(sampleUv + vec2(ca, 0.0)).r, 0.68);
        col.b = mix(col.b, sampleSrc(sampleUv - vec2(ca, 0.0)).b, 0.68);
      }

      // Real-time bottom-right watermark erase
      if (uIsVideo > 0.5 && uCleanWm > 0.5) {
        float wmMask = smoothstep(0.755, 0.830, sampleUv.x) * smoothstep(0.150, 0.095, sampleUv.y);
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

      // Quỷ Dị Kim Đan: Solar Eclipse Core + Pulsing Blood Veins
      if (uEclipseAmt > 0.01) {
        // Darken center of Golden Core into obsidian eclipse disk
        float voidDisk = smoothstep(0.056, 0.032, dist);
        float corona = exp(-pow((dist - 0.056) * 44.0, 2.0));
        float outerCrimson = exp(-pow((dist - 0.088) * 18.0, 2.0));
        col = mix(col, vec3(0.03, 0.008, 0.02), voidDisk * uEclipseAmt * 0.94);
        col += vec3(1.0, 0.20, 0.28) * corona * uEclipseAmt * 1.35;
        col += vec3(0.58, 0.08, 0.26) * outerCrimson * uEclipseAmt * 0.65;

        // Branching crimson veins radiating across the dark space
        float vang = atan(dVec.y, dVec.x);
        float v1 = pow(max(0.0, abs(sin(vang * 5.0 + sin(dist * 24.0 - uRunTime * 1.4) * 1.6))), 22.0);
        float v2 = pow(max(0.0, abs(sin(vang * 8.0 - cos(dist * 19.0 + uRunTime * 1.1) * 1.3))), 26.0);
        float vMask = smoothstep(0.055, 0.12, dist) * smoothstep(0.58, 0.16, dist) * (1.0 - titleGuard);
        float pulse = 0.65 + 0.35 * sin(uRunTime * 3.2 - dist * 14.0);
        col += vec3(0.95, 0.12, 0.24) * (v1 * 0.85 + v2 * 0.65) * vMask * pulse * uEclipseAmt * 0.85;
      }

      // Luyện Hư / Hư Võng Rift Glow Ring
      if (uVoidRiftAmt > 0.01) {
        float riftD = abs(uv.x - 0.50 + sin(uv.y * 14.0 - uRunTime * 2.2) * 0.022);
        float riftLine = exp(-riftD * riftD * 1400.0) * smoothstep(0.24, 0.55, uv.y) * smoothstep(0.98, 0.72, uv.y);
        float riftHalo = exp(-pow((dist - 0.14) * 14.0, 2.0));
        vec3 riftCol = uEldritchFlash > 0.01 || uGlitchAmt > 0.01 ? vec3(0.86, 0.14, 0.34) : mix(uSecCol, vec3(0.68, 0.88, 1.0), 0.5);
        col += riftCol * (riftLine * 0.95 + riftHalo * 0.42) * uVoidRiftAmt * (1.0 - titleGuard);
      }

      // Phúc Sinh Huyết Nguyệt (Đạo Quỷ T8–T9)
      if (uBloodMoonAmt > 0.01) {
        vec2 bmVec = (uv - vec2(0.50, 0.77)) * aspect;
        float bmD = length(bmVec);
        float moonDisk = smoothstep(0.112, 0.095, bmD);
        float moonRim  = exp(-pow((bmD - 0.108) * 32.0, 2.0));
        float skyTint  = smoothstep(0.32, 0.96, uv.y) * (1.0 - titleGuard);
        col = mix(col, col * vec3(1.18, 0.62, 0.66) + vec3(0.24, 0.02, 0.05), skyTint * 0.52 * uBloodMoonAmt);
        col = mix(col, vec3(0.52, 0.04, 0.09), moonDisk * 0.72 * uBloodMoonAmt);
        col += vec3(1.0, 0.24, 0.30) * moonRim * 1.15 * uBloodMoonAmt;
      }

      // Celestial Light Pillar shimmer (Trúc Cơ & Thiên Đạo Kim Đan)
      if (uPillarAmt > 0.01) {
        float px = abs(uv.x - 0.50);
        float beam = exp(-px * px * 110.0) * smoothstep(uBagua.y, 0.98, uv.y) * (1.0 - bodyLock * 0.72);
        float curtain = 0.65 + 0.35 * sin((uv.x - 0.50) * 65.0 + uRunTime * 3.8);
        float climb = 0.72 + 0.28 * sin(uv.y * 22.0 - uRunTime * 5.2);
        col += mix(uSecCol, uPriCol, 0.48) * beam * curtain * climb * uPillarAmt * 0.32 * (1.0 - titleGuard);
      }

      if (uChargeAmt > 0.01) {
        float edgeDark = smoothstep(0.14, 0.55, dist);
        col *= 1.0 - uChargeAmt * 0.28 * edgeDark;
        float altarGlow = exp(-length((uv - uBagua) / vec2(0.32, 0.10)) * 2.1);
        col += mix(uSecCol, uPriCol, uChargeAmt) * altarGlow * uChargeAmt * 0.36 * (1.0 - titleGuard);
      }

      if (uHuyetFlash > 0.01) {
        vec3 pulseCol = uEldritchFlash > 0.01 ? uEldritchCol : mix(uPriCol, vec3(1.0, 0.96, 0.82), 0.4);
        col += pulseCol * goldMask * uHuyetFlash * 0.58 * (1.0 - titleGuard);
      }

      if (uEldritchFlash > 0.01) {
        float edge = smoothstep(0.20, 0.70, length((vUv - vec2(0.5, 0.5)) * vec2(0.9, 1.0)));
        float crackAng = atan(uv.y - uBagua.y, uv.x - uBagua.x);
        float cracks = pow(max(0.0, abs(sin(crackAng * 7.0 + sin(dist * 28.0) * 1.4))), 16.0);
        float crackMask = smoothstep(0.45, 0.05, length((uv - uBagua) / vec2(0.42, 0.16)));
        col = mix(col, col * 0.46 + uEldritchCol * 0.38, edge * uEldritchFlash * 0.78);
        col += uEldritchCol * cracks * crackMask * uEldritchFlash * 0.95 * (1.0 - titleGuard);
      }

      vec2 baguaP = (uv - uBagua) / vec2(0.455, 0.125);
      float baguaR = length(baguaP);
      float baguaAng = atan(baguaP.y, baguaP.x);

      float track = exp(-pow((baguaR - 0.88) / 0.075, 2.0));
      float rot8 = 0.5 + 0.5 * sin(baguaAng * 8.0 - uRunTime * 1.8);
      col += mix(uSecCol, uPriCol, 0.35) * track * (0.10 + 0.18 * rot8) * (1.0 - uIsVideo * 0.55) * (1.0 - bodyLock) * (1.0 - titleGuard);

      float bWaveD = baguaR - uBaguaWaveR;
      float bWave = exp(-bWaveD * bWaveD * 44.0) * uBaguaWaveAmt * smoothstep(1.25, 0.92, baguaR);
      col += mix(uSecCol, uPriCol, 0.40) * bWave * 0.82 * (1.0 - titleGuard * 0.65);

      float baguaDisk = smoothstep(1.06, 0.50, baguaR) * smoothstep(0.16, 0.45, baguaR) * (1.0 - bodyLock) * (1.0 - titleGuard);
      if (abs(uMode - 4.0) < 0.5 || abs(uMode - 6.0) < 0.5) col += vec3(1.0, 0.34, 0.10) * baguaDisk * 0.14;
      else if (abs(uMode - 8.0) < 0.5) col += vec3(0.55, 0.88, 1.0) * baguaDisk * (0.11 + 0.04 * sin(baguaAng * 6.0 + uRunTime));
      else if (abs(uMode - 9.0) < 0.5) col = mix(col, col * 0.68 + vec3(0.26, 0.12, 0.48) * 0.22, baguaDisk * 0.75);
      else if (abs(uMode - 10.0) < 0.5) col += vec3(0.80, 0.08, 0.14) * baguaDisk * 0.15;
      else if (abs(uMode - 11.0) < 0.5) col += vec3(0.54, 0.18, 0.88) * baguaDisk * 0.14;
      else if (abs(uMode - 12.0) < 0.5) col += vec3(1.0, 0.95, 0.72) * baguaDisk * 0.13;

      col += mix(uSecCol, vec3(1.0, 0.97, 0.86), 0.32) * shockWave * 0.88;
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

    uniform float uZoom;
    uniform vec2  uShake;
    uniform vec2  uDantian;

    varying vec2  vCorner;
    varying float vAlpha;
    varying float vKind;
    varying float vShape;

    void main() {
      vec2 aspect = vec2(9.0 / 16.0, 1.0);
      float vLen = length(aVel);
      vec2 dir = vLen > 0.0001 ? aVel / vLen : vec2(0.0, 1.0);
      vec2 perp = vec2(-dir.y, dir.x);
      vec2 base = (aPos - uDantian - uShake) * uZoom + uDantian;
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
    uniform vec2  uTitleBounds;
    uniform float uAlpha;
    uniform float uScale;
    uniform float uSheen;
    uniform float uGlow;

    void main() {
      if (uAlpha <= 0.002) discard;
      float vMin = uTitleBounds.x, vMax = uTitleBounds.y;
      vec2 center = vec2(0.5, (vMin + vMax) * 0.5);
      vec2 suv = (vUv - center) / uScale + center;
      if (suv.y < vMin || suv.y > vMax || suv.x < 0.0 || suv.x > 1.0) discard;
      vec2 tuv = vec2(suv.x, (suv.y - vMin) / max(0.001, vMax - vMin));
      vec3 col = texture2D(uTitle, tuv).rgb;
      float diag = tuv.x * 1.15 - tuv.y * 0.28;
      float sheen = exp(-pow((diag - uSheen) * 7.5, 2.0));
      float lum = dot(col, vec3(0.3, 0.55, 0.15));
      col += vec3(1.0, 0.92, 0.65) * sheen * smoothstep(0.08, 0.45, lum) * 0.72;
      gl_FragColor = vec4(col * (1.0 + uGlow * 0.50) * uAlpha, 1.0);
    }
  `;

  // =========================================================================
  // 4. GPU PARTICLE ENGINE (12 Elements + Acupoints + Climax + Burst)
  // =========================================================================
  function isHybridLiteMode() {
    return Boolean(
      (typeof global.UI_V2 !== "undefined" && typeof global.UI_V2.isLiteMode === "function" && global.UI_V2.isLiteMode()) ||
      (typeof document !== "undefined" && document.body && document.body.classList.contains("hv-lite-ui"))
    );
  }

  function createParticleSystem(gl, acupoints, sceneCfg) {
    const lite = isHybridLiteMode();
    const N_ELEMENT = lite ? 64 : (sceneCfg.particleScale > 1 ? 128 : 112);
    const N_ACUSTARS = acupoints.length;
    const N_MERIDIAN = acupoints.length * 2;
    const N_BURST = lite ? 56 : 104;
    const N_TOTAL = N_ELEMENT + N_ACUSTARS + N_MERIDIAN + N_BURST;
    const FLOATS_PER_V = 11;
    const verts = new Float32Array(N_TOTAL * 6 * FLOATS_PER_V);
    const buf = gl.createBuffer();
    const CORNERS = [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];

    let seed = 20261220;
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
      const pt = acupoints[i % Math.max(1, acupoints.length)] || [0.5, 0.4, 0];
      return { sx: pt[0], syTop: pt[1], phase: rng(), speed: 0.6 + rng() * 0.5, bend: (rng() - 0.5) * 0.03 };
    });
    const burstData = Array.from({ length: N_BURST }, () => ({
      ang: rng() * Math.PI * 2, spd: 0.18 + Math.pow(rng(), 0.72) * 0.68,
      drag: 1.50 + rng() * 1.35, rise: 0.025 + rng() * 0.075,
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

    function shield(px, py, dyShift, dantianUv) {
      const dh = Math.hypot((px - 0.50) * 0.5625, py - (dantianUv.y + 0.195 + dyShift * 0.4));
      const dc = Math.hypot((px - 0.50) * 0.5625, py - (dantianUv.y + 0.080 + dyShift * 0.4));
      const sh = Math.max(0, Math.min(1, (dh - 0.075) / 0.085));
      const sc = 0.22 + 0.78 * Math.max(0, Math.min(1, (dc - 0.055) / 0.080));
      return sh * sc;
    }

    function update(tSec, runSec, climaxT, hitAge, chargeAmt, elemMode, isEldritch, dantianUv, baguaUv, dyShift, isVideo) {
      const aspectX = 9.0 / 16.0;
      const dxC = dantianUv.x, dyC = dantianUv.y;
      const bCx = baguaUv.x, bCy = baguaUv.y, bRx = 0.44, bRy = 0.122;
      const ramp = Math.min(1.0, tSec / 2.2);
      const climaxBoost = tSec >= climaxT ? Math.exp(-(tSec - climaxT) * 1.15) * 0.68 : 0.0;
      const elemEnv = (0.38 + ramp * 0.50 + climaxBoost + chargeAmt * 0.35) * (sceneCfg.particleScale || 1.0);
      const titleClip = (py) => (tSec >= climaxT - 0.1 ? Math.max(0, Math.min(1, (py - 0.24) / 0.06)) : 1.0);
      let idx = 0;

      if (elemMode === 7) {
        const nBolts = Math.floor(N_ELEMENT / 6), segs = 6, tick = Math.floor(runSec * 16.0);
        for (let b = 0; b < nBolts; b++) {
          const hb = Math.sin(b * 91.7 + tick * 37.3) * 43758.5453;
          const fb = hb - Math.floor(hb);
          const active = fb > (tSec >= climaxT && tSec < climaxT + 1.2 ? 0.18 : 0.44);
          const onRim = b < Math.floor(nBolts * 0.66);
          const baseA = (b / Math.max(1, onRim ? Math.floor(nBolts * 0.66) : (nBolts - Math.floor(nBolts * 0.66)))) * Math.PI * 2 + runSec * (onRim ? 0.55 : -1.35) + fb * 0.6;
          let x0, y0, x1, y1;
          if (onRim) {
            const r0 = 0.72 + fb * 0.25, span = 0.42 + fb * 0.34;
            x0 = bCx + Math.cos(baseA) * bRx * r0; y0 = bCy + Math.sin(baseA) * bRy * r0;
            x1 = bCx + Math.cos(baseA + span) * bRx * (r0 + 0.06); y1 = bCy + Math.sin(baseA + span) * bRy * (r0 + 0.06);
          } else {
            const rS = 0.19 + fb * 0.16, rE = 0.04;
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
            const a = active ? (0.82 * shield(mx, my, dyShift, dantianUv) * titleClip(my) * elemEnv * (0.65 + 0.35 * Math.sin(f * Math.PI))) : 0.0;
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
            const u = (e.phase + runSec * (0.28 + e.spd * 0.50)) % 1.0;
            const bA = e.ang + Math.sin(runSec * 1.4 + i) * 0.25;
            px = bCx + Math.cos(bA) * bRx * e.rad + Math.sin(runSec * 2.8 + i) * 0.015;
            py = bCy + Math.sin(bA) * bRy * e.rad + u * 0.36;
            vx = Math.cos(runSec * 2.8 + i) * 0.15; vy = 1.0;
            len = 0.0068 * e.size; wid = 0.0044 * e.size; shape = 2.0; kind = e.seed < 0.72 ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.85 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 6) {
            const u = (e.phase + runSec * (0.14 + e.spd * 0.22)) % 1.0;
            px = bCx + Math.cos(e.ang) * bRx * (0.34 + e.rad * 0.70);
            py = bCy + Math.sin(e.ang) * bRy * (0.34 + e.rad * 0.70) + u * 0.26;
            const rot = runSec * 0.9 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            const isRock = (i % 2 === 0);
            len = (isRock ? 0.0085 : 0.0062) * e.size; wid = (isRock ? 0.0064 : 0.0042) * e.size;
            shape = isRock ? 5.0 : 2.0; kind = isRock ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.84 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 8) {
            const u = (e.phase + runSec * (0.10 + e.spd * 0.16)) % 1.0;
            const bA = e.ang + runSec * (0.18 + e.seed * 0.14);
            px = bCx + Math.cos(bA) * bRx * (0.45 + e.rad * 0.62);
            py = bCy + Math.sin(bA) * bRy * (0.45 + e.rad * 0.62) + u * 0.26;
            const sp = runSec * (1.2 + e.seed) + i; vx = Math.cos(sp); vy = Math.sin(sp);
            len = 0.010 * e.size; wid = 0.010 * e.size; shape = 1.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.80 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 9) {
            const u = (e.phase + runSec * (0.36 + e.spd * 0.48)) % 1.0;
            const ang = e.ang - runSec * (1.5 + e.spd) + u * 1.2;
            const r = 0.16 + e.rad * 0.26;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r * 0.88;
            vx = Math.sin(ang); vy = -Math.cos(ang) * 0.88;
            len = 0.025 * e.size; wid = 0.0052 * e.size; shape = 4.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.74 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 12) {
            const u = (e.phase + runSec * (0.24 + e.spd * 0.34)) % 1.0;
            const r = (0.34 - u * 0.24) * (0.75 + e.rad * 0.45);
            const ang = e.ang + Math.sin(e.seed * 6.0) * 0.14;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.cos(ang); vy = -Math.sin(ang);
            const isStar = (i % 2 === 0);
            len = (isStar ? 0.012 : 0.024) * e.size; wid = (isStar ? 0.012 : 0.0022) * e.size;
            shape = isStar ? 6.0 : 4.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 2) {
            const u = (e.phase + runSec * (0.16 + e.spd * 0.22)) % 1.0;
            const bA = e.ang + runSec * 0.42;
            px = bCx + Math.cos(bA) * bRx * (0.4 + e.rad * 0.65) + Math.sin(runSec * 2.0 + i) * 0.018;
            py = bCy + Math.sin(bA) * bRy * (0.4 + e.rad * 0.65) + u * 0.32;
            const rot = runSec * 1.6 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            len = 0.010 * e.size; wid = 0.0048 * e.size; shape = 5.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.80 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 3) {
            const u = (e.phase + runSec * (0.24 + e.spd * 0.32)) % 1.0;
            const r = 0.05 + (1.0 - u) * (0.20 + e.rad * 0.20);
            const ang = e.ang + u * 2.4 + Math.sin(u * 6.28) * 0.22;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.sin(ang); vy = Math.cos(ang);
            len = 0.0074 * e.size; wid = 0.0054 * e.size; shape = 2.0; kind = 1.0;
            alpha = Math.sin(u * Math.PI) * 0.76 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 5) {
            const u = (e.phase + runSec * (0.12 + e.spd * 0.16)) % 1.0;
            px = bCx + Math.cos(e.ang) * bRx * (0.35 + e.rad * 0.68);
            py = bCy + Math.sin(e.ang) * bRy * (0.35 + e.rad * 0.68) + u * 0.22;
            const rot = runSec * 0.7 + i; vx = Math.cos(rot); vy = Math.sin(rot);
            len = 0.0072 * e.size; wid = 0.0060 * e.size; shape = 5.0; kind = e.seed < 0.65 ? 1.0 : 0.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 1) {
            const u = (e.phase + runSec * (0.26 + e.spd * 0.35)) % 1.0;
            const r = 0.08 + (1.0 - u) * (0.16 + e.rad * 0.20);
            const ang = e.ang + runSec * 0.55;
            px = dxC + (Math.cos(ang) * r) / aspectX; py = dyC + Math.sin(ang) * r;
            vx = -Math.cos(ang); vy = -Math.sin(ang);
            const gl = (i % 3 === 0);
            len = (gl ? 0.011 : 0.022) * e.size; wid = (gl ? 0.011 : 0.0022) * e.size;
            shape = gl ? 6.0 : 4.0; kind = 0.0;
            alpha = Math.sin(u * Math.PI) * 0.78 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 10) {
            const u = (e.phase + runSec * (0.22 + e.spd * 0.30)) % 1.0;
            const bA = e.ang - runSec * 0.65;
            px = bCx + Math.cos(bA) * bRx * (0.32 + e.rad * 0.68);
            py = bCy + Math.sin(bA) * bRy * (0.32 + e.rad * 0.68) + u * 0.30;
            vx = -Math.sin(bA); vy = 0.85;
            len = 0.011 * e.size; wid = 0.0068 * e.size; shape = 2.0; kind = (i % 4 === 0) ? 0.0 : 1.0;
            alpha = Math.sin(u * Math.PI) * 0.82 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          } else if (elemMode === 11) {
            if (i < 28) {
              const ang = e.ang + runSec * (0.45 + e.seed * 0.35);
              const rx = 0.24 + e.rad * 0.18, ry = 0.16 + e.rad * 0.12;
              px = dxC + (Math.cos(ang) * rx) / aspectX;
              py = dyC + Math.sin(ang) * ry + Math.sin(runSec * 2.2 + i) * 0.02;
              len = 0.0125 * e.size; wid = 0.0095 * e.size; shape = 2.0; kind = (i % 2 === 0) ? 1.0 : 0.0;
              alpha = (0.55 + 0.35 * Math.sin(runSec * 3.5 + i)) * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
            } else {
              const u = (e.phase + runSec * (0.18 + e.spd * 0.24)) % 1.0;
              px = bCx + Math.cos(e.ang) * bRx * e.rad; py = bCy + Math.sin(e.ang) * bRy * e.rad + u * 0.30;
              vx = Math.sin(runSec * 2.0 + i) * 0.2; vy = 1.0;
              len = 0.008 * e.size; wid = 0.005 * e.size; shape = 2.0; kind = 1.0;
              alpha = Math.sin(u * Math.PI) * 0.58 * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
            }
          } else {
            const u = (e.phase + runSec * (0.14 + e.spd * 0.20)) % 1.0;
            const bA = e.ang + runSec * 0.24;
            px = bCx + Math.cos(bA) * bRx * (0.35 + e.rad * 0.70);
            py = bCy + Math.sin(bA) * bRy * (0.35 + e.rad * 0.70) + u * (sceneCfg.pillar ? 0.42 : 0.28);
            len = 0.0066 * e.size; wid = 0.0066 * e.size;
            shape = (i % 4 === 0) ? 6.0 : 2.0; kind = (i % 2 === 0) ? 0.0 : 1.0;
            alpha = Math.sin(u * Math.PI) * (isVideo ? 0.28 : 0.62) * shield(px, py, dyShift, dantianUv) * titleClip(py) * elemEnv;
          }
          writeQuad(idx++, px, py, vx, vy, len, wid, alpha, kind, shape);
        }
      }

      const starKind = isEldritch ? 1.0 : 0.0;
      for (let i = 0; i < N_ACUSTARS; i++) {
        const pt = acupoints[i];
        const td = pt[2] * 0.11;
        let a = 0.0, r = 0.012;
        if (hitAge >= td && hitAge < td + 1.05) {
          const lt = (hitAge - td) / 1.05;
          const env = Math.pow(Math.sin(lt * Math.PI), 0.72);
          a = env * (isEldritch ? 1.42 : 1.25); r = 0.014 + env * 0.025;
        } else if (tSec >= climaxT && tSec < climaxT + 1.0) {
          a = Math.sin((tSec - climaxT) * Math.PI) * 0.52;
        }
        writeQuad(idx++, pt[0], (1.0 - pt[1]) + dyShift, 0.0, 1.0, r, r, a, starKind, 6.0);
      }

      const hMer = (hitAge >= 0 && hitAge < 1.6)
        ? Math.sin(Math.min(1, hitAge / 1.6) * Math.PI) * 1.15
        : (chargeAmt > 0.05 ? chargeAmt * 0.78 : (isVideo ? 0.0 : 0.40));
      for (let i = 0; i < N_MERIDIAN; i++) {
        const m = merData[i];
        if (hMer < 0.01) { writeQuad(idx++, 0,0,0,1,0,0,0,0,0); continue; }
        const u = (m.phase + runSec * m.speed * (1.0 + chargeAmt * 0.8)) % 1.0;
        const ez = u * u * (2.0 - u);
        const sy = (1.0 - m.syTop) + dyShift;
        const vx0 = dxC - m.sx, vy0 = dyC - sy;
        const arch = Math.sin(ez * Math.PI) * m.bend;
        writeQuad(idx++, m.sx + vx0 * ez - vy0 * arch, sy + vy0 * ez + vx0 * arch, vx0 * aspectX, vy0, 0.016, 0.0022, Math.sin(u * Math.PI) * hMer, starKind, 0.0);
      }

      const dtB = tSec - climaxT;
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
          const vScale = (elemMode === 0 && isVideo) ? 0.35 : 0.90;
          const a = Math.pow(lf, 1.35) * vScale * shield(px, py, dyShift, dantianUv) * titleClip(py);
          writeQuad(idx++, px, py, Math.cos(ang) * cs, Math.sin(ang) * cs + b.rise, (0.006 + cs * 0.072) * b.size, 0.0019 * b.size * (0.5 + lf * 0.5), a, b.kind, 0.0);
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
  // 5. 2D CANVAS HELPERS (Dragon Bolts & Dynamic Metallic Title Plaque)
  // =========================================================================
  function drawLightningBolt2D(ctx, x0, y0, x1, y1, color, glowCol, width, seedVal) {
    const segs = 9;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const h = Math.sin(seedVal * 17.3 + i * 31.7) * 43758.5453;
      const jitter = ((h - Math.floor(h)) - 0.5) * 2.0 * (1.0 - Math.abs(f - 0.5) * 1.4);
      ctx.lineTo(x0 + (x1 - x0) * f + jitter * width * 8.5, y0 + (y1 - y0) * f);
    }
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = width * 2.6;
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = width * 5.0;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowBlur = width * 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawDynamicTitlePlaque(ctx, w, h, d, gradeCfg, runTime) {
    if (d <= 0) return;
    const alpha = Math.min(1, d / 0.35);
    const scale = 1.0 + 0.09 * Math.exp(-d * 6.5);
    const superTitle = (gradeCfg && gradeCfg.superTitle) || "ĐỘT PHÁ THÀNH CÔNG";
    const mainTitle  = (gradeCfg && gradeCfg.title) || "Kim Đan";
    const subTitle   = (gradeCfg && gradeCfg.subtitle) || "Đan thành quy vị.";
    const pal        = (gradeCfg && gradeCfg.titleColors) || ["#fff7d1", "#f6cf6b", "#b8791a"];
    const glowCol    = (gradeCfg && gradeCfg.titleGlow) || "rgba(250, 204, 21, 0.72)";
    const isGlitch   = Boolean(gradeCfg && gradeCfg.glitchMode);

    // Full-width bottom dark scrim so title stays razor-sharp over bright Bagua/video clips
    ctx.save();
    ctx.globalAlpha = alpha;
    const scrimTop = h * 0.68;
    const scrimGrad = ctx.createLinearGradient(0, scrimTop, 0, h);
    scrimGrad.addColorStop(0.0, "rgba(4, 7, 14, 0)");
    scrimGrad.addColorStop(0.38, "rgba(4, 7, 14, 0.74)");
    scrimGrad.addColorStop(0.76, "rgba(4, 7, 14, 0.91)");
    scrimGrad.addColorStop(1.0, "rgba(4, 7, 14, 0.97)");
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, scrimTop, w, h - scrimTop);

    const SERIF_FONT = '"Noto Serif", Georgia, "Times New Roman", serif';
    const cx = w * 0.5;

    // Pre-compute fitted sizes for 3 lines so narrow 9/16 landscape frames (~202px) never overlap
    const superLine = `✦  ${superTitle}  ✦`;
    let fs1 = Math.max(9, Math.round(w * 0.036));
    ctx.font = `700 ${fs1}px ${SERIF_FONT}`;
    while (ctx.measureText(superLine).width > w * 0.90 && fs1 > 8) {
      fs1 -= 1;
      ctx.font = `700 ${fs1}px ${SERIF_FONT}`;
    }

    let fs2 = Math.max(15, Math.round(w * (mainTitle.length > 12 ? 0.072 : 0.095)));
    ctx.font = `800 ${fs2}px ${SERIF_FONT}`;
    while (ctx.measureText(mainTitle).width > w * 0.88 && fs2 > 12) {
      fs2 -= 1;
      ctx.font = `800 ${fs2}px ${SERIF_FONT}`;
    }

    let fs3 = Math.max(9, Math.round(w * 0.033));
    const subLine = `✦  ${subTitle}  ✦`;
    ctx.font = `italic 600 ${fs3}px ${SERIF_FONT}`;
    while (ctx.measureText(subLine).width > w * 0.90 && fs3 > 8) {
      fs3 -= 1;
      ctx.font = `italic 600 ${fs3}px ${SERIF_FONT}`;
    }
    const subLines = [];
    if (ctx.measureText(subLine).width > w * 0.90) {
      const words = subLine.split(/\s+/);
      let cur = "";
      for (let wi = 0; wi < words.length; wi++) {
        const next = cur ? `${cur} ${words[wi]}` : words[wi];
        if (cur && ctx.measureText(next).width > w * 0.90) {
          subLines.push(cur);
          cur = words[wi];
        } else {
          cur = next;
        }
      }
      if (cur) subLines.push(cur);
    } else {
      subLines.push(subLine);
    }

    const lineGap = Math.max(fs2 * 0.95, h * 0.056);
    const subBlockExtra = Math.max(0, subLines.length - 1) * (fs3 * 1.25);
    const bottomSafe = Math.max(h * 0.12, 46);
    const baseY = Math.min(h * 0.848, h - bottomSafe - lineGap - fs3 - subBlockExtra);
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Line 1: Super title flanked by subtle ornaments
    ctx.font = `700 ${fs1}px ${SERIF_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, w * 0.005);
    ctx.strokeStyle = "rgba(4, 7, 14, 0.88)";
    ctx.shadowColor = glowCol;
    ctx.shadowBlur = 10;
    ctx.strokeText(superLine, 0, -lineGap);
    ctx.fillStyle = pal[1];
    ctx.fillText(superLine, 0, -lineGap);

    // Line 2: Main metallic title
    ctx.font = `800 ${fs2}px ${SERIF_FONT}`;

    // Mê Võng phase-split ghost letters behind main title
    if (isGlitch) {
      const jit = Math.sin(runTime * 14.0) * w * 0.008;
      ctx.save();
      ctx.shadowBlur = 8;
      ctx.fillStyle = "rgba(34, 211, 238, 0.62)";
      ctx.shadowColor = "#22d3ee";
      ctx.fillText(mainTitle, -w * 0.011 + jit, 0);
      ctx.fillStyle = "rgba(244, 63, 94, 0.62)";
      ctx.shadowColor = "#f43f5e";
      ctx.fillText(mainTitle, w * 0.011 - jit, 0);
      ctx.restore();
    }

    const sheenPos = -0.5 + ((d * 0.48) % 2.2);
    const grad = ctx.createLinearGradient(-w * 0.35, -fs2 * 0.6, w * 0.35, fs2 * 0.6);
    grad.addColorStop(0.0, pal[2]);
    grad.addColorStop(Math.max(0.02, Math.min(0.95, sheenPos - 0.14)), pal[1]);
    grad.addColorStop(Math.max(0.04, Math.min(0.97, sheenPos)), pal[0]);
    grad.addColorStop(Math.max(0.06, Math.min(0.99, sheenPos + 0.14)), pal[1]);
    grad.addColorStop(1.0, pal[2]);

    ctx.shadowColor = glowCol;
    ctx.shadowBlur = 18 + Math.exp(-d * 2.5) * 18;
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.strokeStyle = "rgba(18, 12, 4, 0.78)";
    ctx.strokeText(mainTitle, 0, 0);
    ctx.fillStyle = grad;
    ctx.fillText(mainTitle, 0, 0);

    // Line 3: Subtitle italic (auto-fit / wrapped + dark stroke for high contrast)
    ctx.font = `italic 600 ${fs3}px ${SERIF_FONT}`;
    ctx.lineWidth = Math.max(2, w * 0.0045);
    ctx.strokeStyle = "rgba(4, 7, 14, 0.90)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = pal[0];
    for (let li = 0; li < subLines.length; li++) {
      const ly = lineGap + li * (fs3 * 1.25);
      ctx.strokeText(subLines[li], 0, ly);
      ctx.fillText(subLines[li], 0, ly);
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. UNIFIED PLAYBACK CONTROLLER (Tap-Timing, Hold-Release & Multi-Parry)
  // =========================================================================
  let activeHandle = null;

  function play(sceneId, opts) {
    const sceneCfg = SCENES[sceneId];
    if (!sceneCfg) {
      if (opts && typeof opts.onDone === "function") opts.onDone();
      return null;
    }
    if (activeHandle) activeHandle.close();

    const cfg = Object.assign({
      elementId: null,
      rootName: "",
      danGrade: "default",
      ghostTaint: 0,
      mutTaint: 0,
      tribulationCount: 0,
      tribulationDmg: 0,
      videoUrl: sceneCfg.videoUrl,
      fallbackArtUrl: sceneCfg.fallbackArtUrl,
      fallbackTitleUrl: sceneCfg.fallbackTitleUrl,
      cleanWatermark: true,
      forceFallback: false,
      audioEnabled: null,
      previewOnly: false,
      rewardMaxBonus: sceneCfg.defaultRewardMaxBonus || 5,
      rewardCoreBonus: sceneCfg.defaultRewardCoreBonus || 0,
      rewardPerfectCoreBonus: sceneCfg.defaultPerfectCoreBonus || 0,
      rewardHealPct: sceneCfg.defaultHealPct || 0,
      rewardPerfectHealPct: sceneCfg.defaultPerfectHealPct || 0,
      onMinigameResult: null,
      onThongHuyet: null,
      onDone: null
    }, opts || {});

    const gradeId = String(cfg.danGrade || "default");
    const gradeCfg = (sceneCfg.gradeStyles && (sceneCfg.gradeStyles[gradeId] || sceneCfg.gradeStyles["default"])) || null;

    const baseElem = resolveElement(cfg.elementId, cfg.rootName);
    // Blend element colors with grade signature colors if specified (e.g. Quỷ Dị crimson, Mê Võng cyan/rose)
    const elem = gradeCfg && gradeCfg.overrideColors
      ? Object.assign({}, baseElem, {
          sec: gradeCfg.sec || baseElem.sec,
          pri: gradeCfg.pri || baseElem.pri,
          tintAmt: gradeCfg.tintAmt != null ? gradeCfg.tintAmt : baseElem.tintAmt,
          warmShift: gradeCfg.warmShift != null ? gradeCfg.warmShift : baseElem.warmShift
        })
      : baseElem;

    const eldritchState = resolveEldritchState(baseElem, cfg, sceneCfg, gradeCfg);
    const mgCfg = Object.assign({}, sceneCfg.minigame || { type: "tap-timing" }, (gradeCfg && gradeCfg.minigameOverrides) || {});
    const isHoldGame  = mgCfg.type === "hold-release";
    const isParryGame = mgCfg.type === "multi-parry";
    const videoDur = Number(sceneCfg.videoDur) || 10.0;
    const climaxT = Number(sceneCfg.climaxT) || 6.65;
    const skipAllowT = Number(sceneCfg.skipAllowT) || 8.20;
    const videoTimeoutMs = Number(sceneCfg.videoTimeoutMs) || 1500;
    const acupoints = sceneCfg.acupoints || [];
    const titleBounds = sceneCfg.titleBounds || [0.058, 0.262];
    const bellHz = (gradeCfg && gradeCfg.bellBaseHz) || sceneCfg.bellBaseHz || 110.0;
    const gradeSpecial = gradeCfg ? (gradeCfg.eclipseMode ? "eclipse" : (gradeCfg.glitchMode ? "glitch" : (gradeCfg.dragonBolts ? "thien-dao" : null))) : null;

    let audioEnabled = cfg.audioEnabled !== null ? Boolean(cfg.audioEnabled) : isGlobalAudioEnabled();
    const sound = new HybridSoundEngine(bellHz);
    sound.sfxEnabled = audioEnabled;
    notifyCutsceneAudio(true);

    // Viewport-pinned responsive UI (safe for both Portrait & Landscape)
    const root = document.createElement("div");
    root.style.cssText = "position:fixed;inset:0;z-index:99999;background:#040810;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;";
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;width:min(100vw,calc(100dvh * 9 / 16));height:min(100dvh,calc(100vw * 16 / 9));max-width:100vw;max-height:100dvh;background:#060f18;overflow:hidden;cursor:pointer;";
    const glCanvas = document.createElement("canvas");
    const ovCanvas = document.createElement("canvas");
    glCanvas.style.cssText = ovCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
    ovCanvas.style.pointerEvents = "none";

    const toastBorder = (eldritchState.kind === "o-nhiem" || eldritchState.kind === "taint-mut" || eldritchState.kind === "quy-di-dan")
      ? "rgba(239,68,68,0.84)"
      : (eldritchState.kind === "me-vong" ? "rgba(34,211,238,0.86)" : (eldritchState.kind ? "rgba(192,132,252,0.84)" : "rgba(246,207,107,0.74)"));

    const safeMaxW = "min(calc(100vw - max(24px, env(safe-area-inset-left) + env(safe-area-inset-right))), 420px)";
    const DOM_FONT = '"Be Vietnam Pro", system-ui, sans-serif';
    const toastTopCss = cfg.previewOnly
      ? "calc(max(10px,env(safe-area-inset-top)) + 44px)"
      : "max(12px,env(safe-area-inset-top))";
    const toast = document.createElement("div");
    toast.style.cssText = `position:fixed;top:${toastTopCss};left:50%;transform:translateX(-50%) scale(0.95);box-sizing:border-box;width:max-content;max-width:${safeMaxW};padding:6px 14px;border-radius:999px;background:rgba(14,16,26,0.92);border:1px solid ${toastBorder};color:#fff4c8;font:700 clamp(10.5px,2.8vmin,12.5px)/1.3 ${DOM_FONT};text-align:center;white-space:normal;opacity:0;transition:opacity .22s,transform .22s;pointer-events:none;z-index:20;`;

    const hint = document.createElement("div");
    hint.style.cssText = `position:fixed;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:${safeMaxW};padding:6px 14px;border-radius:14px;background:rgba(6,13,24,0.86);border:1px solid rgba(87,214,255,0.55);color:#e6f7ff;font:600 clamp(10.5px,2.7vmin,12px)/1.35 ${DOM_FONT};text-align:center;white-space:normal;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20;`;
    hint.textContent = mgCfg.hintText || "✦ Chạm đúng nhịp vòng thu vào Đan Điền ✦";

    const contHint = document.createElement("div");
    contHint.style.cssText = `position:fixed;box-sizing:border-box;width:max-content;max-width:${safeMaxW};padding:5px 12px;border-radius:999px;background:rgba(6,12,22,0.82);border:1px solid rgba(246,207,107,0.38);color:rgba(246,207,107,0.92);font:600 11px/1.25 ${DOM_FONT};letter-spacing:0.4px;text-align:center;white-space:normal;opacity:0;transition:opacity .4s;pointer-events:none;z-index:20;`;
    contHint.textContent = "Chạm màn hình để tiếp tục";

    let closeBtn = null;
    if (cfg.previewOnly) {
      closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "✕ Đóng";
      closeBtn.title = "Đóng chế độ xem trước (ESC)";
      closeBtn.style.cssText = "position:fixed;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));z-index:35;padding:6px 12px;border-radius:999px;background:rgba(12,15,24,0.88);border:1px solid rgba(246,207,107,0.55);color:#fef3c7;font:700 11.5px/1.1 system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(6px);";
      closeBtn.addEventListener("pointerdown", (ev) => {
        ev.stopPropagation();
      });
      closeBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        destroy(true);
      });
    }

    wrap.append(glCanvas, ovCanvas);
    root.append(wrap, toast, hint, contHint);
    if (closeBtn) root.appendChild(closeBtn);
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

    const uH = U(progHybrid, ["uTex","uIsVideo","uArtBottom","uCleanWm","uRunTime","uZoom","uShake","uDantian","uBagua","uShockR","uShockAmt","uBaguaWaveR","uBaguaWaveAmt","uPillarAmt","uChargeAmt","uHuyetFlash","uEldritchFlash","uEldritchCol","uEclipseAmt","uGlitchAmt","uVoidRiftAmt","uBloodMoonAmt","uSecCol","uPriCol","uTintAmt","uWarmShift","uMode","uTitleSafe"]);
    const uP = U(progPart, ["uZoom","uShake","uDantian","uSecCol","uPriCol"]);
    const uT = U(progTitle, ["uTitle","uTitleBounds","uAlpha","uScale","uSheen","uGlow"]);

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

    function uploadProceduralBackdrop() {
      if (!alive || typeof sceneCfg.buildProceduralArt !== "function") return;
      const artCv = document.createElement("canvas");
      artCv.width = 720;
      artCv.height = 1280;
      const actx = artCv.getContext("2d");
      if (!actx) return;
      const uploadCanvas = (figImgEl) => {
        if (!alive) return;
        actx.clearRect(0, 0, 720, 1280);
        sceneCfg.buildProceduralArt(actx, 720, 1280, {
          sceneCfg,
          gradeCfg,
          gradeId,
          elem,
          eldritchState,
          figImg: figImgEl || null
        });
        gl.bindTexture(gl.TEXTURE_2D, texArt);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artCv);
      };
      uploadCanvas(null);
      const fig = new Image();
      fig.crossOrigin = "anonymous";
      fig.onload = () => uploadCanvas(fig);
      fig.src = "assets/nguoi-thien.webp?v=1.8.15";
    }

    if (cfg.fallbackArtUrl) {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        if (!alive) return;
        gl.bindTexture(gl.TEXTURE_2D, texArt);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      };
      im.onerror = () => uploadProceduralBackdrop();
      im.src = cfg.fallbackArtUrl;
    } else if (typeof sceneCfg.buildProceduralArt === "function") {
      uploadProceduralBackdrop();
    }

    if (cfg.fallbackTitleUrl) {
      const imT = new Image();
      imT.crossOrigin = "anonymous";
      imT.onload = () => {
        if (!alive) return;
        gl.bindTexture(gl.TEXTURE_2D, texTitle);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imT);
      };
      imT.src = cfg.fallbackTitleUrl;
    }

    // Video loader with 1.5s timeout -> seamless fallback to HD art (no fallback flash while buffering)
    const pendingVideo = Boolean(cfg.videoUrl && !cfg.forceFallback);
    let useVideo = false;
    let fallbackLocked = !pendingVideo;
    const video = document.createElement("video");
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    if (cfg.videoUrl && !String(cfg.videoUrl).startsWith("blob:")) {
      video.crossOrigin = "anonymous";
    }
    video.preload = "auto";
    video.muted = !audioEnabled;

    let loadTimer = 0;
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

    if (cfg.videoUrl && !cfg.forceFallback) {
      video.addEventListener("loadeddata", onVideoLoaded);
      video.addEventListener("error", onVideoError);
      video.src = cfg.videoUrl;
      loadTimer = setTimeout(() => {
        if (!useVideo) {
          fallbackLocked = true;
          try { video.pause(); } catch (_) {}
        }
      }, videoTimeoutMs);
    } else {
      fallbackLocked = true;
    }

    const parts = createParticleSystem(gl, acupoints, sceneCfg);

    // Multi-parry wave state (for Kim Đan — Hộ Đan Độ Kiếp)
    const parryWaveTimes = Array.isArray(mgCfg.waves) ? mgCfg.waves : [2.10, 3.45, 4.80];
    const parryApproach  = Number(mgCfg.approachDur) || 1.15;
    const parryWindow    = Number(mgCfg.parryWindow) || 0.32;
    const parryMinHits   = Math.max(1, Number(mgCfg.minHits) || 2);
    const parryStates    = parryWaveTimes.map((at, i) => ({
      idx: i,
      at,
      status: "pending", // pending | hit | miss
      resolvedAt: -10
    }));
    let parryShieldFlash = 0;
    let parryBoltFlash   = 0;

    let alive = true, rafId = 0, t = 0, runTime = 0, climaxDone = false;
    let mgDone = false, mgOk = false, mgHitTime = -10, hitFlash = 0, eldritchFlash = 0;
    let holding = false, holdPressure = 0, toastTimer = null;

    const onSoundChange = (ev) => {
      audioEnabled = Boolean(ev.detail && ev.detail.enabled);
      sound.sfxEnabled = audioEnabled;
      video.muted = !audioEnabled;
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape" && (cfg.previewOnly || t >= skipAllowT)) {
        ev.preventDefault();
        destroy(true);
      }
    };
    global.addEventListener(SOUND_CHANGE_EVENT, onSoundChange);
    global.addEventListener("keydown", onKeyDown);

    function resize() {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, isHybridLiteMode() ? 1.25 : 2);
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

    function showToast(html, durMs) {
      toast.innerHTML = html;
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) scale(1)";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.opacity = "0"; }, durMs || 2500);
    }

    function finalizeMinigame(ok, reason, extra) {
      if (mgDone) return;
      mgDone = true;
      holding = false;
      sound.updateChargeHum(0, false);
      mgOk = Boolean(ok);
      const ex = extra || {};

      if (mgOk) {
        mgHitTime = runTime;
        hitFlash = 1.0;
        if (eldritchState.kind) eldritchFlash = 1.0;
        sound.playMinigameSuccess(isHoldGame || isParryGame, eldritchState.kind);

        if (isParryGame) {
          const isPerfect = Boolean(ex.perfect);
          const hasTrib = Number(cfg.tribulationDmg) > 0;
          const healPct = Math.round((isPerfect ? (cfg.rewardPerfectHealPct || 0.55) : (cfg.rewardHealPct || 0.40)) * 100);
          const coreGain = isPerfect ? (cfg.rewardPerfectCoreBonus || 8) : (cfg.rewardCoreBonus || 5);
          const secondReward = hasTrib ? `Hồi ${healPct}% Máu Kiếp` : `+${coreGain} Đạo Tâm`;
          const bonusTxt = `+${cfg.rewardMaxBonus} Max Chân Khí • ${secondReward}`;
          const perfTxt = mgCfg.perfectLabel || `VIÊN MÃN HỘ ĐAN (${parryStates.length}/${parryStates.length})`;
          const passTxt = mgCfg.passLabel ? `${mgCfg.passLabel} (${ex.hits || parryMinHits}/${parryStates.length})` : `HỘ ĐAN THÀNH CÔNG (${ex.hits || parryMinHits}/${parryStates.length})`;
          const prefix = isPerfect ? perfTxt : passTxt;
          const accentColor = gradeCfg && gradeCfg.glitchMode ? "#22d3ee" : ((gradeCfg && gradeCfg.eclipseMode) || sceneCfg.isDaoQuyScene ? "#fca5a5" : "#fde047");
          const rewardDisplay = cfg.previewOnly ? "CHẾ ĐỘ XEM TRƯỚC" : bonusTxt;
          showToast(`✦ ${prefix} • <b style="color:${accentColor}">${rewardDisplay}</b> ✦`, 2900);
        } else {
          const rewardParts = [`+${cfg.rewardMaxBonus} Max Chân Khí`];
          if (cfg.rewardCoreBonus > 0) rewardParts.push(`+${cfg.rewardCoreBonus} Đạo Tâm`);
          const bonusTxt = cfg.previewOnly ? "CHẾ ĐỘ XEM TRƯỚC" : rewardParts.join(" • ");
          if (isHoldGame) {
            if (mgCfg.passLabel) {
              const colHex = sceneCfg.isDaoQuyScene ? "#fca5a5" : "#fef08a";
              showToast(`✦ ${mgCfg.passLabel} • <b style="color:${colHex}">${bonusTxt}</b> ✦`, 2800);
            } else if (eldritchState.kind === "o-nhiem" || eldritchState.kind === "taint-mut") {
              showToast(`✦ ĐẠO ĐÀI DỊ BIẾN (Ô NHIỄM) • <b style="color:#fca5a5">${bonusTxt}</b> ✦`);
            } else if (eldritchState.kind) {
              showToast(`✦ ĐẠO ĐÀI DỊ BIẾN (QUỶ KHÍ) • <b style="color:#d8b4fe">${bonusTxt}</b> ✦`);
            } else {
              showToast(`✦ NGƯNG DỊCH ĐÚC ĐÀI • <b style="color:#5eead4">${bonusTxt}</b> ✦`);
            }
          } else {
            if (eldritchState.kind === "quy-di") {
              showToast(`✦ THÔNG HUYỆT QUỶ DỊ • <b style="color:#d8b4fe">${bonusTxt}</b> ✦`);
            } else if (eldritchState.kind === "o-nhiem") {
              showToast(`✦ THÔNG HUYỆT Ô NHIỄM • <b style="color:#fca5a5">${bonusTxt}</b> ✦`);
            } else {
              showToast(`✦ THÔNG HUYỆT NHẬP ĐẠO • <b style="color:#57d6ff">${bonusTxt}</b> ✦`);
            }
          }
        }
      } else {
        hitFlash = 0.25;
        sound.playMinigameFail(reason === "overpressure" || isParryGame);
        if (isParryGame) {
          const failPrefix = mgCfg.failToastPrefix || "Hộ Đan chưa vững";
          const failSuffix = mgCfg.failToastSuffix || "Lôi kiếp xung kích";
          showToast(`${failPrefix} (${ex.hits || 0}/${parryStates.length}) • ${failSuffix}`);
        } else if (reason === "overpressure") {
          showToast(mgCfg.overpressureToast || "Xung Khí quá áp • Đạo Đài nứt vỡ!");
        } else if (isHoldGame) {
          showToast(mgCfg.underchargeToast || "Khí chưa ngưng tụ đủ • Chưa thành ấn Đạo Đài");
        } else {
          showToast(mgCfg.missToast || "Lệch nhịp Đan Điền");
        }
      }

      const payload = Object.assign({
        sceneId,
        danGrade: gradeId,
        elementId: baseElem.id,
        elementName: baseElem.name,
        eldritch: eldritchState.kind,
        eldritchSource: eldritchState.source,
        reason: reason || (mgOk ? "perfect" : "miss")
      }, ex);
      if (typeof cfg.onMinigameResult === "function") cfg.onMinigameResult(mgOk, payload);
      if (typeof cfg.onThongHuyet === "function") cfg.onThongHuyet(mgOk, payload);
    }

    function checkParryCompletion() {
      if (!isParryGame || mgDone) return;
      const allDone = parryStates.every((w) => w.status !== "pending");
      if (!allDone) return;
      const hits = parryStates.filter((w) => w.status === "hit").length;
      const perfect = hits === parryStates.length;
      const ok = hits >= parryMinHits;
      finalizeMinigame(ok, perfect ? "perfect" : (ok ? "pass" : "miss"), { hits, total: parryStates.length, perfect });
    }

    function destroy(invokeDone) {
      if (!alive) return;
      alive = false;
      clearTimeout(loadTimer);
      clearTimeout(toastTimer);
      cancelAnimationFrame(rafId);
      global.removeEventListener("resize", resize);
      global.removeEventListener(SOUND_CHANGE_EVENT, onSoundChange);
      global.removeEventListener("keydown", onKeyDown);
      global.removeEventListener("pointerup", onPointerUp);
      global.removeEventListener("pointercancel", onPointerUp);
      video.removeEventListener("loadeddata", onVideoLoaded);
      video.removeEventListener("error", onVideoError);
      try { video.pause(); video.removeAttribute("src"); video.load(); } catch (_) {}
      sound.updateFallbackBed(0, climaxT, false, false);
      sound.updateChargeHum(0, false);
      sound.dispose();
      root.remove();
      if (activeHandle && activeHandle._root === root) activeHandle = null;
      notifyCutsceneAudio(false);
      if (invokeDone && typeof cfg.onDone === "function") cfg.onDone();
    }

    function onPointerDown() {
      sound.ensure();
      if (useVideo && audioEnabled && video.muted) {
        video.muted = false;
        video.play().catch(() => {});
      }
      if (!mgDone && t >= mgCfg.start && t <= mgCfg.end) {
        if (isParryGame) {
          // Find nearest pending wave currently approaching
          const target = parryStates.find((w) => w.status === "pending" && t >= w.at - parryApproach * 0.92);
          if (!target) return;
          const diff = Math.abs(t - target.at);
          if (diff <= parryWindow) {
            target.status = "hit";
            target.resolvedAt = runTime;
            parryShieldFlash = 1.0;
            parryBoltFlash = 0.85;
            hitFlash = 0.72;
            const hitCount = parryStates.filter((w) => w.status === "hit").length;
            sound.playParryHit(hitCount, Boolean(gradeCfg && gradeCfg.glitchMode), Boolean(gradeCfg && gradeCfg.eclipseMode));
            if (hitCount < parryStates.length) {
              const hitPrefix = mgCfg.hitToastPrefix || "⚡ Hộ Đan chắn lôi";
              showToast(`${hitPrefix} ${hitCount}/${parryStates.length}`, 850);
            }
          } else {
            target.status = "miss";
            target.resolvedAt = runTime;
            parryBoltFlash = 1.0;
            sound.playParryMiss();
            showToast(mgCfg.missWaveToast || "Lệch nhịp chắn lôi!", 750);
          }
          checkParryCompletion();
        } else if (isHoldGame) {
          holding = true;
        } else {
          const ok = (t >= mgCfg.sweetMin && t <= mgCfg.sweetMax);
          finalizeMinigame(ok, ok ? "perfect" : "miss");
        }
      } else if (t >= skipAllowT) {
        destroy(true);
      }
    }

    function onPointerUp() {
      if (!alive || !holding || !isHoldGame || mgDone) return;
      holding = false;
      sound.updateChargeHum(0, false);
      const sMin = Number(mgCfg.pressureSweetMin) || 0.75;
      const sMax = Number(mgCfg.pressureSweetMax) || 0.92;
      if (holdPressure >= sMin && holdPressure <= sMax) {
        finalizeMinigame(true, "perfect");
      } else if (holdPressure > sMax) {
        finalizeMinigame(false, "overpressure");
      } else {
        finalizeMinigame(false, "underpressure");
      }
    }

    root.addEventListener("pointerdown", onPointerDown);
    global.addEventListener("pointerup", onPointerUp);
    global.addEventListener("pointercancel", onPointerUp);

    const bindQuad = (p) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      const a0 = gl.getAttribLocation(p, "aPos");
      const a1 = gl.getAttribLocation(p, "aUv");
      gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 2, gl.FLOAT, false, 16, 8);
    };
    const clamp01 = (v) => (v < 0 ? 0 : (v > 1 ? 1 : v));
    const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    let lastTs = performance.now();

    function drawOverlay2D(dantianUv, baguaUv) {
      const w = ovCanvas.width, h = ovCanvas.height;
      ovCtx.clearRect(0, 0, w, h);

      const cxCore = w * dantianUv.x;
      const cyCore = h * (1.0 - dantianUv.y);
      const vortexX = w * (sceneCfg.vortex ? sceneCfg.vortex.x : 0.50);
      const vortexY = h * (1.0 - (sceneCfg.vortex ? sceneCfg.vortex.y : 0.91));

      // 1. Climax Dragon Bolts (Thiên Đạo Kim Đan) & Parry Bolts
      if (gradeCfg && gradeCfg.dragonBolts && t >= climaxT && t < climaxT + 1.25) {
        const bEnv = Math.sin(Math.min(1, (t - climaxT) / 1.25) * Math.PI);
        const tick = Math.floor(runTime * 18);
        ovCtx.save();
        ovCtx.globalAlpha = bEnv * 0.92;
        [-0.14, 0, 0.14].forEach((ox, k) => {
          drawLightningBolt2D(
            ovCtx,
            vortexX + w * ox,
            vortexY,
            cxCore + w * ox * 0.25,
            cyCore,
            "#fffbeb",
            "#facc15",
            Math.max(2.2, w * (k === 1 ? 0.0068 : 0.0046)),
            tick + k * 7
          );
        });
        ovCtx.restore();
      }

      if (isParryGame && parryBoltFlash > 0.02) {
        const boltCol = gradeCfg && gradeCfg.glitchMode ? "#22d3ee" : (gradeCfg && gradeCfg.eclipseMode ? "#fb7185" : "#fef08a");
        const boltGlow = gradeCfg && gradeCfg.glitchMode ? "#f43f5e" : (gradeCfg && gradeCfg.eclipseMode ? "#be123c" : "#f59e0b");
        ovCtx.save();
        ovCtx.globalAlpha = parryBoltFlash;
        drawLightningBolt2D(ovCtx, vortexX, vortexY, cxCore, cyCore, boltCol, boltGlow, Math.max(2.2, w * 0.0055), Math.floor(runTime * 24));
        ovCtx.restore();
      }

      // Shield dome flash on successful parry
      if (isParryGame && parryShieldFlash > 0.02) {
        ovCtx.save();
        ovCtx.beginPath();
        ovCtx.arc(cxCore, cyCore, w * (0.145 + (1 - parryShieldFlash) * 0.065), 0, Math.PI * 2);
        ovCtx.strokeStyle = gradeCfg && gradeCfg.glitchMode
          ? `rgba(34, 211, 238, ${parryShieldFlash})`
          : (gradeCfg && gradeCfg.eclipseMode ? `rgba(251, 113, 133, ${parryShieldFlash})` : `rgba(254, 240, 138, ${parryShieldFlash})`);
        ovCtx.lineWidth = Math.max(3, w * 0.0085);
        ovCtx.shadowColor = "#facc15";
        ovCtx.shadowBlur = 22;
        ovCtx.stroke();
        ovCtx.restore();
      }

      // 2. Active Minigame Overlay
      const active = !mgDone && t >= mgCfg.start && t <= mgCfg.end;
      hint.style.opacity = (active && t < skipAllowT) ? "1" : "0";
      if (active) {
        if (isParryGame) {
          const barrierR = w * 0.145;
          const isGlitch = Boolean(gradeCfg && gradeCfg.glitchMode);
          const isEclipse = Boolean(gradeCfg && gradeCfg.eclipseMode);

          ovCtx.save();
          // Golden Core protective barrier circle
          const anySweet = parryStates.some((ws) => ws.status === "pending" && Math.abs(t - ws.at) <= parryWindow);
          ovCtx.beginPath();
          ovCtx.arc(cxCore, cyCore, barrierR, 0, Math.PI * 2);
          ovCtx.strokeStyle = anySweet
            ? "rgba(254, 240, 138, 0.96)"
            : (isGlitch ? "rgba(34, 211, 238, 0.55)" : (isEclipse ? "rgba(248, 113, 113, 0.58)" : "rgba(246, 207, 107, 0.48)"));
          ovCtx.lineWidth = Math.max(2.5, w * (anySweet ? 0.0075 : 0.0045));
          ovCtx.setLineDash([w * 0.02, w * 0.012]);
          ovCtx.stroke();
          ovCtx.setLineDash([]);

          // Approaching tribulation rings
          parryStates.forEach((ws) => {
            if (ws.status !== "pending") return;
            const dtLeft = ws.at - t;
            if (dtLeft > parryApproach || dtLeft < -parryWindow) return;
            const prog = 1.0 - (dtLeft / parryApproach); // 0 -> 1 at exact parry moment
            const rCur = Math.max(w * 0.04, barrierR + (1.0 - prog) * w * 0.25);
            const inWin = Math.abs(dtLeft) <= parryWindow;

            // Mê Võng decoy phase-shifted ghost ring on wave 2 & 3!
            if (isGlitch && ws.idx >= 1) {
              const fakeR = Math.max(w * 0.04, rCur + Math.sin(runTime * 10 + ws.idx * 2) * w * 0.045);
              ovCtx.beginPath();
              ovCtx.arc(cxCore + Math.cos(runTime * 13) * w * 0.016, cyCore, fakeR, 0, Math.PI * 2);
              ovCtx.strokeStyle = "rgba(244, 63, 94, 0.45)";
              ovCtx.lineWidth = Math.max(2, w * 0.004);
              ovCtx.setLineDash([w * 0.015, w * 0.018]);
              ovCtx.stroke();
              ovCtx.setLineDash([]);
            }

            ovCtx.beginPath();
            ovCtx.arc(cxCore, cyCore, rCur, 0, Math.PI * 2);
            ovCtx.strokeStyle = inWin
              ? "#fef08a"
              : (isGlitch ? "rgba(34, 211, 238, 0.92)" : (isEclipse ? "rgba(248, 113, 113, 0.92)" : "rgba(125, 211, 252, 0.92)"));
            ovCtx.lineWidth = Math.max(2.5, w * (inWin ? 0.0085 : 0.0055));
            ovCtx.shadowColor = inWin ? "#facc15" : (isEclipse ? "#ef4444" : "#38bdf8");
            ovCtx.shadowBlur = inWin ? 22 : 12;
            ovCtx.stroke();
          });

          // Parry wave status pips positioned BELOW minigame ring (never covers face/chest)
          ovCtx.shadowBlur = 0;
          const pipR = w * 0.014;
          const pipGap = w * 0.052;
          const pipY = Math.min(h * 0.87, cyCore + barrierR + w * 0.052);
          const pillW = Math.max(w * 0.14, (parryStates.length - 1) * pipGap + pipR * 4.4);
          const pillH = pipR * 3.2;
          const pillR = pillH * 0.5;
          const pillX = cxCore - pillW * 0.5;
          const pillTop = pipY - pillH * 0.5;
          ovCtx.beginPath();
          ovCtx.moveTo(pillX + pillR, pillTop);
          ovCtx.lineTo(pillX + pillW - pillR, pillTop);
          ovCtx.arc(pillX + pillW - pillR, pipY, pillR, -Math.PI * 0.5, Math.PI * 0.5);
          ovCtx.lineTo(pillX + pillR, pillTop + pillH);
          ovCtx.arc(pillX + pillR, pipY, pillR, Math.PI * 0.5, Math.PI * 1.5);
          ovCtx.closePath();
          ovCtx.fillStyle = "rgba(5, 10, 18, 0.72)";
          ovCtx.fill();
          ovCtx.strokeStyle = "rgba(255, 255, 255, 0.24)";
          ovCtx.lineWidth = Math.max(1.0, w * 0.002);
          ovCtx.stroke();

          parryStates.forEach((ws, idx) => {
            const px = cxCore + (idx - (parryStates.length - 1) * 0.5) * pipGap;
            ovCtx.beginPath();
            ovCtx.arc(px, pipY, pipR, 0, Math.PI * 2);
            ovCtx.fillStyle = ws.status === "hit" ? "#fde047" : (ws.status === "miss" ? "#ef4444" : "rgba(148, 163, 184, 0.48)");
            ovCtx.fill();
            ovCtx.strokeStyle = "rgba(255,255,255,0.75)";
            ovCtx.lineWidth = Math.max(1.2, w * 0.0025);
            ovCtx.stroke();
          });
          ovCtx.restore();
        } else if (!isHoldGame) {
          // TAP-TIMING RING (Luyện Khí — Thông Huyệt)
          const pr = (t - mgCfg.start) / Math.max(0.1, mgCfg.end - mgCfg.start);
          const sw = t >= mgCfg.sweetMin && t <= mgCfg.sweetMax;
          ovCtx.save();
          ovCtx.beginPath(); ovCtx.arc(cxCore, cyCore, w * 0.125, 0, Math.PI * 2);
          ovCtx.strokeStyle = sw ? "rgba(255,234,138,0.95)" : "rgba(246,207,107,0.38)";
          ovCtx.lineWidth = Math.max(2, w * 0.0042); ovCtx.setLineDash([w * 0.018, w * 0.012]); ovCtx.stroke(); ovCtx.setLineDash([]);
          ovCtx.beginPath(); ovCtx.arc(cxCore, cyCore, Math.max(w * 0.03, w * (0.34 * (1 - pr) + 0.045 * pr)), 0, Math.PI * 2);
          ovCtx.strokeStyle = sw ? "#fff4be" : (eldritchState.kind === "o-nhiem" ? "rgba(248,113,113,0.92)" : (eldritchState.kind ? "rgba(216,180,254,0.92)" : "rgba(87,214,255,0.90)"));
          ovCtx.lineWidth = Math.max(2.5, w * (sw ? 0.0078 : 0.0052));
          ovCtx.shadowColor = sw ? "#ffd86b" : "#57d6ff"; ovCtx.shadowBlur = sw ? 20 : 12;
          ovCtx.stroke();
          ovCtx.restore();
        } else {
          // HOLD & RELEASE ALTAR GAUGE (Trúc Cơ — Ngưng Dịch Đúc Đài)
          const sMin = Number(mgCfg.pressureSweetMin) || 0.75;
          const sMax = Number(mgCfg.pressureSweetMax) || 0.92;
          const inSweet = holdPressure >= sMin && holdPressure <= sMax;
          const cx = w * baguaUv.x, cy = h * (1.0 - baguaUv.y - 0.06);
          const rad = w * 0.22;
          const startAng = Math.PI * 0.75;
          const totalSpan = Math.PI * 1.5;

          ovCtx.save();
          ovCtx.beginPath(); ovCtx.arc(cx, cy, rad, startAng, startAng + totalSpan);
          ovCtx.strokeStyle = "rgba(15, 23, 42, 0.72)";
          ovCtx.lineWidth = Math.max(6, w * 0.016); ovCtx.lineCap = "round"; ovCtx.stroke();

          ovCtx.beginPath(); ovCtx.arc(cx, cy, rad, startAng + totalSpan * sMin, startAng + totalSpan * sMax);
          ovCtx.strokeStyle = inSweet ? "rgba(254, 240, 138, 0.98)" : "rgba(246, 207, 107, 0.72)";
          ovCtx.lineWidth = Math.max(7, w * 0.019); ovCtx.shadowColor = "#facc15"; ovCtx.shadowBlur = inSweet ? 22 : 10; ovCtx.stroke();

          ovCtx.shadowBlur = 0;
          ovCtx.beginPath(); ovCtx.arc(cx, cy, rad, startAng + totalSpan * sMax, startAng + totalSpan);
          ovCtx.strokeStyle = "rgba(239, 68, 68, 0.65)"; ovCtx.lineWidth = Math.max(5, w * 0.014); ovCtx.stroke();

          if (holdPressure > 0.005) {
            const fillCol = holdPressure > sMax ? "#f87171" : (inSweet ? "#fef08a" : (eldritchState.kind ? "#d8b4fe" : "#5eead4"));
            ovCtx.beginPath(); ovCtx.arc(cx, cy, rad, startAng, startAng + totalSpan * Math.min(1, holdPressure));
            ovCtx.strokeStyle = fillCol; ovCtx.lineWidth = Math.max(5, w * 0.013);
            ovCtx.shadowColor = fillCol; ovCtx.shadowBlur = inSweet ? 22 : 12; ovCtx.stroke();
          }

          ovCtx.shadowBlur = 0;
          ovCtx.font = `700 ${Math.max(13, Math.round(w * 0.036))}px system-ui, sans-serif`;
          ovCtx.textAlign = "center"; ovCtx.textBaseline = "middle";
          ovCtx.fillStyle = inSweet ? "#fef08a" : "#e2e8f0";
          ovCtx.fillText(holding ? `${Math.round(holdPressure * 100)}%` : "NHẤN GIỮ", cx, cy);
          ovCtx.restore();
        }
      }

      // 2.5 Custom Scene Signature Overlay FX (Nguyên Anh / Hóa Thần / Luyện Hư / Đại Thừa / Độ Kiếp / Đạo Quỷ)
      if (typeof sceneCfg.customOverlay2D === "function") {
        sceneCfg.customOverlay2D(ovCtx, w, h, {
          t, runTime, climaxT, videoDur, useVideo,
          cxCore, cyCore, vortexX, vortexY,
          dantianUv, baguaUv,
          mgDone, mgOk, hitFlash, eldritchFlash,
          holdPressure, holding, parryShieldFlash, parryBoltFlash,
          gradeId, gradeCfg, elem, eldritchState,
          drawBolt: drawLightningBolt2D
        });
      }

      // 3. Dynamic Metallic Title Plaque (used by Kim Đan & T5–T9 across BOTH Video & 2K Fallback!)
      if (sceneCfg.dynamicTitle && t >= climaxT) {
        drawDynamicTitlePlaque(ovCtx, w, h, t - climaxT, gradeCfg, runTime);
      }
    }

    function loop(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      runTime += dt;

      // Giữ nền đen sạch trong lúc video đang nạp khung đầu -> tuyệt đối không chớp ảnh fallback ở giây 00:00
      if (pendingVideo && !fallbackLocked && (!useVideo || video.readyState < 2)) {
        gl.clearColor(0.016, 0.031, 0.063, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        ovCtx.clearRect(0, 0, ovCanvas.width, ovCanvas.height);
        hint.style.opacity = "0";
        contHint.style.opacity = "0";
        return;
      }

      if (useVideo && video.readyState >= 2) {
        if (!video.ended) {
          t = Math.max(t, video.currentTime);
          gl.bindTexture(gl.TEXTURE_2D, texVideo);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        } else {
          // Video kết thúc sớm hơn videoDur (vd clip 8s): giữ nguyên khung cuối & tiếp tục đếm t để không kẹt skip/title
          t = Math.min(videoDur, t + dt);
        }
      } else {
        t = Math.min(videoDur, t + dt);
      }

      // Minigame deltaTime ticks
      if (isHoldGame && !mgDone) {
        if (holding && t >= mgCfg.start && t <= mgCfg.end) {
          const rate = Number(mgCfg.pressureRate) || 0.48;
          holdPressure += dt * rate;
          sound.updateChargeHum(holdPressure, true);
          if (holdPressure >= 1.0) finalizeMinigame(false, "overpressure");
        } else if (holding && t > mgCfg.end) {
          onPointerUp();
        } else {
          sound.updateChargeHum(0, false);
        }
      } else if (isParryGame && !mgDone) {
        let changed = false;
        for (let i = 0; i < parryStates.length; i++) {
          const ws = parryStates[i];
          if (ws.status === "pending" && t > ws.at + parryWindow) {
            ws.status = "miss";
            ws.resolvedAt = runTime;
            parryBoltFlash = 0.85;
            sound.playParryMiss();
            changed = true;
          }
        }
        if (changed) checkParryCompletion();
      }

      const videoHasSound = useVideo && !video.muted && !video.paused;
      sound.updateFallbackBed(t, climaxT, !videoHasSound, Boolean(gradeCfg && gradeCfg.glitchMode));

      if (!climaxDone && t >= climaxT) {
        climaxDone = true;
        sound.playClimaxAccent(elem.mode, !videoHasSound, gradeSpecial);
      }
      hitFlash = Math.max(0, hitFlash - dt * 1.25);
      eldritchFlash = Math.max(0, eldritchFlash - dt * 1.05);
      parryShieldFlash = Math.max(0, parryShieldFlash - dt * 2.4);
      parryBoltFlash   = Math.max(0, parryBoltFlash - dt * 3.8);
      const showCont = t >= skipAllowT;
      if (showCont) hint.style.opacity = "0";
      contHint.style.opacity = showCont ? "1" : "0";

      const pullDy = sceneCfg.camPullDy != null ? Number(sceneCfg.camPullDy) : 0.020;
      const baguaDy = sceneCfg.baguaPullDy != null ? Number(sceneCfg.baguaPullDy) : 0.090;
      const camPull = useVideo ? smooth(sceneCfg.camPullStart || 6.35, sceneCfg.camPullEnd || 7.05, t) : 1.0;
      const dyShift = useVideo ? (camPull * pullDy) : 0.0;
      const dtBase = useVideo ? sceneCfg.dantianVid : sceneCfg.dantianArt;
      const bgBase = useVideo ? sceneCfg.baguaVid : sceneCfg.baguaArt;
      const dantianUv = { x: dtBase.x, y: dtBase.y + (useVideo ? camPull * pullDy : 0.0) };
      const baguaUv   = { x: bgBase.x, y: bgBase.y + (useVideo ? camPull * baguaDy : 0.0) };
      const hitAge    = mgOk ? (runTime - mgHitTime) : -1.0;

      let zoom = 1.0;
      if (!useVideo) {
        zoom = 1.0 + smooth(0.4, climaxT - 0.1, t) * 0.055;
        if (t >= climaxT) {
          const d = t - climaxT;
          zoom = 1.0 + 0.055 * Math.exp(-d * 4.2) * Math.cos(d * 7.5);
        }
      }
      if (holding) zoom += holdPressure * 0.028;

      let shockR = 0, shockAmt = 0, bWaveR = 0, bWaveAmt = 0, sx = 0, sy = 0;
      if (t >= climaxT && t <= climaxT + 1.15) {
        const p = (t - climaxT) / 1.15;
        shockR = Math.pow(p, 0.70) * 1.28; shockAmt = Math.pow(1 - p, 1.40);
        const pb = Math.min(1, (t - climaxT) / 0.80);
        bWaveR = Math.pow(pb, 0.76) * 1.28; bWaveAmt = Math.pow(1 - pb, 1.25);
        if (!useVideo || (gradeCfg && gradeCfg.earthPulse)) {
          const k = Math.exp(-(t - climaxT) * 6.5) * (gradeCfg && gradeCfg.earthPulse ? 0.011 : 0.0085);
          sx += Math.sin((t - climaxT) * 86) * k; sy += Math.cos((t - climaxT) * 72) * k;
        }
      }
      if (holding && holdPressure > 0.35) {
        const vib = (holdPressure - 0.35) * 0.0042;
        sx += Math.sin(runTime * 110) * vib; sy += Math.cos(runTime * 94) * vib;
      }
      if (parryBoltFlash > 0.1) {
        const bk = parryBoltFlash * 0.0055;
        sx += Math.sin(runTime * 145) * bk; sy += Math.cos(runTime * 120) * bk;
      }
      if (hitAge >= 0 && hitAge < 0.45) {
        const amp = eldritchState.kind ? 0.0085 : (isHoldGame || isParryGame ? 0.0068 : 0.0045);
        const hk = Math.exp(-hitAge * 9.0) * amp;
        sx += Math.sin(hitAge * 130) * hk; sy += Math.cos(hitAge * 102) * hk;
      }

      const pillarBase = (sceneCfg.pillar || (gradeCfg && gradeCfg.heavenBeam)) ? 1.0 : 0.0;
      const pillarAmt = pillarBase > 0
        ? (0.35 + smooth(0.5, climaxT, t) * 0.55 + (t >= climaxT ? Math.exp(-(t - climaxT) * 1.5) * 0.65 : 0) + (holding ? holdPressure * 0.45 : 0))
        : 0.0;

      const eclipseAmt = (gradeCfg && gradeCfg.eclipseMode) || sceneCfg.eclipseMode
        ? (0.35 + smooth(1.2, climaxT, t) * 0.65)
        : 0.0;
      const glitchAmt = (gradeCfg && gradeCfg.glitchMode) || sceneCfg.glitchMode
        ? (0.45 + smooth(0.8, climaxT, t) * 0.55 + (t >= climaxT && t < climaxT + 0.9 ? 0.35 : 0.0))
        : 0.0;
      const voidRiftAmt = (gradeCfg && gradeCfg.voidRiftMode) || sceneCfg.voidRiftMode
        ? (0.32 + smooth(0.9, climaxT, t) * 0.68 + (t >= climaxT ? Math.exp(-(t - climaxT) * 1.4) * 0.38 : 0.0))
        : 0.0;
      const bloodMoonAmt = (gradeCfg && gradeCfg.bloodMoonMode) || sceneCfg.bloodMoonMode
        ? (0.40 + smooth(0.8, climaxT, t) * 0.60)
        : 0.0;

      gl.clearColor(0.024, 0.059, 0.094, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // DRAW CALL 1: Live Video / 2K Art + 12 Linh Can + Grade Special Shaders
      gl.disable(gl.BLEND);
      gl.useProgram(progHybrid); bindQuad(progHybrid);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, useVideo ? texVideo : texArt);
      gl.uniform1i(uH.uTex, 0);
      gl.uniform1f(uH.uIsVideo, useVideo ? 1.0 : 0.0);
      gl.uniform1f(uH.uArtBottom, useVideo ? 0.0 : (sceneCfg.artBottomFallback != null ? sceneCfg.artBottomFallback : 0.264));
      gl.uniform1f(uH.uCleanWm, cfg.cleanWatermark ? 1.0 : 0.0);
      gl.uniform1f(uH.uRunTime, runTime);
      gl.uniform1f(uH.uZoom, zoom);
      gl.uniform2f(uH.uShake, sx, sy);
      gl.uniform2f(uH.uDantian, dantianUv.x, dantianUv.y);
      gl.uniform2f(uH.uBagua, baguaUv.x, baguaUv.y);
      gl.uniform1f(uH.uShockR, shockR);
      gl.uniform1f(uH.uShockAmt, shockAmt);
      gl.uniform1f(uH.uBaguaWaveR, bWaveR);
      gl.uniform1f(uH.uBaguaWaveAmt, bWaveAmt);
      gl.uniform1f(uH.uPillarAmt, pillarAmt);
      gl.uniform1f(uH.uChargeAmt, holding ? holdPressure : (parryShieldFlash * 0.5));
      gl.uniform1f(uH.uHuyetFlash, hitFlash);
      gl.uniform1f(uH.uEldritchFlash, eldritchFlash);
      gl.uniform3fv(uH.uEldritchCol, eldritchState.col);
      gl.uniform1f(uH.uEclipseAmt, eclipseAmt);
      gl.uniform1f(uH.uGlitchAmt, glitchAmt);
      gl.uniform1f(uH.uVoidRiftAmt, voidRiftAmt);
      gl.uniform1f(uH.uBloodMoonAmt, bloodMoonAmt);
      gl.uniform3fv(uH.uSecCol, elem.sec);
      gl.uniform3fv(uH.uPriCol, elem.pri);
      gl.uniform1f(uH.uTintAmt, elem.tintAmt);
      gl.uniform1f(uH.uWarmShift, elem.warmShift);
      gl.uniform1f(uH.uMode, elem.mode);
      gl.uniform1f(uH.uTitleSafe, smooth(climaxT - 0.1, climaxT + 0.25, t));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // DRAW CALL 2: 12-Element Materiality + Acupoint Flares + Burst
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      parts.update(t, runTime, climaxT, hitAge, holding ? holdPressure : (parryShieldFlash * 0.4), elem.mode, Boolean(eldritchState.kind), dantianUv, baguaUv, dyShift, useVideo);
      gl.useProgram(progPart);
      gl.bindBuffer(gl.ARRAY_BUFFER, parts.buf);
      const stride = parts.FLOATS_PER_V * 4;
      [["aPos",2,0],["aVel",2,2],["aLen",1,4],["aWid",1,5],["aAlpha",1,6],["aKind",1,7],["aShape",1,8],["aCorner",2,9]].forEach(([n,sz,off]) => {
        const l = gl.getAttribLocation(progPart, n);
        if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, sz, gl.FLOAT, false, stride, off * 4); }
      });
      gl.uniform1f(uP.uZoom, zoom);
      gl.uniform2f(uP.uShake, sx, sy);
      gl.uniform2f(uP.uDantian, dantianUv.x, dantianUv.y);
      gl.uniform3fv(uP.uSecCol, elem.sec);
      gl.uniform3fv(uP.uPriCol, elem.pri);
      gl.drawArrays(gl.TRIANGLES, 0, parts.N_TOTAL * 6);
      ["aPos","aVel","aLen","aWid","aAlpha","aKind","aShape","aCorner"].forEach((n) => {
        const l = gl.getAttribLocation(progPart, n);
        if (l >= 0) gl.disableVertexAttribArray(l);
      });

      // DRAW CALL 3 (Fallback with static title texture, e.g. Luyện Khí / Trúc Cơ)
      if (!useVideo && !sceneCfg.dynamicTitle && cfg.fallbackTitleUrl && t >= climaxT) {
        const d = t - climaxT;
        gl.useProgram(progTitle); bindQuad(progTitle);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texTitle);
        gl.uniform1i(uT.uTitle, 0);
        gl.uniform2f(uT.uTitleBounds, titleBounds[0], titleBounds[1]);
        gl.uniform1f(uT.uAlpha, smooth(0, 0.25, d));
        gl.uniform1f(uT.uScale, 1 + 0.10 * Math.exp(-d * 7.0));
        gl.uniform1f(uT.uSheen, -0.35 + ((d * 0.55) % 2.4));
        gl.uniform1f(uT.uGlow, Math.exp(-d * 3.0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      drawOverlay2D(dantianUv, baguaUv);
    }

    rafId = requestAnimationFrame(loop);
    activeHandle = { _root: root, close: () => destroy(false) };
    return activeHandle;
  }

  function stop() { if (activeHandle) activeHandle.close(); }
  function isPlaying() { return Boolean(activeHandle); }

  global.THANG_CAP_HYBRID = {
    registerScene,
    hasScene,
    play,
    stop,
    isPlaying,
    resolveElement,
    ELEMENTS,
    SCENES
  };
})(typeof window !== "undefined" ? window : globalThis);
