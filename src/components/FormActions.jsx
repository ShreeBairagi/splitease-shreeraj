// Cancel / Save buttons at the bottom of a modal form.
export default function FormActions({ busy, onClose, label }) {
  return (
    <div className="modal-footer">
      <button type="button" className="btn" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? 'Saving…' : label}
      </button>
    </div>
  );
}
