import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatList } from '../components/ChatList';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { TopBar } from '../components/TopBar';
import { db } from '../lib/appdb';
import { BUILT_IN_PROMPTS, sortPrompts, type Draft, type Segment } from '../lib/db';
import { autoTitle, createDraft } from '../lib/drafts';
import { analyse, cleanUp, fixRequest } from '../lib/aitells';
import { buildChatRequest, systemWithVoice } from '../lib/generate';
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

function GearLink() {
  return (
    <a className="icon-btn only-mobile" href="#settings" aria-label={msg.chat.settings}>
      <Icon name="gear" />
    </a>
  );
}

interface Stat {
  tokens: number;
  seconds: number;
  speed: number;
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
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stat, setStat] = useState<Stat | null>(null);
  const [sheet, setSheet] = useState<'prompts' | 'chats' | null>(null);
  const [checkOverride, setCheckOverride] = useState<boolean | null>(null);
  const abort = useRef<AbortController | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const prompt = prompts.find((p) => p.id === promptId) ?? BUILT_IN_PROMPTS[0]!;
  const live = session.status === 'on' && !!session.info && !!session.format;
  const sampler = samplerFor(session.profile?.name ?? 'default', prompt.preset);
  const system = prompt.usesVoice ? systemWithVoice(prompt.body, voiceSample) : prompt.body;
  const last = messages[messages.length - 1];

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
    try {
      for await (const chunk of streamGenerate(session.info.baseUrl, request, ctrl.signal)) {
        if (!chunk.token) continue;
        tokens += 1;
        text += chunk.token;
        const shown = prefill ? prefill + text : text.replace(/^\s+/, '');
        setMessages([...base, { who: 'ai', text: shown }]);
        window.scrollTo({ top: document.body.scrollHeight });
      }
    } catch (err) {
      if (err instanceof KoboldError) {
        setError(msg.chat.lostSession);
        session.markEnded();
      } else {
        throw err;
      }
    } finally {
      const full = (prefill ? prefill + text : text.replace(/^\s+/, '')).trimEnd();
      const done: Segment[] = full ? [...base, { who: 'ai', text: full }] : base;
      setMessages(done);
      save(cid, done);
      const seconds = (clock() - started) / 1000;
      if (tokens > 1 && seconds > 0) {
        const speed = tokens / seconds;
        setStat({ tokens, seconds, speed });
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

  return (
    <>
      <TopBar
        left={
          <button
            className="icon-btn only-mobile"
            type="button"
            aria-label={msg.chat.openChats}
            onClick={() => setSheet('chats')}
          >
            <Icon name="menu" />
          </button>
        }
        title={title || msg.chat.untitled}
        subtitle={
          <a className="substatus" href={live ? '#settings' : '#setup'}>
            <span
              className={`dot ${live ? 'ok' : session.status === 'connecting' ? 'warn' : session.status === 'ended' ? 'bad' : ''}`}
            />
            <span>
              {live && session.profile
                ? msg.status.on(session.profile.name, session.speed)
                : session.status === 'ended'
                  ? msg.status.ended
                  : session.status === 'connecting'
                    ? msg.status.connecting
                    : msg.status.none}
            </span>
          </a>
        }
        right={
          <>
            <a className="icon-btn only-mobile" href="#chat" aria-label={msg.chat.newChat}>
              <Icon name="plus" />
            </a>
            <button
              className="icon-btn only-desktop"
              type="button"
              aria-label={msg.chat.exportChat}
              disabled={messages.length === 0}
              onClick={exportChat}
            >
              <Icon name="download" />
            </button>
            <GearLink />
          </>
        }
      />

      <section className="view gut chat-view">
        {!live && session.status === 'ended' && (
          <div className="card" role="status">
            <h2 style={{ fontSize: '1.1rem' }}>{msg.chat.endedTitle}</h2>
            <p className="muted small">{msg.chat.endedBody}</p>
            {session.error && (
              <p className="small" style={{ color: 'var(--bad)' }}>
                {session.error}
              </p>
            )}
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
          <div className="card">
            <h2 style={{ fontSize: '1.1rem' }}>{msg.chat.offTitle}</h2>
            <p className="muted small">{msg.chat.offBody}</p>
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
              <button className="chip" type="button" onClick={() => setSheet('prompts')}>
                {msg.chat.persona(prompt.name)}
              </button>
              <p className="muted">{msg.chat.emptyHint[kind]}</p>
            </div>
          )}
          {messages.map((m, i) =>
            m.who === 'me' ? (
              <div className="msg me" key={i}>
                <p>{m.text}</p>
              </div>
            ) : (
              <div className="msg ai" key={i}>
                <p>
                  {m.text}
                  {busy && i === messages.length - 1 && <span className="caret" />}
                </p>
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
                        {msg.chat.stat(stat.tokens, stat.seconds, stat.speed)}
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
        <div className="composer-in">
          <label htmlFor="message" style={{ position: 'absolute', left: -9999 }}>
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
          {busy ? (
            <button className="send" type="button" onClick={stop} aria-label={msg.chat.stop}>
              <Icon name="stop" size={20} />
            </button>
          ) : (
            <button
              className="send"
              type="button"
              onClick={send}
              disabled={!live || !input.trim()}
              aria-label={msg.chat.send}
            >
              <Icon name="send" size={20} />
            </button>
          )}
        </div>
        <p className="kbd-hint">{msg.chat.keys}</p>
      </div>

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
