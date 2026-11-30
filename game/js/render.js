// Ember Hollow — canvas rendering: terrain, the wanderer, wolves, firelight and weather.
var EH = window.EH || {};
window.EH = EH;

EH.updateCamera = function (state, viewW, viewH) {
  var p = state.player;
  var tx = EH.clamp(p.x - viewW / 2, 0, Math.max(0, EH.CONFIG.worldWidth - viewW));
  var ty = EH.clamp(p.y - viewH / 2, 0, Math.max(0, EH.CONFIG.worldHeight - viewH));
  state.camera.x += (tx - state.camera.x) * 0.12;
  state.camera.y += (ty - state.camera.y) * 0.12;
};

EH.render = function (state, ctx, viewW, viewH) {
  var cam = state.camera;
  var light = EH.daylight(state.timeOfDay);
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

  if (state.groundCanvas) ctx.drawImage(state.groundCanvas, 0, 0);
  EH.POND_LIST.forEach(function (p) { EH.drawPond(ctx, p, state); });

  var drawables = [];
  state.resources.forEach(function (r) { drawables.push({ y: r.y, fn: function () { EH.drawResource(ctx, r, state); } }); });
  state.structures.forEach(function (s) { drawables.push({ y: s.y, fn: function () { EH.drawStructure(ctx, s, state); } }); });
  state.wolves.forEach(function (w) { drawables.push({ y: w.y, fn: function () { EH.drawWolf(ctx, w, state); } }); });
  drawables.push({ y: state.player.y, fn: function () { EH.drawPlayer(ctx, state); } });
  drawables.sort(function (a, b) { return a.y - b.y; });
  drawables.forEach(function (d) { d.fn(); });

  EH.drawParticles(ctx, state);
  EH.drawFloats(ctx, state);
  ctx.restore();

  // Gathering progress ring over the worked resource.
  var p = state.player;
  if (p.gatherTarget && p.gatherProgress > 0) {
    var sx = p.gatherTarget.x - cam.x, sy = p.gatherTarget.y - cam.y - 44;
    ctx.beginPath();
    ctx.arc(sx, sy, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.gatherProgress);
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.stroke();
  }

  EH.drawLighting(ctx, state, viewW, viewH, light);
  EH.drawWeather(ctx, state, viewW, viewH);
  EH.drawVignette(ctx, viewW, viewH, light);
  if (p.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(200, 40, 40, ' + (p.hurtFlash * 0.22) + ')';
    ctx.fillRect(0, 0, viewW, viewH);
  }
};

EH.drawPond = function (ctx, p, state) {
  var shimmer = Math.sin(state.elapsedSec * 1.4 + p.x) * 2;
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5aa3b0';
  ctx.beginPath(); ctx.ellipse(p.x - 12, p.y - 10 + shimmer, p.rx * 0.78, p.ry * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + shimmer * 0.5, p.rx * 0.5, p.ry * 0.3, 0, 0.2, Math.PI - 0.4); ctx.stroke();
};

