import { useEffect, useState } from 'react';

export const ROUTES = ['start', 'drafts', 'write', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

export interface RouteState {
  name: Route;
  /** The draft id on #write/<id>. */
  id: string | null;
}

/** Old addresses from earlier builds still land somewhere sensible. */
const ALIASES: Record<string, Route> = {
  welcome: 'start',
  session: 'start',
  notebook: 'start',
  prompts: 'settings',
};

function read(): RouteState {
  const [raw = '', id] = window.location.hash.replace('#', '').split('/');
  const name = ALIASES[raw] ?? raw;
  if ((ROUTES as readonly string[]).includes(name)) return { name: name as Route, id: id ?? null };
  return { name: 'start', id: null };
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
