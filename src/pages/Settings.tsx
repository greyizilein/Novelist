import { useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PromptsSection } from '../components/PromptsSection';
import { SamplerControls } from '../components/SamplerControls';
import { TopBar } from '../components/TopBar';
import { db } from '../lib/appdb';
import { deleteEverything, exportAll, importAll } from '../lib/db';
import { FORMATS, type FormatId } from '../lib/formats';
import { downloadFile } from '../lib/notebook';
import { useLastRequest } from '../state/lastRequest';
import { useSession } from '../state/session';
import { useSettings, type Theme } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Settings() {
  return (
    <>
      <TopBar
        left={
          <a className="icon-btn" href="#chat" aria-label={msg.settings.back}>
            <Icon name="back" />
          </a>
        }
        title={msg.settings.heading}
      />
      <section className="view gut settings">
        <Connection />
        <PromptsSection />
        <Voice />
        <ModelSettings />
        <Look />
        <YourData />
        <Advanced />
      </section>
    </>
  );
}

function Connection() {
  const s = useSession();
  const on = s.status === 'on' && s.info && s.profile && s.format;
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.connectionHeading}</h2>
        <span className={`tag${on ? ' on' : ''}`}>
          {on
            ? s.profile!.name
            : s.status === 'ended'
              ? msg.status.ended
              : msg.settings.notConnected}
        </span>
      </div>
      {on && (
        <>
          <p className="muted small mono" style={{ overflowWrap: 'anywhere' }}>
            {s.info!.model}
          </p>
          <dl className="kv">
            <dt>{msg.settings.kvFormat}</dt>
            <dd>
              {s.profile!.known
                ? msg.settings.formatAuto(FORMATS[s.format!].label)
                : msg.settings.formatUnknown(FORMATS[s.format!].label)}
            </dd>
            <dt>{msg.settings.kvContext}</dt>
            <dd>{msg.settings.contextValue(s.info!.maxContext)}</dd>
            <dt>{msg.settings.kvSpeed}</dt>
            <dd>{s.speed > 0 ? `${Math.round(s.speed)} tok/s` : msg.settings.speedLater}</dd>
          </dl>
          {!s.profile!.known && (
            <div className="field">
              <label htmlFor="fmt">{msg.settings.unknownModelHelp}</label>
              <select
                id="fmt"
                className="input"
                value={s.format!}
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
        </>
      )}
      <div className="row">
        {on ? (
          <>
            <a className="btn sm" href="#setup/change">
              {msg.settings.changeModel}
            </a>
            <button className="btn sm ghost" type="button" onClick={s.disconnect}>
              {msg.settings.disconnect}
            </button>
          </>
        ) : (
          <>
            {s.status === 'ended' && (
              <button className="btn primary sm" type="button" onClick={() => void s.retry()}>
                {msg.settings.retry}
              </button>
            )}
            <a className={`btn sm${s.status === 'ended' ? '' : ' primary'}`} href="#setup">
              {msg.settings.setUp}
            </a>
          </>
        )}
      </div>
      {on && <p className="muted small">{msg.settings.saveHours}</p>}
    </div>
  );
}

function Voice() {
  const { voiceSample, setVoiceSample } = useSettings();
  const toast = useToast();
  const [text, setText] = useState(voiceSample);
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="card">
      <h2 style={{ fontSize: '1.1rem' }}>{msg.voice.heading}</h2>
      <p className="muted small">{msg.voice.lead}</p>
      <div className="field">
        <label htmlFor="voice">{msg.voice.label}</label>
        <textarea
          id="voice"
          className="input"
          style={{ minHeight: 160 }}
          placeholder={msg.voice.placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            if (text !== voiceSample) {
              setVoiceSample(text);
              toast(msg.voice.saved);
            }
          }}
        />
      </div>
      <p className="hint">
        {msg.voice.words(count)}
        {count > 0 && count < 120 ? ` · ${msg.voice.short}` : ''}
      </p>
      {text && (
        <div>
          <button
            className="btn sm ghost"
            type="button"
            onClick={() => {
              setText('');
              setVoiceSample('');
            }}
          >
            {msg.voice.clear}
          </button>
        </div>
      )}
    </div>
  );
}

function ModelSettings() {
  const s = useSession();
  return (
    <div className="card">
      <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.modelHeading}</h2>
      <p className="muted small">
        {s.profile ? msg.settings.modelFor(s.profile.name) : msg.settings.modelNone}
      </p>
      <SamplerControls model={s.profile?.name ?? 'default'} idPrefix="opt" />
    </div>
  );
}

function Look() {
  const { theme, setTheme } = useSettings();
  return (
    <div className="card">
      <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.lookHeading}</h2>
      <div className="seg" role="group" aria-label="Theme" style={{ alignSelf: 'flex-start' }}>
        {(
          [
            ['dark', msg.settings.dark],
            ['light', msg.settings.light],
            ['system', msg.settings.system],
          ] as [Theme, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function YourData() {
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);

  const doExport = async () => {
    const data = await exportAll(db);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`offline-writer-${stamp}.json`, 'application/json', JSON.stringify(data, null, 2));
    toast(msg.settings.exported(data.drafts.length));
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const counts = await importAll(db, JSON.parse(await f.text()));
      toast(msg.settings.imported(counts.drafts, counts.prompts));
    } catch {
      toast(msg.settings.importFailed);
    }
    if (file.current) file.current.value = '';
  };
  const doDelete = async () => {
    await deleteEverything(db);
    setConfirm(false);
    toast(msg.settings.deleted);
  };

  return (
    <div className="card">
      <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.dataHeading}</h2>
      <p className="muted small">{msg.settings.dataNote}</p>
      <div className="row">
        <button className="btn sm" type="button" onClick={doExport}>
          {msg.settings.exportAll}
        </button>
        <button className="btn sm" type="button" onClick={() => file.current?.click()}>
          {msg.settings.importFile}
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label={msg.settings.importFile}
          onChange={(e) => void doImport(e.target.files?.[0])}
        />
      </div>
      {!confirm ? (
        <div>
          <button className="btn sm danger" type="button" onClick={() => setConfirm(true)}>
            {msg.settings.deleteAll}
          </button>
        </div>
      ) : (
        <div className="stack">
          <p className="small">{msg.settings.deleteConfirm}</p>
          <div className="row">
            <button className="btn sm danger" type="button" onClick={doDelete}>
              {msg.settings.deleteYes}
            </button>
            <button className="btn sm ghost" type="button" onClick={() => setConfirm(false)}>
              {msg.settings.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Advanced() {
  const last = useLastRequest();
  return (
    <div className="card">
      <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.advancedHeading}</h2>
      <details className="more">
        <summary>{msg.settings.lastPromptSummary}</summary>
        <div className="stack">
          <p className="muted small">{msg.settings.lastPromptNote}</p>
          {last ? (
            <>
              <p className="small mono faint">
                temperature {last.temperature} · min-p {last.minP} · up to {last.maxLength} tokens
              </p>
              <pre className="code" data-testid="last-request">
                {last.prompt}
              </pre>
            </>
          ) : (
            <p className="muted small">{msg.settings.lastPromptNone}</p>
          )}
        </div>
      </details>
    </div>
  );
}
