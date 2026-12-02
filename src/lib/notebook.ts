const REPO_PATH = 'github/greyizilein/Novelist/blob/main/notebook';

/** The models the app knows. Each has its own notebook with the model already chosen. */
export const MODEL_CHOICES = [
  {
    id: 'Gemma 3 4B',
    file: 'Offline_Writer_Gemma.ipynb',
    note: 'Smallest and quickest. Loads from your Google Drive, or downloads if it is not there. 2.5 GB.',
  },
  {
    id: 'Lumimaid 8B',
    file: 'Offline_Writer_Lumimaid.ipynb',
    note: 'Downloads on Google’s side, so it uses none of your mobile data. 4.9 GB.',
  },
  {
    id: 'Stheno 8B',
    file: 'Offline_Writer_Stheno.ipynb',
    note: 'Downloads on Google’s side, so it uses none of your mobile data. 4.4 GB.',
  },
  {
    id: 'Dolphin 8B',
    file: 'Offline_Writer_Dolphin.ipynb',
    note: 'Downloads on Google’s side. Heavily compressed, so expect weaker writing. 2.9 GB.',
  },
  {
    id: 'Other',
    file: 'Offline_Writer_Other.ipynb',
    note: 'Any .gguf file on Hugging Face. You paste its link into the first cell in Colab.',
  },
] as const;

export type ModelId = (typeof MODEL_CHOICES)[number]['id'];
export const DEFAULT_MODEL: ModelId = 'Gemma 3 4B';

/** Opens the notebook for this model straight from GitHub in Colab. The repository is public. */
export function colabUrl(model: string): string {
  const entry = MODEL_CHOICES.find((m) => m.id === model) ?? MODEL_CHOICES[0];
  return `https://colab.research.google.com/${REPO_PATH}/${entry.file}`;
}

/** The sampler settings are remembered under the model's short name; "Other" uses the shared default. */
export const samplerKey = (model: string): string => (model === 'Other' ? 'default' : model);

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
