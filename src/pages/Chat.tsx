import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatList } from '../components/ChatList';
import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { VoiceScreen } from '../components/VoiceScreen';
import { canDictate } from '../lib/dictation';
import { SamplerControls } from '../components/SamplerControls';
import { Sheet } from '../components/Sheet';
import { TopBar } from '../components/TopBar';
import { db } from '../lib/appdb';
import { BUILT_IN_PROMPTS, sortPrompts, type Draft, type Segment } from '../lib/db';
import { autoTitle, createDraft } from '../lib/drafts';
import { analyse, cleanUp, fixRequest } from '../lib/aitells';
import { buildChatRequest, estimateTokens, manuscriptText, systemWithVoice } from '../lib/generate';
import { KoboldError, streamGenerate } from '../lib/kobold';
import { downloadFile } from '../lib/notebook';
import { setCurrentChat } from '../state/currentChat';
import { useLive } from '../state/useLive';
import { setLastRequest } from '../state/lastRequest';
import { useSession } from '../state/session';
import { useSettings } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Chat({ id }: { id: string | null }) {
  const found = useLive(
    async () => (id ? ((await db.drafts.get(id)) ?? null) : null),
    [id],
    undefined as Draft | null | undefined,
  );
  if (id && found === undefined) return <TopBar title={msg.chat.untitled} />;
  if (id && found === null) {
    return (
      <>
        <TopBar title={msg.chat.untitled} right={<GearLink />} />
        <section className="view gut">
          <p className="muted">{msg.chat.notFound}</p>
          <a className="btn" href="#chat">
            {msg.chat.newChat}
          </a>
        </section>
      </>
    );
  }
  return <ChatView initial={id ? (found ?? null) : null} />;
}

/** Milliseconds from a steady clock. Lives outside the component because it is not a pure function. */
const clock = (): number => performance.now();

const draftKey = (id: string | null) => `ow-draft:${id ?? 'new'}`;
const readDraft = (id: string | null): string => {
  try {
    return localStorage.getItem(draftKey(id)) ?? '';
  } catch {
    return '';
  }
};
const writeDraft = (id: string | null, text: string) => {
  try {
    if (text) localStorage.setItem(draftKey(id), text);
    else localStorage.removeItem(draftKey(id));
  } catch {
    /* storage may be blocked; the draft is a convenience only */
  }
};

function GearLink() {
  return (
    <a className="icon-btn only-mobile" href="#settings" aria-label={msg.chat.settings}>
      <Icon name="gear" />
    </a>
  );
}

interface Stat {
  tokens: number;
  speed: number;
  first: number;
}

function promptKind(id: string): 'storyteller' | 'humaniser' | 'assistant' | 'other' {
  return id === 'storyteller' || id === 'humaniser' || id === 'assistant' ? id : 'other';
}

