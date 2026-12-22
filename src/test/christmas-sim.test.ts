/**
 * Christmas brunch: full-day simulations through the PRODUCTION reducer and planner, fixed 7:30 start.
 * Staffing: Ryan alone, Indra for the final 90 minutes, Indra from 8:30. Each scenario prints a report
 * line (forecast vs served, hands-on minutes per person, slack, freshness, violations).
 */
import { describe, expect, it } from 'vitest';
import { CHRISTMAS, eventAt } from '../domain/events';
import { MINUTE } from '../domain/time';
import { STAFF, sim, valid } from './simReport';

const ev = CHRISTMAS;
const TARGET = ev.defaults.targetMs;

describe('Christmas simulations — staffing at the fixed 7:30 start', () => {
  for (const [who, cw] of Object.entries(STAFF))
    it(`nominal: ${who}`, () => {
      const r = sim(`nominal, ${who}`, { durations: 'nominal', settings: { cookware: cw } });
      valid(r);
      expect(r.firstPlan.stats.startMs!).toBeGreaterThanOrEqual(ev.defaults.kitchenStartMs);
      if (who === 'late') {
        expect(r.dinnerMs!).toBeLessThanOrEqual(TARGET + 15 * MINUTE);
        expect(r.firstPlan.stats.slackMin).toBeGreaterThanOrEqual(30);
      }
      if (who === 'more') {
        expect(r.dinnerMs!).toBeLessThanOrEqual(TARGET + 5 * MINUTE);
        expect(r.actualHelperMin).toBeGreaterThan(60);
      }
      if (who === 'alone') expect(r.actualHelperMin).toBe(0);
    }, 300_000);
});

describe('Christmas simulations — slower than planned (cook works at ×1.4 of recipe pace; plan assumes ×1.25)', () => {
  for (const [who, cw] of Object.entries(STAFF))
    it(`slower: ${who}`, () => {
      const r = sim(`slower ×1.4, ${who}`, { durations: 'nominal', actualPace: 1.4, settings: { cookware: cw } });
      valid(r);
      expect(r.dinnerMs!).toBeGreaterThanOrEqual(r.firstProjectionMs! - 15 * MINUTE);
    }, 300_000);
});

describe('Christmas simulations — 20-minute interruption at 9:15', () => {
  for (const [who, cw] of Object.entries(STAFF))
    it(`interruption: ${who}`, () => {
      valid(sim(`interruption 20 min, ${who}`, { durations: 'nominal', interruption: { atMs: eventAt(ev, 9, 15), minutes: 20 }, settings: { cookware: cw } }));
    }, 300_000);
});
