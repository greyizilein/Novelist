import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { SamplerControls } from '../components/SamplerControls';
import { db } from '../lib/appdb';
import { BUILT_IN_PROMPTS, wordCount, type Draft, type Segment } from '../lib/db';
import { buildRequest, manuscriptText, promptMode } from '../lib/generate';
import { KoboldError, streamGenerate } from '../lib/kobold';
import { useLive } from '../state/useLive';
import { useSession } from '../state/session';
import { useSettings } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Write({ id }: { id: string | null }) {
  const draft = useLive(
    () => (id ? db.drafts.get(id) : undefined),
    [id],
    null as Draft | undefined | null,
  );
  if (draft === null) return <section className="view gut" aria-busy="true" />;
  if (!draft) {
    return (
      <section className="view gut">
        <p className="muted">{msg.write.notFound}</p>
        <a className="btn" href="#drafts">
          {msg.write.back}
        </a>
      </section>
    );
  }
  return <Editor key={draft.id} draft={draft} />;
}

function Grow({
  value,
  onChange,
  onBlur,
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  className: string;
  label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      className={className}
      aria-label={label}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  );
}

function lastAiIndex(segments: Segment[]): number {
  for (let i = segments.length - 1; i >= 0; i--) if (segments[i]?.who === 'ai') return i;
  return -1;
}

interface Stat {
  tokens: number;
  seconds: number;
  speed: number;
}

