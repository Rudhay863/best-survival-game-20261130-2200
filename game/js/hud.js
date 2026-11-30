// Ember Hollow — HUD: health, hunger, day dial, inventory, crafting and toasts.
var EH = window.EH || {};
window.EH = EH;

EH.toast = function (state, text) {
  state.toasts.push({ text: text, life: 4 });
  if (state.toasts.length > 3) state.toasts.shift();
};

EH.updateToasts = function (state, dt) {
  state.toasts.forEach(function (t) { t.life -= dt; });
  state.toasts = state.toasts.filter(function (t) { return t.life > 0; });
};

EH.hudElements = function () {
  return {
    healthFill: document.getElementById('health-fill'),
    healthText: document.getElementById('health-text'),
    hungerFill: document.getElementById('hunger-fill'),
    hungerText: document.getElementById('hunger-text'),
    dayLabel: document.getElementById('day-label'),
    phaseLabel: document.getElementById('phase-label'),
    dial: document.getElementById('day-dial'),
    objective: document.getElementById('objective'),
    toasts: document.getElementById('toasts'),
    invWood: document.getElementById('inv-wood'),
    invStone: document.getElementById('inv-stone'),
    invBerry: document.getElementById('inv-berry'),
    invFiber: document.getElementById('inv-fiber'),
    fireFuel: document.getElementById('fire-fuel'),
  };
};

EH.updateHud = function (state) {
  var el = EH.hudElements();
  var p = state.player;
  if (!el.healthFill) return;
  el.healthFill.style.width = p.health + '%';
  el.healthText.textContent = Math.ceil(p.health);
  el.hungerFill.style.width = p.hunger + '%';
  el.hungerText.textContent = Math.ceil(p.hunger);
  el.healthFill.classList.toggle('low', p.health < 30);
  el.hungerFill.classList.toggle('low', p.hunger < 30);
  el.dayLabel.textContent = 'Day ' + state.day;
  el.phaseLabel.textContent = EH.phaseName(state.timeOfDay);
  EH.drawDayDial(el.dial, state.timeOfDay);
  el.invWood.textContent = state.inventory.wood;
  el.invStone.textContent = state.inventory.stone;
  el.invBerry.textContent = state.inventory.berry;
  el.invFiber.textContent = state.inventory.fiber;
  var fire = state.structures.find(function (s) { return s.kind === 'fire'; });
  el.fireFuel.textContent = fire ? (fire.lit ? 'Fire fuel ' + Math.ceil(fire.fuel) + '%' : 'Fire is OUT — feed it wood (E)') : 'No campfire yet';
  el.fireFuel.classList.toggle('out', !!fire && !fire.lit);
  el.objective.textContent = EH.objectiveText(state);
  Object.keys(EH.RECIPES).forEach(function (key) {
    var btn = document.getElementById('craft-' + key);
    if (!btn) return;
    var ok = EH.canAfford(state, key);
    btn.classList.toggle('cant', !ok);
    btn.setAttribute('aria-disabled', String(!ok));
  });
  el.toasts.innerHTML = state.toasts.map(function (t) {
    return '<div class="toast">' + EH.escapeHtml(t.text) + '</div>';
  }).join('');
};

EH.objectiveText = function (state) {
  var hasFire = state.structures.some(function (s) { return s.kind === 'fire' && s.lit; });
  if (!hasFire) {
    if (state.inventory.wood < 5 || state.inventory.stone < 3) {
      return 'Gather wood and stone — chop pines, crack boulders, then build a campfire before nightfall.';
    }
    return 'You have the makings — press 1 to raise your campfire.';
  }
  if (EH.isNight(state)) {
    return 'Night is here. Stay in the firelight — wolves will not cross it. Your axe is ready.';
  }
  if (state.stats.wolvesSlain === 0 && state.day > 1) {
    return 'Dawn breaks. Restock wood and berries while it is safe — the fangs return tonight.';
  }
  return 'Daylight is safe. Gather, build palisades, and eat before hunger bites.';
};

EH.drawDayDial = function (canvas, t) {
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  var cx = w / 2, cy = h - 6, r = Math.min(w / 2 - 8, h - 10);
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
  var a = Math.PI + t * Math.PI;
  var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
  var isDay = EH.daylight(t) > 0.4;
  ctx.fillStyle = isDay ? 'rgba(255, 209, 102, 0.35)' : 'rgba(207, 216, 255, 0.3)';
  ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isDay ? '#ffd166' : '#cfd8ff';
  ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
  if (!isDay) {
    ctx.fillStyle = '#1d2440';
    ctx.beginPath(); ctx.arc(x + 3, y - 2, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('☀', 8, h - 2);
  ctx.fillText('☾', w - 8, h - 2);
};

EH.escapeHtml = function (s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
};

EH.showGameOver = function (state) {
  var over = document.getElementById('game-over');
  if (!over) return;
  document.getElementById('over-days').textContent = state.day;
  document.getElementById('over-stats').textContent =
    state.stats.gathered + ' gathered · ' + state.stats.built + ' built · ' +
    state.stats.wolvesSlain + ' wolves driven off · ' + state.stats.eaten + ' meals eaten';
  over.classList.remove('hidden');
};

EH.hideOverlays = function () {
  ['title-screen', 'game-over', 'pause-screen'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
};
