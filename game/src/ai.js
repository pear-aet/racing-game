// Sunset Ridge Grand Prix — the rival drivers.
// Each rival chases a point a little way ahead on the racing line, and brakes
// for the corner it can see coming. The three rivals differ in top speed,
// acceleration and line, so they play differently; a rubber band keeps the
// field close for a whole race instead of spreading out.

import { CAR } from './config.js';
import { SAMPLES, curveAhead, nearestSample } from './track.js';

// The target speed into a corner: the sharper the bend ahead, the slower.
function cornerSpeed(car, base) {
  const curve = curveAhead(car.sampleIndex, 46);
  const slow = 1 - Math.min(0.62, curve * 6.5);
  return Math.max(150, base * slow);
}

// One AI decision: throttle, brake and steering for this frame.
export function driveAI(car, playerDistance, dt) {
  void dt;
  const count = SAMPLES.length;
  // Look ahead along the loop, on the rival's own line (its lateral offset).
  const look = 26;
  const target = SAMPLES[(car.sampleIndex + look) % count];
  const tx = target.x + target.nx * car.offset;
  const ty = target.y + target.ny * car.offset;
  const dx = tx - car.x;
  const dy = ty - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  // Rubber band: a rival far behind the player gets a push, one far ahead
  // gets held back, so the field stays close.
  let top = car.topSpeed * car.aggression;
  const gap = playerDistance - car.distance;
  if (gap > 900) top *= 1.10;
  else if (gap < -900) top *= 0.92;

  const speed = Math.hypot(car.vx, car.vy);
  const targetSpeed = Math.min(top, cornerSpeed(car, top));
  const input = { up: 0, down: 0, left: 0, right: 0, drift: 0 };
  if (speed < targetSpeed) input.up = 1;
  else input.down = 0.6;
  if (diff > 0.06) input.right = Math.min(1, diff * 2.2);
  else if (diff < -0.06) input.left = Math.min(1, -diff * 2.2);
  // A rival that is badly off its line steers harder to rejoin it.
  const hit = nearestSample(car.x, car.y, car.sampleIndex);
  if (Math.abs(hit.lateral - car.offset) > 70) {
    if (hit.lateral > car.offset) input.left = Math.max(input.left, 0.7);
    else input.right = Math.max(input.right, 0.7);
  }
  return input;
}

// The player's car under autopilot (demo and screenshot staging): same
// racing line logic, a touch slower than the fastest rival.
export function driveAutopilot(car) {
  const ghost = { ...car, topSpeed: CAR.topSpeed * 0.96, aggression: 1, offset: 0 };
  return driveAI(ghost, car.distance, 0);
}
