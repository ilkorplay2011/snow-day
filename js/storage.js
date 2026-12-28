(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  let saveTimer = null;

  function saveNow() {
    try {
      const payload = {
        v: 1,
        skyMode: state.skyMode,
        snowLevel: state.snowLevel,
        soundEnabled: SD.sound.enabled,
        defaultStyle: state.defaultStyle,
        heights: Array.from(state.heights, (v) => Math.round(v * 10) / 10),
        trees: state.trees.map((t) => ({
          nx: t.x / Math.max(1, state.width),
          yb: state.height - t.y,
          scale: Math.round(t.scale * 100) / 100,
          snowCap: Math.round((t.snowCap || 0) * 100) / 100
        })),
        balls: state.balls
          .filter((b) => b.stackId === null)
          .map((b) => ({
            nx: b.x / Math.max(1, state.width),
            yb: state.height - b.y,
            r: Math.round(b.r * 10) / 10,
            grounded: b.grounded
          })),
        stacks: state.stacks.map((s) => ({
          nx: s.balls[0].x / Math.max(1, state.width),
          yb: state.height - s.balls[0].y,
          radii: s.balls.map((b) => Math.round(b.r * 10) / 10),
          hat: s.hat,
          hatColor: s.hatColor,
          scarf: s.scarf,
          buttonColor: s.buttonColor,
          nose: s.nose || 'carrot',
          face: s.face || 'smile',
          arms: s.arms || 'twigs',
          snowCap: Math.round((s.snowCap || 0) * 100) / 100
        }))
      };
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignore storage quota or private mode errors
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 350);
  }

  function clearSaved() {
    clearTimeout(saveTimer);
    try {
      localStorage.removeItem(CONFIG.STORAGE_KEY);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1) return;

      if (
        typeof data.skyMode === 'string' &&
        CONFIG.SKY_MODES.some((m) => m.key === data.skyMode)
      ) {
        state.skyMode = data.skyMode;
      }
      if (
        typeof data.snowLevel === 'number' &&
        data.snowLevel >= 0 &&
        data.snowLevel < CONFIG.SNOW_LEVELS.length
      ) {
        state.snowLevel = data.snowLevel;
      }
      if (typeof data.soundEnabled === 'boolean') {
        SD.sound.enabled = data.soundEnabled;
      }
      if (data.defaultStyle) {
        Object.assign(state.defaultStyle, data.defaultStyle);
      }

      if (Array.isArray(data.heights) && data.heights.length > 2) {
        const src = data.heights;
        const srcLen = src.length;
        for (let i = 0; i < state.cols; i++) {
          const t = (i / (state.cols - 1)) * (srcLen - 1);
          const i0 = Math.floor(t);
          const i1 = Math.min(srcLen - 1, i0 + 1);
          const frac = t - i0;
          state.heights[i] = Math.min(
            state.height * 0.45,
            Math.max(0, src[i0] * (1 - frac) + src[i1] * frac)
          );
        }
      }

      if (Array.isArray(data.balls)) {
        for (const item of data.balls) {
          const r = Math.max(CONFIG.MIN_RADIUS, Math.min(CONFIG.MAX_RADIUS, Number(item.r) || CONFIG.MIN_RADIUS));
          const x = Math.max(r, Math.min(state.width - r, (Number(item.nx) || 0.5) * state.width));
          const y = Math.max(r, Math.min(state.height - r, state.height - (Number(item.yb) || r)));
          const b = SD.snowman.createBall(x, y, r);
          b.grounded = Boolean(item.grounded);
        }
      }

      if (Array.isArray(data.stacks)) {
        for (const item of data.stacks) {
          if (!Array.isArray(item.radii) || item.radii.length < 2) continue;
          const baseR = Math.max(CONFIG.MIN_RADIUS, Math.min(CONFIG.MAX_RADIUS, Number(item.radii[0]) || 24));
          const baseX = Math.max(baseR, Math.min(state.width - baseR, (Number(item.nx) || 0.5) * state.width));
          const baseY = Math.max(baseR, Math.min(state.height - baseR, state.height - (Number(item.yb) || baseR)));

          const stack = {
            id: state.nextId++,
            balls: [],
            anim: 1,
            hat: item.hat || 'beanie',
            hatColor: item.hatColor || '#c95b5b',
            scarf: item.scarf === undefined ? '#c95b5b' : item.scarf,
            buttonColor: item.buttonColor || '#394654',
            nose: item.nose || 'carrot',
            face: item.face || 'smile',
            arms: item.arms || 'twigs',
            snowCap: Math.max(0, Math.min(1, Number(item.snowCap) || 0)),
            surprisedTimer: 0,
            lookX: 0,
            lookY: 0,
            windLean: 0,
            windLeanVel: 0,
            windGust: 0,
            blinkTimer: 2.5 + Math.random() * 4,
            blinkPhase: 0,
            swayPhase: Math.random() * Math.PI * 2,
            airborne: false,
            vx: 0,
            vy: 0
          };

          item.radii.slice(0, CONFIG.MAX_TIERS).forEach((rawR, idx) => {
            const r = Math.max(CONFIG.MIN_RADIUS, Math.min(CONFIG.MAX_RADIUS, Number(rawR) || CONFIG.MIN_RADIUS));
            const b = SD.snowman.createBall(baseX, baseY, r);
            b.stackId = stack.id;
            b.tier = idx;
            b.grounded = true;
            stack.balls.push(b);
          });

          SD.snowman.alignStackRelative(stack);
          state.stacks.push(stack);
        }
      }

      if (Array.isArray(data.trees)) {
        for (const item of data.trees.slice(0, CONFIG.MAX_TREES)) {
          const scale = Math.max(0.75, Math.min(1.25, Number(item.scale) || 1));
          const x = Math.max(44, Math.min(state.width - 44, (Number(item.nx) || 0.25) * state.width));
          const y = Math.max(60, Math.min(state.height - 2, state.height - (Number(item.yb) || 20)));
          state.trees.push({
            id: state.nextId++,
            x,
            y,
            scale,
            snowCap: Math.max(0, Math.min(1, Number(item.snowCap) || 0)),
            sway: 0,
            swayVel: 0
          });
        }
      }

      SD.ui.updateSkyUI();
      SD.ui.updateSnowUI();
      SD.ui.updateSoundUI();
      SD.ui.syncStylePopoverUI();
      SD.ui.updateCounter(false);
      SD.snow.syncFlakes();
    } catch (_) {
      // Ignore corrupted storage data
    }
  }

  window.addEventListener('beforeunload', saveNow);
  setInterval(() => {
    if (state.snowLevel > 0 || state.balls.length > 0 || state.stacks.length > 0) {
      saveNow();
    }
  }, 3500);

  SD.storage = {
    saveNow,
    scheduleSave,
    clearSaved,
    loadSaved
  };
})();
