import { CHRISTMAS, eventAt } from '../src/domain/events';
import { runSimulation } from '../src/domain/simulation';
import { fmtTime } from '../src/domain/time';
const ev = CHRISTMAS;
const [who, kind] = [process.argv[2]!, process.argv[3] ?? 'nominal'];
const cw: Record<string, boolean> = who === 'late' ? { indraLate: true } : who === 'more' ? { indraMore: true } : { indraLate: false, indraMore: false };
const t0 = performance.now();
const r = runSimulation({
  event: ev,
  durations: 'nominal',
  settings: { cookware: cw },
  ...(kind === 'slow' ? { actualPace: 1.4 } : {}),
  ...(kind === 'interrupt' ? { interruption: { atMs: eventAt(ev, 9, 15), minutes: 20 } } : {}),
});
const s = r.firstPlan.stats;
const hold = r.holdAtServe.map((h) => `${h.dish}:${h.minutes}`).join(' ');
const exp = r.exposures.map((e) => `${e.dish}:${e.minutes}`).join(' ');
console.log(`${who.padEnd(5)} ${kind.padEnd(9)} | forecast ${r.firstProjectionMs && fmtTime(r.firstProjectionMs)} → served ${r.dinnerMs && fmtTime(r.dinnerMs)} | Ryan ${r.actualActiveMin} Indra ${r.actualHelperMin} | slack ${s.slackMin} flex ${s.flexMin} busy ${Math.round(s.utilizationPre * 100)}% | violations ${r.planViolations.length}/${r.historyViolations.length}/${r.honestyViolations.length} gaps ${r.noWaitGaps.length} | hold@serve ${hold} | out-of-fridge ${exp} | breaches ${r.exposureBreaches.map((b) => `${b.dish}:${b.minutes}${b.warnedAt ? '(warned)' : '(UNWARNED)'}`).join(',') || 'none'} | ${((performance.now() - t0) / 1000).toFixed(0)}s`);
if (r.historyViolations.length || r.honestyViolations.length || r.planViolations.length) console.log('   ', [...r.planViolations, ...r.historyViolations, ...r.honestyViolations].slice(0, 4));
