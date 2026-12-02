import { useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { useSession } from '../state/session';
import { FORMATS, type FormatId } from '../lib/formats';
import { COLAB_URL } from '../lib/notebook';
import { msg } from '../messages';

export function Session() {
  const s = useSession();
  const heading =
    s.status === 'on'
      ? msg.session.headingOn
      : s.status === 'ended'
        ? msg.session.headingEnded
        : s.status === 'connecting'
          ? msg.session.headingConnecting
          : msg.session.headingNone;

  return (
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.session.eyebrow}</span>
        <h1>{heading}</h1>
      </div>
      {s.status === 'on' && <Connected />}
      {s.status === 'ended' && <Ended />}
      {(s.status === 'none' || s.status === 'connecting') && <NotConnected />}
    </section>
  );
}

function NotConnected() {
  const s = useSession();
  const [link, setLink] = useState('');
  const busy = s.status === 'connecting';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void s.connectTo(link);
  };
  return (
    <div className="stack" style={{ gap: 24 }}>
      <ol className="steps">
        {msg.session.steps.map(([title, body], i) => (
          <li key={title}>
            <span className="n">{i + 1}</span>
            <div className="stack" style={{ gap: 8 }}>
              <div>
                <b>{title}</b>
                <span className="muted">{body}</span>
              </div>
              {i === 0 && (
                <div className="row">
                  <a
                    className="btn primary sm"
                    href={COLAB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {msg.session.openColab}
                  </a>
                  <a className="btn ghost sm" href="#notebook">
                    {msg.session.chooseModel}
                  </a>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="link">{msg.session.pasteLabel}</label>
          <input
            id="link"
            className="input mono"
            style={{ fontSize: '.9rem' }}
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={msg.session.pastePlaceholder}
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
        <button className="btn primary" type="submit" disabled={busy || !link.trim()}>
          {busy ? msg.status.connecting : msg.session.connect}
        </button>
      </form>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.session.freeNote}</p>
      </div>
    </div>
  );
}

function Connected() {
  const s = useSession();
  if (!s.info || !s.profile || !s.format) return null;
  const formatLabel = FORMATS[s.format].label;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.2rem' }}>{s.profile.name}</h2>
          <span className="tag on">{msg.session.connected}</span>
        </div>
        <p className="muted small mono" style={{ overflowWrap: 'anywhere' }}>
          {s.info.model}
        </p>
        <dl className="kv">
          <dt>{msg.session.kvFormat}</dt>
          <dd>
            {s.profile.known
              ? msg.session.formatAuto(formatLabel)
              : msg.session.formatUnknown(formatLabel)}
          </dd>
          <dt>{msg.session.kvContext}</dt>
          <dd>{msg.session.contextValue(s.info.maxContext)}</dd>
          <dt>{msg.session.kvSpeed}</dt>
          <dd>{s.speed > 0 ? `${Math.round(s.speed)} tok/s` : 'after your first reply'}</dd>
        </dl>
        {!s.profile.known && (
          <div className="field">
            <label htmlFor="fmt">{msg.session.unknownModelHelp}</label>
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
      <div className="row">
        <a className="btn primary" href="#drafts">
          {msg.session.startWriting}
        </a>
        <button className="btn ghost" type="button" onClick={s.disconnect}>
          {msg.session.disconnect}
        </button>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.session.liveNote}</p>
      </div>
      <div className="note">
        <Icon name="clock" size={18} />
        <p>{msg.session.saveHours}</p>
      </div>
    </div>
  );
}

function Ended() {
  const s = useSession();
  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="card">
        <p>{msg.session.endedBody}</p>
        <p className="muted">{msg.session.endedSafe}</p>
      </div>
      <div className="row">
        <button className="btn primary" type="button" onClick={s.disconnect}>
          {msg.session.startNew}
        </button>
      </div>
    </div>
  );
}
