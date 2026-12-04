import { ChatList } from './ChatList';
import { Icon, Logo } from './Icon';
import { useCurrentChat } from '../state/currentChat';
import { useSession } from '../state/session';
import { msg } from '../messages';

/** The permanent left column on a computer: your chats, a new chat button, the connection and Settings. */
export function Sidebar() {
  const session = useSession();
  const current = useCurrentChat();
  const live = session.status === 'on' && !!session.profile;
  const dot =
    session.status === 'on'
      ? 'ok'
      : session.status === 'connecting'
        ? 'warn'
        : session.status === 'ended'
          ? 'bad'
          : '';
  const text =
    live && session.profile
      ? msg.status.on(session.profile.name, session.speed)
      : session.status === 'ended'
        ? msg.status.ended
        : session.status === 'connecting'
          ? msg.status.connecting
          : msg.status.none;

  return (
    <aside className="sidebar" aria-label={msg.chat.chats}>
      <a className="brand" href="#chat">
        <Logo size={28} />
        <span>{msg.appName}</span>
      </a>
      <div className="sidebar-list">
        <ChatList currentId={current} onPick={() => undefined} />
      </div>
      <div className="sidebar-foot">
        <a className="substatus" href={live ? '#settings' : '#setup'}>
          <span className={`dot ${dot}`} />
          <span>{text}</span>
        </a>
        <a className="btn sm" href="#settings">
          <Icon name="gear" size={18} />
          {msg.chat.settings}
        </a>
      </div>
    </aside>
  );
}
