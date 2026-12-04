/**
 * A style check for the habits that make writing read as machine-made: stock phrases, em dashes,
 * sentences that are all the same length, no contractions, tidy lists of three and so on.
 * It is a guide for editing, not a detector. Real detectors differ and change, and no tool can promise a result.
 */

export type Level = 'low' | 'medium' | 'high';

export interface Tell {
  id: string;
  /** Short name shown to the user. */
  label: string;
  /** What was found and what to do about it. */
  detail: string;
}

export interface Report {
  /** 0 to 100. Higher means more of the habits above. */
  score: number;
  level: Level;
  tells: Tell[];
  words: number;
  sentences: number;
}

/** Words and phrases that appear far more in machine writing than in people's. */
const STOCK: string[] = [
  'delve',
  'delves',
  'delving',
  'tapestry',
  'testament',
  'realm',
  'multifaceted',
  'pivotal',
  'crucial',
  'underscore',
  'underscores',
  'showcase',
  'showcases',
  'leverage',
  'leverages',
  'utilize',
  'utilise',
  'utilizes',
  'utilises',
  'harness',
  'foster',
  'fosters',
  'intricate',
  'navigate the',
  'embark',
  'ever-evolving',
  'ever-changing',
  "in today's fast-paced",
  "in today's digital",
  "in today's world",
  'it is important to note',
  "it's important to note",
  "it's worth noting",
  'it is worth noting',
  'in conclusion',
  'in summary',
  'in essence',
  'a rich tapestry',
  'game-changer',
  'game changer',
  'unlock the',
  'seamless',
  'seamlessly',
  'robust',
  'holistic',
  'paradigm',
  'synergy',
  'elevate',
  'streamline',
  'cutting-edge',
  'myriad',
  'plethora',
  'plays a crucial role',
  'plays a vital role',
  'plays a pivotal role',
  'not only',
  'whether you are',
  "whether you're",
];

const TRANSITIONS = [
  'moreover',
  'furthermore',
  'additionally',
  'in addition',
  'consequently',
  'overall',
  'ultimately',
];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const words = (text: string): string[] => text.match(/[\p{L}\p{N}'’-]+/gu) ?? [];

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])["”’)]*\s+(?=["“‘(]?[\p{Lu}\p{N}])|\n+/u)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0);
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const spread = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};

function countOf(text: string, phrase: string): number {
  const re = new RegExp(`(?<![\\p{L}])${escapeRe(phrase)}(?![\\p{L}])`, 'giu');
  return (text.match(re) ?? []).length;
}

