// Stone physics: ice friction, the late curl from the turn, sweeping that
// straightens and extends the slide, and granite-on-granite collisions.
import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, out: false, swept: 0 };
}
export function speedOf(stone) { return Math.hypot(stone.vx, stone.vy); }
export function cloneStones(stones) { return stones.map((s) => ({ ...s })); }

// Advance every stone by dt seconds. `sweeping` is true while the brush is
// down on the running stone. Returns collision events for sound and sparks.
export function stepStones(stones, dt, sweeping, liveStone) {
  const hits = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (s.out || !s.moving) continue;
      const speed = speedOf(s);
      if (speed < PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const ux = s.vx / speed, uy = s.vy / speed;
      const brushed = sweeping && s === liveStone;
      if (brushed) s.swept = Math.min(1, s.swept + h * 2.2);
      else s.swept = Math.max(0, s.swept - h * 0.8);
      const drag = PHYSICS.friction - (PHYSICS.friction - PHYSICS.sweepFriction) * s.swept;
      // Curl grows as the stone slows: the turn bites late, like real ice.
      const late = Math.min(1, Math.max(0, 1 - speed / 340));
      const curl = PHYSICS.curlAccel * s.spin * late * late * (1 - 0.72 * s.swept);
      s.vx += (-ux * drag - uy * curl) * h;
      s.vy += (-uy * drag + ux * curl) * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (s.x > SHEET.right + 30 || s.y < SHEET.top - 26 || s.y > SHEET.bottom + 26 || s.x < SHEET.left - 40) {
        s.out = true; s.moving = false;
      }
    }
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const min = STONE_RADIUS * 2;
        if (dist === 0 || dist >= min) continue;
        const nx = dx / dist, ny = dy / dist;
        const push = (min - dist) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const impulse = -(1 + PHYSICS.restitution) * rel / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          // A glancing hit hands over a little of the turn.
          const handed = a.spin * 0.25;
          b.spin = Math.max(-1, Math.min(1, b.spin + handed));
          a.spin *= 0.75;
          if (speedOf(a) >= PHYSICS.stopSpeed) a.moving = true;
          if (speedOf(b) >= PHYSICS.stopSpeed) b.moving = true;
          hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: Math.abs(rel) });
        }
      }
    }
  }
  return hits;
}
export function anyMoving(stones) { return stones.some((s) => s.moving && !s.out); }

// Dotted aiming line: simulate the delivery alone, fading where it gets vague.
export function predictPath(stones, angle, weight, spin) {
  const ghost = makeStone(0, SHEET.hackX, SHEET.centerY);
  ghost.vx = Math.cos(angle) * weight;
  ghost.vy = Math.sin(angle) * weight;
  ghost.spin = spin; ghost.moving = true;
  const field = [...cloneStones(stones).filter((s) => !s.out), ghost];
  const points = [];
  for (let t = 0; t < 7 && ghost.moving && !ghost.out; t += 1 / 60) {
    stepStones(field, 1 / 60, false, null);
    if (Math.round(t * 60) % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
  }
  return { points, restX: ghost.x, restY: ghost.y, out: ghost.out };
}
