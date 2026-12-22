/**
 * Christmas brunch quantity audit: generated totals (from task usages) checked against the approved
 * shopping table. Base units: tsp (volume), oz (weight), counts.
 */
import { ingredientTotals, shoppingList, type AuditCheck } from './audit';
import { CHRISTMAS, resolveTasks } from './events';
import { eventPlanSettings } from './fixtures';
import type { TaskDef } from './model';
import { fmtTotals, type QtyTotals } from './units';

const C = 48;
const T = 3;
/** Expected meal totals (excluding on-demand drinks). `upTo` = the reserve part included in the total. */
export const XMAS_EXPECTED: { id: string; label: string; volume?: number; weight?: number; count?: [string, number]; upTo?: number }[] = [
  { id: 'eggs', label: 'Large eggs (8 toast + 12 scramble)', count: ['each', 20] },
  { id: 'grands', label: 'Pillsbury Grands! frozen biscuits: 12', count: ['each', 12] },
  { id: 'butter', label: 'Unsalted butter 30 tbsp + 1 tsp (2 biscuit brush, 1 gravy, 2 eggs, 8 + 1 tsp casserole, 9 toast, 8 honey butter)', volume: 30 * T + 1 },
  { id: 'milk', label: 'Whole milk for the meal (2 cups + 4 tsp)', volume: 2 * C + 4 },
  { id: 'half-and-half', label: 'Half-and-half (2 1/2 cups + 1/2 cup reserve)', volume: 3 * C, upTo: 0.5 * C },
  { id: 'heavy-cream', label: 'Heavy cream', volume: 0.5 * C },
  { id: 'flour', label: 'Flour (2 tbsp + 1 tsp gravy + 1/2 cup topping)', volume: 2 * T + 1 + 0.5 * C },
  { id: 'sugar', label: 'Granulated sugar 3/4 cup (French toast)', volume: 0.75 * C },
  { id: 'brown-sugar', label: 'Brown sugar 1 1/4 cups packed', volume: 1.25 * C },
  { id: 'powdered-sugar', label: 'Powdered sugar', volume: 0.25 * C },
  { id: 'maple', label: 'Maple syrup for the meal (bacon 6 tbsp)', volume: 6 * T },
  { id: 'honey', label: 'Honey 7 tbsp (1/4 cup + 3 tbsp)', volume: 7 * T },
  { id: 'vanilla', label: 'Vanilla', volume: T },
  { id: 'pecans', label: 'Pecans', volume: 0.5 * C },
  { id: 'sausage', label: 'Breakfast sausage 1 lb', weight: 16 },
  { id: 'bacon', label: 'Thick-cut bacon 24 oz', weight: 24 },
  { id: 'brioche', label: 'Brioche 24 oz', weight: 24 },
  { id: 'hash-browns', label: 'Frozen shredded hash browns 32 oz', weight: 32 },
  { id: 'cream-chicken', label: 'Condensed cream of chicken soup 10.5 oz', weight: 10.5 },
  { id: 'sour-cream', label: 'Sour cream 16 oz', weight: 16 },
  { id: 'onion', label: 'Yellow onion 1/2 cup diced', volume: 0.5 * C },
  { id: 'gouda', label: 'Smoked Gouda 1 1/2 cups shredded', volume: 1.5 * C },
  { id: 'cheddar', label: 'Sharp cheddar 1 cup shredded (divided)', volume: C },
  { id: 'crispy-onions', label: 'Crispy fried onions 1 1/2 cups', volume: 1.5 * C },
  { id: 'chives', label: 'Chives 3 tbsp (2 eggs + 1 casserole)', volume: 3 * T },
  { id: 'rosemary-dried', label: 'Dried rosemary 1/8 tsp', volume: 1 / 8 },
  { id: 'thyme-dried', label: 'Dried thyme 1/8 tsp', volume: 1 / 8 },
  { id: 'red-pepper-flakes', label: 'Red pepper flakes 1/8 tsp', volume: 1 / 8 },
  { id: 'cayenne', label: 'Cayenne 3/4 tsp (bacon)', volume: 0.75 },
  { id: 'garlic-powder', label: 'Garlic powder 1 tsp (casserole)', volume: 1 },
  { id: 'cinnamon', label: 'Cinnamon 3 1/2 tsp (bacon 1 1/2, topping 1, honey butter 1)', volume: 3.5 },
  { id: 'pineapple', label: 'Pineapple 3 cups', volume: 3 * C },
  { id: 'kiwi', label: 'Kiwi 1 cup', volume: C },
  { id: 'clementine', label: 'Clementine segments 2 cups', volume: 2 * C },
  { id: 'pomegranate', label: 'Pomegranate arils 1/2 cup', volume: 0.5 * C },
  { id: 'lime-juice', label: 'Lime juice 3 tbsp', volume: 3 * T },
  { id: 'lime-slices', label: 'Lime sliced 1/2', count: ['each', 0.5] },
  { id: 'poppy', label: 'Poppy seeds 1 tbsp', volume: T },
  { id: 'pineapple-juice', label: 'Pineapple juice 3 cups', volume: 3 * C },
  { id: 'cranberry-juice', label: 'Cranberry juice cocktail 3 cups', volume: 3 * C },
  { id: 'ginger-ale', label: 'Ginger ale 4 cups', volume: 4 * C },
  { id: 'cranberries', label: 'Cranberries 1/2 cup', volume: 0.5 * C },
];

