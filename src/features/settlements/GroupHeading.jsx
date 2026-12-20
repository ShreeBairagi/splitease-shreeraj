// "TRIP BALANCES / Group balances" with the group picker on the right.
// When there are no payment requests the heading is the page title, so it is an <h1>.
export default function GroupHeading({ eyebrow, title, groups, group, onChange, asPageTitle }) {
  const Title = asPageTitle ? 'h1' : 'h2';

  return (
    <div className="settle-heading">
      <div>
        <p className="settle-eyebrow">{eyebrow}</p>
        <Title className={`settle-title ${asPageTitle ? 'settle-title--page' : ''}`}>{title}</Title>
      </div>
      <label className="settle-select">
        <img src="assets/settle-trip.svg" alt="" width="15" height="15" />
        <span>{group.name}</span>
        <img src="assets/chevron-down.svg" alt="" width="13" height="13" />
        <select aria-label="Group" value={group.id} onChange={event => onChange(event.target.value)}>
          {groups.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
