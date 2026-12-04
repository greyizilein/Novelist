import { describe, expect, it } from 'vitest';
import { analyse, cleanUp, fixRequest, splitSentences } from '../../src/lib/aitells';

const robotic = `Moreover, it is important to note that regular exercise plays a crucial role in maintaining overall health. Furthermore, a balanced diet is essential for optimal well-being and long-term vitality. Additionally, adequate sleep contributes significantly to cognitive function and emotional stability. In conclusion, these factors form a robust foundation — a testament to holistic wellness.`;

const human = `I started running last spring. Badly. My lungs burned after two streets and I nearly quit. But my sister kept texting me, "Again tomorrow?", and I couldn't say no to her. Three months on, I'm doing five kilometres before work. It's strange how quickly the body gets used to something it hated.`;

describe('splitSentences', () => {
  it('splits on full stops and keeps quoted speech together', () => {
    expect(splitSentences('One. Two! Three? "Four." Five.')).toHaveLength(5);
  });
});

describe('analyse', () => {
  it('flags machine-sounding text as high', () => {
    const r = analyse(robotic);
    expect(r.level).toBe('high');
    expect(r.score).toBeGreaterThanOrEqual(55);
    const ids = r.tells.map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['stock', 'dashes', 'transitions']));
  });

  it('leaves natural writing alone', () => {
    const r = analyse(human);
    expect(r.level).toBe('low');
    expect(r.tells.map((t) => t.id)).not.toContain('stock');
  });

  it('notices sentences that are all the same length', () => {
    const even = Array.from(
      { length: 6 },
      (_, i) => `This sentence number ${i} has exactly ten plain words in it now.`,
    ).join(' ');
    expect(analyse(even).tells.map((t) => t.id)).toContain('rhythm');
  });

  it('notices a long text without one contraction', () => {
    const text =
      Array.from({ length: 30 }, (_, i) => `The report covers topic ${i} in detail`).join('. ') +
      '.';
    expect(analyse(text).tells.map((t) => t.id)).toContain('contractions');
  });

  it('gives an empty text a score of zero', () => {
    expect(analyse('   ')).toMatchObject({ score: 0, level: 'low', words: 0 });
  });
});

describe('cleanUp', () => {
  it('swaps stock words, drops stiff openers, removes dashes and adds contractions', () => {
    const { text, changes } = cleanUp(
      'Moreover, we utilize a robust method — it is a testament to the team. They do not delve into details. It is late.',
    );
    expect(changes).toBeGreaterThan(4);
    expect(text).not.toMatch(/moreover|utilize|robust|—|delve|testament to the/i);
    expect(text).toMatch(/^We use a strong method/);
    expect(text).toContain('don’t');
    expect(text).toContain('It’s late.');
  });

  it('keeps the capital letter at the start of a sentence', () => {
    expect(cleanUp('Utilize this. Furthermore, it works.').text).toBe('Use this. It works.');
  });

  it('does not touch plain writing', () => {
    expect(cleanUp(human).changes).toBe(0);
  });

  it('makes the analysis better', () => {
    expect(analyse(cleanUp(robotic).text).score).toBeLessThan(analyse(robotic).score);
  });
});

describe('fixRequest', () => {
  it('asks the model for exactly what was found', () => {
    const ask = fixRequest(analyse(robotic));
    expect(ask).toContain('plain everyday');
    expect(ask).toContain('no dashes');
    expect(ask).toContain('drop formal link words');
    expect(ask.endsWith('Reply with only the rewritten text.')).toBe(true);
  });
});
