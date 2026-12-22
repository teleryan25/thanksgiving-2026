import { CHRISTMAS, eventAt, resolveTasks } from '../src/domain/events';
import { eventBaselineInput, eventPlanSettings } from '../src/domain/fixtures';
import { plan, verifyPlan } from '../src/domain/scheduler';
import { fmtTime } from '../src/domain/time';
import { validateEvent } from '../src/domain/validate';

const [h, m] = process.argv[2] ? process.argv[2].split(':').map(Number) : [NaN, 0];
const ev = CHRISTMAS;
const s = eventPlanSettings(ev, process.argv[3] ? { pace: Number(process.argv[3]) } : {});
const tasks = resolveTasks(ev, s);
console.log('validation', validateEvent(ev, tasks, s));
const ks = h != null && !Number.isNaN(h) ? eventAt(ev, h, m ?? 0) : ev.defaults.kitchenStartMs;
const input = eventBaselineInput(ev, { kitchenStartMs: ks, nowMs: ks, morningReleaseMs: ks, settings: s, tasks });
const t0 = performance.now();
const p = plan(input);
console.log('brunch', p.dinnerMs && fmtTime(p.dinnerMs), p.status, p.strategy, `${(performance.now() - t0).toFixed(0)}ms`);
for (const id of p.order) {
  const x = p.tasks[id]!;
  const t = tasks.find((q) => q.id === id)!;
  console.log(`${x.startMs ? fmtTime(x.startMs).padStart(8) : '   -    '}–${x.endMs ? fmtTime(x.endMs).padStart(8) : ''}  ${x.status.padEnd(9)} ${t.attention.padEnd(8)} ${id} ${x.cookware.join(',')} ${t.oven ? `oven${t.oven.id}:${x.rack}` : ''}`);
}
console.log(p.warnings.map((w) => `${w.level}: ${w.text}`).join('\n'));
console.log('violations', verifyPlan(input, p));
console.log(p.exposures.map((e) => `${e.name}: ${e.projectedMin}min`).join(', '));
console.log('stats', { ...p.stats, startMs: p.stats.startMs && fmtTime(p.stats.startMs), finishMs: p.stats.finishMs && fmtTime(p.stats.finishMs), utilization: p.stats.utilization.toFixed(2) });
