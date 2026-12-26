import { useApp } from '../app/AppContext.jsx';

// [key, path, icon file, label]
const MAIN_ITEMS = [
  ['overview', '/', 'nav-overview', 'Overview'],
  ['groups', '/groups', 'nav-groups', 'My Groups'],
  ['expenses', '/expenses', 'nav-expenses', 'Expenses'],
];

// Which nav item a screen belongs to (Add Expense belongs to Expenses, Group Details to My Groups).
const NAV_KEY_BY_ROUTE = {
  overview: 'overview',
  groups: 'groups',
  group: 'groups',
  expenses: 'expenses',
  'expense-new': 'expenses',
  'expense-edit': 'expenses',
  settle: 'settle',
  // Activity, Saved Data and Profile are not in this bar, so no bottom item is highlighted.
  activity: null,
  saved: null,
  profile: null,
};

// The floating navigation from Figma: a pill with Overview / My Groups / Expenses and a separate
// round Settle Up button. The selected destination expands to show its label.
export default function BottomNav() {
  const { route, navigate } = useApp();
  const active = NAV_KEY_BY_ROUTE[route.name];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="bottom-nav__inner">
        <div className="bottom-nav__pill">
          {MAIN_ITEMS.map(([key, path, icon, label]) => (
            <button
              key={key}
              className={`bottom-nav__item ${active === key ? 'is-active' : ''}`}
              aria-label={label}
              aria-current={active === key ? 'page' : undefined}
              onClick={() => navigate(path)}
            >
              <span className="icon" style={{ '--icon': `url(/assets/${icon}.svg)` }} />
              {active === key && <span className="bottom-nav__label">{label}</span>}
            </button>
          ))}
        </div>
        <button
          className={`bottom-nav__settle ${active === 'settle' ? 'is-active' : ''}`}
          aria-label="Settle Up"
          aria-current={active === 'settle' ? 'page' : undefined}
          onClick={() => navigate('/settle')}
        >
          <span className="icon" style={{ '--icon': 'url(/assets/nav-settle.svg)' }} />
          {active === 'settle' && <span className="bottom-nav__label">Settle Up</span>}
        </button>
      </div>
    </nav>
  );
}
