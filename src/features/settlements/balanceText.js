import { money } from '../../utils/format.js';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// 3 -> "three" (digits above ten); `capital` makes it "Three".
export function numberWord(count, capital = false) {
  const word = WORDS[count] ?? String(count);
  return capital ? word[0].toUpperCase() + word.slice(1) : word;
}

// Balances are never shown with + or - signs: the label says which way the money goes.
// `net` comes from shared/balances.js (positive = others owe this person).
//   { label: 'You are owed', text: '₹1,375', tone: 'positive' }
//   { label: 'You owe',      text: '₹3,125', tone: 'negative' }
//   { label: 'All settled',  text: '₹0',     tone: 'neutral' }
export function describeBalance(net) {
  if (net > 0) return { label: 'You are owed', text: money(net), tone: 'positive' };
  if (net < 0) return { label: 'You owe', text: money(-net), tone: 'negative' };
  return { label: 'All settled', text: money(0), tone: 'neutral' };
}

// Heading and sub text of the Settlement Records card (only the signed-in person's transfers).
export function describeRecords({ pendingCount, completedCount }) {
  if (pendingCount > 0) {
    const noun = pendingCount === 1 ? 'transfer involves' : 'transfers involve';
    return {
      title: 'Your suggested settlements',
      text: `${numberWord(pendingCount, true)} ${noun} you in this group.`,
    };
  }
  if (completedCount > 0) {
    return { title: 'Your completed settlements', text: `Your balance in this group is ${money(0)}.` };
  }
  return { title: 'No settlements yet', text: 'Nothing is owed to you or by you in this group.' };
}
