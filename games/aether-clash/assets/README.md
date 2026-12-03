# Assets

Everything the game loads from files is listed in `manifest.json`. Change a path there, or replace a file
and keep its name. Rebuild with `npm run build`.

## Characters (`models/`)

- `hero.vrm` (player) is "HairSample_Male" and `rival.vrm` (bot) is "Base_Male" by the VRoid Project (pixiv),
  released as CC0 (license in each file's own metadata; source: opengameart.org/content/vroid-studio-cc0-models).
  Textures were made smaller for phones (`tools/shrink-vrm.py`).
- The long hair is not part of the models: the game adds it (`LongHair` in `src/character.js`).
  `playerHair` / `botHair` in the manifest set its color, length and number of strands; delete the key for no long hair.
- Your own characters: export from VRoid Studio as `.vrm` (VRM 0.x or 1.0 both work), put them here and set
  `player` and `bot` in the manifest. Big files load slowly on phones: `python3 tools/shrink-vrm.py in.vrm out.vrm 512`.

## Animations (`anim/`)

Mixamo FBX files, downloaded "Without Skin". Set them in `animations` in the manifest, for example
`"idle": "anim/idle.fbx"`. They are retargeted to the VRM skeleton with the official three-vrm
`loadMixamoAnimation`. Any animation left empty is drawn by the built-in procedural animation instead,
so the game works with none, some or all of them.

Names: idle, run, jump, punch, hit, cast, charge, death.

## Arena

`arena` can point to a `.glb` (for example a CC0 model from Kenney or Poly Haven). It is placed at the center,
scaled so its widest side matches the ring. Empty means the built-in ring.
