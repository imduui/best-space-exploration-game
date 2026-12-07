// Starlight Salvage — the sector: planets, anomalies, station, stars, nebulae.
// One clear job: build the map the ship explores, the same map every run.

import { WORLD, PLANET_TYPES, PLANET_NAMES, ANOMALY_NAMES } from './config.js';
import { mulberry32, range, shuffle } from './random.js';

function farEnough(x, y, placed, minGap) {
  return placed.every((p) => {
    const dx = p.x - x;
    const dy = p.y - y;
    return dx * dx + dy * dy > minGap * minGap;
  });
}

function scatterPlanet(rng, placed, kind, name, index) {
  for (let tries = 0; tries < 400; tries++) {
    const x = range(rng, 320, WORLD.width - 320);
    const y = range(rng, 320, WORLD.height - 320);
    if (!farEnough(x, y, placed, 560)) continue;
    const radius = range(rng, 36, 68);
    const spots = [];
    for (let i = 0; i < 9; i++) {
      spots.push({
        dx: range(rng, -0.7, 0.7) * radius,
        dy: range(rng, -0.7, 0.7) * radius,
        r: range(rng, 3, 9),
      });
    }
    return {
      id: index,
      name,
      type: kind.type,
      resource: kind.resource,
      color: kind.color,
      land: kind.land,
      x,
      y,
      radius,
      ringed: kind.type === 'Gas Giant',
      spots,
      charted: false,
      mined: 0,
      resourceUnits: 4 + Math.floor(rng() * 5),
    };
  }
  return null;
}

export function buildSector() {
  const rng = mulberry32(WORLD.seed);

  const stars = [];
  for (let i = 0; i < 900; i++) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.5, 1.9),
      twinkle: range(rng, 0, Math.PI * 2),
      layer: rng() < 0.5 ? 0.25 : 0.55,
      warm: rng() < 0.22,
    });
  }

  const nebulae = [
    { x: 700, y: 500, r: 620, color: 'rgba(59, 130, 246, 0.16)' },
    { x: 3400, y: 700, r: 700, color: 'rgba(168, 85, 247, 0.16)' },
    { x: 2100, y: 2600, r: 760, color: 'rgba(16, 185, 129, 0.14)' },
    { x: 3900, y: 2400, r: 560, color: 'rgba(244, 114, 182, 0.14)' },
    { x: 1500, y: 1500, r: 500, color: 'rgba(251, 191, 36, 0.10)' },
  ];

  const station = {
    name: 'Haven Station',
    x: 340,
    y: 1500,
    radius: 46,
  };

  const placed = [{ x: station.x, y: station.y }];
  const kinds = shuffle(rng, PLANET_TYPES);
  const planets = [];
  for (let i = 0; i < PLANET_NAMES.length; i++) {
    const planet = scatterPlanet(rng, placed, kinds[i], PLANET_NAMES[i], i);
    if (planet) {
      planets.push(planet);
      placed.push(planet);
    }
  }

  const anomalies = [];
  for (let i = 0; i < ANOMALY_NAMES.length; i++) {
    for (let tries = 0; tries < 400; tries++) {
      const x = range(rng, 300, WORLD.width - 300);
      const y = range(rng, 300, WORLD.height - 300);
      if (!farEnough(x, y, placed, 480)) continue;
      anomalies.push({
        id: i,
        name: ANOMALY_NAMES[i].name,
        hint: ANOMALY_NAMES[i].hint,
        x,
        y,
        radius: 26,
        scanned: false,
        pulse: range(rng, 0, Math.PI * 2),
      });
      placed.push({ x, y });
      break;
    }
  }

  return { stars, nebulae, station, planets, anomalies };
}

export function nearestPlanet(sector, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const planet of sector.planets) {
    const dx = planet.x - x;
    const dy = planet.y - y;
    const d = Math.hypot(dx, dy) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

export function nearestAnomaly(sector, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const anomaly of sector.anomalies) {
    if (anomaly.scanned) continue;
    const d = Math.hypot(anomaly.x - x, anomaly.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = anomaly;
    }
  }
  return best;
}
