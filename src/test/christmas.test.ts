import { describe, expect, it } from 'vitest';
import { consumption, ingredientTotals, renderStep, shoppingList } from '../domain/audit';
import { CHRISTMAS, THANKSGIVING, XMAS_START, eventAt, resolveTasks } from '../domain/events';
import { eventBaselineInput, eventPlanSettings } from '../domain/fixtures';
import { applyPace, durationScales } from '../domain/pace';
import { plan, verifyPlan, type Plan } from '../domain/scheduler';
import { ActionError, derive, initialState, planInputFrom, reduce, tasksOf, type Action, type CookState } from '../domain/state';
import { KEYS, MemoryKV, keyFor, loadState, saveState } from '../domain/storage';
import { MINUTE, fmtTime } from '../domain/time';
import { timerStatus } from '../domain/timers';
import { validateEvent } from '../domain/validate';
import { christmasAudit } from '../domain/xmasAudit';

const ev = CHRISTMAS;
const S = eventPlanSettings(ev);
const TASKS = resolveTasks(ev, S);
const T0 = ev.defaults.kitchenStartMs;
const at = (h: number, m: number, d = 0) => eventAt(ev, h, m, d);
const t = (id: string) => TASKS.find((x) => x.id === id)!;
const run = (s: CookState, actions: [Action, number][]) => actions.reduce((st, [a, when]) => reduce(st, a, when).state, s);
/** The configuration that reaches 11:00: Ryan with Indra from 8:30. */
/** Preferred staffing: Indra for the final 90 minutes. */
const SI = eventPlanSettings(ev, { cookware: { indraLate: true } });
const baseline = (() => {
  const input = eventBaselineInput(ev, { settings: SI, tasks: resolveTasks(ev, SI) });
  return { input, p: plan(input) };
})();
const SOLO = eventPlanSettings(ev, { cookware: { indraLate: false, indraMore: false } });
const solo = (() => {
  const input = eventBaselineInput(ev, { settings: SOLO, tasks: resolveTasks(ev, SOLO) });
  return { input, p: plan(input) };
})();

