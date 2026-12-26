import Modal from '../../components/Modal.jsx';

// Asks before an expense is deleted for good. (Not in the Figma frames; added for the Delete action.)
export default function DeleteExpenseModal({ title, busy, onCancel, onConfirm }) {
  return (
    <Modal title="Delete expense" onClose={onCancel}>
      <div className="modal-body">
        <p>
          Delete “{title}”? It will be removed from the group and everyone’s balances will be updated. This cannot be
          undone.
        </p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn expense-form__confirm-delete" disabled={busy} onClick={onConfirm}>
          {busy ? 'Deleting…' : 'Delete expense'}
        </button>
      </div>
    </Modal>
  );
}
