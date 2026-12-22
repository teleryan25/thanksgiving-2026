import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EVENTS, EVENT_IDS, getEvent, type EventId } from '../domain/events';
import { baselineInput, eventBaselineInput, eventPlanSettings } from '../domain/fixtures';
import { resolveTasks } from '../domain/events';
import type { Plan } from '../domain/scheduler';
import { derive } from '../domain/state';
import { KEYS } from '../domain/storage';
import { fmtTime } from '../domain/time';
import { alertingTimers } from '../domain/timers';
import { acquireWakeLock, beep, releaseWakeLock, vibrate } from './alarm';
import { CookTab } from './CookTab';
import { setCurrentEvent } from './eventContext';
import { readEvent, readMode, safeStorage, useCookStore, usePlan, type Mode } from './hooks';
import { PrintCookbook, RecipesTab } from './RecipesTab';
import { SettingsSheet } from './Settings';
import { ShoppingTab } from './ShoppingTab';
import { SimBar } from './SimBar';
import { TimelineTab } from './TimelineTab';
import { diagAsync, planAsync } from './workerClient';

type Tab = 'cook' | 'timeline' | 'recipes' | 'shopping';
const TABS: [Tab, string, string][] = [
  ['cook', 'Cook', '🍳'],
  ['timeline', 'Timeline', '🕑'],
  ['recipes', 'Recipes', '📖'],
  ['shopping', 'Shopping', '🛒'],
];

