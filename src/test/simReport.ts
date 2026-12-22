import { expect } from 'vitest';
import { CHRISTMAS } from '../domain/events';
import { runSimulation, type SimOptions } from '../domain/simulation';
import type { SimResult } from '../domain/simulation';
import { MINUTE, fmtTime } from '../domain/time';

const TARGET = CHRISTMAS.defaults.targetMs;

/** One-line scenario report: planned vs actual, hands-on load, flex, exposures, warnings, violations. */
export function report(name: string, r: SimResult): string {
  const s = r.firstPlan.stats;
  const exp = r.exposures.map((e) => `${e.dish}:${e.minutes}${e.refrigerateByMs ? `→fridge by ${fmtTime(e.refrigerateByMs)}` : ''}`).join(' ');
  const line =
    `[xsim] ${name}: ${r.completed}/${r.total} done | planned ${s.startMs ? fmtTime(s.startMs) : '—'}→${r.firstProjectionMs ? fmtTime(r.firstProjectionMs) : '—'} | actual serve ${r.dinnerMs ? fmtTime(r.dinnerMs) : '—'}` +
    ` (${r.dinnerMs ? Math.round((r.dinnerMs - TARGET) / MINUTE) : '?'} min vs 11:00) | Ryan planned ${s.activeMin} (raw ${s.activeRawMin}) actual ${r.actualActiveMin} | Indra planned ${s.helperMin} actual ${r.actualHelperMin}` +
    ` | hold at serve ${r.holdAtServe.map((h) => `${h.dish}:${h.minutes}`).join(' ')}` +
    ` | util ${Math.round(s.utilization * 100)}% pre-service ${Math.round(s.utilizationPre * 100)}% | idle ${s.idleMin} flex ${s.flexMin}` +
    ` | max exposure ${r.maxExposureMin} | ${exp} | warnings ${r.warningsSeen.length} | violations plan/history/honesty ${r.planViolations.length}/${r.historyViolations.length}/${r.honestyViolations.length}` +
    ` | no-wait gaps ${r.noWaitGaps.length} missed check-ins ${r.missedCheckpoints.length}`;
  // eslint-disable-next-line no-console
  console.log(line);
  return line;
}


const ev = CHRISTMAS;
export const STAFF = { alone: { indraLate: false, indraMore: false }, late: { indraLate: true }, more: { indraMore: true } } as const;

export function sim(name: string, o: Omit<SimOptions, 'event'>): SimResult {
  const r = runSimulation({ event: ev, ...o });
  report(name, r);
  return r;
}

/** Valid, honest, eggs immediately before service, and any limit breach warned before serving. */
export function valid(r: SimResult) {
  expect(r.completed).toBe(r.total);
  expect(r.planViolations).toEqual([]);
  expect(r.historyViolations).toEqual([]);
  expect(r.honestyViolations).toEqual([]);
  for (const b of r.exposureBreaches) {
    expect(b.warnedAt, b.dish).not.toBeNull();
    expect(b.warnedAt!).toBeLessThan(r.dinnerMs!);
  }
  // "Immediately before service": eggs never wait more than a few minutes, even when the day slips.
  expect(r.holdAtServe.find((h) => h.dish === 'eggs')!.minutes).toBeLessThanOrEqual(8);
  if (r.dinnerMs! > TARGET + ev.defaults.acceptableLateMin * MINUTE) expect(r.warningsSeen.some((w) => /Brunch projected/.test(w))).toBe(true);
}

