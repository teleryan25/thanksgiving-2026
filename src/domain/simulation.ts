/**
 * Full-meal simulation using the PRODUCTION reducer, planner and timers with an injected clock.
 * A simulated cook follows the plan: starts the recommended task, records checkpoints when due,
 * extends tasks that need more time, and confirms completion when the (sampled) real duration has
 * passed. The executed history is then independently verified.
 *
 * Actual durations can differ from the plan: `actualPace` makes hands-on work take raw × factor
 * (e.g. the plan assumes ×1.25 but the cook works at ×1.4), `overrides` force specific durations
 * (a long bake, an extra microwave round) and `interruption` takes the cook away for a while.
 */
import { getEvent, type EventDef } from './events';
import type { TaskDef } from './model';
import { durationScales } from './pace';
import { mulberry32, ovenIdOf, plan, runningEnds, verifyPlan, type Plan } from './scheduler';
import { derive, initialState, planInputFrom, reduce, tasksOf, type Action, type CookState, type Settings } from './state';
import { MINUTE, fmtTime } from './time';

export interface SimOptions {
  /** Event to simulate (default: Thanksgiving, the original suite). */
  event?: EventDef;
  seed?: number;
  /** 'nominal' uses nominal times; 'random' samples within [min, max]; 'max' uses max; 'slow-random'
   * samples hands-on work at raw × U(1.1, 1.5) and passive times within [min, max]. */
  durations: 'nominal' | 'random' | 'max' | 'slow-random';
  /** Hands-on work really takes raw-nominal × this factor (overrides the plan's pace for actual times). */
  actualPace?: number;
  /** Actual duration in minutes for specific tasks. */
  overrides?: Record<string, number>;
  /** The cook is away (paused) for this long at this time; nothing is started or recorded meanwhile. */
  interruption?: { atMs: number; minutes: number };
  startMs?: number;
  turkeyDelayMin?: number;
  targetMs?: number;
  settings?: Partial<Settings>;
  /** Night-before tasks recorded as done the previous evening (default true). */
  nightDone?: boolean;
  /** With nightDone, these night tasks were NOT done (e.g. ['ft-night']). */
  nightMissed?: string[];
  /** Stop after this many plan computations (safety). */
  maxSteps?: number;
  trace?: (line: string) => void;
}

export interface SimResult {
  completed: number;
  total: number;
  dinnerMs: number | null;
  firstProjectionMs: number | null;
  firstPlan: Plan;
  planViolations: string[];
  historyViolations: string[];
  honestyViolations: string[];
  checkpointInterruptions: number;
  /** Check-ins recorded more than 2 minutes after they were due (e.g. during an interruption). */
  missedCheckpoints: string[];
  /** No-wait links that started late in execution (e.g. cook busy because something overran). */
  noWaitGaps: string[];
  /** Dishes whose exposure reached the limit, and whether the app warned (danger) beforehand. */
  exposureBreaches: { dish: string; minutes: number; warnedAt: number | null }[];
  maxExposureMin: number;
  /** Final exposure per dish and the latest time leftovers must be refrigerated. */
  exposures: { dish: string; minutes: number; refrigerateByMs: number | null }[];
  /** Distinct warning texts the cook saw (late, exposure, blocked…). */
  warningsSeen: string[];
  steps: number;
  log: { taskId: string; start: number; end: number }[];
  oven: { taskId: string; ovenId: string; start: number; end: number; tempF: number }[];
  /** The cook's hands-on minutes actually spent (active task spans + lead/tail/check-in estimates). */
  actualActiveMin: number;
  /** The helper's hands-on minutes (not included in actualActiveMin). */
  actualHelperMin: number;
  /** Minutes each hot dish waited between being ready and the meal being served. */
  holdAtServe: { dish: string; minutes: number }[];
  finalPlan: Plan;
  finalState: CookState;
  finalNow: number;
}

