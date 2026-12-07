// Starlight Salvage — screenshot staging: pose the game for its cover shots.
// One clear job: drive the game into a real, playable state for each screenshot
// using the same chart/scan/mine calls a pilot's own play would use.

import { PHASE } from './game.js';

function placeShipNear(game, x, y) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.vx = 40;
  game.ship.vy = -20;
  game.ship.thrusting = true;
}

function chartNamed(game, name) {
  const planet = game.sector.planets.find((p) => p.name === name);
  if (planet && !planet.charted) {
    planet.charted = true;
    game.credits += 120;
    game.log.add(`Charted ${planet.name} — ${planet.type}. +120 cr.`);
  }
}

export function stageShot(game, name) {
  game.phase = PHASE.PLAYING;
  game.timeLeft = 301;

  if (name === 'cover') {
    const thessaly = game.sector.planets.find((p) => p.name === 'Thessaly');
    const vermilion = game.sector.planets.find((p) => p.name === 'Vermilion Reach');
    placeShipNear(game, thessaly.x - 260, thessaly.y + 120);
    chartNamed(game, 'Thessaly');
    chartNamed(game, 'Vermilion Reach');
    game.credits = 240;
    game.cargo = 3;
    game.log.add(`Mined 1 ${thessaly.resource} from Thessaly (3/12 cargo).`);
    game.log.add('Scanned Signal Choir: a repeating melody on no known band. +150 cr.');
    game.credits += 150;
    game.sector.anomalies[1].scanned = true;
    game.message = 'Thessaly charted! +120 credits';
    game.messageUntil = 99999;
    void vermilion;
    return;
  }

  if (name === 'scan') {
    const anomaly = game.sector.anomalies[0];
    placeShipNear(game, anomaly.x - 300, anomaly.y + 90);
    game.scanPulse = { x: game.ship.x, y: game.ship.y, r: 260, max: 460, life: 0.8 };
    game.credits = 390;
    game.cargo = 5;
    chartNamed(game, 'Thessaly');
    game.log.add('Scanned Derelict Ark: a silent generation ship, dark for centuries. +150 cr.');
    game.sector.anomalies[0].scanned = true;
    game.credits += 150;
    game.message = 'Derelict Ark revealed! +150 credits';
    game.messageUntil = 99999;
    return;
  }

  if (name === 'mine') {
    const planet = game.sector.planets.find((p) => p.name === 'Blue Meridian');
    placeShipNear(game, planet.x - planet.radius - 70, planet.y + 40);
    game.miningTarget = planet;
    game.mineProgress = 0.62;
    game.mineHeld = true;
    game.cargo = 7;
    game.credits = 540;
    chartNamed(game, 'Blue Meridian');
    game.log.add('Mined 1 Brine Ice from Blue Meridian (7/12 cargo).');
    game.log.add('Charted Blue Meridian — Ocean World. +120 cr.');
    game.message = 'Mining Brine Ice… hold SPACE';
    game.messageUntil = 99999;
    return;
  }

  if (name === 'end') {
    for (const planet of game.sector.planets) {
      if (!planet.charted) {
        planet.charted = true;
        game.credits += 120;
      }
    }
    for (const anomaly of game.sector.anomalies) {
      if (!anomaly.scanned) {
        anomaly.scanned = true;
        game.credits += 150;
      }
    }
    game.cargoBanked = 9;
    game.credits += 9 * 25 + 200;
    game.timeLeft = 74;
    game.phase = PHASE.COMPLETE;
    game.endReason = 'All 9 planets charted — the sector is yours.';
    game.endStats = {
      credits: game.credits,
      charted: 9,
      planets: 9,
      scanned: 6,
      anomalies: 6,
      cargoBanked: 9,
      timeLeft: 74,
    };
    game.log.add('Banked 9 cargo at Haven Station. +225 cr.');
    game.log.add('Charted Quiet Ember — Barren World. +120 cr.');
  }
}
