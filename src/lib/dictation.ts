/** Speech to text through the browser's own recogniser. Not every browser has one, so ask before showing a microphone. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type Ctor = new () => Recognition;

function ctor(): Ctor | undefined {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const canDictate = (): boolean => !!ctor();

export interface Dictation {
  stop(): void;
}

/** Starts listening. `onText` gets everything heard so far; `onEnd` runs once when listening stops. */
export function startDictation(
  onText: (text: string) => void,
  onEnd: () => void,
): Dictation | null {
  const Rec = ctor();
  if (!Rec) return null;
  const rec = new Rec();
  rec.lang = navigator.language || 'en-GB';
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (e) => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i]![0]!.transcript;
    onText(text.trim());
  };
  rec.onend = onEnd;
  rec.onerror = onEnd;
  try {
    rec.start();
  } catch {
    return null;
  }
  return { stop: () => rec.stop() };
}
