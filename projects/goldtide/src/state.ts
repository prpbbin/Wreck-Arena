// The player's progress: gold, crew, ship, wanted level, jobs. Saved locally and to Telegram's cloud.
import { CREW, LEDGER, crewById } from './data';

export interface CrewState { id: string; hp: number; lv: [number, number, number]; cd: [number, number, number]; ko: boolean; }
export interface Job {
  id: string; type: 'bounty' | 'contract' | 'ledger';
  name: string; island: string; reward: number; faction: string; client?: string;
  taken: boolean; done: boolean; failed?: boolean; rival?: string; look?: number;
}
export interface Intel { shipId: number; name: string; bought: boolean; }

export const G = {
  mode: 'title' as 'title' | 'land' | 'sea' | 'deck',
  gold: 120, bank: 0,
  crew: [] as CrewState[],
  active: 0,
  ship: { hp: 300, lv: [1, 1, 1] as [number, number, number] },   // hull, cannons, sails
  heat: 0, heatT: 0,
  fallen: [] as string[],            // ledger rivals already beaten
  jobs: [] as Job[],
  jobsT: 0,                          // when the board was last refreshed
  lastHub: 'gilly',
  stats: { kills: 0, cuts: 0, ships: 0, heists: 0, bounties: 0, contracts: 0, earned: 0, time: 0 },
  flags: {} as Record<string, number | boolean | string>,
  maps: [] as { island: string; x: number; z: number; value: number }[],   // treasure maps
  playTime: 0,
  clock: 9, day: 1,                  // time of day in hours, and the day number
  ended: false,
  seed: 1,
};

// one full day lasts 12 real minutes
export const DAY_SECONDS = 720;
export const isNight = () => G.clock < 5.5 || G.clock > 20;

export const SHIP_HP = [0, 320, 520, 800, 1200];
export const SHIP_CANNONS = [0, 2, 3, 4, 5];
export const SHIP_SPEED = [0, 15, 17.5, 20, 23];
export const SHIP_COST = [0, 0, 2500, 8000, 20000];
export const SKILL_COST = [0, 0, 1500, 6000];

export function crewMax(c: CrewState) {
  const d = crewById(c.id);
  return Math.round(d.hp * (1 + 0.12 * (c.lv[0] + c.lv[1] + c.lv[2] - 3)));
}
export const activeCrew = () => G.crew[G.active];

export function recruit(id: string) {
  if (G.crew.some(c => c.id === id)) return false;
  const c: CrewState = { id, hp: 0, lv: [1, 1, 1], cd: [0, 0, 0], ko: false };
  c.hp = crewMax(c);
  G.crew.push(c);
  return true;
}

export const worth = () => G.gold + G.bank;
export function ledgerRows() {
  const rows = LEDGER.filter(r => !G.fallen.includes(r.id)).map(r => ({ id: r.id, name: r.name, fortune: r.fortune, me: false }));
  rows.push({ id: 'me', name: 'You (' + (crewById(G.crew[0]?.id ?? 'kai').name) + ')', fortune: worth(), me: true });
  rows.sort((a, b) => b.fortune - a.fortune);
  return rows;
}
export const rank = () => ledgerRows().findIndex(r => r.me) + 1;

export function newGame() {
  Object.assign(G, {
    mode: 'land', gold: 120, bank: 0, crew: [], active: 0, ship: { hp: SHIP_HP[1], lv: [1, 1, 1] }, heat: 0, heatT: 0,
    fallen: [], jobs: [], jobsT: -999, lastHub: 'gilly',
    stats: { kills: 0, cuts: 0, ships: 0, heists: 0, bounties: 0, contracts: 0, earned: 0, time: 0 },
    flags: {}, maps: [], playTime: 0, clock: 9, day: 1, ended: false, seed: (Math.random() * 1e9) | 0,
  });
  recruit('kai'); recruit('gill');
}

// ---------- saving ----------
const KEY = 'goldtide_save_v1';
type Cloud = { get(k: string): Promise<unknown>; set(k: string, v: unknown): Promise<void> } | null;
let cloud: Cloud = null;
export function setCloud(c: Cloud) { cloud = c; }

function snapshot() {
  return {
    v: 1, gold: G.gold, bank: G.bank, crew: G.crew.map(c => ({ id: c.id, hp: c.hp, lv: c.lv, ko: c.ko })), active: G.active,
    ship: G.ship, heat: G.heat, fallen: G.fallen, jobs: G.jobs, lastHub: G.lastHub, stats: G.stats, flags: G.flags,
    maps: G.maps, playTime: G.playTime, clock: G.clock, day: G.day, ended: G.ended, seed: G.seed, at: Date.now(),
  };
}
export function save() {
  const s = snapshot();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
  if (cloud) cloud.set('save', s).catch(() => {});
}
function apply(s: any) {
  if (!s || s.v !== 1) return false;
  Object.assign(G, {
    gold: s.gold, bank: s.bank, active: 0, ship: s.ship, heat: s.heat || 0, fallen: s.fallen || [], jobs: s.jobs || [],
    jobsT: -999, lastHub: s.lastHub || 'gilly', stats: s.stats, flags: s.flags || {}, maps: s.maps || [],
    playTime: s.playTime || 0, clock: s.clock ?? 9, day: s.day ?? 1, ended: !!s.ended, seed: s.seed || 1,
  });
  G.crew = (s.crew as any[]).filter(c => CREW.some(d => d.id === c.id)).map(c => ({ id: c.id, hp: c.hp, lv: c.lv, cd: [0, 0, 0], ko: false }));
  for (const c of G.crew) c.hp = Math.max(c.hp, crewMax(c) * 0.5);
  if (!G.crew.length) { recruit('kai'); recruit('gill'); }
  return true;
}
export async function load() {
  let best: any = null;
  try { const t = localStorage.getItem(KEY); if (t) best = JSON.parse(t); } catch (e) { /* ignore */ }
  if (cloud) {
    try { const c: any = await cloud.get('save'); if (c && (!best || (c.at || 0) > (best.at || 0))) best = c; } catch (e) { /* ignore */ }
  }
  return best ? apply(best) : false;
}
export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch (e) { return false; }
}
export async function hasAnySave() {
  if (hasSave()) return true;
  if (cloud) { try { return !!(await cloud.get('save')); } catch (e) { return false; } }
  return false;
}
