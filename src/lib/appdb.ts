import { ensureSeed, openDb } from './db';

/** The one database the app uses. Built-in prompts are added on first run. */
export const db = openDb();
export const dbReady: Promise<void> = ensureSeed(db);