function Editor({ draft }: { draft: Draft }) {
  const session = useSession();
  const { samplerFor, setActivePrompt } = useSettings();
  const toast = useToast();
  const prompts = useLive(() => db.prompts.toArray(), [], []);

  const [title, setTitle] = useState(draft.title);
  const [segments, setSegments] = useState<Segment[]>(draft.segments);
  const [promptId, setPromptId] = useState(draft.promptId);
  const [direction, setDirection] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stat, setStat] = useState<Stat | null>(null);
  const [sheet, setSheet] = useState<'prompt' | 'settings' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const prompt = prompts.find((p) => p.id === promptId) ?? BUILT_IN_PROMPTS[0]!;
  const mode = promptMode(prompt);
  const live = session.status === 'on' && !!session.info && !!session.format;
  const sampler = samplerFor(session.profile?.name ?? 'default');

  const persist = useCallback(
    (patch: Partial<Draft>) => db.drafts.update(draft.id, { ...patch, updatedAt: Date.now() }),
    [draft.id],
  );

  useEffect(() => () => abort.current?.abort(), []);

  // The text box grows while typing; give it back its normal height once it is emptied.
  useEffect(() => {
    if (!direction && box.current) box.current.style.height = 'auto';
  }, [direction]);

  const generate = async (base: Segment[], dir: string) => {
    if (!session.info || !session.format) return;
    const request = buildRequest({
      mode,
      format: session.format,
      system: prompt.body,
      segments: base,
      direction: dir,
      sampler,
      maxContext: session.info.maxContext,
    });
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setError(null);
    setSegments([...base, { who: 'ai', text: '' }]);
    const started = performance.now();
    let tokens = 0;
    let text = '';
    try {
      for await (const chunk of streamGenerate(session.info.baseUrl, request, ctrl.signal)) {
        if (!chunk.token) continue;
        tokens += 1;
        text += chunk.token;
        setSegments([...base, { who: 'ai', text: text.replace(/^\s+/, '') }]);
        window.scrollTo({ top: document.body.scrollHeight });
      }
    } catch (err) {
      if (err instanceof KoboldError) {
        setError(msg.write.lostSession);
        session.markEnded();
      } else {
        throw err;
      }
    } finally {
      const clean = text.replace(/^\s+/, '').trimEnd();
      const done: Segment[] = clean ? [...base, { who: 'ai', text: clean }] : base;
      setSegments(done);
      void persist({ segments: done });
      const seconds = (performance.now() - started) / 1000;
      if (tokens > 1 && seconds > 0) {
        const speed = tokens / seconds;
        setStat({ tokens, seconds, speed });
        session.reportSpeed(speed);
      }
      abort.current = null;
      setBusy(false);
    }
  };

  const go = () => {
    if (busy) {
      abort.current?.abort();
      return;
    }
    const text = direction.trim();
    if (mode === 'instruct') {
      if (!text) return;
      setDirection('');
      const base: Segment[] = [...segments, { who: 'me', text }];
      void generate(base, text);
    } else {
      setDirection('');
      void generate(segments, text);
    }
  };

  const addMine = () => {
    const text = direction.trim();
    if (!text) return;
    const next: Segment[] = [...segments, { who: 'me', text }];
    setSegments(next);
    void persist({ segments: next });
    setDirection('');
  };

  const regenerate = () => {
    const i = lastAiIndex(segments);
    if (i < 0 || busy) return;
    const base = segments.slice(0, i);
    void generate(base, mode === 'instruct' ? (base[base.length - 1]?.text ?? '') : '');
  };

  const finishEditing = () => {
    const cleaned = segments.filter((s) => s.text.trim());
    setSegments(cleaned);
    void persist({ segments: cleaned });
    setEditing(false);
    toast(msg.write.saved);
  };

  const copy = () => {
    const text = manuscriptText(segments);
    (navigator.clipboard
      ? navigator.clipboard.writeText(text)
      : Promise.reject(new Error('no clipboard'))
    )
      .then(() => toast(msg.write.copied))
      .catch(() => toast(msg.write.copyFailed));
  };

  const remove = async () => {
    await db.drafts.delete(draft.id);
    window.location.hash = 'drafts';
  };

  const choosePrompt = (id: string, name: string) => {
    setPromptId(id);
    setActivePrompt(id);
    void persist({ promptId: id });
    setSheet(null);
    toast(msg.prompts.nowInUse(name));
  };

  const words = wordCount(segments);
  const hasAi = lastAiIndex(segments) >= 0;
  const canGo = busy || (live && (mode === 'continue' || direction.trim().length > 0));

  return (
    <section className="view gut">
      <div className="wtop">
        <a className="icon-btn" href="#drafts" aria-label={msg.write.back}>
          <Icon name="back" />
        </a>
        <input
          className="wtitle-input"
          aria-label={msg.write.titleLabel}
          placeholder={msg.write.titlePlaceholder}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void persist({ title })}
        />
        <button
          className="icon-btn"
          type="button"
          aria-label={msg.write.managePrompt}
          onClick={() => setSheet('prompt')}
        >
          <Icon name="prompts" />
        </button>
        <button
          className="icon-btn"
          type="button"
          aria-label={msg.write.modelSettings}
          onClick={() => setSheet('settings')}
        >
          <Icon name="settings" />
        </button>
      </div>

      <div className="row">
        <span className="tag on">{prompt.name}</span>
        <span className="faint small mono">
          {msg.drafts.words(words)}
          {session.info ? ` · ${session.info.maxContext.toLocaleString('en-GB')} context` : ''}
        </span>
      </div>

      <div className="ms" aria-label={msg.write.manuscript}>
        {segments.length === 0 && <p className="empty-ms">{msg.write.empty}</p>}
        {segments.map((s, i) =>
          editing ? (
            <Grow
              key={i}
              className={`seg-edit${s.who === 'ai' ? ' ai' : ''}`}
              label={`${msg.write.manuscript} ${i + 1}`}
              value={s.text}
              onChange={(v) =>
                setSegments((cur) => cur.map((x, j) => (j === i ? { ...x, text: v } : x)))
              }
              onBlur={() => void persist({ segments })}
            />
          ) : (
            <p key={i} className={s.who === 'ai' ? 'ai' : undefined}>
              {s.text}
              {busy && i === segments.length - 1 && s.who === 'ai' && <span className="caret" />}
            </p>
          ),
        )}
      </div>

      {error && (
        <p className="err small" role="alert">
          {error}
        </p>
      )}

      <div className="acts">
        <button
          className="btn ghost sm"
          type="button"
          onClick={regenerate}
          disabled={!live || busy || !hasAi}
        >
          <Icon name="redo" size={18} />
          {msg.write.regenerate}
        </button>
        <button
          className="btn ghost sm"
          type="button"
          onClick={() => (editing ? finishEditing() : setEditing(true))}
          disabled={busy}
        >
          <Icon name="edit" size={18} />
          {editing ? msg.write.done : msg.write.edit}
        </button>
        <button
          className="btn ghost sm"
          type="button"
          onClick={copy}
          disabled={segments.length === 0}
        >
          <Icon name="copy" size={18} />
          {msg.write.copy}
        </button>
        {stat && (
          <span className="stat">{msg.write.stat(stat.tokens, stat.seconds, stat.speed)}</span>
        )}
      </div>

      {!live && (
        <div className="note">
          <Icon name="clock" size={18} />
          <p>
            {msg.write.needSession} <a href="#session">{msg.write.startSession}</a>
          </p>
        </div>
      )}

      {editing && (
        <div>
          {!confirmDelete ? (
            <button className="btn sm danger" type="button" onClick={() => setConfirmDelete(true)}>
              {msg.write.deleteDraft}
            </button>
          ) : (
            <div className="stack">
              <p className="small">{msg.write.deleteConfirm}</p>
              <div className="row">
                <button className="btn sm danger" type="button" onClick={remove}>
                  {msg.write.deleteYes}
                </button>
                <button
                  className="btn sm ghost"
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                >
                  {msg.write.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!editing && (
        <div className="composer gut">
          <div className="composer-in">
            <label htmlFor="direction" style={{ position: 'absolute', left: -9999 }}>
              {mode === 'instruct' ? msg.write.placeholderInstruct : msg.write.placeholderContinue}
            </label>
            <textarea
              ref={box}
              id="direction"
              className="input"
              rows={1}
              value={direction}
              placeholder={
                mode === 'instruct' ? msg.write.placeholderInstruct : msg.write.placeholderContinue
              }
              onChange={(e) => {
                setDirection(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canGo) go();
              }}
            />
            {mode === 'continue' && !busy && direction.trim() && (
              <button className="btn go" type="button" onClick={addMine}>
                {msg.write.addMine}
              </button>
            )}
            <button className="btn primary go" type="button" onClick={go} disabled={!canGo}>
              <Icon name={busy ? 'stop' : 'play'} size={18} />
              {busy ? msg.write.stop : mode === 'instruct' ? msg.write.rewrite : msg.write.continue}
            </button>
          </div>
        </div>
      )}

      <Sheet
        open={sheet === 'prompt'}
        onClose={() => setSheet(null)}
        title={msg.write.promptSheet}
        closeLabel={msg.write.close}
      >
        <div className="stack">
          {prompts.map((p) => (
            <button
              key={p.id}
              className="btn"
              type="button"
              style={{ justifyContent: 'space-between' }}
              onClick={() => choosePrompt(p.id, p.name)}
            >
              {p.name}
              {p.id === promptId && <span className="tag on">{msg.write.inUse}</span>}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet
        open={sheet === 'settings'}
        onClose={() => setSheet(null)}
        title={msg.settings.modelHeading}
        closeLabel={msg.write.close}
      >
        <p className="muted small">
          {session.profile ? msg.settings.modelFor(session.profile.name) : msg.settings.modelNone}
        </p>
        <SamplerControls model={session.profile?.name ?? 'default'} idPrefix="w" />
      </Sheet>
    </section>
  );
}
