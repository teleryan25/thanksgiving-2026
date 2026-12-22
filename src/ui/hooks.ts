import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Plan, PlanInput } from '../domain/scheduler';
import { planAsync } from './workerClient';
import { DEFAULT_EVENT, isEventId, type EventId } from '../domain/events';
import { ActionError, initialState, planInputFrom, reduce, type Action, type CookState } from '../domain/state';
import { KEYS, keyFor, loadState, saveState, type KV } from '../domain/storage';
import { MINUTE } from '../domain/time';

export type Mode = 'live' | 'sim';

export function safeStorage(): KV {
  try {
    const k = '__tcc_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  }
}

export function readMode(kv: KV): Mode {
  return kv.getItem(KEYS.mode) === 'sim' ? 'sim' : 'live';
}

export function readEvent(kv: KV): EventId {
  const v = kv.getItem(KEYS.event);
  return isEventId(v) ? v : DEFAULT_EVENT;
}

/** Re-render every `ms` (and immediately when the page becomes visible again). */
export function useTicker(ms = 1000): number {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), ms);
    const vis = () => document.visibilityState === 'visible' && setTick(Date.now());
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('focus', vis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('focus', vis);
    };
  }, [ms]);
  return tick;
}

export interface Store {
  eventId: EventId;
  mode: Mode;
  state: CookState;
  now: number;
  dispatch: (a: Action) => { ok: boolean; message?: string };
  notices: string[];
  dismissNotice: (i: number) => void;
  saveOk: boolean;
}

/** Loads/saves the namespace's state and injects the right clock (real or simulated). */
export function useCookStore(kv: KV, mode: Mode, eventId: EventId): Store {
  const realNow = useTicker(1000);
  const [{ state, notices }, setBundle] = useState(() => {
    const r = loadState(kv, mode, Date.now(), eventId);
    return { state: r.state, notices: r.notices };
  });
  const [saveOk, setSaveOk] = useState(true);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const r = loadState(kv, mode, Date.now(), eventId);
    setBundle({ state: r.state, notices: r.notices });
  }, [kv, mode, eventId]);

  const matches = state.namespace === mode && state.eventId === eventId;
  // Persist on every change (only the event/namespace this state belongs to).
  useEffect(() => {
    if (state.namespace !== mode || state.eventId !== eventId) return;
    setSaveOk(saveState(kv, state, Date.now()));
  }, [kv, state, mode, eventId]);

  // Pick up changes from another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === keyFor(eventId, mode)) {
        const r = loadState(kv, mode, Date.now(), eventId);
        setBundle((b) => ({ state: r.state, notices: b.notices }));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [kv, mode, eventId]);

  const now = mode === 'sim' ? (state.simNow ?? realNow) : realNow;

  const dispatch = useCallback(
    (a: Action) => {
      const cur = stateRef.current;
      if (cur.eventId !== eventId || cur.namespace !== mode) return { ok: false, message: 'Still loading — try again.' };
      const t = mode === 'sim' ? (cur.simNow ?? Date.now()) : Date.now();
      try {
        const r = reduce(cur, a, t);
        stateRef.current = r.state;
        setBundle((b) => ({ ...b, state: r.state }));
        return { ok: true, ...(r.message ? { message: r.message } : {}) };
      } catch (err) {
        if (err instanceof ActionError) return { ok: false, message: err.message };
        throw err;
      }
    },
    [mode, eventId],
  );

  return {
    eventId,
    mode,
    state: matches ? state : initialState(mode, Date.now(), eventId),
    now,
    dispatch,
    notices,
    dismissNotice: (i) => setBundle((b) => ({ ...b, notices: b.notices.filter((_, j) => j !== i) })),
    saveOk,
  };
}

/** Plan in a Web Worker so the UI never janks; recomputes on state change and each minute. */
export function usePlan(state: CookState, now: number): { plan: Plan | null; input: PlanInput; computing: boolean } {
  const minute = Math.floor(now / MINUTE);
  const [result, setResult] = useState<{ plan: Plan; key: PlanInput; ev: string; ns: string } | null>(null);
  const prevRef = useRef<Plan | null>(null);
  const input = useMemo(() => {
    const base = planInputFrom(state, now);
    // Stability hint: the previous plan's start times for tasks still scheduled.
    const prev = prevRef.current;
    if (!prev || prev.tasks === undefined) return base;
    const hint: Record<string, number> = {};
    for (const [id, x] of Object.entries(prev.tasks)) if (x.status === 'scheduled' && x.startMs != null) hint[id] = x.startMs;
    return { ...base, hint };
  }, [state, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  // A plan for another event must never be shown.
  useEffect(() => {
    prevRef.current = null;
    setResult(null);
  }, [state.eventId, state.namespace]);
  useEffect(() => {
    let live = true;
    void planAsync(input, state.eventId).then((p) => {
      if (!live) return;
      prevRef.current = p;
      setResult({ plan: p, key: input, ev: state.eventId, ns: state.namespace });
    });
    return () => {
      live = false;
    };
  }, [input]);
  const ok = result && result.ev === state.eventId && result.ns === state.namespace;
  return { plan: ok ? result.plan : null, input, computing: result?.key !== input };
}
