// Team intelligence: where every player who is not holding the ball runs, how the
// computer carrier decides to dribble, pass or shoot, how two defenders press
// together, and how each goalkeeper guards the goal and dives. The world module
// owns the ball and the rules; this module only sets run targets and asks the
// world (through the helpers it is handed) to pass or shoot.

import { CENTER, PITCH, GOAL } from './config.js';

export function attackDir(state, team) {
  const first = team === 0 ? 1 : -1;
  return state.half === 1 ? first : -first;
}

export function goalX(state, team, own) {
  const dir = attackDir(state, team);
  const attackingRight = own ? dir < 0 : dir > 0;
  return attackingRight ? PITCH.x + PITCH.w : PITCH.x;
}

export function homePoint(state, p) {
  const dir = attackDir(state, p.team);
  const hx = dir > 0 ? p.home.hx : 1 - p.home.hx;
  return { x: PITCH.x + hx * PITCH.w, y: PITCH.y + p.home.hy * PITCH.h };
}

function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

function nearestOpponent(state, p) {
  let best = null; let bd = Infinity;
  for (const q of state.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bd) { bd = d; best = q; }
  }
  return { player: best, d: bd };
}

/** The two nearest outfielders of a defending team: the presser and the cover. */
function pressPair(state, team) {
  const ball = state.ball;
  const sorted = state.players
    .filter((p) => p.team === team && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  return { presser: sorted[0] ?? null, cover: sorted[1] ?? null };
}

/**
 * Set run targets (tx, ty, wantSprint) for every player except the human's active
 * player and the current carrier, whose targets come from input or carrier logic.
 */
export function assignRuns(state, dt) {
  const ball = state.ball;
  const owner = ball.owner >= 0 ? state.players[ball.owner] : null;
  const diff = state.difficulty;

  for (const p of state.players) {
    p.wantSprint = false;
    if (p.role === 'GK') { assignKeeper(state, p); continue; }
    if (owner && p === owner) continue;
    if (p.team === 0 && p.index === state.active && state.phase === 'play') continue;

    const dir = attackDir(state, p.team);
    const home = homePoint(state, p);
    // The whole block slides toward the ball so the team stays connected.
    let tx = home.x + (ball.x - CENTER.x) * 0.15;
    let ty = home.y + (ball.y - CENTER.y) * 0.10;
    const mine = owner && owner.team === p.team;
    const theirs = owner && owner.team !== p.team;

    if (mine) {
      // Push up in support and offer the carrier a triangle: the two nearest
      // teammates angle off at forty five degrees, one ahead and one behind.
      tx += dir * (p.role === 'FW' ? 88 : p.role === 'MF' ? 64 : 26);
      const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK' && q !== owner)
        .sort((a, b) => dist(a.x, a.y, owner.x, owner.y) - dist(b.x, b.y, owner.x, owner.y));
      const rank = mates.indexOf(p);
      if (rank === 0) { tx = owner.x + dir * 92; ty = owner.y - 74; }
      else if (rank === 1) { tx = owner.x + dir * 40; ty = owner.y + 86; }
      else if (p.role === 'FW') { tx = owner.x + dir * 170; ty = home.y; }
      // A receiver named by a pass in flight runs to meet the ball.
      if (ball.passTarget === p.index) { tx = ball.x + ball.vx * 0.22; ty = ball.y + ball.vy * 0.22; p.wantSprint = true; }
    } else if (theirs) {
      const pair = pressPair(state, p.team);
      const ownGoalX = goalX(state, p.team, true);
      if (p === pair.presser) {
        tx = owner.x + owner.vx * 0.18; ty = owner.y + owner.vy * 0.18;
        p.wantSprint = dist(p.x, p.y, owner.x, owner.y) > 52 && p.stamina > 12;
      } else if (p === pair.cover) {
        // Cover stands goal side of the carrier, ready if the presser is beaten.
        tx = owner.x + (ownGoalX - owner.x) * 0.16; ty = owner.y + (CENTER.y - owner.y) * 0.10;
        p.wantSprint = dist(p.x, p.y, tx, ty) > 90 && p.stamina > 20;
      } else {
        // Everyone else drops goal side and shades toward the nearest attacker.
        tx -= dir * 34;
        const mark = nearestOpponent(state, p).player;
        if (mark && mark.role !== 'GK') { tx = tx * 0.72 + (mark.x - dir * 26) * 0.28; ty = ty * 0.72 + mark.y * 0.28; }
      }
    } else {
      // Loose ball: the nearest two of each team chase it, the rest hold shape.
      const chasers = state.players.filter((q) => q.team === p.team && q.role !== 'GK')
        .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      const rank = chasers.indexOf(p);
      if (rank < 2) {
        tx = ball.x + ball.vx * 0.2; ty = ball.y + ball.vy * 0.2;
        p.wantSprint = rank === 0 && dist(p.x, p.y, ball.x, ball.y) > 70 && p.stamina > 15;
      }
      if (ball.passTarget === p.index) { tx = ball.x + ball.vx * 0.22; ty = ball.y + ball.vy * 0.22; p.wantSprint = true; }
    }

    // Corner cross in flight: the named attacker attacks the penalty spot.
    if (state.cross && state.cross.attacker === p.index) {
      tx = state.cross.x; ty = state.cross.y; p.wantSprint = true;
    }
    p.tx = Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.w - 14, tx));
    p.ty = Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.h - 14, ty));
  }

  // Computer pressers tackle when close; the human's teammates shadow but only
  // tackle rarely, so the player's own tackle stays the decisive one.
  if (owner && state.phase === 'play') {
    const pair = pressPair(state, 1 - owner.team);
    const presser = pair.presser;
    if (presser && presser.tackleCd <= 0) {
      const d = dist(presser.x, presser.y, owner.x, owner.y);
      const humanTeam = presser.team === 0;
      const reach = humanTeam ? 24 : 30 * diff.press;
      if (d < reach) {
        const chance = humanTeam ? 0.10 : diff.tackle;
        if (state.random() < chance) state.helpers.attemptTackle(presser);
        else presser.tackleCd = 0.55;
      }
    }
  }
}

