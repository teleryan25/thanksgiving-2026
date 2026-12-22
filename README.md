# Holiday Command Center

A mobile-first, offline-capable web app that walks one cook through a holiday meal. Two events, fully isolated from each other:

- **🎄 Christmas Brunch 2026** (default) — **Fri Dec 25 2026**, America/Chicago, kitchen from **7:30 AM**, brunch **11:00 AM**, six diners plus leftovers. Ovens A and B (two racks each), four burners. Christmas Eve: ~25 minutes (French toast prep, move hash browns to the fridge). Menu: overnight brioche French toast, Pillsbury Grands! frozen biscuits with sausage gravy and cinnamon honey butter, scrambled eggs, smoked Gouda hash brown casserole, candied bacon, winter fruit salad, sparkling punch; lattes/coffee on demand.
- **🦃 Thanksgiving 2026** — Thu Nov 26 2026, dinner 1:00 PM, one oven. All original data and behavior are kept.

**Live:** https://teleryan25.github.io/thanksgiving-2026/ (switch events with the chip next to the clock).

## What it does
- **Cook** — the one thing to do now: exact quantities, heat, time range, doneness cues, troubleshooting. Start / Done / Extend / Delay / Skip / Undo / Pause, check-ins, independent timers, what's coming up. Christmas adds the Christmas Eve prep card (start it, or record that you already did it) and an on-demand drinks panel (lattes, plain coffee) that never sits on the meal's critical path.
- **Timeline** — a live re-plan: plan load (hands-on minutes at recipe pace vs your pace, busy share, flex), per-oven rack lanes, burner lanes, cook load, blockers, equipment use and food-safety exposure.
- **Recipes** — standalone recipes from the same data as the guided plan, each Christmas recipe with its source link, the publisher's historical rating (for the original, not the adaptation) and the listed adaptations. Printable emergency cookbook.
- **Shopping** — generated from the recipe usages (exact amounts) with package suggestions, supplies to buy, optional drink extras listed separately, and "check locally" flags for items that may be hard to find. A quantity audit checks the totals.
- **Settings** — event, meal time and kitchen start, **pace** (Fast ×1.0 / Standard ×1.15 / Relaxed ×1.25 / Extra ×1.4), start-time check, observed-pace suggestion (accept or keep), ovens and cookware, drinks, alarms, offline status, simulation, diagnostics, history and a reset that only affects the current event.

## Planning honestly
- The kitchen starts at **7:30 AM** (fixed; the app refuses an earlier start). Brunch target 11:00, 11:15 acceptable.
- Pace (Relaxed ×1.25) multiplies only the cook's own hands-on minutes — never bake, chill, soak or food-safety times, and never the setup/cleanup buffer blocks.
- One cook never has two hands-on things at once (check-ins included). **Indra** (optional) is modeled as an independent second person: she arrives for the final 90 minutes (recommended) or at 8:30 and has her own clearly defined tasks (the whole hash brown casserole, buffet setup, plating the bacon, finishing fruit and punch, and the eggs).
- Ovens A and B are independent; a preheat reserves only its own oven. French toast and the casserole share oven A at 350°F on separate racks.
- If the target can't be met, the app shows a later projected time instead of compressing work. Eggs are always scrambled last, right before serving.
- Food safety: sausage 160°F, French toast center 160°F, eggs set with no liquid. Nothing counts as held hot unless measured ≥140°F. Time out of the fridge/heat is tracked (warning at 90 min with a "refrigerate by" time; past 2 hours the app says **discard**). Pausing does not reset it.

**Default plan (Ryan + Indra for the final 90 minutes; switch to solo or help from 8:30 in Settings → Indra):** about 11:03 brunch; Ryan ~2 h 10 min hands-on with ~65 min of usable slack, Indra ~1 h 10 min. Ryan alone projects about 11:30–11:40. Details in [DEVELOPMENT.md](DEVELOPMENT.md).

## Install on iPhone
1. Open the live URL in **Safari** while online. Wait until Settings → Offline says **"Offline-ready"**.
2. Share → **Add to Home Screen**. Launch it from the icon.
3. **Alarms only sound while the app is open on screen.** iOS suspends web apps in the background and when locked. Set a backup timer in the Clock app for anything critical. Turn on "Keep screen awake" in Settings and tap "Test sound" (check the silent switch).

## Develop
```bash
npm ci
npm run dev          # local dev server
npm run typecheck    # strict TypeScript
npm test             # Vitest: data, timers, scheduler, state, simulations (both events)
npm run build        # production build + service worker
npm run test:e2e     # build + Playwright (390x844 mobile + desktop, offline, print)
npx tsx scripts/configs.ts [pace]             # Christmas plan for alone / Indra final 90 / Indra from 8:30
npx tsx scripts/sim-help.ts solo|late|more nominal|slow|interrupt   # one full-day simulation
npx tsx scripts/print-plan.ts                 # Thanksgiving baseline
node scripts/verify-live.mjs                  # check the deployed site
```
Stack: React 19, strict TypeScript, Vite, Vitest, Playwright, a custom service worker. No backend, accounts or remote runtime assets (fonts are bundled).

See [DEVELOPMENT.md](DEVELOPMENT.md) for architecture, test results and known limitations.
