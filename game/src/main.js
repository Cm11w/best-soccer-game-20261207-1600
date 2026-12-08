// Morning Dew FC boot and main loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints the stadium. The
// title screen runs an attract match behind the setup panel; kick off starts
// a fresh ninety minutes. Sound cues queued by the simulation are played here.
//
// ?seed=N fixes the match randomness. ?shot=kickoff|buildup|strike|fulltime
// (with &seed=N) stages that scene, paints it twice and sets window.__shotReady.

import { CENTER, PITCH, PREF_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_FORMATION, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, getButtons, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function readPrefs() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PREF_KEY) ?? '{}');
    return {
      formation: [0, 1, 2].includes(raw.formation) ? raw.formation : 0,
      difficulty: [0, 1, 2].includes(raw.difficulty) ? raw.difficulty : 1,
    };
  } catch {
    return { formation: 0, difficulty: 1 };
  }
}

function savePrefs(ui) {
  try {
    window.localStorage.setItem(PREF_KEY, JSON.stringify({ formation: ui.formation, difficulty: ui.difficulty }));
  } catch {
    // Storage can be off (private windows): choices then last this visit only.
  }
}

function announce(message) { status.textContent = message; }

/** A simple autopilot so the title screen shows a living match behind the panel. */
function attractInput(state) {
  const input = world.emptyInput();
  const ball = state.ball;
  const me = state.players[state.active];
  if (!me) return input;
  const goalX = state.half === 1 ? PITCH.x + PITCH.w : PITCH.x;
  if (ball.owner === me.index) {
    input.aimX = goalX; input.aimY = CENTER.y;
    input.moveX = Math.sign(goalX - me.x); input.moveY = Math.sign(CENTER.y - me.y) * 0.4;
    let nearest = Infinity;
    for (const q of state.players) {
      if (q.team !== 0) nearest = Math.min(nearest, Math.hypot(q.x - me.x, q.y - me.y));
    }
    if (Math.abs(goalX - me.x) < 260) {
      if (state.shotCharge < 0.55) input.shootHeld = true;
      else input.shootReleased = true;
    } else if (nearest < 52 && state.time % 1 < STEP * 2) input.pass = true;
  } else {
    input.moveX = Math.sign(ball.x - me.x); input.moveY = Math.sign(ball.y - me.y);
    input.aimX = ball.x; input.aimY = ball.y;
    if (Math.hypot(ball.x - me.x, ball.y - me.y) < 40 && state.time % 1 < STEP * 2) input.tackle = true;
  }
  return input;
}

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = { formation: world.state.formation, difficulty: world.state.difficultyIdx, hoverId: null, muted: true, aim: scene.aim };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toLogical);
  const prefs = readPrefs();
  const ui = { formation: prefs.formation, difficulty: prefs.difficulty, hoverId: null, muted: false, aim: null };
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let lastScore = '0-0';
  world.reset({ formation: ui.formation, difficulty: ui.difficulty });

  function startMatch() {
    world.reset({ formation: ui.formation, difficulty: ui.difficulty });
    accumulator = 0;
    screen = SCREEN_PLAY;
    lastScore = '0-0';
    announce('Kick off. Morning Dew FC against Riverstone Rovers. Build passing triangles to charge the Dew Strike.');
    audio.play('whistleShort');
  }

  function handleButton(id) {
    audio.play('click');
    if (id.startsWith('formation-')) {
      ui.formation = Number(id.slice('formation-'.length));
      savePrefs(ui);
      world.reset({ formation: ui.formation, difficulty: ui.difficulty });
    } else if (id.startsWith('difficulty-')) {
      ui.difficulty = Number(id.slice('difficulty-'.length));
      savePrefs(ui);
      world.reset({ formation: ui.formation, difficulty: ui.difficulty });
    } else if (id === 'kickoff' || id === 'again' || id === 'restart') startMatch();
    else if (id === 'resume') screen = SCREEN_PLAY;
    else if (id === 'title') {
      screen = SCREEN_TITLE;
      world.reset({ formation: ui.formation, difficulty: ui.difficulty });
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    const diffPick = input.takeDifficulty();
    if (actions & ACTION_MUTE) ui.muted = audio.toggleMute();
    if (screen === SCREEN_TITLE) {
      if (diffPick >= 0) { ui.difficulty = diffPick; savePrefs(ui); world.reset({ formation: ui.formation, difficulty: ui.difficulty }); }
      if (actions & ACTION_FORMATION) {
        ui.formation = (ui.formation + 1) % 3;
        savePrefs(ui);
        world.reset({ formation: ui.formation, difficulty: ui.difficulty });
      }
    }
    if (click) {
      audio.unlock();
      const buttons = getButtons(screen);
      const hit = buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
      if (hit) { handleButton(hit.id); return; }
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startMatch();
      else if (screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
  }

  function drainFx() {
    const fx = world.state.fx;
    for (const cue of fx) audio.play(cue.type, cue);
    fx.length = 0;
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, attractInput(world.state));
      if (world.state.phase === 'fulltime') world.reset({ formation: ui.formation, difficulty: ui.difficulty });
      drainFx();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    world.step(STEP, input.read());
    drainFx();
    const score = `${world.state.score[0]}-${world.state.score[1]}`;
    if (score !== lastScore) {
      lastScore = score;
      announce(`Goal. Morning Dew ${world.state.score[0]}, Riverstone ${world.state.score[1]}.`);
    }
    if (world.state.phase === 'fulltime') {
      screen = SCREEN_OVER;
      announce(`Full time. Morning Dew ${world.state.score[0]}, Riverstone ${world.state.score[1]}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const aim = input.aim();
    ui.aim = screen === SCREEN_PLAY ? aim : null;
    const buttons = getButtons(screen);
    const hover = aim ? buttons.find((b) => aim.x >= b.x && aim.x <= b.x + b.w && aim.y >= b.y && aim.y <= b.y + b.h) : null;
    ui.hoverId = hover ? hover.id : null;
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen === SCREEN_PAUSED) { accumulator = 0; break; }
    }
    renderer.draw(world.state, screen, ui);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Morning Dew FC. Choose a formation and difficulty, then kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
