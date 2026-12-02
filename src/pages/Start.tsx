import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { PresetCards } from '../components/SamplerControls';
import { db } from '../lib/appdb';
import { sortPrompts } from '../lib/db';
import { createDraft, displayTitle } from '../lib/drafts';
import { FORMATS, type FormatId } from '../lib/formats';
import { promptMode } from '../lib/generate';
import { MODEL_CHOICES, colabUrl, samplerKey } from '../lib/notebook';
import { safeStorage } from '../lib/storage';
import { useLive } from '../state/useLive';
import { useSession } from '../state/session';
import { useSettings } from '../state/settings';
import { writeHref } from '../state/route';
import { msg } from '../messages';

const ONBOARDED = 'ow.onboarded';
const STEPS = 4;

export function Start() {
  const s = useSession();
  const [changing, setChanging] = useState(false);
  if (s.status === 'on' && !changing) return <Ready onChange={() => setChanging(true)} />;
  return <Onboarding onCancel={s.status === 'on' ? () => setChanging(false) : undefined} />;
}

/** The swipeable setup: one step per screen, dots and Next at the bottom. */
function Onboarding({ onCancel }: { onCancel?: () => void }) {
  const s = useSession();
  const { modelChoice, setModelChoice, activePromptId, setActivePrompt } = useSettings();
  const prompts = useLive(() => db.prompts.toArray(), [], []);
  const key = s.profile?.name ?? samplerKey(modelChoice);

  // Someone who has been through it once lands on the last step: just tap Open Colab.
  const [index, setIndex] = useState(() =>
    !onCancel && safeStorage.get(ONBOARDED) ? STEPS - 1 : 0,
  );
  const track = useRef<HTMLDivElement>(null);
  const moving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // While the slide is gliding, ignore the scroll position so the dots do not flicker back.
    clearTimeout(moving.current);
    moving.current = setTimeout(() => (moving.current = undefined), 700);
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    setIndex(i);
  }, []);

  // Open on the right slide without animating.
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: 'auto' });
    // only on first show
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0 || moving.current) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const active = prompts.find((p) => p.id === activePromptId);

  return (
    <>
      <section className="view gut" style={{ paddingBottom: 150 }}>
        {s.status === 'ended' && (
          <div className="note" role="status">
            <Icon name="clock" size={18} />
            <p>
              <b>{msg.start.headingEnded}.</b> {msg.start.leadEnded}
            </p>
          </div>
        )}
        <div className="pager" ref={track} onScroll={onScroll}>
          <Slide n={1} index={index} title={msg.start.stepWriting} lead={msg.start.slide1Lead}>
            <div
              className="stack"
              role="group"
              aria-label={msg.start.stepWriting}
              style={{ gap: 8 }}
            >
              {sortPrompts(prompts).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="opt"
                  aria-pressed={activePromptId === p.id}
                  onClick={() => setActivePrompt(p.id)}
                >
                  <b>{p.name}</b>
                  <span>{msg.start.promptHint[promptMode(p)]}</span>
                </button>
              ))}
            </div>
          </Slide>

          <Slide n={2} index={index} title={msg.start.stepModel} lead={msg.start.slide2Lead}>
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
          </Slide>

          <Slide n={3} index={index} title={msg.start.stepCreative} lead={msg.start.slide3Lead}>
            <PresetCards model={key} />
          </Slide>

          <Slide n={4} index={index} title={msg.start.stepStart} lead={msg.start.slide4Lead}>
            <Launch promptName={active?.name} />
          </Slide>
        </div>
      </section>

      <div className="pager-bar gut">
        <div className="pager-bar-in">
          <button
            className="btn ghost"
            type="button"
            onClick={() => go(index - 1)}
            style={{ visibility: index === 0 ? 'hidden' : 'visible' }}
          >
            {msg.start.back}
          </button>
          <div className="dots" aria-hidden="true">
            {Array.from({ length: STEPS }, (_, i) => (
              <i key={i} aria-current={i === index ? 'step' : undefined} />
            ))}
          </div>
          {index < STEPS - 1 ? (
            <button className="btn primary" type="button" onClick={() => go(index + 1)}>
              {msg.start.next}
            </button>
          ) : onCancel ? (
            <button className="btn ghost" type="button" onClick={onCancel}>
              {msg.start.backToSession}
            </button>
          ) : (
            <span style={{ minWidth: 72 }} />
          )}
        </div>
      </div>
    </>
  );
}

function Slide({
  n,
  index,
  title,
  lead,
  children,
}: {
  n: number;
  index: number;
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="slide"
      role="group"
      aria-roledescription="step"
      aria-label={msg.start.stepOf(n, STEPS)}
      inert={index !== n - 1}
    >
      <div className="head">
        <span className="eyebrow">{msg.start.stepOf(n, STEPS)}</span>
        <h1>{title}</h1>
        <p className="muted">{lead}</p>
      </div>
      {children}
    </div>
  );
}

/** Last step: one big button that opens Colab with the model already chosen, then waits for the link. */
function Launch({ promptName }: { promptName?: string }) {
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
      <p className="small mono faint">{[promptName, modelChoice].filter(Boolean).join(' · ')}</p>
      <a
        className="btn primary big"
        href={colabUrl(modelChoice)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          setOpened(true);
          safeStorage.set(ONBOARDED, '1');
        }}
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
        <p>{msg.start.connectingNote}</p>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.start.freeNote}</p>
      </div>
    </div>
  );
}

/** Once connected: what is running and one big Start writing button. No setup to scroll through. */
function Ready({ onChange }: { onChange: () => void }) {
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
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.start.eyebrow}</span>
        <h1>{msg.start.headingReady}</h1>
        <p className="muted">{msg.start.leadReady}</p>
      </div>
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
        <button className="btn ghost" type="button" onClick={onChange}>
          {msg.start.changeSetup}
        </button>
        <button className="btn ghost" type="button" onClick={s.disconnect}>
          {msg.start.disconnect}
        </button>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.start.saveHours}</p>
      </div>
    </section>
  );
}
