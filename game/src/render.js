// Starlight Salvage — canvas drawing: space, planets, ship, HUD, log, screens.
// One clear job: everything the pilot sees, drawn from the game state.

import { VIEW, WORLD, PALETTE, MISSION, SHIP } from './config.js';
import { PHASE } from './game.js';
import { shipSpeed } from './ship.js';

function clampCamera(cam, ship) {
  cam.x = ship.x - VIEW.width / 2;
  cam.y = ship.y - VIEW.height / 2;
  cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, cam.y));
}

function drawBackground(ctx, game, time) {
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = game.camera;
  // A faint screen-space colour wash, so no frame is ever pure black.
  const wash1 = ctx.createRadialGradient(180, 120, 0, 180, 120, 620);
  wash1.addColorStop(0, 'rgba(37, 99, 235, 0.14)');
  wash1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash1;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const wash2 = ctx.createRadialGradient(VIEW.width - 160, VIEW.height - 100, 0, VIEW.width - 160, VIEW.height - 100, 560);
  wash2.addColorStop(0, 'rgba(147, 51, 234, 0.12)');
  wash2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash2;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const neb of game.sector.nebulae) {
    const sx = neb.x - cam.x;
    const sy = neb.y - cam.y;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.r);
    grad.addColorStop(0, neb.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - neb.r, sy - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const star of game.sector.stars) {
    const sx = star.x - cam.x * star.layer;
    const sy = star.y - cam.y * star.layer;
    if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffd9a0' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, planet, cam) {
  const sx = planet.x - cam.x;
  const sy = planet.y - cam.y;
  if (sx < -planet.radius - 80 || sx > VIEW.width + planet.radius + 80) return;
  if (sy < -planet.radius - 80 || sy > VIEW.height + planet.radius + 80) return;

  if (planet.ringed) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const grad = ctx.createRadialGradient(
    sx - planet.radius * 0.35, sy - planet.radius * 0.35, planet.radius * 0.1,
    sx, sy, planet.radius,
  );
  grad.addColorStop(0, planet.land);
  grad.addColorStop(0.55, planet.color);
  grad.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  for (const spot of planet.spots) {
    ctx.beginPath();
    ctx.arc(sx + spot.dx, sy + spot.dy, spot.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = planet.charted ? 'rgba(74, 222, 128, 0.8)' : 'rgba(223, 233, 255, 0.25)';
  ctx.lineWidth = planet.charted ? 2 : 1;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius + 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = planet.charted ? `✓ ${planet.name}` : planet.name;
  ctx.fillText(label, sx, sy - planet.radius - 12);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(planet.type, sx, sy + planet.radius + 18);
  if (!planet.charted) {
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('uncharted — fly close', sx, sy + planet.radius + 33);
  } else if (planet.resourceUnits - planet.mined > 0) {
    ctx.fillStyle = PALETTE.cargo;
    ctx.fillText(`${planet.resource} ×${planet.resourceUnits - planet.mined} — hold SPACE to mine`, sx, sy + planet.radius + 33);
  }
}

function drawAnomaly(ctx, anomaly, cam, time) {
  const sx = anomaly.x - cam.x;
  const sy = anomaly.y - cam.y;
  if (sx < -80 || sx > VIEW.width + 80 || sy < -80 || sy > VIEW.height + 80) return;
  const pulse = 1 + 0.18 * Math.sin(time * 2.4 + anomaly.pulse);
  ctx.save();
  ctx.translate(sx, sy);
  if (anomaly.scanned) {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`✓ ${anomaly.name}`, 0, -28);
    ctx.restore();
    return;
  }
  ctx.strokeStyle = PALETTE.scan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.rotate(time * 0.8);
  ctx.strokeStyle = '#e0f2fe';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -26);
    ctx.rotate(Math.PI / 2);
  }
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.scan;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('? anomaly — press E to scan', sx, sy + 48);
}

