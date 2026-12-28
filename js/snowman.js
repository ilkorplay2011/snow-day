(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  function radiusFromVolume(vol) {
    return Math.max(CONFIG.MIN_RADIUS, Math.min(CONFIG.MAX_RADIUS, Math.sqrt(vol / Math.PI)));
  }

  function volumeFromRadius(r) {
    return Math.PI * r * r;
  }

  function createBall(x, y, r = CONFIG.MIN_RADIUS) {
    const ball = {
      id: state.nextId++,
      x,
      y,
      r,
      volume: volumeFromRadius(r),
      vx: 0,
      vy: 0,
      rot: Math.random() * Math.PI * 2,
      omega: 0,
      grounded: false,
      stackId: null,
      tier: 0,
      squash: 0,
      squashVel: 0,
      restackCooldown: 0
    };
    state.balls.push(ball);
    return ball;
  }

  function getStackById(id) {
    return state.stacks.find((s) => s.id === id) || null;
  }

  function getStackHeightAboveBase(balls) {
    const overlapFactor = balls.length >= 4 ? 0.81 : 0.84;
    let total = 0;
    for (let i = 1; i < balls.length; i++) {
      total += balls[i - 1].r * overlapFactor + balls[i].r * overlapFactor;
    }
    total += balls[balls.length - 1].r;
    return total;
  }

  function alignStackRelative(stack) {
    const overlapFactor = stack.balls.length >= 4 ? 0.81 : 0.84;
    for (let i = 1; i < stack.balls.length; i++) {
      const lower = stack.balls[i - 1];
      const upper = stack.balls[i];
      upper.x = lower.x;
      upper.y = lower.y - lower.r * overlapFactor - upper.r * overlapFactor;
    }
  }

  function alignStack(stack) {
    const base = stack.balls[0];
    base.x = Math.max(base.r, Math.min(state.width - base.r, base.x));
    base.y = SD.snow.getRestY(base.x, base.r);
    alignStackRelative(stack);
  }

  function shakeOffSnowCap(stack) {
    if (!stack || !stack.snowCap || stack.snowCap < 0.06) return;
    const head = stack.balls[stack.balls.length - 1];
    if (head) {
      const count = Math.max(4, Math.round(stack.snowCap * 10));
      SD.snow.spawnSnowParticles(head.x, head.y - head.r * 0.85, count, 0.42, 0);
    }
    stack.snowCap = 0;
  }

  function growBallFromSnow(ball, moveDist) {
    if (moveDist <= 0.5 || ball.r >= CONFIG.MAX_RADIUS) return;
    const maxTake = Math.min(1.8, moveDist * 0.11);
    const scooped = SD.snow.scoopSnowAt(ball.x, Math.max(12, ball.r * 0.85), maxTake);
    if (scooped > 0) {
      ball.volume += scooped * 2.0;
      ball.r = radiusFromVolume(ball.volume);
      if (Math.random() < 0.3) {
        SD.snow.spawnSnowParticles(ball.x, SD.snow.getSurfaceY(ball.x), 1, 0.25, 0);
      }
      SD.sound.playCrunch(Math.min(0.85, moveDist / 14));
    }
  }

  function findSnapTarget(ball) {
    if (ball.stackId !== null) return null;

    let best = null;
    let bestDist = Infinity;

    for (const stack of state.stacks) {
      if (stack.balls.length >= CONFIG.MAX_TIERS || stack.airborne) continue;
      const topBall = stack.balls[stack.balls.length - 1];
      if (topBall === ball || ball.r > topBall.r * 1.02) continue;

      const overlapFactor = stack.balls.length >= 3 ? 0.81 : 0.84;
      const targetX = topBall.x;
      const targetY = topBall.y - topBall.r * overlapFactor - ball.r * overlapFactor;
      if (targetY - ball.r < 12) continue;
      const dist = Math.hypot(ball.x - targetX, ball.y - targetY);
      const snapRadius = Math.max(42, (topBall.r + ball.r) * 0.72);
      if (dist < snapRadius && dist < bestDist) {
        bestDist = dist;
        best = { type: 'stack', stack, topBall, x: targetX, y: targetY };
      }
    }

    for (const other of state.balls) {
      if (other === ball || other.stackId !== null) continue;
      if (!other.grounded && Math.hypot(other.vx, other.vy) > 65) continue;
      if (ball.r > other.r * 1.02) continue;

      const targetX = other.x;
      const targetY = other.y - other.r * 0.84 - ball.r * 0.84;
      if (targetY - ball.r < 12) continue;
      const dist = Math.hypot(ball.x - targetX, ball.y - targetY);
      const snapRadius = Math.max(42, (other.r + ball.r) * 0.72);
      if (dist < snapRadius && dist < bestDist) {
        bestDist = dist;
        best = { type: 'ball', other, topBall: other, x: targetX, y: targetY };
      }
    }

    return best;
  }

  function attachBall(ball, target) {
    let stack;
    let isNewSnowman = false;

    if (target.type === 'ball') {
      isNewSnowman = true;
      // Each newly assembled snowman spawns with a fresh random style
      const randomStyle = SD.createRandomStyle();
      stack = {
        id: state.nextId++,
        balls: [target.other],
        anim: 0.001,
        ...randomStyle,
        snowCap: 0,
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
      target.other.stackId = stack.id;
      target.other.tier = 0;
      target.other.vx = 0;
      target.other.vy = 0;
      state.stacks.push(stack);
    } else {
      stack = target.stack;
      shakeOffSnowCap(stack);
      stack.anim = 0.001;
    }

    ball.stackId = stack.id;
    ball.tier = stack.balls.length;
    ball.x = target.x;
    ball.y = target.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.grounded = true;
    ball.squash = 0.2;
    target.topBall.squash = 0.14;
    stack.balls.push(ball);

    SD.snow.spawnSnowParticles(ball.x, ball.y + ball.r * 0.75, 8, 0.45, 0);
    if (isNewSnowman) {
      SD.sound.playChime();
      state.selectedStackId = stack.id;
      SD.ui.updateCounter(true);
      SD.ui.syncStylePopoverUI();
    } else {
      SD.sound.playCrunch(0.55);
    }
    SD.storage.scheduleSave();
  }

  function splitStackAt(stack, index) {
    const upperBalls = stack.balls.splice(index);
    const carriedStack = {
      id: state.nextId++,
      balls: upperBalls,
      anim: 1,
      hat: stack.hat,
      hatColor: stack.hatColor,
      scarf: stack.scarf,
      buttonColor: stack.buttonColor,
      nose: stack.nose,
      face: stack.face,
      arms: stack.arms,
      snowCap: 0,
      surprisedTimer: 0,
      lookX: 0,
      lookY: 0,
      windLean: 0,
      windLeanVel: 0,
      windGust: 0,
      blinkTimer: 2.5 + Math.random() * 4,
      blinkPhase: 0,
      swayPhase: stack.swayPhase,
      airborne: false,
      vx: 0,
      vy: 0
    };

    for (let i = 0; i < upperBalls.length; i++) {
      upperBalls[i].stackId = carriedStack.id;
      upperBalls[i].tier = i;
      upperBalls[i].grounded = false;
      upperBalls[i].vx = 0;
      upperBalls[i].vy = 0;
    }
    shakeOffSnowCap(stack);
    state.stacks.push(carriedStack);

    if (stack.balls.length >= 2) {
      stack.anim = 0.001;
      for (let i = 0; i < stack.balls.length; i++) stack.balls[i].tier = i;
      SD.ui.updateCounter(true);
    } else {
      if (stack.balls.length === 1) {
        const base = stack.balls[0];
        base.stackId = null;
        base.tier = 0;
        base.grounded = true;
      }
      const sIdx = state.stacks.indexOf(stack);
      if (sIdx !== -1) state.stacks.splice(sIdx, 1);
      SD.ui.updateCounter(false);
    }

    return carriedStack;
  }

  function findStackSnapTarget(carriedStack) {
    const base = carriedStack.balls[0];
    const carriedCount = carriedStack.balls.length;
    const heightAboveBase = getStackHeightAboveBase(carriedStack.balls);

    let best = null;
    let bestDist = Infinity;

    for (const other of state.stacks) {
      if (other === carriedStack || other.airborne) continue;
      if (other.balls.length + carriedCount > CONFIG.MAX_TIERS) continue;

      const otherTop = other.balls[other.balls.length - 1];
      if (base.r > otherTop.r * 1.02) continue;

      const mergedCount = other.balls.length + carriedCount;
      const overlapFactor = mergedCount >= 4 ? 0.81 : 0.84;
      const targetX = otherTop.x;
      const targetY = otherTop.y - otherTop.r * overlapFactor - base.r * overlapFactor;
      if (targetY - heightAboveBase < 12) continue;

      const dist = Math.hypot(base.x - targetX, base.y - targetY);
      const snapRadius = Math.max(46, (otherTop.r + base.r) * 0.75);
      if (dist < snapRadius && dist < bestDist) {
        bestDist = dist;
        best = { type: 'stack', stack: other, topBall: otherTop, x: targetX, y: targetY };
      }
    }

    for (const other of state.balls) {
      if (other.stackId !== null) continue;
      if (1 + carriedCount > CONFIG.MAX_TIERS) continue;
      if (!other.grounded && Math.hypot(other.vx, other.vy) > 65) continue;
      if (base.r > other.r * 1.02) continue;

      const mergedCount = 1 + carriedCount;
      const overlapFactor = mergedCount >= 4 ? 0.81 : 0.84;
      const targetX = other.x;
      const targetY = other.y - other.r * overlapFactor - base.r * overlapFactor;
      if (targetY - heightAboveBase < 12) continue;

      const dist = Math.hypot(base.x - targetX, base.y - targetY);
      const snapRadius = Math.max(46, (other.r + base.r) * 0.75);
      if (dist < snapRadius && dist < bestDist) {
        bestDist = dist;
        best = { type: 'ball', other, topBall: other, x: targetX, y: targetY };
      }
    }

    return best;
  }

  function mergeStackOntoTarget(carriedStack, target) {
    if (target.type === 'stack') {
      const dest = target.stack;
      for (const b of carriedStack.balls) {
        b.stackId = dest.id;
        b.tier = dest.balls.length;
        b.vx = 0;
        b.vy = 0;
        b.grounded = true;
        b.squash = 0.16;
        dest.balls.push(b);
      }
      const cIdx = state.stacks.indexOf(carriedStack);
      if (cIdx !== -1) state.stacks.splice(cIdx, 1);
      if (state.selectedStackId === carriedStack.id) state.selectedStackId = dest.id;

      shakeOffSnowCap(dest);
      dest.hat = carriedStack.hat;
      dest.hatColor = carriedStack.hatColor;
      dest.scarf = carriedStack.scarf;
      dest.nose = carriedStack.nose;
      dest.face = carriedStack.face;
      dest.arms = carriedStack.arms;
      dest.anim = 0.001;
      dest.airborne = false;
      dest.vx = 0;
      dest.vy = 0;
      target.topBall.squash = 0.14;
      alignStack(dest);
      SD.snow.spawnSnowParticles(target.x, target.y + carriedStack.balls[0].r * 0.7, 10, 0.5, 0);
    } else {
      const newBase = target.other;
      newBase.stackId = carriedStack.id;
      newBase.vx = 0;
      newBase.vy = 0;
      newBase.grounded = true;
      newBase.squash = 0.14;
      carriedStack.balls.unshift(newBase);
      for (let i = 0; i < carriedStack.balls.length; i++) {
        carriedStack.balls[i].tier = i;
        carriedStack.balls[i].squash = 0.16;
      }
      carriedStack.anim = 0.001;
      carriedStack.airborne = false;
      carriedStack.vx = 0;
      carriedStack.vy = 0;
      alignStack(carriedStack);
      SD.snow.spawnSnowParticles(target.x, target.y + carriedStack.balls[1].r * 0.7, 10, 0.5, 0);
    }

    SD.sound.playCrunch(0.55);
    SD.ui.updateCounter(false);
    SD.storage.scheduleSave();
  }

  function shatterAirborneStack(stack) {
    shakeOffSnowCap(stack);
    const sIdx = state.stacks.indexOf(stack);
    if (sIdx !== -1) state.stacks.splice(sIdx, 1);
    if (state.selectedStackId === stack.id) state.selectedStackId = null;

    for (let i = 0; i < stack.balls.length; i++) {
      const b = stack.balls[i];
      b.stackId = null;
      b.tier = 0;
      b.grounded = false;
      b.vx = stack.vx * 0.55 + (Math.random() - 0.5) * 140;
      b.vy = -120 - i * 45 - Math.random() * 60;
      b.squash = 0.22;
      b.restackCooldown = 0.85;
    }
    const base = stack.balls[0];
    if (base) SD.snow.spawnSnowParticles(base.x, base.y + base.r * 0.6, 14, 0.85, 0);
    SD.sound.playPoof(0.85);
    SD.ui.updateCounter(false);
    SD.storage.scheduleSave();
  }

  function detachTopBall(stack) {
    if (!stack || stack.balls.length === 0) return null;
    shakeOffSnowCap(stack);
    const topBall = stack.balls.pop();
    topBall.stackId = null;
    topBall.tier = 0;
    topBall.grounded = false;
    topBall.vx = 0;
    topBall.vy = 0;

    if (stack.balls.length >= 2) {
      stack.anim = 0.001;
    } else {
      if (stack.balls.length === 1) {
        const base = stack.balls[0];
        base.stackId = null;
        base.tier = 0;
        base.grounded = true;
      }
      const sIdx = state.stacks.indexOf(stack);
      if (sIdx !== -1) state.stacks.splice(sIdx, 1);
      if (state.selectedStackId === stack.id) state.selectedStackId = null;
      SD.ui.updateCounter(false);
    }
    SD.storage.scheduleSave();
    return topBall;
  }

  function dissolveBall(ball, burstSpeed = 0.9) {
    if (!ball) return;

    if (ball.stackId !== null) {
      const stack = getStackById(ball.stackId);
      if (stack) {
        shakeOffSnowCap(stack);
        for (const b of stack.balls) {
          const count = Math.max(12, Math.round(b.r * 0.9));
          SD.snow.spawnSnowParticles(b.x, b.y, count, burstSpeed, b.volume * 0.55);
          const idx = state.balls.indexOf(b);
          if (idx !== -1) state.balls.splice(idx, 1);
        }
        const sIdx = state.stacks.indexOf(stack);
        if (sIdx !== -1) state.stacks.splice(sIdx, 1);
        if (state.selectedStackId === stack.id) state.selectedStackId = null;
        SD.sound.playPoof(0.85);
        SD.ui.updateCounter(false);
        SD.storage.scheduleSave();
        return;
      }
    }

    const count = Math.max(12, Math.round(ball.r * 0.95));
    SD.snow.spawnSnowParticles(ball.x, ball.y, count, burstSpeed, ball.volume * 0.55);
    const idx = state.balls.indexOf(ball);
    if (idx !== -1) state.balls.splice(idx, 1);
    SD.sound.playPoof(0.7);
    SD.storage.scheduleSave();
  }

  function hitTestBall(x, y) {
    for (let i = state.balls.length - 1; i >= 0; i--) {
      const b = state.balls[i];
      if (Math.hypot(x - b.x, y - b.y) <= Math.max(b.r + 6, 18)) {
        return b;
      }
    }
    return null;
  }

  SD.snowman = {
    radiusFromVolume,
    volumeFromRadius,
    createBall,
    getStackById,
    getStackHeightAboveBase,
    alignStackRelative,
    alignStack,
    shakeOffSnowCap,
    growBallFromSnow,
    findSnapTarget,
    attachBall,
    splitStackAt,
    findStackSnapTarget,
    mergeStackOntoTarget,
    shatterAirborneStack,
    detachTopBall,
    dissolveBall,
    hitTestBall
  };
})();
