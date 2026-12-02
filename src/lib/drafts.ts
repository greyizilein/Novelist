import { newId, type AppDb, type Draft, type Segment } from './db';
import { manuscriptText } from './generate';

export async function createDraft(
  db: AppDb,
  promptId: string,
  segments: Segment[] = [],
  title = '',
): Promise<string> {
  const now = Date.now();
  const draft: Draft = {
    id: newId(),
    title,
    segments,
    promptId,
    createdAt: now,
    updatedAt: now,
  };
  await db.drafts.add(draft);
  return draft.id;
}

export function snippet(segments: Segment[], max = 90): string {
  const text = manuscriptText(segments).replace(/\s+/g, ' ');
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** "just now", "12 min ago", "3 hours ago", "yesterday", "5 days ago", then a date. */
export function relativeTime(then: number, now = Date.now()): string {
  const minutes = Math.floor((now - then) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  return new Date(then).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function displayTitle(draft: Pick<Draft, 'title' | 'segments'>): string {
  if (draft.title.trim()) return draft.title.trim();
  const words = manuscriptText(draft.segments).split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Untitled';
  return words.length > 6 ? `${words.slice(0, 6).join(' ')}…` : words.join(' ');
}

/** A chat is named after its first message until there is something better. */
export function autoTitle(firstMessage: string, max = 40): string {
  const text = firstMessage.replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
