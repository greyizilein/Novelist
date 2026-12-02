import { Icon, Logo, type IconName } from './components/Icon';
import { StatusPill } from './components/StatusPill';
import { Welcome } from './pages/Welcome';
import { Session } from './pages/Session';
import { Placeholder } from './pages/Placeholder';
import { SessionProvider } from './state/session';
import { useRoute, type Route } from './state/route';
import { msg } from './messages';

const TABS: { route: Route; icon: IconName; label: string }[] = [
  { route: 'drafts', icon: 'drafts', label: msg.nav.drafts },
  { route: 'prompts', icon: 'prompts', label: msg.nav.prompts },
  { route: 'session', icon: 'session', label: msg.nav.session },
  { route: 'settings', icon: 'settings', label: msg.nav.settings },
];

function View({ route }: { route: Route }) {
  switch (route) {
    case 'welcome':
      return <Welcome />;
    case 'session':
      return <Session />;
    case 'drafts':
      return <Placeholder eyebrow={msg.nav.drafts} what="Your drafts" />;
    case 'write':
      return <Placeholder eyebrow={msg.nav.drafts} what="The writing screen" />;
    case 'prompts':
      return <Placeholder eyebrow={msg.nav.prompts} what="Your prompts" />;
    case 'settings':
      return <Placeholder eyebrow={msg.nav.settings} what="Settings" />;
    case 'notebook':
      return <Placeholder eyebrow={msg.nav.session} what="The notebook page" />;
  }
}

export default function App() {
  const route = useRoute();
  const active: Route = route === 'notebook' ? 'session' : route === 'write' ? 'drafts' : route;
  return (
    <SessionProvider>
      <div className="shell" data-route={route}>
        {route !== 'welcome' && (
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
        {route !== 'welcome' && (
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
    </SessionProvider>
  );
}
