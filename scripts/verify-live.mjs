// Verifies the deployed GitHub Pages app in headless Chromium (390×844): both events load, the service
// worker controls the page, the offline cache is verified, in-app diagnostics pass for both events,
// and an offline reload works. Usage: node scripts/verify-live.mjs [url]
import { chromium } from '@playwright/test';
const URL = process.argv[2] ?? 'https://teleryan25.github.io/thanksgiving-2026/';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Chicago' });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const res = await page.goto(URL);
console.log('HTTP status:', res?.status());
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.getByTestId('now-card').waitFor({ timeout: 60000 });
console.log('title:', await page.title());
console.log('event:', (await page.getByTestId('event-chip').innerText()).replace(/\s+/g, ' '));
console.log('projected:', (await page.getByTestId('projected').innerText()).replace(/\s+/g, ' '));
await page.evaluate(async () => {
  await navigator.serviceWorker.ready;
});
await page.reload();
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
await page.getByTestId('btn-settings').click();
await page.getByTestId('offline-status').filter({ hasText: 'Offline-ready' }).waitFor({ timeout: 60000 });
console.log('offline status:', await page.getByTestId('offline-status').innerText());
await page.getByTestId('btn-diag').click();
await page.getByTestId('diag-report').waitFor({ timeout: 120000 });
console.log('christmas diagnostics:', await page.getByTestId('diag-report').locator('b').first().innerText());
await page.getByTestId('settings-event-thanksgiving-2026').click();
await page.getByRole('button', { name: 'Close' }).first().click();
await page.getByTestId('now-card').waitFor({ timeout: 60000 });
console.log('thanksgiving projected:', (await page.getByTestId('projected').innerText()).replace(/\s+/g, ' '));
await page.getByTestId('btn-settings').click();
await page.getByTestId('btn-diag').click();
await page.getByTestId('diag-report').waitFor({ timeout: 120000 });
console.log('thanksgiving diagnostics:', await page.getByTestId('diag-report').locator('b').first().innerText());
await page.getByTestId('settings-event-christmas-2026').click();
await page.getByRole('button', { name: 'Close' }).first().click();
await ctx.setOffline(true);
await page.reload();
await page.getByTestId('now-card').waitFor({ timeout: 60000 });
console.log('offline reload:', (await page.getByTestId('event-chip').innerText()).replace(/\s+/g, ' '), 'OK');
console.log('errors:', JSON.stringify(errs.filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED'))));
await b.close();
