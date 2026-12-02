import { useEffect, useState } from 'react';

export const ROUTES = [
  'welcome',
  'session',
  'drafts',
  'write',
  'prompts',
  'settings',
  'notebook',
] as const;
export type Route = (typeof ROUTES)[number];

export interface RouteState {
  name: Route;
  /** The draft id on #write/<id>. */
  id: string | null;
}

function read(): RouteState {
  const [name = '', id] = window.location.hash.replace('#', '').split('/');
  if ((ROUTES as readonly string[]).includes(name)) {
    return { name: name as Route, id: id ?? null };
  }
  return { name: defaultRoute(), id: null };
}

/** First visit goes to the welcome screen; after that the app opens on drafts. */
function defaultRoute(): Route {
  try {
    return localStorage.getItem('ow.seen') ? 'drafts' : 'welcome';
  } catch {
    return 'welcome';
  }
}

export function markSeen(): void {
  try {
    localStorage.setItem('ow.seen', '1');
  } catch {
    /* storage unavailable */
  }
}

export const writeHref = (id: string): string => `#write/${id}`;

export function useRoute(): RouteState {
  const [route, setRoute] = useState<RouteState>(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
