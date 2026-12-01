// The whole designed content of the game: islands, gangs, crew, enemies, bosses, the Gold Ledger
// and every spoken line (English, with a Russian subtitle).
import { PAL } from './palette';
import type { Look } from './character';

export type Line = [en: string, ru: string];

// ---------------- world ----------------

export const WORLD_R = 760;          // the Maelstrom: a storm wall nobody sails through

export type Biome = 'palm' | 'pine' | 'rock' | 'volcano' | 'swamp' | 'city';
export type FactionId = 'gulls' | 'velvet' | 'ember' | 'choir' | 'navy' | 'none';

export interface IslandDef {
  id: string; name: string; x: number; z: number; r: number; seed: number; biome: Biome;
  faction: FactionId; danger: number;                 // 1..5, how tough the locals are
  hub?: boolean;                                       // tavern, bank, shipwright
  camps: number;                                       // enemy camps
  houses: number; trees: number;
  boss?: string; recruit?: string; about: string;
}

export const ISLANDS: IslandDef[] = [
  { id: 'gilly', name: 'Port Gilly', x: 0, z: 0, r: 58, seed: 11, biome: 'palm', faction: 'none', danger: 1, hub: true, camps: 0, houses: 14, trees: 26,
    about: 'A free port. Taverns, a bank, a shipwright. Nobody asks where the gold came from.' },
  { id: 'coral', name: 'Coral Teeth', x: 175, z: -110, r: 40, seed: 23, biome: 'palm', faction: 'gulls', danger: 1, camps: 2, houses: 3, trees: 30,
    about: 'Reef island. Red Gull scouts drink here.' },
  { id: 'mournwood', name: 'Mournwood', x: -235, z: -70, r: 72, seed: 37, biome: 'pine', faction: 'gulls', danger: 2, camps: 3, houses: 4, trees: 90,
    about: 'Thick pine forest. The Red Gulls keep a prisoner in a cage here.', recruit: 'bo' },
  { id: 'sawbones', name: 'Sawbones Key', x: -150, z: 235, r: 52, seed: 41, biome: 'rock', faction: 'gulls', danger: 2, camps: 2, houses: 8, trees: 14,
    about: 'Red Gulls fortress. Captain Rook Halloway rules from the top of the cliff.', boss: 'rook' },
  { id: 'velvet', name: 'Velvet Lagoon', x: 305, z: 150, r: 58, seed: 53, biome: 'palm', faction: 'velvet', danger: 3, hub: true, camps: 2, houses: 16, trees: 22,
    about: 'Casino town of the Velvet Sharks. Madame Coin owns every chip and every debt.', boss: 'coin', recruit: 'dora' },
  { id: 'ashjaw', name: 'Ashjaw', x: 425, z: -255, r: 62, seed: 67, biome: 'volcano', faction: 'ember', danger: 3, camps: 3, houses: 6, trees: 8,
    about: 'A burning volcano. The Ember Saints pray to the fire and to Brother Cinder.', boss: 'cinder' },
  { id: 'kettle', name: 'Kettle Isle', x: -420, z: -320, r: 38, seed: 71, biome: 'swamp', faction: 'none', danger: 2, camps: 1, houses: 2, trees: 28,
    about: 'Foggy swamp. An old sea witch brews tea here and sells it very expensive.', recruit: 'brine' },
  { id: 'hollowtide', name: 'Hollowtide', x: -430, z: 300, r: 56, seed: 83, biome: 'rock', faction: 'choir', danger: 4, camps: 3, houses: 7, trees: 10,
    about: 'Drowned bells ring under the water. The Drowned Choir sings for the Bellman.', boss: 'bellman' },
  { id: 'saltmarrow', name: 'Saltmarrow', x: 95, z: 420, r: 42, seed: 97, biome: 'palm', faction: 'velvet', danger: 2, camps: 2, houses: 3, trees: 34,
    about: 'Quiet island with old treasure holes everywhere.' },
  { id: 'gallows', name: 'Gallows Reef', x: 485, z: 395, r: 32, seed: 101, biome: 'rock', faction: 'choir', danger: 3, camps: 2, houses: 2, trees: 6,
    about: 'Wanted men hide on this rock.' },
  { id: 'brinehook', name: 'Brinehook', x: -565, z: 25, r: 46, seed: 113, biome: 'pine', faction: 'none', danger: 2, hub: true, camps: 0, houses: 12, trees: 30,
    about: 'Smugglers port. A gunslinger waits for a worthy duel.', recruit: 'vex' },
  { id: 'bones', name: 'Little Bones', x: 205, z: -390, r: 26, seed: 127, biome: 'rock', faction: 'ember', danger: 3, camps: 1, houses: 1, trees: 5,
    about: 'A tiny rock with one big secret.' },
  { id: 'crownhold', name: 'Crownhold', x: -10, z: -585, r: 150, seed: 131, biome: 'city', faction: 'navy', danger: 5, camps: 5, houses: 40, trees: 40,
    about: 'The mainland. The Admiralty, the Royal Treasury and the Gilded King himself.', boss: 'orsino' },
];

