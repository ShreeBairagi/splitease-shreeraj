import './auth.css';
import { useCallback, useRef } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import ChangePasswordCard from './ChangePasswordCard.jsx';
import DemoWorkspaceCard from './DemoWorkspaceCard.jsx';
import ProfileDetailsCard from './ProfileDetailsCard.jsx';
import { useDrawerFocus } from './useDrawerFocus.js';

// Right-hand profile drawer (Figma "Profile drawer"). The dark strip on the left is the backdrop.
export default function ProfileDrawer() {
  const { me, navigate, setProfileOpen, signOut } = useApp();
  const panelRef = useRef(null);
  const close = useCallback(() => setProfileOpen(false), [setProfileOpen]);
  useDrawerFocus(panelRef, close);

  return (
    <div className="profile">
      <button className="profile__backdrop" tabIndex={-1} aria-label="Dismiss profile" onClick={close} />
      <aside ref={panelRef} className="profile__panel" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <header className="profile__heading">
          <h2 id="profile-title">Profile</h2>
          <button className="profile__close" aria-label="Close profile" onClick={close}>
            <img src="assets/profile-close.svg" alt="" width="22" height="22" />
          </button>
        </header>

        <section className="profile-card profile-card--account">
          <Avatar user={me} size={60} />
          <div className="profile-account">
            <strong>{me.name}</strong>
            <span>Your profile</span>
            <span className="profile-badge">
              <img src="assets/demo-dot.svg" alt="" width="5" height="5" />
              Demo Mode
            </span>
          </div>
        </section>

        <DemoWorkspaceCard />
        {/* key resets the form when the signed-in user changes */}
        <ProfileDetailsCard key={me.id} user={me} />
        <ChangePasswordCard />

        {/* Phones have no sidebar, so the Saved Data page is reached from here. */}
        <button
          className="btn"
          onClick={() => {
            close();
            navigate('/saved');
          }}
        >
          Saved Data
        </button>

        <button className="profile__signout" onClick={signOut}>
          Sign out
        </button>
      </aside>
    </div>
  );
}
