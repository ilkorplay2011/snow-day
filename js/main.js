(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  // =========================================================================
  // DOM Elements
  // =========================================================================
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const counterEl = document.getElementById('counter');
  const counterValueEl = document.getElementById('counter-value');
  const controlsEl = document.querySelector('.controls');
  const btnTool = document.getElementById('btn-tool');
  const btnWind = document.getElementById('btn-wind');
  const btnTree = document.getElementById('btn-tree');
  const btnStyle = document.getElementById('btn-style');
  const stylePopover = document.getElementById('style-popover');
  const inputHatColor = document.getElementById('input-hat-color');
  const inputScarfColor = document.getElementById('input-scarf-color');
  const inputBtnColor = document.getElementById('input-btn-color');
  const btnSky = document.getElementById('btn-sky');
  const btnSnow = document.getElementById('btn-snow');
  const snowDots = document.querySelectorAll('#snow-dots .dot');
  const btnSound = document.getElementById('btn-sound');
  const btnSave = document.getElementById('btn-save');
  const btnClear = document.getElementById('btn-clear');

  // =========================================================================
  // UI Helpers
  // =========================================================================
  function updateCounter(pop = false) {
    const count = state.stacks.length;
    counterValueEl.textContent = String(count);
    const visible = count > 0;
    counterEl.classList.toggle('is-visible', visible);
    counterEl.setAttribute('aria-hidden', String(!visible));
    if (pop && visible) {
      counterEl.classList.remove('is-pop');
      void counterEl.offsetWidth;
      counterEl.classList.add('is-pop');
      setTimeout(() => counterEl.classList.remove('is-pop'), 280);
    }
  }

  function updateToolUI() {
    const isShovel = state.tool === 'shovel';
    const isWind = state.tool === 'wind';
    btnTool.classList.toggle('is-active', isShovel);
    btnTool.setAttribute('aria-pressed', String(isShovel));
    btnTool.title = isShovel
      ? 'Shovel (S) — switch to Hand (H)'
      : 'Hand (H) — switch to Shovel (S)';
    canvas.addEventListener('contextmenu', (e) => {
    const { x, y } = getCoords(e);
    const hitTree = hitTestTree(x, y);
    if (hitTree) {
      e.preventDefault();
      removeTree(hitTree);
    }
  });

  if (btnTree) {
    btnTree.addEventListener('click', () => {
      placeTree();
    });
  }

  if (btnWind) {
      btnWind.classList.toggle('is-active', isWind);
      btnWind.setAttribute('aria-pressed', String(isWind));
      btnWind.title = isWind ? 'Wind (W) — active' : 'Wind (W)';
    }
    canvas.classList.toggle('is-shovel', isShovel);
    if (!isShovel) {
      if (state.shovel.load > 0) SD.shovel.throwSnow(0, 0);
      state.shovel.visible = false;
      state.shovel.active = false;
    }
    if (!isWind) {
      state.windTool.active = false;
      state.windTool.pointerId = null;
    }
    if (isShovel || isWind) {
      canvas.classList.remove('can-grab');
    }
  }

  function updateSkyUI() {
    const mode = CONFIG.SKY_MODES.find((m) => m.key === state.skyMode) || CONFIG.SKY_MODES[0];
    document.documentElement.setAttribute('data-sky', mode.key);
    if (btnSky) {
      btnSky.title = mode.label;
      btnSky.classList.toggle('is-active', mode.key !== 'plain');
    }
  }

  function updateSoundUI() {
    if (!btnSound) return;
    const on = SD.sound.enabled;
    btnSound.classList.toggle('is-off', !on);
    btnSound.classList.toggle('is-active', on);
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.title = on ? 'Sound: On' : 'Sound: Off';
  }

  function updateSnowUI() {
    const cfg = CONFIG.SNOW_LEVELS[state.snowLevel];
    btnSnow.title = cfg.label;
    btnSnow.classList.toggle('is-off', state.snowLevel === 0);
    snowDots.forEach((dot, idx) => {
      dot.classList.toggle('is-on', state.snowLevel > 0 && idx < state.snowLevel);
    });
  }

  function getActiveStyleTarget() {
    if (state.selectedStackId !== null) {
      const st = SD.snowman.getStackById(state.selectedStackId);
      if (st) return st;
      state.selectedStackId = null;
    }
    return state.defaultStyle;
  }

  function syncStylePopoverUI() {
    if (!stylePopover) return;
    const target = getActiveStyleTarget();
    stylePopover.querySelectorAll('[data-hat]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hat === target.hat);
    });
    stylePopover.querySelectorAll('[data-hat-color]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.hatColor === target.hatColor);
    });
    stylePopover.querySelectorAll('[data-scarf]').forEach((el) => {
      const val = el.dataset.scarf === 'none' ? null : el.dataset.scarf;
      el.classList.toggle('is-selected', val === target.scarf);
    });
    stylePopover.querySelectorAll('[data-btn-color]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.btnColor === target.buttonColor);
    });
    stylePopover.querySelectorAll('[data-nose]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.nose === (target.nose || 'carrot'));
    });
    stylePopover.querySelectorAll('[data-face]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.face === (target.face || 'smile'));
    });
    stylePopover.querySelectorAll('[data-arms]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.arms === (target.arms || 'twigs'));
    });

    if (inputHatColor && target.hatColor) {
      inputHatColor.value = target.hatColor;
      const isCustomHat = !CONFIG.HAT_COLORS.includes(target.hatColor);
      inputHatColor.parentElement.classList.toggle('is-selected', isCustomHat);
    }
    if (inputScarfColor) {
      if (target.scarf) inputScarfColor.value = target.scarf;
      const isCustomScarf = Boolean(target.scarf) && !CONFIG.SCARF_OPTIONS.includes(target.scarf);
      inputScarfColor.parentElement.classList.toggle('is-selected', isCustomScarf);
    }
    if (inputBtnColor && target.buttonColor) {
      inputBtnColor.value = target.buttonColor;
      const isCustomBtn = !CONFIG.BUTTON_COLORS.includes(target.buttonColor);
      inputBtnColor.parentElement.classList.toggle('is-selected', isCustomBtn);
    }
  }

  function setStylePopoverOpen(open) {
    state.styleOpen = open;
    if (stylePopover) {
      stylePopover.classList.toggle('is-open', open);
      stylePopover.setAttribute('aria-hidden', String(!open));
    }
    if (btnStyle) {
      btnStyle.classList.toggle('is-active', open);
      btnStyle.setAttribute('aria-expanded', String(open));
    }
    if (open) syncStylePopoverUI();
  }

  function applyRandomStyle() {
    const target = getActiveStyleTarget();
    const nextStyle = SD.createRandomStyle();
    Object.assign(target, nextStyle);
    if (target !== state.defaultStyle) {
      Object.assign(state.defaultStyle, nextStyle);
      if (target.balls) target.balls[target.balls.length - 1].squash = 0.16;
    }
    syncStylePopoverUI();
    SD.storage.scheduleSave();
  }

  SD.ui = {
    updateCounter,
    updateToolUI,
    updateSkyUI,
    updateSnowUI,
    updateSoundUI,
    syncStylePopoverUI,
    setStylePopoverOpen,
    applyRandomStyle
  };

  // =========================================================================
  // Minimalist Pine Trees (up to MAX_TREES)
  // =========================================================================
  function placeTree() {
    const margin = Math.min(120, state.width * 0.14);
    const span = Math.max(60, state.width - margin * 2);

    // Pick a clean spot spaced away from existing trees and snowmen
    let bestX = margin + Math.random() * span;
    let bestMinDist = -1;
    for (let attempt = 0; attempt < 16; attempt++) {
      const candX = margin + Math.random() * span;
      let minDist = Infinity;
      for (const t of state.trees) minDist = Math.min(minDist, Math.abs(candX - t.x));
      for (const s of state.stacks) minDist = Math.min(minDist, Math.abs(candX - s.balls[0].x));
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestX = candX;
      }
    }

    if (state.trees.length >= CONFIG.MAX_TREES) {
      state.trees.shift();
    }

    const scale = 0.88 + Math.random() * 0.24;
    const surfY = SD.snow.getSurfaceY(bestX);
    state.trees.push({
      id: state.nextId++,
      x: bestX,
      y: Math.min(state.height - 2, surfY + 6),
      scale,
      snowCap: 0.18,
      sway: 0,
      swayVel: (Math.random() > 0.5 ? 1 : -1) * 1.4
    });

    SD.snow.spawnSnowParticles(bestX, surfY - 12, 8, 0.4, 0);
    SD.sound.playTreeRustle();
    SD.storage.scheduleSave();
  }

  function hitTestTree(x, y) {
    for (let i = state.trees.length - 1; i >= 0; i--) {
      const tree = state.trees[i];
      const treeH = 96 * tree.scale;
      const relY = tree.y - y;
      if (relY >= -6 && relY <= treeH) {
        const halfW = Math.max(12, (1 - Math.max(0, relY) / treeH) * 40 * tree.scale);
        if (Math.abs(x - tree.x) <= halfW) return tree;
      }
    }
    return null;
  }

  function shakeTree(tree) {
    tree.swayVel = (tree.swayVel || 0) + (Math.random() > 0.5 ? 1 : -1) * 2.8;
    const dustCount = Math.max(6, Math.round(6 + (tree.snowCap || 0) * 16));
    tree.snowCap = Math.max(0, (tree.snowCap || 0) * 0.35);
    for (let i = 0; i < dustCount; i++) {
      state.particles.push({
        x: tree.x + (Math.random() - 0.5) * 46 * tree.scale,
        y: tree.y - (24 + Math.random() * 62) * tree.scale,
        vx: (Math.random() - 0.5) * 85,
        vy: -15 - Math.random() * 45,
        r: 1.4 + Math.random() * 1.9,
        volume: 0,
        drag: 0.96,
        alpha: 0.85
      });
    }
    SD.sound.playTreeRustle();
    SD.storage.scheduleSave();
  }

  function removeTree(tree) {
    const idx = state.trees.indexOf(tree);
    if (idx === -1) return;
    state.trees.splice(idx, 1);
    SD.snow.spawnSnowParticles(tree.x, tree.y - 36 * tree.scale, 12, 0.55, 0);
    SD.sound.playPoof(0.45);
    SD.storage.scheduleSave();
  }

  // Unlock Web Audio seamlessly on first user interaction (respecting browser autoplay policy)
  function unlockAudioOnce() {
    SD.sound.unlock();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  }
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  // =========================================================================
  // Pointer Interaction (Hand & Shovel)
  // =========================================================================
  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    const now = performance.now();

    if (state.tool === 'shovel') {
      if (state.styleOpen) setStylePopoverOpen(false);
      SD.shovel.onDown(x, y, e.pointerId, now);
      return;
    }

    if (state.tool === 'wind') {
      if (state.styleOpen) setStylePopoverOpen(false);
      state.windTool.active = true;
      state.windTool.pointerId = e.pointerId;
      state.windTool.x = x;
      state.windTool.y = y;
      state.windTool.lastX = x;
      state.windTool.lastY = y;
      state.windTool.vx = 0;
      state.windTool.vy = 0;
      state.windTool.streakTimer = 0;
      return;
    }

    const hit = SD.snowman.hitTestBall(x, y);
    const isDoubleTap =
      now - state.pointer.lastTapTime < 320 &&
      Math.hypot(x - state.pointer.lastTapX, y - state.pointer.lastTapY) < 32;

    state.pointer.lastTapTime = now;
    state.pointer.lastTapX = x;
    state.pointer.lastTapY = y;

    if (hit) {
      if (isDoubleTap) {
        if (hit.stackId !== null) {
          const stack = SD.snowman.getStackById(hit.stackId);
          if (stack) {
            const tierIdx = stack.balls.indexOf(hit);
            if (tierIdx === stack.balls.length - 1) {
              const detached = SD.snowman.detachTopBall(stack);
              SD.snowman.dissolveBall(detached, 0.95);
              return;
            }
            if (tierIdx > 0) {
              const upperStack = SD.snowman.splitStackAt(stack, tierIdx);
              SD.snowman.dissolveBall(upperStack.balls[0], 0.95);
              return;
            }
          }
        }
        SD.snowman.dissolveBall(hit, 0.95);
        return;
      }

      if (hit.stackId !== null) {
        const stack = SD.snowman.getStackById(hit.stackId);
        if (stack) {
          state.selectedStackId = stack.id;
          SD.snowman.shakeOffSnowCap(stack);
          syncStylePopoverUI();
          const tierIdx = stack.balls.indexOf(hit);
          state.pointer.active = true;
          state.pointer.id = e.pointerId;
          state.pointer.mode = 'pull-tier';
          state.pointer.ball = hit;
          state.pointer.pullStack = stack;
          state.pointer.pullIndex = tierIdx;
          state.pointer.dragStack = null;
          state.pointer.x = x;
          state.pointer.y = y;
          state.pointer.startX = x;
          state.pointer.startY = y;
          state.pointer.lastX = x;
          state.pointer.lastY = y;
          state.pointer.offsetX = hit.x - x;
          state.pointer.offsetY = hit.y - y;
          state.pointer.history = [{ x, y, t: now }];
          hit.squash = 0.1;
          canvas.classList.add('is-dragging');
          return;
        }
      }

      state.selectedStackId = null;
      if (state.styleOpen) setStylePopoverOpen(false);
      state.pointer.active = true;
      state.pointer.id = e.pointerId;
      state.pointer.mode = 'drag';
      state.pointer.ball = hit;
      state.pointer.x = x;
      state.pointer.y = y;
      state.pointer.lastX = x;
      state.pointer.lastY = y;
      state.pointer.offsetX = hit.x - x;
      state.pointer.offsetY = hit.y - y;
      state.pointer.history = [{ x, y, t: now }];
      hit.vx = 0;
      hit.vy = 0;
      hit.grounded = false;
      canvas.classList.add('is-dragging');
      return;
    }

    state.selectedStackId = null;
    if (state.styleOpen) setStylePopoverOpen(false);

    // Check clicking a pine tree (Shift+click removes it; normal click shakes snow dust off)
    const hitTree = hitTestTree(x, y);
    if (hitTree) {
      if (e.shiftKey) {
        removeTree(hitTree);
      } else {
        shakeTree(hitTree);
      }
      return;
    }

    const surfY = SD.snow.getSurfaceY(x);
    const thickness = SD.snow.getThicknessAt(x);
    if (thickness >= 2.2 && y >= surfY - 28) {
      const scooped = SD.snow.scoopSnowAt(x, 14, Math.min(thickness, 1.5));
      if (scooped > 5) {
        const initialVol = Math.max(SD.snowman.volumeFromRadius(CONFIG.MIN_RADIUS), scooped * 1.4);
        const r = SD.snowman.radiusFromVolume(initialVol);
        const ball = SD.snowman.createBall(x, SD.snow.getRestY(x, r), r);
        ball.volume = initialVol;
        ball.grounded = true;

        state.pointer.active = true;
        state.pointer.id = e.pointerId;
        state.pointer.mode = 'roll';
        state.pointer.ball = ball;
        state.pointer.x = x;
        state.pointer.y = y;
        state.pointer.lastX = x;
        state.pointer.lastY = y;
        state.pointer.offsetX = 0;
        state.pointer.offsetY = 0;
        state.pointer.history = [{ x, y, t: now }];
        canvas.classList.add('is-dragging');
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = getCoords(e);
    const now = performance.now();
    state.cursor.x = x;
    state.cursor.y = y;
    state.cursor.active = true;

    if (state.tool === 'shovel') {
      SD.shovel.onMove(x, y, e.pointerId, now);
      return;
    }

    if (state.tool === 'wind') {
      if (state.windTool.active && e.pointerId === state.windTool.pointerId) {
        const dx = x - state.windTool.lastX;
        const dy = y - state.windTool.lastY;
        state.windTool.vx = state.windTool.vx * 0.45 + dx * 38;
        state.windTool.vy = state.windTool.vy * 0.45 + dy * 38;
        state.windTool.x = x;
        state.windTool.y = y;
        state.windTool.lastX = x;
        state.windTool.lastY = y;
      }
      return;
    }

    if (!state.pointer.active) {
      canvas.classList.toggle('can-grab', Boolean(SD.snowman.hitTestBall(x, y)));
      return;
    }
    if (e.pointerId !== state.pointer.id) return;

    const dx = x - state.pointer.lastX;
    const dy = y - state.pointer.lastY;
    const ball = state.pointer.ball;
    if (!ball) return;

    if (state.pointer.mode === 'pull-tier') {
      if (Math.hypot(x - state.pointer.startX, y - state.pointer.startY) >= 7) {
        const stack = state.pointer.pullStack;
        const idx = state.pointer.pullIndex;
        state.pointer.pullStack = null;
        state.pointer.pullIndex = -1;

        if (stack && idx === stack.balls.length - 1) {
          SD.snowman.detachTopBall(stack);
          state.pointer.mode = 'drag';
          SD.snow.spawnSnowParticles(ball.x, ball.y + ball.r * 0.75, 5, 0.35, 0);
        } else if (stack && idx > 0 && idx < stack.balls.length - 1) {
          const carried = SD.snowman.splitStackAt(stack, idx);
          state.pointer.dragStack = carried;
          state.pointer.ball = carried.balls[0];
          state.pointer.mode = 'drag-stack';
          SD.snow.spawnSnowParticles(ball.x, ball.y + ball.r * 0.75, 7, 0.4, 0);
        } else if (stack && idx === 0) {
          stack.airborne = false;
          stack.vx = 0;
          stack.vy = 0;
          state.pointer.dragStack = stack;
          state.pointer.ball = stack.balls[0];
          state.pointer.mode = 'drag-stack';
          SD.snow.spawnSnowParticles(ball.x, ball.y + ball.r * 0.75, 6, 0.35, 0);
        }
      } else {
        state.pointer.lastX = x;
        state.pointer.lastY = y;
        state.pointer.x = x;
        state.pointer.y = y;
        return;
      }
    }

    if (state.pointer.mode === 'drag-stack' && state.pointer.dragStack) {
      const stack = state.pointer.dragStack;
      const base = stack.balls[0];
      const topHeight = SD.snowman.getStackHeightAboveBase(stack.balls);
      base.x = Math.max(base.r, Math.min(state.width - base.r, x + state.pointer.offsetX));
      base.y = Math.max(topHeight + 8, Math.min(state.height - base.r, y + state.pointer.offsetY));
      SD.snowman.alignStackRelative(stack);
    }

    if (state.pointer.mode === 'roll') {
      const surfY = SD.snow.getSurfaceY(x);
      if (y < surfY - ball.r - 30) {
        state.pointer.mode = 'drag';
        state.pointer.offsetX = 0;
        state.pointer.offsetY = 0;
      } else {
        ball.x = Math.max(ball.r, Math.min(state.width - ball.r, x));
        ball.y = SD.snow.getRestY(ball.x, ball.r);
        ball.grounded = true;
        ball.rot += dx / Math.max(10, ball.r);
        SD.snowman.growBallFromSnow(ball, Math.abs(dx));
      }
    }

    if (state.pointer.mode === 'drag') {
      ball.x = Math.max(ball.r, Math.min(state.width - ball.r, x + state.pointer.offsetX));
      ball.y = Math.max(ball.r, Math.min(state.height - ball.r, y + state.pointer.offsetY));

      const surfY = SD.snow.getSurfaceY(ball.x);
      const thickness = SD.snow.getThicknessAt(ball.x);
      const touchingSnow = ball.y + ball.r >= surfY - 4;
      const horizDist = Math.abs(dx);

      if (touchingSnow && thickness > 0.35 && horizDist > 0.5 && dy >= -10) {
        ball.rot += dx / Math.max(10, ball.r);
        SD.snowman.growBallFromSnow(ball, horizDist);
      } else {
        ball.rot += dx * 0.024;
      }
    }

    state.pointer.history.push({ x, y, t: now });
    while (state.pointer.history.length > 6 && now - state.pointer.history[0].t > 90) {
      state.pointer.history.shift();
    }

    state.pointer.lastX = x;
    state.pointer.lastY = y;
    state.pointer.x = x;
    state.pointer.y = y;
  });

  function releasePointer(e) {
    if (state.tool === 'shovel') {
      SD.shovel.onUp(e);
      return;
    }

    if (state.tool === 'wind') {
      if (!state.windTool.active || (e && e.pointerId !== state.windTool.pointerId)) return;
      state.windTool.active = false;
      state.windTool.pointerId = null;
      SD.storage.scheduleSave();
      return;
    }

    if (!state.pointer.active || (e && e.pointerId !== state.pointer.id)) return;
    const ball = state.pointer.ball;

    if (ball) {
      if (state.pointer.mode === 'pull-tier') {
        if (state.pointer.pullStack) {
          state.pointer.pullStack.balls.forEach((b) => {
            b.squash = 0.14;
          });
        }
      } else if (state.pointer.mode === 'drag-stack' && state.pointer.dragStack) {
        const carried = state.pointer.dragStack;
        const snap = SD.snowman.findStackSnapTarget(carried);
        if (snap) {
          SD.snowman.mergeStackOntoTarget(carried, snap);
        } else {
          let vx = 0;
          let vy = 0;
          const hist = state.pointer.history;
          if (hist.length >= 2) {
            const first = hist[0];
            const last = hist[hist.length - 1];
            const dt = Math.max(0.016, (last.t - first.t) / 1000);
            vx = Math.max(-1100, Math.min(1100, ((last.x - first.x) / dt) * 0.75));
            vy = Math.max(-1100, Math.min(1100, ((last.y - first.y) / dt) * 0.75));
          }
          carried.airborne = true;
          carried.vx = vx;
          carried.vy = vy;
        }
      } else {
        const snap = SD.snowman.findSnapTarget(ball);
        if (snap) {
          SD.snowman.attachBall(ball, snap);
        } else if (state.pointer.mode === 'drag') {
          const hist = state.pointer.history;
          if (hist.length >= 2) {
            const first = hist[0];
            const last = hist[hist.length - 1];
            const dt = Math.max(0.016, (last.t - first.t) / 1000);
            ball.vx = Math.max(-1250, Math.min(1250, ((last.x - first.x) / dt) * 0.8));
            ball.vy = Math.max(-1250, Math.min(1250, ((last.y - first.y) / dt) * 0.8));
          }
        } else {
          ball.vx = 0;
          ball.vy = 0;
        }
      }
    }

    state.pointer.active = false;
    state.pointer.id = null;
    state.pointer.mode = null;
    state.pointer.ball = null;
    state.pointer.pullStack = null;
    state.pointer.pullIndex = -1;
    state.pointer.dragStack = null;
    canvas.classList.remove('is-dragging');
    SD.storage.scheduleSave();
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('pointerleave', () => {
    state.cursor.active = false;
    if (!state.shovel.active) state.shovel.visible = false;
  });

  if (controlsEl) {
    controlsEl.addEventListener('pointerenter', () => {
      if (!state.shovel.active) state.shovel.visible = false;
    });
  }
  if (stylePopover) {
    stylePopover.addEventListener('pointerenter', () => {
      if (!state.shovel.active) state.shovel.visible = false;
    });
  }

  // =========================================================================
  // Toolbar, Popover & Keyboard Shortcuts
  // =========================================================================
  btnTool.addEventListener('click', () => {
    state.tool = state.tool === 'shovel' ? 'hand' : 'shovel';
    updateToolUI();
  });

  canvas.addEventListener('contextmenu', (e) => {
    const { x, y } = getCoords(e);
    const hitTree = hitTestTree(x, y);
    if (hitTree) {
      e.preventDefault();
      removeTree(hitTree);
    }
  });

  if (btnTree) {
    btnTree.addEventListener('click', () => {
      placeTree();
    });
  }

  if (btnWind) {
    btnWind.addEventListener('click', () => {
      state.tool = state.tool === 'wind' ? 'hand' : 'wind';
      updateToolUI();
    });
  }

  if (btnStyle) {
    btnStyle.addEventListener('click', (e) => {
      e.stopPropagation();
      setStylePopoverOpen(!state.styleOpen);
    });
  }

  if (stylePopover) {
    stylePopover.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.random) {
        applyRandomStyle();
        return;
      }

      const target = getActiveStyleTarget();
      if (btn.dataset.hat) {
        target.hat = btn.dataset.hat;
        if (target !== state.defaultStyle) state.defaultStyle.hat = target.hat;
      } else if (btn.dataset.hatColor) {
        target.hatColor = btn.dataset.hatColor;
        if (target.hat === 'none') target.hat = 'beanie';
        if (target !== state.defaultStyle) state.defaultStyle.hatColor = target.hatColor;
      } else if (btn.dataset.scarf) {
        target.scarf = btn.dataset.scarf === 'none' ? null : btn.dataset.scarf;
        if (target !== state.defaultStyle) state.defaultStyle.scarf = target.scarf;
      } else if (btn.dataset.btnColor) {
        target.buttonColor = btn.dataset.btnColor;
        if (target !== state.defaultStyle) state.defaultStyle.buttonColor = target.buttonColor;
      } else if (btn.dataset.nose) {
        target.nose = btn.dataset.nose;
        if (target !== state.defaultStyle) state.defaultStyle.nose = target.nose;
      } else if (btn.dataset.face) {
        target.face = btn.dataset.face;
        if (target !== state.defaultStyle) state.defaultStyle.face = target.face;
      } else if (btn.dataset.arms) {
        target.arms = btn.dataset.arms;
        if (target !== state.defaultStyle) state.defaultStyle.arms = target.arms;
      }

      if (target !== state.defaultStyle && target.balls) {
        target.balls[target.balls.length - 1].squash = 0.14;
      }
      syncStylePopoverUI();
      SD.storage.scheduleSave();
    });
  }

  function bindColorPicker(inputEl, prop, ensureHat = false) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => {
      const val = inputEl.value;
      const target = getActiveStyleTarget();
      target[prop] = val;
      if (ensureHat && target.hat === 'none') {
        target.hat = 'beanie';
        if (target !== state.defaultStyle) state.defaultStyle.hat = 'beanie';
      }
      if (target !== state.defaultStyle) {
        state.defaultStyle[prop] = val;
      }
      syncStylePopoverUI();
      SD.storage.scheduleSave();
    });
  }

  bindColorPicker(inputHatColor, 'hatColor', true);
  bindColorPicker(inputScarfColor, 'scarf', false);
  bindColorPicker(inputBtnColor, 'buttonColor', false);

  if (btnSky) {
    btnSky.addEventListener('click', () => {
      const idx = CONFIG.SKY_MODES.findIndex((m) => m.key === state.skyMode);
      const next = CONFIG.SKY_MODES[(idx + 1) % CONFIG.SKY_MODES.length];
      state.skyMode = next.key;
      updateSkyUI();
      SD.storage.scheduleSave();
    });
  }

  btnSnow.addEventListener('click', () => {
    state.snowLevel = (state.snowLevel + 1) % CONFIG.SNOW_LEVELS.length;
    updateSnowUI();
    SD.snow.syncFlakes();
    SD.storage.scheduleSave();
  });

  if (btnSound) {
    btnSound.addEventListener('click', () => {
      const next = !SD.sound.enabled;
      SD.sound.setEnabled(next);
      updateSoundUI();
      SD.storage.scheduleSave();
    });
  }

  btnSave.addEventListener('click', () => {
    const prevShovelVisible = state.shovel.visible;
    const prevStyleOpen = state.styleOpen;
    state.shovel.visible = false;
    state.styleOpen = false;
    SD.render(ctx);
    const dataUrl = canvas.toDataURL('image/png');
    state.shovel.visible = prevShovelVisible;
    state.styleOpen = prevStyleOpen;
    SD.render(ctx);

    const link = document.createElement('a');
    link.download = `snow-day-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  });

  btnClear.addEventListener('click', () => {
    state.balls = [];
    state.stacks = [];
    state.trees = [];
    state.particles = [];
    state.selectedStackId = null;
    state.shovel.load = 0;
    SD.snow.initHeightmap(false);
    updateCounter(false);
    syncStylePopoverUI();
    SD.storage.clearSaved();
  });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    if (e.code === 'KeyH' || e.code === 'Digit1') {
      state.tool = 'hand';
      updateToolUI();
    } else if (e.code === 'KeyS' || e.code === 'Digit2') {
      state.tool = 'shovel';
      updateToolUI();
    } else if (e.code === 'KeyW' || e.code === 'Digit3') {
      state.tool = 'wind';
      updateToolUI();
    } else if (e.code === 'KeyT') {
      placeTree();
    } else if (e.code === 'KeyC') {
      setStylePopoverOpen(!state.styleOpen);
    } else if (e.code === 'KeyR') {
      applyRandomStyle();
    }
  });

  // =========================================================================
  // Resize & Main 60 FPS Loop
  // =========================================================================
  function handleResize(isInitial = false) {
    const prevW = state.width || window.innerWidth;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    SD.snow.initHeightmap(!isInitial);

    if (!isInitial && prevW > 0) {
      const scaleX = state.width / prevW;
      for (const b of state.balls) {
        if (b.stackId === null) {
          b.x = Math.max(b.r, Math.min(state.width - b.r, b.x * scaleX));
          const restY = SD.snow.getRestY(b.x, b.r);
          if (b.grounded || b.y > restY) b.y = restY;
        }
      }
      for (const stack of state.stacks) {
        const base = stack.balls[0];
        base.x = Math.max(base.r, Math.min(state.width - base.r, base.x * scaleX));
        SD.snowman.alignStack(stack);
      }
      for (const tree of state.trees) {
        tree.x = Math.max(44, Math.min(state.width - 44, tree.x * scaleX));
        tree.y = Math.min(state.height - 2, SD.snow.getSurfaceY(tree.x) + 6);
      }
    }

    SD.snow.syncFlakes();
  }

  window.addEventListener('resize', () => handleResize(false));

  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    SD.physics.update(dt);
    SD.render(ctx);
    requestAnimationFrame(loop);
  }

  updateToolUI();
  updateSkyUI();
  updateSnowUI();
  updateSoundUI();
  syncStylePopoverUI();
  handleResize(true);
  SD.storage.loadSaved();
  requestAnimationFrame(loop);
})();
