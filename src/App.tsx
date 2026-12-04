import { lazy, Suspense, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Chat } from './pages/Chat';
import { useDbFailed } from './state/dbStatus';
import { msg } from './messages';
import { SessionProvider } from './state/session';
import { SettingsProvider } from './state/settings';
import { ToastProvider } from './state/toast';
import { useRoute } from './state/route';

// Setup and Settings are not needed to start writing, so they load only when opened.
const Setup = lazy(() => import('./pages/Setup').then((m) => ({ default: m.Setup })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));

/** Shortcuts for a computer: Ctrl+K new chat, Ctrl+, settings, / to jump to the message box. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(
        (e.target as HTMLElement | null)?.tagName ?? '',
      );
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.location.assign('#chat');
      } else if (mod && e.key === ',') {
        e.preventDefault();
        window.location.assign('#settings');
      } else if (e.key === '/' && !typing && !mod) {
        const box = document.getElementById('message');
        if (box) {
          e.preventDefault();
          box.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  const route = useRoute();
  useShortcuts();
  const dbFailed = useDbFailed();
  const key = `${route.name}-${route.n}`;
  const withSidebar = route.name === 'chat' || route.name === 'settings';
  return (
    <SettingsProvider>
      <SessionProvider>
        <ToastProvider>
          <div className="shell" data-route={route.name} data-sidebar={withSidebar}>
            {withSidebar && <Sidebar />}
            <main>
              {dbFailed && (
                <p className="banner" role="alert">
                  {msg.chat.storageOff}
                </p>
              )}
              <Suspense fallback={null}>
                {route.name === 'chat' && <Chat key={key} id={route.id} />}
                {route.name === 'setup' && <Setup key={key} changing={route.id === 'change'} />}
                {route.name === 'settings' && <Settings key={key} />}
              </Suspense>
            </main>
          </div>
        </ToastProvider>
      </SessionProvider>
    </SettingsProvider>
  );
}
