import { test as base, expect, type Page } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

type Mock = Awaited<ReturnType<typeof startMock>>;

/** These tests are about the computer layout, so they run only in the desktop project. */
const test = base.extend<{ mock: Mock }>({
  // eslint-disable-next-line no-empty-pattern
  mock: async ({}, use) => {
    const mock = await startMock({ port: 0, delayMs: 15 });
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(mock);
    await mock.close();
  },
});
// eslint-disable-next-line no-empty-pattern
test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'computer layout only');
});

async function connect(page: Page, url: string) {
  await page.goto(`/?s=${encodeURIComponent(url)}`);
  await expect(page.getByLabel('Message')).toBeEnabled();
}
const done = (page: Page) =>
  expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });
async function say(page: Page, text: string) {
  await page.getByLabel('Message').fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

test.describe('on a computer', () => {
  test('the chats sit in a permanent sidebar with the connection and Settings', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    const sidebar = page.locator('.sidebar');
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'New chat' })).toBeVisible();
    await expect(sidebar.getByText('Lumimaid 8B')).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Settings' })).toBeVisible();
    // the phone's menu button and plus are not needed
    await expect(page.getByRole('button', { name: 'Your chats' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'New chat' })).toHaveCount(1);
  });

  test('clicking a chat in the sidebar opens it, and the open chat is marked', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await say(page, 'First chat here.');
    await done(page);
    await page.locator('.sidebar').getByRole('link', { name: 'New chat' }).click();
    await expect(page.locator('.msg')).toHaveCount(0); // the fresh chat is on screen before anyone types
    await say(page, 'Second chat here.');
    await done(page);
    const sidebar = page.locator('.sidebar');
    await expect(sidebar.locator('.item')).toHaveCount(2);
    await sidebar.getByRole('link', { name: /First chat here/ }).click();
    await expect(page.locator('.msg.me')).toContainText('First chat here.');
    await expect(sidebar.locator('.item[aria-current="true"]')).toContainText('First chat here.');
  });

  test('the chat column is wide but the text stays readable', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'Tell me something.');
    await done(page);
    const reply = await page.locator('.msg.ai > p').boundingBox();
    const view = await page.locator('.chat-view').boundingBox();
    expect(view!.width).toBeGreaterThan(700);
    expect(reply!.width).toBeLessThan(860);
    const composer = await page.locator('.composer-in').boundingBox();
    const side = await page.locator('.sidebar').boundingBox();
    expect(composer!.x).toBeGreaterThan(side!.x + side!.width); // the message box never slides under the sidebar
  });

  test('Enter sends, Shift+Enter adds a line', async ({ page, mock }) => {
    await connect(page, mock.url);
    const box = page.getByLabel('Message');
    await box.fill('Line one');
    await box.press('Shift+Enter');
    await box.type('line two');
    await expect(box).toHaveValue('Line one\nline two');
    await box.press('Enter');
    await expect(page.locator('.msg.me')).toContainText('Line one');
    await expect(page.locator('.msg.me')).toContainText('line two');
    await done(page);
  });

  test('Ctrl+K starts a new chat, Ctrl+comma opens Settings, slash jumps to the message box', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await say(page, 'Something to start.');
    await done(page);
    await page.keyboard.press('Control+k');
    await expect(page.locator('.msg')).toHaveCount(0);
    await page.keyboard.press('Control+,');
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Back to chat' }).click();
    await page.locator('body').click({ position: { x: 700, y: 400 } });
    await page.keyboard.press('/');
    await expect(page.getByLabel('Message')).toBeFocused();
  });

  test('Esc stops a reply that is being written', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'A very long tale.');
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  });

  test('the keyboard hint is shown under the message box', async ({ page, mock }) => {
    await connect(page, mock.url);
    await expect(page.getByText('Enter to send · Shift+Enter for a new line')).toBeVisible();
  });

  test('a chat can be exported as a text file', async ({ page, mock }) => {
    await connect(page, mock.url);
    await expect(page.getByRole('button', { name: 'Export this chat' })).toBeDisabled();
    await say(page, 'The salt road.');
    await done(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export this chat' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('The-salt-road.md');
    const text = (await import('node:fs')).readFileSync((await download.path())!, 'utf8');
    expect(text).toContain('# The salt road.');
    expect(text).toContain('**You**');
    expect(text).toContain('A single line of footprints');
  });

  test('Settings uses two columns and keeps the sidebar', async ({ page, mock }) => {
    await connect(page, mock.url);
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.locator('.sidebar')).toBeVisible();
    const connection = await page.locator('.card', { hasText: 'Connection' }).first().boundingBox();
    const prompts = await page.locator('.card', { hasText: 'Prompts' }).first().boundingBox();
    expect(prompts!.x).toBeGreaterThan(connection!.x + connection!.width - 5);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('the setup steps respond to the arrow keys', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.dots i:nth-child(1)')).toHaveAttribute('aria-current', 'step');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.dots i:nth-child(2)')).toHaveAttribute('aria-current', 'step');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.dots i:nth-child(2)')).toHaveAttribute('aria-current', 'step');
  });

  test('on a phone-sized window the sidebar gives way to the menu button', async ({
    page,
    mock,
  }) => {
    await page.setViewportSize({ width: 600, height: 900 });
    await connect(page, mock.url);
    await expect(page.locator('.sidebar')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Your chats' })).toBeVisible();
  });
});
