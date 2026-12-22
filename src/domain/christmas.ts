/**
 * CANONICAL CHRISTMAS BRUNCH DATASET (Fri Dec 25 2026, six diners plus some leftovers).
 *
 * Each dish is ADAPTED from a linked publisher recipe. Ratings are historical publisher-reported votes
 * recorded as provenance only — they rate the original, not these adaptations. The instruction wording,
 * scaling, measured seasonings, the pecan addition, the smoked Gouda hash brown casserole adaptation and
 * the smaller latte are planning adaptations that have NOT been physically tested.
 *
 * Guided tasks, recipe cards, the printed cookbook and the shopping list are all generated from this file.
 * The task graph is built for the confirmed kitchen (variants: one or two ovens, two/one wire racks,
 * an optional second cook) without ever changing ingredient amounts.
 */
import type { Cookware, Dish, Ingredient, TaskDef, Usage } from './model';
import type { Qty, Unit } from './units';

export const XMAS_DATA_VERSION = '2026.12.1';

const q = (amount: number, unit: Unit): Qty => ({ amount, unit });
const u = (ing: string, amount: number, unit: Unit, purpose: string, extra: Partial<Usage> = {}): Usage => ({ ing, qty: q(amount, unit), purpose, ...extra });
/** A prep mention of food that is consumed later in the same dish for the same purpose (not double counted). */
const prep = (ing: string, amount: number, unit: Unit, purpose: string, extra: Partial<Usage> = {}): Usage => u(ing, amount, unit, purpose, { prep: true, ...extra });
const toTaste = (ing: string, purpose = 'to taste'): Usage => ({ ing, purpose, toTaste: true });
const opt = (ing: string, purpose: string): Usage => ({ ing, purpose, optional: true });

// ───────────────────────────── Ingredients ─────────────────────────────
export const XMAS_INGREDIENTS: Ingredient[] = [
  // Produce
  { id: 'onion', name: 'Yellow onion, finely diced', category: 'Produce', units: ['cup'], buy: '1 small yellow onion' },
  { id: 'chives', name: 'Fresh chives (minced)', category: 'Produce', units: ['tbsp'], buy: '1 bunch' },
  { id: 'pineapple', name: 'Pineapple chunks', category: 'Produce', units: ['cup'], buy: 'PREFERRED: ~24 oz fresh-cut pineapple chunks. Fallback: 1 whole pineapple (+10–12 min to peel and cut)', sourcing: 'Fresh-cut tubs depend on the store’s produce prep that day — have the whole-pineapple fallback in mind.' },
  { id: 'kiwi', name: 'Kiwi, peeled and sliced', category: 'Produce', units: ['cup'], buy: 'Pre-sliced kiwi if your store has it; otherwise ~3 large kiwi (about 4 min to peel and slice)' },
  { id: 'clementine', name: 'Clementine/mandarin segments', category: 'Produce', units: ['cup'], buy: '~6 clementines, or a peeled-segment cup/jar if available (verify the 2-cup yield)' },
  { id: 'pomegranate', name: 'Pomegranate arils', category: 'Produce', units: ['cup'], buy: 'PREFERRED: 1 small container of packaged arils. Fallback: 1 whole pomegranate (+8–10 min to seed)', sourcing: 'Packaged arils are seasonal and sell out; check, or buy a whole pomegranate.' },
  { id: 'lime-juice', name: 'Fresh lime juice', category: 'Produce', units: ['tbsp'], shopAs: 'limes' },
  { id: 'lime-slices', name: 'Lime, thinly sliced', category: 'Produce', units: ['each'], shopAs: 'limes' },
  { id: 'mint', name: 'Fresh mint leaves', category: 'Produce', units: ['tbsp'], buy: '1 small pack (optional garnish)' },
  { id: 'cranberries', name: 'Fresh or frozen cranberries', category: 'Produce', units: ['cup'], buy: 'small bag' },
  // Meat
  { id: 'sausage', name: 'Breakfast pork sausage, bulk (mild or sage)', category: 'Meat', units: ['lb'], form: 'raw', buy: '1 lb' },
  { id: 'bacon', name: 'Thick-cut bacon', category: 'Meat', units: ['oz'], form: 'raw', buy: 'two 12 oz packages (or equivalent, 24 oz)' },
  // Dairy & eggs
  { id: 'eggs', name: 'Large eggs', category: 'Dairy & Eggs', units: ['each'], buy: '2 dozen' },
  { id: 'butter', name: 'Unsalted butter', category: 'Dairy & Eggs', units: ['tbsp', 'tsp'], buy: '2 lb (8 sticks) for margin and leftovers' },
  { id: 'milk', name: 'Whole milk', category: 'Dairy & Eggs', units: ['cup', 'tsp', 'tbsp'], buy: '1 gallon if making all lattes; at least 1/2 gallon for the food' },
  { id: 'half-and-half', name: 'Half-and-half', category: 'Dairy & Eggs', units: ['cup', 'tbsp'], buy: '1 quart' },
  { id: 'heavy-cream', name: 'Heavy cream', category: 'Dairy & Eggs', units: ['cup'], buy: '1 small carton' },
  { id: 'whipped-cream', name: 'Whipped cream (can)', category: 'Dairy & Eggs', units: ['each'], buy: '1 can, or skip (optional latte topping)' },
  { id: 'sour-cream', name: 'Sour cream', category: 'Dairy & Eggs', units: ['oz'], buy: '16 oz container' },
  { id: 'gouda', name: 'Smoked Gouda, freshly shredded', category: 'Dairy & Eggs', units: ['cup'], buy: '~6 oz block (shred it yourself for flavor and melting)', sourcing: 'Smoked Gouda blocks are usually in the specialty-cheese case; not every store carries a smoked one — check, or ask the deli counter.' },
  { id: 'cheddar', name: 'Sharp cheddar, pre-shredded', category: 'Dairy & Eggs', units: ['cup'], buy: '1 bag (8 oz holds about 2 cups; you need 1 cup)' },
  // Bakery
  { id: 'brioche', name: 'Sturdy brioche loaf', category: 'Bakery', units: ['oz'], buy: 'two loaves totaling at least 24 oz; weigh and use exactly 24 oz' },
  // Baking & pantry
  { id: 'flour', name: 'All-purpose flour', category: 'Baking & Pantry', units: ['cup', 'tbsp', 'tsp'], buy: '5 lb bag if not stocked' },
  { id: 'grands', name: 'Pillsbury Grands! Frozen Buttermilk Biscuits', category: 'Frozen', units: ['each'], form: 'frozen', buy: '1 bag, 12 count (check the count on the bag) — keep frozen until baking', sourcing: 'Pillsbury lists Cub and Walmart near Richfield; that is a manufacturer listing, not confirmed shelf stock — check the freezer case before Christmas Eve. Mary B’s locator found no nearby stores.' },
  { id: 'sugar', name: 'Granulated sugar', category: 'Baking & Pantry', units: ['cup', 'tbsp'], buy: 'pantry' },
  { id: 'brown-sugar', name: 'Brown sugar', category: 'Baking & Pantry', units: ['cup'], form: 'packed', buy: '1 bag' },
  { id: 'powdered-sugar', name: 'Powdered sugar', category: 'Baking & Pantry', units: ['cup'], buy: 'pantry or 1 small bag' },
  { id: 'maple', name: 'Pure maple syrup', category: 'Baking & Pantry', units: ['tbsp', 'tsp'], buy: '12 oz bottle or larger' },
  { id: 'honey', name: 'Honey', category: 'Baking & Pantry', units: ['tbsp', 'cup'], buy: '1 bottle' },
  { id: 'vanilla', name: 'Vanilla extract', category: 'Baking & Pantry', units: ['tbsp'], buy: 'pantry' },
  { id: 'pecans', name: 'Pecans, chopped', category: 'Baking & Pantry', units: ['cup'], buy: '4–6 oz bag — check guests for nut allergies' },
  { id: 'cream-chicken', name: 'Condensed cream of chicken soup', category: 'Canned & Jarred', units: ['oz'], buy: '1 can (10.5 oz)' },
  { id: 'crispy-onions', name: 'Crispy fried onions (e.g. French’s)', category: 'Baking & Pantry', units: ['cup'], buy: '1 container (6 oz holds about 2 2/3 cups)' },
  { id: 'hash-browns', name: 'Frozen shredded hash browns', category: 'Frozen', units: ['oz'], form: 'frozen', buy: '1 bag (32 oz) — move it to the fridge on Christmas Eve' },
  { id: 'poppy', name: 'Poppy seeds', category: 'Baking & Pantry', units: ['tbsp'], buy: 'small jar' },
  { id: 'water', name: 'Water', category: 'Baking & Pantry', units: ['tbsp'], noShop: true },
  // Spices
  { id: 'fine-salt', name: 'Fine (table) salt', category: 'Spices & Seasonings', units: ['tsp', 'pinch'], buy: 'pantry' },
  { id: 'black-pepper', name: 'Black pepper, freshly ground/cracked', category: 'Spices & Seasonings', units: ['tsp', 'tbsp'], buy: 'pantry' },
  { id: 'cinnamon', name: 'Ground cinnamon', category: 'Spices & Seasonings', units: ['tsp', 'pinch'], buy: 'pantry' },
  { id: 'cayenne', name: 'Cayenne pepper', category: 'Spices & Seasonings', units: ['tsp'], buy: 'pantry' },
  { id: 'garlic-powder', name: 'Garlic powder', category: 'Spices & Seasonings', units: ['tsp'], buy: 'pantry' },
  { id: 'thyme-dried', name: 'Dried thyme', category: 'Spices & Seasonings', units: ['tsp'], buy: 'pantry' },
  { id: 'rosemary-dried', name: 'Dried rosemary, crushed', category: 'Spices & Seasonings', units: ['tsp'], buy: 'pantry' },
  { id: 'red-pepper-flakes', name: 'Red pepper flakes', category: 'Spices & Seasonings', units: ['tsp'], buy: 'pantry' },
  // Beverages
  { id: 'pineapple-juice', name: 'Pineapple juice', category: 'Beverages', units: ['cup'], buy: 'at least 24 fl oz — chill overnight' },
  { id: 'cranberry-juice', name: 'Cranberry juice cocktail (not unsweetened)', category: 'Beverages', units: ['cup'], buy: 'at least 24 fl oz — chill overnight' },
  { id: 'ginger-ale', name: 'Ginger ale', category: 'Beverages', units: ['cup'], buy: '1 two-liter or 3 × 12 oz cans — chill overnight' },
  { id: 'ice', name: 'Ice', category: 'Beverages', units: ['each'], buy: 'have on hand' },
  { id: 'espresso', name: 'Nespresso espresso shots (40 ml capsules)', category: 'Beverages', units: ['each'], buy: 'up to 12 standard espresso capsules or 6 compatible doubles; confirm your machine model and stock', sourcing: 'Capsules are machine-specific (Original vs Vertuo are not interchangeable). Confirm your machine line before buying; local grocery selection varies.' },
  { id: 'coffee-capsule', name: 'Coffee capsules (plain / decaf)', category: 'Beverages', units: ['each'], buy: 'confirm capsule model and count before shopping' },
];

