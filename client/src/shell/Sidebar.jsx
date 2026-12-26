import { useApp } from '../app/AppContext.jsx';
import Avatar from '../components/Avatar.jsx';

// [key, path, icon file, label]
const ITEMS = [
  ['overview', '/', 'nav-overview', 'Overview'],
  ['groups', '/groups', 'nav-groups', 'My Groups'],
  ['expenses', '/expenses', 'nav-expenses', 'All Expenses'],
  ['settle', '/settle', 'nav-settle', 'Settle Up'],
  ['activity', '/activity', 'activity', 'Activity'],
  ['saved', '/saved', 'check-save', 'Saved Data'],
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
  activity: 'activity',
  saved: 'saved',
  profile: 'profile',
};

// Left navigation for desktop (hidden on phones, where the bottom navigation is used instead).
export default function Sidebar() {
  const { me, route, navigate, signOut } = useApp();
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

      <button className="btn btn--primary sidebar__add" onClick={() => navigate('/expenses/new')}>
        <img src="assets/plus.svg" alt="" width="17" height="17" />
        Add Expense
      </button>

      <nav className="sidebar__nav" aria-label="Main navigation">
        <p className="sidebar__label">Workspace</p>
        {ITEMS.map(([key, path, icon, label]) => (
          <button
            key={key}
            className={`sidebar__item ${active === key ? 'is-active' : ''}`}
            aria-current={active === key ? 'page' : undefined}
            onClick={() => navigate(path)}
          >
            <span className="icon" style={{ '--icon': `url(/assets/${icon}.svg)` }} />
            {label}
          </button>
        ))}
        <button
          className={`sidebar__item ${active === 'profile' ? 'is-active' : ''}`}
          aria-current={active === 'profile' ? 'page' : undefined}
          onClick={() => navigate('/profile')}
        >
          <Avatar user={me} size={22} />
          Profile
        </button>
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__demo">
          <strong>Demo workspace</strong>
          <p>Explore freely. Trip changes reset on refresh.</p>
        </div>
        <div className="sidebar__user">
          <button className="sidebar__user-link" onClick={() => navigate('/profile')}>
            <Avatar user={me} size={34} />
            <span>
              <strong>{me.name}</strong>
              <small>Your profile</small>
            </span>
          </button>
          <button className="sidebar__signout" aria-label="Sign out" onClick={signOut}>
            <span className="icon sidebar__signout-icon" />
          </button>
        </div>
      </div>
    </aside>
  );
}
