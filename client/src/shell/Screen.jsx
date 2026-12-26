import { useApp } from '../app/AppContext.jsx';
import BottomNav from './BottomNav.jsx';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import './shell.css';

// The frame every screen is drawn in: header, optional notice banner, centered content and
// (unless turned off) the floating bottom navigation.
//
//   back        see Header
//   showTheme   see Header
//   headerExtra see Header `extra`
//   nav         show the bottom navigation (default true)
//   footer      content for a fixed bottom action bar (Add Expense uses Cancel / Save).
//               When the nav is also shown, the bar sits just above it.
//   narrow      use the narrower 976px desktop column (Add Expense) instead of 1056px
//   className   extra class on the content wrapper, for a screen's own styling
export default function Screen({ children, back, showTheme, headerExtra, nav = true, footer, narrow, className = '' }) {
  const { notice, setNotice } = useApp();

  const contentClasses = [
    'screen__content',
    narrow ? 'screen__content--narrow' : '',
    nav ? 'has-nav' : '',
    footer ? 'has-footer' : '',
  ].join(' ');

  return (
    <div className="screen">
      <Sidebar />
      <Header back={back} showTheme={showTheme} extra={headerExtra} />
      <main className={contentClasses}>
        <div className="screen__inner">
          {notice && (
            <div className="notice" role="status">
              <span>{notice}</span>
              <button aria-label="Dismiss" onClick={() => setNotice('')}>
                ×
              </button>
            </div>
          )}
          <div className={className}>{children}</div>
        </div>
      </main>
      {footer && (
        <div className={nav ? 'screen-footer screen-footer--above-nav' : 'screen-footer'}>
          <div className="screen-footer__inner">{footer}</div>
        </div>
      )}
      {nav && <BottomNav />}
    </div>
  );
}