// ---------------- factions ----------------

export interface Faction { id: FactionId; name: string; color: number; hat: Look['hat']; hatColor: number; shirt: number; pants: number; }
export const FACTIONS: Record<FactionId, Faction> = {
  gulls: { id: 'gulls', name: 'Red Gulls', color: PAL.gulls, hat: 'bandana', hatColor: PAL.gulls, shirt: 0xf4efe6, pants: 0x3a3a52 },
  velvet: { id: 'velvet', name: 'Velvet Sharks', color: PAL.velvet, hat: 'top', hatColor: 0x2a1a3a, shirt: PAL.velvet, pants: 0x221a2e },
  ember: { id: 'ember', name: 'Ember Saints', color: PAL.ember, hat: 'hood', hatColor: 0xb8401a, shirt: PAL.ember, pants: 0x5a2a1a },
  choir: { id: 'choir', name: 'Drowned Choir', color: PAL.choir, hat: 'hood', hatColor: 0x14605a, shirt: 0x2a8a80, pants: 0x1e3a40 },
  navy: { id: 'navy', name: 'Admiralty', color: PAL.navy, hat: 'cap', hatColor: 0xffffff, shirt: 0x2a5ad0, pants: 0xffffff },
  none: { id: 'none', name: 'Locals', color: PAL.neutral, hat: 'none', hatColor: 0, shirt: 0xd9c08a, pants: 0x6a5a4a },
};

// ---------------- crew ----------------

export interface Skill {
  name: string; cd: number; desc: string;
  levels: string[];                 // what each level gives, shown in the upgrade screen
}
export interface CrewDef {
  id: string; name: string; title: string; look: Look; hp: number; speed: number;
  role: string; color: number;
  skills: [Skill, Skill, Skill];    // A attack, B skill, C ultimate
  tracks: [string, string, string]; // upgrade tracks (names)
  trackDesc: [string, string, string];
  recruit: { how: 'start' | 'pay' | 'duel' | 'free'; cost?: number; text: string };
  pitch: number; rate: number;      // voice
  lines: { swap: Line[]; skill: Line[]; ult: Line[]; kill: Line[]; hurt: Line[]; gold: Line[]; ko: Line[] };
}

export const UPGRADE_COST = [0, 1200, 5000, 16000];   // to reach level 1, 2, 3 (level 1 is free)

