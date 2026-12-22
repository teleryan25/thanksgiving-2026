import { CHRISTMAS, resolveTasks } from '../src/domain/events';
import { eventBaselineInput, eventPlanSettings } from '../src/domain/fixtures';
import { plan, verifyPlan } from '../src/domain/scheduler';
import { fmtTime } from '../src/domain/time';
const ev = CHRISTMAS;
const configs: [string, Record<string, boolean>][] = [
  ['Ryan alone', { indraLate: false, indraMore: false }],
  ['Indra final 90', { indraLate: true }],
  ['Indra from 8:30', { indraMore: true }],
];
for (const pace of (process.argv[2] ?? '1.25').split(',').map(Number))
  for (const [name, cw] of configs) {
    const s = eventPlanSettings(ev, { pace, cookware: cw });
    const input = eventBaselineInput(ev, { settings: s, tasks: resolveTasks(ev, s) });
    const p = plan(input);
    const v = verifyPlan(input, p);
    const dangers = p.warnings.filter((w) => w.level === 'danger' && w.code !== 'late').length;
    console.log(`×${pace} ${name.padEnd(16)} serve ${p.dinnerMs ? fmtTime(p.dinnerMs) : '—'} (${p.lateMin} late)  Ryan ${p.stats.activeMin} (raw ${p.stats.activeRawMin}) Indra ${p.stats.helperMin}  busy-pre ${Math.round(p.stats.utilizationPre * 100)}%  flex ${p.stats.flexMin}  maxExp ${Math.max(...p.exposures.map((e) => e.projectedMin))}  dangers ${dangers}  violations ${v.length}`);
  }
