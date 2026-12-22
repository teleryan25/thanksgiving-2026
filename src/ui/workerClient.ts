import type { DiagReport } from '../domain/diagnostics';
import { runDiagnostics } from '../domain/diagnostics';
import { getEvent, resolveTasks, type EventId } from '../domain/events';
import { recommendStart, type Recommendation, type StartTrial } from '../domain/recommend';
import { plan as planSync, type Plan, type PlanInput } from '../domain/scheduler';
import type { Settings } from '../domain/state';

/** One background worker for heavy computation, with a main-thread fallback. */
let worker: Worker | null | undefined;
let seq = 0;
type Reply = { plan?: Plan; report?: DiagReport; rec?: Recommendation; trials?: StartTrial[]; error?: string };
const waiting = new Map<number, (v: Reply) => void>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./planWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<Reply & { id: number }>) => {
      waiting.get(e.data.id)?.(e.data);
      waiting.delete(e.data.id);
    };
    worker.onerror = () => {
      worker = null;
      for (const [, cb] of waiting) cb({ error: 'worker failed' });
      waiting.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

function ask<T>(msg: Record<string, unknown>, fallback: () => T, pick: (v: Reply) => T | undefined, timeoutMs: number): Promise<T> {
  const w = getWorker();
  if (!w) return Promise.resolve(fallback());
  const id = ++seq;
  return new Promise<T>((resolve) => {
    const timer = window.setTimeout(() => {
      waiting.delete(id);
      resolve(fallback());
    }, timeoutMs);
    waiting.set(id, (v) => {
      window.clearTimeout(timer);
      const r = pick(v);
      resolve(r === undefined ? fallback() : r);
    });
    w.postMessage({ id, ...msg });
  });
}

/** Plan off the main thread. The worker rebuilds the task list from the event id and settings. */
export function planAsync(input: PlanInput, eventId: EventId): Promise<Plan> {
  const { tasks: _t, dishes: _d, ...rest } = input;
  const ev = getEvent(eventId);
  return ask({ kind: 'plan', input: rest, eventId }, () => planSync({ ...input, tasks: resolveTasks(ev, input.settings), dishes: ev.dishes }), (v) => v.plan, 12_000);
}

export function diagAsync(full: boolean, version: string, eventId: EventId): Promise<DiagReport> {
  return ask({ kind: 'diag', full, version, eventId }, () => runDiagnostics({ full, version, eventId }), (v) => v.report, full ? 300_000 : 60_000);
}

export function recommendAsync(eventId: EventId, settings: Settings): Promise<Recommendation> {
  return ask({ kind: 'recommend', eventId, settings }, () => recommendStart(getEvent(eventId), settings), (v) => v.rec, 180_000);
}
