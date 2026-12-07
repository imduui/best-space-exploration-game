// Starlight Salvage — game state and rules: chart, scan, mine, dock, win, lose.
// One clear job: what happens when the pilot acts, and when the mission ends.

import { MISSION, WORLD } from './config.js';
import { buildSector, nearestPlanet, nearestAnomaly } from './world.js';
import { createShip, steerShip, distanceTo, shipSpeed } from './ship.js';
import { createLog } from './log.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  COMPLETE: 'complete',
  OVER: 'over',
};

export function createGame(audio) {
  const sector = buildSector();
  const ship = createShip(sector.station.x + 140, sector.station.y);
  const log = createLog();

  const game = {
    phase: PHASE.TITLE,
    sector,
    ship,
    log,
    audio,
    timeLeft: MISSION.durationSeconds,
    credits: 0,
    cargo: 0,
    cargoBanked: 0,
    scanPulse: null,
    miningTarget: null,
    mineProgress: 0,
    message: '',
    messageUntil: 0,
    elapsed: 0,
    lowFuelWarned: false,
    docked: false,
    endReason: '',
    endStats: null,
  };

  log.add('07:00 — Departed Haven Station. Sector K-7 is uncharted.');
  log.add('Chart all 9 planets, scan the anomalies, and come home.');

  function showMessage(text, seconds = 2.5) {
    game.message = text;
    game.messageUntil = game.elapsed + seconds;
  }

  function chartedCount() {
    return sector.planets.filter((p) => p.charted).length;
  }

  function scannedCount() {
    return sector.anomalies.filter((a) => a.scanned).length;
  }

  function chartPlanet(planet) {
    if (planet.charted) return;
    planet.charted = true;
    game.credits += MISSION.chartCredit;
    log.add(`Charted ${planet.name} — ${planet.type}. +${MISSION.chartCredit} cr.`);
    audio.discover();
    showMessage(`${planet.name} charted! +${MISSION.chartCredit} credits`);
  }

  function scanAnomaly(anomaly) {
    if (anomaly.scanned) return;
    anomaly.scanned = true;
    game.credits += MISSION.anomalyCredit;
    log.add(`Scanned ${anomaly.name}: ${anomaly.hint}. +${MISSION.anomalyCredit} cr.`);
    audio.scanPing();
    showMessage(`${anomaly.name} revealed! +${MISSION.anomalyCredit} credits`);
  }

  function tryScan() {
    if (game.ship.fuel < MISSION.scanFuelCost) {
      showMessage('Not enough fuel to scan.');
      audio.alarm();
      return;
    }
    game.ship.fuel -= MISSION.scanFuelCost;
    game.scanPulse = { x: game.ship.x, y: game.ship.y, r: 20, max: MISSION.scanRange, life: 1 };
    const anomaly = nearestAnomaly(sector, game.ship.x, game.ship.y, MISSION.scanRange);
    if (anomaly) {
      scanAnomaly(anomaly);
      return;
    }
    const planet = nearestPlanet(sector, game.ship.x, game.ship.y, MISSION.scanRange);
    if (planet && !planet.charted) {
      chartPlanet(planet);
      return;
    }
    audio.scanPing();
    showMessage('Scan: nothing new in range. Push further out.');
  }

  function updateMining(dt) {
    const planet = nearestPlanet(sector, game.ship.x, game.ship.y, MISSION.mineRange);
    game.miningTarget = null;
    if (!planet || planet.resourceUnits - planet.mined <= 0) {
      game.mineProgress = 0;
      return;
    }
    game.miningTarget = planet;
    if (!game.mineHeld) {
      game.mineProgress = 0;
      return;
    }
    if (game.cargo >= MISSION.cargoCapacity) {
      showMessage('Cargo hold full — dock at Haven Station to bank it.');
      game.mineProgress = 0;
      return;
    }
    if (game.ship.fuel <= 0) return;
    game.ship.fuel = Math.max(0, game.ship.fuel - MISSION.mineFuelPerSecond * dt);
    game.mineProgress += dt;
    if (Math.random() < dt * 6) audio.mineTick();
    if (game.mineProgress >= 1.1) {
      game.mineProgress = 0;
      planet.mined += 1;
      game.cargo += 1;
      log.add(`Mined 1 ${planet.resource} from ${planet.name} (${game.cargo}/${MISSION.cargoCapacity} cargo).`);
    }
  }

  function updateDocking(dt) {
    const d = distanceTo(game.ship, sector.station);
    const wasDocked = game.docked;
    game.docked = d < MISSION.dockRange;
    if (game.docked) {
      game.ship.fuel = Math.min(100, game.ship.fuel + MISSION.stationRefuelPerSecond * dt);
      if (!wasDocked) {
        audio.dock();
        if (game.cargo > 0) {
          const earned = game.cargo * MISSION.cargoCreditValue;
          game.credits += earned;
          game.cargoBanked += game.cargo;
          log.add(`Banked ${game.cargo} cargo at Haven Station. +${earned} cr.`);
          showMessage(`Cargo banked: +${earned} credits. Fuel refilling…`);
          game.cargo = 0;
        } else {
          showMessage('Docked at Haven Station. Fuel refilling…');
        }
        if (chartedCount() === sector.planets.length) {
          finishMission(true, 'All 9 planets charted — the sector is yours.');
        }
      }
    }
  }

  function finishMission(won, reason) {
    if (game.phase !== PHASE.PLAYING) return;
    game.phase = won ? PHASE.COMPLETE : PHASE.OVER;
    game.endReason = reason;
    if (won) game.credits += MISSION.returnBonus;
    game.endStats = {
      credits: game.credits,
      charted: chartedCount(),
      planets: sector.planets.length,
      scanned: scannedCount(),
      anomalies: sector.anomalies.length,
      cargoBanked: game.cargoBanked,
      timeLeft: Math.max(0, Math.ceil(game.timeLeft)),
    };
    if (won) audio.fanfare();
    else audio.alarm();
    audio.stopThrust();
  }

  function updatePlaying(dt, input) {
    game.elapsed += dt;
    game.timeLeft -= dt;
    game.mineHeld = input.mineHeld;

    if (input.consume('scan')) tryScan();
    if (input.consume('mute')) {
      const muted = audio.toggleMute();
      showMessage(muted ? 'Sound muted.' : 'Sound on.');
    }

    for (const click of input.takeClicks()) {
      handleClick(click);
    }

    steerShip(game.ship, input, dt);
    if (game.ship.thrusting) audio.startThrust();
    else audio.stopThrust();

    if (game.scanPulse) {
      game.scanPulse.r += 520 * dt;
      game.scanPulse.life -= dt * 1.1;
      if (game.scanPulse.life <= 0) game.scanPulse = null;
    }

    const planet = nearestPlanet(sector, game.ship.x, game.ship.y, MISSION.chartRange);
    if (planet) chartPlanet(planet);

    updateMining(dt);
    updateDocking(dt);

    if (!game.lowFuelWarned && game.ship.fuel < 20) {
      game.lowFuelWarned = true;
      log.add('Warning: fuel below 20%. Return to Haven Station.');
      audio.alarm();
    }
    if (game.ship.fuel > 25) game.lowFuelWarned = false;

    if (game.ship.fuel <= 0 && !game.docked && shipSpeed(game.ship) < 8) {
      finishMission(false, 'Out of fuel, adrift in the dark. The sector keeps its secrets.');
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      finishMission(false, 'Mission clock ran out before the sector was charted.');
    }
  }

  function handleClick(click) {
    const world = game.screenToWorld(click.x, click.y);
    const station = sector.station;
    if (Math.hypot(world.x - station.x, world.y - station.y) < 120) {
      game.ship.autopilot = { x: station.x + 90, y: station.y, stopAt: 100 };
      showMessage('Autopilot: returning to Haven Station.');
      audio.click();
      return;
    }
    let target = null;
    let best = Infinity;
    for (const planet of sector.planets) {
      const d = Math.hypot(world.x - planet.x, world.y - planet.y);
      if (d < planet.radius + 26 && d < best) {
        best = d;
        target = { x: planet.x, y: planet.y, stopAt: planet.radius + 60 };
      }
    }
    for (const anomaly of sector.anomalies) {
      if (anomaly.scanned) continue;
      const d = Math.hypot(world.x - anomaly.x, world.y - anomaly.y);
      if (d < 70 && d < best) {
        best = d;
        target = { x: anomaly.x, y: anomaly.y, stopAt: 130 };
      }
    }
    if (target) {
      game.ship.autopilot = target;
      showMessage('Autopilot engaged — hold on.');
      audio.click();
    } else {
      game.ship.autopilot = null;
    }
  }

  game.screenToWorld = function screenToWorld(sx, sy) {
    const cam = game.camera;
    return { x: cam.x + sx, y: cam.y + sy };
  };

  game.camera = { x: 0, y: 0 };
  game.chartedCount = chartedCount;
  game.scannedCount = scannedCount;

  game.update = function update(dt, input) {
    if (game.phase === PHASE.TITLE) {
      if (input.consume('confirm') || input.takeClicks().length > 0) {
        game.phase = PHASE.PLAYING;
        audio.unlock();
        audio.click();
        log.add('Survey burn started. Good hunting, pilot.');
      }
      return;
    }
    if (game.phase === PHASE.PLAYING) {
      if (input.consume('pause')) {
        game.phase = 'paused';
        audio.stopThrust();
        return;
      }
      updatePlaying(dt, input);
      return;
    }
    if (game.phase === 'paused') {
      if (input.consume('pause') || input.consume('confirm')) {
        game.phase = PHASE.PLAYING;
        audio.click();
      }
      input.clearEdges();
      return;
    }
    if (input.consume('restart') || input.consume('confirm')) {
      game.restart();
    }
  };

  game.restart = function restart() {
    const fresh = createGame(audio);
    Object.keys(game).forEach((k) => delete game[k]);
    Object.assign(game, fresh);
    game.phase = PHASE.PLAYING;
  };

  return game;
}