export const XMAS_SHOP_GROUPS: Record<string, { name: string; category: Ingredient['category']; note: string }> = {
  limes: { name: 'Limes', category: 'Produce', note: '3 limes: about 2 for 3 tbsp juice plus 1/2 sliced for the punch (extra allows for yield)' },
};

// ───────────────────────────── Cookware & resources ─────────────────────────────
export const XMAS_COOKWARE: Cookware[] = [
  { id: 'sheet1', name: 'Baking sheet 1', note: 'Bacon, then washed and relined for the frozen biscuits' },
  { id: 'sheet2', name: 'Baking sheet 2', note: 'Bacon (second tray)' },
  { id: 'wireRack1', name: 'Oven-safe wire rack 1 (to buy)', note: 'Must fit inside baking sheet 1', toBuy: true },
  { id: 'wireRack2', name: 'Oven-safe wire rack 2 (to buy)', note: 'Must fit inside baking sheet 2. With only one rack the bacon bakes in two batches', toBuy: true },
  { id: 'glassDish', name: 'Large Wolfgang Puck glass baking dish (≈9×13)', note: 'French toast. Verify the size and the maker’s fridge-to-oven guidance' },
  { id: 'nonstickSaute', name: 'Deep nonstick sauté pan', note: 'Sausage gravy' },
  { id: 'casseroleDish', name: '3.4-qt baking dish (hash brown casserole)', note: 'Not the glass dish (that holds the French toast). Verify it holds ~3 qt and fits on the second rack of oven A beside the French toast' },
  { id: 'lightSkillet', name: 'Light/cream nonstick skillet', note: 'Scrambled eggs, two batches back to back' },
  { id: 'lidSkillet', name: 'Lidded stainless skillet', note: 'Backup pan for the gravy' },
  { id: 'microwave', name: 'Microwave', note: 'Melting butter (casserole, biscuit finish)' },
  { id: 'indraLate', name: 'Indra helps for the final 90 minutes', note: 'Default plan; switch to solo or earlier help in Settings', defaultAvailable: true },
  { id: 'indraMore', name: 'Indra helps from 8:30', note: 'Optional second cook, more tasks', defaultAvailable: false },
];

export const XMAS_EQUIPMENT = [
  'Two independently controlled ovens (A and B), two rack positions each — verify both sheet pans fit on separate racks of oven B',
  'Oven thermometer for each oven if you have two (otherwise move one between them) + instant-read thermometer',
  'Four burners',
  ...XMAS_COOKWARE.map((c) => c.name),
  'Microwave-safe small bowl (melting butter)',
  'Box grater, whisk, fork, silicone spatula',
  'Parchment paper, foil, paper towels',
  'Mixing bowls (large ×2, medium, small), colander, cutting board, chef knife, peeler, measuring cups/spoons, kitchen scale',
  'Serving bowls, platters, punch pitcher, glasses; Nespresso and milk frother for drinks',
];

export const XMAS_SUPPLIES = [
  '2 oven-safe wire racks that fit your sheet pans (to buy)',
  'Parchment paper',
  'Foil (if low)',
  'A ~3-qt baking dish for the casserole (the 3.4-qt dish if it fits beside the French toast in oven A)',
  'Serving bowls and a punch pitcher',
];

const GLASS =
  'Glass and thermal shock: follow your dish maker’s rules. Never put a fridge-cold glass dish into a hot oven unless the maker says it is safe, never set hot glass on a wet or cold surface, and never add liquid to a hot empty glass dish.';
const THERMO = 'Instant-read thermometer: insert into the center/thickest part, not touching the pan; wait until the number stops rising. Wipe the probe between foods.';
const RAW = 'After touching raw pork, bacon or eggs: wash hands with soap and warm water, and wash any tool or board before it touches ready-to-eat food.';

