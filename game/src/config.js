// Morning Dew FC: every tuning number, formation, colour and name in one place.
// The logical playfield is 1280x800; the renderer scales it to the window, so no
// rule below depends on the screen size. A match is 90 match minutes in about
// two real minutes: two halves, a clock, a scoreboard, and a full time whistle.

export const VIEW = { width: 1280, height: 800 };

/** The pitch rectangle in logical pixels. Goals sit on its left and right edges.
 * The pitch fills the frame edge to edge: slim stadium side panels carry the
 * venue names and the goal nets sit inside them, so no empty margin is left. */
export const PITCH = { x: 36, y: 126, w: 1208, h: 544 };
export const GOAL = { half: 56, depth: 26, barZ: 88 };
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Match minutes per real second: 90 minutes of football in 120 seconds of play. */
export const CLOCK_RATE = 90 / 120;

export const PLAYER_R = 15;
export const SPEEDS = {
  walk: 148,
  sprint: 218,
  dribble: 0.92,
  ballPass: 430,
  ballThrough: 478,
  ballShot: 505,
  ballShotCharge: 365,
};

export const STAMINA = { max: 100, sprintDrain: 21, tackleCost: 9, regen: 10, regenIdle: 16, tiredAt: 25 };

export const TEAMS = [
  {
    id: 0, short: 'DEW', name: 'Morning Dew FC',
    kit: '#0fb5a8', kitDark: '#0a8a80', shorts: '#ffffff', gkKit: '#ffd23f',
    names: ['Alba', 'Bima', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita'],
    numbers: [1, 4, 5, 8, 10, 9, 11],
  },
  {
    id: 1, short: 'RIV', name: 'Riverstone Rovers',
    kit: '#ff6b5e', kitDark: '#d84a3e', shorts: '#24304d', gkKit: '#2b2d5c',
    names: ['Raka', 'Sinta', 'Tono', 'Umar', 'Vina', 'Wira', 'Yoga'],
    numbers: [1, 3, 6, 7, 8, 9, 10],
  },
];

/** Homes are normalised: hx runs from the team's own goal line (0) to the far one (1). */
export const FORMATIONS = [
  {
    name: '2-2-2 Balanced',
    homes: [
      { role: 'GK', hx: 0.04, hy: 0.50 },
      { role: 'DF', hx: 0.22, hy: 0.32 }, { role: 'DF', hx: 0.22, hy: 0.68 },
      { role: 'MF', hx: 0.45, hy: 0.30 }, { role: 'MF', hx: 0.45, hy: 0.70 },
      { role: 'FW', hx: 0.68, hy: 0.38 }, { role: 'FW', hx: 0.68, hy: 0.62 },
    ],
  },
  {
    name: '3-2-1 Solid',
    homes: [
      { role: 'GK', hx: 0.04, hy: 0.50 },
      { role: 'DF', hx: 0.20, hy: 0.25 }, { role: 'DF', hx: 0.18, hy: 0.50 }, { role: 'DF', hx: 0.20, hy: 0.75 },
      { role: 'MF', hx: 0.45, hy: 0.35 }, { role: 'MF', hx: 0.45, hy: 0.65 },
      { role: 'FW', hx: 0.70, hy: 0.50 },
    ],
  },
  {
    name: '2-3-1 Wide',
    homes: [
      { role: 'GK', hx: 0.04, hy: 0.50 },
      { role: 'DF', hx: 0.22, hy: 0.35 }, { role: 'DF', hx: 0.22, hy: 0.65 },
      { role: 'MF', hx: 0.42, hy: 0.22 }, { role: 'MF', hx: 0.40, hy: 0.50 }, { role: 'MF', hx: 0.42, hy: 0.78 },
      { role: 'FW', hx: 0.70, hy: 0.50 },
    ],
  },
];

/** Each difficulty also names the Riverstone Rovers identity the HUD reads out:
 * the style line changes with the difficulty, so the opponent has a visible
 * tactical plan before a ball is kicked. */
export const DIFFICULTIES = [
  { name: 'Amateur', aiSpeed: 0.90, gkReact: 0.24, tackle: 0.42, shotErr: 46, press: 0.8, finish: 0.55, style: 'LOW BLOCK • DIRECT BALLS' },
  { name: 'Pro', aiSpeed: 1.0, gkReact: 0.15, tackle: 0.58, shotErr: 22, press: 1.0, finish: 0.80, style: 'HIGH PRESS • FAST COUNTER' },
  { name: 'Legend', aiSpeed: 1.07, gkReact: 0.09, tackle: 0.70, shotErr: 18, press: 1.18, finish: 0.86, style: 'RELENTLESS PRESS • CLINICAL COUNTER' },
];

export const PALETTE = {
  skyTop: '#a8d8ff', skyMid: '#dff2ff', skyLow: '#fff3d6', sun: '#ffd95e', sunCore: '#fff3b0',
  cloud: 'rgba(255,255,255,0.85)',
  stand: '#1d3550', standDark: '#14273c', roof: '#0f1f33',
  pitchA: '#63c174', pitchB: '#55b368', pitchEdge: '#3f9950',
  line: 'rgba(255,255,255,0.92)', lineShadow: 'rgba(20,80,40,0.25)',
  hud: 'rgba(16,32,54,0.88)', hudText: '#ffffff', hudMuted: '#bcd6f5',
  accent: '#ffd23f', dew: '#37e0ff', danger: '#ff6b5e',
  panel: 'rgba(255,253,246,0.96)', panelText: '#17324a', panelMuted: '#5a7186',
  skin: ['#f2c79b', '#d99e6a', '#a96b3f', '#7c4a2d'],
  hair: ['#2b2118', '#4a3220', '#151312', '#6b4a2f'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the last formation and difficulty choices are kept between visits (this browser only). */
export const PREF_KEY = 'morning-dew-fc.prefs';

/** Triangle Charge: three distinct teammates touching in sequence fills the Dew meter. */
export const TRIANGLE = { gain: 34, window: 7, decayAfter: 4, decay: 2.2 };
