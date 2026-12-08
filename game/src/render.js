// Morning Dew FC rendering: a bright first light stadium drawn entirely with
// canvas shapes, framed edge to edge like a broadcast. One slim HUD bar and
// one stats strip sit over two dense stands of bouncing supporters, stadium
// side panels name the venue, advertising boards name Morning Dew Park and
// the Dew Cup, and the dew sparkled striped pitch fills the frame between
// them with full markings and netted goals. Players are drawn large so kits
// and numbers read at speed, the ball grows and casts a shrinking shadow as
// it lobs, triangle pass lanes glow and fill, and the HUD carries the
// scoreboard with a running match clock and last scorer, live possession,
// shots and momentum, the Riverstone Rovers style readout, a radar minimap,
// ball carrier name tags, the Dew Charge meter, a slim headline pill that
// never covers the action, banners, and the title, pause and full time
// panels. Button rectangles live here so drawing and clicking agree.

import { CENTER, DIFFICULTIES, FONT, FORMATIONS, GOAL, PALETTE, PITCH, PLAYER_R, TEAMS, VIEW } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const CROWD_COLORS = ['#0fb5a8', '#ff6b5e', '#fff6e0', '#24304d', '#ffd23f', '#7ec8f7', '#f2a7c3'];
const CONFETTI_COLORS = ['#0fb5a8', '#ffd23f', '#ff6b5e', '#37e0ff', '#ffffff'];

