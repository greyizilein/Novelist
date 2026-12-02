import { useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { PresetChips } from '../components/SamplerControls';
import { db } from '../lib/appdb';
import { createDraft, displayTitle } from '../lib/drafts';
import { sortPrompts } from '../lib/db';
import { FORMATS, type FormatId } from '../lib/formats';
import { promptMode } from '../lib/generate';
import { MODEL_CHOICES, colabUrl, samplerKey } from '../lib/notebook';
import { useLive } from '../state/useLive';
import { useSession } from '../state/session';
import { useSettings } from '../state/settings';
import { writeHref } from '../state/route';
import { msg } from '../messages';

export function Start() {
  const s = useSession();
  const heading =
    s.status === 'on'
      ? msg.start.headingReady
      : s.status === 'ended'
        ? msg.start.headingEnded
        : msg.start.headingNew;
  const lead =
    s.status === 'on'
      ? msg.start.leadReady
      : s.status === 'ended'
        ? msg.start.leadEnded
        : msg.start.leadNew;

  return (
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.start.eyebrow}</span>
        <h1>{heading}</h1>
        <p className="muted">{lead}</p>
      </div>

      {s.status === 'on' && <Ready />}

      {s.status === 'on' && <h2 style={{ fontSize: '1.1rem' }}>{msg.start.yourSetup}</h2>}
      <Setup />

      {s.status !== 'on' && <Launch />}
    </section>
  );
}

/** Steps 1 to 3: what, which model, how creative. Each is a row of taps with a sensible default. */
function Setup() {
  const s = useSession();
  const { modelChoice, setModelChoice, activePromptId, setActivePrompt } = useSettings();
  const prompts = useLive(() => db.prompts.toArray(), [], []);
  const active = prompts.find((p) => p.id === activePromptId);
  const hint = active ? msg.start.promptHint[promptMode(active)] : '';
  const key = s.profile?.name ?? samplerKey(modelChoice);

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack">
        <h2 className="step-h">
          <span className="n">1</span>
          {msg.start.stepWriting}
        </h2>
        <div className="chips" role="group" aria-label={msg.start.stepWriting}>
          {sortPrompts(prompts).map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              aria-pressed={activePromptId === p.id}
              onClick={() => setActivePrompt(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
        {hint && <p className="hint">{hint}</p>}
      </div>

      <div className="stack">
        <h2 className="step-h">
          <span className="n">2</span>
          {msg.start.stepModel}
        </h2>
        <div className="stack" role="group" aria-label={msg.start.stepModel} style={{ gap: 8 }}>
          {MODEL_CHOICES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="opt"
              aria-pressed={modelChoice === m.id}
              onClick={() => setModelChoice(m.id)}
            >
              <b>{m.id}</b>
              <span>{m.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="stack">
        <h2 className="step-h">
          <span className="n">3</span>
          {msg.start.stepCreative}
        </h2>
        <PresetChips model={key} />
        <p className="hint">{msg.start.creativeHint}</p>
      </div>
    </div>
  );
}

/** Step 4: one big button that opens Colab with the model already chosen, then waits for the link. */
function Launch() {
  const s = useSession();
  const { modelChoice } = useSettings();
  const [opened, setOpened] = useState(false);
  const [link, setLink] = useState('');
  const busy = s.status === 'connecting';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void s.connectTo(link);
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <h2 className="step-h">
        <span className="n">4</span>
        {msg.start.stepStart}
      </h2>
      <a
        className="btn primary big"
        href={colabUrl(modelChoice)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setOpened(true)}
      >
        {msg.start.openColab}
      </a>
      <ol className="steps">
        {msg.start.colabSteps.map((text, i) => (
          <li key={text}>
            <span className="n">{i + 1}</span>
            <span className="muted">{text}</span>
          </li>
        ))}
      </ol>
      {(opened || busy) && (
        <p className="waiting" role="status" aria-live="polite">
          <span className="dot warn" />
          {busy ? msg.status.connecting : msg.start.waiting}
        </p>
      )}
      <details className="more">
        <summary>{msg.start.pasteSummary}</summary>
        <form className="stack" onSubmit={submit}>
          <div className="field">
            <label htmlFor="link">{msg.start.pasteLabel}</label>
            <input
              id="link"
              className="input mono"
              style={{ fontSize: '.9rem' }}
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={msg.start.pastePlaceholder}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              aria-describedby={s.error ? 'link-error' : undefined}
              aria-invalid={s.error ? true : undefined}
            />
          </div>
          {s.error && (
            <p id="link-error" role="alert" className="small" style={{ color: 'var(--bad)' }}>
              {s.error}
            </p>
          )}
          <button className="btn" type="submit" disabled={busy || !link.trim()}>
            {busy ? msg.status.connecting : msg.start.connect}
          </button>
        </form>
      </details>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.start.freeNote}</p>
      </div>
    </div>
  );
}

/** Shown once connected: the big Start writing button and what is running. */
function Ready() {
  const s = useSession();
  const { activePromptId } = useSettings();
  const last = useLive(() => db.drafts.orderBy('updatedAt').reverse().first(), [], undefined);
  if (!s.info || !s.profile || !s.format) return null;
  const formatLabel = FORMATS[s.format].label;

  const start = async () => {
    const id = await createDraft(db, activePromptId);
    window.location.hash = writeHref(id).slice(1);
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.2rem' }}>{s.profile.name}</h2>
          <span className="tag on">{msg.start.connected}</span>
        </div>
        <p className="muted small mono" style={{ overflowWrap: 'anywhere' }}>
          {s.info.model}
        </p>
        <dl className="kv">
          <dt>{msg.start.kvFormat}</dt>
          <dd>
            {s.profile.known
              ? msg.start.formatAuto(formatLabel)
              : msg.start.formatUnknown(formatLabel)}
          </dd>
          <dt>{msg.start.kvContext}</dt>
          <dd>{msg.start.contextValue(s.info.maxContext)}</dd>
          <dt>{msg.start.kvSpeed}</dt>
          <dd>{s.speed > 0 ? `${Math.round(s.speed)} tok/s` : msg.start.speedLater}</dd>
        </dl>
        {!s.profile.known && (
          <div className="field">
            <label htmlFor="fmt">{msg.start.unknownModelHelp}</label>
            <select
              id="fmt"
              className="input"
              value={s.format}
              onChange={(e) => s.setFormat(e.target.value as FormatId)}
            >
              {Object.values(FORMATS).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <button className="btn primary big" type="button" onClick={start}>
        {msg.start.startWriting}
      </button>
      {last && (
        <a className="btn" href={writeHref(last.id)}>
          {msg.start.continueDraft(displayTitle(last))}
        </a>
      )}
      <div className="row">
        <button className="btn ghost" type="button" onClick={s.disconnect}>
          {msg.start.disconnect}
        </button>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.start.saveHours}</p>
      </div>
    </div>
  );
}
