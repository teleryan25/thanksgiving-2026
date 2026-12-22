/**
 * Event registry. Each event carries its own dataset, defaults, ovens, storage keys and food-safety
 * notes, so settings, progress, timers and shopping checks never mix between events.
 */
import { XMAS_COOKWARE, XMAS_DATA_VERSION, XMAS_DISHES, XMAS_EQUIPMENT, XMAS_INGREDIENTS, XMAS_ON_DEMAND, XMAS_SHOP_GROUPS, XMAS_SUPPLIES, allChristmasTaskIds, christmasTasks, christmasVariant } from './christmas';
import type { Cookware, Dish, Ingredient, TaskDef } from './model';
import { applyPace } from './pace';
import { COOKWARE, DATA_VERSION, DISHES, EQUIPMENT_LIST, INGREDIENTS, OVEN_PHASES, SHOP_GROUPS, TASKS } from './recipes';
import type { PlanSettings } from './scheduler';
import { chicagoTime } from './time';

export type EventId = 'christmas-2026' | 'thanksgiving-2026';
export const EVENT_IDS: EventId[] = ['christmas-2026', 'thanksgiving-2026'];
export const DEFAULT_EVENT: EventId = 'christmas-2026';

export interface Catalog {
  ingredients: Ingredient[];
  dishes: Dish[];
  shopGroups: Record<string, { name: string; category: Ingredient['category']; note: string }>;
}

export interface EventDef extends Catalog {
  id: EventId;
  name: string;
  short: string;
  /** "Dinner" / "Brunch" — the meal word used in the UI. */
  meal: string;
  emoji: string;
  date: { year: number; month: number; day: number };
  dataVersion: string;
  defaults: {
    kitchenStartMs: number;
    targetMs: number;
    acceptableLateMin: number;
    turkeyEtaMs?: number;
    pace: number;
    /** Night-before window start (Christmas Eve prep). */
    nightReleaseMs?: number;
    /** The kitchen may not start earlier than this (a fixed constraint from the cook). */
    earliestStartMs?: number;
  };
  ovens: { id: string; name: string; racks: number }[];
  cookware: Cookware[];
  equipmentList: string[];
  supplies: string[];
  recipeOrder: string[];
  foodSafety: string[];
  foodSafetySources: string[];
  onDemand: TaskDef[];
  allTaskIds: Set<string>;
  requiredSafety: [string, number][];
  ovenPhases(s: Pick<PlanSettings, 'cookware' | 'ovens'>): Record<string, number[]>;
  /** The task graph for this kitchen setup, before pace is applied. */
  variantTasks(s: Pick<PlanSettings, 'cookware' | 'ovens'>): TaskDef[];
  overrunMode: 'minute' | 'realistic';
  exposureWarnMin?: number;
  hasTurkey: boolean;
  storageKeys: { live: string; sim: string };
  intro: string;
  budgetNote?: string;
  /** Short planning notes shown before the event. */
  planningNotes: string[];
}

export const eventAt = (ev: EventDef, h: number, mi: number, dayOffset = 0): number => chicagoTime(ev.date.year, ev.date.month, ev.date.day + dayOffset, h, mi);

const TG_DATE = { year: 2026, month: 11, day: 26 };
const XM_DATE = { year: 2026, month: 12, day: 25 };
const tg = (h: number, m: number) => chicagoTime(TG_DATE.year, TG_DATE.month, TG_DATE.day, h, m);
const xm = (h: number, m: number, dayOffset = 0) => chicagoTime(XM_DATE.year, XM_DATE.month, XM_DATE.day + dayOffset, h, m);

/** Christmas kitchen start: fixed by the cook. 7:30 AM is both the default and the earliest allowed start. */
export const XMAS_START: [number, number] = [7, 30];
export const XMAS_SPEC_DRAFT_START: [number, number] = [7, 15];

const TG_FOOD_SAFETY = [
  'Sausage: 160°F. Sweet potato casserole: 160°F (contains egg). Stuffing center and turkey: 165°F.',
  'Use an instant-read thermometer; a timer going off never means food is done.',
  'Cooked food: no more than 2 hours total at room temperature (1 hour if the room is above 90°F), counting time before and after serving.',
  'Nothing is "held hot" unless you measure it at 140°F or above. Counter rests are fine but food cools.',
  'Refrigerate leftovers in shallow containers promptly. Reheat leftovers to 165°F.',
  'Never taste anything containing raw egg. Wash hands and tools after handling raw egg or raw sausage.',
  'Glass dishes: avoid thermal shock — no cold dish into a hot oven, no hot dish on a wet or cold surface.',
];

