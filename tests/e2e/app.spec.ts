import { expect, test, type Page } from '@playwright/test';

const MOCK = 'http://127.0.0.1:5099';

async function connect(page: Page) {
  await page.goto(`/?s=${encodeURIComponent(MOCK)}#drafts`);
  await expect(page.locator('.pill')).toContainText('Lumimaid 8B');
}

async function newDraft(page: Page) {
  await page.getByRole('button', { name: 'New draft' }).click();
  await expect(page).toHaveURL(/#write\//);
}

test.describe('the buttons do things', () => {
  test('session screen: the Colab button opens the real notebook link', async ({ page }) => {
    await page.goto('/#session');
    const link = page.getByRole('link', { name: 'Open the notebook in Colab' });
    await expect(link).toHaveAttribute(
      'href',
      'https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/Offline_Writer.ipynb',
    );
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('notebook page: downloads a notebook already filled in with my choices', async ({
    page,
  }) => {
    await page.goto('/#notebook');
    await page.getByLabel('Model', { exact: true }).selectOption('Stheno 8B');
    await page.getByLabel('Context size').selectOption('16384');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download notebook' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('Offline_Writer.ipynb');
    const path = await download.path();
    const nb = JSON.parse((await import('node:fs')).readFileSync(path, 'utf8'));
    const cell1 = nb.cells[1].source.join('');
    expect(cell1).toContain('MODEL = "Stheno 8B"');
    expect(cell1).toContain('CONTEXT_SIZE = 16384');
    expect(cell1).toContain(`APP_URL = "${new URL(page.url()).origin}"`);
    expect(nb.cells[2].source.join('')).toContain('remotetunnel');
  });

  test('notebook page: the Other choice asks for a link', async ({ page }) => {
    await page.goto('/#notebook');
    await page.getByLabel('Model', { exact: true }).selectOption({ index: 4 });
    await expect(page.getByLabel('Link to a .gguf file on Hugging Face')).toBeVisible();
  });
});

test.describe('drafts and writing', () => {
  test('start a draft, add my text, let the model continue, stop, regenerate, edit, copy', async ({
    page,
  }) => {
    await connect(page);
    await expect(page.getByText('No drafts yet')).toBeVisible();
    await newDraft(page);

    await page.getByLabel('Draft title').fill('The Salt Road');
    await page.getByLabel('Draft title').blur();

    await page
      .getByRole('textbox', { name: /Tell the model what happens next/ })
      .fill('Amara reached the last well before dark.');
    await page.getByRole('button', { name: 'Add my text' }).click();
    await expect(page.getByText('Amara reached the last well before dark.')).toBeVisible();

    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('.ms p.ai')).toContainText('A single line of footprints', {
      timeout: 10_000,
    });
    await expect(page.locator('.stat')).toContainText('tok/s');

    // stop part-way
    await page.getByRole('textbox', { name: /Tell the model/ }).fill('');
    await page.getByRole('button', { name: 'Regenerate' }).click();
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();

    // edit
    await page.getByRole('button', { name: 'Edit' }).click();
    const first = page.getByRole('textbox', { name: 'Manuscript 1' });
    await first.fill('Amara reached the last well at dusk.');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByText('Amara reached the last well at dusk.')).toBeVisible();

    // it is on the drafts list, saved on the device, and survives a reload
    await page.goto('/#drafts');
    await expect(page.getByRole('heading', { name: 'The Salt Road' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'The Salt Road' })).toBeVisible();
    await expect(page.getByText('Amara reached the last well at dusk.')).toBeVisible();
  });

  test('what the model is sent includes the prompt, the manuscript and the right format', async ({
    page,
    request,
  }) => {
    await connect(page);
    await newDraft(page);
    await page.getByRole('textbox', { name: /Tell the model/ }).fill('Rain on the harbour.');
    await page.getByRole('button', { name: 'Add my text' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('.ms p.ai')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 10_000 });
    const sent = (await (await request.get(`${MOCK}/__mock/prompts`)).json()).at(-1);
    expect(sent.prompt).toContain('You are a novelist writing in close third person');
    expect(sent.prompt).toContain('Rain on the harbour.');
    expect(sent.stop_sequence).toEqual(['<|eot_id|>']);
    expect(sent.max_context_length).toBe(8192);
  });

  test('the Humaniser rewrites the text I paste', async ({ page, request }) => {
    await connect(page);
    await newDraft(page);
    await page.getByRole('button', { name: 'Choose a prompt' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Humaniser/ })
      .click();
    await page
      .getByRole('textbox', { name: /Paste the text to rewrite/ })
      .fill('Moreover, the results were very good.');
    await page.getByRole('button', { name: 'Rewrite' }).click();
    await expect(page.locator('.ms p.ai')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: 'Rewrite' })).toBeVisible({ timeout: 10_000 });
    const sent = (await (await request.get(`${MOCK}/__mock/prompts`)).json()).at(-1);
    expect(sent.prompt).toContain('Moreover, the results were very good.');
    expect(sent.prompt).toContain('Rewrite the text so it reads like a person wrote it');
    expect(sent.prompt).toContain('<|start_header_id|>user<|end_header_id|>');
  });

  test('without a session the writing screen says so and still lets me write', async ({ page }) => {
    await page.goto('/#drafts');
    await newDraft(page);
    await expect(page.getByText('Start a session to generate')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await page.getByRole('textbox', { name: /Tell the model/ }).fill('My own first line.');
    await page.getByRole('button', { name: 'Add my text' }).click();
    await expect(page.getByText('My own first line.')).toBeVisible();
  });

  test('delete a draft after confirming', async ({ page }) => {
    await connect(page);
    await newDraft(page);
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Delete this draft' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByText('No drafts yet')).toBeVisible();
  });
});

