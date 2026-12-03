// Sunset Ridge Grand Prix — the track.
// The track is a closed Catmull-Rom loop through the control points in
// config.js, sampled densely. Every sample carries its position, its tangent
// angle, its distance along the lap and its curvature, so the cars, the lap
// counter and the renderer all read the same geometry.

import { TRACK, TRACK_POINTS, WORLD } from './config.js';

// One Catmull-Rom segment between p1 and p2, with p0 before and p3 after.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function buildSamples() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const count = TRACK.samples;
  const raw = [];
  for (let i = 0; i < count; i++) {
    const u = (i / count) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p0 = pts[(seg - 1 + n) % n];
    const p1 = pts[seg];
    const p2 = pts[(seg + 1) % n];
    const p3 = pts[(seg + 2) % n];
    raw.push({
      x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
      y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
    });
  }
  // Tangent, arc length and curvature per sample.
  const samples = raw.map((p, i) => {
    const prev = raw[(i - 1 + count) % count];
    const next = raw[(i + 1) % count];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return { ...p, angle: Math.atan2(dy, dx), s: 0, curve: 0, nx: -dy / len, ny: dx / len };
  });
  samples[0].s = 0;
  let total = 0;
  for (let i = 1; i < count; i++) {
    total += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
    samples[i].s = total;
  }
  total += Math.hypot(samples[0].x - samples[count - 1].x, samples[0].y - samples[count - 1].y);
  for (let i = 0; i < count; i++) {
    const prev = samples[(i - 1 + count) % count];
    const next = samples[(i + 1) % count];
    let d = next.angle - prev.angle;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    samples[i].curve = d;
    samples[i].s = samples[i].s / total;
  }
  return { samples, length: total };
}

export const TRACK_DATA = buildSamples();
export const SAMPLES = TRACK_DATA.samples;
export const LAP_LENGTH = TRACK_DATA.length;
export const ROAD_HALF = TRACK.roadWidth / 2;

// Nearest sample to (x, y), searching locally around `hint` so the result
// moves smoothly along the loop instead of jumping across the infield.
export function nearestSample(x, y, hint = 0) {
  const count = SAMPLES.length;
  let best = hint % count;
  let bestD = Infinity;
  for (let k = -24; k <= 24; k++) {
    const i = (hint + k + count * 2) % count;
    const s = SAMPLES[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  // If the local window lost the car (a big jump), fall back to a full scan.
  if (bestD > ROAD_HALF * ROAD_HALF * 9) {
    for (let i = 0; i < count; i++) {
      const s = SAMPLES[i];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const s = SAMPLES[best];
  const dx = x - s.x;
  const dy = y - s.y;
  return { index: best, dist: Math.hypot(dx, dy), lateral: dx * s.nx + dy * s.ny, sample: s };
}

// Progress along the lap as a fraction 0..1, from a sample index.
export function progressOf(index) {
  return SAMPLES[index].s;
}

// Curvature a short way ahead of a sample, for the AI's braking points.
export function curveAhead(index, ahead = 40) {
  const count = SAMPLES.length;
  let max = 0;
  for (let k = 0; k < ahead; k++) {
    const c = SAMPLES[(index + k) % count].curve;
    if (c > max) max = c;
  }
  return max;
}

// The start line: the first sample's position and angle.
export function startPose() {
  const s = SAMPLES[0];
  return { x: s.x, y: s.y, angle: s.angle };
}

// A point on the centreline at progress p (0..1), for grid slots and spawns.
export function pointAt(p) {
  const idx = Math.floor(((p % 1) + 1) % 1 * SAMPLES.length) % SAMPLES.length;
  return SAMPLES[idx];
}

// ---- drawing ----

function drawGrass(ctx, cam) {
  ctx.fillStyle = WORLD.grass;
  ctx.fillRect(cam.x - cam.w / 2 - 40, cam.y - cam.h / 2 - 40, cam.w + 80, cam.h + 80);
  // Mown stripes across the infield, for speed read at a glance.
  ctx.fillStyle = WORLD.grassDark;
  const stripe = 140;
  const x0 = Math.floor((cam.x - cam.w / 2) / stripe) * stripe;
  for (let x = x0; x < cam.x + cam.w / 2 + stripe; x += stripe * 2) {
    ctx.fillRect(x, cam.y - cam.h / 2 - 40, stripe, cam.h + 80);
  }
}

function drawRoad(ctx) {
  const half = ROAD_HALF;
  // Shoulder, then asphalt, then the centre dashes.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  SAMPLES.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
  ctx.closePath();
  ctx.strokeStyle = WORLD.asphaltEdge;
  ctx.lineWidth = TRACK.roadWidth + 18;
  ctx.stroke();
  ctx.strokeStyle = WORLD.asphalt;
  ctx.lineWidth = TRACK.roadWidth;
  ctx.stroke();
  ctx.strokeStyle = WORLD.line;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Kerbs on the tight corners: red and white blocks on the outer edge.
  for (let i = 0; i < SAMPLES.length; i += TRACK.kerbEvery) {
    const s = SAMPLES[i];
    if (Math.abs(s.curve) < 0.055) continue;
    const side = s.curve > 0 ? 1 : -1;
    const ex = s.x + s.nx * (half + 9) * side;
    const ey = s.y + s.ny * (half + 9) * side;
    ctx.fillStyle = (Math.floor(i / TRACK.kerbEvery) % 2 === 0) ? WORLD.kerbRed : WORLD.kerbWhite;
    ctx.beginPath();
    ctx.arc(ex, ey, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Start/finish: a checkered band across the road at sample 0.
  const s0 = SAMPLES[0];
  const dx = Math.cos(s0.angle);
  const dy = Math.sin(s0.angle);
  const cols = 8;
  const rows = 2;
  const cellW = 12;
  const cellH = TRACK.roadWidth / cols;
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(s0.angle);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : WORLD.startLine;
      ctx.fillRect(-cellW + r * cellW, -TRACK.roadWidth / 2 + c * cellH, cellW, cellH);
    }
  }
  ctx.restore();
  void dx; void dy;
}

// A few grandstands and tyre stacks off the road, for a lived-in look.
const DECOR = [
  { x: 700, y: 1180, w: 220, h: 46, c: '#5b4a8a' },
  { x: 1500, y: 1180, w: 260, h: 46, c: '#8a4a5b' },
  { x: 1150, y: 760, w: 180, h: 40, c: '#4a6b8a' },
  { x: 2050, y: 760, w: 150, h: 40, c: '#6b8a4a' },
];

function drawDecor(ctx) {
  for (const d of DECOR) {
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(d.x - d.w / 2 + 12 + i * (d.w - 24) / 5, d.y - d.h / 2 + 8, 8, d.h - 16);
    }
  }
}

export function drawTrack(ctx, cam) {
  drawGrass(ctx, cam);
  drawDecor(ctx);
  drawRoad(ctx);
}

// The track as a small map: centreline points scaled into a box.
export function drawMinimap(ctx, x, y, w, h, cars) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.fillRect(x, y, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.strokeStyle = '#e8e6da';
  ctx.lineWidth = 2;
  ctx.beginPath();
  SAMPLES.forEach((s, i) => {
    const px = x + s.x * sx;
    const py = y + s.y * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(x + car.x * sx, y + car.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