/** Six lattes: 2 shots, 2/3 cup milk and 4 tsp maple each. */
export const XMAS_DRINKS_EXPECTED = { latteCount: 6, espressoShots: 12, milkTsp: 4 * C, mapleTsp: 8 * T } as const;

export function christmasAudit(tasks: TaskDef[] = resolveTasks(CHRISTMAS, eventPlanSettings(CHRISTMAS))): AuditCheck[] {
  const tot = ingredientTotals(tasks, CHRISTMAS);
  const checks: AuditCheck[] = [];
  for (const e of XMAS_EXPECTED) {
    const t = tot.get(e.id);
    const req: QtyTotals = t?.required ?? {};
    let expected: number;
    let actual: number;
    let fmt: (n: number) => string;
    if (e.volume != null) {
      expected = e.volume;
      actual = req.volume ?? 0;
      fmt = (n) => fmtTotals({ volume: n });
    } else if (e.weight != null) {
      expected = e.weight;
      actual = req.weight ?? 0;
      fmt = (n) => `${n} oz`;
    } else {
      const [unit, n] = e.count!;
      expected = n;
      actual = (req as Record<string, number>)[`count:${unit}`] ?? 0;
      fmt = (x) => `${x} ${unit}`;
    }
    let pass = Math.abs(expected - actual) < 1e-6;
    if (pass && e.upTo != null) pass = Math.abs((t?.upTo.volume ?? 0) - e.upTo) < 1e-6;
    checks.push({ name: e.label, expected: fmt(expected), actual: fmt(actual), pass });
  }
  // Drinks are listed separately as optional extras, not added to the meal totals.
  const list = shoppingList(tasks, CHRISTMAS, {
    onDemand: [
      { task: CHRISTMAS.onDemand.find((x) => x.id === 'latte')!, count: XMAS_DRINKS_EXPECTED.latteCount, label: 'lattes' },
    ],
  });
  const item = (id: string) => list.groups.flatMap((g) => g.items).find((i) => i.key === id);
  const milkExtra = item('milk')?.extras ?? '';
  checks.push({ name: 'Milk for 6 lattes listed separately (up to 4 cups)', expected: 'up to 4 cups', actual: milkExtra, pass: milkExtra.startsWith('up to 4 cups') });
  const espresso = item('espresso')?.extras ?? '';
  checks.push({ name: 'Espresso for 6 lattes (12 standard shots)', expected: 'up to 12', actual: espresso, pass: espresso.startsWith('up to 12') });
  const maple = item('maple')?.extras ?? '';
  checks.push({ name: 'Maple for 6 lattes listed separately (8 tbsp = 1/2 cup → 14 tbsp total)', expected: 'up to 1/2 cup', actual: maple, pass: maple.startsWith('up to 1/2 cup') });
  checks.push({ name: 'No turkey items in Christmas', expected: 'none', actual: tot.has('turkey') ? 'present' : 'none', pass: !tot.has('turkey') });
  const gone = ['russets', 'olive-oil', 'rosemary-fresh', 'thyme-fresh', 'garlic', 'onion-powder', 'smoked-paprika', 'baking-powder'].filter((id) => tot.has(id));
  checks.push({ name: 'Ingredients only used by removed recipes are gone (skillet potatoes, homemade biscuits)', expected: 'none', actual: gone.join(', ') || 'none', pass: gone.length === 0 });
  return checks;
}
