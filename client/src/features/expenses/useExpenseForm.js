import { useState } from 'react';
import { calculateSplits, defaultRules, fromPaise, toPaise } from '../../../../shared/splits.js';
import { toIsoDate, todayIso } from './expenseDates.js';

// Numbers typed into the Exact / Shares / Percent boxes are kept as text, per method, so a
// half-typed "12." is not lost and switching tabs does not throw away what was typed.
const EMPTY_TYPED = { Exact: {}, Shares: {}, Percent: {} };

const asText = number => String(Math.round(number * 100) / 100);

// Numbers to show again when editing a saved expense. Newer expenses saved the typed numbers
// (`rules`); older ones only have the resulting amounts, so work the numbers back out.
function typedFromExpense(expense) {
  if (!expense || expense.splitMethod === 'Evenly') return EMPTY_TYPED;
  const ids = Object.keys(expense.splits || {});
  const smallest = Math.min(...ids.map(id => expense.splits[id]).filter(value => value > 0));
  const fromAmounts = {
    Exact: id => expense.splits[id],
    Percent: id => (expense.splits[id] / expense.amount) * 100,
    Shares: id => expense.splits[id] / smallest,
  }[expense.splitMethod];
  const source = expense.rules || Object.fromEntries(ids.map(id => [id, fromAmounts(id)]));
  const typed = Object.fromEntries(ids.map(id => [id, asText(source[id])]));
  return { ...EMPTY_TYPED, [expense.splitMethod]: typed };
}

const blankToZero = text => (String(text).trim() === '' ? 0 : Number(text));

// All the state and rules of the add / edit expense form. The page components only draw it.
//   expense   the expense being edited, or undefined for a new one
//   groups    groups the person can add an expense to
//   groupId   group to start with
//   usersById lookup for member details
export default function useExpenseForm({ expense, groups, groupId: startGroupId, usersById, meId }) {
  const [groupId, setGroupId] = useState(startGroupId || groups[0]?.id || '');
  const group = groups.find(item => item.id === groupId);
  const members = (group?.members || []).map(id => usersById[id]).filter(Boolean);

  const [title, setTitle] = useState(expense?.title || '');
  const [amountText, setAmountText] = useState(expense ? String(expense.amount) : '');
  const [date, setDate] = useState(() => toIsoDate(expense?.date, Number(group?.startDate?.slice(0, 4)) || undefined) || todayIso());
  const [category, setCategory] = useState(expense?.category || 'Food');
  const [paidBy, setPaidBy] = useState(expense?.paidBy || (group?.members.includes(meId) ? meId : group?.members[0]) || '');
  const [selected, setSelected] = useState(() => expense ? Object.keys(expense.splits || {}) : group?.members || []);
  const [method, setMethod] = useState(expense?.splitMethod || 'Evenly');
  const [typed, setTyped] = useState(() => typedFromExpense(expense));
  const [submitted, setSubmitted] = useState(false);

  // ----- derived numbers (all money in whole paise) -----
  const amountPaise = toPaise(amountText);
  const amountValid = Number.isFinite(amountPaise) && amountPaise > 0;
  const memberIds = members.filter(member => selected.includes(member.id)).map(member => member.id);

  const starting = defaultRules(method, amountValid ? amountPaise : 0, memberIds);
  const ruleText = id => typed[method]?.[id] ?? (method === 'Exact' ? starting[id].toFixed(2) : method === 'Evenly' ? '' : asText(starting[id]));
  const rules = Object.fromEntries(memberIds.map(id => [id, blankToZero(ruleText(id))]));
  const ruleTotal = memberIds.reduce((sum, id) => sum + rules[id], 0);

  const result = amountValid && memberIds.length
    ? calculateSplits({ amountPaise, memberIds, splitMethod: method, rules })
    : { splits: {} };

  // What each person pays, for the right-hand column while the split is still being typed.
  const shareFor = id => {
    if (result.splits?.[id] !== undefined) return result.splits[id];
    if (method === 'Percent') return fromPaise(Math.round((amountPaise * rules[id]) / 100));
    return 0;
  };

  const errors = {};
  if (!title.trim()) errors.title = 'Enter what this expense is for.';
  if (!amountValid) errors.amount = 'Enter an amount greater than 0.';
  if (!memberIds.length) errors.participants = 'Select at least one participant.';
  if (result.error) errors.split = result.error;
  if (!group) errors.group = 'Choose a group.';

  const changeGroup = id => {
    const next = groups.find(item => item.id === id);
    if (!next) return;
    setGroupId(id);
    setSelected(next.members);
    setPaidBy(next.members.includes(meId) ? meId : next.members[0]);
    setTyped(EMPTY_TYPED);
  };

  const toggleMember = id =>
    setSelected(list => (list.includes(id) ? list.filter(item => item !== id) : [...list, id]));

  const setRule = (id, text) => setTyped(value => ({ ...value, [method]: { ...value[method], [id]: text } }));

  // The body to send to the API, or undefined when something still needs fixing.
  const buildPayload = () => {
    setSubmitted(true);
    if (Object.keys(errors).length) return undefined;
    return {
      groupId,
      title: title.trim(),
      amount: fromPaise(amountPaise),
      date,
      category,
      paidBy,
      participants: memberIds,
      splitMethod: method,
      rules,
    };
  };

  return {
    groups,
    group,
    members,
    memberIds,
    title,
    setTitle,
    amountText,
    setAmountText,
    date,
    setDate,
    category,
    setCategory,
    paidBy,
    setPaidBy,
    method,
    setMethod,
    selected,
    toggleMember,
    changeGroup,
    amountPaise: amountValid ? amountPaise : 0,
    ruleText,
    setRule,
    ruleTotal,
    shareFor,
    // Errors stay hidden until the first Save, except the split message, which updates live.
    errors: submitted ? errors : { split: errors.split },
    buildPayload,
  };
}
