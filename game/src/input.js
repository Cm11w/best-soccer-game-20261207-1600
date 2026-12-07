// Keyboard and mouse input for Morning Dew FC. Movement keys steer the active
// player, the mouse aims passes and shots, and one shot presses (pass, through
// ball, switch, tackle, confirm, pause) are queued so a press between frames is
// never lost. Holding Space or L charges a shot; releasing it shoots.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_FORMATION = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const SHOOT = new Set(['Space', 'KeyL']);

export function createInput(canvas, toLogical) {
  const held = { up: false, down: false, left: false, right: false, sprint: false, shoot: false };
  let actions = 0;
  let passQueued = false;
  let throughQueued = false;
  let switchQueued = false;
  let shootReleasedQueued = false;
  let difficultyPick = -1;
  let aimX = 640; let aimY = 400;
  let hasAim = false;
  let clickPoint = null;

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (UP.has(code)) held.up = true;
    else if (DOWN.has(code)) held.down = true;
    else if (LEFT.has(code)) held.left = true;
    else if (RIGHT.has(code)) held.right = true;
    else if (SPRINT.has(code)) held.sprint = true;
    else if (SHOOT.has(code)) { held.shoot = true; if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (code === 'KeyJ') { if (!event.repeat) passQueued = true; }
    else if (code === 'KeyK') { if (!event.repeat) throughQueued = true; }
    else if (code === 'KeyQ' || code === 'KeyE' || code === 'Tab') { if (!event.repeat) switchQueued = true; }
    else if (code === 'Enter') { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (code === 'KeyP' || code === 'Escape') { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (code === 'KeyM') { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (code === 'KeyF') { if (!event.repeat) actions |= ACTION_FORMATION; }
    else if (code === 'Digit1') difficultyPick = 0;
    else if (code === 'Digit2') difficultyPick = 1;
    else if (code === 'Digit3') difficultyPick = 2;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const code = event.code;
    if (UP.has(code)) held.up = false;
    else if (DOWN.has(code)) held.down = false;
    else if (LEFT.has(code)) held.left = false;
    else if (RIGHT.has(code)) held.right = false;
    else if (SPRINT.has(code)) held.sprint = false;
    else if (SHOOT.has(code)) { held.shoot = false; shootReleasedQueued = true; }
  });
  window.addEventListener('blur', () => {
    held.up = held.down = held.left = held.right = held.sprint = held.shoot = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const pt = toLogical(event);
    aimX = pt.x; aimY = pt.y; hasAim = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pt = toLogical(event);
    aimX = pt.x; aimY = pt.y; hasAim = true;
    clickPoint = { x: pt.x, y: pt.y, button: event.button };
    if (event.button === 0) passQueued = true;
    else if (event.button === 2) throughQueued = true;
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** The world input for one step; queued presses are consumed exactly once. */
    read() {
      const input = {
        moveX: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        moveY: (held.down ? 1 : 0) - (held.up ? 1 : 0),
        aimX, aimY,
        pass: passQueued, through: throughQueued,
        shootHeld: held.shoot, shootReleased: shootReleasedQueued,
        sprint: held.sprint, switchPlayer: switchQueued,
        tackle: passQueued,
      };
      passQueued = false; throughQueued = false; switchQueued = false; shootReleasedQueued = false;
      return input;
    },
    aim() { return hasAim ? { x: aimX, y: aimY } : null; },
    takeActions() { const a = actions; actions = 0; return a; },
    takeClick() { const c = clickPoint; clickPoint = null; return c; },
    takeDifficulty() { const d = difficultyPick; difficultyPick = -1; return d; },
  };
}
