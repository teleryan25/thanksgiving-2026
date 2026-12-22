/**
 * Versioned, validated local persistence. Each event has its own live and simulation keys, so progress,
 * timers, settings and shopping checks never mix between events, and a reset only touches one event.
 * Thanksgiving keeps its original keys (`tcc:state:*`); its v2 documents are migrated in place to v3
 * without dropping progress. Each section is validated independently so one corrupt section never wipes
 * progress elsewhere. Unparseable data is backed up under a `tcc:corrupt:*` key before starting fresh.
 */
import { EVENTS, getEvent, type EventId } from './events';
import { eventAt } from './time';
import { isTimer } from './timers';
import { LEGACY_EVENT, STATE_VERSION, initialState, isEvent, sanitizeFlags, sanitizeSettings, type CookEvent, type CookState, type DrinkLog } from './state';

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export class MemoryKV implements KV {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  keys() {
    return [...this.map.keys()];
  }
}

/** Thanksgiving keys are unchanged from the original release (kept for compatibility). */
export const KEYS = {
  live: 'tcc:state:live',
  sim: 'tcc:state:sim',
  /** Pre-release v1 key (different shape) — migrated on first load. */
  legacyV1: 'tcc:v1',
  mode: 'tcc:mode',
  /** Which event the app shows. */
  event: 'hcc:event',
} as const;

export const keyFor = (eventId: EventId, namespace: 'live' | 'sim'): string => EVENTS[eventId].storageKeys[namespace];

export interface LoadResult {
  state: CookState;
  notices: string[];
  source: 'fresh' | 'stored' | 'migrated' | 'recovered';
}

function backup(kv: KV, raw: string, now: number): string {
  const key = `tcc:corrupt:${now}`;
  try {
    kv.setItem(key, raw);
  } catch {
    /* storage full — nothing more we can do */
  }
  return key;
}

/** v1 (pre-release) shape: per-task progress map and target as "HH:MM". Thanksgiving only. */
interface V1 {
  version: 1;
  progress?: Record<string, { startedAt?: number; completedAt?: number; skipped?: boolean }>;
  target?: string;
  shopping?: Record<string, boolean>;
  timers?: unknown[];
}

export function migrateV1(v1: V1, now: number): { state: CookState; notices: string[] } {
  const notices: string[] = ['Migrated saved data from version 1.'];
  const st = initialState('live', now, LEGACY_EVENT);
  const ids = EVENTS[LEGACY_EVENT].allTaskIds;
  const events: CookEvent[] = [];
  let n = 0;
  const id = () => `ev-live-m${++n}`;
  for (const [taskId, p] of Object.entries(v1.progress ?? {})) {
    if (!ids.has(taskId)) {
      notices.push(`Dropped unknown task "${taskId}" from old data.`);
      continue;
    }
    if (p.skipped) events.push({ type: 'skip', id: id(), at: p.completedAt ?? p.startedAt ?? now, taskId, unsafeConfirmed: true, reason: 'migrated' });
    else {
      if (p.startedAt != null) events.push({ type: 'start', id: id(), at: p.startedAt, taskId });
      if (p.completedAt != null) events.push({ type: 'complete', id: id(), at: p.completedAt, taskId, safetyConfirmed: true, earlyConfirmed: true });
    }
  }
  events.sort((a, b) => a.at - b.at);
  const m = /^(\d{1,2}):(\d{2})$/.exec(v1.target ?? '');
  if (m) events.push({ type: 'setTarget', id: id(), at: now, ms: eventAt(Number(m[1]), Number(m[2])) });
  return {
    state: { ...st, seq: n, events, shopping: sanitizeFlags(v1.shopping), timers: (v1.timers ?? []).filter(isTimer) },
    notices,
  };
}

const isDrink = (x: unknown): x is DrinkLog => !!x && typeof x === 'object' && typeof (x as DrinkLog).id === 'string' && Number.isFinite((x as DrinkLog).at) && typeof (x as DrinkLog).kind === 'string';

