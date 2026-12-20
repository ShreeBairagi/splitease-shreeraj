import { useApp } from '../app/AppContext.jsx';
import Avatar from '../components/Avatar.jsx';

// The top bar from Figma: logo on the left; Demo Mode badge and the profile avatar on the right.
//   back       true (browser back) or a function -> shows the round back button before the logo
//   showTheme  shows the sun button (Figma shows it on the dashboard header only)
//   extra      a second row inside the header (the dashboard puts New Group / Add Expense there)
export default function Header({ back, showTheme, extra }) {
  const { me, navigate, goBack, setProfileOpen, dark, setDark } = useApp();

  // Desktop has a full Profile page; phones keep the slide-in drawer (Figma "Profile drawer").
  const openProfile = () => {
    if (window.matchMedia('(min-width: 900px)').matches) navigate('/profile');
    else setProfileOpen(true);
  };

  return (
    <header className="app-header">
      <div className="app-header__bar">
        {back && (
          <button
            className="app-header__back"
            aria-label="Go back"
            onClick={() => (typeof back === 'function' ? back() : goBack('/'))}
          >
            <span className="icon icon--back" />
          </button>
        )}
        <a
          className="app-header__brand"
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
        {/* With a back button the badge is left out on phones (Figma), but desktop always shows it. */}
        <span className={`demo-badge ${back ? 'demo-badge--desktop-only' : ''}`}>
          {showTheme && <i className="demo-badge__dot" />}
          Demo Mode
        </span>
        {/* Phones show the sun button on the dashboard only (Figma); desktop shows it on every page. */}
        <button
          className={`app-header__theme ${showTheme ? '' : 'app-header__theme--desktop-only'}`}
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => setDark(value => !value)}
        >
          <span className="app-header__theme-disc">
            <img src="assets/sun.svg" alt="" width="17" height="17" />
          </span>
        </button>
        <button className="app-header__account" aria-label="Open profile" onClick={openProfile}>
          <Avatar user={me} size={32} className="app-header__avatar" />
        </button>
      </div>
      {extra && <div className="app-header__extra">{extra}</div>}
    </header>
  );
}
