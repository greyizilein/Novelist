import { expect, test } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

const MOCK = 'http://127.0.0.1:5099';

test.describe('first run and connecting', () => {
  test('welcome leads to the session screen', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your models. Your words.' })).toBeVisible();
    await page.getByRole('link', { name: 'Get started' }).click();
    await expect(page.getByRole('heading', { name: 'Start a session' })).toBeVisible();
    await expect(page.getByText('No session')).toBeVisible();
  });

  test('pasting a session link connects and detects the model and format', async ({ page }) => {
    await page.goto('/#session');
    await page.getByLabel('Or paste the session link').fill(`${MOCK}/api`);
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lumimaid 8B' })).toBeVisible();
    await expect(page.getByText('Llama 3, set automatically')).toBeVisible();
    await expect(page.getByText('8,192 tokens')).toBeVisible();
    await expect(page.locator('.pill')).toContainText('Lumimaid 8B');
  });

  test('the link the notebook prints connects in one tap and is removed from the address', async ({
    page,
  }) => {
    await page.goto(`/?s=${encodeURIComponent(MOCK)}#session`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
  });

  test('the app remembers the session after a reload', async ({ page }) => {
    await page.goto(`/?s=${encodeURIComponent(MOCK)}#session`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await page.goto('/#session');
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
  });

  test('a link that is not a session link gets a plain explanation', async ({ page }) => {
    await page.goto('/#session');
    await page.getByLabel('Or paste the session link').fill('hello there');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('does not look like a session link');
  });

  test('a session that is not running gets a plain explanation', async ({ page }) => {
    await page.goto('/#session');
    await page.getByLabel('Or paste the session link').fill('http://127.0.0.1:1');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('Could not reach the session');
  });

  test('when the session stops the app says so and keeps working', async ({ page }) => {
    const mock = await startMock({ port: 0 });
    await page.addInitScript(() => localStorage.setItem('ow.pollMs', '300'));
    await page.goto(`/?s=${encodeURIComponent(mock.url)}#session`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await mock.close();
    await expect(page.getByRole('heading', { name: 'Session ended' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText('Your drafts are safe on this device')).toBeVisible();
    await expect(page.locator('.pill')).toContainText('Session ended');
    await page.getByRole('button', { name: 'Start a new session' }).click();
    await expect(page.getByRole('heading', { name: 'Start a session' })).toBeVisible();
  });
});

test.describe('layout', () => {
  for (const route of ['welcome', 'session', 'drafts', 'prompts', 'settings', 'notebook']) {
    test(`no sideways scrolling on ${route}`, async ({ page }) => {
      await page.goto(`/#${route}`);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }

  test('the app can be installed (manifest and service worker present)', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(href!)).json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.name).toBe('Offline Writer');
    expect((await request.get('/sw.js')).ok()).toBeTruthy();
  });
});
