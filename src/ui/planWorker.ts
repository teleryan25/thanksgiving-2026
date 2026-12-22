/// <reference lib="webworker" />
import { plan, type PlanInput } from '../domain/scheduler';
import { getEvent, resolveTasks, type EventId } from '../domain/events';
import { runDiagnostics } from '../domain/diagnostics';
import { recommendStart } from '../domain/recommend';
import type { Settings } from '../domain/state';

type Msg =
  | { id: number; kind?: 'plan'; input: Omit<PlanInput, 'tasks' | 'dishes'>; eventId: EventId }
  | { id: number; kind: 'diag'; full: boolean; version: string; eventId: EventId }
  | { id: number; kind: 'recommend'; eventId: EventId; settings: Settings };

const post = (m: unknown) => (self as unknown as Worker).postMessage(m);

self.onmessage = (e: MessageEvent<Msg>) => {
  const m = e.data;
  try {
    if (m.kind === 'diag') return post({ id: m.id, report: runDiagnostics({ full: m.full, version: m.version, eventId: m.eventId }) });
    const ev = getEvent(m.eventId);
    if (m.kind === 'recommend') {
      return post({ id: m.id, rec: recommendStart(ev, m.settings) });
    }
    post({ id: m.id, plan: plan({ ...m.input, tasks: resolveTasks(ev, m.input.settings), dishes: ev.dishes }) });
  } catch (err) {
    post({ id: m.id, error: String(err) });
  }
};
