import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { PRESETS, type PresetId, type Sampler } from '../lib/profiles';
import { safeStorage } from '../lib/storage';
import { DEFAULT_MODEL } from '../lib/notebook';

export type Theme = 'dark' | 'light' | 'system';
export type SamplerChoice = Sampler & { preset: PresetId | 'custom' };

interface Settings {
  theme: Theme;
  /** Which look the saved theme choice was made under. A new look starts everyone on light once. */
  look: number;
  /** The model chosen on the Start screen. */
  modelChoice: string;
  activePromptId: string;
  /** A few paragraphs the user wrote themselves, so the Humaniser can copy their voice. */
  voiceSample: string;
  /** Sampler settings, remembered per model name (for example "Lumimaid 8B"). */
  samplers: Record<string, SamplerChoice>;
}

interface SettingsApi extends Settings {
  setTheme(theme: Theme): void;
  setModelChoice(model: string): void;
  setVoiceSample(text: string): void;
  /** The settings in force for a model: the user's own if they chose any, else the prompt's preferred creativity. */
  samplerFor(model: string, preferred?: PresetId): SamplerChoice;
  setActivePrompt(id: string): void;
  setSampler(model: string, sampler: SamplerChoice): void;
}

const KEY = 'ow.settings';
const DEFAULTS: Settings = {
  theme: 'light',
  look: 2,
  modelChoice: DEFAULT_MODEL,
  activePromptId: 'storyteller',
  voiceSample: '',
  samplers: {},
};

function load(): Settings {
  const raw = safeStorage.get(KEY);
  if (!raw) return DEFAULTS;
  try {
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      theme:
        parsed.look === 2 && (parsed.theme === 'dark' || parsed.theme === 'system')
          ? parsed.theme
          : 'light',
      look: 2,
      modelChoice: typeof parsed.modelChoice === 'string' ? parsed.modelChoice : DEFAULT_MODEL,
      activePromptId:
        typeof parsed.activePromptId === 'string' ? parsed.activePromptId : 'storyteller',
      voiceSample: typeof parsed.voiceSample === 'string' ? parsed.voiceSample : '',
      samplers: parsed.samplers && typeof parsed.samplers === 'object' ? parsed.samplers : {},
    };
  } catch {
    return DEFAULTS;
  }
}

const Ctx = createContext<SettingsApi | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Settings>(load);

  useEffect(() => {
    safeStorage.set(KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  const setTheme = useCallback((theme: Theme) => setState((s) => ({ ...s, theme })), []);
  const setVoiceSample = useCallback(
    (voiceSample: string) => setState((s) => ({ ...s, voiceSample })),
    [],
  );
  const setModelChoice = useCallback(
    (modelChoice: string) => setState((s) => ({ ...s, modelChoice })),
    [],
  );
  const setActivePrompt = useCallback(
    (activePromptId: string) => setState((s) => ({ ...s, activePromptId })),
    [],
  );
  const setSampler = useCallback(
    (model: string, sampler: SamplerChoice) =>
      setState((s) => ({ ...s, samplers: { ...s.samplers, [model]: sampler } })),
    [],
  );

  const api = useMemo<SettingsApi>(
    () => ({
      ...state,
      setTheme,
      setModelChoice,
      setVoiceSample,
      setActivePrompt,
      setSampler,
      samplerFor: (model, preferred) =>
        state.samplers[model] ?? {
          ...PRESETS[preferred ?? 'balanced'],
          preset: preferred ?? 'balanced',
        },
    }),
    [state, setTheme, setModelChoice, setVoiceSample, setActivePrompt, setSampler],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
