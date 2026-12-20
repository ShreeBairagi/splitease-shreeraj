import { useApp } from '../app/AppContext.jsx';
import Avatar from '../components/Avatar.jsx';

// [key, path, icon file, label]
const ITEMS = [
  ['overview', '/', 'nav-overview', 'Overview'],
  ['groups', '/groups', 'nav-groups', 'My Groups'],
  ['expenses', '/expenses', 'nav-expenses', 'Expenses'],
  ['settle', '/settle', 'nav-settle', 'Settle Up'],
];

// Same mapping as the mobile bottom navigation (see BottomNav.jsx).
const NAV_KEY_BY_ROUTE = {
  overview: 'overview',
  groups: 'groups',
  group: 'groups',
  expenses: 'expenses',
  'expense-new': 'expenses',
  'expense-edit': 'expenses',
  settle: 'settle',
};

// Left navigation for desktop (hidden on phones, where the bottom navigation is used instead).
export default function Sidebar() {
  const { me, route, navigate, profileOpen, setProfileOpen } = useApp();
  const active = NAV_KEY_BY_ROUTE[route.name];

  return (
    <aside className="sidebar" aria-label="Sidebar">
      <a
        className="sidebar__brand"
        href="#/"
        onClick={event => {
          event.preventDefault();
          navigate('/');
        }}
      >
        <span className="app-header__logo">
          <img src="assets/logo.svg" alt="" width="18" height="18" />
        </span>
        <span className="app-header__name">SplitEasy.</span>
      </a>

      <nav className="sidebar__nav" aria-label="Main navigation">
        <p className="sidebar__label">Workspace</p>
        {ITEMS.map(([key, path, icon, label]) => (
          <button
            key={key}
            className={`sidebar__item ${active === key && !profileOpen ? 'is-active' : ''}`}
            aria-current={active === key ? 'page' : undefined}
            onClick={() => navigate(path)}
          >
            <span className="icon" style={{ '--icon': `url(/assets/${icon}.svg)` }} />
            {label}
          </button>
        ))}
        <button className={`sidebar__item ${profileOpen ? 'is-active' : ''}`} onClick={() => setProfileOpen(true)}>
          <Avatar user={me} size={22} />
          Profile
        </button>
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__demo">
          <strong>Demo workspace</strong>
          <p>Explore freely. Trip changes reset on refresh.</p>
        </div>
        <button className="sidebar__user" onClick={() => setProfileOpen(true)}>
          <Avatar user={me} size={34} />
          <span>
            <strong>{me.name}</strong>
            <small>Your profile</small>
          </span>
          <img src="assets/arrow-right.svg" alt="" width="14" height="14" />
        </button>
      </div>
    </aside>
  );
}
