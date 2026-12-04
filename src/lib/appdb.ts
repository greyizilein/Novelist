import { ensureSeed, openDb } from './db';
import { setDbFailed } from '../state/dbStatus';

/** The one database the app uses. Built-in prompts are added on first run. */
export const db = openDb();

export const dbReady: Promise<void> = db
  .open()
  .then(() => ensureSeed(db))
  .then(async () => {
    // Ask the browser not to clear the chats when it is short of space.
    try {
      await navigator.storage?.persist?.();
    } catch {
      /* not supported: chats are still saved */
    }
  })
  .catch(() => setDbFailed(true));
