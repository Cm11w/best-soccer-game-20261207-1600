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

/** Cover: the climax in one frame. Triangle four completes at the edge of
 * the box, the Dew meter fills, and Fajar immediately unleashes the lobbed
 * Dew Strike toward the top corner while the Riverstone keeper stretches
 * into his dive. The filled triangle, the full meter, the score and the
 * running clock all read in the same frame. */
function stageKickoff(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.score = [2, 1]; s.clockMin = 38.4; s.charge = 66; s.chargeIdle = 0;
  s.cupRound = 2; s.cupWins = 1;
  s.stats[0].triangles = 3;
  s.stats[0].possession = 34; s.stats[1].possession = 25;
  s.stats[0].shots = 4; s.stats[1].shots = 2;
  s.stats[0].onTarget = 3; s.stats[1].onTarget = 1;
  s.scorer = 'Fajar'; s.scorerMinute = 31; s.lastScorerTeam = 0;
  s.possWindow = [
    { t: s.time - 12, team: 0, dt: 5 }, { t: s.time - 8, team: 1, dt: 4 },
    { t: s.time - 5, team: 0, dt: 4 }, { t: s.time - 2, team: 1, dt: 2.5 },
    { t: s.time - 1, team: 0, dt: 1.5 },
  ];
  s.momentumShare = 0.62;
  // Morning Dew attacking the right goal (team 0 indices 0..6). The triangle
  // is Dewi (3) to Eka (4) to Fajar (5) at the edge of the box.
  place(s, 0, 84, 398); place(s, 1, 360, 545); place(s, 2, 330, 255);
  place(s, 3, 705, 268); place(s, 4, 745, 505); place(s, 5, 978, 388); place(s, 6, 1015, 525);
  // Riverstone pressing the carrier and covering the box (team 1 indices 7..13).
  place(s, 7, 1202, 398); place(s, 8, 1092, 288); place(s, 9, 1088, 518);
  place(s, 10, 838, 545); place(s, 11, 828, 248); place(s, 12, 592, 412); place(s, 13, 562, 298);
  giveBall(s, 4);
  s.touchSeq = [3, 4];
  s.phase = 'play'; s.phaseT = 0;
  const gk = s.players[7];
  let receivedAt = -1;
  runUntil(world, (st) => st.ball.shotBy >= 0 && st.ball.x > 1095 && gk.diveT > 0.03, 500, (i, st) => {
    const input = emptyInput(world);
    input.aimX = 978; input.aimY = 388;
    if (i === 6) world.helpers.passTo(st.players[4], st.players[5], false);
    if (st.ball.owner === 5) {
      if (receivedAt < 0) receivedAt = i;
      input.aimX = PITCH.x + PITCH.w; input.aimY = 352;
      const held = i - receivedAt;
      if (held < 12) input.shootHeld = true;
      else if (held === 12) input.shootReleased = true;
    }
    return input;
  });
  // Triangle four refilled the meter to full as the strike was unleashed, so
  // the cover shows the full Dew meter beside the strike it just charged.
  s.charge = 100; s.chargeIdle = 0;
  s.headline = { text: 'DEW STRIKE!', sub: 'Triangle four charges the lobbed finisher' };
  s.headlineAt = s.time;
  s.commentary = 'Fajar completes triangle four and lets fly toward the top corner.';
  return { screen: SCREEN_PLAY, aim: { x: PITCH.x + PITCH.w, y: 352 } };
}

