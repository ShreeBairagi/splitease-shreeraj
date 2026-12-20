// Checks what someone typed for "Pay part". It must be a positive amount below what is due.
//   { valid, amount }   amount is in rupees (0 while the text is not a valid amount)
export function parsePartAmount(text, due) {
  const paise = Math.round(Number(String(text).trim()) * 100);
  const valid = String(text).trim() !== '' && Number.isSafeInteger(paise) && paise > 0 && paise < Math.round(due * 100);
  return { valid, amount: valid ? paise / 100 : 0 };
}
