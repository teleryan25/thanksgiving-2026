import { useState } from 'react';
import { recipeCardLines, renderStep } from '../domain/audit';
import type { Plan } from '../domain/scheduler';
import { fmtDay, fmtTime } from '../domain/time';
import { dishName, taskDef, type Dispatch } from './common';
import { currentEvent, currentTasks } from './eventContext';

function RecipeBody({ dishId, checks, dispatch, print = false }: { dishId: string; checks: Record<string, boolean>; dispatch?: Dispatch; print?: boolean }) {
  const ev = currentEvent();
  const d = ev.dishes.find((x) => x.id === dishId)!;
  const tasks = [...currentTasks(), ...ev.onDemand].filter((t) => t.dish === dishId);
  const Check = ({ k, children }: { k: string; children: React.ReactNode }) =>
    print ? (
      <li>{children}</li>
    ) : (
      <li style={{ listStyle: 'none', marginLeft: '-1.2em' }}>
        <label className={`check ${checks[k] ? 'done' : ''}`}>
          <input type="checkbox" checked={!!checks[k]} onChange={() => dispatch?.({ type: 'recipe/toggle', key: k })} />
          <span className="lbl">{children}</span>
        </label>
      </li>
    );
  return (
    <>
      {d.yield && (
        <p>
          <b>Makes:</b> {d.yield}
        </p>
      )}
      {d.source && (
        <div className="provenance" data-testid={`source-${d.id}`}>
          Adapted from{' '}
          <a href={d.source.url} target="_blank" rel="noopener noreferrer">
            {d.source.publisher}
          </a>{' '}
          {d.source.note && <span>({d.source.note}) </span>}
          {d.source.rating != null && d.source.votes != null ? (
            <> — publisher-reported {d.source.rating.toFixed(2)}/5 from {d.source.votes.toLocaleString('en-US')} votes when researched. That rating is for the original recipe, not this adaptation.</>
          ) : (
            <> — store-bought product; follow the package.</>
          )}
          {d.adaptations && d.adaptations.length > 0 && (
            <>
              {' '}
              <b>Changes here (planning adaptations, not physically tested):</b>
              <ul className="plain">
                {d.adaptations.map((a) => (
                  <li key={a}>• {a}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      {d.notes.map((n) => (
        <p key={n} className="muted">
          {n}
        </p>
      ))}
      {d.flags.length > 0 && (
        <div className="card warn">
          {d.flags.map((f) => (
            <p key={f}>⚠ {f}</p>
          ))}
        </div>
      )}
      <h3>Ingredients</h3>
      <ul className="plain">
        {recipeCardLines(d, ev.ingredients).map((l) => (
          <Check key={l.name} k={`ing:${d.id}:${l.name}`}>
            <b>{l.name}</b> — {l.parts.join('; ')}
          </Check>
        ))}
      </ul>
      <h3>Equipment</h3>
      <p>{d.equipment.join(' · ')}</p>
      <h3>Method</h3>
      {tasks.map((t) => (
        <div key={t.id}>
          <h4 style={{ margin: '10px 0 2px' }}>
            {t.title}{' '}
            <span className="small muted">
              ({t.duration.min === t.duration.max ? `${t.duration.min} min` : `${t.duration.min}–${t.duration.max} min`}
              {t.heat ? `, ${t.heat}` : ''})
            </span>
          </h4>
          <ol className="steps">
            {t.steps.map((s, i) => (
              <Check key={i} k={`step:${t.id}:${i}`}>
                {renderStep(s)}
                {s.hint && (print ? <div className="small muted">Tip: {s.hint}</div> : (
                  <details>
                    <summary>Technique help</summary>
                    <div className="hint">{s.hint}</div>
                  </details>
                ))}
              </Check>
            ))}
          </ol>
          {t.cues.length > 0 && <p className="small"><b>Done when:</b> {t.cues.join('; ')}</p>}
          {t.troubleshooting.length > 0 && <p className="small muted"><b>If:</b> {t.troubleshooting.join(' ')}</p>}
        </div>
      ))}
      {d.explain.length > 0 && (
        <>
          <h3>Why it works</h3>
          {d.explain.map((e) => (
            <p key={e.title}>
              <b>{e.title}.</b> {e.body}
            </p>
          ))}
        </>
      )}
    </>
  );
}

export function RecipesTab({ checks, dispatch }: { checks: Record<string, boolean>; dispatch: Dispatch }) {
  const [open, setOpen] = useState<string | null>(null);
  const ev = currentEvent();
  return (
    <>
      <div className="row no-print" style={{ marginBottom: 8 }}>
        <p className="grow muted small" style={{ margin: 0 }}>
          Standalone recipes from the same data as the guided plan. Checkboxes here are just for reference — they don&apos;t change the plan.
        </p>
        <button className="btn" onClick={() => window.print()} data-testid="btn-print">
          🖨 Print cookbook
        </button>
      </div>
      <div className="card warn small">These recipe adaptations are intentional and have not been physically test-cooked. Trust your thermometer and doneness cues.</div>
      {ev.recipeOrder.map((id) => {
        const d = ev.dishes.find((x) => x.id === id)!;
        const isOpen = open === id;
        return (
          <div className="card" key={id} data-testid={`recipe-${id}`}>
            <button
              onClick={() => setOpen(isOpen ? null : id)}
              aria-expanded={isOpen}
              style={{ all: 'unset', cursor: 'pointer', display: 'flex', width: '100%', alignItems: 'center', minHeight: 44 }}
            >
              <h2 className="grow" style={{ margin: 0 }}>
                {d.name}
              </h2>
              <span aria-hidden>{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && <RecipeBody dishId={id} checks={checks} dispatch={dispatch} />}
          </div>
        );
      })}
      <div className="card">
        <h2>Food safety</h2>
        <ul className="plain">
          {ev.foodSafety.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {ev.foodSafetySources.length > 0 && (
          <p className="small muted">
            Sources:{' '}
            {ev.foodSafetySources.map((u, i) => (
              <span key={u}>
                {i > 0 && ' · '}
                <a href={u} target="_blank" rel="noopener noreferrer">
                  {new URL(u).hostname}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </>
  );
}

export function PrintCookbook({ baseline }: { baseline: Plan | null }) {
  const ev = currentEvent();
  return (
    <div className="print-only" data-testid="print-cookbook">
      <h1>
        {ev.short} Emergency Cookbook — {fmtDay(ev.defaults.targetMs)}, {ev.date.year}
      </h1>
      <p>{ev.intro}</p>
      {ev.id !== 'thanksgiving-2026' && (
        <p>
          Baseline: kitchen start {fmtTime(ev.defaults.kitchenStartMs)}, brunch {fmtTime(ev.defaults.targetMs)}, Relaxed pace (×{ev.defaults.pace.toFixed(2)} on hands-on work). Night before: French toast prep (20–25 min).
        </p>
      )}
      <h2>Baseline schedule</h2>
      {baseline ? (
        <table className="simple">
          <thead>
            <tr>
              <th>Start</th>
              <th>End</th>
              <th>Task</th>
              <th>Dish</th>
              <th>Where</th>
            </tr>
          </thead>
          <tbody>
            {baseline.order.map((id) => {
              const pt = baseline.tasks[id]!;
              const t = taskDef(id);
              return (
                <tr key={id}>
                  <td>{pt.startMs ? fmtTime(pt.startMs) : ''}</td>
                  <td>{pt.endMs ? fmtTime(pt.endMs) : ''}</td>
                  <td>{t.title}</td>
                  <td>{dishName(t.dish)}</td>
                  <td>{t.oven ? `Oven${t.oven.id ? ` ${t.oven.id}` : ''} ${t.oven.tempF}°F` : pt.cookware.length ? pt.cookware.join(', ') : t.attention === 'active' ? 'Counter' : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p>Schedule is being computed…</p>
      )}
      <h2>Food safety</h2>
      <ul>
        {ev.foodSafety.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <h2>Equipment</h2>
      <ul>
        {ev.equipmentList.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
      {ev.recipeOrder.map((id) => (
        <section className="print-recipe" key={id}>
          <h2>{ev.dishes.find((d) => d.id === id)!.name}</h2>
          <RecipeBody dishId={id} checks={{}} print />
        </section>
      ))}
    </div>
  );
}