/** Build up play: a triangle completes, the Dew meter jumps, and two Rovers press the carrier. */
function stageBuildup(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.score = [1, 0]; s.clockMin = 23.2; s.charge = 34; s.chargeIdle = 0;
  s.stats[0].possession = 21; s.stats[1].possession = 17;
  s.stats[0].shots = 2; s.stats[1].shots = 1;
  s.stats[0].onTarget = 1; s.stats[1].onTarget = 0;
  s.scorer = 'Gita'; s.scorerMinute = 17; s.lastScorerTeam = 0;
  s.possWindow = [{ t: s.time - 9, team: 0, dt: 4.5 }, { t: s.time - 4, team: 1, dt: 3.5 }, { t: s.time - 1, team: 0, dt: 2 }];
  s.momentumShare = 0.58;
  // Morning Dew building through midfield (team 0 indices 0..6).
  place(s, 0, 84, 398); place(s, 1, 400, 540); place(s, 2, 355, 262);
  place(s, 3, 585, 268); place(s, 4, 580, 520); place(s, 5, 730, 340); place(s, 6, 770, 505);
  // Riverstone pressing from below the passing lane and covering (team 1 indices 7..13).
  place(s, 7, 1202, 398); place(s, 8, 985, 300); place(s, 9, 985, 500);
  place(s, 10, 660, 505); place(s, 11, 485, 520); place(s, 12, 815, 408); place(s, 13, 850, 268);
  giveBall(s, 4);
  s.touchSeq = [1, 4];
  s.phase = 'play'; s.phaseT = 0;
  let receivedAt = -1;
  runUntil(world, (st) => st.triangleFx && st.triangleFx.t > 0.3 && receivedAt >= 0, 400, (i, st) => {
    const input = emptyInput(world);
    input.aimX = 730; input.aimY = 340;
    if (i === 6) world.helpers.passTo(st.players[4], st.players[5], false);
    if (st.ball.owner === 5) {
      if (receivedAt < 0) receivedAt = i;
      input.moveX = 1; input.moveY = -0.25;
      input.aimX = PITCH.x + PITCH.w; input.aimY = 368;
    }
    return input;
  });
  s.headline = { text: 'TRIANGLE COMPLETE', sub: 'Dew Charge jumps. Patient build up beats hopeful punts' };
  s.headlineAt = s.time;
  return { screen: SCREEN_PLAY, aim: { x: PITCH.x + PITCH.w, y: 368 } };
}

/** The Dew Strike: a full charge lobbed shot, the keeper at full stretch. */
function stageStrike(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.half = 2; s.score = [2, 1]; s.clockMin = 71.3; s.charge = 100; s.chargeIdle = 0;
  s.stats[0].triangles = 5; s.cupRound = 2; s.cupWins = 1;
  s.stats[0].possession = 61; s.stats[1].possession = 44;
  s.stats[0].shots = 6; s.stats[1].shots = 3;
  s.stats[0].onTarget = 4; s.stats[1].onTarget = 2;
  s.scorer = 'Fajar'; s.scorerMinute = 58; s.lastScorerTeam = 0;
  s.possWindow = [{ t: s.time - 10, team: 0, dt: 5.5 }, { t: s.time - 3, team: 1, dt: 3 }, { t: s.time - 1, team: 0, dt: 1.5 }];
  s.momentumShare = 0.66;
  // Second half: Morning Dew attack the left goal.
  place(s, 0, 1202, 398); place(s, 1, 845, 268); place(s, 2, 880, 520);
  place(s, 3, 555, 268); place(s, 4, 515, 498); place(s, 5, 322, 372); place(s, 6, 285, 500);
  place(s, 7, 82, 432); place(s, 8, 225, 268); place(s, 9, 248, 522);
  place(s, 10, 462, 482); place(s, 11, 500, 292); place(s, 12, 650, 408); place(s, 13, 715, 332);
  giveBall(s, 5);
  s.players[5].facing = Math.PI;
  s.touchSeq = [5];
  s.phase = 'play'; s.phaseT = 0;
  const gk = s.players[7];
  runUntil(world, (st) => st.ball.shotBy >= 0 && st.ball.x < 185 && gk.diveT > 0, 400, (i) => {
    const input = emptyInput(world);
    input.aimX = PITCH.x; input.aimY = 350;
    if (i < 14) input.shootHeld = true;
    else if (i === 14) input.shootReleased = true;
    return input;
  });
  s.headline = { text: 'DEW STRIKE!', sub: 'Full charge. Top corner. Keeper at full stretch' };
  s.headlineAt = s.time;
  s.commentary = 'Fajar lets fly. The Dew Strike bends toward the top corner.';
  return { screen: SCREEN_PLAY, aim: { x: PITCH.x, y: 350 } };
}

/** Full time: the result and the match statistics over the pitch. */
function stageFulltime(world) {
  world.reset({ formation: 0, difficulty: 1 });
  run(world, 70);
  const s = world.state;
  s.half = 2; s.score = [3, 1]; s.clockMin = 89.2; s.charge = 68;
  s.cupRound = 2; s.cupWins = 1;
  s.stats[0] = { shots: 11, onTarget: 7, passes: 84, possession: 62, triangles: 6, saves: 3 };
  s.stats[1] = { shots: 7, onTarget: 4, passes: 63, possession: 51, triangles: 0, saves: 5 };
  s.scorer = 'Fajar'; s.scorerMinute = 84; s.lastScorerTeam = 0;
  s.possWindow = [{ t: s.time - 9, team: 0, dt: 5 }, { t: s.time - 4, team: 1, dt: 3.5 }, { t: s.time - 1, team: 0, dt: 1.5 }];
  s.momentumShare = 0.6;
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
