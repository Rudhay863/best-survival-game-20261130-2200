// Ember Hollow — world generation and terrain drawing.
// Builds the hollow: pines, boulders, berry bushes, grass, ponds and clearings.
var EH = window.EH || {};
window.EH = EH;

EH.POND_LIST = [
  { x: 520, y: 420, rx: 190, ry: 120 },
  { x: 2080, y: 1480, rx: 230, ry: 140 },
];

EH.inPond = function (x, y) {
  for (var i = 0; i < EH.POND_LIST.length; i++) {
    var p = EH.POND_LIST[i];
    var dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
};

EH.generateWorld = function (state) {
  var rng = EH.makeRng(state.seed);
  var W = EH.CONFIG.worldWidth, H = EH.CONFIG.worldHeight;
  var list = [];
  function farFromSpawn(x, y) {
    return EH.dist(x, y, state.player.x, state.player.y) > 260;
  }
  function place(kind, count, minGap) {
    var tries = 0;
    while (count > 0 && tries < 4000) {
      tries++;
      var x = 70 + rng() * (W - 140);
      var y = 70 + rng() * (H - 140);
      if (!farFromSpawn(x, y) || EH.inPond(x, y)) continue;
      var ok = true;
      for (var i = 0; i < list.length; i++) {
        if (EH.dist(x, y, list[i].x, list[i].y) < minGap) { ok = false; break; }
      }
      if (!ok) continue;
      var r = { kind: kind, x: x, y: y, variant: Math.floor(rng() * 3), sway: rng() * Math.PI * 2 };
      if (kind === 'tree') { r.health = 3; r.maxHealth = 3; r.radius = 26; }
      if (kind === 'rock') { r.health = 3; r.maxHealth = 3; r.radius = 24; }
      if (kind === 'bush') { r.health = 1; r.maxHealth = 1; r.radius = 22; r.picked = false; }
      if (kind === 'grass') { r.health = 1; r.maxHealth = 1; r.radius = 14; }
      list.push(r);
      count--;
    }
  }
  place('tree', 74, 74);
  place('rock', 30, 90);
  place('bush', 26, 110);
  place('grass', 90, 46);
  // A friendly starter cluster near spawn so the first minutes teach gathering.
  var starter = [
    { kind: 'tree', x: 1180, y: 830 }, { kind: 'tree', x: 1420, y: 830 },
    { kind: 'rock', x: 1180, y: 1080 }, { kind: 'bush', x: 1450, y: 1060 },
    { kind: 'grass', x: 1330, y: 800 }, { kind: 'grass', x: 1270, y: 1120 },
  ];
  starter.forEach(function (s, i) {
    var r = { kind: s.kind, x: s.x, y: s.y, variant: i % 3, sway: i * 1.7 };
    if (s.kind === 'tree' || s.kind === 'rock') { r.health = 3; r.maxHealth = 3; }
    if (s.kind === 'bush' || s.kind === 'grass') { r.health = 1; r.maxHealth = 1; }
    r.radius = s.kind === 'tree' ? 26 : s.kind === 'rock' ? 24 : s.kind === 'bush' ? 22 : 14;
    list.push(r);
  });
  state.resources = list;
  state.fireflies = [];
  for (var f = 0; f < 46; f++) {
    state.fireflies.push({
      x: rng() * W, y: rng() * H,
      phase: rng() * Math.PI * 2, speed: 0.4 + rng() * 0.8,
    });
  }
  EH.paintGround(state);
};

// Pre-render the ground once: moss, dirt patches, flowers and fallen leaves.
EH.paintGround = function (state) {
  var W = EH.CONFIG.worldWidth, H = EH.CONFIG.worldHeight;
  var cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d');
  var rng = EH.makeRng(state.seed + 77);
  ctx.fillStyle = '#4a6b35';
  ctx.fillRect(0, 0, W, H);
  var patches = [
    ['#557a3c', 150], ['#3f5f2e', 120], ['#6b7f3f', 90], ['#7a6a45', 55],
  ];
  patches.forEach(function (p) {
    ctx.fillStyle = p[0];
    for (var i = 0; i < p[1]; i++) {
      var x = rng() * W, y = rng() * H, r = 16 + rng() * 52;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
  });
  // Dirt clearings and a worn path through the middle.
  ctx.fillStyle = '#8a6f4d';
  for (var d = 0; d < 16; d++) {
    var x = 200 + rng() * (W - 400), y = 200 + rng() * (H - 400), r = 22 + rng() * 44;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  // Speckles: grass blades, leaves, tiny flowers.
  for (var s = 0; s < 5200; s++) {
    var x = rng() * W, y = rng() * H;
    ctx.fillStyle = rng() < 0.5 ? '#5d8442' : '#3c5a2c';
    ctx.fillRect(x, y, 2, 4 + rng() * 3);
  }
  for (var fl = 0; fl < 240; fl++) {
    var x = rng() * W, y = rng() * H;
    ctx.fillStyle = ['#e8d27a', '#d98a9e', '#e8e8e8'][Math.floor(rng() * 3)];
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  state.groundCanvas = cv;
};

EH.resourceYield = function (r) {
  if (r.kind === 'tree') return { wood: 2 };
  if (r.kind === 'rock') return { stone: 2 };
  if (r.kind === 'bush') return { berry: 4 };
  if (r.kind === 'grass') return { fiber: 1 };
  return {};
};

EH.resourceLabel = function (r) {
  if (r.kind === 'tree') return 'Pine';
  if (r.kind === 'rock') return 'Boulder';
  if (r.kind === 'bush') return r.picked ? 'Picked bush' : 'Berry bush';
  return 'Tuft grass';
};

// A resource gives its yield and loses one health; bushes regrow at dawn.
EH.harvestHit = function (state, r) {
  var yieldMap = EH.resourceYield(r);
  Object.keys(yieldMap).forEach(function (k) {
    state.inventory[k] += yieldMap[k];
    state.stats.gathered += yieldMap[k];
  });
  r.health -= 1;
  if (r.kind === 'bush') r.picked = true;
  if (r.health <= 0 && r.kind !== 'bush') {
    var idx = state.resources.indexOf(r);
    if (idx >= 0) state.resources.splice(idx, 1);
  }
  EH.spawnFloat(state, r.x, r.y - 26, EH.yieldText(yieldMap), '#ffe9a8');
};

EH.yieldText = function (yieldMap) {
  return Object.keys(yieldMap).map(function (k) {
    return '+' + yieldMap[k] + ' ' + EH.RESOURCE_LABEL[k];
  }).join('  ');
};

EH.spawnFloat = function (state, x, y, text, color) {
  state.floats.push({ x: x, y: y, text: text, color: color || '#ffffff', life: 1.4, maxLife: 1.4 });
};

EH.spawnParticles = function (state, x, y, n, color, speed) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2;
    var sp = (speed || 60) * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.5 + Math.random() * 0.5, maxLife: 1, size: 2 + Math.random() * 3, color: color,
    });
  }
};
