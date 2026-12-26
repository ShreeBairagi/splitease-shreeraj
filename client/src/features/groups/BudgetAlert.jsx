import { budgetCheck } from '../../../../shared/budget.js';
import { money } from '../../utils/format.js';

// The red "over budget" message. It appears only when the group's spending is above its budget.
//   spent                the group's spending, when the caller already has it
//   amount / excludeId   used on the Add / Edit expense screen to show what saving WOULD do
//                        (see shared/budget.js); leave them out to describe the group as it is now.
export default function BudgetAlert({ group, expenses = [], spent, amount = 0, excludeId = '', className = '' }) {
  if (!group) return null;
  // `spent` (already worked out by the caller) can be given instead of the expense list.
  const now =
    spent === undefined
      ? budgetCheck(group, expenses, { excludeId: amount ? '' : excludeId })
      : budgetCheck(group, [{ groupId: group.id, id: 'spent', amount: spent }]);
  const after = amount ? budgetCheck(group, expenses, { amount, excludeId }) : now;
  if (!after.over) return null;

  const text = amount
    ? now.over && !excludeId
      ? `${group.name} is already over budget. This expense takes it ${money(after.overBy)} over its ${money(after.budget)} budget.`
      : `This expense puts ${group.name} ${money(after.overBy)} over its ${money(after.budget)} budget. You can still save it.`
    : `${group.name} is ${money(after.overBy)} over its ${money(after.budget)} budget.`;

  return (
    <p className={`budget-alert ${className}`} role="alert">
      <strong>Over budget</strong>
      <span>{text}</span>
    </p>
  );
}
