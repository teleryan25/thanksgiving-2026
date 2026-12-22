import { COOKWARE, DISHES, TASKS } from './recipes';
import type { PlanInput, PlanSettings } from './scheduler';
import { DEFAULT_KITCHEN_START, DEFAULT_TARGET, DEFAULT_TURKEY_ETA } from './time';

export function defaultSettings(): PlanSettings {
  return { burners: 4, cookware: Object.fromEntries(COOKWARE.map((c) => [c.id, true])), helperCarvesTurkey: false, hotRoom: false };
}

/** A fresh baseline planning input at the kitchen start time. */
export function baselineInput(over: Partial<PlanInput> = {}): PlanInput {
  return {
    tasks: TASKS,
    dishes: DISHES,
    progress: {},
    nowMs: DEFAULT_KITCHEN_START,
    kitchenStartMs: DEFAULT_KITCHEN_START,
    targetMs: DEFAULT_TARGET,
    turkeyEtaMs: DEFAULT_TURKEY_ETA,
    paused: false,
    settings: defaultSettings(),
    ...over,
  };
}

// ───────────────────────────── Event-aware fixtures ─────────────────────────────
import { defaultCookware, eventAt, ovenRacks, resolveTasks, helperWindow, type EventDef } from './events';
import type { TaskProgress } from './scheduler';

export function eventPlanSettings(ev: EventDef, over: Partial<PlanSettings> = {}): PlanSettings {
  return { burners: 4, cookware: defaultCookware(ev), helperCarvesTurkey: false, hotRoom: false, pace: ev.defaults.pace, ovens: {}, ...over, ...(over.cookware ? { cookware: { ...defaultCookware(ev), ...over.cookware } } : {}) };
}

/** Night-before tasks recorded as done the previous evening (the nominal baseline assumption). */
export function nightDoneProgress(ev: EventDef, tasks = resolveTasks(ev, eventPlanSettings(ev))): Record<string, TaskProgress> {
  const out: Record<string, TaskProgress> = {};
  for (const t of tasks)
    if (t.phase === 'night') {
      const start = eventAt(ev, 19, 30, -1);
      out[t.id] = { startedAt: start, completedAt: start + t.duration.nominal * 60_000 };
    }
  return out;
}

/** Baseline planning input for an event at its kitchen start (night prep done unless told otherwise). */
export function eventBaselineInput(ev: EventDef, over: Partial<PlanInput> = {}, opts: { nightDone?: boolean } = {}): PlanInput {
  const settings = over.settings ?? eventPlanSettings(ev);
  const tasks = over.tasks ?? resolveTasks(ev, settings);
  const ks = over.kitchenStartMs ?? ev.defaults.kitchenStartMs;
  return {
    tasks,
    dishes: ev.dishes,
    progress: opts.nightDone === false ? {} : nightDoneProgress(ev, tasks),
    nowMs: ks,
    kitchenStartMs: ks,
    targetMs: ev.defaults.targetMs,
    turkeyEtaMs: ev.defaults.turkeyEtaMs ?? ev.defaults.targetMs,
    paused: false,
    settings,
    ovenRacks: ovenRacks(ev),
    ...(ev.defaults.nightReleaseMs != null ? { nightReleaseMs: ev.defaults.nightReleaseMs, morningReleaseMs: ks } : {}),
    overrunMode: ev.overrunMode,
    ...(ev.exposureWarnMin != null ? { exposureWarnMin: ev.exposureWarnMin } : {}),
    acceptableLateMin: ev.defaults.acceptableLateMin,
    mealLabel: ev.meal,
    ...(helperWindow(ev, settings.cookware, over.targetMs ?? ev.defaults.targetMs) ? { helperWindow: helperWindow(ev, settings.cookware, over.targetMs ?? ev.defaults.targetMs)! } : {}),
    safetyFirst: ev.id !== 'thanksgiving-2026',
    ...over,
  };
}
