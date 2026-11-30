// Ember Hollow — bootstrap, game loop, input, weather and the day rollover.
var EH = window.EH || {};
window.EH = EH;

EH.state = null;
EH.canvas = null;
EH.ctx = null;

EH.start = function () {
  EH.canvas = document.getElementById('game');
  EH.ctx = EH.canvas.getContext('2d');
  EH.resizeCanvas();
  window.addEventListener('resize', EH.resizeCanvas);
  EH.state = EH.newGameState();
  EH.generateWorld(EH.state);
  EH.bindInput();
  EH.bindButtons();
  EH.updateHud(EH.state);
  requestAnimationFrame(EH.loop);
};

EH.resizeCanvas = function () {
  if (!EH.canvas) return;
  EH.canvas.width = window.innerWidth;
  EH.canvas.height = window.innerHeight;
};

EH.bindButtons = function () {
  var startBtn = document.getElementById('start-btn');
  if (startBtn) startBtn.addEventListener('click', function () { EH.beginPlay(); });
  var againBtn = document.getElementById('again-btn');
  if (againBtn) againBtn.addEventListener('click', function () { EH.restart(); });
  var resumeBtn = document.getElementById('resume-btn');
  if (resumeBtn) resumeBtn.addEventListener('click', function () { EH.togglePause(); });
  Object.keys(EH.RECIPES).forEach(function (key) {
    var btn = document.getElementById('craft-' + key);
    if (btn) btn.addEventListener('click', function () { EH.craft(EH.state, key); });
  });
  var eatBtn = document.getElementById('eat-btn');
  if (eatBtn) eatBtn.addEventListener('click', function () { EH.eatBerry(EH.state); });
};

EH.beginPlay = function () {
  EH.ensureAudio();
  EH.state.phase = 'play';
  EH.hideOverlays();
  EH.toast(EH.state, 'Survive. Gather by day, keep the fire lit by night.');
  EH.toast(EH.state, 'WASD move · Click axe/gather · E work · Q eat · 1-4 craft');
};

EH.restart = function () {
  EH.state = EH.newGameState();
  EH.generateWorld(EH.state);
  EH.hideOverlays();
  EH.beginPlay();
};

EH.togglePause = function () {
  var s = EH.state;
  if (s.phase === 'play') {
    s.phase = 'paused';
    document.getElementById('pause-screen').classList.remove('hidden');
  } else if (s.phase === 'paused') {
    s.phase = 'play';
    document.getElementById('pause-screen').classList.add('hidden');
  }
};

EH.bindInput = function () {
  var s = EH.state;
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    s.keys[e.code] = true;
    if (s.phase !== 'play') return;
    if (e.code === 'KeyQ') EH.eatBerry(s);
    if (e.code === 'Digit1') EH.craft(s, 'campfire');
    if (e.code === 'Digit2') EH.craft(s, 'wall');
    if (e.code === 'Digit3') EH.craft(s, 'torch');
    if (e.code === 'Digit4') EH.craft(s, 'stew');
    if (e.code === 'Space') EH.swingAxe(s);
    if (e.code === 'KeyP' || e.code === 'Escape') EH.togglePause();
  });
  window.addEventListener('keyup', function (e) { s.keys[e.code] = false; });
  EH.canvas.addEventListener('mousemove', function (e) {
    var rect = EH.canvas.getBoundingClientRect();
    s.mouse.x = e.clientX - rect.left;
    s.mouse.y = e.clientY - rect.top;
    s.mouse.worldX = s.mouse.x + s.camera.x;
    s.mouse.worldY = s.mouse.y + s.camera.y;
  });
  EH.canvas.addEventListener('mousedown', function (e) {
    if (s.phase !== 'play') return;
    EH.ensureAudio();
    s.mouse.down = true;
    s.mouse.worldX = e.clientX + s.camera.x;
    s.mouse.worldY = e.clientY + s.camera.y;
    var r = EH.nearestResource(s, s.player.x, s.player.y, EH.CONFIG.gatherRange);
    if (r) { s.player.gatherTarget = r; }
    else EH.swingAxe(s);
  });
  window.addEventListener('mouseup', function () { s.mouse.down = false; });
  EH.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
};

EH.lastFrame = 0;

EH.loop = function (ts) {
  requestAnimationFrame(EH.loop);
  var dt = EH.lastFrame ? Math.min(0.05, (ts - EH.lastFrame) / 1000) : 0.016;
  EH.lastFrame = ts;
  var s = EH.state;
  if (s.phase === 'play') {
    EH.tick(s, dt);
  }
  EH.render(s, EH.ctx, EH.canvas.width, EH.canvas.height);
  EH.updateHud(s);
};

