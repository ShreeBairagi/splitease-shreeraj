import { useApp } from '../../app/AppContext.jsx';

// Figma card "Demo workspace" plus a "Preview as" switcher (deviation: not in Figma).
export default function DemoWorkspaceCard() {
  const { data, me, signIn } = useApp();

  return (
    <section className="profile-card profile-card--workspace">
      <img src="assets/demo-flask.svg" alt="" width="22" height="22" />
      <div className="profile-workspace__text">
        <strong>Demo workspace</strong>
        <span>Explore freely. Trip changes reset on refresh.</span>
      </div>
      <div className="profile-preview" role="group" aria-label="Preview as">
        <span className="profile-preview__label">Preview as</span>
        {data.users.map(user => (
          <button
            key={user.id}
            type="button"
            className="profile-preview__chip"
            aria-pressed={user.id === me.id}
            onClick={() => user.id !== me.id && signIn(user)}
          >
            {user.name}
          </button>
        ))}
      </div>
    </section>
  );
}
