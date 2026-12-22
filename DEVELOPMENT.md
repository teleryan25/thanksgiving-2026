# DEVELOPMENT — Holiday Command Center

Two isolated events in one app: **Christmas Brunch 2026** (default) and **Thanksgiving 2026** (original release, kept intact below).

## Christmas Brunch 2026 — status (actual results, Dec 21 2026)

| Check | Result |
|---|---|
| Typecheck (`tsc -b`) | clean |
| Vitest (Thanksgiving + Christmas: data, scheduler, state, storage, simulations) | **137/137** |
| Production build | OK (one bundle-size advisory) |
| Playwright, 390×844 mobile + 1280×900 desktop (incl. offline/PWA, print, both events) | **28/28** |
| In-app diagnostics | Christmas **14/14**, Thanksgiving **13/13** |
| Christmas shopping audit (generated totals vs approved quantities) | **47/47** |
| Deployment | see “Deployment (Christmas release)” below |

### Final menu (locked)
Overnight brioche cinnamon crumble French toast with pecans · Pillsbury Grands! frozen buttermilk biscuits with salted butter (replaces homemade) · peppery herb sausage gravy · cinnamon honey butter (stirred, not whipped) · soft scrambled eggs with chives · smoked Gouda hash brown casserole (replaces skillet potatoes; fresh-shredded Gouda, pre-shredded cheddar) · Million Dollar candied bacon · winter fruit salad (prepared fruit preferred) · sparkling cranberry pineapple punch · lattes and plain coffee on demand (never on the critical path).

### Constraints modeled
- Kitchen starts **7:30 AM** — fixed; the reducer refuses an earlier start. Target 11:00, acceptable to 11:15.
- **Relaxed ×1.25** applied once to hands-on minutes only. Not applied to passive time (bakes, soak, thaw, softening, rests), food-safety minimums or the setup/cleanup buffer blocks. Active tasks round up; check-in/lead/tail minutes round normally.
- Christmas Eve: French toast assembly + moving the hash browns to the fridge = **25 min**. The French toast needs a 4-hour soak and the hash browns an 8-hour thaw (dependency lags; never shortened).
- Ovens A and B independent, 2 racks each. A: 350°F (French toast + casserole on separate racks). B: 325°F bacon → 375°F frozen biscuits. Four burners. Sheets, wire racks, glass dish, casserole dish, skillets and microwave are tracked resources.
- **Indra** is an independent second person with her own hands-on reservations (she is not tied up while something bakes). She arrives for the final 90 minutes (preferred) or at 8:30 and stays through brunch. Her tasks: the whole casserole, buffet setup, plating the bacon (and relining the sheet), finishing fruit and punch, whisking and scrambling the eggs; from 8:30 also fruit prep and the punch base.
- Eggs start only after the French toast, casserole and biscuits are out, the gravy is simmered and the bacon is plated — so they are always scrambled right before serving, even when the day slips.