export function getButtons(screen) {
  const buttons = [];
  if (screen === SCREEN_TITLE) {
    FORMATIONS.forEach((f, i) => buttons.push({ id: `formation-${i}`, x: 300 + i * 235, y: 356, w: 215, h: 44, label: f.name }));
    DIFFICULTIES.forEach((d, i) => buttons.push({ id: `difficulty-${i}`, x: 300 + i * 235, y: 448, w: 215, h: 44, label: d.name }));
    buttons.push({ id: 'kickoff', x: 490, y: 560, w: 300, h: 58, label: 'KICK OFF' });
  } else if (screen === SCREEN_PAUSED) {
    buttons.push({ id: 'resume', x: 490, y: 380, w: 300, h: 52, label: 'RESUME' });
    buttons.push({ id: 'restart', x: 490, y: 444, w: 300, h: 52, label: 'RESTART MATCH' });
    buttons.push({ id: 'title', x: 490, y: 508, w: 300, h: 52, label: 'TITLE SCREEN' });
  } else if (screen === SCREEN_OVER) {
    buttons.push({ id: 'again', x: 350, y: 600, w: 270, h: 54, label: 'PLAY AGAIN' });
    buttons.push({ id: 'title', x: 660, y: 600, w: 270, h: 54, label: 'CHANGE SETUP' });
  }
  return buttons;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = createRandom(20261207);
  const crowd = [];
  for (let i = 0; i < 2400; i += 1) {
    const top = i < 1150;
    crowd.push({
      x: 8 + rand() * (VIEW.width - 16),
      y: top ? 86 + rand() * 20 : 690 + rand() * 36,
      r: 2.2 + rand() * 1.7,
      color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      phase: rand() * Math.PI * 2,
    });
  }
  const dew = [];
  for (let i = 0; i < 240; i += 1) {
    dew.push({ x: PITCH.x + rand() * PITCH.w, y: PITCH.y + rand() * PITCH.h, phase: rand() * Math.PI * 2 });
  }
  const clouds = [];
  for (let i = 0; i < 5; i += 1) clouds.push({ x: rand() * VIEW.width, y: 88 + rand() * 10, s: 0.3 + rand() * 0.3, v: 4 + rand() * 7 });

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight ?? 700} ${size}px ${FONT}`;
    ctx.textAlign = align ?? 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawSky(state) {
    // First light base behind the stadium frame. The HUD bar, stands, side
    // panels and pitch cover almost all of it, so the frame reads as one
    // full stadium with no empty margin. A small sun and drifting clouds
    // sit in the top stand band as the morning signature.
    const g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const sx = 1236; const sy = 96;
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    for (const c of clouds) {
      const x = ((c.x + state.time * c.v) % (VIEW.width + 220)) - 110;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 46 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 30 * c.s, c.y + 3, 34 * c.s, 10 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 32 * c.s, c.y + 4, 30 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStands(state) {
    // Slim dense stands: a 28 pixel top band and a 44 pixel bottom band of
    // supporters behind the boards, plus stadium side panels that carry the
    // venue names down both touchline ends so the frame is full to its edges.
    ctx.fillStyle = PALETTE.stand;
    ctx.fillRect(0, 82, VIEW.width, 28);
    ctx.fillRect(0, 686, VIEW.width, 44);
    ctx.fillStyle = PALETTE.roof;
    ctx.fillRect(0, 82, VIEW.width, 4);
    ctx.fillRect(0, 726, VIEW.width, 4);
    ctx.fillStyle = PALETTE.standDark;
    ctx.fillRect(0, PITCH.y, PITCH.x, PITCH.h);
    ctx.fillRect(PITCH.x + PITCH.w, PITCH.y, VIEW.width - PITCH.x - PITCH.w, PITCH.h);
    ctx.save();
    ctx.fillStyle = '#ffd23f';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(18, 238); ctx.rotate(-Math.PI / 2);
    ctx.fillText('MORNING DEW PARK', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#ff9d94';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(1262, 238); ctx.rotate(Math.PI / 2);
    ctx.fillText('RIVERSTONE END', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#bcd6f5';
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(18, 566); ctx.rotate(-Math.PI / 2);
    ctx.fillText('DEW CUP', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#bcd6f5';
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(1262, 566); ctx.rotate(Math.PI / 2);
    ctx.fillText('FIRST LIGHT', 0, 0);
    ctx.restore();
    const excite = state.crowdExcite;
    for (const fan of crowd) {
      const bounce = Math.abs(Math.sin(state.time * (3 + excite * 5) + fan.phase)) * (1 + excite * 3.5);
      const wave = excite > 0.65 ? Math.max(0, Math.sin(fan.x * 0.012 - state.time * 5)) * 5 * excite : 0;
      ctx.fillStyle = fan.color;
      ctx.beginPath(); ctx.arc(fan.x, fan.y - bounce - wave, fan.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  const BOARDS_TOP = [
    ['MORNING DEW PARK', '#17324a'], ['DEW CUP', '#0a8a80'], ['FIRST LIGHT TEA', '#c96f4a'],
    ['MAKE.FUN', '#24304d'], ['RIVERSTONE', '#d84a3e'], ['DEW STRIKE', '#0a8a80'], ['MORNING DEW PARK', '#17324a'],
  ];
  const BOARDS_BOTTOM = [
    ['DEW CUP FINAL', '#0a8a80'], ['SUNRISE BAKERY', '#c96f4a'], ['MORNING DEW FC', '#17324a'],
    ['FIRST LIGHT TEA', '#24304d'], ['DEW STRIKE', '#0a8a80'], ['MAKE.FUN', '#d84a3e'], ['DEW CUP', '#17324a'],
  ];

  function drawBoards() {
    const rows = [
      { boards: BOARDS_TOP, y: 110, h: 16 },
      { boards: BOARDS_BOTTOM, y: 670, h: 16 },
    ];
    for (const row of rows) {
      const w = VIEW.width / row.boards.length;
      row.boards.forEach((board, i) => {
        ctx.fillStyle = board[1];
        ctx.fillRect(i * w, row.y, w, row.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
        ctx.strokeRect(i * w + 0.5, row.y + 0.5, w - 1, row.h - 1);
        text(board[0], i * w + w / 2, row.y + row.h / 2 + 0.5, 11, '#ffffff', 'center', 800);
      });
    }
  }

  function drawPitch(state) {
    const stripes = 14;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 ? PALETTE.pitchB : PALETTE.pitchA;
      ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
    }
    // Dew sparkles twinkling in the first light.
    ctx.fillStyle = '#ffffff';
    for (const d of dew) {
      const a = 0.12 + 0.3 * Math.abs(Math.sin(state.time * 1.6 + d.phase));
      ctx.globalAlpha = a;
      ctx.fillRect(d.x, d.y, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
    // Markings.
    ctx.strokeStyle = PALETTE.lineShadow; ctx.lineWidth = 4;
    strokeMarkings(2);
    ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 3;
    strokeMarkings(0);
    drawGoal(PITCH.x, -1);
    drawGoal(PITCH.x + PITCH.w, 1);
    // Corner flags fluttering.
    for (const [fx, fy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y], [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 16); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      const wave = Math.sin(state.time * 6 + fx) * 2;
      ctx.beginPath(); ctx.moveTo(fx, fy - 16); ctx.lineTo(fx + 11, fy - 12 + wave); ctx.lineTo(fx, fy - 8); ctx.closePath(); ctx.fill();
    }
  }

  function strokeMarkings(off) {
    const { x, y, w, h } = PITCH;
    ctx.strokeRect(x, y + off, w, h);
    ctx.beginPath(); ctx.moveTo(CENTER.x, y + off); ctx.lineTo(CENTER.x, y + h + off); ctx.stroke();
    ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y + off, 82, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y + off, 4, 0, Math.PI * 2); ctx.stroke();
    for (const side of [0, 1]) {
      const gx = side ? x + w : x;
      const dir = side ? -1 : 1;
      ctx.strokeRect(side ? gx - 150 : gx, CENTER.y - 160 + off, 150, 320);
      ctx.strokeRect(side ? gx - 56 : gx, CENTER.y - 88 + off, 56, 176);
      ctx.beginPath(); ctx.arc(gx + dir * 104, CENTER.y + off, 3.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(gx + dir * 104, CENTER.y + off, 62, side ? Math.PI * 0.72 : -Math.PI * 0.28, side ? Math.PI * 1.28 : Math.PI * 0.28); ctx.stroke();
    }
    for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, Math.PI * 1.5]]) {
      ctx.beginPath(); ctx.arc(cx, cy + off, 12, a0, a0 + Math.PI / 2); ctx.stroke();
    }
  }

  function drawGoal(lineX, outward) {
    const top = CENTER.y - GOAL.half; const bottom = CENTER.y + GOAL.half;
    const backX = lineX + outward * GOAL.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(Math.min(lineX, backX), top, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const nx = lineX + outward * (GOAL.depth / 4) * i;
      ctx.beginPath(); ctx.moveTo(nx, top); ctx.lineTo(nx, bottom); ctx.stroke();
    }
    for (let i = 0; i <= 6; i += 1) {
      const ny = top + (GOAL.half * 2 / 6) * i;
      ctx.beginPath(); ctx.moveTo(lineX, ny); ctx.lineTo(backX, ny); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lineX, top); ctx.lineTo(lineX, bottom); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lineX, top, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(lineX, bottom, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawLanes(state, ui) {
    const ball = state.ball;
    if (state.triangleFx) {
      const fx = state.triangleFx;
      const alpha = Math.max(0, 1 - fx.t / 1.4);
      ctx.save();
      ctx.beginPath();
      fx.pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.closePath();
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = PALETTE.dew; ctx.fill();
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = PALETTE.dew; ctx.lineWidth = 4.5;
      ctx.shadowColor = PALETTE.dew; ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const cx = (fx.pts[0].x + fx.pts[1].x + fx.pts[2].x) / 3 - 52;
      const cy = (fx.pts[0].y + fx.pts[1].y + fx.pts[2].y) / 3 - 30;
      const label = `TRIANGLE ${state.stats[0].triangles}  +34 DEW`;
      ctx.font = `800 15px ${FONT}`;
      const w = ctx.measureText(label).width + 22;
      rr(cx - w / 2, cy - 15, w, 30, 9);
      ctx.fillStyle = 'rgba(10,40,60,0.88)'; ctx.fill();
      ctx.strokeStyle = PALETTE.dew; ctx.lineWidth = 1.6; ctx.stroke();
      text(label, cx, cy + 1, 15, '#ffffff', 'center', 800);
      ctx.restore();
    }
    if (ball.owner < 0 || state.phase !== 'play') return;
    const carrier = state.players[ball.owner];
    if (carrier.team !== 0) return;
    const mates = state.players.filter((p) => p.team === 0 && p !== carrier && p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y))
      .slice(0, 2);
    for (const mate of mates) {
      const completes = state.touchSeq.length === 2 && !state.touchSeq.includes(mate.index);
      ctx.save();
      ctx.strokeStyle = completes ? PALETTE.dew : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = completes ? 3 : 2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -state.time * 30;
      if (completes) { ctx.shadowColor = PALETTE.dew; ctx.shadowBlur = 10; }
      ctx.beginPath(); ctx.moveTo(carrier.x, carrier.y); ctx.lineTo(mate.x, mate.y); ctx.stroke();
      ctx.restore();
    }
    // Aim guide from the ball toward the mouse. The ring turns red inside the
    // goal mouth, so a finishing aim reads at a glance while charging a shot.
    if (ui && ui.aim) {
      const goalLineX = state.half === 1 ? PITCH.x + PITCH.w : PITCH.x;
      const onTarget = Math.abs(ui.aim.x - goalLineX) < 60 && Math.abs(ui.aim.y - CENTER.y) < GOAL.half;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
      ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ui.aim.x, ui.aim.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = onTarget ? PALETTE.danger : PALETTE.accent;
      ctx.lineWidth = onTarget ? 3 : 2;
      ctx.beginPath(); ctx.arc(ui.aim.x, ui.aim.y, onTarget ? 9 : 7, 0, Math.PI * 2); ctx.stroke();
      if (onTarget) {
        ctx.beginPath(); ctx.arc(ui.aim.x, ui.aim.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.danger; ctx.fill();
      }
      ctx.restore();
    }
  }

  // Players render at one and a half times token size: about sixty pixels
  // tall on the logical frame, so kits, numbers and the diving keeper read
  // clearly in every screenshot and at full match speed.
  const PLAYER_SCALE = 1.55;

  function drawPlayer(state, p) {
    const team = TEAMS[p.team];
    const bounce = p.celebrate > 0 ? Math.abs(Math.sin(state.time * 9 + p.index)) * 9 : 0;
    const y = p.y - bounce;
    ctx.fillStyle = 'rgba(15,60,30,0.32)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, 23, 8, 0, 0, Math.PI * 2); ctx.fill();
    const diving = p.diveT > 0.08;
    if (diving) {
      // Full stretch dive: body elongated toward the ball side, gloves
      // reaching for the corner, legs trailing behind. The reach flips with
      // the goal being defended and tilts with the dive direction.
      const reach = p.x > CENTER.x ? -1 : 1;
      const up = p.diveToY < p.diveFromY ? -1 : 1;
      ctx.save();
      ctx.translate(p.x, y);
      ctx.scale(PLAYER_SCALE * reach, PLAYER_SCALE);
      ctx.strokeStyle = PALETTE.skin[p.index % 4]; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(16, up * 4); ctx.lineTo(38, up * 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, up * 8); ctx.lineTo(36, up * 20); ctx.stroke();
      ctx.fillStyle = '#17324a';
      ctx.fillRect(36, up * 12 - 1.5, 7, 3.4);
      ctx.fillRect(34, up * 20 - 1.5, 7, 3.4);
      ctx.strokeStyle = team.gkKit; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(20, up * 6); ctx.lineTo(-16, up * -8); ctx.stroke();
      ctx.strokeStyle = PALETTE.skin[p.index % 4]; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-12, up * -6); ctx.lineTo(-30, up * -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, up * -3); ctx.lineTo(-28, up * -8); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-32, up * -17, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-30, up * -8, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.skin[p.index % 4];
      ctx.beginPath(); ctx.arc(-20, up * -10, 6.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.hair[p.index % 4];
      ctx.beginPath(); ctx.arc(-21, up * -12, 5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.restore();
      return;
    }
    // Humanoid kit figure: running legs, shorts, shirt with a big number,
    // arms and a head, drawn well above token size so kits read at speed.
    const speed = Math.hypot(p.vx ?? 0, p.vy ?? 0);
    const run = speed > 25 ? Math.sin(state.time * 13 + p.index * 1.7) : 0;
    const flip = Math.cos(p.facing) < 0 ? -1 : 1;
    const skin = PALETTE.skin[p.index % 4];
    const hair = PALETTE.hair[p.index % 4];
    const shirt = p.role === 'GK' ? team.gkKit : team.kit;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(PLAYER_SCALE, PLAYER_SCALE);
    // Legs and boots.
    ctx.strokeStyle = skin; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3.5, 8); ctx.lineTo(-3.5 + run * 5 * flip, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3.5, 8); ctx.lineTo(3.5 - run * 5 * flip, 16); ctx.stroke();
    ctx.fillStyle = '#17324a';
    ctx.fillRect(-6.5 + run * 5 * flip, 15.4, 6.5, 3);
    ctx.fillRect(1.5 - run * 5 * flip, 15.4, 6.5, 3);
    // Shorts.
    ctx.fillStyle = team.shorts;
    rr(-8.5, 3.5, 17, 7.5, 2.5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();
    // Arms swinging opposite the legs.
    ctx.strokeStyle = skin; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-11.5 - run * 2.5, 2.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(11.5 + run * 2.5, 2.5); ctx.stroke();
    // Shirt torso with chest band.
    ctx.fillStyle = shirt;
    rr(-9.5, -12, 19, 16.5, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = p.team === 0 ? '#ffffff' : team.shorts;
    ctx.fillRect(-9.5, -5.5, 19, 3.4);
    // Head and hair.
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(flip * 1.2, -17.5, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(flip * 0.4, -19.6, 5.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-5.2 + flip * 0.4, -20.4, 10.4, 3.2);
    ctx.restore();
    text(String(p.number), p.x, y + 2.5, 17, '#ffffff', 'center', 900);
    if (p.kickAnimT > 0) {
      ctx.strokeStyle = '#17324a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, y + 15);
      ctx.lineTo(p.x + Math.cos(p.facing) * 29, y + 15 + Math.sin(p.facing) * 22);
      ctx.stroke();
    }
    if (p.lungeT > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, y, PLAYER_R + 18, p.facing - 0.7, p.facing + 0.7); ctx.stroke();
    }
  }

  function drawActive(state) {
    const me = state.players[state.active];
    if (!me) return;
    const pulse = 27 + Math.sin(state.time * 6) * 2.5;
    ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(me.x, me.y, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.moveTo(me.x, me.y - 40); ctx.lineTo(me.x - 9, me.y - 52); ctx.lineTo(me.x + 9, me.y - 52);
    ctx.closePath(); ctx.fill();
    // Stamina bar above the controlled player.
    ctx.fillStyle = 'rgba(10,25,40,0.55)';
    ctx.fillRect(me.x - 25, me.y - 38, 50, 6);
    ctx.fillStyle = me.stamina > 25 ? '#7ee787' : '#ffb020';
    ctx.fillRect(me.x - 24, me.y - 37, 48 * (me.stamina / 100), 4);
    if (state.charging) {
      const c = state.shotCharge;
      ctx.fillStyle = 'rgba(10,25,40,0.6)';
      ctx.fillRect(me.x - 38, me.y - 68, 76, 10);
      ctx.fillStyle = c < 0.6 ? '#7ee787' : c < 0.9 ? '#ffd23f' : '#ff6b5e';
      ctx.fillRect(me.x - 37, me.y - 67, 74 * c, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(me.x - 37 + 74 * 0.9, me.y - 68, 2, 10);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const shadowScale = Math.max(0.35, 1 - ball.z / 260);
    ctx.fillStyle = `rgba(15,60,30,${0.34 * shadowScale})`;
    ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 8, 12 * shadowScale + 4, 5 * shadowScale + 2, 0, 0, Math.PI * 2); ctx.fill();
    if (ball.trail.length > 2 && Math.hypot(ball.vx, ball.vy) > 240) {
      ctx.save();
      ctx.strokeStyle = ball.dewStrike ? PALETTE.dew : 'rgba(255,255,255,0.55)';
      ctx.lineWidth = ball.dewStrike ? 4 : 2.5;
      if (ball.dewStrike) { ctx.shadowColor = PALETTE.dew; ctx.shadowBlur = 14; }
      ctx.beginPath();
      ball.trail.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y - pt.z * 0.55); else ctx.lineTo(pt.x, pt.y - pt.z * 0.55); });
      ctx.stroke();
      ctx.restore();
    }
    const r = 15 + ball.z * 0.034;
    const by = ball.y - ball.z * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, by, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#17324a';
    for (let i = 0; i < 5; i += 1) {
      const a = ball.spin + (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(ball.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(ball.x, by, r * 0.26, 0, Math.PI * 2); ctx.fill();
    if (ball.dewStrike) {
      ctx.strokeStyle = PALETTE.dew; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ball.x, by, r + 4 + Math.sin(state.time * 14) * 1.5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawConfetti(state) {
    for (const c of state.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y - c.z * 0.5);
      ctx.rotate(c.rot);
      ctx.fillStyle = CONFETTI_COLORS[c.hue];
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
  }

  function clockText(state) {
    const total = Math.max(0, Math.floor(state.clockMin * 60));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function possShare(state) {
    const total = state.stats[0].possession + state.stats[1].possession;
    return total > 0.01 ? state.stats[0].possession / total : 0.5;
  }

  function drawHud(state, ui) {
    const full = state.charge >= 100;
    const poss = possShare(state);
    const mom = state.momentumShare ?? 0.5;
    const me = state.players[state.active];
    // One slim broadcast bar across the top: Dew Charge left, scoreboard
    // centre, active player card right. The Riverstone Rovers style readout
    // rides on the card second line and changes with the difficulty, so the
    // opponent identity is readable without a new panel stack.
    ctx.fillStyle = '#102038';
    ctx.fillRect(0, 0, VIEW.width, 54);
    rr(10, 6, 300, 42, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    text('DEW CHARGE', 22, 17, 11.5, PALETTE.hudMuted, 'left', 800);
    text(full ? 'DEW STRIKE READY' : `${Math.round(state.charge)}%`, 298, 17, 11.5, full ? PALETTE.dew : PALETTE.hudMuted, 'right', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(22, 27, 276, 10);
    ctx.fillStyle = full ? (Math.sin(state.time * 10) > 0 ? PALETTE.dew : '#ffffff') : PALETTE.dew;
    ctx.fillRect(22, 27, 276 * (state.charge / 100), 10);
    rr(330, 4, 620, 46, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.fillStyle = TEAMS[0].kit; ctx.beginPath(); ctx.arc(372, 20, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TEAMS[1].kit; ctx.beginPath(); ctx.arc(908, 20, 9, 0, Math.PI * 2); ctx.fill();
    text(`${TEAMS[0].short}  ${state.score[0]} – ${state.score[1]}  ${TEAMS[1].short}`, 640, 20, 25, PALETTE.hudText, 'center', 800);
    const scorerLine = state.scorer && state.scorerMinute >= 0 ? `  •  Last goal: ${state.scorer} ${state.scorerMinute}'` : '';
    text(`${clockText(state)}  •  ${state.half === 1 ? '1ST HALF' : '2ND HALF'}${scorerLine}`, 640, 40, 12.5, '#ffe9a8', 'center', 700);
    rr(970, 6, 300, 42, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    text(me ? `${me.name}  #${me.number}  •  ${me.role}` : '', 982, 17, 13.5, PALETTE.hudText, 'left', 800);
    text('STAMINA', 1120, 17, 9.5, PALETTE.hudMuted, 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(1172, 13, 86, 8);
    if (me) {
      ctx.fillStyle = me.stamina > 25 ? '#7ee787' : '#ffb020';
      ctx.fillRect(1172, 13, 86 * (me.stamina / 100), 8);
    }
    text(`RIV: ${state.difficulty.style}`, 982, 37, 11, '#ff9d94', 'left', 800);
    text(ui && ui.muted ? 'MUTED' : '', 1258, 37, 9.5, PALETTE.hudMuted, 'right', 700);
    // One stats strip under the bar: possession, shots, momentum and the
    // mechanic chips in a single 28 pixel row, so the pitch keeps its height.
    ctx.fillStyle = 'rgba(16,32,54,0.94)';
    ctx.fillRect(0, 54, VIEW.width, 28);
    text(`POSS ${Math.round(poss * 100)}%–${Math.round((1 - poss) * 100)}%`, 14, 68, 12, PALETTE.hudText, 'left', 800);
    ctx.fillStyle = TEAMS[0].kit;
    ctx.fillRect(118, 65, 120 * poss, 7);
    ctx.fillStyle = TEAMS[1].kit;
    ctx.fillRect(118 + 120 * poss, 65, 120 * (1 - poss), 7);
    text(`SHOTS ${state.stats[0].shots}–${state.stats[1].shots}  ON TGT ${state.stats[0].onTarget}–${state.stats[1].onTarget}`, 254, 68, 12, PALETTE.hudText, 'left', 800);
    text(`MOMENTUM ${Math.round(mom * 100)}%`, 500, 68, 12, PALETTE.hudText, 'left', 800);
    ctx.fillStyle = TEAMS[0].kit;
    ctx.fillRect(612, 65, 150 * mom, 7);
    ctx.fillStyle = TEAMS[1].kit;
    ctx.fillRect(612 + 150 * mom, 65, 150 * (1 - mom), 7);
    const chips = [
      `TRIANGLES ${state.stats[0].triangles}`,
      state.cupDone ? 'DEW CUP CHAMPIONS' : `DEW CUP R${state.cupRound}/3`,
      `${state.difficulty.name} • ${FORMATIONS[state.formation].name}`,
    ];
    let chipX = 1266;
    for (let i = chips.length - 1; i >= 0; i -= 1) {
      ctx.font = `800 11.5px ${FONT}`;
      const w = ctx.measureText(chips[i]).width + 18;
      chipX -= w;
      rr(chipX, 59, w, 18, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();
      text(chips[i], chipX + w / 2, 68.5, 11.5, '#ffffff', 'center', 800);
      chipX -= 8;
    }
    // Live commentary ticker above the control hints.
    if (state.commentary) {
      ctx.fillStyle = 'rgba(10,24,42,0.88)';
      ctx.fillRect(0, 730, VIEW.width, 28);
      text(state.commentary, 640, 744, 15, '#ffe9a8', 'center', 700);
    }
    // Bottom control hints.
    ctx.fillStyle = 'rgba(16,32,54,0.92)';
    ctx.fillRect(0, 758, VIEW.width, 42);
    text('WASD move • Mouse aim • Click pass • Right click through ball • Hold Space shoot • Shift sprint • Q switch • P pause • M sound', 640, 779, 14, '#eaf3ff', 'center', 600);
  }

  function drawCarrierTag(state) {
    const ball = state.ball;
    if (!ball || ball.owner < 0 || state.phase !== 'play') return;
    const carrier = state.players[ball.owner];
    if (!carrier) return;
    const label = `${carrier.number} ${carrier.name}`;
    ctx.font = `800 13px ${FONT}`;
    const w = ctx.measureText(label).width + 18;
    const y = carrier.index === state.active ? carrier.y - 86 : carrier.y - 66;
    rr(carrier.x - w / 2, y - 11, w, 22, 7);
    ctx.fillStyle = 'rgba(10,24,42,0.88)'; ctx.fill();
    ctx.strokeStyle = carrier.team === 0 ? PALETTE.dew : PALETTE.danger; ctx.lineWidth = 1.5; ctx.stroke();
    text(label, carrier.x, y + 0.5, 13, '#ffffff', 'center', 800);
  }

  function drawMinimap(state) {
    const mx = 1096; const my = 558; const mw = 172; const mh = 104;
    rr(mx, my, mw, mh, 10);
    ctx.fillStyle = 'rgba(10,24,42,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    const px = mx + 8; const py = my + 16; const pw = mw - 16; const ph = mh - 24;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);
    ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 11, 0, Math.PI * 2); ctx.stroke();
    text('RADAR', mx + 10, my + 8, 9.5, PALETTE.hudMuted, 'left', 800);
    for (const p of state.players) {
      const dx = px + ((p.x - PITCH.x) / PITCH.w) * pw;
      const dy = py + ((p.y - PITCH.y) / PITCH.h) * ph;
      ctx.fillStyle = p.team === 0 ? PALETTE.dew : PALETTE.danger;
      ctx.beginPath(); ctx.arc(dx, dy, p.index === state.active ? 3.4 : 2.6, 0, Math.PI * 2); ctx.fill();
      if (p.index === state.active) {
        ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(dx, dy, 5.2, 0, Math.PI * 2); ctx.stroke();
      }
    }
    const bx = px + ((state.ball.x - PITCH.x) / PITCH.w) * pw;
    const by = py + ((state.ball.y - PITCH.y) / PITCH.h) * ph;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, 2.8, 0, Math.PI * 2); ctx.fill();
  }

  function drawBanner(state) {
    const b = state.banner;
    if (!b) return;
    const pop = Math.min(1, b.t * 5);
    const scale = 0.85 + pop * 0.15;
    ctx.save();
    ctx.translate(CENTER.x, CENTER.y);
    ctx.scale(scale, scale);
    const big = b.kind === 'goal';
    rr(-230, big ? -56 : -40, 460, big ? 112 : 80, 16);
    ctx.fillStyle = big ? 'rgba(255,210,63,0.96)' : 'rgba(16,32,54,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    text(b.text, 0, big ? -18 : -12, big ? 48 : 30, big ? '#17324a' : '#ffffff', 'center', 900);
    if (b.sub) text(b.sub, 0, big ? 24 : 18, big ? 17 : 15, big ? '#4a3a10' : PALETTE.hudMuted, 'center', 700);
    ctx.restore();
  }

  function drawHeadline(state) {
    // Slim headline pill hugging the top edge of the pitch: the mechanic is
    // named in one 44 pixel strip that never covers the play below it.
    const h = state.headline;
    if (!h || state.time - state.headlineAt > 3.2) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 0.88 + (state.time - state.headlineAt) * 5);
    ctx.translate(CENTER.x, PITCH.y + 26);
    rr(-330, -22, 660, 44, 12);
    ctx.fillStyle = 'rgba(10,32,52,0.94)'; ctx.fill();
    ctx.strokeStyle = PALETTE.dew; ctx.lineWidth = 2; ctx.stroke();
    text(h.text, 0, h.sub ? -8 : 0, 19, '#ffffff', 'center', 900);
    if (h.sub) text(h.sub, 0, 11, 12, PALETTE.dew, 'center', 700);
    ctx.restore();
  }

  function drawButton(btn, selected, hover) {
    rr(btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = selected ? '#0fb5a8' : hover ? '#ffe9a8' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = selected ? '#0a8a80' : '#c9d6e2'; ctx.lineWidth = 2; ctx.stroke();
    text(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, btn.id === 'kickoff' ? 24 : 17, selected ? '#ffffff' : '#17324a', 'center', 800);
  }

  function drawTitle(state, ui) {
    ctx.fillStyle = 'rgba(10,30,55,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    rr(240, 120, 800, 520, 24);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    text('MORNING DEW FC', 640, 172, 52, PALETTE.panelText, 'center', 900);
    text('BUILD TRIANGLES. UNLEASH THE DEW STRIKE.', 640, 206, 21, PALETTE.panelText, 'center', 900);
    text('Three teammates in sequence fill the Dew meter. Win 3 Dew Cup rounds to lift the cup.', 640, 232, 16, PALETTE.panelMuted, 'center', 600);
    text('7v7 • pressing AI • diving keepers • stamina • throw ins and corners • 90 minutes in about two', 640, 256, 14, PALETTE.panelMuted, 'center', 600);
    text('Live possession, momentum and radar • Rovers style readout • named commentary • stadium boards', 640, 278, 14, PALETTE.panelMuted, 'center', 600);
    text('FORMATION  (F)', 640, 332, 15, PALETTE.panelText, 'center', 800);
    text('DIFFICULTY  (1 2 3)', 640, 424, 15, PALETTE.panelText, 'center', 800);
    const buttons = getButtons(SCREEN_TITLE);
    for (const btn of buttons) {
      const selected = (btn.id === `formation-${ui.formation}`) || (btn.id === `difficulty-${ui.difficulty}`);
      drawButton(btn, selected, ui.hoverId === btn.id);
    }
    text('WASD or arrows move • Mouse aims • Click passes • Right click plays a through ball', 640, 516, 15, PALETTE.panelText, 'center', 600);
    text('Hold Space to charge a lobbed shot • Shift sprints • Q switches player • P pauses', 640, 540, 15, PALETTE.panelText, 'center', 600);
    text('7v7 • Two halves • Ninety minutes in about two • Press Enter to kick off', 640, 650 - 26, 14, PALETTE.panelMuted, 'center', 600);
  }

  function drawPaused(state, ui) {
    ctx.fillStyle = 'rgba(10,30,55,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    rr(390, 250, 500, 340, 22);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    text('PAUSED', 640, 300, 40, PALETTE.panelText, 'center', 900);
    text(`${TEAMS[0].name} ${state.score[0]} – ${state.score[1]} ${TEAMS[1].name} • ${clockText(state)}`, 640, 338, 17, PALETTE.panelMuted, 'center', 700);
    for (const btn of getButtons(SCREEN_PAUSED)) drawButton(btn, false, ui.hoverId === btn.id);
  }

  function drawOver(state, ui) {
    ctx.fillStyle = 'rgba(10,30,55,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    rr(290, 130, 700, 540, 24);
    ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    text('FULL TIME', 640, 182, 44, PALETTE.panelText, 'center', 900);
    text(`${TEAMS[0].short}  ${state.score[0]} – ${state.score[1]}  ${TEAMS[1].short}`, 640, 232, 40, PALETTE.panelText, 'center', 900);
    const line = state.score[0] > state.score[1] ? `${TEAMS[0].name} win the morning.` : state.score[1] > state.score[0] ? `${TEAMS[1].name} take the points.` : 'Honours even at full time.';
    text(line, 640, 268, 18, PALETTE.panelMuted, 'center', 700);
    const cupLine = state.cupDone ? 'DEW CUP CHAMPIONS — 3 rounds won' : state.score[0] > state.score[1] ? `Dew Cup: round ${state.cupRound} of 3 next` : `Dew Cup: round ${state.cupRound} of 3 — win the rematch to advance`;
    text(cupLine, 640, 288, 15, PALETTE.panelText, 'center', 800);
    const totalPoss = Math.max(0.01, state.stats[0].possession + state.stats[1].possession);
    const rows = [
      ['Shots', state.stats[0].shots, state.stats[1].shots],
      ['On target', state.stats[0].onTarget, state.stats[1].onTarget],
      ['Passes', state.stats[0].passes, state.stats[1].passes],
      ['Possession', `${Math.round((state.stats[0].possession / totalPoss) * 100)}%`, `${Math.round((state.stats[1].possession / totalPoss) * 100)}%`],
      ['Triangles built', state.stats[0].triangles, state.stats[1].triangles],
      ['Saves', state.stats[0].saves, state.stats[1].saves],
    ];
    text(TEAMS[0].short, 470, 306, 16, TEAMS[0].kitDark, 'center', 800);
    text(TEAMS[1].short, 810, 306, 16, TEAMS[1].kitDark, 'center', 800);
    rows.forEach((row, i) => {
      const y = 336 + i * 36;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(23,50,74,0.05)'; ctx.fillRect(340, y - 16, 600, 32); }
      text(String(row[1]), 470, y, 19, PALETTE.panelText, 'center', 800);
      text(row[0], 640, y, 16, PALETTE.panelMuted, 'center', 700);
      text(String(row[2]), 810, y, 19, PALETTE.panelText, 'center', 800);
    });
    for (const btn of getButtons(SCREEN_OVER)) drawButton(btn, false, ui.hoverId === btn.id);
  }

  function draw(state, screen, ui) {
    drawSky(state);
    drawStands(state);
    drawPitch(state);
    drawBoards();
    drawLanes(state, ui);
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) drawPlayer(state, p);
    drawBall(state);
    drawConfetti(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) { drawActive(state); drawCarrierTag(state); drawMinimap(state); }
    drawHud(state, ui);
    if (screen === SCREEN_PLAY) { drawHeadline(state); drawBanner(state); }
    if (screen === SCREEN_TITLE) drawTitle(state, ui);
    else if (screen === SCREEN_PAUSED) drawPaused(state, ui);
    else if (screen === SCREEN_OVER) drawOver(state, ui);
  }

  return { draw };
}
