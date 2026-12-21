/*
 * js/combat-sfx.js — Hệ Thống SFX Chiến Đấu Web Audio & Rung Xúc Giác (v2.5.1)
 * - 0 KB file tải thêm (tổng hợp Web Audio siêu nhẹ, dọn node ngay sau onended)
 * - Đồng bộ trực tiếp với công tắc #sound-toggle hiện có, không ảnh hưởng Hộp Bát Thanh
 * - Có cooldownMs chống rè loa khi bấm nhanh; tự suspend AudioContext khi ẩn tab tiết kiệm pin
 * - Rung xúc giác (navigator.vibrate) tự tắt khi tắt Âm hoặc bật Chế Độ Nhẹ Máy
 */
(function (global) {
  "use strict";

  const COMBAT_SFX_CONFIG = Object.freeze({
    masterGain: 0.24,
    cooldownMs: {
      dmg: 55,
      crit: 70,
      combo: 55,
      dodge: 80,
      shield: 70,
      hurt: 75,
      heal: 90,
      stun: 85,
      taint: 85,
      victory: 180,
      tribulation: 220
    },
    haptics: {
      enabled: true,
      crit: 15,
      combo: 15,
      hurt: 25,
      tribulation: 25,
      victory: [12, 35, 18]
    }
  });

  const sfxState = {
    ctx: null,
    lastPlayedAt: Object.create(null),
    bound: false
  };

  function isSoundEnabled() {
    if (typeof document === "undefined") return false;
    const toggle = document.getElementById("sound-toggle");
    if (toggle && typeof toggle.checked === "boolean") {
      return toggle.checked;
    }
    return false;
  }

  function isLiteMode() {
    return Boolean(
      (typeof global.UI_V2 !== "undefined" && typeof global.UI_V2.isLiteMode === "function" && global.UI_V2.isLiteMode()) ||
      (typeof document !== "undefined" && document.body && document.body.classList.contains("hv-lite-ui"))
    );
  }

  function getAudioContext() {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sfxState.ctx) {
      try {
        sfxState.ctx = new AudioCtx();
      } catch (_) {
        return null;
      }
    }
    if (sfxState.ctx && sfxState.ctx.state === "suspended") {
      sfxState.ctx.resume().catch(() => {});
    }
    return sfxState.ctx;
  }

  function playTone(ctx, opts) {
    const now = ctx.currentTime + (opts.delay || 0);
    const dur = Math.max(0.03, Number(opts.dur || 0.1));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, opts.f0 || 300), now);
    if (opts.f1 && opts.f1 !== opts.f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.f1), now + dur);
    }

    const peak = Math.max(0.001, (opts.vol ?? 0.5) * COMBAT_SFX_CONFIG.masterGain);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch (_) {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function triggerHaptic(kind) {
    if (!COMBAT_SFX_CONFIG.haptics.enabled || isLiteMode()) return;
    const pat = COMBAT_SFX_CONFIG.haptics[kind];
    if (!pat || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    try {
      navigator.vibrate(pat);
    } catch (_) {}
  }

  function synthesize(ctx, kind) {
    if (kind === "dmg") {
      playTone(ctx, { type: "triangle", f0: 420, f1: 150, dur: 0.085, vol: 0.55 });
    } else if (kind === "crit") {
      playTone(ctx, { type: "sawtooth", f0: 760, f1: 240, dur: 0.11, vol: 0.52 });
      playTone(ctx, { type: "sine", f0: 1120, f1: 880, dur: 0.18, delay: 0.025, vol: 0.45 });
    } else if (kind === "combo") {
      playTone(ctx, { type: "triangle", f0: 520, f1: 240, dur: 0.07, vol: 0.5 });
      playTone(ctx, { type: "triangle", f0: 680, f1: 310, dur: 0.08, delay: 0.065, vol: 0.55 });
    } else if (kind === "dodge") {
      playTone(ctx, { type: "sine", f0: 420, f1: 1080, dur: 0.11, vol: 0.42 });
    } else if (kind === "shield") {
      playTone(ctx, { type: "square", f0: 360, f1: 520, dur: 0.09, vol: 0.28 });
      playTone(ctx, { type: "sine", f0: 780, f1: 640, dur: 0.14, delay: 0.02, vol: 0.35 });
    } else if (kind === "hurt") {
      playTone(ctx, { type: "sawtooth", f0: 165, f1: 68, dur: 0.14, vol: 0.52 });
    } else if (kind === "heal") {
      playTone(ctx, { type: "sine", f0: 460, f1: 660, dur: 0.12, vol: 0.38 });
      playTone(ctx, { type: "sine", f0: 660, f1: 880, dur: 0.16, delay: 0.07, vol: 0.36 });
    } else if (kind === "stun" || kind === "taint") {
      playTone(ctx, { type: "sine", f0: 290, f1: 140, dur: 0.16, vol: 0.4 });
    } else if (kind === "victory") {
      playTone(ctx, { type: "sine", f0: 523, f1: 523, dur: 0.14, vol: 0.42 });
      playTone(ctx, { type: "sine", f0: 659, f1: 659, dur: 0.15, delay: 0.09, vol: 0.42 });
      playTone(ctx, { type: "sine", f0: 784, f1: 784, dur: 0.28, delay: 0.18, vol: 0.48 });
    } else if (kind === "tribulation") {
      playTone(ctx, { type: "sawtooth", f0: 130, f1: 52, dur: 0.34, vol: 0.5 });
      playTone(ctx, { type: "triangle", f0: 320, f1: 110, dur: 0.22, delay: 0.05, vol: 0.38 });
    }
  }

  function bindLifecycle() {
    if (sfxState.bound || typeof document === "undefined") return;
    sfxState.bound = true;

    const unlock = () => {
      if (isSoundEnabled()) getAudioContext();
    };
    document.addEventListener("pointerdown", unlock, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!sfxState.ctx) return;
      if (document.hidden && sfxState.ctx.state === "running") {
        sfxState.ctx.suspend().catch(() => {});
      }
    });
  }

  const COMBAT_SFX = {
    config: COMBAT_SFX_CONFIG,

    play(kind) {
      if (!kind || kind === "xp") return;
      if (!isSoundEnabled()) return;
      const now = Date.now();
      const cd = Number(COMBAT_SFX_CONFIG.cooldownMs[kind] ?? 65);
      if (now - (sfxState.lastPlayedAt[kind] || 0) < cd) return;
      sfxState.lastPlayedAt[kind] = now;

      const ctx = getAudioContext();
      if (ctx) synthesize(ctx, kind);
      triggerHaptic(kind);
    }
  };

  bindLifecycle();
  global.COMBAT_SFX = COMBAT_SFX;
})(typeof window !== "undefined" ? window : globalThis);
