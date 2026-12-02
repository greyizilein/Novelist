import { useSession } from '../state/session';
import { msg } from '../messages';

export function StatusPill() {
  const s = useSession();
  const dot =
    s.status === 'on'
      ? 'ok'
      : s.status === 'ended'
        ? 'bad'
        : s.status === 'connecting'
          ? 'warn'
          : '';
  const text =
    s.status === 'on' && s.profile
      ? msg.status.on(s.profile.name, s.speed)
      : s.status === 'ended'
        ? msg.status.ended
        : s.status === 'connecting'
          ? msg.status.connecting
          : msg.status.none;
  return (
    <a className="pill" href="#session" aria-live="polite">
      <span className={`dot ${dot}`} />
      <span className="t">{text}</span>
    </a>
  );
}