const XM_FOOD_SAFETY = [
  'Ground pork sausage: 160°F. French toast (egg custard) center: 160°F. Scrambled eggs: cook until set and moist with no liquid egg left.',
  'Use an instant-read thermometer; a timer going off never means food is done.',
  'Refrigerator at 40°F or colder. Put cut fruit, milk, sour cream, the custard dish and the thawing hash browns back in the fridge promptly.',
  'Raw pork, raw bacon and raw egg never touch ready-to-eat food or tools without washing first. Wash hands after handling them.',
  'Nothing counts as “held hot” unless you measure it at 140°F or above. Otherwise the app counts its time out: a warning at 90 minutes, 2 hours maximum (1 hour if the room is above 90°F). Pausing the app does not pause this clock.',
  'Refrigerate leftovers in shallow containers within that limit. Reheat leftovers to 165°F.',
  'Glass dish: follow the maker’s fridge-to-oven guidance; never cold glass into a hot oven unless the maker allows it, never hot glass on a wet or cold surface.',
];

const XM_SOURCES = [
  'https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures',
  'https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely',
  'https://ask.fsis.usda.gov/article/What-is-the-Danger-Zone',
];

export const THANKSGIVING: EventDef = {
  id: 'thanksgiving-2026',
  name: 'Thanksgiving 2026',
  short: 'Thanksgiving',
  meal: 'Dinner',
  emoji: '🦃',
  date: TG_DATE,
  dataVersion: DATA_VERSION,
  defaults: { kitchenStartMs: tg(8, 0), targetMs: tg(13, 0), acceptableLateMin: 15, turkeyEtaMs: tg(12, 30), pace: 1 },
  ovens: [{ id: 'main', name: 'Oven', racks: 2 }],
  ingredients: INGREDIENTS,
  dishes: DISHES,
  shopGroups: SHOP_GROUPS,
  cookware: COOKWARE,
  equipmentList: EQUIPMENT_LIST,
  supplies: [],
  recipeOrder: ['compote', 'stuffing', 'mash', 'sweetpotato', 'greenbeans', 'mac', 'corn', 'gravy', 'turkey', 'bread'],
  foodSafety: TG_FOOD_SAFETY,
  foodSafetySources: [],
  onDemand: [],
  allTaskIds: new Set(TASKS.map((t) => t.id)),
  requiredSafety: [
    ['stuffing-cook-sausage', 160],
    ['sp-bake', 160],
    ['stuffing-bake', 165],
    ['turkey-check', 165],
  ],
  ovenPhases: () => ({ main: [...OVEN_PHASES] }),
  variantTasks: () => TASKS,
  overrunMode: 'minute',
  hasTurkey: true,
  storageKeys: { live: 'tcc:state:live', sim: 'tcc:state:sim' },
  intro: 'Start 8:00 AM · Dinner 1:00 PM (1:15 acceptable) · One oven, two racks · Devin brings the smoked turkey (ETA 12:30) and Parmesan bread.',
  planningNotes: [],
};

