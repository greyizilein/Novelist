import Dexie, { type EntityTable } from 'dexie';
import { z } from 'zod';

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
export type PromptMode = 'continue' | 'instruct';
export interface Prompt {
  id: string;
  name: string;
  body: string;
  builtIn: boolean;
  /** continue: the model carries on from the manuscript. instruct: the model rewrites the text you give it. */
  mode?: PromptMode;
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

/** Starting prompts. The wording is a placeholder the owner tunes later. */
export const BUILT_IN_PROMPTS: Prompt[] = [
  {
    id: 'storyteller',
    name: 'Storyteller',
    builtIn: true,
    mode: 'continue',
    body: 'You are a novelist writing in close third person. Keep scenes concrete and sensory. Vary sentence length. Do not summarise or moralise. Continue from the last line without repeating it.',
  },
  {
    id: 'humaniser',
    name: 'Humaniser',
    builtIn: true,
    mode: 'instruct',
    body: 'Rewrite the text so it reads like a person wrote it. Use short, varied sentences, contractions and plain everyday verbs. Cut filler transitions such as moreover and furthermore. Keep the meaning and every fact unchanged.',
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

/** Adds the built-in prompts on first run without overwriting edits to them. */
export async function ensureSeed(db: AppDb): Promise<void> {
  for (const p of BUILT_IN_PROMPTS) {
    if (!(await db.prompts.get(p.id))) await db.prompts.add(p);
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
      mode: z.enum(['continue', 'instruct']).optional(),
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
