// Gobble Getaway: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to escape the farm and reach the woods. */
export const GOAL_DISTANCE = 1000;

/** Pixels of world scroll per metre, so distance and speed stay in step. */
export const PX_PER_METRE = 14;

export const TURKEY = {
  x: 300,
  width: 62,
  height: 54,
  slideHeight: 28,
  jumpVelocity: -1150,
  gravity: 2700,
  /** Seconds of mercy after a hit, during which nothing else can hurt the turkey. */
  invulnerable: 1.4,
  /** Seconds a haystack hide lasts. */
  hideTime: 1.3,
};

export const RUN = {
  base: 330,
  sprint: 445,
  slow: 215,
  /** Extra scroll speed per stage, so the kitchen feels faster than the yard. */
  perStage: 28,
};

export const FARMER = {
  /** How far behind the turkey, in pixels, the farmer starts. */
  startGap: 300,
  /** Gap at or below this means the farmer has grabbed the turkey. */
  catchGap: 26,
  /** Gap lost when the turkey hits an obstacle. */
  gapOnHit: 95,
  /** Gap lost when the turkey stumbles in a puddle or gravy. */
  gapOnStumble: 45,
  /** Gap regained per second of clean running. */
  recoverPerSecond: 30,
  /** Extra gap lost per second while the turkey dawdles (holding left). */
  closePerSecond: 55,
  /** Gap regained when the turkey hides in a haystack and the farmer loses the trail. */
  gapOnHide: 130,
};

export const LIVES = 3;

export const SCORE = {
  perMetre: 1,
  corn: 25,
  feather: 15,
  hideBonus: 40,
  escapeBonus: 500,
};

/** The three stages of the escape, farmyard to kitchen, with their own hazards. */
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    to: 300,
    hazards: ['fence', 'bale', 'puddle', 'haystack'],
    spawnEvery: 1.05,
  },
  {
    name: 'THE BARN',
    from: 300,
    to: 650,
    hazards: ['crate', 'pitchfork', 'bale', 'haystack', 'puddle'],
    spawnEvery: 0.92,
  },
  {
    name: 'THE KITCHEN',
    from: 650,
    to: 1000,
    hazards: ['oven', 'knife', 'pot', 'gravy', 'crate'],
    spawnEvery: 0.82,
  },
];

/** Autumn Thanksgiving palette, kept the same across farmyard, barn and kitchen. */
export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e76f51',
  sun: '#ffd166',
  cloud: '#fff3e0',
  hillFar: '#a4713b',
  hillNear: '#7d5a2e',
  ground: '#8a5a2b',
  groundTop: '#b07a3e',
  barnRed: '#a63d2f',
  barnDark: '#7e2d22',
  kitchenWall: '#e8b4b8',
  kitchenTile: '#c98a7a',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c1440e'],
  turkeyHead: '#e8dcc8',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#3b5bdb',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9a441',
  farmerBeard: '#f5f0e6',
  obstacleWood: '#6b4423',
  hay: '#e9c46a',
  oven: '#5b5f6b',
  ovenFire: ['#ff9f1c', '#ff6b35', '#ffd166'],
  knifeBlade: '#dfe3e8',
  knifeHandle: '#5b3a1e',
  corn: '#f2c94c',
  feather: '#fff1d6',
  text: '#fff8ec',
  textDark: '#3a2415',
  muted: '#f4d8b0',
  panel: 'rgba(58, 36, 21, 0.82)',
  danger: '#e63946',
  good: '#90be6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-getaway.best';
