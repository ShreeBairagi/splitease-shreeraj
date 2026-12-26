import './auth.css';
import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import Screen from '../../shell/Screen.jsx';
import ChangePasswordCard from './ChangePasswordCard.jsx';
import PreviewAs from './PreviewAs.jsx';
import ProfileDetailsCard from './ProfileDetailsCard.jsx';

// Full-page profile (route /profile). Phones can open it too; the drawer is only the quick
// version of the same forms.
export default function ProfilePage() {
  const { me, signOut } = useApp();
  const role = me.role || 'Member';

  return (
    <Screen className="profile-page">
      <div className="profile-page__heading">
        <h1>User Profile</h1>
        <p>Manage your account settings and preferences.</p>
      </div>

      <div className="profile-page__layout">
        <aside className="profile-page__side">
          <section className="profile-card profile-summary">
            <Avatar user={me} size={96} />
            <strong>{me.name}</strong>
            <span className="profile-summary__email">{me.email}</span>
            <span className="profile-badge">
              <img src="assets/demo-dot.svg" alt="" width="5" height="5" />
              {role}
            </span>
            <PreviewAs />
            <button className="profile__signout profile-summary__signout" onClick={signOut}>
              Sign out
            </button>
          </section>
        </aside>

        <div className="profile-page__forms">
          {/* key resets the form when the signed-in user changes */}
          <ProfileDetailsCard key={me.id} user={me} />
          <ChangePasswordCard />
        </div>
      </div>
    </Screen>
  );
}
