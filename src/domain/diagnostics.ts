/**
 * Runtime self-tests: execute PRODUCTION logic on isolated in-memory fixtures. Never touches
 * live or simulation storage. Environment checks (storage/cache/audio/wake lock) live in the UI.
 */
import { auditAgainstExpected, shoppingList } from './audit';
import { baselineInput } from './fixtures';
import { DATA_VERSION, TASKS } from './recipes';
import { plan, verifyPlan } from './scheduler';
import { runSimulation } from './simulation';
import { ActionError, derive, initialState, reduce } from './state';
import { KEYS, MemoryKV, loadState, saveState } from './storage';
import { MINUTE, eventAt, fmtTime } from './time';
import { createTimer, timerStatus } from './timers';
import { validateAll, validateEvent } from './validate';
import { CHRISTMAS, THANKSGIVING, resolveTasks, type EventId } from './events';
import { eventBaselineInput, eventPlanSettings } from './fixtures';
import { christmasAudit } from './xmasAudit';
import { applyPace } from './pace';
import { keyFor } from './storage';

export interface DiagResult {
  name: string;
  pass: boolean;
  expected: string;
  actual: string;
  details?: string;
  ms: number;
}

export interface DiagReport {
  ranAt: string;
  version: string;
  passed: number;
  failed: number;
  results: DiagResult[];
}

function check(name: string, fn: () => { pass: boolean; expected: string; actual: string; details?: string }): DiagResult {
  const t0 = performance.now();
  try {
    return { name, ...fn(), ms: Math.round(performance.now() - t0) };
  } catch (e) {
    return { name, pass: false, expected: 'no exception', actual: String(e), ms: Math.round(performance.now() - t0) };
  }
}

