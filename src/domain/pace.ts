/**
 * Cook pace. The factor is a planning assumption (not measured data) applied ONCE to the cook's own
 * hands-on minutes: active prep durations and the lead/tail/check-in minutes of passive or periodic
 * tasks. It never touches unattended bake/chill/soak time, food-safety minimums, exact waits or
 * appliance time. Planned minutes are rounded UP to whole minutes.
 */
import type { TaskDef } from './model';

export const PACE_OPTIONS = [
  { value: 1.0, label: 'Fast', note: 'recipe-writer speed' },
  { value: 1.15, label: 'Standard', note: '+15% on hands-on work' },
  { value: 1.25, label: 'Relaxed', note: '+25% on hands-on work' },
  { value: 1.4, label: 'Extra buffer', note: '+40% on hands-on work' },
] as const;

export function paceLabel(p: number): string {
  const o = PACE_OPTIONS.find((x) => Math.abs(x.value - p) < 1e-9);
  return o ? `${o.label} ×${p.toFixed(2)}` : `×${p.toFixed(2)}`;
}

const up = (x: number, f: number) => Math.ceil(x * f - 1e-9);
/** Check-in/lead/tail minutes scale with ordinary rounding (a 1-min stir stays 1 min at ×1.25; 2 → 3). */
const near = (x: number, f: number) => Math.max(1, Math.round(x * f + 1e-9));

/** Whether the task's main duration is the cook's own work (scales) or set by heat/chemistry (fixed). */
export function durationScales(t: TaskDef): boolean {
  if (t.attention !== 'active') return false;
  return (t.pace ?? (t.kind === 'prep' ? 'scale' : 'fixed')) === 'scale';
}

export function paceTask(t: TaskDef, f: number): TaskDef {
  if (Math.abs(f - 1) < 1e-9) return t;
  const raw: NonNullable<TaskDef['raw']> = {
    duration: t.duration,
    ...(t.lead != null ? { lead: t.lead } : {}),
    ...(t.tail != null ? { tail: t.tail } : {}),
    ...(t.checkpoints ? { checkpointDur: t.checkpoints.map((c) => c.dur) } : {}),
  };
  const out: TaskDef = { ...t, raw };
  if (durationScales(t)) out.duration = { min: up(t.duration.min, f), nominal: up(t.duration.nominal, f), max: up(t.duration.max, f) };
  if (t.attention !== 'active' && t.attention !== 'external') {
    if (t.lead) out.lead = near(t.lead, f);
    if (t.tail) out.tail = near(t.tail, f);
    if (t.checkpoints) out.checkpoints = t.checkpoints.map((c) => ({ ...c, dur: near(c.dur, f) }));
  }
  return out;
}

export function applyPace(tasks: TaskDef[], f: number): TaskDef[] {
  if (Math.abs(f - 1) < 1e-9) return tasks;
  return tasks.map((t) => paceTask(t, f));
}