export function analyse(text: string): Report {
  const clean = text.trim();
  const wordList = words(clean);
  const sentences = splitSentences(clean);
  const tells: Tell[] = [];
  let score = 0;

  if (wordList.length === 0) return { score: 0, level: 'low', tells, words: 0, sentences: 0 };

  // 1. Stock words and phrases
  const found: [string, number][] = [];
  for (const phrase of STOCK) {
    const n = countOf(clean, phrase);
    if (n > 0) found.push([phrase, n]);
  }
  if (found.length > 0) {
    const total = found.reduce((a, [, n]) => a + n, 0);
    score += Math.min(40, total * 8);
    tells.push({
      id: 'stock',
      label: 'Stock phrases',
      detail: `Found ${found.map(([p, n]) => (n > 1 ? `"${p}" ×${n}` : `"${p}"`)).join(', ')}. Say it in plain words.`,
    });
  }

  // 2. Dashes
  const dashes = (clean.match(/—| – /g) ?? []).length;
  if (dashes > 0) {
    score += Math.min(12, dashes * 4);
    tells.push({
      id: 'dashes',
      label: 'Em dashes',
      detail: `${dashes} dash${dashes > 1 ? 'es' : ''} used as punctuation. Use a comma or a full stop instead.`,
    });
  }

  // 3. Sentences all about the same length, or long on average
  if (sentences.length >= 5) {
    const lengths = sentences.map((s) => words(s).length);
    const avg = mean(lengths);
    const variation = spread(lengths) / avg;
    if (variation < 0.35) {
      score += 20;
      tells.push({
        id: 'rhythm',
        label: 'Even rhythm',
        detail: `Sentences are all about ${Math.round(avg)} words long. Mix very short ones with longer ones.`,
      });
    }
    if (avg > 24) {
      score += 8;
      tells.push({
        id: 'long',
        label: 'Long sentences',
        detail: `Sentences average ${Math.round(avg)} words. Break some up.`,
      });
    }
  }

  // 4. Paragraphs all the same size
  const paras = clean
    .split(/\n\s*\n/)
    .map((p) => words(p).length)
    .filter((n) => n > 0);
  if (paras.length >= 3 && spread(paras) / mean(paras) < 0.2) {
    score += 8;
    tells.push({
      id: 'paras',
      label: 'Tidy paragraphs',
      detail: 'Paragraphs are all about the same size. Let some be one line.',
    });
  }

  // 5. Sentences that keep starting the same way
  if (sentences.length >= 4) {
    const openers = new Map<string, number>();
    for (const s of sentences) {
      const w = (words(s)[0] ?? '').toLowerCase();
      openers.set(w, (openers.get(w) ?? 0) + 1);
    }
    const [top, n] = [...openers.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
    if (n >= 3 && n / sentences.length >= 0.3) {
      score += 8;
      tells.push({
        id: 'openers',
        label: 'Repeated openings',
        detail: `${n} sentences start with "${top}". Start them in different ways.`,
      });
    }
  }

  // 6. Stiff transitions at the start of sentences
  const transitions = sentences.filter((s) =>
    TRANSITIONS.some((t) => new RegExp(`^${escapeRe(t)}\\b`, 'i').test(s)),
  );
  if (transitions.length > 0) {
    score += Math.min(12, transitions.length * 4);
    tells.push({
      id: 'transitions',
      label: 'Stiff transitions',
      detail: `${transitions.length} sentence${transitions.length > 1 ? 's' : ''} open with a formal link such as "Moreover" or "Overall". Cut it.`,
    });
  }

  // 7. No contractions in a text long enough to expect some
  if (wordList.length >= 120 && !/\b\p{L}+['’](?:s|t|re|ve|ll|d|m)\b/iu.test(clean)) {
    score += 12;
    tells.push({
      id: 'contractions',
      label: 'No contractions',
      detail: 'Not one contraction. People write "don\'t", "it\'s" and "they\'re".',
    });
  }

  // 8. Lists of exactly three
  const triads = (clean.match(/\b[\p{L}-]+, [\p{L}-]+,? (?:and|or) [\p{L}-]+\b/gu) ?? []).length;
  if (triads >= 3) {
    score += 8;
    tells.push({
      id: 'triads',
      label: 'Lists of three',
      detail: `${triads} tidy lists of three. Use two, or four, or just one.`,
    });
  }

  score = Math.min(100, score);
  const level: Level = score < 25 ? 'low' : score < 55 ? 'medium' : 'high';
  return { score, level, tells, words: wordList.length, sentences: sentences.length };
}

const PLAIN: [RegExp, string][] = [
  [/\bdelv(?:e|es|ing) into\b/gi, 'look at'],
  [/\bdelv(?:e|es|ing)\b/gi, 'dig'],
  [/\butili[sz]e[sd]?\b/gi, 'use'],
  [/\bleverag(?:e|es|ed|ing)\b/gi, 'use'],
  [/\bfacilitat(?:e|es|ed|ing)\b/gi, 'help'],
  [/\bcommenc(?:e|es|ed|ing)\b/gi, 'start'],
  [/\bendeavou?r(?:s|ed|ing)?\b/gi, 'try'],
  [/\bin order to\b/gi, 'to'],
  [/\ba (?:rich )?tapestry of\b/gi, 'a mix of'],
  [/\bplays? a (?:crucial|vital|pivotal) role in\b/gi, 'matters for'],
  [/\bis a testament to\b/gi, 'shows'],
  [/\ba testament to\b/gi, 'a sign of'],
  [/\bever-(?:evolving|changing)\b/gi, 'changing'],
  [/\bcutting-edge\b/gi, 'new'],
  [/\bgame[- ]changer\b/gi, 'big change'],
  [/\bseamless(ly)?\b/gi, 'smooth$1'],
  [/\brobust\b/gi, 'strong'],
  [/\bmyriad\b/gi, 'many'],
  [/\ba plethora of\b/gi, 'plenty of'],
  [/\bmultifaceted\b/gi, 'complex'],
  [/\bpivotal\b/gi, 'key'],
  [/\bcrucial\b/gi, 'important'],
  [/\bin today['’]s (?:fast-paced|digital)? ?world\b/gi, 'these days'],
  [/\bin today['’]s fast-paced\b/gi, 'these days, a fast'],
];

const DROP_OPENERS =
  /(^|[.!?]\s+|\n)(?:it(?:['’]s| is) (?:important|worth) (?:to )?not(?:e|ing) that|moreover|furthermore|additionally|in addition|in conclusion|in summary|in essence|overall|ultimately),?\s+/gi;

const CONTRACT: [RegExp, string][] = [
  [/\b(do|does|did|is|are|was|were|have|has|had|would|could|should) not\b/gi, '$1n’t'],
  [/\bcannot\b/gi, 'can’t'],
  [/\bwill not\b/gi, 'won’t'],
  [/\b(it|that|there|he|she|here) is\b/gi, '$1’s'],
  [/\b(they|we|you) are\b/gi, '$1’re'],
  [/\b(I) am\b/g, 'I’m'],
  [/\b(I|you|we|they) have\b(?! to\b)/gi, '$1’ve'],
];

/** Fixes the mechanical tells without a model: stock words, dashes, stiff openers, missing contractions. */
export function cleanUp(text: string): { text: string; changes: number } {
  let out = text;
  let changes = 0;
  const swap = (re: RegExp, to: string | ((m: string, ...g: string[]) => string)) => {
    out = out.replace(re, (...args) => {
      changes += 1;
      const m = args[0] as string;
      const rep =
        typeof to === 'function' ? to(m, ...(args.slice(1) as string[])) : m.replace(re, to);
      return /^[A-Z]/.test(m) && rep ? rep[0]!.toUpperCase() + rep.slice(1) : rep;
    });
  };
  for (const [re, to] of PLAIN) swap(new RegExp(re.source, re.flags), to);

  out = out.replace(DROP_OPENERS, (_m, lead: string) => {
    changes += 1;
    return `${lead}`;
  });
  // the word after a removed opener starts a sentence, so it takes a capital
  out = out.replace(
    /(^|[.!?]\s+|\n)([a-z])/g,
    (_m, lead: string, c: string) => `${lead}${c.toUpperCase()}`,
  );

  out = out.replace(/\s*—\s*/g, () => {
    changes += 1;
    return ', ';
  });
  out = out.replace(/ – /g, () => {
    changes += 1;
    return ', ';
  });
  out = out.replace(/,\s*,/g, ',');

  for (const [re, to] of CONTRACT) {
    out = out.replace(new RegExp(re.source, re.flags), (m, g1: string | undefined) => {
      changes += 1;
      const rep = m.replace(new RegExp(re.source, re.flags.replace('g', '')), to);
      return g1 && /^[A-Z]/.test(m) ? rep[0]!.toUpperCase() + rep.slice(1) : rep;
    });
  }
  return { text: out, changes };
}

/** The message sent to the model to ask for another pass that fixes what the check found. */
export function fixRequest(report: Report): string {
  const asks: string[] = [];
  for (const t of report.tells) {
    if (t.id === 'stock')
      asks.push('replace stock phrases and fancy words with plain everyday ones');
    if (t.id === 'dashes') asks.push('use no dashes, only commas and full stops');
    if (t.id === 'rhythm' || t.id === 'long')
      asks.push(
        'vary sentence length a lot: some sentences of three or four words, some long and loose',
      );
    if (t.id === 'paras')
      asks.push('make the paragraphs different sizes, one of them a single line');
    if (t.id === 'openers') asks.push('start sentences in different ways');
    if (t.id === 'transitions') asks.push('drop formal link words like moreover and overall');
    if (t.id === 'contractions') asks.push('use contractions');
    if (t.id === 'triads') asks.push('do not write lists of exactly three');
  }
  const list = asks.length > 0 ? asks.join('; ') : 'make it sound more like a real person';
  return `Rewrite your last reply again. ${list[0]!.toUpperCase()}${list.slice(1)}. Keep the meaning and every fact the same. Reply with only the rewritten text.`;
}
