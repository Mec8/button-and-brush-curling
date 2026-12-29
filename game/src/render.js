// Drawing the rink from above: pebbled ice, the house, granite stones with
// coloured handles, brush trails, ice spray and the aiming line.
import { SHEET, STONE_RADIUS, TEAMS, VIEW } from './config.js';
import { distanceToButton, inHouse } from './rules.js';

const speckles = [];
{
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 900; i++) {
    speckles.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.6 + rand() * 1.7, a: 0.05 + rand() * 0.16,
    });
  }
}
export function drawRink(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0d2138'); bg.addColorStop(1, '#081627');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Boards with original rink advertising.
  ctx.fillStyle = '#123a5e';
  ctx.fillRect(SHEET.left - 16, SHEET.top - 30, SHEET.right - SHEET.left + 32, 22);
  ctx.fillRect(SHEET.left - 16, SHEET.bottom + 8, SHEET.right - SHEET.left + 32, 22);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  const ads = ['BUTTON & BRUSH', 'PEBBLE ICE Co.', 'HURRY HARD!', 'GRANITE & SONS', 'SWEEP CITY'];
  ads.forEach((text, i) => {
    ctx.fillStyle = i % 2 ? '#9fd0ff' : '#ffd166';
    const x = 190 + i * 228;
    ctx.fillText(text, x, SHEET.top - 15);
    ctx.fillText(ads[(i + 2) % ads.length], x, SHEET.bottom + 23);
  });
  // Ice.
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, '#dceefb'); ice.addColorStop(0.55, '#eef7ff'); ice.addColorStop(1, '#d8ecfa');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  for (const s of speckles) {
    ctx.fillStyle = `rgba(120,170,215,${s.a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // The house: 12, 8 and 4 foot rings around the button.
  const ring = (r, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2); ctx.fill();
  };
  ring(SHEET.houseRadius, '#2f6fd0');
  ring(SHEET.houseRadius * 0.68, '#f4f9ff');
  ring(SHEET.houseRadius * 0.38, '#e23b3b');
  ring(17, '#f4f9ff');
  ring(6, '#173f7d');
  // Lines: centre, hog, tee, back, and the hack.
  ctx.strokeStyle = 'rgba(40,90,150,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.centerY); ctx.lineTo(SHEET.right, SHEET.centerY); ctx.stroke();
  ctx.strokeStyle = '#e23b3b'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.top); ctx.lineTo(SHEET.hogX, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,90,150,0.8)'; ctx.lineWidth = 3;
  for (const x of [SHEET.teeLineX, SHEET.backLineX]) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.top); ctx.lineTo(x, SHEET.bottom); ctx.stroke();
  }
  ctx.fillStyle = '#33475e';
  ctx.fillRect(SHEET.hackX - 26, SHEET.centerY - 4, 20, 8);
  ctx.fillRect(SHEET.hackX - 26, SHEET.centerY - 26, 8, 18);
  ctx.fillRect(SHEET.hackX - 26, SHEET.centerY + 8, 8, 18);
  ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = 'rgba(30,70,120,0.75)';
  ctx.fillText('HOG LINE', SHEET.hogX, SHEET.top + 18);
  ctx.fillText('TEE', SHEET.teeLineX, SHEET.top + 18);
  ctx.fillText('BACK LINE', SHEET.backLineX, SHEET.top + 18);
  ctx.fillText('HACK', SHEET.hackX - 16, SHEET.centerY + 52);
}
export function drawStone(ctx, stone, isShotRock) {
  if (stone.out) return;
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(20,50,90,0.28)';
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 5, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS);
  granite.addColorStop(0, '#c9d4de'); granite.addColorStop(0.65, '#7e8fa0'); granite.addColorStop(1, '#4c5b6a');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,45,60,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = team.color;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle);
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.roundRect(-11, -3.4, 22, 6.8, 3.4); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.roundRect(-11, -3.4, 22, 2.6, 1.3); ctx.fill();
  ctx.restore();
  if (isShotRock) {
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_RADIUS + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}
export function drawAim(ctx, points, rest, team) {
  ctx.fillStyle = TEAMS[team].color;
  points.forEach((p, i) => {
    ctx.globalAlpha = Math.max(0.12, 0.85 - i * 0.035);
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2 - Math.min(2.4, i * 0.09), 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = TEAMS[team].color; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_RADIUS, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rest.x - 9, rest.y); ctx.lineTo(rest.x + 9, rest.y);
  ctx.moveTo(rest.x, rest.y - 9); ctx.lineTo(rest.x, rest.y + 9);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
// The brush: two sweepers' broom heads scrubbing just ahead of the stone,
// leaving the polished trail the judge looks for.
export function drawBrushTrail(ctx, trail) {
  for (const p of trail) {
    ctx.fillStyle = `rgba(255,255,255,${p.a * 0.45})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 13, p.rot, 0, Math.PI * 2); ctx.fill();
  }
}
export function drawBrush(ctx, stone, time) {
  if (!stone || stone.out) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 20) return;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * 26 + side * 2) * 13;
    const bx = stone.x + ux * 34 - uy * (side * 20 + scrub * 0.4);
    const by = stone.y + uy * 34 + ux * (side * 20 + scrub * 0.4);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - ux * 6 - uy * scrub, by - uy * 6 + ux * scrub);
    ctx.lineTo(bx - ux * 44 - uy * (scrub + side * 16), by - uy * 44 + ux * (scrub + side * 16));
    ctx.stroke();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = side < 0 ? '#e23b3b' : '#2f6fd0';
    ctx.beginPath(); ctx.roundRect(-6, -17, 12, 34, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -14; i <= 14; i += 4) ctx.fillRect(3, i, 5, 2);
    ctx.restore();
  }
}
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}
export function countingStones(stones) {
  return stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
}