function ChatView({ initial }: { initial: Draft | null }) {
  const session = useSession();
  const { samplerFor, activePromptId, setActivePrompt, voiceSample } = useSettings();
  const toast = useToast();
  const prompts = useLive(() => db.prompts.toArray(), [], []);

  const [chatId, setChatId] = useState<string | null>(initial?.id ?? null);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [messages, setMessages] = useState<Segment[]>(initial?.segments ?? []);
  const [promptId, setPromptId] = useState(initial?.promptId ?? activePromptId);
  const [input, setInput] = useState(() => readDraft(initial?.id ?? null));
  const [waited, setWaited] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stat, setStat] = useState<Stat | null>(null);
  const [sheet, setSheet] = useState<'prompts' | 'chats' | null>(null);
  const [checkOverride, setCheckOverride] = useState<boolean | null>(null);
  const abort = useRef<AbortController | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const fileBox = useRef<HTMLInputElement>(null);
  const [voice, setVoice] = useState(false);

  const prompt = prompts.find((p) => p.id === promptId) ?? BUILT_IN_PROMPTS[0]!;
  const live = session.status === 'on' && !!session.info && !!session.format;
  const sampler = samplerFor(session.profile?.name ?? 'default', prompt.preset);
  const system = prompt.usesVoice ? systemWithVoice(prompt.body, voiceSample) : prompt.body;
  const last = messages[messages.length - 1];
  const waiting = busy && last?.who === 'ai' && last.text === '';
  const rich = promptKind(promptId) === 'assistant';
  const used = estimateTokens(system) + estimateTokens(manuscriptText(messages));

  // Count the seconds while the model reads the conversation before its first word.
  useEffect(() => {
    if (!waiting) return;
    const t0 = clock();
    const tick = setInterval(() => setWaited(Math.floor((clock() - t0) / 1000)), 500);
    return () => {
      clearInterval(tick);
      setWaited(0);
    };
  }, [waiting]);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    setCurrentChat(chatId);
    return () => setCurrentChat(null);
  }, [chatId]);

  // Esc stops a reply that is being written.
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && abort.current?.abort();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy]);

  // The text box grows while typing; give it back its normal height once it is emptied.
  useEffect(() => {
    if (!input && box.current) box.current.style.height = 'auto';
  }, [input]);

  // Keep what is typed but not sent, so a reload or a lost tab does not lose it.
  useEffect(() => {
    writeDraft(chatId, input);
  }, [chatId, input]);

  const save = useCallback(
    (cid: string, segments: Segment[]) =>
      db.drafts.update(cid, { segments, updatedAt: Date.now() }),
    [],
  );

  const generate = async (base: Segment[], prefill: string, cid: string) => {
    if (!session.info || !session.format) return;
    const request = buildChatRequest({
      format: session.format,
      system,
      messages: base,
      prefill,
      sampler,
      maxContext: session.info.maxContext,
    });
    setLastRequest({
      prompt: request.prompt,
      maxLength: request.maxLength,
      temperature: request.temperature,
      minP: request.minP,
    });
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setError(null);
    setMessages([...base, { who: 'ai', text: prefill }]);
    const started = clock();
    let tokens = 0;
    let text = '';
    let first = 0;
    let frame = 0;
    let lastSave = started;
    const shownNow = () => (prefill ? prefill + text : text.replace(/^\s+/, ''));
    // Redraw at most once per screen refresh, however fast the tokens arrive.
    const flush = () => {
      frame = 0;
      setMessages([...base, { who: 'ai', text: shownNow() }]);
      window.scrollTo({ top: document.body.scrollHeight });
    };
    try {
      for await (const chunk of streamGenerate(session.info.baseUrl, request, ctrl.signal)) {
        if (!chunk.token) continue;
        if (tokens === 0) first = (clock() - started) / 1000;
        tokens += 1;
        text += chunk.token;
        if (!frame) frame = requestAnimationFrame(flush);
        // Save a partial reply now and then, so a crash or closed tab keeps most of it.
        if (clock() - lastSave > 2000) {
          lastSave = clock();
          void save(cid, [...base, { who: 'ai', text: shownNow() }]);
        }
      }
    } catch (err) {
      if (err instanceof KoboldError) {
        setError(msg.chat.lostSession);
        session.markEnded();
      } else {
        throw err;
      }
    } finally {
      if (frame) cancelAnimationFrame(frame);
      const full = shownNow().trimEnd();
      const done: Segment[] = full ? [...base, { who: 'ai', text: full }] : base;
      setMessages(done);
      void save(cid, done);
      const seconds = (clock() - started) / 1000;
      if (tokens > 1 && seconds > 0) {
        const speed = tokens / seconds;
        setStat({ tokens, speed, first });
        session.reportSpeed(speed);
      }
      abort.current = null;
      setBusy(false);
    }
  };

  const sendText = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy || !live) return;
    const base: Segment[] = [...messages, { who: 'me', text }];
    setMessages(base);
    let cid = chatId;
    if (!cid) {
      const name = autoTitle(text);
      cid = await createDraft(db, promptId, base, name);
      setChatId(cid);
      setTitle(name);
      // Not a navigation: the screen stays as it is, but a reload or a shared link opens this chat.
      window.history.replaceState(null, '', `#chat/${cid}`);
    } else {
      save(cid, base);
    }
    void generate(base, '', cid);
  };

  const send = () => {
    const text = input;
    if (!text.trim() || busy || !live) return;
    setInput('');
    writeDraft(chatId, '');
    void sendText(text);
  };

  const showCheck = checkOverride ?? promptId === 'humaniser';

  const applyCleanUp = async () => {
    if (!chatId || last?.who !== 'ai') return;
    const { text, changes } = cleanUp(last.text);
    if (changes === 0) {
      toast(msg.chat.nothingToClean);
      return;
    }
    const next: Segment[] = [...messages.slice(0, -1), { who: 'ai', text }];
    setMessages(next);
    await save(chatId, next);
    toast(msg.chat.cleanedUp(changes));
  };

  const exportChat = () => {
    if (messages.length === 0) return;
    const lines = [`# ${title || msg.chat.untitled}`, ''];
    for (const m of messages)
      lines.push(`**${m.who === 'me' ? msg.chat.you : prompt.name}**`, '', m.text, '');
    const name =
      (title || 'chat')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'chat';
    downloadFile(`${name}.md`, 'text/markdown', lines.join('\n'));
    toast(msg.chat.exportedChat);
  };

  const stop = () => abort.current?.abort();

  // A plain text file becomes the start of the message, so a draft can be pasted in without copying.
  const attachFile = async (file: File | undefined) => {
    if (!file) return;
    if (fileBox.current) fileBox.current.value = '';
    if (file.size > 400_000) {
      toast(msg.chat.fileTooBig);
      return;
    }
    const text = await file.text();
    setInput((v) => (v ? `${v}\n\n${text}` : text));
    toast(msg.chat.attached(file.name));
  };

  const regenerate = () => {
    if (!chatId || busy || last?.who !== 'ai') return;
    void generate(messages.slice(0, -1), '', chatId);
  };

  const carryOn = () => {
    if (!chatId || busy || last?.who !== 'ai') return;
    void generate(messages.slice(0, -1), last.text, chatId);
  };

  const copy = (text: string) => {
    (navigator.clipboard
      ? navigator.clipboard.writeText(text)
      : Promise.reject(new Error('no clipboard'))
    )
      .then(() => toast(msg.chat.copied))
      .catch(() => toast(msg.chat.copyFailed));
  };

  const choosePrompt = (id: string, name: string) => {
    setPromptId(id);
    setActivePrompt(id);
    if (chatId) void db.drafts.update(chatId, { promptId: id });
    setSheet(null);
    toast(msg.prompts.nowInUse(name));
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // On a computer Enter sends and Shift+Enter adds a line. On a phone Enter always adds a line.
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) {
      e.preventDefault();
      send();
    }
  };

  const kind = promptKind(promptId);
  const statusText =
    live && session.profile
      ? msg.status.on(session.profile.name, session.speed)
      : session.status === 'ended'
        ? msg.status.ended
        : session.status === 'connecting'
          ? msg.status.connecting
          : msg.status.none;

  return (
    <>
      <TopBar
        left={
          <a className="round only-mobile" href="#settings" aria-label={msg.chat.settings}>
            <Icon name="gear" />
          </a>
        }
        title={messages.length === 0 ? '' : title || msg.chat.untitled}
        subtitle={
          messages.length === 0 ? null : (
            <a className="substatus" href={live ? '#settings' : '#setup'}>
              <span
                className={`dot ${live ? 'ok' : session.status === 'connecting' ? 'warn' : session.status === 'ended' ? 'bad' : ''}`}
              />
              <span>{statusText}</span>
            </a>
          )
        }
        right={
          <>
            <button
              className="round only-mobile"
              type="button"
              aria-label={msg.chat.openChats}
              onClick={() => setSheet('chats')}
            >
              <Icon name="history" />
            </button>
            <button
              className="round only-desktop"
              type="button"
              aria-label={msg.chat.exportChat}
              disabled={messages.length === 0}
              onClick={exportChat}
            >
              <Icon name="download" />
            </button>
          </>
        }
      />

      <section className="view gut chat-view">
        {!live && session.status === 'ended' && (
          <div className="notice bad" role="status">
            <h2>{msg.chat.endedTitle}</h2>
            <p>{msg.chat.endedBody}</p>
            {session.error && <p className="err">{session.error}</p>}
            <div className="row">
              <button className="btn primary" type="button" onClick={() => void session.retry()}>
                {msg.chat.retry}
              </button>
              <a className="btn" href="#setup">
                {msg.chat.offCta}
              </a>
            </div>
          </div>
        )}
        {!live && session.status !== 'ended' && (
          <div className="notice">
            <h2>{msg.chat.offTitle}</h2>
            <p>{msg.chat.offBody}</p>
            <div>
              <a className="btn primary" href="#setup">
                {msg.chat.offCta}
              </a>
            </div>
          </div>
        )}

        <div className="chat" role="log" aria-label={msg.chat.chats}>
          {messages.length === 0 && (
            <div className="chat-empty">
              <p className="greeting">{msg.chat.greeting}</p>
              <h2 className="hero-title">{msg.chat.askTitle}</h2>
              <p className="sr-only">{msg.chat.emptyHint[kind]}</p>
            </div>
          )}
          {messages.map((m, i) =>
            m.who === 'me' ? (
              <div className="msg me" key={i}>
                <span className="who">{msg.chat.you}</span>
                <p>{m.text}</p>
              </div>
            ) : (
              <div className="msg ai" key={i}>
                <span className="who">{prompt.name}</span>
                {m.text === '' ? (
                  <p className="muted thinking">
                    {waited > 1 ? msg.chat.thinkingFor(waited) : msg.chat.thinking}
                  </p>
                ) : (
                  <Markdown text={m.text} rich={rich} />
                )}
                {busy && i === messages.length - 1 && m.text !== '' && <span className="caret" />}
                {!(busy && i === messages.length - 1) && (
                  <div className="acts">
                    <button className="btn ghost sm" type="button" onClick={() => copy(m.text)}>
                      <Icon name="copy" size={18} />
                      {msg.chat.copy}
                    </button>
                    {i === messages.length - 1 && (
                      <>
                        <button
                          className="btn ghost sm"
                          type="button"
                          onClick={regenerate}
                          disabled={!live}
                        >
                          <Icon name="redo" size={18} />
                          {msg.chat.regenerate}
                        </button>
                        <button
                          className="btn ghost sm"
                          type="button"
                          onClick={carryOn}
                          disabled={!live}
                        >
                          <Icon name="play" size={18} />
                          {msg.chat.continue}
                        </button>
                        <button
                          className="btn ghost sm"
                          type="button"
                          aria-pressed={showCheck}
                          onClick={() => setCheckOverride(!showCheck)}
                        >
                          <Icon name="edit" size={18} />
                          {msg.chat.check}
                        </button>
                      </>
                    )}
                    {i === messages.length - 1 && stat && (
                      <span className="stat">
                        {msg.chat.stat(stat.tokens, stat.speed, stat.first)}
                      </span>
                    )}
                  </div>
                )}
                {i === messages.length - 1 && showCheck && !busy && (
                  <StyleCheck
                    text={m.text}
                    live={live}
                    onClean={() => void applyCleanUp()}
                    onFix={(ask) => void sendText(ask)}
                  />
                )}
              </div>
            ),
          )}
        </div>

        {error && (
          <p className="err small" role="alert">
            {error}
          </p>
        )}
      </section>

      <div className="composer gut">
        <div className="frame">
          <div className="frame-top">
            <span className="frame-model">
              {live && session.profile ? (
                <>
                  <b>{session.profile.name}</b>
                  {session.speed ? <span> {Math.round(session.speed)} tok/s</span> : null}
                </>
              ) : (
                <b>{statusText}</b>
              )}
            </span>
            <a className="frame-link" href={live ? '#setup/change' : '#setup'}>
              {live ? msg.chat.switchModel : msg.chat.connect}
            </a>
          </div>
          <div className="frame-in">
            <label htmlFor="message" className="sr-only">
              {msg.chat.inputLabel}
            </label>
            <textarea
              ref={box}
              id="message"
              className="input"
              rows={1}
              value={input}
              disabled={!live}
              placeholder={live ? msg.chat.placeholder : msg.chat.placeholderOff}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
              }}
              onKeyDown={onKey}
            />
            <div className="frame-tools">
              <button
                className="tool"
                type="button"
                aria-label={msg.chat.persona(prompt.name)}
                title={msg.chat.persona(prompt.name)}
                onClick={() => setSheet('prompts')}
              >
                <Icon name="plus" size={20} />
              </button>
              <button
                className="tool"
                type="button"
                aria-label={msg.chat.attach}
                title={msg.chat.attach}
                onClick={() => fileBox.current?.click()}
              >
                <Icon name="clip" size={20} />
              </button>
              <input
                ref={fileBox}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                hidden
                onChange={(e) => void attachFile(e.target.files?.[0])}
              />
              {canDictate() && (
                <button
                  className="tool"
                  type="button"
                  aria-label={msg.chat.dictate}
                  title={msg.chat.dictate}
                  disabled={!live}
                  onClick={() => setVoice(true)}
                >
                  <Icon name="mic" size={20} />
                </button>
              )}
              <span className="grow" />
              {busy ? (
                <button className="send" type="button" onClick={stop} aria-label={msg.chat.stop}>
                  <Icon name="stop" size={18} />
                </button>
              ) : (
                <button
                  className="send"
                  type="button"
                  onClick={send}
                  disabled={!live || !input.trim()}
                  aria-label={msg.chat.send}
                >
                  <Icon name="spark" size={20} />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="kbd-hint">
          {msg.chat.keys}
          {live && session.info && used > 0 && (
            <span className="ctx"> · {msg.chat.context(used, session.info.maxContext)}</span>
          )}
        </p>
      </div>

      {voice && (
        <VoiceScreen
          onDone={(t) => {
            setVoice(false);
            if (t) setInput((v) => (v ? `${v} ${t}` : t));
          }}
          onCancel={() => setVoice(false)}
        />
      )}

      <aside className="params" aria-label={msg.chat.params}>
        <h2>{msg.chat.params}</h2>
        <div className="field">
          <label htmlFor="dock-prompt">{msg.chat.promptLabel}</label>
          <select
            id="dock-prompt"
            className="input"
            value={promptId}
            onChange={(e) => {
              const p = prompts.find((x) => x.id === e.target.value);
              if (p) choosePrompt(p.id, p.name);
            }}
          >
            {sortPrompts(prompts).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <SamplerControls model={session.profile?.name ?? 'default'} idPrefix="dock" />
      </aside>

      <Sheet
        open={sheet === 'chats'}
        onClose={() => setSheet(null)}
        title={msg.chat.chats}
        closeLabel={msg.chat.close}
      >
        <ChatList currentId={chatId} onPick={() => setSheet(null)} />
      </Sheet>
      <Sheet
        open={sheet === 'prompts'}
        onClose={() => setSheet(null)}
        title={msg.chat.pickPrompt}
        closeLabel={msg.chat.close}
      >
        <div className="stack">
          {sortPrompts(prompts).map((p) => (
            <button
              key={p.id}
              className="btn"
              type="button"
              style={{ justifyContent: 'space-between' }}
              onClick={() => choosePrompt(p.id, p.name)}
            >
              {p.name}
              {p.id === promptId && <span className="tag on">{msg.chat.inUse}</span>}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}

function StyleCheck({
  text,
  live,
  onClean,
  onFix,
}: {
  text: string;
  live: boolean;
  onClean: () => void;
  onFix: (request: string) => void;
}) {
  const report = analyse(text);
  return (
    <div className="check" role="region" aria-label={msg.chat.check}>
      <p className={`check-score ${report.level}`}>
        {msg.chat.checkScore(report.score, msg.chat.checkLevels[report.level])}
      </p>
      {report.tells.length === 0 ? (
        <p className="muted small">{msg.chat.checkClean}</p>
      ) : (
        <ul className="check-list">
          {report.tells.map((t) => (
            <li key={t.id}>
              <b>{t.label}.</b> {t.detail}
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <button className="btn sm" type="button" onClick={onClean}>
          {msg.chat.cleanUp}
        </button>
        <button
          className="btn sm"
          type="button"
          disabled={!live}
          onClick={() => onFix(fixRequest(report))}
        >
          {msg.chat.fixWithModel}
        </button>
      </div>
      <p className="hint">{msg.chat.checkNote}</p>
    </div>
  );
}