export function runDiagnostics(opts: { full?: boolean; version?: string; eventId?: EventId } = {}): DiagReport {
  if (opts.eventId === 'christmas-2026') return christmasDiagnostics(opts);
  const T0 = eventAt(8, 0);
  const results: DiagResult[] = [
    check('Recipe data validates', () => {
      const e = validateAll().errors;
      return { pass: e.length === 0, expected: '0 errors', actual: `${e.length} errors`, ...(e.length ? { details: e.slice(0, 5).join('; ') } : {}) };
    }),
    check('Ingredient audit matches spec', () => {
      const a = auditAgainstExpected();
      const bad = a.filter((x) => !x.pass);
      return { pass: bad.length === 0, expected: `${a.length}/${a.length}`, actual: `${a.length - bad.length}/${a.length}`, ...(bad.length ? { details: bad.map((b) => `${b.name}: ${b.actual}`).join('; ') } : {}) };
    }),
    check('Shopping list butter total', () => {
      const b = shoppingList().groups.flatMap((g) => g.items).find((i) => i.key === 'butter');
      return { pass: b?.amount === '30 tbsp + 2 1/2 tsp', expected: '30 tbsp + 2 1/2 tsp', actual: b?.amount ?? 'missing' };
    }),
    check('Baseline plan has no violations', () => {
      const input = baselineInput();
      const p = plan(input);
      const v = verifyPlan(input, p);
      return { pass: v.length === 0, expected: '0 violations', actual: `${v.length} violations`, ...(v.length ? { details: v.slice(0, 5).join('; ') } : {}) };
    }),
    check('Baseline dinner within acceptable window', () => {
      const p = plan(baselineInput());
      return { pass: p.dinnerMs != null && p.dinnerMs <= eventAt(13, 15), expected: '≤ 1:15 PM', actual: p.dinnerMs ? fmtTime(p.dinnerMs) : 'none' };
    }),
    check('Baseline keeps food under 2-hour limit', () => {
      const p = plan(baselineInput());
      const worst = Math.max(...p.exposures.map((e) => e.projectedMin));
      return { pass: worst < 120, expected: '< 120 min', actual: `${worst} min` };
    }),
    check('Scheduler is deterministic', () => {
      const a = JSON.stringify(plan(baselineInput()));
      const b = JSON.stringify(plan(baselineInput()));
      return { pass: a === b, expected: 'identical', actual: a === b ? 'identical' : 'different' };
    }),
    check('Late start (+60 min) stays valid', () => {
      const input = baselineInput({ nowMs: eventAt(9, 0), kitchenStartMs: eventAt(9, 0) });
      const v = verifyPlan(input, plan(input));
      return { pass: v.length === 0, expected: '0 violations', actual: `${v.length}` };
    }),
    check('Skipped prerequisite blocks dependents', () => {
      const p = plan(baselineInput({ progress: { 'stuffing-cook-sausage': { skippedAt: T0 } } }));
      const st = p.tasks['stuffing-bake']!.status;
      return { pass: st === 'blocked', expected: 'blocked', actual: st };
    }),
    check('Four independent timers', () => {
      const ts = [5, 10, 15, 20].map((m, i) => createTimer({ id: `d${i}`, label: 'x', startMs: T0, minutes: m }));
      const st = ts.map((t) => timerStatus(t, T0 + 12 * MINUTE)).join(',');
      return { pass: st === 'expired,expired,running,running', expected: 'expired,expired,running,running', actual: st };
    }),
    check('Unsafe skip needs confirmation', () => {
      try {
        reduce(initialState('sim', T0), { type: 'skip', taskId: 'stuffing-bake' }, T0);
        return { pass: false, expected: 'refused', actual: 'allowed' };
      } catch (e) {
        return { pass: e instanceof ActionError, expected: 'refused', actual: 'refused' };
      }
    }),
    check('Undo restores plan state', () => {
      let s = initialState('sim', T0);
      s = reduce(s, { type: 'start', taskId: 'stuffing-cube-rolls' }, T0).state;
      s = reduce(s, { type: 'undo' }, T0).state;
      const ok = derive(s.events).progress['stuffing-cube-rolls'] == null;
      return { pass: ok, expected: 'not started', actual: ok ? 'not started' : 'still started' };
    }),
    check('Storage round-trip and corruption recovery (isolated)', () => {
      const kv = new MemoryKV();
      const s = reduce(initialState('live', T0), { type: 'shopping/toggle', key: 'butter' }, T0).state;
      saveState(kv, s, T0);
      const ok1 = loadState(kv, 'live', T0).state.shopping.butter === true;
      kv.setItem(KEYS.live, '{broken');
      const r = loadState(kv, 'live', T0);
      const ok2 = r.source === 'recovered';
      return { pass: ok1 && ok2, expected: 'round-trip + recovered', actual: `${ok1 ? 'round-trip' : 'LOST'} + ${r.source}` };
    }),
  ];
  if (opts.full) {
    results.push(
      check('Full nominal simulation', () => {
        const r = runSimulation({ durations: 'nominal' });
        const issues = [...r.planViolations, ...r.historyViolations, ...r.honestyViolations];
        return {
          pass: issues.length === 0 && r.completed === r.total,
          expected: `${r.total}/${r.total}, 0 issues`,
          actual: `${r.completed}/${r.total}, ${issues.length} issues, dinner ${r.dinnerMs ? fmtTime(r.dinnerMs) : '—'}`,
          ...(issues.length ? { details: issues.slice(0, 5).join('; ') } : {}),
        };
      }),
    );
  }
  void TASKS;
  return {
    ranAt: new Date().toISOString(),
    version: opts.version ?? DATA_VERSION,
    passed: results.filter((r) => r.pass).length,
    failed: results.filter((r) => !r.pass).length,
    results,
  };
}

