import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { PresetCards } from '../components/SamplerControls';
import { TopBar } from '../components/TopBar';
import { db } from '../lib/appdb';
import { sortPrompts } from '../lib/db';
import { MODEL_CHOICES, colabUrl, samplerKey } from '../lib/notebook';
import { safeStorage } from '../lib/storage';
import { useLive } from '../state/useLive';
import { useSession } from '../state/session';
import { useSettings } from '../state/settings';
import { msg } from '../messages';

const STEPS = 4;

/** The swipeable setup: one step per screen, dots and Next at the bottom. */
export function Setup({ changing }: { changing: boolean }) {
  const s = useSession();
  const { modelChoice, setModelChoice, activePromptId, setActivePrompt } = useSettings();
  const prompts = useLive(() => db.prompts.toArray(), [], []);
  const key = s.profile?.name ?? samplerKey(modelChoice);
  const onboarded = !!safeStorage.get('ow.onboarded');

  // Once the model connects, the chat is the place to be.
  useEffect(() => {
    if (s.status === 'on' && !changing) window.location.hash = 'chat';
  }, [s.status, changing]);

  // Someone who has been through it once lands on the last step: just tap Open Colab.
  const [index, setIndex] = useState(() => (!changing && onboarded ? STEPS - 1 : 0));
  const track = useRef<HTMLDivElement>(null);
  const indexRef = useRef(index);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  // Where a gliding slide is headed. While it is on its way the scroll position says nothing about the step.
  const target = useRef<number | null>(null);
  const release = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.current = i * el.clientWidth;
    clearTimeout(release.current);
    release.current = setTimeout(() => (target.current = null), 1500);
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    setIndex(i);
  }, []);

  // Left and Right arrow keys move between the steps.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      // the step the slides are heading for, so fast key presses add up instead of reading an old value
      const at =
        target.current !== null && track.current
          ? Math.round(target.current / track.current.clientWidth)
          : indexRef.current;
      if (e.key === 'ArrowRight' && at < STEPS - 1) go(at + 1);
      if (e.key === 'ArrowLeft' && at > 0) go(at - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Open on the right slide without animating.
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: 'auto' });
    // only on first show
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    if (target.current !== null) {
      if (Math.abs(el.scrollLeft - target.current) > 2) return; // still gliding
      target.current = null;
    }
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const active = prompts.find((p) => p.id === activePromptId);

  return (
    <>
      <TopBar
        left={
          onboarded ? (
            <a
              className="icon-btn"
              href={changing ? '#settings' : '#chat'}
              aria-label={changing ? msg.settings.heading : msg.settings.back}
            >
              <Icon name="back" />
            </a>
          ) : undefined
        }
        title={msg.appName}
      />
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
                  <span>
                    {
                      msg.start.promptHint[
                        p.id === 'storyteller' || p.id === 'humaniser' || p.id === 'assistant'
                          ? p.id
                          : 'other'
                      ]
                    }
                  </span>
                </button>
              ))}
            </div>
          </Slide>

          <Slide n={2} index={index} title={msg.start.stepModel} lead={msg.start.slide2Lead}>
            <div className="stack opt-grid" role="group" aria-label={msg.start.stepModel}>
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
          ) : changing ? (
            <a className="btn ghost" href="#settings">
              {msg.start.backToSettings}
            </a>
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
        <h2 className="slide-title">{title}</h2>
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
          safeStorage.set('ow.onboarded', '1');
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
        <p>{msg.start.keepOpenNote}</p>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.start.freeNote}</p>
      </div>
    </div>
  );
}