// ───────────────────────────── Dishes ─────────────────────────────
export const XMAS_DISHES: Dish[] = [
  {
    id: 'biscuits',
    name: 'Pillsbury Grands! Buttermilk Biscuits (frozen) with Salted Butter',
    short: 'Biscuits',
    yield: '12 biscuits (one bag)',
    serveHot: true,
    holdOkMin: 20,
    source: { publisher: 'Pillsbury — package instructions', url: 'https://www.pillsbury.com/products/biscuits/grands-frozen-biscuits/buttermilk', note: 'Store-bought frozen biscuits replace the homemade recipe (approved). Bake from frozen.' },
    adaptations: ['Approved replacement for homemade biscuits: bake from frozen at 375°F for 23–28 min per the package', 'Brushed with 2 tbsp melted butter and a pinch of salt right after baking'],
    lines: [
      { ing: 'grands', parts: [u('grands', 12, 'each', 'biscuits (frozen)')] },
      { ing: 'butter', parts: [u('butter', 2, 'tbsp', 'finishing brush (melted)')] },
      { ing: 'fine-salt', parts: [u('fine-salt', 1, 'pinch', 'finishing butter')] },
    ],
    equipment: ['Baking sheet (relined after the bacon)', 'Oven B at 375°F', 'Small microwave-safe bowl', 'Pastry brush'],
    notes: ['Serves with the sausage gravy and cinnamon honey butter.', 'Follow the package spacing. Check all 12 fit on one sheet; if not, use both racks of oven B.'],
    flags: [],
    explain: [{ title: 'Why straight from frozen?', body: 'The package is written for frozen biscuits; thawed ones spread and bake unevenly.' }],
  },
  {
    id: 'gravy',
    name: 'Peppery Herb Sausage Gravy',
    short: 'Sausage gravy',
    yield: 'About 8 ladles (1 batch)',
    serveHot: true,
    holdOkMin: 20,
    exposure: { from: ['gravy-brown'] },
    source: { publisher: 'Tastes Better From Scratch', url: 'https://tastesbetterfromscratch.com/sausage-gravy-biscuits/', rating: 4.97, votes: 1308 },
    adaptations: ['Kept at the 8-serving batch', 'Added measured dried thyme, rosemary and red pepper flakes', 'Starting black pepper measured at 1/2 tsp; salt only after tasting', 'Planned 24–30 min including checks (source says 15)'],
    lines: [
      { ing: 'sausage', parts: [u('sausage', 1, 'lb', 'gravy')] },
      { ing: 'butter', parts: [u('butter', 1, 'tbsp', 'roux')] },
      { ing: 'flour', parts: [u('flour', 2, 'tbsp', 'roux', { alt: '18 g with the 1 tsp' }), u('flour', 1, 'tsp', 'roux')] },
      { ing: 'half-and-half', parts: [u('half-and-half', 5 / 2, 'cup', 'gravy'), u('half-and-half', 1 / 2, 'cup', 'consistency reserve', { upTo: true })] },
      { ing: 'thyme-dried', parts: [u('thyme-dried', 1 / 8, 'tsp', 'gravy')] },
      { ing: 'rosemary-dried', parts: [u('rosemary-dried', 1 / 8, 'tsp', 'gravy')] },
      { ing: 'red-pepper-flakes', parts: [u('red-pepper-flakes', 1 / 8, 'tsp', 'gravy')] },
      { ing: 'black-pepper', parts: [u('black-pepper', 1 / 2, 'tsp', 'gravy (starting amount)'), toTaste('black-pepper')] },
      { ing: 'fine-salt', parts: [u('fine-salt', 1 / 4, 'tsp', 'gravy, only after tasting', { upTo: true })] },
    ],
    equipment: ['Deep nonstick sauté pan', 'Spatula', 'Paper towels', 'Instant-read thermometer'],
    notes: ['Mild sausage is the default for a crowd. Sage sausage also works.', 'Hold on the lowest heat and stir every few minutes; it only counts as held hot at 140°F or above.'],
    flags: [],
    explain: [
      { title: 'Why cook the flour?', body: 'A minute or two in the fat removes the raw-flour taste and lets the flour thicken the half-and-half without lumps.' },
      { title: 'Add the dairy slowly', body: 'A splash at a time at first, stirring, keeps lumps from forming. Then pour the rest gradually.' },
      { title: 'Using the thermometer', body: THERMO },
    ],
  },
  {
    id: 'eggs',
    name: 'Buttery Soft Scrambled Eggs with Chives',
    short: 'Scrambled eggs',
    yield: '12 eggs — 6 generous portions',
    serveHot: true,
    holdOkMin: 5,
    exposure: { from: ['egg-batch-1'] },
    source: { publisher: 'Love and Lemons', url: 'https://www.loveandlemons.com/scrambled-eggs-recipe/', rating: 4.97, votes: 102 },
    adaptations: ['Four times the 3-egg recipe, cooked as two 6-egg batches for texture', 'No cheese added', 'Seasoning measured: 1/2 tsp salt and 1/4 tsp pepper total'],
    lines: [
      { ing: 'eggs', parts: [u('eggs', 12, 'each', 'scramble')] },
      { ing: 'milk', parts: [u('milk', 4, 'tsp', 'scramble', { alt: '20 ml' })] },
      { ing: 'butter', parts: [u('butter', 2, 'tbsp', 'scramble pan')] },
      { ing: 'fine-salt', parts: [u('fine-salt', 1 / 2, 'tsp', 'scramble'), toTaste('fine-salt', 'adjust at the end')] },
      { ing: 'black-pepper', parts: [u('black-pepper', 1 / 4, 'tsp', 'scramble')] },
      { ing: 'chives', parts: [u('chives', 2, 'tbsp', 'garnish')] },
    ],
    equipment: ['Light/cream nonstick skillet', 'Silicone spatula', '2 bowls', 'Whisk'],
    notes: ['Cook these last. Nothing else hands-on once the eggs start.'],
    flags: [],
    explain: [
      { title: 'Low and slow', body: 'Gentle heat and slow sweeping make large, soft curds. High heat squeezes out water and makes eggs dry and rubbery.' },
      { title: 'When are they done?', body: 'Set curds with a moist sheen and no runny liquid egg left. Take them off the heat then — they keep cooking a little on the plate.' },
    ],
  },
  {
    id: 'hashbrown',
    name: 'Smoked Gouda Hash Brown Casserole',
    short: 'Hash brown casserole',
    yield: '10 side portions — six guests with leftovers',
    serveHot: true,
    holdOkMin: 25,
    exposure: { from: ['hb-bake'] },
    source: { publisher: 'Spend With Pennies (base recipe)', url: 'https://www.spendwithpennies.com/cracker-barrel-hashbrown-casserole-recipe/', rating: 4.93, votes: 2400, note: 'Flavor inspiration: This Gal Cooks — https://www.thisgalcooks.com/copycat-cracker-barrel-hashbrown-casserole-recipe/' },
    adaptations: [
      'Your approved adaptation: freshly shredded smoked Gouda plus pre-shredded sharp cheddar, garlic powder, chives and a crispy fried onion topping added in the last 10 minutes',
      'Replaces the skillet potatoes (approved recipe replacement); not separately tested or rated — the 4.93/5 (2,400+ votes) rates the base recipe',
      'Bakes on oven A’s second rack beside the French toast at the same 350°F; planned 55 min to allow for the shared oven',
    ],
    lines: [
      { ing: 'hash-browns', parts: [u('hash-browns', 32, 'oz', 'casserole (thawed)')] },
      { ing: 'butter', parts: [u('butter', 8, 'tbsp', 'casserole (melted)'), u('butter', 1, 'tsp', 'grease dish (or cooking spray)')] },
      { ing: 'cream-chicken', parts: [u('cream-chicken', 21 / 2, 'oz', 'casserole')] },
      { ing: 'sour-cream', parts: [u('sour-cream', 16, 'oz', 'casserole')] },
      { ing: 'onion', parts: [u('onion', 1 / 2, 'cup', 'casserole')] },
      { ing: 'gouda', parts: [u('gouda', 3 / 2, 'cup', 'casserole (folded in)')] },
      { ing: 'cheddar', parts: [u('cheddar', 1 / 2, 'cup', 'casserole (folded in)'), u('cheddar', 1 / 2, 'cup', 'topping')] },
      { ing: 'garlic-powder', parts: [u('garlic-powder', 1, 'tsp', 'casserole')] },
      { ing: 'black-pepper', parts: [u('black-pepper', 1 / 2, 'tsp', 'casserole')] },
      { ing: 'crispy-onions', parts: [u('crispy-onions', 3 / 2, 'cup', 'topping (last 10 min)')] },
      { ing: 'chives', parts: [u('chives', 1, 'tbsp', 'garnish')] },
    ],
    equipment: ['3.4-qt baking dish (~3 qt)', 'Large bowl', 'Box grater', 'Knife and board', 'Microwave-safe bowl', 'Oven A at 350°F (second rack)'],
    notes: ['Move the frozen hash browns to the fridge on Christmas Eve (1 minute) so they are thawed by morning.', 'Squeeze out excess water so the casserole is creamy, not soupy.'],
    flags: [],
    explain: [
      { title: 'Why thaw and squeeze?', body: 'Frozen shreds release water as they bake. Thawed, squeezed potatoes bake evenly and stay creamy instead of watery.' },
      { title: 'Why add the onions late?', body: 'Fried onions burn in a long bake. Ten minutes is enough to re-crisp them.' },
    ],
  },
  {
    id: 'bacon',
    name: 'Million Dollar Candied Bacon',
    short: 'Candied bacon',
    yield: '1.5 lb thick-cut (roughly 12–18 strips, depending on the package)',
    serveHot: false,
    holdOkMin: 60,
    exposure: { from: ['bacon-bake'] },
    source: { publisher: 'BENSA Bacon Lovers Society', url: 'https://bensabaconlovers.com/million-dollar-bacon-recipe/', rating: 4.9, votes: 99 },
    adaptations: ['Scaled 1.5× from the 1-lb recipe', 'Bake planned 30–40 min at 325°F with a rotation at ~15 min'],
    lines: [
      { ing: 'bacon', parts: [u('bacon', 24, 'oz', 'candied bacon')] },
      { ing: 'brown-sugar', parts: [u('brown-sugar', 3 / 4, 'cup', 'glaze')] },
      { ing: 'maple', parts: [u('maple', 6, 'tbsp', 'glaze')] },
      { ing: 'water', parts: [u('water', 9 / 2, 'tbsp', 'glaze')] },
      { ing: 'black-pepper', parts: [u('black-pepper', 3 / 2, 'tbsp', 'glaze (cracked)')] },
      { ing: 'cinnamon', parts: [u('cinnamon', 3 / 2, 'tsp', 'glaze')] },
      { ing: 'cayenne', parts: [u('cayenne', 3 / 4, 'tsp', 'glaze')] },
    ],
    equipment: ['2 rimmed baking sheets', '2 oven-safe wire racks (to buy)', 'Foil or parchment', 'Bowl and brush', 'Oven B at 325°F'],
    notes: ['The source ratio of cayenne is spicy. Using half (3/8 tsp) for heat-sensitive guests is a deliberate change you can choose; the plan does not change it for you.'],
    flags: [],
    explain: [
      { title: 'Why a rack?', body: 'Raised on a rack, the fat drips away and hot air reaches both sides, so the bacon crisps and the glaze lacquers instead of frying in grease.' },
      { title: 'Why rest it?', body: 'The sugar glaze is soft straight from the oven and sets into a crisp coating as it cools for about 15 minutes.' },
      { title: 'Raw meat safety', body: RAW },
    ],
  },
  {
    id: 'frenchtoast',
    name: 'Overnight Brioche Cinnamon Crumble French Toast with Pecans',
    short: 'French toast',
    yield: 'One 9×13 — 8 generous portions',
    serveHot: true,
    holdOkMin: 20,
    exposure: { from: ['ft-bake'] },
    source: { publisher: "Lil' Luna", url: 'https://lilluna.com/french-toast-bake/', rating: 5, votes: 3514 },
    adaptations: ['Brioche chosen from the listed bread options', 'Added 1/2 cup chopped pecans to the topping (approved, untested variation)', 'Bake planned 45–60 min, center confirmed at 160°F'],
    lines: [
      { ing: 'brioche', parts: [u('brioche', 24, 'oz', 'bread cubes')] },
      { ing: 'butter', parts: [u('butter', 1, 'tbsp', 'grease dish'), u('butter', 8, 'tbsp', 'topping (cold)')] },
      { ing: 'eggs', parts: [u('eggs', 8, 'each', 'custard')] },
      { ing: 'milk', parts: [u('milk', 2, 'cup', 'custard')] },
      { ing: 'heavy-cream', parts: [u('heavy-cream', 1 / 2, 'cup', 'custard')] },
      { ing: 'vanilla', parts: [u('vanilla', 1, 'tbsp', 'custard')] },
      { ing: 'sugar', parts: [u('sugar', 3 / 4, 'cup', 'custard')] },
      { ing: 'flour', parts: [u('flour', 1 / 2, 'cup', 'topping')] },
      { ing: 'brown-sugar', parts: [u('brown-sugar', 1 / 2, 'cup', 'topping')] },
      { ing: 'cinnamon', parts: [u('cinnamon', 1, 'tsp', 'topping')] },
      { ing: 'fine-salt', parts: [u('fine-salt', 1 / 4, 'tsp', 'topping')] },
      { ing: 'pecans', parts: [u('pecans', 1 / 2, 'cup', 'topping')] },
      { ing: 'maple', parts: [opt('maple', 'table syrup, only from what is left')] },
    ],
    equipment: ['Large glass baking dish (≈9×13)', 'Large bowl', 'Whisk', 'Serrated knife', 'Kitchen scale', 'Foil', 'Instant-read thermometer', 'Oven A at 350°F'],
    notes: ['Christmas Eve: 20–25 minutes to cube the bread, pour the custard and refrigerate. The topping can wait until morning.', 'It needs at least 4 hours in the fridge. If the night step was missed, the plan says so — it never bakes unsoaked bread to make the time.'],
    flags: [],
    explain: [
      { title: 'Why sturdy bread?', body: 'Slightly stale brioche soaks up custard without collapsing into mush.' },
      { title: 'Why check the center?', body: 'The middle sets last. 160°F in the center means the egg custard is cooked; a wet, jiggly middle needs more time.' },
      { title: 'Glass dish safety', body: GLASS },
    ],
  },
  {
    id: 'cinnbutter',
    name: 'Cinnamon Honey Butter',
    short: 'Cinnamon butter',
    yield: 'About 1 cup — 16 tablespoon portions',
    serveHot: false,
    holdOkMin: 180,
    source: { publisher: 'The Recipe Rebel', url: 'https://www.thereciperebel.com/cinnamon-butter/', rating: 4.8, votes: 215 },
    adaptations: ['Stirred smooth with a fork or spatula instead of whipped until airy (approved simplification; same ingredients and proportions)', 'Salt measured at 1/16 tsp to start'],
    lines: [
      { ing: 'butter', parts: [u('butter', 8, 'tbsp', 'cinnamon butter (softened)')] },
      { ing: 'honey', parts: [u('honey', 1 / 4, 'cup', 'cinnamon butter')] },
      { ing: 'powdered-sugar', parts: [u('powdered-sugar', 1 / 4, 'cup', 'cinnamon butter')] },
      { ing: 'cinnamon', parts: [u('cinnamon', 1, 'tsp', 'cinnamon butter')] },
      { ing: 'fine-salt', parts: [u('fine-salt', 1 / 16, 'tsp', 'cinnamon butter (start)'), toTaste('fine-salt')] },
    ],
    equipment: ['Medium bowl', 'Sturdy whisk or fork', 'Small serving dish'],
    notes: ['Serve with the biscuits and French toast. If made much earlier, cover and chill, then set it out ~20 minutes before serving so it spreads.'],
    flags: [],
    explain: [{ title: 'Soft, not melted', body: 'Fully softened butter stirs smoothly with the honey. Melted butter separates; cold butter leaves streaks.' }],
  },
  {
    id: 'fruit',
    name: 'Winter Fruit Salad',
    short: 'Fruit salad',
    yield: 'About 6 1/2 cups fruit — eight buffet sides',
    serveHot: false,
    holdOkMin: 120,
    exposure: { from: ['fruit-cut'], fridge: [['fruit-cut', 'fruit-finish']] },
    source: { publisher: 'Dinner at the Zoo', url: 'https://www.dinneratthezoo.com/winter-fruit-salad/', rating: 4.99, votes: 96 },
    adaptations: ['Lime chosen for the dressing (shared purchase with the punch)', 'Uses purchased prepared fruit where available (fresh-cut pineapple, packaged arils); no decorative cutting or arranging'],
    lines: [
      { ing: 'pineapple', parts: [u('pineapple', 3, 'cup', 'fruit')] },
      { ing: 'kiwi', parts: [u('kiwi', 1, 'cup', 'fruit')] },
      { ing: 'clementine', parts: [u('clementine', 2, 'cup', 'fruit')] },
      { ing: 'pomegranate', parts: [u('pomegranate', 1 / 2, 'cup', 'fruit')] },
      { ing: 'lime-juice', parts: [u('lime-juice', 3, 'tbsp', 'dressing')] },
      { ing: 'honey', parts: [u('honey', 3, 'tbsp', 'dressing')] },
      { ing: 'poppy', parts: [u('poppy', 1, 'tbsp', 'dressing')] },
      { ing: 'mint', parts: [u('mint', 2, 'tbsp', 'garnish', { optional: true })] },
    ],
    equipment: ['Large bowl', 'Small jar or bowl', 'Knife and board', 'Citrus juicer'],
    notes: ['Plan assumes fresh-cut pineapple and packaged arils: about 17 min of hands-on prep. Starting from a whole pineapple adds ~10–12 min, a whole pomegranate ~8–10 min — extend the task if you do.'],
    flags: [],
    explain: [{ title: 'Keep it cold', body: 'Cut fruit belongs in the refrigerator. Dress it just before serving so it stays bright and does not get watery.' }],
  },
  {
    id: 'punch',
    name: 'Sparkling Cranberry Pineapple Punch',
    short: 'Punch',
    yield: '10 cups — about ten 8-oz drinks before ice',
    serveHot: false,
    holdOkMin: 240,
    source: { publisher: "Natasha's Kitchen", url: 'https://natashaskitchen.com/sparkling-cranberry-pineapple-punch/', rating: 5, votes: 143 },
    adaptations: ['Ice goes in each glass rather than the pitcher, to avoid diluting it'],
    lines: [
      { ing: 'pineapple-juice', parts: [u('pineapple-juice', 3, 'cup', 'punch (chilled)')] },
      { ing: 'cranberry-juice', parts: [u('cranberry-juice', 3, 'cup', 'punch (chilled)')] },
      { ing: 'ginger-ale', parts: [u('ginger-ale', 4, 'cup', 'punch (chilled)')] },
      { ing: 'cranberries', parts: [u('cranberries', 1 / 2, 'cup', 'garnish')] },
      { ing: 'lime-slices', parts: [u('lime-slices', 1 / 2, 'each', 'garnish')] },
      { ing: 'ice', parts: [opt('ice', 'in each glass')] },
    ],
    equipment: ['Pitcher or punch bowl', 'Knife'],
    notes: ['Chill every bottle the night before — nothing to cook.'],
    flags: [],
    explain: [{ title: 'Fizz last', body: 'Ginger ale goes flat once stirred in. Add it just before serving and stir gently.' }],
  },
  {
    id: 'coffee',
    name: 'Plain Coffee (on demand)',
    short: 'Coffee',
    yield: 'One cup at a time',
    serveHot: true,
    holdOkMin: 5,
    lines: [{ ing: 'coffee-capsule', parts: [u('coffee-capsule', 1, 'each', 'per cup')] }],
    equipment: ['Nespresso machine', 'Mugs'],
    notes: ['Regular or decaf, for anyone who does not want a latte. Confirm the capsule model and count before shopping.'],
    flags: [],
    explain: [],
  },
  {
    id: 'lattes',
    name: 'Nespresso Maple-Cinnamon Lattes',
    short: 'Lattes',
    yield: 'Made one at a time on request — up to six',
    serveHot: true,
    holdOkMin: 5,
    source: { publisher: 'Burrata and Bubbles', url: 'https://burrataandbubbles.com/maple-latte/', rating: 5, votes: 163 },
    adaptations: ['Scaled to a smaller cup at the same milk : espresso : maple ratio (2/3 cup : ~80 ml : 4 tsp)', 'Optional decaf, single-shot (half quantities) or milkier versions'],
    lines: [
      { ing: 'espresso', parts: [u('espresso', 2, 'each', 'per latte (~80 ml)')] },
      { ing: 'milk', parts: [u('milk', 2 / 3, 'cup', 'per latte', { alt: '158 ml' })] },
      { ing: 'maple', parts: [u('maple', 4, 'tsp', 'per latte')] },
      { ing: 'whipped-cream', parts: [opt('whipped-cream', 'topping if requested')] },
      { ing: 'cinnamon', parts: [u('cinnamon', 1, 'pinch', 'garnish if requested', { optional: true })] },
    ],
    equipment: ['Nespresso machine', 'Milk frother', 'Mugs'],
    notes: ['On demand only — kept off the meal’s critical path. Plain coffee and decaf stay available; not everyone wants espresso.', 'Check the frother’s max fill line; froth in two runs if needed. Never leave milk out on the counter.'],
    flags: [],
    explain: [{ title: 'Espresso, not coffee pods', body: 'Larger “coffee” capsules are not espresso shots. Use espresso or double-espresso capsules for the latte ratio.' }],
  },
];

