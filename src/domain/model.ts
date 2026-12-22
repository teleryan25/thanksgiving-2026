import type { Qty, Unit } from './units';

/** Dish ids are event-specific ('kitchen' is the shared pseudo-dish for oven/workspace tasks). */
export type DishId = string;

export type ShopCategory =
  | 'Produce'
  | 'Meat'
  | 'Dairy & Eggs'
  | 'Bakery'
  | 'Canned & Jarred'
  | 'Frozen'
  | 'Baking & Pantry'
  | 'Spices & Seasonings'
  | 'Beverages'
  | 'Supplies';

export interface Ingredient {
  id: string;
  name: string;
  category: ShopCategory;
  /** Units this ingredient may be measured in. Usages in other units are a validation error. */
  units: Unit[];
  /** 'drained' means quantities are drained weight; 'raw' means as purchased. */
  form?: 'drained' | 'raw' | 'frozen' | 'packed';
  /** Shopping line this ingredient rolls up into (e.g. orange juice + zest → oranges). */
  shopAs?: string;
  shopNote?: string;
  /** Known purchased inventory, if the plan depends on a count. */
  inventory?: Qty;
  broughtBy?: string;
  /** Purchase/package advice (a planning estimate — not a verified checkout price or package size). */
  buy?: string;
  /** Not a grocery item (e.g. tap water). */
  noShop?: boolean;
  /** Possible local-availability problem worth checking before shopping (never assumed from online listings). */
  sourcing?: string;
}

export interface Usage {
  ing: string;
  qty?: Qty;
  /** What this portion is for, e.g. "sauce", "topping", "grease". Used to reconcile divided allocations. */
  purpose: string;
  optional?: boolean;
  upTo?: boolean;
  toTaste?: boolean;
  /** Prep usages (chopping, measuring) describe the same food again; they are excluded from totals. */
  prep?: boolean;
  /** Alternate measure shown in parentheses, e.g. "250 g". Display only; totals use `qty`. */
  alt?: string;
}

export interface Step {
  /** Instruction text. `{n}` renders the exact quantity of uses[n]. */
  text: string;
  uses?: Usage[];
  hint?: string;
}

export type Attention = 'active' | 'passive' | 'periodic' | 'external';

export interface Duration {
  min: number;
  nominal: number;
  max: number;
}

export interface Checkpoint {
  id: string;
  /** Minutes after task start. */
  at: number;
  /** Minutes of hands-on cook time it needs. */
  dur: number;
  label: string;
  text: string;
}

/** A cookware requirement: a single id, or any one of several alternatives. */
export type CookwareReq = string | string[];

export interface Dep {
  id: string;
  /** Ordering-only link: ignored if the prerequisite is skipped/blocked. */
  soft?: boolean;
  /** Minimum minutes that must pass after the prerequisite ends (e.g. a 4-hour refrigerated soak). */
  lag?: number;
}

export interface TaskDef {
  id: string;
  dish: DishId;
  title: string;
  kind: 'prep' | 'stove' | 'oven' | 'oven-transition' | 'rest' | 'external' | 'milestone';
  attention: Attention;
  duration: Duration;
  /** Hands-on minutes at the start / end of a passive or periodic task. */
  lead?: number;
  tail?: number;
  checkpoints?: Checkpoint[];
  deps: Dep[];
  /** Oven requirement. `id` names the oven (default: the event's first oven). */
  oven?: { tempF: number; slots: 1 | 2; id?: string };
  ovenTransitionTo?: number;
  burners?: number;
  cookware?: CookwareReq[];
  /** 'asap' tasks run as early as possible; 'jit' tasks are pushed late so hot food finishes near dinner. */
  timing: 'asap' | 'jit';
  heat?: string;
  equipment: string[];
  steps: Step[];
  cues: string[];
  troubleshooting: string[];
  /** Completion requires the cook to confirm this (e.g. oven thermometer reading). */
  confirm?: string;
  /** Food-safety temperature required at completion. */
  safety?: { tempF: number; what: string };
  /** Never plan or accept less than duration.min without explicit confirmation. */
  enforceMin?: boolean;
  /** Food is actively heated during this task (stove/oven) — subtracted from room-temp exposure. */
  heating?: boolean;
  /** Create a timer when started. Timer expiry never means done. */
  timer?: string;
  extendOptions?: number[];
  /** Last task for a dish: its end is when the dish is ready to serve. */
  final?: boolean;
  /** Hard lower bound: never finish more than this many minutes before the dinner target. */
  finishWithinOfDinner?: number;
  /** Soft priority: prefer finishing at least this many minutes before the dinner target. */
  preferDoneBeforeDinner?: number;
  /** Higher = should finish closer to dinner. */
  serveCloseness?: number;
  /** Released no earlier than turkey ETA. */
  release?: 'turkeyEta';
  /** Who does it. Tasks owned by 'helper' don't use the cook. */
  owner?: 'cook' | 'helper';
  /** No-wait link: this task must start the moment that task (also a dependency) ends. */
  follows?: string;
  /** Skipping requires explicit unsafe confirmation. */
  critical?: boolean;
  /**
   * How the cook's pace factor applies. 'scale' (default for hands-on prep): duration is the cook's own
   * work. 'fixed': the time is set by heat/chemistry (browning, scrambling) — only lead/tail/check-in
   * minutes scale. Passive durations never scale.
   */
  pace?: 'scale' | 'fixed';
  /** 'night': done the evening before (released at the event's night window, not the morning start). */
  phase?: 'night';
  /** Recorded when pace was applied: the unscaled numbers, for honest display. */
  raw?: { duration: Duration; lead?: number; tail?: number; checkpointDur?: number[] };
}

export interface DishLine {
  ing: string;
  parts: Usage[];
}

export interface Dish {
  id: DishId;
  name: string;
  short: string;
  serveHot: boolean;
  /** Ready this many minutes before dinner without a holding warning. */
  holdOkMin: number;
  /** Room-temperature exposure: starts when the first of `from` (cooked perishables) ends, stops at end of `until` (default: serving).
   * `fridge` lists [a, b] pairs: the food is refrigerated from the end of task a until the first of b starts (not exposure). */
  exposure?: { from: string[]; until?: string; fridge?: [string, string | string[]][] };
  lines: DishLine[];
  equipment: string[];
  notes: string[];
  /** Material issues found in the provided recipe — flagged, not silently changed. */
  flags: string[];
  /** Technique explanations shown with the recipe. */
  explain: { title: string; body: string }[];
  /** Provenance of an adapted published recipe. Ratings are historical publisher-reported votes, not tests. */
  source?: { publisher: string; url: string; rating?: number; votes?: number; note?: string };
  /** Planning adaptations made to the source (scaling, added items). None are physically tested. */
  adaptations?: string[];
  yield?: string;
}

export interface Cookware {
  id: string;
  name: string;
  note?: string;
  /** Availability before the cook confirms it in Settings (default true). */
  defaultAvailable?: boolean;
  /** Needs to be bought or verified (shown in shopping supplies). */
  toBuy?: boolean;
}
