import { readSse } from './sse';

export type ConnectFailure = 'unreachable' | 'not-kobold' | 'timeout';

export class KoboldError extends Error {
  constructor(
    public kind: ConnectFailure | 'http' | 'aborted',
    message?: string,
  ) {
    super(message ?? kind);
    this.name = 'KoboldError';
  }
}

export interface SessionInfo {
  baseUrl: string;
  /** Model name as KoboldCpp reports it, without the "koboldcpp/" prefix. */
  model: string;
  version: string;
  maxContext: number;
}

export interface Perf {
  /** Tokens per second of the last reply, 0 when none yet. */
  evalSpeed: number;
  idle: boolean;
  uptimeSeconds: number;
}

export interface GenerateRequest {
  prompt: string;
  maxLength: number;
  maxContext: number;
  temperature: number;
  minP: number;
  dryMultiplier: number;
  repPen: number;
  topP?: number;
  stop?: string[];
}

export interface Chunk {
  token: string;
  finish_reason: string | null;
}

type Fetch = typeof fetch;

async function getJson<T>(f: Fetch, url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await f(url, { signal });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new KoboldError('aborted');
    throw new KoboldError('unreachable');
  }
  if (!res.ok) throw new KoboldError('http', `HTTP ${res.status}`);
  try {
    return (await res.json()) as T;
  } catch {
    throw new KoboldError('not-kobold');
  }
}

/** Checks that the address is a live KoboldCpp and reads what is loaded. */
export async function connect(
  baseUrl: string,
  opts: { fetch?: Fetch; timeoutMs?: number } = {},
): Promise<SessionInfo> {
  const f = opts.fetch ?? fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 12000);
  try {
    const [model, version, ctx] = await Promise.all([
      getJson<{ result?: string }>(f, `${baseUrl}/api/v1/model`, ctrl.signal),
      getJson<{ result?: string; version?: string }>(
        f,
        `${baseUrl}/api/extra/version`,
        ctrl.signal,
      ),
      getJson<{ value?: number }>(f, `${baseUrl}/api/extra/true_max_context_length`, ctrl.signal),
    ]);
    if (typeof model.result !== 'string' || version.result !== 'KoboldCpp') {
      throw new KoboldError('not-kobold');
    }
    return {
      baseUrl,
      model: model.result.replace(/^koboldcpp\//, ''),
      version: version.version ?? 'unknown',
      maxContext: ctx.value ?? 4096,
    };
  } catch (err) {
    if (err instanceof KoboldError && err.kind === 'aborted') throw new KoboldError('timeout');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function getPerf(baseUrl: string, f: Fetch = fetch): Promise<Perf> {
  const p = await getJson<{ last_eval_speed?: number | null; idle?: number; uptime?: number }>(
    f,
    `${baseUrl}/api/extra/perf`,
  );
  return {
    evalSpeed: p.last_eval_speed ?? 0,
    idle: p.idle === 1,
    uptimeSeconds: Math.round(p.uptime ?? 0),
  };
}

/** Streams a reply token by token. Aborting the signal stops the request. */
export async function* streamGenerate(
  baseUrl: string,
  req: GenerateRequest,
  signal?: AbortSignal,
  f: Fetch = fetch,
): AsyncGenerator<Chunk> {
  let res: Response;
  try {
    res = await f(`${baseUrl}/api/extra/generate/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        prompt: req.prompt,
        max_length: req.maxLength,
        max_context_length: req.maxContext,
        temperature: req.temperature,
        min_p: req.minP,
        dry_multiplier: req.dryMultiplier,
        rep_pen: req.repPen,
        top_p: req.topP ?? 1,
        stop_sequence: req.stop ?? [],
        quiet: true,
      }),
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    throw new KoboldError('unreachable');
  }
  if (!res.ok || !res.body) throw new KoboldError('http', `HTTP ${res.status}`);
  try {
    for await (const chunk of readSse<Chunk>(res.body)) yield chunk;
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    throw new KoboldError('unreachable');
  }
}