// ───────────────────────────── Tasks ─────────────────────────────
export interface XmasVariant {
  /** Ovens available, in order (first = A). */
  ovens: string[];
  /** Number of confirmed wire racks (0, 1 or 2). */
  racks: number;
  /** Which rack ids are available (used by the one-rack variant). */
  rackIds?: string[];
  /** Indra (optional second cook): none, the final 90 minutes, or from 8:30. */
  helper?: 'none' | 'late' | 'more';
}

const SHEETS_RACKS_2 = ['sheet1', 'sheet2', 'wireRack1', 'wireRack2'];

function ovenTask(id: string, oven: string, tempF: number, title: string, duration: TaskDef['duration'], deps: TaskDef['deps'], steps: TaskDef['steps']): TaskDef {
  return {
    id,
    dish: 'kitchen',
    title,
    kind: 'oven-transition',
    attention: 'passive',
    duration,
    lead: 1,
    tail: 1,
    deps,
    oven: { tempF, slots: 2, id: oven },
    ovenTransitionTo: tempF,
    timing: 'jit',
    heat: `Oven ${oven} ${tempF}°F`,
    equipment: [`Oven ${oven}`, 'Oven thermometer'],
    steps,
    cues: [`Oven thermometer in oven ${oven} reads about ${tempF}°F and holds steady for 2–3 minutes`],
    troubleshooting: [`Dial and thermometer disagree by 25°F+: adjust the dial until the thermometer reads ${tempF}°F.`, 'Many ovens beep “ready” early — trust the thermometer.'],
    confirm: `Oven ${oven} thermometer reads about ${tempF}°F`,
    timer: `Check oven ${oven} thermometer (${tempF}°F)`,
    critical: true,
  };
}

