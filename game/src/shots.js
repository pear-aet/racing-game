// Sunset Ridge Grand Prix — screenshot staging.
// The screenshots are real renders of the game's own code, staged by a query:
//   ?shot=start  — the grid, under the countdown lights
//   ?shot=race   — lap 2, the field spread through the S-curves, autopilot on
//   ?shot=finish — the results panel after the player takes the win
// ?seed=N fixes the random draws so a shot can be retaken exactly.

import { GAME } from './config.js';
import { SAMPLES, LAP_LENGTH } from './track.js';
import { gridCars, startCountdown } from './race.js';
import { locateCar } from './car.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shotParams() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') || '', seed: Number(q.get('seed') || 1) };
}

// Place a car at a progress fraction with a speed, for a staged scene.
function placeAt(car, progress, speed) {
  const idx = Math.floor(progress * SAMPLES.length) % SAMPLES.length;
  const s = SAMPLES[idx];
  car.x = s.x;
  car.y = s.y;
  car.angle = s.angle;
  const sp = speed ?? 320;
  car.vx = Math.cos(s.angle) * sp;
  car.vy = Math.sin(s.angle) * sp;
  locateCar(car);
  car.prevProgress = car.progress;
  car.distance = progress * LAP_LENGTH;
}

export function applyShot(race, shot, seed) {
  const rng = mulberry32(seed);
  if (shot === 'start') {
    gridCars(race);
    startCountdown(race);
    race.countdown = 2.4;
    race.countdownShown = '2';
    return { autopilot: false };
  }
  if (shot === 'race') {
    gridCars(race);
    race.state = 'racing';
    race.time = 68;
    race.lapStart = 68;
    // Lap 2, the field spread through the S-curves and the hairpin.
    const spots = [0.42, 0.55, 0.47, 0.51];
    race.cars.forEach((car, i) => {
      car.lap = 1;
      placeAt(car, spots[i], 300 + rng() * 120);
      car.distance = (1 + spots[i]) * LAP_LENGTH;
      car.prevProgress = car.progress;
    });
    race.gates = race.cars.map(() => 2);
    return { autopilot: true };
  }
  if (shot === 'finish') {
    gridCars(race);
    race.state = 'finished';
    race.time = 214.6;
    const order = [race.cars[3], race.cars[0], race.cars[1], race.cars[2]];
    race.results = order.map((car, i) => ({
      position: i + 1,
      name: car.name,
      color: car.color,
      time: 214.6 + i * 3.8,
      bestLap: 68.4 + i * 1.7,
      isPlayer: car.name === 'You',
    }));
    race.cars.forEach((car, i) => {
      car.lap = GAME.laps;
      car.finished = i < 2;
      car.finishTime = 214.6 + i * 3.8;
      placeAt(car, 0.98 - i * 0.01, 0);
    });
    return { autopilot: false };
  }
  return { autopilot: false };
}
