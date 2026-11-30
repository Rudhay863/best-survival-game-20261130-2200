// Ember Hollow — the grey fangs: wolves that hunt at night and fear firelight.
var EH = window.EH || {};
window.EH = EH;

EH.spawnWolves = function (state, dt) {
  if (!EH.isNight(state)) return;
  state.spawnTimer -= dt;
  var cap = 2 + Math.floor(state.day / 2);
  if (state.spawnTimer <= 0 && state.wolves.length < cap) {
    state.spawnTimer = 9 + Math.random() * 6;
    var edge = Math.floor(Math.random() * 4);
    var x, y;
    var W = EH.CONFIG.worldWidth, H = EH.CONFIG.worldHeight;
    if (edge === 0) { x = Math.random() * W; y = 40; }
    else if (edge === 1) { x = Math.random() * W; y = H - 40; }
    else if (edge === 2) { x = 40; y = Math.random() * H; }
    else { x = W - 40; y = Math.random() * H; }
    var variant = Math.random();
    state.wolves.push({
      x: x, y: y, health: EH.CONFIG.wolfHealth, biteTimer: 0,
      angle: 0, speed: EH.CONFIG.wolfSpeed * (0.9 + Math.random() * 0.25),
      coat: variant < 0.5 ? 'grey' : variant < 0.8 ? 'dark' : 'pale',
      circlePhase: Math.random() * Math.PI * 2, state: 'hunt',
    });
    EH.toast(state, 'Something howls in the dark…');
    EH.audioHowl();
  }
};

EH.updateWolves = function (state, dt) {
  var p = state.player;
  state.wolves.forEach(function (w) {
    if (w.biteTimer > 0) w.biteTimer -= dt;
    var d = EH.dist(w.x, w.y, p.x, p.y);
    var fire = EH.nearestLitFire(state, w.x, w.y);
    var fireDist = fire ? EH.dist(w.x, w.y, fire.x, fire.y) : Infinity;
    var torch = EH.nearestTorch(state, w.x, w.y);
    var torchDist = torch ? EH.dist(w.x, w.y, torch.x, torch.y) : Infinity;
    // Firelight holds them at bay: they circle the edge of the glow, snarling.
    var repelled = fireDist < EH.CONFIG.fireLightRadius + 26 || torchDist < EH.CONFIG.torchLightRadius * 0.6;
    var targetX = p.x, targetY = p.y;
    if (repelled && fire) {
      var a = EH.angleTo(fire.x, fire.y, w.x, w.y) + dt * 0.5;
      var rr = EH.CONFIG.fireLightRadius + 30;
      targetX = fire.x + Math.cos(a) * rr;
      targetY = fire.y + Math.sin(a) * rr;
    } else if (repelled && torch) {
      var a2 = EH.angleTo(torch.x, torch.y, w.x, w.y) + dt * 0.5;
      var r2 = EH.CONFIG.torchLightRadius + 20;
      targetX = torch.x + Math.cos(a2) * r2;
      targetY = torch.y + Math.sin(a2) * r2;
    }
    var ang = EH.angleTo(w.x, w.y, targetX, targetY);
    w.angle = ang;
    var step = w.speed * dt;
    if (d > 34 || repelled) {
      w.x += Math.cos(ang) * step;
      w.y += Math.sin(ang) * step;
    }
    w.x = EH.clamp(w.x, 30, EH.CONFIG.worldWidth - 30);
    w.y = EH.clamp(w.y, 30, EH.CONFIG.worldHeight - 30);
    // Bite when close and not held back by the fire.
    if (d < 40 && w.biteTimer <= 0 && !repelled) {
      w.biteTimer = EH.CONFIG.wolfBiteCooldown;
      p.health -= EH.CONFIG.wolfBite;
      p.hurtFlash = 1;
      var kb = EH.angleTo(w.x, w.y, p.x, p.y);
      p.x = EH.clamp(p.x + Math.cos(kb) * 26, 30, EH.CONFIG.worldWidth - 30);
      p.y = EH.clamp(p.y + Math.sin(kb) * 26, 30, EH.CONFIG.worldHeight - 30);
      EH.spawnFloat(state, p.x, p.y - 30, '-' + EH.CONFIG.wolfBite + ' health', '#ff6b6b');
      EH.spawnParticles(state, p.x, p.y, 10, '#ff6b6b', 90);
      EH.audioBite();
      if (p.health <= 0) {
        p.health = 0;
        state.phase = 'over';
        EH.showGameOver(state);
      }
    }
  });
  // Wolves melt away at dawn.
  if (!EH.isNight(state) && state.wolves.length > 0) {
    state.wolves = state.wolves.filter(function (w) {
      var d = EH.dist(w.x, w.y, p.x, p.y);
      return d < 500;
    });
  }
};

EH.hurtWolf = function (state, w, damage, fromAngle) {
  w.health -= damage;
  w.x += Math.cos(fromAngle) * 22;
  w.y += Math.sin(fromAngle) * 22;
  EH.spawnFloat(state, w.x, w.y - 28, '-' + damage, '#ffd166');
  EH.spawnParticles(state, w.x, w.y, 8, '#ffd166', 80);
  EH.audioHit();
  if (w.health <= 0) {
    var idx = state.wolves.indexOf(w);
    if (idx >= 0) state.wolves.splice(idx, 1);
    state.stats.wolvesSlain += 1;
    state.inventory.fiber += 2;
    EH.spawnFloat(state, w.x, w.y - 34, 'Wolf driven off! +2 fibre', '#ffe9a8');
    EH.spawnParticles(state, w.x, w.y, 16, '#9aa5b1', 100);
    EH.toast(state, 'Wolf driven off — its hide strips give +2 fibre');
  }
};
