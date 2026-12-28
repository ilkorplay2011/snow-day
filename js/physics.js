(() => {
  'use strict';

  const SD = (window.SnowDay = window.SnowDay || {});
  const { CONFIG, state } = SD;

  function clampBallToWorld(b) {
    const w = state.width;
    if (b.x < b.r) {
      b.x = b.r;
      if (b.vx < 0) b.vx = -b.vx * 0.42;
    } else if (b.x > w - b.r) {
      b.x = w - b.r;
      if (b.vx > 0) b.vx = -b.vx * 0.42;
    }

    if (b.y < b.r) {
      b.y = b.r;
      if (b.vy < 0) b.vy = 0;
    }

    // Hard window bottom only (never lift buried snowballs upward when snow grows)
    const floorY = state.height - b.r;
    if (b.y > floorY) {
      b.y = floorY;
      if (b.vy > 0) b.vy = 0;
      b.grounded = true;
    }
  }

  function breakSnowman(stack, hitTier, projectile, approach) {
    SD.snowman.shakeOffSnowCap(stack);
    const sIdx = state.stacks.indexOf(stack);
    if (sIdx === -1) return;
    state.stacks.splice(sIdx, 1);
    if (state.selectedStackId === stack.id) state.selectedStackId = null;

    const hitIdx = stack.balls.indexOf(hitTier);
    const pVx = projectile.vx;
    const pVy = projectile.vy;

    for (let i = 0; i < stack.balls.length; i++) {
      const tierBall = stack.balls[i];
      tierBall.stackId = null;
      tierBall.tier = 0;
      tierBall.grounded = false;

      const spread = (Math.random() - 0.5) * 90;
      if (i === hitIdx) {
        tierBall.vx = pVx * 0.55 + spread * 0.4;
        tierBall.vy = pVy * 0.25 - 120;
      } else if (i > hitIdx) {
        tierBall.vx = pVx * 0.42 + spread;
        tierBall.vy = -170 - Math.random() * 90;
      } else {
        tierBall.vx = pVx * 0.28 + spread * 0.3;
        tierBall.vy = -45;
      }
      tierBall.squash = 0.2;
      tierBall.restackCooldown = 0.85;
    }

    SD.snow.spawnSnowParticles(hitTier.x, hitTier.y, 14, 0.85, 0);
    SD.sound.playPoof(0.9);
    SD.ui.updateCounter(false);
    SD.storage.scheduleSave();

    if (approach <= CONFIG.SNOWMAN_SHATTER_SPEED) {
      projectile.vx = -pVx * 0.22;
      projectile.vy = Math.min(-70, -Math.abs(pVy) * 0.2);
    }
  }

  function resolveCollisions() {
    const dragged = state.pointer.active ? state.pointer.ball : null;
    const shatterSet = new Set();
    const pendingBreaks = [];

    if (dragged && state.pointer.mode === 'drag') {
      dragged.x = Math.max(
        dragged.r,
        Math.min(state.width - dragged.r, state.pointer.x + state.pointer.offsetX)
      );
      dragged.y = Math.max(
        dragged.r,
        Math.min(state.height - dragged.r, state.pointer.y + state.pointer.offsetY)
      );
    }

    for (let iter = 0; iter < CONFIG.COLLISION_ITERATIONS; iter++) {
      const n = state.balls.length;
      for (let i = 0; i < n; i++) {
        const a = state.balls[i];
        const aStack = a.stackId !== null ? SD.snowman.getStackById(a.stackId) : null;
        if (aStack && (aStack === state.pointer.dragStack || aStack.airborne)) continue;

        for (let j = i + 1; j < n; j++) {
          const b = state.balls[j];
          const bStack = b.stackId !== null ? SD.snowman.getStackById(b.stackId) : null;
          if (bStack && (bStack === state.pointer.dragStack || bStack.airborne)) continue;

          const aStatic = a.stackId !== null;
          const bStatic = b.stackId !== null;
          if (aStatic && bStatic) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r;
          const distSq = dx * dx + dy * dy;
          if (distSq >= minDist * minDist) continue;

          const dist = Math.sqrt(distSq);
          const nx = dist > 0.0001 ? dx / dist : 0.01;
          const ny = dist > 0.0001 ? dy / dist : -1;
          const overlap = minDist - dist;

          const aDragged = a === dragged;
          const bDragged = b === dragged;

          let invA = aStatic ? 0 : 1 / (a.r * a.r);
          let invB = bStatic ? 0 : 1 / (b.r * b.r);

          if (aDragged) {
            if (bStatic || (a.r < b.r * 0.96 && a.y < b.y - b.r * 0.35)) {
              invA = 1;
              invB = 0;
            } else {
              invA *= 0.25;
            }
          } else if (bDragged) {
            if (aStatic || (b.r < a.r * 0.96 && b.y < a.y - a.r * 0.35)) {
              invA = 0;
              invB = 1;
            } else {
              invB *= 0.25;
            }
          }

          const invSum = invA + invB;
          if (invSum <= 0) continue;

          const hardContact = aStatic || bStatic || aDragged || bDragged;
          const slop = hardContact ? 0 : 0.2;
          const percent = hardContact ? 1.0 : 0.85;
          const corr = (Math.max(0, overlap - slop) * percent) / invSum;

          a.x -= nx * corr * invA;
          a.y -= ny * corr * invA;
          b.x += nx * corr * invB;
          b.y += ny * corr * invB;

          if (iter === 0) {
            if (aDragged || bDragged) {
              if (aDragged && !bStatic && invB > 0) {
                b.vx += nx * Math.min(200, overlap * 18);
                b.vy += ny * Math.min(120, overlap * 10);
              } else if (bDragged && !aStatic && invA > 0) {
                a.vx -= nx * Math.min(200, overlap * 18);
                a.vy -= ny * Math.min(120, overlap * 10);
              }
              continue;
            }

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal >= 0) continue;

            const approach = -velAlongNormal;

            // Impact against a snowman tier
            if (aStatic || bStatic) {
              const hitTier = aStatic ? a : b;
              const projectile = aStatic ? b : a;
              const stack = SD.snowman.getStackById(hitTier.stackId);

              if (stack && approach > CONFIG.SNOWMAN_BREAK_SPEED) {
                if (!pendingBreaks.some((item) => item.stack === stack)) {
                  pendingBreaks.push({ stack, hitTier, projectile, approach });
                }
                if (approach > CONFIG.SNOWMAN_SHATTER_SPEED) {
                  shatterSet.add(projectile);
                }
                continue;
              }

              const restitution = approach > 50 ? 0.28 : 0;
              const jImp = (-(1 + restitution) * velAlongNormal) / invSum;
              a.vx -= jImp * nx * invA;
              a.vy -= jImp * ny * invA;
              b.vx += jImp * nx * invB;
              b.vy += jImp * ny * invB;

              if (approach > 85) {
                SD.snow.spawnSnowParticles(a.x + nx * a.r, a.y + ny * a.r, 5, 0.5, 0);
                projectile.squash = Math.min(0.22, approach / 1600);
                if (stack) {
                  SD.snowman.shakeOffSnowCap(stack);
                  stack.surprisedTimer = 1.8;
                  stack.balls.forEach((t) => {
                    t.squash = Math.max(t.squash, Math.min(0.16, approach / 1800));
                  });
                }
              }
              continue;
            }

            // Impact between two free snowballs: shatter only on truly violent collisions
            if (approach > CONFIG.BALL_SHATTER_SPEED) {
              const speedA = Math.hypot(a.vx, a.vy);
              const speedB = Math.hypot(b.vx, b.vy);
              if (speedA > 520 && speedB > 520) {
                shatterSet.add(a);
                shatterSet.add(b);
              } else if (speedA >= speedB) {
                shatterSet.add(a);
                const knock = (-0.65 * velAlongNormal) / invSum;
                b.vx += knock * nx * invB;
                b.vy += knock * ny * invB;
                b.grounded = false;
              } else {
                shatterSet.add(b);
                const knock = (-0.65 * velAlongNormal) / invSum;
                a.vx -= knock * nx * invA;
                a.vy -= knock * ny * invA;
                a.grounded = false;
              }
              continue;
            }

            const restitution = approach > 35 ? 0.38 : 0;
            const jImp = (-(1 + restitution) * velAlongNormal) / invSum;
            a.vx -= jImp * nx * invA;
            a.vy -= jImp * ny * invA;
            b.vx += jImp * nx * invB;
            b.vy += jImp * ny * invB;

            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            const jt = (-vt * 0.12) / invSum;
            a.vx -= jt * tx * invA;
            a.vy -= jt * ty * invA;
            b.vx += jt * tx * invB;
            b.vy += jt * ty * invB;

            if (approach > 140) {
              SD.snow.spawnSnowParticles(a.x + nx * a.r, a.y + ny * a.r, 4, 0.42, 0);
              a.squash = Math.min(0.18, approach / 2000);
              b.squash = Math.min(0.18, approach / 2000);
            }
          }
        }
      }

      for (let i = 0; i < state.balls.length; i++) {
        const b = state.balls[i];
        if (b.stackId === null) clampBallToWorld(b);
      }
    }

    for (const item of pendingBreaks) {
      breakSnowman(item.stack, item.hitTier, item.projectile, item.approach);
    }

    for (const ball of shatterSet) {
      if (state.balls.includes(ball)) SD.snowman.dissolveBall(ball, 1.15);
    }
  }

  function updateFreeBalls(dt) {
    const w = state.width;

    for (let i = state.balls.length - 1; i >= 0; i--) {
      const b = state.balls[i];

      if (Math.abs(b.squash) > 0.001 || Math.abs(b.squashVel) > 0.001) {
        const force = -165 * b.squash - 14 * b.squashVel;
        b.squashVel += force * dt;
        b.squash += b.squashVel * dt;
      }

      if (b.restackCooldown > 0) {
        b.restackCooldown = Math.max(0, b.restackCooldown - dt);
      }

      if (b.stackId !== null) continue;
      if (state.pointer.active && state.pointer.ball === b) continue;

      const floorY = state.height - b.r;
      const restY = SD.snow.getRestY(b.x, b.r);

      // Grounded snowball: smooth slope rolling with one-way gravity
      if (b.grounded && b.vy >= 0) {
        if (b.y < restY - 2.5) {
          b.grounded = false;
        } else {
          const slope = SD.snow.getSmoothedSlope(b.x, b.r * 0.6);
          const slopeLen = Math.hypot(1, slope);
          const sinSlope = slope / slopeLen;
          const cosSlope = 1 / slopeLen;

          // Gravity component along terrain tangent (naturally rolls downhill, slows uphill)
          b.vy = 0;
          b.vx += CONFIG.GRAVITY * sinSlope * cosSlope * 0.48 * dt;
          // Smooth rolling inertia & snow resistance (gradual deceleration, no abrupt stop)
          b.vx *= Math.pow(0.966, dt * 60);
          if (Math.abs(b.vx) < 2.2 && Math.abs(sinSlope) < 0.04) b.vx = 0;

          const prevX = b.x;
          b.x += b.vx * dt;
          b.omega = b.vx / Math.max(8, b.r);
          b.rot += b.omega * dt;

          // Wall bounce (shatter only on extreme direct impact)
          if (b.x < b.r) {
            if (Math.abs(b.vx) > CONFIG.WALL_SHATTER_SPEED) {
              SD.snowman.dissolveBall(b, 1.15);
              continue;
            }
            b.x = b.r;
            b.vx = Math.abs(b.vx) * 0.45;
          } else if (b.x > w - b.r) {
            if (Math.abs(b.vx) > CONFIG.WALL_SHATTER_SPEED) {
              SD.snowman.dissolveBall(b, 1.15);
              continue;
            }
            b.x = w - b.r;
            b.vx = -Math.abs(b.vx) * 0.45;
          }

          const moved = Math.abs(b.x - prevX);
          const newRestY = SD.snow.getRestY(b.x, b.r);

          if (b.y < newRestY - 3) {
            // Rolled over a steep drop or dug hole -> fall smoothly
            b.grounded = false;
          } else if (Math.abs(b.vx) >= 12) {
            // Actively rolling: follow terrain smoothly, carve a shallow track, and gradually grow
            b.y += (newRestY - b.y) * Math.min(1, dt * 14);
            if (moved > 0.35 && b.r < CONFIG.MAX_RADIUS && SD.snow.getThicknessAt(b.x) > 1.2) {
              const scooped = SD.snow.scoopSnowAt(
                b.x,
                Math.max(10, b.r * 0.72),
                Math.min(0.65, moved * 0.042)
              );
              if (scooped > 0) {
                b.volume += scooped * 1.15;
                b.r = SD.snowman.radiusFromVolume(b.volume);
              }
            }
          }
          // Stationary balls keep their buried y (one-way gravity)
          if (b.y > floorY) b.y = floorY;
          continue;
        }
      }

      // Airborne snowball integration
      const prevY = b.y;
      b.vy += CONFIG.GRAVITY * dt;
      b.vx *= Math.pow(0.994, dt * 60);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.omega = b.vx / Math.max(10, b.r);
      b.rot += b.omega * dt;

      if (Math.hypot(b.vx, b.vy) > 250) {
        SD.snow.disturbFlakes(b.x, b.y, b.vx, b.vy, b.r + 68, 0.28);
      }

      // Left / right screen walls (shatter only on extreme fast throw)
      if (b.x < b.r) {
        if (Math.abs(b.vx) > CONFIG.WALL_SHATTER_SPEED) {
          SD.snowman.dissolveBall(b, 1.2);
          continue;
        }
        b.x = b.r;
        b.vx = Math.abs(b.vx) * 0.45;
        b.squash = Math.min(0.18, Math.abs(b.vx) / 1800);
      } else if (b.x > w - b.r) {
        if (Math.abs(b.vx) > CONFIG.WALL_SHATTER_SPEED) {
          SD.snowman.dissolveBall(b, 1.2);
          continue;
        }
        b.x = w - b.r;
        b.vx = -Math.abs(b.vx) * 0.45;
        b.squash = Math.min(0.18, Math.abs(b.vx) / 1800);
      }

      if (b.vy > 0 && b.restackCooldown <= 0) {
        const snap = SD.snowman.findSnapTarget(b);
        if (
          snap &&
          (!snap.other || snap.other.restackCooldown <= 0) &&
          Math.hypot(b.x - snap.x, b.y - snap.y) < 28 &&
          Math.abs(b.vx) < 240 &&
          b.vy < 420
        ) {
          SD.snowman.attachBall(b, snap);
          continue;
        }
      }

      // Snowdrift / floor landing projected onto terrain normal & tangent
      const landSurfY = SD.snow.getSurfaceY(b.x);
      const landRestY = SD.snow.getRestY(b.x, b.r);
      if (b.vy >= 0 && b.y >= landRestY) {
        const slope = SD.snow.getSmoothedSlope(b.x, b.r * 0.6);
        const len = Math.hypot(1, slope);
        const tx = 1 / len;
        const ty = slope / len;
        // Upward normal pointing into sky
        const nx = slope / len;
        const ny = -1 / len;

        // Normal impact speed (only downward component into the snow counts toward shattering)
        const normalApproach = -(b.vx * nx + b.vy * ny);
        const tangentSpeed = b.vx * tx + b.vy * ty;

        b.y = prevY <= landRestY + 3 ? landRestY : Math.min(floorY, b.y);

        // Shatter ONLY on genuinely hard downward slam
        if (normalApproach > CONFIG.SHATTER_SPEED) {
          SD.snowman.dissolveBall(b, Math.min(1.4, normalApproach / 720));
          continue;
        }

        if (normalApproach > 175) {
          const bounce = normalApproach * 0.24;
          const roll = tangentSpeed * 0.86;
          b.vx = roll * tx + bounce * nx;
          b.vy = roll * ty + bounce * ny;
          b.squash = Math.min(0.22, normalApproach / 2000);
          SD.snow.spawnSnowParticles(b.x, landSurfY, 5, 0.48, 0);
          SD.sound.playCrunch(Math.min(0.7, normalApproach / 600));
          b.grounded = false;
        } else {
          // Smooth transition into rolling along the snowdrift
          b.vx = tangentSpeed * 0.92;
          b.vy = 0;
          b.grounded = true;
        }
      } else if (b.y > floorY) {
        b.y = floorY;
        b.vy = 0;
        b.grounded = true;
      } else {
        b.grounded = false;
      }
    }
  }

  function updateStacks(dt) {
    const w = state.width;

    for (let i = state.stacks.length - 1; i >= 0; i--) {
      const stack = state.stacks[i];

      if (stack === state.pointer.dragStack) {
        SD.snowman.alignStackRelative(stack);
      } else if (stack.airborne) {
        const base = stack.balls[0];
        stack.vy += CONFIG.GRAVITY * dt;
        stack.vx *= Math.pow(0.992, dt * 60);
        base.x += stack.vx * dt;
        base.y += stack.vy * dt;

        if (base.x < base.r) {
          base.x = base.r;
          stack.vx = Math.abs(stack.vx) * 0.3;
        } else if (base.x > w - base.r) {
          base.x = w - base.r;
          stack.vx = -Math.abs(stack.vx) * 0.3;
        }
        SD.snowman.alignStackRelative(stack);

        if (stack.vy > 0 && Math.hypot(stack.vx, stack.vy) < 380) {
          const snap = SD.snowman.findStackSnapTarget(stack);
          if (snap && Math.hypot(base.x - snap.x, base.y - snap.y) < 30) {
            SD.snowman.mergeStackOntoTarget(stack, snap);
            continue;
          }
        }

        const restY = SD.snow.getRestY(base.x, base.r);
        if (base.y >= restY) {
          const impactSpeed = Math.hypot(stack.vx, stack.vy);
          base.y = restY;
          SD.snowman.alignStackRelative(stack);

          if (impactSpeed > CONFIG.SNOWMAN_BREAK_SPEED) {
            SD.snowman.shatterAirborneStack(stack);
            continue;
          }

          stack.airborne = false;
          stack.vx = 0;
          stack.vy = 0;
          stack.balls.forEach((b) => {
            b.grounded = true;
            b.squash = Math.min(0.2, 0.08 + impactSpeed / 2200);
          });
          SD.snow.spawnSnowParticles(base.x, SD.snow.getSurfaceY(base.x), 8, 0.45, 0);
        }
      } else {
        // Standing snowman: one-way downward gravity
        const base = stack.balls[0];
        base.x = Math.max(base.r, Math.min(w - base.r, base.x));
        const restY = SD.snow.getRestY(base.x, base.r);
        const floorY = state.height - base.r;
        if (base.y < restY - 1.5) {
          if (restY - base.y > 24) {
            stack.airborne = true;
            stack.vx = 0;
            stack.vy = 20;
          } else {
            base.y = Math.min(restY, base.y + 220 * dt);
          }
        } else if (base.y > floorY) {
          base.y = floorY;
        }
        SD.snowman.alignStackRelative(stack);
      }

      if (stack.anim < 1) stack.anim = Math.min(1, stack.anim + dt * 2.8);
      if (stack.surprisedTimer > 0) {
        stack.surprisedTimer = Math.max(0, stack.surprisedTimer - dt);
      }

      // Subtle eye tracking toward cursor when nearby
      const head = stack.balls[stack.balls.length - 1];
      let targetLookX = 0;
      let targetLookY = 0;
      if (head && state.cursor.active) {
        const dx = state.cursor.x - head.x;
        const dy = state.cursor.y - head.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist < 360) {
          const strength = (1 - dist / 360) * Math.min(2.6, head.r * 0.11);
          targetLookX = (dx / dist) * strength;
          targetLookY = (dy / dist) * strength * 0.78;
        }
      }
      const lerp = Math.min(1, dt * 8);
      stack.lookX = (stack.lookX || 0) + (targetLookX - (stack.lookX || 0)) * lerp;
      stack.lookY = (stack.lookY || 0) + (targetLookY - (stack.lookY || 0)) * lerp;

      // Elastic wind lean recovery (spring-damper)
      const lean = stack.windLean || 0;
      const leanVel = stack.windLeanVel || 0;
      const leanAcc = -46 * lean - 7.5 * leanVel;
      stack.windLeanVel = leanVel + leanAcc * dt;
      stack.windLean = Math.max(-0.18, Math.min(0.18, lean + stack.windLeanVel * dt));
      if (Math.abs(stack.windLean) < 0.0005 && Math.abs(stack.windLeanVel) < 0.0005) {
        stack.windLean = 0;
        stack.windLeanVel = 0;
      }
      stack.windGust = Math.max(0, (stack.windGust || 0) - dt * 2.4);

      stack.swayPhase += dt * 1.9;
      stack.blinkTimer -= dt;
      if (stack.blinkTimer <= 0) {
        stack.blinkPhase = 1;
        stack.blinkTimer = 2.8 + Math.random() * 4.5;
      }
      if (stack.blinkPhase > 0) {
        stack.blinkPhase = Math.max(0, stack.blinkPhase - dt * 6.5);
      }
    }
  }

  function updateWindTool(dt) {
    const wt = state.windTool;

    // Update existing visual wind streaks
    for (let i = wt.streaks.length - 1; i >= 0; i--) {
      const s = wt.streaks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        wt.streaks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.95, dt * 60);
      s.vy *= Math.pow(0.95, dt * 60);
    }

    if (!wt.active) return;

    // Smoothly decay pointer velocity when held still
    wt.vx *= Math.pow(0.86, dt * 60);
    wt.vy *= Math.pow(0.86, dt * 60);

    const speed = Math.hypot(wt.vx, wt.vy);
    const isDirectional = speed > 40;
    const gustVx = isDirectional ? Math.max(-780, Math.min(780, wt.vx * 0.95)) : Math.cos(state.time * 4.5) * 140;
    const gustVy = isDirectional ? Math.max(-620, Math.min(620, wt.vy * 0.85)) : Math.sin(state.time * 4.5) * 90 - 45;
    const dirLen = Math.hypot(gustVx, gustVy) || 1;
    const dirX = gustVx / dirLen;
    const dirY = gustVy / dirLen;

    // 1. Swirl & accelerate nearby falling snowflakes
    SD.snow.disturbFlakes(wt.x, wt.y, gustVx, gustVy, 170, isDirectional ? 0.65 : 0.42);

    // 2. Blow loose surface snow from snowdrift downwind (soft redistribution via particles)
    const surfY = SD.snow.getSurfaceY(wt.x);
    if (wt.y >= surfY - 88 && SD.snow.getThicknessAt(wt.x) > 1.5) {
      const takePerBin = Math.min(2.6, (isDirectional ? 0.85 + speed / 340 : 0.75) * dt * 28);
      const scooped = SD.snow.scoopSnowAt(wt.x, 42, takePerBin);
      if (scooped > 1.5) {
        const count = Math.max(2, Math.min(6, Math.round(scooped / 18)));
        const volEach = scooped / count;
        for (let i = 0; i < count; i++) {
          const pSpeed = (isDirectional ? 160 + Math.min(300, speed * 0.42) : 110) * (0.75 + Math.random() * 0.5);
          state.particles.push({
            x: wt.x + (Math.random() - 0.5) * 44,
            y: surfY - 2 - Math.random() * 8,
            vx: dirX * pSpeed + (Math.random() - 0.5) * 65,
            vy: Math.min(-35, dirY * pSpeed * 0.55 - 45 - Math.random() * 65),
            r: 1.4 + Math.random() * 2.1,
            volume: volEach,
            drag: 0.968,
            alpha: 0.85
          });
        }
      }
    }

    // 3. Gently blow snowCap off snowman heads/hats + elastic wind sway (without breaking/moving base)
    for (let i = 0; i < state.stacks.length; i++) {
      const st = state.stacks[i];
      if (st.airborne || st === state.pointer.dragStack) continue;
      const head = st.balls[st.balls.length - 1];
      if (!head) continue;
      const dist = Math.hypot(head.x - wt.x, head.y - head.r * 0.5 - wt.y);
      if (dist < 210) {
        const falloff = 1 - dist / 210;
        const gustPower = isDirectional ? Math.min(1.6, 0.5 + speed / 340) : 0.45;
        st.windLeanVel = (st.windLeanVel || 0) + dirX * falloff * gustPower * 2.4 * dt;
        st.windGust = Math.min(1, Math.max(st.windGust || 0, falloff * gustPower * 0.9));

        if (isDirectional && speed > 260 && dist < 155) {
          st.surprisedTimer = Math.max(st.surprisedTimer || 0, 0.8);
        }

        if (st.snowCap && st.snowCap > 0.04 && dist < 155) {
          st.snowCap = Math.max(0, st.snowCap - dt * 2.6);
          if (Math.random() < 0.65) {
            state.particles.push({
              x: head.x + (Math.random() - 0.5) * head.r,
              y: head.y - head.r * 0.9,
              vx: dirX * (130 + Math.random() * 110) + (Math.random() - 0.5) * 40,
              vy: dirY * 60 - 45 - Math.random() * 45,
              r: 1.3 + Math.random() * 1.6,
              volume: 0,
              drag: 0.96,
              alpha: 0.82
            });
          }
        }
      }
    }

    // 4. Gently push & roll free snowballs in the wind zone
    for (let i = 0; i < state.balls.length; i++) {
      const b = state.balls[i];
      if (b.stackId !== null) continue;
      if (state.pointer.active && state.pointer.ball === b) continue;
      const dist = Math.hypot(b.x - wt.x, b.y - wt.y);
      if (dist < 190) {
        const falloff = 1 - dist / 190;
        const sizeFactor = Math.max(0.28, 22 / Math.max(12, b.r));
        const pushMag = (isDirectional ? 260 + Math.min(340, speed * 0.45) : 130) * falloff * sizeFactor;
        b.vx += dirX * pushMag * dt;
        if (!b.grounded && dirY < 0) {
          b.vy += dirY * pushMag * 0.35 * dt;
        }
      }
    }

    // 5. Blow snow off pine trees & sway their branches
    for (let i = 0; i < state.trees.length; i++) {
      const tree = state.trees[i];
      const treeMidY = tree.y - 46 * tree.scale;
      const dist = Math.hypot(tree.x - wt.x, treeMidY - wt.y);
      if (dist < 185) {
        const falloff = 1 - dist / 185;
        const gustPower = isDirectional ? Math.min(1.5, 0.45 + speed / 340) : 0.4;
        tree.swayVel = (tree.swayVel || 0) + dirX * falloff * gustPower * 2.8 * dt;
        if (tree.snowCap > 0.04) {
          tree.snowCap = Math.max(0, tree.snowCap - dt * 1.9 * falloff);
          if (Math.random() < 0.55) {
            state.particles.push({
              x: tree.x + (Math.random() - 0.5) * 44 * tree.scale,
              y: treeMidY + (Math.random() - 0.5) * 40 * tree.scale,
              vx: dirX * (120 + Math.random() * 110),
              vy: dirY * 50 - 30 - Math.random() * 40,
              r: 1.3 + Math.random() * 1.7,
              volume: 0,
              drag: 0.96,
              alpha: 0.8
            });
          }
        }
      }
    }

    // 6. Spawn delicate minimalist airflow streak arcs
    wt.streakTimer -= dt;
    if (wt.streakTimer <= 0 && wt.streaks.length < 18) {
      wt.streakTimer = isDirectional ? 0.045 : 0.085;
      const ang = isDirectional ? Math.atan2(dirY, dirX) : Math.random() * Math.PI * 2;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const spread = (Math.random() - 0.5) * 62;
      const sSpeed = isDirectional ? 190 + Math.min(220, speed * 0.32) : 105 + Math.random() * 50;
      wt.streaks.push({
        x: wt.x + perpX * spread - Math.cos(ang) * 18,
        y: wt.y + perpY * spread - Math.sin(ang) * 18,
        vx: Math.cos(ang) * sSpeed,
        vy: Math.sin(ang) * sSpeed,
        len: 26 + Math.random() * 28,
        curve: (Math.random() - 0.5) * 16,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.2
      });
    }

    // Subtle acoustic wind boost when blowing
    SD.sound.updateWind(Math.max(1, state.snowLevel), state.wind + (isDirectional ? 55 : 28));
  }

  function updateTrees(dt) {
    for (let i = 0; i < state.trees.length; i++) {
      const tree = state.trees[i];
      // Elastic spring sway recovery
      const acc = -52 * (tree.sway || 0) - 7.2 * (tree.swayVel || 0);
      tree.swayVel = (tree.swayVel || 0) + acc * dt;
      tree.sway = Math.max(-0.22, Math.min(0.22, (tree.sway || 0) + tree.swayVel * dt));
      if (Math.abs(tree.sway) < 0.0005 && Math.abs(tree.swayVel) < 0.0005) {
        tree.sway = 0;
        tree.swayVel = 0;
      }

      // One-way downward gravity if snow is cleared underneath
      const surfY = SD.snow.getSurfaceY(tree.x);
      const targetY = Math.min(state.height - 2, surfY + 6);
      if (tree.y < targetY - 1) {
        tree.y = Math.min(targetY, tree.y + 220 * dt);
      } else if (tree.y > state.height - 2) {
        tree.y = state.height - 2;
      }
    }
  }

  SD.physics = {
    update(dt) {
      state.time += dt;
      SD.snow.updateSnowAndParticles(dt);
      updateWindTool(dt);
      updateFreeBalls(dt);
      updateStacks(dt);
      updateTrees(dt);
      resolveCollisions();
    }
  };
})();