export const CREW: CrewDef[] = [
  {
    id: 'kai', name: 'Kai Mori', title: 'The Render', role: 'Air cutter', color: 0xff4a4a,
    look: { skin: PAL.skin1, shirt: 0xf6f2ea, pants: 0x22222e, shoes: 0x111118, hair: 0x15151f, hairStyle: 'spiky',
      extras: ['sash'], extraColor: 0xe0303a, browTilt: 0.35, weapon: 'blade', iris: 0xc81a2a },
    hp: 120, speed: 9,
    skills: [
      { name: 'Touch Cut', cd: 0.42, desc: 'Flat hand like a knife. Cuts what it touches: enemies, crates, doors, trees.',
        levels: ['Clean cut', 'Deeper cut, faster', 'Cuts a hole through anything it touches'] },
      { name: 'Far Rend', cd: 2.6, desc: 'Grabs his wrist and swings. A blade of air flies out and splits things in half: trees, houses, ships.',
        levels: ['Short slash, cuts sloops', 'Long wide slash, cuts brigs', 'Huge slash like a radio wave, cuts galleons'] },
      { name: 'Dismantle', cd: 14, desc: 'A storm of invisible cuts over an area. Everything in it falls apart.',
        levels: ['8 cuts', '12 cuts, bigger area', '18 cuts, huge area'] },
    ],
    tracks: ['Reach', 'Precision', 'Dismantle'],
    trackDesc: ['Far Rend gets longer and wider', 'Far Rend hits as hard as a touch, Touch Cut gets stronger', 'More cuts, bigger area'],
    recruit: { how: 'start', text: 'Your captain.' },
    pitch: 0.8, rate: 1.0,
    lines: {
      swap: [['Everything has a seam.', 'У всего есть шов.'], ['My turn.', 'Моя очередь.'], ['Show me the gold.', 'Покажи мне золото.']],
      skill: [['Split.', 'Пополам.'], ['Hold still.', 'Не двигайся.'], ['Too slow.', 'Слишком медленно.']],
      ult: [['Dismantle.', 'Разобрать.'], ['Fall apart.', 'Развались.']],
      kill: [['Clean cut.', 'Чистый срез.'], ['Next.', 'Следующий.']],
      hurt: [['Tch.', 'Тц.'], ['Lucky hit.', 'Повезло тебе.']],
      gold: [['That is a start.', 'Для начала неплохо.'], ['More.', 'Ещё.']],
      ko: [['Not like this...', 'Не так...']],
    },
  },
  {
    id: 'gill', name: 'Gill Marrow', title: 'The Amphibian', role: 'Water fighter', color: 0x3fc7b0,
    look: { skin: PAL.fishSkin, shirt: 0xffa63a, pants: 0x2a3a5a, shoes: PAL.fishSkin, hair: 0x1d8a7a, hairStyle: 'fins',
      extras: ['gills'], browTilt: 0.1, iris: 0xd8b020 },
    hp: 150, speed: 8.5,
    skills: [
      { name: 'Webbed Strike', cd: 0.38, desc: 'Fast punches with webbed hands. The third hit pushes enemies back.',
        levels: ['Three-hit combo', 'Harder hits', 'Each hit splashes water'] },
      { name: 'Pressure Jet', cd: 3.2, desc: 'A jet of sea water from the mouth. Pushes enemies away and puts out fire.',
        levels: ['Short jet', 'Long jet, more damage', 'Jet cuts through a line of enemies'] },
      { name: 'Deep Dive', cd: 9, desc: 'Dives into water or sand. Nothing can hit him. Comes out with a wave.',
        levels: ['Holds breath 2 s', 'Holds breath 4 s', 'Gills: 7 s and he heals underwater'] },
    ],
    tracks: ['Gills', 'Pressure', 'Lungs'],
    trackDesc: ['Strikes hit harder, heals near water', 'Jet goes farther and hits harder', 'Holds breath longer, bigger wave'],
    recruit: { how: 'start', text: 'Your first mate.' },
    pitch: 1.25, rate: 1.1,
    lines: {
      swap: [['Water is my turf.', 'Вода — моя территория.'], ['Hold your breath.', 'Задержи дыхание.'], ['Splash time.', 'Время брызг.']],
      skill: [['Take a drink!', 'Выпей-ка!'], ['High pressure!', 'Высокое давление!']],
      ult: [['Deep breath!', 'Глубокий вдох!'], ['See you below.', 'Увидимся внизу.']],
      kill: [['Washed out.', 'Смыло.'], ['Too dry for me.', 'Слишком сухо для меня.']],
      hurt: [['Ow, my fins!', 'Ай, мои плавники!']],
      gold: [['Shiny!', 'Блестит!']],
      ko: [['Need... water...', 'Нужна... вода...']],
    },
  },
  {
    id: 'dora', name: 'Dora Vance', title: 'Boomstick', role: 'Bombardier', color: 0xff8a2a,
    look: { skin: PAL.skin2, shirt: 0xff8a2a, pants: 0x3a2a22, shoes: 0x2a1a12, hair: 0xd8361a, hairStyle: 'bun',
      hat: 'goggles', extras: ['coat'], extraColor: 0x6a3a1a, weapon: 'cannon', browTilt: 0.3, iris: 0x3aa04a },
    hp: 110, speed: 8,
    skills: [
      { name: 'Hand Cannon', cd: 0.75, desc: 'A heavy shot that explodes on hit.', levels: ['Small blast', 'Bigger blast', 'Shot breaks walls and boats'] },
      { name: 'Barrel Bomb', cd: 4, desc: 'Throws a powder barrel. Big boom, breaks houses.', levels: ['One barrel', 'Bigger barrel', 'Two barrels'] },
      { name: 'Mortar Rain', cd: 15, desc: 'Calls a rain of shells around her.', levels: ['8 shells', '12 shells', '18 shells'] },
    ],
    tracks: ['Caliber', 'Powder', 'Barrage'], trackDesc: ['Hand Cannon hits harder', 'Bigger bombs', 'More shells'],
    recruit: { how: 'pay', cost: 3500, text: 'She owes Madame Coin 3500 gold. Pay her debt and she sails with you.' },
    pitch: 1.15, rate: 1.05,
    lines: {
      swap: [['Who wants fireworks?', 'Кто хочет фейерверк?'], ['Powder is dry!', 'Порох сухой!']],
      skill: [['Fire in the hole!', 'Берегись, взрыв!'], ['Catch!', 'Лови!']],
      ult: [['Cover your ears!', 'Закройте уши!'], ['Rain of fire!', 'Огненный дождь!']],
      kill: [['Boom.', 'Бум.'], ['Ha! Look at that!', 'Ха! Ты посмотри!']],
      hurt: [['Hey! Watch the powder!', 'Эй! Осторожно с порохом!']],
      gold: [['Now we are talking.', 'Вот это разговор.']],
      ko: [['Out of powder...', 'Порох кончился...']],
    },
  },
  {
    id: 'vex', name: 'Vex Calloway', title: 'Two-Shot', role: 'Gunslinger', color: 0x3a8aff,
    look: { skin: PAL.skin3, shirt: 0xf4efe6, pants: 0x2a2a3a, shoes: 0x3a2214, hair: 0x2a1a12, hairStyle: 'long',
      hat: 'tricorn', hatColor: 0x2a2a44, extras: ['coat'], extraColor: 0x2a5ad0, weapon: 'pistols', browTilt: 0.15, iris: 0x2a6ae0 },
    hp: 105, speed: 9.5,
    skills: [
      { name: 'Twin Pistols', cd: 0.22, desc: 'Fast shots from two pistols, aimed at the nearest enemy.', levels: ['Quick shots', 'Faster', 'Piercing bullets'] },
      { name: 'Ricochet', cd: 3, desc: 'One bullet that bounces from enemy to enemy.', levels: ['3 bounces', '5 bounces', '8 bounces'] },
      { name: 'Dead Eye', cd: 13, desc: 'Time slows, he marks every enemy around, then fires once at each.', levels: ['5 marks', '8 marks', '12 marks, double damage'] },
    ],
    tracks: ['Trigger', 'Ricochet', 'Dead Eye'], trackDesc: ['Shoots faster and harder', 'More bounces', 'More marks, more damage'],
    recruit: { how: 'duel', text: 'He only sails with someone who beats him in a duel.' },
    pitch: 0.95, rate: 0.95,
    lines: {
      swap: [['Two shots. One problem.', 'Два выстрела. Одна проблема.'], ['Draw.', 'Доставай.']],
      skill: [['Bounce.', 'Отскок.'], ['Watch this.', 'Смотри.']],
      ult: [['Dead eye.', 'Мёртвый глаз.'], ['Everyone, hold still.', 'Все, замрите.']],
      kill: [['Bang.', 'Бах.'], ['Too easy.', 'Слишком просто.']],
      hurt: [['Rude.', 'Грубо.']],
      gold: [['I accept tips.', 'Чаевые принимаю.']],
      ko: [['Missed... once...', 'Промахнулся... один раз...']],
    },
  },
  {
    id: 'brine', name: 'Mama Brine', title: 'Sea Witch', role: 'Witch and healer', color: 0xb86aff,
    look: { skin: 0xc8e0b0, shirt: 0x5a2a7a, pants: 0x3a1a4a, shoes: 0x2a1a2a, hair: 0x7ad06a, hairStyle: 'wild',
      extras: ['shawl', 'skirt', 'belly'], extraColor: 0x8a3ae0, weapon: 'staff', weaponColor: 0x6affd0, width: 1.15, browTilt: -0.1, iris: 0x9a3ae0 },
    hp: 115, speed: 7.5,
    skills: [
      { name: 'Hex Bolt', cd: 0.5, desc: 'A green bolt that finds its target.', levels: ['One bolt', 'Stronger bolt', 'Two bolts'] },
      { name: 'Healing Tide', cd: 10, desc: 'Heals the whole crew, even those waiting, and pushes enemies away.', levels: ['Heals 20%', 'Heals 32%', 'Heals 45% and brings back a fallen friend'] },
      { name: 'Kraken Call', cd: 16, desc: 'Tentacles burst from the ground and smash enemies.', levels: ['3 tentacles', '5 tentacles', '8 tentacles'] },
    ],
    tracks: ['Hex', 'Tide', 'Kraken'], trackDesc: ['Bolts hit harder', 'Stronger healing', 'More tentacles'],
    recruit: { how: 'pay', cost: 6000, text: 'She sells one cup of tea for 6000 gold. Buy it, and she joins out of curiosity.' },
    pitch: 0.6, rate: 0.85,
    lines: {
      swap: [['Hush now, child.', 'Тише, дитя.'], ['The sea remembers.', 'Море всё помнит.']],
      skill: [['Drink the tide.', 'Пей прилив.'], ['There, there.', 'Ну-ну.']],
      ult: [['Come up, darling!', 'Поднимайся, милый!'], ['Feed, my pet.', 'Ешь, мой питомец.']],
      kill: [['Rest now.', 'Отдыхай.'], ['Back to the deep.', 'Назад в глубину.']],
      hurt: [['Manners!', 'Манеры!']],
      gold: [['Pretty.', 'Миленько.']],
      ko: [['The tide... turns...', 'Прилив... уходит...']],
    },
  },
  {
    id: 'bo', name: 'Bo Tusk', title: 'The Anchor', role: 'Brawler', color: 0x9a9aa8,
    look: { skin: PAL.skin4, shirt: 0xe8e2d4, pants: 0x3a4a6a, shoes: 0x1a1a1a, hair: 0x2a1a12, hairStyle: 'bald',
      extras: ['beard', 'belly'], height: 1.15, width: 1.3, weapon: 'anchor', browTilt: 0.4, scale: 1.15, iris: 0x6a4a2a },
    hp: 210, speed: 7,
    skills: [
      { name: 'Anchor Swing', cd: 0.7, desc: 'A wide heavy swing. Knocks enemies far.', levels: ['Wide swing', 'Harder', 'Breaks props and boats'] },
      { name: 'Chain Hook', cd: 4, desc: 'Throws the anchor on a chain and pulls the first enemy to him.', levels: ['Short chain', 'Long chain', 'Pulls and stuns'] },
      { name: 'Quake Slam', cd: 12, desc: 'Jumps and slams the ground. Everyone around is stunned.', levels: ['Small quake', 'Bigger quake', 'Huge quake, long stun'] },
    ],
    tracks: ['Swing', 'Hook', 'Quake'], trackDesc: ['Swings harder', 'Longer chain, stun', 'Bigger slam'],
    recruit: { how: 'free', text: 'The Red Gulls locked him in a cage on Mournwood. Break the cage.' },
    pitch: 0.5, rate: 0.85,
    lines: {
      swap: [['Anchors up.', 'Якоря поднять.'], ['Bo is here.', 'Бо здесь.']],
      skill: [['Come here.', 'Иди сюда.'], ['Get over here!', 'Сюда!']],
      ult: [['Stay down!', 'Лежать!'], ['Earthquake!', 'Землетрясение!']],
      kill: [['Sink.', 'Тони.'], ['Heavy, huh?', 'Тяжело, да?']],
      hurt: [['Tickles.', 'Щекотно.']],
      gold: [['Bo likes gold.', 'Бо любит золото.']],
      ko: [['Bo... sleepy...', 'Бо... спать...']],
    },
  },
];
export const crewById = (id: string) => CREW.find(c => c.id === id)!;

