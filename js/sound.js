(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});

  class SoundEngine {
    constructor() {
      this.enabled = true; // Soft procedural sound ON by default (unlocked on first user gesture)
      this.ctx = null;
      this.noiseBuffer = null;
      this.windGain = null;
      this.windFilter = null;
      this.lastCrunch = 0;
      this.lastPoof = 0;
      this.lastRustle = 0;
    }

    unlock() {
      if (!this.enabled) return;
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Soft brown-tinted noise buffer (no harsh hiss)
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let acc = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        acc = (acc + 0.032 * white) / 1.032;
        data[i] = acc * 2.8;
      }

      // Subtle continuous wind / blizzard murmur
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 460;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 260;
      this.windFilter.Q.value = 1.2;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;

      src.connect(lowpass);
      lowpass.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);
      src.start();
    }

    setEnabled(val) {
      this.enabled = val;
      if (val) {
        this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } else if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
      }
    }

    updateWind(snowLevel, windSpeed) {
      if (!this.enabled || !this.ctx || !this.windGain) return;
      const now = this.ctx.currentTime;
      if (snowLevel === 0) {
        this.windGain.gain.setTargetAtTime(0, now, 0.25);
        return;
      }
      const levelGains = [0, 0.012, 0.022, 0.055];
      const levelFreqs = [200, 230, 290, 400];
      const gustBoost = Math.min(0.018, (Math.abs(windSpeed) / 90) * 0.015);
      this.windGain.gain.setTargetAtTime(levelGains[snowLevel] + gustBoost, now, 0.25);
      this.windFilter.frequency.setTargetAtTime(levelFreqs[snowLevel] + Math.abs(windSpeed) * 1.4, now, 0.25);
    }

    playCrunch(intensity = 0.5) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastCrunch < 0.075) return;
      this.lastCrunch = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 620 + Math.random() * 340;
      bp.Q.value = 1.4;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1350;

      const gain = this.ctx.createGain();
      const peak = Math.min(0.085, 0.022 + intensity * 0.05);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 1.5, 0.1);
    }

    playPoof(intensity = 0.7) {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastPoof < 0.06) return;
      this.lastPoof = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.exponentialRampToValueAtTime(210, now + 0.19);
      bp.Q.value = 0.9;

      const gain = this.ctx.createGain();
      const peak = Math.min(0.11, 0.04 + intensity * 0.055);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.21);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 1.4, 0.23);
    }

    playChime() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [783.99, 1046.5]; // Soft G5 -> C6 crystalline twinkle
      notes.forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0005, t);
        gain.gain.linearRampToValueAtTime(0.032, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.36);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    playTreeRustle() {
      if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastRustle < 0.09) return;
      this.lastRustle = now;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(480, now + 0.22);
      bp.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0006, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.24);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, Math.random() * 1.3, 0.26);
    }
  }

  SD.sound = new SoundEngine();
})();
