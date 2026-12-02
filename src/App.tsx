import { Chat } from './pages/Chat';
import { Setup } from './pages/Setup';
import { Settings } from './pages/Settings';
import { SessionProvider } from './state/session';
import { SettingsProvider } from './state/settings';
import { ToastProvider } from './state/toast';
import { useRoute } from './state/route';

export default function App() {
  const route = useRoute();
  const key = `${route.name}-${route.n}`;
  return (
    <SettingsProvider>
      <SessionProvider>
        <ToastProvider>
          <div className="shell" data-route={route.name}>
            <main>
              {route.name === 'chat' && <Chat key={key} id={route.id} />}
              {route.name === 'setup' && <Setup key={key} changing={route.id === 'change'} />}
              {route.name === 'settings' && <Settings key={key} />}
            </main>
          </div>
        </ToastProvider>
      </SessionProvider>
    </SettingsProvider>
  );
}
