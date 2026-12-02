/** Helpers for the session link (the public address of the user's KoboldCpp). */

export class BadLinkError extends Error {
  constructor() {
    super('bad-link');
    this.name = 'BadLinkError';
  }
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Turns whatever the user pasted into a clean base address (no path, no trailing slash).
 * Accepts "https://x.trycloudflare.com", ".../api", ".../v1", ".../lcpp/" and bare hosts.
 * Plain http is allowed only for this device, because browsers block it on https pages.
 */
export function normalizeBaseUrl(input: string): string {
  const raw = input.trim();
  if (!raw) throw new BadLinkError();
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new BadLinkError();
  }
  const local = LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) throw new BadLinkError();
  if (!url.hostname.includes('.') && !local) throw new BadLinkError();
  return url.origin;
}

/** Builds the "Open in Offline Writer" link the notebook prints. */
export function buildConnectLink(appUrl: string, baseUrl: string): string {
  const url = new URL(appUrl);
  url.search = '';
  url.hash = '';
  url.searchParams.set('s', normalizeBaseUrl(baseUrl));
  return url.toString();
}

/** Reads the session link from the page address (?s=...). Returns null when absent or invalid. */
export function readConnectParam(search: string): string | null {
  const value = new URLSearchParams(search).get('s');
  if (!value) return null;
  try {
    return normalizeBaseUrl(value);
  } catch {
    return null;
  }
}
