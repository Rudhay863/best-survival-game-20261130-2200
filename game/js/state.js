// Ember Hollow — game state and tuning.
// One shared state object; every other module reads and mutates it.
var EH = window.EH || {};
window.EH = EH;

EH.CONFIG = {
  worldWidth: 2600,
  worldHeight: 1900,
  dayLengthSec: 110,
  playerSpeed: 195,
  playerRadius: 18,
  gatherRange: 100,
  gatherSeconds: 0.55,
  axeRange: 88,
  axeArc: 1.9,
  axeDamage: 34,
  wolfSpeed: 152,
  wolfHealth: 100,
  wolfBite: 12,
  wolfBiteCooldown: 1.2,
  fireLightRadius: 175,
  torchLightRadius: 115,
  hungerDrainPerSec: 0.5,
  starveDamagePerSec: 2,
  regenNearFirePerSec: 3,
  regenFedPerSec: 1,
};

EH.RECIPES = {
  campfire: { label: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, hint: 'Light that wolves fear' },
  wall: { label: 'Palisade', key: '2', cost: { wood: 4 }, hint: 'A wall wolves cannot cross' },
  torch: { label: 'Torch post', key: '3', cost: { wood: 2, fiber: 1 }, hint: 'A small ring of light' },
  stew: { label: 'Berry stew', key: '4', cost: { berry: 3 }, hint: 'Eat: restores 45 hunger' },
};

EH.RESOURCE_LABEL = { wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fibre' };

EH.phaseName = function (t) {
  if (t < 0.06) return 'Dawn';
  if (t < 0.22) return 'Morning';
  if (t < 0.38) return 'Midday';
  if (t < 0.5) return 'Afternoon';
  if (t < 0.56) return 'Dusk';
  if (t < 0.75) return 'Night';
  if (t < 0.94) return 'Deep night';
  return 'Pre-dawn';
};

EH.daylight = function (t) {
  return 0.5 + 0.5 * Math.cos((t - 0.25) * Math.PI * 2);
};

EH.isNight = function (state) {
  return EH.daylight(state.timeOfDay) < 0.4;
};

EH.newGameState = function () {
  return {
    phase: 'title', // title | play | over | paused
    timeOfDay: 0.08, // 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight
    day: 1,
    elapsedSec: 0,
    player: {
      x: 1300, y: 950, facing: 0, moving: false,
      health: 100, hunger: 100, swing: 0, swingAngle: 0,
      hurtFlash: 0, gatherTarget: null, gatherProgress: 0,
    },
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    resources: [],
    structures: [],
    wolves: [],
    particles: [],
    floats: [],
    rain: [],
    weather: { raining: false, rainTimer: 26, intensity: 0 },
    fireflies: [],
    camera: { x: 0, y: 0 },
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0, down: false },
    keys: {},
    toasts: [],
    stats: { gathered: 0, built: 0, wolvesSlain: 0, eaten: 0 },
    spawnTimer: 6,
    message: '',
    messageTimer: 0,
    groundCanvas: null,
    seed: 20261201,
  };
};

// Deterministic random from a seed, so the world is stable per game.
EH.makeRng = function (seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

EH.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
EH.dist = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };
EH.angleTo = function (ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); };
EH.angleDiff = function (a, b) {
  var d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
