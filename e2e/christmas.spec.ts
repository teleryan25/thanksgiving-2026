import { expect, test } from '@playwright/test';
import { doneCount, enterSim, expectNoHorizontalOverflow, trackErrors } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('Christmas Brunch is the default event; all tabs render, no turkey copy', async ({ page }) => {
  const errs = trackErrors(page);
  await expect(page.getByTestId('event-chip')).toContainText('Christmas Brunch');
  await expect(page.locator('.app-name')).toContainText('Holiday Command Center');
  await expect(page.getByTestId('projected')).toContainText('Brunch');
  await expect(page.getByTestId('now-card')).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('tab-timeline').click();
  await expect(page.getByTestId('plan-stats')).toContainText('Hands-on planned');
  await expect(page.getByTestId('oven-chart')).toContainText('Oven A — upper rack');
  await expect(page.getByTestId('oven-chart')).toContainText('Oven B — lower rack');
  await expect(page.getByTestId('task-list')).toContainText('Bake the French toast at 350°F (oven A)');
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('tab-recipes').click();
  for (const id of ['frenchtoast', 'biscuits', 'gravy', 'eggs', 'hashbrown', 'bacon', 'cinnbutter', 'fruit', 'punch', 'lattes']) await expect(page.getByTestId(`recipe-${id}`)).toBeVisible();
  await expect(page.getByTestId('recipe-potatoes')).toHaveCount(0);
  await page.getByTestId('recipe-biscuits').locator('button').first().click();
  const src = page.getByTestId('recipe-biscuits').getByTestId('source-biscuits');
  await expect(src).toContainText('Pillsbury');
  await expect(src).toContainText('store-bought product');
  await expect(src.locator('a')).toHaveAttribute('href', 'https://www.pillsbury.com/products/biscuits/grands-frozen-biscuits/buttermilk');
  await expect(page.getByTestId('recipe-biscuits')).toContainText('375°F');
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('tab-shopping').click();
  await expect(page.getByTestId('shop-butter')).toContainText('30 tbsp + 1 tsp');
  await expect(page.getByTestId('sourcing-grands')).toContainText('Check locally');
  await expect(page.getByTestId('shop-hash-browns')).toContainText('32 oz');
  await expect(page.getByTestId('shop-russets')).toHaveCount(0);
  await expect(page.getByTestId('shop-milk')).toContainText('up to 4 cups for 6 lattes');
  await expect(page.getByTestId('supplies')).toContainText('wire racks');
  await expect(page.getByTestId('shop-audit')).toContainText('47/47');
  await expectNoHorizontalOverflow(page);
  const body = (await page.locator('main').innerText()).toLowerCase();
  expect(body).not.toContain('turkey');
  expect(errs).toEqual([]);
});

test('events are isolated: shopping checks and resets never cross events', async ({ page }) => {
  await page.getByTestId('tab-shopping').click();
  await page.getByTestId('shop-butter').locator('input').check();
  await page.getByTestId('event-chip').click();
  await page.getByTestId('event-thanksgiving-2026').click();
  await expect(page.getByTestId('event-chip')).toContainText('Thanksgiving');
  await expect(page.getByTestId('shop-butter')).toContainText('30 tbsp + 2 1/2 tsp');
  await expect(page.getByTestId('shop-butter').locator('input')).not.toBeChecked();
  await page.getByTestId('shop-eggs').locator('input').check();
  await page.getByTestId('event-chip').click();
  await page.getByTestId('event-christmas-2026').click();
  await expect(page.getByTestId('shop-butter').locator('input')).toBeChecked();
  // Reset everything for Christmas only.
  await page.getByTestId('btn-settings').click();
  await expect(page.getByTestId('btn-reset-all')).toContainText('Christmas');
  await page.getByTestId('btn-reset-all').click();
  await expect(page.getByTestId('confirm-reset')).toContainText('Christmas Brunch 2026');
  await page.getByTestId('btn-confirm-reset').click();
  await page.getByRole('button', { name: 'Close' }).first().click();
  await expect(page.getByTestId('shop-butter').locator('input')).not.toBeChecked();
  await page.getByTestId('event-chip').click();
  await page.getByTestId('event-thanksgiving-2026').click();
  await expect(page.getByTestId('shop-eggs').locator('input')).toBeChecked();
  await page.reload();
  await expect(page.getByTestId('event-chip')).toContainText('Thanksgiving');
});

