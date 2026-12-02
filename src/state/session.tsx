import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { BadLinkError, normalizeBaseUrl, readConnectParam } from '../lib/link';
import { connect as connectToKobold, getPerf, KoboldError, type SessionInfo } from '../lib/kobold';
import { detectProfile, type ModelProfile } from '../lib/profiles';
import type { FormatId } from '../lib/formats';
import { safeStorage } from '../lib/storage';
import { msg } from '../messages';

type Status = 'none' | 'connecting' | 'on' | 'ended';

interface SessionState {
  status: Status;
  info: SessionInfo | null;
  profile: ModelProfile | null;
  format: FormatId | null;
  speed: number;
  connectedAt: number | null;
  error: string | null;
}

interface SessionApi extends SessionState {
  connectTo(input: string): Promise<void>;
  disconnect(): void;
  setFormat(format: FormatId): void;
  /** The writing screen calls this when a request fails because the session is gone. */
  markEnded(): void;
  reportSpeed(tokensPerSecond: number): void;
}

const STORAGE_KEY = 'ow.session';
const DEFAULT_POLL_MS = 15000;
/** Test hook: end-to-end tests shorten the check interval through this storage key. */
const pollMs = () => Number(safeStorage.get('ow.pollMs')) || DEFAULT_POLL_MS;
const initial: SessionState = {
  status: 'none',
  info: null,
  profile: null,
  format: null,
  speed: 0,
  connectedAt: null,
  error: null,
};

const Ctx = createContext<SessionApi | null>(null);

function errorText(err: unknown): string {
  if (err instanceof BadLinkError) return msg.errors.badLink;
  if (err instanceof KoboldError) {
    if (err.kind === 'not-kobold') return msg.errors.notKobold;
    if (err.kind === 'timeout') return msg.errors.timeout;
  }
  return msg.errors.unreachable;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(initial);
  const misses = useRef(0);

  const connectTo = useCallback(async (input: string) => {
    setState((s) => ({ ...s, status: 'connecting', error: null }));
    try {
      const baseUrl = normalizeBaseUrl(input);
      const info = await connectToKobold(baseUrl);
      const profile = detectProfile(info.model);
      safeStorage.set(STORAGE_KEY, baseUrl);
      safeStorage.set('ow.onboarded', '1'); // connected once: next time the setup opens on its last step
      misses.current = 0;
      setState({
        status: 'on',
        info,
        profile,
        format: profile.format,
        speed: 0,
        connectedAt: Date.now(),
        error: null,
      });
    } catch (err) {
      setState((s) => ({ ...initial, status: s.info ? 'ended' : 'none', error: errorText(err) }));
    }
  }, []);

  const disconnect = useCallback(() => {
    safeStorage.remove(STORAGE_KEY);
    setState(initial);
  }, []);

  const setFormat = useCallback((format: FormatId) => setState((s) => ({ ...s, format })), []);
  const markEnded = useCallback(
    () => setState((s) => (s.status === 'on' ? { ...s, status: 'ended' } : s)),
    [],
  );
  const reportSpeed = useCallback((speed: number) => setState((s) => ({ ...s, speed })), []);

  // On load: a link in the address (from the notebook) wins; otherwise try the last session.
  useEffect(() => {
    const fromLink = readConnectParam(window.location.search);
    if (fromLink) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      void connectTo(fromLink);
      return;
    }
    const saved = safeStorage.get(STORAGE_KEY);
    if (saved) {
      void connectTo(saved).then(() => {
        // A saved link that no longer answers means the session ended while the app was closed.
        setState((s) => (s.status === 'none' ? { ...s, status: 'ended', error: null } : s));
      });
    }
  }, [connectTo]);

  // The link from Colab opens in a new tab. When that tab connects, this one follows.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) void connectTo(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [connectTo]);

  // While connected, check every few seconds. Two misses in a row means the session ended.
  useEffect(() => {
    if (state.status !== 'on' || !state.info) return;
    const baseUrl = state.info.baseUrl;
    const timer = setInterval(async () => {
      try {
        const perf = await getPerf(baseUrl);
        misses.current = 0;
        if (perf.evalSpeed > 0) setState((s) => ({ ...s, speed: perf.evalSpeed }));
      } catch {
        misses.current += 1;
        if (misses.current >= 2) setState((s) => ({ ...s, status: 'ended' }));
      }
    }, pollMs());
    return () => clearInterval(timer);
  }, [state.status, state.info]);

  const api = useMemo<SessionApi>(
    () => ({ ...state, connectTo, disconnect, setFormat, markEnded, reportSpeed }),
    [state, connectTo, disconnect, setFormat, markEnded, reportSpeed],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSession(): SessionApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
