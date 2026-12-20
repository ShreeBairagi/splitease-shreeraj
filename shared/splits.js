// Rules for dividing one expense between the people sharing it.
//
// Plain functions shared by the server (which validates and saves splits) and the
// expense form (which checks the numbers before sending them).
//
// All maths is done in whole paise (1 rupee = 100 paise) so rounding never loses money.
// Rupee values are only used at the edges: what people type and what is stored on an expense.

export const SPLIT_METHODS = ['Evenly', 'Exact', 'Shares', 'Percent'];

// The categories an expense can have (the form shows them in this order).
export const EXPENSE_CATEGORIES = ['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping', 'Miscellaneous'];

// 1234.5 or "1234.50" -> 123450. Returns NaN when the value is not a number.
export const toPaise = value => (String(value).trim() === '' ? NaN : Math.round(Number(value) * 100));

// 123450 -> 1234.5
export const fromPaise = paise => paise / 100;

// Divides `totalPaise` in proportion to `weights` and returns { memberId: rupees }.
// Rounding down leaves a few paise over; they go to the members with the largest
// remainders, so the shares always add back up to exactly the total.
export function allocatePaise(totalPaise, memberIds, weights, weightTotal) {
  const shares = memberIds.map(id => {
    const exact = (totalPaise * weights[id]) / weightTotal;
    return { id, paise: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  const leftover = totalPaise - shares.reduce((sum, share) => sum + share.paise, 0);
  [...shares]
    .sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id))
    .slice(0, leftover)
    .forEach(share => {
      share.paise += 1;
    });
  return Object.fromEntries(shares.map(({ id, paise }) => [id, paise / 100]));
}

// An equal split that adds up exactly, e.g. 100 between 3 people -> 33.34, 33.33, 33.33.
export function splitEvenly(amount, memberIds) {
  if (!memberIds.length) return {};
  const weights = Object.fromEntries(memberIds.map(id => [id, 1]));
  return allocatePaise(Math.round(amount * 100), memberIds, weights, memberIds.length);
}

// The value each member starts with for a method before anyone types one in:
//   Exact   an equal split in rupees      Percent  an equal split of 100 (33.34, 33.33, 33.33)
//   Shares  1 share each                  Evenly   1 (ignored)
export function defaultRules(splitMethod, amountPaise, memberIds) {
  const ones = Object.fromEntries(memberIds.map(id => [id, 1]));
  if (!memberIds.length) return {};
  if (splitMethod === 'Exact') return splitEvenly(fromPaise(amountPaise), memberIds);
  if (splitMethod === 'Percent') return allocatePaise(10000, memberIds, ones, memberIds.length);
  return ones;
}

// Works out what each member owes for one expense.
//   amountPaise    expense total in paise (whole number)
//   memberIds      the members sharing the expense
//   splitMethod    'Evenly' | 'Exact' | 'Shares' | 'Percent'
//   rules          { memberId: number } - rupees for Exact, weights for Shares, % for Percent
// Returns { splits: { memberId: rupees } } or { error: 'message' }.
export function calculateSplits({ amountPaise, memberIds, splitMethod, rules = {} }) {
  const fallback = defaultRules(splitMethod, amountPaise, memberIds);
  const values = Object.fromEntries(
    memberIds.map(id => [id, splitMethod === 'Evenly' ? 1 : Number(rules[id] ?? fallback[id])]),
  );
  const valueList = Object.values(values);
  const valueSum = valueList.reduce((sum, value) => sum + value, 0);

  if (valueList.some(value => !Number.isFinite(value) || value < 0)) {
    return { error: 'Split amounts and weights must be zero or greater.' };
  }

  const exactPaise = valueList.map(value => Math.round(value * 100));
  if (splitMethod === 'Exact' && exactPaise.reduce((sum, paise) => sum + paise, 0) !== amountPaise) {
    return { error: 'Exact amounts must add up to the expense total.' };
  }
  if (splitMethod === 'Percent' && Math.abs(valueSum - 100) > 0.001) {
    return { error: 'Percentages must add up to 100%.' };
  }
  if ((splitMethod === 'Shares' || splitMethod === 'Percent') && valueSum <= 0) {
    return { error: 'Split weights must add up to more than zero.' };
  }

  if (splitMethod === 'Exact') {
    return { splits: Object.fromEntries(memberIds.map((id, index) => [id, exactPaise[index] / 100])) };
  }
  const weightTotal = splitMethod === 'Evenly' ? memberIds.length : valueSum;
  return { splits: allocatePaise(amountPaise, memberIds, values, weightTotal) };
}
