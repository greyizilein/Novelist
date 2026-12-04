import { useSyncExternalStore } from 'react';

/** True when this browser would not let the app open its storage (some private windows), so chats cannot be kept. */
let failed = false;
const listeners = new Set<() => void>();

export function setDbFailed(value: boolean): void {
  failed = value;
  listeners.forEach((l) => l());
}

export function useDbFailed(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => failed,
  );
}
