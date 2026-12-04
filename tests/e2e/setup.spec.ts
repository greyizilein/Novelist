import { expect, test, type Page } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

const MOCK = 'http://127.0.0.1:5099';
const COLAB = 'https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/';
const openColab = (page: Page) => page.getByRole('link', { name: 'Open Colab' });
const titles = ['How should it behave?', 'Pick a model', 'How creative?', 'Start your session'];

/** Waits until the sliding step has finished arriving, so what comes next is not clicked mid-glide. */
async function arrived(page: Page, step: number) {
  await expect
    .poll(() =>
      page
        .locator('.pager')
        .evaluate((el, n) => Math.abs(el.scrollLeft - (n - 1) * el.clientWidth) < 2, step),
    )
    .toBe(true);
}

/** Taps Next until the given step (1 to 4) is showing, from wherever the steps are now. */
async function toStep(page: Page, step: number) {
  await page.locator('.dots i').first().waitFor(); // the setup screen loads on demand
  const current = async () =>
    page
      .locator('.dots i')
      .evaluateAll((els) => els.findIndex((e) => e.hasAttribute('aria-current')) + 1);
  for (let at = await current(); at < step; at++) {
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.locator(`.dots i:nth-child(${at + 1})`)).toHaveAttribute(
      'aria-current',
      'step',
    );
    await arrived(page, at + 1);
  }
  await expect(page.locator(`.dots i:nth-child(${step})`)).toHaveAttribute('aria-current', 'step');
  await expect(page.getByRole('heading', { name: titles[step - 1]! })).toBeVisible();
}