export function christmasTasks(v: XmasVariant): TaskDef[] {
  const two = v.ovens.length >= 2;
  const A = v.ovens[0] ?? 'A';
  const B = two ? v.ovens[1]! : A;
  const oneRack = v.racks === 1;
  const baconWare = oneRack ? ['sheet1', v.rackIds?.[0] ?? 'wireRack1'] : SHEETS_RACKS_2;
  const baconSlots: 1 | 2 = oneRack ? 1 : 2;
  const lastBaconCool = oneRack ? 'bacon-cool-2' : 'bacon-cool';

  const tasks: TaskDef[] = [
    // ── Kitchen / workspace ──
    {
      id: 'k-mise',
      dish: 'kitchen',
      title: 'Clear the counter, gather ingredients and equipment',
      kind: 'prep',
      attention: 'active',
      // A buffer/transition block: its minutes are already padded, so pace is not applied again.
      pace: 'fixed',
      duration: { min: 6, nominal: 8, max: 10 },
      deps: [],
      timing: 'asap',
      equipment: ['Thermometers', 'Bowls', 'Board and knives', 'Parchment and foil'],
      steps: [
        { text: 'Clear and wipe the counters; empty the sink or dishwasher so you have somewhere to put dirty tools.' },
        { text: 'Set out bowls, board, knives, measuring cups and spoons, the scale, parchment, foil and both thermometers. Put an oven thermometer in each oven if you have two.' },
      ],
      cues: ['Clear counter, tools within reach'],
      troubleshooting: [],
    },
    {
      id: 'k-serve',
      dish: 'kitchen',
      title: 'Set up the buffet: bowls, platters, utensils',
      kind: 'prep',
      attention: 'active',
      pace: 'fixed',
      duration: { min: 6, nominal: 8, max: 10 },
      deps: [{ id: 'k-mise' }],
      timing: 'asap',
      equipment: ['Serving bowls and platters', 'Utensils', 'Napkins', 'Glasses'],
      steps: [{ text: 'Set out serving bowls, platters, serving utensils, napkins, glasses and a spot for the punch pitcher. Label which bowl is for which dish.' }],
      cues: ['Buffet ready for the hot food'],
      troubleshooting: [],
    },

    // ── French toast: Christmas Eve ──
    {
      id: 'ft-night',
      dish: 'frenchtoast',
      phase: 'night',
      title: 'Christmas Eve: assemble the overnight French toast',
      kind: 'prep',
      attention: 'active',
      duration: { min: 17, nominal: 19, max: 21 },
      deps: [],
      cookware: ['glassDish'],
      timing: 'asap',
      equipment: ['Glass baking dish (≈9×13)', 'Kitchen scale', 'Serrated knife', 'Large bowl', 'Whisk', 'Plastic wrap or foil'],
      steps: [
        { text: 'Grease the glass baking dish with {0} butter.', uses: [u('butter', 1, 'tbsp', 'grease dish')] },
        {
          text: 'Weigh out {0} brioche — use only this much — and cut it into 1-inch cubes. Spread the cubes evenly in the dish.',
          uses: [u('brioche', 24, 'oz', 'bread cubes')],
          hint: 'Slightly stale, sturdy bread soaks up custard without turning to mush. Fresh and very soft? Cube it in the afternoon and let the cubes air-dry (bread only — never leave the custard out).',
        },
        {
          text: 'In a large bowl whisk {0} eggs, {1} whole milk, {2} heavy cream, {3} vanilla and {4} sugar until smooth.',
          uses: [u('eggs', 8, 'each', 'custard'), u('milk', 2, 'cup', 'custard'), u('heavy-cream', 1 / 2, 'cup', 'custard'), u('vanilla', 1, 'tbsp', 'custard'), u('sugar', 3 / 4, 'cup', 'custard')],
        },
        { text: 'Pour the custard evenly over the bread and press the cubes down gently with a spatula so every piece is moistened.' },
        { text: 'Cover tightly and refrigerate (40°F or colder) for at least 4 hours, ideally overnight. Wash your hands and the whisk after the raw eggs.' },
        { text: 'Only if you still have time tonight: make the crumble topping too (the “Make the crumble topping” task), cover it separately and chill. Otherwise it is planned for the morning.' },
      ],
      cues: ['All bread moistened', 'Covered and in the fridge'],
      troubleshooting: ['Custard pooling: press the bread again; it absorbs overnight.', 'Out of time: everything except the topping must be done tonight — the soak needs 4 hours minimum.'],
      confirm: 'The dish is covered and in the refrigerator (40°F or colder)',
      critical: true,
    },

    // ── Smoked Gouda hash brown casserole (oven A, 350°F, beside the French toast) ──
    {
      id: 'hb-thaw',
      dish: 'hashbrown',
      phase: 'night',
      title: 'Christmas Eve: move the frozen hash browns to the fridge',
      kind: 'prep',
      attention: 'active',
      pace: 'fixed',
      duration: { min: 1, nominal: 1, max: 2 },
      deps: [],
      timing: 'asap',
      equipment: ['Refrigerator'],
      steps: [{ text: 'Move the 32 oz bag of frozen shredded hash browns from the freezer to the refrigerator (on a plate, in case it drips) to thaw overnight.' }],
      cues: ['Bag in the fridge'],
      troubleshooting: ['Forgot? Thaw in the microwave on defrost in short bursts in the morning, stirring — the plan will need extra time.'],
      confirm: 'The hash browns are in the refrigerator (40°F or colder)',
    },
    {
      id: 'hb-prep',
      dish: 'hashbrown',
      title: 'Casserole prep: shred the Gouda, dice onion, squeeze the hash browns',
      kind: 'prep',
      attention: 'active',
      // Shred 1 1/2 cups Gouda ~4 (cheddar is pre-shredded), dice onion ~3, squeeze potatoes ~2, chives ~1, melt butter ~1.
      duration: { min: 9, nominal: 11, max: 14 },
      deps: [{ id: 'hb-thaw', lag: 480 }],
      cookware: ['microwave'],
      timing: 'asap',
      equipment: ['Box grater', 'Knife and board', 'Clean towel or paper towels', 'Microwave-safe bowl'],
      steps: [
        { text: 'Shred {0} smoked Gouda on the large holes. Measure {1} pre-shredded cheddar into two equal piles.', uses: [prep('gouda', 3 / 2, 'cup', 'casserole (folded in)'), prep('cheddar', 1, 'cup', 'casserole (folded in)', { purpose: 'prep' })] },
        { text: 'Finely dice {0} yellow onion. Chop {1} fresh chives for the garnish.', uses: [prep('onion', 1 / 2, 'cup', 'casserole'), prep('chives', 1, 'tbsp', 'garnish')] },
        { text: 'Press or squeeze the thawed hash browns in a towel to remove excess water.' },
        { text: 'Melt {0} butter in the microwave (about 45 seconds, covered).', uses: [prep('butter', 8, 'tbsp', 'casserole (melted)')] },
      ],
      cues: ['Gouda shredded, onion diced, potatoes squeezed, butter melted'],
      troubleshooting: ['Hash browns still icy in the middle: break up the block and spread on a tray in the fridge, or defrost briefly in the microwave.'],
    },
    {
      id: 'hb-assemble',
      dish: 'hashbrown',
      title: 'Assemble the hash brown casserole',
      kind: 'prep',
      attention: 'active',
      duration: { min: 4, nominal: 5, max: 7 },
      deps: [{ id: 'hb-prep' }],
      cookware: ['casseroleDish'],
      timing: 'jit',
      equipment: ['Large bowl', 'Spatula', '3.4-qt baking dish'],
      steps: [
        { text: 'Grease the baking dish with {0} butter (or cooking spray).', uses: [u('butter', 1, 'tsp', 'grease dish (or cooking spray)')] },
        {
          text: 'In a large bowl combine {0} thawed hash browns, {1} melted butter, {2} condensed cream of chicken soup, {3} sour cream, {4} diced onion, {5} garlic powder and {6} black pepper.',
          uses: [u('hash-browns', 32, 'oz', 'casserole (thawed)'), u('butter', 8, 'tbsp', 'casserole (melted)'), u('cream-chicken', 21 / 2, 'oz', 'casserole'), u('sour-cream', 16, 'oz', 'casserole'), u('onion', 1 / 2, 'cup', 'casserole'), u('garlic-powder', 1, 'tsp', 'casserole'), u('black-pepper', 1 / 2, 'tsp', 'casserole')],
        },
        { text: 'Fold in all {0} Gouda and {1} cheddar. Spread evenly in the dish and sprinkle the remaining {2} cheddar over the top.', uses: [u('gouda', 3 / 2, 'cup', 'casserole (folded in)'), u('cheddar', 1 / 2, 'cup', 'casserole (folded in)'), u('cheddar', 1 / 2, 'cup', 'topping')] },
      ],
      cues: ['Evenly spread, cheese on top'],
      troubleshooting: ['Looks wet: the potatoes were not squeezed enough — it will need a few extra minutes in the oven.'],
    },
    {
      id: 'hb-bake',
      follows: 'hb-assemble',
      dish: 'hashbrown',
      title: `Bake the hash brown casserole at 350°F (oven ${A}, second rack)`,
      kind: 'oven',
      attention: 'periodic',
      // Source 45–55 min; nominal 55 allows for sharing oven A with the French toast.
      duration: { min: 45, nominal: 55, max: 65 },
      lead: 2,
      tail: 2,
      checkpoints: [{ id: 'onions', at: 42, dur: 1, label: 'Add the crispy onions', text: 'Scatter the crispy fried onions over the casserole for the last ~10 minutes.' }],
      deps: [{ id: 'hb-assemble' }, { id: 'oven-ft-350' }],
      oven: { tempF: 350, slots: 1, id: A },
      cookware: ['casseroleDish'],
      timing: 'jit',
      heat: `Oven ${A} 350°F`,
      equipment: ['Oven mitts'],
      heating: true,
      steps: [
        { text: 'Bake uncovered on the free rack of oven A (the French toast may be on the other rack).' },
        { text: 'About 10 minutes before the end, scatter {0} crispy fried onions over the top.', uses: [u('crispy-onions', 3 / 2, 'cup', 'topping (last 10 min)')] },
        { text: 'It is done when the center is heated through (steaming in the middle), the potatoes are tender and the cheese is bubbling at the edges. Allow extra time if needed.' },
      ],
      cues: ['Bubbling at the edges', 'Hot and steaming in the center', 'Potatoes tender'],
      troubleshooting: ['Onions darkening fast: tent loosely with foil.', 'Center still cool: 5–10 more minutes.'],
      confirm: 'The center is steaming hot and the potatoes are tender',
      timer: 'Casserole: add onions / check center',
      extendOptions: [5, 10],
    },
    {
      id: 'hb-rest',
      follows: 'hb-bake',
      dish: 'hashbrown',
      title: 'Rest and garnish the hash brown casserole',
      kind: 'rest',
      attention: 'passive',
      duration: { min: 5, nominal: 5, max: 10 },
      tail: 1,
      deps: [{ id: 'hb-bake' }],
      cookware: ['casseroleDish'],
      timing: 'jit',
      equipment: ['Dry trivet'],
      steps: [{ text: 'Rest on a dry trivet a few minutes, then scatter {0} chopped chives over the top.', uses: [u('chives', 1, 'tbsp', 'garnish')] }],
      cues: ['Set enough to scoop'],
      troubleshooting: [],
      final: true,
      serveCloseness: 4,
    },

    // ── Cinnamon honey butter ──
    {
      id: 'cb-soften',
      dish: 'cinnbutter',
      title: 'Set the cinnamon-butter butter out to soften',
      kind: 'rest',
      attention: 'passive',
      duration: { min: 45, nominal: 50, max: 60 },
      lead: 1,
      deps: [],
      timing: 'asap',
      equipment: ['Plate'],
      steps: [{ text: 'Set {0} unsalted butter (1 stick) on a plate at room temperature to soften. It should dent easily but not look greasy or melted.', uses: [prep('butter', 8, 'tbsp', 'cinnamon butter (softened)')] }],
      cues: ['Dents easily with a finger, not melted'],
      troubleshooting: ['Cold kitchen: give it longer rather than microwaving (it melts unevenly).'],
      timer: 'Butter softened?',
    },
    {
      id: 'cb-mix',
      dish: 'cinnbutter',
      title: 'Stir together the cinnamon honey butter',
      kind: 'prep',
      attention: 'active',
      // Stir-smooth method (approved): ~3 min stirring + 1 min into the dish. No whipping.
      duration: { min: 3, nominal: 4, max: 6 },
      deps: [{ id: 'cb-soften' }],
      timing: 'asap',
      equipment: ['Bowl', 'Fork or spatula'],
      steps: [
        { text: 'Put {0} fully softened butter in a bowl and mash it smooth with a fork or spatula.', uses: [u('butter', 8, 'tbsp', 'cinnamon butter (softened)')] },
        { text: 'Stir in {0} honey, {1} powdered sugar, {2} cinnamon and {3} salt until smooth and evenly colored (about 2–3 minutes; it does not need to be fluffy). Taste; add a few grains more salt if it tastes flat.', uses: [u('honey', 1 / 4, 'cup', 'cinnamon butter'), u('powdered-sugar', 1 / 4, 'cup', 'cinnamon butter'), u('cinnamon', 1, 'tsp', 'cinnamon butter'), u('fine-salt', 1 / 16, 'tsp', 'cinnamon butter (start)'), toTaste('fine-salt')] },
        { text: 'Spoon into a small serving dish. If it will wait more than an hour, cover and chill, then set it out ~20 minutes before serving.' },
      ],
      cues: ['Smooth, evenly golden, no streaks, spreadable'],
      troubleshooting: ['Butter too firm to stir smooth: let it sit 10 more minutes.', 'Greasy/separated: butter was too warm — chill 10 minutes and stir again.'],
      final: true,
      serveCloseness: 1,
    },

    // ── Fruit salad ──
    {
      id: 'fruit-cut',
      dish: 'fruit',
      title: 'Prepare the fruit and whisk the dressing; refrigerate both',
      kind: 'prep',
      attention: 'active',
      // Prepared fruit (fresh-cut pineapple, packaged arils): halve big chunks ~2, kiwi ~4, clementines ~6,
      // arils + combine ~1, limes + dressing ~3. Whole pineapple +10–12, whole pomegranate +8–10 (extend).
      duration: { min: 14, nominal: 17, max: 21 },
      deps: [{ id: 'k-mise' }],
      timing: 'asap',
      equipment: ['Large bowl', 'Small jar', 'Knife and board', 'Juicer'],
      steps: [
        { text: 'Rinse the kiwi and clementines under running water.' },
        {
          text: 'Halve any large chunks of {0} fresh-cut pineapple; peel and slice {1} kiwi into simple rounds; peel and separate {2} clementine segments; add {3} pomegranate arils. Toss together in a large bowl (no arranging), cover and refrigerate.',
          uses: [u('pineapple', 3, 'cup', 'fruit'), u('kiwi', 1, 'cup', 'fruit'), u('clementine', 2, 'cup', 'fruit'), u('pomegranate', 1 / 2, 'cup', 'fruit')],
        },
        { text: 'Juice limes for {0} lime juice. In a small jar whisk it with {1} honey and {2} poppy seeds. Refrigerate.', uses: [u('lime-juice', 3, 'tbsp', 'dressing'), u('honey', 3, 'tbsp', 'dressing'), u('poppy', 1, 'tbsp', 'dressing')] },
      ],
      cues: ['Fruit and dressing both in the fridge'],
      troubleshooting: ['Whole pineapple instead of fresh-cut: allow 10–12 extra minutes (extend the task).', 'Whole pomegranate instead of arils: allow 8–10 extra minutes.'],
      extendOptions: [5, 10],
    },
    {
      id: 'fruit-finish',
      dish: 'fruit',
      title: 'Dress and garnish the fruit salad',
      kind: 'prep',
      attention: 'active',
      duration: { min: 3, nominal: 3, max: 4 },
      deps: [{ id: 'fruit-cut' }],
      timing: 'jit',
      finishWithinOfDinner: 45,
      equipment: ['Serving bowl'],
      steps: [
        { text: 'Pour the dressing over the fruit and fold gently.' },
        { text: 'Scatter {0} mint leaves on top.', uses: [u('mint', 2, 'tbsp', 'garnish', { optional: true })] },
      ],
      cues: ['Glossy, evenly dressed'],
      troubleshooting: [],
      final: true,
      serveCloseness: 2,
    },

    // ── Punch ──
    {
      id: 'punch-base',
      dish: 'punch',
      title: 'Mix the punch juice base and refrigerate',
      kind: 'prep',
      attention: 'active',
      duration: { min: 2, nominal: 3, max: 4 },
      deps: [],
      timing: 'asap',
      equipment: ['Pitcher'],
      steps: [{ text: 'Pour {0} chilled pineapple juice and {1} chilled cranberry juice cocktail into the pitcher, stir, and refrigerate.', uses: [u('pineapple-juice', 3, 'cup', 'punch (chilled)'), u('cranberry-juice', 3, 'cup', 'punch (chilled)')] }],
      cues: ['Juice base in the fridge'],
      troubleshooting: [],
    },
    {
      id: 'punch-finish',
      dish: 'punch',
      title: 'Add the fizz and garnish to the punch',
      kind: 'prep',
      attention: 'active',
      duration: { min: 3, nominal: 3, max: 4 },
      deps: [{ id: 'punch-base' }],
      timing: 'jit',
      finishWithinOfDinner: 45,
      equipment: ['Pitcher', 'Knife'],
      steps: [
        { text: 'Slice {0} lime into thin rounds.', uses: [u('lime-slices', 1 / 2, 'each', 'garnish')] },
        { text: 'Gently stir in {0} cold ginger ale, then {1} cranberries and the lime slices.', uses: [u('ginger-ale', 4, 'cup', 'punch (chilled)'), u('cranberries', 1 / 2, 'cup', 'garnish')] },
        { text: 'Serve over ice in each glass rather than icing the pitcher.', uses: [opt('ice', 'in each glass')] },
        { text: 'Optional, only with plates marked oven-safe: once the French toast is out, turn oven A OFF and stack the plates inside with the door ajar to warm for 5–10 minutes. Not sure? Skip it.' },
      ],
      cues: ['Fizzy and cold'],
      troubleshooting: [],
      final: true,
      serveCloseness: 2,
    },

    // ── Bacon (oven B) ──
    ovenTask('oven-bacon-325', B, 325, `Preheat oven ${B} to 325°F (bacon)`, { min: 12, nominal: 15, max: 20 }, [], [
      { text: `Set racks in oven ${B} in the upper-middle and lower-middle positions and put the oven thermometer where you can see it.` },
      { text: `Set oven ${B} to 325°F. Confirm the thermometer, not the beep.` },
    ]),
    {
      id: 'bacon-coat',
      dish: 'bacon',
      title: oneRack ? 'Glaze the bacon; lay batch 1 on the rack' : 'Glaze the bacon and lay it on two racks',
      kind: 'prep',
      attention: 'active',
      // Audit: line + racks ~2, glaze ~2, lay 12–18 strips ~4, coat ~3, discard glaze + wash hands/tools ~2 = 13–14.
      // Ingredient gathering is in the morning setup block, not repeated here.
      duration: { min: 12, nominal: 14, max: 17 },
      deps: [],
      cookware: baconWare,
      timing: 'jit',
      equipment: ['Sheet pans', 'Wire racks', 'Foil or parchment', 'Bowl', 'Brush or spoon'],
      steps: [
        {
          text: oneRack
            ? 'Line baking sheet 1 with foil or parchment and set the wire rack in it. Line a large plate with parchment for batch 2.'
            : `Line both rimmed sheets with foil or parchment and set a wire rack in each. Check both sheets fit on separate racks of oven ${B}.`,
        },
        {
          text: 'Stir {0} brown sugar, {1} maple syrup, {2} water, {3} cracked black pepper, {4} cinnamon and {5} cayenne into an even paste.',
          uses: [u('brown-sugar', 3 / 4, 'cup', 'glaze'), u('maple', 6, 'tbsp', 'glaze'), u('water', 9 / 2, 'tbsp', 'glaze'), u('black-pepper', 3 / 2, 'tbsp', 'glaze (cracked)'), u('cinnamon', 3 / 2, 'tsp', 'glaze'), u('cayenne', 3 / 4, 'tsp', 'glaze')],
        },
        {
          text: oneRack
            ? 'Lay half of {0} bacon on the rack in one layer, not touching, and the other half on the plate. Spoon the glaze evenly over all the strips. Cover the plate and refrigerate it (batch 2).'
            : 'Lay {0} bacon on the racks in one layer, strips not touching. Spoon or brush the glaze evenly over the strips, splitting it evenly between the two trays.',
          uses: [u('bacon', 24, 'oz', 'candied bacon')],
          hint: 'Never stack or overlap strips to make them fit — they will not crisp. If they do not fit, they need another batch.',
        },
        { text: 'Throw away any glaze left in the bowl (it touched raw bacon). Wash your hands, the brush and the counter with hot soapy water before touching anything else.', hint: RAW },
      ],
      cues: ['Single layer, glaze spread evenly', 'Hands and tools washed'],
      troubleshooting: ['Glaze too thick to spread: stir in water 1/2 tsp at a time.'],
      critical: true,
    },
    {
      id: 'bacon-bake',
      follows: 'bacon-coat',
      dish: 'bacon',
      title: oneRack ? `Bake candied bacon batch 1 at 325°F (oven ${B})` : `Bake candied bacon at 325°F (oven ${B}, two trays)`,
      kind: 'oven',
      attention: 'periodic',
      duration: { min: 30, nominal: 35, max: 42 },
      lead: 2,
      tail: 2,
      checkpoints: [{ id: 'rotate', at: 15, dur: 2, label: oneRack ? 'Rotate the bacon tray' : 'Swap and rotate bacon trays', text: oneRack ? 'Turn the tray front to back.' : 'Swap the trays between racks and turn each front to back.' }],
      deps: [{ id: 'bacon-coat' }, { id: 'oven-bacon-325' }],
      oven: { tempF: 325, slots: baconSlots, id: B },
      cookware: baconWare,
      timing: 'jit',
      heat: `Oven ${B} 325°F`,
      equipment: ['Oven mitts'],
      heating: true,
      steps: [
        { text: oneRack ? 'Put the tray on the middle rack.' : 'Put one tray on each rack.' },
        { text: 'After about 15 minutes, rotate the tray(s) so they brown evenly.' },
        { text: 'At 30 minutes, inspect. If not yet deep mahogany and firm, continue in 3–5 minute increments, watching the glaze. Pull individual strips early if they are done first.' },
      ],
      cues: ['Deep mahogany, glaze bubbling but not black', 'Fat rendered; strips firm at the ends'],
      troubleshooting: ['Glaze darkening fast: pull those strips now; the rest continue.', 'Pale at 35 min: oven may run cool — check the thermometer.'],
      timer: 'Bacon: inspect',
      extendOptions: [3, 5],
    },
    {
      id: 'bacon-cool',
      follows: 'bacon-bake',
      dish: 'bacon',
      title: oneRack ? 'Cool bacon batch 1 on the rack' : 'Cool the bacon on the racks',
      kind: 'rest',
      attention: 'passive',
      duration: { min: 15, nominal: 15, max: 20 },
      deps: [{ id: 'bacon-bake' }],
      cookware: baconWare,
      timing: 'jit',
      equipment: ['Heatproof surface'],
      steps: [{ text: 'Leave the bacon on the rack(s) about 15 minutes so the glaze sets. Do not cover tightly.' }],
      cues: ['Glaze set and crisp'],
      troubleshooting: [],
      timer: 'Bacon glaze set',
    },
    ...(oneRack
      ? ([
          {
            id: 'bacon-swap',
            dish: 'bacon',
            title: 'Move batch 1 off the rack; lay batch 2',
            kind: 'prep',
            attention: 'active',
            duration: { min: 3, nominal: 4, max: 5 },
            deps: [{ id: 'bacon-cool' }],
            cookware: baconWare,
            timing: 'jit',
            equipment: ['Platter', 'Tongs'],
            steps: [{ text: 'Move batch 1 to a platter, uncovered. Lay the chilled glazed batch 2 on the same rack in one layer. Wash your hands after the raw bacon.', hint: RAW }],
            cues: ['Batch 2 in one layer on the rack'],
            troubleshooting: [],
          },
          {
            id: 'bacon-bake-2',
            follows: 'bacon-swap',
            dish: 'bacon',
            title: `Bake candied bacon batch 2 at 325°F (oven ${B})`,
            kind: 'oven',
            attention: 'periodic',
            duration: { min: 30, nominal: 35, max: 42 },
            lead: 2,
            tail: 2,
            checkpoints: [{ id: 'rotate', at: 15, dur: 2, label: 'Rotate the bacon tray', text: 'Turn the tray front to back.' }],
            deps: [{ id: 'bacon-swap' }, { id: 'oven-bacon-325' }],
            oven: { tempF: 325, slots: 1, id: B },
            cookware: baconWare,
            timing: 'jit',
            heat: `Oven ${B} 325°F`,
            equipment: ['Oven mitts'],
            heating: true,
            steps: [{ text: 'Bake as batch 1: rotate after ~15 minutes, inspect at 30, then extend in 3–5 minute steps.' }],
            cues: ['Deep mahogany, glaze bubbling but not black'],
            troubleshooting: ['Glaze darkening fast: pull those strips now.'],
            timer: 'Bacon batch 2: inspect',
            extendOptions: [3, 5],
          },
          {
            id: 'bacon-cool-2',
            follows: 'bacon-bake-2',
            dish: 'bacon',
            title: 'Cool bacon batch 2 on the rack',
            kind: 'rest',
            attention: 'passive',
            duration: { min: 15, nominal: 15, max: 20 },
            deps: [{ id: 'bacon-bake-2' }],
            cookware: baconWare,
            timing: 'jit',
            equipment: ['Heatproof surface'],
            steps: [{ text: 'Leave it on the rack about 15 minutes so the glaze sets. Do not cover tightly.' }],
            cues: ['Glaze set'],
            troubleshooting: [],
          },
        ] as TaskDef[])
      : []),
    {
      id: 'bacon-plate',
      dish: 'bacon',
      title: 'Plate the bacon; wash and reline a sheet for biscuits',
      kind: 'prep',
      attention: 'active',
      // Audit: blot + plate ~2, wash the raw-bacon sheet ~3, dry + parchment ~1. The second pan and racks just soak.
      duration: { min: 5, nominal: 6, max: 8 },
      deps: [{ id: lastBaconCool }],
      cookware: ['sheet1'],
      timing: 'jit',
      equipment: ['Platter', 'Paper towels', 'Sink', 'Parchment'],
      steps: [
        { text: 'Blot any grease and move the bacon to a platter, uncovered.' },
        { text: 'Wash baking sheet 1 in hot soapy water (it held raw bacon), dry it and line it with fresh parchment for the biscuits. Soak the other pan and the racks.' },
      ],
      cues: ['Bacon plated', 'Clean, relined sheet ready'],
      troubleshooting: [],
      final: true,
      serveCloseness: 1,
    },

    // ── Biscuits (frozen, oven B at 375) ──
    ovenTask(
      'oven-biscuit-375',
      B,
      375,
      two ? `Raise oven ${B} to 375°F (biscuits)` : `Raise oven ${B} to 375°F after the French toast and casserole (biscuits)`,
      { min: 5, nominal: 8, max: 12 },
      two ? [{ id: 'bacon-bake', soft: true }, ...(oneRack ? [{ id: 'bacon-bake-2', soft: true }] : []), { id: 'oven-bacon-325', soft: true }] : [{ id: 'ft-bake' }, { id: 'hb-bake' }, { id: 'oven-ft-350' }],
      [{ text: `With the ${two ? 'bacon' : 'French toast and casserole'} out of oven ${B}, set it to 375°F and keep the door closed. Confirm on the thermometer.` }],
    ),
    {
      id: 'bis-bake',
      dish: 'biscuits',
      title: `Bake the frozen biscuits at 375°F (oven ${B})`,
      kind: 'oven',
      attention: 'passive',
      // Package: 375°F for 23–28 minutes from frozen.
      duration: { min: 23, nominal: 26, max: 28 },
      lead: 2,
      tail: 2,
      deps: [{ id: 'oven-biscuit-375' }, { id: 'bacon-plate', soft: true }],
      oven: { tempF: 375, slots: 1, id: B },
      cookware: [['sheet1', 'sheet2']],
      timing: 'jit',
      heat: `Oven ${B} 375°F`,
      equipment: ['Relined baking sheet', 'Oven mitts'],
      heating: true,
      steps: [
        { text: 'Put {0} frozen biscuits straight from the freezer onto the lined sheet, spaced as the package says. If all 12 do not fit with that spacing, use a second sheet on the other rack.', uses: [u('grands', 12, 'each', 'biscuits (frozen)')] },
        { text: 'Bake 23–28 minutes (package time at 375°F), until deep golden brown.' },
      ],
      cues: ['Deep golden brown tops and bottoms', 'Sides look baked, not doughy'],
      troubleshooting: ['Pale at 26 min: 2 more minutes.', 'Bottoms browning fast: move the sheet up a rack.'],
      timer: 'Biscuits: check',
      extendOptions: [2, 3],
    },
    {
      id: 'bis-finish',
      follows: 'bis-bake',
      dish: 'biscuits',
      title: 'Brush the biscuits with salted butter',
      kind: 'prep',
      attention: 'active',
      duration: { min: 2, nominal: 3, max: 4 },
      deps: [{ id: 'bis-bake' }],
      cookware: ['microwave'],
      timing: 'jit',
      finishWithinOfDinner: 30,
      equipment: ['Microwave', 'Small bowl', 'Pastry brush'],
      steps: [{ text: 'Melt {0} butter in the microwave (20–30 seconds, covered) and stir in {1} salt. Brush over the biscuits right out of the oven.', uses: [u('butter', 2, 'tbsp', 'finishing brush (melted)'), u('fine-salt', 1, 'pinch', 'finishing butter')] }],
      cues: ['Glossy tops'],
      troubleshooting: [],
      final: true,
      serveCloseness: 4,
    },

    // ── French toast morning (oven A at 350) ──
    ovenTask(
      'oven-ft-350',
      A,
      350,
      two ? `Preheat oven ${A} to 350°F (French toast)` : `Change oven ${A} to 350°F after the bacon (French toast)`,
      two ? { min: 12, nominal: 15, max: 20 } : { min: 5, nominal: 8, max: 12 },
      two ? [] : [{ id: 'bacon-bake', soft: true }, ...(oneRack ? [{ id: 'bacon-bake-2', soft: true }] : []), { id: 'oven-bacon-325', soft: true }],
      [{ text: two ? `Set oven ${A} to 350°F with a rack in the center. Confirm on the thermometer.` : `With the bacon out, set oven ${A} to 350°F and confirm on the thermometer.` }],
    ),
    {
      id: 'ft-topping',
      dish: 'frenchtoast',
      title: 'Make the crumble topping',
      kind: 'prep',
      attention: 'active',
      duration: { min: 7, nominal: 9, max: 11 },
      deps: [],
      timing: 'asap',
      equipment: ['Bowl', 'Fork or pastry cutter'],
      steps: [
        { text: 'In a bowl mix {0} flour, {1} brown sugar, {2} cinnamon and {3} salt.', uses: [u('flour', 1 / 2, 'cup', 'topping'), u('brown-sugar', 1 / 2, 'cup', 'topping'), u('cinnamon', 1, 'tsp', 'topping'), u('fine-salt', 1 / 4, 'tsp', 'topping')] },
        { text: 'Cut {0} cold butter into small cubes and work it in with a fork or your fingertips until it looks like coarse crumbs.', uses: [u('butter', 8, 'tbsp', 'topping (cold)')] },
        { text: 'Stir in {0} chopped pecans. Cover and keep cold until it goes on.', uses: [u('pecans', 1 / 2, 'cup', 'topping')] },
      ],
      cues: ['Coarse, pea-size crumbs'],
      troubleshooting: ['Butter melting into paste: chill the bowl 10 minutes.'],
    },
    {
      id: 'ft-temper',
      dish: 'frenchtoast',
      title: 'Take the French toast out of the fridge; check the glass dish',
      kind: 'rest',
      attention: 'passive',
      duration: { min: 20, nominal: 25, max: 30 },
      lead: 2,
      deps: [{ id: 'ft-night' }],
      cookware: ['glassDish'],
      timing: 'jit',
      equipment: ['Dry towel or wooden board'],
      steps: [
        { text: 'Take the covered dish out of the fridge and set it on a dry towel or wooden board — never on a wet or cold surface.' },
        { text: 'Check your dish maker’s guidance for going from fridge to oven. If unsure, let it stand here while the oven heats (this is planned at about 25 minutes).', hint: GLASS },
      ],
      cues: ['Dish not fridge-cold to the touch', 'Maker’s guidance checked'],
      troubleshooting: ['Maker says not oven-safe from cold: let it stand the full time; never put cold glass into the hot oven.'],
      confirm: 'I checked the glass dish guidance (or tempered it as described)',
    },
    {
      id: 'ft-bake',
      follows: 'ft-temper',
      dish: 'frenchtoast',
      title: `Bake the French toast at 350°F (oven ${A})`,
      kind: 'oven',
      attention: 'periodic',
      duration: { min: 45, nominal: 60, max: 70 },
      lead: 2,
      tail: 3,
      checkpoints: [{ id: 'color', at: 30, dur: 1, label: 'Check the topping color', text: 'If the topping is already dark, tent the dish loosely with foil.' }],
      deps: [{ id: 'ft-temper' }, { id: 'ft-topping' }, { id: 'oven-ft-350' }, { id: 'ft-night', lag: 240 }],
      oven: { tempF: 350, slots: 1, id: A },
      cookware: ['glassDish'],
      timing: 'jit',
      heat: `Oven ${A} 350°F`,
      equipment: ['Oven mitts', 'Foil', 'Instant-read thermometer'],
      heating: true,
      steps: [
        { text: 'Remove the wrap, scatter the crumble topping evenly, and bake uncovered on the center rack.' },
        { text: 'At about 30 minutes check the color; tent loosely with foil if the topping is darkening.' },
        { text: 'From 45 minutes, check the center: it must reach 160°F with no wet, uncooked custard. Otherwise continue 5–10 minutes and check again.', hint: THERMO },
      ],
      cues: ['Center 160°F', 'No liquid custard when a knife goes in near the middle', 'Puffed and golden'],
      troubleshooting: ['Topping dark, center not set: tent with foil and continue 5–10 min.', 'Still wet at 60 min: keep going in 5-minute steps — never serve it under 160°F.'],
      safety: { tempF: 160, what: 'the French toast center' },
      enforceMin: true,
      timer: 'French toast: check center (160°F)',
      extendOptions: [5, 10],
      critical: true,
    },
    {
      id: 'ft-rest',
      follows: 'ft-bake',
      dish: 'frenchtoast',
      title: 'Rest the French toast 10 minutes',
      kind: 'rest',
      attention: 'passive',
      duration: { min: 10, nominal: 10, max: 15 },
      deps: [{ id: 'ft-bake' }],
      cookware: ['glassDish'],
      timing: 'jit',
      equipment: ['Dry trivet or towel'],
      steps: [
        { text: 'Rest on a dry trivet or towel about 10 minutes before cutting so the custard sets.' },
        { text: 'Serve with the cinnamon honey butter; maple syrup is optional, from what is left after the bacon and lattes.', uses: [opt('maple', 'table syrup, only from what is left')] },
      ],
      cues: ['Sliceable squares'],
      troubleshooting: [],
      final: true,
      serveCloseness: 3,
    },

    // ── Sausage gravy ──
    {
      id: 'gravy-brown',
      dish: 'gravy',
      title: 'Brown and crumble the sausage',
      kind: 'stove',
      attention: 'active',
      duration: { min: 8, nominal: 10, max: 12 },
      deps: [],
      burners: 1,
      cookware: [['nonstickSaute', 'lidSkillet']],
      timing: 'jit',
      heat: 'Medium',
      equipment: ['Deep nonstick sauté pan', 'Spatula', 'Paper towels', 'Instant-read thermometer'],
      heating: true,
      steps: [
        { text: 'Heat the pan over medium. Add {0} sausage and break it into small crumbles as it browns, 8–12 minutes.', uses: [u('sausage', 1, 'lb', 'gravy')] },
        { text: 'Check the largest crumbles: 160°F and no pink.', hint: THERMO },
        { text: 'If fat is pooling, blot some with a paper towel — keep a thin layer for flavor. Wash your hands after the raw pork.', hint: RAW },
      ],
      cues: ['Browned crumbles, 160°F, no pink'],
      troubleshooting: ['Sticking: lower the heat slightly and scrape.'],
      safety: { tempF: 160, what: 'the sausage (largest crumbles)' },
      critical: true,
    },
    {
      id: 'gravy-roux',
      follows: 'gravy-brown',
      dish: 'gravy',
      title: 'Make the roux and add the half-and-half',
      kind: 'stove',
      attention: 'active',
      duration: { min: 3, nominal: 4, max: 5 },
      deps: [{ id: 'gravy-brown' }],
      burners: 1,
      cookware: [['nonstickSaute', 'lidSkillet']],
      timing: 'jit',
      heat: 'Medium',
      equipment: ['Spatula'],
      heating: true,
      steps: [
        { text: 'Add {0} butter. When it melts, sprinkle {1} + {2} flour over the meat and stir 1–2 minutes until no dry flour remains.', uses: [u('butter', 1, 'tbsp', 'roux'), u('flour', 2, 'tbsp', 'roux', { alt: '18 g with the 1 tsp' }), u('flour', 1, 'tsp', 'roux')] },
        { text: 'Gradually stir in {0} half-and-half — a splash at a time at first — so no lumps form.', uses: [u('half-and-half', 5 / 2, 'cup', 'gravy')] },
      ],
      cues: ['Smooth, no flour lumps'],
      troubleshooting: ['Lumps: stir hard against the pan side; they melt as it simmers.'],
    },
    {
      id: 'gravy-simmer',
      follows: 'gravy-roux',
      dish: 'gravy',
      title: 'Simmer and season the gravy',
      kind: 'stove',
      attention: 'periodic',
      duration: { min: 8, nominal: 12, max: 15 },
      lead: 1,
      tail: 2,
      checkpoints: [
        { id: 'stir1', at: 3, dur: 1, label: 'Stir the gravy', text: 'Stir, scraping the bottom and corners.' },
        { id: 'stir2', at: 6, dur: 1, label: 'Stir the gravy', text: 'Stir again; it should be thickening.' },
      ],
      deps: [{ id: 'gravy-roux' }],
      burners: 1,
      cookware: [['nonstickSaute', 'lidSkillet']],
      timing: 'jit',
      heat: 'Medium-low, gentle simmer',
      equipment: ['Spatula', 'Tasting spoon'],
      heating: true,
      steps: [
        { text: 'Lower to medium-low and simmer gently, stirring often, 8–15 minutes until it thickens and coats a spoon. Never boil hard.' },
        { text: 'Stir in {0} dried thyme, {1} crushed dried rosemary, {2} red pepper flakes and {3} black pepper.', uses: [u('thyme-dried', 1 / 8, 'tsp', 'gravy'), u('rosemary-dried', 1 / 8, 'tsp', 'gravy'), u('red-pepper-flakes', 1 / 8, 'tsp', 'gravy'), u('black-pepper', 1 / 2, 'tsp', 'gravy (starting amount)')] },
        {
          text: 'Taste. Add up to {0} salt only if it needs it, and more pepper to taste. Too thick: stir in up to {1} more half-and-half, 1 tbsp at a time. Too thin: simmer a few minutes longer.',
          uses: [u('fine-salt', 1 / 4, 'tsp', 'gravy, only after tasting', { upTo: true }), u('half-and-half', 1 / 2, 'cup', 'consistency reserve', { upTo: true }), toTaste('black-pepper')],
        },
      ],
      cues: ['Coats a spoon; a finger line stays clear', 'Seasoned to taste'],
      troubleshooting: ['Skin forming or catching: lower the heat and stir more often.'],
    },
    {
      id: 'gravy-hold',
      follows: 'gravy-simmer',
      dish: 'gravy',
      title: 'Hold the gravy hot (≥140°F) on low',
      kind: 'stove',
      attention: 'periodic',
      duration: { min: 15, nominal: 25, max: 45 },
      tail: 1,
      checkpoints: [
        { id: 'stir', at: 6, dur: 1, label: 'Stir the held gravy', text: 'Stir gently; add a splash of the reserve half-and-half if it is getting thick.' },
        { id: 'stir2', at: 13, dur: 1, label: 'Stir the held gravy', text: 'Stir again, scraping the bottom. Lowest heat.' },
      ],
      deps: [{ id: 'gravy-simmer' }],
      burners: 1,
      cookware: [['nonstickSaute', 'lidSkillet']],
      timing: 'jit',
      heat: 'Lowest setting',
      equipment: ['Instant-read thermometer', 'Ladle'],
      heating: true,
      steps: [
        { text: 'Keep the pan on the lowest heat and stir every few minutes so it does not catch.' },
        { text: 'Right before serving, measure it: 140°F or hotter counts as held hot. If it has dropped below 140°F, reheat it to 165°F before serving. Spoon over biscuits at the table.', hint: THERMO },
      ],
      cues: ['Measured ≥140°F at serving'],
      troubleshooting: ['Too thick after holding: stir in reserve half-and-half 1 tbsp at a time.'],
      confirm: 'I measured the gravy at 140°F or hotter right before serving',
      final: true,
      // Anchored late (spec: finish ~10:40–10:50 with a measured hold).
      serveCloseness: 7,
      extendOptions: [5, 10],
    },

    // ── Scrambled eggs (last) ──
    {
      id: 'egg-prep',
      dish: 'eggs',
      title: 'Mince chives; crack and whisk the eggs (refrigerate)',
      kind: 'prep',
      attention: 'active',
      duration: { min: 4, nominal: 5, max: 6 },
      deps: [],
      // Whisked eggs keep in the fridge for a while, but not all morning: within ~90 min of brunch.
      timing: 'asap',
      finishWithinOfDinner: 90,
      equipment: ['2 bowls', 'Whisk', 'Knife and board'],
      steps: [
        { text: 'Rinse, dry and finely mince {0} chives.', uses: [prep('chives', 2, 'tbsp', 'garnish')] },
        { text: 'Crack {0} eggs into two bowls, 6 per bowl. Add {1} whole milk (2 tsp per bowl) and whisk until no streaks of white remain.', uses: [u('eggs', 12, 'each', 'scramble'), u('milk', 4, 'tsp', 'scramble', { alt: '20 ml' })] },
        { text: 'Cover and refrigerate until the skillet is ready. Wash your hands after the raw eggs.', hint: RAW },
      ],
      cues: ['Two bowls of whisked eggs in the fridge, chives minced'],
      troubleshooting: [],
    },
    ...([1, 2] as const).map(
      (n): TaskDef => ({
        id: `egg-batch-${n}`,
        ...(n === 2 ? { follows: 'egg-batch-1' } : {}),
        dish: 'eggs',
        title: `Scramble eggs, batch ${n} of 2`,
        kind: 'stove',
        attention: 'active',
        duration: n === 1 ? { min: 4, nominal: 5, max: 6 } : { min: 5, nominal: 7, max: 9 },
        // Eggs go last even when the morning slips: they start only after everything else that is baked,
        // simmered or plated is finished (rests and the gravy hold may overlap). Never more than ~12 min early.
        deps:
          n === 1
            ? [{ id: 'egg-prep' }, ...EGGS_AFTER.map((id) => ({ id, soft: true }))]
            : [{ id: 'egg-batch-1' }],
        ...(n === 1 ? { finishWithinOfDinner: 12 } : {}),
        burners: 1,
        cookware: ['lightSkillet'],
        timing: 'jit',
        heat: 'Medium, then medium-low',
        equipment: ['Light nonstick skillet', 'Silicone spatula', 'Warm serving dish'],
        heating: true,
        steps: [
          { text: `${n === 2 ? 'Wipe the skillet if needed. ' : ''}Warm the skillet over medium and melt {0} butter. Pour in one bowl of eggs.`, uses: [u('butter', 1, 'tbsp', 'scramble pan')] },
          { text: 'Gently push the eggs from the edges toward the center to form soft curds. Lower to medium-low and keep folding slowly. Do not let them brown.' },
          {
            text: 'Stop when the curds are set and moist with no liquid egg left. Season with {0} salt, {1} pepper and {2} chives, and move to the warm serving dish.',
            uses: [u('fine-salt', 1 / 4, 'tsp', 'scramble'), u('black-pepper', 1 / 8, 'tsp', 'scramble'), u('chives', 1, 'tbsp', 'garnish'), ...(n === 2 ? [toTaste('fine-salt', 'adjust at the end')] : [])],
          },
        ],
        cues: ['Set, moist curds', 'No runny liquid egg'],
        troubleshooting: ['Cooking too fast: lift the pan off the heat for a few seconds while you keep folding.', 'Watery: overcooked — serve now; do not keep cooking.'],
        ...(n === 2 ? { final: true, serveCloseness: 10 } : {}),
      }),
    ),
  ];
  const helperTasks = v.helper === 'more' ? INDRA_MORE : v.helper === 'late' ? INDRA_LATE : [];
  for (const t of tasks)
    if (helperTasks.includes(t.id)) {
      t.owner = 'helper';
      t.title = `${t.title} — Indra`;
    }
  return tasks;
}

