import { useState } from 'react';
import { savedDataApi } from '../../services/savedData.js';

// Add a person, and the list of saved people.
export default function PeopleCard({ people, busy, run }) {
  const [name, setName] = useState('');

  const handleSubmit = async event => {
    event.preventDefault();
    if (await run(() => savedDataApi.addPerson(name))) setName('');
  };

  const handleRemove = person => {
    if (!window.confirm(`Remove ${person.name}? All expenses they paid will be deleted too.`)) return;
    run(() => savedDataApi.removePerson(person._id));
  };

  return (
    <section className="saved-card">
      <h2>People</h2>
      <form className="saved-form saved-form--person" onSubmit={handleSubmit}>
        <label>
          <span>Name</span>
          <input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Aman" required />
        </label>
        <button className="btn btn--primary" disabled={busy}>
          Add person
        </button>
      </form>
      {people.length === 0 && <p className="saved-empty">No people yet. Add the first one.</p>}
      <ul className="saved-list">
        {people.map(person => (
          <li key={person._id}>
            <strong>{person.name}</strong>
            <button className="btn" disabled={busy} aria-label={`Remove ${person.name}`} onClick={() => handleRemove(person)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
