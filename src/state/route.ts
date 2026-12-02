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

function read(): Route {
  const name = window.location.hash.replace('#', '');
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : defaultRoute();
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

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(read);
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