EH.tick = function (state, dt) {
  state.elapsedSec += dt;
  var prevTime = state.timeOfDay;
  state.timeOfDay += dt / EH.CONFIG.dayLengthSec;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
    // Berry bushes regrow at dawn; a new day brings fresh hope.
    state.resources.forEach(function (r) { if (r.kind === 'bush') r.picked = false; });
    EH.toast(state, 'Dawn of day ' + state.day + ' — you survived the night.');
    EH.audioCraft();
  }
  if (prevTime < 0.5 && state.timeOfDay >= 0.5) {
    EH.toast(state, 'Dusk falls — the grey fangs will hunt soon. Get to your fire.');
  }
  EH.updatePlayer(state, dt);
  if (state.phase !== 'play') return;
  EH.spawnWolves(state, dt);
  EH.updateWolves(state, dt);
  EH.updateFires(state, dt);
  EH.updateWeather(state, dt);
  EH.updateCamera(state, EH.canvas.width, EH.canvas.height);
  EH.updateToasts(state, dt);
  // Particles and floating text.
  state.particles.forEach(function (pt) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 40 * dt;
  });
  state.particles = state.particles.filter(function (pt) { return pt.life > 0; });
  state.floats.forEach(function (f) { f.life -= dt; f.y -= 22 * dt; });
  state.floats = state.floats.filter(function (f) { return f.life > 0; });
  if (state.messageTimer > 0) state.messageTimer -= dt;
};

EH.updateWeather = function (state, dt) {
  var w = state.weather;
  w.rainTimer -= dt;
  if (w.rainTimer <= 0) {
    w.raining = !w.raining;
    w.rainTimer = w.raining ? 14 + Math.random() * 12 : 30 + Math.random() * 30;
    if (w.raining) EH.toast(state, 'Rain rolls in — fires burn faster in the wet.');
  }
  var target = w.raining ? 0.7 : 0;
  w.intensity += (target - w.intensity) * Math.min(1, dt * 0.8);
  if (w.intensity > 0.05) {
    if (state.rain.length < 90) {
      for (var i = 0; i < 4; i++) {
        state.rain.push({ x: Math.random() * EH.canvas.width, y: -20 });
      }
    }
    state.rain.forEach(function (d) {
      d.y += 620 * dt;
      d.x -= 60 * dt;
    });
    state.rain = state.rain.filter(function (d) { return d.y < EH.canvas.height + 20; });
  } else {
    state.rain = [];
  }
};

// Staging hook used only to photograph the game's own states for its screenshots.
window.__emberStage = function (name) {
  var s = EH.state;
  s.phase = 'play';
  s.wolves = [];
  s.structures = [];
  s.weather.raining = false;
  s.weather.intensity = 0;
  EH.hideOverlays();
  var p = s.player;
  if (name === 'day') {
    s.timeOfDay = 0.3;
    s.inventory = { wood: 6, stone: 4, berry: 5, fiber: 3 };
    p.x = 1330; p.y = 900;
    s.camera.x = EH.clamp(p.x - EH.canvas.width / 2, 0, EH.CONFIG.worldWidth - EH.canvas.width);
    s.camera.y = EH.clamp(p.y - EH.canvas.height / 2, 0, EH.CONFIG.worldHeight - EH.canvas.height);
  } else if (name === 'night') {
    s.timeOfDay = 0.78;
    s.inventory = { wood: 8, stone: 2, berry: 2, fiber: 4 };
    p.x = 1330; p.y = 950;
    s.structures.push({ kind: 'fire', x: 1400, y: 920, fuel: 82, lit: true, flicker: 1 });
    s.structures.push({ kind: 'wall', x: 1240, y: 880 });
    s.structures.push({ kind: 'wall', x: 1240, y: 1020 });
    s.structures.push({ kind: 'torch', x: 1460, y: 1030, flicker: 2 });
    s.wolves.push(
      { x: 1560, y: 820, health: 100, biteTimer: 0, angle: 2.6, speed: 150, coat: 'grey', circlePhase: 0, state: 'hunt' },
      { x: 1620, y: 1010, health: 66, biteTimer: 0, angle: 2.9, speed: 150, coat: 'dark', circlePhase: 2, state: 'hunt' },
      { x: 1180, y: 760, health: 100, biteTimer: 0, angle: 0.6, speed: 150, coat: 'pale', circlePhase: 4, state: 'hunt' }
    );
    s.camera.x = EH.clamp(p.x - EH.canvas.width / 2, 0, EH.CONFIG.worldWidth - EH.canvas.width);
    s.camera.y = EH.clamp(p.y - EH.canvas.height / 2, 0, EH.CONFIG.worldHeight - EH.canvas.height);
  } else if (name === 'craft') {
    s.timeOfDay = 0.42;
    s.inventory = { wood: 11, stone: 6, berry: 7, fiber: 5 };
    p.x = 1330; p.y = 950;
    s.structures.push({ kind: 'fire', x: 1400, y: 900, fuel: 64, lit: true, flicker: 1 });
    s.structures.push({ kind: 'wall', x: 1250, y: 900 });
    s.structures.push({ kind: 'wall', x: 1250, y: 1000 });
    s.structures.push({ kind: 'torch', x: 1470, y: 1000, flicker: 2 });
    s.camera.x = EH.clamp(p.x - EH.canvas.width / 2, 0, EH.CONFIG.worldWidth - EH.canvas.width);
    s.camera.y = EH.clamp(p.y - EH.canvas.height / 2, 0, EH.CONFIG.worldHeight - EH.canvas.height);
  } else if (name === 'gameover') {
    s.timeOfDay = 0.72;
    p.health = 0;
    s.day = 3;
    s.stats = { gathered: 41, built: 5, wolvesSlain: 3, eaten: 6 };
    s.phase = 'over';
    EH.showGameOver(s);
  }
  EH.updateCamera(s, EH.canvas.width, EH.canvas.height);
  EH.updateHud(s);
};

document.addEventListener('DOMContentLoaded', EH.start);
