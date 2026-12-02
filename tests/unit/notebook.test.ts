import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MODEL_CHOICES, colabUrl, samplerKey } from '../../src/lib/notebook';

describe('one notebook per model', () => {
  it.each(MODEL_CHOICES.map((m) => [m.id, m.file] as const))(
    '%s has a notebook with the model already chosen',
    (id, file) => {
      const nb = JSON.parse(readFileSync(`notebook/${file}`, 'utf8'));
      const cell1: string = nb.cells[1].source.join('');
      const chosen = id === 'Other' ? 'Other (paste a Hugging Face link below)' : id;
      expect(cell1).toContain(`MODEL = "${chosen}" #@param`);
      expect(nb.cells[2].source.join('')).toContain('--remotetunnel');
      expect(nb.metadata.accelerator).toBe('GPU');
    },
  );

  it('builds the Colab address from the public repository', () => {
    expect(colabUrl('Stheno 8B')).toBe(
      'https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/Offline_Writer_Stheno.ipynb',
    );
    expect(colabUrl('something unknown')).toContain('Offline_Writer_Gemma.ipynb');
  });

  it('remembers sampler settings per model, and shares one default for Other', () => {
    expect(samplerKey('Lumimaid 8B')).toBe('Lumimaid 8B');
    expect(samplerKey('Other')).toBe('default');
  });
});
