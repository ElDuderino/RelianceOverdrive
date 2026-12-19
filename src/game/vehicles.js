// The four drivable vehicles. Speeds are in px/s (the speedometer shows px/s * 0.4 as km/h).
// dmg multiplies damage taken from each hazard; plow lets the 4x4 shoulder through non-rated steel.

export const KMH = 0.4;

export const VEHICLES = [
  {
    id: 'hatch', name: 'HATCH', tag: 'ALL-ROUNDER',
    blurb: ['BALANCED AND FORGIVING.', 'THE BEST CAR TO LEARN ON.'],
    color: '#2f6fe0', light: '#7fb0ff', dark: '#173c8a', accent: '#F4B223',
    top: 330, accel: 250, jumpSpeed: 170, jumpV: 340, launchV: 470, armor: 100, boosts: 3,
    dmg: { deco: 1, steel: 1, crash: 1, crater: 1, hit: 1 },
    w: 48, h: 26, wheels: [[12, 21, 5], [37, 21, 5]], hit: { w: 38, h: 18 }, muzzle: [22, 1],
    stats: { speed: 3, accel: 3, jump: 3, armor: 3 },
  },
  {
    id: 'ridgeback', name: 'RIDGEBACK 4X4', tag: 'TANK',
    blurb: ['PLOWS THROUGH NON-RATED STEEL', 'AND SHRUGS OFF POTHOLES.'],
    color: '#5d7a3a', light: '#93b85d', dark: '#34481f', accent: '#F4B223',
    top: 295, accel: 190, jumpSpeed: 160, jumpV: 330, launchV: 460, armor: 150, boosts: 3,
    dmg: { deco: 0, steel: 0.45, crash: 0.7, crater: 0.25, hit: 0.75 },
    plow: true,
    w: 54, h: 33, wheels: [[13, 26, 7], [41, 26, 7]], hit: { w: 44, h: 24 }, muzzle: [25, 1],
    stats: { speed: 2, accel: 1, jump: 3, armor: 5 },
  },
  {
    id: 'gt', name: 'VERMILION GT', tag: 'SPEED DEMON',
    blurb: ['HITS JUMP SPEED INSTANTLY.', 'LOW ARMOR, LANDS HARD.'],
    color: '#E0592A', light: '#FF9D6C', dark: '#93300d', accent: '#ffffff',
    top: 410, accel: 360, jumpSpeed: 190, jumpV: 325, launchV: 450, armor: 80, boosts: 4,
    dmg: { deco: 1.2, steel: 1.3, crash: 1.25, crater: 1.5, hit: 1.2 },
    w: 54, h: 22, wheels: [[12, 17, 5], [41, 17, 5]], hit: { w: 44, h: 14 }, muzzle: [27, 1],
    stats: { speed: 5, accel: 5, jump: 2, armor: 2 },
  },
  {
    id: 'moto', name: 'MUSTARD MOTO', tag: 'STUNT RIDER',
    blurb: ['DOUBLE JUMP IN MID-AIR', 'AND FLIP FOR BONUS POINTS.'],
    color: '#F4B223', light: '#F8DF8D', dark: '#B47F00', accent: '#0047BA',
    top: 345, accel: 300, jumpSpeed: 150, jumpV: 350, launchV: 470, armor: 70, boosts: 3,
    dmg: { deco: 1.3, steel: 1.4, crash: 1.35, crater: 1.2, hit: 1.3 },
    doubleJump: true,
    w: 36, h: 30, wheels: [[7, 24, 6], [29, 24, 6]], hit: { w: 26, h: 22 }, muzzle: [15, 1],
    stats: { speed: 4, accel: 4, jump: 5, armor: 1 },
  },
];
