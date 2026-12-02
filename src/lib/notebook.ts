/** Opens the stock notebook straight from GitHub in Google Colab. The repository is public. */
export const COLAB_URL =
  'https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/Offline_Writer.ipynb';

export const MODEL_CHOICES = [
  { id: 'Gemma 3 4B', note: 'Loads from your Google Drive (2.5 GB)' },
  { id: 'Lumimaid 8B', note: 'Downloads on Google’s side (4.9 GB)' },
  { id: 'Stheno 8B', note: 'Downloads on Google’s side (4.4 GB)' },
  { id: 'Dolphin 8B', note: 'Downloads on Google’s side (2.9 GB, heavily compressed)' },
  { id: 'Other (paste a Hugging Face link below)', note: 'Any .gguf file on huggingface.co' },
] as const;

export interface NotebookJson {
  cells: { cell_type: string; source: string[] }[];
  [key: string]: unknown;
}

export interface NotebookChoices {
  model: string;
  otherLink: string;
  context: number;
  appUrl: string;
}

/** Fills in cell 1 of the notebook with the user's choices so they only press Run all. */
export function patchNotebook(nb: NotebookJson, c: NotebookChoices): NotebookJson {
  const copy = structuredClone(nb);
  const cell = copy.cells.find(
    (x) => x.cell_type === 'code' && x.source.join('').includes('MODEL = '),
  );
  if (!cell) throw new Error('The notebook has changed shape; cell 1 was not found.');
  const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const text = cell.source
    .join('')
    .replace(/^MODEL = "[^"]*"/m, `MODEL = "${esc(c.model)}"`)
    .replace(/^OTHER_MODEL_LINK = "[^"]*"/m, `OTHER_MODEL_LINK = "${esc(c.otherLink.trim())}"`)
    .replace(/^CONTEXT_SIZE = \d+/m, `CONTEXT_SIZE = ${Math.round(c.context)}`)
    .replace(/^APP_URL = "[^"]*"/m, `APP_URL = "${esc(c.appUrl)}"`);
  cell.source = text.split('\n').map((l, i, a) => (i < a.length - 1 ? `${l}\n` : l));
  return copy;
}

export function downloadFile(name: string, mime: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
