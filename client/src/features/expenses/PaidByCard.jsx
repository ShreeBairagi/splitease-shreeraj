import Avatar from '../../components/Avatar.jsx';

// "Paid by": one tile per group member, exactly one can be chosen.
export default function PaidByCard({ members, value, onChange, avatarSize }) {
  return (
    <section className="expense-form__card expense-form__paid-by">
      <div className="expense-form__card-head">
        <h2>Paid by</h2>
        <span>Select one</span>
      </div>
      <div className="expense-form__payers" role="radiogroup" aria-label="Paid by">
        {members.map(member => (
          <label key={member.id} className={`expense-form__payer ${value === member.id ? 'is-selected' : ''}`}>
            <input
              type="radio"
              name="paidBy"
              value={member.id}
              checked={value === member.id}
              onChange={() => onChange(member.id)}
            />
            <Avatar user={member} size={avatarSize} className="expense-form__payer-avatar" />
            <span className="expense-form__payer-name">
              <span className="expense-form__radio" />
              {member.name}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