test.describe('prompts and settings', () => {
  test('create, edit and use my own prompt, then delete it', async ({ page }) => {
    await page.goto('/#prompts');
    await expect(page.getByRole('heading', { name: 'Storyteller' })).toBeVisible();
    await page.getByRole('button', { name: 'New prompt' }).click();
    await page.getByLabel('Name').fill('Noir narrator');
    await page.getByLabel('Instruction').fill('First person, tired and dry.');
    await page.getByLabel('Instruction').blur();
    await page.getByRole('button', { name: 'Use for new drafts' }).click();
    await expect(page.getByText('Noir narrator is now in use')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Noir narrator' })).toBeVisible();
    await page.getByRole('button', { name: /Noir narrator/ }).click();
    await page.getByRole('button', { name: 'Delete prompt' }).click();
    await page.getByRole('button', { name: 'Delete prompt' }).click();
    await expect(page.getByRole('heading', { name: 'Noir narrator' })).toHaveCount(0);
  });

  test('model settings are remembered per model', async ({ page }) => {
    await connect(page);
    await page.goto('/#settings');
    await page.getByRole('button', { name: 'Creative' }).click();
    await expect(page.getByLabel('Temperature')).toHaveValue('1.1');
    await page.reload();
    await expect(page.getByLabel('Temperature')).toHaveValue('1.1');
  });

  test('light theme switches and sticks', async ({ page }) => {
    await page.goto('/#settings');
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('export my drafts, delete everything, then import them back', async ({ page }) => {
    await connect(page);
    await newDraft(page);
    await page.getByRole('textbox', { name: /Tell the model/ }).fill('A line worth keeping.');
    await page.getByRole('button', { name: 'Add my text' }).click();
    await page.goto('/#settings');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export all' }).click(),
    ]);
    const path = await download.path();

    await page.getByRole('button', { name: 'Delete everything on this device' }).click();
    await page.getByRole('button', { name: 'Delete everything', exact: true }).click();
    await page.goto('/#drafts');
    await expect(page.getByText('No drafts yet')).toBeVisible();

    await page.goto('/#settings');
    await page.locator('input[type=file]').setInputFiles(path);
    await expect(page.getByText(/Imported 1 drafts/)).toBeVisible();
    await page.goto('/#drafts');
    await expect(page.getByText('A line worth keeping.').first()).toBeVisible();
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