test.describe('first-time setup, one step per screen', () => {
  test('a new visitor starts at step 1 with defaults already chosen', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Step 1 of 4').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Storyteller/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeHidden();
    await toStep(page, 2);
    await expect(page.getByRole('button', { name: /^Gemma 3 4B/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await toStep(page, 3);
    await expect(page.getByRole('button', { name: /^Balanced/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await toStep(page, 4);
    await expect(openColab(page)).toHaveAttribute('href', `${COLAB}Offline_Writer_Gemma.ipynb`);
    await expect(openColab(page)).toHaveAttribute('target', '_blank');
  });

  test('swiping and Back move between steps', async ({ page }) => {
    await page.goto('/');
    await page
      .locator('.pager')
      .evaluate((el) => el.scrollTo({ left: el.clientWidth, behavior: 'instant' }));
    await expect(page.locator('.dots i:nth-child(2)')).toHaveAttribute('aria-current', 'step');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.locator('.dots i:nth-child(1)')).toHaveAttribute('aria-current', 'step');
  });

  for (const [label, file] of [
    ['Lumimaid 8B', 'Lumimaid'],
    ['Stheno 8B', 'Stheno'],
    ['Dolphin 8B', 'Dolphin'],
    ['Other', 'Other'],
  ] as const) {
    test(`choosing ${label} points the Colab button at its own notebook`, async ({ page }) => {
      await page.goto('/');
      await toStep(page, 2);
      await page.getByRole('button', { name: new RegExp(`^${label}`) }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.locator('.dots i:nth-child(4)')).toHaveAttribute('aria-current', 'step');
      await expect(openColab(page)).toHaveAttribute('href', `${COLAB}Offline_Writer_${file}.ipynb`);
    });
  }

  test('choices are remembered', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Humaniser/ }).click();
    await toStep(page, 2);
    await page.getByRole('button', { name: /^Stheno 8B/ }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: /^Humaniser/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await toStep(page, 2);
    await expect(page.getByRole('button', { name: /^Stheno 8B/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('tapping Open Colab starts waiting, and next time the setup opens on the last step', async ({
    page,
  }) => {
    await page.goto('/');
    await toStep(page, 4);
    const [popup] = await Promise.all([page.waitForEvent('popup'), openColab(page).click()]);
    await popup.close();
    await expect(page.getByText('Waiting for your session…')).toBeVisible();
    await page.goto('/#setup');
    await page.reload();
    await expect(page.locator('.dots i:nth-child(4)')).toHaveAttribute('aria-current', 'step');
  });

  test('a pasted link connects and lands in the chat', async ({ page }) => {
    await page.goto('/');
    await toStep(page, 4);
    await page.getByText('Paste a session link instead').click();
    await page.getByLabel('Session link').fill(`${MOCK}/api`);
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page).toHaveURL(/#chat/);
    await expect(page.getByLabel('Message')).toBeEnabled();
  });

  test('bad links get a plain explanation', async ({ page }) => {
    await page.goto('/');
    await toStep(page, 4);
    await page.getByText('Paste a session link instead').click();
    await page.getByLabel('Session link').fill('hello there');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('does not look like a session link');
    await page.getByLabel('Session link').fill('http://127.0.0.1:1');
    await page.getByRole('button', { name: 'Connect' }).click();
    await expect(page.getByRole('alert')).toContainText('Could not reach the session');
  });

  test('the first tab follows when the notebook link opens in a new tab', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(page.getByText('Step 1 of 4').first()).toBeVisible();
    const tab = await context.newPage();
    await tab.goto(`/?s=${encodeURIComponent(MOCK)}`);
    await expect(tab.getByLabel('Message')).toBeEnabled();
    await expect(page).toHaveURL(/#chat/, { timeout: 8000 });
    await expect(page.getByLabel('Message')).toBeEnabled();
  });

  test('old addresses still land somewhere sensible', async ({ page }) => {
    for (const old of ['#session', '#notebook', '#welcome', '#start']) {
      await page.goto(`/${old}`);
      await expect(page.getByText('Step 1 of 4').first()).toBeVisible();
    }
    await page.goto('/#prompts');
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  });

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

test.describe('layout', () => {
  for (const route of ['setup', 'chat', 'settings']) {
    test(`no sideways scrolling on ${route}`, async ({ page }) => {
      await page.goto(`/?s=${encodeURIComponent(MOCK)}#${route}`);
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }

  test('when the session stops the chat says so and offers to reconnect', async ({ page }) => {
    const mock = await startMock({ port: 0 });
    await page.addInitScript(() => localStorage.setItem('ow.pollMs', '300'));
    await page.goto(`/?s=${encodeURIComponent(mock.url)}`);
    await expect(page.getByLabel('Message')).toBeEnabled();
    await mock.close();
    await expect(page.locator('main .substatus')).toContainText('Session ended', {
      timeout: 10_000,
    });
    await expect(page.getByLabel('Message')).toBeDisabled();
    await expect(page.getByRole('link', { name: 'Set up my model' })).toBeVisible();
  });
});

test.describe('a session that stops and comes back', () => {
  test('the chat recovers by itself when the same session answers again', async ({
    page,
  }, testInfo) => {
    const port = 5300 + (testInfo.project.name === 'phone' ? 0 : 1);
    const first = await startMock({ port });
    await page.addInitScript(() => localStorage.setItem('ow.pollMs', '300'));
    await page.goto(`/?s=${encodeURIComponent(first.url)}`);
    await expect(page.getByLabel('Message')).toBeEnabled();
    await first.close();
    await expect(page.getByText('The session stopped')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel('Message')).toBeDisabled();
    // while it is still gone, Try again says so and stays put
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('Could not reach the session')).toBeVisible();
    const second = await startMock({ port });
    try {
      await expect(page.getByLabel('Message')).toBeEnabled({ timeout: 10_000 });
      await expect(page.getByText('The session stopped')).toHaveCount(0);
    } finally {
      await second.close();
    }
  });

  test('Try again in Settings brings a stopped session back', async ({ page }, testInfo) => {
    const port = 5310 + (testInfo.project.name === 'phone' ? 0 : 1);
    const first = await startMock({ port });
    await page.addInitScript(() => localStorage.setItem('ow.pollMs', '300'));
    await page.goto(`/?s=${encodeURIComponent(first.url)}#settings`);
    await expect(page.getByRole('button', { name: 'Disconnect' })).toBeVisible();
    await first.close();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 10_000 });
    const second = await startMock({ port });
    try {
      await expect(page.getByRole('button', { name: 'Disconnect' })).toBeVisible({
        timeout: 10_000,
      });
    } finally {
      await second.close();
    }
  });
});