// ---------------- enemies ----------------

export type EnemyKind = 'cutlass' | 'musket' | 'bomber' | 'brute' | 'officer';
export interface EnemyDef { kind: EnemyKind; hp: number; dmg: number; speed: number; range: number; cd: number; gold: [number, number]; weapon: Look['weapon']; height?: number; width?: number; }
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  cutlass: { kind: 'cutlass', hp: 45, dmg: 9, speed: 6.5, range: 2.2, cd: 1.1, gold: [6, 14], weapon: 'cutlass' },
  musket: { kind: 'musket', hp: 35, dmg: 11, speed: 5.5, range: 16, cd: 2.4, gold: [8, 16], weapon: 'musket' },
  bomber: { kind: 'bomber', hp: 40, dmg: 16, speed: 5.5, range: 11, cd: 3.2, gold: [10, 18], weapon: 'bomb' },
  brute: { kind: 'brute', hp: 140, dmg: 20, speed: 4.6, range: 2.8, cd: 1.8, gold: [25, 45], weapon: 'anchor', height: 1.15, width: 1.45 },
  officer: { kind: 'officer', hp: 90, dmg: 14, speed: 7, range: 2.4, cd: 0.9, gold: [30, 60], weapon: 'cutlass' },
};

export const GRUNT_LINES: Line[] = [
  ['Get them!', 'Взять их!'], ['Intruders!', 'Чужаки!'], ['For the gold!', 'За золото!'],
  ['You picked the wrong island.', 'Ты выбрал не тот остров.'], ['Ring the bell!', 'Бейте тревогу!'],
];

