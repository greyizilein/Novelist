export interface MockOptions {
  port?: number;
  model?: string;
  delayMs?: number;
  /** The text the fake model streams back. */
  reply?: string;
}
export interface Mock {
  url: string;
  seen: { prompts: unknown[] };
  close(): Promise<void>;
}
export function startMock(options?: MockOptions): Promise<Mock>;