export const CHRISTMAS: EventDef = {
  id: 'christmas-2026',
  name: 'Christmas Brunch 2026',
  short: 'Christmas Brunch',
  meal: 'Brunch',
  emoji: '🎄',
  date: XM_DATE,
  dataVersion: XMAS_DATA_VERSION,
  defaults: {
    kitchenStartMs: xm(...XMAS_START),
    earliestStartMs: xm(...XMAS_START),
    targetMs: xm(11, 0),
    acceptableLateMin: 15,
    pace: 1.25,
    nightReleaseMs: xm(19, 0, -1),
  },
  ovens: [
    { id: 'A', name: 'Oven A', racks: 2 },
    { id: 'B', name: 'Oven B', racks: 2 },
  ],
  ingredients: XMAS_INGREDIENTS,
  dishes: XMAS_DISHES,
  shopGroups: XMAS_SHOP_GROUPS,
  cookware: XMAS_COOKWARE,
  equipmentList: XMAS_EQUIPMENT,
  supplies: XMAS_SUPPLIES,
  recipeOrder: ['frenchtoast', 'biscuits', 'gravy', 'eggs', 'hashbrown', 'bacon', 'cinnbutter', 'fruit', 'punch', 'lattes', 'coffee'],
  foodSafety: XM_FOOD_SAFETY,
  foodSafetySources: XM_SOURCES,
  onDemand: XMAS_ON_DEMAND,
  allTaskIds: allChristmasTaskIds(),
  requiredSafety: [
    ['gravy-brown', 160],
    ['ft-bake', 160],
  ],
  ovenPhases: (s) => {
    const v = christmasVariant(s.cookware, s.ovens);
    if (v.ovens.length >= 2) return { [v.ovens[0]!]: [350], [v.ovens[1]!]: [325, 375] };
    return { [v.ovens[0]!]: [325, 350, 375] };
  },
  variantTasks: (s) => christmasTasks(christmasVariant(s.cookware, s.ovens)),
  overrunMode: 'realistic',
  exposureWarnMin: 90,
  hasTurkey: false,
  storageKeys: { live: 'hcc:christmas-2026:live', sim: 'hcc:christmas-2026:sim' },
  intro: 'Fri Dec 25 2026 · Kitchen from 7:30 AM · Brunch 11:00 AM (11:15 acceptable) · Six diners plus leftovers · Ryan, with Indra for the final 90 minutes · Ovens A and B (two racks each) · Four burners · Christmas Eve: ~25 min (French toast prep, thaw hash browns).',
  budgetNote: 'Grocery budget goal about $100–150 — a goal, not a verified checkout price.',
  planningNotes: [
    'Kitchen starts at 7:30 AM (fixed). Pace is Relaxed (×1.25 on hands-on work) — a planning assumption, not a measurement.',
    'Default plan: Indra helps for the final 90 minutes (brunch about 11:03, about an hour of slack for Ryan). Ryan alone forecasts about 11:20–11:30; switch in Settings → Indra.',
    'Christmas Eve: French toast prep plus moving the hash browns to the fridge (about 25 minutes in all).',
    'Drinks (lattes, plain coffee) are on demand and kept off the meal’s critical path.',
  ],
};

export const EVENTS: Record<EventId, EventDef> = { 'christmas-2026': CHRISTMAS, 'thanksgiving-2026': THANKSGIVING };

export function isEventId(x: unknown): x is EventId {
  return typeof x === 'string' && (EVENT_IDS as string[]).includes(x);
}
export function getEvent(id: EventId | string | undefined): EventDef {
  return isEventId(id) ? EVENTS[id] : EVENTS[DEFAULT_EVENT];
}

const memo = new Map<string, TaskDef[]>();
/** The paced task list the planner, reducer and UI all use for this event and kitchen setup. */
export function resolveTasks(ev: EventDef, s: Pick<PlanSettings, 'cookware' | 'ovens' | 'pace'>): TaskDef[] {
  const pace = s.pace ?? ev.defaults.pace;
  const key = `${ev.id}|${pace}|${JSON.stringify(s.cookware)}|${JSON.stringify(s.ovens ?? {})}`;
  let t = memo.get(key);
  if (!t) {
    t = applyPace(ev.variantTasks(s), pace);
    if (memo.size > 64) memo.clear();
    memo.set(key, t);
  }
  return t;
}

/** Indra's availability: she arrives for the final 90 minutes, or at 8:30, and stays through brunch however late it is. */
export function helperWindow(ev: EventDef, cookware: Record<string, boolean>, targetMs: number): [number, number] | undefined {
  if (ev.id !== 'christmas-2026') return undefined;
  const until = targetMs + 8 * 60 * 60_000;
  if (cookware.indraMore === true) return [Math.min(eventAt(ev, 8, 30), targetMs - 90 * 60_000), until];
  if (cookware.indraLate === true) return [targetMs - 90 * 60_000, until];
  return undefined;
}

export function defaultCookware(ev: EventDef): Record<string, boolean> {
  return Object.fromEntries(ev.cookware.map((c) => [c.id, c.defaultAvailable !== false]));
}

export function ovenRacks(ev: EventDef): Record<string, number> {
  return Object.fromEntries(ev.ovens.map((o) => [o.id, o.racks]));
}
