import { beforeEach, describe, expect, it } from 'vitest';
import { openDb, type AppDb } from '../../src/lib/db';
import { createDraft, displayTitle, relativeTime, snippet } from '../../src/lib/drafts';

let db: AppDb;
beforeEach(() => {
  db = openDb(`drafts-${Math.random()}`);
});

describe('drafts', () => {
  it('creates an empty draft with the chosen prompt', async () => {
    const id = await createDraft(db, 'humaniser');
    const d = await db.drafts.get(id);
    expect(d?.promptId).toBe('humaniser');
    expect(d?.segments).toEqual([]);
  });
  it('makes a short snippet', () => {
    expect(snippet([{ who: 'me', text: 'a b c' }])).toBe('a b c');
    expect(snippet([{ who: 'me', text: 'x'.repeat(200) }], 10)).toBe('xxxxxxxxxx…');
  });
  it('titles an untitled draft from its first words', () => {
    expect(displayTitle({ title: '', segments: [] })).toBe('Untitled');
    expect(displayTitle({ title: '  Salt  ', segments: [] })).toBe('Salt');
    expect(
      displayTitle({ title: '', segments: [{ who: 'me', text: 'Just four words here' }] }),
    ).toBe('Just four words here');
    expect(
      displayTitle({
        title: '',
        segments: [{ who: 'me', text: 'One two three four five six seven' }],
      }),
    ).toBe('One two three four five six…');
  });
  it.each([
    [10_000, 'just now'],
    [12 * 60_000, '12 min ago'],
    [60 * 60_000, '1 hour ago'],
    [5 * 3_600_000, '5 hours ago'],
    [26 * 3_600_000, 'yesterday'],
    [3 * 86_400_000, '3 days ago'],
  ])('says how long ago (%i ms)', (ago, text) => {
    const now = 1_800_000_000_000;
    expect(relativeTime(now - ago, now)).toBe(text);
  });
});
