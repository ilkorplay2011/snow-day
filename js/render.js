(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  let snowGrainPattern = null;

  function getSnowGrainPattern(ctx) {
    if (snowGrainPattern) return snowGrainPattern;
    const tile = document.createElement('canvas');
    tile.width = 128;
    tile.height = 128;
    const tctx = tile.getContext('2d');

    // Fine velvety matte snow powder texture (micro-speckles like real fresh snow)
    for (let i = 0; i < 900; i++) {
      const gx = Math.random() * 128;
      const gy = Math.random() * 128;
      const gr = 0.45 + Math.random() * 0.85;
      const isLight = Math.random() > 0.48;
      tctx.fillStyle = isLight
        ? `rgba(255, 255, 255, ${(0.22 + Math.random() * 0.32).toFixed(3)})`
        : `rgba(166, 188, 220, ${(0.07 + Math.random() * 0.13).toFixed(3)})`;
      tctx.fillRect(gx, gy, gr, gr);
    }

    snowGrainPattern = ctx.createPattern(tile, 'repeat');
    return snowGrainPattern;
  }

  const SKY_STARS = [
    { nx: 0.08, ny: 0.14, r: 1.0, p: 0.4 },
    { nx: 0.19, ny: 0.09, r: 1.3, p: 1.7 },
    { nx: 0.27, ny: 0.21, r: 0.9, p: 2.9 },
    { nx: 0.36, ny: 0.12, r: 1.1, p: 0.8 },
    { nx: 0.44, ny: 0.26, r: 0.8, p: 4.1 },
    { nx: 0.53, ny: 0.08, r: 1.2, p: 2.2 },
    { nx: 0.62, ny: 0.19, r: 0.9, p: 5.0 },
    { nx: 0.71, ny: 0.11, r: 1.3, p: 1.1 },
    { nx: 0.78, ny: 0.27, r: 0.85, p: 3.4 },
    { nx: 0.86, ny: 0.15, r: 1.1, p: 0.2 },
    { nx: 0.92, ny: 0.24, r: 0.9, p: 2.6 },
    { nx: 0.14, ny: 0.31, r: 0.85, p: 4.8 },
    { nx: 0.48, ny: 0.34, r: 0.8, p: 1.5 },
    { nx: 0.66, ny: 0.33, r: 1.0, p: 3.9 },
    { nx: 0.83, ny: 0.36, r: 0.85, p: 5.5 },
    { nx: 0.31, ny: 0.06, r: 1.0, p: 2.1 }
  ];

  const SKY_CLOUDS = [
    { nx: 0.22, ny: 0.19, scale: 1.0, speed: 3.2 },
    { nx: 0.62, ny: 0.14, scale: 0.82, speed: 2.2 },
    { nx: 0.84, ny: 0.26, scale: 0.68, speed: 1.8 }
  ];

  function drawSoftCloud(ctx, x, y, scale, fillStyle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.arc(-28, 6, 18, 0, Math.PI * 2);
    ctx.arc(-6, -2, 24, 0, Math.PI * 2);
    ctx.arc(20, 2, 20, 0, Math.PI * 2);
    ctx.arc(36, 9, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx) {
    const w = state.width;
    const h = state.height;
    const mode = state.skyMode || 'plain';

    if (mode === 'plain') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (mode === 'day') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#eef5fc');
      grad.addColorStop(0.55, '#f8fbff');
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Minimalist pale winter sun
      const sx = w * 0.16;
      const sy = Math.max(66, h * 0.15);
      const sr = Math.min(26, Math.max(18, w * 0.02));
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 4.2);
      halo.addColorStop(0, 'rgba(255, 248, 224, 0.72)');
      halo.addColorStop(0.5, 'rgba(255, 250, 236, 0.22)');
      halo.addColorStop(1, 'rgba(255, 250, 236, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();

      // Gentle drifting semi-transparent clouds
      for (const c of SKY_CLOUDS) {
        const cx = ((c.nx * w + state.time * c.speed) % (w + 180)) - 90;
        drawSoftCloud(ctx, cx, c.ny * h, c.scale, 'rgba(255, 255, 255, 0.72)');
      }
      return;
    }

    if (mode === 'dusk') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#7890b0');
      grad.addColorStop(0.52, '#a4b9d4');
      grad.addColorStop(1, '#d3e0ef');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    // mode === 'moon'
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#273854');
    grad.addColorStop(0.56, '#3d5376');
    grad.addColorStop(1, '#617a9e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle twinkling stars
    for (const s of SKY_STARS) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.time * 1.1 + s.p));
      ctx.fillStyle = `rgba(236, 244, 255, ${(tw * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.nx * w, s.ny * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Minimalist crescent moon with soft lunar halo
    const mx = w * 0.16;
    const my = Math.max(68, h * 0.15);
    const mr = Math.min(26, Math.max(18, w * 0.02));
    const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.0);
    halo.addColorStop(0, 'rgba(247, 242, 218, 0.28)');
    halo.addColorStop(0.55, 'rgba(195, 216, 245, 0.08)');
    halo.addColorStop(1, 'rgba(195, 216, 245, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#f8f3de';
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    ctx.fillStyle = '#2d405f';
    ctx.beginPath();
    ctx.arc(mx + mr * 0.42, my - mr * 0.16, mr * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft evening clouds
    for (const c of SKY_CLOUDS) {
      const cx = ((c.nx * w + state.time * c.speed) % (w + 180)) - 90;
      drawSoftCloud(ctx, cx, c.ny * h, c.scale, 'rgba(196, 214, 238, 0.14)');
    }
  }

  function sampleSmoothedHeight(idx) {
    const cols = state.cols;
    const i_2 = Math.max(0, idx - 2);
    const i_1 = Math.max(0, idx - 1);
    const i0 = Math.min(cols - 1, idx);
    const i1 = Math.min(cols - 1, idx + 1);
    const i2 = Math.min(cols - 1, idx + 2);
    return (
      (state.heights[i_2] +
        state.heights[i_1] * 2 +
        state.heights[i0] * 3 +
        state.heights[i1] * 2 +
        state.heights[i2]) /
      9
    );
  }

  function traceSmoothDriftCrest(ctx, stride, offsetX = 0, heightScale = 1, offsetY = 0) {
    const h = state.height;
    const cols = state.cols;
    const sampleY = (idx) => h - sampleSmoothedHeight(idx) * heightScale + offsetY;

    ctx.moveTo(0, sampleY(0));
    let prevX = 0;
    let prevY = sampleY(0);
    for (let i = stride; i < cols; i += stride) {
      const x = i * CONFIG.STEP + offsetX;
      const y = sampleY(i);
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
      prevX = x;
      prevY = y;
    }
    ctx.lineTo(state.width, sampleY(cols - 1));
  }

  function drawSnowdrift(ctx) {
    const h = state.height;
    const w = state.width;
    const cols = state.cols;
    if (cols < 2) return;

    let maxH = 0;
    for (let i = 0; i < cols; i++) {
      if (state.heights[i] > maxH) maxH = state.heights[i];
    }
    if (maxH <= 0.2) return;

    const stride = 2;
    const topY = Math.max(0, h - maxH - 18);
    const grain = getSnowGrainPattern(ctx);

    // 0. Subtle secondary back-ridge derived from real accumulated snow (gives layered 3D depth)
    if (maxH > 10) {
      ctx.save();
      ctx.beginPath();
      traceSmoothDriftCrest(ctx, 4, -18, 1.07, -3);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();

      const backGrad = ctx.createLinearGradient(0, topY, 0, h);
      backGrad.addColorStop(0, '#eef4fc');
      backGrad.addColorStop(0.5, '#e2ecf9');
      backGrad.addColorStop(1, '#d6e3f5');
      ctx.fillStyle = backGrad;
      ctx.fill();

      if (grain) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = grain;
        ctx.fillRect(0, topY, w, h - topY);
        ctx.restore();
      }

      ctx.beginPath();
      traceSmoothDriftCrest(ctx, 4, -18, 1.07, -3);
      ctx.strokeStyle = 'rgba(202, 218, 238, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 1. Main foreground snowdrift body
    ctx.save();
    ctx.beginPath();
    traceSmoothDriftCrest(ctx, stride);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const driftGrad = ctx.createLinearGradient(0, topY, 0, h);
    driftGrad.addColorStop(0, '#ffffff');
    driftGrad.addColorStop(0.24, '#f6faff');
    driftGrad.addColorStop(0.68, '#e8f1fb');
    driftGrad.addColorStop(1, '#d8e6f6');
    ctx.fillStyle = driftGrad;
    ctx.fill();

    // 2. Clip interior for real-time 3D directional slope shading & powder grain
    ctx.save();
    ctx.clip();

    // Directional top-left lighting: left slopes catch bright light, right slopes cast soft cool-blue 3D volume
    const segStep = 3;
    const dxPx = segStep * CONFIG.STEP;
    for (let i = 0; i < cols - segStep; i += segStep) {
      const x0 = i * CONFIG.STEP;
      const x1 = (i + segStep) * CONFIG.STEP;
      const h0 = sampleSmoothedHeight(i);
      const h1 = sampleSmoothedHeight(i + segStep);
      if (h0 < 1.5 && h1 < 1.5) continue;

      const y0 = h - h0;
      const y1 = h - h1;
      const slope = (y1 - y0) / dxPx; // >0 = right-facing shadowed slope, <0 = sunlit left slope
      const depthSpan = Math.max(26, Math.min(115, (h0 + h1) * 0.55));

      if (slope > 0.03) {
        // Right-facing shadowed snow facet
        const shadeAlpha = Math.min(0.42, slope * 0.55);
        const slant = Math.min(42, depthSpan * 0.42);
        const fGrad = ctx.createLinearGradient(x0, y0, x0 + slant, y0 + depthSpan);
        fGrad.addColorStop(0, `rgba(182, 202, 232, ${shadeAlpha.toFixed(3)})`);
        fGrad.addColorStop(0.55, `rgba(196, 214, 238, ${(shadeAlpha * 0.45).toFixed(3)})`);
        fGrad.addColorStop(1, 'rgba(196, 214, 238, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(x0 - 1, y0);
        ctx.lineTo(x1 + 1, y1);
        ctx.lineTo(x1 + slant + 1, y1 + depthSpan);
        ctx.lineTo(x0 + slant - 1, y0 + depthSpan);
        ctx.closePath();
        ctx.fill();
      } else if (slope < -0.03) {
        // Left-facing sunlit snow highlight facet
        const lightAlpha = Math.min(0.68, -slope * 0.85);
        const fGrad = ctx.createLinearGradient(x0, y0, x0 - 10, y0 + depthSpan * 0.65);
        fGrad.addColorStop(0, `rgba(255, 255, 255, ${lightAlpha.toFixed(3)})`);
        fGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(x0 - 1, y0);
        ctx.lineTo(x1 + 1, y1);
        ctx.lineTo(x1 + 1, y1 + depthSpan * 0.65);
        ctx.lineTo(x0 - 1, y0 + depthSpan * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Soft ambient inner rim shadow right below the crest for pillowy curvature
    ctx.beginPath();
    traceSmoothDriftCrest(ctx, stride);
    ctx.strokeStyle = 'rgba(184, 204, 232, 0.34)';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(176, 198, 228, 0.42)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.stroke();

    // Matte powdery snow grain overlay
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(0, topY, w, h - topY);
    }
    ctx.restore();

    // 3. Crisp, delicate cool-blue border along the foreground crest
    ctx.beginPath();
    traceSmoothDriftCrest(ctx, stride);
    ctx.strokeStyle = '#c8d8ee';
    ctx.lineWidth = 1.35;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }

  function drawSnowball(ctx, b) {
    const sx = 1 + b.squash * 0.42;
    const sy = 1 - b.squash * 0.34;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(sx, sy);

    // Soft cool-blue ground shadow
    if (b.grounded && b.tier === 0) {
      const shGrad = ctx.createRadialGradient(0, b.r * 0.84, b.r * 0.1, 0, b.r * 0.84, b.r * 0.98);
      shGrad.addColorStop(0, 'rgba(156, 182, 214, 0.26)');
      shGrad.addColorStop(1, 'rgba(156, 182, 214, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(0, b.r * 0.84, b.r * 0.98, b.r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.32, b.r * 0.08, 0, 0, b.r * 1.05);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.58, '#f2f7fe');
    grad.addColorStop(1, '#dce7f6');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle powdery snow grain inside the snowball
    const grain = getSnowGrainPattern(ctx);
    if (grain) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.clip();
      ctx.rotate(b.rot);
      ctx.fillStyle = grain;
      ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2);
      ctx.restore();
    }

    ctx.strokeStyle = '#c4d5eb';
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.restore();
  }

  function drawSnowArc(ctx, cx, cy, arcR, startA, endA, thickness) {
    ctx.save();
    ctx.fillStyle = '#f6faff';
    ctx.strokeStyle = 'rgba(176, 198, 222, 0.52)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR + thickness, startA, endA);
    ctx.arc(cx, cy, Math.max(1, arcR - thickness * 0.18), endA, startA, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFlatSnowCap(ctx, yTop, halfW, height) {
    ctx.save();
    ctx.fillStyle = '#f6faff';
    ctx.strokeStyle = 'rgba(176, 198, 222, 0.52)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-halfW, yTop + 0.5);
    ctx.quadraticCurveTo(-halfW, yTop - height, 0, yTop - height);
    ctx.quadraticCurveTo(halfW, yTop - height, halfW, yTop + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMitten(ctx, x, y, r, color, mirror = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mirror, 1);
    const mw = Math.max(4.5, r * 0.24);
    const mh = Math.max(5.5, r * 0.3);

    // Mitten body
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(47, 58, 71, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(mw * 0.3, 0, mh * 0.65, mw * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small thumb
    ctx.beginPath();
    ctx.ellipse(mw * 0.12, -mw * 0.45, mw * 0.32, mw * 0.22, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White knit cuff
    ctx.fillStyle = '#f8fbff';
    ctx.strokeStyle = 'rgba(166, 188, 212, 0.65)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.roundRect(-mw * 0.42, -mw * 0.5, mw * 0.46, mw * 1.0, mw * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSnowmanArms(ctx, stack, armBall, s) {
    const armsType = stack.arms || 'twigs';
    if (armsType === 'none') return;

    const wave = Math.sin(stack.swayPhase) * (armsType === 'up' ? 0.14 : 0.09);
    const baseAngle = armsType === 'up' ? 0.96 : 0.42;
    const mittenColor = stack.scarf || stack.hatColor || '#c95b5b';

    ctx.strokeStyle = '#7c624c';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.8, armBall.r * 0.095);

    // Left twig
    ctx.save();
    ctx.translate(armBall.x - armBall.r * 0.86, armBall.y - armBall.r * 0.08);
    ctx.rotate(-baseAngle + wave);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-armBall.r * 0.88, -armBall.r * 0.32);
    if (armsType !== 'mittens') {
      ctx.moveTo(-armBall.r * 0.6, -armBall.r * 0.22);
      ctx.lineTo(-armBall.r * 0.78, -armBall.r * 0.48);
    }
    ctx.stroke();
    if (armsType === 'mittens') {
      drawMitten(ctx, -armBall.r * 0.88, -armBall.r * 0.32, armBall.r, mittenColor, -1);
    }
    ctx.restore();

    // Right twig (with optional mittens or minimalist broom)
    ctx.save();
    ctx.translate(armBall.x + armBall.r * 0.86, armBall.y - armBall.r * 0.08);
    ctx.rotate(baseAngle - wave);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(armBall.r * 0.88, -armBall.r * 0.32);
    if (armsType !== 'mittens') {
      ctx.moveTo(armBall.r * 0.6, -armBall.r * 0.22);
      ctx.lineTo(armBall.r * 0.78, -armBall.r * 0.48);
    }
    ctx.stroke();

    if (armsType === 'mittens') {
      drawMitten(ctx, armBall.r * 0.88, -armBall.r * 0.32, armBall.r, mittenColor, 1);
    } else if (armsType === 'broom') {
      ctx.save();
      ctx.translate(armBall.r * 0.68, -armBall.r * 0.25);
      ctx.rotate(-(baseAngle - wave) + 0.16);
      const hLen = Math.max(38, armBall.r * 2.1);
      ctx.strokeStyle = '#9c7f62';
      ctx.lineWidth = Math.max(2, armBall.r * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -hLen * 0.58);
      ctx.lineTo(0, hLen * 0.48);
      ctx.stroke();

      const topY = -hLen * 0.58;
      const bw = Math.max(8, armBall.r * 0.42);
      const bh = Math.max(13, armBall.r * 0.62);
      ctx.fillStyle = '#c8a66e';
      ctx.strokeStyle = '#9e7e4c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.32, topY + 2);
      ctx.lineTo(-bw * 0.85, topY - bh);
      ctx.lineTo(bw * 0.85, topY - bh);
      ctx.lineTo(bw * 0.32, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = stack.hatColor || '#7c624c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.38, topY);
      ctx.lineTo(bw * 0.38, topY);
      ctx.stroke();
      ctx.restore();
    } else if (armsType === 'lantern') {
      // Hanging minimalist lantern with warm golden radial glow
      ctx.save();
      ctx.translate(armBall.r * 0.86, -armBall.r * 0.31);
      ctx.rotate(-(baseAngle - wave));
      const gustAmp = (stack.windGust || 0) * 0.24;
      const swing = Math.sin(stack.swayPhase * 1.15) * (0.08 + gustAmp) - (stack.windLean || 0) * 1.45;
      ctx.rotate(swing);

      const lw = Math.max(8, armBall.r * 0.38);
      const lh = Math.max(11, armBall.r * 0.5);
      const cy = lh * 0.72;
      const isEvening = state.skyMode === 'dusk' || state.skyMode === 'moon';
      const pulse = 1 + Math.sin(state.time * 2.4 + stack.swayPhase) * 0.05;
      const glowR = armBall.r * (isEvening ? 3.2 : 2.1) * pulse;
      const glowA = isEvening ? 0.58 : 0.28;

      // Soft golden radial glow (no harsh edges)
      const glow = ctx.createRadialGradient(0, cy, lw * 0.15, 0, cy, glowR);
      glow.addColorStop(0, `rgba(255, 226, 142, ${glowA.toFixed(3)})`);
      glow.addColorStop(0.42, `rgba(255, 206, 108, ${(glowA * 0.38).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 206, 108, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny handle ring
      ctx.strokeStyle = '#3f4d5c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, lh * 0.1, lw * 0.24, Math.PI, 0);
      ctx.stroke();

      // Lantern warm glass pane
      const glassGrad = ctx.createRadialGradient(0, cy, 1, 0, cy, lh * 0.6);
      glassGrad.addColorStop(0, '#fff7d1');
      glassGrad.addColorStop(0.65, '#ffd878');
      glassGrad.addColorStop(1, '#e8a840');
      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = '#3f4d5c';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.roundRect(-lw * 0.48, lh * 0.24, lw * 0.96, lh * 0.92, lw * 0.16);
      ctx.fill();
      ctx.stroke();

      // Top cap & bottom base
      ctx.fillStyle = '#3f4d5c';
      ctx.beginPath();
      ctx.roundRect(-lw * 0.62, lh * 0.16, lw * 1.24, lh * 0.16, 1.5);
      ctx.roundRect(-lw * 0.6, lh * 1.1, lw * 1.2, lh * 0.16, 1.5);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSnowmanFace(ctx, stack, r) {
    const faceType = stack.surprisedTimer > 0 ? 'surprised' : stack.face || 'smile';
    const noseType = stack.nose || 'carrot';
    const eyeX = r * 0.3;
    const eyeY = -r * 0.18;
    const eyeR = Math.max(1.5, r * 0.1);
    const eyeScaleY = stack.blinkPhase > 0.3 ? 0.18 : 1;
    const lookX = faceType === 'shades' ? 0 : stack.lookX || 0;
    const lookY = faceType === 'shades' ? 0 : stack.lookY || 0;

    if (faceType === 'happy') {
      ctx.fillStyle = 'rgba(235, 138, 148, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.44, r * 0.08, r * 0.17, r * 0.11, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.44, r * 0.08, r * 0.17, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2f3a47';
    ctx.strokeStyle = '#2f3a47';
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * eyeX + lookX, eyeY + lookY);
      if (faceType === 'happy' && eyeScaleY > 0.5) {
        ctx.lineWidth = Math.max(1.4, r * 0.08);
        ctx.beginPath();
        ctx.arc(0, eyeR * 0.35, eyeR * 1.05, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.scale(1, eyeScaleY);
        ctx.beginPath();
        ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (faceType === 'serious') {
      ctx.lineWidth = Math.max(1.3, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(-eyeX - r * 0.14, eyeY - r * 0.22);
      ctx.lineTo(-eyeX + r * 0.14, eyeY - r * 0.14);
      ctx.moveTo(eyeX + r * 0.14, eyeY - r * 0.22);
      ctx.lineTo(eyeX - r * 0.14, eyeY - r * 0.14);
      ctx.stroke();
    } else if (faceType === 'surprised') {
      ctx.lineWidth = Math.max(1.2, r * 0.065);
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY - r * 0.14, r * 0.13, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY - r * 0.14, r * 0.13, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }

    // Round glasses or sunglasses over eyes
    if (faceType === 'glasses') {
      const lensR = Math.max(3.6, r * 0.24);
      ctx.strokeStyle = '#334150';
      ctx.lineWidth = Math.max(1.2, r * 0.065);
      ctx.fillStyle = 'rgba(235, 246, 255, 0.35)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * eyeX, eyeY, lensR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Bridge & temples
      ctx.beginPath();
      ctx.moveTo(-eyeX + lensR, eyeY);
      ctx.lineTo(eyeX - lensR, eyeY);
      ctx.moveTo(-eyeX - lensR, eyeY - r * 0.02);
      ctx.lineTo(-r * 0.82, eyeY - r * 0.08);
      ctx.moveTo(eyeX + lensR, eyeY - r * 0.02);
      ctx.lineTo(r * 0.82, eyeY - r * 0.08);
      ctx.stroke();
    } else if (faceType === 'shades') {
      const lw = Math.max(6, r * 0.42);
      const lh = Math.max(4.5, r * 0.3);
      ctx.fillStyle = '#26313d';
      ctx.strokeStyle = '#1b242e';
      ctx.lineWidth = Math.max(1.1, r * 0.055);
      for (const side of [-1, 1]) {
        const lx = side * eyeX - lw * 0.5;
        const ly = eyeY - lh * 0.48;
        ctx.beginPath();
        ctx.roundRect(lx, ly, lw, lh, lh * 0.38);
        ctx.fill();
        ctx.stroke();
        // Crisp diagonal white reflection
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = Math.max(0.9, r * 0.045);
        ctx.beginPath();
        ctx.moveTo(lx + lw * 0.22, ly + lh * 0.72);
        ctx.lineTo(lx + lw * 0.46, ly + lh * 0.24);
        ctx.stroke();
        ctx.strokeStyle = '#1b242e';
        ctx.lineWidth = Math.max(1.1, r * 0.055);
      }
      // Bridge & temples
      ctx.beginPath();
      ctx.moveTo(-eyeX + lw * 0.48, eyeY - lh * 0.1);
      ctx.lineTo(eyeX - lw * 0.48, eyeY - lh * 0.1);
      ctx.moveTo(-eyeX - lw * 0.48, eyeY - lh * 0.12);
      ctx.lineTo(-r * 0.85, eyeY - lh * 0.18);
      ctx.moveTo(eyeX + lw * 0.48, eyeY - lh * 0.12);
      ctx.lineTo(r * 0.85, eyeY - lh * 0.18);
      ctx.stroke();
    }

    // Nose
    if (noseType === 'carrot') {
      ctx.fillStyle = '#e8833a';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.04);
      ctx.lineTo(r * 0.62, r * 0.07);
      ctx.lineTo(0, r * 0.16);
      ctx.closePath();
      ctx.fill();
    } else if (noseType === 'long') {
      ctx.fillStyle = '#e8833a';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.06);
      ctx.lineTo(r * 0.98, r * 0.05);
      ctx.lineTo(0, r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 86, 22, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(r * 0.28, 0);
      ctx.lineTo(r * 0.28, r * 0.11);
      ctx.moveTo(r * 0.56, r * 0.02);
      ctx.lineTo(r * 0.56, r * 0.09);
      ctx.stroke();
    } else if (noseType === 'coal') {
      ctx.fillStyle = '#2f3a47';
      ctx.beginPath();
      ctx.arc(0, r * 0.05, Math.max(1.8, r * 0.13), 0, Math.PI * 2);
      ctx.fill();
    } else if (noseType === 'pinecone') {
      const pw = Math.max(3.8, r * 0.26);
      const ph = Math.max(2.8, r * 0.18);
      ctx.save();
      ctx.translate(r * 0.12, r * 0.06);
      ctx.rotate(0.1);
      ctx.fillStyle = '#8b6243';
      ctx.strokeStyle = '#68452c';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, pw, ph, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c89e78';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-pw * 0.35, -ph * 0.55);
      ctx.lineTo(0, 0);
      ctx.lineTo(-pw * 0.35, ph * 0.55);
      ctx.moveTo(pw * 0.15, -ph * 0.5);
      ctx.lineTo(pw * 0.48, 0);
      ctx.lineTo(pw * 0.15, ph * 0.5);
      ctx.stroke();
      ctx.restore();
    } else if (noseType === 'icicle') {
      ctx.fillStyle = 'rgba(155, 210, 245, 0.85)';
      ctx.strokeStyle = 'rgba(104, 168, 214, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.05);
      ctx.lineTo(r * 0.72, r * 0.12);
      ctx.lineTo(0, r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(r * 0.06, -r * 0.01);
      ctx.lineTo(r * 0.45, r * 0.08);
      ctx.stroke();
    }

    // Mouth
    ctx.fillStyle = '#394654';
    ctx.strokeStyle = '#394654';
    const dotR = Math.max(1, r * 0.055);
    if (faceType === 'smile' || faceType === 'glasses' || faceType === 'shades') {
      for (let i = -2; i <= 2; i++) {
        const ang = (i / 2) * 0.68;
        ctx.beginPath();
        ctx.arc(Math.sin(ang) * r * 0.34, r * 0.25 + Math.cos(ang) * r * 0.14, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (faceType === 'happy') {
      ctx.lineWidth = Math.max(1.5, r * 0.075);
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.32, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    } else if (faceType === 'serious') {
      ctx.lineWidth = Math.max(1.5, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, r * 0.34);
      ctx.lineTo(r * 0.24, r * 0.34);
      ctx.stroke();
    } else if (faceType === 'surprised') {
      ctx.lineWidth = Math.max(1.4, r * 0.07);
      ctx.beginPath();
      ctx.arc(0, r * 0.35, Math.max(2, r * 0.13), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawSnowmanHat(ctx, stack, r) {
    const hatColor = stack.hatColor || '#c95b5b';
    const capAmt = stack.snowCap > 0.05 ? Math.min(1, stack.snowCap) : 0;

    if (!stack.hat || stack.hat === 'none') {
      if (capAmt > 0) {
        const span = 0.24 + capAmt * 0.14;
        drawSnowArc(ctx, 0, 0, r, Math.PI * (1.5 - span), Math.PI * (1.5 + span), r * (0.045 + 0.08 * capAmt));
      }
      return;
    }

    if (stack.hat === 'beanie') {
      ctx.save();
      ctx.translate(0, -r * 0.66);
      ctx.rotate(-0.05);
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      if (capAmt > 0) {
        const span = 0.22 + capAmt * 0.12;
        drawSnowArc(ctx, 0, 0, r * 0.84, Math.PI * (1.5 - span), Math.PI * (1.5 + span), r * (0.04 + 0.075 * capAmt));
      }

      ctx.fillStyle = '#f8fbff';
      ctx.strokeStyle = 'rgba(166, 188, 212, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.14, r * 1.76, r * 0.28, r * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.9, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (stack.hat === 'santa') {
      ctx.save();
      ctx.translate(0, -r * 0.66);
      ctx.rotate(-0.04);
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, 0);
      ctx.quadraticCurveTo(-r * 0.15, -r * 1.35, r * 0.72, -r * 0.92);
      ctx.quadraticCurveTo(r * 1.05, -r * 0.72, r * 1.04, -r * 0.26);
      ctx.quadraticCurveTo(r * 0.68, -r * 0.42, r * 0.78, 0);
      ctx.closePath();
      ctx.fill();

      if (capAmt > 0) {
        const h = r * (0.045 + 0.07 * capAmt);
        ctx.fillStyle = '#f6faff';
        ctx.strokeStyle = 'rgba(176, 198, 222, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.44, -r * 0.66);
        ctx.quadraticCurveTo(r * 0.02, -r * 1.16 - h, r * 0.56, -r * 0.95);
        ctx.quadraticCurveTo(r * 0.02, -r * 1.08, -r * 0.44, -r * 0.66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = '#f8fbff';
      ctx.strokeStyle = 'rgba(166, 188, 212, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.15, r * 1.78, r * 0.3, r * 0.15);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 1.05, -r * 0.2, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (stack.hat === 'earmuffs') {
      ctx.save();
      ctx.strokeStyle = '#4a5a6c';
      ctx.lineWidth = Math.max(1.8, r * 0.1);
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, r * 1.03, Math.PI * 1.04, Math.PI * 1.96);
      ctx.stroke();

      if (capAmt > 0) {
        const span = 0.2 + capAmt * 0.12;
        drawSnowArc(ctx, 0, -r * 0.04, r * 1.04, Math.PI * (1.5 - span), Math.PI * (1.5 + span), r * (0.04 + 0.075 * capAmt));
      }

      for (const side of [-1, 1]) {
        ctx.fillStyle = hatColor;
        ctx.beginPath();
        ctx.ellipse(side * r * 1.0, -r * 0.04, r * 0.24, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.ellipse(side * r * 0.96, -r * 0.12, r * 0.09, r * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (stack.hat === 'bucket') {
      ctx.save();
      ctx.translate(0, -r * 0.76);
      ctx.rotate(0.12);
      ctx.fillStyle = '#9aaec2';
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, 0);
      ctx.lineTo(-r * 0.52, -r * 0.88);
      ctx.lineTo(r * 0.52, -r * 0.88);
      ctx.lineTo(r * 0.74, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#73899e';
      ctx.lineWidth = Math.max(1.4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, 0);
      ctx.lineTo(r * 0.78, 0);
      ctx.stroke();

      if (capAmt > 0) drawFlatSnowCap(ctx, -r * 0.88, r * 0.5, r * (0.055 + 0.11 * capAmt));
      ctx.restore();
    } else if (stack.hat === 'tophat') {
      ctx.save();
      ctx.translate(0, -r * 0.8);
      ctx.rotate(-0.06);
      ctx.fillStyle = '#394654';
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.1, r * 1.76, r * 0.2, r * 0.09);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-r * 0.56, -r * 0.86, r * 1.12, r * 0.8, r * 0.1);
      ctx.fill();
      ctx.fillStyle = hatColor;
      ctx.fillRect(-r * 0.56, -r * 0.26, r * 1.12, r * 0.14);

      if (capAmt > 0) drawFlatSnowCap(ctx, -r * 0.86, r * 0.54, r * (0.05 + 0.1 * capAmt));
      ctx.restore();
    } else if (stack.hat === 'ushanka') {
      ctx.save();
      ctx.translate(0, -r * 0.62);
      ctx.rotate(-0.03);

      // Crown in selected hat color
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Side drooping earflaps in hatColor with fur lining
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * r * 0.84, -r * 0.04);
        ctx.rotate(side * -0.14);
        ctx.fillStyle = hatColor;
        ctx.beginPath();
        ctx.roundRect(-r * 0.22, 0, r * 0.44, r * 0.92, r * 0.2);
        ctx.fill();
        ctx.fillStyle = '#f3f6fa';
        ctx.strokeStyle = 'rgba(166, 188, 212, 0.55)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(-r * 0.15, r * 0.14, r * 0.3, r * 0.68, r * 0.14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Cozy fur front lapel
      ctx.fillStyle = '#f6f9fc';
      ctx.strokeStyle = 'rgba(166, 188, 212, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-r * 0.68, -r * 0.46, r * 1.36, r * 0.54, r * 0.2);
      ctx.fill();
      ctx.stroke();

      if (capAmt > 0) {
        const span = 0.22 + capAmt * 0.12;
        drawSnowArc(ctx, 0, 0, r * 0.9, Math.PI * (1.5 - span), Math.PI * (1.5 + span), r * (0.04 + 0.075 * capAmt));
      }
      ctx.restore();
    } else if (stack.hat === 'elf') {
      ctx.save();
      ctx.translate(0, -r * 0.66);
      ctx.rotate(-0.04);

      // Curved pointed elf cap
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.84, 0);
      ctx.quadraticCurveTo(-r * 0.22, -r * 1.38, r * 0.92, -r * 1.12);
      ctx.quadraticCurveTo(r * 0.52, -r * 0.52, r * 0.82, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle snow dusting on upper curve
      if (capAmt > 0) {
        const h = r * (0.04 + 0.065 * capAmt);
        ctx.fillStyle = '#f6faff';
        ctx.strokeStyle = 'rgba(176, 198, 222, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.46, -r * 0.6);
        ctx.quadraticCurveTo(r * 0.04, -r * 1.16 - h, r * 0.68, -r * 1.08);
        ctx.quadraticCurveTo(r * 0.04, -r * 1.06, -r * 0.46, -r * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Zigzag contrast trim along rim
      ctx.fillStyle = '#f7fafd';
      ctx.strokeStyle = 'rgba(166, 188, 212, 0.6)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, -r * 0.1);
      ctx.lineTo(r * 0.88, -r * 0.1);
      ctx.lineTo(r * 0.82, r * 0.18);
      ctx.lineTo(r * 0.48, -r * 0.01);
      ctx.lineTo(r * 0.18, r * 0.22);
      ctx.lineTo(-r * 0.14, -r * 0.01);
      ctx.lineTo(-r * 0.46, r * 0.22);
      ctx.lineTo(-r * 0.82, r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Small golden jingle bell at the tip
      ctx.fillStyle = '#e8bd4c';
      ctx.strokeStyle = '#b98d26';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(r * 0.96, -r * 1.08, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.arc(r * 0.91, -r * 1.13, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (stack.hat === 'antlers') {
      ctx.save();
      // Slim headband
      ctx.strokeStyle = hatColor;
      ctx.lineWidth = Math.max(2, r * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, r * 1.01, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      // Two symmetrical branching warm-brown antlers
      ctx.strokeStyle = '#7c563a';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * r * 0.46, -r * 0.92);
        ctx.lineWidth = Math.max(2.1, r * 0.11);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * r * 0.18, -r * 0.42, side * r * 0.44, -r * 0.78);
        ctx.stroke();

        // Outer branch
        ctx.lineWidth = Math.max(1.6, r * 0.085);
        ctx.beginPath();
        ctx.moveTo(side * r * 0.2, -r * 0.36);
        ctx.lineTo(side * r * 0.56, -r * 0.46);
        // Inner tine
        ctx.moveTo(side * r * 0.28, -r * 0.5);
        ctx.lineTo(side * r * 0.12, -r * 0.78);
        ctx.stroke();
        ctx.restore();
      }

      if (capAmt > 0) {
        const span = 0.18 + capAmt * 0.1;
        drawSnowArc(ctx, 0, -r * 0.04, r * 1.03, Math.PI * (1.5 - span), Math.PI * (1.5 + span), r * (0.035 + 0.065 * capAmt));
      }
      ctx.restore();
    } else if (stack.hat === 'crown') {
      ctx.save();
      ctx.translate(0, -r * 0.78);
      ctx.rotate(-0.04);

      const cGrad = ctx.createLinearGradient(-r * 0.65, -r * 0.7, r * 0.65, 0);
      cGrad.addColorStop(0, '#f4d478');
      cGrad.addColorStop(0.5, '#e6b848');
      cGrad.addColorStop(1, '#cf9c2d');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#b18120';
      ctx.lineWidth = Math.max(1.1, r * 0.055);
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(-r * 0.62, 0);
      ctx.lineTo(-r * 0.74, -r * 0.62);
      ctx.lineTo(-r * 0.3, -r * 0.32);
      ctx.lineTo(0, -r * 0.76);
      ctx.lineTo(r * 0.3, -r * 0.32);
      ctx.lineTo(r * 0.74, -r * 0.62);
      ctx.lineTo(r * 0.62, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny crown jewels
      const jewels = [
        { x: -r * 0.38, y: -r * 0.18, c: '#5c7da3' },
        { x: 0, y: -r * 0.22, c: '#c95b5b' },
        { x: r * 0.38, y: -r * 0.18, c: '#2f7d64' }
      ];
      for (const j of jewels) {
        ctx.fillStyle = j.c;
        ctx.beginPath();
        ctx.arc(j.x, j.y, Math.max(1.4, r * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
      // Peak pearls / glints
      ctx.fillStyle = '#fff9e6';
      for (const [px, py] of [
        [-r * 0.74, -r * 0.64],
        [0, -r * 0.78],
        [r * 0.74, -r * 0.64]
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.2, r * 0.065), 0, Math.PI * 2);
        ctx.fill();
      }

      if (capAmt > 0) {
        drawFlatSnowCap(ctx, -r * 0.14, r * 0.42, r * (0.04 + 0.07 * capAmt));
      }
      ctx.restore();
    } else if (stack.hat === 'beret') {
      ctx.save();
      ctx.translate(0, -r * 0.68);
      ctx.rotate(-0.14);

      // Soft voluminous beret body
      ctx.fillStyle = hatColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.94, 0);
      ctx.quadraticCurveTo(-r * 1.08, -r * 0.66, -r * 0.08, -r * 0.74);
      ctx.quadraticCurveTo(r * 0.98, -r * 0.72, r * 1.0, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.85, r * 0.08, 0, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.8, r * 0.08, -r * 0.94, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle folded band & highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = Math.max(1.1, r * 0.055);
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, -r * 0.34);
      ctx.quadraticCurveTo(-r * 0.05, -r * 0.58, r * 0.56, -r * 0.42);
      ctx.stroke();

      // Little stem on top
      ctx.strokeStyle = hatColor;
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(r * 0.06, -r * 0.92);
      ctx.stroke();

      if (capAmt > 0) {
        const h = r * (0.04 + 0.07 * capAmt);
        ctx.fillStyle = '#f6faff';
        ctx.strokeStyle = 'rgba(176, 198, 222, 0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, -r * 0.52);
        ctx.quadraticCurveTo(0, -r * 0.78 - h, r * 0.64, -r * 0.5);
        ctx.quadraticCurveTo(0, -r * 0.68, -r * 0.62, -r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawSnowmanDetails(ctx, stack) {
    const count = stack.balls.length;
    if (count < 2) return;

    const p = Math.min(1, stack.anim);
    const s = p < 1 ? 1 - Math.pow(1 - p, 3) : 1;
    const head = stack.balls[count - 1];
    const upperBody = stack.balls[count - 2];

    ctx.save();
    ctx.globalAlpha = s;

    drawSnowmanArms(ctx, stack, upperBody, s);

    // Buttons on lower & intermediate tiers
    ctx.fillStyle = stack.buttonColor || '#394654';
    for (let i = 0; i <= count - 2; i++) {
      const tierBall = stack.balls[i];
      const btnR = Math.max(1.5, Math.min(3.2, tierBall.r * 0.082));
      const offsets = tierBall.r >= 17 ? [-0.21, 0.21] : [0];
      for (const oy of offsets) {
        ctx.beginPath();
        ctx.arc(tierBall.x, tierBall.y + oy * tierBall.r, btnR * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Minimalist thin scarf
    if (stack.scarf) {
      const neckY = head.y + head.r * 0.8;
      const neckW = head.r * 0.86;
      const scarfH = Math.max(4, head.r * 0.24);
      ctx.save();
      ctx.translate(head.x, neckY);
      ctx.scale(s, s);
      ctx.fillStyle = stack.scarf;
      ctx.beginPath();
      ctx.roundRect(-neckW, -scarfH * 0.5, neckW * 2, scarfH, scarfH * 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(neckW * 0.18, 0, scarfH * 0.88, scarfH * 2.1, scarfH * 0.4);
      ctx.fill();
      ctx.restore();
    }

    // Face & hat in head-local coordinates
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.scale(s, s);
    drawSnowmanFace(ctx, stack, head.r);
    drawSnowmanHat(ctx, stack, head.r);
    ctx.restore();

    ctx.restore();
  }

  function drawSelectionAura(ctx, stack) {
    ctx.save();
    for (const b of stack.balls) {
      const glowR = b.r * 1.55;
      const aura = ctx.createRadialGradient(b.x, b.y, b.r * 0.72, b.x, b.y, glowR);
      aura.addColorStop(0, 'rgba(136, 174, 214, 0.24)');
      aura.addColorStop(0.55, 'rgba(156, 192, 228, 0.1)');
      aura.addColorStop(1, 'rgba(156, 192, 228, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(b.x, b.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawShovel(ctx) {
    if (state.tool !== 'shovel' || !state.shovel.visible) return;

    const { x, y, tilt, load, maxLoad, active } = state.shovel;
    const dip = active ? 0.14 : 0;
    const surfY = SD.snow.getSurfaceY(x);
    const distToSnow = surfY - (y + 14);

    ctx.save();

    if (distToSnow >= -22 && distToSnow < 46) {
      const closeness = 1 - Math.max(0, distToSnow) / 46;
      const shadowY = Math.min(state.height - 2, Math.max(surfY + 2, y + 14));
      ctx.fillStyle = `rgba(136, 160, 188, ${(0.22 * closeness).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(x - 1, shadowY, 20 + closeness * 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(x, y);
    ctx.rotate(tilt + dip);

    // Light-wood shaft & D-grip
    ctx.save();
    ctx.translate(5, -8);
    ctx.rotate(-0.62);
    const shaftLen = 46;
    const shaftW = 5.2;
    const woodGrad = ctx.createLinearGradient(-shaftW * 0.5, 0, shaftW * 0.5, 0);
    woodGrad.addColorStop(0, '#a08468');
    woodGrad.addColorStop(0.45, '#d6bda3');
    woodGrad.addColorStop(1, '#8f7358');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.roundRect(-shaftW * 0.5, -shaftLen, shaftW, shaftLen + 2, 2.5);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 250, 242, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-0.7, -shaftLen + 3);
    ctx.lineTo(-0.7, -4);
    ctx.stroke();

    ctx.strokeStyle = '#4a5a6c';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, -shaftLen - 8);
    ctx.lineTo(7.5, -shaftLen - 8);
    ctx.quadraticCurveTo(9, -shaftLen - 1, 0, -shaftLen + 1);
    ctx.quadraticCurveTo(-9, -shaftLen - 1, -7.5, -shaftLen - 8);
    ctx.stroke();

    ctx.fillStyle = '#9aaec2';
    ctx.beginPath();
    ctx.roundRect(-3.6, -5.5, 7.2, 6.5, 1.5);
    ctx.fill();
    ctx.restore();

    // Matte graphite scoop blade
    const bladeGrad = ctx.createLinearGradient(-20, -14, 18, 15);
    bladeGrad.addColorStop(0, '#5a6d82');
    bladeGrad.addColorStop(0.5, '#465668');
    bladeGrad.addColorStop(1, '#364454');

    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#2f3b49';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-19, -9);
    ctx.quadraticCurveTo(-4, -14, 14, -13);
    ctx.lineTo(18, 8);
    ctx.quadraticCurveTo(0, 16, -18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#cfdbe8';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-17.5, 9.6);
    ctx.quadraticCurveTo(0, 15.6, 17.2, 7.8);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    for (const rx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(rx - 1, -8.5);
      ctx.lineTo(rx + 1, 6.5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-15, -6.5);
    ctx.quadraticCurveTo(-2, -10.5, 11, -10);
    ctx.stroke();

    // Fluffy snow heap on blade
    if (load > 10) {
      const ratio = Math.min(1, load / maxLoad);
      const wScale = 0.65 + ratio * 0.62;
      const hScale = 0.45 + ratio * 0.95;

      ctx.save();
      ctx.translate(-1, 1);
      const snowGrad = ctx.createRadialGradient(-4, -8 * hScale, 2, 0, -2, 22 * wScale);
      snowGrad.addColorStop(0, '#ffffff');
      snowGrad.addColorStop(0.65, '#eef4fa');
      snowGrad.addColorStop(1, '#d9e5f2');

      ctx.fillStyle = snowGrad;
      ctx.strokeStyle = 'rgba(164, 186, 210, 0.72)';
      ctx.lineWidth = 1.1;

      ctx.beginPath();
      ctx.moveTo(-17 * wScale, 4);
      ctx.quadraticCurveTo(-16 * wScale, -6 * hScale, -7 * wScale, -8 * hScale);
      ctx.quadraticCurveTo(-1 * wScale, -16 * hScale, 7 * wScale, -9 * hScale);
      ctx.quadraticCurveTo(16 * wScale, -7 * hScale, 16 * wScale, 3);
      ctx.quadraticCurveTo(0, 9, -17 * wScale, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6 * wScale, -7.5 * hScale);
      ctx.quadraticCurveTo(-1 * wScale, -12.5 * hScale, 5 * wScale, -8 * hScale);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTrees(ctx) {
    if (!state.trees || state.trees.length === 0) return;
    const mode = state.skyMode || 'plain';
    const palette =
      mode === 'moon'
        ? { main: '#3c556a', dark: '#2e4457', trunk: '#4c3e35' }
        : mode === 'dusk'
          ? { main: '#69838f', dark: '#56707d', trunk: '#6b5647' }
          : { main: '#9ab4aa', dark: '#84a095', trunk: '#8d735c' };

    for (let i = 0; i < state.trees.length; i++) {
      const tree = state.trees[i];
      const sc = tree.scale;
      ctx.save();
      ctx.translate(tree.x, tree.y);
      ctx.rotate(tree.sway || 0);
      ctx.scale(sc, sc);

      // Trunk
      ctx.fillStyle = palette.trunk;
      ctx.beginPath();
      ctx.roundRect(-4.5, -18, 9, 20, 2);
      ctx.fill();

      // 3 layered minimalist boughs (bottom -> top)
      const tiers = [
        { yBase: -16, h: 36, halfW: 36, fill: palette.dark },
        { yBase: -40, h: 34, halfW: 29, fill: palette.main },
        { yBase: -62, h: 32, halfW: 21, fill: palette.main }
      ];

      for (const tier of tiers) {
        ctx.fillStyle = tier.fill;
        ctx.beginPath();
        ctx.moveTo(0, tier.yBase - tier.h);
        ctx.quadraticCurveTo(tier.halfW * 0.55, tier.yBase - tier.h * 0.35, tier.halfW, tier.yBase);
        ctx.quadraticCurveTo(0, tier.yBase + 5, -tier.halfW, tier.yBase);
        ctx.quadraticCurveTo(-tier.halfW * 0.55, tier.yBase - tier.h * 0.35, 0, tier.yBase - tier.h);
        ctx.closePath();
        ctx.fill();

        // Soft snow dusting resting on each tier
        if (tree.snowCap > 0.05) {
          const cap = Math.min(1, tree.snowCap);
          const snowDrop = tier.h * (0.22 + cap * 0.28);
          const snowW = tier.halfW * (0.34 + cap * 0.36);
          ctx.fillStyle = 'rgba(246, 251, 255, 0.94)';
          ctx.beginPath();
          ctx.moveTo(0, tier.yBase - tier.h - 0.5);
          ctx.quadraticCurveTo(snowW * 0.55, tier.yBase - tier.h + snowDrop * 0.45, snowW, tier.yBase - tier.h + snowDrop);
          ctx.quadraticCurveTo(snowW * 0.45, tier.yBase - tier.h + snowDrop * 0.72, 0, tier.yBase - tier.h + snowDrop * 0.95);
          ctx.quadraticCurveTo(-snowW * 0.45, tier.yBase - tier.h + snowDrop * 0.72, -snowW, tier.yBase - tier.h + snowDrop);
          ctx.quadraticCurveTo(-snowW * 0.55, tier.yBase - tier.h + snowDrop * 0.45, 0, tier.yBase - tier.h - 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  function drawWindStreaks(ctx) {
    const streaks = state.windTool.streaks;
    if (!streaks || streaks.length === 0) return;

    const isDarkSky = state.skyMode === 'dusk' || state.skyMode === 'moon';
    ctx.save();
    ctx.lineCap = 'round';

    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i];
      const p = s.life / s.maxLife;
      const alpha = Math.sin(p * Math.PI) * (isDarkSky ? 0.44 : 0.38);
      const speed = Math.hypot(s.vx, s.vy) || 1;
      const ux = s.vx / speed;
      const uy = s.vy / speed;
      const px = -uy;
      const py = ux;

      const x0 = s.x - ux * s.len * 0.5;
      const y0 = s.y - uy * s.len * 0.5;
      const x1 = s.x + ux * s.len * 0.5;
      const y1 = s.y + uy * s.len * 0.5;
      const cx = s.x + px * s.curve;
      const cy = s.y + py * s.curve;

      ctx.strokeStyle = isDarkSky
        ? `rgba(235, 245, 255, ${alpha.toFixed(3)})`
        : `rgba(142, 168, 198, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFlakesAndParticles(ctx) {
    const isDarkSky = state.skyMode === 'dusk' || state.skyMode === 'moon';
    for (let i = 0; i < state.flakes.length; i++) {
      const f = state.flakes[i];
      if (isDarkSky) {
        ctx.fillStyle = `rgba(238, 246, 255, ${Math.min(0.92, f.alpha + 0.18).toFixed(3)})`;
      } else {
        ctx.fillStyle =
          f.depth < 0.45
            ? `rgba(180, 196, 216, ${f.alpha.toFixed(3)})`
            : `rgba(159, 178, 201, ${f.alpha.toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.fillStyle = isDarkSky ? 'rgba(232, 242, 255, 0.85)' : 'rgba(176, 196, 220, 0.78)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  SD.render = function render(ctx) {
    ctx.save();
    ctx.scale(state.dpr, state.dpr);

    drawBackground(ctx);

    // Minimalist pine trees behind snowmen & foreground snowdrift
    drawTrees(ctx);

    // Standing & airborne snowmen drawn before snowdrift so rising snow naturally buries them
    for (const stack of state.stacks) {
      if (stack === state.pointer.dragStack) continue;
      if (state.styleOpen && state.selectedStackId === stack.id && stack.balls.length > 0) {
        drawSelectionAura(ctx, stack);
      }
      const lean = stack.windLean || 0;
      if (Math.abs(lean) > 0.001 && stack.balls.length > 0) {
        const base = stack.balls[0];
        ctx.save();
        ctx.translate(base.x, base.y + base.r * 0.55);
        ctx.rotate(lean);
        ctx.translate(-base.x, -(base.y + base.r * 0.55));
        for (const b of stack.balls) drawSnowball(ctx, b);
        drawSnowmanDetails(ctx, stack);
        ctx.restore();
      } else {
        for (const b of stack.balls) drawSnowball(ctx, b);
        drawSnowmanDetails(ctx, stack);
      }
    }

    // Free snowballs (and rolling ball nestled in snow)
    for (const b of state.balls) {
      if (b.stackId === null && (b !== state.pointer.ball || state.pointer.mode === 'roll')) {
        drawSnowball(ctx, b);
      }
    }

    // Foreground snowdrift
    drawSnowdrift(ctx);

    // Carried snowball or snowman stack on top of snowdrift
    if (state.pointer.active && state.pointer.dragStack) {
      for (const b of state.pointer.dragStack.balls) drawSnowball(ctx, b);
      drawSnowmanDetails(ctx, state.pointer.dragStack);
    } else if (
      state.pointer.active &&
      state.pointer.mode === 'drag' &&
      state.pointer.ball &&
      state.pointer.ball.stackId === null
    ) {
      drawSnowball(ctx, state.pointer.ball);
    }

    drawFlakesAndParticles(ctx);
    drawWindStreaks(ctx);
    drawShovel(ctx);

    ctx.restore();
  };
})();
