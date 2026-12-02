import { useEffect, useState } from 'react';
import { safeStorage } from '../lib/storage';

export const ROUTES = ['chat', 'setup', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

export interface RouteState {
  name: Route;
  /** The chat id on #chat/<id>, or "change" on #setup/change. */
  id: string | null;
  /** Changes on every navigation, so opening "New chat" always starts a fresh screen. */
  n: number;
}

/** Old addresses from earlier builds still land somewhere sensible. */
const ALIASES: Record<string, Route> = {
  write: 'chat',
  drafts: 'chat',
  start: 'setup',
  welcome: 'setup',
  session: 'setup',
  notebook: 'setup',
  prompts: 'settings',
};

let counter = 0;

/** A returning person, or one arriving from the notebook link, lands in the chat. */
function defaultRoute(): Route {
  const fromNotebook = new URLSearchParams(window.location.search).has('s');
  return fromNotebook || safeStorage.get('ow.onboarded') ? 'chat' : 'setup';
}

function read(): RouteState {
  const [raw = '', id] = window.location.hash.replace('#', '').split('/');
  const name = ALIASES[raw] ?? raw;
  const route = (ROUTES as readonly string[]).includes(name) ? (name as Route) : defaultRoute();
  return { name: route, id: id ?? null, n: ++counter };
}

export const chatHref = (id: string): string => `#chat/${id}`;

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
