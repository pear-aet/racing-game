// Sunset Ridge Grand Prix — the car.
// One physics model drives the player and every rival. Velocity is a vector:
// the engine pushes along the heading, the steering turns the heading, and
// grip pulls the velocity back toward the heading. When the grip is low the
// velocity lags the heading and the car slides — that is the drift.

import { CAR } from './config.js';
import { nearestSample, ROAD_HALF } from './track.js';

export function makeCar(def, x, y, angle) {
  return {
    name: def.name,
    color: def.color,
    x, y,
    angle,
    vx: 0, vy: 0,
    steer: 0,
    throttle: 0,
    brake: false,
    drifting: false,
    offTrack: false,
    topSpeed: def.topSpeed ?? CAR.topSpeed,
    accel: def.accel ?? CAR.accel,
    offset: def.offset ?? 0,
    aggression: def.aggression ?? 1,
    sampleIndex: 0,
    progress: 0,
    lap: 0,
    distance: 0,
    finished: false,
    finishTime: null,
    marks: 0,
  };
}

// One physics step. `input` is { up, down, left, right, drift } in 0..1.
export function stepCar(car, input, dt) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const px = -fy;
  const py = fx;
  let forward = car.vx * fx + car.vy * fy;
  let lateral = car.vx * px + car.vy * py;

  // Engine and brakes along the heading.
  if (input.up > 0) forward += car.accel * input.up * dt;
  if (input.down > 0) {
    if (forward > 10) forward -= CAR.brake * input.down * dt;
    else forward -= CAR.reverseTop * 0.6 * input.down * dt;
  }

  // Off the road the car is slower and draggier.
  const top = car.offTrack ? car.topSpeed * CAR.offTrackTop : car.topSpeed;
  if (forward > top) forward = Math.max(top, forward - 300 * dt);
  if (forward < -CAR.reverseTop) forward = -CAR.reverseTop;
  // Rolling drag, stronger on the grass.
  forward -= forward * (car.offTrack ? CAR.offTrackDrag : 0.25) * dt;

  // Steering: the heading follows the wheel, more at low speed, less flat out.
  const speed01 = Math.min(1, Math.abs(forward) / 320);
  const steerAuthority = 0.35 + 0.65 * (1 - speed01 * 0.55);
  const steer = (input.right - input.left) * steerAuthority;
  car.angle += steer * CAR.turnRate * dt * Math.sign(forward || 1) * Math.min(1, Math.abs(forward) / 60 + 0.25);

  // Drift: hard steering at speed, or the handbrake, drops the grip so the
  // tail steps out. The slide costs speed, which is the trade-off.
  const wantDrift = input.drift > 0 || (Math.abs(input.right - input.left) > 0.85 && Math.abs(forward) > CAR.driftSpeed);
  car.drifting = wantDrift && Math.abs(forward) > 140;
  const grip = car.drifting ? CAR.driftGrip : CAR.grip;
  lateral *= Math.exp(-grip * dt);
  if (car.drifting) forward -= 26 * dt;

  // Recompose the velocity from the heading and the (shrunk) lateral slip.
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const npx = -nfy;
  const npy = nfx;
  car.vx = nfx * forward + npx * lateral;
  car.vy = nfy * forward + npy * lateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.steer = steer;
}

export function carSpeed(car) {
  return Math.hypot(car.vx, car.vy);
}

// Where the car is on the track, and whether it is on the grass.
export function locateCar(car) {
  const hit = nearestSample(car.x, car.y, car.sampleIndex);
  car.sampleIndex = hit.index;
  car.progress = hit.sample.s;
  car.offTrack = Math.abs(hit.lateral) > ROAD_HALF + 4;
  return hit;
}

// Push two cars apart when their circles overlap, and trade a little speed.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CAR.radius * 2;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const av = a.vx * nx + a.vy * ny;
  const bv = b.vx * nx + b.vy * ny;
  const swap = (av + bv) / 2;
  a.vx += (swap - av) * nx * 0.6; a.vy += (swap - av) * ny * 0.6;
  b.vx += (swap - bv) * nx * 0.6; b.vy += (swap - bv) * ny * 0.6;
}
