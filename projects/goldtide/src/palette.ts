// Every color in the game lives here. Bright, saturated, cartoon-sea colors.
// Colors are used as-is (color management is off), so what you see here is what you get on screen.

export const PAL = {
  // sea and sky
  sky: 0x7fd4ff,
  seaDeep: 0x1d6fc4,
  sea: 0x2a8ee0,
  seaLight: 0x5fc2f2,
  shallow: 0x4fe0d6,
  foam: 0xf4fbff,
  storm: 0x2b2f4a,
  stormLight: 0x6b6f9a,

  // land
  sand: 0xf7d78a,
  sandDark: 0xd9b065,
  grass: 0x63c94a,
  grassDark: 0x3f9a3a,
  pine: 0x2f8a52,
  pineDark: 0x1f6440,
  palm: 0x4fcf5a,
  rock: 0x9a8f99,
  rockDark: 0x6c6474,
  ash: 0x5a4a52,
  lava: 0xff6a1a,
  swamp: 0x5f8f4a,
  stone: 0xc9c2b8,
  path: 0xe6c48a,

  // wood and buildings
  wood: 0xa86a3c,
  woodDark: 0x6e4224,
  woodLight: 0xd49a5c,
  plaster: 0xfff1d6,
  roofRed: 0xe0453a,
  roofBlue: 0x3a6fe0,
  roofGreen: 0x3fae6a,
  roofPurple: 0x9a4ae0,
  roofOrange: 0xff8a2a,
  roofTeal: 0x2ab3a6,
  gold: 0xffc83a,
  goldDark: 0xd9921a,
  iron: 0x4a4a58,
  sail: 0xfff6e6,
  rope: 0xd9c08a,

  // people
  skin1: 0xffd2a8,
  skin2: 0xe8a878,
  skin3: 0xb8774a,
  skin4: 0x7a4a2a,
  fishSkin: 0x3fc7b0,
  white: 0xffffff,
  black: 0x111118,
  eye: 0x111118,
  outline: 0x16121e,
  shadow: 0x000000,

  // factions
  gulls: 0xe0303a,
  velvet: 0x8a3ae0,
  ember: 0xff7a1a,
  choir: 0x1fb3a0,
  navy: 0x2a5ad0,
  neutral: 0xb08a5a,

  // effects
  slash: 0xffffff,
  slashGlow: 0xb8f0ff,
  fire: 0xff9a2a,
  fireHot: 0xfff07a,
  magic: 0xc86aff,
  heal: 0x6affa0,
  water: 0x8fe8ff,
  blood: 0xffffff, // no blood: hits flash white
  coin: 0xffd84a,
} as const;

export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
