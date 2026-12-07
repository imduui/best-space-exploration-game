// Starlight Salvage — tuning, palette and world constants.
// One clear job: every number the rest of the game tunes against lives here.

export const WORLD = {
  width: 4200,
  height: 3000,
  seed: 20261204,
};

export const VIEW = {
  width: 1280,
  height: 720,
};

export const SHIP = {
  radius: 14,
  thrustAccel: 300,
  maxSpeed: 360,
  drag: 0.25,
  turnRate: 5.2,
  fuelMax: 100,
  thrustFuelPerSecond: 5.5,
  scanFuelCost: 2,
  mineFuelPerSecond: 1.2,
};

export const MISSION = {
  durationSeconds: 360,
  cargoCapacity: 12,
  cargoCreditValue: 25,
  chartCredit: 120,
  anomalyCredit: 150,
  returnBonus: 200,
  scanRange: 460,
  chartRange: 150,
  mineRange: 170,
  dockRange: 130,
  stationRefuelPerSecond: 30,
};

export const PALETTE = {
  space: '#05070f',
  panel: 'rgba(8, 14, 28, 0.82)',
  panelBorder: 'rgba(120, 180, 255, 0.35)',
  text: '#dfe9ff',
  dimText: '#8fa3c8',
  accent: '#ffd166',
  fuel: '#4ade80',
  fuelLow: '#f87171',
  danger: '#fb7185',
  scan: '#7dd3fc',
  cargo: '#f0abfc',
};

export const PLANET_TYPES = [
  { type: 'Ocean World', resource: 'Brine Ice', color: '#3b82f6', land: '#22d3ee' },
  { type: 'Volcanic World', resource: 'Obsidian Glass', color: '#ef4444', land: '#f97316' },
  { type: 'Gas Giant', resource: 'Helium-3', color: '#d97706', land: '#fbbf24' },
  { type: 'Ice World', resource: 'Glacier Cores', color: '#a5f3fc', land: '#e0f2fe' },
  { type: 'Desert World', resource: 'Ferrite Sand', color: '#d6a35c', land: '#b45309' },
  { type: 'Jungle World', resource: 'Spore Blooms', color: '#16a34a', land: '#4ade80' },
  { type: 'Crystal World', resource: 'Xenocrystals', color: '#c084fc', land: '#e879f9' },
  { type: 'Rocky World', resource: 'Titanium Ore', color: '#94a3b8', land: '#64748b' },
  { type: 'Barren World', resource: 'Regolith Dust', color: '#78716c', land: '#a8a29e' },
];

export const PLANET_NAMES = [
  'Vermilion Reach',
  'Thessaly',
  'Kestrel’s Rest',
  'Blue Meridian',
  'Ashen Choir',
  'Lumen Deep',
  'Pale Harbor',
  'The Gilded Maw',
  'Quiet Ember',
];

export const ANOMALY_NAMES = [
  { name: 'Derelict Ark', hint: 'a silent generation ship, dark for centuries' },
  { name: 'Signal Choir', hint: 'a repeating melody on no known band' },
  { name: 'Void Bloom', hint: 'a flower of light that should not grow here' },
  { name: 'Ancient Relay', hint: 'a beacon older than the station itself' },
  { name: 'Frozen Comet', hint: 'ice holding a message in its core' },
  { name: 'Gravity Well', hint: 'a knot in space, humming low' },
];
