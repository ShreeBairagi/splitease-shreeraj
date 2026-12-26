import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import GroupCard from './GroupCard.jsx';
import GroupFormModal from './GroupFormModal.jsx';
import MembersModal from './MembersModal.jsx';
import { getGroupStatus } from './groupTotals.js';
import './groups.css';

const FILTERS = [
  ['all', 'All Groups'],
  ['ongoing', 'Ongoing'],
  ['upcoming', 'Upcoming'],
  ['completed', 'Completed'],
];

// My Groups: search and filter the person's groups, create a new one, add members to any of them.
export default function GroupsPage() {
  const { groups } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [creating, setCreating] = useState(false);
  const [addingMembersTo, setAddingMembersTo] = useState(null);

  const text = query.trim().toLowerCase();
  const visible = groups.filter(
    group =>
      group.name.toLowerCase().includes(text) && (filter === 'all' || getGroupStatus(group) === filter),
  );
  const activeCount = groups.filter(group => getGroupStatus(group) !== 'completed').length;
  // Keep the modal pointing at fresh data after members are added.
  const membersGroup = groups.find(group => group.id === addingMembersTo);

  return (
    <Screen className="groups-page">
      <div className="groups-page__heading">
        <div className="groups-page__title-row">
          <h1>My Groups</h1>
          <button className="btn btn--primary" onClick={() => setCreating(true)}>
            <img src="assets/plus.svg" alt="" width="17" height="17" />
            Create Group
          </button>
        </div>
        <p>Manage your shared groups, flatmates, and trips.</p>
      </div>

      <div className="groups-page__filters">
        <label className="groups-page__search">
          <img src="assets/search.svg" alt="" width="15" height="15" />
          <input
            type="search"
            placeholder="Search groups…"
            aria-label="Search groups"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </label>
        <label className="groups-page__filter">
          <select aria-label="Filter groups" value={filter} onChange={event => setFilter(event.target.value)}>
            {FILTERS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <img src="assets/chevron-down.svg" alt="" width="13" height="13" />
        </label>
      </div>

      <div className="groups-page__list-head">
        <h2>Your Groups</h2>
        <span className="groups-page__count">
          {activeCount} active {activeCount === 1 ? 'group' : 'groups'}
        </span>
      </div>

      {visible.length ? (
        <div className="groups-grid">
          {visible.map(group => (
            <GroupCard key={group.id} group={group} onAddMembers={() => setAddingMembersTo(group.id)} />
          ))}
        </div>
      ) : (
        <p className="groups-page__empty">
          {groups.length ? 'No groups match your search.' : 'You are not in any group yet. Create one to start splitting.'}
        </p>
      )}

      {creating && <GroupFormModal onClose={() => setCreating(false)} />}
      {membersGroup && <MembersModal group={membersGroup} onClose={() => setAddingMembersTo(null)} />}
    </Screen>
  );
}
