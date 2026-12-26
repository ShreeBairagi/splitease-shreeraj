import { useState } from 'react';

// The description / amount / paid by form. Used for adding and for editing.
// onSave gets { description, amount, paidBy } and returns true when it was saved.
export default function ExpenseFields({ people, initial, busy, submitLabel, onSave, onCancel }) {
  const [description, setDescription] = useState(initial?.description || '');
  const [amount, setAmount] = useState(initial?.amount ?? '');
  const [paidBy, setPaidBy] = useState(initial?.paidBy || '');

  const handleSubmit = async event => {
    event.preventDefault();
    const saved = await onSave({ description, amount: Number(amount), paidBy });
    if (saved && !initial) {
      setDescription('');
      setAmount('');
    }
  };

  return (
    <form className="saved-form" onSubmit={handleSubmit}>
      <label>
        <span>Description</span>
        <input value={description} onChange={event => setDescription(event.target.value)} placeholder="e.g. Dinner" required />
      </label>
      <label>
        <span>Amount (₹)</span>
        <input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} required />
      </label>
      <label>
        <span>Paid by</span>
        <select value={paidBy} onChange={event => setPaidBy(event.target.value)} required>
          <option value="">Choose a person</option>
          {people.map(person => (
            <option key={person._id}>{person.name}</option>
          ))}
        </select>
      </label>
      <div className="saved-form__actions">
        <button className="btn btn--primary" disabled={busy}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
