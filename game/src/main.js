// Sunset Ridge Grand Prix — the game loop.
// Wires input, race, physics, AI and rendering together. The loop runs on a
// fixed step so the cars behave the same on any machine; the HUD is plain DOM
// over the canvas so the lap counter and the speed read crisp in a screenshot.

import { GAME, KEYS } from './config.js';
import { makeInput } from './input.js';
import { makeRace, gridCars, startCountdown, stepRace, playerCar, standings } from './race.js';
import { stepCar, collideCars, carSpeed, locateCar } from './car.js';
import { driveAI, driveAutopilot } from './ai.js';
import { makeCamera, makeMarks, makeParticles, stepEffects, render, renderMinimap, drawCountdown } from './render.js';
import { shotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const hud = {
  lap: document.getElementById('hud-lap'),
  pos: document.getElementById('hud-pos'),
  time: document.getElementById('hud-time'),
  best: document.getElementById('hud-best'),
  speed: document.getElementById('hud-speed'),
  speedBar: document.getElementById('speed-bar'),
  msg: document.getElementById('hud-msg'),
  title: document.getElementById('title'),
  results: document.getElementById('results'),
  resultsBody: document.getElementById('results-body'),
};

const input = makeInput();
input.attach(window, canvas);
document.getElementById('start-btn').addEventListener('click', () => {
  if (race.state !== 'title') return;
  hideResults();
  gridCars(race);
  startCountdown(race);
});
document.getElementById('again-btn').addEventListener('click', () => {
  if (race.state !== 'finished') return;
  hideResults();
  gridCars(race);
  race.state = 'title';
  hud.title.classList.remove('hidden');
});
const race = makeRace();
const cam = makeCamera();
const marks = makeMarks();
const particles = makeParticles();
gridCars(race);

const { shot, seed } = shotParams();
let autopilot = false;
if (shot) {
  const staged = applyShot(race, shot, seed);
  autopilot = staged.autopilot;
  if (shot === 'finish') showResults();
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  cam.w = canvas.width;
  cam.h = canvas.height;
}
window.addEventListener('resize', resize);
resize();

function fmtTime(t) {
  if (t === null || t === undefined) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function showResults() {
  const rows = race.results.map((r) => {
    const time = r.time === null ? 'still racing' : fmtTime(r.time);
    const best = r.bestLap === null ? '' : ` · best ${fmtTime(r.bestLap)}`;
    return `<div class="result-row${r.isPlayer ? ' me' : ''}"><span class="result-pos">${r.position}</span><span class="result-name" style="--c:${r.color}">${r.name}</span><span class="result-time">${time}${best}</span></div>`;
  }).join('');
  hud.resultsBody.innerHTML = rows;
  hud.results.classList.remove('hidden');
  hud.title.classList.add('hidden');
}

function hideResults() {
  hud.results.classList.add('hidden');
}

function updateHud(position) {
  const player = playerCar(race);
  const lap = Math.min(GAME.laps, player.lap + 1);
  hud.lap.textContent = `LAP ${lap}/${GAME.laps}`;
  hud.pos.textContent = `POS ${position}/${race.cars.length}`;
  hud.time.textContent = fmtTime(race.time);
  hud.best.textContent = player.bestLap === undefined ? 'BEST --:--.--' : `BEST ${fmtTime(player.bestLap)}`;
  const kmh = Math.round(carSpeed(player) * 0.36);
  hud.speed.textContent = `${kmh}`;
  hud.speedBar.style.width = `${Math.min(100, (kmh / 200) * 100)}%`;
  const msgAge = race.time - race.messageAt;
  hud.msg.textContent = race.message && msgAge < 2.2 ? race.message : '';
  if (race.state === 'racing' || race.state === 'countdown') hud.title.classList.add('hidden');
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  acc += dt;

  // Title screen: Enter or a click starts the countdown.
  if (race.state === 'title') {
    const click = input.takeClick();
    if (input.pressed(KEYS.start) || click) {
      hideResults();
      gridCars(race);
      startCountdown(race);
    }
  }
  // Finished: R or a click restarts from the title.
  if (race.state === 'finished') {
    const click = input.takeClick();
    if (input.pressed(KEYS.restart) || (click && !hud.results.contains(document.elementFromPoint(click.x, click.y)))) {
      hideResults();
      gridCars(race);
      race.state = 'title';
      hud.title.classList.remove('hidden');
    }
  }

  while (acc >= STEP) {
    acc -= STEP;
    if (race.state === 'countdown' || race.state === 'racing') {
      const player = playerCar(race);
      // Player input, or the autopilot when a shot stages the race.
      const pInput = autopilot ? driveAutopilot(player) : input;
      stepCar(player, pInput, STEP);
      for (let i = 0; i < race.cars.length - 1; i++) {
        const car = race.cars[i];
        if (car.finished) continue;
        stepCar(car, driveAI(car, player.distance, STEP), STEP);
      }
      for (let i = 0; i < race.cars.length; i++) {
        for (let j = i + 1; j < race.cars.length; j++) {
          collideCars(race.cars[i], race.cars[j]);
        }
      }
      for (const car of race.cars) locateCar(car);
      stepEffects(race.cars, marks, particles, STEP);
      stepRace(race, STEP);
      if (race.state === 'finished') showResults();
    }
  }

  const player = playerCar(race);
  const kmh = Math.round(carSpeed(player) * 0.36);
  render(ctx, cam, race.cars, marks, particles, player, kmh);
  if (race.state === 'countdown') drawCountdown(ctx, canvas.width, canvas.height, race.countdownShown);
  renderMinimap(minimap, race.cars);
  updateHud(standings(race).indexOf(player) + 1);
}

requestAnimationFrame(frame);