function drawStation(ctx, station, cam, time) {
  const sx = station.x - cam.x;
  const sy = station.y - cam.y;
  if (sx < -160 || sx > VIEW.width + 160 || sy < -160 || sy > VIEW.height + 160) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(0, -station.radius);
    ctx.lineTo(0, -station.radius - 18);
    ctx.rotate((Math.PI * 2) / 3);
  }
  ctx.stroke();
  ctx.rotate(-time * 0.15);
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.arc(0, 0, station.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Haven Station — dock to refuel & bank cargo', sx, sy - station.radius - 30);
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  for (const dot of ship.trail) {
    ctx.globalAlpha = Math.max(0, dot.life * 0.9);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(dot.x - cam.x, dot.y - cam.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-3, 12);
    ctx.lineTo(0, 12 + flick * 0.55);
    ctx.lineTo(3, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ship.autopilot.x - cam.x, ship.autopilot.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawScanPulse(ctx, pulse, cam) {
  if (!pulse) return;
  ctx.globalAlpha = Math.max(0, pulse.life);
  ctx.strokeStyle = PALETTE.scan;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(pulse.x - cam.x, pulse.y - cam.y, pulse.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawMiningBeam(ctx, game) {
  const target = game.miningTarget;
  if (!target) return;
  const cam = game.camera;
  ctx.strokeStyle = 'rgba(240, 171, 252, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(game.ship.x - cam.x, game.ship.y - cam.y);
  ctx.lineTo(target.x - cam.x, target.y - cam.y);
  ctx.stroke();
  const frac = game.mineProgress / 1.1;
  ctx.fillStyle = PALETTE.cargo;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`mining ${target.resource}… ${Math.round(frac * 100)}%`, game.ship.x - cam.x, game.ship.y - cam.y - 26);
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.14)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(12, 12, 640, 86, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STARLIGHT SALVAGE', 26, 34);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dimText;
  ctx.fillText('Sector K-7 survey', 26, 52);

  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('FUEL', 26, 76);
  bar(ctx, 70, 66, 150, 12, ship.fuel / 100, ship.fuel < 20 ? PALETTE.fuelLow : PALETTE.fuel);
  ctx.fillText(`${Math.ceil(ship.fuel)}%`, 228, 76);

  ctx.fillText('TIME', 290, 76);
  const mins = Math.floor(game.timeLeft / 60);
  const secs = Math.floor(game.timeLeft % 60);
  ctx.fillStyle = game.timeLeft < 60 ? PALETTE.danger : PALETTE.text;
  ctx.fillText(`${mins}:${String(secs).padStart(2, '0')}`, 330, 76);

  ctx.fillStyle = PALETTE.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`⬡ ${game.credits} cr`, 440, 36);
  ctx.fillStyle = PALETTE.cargo;
  ctx.fillText(`▣ cargo ${game.cargo}/${MISSION.cargoCapacity}`, 440, 56);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`charted ${game.chartedCount()}/9 · anomalies ${game.scannedCount()}/6`, 440, 76);
}

function drawLogPanel(ctx, game) {
  const x = VIEW.width - 312;
  const y = 12;
  const w = 300;
  const h = 218;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 14, y + 22);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '11px system-ui, sans-serif';
  const entries = game.log.recent(9);
  let ly = y + 42;
  for (const entry of entries) {
    const wrapped = wrapText(ctx, entry, w - 28);
    for (const line of wrapped.slice(0, 2)) {
      ctx.fillText(line, x + 14, ly);
      ly += 14;
    }
    ly += 3;
    if (ly > y + h - 12) break;
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMinimap(ctx, game) {
  const w = 200;
  const h = 143;
  const x = VIEW.width - w - 12;
  const y = VIEW.height - h - 12;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  for (const planet of game.sector.planets) {
    ctx.fillStyle = planet.charted ? '#4ade80' : planet.color;
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.charted ? 3 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const anomaly of game.sector.anomalies) {
    if (anomaly.scanned) continue;
    ctx.fillStyle = PALETTE.scan;
    ctx.beginPath();
    ctx.arc(sx(anomaly.x), sy(anomaly.y), 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(sx(game.sector.station.x), sy(game.sector.station.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(game.ship.x), sy(game.ship.y), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x + (game.camera.x / WORLD.width) * w, y + (game.camera.y / WORLD.height) * h,
    (VIEW.width / WORLD.width) * w, (VIEW.height / WORLD.height) * h);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 6, y + 12);
}

function drawHints(ctx, game) {
  ctx.fillStyle = 'rgba(8, 14, 28, 0.7)';
  ctx.beginPath();
  ctx.roundRect(12, VIEW.height - 40, 640, 28, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — thrust    E — scan    hold SPACE — mine    click a planet — autopilot    P — pause    M — mute', 24, VIEW.height - 22);
  if (game.message && game.elapsed < game.messageUntil) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW.width / 2, 122);
  }
}

function drawCenterPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640;
  const h = 120 + lines.length * 30;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, y + 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, y + 92 + i * 30);
  });
}

export function drawGame(ctx, game, time) {
  clampCamera(game.camera, game.ship);
  drawBackground(ctx, game, time);
  const cam = game.camera;
  drawStation(ctx, game.sector.station, cam, time);
  for (const planet of game.sector.planets) drawPlanet(ctx, planet, cam);
  for (const anomaly of game.sector.anomalies) drawAnomaly(ctx, anomaly, cam, time);
  drawScanPulse(ctx, game.scanPulse, cam);
  drawMiningBeam(ctx, game);
  drawShip(ctx, game.ship, cam, time);

  if (game.phase === PHASE.TITLE) {
    drawCenterPanel(ctx, 'STARLIGHT SALVAGE', [
      'Survey Sector K-7: chart all 9 planets, scan 6 anomalies,',
      'mine what you can carry — and make it home before the clock runs out.',
      '',
      'WASD / arrows to thrust · E to scan · hold SPACE to mine · click a planet for autopilot',
      '',
      'Press ENTER or click to launch',
    ], PALETTE.accent);
    return;
  }

  drawHud(ctx, game);
  drawLogPanel(ctx, game);
  drawMinimap(ctx, game);
  drawHints(ctx, game);

  if (game.phase === 'paused') {
    drawCenterPanel(ctx, 'PAUSED', ['The sector waits. Press P to keep flying.'], PALETTE.text);
    return;
  }

  if (game.phase === PHASE.COMPLETE) {
    const s = game.endStats;
    drawCenterPanel(ctx, 'SECTOR CHARTED ★', [
      game.endReason,
      `Credits earned: ${s.credits}  (includes +${MISSION.returnBonus} return bonus)`,
      `Planets charted ${s.charted}/${s.planets} · anomalies scanned ${s.scanned}/${s.anomalies} · cargo banked ${s.cargoBanked}`,
      `Time to spare: ${Math.floor(s.timeLeft / 60)}:${String(s.timeLeft % 60).padStart(2, '0')}`,
      '',
      'Press R to fly the sector again',
    ], '#4ade80');
    return;
  }

  if (game.phase === PHASE.OVER) {
    const s = game.endStats;
    drawCenterPanel(ctx, 'MISSION OVER', [
      game.endReason,
      `Credits earned: ${s.credits}`,
      `Planets charted ${s.charted}/${s.planets} · anomalies scanned ${s.scanned}/${s.anomalies} · cargo banked ${s.cargoBanked}`,
      '',
      'Press R to fly the sector again',
    ], PALETTE.danger);
  }
}