// ---------------- bosses ----------------

export interface BossDef {
  id: string; name: string; title: string; faction: FactionId; island: string; hp: number; look: Look;
  fortune: number; pitch: number; rate: number;
  intro: Line[]; phase: Line; defeat: Line; taunts: Line[];
}
export const BOSSES: BossDef[] = [
  { id: 'rook', name: 'Rook Halloway', title: 'Gull-Eye', faction: 'gulls', island: 'sawbones', hp: 1300, fortune: 90000, pitch: 0.85, rate: 1.05,
    look: { skin: PAL.skin2, shirt: 0xf4efe6, pants: 0x2a2a3a, shoes: 0x1a1a1a, hair: 0xc8c8c8, hairStyle: 'long', hat: 'tricorn', hatColor: 0xe0303a,
      extras: ['coat', 'eyepatch', 'beard'], extraColor: 0xb81a2a, weapon: 'musket', height: 1.15, scale: 1.25, browTilt: 0.45 },
    intro: [['A Gull never misses twice. Want to see the first time?', 'Чайка не промахивается дважды. Хочешь увидеть первый раз?']],
    phase: ['Boys! Release the gulls!', 'Парни! Выпускайте чаек!'],
    defeat: ['Should have... aimed... higher...', 'Надо было... целиться... выше...'],
    taunts: [['Bang. You are dead. Almost.', 'Бах. Ты мёртв. Почти.'], ['Dance, little rat!', 'Танцуй, крыса!']] },
  { id: 'cinder', name: 'Brother Cinder', title: 'The Ember Saint', faction: 'ember', island: 'ashjaw', hp: 1900, fortune: 150000, pitch: 0.55, rate: 0.85,
    look: { skin: 0xd88a5a, shirt: 0xff6a1a, pants: 0x5a1a0a, shoes: 0x2a0a0a, hair: 0x1a0a0a, hairStyle: 'bald', hat: 'none',
      extras: ['skirt', 'scarf', 'beard'], extraColor: 0xffc83a, weapon: 'staff', weaponColor: 0xff6a1a, height: 1.2, scale: 1.3, browTilt: 0.5 },
    intro: [['Kneel, and the fire will be kind. Stand, and it will not.', 'Встань на колени, и огонь будет добр. Стой — и не будет.']],
    phase: ['The mountain wakes!', 'Гора просыпается!'],
    defeat: ['The fire... goes out...', 'Огонь... гаснет...'],
    taunts: [['Burn bright, little sinner.', 'Гори ярко, грешник.'], ['Ash to ash.', 'Пепел к пеплу.']] },
  { id: 'bellman', name: 'The Bellman', title: 'Voice of the Drowned', faction: 'choir', island: 'hollowtide', hp: 2700, fortune: 220000, pitch: 0.3, rate: 0.75,
    look: { skin: 0x8ab8b0, shirt: 0x1a4a50, pants: 0x0a2a30, shoes: 0x0a1a1a, hair: 0x0a3a3a, hairStyle: 'wild', hat: 'hood', hatColor: 0x0f3a40,
      extras: ['cape', 'belly'], extraColor: 0x0a2a30, weapon: 'bell', weaponColor: 0x9a8a3a, height: 1.3, width: 1.4, scale: 1.55, browTilt: 0.2 },
    intro: [['Every bell rings for someone. Listen. This one rings for you.', 'Каждый колокол звонит по кому-то. Слушай. Этот звонит по тебе.']],
    phase: ['Sing, my choir! Sing!', 'Пой, мой хор! Пой!'],
    defeat: ['Silence... at last...', 'Тишина... наконец...'],
    taunts: [['Dong.', 'Дон-н.'], ['The deep is calling.', 'Глубина зовёт.']] },
  { id: 'coin', name: 'Madame Coin', title: 'Queen of Debts', faction: 'velvet', island: 'velvet', hp: 3200, fortune: 400000, pitch: 1.3, rate: 0.95,
    look: { skin: PAL.skin1, shirt: 0x8a3ae0, pants: 0x4a1a7a, shoes: 0x1a0a2a, hair: 0xfff0a0, hairStyle: 'long', hat: 'top', hatColor: 0x2a1a3a,
      extras: ['skirt', 'shawl'], extraColor: 0xffc83a, weapon: 'fan', weaponColor: 0xffc83a, height: 1.1, scale: 1.25, browTilt: -0.2 },
    intro: [['Darling, everything has a price. Yours is everything.', 'Дорогой, у всего есть цена. Твоя — всё.']],
    phase: ['Pay up, sweetheart!', 'Плати, милый!'],
    defeat: ['Keep the change...', 'Сдачи не надо...'],
    taunts: [['Your gold looks better on me.', 'Твоё золото лучше смотрится на мне.'], ['Interest is due!', 'Пора платить проценты!']] },
  { id: 'orsino', name: 'Orsino Vale', title: 'The Gilded King', faction: 'navy', island: 'crownhold', hp: 5200, fortune: 1000000, pitch: 0.7, rate: 0.9,
    look: { skin: PAL.skin1, shirt: 0xffc83a, pants: 0xd9921a, shoes: 0x8a5a1a, hair: 0xfff6d0, hairStyle: 'slick', hat: 'crown',
      extras: ['cape', 'epaulets'], extraColor: 0xc81a3a, weapon: 'cannon', weaponColor: 0xffc83a, height: 1.2, scale: 1.4, browTilt: 0.3 },
    intro: [['You climbed my ledger, pirate. Nobody climbs higher than the King.', 'Ты поднялся по моему списку, пират. Выше Короля не поднимается никто.']],
    phase: ['Treasury! Open the vaults!', 'Казна! Откройте хранилища!'],
    defeat: ['All that gold... and still not enough...', 'Столько золота... и всё равно мало...'],
    taunts: [['I could buy your whole crew.', 'Я мог бы купить всю твою команду.'], ['Gold always wins.', 'Золото всегда побеждает.']] },
];
export const bossById = (id: string) => BOSSES.find(b => b.id === id)!;

