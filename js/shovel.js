(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { state } = SD;

  function getVelocity() {
    const hist = state.shovel.history;
    if (hist.length < 2) return { vx: 0, vy: 0 };
    const first = hist[0];
    const last = hist[hist.length - 1];
    const dt = Math.max(0.016, (last.t - first.t) / 1000);
    return {
      vx: Math.max(-1600, Math.min(1600, (last.x - first.x) / dt)),
      vy: Math.max(-1600, Math.min(1600, (last.y - first.y) / dt))
    };
  }

  function throwSnow(vx, vy) {
    const load = state.shovel.load;
    if (load <= 0) return;

    const speed = Math.hypot(vx, vy);
    const count = Math.max(12, Math.min(44, Math.round(load / 42)));
    const volumePerParticle = load / count;
    const isToss = speed > 140;

    const baseVx = isToss ? Math.max(-1150, Math.min(1150, vx * 1.25)) : vx * 0.25;
    const baseVy = isToss ? Math.max(-1050, Math.min(750, vy * 1.2 - 75)) : 22;

    for (let i = 0; i < count; i++) {
      const speedJitter = isToss ? 0.86 + Math.random() * 0.3 : 1;
      const spreadX = (Math.random() - 0.5) * (isToss ? 135 : 68);
      const spreadY = (Math.random() - 0.5) * (isToss ? 100 : 40);
      state.particles.push({
        x: state.shovel.x + (Math.random() - 0.5) * 22,
        y: state.shovel.y - 5 + (Math.random() - 0.5) * 10,
        vx: baseVx * speedJitter + spreadX,
        vy: baseVy * speedJitter + spreadY,
        r: 1.9 + Math.random() * 2.7,
        volume: volumePerParticle,
        drag: isToss ? 0.974 : 0.95,
        alpha: 0.92
      });
    }

    if (isToss) {
      SD.snow.disturbFlakes(state.shovel.x, state.shovel.y, baseVx * 0.5, baseVy * 0.5, 130, 0.48);
      SD.sound.playPoof(0.55);
    } else {
      SD.sound.playCrunch(0.35);
    }
    state.shovel.load = 0;
    SD.storage.scheduleSave();
  }

  function onDown(x, y, pointerId, now) {
    state.shovel.visible = true;
    state.shovel.active = true;
    state.shovel.pointerId = pointerId;
    state.shovel.x = x;
    state.shovel.y = y;
    state.shovel.lastX = x;
    state.shovel.lastY = y;
    state.shovel.history = [{ x, y, t: now }];

    if (y >= SD.snow.getSurfaceY(x) - 32 && state.shovel.load < state.shovel.maxLoad) {
      const taken = SD.snow.scoopSnowAt(x, 36, 4.6);
      if (taken > 0) {
        state.shovel.load = Math.min(state.shovel.maxLoad, state.shovel.load + taken);
        SD.snow.spawnSnowParticles(x, SD.snow.getSurfaceY(x), 3, 0.35, 0);
        SD.sound.playCrunch(0.5);
      }
    }
  }

  function onMove(x, y, pointerId, now) {
    state.shovel.visible = true;
    const dx = x - state.shovel.lastX;
    const dy = y - state.shovel.lastY;
    state.shovel.x = x;
    state.shovel.y = y;

    const targetTilt = Math.max(-0.55, Math.min(0.55, dx * 0.032));
    state.shovel.tilt += (targetTilt - state.shovel.tilt) * 0.35;

    if (state.shovel.active && pointerId === state.shovel.pointerId) {
      state.shovel.history.push({ x, y, t: now });
      while (state.shovel.history.length > 6 && now - state.shovel.history[0].t > 80) {
        state.shovel.history.shift();
      }

      const dist = Math.hypot(dx, dy);
      const surfY = SD.snow.getSurfaceY(x);
      const { vx, vy } = getVelocity();

      if (Math.hypot(vx, vy) > 190) {
        SD.snow.disturbFlakes(x, y, vx, vy, 110, 0.36);
      }

      if (
        state.shovel.load > 120 &&
        y < surfY - 8 &&
        (vy < -260 || Math.hypot(vx, vy) > 500)
      ) {
        throwSnow(vx, vy);
      } else if (dist > 1.2 && y >= surfY - 32 && state.shovel.load < state.shovel.maxLoad) {
        const maxTake = Math.min(10.5, dist * 0.62);
        const taken = SD.snow.scoopSnowAt(x, 36, maxTake);
        if (taken > 0) {
          state.shovel.load = Math.min(state.shovel.maxLoad, state.shovel.load + taken);
          if (Math.random() < 0.38) {
            SD.snow.spawnSnowParticles(x, surfY, 1, 0.35, 0);
          }
          SD.sound.playCrunch(Math.min(0.9, dist / 12));
        }
      }
    }

    state.shovel.lastX = x;
    state.shovel.lastY = y;
  }

  function onUp(e) {
    if (!state.shovel.active || (e && e.pointerId !== state.shovel.pointerId)) return;
    if (state.shovel.load > 0) {
      const { vx, vy } = getVelocity();
      throwSnow(vx, vy);
    }
    state.shovel.active = false;
    state.shovel.pointerId = null;
    if (e && e.pointerType === 'touch') {
      state.shovel.visible = false;
    }
  }

  SD.shovel = {
    getVelocity,
    throwSnow,
    onDown,
    onMove,
    onUp
  };
})();
