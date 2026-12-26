import { useState } from 'react';

// Demo no-op: Figma has this form, but the demo has no passwords, so nothing is saved.
export default function ChangePasswordCard() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState('');

  const canSubmit = current !== '' && next.length >= 6;

  const handleSubmit = event => {
    event.preventDefault();
    setCurrent('');
    setNext('');
    setMessage('Demo only: no password was changed.');
  };

  return (
    <form className="profile-card profile-card--form" onSubmit={handleSubmit}>
      <h3>Change Password</h3>
      <label className="profile-field">
        <span>Current Password</span>
        <input type="password" value={current} onChange={event => setCurrent(event.target.value)} placeholder="Enter current password" autoComplete="current-password" />
      </label>
      <label className="profile-field">
        <span>New Password</span>
        <input type="password" value={next} onChange={event => setNext(event.target.value)} placeholder="At least 6 characters" autoComplete="new-password" />
      </label>
      <button className="profile-button" type="submit" disabled={!canSubmit}>
        Update Password
      </button>
      <small className="profile-note" role="status">
        {message || 'Demo only: passwords are not stored, so this does nothing.'}
      </small>
    </form>
  );
}