// ---------------- the Gold Ledger: the richest people of the sea ----------------

export interface Rival { id: string; name: string; fortune: number; boss?: string; }
export const LEDGER: Rival[] = [
  { id: 'orsino', name: 'Orsino Vale, the Gilded King', fortune: 1000000, boss: 'orsino' },
  { id: 'coin', name: 'Madame Coin', fortune: 400000, boss: 'coin' },
  { id: 'bellman', name: 'The Bellman', fortune: 220000, boss: 'bellman' },
  { id: 'cinder', name: 'Brother Cinder', fortune: 150000, boss: 'cinder' },
  { id: 'rook', name: 'Rook Halloway', fortune: 90000, boss: 'rook' },
  { id: 'hask', name: 'Commodore Hask', fortune: 60000 },
  { id: 'pell', name: '"Lucky" Pell Marrow', fortune: 35000 },
  { id: 'abbot', name: 'Grin Abbot', fortune: 20000 },
  { id: 'sally', name: 'Sally Ninefingers', fortune: 10000 },
  { id: 'tobbin', name: 'Old Tobbin', fortune: 4000 },
];

// ---------------- names for bounties, contracts and ships ----------------

export const FIRST = ['Jack', 'Mira', 'Silas', 'Greta', 'Hob', 'Nell', 'Corwin', 'Ada', 'Brock', 'Tilly', 'Ezra', 'Rosa', 'Finn', 'Odo', 'Lark', 'Marlo', 'Petra', 'Quill', 'Rufus', 'Wren'];
export const LAST = ['Blackwater', 'Saltbone', 'Crane', 'Hooks', 'Mallow', 'Grimm', 'Tallow', 'Rusk', 'Penny', 'Dredge', 'Fenwick', 'Stoat', 'Barrow', 'Kettle', 'Vane'];
export const EPITHET = ['the Knife', 'Two-Teeth', 'the Rat', 'Iron Belly', 'the Smiler', 'Half-Ear', 'the Tide', 'Red Hand', 'the Mole', 'Lucky', 'the Butcher', 'Glass Eye'];
export const SHIP_NAMES = ['Merry Widow', 'Fat Purse', 'Silver Gull', 'Old Debt', 'Sea Biscuit', 'Golden Goose', 'Night Heron', 'Brass Monkey', 'Lady Luck', 'Salt Queen', 'Iron Kettle', 'Sunfish', 'Coin Purse', 'Grey Mare', 'Velvet Glove'];

