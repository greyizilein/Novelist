import { useEffect, useRef, useState } from 'react';
import { startDictation, type Dictation } from '../lib/dictation';
import { Icon } from './Icon';
import { msg } from '../messages';

/** Full-screen dictation: a glowing orb while listening. Back keeps what was heard, the cross throws it away. */
export function VoiceScreen({
  onDone,
  onCancel,
}: {
  onDone: (text: string) => void;
  onCancel: () => void;
}) {
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const heardRef = useRef('');
  const session = useRef<Dictation | null>(null);

  const begin = () => {
    session.current = startDictation(
      (t) => {
        heardRef.current = t;
        setHeard(t);
      },
      () => setListening(false),
    );
    setListening(!!session.current);
  };

  useEffect(() => {
    begin();
    return () => session.current?.stop();
  }, []);

  const toggle = () => {
    if (listening) session.current?.stop();
    else begin();
  };

  return (
    <div className="voice" role="dialog" aria-modal="true" aria-label={msg.dictation.title}>
      <button
        className="round"
        type="button"
        aria-label={msg.dictation.keep}
        onClick={() => onDone(heardRef.current)}
      >
        <Icon name="back" />
      </button>
      <div className={`orb ${listening ? 'live' : ''}`} aria-hidden="true" />
      <p className="voice-text" aria-live="polite">
        {heard || (listening ? msg.dictation.listening : msg.dictation.paused)}
      </p>
      <div className="voice-bar">
        <button
          className="round"
          type="button"
          aria-label={listening ? msg.dictation.pause : msg.dictation.resume}
          aria-pressed={listening}
          onClick={toggle}
        >
          <Icon name="mic" />
        </button>
        <button
          className="round"
          type="button"
          aria-label={msg.dictation.discard}
          onClick={onCancel}
        >
          <Icon name="close" />
        </button>
      </div>
    </div>
  );
}
