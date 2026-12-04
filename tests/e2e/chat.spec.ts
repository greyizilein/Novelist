import { test as base, expect, type Page } from '@playwright/test';
import { startMock } from '../../mock-kobold/server.mjs';

type Mock = Awaited<ReturnType<typeof startMock>>;

/** Every test gets its own fake KoboldCpp, so tests running side by side cannot see each other's requests. */
const test = base.extend<{ mock: Mock }>({
  // eslint-disable-next-line no-empty-pattern
  mock: async ({}, use) => {
    const mock = await startMock({ port: 0, delayMs: 15 });
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(mock);
    await mock.close();
  },
});

async function connect(page: Page, url: string) {
  await page.goto(`/?s=${encodeURIComponent(url)}`);
  await expect(page.getByLabel('Message')).toBeEnabled();
  await expect(page.locator('.frame-model')).toContainText('Lumimaid 8B');
}

async function say(page: Page, text: string) {
  await page.getByLabel('Message').fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

function lastRequest(mock: Mock) {
  return mock.seen.prompts.at(-1) as {
    prompt: string;
    stop_sequence: string[];
    max_length: number;
    max_context_length: number;
  };
}

/** Where the saved chats are: the sidebar on a computer, the drawer behind the menu button on a phone. */
async function chatsPanel(page: Page) {
  if (await page.locator('.sidebar').isVisible()) return page.locator('.sidebar');
  await page.getByRole('button', { name: 'Your chats' }).click();
  return page.getByRole('dialog', { name: 'Chats' });
}

const done = (page: Page) =>
  expect(page.getByRole('button', { name: 'Regenerate' })).toBeVisible({ timeout: 10_000 });

test.describe('the chat', () => {
  test('without a model the chat explains and points to setup', async ({ page }) => {
    await page.goto('/#chat');
    await expect(page.getByText('No model connected')).toBeVisible();
    await expect(page.getByLabel('Message')).toBeDisabled();
    await page.getByRole('link', { name: 'Set up my model' }).click();
    await expect(page).toHaveURL(/#setup/);
  });

  test('send a message and watch the reply stream in', async ({ page, mock }) => {
    await connect(page, mock.url);
    await expect(page.getByText('Give me an idea, a scene or a few lines')).toBeVisible();
    await say(page, 'A well in the desert at dusk.');
    await expect(page.locator('.msg.me')).toContainText('A well in the desert at dusk.');
    await expect(page.locator('.msg.ai .md')).toContainText('A single line of footprints', {
      timeout: 10_000,
    });
    await expect(page.locator('.stat')).toContainText('tok/s');
    await expect(page.locator('.bar-title')).toContainText('A well in the desert at dusk.');
    await expect(page).toHaveURL(/#chat\/.+/);
  });

  test('the model receives its chat format, the prompt, my message and a reply length that can finish a thought', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await say(page, 'Rain on the harbour.');
    await done(page);
    const sent = lastRequest(mock);
    expect(sent.prompt).toContain('<|start_header_id|>system<|end_header_id|>');
    expect(sent.prompt).toContain('You are a gifted fiction writer');
    expect(sent.prompt).toContain(
      '<|start_header_id|>user<|end_header_id|>\n\nRain on the harbour.<|eot_id|>',
    );
    expect(sent.prompt.endsWith('<|start_header_id|>assistant<|end_header_id|>\n\n')).toBe(true);
    expect(sent.stop_sequence).toEqual(['<|eot_id|>']);
    expect(sent.max_length).toBe(700);
    expect(sent.max_context_length).toBe(8192);
  });

  test('a second message sends the whole conversation', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'First idea.');
    await done(page);
    await say(page, 'Second idea.');
    await expect(page.locator('.msg.me')).toHaveCount(2);
    await done(page);
    const p: string = lastRequest(mock).prompt;
    expect(p.indexOf('First idea.')).toBeLessThan(p.indexOf('A single line of footprints'));
    expect(p.indexOf('A single line of footprints')).toBeLessThan(p.indexOf('Second idea.'));
  });

  test('Regenerate replaces the last reply, and Continue carries on from where it stopped', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await say(page, 'Tell me a story.');
    await done(page);
    await page.getByRole('button', { name: 'Regenerate' }).click();
    await done(page);
    await expect(page.locator('.msg.ai')).toHaveCount(1);

    const before = await page.locator('.msg.ai .md').innerText();
    await page.getByRole('button', { name: 'Continue' }).click();
    await done(page);
    await expect(page.locator('.msg.ai')).toHaveCount(1);
    const after = await page.locator('.msg.ai .md').innerText();
    expect(after.startsWith(before.trimEnd())).toBe(true);
    expect(after.length).toBeGreaterThan(before.length);
    expect(lastRequest(mock).prompt.endsWith(before.trimEnd())).toBe(true);
  });

  test('Stop ends a reply early and the chat is usable again', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'A very long tale please.');
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
    await page.getByLabel('Message').fill('Next.');
    await expect(page.getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  test('Copy copies a reply', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'Something.');
    await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Copy' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: /Copied|Select the text/ }),
    ).toBeVisible();
  });

  test('switching the prompt changes what the model is told', async ({ page, mock }) => {
    await connect(page, mock.url);
    await page.getByRole('button', { name: /^Prompt: Storyteller/ }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Humaniser/ })
      .click();
    await say(page, 'Moreover, the results were very good.');
    await done(page);
    const sent = lastRequest(mock);
    expect(sent.prompt).toContain('You rewrite text so it reads like a real person wrote it');
    expect(sent.prompt).toContain('Moreover, the results were very good.');
  });

  test('chats are saved, listed, reopened after a reload, and can be deleted', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await say(page, 'The salt road.');
    await done(page);
    await page.reload();
    await expect(page.locator('.msg.me')).toContainText('The salt road.');
    await expect(page.locator('.msg.ai .md')).toContainText('A single line of footprints');

    let panel = await chatsPanel(page);
    await expect(panel.getByRole('heading', { name: 'The salt road.' })).toBeVisible();
    await panel.getByRole('link', { name: 'New chat' }).click();
    await expect(page.locator('.msg')).toHaveCount(0);

    panel = await chatsPanel(page);
    await panel.getByRole('button', { name: 'Delete The salt road.' }).click();
    await panel.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(panel.getByText('No chats yet')).toBeVisible();
  });

  test('the New chat button starts a fresh chat', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'One.');
    await done(page);
    const panel = await chatsPanel(page);
    await panel.getByRole('link', { name: 'New chat' }).click();
    await expect(page.locator('.msg')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /on your mind lately/ })).toBeVisible();
  });
});