### Default schedule — Ryan + Indra for the final 90 minutes (production scheduler; solo and 8:30 help selectable in Settings)
Projected brunch **11:03 AM** (within the acceptable window). Ryan **129 min** hands-on (105 at recipe pace), Indra **72 min**. Ryan's usable slack (idle stretches ≥ 5 min before the last 15 min) **63–65 min**.
```
Christmas Eve ~7:30 PM  Ryan   Assemble overnight French toast (24 min) · move hash browns to fridge (1 min)
 7:30– 7:42  Ryan   Crumble topping
 7:42        Ryan   Set butter out to soften (passive 50 min)
 7:48– 7:52  Ryan   Punch juice base
 7:56– 8:04  Ryan   Setup block (clear counter, gather)
 8:13– 8:35  Ryan   Fruit + dressing (prepared fruit)
 8:35– 8:40  Ryan   Stir cinnamon honey butter
 8:49– 9:04  Ryan   Preheat oven B 325°F
 9:04– 9:22  Ryan   Glaze bacon on racks (wash hands/tools)
 9:22– 9:57  Ryan   Bacon bakes (load, rotate, unload) → cools 15 min
 9:25        Ryan   French toast out of fridge to temper; oven A → 350°F
 9:30– 9:51  Indra  Casserole prep and assembly
 9:50–10:50  Ryan   French toast bakes (load, color check, 160°F check)
 9:51–10:46  Indra  Casserole bakes beside it (onions at ~42 min, unload)
 9:54–10:09  Indra  Whisk eggs; set up the buffet
10:04–10:30  Ryan   Sausage gravy: brown (160°F), roux, simmer
10:25–10:33  Indra  Plate bacon, wash and reline sheet
10:25–10:33  Ryan   Oven B → 375°F
10:30–10:55  Ryan   Gravy hold on low (stir, ≥140°F at serving)
10:33–10:59  Ryan   Frozen biscuits bake 26 min
10:39–10:50  Indra  Finish punch; rest and garnish casserole; dress fruit
10:51–11:03  Indra  Scramble eggs (two batches)
10:59–11:03  Ryan   Brush biscuits with salted butter
```
(Times are the planner's baseline; the live app re-plans every minute.)

### Simulations (production reducer + planner, injected clock; `scripts/sim-help.ts`, `src/test/christmas-*.test.ts`)
| Scenario | Forecast → served | Ryan / Indra hands-on (min) | Ryan's usable slack (plan) | Wait at serving (min) | Violations | Food past 2 h |
|---|---|---|---|---|---|---|
| **Indra final 90, normal** | **11:03 → 11:03** | 129 / 72 | 63 | eggs 0, biscuits 8, French toast 11, casserole 12, gravy 15 (on low) | 0 | none |
| Indra final 90, slower (cook ×1.4) | 11:03 → 11:07 | 137 / 77 | 63 | eggs 0 | 0 | none |
| Indra final 90, 20-min interruption 9:15 | 11:03 → 11:15 | 129 / 72 | 63 | eggs 0 | 0 | none |
| Indra from 8:30, normal | 11:00 → 11:02 | 103 / 98 | 86 | eggs 0 | 0 | none |
| Indra from 8:30, slower | 11:00 → 11:04 | 108 / 106 | 86 | eggs 0 | 0 | none |
| Indra from 8:30, interruption | 11:00 → 11:00 | 103 / 111 | 86 | eggs 0 | 0 | none |
| Ryan alone, normal | 11:26 → 11:17 | 201 / 0 | 23 | French toast 90, eggs 0 | 0 | none |
| Ryan alone, slower | 11:26 → 11:31 | 214 / 0 | 23 | French toast 98 | 0 | none |
| Ryan alone, interruption | 11:26 → 11:17 | 215 / 0 | 23 | French toast 90 | 0 | none |

Also simulated (test suite): seeded slow cooks ×3, long bakes, 3 burners, one oven (11:17; one dish crossed 2 h — warned in advance), French toast night prep missed (honest ~1 PM forecast; full soak waited), one wire rack (bacon in two batches). Every run: all tasks complete; no burner, oven, rack, cookware, cook or helper conflicts; no projection earlier than physically possible; eggs ≤ a few minutes before serving.

**Conclusion.** Ryan alone can't give a relaxed 11:00 brunch: about 3⅓ hours of hands-on work leaves only ~23 min of slack and the French toast waits 90+ min. With Indra for the final 90 minutes, the plan meets the acceptable window with an hour of usable slack for Ryan and fresh food at serving.

### Food safety
Sausage 160°F, French toast center 160°F, eggs set with no liquid, gravy hold measured ≥140°F. Time out of the fridge/heat is tracked per dish (fridge windows subtracted; pausing never resets it):
- **90 min:** warning with a "refrigerate by" time.
- **Projected past the limit:** "serve, refrigerate or hot-hold before T, after that it must be discarded".
- **Actually past 2 h** (1 h above 90°F): **DISCARD** warning.

Leftovers reheat to 165°F. Sources: foodsafety.gov safe minimum temperatures; USDA FSIS leftovers; USDA FSIS danger zone.

### Shopping (generated from recipe usages; package suggestions are estimates, not checkout prices)
Highlights: 2 dozen eggs · 2 lb unsalted butter (30 tbsp + 1 tsp used) · 1 quart half-and-half · 1 bag Pillsbury Grands! (12) · 32 oz frozen shredded hash browns · ~6 oz smoked Gouda block · 1 bag pre-shredded sharp cheddar · 16 oz sour cream · 10.5 oz cream of chicken soup · crispy fried onions · 24 oz thick-cut bacon · 1 lb breakfast sausage · 24 oz brioche · fruit (fresh-cut pineapple preferred, packaged arils) · 3 limes · punch juices and ginger ale · drinks extras listed separately (up to 6 lattes, 4 coffees).

**Check locally before Christmas Eve** (flagged in the app; online listings are not treated as proof of local stock):
- **Pillsbury Grands! frozen:** Pillsbury lists Cub and Walmart near Richfield, but that's a manufacturer listing; Mary B's locator found nothing nearby.
- **Smoked Gouda block:** not every store carries a smoked one.
- **Packaged pomegranate arils and fresh-cut pineapple:** seasonal or prepared daily; whole-fruit fallback timed in the app.
- **Nespresso capsules:** machine-specific (Original vs Vertuo).

### Changes in this release (Christmas)
- **Scheduler:**
  - Multiple independent ovens; dependency lags (soak, thaw); night/morning release windows.
  - Stepwise overrun estimates; fridge-aware exposure; safety-first scoring.
  - A second person with an availability window; late-regime serve-time search; exact replay of the previous plan on re-plans.
  - No right-shifting once late (fixes a deferral loop).
  - Fixed a zero-time bug that hid a fridge window.
  - Plan stats: hands-on raw vs paced, per person, busy share, usable slack.
- **State/storage:** per-event keys (Thanksgiving keeps `tcc:state:*`, migrated v2→v3 in place); per-event resets; Christmas Eve retroactive completion; on-demand drink log; fixed earliest start.
- **UI:**
  - Event switcher; Indra selector; pace selector and plan-load card; per-oven rack lanes.
  - Christmas Eve card; drinks panel; recipe provenance; sourcing flags.
  - Discard warnings; printed cookbook uses your settings.

### Known limitations (Christmas)
- **Untested recipes:** none of the recipes are physically tested; ratings are historical publisher votes for the originals.
- **Verify on the day:**
  - The 3.4-qt dish fits beside the French toast in oven A.
  - All 12 frozen biscuits fit on one sheet at the package spacing (otherwise use the second rack of oven B).
  - Both bacon sheets fit oven B.
- **Ryan alone:** the solo forecast can be ~10 min off in either direction, because that morning is overloaded.
- **Indra's tasks are fixed per mode:** if she is late or leaves, switch the mode in Settings and the plan re-assigns the work to Ryan.
- **Bookkeeping gaps:** the simulation can log a rest or hold a few minutes after the bake ends. The food is resting either way, and exposure counts from oven-out.
- **Alarms:** foreground only; no background or lock-screen alarms on iOS.

### Deployment (Christmas release)
Commit `3864565` pushed to `main` on Dec 21 2026. GitHub Actions: **Deploy to GitHub Pages** succeeded (build: typecheck, Vitest, production build; deploy), and **CI** succeeded (typecheck, Vitest, build, Playwright).

Live check with `node scripts/verify-live.mjs` (headless Chromium, 390×844) against https://teleryan25.github.io/thanksgiving-2026/:
- HTTP 200; title "Christmas Brunch · Holiday Command Center"; Christmas is the default event, projected brunch 11:03 (Indra for the final 90 minutes).
- Service worker controlling; "Offline-ready (20/20 files cached)"; offline reload OK.
- In-app diagnostics: Christmas 14 passed, 0 failed; Thanksgiving 13 passed, 0 failed.
- No console errors.

The Thanksgiving event's date has passed, so its live plan starts from today and reports a very late dinner. That is the original app's behavior for a past date; its data and features are unchanged.

Not verifiable from here: iPhone install, audio, and lock-screen behavior (see the manual checklist below).

## Thanksgiving 2026 (original release)

### Gate status (actual results, Nov 25 2026)
| # | Phase | Result |
|---|---|---|
| 1 | Canonical recipe data & quantity reconciliation | ✅ 19 Vitest tests |
| 2 | Absolute-deadline independent timers | ✅ 6 tests |
| 3 | Resource/dependency scheduler | ✅ 31 tests |
| 4 | Persistent state & undo | ✅ 14 tests |
| 5 | Mobile UI | ✅ Playwright on 390×844 and 1280×900 |
| 6 | Simulation & runtime diagnostics | ✅ 6 full-day simulation tests; in-app diagnostics (13 checks, plus an optional full simulation) |
| 7 | Offline PWA | ✅ Playwright: verified cache, then offline reload |
| 8 | Browser/integration tests | ✅ 18 Playwright tests (9 scenarios × 2 viewports) |
| 9 | Deployment | see "Deployment" below |

**Totals:** Vitest **76/76** passing (about 100 s, mostly the simulations); Playwright **18/18** passing; `tsc -b` clean; production build OK.
Every gate was rerun as a regression check after the later changes.

### Architecture
- `src/domain/recipes.ts` is the **single canonical dataset**: ingredients, dish cards, and tasks with exact-quantity steps (`{n}` placeholders rendered from structured usages), equipment, heat, durations (min/nominal/max), attention type, check-ins, cues, troubleshooting, hints and food-safety temperatures. Guided tasks, recipes, the printed cookbook and the shopping list all come from it.
- `audit.ts` reconciles each dish card against its step usages (split amounts like butter for sauce, topping and greasing), checks prep vs consumption (no double counting), units and drained weights, and the spec's audit totals. `validate.ts` checks the graph (missing dependencies, cycles, oven-phase ordering, no-wait links, required safety checks).
- `timers.ts` uses absolute deadlines, so an expired timer stays expired after a reload and never restarts. Acknowledging a timer is separate from completing the task.
- `state.ts` is an event-sourced log. Progress, target, turkey ETA and pause are all derived from it. Undo removes the last plan event, cancels only timers that event created, and says that nothing physical was reversed. Unsafe skips, missing safety confirmations and early completions throw unless explicitly confirmed. `storage.ts` handles versioned save/load with per-section validation, a backup of corrupt data, migration from the v1 format and separate live/sim keys.
- `scheduler.ts` is a deterministic resource scheduler covering one cook, N burners, cookware (including either/or choices) and one oven with two racks at a single temperature. Temperature phases (250 → 400 → 350°F) are tasks that need a thermometer confirmation. No-wait chains (e.g. rest right after the bake, simmer right after the sauté, assemble then bake) are scheduled as units. The method is forward list scheduling plus backward/forward justification, searched over release windows, 60 seeded samples, two orderings and a delay search from the top 3. Scoring: unschedulable ≫ beyond 1:15 ≫ food-safety exposure ≫ lateness within the window ≫ exposure ≫ hold time. Safety release bounds stop a dish's first cooked perishable from starting so early that it would pass (limit − 15 min) before the target. A stability hint keeps the previous plan unless a new one is clearly better. Running-late handling prevents endlessly deferring work. Running tasks reserve only their remaining hands-on minutes, and an overdue task is projected to end at now + 1 minute until the cook confirms.
- `simulation.ts` runs a simulated cook through the **production** reducer and planner on an injected clock, then independently checks the executed history.
- UI: React. Planning and diagnostics run in a Web Worker. Separate live and simulation stores. Foreground-only audio, vibration and wake lock.
- PWA: `scripts/sw-plugin.ts` generates `sw.js` with a content-hash cache of every built file plus `asset-manifest.json`. The app reports "Offline-ready" only after checking that every listed file is in the cache. A new version never activates by itself; the cook taps "Update now".

### Baseline plan (deterministic, from `scripts/print-plan.ts`)
Projected dinner **1:09 PM** (inside the acceptable window), zero violations, every dish under the 2-hour limit (worst: stuffing 113 min).
```
 8:00 AM– 8:15 AM  scheduled passive  oven-preheat-250  both
 8:01 AM– 8:13 AM  scheduled active   stuffing-cube-rolls  
 8:13 AM– 8:18 AM  scheduled active   compote-prep-orange  
 8:18 AM– 9:18 AM  scheduled periodic stuffing-dry-bread  both
 8:19 AM– 8:29 AM  scheduled active   sp-peel  
 8:29 AM– 8:47 AM  scheduled periodic compote-simmer saucepan 
 8:31 AM– 8:34 AM  scheduled active   mash-garlic-prep  
 8:47 AM– 8:51 AM  scheduled active   compote-finish saucepan 
 8:51 AM– 8:58 AM  scheduled active   gb-prep  
 9:00 AM– 9:10 AM  scheduled active   stuffing-prep-veg  
 9:10 AM– 9:16 AM  scheduled active   sp-streusel  
 9:18 AM– 9:33 AM  scheduled passive  oven-to-400  both
 9:18 AM– 9:33 AM  scheduled passive  stuffing-cool-bread  
 9:19 AM– 9:31 AM  scheduled active   mash-peel  
 9:31 AM– 9:37 AM  scheduled active   mac-shred  
 9:37 AM–10:22 AM  scheduled passive  mash-garlic-roast  0
 9:59 AM–10:08 AM  scheduled active   stuffing-cook-sausage deepSkillet 
10:08 AM–10:18 AM  scheduled active   stuffing-cook-veg deepSkillet 
10:18 AM–10:21 AM  scheduled active   stuffing-season deepSkillet 
10:21 AM–10:31 AM  scheduled passive  stuffing-cool-mix  
10:22 AM–10:42 AM  scheduled passive  oven-to-350  both
10:23 AM–10:26 AM  scheduled active   stuffing-egg-mix  
10:26 AM–10:29 AM  scheduled active   mash-garlic-squeeze  
10:29 AM–10:39 AM  scheduled active   gb-saute deepSkillet 
10:39 AM–11:03 AM  scheduled periodic sp-boil stockpot 
10:39 AM–10:48 AM  scheduled periodic gb-simmer deepSkillet 
10:48 AM–11:00 AM  scheduled passive  mac-boil-water pastaPot 
10:51 AM–10:59 AM  scheduled active   stuffing-assemble  
10:59 AM–11:54 AM  scheduled periodic stuffing-bake  0
11:00 AM–11:07 AM  scheduled periodic mac-cook-pasta pastaPot 
11:03 AM–11:10 AM  scheduled passive  sp-mash  
11:10 AM–11:22 AM  scheduled passive  sp-cool  
11:10 AM–11:24 AM  scheduled active   mac-sauce saucepan2 
11:24 AM–11:32 AM  scheduled active   sp-filling lightSkillet 
11:32 AM–12:10 PM  scheduled passive  sp-bake  1
11:47 AM–11:52 AM  scheduled active   mac-assemble lightSkillet 
11:54 AM–11:59 AM  scheduled passive  stuffing-rest  
11:54 AM–11:58 AM  scheduled active   gb-assemble deepSkillet 
11:59 AM–12:28 PM  scheduled periodic gb-bake  0
12:00 PM–12:08 PM  scheduled active   mash-brown-butter lightSkillet 
12:10 PM–12:32 PM  scheduled passive  mac-bake  1
12:12 PM–12:46 PM  scheduled periodic mash-boil stockpot 
12:30 PM–12:38 PM  scheduled periodic gravy-heat saucepan 
12:30 PM–12:30 PM  scheduled external turkey-arrive  
12:32 PM–12:37 PM  scheduled passive  mac-rest  
12:32 PM–12:34 PM  scheduled active   turkey-check  
12:34 PM–12:46 PM  scheduled passive  turkey-rest  
12:35 PM–12:40 PM  scheduled periodic mash-warm-cream saucepan2 
12:41 PM–12:44 PM  scheduled active   bread-slice  
12:46 PM–12:54 PM  scheduled active   mash-mash stockpot 
12:54 PM– 1:03 PM  scheduled active   corn-cook cornSkillet 
 1:03 PM– 1:09 PM  scheduled active   turkey-carve  
```
**Spec baseline vs. this plan.** The spec's oven baseline (350°F from 11:20) can't also hit 1:00 once the whole stovetop and prep workload is counted: one cook has about 248 hands-on minutes in a 300-minute window (83%). The plan instead brings the oven to 350°F by about 10:42, keeps compote early, finishes mash about 12:54, gravy 12:32 and corn just before 1:03, and moves the last-minute crunch (mash, corn, carving) past 1:00, landing at 1:09. Assigning carving to Devin (a Settings switch) shortens that crunch.

### Simulation results (`src/test/simulation.test.ts`)
| Scenario | Done | Dinner | First projection | Max exposure | Plan/history/honesty violations |
|---|---|---|---|---|---|
| Nominal durations | 52/52 | 1:09 PM | 1:10 PM | 112 min | 0 / 0 / 0 |
| Random seed 11 | 52/52 | 1:42 PM | 1:10 PM | 133 min ⚠ (warned) | 0 / 0 / 0 |
| Random seed 22 | 52/52 | 1:23 PM | 1:10 PM | 112 min | 0 / 0 / 0 |
| Random seed 33 | 52/52 | 1:14 PM | 1:10 PM | 114 min | 0 / 0 / 0 |
| Every task at its max | 52/52 | 2:48 PM | 1:10 PM | 180 min ⚠ (warned) | 0 / 0 / 0 |
| Turkey 45 min late | 52/52 | 1:35 PM | 1:10 PM | 138 min ⚠ (warned) | 0 / 0 / 0 |

Checked in every run: all tasks complete; no burner, cookware, oven-capacity, two-temperature or two-hands-on-tasks violations; dependencies respected; every check-in recorded within 2 minutes; no cooking shorter than its minimum; no projection earlier than physically possible; final projection equals the actual result. In overrun scenarios dinner moves later honestly, and a dish that crosses the 2-hour limit always gets a danger warning before dinner.

### Known limitations (honest)
- **Recipes are not physically tested.** The adaptations are as specified. No material errors were found that required changing a recipe; buying notes flag that canned beans and corn are measured by drained weight.
- **The scheduler is heuristic, not optimal.** Quality depends on a seeded search. Small data changes can shift the plan by several minutes. Planning takes about 0.3 s on a desktop (in a worker; slower on phones).
- **Overruns cause no-wait gaps.** If a task runs long, the cook may be busy when a no-wait follower is due (e.g. mashing waits while a casserole is unloaded). The simulation reports these gaps; the nominal run has none. The model also doesn't let the cook do two hands-on things at once, which is stricter than real cooking.
- **Food-safety exposure is an estimate.** It counts time from the first cooked perishable to serving, minus heating steps. It doesn't model how quickly dishes cool. A late turkey ETA is only known once you update it; with a 45-minute surprise delay some dishes cross the 2-hour limit (and the app says so).
- **Alarms are foreground-only.** No background or locked-screen alarms on iOS; vibration doesn't work on iPhone Safari. Audio counts as verified only after the cook confirms hearing the test sound.
- Only a pre-release "v1" storage format exists to migrate from; it was defined to exercise the migration path.

### Manual acceptance checklist (iPhone)
- [ ] Open the live URL in Safari; Settings → Offline shows "Offline-ready (N/N files cached)".
- [ ] Add to Home Screen; launch; switch on Airplane Mode; relaunch — the app loads with recipes and plan.
- [ ] Settings → Alert sound on → Test sound → "I heard it"; Diagnostics shows Alarm sound VERIFIED.
- [ ] Keep screen awake on; screen stays on for 5+ minutes on the Cook tab.
- [ ] Simulation: start preheat, Expire timers → alarm sounds (sound on) and the task is still running; Acknowledge; Done needs the thermometer checkbox.
- [ ] Skip the sausage → confirmation required; the stuffing chain shows blocked.
- [ ] Undo → the toast says nothing physical was reversed.
- [ ] Exit to live → live progress untouched (0/52).
- [ ] Recipes → Print cookbook → print preview shows the schedule and all recipes.
- [ ] Settings → Diagnostics: all PASS.

### Deployment
Push to `main` → `.github/workflows/pages.yml` (typecheck, unit tests, build, deploy to Pages). `ci.yml` also runs Playwright.

**Verified Nov 25 2026** with `node scripts/verify-live.mjs` (headless Chromium, 390×844) against https://teleryan25.github.io/thanksgiving-2026/: HTTP 200; projected dinner 1:09 PM; service worker controlling; "Offline-ready (20/20 files cached)"; in-app diagnostics 13 passed, 0 failed; offline reload OK; no console errors. GitHub Actions: CI (typecheck, Vitest, build, Playwright) and the Pages deploy both green.
