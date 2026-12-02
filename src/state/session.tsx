import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  /** The address of the session, kept even after it ends so the app can try it again. */
  baseUrl: string | null;
}

interface SessionApi extends SessionState {
  connectTo(input: string): Promise<void>;
  /** Looks for the same session again, for when it stopped or the phone went to sleep. */
  retry(): Promise<void>;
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
  baseUrl: null,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const Ctx = createContext<SessionApi | null>(null);

function errorText(err: unknown): string {
  if (err instanceof BadLinkError) return msg.errors.badLink;
  if (err instanceof KoboldError) {
    if (err.kind === 'not-kobold') return msg.errors.notKobold;
    if (err.kind === 'timeout') return msg.errors.timeout;
  }
  return msg.errors.unreachable;
}

/** A session that is running again keeps the format the user picked if it is the same model. */
function connected(s: SessionState, info: SessionInfo): SessionState {
  const profile = detectProfile(info.model);
  const same = s.info?.model === info.model && s.format;
  return {
    ...s,
    status: 'on',
    info,
    profile,
    format: same ? s.format : profile.format,
    connectedAt: s.status === 'ended' && same ? s.connectedAt : Date.now(),
    error: null,
    baseUrl: info.baseUrl,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(initial);

  const connectTo = useCallback(async (input: string) => {
    setState((s) => ({ ...s, status: 'connecting', error: null }));
    try {
      const baseUrl = normalizeBaseUrl(input);
      const info = await connectToKobold(baseUrl);
      safeStorage.set(STORAGE_KEY, baseUrl);
      safeStorage.set('ow.onboarded', '1'); // connected once: next time the setup opens on its last step
      setState((s) => connected({ ...s, status: 'none', speed: 0 }, info));
    } catch (err) {
      // A session that was there before is "ended"; one that never was is just "not connected".
      setState((s) => ({
        ...s,
        status: s.baseUrl ? 'ended' : 'none',
        error: errorText(err),
      }));
    }
  }, []);

  const retry = useCallback(async () => {
    const url = state.baseUrl;
    if (!url) return;
    setState((s) => ({ ...s, status: 'connecting', error: null }));
    try {
      const info = await connectToKobold(url);
      setState((s) => connected({ ...s, status: 'ended' }, info));
    } catch (err) {
      setState((s) => ({ ...s, status: 'ended', error: errorText(err) }));
    }
  }, [state.baseUrl]);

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
      setState((s) => ({ ...s, baseUrl: saved }));
      void connectTo(saved);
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

  // While connected, look every few seconds. A phone that was asleep is not the same as a stopped
  // session, so nothing is judged while the app is out of sight, and coming back triggers a fresh look
  // with a few patient tries before the session is called ended.
  useEffect(() => {
    if (state.status !== 'on' || !state.info) return;
    const baseUrl = state.info.baseUrl;
    let stopped = false;
    let misses = 0;
    const end = () => setState((s) => (s.status === 'on' ? { ...s, status: 'ended' } : s));
    const check = async (): Promise<boolean> => {
      try {
        const perf = await getPerf(baseUrl);
        misses = 0;
        if (perf.evalSpeed > 0) setState((s) => ({ ...s, speed: perf.evalSpeed }));
        return true;
      } catch {
        misses += 1;
        return false;
      }
    };
    const timer = setInterval(async () => {
      if (document.hidden) return;
      if (!(await check()) && misses >= 3 && !stopped) end();
    }, pollMs());
    const wake = async () => {
      if (document.hidden) return;
      for (let i = 0; i < 3; i++) {
        if (await check()) return;
        if (stopped) return;
        await sleep(3000);
      }
      if (!stopped) end();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    window.addEventListener('focus', wake);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('focus', wake);
    };
  }, [state.status, state.info]);

  // After a session ends, keep looking for it: it may only have been the phone or the network.
  useEffect(() => {
    if (state.status !== 'ended' || !state.baseUrl) return;
    const baseUrl = state.baseUrl;
    let stopped = false;
    const look = async () => {
      if (document.hidden || stopped) return;
      try {
        const info = await connectToKobold(baseUrl, { timeoutMs: 6000 });
        if (!stopped) setState((s) => (s.status === 'ended' ? connected(s, info) : s));
      } catch {
        /* still gone: try again next time */
      }
    };
    const timer = setInterval(look, Math.min(pollMs(), 10000));
    document.addEventListener('visibilitychange', look);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [state.status, state.baseUrl]);

  const api = useMemo<SessionApi>(
    () => ({ ...state, connectTo, retry, disconnect, setFormat, markEnded, reportSpeed }),
    [state, connectTo, retry, disconnect, setFormat, markEnded, reportSpeed],
  );
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSession(): SessionApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