function christmasDiagnostics(opts: { full?: boolean; version?: string }): DiagReport {
  const ev = CHRISTMAS;
  const T0 = ev.defaults.kitchenStartMs;
  const S = eventPlanSettings(ev);
  const results: DiagResult[] = [
    check('Recipe data validates (all kitchen setups)', () => {
      const setups = [S, eventPlanSettings(ev, { cookware: { wireRack2: false } }), eventPlanSettings(ev, { ovens: { B: false } }), eventPlanSettings(ev, { cookware: { indraLate: true } }), eventPlanSettings(ev, { cookware: { indraMore: true } })];
      const e = setups.flatMap((s) => validateEvent(ev, resolveTasks(ev, s), s));
      return { pass: e.length === 0, expected: '0 errors', actual: `${e.length} errors`, ...(e.length ? { details: e.slice(0, 5).join('; ') } : {}) };
    }),
    check('Ingredient totals match the approved shopping audit', () => {
      const a = christmasAudit();
      const bad = a.filter((x) => !x.pass);
      return { pass: bad.length === 0, expected: `${a.length}/${a.length}`, actual: `${a.length - bad.length}/${a.length}`, ...(bad.length ? { details: bad.map((b) => `${b.name}: ${b.actual}`).join('; ') } : {}) };
    }),
    check('Baseline plan has no violations', () => {
      const input = eventBaselineInput(ev);
      const v = verifyPlan(input, plan(input));
      return { pass: v.length === 0, expected: '0 violations', actual: `${v.length} violations`, ...(v.length ? { details: v.slice(0, 5).join('; ') } : {}) };
    }),
    check('With Indra for the final 90 minutes: within 11:15 and ≥ 30 min slack for Ryan', () => {
      const s2 = eventPlanSettings(ev, { cookware: { indraLate: true } });
      const input = eventBaselineInput(ev, { settings: s2, tasks: resolveTasks(ev, s2) });
      const p = plan(input);
      const limit = ev.defaults.targetMs + ev.defaults.acceptableLateMin * MINUTE;
      const ok = p.dinnerMs != null && p.dinnerMs <= limit && p.stats.slackMin >= 30 && verifyPlan(input, p).length === 0;
      return { pass: ok, expected: `≤ ${fmtTime(limit)}, slack ≥ 30`, actual: `${p.dinnerMs ? fmtTime(p.dinnerMs) : 'none'}, slack ${p.stats.slackMin}` };
    }),
    check('Alone: a late forecast is honest (never earlier than the hands-on work allows)', () => {
      const solo = eventPlanSettings(ev, { cookware: { indraLate: false, indraMore: false } });
      const p = plan(eventBaselineInput(ev, { settings: solo, tasks: resolveTasks(ev, solo) }));
      const floor = T0 + p.stats.activeMin * MINUTE;
      const warned = p.dinnerMs! <= ev.defaults.targetMs || p.warnings.some((w) => w.code === 'late');
      return { pass: p.dinnerMs! >= floor && warned, expected: `≥ ${fmtTime(floor)}, late warning if late`, actual: `${fmtTime(p.dinnerMs!)}${warned ? ', warned' : ', NOT warned'}` };
    }),
    check('Recommended setup (Indra, final 90) keeps food under the 2-hour limit', () => {
      const s2 = eventPlanSettings(ev, { cookware: { indraLate: true } });
      const p = plan(eventBaselineInput(ev, { settings: s2, tasks: resolveTasks(ev, s2) }));
      const worst = Math.max(...p.exposures.map((e) => e.projectedMin));
      return { pass: worst < 120, expected: '< 120 min', actual: `${worst} min` };
    }),
    check('Pace scales hands-on work only', () => {
      const raw = ev.variantTasks(S);
      const paced = applyPace(raw, 1.25);
      const bake = paced.find((t) => t.id === 'ft-bake')!;
      const coat = paced.find((t) => t.id === 'bacon-coat')!;
      const mise = paced.find((t) => t.id === 'k-mise')!;
      const ok = bake.duration.nominal === 60 && coat.duration.nominal === Math.ceil(14 * 1.25) && mise.duration.nominal === 8;
      return { pass: ok, expected: 'bake 60 · bacon coat 18 · setup buffer 8 (not re-padded)', actual: `bake ${bake.duration.nominal} · coat ${coat.duration.nominal} · setup ${mise.duration.nominal}` };
    }),
    check('Ovens A and B preheat independently', () => {
      const p = plan(eventBaselineInput(ev));
      const a = p.oven.filter((o) => o.ovenId === 'A').map((o) => o.tempF);
      const b = p.oven.filter((o) => o.ovenId === 'B').map((o) => o.tempF);
      const ok = [...new Set(a)].join() === '350' && [...new Set(b)].join() === '325,375';
      return { pass: ok, expected: 'A 350 · B 325→375', actual: `A ${[...new Set(a)].join('→')} · B ${[...new Set(b)].join('→')}` };
    }),
    check('Missing night prep is flagged and never shortcut', () => {
      const input = eventBaselineInput(ev, {}, { nightDone: false });
      const p = plan(input);
      const warned = p.warnings.some((w) => w.code === 'night-prep');
      const bake = p.tasks['ft-bake']!;
      const night = p.tasks['ft-night']!;
      const ok = warned && bake.startMs! >= night.endMs! + 240 * MINUTE;
      return { pass: ok, expected: 'warning + bake ≥ 4 h after prep', actual: `${warned ? 'warned' : 'no warning'}, bake ${bake.startMs ? fmtTime(bake.startMs) : '—'}` };
    }),
    check('Scheduler is deterministic', () => {
      const a = JSON.stringify(plan(eventBaselineInput(ev)));
      const b = JSON.stringify(plan(eventBaselineInput(ev)));
      return { pass: a === b, expected: 'identical', actual: a === b ? 'identical' : 'different' };
    }),
    check('Four independent timers', () => {
      const ts = [5, 10, 15, 20].map((m, i) => createTimer({ id: `d${i}`, label: 'x', startMs: T0, minutes: m }));
      const st = ts.map((t) => timerStatus(t, T0 + 12 * MINUTE)).join(',');
      return { pass: st === 'expired,expired,running,running', expected: 'expired,expired,running,running', actual: st };
    }),
    check('Unsafe skip needs confirmation', () => {
      try {
        reduce(initialState('sim', T0, ev.id), { type: 'skip', taskId: 'gravy-brown' }, T0);
        return { pass: false, expected: 'refused', actual: 'allowed' };
      } catch (e) {
        return { pass: e instanceof ActionError, expected: 'refused', actual: 'refused' };
      }
    }),
    check('Undo restores plan state', () => {
      let s = initialState('sim', T0, ev.id);
      s = reduce(s, { type: 'start', taskId: 'k-mise' }, T0).state;
      s = reduce(s, { type: 'undo' }, T0).state;
      const ok = derive(s.events, ev.id).progress['k-mise'] == null;
      return { pass: ok, expected: 'not started', actual: ok ? 'not started' : 'still started' };
    }),
    check('Event storage is isolated (isolated test store)', () => {
      const kv = new MemoryKV();
      const tg = reduce(initialState('live', T0, THANKSGIVING.id), { type: 'shopping/toggle', key: 'butter' }, T0).state;
      saveState(kv, tg, T0);
      const before = kv.getItem(keyFor(THANKSGIVING.id, 'live'));
      const xm = reduce(initialState('live', T0, ev.id), { type: 'reset', scope: 'all' }, T0).state;
      saveState(kv, xm, T0);
      const ok1 = kv.getItem(keyFor(THANKSGIVING.id, 'live')) === before;
      kv.setItem(keyFor(ev.id, 'live'), '{broken');
      const r = loadState(kv, 'live', T0, ev.id);
      const ok2 = r.source === 'recovered' && loadState(kv, 'live', T0, THANKSGIVING.id).state.shopping.butter === true;
      return { pass: ok1 && ok2, expected: 'Thanksgiving untouched + recovered', actual: `${ok1 ? 'untouched' : 'CHANGED'} + ${r.source}` };
    }),
  ];
  if (opts.full)
    results.push(
      check('Full nominal simulation', () => {
        const r = runSimulation({ event: ev, durations: 'nominal' });
        const issues = [...r.planViolations, ...r.historyViolations, ...r.honestyViolations];
        return {
          pass: issues.length === 0 && r.completed === r.total,
          expected: `${r.total}/${r.total}, 0 issues`,
          actual: `${r.completed}/${r.total}, ${issues.length} issues, brunch ${r.dinnerMs ? fmtTime(r.dinnerMs) : '—'}`,
          ...(issues.length ? { details: issues.slice(0, 5).join('; ') } : {}),
        };
      }),
    );
  return {
    ranAt: new Date().toISOString(),
    version: opts.version ?? ev.dataVersion,
    passed: results.filter((r) => r.pass).length,
    failed: results.filter((r) => !r.pass).length,
    results,
  };
}
