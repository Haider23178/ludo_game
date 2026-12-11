(function (root) {
  'use strict';

  let ctx = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function isSoundEnabled() {
    if (root.LudoStorage) {
      return Boolean(root.LudoStorage.getSettings().soundEffects);
    }
    return true;
  }

  function tone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
    if (!isSoundEnabled()) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  function vibrate(pattern) {
    try {
      if (root.LudoStorage && !root.LudoStorage.getSettings().vibration) return;
      if (root.navigator && typeof root.navigator.vibrate === 'function') {
        root.navigator.vibrate(pattern);
      }
    } catch (_) {}
  }

  const LudoAudio = {
    playDiceTick() {
      tone(220 + Math.random() * 140, 0.045, 'triangle', 0.08);
    },
    playDiceLand(roll) {
      tone(roll === 6 ? 660 : 420, 0.11, 'sine', 0.13);
      if (roll === 6) tone(880, 0.16, 'triangle', 0.12, 0.07);
      vibrate(roll === 6 ? [30, 30, 50] : 20);
    },
    playHop(stepIndex = 0) {
      const base = 360 + Math.min(stepIndex, 6) * 35;
      tone(base, 0.075, 'sine', 0.11);
    },
    playSafe() {
      tone(523.25, 0.1, 'sine', 0.1);
      tone(659.25, 0.15, 'sine', 0.1, 0.08);
    },
    playCapture() {
      tone(320, 0.12, 'sawtooth', 0.12);
      tone(190, 0.2, 'sawtooth', 0.12, 0.09);
      vibrate([60, 40, 80]);
    },
    playHome() {
      tone(523.25, 0.12, 'triangle', 0.14, 0);
      tone(659.25, 0.12, 'triangle', 0.14, 0.09);
      tone(783.99, 0.24, 'triangle', 0.15, 0.18);
      vibrate([40, 30, 60]);
    },
    playPenalty() {
      tone(260, 0.12, 'square', 0.08, 0);
      tone(180, 0.22, 'square', 0.08, 0.11);
    },
    playWarning() {
      tone(740, 0.05, 'sine', 0.05);
    },
    playWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
        tone(n, 0.22, 'triangle', 0.15, idx * 0.1);
      });
      vibrate([80, 40, 80, 40, 140]);
    }
  };

  root.LudoAudio = LudoAudio;
}(typeof globalThis !== 'undefined' ? globalThis : this));
