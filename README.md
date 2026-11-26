# Wreck Arena

Isometric pixel car combat in the browser: arenas, races and a long muddy forest rally.
One HTML file, no build step, no dependencies besides two Google Fonts.

Runs as a private **Telegram Mini App**: the page at https://ank8dev.github.io/Wreck-Arena/ only starts inside Telegram,
and only for the Telegram users listed in `TG_ALLOW` in `index.html`. Anyone else sees their Telegram ID and "no access".

## Modes

- Last Man Standing, Deathmatch, King of the Hill, Team Deathmatch, Duel, Sumo
- Sprint: 5 laps through gates with weapons
- Mud: 30 cars, 4 rounds on a huge forest loop, points for place, wrecks, damage, air time and leading
- Training: a sandbox with dummies; switch car, tuning, gadget, mods and map on the fly

## Controls

- Keyboard: WASD or arrows to drive, Space or left mouse machine gun, Q or right mouse rocket, E mine, Shift ability, X/Ctrl handbrake, R gadget, C mod, T test panel in Training, P/Esc pause
- Phone: joystick on the left, buttons on the right, works in landscape

## Saves

Progress is saved to Telegram CloudStorage (per Telegram account, per bot), with a local copy in the webview.
The same Telegram account on a phone and on a computer shares one save.

## Access

The allow-list is checked in the page itself (there is no server), so it keeps strangers out of the normal path
but is not real security: the code is public at the Pages URL.
