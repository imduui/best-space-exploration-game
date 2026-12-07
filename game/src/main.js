// Starlight Salvage — frame loop and wiring.
// One clear job: start the game, run the loop, hand clicks and keys to it.

import { VIEW } from './config.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const audio = createAudio();
const input = createInput(canvas);
const game = createGame(audio);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot);
  // Freeze the staged moment: no clock, no drift, so the shot is stable.
  game.timeLeft = shot === 'end' ? 74 : 301;
}

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (!shot) game.update(dt, input);
  else input.clearEdges();
  drawGame(ctx, game, time);
  document.getElementById('status').textContent =
    `Starlight Salvage: ${game.credits} credits, ${game.chartedCount()} of 9 planets charted, ` +
    `${Math.ceil(game.timeLeft)} seconds left.`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
