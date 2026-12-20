import { useState } from 'react';
import Avatar from '../../components/Avatar.jsx';

// Name + email form and the member list (with Remove).
// Adding someone only saves them to the mock data; no invitation email is sent.
export default function MembersForm({ groupName, members, busy, error, onAdd, onRemove }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = async event => {
    event.preventDefault();
    const added = await onAdd({ name, email });
    if (added) {
      setName('');
      setEmail('');
    }
  };

  return (
    <div className="modal-body members-form">
      <p className="members-form__intro">Add a person to {groupName}.</p>

      <form className="members-form__fields" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Name</span>
          <input
            className="form-control"
            value={name}
            onChange={event => setName(event.target.value)}
            placeholder="e.g. Yash Sharma"
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Email</span>
          <input
            className="form-control"
            type="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="yash@example.com"
            required
          />
        </label>
        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Add member'}
        </button>
        <p className="members-form__hint">
          Demo only: the person is saved to this group's mock data. No invitation email is sent.
        </p>
      </form>

      {error && (
        <p className="members-form__error" role="alert">
          {error}
        </p>
      )}

      <h3 className="members-form__heading">Members ({members.length})</h3>
      <ul className="members-form__list">
        {members.map(user => (
          <li key={user.id}>
            <Avatar user={user} size={36} />
            <span className="members-form__who">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <button
              className="btn members-form__remove"
              disabled={busy}
              aria-label={`Remove ${user.name}`}
              onClick={() => {
                if (window.confirm(`Remove ${user.name} from ${groupName}?`)) onRemove(user.id);
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
