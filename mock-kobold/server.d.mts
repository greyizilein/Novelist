export interface MockOptions {
  port?: number;
  model?: string;
  delayMs?: number;
}
export interface Mock {
  url: string;
  seen: { prompts: unknown[] };
  close(): Promise<void>;
}
export function startMock(options?: MockOptions): Promise<Mock>;
