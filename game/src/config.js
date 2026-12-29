// Sheet geometry and tuning for Button & Brush, a top-down curling game.
// The sheet runs left (hack) to right (house) so a whole end reads at a glance.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = {
  left: 56, right: 1224, top: 128, bottom: 664,
  hackX: 150, hogX: 430, houseX: 1012, houseY: 396,
  houseRadius: 148, // the 12-foot ring
  teeLineX: 1012, backLineX: 1160, centerY: 396,
};
export const STONE_RADIUS = 17;
export const TEAMS = [
  { id: 0, name: 'YOU', color: '#e23b3b', dark: '#8f1d22', light: '#ff8a7a' },
  { id: 1, name: 'RIVAL', color: '#2f6fd0', dark: '#173f7d', light: '#8fc2ff' },
];
export const PHYSICS = {
  friction: 52,        // px/s^2 of ice drag on an unswept stone
  sweepFriction: 30,   // sweeping warms the ice: the stone runs farther
  curlAccel: 15,       // peak sideways pull from the turn, late in the slide
  restitution: 0.92,   // granite on granite is lively but not bouncy
  stopSpeed: 7,        // below this a stone is at rest
  minWeight: 210,      // slowest delivery (a soft guard)
  maxWeight: 640,      // heaviest takeout weight
  drawWeight: 300,     // weight that stops on the button, unswept
};
export const MATCH = { stonesPerEnd: 8, defaultEnds: 8 };
export function weightLabel(weight) {
  if (weight < 262) return 'Guard weight';
  if (weight < 292) return 'Soft draw';
  if (weight < 338) return 'Draw weight';
  if (weight < 392) return 'Firm draw / raise';
  if (weight < 478) return 'Hit weight';
  if (weight < 562) return 'Takeout weight';
  return 'Peel weight';
}
