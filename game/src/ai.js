// The rival skip: it reads the house, tries draws, guards, raises and
// takeouts in simulation, and plays the shot that leaves the best end.
// Difficulty is execution error, not blindness: a club skip misses by more.
import { PHYSICS, SHEET } from './config.js';
import { anyMoving, cloneStones, makeStone, stepStones } from './physics.js';
import { distanceToButton, inHouse, scoreEnd } from './rules.js';

function simulate(stones, team, angle, weight, spin) {
  const field = cloneStones(stones).filter((s) => !s.out);
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.vx = Math.cos(angle) * weight;
  stone.vy = Math.sin(angle) * weight;
  stone.spin = spin; stone.moving = true;
  field.push(stone);
  for (let t = 0; t < 14 && anyMoving(field); t += 1 / 60) stepStones(field, 1 / 60, false, null);
  return field;
}
// Value of a finished position for `team`: points are king, shot rock and
// guards in front of it are the currency that buys them.
function valueOf(stones, team) {
  const score = scoreEnd(stones);
  let value = 0;
  if (score.team === team) value += 3 + score.points * 1.6;
  else if (score.team === 1 - team) value -= 3 + score.points * 1.6;
  for (const s of stones) {
    if (s.out) continue;
    const d = distanceToButton(s);
    const sign = s.team === team ? 1 : -1;
    if (inHouse(s)) value += sign * Math.max(0, 1.5 - d / 130);
    else if (s.x > SHEET.hogX && s.x < SHEET.houseX - 120 && Math.abs(s.y - SHEET.centerY) < 120) {
      value += sign * 0.35; // a guard doing guard work
    }
  }
  return value;
}
function aimAt(x, y) { return Math.atan2(y - SHEET.centerY, x - SHEET.hackX); }

export function chooseAiShot(stones, team, stonesLeft, hasHammer, difficulty, random) {
  const candidates = [];
  const mine = stones.filter((s) => !s.out && s.team === team);
  const theirs = stones.filter((s) => !s.out && s.team !== team);
  const shot = scoreEnd(stones);
  const losing = shot.team === 1 - team;
  // Draws: to the button, either side of it, and behind cover.
  for (const [tx, ty] of [[SHEET.houseX, SHEET.houseY], [SHEET.houseX - 46, SHEET.houseY - 52],
    [SHEET.houseX - 46, SHEET.houseY + 52], [SHEET.houseX + 58, SHEET.houseY],
    [SHEET.houseX - 10, SHEET.houseY - 86], [SHEET.houseX - 10, SHEET.houseY + 86]]) {
    for (const spin of [-0.7, 0.7]) {
      const dist = Math.hypot(tx - SHEET.hackX, ty - SHEET.centerY);
      const weight = Math.sqrt(2 * PHYSICS.friction * dist) * 1.01;
      candidates.push({ angle: aimAt(tx, ty - spin * 34), weight, spin, kind: 'draw' });
    }
  }
  // Guards, when ahead or holding hammer late.
  if (!losing || hasHammer) {
    for (const gy of [-64, 0, 64]) {
      const gx = SHEET.houseX - SHEET.houseRadius - 92;
      const dist = Math.hypot(gx - SHEET.hackX, gy);
      candidates.push({
        angle: aimAt(gx, SHEET.centerY + gy), spin: gy === 0 ? 0.4 : Math.sign(gy) * 0.5,
        weight: Math.sqrt(2 * PHYSICS.friction * dist), kind: 'guard',
      });
    }
  }
  // Takeouts and raises on their counting stones, hit-and-stick when close.
  for (const target of theirs.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b)).slice(0, 3)) {
    for (const weight of [428, 492, 556]) {
      candidates.push({ angle: aimAt(target.x, target.y), weight, spin: 0.25, kind: 'takeout' });
      candidates.push({ angle: aimAt(target.x, target.y), weight, spin: -0.25, kind: 'takeout' });
    }
  }
  for (const own of mine.filter((s) => !inHouse(s) && s.x > SHEET.hogX)) {
    candidates.push({ angle: aimAt(own.x, own.y), weight: 402, spin: 0.2, kind: 'raise' });
  }
  let best = null;
  for (const c of candidates) {
    const after = simulate(stones, team, c.angle, c.weight, c.spin);
    let value = valueOf(after, team);
    if (stonesLeft === 1 && hasHammer && scoreEnd(after).team === -1) value += 0.8; // blank to keep hammer
    if (!best || value > best.value) best = { ...c, value };
  }
  // Execution error by level: rookie sprays, champion is a metronome.
  const err = [0.016, 0.009, 0.0045][difficulty] ?? 0.009;
  const wobble = () => (random() + random() + random() - 1.5) / 1.5;
  return {
    angle: best.angle + wobble() * err,
    weight: best.weight * (1 + wobble() * err * 1.7),
    spin: Math.max(-1, Math.min(1, best.spin + wobble() * 0.12)),
    kind: best.kind,
  };
}
export const AI_LEVELS = ['Rookie skip', 'Club skip', 'Champion skip'];
