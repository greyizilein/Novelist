import { expect, test, type Page } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

const MOCK = 'http://127.0.0.1:5099';
const COLAB = 'https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/';

const openColab = (page: Page) => page.getByRole('link', { name: 'Open Colab' });

test.describe('one setup screen', () => {
  test('everything is on one screen with defaults already chosen', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Set up your writing room' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Storyteller' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: /^Gemma 3 4B/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Balanced' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(openColab(page)).toHaveAttribute('href', `${COLAB}Offline_Writer_Gemma.ipynb`);
    await expect(openColab(page)).toHaveAttribute('target', '_blank');
    await expect(page.getByText('No session')).toBeVisible();
  });

  for (const [label, file] of [
    ['Lumimaid 8B', 'Lumimaid'],
    ['Stheno 8B', 'Stheno'],
    ['Dolphin 8B', 'Dolphin'],
    ['Other', 'Other'],
  ] as const) {
    test(`choosing ${label} points the Colab button at its own notebook`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: new RegExp(`^${label}`) }).click();
      await expect(openColab(page)).toHaveAttribute('href', `${COLAB}Offline_Writer_${file}.ipynb`);
    });
  }

  test('choices are remembered', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Stheno 8B/ }).click();
    await page.getByRole('button', { name: 'Humaniser' }).click();
    await expect(page.getByText('You paste text and the model rewrites it.')).toBeVisible();
    await page.getByRole('button', { name: 'Creative' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: /^Stheno 8B/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Humaniser' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Creative' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('tapping Open Colab starts waiting for the session', async ({ page }) => {
    await page.goto('/');
    const [popup] = await Promise.all([page.waitForEvent('popup'), openColab(page).click()]);
    await popup.close();
    await expect(page.getByText('Waiting for your session…')).toBeVisible();
  });
});

test.describe('connecting', () => {
  test('the link from the notebook connects, shows what is running, and Start writing opens a new draft', async ({
    page,
  }) => {
    await page.goto(`/?s=${encodeURIComponent(MOCK)}`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lumimaid 8B' })).toBeVisible();
    await expect(page.getByText('Llama 3, set automatically')).toBeVisible();
    await expect(page.getByText('8,192 tokens')).toBeVisible();
    await expect(page.locator('.pill')).toContainText('Lumimaid 8B');
    expect(new URL(page.url()).search).toBe('');
    await page.getByRole('button', { name: 'Start writing' }).click();
    await expect(page).toHaveURL(/#write\//);
    await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });

  test('the first tab follows when the notebook link opens in a new tab', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Set up your writing room' })).toBeVisible();
    const tab = await context.newPage();
    await tab.goto(`/?s=${encodeURIComponent(MOCK)}`);
    await expect(tab.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible({
      timeout: 8000,
    });
  });

  test('a pasted link works too', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Paste a session link instead').click();
    await page.getByLabel('Session link').fill(`${MOCK}/api`);
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
  });

  test('the app remembers the session after a reload', async ({ page }) => {
    await page.goto(`/?s=${encodeURIComponent(MOCK)}`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
  });

  test('a link that is not a session link gets a plain explanation', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Paste a session link instead').click();
    await page.getByLabel('Session link').fill('hello there');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('does not look like a session link');
  });

  test('a session that is not running gets a plain explanation', async ({ page }) => {
    await page.goto('/');
    await page.getByText('Paste a session link instead').click();
    await page.getByLabel('Session link').fill('http://127.0.0.1:1');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('Could not reach the session');
  });

  test('when the session stops the app says so and offers Colab again with the same choices', async ({
    page,
  }) => {
    const mock = await startMock({ port: 0 });
    await page.addInitScript(() => localStorage.setItem('ow.pollMs', '300'));
    await page.goto(`/?s=${encodeURIComponent(mock.url)}`);
    await expect(page.getByRole('heading', { name: 'You are connected' })).toBeVisible();
    await mock.close();
    await expect(page.getByRole('heading', { name: 'Session ended' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText('Your drafts are safe on this device')).toBeVisible();
    await expect(page.locator('.pill')).toContainText('Session ended');
    await expect(openColab(page)).toBeVisible();
  });

  test('a returning writer can pick up the last draft', async ({ page }) => {
    await page.goto(`/?s=${encodeURIComponent(MOCK)}#drafts`);
    await page.getByRole('button', { name: 'New draft' }).click();
    await page.getByLabel('Draft title').fill('The Salt Road');
    await page.getByLabel('Draft title').blur();
    await page.goto('/#start');
    await expect(page.getByRole('link', { name: 'Continue: The Salt Road' })).toBeVisible();
  });
});

test.describe('old addresses and layout', () => {
  test('addresses from earlier builds still land somewhere sensible', async ({ page }) => {
    await page.goto('/#session');
    await expect(page.getByRole('heading', { name: 'Set up your writing room' })).toBeVisible();
    await page.goto('/#notebook');
    await expect(page.getByRole('heading', { name: 'Set up your writing room' })).toBeVisible();
    await page.goto('/#prompts');
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  });

  for (const route of ['start', 'drafts', 'settings']) {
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
