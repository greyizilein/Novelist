import { Logo } from '../components/Icon';
import { markSeen } from '../state/route';
import { msg } from '../messages';

export function Welcome() {
  return (
    <section className="view gut">
      <div className="hero">
        <Logo size={56} />
        <h1>{msg.tagline}</h1>
        <p className="lead">{msg.welcome.lead}</p>
        <div className="row">
          <a className="btn primary" href="#session" onClick={markSeen}>
            {msg.welcome.cta}
          </a>
        </div>
      </div>
      <ol className="steps">
        {msg.welcome.steps.map(([title, body], i) => (
          <li key={title}>
            <span className="n">{i + 1}</span>
            <div>
              <b>{title}</b>
              <span className="muted">{body}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