/** Validate a parsed document section by section (v2 and v3 share the state shape). */
export function sanitizeState(doc: Record<string, unknown>, namespace: 'live' | 'sim', now: number, eventId: EventId = LEGACY_EVENT): { state: CookState; notices: string[] } {
  const notices: string[] = [];
  const base = initialState(namespace, now, eventId);
  const rawEvents = Array.isArray(doc.events) ? doc.events : [];
  if (!Array.isArray(doc.events) && doc.events !== undefined) notices.push('Saved cooking log was unreadable and was reset.');
  const events = rawEvents.filter((e): e is CookEvent => isEvent(e, eventId));
  if (events.length < rawEvents.length) notices.push(`Ignored ${rawEvents.length - events.length} damaged log entr${rawEvents.length - events.length === 1 ? 'y' : 'ies'}; the rest of your progress was kept.`);
  const rawTimers = Array.isArray(doc.timers) ? doc.timers : [];
  const timers = rawTimers.filter(isTimer);
  if (timers.length < rawTimers.length) notices.push(`Ignored ${rawTimers.length - timers.length} damaged timer(s).`);
  const undone = Array.isArray(doc.undone) ? (doc.undone as unknown[]).filter((u): u is CookState['undone'][number] => !!u && typeof u === 'object' && isEvent((u as { event: unknown }).event, eventId)) : [];
  const drinks = Array.isArray(doc.drinks) ? (doc.drinks as unknown[]).filter(isDrink) : [];
  const state: CookState = {
    ...base,
    createdAt: typeof doc.createdAt === 'number' ? doc.createdAt : now,
    seq: Number.isInteger(doc.seq) ? (doc.seq as number) : events.length + timers.length + 100,
    events,
    undone,
    timers,
    shopping: sanitizeFlags(doc.shopping),
    recipeChecks: sanitizeFlags(doc.recipeChecks),
    settings: sanitizeSettings(doc.settings, eventId),
    drinks,
  };
  if (namespace === 'sim') state.simNow = typeof doc.simNow === 'number' ? doc.simNow : base.simNow!;
  // Ensure ids stay unique after recovery.
  const maxSeq = Math.max(0, ...[...events.map((e) => e.id), ...timers.map((t) => t.id), ...drinks.map((d) => d.id)].map((s) => Number(/(\d+)$/.exec(s)?.[1] ?? 0)));
  if (state.seq < maxSeq) state.seq = maxSeq;
  return { state, notices };
}

export function loadState(kv: KV, namespace: 'live' | 'sim', now: number, eventId: EventId = LEGACY_EVENT): LoadResult {
  const ev = getEvent(eventId);
  const key = ev.storageKeys[namespace];
  const raw = kv.getItem(key);
  const fresh = () => initialState(namespace, now, ev.id);
  if (raw == null) {
    if (namespace === 'live' && ev.id === LEGACY_EVENT) {
      const legacy = kv.getItem(KEYS.legacyV1);
      if (legacy != null) {
        try {
          const v1 = JSON.parse(legacy) as V1;
          if (v1?.version === 1) {
            const { state, notices } = migrateV1(v1, now);
            saveState(kv, state, now);
            kv.removeItem(KEYS.legacyV1);
            return { state, notices, source: 'migrated' };
          }
        } catch {
          const b = backup(kv, legacy, now);
          kv.removeItem(KEYS.legacyV1);
          return { state: fresh(), notices: [`Old saved data was unreadable; a copy was kept as ${b}.`], source: 'recovered' };
        }
      }
    }
    return { state: fresh(), notices: [], source: 'fresh' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const b = backup(kv, raw, now);
    return { state: fresh(), notices: [`Saved data was corrupted and could not be read. A copy was kept as ${b}. Starting fresh.`], source: 'recovered' };
  }
  if (!parsed || typeof parsed !== 'object') {
    const b = backup(kv, raw, now);
    return { state: fresh(), notices: [`Saved data had an unexpected shape. A copy was kept as ${b}.`], source: 'recovered' };
  }
  const env = parsed as { version?: unknown; state?: unknown };
  if (env.version === 1 && ev.id === LEGACY_EVENT) {
    const { state, notices } = migrateV1(env as unknown as V1, now);
    return { state, notices, source: 'migrated' };
  }
  // v2 = the original Thanksgiving-only format: same state shape, no event id.
  if (env.version === 2 && ev.id === LEGACY_EVENT && env.state && typeof env.state === 'object') {
    const { state, notices } = sanitizeState(env.state as Record<string, unknown>, namespace, now, ev.id);
    saveState(kv, state, now);
    return { state, notices: notices.length ? notices : ['Your Thanksgiving data was upgraded to the Holiday Command Center format. Nothing was reset.'], source: notices.length ? 'recovered' : 'migrated' };
  }
  if (env.version !== STATE_VERSION || !env.state || typeof env.state !== 'object') {
    const b = backup(kv, raw, now);
    return { state: fresh(), notices: [`Saved data is from an unknown version (${String(env.version)}). A copy was kept as ${b}.`], source: 'recovered' };
  }
  const stored = env.state as Record<string, unknown>;
  if (stored.eventId !== ev.id) {
    const b = backup(kv, raw, now);
    return { state: fresh(), notices: [`Saved data under ${ev.short} belonged to a different event (${String(stored.eventId)}). A copy was kept as ${b}; nothing was mixed in.`], source: 'recovered' };
  }
  const { state, notices } = sanitizeState(stored, namespace, now, ev.id);
  return { state, notices, source: notices.length ? 'recovered' : 'stored' };
}

export function saveState(kv: KV, state: CookState, now: number): boolean {
  try {
    kv.setItem(getEvent(state.eventId).storageKeys[state.namespace], JSON.stringify({ version: STATE_VERSION, savedAt: now, state }));
    return true;
  } catch {
    return false;
  }
}

export function clearState(kv: KV, namespace: 'live' | 'sim', eventId: EventId = LEGACY_EVENT): void {
  kv.removeItem(getEvent(eventId).storageKeys[namespace]);
}