export function App({ swUpdate }: { swUpdate: { ready: boolean; apply: () => void; subscribe: (cb: () => void) => () => void } }) {
  const kv = useMemo(() => safeStorage(), []);
  const [mode, setModeState] = useState<Mode>(() => readMode(kv));
  const [eventId, setEventState] = useState<EventId>(() => readEvent(kv));
  const setMode = useCallback(
    (m: Mode) => {
      kv.setItem(KEYS.mode, m);
      setModeState(m);
    },
    [kv],
  );
  const setEvent = useCallback(
    (id: EventId) => {
      kv.setItem(KEYS.event, id);
      setEventState(id);
    },
    [kv],
  );
  const ev = getEvent(eventId);
  const store = useCookStore(kv, mode, eventId);
  const { state, now, dispatch } = store;
  setCurrentEvent(ev, state.settings);
  const { plan } = usePlan(state, now);
  const [tab, setTab] = useState<Tab>('cook');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eventPicker, setEventPicker] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<{ ev: EventId; plan: Plan } | null>(null);
  const [audioVerified, setAudioVerified] = useState(false);
  const [, force] = useState(0);
  const toastTimer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => {
    if (!m) return;
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 4500);
  }, []);

  useEffect(() => swUpdate.subscribe(() => force((x) => x + 1)), [swUpdate]);
  useEffect(() => {
    document.title = `${ev.short} · Holiday Command Center`;
  }, [ev]);

  // Baseline schedule for the printable cookbook (computed off the main thread), for the cook's own
  // kitchen setup, pace and staffing.
  const setupKey = JSON.stringify([state.settings.pace, state.settings.cookware, state.settings.ovens, state.settings.burners]);
  useEffect(() => {
    let live = true;
    const ev2 = getEvent(eventId);
    const s2 = eventPlanSettings(ev2, { pace: state.settings.pace, cookware: state.settings.cookware, ovens: state.settings.ovens, burners: state.settings.burners });
    const input = eventId === 'thanksgiving-2026' ? baselineInput() : eventBaselineInput(ev2, { settings: s2, tasks: resolveTasks(ev2, s2) });
    void planAsync(input, eventId).then((p) => live && setBaseline({ ev: eventId, plan: p }));
    return () => {
      live = false;
    };
  }, [eventId, setupKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Foreground alarms: beep/vibrate while any timer is expired and unacknowledged.
  const alerting = alertingTimers(state.timers, now);
  const alertKey = alerting.map((t) => t.id).join(',');
  useEffect(() => {
    if (!alertKey) return;
    const fire = () => {
      if (document.visibilityState !== 'visible') return;
      if (state.settings.sound) beep(3);
      if (state.settings.vibration) vibrate();
    };
    fire();
    const id = window.setInterval(fire, 4000);
    return () => window.clearInterval(id);
  }, [alertKey, state.settings.sound, state.settings.vibration]);

  // Wake lock: (re)acquire when enabled and visible.
  useEffect(() => {
    if (!state.settings.wakeLock) {
      void releaseWakeLock();
      return;
    }
    void acquireWakeLock();
    const vis = () => document.visibilityState === 'visible' && void acquireWakeLock();
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [state.settings.wakeLock]);

  const d = derive(state.events, eventId);
  const statusClass = plan ? `status-${plan.status}` : '';
  const pct = plan ? Math.round((plan.progress.done / Math.max(1, plan.progress.total)) * 100) : 0;

  return (
    <div className="app">
      {mode === 'sim' && <SimBar state={state} plan={plan} now={now} dispatch={dispatch} toast={toast} exit={() => setMode('live')} />}
      <header className={`top no-print ${statusClass}`}>
        <div className="top-row">
          <div className="clock" data-testid="clock">
            {fmtTime(now)}
          </div>
          <button className="event-chip" onClick={() => setEventPicker(true)} data-testid="event-chip" aria-label={`Event: ${ev.name}. Change event`}>
            <span aria-hidden>{ev.emoji}</span> {ev.short} <span aria-hidden>▾</span>
          </button>
          <div className="spacer" />
          <button className="icon-btn" aria-label="Settings" onClick={() => setSettingsOpen(true)} data-testid="btn-settings">
            ⚙
          </button>
        </div>
        <div className="app-name small">Holiday Command Center</div>
        <div className="top-stats">
          <span>
            Target <b className="num">{fmtTime(d.targetMs)}</b>
          </span>
          <span data-testid="projected">
            {ev.meal} <b className="num proj">{plan?.dinnerMs ? fmtTime(plan.dinnerMs) : '…'}</b>{' '}
            {plan && (plan.status === 'on-target' ? 'on target' : plan.status === 'acceptable' ? `+${plan.lateMin} min` : plan.status === 'late' ? `${plan.lateMin} min late` : 'blocked')}
          </span>
          <span>
            Done <b className="num">{plan ? `${plan.progress.done}/${plan.progress.total}` : '…'}</b>
          </span>
        </div>
        <div className="progress" aria-label={`${pct}% complete`}>
          <i style={{ width: `${pct}%` }} />
        </div>
      </header>

      {store.notices.map((n, i) => (
        <div key={i} className="card warn no-print" style={{ margin: '10px 14px' }} role="alert">
          {n}{' '}
          <button className="btn small" onClick={() => store.dismissNotice(i)}>
            OK
          </button>
        </div>
      ))}
      {!store.saveOk && (
        <div className="card alert no-print" style={{ margin: '10px 14px' }}>
          Progress could not be saved on this device (storage full or private browsing). Keep this tab open.
        </div>
      )}

      <main key={`${eventId}-${mode}`}>
        {!plan ? (
          <div className="card" data-testid="planning">
            Planning…
          </div>
        ) : tab === 'cook' ? (
          <CookTab plan={plan} state={state} now={now} dispatch={dispatch} toast={toast} paused={d.paused} mode={mode} />
        ) : tab === 'timeline' ? (
          <TimelineTab plan={plan} now={now} dispatch={dispatch} toast={toast} />
        ) : tab === 'recipes' ? (
          <RecipesTab checks={state.recipeChecks} dispatch={dispatch} />
        ) : (
          <ShoppingTab checks={state.shopping} dispatch={dispatch} settings={state.settings} />
        )}
      </main>

      <PrintCookbook baseline={baseline?.ev === eventId ? baseline.plan : null} />

      <nav className="tabs no-print" role="tablist">
        {TABS.map(([id, label, ico]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
            <span className="ico" aria-hidden>
              {ico}
            </span>
            {label}
            {id === 'cook' && alerting.length > 0 && <span className="chip terra">{alerting.length}</span>}
          </button>
        ))}
      </nav>

      {toastMsg && (
        <div className="toast no-print" role="status" data-testid="toast" onClick={() => setToastMsg(null)}>
          {toastMsg}
        </div>
      )}

      {eventPicker && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Choose event" onClick={() => setEventPicker(false)} data-testid="event-picker">
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Choose event</h2>
            <p className="small muted">Each event keeps its own progress, timers, settings and shopping checks. Switching never changes or resets the other event.</p>
            {EVENT_IDS.map((id) => (
              <button
                key={id}
                className={`btn big ${id === eventId ? 'primary' : ''}`}
                style={{ width: '100%', marginBottom: 8, justifyContent: 'flex-start' }}
                data-testid={`event-${id}`}
                onClick={() => {
                  setEvent(id);
                  setEventPicker(false);
                }}
              >
                {EVENTS[id].emoji} {EVENTS[id].name}
              </button>
            ))}
          </div>
        </div>
      )}

      {settingsOpen && (
        <SettingsSheet
          state={state}
          plan={plan}
          dispatch={dispatch}
          toast={toast}
          onClose={() => setSettingsOpen(false)}
          mode={mode}
          setMode={setMode}
          eventId={eventId}
          setEvent={setEvent}
          runDiag={(full) => diagAsync(full, ev.dataVersion, eventId)}
          updateReady={swUpdate.ready}
          applyUpdate={swUpdate.apply}
          audioVerified={audioVerified}
          setAudioVerified={setAudioVerified}
        />
      )}
    </div>
  );
}