/**
 * Eggs start only after every other dish has reached its final stage (soft: ignored if skipped): the French
 * toast, casserole and biscuits are out of the oven, the gravy is simmered and the bacon is plated (the
 * frozen biscuits bake 23–28 min, so finishing them first keeps the eggs truly last).
 */
export const EGGS_AFTER = ['ft-bake', 'hb-bake', 'gravy-simmer', 'bacon-plate', 'bis-bake'];
/** The whole casserole, owned by Indra when she is there in time (prep, assembly, oven handling, garnish). */
export const INDRA_CASSEROLE = ['hb-prep', 'hb-assemble', 'hb-bake', 'hb-rest'];
/** Indra, final 90 minutes: the casserole, buffet setup, plating the bacon, finishing fruit and punch, and the eggs. */
export const INDRA_LATE = [...INDRA_CASSEROLE, 'k-serve', 'bacon-plate', 'fruit-finish', 'punch-finish', 'egg-prep', 'egg-batch-1', 'egg-batch-2'];
/** Indra from 8:30: the late tasks plus fruit prep and the punch base. */
export const INDRA_MORE = [...INDRA_LATE, 'fruit-cut', 'punch-base'];

/** On-demand drinks: never planned on the meal's critical path. Quantities are PER DRINK. */
export const XMAS_ON_DEMAND: TaskDef[] = [
  {
    id: 'latte',
    dish: 'lattes',
    title: 'Make one maple-cinnamon latte',
    kind: 'prep',
    attention: 'active',
    duration: { min: 4, nominal: 5, max: 6 },
    deps: [],
    cookware: [],
    timing: 'asap',
    equipment: ['Nespresso', 'Milk frother', 'Mug'],
    steps: [
      { text: 'Brew {0} espresso shots (about 80 ml: two standard 40 ml espresso capsules or one compatible double-espresso capsule). Larger coffee capsules are not espresso shots.', uses: [u('espresso', 2, 'each', 'per latte (~80 ml)')] },
      { text: 'Stir {0} maple syrup into the hot espresso.', uses: [u('maple', 4, 'tsp', 'per latte')] },
      { text: 'Froth {0} cold whole milk with the frother (respect its max line; froth in two runs if needed). Put the milk back in the fridge right away.', uses: [u('milk', 2 / 3, 'cup', 'per latte', { alt: '158 ml' })] },
      { text: 'Pour the frothed milk over the espresso. If requested, top with whipped cream and {1} cinnamon.', uses: [opt('whipped-cream', 'topping if requested'), u('cinnamon', 1, 'pinch', 'garnish if requested', { optional: true })] },
    ],
    cues: ['Hot, foamy, sweetened'],
    troubleshooting: ['Single shot or decaf requested: use half the espresso/maple, or make a milkier version — say which.', 'Frother overflowing: froth less milk per run.'],
  },
];

