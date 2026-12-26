import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { usersApi } from '../../services/users.js';

// Display name and avatar URL are editable; the email is the account id and read-only.
export default function ProfileDetailsCard({ user }) {
  const { run, busy } = useApp();
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');

  const changed = name.trim() !== user.name || avatarUrl.trim() !== (user.avatarUrl || '');
  const canSave = changed && name.trim() !== '' && !busy;

  const handleSubmit = event => {
    event.preventDefault();
    if (canSave) run(() => usersApi.update(user.id, { name, avatarUrl }));
  };

  return (
    <form className="profile-card profile-card--form" onSubmit={handleSubmit}>
      <h3>Profile Details</h3>
      <label className="profile-field">
        <span>Display Name</span>
        <input value={name} onChange={event => setName(event.target.value)} maxLength={60} required />
      </label>
      <label className="profile-field">
        <span>Email (Account ID)</span>
        <input value={user.email} readOnly aria-describedby="profile-email-note" />
        <small id="profile-email-note">Email cannot be changed.</small>
      </label>
      <label className="profile-field">
        <span>Avatar URL (Optional)</span>
        <input
          type="text"
          inputMode="url"
          value={avatarUrl}
          onChange={event => setAvatarUrl(event.target.value)}
          placeholder="Enter an image URL"
        />
      </label>
      <button className="profile-button" type="submit" disabled={!canSave}>
        Save Changes
      </button>
    </form>
  );
}
