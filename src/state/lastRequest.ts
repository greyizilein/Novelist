import { useSyncExternalStore } from 'react';

/** The most recent request sent to the model, kept in memory so Settings can show it. */
let last: { prompt: string; maxLength: number; temperature: number; minP: number } | null = null;
const listeners = new Set<() => void>();

export function setLastRequest(r: NonNullable<typeof last>): void {
  last = r;
  listeners.forEach((l) => l());
}

export function useLastRequest() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => last,
  );
}
