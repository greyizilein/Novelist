import { Icon, Logo, type IconName } from './components/Icon';
import { StatusPill } from './components/StatusPill';
import { Welcome } from './pages/Welcome';
import { Session } from './pages/Session';
import { Drafts } from './pages/Drafts';
import { Write } from './pages/Write';
import { Prompts } from './pages/Prompts';
import { Settings } from './pages/Settings';
import { Notebook } from './pages/Notebook';
import { SessionProvider } from './state/session';
import { SettingsProvider } from './state/settings';
import { ToastProvider } from './state/toast';
import { useRoute, type Route, type RouteState } from './state/route';
import { msg } from './messages';

const TABS: { route: Route; icon: IconName; label: string }[] = [
  { route: 'drafts', icon: 'drafts', label: msg.nav.drafts },
  { route: 'prompts', icon: 'prompts', label: msg.nav.prompts },
  { route: 'session', icon: 'session', label: msg.nav.session },
  { route: 'settings', icon: 'settings', label: msg.nav.settings },
];

function View({ route }: { route: RouteState }) {
  switch (route.name) {
    case 'welcome':
      return <Welcome />;
    case 'session':
      return <Session />;
    case 'drafts':
      return <Drafts />;
    case 'write':
      return <Write id={route.id} />;
    case 'prompts':
      return <Prompts />;
    case 'settings':
      return <Settings />;
    case 'notebook':
      return <Notebook />;
  }
}

export default function App() {
  const route = useRoute();
  const active: Route =
    route.name === 'notebook' ? 'session' : route.name === 'write' ? 'drafts' : route.name;
  return (
    <SettingsProvider>
      <SessionProvider>
        <ToastProvider>
          <div className="shell" data-route={route.name}>
            {route.name !== 'welcome' && (
              <header className="top">
                <div className="top-in gut" style={{ maxWidth: 1200, margin: '0 auto' }}>
                  <a className="mark" href="#drafts" id="markLink">
                    <Logo size={28} />
                    <span>{msg.appName}</span>
                  </a>
                  <StatusPill />
                </div>
              </header>
            )}
            <main>
              <View route={route} />
            </main>
            {route.name !== 'welcome' && (
              <nav className="tabbar" aria-label="Main">
                <div className="tab-brand">
                  <Logo size={28} />
                  {msg.appName}
                </div>
                {TABS.map((t) => (
                  <a
                    key={t.route}
                    className="tab"
                    href={`#${t.route}`}
                    aria-current={active === t.route ? 'page' : undefined}
                  >
                    <Icon name={t.icon} />
                    {t.label}
                  </a>
                ))}
              </nav>
            )}
          </div>
        </ToastProvider>
      </SessionProvider>
    </SettingsProvider>
  );
}
