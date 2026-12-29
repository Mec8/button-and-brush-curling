// Curling rules: who counts, the hammer, blank ends, the free guard zone.
import { SHEET, STONE_RADIUS } from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}
export function inHouse(stone) {
  return !stone.out && distanceToButton(stone) <= SHEET.houseRadius + STONE_RADIUS;
}
// Only the team with the closest stone scores: one point per stone of theirs
// nearer the button than the opponent's best. No stone in the house = blank.
export function scoreEnd(stones) {
  const counting = stones.filter(inHouse)
    .map((s) => ({ team: s.team, d: distanceToButton(s) }))
    .sort((a, b) => a.d - b.d);
  if (!counting.length) return { team: -1, points: 0, shotRock: null };
  const winner = counting[0].team;
  let points = 0;
  for (const c of counting) { if (c.team !== winner) break; points++; }
  return { team: winner, points, shotRock: counting[0] };
}
export function shotRockTeam(stones) {
  const s = scoreEnd(stones);
  return s.team;
}
// A guard sits between the hog line and the house, outside the rings.
export function isGuard(stone) {
  return !stone.out && stone.x > SHEET.hogX && stone.x < SHEET.houseX - SHEET.houseRadius
    && Math.abs(stone.y - SHEET.centerY) < SHEET.houseRadius + 40;
}
// Free guard zone: before the fifth stone of the end, an opponent guard may
// not be removed. If it was, the guard is restored and the shooter comes off.
export function freeGuardViolation(before, after, shooterTeam, stonesThrown) {
  if (stonesThrown >= 5) return null;
  for (const old of before) {
    if (old.team === shooterTeam || !isGuard(old)) continue;
    const now = after.find((s) => s.id === old.id);
    if (now && (now.out || !isGuard(now))) return { guard: old, now };
  }
  return null;
}
// Hammer: the team that did not score throws last next end; a blank keeps it.
export function nextHammer(hammer, scoredTeam) {
  if (scoredTeam === -1) return hammer;
  return 1 - scoredTeam;
}
export function deliveryOrder(hammer, stonesPerEnd) {
  const order = [];
  for (let i = 0; i < stonesPerEnd; i++) order.push(1 - hammer, hammer);
  return order;
}
