import { useSyncExternalStore } from 'react';

/** Which chat is open, so the sidebar can highlight it. Set by the chat screen. */
let current: string | null = null;
const listeners = new Set<() => void>();

export function setCurrentChat(id: string | null): void {
  if (current === id) return;
  current = id;
  listeners.forEach((l) => l());
}

export function useCurrentChat(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}
