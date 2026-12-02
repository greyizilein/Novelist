import { useState } from 'react';
import { db } from '../lib/appdb';
import { BUILT_IN_PROMPTS, newId, type Prompt, type PromptMode } from '../lib/db';
import { promptMode } from '../lib/generate';
import { useLive } from '../state/useLive';
import { useSettings } from '../state/settings';
import { useToast } from '../state/toast';
import { msg } from '../messages';

export function Prompts() {
  const prompts = useLive(() => db.prompts.toArray(), [], []);
  const { activePromptId, setActivePrompt } = useSettings();
  const toast = useToast();
  const [open, setOpen] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const ordered = [...prompts].sort((a, b) => Number(b.builtIn) - Number(a.builtIn));

  const add = async () => {
    const id = newId();
    await db.prompts.add({
      id,
      name: msg.prompts.newName,
      body: msg.prompts.newBody,
      builtIn: false,
      mode: 'continue',
    });
    setOpen(id);
  };
  const patch = (id: string, change: Partial<Prompt>) => db.prompts.update(id, change);
  const use = (p: Prompt) => {
    setActivePrompt(p.id);
    toast(msg.prompts.nowInUse(p.name));
  };
  const remove = async (p: Prompt) => {
    await db.drafts.filter((d) => d.promptId === p.id).modify({ promptId: 'storyteller' });
    await db.prompts.delete(p.id);
    if (activePromptId === p.id) setActivePrompt('storyteller');
    setConfirmDelete(false);
    setOpen(null);
  };
  const reset = async (p: Prompt) => {
    const original = BUILT_IN_PROMPTS.find((b) => b.id === p.id);
    if (original) await patch(p.id, { body: original.body, name: original.name });
    toast(msg.prompts.saved);
  };

  return (
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.prompts.eyebrow}</span>
        <h1>{msg.prompts.heading}</h1>
        <p className="muted">{msg.prompts.lead}</p>
      </div>
      <div className="list">
        {ordered.map((p) => {
          const isOpen = open === p.id;
          return (
            <div className="item" key={p.id} style={{ gap: 10 }}>
              <button
                type="button"
                className="row"
                aria-expanded={isOpen}
                onClick={() => {
                  setOpen(isOpen ? null : p.id);
                  setConfirmDelete(false);
                }}
                style={{
                  justifyContent: 'space-between',
                  width: '100%',
                  background: 'none',
                  border: 0,
                  padding: 0,
                  textAlign: 'left',
                  minHeight: 44,
                }}
              >
                <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <h3>{p.name}</h3>
                  <span className="muted small">{p.body.slice(0, 70)}…</span>
                </span>
                <span className="row" style={{ gap: 6, flex: 'none' }}>
                  <span className="tag">{p.builtIn ? msg.prompts.builtIn : msg.prompts.yours}</span>
                  {activePromptId === p.id && <span className="tag on">{msg.prompts.inUse}</span>}
                </span>
              </button>
              {isOpen && (
                <div className="stack">
                  {!p.builtIn && (
                    <div className="field">
                      <label htmlFor={`pn-${p.id}`}>{msg.prompts.name}</label>
                      <input
                        id={`pn-${p.id}`}
                        className="input"
                        defaultValue={p.name}
                        onBlur={(e) =>
                          patch(p.id, { name: e.target.value.trim() || msg.prompts.newName })
                        }
                      />
                    </div>
                  )}
                  <div className="field">
                    <label htmlFor={`pb-${p.id}`}>{msg.prompts.instruction}</label>
                    <textarea
                      id={`pb-${p.id}`}
                      className="input"
                      defaultValue={p.body}
                      onBlur={(e) => {
                        void patch(p.id, { body: e.target.value });
                        toast(msg.prompts.saved);
                      }}
                    />
                  </div>
                  {!p.builtIn && (
                    <div className="field">
                      <label htmlFor={`pm-${p.id}`}>{msg.prompts.modeLabel}</label>
                      <select
                        id={`pm-${p.id}`}
                        className="input"
                        defaultValue={promptMode(p)}
                        onChange={(e) => patch(p.id, { mode: e.target.value as PromptMode })}
                      >
                        <option value="continue">{msg.prompts.modeContinue}</option>
                        <option value="instruct">{msg.prompts.modeInstruct}</option>
                      </select>
                    </div>
                  )}
                  <div className="row">
                    <button className="btn primary sm" type="button" onClick={() => use(p)}>
                      {msg.prompts.useForNew}
                    </button>
                    {p.builtIn && (
                      <button className="btn ghost sm" type="button" onClick={() => reset(p)}>
                        {msg.prompts.reset}
                      </button>
                    )}
                    {!p.builtIn && !confirmDelete && (
                      <button
                        className="btn ghost sm danger"
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                      >
                        {msg.prompts.delete}
                      </button>
                    )}
                  </div>
                  {!p.builtIn && confirmDelete && (
                    <div className="stack">
                      <p className="small">{msg.prompts.deleteConfirm}</p>
                      <div className="row">
                        <button className="btn sm danger" type="button" onClick={() => remove(p)}>
                          {msg.prompts.delete}
                        </button>
                        <button
                          className="btn sm ghost"
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                        >
                          {msg.settings.cancel}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button className="btn" type="button" onClick={add}>
        {msg.prompts.newPrompt}
      </button>
    </section>
  );
}
