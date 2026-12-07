[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600) [![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Cm11w/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600) [![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Cm11w/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Morning Dew FC

First light football. A complete 7v7 soccer match in the browser: two teams, two netted goals, a striped morning pitch with dew sparkle, a scoreboard and a ninety minute clock that runs in about two real minutes over two halves, and a full time whistle with match statistics.

## The Dew Strike

Build passing triangles to charge the Dew meter. When three different teammates touch the ball in sequence, the triangle glows on the pitch and the meter jumps. At full charge your next shot becomes a Dew Strike: a faster, higher lobbed shot with a glowing trail that leaves the keeper at full stretch. Patient build up play beats hopeful punts.

## How to play

- Move: WASD or arrow keys. The yellow ring marks your player.
- Aim: mouse. Dotted lanes show your two nearest passing options; a cyan lane completes a triangle.
- Pass: left click or J. Through ball: right click or K.
- Shoot: hold Space or L to charge, release to shoot. More charge means a higher lob; overcharging sprays the shot.
- Sprint: Shift. Sprinting and tackling drain stamina; a tired player slows down.
- Switch player: Q or E. Tackle: click or Space when defending. Two defenders press together, one closes down and one covers.
- Pause: P or Escape. Sound: M. Formation: F on the title screen. Difficulty: 1, 2, 3.

Throw ins, corners with headers, goal kicks, keeper dives and parries, shots off the post, goal celebrations with confetti and a crowd wave, half time with teams changing ends, and a full time statistics panel are all in the match.

## Setup choices

Three formations (2-2-2 Balanced, 3-2-1 Solid, 2-3-1 Wide) and three difficulties (Amateur, Pro, Legend) change how Riverstone Rovers press, tackle, finish, and how quickly their keeper reads your shots.

## Run it

Open `game/index.html` in desktop Chrome, or serve the entry with `node serve.ts` and open http://localhost:8080. The game is static files with no network requests, no libraries, and no audio files: every sound is made with WebAudio at play time.

## Source layout

- `game/src/config.js` formations, difficulties, tuning, palette
- `game/src/world.js` the match simulation: ball physics with height, passing, shooting, tackling, restarts, the clock
- `game/src/ai.js` team shape, triangle support runs, two man pressing, keeper positioning, computer carrier decisions
- `game/src/render.js` the stadium, pitch, kits, ball, HUD, banners and panels
- `game/src/input.js` keyboard and mouse
- `game/src/audio.js` WebAudio whistle, kicks, chimes and crowd
- `game/src/shots.js` the deterministic screenshot scenes
- `game/src/main.js` boot, screens and the fixed step loop

MIT licensed. An original make.fun bounty entry.
