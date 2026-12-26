import { rupees as money } from './formatRupees.js';
import { SPLIT_METHODS, fromPaise, toPaise } from '../../../../shared/splits.js';
import SplitRow from './SplitRow.jsx';

const TAB_ICONS = { Evenly: 'split-even', Shares: 'split-shares', Percent: 'split-percent' };

// Figma's wording for each tab (Expense split methods frame).
function describe(method, form) {
  const total = money(fromPaise(form.amountPaise));
  if (method === 'Exact') return ['Split by exact amounts', `Enter each person’s amount. The amounts must add up to ${total}.`];
  if (method === 'Percent') return ['Split by percentage', 'Set each person’s percentage. The total must be 100%.'];
  if (method === 'Shares') {
    const worth = form.ruleTotal > 0 ? money(fromPaise(Math.round(form.amountPaise / form.ruleTotal))) : money(0);
    return ['Split by shares', `Each share is worth ${worth} in this example.`];
  }
  return ['Split evenly', `All ${form.memberIds.length} participants share the expense equally.`];
}

// The bottom strip: how many people / shares / percent are allocated and the running total.
function allocation(method, form) {
  const total = fromPaise(form.amountPaise);
  const people = form.memberIds.length;
  if (method === 'Percent') {
    return { left: `${Math.round(form.ruleTotal * 100) / 100}% allocated`, right: `${money(total)} total`, ok: Math.abs(form.ruleTotal - 100) < 0.001 };
  }
  if (method === 'Shares') {
    return { left: `${Math.round(form.ruleTotal * 100) / 100} shares allocated`, right: `${money(total)} total`, ok: true };
  }
  if (method === 'Exact') {
    const typedPaise = form.memberIds.reduce((sum, id) => sum + toPaise(form.ruleText(id) || 0), 0);
    const ok = typedPaise === form.amountPaise;
    return { left: `${people} participants`, right: ok ? `${money(total)} total` : `${money(fromPaise(typedPaise))} of ${money(total)}`, ok };
  }
  return { left: `${people} participants`, right: `${money(total)} total`, ok: true };
}

// Card with the Evenly / Exact / Shares / Percent tabs and one row per group member.
export default function SplitCard({ form, meId }) {
  const { method, setMethod, members } = form;
  const [heading, hint] = describe(method, form);
  const strip = allocation(method, form);

  return (
    <section className="expense-split">
      <div className="expense-split__tabs" role="tablist" aria-label="Split method">
        {SPLIT_METHODS.map(name => (
          <button
            type="button"
            role="tab"
            key={name}
            aria-selected={method === name}
            className={`expense-split__tab ${method === name ? 'is-active' : ''}`}
            onClick={() => setMethod(name)}
          >
            {name === 'Exact' ? (
              <b>123</b>
            ) : (
              <span className="icon expense-split__tab-icon" style={{ '--icon': `url(/assets/${TAB_ICONS[name]}.svg)` }} />
            )}
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className="expense-split__heading">
        <h2>{heading}</h2>
        <p>{hint}</p>
      </div>
      <ul className="expense-split__rows" data-invalid={form.errors.participants ? '' : undefined} tabIndex={-1}>
        {members.map(member => (
          <SplitRow key={member.id} form={form} member={member} isMe={member.id === meId} />
        ))}
      </ul>
      {form.errors.participants && <p className="expense-form__error">{form.errors.participants}</p>}
      <div className={`expense-split__total ${strip.ok ? '' : 'is-off'}`}>
        <span>{strip.left}</span>
        <strong>{strip.right}</strong>
      </div>
      {form.errors.split && (
        <p className="expense-form__error" role="alert">
          {form.errors.split}
        </p>
      )}
    </section>
  );
}
