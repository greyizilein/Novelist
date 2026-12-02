import { db } from '../lib/appdb';
import { createDraft, displayTitle, relativeTime, snippet } from '../lib/drafts';
import { wordCount } from '../lib/db';
import { useLive } from '../state/useLive';
import { useSettings } from '../state/settings';
import { writeHref } from '../state/route';
import { msg } from '../messages';

export function Drafts() {
  const { activePromptId } = useSettings();
  const drafts = useLive(() => db.drafts.orderBy('updatedAt').reverse().toArray(), [], null);
  const prompts = useLive(() => db.prompts.toArray(), [], []);
  const promptName = (id: string) => prompts.find((p) => p.id === id)?.name ?? 'Storyteller';

  const start = async () => {
    const id = await createDraft(db, activePromptId);
    window.location.hash = writeHref(id).slice(1);
  };

  return (
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{msg.drafts.eyebrow}</span>
        <h1>{msg.drafts.heading}</h1>
      </div>
      <div className="row">
        <button className="btn primary" type="button" onClick={start}>
          {msg.drafts.newDraft}
        </button>
      </div>
      {drafts === null && <p className="muted">{msg.drafts.loading}</p>}
      {drafts && drafts.length === 0 && (
        <div className="empty card">
          <h2>{msg.drafts.emptyTitle}</h2>
          <p className="muted">{msg.drafts.emptyBody}</p>
          <button className="btn primary" type="button" onClick={start}>
            {msg.drafts.emptyCta}
          </button>
        </div>
      )}
      {drafts && drafts.length > 0 && (
        <div className="list">
          {drafts.map((d) => (
            <a
              key={d.id}
              className="item"
              href={writeHref(d.id)}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <h3>{displayTitle(d)}</h3>
              {snippet(d.segments) && <span className="muted small">{snippet(d.segments)}</span>}
              <span className="meta">
                <span className="tag on">{promptName(d.promptId)}</span>
                <span className="mono">{msg.drafts.words(wordCount(d.segments))}</span>
                <span>{relativeTime(d.updatedAt)}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
