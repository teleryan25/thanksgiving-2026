import { useState } from 'react';
import { renderStep } from '../domain/audit';
import type { TaskDef } from '../domain/model';
import type { Plan } from '../domain/scheduler';
import type { CookState } from '../domain/state';
import { fmtTime } from '../domain/time';
import { eventAt } from '../domain/events';
import { Sheet, TaskActions, TaskSteps, type Dispatch } from './common';
import { currentEvent, currentTasks } from './eventContext';

/** Christmas Eve prep: start it now, or record that it was already done (with the fridge confirmation). */
export function NightPrepCard({ def, plan, now, dispatch, toast }: { def: TaskDef; plan: Plan; now: number; dispatch: Dispatch; toast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState('21:00');
  const [ok, setOk] = useState(false);
  const ev = currentEvent();
  const pt = plan.tasks[def.id]!;
  const lagH = Math.round(Math.max(0, ...currentTasks().flatMap((x) => x.deps.filter((d) => d.id === def.id).map((d) => d.lag ?? 0))) / 60);
  const warn = plan.warnings.find((w) => w.code === 'night-prep');
  return (
    <div className={`card ${warn?.level === 'danger' ? 'alert' : 'warn'}`} data-testid="night-prep">
      <div className="section-title" style={{ marginTop: 0 }}>
        Christmas Eve · {Math.round(def.duration.nominal)} min hands-on
      </div>
      <h3 style={{ margin: '4px 0' }}>{def.title}</h3>
      <p className="small">
        {pt.status === 'running'
          ? 'In progress.'
          : `Planned ${pt.startMs ? fmtTime(pt.startMs) : '—'}${pt.startMs && pt.startMs < ev.defaults.kitchenStartMs ? ' on Christmas Eve' : ''}.${lagH ? ` The next step needs at least ${lagH} hours after this.` : ''}`}{' '}
        {warn && <b>{warn.text}</b>}
      </p>
      <div className="btns">
        <button className="btn" onClick={() => setOpen(true)} data-testid="btn-night-open">
          Instructions
        </button>
        {pt.status !== 'running' && (
          <button className="btn sage" onClick={() => setOpen(true)} data-testid="btn-night-done-earlier">
            I already did it…
          </button>
        )}
      </div>
      {open && (
        <Sheet title={def.title} onClose={() => setOpen(false)} testId="night-sheet">
          <TaskSteps def={def} />
          <TaskActions def={def} plan={plan} now={now} dispatch={dispatch} toast={toast} />
          {pt.status !== 'running' && (
            <div className="card">
              <b>Already done? Record it.</b>
              <label className="field">
                Finished at (Christmas Eve)
                <input type="time" value={when} onChange={(e) => setWhen(e.target.value)} data-testid="input-night-time" />
              </label>
              {def.confirm && (
                <label className="check">
                  <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} data-testid="chk-night-fridge" />
                  <span className="lbl">{def.confirm}.</span>
                </label>
              )}
              <button
                className="btn sage"
                disabled={!!def.confirm && !ok}
                data-testid="btn-night-record"
                onClick={() => {
                  const [h, m] = when.split(':').map(Number);
                  // Christmas Eve in America/Chicago; times after midnight count as Christmas morning.
                  const at = h! < 12 ? eventAt(ev, h!, m!) : eventAt(ev, h!, m!, -1);
                  const r = dispatch({ type: 'complete', taskId: def.id, retroactiveAt: Math.min(at, now), safetyConfirmed: true });
                  toast(r.message ?? (r.ok ? 'Recorded. The soak clock starts from that time.' : 'Could not record.'));
                  if (r.ok) setOpen(false);
                }}
              >
                Record as done
              </button>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}

/** On-demand drinks: never on the meal's critical path. */
export function DrinksPanel({ state, now, dispatch }: { state: CookState; now: number; dispatch: Dispatch }) {
  const ev = currentEvent();
  const [show, setShow] = useState<string | null>(null);
  const made = (kind: string) => state.drinks.filter((d) => d.kind === kind).length;
  const plannedOf = (kind: string) => (kind === 'latte' ? state.settings.latteCount : kind === 'coffee' ? state.settings.coffeeCount : 0);
  return (
    <>
      <div className="section-title">Drinks on demand</div>
      <div className="card" data-testid="drinks">
        <p className="small muted" style={{ marginTop: 0 }}>
          {state.settings.drinkHelper ? 'A volunteer is making drinks — they are not on your plan.' : 'Not on the meal plan. Make them when asked and the hands-on work allows (about 5 min each, frother capacity permitting).'}
        </p>
        {ev.onDemand.map((t) => (
          <div key={t.id} className="row" style={{ marginBottom: 6 }}>
            <span className="grow">
              <b>{t.title.replace('Make one ', '')}</b>{' '}
              <span className="small muted">
                {made(t.id)} made{plannedOf(t.id) ? ` of up to ${plannedOf(t.id)}` : ''}
              </span>
            </span>
            <button className="btn small" onClick={() => setShow(t.id)} data-testid={`drink-recipe-${t.id}`}>
              Recipe
            </button>
            <button className="btn small sage" onClick={() => dispatch({ type: 'drink/log', kind: t.id })} data-testid={`drink-log-${t.id}`}>
              +1 made
            </button>
          </div>
        ))}
        {state.drinks.length > 0 && (
          <button className="btn small" onClick={() => dispatch({ type: 'drink/remove', id: state.drinks[state.drinks.length - 1]!.id })}>
            Remove last ({fmtTime(state.drinks[state.drinks.length - 1]!.at)})
          </button>
        )}
      </div>
      {show && (
        <Sheet title={ev.onDemand.find((x) => x.id === show)!.title} onClose={() => setShow(null)} testId="drink-sheet">
          <ol className="steps">
            {ev.onDemand
              .find((x) => x.id === show)!
              .steps.map((s, i) => (
                <li key={i}>{renderStep(s)}</li>
              ))}
          </ol>
          <ul className="plain small">
            {ev.onDemand.find((x) => x.id === show)!.troubleshooting.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="small muted">Now: {fmtTime(now)}. Return milk to the fridge between drinks.</p>
        </Sheet>
      )}
    </>
  );
}
