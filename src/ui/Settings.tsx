import { useEffect, useState } from 'react';
import type { DiagReport } from '../domain/diagnostics';
import { EVENTS, EVENT_IDS, eventAt, getEvent, type EventId } from '../domain/events';
import { PACE_OPTIONS, paceLabel } from '../domain/pace';
import { paceInsight } from '../domain/paceLearning';
import type { Plan } from '../domain/scheduler';
import { derive, describeEvent, type CookState } from '../domain/state';
import { fmtDay, fmtTime, toTimeInput } from '../domain/time';
import { beep, unlockAudio, vibrate } from './alarm';
import { Sheet, type Dispatch } from './common';
import { currentTasks } from './eventContext';
import { envChecks, offlineStatus, type EnvCheck } from './env';

interface Props {
  state: CookState;
  plan: Plan | null;
  dispatch: Dispatch;
  toast: (m: string) => void;
  onClose: () => void;
  mode: 'live' | 'sim';
  setMode: (m: 'live' | 'sim') => void;
  eventId: EventId;
  setEvent: (id: EventId) => void;
  runDiag: (full: boolean) => Promise<DiagReport>;
  updateReady: boolean;
  applyUpdate: () => void;
  audioVerified: boolean;
  setAudioVerified: (v: boolean) => void;
}

