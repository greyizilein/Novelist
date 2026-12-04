import { test as base, expect, type Page } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

type Mock = Awaited<ReturnType<typeof startMock>>;

const ROBOTIC =
  'Moreover, it is important to note that regular exercise plays a crucial role in maintaining overall health. Furthermore, we utilize a robust approach — a testament to good planning. Additionally, it is clear that results matter.';

const test = base.extend<{ mock: Mock }>({
  // eslint-disable-next-line no-empty-pattern
  mock: async ({}, use) => {
    const mock = await startMock({ port: 0, delayMs: 5, reply: ROBOTIC });
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(mock);
    await mock.close();
  },
});

async function humaniserChat(page: Page, url: string) {
  await page.goto(`/?s=${encodeURIComponent(url)}`);
  await expect(page.getByLabel('Message')).toBeEnabled();
  await page.getByRole('button', { name: /^Prompt: Storyteller/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Humaniser/ })
    .click();
}

const last = (mock: Mock) =>
  mock.seen.prompts.at(-1) as {
    prompt: string;
    max_length: number;
    temperature: number;
    min_p: number;
  };

test.describe('the Humaniser', () => {
  test('is told how real people write, with examples, and uses the creative setting', async ({
    page,
    mock,
  }) => {
    await humaniserChat(page, mock.url);
    await page.getByLabel('Message').fill('Regular exercise is important for overall health.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });
    const sent = last(mock);
    expect(sent.prompt).toContain('You rewrite text so it reads like a real person wrote it');
    expect(sent.prompt).toContain('Mix sentence lengths on purpose');
    expect(sent.prompt).toContain('Rewrite: Regular exercise keeps you healthier.');
    expect(sent.prompt).toContain('Use no dashes');
    // it works best looser than the default, until the user picks their own settings
    expect(sent.temperature).toBe(1);
    expect(sent.max_length).toBe(900);
  });

  test('the user’s own writing is added to the instruction', async ({ page, mock }) => {
    await page.goto(`/?s=${encodeURIComponent(mock.url)}#settings`);
    await page
      .getByLabel('A sample of your own writing')
      .fill('I walk to work most days. It takes forty minutes, give or take.');
    await page.getByLabel('A sample of your own writing').blur();
    await expect(page.getByText('Saved on this device')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('A sample of your own writing')).toHaveValue(
      /I walk to work most days/,
    );

    await page.goto('/#chat');
    await page.getByRole('button', { name: /^Prompt: Storyteller/ }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Humaniser/ })
      .click();
    await page.getByLabel('Message').fill('Some text to rewrite.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });
    const p = last(mock).prompt;
    expect(p).toContain("Here is a sample of the user's own writing");
    expect(p).toContain('I walk to work most days. It takes forty minutes, give or take.');
  });

  test('the style check opens by itself, names the tells, and Clean up fixes the mechanical ones', async ({
    page,
    mock,
  }) => {
    await humaniserChat(page, mock.url);
    await page.getByLabel('Message').fill('Please rewrite this.');
    await page.getByRole('button', { name: 'Send' }).click();
    const panel = page.getByRole('region', { name: 'Style check' });
    await expect(panel).toBeVisible({ timeout: 10_000 });
    await expect(panel).toContainText('AI tells:');
    await expect(panel).toContainText('high');
    await expect(panel).toContainText('Stock phrases');
    await expect(panel).toContainText('Em dashes');
    await expect(panel).toContainText('not a detector');

    const before = await page.locator('.msg.ai .md').innerText();
    await panel.getByRole('button', { name: 'Clean up now' }).click();
    await expect(page.getByText(/Fixed \d+ things/)).toBeVisible();
    const after = await page.locator('.msg.ai .md').innerText();
    expect(after).not.toBe(before);
    expect(after).not.toMatch(/moreover|furthermore|additionally|utilize|robust|—|testament/i);
    await expect(panel).not.toContainText('Em dashes');

    // the cleaned text is what is saved
    await page.reload();
    await expect(page.locator('.msg.ai .md')).toHaveText(after);
  });

  test('Fix with the model asks for another pass that names exactly what was found', async ({
    page,
    mock,
  }) => {
    await humaniserChat(page, mock.url);
    await page.getByLabel('Message').fill('Please rewrite this.');
    await page.getByRole('button', { name: 'Send' }).click();
    const panel = page.getByRole('region', { name: 'Style check' });
    await expect(panel).toBeVisible({ timeout: 10_000 });
    await panel.getByRole('button', { name: 'Fix with the model' }).click();
    await expect(page.locator('.msg.me')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });
    const ask = last(mock).prompt;
    expect(ask).toContain('Rewrite your last reply again.');
    expect(ask).toContain('plain everyday');
    expect(ask).toContain('use no dashes');
    expect(ask).toContain('Reply with only the rewritten text.');
  });

  test('the style check is also there on request for other prompts', async ({ page, mock }) => {
    await page.goto(`/?s=${encodeURIComponent(mock.url)}`);
    await expect(page.getByLabel('Message')).toBeEnabled();
    await page.getByLabel('Message').fill('A story please.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('region', { name: 'Style check' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Style check' }).click();
    await expect(page.getByRole('region', { name: 'Style check' })).toBeVisible();
  });
});
