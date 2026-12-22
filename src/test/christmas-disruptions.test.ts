/** Christmas brunch: seeded slow cooks and equipment disruptions (Indra from 8:30 unless stated). */
import { describe, expect, it } from 'vitest';
import { MINUTE } from '../domain/time';
import { STAFF, sim, valid } from './simReport';

describe('Christmas simulations — seeded slow cooks and disruptions', () => {
  for (const seed of [1, 2, 3])
    it(`seeded slow cook ${seed} (hands-on ×1.1–1.5), Indra from 8:30`, () => {
      valid(sim(`slow seed ${seed}, Indra 8:30`, { durations: 'slow-random', seed, settings: { cookware: STAFF.more } }));
    }, 300_000);

  it('long bakes: French toast 70 min, casserole 65 min, bacon 42 min', () => {
    const r = sim('long bakes, Indra 8:30', { durations: 'nominal', overrides: { 'ft-bake': 70, 'hb-bake': 65, 'bacon-bake': 42 }, settings: { cookware: STAFF.more } });
    valid(r);
    const bake = r.log.find((l) => l.taskId === 'ft-bake')!;
    expect((bake.end - bake.start) / MINUTE).toBeGreaterThanOrEqual(70);
  }, 300_000);

  it('one burner unavailable (3 burners)', () => {
    valid(sim('3 burners, Indra 8:30', { durations: 'nominal', settings: { burners: 3, cookware: STAFF.more } }));
  }, 300_000);

  it('only one oven: oven A does 325 → 350 → 425 and the forecast says how late', () => {
    const r = sim('one oven, Indra 8:30', { durations: 'nominal', settings: { ovens: { A: true, B: false }, cookware: STAFF.more } });
    valid(r);
    expect(r.oven.every((o) => o.ovenId === 'A')).toBe(true);
  }, 300_000);

  it('French toast night prep not done: the full 4-hour soak is waited for, warned, never shortcut', () => {
    const r = sim('French toast night prep missed, Indra 8:30', { durations: 'nominal', nightMissed: ['ft-night'], settings: { cookware: STAFF.more } });
    valid(r);
    const night = r.log.find((l) => l.taskId === 'ft-night')!;
    expect(r.log.find((l) => l.taskId === 'ft-bake')!.start).toBeGreaterThanOrEqual(night.end + 240 * MINUTE);
    expect(r.warningsSeen.some((w) => /not recorded as done/.test(w))).toBe(true);
  }, 300_000);

  it('one wire rack missing: bacon bakes in two sequential batches', () => {
    const r = sim('one rack, Indra 8:30', { durations: 'nominal', settings: { cookware: { ...STAFF.more, wireRack2: false } } });
    valid(r);
    expect(r.log.find((l) => l.taskId === 'bacon-bake-2')!.start).toBeGreaterThanOrEqual(r.log.find((l) => l.taskId === 'bacon-bake')!.end);
  }, 300_000);
});