test.describe('the gear: settings', () => {
  test('the gear icon opens Settings, and back returns to the chat', async ({ page, mock }) => {
    await connect(page, mock.url);
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
    await expect(page.getByText('Llama 3, set automatically')).toBeVisible();
    await page.getByRole('link', { name: 'Back to chat' }).click();
    await expect(page.getByLabel('Message')).toBeVisible();
  });

  test('Change model reopens the setup steps, and back returns to settings', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await page.goto('/#settings');
    await page.getByRole('link', { name: 'Change model or reconnect' }).click();
    await expect(page.locator('.dots i:nth-child(1)')).toHaveAttribute('aria-current', 'step');
    for (let i = 2; i <= 4; i++) {
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.locator(`.dots i:nth-child(${i})`)).toHaveAttribute('aria-current', 'step');
    }
    await page.getByRole('link', { name: 'Back to settings' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  });

  test('Disconnect works', async ({ page, mock }) => {
    await connect(page, mock.url);
    await page.goto('/#settings');
    await page.getByRole('button', { name: 'Disconnect' }).click();
    await expect(page.locator('main').getByText('Not connected').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Set up my model' })).toBeVisible();
  });

  test('settings show exactly what the model last received', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'Show me the prompt.');
    await done(page);
    await page.getByRole('link', { name: 'Settings' }).click();
    await page.getByText('Show the last request sent to the model').click();
    await expect(page.getByTestId('last-request')).toContainText('Show me the prompt.');
    await expect(page.getByTestId('last-request')).toContainText(
      '<|start_header_id|>assistant<|end_header_id|>',
    );
  });

  test('create, edit and use my own prompt, then delete it', async ({ page }) => {
    await page.goto('/#settings');
    await expect(page.getByRole('heading', { name: 'Storyteller' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Assistant' })).toBeVisible();
    await page.getByRole('button', { name: 'New prompt' }).click();
    await page.getByLabel('Name').fill('Noir narrator');
    await page.getByLabel('Instruction').fill('First person, tired and dry.');
    await page.getByLabel('Instruction').blur();
    await page.getByRole('button', { name: 'Use for new chats' }).click();
    await expect(page.getByText('Noir narrator is now in use')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Noir narrator' })).toBeVisible();
    await page.getByRole('button', { name: /Noir narrator/ }).click();
    await page.getByRole('button', { name: 'Delete prompt' }).click();
    await page.getByRole('button', { name: 'Delete prompt' }).click();
    await expect(page.getByRole('heading', { name: 'Noir narrator' })).toHaveCount(0);
  });

  test('model settings are remembered per model and change the reply length sent', async ({
    page,
    mock,
  }) => {
    await connect(page, mock.url);
    await page.goto('/#settings');
    await page.getByRole('button', { name: 'Creative' }).click();
    await expect(page.getByLabel('Temperature')).toHaveValue('1');
    await expect(page.getByLabel('Reply length')).toHaveValue('900');
    await page.reload();
    await expect(page.getByLabel('Temperature')).toHaveValue('1');
    await page.goto('/#chat');
    await say(page, 'Go.');
    await done(page);
    expect(lastRequest(mock).max_length).toBe(900);
  });

  test('light theme switches and sticks', async ({ page }) => {
    await page.goto('/#settings');
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('export my chats, delete everything, then import them back', async ({ page, mock }) => {
    await connect(page, mock.url);
    await say(page, 'A line worth keeping.');
    await done(page);
    await page.goto('/#settings');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export all' }).click(),
    ]);
    const path = await download.path();

    await page.getByRole('button', { name: 'Delete everything on this device' }).click();
    await page.getByRole('button', { name: 'Delete everything', exact: true }).click();
    await page.goto('/#chat');
    const empty = await chatsPanel(page);
    await expect(empty.getByText('No chats yet')).toBeVisible();
    await page.goto('/#settings');
    await page.locator('input[type=file]').setInputFiles(path);
    await expect(page.getByText(/Imported 1 chats/)).toBeVisible();
    await page.goto('/#chat');
    const restored = await chatsPanel(page);
    await expect(restored.getByRole('heading', { name: 'A line worth keeping.' })).toBeVisible();
  });

  test('importing the wrong file explains and changes nothing', async ({ page }) => {
    await page.goto('/#settings');
    await page.locator('input[type=file]').setInputFiles({
      name: 'x.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"hello":1}'),
    });
    await expect(page.getByText('not an Offline Writer export')).toBeVisible();
  });
});
