// Ember Hollow — crafting: campfires, palisades, torch posts and berry stew.
var EH = window.EH || {};
window.EH = EH;

EH.canAfford = function (state, recipeKey) {
  var cost = EH.RECIPES[recipeKey].cost;
  return Object.keys(cost).every(function (k) { return state.inventory[k] >= cost[k]; });
};

EH.payCost = function (state, recipeKey) {
  var cost = EH.RECIPES[recipeKey].cost;
  Object.keys(cost).forEach(function (k) { state.inventory[k] -= cost[k]; });
};

EH.costText = function (recipeKey) {
  var cost = EH.RECIPES[recipeKey].cost;
  return Object.keys(cost).map(function (k) {
    return cost[k] + ' ' + EH.RESOURCE_LABEL[k];
  }).join(' + ');
};

EH.craft = function (state, recipeKey) {
  var p = state.player;
  if (recipeKey === 'stew') {
    if (!EH.canAfford(state, 'stew')) {
      EH.toast(state, 'Need 3 berries for stew');
      return;
    }
    EH.payCost(state, 'stew');
    p.hunger = EH.clamp(p.hunger + 45, 0, 100);
    state.stats.eaten += 1;
    EH.spawnFloat(state, p.x, p.y - 30, '+45 hunger', '#ff9db0');
    EH.spawnParticles(state, p.x, p.y, 10, '#ff9db0', 50);
    EH.audioEat();
    EH.toast(state, 'Berry stew eaten (+45 hunger)');
    return;
  }
  if (!EH.canAfford(state, recipeKey)) {
    EH.toast(state, 'Not enough: ' + EH.costText(recipeKey));
    return;
  }
  var px = p.x + Math.cos(p.facing) * 52;
  var py = p.y + Math.sin(p.facing) * 52;
  px = EH.clamp(px, 50, EH.CONFIG.worldWidth - 50);
  py = EH.clamp(py, 50, EH.CONFIG.worldHeight - 50);
  if (EH.inPond(px, py)) {
    EH.toast(state, 'Too wet here — build on dry ground');
    return;
  }
  EH.payCost(state, recipeKey);
  if (recipeKey === 'campfire') {
    state.structures.push({ kind: 'fire', x: px, y: py, fuel: 100, lit: true, flicker: Math.random() * 10 });
    EH.toast(state, 'Campfire built — its light keeps wolves back and heals you');
  } else if (recipeKey === 'wall') {
    state.structures.push({ kind: 'wall', x: px, y: py });
    EH.toast(state, 'Palisade raised — wolves cannot cross it');
  } else if (recipeKey === 'torch') {
    state.structures.push({ kind: 'torch', x: px, y: py, flicker: Math.random() * 10 });
    EH.toast(state, 'Torch post planted — a small ring of light');
  }
  state.stats.built += 1;
  EH.spawnParticles(state, px, py, 14, '#ffb347', 70);
  EH.audioCraft();
};

// A lit campfire: wolves fear it, the wanderer heals beside it.
EH.nearestLitFire = function (state, x, y) {
  var best = null, bestD = Infinity;
  state.structures.forEach(function (s) {
    if (s.kind !== 'fire' || !s.lit) return;
    var d = EH.dist(x, y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  });
  return best;
};

EH.nearestTorch = function (state, x, y) {
  var best = null, bestD = Infinity;
  state.structures.forEach(function (s) {
    if (s.kind !== 'torch') return;
    var d = EH.dist(x, y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  });
  return best;
};

// Firewood burns down; press E beside a fire to feed it a log.
EH.updateFires = function (state, dt) {
  state.structures.forEach(function (s) {
    if (s.kind !== 'fire' && s.kind !== 'torch') return;
    s.flicker += dt * 9;
    if (s.kind === 'fire' && s.lit) {
      var burn = EH.isNight(state) ? 1.4 : 0.6;
      if (state.weather.raining) burn *= 1.6;
      s.fuel -= burn * dt;
      if (s.fuel <= 0) {
        s.fuel = 0;
        s.lit = false;
        EH.toast(state, 'Your campfire has gone out — feed it wood (E) to relight');
      }
    }
  });
  // Feeding the fire.
  var p = state.player;
  if (state.keys['KeyE']) {
    var fire = EH.nearestLitFire(state, p.x, p.y) ||
      state.structures.find(function (s) { return s.kind === 'fire' && EH.dist(p.x, p.y, s.x, s.y) < 90; });
    if (fire && EH.dist(p.x, p.y, fire.x, fire.y) < 90 && state.inventory.wood > 0 && fire.fuel < 100) {
      state.inventory.wood -= 1;
      fire.fuel = EH.clamp(fire.fuel + 34, 0, 100);
      if (!fire.lit) {
        fire.lit = true;
        EH.toast(state, 'Campfire relit');
      } else {
        EH.toast(state, 'Fed the fire (+34 fuel)');
      }
      EH.spawnParticles(state, fire.x, fire.y - 10, 10, '#ffb347', 60);
      state.keys['KeyE'] = false;
    }
  }
};
