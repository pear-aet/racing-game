// Sunset Ridge Grand Prix — configuration.
// Every tunable number for the game lives here: the world, the track, the cars,
// the race and the look. Nothing in here names another game.

export const GAME = {
  title: 'Sunset Ridge Grand Prix',
  laps: 3,
  cars: 4,
};

// The track is a closed loop through these control points (world pixels).
// The loop is a long bottom straight, a tight hairpin at the far right, a
// fast top straight, a set of S-curves, and a sweeping left-hander home.
export const TRACK_POINTS = [
  [420, 1420], [950, 1470], [1520, 1420], [1980, 1320],
  [2280, 1010], [2260, 620], [1920, 410], [1420, 360],
  [1120, 560], [820, 360], [470, 500], [310, 900], [360, 1220],
];

export const TRACK = {
  roadWidth: 116,
  samples: 900,
  // Gates the car must pass in order before a lap counts (fractions of lap).
  gates: [0.2, 0.4, 0.6, 0.8],
  kerbEvery: 3,
};

export const CAR = {
  // Player car.
  accel: 420,
  brake: 620,
  reverseTop: 110,
  topSpeed: 540,
  turnRate: 2.9,
  grip: 9.0,
  driftGrip: 2.6,
  driftSpeed: 300,
  offTrackTop: 0.52,
  offTrackDrag: 1.6,
  radius: 15,
  length: 34,
  width: 18,
};

// The three rivals. Each plays differently: a different top speed, a different
// acceleration and a different line through the corners.
export const RIVALS = [
  { name: 'Mara', color: '#e5484d', topSpeed: 528, accel: 405, offset: -24, aggression: 0.92 },
  { name: 'Juno', color: '#2f9e44', topSpeed: 512, accel: 440, offset: 0, aggression: 1.0 },
  { name: 'Pip', color: '#f08c00', topSpeed: 548, accel: 385, offset: 24, aggression: 0.85 },
];

export const PLAYER = {
  name: 'You',
  color: '#1971c2',
};

export const WORLD = {
  width: 2600,
  height: 1800,
  grass: '#3d7a3a',
  grassDark: '#356b33',
  asphalt: '#33373d',
  asphaltEdge: '#4a4f57',
  kerbRed: '#d64545',
  kerbWhite: '#f2f0e8',
  line: '#e8e6da',
  startLine: '#f2f0e8',
};

export const VIEW = {
  // Camera zoom (world pixels per screen pixel is 1/zoom).
  zoom: 0.9,
  lookahead: 0.35,
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  drift: ['Space'],
  restart: ['KeyR'],
  start: ['Enter'],
};
