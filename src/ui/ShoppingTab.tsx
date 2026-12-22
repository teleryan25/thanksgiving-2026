import { auditAgainstExpected, shoppingList, type AuditCheck } from '../domain/audit';
import type { Settings } from '../domain/state';
import { christmasAudit } from '../domain/xmasAudit';
import { dishName, type Dispatch } from './common';
import { currentEvent, currentTasks } from './eventContext';

export function ShoppingTab({ checks, dispatch, settings }: { checks: Record<string, boolean>; dispatch: Dispatch; settings: Settings }) {
  const ev = currentEvent();
  const isTg = ev.id === 'thanksgiving-2026';
  const onDemand = ev.onDemand.map((task) => ({ task, count: task.id === 'latte' ? settings.latteCount : settings.coffeeCount, label: task.id === 'latte' ? 'lattes' : 'coffees' }));
  const list = isTg ? shoppingList() : shoppingList(currentTasks(), ev, { onDemand });
  const audit: AuditCheck[] = isTg ? auditAgainstExpected() : christmasAudit(currentTasks());
  const all = list.groups.flatMap((g) => g.items);
  const supplyKey = (s: string) => `supply:${s}`;
  const done = all.filter((i) => checks[i.key]).length + ev.supplies.filter((s) => checks[supplyKey(s)]).length;
  const total = all.length + ev.supplies.length;
  return (
    <>
      <div className="row">
        <p className="grow muted" style={{ margin: 0 }}>
          {isTg ? 'Groceries are already bought — use this to double-check.' : 'Amounts are exactly what the recipes use; “Buy” is a package suggestion, not a verified price.'} <b className="num">{done}</b>/{total} checked.
        </p>
        <button className="btn small" onClick={() => dispatch({ type: 'shopping/clear' })} disabled={done === 0}>
          Clear checks
        </button>
      </div>
      {ev.budgetNote && <p className="small muted">{ev.budgetNote}</p>}
      {!isTg && (
        <p className="small muted">
          Drinks are optional and listed separately: {settings.latteCount} lattes and {settings.coffeeCount} plain coffees (change in Settings). Confirm your Nespresso capsule model and count before shopping.
        </p>
      )}
      {list.groups.map((g) => (
        <div key={g.category}>
          <div className="section-title">{g.category}</div>
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
            {g.items.map((i) => (
              <label key={i.key} className={`check ${checks[i.key] ? 'done' : ''}`} data-testid={`shop-${i.key}`}>
                <input type="checkbox" checked={!!checks[i.key]} onChange={() => dispatch({ type: 'shopping/toggle', key: i.key })} />
                <span className="lbl grow">
                  <b>{i.name}</b> — <span className="num">{i.amount || (i.extras ? 'drinks only' : 'as needed')}</span>
                  {i.toTaste && <span className="muted"> + to taste</span>}
                  {i.extras && <div className="small">Drinks: {i.extras}</div>}
                  {i.buy && <div className="small muted">Buy: {i.buy}</div>}
                  {i.sourcing && (
                    <div className="small" style={{ color: 'var(--amber)' }} data-testid={`sourcing-${i.key}`}>
                      ⚠ Check locally: {i.sourcing}
                    </div>
                  )}
                  {i.note && <div className="small muted">{i.note}</div>}
                  {i.optional.length > 0 && <div className="small muted">Optional: {i.optional.join('; ')}</div>}
                  <div className="row" style={{ gap: 4, marginTop: 4 }}>
                    {i.dishes.map((d) => (
                      <span key={d} className="chip">
                        {dishName(d)}
                      </span>
                    ))}
                  </div>
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}
      {ev.supplies.length > 0 && (
        <>
          <div className="section-title">Supplies to buy or confirm</div>
          <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }} data-testid="supplies">
            {ev.supplies.map((s) => (
              <label key={s} className={`check ${checks[supplyKey(s)] ? 'done' : ''}`}>
                <input type="checkbox" checked={!!checks[supplyKey(s)]} onChange={() => dispatch({ type: 'shopping/toggle', key: supplyKey(s) })} />
                <span className="lbl grow">{s}</span>
              </label>
            ))}
            <p className="small muted">The plan assumes two racks that fit your sheet pans. Only one? Turn rack 2 off in Settings — the bacon then bakes in two batches.</p>
          </div>
        </>
      )}
      {list.brought.length > 0 && (
        <>
          <div className="section-title">Devin brings</div>
          <div className="card">
            {list.brought.map((b) => (
              <div key={b.key}>
                <b>{b.name}</b> — {b.note}
              </div>
            ))}
          </div>
        </>
      )}
      <details className="card" data-testid="shop-audit">
        <summary>
          Quantity audit ({audit.filter((a) => a.pass).length}/{audit.length} match the plan)
        </summary>
        <table className="simple">
          <tbody>
            {audit.map((a) => (
              <tr key={a.name}>
                <td>{a.name}</td>
                <td className="num">{a.actual}</td>
                <td className={a.pass ? 'diag-pass' : 'diag-fail'}>{a.pass ? '✓' : `expected ${a.expected}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