EH.drawResource = function (ctx, r, state) {
  var sway = Math.sin(state.elapsedSec * 1.2 + r.sway) * 0.03;
  if (r.kind === 'tree') {
    var dmg = r.health < r.maxHealth ? 1 - r.health / r.maxHealth : 0;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(-5, -6, 10, 18);
    ctx.rotate(sway);
    ctx.fillStyle = dmg > 0.4 ? '#3d5c2b' : '#2f5230';
    EH.triangle(ctx, 0, -58, 26, 2);
    ctx.fillStyle = dmg > 0.4 ? '#4a6b35' : '#38632f';
    EH.triangle(ctx, 0, -44, 32, 14);
    ctx.fillStyle = dmg > 0.4 ? '#557a3c' : '#41703a';
    EH.triangle(ctx, 0, -28, 38, 28);
    if (r.variant === 1) {
      ctx.fillStyle = '#c96a3b';
      ctx.beginPath(); ctx.arc(-12, -30, 3, 0, Math.PI * 2); ctx.arc(10, -42, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (r.kind === 'rock') {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(-20, 8); ctx.lineTo(-14, -14); ctx.lineTo(2, -20); ctx.lineTo(18, -10); ctx.lineTo(20, 8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.moveTo(-14, -14); ctx.lineTo(2, -20); ctx.lineTo(10, -8); ctx.lineTo(-6, -4); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6f6f76';
    ctx.beginPath(); ctx.arc(8, 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (r.kind === 'bush') {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = '#2c4a26';
    ctx.beginPath(); ctx.arc(-10, 0, 13, 0, Math.PI * 2); ctx.arc(10, -2, 14, 0, Math.PI * 2); ctx.arc(0, -10, 13, 0, Math.PI * 2); ctx.fill();
    if (!r.picked) {
      ctx.fillStyle = '#d94f6a';
      var bx = [-12, 4, 12, -2, 8];
      var by = [-8, -14, -4, 4, -18];
      for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(bx[i], by[i], 3.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  } else if (r.kind === 'grass') {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.strokeStyle = '#c9b458'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 4);
      ctx.quadraticCurveTo(i * 6 + sway * 60, -8, i * 7, -14 - Math.abs(i));
      ctx.stroke();
    }
    ctx.restore();
  }
};

EH.triangle = function (ctx, cx, topY, halfW, baseY) {
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx - halfW, baseY);
  ctx.lineTo(cx + halfW, baseY);
  ctx.closePath();
  ctx.fill();
};

EH.drawStructure = function (ctx, s, state) {
  if (s.kind === 'fire') {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = '#7a7a80';
    ctx.beginPath(); ctx.ellipse(0, 4, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d5d63';
    ctx.beginPath(); ctx.ellipse(0, 2, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(14, -2); ctx.moveTo(14, 2); ctx.lineTo(-14, -2); ctx.stroke();
    if (s.lit) {
      var fl = Math.sin(s.flicker) * 3;
      ctx.fillStyle = '#e86a1e';
      EH.triangle(ctx, 0, -34 + fl, 11, 4);
      ctx.fillStyle = '#f5a623';
      EH.triangle(ctx, 0, -26 + fl, 7, 4);
      ctx.fillStyle = '#ffe9a8';
      EH.triangle(ctx, 0, -16 + fl, 4, 4);
      if (Math.random() < 0.3) {
        state.particles.push({
          x: s.x + (Math.random() - 0.5) * 10, y: s.y - 20,
          vx: (Math.random() - 0.5) * 12, vy: -34 - Math.random() * 22,
          life: 0.9, maxLife: 0.9, size: 2.5, color: '#ffb347',
        });
      }
    } else {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath(); ctx.arc(0, -4, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (s.kind === 'wall') {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = '#7a5a36';
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9 - 4, 10); ctx.lineTo(i * 9 - 4, -16); ctx.lineTo(i * 9 + 4, -22); ctx.lineTo(i * 9 + 4, 10);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5d4023';
    ctx.fillRect(-24, -6, 48, 5);
    ctx.restore();
  } else if (s.kind === 'torch') {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -18); ctx.stroke();
    var fl = Math.sin(s.flicker) * 2;
    ctx.fillStyle = '#e86a1e';
    EH.triangle(ctx, 0, -34 + fl, 7, -16);
    ctx.fillStyle = '#ffe9a8';
    EH.triangle(ctx, 0, -26 + fl, 3.5, -16);
    ctx.restore();
  }
};

EH.drawPlayer = function (ctx, state) {
  var p = state.player;
  var bob = p.moving ? Math.sin(state.elapsedSec * 11) * 2 : Math.sin(state.elapsedSec * 2) * 0.8;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  ctx.scale(1.22, 1.22); // drawn a touch larger than the collision body, so the wanderer reads at a glance
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#a33' : '#7a4a2e';
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(-13, 12); ctx.lineTo(13, 12); ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#8a5a38';
  ctx.beginPath(); ctx.arc(0, -14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 2, -13, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(Math.cos(p.facing) * 4 - 1.5, -14, 1.2, 0, Math.PI * 2); ctx.arc(Math.cos(p.facing) * 4 + 2.5, -14, 1.2, 0, Math.PI * 2); ctx.fill();
  // The axe, swinging.
  var swingAngle = p.facing + (p.swing > 0 ? (1 - p.swing) * 1.6 - 0.8 : -0.5);
  ctx.save();
  ctx.translate(Math.cos(p.facing) * 10, 0);
  ctx.rotate(swingAngle);
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.moveTo(16, -7); ctx.lineTo(24, 0); ctx.lineTo(16, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
};

EH.drawWolf = function (ctx, w, state) {
  var run = Math.sin(state.elapsedSec * 12 + w.circlePhase) * 2;
  var coat = w.coat === 'dark' ? '#4a4a52' : w.coat === 'pale' ? '#b9bcc2' : '#7d838d';
  var belly = w.coat === 'dark' ? '#33333a' : '#d8dade';
  ctx.save();
  ctx.translate(w.x, w.y + run * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(w.angle);
  // Tail.
  ctx.strokeStyle = coat; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-26, -4 + run, -28, -10 + run); ctx.stroke();
  // Body.
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(2, 4, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Head, ears, snout.
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.arc(18, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, -7); ctx.lineTo(17, -15); ctx.lineTo(20, -7); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(24, -13); ctx.lineTo(26, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(25, 1, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(29, 0, 2, 0, Math.PI * 2); ctx.fill();
  // Eyes glow at night.
  var night = 1 - EH.daylight(state.timeOfDay);
  ctx.fillStyle = night > 0.4 ? '#ff5a3c' : '#2b2b2b';
  ctx.beginPath(); ctx.arc(19, -4, 1.8, 0, Math.PI * 2); ctx.arc(19, 3, 1.8, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = coat; ctx.lineWidth = 4; ctx.lineCap = 'round';
  var legSwing = run * 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, 6); ctx.lineTo(-12, 12 + legSwing);
  ctx.moveTo(10, 6); ctx.lineTo(12, 12 - legSwing);
  ctx.moveTo(-4, 7); ctx.lineTo(-4, 13 - legSwing);
  ctx.moveTo(6, 7); ctx.lineTo(6, 13 + legSwing);
  ctx.stroke();
  // Health bar when hurt.
  if (w.health < EH.CONFIG.wolfHealth) {
    ctx.rotate(-w.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-18, -26, 36, 5);
    ctx.fillStyle = '#e05252';
    ctx.fillRect(-18, -26, 36 * (w.health / EH.CONFIG.wolfHealth), 5);
  }
  ctx.restore();
};

EH.drawParticles = function (ctx, state) {
  state.particles.forEach(function (pt) {
    ctx.globalAlpha = EH.clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
};

EH.drawFloats = function (ctx, state) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  state.floats.forEach(function (f) {
    ctx.globalAlpha = EH.clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
};

EH.drawLighting = function (ctx, state, viewW, viewH, light) {
  var darkness = EH.clamp(1 - light, 0, 1);
  if (darkness < 0.03) return;
  var cam = state.camera;
  var glow = document.createElement('canvas');
  glow.width = viewW; glow.height = viewH;
  var g = glow.getContext('2d');
  g.fillStyle = 'rgba(8, 10, 34, ' + (darkness * 0.82) + ')';
  g.fillRect(0, 0, viewW, viewH);
  g.globalCompositeOperation = 'destination-out';
  function cutLight(x, y, radius, strength) {
    var sx = x - cam.x, sy = y - cam.y;
    var grad = g.createRadialGradient(sx, sy, radius * 0.12, sx, sy, radius);
    grad.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(sx, sy, radius, 0, Math.PI * 2); g.fill();
  }
  var p = state.player;
  cutLight(p.x, p.y, 150, 0.85);
  state.structures.forEach(function (s) {
    if (s.kind === 'fire' && s.lit) cutLight(s.x, s.y, EH.CONFIG.fireLightRadius + 30, 0.95);
    if (s.kind === 'torch') cutLight(s.x, s.y, EH.CONFIG.torchLightRadius + 20, 0.9);
  });
  ctx.drawImage(glow, 0, 0);
  // Warm tint around lit fires.
  state.structures.forEach(function (s) {
    if (s.kind === 'fire' && s.lit) {
      var sx = s.x - cam.x, sy = s.y - cam.y;
      var flick = 0.10 + Math.sin(s.flicker) * 0.02;
      var grad = ctx.createRadialGradient(sx, sy, 10, sx, sy, EH.CONFIG.fireLightRadius);
      grad.addColorStop(0, 'rgba(255, 170, 60, ' + flick + ')');
      grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(sx, sy, EH.CONFIG.fireLightRadius, 0, Math.PI * 2); ctx.fill();
    }
  });
  // Fireflies drift in the dark.
  if (darkness > 0.4) {
    state.fireflies.forEach(function (f) {
      var sx = f.x - cam.x, sy = f.y - cam.y;
      if (sx < -10 || sx > viewW + 10 || sy < -10 || sy > viewH + 10) return;
      var tw = 0.35 + 0.35 * Math.sin(state.elapsedSec * f.speed + f.phase);
      ctx.fillStyle = 'rgba(220, 255, 150, ' + Math.max(0, tw) + ')';
      ctx.beginPath(); ctx.arc(sx + Math.sin(state.elapsedSec * 0.7 + f.phase) * 12, sy + Math.cos(state.elapsedSec * 0.5 + f.phase) * 8, 2.2, 0, Math.PI * 2); ctx.fill();
    });
  }
};

EH.drawWeather = function (ctx, state, viewW, viewH) {
  if (state.weather.intensity <= 0) return;
  ctx.strokeStyle = 'rgba(180, 200, 220, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  state.rain.forEach(function (drop) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 3, drop.y + 13);
  });
  ctx.stroke();
};

EH.drawVignette = function (ctx, viewW, viewH, light) {
  var grad = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.42, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.75);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10, 12, 8, ' + (0.22 + (1 - light) * 0.14) + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);
};
