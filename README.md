# PlayMeen — private games library

A console-style home screen in the spirit of PlayStation 5, in Discord and PlayStation blue, for private games,
running as a **Telegram Mini App** behind the bot. The page at https://ank8dev.github.io/Wreck-Arena/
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

## Access

The allow-list is checked in the page itself (there is no server), so it keeps strangers out of the normal path
but is not real security: the code is public at the Pages URL.

### AETHER CLASH

3D one-on-one fighting game against a bot (three.js, plain JavaScript, Vite). Abilities will be original
reworkings of mechanics inspired by well-known anime, each labelled "Inspired by: <character> — <anime>".
Built in steps; this is **step 1**: capsule fighters, movement, camera, punches, HP, ring-out.

- Source: `projects/aether-clash/` (`npm install`, `npm run dev`, `npm run build`). The build writes into `games/aether-clash/`;
  commit the build output together with the source.
- All balance numbers are in `src/config.js`.
- `fighter.js` and `match.js` are pure logic with no three.js, so bot-vs-bot matches can run headless in Node
  (needed for the balance test later).
- Both fighters' hits in a tick are applied together, so neither fighter wins simultaneous punches just by update order.
- Keyboard: WASD move, Space jump, Shift dash (backwards with no direction), J punch (3-hit combo, the third launches)
- Phone: joystick on the left, J / JUMP / DASH on the right, landscape
- Rounds: best of 3, 99 s timer; KO, ring-out (fall off the edge) or time (more HP wins). A draw gives no point;
  the match ends after 5 rounds at most.
- The opponent is a simple placeholder bot (`dummyBot.js`) until the Utility AI.
- Local test: `?auto=1` starts a match at once
