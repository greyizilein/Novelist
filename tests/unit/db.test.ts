import { beforeEach, describe, expect, it } from 'vitest';
import {
  BUILT_IN_PROMPTS,
  deleteEverything,
  ensureSeed,
  exportAll,
  importAll,
  openDb,
  wordCount,
  type AppDb,
} from '../../src/lib/db';

let db: AppDb;
beforeEach(async () => {
  db = openDb(`test-${Math.random()}`);
  await ensureSeed(db);
});

const draft = (id: string) => ({
  id,
  title: 'The Salt Road',
  promptId: 'storyteller',
  createdAt: 1,
  updatedAt: 2,
  segments: [
    { who: 'me' as const, text: 'Amara reached the well.' },
    { who: 'ai' as const, text: 'She knelt and listened.' },
  ],
});

describe('drafts and prompts', () => {
  it('seeds the built-in prompts once and keeps edits', async () => {
    expect(await db.prompts.count()).toBe(BUILT_IN_PROMPTS.length);
    await db.prompts.update('storyteller', { body: 'my edit' });
    await ensureSeed(db);
    expect((await db.prompts.get('storyteller'))?.body).toBe('my edit');
  });

  it('counts words across segments', () => {
    expect(wordCount(draft('a').segments)).toBe(8);
    expect(wordCount([])).toBe(0);
  });

  it('exports and imports without loss', async () => {
    await db.drafts.add(draft('a'));
    const file = await exportAll(db);
    const other = openDb(`test-${Math.random()}`);
    const counts = await importAll(other, JSON.parse(JSON.stringify(file)));
    expect(counts).toEqual({ drafts: 1, prompts: BUILT_IN_PROMPTS.length });
    expect(await other.drafts.get('a')).toEqual(draft('a'));
  });

  it('refuses a file that is not an Offline Writer export', async () => {
    await expect(importAll(db, { hello: 'world' })).rejects.toThrow();
    expect(await db.drafts.count()).toBe(0);
  });

  it('deleting everything clears drafts and restores the built-in prompts', async () => {
    await db.drafts.add(draft('a'));
    await db.prompts.add({ id: 'mine', name: 'Mine', body: 'x', builtIn: false });
    await deleteEverything(db);
    expect(await db.drafts.count()).toBe(0);
    expect(await db.prompts.count()).toBe(BUILT_IN_PROMPTS.length);
  });
});
