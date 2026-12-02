import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { patchNotebook, type NotebookJson } from '../../src/lib/notebook';

const nb = JSON.parse(readFileSync('public/Offline_Writer.ipynb', 'utf8')) as NotebookJson;
const cell1 = (n: NotebookJson) =>
  n.cells.find((c) => c.source.join('').includes('MODEL = '))!.source.join('');

describe('patchNotebook', () => {
  it('fills in the user choices and leaves the rest alone', () => {
    const out = patchNotebook(nb, {
      model: 'Stheno 8B',
      otherLink: '',
      context: 16384,
      appUrl: 'https://app.example',
    });
    const text = cell1(out);
    expect(text).toContain('MODEL = "Stheno 8B" #@param');
    expect(text).toContain('CONTEXT_SIZE = 16384 #@param');
    expect(text).toContain('APP_URL = "https://app.example" #@param');
    expect(out.cells).toHaveLength(nb.cells.length);
    expect(out.cells[2]!.source.join('')).toBe(nb.cells[2]!.source.join(''));
  });
  it('puts a pasted link in safely', () => {
    const out = patchNotebook(nb, {
      model: 'Other (paste a Hugging Face link below)',
      otherLink: ' https://huggingface.co/a/b/resolve/main/m.gguf ',
      context: 4096,
      appUrl: 'https://x.example',
    });
    expect(cell1(out)).toContain(
      'OTHER_MODEL_LINK = "https://huggingface.co/a/b/resolve/main/m.gguf" #@param',
    );
  });
  it('does not change the original', () => {
    patchNotebook(nb, {
      model: 'Dolphin 8B',
      otherLink: '',
      context: 4096,
      appUrl: 'https://x.example',
    });
    expect(cell1(nb)).toContain('MODEL = "Lumimaid 8B"');
  });
  it('produces valid Python for cell 1 values', () => {
    const text = cell1(
      patchNotebook(nb, {
        model: 'Gemma 3 4B',
        otherLink: '',
        context: 8192,
        appUrl: 'https://x.example',
      }),
    );
    expect(text).toMatch(/^MODEL = "Gemma 3 4B"/m);
  });
});