XMAS_ON_DEMAND.push({
  id: 'coffee',
  dish: 'coffee',
  title: 'Make one plain coffee',
  kind: 'prep',
  attention: 'active',
  duration: { min: 2, nominal: 3, max: 3 },
  deps: [],
  timing: 'asap',
  equipment: ['Nespresso', 'Mug'],
  steps: [{ text: 'Brew {0} coffee capsule (regular or decaf, as asked). Offer milk from the fridge and put it straight back.', uses: [u('coffee-capsule', 1, 'each', 'per cup')] }],
  cues: [],
  troubleshooting: [],
});

/** The variant this kitchen setup calls for. */
export function christmasVariant(cookware: Record<string, boolean>, ovens?: Record<string, boolean>): XmasVariant {
  const avail = ['A', 'B'].filter((o) => ovens?.[o] !== false);
  const rackIds = ['wireRack1', 'wireRack2'].filter((r) => cookware[r] !== false);
  return { ovens: avail.length ? avail : ['A'], racks: rackIds.length, rackIds, helper: cookware.indraMore === true ? 'more' : cookware.indraLate === true ? 'late' : 'none' };
}

/** Every task id any variant can produce (for validating stored events). */
export function allChristmasTaskIds(): Set<string> {
  const ids = new Set<string>();
  for (const ovens of [['A', 'B'], ['A'], ['B']])
    for (const racks of [0, 1, 2]) for (const t of christmasTasks({ ovens, racks, helper: 'more' })) ids.add(t.id);
  for (const t of XMAS_ON_DEMAND) ids.add(t.id);
  return ids;
}
