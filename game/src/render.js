// Sunset Ridge Grand Prix — rendering.
// The camera follows the player with a lookahead in the direction of travel.
// The draw order is grass and road, then the fading tyre marks, then the cars,
// then the particles. Speed reads through the tyre marks, the dust, the speed
// lines at the frame edges and a small shake when the car is flat out.

import { CAR, VIEW, WORLD } from './config.js';
import { drawTrack, drawMinimap, SAMPLES } from './track.js';

export function makeCamera() {
  return { x: 0, y: 0, w: 0, h: 0, zoom: VIEW.zoom, shake: 0 };
}

export function makeMarks() {
  return [];
}

export function makeParticles() {
  return [];
}

function addMark(marks, car) {
  // A pair of dark marks where the rear wheels are, while the car slides.
  const bx = Math.cos(car.angle);
  const by = Math.sin(car.angle);
  const px = -by;
  const py = bx;
  const rear = 12;
  const side = 8;
  marks.push({
    x1: car.x - bx * rear + px * side, y1: car.y - by * rear + py * side,
    x2: car.x - bx * rear - px * side, y2: car.y - by * rear - py * side,
    life: 1,
  });
  if (marks.length > 420) marks.splice(0, marks.length - 420);
}

function addDust(particles, car) {
  particles.push({
    x: car.x + (Math.random() - 0.5) * 20,
    y: car.y + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 30,
    vy: (Math.random() - 0.5) * 30,
    life: 0.7,
    size: 5 + Math.random() * 7,
    color: car.offTrack ? '150,130,90' : '200,200,200',
  });
  if (particles.length > 260) particles.splice(0, particles.length - 260);
}

export function stepEffects(cars, marks, particles, dt) {
  for (const car of cars) {
    if (car.drifting) addMark(marks, car);
    if (car.offTrack && Math.hypot(car.vx, car.vy) > 120) addDust(particles, car);
    else if (car.drifting && Math.random() < 0.5) addDust(particles, car);
  }
  for (let i = marks.length - 1; i >= 0; i--) {
    marks[i].life -= dt * 0.12;
    if (marks[i].life <= 0) marks.splice(i, 1);
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(-CAR.length / 2 + 2, -CAR.width / 2 + 3, CAR.length, CAR.width, 6);
  ctx.fill();
  // Body.
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 6);
  ctx.fill();
  // Nose and tail stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(CAR.length / 2 - 6, -CAR.width / 2 + 2, 3, CAR.width - 4);
  // Cockpit and roof.
  ctx.fillStyle = 'rgba(15,20,28,0.9)';
  ctx.beginPath();
  ctx.roundRect(-6, -CAR.width / 2 + 3, 12, CAR.width - 6, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,220,255,0.85)';
  ctx.beginPath();
  ctx.roundRect(-2, -CAR.width / 2 + 4, 6, CAR.width - 8, 3);
  ctx.fill();
  // Headlights.
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(CAR.length / 2 - 2, -CAR.width / 2 + 1, 2, 4);
  ctx.fillRect(CAR.length / 2 - 2, CAR.width / 2 - 5, 2, 4);
  ctx.restore();
  // Number above the car, readable in a screenshot.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(car.name, car.x, car.y - CAR.width / 2 - 8);
}

export function render(ctx, cam, cars, marks, particles, player, speedKmh) {
  const w = cam.w;
  const h = cam.h;
  ctx.save();
  // Camera: follow the player with a lookahead, plus a shake at flat out.
  const look = VIEW.lookahead;
  const cx = player.x + player.vx * look;
  const cy = player.y + player.vy * look;
  cam.x = cx;
  cam.y = cy;
  const shake = speedKmh > 165 ? (speedKmh - 165) / 90 : 0;
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 3 : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake * 3 : 0;
  ctx.translate(w / 2 + sx, h / 2 + sy);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cx, -cy);
  drawTrack(ctx, cam);
  // Tyre marks.
  ctx.strokeStyle = 'rgba(20,20,22,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const m of marks) {
    ctx.globalAlpha = Math.max(0, m.life) * 0.6;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x1 + 2, m.y1 + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m.x2, m.y2);
    ctx.lineTo(m.x2 + 2, m.y2 + 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Cars, slowest first so the leader draws on top.
  const order = [...cars].sort((a, b) => a.distance - b.distance);
  for (const car of order) drawCar(ctx, car);
  // Particles.
  for (const p of particles) {
    ctx.fillStyle = `rgba(${p.color},${Math.max(0, p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.2 - p.life * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Speed lines at the frame edges when the car is flat out.
  if (speedKmh > 150) {
    const a = Math.min(0.5, (speedKmh - 150) / 220);
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = ((i * 173 + performance.now() * 0.9) % (h + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(26 + Math.random() * 20, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w, y + 40);
      ctx.lineTo(w - 26 - Math.random() * 20, y + 40);
      ctx.stroke();
    }
  }
}

export function renderMinimap(canvas, cars) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMinimap(ctx, 0, 0, canvas.width, canvas.height, cars);
}

export function drawCountdown(ctx, w, h, text) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,10,16,0.55)';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.38, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = text === 'GO!' ? '#4ade80' : '#f0a832';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(text, w / 2, h * 0.38 + 24);
  ctx.restore();
}
