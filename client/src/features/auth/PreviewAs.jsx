import { useApp } from '../../app/AppContext.jsx';

// "Preview as" switcher (deviation: not in Figma): signs in as another demo user in one tap.
export default function PreviewAs() {
  const { data, me, signIn } = useApp();

  return (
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
  );
}
