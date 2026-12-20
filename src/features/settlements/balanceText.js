import { money } from '../../utils/format.js';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// 3 -> "three" (digits above ten); `capital` makes it "Three".
export function numberWord(count, capital = false) {
  const word = WORDS[count] ?? String(count);
  return capital ? word[0].toUpperCase() + word.slice(1) : word;
}

// Balances are never shown as negative numbers: the label says which way the money goes.
// `net` comes from shared/balances.js (positive = others owe this person).
//   { label: 'Gets back', text: '+₹1,375', tone: 'positive' }
//   { label: 'Owes',      text: '₹3,125',  tone: 'negative' }
//   { label: 'Settled',   text: '₹0',      tone: 'neutral' }
export function describeBalance(net) {
  if (net > 0) return { label: 'Gets back', text: `+${money(net)}`, tone: 'positive' };
  if (net < 0) return { label: 'Owes', text: money(-net), tone: 'negative' };
  return { label: 'Settled', text: money(0), tone: 'neutral' };
}

// Heading and sub text of the Settlement Records card.
export function describeRecords({ pendingCount, completedCount, memberCount }) {
  if (pendingCount > 0) {
    const verb = pendingCount === 1 ? 'transfer settles' : 'transfers settle';
    return {
      title: 'Suggested settlements',
      text: `${numberWord(pendingCount, true)} ${verb} all ${numberWord(memberCount)} balances.`,
    };
  }
  if (completedCount > 0) {
    return {
      title: 'Completed settlements',
      text: `All ${numberWord(memberCount)} member balances are ${money(0)}.`,
    };
  }
  return { title: 'No settlements yet', text: 'Add an expense and the transfers will show up here.' };
}
