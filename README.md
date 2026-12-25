# PlayMeen — private games library

A console-style home screen in the spirit of PlayStation 5, in Discord and PlayStation blue, for private games,
running as a **Telegram Mini App** behind the bot. The page at https://prpbbin.github.io/Wreck-Arena/
only starts inside Telegram, and only for the Telegram users listed in `ALLOW` in `platform/tg.js`.
Anyone else sees their Telegram ID and "no access".

No build step: plain HTML files served by GitHub Pages.

## Layout

```
index.html              launcher: game shelf, hero card, Play button
games.json              list of games shown on the shelf
platform/tg.js          shared Telegram layer: access check, full screen, safe-area insets,
                        Back button, haptics, chunked CloudStorage saves
telegram-web-app.js     self-hosted copy of Telegram's script (telegram.org can be blocked)
platform/fonts/         self-hosted fonts and fonts.css; never link Google Fonts: where it does not answer, the page stays black
overflow/               Overflow as an app for the Home Screen: no Telegram, no access check, works offline
games/<id>/index.html   each game in its own folder
games/<id>/cover.png    square tile icon
games/<id>/art.jpg      wide key art (16:9) that fills the screen when the game is selected
```

## Look

One blue theme: Discord blurple (#5865f2) and PlayStation blue (#0070d1) on deep navy.
The brand screen draws slow silk ribbons of light and drifting dust on a canvas (`fx` in `index.html`),
only while it is visible. Fonts: Unbounded for headings, Onest for text (both with Cyrillic).

## Adding a game

1. Put the game in `games/<id>/index.html`, a square icon in `games/<id>/cover.png` and, optionally, wide key art in `games/<id>/art.jpg`.
   Without key art the background is a blurred wash of the icon.
2. Add an entry to `games.json`:

   ```json
   {"id": "my-game", "title": "MY GAME", "tagline": "One line about it", "genre": "Аркада",
    "meta": ["1 игрок", "сохранения в облаке"], "path": "games/my-game/",
    "cover": "games/my-game/cover.png", "art": "games/my-game/art.jpg", "accent": "#4a9a6a",
    "video": "games/my-game/cover.mp4"}
   ```

3. In the game, before its own script:

   ```html
   <script src="../../platform/tg.js"></script>
   <script>
     (async () => {
       const me = await Platform.boot();          // null if this person may not play
       if (!me) return;
       Platform.back(() => location.href = '../../');   // Telegram Back returns to the library
       const save = Platform.cloud('my-game');     // per-game namespace
       const data = await save.get('progress');    // string or ''
       await save.set('progress', JSON.stringify({level: 3}));
     })();
   </script>
   ```

   Namespace and key names may use only letters, digits, `_` and `-`.

4. Commit and push to `main`; the Pages workflow deploys in about a minute.

## Games

### Wreck Arena

Isometric pixel car combat: arenas, races and a long muddy forest rally.

- Modes: Last Man Standing, Deathmatch, King of the Hill, Team Deathmatch, Duel, Sumo, Sprint,
  Mud (30 cars, 4 rounds on a huge forest loop), Training (sandbox with dummies)
- Keyboard: WASD or arrows to drive, Space or left mouse machine gun, Q or right mouse rocket, E mine,
  Shift ability, X/Ctrl handbrake, R gadget, C mod, T test panel in Training, P/Esc pause
- Phone: joystick on the left, buttons on the right, landscape
- Saves: Telegram CloudStorage (keys `s0..sN`, `sn`, kept from before the library), plus a local copy
- Library video: `games/wreck-arena/cover.mp4`, 7 s of a demo match recorded from the game

### HOLLOW

First-person pixel horror shooter in 3D (three.js), in the same "pixel 3D" style as Wreck Arena's cars:
low-poly flat-shaded models with pixel textures, the whole frame drawn 240 pixels tall and scaled up without smoothing.
Monsters, guns and hands are built from code in `games/hollow/models.js`.
A "cheap body camera" shader (`camfx.js`) adds grain, dithering, interference near monsters
and tunnel vision when hurt. All sound is synthesized; the hero's voice uses the phone's speech synthesis, with subtitles.

- **Зачистка**: a random rotten house, floor after floor. Kill every monster, then a purple hatch opens down.
  Shotgun and pistol, med kits and shells. Monsters: Пустой (tall), Ползун (fast), Плевун (spits), Летун (flies).
- **Шахта**: an endless round shaft. Sniper recoil pushes you opposite to where you aim, so shooting down throws you up.
  Killing a flyer launches you much higher, kills in a row grow the boost. You can cling to the wall for a moment
  and walk along it before sliding off. Purple darkness rises from below. Score is the best height.
- Phone: joystick where the left thumb lands, drag the right side to look, the fire button also turns the camera, landscape
- Keyboard: WASD, mouse (click to lock), left click fire, right click or F scope, Space jump, R reload, Q swap, P/Esc pause
- Shaft: you have 2000 health (20 times the house), and only one flyer attacks at a time; the darkness still kills
- Saves: records in Telegram CloudStorage (`hollow_rec`), settings locally
- Library video: `games/hollow/cover.mp4`, recorded from the game itself

### GOLDTIDE

Isometric pixel pirate arcade in 3D (three.js, TypeScript, Vite). An open sea of 13 islands closed by a storm wall.
The goal is wealth: climb the Gold Ledger of the richest people of the sea by bounties, contracts, ship heists,
treasure maps and by beating the five crime bosses. UI and voices in English, voice lines with Russian subtitles.

- Source: `projects/goldtide/` (`npm install`, `npm run dev`, `npm run build`). The build writes into `games/goldtide/`,
  so Pages still serves plain files. Commit the build output together with the source.
- Crew of six, swap any time: Kai (cuts the air, splits trees, houses and ships in half), Gill (amphibian, dives),
  Dora (bombs), Vex (pistols), Mama Brine (witch, heals), Bo (anchor brawler). Each has 3 abilities and 3 upgrade tracks.
- Day and night (12 minutes a day); sleep in a tavern to skip the night. Windows, lamps and fires glow at night.
- Mutated beasts in dens on every island (Tuskhog, Razor Crab, Shade Wolf, Bog Maw, Cinderback, Goldgrab Ape,
  Ironshell, Drownhound), each with its own behavior; trophies sell for gold.
- Enemies see in a cone (shorter at night), hear shots and explosions, call friends, surround you with three attackers
  at a time, dodge warned attacks, fall back to heal, and search where they last saw you. Bosses lead their shots,
  roll out of Far Rend, punish standing still and switch attacks when you keep away or stay close.
- Tall bushes hide you; the first hit out of a bush is an ambush for double damage.
- Graphics: Low / Medium / High in Settings (Auto picks by device and steps down if the frame rate stays under 50).
- Keyboard: WASD, J/Space attack, K skill, L ultimate, E action, Q swap, M map, Esc pause
- Saves: Telegram CloudStorage (`goldtide_save`) plus a local copy
- Local test: on localhost the Telegram check is skipped; `?auto=1` starts a new game at once

### OVERFLOW

Pixel platformer on a plain canvas, no build step. The hero is a hole in the shape of a cat; when it uses its powers,
the world turns into a matrix of numbers. Interface in simple English.

- Thirty-five long levels of three places each. The first thirteen are a solo road; then twelve animals, also holes, meet
  the cat as friends, begin to quarrel and fight him one by one; the God of Physics is at the end. Then Infinity, a level of the day and a secret page
- Programs: fourteen abilities from math and computer science (hyperspeed, teleport, limit, fork, sort, hash...).
  One button runs the chosen one, a small button changes it
- Graph: enemies drop functions; the world becomes a coordinate plane and the cat runs along the curve (`plane.js`)
- Fortune (catch falling digits), Cut (stop time and draw lines), Super Fortune, Undo and more, unlocked on the way
- Files are classic scripts that share globals, loaded in order by `platform.js`, which also does the access check,
  the cloud save, Telegram's Back button, insets and haptics. Landscapes are painted in `scenery.js`
  and `lands.js`, music and sounds are synthesized in `audio.js` from the scores in `songs.js` and `songs2.js`.
  Every place has its own view (`views.js`: base land, air, middle, big things) and its own road (`road3.js`).
  The order of the levels is `ORD` in `levels35.js`, the animals are in `beasts.js`, their fights in `rivals.js`,
  their words in `tale.js`, new ground in `road2.js`
- Saves of the older ten-level game and of the thirty-level game are moved to the new numbers by `fixSave` in `meta.js`
- Arena (`arena.js` rules and fighters, `arenabot.js` bots, `arenaui.js` modes, screens, drawing): platform fights with 13 fighters. Survival (waves, upgrades), The Strongest (26 places), Free fight. Bots see the game with a delay, predict, simulate their way back and remember the player's habits
- Saves: Telegram CloudStorage (`overflow_save`) plus a local copy; the newer one wins
- Phone: landscape, the left thumb moves, buttons on the right. Keyboard: arrows or WASD, J hit, K dash, L Fortune, E Cut, Esc pause
- On localhost the Telegram check is skipped
- `overflow/` is the same game as an installable app (`manifest.webmanifest`, `sw.js`). It loads the scripts of `games/overflow/`
  and keeps them on the phone. `VERSION` in `sw.js` must change whenever any of those files change, or phones keep the old game.
  Its saves are separate from the ones in Telegram

## Access

The allow-list is checked in the page itself (there is no server), so it keeps strangers out of the normal path
but is not real security: the code is public at the Pages URL.

### AETHER CLASH

3D one-on-one fighting game against a bot (three.js, plain JavaScript, Vite, @pixiv/three-vrm). Every ability is an
original reworking of a mechanic inspired by a well-known anime and shows "Inspired by: <character> — <anime>".
Drawn anime look: cel (toon) shading in 3 tones, ink outlines, a painted sky.

- Source: `projects/aether-clash/` (`npm install`, `npm run dev`, `npm run build`). The build writes into `games/aether-clash/`;
  commit the build output together with the source.
- All balance numbers are in `src/config.js` and `src/data/*.json`.
- Pure logic with no three.js (`fighter.js`, `abilities.js`, `match.js`, `ai.js`), so bot-vs-bot matches run headless in Node.
  Both fighters' hits in a tick are applied together, so update order gives no advantage.
- Keyboard: WASD move, Space jump, Shift dash, J punch (3-hit combo), K / L / I abilities, U ultimate, hold C to charge Aether,
  Esc pause. Phone: joystick on the left, buttons on the right, landscape.
- Rounds: best of 3, 99 s timer; KO, ring-out or time (more HP wins). A draw gives no point; at most 5 rounds.
- **Aether** (0–100, under HP): +3/s, +5 on hit, +3 when hit, Charge +20/s (you take more damage while charging).
  The ultimate needs 100 and spends all. Overflow: 5 s at 100 gives +10% to normal attacks. Empty Aether: punches only.
- **Abilities**: 100 in `src/data/abilities.json` (id, name, source, type, tags, aetherCost, cooldown, duration, params,
  powerScore). Each is run by an effect handler in `abilities.js` (projectile, strike, area, timestop, rewind, summon, domain, ...).
  Tags interact: reflect returns projectiles, space/soul/rule pierce barriers, only space hits the intangible, and so on.
- **Sets**: 20 in `src/data/sets.json` (3 abilities + ultimate + passive).
- **Set Editor**: pick a preset or build your own set; saved in localStorage, export / import as JSON.
- **Power Budget** (`src/power.js`): score per ability from damage, control, mobility, defense and utility, scaled by cost and
  cooldown, plus synergy penalties. A set must stay within 100; the editor shows what is over and by how much.
- **Bot**: Utility AI (`src/ai.js`) that knows your set and cooldowns, sees your Aether, predicts your next action with
  n-grams, reacts in 150–250 ms. Difficulty Normal / Hard / Insane.
- **Balance test**: `node tools/balance-test.mjs [matches] [iterations]` plays every pair of sets bot vs bot (100 matches per pair),
  tunes ability numbers until each set wins 40–60%, and writes `src/data/balance.json` and `powerScore`.
  Then it calibrates the Power Budget from the result: the presets are proven about equal, so each preset's abilities are scaled
  to total 85 points (`calibrate` in `src/power.js`); custom sets mixing strong abilities from different presets go over 100.
  Result (100 matches per pair, 10 iterations): every set wins 41.9–59.5%.
- Input buffer: an ability pressed while the fighter can't act (hit, dash, punch) is kept for 0.25 s.
- **Characters**: CC0 VRoid models (see `public/assets/README.md`) with long hair added by the game (Verlet strands).
  Mixamo animations can be added in `public/assets/manifest.json`; without them a procedural animation is used.
- Language: Russian. Ability and set texts are in `src/data/*.json`; tag ids stay in English in the data
  and are shown in Russian (`TAG_RU` in `src/editor.js`).
- Local test: `?auto=1&p=<set>&b=<set>&level=hard` starts a match at once
