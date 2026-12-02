import { useRef, useState } from 'react';
import { db } from '../lib/appdb';
import { deleteEverything, exportAll, importAll } from '../lib/db';
import { downloadFile } from '../lib/notebook';
import { PromptsSection } from '../components/PromptsSection';
import { SamplerControls } from '../components/SamplerControls';
import { useSession } from '../state/session';
import { useSettings, type Theme } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Settings() {
  const session = useSession();
  const { theme, setTheme } = useSettings();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);
  const modelKey = session.profile?.name ?? 'default';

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
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.settings.eyebrow}</span>
        <h1>{msg.settings.heading}</h1>
      </div>

      <PromptsSection />

      <div className="card">
        <h2 style={{ fontSize: '1.1rem' }}>{msg.settings.modelHeading}</h2>
        <p className="muted small">
          {session.profile ? msg.settings.modelFor(session.profile.name) : msg.settings.modelNone}
        </p>
        <SamplerControls model={modelKey} idPrefix="opt" />
      </div>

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
    </section>
  );
}