export function SettingsSheet(props: Props) {
  const { state, dispatch, toast, onClose, mode, setMode } = props;
  const ev = getEvent(props.eventId);
  const d = derive(state.events, ev.id);
  const s = state.settings;
  const insight = paceInsight(state, currentTasks());
  const stats = props.plan?.stats;
  const [confirmReset, setConfirmReset] = useState<null | 'progress' | 'all'>(null);
  const [report, setReport] = useState<DiagReport | null>(null);
  const [running, setRunning] = useState(false);
  const [env, setEnv] = useState<EnvCheck[]>([]);
  const [offline, setOffline] = useState<string>('checking…');
  const [heardPrompt, setHeardPrompt] = useState(false);

  useEffect(() => {
    void offlineStatus().then((o) => setOffline(o.ready ? `✓ Offline-ready (${o.cached}/${o.total} files cached, v${o.version})` : `Not offline-ready yet: ${o.detail}`));
  }, []);

  const setTime = (type: 'setTarget' | 'setTurkeyEta' | 'setKitchenStart', v: string) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return;
    dispatch({ type, ms: eventAt(ev, Number(m[1]), Number(m[2])) });
  };
  const turkeyArrived = props.plan?.tasks['turkey-arrive']?.status === 'done';

  return (
    <Sheet title="Settings" onClose={onClose} testId="settings">
      <h3>Event</h3>
      <p className="small muted">Each event has its own progress, timers, settings and shopping checks.</p>
      <div className="btns">
        {EVENT_IDS.map((id) => (
          <button key={id} className={`btn ${id === ev.id ? 'primary' : ''}`} onClick={() => props.setEvent(id)} data-testid={`settings-event-${id}`}>
            {EVENTS[id].emoji} {EVENTS[id].name}
          </button>
        ))}
      </div>

      <h3>{ev.meal}</h3>
      <label className="field">
        {ev.meal} target ({fmtDay(d.targetMs)})
        <input type="time" value={toTimeInput(d.targetMs)} onChange={(e) => setTime('setTarget', e.target.value)} data-testid="input-target" />
      </label>
      <label className="field">
        Kitchen start ({fmtDay(d.kitchenStartMs)})
        <input type="time" value={toTimeInput(d.kitchenStartMs)} onChange={(e) => setTime('setKitchenStart', e.target.value)} data-testid="input-start" />
      </label>
      {ev.id === 'christmas-2026' && (
        <div className="card small" data-testid="start-advice">
          Earliest start {fmtTime(ev.defaults.earliestStartMs ?? ev.defaults.kitchenStartMs)} (fixed). The plan never starts earlier or shortens work to make {fmtTime(ev.defaults.targetMs)}; if it cannot, it shows an honest later forecast.
          {props.plan && (
            <div>
              With these settings: <b>{props.plan.dinnerMs ? fmtTime(props.plan.dinnerMs) : '—'}</b> ({props.plan.status === 'on-target' ? 'on time' : `${props.plan.lateMin} min after the target`}).
            </div>
          )}
        </div>
      )}
      {ev.id === 'christmas-2026' && (
        <>
          <h3>Indra (optional second cook)</h3>
          <p className="small muted">Her tasks are clearly separate and never block yours. Final 90 minutes: buffet setup, plating the bacon, finishing fruit and punch, whisking and cooking the eggs. From 8:30: also fruit prep, punch base, casserole prep and the cleanup block.</p>
          <div className="btns" role="radiogroup" aria-label="Indra">
            {(
              [
                ['none', 'Not helping', {}],
                ['late', 'Final 90 minutes', { indraLate: true }],
                ['more', 'From 8:30', { indraMore: true }],
              ] as const
            ).map(([k, label, flags]) => {
              const cur = s.cookware.indraMore ? 'more' : s.cookware.indraLate ? 'late' : 'none';
              return (
                <button
                  key={k}
                  role="radio"
                  aria-checked={cur === k}
                  className={`btn ${cur === k ? 'primary' : ''}`}
                  data-testid={`indra-${k}`}
                  onClick={() => dispatch({ type: 'settings', patch: { cookware: { indraLate: false, indraMore: false, ...flags } } })}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </>
      )}

      <h3>Pace</h3>
      <p className="small muted">How long your hands-on work takes compared with the recipe writers. Applied once to prep and check-in minutes — never to bake, chill or soak times. A planning assumption, not a measurement.</p>
      <div className="btns" role="radiogroup" aria-label="Pace">
        {PACE_OPTIONS.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={Math.abs(s.pace - o.value) < 1e-9}
            className={`btn ${Math.abs(s.pace - o.value) < 1e-9 ? 'primary' : ''}`}
            onClick={() => dispatch({ type: 'settings', patch: { pace: o.value } })}
            data-testid={`pace-${o.value}`}
          >
            {o.label} ×{o.value.toFixed(2)}
          </button>
        ))}
      </div>
      {stats && (
        <p className="small" data-testid="pace-stats">
          Hands-on: <b>{stats.activeRawMin} min</b> at recipe pace → <b>{stats.activeMin} min</b> planned ({paceLabel(s.pace)}). {Math.round(stats.utilizationPre * 100)}% of the morning before the final 30 minutes; largest flex block{' '}
          {stats.flexMin} min.
        </p>
      )}
      {insight.observed != null && (
        <div className="card small" data-testid="pace-insight">
          Observed today: your hands-on prep took <b>×{insight.observed.toFixed(2)}</b> the recipe time over {insight.samples.length} tasks (planned {paceLabel(insight.planned)}).
          {insight.suggestion != null && !insight.dismissed ? (
            <div className="btns">
              <button
                className="btn small primary"
                onClick={() => dispatch({ type: 'settings', patch: { pace: insight.suggestion!, paceSuggestionDismissedAt: Date.now() } })}
                data-testid="btn-pace-accept"
              >
                Use {paceLabel(insight.suggestion)}
              </button>
              <button className="btn small" onClick={() => dispatch({ type: 'settings', patch: { paceSuggestionDismissedAt: Date.now() } })} data-testid="btn-pace-dismiss">
                Keep current
              </button>
            </div>
          ) : (
            <span> {insight.suggestion == null ? 'That matches your setting.' : 'Suggestion dismissed.'}</span>
          )}
        </div>
      )}
      <button className="btn small" onClick={() => dispatch({ type: 'settings', patch: { paceHistoryResetAt: Date.now() } })} data-testid="btn-pace-reset">
        Reset observed pace history
      </button>

      {ev.hasTurkey && <h3>Turkey (Devin)</h3>}
      {ev.hasTurkey && (
        <>
      <label className="field">
        Turkey ETA
        <input type="time" value={toTimeInput(d.turkeyEtaMs)} onChange={(e) => setTime('setTurkeyEta', e.target.value)} data-testid="input-turkey" />
      </label>
      <div className="row">
        <span className="grow">{turkeyArrived ? '✓ Turkey has arrived' : `Expected ${fmtTime(d.turkeyEtaMs)}`}</span>
        {!turkeyArrived && (
          <button className="btn" data-testid="btn-turkey-arrived" onClick={() => toast(dispatch({ type: 'complete', taskId: 'turkey-arrive' }).message ?? 'Turkey arrived — check it reads 165°F.')}>
            Turkey arrived
          </button>
        )}
      </div>
      <label className="switch">
        <span>Devin (or a helper) carves the turkey</span>
        <input type="checkbox" checked={s.helperCarvesTurkey} onChange={(e) => dispatch({ type: 'settings', patch: { helperCarvesTurkey: e.target.checked } })} />
      </label>
        </>
      )}

      <h3>Kitchen equipment</h3>
      <div className="switch">
        <span>Burners</span>
        <span className="row">
          <button className="btn small" aria-label="Fewer burners" onClick={() => dispatch({ type: 'settings', patch: { burners: Math.max(1, s.burners - 1) } })}>
            −
          </button>
          <b className="num" data-testid="burners">
            {s.burners}
          </b>
          <button className="btn small" aria-label="More burners" onClick={() => dispatch({ type: 'settings', patch: { burners: Math.min(8, s.burners + 1) } })}>
            +
          </button>
        </span>
      </div>
      {ev.ovens.length > 1 &&
        ev.ovens.map((o) => (
          <label key={o.id} className="switch">
            <span>
              {o.name} available ({o.racks} racks)
              <div className="small muted">Off = everything bakes in the other oven, one temperature at a time.</div>
            </span>
            <input type="checkbox" checked={s.ovens[o.id] !== false} onChange={(e) => dispatch({ type: 'settings', patch: { ovens: { [o.id]: e.target.checked } } })} data-testid={`oven-${o.id}`} />
          </label>
        ))}
      {ev.cookware.filter((c) => !c.id.startsWith('indra')).map((c) => (
        <label key={c.id} className="switch">
          <span>
            {c.name}
            {c.note && <div className="small muted">{c.note}</div>}
          </span>
          <input type="checkbox" checked={s.cookware[c.id] !== false} onChange={(e) => dispatch({ type: 'settings', patch: { cookware: { [c.id]: e.target.checked } } })} data-testid={`ware-${c.id}`} />
        </label>
      ))}
      {ev.onDemand.length > 0 && (
        <>
          <h3>Drinks (on demand)</h3>
          {(['latteCount', 'coffeeCount'] as const).map((k) => (
            <div key={k} className="switch">
              <span>{k === 'latteCount' ? 'Maple-cinnamon lattes to shop for' : 'Plain coffees to shop for'}</span>
              <span className="row">
                <button className="btn small" aria-label={`Fewer ${k}`} onClick={() => dispatch({ type: 'settings', patch: { [k]: Math.max(0, s[k] - 1) } })}>
                  −
                </button>
                <b className="num" data-testid={`count-${k}`}>
                  {s[k]}
                </b>
                <button className="btn small" aria-label={`More ${k}`} onClick={() => dispatch({ type: 'settings', patch: { [k]: Math.min(12, s[k] + 1) } })}>
                  +
                </button>
              </span>
            </div>
          ))}
          <label className="switch">
            <span>
              Someone else volunteered to make drinks
              <div className="small muted">Drinks are never on your meal plan either way; this just labels who makes them.</div>
            </span>
            <input type="checkbox" checked={s.drinkHelper} onChange={(e) => dispatch({ type: 'settings', patch: { drinkHelper: e.target.checked } })} />
          </label>
        </>
      )}
      <label className="switch">
        <span>Kitchen above 90°F (1-hour food safety limit)</span>
        <input type="checkbox" checked={s.hotRoom} onChange={(e) => dispatch({ type: 'settings', patch: { hotRoom: e.target.checked } })} />
      </label>

      <h3>Alerts</h3>
      <div className="card warn small">
        Alarms only work while this app is open and on screen. iPhone suspends web apps in the background and when locked — <b>set a backup timer in the Clock app for anything critical</b>.
      </div>
      <label className="switch">
        <span>Alarm sound {mode === 'sim' && <span className="small muted">(in simulation too)</span>}</span>
        <input
          type="checkbox"
          checked={s.sound}
          data-testid="chk-sound"
          onChange={async (e) => {
            const on = e.target.checked;
            if (on) await unlockAudio();
            dispatch({ type: 'settings', patch: { sound: on } });
          }}
        />
      </label>
      <div className="row" style={{ margin: '8px 0' }}>
        <button
          className="btn"
          data-testid="btn-test-sound"
          onClick={async () => {
            const ok = (await unlockAudio()) && beep(3);
            if (!ok) toast('This browser blocked audio. Check the silent switch and volume.');
            else setHeardPrompt(true);
          }}
        >
          🔔 Test sound
        </button>
        {heardPrompt && (
          <>
            <button
              className="btn sage"
              onClick={() => {
                props.setAudioVerified(true);
                setHeardPrompt(false);
              }}
            >
              I heard it
            </button>
            <button
              className="btn"
              onClick={() => {
                props.setAudioVerified(false);
                setHeardPrompt(false);
                toast('Check the ring/silent switch and media volume, then try again.');
              }}
            >
              Didn&apos;t hear it
            </button>
          </>
        )}
        {props.audioVerified && <span className="chip sage">Sound verified</span>}
      </div>
      <label className="switch">
        <span>Vibrate on alarm (Android)</span>
        <input
          type="checkbox"
          checked={s.vibration}
          onChange={(e) => {
            if (e.target.checked) vibrate([100]);
            dispatch({ type: 'settings', patch: { vibration: e.target.checked } });
          }}
        />
      </label>
      <label className="switch">
        <span>Keep screen awake while cooking</span>
        <input type="checkbox" checked={s.wakeLock} onChange={(e) => dispatch({ type: 'settings', patch: { wakeLock: e.target.checked } })} />
      </label>

      <h3>Offline</h3>
      <p data-testid="offline-status">{offline}</p>
      {props.updateReady && (
        <div className="card warn">
          A new version is downloaded. It will NOT switch automatically during cooking.{' '}
          <button className="btn small" onClick={props.applyUpdate}>
            Update now
          </button>
        </div>
      )}

      <h3>Simulation</h3>
      <p className="small muted">
        Rehearse {ev.name} on a virtual clock starting {fmtDay(ev.defaults.kitchenStartMs)} {fmtTime(ev.defaults.kitchenStartMs)}. Separate storage — your real progress is never touched.
      </p>
      {mode === 'live' ? (
        <button
          className="btn primary"
          data-testid="btn-enter-sim"
          onClick={() => {
            setMode('sim');
            onClose();
          }}
        >
          Enter simulation
        </button>
      ) : (
        <button
          className="btn primary"
          data-testid="btn-exit-sim"
          onClick={() => {
            setMode('live');
            onClose();
          }}
        >
          Return to live
        </button>
      )}

      <h3>Diagnostics</h3>
      <div className="btns">
        <button
          className="btn"
          disabled={running}
          data-testid="btn-diag"
          onClick={async () => {
            setRunning(true);
            const [r, e] = await Promise.all([props.runDiag(false), envChecks(props.audioVerified)]);
            setReport(r);
            setEnv(e);
            setRunning(false);
          }}
        >
          {running ? 'Running…' : 'Run diagnostics'}
        </button>
        <button
          className="btn"
          disabled={running}
          onClick={async () => {
            setRunning(true);
            const [r, e] = await Promise.all([props.runDiag(true), envChecks(props.audioVerified)]);
            setReport(r);
            setEnv(e);
            setRunning(false);
          }}
        >
          + full simulation (slow)
        </button>
      </div>
      {report && (
        <div className="card" data-testid="diag-report">
          <b>
            {report.passed} passed, {report.failed} failed
          </b>
          <div className="small muted">
            {new Date(report.ranAt).toLocaleString()} · data v{report.version} · build {__BUILD_TIME__}
          </div>
          <table className="simple">
            <tbody>
              {report.results.map((r) => (
                <tr key={r.name}>
                  <td className={r.pass ? 'diag-pass' : 'diag-fail'}>{r.pass ? 'PASS' : 'FAIL'}</td>
                  <td>
                    {r.name}
                    <div className="small muted">
                      expected {r.expected} · actual {r.actual} · {r.ms} ms{r.details ? ` · ${r.details}` : ''}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>This device</h4>
          <table className="simple">
            <tbody>
              {env.map((c) => (
                <tr key={c.name}>
                  <td className={c.verified ? 'diag-pass' : c.verified === null ? 'diag-info' : 'diag-fail'}>{c.verified ? 'VERIFIED' : c.verified === null ? (c.capability ? 'CAPABLE' : 'N/A') : c.capability ? 'NOT YET' : 'NO'}</td>
                  <td>
                    {c.name}
                    <div className="small muted">{c.detail}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>History</h3>
      <div className="card small" style={{ maxHeight: 220, overflowY: 'auto' }} data-testid="history">
        {state.events.length === 0 && <p className="muted">No actions yet.</p>}
        {[...state.events].reverse().map((e) => (
          <div key={e.id}>
            <span className="num">{fmtTime(e.at)}</span> {describeEvent(e, ev.id)}
          </div>
        ))}
        {state.undone.length > 0 && <p className="muted">Undone: {state.undone.length} action(s)</p>}
      </div>

      <h3>
        Reset {ev.short} {mode === 'sim' ? 'simulation' : ''}
      </h3>
      <p className="small muted">Only affects {ev.name}. Other events are never reset from here.</p>
      <div className="btns">
        <button className="btn" onClick={() => setConfirmReset('progress')} data-testid="btn-reset-progress">
          Reset {ev.short} cooking progress…
        </button>
        <button className="btn terra" onClick={() => setConfirmReset('all')} data-testid="btn-reset-all">
          Reset everything for {ev.short}…
        </button>
      </div>
      {confirmReset && (
        <div className="card alert" data-testid="confirm-reset">
          <b>
            {confirmReset === 'progress' ? `Clear all ${ev.name} task progress and timers? Shopping checks and settings stay.` : `Clear ${ev.name} progress, timers, shopping checks and settings?`}
          </b>
          <p className="small">This cannot be undone. It only clears this event’s {mode === 'sim' ? 'simulation' : 'live'} data.</p>
          <div className="btns">
            <button
              className="btn terra"
              data-testid="btn-confirm-reset"
              onClick={() => {
                const r = dispatch({ type: 'reset', scope: confirmReset });
                setConfirmReset(null);
                if (r.message) toast(r.message);
              }}
            >
              Yes, reset
            </button>
            <button className="btn" onClick={() => setConfirmReset(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