describe('Christmas dataset', () => {
  it('validates for every kitchen setup (two/one oven, two/one rack, Indra none/late/more) and every pace', () => {
    const setups = [S, eventPlanSettings(ev, { cookware: { wireRack2: false } }), eventPlanSettings(ev, { ovens: { B: false } }), SI, eventPlanSettings(ev, { cookware: { indraLate: true } })];
    for (const s of setups) for (const pace of [1, 1.15, 1.25, 1.4]) expect(validateEvent(ev, resolveTasks(ev, { ...s, pace }), s), `${JSON.stringify(s.cookware)} ${pace}`).toEqual([]);
  });
  it('has all ten recipes with a source link; rated recipes keep their historical rating as provenance', () => {
    const ids = ['biscuits', 'gravy', 'eggs', 'hashbrown', 'bacon', 'frenchtoast', 'cinnbutter', 'fruit', 'punch', 'lattes'];
    for (const id of ids) {
      const d = ev.dishes.find((x) => x.id === id)!;
      expect(d, id).toBeDefined();
      expect(d.source!.url).toMatch(/^https:\/\//);
      expect(d.adaptations!.length, id).toBeGreaterThan(0);
      if (id === 'biscuits') expect(d.source!.rating).toBeUndefined();
      else {
        expect(d.source!.rating!, id).toBeGreaterThan(4.7);
        expect(d.source!.votes!, id).toBeGreaterThan(90);
      }
    }
    expect(ev.dishes.find((d) => d.id === 'frenchtoast')!.source).toMatchObject({ url: 'https://lilluna.com/french-toast-bake/', rating: 5, votes: 3514 });
    expect(ev.dishes.find((d) => d.id === 'hashbrown')!.source).toMatchObject({ url: 'https://www.spendwithpennies.com/cracker-barrel-hashbrown-casserole-recipe/', rating: 4.93 });
    expect(ev.dishes.find((d) => d.id === 'hashbrown')!.source!.note).toContain('thisgalcooks.com');
    expect(ev.dishes.some((d) => d.id === 'potatoes')).toBe(false);
    expect(TASKS.some((x) => x.id.startsWith('pot-'))).toBe(false);
  });
  it('every meal dish has one final task; drinks are on demand only', () => {
    for (const d of ev.dishes.filter((x) => !['lattes', 'coffee'].includes(x.id))) expect(TASKS.filter((x) => x.dish === d.id && x.final).length, d.id).toBe(1);
    expect(TASKS.some((x) => x.dish === 'lattes' || x.dish === 'coffee')).toBe(false);
    expect(ev.onDemand.map((x) => x.id)).toEqual(['latte', 'coffee']);
  });
  it('contains no turkey data or copy', () => {
    const text = JSON.stringify([ev.dishes, TASKS, ev.ingredients, ev.foodSafety]).toLowerCase();
    expect(text).not.toMatch(/turkey|devin/);
    expect(ev.hasTurkey).toBe(false);
  });
  it('renders exact amounts with metric alternates', () => {
    expect(renderStep(t('bis-bake').steps[0]!)).toContain('Put 12 frozen biscuits straight from the freezer');
    expect(renderStep(t('bis-finish').steps[0]!)).toContain('Melt 2 tbsp butter');
    expect(renderStep(t('hb-assemble').steps[1]!)).toContain('32 oz thawed hash browns');
    expect(renderStep(t('gravy-roux').steps[0]!)).toContain('2 tbsp (18 g with the 1 tsp) + 1 tsp flour');
    expect(renderStep(t('cb-mix').steps[1]!)).toContain('1/16 tsp salt');
    expect(renderStep(t('ft-night').steps[2]!)).toBe('In a large bowl whisk 8 eggs, 2 cups whole milk, 1/2 cup heavy cream, 1 tbsp vanilla and 3/4 cup sugar until smooth.');
  });
});

describe('six diners + leftovers: totals and batch scaling', () => {
  it('generated totals equal the approved shopping audit (47 checks, skillet-potato-only items removed)', () => {
    const a = christmasAudit(TASKS);
    expect(a.filter((x) => !x.pass)).toEqual([]);
    expect(a.length).toBe(47);
  });
  it('biscuits are Pillsbury Grands! baked from frozen at 375°F for 23–28 min; homemade dough tasks are gone', () => {
    expect(t('bis-bake').duration).toEqual({ min: 23, nominal: 26, max: 28 });
    expect(t('bis-bake').oven).toEqual({ tempF: 375, slots: 1, id: 'B' });
    for (const gone of ['bis-dough', 'bis-freeze', 'bis-measure', 'k-clean-2']) expect(TASKS.some((x) => x.id === gone), gone).toBe(false);
    expect(consumption(TASKS).filter((u) => u.dish === 'biscuits').map((u) => u.ing).sort()).toEqual(['butter', 'fine-salt', 'grands']);
    expect(ev.dishes.find((d) => d.id === 'biscuits')!.source!.url).toBe('https://www.pillsbury.com/products/biscuits/grands-frozen-biscuits/buttermilk');
  });
  it('the casserole uses its own dish (not the French toast glass dish) and shares oven A at 350°F', () => {
    expect(t('hb-bake').cookware).toEqual(['casseroleDish']);
    expect(t('ft-bake').cookware).toEqual(['glassDish']);
    expect(t('hb-bake').oven).toEqual({ tempF: 350, slots: 1, id: 'A' });
    expect(t('hb-thaw').phase).toBe('night');
    expect(t('hb-prep').deps).toContainEqual({ id: 'hb-thaw', lag: 480 });
  });
  it('eggs and bacon split into batches without changing totals', () => {
    const tot = ingredientTotals(TASKS, ev);
    expect(tot.get('eggs')!.required['count:each']).toBe(20);
    expect(TASKS.filter((x) => /^egg-batch-/.test(x.id)).length).toBe(2);
    const one = resolveTasks(ev, eventPlanSettings(ev, { cookware: { wireRack2: false } }));
    expect(ingredientTotals(one, ev).get('bacon')!.required.weight).toBe(24);
    expect(one.some((x) => x.id === 'bacon-bake-2')).toBe(true);
  });
  it('shopping is generated from usages, groups limes once, lists supplies and drinks separately', () => {
    const list = shoppingList(TASKS, ev, { onDemand: [{ task: ev.onDemand[0]!, count: 6, label: 'lattes' }] });
    const items = list.groups.flatMap((g) => g.items);
    const limes = items.filter((i) => i.key === 'limes');
    expect(limes.length).toBe(1);
    expect(limes[0]!.amount).toContain('3 tbsp fresh lime juice');
    expect(items.find((i) => i.key === 'butter')!.amount).toBe('30 tbsp + 1 tsp');
    expect(items.find((i) => i.key === 'grands')!.amount).toBe('12');
    expect(items.find((i) => i.key === 'grands')!.sourcing).toMatch(/not confirmed shelf stock/);
    expect(items.find((i) => i.key === 'cheddar')!.name).toMatch(/pre-shredded/);
    expect(items.some((i) => i.key === 'baking-powder')).toBe(false);
    for (const gone of ['russets', 'olive-oil', 'garlic', 'rosemary-fresh']) expect(items.some((i) => i.key === gone)).toBe(false);
    for (const added of ['hash-browns', 'gouda', 'cheddar', 'sour-cream', 'cream-chicken', 'crispy-onions', 'onion']) expect(items.some((i) => i.key === added), added).toBe(true);
    expect(items.find((i) => i.key === 'pineapple')!.buy).toMatch(/PREFERRED: ~24 oz fresh-cut/);
    expect(items.find((i) => i.key === 'milk')!.extras).toMatch(/^up to 4 cups for 6 lattes/);
    expect(items.some((i) => i.key === 'water')).toBe(false);
    expect(ev.supplies.join(' ')).toMatch(/wire racks.*Parchment/s);
  });
});

describe('pace factor', () => {
  it('scales hands-on minutes once (rounded up) and never passive, bake, chill or soak time', () => {
    const raw = ev.variantTasks(S);
    const paced = applyPace(raw, 1.25);
    for (const r of raw) {
      const p = paced.find((x) => x.id === r.id)!;
      if (durationScales(r)) expect(p.duration.nominal, r.id).toBe(Math.ceil(r.duration.nominal * 1.25 - 1e-9));
      else expect(p.duration, r.id).toEqual(r.duration);
      if (r.attention === 'passive' || r.attention === 'periodic') expect(p.duration).toEqual(r.duration);
      for (const d of r.deps) if (d.lag) expect(p.deps.find((x) => x.id === d.id)!.lag).toBe(d.lag);
    }
    expect(paced.find((x) => x.id === 'hb-bake')!.duration.nominal).toBe(55);
    expect(paced.find((x) => x.id === 'k-mise')!.duration.nominal).toBe(8); // buffer blocks are not re-padded
    expect(paced.find((x) => x.id === 'cb-mix')!.duration.nominal).toBe(5); // stir, not whip: 4 × 1.25
    expect(paced.find((x) => x.id === 'ft-bake')!.duration).toEqual({ min: 45, nominal: 60, max: 70 });
    expect(paced.find((x) => x.id === 'gravy-brown')!.duration.nominal).toBe(10); // heat-bound
    expect(paced.find((x) => x.id === 'bacon-bake')!.lead).toBe(3); // 2 → 2.5 → 3
  });
  it('shows raw vs planned hands-on minutes in plan stats', () => {
    expect(baseline.p.stats.activeRawMin).toBeLessThan(baseline.p.stats.activeMin);
    expect(baseline.p.stats.activeMin / baseline.p.stats.activeRawMin).toBeGreaterThan(1.2);
  });
  it('the night-before prep fits the 20–25 minute window at relaxed pace', () => {
    expect(t('ft-night').duration.nominal).toBeLessThanOrEqual(25);
    expect(baseline.p.stats.nightActiveMin).toBeLessThanOrEqual(25);
  });
});

describe('scheduler — Christmas baseline (production planner)', () => {
  const { input, p } = baseline;
  it('with Indra for the final 90 minutes: no violations, within 11:15, and at least 30 min of usable slack for Ryan', () => {
    expect(verifyPlan(input, p)).toEqual([]);
    expect(p.dinnerMs!).toBeLessThanOrEqual(ev.defaults.targetMs + 15 * MINUTE);
    expect(p.stats.slackMin).toBeGreaterThanOrEqual(30);
    expect(fmtTime(T0)).toBe(`${XMAS_START[0]}:${String(XMAS_START[1]).padStart(2, '0')} AM`);
    expect(p.stats.startMs).toBeGreaterThanOrEqual(T0);
    expect(p.stats.helperMin).toBeGreaterThan(60);
  });
  it('Ryan alone: valid plan with an honest late forecast (never earlier than his hands-on work allows)', () => {
    expect(verifyPlan(solo.input, solo.p)).toEqual([]);
    expect(solo.p.stats.helperMin).toBe(0);
    expect(solo.p.dinnerMs!).toBeGreaterThanOrEqual(T0 + solo.p.stats.activeMin * MINUTE);
    expect(solo.p.status).toBe('late');
    expect(solo.p.warnings.some((w) => w.code === 'late' && /Brunch projected/.test(w.text))).toBe(true);
  });
  it('Indra only works inside her window, one task at a time, and her minutes are not counted as Ryan’s', () => {
    const win = input.helperWindow!;
    expect(win[0]).toBe(ev.defaults.targetMs - 90 * MINUTE);
    for (const tk of input.tasks.filter((x) => x.owner === 'helper')) {
      const x = p.tasks[tk.id]!;
      expect(x.startMs!, tk.id).toBeGreaterThanOrEqual(win[0]);
      expect(x.cook, tk.id).toEqual([]);
    }
    // Indra owns the whole casserole in the final 90 minutes; she is not tied up while it bakes.
    for (const id of ['hb-prep', 'hb-assemble', 'hb-bake', 'hb-rest']) expect(input.tasks.find((x) => x.id === id)!.owner, id).toBe('helper');
    expect(p.tasks['hb-bake']!.helper!.reduce((a, [x, y]) => a + (y - x), 0) / MINUTE).toBeLessThanOrEqual(8);
    expect(p.stats.activeMin + p.stats.helperMin).toBeGreaterThanOrEqual(solo.p.stats.activeMin - 2);
    const more = eventPlanSettings(ev, { cookware: { indraMore: true } });
    const mi = eventBaselineInput(ev, { settings: more, tasks: resolveTasks(ev, more) });
    const mp = plan(mi);
    expect(verifyPlan(mi, mp)).toEqual([]);
    expect(mp.dinnerMs!).toBeLessThanOrEqual(ev.defaults.targetMs);
  });
  it('keeps every dish under the 2-hour limit', () => {
    for (const e of p.exposures) expect(e.projectedMin, e.dish).toBeLessThan(120);
  });
  it('ovens A and B are independent: A holds 350°F, B goes 325 → 375; preheats reserve only their own oven', () => {
    const A = p.oven.filter((o) => o.ovenId === 'A');
    const B = p.oven.filter((o) => o.ovenId === 'B');
    expect([...new Set(A.map((o) => o.tempF))]).toEqual([350]);
    expect([...new Set(B.sort((a, b) => a.startMs - b.startMs).map((o) => o.tempF))]).toEqual([325, 375]);
    expect(p.tasks['oven-biscuit-375']!.startMs!).toBeGreaterThanOrEqual(p.tasks['bacon-bake']!.endMs!);
  });
  it('two rack slots per oven at one temperature at a time', () => {
    for (const oid of ['A', 'B'])
      for (let m = p.stats.startMs!; m < p.dinnerMs!; m += MINUTE) {
        const here = p.oven.filter((o) => o.ovenId === oid && o.startMs <= m && m < o.endMs);
        const slots = here.reduce((a, o) => a + (o.rack === 'both' ? 2 : 1), 0);
        expect(slots, `${oid} ${fmtTime(m)}`).toBeLessThanOrEqual(2);
        expect(new Set(here.map((o) => o.tempF)).size).toBeLessThanOrEqual(1);
      }
  });
  it('bacon holds both sheets and both racks through cooling; biscuits use the relined sheet afterwards', () => {
    for (const id of ['bacon-coat', 'bacon-bake', 'bacon-cool']) expect(p.tasks[id]!.cookware.sort()).toEqual(['sheet1', 'sheet2', 'wireRack1', 'wireRack2']);
    expect(p.tasks['bacon-cool']!.startMs).toBe(p.tasks['bacon-bake']!.endMs);
    expect(p.tasks['bis-bake']!.startMs!).toBeGreaterThanOrEqual(p.tasks['bacon-plate']!.endMs!);
  });
  it('the casserole is assembled right before it bakes beside the French toast in oven A', () => {
    expect(p.tasks['hb-bake']!.startMs).toBe(p.tasks['hb-assemble']!.endMs);
    expect(p.tasks['hb-bake']!.startMs!).toBeGreaterThanOrEqual(p.tasks['oven-ft-350']!.endMs!);
    const racksA = p.oven.filter((o) => o.ovenId === 'A' && !o.transition);
    expect(racksA.map((o) => o.taskId).sort()).toEqual(['ft-bake', 'hb-bake']);
  });
  it('one cook: no two hands-on reservations overlap (including check-ins)', () => {
    const blocks = Object.values(p.tasks).flatMap((x) => x.cook);
    for (let m = p.stats.startMs!; m < p.dinnerMs!; m += MINUTE) expect(blocks.filter(([a, b]) => a <= m && m < b).length, fmtTime(m)).toBeLessThanOrEqual(1);
  });
  it('the French toast bakes only after the 4-hour soak and after the glass-dish check', () => {
    const night = input.progress['ft-night']!;
    expect(p.tasks['ft-bake']!.startMs!).toBeGreaterThanOrEqual(night.completedAt! + 240 * MINUTE);
    expect(p.tasks['ft-bake']!.startMs).toBe(p.tasks['ft-temper']!.endMs);
  });
  it('eggs are cooked last, right before service, after every other dish is in its final stage — alone or with Indra', () => {
    for (const pl of [p, solo.p]) {
      const e1 = pl.tasks['egg-batch-1']!;
      const e2 = pl.tasks['egg-batch-2']!;
      expect(e2.startMs).toBe(e1.endMs);
      expect(pl.dinnerMs! - e2.endMs!).toBeLessThanOrEqual(5 * MINUTE);
      for (const id of ['ft-bake', 'hb-bake', 'gravy-simmer', 'bacon-plate', 'bis-bake']) expect(pl.tasks[id]!.endMs!, id).toBeLessThanOrEqual(e1.startMs!);
    }
    // Ryan alone: nothing else hands-on while he scrambles.
    const e1 = solo.p.tasks['egg-batch-1']!;
    const e2 = solo.p.tasks['egg-batch-2']!;
    const others = Object.values(solo.p.tasks).filter((x) => x.id !== e1.id && x.id !== e2.id).flatMap((x) => x.cook);
    for (const [a, b] of others) expect(b <= e1.startMs! || a >= e2.endMs!).toBe(true);
  });
  it('drinks stay off the planned critical path', () => {
    expect(Object.keys(p.tasks).some((id) => id === 'latte' || id === 'coffee')).toBe(false);
  });
  it('is deterministic', () => {
    expect(JSON.stringify(plan(eventBaselineInput(ev, { settings: SI, tasks: resolveTasks(ev, SI) })))).toBe(JSON.stringify(p));
  });
});

describe('fixed 7:30 start', () => {
  it('the kitchen cannot be set to start before 7:30 and nothing is planned before it', () => {
    const s0 = initialState('live', T0, ev.id);
    expect(() => reduce(s0, { type: 'setKitchenStart', ms: at(7, 0) }, T0)).toThrow(/does not start before 7:30/);
    expect(() => reduce(s0, { type: 'setKitchenStart', ms: at(7, 45) }, T0)).not.toThrow();
    for (const x of Object.values(solo.p.tasks)) if (x.status === 'scheduled') expect(x.startMs!).toBeGreaterThanOrEqual(T0);
  });
});

describe('night-before prerequisite (America/Chicago)', () => {
  it('releases the night task on Christmas Eve 7 PM Chicago and the morning at the kitchen start', () => {
    expect(new Date(ev.defaults.nightReleaseMs!).toISOString()).toBe('2026-12-25T01:00:00.000Z');
    const p = plan(eventBaselineInput(ev, { nowMs: at(12, 0, -1) }, { nightDone: false }));
    expect(Math.min(p.tasks['ft-night']!.startMs!, p.tasks['hb-thaw']!.startMs!)).toBe(at(19, 0, -1));
    expect(p.stats.nightActiveMin).toBeLessThanOrEqual(25);
    expect(p.tasks['k-mise']!.startMs!).toBeGreaterThanOrEqual(T0);
  });
  it('if not done by morning: warns, waits the full soak and thaw, and projects brunch honestly late', () => {
    const input = eventBaselineInput(ev, {}, { nightDone: false });
    const p = plan(input);
    expect(p.warnings.filter((w) => w.code === 'night-prep').map((w) => w.level)).toContain('danger');
    expect(p.tasks['ft-bake']!.startMs!).toBeGreaterThanOrEqual(p.tasks['ft-night']!.endMs! + 240 * MINUTE);
    expect(p.tasks['hb-prep']!.startMs!).toBeGreaterThanOrEqual(p.tasks['hb-thaw']!.endMs! + 480 * MINUTE);
    expect(verifyPlan(input, p)).toEqual([]);
    expect(p.status).toBe('late');
  });
  it('can be recorded afterwards (with the fridge confirmation) and the reducer refuses an early bake', () => {
    let s = initialState('live', at(21, 0, -1), ev.id);
    expect(() => reduce(s, { type: 'complete', taskId: 'ft-night', retroactiveAt: at(20, 0, -1) }, at(21, 0, -1))).toThrow(/refrigerator/);
    s = reduce(s, { type: 'complete', taskId: 'ft-night', retroactiveAt: at(20, 0, -1), safetyConfirmed: true }, at(21, 0, -1)).state;
    const pr = derive(s.events, ev.id).progress['ft-night']!;
    expect(pr.completedAt).toBe(at(20, 0, -1));
    expect(() => reduce(s, { type: 'complete', taskId: 'k-mise', retroactiveAt: at(20, 0, -1) }, at(21, 0, -1))).toThrow(/night-before/);
    s = run(s, [
      [{ type: 'start', taskId: 'oven-ft-350' }, at(23, 0, -1)],
      [{ type: 'complete', taskId: 'oven-ft-350', safetyConfirmed: true }, at(23, 15, -1)],
      [{ type: 'start', taskId: 'ft-topping' }, at(23, 15, -1)],
      [{ type: 'complete', taskId: 'ft-topping' }, at(23, 30, -1)],
      [{ type: 'start', taskId: 'ft-temper' }, at(23, 30, -1)],
      [{ type: 'complete', taskId: 'ft-temper', safetyConfirmed: true }, at(23, 50, -1)],
    ]);
    expect(() => reduce(s, { type: 'start', taskId: 'ft-bake' }, at(23, 50, -1))).toThrow(/240 minutes.*never shortened/);
    expect(() => reduce(s, { type: 'start', taskId: 'ft-bake' }, at(0, 1))).not.toThrow();
  });
});

describe('live state: timers, checks, overruns, replans, undo', () => {
  const live = (now = T0) => {
    let s = initialState('live', now, ev.id);
    s = reduce(s, { type: 'complete', taskId: 'ft-night', retroactiveAt: at(20, 0, -1), safetyConfirmed: true }, now).state;
    return s;
  };
  it('passive timers are absolute and unchanged by pace; expiry never completes a task', () => {
    let s = live();
    s = run(s, [
      [{ type: 'settings', patch: { pace: 1.4 } }, T0],
      [{ type: 'start', taskId: 'cb-soften' }, T0],
    ]);
    const tm = s.timers.find((x) => x.taskId === 'cb-soften')!;
    expect((tm.deadlineMs - T0) / MINUTE).toBe(45);
    expect(timerStatus(tm, T0 + 120 * MINUTE)).toBe('expired');
    expect(plan(planInputFrom(s, T0 + 120 * MINUTE)).tasks['cb-soften']!.status).toBe('running');
  });
  it('a missed check-in stays due and reserves the cook now', () => {
    let s = live(at(8, 0));
    s = run(s, [
      [{ type: 'start', taskId: 'oven-bacon-325' }, at(8, 0)],
      [{ type: 'complete', taskId: 'oven-bacon-325', safetyConfirmed: true }, at(8, 15)],
      [{ type: 'start', taskId: 'bacon-coat' }, at(8, 15)],
      [{ type: 'complete', taskId: 'bacon-coat' }, at(8, 35)],
      [{ type: 'start', taskId: 'bacon-bake' }, at(8, 35)],
    ]);
    const p = plan(planInputFrom(s, at(8, 58)));
    expect(p.dueCheckpoints.map((c) => c.id)).toContain('rotate');
    expect(p.tasks['bacon-bake']!.cook.some(([a]) => a === at(8, 58))).toBe(true);
  });
  it('an overrunning active task is re-estimated in realistic steps, not one minute at a time', () => {
    let s = live();
    s = run(s, [
      [{ type: 'start', taskId: 'k-mise' }, T0],
      [{ type: 'complete', taskId: 'k-mise' }, T0 + 10 * MINUTE],
      [{ type: 'start', taskId: 'ft-topping' }, T0 + 10 * MINUTE],
    ]);
    const planned = t('ft-topping').duration.nominal;
    const end1 = plan(planInputFrom(s, T0 + (10 + planned + 1) * MINUTE)).tasks['ft-topping']!;
    const end2 = plan(planInputFrom(s, T0 + (10 + planned + 2) * MINUTE)).tasks['ft-topping']!;
    expect(end1.overdue && end1.overrunEstimate).toBe(true);
    expect(end1.endMs).toBe(end2.endMs);
    expect((end1.endMs! - (T0 + (10 + planned) * MINUTE)) / MINUTE).toBeGreaterThanOrEqual(2);
    // The cook can override the estimate with Extend.
    s = reduce(s, { type: 'extend', taskId: 'ft-topping', min: 10 }, T0 + (10 + planned + 2) * MINUTE).state;
    expect(plan(planInputFrom(s, T0 + (10 + planned + 2) * MINUTE)).tasks['ft-topping']!.endMs).toBe(T0 + (10 + planned + 2 + 10) * MINUTE);
  });
  it('delay re-plans dependents and undo says nothing physical was reversed', () => {
    let s = live();
    const before = plan(planInputFrom(s, T0));
    s = reduce(s, { type: 'delay', taskId: 'k-mise', min: 30 }, T0).state;
    const after = plan(planInputFrom(s, T0));
    expect(after.tasks['k-mise']!.startMs!).toBeGreaterThanOrEqual(T0 + 30 * MINUTE);
    expect(after.tasks['fruit-cut']!.startMs!).toBeGreaterThanOrEqual(T0 + 38 * MINUTE);
    void before;
    const r = reduce(s, { type: 'undo' }, T0);
    expect(r.message).toMatch(/nothing physical was reversed/);
  });
  it('a pause does not reset food-safety exposure', () => {
    const progressed = (paused: boolean): Plan => {
      let s = live();
      s = run(s, [[{ type: 'start', taskId: 'gravy-brown' }, T0], [{ type: 'complete', taskId: 'gravy-brown', safetyConfirmed: true }, T0 + 10 * MINUTE]]);
      if (paused) s = reduce(s, { type: 'pause' }, T0 + 12 * MINUTE).state;
      return plan(planInputFrom(s, T0 + 40 * MINUTE));
    };
    const a = progressed(false).exposures.find((e) => e.dish === 'gravy')!;
    const b = progressed(true).exposures.find((e) => e.dish === 'gravy')!;
    expect(b.soFarMin).toBe(a.soFarMin);
    expect(b.soFarMin).toBeGreaterThanOrEqual(29);
  });
  it('safety confirmations: sausage 160°F, French toast 160°F, gravy hold ≥140°F', () => {
    expect(t('gravy-brown').safety).toEqual({ tempF: 160, what: 'the sausage (largest crumbles)' });
    expect(t('ft-bake').safety!.tempF).toBe(160);
    expect(t('gravy-hold').confirm).toMatch(/140°F/);
    expect(() => reduce(initialState('live', T0, ev.id), { type: 'skip', taskId: 'gravy-brown' }, T0)).toThrow(ActionError);
  });
  it('on-demand drinks are logged outside the plan and not removed by plan undo', () => {
    let s = live();
    s = reduce(s, { type: 'drink/log', kind: 'latte' }, T0).state;
    s = reduce(s, { type: 'start', taskId: 'k-mise' }, T0).state;
    s = reduce(s, { type: 'undo' }, T0).state;
    expect(s.drinks.length).toBe(1);
    expect(() => reduce(s, { type: 'drink/log', kind: 'hot chocolate' }, T0)).toThrow(/Unknown drink/);
  });
  it('kitchen variants re-plan honestly: one burner fewer, one oven, one rack', () => {
    const variant = (patch: Parameters<typeof eventPlanSettings>[1]) => {
      const s2 = eventPlanSettings(ev, patch);
      const input = eventBaselineInput(ev, { settings: s2, tasks: resolveTasks(ev, s2) });
      const p = plan(input);
      expect(verifyPlan(input, p)).toEqual([]);
      return p;
    };
    const three = variant({ burners: 3 });
    expect(three.burners.every((b) => b.lane < 3)).toBe(true);
    const oneOven = variant({ ovens: { B: false } });
    expect(oneOven.oven.every((o) => o.ovenId === 'A')).toBe(true);
    expect([...new Set(oneOven.oven.sort((a, b) => a.startMs - b.startMs).map((o) => o.tempF))]).toEqual([325, 350, 375]);
    const oneRack = variant({ cookware: { wireRack2: false } });
    expect(oneRack.tasks['bacon-bake-2']!.startMs!).toBeGreaterThanOrEqual(oneRack.tasks['bacon-cool']!.endMs!);
    const noRacks = variant({ cookware: { wireRack1: false, wireRack2: false } });
    expect(noRacks.tasks['bacon-coat']!.status).toBe('blocked');
    expect(noRacks.tasks['bis-bake']!.status).toBe('scheduled'); // a missing rack never blocks the biscuits
  });
});

describe('storage: event isolation, migration, corruption', () => {
  it('Christmas and Thanksgiving use separate keys; resetting one never touches the other', () => {
    const kv = new MemoryKV();
    const tg = run(initialState('live', T0, THANKSGIVING.id), [[{ type: 'shopping/toggle', key: 'butter' }, T0], [{ type: 'start', taskId: 'oven-preheat-250' }, T0]]);
    saveState(kv, tg, T0);
    const tgRaw = kv.getItem(KEYS.live);
    let xm = run(initialState('live', T0, ev.id), [[{ type: 'shopping/toggle', key: 'butter' }, T0], [{ type: 'start', taskId: 'k-mise' }, T0]]);
    saveState(kv, xm, T0);
    expect(keyFor(ev.id, 'live')).not.toBe(KEYS.live);
    xm = reduce(xm, { type: 'reset', scope: 'all' }, T0).state;
    saveState(kv, xm, T0);
    expect(kv.getItem(KEYS.live)).toBe(tgRaw);
    expect(loadState(kv, 'live', T0, THANKSGIVING.id).state.shopping.butter).toBe(true);
    expect(loadState(kv, 'live', T0, ev.id).state.shopping.butter).toBeUndefined();
    expect(loadState(kv, 'live', T0, ev.id).state.eventId).toBe(ev.id);
  });
  it('migrates legacy v2 Thanksgiving data in place without resetting it', () => {
    const kv = new MemoryKV();
    const tg = run(initialState('live', T0, THANKSGIVING.id), [[{ type: 'shopping/toggle', key: 'eggs' }, T0], [{ type: 'start', taskId: 'oven-preheat-250' }, T0]]);
    const { eventId: _e, drinks: _d, ...v2state } = tg;
    kv.setItem(KEYS.live, JSON.stringify({ version: 2, state: { ...v2state, settings: { burners: 5, cookware: {}, helperCarvesTurkey: true, hotRoom: false, sound: true, vibration: false, wakeLock: false } } }));
    const r = loadState(kv, 'live', T0, THANKSGIVING.id);
    expect(r.source).toBe('migrated');
    expect(r.state.eventId).toBe(THANKSGIVING.id);
    expect(r.state.shopping.eggs).toBe(true);
    expect(r.state.settings.burners).toBe(5);
    expect(r.state.settings.helperCarvesTurkey).toBe(true);
    expect(derive(r.state.events).progress['oven-preheat-250']!.startedAt).toBe(T0);
    expect(JSON.parse(kv.getItem(KEYS.live)!).version).toBe(3);
  });
  it('a document for the wrong event is backed up, never mixed in', () => {
    const kv = new MemoryKV();
    saveState(kv, initialState('live', T0, THANKSGIVING.id), T0);
    kv.setItem(keyFor(ev.id, 'live'), kv.getItem(KEYS.live)!);
    const r = loadState(kv, 'live', T0, ev.id);
    expect(r.source).toBe('recovered');
    expect(r.notices.join(' ')).toMatch(/different event/);
    expect(kv.keys().some((k) => k.startsWith('tcc:corrupt:'))).toBe(true);
  });
  it('corrupt Christmas data is backed up; damaged entries dropped, the rest kept', () => {
    const kv = new MemoryKV();
    kv.setItem(keyFor(ev.id, 'live'), '{"version":3,"state":{');
    expect(loadState(kv, 'live', T0, ev.id).source).toBe('recovered');
    const s = run(initialState('live', T0, ev.id), [[{ type: 'start', taskId: 'k-mise' }, T0], [{ type: 'drink/log', kind: 'latte' }, T0]]);
    const doc = JSON.parse(JSON.stringify({ version: 3, state: s }));
    doc.state.events.push({ type: 'start', id: 'x', at: 1, taskId: 'turkey-check' });
    doc.state.settings.pace = 'fast';
    kv.setItem(keyFor(ev.id, 'live'), JSON.stringify(doc));
    const r = loadState(kv, 'live', T0, ev.id);
    expect(r.state.events.length).toBe(1);
    expect(r.state.settings.pace).toBe(1.25);
    expect(r.state.drinks.length).toBe(1);
  });
  it('simulation state is separate from live state per event', () => {
    const kv = new MemoryKV();
    saveState(kv, reduce(initialState('sim', T0, ev.id), { type: 'start', taskId: 'k-mise' }, T0).state, T0);
    expect(loadState(kv, 'live', T0, ev.id).state.events).toEqual([]);
    expect(loadState(kv, 'sim', T0, ev.id).state.events.length).toBe(1);
  });
  it('tasksOf follows the kitchen setup and unknown-variant ids are explained', () => {
    const s = initialState('live', T0, ev.id);
    expect(tasksOf(s).some((x) => x.id === 'bacon-bake-2')).toBe(false);
    expect(() => reduce(s, { type: 'start', taskId: 'bacon-bake-2' }, T0)).toThrow(/kitchen setup/);
  });
});