test('simulation: night prep, record it, start a task, persist, separate from live', async ({ page }) => {
  const errs = trackErrors(page);
  await enterSim(page);
  await expect(page.getByTestId('night-prep')).toHaveCount(2);
  await expect(page.getByTestId('night-prep').first()).toContainText('not recorded as done');
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('btn-night-done-earlier').first().click();
    await page.getByTestId('input-night-time').fill('21:00');
    const record = page.getByTestId('btn-night-record');
    await expect(record).toBeDisabled();
    await page.getByTestId('chk-night-fridge').check();
    await expect(record).toBeEnabled();
    await record.click();
    await expect(page.getByTestId('night-sheet')).toHaveCount(0);
    await expect(page.getByTestId('night-prep')).toHaveCount(1 - i);
  }
  await expect(page.getByTestId('night-prep')).toHaveCount(0);
  await expect.poll(() => doneCount(page)).toBe(2);
  await page.getByTestId('now-card').getByTestId('btn-start').click();
  await expect(page.getByTestId('now-card')).toContainText(/In progress|Do this now/);
  await page.getByTestId('sim-adv-30').click();
  await page.reload();
  await expect(page.getByTestId('sim-banner')).toContainText('8:00');
  await expect.poll(() => doneCount(page)).toBeGreaterThanOrEqual(2);
  await page.getByTestId('sim-exit').click();
  await expect(page.getByTestId('sim-banner')).toHaveCount(0);
  await expect.poll(() => doneCount(page)).toBe(0);
  expect(errs).toEqual([]);
});

test('pace setting, Indra, drinks on demand and the fixed start', async ({ page }) => {
  await page.getByTestId('btn-settings').click();
  await expect(page.getByTestId('start-advice')).toContainText('Earliest start 7:30 AM (fixed)');
  await expect(page.getByTestId('indra-late')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('indra-none').click();
  await expect(page.getByTestId('indra-none')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('indra-more').click();
  await expect(page.getByTestId('indra-more')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('start-advice')).toContainText('11:00 AM (on time)', { timeout: 30_000 });
  await page.getByTestId('indra-late').click();
  await expect(page.getByTestId('indra-late')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('indra-none').click();
  await expect(page.getByTestId('pace-1.25')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('pace-stats')).toContainText('at recipe pace');
  await page.getByTestId('pace-1').click();
  await expect(page.getByTestId('pace-1')).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Close' }).first().click();
  await page.reload();
  await page.getByTestId('btn-settings').click();
  await expect(page.getByTestId('pace-1')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('pace-1.25').click();
  await page.getByRole('button', { name: 'Close' }).first().click();
  await page.getByTestId('drink-log-latte').click();
  await expect(page.getByTestId('drinks')).toContainText('1 made of up to 6');
  await page.getByTestId('drink-recipe-latte').click();
  await expect(page.getByTestId('drink-sheet')).toContainText('Stir 4 tsp maple syrup into the hot espresso');
});

test('Christmas diagnostics and printable cookbook', async ({ page, browserName }, info) => {
  await page.getByTestId('btn-settings').click();
  await page.getByTestId('btn-diag').click();
  const rep = page.getByTestId('diag-report');
  await expect(rep).toBeVisible({ timeout: 60_000 });
  await expect(rep).toContainText('14 passed, 0 failed');
  await page.getByRole('button', { name: 'Close' }).first().click();
  await page.emulateMedia({ media: 'print' });
  const book = page.getByTestId('print-cookbook');
  await expect(book).toContainText('Christmas Brunch Emergency Cookbook');
  await expect(book).toContainText('assemble the overnight French toast', { timeout: 30_000 });
  await expect(book).toContainText('Pillsbury Grands! Buttermilk Biscuits');
  if (browserName === 'chromium' && info.project.name === 'desktop') {
    const pdf = await page.pdf({ format: 'Letter' });
    expect(pdf.byteLength).toBeGreaterThan(20_000);
  }
});
