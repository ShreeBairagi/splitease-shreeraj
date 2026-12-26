import { useApp } from '../../app/AppContext.jsx';
import Modal from '../../components/Modal.jsx';
import { groupsApi } from '../../services/groups.js';
import MembersForm from './MembersForm.jsx';
import './group-details-members.css';

// Add a person (name + email) to a group and remove members who have no history.
// The server decides whether a removal is allowed; its message is shown inside the dialog.
export default function MembersModal({ group, onClose }) {
  const { data, usersById, run, busy, notice, setNotice } = useApp();

  // Read the group from the loaded data so the list updates after every add or remove.
  const current = data.groups.find(item => item.id === group.id) || group;
  const members = current.members.map(id => usersById[id]).filter(Boolean);

  const close = () => {
    setNotice('');
    onClose();
  };

  return (
    <Modal title="Add members" onClose={close}>
      <MembersForm
        groupName={current.name}
        members={members}
        busy={busy}
        error={notice}
        onAdd={person => run(() => groupsApi.addMember(current.id, person))}
        onRemove={userId => run(() => groupsApi.removeMember(current.id, userId))}
      />
    </Modal>
  );
}
