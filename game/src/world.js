// The match simulation: players, ball physics with height, passing, through
// balls, charged lobbed shots, tackles, pressing support, goalkeeper dives,
// throw ins, corners, goal kicks, the Triangle Charge meter, the ninety minute
// clock over two halves, and full time. Pure logic with no DOM access, so Node
// tests can play whole matches through it. Input arrives as one plain object
// per step; sound and celebration cues leave through state.fx for the shell.

import { CENTER, CLOCK_RATE, DIFFICULTIES, FORMATIONS, GOAL, PITCH, PLAYER_R, SPEEDS, STAMINA, TEAMS, TRIANGLE } from './config.js';
import { assignRuns, attackDir, carrierDecision, goalX, homePoint, keeperDistribute } from './ai.js';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const EVENT_HALFTIME = 4;

const GRAVITY = 980;
const POST_R = 5;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

export function createWorld(random) {
  const state = {
    random,
    phase: 'kickoff', phaseT: 0, half: 1, clockMin: 0, time: 0,
    score: [0, 0], kickoffTeam: 0, active: 9, shotCharge: 0, charging: false,
    players: [], ball: null, formation: 0, difficulty: DIFFICULTIES[1], difficultyIdx: 1,
    charge: 0, chargeIdle: 0, touchSeq: [], triangleFx: null,
    stats: [freshStats(), freshStats()],
    restart: null, cross: null, banner: null, fx: [], confetti: [],
    crowdExcite: 0, scorer: '', scorerMinute: -1, lastScorerTeam: -1, celebrateT: 0,
    possWindow: [], momentumShare: 0.5,
    commentary: 'First light at Morning Dew Park. Build triangles to charge the Dew Strike.',
    cupRound: 1, cupWins: 0, cupDone: false, headline: null, headlineAt: -99,
    helpers: null, input: emptyInput(),
  };

  function freshStats() { return { shots: 0, onTarget: 0, passes: 0, possession: 0, triangles: 0, saves: 0 }; }
  function emptyInput() {
    return { moveX: 0, moveY: 0, aimX: CENTER.x, aimY: CENTER.y, pass: false, through: false, shootHeld: false, shootReleased: false, sprint: false, switchPlayer: false, tackle: false };
  }

  function makePlayers() {
    state.players = [];
    for (let team = 0; team < 2; team += 1) {
      const homes = FORMATIONS[state.formation].homes;
      homes.forEach((home, i) => {
        const homePt = homePoint(state, { team, home });
        state.players.push({
          index: state.players.length, team, role: home.role, home,
          name: TEAMS[team].names[i], number: TEAMS[team].numbers[i],
          x: homePt.x, y: homePt.y, vx: 0, vy: 0, tx: homePt.x, ty: homePt.y,
          facing: team === 0 ? 0 : Math.PI, stamina: STAMINA.max, wantSprint: false,
          tackleCd: 0, lungeT: 0, decideT: random() * 0.2, holdT: 0,
          diveT: 0, diveFromY: 0, diveToY: 0, diveReactT: 0, kickAnimT: 0, celebrate: 0,
        });
      });
    }
  }

  function resetBall() {
    state.ball = {
      x: CENTER.x, y: CENTER.y, z: 0, vx: 0, vy: 0, vz: 0,
      owner: -1, lastTouchTeam: -1, lastTouchPlayer: -1, passTarget: -1, passer: -1,
      pickupCd: 0, shotBy: -1, shotTeam: -1, dewStrike: false, spin: 0, trail: [],
    };
  }

  function placeKickoff(team) {
    for (const p of state.players) {
      const hp = homePoint(state, p);
      p.x = hp.x; p.y = hp.y; p.vx = 0; p.vy = 0; p.tx = hp.x; p.ty = hp.y; p.diveT = 0; p.lungeT = 0;
    }
    resetBall();
    const fw = state.players.find((p) => p.team === team && p.role === 'FW');
    fw.x = CENTER.x - attackDir(state, team) * 14; fw.y = CENTER.y;
    fw.tx = fw.x; fw.ty = fw.y; fw.facing = attackDir(state, team) > 0 ? 0 : Math.PI;
    state.ball.owner = fw.index; state.ball.lastTouchTeam = team; state.ball.lastTouchPlayer = fw.index;
    state.ball.x = fw.x + attackDir(state, team) * 16; state.ball.y = fw.y;
    if (team === 0) state.active = fw.index;
    else state.active = nearestOfTeam(0, state.ball.x, state.ball.y, true).index;
    state.kickoffTeam = team;
    state.phase = 'kickoff'; state.phaseT = 0;
    state.touchSeq = team === 0 ? [fw.index] : [];
    state.restart = null; state.cross = null;
    const head = state.half === 1 && state.clockMin === 0 ? 'KICK OFF' : state.half === 2 && state.clockMin === 45 ? 'SECOND HALF' : 'PLAY ON';
    setBanner(head, `${TEAMS[team].name} to restart`, 1.1, 'info');
  }

  function setBanner(text, sub, dur, kind) {
    state.banner = { text, sub: sub ?? '', t: 0, dur, kind: kind ?? 'info' };
  }

  function fx(type, extra) { state.fx.push({ type, ...(extra ?? {}) }); }

  function nearestOfTeam(team, x, y, outfieldOnly) {
    let best = null; let bd = Infinity;
    for (const p of state.players) {
      if (p.team !== team || (outfieldOnly && p.role === 'GK')) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  // ---- ball actions -------------------------------------------------------

  function touchBall(p) {
    const ball = state.ball;
    ball.owner = p.index; ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
    ball.passTarget = -1; ball.shotBy = -1; ball.dewStrike = false;
    ball.lastTouchTeam = p.team; ball.lastTouchPlayer = p.index;
    if (p.role === 'GK') p.holdT = 0.75;
    if (p.team === 0) {
      if (p.role !== 'GK') state.active = p.index;
      else state.active = nearestOfTeam(0, ball.x, ball.y, true).index;
      registerTouch(p);
    } else {
      state.touchSeq = [];
      state.active = nearestOfTeam(0, ball.x, ball.y, true).index;
    }
  }

  function registerTouch(p) {
    const seq = state.touchSeq;
    if (seq[seq.length - 1] !== p.index) seq.push(p.index);
    while (seq.length > 3) seq.shift();
    const distinct = new Set(seq).size;
    if (seq.length === 3 && distinct === 3) {
      const pts = seq.map((i) => ({ x: state.players[i].x, y: state.players[i].y }));
      state.triangleFx = { pts, t: 0 };
      state.charge = clamp(state.charge + TRIANGLE.gain, 0, 100);
      state.chargeIdle = 0;
      state.stats[0].triangles += 1;
      state.commentary = `${p.name} completes triangle ${state.stats[0].triangles}. Dew Charge ${Math.round(state.charge)} percent.`;
      if (state.charge >= 100) {
        state.headline = { text: 'DEW STRIKE READY', sub: 'Hold Space and let it fly' };
        state.headlineAt = state.time;
      }
      fx('chime');
      state.touchSeq = [p.index];
    }
  }

  function passTo(p, target, through) {
    const ball = state.ball;
    if (ball.owner !== p.index) return;
    const speed = through ? SPEEDS.ballThrough : SPEEDS.ballPass;
    const d = dist(p.x, p.y, target.x, target.y);
    const lead = through ? 0.85 : 0.55;
    const dir = attackDir(state, p.team);
    const tx = target.x + target.vx * (d / speed) * lead + (through ? dir * 46 : 0);
    const ty = target.y + target.vy * (d / speed) * lead;
    launchBall(p, tx, ty, speed, 0);
    ball.passTarget = target.index;
    state.stats[p.team].passes += 1;
    fx('pass');
  }

  function passTowardAim(p, aimX, aimY, through) {
    const ball = state.ball;
    if (ball.owner !== p.index) return;
    const aimAng = Math.atan2(aimY - p.y, aimX - p.x);
    let best = null; let bestScore = Infinity;
    for (const q of state.players) {
      if (q.team !== p.team || q === p || q.role === 'GK') continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < 34) continue;
      const ang = Math.abs(angleDiff(Math.atan2(q.y - p.y, q.x - p.x), aimAng));
      const score = ang * 260 + d * 0.22;
      if (ang < 0.95 && score < bestScore) { bestScore = score; best = q; }
    }
    if (best) { passTo(p, best, through); return; }
    const speed = through ? SPEEDS.ballThrough : SPEEDS.ballPass;
    launchBall(p, p.x + Math.cos(aimAng) * 210, p.y + Math.sin(aimAng) * 210, speed, 0);
    ball.passTarget = -1;
    state.stats[p.team].passes += 1;
    fx('pass');
  }

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function launchBall(p, tx, ty, speed, vz) {
    const ball = state.ball;
    const d = Math.max(1, dist(ball.x, ball.y, tx, ty));
    ball.vx = ((tx - ball.x) / d) * speed;
    ball.vy = ((ty - ball.y) / d) * speed;
    ball.vz = vz; ball.z = Math.max(ball.z, vz > 0 ? 2 : 0);
    ball.owner = -1; ball.passer = p.index; ball.pickupCd = 0.14;
    ball.lastTouchTeam = p.team; ball.lastTouchPlayer = p.index;
    p.kickAnimT = 0.22;
    p.facing = Math.atan2(ty - p.y, tx - p.x);
  }

  function shootAt(p, tx, ty, charge) {
    const ball = state.ball;
    if (ball.owner !== p.index) return;
    const dew = p.team === 0 && state.charge >= 100;
    if (dew) { state.charge = 0; state.chargeIdle = 0; }
    const spread = charge > 0.92 ? (random() - 0.5) * 30 : (random() - 0.5) * 8;
    const speed = SPEEDS.ballShot + SPEEDS.ballShotCharge * charge + (dew ? 150 : 0);
    const vz = 120 + 300 * charge + (dew ? 130 : 0);
    launchBall(p, tx, ty + spread, speed, vz);
    ball.shotBy = p.index; ball.shotTeam = p.team; ball.dewStrike = dew; ball.passTarget = -1;
    state.stats[p.team].shots += 1;
    const crossY = predictCrossY(ball, tx);
    if (Math.abs(crossY - CENTER.y) < GOAL.half + 14) state.stats[p.team].onTarget += 1;
    // The defending keeper starts reading the shot after a reaction delay.
    const gk = state.players.find((q) => q.team !== p.team && q.role === 'GK');
    if (gk) gk.diveReactT = state.difficulty.gkReact * (dew ? 1.25 : 1);
    fx('kick', { dew });
    state.crowdExcite = Math.min(1, state.crowdExcite + 0.35);
  }

  function predictCrossY(ball, lineX) {
    if (Math.abs(ball.vx) < 1) return ball.y;
    const t = (lineX - ball.x) / ball.vx;
    return ball.y + ball.vy * Math.max(0, t);
  }

  function punt(p, tx, ty) {
    const ball = state.ball;
    if (ball.owner !== p.index) return;
    launchBall(p, tx, ty, 520, 330);
    ball.passTarget = -1;
    fx('kick');
  }

  function attemptTackle(p) {
    const ball = state.ball;
    if (state.phase !== 'play' || p.tackleCd > 0) return;
    p.tackleCd = 0.85; p.lungeT = 0.24;
    p.stamina = clamp(p.stamina - STAMINA.tackleCost, 0, STAMINA.max);
    p.facing = Math.atan2(ball.y - p.y, ball.x - p.x);
    if (ball.owner < 0) return;
    const carrier = state.players[ball.owner];
    if (carrier.team === p.team) return;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d > 34) return;
    let chance = 0.62;
    if (carrier.stamina < STAMINA.tiredAt) chance += 0.14;
    if (p.team === 1) chance = state.difficulty.tackle + 0.08;
    if (random() < chance) {
      touchBall(p);
      fx('tackle');
      state.crowdExcite = Math.min(1, state.crowdExcite + 0.2);
    } else {
      fx('whiff');
    }
  }

  state.helpers = { passTo, shootAt, punt, attemptTackle };

  // ---- movement -----------------------------------------------------------

  function movePlayer(p, dt) {
    const diff = state.difficulty;
    let maxSpeed = SPEEDS.walk;
    if (p.wantSprint && p.stamina > 4) {
      maxSpeed = SPEEDS.sprint;
      p.stamina = clamp(p.stamina - STAMINA.sprintDrain * dt, 0, STAMINA.max);
    } else {
      const regen = Math.hypot(p.vx, p.vy) < 30 ? STAMINA.regenIdle : STAMINA.regen;
      p.stamina = clamp(p.stamina + regen * dt, 0, STAMINA.max);
    }
    if (p.stamina < STAMINA.tiredAt) maxSpeed *= 0.78;
    if (p.team === 1) maxSpeed *= diff.aiSpeed;
    if (state.ball.owner === p.index) maxSpeed *= SPEEDS.dribble;
    if (p.lungeT > 0) maxSpeed *= 1.35;

    const dx = p.tx - p.x; const dy = p.ty - p.y;
    const d = Math.hypot(dx, dy);
    const arrive = clamp(d / 26, 0, 1);
    const wantVx = d > 2 ? (dx / d) * maxSpeed * arrive : 0;
    const wantVy = d > 2 ? (dy / d) * maxSpeed * arrive : 0;
    const blend = clamp(dt * 7, 0, 1);
    p.vx += (wantVx - p.vx) * blend;
    p.vy += (wantVy - p.vy) * blend;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = clamp(p.x, PITCH.x - 6, PITCH.x + PITCH.w + 6);
    p.y = clamp(p.y, PITCH.y - 6, PITCH.y + PITCH.h + 6);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 14) p.facing = Math.atan2(p.vy, p.vx);
    else if (state.ball.owner !== p.index) p.facing = Math.atan2(state.ball.y - p.y, state.ball.x - p.x);
  }

  function separate() {
    const ps = state.players;
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i]; const b = ps[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER_R * 2 - 3;
        if (d > 0.01 && d < min) {
          const push = ((min - d) / d) * 0.5;
          a.x -= dx * push; a.y -= dy * push;
          b.x += dx * push; b.y += dy * push;
        }
      }
    }
  }

  // ---- ball physics --------------------------------------------------------

  function updateBall(dt) {
    const ball = state.ball;
    if (ball.owner >= 0) {
      const owner = state.players[ball.owner];
      const ahead = PLAYER_R + 5;
      ball.x = owner.x + Math.cos(owner.facing) * ahead;
      ball.y = owner.y + Math.sin(owner.facing) * ahead;
      ball.z = 0; ball.vx = owner.vx; ball.vy = owner.vy;
      ball.spin += Math.hypot(owner.vx, owner.vy) * dt * 0.05;
      return;
    }
    ball.pickupCd = Math.max(0, ball.pickupCd - dt);
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;
    if (ball.z > 0 || ball.vz > 0) {
      ball.vz -= GRAVITY * dt;
      ball.z += ball.vz * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        if (ball.vz < -120) { ball.vz = -ball.vz * 0.42; fx('bounce'); }
        else ball.vz = 0;
      }
      const drag = Math.exp(-0.18 * dt);
      ball.vx *= drag; ball.vy *= drag;
    } else {
      const fr = Math.exp(-1.05 * dt);
      ball.vx *= fr; ball.vy *= fr;
      if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
    }
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();

    checkPosts();
    if (checkGoalOrOut()) return;
    checkKeeperSave(dt);
    if (state.ball.owner < 0) checkPickup();
  }

  function checkPosts() {
    const ball = state.ball;
    for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
      for (const gy of [CENTER.y - GOAL.half, CENTER.y + GOAL.half]) {
        const d = dist(ball.x, ball.y, gx, gy);
        if (d < POST_R + 7 && ball.z < GOAL.barZ + 10) {
          const nx = (ball.x - gx) / Math.max(0.01, d); const ny = (ball.y - gy) / Math.max(0.01, d);
          ball.x = gx + nx * (POST_R + 7); ball.y = gy + ny * (POST_R + 7);
          const dot = ball.vx * nx + ball.vy * ny;
          ball.vx = (ball.vx - 2 * dot * nx) * 0.62;
          ball.vy = (ball.vy - 2 * dot * ny) * 0.62;
          ball.shotBy = -1;
          fx('post');
          state.crowdExcite = Math.min(1, state.crowdExcite + 0.4);
        }
      }
    }
  }

  function checkGoalOrOut() {
    const ball = state.ball;
    const inMouth = Math.abs(ball.y - CENTER.y) < GOAL.half - 2;
    if (ball.x < PITCH.x - 2 || ball.x > PITCH.x + PITCH.w + 2) {
      const rightSide = ball.x > CENTER.x;
      const scoringTeam = rightSide ? (attackDir(state, 0) > 0 ? 0 : 1) : (attackDir(state, 0) > 0 ? 1 : 0);
      if (inMouth && ball.z < GOAL.barZ) { onGoal(scoringTeam); return true; }
      // Over the bar or wide: corner if the defending team touched last.
      const defendingTeam = 1 - scoringTeam;
      if (ball.lastTouchTeam === defendingTeam) startRestart('corner', scoringTeam, rightSide ? PITCH.x + PITCH.w - 8 : PITCH.x + 8, ball.y < CENTER.y ? PITCH.y + 8 : PITCH.y + PITCH.h - 8);
      else startRestart('goalkick', defendingTeam, goalX(state, defendingTeam, true) + attackDir(state, defendingTeam) * 46, CENTER.y);
      return true;
    }
    if (ball.y < PITCH.y - 2 || ball.y > PITCH.y + PITCH.h + 2) {
      const team = ball.lastTouchTeam >= 0 ? 1 - ball.lastTouchTeam : 0;
      startRestart('throwin', team, clamp(ball.x, PITCH.x + 10, PITCH.x + PITCH.w - 10), ball.y < CENTER.y ? PITCH.y + 6 : PITCH.y + PITCH.h - 6);
      return true;
    }
    return false;
  }

  function checkKeeperSave(dt) {
    const ball = state.ball;
    if (ball.owner >= 0) return;
    for (const gk of state.players) {
      if (gk.role !== 'GK') continue;
      if (gk.diveReactT > 0) { gk.diveReactT -= dt; continue; }
      const lineX = goalX(state, gk.team, true);
      const towardGoal = Math.sign(ball.vx) === Math.sign(lineX - ball.x) && Math.abs(ball.vx) > 160;
      if (ball.shotBy >= 0 && towardGoal && Math.abs(ball.x - lineX) < 150) {
        const crossY = predictCrossY(ball, lineX);
        if (Math.abs(crossY - CENTER.y) < GOAL.half + 30 && gk.diveT <= 0) {
          gk.diveT = 0.55; gk.diveFromY = gk.y;
          const travel = ball.dewStrike ? 56 : 70;
          gk.diveToY = clamp(crossY, gk.y - travel, gk.y + travel);
        }
      }
      if (gk.diveT > 0 && ball.shotBy >= 0 && (gk.saveCd ?? 0) <= 0) {
        const reach = ball.dewStrike ? 34 : 44;
        const d = dist(ball.x, ball.y, gk.x, gk.y);
        if (d < reach && ball.z < GOAL.barZ + 16) {
          gk.saveCd = 0.7;
          // Parry: punch the ball wide and away from goal.
          const out = attackDir(state, gk.team);
          ball.vx = out * (180 + random() * 120);
          ball.vy = (ball.y < CENTER.y ? -1 : 1) * (140 + random() * 160);
          ball.vz = 150; ball.z = Math.max(ball.z, 8);
          ball.shotBy = -1; ball.dewStrike = false; ball.pickupCd = 0.3;
          ball.lastTouchTeam = gk.team; ball.lastTouchPlayer = gk.index;
          state.stats[gk.team].saves += 1;
          state.commentary = `${gk.name} stretches and parries it away. What a save.`;
          fx('save');
          state.crowdExcite = Math.min(1, state.crowdExcite + 0.45);
          return;
        }
      }
    }
  }

  function checkPickup() {
    const ball = state.ball;
    if (ball.pickupCd > 0) return;
    const speed = Math.hypot(ball.vx, ball.vy);
    let best = null; let bd = Infinity;
    for (const p of state.players) {
      if (p.index === ball.passer && ball.passTarget >= 0) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      let radius = PLAYER_R + 6;
      if (p.role === 'GK') radius = 24;
      if (p.index === ball.passTarget) radius = 22;
      if (d < radius && d < bd) {
        const maxSpeed = p.role === 'GK' ? 560 : p.index === ball.passTarget ? 520 : 430;
        if (speed <= maxSpeed && ball.z < 46) { best = p; bd = d; }
        else if (p.index === ball.passTarget && ball.z >= 46 && ball.z < 80 && d < 16) { best = p; bd = d; }
      }
    }
    if (best) {
      // A shot at pace can be blocked or deflected by a defender in the way.
      if (ball.shotBy >= 0 && best.team !== ball.shotTeam && best.role !== 'GK' && random() < 0.22) {
        ball.vx *= -0.3; ball.vy = (random() - 0.5) * 260; ball.vz = 120; ball.z = 6;
        ball.shotBy = -1; ball.pickupCd = 0.2;
        ball.lastTouchTeam = best.team; ball.lastTouchPlayer = best.index;
        fx('block');
        return;
      }
      touchBall(best);
      if (state.cross && best.index === state.cross.attacker && ball.z > 18) headBall(best);
      state.cross = null;
    }
  }

  function headBall(p) {
    const gx = goalX(state, p.team, false);
    const ty = CENTER.y + (p.y < CENTER.y ? 1 : -1) * (GOAL.half - 14);
    shootAt(p, gx, ty, 0.35);
  }

  // ---- match flow -----------------------------------------------------------

  function onGoal(team) {
    const ball = state.ball;
    state.score[team] += 1;
    const scorerIdx = ball.shotBy >= 0 ? ball.shotBy : ball.lastTouchPlayer;
    state.scorer = scorerIdx >= 0 ? state.players[scorerIdx].name : '';
    state.scorerMinute = Math.floor(state.clockMin);
    state.lastScorerTeam = team;
    state.phase = 'goal'; state.phaseT = 0; state.celebrateT = 0;
    state.crowdExcite = 1;
    for (const p of state.players) p.celebrate = p.team === team ? 2.4 : 0;
    burstConfetti(team);
    setBanner('GOAL!', `${TEAMS[team].name} score${state.scorer ? ` — ${state.scorer}` : ''}`, 2.6, 'goal');
    state.commentary = `GOAL. ${TEAMS[team].name} ${state.score[0]} to ${state.score[1]}${state.scorer ? `, ${state.scorer} finishes` : ''}.`;
    fx('cheer'); fx('whistle');
    state.events |= EVENT_GOAL;
  }

  function burstConfetti(team) {
    const gx = goalX(state, team, false);
    for (let i = 0; i < 90; i += 1) {
      state.confetti.push({
        x: gx + (random() - 0.5) * 120, y: CENTER.y + (random() - 0.5) * 160,
        vx: (random() - 0.5) * 220, vy: -120 - random() * 220, z: 0, vz: 160 + random() * 200,
        rot: random() * Math.PI, hue: Math.floor(random() * 5), t: 0,
      });
    }
  }

  function startRestart(kind, team, x, y) {
    const ball = state.ball;
    ball.owner = -1; ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
    ball.x = x; ball.y = y; ball.passTarget = -1; ball.shotBy = -1; ball.dewStrike = false; ball.trail = [];
    let taker;
    if (kind === 'goalkick') taker = state.players.find((p) => p.team === team && p.role === 'GK');
    else if (kind === 'corner') taker = nearestOfTeam(team, x, y, true);
    else taker = nearestOfTeam(team, x, y, true);
    state.restart = { kind, team, x, y, taker: taker.index, t: 0 };
    state.phase = 'restart'; state.phaseT = 0;
    const label = kind === 'throwin' ? 'Throw-in' : kind === 'corner' ? 'Corner kick' : 'Goal kick';
    setBanner(label, TEAMS[team].name, 1.0, 'info');
    fx('whistleShort');
  }

  function takeRestart() {
    const r = state.restart;
    const taker = state.players[r.taker];
    const ball = state.ball;
    ball.owner = taker.index; ball.lastTouchTeam = r.team; ball.lastTouchPlayer = taker.index;
    if (r.kind === 'throwin') {
      const mate = nearestMate(taker);
      if (mate) passTo(taker, mate, false);
    } else if (r.kind === 'goalkick') {
      taker.holdT = 0.4;
    } else if (r.kind === 'corner') {
      const gx = goalX(state, r.team, false);
      const spotX = gx - attackDir(state, r.team) * 118;
      const attacker = state.players.filter((p) => p.team === r.team && p.role === 'FW')
        .sort((a, b) => dist(a.x, a.y, spotX, CENTER.y) - dist(b.x, b.y, spotX, CENTER.y))[0];
      state.cross = { attacker: attacker.index, x: spotX, y: CENTER.y };
      launchBall(taker, spotX, CENTER.y, 400, 300);
      ball.passTarget = attacker.index;
      fx('kick');
    }
    state.restart = null;
    state.phase = 'play'; state.phaseT = 0;
  }

  function nearestMate(p) {
    let best = null; let bd = Infinity;
    for (const q of state.players) {
      if (q.team !== p.team || q === p || q.role === 'GK') continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  function updateClock(dt) {
    state.clockMin += dt * CLOCK_RATE;
    if (state.half === 1 && state.clockMin >= 45) {
      state.clockMin = 45;
      state.half = 2;
      state.phase = 'halftime'; state.phaseT = 0;
      setBanner('HALF TIME', `${TEAMS[0].name} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].name}. Teams change ends.`, 3.2, 'info');
      fx('whistle');
      state.events |= EVENT_HALFTIME;
      return;
    }
    if (state.half === 2 && state.clockMin >= 90) {
      state.clockMin = 90;
      state.phase = 'fulltime'; state.phaseT = 0;
      setBanner('FULL TIME', finalLine(), 99, 'goal');
      fx('whistle'); fx('whistle'); fx('whistle');
      if (state.score[0] > state.score[1]) {
        burstConfetti(0);
        state.cupWins += 1;
        if (state.cupRound >= 3) state.cupDone = true;
        else state.cupRound += 1;
        state.commentary = state.cupDone ? 'Dew Cup champions. Three rounds won.' : `Dew Cup round won. Round ${state.cupRound} of 3 next.`;
      } else {
        state.commentary = 'Dew Cup run ends here. Win the rematch to restart the run.';
      }
      state.events |= EVENT_FULLTIME;
    }
  }

  function finalLine() {
    if (state.score[0] > state.score[1]) return `${TEAMS[0].name} win the morning.`;
    if (state.score[1] > state.score[0]) return `${TEAMS[1].name} take the points.`;
    return 'Honours even at full time.';
  }

  // ---- human input ------------------------------------------------------------

  function applyInput(dt) {
    const input = state.input;
    const ball = state.ball;
    const me = state.players[state.active];
    if (!me || state.phase !== 'play') return;

    const mag = Math.hypot(input.moveX, input.moveY);
    if (mag > 0.01) {
      me.tx = me.x + (input.moveX / mag) * 400;
      me.ty = me.y + (input.moveY / mag) * 400;
      me.wantSprint = input.sprint;
    } else {
      me.tx = me.x; me.ty = me.y; me.wantSprint = false;
    }
    me.tx = clamp(me.tx, PITCH.x + 10, PITCH.x + PITCH.w - 10);
    me.ty = clamp(me.ty, PITCH.y + 10, PITCH.y + PITCH.h - 10);

    if (input.switchPlayer) {
      const sorted = state.players.filter((p) => p.team === 0 && p.role !== 'GK' && p.index !== state.active)
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      if (sorted[0]) state.active = sorted[0].index;
    }

    if (ball.owner === me.index) {
      me.facing = Math.atan2(input.aimY - me.y, input.aimX - me.x);
      if (input.pass) passTowardAim(me, input.aimX, input.aimY, false);
      else if (input.through) passTowardAim(me, input.aimX, input.aimY, true);
      if (input.shootHeld) {
        state.charging = true;
        state.shotCharge = clamp(state.shotCharge + dt * 1.5, 0, 1);
      }
      if (input.shootReleased && state.charging) {
        const gx = goalX(state, 0, false);
        const aimY = clamp(input.aimY, CENTER.y - GOAL.half - 26, CENTER.y + GOAL.half + 26);
        const tx = Math.abs(input.aimX - gx) < 240 ? gx : input.aimX;
        shootAt(me, tx, aimY, Math.max(0.18, state.shotCharge));
        state.charging = false; state.shotCharge = 0;
      }
    } else {
      state.charging = false; state.shotCharge = 0;
      if (input.tackle || input.pass) attemptTackle(me);
      if (input.shootReleased) attemptTackle(me);
    }
  }

  // ---- main step ---------------------------------------------------------------

  function step(dt, input) {
    state.events = 0;
    state.input = input ?? emptyInput();
    state.time += dt;
    state.phaseT += dt;
    state.crowdExcite = Math.max(0.12, state.crowdExcite - dt * 0.22);
    if (state.banner) { state.banner.t += dt; if (state.banner.t > state.banner.dur) state.banner = null; }
    if (state.triangleFx) { state.triangleFx.t += dt; if (state.triangleFx.t > 1.4) state.triangleFx = null; }
    updateConfetti(dt);
    for (const p of state.players) {
      p.saveCd = Math.max(0, (p.saveCd ?? 0) - dt);
      p.tackleCd = Math.max(0, p.tackleCd - dt);
      p.lungeT = Math.max(0, p.lungeT - dt);
      p.kickAnimT = Math.max(0, p.kickAnimT - dt);
      p.celebrate = Math.max(0, p.celebrate - dt);
      if (p.diveT > 0) {
        p.diveT -= dt;
        const k = clamp(1 - p.diveT / 0.55, 0, 1);
        p.y = p.diveFromY + (p.diveToY - p.diveFromY) * Math.min(1, k * 1.6);
        p.ty = p.y;
      }
    }
    state.chargeIdle += dt;
    if (state.chargeIdle > TRIANGLE.decayAfter) state.charge = clamp(state.charge - TRIANGLE.decay * dt, 0, 100);

    if (state.phase === 'kickoff') {
      for (const p of state.players) { p.tx = p.x; p.ty = p.y; p.wantSprint = false; }
      for (const p of state.players) movePlayer(p, dt);
      separate(); updateBall(dt);
      if (state.phaseT > 1.05) {
        state.phase = 'play'; state.phaseT = 0;
        const owner = state.players[state.ball.owner];
        if (owner && owner.team === 1) {
          const mate = nearestMate(owner);
          if (mate) passTo(owner, mate, false);
        }
        fx('whistleShort');
      }
      return state.events;
    }

    if (state.phase === 'goal') {
      state.celebrateT += dt;
      for (const p of state.players) {
        const hp = homePoint(state, p);
        p.tx = p.team === state.lastScorerTeam ? p.x : hp.x;
        p.ty = p.team === state.lastScorerTeam ? p.y : hp.y;
        p.wantSprint = false;
      }
      for (const p of state.players) movePlayer(p, dt);
      separate();
      if (state.phaseT > 2.7) placeKickoff(1 - state.lastScorerTeam);
      return state.events;
    }

    if (state.phase === 'halftime') {
      if (state.phaseT > 3.0) placeKickoff(1);
      return state.events;
    }

    if (state.phase === 'fulltime') {
      assignRuns(state, dt);
      for (const p of state.players) movePlayer(p, dt);
      separate();
      return state.events;
    }

    if (state.phase === 'restart') {
      const r = state.restart;
      r.t += dt;
      const taker = state.players[r.taker];
      for (const p of state.players) {
        const hp = homePoint(state, p);
        p.tx = hp.x; p.ty = hp.y; p.wantSprint = false;
      }
      taker.tx = r.x; taker.ty = r.y; taker.wantSprint = true;
      for (const p of state.players) movePlayer(p, dt);
      separate();
      state.ball.x = r.x; state.ball.y = r.y;
      updateClock(dt);
      if (r.t > 0.95 && dist(taker.x, taker.y, r.x, r.y) < 26) takeRestart();
      else if (r.t > 2.2) takeRestart();
      return state.events;
    }

    // play
    updateClock(dt);
    if (state.phase !== 'play') return state.events;
    applyInput(dt);
    const owner = state.ball.owner >= 0 ? state.players[state.ball.owner] : null;
    if (owner) {
      state.stats[owner.team].possession += dt;
      // Momentum is a display stat: possession share over the last twenty
      // real seconds. It never feeds back into any simulation rule.
      state.possWindow.push({ t: state.time, team: owner.team, dt });
      while (state.possWindow.length && state.time - state.possWindow[0].t > 20) state.possWindow.shift();
      let m0 = 0; let m1 = 0;
      for (const w of state.possWindow) { if (w.team === 0) m0 += w.dt; else m1 += w.dt; }
      state.momentumShare = m0 + m1 > 0.01 ? m0 / (m0 + m1) : 0.5;
      if (owner.role === 'GK') {
        owner.holdT -= dt;
        if (owner.team === 0 && state.input.pass) {
          passTowardAim(owner, state.input.aimX, state.input.aimY, false);
        } else if (owner.holdT <= 0) keeperDistribute(state, owner);
      } else if (owner.team === 1) {
        carrierDecision(state, owner, dt);
      }
    }
    assignRuns(state, dt);
    if (owner && owner.team === 1 && owner.role !== 'GK') carrierDecision(state, owner, 0);
    for (const p of state.players) movePlayer(p, dt);
    separate();
    updateBall(dt);
    return state.events;
  }

  function updateConfetti(dt) {
    for (const c of state.confetti) {
      c.t += dt;
      c.vz -= 420 * dt; c.z = Math.max(0, c.z + c.vz * dt);
      c.x += c.vx * dt; c.y += c.vy * dt + 26 * dt;
      c.vx *= Math.exp(-1.4 * dt); c.vy *= Math.exp(-1.4 * dt);
      c.rot += dt * 6;
    }
    state.confetti = state.confetti.filter((c) => c.t < 3.4);
  }

  // ---- lifecycle -----------------------------------------------------------------

  function reset(options) {
    const opts = options ?? {};
    state.formation = opts.formation ?? state.formation;
    state.difficultyIdx = opts.difficulty ?? state.difficultyIdx;
    state.difficulty = DIFFICULTIES[state.difficultyIdx];
    state.half = 1; state.clockMin = 0; state.time = 0;
    state.score = [0, 0]; state.charge = 0; state.chargeIdle = 0; state.touchSeq = [];
    state.stats = [freshStats(), freshStats()];
    state.possWindow = []; state.momentumShare = 0.5;
    state.scorer = ''; state.scorerMinute = -1; state.lastScorerTeam = -1;
    state.confetti = []; state.fx = []; state.triangleFx = null; state.crowdExcite = 0.2;
    state.shotCharge = 0; state.charging = false;
    if (opts.cupReset) { state.cupRound = 1; state.cupWins = 0; state.cupDone = false; }
    state.headline = null; state.headlineAt = -99;
    state.commentary = `Dew Cup round ${state.cupRound} of 3. Build triangles to charge the Dew Strike.`;
    makePlayers();
    placeKickoff(0);
  }

  makePlayers();
  resetBall();
  placeKickoff(0);

  return { state, step, reset, emptyInput, helpers: state.helpers, placeKickoff };
}
