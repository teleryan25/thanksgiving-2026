/**
 * Observed pace (optional learning). Compares the cook's ACTUAL elapsed time on completed hands-on prep
 * tasks with the recipe-baseline minutes. It never changes the plan by itself: the UI shows the
 * observation and the cook explicitly accepts (sets the pace) or dismisses it.
 *
 * Excluded: simulation data, passive/periodic waits, heat-bound stove tasks, tasks finished early with
 * an override, tasks recorded afterwards, time spent paused, and anything before a pace-history reset.
 */
import type { TaskDef } from './model';
import { PACE_OPTIONS, durationScales } from './pace';
import type { CookState } from './state';
import { MINUTE } from './time';

export interface PaceSample {
  taskId: string;
  title: string;
  rawMin: number;
  actualMin: number;
  ratio: number;
}

export interface PaceInsight {
  samples: PaceSample[];
  /** Median actual ÷ recipe-baseline ratio, or null with too few samples. */
  observed: number | null;
  planned: number;
  /** Pace option closest to the observation, if it differs from the current setting. */
  suggestion: number | null;
  /** The cook already dismissed a suggestion based on these samples. */
  dismissed: boolean;
}

export const MIN_PACE_SAMPLES = 3;

export function paceInsight(state: CookState, tasks: TaskDef[]): PaceInsight {
  const planned = state.settings.pace;
  const empty: PaceInsight = { samples: [], observed: null, planned, suggestion: null, dismissed: false };
  if (state.namespace !== 'live') return empty;
  const resetAt = state.settings.paceHistoryResetAt ?? Number.NEGATIVE_INFINITY;
  const pauses: [number, number][] = [];
  let pausedAt: number | null = null;
  for (const e of state.events) {
    if (e.type === 'pause') pausedAt = e.at;
    if (e.type === 'resume' && pausedAt != null) {
      pauses.push([pausedAt, e.at]);
      pausedAt = null;
    }
  }
  if (pausedAt != null) pauses.push([pausedAt, Number.POSITIVE_INFINITY]);
  const starts = new Map<string, number>();
  const samples: PaceSample[] = [];
  let lastAt = Number.NEGATIVE_INFINITY;
  for (const e of state.events) {
    if (e.type === 'start') starts.set(e.taskId, e.at);
    if (e.type !== 'complete' || e.earlyConfirmed || e.startedAt != null) continue;
    const s = starts.get(e.taskId);
    const def = tasks.find((t) => t.id === e.taskId);
    if (s == null || !def || !durationScales(def) || s < resetAt) continue;
    let ms = e.at - s;
    for (const [a, b] of pauses) ms -= Math.max(0, Math.min(e.at, b) - Math.max(s, a));
    const rawMin = def.raw?.duration.nominal ?? def.duration.nominal;
    const actualMin = ms / MINUTE;
    if (rawMin <= 0 || actualMin <= 0) continue;
    samples.push({ taskId: def.id, title: def.title, rawMin, actualMin: Math.round(actualMin * 10) / 10, ratio: actualMin / rawMin });
    lastAt = Math.max(lastAt, e.at);
  }
  if (samples.length < MIN_PACE_SAMPLES) return { ...empty, samples };
  const sorted = samples.map((x) => x.ratio).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const observed = sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  let nearest: number = PACE_OPTIONS[0].value;
  for (const o of PACE_OPTIONS) if (Math.abs(o.value - observed) < Math.abs(nearest - observed)) nearest = o.value;
  const suggestion = Math.abs(nearest - planned) < 1e-9 ? null : nearest;
  const dismissed = (state.settings.paceSuggestionDismissedAt ?? Number.NEGATIVE_INFINITY) >= lastAt;
  return { samples, observed, planned, suggestion, dismissed };
}
