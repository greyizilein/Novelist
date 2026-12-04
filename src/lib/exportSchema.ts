import { z } from 'zod';

export const exportSchema = z.object({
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
