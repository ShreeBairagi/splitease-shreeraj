// The blue pill with the group name next to the page title. When the group is not fixed by the
// link (or by editing an existing expense) it is a drop-down for choosing the group.
export default function GroupChip({ group, groups, locked, onChange }) {
  return (
    <label className={`expense-form__group ${locked ? '' : 'is-selectable'}`}>
      <img src="assets/trip.svg" alt="" width="16" height="16" />
      {locked ? (
        <span>{group?.name}</span>
      ) : (
        <>
          <select aria-label="Group" value={group?.id || ''} onChange={event => onChange(event.target.value)}>
            {groups.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <span className="icon expense-form__group-chevron" />
        </>
      )}
    </label>
  );
}
