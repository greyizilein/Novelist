import { PRESETS, type PresetId } from '../lib/profiles';
import { useSettings, type SamplerChoice } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

const SLIDERS = [
  ['temperature', msg.settings.temperature, 0.2, 1.5, 0.05],
  ['minP', msg.settings.minP, 0, 0.3, 0.01],
  ['dryMultiplier', msg.settings.dry, 0, 2, 0.1],
  ['maxLength', msg.settings.length, 100, 1500, 50],
] as const;

/** Tight, Balanced and Creative chips for one model. */
export function PresetChips({ model }: { model: string }) {
  const { samplerFor, setSampler } = useSettings();
  const toast = useToast();
  const current = samplerFor(model);
  const applyPreset = (id: PresetId) => {
    setSampler(model, { ...PRESETS[id], preset: id });
    toast(msg.settings.presetApplied(msg.settings.presets[id]));
  };
  return (
    <div className="chips" role="group" aria-label="Presets">
      {(['tight', 'balanced', 'creative'] as const).map((id) => (
        <button
          key={id}
          type="button"
          className="chip"
          aria-pressed={current.preset === id}
          onClick={() => applyPreset(id)}
        >
          {msg.settings.presets[id]}
        </button>
      ))}
    </div>
  );
}

/** The same three presets as big tappable cards, for the onboarding. */
export function PresetCards({ model }: { model: string }) {
  const { samplerFor, setSampler } = useSettings();
  const current = samplerFor(model);
  return (
    <div className="stack" role="group" aria-label={msg.start.stepCreative} style={{ gap: 8 }}>
      {(['tight', 'balanced', 'creative'] as const).map((id) => (
        <button
          key={id}
          type="button"
          className="opt"
          aria-pressed={current.preset === id}
          onClick={() => setSampler(model, { ...PRESETS[id], preset: id })}
        >
          <b>{msg.settings.presets[id]}</b>
          <span>{msg.start.presetNotes[id]}</span>
        </button>
      ))}
    </div>
  );
}

/** Preset chips and sliders for one model. Changes are saved straight away. */
export function SamplerControls({ model, idPrefix }: { model: string; idPrefix: string }) {
  const { samplerFor, setSampler } = useSettings();
  const current = samplerFor(model);
  const change = (key: keyof SamplerChoice, value: number) =>
    setSampler(model, { ...current, [key]: value, preset: 'custom' });

  return (
    <div className="stack" style={{ gap: 16 }}>
      <PresetChips model={model} />
      {SLIDERS.map(([key, [label, hint], min, max, step]) => (
        <div className="slider" key={key}>
          <div className="lab">
            <label htmlFor={`${idPrefix}-${key}`}>{label}</label>
            <span>{current[key]}</span>
          </div>
          <input
            id={`${idPrefix}-${key}`}
            type="range"
            min={min}
            max={max}
            step={step}
            value={current[key]}
            onChange={(e) => change(key, Number(e.target.value))}
          />
          <span className="hint">{hint}</span>
        </div>
      ))}
    </div>
  );
}
