// The screenshot scenes behind ?shot=kickoff|buildup|strike|fulltime. Each one
// stages a real moment of the simulation (the same world, rules and renderer
// the player sees) and plays it forward deterministically from a fixed seed,
// so the frame is what the game really looks like and always the same frame.

import { CENTER, PITCH, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

function emptyInput(world) { return world.emptyInput(); }

function run(world, steps, inputFor) {
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, inputFor ? inputFor(i, world.state) : emptyInput(world));
  }
}

function runUntil(world, predicate, maxSteps, inputFor) {
  for (let i = 0; i < maxSteps; i += 1) {
    world.step(STEP, inputFor ? inputFor(i, world.state) : emptyInput(world));
    if (predicate(world.state, i)) return true;
  }
  return false;
}

function place(state, index, x, y) {
  const p = state.players[index];
  p.x = x; p.y = y; p.tx = x; p.ty = y; p.vx = 0; p.vy = 0;
}

function giveBall(state, index) {
  const p = state.players[index];
  state.ball.owner = index;
  state.ball.x = p.x + 16; state.ball.y = p.y;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.z = 0;
  state.ball.lastTouchTeam = p.team; state.ball.lastTouchPlayer = index;
  if (p.team === 0) state.active = index;
}

/** Cover: kickoff shape, both teams, both goals, the ball, the scoreboard and the clock. */
function stageKickoff(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 82);
  return { screen: SCREEN_PLAY, aim: { x: CENTER.x + 120, y: CENTER.y } };
}

/** Build up play: a triangle completes, the Dew meter jumps, and two Rovers press the carrier. */
function stageBuildup(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.score = [1, 0]; s.clockMin = 23; s.charge = 34; s.chargeIdle = 0;
  // Morning Dew building through midfield (team 0 indices 0..6).
  place(s, 0, 150, 425); place(s, 1, 430, 560); place(s, 2, 380, 300);
  place(s, 3, 600, 300); place(s, 4, 560, 470); place(s, 5, 700, 375); place(s, 6, 765, 525);
  // Riverstone pressing from below the passing lane and covering (team 1 indices 7..13).
  place(s, 7, 1130, 425); place(s, 8, 950, 330); place(s, 9, 950, 520);
  place(s, 10, 665, 525); place(s, 11, 500, 545); place(s, 12, 800, 430); place(s, 13, 830, 300);
  giveBall(s, 4);
  s.touchSeq = [1, 4];
  s.phase = 'play'; s.phaseT = 0;
  let receivedAt = -1;
  runUntil(world, (st) => st.triangleFx && st.triangleFx.t > 0.3 && receivedAt >= 0, 400, (i, st) => {
    const input = emptyInput(world);
    input.aimX = 700; input.aimY = 375;
    if (i === 6) world.helpers.passTo(st.players[4], st.players[5], false);
    if (st.ball.owner === 5) {
      if (receivedAt < 0) receivedAt = i;
      input.moveX = 1; input.moveY = -0.25;
      input.aimX = PITCH.x + PITCH.w; input.aimY = 390;
    }
    return input;
  });
  return { screen: SCREEN_PLAY, aim: { x: PITCH.x + PITCH.w, y: 390 } };
}

/** The Dew Strike: a full charge lobbed shot, the keeper at full stretch. */
function stageStrike(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.half = 2; s.score = [2, 1]; s.clockMin = 71; s.charge = 100; s.chargeIdle = 0;
  // Second half: Morning Dew attack the left goal.
  place(s, 0, 1130, 425); place(s, 1, 820, 300); place(s, 2, 850, 540);
  place(s, 3, 560, 300); place(s, 4, 520, 520); place(s, 5, 340, 390); place(s, 6, 300, 520);
  place(s, 7, 118, 460); place(s, 8, 240, 300); place(s, 9, 260, 545);
  place(s, 10, 475, 505); place(s, 11, 505, 320); place(s, 12, 640, 430); place(s, 13, 700, 360);
  giveBall(s, 5);
  s.players[5].facing = Math.PI;
  s.touchSeq = [5];
  s.phase = 'play'; s.phaseT = 0;
  const gk = s.players[7];
  runUntil(world, (st) => st.ball.shotBy >= 0 && st.ball.x < 132 && gk.diveT > 0, 400, (i) => {
    const input = emptyInput(world);
    input.aimX = PITCH.x; input.aimY = 372;
    if (i < 14) input.shootHeld = true;
    else if (i === 14) input.shootReleased = true;
    return input;
  });
  return { screen: SCREEN_PLAY, aim: { x: PITCH.x, y: 372 } };
}

/** Full time: the result and the match statistics over the pitch. */
function stageFulltime(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.half = 2; s.score = [3, 1]; s.clockMin = 89.2; s.charge = 68;
  s.stats[0] = { shots: 11, onTarget: 7, passes: 84, possession: 62, triangles: 6, saves: 3 };
  s.stats[1] = { shots: 7, onTarget: 4, passes: 63, possession: 51, triangles: 0, saves: 5 };
  s.phase = 'play'; s.phaseT = 0;
  runUntil(world, (st) => st.phase === 'fulltime', 900);
  run(world, 24);
  return { screen: SCREEN_OVER, aim: null };
}

export function stageShot(name, world) {
  if (name === 'buildup') return stageBuildup(world);
  if (name === 'strike') return stageStrike(world);
  if (name === 'fulltime') return stageFulltime(world);
  return stageKickoff(world);
}
