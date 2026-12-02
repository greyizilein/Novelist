import { msg } from '../messages';

export function Placeholder({ eyebrow, what }: { eyebrow: string; what: string }) {
  return (
    <section className="view gut">
      <div className="head">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{msg.placeholder.title(what)}</h1>
      </div>
      <p className="muted">{msg.placeholder.body}</p>
    </section>
  );
}
