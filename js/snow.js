(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  function initHeightmap(preserve = false) {
    const oldHeights = state.heights;
    const oldCols = state.cols;
    const newCols = Math.ceil(state.width / CONFIG.STEP) + 2;
    const newHeights = new Float32Array(newCols);

    if (preserve && oldCols > 2) {
      for (let i = 0; i < newCols; i++) {
        const t = (i / (newCols - 1)) * (oldCols - 1);
        const i0 = Math.floor(t);
        const i1 = Math.min(oldCols - 1, i0 + 1);
        const frac = t - i0;
        const h = oldHeights[i0] * (1 - frac) + oldHeights[i1] * frac;
        newHeights[i] = Math.min(state.height * 0.45, Math.max(0, h));
      }
    }

    state.cols = newCols;
    state.heights = newHeights;
  }

  function getThicknessAt(x) {
    if (state.cols < 2) return 0;
    const fIdx = Math.max(0, Math.min(state.cols - 1.001, x / CONFIG.STEP));
    const i0 = Math.floor(fIdx);
    const i1 = i0 + 1;
    const frac = fIdx - i0;
    return state.heights[i0] * (1 - frac) + state.heights[i1] * frac;
  }

  function getSurfaceY(x) {
    return state.height - getThicknessAt(x);
  }

  function getSurfaceSlope(x) {
    const yL = getSurfaceY(x - CONFIG.STEP);
    const yR = getSurfaceY(x + CONFIG.STEP);
    return (yR - yL) / (CONFIG.STEP * 2);
  }

  function getSmoothedSlope(x, spanPx = 14) {
    const span = Math.max(CONFIG.STEP * 2, spanPx);
    const yL = getSurfaceY(x - span);
    const yR = getSurfaceY(x + span);
    return Math.max(-1.4, Math.min(1.4, (yR - yL) / (span * 2)));
  }

  function getRestY(x, r) {
    return Math.min(state.height - r, getSurfaceY(x) - r * CONFIG.SNOW_SINK_RATIO);
  }

  function addSnowAt(x, amount, spreadPx = 14) {
    if (amount <= 0) return;
    const centerIdx = Math.round(x / CONFIG.STEP);
    const radiusBins = Math.max(1, Math.ceil(spreadPx / CONFIG.STEP));
    const maxH = state.height * 0.45;

    for (let d = -radiusBins; d <= radiusBins; d++) {
      const idx = centerIdx + d;
      if (idx < 0 || idx >= state.cols) continue;
      const w = Math.cos((d / (radiusBins + 1)) * (Math.PI / 2));
      const weight = w * w;
      state.heights[idx] = Math.min(maxH, state.heights[idx] + amount * weight);
    }
  }

  function scoopSnowAt(x, radiusPx, maxTakePerBin) {
    const centerIdx = Math.round(x / CONFIG.STEP);
    const radiusBins = Math.max(2, Math.ceil(radiusPx / CONFIG.STEP));
    let totalTaken = 0;

    for (let d = -radiusBins; d <= radiusBins; d++) {
      const idx = centerIdx + d;
      if (idx < 0 || idx >= state.cols) continue;
      const available = state.heights[idx];
      if (available <= 0.05) continue;

      const w = Math.cos((d / (radiusBins + 1)) * (Math.PI / 2));
      const want = maxTakePerBin * w * w;
      const taken = Math.min(available, want);
      state.heights[idx] = available - taken;
      totalTaken += taken * CONFIG.STEP;
    }

    return totalTaken;
  }

  function relaxHeightmap() {
    const h = state.heights;
    const n = state.cols;
    if (n < 3) return;
    for (let i = 1; i < n - 1; i++) {
      if (h[i] <= 0 && h[i - 1] <= 0 && h[i + 1] <= 0) continue;
      const avg = (h[i - 1] + h[i + 1]) * 0.5;
      const diff = avg - h[i];
      const rate = Math.abs(diff) > 2.2 ? 0.14 : 0.045;
      h[i] = Math.max(0, h[i] + diff * rate);
    }
    h[0] = h[1];
    h[n - 1] = h[n - 2];
  }

  function createFlake(spreadY = false) {
    const depth = Math.random(); // 0 = tiny distant speck, 1 = crisp near flake
    return {
      x: Math.random() * (state.width + 80) - 40,
      y: spreadY ? -Math.random() * state.height * 0.85 : -6 - Math.random() * 40,
      r: 0.95 + depth * 1.55,
      speedY: 22 + depth * 44 + Math.random() * 10,
      swayAmp: 6 + (1 - depth) * 11,
      swaySpeed: 0.65 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.36 + depth * 0.42,
      depth,
      vx: 0,
      vy: 0
    };
  }

  function syncFlakes() {
    const cfg = CONFIG.SNOW_LEVELS[state.snowLevel];
    while (state.flakes.length < cfg.count) {
      state.flakes.push(createFlake(state.time < 0.1));
    }
  }

  function disturbFlakes(x, y, vx, vy, radius = 95, strength = 0.4) {
    const rSq = radius * radius;
    for (let i = 0; i < state.flakes.length; i++) {
      const f = state.flakes[i];
      const dx = f.x - x;
      const dy = f.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq >= rSq || dSq < 1) continue;
      const d = Math.sqrt(dSq);
      const falloff = (1 - d / radius) * strength;
      const swirlX = -dy / d;
      const swirlY = dx / d;
      const swirlMag = Math.min(180, Math.hypot(vx, vy) * 0.28);
      f.vx = Math.max(-420, Math.min(420, f.vx + (vx * 0.45 + swirlX * swirlMag) * falloff));
      f.vy = Math.max(-360, Math.min(360, f.vy + (vy * 0.45 + swirlY * swirlMag) * falloff));
    }
  }

  function spawnSnowParticles(x, y, count, speedScale = 1, totalSnowVolume = 0) {
    const volumePerParticle = count > 0 ? totalSnowVolume / count : 0;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (35 + Math.random() * 150) * speedScale;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65 * speedScale,
        r: 1.6 + Math.random() * 2.8,
        volume: volumePerParticle,
        alpha: 0.9
      });
    }
  }

  function updateSnowAndParticles(dt) {
    const cfg = CONFIG.SNOW_LEVELS[state.snowLevel];
    const w = state.width;

    // Gentle wind oscillation
    const targetWind =
      Math.sin(state.time * 0.35) * cfg.windAmp +
      Math.sin(state.time * 0.95 + 1.4) * (cfg.windAmp * 0.38);
    state.wind += (targetWind - state.wind) * Math.min(1, dt * 2);
    SD.sound.updateWind(state.snowLevel, state.wind);

    // Falling snowflakes -> heightmap accumulation + gentle dusting on snowman tops
    for (let i = state.flakes.length - 1; i >= 0; i--) {
      const f = state.flakes[i];
      const sway = Math.sin(state.time * f.swaySpeed + f.phase) * f.swayAmp;
      f.vx *= Math.pow(0.92, dt * 60);
      f.vy *= Math.pow(0.92, dt * 60);
      f.x += (state.wind * (0.4 + f.depth * 0.65) + sway + f.vx) * dt;
      f.y += (f.speedY * cfg.speedScale + f.vy) * dt;

      if (f.x > w + 20) f.x -= w + 40;
      else if (f.x < -20) f.x += w + 40;

      // Snow dusting on standing snowmen
      let dusted = false;
      for (let s = 0; s < state.stacks.length; s++) {
        const st = state.stacks[s];
        if (st.airborne || st === state.pointer.dragStack) continue;
        const head = st.balls[st.balls.length - 1];
        const capY = head.y - head.r * (st.hat && st.hat !== 'none' ? 1.12 : 0.86);
        if (Math.abs(f.x - head.x) < head.r * 0.85 && Math.abs(f.y - capY) < 6) {
          st.snowCap = Math.min(1, (st.snowCap || 0) + 0.055);
          dusted = true;
          break;
        }
      }

      // Snow dusting on pine tree branches
      if (!dusted && state.trees.length > 0) {
        for (let t = 0; t < state.trees.length; t++) {
          const tree = state.trees[t];
          const treeH = 92 * tree.scale;
          const relY = tree.y - f.y;
          if (relY > treeH * 0.2 && relY < treeH) {
            const halfW = (1 - relY / treeH) * 38 * tree.scale;
            if (Math.abs(f.x - tree.x) < halfW && Math.random() < 0.25) {
              tree.snowCap = Math.min(1, (tree.snowCap || 0) + 0.035);
              dusted = true;
              break;
            }
          }
        }
      }

      if (dusted) {
        if (state.flakes.length > cfg.count) {
          state.flakes.splice(i, 1);
        } else {
          f.x = Math.random() * (w + 80) - 40;
          f.y = -5 - Math.random() * 20;
          f.vx = 0;
          f.vy = 0;
        }
        continue;
      }

      const surfY = getSurfaceY(f.x);
      if (f.y >= surfY) {
        const deposit = cfg.deposit > 0 ? cfg.deposit : 0.95;
        addSnowAt(f.x, deposit * (0.45 + f.r * 0.25), 11 + f.r * 3);
        if (state.flakes.length > cfg.count) {
          state.flakes.splice(i, 1);
        } else {
          f.x = Math.random() * (w + 80) - 40;
          f.y = -5 - Math.random() * 20;
          f.vx = 0;
          f.vy = 0;
        }
      }
    }

    relaxHeightmap();

    // Returning snow particles settle back into heightmap
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.vy += 680 * dt;
      p.vx += state.wind * 0.2 * dt;
      p.vx *= Math.pow(p.drag || 0.95, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 0 || p.x > w) {
        state.particles.splice(i, 1);
        continue;
      }

      const surfY = getSurfaceY(p.x);
      if (p.y >= surfY) {
        if (p.volume > 0) {
          addSnowAt(p.x, Math.min(4.5, p.volume / 18), 14);
        }
        state.particles.splice(i, 1);
      }
    }
  }

  SD.snow = {
    initHeightmap,
    getThicknessAt,
    getSurfaceY,
    getSurfaceSlope,
    getSmoothedSlope,
    getRestY,
    addSnowAt,
    scoopSnowAt,
    relaxHeightmap,
    syncFlakes,
    disturbFlakes,
    spawnSnowParticles,
    updateSnowAndParticles
  };
})();
