// Button & Brush: match flow, input, sweeping, and the frame loop.
// Aim with the mouse, set weight and turn, deliver, then hold to sweep.
import { MATCH, PHYSICS, SHEET, TEAMS, weightLabel } from './config.js';
import { anyMoving, cloneStones, makeStone, predictPath, speedOf, stepStones } from './physics.js';
import { deliveryOrder, freeGuardViolation, nextHammer, scoreEnd } from './rules.js';
import { chooseAiShot } from './ai.js';
import { countingStones, drawAim, drawBrush, drawBrushTrail, drawParticles, drawRink, drawStone } from './render.js';
import { clack, clickSound, endChime, isMuted, releaseWhoosh, setMuted, slideSound, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const state = {
  phase: 'menu', // menu | aim | sliding | endDone | matchDone
  ends: MATCH.defaultEnds, level: 1, twoPlayer: false,
  end: 1, hammer: 1, scores: [0, 0], endScores: [],
  stones: [], order: [], thrown: 0, live: null, before: null,
  aimAngle: 0, weight: PHYSICS.drawWeight, spin: 0.55,
  sweeping: false, speed: 1, particles: [], trail: [], bannerUntil: 0,
  aiTimer: 0, nextId: 1, time: 0, message: '',
};
function banner(text, seconds = 2.6) {
  $('banner').textContent = text;
  state.bannerUntil = state.time + seconds;
}
function currentTeam() { return state.order[state.thrown]; }
function stonesLeftFor(team) {
  return state.order.slice(state.thrown).filter((t) => t === team).length;
}
function startMatch() {
  state.scores = [0, 0]; state.endScores = []; state.end = 1; state.hammer = 1;
  startEnd();
  banner(state.twoPlayer ? 'Red throws first — blue has the hammer 🔨'
    : 'You throw first — the rival holds the hammer 🔨', 3.2);
}
function startEnd() {
  state.stones = []; state.thrown = 0; state.live = null; state.trail = [];
  state.order = deliveryOrder(state.hammer, MATCH.stonesPerEnd);
  state.phase = 'aim';
  maybeAiTurn();
  refreshHud();
}
function deliver(team, angle, weight, spin) {
  state.before = cloneStones(state.stones);
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.id = state.nextId++;
  stone.vx = Math.cos(angle) * weight;
  stone.vy = Math.sin(angle) * weight;
  stone.spin = spin; stone.moving = true;
  state.stones.push(stone);
  state.live = stone;
  state.thrown++;
  state.phase = 'sliding';
  state.trail = [];
  releaseWhoosh();
  refreshHud();
}
function humanDeliver() {
  if (state.phase !== 'aim' || (!state.twoPlayer && currentTeam() !== 0)) return;
  unlockAudio();
  deliver(currentTeam(), state.aimAngle, state.weight, state.spin);
}
function maybeAiTurn() {
  if (state.phase === 'aim' && !state.twoPlayer && currentTeam() === 1) state.aiTimer = 0.9;
}
function aiDeliver() {
  const shot = chooseAiShot(state.stones, 1, stonesLeftFor(1),
    state.hammer === 1, state.level, Math.random);
  state.aimAngle = shot.angle; state.weight = shot.weight; state.spin = shot.spin;
  banner(`Rival plays a ${shot.kind}…`, 1.6);
  deliver(1, shot.angle, shot.weight, shot.spin);
}
function finishStone() {
  slideSound(0, false);
  // Hog line: a stone that never crossed it (and touched nothing) is removed.
  const live = state.live;
  if (live && !live.out && live.x < SHEET.hogX && state.before.length === state.stones.length - 1
      && state.before.every((b) => {
        const now = state.stones.find((s) => s.id === b.id);
        return now && Math.hypot(now.x - b.x, now.y - b.y) < 1;
      })) {
    live.out = true;
    banner('Hogged! It never crossed the hog line 🐷', 2.4);
  }
  const violation = freeGuardViolation(state.before, state.stones, live.team, state.thrown);
  if (violation) {
    const guard = state.stones.find((s) => s.id === violation.guard.id);
    Object.assign(guard, { x: violation.guard.x, y: violation.guard.y, vx: 0, vy: 0, out: false, moving: false });
    live.out = true;
    banner('Free guard zone! Guard restored, shooter removed 🚧', 3);
  }
  state.live = null;
  if (state.thrown >= state.order.length) return finishEnd();
  state.phase = 'aim';
  const shot = scoreEnd(state.stones);
  if (shot.team !== -1) {
    banner(`${TEAMS[shot.team].name} lying ${shot.points} 🥌`, 1.8);
  }
  maybeAiTurn();
  refreshHud();
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endScores.push(result);
  if (result.team !== -1) state.scores[result.team] += result.points;
  const tied = state.scores[0] === state.scores[1];
  const lastEnd = state.end >= state.ends;
  endChime(result.points, result.team === 0);
  if (lastEnd && !tied) {
    state.phase = 'matchDone';
    const winner = state.scores[0] > state.scores[1] ? 0 : 1;
    banner(`🏆 ${TEAMS[winner].name} WIN ${state.scores[winner]}–${state.scores[1 - winner]}!`, 999);
    showPanel(true);
  } else {
    state.phase = 'endDone';
    const text = result.team === -1
      ? `Blank end — hammer stays with ${TEAMS[state.hammer].name} 🔨`
      : `${TEAMS[result.team].name} score ${result.points}! ${state.scores[0]}–${state.scores[1]}`;
    banner(lastEnd && tied ? 'Tied! Extra end decides it ⚡' : text, 999);
    state.hammer = nextHammer(state.hammer, result.team);
    setTimeout(() => { state.end++; startEnd(); }, 3400);
  }
  refreshHud();
}
function refreshHud() {
  $('youScore').textContent = state.scores[0];
  $('rivalScore').textContent = state.scores[1];
  $('endLabel').textContent = state.end > state.ends
    ? `EXTRA END ${state.end - state.ends}` : `END ${state.end} / ${state.ends}`;
  $('hammerLabel').textContent = `🔨 Hammer: ${TEAMS[state.hammer].name}`;
  const dots = (team) => {
    const left = state.phase === 'menu' ? MATCH.stonesPerEnd : stonesLeftFor(team);
    return '●'.repeat(left) + '○'.repeat(MATCH.stonesPerEnd - left);
  };
  $('youStones').textContent = dots(0);
  $('youStones').style.color = '#ff8a7a';
  $('rivalStones').textContent = dots(1);
  $('rivalStones').style.color = '#8fc2ff';
  const team = currentTeam();
  $('shotLabel').textContent = state.phase === 'aim'
    ? `${TEAMS[team].name} to throw · stone ${state.thrown + 1} of ${state.order.length}`
    : state.phase === 'sliding' ? 'Hurry hard! Hold to sweep 🧹' : '';
  $('deliver').classList.toggle('hidden', state.phase !== 'aim');
  $('sweep').classList.toggle('hidden', state.phase !== 'sliding');
  $('weightLabel').textContent = weightLabel(state.weight);
  $('turnLabel').textContent = state.spin < -0.08 ? 'Curl ↶' : state.spin > 0.08 ? 'Curl ↷' : 'Straight';
}
function showPanel(matchOver) {
  $('overlay').classList.remove('hidden');
  if (matchOver) $('start').textContent = '🥌 Play again';
}
// ---- input ---------------------------------------------------------------
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height,
  };
}
canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'aim') return;
  const p = canvasPoint(event);
  state.aimAngle = Math.max(-0.32, Math.min(0.32,
    Math.atan2(p.y - SHEET.centerY, Math.max(60, p.x - SHEET.hackX))));
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  if (state.phase === 'sliding') state.sweeping = true;
  else if (state.phase === 'aim' && event.pointerType === 'touch') {
    const p = canvasPoint(event);
    state.aimAngle = Math.max(-0.32, Math.min(0.32,
      Math.atan2(p.y - SHEET.centerY, Math.max(60, p.x - SHEET.hackX))));
  }
});
window.addEventListener('pointerup', () => { state.sweeping = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  setWeight(state.weight - Math.sign(event.deltaY) * 9);
}, { passive: false });
function setWeight(w) {
  state.weight = Math.max(PHYSICS.minWeight, Math.min(PHYSICS.maxWeight, w));
  $('weight').value = state.weight;
  refreshHud();
}
function setSpin(s) {
  state.spin = Math.max(-1, Math.min(1, s));
  $('turn').value = state.spin * 100;
  refreshHud();
}
$('weight').addEventListener('input', (e) => setWeight(Number(e.target.value)));
$('turn').addEventListener('input', (e) => setSpin(Number(e.target.value) / 100));
$('turnLeft').addEventListener('click', () => { setSpin(-0.65); clickSound(); });
$('turnRight').addEventListener('click', () => { setSpin(0.65); clickSound(); });
$('deliver').addEventListener('click', humanDeliver);
const sweepBtn = $('sweep');
sweepBtn.addEventListener('pointerdown', () => { state.sweeping = true; });
sweepBtn.addEventListener('pointerup', () => { state.sweeping = false; });
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    unlockAudio();
    if (state.phase === 'aim') humanDeliver();
    else if (state.phase === 'sliding') state.sweeping = true;
  }
  if (event.key === 'ArrowUp') setWeight(state.weight + 8);
  if (event.key === 'ArrowDown') setWeight(state.weight - 8);
  if (event.key === 'ArrowLeft') setSpin(state.spin - 0.1);
  if (event.key === 'ArrowRight') setSpin(state.spin + 0.1);
  if (event.key === 'a' || event.key === 'A') state.aimAngle -= 0.004;
  if (event.key === 'd' || event.key === 'D') state.aimAngle += 0.004;
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') state.sweeping = false;
});
$('soundBtn').addEventListener('click', () => {
  setMuted(!isMuted());
  $('soundBtn').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
});
$('speedBtn').addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : 1;
  $('speedBtn').textContent = `⏩ ${state.speed}×`;
});
$('helpBtn').addEventListener('click', () => showPanel(false));
$('newBtn').addEventListener('click', () => showPanel(false));
$('endsOpts').addEventListener('click', (e) => {
  if (!e.target.dataset.ends) return;
  state.ends = Number(e.target.dataset.ends);
  [...$('endsOpts').children].forEach((b) => b.classList.toggle('on', b === e.target));
});
$('levelOpts').addEventListener('click', (e) => {
  if (e.target.dataset.level === undefined) return;
  const level = Number(e.target.dataset.level);
  state.twoPlayer = level === 3;
  state.level = Math.min(2, level);
  [...$('levelOpts').children].forEach((b) => b.classList.toggle('on', b === e.target));
});
$('start').addEventListener('click', () => {
  unlockAudio(); clickSound();
  $('overlay').classList.add('hidden');
  startMatch();
});
// ---- frame loop ----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const dt = rawDt * state.speed;
  state.time += dt;
  if (state.time > state.bannerUntil) $('banner').textContent = '';
  if (state.aiTimer > 0 && state.phase === 'aim') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) aiDeliver();
  }
  if (state.phase === 'sliding') {
    const hits = stepStones(state.stones, dt, state.sweeping, state.live);
    for (const hit of hits) {
      clack(hit.force);
      for (let i = 0; i < 10; i++) {
        state.particles.push({
          x: hit.x, y: hit.y, r: 1 + Math.random() * 2.4, life: 0.9,
          vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130,
        });
      }
    }
    if (state.live && !state.live.out) {
      slideSound(speedOf(state.live), state.sweeping && speedOf(state.live) > 30);
      if (state.sweeping && speedOf(state.live) > 40) {
        state.trail.push({
          x: state.live.x + state.live.vx * 0.05, y: state.live.y + state.live.vy * 0.05,
          a: 0.85, rot: Math.atan2(state.live.vy, state.live.vx),
        });
        if (state.trail.length > 90) state.trail.shift();
      }
    }
    if (!anyMoving(state.stones)) finishStone();
  }
  for (const p of state.particles) { p.x += p.vx * rawDt; p.y += p.vy * rawDt; p.life -= rawDt * 1.6; }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const t of state.trail) t.a -= rawDt * 0.16;
  state.trail = state.trail.filter((t) => t.a > 0);
  draw();
  requestAnimationFrame(frame);
}
function draw() {
  drawRink(ctx);
  const counting = countingStones(state.stones);
  const shotRock = counting[0];
  const score = scoreEnd(state.stones);
  if (state.phase === 'aim' && (state.twoPlayer || currentTeam() === 0)) {
    const preview = predictPath(state.stones, state.aimAngle, state.weight, state.spin);
    drawAim(ctx, preview.points, { x: preview.restX, y: preview.restY }, currentTeam());
    drawStone(ctx, { team: currentTeam(), x: SHEET.hackX, y: SHEET.centerY, angle: 0, out: false }, false);
  }
  drawBrushTrail(ctx, state.trail);
  for (const stone of state.stones) {
    const counts = score.team === stone.team && counting.indexOf(stone) < score.points;
    drawStone(ctx, stone, stone === shotRock && counts);
  }
  drawBrush(ctx, state.phase === 'sliding' ? state.live : null, state.time);
  drawParticles(ctx, state.particles);
}
// Screenshot scenes (?shot=cover|aim|end): real renders of a real position,
// set up so the house, both teams, brush trail, end, hammer and score show.
function setupShot(kind) {
  $('overlay').classList.add('hidden');
  state.scores = [4, 3]; state.end = 6; state.ends = 8; state.hammer = 0;
  state.order = deliveryOrder(0, MATCH.stonesPerEnd);
  const placed = [
    [1, 700, 322], [0, 742, 462], [1, 968, 330], [0, 1002, 428],
    [1, 1058, 352], [0, 1036, 452], [1, 920, 486], [0, 884, 300],
    [1, 1096, 438], [0, 986, 382],
  ];
  state.stones = placed.map(([team, x, y], i) => {
    const s = makeStone(team, x, y); s.id = i + 1; s.angle = i * 0.7; return s;
  });
  state.nextId = 11;
  if (kind === 'cover') {
    state.thrown = 11;
    const live = makeStone(0, 772, 372);
    live.id = 11; live.vx = 205; live.vy = 26; live.spin = 0.7; live.moving = true;
    state.stones.push(live); state.live = live; state.phase = 'sliding';
    state.sweeping = true;
    for (let i = 0; i < 26; i++) {
      state.trail.push({ x: 772 - i * 13, y: 372 - i * 1.7 + Math.sin(i) * 5, a: 0.9 - i * 0.03, rot: 0.12 });
    }
    banner('Sweep it to the button! 🧹', 999);
  } else if (kind === 'aim') {
    state.thrown = 11; state.phase = 'aim';
    state.aimAngle = -0.045; setWeight(318); setSpin(-0.6);
    banner('Your stone — hammer in hand 🔨', 999);
  } else {
    state.thrown = 16; state.phase = 'endDone';
    banner('YOU score 2! 6–3 after 6 ends 🎉', 999);
    state.scores = [6, 3];
  }
  refreshHud();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot); else refreshHud();
requestAnimationFrame(frame);
