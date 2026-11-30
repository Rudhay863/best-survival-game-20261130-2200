// Ember Hollow — the wanderer: movement, gathering, eating and the axe swing.
var EH = window.EH || {};
window.EH = EH;

EH.updatePlayer = function (state, dt) {
  var p = state.player;
  var k = state.keys;
  var dx = 0, dy = 0;
  if (k['KeyW'] || k['ArrowUp']) dy -= 1;
  if (k['KeyS'] || k['ArrowDown']) dy += 1;
  if (k['KeyA'] || k['ArrowLeft']) dx -= 1;
  if (k['KeyD'] || k['ArrowRight']) dx += 1;
  p.moving = dx !== 0 || dy !== 0;
  if (p.moving) {
    var len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    p.facing = Math.atan2(dy, dx);
    var speed = EH.CONFIG.playerSpeed;
    if (EH.inPond(p.x, p.y)) speed *= 0.62; // wading through the pond is slow
    EH.moveWithCollision(state, p, dx * speed * dt, dy * speed * dt);
  }
  if (p.swing > 0) p.swing -= dt * 3.2;
  if (p.hurtFlash > 0) p.hurtFlash -= dt * 2.5;

  // Hunger always drains; starving hurts. A full belly and a warm fire heal.
  p.hunger = EH.clamp(p.hunger - EH.CONFIG.hungerDrainPerSec * dt, 0, 100);
  if (p.hunger <= 0) {
    p.health -= EH.CONFIG.starveDamagePerSec * dt;
  } else {
    var nearFire = EH.nearestLitFire(state, p.x, p.y);
    if (nearFire && EH.dist(p.x, p.y, nearFire.x, nearFire.y) < EH.CONFIG.fireLightRadius) {
      p.health = EH.clamp(p.health + EH.CONFIG.regenNearFirePerSec * dt, 0, 100);
    } else if (p.hunger > 60) {
      p.health = EH.clamp(p.health + EH.CONFIG.regenFedPerSec * dt, 0, 100);
    }
  }
  if (p.health <= 0) {
    p.health = 0;
    state.phase = 'over';
    EH.showGameOver(state);
  }
  // Gathering: hold E (or keep clicking) near a resource to work it.
  EH.updateGathering(state, dt);
};

EH.moveWithCollision = function (state, p, dx, dy) {
  var nx = EH.clamp(p.x + dx, 30, EH.CONFIG.worldWidth - 30);
  var ny = EH.clamp(p.y + dy, 30, EH.CONFIG.worldHeight - 30);
  var blockers = [];
  state.resources.forEach(function (r) {
    if (r.kind === 'tree' || r.kind === 'rock') blockers.push(r);
  });
  state.structures.forEach(function (s) {
    if (s.kind === 'wall') blockers.push({ x: s.x, y: s.y, radius: 24 });
  });
  function blocked(x, y) {
    for (var i = 0; i < blockers.length; i++) {
      var b = blockers[i];
      if (EH.dist(x, y, b.x, b.y) < b.radius + EH.CONFIG.playerRadius - 6) return true;
    }
    return false;
  }
  if (!blocked(nx, p.y)) p.x = nx;
  if (!blocked(p.x, ny)) p.y = ny;
};

EH.nearestResource = function (state, x, y, maxDist) {
  var best = null, bestD = maxDist;
  state.resources.forEach(function (r) {
    if (r.kind === 'bush' && r.picked) return;
    var d = EH.dist(x, y, r.x, r.y);
    if (d < bestD) { bestD = d; best = r; }
  });
  return best;
};

EH.updateGathering = function (state, dt) {
  var p = state.player;
  var want = state.keys['KeyE'] || state.mouse.down;
  var target = EH.nearestResource(state, p.x, p.y, EH.CONFIG.gatherRange);
  if (want && target && p.swing <= 0) {
    p.gatherTarget = target;
    p.gatherProgress += dt / EH.CONFIG.gatherSeconds;
    p.facing = EH.angleTo(p.x, p.y, target.x, target.y);
    if (p.gatherProgress >= 1) {
      p.gatherProgress = 0;
      p.swing = 1;
      EH.harvestHit(state, target);
      EH.spawnParticles(state, target.x, target.y - 10, 8,
        target.kind === 'tree' ? '#c98f4e' : target.kind === 'rock' ? '#b8b8b8' : '#d94f6a', 70);
      EH.audioChop();
    }
  } else {
    p.gatherTarget = null;
    p.gatherProgress = 0;
  }
};

// Mouse click (or Space): swing the axe at what is in front of you.
EH.swingAxe = function (state) {
  var p = state.player;
  if (p.swing > 0.4) return;
  p.swing = 1;
  p.facing = EH.angleTo(p.x, p.y, state.mouse.worldX, state.mouse.worldY);
  var hitSomething = false;
  state.wolves.forEach(function (w) {
    var d = EH.dist(p.x, p.y, w.x, w.y);
    var ang = Math.abs(EH.angleDiff(EH.angleTo(p.x, p.y, w.x, w.y), p.facing));
    if (d < EH.CONFIG.axeRange && ang < EH.CONFIG.axeArc / 2) {
      EH.hurtWolf(state, w, EH.CONFIG.axeDamage, p.facing);
      hitSomething = true;
    }
  });
  var r = EH.nearestResource(state, p.x, p.y, EH.CONFIG.gatherRange);
  if (r && !hitSomething) {
    p.gatherTarget = r;
    p.gatherProgress = 1; // an axe swing lands a full gather hit
    EH.harvestHit(state, r);
    EH.spawnParticles(state, r.x, r.y - 10, 8,
      r.kind === 'tree' ? '#c98f4e' : r.kind === 'rock' ? '#b8b8b8' : '#d94f6a', 70);
    EH.audioChop();
  }
  if (!hitSomething && !r) EH.audioSwing();
};

EH.eatBerry = function (state) {
  var p = state.player;
  if (state.inventory.berry < 1) {
    EH.toast(state, 'No berries — pick a berry bush first');
    return;
  }
  state.inventory.berry -= 1;
  p.hunger = EH.clamp(p.hunger + 12, 0, 100);
  state.stats.eaten += 1;
  EH.spawnFloat(state, p.x, p.y - 30, '+12 hunger', '#ff9db0');
  EH.spawnParticles(state, p.x, p.y, 6, '#d94f6a', 40);
  EH.audioEat();
  EH.toast(state, 'Ate a berry (+12 hunger)');
};