function assignKeeper(state, p) {
  const ball = state.ball;
  const lineX = goalX(state, p.team, true);
  const dir = attackDir(state, p.team);
  const out = dir > 0 ? 1 : -1; // step out of the goal toward play
  const ballDist = Math.abs(ball.x - lineX);
  const stepOut = Math.max(16, Math.min(52, 64 - ballDist * 0.06));
  p.tx = lineX + out * stepOut;
  const follow = Math.max(CENTER.y - GOAL.half - 26, Math.min(CENTER.y + GOAL.half + 26, ball.y));
  p.ty = CENTER.y + (follow - CENTER.y) * 0.82;
  p.wantSprint = Math.abs(p.ty - p.y) > 70;
}

/**
 * The computer carrier (and a human team's keeper distributing): dribble into
 * space, pass when pressed or when a teammate is clearly better placed, and
 * shoot when the goal is in range. Decisions tick a few times a second.
 */
export function carrierDecision(state, p, dt) {
  const ball = state.ball;
  const dir = attackDir(state, p.team);
  const targetGoalX = goalX(state, p.team, false);
  const diff = state.difficulty;
  p.decideT -= dt;

  // Dribble: head for goal, bending away from the nearest defender.
  const near = nearestOpponent(state, p);
  let tx = targetGoalX; let ty = CENTER.y + (p.y - CENTER.y) * 0.35;
  if (near.player && near.d < 92) {
    const away = Math.atan2(p.y - near.player.y, p.x - near.player.x);
    tx = p.x + Math.cos(away) * 70 + dir * 60;
    ty = p.y + Math.sin(away) * 70;
  }
  p.tx = Math.max(PITCH.x + 16, Math.min(PITCH.x + PITCH.w - 16, tx));
  p.ty = Math.max(PITCH.y + 16, Math.min(PITCH.y + PITCH.h - 16, ty));
  p.wantSprint = near.d > 44 && p.stamina > 22;

  if (p.decideT > 0) return;
  p.decideT = 0.22;

  const distGoal = dist(p.x, p.y, targetGoalX, CENTER.y);
  const angleOk = Math.abs(p.y - CENTER.y) < 200;
  if (distGoal < 365 && angleOk && p.role !== 'GK') {
    if (distGoal < 235 || state.random() < diff.finish + 0.12) {
      const cornerY = CENTER.y + (p.y < CENTER.y ? 1 : -1) * (GOAL.half - 12) + (state.random() - 0.5) * 2 * diff.shotErr;
      state.helpers.shootAt(p, targetGoalX, cornerY, 0.45 + state.random() * 0.4);
      return;
    }
  }
  const pressured = near.d < 54;
  const best = bestPass(state, p);
  if (best && (pressured || best.score > 0.62 || distGoal > 520)) {
    state.helpers.passTo(p, best.player, best.score > 0.8);
    return;
  }
  if (pressured && best) state.helpers.passTo(p, best.player, false);
}

/** Score each teammate as a pass option: forward, open, and reachable. */
export function bestPass(state, p) {
  const dir = attackDir(state, p.team);
  let best = null;
  for (const q of state.players) {
    if (q.team !== p.team || q === p || q.role === 'GK') continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < 40 || d > 430) continue;
    const forward = ((q.x - p.x) * dir) / 300;
    const open = Math.min(1, nearestOpponent(state, q).d / 120);
    const lane = laneClear(state, p, q);
    const score = forward * 0.45 + open * 0.35 + lane * 0.2;
    if (!best || score > best.score) best = { player: q, score };
  }
  return best;
}

function laneClear(state, from, to) {
  let worst = 1;
  for (const q of state.players) {
    if (q.team === from.team) continue;
    const t = Math.max(0, Math.min(1, ((q.x - from.x) * (to.x - from.x) + (q.y - from.y) * (to.y - from.y)) / Math.max(1, (to.x - from.x) ** 2 + (to.y - from.y) ** 2)));
    const px = from.x + (to.x - from.x) * t; const py = from.y + (to.y - from.y) * t;
    const d = dist(q.x, q.y, px, py);
    worst = Math.min(worst, Math.min(1, d / 46));
  }
  return worst;
}

/** Keeper distribution: to the most open teammate, or a punt when pressed. */
export function keeperDistribute(state, p) {
  const best = bestPass(state, p);
  const near = nearestOpponent(state, p);
  if (best && near.d > 60) state.helpers.passTo(p, best.player, false);
  else {
    const dir = attackDir(state, p.team);
    state.helpers.punt(p, p.x + dir * 330, CENTER.y + (state.random() - 0.5) * 160);
  }
}
