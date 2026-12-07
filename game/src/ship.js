// Starlight Salvage — the survey ship: thrust, drift and docking.
// One clear job: how the ship moves through the sector.

import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    fuel: SHIP.fuelMax,
    autopilot: null,
    trail: [],
  };
}

export function steerShip(ship, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  if (ship.autopilot) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const stopAt = ship.autopilot.stopAt ?? 90;
    if (dist < stopAt) {
      ship.autopilot = null;
    } else {
      const brake = Math.min(1, dist / 260);
      ax = (dx / dist) * brake;
      ay = (dy / dist) * brake;
    }
  }

  const mag = Math.hypot(ax, ay);
  ship.thrusting = mag > 0.01 && ship.fuel > 0;
  if (ship.thrusting) {
    ax /= mag;
    ay /= mag;
    ship.vx += ax * SHIP.thrustAccel * dt;
    ship.vy += ay * SHIP.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSecond * dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const target = Math.atan2(ship.vy, ship.vx);
      ship.angle = turnToward(ship.angle, target, SHIP.turnRate * dt);
    }
  }

  const dragFactor = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
  if (ship.x <= 30 || ship.x >= WORLD.width - 30) ship.vx *= -0.4;
  if (ship.y <= 30 || ship.y >= WORLD.height - 30) ship.vy *= -0.4;

  ship.trail.push({ x: ship.x, y: ship.y, life: 0.5 });
  if (ship.trail.length > 26) ship.trail.shift();
  for (const dot of ship.trail) dot.life -= dt;
  ship.trail = ship.trail.filter((dot) => dot.life > 0);
}

function turnToward(angle, target, maxStep) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return angle + Math.sign(diff) * maxStep;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function distanceTo(ship, point) {
  return Math.hypot(point.x - ship.x, point.y - ship.y);
}
