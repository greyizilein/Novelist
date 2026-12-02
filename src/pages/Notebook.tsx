import { useState } from 'react';
import { Icon } from '../components/Icon';
import {
  COLAB_URL,
  MODEL_CHOICES,
  downloadFile,
  patchNotebook,
  type NotebookJson,
} from '../lib/notebook';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Notebook() {
  const toast = useToast();
  const [model, setModel] = useState<string>(MODEL_CHOICES[0].id);
  const [other, setOther] = useState('');
  const [context, setContext] = useState(8192);
  const isOther = model.startsWith('Other');
  const note = MODEL_CHOICES.find((m) => m.id === model)?.note;

  const download = async () => {
    try {
      const res = await fetch('/Offline_Writer.ipynb');
      if (!res.ok) throw new Error('missing');
      const nb = patchNotebook((await res.json()) as NotebookJson, {
        model,
        otherLink: isOther ? other : '',
        context,
        appUrl: window.location.origin,
      });
      downloadFile('Offline_Writer.ipynb', 'application/json', JSON.stringify(nb, null, 1));
      toast(msg.notebook.downloaded);
    } catch {
      toast(msg.notebook.downloadFailed);
    }
  };

  return (
    <section className="view gut">
      <div className="head">
        <a className="muted small" href="#session">
          ← {msg.notebook.back}
        </a>
        <h1>{msg.notebook.heading}</h1>
        <p className="muted">{msg.notebook.lead}</p>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem' }}>{msg.notebook.quickHeading}</h2>
        <p className="muted small">{msg.notebook.quickBody}</p>
        <a className="btn primary" href={COLAB_URL} target="_blank" rel="noopener noreferrer">
          {msg.notebook.openColab}
        </a>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.1rem' }}>{msg.notebook.customHeading}</h2>
        <p className="muted small">{msg.notebook.customBody}</p>
        <div className="field">
          <label htmlFor="nb-model">{msg.notebook.modelLabel}</label>
          <select
            id="nb-model"
            className="input"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {MODEL_CHOICES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </select>
          {note && <span className="hint">{note}</span>}
        </div>
        {isOther && (
          <div className="field">
            <label htmlFor="nb-other">{msg.notebook.otherLabel}</label>
            <input
              id="nb-other"
              className="input mono"
              style={{ fontSize: '.85rem' }}
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder={msg.notebook.otherPlaceholder}
              value={other}
              onChange={(e) => setOther(e.target.value)}
            />
          </div>
        )}
        <div className="field">
          <label htmlFor="nb-ctx">{msg.notebook.contextLabel}</label>
          <select
            id="nb-ctx"
            className="input"
            value={context}
            onChange={(e) => setContext(Number(e.target.value))}
          >
            {[4096, 8192, 16384].map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString('en-GB')}
              </option>
            ))}
          </select>
        </div>
        <button className="btn" type="button" onClick={download}>
          {msg.notebook.download}
        </button>
      </div>

      <div className="note">
        <Icon name="clock" size={18} />
        <p>
          {msg.notebook.gpuNote} {msg.notebook.dataNote}
        </p>
      </div>
    </section>
  );
}
