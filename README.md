[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600) [![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Cm11w/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600) [![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Cm11w/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Morning Dew FC — build passing triangles to charge the Dew Strike

First light football at Morning Dew Park. A complete 7v7 soccer match in the browser, framed edge to edge like a broadcast: 14 named humanoid players drawn large with readable kits and numbers, two netted goals, a striped morning pitch with dew sparkle filling the frame between dense stands, stadium side panels and advertising boards, one slim HUD bar with a live scoreboard, running match clock and last scorer, live possession, shots and momentum on a single stats strip, a Riverstone Rovers style readout that changes with the difficulty, a radar minimap, ball carrier name tags, and a commentary ticker that calls triangles, saves and goals by player name. The ninety minute clock runs in about two real minutes over two halves, ending in a full time statistics panel.

## The Dew Strike

Build passing triangles to charge the Dew meter. When three different teammates touch the ball in sequence, the triangle fills with light on the pitch, a counter chip tallies it, and the meter jumps by 34. At full charge your next shot becomes a Dew Strike: a faster, higher lobbed shot with a glowing trail that leaves the keeper at full stretch. Patient build up play beats hopeful punts.

## The Dew Cup

Win a match to advance through three Dew Cup rounds. The HUD chip tracks your round, the commentary calls every triangle and goal, and the full time panel reports your cup progress beside shots, passes, possession, triangles built, and saves.

## Depth at a glance

7v7 against a pressing AI with a readable tactical identity (low block on Amateur, high press and fast counter on Pro, relentless press on Legend), triangle passing and through balls, two man pressing with cover, stamina sprinting and tackling, charged lobbed shots with a shrinking ball shadow, keepers diving at full stretch and parrying, throw ins, corners with headers, goal kicks, shots off the post, goal celebrations with confetti and a crowd wave, half time with teams changing ends, three formations, three difficulties, a three round Dew Cup, named players with carrier tags and named commentary, live possession, shots, on target and momentum HUD, a radar minimap, stadium advertising boards and side panels, a running match clock with last scorer, and full time statistics.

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

Three formations (2-2-2 Balanced, 3-2-1 Solid, 2-3-1 Wide) and three difficulties (Amateur, Pro, Legend) change how Riverstone Rovers press, tackle, finish, and how quickly their keeper reads your shots. The HUD reads their identity back to you: a low block with direct balls on Amateur, a high press with fast counters on Pro, and a relentless press with clinical counters on Legend.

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
