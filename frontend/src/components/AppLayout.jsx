import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { Avatar } from './Avatar.jsx';
import { ChatIcon, ClockIcon, HomeIcon, UserIcon } from './icons.jsx';
import { Logo } from './Logo.jsx';

const NAV_TABS = Object.freeze([
  { to: '/', label: 'Home', Icon: HomeIcon, end: true },
  { to: '/assistant', label: 'AI Assistant', Icon: ChatIcon },
  { to: '/history', label: 'History', Icon: ClockIcon },
  { to: '/you', label: 'You', Icon: UserIcon },
]);

/**
 * Shell for signed-in pages: skip link, header with the four tabs (a bottom
 * bar on phones), and the page content.
 */
export function AppLayout() {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="app-header">
        <NavLink to="/" className="app-header__brand" aria-label="AI Scam Shield, go to Home">
          <Logo />
        </NavLink>
        <nav className="tab-nav" aria-label="Main">
          {NAV_TABS.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="tab-nav__link">
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <NavLink to="/you" className="app-header__profile" aria-label="Your profile">
          <Avatar name={user.name} src={user.avatar} />
        </NavLink>
      </header>
      <main id="main-content" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
