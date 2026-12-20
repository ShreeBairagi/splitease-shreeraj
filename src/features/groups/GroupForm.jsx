import { useState } from 'react';
import FormActions from '../../components/FormActions.jsx';

const emptyRow = () => ({ name: '', email: '' });

// Fields of the create / edit group form. Pass `group` to edit an existing one.
// When creating, people can also be added straight away (name + email, as many as needed).
export default function GroupForm({ group, busy, onClose, onSubmit, onDelete }) {
  const [rows, setRows] = useState([emptyRow()]);

  const updateRow = (index, field, value) =>
    setRows(current => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  const handleSubmit = event => {
    event.preventDefault();
    onSubmit(Object.fromEntries(new FormData(event.currentTarget)), rows);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="modal-body">
        <label className="field">
          <span className="field-label">Group name</span>
          <input
            className="form-control"
            name="name"
            defaultValue={group?.name || ''}
            placeholder="e.g. Goa Trip 2026"
            required
          />
        </label>
        <div className="groups-form__two-col">
          <label className="field">
            <span className="field-label">Start date</span>
            <input className="form-control" name="startDate" type="date" defaultValue={group?.startDate || ''} />
          </label>
          <label className="field">
            <span className="field-label">End date</span>
            <input className="form-control" name="endDate" type="date" defaultValue={group?.endDate || ''} />
          </label>
        </div>
        <label className="field">
          <span className="field-label">Budget (INR)</span>
          <input
            className="form-control"
            name="budget"
            type="number"
            min="0"
            defaultValue={group ? group.budget : 35000}
          />
        </label>

        {!group && (
          <fieldset className="groups-form__members">
            <legend className="field-label">Add people now (optional)</legend>
            <p className="groups-form__hint">You are added automatically. No invitation is sent.</p>
            {rows.map((row, index) => (
              <div className="groups-form__member-row" key={index}>
                <input
                  className="form-control"
                  aria-label={`Member ${index + 1} name`}
                  placeholder="Name"
                  value={row.name}
                  onChange={event => updateRow(index, 'name', event.target.value)}
                />
                <input
                  className="form-control"
                  type="email"
                  aria-label={`Member ${index + 1} email`}
                  placeholder="Email"
                  value={row.email}
                  onChange={event => updateRow(index, 'email', event.target.value)}
                />
              </div>
            ))}
            <button type="button" className="btn groups-form__more" onClick={() => setRows(current => [...current, emptyRow()])}>
              + Add another person
            </button>
          </fieldset>
        )}
      </div>
      {onDelete && (
        <div className="groups-form__danger">
          <button type="button" className="btn" onClick={onDelete}>
            Delete group
          </button>
        </div>
      )}
      <FormActions busy={busy} onClose={onClose} label={group ? 'Save changes' : 'Create group'} />
    </form>
  );
}
