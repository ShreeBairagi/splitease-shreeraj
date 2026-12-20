import { useApp } from '../../app/AppContext.jsx';
import Modal from '../../components/Modal.jsx';
import { groupsApi } from '../../services/groups.js';
import GroupForm from './GroupForm.jsx';
import { buildGroupPayload, cleanInitialMembers } from './groupPayload.js';

// Create (no `group`) or edit (`group`) a group. Calls the API, closes on success and,
// after creating, opens the new group.
export default function GroupFormModal({ group, onClose }) {
  const { me, run, busy, navigate } = useApp();

  const save = async (values, initialMembers) => {
    const payload = buildGroupPayload(values);

    if (group) {
      if (await run(() => groupsApi.update(group.id, payload))) onClose();
      return;
    }

    // Create the group, then add each initial member (no invitation is sent).
    const created = await run(async () => {
      const result = await groupsApi.create({ ...payload, ownerId: me.id });
      for (const member of cleanInitialMembers(initialMembers)) {
        await groupsApi.addMember(result.group.id, member);
      }
      return result;
    });
    if (!created) return;
    onClose();
    navigate(`/groups/${created.group.id}`);
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${group.name} and all its expenses?`)) return;
    if (await run(() => groupsApi.remove(group.id))) {
      onClose();
      navigate('/groups');
    }
  };

  return (
    <Modal title={group ? 'Edit group' : 'New group'} onClose={onClose}>
      <GroupForm group={group} busy={busy} onClose={onClose} onSubmit={save} onDelete={group ? remove : undefined} />
    </Modal>
  );
}
