import { useState } from 'react';
import { db } from '../lib/appdb';
import { displayTitle, relativeTime } from '../lib/drafts';
import { chatHref } from '../state/route';
import { useLive } from '../state/useLive';
import { msg } from '../messages';

/** The list of saved chats: open one, start a new one, or delete one. */
export function ChatList({ currentId, onPick }: { currentId: string | null; onPick: () => void }) {
  const chats = useLive(() => db.drafts.orderBy('updatedAt').reverse().toArray(), [], null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const remove = async (id: string) => {
    await db.drafts.delete(id);
    setConfirm(null);
    if (id === currentId) {
      window.location.assign('#chat');
      onPick();
    }
  };

  return (
    <div className="stack">
      <a className="btn primary" href="#chat" onClick={onPick}>
        {msg.chat.newChat}
      </a>
      {chats && chats.length === 0 && <p className="muted small">{msg.chat.noChats}</p>}
      {chats && chats.length > 0 && (
        <div className="list">
          {chats.map((c) => (
            <div
              className="item row-item"
              key={c.id}
              aria-current={c.id === currentId ? 'true' : undefined}
            >
              <a
                href={chatHref(c.id)}
                onClick={onPick}
                style={{ textDecoration: 'none', color: 'inherit', flex: 1, minWidth: 0 }}
              >
                <h3 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayTitle(c)}
                </h3>
                <span className="meta">{relativeTime(c.updatedAt)}</span>
              </a>
              {confirm === c.id ? (
                <span className="row" style={{ gap: 6, flex: 'none' }}>
                  <button className="btn sm danger" type="button" onClick={() => remove(c.id)}>
                    {msg.chat.delete}
                  </button>
                  <button className="btn sm ghost" type="button" onClick={() => setConfirm(null)}>
                    {msg.chat.cancel}
                  </button>
                </span>
              ) : (
                <button
                  className="btn sm ghost"
                  type="button"
                  aria-label={`${msg.chat.delete} ${displayTitle(c)}`}
                  onClick={() => setConfirm(c.id)}
                >
                  {msg.chat.delete}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
