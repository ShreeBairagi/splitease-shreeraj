import Avatar from '../../components/Avatar.jsx';
import { rupees as money } from './formatRupees.js';

const INPUT_LOOK = {
  Exact: { prefix: '₹', suffix: '', label: 'amount' },
  Shares: { prefix: '', suffix: 'share', label: 'shares' },
  Percent: { prefix: '', suffix: '%', label: 'percentage' },
};
const NUMBER_TEXT = /^\d*\.?\d{0,2}$/;

// One person in the split card: tick box, avatar, name, the box to type their part (Exact /
// Shares / Percent) and what they will pay.
export default function SplitRow({ form, member, isMe }) {
  const { method } = form;
  const included = form.selected.includes(member.id);
  const look = INPUT_LOOK[method];
  const name = isMe ? `${member.name} (you)` : member.name;

  return (
    <li className={`expense-split__row ${included ? '' : 'is-off'}`}>
      <label className="expense-split__who">
        <input type="checkbox" checked={included} onChange={() => form.toggleMember(member.id)} />
        <span className="expense-split__check">{included && <span className="icon expense-split__check-icon" />}</span>
        <Avatar user={member} size={29} />
        <span className="expense-split__name">{name}</span>
      </label>
      {included && look && (
        <span className="expense-split__input">
          {look.prefix && <span>{look.prefix}</span>}
          <input
            inputMode="decimal"
            aria-label={`${name}: ${look.label}`}
            value={form.ruleText(member.id)}
            onChange={event => NUMBER_TEXT.test(event.target.value) && form.setRule(member.id, event.target.value)}
          />
          {look.suffix && <span>{look.suffix === 'share' && Number(form.ruleText(member.id)) !== 1 ? 'shares' : look.suffix}</span>}
        </span>
      )}
      {included && method !== 'Exact' && <strong className="expense-split__amount">{money(form.shareFor(member.id))}</strong>}
    </li>
  );
}
