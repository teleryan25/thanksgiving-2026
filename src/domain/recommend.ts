/**
 * Start-time recommendation using the PRODUCTION scheduler. Plans forward from each candidate start and
 * backward from the serve time; never compresses work, shortens cooking or removes buffers.
 */
import { eventAt, type EventDef } from './events';
import { eventBaselineInput, eventPlanSettings } from './fixtures';
import type { PlanSettings } from './scheduler';
import { plan } from './scheduler';
import { MINUTE } from './time';

export const RECOMMEND_CRITERIA = { maxUtilizationPre: 0.8, minFlexMin: 15 } as const;

export interface StartTrial {
  startMs: number;
  serveMs: number | null;
  lateMin: number;
  activeMin: number;
  activeRawMin: number;
  utilization: number;
  utilizationPre: number;
  flexMin: number;
  idleMin: number;
  dangers: number;
  maxExposureMin: number;
  meets: boolean;
  reasons: string[];
}

export function trialAt(ev: EventDef, startMs: number, settings: PlanSettings = eventPlanSettings(ev), serveBy = ev.defaults.targetMs): StartTrial {
  const input = eventBaselineInput(ev, { kitchenStartMs: startMs, nowMs: startMs, settings, ...(ev.defaults.nightReleaseMs != null ? { morningReleaseMs: startMs } : {}) });
  const p = plan(input);
  const dangers = p.warnings.filter((w) => w.level === 'danger' && w.code !== 'late').length;
  const reasons: string[] = [];
  if (p.dinnerMs == null || p.status === 'blocked') reasons.push('cannot be scheduled');
  else if (p.dinnerMs > serveBy) reasons.push(`serves ${p.lateMin} min after the target`);
  if (p.stats.utilizationPre > RECOMMEND_CRITERIA.maxUtilizationPre) reasons.push(`hands-on ${Math.round(p.stats.utilizationPre * 100)}% before the final 30 min (> ${RECOMMEND_CRITERIA.maxUtilizationPre * 100}%)`);
  if (p.stats.flexMin < RECOMMEND_CRITERIA.minFlexMin) reasons.push(`only ${p.stats.flexMin} min of usable flex (< ${RECOMMEND_CRITERIA.minFlexMin})`);
  if (dangers) reasons.push(`${dangers} food-safety danger warning(s)`);
  return {
    startMs,
    serveMs: p.dinnerMs,
    lateMin: p.lateMin,
    activeMin: p.stats.activeMin,
    activeRawMin: p.stats.activeRawMin,
    utilization: p.stats.utilization,
    utilizationPre: p.stats.utilizationPre,
    flexMin: p.stats.flexMin,
    idleMin: p.stats.idleMin,
    dangers,
    maxExposureMin: Math.max(0, ...p.exposures.map((e) => e.projectedMin)),
    meets: reasons.length === 0,
    reasons,
  };
}

export interface Recommendation {
  recommended: StartTrial | null;
  trials: StartTrial[];
  /** Earliest serve time any trial reached (the target if it is reachable). */
  bestServeMs: number | null;
  /** False when no start time reaches the target: the honest forecast is `bestServeMs`. */
  targetReachable: boolean;
}

/**
 * Sweep starts in 15-minute steps from `latest` back to `earliest`. The recommendation is the latest
 * start that reaches the best achievable serve time (the target, if any start reaches it) with ≤ 80%
 * hands-on before the final service window, ≥ 15 min usable flex and no food-safety danger. Starting
 * earlier never compresses work: if the target is unreachable, the result says so.
 */
export function recommendStart(
  ev: EventDef,
  settings: PlanSettings = eventPlanSettings(ev),
  latest: [number, number] = [7, 15],
  earliest: [number, number] = [3, 30],
): Recommendation {
  const lo = eventAt(ev, ...earliest);
  const starts: number[] = [];
  for (let t = eventAt(ev, ...latest); t >= lo; t -= 15 * MINUTE) starts.push(t);
  const first = starts.map((t) => trialAt(ev, t, settings));
  const serves = first.filter((x) => x.dangers === 0 && x.serveMs != null).map((x) => x.serveMs!);
  const bestServeMs = serves.length ? Math.min(...serves) : null;
  const targetReachable = bestServeMs != null && bestServeMs <= ev.defaults.targetMs;
  const serveBy = targetReachable || bestServeMs == null ? ev.defaults.targetMs : bestServeMs;
  const trials = serveBy === ev.defaults.targetMs ? first : starts.map((t) => trialAt(ev, t, settings, serveBy));
  return { recommended: trials.find((x) => x.meets) ?? null, trials, bestServeMs, targetReachable };
}
