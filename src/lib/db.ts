import Dexie, { type EntityTable } from 'dexie';
import { z } from 'zod';
import type { PresetId } from './profiles';

export interface Segment {
  who: 'me' | 'ai';
  text: string;
}
export interface Draft {
  id: string;
  title: string;
  segments: Segment[];
  promptId: string;
  createdAt: number;
  updatedAt: number;
}
export interface Prompt {
  id: string;
  name: string;
  body: string;
  builtIn: boolean;
  /** Version of a built-in prompt. A newer built-in replaces an older copy on first run. */
  v?: number;
  /** The creativity this prompt works best at, used until the user picks their own settings for a model. */
  preset?: PresetId;
  /** True when the user's own writing sample should be added to this prompt. */
  usesVoice?: boolean;
}

class AppDb extends Dexie {
  drafts!: EntityTable<Draft, 'id'>;
  prompts!: EntityTable<Prompt, 'id'>;

  constructor(name = 'offline-writer') {
    super(name);
    this.version(1).stores({ drafts: 'id, updatedAt', prompts: 'id' });
  }
}

export function openDb(name?: string): AppDb {
  return new AppDb(name);
}
export type { AppDb };

/** Starting prompts. These are the instructions the model follows in every chat. */
export const BUILT_IN_PROMPTS: Prompt[] = [
  {
    id: 'storyteller',
    name: 'Storyteller',
    builtIn: true,
    v: 2,
    body: 'You are a gifted fiction writer working with the user. When the user gives you an idea, a scene or a few lines, write the story itself: vivid, concrete, sensory prose with natural dialogue and varied sentence length. Never summarise, never moralise and never explain what you are doing. Reply with story text only. If the user asks you to continue, carry on from exactly where the story stopped without repeating it.',
  },
  {
    id: 'humaniser',
    name: 'Humaniser',
    builtIn: true,
    v: 3,
    preset: 'creative',
    usesVoice: true,
    body: `You rewrite text so it reads like a real person wrote it, in plain everyday English. When the user sends text, reply with only the rewritten text: no introduction, no notes, no quotation marks.

How real people write:
- Mix sentence lengths on purpose. Some sentences are three or four words. Some run long and loose. Never put three sentences of similar length in a row.
- Use contractions (it's, don't, they're) and plain words (use, help, show, start, buy).
- Be specific. Where the text allows it, swap a vague claim for a concrete detail or a small example.
- Start sentences in different ways. Sometimes with And, But or So.
- Skip neat summaries, "in conclusion" endings and lists of exactly three.
- Never use these words or phrases: delve, tapestry, testament, landscape, realm, crucial, pivotal, underscore, showcase, leverage, utilize, foster, intricate, navigate, moreover, furthermore, additionally, "it is important to note", "in today's world".
- Use no dashes. Use commas and full stops.
- Keep the meaning and every fact exactly the same. Do not add facts, opinions or claims.

Example
Original: Furthermore, it is important to note that regular exercise plays a crucial role in maintaining overall health and well-being.
Rewrite: Regular exercise keeps you healthier. You sleep better too, and you tend to get ill less.

Example
Original: The implementation of the new policy resulted in a significant improvement in employee satisfaction across multiple departments.
Rewrite: After the new policy came in, people were happier at work. Not just in one team. In several.`,
  },
  {
    id: 'assistant',
    name: 'Assistant',
    builtIn: true,
    v: 2,
    body: 'You are a direct, helpful assistant. Answer clearly and keep it as short as the question allows.',
  },
];

/** Built-in prompts first, in their usual order, then the user's own. */
export function sortPrompts(prompts: Prompt[]): Prompt[] {
  const rank = (p: Prompt) => {
    const i = BUILT_IN_PROMPTS.findIndex((b) => b.id === p.id);
    return i === -1 ? BUILT_IN_PROMPTS.length : i;
  };
  return [...prompts].sort((a, b) => rank(a) - rank(b));
}

/** Adds the built-in prompts on first run, and replaces an older version of a built-in with the newer one. */
export async function ensureSeed(db: AppDb): Promise<void> {
  for (const p of BUILT_IN_PROMPTS) {
    const stored = await db.prompts.get(p.id);
    if (!stored) await db.prompts.add(p);
    else if ((stored.v ?? 0) < (p.v ?? 0)) await db.prompts.put(p);
  }
}

export function newId(): string {
  return crypto.randomUUID();
}

export function wordCount(segments: Segment[]): number {
  const text = segments
    .map((s) => s.text)
    .join(' ')
    .trim();
  return text ? text.split(/\s+/).length : 0;
}

const exportSchema = z.object({
  app: z.literal('offline-writer'),
  version: z.literal(1),
  exportedAt: z.number(),
  drafts: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      promptId: z.string(),
      createdAt: z.number(),
      updatedAt: z.number(),
      segments: z.array(z.object({ who: z.enum(['me', 'ai']), text: z.string() })),
    }),
  ),
  prompts: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      body: z.string(),
      builtIn: z.boolean(),
      v: z.number().optional(),
      preset: z.enum(['tight', 'balanced', 'creative']).optional(),
      usesVoice: z.boolean().optional(),
    }),
  ),
});
export type ExportFile = z.infer<typeof exportSchema>;

export async function exportAll(db: AppDb): Promise<ExportFile> {
  return {
    app: 'offline-writer',
    version: 1,
    exportedAt: Date.now(),
    drafts: await db.drafts.toArray(),
    prompts: await db.prompts.toArray(),
  };
}

/** Validates and merges an export file. Returns how many drafts and prompts were added or updated. */
export async function importAll(
  db: AppDb,
  json: unknown,
): Promise<{ drafts: number; prompts: number }> {
  const file = exportSchema.parse(json);
  await db.transaction('rw', db.drafts, db.prompts, async () => {
    await db.drafts.bulkPut(file.drafts);
    await db.prompts.bulkPut(file.prompts);
  });
  return { drafts: file.drafts.length, prompts: file.prompts.length };
}

export async function deleteEverything(db: AppDb): Promise<void> {
  await db.transaction('rw', db.drafts, db.prompts, async () => {
    await db.drafts.clear();
    await db.prompts.clear();
  });
  await ensureSeed(db);
}