/** Start times of still-scheduled tasks, fed back as the next plan's stability hint. */
export function hintFrom(p: Plan): Record<string, number> {
  const h: Record<string, number> = {};
  for (const [id, x] of Object.entries(p.tasks)) if (x.status === 'scheduled' && x.startMs != null) h[id] = x.startMs;
  return h;
}

function actualDuration(t: TaskDef, o: SimOptions, rand: () => number): number {
  const d = t.duration;
  if (o.overrides?.[t.id] != null) return o.overrides[t.id]!;
  const rawNom = t.raw?.duration.nominal ?? d.nominal;
  if (o.durations === 'slow-random' && durationScales(t)) return Math.max(d.min, Math.ceil(rawNom * (1.1 + rand() * 0.4)));
  if (o.actualPace != null && durationScales(t)) return Math.ceil(rawNom * o.actualPace - 1e-9);
  if (o.durations === 'nominal') return d.nominal;
  if (o.durations === 'max') return d.max;
  return Math.round(d.min + rand() * (d.max - d.min));
}

export function runSimulation(opts: SimOptions): SimResult {
  const ev = opts.event ?? getEvent('thanksgiving-2026');
  const rand = mulberry32(opts.seed ?? 1);
  const start = opts.startMs ?? ev.defaults.kitchenStartMs;
  let t = start;
  let state: CookState = initialState('sim', t, ev.id);
  const act = (a: Action) => {
    opts.trace?.(`${fmtTime(t)} ${a.type} ${'taskId' in a ? a.taskId : ''}${'min' in a ? ` ${a.min}` : ''}`);
    state = reduce(state, a, t).state;
  };
  if (opts.settings) act({ type: 'settings', patch: opts.settings });
  if (start !== ev.defaults.kitchenStartMs) act({ type: 'setKitchenStart', ms: start });
  if (opts.targetMs) act({ type: 'setTarget', ms: opts.targetMs });
  const TASKS = tasksOf(state);
  if (opts.nightDone !== false && ev.defaults.nightReleaseMs != null)
    for (const tk of TASKS.filter((x) => x.phase === 'night' && !opts.nightMissed?.includes(x.id))) act({ type: 'complete', taskId: tk.id, retroactiveAt: ev.defaults.nightReleaseMs + 60 * MINUTE, safetyConfirmed: true });
  const actualDur = new Map<string, number>();
  // Pre-sample deterministically in task order so the seed fully determines the run.
  for (const tk of TASKS) actualDur.set(tk.id, actualDuration(tk, opts, rand));
  const turkeyArrives = planInputFrom(state, t).turkeyEtaMs + (opts.turkeyDelayMin ?? 0) * MINUTE;
  const away = opts.interruption ? { from: opts.interruption.atMs, to: opts.interruption.atMs + opts.interruption.minutes * MINUTE } : null;
  let pausedForAway = false;

  const planViolations: string[] = [];
  const honesty: string[] = [];
  const warningsSeen = new Set<string>();
  let firstProjection: number | null = null;
  let firstPlan: Plan | null = null;
  let steps = 0;
  let interruptions = 0;
  let maxExposure = 0;
  const firstDanger = new Map<string, number>();
  const maxSteps = opts.maxSteps ?? 3000;
  let p: Plan = plan(planInputFrom(state, t));

  const finished = () => TASKS.every((tk) => ['done', 'skipped', 'blocked', 'unschedulable'].includes(p.tasks[tk.id]!.status));

  while (steps < maxSteps) {
    const input = { ...planInputFrom(state, t), hint: hintFrom(p) };
    p = plan(input);
    steps++;
    if (firstProjection == null) {
      firstProjection = p.dinnerMs;
      firstPlan = p;
    }
    for (const v of verifyPlan(input, p)) planViolations.push(`${fmtTime(t)} ${v}`);
    for (const w of p.warnings) if (w.level !== 'info') warningsSeen.add(w.text.replace(/\d+ min/g, 'N min').replace(/\d{1,2}:\d{2} [AP]M/g, 'T'));
    // Honesty: never project a task (or the meal) earlier than its minimum allows.
    for (const tk of TASKS) {
      const x = p.tasks[tk.id]!;
      if (x.status === 'running' && x.endMs! < (x.minEndMs ?? 0)) honesty.push(`${tk.id} projected before its minimum`);
      if ((x.status === 'running' || x.status === 'scheduled') && x.endMs! <= t && tk.duration.nominal > 0) honesty.push(`${fmtTime(t)} ${tk.id} projected to end in the past`);
    }
    const finalsPending = TASKS.some((tk) => tk.final && ['scheduled', 'running'].includes(p.tasks[tk.id]!.status));
    if (p.dinnerMs != null && finalsPending && p.dinnerMs <= t) honesty.push(`${fmtTime(t)} meal projected in the past`);
    for (const w of p.warnings) if ((w.code === 'exposure' || w.code === 'discard') && w.level === 'danger' && w.dish && !firstDanger.has(w.dish)) firstDanger.set(w.dish, t);
    if (finished()) break;

    // The cook is away: pause guidance; nothing is started, recorded or completed until they return.
    if (away && t >= away.from && t < away.to) {
      if (!pausedForAway) {
        act({ type: 'pause' });
        pausedForAway = true;
        continue;
      }
      t = Math.max(t + MINUTE, away.to);
      continue;
    }
    if (pausedForAway && away && t >= away.to) {
      act({ type: 'resume' });
      pausedForAway = false;
      continue;
    }

    let acted = false;
    // 1) Check-ins due and completions whose real time has elapsed.
    for (const tk of TASKS) {
      const x = p.tasks[tk.id]!;
      if (x.status !== 'running') continue;
      const s = x.startMs!;
      const realEnd = s + actualDur.get(tk.id)! * MINUTE;
      for (const c of x.checkpoints)
        if (!c.done && c.atMs <= t) {
          if (TASKS.some((o) => o.attention === 'active' && o.id !== tk.id && p.tasks[o.id]!.status === 'running')) interruptions++;
          act({ type: 'checkpoint', taskId: tk.id, checkpointId: c.id });
          acted = true;
        }
      if (t >= realEnd) {
        act({ type: 'complete', taskId: tk.id, safetyConfirmed: true });
        acted = true;
      } else if (x.overdue || x.endMs! <= t + MINUTE) {
        // The cook checks, sees it's not done, and extends by the honest remaining time.
        const pr = derive(state.events, ev.id).progress[tk.id]!;
        const { nomEnd } = runningEnds(tk, pr);
        const remain = Math.floor((realEnd - Math.max(nomEnd, Math.ceil(t / MINUTE) * MINUTE)) / MINUTE);
        if (remain > 0 && nomEnd < realEnd) {
          act({ type: 'extend', taskId: tk.id, min: remain });
          acted = true;
        }
      }
    }
    if (p.tasks['turkey-arrive']?.status === 'scheduled' && t >= turkeyArrives) {
      act({ type: 'complete', taskId: 'turkey-arrive' });
      acted = true;
    }
    if (acted) continue;
    // 2) Start the recommended task if its time has come.
    if (p.recommended && p.recommended !== 'turkey-arrive') {
      act({ type: 'start', taskId: p.recommended, cookware: p.tasks[p.recommended]!.cookware });
      continue;
    }
    // 3) Advance the clock to the next interesting moment.
    const cands: number[] = [];
    for (const tk of TASKS) {
      const x = p.tasks[tk.id]!;
      if (x.status === 'running') {
        cands.push(x.startMs! + actualDur.get(tk.id)! * MINUTE);
        for (const c of x.checkpoints) if (!c.done) cands.push(c.atMs);
        cands.push(x.endMs!);
      }
      if (x.status === 'scheduled' && x.startMs != null) cands.push(x.startMs);
    }
    if (p.tasks['turkey-arrive']?.status === 'scheduled') cands.push(turkeyArrives);
    if (away && away.from > t) cands.push(away.from);
    const next = Math.min(...cands.filter((c) => c > t));
    t = Number.isFinite(next) ? Math.max(t + MINUTE, Math.ceil(next / MINUTE) * MINUTE) : t + MINUTE;
  }

  // ── Verify the executed history ──
  const hist: string[] = [];
  const gaps: string[] = [];
  const missed: string[] = [];
  const log: SimResult['log'] = [];
  const evs = state.events;
  const startAt = new Map<string, number>();
  const endAt = new Map<string, number>();
  for (const e of evs) {
    if (e.type === 'start') startAt.set(e.taskId, e.at);
    if (e.type === 'complete') {
      endAt.set(e.taskId, e.at);
      if (!startAt.has(e.taskId)) startAt.set(e.taskId, e.startedAt ?? e.at);
    }
  }
  let completed = 0;
  let actualActive = 0;
  let actualHelper = 0;
  for (const tk of TASKS) {
    const s = startAt.get(tk.id);
    const e = endAt.get(tk.id);
    if (s == null || e == null) {
      hist.push(`${tk.id} never completed`);
      continue;
    }
    completed++;
    log.push({ taskId: tk.id, start: s, end: e });
    const hands = tk.attention === 'active' ? (e - s) / MINUTE : (tk.lead ?? 0) + (tk.tail ?? 0) + (tk.checkpoints ?? []).reduce((a, c) => a + c.dur, 0);
    if (tk.phase !== 'night') {
      if (tk.owner === 'helper') actualHelper += hands;
      else actualActive += hands;
    }
    if ((e - s) / MINUTE < tk.duration.min) hist.push(`${tk.id} cooked ${(e - s) / MINUTE} min < minimum ${tk.duration.min}`);
    for (const d of tk.deps) {
      const de = endAt.get(d.id);
      if (d.soft && de == null) continue;
      if (de == null || de > s) hist.push(`${tk.id} started before ${d.id} finished`);
      else if (d.lag && de + d.lag * MINUTE > s) hist.push(`${tk.id} started before the ${d.lag}-min minimum after ${d.id}`);
    }
    for (const c of tk.checkpoints ?? []) {
      const ce = evs.find((x) => x.type === 'checkpoint' && x.taskId === tk.id && x.checkpointId === c.id);
      if (!ce) hist.push(`${tk.id} checkpoint ${c.id} never recorded`);
      else if (ce.at - (s + c.at * MINUTE) > 2 * MINUTE) {
        const late = (ce.at - (s + c.at * MINUTE)) / MINUTE;
        const msg = `${tk.id} checkpoint ${c.id} late by ${late} min`;
        // A check-in missed while the cook was away is reported, not a planner error.
        if (away && s + c.at * MINUTE >= away.from - MINUTE && s + c.at * MINUTE < away.to) missed.push(msg);
        else hist.push(msg);
      }
    }
    if (tk.follows) {
      const pe = endAt.get(tk.follows);
      if (pe != null && s - pe > 2 * MINUTE) gaps.push(`${tk.id} started ${(s - pe) / MINUTE} min after ${tk.follows}`);
    }
  }
  // Resource usage minute by minute from actual history (morning only; the night task is alone).
  const settings = state.settings;
  const day = log.filter((l) => TASKS.find((x) => x.id === l.taskId)!.phase !== 'night');
  const tmin = Math.min(...day.map((l) => l.start));
  const tmax = Math.max(...day.map((l) => l.end));
  const racks = Object.fromEntries(ev.ovens.map((o) => [o.id, o.racks]));
  for (let m = tmin; m < tmax; m += MINUTE) {
    let burners = 0;
    const oven = new Map<string, number>();
    let active = 0;
    let helperActive = 0;
    const temps = new Map<string, Set<number>>();
    const ware = new Set<string>();
    for (const l of day) {
      if (m < l.start || m >= l.end) continue;
      const tk = TASKS.find((x) => x.id === l.taskId)!;
      burners += tk.burners ?? 0;
      if (tk.oven) {
        const oid = ovenIdOf(tk);
        oven.set(oid, (oven.get(oid) ?? 0) + tk.oven.slots);
        if (!temps.has(oid)) temps.set(oid, new Set());
        temps.get(oid)!.add(tk.oven.tempF);
        if (settings.ovens?.[oid] === false) hist.push(`${fmtTime(m)} used unavailable oven ${oid}`);
      }
      const se = evs.find((e) => e.type === 'start' && e.taskId === tk.id);
      const used = (se && se.type === 'start' ? se.cookware : undefined) ?? [];
      for (const c of used) {
        if (ware.has(c)) hist.push(`${fmtTime(m)} ${c} used twice`);
        ware.add(c);
        if (settings.cookware[c] === false) hist.push(`${fmtTime(m)} used unavailable ${c}`);
      }
      if (tk.attention === 'active' && !(tk.id === 'turkey-carve' && settings.helperCarvesTurkey) && tk.owner !== 'helper') active++;
      if (tk.attention === 'active' && tk.owner === 'helper') helperActive++;
    }
    if (burners > settings.burners) hist.push(`${fmtTime(m)} ${burners} burners in use`);
    for (const [oid, n] of oven) if (n > (racks[oid] ?? 2)) hist.push(`${fmtTime(m)} oven ${oid} over capacity`);
    for (const [oid, ts] of temps) if (ts.size > 1) hist.push(`${fmtTime(m)} oven ${oid} at two temperatures`);
    if (active > 1) hist.push(`${fmtTime(m)} two hands-on tasks at once`);
    if (helperActive > 1) hist.push(`${fmtTime(m)} helper has two hands-on tasks at once`);
  }
  const finals = TASKS.filter((tk) => tk.final).map((tk) => endAt.get(tk.id) ?? 0);
  const dinner = finals.length ? Math.max(...finals) : null;
  const finalPlan = plan(planInputFrom(state, t));
  if (finalPlan.dinnerMs !== dinner) honesty.push(`final projection ${finalPlan.dinnerMs && fmtTime(finalPlan.dinnerMs)} ≠ actual ${dinner && fmtTime(dinner)}`);
  for (const e of finalPlan.exposures) maxExposure = Math.max(maxExposure, e.projectedMin);
  return {
    completed,
    total: TASKS.length,
    dinnerMs: dinner,
    firstProjectionMs: firstProjection,
    firstPlan: firstPlan ?? finalPlan,
    planViolations: [...new Set(planViolations)],
    historyViolations: [...new Set(hist)],
    honestyViolations: [...new Set(honesty)],
    checkpointInterruptions: interruptions,
    missedCheckpoints: missed,
    noWaitGaps: gaps,
    exposureBreaches: finalPlan.exposures.filter((e) => e.projectedMin >= e.limitMin).map((e) => ({ dish: e.dish, minutes: e.projectedMin, warnedAt: firstDanger.get(e.dish) ?? null })),
    maxExposureMin: maxExposure,
    exposures: finalPlan.exposures.map((e) => ({ dish: e.dish, minutes: e.projectedMin, refrigerateByMs: e.refrigerateByMs })),
    warningsSeen: [...warningsSeen],
    steps,
    log,
    oven: log
      .filter((l) => TASKS.find((x) => x.id === l.taskId)!.oven)
      .map((l) => {
        const tk = TASKS.find((x) => x.id === l.taskId)!;
        return { ...l, ovenId: ovenIdOf(tk), tempF: tk.oven!.tempF };
      }),
    actualActiveMin: Math.round(actualActive),
    actualHelperMin: Math.round(actualHelper),
    holdAtServe: TASKS.filter((tk) => tk.final && ev.dishes.find((d) => d.id === tk.dish)?.serveHot && endAt.has(tk.id) && dinner != null).map((tk) => ({ dish: tk.dish, minutes: Math.round((dinner! - endAt.get(tk.id)!) / MINUTE) })),
    finalPlan,
    finalState: state,
    finalNow: t,
  };
}
