// Sunset Ridge Grand Prix — the race.
// The state machine: title, countdown, racing, finished. It places the cars
// on the grid, counts the laps through the gates, times every lap, works out
// the running order and writes the results. A lap only counts when the car
// passed every gate in order, so cutting across the infield buys nothing.
// The running order reads each car's odometer, not its lap and progress, so
// crossing the start line never makes a car look like it went backwards.

import { GAME, TRACK, PLAYER, RIVALS } from './config.js';
import { LAP_LENGTH, startPose } from './track.js';
import { makeCar, locateCar } from './car.js';

export function makeRace() {
  return {
    state: 'title',
    countdown: 0,
    countdownShown: '',
    time: 0,
    lapStart: 0,
    cars: [],
    gates: [],
    results: null,
    message: '',
    messageAt: 0,
  };
}

// Stagger the grid behind the start line: two columns, rivals ahead of the
// player so the first corner is a fight, not a procession.
export function gridCars(race) {
  const start = startPose();
  const back = { x: Math.cos(start.angle), y: Math.sin(start.angle) };
  const side = { x: -back.y, y: back.x };
  const defs = [...RIVALS.map((r) => ({ ...r })), { ...PLAYER }];
  race.cars = defs.map((def, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -1 : 1;
    const bx = start.x - back.x * (26 + row * 46);
    const by = start.y - back.y * (26 + row * 46);
    const car = makeCar(def, bx + side.x * col * 34, by + side.y * col * 34, start.angle);
    locateCar(car);
    car.prevProgress = car.progress;
    car.distance = 0;
    car.lap = 0;
    return car;
  });
  race.gates = race.cars.map(() => 0);
  race.results = null;
  race.time = 0;
  race.lapStart = 0;
  race.message = '';
}

function showMessage(race, text) {
  race.message = text;
  race.messageAt = race.time;
}

export function startCountdown(race) {
  race.state = 'countdown';
  race.countdown = 3.6;
  race.countdownShown = '3';
}

export function playerCar(race) {
  return race.cars[race.cars.length - 1];
}

export function standings(race) {
  return [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distance - a.distance;
  });
}

function positionOf(car, cars) {
  return standings({ cars }).indexOf(car) + 1;
}

// One race step. `dt` is seconds. Returns the player's position (1-based).
export function stepRace(race, dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown - 0.6);
    race.countdownShown = race.countdown <= 0.6 ? 'GO!' : String(Math.max(1, n));
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.time = 0;
      race.lapStart = 0;
      showMessage(race, 'GO!');
    }
    return 0;
  }
  if (race.state !== 'racing') return 0;
  race.time += dt;

  for (let i = 0; i < race.cars.length; i++) {
    const car = race.cars[i];
    if (car.finished) continue;
    locateCar(car);
    // Odometer: the change in progress, wrapped so crossing the line adds
    // distance instead of subtracting it.
    let d = car.progress - car.prevProgress;
    if (d < -0.5) d += 1;
    if (d > 0.5) d -= 1;
    car.distance += d * LAP_LENGTH;
    car.prevProgress = car.progress;
    // Gates in order: the car must sweep 20%, 40%, 60%, 80% of the lap.
    const gates = TRACK.gates;
    const next = race.gates[i];
    if (next < gates.length && car.progress >= gates[next] && car.progress < 0.95) {
      race.gates[i] = next + 1;
    }
    // Crossing the line with every gate passed completes a lap. The gates
    // reset at once, so the same crossing cannot count twice.
    if (race.gates[i] >= gates.length && car.progress < 0.08) {
      car.lap += 1;
      race.gates[i] = 0;
      const lapTime = race.time - race.lapStart;
      race.lapStart = race.time;
      if (car === playerCar(race)) {
        car.bestLap = car.bestLap === undefined ? lapTime : Math.min(car.bestLap, lapTime);
        car.lastLap = lapTime;
        if (car.lap >= GAME.laps) {
          car.finished = true;
          car.finishTime = race.time;
        } else if (car.lap === GAME.laps - 1) {
          showMessage(race, 'FINAL LAP');
        } else {
          showMessage(race, `LAP ${car.lap + 1}`);
        }
      } else if (car.lap >= GAME.laps) {
        car.finished = true;
        car.finishTime = race.time;
      }
    }
  }

  // The race ends when the player finishes; the rivals' order is whatever
  // their distance says at that moment.
  const player = playerCar(race);
  if (player.finished && race.state === 'racing') {
    race.state = 'finished';
    race.results = standings(race).map((car, i) => ({
      position: i + 1,
      name: car.name,
      color: car.color,
      time: car.finished ? car.finishTime : null,
      bestLap: car.bestLap ?? null,
      isPlayer: car === player,
    }));
  }
  return positionOf(player, race.cars);
}