export const CLIENT_LINES: Line[] = [
  ['He knows too much. Make him quiet.', 'Он слишком много знает. Сделай его тихим.'],
  ['She cheated me at cards. Nobody cheats me.', 'Она обманула меня в карты. Меня никто не обманывает.'],
  ['He owes me. You collect.', 'Он мне должен. Ты взыщешь.'],
  ['Business is business.', 'Бизнес есть бизнес.'],
];

export const TAVERN_LINES: Line[] = [
  ['Welcome, stranger. Gold talks here.', 'Добро пожаловать, чужак. Тут говорит золото.'],
  ['Drink, deal, or leave.', 'Пей, торгуй или уходи.'],
  ['Heard a fat ship sails tonight...', 'Слышал, сегодня ночью пойдёт жирный корабль...'],
];

// rumors shown in the tavern: small hints of the world (the "unnoticeable story")
export const RUMORS: string[] = [
  'They say the Gilded King melts down the crowns of every pirate he hangs.',
  'Madame Coin never lost a bet. She just buys the dice.',
  'Under Hollowtide there is a whole drowned town. The bells still ring at midnight.',
  'Brother Cinder was a navy gunner before the volcano spoke to him.',
  'Rook Halloway shot the moon once. Missed. Never forgave it.',
  'Gill Marrow was found in a fishing net as a baby. He bit the fisherman.',
  'Nobody knows where Kai Mori learned to cut the air. He never says.',
  'The Maelstrom wall around our sea grows a little every year.',
  'A treasure galleon from Crownhold carries the King\'s payroll every few days.',
];
